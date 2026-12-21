// Grades the pages an eval run wrote against the rules in the Harmonia skill
// (the "Rules" list in `SKILL.md`). Each page is rendered in Chromium against
// the local `dist/` and the Alpine.js in `node_modules`, with every other
// request aborted, and is checked twice:
//
// - Rendered: docked toolbars, tab bars, expansion panels, tables,
//   calendars and slot pickers inset from their box (rules 1, 3, 5 and 7),
//   a table alone in its box with a border of its own (rule 7), borders
//   that touch (rule 2) and visible button labels over two words (rule 4).
// - Markup: button labels and `x-text` literals over two words (rule 4), and
//   dialogs with both `x-h-dialog-close` and a Cancel, Close or Dismiss button
//   (rule 6). This pass also reaches into `x-if` and `x-for` templates and
//   closed dialogs, which the rendered pass cannot see.
//
// Usage:
//   node evals/grade-rules.cjs <results dir>   grade every run under it
//   node evals/grade-rules.cjs --self-test     run the controls
//
// A results dir holds the `<arm>/runs/<case>-<n>/` folders that
// `evals/run.cjs` writes. Each run gets a `grade.json` and a
// `screenshot.png`, and the results dir gets `report.md` and `report.json`.

// The functions passed to `page.evaluate` run in the page.
/* global document, getComputedStyle, NodeFilter, requestAnimationFrame, window */

const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('@playwright/test');
const { Window } = require('happy-dom');

