import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';

// The check script the agent skill ships (scripts/skill/check-markup.cjs, copied to skills/harmonia/scripts/ by the generator).
const require = createRequire(import.meta.url);
const { checkText, definedClasses, parseUtilities } = require('../scripts/skill/check-markup.cjs');
const { transform, readInputs } = require('../scripts/generate-agent-docs.cjs');
const { compile, __unstable__loadDesignSystem } = require('tailwindcss');

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHIPPED = path.join(ROOT, 'skills', 'harmonia', 'scripts', 'check-markup.cjs');

// The lists as the generator writes them, so the checks below do not depend on
// the committed copy (tests/agent-docs.test.js fails when that is stale).
const { files } = transform(await readInputs());
const names = (text) => new Set(text.match(/^[^#\s]\S*/gm));
const lists = {
  classes: names(files['references/utility-classes.txt']),
  directives: names(files['references/directives.txt']),
  utilities: parseUtilities(files['scripts/utility-names.txt']),
  defined: { names: new Set(), prefixes: new Set() },
};
const check = (...lines) => checkText(lines.join('\n'), lists);
const classes = (...lines) => check(...lines).map((finding) => finding.name);

// Harmonia's stylesheet as Tailwind compiles it, with its theme.
const ENTRY = path.join(ROOT, 'src', 'styles', 'globals.css');
const tailwindOptions = {
  base: path.dirname(ENTRY),
  async loadStylesheet(id, base) {
    const file = id.startsWith('.') ? path.resolve(base, id) : require.resolve(id === 'tailwindcss' ? 'tailwindcss/index.css' : id, { paths: [base] });
    return { path: file, base: path.dirname(file), content: fs.readFileSync(file, 'utf8') };
  },
};

describe('check-markup classes', () => {
  it('reports a class harmonia.css does not ship, with its line', () => {
    expect(check('<div class="p-4 h-80">', '  <span class="md:border-r">Total</span>', '</div>')).toEqual([
      { line: 1, kind: 'class', name: 'h-80' },
      { line: 2, kind: 'class', name: 'md:border-r' },
    ]);
  });

  it('accepts every form that ships', () => {
    expect(check('<div class="w-full! md:grid-cols-3 max-md:rounded-none hbox -translate-x-4 transition-[opacity,scale] dark hover:underline outline-ring/50"></div>')).toEqual([]);
  });

  it('reports a class on the line it stands on in a class attribute of several lines', () => {
    expect(check('<div', '  class="p-4', '    gap-20"', '></div>')).toEqual([{ line: 3, kind: 'class', name: 'gap-20' }]);
  });

  it('reports a class with an arbitrary value or variant', () => {
    // "%", "<" and ">" are part of such a class, not template code.
    expect(classes('<div class="w-[50%] p-4 [&>svg]:size-4 top-[10%]"></div>')).toEqual(['w-[50%]', '[&>svg]:size-4', 'top-[10%]']);
  });

  it('reads the classes after one that starts with "[["', () => {
    expect(classes('<div class="[[data-size=sm]_&]:h-8 h-80 p-4 gap-20 [&_[x]]:p-2"></div>')).toEqual(['[[data-size=sm]_&]:h-8', 'h-80', 'gap-20', '[&_[x]]:p-2']);
  });

  it('reports only classes shaped like a Tailwind or a Harmonia utility', () => {
    // The others are the project's own: its CSS, a script hook, another library.
    expect(classes('<div class="logo invoice-row js-sortable card row is-open bg-red-450 hovr:underline -translate-x-12 tile-3xl [color:red] antialiased"></div>')).toEqual([
      'bg-red-450',
      'hovr:underline',
      '-translate-x-12',
      'tile-3xl',
      '[color:red]',
      'antialiased',
    ]);
  });

  it("leaves a class of the project's own that starts like a utility alone, with no stylesheet to define it", () => {
    expect(classes('<div class="text-brand bg-brand size-hero content-wrapper border-top filter-chip fade-x-soft"></div>')).toEqual([]);
  });

  it('takes a number, a fraction, a value in brackets or parentheses, a value of the root and a modifier for a value', () => {
    const shaped = ['h-80', 'w-7/12', 'w-[50%]', 'bg-(--brand)', 'border-l-primary', 'bg-lime-500/50', 'text-sm/9', 'bg-red-450', 'fade-x-99'];
    expect(classes(`<div class="${shaped.join(' ')}"></div>`)).toEqual(shaped);
  });

  it('takes every class of Tailwind for a utility', async () => {
    // Tailwind's own class list, which editors complete from, with Harmonia's theme.
    const designSystem = await __unstable__loadDesignSystem(fs.readFileSync(ENTRY, 'utf8'), tailwindOptions);
    const all = designSystem.getClassList().map(([cls]) => cls);
    expect(all.length).toBeGreaterThan(20000);
    const reported = new Set(checkText(`<div class="${all.join(' ')}"></div>`, { ...lists, classes: new Set() }).map((finding) => finding.name));
    expect(all.filter((cls) => !reported.has(cls))).toEqual([]);
  });

  it('decodes character references in a class', () => {
    expect(classes('<div class="[&amp;>svg]:size-4 p-4"></div>')).toEqual(['[&>svg]:size-4']);
  });

  it('reads the classes of the x-transition attributes', () => {
    expect(classes('<div x-transition:enter="transition ease-out duration-300" x-transition:enter-start="opacity-0 scale-90" x-transition:leave-end="opacity-0 scale-95" x-transition.duration.500ms></div>')).toEqual([
      'transition',
      'scale-90',
    ]);
  });

  it('lists only classes that harmonia.css compiles', async () => {
    // `group` marks the element that `group-hover:` reacts to and has no rule of its own.
    const compiler = await compile(fs.readFileSync(ENTRY, 'utf8'), tailwindOptions);
    const compiled = definedClasses(compiler.build([...lists.classes])).names;
    expect([...lists.classes].filter((cls) => cls !== 'group' && !compiled.has(cls))).toEqual([]);
  });
});

describe('check-markup server-side templates', () => {
  it('skips template code in a class attribute, and a class it runs into', () => {
    expect(classes('<div class="{{ cls }} p-4 ${active} <%= extra %> {% if x %}hidden{% endif %} [[${y}]] h-80"></div>')).toEqual(['h-80']);
    expect(classes(`<div class="p-4 <?= $active ? 'on' : 'off' ?> h-80"></div>`)).toEqual(['h-80']);
    expect(classes('<div class="bg-${color} p-${size}-4 gap-20 {{ prefix }}-h-80"></div>')).toEqual(['gap-20']);
  });

  it('checks the classes between control code', () => {
    expect(classes('<div class="p-4 <#if active>bg-primary h-80</#if>"></div>')).toEqual(['h-80']);
    expect(classes('<div class="p-4 @if($a == 1) bg-primary gap-20 @endif"></div>')).toEqual(['gap-20']);
    expect(classes('<div class="p-4 {{#if open}}h-80{{/if}} {{else}} {% for x in y %}gap-20{% endfor %}"></div>')).toEqual(['h-80', 'gap-20']);
  });

  it('skips a class that control code cuts in two', () => {
    expect(classes('<div class="w-1/<#if wide>2<#else>3</#if> p-<% if (a) { %>4<% } %>"></div>')).toEqual([]);
  });

  it('skips the markup inside a template comment, and counts its lines', () => {
    expect(
      check(
        '<%-- <div x-h-buton class="h-80"></div> --%>',
        '<%# <div class="h-80"></div> %>',
        '{# <div class="h-80"></div> #}',
        '{% comment %}<div class="h-80"></div>{% endcomment %}',
        '{{!-- <div class="h-80"></div> --}}',
        '{{! <div class="h-80"></div> }}',
        '{{-- <div class="h-80"></div> --}}',
        '<#-- <div class="h-80"></div> -->',
        '@* <div class="h-80"></div> *@',
        '{* <div class="h-80"></div> *}',
        '#* <div class="h-80"></div> *#',
        '{{/* <div class="h-80"></div> */}}',
        '<#--',
        '  <div class="h-80"></div>',
        '-->',
        '<div class="gap-20"></div>'
      )
    ).toEqual([{ line: 16, kind: 'class', name: 'gap-20' }]);
  });

  it('skips Razor and Twirl code in a class', () => {
    expect(classes('<div class="w-@size text-@(Model.Color) bg-@Model.Tone @(Model.Breakpoint):flex @item.size:p-4 h-80 @md:gap-20"></div>')).toEqual(['h-80', '@md:gap-20']);
  });
});

describe('check-markup class bindings', () => {
  it('reads only the strings that become classes', () => {
    // A string passed to a call, used as an index, compared or tested with "in" never is.
    expect(
      classes(
        `<div :class="isActive('gap-20') ? map['h-96'] : 'h-80'"></div>`,
        `<div :class="{ 'opacity-50': tags.includes('gap-20'), 'p-4': $store.ui.get('h-96') }"></div>`,
        `<div :class="'h-96' in styles ? styles.get('h-96') : status === 'gap-20' && 'antialiased'"></div>`
      )
    ).toEqual(['h-80', 'antialiased']);
  });

  it('reads the branches, both sides of || and ??, the right side of && and the last item of a sequence', () => {
    expect(classes(`<div :class="open ? (big ? 'h-80' : 'p-4') : 'gap-20'"></div>`)).toEqual(['h-80', 'gap-20']);
    expect(classes(`<div :class="('h-80' && open || fallback) ?? 'gap-20'"></div>`)).toEqual(['gap-20']);
    expect(classes(`<div :class="cls || 'h-80'"></div>`, `<div :class="(count++, 'gap-20')"></div>`)).toEqual(['h-80', 'gap-20']);
  });

  it('reads the items of an array and the keys of an object, never its values', () => {
    expect(classes(`<div :class="['p-4', open && 'h-80', ...extra]"></div>`)).toEqual(['h-80']);
    expect(classes(`<div :class="{ antialiased: smooth, 'gap-20 h-80': big, [open ? 'h-96' : 'p-4']: true, 'p-4': 'gap-20', ...rest }"></div>`)).toEqual(['antialiased', 'gap-20', 'h-80', 'h-96']);
  });

  it('reads what an arrow function returns', () => {
    expect(classes(`<div :class="() => open ? 'h-80' : ''"></div>`, `<div :class="() => { return 'gap-20' }"></div>`)).toEqual(['h-80']);
  });

  it('skips a class that runs into a value the expression adds', () => {
    expect(classes(`<div :class="'bg-' + tone + ' gap-20'"></div>`)).toEqual(['gap-20']);
    expect(classes("<div :class=\"`w-${size} h-80 ${open ? 'h-96' : 'p-4'}`\"></div>")).toEqual(['h-80', 'h-96']);
    expect(classes(`<div :class="'p-' + (big ? '8 gap-20' : '4')"></div>`)).toEqual(['gap-20']);
  });

  it('skips template code in a string, and a class it runs into', () => {
    expect(classes(`<div :class="open ? 'bg-<%= tone %>' : 'p-4'"></div>`, `<div :class="{ 'text-<?= $c ?>': on, 'w-\${size}': wide }"></div>`, `<div :class="'p-4 {% if big %}h-80{% endif %}'"></div>`)).toEqual(['h-80']);
  });

  it('reads nothing from an object, an array or a function that becomes text', () => {
    // Alpine joins an array with spaces, so such an item becomes "[object Object]", "a,b" or the function's code.
    expect(classes(`<div :class="['p-4', { 'h-80': big }, [open && 'gap-20', 'p-4'], () => 'h-96']"></div>`)).toEqual([]);
    expect(classes(`<div :class="'p-4 ' + { 'h-80': big }"></div>`, '<div :class="`p-4 ${() => \'gap-20\'}`"></div>')).toEqual([]);
    expect(classes(`<div :class="{ [['h-80', 'p-4']]: big }"></div>`)).toEqual([]);
  });

  it('reads past a regular expression, a comment and character references', () => {
    expect(classes(`<div :class="/^a\\/b/.test(name) ? 'h-80' : '' /* 'gap-20' */"></div>`)).toEqual(['h-80']);
    expect(classes(`<div :class="open &amp;&amp; 'h-80'"></div>`)).toEqual(['h-80']);
  });

  it('reads nothing from a binding it cannot parse', () => {
    expect(classes(`<div :class="{ 'h-80': }"></div>`, `<div x-bind:class="'gap-20' 'h-80'"></div>`)).toEqual([]);
  });

  it('reports only classes shaped like a utility', () => {
    expect(classes(`<div :class="{ 'is-open': open, active: on, 'h-80': big }"></div>`)).toEqual(['h-80']);
  });
});

describe('check-markup x-h-responsive', () => {
  it('reads the classes of every condition', () => {
    expect(classes(`<div x-h-responsive="[`, `  { op: '>=', width: 400, classes: ['hbox', 'h-80'] },`, `  { op: '<', width: wide ? 300 : 200, classes: compact ? ['gap-20'] : ['vbox'], callback: (on) => log('h-96') }`, `]"></div>`)).toEqual(
      ['h-80', 'gap-20']
    );
  });

  it('reads classes only from an array, as the directive does', () => {
    expect(classes(`<div x-h-responsive="[{ op: '<', width: 400, classes: 'h-80' }, { op: '>=', width: 400, classes: wide ? ['gap-20'] : 'h-96' }]"></div>`)).toEqual(['gap-20']);
  });
});

describe('check-markup project CSS', () => {
  it('accepts a utility-shaped class that a style element of the page defines', () => {
    expect(classes('<style>.h-72 { height: 18rem; } .md\\:border-r { border-right-width: 1px; }</style>', '<div class="h-72 md:border-r gap-20"></div>')).toEqual(['gap-20']);
  });

  it('accepts a class the given list defines', () => {
    expect(checkText('<div class="h-72 gap-20"></div>', { ...lists, defined: { names: new Set(['h-72']), prefixes: new Set() } }).map((finding) => finding.name)).toEqual(['gap-20']);
  });

  it('reads past an escaped quote in a selector, as compiled CSS has them', () => {
    const css = '.data-\\[state\\=\\"open\\"\\]\\:bg-muted[data-state="open"]{background:red}.h-72{height:18rem}.data-\\[side\\=\\"top\\"\\]\\:pb-1[data-side="top"]{padding:0}';
    expect([...definedClasses(css).names]).toEqual(['data-[state="open"]:bg-muted', 'h-72', 'data-[side="top"]:pb-1']);
    expect(classes(`<style>${css}</style>`, '<div class="h-72 gap-20"></div>')).toEqual(['gap-20']);
  });

  it('reads past a quote in a comment of Sass, Less and Stylus, and only there', () => {
    const css = "// Don't rename these.\n.text-block { background: url(//cdn.example.com/a.png); }\n// They're used by the scripts.\n.order-row { color: red; }";
    for (const extension of ['.scss', '.sass', '.less', '.styl']) expect([...definedClasses(css, extension).names]).toEqual(['text-block', 'order-row']);
    expect([...definedClasses('.a { background: url(//cdn.example.com/a.png) } .text-block {}').names]).toEqual(['a', 'text-block']);
  });

  it('reads the classes that "&" builds in Sass and Less', () => {
    const css = '.text { &-intro { color: red; } &--big {} }\n.order { color: red; &-row { &-selected {} } }\n.a, .b { &-x {} }\n@media (width >= 40rem) { .card { &-wide {} } }\n.c { &:hover {} &.d {} }';
    for (const extension of ['.scss', '.less']) {
      expect([...definedClasses(css, extension).names].sort()).toEqual(['a', 'a-x', 'b', 'b-x', 'c', 'card', 'card-wide', 'd', 'order', 'order-row', 'order-row-selected', 'text', 'text--big', 'text-intro']);
    }
  });

  it('accepts every class that an interpolated selector can build', () => {
    const scss = definedClasses('@each $name in brand, accent { .bg-#{$name} { color: red; } }\n.text { &-#{$size} {} }', '.scss');
    const less = definedClasses('.mt-@{size} { margin-top: 1rem; }', '.less');
    expect([...scss.prefixes, ...less.prefixes]).toEqual(['bg-', 'text-', 'mt-']);
    expect(checkText('<div class="bg-lime-500 text-lime-500 mt-13 gap-20"></div>', { ...lists, defined: { names: new Set(), prefixes: new Set(['bg-', 'text-', 'mt-']) } }).map((finding) => finding.name)).toEqual(['gap-20']);
  });
});

describe('check-markup directives', () => {
  it('reports an x-h-* attribute that is not a directive, and takes modifiers and arguments off', () => {
    expect(check('<div x-h-accordion.single>', '  <button x-h-buton x-h-tooltip-trigger.truncated>Open</button>', '</div>')).toEqual([{ line: 2, kind: 'directive', name: 'x-h-buton' }]);
  });

  it('skips a directive name that template code builds', () => {
    expect(check('<div x-h-{{ kind }}></div>', '<div x-h-${kind}></div>', '<div x-h-[[${kind}]]></div>', '<div x-h-@kind></div>', '<div x-h-button-{{ variant }}></div>', '<div x-h-<%= kind %>></div>')).toEqual([]);
  });

  it('skips comments, scripts, styles, text and the content of textarea, title and xmp, and reads a value that holds ">"', () => {
    expect(
      check(
        '<!-- <div x-h-buton class="h-80"></div> -->',
        '<script>const markup = \'<div x-h-buton class="h-80">\';</script>',
        '<style>.x { height: 20rem; }</style>',
        '<p>Write x-h-buton with class="h-80".</p>',
        '<textarea><div x-h-buton class="h-80"></div></textarea>',
        '<title><b class="h-80"></b></title><xmp><b class="h-80"></b></xmp>',
        '<div x-show="count > 2" class="p-4 gap-20"></div>'
      )
    ).toEqual([{ line: 7, kind: 'class', name: 'gap-20' }]);
  });
});

describe('check-markup Alpine prefix', () => {
  // A project that calls `Alpine.prefix('data-x-')` writes `data-x-h-button`.
  const prefixed = (...lines) => checkText(lines.join('\n'), { ...lists, prefix: 'data-x-' });

  it('reports a directive with the prefix as the page writes it, and none with the default prefix', () => {
    expect(prefixed('<div data-x-h-accordion.single x-h-buton>', '  <button data-x-h-buton data-x-h-tooltip-trigger.truncated>Open</button>', '</div>')).toEqual([{ line: 2, kind: 'directive', name: 'data-x-h-buton' }]);
  });

  it('reads the classes of the prefixed bindings, and of the shorthand', () => {
    expect(
      prefixed(
        `<div data-x-bind:class="open && 'h-80'" :class="{ 'gap-20': big }"></div>`,
        '<div data-x-transition:enter="transition duration-300" data-x-transition:leave-end="opacity-0 scale-90"></div>',
        `<div data-x-h-responsive="[{ op: '<', width: 400, classes: ['h-96'] }]"></div>`
      ).map((finding) => finding.name)
    ).toEqual(['h-80', 'gap-20', 'transition', 'scale-90', 'h-96']);
  });

  it('reads no binding with the default prefix', () => {
    expect(prefixed(`<div x-bind:class="'h-80'" x-transition:enter="scale-90" x-h-responsive="[{ op: '<', width: 400, classes: ['h-96'] }]"></div>`)).toEqual([]);
  });

  it('reads the default prefix without one', () => {
    expect(check(`<div data-x-h-buton data-x-bind:class="'h-80'" x-bind:class="'gap-20'"></div>`)).toEqual([{ line: 1, kind: 'class', name: 'gap-20' }]);
  });
});

describe('check-markup on the reference examples', () => {
  it('finds nothing in any example of the skill', () => {
    // The migration reference shows markup of earlier versions on purpose.
    const findings = [];
    for (const [rel, content] of Object.entries(files)) {
      if (!rel.startsWith('references/') || !rel.endsWith('.md') || rel === 'references/migration.md') continue;
      for (const [, example] of content.matchAll(/```html\n([\s\S]*?)\n```/g)) {
        for (const finding of checkText(example, lists)) findings.push(`${rel}: ${finding.kind} ${finding.name}`);
      }
    }
    expect(findings).toEqual([]);
  });

  it('finds nothing in the example applications of the docs', () => {
    // They are linked from the docs as full examples to learn from.
    const templates = path.join(ROOT, 'docs', 'public', 'templates');
    const pages = fs.readdirSync(templates, { recursive: true }).filter((entry) => /\.html?$/.test(entry));
    expect(pages.length).toBeGreaterThan(10);
    const findings = [];
    for (const page of pages) {
      for (const finding of checkText(fs.readFileSync(path.join(templates, page), 'utf8'), lists)) findings.push(`${page}:${finding.line}: ${finding.kind} ${finding.name}`);
    }
    expect(findings).toEqual([]);
  });
});

describe('check-markup command', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'check-markup-'));
  const write = (rel, text) => {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), text);
  };
  write('plain/site/page.html', '<div class="p-4">\n  <button x-h-buton class="h-80">Save</button>\n</div>\n');
  write('plain/site/nested/clean.htm', '<button x-h-button>Save</button>\n');
  write('plain/site/node_modules/lib/page.html', '<div class="h-80"></div>\n');
  write('plain/site/.cache/page.html', '<div class="h-80"></div>\n');
  write('plain/site/view.jsp', '<div class="gap-20"></div>\n');
  write('plain/clean/page.html', '<div class="p-4"></div>\n');
  // A project with CSS of its own, a compiled harmonia-extend.css output among it.
  write('project/index.html', '<div class="w-28 md:border-r 2xl:p-9 h-80 gap-20"></div>\n');
  write('project/css/app.css', '/* .gap-20 { gap: 5rem; } */\n.w-28 { width: 7rem; }\n');
  write('project/build/extend.min.css', '@layer utilities{.md\\:border-r{@media (width>=48rem){border-right-width:1px}}.\\32 xl\\:p-9{padding:2.25rem}}\n');
  write('project/node_modules/lib/lib.css', '.h-80 { height: 20rem; }\n');
  write('project/.cache/old.css', '.gap-20 { gap: 5rem; }\n');
  // A project whose classes only the stylesheets the page links, a .pcss or .scss file, or a partial define.
  write('found/index.html', '<link rel="stylesheet" href="node_modules/acme/acme.css"><link href="/.theme/brand.css" rel="stylesheet">\n<div class="list-decimal w-28 bg-lime-500 p-14 leading-9 mt-14 gap-16 h-80"></div>\n');
  write('found/node_modules/acme/acme.css', '.list-decimal { list-style: decimal; } .w-28 { width: 7rem; }\n');
  write('found/.theme/brand.css', '.bg-lime-500 { color: red; }\n');
  write('found/styles/app.pcss', '.p-14 { padding: 1rem; }\n');
  write('found/styles/theme.scss', "// Don't rename these.\n.leading { &-9 { line-height: 2; } }\n// They're used by the scripts.\n@each $size in 13, 14 { .mt-#{$size} { margin-top: 1rem; } }\n");
  write('found/partials/head.html', '<style>.gap-16 { gap: 4rem; }</style>\n');
  write('found/partials/layout.jsp', '<style>.top-7 { top: 2rem; }</style>\n');
  write('found/views/order.jsp', '<div class="top-7 gap-20"></div>\n');
  // A project with a stylesheet that Tailwind compiles.
  write('extended/styles/extend.css', "/* @import 'tailwindcss'; */\n@import '@codbex/harmonia/dist/harmonia-extend.css';\n@source inline('h-80');\n");
  write('extended/index.html', '<button x-h-buton class="h-80 gap-20">Save</button>\n');
  write('extended/clean.html', '<button x-h-button class="h-80">Save</button>\n');
  write('commented/styles/app.css', "/* @import '@codbex/harmonia/dist/harmonia-extend.css'; */\n.logo { width: 2rem; }\n");
  write('commented/index.html', '<div class="h-80"></div>\n');
  // Pages that load stylesheets from another server.
  const harmonia = '<link rel="stylesheet" href="https://unpkg.com/@codbex/harmonia@3.9.0/dist/harmonia.css">';
  write('remote/framework.html', `${harmonia}<link rel="stylesheet" href="https://cdn.example/framework.css"><link href="//fonts.example/css2?family=Inter" rel="stylesheet">\n<div class="container h-80"></div>\n`);
  write('remote/harmonia.html', `${harmonia}\n<div class="h-80"></div>\n`);
  write('remote/clean.html', '<link rel="stylesheet" href="https://cdn.example/framework.css">\n<div class="p-4"></div>\n');
  // A project that changed Alpine's prefix.
  write('prefixed/index.html', `<div data-x-data x-h-buton>\n  <button data-x-h-buton data-x-h-tooltip-trigger.truncated :class="open && 'h-80'" data-x-bind:class="{ 'gap-20': big }">Save</button>\n</div>\n`);
  afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

  // The shipped copy, so the lists are found next to it as in a project.
  const run = (cwd, ...args) => spawnSync(process.execPath, [SHIPPED, ...args], { cwd: path.join(dir, cwd), encoding: 'utf8' });

  it('checks the .html and .htm files of a folder outside node_modules and dot-folders, and exits 1', () => {
    const result = run('plain', 'site');
    expect(result.status).toBe(1);
    expect(result.stdout).toContain(`${path.join('site', 'page.html')}:2: "x-h-buton" is not a Harmonia directive`);
    expect(result.stdout).toContain(`${path.join('site', 'page.html')}:2: class "h-80" is not in Harmonia's class list`);
    expect(result.stdout).toContain('2 found in 2 files.');
    expect(result.stdout).toContain("A class passes when Harmonia's class list has it");
    expect(result.stdout).not.toContain('node_modules');
    expect(result.stdout).not.toContain('.cache');
    expect(result.stdout).not.toContain('view.jsp');
  });

  it('checks a file it is given whatever its extension', () => {
    const result = run('plain', path.join('site', 'view.jsp'));
    expect(result.status).toBe(1);
    expect(result.stdout).toContain(`${path.join('site', 'view.jsp')}:1: class "gap-20" is not in Harmonia's class list`);
  });

  it('checks a file named twice once', () => {
    const result = run('plain', 'site', path.join('site', 'page.html'));
    expect(result.stdout).toContain('2 found in 2 files.');
  });

  it('accepts the classes the CSS of the project defines, outside node_modules and dot-folders', () => {
    const result = run('project', '.');
    expect(result.status).toBe(1);
    expect(result.stdout).toContain(`index.html:1: class "h-80" is not in Harmonia's class list`);
    expect(result.stdout).toContain(`index.html:1: class "gap-20" is not in Harmonia's class list`);
    expect(result.stdout).toContain('2 found in 1 file.');
  });

  it('accepts the classes of the stylesheets the page links, the .pcss, .scss and partials of the project', () => {
    const result = run('found', 'index.html');
    expect(result.stdout).toContain(`index.html:2: class "h-80" is not in Harmonia's class list`);
    expect(result.stdout).toContain('1 found in 1 file.');
  });

  it('reads the style elements of the files with the extension of a file it is given', () => {
    const result = run('found', path.join('views', 'order.jsp'));
    expect(result.stdout).toContain(`order.jsp:1: class "gap-20" is not in Harmonia's class list`);
    expect(result.stdout).toContain('1 found in 1 file.');
  });

  it("does not take Harmonia's own stylesheet for one of the project's", () => {
    // A copy of harmonia.css, which also has `container` because Harmonia's own code uses it.
    const escape = (cls) => cls.replace(/[^\w-]/g, (ch) => `\\${ch}`).replace(/^\d/, (digit) => `\\3${digit} `);
    write('copied/vendor/ui.css', [...lists.classes, 'container'].map((cls) => `.${escape(cls)} {}`).join('\n'));
    write('copied/css/app.css', '.h-72 { height: 18rem; }\n');
    write('copied/index.html', '<link rel="stylesheet" href="vendor/ui.css">\n<div class="container h-72 md:grid-cols-3"></div>\n');
    const result = run('copied', 'index.html');
    expect(result.stdout).toContain(`index.html:2: class "container" is not in Harmonia's class list`);
    expect(result.stdout).toContain('1 found in 1 file.');
  });

  it.skipIf(process.platform === 'win32')('reads a stylesheet through a symbolic link', () => {
    write('outside/shared.css', '.w-28 { width: 7rem; }\n');
    write('linked/index.html', '<div class="w-28 h-80"></div>\n');
    fs.symlinkSync(path.join(dir, 'outside', 'shared.css'), path.join(dir, 'linked', 'shared.css'));
    const result = run('linked', 'index.html');
    expect(result.stdout).toContain('1 found in 1 file.');
    expect(result.stdout).not.toContain('w-28');
  });

  it('checks no class in a project with a stylesheet that Tailwind compiles, and says so', () => {
    const result = run('extended', 'index.html');
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('index.html:1: "x-h-buton" is not a Harmonia directive');
    expect(result.stdout).toContain('1 found in 1 file.');
    expect(result.stdout).toContain(`Classes were not checked, since ${path.join('styles', 'extend.css')} compiles classes with Tailwind.`);
    expect(result.stdout).not.toContain('class "');
    const clean = run('extended', 'clean.html');
    expect(clean.status).toBe(0);
    expect(clean.stdout).toContain('Nothing found in 1 file.');
    expect(clean.stdout).toContain('Classes were not checked');
  });

  it('checks the classes when the import of Tailwind is in a comment', () => {
    const result = run('commented', 'index.html');
    expect(result.stdout).toContain(`index.html:1: class "h-80" is not in Harmonia's class list`);
    expect(result.stdout).not.toContain('Classes were not checked');
  });

  it("names the stylesheets a page loads from another server below the classes, apart from Harmonia's own", () => {
    const result = run('remote', 'framework.html');
    expect(result.stdout).toContain(`framework.html:2: class "container" is not in Harmonia's class list`);
    expect(result.stdout).toContain('Stylesheets that load from another server were not read: https://cdn.example/framework.css, //fonts.example/css2?family=Inter.');
    expect(result.stdout).toContain('--no-classes');
    expect(result.stdout).not.toContain('unpkg.com');
    const own = run('remote', 'harmonia.html');
    expect(own.stdout).toContain(`harmonia.html:2: class "h-80" is not in Harmonia's class list`);
    expect(own.stdout).not.toContain('another server');
    const clean = run('remote', 'clean.html');
    expect(clean.status).toBe(0);
    expect(clean.stdout).not.toContain('another server');
  });

  it('checks only the directives with --no-classes', () => {
    const result = run('plain', '--no-classes', 'site');
    expect(result.status).toBe(1);
    expect(result.stdout).toContain(`${path.join('site', 'page.html')}:2: "x-h-buton" is not a Harmonia directive`);
    expect(result.stdout).toContain('1 found in 2 files.');
    expect(result.stdout).not.toContain('class "');
    const clean = run('remote', 'framework.html', '--no-classes');
    expect(clean.status).toBe(0);
    expect(clean.stdout.trim()).toBe('Nothing found in 1 file.');
  });

  it("reads the directives and the class bindings with the project's Alpine prefix", () => {
    const result = run('prefixed', '--prefix=data-x-', 'index.html');
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('index.html:2: "data-x-h-buton" is not a Harmonia directive');
    expect(result.stdout).toContain(`index.html:2: class "h-80" is not in Harmonia's class list`);
    expect(result.stdout).toContain(`index.html:2: class "gap-20" is not in Harmonia's class list`);
    expect(result.stdout).toContain('3 found in 1 file.');
    // Without the option the prefix is `x-`, which this page uses on one attribute.
    const standard = run('prefixed', 'index.html');
    expect(standard.stdout).toContain('index.html:1: "x-h-buton" is not a Harmonia directive');
    expect(standard.stdout).toContain(`index.html:2: class "h-80" is not in Harmonia's class list`);
    expect(standard.stdout).toContain('2 found in 1 file.');
  });

  it.skipIf(process.platform === 'win32' || process.getuid?.() === 0)('skips a folder it cannot read, and exits 2 when it is the folder given', () => {
    write('locked/index.html', '<div class="p-4"></div>\n');
    write('locked/data/page.html', '<div class="h-80"></div>\n');
    const data = path.join(dir, 'locked', 'data');
    fs.chmodSync(data, 0o000);
    try {
      const result = run('locked', '.');
      expect(result.status).toBe(0);
      expect(result.stdout).toContain('Nothing found in 1 file.');
      const denied = run('locked', 'data');
      expect(denied.status).toBe(2);
      expect(denied.stderr).toContain('check-markup: ');
    } finally {
      fs.chmodSync(data, 0o755);
    }
  });

  it('exits 0 when it finds nothing', () => {
    const result = run('plain', 'clean');
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('Nothing found in 1 file.');
  });

  it('exits 2 without a path, with an option it does not know or with a path that does not exist', () => {
    expect(run('plain').status).toBe(2);
    expect(run('plain', '--no-classes').status).toBe(2);
    for (const option of ['--prefix', '--prefix=', '--classes']) {
      const result = run('plain', option, 'clean');
      expect(result.status).toBe(2);
      expect(result.stderr).toContain('Usage: node check-markup.cjs [--no-classes] [--prefix=<prefix>] <file or folder>...');
    }
    const missing = run('plain', 'missing.html');
    expect(missing.status).toBe(2);
    expect(missing.stderr).toContain('missing.html does not exist');
  });
});
