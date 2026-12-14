import { computePosition, flip, offset, shift } from '@floating-ui/dom';
import { resolveLocale } from '../utils/language';
import { CHART_COLORS, KNOWN_COLORS, colorClass, colorVar, fillClass, strokeClass } from './colors';

// Re-exported so chart consumers keep importing these from `common/chart`.
export { KNOWN_COLORS, colorClass, colorVar, fillClass, strokeClass };

// Series without an explicit color cycle through the first nine chart colors (blue, red, green, orange, purple, teal, pink, indigo and yellow by default).
// Gray, white and black (10 to 12) are left out of the cycle as they do not usually read as well as the other colors.
export const DEFAULT_PALETTE = CHART_COLORS.slice(0, 9);

// The number formats of the page's language (`<html lang>`, then the browser's), made again when it changes.
// Kept by the `lang` they were made for, so formatting a number reads one attribute and resolves no locale.
let formats = null;
function numberFormats() {
  const lang = document.documentElement.lang;
  if (!formats || formats.lang !== lang) {
    const locale = resolveLocale();
    formats = {
      lang,
      number: new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }),
      percent: new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }),
    };
  }
  return formats;
}

export function defaultFormat(n) {
  if (typeof n !== 'number' || Number.isNaN(n)) return '';
  return numberFormats().number.format(n);
}

// A share (0-1) as a whole percent in the page's language, e.g. "84%" or "84 %".
export function formatPercent(fraction) {
  return numberFormats().percent.format(fraction);
}

/**
 * Small DOM builder. `opts` may set `text`, `slot` (data-slot), `attrs`, `style`.
 */
export function make(tag, classes = [], opts = {}) {
  const node = document.createElement(tag);
  if (classes.length) node.classList.add(...classes);
  if (opts.text != null) node.textContent = opts.text;
  if (opts.slot) node.setAttribute('data-slot', opts.slot);
  if (opts.attrs) for (const [k, v] of Object.entries(opts.attrs)) node.setAttribute(k, String(v));
  if (opts.style) Object.assign(node.style, opts.style);
  return node;
}

/** `make` for SVG elements (same options, SVG namespace). */
export function makeSvg(tag, classes = [], opts = {}) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  if (classes.length) node.classList.add(...classes);
  if (opts.text != null) node.textContent = opts.text;
  if (opts.slot) node.setAttribute('data-slot', opts.slot);
  if (opts.attrs) for (const [k, v] of Object.entries(opts.attrs)) node.setAttribute(k, String(v));
  return node;
}

// Measure rendered text width via a cached canvas context. Falls back to a
// character estimate where canvas is unavailable (e.g. happy-dom in tests).
let measureContext;
export function measureText(text, font) {
  if (measureContext === undefined) {
    try {
      measureContext = document.createElement('canvas').getContext('2d') || null;
    } catch {
      measureContext = null;
    }
  }
  if (!measureContext) return String(text).length * (parseFloat(font) || 12) * 0.6;
  measureContext.font = font;
  return measureContext.measureText(String(text)).width;
}

/** Shorten `text` with an ellipsis until it fits `maxWidth`. */
export function fitText(text, maxWidth, font) {
  let value = String(text);
  if (measureText(value, font) <= maxWidth) return { text: value, truncated: false };
  while (value.length > 1 && measureText(`${value}…`, font) > maxWidth) {
    value = value.slice(0, -1);
  }
  return { text: `${value}…`, truncated: true };
}

function resolveColor(color, palette, index) {
  if (CHART_COLORS.includes(color)) return color;
  // Deprecated in 3.6.0: a standard color name (KNOWN_COLORS) as a chart color.
  // It keeps painting with the fixed standard color, ignoring the theme.
  // Remove this branch in the next major version (4.0.0).
  if (KNOWN_COLORS.includes(color)) return color;
  return palette[index % palette.length];
}

/**
 * Canonicalize bar/line config into `[{ name, color, data: number[] }]`.
 * A series without a name falls back to `cfg.seriesLabel` with `{index}`
 * substituted, so the generated name can be translated.
 */