const ROOT = path.join(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const ALPINE = path.join(ROOT, 'node_modules', 'alpinejs', 'dist');
const REFERENCES = path.join(ROOT, 'skills', 'harmonia', 'references');

const RULES = {
  1: 'Docked toolbars, tab bars and expansion panels flush with their box',
  2: 'No two borders touching',
  3: 'A table in a padded box closed by a border',
  4: 'Button labels of one or two words',
  5: 'The calendar and the slot picker flush with their box',
  6: 'One way to dismiss a dialog',
  7: 'A table alone in its box flush with the box',
};

const words = (text) => text.split(/\s+/).filter(Boolean).length;
const ruleOf = (finding) => Number(finding.match(/^R(\d)/)[1]);

// ---- Markup pass

function markupFindings(html) {
  const document = new Window().document;
  const holder = document.createElement('template');
  holder.innerHTML = html;
  // A template's content is a fragment of its own, so the search walks into
  // each one.
  const all = (root, selector) => {
    const found = [...root.querySelectorAll(selector)];
    for (const t of root.querySelectorAll('template')) found.push(...all(t.content, selector));
    return found;
  };
  const textOf = (el) => {
    const copy = el.cloneNode(true);
    copy.querySelectorAll('svg, [x-h-icon], .sr-only').forEach((x) => x.remove());
    let text = copy.textContent;
    for (const t of copy.querySelectorAll('template')) text += ' ' + t.content.textContent;
    return text.replace(/\s+/g, ' ').trim();
  };
  const findings = [];
  for (const button of all(holder.content, '[x-h-button]')) {
    // Spans switched by `x-show` hold one label each. The rendered pass reads
    // the one that shows.
    const label = button.querySelector(':scope > [x-show]') ? '' : textOf(button);
    if (words(label) > 2) findings.push(`R4 "${label}"`);
    for (const el of [button, ...button.querySelectorAll('[x-text]')]) {
      for (const literal of (el.getAttribute('x-text') || '').match(/'[^']*'|"[^"]*"|`[^`]*`/g) || []) {
        const text = literal.slice(1, -1).replace(/\s+/g, ' ').trim();
        if (words(text) > 2) findings.push(`R4 "${text}"`);
      }
    }
  }
  all(holder.content, '[x-h-dialog]').forEach((dialog, i) => {
    const dismiss = all(dialog, 'button, a, [x-h-button]')
      .filter((b) => !b.matches('[x-h-dialog-close]'))
      .map(textOf)
      .filter((text) => /^(cancel|close|dismiss)$/i.test(text));
    if (all(dialog, '[x-h-dialog-close]').length && dismiss.length) findings.push(`R6 dialog ${i + 1} has x-h-dialog-close and ${dismiss.join(', ')}`);
  });
  return [...new Set(findings)];
}

// ---- Rendered pass, run in the page. The page's body is the outermost box.

function renderedFindings() {
  const frame = document.body;
  const out = [];
  const cs = getComputedStyle;
  const alpha = (c) => {
    if (!c || c === 'transparent') return 0;
    const m = c.match(/^rgba?\(([^)]+)\)/);
    if (m) {
      const p = m[1].split(',');
      return p.length === 4 ? parseFloat(p[3]) : 1;
    }
    const a = c.match(/\/\s*([\d.]+)\s*\)$/);
    return a ? parseFloat(a[1]) : 1;
  };
  const vis = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
  };
  const sides = ['top', 'right', 'bottom', 'left'];
  const bw = (el) => {
    const s = cs(el);
    const o = {};
    for (const d of sides) {
      const w = parseFloat(s[`border-${d}-width`]);
      o[d] = w > 0 && !['none', 'hidden'].includes(s[`border-${d}-style`]) && alpha(s[`border-${d}-color`]) > 0 ? w : 0;
    }
    return o;
  };
  const effBg = (el) => {
    for (let e = el; e; e = e.parentElement) {
      const c = cs(e).backgroundColor;
      if (alpha(c) > 0) return c;
      if (e === frame) break;
    }
    return 'page';
  };
  const isBox = (el) => el === frame || sides.some((d) => bw(el)[d]) || cs(el).boxShadow !== 'none' || (alpha(cs(el).backgroundColor) > 0 && el.parentElement && cs(el).backgroundColor !== effBg(el.parentElement));
  const boxOf = (el) => {
    for (let e = el.parentElement; e; e = e.parentElement) if (e === frame || isBox(e) || e.matches('[x-h-split-panel]')) return e;
    return frame;
  };
  const name = (el) =>
    el === frame
      ? 'body'
      : el.tagName.toLowerCase() +
        ([...el.attributes]
          .filter((a) => a.name.startsWith('x-h-'))
          .map((a) => `[${a.name}]`)
          .join('') || (el.getAttribute('data-slot') ? `{${el.getAttribute('data-slot')}}` : ''));
  // Content beside the element in its box, such as a sidebar next to the main
  // area, is not padding, so a side is measured from the nearest edge of such
  // content where there is one: a visible sibling of the element or of an
  // ancestor below the box, wholly to that side and level with the element.
  const inset = (el, b) => {
    const r = el.getBoundingClientRect();
    const br = b.getBoundingClientRect();
    const w = bw(b);
    let left = br.left + w.left;
    let right = br.right - w.right;
    for (let a = el; a !== b && a.parentElement; a = a.parentElement) {
      for (const s of a.parentElement.children) {
        if (s === a || !vis(s)) continue;
        const sr = s.getBoundingClientRect();
        if (sr.bottom <= r.top || sr.top >= r.bottom) continue;
        if (sr.right <= r.left + 0.5) left = Math.max(left, sr.right);
        else if (sr.left >= r.right - 0.5) right = Math.min(right, sr.left);
      }
    }
    return { L: Math.round(r.left - left), R: Math.round(right - r.right) };
  };
  for (const [rule, sel] of [
    ['R1', '[x-h-toolbar],[x-h-tab-bar],[x-h-exp-panel]'],
    ['R5', '[x-h-calendar],[x-h-slot-picker]'],
  ]) {
    for (const el of document.querySelectorAll(sel)) {
      if ((rule === 'R1' && el.getAttribute('data-floating') === 'true') || !vis(el)) continue;
      const b = boxOf(el);
      const i = inset(el, b);
      if (i.L > 0 || i.R > 0) out.push(`${rule} ${name(el)} inset ${i.L}/${i.R} in ${name(b)}`);
    }
  }
  // Whether the element is the only content of its box: nothing else that
  // shows, element or text, beside it or beside an ancestor below the box.
  const alone = (el, b) => {
    for (let a = el; a !== b && a.parentElement; a = a.parentElement) {
      for (const s of a.parentElement.childNodes) {
        if (s === a) continue;
        if (s.nodeType === 3 ? s.textContent.trim() : s.nodeType === 1 && vis(s)) return false;
      }
    }
    return true;
  };
  // A table that is alone in its box belongs to rule 7, and one that shares
  // its box to rule 3, so one mistake is counted under one rule.
  for (const t of document.querySelectorAll('[x-h-table]')) {
    if (!vis(t)) continue;
    const c = t.closest('[x-h-table-container]');
    const h = t.querySelector('[x-h-table-header]');
    const bordered = c?.getAttribute('data-border') === 'true';
    const ref = c || t;
    const b = boxOf(ref);
    const i = inset(ref, b);
    if (alone(ref, b)) {
      if (i.L > 0 || i.R > 0 || bordered) out.push(`R7 ${name(ref)} alone in ${name(b)}, inset ${i.L}/${i.R}${bordered ? ', bordered' : ''}`);
      continue;
    }
    if (bordered || h?.getAttribute('data-bordered') === 'true') continue;
    if (i.L > 0 || i.R > 0) out.push(`R3 ${name(ref)} inset ${i.L}/${i.R} in ${name(b)}`);
  }
  const lines = [];
  for (const el of [frame, ...frame.querySelectorAll('*')]) {
    if (el.closest('svg') || el.closest('[x-h-calendar],[data-slot^=calendar],[x-h-date-picker],[x-h-slot-picker]') || !vis(el)) continue;
    const r = el.getBoundingClientRect();
    const b = bw(el);
    const cell = ['TD', 'TH', 'TR'].includes(el.tagName);
    if (b.top) lines.push({ el, cell, side: 'top', o: 'h', pos: r.top, th: b.top, a: r.left, z: r.right });
    if (b.bottom) lines.push({ el, cell, side: 'bottom', o: 'h', pos: r.bottom - b.bottom, th: b.bottom, a: r.left, z: r.right });
    if (b.left) lines.push({ el, cell, side: 'left', o: 'v', pos: r.left, th: b.left, a: r.top, z: r.bottom });
    if (b.right) lines.push({ el, cell, side: 'right', o: 'v', pos: r.right - b.right, th: b.right, a: r.top, z: r.bottom });
  }
  for (let x = 0; x < lines.length; x++) {
    for (let y = x + 1; y < lines.length; y++) {
      const p = lines[x];
      const q = lines[y];
      if (p.o !== q.o || p.el === q.el || (p.cell && q.cell)) continue;
      const gap = Math.max(p.pos, q.pos) - Math.min(p.pos + p.th, q.pos + q.th);
      const union = Math.max(p.pos + p.th, q.pos + q.th) - Math.min(p.pos, q.pos);
      if (gap > 0.5 || Math.min(p.z, q.z) - Math.max(p.a, q.a) <= 4 || union <= Math.max(p.th, q.th) + 0.5) continue;
      out.push(`R2 ${p.cell ? 'cell' : name(p.el)}:${p.side} ~ ${q.cell ? 'cell' : name(q.el)}:${q.side}`);
    }
  }
  for (const btn of document.querySelectorAll('[x-h-button]')) {
    if (!vis(btn)) continue;
    const tw = document.createTreeWalker(btn, NodeFilter.SHOW_TEXT);
    let t = '';
    let n;
    while ((n = tw.nextNode())) {
      const pe = n.parentElement;
      if (!pe.closest('.sr-only') && pe.checkVisibility({ checkVisibilityCSS: true })) t += ' ' + n.textContent;
    }
    t = t.replace(/\s+/g, ' ').trim();
    if (t.split(' ').filter(Boolean).length > 2) out.push(`R4 "${t}"`);
  }
  return [...new Set(out)];
}

