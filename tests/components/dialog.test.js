import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import dialogPlugin from '../../src/components/dialog.js';
import { mountDirective } from '../test-utils.js';

// happy-dom does not implement window.matchMedia
vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false, addListener: vi.fn(), removeListener: vi.fn() }));

describe('h-dialog-overlay', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('div');
    document.body.appendChild(el);
  });

  it('registers all dialog directives', () => {
    const { alpine } = mountDirective(dialogPlugin, 'h-dialog-overlay', el);
    expect(alpine._directives['h-dialog-overlay']).toBeDefined();
    expect(alpine._directives['h-dialog']).toBeDefined();
    expect(alpine._directives['h-dialog-header']).toBeDefined();
    expect(alpine._directives['h-dialog-title']).toBeDefined();
    expect(alpine._directives['h-dialog-close']).toBeDefined();
    expect(alpine._directives['h-dialog-description']).toBeDefined();
    expect(alpine._directives['h-dialog-content']).toBeDefined();
    expect(alpine._directives['h-dialog-footer']).toBeDefined();
  });

  it('adds base classes', () => {
    mountDirective(dialogPlugin, 'h-dialog-overlay', el);
    expect(el.classList.contains('hidden')).toBe(true);
    expect(el.classList.contains('fixed')).toBe(true);
    expect(el.classList.contains('inset-0')).toBe(true);
    expect(el.classList.contains('z-50')).toBe(true);
    expect(el.classList.contains('opacity-0')).toBe(true);
  });

  it('sets tabindex="-1"', () => {
    mountDirective(dialogPlugin, 'h-dialog-overlay', el);
    expect(el.getAttribute('tabindex')).toBe('-1');
  });

  it('sets data-slot="dialog-overlay"', () => {
    mountDirective(dialogPlugin, 'h-dialog-overlay', el);
    expect(el.getAttribute('data-slot')).toBe('dialog-overlay');
  });

  it('calls cleanup', () => {
    const { ctx } = mountDirective(dialogPlugin, 'h-dialog-overlay', el);
    expect(ctx.cleanup).toHaveBeenCalled();
  });
});

