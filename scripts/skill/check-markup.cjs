// Lists the classes that are not in Harmonia's class list and the `x-h-*`
// attributes that are not Harmonia directives, in the files and folders it is
// given. It ships in the agent skill: scripts/generate-agent-docs.cjs copies it
// to skills/harmonia/scripts/, next to utility-names.txt and below the two
// lists it reads, ../references/utility-classes.txt and
// ../references/directives.txt.
//
// Usage: node check-markup.cjs [--no-classes] [--prefix=<prefix>] <file or folder>...
//
// A folder is searched for .html and .htm files, outside node_modules and
// dot-folders. A file named on the command line is checked whatever its
// extension, so a JSP or Thymeleaf template can be checked too. The script has
// no dependencies, since it runs in the user's project.
//
// `--prefix=` gives Alpine's prefix when the project changed it with
// `Alpine.prefix()`, so `--prefix=data-x-` reads `data-x-h-button` and
// `data-x-bind:class`. Without it the prefix is `x-`, as this file writes it.
// `--no-classes` leaves the classes unchecked, for a project whose classes the
// script cannot know.
//
// A report must be a real mistake, since the agent fixes every one. Where the
// script cannot know, it reports nothing:
// - Only a class shaped like a Tailwind or a Harmonia utility is reported
//   (utility-names.txt): a utility name, or a root with a value that Tailwind
//   takes for it. Any other class is the project's own (`text-brand`).
// - A class that a stylesheet of the project defines passes. The stylesheets
//   are the .css, .scss, .sass, .less, .pcss, .postcss and .styl files and the
//   <style> elements of the files the check reads by their extension, under
//   the current folder and the folders given, outside node_modules and
//   dot-folders, and the stylesheets that the checked pages link, wherever
//   they are. Harmonia's own stylesheet does not count, wherever it is. In
//   Sass and Less, the classes that `&` builds count, and a selector with
//   interpolation or template code (`.bg-#{$name}`) passes every class that
//   starts like it.
// - No class is reported in a project with a stylesheet that Tailwind compiles
//   (one that imports `tailwindcss` or `harmonia-extend.css`), since that build
//   decides which classes exist. The script says so.
// - A stylesheet that a page loads from another server cannot be read. The
//   script names it below the classes it reports, apart from Harmonia's own.
// - The classes are read from `class`, the `x-transition` class attributes,
//   `:class` and `x-h-responsive`. A binding is parsed, and only the strings
//   that become classes are read. One that does not parse is skipped.
// - Server-side template code in a class is skipped, and so is a class that
//   template code runs into or a directive name it builds. The markup inside a
//   template comment is skipped.
//
// Exit code: 0 when it found nothing, 1 when it found something, 2 when it was
// called wrongly or could not read what it was given.

'use strict';

const fs = require('fs');
const path = require('path');

const PAGE_EXTENSIONS = new Set(['.html', '.htm']);
const STYLESHEET_EXTENSIONS = new Set(['.css', '.scss', '.sass', '.less', '.pcss', '.postcss', '.styl']);
// The stylesheets in which `//` starts a comment, and those in which `&` builds class names.
const LINE_COMMENT_EXTENSIONS = new Set(['.scss', '.sass', '.less', '.styl']);
const NESTING_EXTENSIONS = new Set(['.scss', '.less']);

// Elements whose content is text, never markup.
const TEXT_ELEMENTS = new Set(['script', 'style', 'textarea', 'title', 'xmp']);

// Alpine's prefix, unless the project changed it with `Alpine.prefix()`.
const DEFAULT_PREFIX = 'x-';
const TRANSITION_STAGES = ['enter', 'enter-start', 'enter-end', 'leave', 'leave-start', 'leave-end'];

// For Alpine's prefix: the attributes whose value is a list of classes, and
// the bindings Alpine turns into classes. Alpine prefixes neither `class` nor
// the `:class` shorthand.
const attributeNamesCache = new Map();
function attributeNames(prefix) {
  let names = attributeNamesCache.get(prefix);
  if (!names) {
    names = {
      classes: new Set(['class', ...TRANSITION_STAGES.map((stage) => `${prefix}transition:${stage}`)]),
      bindings: new Set([':class', `${prefix}bind:class`]),
    };
    attributeNamesCache.set(prefix, names);
  }
  return names;
}