export function normalizeSeries(cfg, palette) {
  let series = Array.isArray(cfg.series) ? cfg.series : [];
  if (!series.length && Array.isArray(cfg.data)) series = [{ data: cfg.data }];
  const template = typeof cfg.seriesLabel === 'string' ? cfg.seriesLabel : 'Series {index}';
  return series
    .filter((s) => s && Array.isArray(s.data))
    .map((s, i) => ({
      name: s.name != null ? String(s.name) : template.replace('{index}', String(i + 1)),
      color: resolveColor(s.color, palette, i),
      data: s.data.map((v) => (typeof v === 'number' && !Number.isNaN(v) ? v : 0)),
    }));
}

/** Canonicalize pie config into `[{ label, value, color }]` (positive values only). */
export function normalizeSlices(cfg, palette) {
  let raw;
  if (Array.isArray(cfg.slices)) {
    raw = cfg.slices.map((s, i) => ({
      label: s && s.label != null ? String(s.label) : String(i + 1),
      value: s && typeof s.value === 'number' && !Number.isNaN(s.value) ? s.value : 0,
      color: resolveColor(s && s.color, palette, i),
    }));
  } else {
    const labels = Array.isArray(cfg.labels) ? cfg.labels : [];
    const series = Array.isArray(cfg.series) ? cfg.series : [];
    const data = series[0] && Array.isArray(series[0].data) ? series[0].data : Array.isArray(cfg.data) ? cfg.data : [];
    raw = data.map((v, i) => ({
      label: labels[i] != null ? String(labels[i]) : String(i + 1),
      value: typeof v === 'number' && !Number.isNaN(v) ? v : 0,
      color: palette[i % palette.length],
    }));
  }
  return raw.filter((s) => s.value > 0);
}

// "Nice number" axis scaling (Heckbert). Produces human-friendly tick values.
export function niceNum(range, round) {
  const exp = Math.floor(Math.log10(range));
  const f = range / Math.pow(10, exp);
  let nf;
  if (round) nf = f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10;
  else nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
  return nf * Math.pow(10, exp);
}

export function niceScale(min, max, maxTicks = 5) {
  if (min === max) max = min + 1;
  const range = niceNum(max - min || 1, false);
  const step = niceNum(range / Math.max(maxTicks - 1, 1), true);
  const niceMin = Math.floor(min / step) * step;
  const niceMax = Math.ceil(max / step) * step;
  const ticks = [];
  for (let v = niceMin; v <= niceMax + step * 0.5; v += step) ticks.push(Number(v.toFixed(10)));
  return { min: niceMin, max: niceMax, step, ticks };
}

/** Position of a value within the scale, as a percentage (0 = min, 100 = max). */
export function valueToPct(v, scale) {
  if (scale.max === scale.min) return 0;
  return ((v - scale.min) / (scale.max - scale.min)) * 100;
}

/**
 * A tooltip controller. Builds one absolute element *inside* the chart root
 * (no document.body append) and anchors it to a hovered element via floating-ui.
 * `show` takes a DOM node as content; we never assign HTML strings.
 */
export function createTooltip(root) {
  const tip = make(
    'div',
    ['absolute', 'top-0', 'left-0', 'z-50', 'hidden', 'pointer-events-none', 'w-max', 'max-w-xs', 'rounded-md', 'border', 'border-border', 'bg-popover', 'text-popover-foreground', 'shadow-md', 'px-2', 'py-1', 'text-xs'],
    { slot: 'chart-tooltip', attrs: { 'aria-hidden': 'true' } }
  );
  root.appendChild(tip);
  // When pinned (after a click/tap) the tooltip stays open and ignores hover-out
  // until it is explicitly released, so it works on touch.
  let pinned = false;
  return {
    el: tip,
    get pinned() {
      return pinned;
    },
    show(reference, node) {
      tip.replaceChildren(node);
      tip.classList.remove('hidden');
      computePosition(reference, tip, {
        placement: 'top',
        strategy: 'absolute',
        middleware: [offset(8), flip(), shift({ padding: 4 })],
      }).then(({ x, y }) => {
        Object.assign(tip.style, { left: `${x}px`, top: `${y}px` });
      });
    },
    pin() {
      pinned = true;
    },
    hide() {
      if (pinned) return;
      tip.classList.add('hidden');
    },
    release() {
      pinned = false;
      tip.classList.add('hidden');
    },
    remove() {
      tip.remove();
    },
  };
}