describe('h-dialog-overlay open and close', () => {
  let el;
  let mounted;

  beforeEach(() => {
    mounted = null;
    el = document.createElement('div');
    document.body.appendChild(el);
  });

  afterEach(() => {
    // An open overlay holds a document-level keydown listener, so it has to be
    // torn down rather than just dropped, or it keeps trapping into the next test.
    mounted?.ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    document.body.innerHTML = '';
    vi.useRealTimers();
    // The scroll hold is shared by every overlay, so a test that left it held
    // would hold the document into the next one.
    expect(document.documentElement.style.overflow).toBe('');
  });

  // MutationObserver callbacks need a task turn to be delivered.
  const flush = () => new Promise((r) => setTimeout(r, 0));

  it('opens by removing hidden and hides again through transitionend', async () => {
    mounted = mountDirective(dialogPlugin, 'h-dialog-overlay', el);
    el.setAttribute('data-open', 'true');
    await flush();
    expect(el.classList.contains('hidden')).toBe(false);
    expect(el.classList.contains('opacity-0')).toBe(false);
    el.setAttribute('data-open', 'false');
    await flush();
    expect(el.classList.contains('opacity-0')).toBe(true);
    expect(el.classList.contains('hidden')).toBe(false);
    el.dispatchEvent(new Event('transitionend'));
    expect(el.classList.contains('hidden')).toBe(true);
  });

  it('stops intercepting pointer events the moment the close starts', async () => {
    mounted = mountDirective(dialogPlugin, 'h-dialog-overlay', el);
    el.setAttribute('data-open', 'true');
    await flush();
    expect(el.classList.contains('pointer-events-none')).toBe(false);
    el.setAttribute('data-open', 'false');
    await flush();
    // Immediately, not only once the fade has finished.
    expect(el.classList.contains('pointer-events-none')).toBe(true);
    el.setAttribute('data-open', 'true');
    await flush();
    expect(el.classList.contains('pointer-events-none')).toBe(false);
  });

  it('hides via the fallback timer when transitionend never fires', async () => {
    vi.useFakeTimers();
    mounted = mountDirective(dialogPlugin, 'h-dialog-overlay', el);
    el.setAttribute('data-open', 'true');
    await vi.advanceTimersByTimeAsync(0);
    el.setAttribute('data-open', 'false');
    await vi.advanceTimersByTimeAsync(0);
    expect(el.classList.contains('hidden')).toBe(false);
    await vi.advanceTimersByTimeAsync(250);
    expect(el.classList.contains('hidden')).toBe(true);
  });

  it('reopening cancels the pending fallback timer', async () => {
    vi.useFakeTimers();
    mounted = mountDirective(dialogPlugin, 'h-dialog-overlay', el);
    el.setAttribute('data-open', 'true');
    await vi.advanceTimersByTimeAsync(0);
    el.setAttribute('data-open', 'false');
    await vi.advanceTimersByTimeAsync(0);
    el.setAttribute('data-open', 'true');
    await vi.advanceTimersByTimeAsync(300);
    expect(el.classList.contains('hidden')).toBe(false);
  });

  // A transitionend from the abandoned close arriving between the reopen and
  // Alpine's nextTick (a real task boundary in Alpine) used to pass the old
  // opacity-0 class guard and wedge the open overlay hidden.
  it('ignores a late transitionend from an abandoned close after reopening', async () => {
    mounted = mountDirective(dialogPlugin, 'h-dialog-overlay', el);
    const { alpine } = mounted;
    el.setAttribute('data-open', 'true');
    await flush();
    el.setAttribute('data-open', 'false');
    await flush();
    // Defer nextTick like real Alpine, so opacity-0 is still present when the
    // late event lands.
    const pending = [];
    alpine.nextTick = (fn) => pending.push(fn);
    el.setAttribute('data-open', 'true');
    await flush();
    expect(el.classList.contains('opacity-0')).toBe(true);
    el.dispatchEvent(new Event('transitionend'));
    expect(el.classList.contains('hidden')).toBe(false);
    pending.forEach((fn) => fn());
    expect(el.classList.contains('opacity-0')).toBe(false);
    expect(el.classList.contains('hidden')).toBe(false);
  });

  it('does not hide when the opening fade finishes', async () => {
    mounted = mountDirective(dialogPlugin, 'h-dialog-overlay', el);
    el.setAttribute('data-open', 'true');
    await flush();
    el.dispatchEvent(new Event('transitionend'));
    expect(el.classList.contains('hidden')).toBe(false);
    expect(document.documentElement.style.overflow).toBe('hidden');
  });

  it('holds the page scroll while open and releases it once hidden', async () => {
    mounted = mountDirective(dialogPlugin, 'h-dialog-overlay', el);
    el.setAttribute('data-open', 'true');
    await flush();
    expect(document.documentElement.style.overflow).toBe('hidden');
    el.setAttribute('data-open', 'false');
    await flush();
    // Still held through the fade, so the page does not reflow under it.
    expect(document.documentElement.style.overflow).toBe('hidden');
    el.dispatchEvent(new Event('transitionend'));
    expect(document.documentElement.style.overflow).toBe('');
  });

  it('keeps holding the page scroll when reopened mid-fade', async () => {
    mounted = mountDirective(dialogPlugin, 'h-dialog-overlay', el);
    el.setAttribute('data-open', 'true');
    await flush();
    el.setAttribute('data-open', 'false');
    await flush();
    el.setAttribute('data-open', 'true');
    await flush();
    el.dispatchEvent(new Event('transitionend'));
    expect(document.documentElement.style.overflow).toBe('hidden');
  });

  it('releases the page scroll at once under reduced motion', async () => {
    window.matchMedia.mockReturnValue({ matches: true, addListener: vi.fn(), removeListener: vi.fn() });
    try {
      mounted = mountDirective(dialogPlugin, 'h-dialog-overlay', el);
      el.setAttribute('data-open', 'true');
      await flush();
      expect(document.documentElement.style.overflow).toBe('hidden');
      el.setAttribute('data-open', 'false');
      await flush();
      expect(document.documentElement.style.overflow).toBe('');
    } finally {
      window.matchMedia.mockReturnValue({ matches: false, addListener: vi.fn(), removeListener: vi.fn() });
    }
  });

  it('releases the page scroll on cleanup while open', async () => {
    mounted = mountDirective(dialogPlugin, 'h-dialog-overlay', el);
    el.setAttribute('data-open', 'true');
    await flush();
    mounted.ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    expect(document.documentElement.style.overflow).toBe('');
  });

  // Alpine applies a bound :data-open before the directive runs, so an overlay
  // that is open when it initialises never sees the attribute change.
  it('opens when data-open is already true when it initialises', async () => {
    el.setAttribute('data-open', 'true');
    mounted = mountDirective(dialogPlugin, 'h-dialog-overlay', el);
    // Deferred until the children have initialised, since the open path focuses one of them.
    expect(el.classList.contains('hidden')).toBe(true);
    await flush();
    expect(el.classList.contains('hidden')).toBe(false);
    expect(el.classList.contains('opacity-0')).toBe(false);
    expect(document.documentElement.style.overflow).toBe('hidden');
    el.setAttribute('data-open', 'false');
    await flush();
    el.dispatchEvent(new Event('transitionend'));
    expect(el.classList.contains('hidden')).toBe(true);
    expect(document.documentElement.style.overflow).toBe('');
  });
});