const TAG_NAME = /<([a-zA-Z][\w:.-]*)/y;
const ATTRIBUTE = /\s*([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/y;

// ---------------------------------------------------------------------------
// Lists
// ---------------------------------------------------------------------------

// The names in a list: the first word of each line, without the "#" comments.
function readList(dir, file) {
  const names = new Set();
  for (const line of fs.readFileSync(path.join(dir, file), 'utf8').split('\n')) {
    const name = line.trim().split(/\s+/)[0];
    if (name && !name.startsWith('#')) names.add(name);
  }
  return names;
}

function loadLists(dir = __dirname) {
  const references = path.join(dir, '..', 'references');
  return {
    classes: readList(references, 'utility-classes.txt'),
    directives: readList(references, 'directives.txt'),
    utilities: parseUtilities(fs.readFileSync(path.join(dir, 'utility-names.txt'), 'utf8')),
    defined: { names: new Set(), prefixes: new Set() },
  };
}

// A value that is a number (`80`, `1.5`, `50%`), and one that ends in a number
// after a "-" (`red-500`), with the part before the number.
const NUMBER_VALUE = /^\d+(?:\.\d+)?%?$/;
const NUMBERED_VALUE = /^(.*-)\d+(?:\.\d+)?$/;

// utility-names.txt as { names, roots }: the whole names, and each name ending
// in "-*" as { root, any, values, stems }. `values` are the values Tailwind
// takes for the root besides a number and a value in brackets, and `stems` the
// starts of those that end in a number (`red-` of `red-500`). `any` marks a
// root that takes every value. A line starting with "=" is a set of values
// with its number, and a root names its set after it (`bg-* 3`, `tile-* *`).
function parseUtilities(text) {
  const names = new Set();
  const roots = [];
  const sets = new Map();
  for (const line of text.split('\n')) {
    const [name, ...rest] = line.trim().split(/\s+/);
    if (!name || name.startsWith('#')) continue;
    if (name.startsWith('=')) {
      const stems = rest.map((value) => NUMBERED_VALUE.exec(value)).filter(Boolean);
      sets.set(name.slice(1), { values: new Set(rest), stems: new Set(stems.map((match) => match[1])) });
    } else if (name.endsWith('-*')) {
      roots.push({ root: name.slice(0, -1), set: rest[0] });
    } else {
      names.add(name);
    }
  }
  const none = { values: new Set(), stems: new Set() };
  return { names, roots: roots.map(({ root, set }) => ({ root, any: set === '*', ...(sets.get(set) || none) })) };
}

// Whether a root takes a value: a value in brackets or parentheses
// (`w-[50%]`, `bg-(--brand)`), a number or a fraction (`h-80`, `w-1/2`), one of
// the root's values (`bg-primary`), or one of them with another number
// (`bg-red-450` beside `bg-red-500`). A modifier may follow (`bg-primary/50`).
function takesValue({ any, values, stems }, value) {
  if (any || /^[[(]/.test(value)) return true;
  const base = value.split('/')[0];
  const numbered = NUMBERED_VALUE.exec(base);
  return NUMBER_VALUE.test(base) || values.has(base) || (numbered !== null && stems.has(numbered[1]));
}

// Whether a class is shaped like a utility: the part after its last variant
// (`md:`, `[&>svg]:`), without `!`, is a utility name, a root with a value it
// takes, or an arbitrary property (`[color:red]`). A root with any other value
// is a class of the project's own (`text-brand`). Without the names, every
// class is shaped like a utility.
function isUtility(cls, utilities) {
  if (!utilities) return true;
  let depth = 0;
  let start = 0;
  for (let i = 0; i < cls.length; i++) {
    const ch = cls[i];
    if (ch === '[' || ch === '(') depth++;
    else if (ch === ']' || ch === ')') depth--;
    else if (ch === ':' && depth === 0) start = i + 1;
  }
  const utility = cls.slice(start).replace(/^!|!$/g, '');
  if (utilities.names.has(utility) || /^\[[^\]:]+:[\s\S]+\]$/.test(utility)) return true;
  return utilities.roots.some((entry) => utility.length > entry.root.length && utility.startsWith(entry.root) && takesValue(entry, utility.slice(entry.root.length)));
}

// Whether a class holds Razor or Twirl code (`w-@size`, `text-@(color)`,
// `@Model.Size:flex`). Tailwind writes an `@` outside brackets only at the
// start of a variant or a utility (`@md:flex`, `@container/main`), followed by
// lowercase letters, digits, "-", "_", "/", "!" and brackets.
function hasAtCode(cls) {
  let depth = 0;
  let segment = 0;
  for (let i = 0; i < cls.length; i++) {
    const ch = cls[i];
    if (!depth) {
      const head = cls[segment] === '!' ? segment + 1 : segment;
      if (ch === '@' && i !== head) return true;
      if (cls[head] === '@' && i > head && !/[a-z\d_/!:[-]/.test(ch)) return true;
      if (ch === ':') segment = i + 1;
    }
    if (ch === '[' || ch === '(') depth++;
    else if (ch === ']' || ch === ')') depth--;
  }
  return false;
}

// ---------------------------------------------------------------------------
// Markup
// ---------------------------------------------------------------------------

// The attributes of every start tag in the text, each { element, tag, name,
// value, index, valueIndex }, where `tag` is the index of the tag. Comments and
// the content of text elements are skipped, and a quoted value may hold a ">".
function attributes(text) {
  const found = [];
  let i = 0;
  while ((i = text.indexOf('<', i)) >= 0) {
    if (text.startsWith('<!--', i)) {
      const end = text.indexOf('-->', i + 4);
      i = end < 0 ? text.length : end + 3;
      continue;
    }
    TAG_NAME.lastIndex = i;
    const tag = TAG_NAME.exec(text);
    if (!tag) {
      i++;
      continue;
    }
    i = TAG_NAME.lastIndex;
    const element = tag[1].toLowerCase();
    for (;;) {
      ATTRIBUTE.lastIndex = i;
      const attr = ATTRIBUTE.exec(text);
      if (!attr) break;
      i = ATTRIBUTE.lastIndex;
      const quoted = attr[2] ?? attr[3];
      const value = quoted ?? attr[4] ?? '';
      found.push({
        element,
        tag: tag.index,
        name: attr[1],
        value,
        index: attr.index + attr[0].length - attr[0].trimStart().length,
        valueIndex: quoted === undefined ? i - value.length : i - 1 - value.length,
      });
    }
    const close = text.indexOf('>', i);
    i = close < 0 ? text.length : close + 1;
    if (TEXT_ELEMENTS.has(element)) {
      const end = text.slice(i).search(new RegExp(`</${element}`, 'i'));
      i = end < 0 ? text.length : i + end;
    }
  }
  return found;
}

// The content of every <style> element.
function styleSheets(text) {
  return [...text.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi)].map((m) => m[1]);
}

// The stylesheets that the <link> elements of a page load, those whose `rel`
// holds "stylesheet" or whose `href` ends in ".css": the `local` files, and the
// `remote` URLs that load one from another server, without Harmonia's own.
function linkedStylesheets(text) {
  const links = new Map();
  for (const attr of attributes(text)) {
    if (attr.element !== 'link') continue;
    const link = links.get(attr.tag) || {};
    link[attr.name.toLowerCase()] ??= decode(attr.value).text.trim();
    links.set(attr.tag, link);
  }
  const local = [];
  const remote = [];
  for (const { rel = '', href = '' } of links.values()) {
    const file = href.split(/[?#]/)[0];
    if (!file || !(/(?:^|\s)stylesheet(?:\s|$)/i.test(rel) || /\.css$/i.test(file))) continue;
    if (/^https?:|^\/\//i.test(file)) {
      if (!/\/harmonia\.css$/i.test(file)) remote.push(href);
    } else if (!/^[a-z][a-z\d+.-]*:/i.test(file)) {
      local.push(file);
    }
  }
  return { local, remote };
}

// Server-side template comments: JSP, ERB and EJS, Jinja, Twig, Nunjucks and
// Django, the comment blocks of Django and Liquid, Handlebars and Mustache,
// Blade, FreeMarker, Razor, Smarty, Velocity and Go templates.
const TEMPLATE_COMMENT =
  /<%--[\s\S]*?--%>|<%#[\s\S]*?%>|\{#[\s\S]*?#\}|\{%-?\s*comment\s*-?%\}[\s\S]*?\{%-?\s*endcomment\s*-?%\}|\{\{!--[\s\S]*?--\}\}|\{\{![\s\S]*?\}\}|\{\{--[\s\S]*?--\}\}|<#--[\s\S]*?-->|@\*[\s\S]*?\*@|\{\*[\s\S]*?\*\}|#\*[\s\S]*?\*#|\{\{-?\s*\/\*[\s\S]*?\*\/\s*-?\}\}/g;

// The text with its template comments blanked, keeping its lines.
function blankTemplateComments(text) {
  return text.replace(TEMPLATE_COMMENT, (comment) => comment.replace(/[^\n]/g, ' '));
}

// An attribute value with its character references decoded, and for each
// character of the result the index it came from in the value.
const NAMED_REFERENCES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };
function decode(value) {
  let text = '';
  const at = [];
  let last = 0;
  for (const m of value.matchAll(/&(?:#(\d{1,7})|#[xX]([0-9a-fA-F]{1,6})|([A-Za-z]+));/g)) {
    const code = m[1] ? Number(m[1]) : m[2] ? parseInt(m[2], 16) : null;
    const decoded = code === null ? NAMED_REFERENCES[m[3]] : code <= 0x10ffff ? String.fromCodePoint(code) : undefined;
    if (decoded === undefined) continue;
    for (let i = last; i < m.index; i++) {
      text += value[i];
      at.push(i);
    }
    for (let i = 0; i < decoded.length; i++) at.push(m.index);
    text += decoded;
    last = m.index + m[0].length;
  }
  for (let i = last; i < value.length; i++) {
    text += value[i];
    at.push(i);
  }
  at.push(value.length);
  return { text, at };
}

// ---------------------------------------------------------------------------
// Server-side template code in a class value
// ---------------------------------------------------------------------------

// Code that prints a value is replaced with PRINTED, so a class it runs into
// is skipped (`bg-${color}`). Control code is replaced with CONTROL, a
// whitespace character, so the classes between it are checked
// (`<#if open>h-80</#if>`). A class that control code cuts in two is skipped by
// the "-", "/", ":", "[" or "(" it ends or starts with (`w-1/<#if a>2</#if>`).
const PRINTED = '\u0001';
const CONTROL = '\u2029';
const TEMPLATE_CODE = [
  // Jinja, Twig, Liquid, Django and Nunjucks tags
  [/\{%[\s\S]*?%\}/, CONTROL],
  // Handlebars, Mustache and Go template blocks
  [/\{\{-?\s*(?:[#/^]|(?:else|end|if|range|with|block|define|template)\b)[\s\S]*?\}\}/, CONTROL],
  // ERB, EJS, JSP and ASP output, PHP echo
  [/<%[=-][\s\S]*?%>|<\?(?:=|php\s+(?:echo|print)\b)[\s\S]*?\?>/, PRINTED],
  // ERB, EJS, JSP, ASP and PHP code
  [/<%[\s\S]*?%>|<\?[\s\S]*?\?>/, CONTROL],
  // A tag inside the value: FreeMarker, JSP tag libraries
  [/<\/?[A-Za-z#@][^<>]*>/, CONTROL],
  // {{ }} and {{{ }}}, Thymeleaf [[${ }]] and [(${ })], ${ }, #{ }, @{ }, *{ }, { }
  [/\{\{[\s\S]*?\}\}|\[\[[$#@*~]\{[\s\S]*?\}\]\]|\[\([$#@*~]\{[\s\S]*?\}\)\]|[$#@*~]?\{[\s\S]*?\}/, PRINTED],
];
const TEMPLATE_RE = new RegExp(TEMPLATE_CODE.map(([re]) => `(${re.source})`).join('|'), 'g');

function blankTemplateCode(text) {
  return text.replace(TEMPLATE_RE, (code, ...groups) => TEMPLATE_CODE[groups.findIndex((group) => group !== undefined)][1].repeat(code.length));
}

// Each class of a class value, with its index in the value.
function classTokens(text) {
  const blanked = blankTemplateCode(text);
  const out = [];
  for (const m of blanked.matchAll(/\S+/g)) {
    const token = m[0];
    if (token.includes(PRINTED)) continue;
    if (blanked[m.index - 1] === CONTROL && /^[-/:.\])]/.test(token)) continue;
    if (blanked[m.index + token.length] === CONTROL && /[-/:.[(]$/.test(token)) continue;
    out.push({ token, index: m.index });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Alpine expressions
// ---------------------------------------------------------------------------

// A small JavaScript expression parser, enough to tell which strings of a
// binding become classes. It reads strings, template literals, numbers, names,
// regular expressions, comments, arrays, objects, calls, member access, unary,
// binary, logical and conditional operators, sequences and arrow functions.
// Anything else is a syntax problem, and the binding is skipped.

class SyntaxProblem extends Error {}
function fail() {
  throw new SyntaxProblem();
}

const PUNCTUATORS = [
  '>>>=',
  '...',
  '===',
  '!==',
  '**=',
  '<<=',
  '>>=',
  '>>>',
  '&&=',
  '||=',
  '??=',
  '=>',
  '==',
  '!=',
  '<=',
  '>=',
  '&&',
  '||',
  '??',
  '?.',
  '++',
  '--',
  '+=',
  '-=',
  '*=',
  '/=',
  '%=',
  '&=',
  '|=',
  '^=',
  '**',
  '<<',
  '>>',
  '{',
  '}',
  '(',
  ')',
  '[',
  ']',
  ';',
  ',',
  '<',
  '>',
  '+',
  '-',
  '*',
  '/',
  '%',
  '&',
  '|',
  '^',
  '!',
  '~',
  '?',
  ':',
  '=',
  '.',
];
const ASSIGNMENTS = new Set(['=', '+=', '-=', '*=', '/=', '%=', '**=', '<<=', '>>=', '>>>=', '&=', '|=', '^=', '&&=', '||=', '??=']);
const BINARY = new Map(
  Object.entries({
    '??': 1,
    '||': 1,
    '&&': 2,
    '|': 3,
    '^': 4,
    '&': 5,
    '==': 6,
    '!=': 6,
    '===': 6,
    '!==': 6,
    '<': 7,
    '>': 7,
    '<=': 7,
    '>=': 7,
    in: 7,
    instanceof: 7,
    '<<': 8,
    '>>': 8,
    '>>>': 8,
    '+': 9,
    '-': 9,
    '*': 10,
    '/': 10,
    '%': 10,
    '**': 11,
  })
);
const PREFIX = new Set(['!', '~', '+', '-', '++', '--', 'typeof', 'void', 'delete', 'await', 'new']);
const BEFORE_REGEX = new Set(['return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else', 'await', 'yield']);
const OPENING = new Set(['(', '[', '{']);
const CLOSING = new Set([')', ']', '}']);
const NAME = /[A-Za-z_$\u0080-\uFFFF][\w$\u0080-\uFFFF]*/y;
const NUMBER = /(?:0[xXoObB][\da-fA-F_]+|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?\d+)?)n?/y;

// The tokens of the source from `start`, each { type, value, start }, up to
// the "}" that closes a template placeholder when `placeholder` is set. A
// string token holds its content, a template token its parts: { text, start }
// for the text and { tokens } for a placeholder.
function lex(src, start = 0, placeholder = false) {
  const out = [];
  let depth = 0;
  let i = start;
  const regexAllowed = () => {
    const prev = out[out.length - 1];
    if (!prev) return true;
    if (prev.type === 'name') return BEFORE_REGEX.has(prev.value);
    return prev.type === 'punct' && !CLOSING.has(prev.value);
  };
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) {
      i++;
    } else if (src.startsWith('//', i)) {
      const end = src.indexOf('\n', i);
      i = end < 0 ? src.length : end;
    } else if (src.startsWith('/*', i)) {
      const end = src.indexOf('*/', i + 2);
      if (end < 0) fail();
      i = end + 2;
    } else if (ch === '"' || ch === "'") {
      let j = i + 1;
      while (j < src.length && src[j] !== ch && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1;
      if (src[j] !== ch) fail();
      out.push({ type: 'string', value: src.slice(i + 1, j), start: i + 1 });
      i = j + 1;
    } else if (ch === '`') {
      const parts = [];
      let j = i + 1;
      let textStart = j;
      while (src[j] !== '`') {
        if (j >= src.length) fail();
        if (src[j] === '\\') j += 2;
        else if (src[j] === '$' && src[j + 1] === '{') {
          parts.push({ text: src.slice(textStart, j), start: textStart });
          const inner = lex(src, j + 2, true);
          parts.push({ tokens: inner.tokens });
          j = textStart = inner.end + 1;
        } else j++;
      }
      parts.push({ text: src.slice(textStart, j), start: textStart });
      out.push({ type: 'template', parts, start: i });
      i = j + 1;
    } else if (ch === '/' && regexAllowed()) {
      let j = i + 1;
      let inClass = false;
      for (; j < src.length && (inClass || src[j] !== '/'); j++) {
        if (src[j] === '\\') j++;
        else if (src[j] === '\n') fail();
        else if (src[j] === '[') inClass = true;
        else if (src[j] === ']') inClass = false;
      }
      if (j >= src.length) fail();
      j++;
      while (/[a-z]/i.test(src[j] || '')) j++;
      out.push({ type: 'regex', start: i });
      i = j;
    } else if (/\d/.test(ch) || (ch === '.' && /\d/.test(src[i + 1] || ''))) {
      NUMBER.lastIndex = i;
      if (!NUMBER.exec(src)) fail();
      out.push({ type: 'number', start: i });
      i = NUMBER.lastIndex;
    } else {
      NAME.lastIndex = i;
      const name = NAME.exec(src);
      if (name) {
        out.push({ type: 'name', value: name[0], start: i });
        i = NAME.lastIndex;
        continue;
      }
      const punct = PUNCTUATORS.find((p) => src.startsWith(p, i) && !(p === '?.' && /\d/.test(src[i + 2] || '')));
      if (!punct) fail();
      if (placeholder && punct === '}' && depth === 0) return { tokens: out, end: i };
      if (placeholder && punct === '{') depth++;
      if (placeholder && punct === '}') depth--;
      out.push({ type: 'punct', value: punct, start: i });
      i += punct.length;
    }
  }
  if (placeholder) fail();
  return { tokens: out, end: i };
}

const OTHER = { type: 'other' };

// The tree of an expression, keeping only what decides which strings become
// classes. Nodes: string { text, start }, template { parts }, array { items },
// object { props: [{ key, value }] }, cond { cons, alt }, logic { op, left,
// right }, concat { left, right }, seq { items }, arrow { body }, and other.
function parseTokens(list) {
  let pos = 0;
  const peek = (offset = 0) => list[pos + offset];
  const isPunct = (value, offset = 0) => {
    const t = list[pos + offset];
    return !!t && t.type === 'punct' && t.value === value;
  };
  const next = () => list[pos++] || fail();
  const expect = (value) => {
    if (!isPunct(value)) fail();
    pos++;
  };
  // The position after the bracket that closes the one at `at`.
  const skipBalanced = (at) => {
    let depth = 0;
    for (let k = at; k < list.length; k++) {
      if (list[k].type !== 'punct') continue;
      if (OPENING.has(list[k].value)) depth++;
      else if (CLOSING.has(list[k].value) && --depth === 0) return k + 1;
    }
    return fail();
  };

  function sequence() {
    const items = [assignment()];
    while (isPunct(',')) {
      pos++;
      items.push(assignment());
    }
    return items.length === 1 ? items[0] : { type: 'seq', items };
  }

  // The position of the "=>" of an arrow function that starts here, or -1.
  function arrowAt() {
    const t = peek();
    if (t && t.type === 'name' && isPunct('=>', 1)) return pos + 1;
    if (isPunct('(')) {
      const after = skipBalanced(pos);
      if (list[after] && list[after].type === 'punct' && list[after].value === '=>') return after;
    }
    return -1;
  }

  function assignment() {
    const arrow = arrowAt();
    if (arrow >= 0) {
      pos = arrow + 1;
      if (isPunct('{')) {
        pos = skipBalanced(pos);
        return { type: 'arrow', body: null };
      }
      return { type: 'arrow', body: assignment() };
    }
    const left = conditional();
    const t = peek();
    if (t && t.type === 'punct' && ASSIGNMENTS.has(t.value)) {
      pos++;
      assignment();
      return OTHER;
    }
    return left;
  }

  function conditional() {
    const test = binary(0);
    if (!isPunct('?')) return test;
    pos++;
    const cons = assignment();
    expect(':');
    return { type: 'cond', cons, alt: assignment() };
  }

  function binary(min) {
    let left = unary();
    for (;;) {
      const t = peek();
      const precedence = t && (t.type === 'punct' || t.type === 'name') && BINARY.get(t.value);
      if (!precedence || precedence <= min) return left;
      pos++;
      const right = binary(t.value === '**' ? precedence - 1 : precedence);
      if (t.value === '+') left = { type: 'concat', left, right };
      else if (t.value === '&&' || t.value === '||' || t.value === '??') left = { type: 'logic', op: t.value, left, right };
      else left = OTHER;
    }
  }

  function unary() {
    const t = peek() || fail();
    if ((t.type === 'punct' || t.type === 'name') && PREFIX.has(t.value)) {
      pos++;
      unary();
      return OTHER;
    }
    return postfix(primary());
  }

  function postfix(node) {
    for (;;) {
      const t = peek();
      if (!t) return node;
      if (t.type === 'template') {
        pos++;
        node = OTHER;
      } else if (t.type !== 'punct') {
        return node;
      } else if (t.value === '.' || t.value === '?.') {
        pos++;
        if (t.value === '.' || !(isPunct('(') || isPunct('['))) {
          if (next().type !== 'name') fail();
        }
        node = OTHER;
      } else if (t.value === '[') {
        pos++;
        sequence();
        expect(']');
        node = OTHER;
      } else if (t.value === '(') {
        pos++;
        items(')');
        node = OTHER;
      } else if (t.value === '++' || t.value === '--') {
        pos++;
        node = OTHER;
      } else {
        return node;
      }
    }
  }

  // The items up to `close`, holes as null, a spread item as other.
  function items(close) {
    const out = [];
    while (!isPunct(close)) {
      if (isPunct(',')) {
        pos++;
        out.push(null);
        continue;
      }
      if (isPunct('...')) {
        pos++;
        assignment();
        out.push(OTHER);
      } else {
        out.push(assignment());
      }
      if (!isPunct(close)) expect(',');
    }
    pos++;
    return out;
  }

  function object() {
    const props = [];
    while (!isPunct('}')) {
      if (isPunct('...')) {
        pos++;
        assignment();
      } else {
        let t = next();
        if (t.type === 'punct' && t.value === '*') t = next();
        if (t.type === 'name' && ['get', 'set', 'async'].includes(t.value) && peek() && !isPunct(':') && !isPunct('(') && !isPunct(',') && !isPunct('}')) t = next();
        let key;
        if (t.type === 'name' || t.type === 'string') key = { type: 'string', text: t.value, start: t.start };
        else if (t.type === 'number') key = OTHER;
        else if (t.type === 'punct' && t.value === '[') {
          key = assignment();
          expect(']');
        } else fail();
        let value = null;
        if (isPunct(':')) {
          pos++;
          value = assignment();
        } else if (isPunct('(')) {
          pos = skipBalanced(pos);
          if (!isPunct('{')) fail();
          pos = skipBalanced(pos);
        } else if (t.type !== 'name') {
          fail();
        }
        props.push({ key, value });
      }
      if (!isPunct('}')) expect(',');
    }
    pos++;
    return { type: 'object', props };
  }

  function primary() {
    const t = next();
    if (t.type === 'string') return { type: 'string', text: t.value, start: t.start };
    if (t.type === 'template') return { type: 'template', parts: t.parts.map((part) => (part.tokens ? { node: parseTokens(part.tokens) } : part)) };
    if (t.type === 'number' || t.type === 'regex') return OTHER;
    if (t.type === 'name') {
      if (t.value === 'function') {
        if (peek() && peek().type === 'name') pos++;
        if (!isPunct('(')) fail();
        pos = skipBalanced(pos);
        if (!isPunct('{')) fail();
        pos = skipBalanced(pos);
      }
      return OTHER;
    }
    if (t.value === '(') {
      const inner = sequence();
      expect(')');
      return inner;
    }
    if (t.value === '[') return { type: 'array', items: items(']') };
    if (t.value === '{') return object();
    return fail();
  }

  if (!list.length) fail();
  const node = sequence();
  if (pos < list.length) fail();
  return node;
}

// The tree of an expression, or null when it does not parse.
function parseExpression(src) {
  try {
    return parseTokens(lex(src).tokens);
  } catch (error) {
    if (error instanceof SyntaxProblem) return null;
    throw error;
  }
}

// The nodes an expression can give: both branches of `?:`, the right side of
// `&&`, both sides of `||` and `??`, and the last item of a sequence.
function outcomes(node) {
  if (!node) return [];
  if (node.type === 'cond') return [...outcomes(node.cons), ...outcomes(node.alt)];
  if (node.type === 'logic') return node.op === '&&' ? outcomes(node.right) : [...outcomes(node.left), ...outcomes(node.right)];
  if (node.type === 'seq') return outcomes(node.items[node.items.length - 1]);
  return [node];
}

// The strings of an expression that become classes, following Alpine's
// `x-bind:class`: a string, an array of them, the keys of an object, or a
// function that returns one. Each is { text, start, open, close }, where `open`
// and `close` mark a side that runs into a value the expression adds. Where a
// value becomes text (`asText`), in an array, a `+` chain, a template literal
// or a computed key, an object, an array or a function gives none, since it
// turns into "[object Object]", "a,b" or the function's code.
function results(node, asText = false) {
  return outcomes(node).flatMap((leaf) => {
    switch (leaf.type) {
      case 'string':
        return [{ text: leaf.text, start: leaf.start, open: false, close: false }];
      case 'arrow':
        return asText ? [] : results(leaf.body);
      case 'array':
        return asText ? [] : leaf.items.flatMap((item) => results(item, true));
      case 'object':
        return asText ? [] : leaf.props.flatMap((prop) => results(prop.key, true));
      case 'concat':
      case 'template':
        return concatenation(leaf);
      default:
        return [];
    }
  });
}

// The strings of a `+` chain or a template literal. A side of a string that
// touches another part is open unless whitespace stands between them.
function concatenation(node) {
  const parts = [];
  const flatten = (n) => {
    if (n.type === 'concat') {
      flatten(n.left);
      flatten(n.right);
    } else if (n.type === 'template') {
      for (const part of n.parts) {
        if (part.node) parts.push(part.node);
        else if (part.text) parts.push({ type: 'string', text: part.text, start: part.start });
      }
    } else if (!(n.type === 'string' && !n.text)) {
      parts.push(n);
    }
  };
  flatten(node);
  const out = [];
  parts.forEach((part, i) => {
    const before = parts[i - 1];
    const after = parts[i + 1];
    for (const r of results(part, true)) {
      const open = !!before && !/^\s/.test(r.text) && !(before.type === 'string' && /\s$/.test(before.text));
      const close = !!after && !/\s$/.test(r.text) && !(after.type === 'string' && /^\s/.test(after.text));
      out.push({ ...r, open: r.open || open, close: r.close || close });
    }
  });
  return out;
}

// The `classes` of the conditions of an `x-h-responsive` array. The directive
// takes `classes` only as an array, each item a class.
function responsiveResults(node) {
  const ofType = (n, type) => outcomes(n).filter((leaf) => leaf.type === type);
  return ofType(node, 'array')
    .flatMap((conditions) => conditions.items.flatMap((item) => ofType(item, 'object')))
    .flatMap((condition) => condition.props.filter((prop) => prop.key.type === 'string' && prop.key.text === 'classes'))
    .flatMap((prop) => ofType(prop.value, 'array'))
    .flatMap((list) => list.items.flatMap((item) => results(item, true)));
}

// Each class of the strings, read as a class value, without a class on an open side.
function resultTokens(strings) {
  const out = [];
  for (const r of strings) {
    for (const t of classTokens(r.text)) {
      if ((r.open && t.index === 0) || (r.close && t.index + t.token.length === r.text.length)) continue;
      out.push({ token: t.token, index: r.start + t.index });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// CSS
// ---------------------------------------------------------------------------

const CSS_ESCAPE = String.raw`\\[0-9a-fA-F]{1,6}[ \t\n\r\f]?|\\[^\n\r\f0-9a-fA-F]`;
const CSS_NAME = String.raw`(?:[\w\u0080-\uFFFF-]|${CSS_ESCAPE})*`;
const CSS_CLASS = new RegExp(String.raw`\.(-?-?(?:[A-Za-z_\u0080-\uFFFF]|${CSS_ESCAPE})${CSS_NAME})`, 'g');

// What the reader blanks: comments, strings and unquoted url() values, and in
// Sass, Less and Stylus also `//` comments. An escape is matched first and
// kept, so the quote of `.a\"b` opens no string.
const CSS_SKIPPED = String.raw`\\[\s\S]|\/\*[\s\S]*?(?:\*\/|$)|"(?:\\[\s\S]|[^"\\\n])*"?|'(?:\\[\s\S]|[^'\\\n])*'?|url\([^)"'\n]*\)`;
const CSS_SKIP = new RegExp(CSS_SKIPPED, 'gi');
const CSS_SKIP_WITH_LINE_COMMENTS = new RegExp(String.raw`${CSS_SKIPPED}|\/\/.*`, 'gi');

// Interpolation in Sass (`#{$name}`) and Less (`@{name}`), and template code in
// a <style> element (`${name}`, `{{ name }}`), which build class names the
// script cannot know. Each is replaced with INTERPOLATED.
const CSS_INTERPOLATION = /#\{[^{}]*\}|@\{[^{}]*\}|\$\{[^{}]*\}|\{\{[\s\S]*?\}\}/g;
const INTERPOLATED = '\u0001';

const NESTED_SUFFIX = new RegExp(String.raw`&(${CSS_NAME})(${INTERPOLATED}?)`, 'g');
const TRAILING_CLASS = new RegExp(String.raw`(?:(&)|\.)(${CSS_NAME})$`);

const unescapeCss = (name) => name.replace(/\\([0-9a-fA-F]{1,6})[ \t\n\r\f]?|\\([\s\S])/g, (_, hex, ch) => (hex ? String.fromCodePoint(Math.min(parseInt(hex, 16), 0x10ffff)) : ch));

// The classes the selectors of a stylesheet name, unescaped (`.md\:border-r`),
// added to `out.names`, and the start of each class an interpolated selector
// builds (`.bg-#{$name}`), added to `out.prefixes`. `extension` is the file
// extension of the stylesheet.
function definedClasses(css, extension = '.css', out = { names: new Set(), prefixes: new Set() }) {
  const skip = LINE_COMMENT_EXTENSIONS.has(extension) ? CSS_SKIP_WITH_LINE_COMMENTS : CSS_SKIP;
  const code = css.replace(skip, (token) => (token[0] === '\\' ? token : ' ')).replace(CSS_INTERPOLATION, INTERPOLATED);
  for (const m of code.matchAll(CSS_CLASS)) {
    (code[m.index + m[0].length] === INTERPOLATED ? out.prefixes : out.names).add(unescapeCss(m[1]));
  }
  if (NESTING_EXTENSIONS.has(extension)) nestedClasses(code, out);
  return out;
}

// Adds the classes and prefixes of `found`, as definedClasses gives them, to
// `defined`, unless `found` is Harmonia's own stylesheet, wherever the project
// keeps it: the one that defines most of the class list. A class it has only
// because Harmonia's code uses it is not in the list, and is reported.
function addDefined(defined, found, classes) {
  let listed = 0;
  for (const cls of classes) if (found.names.has(cls)) listed++;
  if (classes.size && listed >= classes.size * 0.9) return;
  for (const name of found.names) defined.names.add(name);
  for (const prefix of found.prefixes) defined.prefixes.add(prefix);
}

// The classes that `&` builds in the nested rules of Sass and Less, as
// `.text { &-intro {} }` builds `text-intro`. Each rule keeps the classes its
// selectors end in for the rules inside it, and an at-rule passes on those of
// the rule around it.
function nestedClasses(code, out) {
  const stack = [[]];
  let start = 0;
  for (const m of code.matchAll(/[{};]/g)) {
    const prelude = code.slice(start, m.index).trim();
    start = m.index + 1;
    if (m[0] === '}') {
      if (stack.length > 1) stack.pop();
      continue;
    }
    if (m[0] === ';') continue;
    const parents = stack[stack.length - 1];
    if (prelude.startsWith('@')) {
      stack.push(parents);
      continue;
    }
    const ends = [];
    for (const selector of prelude.split(',').map((part) => part.trim())) {
      for (const [, suffix, interpolated] of selector.matchAll(NESTED_SUFFIX)) {
        if (suffix || interpolated) for (const parent of parents) (interpolated ? out.prefixes : out.names).add(parent + unescapeCss(suffix));
      }
      const end = TRAILING_CLASS.exec(selector);
      if (end && end[1]) ends.push(...parents.map((parent) => parent + unescapeCss(end[2])));
      else if (end && end[2]) ends.push(unescapeCss(end[2]));
    }
    stack.push(ends);
  }
}

// ---------------------------------------------------------------------------
// Check
// ---------------------------------------------------------------------------

// The line of each index in the text, counted from 1.
function lineFinder(text) {
  const starts = [0];
  for (let i = text.indexOf('\n'); i >= 0; i = text.indexOf('\n', i + 1)) starts.push(i + 1);
  return (index) => {
    let low = 0;
    let high = starts.length - 1;
    while (low < high) {
      const mid = (low + high + 1) >> 1;
      if (starts[mid] <= index) low = mid;
      else high = mid - 1;
    }
    return low + 1;
  };
}

// The findings of one text, in order: { line, kind: 'class' | 'directive', name }.
// `lists` holds the sets of shipped classes, directives and utility names, and
// the classes the project defines ({ names, prefixes }, as definedClasses
// gives them), to which the text's own <style> elements add. `prefix` is
// Alpine's prefix in the text, in lower case.
function checkText(text, { classes, directives, utilities, defined: project, prefix = DEFAULT_PREFIX }) {
  const markup = blankTemplateComments(text);
  const lineOf = lineFinder(markup);
  const defined = { names: new Set(project.names), prefixes: new Set(project.prefixes) };
  for (const css of styleSheets(markup)) addDefined(defined, definedClasses(css), classes);
  const prefixes = [...defined.prefixes];
  const isDefined = (token) => defined.names.has(token) || prefixes.some((start) => token.startsWith(start));
  const names = attributeNames(prefix);
  const findings = [];
  for (const attr of attributes(markup)) {
    const name = attr.name.toLowerCase();
    // The directive without the prefix, its modifiers and its argument (`h-button`).
    const directive = name.startsWith(prefix) ? name.slice(prefix.length).split(/[.:]/)[0] : '';
    let candidates = null;
    let decoded = null;
    if (names.classes.has(name)) {
      decoded = decode(attr.value);
      candidates = classTokens(decoded.text);
    } else if (names.bindings.has(name)) {
      decoded = decode(attr.value);
      candidates = resultTokens(results(parseExpression(decoded.text)));
    } else if (directive === 'h-responsive') {
      decoded = decode(attr.value);
      candidates = resultTokens(responsiveResults(parseExpression(decoded.text)));
    }
    for (const { token, index } of candidates || []) {
      if (/[{}$\\]/.test(token) || hasAtCode(token) || classes.has(token) || isDefined(token) || !isUtility(token, utilities)) continue;
      findings.push({ index: attr.valueIndex + decoded.at[index], kind: 'class', name: token });
    }
    // A name with other characters is built by template code (`x-h-{{ kind }}`).
    // The list of directives writes each with the default prefix.
    if (/^h-[a-z\d-]*$/.test(directive) && !directives.has(DEFAULT_PREFIX + directive)) findings.push({ index: attr.index, kind: 'directive', name: prefix + directive });
  }
  return findings.sort((a, b) => a.index - b.index).map(({ index, kind, name }) => ({ line: lineOf(index), kind, name }));
}

function describe(finding) {
  return finding.kind === 'class' ? `class "${finding.name}" is not in Harmonia's class list` : `"${finding.name}" is not a Harmonia directive`;
}

// The files with one of the extensions in a folder, outside node_modules and
// dot-folders, a symbolic link to a file included. A folder inside it that
// cannot be read is skipped.
function walk(dir, extensions, out = [], top = true) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch (error) {
    if (top) throw error;
    return out;
  }
  for (const entry of entries) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, extensions, out, false);
    else if (extensions.has(path.extname(entry.name).toLowerCase()) && (entry.isFile() || isFile(full))) out.push(full);
  }
  return out;
}

function isFile(file) {
  try {
    return fs.statSync(file).isFile();
  } catch {
    return false;
  }
}

// The text of a file, or null when it cannot be read.
function readText(file) {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch {
    return null;
  }
}

const USAGE = 'Usage: node check-markup.cjs [--no-classes] [--prefix=<prefix>] <file or folder>...';
const PREFIX_OPTION = '--prefix=';

// An `@import` of Tailwind or of harmonia-extend.css, which makes a stylesheet
// one that Tailwind compiles.
const TAILWIND_IMPORT = /@import\s+(?:url\(\s*)?["'](?:tailwindcss(?:\/[^"']*)?|[^"']*harmonia-extend\.css)["']/;

// Runs the check over the arguments and returns the exit code.
function main(args, lists = loadLists()) {
  if (args.includes('--help') || args.includes('-h')) {
    console.log(USAGE);
    return 0;
  }
  const targets = [];
  let prefix = DEFAULT_PREFIX;
  let noClasses = false;
  // An option the script does not know, `--prefix` without a value included, is a wrong call.
  let known = true;
  for (const arg of args) {
    if (arg === '--no-classes') noClasses = true;
    else if (arg.startsWith(PREFIX_OPTION) && arg.length > PREFIX_OPTION.length) prefix = arg.slice(PREFIX_OPTION.length).toLowerCase();
    else if (arg.startsWith('--')) known = false;
    else targets.push(arg);
  }
  if (!known || !targets.length) {
    console.error(USAGE);
    return 2;
  }
  // The pages to check by their resolved path, each read once. A page found in
  // a folder that cannot be read is skipped.
  const pages = new Map();
  const folders = [];
  // The extensions of the files whose <style> elements and stylesheets count.
  const extensions = new Set([...STYLESHEET_EXTENSIONS, ...PAGE_EXTENSIONS]);
  for (const target of targets) {
    if (!fs.existsSync(target)) {
      console.error(`check-markup: ${target} does not exist`);
      return 2;
    }
    if (fs.statSync(target).isDirectory()) {
      folders.push(target);
      for (const file of walk(target, PAGE_EXTENSIONS)) {
        const text = readText(file);
        if (text !== null && !pages.has(path.resolve(file))) pages.set(path.resolve(file), { file, text });
      }
    } else {
      if (!pages.has(path.resolve(target))) pages.set(path.resolve(target), { file: target, text: fs.readFileSync(target, 'utf8') });
      if (path.extname(target)) extensions.add(path.extname(target).toLowerCase());
    }
  }
  // The classes the project's stylesheets define, the first stylesheet that
  // Tailwind compiles, and the stylesheets the pages load from another server.
  const defined = { names: new Set(lists.defined.names), prefixes: new Set(lists.defined.prefixes) };
  let compiled = null;
  const remote = new Set();
  const read = new Set();
  const readStylesheet = (file) => {
    const full = path.resolve(file);
    const text = read.has(full) ? null : readText(full);
    read.add(full);
    if (text === null) return;
    const extension = path.extname(full).toLowerCase();
    if (STYLESHEET_EXTENSIONS.has(extension)) {
      addDefined(defined, definedClasses(text, extension), lists.classes);
      if (compiled === null && TAILWIND_IMPORT.test(text.replace(/\/\*[\s\S]*?(?:\*\/|$)/g, ' '))) compiled = file;
    } else {
      for (const css of styleSheets(blankTemplateComments(text))) addDefined(defined, definedClasses(css), lists.classes);
    }
  };
  for (const folder of ['.', ...folders]) for (const file of walk(folder, extensions)) readStylesheet(file);
  for (const { file, text } of pages.values()) {
    readStylesheet(file);
    const linked = linkedStylesheets(blankTemplateComments(text));
    for (const href of linked.local) {
      const stylesheet = href.startsWith('/') ? path.join('.', href) : path.join(path.dirname(file), href);
      if (isFile(stylesheet)) readStylesheet(stylesheet);
    }
    for (const href of linked.remote) remote.add(href);
  }

  // Tailwind adds the classes its stylesheet asks for, so the class list does
  // not decide which exist.
  const checkClasses = !noClasses && compiled === null;
  let count = 0;
  let classCount = 0;
  for (const { file, text } of pages.values()) {
    for (const finding of checkText(text, { ...lists, defined, prefix })) {
      if (finding.kind === 'class' && !checkClasses) continue;
      console.log(`${file}:${finding.line}: ${describe(finding)}`);
      count++;
      if (finding.kind === 'class') classCount++;
    }
  }
  const checked = `${pages.size} file${pages.size === 1 ? '' : 's'}`;
  console.log(count ? `\n${count} found in ${checked}.` : `Nothing found in ${checked}.`);
  if (classCount) {
    console.log(
      "A class passes when Harmonia's class list has it, or a stylesheet defines it: one that the pages link, or one under the current folder or a folder given. Leave a class as it is when it is the project's own, such as a hook for a script or a test, or when a stylesheet loaded from elsewhere, such as a CDN, defines it. Replace any other class listed, even one that seems to work, since a class that Harmonia does not list can go in any release."
    );
    if (remote.size) {
      console.log(
        `Stylesheets that load from another server were not read: ${[...remote].join(', ')}. If one of them is the stylesheet of another library, it can define classes listed above. Leave the classes of such a project as they are, and run the check with --no-classes.`
      );
    }
  }
  if (compiled !== null && !noClasses) {
    console.log(`Classes were not checked, since ${compiled} compiles classes with Tailwind. A class that is not in Harmonia's class list needs an @source entry in that stylesheet.`);
  }
  return count ? 1 : 0;
}

module.exports = { checkText, definedClasses, loadLists, main, parseUtilities };

if (require.main === module) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    console.error(`check-markup: ${error.message}`);
    process.exitCode = 2;
  }
}
