// Runs the cases in `evals/cases/` with two versions of the Harmonia skill and
// grades the pages the agents write against the skill's rules (see
// `evals/grade-rules.cjs`).
//
// Usage:
//   node evals/run.cjs <old-ref> <new-ref> [--runs N] [--case <glob>] [--max-cost-usd N] [--model <id>]
//
// A ref is a commit, or `worktree` for the skill in the working tree. Every run
// gets a throwaway workspace that holds only that version of the skill, as a
// project skill in `.claude/skills/harmonia/`, and `claude -p` builds the page
// there with the caller's own Claude Code setup: account, plugins, global
// CLAUDE.md and hooks. Both arms share that setup, so it does not tilt the
// comparison. A run may use only the tools its case allows, and Bash only where
// the skill's own `allowed-tools` grants it. `claude -p` does not apply that
// field in its `dontAsk` mode, so the runner passes the same rules on the
// command line, as an interactive session would apply them.
//
// The runs of both arms are interleaved, a few at a time. `--max-cost-usd`
// applies to each arm: once an arm has spent that much, its remaining runs are
// skipped. `--model` picks the model of every run, Sonnet by default. Counts from
// different models cannot be compared. Results go to `evals/results/<stamp>/`.

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawn } = require('node:child_process');
const { gradeResults } = require('./grade-rules.cjs');

const ROOT = path.join(__dirname, '..');
const CASES = path.join(__dirname, 'cases');
const RESULTS = path.join(__dirname, 'results');
const DEFAULT_MODEL = 'claude-sonnet-5-5';
const OPTIONS = ['--runs', '--case', '--max-cost-usd', '--model'];
const WORKERS = 5;
// A backstop for a single run. The case's `timeout_seconds` normally ends it first.
const RUN_BUDGET_USD = '5';

function parseArgs(argv) {
  const refs = [];
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    if (OPTIONS.includes(argv[i])) opts[argv[i]] = argv[++i];
    else refs.push(argv[i]);
  }
  if (refs.length !== 2 || Object.values(opts).includes(undefined)) {
    throw new Error('usage: node evals/run.cjs <old-ref> <new-ref> [--runs N] [--case <glob>] [--max-cost-usd N] [--model <id>]');
  }
  return { refs, opts };
}

// A Harmonia plugin installed for the caller, or pushed by their organization,
// would compete with the skill under test.
function checkNoPlugin() {
  const files = ['.claude/remote-settings.json', '.claude/plugins/installed_plugins.json'].map((f) => path.join(os.homedir(), f));
  const found = files.filter((f) => fs.existsSync(f) && /"harmonia@/.test(fs.readFileSync(f, 'utf8')));
  if (found.length) throw new Error(`run: a Harmonia plugin is installed, see ${found.join(' and ')}. Remove it first.`);
}

// The case's request and the settings in its front matter.
function readCase(name) {
  const text = fs.readFileSync(path.join(CASES, name, 'prompt.md'), 'utf8');
  const [, head, body] = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  const value = (key) => head.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'))?.[1].trim();
  return {
    name,
    prompt: body.trim(),
    runs: Number(value('runs') || 3),
    timeout: Number(value('timeout_seconds') || 900) * 1000,
    tools: (value('allowed_tools') || 'Read, Glob, Grep, Skill, Write, Edit').match(/\w+/g),
  };
}

function exportSkill(ref, dir) {
  fs.mkdirSync(dir, { recursive: true });
  if (ref === 'worktree') {
    fs.cpSync(path.join(ROOT, 'skills', 'harmonia'), dir, { recursive: true });
  } else {
    const archive = execFileSync('git', ['archive', ref, 'skills/harmonia'], { cwd: ROOT, maxBuffer: 1 << 28 });
    execFileSync('tar', ['-x', '--strip-components=2', '-C', dir], { input: archive });
  }
  if (!fs.existsSync(path.join(dir, 'SKILL.md'))) throw new Error(`run: ${ref} has no skills/harmonia/SKILL.md`);
}

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory() && !['node_modules', '.git', '.claude'].includes(entry.name)) walk(full, out);
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