describe('h-dialog-overlay focus containment', () => {
  let opener;
  let el;
  let first;
  let last;
  let mounted;

  const flush = () => new Promise((r) => setTimeout(r, 0));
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
    first = document.createElement('input');
    last = document.createElement('button');
    el.append(first, last);
  });

  afterEach(() => {
    mounted?.ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    document.body.innerHTML = '';
    // The scroll hold is shared by every overlay, so a test that left it held
    // would hold the document into the next one.
    expect(document.documentElement.style.overflow).toBe('');
  });

  // A dialog passed in initialises after the overlay and registers with it, as in a page.
  async function open(dialog) {
    mounted = mountDirective(dialogPlugin, 'h-dialog-overlay', el);
    if (dialog) mountDirective(dialogPlugin, 'h-dialog', dialog, { original: 'x-h-dialog' });
    opener.focus();
    el.setAttribute('data-open', 'true');
    await flush();
    return mounted;
  }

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

  it('leaves Tab between two inner elements to the browser', async () => {
    await open();
    first.focus();
    expect(tab().defaultPrevented).toBe(false);
  });

  it('pulls focus in when it is somewhere outside the dialog', async () => {
    await open();
    opener.focus();
    expect(tab().defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(first);
  });

  it('holds focus on the overlay itself when it has nothing focusable inside', async () => {
    el.replaceChildren();
    await open();
    expect(tab().defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(el);
  });

  it('skips a disabled control when wrapping', async () => {
    last.setAttribute('disabled', '');
    await open();
    first.focus();
    expect(tab(true).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(first);
  });

  it('returns focus to whatever opened it', async () => {
    await open();
    last.focus();
    el.setAttribute('data-open', 'false');
    await flush();
    expect(document.activeElement).toBe(opener);
  });

  // Alpine writes a bound data-open again whenever its expression re-runs, even
  // while it stays true, and the observer reports that write too.
  it('keeps focus and the opener when data-open is written again while open', async () => {
    await open();
    last.focus();
    el.setAttribute('data-open', 'true');
    await flush();
    expect(document.activeElement).toBe(last);
    el.setAttribute('data-open', 'false');
    await flush();
    expect(document.activeElement).toBe(opener);
  });

  // A component that keeps a native field behind its own UI (the OTP does) marks
  // it aria-hidden and takes it out of the tab order. Focusing it on open left
  // the user on a control they could not see.
  it('skips a control a component has hidden behind its own UI', async () => {
    const hidden = document.createElement('input');
    hidden.setAttribute('aria-hidden', 'true');
    hidden.setAttribute('tabindex', '-1');
    el.prepend(hidden);
    await open();
    expect(document.activeElement).toBe(first);
  });

  it('falls through to a button when every field is hidden', async () => {
    first.setAttribute('aria-hidden', 'true');
    await open();
    expect(document.activeElement).toBe(last);
  });

  it('starts on a link when that is all it has', async () => {
    const link = document.createElement('a');
    link.setAttribute('href', '#terms');
    el.replaceChildren(link);
    await open();
    expect(document.activeElement).toBe(link);
  });

  it('starts on a select when that is all it has', async () => {
    const select = document.createElement('select');
    el.replaceChildren(select);
    await open();
    expect(document.activeElement).toBe(select);
  });

  it('starts on a widget with tabindex="0" when that is all it has', async () => {
    const widget = document.createElement('div');
    widget.setAttribute('tabindex', '0');
    el.replaceChildren(widget);
    await open();
    expect(document.activeElement).toBe(widget);
  });

  // Plain buttons are a dialog's actions, so a widget in its content comes
  // before them even when the header's close button is earlier in the DOM.
  it('starts on a widget before a plain button', async () => {
    const widget = document.createElement('div');
    widget.setAttribute('tabindex', '0');
    el.replaceChildren(last, widget);
    await open();
    expect(document.activeElement).toBe(widget);
  });

  it('starts on a select trigger before a plain button', async () => {
    const trigger = document.createElement('button');
    trigger.setAttribute('role', 'combobox');
    el.replaceChildren(last, trigger);
    await open();
    expect(document.activeElement).toBe(trigger);
  });

  it('starts on a button before a link', async () => {
    const link = document.createElement('a');
    link.setAttribute('href', '#terms');
    el.replaceChildren(link, last);
    await open();
    expect(document.activeElement).toBe(last);
  });

  it('follows DOM order among fields', async () => {
    const textarea = document.createElement('textarea');
    el.prepend(textarea);
    await open();
    expect(document.activeElement).toBe(textarea);
  });

  it('honours autofocus on a button', async () => {
    last.setAttribute('autofocus', '');
    await open();
    expect(document.activeElement).toBe(last);
  });

  it('skips a disabled button', async () => {
    const link = document.createElement('a');
    link.setAttribute('href', '#terms');
    last.setAttribute('disabled', '');
    el.replaceChildren(last, link);
    await open();
    expect(document.activeElement).toBe(link);
  });

  // A dialog that only shows progress has no field or button to land on. Left
  // on the page, focus stayed on the opener, where Enter and Space started the
  // action again behind the scrim.
  it('takes focus on the dialog itself when it has nothing focusable inside', async () => {
    const dialog = document.createElement('div');
    el.replaceChildren(dialog);
    await open(dialog);
    expect(document.activeElement).toBe(dialog);
    el.setAttribute('data-open', 'false');
    await flush();
    expect(document.activeElement).toBe(opener);
  });

  it('takes focus on an alertdialog itself when it has nothing focusable inside', async () => {
    const dialog = document.createElement('div');
    dialog.setAttribute('role', 'alertdialog');
    el.replaceChildren(dialog);
    await open(dialog);
    expect(document.activeElement).toBe(dialog);
  });

  it('brings Tab back to the dialog itself when it has nothing focusable inside', async () => {
    const dialog = document.createElement('div');
    el.replaceChildren(dialog);
    await open(dialog);
    opener.focus();
    expect(tab().defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(dialog);
  });

  // An x-if swap can mount the new dialog before it removes the old one.
  it('keeps a dialog that registered before the one it replaces unregistered', async () => {
    const old = document.createElement('div');
    const next = document.createElement('div');
    el.replaceChildren(old, next);
    mounted = mountDirective(dialogPlugin, 'h-dialog-overlay', el);
    const leaving = mountDirective(dialogPlugin, 'h-dialog', old, { original: 'x-h-dialog' });
    mountDirective(dialogPlugin, 'h-dialog', next, { original: 'x-h-dialog' });
    leaving.ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    old.remove();
    opener.focus();
    el.setAttribute('data-open', 'true');
    await flush();
    expect(document.activeElement).toBe(next);
  });

  // The overlay focuses a control of its own on open, so the opener has to be
  // recorded before that happens, or the dialog would hand focus back to itself.
  it('returns focus to the opener rather than the control it autofocused', async () => {
    await open();
    expect(document.activeElement).toBe(first);
    el.setAttribute('data-open', 'false');
    await flush();
    expect(document.activeElement).toBe(opener);
  });

  it('leaves focus alone when the opener is gone by the time it closes', async () => {
    await open();
    last.focus();
    opener.remove();
    el.setAttribute('data-open', 'false');
    await flush();
    expect(document.activeElement).toBe(last);
  });

  it('stops containing focus once it is closed', async () => {
    await open();
    el.setAttribute('data-open', 'false');
    await flush();
    last.focus();
    expect(tab().defaultPrevented).toBe(false);
  });

  it('removes the listener on cleanup', async () => {
    const { ctx } = await open();
    ctx.cleanup.mock.calls.at(-1)[0]();
    last.focus();
    expect(tab().defaultPrevented).toBe(false);
  });

  it('focuses its first control when it initialises open and returns focus on close', async () => {
    opener.focus();
    el.setAttribute('data-open', 'true');
    mounted = mountDirective(dialogPlugin, 'h-dialog-overlay', el);
    await flush();
    expect(document.activeElement).toBe(first);
    el.setAttribute('data-open', 'false');
    await flush();
    expect(document.activeElement).toBe(opener);
  });
});

// The overlay a dialog registers with, as h-dialog-overlay leaves it.
const fakeOverlay = (el) => {
  const overlay = document.createElement('div');
  overlay._h_dialog_overlay = { register: vi.fn(), unregister: vi.fn() };
  overlay.appendChild(el);
  document.body.appendChild(overlay);
  return overlay;
};

describe('h-dialog', () => {
  let el;
  let overlay;

  beforeEach(() => {
    el = document.createElement('div');
    overlay = fakeOverlay(el);
  });

  it('throws if not placed inside a dialog overlay', () => {
    const lone = document.createElement('div');
    document.body.appendChild(lone);
    expect(() => mountDirective(dialogPlugin, 'h-dialog', lone, { original: 'x-h-dialog' })).toThrow('x-h-dialog must be placed inside a dialog overlay');
  });

  it('registers with its overlay and unregisters on cleanup', () => {
    const { ctx } = mountDirective(dialogPlugin, 'h-dialog', el);
    expect(overlay._h_dialog_overlay.register).toHaveBeenCalledWith(el);
    ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    expect(overlay._h_dialog_overlay.unregister).toHaveBeenCalledWith(el);
  });

  it('adds base positioning and layout classes', () => {
    mountDirective(dialogPlugin, 'h-dialog', el);
    // Reset, so a dialog opened from inside a card does not fade into the card's colour.
    expect(el.classList.contains('[--fade-color:var(--background)]')).toBe(true);
    expect(el.classList.contains('fixed')).toBe(true);
    expect(el.classList.contains('position-center')).toBe(true);
    expect(el.classList.contains('z-50')).toBe(true);
    expect(el.classList.contains('vbox')).toBe(true);
    expect(el.classList.contains('rounded-lg')).toBe(true);
    expect(el.classList.contains('border')).toBe(true);
    expect(el.classList.contains('shadow-xl')).toBe(true);
  });

  it('leaves the padding to the header, content and footer slots', () => {
    mountDirective(dialogPlugin, 'h-dialog', el);
    expect(el.classList.contains('p-4')).toBe(false);
    expect(el.classList.contains('gap-4')).toBe(false);
  });

  it('sets role="dialog"', () => {
    mountDirective(dialogPlugin, 'h-dialog', el);
    expect(el.getAttribute('role')).toBe('dialog');
  });

  it('keeps a role the user set', () => {
    el.setAttribute('role', 'alertdialog');
    mountDirective(dialogPlugin, 'h-dialog', el);
    expect(el.getAttribute('role')).toBe('alertdialog');
  });

  it('sets aria-modal="true"', () => {
    mountDirective(dialogPlugin, 'h-dialog', el);
    expect(el.getAttribute('aria-modal')).toBe('true');
  });

  it('sets tabindex="-1"', () => {
    mountDirective(dialogPlugin, 'h-dialog', el);
    expect(el.getAttribute('tabindex')).toBe('-1');
  });

  it('sets data-slot="dialog"', () => {
    mountDirective(dialogPlugin, 'h-dialog', el);
    expect(el.getAttribute('data-slot')).toBe('dialog');
  });

  it('calls cleanup', () => {
    const { ctx } = mountDirective(dialogPlugin, 'h-dialog', el);
    expect(ctx.cleanup).toHaveBeenCalled();
  });
});

describe('h-dialog fullscreen', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('div');
    fakeOverlay(el);
  });

  // MutationObserver callbacks need a task turn to be delivered.
  const flush = () => new Promise((r) => setTimeout(r, 0));

  const expectFullscreen = () => {
    expect(el.classList.contains('inset-0')).toBe(true);
    expect(el.classList.contains('w-full')).toBe(true);
    expect(el.classList.contains('max-w-none!')).toBe(true);
    expect(el.classList.contains('position-center')).toBe(false);
    expect(el.classList.contains('w-[calc(100%-2rem)]')).toBe(false);
    expect(el.classList.contains('max-h-[calc(100%-2rem)]')).toBe(false);
    expect(el.classList.contains('sm:max-w-lg')).toBe(false);
    expect(el.classList.contains('rounded-lg')).toBe(false);
    expect(el.classList.contains('border')).toBe(false);
    expect(el.classList.contains('shadow-xl')).toBe(false);
  };

  const expectWindowed = ({ defaultWidth = true } = {}) => {
    expect(el.classList.contains('inset-0')).toBe(false);
    expect(el.classList.contains('w-full')).toBe(false);
    expect(el.classList.contains('max-w-none!')).toBe(false);
    expect(el.classList.contains('position-center')).toBe(true);
    expect(el.classList.contains('w-[calc(100%-2rem)]')).toBe(true);
    expect(el.classList.contains('max-h-[calc(100%-2rem)]')).toBe(true);
    expect(el.classList.contains('sm:max-w-lg')).toBe(defaultWidth);
    expect(el.classList.contains('rounded-lg')).toBe(true);
    expect(el.classList.contains('border')).toBe(true);
    expect(el.classList.contains('shadow-xl')).toBe(true);
  };

  it('is windowed without data-fullscreen', () => {
    mountDirective(dialogPlugin, 'h-dialog', el);
    expectWindowed();
  });

  it('fills the viewport when mounted with data-fullscreen="true"', () => {
    el.setAttribute('data-fullscreen', 'true');
    mountDirective(dialogPlugin, 'h-dialog', el);
    expectFullscreen();
  });

  it('keeps the classes shared by both modes in fullscreen', () => {
    el.setAttribute('data-fullscreen', 'true');
    mountDirective(dialogPlugin, 'h-dialog', el);
    expect(el.classList.contains('fixed')).toBe(true);
    expect(el.classList.contains('vbox')).toBe(true);
    expect(el.classList.contains('outline-none')).toBe(true);
    expect(el.classList.contains('transition-[opacity,scale]')).toBe(true);
  });

  it('switches to fullscreen when the attribute is set after mount', async () => {
    mountDirective(dialogPlugin, 'h-dialog', el);
    el.setAttribute('data-fullscreen', 'true');
    await flush();
    expectFullscreen();
  });

  it('switches back to windowed when the attribute turns false', async () => {
    el.setAttribute('data-fullscreen', 'true');
    mountDirective(dialogPlugin, 'h-dialog', el);
    el.setAttribute('data-fullscreen', 'false');
    await flush();
    expectWindowed();
  });

  it('treats false and any other value as windowed', async () => {
    el.setAttribute('data-fullscreen', 'false');
    mountDirective(dialogPlugin, 'h-dialog', el);
    expectWindowed();
    el.setAttribute('data-fullscreen', 'yes');
    await flush();
    expectWindowed();
  });

  it("leaves the width to an author's max-w- class, also after a fullscreen round trip", async () => {
    el.classList.add('max-w-3xl');
    mountDirective(dialogPlugin, 'h-dialog', el);
    expectWindowed({ defaultWidth: false });
    expect(el.classList.contains('max-w-3xl')).toBe(true);
    el.setAttribute('data-fullscreen', 'true');
    await flush();
    expectFullscreen();
    el.setAttribute('data-fullscreen', 'false');
    await flush();
    expectWindowed({ defaultWidth: false });
    expect(el.classList.contains('max-w-3xl')).toBe(true);
  });

  // A breakpoint class applies from its breakpoint up only, so the default
  // width still has to hold below it.
  it('keeps the default width beside a max-w- class with a breakpoint', () => {
    el.classList.add('md:max-w-3xl');
    mountDirective(dialogPlugin, 'h-dialog', el);
    expectWindowed();
  });
});

