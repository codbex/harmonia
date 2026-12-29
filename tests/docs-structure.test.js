import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// Reuse the generator's fence-aware parsing so this test and the shipped agent
// docs agree on what a doc's structure is. The generator is CommonJS.
const require = createRequire(import.meta.url);
const { outline, parseDoc, SOURCES, DOCS_DIR } = require('../scripts/generate-agent-docs.cjs');

// Collect every documentation page in the canonical doc groups.
const docs = [];
for (const src of SOURCES) {
  const dir = path.join(DOCS_DIR, src.dir);
  if (!fs.existsSync(dir)) continue;
  for (const file of fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .sort()) {
    docs.push({
      id: `${src.dir}/${file}`,
      group: src.dir,
      requireDirectives: src.requireDirectives,
      text: fs.readFileSync(path.join(dir, file), 'utf8'),
    });
  }
}

// Position of the first H2 with this exact text, or -1.
function h2Index(headings, text) {
  return headings.filter((h) => h.level === 2).findIndex((h) => h.text === text);
}

// Directives that set no data-slot of their own, so a page documenting only
// these needs no "Data Slots" table.
const NO_DATA_SLOT = new Set([
  // Add-ons: they sit on an element another component owns, which keeps that
  // component's slot.
  'x-h-activity-trigger',
  'x-h-backdrop-item',
  'x-h-button-group-radio',
  'x-h-code-block-copy',
  'x-h-file-preview',
  'x-h-file-size',
  'x-h-file-upload-trigger',
  'x-h-menu-trigger',
  'x-h-slot-picker-calendar',
  'x-h-slot-picker-next',
  'x-h-slot-picker-previous',
  'x-h-slot-picker-today',
  'x-h-table-group',
  'x-h-tooltip-trigger',
  // Behaviour utilities.
  'x-h-date-format',
  'x-h-fade',
  'x-h-focus',
  'x-h-include',
  'x-h-responsive',
  'x-h-scroll-area',
  'x-h-template',
  'x-h-translate',
]);

// The fixed sections of "## API Reference", in the order they must appear.
const API_SECTIONS = ['Component attribute(s)', 'Attributes', 'Modifiers', 'Model', 'Events', 'Configuration', 'CSS Variables', 'Data Slots'];

// Every heading inside "## API Reference", in order.
function apiHeadings(headings) {
  const start = headings.findIndex((h) => h.level === 2 && h.text === 'API Reference');
  if (start === -1) return [];
  const end = headings.findIndex((h, i) => i > start && h.level <= 2);
  return headings.slice(start + 1, end === -1 ? undefined : end);
}

// The H3 headings inside "## API Reference", in order.
function apiSubsections(headings) {
  return apiHeadings(headings).filter((h) => h.level === 3);
}

// The pages of the directives that add an element of their own beside the user's text,
// and so refuse a directive on their element that would replace it (`rejectContentDirectives`).
const REFUSES_CONTENT_DIRECTIVES = {
  'components/activity.md': ['x-h-activity-trigger'],
  'components/breadcrumb.md': ['x-h-breadcrumb-item'],
  'components/menu.md': ['x-h-menu-checkbox-item', 'x-h-menu-sub'],
  'components/navigation-menu.md': ['x-h-nav-trigger'],
  'components/sidebar.md': ['x-h-sidebar-group', 'x-h-sidebar-menu-item'],
  'components/table.md': ['x-h-table-group-button'],
  'components/tooltip.md': ['x-h-tooltip'],
  'components/tree.md': ['x-h-tree-row'],
};

describe('pages of directives that refuse a bound text on their own element', () => {
  it.each(Object.entries(REFUSES_CONTENT_DIRECTIVES))('%s names the refused directives and the error', (id, directives) => {
    const { text } = docs.find((doc) => doc.id === id);
    const rules = text.split('\n').filter((line) => line.includes('`x-text`, `x-html`, `x-h-translate`, `x-h-date-format` and `x-h-include`') && line.includes('throw an error'));
    // One statement for each directive the page documents with this rule.
    expect(rules.length, 'state which directives throw an error on this element').toBe(directives.length);
  });
});