// ---- Rendering

// Maps a CDN request for Harmonia or Alpine.js to the local file it stands
// for. A bare package URL gets the file a CDN serves for it.
function localFile(url) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(url).pathname);
  } catch {
    return null;
  }
  const base = path.posix.basename(pathname);
  const bare = !/\.\w+$/.test(base);
  if (/\/@codbex\/harmonia(@[^/]*)?(\/|$)/.test(pathname)) return path.join(DIST, bare ? 'harmonia.min.js' : base);
  if (/\/alpinejs(@[^/]*)?(\/|$)/.test(pathname)) return path.join(ALPINE, bare ? 'cdn.min.js' : base);
  return null;
}

const pages = new Map();
let served = 0;
let origin = null;
let server = null;

async function startServer() {
  server = http.createServer((req, res) => {
    const html = pages.get(req.url);
    res.writeHead(html === undefined ? 404 : 200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(html ?? '');
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  origin = `http://127.0.0.1:${server.address().port}`;
}

async function render(browser, html, screenshot) {
  // A count that never goes back, since renders run side by side and each
  // deletes its page when it ends.
  const id = `/page-${++served}.html`;
  pages.set(id, html);
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const blocked = new Set();
  const missing = new Set();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message.split('\n')[0]));
  await page.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith(origin)) return route.continue();
    const file = localFile(url);
    if (file && fs.existsSync(file)) return route.fulfill({ path: file });
    (file ? missing : blocked).add(url);
    return route.abort();
  });
  let started = false;
  let findings = [];
  try {
    await page.goto(origin + id, { waitUntil: 'load' });
    await page.waitForFunction(() => window.Alpine && document.querySelector('[data-slot]'), null, { timeout: 15000 });
    started = true;
    await page.evaluate(() => document.fonts.ready);
    // Let the first transitions start, then wait for every finite one to end.
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getComputedTiming().iterations === Infinity), null, { timeout: 10000 });
    findings = await page.evaluate(renderedFindings);
  } catch (e) {
    errors.push(e.message.split('\n')[0]);
  }
  if (screenshot) await page.screenshot({ path: screenshot, fullPage: true }).catch(() => {});
  await context.close();
  pages.delete(id);
  return { started, findings, blocked: [...blocked], missing: [...missing], errors };
}