describe('h-dialog-content', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('div');
    document.body.appendChild(el);
  });

  it('adds scrolling classes', () => {
    mountDirective(dialogPlugin, 'h-dialog-content', el);
    expect(el.classList.contains('flex-1')).toBe(true);
    expect(el.classList.contains('min-h-0')).toBe(true);
    expect(el.classList.contains('overflow-y-auto')).toBe(true);
  });

  it('pads itself on every side', () => {
    mountDirective(dialogPlugin, 'h-dialog-content', el);
    expect(el.classList.contains('p-4')).toBe(true);
  });

  it('drops the padding with the flush modifier but keeps scrolling', () => {
    mountDirective(dialogPlugin, 'h-dialog-content', el, { modifiers: ['flush'] });
    expect(el.classList.contains('p-4')).toBe(false);
    expect(el.classList.contains('flex-1')).toBe(true);
    expect(el.classList.contains('min-h-0')).toBe(true);
    expect(el.classList.contains('overflow-y-auto')).toBe(true);
  });

  it('sets data-slot="dialog-content"', () => {
    mountDirective(dialogPlugin, 'h-dialog-content', el);
    expect(el.getAttribute('data-slot')).toBe('dialog-content');
  });

  it('is a group, unless the user set a role', () => {
    mountDirective(dialogPlugin, 'h-dialog-content', el);
    expect(el.getAttribute('role')).toBe('group');

    const region = document.createElement('div');
    region.setAttribute('role', 'region');
    mountDirective(dialogPlugin, 'h-dialog-content', region);
    expect(region.getAttribute('role')).toBe('region');
  });

  it('draws its focus ring along its inside edge, and takes the corners of the dialog where it is its first or last part', () => {
    mountDirective(dialogPlugin, 'h-dialog-content', el);
    for (const name of ['outline-ring/50', '-outline-offset-[--spacing(0.75)]', 'focus-visible:outline-[--spacing(0.75)]', 'first-rendered:rounded-t-[inherit]', 'last-rendered:rounded-b-[inherit]']) {
      expect(el.classList.contains(name)).toBe(true);
    }
  });

  // On the content itself the width would be inherited by everything in it, which the browser would then style again on every focus change.
  it('tells a fade on the same element how wide its focus ring is, on the overlays of the fade and not on the content', () => {
    mountDirective(dialogPlugin, 'h-dialog-content', el);
    expect(el.classList.contains('focus-visible:[&::before]:[--h-fade-ring:calc(var(--spacing)*0.75)]')).toBe(true);
    expect(el.classList.contains('focus-visible:[&::after]:[--h-fade-ring:calc(var(--spacing)*0.75)]')).toBe(true);
    expect(el.classList.contains('focus-visible:[--h-fade-ring:calc(var(--spacing)*0.75)]')).toBe(false);
  });

  describe('a content that scrolls', () => {
    let observers;
    let OriginalResizeObserver;

    beforeEach(() => {
      observers = [];
      OriginalResizeObserver = global.ResizeObserver;
      global.ResizeObserver = class {
        constructor(cb) {
          this.cb = cb;
          this.observe = vi.fn();
          this.unobserve = vi.fn();
          this.disconnect = vi.fn();
          observers.push(this);
        }
      };
    });

    afterEach(() => {
      global.ResizeObserver = OriginalResizeObserver;
    });

    it('is a tab stop only while it scrolls, and follows its own box and the elements inside it', () => {
      const child = document.createElement('p');
      el.appendChild(child);
      const { ctx } = mountDirective(dialogPlugin, 'h-dialog-content', el);
      expect(observers[0].observe.mock.calls.map(([target]) => target)).toEqual([el, child]);
      // Nothing reads the layout while the page is still being initialized.
      expect(el.hasAttribute('tabindex')).toBe(false);

      Object.defineProperty(el, 'scrollHeight', { value: 900, configurable: true });
      Object.defineProperty(el, 'clientHeight', { value: 300, configurable: true });
      observers[0].cb();
      expect(el.getAttribute('tabindex')).toBe('0');

      Object.defineProperty(el, 'scrollHeight', { value: 300, configurable: true });
      observers[0].cb();
      expect(el.hasAttribute('tabindex')).toBe(false);

      ctx.cleanup.mock.calls.forEach(([fn]) => fn());
      expect(observers[0].disconnect).toHaveBeenCalled();
    });
  });
});

