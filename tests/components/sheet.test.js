import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import sheetPlugin from '../../src/components/sheet.js';
import { createMockAlpine, mountDirective } from '../test-utils.js';

const flush = () => new Promise((r) => setTimeout(r, 0));

describe('h-sheet-overlay', () => {
  it('initializes _h_sheet_overlay state', () => {
    const el = document.createElement('div');
    mountDirective(sheetPlugin, 'h-sheet-overlay', el, {
      expression: 'false',
    });
    expect(el._h_sheet_overlay).toBeDefined();
    expect(el._h_sheet_overlay.state).toBeDefined();
  });

  it('applies base classes', () => {
    const el = document.createElement('div');
    mountDirective(sheetPlugin, 'h-sheet-overlay', el, {
      expression: 'false',
    });
    expect(el.classList.contains('hidden')).toBe(true);
    expect(el.classList.contains('fixed')).toBe(true);
    expect(el.classList.contains('inset-0')).toBe(true);
    expect(el.classList.contains('z-50')).toBe(true);
    expect(el.classList.contains('bg-black/50')).toBe(true);
  });

  it('sets tabindex and data-slot attributes', () => {
    const el = document.createElement('div');
    mountDirective(sheetPlugin, 'h-sheet-overlay', el, {
      expression: 'false',
    });
    expect(el.getAttribute('tabindex')).toBe('-1');
    expect(el.getAttribute('data-slot')).toBe('sheet-overlay');
  });

  it('calls cleanup', () => {
    const el = document.createElement('div');
    const { ctx } = mountDirective(sheetPlugin, 'h-sheet-overlay', el, {
      expression: 'false',
    });
    expect(ctx.cleanup).toHaveBeenCalled();
  });
});

describe('h-sheet-overlay closing on a click', () => {
  let el;
  let panel;
  let ctx;

  const click = (target) => target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  const press = (target) => target.dispatchEvent(new Event('pointerdown', { bubbles: true }));

  beforeEach(() => {
    el = document.createElement('div');
    panel = document.createElement('div');
    el.appendChild(panel);
    document.body.appendChild(el);
    ({ ctx } = mountDirective(sheetPlugin, 'h-sheet-overlay', el, { expression: 'open' }));
  });

  afterEach(() => {
    ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    document.body.innerHTML = '';
  });

  it('closes on a click on the overlay', () => {
    press(el);
    click(el);
    expect(ctx.evaluate).toHaveBeenCalledWith('open = false');
  });

  it('closes on a click that no press came before, as a script sends', () => {
    click(el);
    expect(ctx.evaluate).toHaveBeenCalledWith('open = false');
  });

  it('stays open on a click inside the sheet', () => {
    press(panel);
    click(panel);
    expect(ctx.evaluate).not.toHaveBeenCalledWith('open = false');
  });

  // A press inside the sheet that is released over the overlay, as when a text
  // selection is dragged past the sheet's edge, is a click on the overlay to
  // the browser.
  it('stays open when the press started inside the sheet', () => {
    press(panel);
    click(el);
    expect(ctx.evaluate).not.toHaveBeenCalledWith('open = false');
  });

  it('closes on a click on the overlay after such a press', () => {
    press(panel);
    click(el);
    press(el);
    click(el);
    expect(ctx.evaluate).toHaveBeenCalledWith('open = false');
  });

  // The press is forgotten once its click has passed, so it cannot hold back a
  // later click that comes without one.
  it('closes on a scripted click after such a press', () => {
    press(panel);
    click(el);
    click(el);
    expect(ctx.evaluate).toHaveBeenCalledWith('open = false');
  });

  it('removes its listeners on cleanup', () => {
    const remove = vi.spyOn(el, 'removeEventListener');
    ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    expect(remove).toHaveBeenCalledWith('pointerdown', expect.any(Function));
    press(el);
    click(el);
    expect(ctx.evaluate).not.toHaveBeenCalledWith('open = false');
  });
});