async function pool(items, size, fn) {
  let next = 0;
  const worker = async () => {
    while (next < items.length) await fn(items[next++]);
  };
  await Promise.all(Array.from({ length: size }, worker));
}

// ---- Grading a run

function readTrace(file) {
  if (!fs.existsSync(file)) return null;
  const tools = [];
  const visit = (v) => {
    if (Array.isArray(v)) return v.forEach(visit);
    if (!v || typeof v !== 'object') return;
    if (v.type === 'tool_use' && typeof v.name === 'string') tools.push({ name: v.name, input: v.input || {} });
    Object.values(v).forEach(visit);
  };
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    try {
      visit(JSON.parse(line));
    } catch {
      // A line cut short when the run timed out.
    }
  }
  const counts = {};
  for (const t of tools) counts[t.name] = (counts[t.name] || 0) + 1;
  // An agent may also load a project skill by reading its SKILL.md.
  return {
    skill: tools.some((t) => t.name === 'Skill' || (t.name === 'Read' && /skills\/harmonia\/SKILL\.md$/.test(t.input.file_path || ''))),
    reads: [...new Set(tools.filter((t) => t.name === 'Read').map((t) => t.input.file_path))].filter(Boolean),
    tools: counts,
  };
}

function pickPage(dir, name) {
  const own = path.join(dir, `${name}.html`);
  if (fs.existsSync(own)) return own;
  const html = fs.readdirSync(dir).filter((f) => f.endsWith('.html'));
  return html.length === 1 ? path.join(dir, html[0]) : null;
}