describe('h-dialog-header', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('div');
    document.body.appendChild(el);
  });

  it('adds grid classes', () => {
    mountDirective(dialogPlugin, 'h-dialog-header', el);
    expect(el.classList.contains('grid')).toBe(true);
    expect(el.classList.contains('gap-2')).toBe(true);
  });

  it('pads its sides and top, leaving the bottom to the next slot', () => {
    mountDirective(dialogPlugin, 'h-dialog-header', el);
    expect(el.classList.contains('px-4')).toBe(true);
    expect(el.classList.contains('pt-4')).toBe(true);
    expect(el.classList.contains('pb-4')).toBe(false);
  });

  it('pads its bottom when no slot renders after it', () => {
    mountDirective(dialogPlugin, 'h-dialog-header', el);
    expect(el.classList.contains('last-rendered:pb-4')).toBe(true);
  });

  it('tightens its bottom padding against a border-b', () => {
    mountDirective(dialogPlugin, 'h-dialog-header', el);
    expect(el.classList.contains('[.border-b]:pb-2')).toBe(true);
  });

  it('sets data-slot="dialog-header"', () => {
    mountDirective(dialogPlugin, 'h-dialog-header', el);
    expect(el.getAttribute('data-slot')).toBe('dialog-header');
  });

  it('uses a shrinkable minmax(0,1fr) track so the close button stays in bounds', () => {
    // Same fix as the card header: a plain 1fr track will not shrink below its
    // title's min-content, pushing the trailing close button out on a narrow
    // dialog. minmax(0,1fr) lets the title column shrink instead.
    mountDirective(dialogPlugin, 'h-dialog-header', el);
    expect(el.classList.contains('grid-cols-[minmax(0,1fr)_auto]')).toBe(true);
    expect(el.classList.contains('grid-cols-[1fr_auto]')).toBe(false);
  });
});