// One agent run. The stream it prints is kept as the run's `trace.jsonl`, and
// the pages it wrote are copied next to it.
function runCase(job, skillDir, runDir) {
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'harmonia-eval-'));
  const installed = path.join(workspace, '.claude', 'skills', 'harmonia');
  fs.cpSync(skillDir, installed, { recursive: true });
  fs.mkdirSync(runDir, { recursive: true });
  const field = fs.readFileSync(path.join(installed, 'SKILL.md'), 'utf8').match(/^allowed-tools: (.+)$/m)?.[1] ?? '';
  const granted = (field.match(/\w+\([^)]*\)|\w+/g) || []).map((rule) => rule.replaceAll('${CLAUDE_SKILL_DIR}', installed));
  const allowed = [job.tools.filter((t) => t !== 'Bash').join(','), ...granted];
  const args = ['-p', '--model', job.model, '--output-format', 'stream-json', '--verbose', '--no-session-persistence', '--permission-mode', 'dontAsk'];
  args.push('--max-budget-usd', RUN_BUDGET_USD, '--tools', [...new Set([...job.tools, 'Bash'])].join(','), '--allowedTools', ...allowed);
  // Leave out the variables of a Claude Code session this script may run in.
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('CLAUDE')));
  const started = Date.now();
  return new Promise((resolve) => {
    const trace = fs.createWriteStream(path.join(runDir, 'trace.jsonl'));
    const child = spawn('claude', args, { cwd: workspace, env, stdio: ['pipe', 'pipe', 'pipe'] });
    const info = { case: job.name, arm: job.arm, ref: job.ref, stop: 'exit', cost_usd: null, plugins: null, tools: null };
    let buffer = '';
    let stderr = '';
    const timer = setTimeout(() => {
      info.stop = 'timeout';
      child.kill('SIGTERM');
    }, job.timeout);
    child.stdin.end(job.prompt);
    child.stderr.on('data', (chunk) => (stderr += chunk));
    child.stdout.on('data', (chunk) => {
      trace.write(chunk);
      buffer += chunk;
      let newline;
      while ((newline = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, newline);
        buffer = buffer.slice(newline + 1);
        let event;
        try {
          event = JSON.parse(line);
        } catch {
          continue;
        }
        if (event.type === 'system' && event.subtype === 'init') {
          info.plugins = (event.plugins || []).map((p) => p.name);
          info.tools = event.tools;
        }
        if (event.type === 'result') {
          info.stop = event.subtype;
          info.cost_usd = event.total_cost_usd ?? null;
        }
      }
    });
    child.on('close', () => {
      clearTimeout(timer);
      info.seconds = Math.round((Date.now() - started) / 1000);
      if (info.stop === 'exit') info.stderr = stderr.slice(-1000);
      for (const page of walk(workspace).filter((f) => f.endsWith('.html'))) fs.copyFileSync(page, path.join(runDir, path.basename(page)));
      fs.writeFileSync(path.join(runDir, 'run.json'), JSON.stringify(info, null, 2));
      fs.rmSync(workspace, { recursive: true, force: true });
      trace.end(() => resolve(info));
    });
  });
}

async function main() {
  const { refs, opts } = parseArgs(process.argv.slice(2));
  checkNoPlugin();
  const parts = (opts['--case'] || '*').split('*').map((p) => p.replace(/[.+?^$(){}|[\]\\]/g, '\\$&'));
  const pattern = new RegExp(`^${parts.join('.*')}$`);
  const cases = fs
    .readdirSync(CASES)
    .filter((c) => pattern.test(c) && fs.existsSync(path.join(CASES, c, 'prompt.md')))
    .map(readCase);
  if (!cases.length) throw new Error(`run: no case matches ${opts['--case']}`);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const out = path.join(RESULTS, stamp);
  const arms = { old: refs[0], new: refs[1] };
  const model = opts['--model'] || DEFAULT_MODEL;
  const meta = { model, created: new Date().toISOString(), options: opts, arms: {} };
  for (const [arm, ref] of Object.entries(arms)) {
    exportSkill(ref, path.join(out, arm, 'skill'));
    meta.arms[arm] = { ref, cost_usd: 0, runs: 0, skipped: 0 };
  }
  const writeMeta = () => fs.writeFileSync(path.join(out, 'meta.json'), JSON.stringify(meta, null, 2));
  writeMeta();

  // Both arms take turns, so a change in the service during the eval hits both alike.
  const jobs = [];
  for (const c of cases) {
    const runs = Number(opts['--runs'] || c.runs);
    for (let n = 1; n <= runs; n++) for (const [arm, ref] of Object.entries(arms)) jobs.push({ ...c, arm, ref, n, model });
  }
  const limit = opts['--max-cost-usd'] === undefined ? Infinity : Number(opts['--max-cost-usd']);
  let next = 0;
  let done = 0;
  const worker = async () => {
    while (next < jobs.length) {
      const job = jobs[next++];
      const spent = meta.arms[job.arm];
      if (spent.cost_usd >= limit) {
        spent.skipped++;
        continue;
      }
      const info = await runCase(job, path.join(out, job.arm, 'skill'), path.join(out, job.arm, 'runs', `${job.name}-${job.n}`));
      spent.runs++;
      spent.cost_usd += info.cost_usd || 0;
      writeMeta();
      const cost = info.cost_usd === null ? '' : `, $${info.cost_usd.toFixed(2)}`;
      const plugin = info.plugins?.some((p) => /harmonia/i.test(p)) ? ', HARMONIA PLUGIN LOADED' : '';
      console.error(`[${++done}/${jobs.length}] ${job.arm} ${job.name}-${job.n}: ${info.stop}, ${info.seconds}s${cost}${plugin}`);
    }
  };
  await Promise.all(Array.from({ length: Math.min(WORKERS, jobs.length) }, worker));
  console.log(await gradeResults(out));
  console.log(`\nResults: ${out}`);
}

main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