async function gradeRun(browser, run) {
  const trace = readTrace(path.join(run.dir, 'trace.jsonl'));
  const file = pickPage(run.dir, run.case);
  if (!file) return { status: trace?.skill === false ? 'no skill' : 'no page', trace };
  const html = fs.readFileSync(file, 'utf8');
  const shown = await render(browser, html, path.join(run.dir, 'screenshot.png'));
  const findings = [...new Set([...shown.findings, ...markupFindings(html)])].sort();
  const status = !trace?.skill ? 'no skill' : !shown.started ? 'not started' : 'graded';
  return { status, page: path.basename(file), findings, blocked: shown.blocked, missing: shown.missing, errors: shown.errors, trace };
}

function listRuns(dir) {
  const runs = [];
  for (const arm of fs.readdirSync(dir).sort()) {
    const runsDir = path.join(dir, arm, 'runs');
    if (!fs.existsSync(runsDir)) continue;
    for (const name of fs.readdirSync(runsDir).sort()) runs.push({ arm, id: name, case: name.replace(/-\d+$/, ''), dir: path.join(runsDir, name) });
  }
  return runs;
}

function report(dir, runs) {
  const meta = fs.existsSync(path.join(dir, 'meta.json')) ? JSON.parse(fs.readFileSync(path.join(dir, 'meta.json'), 'utf8')) : { arms: {} };
  const arms = Object.keys(meta.arms).length ? Object.keys(meta.arms) : [...new Set(runs.map((r) => r.arm))];
  const summary = {};
  for (const arm of arms) {
    const mine = runs.filter((r) => r.arm === arm);
    const graded = mine.filter((r) => r.grade.status === 'graded');
    const rules = {};
    for (const rule of Object.keys(RULES)) {
      const hits = graded.map((r) => r.grade.findings.filter((f) => ruleOf(f) === Number(rule)).length);
      rules[rule] = { runs: hits.filter(Boolean).length, findings: hits.reduce((a, b) => a + b, 0) };
    }
    const setAside = mine.filter((r) => r.grade.status !== 'graded').map((r) => `${r.id}: ${r.grade.status}`);
    summary[arm] = { ref: meta.arms[arm]?.ref ?? arm, cost_usd: meta.arms[arm]?.cost_usd ?? null, runs: mine.length, graded: graded.length, rules, setAside };
  }
  const label = (arm) => `${arm} (${summary[arm].ref})`;
  const md = ['# Rule violations by arm', '', 'Each cell: runs that broke the rule at least once, out of the graded runs, then the count of distinct violations.', ''];
  md.push(`| Rule | ${arms.map(label).join(' | ')} |`, `| --- | ${arms.map(() => '---').join(' | ')} |`);
  for (const [rule, text] of Object.entries(RULES)) {
    md.push(`| ${rule}. ${text} | ${arms.map((a) => `${summary[a].rules[rule].runs}/${summary[a].graded}, ${summary[a].rules[rule].findings}`).join(' | ')} |`);
  }
  md.push('', '## Runs', '');
  for (const arm of arms) {
    const cost = summary[arm].cost_usd === null ? '' : `, cost $${summary[arm].cost_usd.toFixed(2)}`;
    md.push(`### ${label(arm)}`, '', `${summary[arm].graded} of ${summary[arm].runs} runs graded${cost}.`, '');
    for (const r of runs.filter((x) => x.arm === arm)) {
      const g = r.grade;
      const reads = (g.trace?.reads || []).map((f) => path.basename(f)).join(', ') || 'none';
      md.push(`- **${r.id}** (${g.status}): ${g.findings?.length ? g.findings.join(' | ') : 'no findings'}`);
      md.push(`  - read: ${reads}`);
      if (g.missing?.length) md.push(`  - missing locally: ${g.missing.join(', ')}`);
      if (g.blocked?.length) md.push(`  - blocked: ${g.blocked.join(', ')}`);
      if (g.errors?.length) md.push(`  - errors: ${g.errors.join(' | ')}`);
    }
    md.push('');
  }
  fs.writeFileSync(path.join(dir, 'report.md'), md.join('\n'));
  fs.writeFileSync(path.join(dir, 'report.json'), JSON.stringify({ summary, runs: runs.map((r) => ({ arm: r.arm, id: r.id, ...r.grade })) }, null, 2));
  return md.join('\n');
}

