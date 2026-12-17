// Generates the agent-facing skill (skills/harmonia/) from the VitePress docs
// and the utility-class safelist.
//
// The docs/ tree is the source of truth for components: this script transcribes
// each directive-bearing doc into an agent-optimized reference file, builds the
// SKILL.md router (with a generated component index) and an llms.txt index.
// Each reference carries the doc's Usage, Installation and Behavior prose, API
// tables, Keyboard Handling and Accessibility sections, and the FULL Examples
// section verbatim (every
// ```html block with its headings and surrounding prose - the examples are
// already written in the exact syntax a consumer types), plus a link to the
// component's page on the docs site. VitePress-only markup is normalized:
// example wrappers (<LiveExample> / <IconGallery> / <TemplateShowcase>) and
// internal links are stripped, and ::: info/warning containers become plain
// markdown blockquotes. Content wrapped in a <!-- skill:ignore --> ... <!--
// /skill:ignore --> region is docs-site-only and dropped entirely (the prose
// counterpart of a <LiveExample data-exclude="skill"> block).
//
// The opposite, content for agents that the site leaves out, is a page's last
// section, "## Agent Notes", and a guide marked `skillOnly` in GUIDES. The
// section is written into the reference ahead of the directives, because a long
// reference is often read only in part. Each "###" heading in it, and each "##"
// heading of a skill-only guide, is a rule, and SKILL.md lists them all under
// "Rules" so they are in context whichever references are opened. The
// site (docs/.vitepress/config.js) and the theme generator drop the section
// with stripAgentNotes(), exported below.
//
// The utility-class reference (references/utility-classes.md) is generated from
// src/styles/harmonia.css - the authoritative Tailwind safelist - so agents get
// the exact set of available classes rather than assuming all of Tailwind.
//
// The guide pages at the docs root (GUIDES) and every docs/utility-classes/*
// page are transcribed whole, after the same normalization, because they have
// no directive template to parse. Guides get their own index group, the
// utility-class pages are linked from references/utility-classes.md. The
// package version from package.json is stamped into SKILL.md and llms.txt and
// replaces the docs' __H_VER__ placeholder.
//
// Run with `npm run agent-docs:generate`. It also runs automatically on build.
// The pure transform() is exported so tests/agent-docs.test.js can assert the
// committed output is not stale without touching the filesystem.

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DOCS_DIR = path.join(ROOT, 'docs');
const OUT_DIR = path.join(ROOT, 'skills', 'harmonia');
const REF_DIR = path.join(OUT_DIR, 'references');

// The authoritative safelist of available utility classes. Only what this file
// compiles into harmonia.css exists at runtime, so the utility-class reference
// is generated from it (not the docs, which can drift, nor dist/harmonia.css,
// which also contains undocumented internal classes).
const HARMONIA_CSS = path.join(ROOT, 'src', 'styles', 'harmonia.css');
const UTILITY_LABEL = 'Utility classes';

// Canonical public docs site. Referenced from every generated reference file
// (per-component "Full docs" link) and from the SKILL.md / llms.txt headers.
const DOCS_URL = 'https://www.codbex.com/harmonia';

// Breaking changes only, extracted from the root CHANGELOG.md, so a coding
// agent migrating between versions gets signal without wading through every
// feature and bug fix. Requires every breaking-change bullet in the changelog
// to use the exact `- **Breaking: ...**` prefix (see references/migration.md
// generation below).
const CHANGELOG_PATH = path.join(ROOT, 'CHANGELOG.md');
const CHANGELOG_URL = 'https://github.com/codbex/harmonia/blob/main/CHANGELOG.md';
const MIGRATION_LABEL = 'Migration';

// The version the skill documents and the Alpine.js range it needs.
const PACKAGE_JSON = path.join(ROOT, 'package.json');

// Guide pages at the docs root, transcribed whole into references/<slug>.md.
// Their opening paragraphs introduce the page to a reader of the site rather
// than summing it up, so the index summary is set here. Overview pages, the
// coding-agent page and the support policy are left out on purpose.
// A `skillOnly` guide is written for agents and is never built into the site.
const GUIDES_LABEL = 'Guides';
const GUIDES = [
  { slug: 'agent-guidelines', summary: 'Rules for building pages with Harmonia that are not tied to one component, with examples.', skillOnly: true },
  { slug: 'installation', summary: 'Script tag, ES module and WebJar setup, CDN links and font configuration.' },
  { slug: 'dark-mode', summary: 'The light, dark and auto color schemes, switching them, and scoping a scheme to part of the page.' },
  { slug: 'custom-themes', summary: 'Restyling Harmonia through its theme CSS variables (colors, fonts, shadows, radius, spacing and opacity).' },
  { slug: 'testing', summary: 'Selecting Harmonia elements by `data-slot` in tests, scripts and stylesheets.' },
  { slug: 'extend-utility-classes', summary: 'Compiling any Tailwind class Harmonia does not ship, breakpoint and state variants of shipped classes included, with `harmonia-extend.css` in your own Tailwind CSS v4 build.' },
  { slug: 'rtl-support', summary: 'Right-to-left languages are not officially supported yet.' },
];

// docs/utility-classes/*.md explain what each class does, Harmonia-only ones
// (hbox, tile-*, fade-*) included. The prefix keeps their references apart from
// the components (docs/utility-classes/tile.md vs docs/components/tile.md).
const UTILITY_PAGES_DIR = 'utility-classes';
const UTILITY_PAGE_PREFIX = 'utility-classes-';

// The H2 that opens a page's agent-only section. It is the page's last section.
const AGENT_NOTES = 'Agent Notes';

// Doc subdirectories to transcribe, in index order. `requireDirectives` marks
// the directive-bearing groups where a missing directive block signals drift.
const SOURCES = [
  { dir: 'components', label: 'Components', requireDirectives: true },
  { dir: 'charts', label: 'Charts', requireDirectives: true },
  { dir: 'layouts', label: 'Layouts', requireDirectives: true },
  { dir: 'utilities', label: 'Utilities', requireDirectives: false },
  { dir: 'plugins', label: 'Plugins', requireDirectives: false },
];

// ---------------------------------------------------------------------------
// Markdown parsing helpers (fence-aware, section-driven; never line-count based)
// ---------------------------------------------------------------------------