describe('h-dialog-title', () => {
  let dialogEl, titleEl;

  beforeEach(() => {
    dialogEl = document.createElement('div');
    dialogEl.setAttribute('role', 'dialog');
    dialogEl.setAttribute('data-slot', 'dialog');

    titleEl = document.createElement('h2');
    dialogEl.appendChild(titleEl);
    document.body.appendChild(dialogEl);
  });

  it('adds font-semibold class', () => {
    mountDirective(dialogPlugin, 'h-dialog-title', titleEl);
    expect(titleEl.classList.contains('font-semibold')).toBe(true);
    expect(titleEl.classList.contains('text-lg')).toBe(true);
  });

  it('sets data-slot="dialog-title"', () => {
    mountDirective(dialogPlugin, 'h-dialog-title', titleEl);
    expect(titleEl.getAttribute('data-slot')).toBe('dialog-title');
  });

  it('sets aria-labelledby on the dialog parent', () => {
    mountDirective(dialogPlugin, 'h-dialog-title', titleEl);
    expect(dialogEl.hasAttribute('aria-labelledby')).toBe(true);
    const labelledById = dialogEl.getAttribute('aria-labelledby');
    expect(titleEl.getAttribute('id')).toBe(labelledById);
  });

  it('labels a dialog whose role the user set', () => {
    dialogEl.setAttribute('role', 'alertdialog');
    mountDirective(dialogPlugin, 'h-dialog-title', titleEl);
    expect(dialogEl.hasAttribute('aria-labelledby')).toBe(true);
    expect(dialogEl.getAttribute('aria-labelledby')).toBe(titleEl.getAttribute('id'));
  });

  it('does not set aria-labelledby when dialog already has aria-labelledby', () => {
    dialogEl.setAttribute('aria-labelledby', 'existing-id');
    mountDirective(dialogPlugin, 'h-dialog-title', titleEl);
    expect(dialogEl.getAttribute('aria-labelledby')).toBe('existing-id');
  });

  it('does not set aria-labelledby when dialog already has aria-label', () => {
    dialogEl.setAttribute('aria-label', 'My dialog');
    mountDirective(dialogPlugin, 'h-dialog-title', titleEl);
    expect(dialogEl.hasAttribute('aria-labelledby')).toBe(false);
  });

  it('does not set aria-labelledby when dialog already has both aria-labelledby and aria-label', () => {
    dialogEl.setAttribute('aria-labelledby', 'existing-id');
    dialogEl.setAttribute('aria-label', 'My dialog');
    mountDirective(dialogPlugin, 'h-dialog-title', titleEl);
    expect(dialogEl.getAttribute('aria-labelledby')).toBe('existing-id');
  });
});

