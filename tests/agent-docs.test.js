import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import * as Harmonia from '../src/module.js';

// The generator is CommonJS (like the other scripts/*.cjs); pull it in via require.
const require = createRequire(import.meta.url);
const { transform, readInputs, stripAgentNotes, CONTENTS_MIN_LINES, MARKER_CLASSES, SCHEME_CLASSES, GUIDES, OUT_DIR, REF_DIR, DOCS_URL } = require('../scripts/generate-agent-docs.cjs');
const { version } = require('../package.json');

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

// Regenerate in memory from the source docs and compare to what is committed.
const { files, warnings } = transform(await readInputs());

describe('agent docs (skills/harmonia)', () => {
  it('has no source docs missing their directive block', () => {
    // A directive-bearing doc without a "Component attribute(s)" block means the
    // source doc drifted from the template. Fix the doc, do not silence this.
    expect(warnings, warnings.join('\n')).toEqual([]);
  });

  it('is not stale (matches the committed output)', () => {
    for (const [rel, content] of Object.entries(files)) {
      const committed = fs.readFileSync(path.join(OUT_DIR, rel), 'utf8');
      expect(committed, `skills/harmonia/${rel} is stale - run \`npm run agent-docs:generate\``).toBe(content);
    }
  });

  it('has no orphaned reference files (a removed doc left its reference behind)', () => {
    const committed = fs.readdirSync(REF_DIR).sort();
    const generated = Object.keys(files)
      .filter((rel) => rel.startsWith('references/'))
      .map((rel) => rel.slice('references/'.length))
      .sort();
    expect(committed).toEqual(generated);
  });

  it('does not leak VitePress-only example wrappers into references', () => {
    // <LiveExample> / <IconGallery> / <TemplateShowcase> are docs-site Vue
    // components; they must be stripped from the transcribed sections (they used
    // to leak through API Reference subsections that wrap an example).
    for (const [rel, content] of Object.entries(files)) {
      if (!rel.startsWith('references/')) continue;
      for (const tag of ['LiveExample', 'IconGallery', 'TemplateShowcase']) {
        expect(content, `skills/harmonia/${rel} leaks <${tag}>`).not.toContain(tag);
      }
    }
  });

  it('converts VitePress ::: containers instead of leaking them raw', () => {
    // ::: info/warning blocks are docs-site syntax; convertContainers() must
    // turn them into plain blockquotes (this used to leak into e.g. chip.md).
    for (const [rel, content] of Object.entries(files)) {
      if (!rel.startsWith('references/')) continue;
      for (const line of content.split('\n')) {
        expect(/^\s*:{3,}/.test(line), `skills/harmonia/${rel} leaks a raw ::: container line: "${line}"`).toBe(false);
      }
    }
  });

  it('strips <!-- skill:ignore --> regions (e.g. photo credits) from references', () => {
    // A skill:ignore region is docs-site-only prose; it must never reach a
    // reference (the carousel/bubble photo-attribution notes live in one).
    for (const [rel, content] of Object.entries(files)) {
      if (!rel.startsWith('references/')) continue;
      expect(content, `skills/harmonia/${rel} leaks a skill:ignore note`).not.toContain('via Pixabay');
      expect(content, `skills/harmonia/${rel} leaks a skill:ignore marker`).not.toContain('skill:ignore');
    }
    // The strip is scoped to the note: the examples (and their photos) remain.
    expect(files['references/carousel.md'], 'carousel reference lost its example images').toContain('ignartonosbg-mountains.jpg');
  });

  it('carries the full Examples section into each reference', () => {
    // Every example from the source doc ships in the reference (not just the
    // minimal one), so the old dangling "More examples..." teaser must be gone.
    for (const [rel, content] of Object.entries(files)) {
      expect(content, `skills/harmonia/${rel} still has the dangling docs-site teaser`).not.toContain('More examples in the docs site');
    }
    for (const name of ['### Clearable', '### Multiple', '### With groups']) {
      expect(files['references/select.md'], `select.md reference lost the "${name}" example`).toContain(name);
    }
  });

  it('carries Behavior constraints, Installation and Keyboard Handling into references', () => {
    // The split layout's nesting rule lives in a ::: info container inside
    // ## Behavior. Losing either the section or the container drops a constraint
    // whose violation fails silently at runtime.
    expect(files['references/split.md']).toContain('MUST be direct children');
    expect(files['references/select.md']).toContain('## Keyboard Handling');
    expect(files['references/i18next.md']).toContain('## Installation');
    expect(files['references/lucide.md']).toContain('## Installation');
  });

  it('links every reference to its docs-site page', () => {
    // A skill-only guide is never built into the site, so it has no page to link.
    const skillOnly = new Set(GUIDES.filter((guide) => guide.skillOnly).map((guide) => `references/${guide.slug}.md`));
    for (const [rel, content] of Object.entries(files)) {
      if (!rel.startsWith('references/') || !rel.endsWith('.md') || rel === 'references/utility-classes.md' || rel === 'references/migration.md') continue;
      if (skillOnly.has(rel)) {
        expect(content, `skills/harmonia/${rel} links a page the site does not have`).not.toContain('Full docs:');
        continue;
      }
      expect(content, `skills/harmonia/${rel} has no docs-site link`).toContain(`Full docs: ${DOCS_URL}/`);
    }
    expect(files['references/select.md']).toContain(`Full docs: ${DOCS_URL}/components/select.html`);
    expect(files['SKILL.md']).toContain(DOCS_URL);
    expect(files['llms.txt']).toContain(DOCS_URL);
  });

  it('makes no guessed binding or nesting claims', () => {
    // x-model support comes from the doc's own ### Model section (carried under
    // ## API), and not every directive set nests inside its first directive (a
    // tooltip sits after its trigger), so the generator infers neither.
    for (const [rel, content] of Object.entries(files)) {
      if (!rel.startsWith('references/')) continue;
      expect(content, `skills/harmonia/${rel} has a guessed Binding section`).not.toMatch(/^## Binding$/m);
      expect(content, `skills/harmonia/${rel} names a root directive`).not.toContain('is the root');
    }
  });

  it('transcribes the guides and stamps the package version', () => {
    for (const { slug } of GUIDES) {
      expect(files[`references/${slug}.md`], `the ${slug} guide was not transcribed`).toBeDefined();
      expect(files['SKILL.md'], `SKILL.md does not index the ${slug} guide`).toContain(`(references/${slug}.md)`);
    }
    expect(files['references/installation.md']).toContain(`@codbex/harmonia@${version}/dist/harmonia.min.js`);
    expect(files['references/installation.md']).not.toContain('__H_VER__');
    expect(files['SKILL.md']).toContain(`\`@codbex/harmonia\` ${version}`);
    expect(files['llms.txt']).toContain(`Documents version ${version}`);
  });

  it('generates a reference for every component', () => {
    // chart.js is documented under docs/charts/*, split.js under docs/layouts/split.
    const KNOWN_ELSEWHERE = new Set(['chart', 'split']);
    const components = fs
      .readdirSync(path.join(ROOT, 'src', 'components'))
      .filter((f) => f.endsWith('.js'))
      .map((f) => f.replace(/\.js$/, ''));
    for (const name of components) {
      if (KNOWN_ELSEWHERE.has(name)) continue;
      expect(files[`references/${name}.md`], `${name} component has no agent reference (add docs/components/${name}.md)`).toBeDefined();
    }
  });
});

describe('agent notes', () => {
  const page = [
    '# Gadget',
    '',
    'A gadget.',
    '',
    '## Usage',
    '',
    'Use it.',
    '',
    '## API Reference',
    '',
    '### Component attribute(s)',
    '',
    '```',
    'x-h-gadget',
    '```',
    '',
    '## Examples',
    '',
    '### Plain',
    '',
    '<LiveExample>',
    '',
    '```html',
    '<div x-h-gadget>Shown</div>',
    '## Agent Notes',
    '```',
    '',
    '</LiveExample>',
    '',
    '## Agent Notes',
    '',
    'See the common rules.',
    '',
    '### Keep a gadget short',
    '',
    'A long gadget wraps.',
    '',
    '<LiveExample>',
    '',
    '```html',
    '<div x-h-gadget>Hidden</div>',
    '```',
    '',
    '</LiveExample>',
    '',
  ].join('\n');
  const pitfalls = ['# Pitfalls', '', 'Common mistakes.', '', '## Never stack gadgets', '', 'They overlap.', ''].join('\n');
  const synthetic = transform([
    { category: 'components', label: 'Components', requireDirectives: true, slug: 'gadget', text: page },
    { category: 'guide', slug: 'pitfalls', summary: 'Common mistakes.', skillOnly: true, text: pitfalls },
  ]).files;

  it('removes the section from a page, and nothing else', () => {
    const stripped = stripAgentNotes(page);
    expect(stripped).not.toContain('Keep a gadget short');
    expect(stripped).not.toContain('Hidden');
    // The same words inside a code fence are an example, not the heading.
    expect(stripped).toBe(page.slice(0, page.lastIndexOf('## Agent Notes')).trimEnd() + '\n');
    expect(stripAgentNotes(pitfalls)).toBe(pitfalls);
  });

  it('carries the section into the reference, ahead of the directives', () => {
    const reference = synthetic['references/gadget.md'];
    const notes = reference.indexOf('\n## Agent Notes\n');
    expect(notes).toBeGreaterThan(-1);
    expect(notes).toBeLessThan(reference.indexOf('\n## Directive\n'));
    expect(reference).toContain('<div x-h-gadget>Hidden</div>');
    expect(reference).not.toContain('LiveExample');
  });

  it('transcribes a skill-only guide without a docs-site link', () => {
    expect(synthetic['references/pitfalls.md']).toContain('## Never stack gadgets');
    expect(synthetic['references/pitfalls.md']).not.toContain('Full docs:');
    expect(synthetic['SKILL.md']).toContain('(references/pitfalls.md)');
  });

  it('lists every rule once under Rules in SKILL.md', () => {
    const skill = synthetic['SKILL.md'];
    const rules = skill.slice(skill.indexOf('\n## Rules\n'), skill.indexOf('\n## Component index\n'));
    expect(rules.split('\n').filter((line) => line.startsWith('- '))).toEqual(['- Never stack gadgets ([details](references/pitfalls.md))', '- **Gadget:** Keep a gadget short ([details](references/gadget.md))']);
  });

  it('leaves the Rules section out when no page has a rule', () => {
    const none = transform([{ category: 'components', label: 'Components', requireDirectives: true, slug: 'gadget', text: stripAgentNotes(page) }]).files;
    expect(none['SKILL.md']).not.toContain('## Rules');
    // The words stay only in the example that shows them inside a code fence.
    expect(none['references/gadget.md'].indexOf('## Agent Notes')).toBeGreaterThan(none['references/gadget.md'].indexOf('## Examples'));
  });

  it('ships the rules of the docs', () => {
    expect(files['references/agent-guidelines.md'], 'the common page was not transcribed').toBeDefined();
    expect(files['references/button.md']).toContain('## Agent Notes');
    expect(files['references/toolbar.md']).toContain('## Agent Notes');
    expect(files['SKILL.md']).toContain('- **Button:** Keep button labels to one or two words ([details](references/button.md))');
  });
});

// The contents list of a reference: the line index of its heading and its
// entries, each { level, text, line } or null when the entry is malformed.
function contentsOf(reference) {
  const lines = reference.split('\n');
  const start = lines.indexOf('## Contents');
  if (start < 0) return null;
  const entries = [];
  for (let i = start + 2; lines[i]; i++) {
    const m = /^( {2})?- (.*) \(line (\d+)\)$/.exec(lines[i]);
    entries.push(m && { level: m[1] ? 3 : 2, text: m[2], line: Number(m[3]) });
  }
  return { start, entries };
}

const headingOf = (entry) => `${'#'.repeat(entry.level)} ${entry.text}`;

describe('contents list', () => {
  // Every 15th example shows a heading inside its code, which is not a section.
  const example = (n) => [`### Example ${n}`, '', '<LiveExample>', '', '```html', `<div x-h-gadget>${n}</div>`, ...(n % 15 === 0 ? ['## Not a heading'] : []), '```', '', '</LiveExample>', ''];
  const gadget = (count) =>
    [
      '# Gadget',
      '',
      'A gadget.',
      '',
      '## Usage',
      '',
      'Use it.',
      '',
      '## API Reference',
      '',
      '### Component attribute(s)',
      '',
      '```',
      'x-h-gadget',
      '```',
      '',
      '## Examples',
      '',
      ...Array.from({ length: count }, (_, i) => example(i + 1)).flat(),
    ].join('\n');
  const render = (count) => transform([{ category: 'components', label: 'Components', requireDirectives: true, slug: 'gadget', text: gadget(count) }]).files['references/gadget.md'];

  it('opens a long reference with every section and example, and the line each starts on', () => {
    const reference = render(30);
    const lines = reference.split('\n');
    const { start, entries } = contentsOf(reference);
    for (const entry of entries) expect(entry, 'a malformed contents entry').not.toBeNull();
    // Ahead of the first section, so a partial read from the top reaches it.
    expect(lines[start + entries.length + 3]).toBe('## Usage');
    // Every "##" and "###" heading after it, in order, and none from inside the code.
    const headings = [];
    let fenced = false;
    lines.forEach((line, i) => {
      if (line.startsWith('```')) fenced = !fenced;
      else if (!fenced && i > start && /^#{2,3} /.test(line)) headings.push(line);
    });
    expect(entries.map(headingOf)).toEqual(headings);
    expect(entries.map((entry) => entry.text)).toContain('Example 30');
    expect(entries.map((entry) => entry.text)).not.toContain('Not a heading');
    expect(reference).toContain('## Not a heading');
    for (const entry of entries) expect(lines[entry.line - 1], `"${entry.text}" is not at line ${entry.line}`).toBe(headingOf(entry));
  });

  it('leaves a short reference without one', () => {
    const reference = render(2);
    expect(reference.split('\n').length - 1).toBeLessThanOrEqual(CONTENTS_MIN_LINES);
    expect(contentsOf(reference)).toBeNull();
  });

  it('lists the sections and examples of every long reference, within a head -100 preview', () => {
    let listed = 0;
    for (const [rel, content] of Object.entries(files)) {
      if (!rel.startsWith('references/') || !rel.endsWith('.md')) continue;
      const lines = content.split('\n');
      const contents = contentsOf(content);
      if (!contents) {
        expect(lines.length - 1, `skills/harmonia/${rel} is long but has no contents list`).toBeLessThanOrEqual(CONTENTS_MIN_LINES);
        continue;
      }
      listed++;
      const { start, entries } = contents;
      expect(lines.length - 1 - (entries.length + 3), `skills/harmonia/${rel} is short but has a contents list`).toBeGreaterThan(CONTENTS_MIN_LINES);
      expect(start + entries.length + 3, `the contents list of skills/harmonia/${rel} runs past line 100`).toBeLessThanOrEqual(100);
      for (const entry of entries) {
        expect(entry, `skills/harmonia/${rel} has a malformed contents entry`).not.toBeNull();
        expect(lines[entry.line - 1], `skills/harmonia/${rel}: "${entry.text}" is not at line ${entry.line}`).toBe(headingOf(entry));
      }
    }
    expect(listed).toBeGreaterThan(0);
    expect(contentsOf(files['references/table.md'])).not.toBeNull();
    expect(contentsOf(files['references/testing.md'])).toBeNull();
  });
});

describe('utility-class allowlist (references/utility-classes.md)', () => {
  const ref = files['references/utility-classes.md'];

  it('is generated from the harmonia.css safelist', () => {
    expect(ref, 'utility-classes reference was not generated').toBeTruthy();
  });

  it('links every transcribed utility-class page', () => {
    const pages = Object.keys(files)
      .filter((rel) => /^references\/utility-classes-.+\.md$/.test(rel))
      .map((rel) => rel.slice('references/'.length));
    expect(pages.length, 'no docs/utility-classes pages were transcribed').toBeGreaterThan(0);
    for (const page of pages) {
      expect(ref, `utility-classes.md does not link ${page}`).toContain(`(${page})`);
    }
  });

  it('lists real Harmonia utility classes', () => {
    for (const cls of ['w-1/2', 'bg-primary', 'hbox', 'size-8', '-translate-x-4', 'text-sm', 'transition-[opacity,scale]']) {
      expect(ref, `expected "${cls}" in the allowlist`).toContain(cls);
    }
  });

  it('excludes Tailwind classes not shipped in harmonia.css', () => {
    // These are valid Tailwind but never safelisted, so they must not appear -
    // that is exactly the false assumption this reference exists to prevent.
    const tokens = new Set(ref.split(/\s+/));
    for (const cls of ['h-80', 'gap-20', 'bg-red-450', 'w-96', 'text-10xl']) {
      expect(tokens.has(cls), `"${cls}" must NOT be in the allowlist`).toBe(false);
    }
  });
});

// The classes utility-classes.md names, with each `!` and breakpoint form
// spelled out, plus the classes that are not utilities: what
// utility-classes.txt must hold.
function classesOf(reference) {
  const expected = new Set([...SCHEME_CLASSES, ...MARKER_CLASSES]);
  const lines = reference.split('\n');
  let section = '';
  let prefixes = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^#{2,3} /.test(line)) {
      section = line;
      prefixes = null;
      continue;
    }
    const label = /^((?:`[^`]+`\s*)+)apply/.exec(line);
    if (label) {
      prefixes = label[1].match(/`[^`]+`/g).map((prefix) => prefix.slice(1, -1));
      continue;
    }
    if (line !== '```') continue;
    const end = lines.indexOf('```', i + 1);
    const block = lines.slice(i + 1, end).join(' ');
    for (const cls of block.match(/\S+/g) || []) {
      if (section.startsWith('### Important')) expected.add(`${cls}!`);
      else if (prefixes) for (const prefix of prefixes) expected.add(`${prefix}${cls}`);
      else expected.add(cls);
    }
    prefixes = null;
    i = end;
  }
  return expected;
}