describe('h-sheet', () => {
  function createSheetSetup(side = 'bottom') {
    const container = document.createElement('div');
    const overlay = document.createElement('div');
    overlay._h_sheet_overlay = {
      state: { open: false },
      register: vi.fn(),
      unregister: vi.fn(),
    };
    const sheet = document.createElement('div');
    if (side) sheet.setAttribute('data-align', side);
    overlay.appendChild(sheet);
    container.appendChild(overlay);
    document.body.appendChild(container);
    return { container, overlay, sheet };
  }

  it('applies base classes', () => {
    const { sheet } = createSheetSetup();
    mountDirective(sheetPlugin, 'h-sheet', sheet, { original: 'x-h-sheet' });
    expect(sheet.classList.contains('hidden')).toBe(true);
    expect(sheet.classList.contains('bg-background')).toBe(true);
    expect(sheet.classList.contains('[--fade-color:var(--background)]')).toBe(true);
    expect(sheet.classList.contains('fixed')).toBe(true);
    expect(sheet.classList.contains('shadow-lg')).toBe(true);
  });

  it('sets data-slot attribute', () => {
    const { sheet } = createSheetSetup();
    mountDirective(sheetPlugin, 'h-sheet', sheet, { original: 'x-h-sheet' });
    expect(sheet.getAttribute('data-slot')).toBe('sheet');
  });

  it('sets role="dialog"', () => {
    const { sheet } = createSheetSetup();
    mountDirective(sheetPlugin, 'h-sheet', sheet, { original: 'x-h-sheet' });
    expect(sheet.getAttribute('role')).toBe('dialog');
  });

  it('keeps a role the user set', () => {
    const { sheet } = createSheetSetup();
    sheet.setAttribute('role', 'alertdialog');
    mountDirective(sheetPlugin, 'h-sheet', sheet, { original: 'x-h-sheet' });
    expect(sheet.getAttribute('role')).toBe('alertdialog');
  });

  it('sets aria-modal="true"', () => {
    const { sheet } = createSheetSetup();
    mountDirective(sheetPlugin, 'h-sheet', sheet, { original: 'x-h-sheet' });
    expect(sheet.getAttribute('aria-modal')).toBe('true');
  });

  it('sets tabindex="-1"', () => {
    const { sheet } = createSheetSetup();
    mountDirective(sheetPlugin, 'h-sheet', sheet, { original: 'x-h-sheet' });
    expect(sheet.getAttribute('tabindex')).toBe('-1');
  });

  it('hides its own focus outline', () => {
    const { sheet } = createSheetSetup();
    mountDirective(sheetPlugin, 'h-sheet', sheet, { original: 'x-h-sheet' });
    expect(sheet.classList.contains('outline-none')).toBe(true);
  });

  it('applies bottom side classes by default', () => {
    const { sheet } = createSheetSetup('bottom');
    mountDirective(sheetPlugin, 'h-sheet', sheet, { original: 'x-h-sheet' });
    expect(sheet.classList.contains('inset-x-0')).toBe(true);
    expect(sheet.classList.contains('bottom-0')).toBe(true);
  });

  it('applies right side classes', () => {
    const { sheet } = createSheetSetup('right');
    mountDirective(sheetPlugin, 'h-sheet', sheet, { original: 'x-h-sheet' });
    expect(sheet.classList.contains('inset-y-0')).toBe(true);
    expect(sheet.classList.contains('right-0')).toBe(true);
    expect(sheet.classList.contains('sm:max-w-sm')).toBe(true);
  });

  it('applies left side classes', () => {
    const { sheet } = createSheetSetup('left');
    mountDirective(sheetPlugin, 'h-sheet', sheet, { original: 'x-h-sheet' });
    expect(sheet.classList.contains('inset-y-0')).toBe(true);
    expect(sheet.classList.contains('left-0')).toBe(true);
    expect(sheet.classList.contains('sm:max-w-sm')).toBe(true);
  });

  it('leaves the width limit of a side sheet to a max-w- class the user set, also after a side change', async () => {
    const { sheet } = createSheetSetup('left');
    sheet.classList.add('max-w-lg');
    mountDirective(sheetPlugin, 'h-sheet', sheet, { original: 'x-h-sheet' });
    expect(sheet.classList.contains('left-0')).toBe(true);
    expect(sheet.classList.contains('sm:max-w-sm')).toBe(false);
    sheet.setAttribute('data-align', 'right');
    await flush();
    expect(sheet.classList.contains('right-0')).toBe(true);
    expect(sheet.classList.contains('sm:max-w-sm')).toBe(false);
    expect(sheet.classList.contains('max-w-lg')).toBe(true);
  });

  // A breakpoint class applies from its breakpoint up only, so the default
  // limit still has to hold below it.
  it('keeps the default width limit beside a max-w- class with a breakpoint', () => {
    const { sheet } = createSheetSetup('right');
    sheet.classList.add('md:max-w-lg');
    mountDirective(sheetPlugin, 'h-sheet', sheet, { original: 'x-h-sheet' });
    expect(sheet.classList.contains('sm:max-w-sm')).toBe(true);
  });

  it('applies top side classes', () => {
    const { sheet } = createSheetSetup('top');
    mountDirective(sheetPlugin, 'h-sheet', sheet, { original: 'x-h-sheet' });
    expect(sheet.classList.contains('inset-x-0')).toBe(true);
    expect(sheet.classList.contains('top-0')).toBe(true);
  });

  // A closed sheet waits off screen on its side, so a side changed while it is
  // closed has to move it, or the next open slides it along the old side.
  it('moves a closed sheet off screen on its new side when data-align changes', async () => {
    const { sheet } = createSheetSetup('left');
    mountDirective(sheetPlugin, 'h-sheet', sheet, { original: 'x-h-sheet' });
    expect(sheet.classList.contains('-translate-x-full')).toBe(true);
    sheet.setAttribute('data-align', 'right');
    await flush();
    expect(sheet.classList.contains('right-0')).toBe(true);
    expect(sheet.classList.contains('left-0')).toBe(false);
    expect(sheet.classList.contains('translate-x-full')).toBe(true);
    expect(sheet.classList.contains('-translate-x-full')).toBe(false);
  });

  it('throws if not placed inside sheet overlay', () => {
    const el = document.createElement('div');
    expect(() => mountDirective(sheetPlugin, 'h-sheet', el, { original: 'x-h-sheet' })).toThrow();
  });

  it('calls cleanup', () => {
    const { sheet } = createSheetSetup();
    const { ctx } = mountDirective(sheetPlugin, 'h-sheet', sheet, { original: 'x-h-sheet' });
    expect(ctx.cleanup).toHaveBeenCalled();
  });

  it('registers with its overlay and unregisters on cleanup', () => {
    const { overlay, sheet } = createSheetSetup();
    const { ctx } = mountDirective(sheetPlugin, 'h-sheet', sheet, { original: 'x-h-sheet' });
    expect(overlay._h_sheet_overlay.register).toHaveBeenCalledWith('sheet', sheet);
    ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    expect(overlay._h_sheet_overlay.unregister).toHaveBeenCalledWith('sheet', sheet);
  });
});