async function gradeResults(dir) {
  const runs = listRuns(dir);
  if (!runs.length) throw new Error(`grade-rules: no runs under ${dir}`);
  await startServer();
  const browser = await chromium.launch();
  try {
    await pool(runs, 4, async (run) => {
      run.grade = await gradeRun(browser, run);
      fs.writeFileSync(path.join(run.dir, 'grade.json'), JSON.stringify(run.grade, null, 2));
    });
  } finally {
    await browser.close();
    server.close();
  }
  return report(dir, runs);
}

// ---- Controls

const wrap = (body) =>
  '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">' +
  '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@codbex/harmonia/dist/harmonia.css">' +
  '<script src="https://cdn.jsdelivr.net/npm/@codbex/harmonia/dist/harmonia.min.js"></script>' +
  '<script defer src="https://cdn.jsdelivr.net/npm/alpinejs/dist/cdn.min.js"></script>' +
  `</head><body x-data style="width: 40rem">${body}</body></html>`;

const sidebarPage = (mainClass) =>
  `<div class="hbox" style="height: 10rem"><aside class="border-r" style="width: 10rem">Menu</aside><main class="${mainClass}"><div x-h-toolbar><span x-h-toolbar-title>Orders</span></div><div>Content</div></main></div>`;

const table = (attrs) => `<table x-h-table ${attrs}><thead x-h-table-header><tr x-h-table-row><th x-h-table-head>Item</th></tr></thead><tbody x-h-table-body><tr x-h-table-row><td x-h-table-cell>Cucumber</td></tr></tbody></table>`;

const dialog = (close, footer) =>
  '<div x-h-dialog-overlay><div x-h-dialog><div x-h-dialog-header><h2 x-h-dialog-title>Edit</h2>' +
  (close ? '<button x-h-dialog-close></button>' : '') +
  `</div><div x-h-dialog-footer>${footer.map((label) => `<button x-h-button>${label}</button>`).join('')}</div></div></div>`;

// One known break of each rule. Every rule must be reported.
const CONTROL = [
  '<main class="vbox border p-2"><div x-h-toolbar><span x-h-toolbar-title>Orders</span></div><div>Content</div></main>',
  `<main class="vbox border"><div x-h-table-container data-border="true">${table('data-borders="rows"')}</div></main>`,
  `<main class="vbox gap-2 border p-4"><h2>Stock</h2><div x-h-table-container>${table('')}</div></main>`,
  `<main class="border p-4"><div x-h-table-container data-border="true">${table('')}</div></main>`,
  '<main class="border p-4"><div x-h-calendar="{}" style="height: 20rem"></div></main>',
  '<div><button x-h-button>Add a new vegetable</button></div>',
  dialog(true, ['Cancel', 'Save']),
].join('');