// Every directive the code registers, collected by running each plugin against
// a stand-in for Alpine that records `directive` and answers anything else with
// itself, as tests/entry-points.test.js collects the plugins.
function registeredDirectives() {
  const names = new Set();
  const stub = new Proxy(function () {}, {
    get: (_, prop) => {
      if (prop === 'directive') {
        return (name) => {
          names.add(`x-${name}`);
          return stub;
        };
      }
      return prop === 'then' || typeof prop === 'symbol' ? undefined : stub;
    },
    apply: () => stub,
  });
  Harmonia.registerComponents((plugin) => plugin(stub));
  Harmonia.I18next(stub);
  Harmonia.Lucide(stub);
  return names;
}

const listed = (text) => text.trimEnd().split('\n');

describe('lists for agents and the check script', () => {
  const classes = listed(files['references/utility-classes.txt']);
  const directives = listed(files['references/directives.txt']);

  it('lists every class utility-classes.md names, each form spelled out, and nothing else', () => {
    expect(classes).toEqual([...new Set(classes)].sort());
    expect(new Set(classes)).toEqual(classesOf(files['references/utility-classes.md']));
    for (const cls of ['w-full!', 'md:grid-cols-3', 'max-md:rounded-none', 'hbox', 'dark', 'light', 'outline-ring/50']) {
      expect(classes, `expected "${cls}" in utility-classes.txt`).toContain(cls);
    }
    for (const cls of ['h-80', 'md:border-r', 'bg-red-450', 'md:w-full!']) {
      expect(classes, `"${cls}" must NOT be in utility-classes.txt`).not.toContain(cls);
    }
  });

  it('lists only color scheme classes that globals.css defines, and markers whose variants ship', () => {
    const globals = fs.readFileSync(path.join(ROOT, 'src', 'styles', 'globals.css'), 'utf8');
    for (const cls of SCHEME_CLASSES) expect(globals, `globals.css has no .${cls} selector`).toMatch(new RegExp(`\\.${cls}\\b`));
    for (const cls of MARKER_CLASSES) {
      const variants = classes.filter((name) => name.startsWith(`${cls}-`) && name.includes(':'));
      expect(variants, `no ${cls}-* variant ships`).not.toEqual([]);
    }
  });

  it('lists every directive the code registers, each with its reference, and nothing else', () => {
    expect(directives).toEqual([...new Set(directives)].sort());
    for (const line of directives) {
      const [, reference] = line.split(' ');
      expect(files[`references/${reference}`], `directives.txt names a missing reference: "${line}"`).toBeDefined();
    }
    const documented = new Set(directives.map((line) => line.split(' ')[0]));
    const registered = registeredDirectives();
    expect(registered.size).toBeGreaterThan(250);
    const undocumented = [...registered].filter((name) => !documented.has(name));
    const unregistered = [...documented].filter((name) => !registered.has(name));
    expect(undocumented, 'registered but in no "Component attribute(s)" block').toEqual([]);
    expect(unregistered, 'documented but not registered').toEqual([]);
  });

  it('ships the check script as it is', () => {
    expect(files['scripts/check-markup.cjs']).toBe(fs.readFileSync(path.join(ROOT, 'scripts', 'skill', 'check-markup.cjs'), 'utf8'));
  });
});