describe('sheet open and close', () => {
  let mounted;

  beforeEach(() => {
    mounted = null;
  });

  afterEach(() => {
    // An open overlay holds the page scroll, which every overlay shares, so it
    // has to be torn down rather than just dropped, or it keeps holding into
    // the next test.
    mounted?.ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    document.body.innerHTML = '';
    vi.useRealTimers();
    vi.restoreAllMocks();
    expect(document.documentElement.style.overflow).toBe('');
  });

  function mountOverlay() {
    const el = document.createElement('div');
    document.body.appendChild(el);
    mounted = mountDirective(sheetPlugin, 'h-sheet-overlay', el, { expression: 'false' });
    return el;
  }

  function mountPanel() {
    const overlay = document.createElement('div');
    overlay._h_sheet_overlay = { state: createMockAlpine().reactive({ open: false }), register: vi.fn(), unregister: vi.fn() };
    const sheet = document.createElement('div');
    sheet.setAttribute('data-align', 'right');
    overlay.appendChild(sheet);
    document.body.appendChild(overlay);
    mountDirective(sheetPlugin, 'h-sheet', sheet, { original: 'x-h-sheet' });
    return { overlay, sheet };
  }

  it('overlay stops intercepting pointer events the moment the close starts', () => {
    const el = mountOverlay();
    el._h_sheet_overlay.state.open = true;
    expect(el.classList.contains('hidden')).toBe(false);
    expect(el.classList.contains('pointer-events-none')).toBe(false);
    el._h_sheet_overlay.state.open = false;
    expect(el.classList.contains('pointer-events-none')).toBe(true);
    expect(el.classList.contains('hidden')).toBe(false);
    el.dispatchEvent(new Event('transitionend'));
    expect(el.classList.contains('hidden')).toBe(true);
  });

  it('overlay hides via the fallback timer and stays visible when reopened mid-fade', () => {
    vi.useFakeTimers();
    const el = mountOverlay();
    el._h_sheet_overlay.state.open = true;
    el._h_sheet_overlay.state.open = false;
    el._h_sheet_overlay.state.open = true;
    el.dispatchEvent(new Event('transitionend'));
    vi.advanceTimersByTime(300);
    expect(el.classList.contains('hidden')).toBe(false);
    el._h_sheet_overlay.state.open = false;
    vi.advanceTimersByTime(250);
    expect(el.classList.contains('hidden')).toBe(true);
  });

  it('overlay holds the page scroll while open and releases it once hidden', () => {
    const el = mountOverlay();
    el._h_sheet_overlay.state.open = true;
    expect(document.documentElement.style.overflow).toBe('hidden');
    el._h_sheet_overlay.state.open = false;
    // Still held through the fade, so the page does not reflow under it.
    expect(document.documentElement.style.overflow).toBe('hidden');
    el.dispatchEvent(new Event('transitionend'));
    expect(document.documentElement.style.overflow).toBe('');
  });

  // With no fade to wait for, the overlay hides and lets the page scroll at once.
  it('overlay hides and releases the page scroll at once under reduced motion', () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true });
    const el = mountOverlay();
    el._h_sheet_overlay.state.open = true;
    expect(el.classList.contains('hidden')).toBe(false);
    expect(document.documentElement.style.overflow).toBe('hidden');
    el._h_sheet_overlay.state.open = false;
    expect(el.classList.contains('hidden')).toBe(true);
    expect(document.documentElement.style.overflow).toBe('');
  });

  it('overlay releases the page scroll on cleanup while open', () => {
    const el = mountOverlay();
    el._h_sheet_overlay.state.open = true;
    mounted.ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    expect(document.documentElement.style.overflow).toBe('');
  });

  it('panel stops intercepting pointer events the moment the slide out starts', () => {
    const { overlay, sheet } = mountPanel();
    overlay._h_sheet_overlay.state.open = true;
    expect(sheet.classList.contains('hidden')).toBe(false);
    expect(sheet.classList.contains('pointer-events-none')).toBe(false);
    overlay._h_sheet_overlay.state.open = false;
    expect(sheet.classList.contains('pointer-events-none')).toBe(true);
    expect(sheet.classList.contains('hidden')).toBe(false);
    sheet.dispatchEvent(new Event('transitionend'));
    expect(sheet.classList.contains('hidden')).toBe(true);
  });

  it('panel keeps no translate while open after a side change and slides out toward the new side', async () => {
    const { overlay, sheet } = mountPanel();
    overlay._h_sheet_overlay.state.open = true;
    expect(sheet.classList.contains('translate-x-full')).toBe(false);
    sheet.setAttribute('data-align', 'left');
    await flush();
    expect(sheet.classList.contains('left-0')).toBe(true);
    expect(sheet.classList.contains('-translate-x-full')).toBe(false);
    expect(sheet.classList.contains('translate-x-full')).toBe(false);
    overlay._h_sheet_overlay.state.open = false;
    expect(sheet.classList.contains('-translate-x-full')).toBe(true);
  });

  it('panel hides via the fallback timer and ignores a late transitionend when reopened', () => {
    vi.useFakeTimers();
    const { overlay, sheet } = mountPanel();
    overlay._h_sheet_overlay.state.open = true;
    overlay._h_sheet_overlay.state.open = false;
    overlay._h_sheet_overlay.state.open = true;
    sheet.dispatchEvent(new Event('transitionend'));
    vi.advanceTimersByTime(300);
    expect(sheet.classList.contains('hidden')).toBe(false);
    overlay._h_sheet_overlay.state.open = false;
    vi.advanceTimersByTime(250);
    expect(sheet.classList.contains('hidden')).toBe(true);
  });
});