describe('h-dialog-close', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('button');
    document.body.appendChild(el);
  });

  it('adds opacity and focus classes', () => {
    mountDirective(dialogPlugin, 'h-dialog-close', el);
    expect(el.classList.contains('opacity-70')).toBe(true);
    expect(el.classList.contains('hover:opacity-100')).toBe(true);
  });

  it('sets data-slot="dialog-close"', () => {
    mountDirective(dialogPlugin, 'h-dialog-close', el);
    expect(el.getAttribute('data-slot')).toBe('dialog-close');
  });

  it('sets type="button"', () => {
    mountDirective(dialogPlugin, 'h-dialog-close', el);
    expect(el.getAttribute('type')).toBe('button');
  });
});

describe('h-dialog-description', () => {
  let dialogEl, descEl;

  beforeEach(() => {
    dialogEl = document.createElement('div');
    dialogEl.setAttribute('role', 'dialog');
    dialogEl.setAttribute('data-slot', 'dialog');

    descEl = document.createElement('p');
    dialogEl.appendChild(descEl);
    document.body.appendChild(dialogEl);
  });

  it('adds muted foreground and text-sm classes', () => {
    mountDirective(dialogPlugin, 'h-dialog-description', descEl);
    expect(descEl.classList.contains('text-muted-foreground')).toBe(true);
    expect(descEl.classList.contains('text-sm')).toBe(true);
  });

  it('sets data-slot="dialog-description"', () => {
    mountDirective(dialogPlugin, 'h-dialog-description', descEl);
    expect(descEl.getAttribute('data-slot')).toBe('dialog-description');
  });

  it('sets aria-describedby on the dialog parent', () => {
    mountDirective(dialogPlugin, 'h-dialog-description', descEl);
    expect(dialogEl.hasAttribute('aria-describedby')).toBe(true);
    const describedById = dialogEl.getAttribute('aria-describedby');
    expect(descEl.getAttribute('id')).toBe(describedById);
  });

  it('describes a dialog whose role the user set', () => {
    dialogEl.setAttribute('role', 'alertdialog');
    mountDirective(dialogPlugin, 'h-dialog-description', descEl);
    expect(dialogEl.hasAttribute('aria-describedby')).toBe(true);
    expect(dialogEl.getAttribute('aria-describedby')).toBe(descEl.getAttribute('id'));
  });

  it('does not set aria-describedby when dialog already has aria-describedby', () => {
    dialogEl.setAttribute('aria-describedby', 'existing-id');
    mountDirective(dialogPlugin, 'h-dialog-description', descEl);
    expect(dialogEl.getAttribute('aria-describedby')).toBe('existing-id');
  });

  it('does not set aria-describedby when dialog already has aria-description', () => {
    dialogEl.setAttribute('aria-description', 'My description');
    mountDirective(dialogPlugin, 'h-dialog-description', descEl);
    expect(dialogEl.hasAttribute('aria-describedby')).toBe(false);
  });
});