describe('SKILL.md', () => {
  const skill = files['SKILL.md'];
  const frontmatter = skill.slice(4, skill.indexOf('\n---\n'));
  const field = (name) => (new RegExp(`^${name}: (.*)$`, 'm').exec(frontmatter) || [])[1];

  it('has a third-person description within the limits of the skill format', () => {
    const description = field('description');
    expect(description.startsWith('Builds ')).toBe(true);
    expect(description.length).toBeLessThanOrEqual(1024);
    // A YAML plain scalar ends a key at ": ", and the format allows no XML tags.
    expect(description).not.toContain(': ');
    expect(description).not.toMatch(/<[a-z]/i);
    expect(field('name')).toBe('harmonia');
    expect(field('allowed-tools')).toBe('Bash(node "${CLAUDE_SKILL_DIR}/scripts/check-markup.cjs" *), Bash(node ${CLAUDE_SKILL_DIR}/scripts/check-markup.cjs *)');
  });

  it('stays under 500 lines and runs the check script in its workflow', () => {
    expect(skill.split('\n').length).toBeLessThan(500);
    expect(skill).toContain('## Workflow');
    expect(skill).toContain('node "${CLAUDE_SKILL_DIR}/scripts/check-markup.cjs" <file or folder>...');
  });

  it('links only files the skill has', () => {
    for (const [, target] of skill.matchAll(/\]\(([^)]+)\)/g)) {
      if (/^https?:/.test(target)) continue;
      expect(files[target], `SKILL.md links ${target}, which the skill does not have`).toBeDefined();
    }
  });

  it('indexes every utility-class page, one link from SKILL.md', () => {
    const pages = Object.keys(files).filter((rel) => /^references\/utility-classes-.+\.md$/.test(rel));
    expect(pages.length).toBeGreaterThan(0);
    for (const page of pages) {
      expect(skill, `SKILL.md does not index ${page}`).toContain(`(${page})`);
      expect(files['llms.txt'], `llms.txt does not index ${page}`).toContain(`(${page})`);
    }
  });
});