describe('h-sheet-overlay focus containment', () => {
  let opener;
  let el;
  let panel;
  let first;
  let last;
  let mounted;

  const tab = (shiftKey = false) => {
    const event = new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true });
    (document.activeElement ?? el).dispatchEvent(event);
    return event;
  };

  beforeEach(() => {
    mounted = null;
    opener = document.createElement('button');
    document.body.appendChild(opener);
    el = document.createElement('div');
    document.body.appendChild(el);
    // The panel as h-sheet leaves it, since only the overlay directive runs here.
    panel = document.createElement('div');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('tabindex', '-1');
    el.appendChild(panel);
    first = document.createElement('input');
    last = document.createElement('button');
    panel.append(first, last);
  });

  afterEach(() => {
    // The trap listens on the document, so an open sheet has to be torn down
    // rather than just dropped, or it keeps trapping into the next test.
    mounted?.ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    document.body.innerHTML = '';
    vi.restoreAllMocks();
    // The scroll hold is shared by every overlay, so a test that left it held
    // would hold the document into the next one.
    expect(document.documentElement.style.overflow).toBe('');
  });

  // Focus moves in from a microtask, once the panel's own effect has shown it.
  // The panel and a sidebar register as h-sheet and h-sidebar do in a page.
  async function open(sidebar) {
    mounted = mountDirective(sheetPlugin, 'h-sheet-overlay', el, { expression: 'false' });
    el._h_sheet_overlay.register('sheet', panel);
    if (sidebar) el._h_sheet_overlay.register('sidebar', sidebar);
    opener.focus();
    el._h_sheet_overlay.state.open = true;
    await flush();
    return mounted;
  }

  const sidebarWith = (...items) => {
    const sidebar = document.createElement('div');
    sidebar.setAttribute('data-slot', 'sidebar');
    sidebar.append(...items);
    return sidebar;
  };

  const navItem = (tag = 'button', current = false) => {
    const item = document.createElement(tag);
    if (tag === 'a') item.setAttribute('href', '#');
    if (current) item.setAttribute('aria-current', 'page');
    return item;
  };

  it('moves focus to the first field once the panel has shown', async () => {
    await open();
    expect(document.activeElement).toBe(first);
  });

  it('moves focus in under reduced motion too', async () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true });
    await open();
    expect(document.activeElement).toBe(first);
  });

  it('wraps forward from the last focusable element to the first', async () => {
    await open();
    last.focus();
    expect(tab().defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(first);
  });

  it('wraps backward from the first focusable element to the last', async () => {
    await open();
    first.focus();
    expect(tab(true).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(last);
  });

  it('pulls focus in when it is somewhere outside the sheet', async () => {
    await open();
    opener.focus();
    expect(tab().defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(first);
  });

  it('takes focus on the sheet itself when it has nothing focusable inside', async () => {
    panel.replaceChildren();
    await open();
    expect(document.activeElement).toBe(panel);
    expect(tab().defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(panel);
  });

  // The overlay focuses a control of its own on open, so the opener has to be
  // recorded before that happens, or the sheet would hand focus back to itself.
  it('returns focus to the opener rather than the control it focused', async () => {
    await open();
    expect(document.activeElement).toBe(first);
    el._h_sheet_overlay.state.open = false;
    expect(document.activeElement).toBe(opener);
  });

  it('leaves focus alone when the opener is gone by the time it closes', async () => {
    await open();
    last.focus();
    opener.remove();
    el._h_sheet_overlay.state.open = false;
    expect(document.activeElement).toBe(last);
  });

  // A close that lands before the deferred focus move must not pull focus into
  // a sheet that is already on its way out.
  it('leaves focus on the opener when the sheet closes again before the panel showed', async () => {
    mounted = mountDirective(sheetPlugin, 'h-sheet-overlay', el, { expression: 'false' });
    opener.focus();
    el._h_sheet_overlay.state.open = true;
    el._h_sheet_overlay.state.open = false;
    await flush();
    expect(document.activeElement).toBe(opener);
  });

  it('stops containing focus once it is closed', async () => {
    await open();
    el._h_sheet_overlay.state.open = false;
    last.focus();
    expect(tab().defaultPrevented).toBe(false);
  });

  it('removes the listener on cleanup', async () => {
    const { ctx } = await open();
    ctx.cleanup.mock.calls.at(-1)[0]();
    last.focus();
    expect(tab().defaultPrevented).toBe(false);
  });

  // A sheet often holds a sidebar and nothing else, as a navigation drawer, and
  // its items are what the user came for.
  it("starts on the sidebar's current item", async () => {
    const home = navItem();
    const docs = navItem('button', true);
    const sidebar = sidebarWith(home, docs);
    panel.replaceChildren(sidebar);
    await open(sidebar);
    expect(document.activeElement).toBe(docs);
  });

  it("starts on the sidebar's first item when none is current, link or button alike", async () => {
    const link = navItem('a');
    const button = navItem();
    const sidebar = sidebarWith(link, button);
    panel.replaceChildren(sidebar);
    await open(sidebar);
    expect(document.activeElement).toBe(link);
  });

  it('passes over a control placed before the sidebar', async () => {
    const close = document.createElement('button');
    const home = navItem();
    const sidebar = sidebarWith(home);
    panel.replaceChildren(close, sidebar);
    await open(sidebar);
    expect(document.activeElement).toBe(home);
  });

  it('starts on a control marked autofocus rather than on the sidebar', async () => {
    const home = navItem('button', true);
    const sidebar = sidebarWith(home);
    const search = document.createElement('input');
    search.setAttribute('autofocus', '');
    panel.replaceChildren(sidebar, search);
    await open(sidebar);
    expect(document.activeElement).toBe(search);
  });

  // An expression such as `items.length` stays truthy while its value changes.
  // Taken as a new opening, each change would send focus back to the first
  // field and record a control inside the sheet as the one to return to.
  it('neither moves focus nor forgets its opener while a truthy value changes', async () => {
    const value = createMockAlpine().reactive({ current: 0 });
    mounted = mountDirective(sheetPlugin, 'h-sheet-overlay', el, { expression: 'items.length' }, { evaluateLater: () => (callback) => callback(value.current) });
    el._h_sheet_overlay.register('sheet', panel);
    opener.focus();
    value.current = 1;
    await flush();
    expect(document.activeElement).toBe(first);
    last.focus();
    value.current = 2;
    await flush();
    expect(document.activeElement).toBe(last);
    value.current = 0;
    expect(document.activeElement).toBe(opener);
  });

  it('falls back to the general order when the sidebar holds nothing focusable', async () => {
    const sidebar = sidebarWith(document.createElement('p'));
    panel.replaceChildren(sidebar, first, last);
    await open(sidebar);
    expect(document.activeElement).toBe(first);
  });

  it('forgets a sidebar that unregistered', async () => {
    const close = document.createElement('button');
    const home = navItem();
    const sidebar = sidebarWith(home);
    panel.replaceChildren(close, sidebar);
    mounted = mountDirective(sheetPlugin, 'h-sheet-overlay', el, { expression: 'false' });
    el._h_sheet_overlay.register('sheet', panel);
    el._h_sheet_overlay.register('sidebar', sidebar);
    el._h_sheet_overlay.unregister('sidebar', sidebar);
    el._h_sheet_overlay.state.open = true;
    await flush();
    expect(document.activeElement).toBe(close);
  });

  // An x-if swap can mount the new panel before it removes the old one.
  it('keeps a panel that registered before the one it replaces unregistered', async () => {
    const next = document.createElement('div');
    next.setAttribute('tabindex', '-1');
    panel.replaceChildren();
    el.appendChild(next);
    mounted = mountDirective(sheetPlugin, 'h-sheet-overlay', el, { expression: 'false' });
    el._h_sheet_overlay.register('sheet', panel);
    el._h_sheet_overlay.register('sheet', next);
    el._h_sheet_overlay.unregister('sheet', panel);
    panel.remove();
    el._h_sheet_overlay.state.open = true;
    await flush();
    expect(document.activeElement).toBe(next);
  });
});