function computeFenceMask(lines) {
  const mask = new Array(lines.length).fill(false);
  let inFence = false;
  for (let i = 0; i < lines.length; i++) {
    if (/^\s*```/.test(lines[i])) {
      mask[i] = true; // the fence toggle line itself is not a heading
      inFence = !inFence;
      continue;
    }
    mask[i] = inFence;
  }
  return mask;
}

function headingAt(lines, mask, i) {
  if (mask[i]) return null;
  const m = /^(#{1,6})\s+(.*)$/.exec(lines[i]);
  return m ? { level: m[1].length, text: m[2].trim() } : null;
}

// End index (exclusive) of the section opened by the heading at startIdx:
// the next heading whose level is <= the start heading's level.
function sectionEnd(lines, mask, startIdx) {
  const start = headingAt(lines, mask, startIdx);
  for (let i = startIdx + 1; i < lines.length; i++) {
    const h = headingAt(lines, mask, i);
    if (h && h.level <= start.level) return i;
  }
  return lines.length;
}

function findHeading(lines, mask, { level, match, from = 0, to = lines.length }) {
  for (let i = from; i < to; i++) {
    const h = headingAt(lines, mask, i);
    if (!h) continue;
    if (level && h.level !== level) continue;
    if (match && !match.test(h.text)) continue;
    return i;
  }
  return -1;
}

// The page without its "## Agent Notes" section, for the site and the theme
// generator. A page that has none is returned as it is.
function stripAgentNotes(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const mask = computeFenceMask(lines);
  const start = findHeading(lines, mask, { level: 2, match: new RegExp(`^${AGENT_NOTES}$`) });
  if (start < 0) return text;
  return (
    lines
      .slice(0, start)
      .concat(lines.slice(sectionEnd(lines, mask, start)))
      .join('\n')
      .trimEnd() + '\n'
  );
}

// The rules of a page's "## Agent Notes" section: its H3 headings.
function agentRules(lines, mask) {
  const start = findHeading(lines, mask, { level: 2, match: new RegExp(`^${AGENT_NOTES}$`) });
  if (start < 0) return [];
  const rules = [];
  for (let i = start + 1; i < sectionEnd(lines, mask, start); i++) {
    const h = headingAt(lines, mask, i);
    if (h && h.level === 3) rules.push(h.text);
  }
  return rules;
}

// Converts VitePress-internal markdown links to plain text: `[Menu](/components/menu)`
// and `[range mode](#anchor)` become broken pointers in a standalone reference,
// so keep the label and drop the target. Real http(s) links are left intact.
function stripInternalLinks(md) {
  return md.replace(/\[([^\]]+)\]\((\/|\.\/|\.\.\/|#)[^)]*\)/g, '$1');
}

// Runnable examples in the docs are wrapped in Vue components (<LiveExample>,
// <IconGallery>, <TemplateShowcase>) that exist only in the VitePress site. When a
// wrapper sits inside a section we transcribe verbatim (e.g. an API Reference
// subsection), drop the wrapper's own tag lines but keep the fenced example they
// contain. Fence-aware, so a wrapper name shown inside a code block is left intact.
const WRAPPER_TAG = /^<\/?(?:LiveExample|IconGallery|TemplateShowcase)(?:\s[^>]*)?\/?>$/;
function stripComponentWrappers(md) {
  const lines = md.split('\n');
  let inFence = false;
  const out = [];
  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      out.push(line);
      continue;
    }
    if (!inFence && WRAPPER_TAG.test(line.trim())) continue;
    out.push(line);
  }
  return out.join('\n');
}

// A doc example marked data-exclude="skill" (or "all") is site-only: drop the
// whole <LiveExample> block (wrapper tag, fence and any prose inside it) before
// transcription. Counterpart of the theming generator's data-exclude="generator"
// handling in scripts/generate-theming-fragments.cjs. Fence-aware.
function removeExcludedExamples(md) {
  const lines = md.split('\n');
  let inFence = false;
  let skipping = false;
  const out = [];
  for (const line of lines) {
    if (/^\s*```/.test(line)) inFence = !inFence;
    if (!inFence && !skipping) {
      const open = /^<LiveExample\b([^>]*)>/.exec(line.trim());
      const exclude = open ? (open[1].match(/data-exclude="([^"]*)"/) || [])[1] : undefined;
      if (exclude && exclude.split(/\s+/).some((token) => token === 'skill' || token === 'all')) {
        skipping = true;
        continue;
      }
    }
    if (skipping) {
      if (!inFence && /^<\/LiveExample>$/.test(line.trim())) skipping = false;
      continue;
    }
    out.push(line);
  }
  return out.join('\n');
}

// A <!-- skill:ignore --> ... <!-- /skill:ignore --> region is docs-site-only
// (e.g. a photo-attribution note): drop it entirely before transcription so it
// never reaches an agent reference. The markers are HTML comments, invisible in
// the rendered docs; the wrapped markdown stays visible on the site. The prose
// counterpart of the <LiveExample data-exclude="skill"> hook above. Fence-aware.
function removeSkillIgnored(md) {
  const lines = md.split('\n');
  let inFence = false;
  let skipping = false;
  const out = [];
  for (const line of lines) {
    if (/^\s*```/.test(line)) inFence = !inFence;
    if (!inFence && !skipping && /^\s*<!--\s*skill:ignore\s*-->\s*$/.test(line)) {
      skipping = true;
      continue;
    }
    if (skipping) {
      if (!inFence && /^\s*<!--\s*\/skill:ignore\s*-->\s*$/.test(line)) skipping = false;
      continue;
    }
    out.push(line);
  }
  return out.join('\n');
}

// VitePress `::: info|tip|warning|...` custom containers are site-only syntax;
// left as-is they leak raw `:::` lines into the references. Convert each to a
// plain markdown blockquote: the opening line becomes `> **Label:** Title`,
// body lines get a `> ` prefix, and the closing `:::` is dropped. Fence-aware.
// Unknown container types fall back to the capitalized type name so no
// container can ever pass through unconverted. A `::: code-group` only shows
// its fences as tabs on the site, so its marker lines are dropped and the
// fences (whose `html [NPM]` info strings name the tab) pass through as they are.
const CONTAINER_LABELS = { info: 'Note', tip: 'Tip', warning: 'Warning', danger: 'Caution', details: 'Details' };
function convertContainers(md) {
  const lines = md.split('\n');
  let inFence = false;
  let inContainer = false;
  let inCodeGroup = false;
  const out = [];
  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      out.push(inContainer ? `> ${line}` : line);
      continue;
    }
    if (inFence) {
      out.push(inContainer ? `> ${line}` : line);
      continue;
    }
    const open = /^:{3,}\s*(\S+)\s*(.*)$/.exec(line);
    if (open && !inContainer && !inCodeGroup && open[1].toLowerCase() === 'code-group') {
      inCodeGroup = true;
      continue;
    }
    if (inCodeGroup && /^:{3,}\s*$/.test(line)) {
      inCodeGroup = false;
      continue;
    }
    if (open && !inContainer) {
      inContainer = true;
      const type = open[1].toLowerCase();
      const label = CONTAINER_LABELS[type] || type.charAt(0).toUpperCase() + type.slice(1);
      out.push(open[2] ? `> **${label}:** ${open[2].trim()}` : `> **${label}:**`);
      continue;
    }
    if (inContainer && /^:{3,}\s*$/.test(line)) {
      inContainer = false;
      continue;
    }
    out.push(inContainer ? (line.trim() ? `> ${line}` : '>') : line);
  }
  return out.join('\n');
}

function extractTitleAndDescription(lines, mask) {
  const ti = findHeading(lines, mask, { level: 1 });
  const title = ti >= 0 ? headingAt(lines, mask, ti).text : null;
  let i = ti + 1;
  while (i < lines.length && lines[i].trim() === '') i++;
  const buf = [];
  while (i < lines.length && lines[i].trim() !== '' && !headingAt(lines, mask, i)) {
    buf.push(lines[i].trim());
    i++;
  }
  return { title, description: stripInternalLinks(buf.join(' ').trim()) };
}

function extractDirectives(lines, headingIdx) {
  let i = headingIdx + 1;
  while (i < lines.length && lines[i].trim() === '') i++;
  if (i >= lines.length || !/^\s*```/.test(lines[i])) return [];
  i++;
  const out = [];
  while (i < lines.length && !/^\s*```/.test(lines[i])) {
    const t = lines[i].trim();
    if (t) out.push(t);
    i++;
  }
  return out;
}

// Returns { directives, apiDetails } from every "API Reference" section, at any
// heading level (a few docs, e.g. calendar, nest one per variant). Directives
// are unioned across all "Component attribute(s)" blocks; apiDetails is those
// sections verbatim MINUS the directive blocks (which we render separately).
function extractApi(lines, mask) {
  const directives = [];
  const parts = [];

  for (let i = 0; i < lines.length; i++) {
    const h = headingAt(lines, mask, i);
    if (!h || !/component attribute/i.test(h.text)) continue;
    for (const d of extractDirectives(lines, i)) {
      if (!directives.includes(d)) directives.push(d);
    }
  }

  for (let i = 0; i < lines.length; i++) {
    const h = headingAt(lines, mask, i);
    if (!h || !/api reference/i.test(h.text)) continue;
    const end = sectionEnd(lines, mask, i);
    const excludes = [];
    for (let j = i + 1; j < end; j++) {
      const hh = headingAt(lines, mask, j);
      if (hh && /component attribute/i.test(hh.text)) excludes.push([j, sectionEnd(lines, mask, j)]);
    }
    const detail = [];
    for (let j = i + 1; j < end; j++) {
      if (excludes.some(([s, e]) => j >= s && j < e)) continue;
      detail.push(lines[j]);
    }
    const trimmed = detail.join('\n').trim();
    if (trimmed) parts.push(trimmed);
    i = end - 1;
  }

  return { directives, apiDetails: stripComponentWrappers(stripInternalLinks(parts.join('\n\n'))) };
}

// Verbatim body of the H2 section with the given name (`## Usage`,
// `## Installation`, `## Behavior`, `## Keyboard Handling`, `## Accessibility`,
// `## Examples` -
// the canonical section set enforced by tests/docs-structure.test.js),
// normalized for a standalone reference (internal links and VitePress wrappers
// removed). Returns null when the section is missing or empty.
function extractSection(lines, mask, name) {
  const match = new RegExp(`^${name}$`, 'i');
  const start = findHeading(lines, mask, { level: 2, match });
  if (start < 0) return null;
  const end = sectionEnd(lines, mask, start);
  const body = stripComponentWrappers(stripInternalLinks(lines.slice(start + 1, end).join('\n'))).trim();
  return body || null;
}

function parseDoc(text) {
  const lines = convertContainers(removeExcludedExamples(removeSkillIgnored(text.replace(/\r\n/g, '\n')))).split('\n');
  const mask = computeFenceMask(lines);
  const { title, description } = extractTitleAndDescription(lines, mask);
  const { directives, apiDetails } = extractApi(lines, mask);
  return {
    title,
    description,
    directives,
    apiDetails,
    usage: extractSection(lines, mask, 'Usage'),
    installation: extractSection(lines, mask, 'Installation'),
    behavior: extractSection(lines, mask, 'Behavior'),
    keyboard: extractSection(lines, mask, 'Keyboard Handling'),
    accessibility: extractSection(lines, mask, 'Accessibility'),
    examples: extractSection(lines, mask, 'Examples'),
    agentNotes: extractSection(lines, mask, AGENT_NOTES),
    agentRules: agentRules(lines, mask),
  };
}

// Fence-aware heading outline of a doc: [{ level, text }] in document order.
// Exported for tests/docs-structure.test.js so it shares this file's parsing.
function outline(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const mask = computeFenceMask(lines);
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const h = headingAt(lines, mask, i);
    if (h) out.push(h);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

function firstSentence(text) {
  if (!text) return '';
  const m = /^(.*?[.!?])(\s|$)/.exec(text);
  return (m ? m[1] : text).trim();
}

function renderReference(doc, docUrl) {
  const out = [];
  out.push(`# ${doc.title}`);
  out.push('');
  if (doc.description) {
    out.push(doc.description);
    out.push('');
  }
  out.push('Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.');
  out.push('');

  if (doc.usage) {
    out.push('## Usage');
    out.push('');
    out.push(doc.usage);
    out.push('');
  }

  if (doc.installation) {
    out.push('## Installation');
    out.push('');
    out.push(doc.installation);
    out.push('');
  }

  if (doc.behavior) {
    out.push('## Behavior');
    out.push('');
    out.push(doc.behavior);
    out.push('');
  }

  if (doc.agentNotes) {
    out.push(`## ${AGENT_NOTES}`);
    out.push('');
    out.push(doc.agentNotes);
    out.push('');
  }

  if (doc.directives.length === 1) {
    out.push('## Directive');
    out.push('');
    out.push(`- \`${doc.directives[0]}\``);
    out.push('');
  } else if (doc.directives.length > 1) {
    out.push('## Directives');
    out.push('');
    out.push('These directives make up one component. Arrange them as the Examples show:');
    out.push('');
    for (const d of doc.directives) out.push(`- \`${d}\``);
    out.push('');
  }

  if (doc.apiDetails) {
    out.push('## API');
    out.push('');
    out.push(doc.apiDetails);
    out.push('');
  }

  if (doc.keyboard) {
    out.push('## Keyboard Handling');
    out.push('');
    out.push(doc.keyboard);
    out.push('');
  }

  if (doc.accessibility) {
    out.push('## Accessibility');
    out.push('');
    out.push(doc.accessibility);
    out.push('');
  }

  if (doc.examples) {
    out.push('## Examples');
    out.push('');
    out.push(doc.examples);
    out.push('');
  }

  if (docUrl) {
    out.push(`Full docs: ${docUrl}`);
    out.push('');
  }

  out.push('## Notes');
  out.push('');
  out.push('- Directive values are Alpine expressions, so quote string literals: `x-h-...="\'Label\'"`.');
  out.push('- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.');
  out.push('');

  return (
    out
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trimEnd() + '\n'
  );
}

// A guide or utility-class page has no directive template to parse, so it is
// transcribed whole: leading frontmatter dropped, the same normalization as a
// component section, the docs' __H_VER__ placeholder replaced with the package
// version (as docs/.vitepress/config.js does for the site), plus the docs link,
// which a skill-only guide has none of.
function renderGuide(text, docUrl, version) {
  const source = text.replace(/\r\n/g, '\n').replace(/^---\n[\s\S]*?\n---\n/, '');
  let body = stripComponentWrappers(stripInternalLinks(convertContainers(removeExcludedExamples(removeSkillIgnored(source)))));
  if (version) body = body.replace(/__H_VER__/g, version);
  return (
    [body.trim(), '', docUrl ? `Full docs: ${docUrl}` : '']
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trimEnd() + '\n'
  );
}

const SKILL_FRONTMATTER = `---
name: harmonia
description: How to build UIs with the Harmonia Alpine.js component library (@codbex/harmonia). Use when adding, wiring, styling or theming Harmonia UI components (x-h-* directives such as buttons, dialogs, selects, tables, date pickers), choosing its utility classes, writing tests against Harmonia markup, or upgrading between Harmonia versions, in a project that depends on @codbex/harmonia.
---`;

// One line naming the documented version, so an agent can tell when the skill
// it reads does not match the version the project has installed.
function versionLine(pkg) {
  if (!pkg) return null;
  const alpine = pkg.alpine ? ` (Alpine.js ${pkg.alpine})` : '';
  return `This skill documents \`@codbex/harmonia\` ${pkg.version}${alpine}. If the project has a different version installed, read the copy shipped in \`node_modules/@codbex/harmonia/skills/harmonia/\` instead, which matches it, and check [Migration](references/migration.md) for breaking changes in between.`;
}

// rules: [{ text, href, component }] - the rule headings of the skill-only
// guides, then those of each page's Agent Notes (`component` is the page title).
function renderSkill(index, pkg, rules = []) {
  const out = [];
  out.push(SKILL_FRONTMATTER);
  out.push('');
  out.push('<!-- AUTO-GENERATED by scripts/generate-agent-docs.cjs from docs/. Edit that script (or the source docs), then run `npm run build`. -->');
  out.push('');
  out.push('# Harmonia');
  out.push('');
  out.push(
    'Harmonia is a UI component library for [Alpine.js](https://alpinejs.dev/), built with Tailwind CSS. Components are Alpine directives: you add `x-h-*` attributes to plain HTML elements and the library upgrades them. There is no JSX and no component-tag syntax.'
  );
  out.push('');
  out.push(`Full documentation: ${DOCS_URL}/`);
  out.push('');
  const version = versionLine(pkg);
  if (version) {
    out.push(version);
    out.push('');
  }
  out.push('## How to use this skill');
  out.push('');
  out.push(
    'Find the component in the index below and open its file under `references/`. Each reference lists the directive set, its attributes, its `x-model` binding (under Model), its `data-slot` values, and working examples you can adapt. For setup, dark mode, theming, testing, or classes Harmonia does not ship, open the matching guide. Load only the reference(s) you need.'
  );
  out.push('');
  out.push('## Setup');
  out.push('');
  out.push('Harmonia requires Alpine.js as a peer dependency and ships a CSS file that must be linked.');
  out.push('');
  out.push('### Script tag (auto-registers on `alpine:init`)');
  out.push('');
  out.push('```html');
  out.push('<script src="/path/to/node_modules/@codbex/harmonia/dist/harmonia.min.js"></script>');
  out.push('<link href="/path/to/node_modules/@codbex/harmonia/dist/harmonia.css" rel="stylesheet" />');
  out.push('<script defer src="/path/to/node_modules/alpinejs/dist/cdn.min.js"></script>');
  out.push('```');
  out.push('');
  out.push('### ES module (register manually)');
  out.push('');
  out.push('```js');
  out.push("import Alpine from 'alpinejs';");
  out.push("import registerComponents from '@codbex/harmonia';");
  out.push('');
  out.push('registerComponents(Alpine.plugin); // register every component');
  out.push('Alpine.start();');
  out.push('```');
  out.push('');
  out.push("Import the CSS (`@codbex/harmonia/dist/harmonia.css`) too. For selective registration, import named exports (`import { Button, Card } from '@codbex/harmonia'`) and call `Alpine.plugin(Button)` per component.");
  out.push('');
  out.push(
    'Fonts are not bundled. Harmonia uses Open Sans by default and expects the page to load it. The same `dist/` files can be served from any npm CDN, and the opt-in plugins (Lucide, i18next) ship bundles of their own. The [Installation](references/installation.md) guide covers all of this.'
  );
  out.push('');
  out.push('## Conventions that apply to every component');
  out.push('');
  out.push('- **Directive prefix.** Alpine directives registered as `h-<name>` are written as `x-h-<name>` in HTML (for example `x-h-button`, `x-h-date-picker`).');
  out.push(
    '- **Values are Alpine expressions.** A string literal must be quoted inside the attribute value: `x-h-accordion-trigger="\'Section title\'"`, not `x-h-accordion-trigger="Section title"`. A bare word is read as a variable reference.'
  );
  out.push(
    '- **Compound components are directive sets.** Arrange them as the reference examples show. Most nest inside a root directive, while a few (tooltip, popover) sit right after their trigger. A child placed outside the parent it needs throws a descriptive error at runtime.'
  );
  out.push('- **Modifiers are dot suffixes.** For example `x-h-accordion.single`, `x-h-accordion-item.default`.');
  out.push(
    '- **Styling is attribute-driven.** Common attributes are `data-size` (for example `sm` / `md`), `data-variant` (for example `primary` / `negative`), and `data-align` for popovers/menus. See each reference for the exact values.'
  );
  out.push(
    '- **`data-slot` is public API.** Every component sets `data-slot` on its element and on the key elements it creates, and each reference lists the values under "Data Slots". Select Harmonia elements in tests, scripts and CSS with `[data-slot="..."]`, never by Tailwind class, tag name or DOM position, and never set or change `data-slot` on a Harmonia element yourself. See the [Testing](references/testing.md) guide.'
  );
  out.push(
    '- **Utility classes are a curated subset, NOT all of Tailwind.** Only the classes compiled into `harmonia.css` exist. An arbitrary Tailwind class that is not shipped (for example `h-80`, `gap-20`, `bg-red-450`) silently does nothing. Before using any utility class, confirm it is in the [Utility classes](references/utility-classes.md) reference, which also links a page per class family explaining what the classes do, Harmonia-only ones such as `hbox`, `vbox`, `tile-*` and `fade-*` included. For a value with no matching class, use an inline `style`, or, when the project runs its own Tailwind CSS v4 build, compile any other Tailwind class with `harmonia-extend.css`, a breakpoint or state variant of a shipped class included (for example `md:border-r` or `lg:pl-8`). See [Extend Utility Classes](references/extend-utility-classes.md).'
  );
  out.push('- **Form controls use `x-model`.** Inputs, selects, checkboxes, radios, ranges, switches, and the date/time pickers bind their value with Alpine `x-model`.');
  out.push('- **Light and dark modes** are handled automatically. To switch or scope the color scheme, see the [Dark Mode](references/dark-mode.md) guide and the [Theme](references/theme.md) utility.');
  out.push('- **Theming uses CSS variables.** Change colors, fonts, radius and shadows by overriding the theme variables. See the [Theme Customization](references/custom-themes.md) guide.');
  out.push('- **Accessibility.** Components set sensible ARIA roles and a default `aria-label` only when the author has not set one; provide your own labels where the content is not self-describing.');
  out.push('');
  if (rules.length) {
    out.push('## Rules');
    out.push('');
    out.push('Check every page you write against these rules before you finish. Each one is explained, with examples, in the reference it links to.');
    out.push('');
    for (const rule of rules) out.push(`- ${rule.component ? `**${rule.component}:** ` : ''}${rule.text} ([details](${rule.href}))`);
    out.push('');
  }
  out.push('## Component index');
  out.push('');
  out.push(index.trim());
  out.push('');
  return (
    out
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trimEnd() + '\n'
  );
}

function renderIndex(groups) {
  const out = [];
  for (const group of groups) {
    if (!group.entries.length) continue;
    out.push(`### ${group.label}`);
    out.push('');
    out.push('| Name | Description | Reference |');
    out.push('| ---- | ----------- | --------- |');
    for (const e of group.entries) {
      out.push(`| ${e.title} | ${e.summary} | [${e.slug}](${e.href}) |`);
    }
    out.push('');
  }
  return out.join('\n');
}

function renderLlms(groups, pkg) {
  const out = [];
  out.push('# Harmonia');
  out.push('');
  out.push(`> A UI component library for Alpine.js (@codbex/harmonia). Components are \`x-h-*\` directives added to plain HTML. Full usage per component is in the linked reference files; start from SKILL.md. Docs site: ${DOCS_URL}/`);
  out.push('');
  if (pkg) {
    out.push(`Documents version ${pkg.version}${pkg.alpine ? ` (Alpine.js ${pkg.alpine})` : ''}.`);
    out.push('');
  }
  for (const group of groups) {
    if (!group.entries.length) continue;
    out.push(`## ${group.label}`);
    out.push('');
    for (const e of group.entries) {
      out.push(`- [${e.title}](${e.href}): ${e.summary}`);
    }
    out.push('');
  }
  return (
    out
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trimEnd() + '\n'
  );
}

// ---------------------------------------------------------------------------
// Migration reference, parsed from CHANGELOG.md
// ---------------------------------------------------------------------------

// Splits CHANGELOG.md into per-version blocks (newest first, matching the
// file), then keeps only the `- **Breaking: ...**` bullets in each block -
// every other bullet is a feature or a fix, irrelevant to migrating between
// versions. A bullet immediately followed by a fenced code block (a before/
// after snippet) keeps that block, since it is part of the same explanation.
// Returns [{ version, warning, bullets: [string] }], versions with zero
// bullets omitted from the reference but still checked for the `breaking`
// keyword so a mislabeled future entry produces a build warning instead of
// silently vanishing from the generated reference.
function extractBreakingChanges(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const versionStarts = [];
  lines.forEach((line, i) => {
    const m = line.match(/^## (v\S+)/);
    if (m) versionStarts.push({ version: m[1], start: i });
  });

  const versions = [];
  for (let v = 0; v < versionStarts.length; v++) {
    const { version, start } = versionStarts[v];
    const end = v + 1 < versionStarts.length ? versionStarts[v + 1].start : lines.length;
    const body = lines.slice(start, end);

    const bullets = [];
    for (let i = 0; i < body.length; i++) {
      if (!/^-\s+\*\*Breaking:/.test(body[i])) continue;
      let bullet = body[i];
      let next = i + 1;
      while (next < body.length && body[next].trim() === '') next++;
      if (next < body.length && /^\s*```/.test(body[next])) {
        const fenceLines = [body[next]];
        let j = next + 1;
        while (j < body.length && !/^\s*```/.test(body[j])) fenceLines.push(body[j++]);
        if (j < body.length) fenceLines.push(body[j]);
        bullet += '\n\n' + fenceLines.join('\n');
      }
      bullets.push(bullet);
    }

    const mentionsBreaking = /\bbreaking\b/i.test(body.join('\n')) && !/\bno breaking\b/i.test(body.join('\n'));
    const warning = bullets.length === 0 && mentionsBreaking ? `CHANGELOG.md ${version} mentions "breaking" but has no "- **Breaking:**" bullet - migration.md will miss it` : null;

    if (bullets.length) versions.push({ version, bullets });
    else if (warning) versions.push({ version, bullets: [], warning });
  }
  return versions;
}

function renderMigration(versions) {
  const out = [];
  out.push('# Migration');
  out.push('');
  out.push(`Breaking changes only, grouped by version (newest first). For the full history including features and fixes, see [CHANGELOG.md](${CHANGELOG_URL}).`);
  out.push('');
  for (const v of versions) {
    if (!v.bullets.length) continue;
    out.push(`## ${v.version}`);
    out.push('');
    for (const bullet of v.bullets) {
      out.push(bullet);
      out.push('');
    }
  }
  return (
    out
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trimEnd() + '\n'
  );
}

// ---------------------------------------------------------------------------
// Utility-class allowlist, parsed from src/styles/harmonia.css
// ---------------------------------------------------------------------------

// Split a brace group's inner text on top-level commas, ignoring commas inside
// an arbitrary-value bracket (e.g. `[opacity,scale]` stays one option).
function splitOptions(inner) {
  const out = [];
  let cur = '';
  let depth = 0;
  for (const ch of inner) {
    if (ch === '[') depth++;
    else if (ch === ']') depth--;
    if (ch === ',' && depth === 0) {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

// Expand a brace group's options, turning numeric ranges like `0..12` into each
// number and leaving everything else literal.
function expandRange(options) {
  const out = [];
  for (const o of options) {
    const range = /^(\d+)\.\.(\d+)$/.exec(o);
    if (range) {
      for (let n = Number(range[1]); n <= Number(range[2]); n++) out.push(String(n));
    } else {
      out.push(o);
    }
  }
  return out;
}

// Expand a Tailwind `@source inline(...)` pattern into `{ prefixSet, baseClasses,
// important }`. A pure variant-prefix group (every non-empty option ends with `:`,
// e.g. `{sm:,md:,lg:,xl:}` or `{max-sm:,...}`) is pulled OUT as `prefixSet` rather
// than folded into the class strings, and the `{!,}` important group collapses to
// the base class while flagging `important`. The remaining groups form the
// `baseClasses` those modifiers apply to, so callers can report exactly which
// classes are responsive-enabled or `!`-enabled instead of losing that association.
function expandPattern(pattern) {
  const groups = [];
  let prefixSet = null;
  let important = false;
  let i = 0;
  while (i < pattern.length) {
    if (pattern[i] === '{') {
      let j = i + 1;
      let inner = '';
      while (j < pattern.length && pattern[j] !== '}') {
        inner += pattern[j];
        j++;
      }
      const options = splitOptions(inner);
      const nonEmpty = options.filter((o) => o !== '');
      if (nonEmpty.length && nonEmpty.every((o) => o.endsWith(':'))) {
        prefixSet = nonEmpty;
        groups.push(['']);
      } else if (options.length === 2 && options.includes('!') && options.includes('')) {
        important = true;
        groups.push(['']);
      } else {
        groups.push(expandRange(options));
      }
      i = j + 1;
    } else {
      let lit = '';
      while (i < pattern.length && pattern[i] !== '{') {
        lit += pattern[i];
        i++;
      }
      groups.push([lit]);
    }
  }
  let baseClasses = [''];
  for (const opts of groups) {
    const next = [];
    for (const prefix of baseClasses) for (const o of opts) next.push(prefix + o);
    baseClasses = next;
  }
  return { prefixSet, baseClasses, important };
}

// Parse harmonia.css into the available class names: `tailwind` (from
// `@source inline`), `custom` (Harmonia-only, from `@utility` and `.class`
// rules), and `prefixGroups` (each variant-prefix family mapped to the exact set
// of classes it may be applied to, so the reference can say which classes are
// responsive-enabled rather than leaving it vague).
function parseUtilityCss(cssText) {
  const tailwind = new Set();
  const custom = new Set();
  const prefixGroups = new Map(); // key: prefixes joined -> { prefixes: string[], classes: Set }
  const important = new Set(); // classes that accept a trailing `!`

  let m;
  const sourceRe = /@source\s+inline\(\s*"([^"]*)"\s*\)/g;
  while ((m = sourceRe.exec(cssText))) {
    const { prefixSet, baseClasses, important: isImportant } = expandPattern(m[1]);
    for (const cls of baseClasses) if (cls) tailwind.add(cls);
    if (prefixSet) {
      const key = prefixSet.join(' ');
      if (!prefixGroups.has(key)) prefixGroups.set(key, { prefixes: prefixSet, classes: new Set() });
      const group = prefixGroups.get(key);
      for (const cls of baseClasses) if (cls) group.classes.add(cls);
    }
    if (isImportant) for (const cls of baseClasses) if (cls) important.add(cls);
  }

  // A functional utility (`@utility fade-x-*`) is not a class name itself. The
  // classes that exist are its safelisted expansions, which belong with the
  // Harmonia-specific names rather than the Tailwind subset.
  const utilRe = /@utility\s+([A-Za-z0-9_-]+\*?)/g;
  const functionalPrefixes = [];
  while ((m = utilRe.exec(cssText))) {
    if (m[1].endsWith('*')) functionalPrefixes.push(m[1].slice(0, -1));
    else custom.add(m[1]);
  }
  for (const prefix of functionalPrefixes) {
    for (const cls of [...tailwind]) {
      if (cls.startsWith(prefix)) {
        tailwind.delete(cls);
        custom.add(cls);
      }
    }
  }

  for (const line of cssText.split('\n')) {
    const trimmed = line.trim();
    const mm = /^\.([A-Za-z0-9_-]+)/.exec(trimmed);
    if (mm) custom.add(mm[1]);
    // A `.class\!` rule (e.g. `.leading-tight\!`) declares an important variant.
    const im = /^\.([A-Za-z0-9_-]+)\\!/.exec(trimmed);
    if (im) important.add(im[1]);
  }

  for (const c of custom) tailwind.delete(c);
  return { tailwind, custom, prefixGroups, important };
}

// pages: [{ title, summary, href }] for the transcribed docs/utility-classes/*
// references, listed so an agent can look up what a class does.
function renderUtilityClasses(cssText, pages = []) {
  const { tailwind, custom, prefixGroups, important } = parseUtilityCss(cssText);
  const out = [];
  out.push('# Utility classes');
  out.push('');
  out.push(
    'Harmonia ships a curated subset of Tailwind utility classes. **Only the classes listed on this page are compiled into `harmonia.css` and exist at runtime.** A Tailwind class that is not listed here - for example `h-80`, `gap-20`, or `bg-red-450` - is NOT available and does nothing. When you need a value that has no matching class, use an inline `style` instead of guessing a class name. A project with its own Tailwind CSS v4 build can compile any other Tailwind class, a breakpoint or state variant of a listed class included, with `harmonia-extend.css` instead (see [Extend Utility Classes](extend-utility-classes.md)).'
  );
  out.push('');
  out.push('This list is generated from `src/styles/harmonia.css` (the Tailwind safelist), so it is exhaustive and authoritative.');
  out.push('');
  if (pages.length) {
    out.push('## What each class does');
    out.push('');
    out.push('Each class family has its own reference with the class names, what they do, and examples:');
    out.push('');
    for (const page of pages) out.push(`- [${page.title}](${page.href})${page.summary ? `: ${page.summary}` : ''}`);
    out.push('');
  }
  out.push('## Modifiers');
  out.push('');
  out.push('- **Negative:** the negated forms that ship are listed explicitly in the sections below with the `-` already shown (for example `-translate-x-4`). No other class accepts a leading `-`.');
  out.push('');
  out.push('### Important (`!`)');
  out.push('');
  out.push('Append `!` to raise the specificity so the class wins (for example `w-full!`, `p-4!`). The `!` suffix is available on exactly these classes and no others:');
  out.push('');
  out.push('```');
  out.push([...important].sort().join(' '));
  out.push('```');
  out.push('');
  out.push('### Responsive prefixes');
  out.push('');
  out.push(
    'A breakpoint prefix works ONLY on the classes listed under it - prefixing any other class does nothing. Write it before the class (for example `md:grid-cols-3`, `lg:w-1/2`, `max-md:rounded-none`). Responsive variants are available for exactly these classes and no others. To put a breakpoint on any other class, compile it with `harmonia-extend.css` (see [Extend Utility Classes](extend-utility-classes.md)), when the project runs its own Tailwind CSS v4 build.'
  );
  out.push('');
  // Min-width families (sm:/md:/...) before max-width families (max-sm:/...).
  const groups = [...prefixGroups.values()].sort((a, b) => {
    const am = a.prefixes[0].startsWith('max-') ? 1 : 0;
    const bm = b.prefixes[0].startsWith('max-') ? 1 : 0;
    return am - bm || a.prefixes[0].localeCompare(b.prefixes[0]);
  });
  for (const group of groups) {
    const label = group.prefixes.map((p) => `\`${p}\``).join(' ');
    const kind = group.prefixes[0].startsWith('max-') ? 'apply up to that breakpoint (max-width)' : 'apply at that breakpoint and up (min-width)';
    out.push(`${label} ${kind}:`);
    out.push('');
    out.push('```');
    out.push([...group.classes].sort().join(' '));
    out.push('```');
    out.push('');
  }
  out.push('## Harmonia-specific utilities');
  out.push('');
  out.push('Unique to Harmonia (not Tailwind):');
  out.push('');
  out.push('```');
  out.push([...custom].sort().join(' '));
  out.push('```');
  out.push('');
  out.push('## Tailwind utility subset');
  out.push('');
  out.push('```');
  out.push([...tailwind].sort().join(' '));
  out.push('```');
  out.push('');
  return (
    out
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trimEnd() + '\n'
  );
}

// ---------------------------------------------------------------------------
// Pure transform: inputs -> { files, warnings }
// inputs: [{ category, label, requireDirectives, slug, text }] for the SOURCES
// docs, plus { category: 'guide', slug, summary, skillOnly, text }, { category:
// 'utility-page', slug, text }, { category: 'utility-css' | 'changelog', text }
// and { category: 'package', version, alpine }.
// ---------------------------------------------------------------------------

function transform(inputs) {
  const files = {};
  const warnings = [];
  const seen = new Map();
  const groupsByLabel = new Map();
  const componentRules = [];

  const packageInput = inputs.find((i) => i.category === 'package');
  const pkg = packageInput ? { version: packageInput.version, alpine: packageInput.alpine } : null;

  const sourceDirs = new Set(SOURCES.map((s) => s.dir));
  const componentInputs = inputs.filter((i) => sourceDirs.has(i.category));
  const ordered = [...componentInputs].sort((a, b) => (a.category === b.category ? a.slug.localeCompare(b.slug) : 0));

  for (const input of ordered) {
    const doc = parseDoc(input.text);
    if (!doc.title) {
      throw new Error(`generate-agent-docs: ${input.category}/${input.slug}.md has no H1 title`);
    }
    if (seen.has(input.slug)) {
      throw new Error(`generate-agent-docs: duplicate slug "${input.slug}" (${input.category} vs ${seen.get(input.slug)})`);
    }
    seen.set(input.slug, input.category);

    if (input.requireDirectives && doc.directives.length === 0) {
      warnings.push(`${input.category}/${input.slug}.md is missing a "Component attribute(s)" block (expected directives)`);
    }

    files[`references/${input.slug}.md`] = renderReference(doc, `${DOCS_URL}/${input.category}/${input.slug}.html`);
    for (const text of doc.agentRules) componentRules.push({ text, href: `references/${input.slug}.md`, component: doc.title });

    if (!groupsByLabel.has(input.label)) groupsByLabel.set(input.label, { label: input.label, entries: [] });
    groupsByLabel.get(input.label).entries.push({
      slug: input.slug,
      title: doc.title,
      summary: firstSentence(doc.description) || doc.title,
      href: `references/${input.slug}.md`,
    });
  }

  // Preserve SOURCES order for the groups.
  const groups = [];
  for (const src of SOURCES) {
    const g = groupsByLabel.get(src.label);
    if (g) groups.push(g);
  }

  // Guides: whole pages from the docs root, indexed ahead of the components
  // because setup comes first.
  const guideEntries = [];
  const guideRules = [];
  for (const input of inputs.filter((i) => i.category === 'guide')) {
    const { title, description } = parseDoc(input.text);
    if (!title) {
      throw new Error(`generate-agent-docs: ${input.slug}.md has no H1 title`);
    }
    if (seen.has(input.slug)) {
      throw new Error(`generate-agent-docs: duplicate slug "${input.slug}" (guide vs ${seen.get(input.slug)})`);
    }
    seen.set(input.slug, 'guide');
    files[`references/${input.slug}.md`] = renderGuide(input.text, input.skillOnly ? null : `${DOCS_URL}/${input.slug}.html`, pkg && pkg.version);
    if (input.skillOnly) {
      for (const h of outline(input.text)) {
        if (h.level === 2) guideRules.push({ text: h.text, href: `references/${input.slug}.md` });
      }
    }
    guideEntries.push({
      slug: input.slug,
      title,
      summary: input.summary || firstSentence(description) || title,
      href: `references/${input.slug}.md`,
    });
  }
  if (guideEntries.length) groups.unshift({ label: GUIDES_LABEL, entries: guideEntries });

  // Utility-class pages: transcribed whole and linked from the allowlist
  // reference below, not from the SKILL.md index.
  const utilityPages = [];
  for (const input of inputs.filter((i) => i.category === 'utility-page')) {
    const { title, description } = parseDoc(input.text);
    if (!title) {
      throw new Error(`generate-agent-docs: ${UTILITY_PAGES_DIR}/${input.slug}.md has no H1 title`);
    }
    const slug = `${UTILITY_PAGE_PREFIX}${input.slug}`;
    files[`references/${slug}.md`] = renderGuide(input.text, `${DOCS_URL}/${UTILITY_PAGES_DIR}/${input.slug}.html`, pkg && pkg.version);
    utilityPages.push({ title, summary: firstSentence(description), href: `${slug}.md` });
  }

  // Utility classes: generated from the harmonia.css safelist (see readInputs).
  const utilityCss = inputs.find((i) => i.category === 'utility-css');
  if (utilityCss) {
    files['references/utility-classes.md'] = renderUtilityClasses(utilityCss.text, utilityPages);
    groups.push({
      label: UTILITY_LABEL,
      entries: [
        {
          slug: 'utility-classes',
          title: 'Utility classes',
          summary: 'The complete allowlist of Tailwind utility classes available in harmonia.css (not the full Tailwind set).',
          href: 'references/utility-classes.md',
        },
      ],
    });
  }

  // Migration reference: breaking changes only, parsed from CHANGELOG.md.
  const changelog = inputs.find((i) => i.category === 'changelog');
  if (changelog) {
    const versions = extractBreakingChanges(changelog.text);
    files['references/migration.md'] = renderMigration(versions);
    for (const v of versions) {
      if (v.warning) warnings.push(v.warning);
    }
    groups.push({
      label: MIGRATION_LABEL,
      entries: [
        {
          slug: 'migration',
          title: 'Migration',
          summary: 'Breaking changes only, grouped by version - read before upgrading to a newer Harmonia version.',
          href: 'references/migration.md',
        },
      ],
    });
  }

  files['SKILL.md'] = renderSkill(renderIndex(groups), pkg, [...guideRules, ...componentRules]);
  files['llms.txt'] = renderLlms(groups, pkg);

  return { files, warnings };
}

// ---------------------------------------------------------------------------
// I/O wrapper
// ---------------------------------------------------------------------------

// Map a code-snippet file extension to its markdown fence language.
const FENCE_LANG = { html: 'html', js: 'js', mjs: 'js', cjs: 'js', ts: 'ts', css: 'css', json: 'json' };

// VitePress imports example code with a `<<< @/path` snippet line so the live
// demo and the shown code share one source file. The generator does not run
// through VitePress, so expand those lines into an equivalent fenced block
// (reading the referenced file) before parsing, keeping transform() pure.
function expandSnippets(text, mdPath) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  let inFence = false;
  const out = [];
  for (const line of lines) {
    if (/^\s*```/.test(line)) inFence = !inFence;
    const m = !inFence && line.match(/^\s*<<<\s+(\S+)/);
    if (!m) {
      out.push(line);
      continue;
    }
    // Strip an optional region (#name) and line-highlight/lang ({...}) suffix.
    const token = m[1].replace(/[#{].*$/, '');
    const rel = token.startsWith('@/') ? token.slice(2) : token.replace(/^\//, '');
    const file = token.startsWith('@/') || token.startsWith('/') ? path.join(DOCS_DIR, rel) : path.join(path.dirname(mdPath), token);
    if (!fs.existsSync(file)) {
      throw new Error(`generate-agent-docs: snippet not found: ${token} (referenced by ${path.relative(ROOT, mdPath)})`);
    }
    const lang = FENCE_LANG[path.extname(file).slice(1)] || '';
    out.push('```' + lang);
    out.push(fs.readFileSync(file, 'utf8').replace(/\n+$/, ''));
    out.push('```');
  }
  return out.join('\n');
}

function readInputs() {
  const inputs = [];
  for (const src of SOURCES) {
    const dir = path.join(DOCS_DIR, src.dir);
    if (!fs.existsSync(dir)) continue;
    const files = fs
      .readdirSync(dir)
      .filter((f) => f.endsWith('.md'))
      .sort();
    for (const file of files) {
      const mdPath = path.join(dir, file);
      inputs.push({
        category: src.dir,
        label: src.label,
        requireDirectives: src.requireDirectives,
        slug: file.replace(/\.md$/, ''),
        text: expandSnippets(fs.readFileSync(mdPath, 'utf8'), mdPath),
      });
    }
  }
  for (const guide of GUIDES) {
    const mdPath = path.join(DOCS_DIR, `${guide.slug}.md`);
    if (!fs.existsSync(mdPath)) {
      throw new Error(`generate-agent-docs: guide not found: docs/${guide.slug}.md (update GUIDES)`);
    }
    inputs.push({ category: 'guide', slug: guide.slug, summary: guide.summary, skillOnly: guide.skillOnly, text: expandSnippets(fs.readFileSync(mdPath, 'utf8'), mdPath) });
  }
  const utilityPagesDir = path.join(DOCS_DIR, UTILITY_PAGES_DIR);
  if (fs.existsSync(utilityPagesDir)) {
    const pages = fs
      .readdirSync(utilityPagesDir)
      .filter((f) => f.endsWith('.md'))
      .sort();
    for (const file of pages) {
      const mdPath = path.join(utilityPagesDir, file);
      inputs.push({ category: 'utility-page', slug: file.replace(/\.md$/, ''), text: expandSnippets(fs.readFileSync(mdPath, 'utf8'), mdPath) });
    }
  }
  if (fs.existsSync(HARMONIA_CSS)) {
    inputs.push({ category: 'utility-css', slug: 'utility-classes', text: fs.readFileSync(HARMONIA_CSS, 'utf8') });
  }
  const pkg = JSON.parse(fs.readFileSync(PACKAGE_JSON, 'utf8'));
  inputs.push({ category: 'package', version: pkg.version, alpine: (pkg.peerDependencies || {}).alpinejs });
  if (fs.existsSync(CHANGELOG_PATH)) {
    inputs.push({ category: 'changelog', slug: 'migration', text: fs.readFileSync(CHANGELOG_PATH, 'utf8') });
  }
  return inputs;
}

function main() {
  const inputs = readInputs();
  const { files, warnings } = transform(inputs);

  fs.rmSync(REF_DIR, { recursive: true, force: true });
  fs.mkdirSync(REF_DIR, { recursive: true });

  let refCount = 0;
  for (const [rel, content] of Object.entries(files)) {
    const dest = path.join(OUT_DIR, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, content);
    if (rel.startsWith('references/')) refCount++;
  }

  for (const w of warnings) console.warn(`generate-agent-docs: WARNING - ${w}`);
  console.warn(`generate-agent-docs: wrote ${refCount} references to ${path.relative(ROOT, REF_DIR)}${warnings.length ? ` (${warnings.length} warning(s))` : ''}`);
}

module.exports = { transform, parseDoc, outline, stripAgentNotes, readInputs, extractBreakingChanges, AGENT_NOTES, SOURCES, GUIDES, OUT_DIR, REF_DIR, DOCS_DIR, DOCS_URL };

if (require.main === module) main();