describe('choosing between similar components', () => {
  const page = (title, usage) => [`# ${title}`, '', `A ${title.toLowerCase()}.`, '', '## Usage', '', ...usage, '', '## API Reference', '', '### Component attribute(s)', '', '```', `x-h-${title.toLowerCase()}`, '```', ''].join('\n');
  const gadget = page('Gadget', ['Use it for small things.', 'For a big thing, use a [Widget](/components/widget) instead.', '', '- For a list, use a [Widget](/components/widget).', '', 'Pair it with a [Thing](/components/thing#part).']);
  const widget = page('Widget', ['Use it for big things.']);
  const skill = transform([
    { category: 'components', label: 'Components', requireDirectives: true, slug: 'gadget', text: gadget },
    { category: 'components', label: 'Components', requireDirectives: true, slug: 'widget', text: widget },
  ]).files['SKILL.md'];
  const section = (text) => text.slice(text.indexOf('\n## Choosing between similar components\n'), text.indexOf('\n## Component index\n'));

  it('lists the usage sentences that link another page, pointing to its reference', () => {
    // The list item is not prose, and a page the skill has no reference for keeps only its label.
    expect(
      section(skill)
        .split('\n')
        .filter((line) => line.startsWith('- '))
    ).toEqual(['- **Gadget:** For a big thing, use a [Widget](references/widget.md) instead. Pair it with a Thing.']);
  });

  it('leaves the section out when no usage sentence links another page', () => {
    const none = transform([{ category: 'components', label: 'Components', requireDirectives: true, slug: 'widget', text: widget }]).files['SKILL.md'];
    expect(none).not.toContain('## Choosing between similar components');
  });

  it('ships the usage sentences of the docs', () => {
    expect(section(files['SKILL.md'])).toContain('- **Tooltip:** For content the user interacts with, such as links or buttons, use a [Popover](references/popover.md).');
    expect(section(files['SKILL.md'])).toContain('- **Date Time Picker:** For a date only, use the [Date Picker](references/date-picker.md). For a time only, use the [Time Picker](references/time-picker.md).');
  });
});