describe('documentation page structure', () => {
  it('found doc pages to check', () => {
    expect(docs.length).toBeGreaterThan(50);
  });

  describe.each(docs)('$id', (doc) => {
    const headings = outline(doc.text);
    const h2 = headings.filter((h) => h.level === 2).map((h) => h.text);
    const parsed = parseDoc(doc.text);

    it('has exactly one H1 title', () => {
      expect(headings.filter((h) => h.level === 1).length).toBe(1);
    });

    it('has a description paragraph under the title', () => {
      expect(parsed.description, 'add a one-paragraph description after the H1').not.toBe('');
    });

    it('has the required outer sections: Usage, API Reference, Examples', () => {
      expect(h2, 'missing "## Usage"').toContain('Usage');
      expect(h2, 'missing "## API Reference"').toContain('API Reference');
      expect(h2, 'missing "## Examples"').toContain('Examples');
    });

    it('orders Usage before API Reference before Examples', () => {
      const usage = h2Index(headings, 'Usage');
      const api = h2Index(headings, 'API Reference');
      const examples = h2Index(headings, 'Examples');
      expect(usage, 'Usage must come before API Reference').toBeLessThan(api);
      expect(api, 'API Reference must come before Examples').toBeLessThan(examples);
    });

    it('places Installation directly after Usage', () => {
      const installation = h2Index(headings, 'Installation');
      if (installation === -1) return;
      expect(installation, 'Installation must directly follow Usage').toBe(h2Index(headings, 'Usage') + 1);
    });

    it('places Agent Notes last', () => {
      if (!h2.includes('Agent Notes')) return;
      expect(h2.at(-1), 'Agent Notes must be the last section of the page').toBe('Agent Notes');
      expect(h2.filter((text) => text === 'Agent Notes').length, 'a page has one Agent Notes section').toBe(1);
    });

    it('keeps Usage to when to use the component, without markup or code', () => {
      const usage = parsed.usage || '';
      expect(usage, 'move code out of "## Usage"').not.toContain('```');
      const mention = /(^|[^\w-])(x-h-[a-z]|data-[a-z])/.exec(usage);
      expect(mention && usage.slice(Math.max(0, mention.index - 40), mention.index + 40), 'move directives and attributes out of "## Usage"').toBeNull();
    });

    it('places Installation, Behavior, Keyboard Handling and Accessibility between Usage and API Reference', () => {
      const usage = h2Index(headings, 'Usage');
      const api = h2Index(headings, 'API Reference');
      for (const optional of ['Installation', 'Behavior', 'Keyboard Handling', 'Accessibility']) {
        const idx = h2Index(headings, optional);
        if (idx === -1) continue;
        expect(idx, `${optional} must come after Usage`).toBeGreaterThan(usage);
        expect(idx, `${optional} must come before API Reference`).toBeLessThan(api);
      }
    });

    it('keeps Installation, Behavior, Keyboard Handling and Accessibility out of API Reference', () => {
      const subsections = apiSubsections(headings).map((h) => h.text);
      for (const section of ['Installation', 'Behavior', 'Keyboard Handling', 'Accessibility']) {
        expect(subsections, `make "${section}" an H2 section before "## API Reference"`).not.toContain(section);
      }
    });

    it('uses canonical section names (no "Config", "Component attribute", or "Exampes")', () => {
      const texts = headings.map((h) => h.text);
      expect(texts, 'use "Configuration", not "Config"').not.toContain('Config');
      expect(texts, 'use "Component attribute(s)", not the singular').not.toContain('Component attribute');
      expect(texts, 'typo: use "Examples"').not.toContain('Exampes');
    });

    it('orders Attributes before Modifiers when both are present', () => {
      const attributes = headings.findIndex((h) => h.level === 3 && h.text === 'Attributes');
      const modifiers = headings.findIndex((h) => h.level === 3 && h.text === 'Modifiers');
      if (attributes !== -1 && modifiers !== -1) {
        expect(attributes, 'Attributes must come before Modifiers').toBeLessThan(modifiers);
      }
    });

    it('keeps the API Reference sections at H3, in their fixed order', () => {
      const order = apiSubsections(headings)
        .map((h) => API_SECTIONS.indexOf(h.text))
        .filter((i) => i !== -1);
      expect(order, `order the API Reference sections as ${API_SECTIONS.join(', ')}`).toEqual([...order].sort((a, b) => a - b));
      const nested = apiHeadings(headings).filter((h) => h.level > 3 && API_SECTIONS.includes(h.text));
      expect(
        nested.map((h) => h.text),
        'make these API Reference sections H3 headings'
      ).toEqual([]);
    });

    if (doc.requireDirectives) {
      it('documents its directives in a "Component attribute(s)" block', () => {
        expect(parsed.directives.length, 'add a "### Component attribute(s)" block listing the x-h-* directives').toBeGreaterThan(0);
      });
    }

    if (parsed.directives.some((d) => !NO_DATA_SLOT.has(d))) {
      it('lists its data-slot values in a "Data Slots" section, last in API Reference', () => {
        const subsections = apiSubsections(headings).map((h) => h.text);
        expect(subsections, 'add a "### Data Slots" table under "## API Reference"').toContain('Data Slots');
        expect(subsections.at(-1), '"### Data Slots" must be the last section of "## API Reference"').toBe('Data Slots');
      });
    }
  });
});