describe('h-dialog-footer', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('div');
    document.body.appendChild(el);
  });

  it('adds flex and gap classes', () => {
    mountDirective(dialogPlugin, 'h-dialog-footer', el);
    expect(el.classList.contains('flex')).toBe(true);
    expect(el.classList.contains('gap-2')).toBe(true);
    expect(el.classList.contains('flex-col-reverse')).toBe(true);
  });

  it('pads its sides and bottom, and its top only when it follows the header', () => {
    mountDirective(dialogPlugin, 'h-dialog-footer', el);
    expect(el.classList.contains('px-4')).toBe(true);
    expect(el.classList.contains('pb-4')).toBe(true);
    expect(el.classList.contains('pt-4')).toBe(false);
    expect(el.classList.contains('[[data-slot=dialog-header]~&:not([data-slot=dialog-content]~*,.border-t)]:pt-4')).toBe(true);
  });

  it('tightens its padding against a border-t and leaves that gap out of the header rule', () => {
    mountDirective(dialogPlugin, 'h-dialog-footer', el);
    expect(el.classList.contains('[.border-t]:pt-2')).toBe(true);
    expect(el.classList.contains('[.border-t]:pb-2')).toBe(true);
    // The header rule outranks the border one on specificity, so a bordered
    // footer has to be excluded from it rather than overriding it.
    expect(el.classList.contains('[[data-slot=dialog-header]~&:not([data-slot=dialog-content]~*)]:pt-4')).toBe(false);
  });

  // Only the row wraps: the stacked column below sm has nothing to wrap into.
  it('wraps its actions where it is a row', () => {
    mountDirective(dialogPlugin, 'h-dialog-footer', el);
    expect(el.classList.contains('sm:flex-row')).toBe(true);
    expect(el.classList.contains('sm:flex-wrap')).toBe(true);
    expect(el.classList.contains('flex-wrap')).toBe(false);
  });

  it('sets data-slot="dialog-footer"', () => {
    mountDirective(dialogPlugin, 'h-dialog-footer', el);
    expect(el.getAttribute('data-slot')).toBe('dialog-footer');
  });
});