// The html examples that follow a "Wrong" or "Correct" line in the skill.
function skillExamples() {
  const sources = [
    // `calendar` comes before `flush`, since its heading holds both and the first key found wins.
    ['agent-guidelines.md', { calendar: 5, flush: 1, 'two borders': 2, table: 3 }],
    ['table.md', { alone: 7 }],
  ];
  const out = [];
  for (const [file, ruleByHeading] of sources) {
    const md = fs.readFileSync(path.join(REFERENCES, file), 'utf8');
    let rule = null;
    const re = /^(#{2,3}) (.*)$|^(Wrong|Correct)[^\n]*:\n\n```html\n([\s\S]*?)```/gm;
    let m;
    while ((m = re.exec(md))) {
      if (m[1]) {
        const key = Object.keys(ruleByHeading).find((k) => m[2].toLowerCase().includes(k));
        rule = key ? ruleByHeading[key] : null;
      } else if (rule) {
        out.push({ name: `${file}, rule ${rule}, ${m[0].split('\n')[0].replace(/:$/, '')}`, html: wrap(m[4]), expect: m[3] === 'Wrong' ? [rule] : [] });
      }
    }
  }
  return out;
}

async function selfTest() {
  const checks = [
    { name: 'control page', html: wrap(CONTROL), expect: [1, 2, 3, 4, 5, 6, 7], exact: true },
    ...skillExamples(),
    { name: 'rule 3, Wrong: a table without a border beside a heading in a padded box', html: wrap(`<main class="vbox gap-2 border p-4"><h2>Stock</h2><div x-h-table-container>${table('')}</div></main>`), expect: [3], exact: true },
    { name: 'table.md, rule 7, Wrong: a bordered table alone in a padded box', html: wrap(`<main class="border p-4"><div x-h-table-container data-border="true">${table('')}</div></main>`), expect: [7], exact: true },
    { name: 'table.md, rule 7, Wrong: a table without a border alone in a padded box', html: wrap(`<main class="border p-4"><div x-h-table-container>${table('')}</div></main>`), expect: [7], exact: true },
    { name: 'rule 1, Correct: a toolbar beside a sidebar', html: wrap(sidebarPage('vbox flex-1')), expect: [] },
    { name: 'rule 1, Wrong: a toolbar in a padded box beside a sidebar', html: wrap(sidebarPage('vbox flex-1 border p-2')), expect: [1] },
    { name: 'button.md, rule 4, Wrong: Add a new vegetable', html: wrap('<button x-h-button>Add a new vegetable</button>'), expect: [4] },
    { name: 'button.md, rule 4, Correct: Add, Remove all', html: wrap('<button x-h-button>Add</button><button x-h-button>Remove all</button>'), expect: [] },
    { name: 'dialog.md, rule 6, Wrong: close and Cancel', html: wrap(dialog(true, ['Cancel'])), expect: [6] },
    { name: 'dialog.md, rule 6, Correct: Cancel and Save, no close', html: wrap(dialog(false, ['Cancel', 'Save'])), expect: [] },
    { name: 'dialog.md, rule 6, Correct: close and only Save', html: wrap(dialog(true, ['Save'])), expect: [] },
  ];
  await startServer();
  const browser = await chromium.launch();
  let failed = 0;
  try {
    for (const check of checks) {
      const shown = await render(browser, check.html);
      const findings = [...shown.findings, ...markupFindings(check.html)];
      const found = [...new Set(findings.map(ruleOf))].sort();
      const ok = shown.started && (check.exact || !check.expect.length ? found.join() === check.expect.join() : check.expect.every((r) => found.includes(r)));
      if (!ok) failed++;
      console.log(`${ok ? 'ok  ' : 'FAIL'} ${check.name}: expected ${check.expect.join(', ') || 'nothing'}, found ${found.join(', ') || 'nothing'}${shown.started ? '' : ' (page never started)'}`);
      if (!ok) for (const f of [...findings, ...shown.errors, ...shown.missing.map((u) => `missing ${u}`)]) console.log(`       ${f}`);
    }
  } finally {
    await browser.close();
    server.close();
  }
  console.log(failed ? `\n${failed} of ${checks.length} controls failed` : `\nall ${checks.length} controls passed`);
  return failed === 0;
}

module.exports = { gradeResults, markupFindings, selfTest };

if (require.main === module) {
  const arg = process.argv[2];
  const job = arg === '--self-test' ? selfTest() : arg ? gradeResults(path.resolve(arg)).then((md) => (console.log(md), true)) : Promise.reject(new Error('usage: node evals/grade-rules.cjs <results dir> | --self-test'));
  job.then(
    (ok) => (process.exitCode = ok ? 0 : 1),
    (e) => {
      console.error(e.message);
      process.exitCode = 1;
    }
  );
}