export function dispatchChartEvent(root, name, detail) {
  root.dispatchEvent(new CustomEvent(name, { detail, bubbles: true }));
}

/** Build tooltip content (a fragment of elements) for a data point. */
export function tooltipContent(payload, format) {
  const frag = document.createDocumentFragment();
  if (payload.showSeries && payload.seriesName) {
    frag.appendChild(make('span', ['text-muted-foreground'], { text: `${payload.seriesName} · ` }));
  }
  frag.appendChild(make('span', ['font-medium'], { text: payload.label }));
  frag.appendChild(document.createTextNode(`: ${format(payload.value)}`));
  return frag;
}

// A floating-ui virtual reference at the cursor, so the tooltip follows the pointer.
function cursorReference(event, contextElement) {
  const { clientX: x, clientY: y } = event;
  return {
    getBoundingClientRect: () => ({ width: 0, height: 0, x, y, top: y, bottom: y, left: x, right: x }),
    contextElement,
  };
}

/**
 * Wire pointer/click handlers on a data element (bar/point/slice).
 * With `followCursor` the tooltip tracks the pointer instead of anchoring
 * to the element (used by the pie family, whose wedges are too large an
 * anchor). Returns listener records so the caller can detach them on
 * re-render.
 */
export function attachHover(target, payload, { tooltip, root, format, enabled, followCursor }) {
  const records = [];
  const add = (type, fn) => {
    target.addEventListener(type, fn);
    records.push({ target, type, fn });
  };
  const reference = (event) => (followCursor ? cursorReference(event, target) : target);
  add('pointerenter', (event) => {
    if (enabled && !tooltip.pinned) tooltip.show(reference(event), tooltipContent(payload, format));
    dispatchChartEvent(root, 'chart-hover', payload);
  });
  add('pointermove', (event) => {
    if (enabled && !tooltip.pinned) tooltip.show(reference(event), tooltipContent(payload, format));
  });
  add('pointerleave', () => {
    if (enabled) tooltip.hide();
    dispatchChartEvent(root, 'chart-leave', payload);
  });
  // Keep the press from bubbling to the document-level dismiss handler.
  add('pointerdown', (event) => event.stopPropagation());
  add('click', (event) => {
    if (enabled) {
      tooltip.show(reference(event), tooltipContent(payload, format));
      tooltip.pin();
    }
    dispatchChartEvent(root, 'chart-click', payload);
  });
  return records;
}

// The message shown in place of a chart with nothing to draw, from `cfg.emptyLabel`.
export function noData(cfg) {
  const text = typeof cfg.emptyLabel === 'string' ? cfg.emptyLabel : 'No data';
  return make('div', ['flex', 'flex-1', 'items-center', 'justify-center', 'text-sm', 'text-muted-foreground'], { text, slot: 'chart-empty' });
}

/**
 * A visually-hidden data table that conveys the chart's data to assistive tech.
 * `caption` is left out when empty, `headers` is the column labels and `rows` is
 * an array of string cell arrays whose first cell is the row header.
 */
export function buildDataTable(caption, headers, rows) {
  const table = make('table', ['sr-only', 'inline-block'], { slot: 'chart-table' });
  if (caption) table.appendChild(make('caption', [], { text: caption }));

  const thead = make('thead');
  const headRow = make('tr');
  headers.forEach((h) => headRow.appendChild(make('th', [], { text: h, attrs: { scope: 'col' } })));
  thead.appendChild(headRow);
  table.appendChild(thead);

  const tbody = make('tbody');
  rows.forEach((cells) => {
    const tr = make('tr');
    cells.forEach((cell, i) => tr.appendChild(i === 0 ? make('th', [], { text: cell, attrs: { scope: 'row' } }) : make('td', [], { text: cell })));
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  return table;
}
