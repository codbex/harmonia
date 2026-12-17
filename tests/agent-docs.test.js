import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// The generator is CommonJS (like the other scripts/*.cjs); pull it in via require.
const require = createRequire(import.meta.url);
const { transform, readInputs, stripAgentNotes, GUIDES, OUT_DIR, REF_DIR, DOCS_URL } = require('../scripts/generate-agent-docs.cjs');
const { version } = require('../package.json');

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

// Regenerate in memory from the source docs and compare to what is committed.
const { files, warnings } = transform(readInputs());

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
    const committed = fs
      .readdirSync(REF_DIR)
      .filter((f) => f.endsWith('.md'))
      .sort();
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
      if (!rel.startsWith('references/') || rel === 'references/utility-classes.md' || rel === 'references/migration.md') continue;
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
