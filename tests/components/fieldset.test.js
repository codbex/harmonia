import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fieldsetPlugin from '../../src/components/fieldset.js';
import labelPlugin from '../../src/components/label.js';
import { mountDirective } from '../test-utils.js';

describe('h-fieldset', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('fieldset');
  });

  it('registers all fieldset-related directives', () => {
    const { alpine } = mountDirective(fieldsetPlugin, 'h-fieldset', el);
    expect(alpine._directives['h-fieldset']).toBeDefined();
    expect(alpine._directives['h-legend']).toBeDefined();
    expect(alpine._directives['h-field-group']).toBeDefined();
    expect(alpine._directives['h-field']).toBeDefined();
    expect(alpine._directives['h-field-content']).toBeDefined();
    expect(alpine._directives['h-field-title']).toBeDefined();
    expect(alpine._directives['h-field-description']).toBeDefined();
    expect(alpine._directives['h-field-error']).toBeDefined();
    expect(alpine._directives['h-fieldset-error']).toBeDefined();
  });

  it('adds vbox and gap-6 classes', () => {
    mountDirective(fieldsetPlugin, 'h-fieldset', el);
    expect(el.classList.contains('vbox')).toBe(true);
    expect(el.classList.contains('gap-6')).toBe(true);
  });

  it('sets data-slot="fieldset"', () => {
    mountDirective(fieldsetPlugin, 'h-fieldset', el);
    expect(el.getAttribute('data-slot')).toBe('fieldset');
  });
});

describe('h-legend', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('legend');
  });

  it('adds mb-3 and font-medium', () => {
    mountDirective(fieldsetPlugin, 'h-legend', el);
    expect(el.classList.contains('mb-3')).toBe(true);
    expect(el.classList.contains('font-medium')).toBe(true);
  });

  it('adds text-base by default', () => {
    mountDirective(fieldsetPlugin, 'h-legend', el);
    expect(el.classList.contains('text-base')).toBe(true);
    expect(el.classList.contains('text-sm')).toBe(false);
  });

  it('adds text-sm with label modifier', () => {
    mountDirective(fieldsetPlugin, 'h-legend', el, { modifiers: ['label'] });
    expect(el.classList.contains('text-sm')).toBe(true);
    expect(el.classList.contains('text-base')).toBe(false);
  });

  it('sets data-slot="legend"', () => {
    mountDirective(fieldsetPlugin, 'h-legend', el);
    expect(el.getAttribute('data-slot')).toBe('legend');
  });
});

describe('h-field-group', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('div');
  });

  it('adds base classes', () => {
    mountDirective(fieldsetPlugin, 'h-field-group', el);
    expect(el.classList.contains('vbox')).toBe(true);
    expect(el.classList.contains('w-full')).toBe(true);
    expect(el.classList.contains('gap-4')).toBe(true);
  });

  it('sets data-slot="field-group"', () => {
    mountDirective(fieldsetPlugin, 'h-field-group', el);
    expect(el.getAttribute('data-slot')).toBe('field-group');
  });

  it('tightens the gap for checkbox and radio groups', () => {
    mountDirective(fieldsetPlugin, 'h-field-group', el);
    expect(el.classList.contains('data-[type=checkbox]:gap-3')).toBe(true);
    expect(el.classList.contains('data-[type=radio]:gap-3')).toBe(true);
  });
});

describe('h-field', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('div');
  });

  it('adds group/field and w-full', () => {
    mountDirective(fieldsetPlugin, 'h-field', el);
    expect(el.classList.contains('group/field')).toBe(true);
    expect(el.classList.contains('w-full')).toBe(true);
    expect(el.classList.contains('gap-3')).toBe(true);
  });

  it('sets role="group"', () => {
    mountDirective(fieldsetPlugin, 'h-field', el);
    expect(el.getAttribute('role')).toBe('group');
  });

  it('sets data-slot="field"', () => {
    mountDirective(fieldsetPlugin, 'h-field', el);
    expect(el.getAttribute('data-slot')).toBe('field');
  });

  it('applies vertical layout by default', () => {
    mountDirective(fieldsetPlugin, 'h-field', el);
    expect(el.classList.contains('vbox')).toBe(true);
  });

  it('gives every child its full width except a checkbox, radio, switch or vertical range', () => {
    mountDirective(fieldsetPlugin, 'h-field', el);
    expect(el.classList.contains('[&>*:not([data-slot=checkbox],[data-slot=radio],[data-slot=switch],[data-slot=range][data-orientation=vertical])]:w-full')).toBe(true);
    expect(el.classList.contains('[&>*]:w-full')).toBe(false);
  });

  it('applies horizontal layout when data-orientation="horizontal"', () => {
    el.setAttribute('data-orientation', 'horizontal');
    mountDirective(fieldsetPlugin, 'h-field', el);
    expect(el.classList.contains('hbox')).toBe(true);
    expect(el.classList.contains('items-center')).toBe(true);
  });

  it('switches to a grid when a horizontal field has an error or description child', () => {
    el.setAttribute('data-orientation', 'horizontal');
    mountDirective(fieldsetPlugin, 'h-field', el);
    expect(el.classList.contains('has-[>[data-slot=field-error]]:grid')).toBe(true);
    expect(el.classList.contains('has-[>[data-slot=field-description]]:grid')).toBe(true);
    expect(el.classList.contains('has-[>[data-slot=field-error]]:grid-cols-[auto_1fr]')).toBe(true);
    expect(el.classList.contains('[&>[data-slot=field-error]]:col-start-2')).toBe(true);
    expect(el.classList.contains('[&>[data-slot=field-description]]:col-start-2')).toBe(true);
  });

  it('applies responsive layout when data-orientation="responsive"', () => {
    el.setAttribute('data-orientation', 'responsive');
    mountDirective(fieldsetPlugin, 'h-field', el);
    expect(el.classList.contains('vbox')).toBe(true);
    expect(el.classList.contains('@md/field-group:flex-row')).toBe(true);
    expect(el.classList.contains('[&>*:not([data-slot=field-label],[data-slot=checkbox],[data-slot=radio],[data-slot=switch],[data-slot=range][data-orientation=vertical])]:w-full')).toBe(true);
  });

  it('switches to a grid at @md when a responsive field has an error or description child', () => {
    el.setAttribute('data-orientation', 'responsive');
    mountDirective(fieldsetPlugin, 'h-field', el);
    expect(el.classList.contains('@md/field-group:has-[>[data-slot=field-error]]:grid')).toBe(true);
    expect(el.classList.contains('@md/field-group:has-[>[data-slot=field-description]]:grid')).toBe(true);
    expect(el.classList.contains('@md/field-group:[&>[data-slot=field-error]]:col-start-2')).toBe(true);
    expect(el.classList.contains('@md/field-group:[&>[data-slot=field-description]]:col-start-2')).toBe(true);
  });

  it('aligns a control with the top of its field content without a nudge', () => {
    el.setAttribute('data-orientation', 'horizontal');
    mountDirective(fieldsetPlugin, 'h-field', el);
    expect(el.classList.contains('has-[>[data-slot=field-content]]:items-start')).toBe(true);
    expect([...el.classList].some((cls) => cls.includes('mt-px'))).toBe(false);

    const responsive = document.createElement('div');
    responsive.setAttribute('data-orientation', 'responsive');
    mountDirective(fieldsetPlugin, 'h-field', responsive);
    expect(responsive.classList.contains('@md/field-group:has-[>[data-slot=field-content]]:items-start')).toBe(true);
    expect([...responsive.classList].some((cls) => cls.includes('mt-px'))).toBe(false);
  });

  it('defers native-constraint text-negative to :user-invalid with an immediate opt-in', () => {
    mountDirective(fieldsetPlugin, 'h-field', el);
    expect(el.classList.contains('has-[input:user-invalid]:text-negative')).toBe(true);
    expect(el.classList.contains('[[data-validate=immediate]_&:has(input:invalid)]:text-negative')).toBe(true);
    expect(el.classList.contains('has-[input:invalid]:text-negative')).toBe(false);
    expect(el.classList.contains('has-[[aria-invalid=true]]:text-negative')).toBe(true);
  });

  // A field on its own has no ancestor to carry data-validate.
  it('takes the immediate opt-in on itself as well as on an ancestor', () => {
    mountDirective(fieldsetPlugin, 'h-field', el);
    expect(el.classList.contains('data-[validate=immediate]:has-[input:invalid]:text-negative')).toBe(true);
    expect(el.classList.contains('data-[validate=immediate]:has-[textarea:invalid]:text-negative')).toBe(true);
  });
});

// happy-dom has no Tailwind CSS, so an inline display:none stands in for a part
// its CSS hides. Its ResizeObserver never fires, so a test drives a pass through
// focus on the control, a registration or a mutation. What a part's box does in
// a real layout is covered in tests/e2e/fieldset.spec.js.
describe('h-field description', () => {
  const DIRECTIVES = {
    'x-h-field': [fieldsetPlugin, 'h-field'],
    'x-h-label': [labelPlugin, 'h-label'],
    'x-h-field-description': [fieldsetPlugin, 'h-field-description'],
    'x-h-field-error': [fieldsetPlugin, 'h-field-error'],
  };
  let field;
  let mounted;

  // Mounts the directives the markup names in document order, parent first, as
  // Alpine does, so the label and the parts register with their field for real.
  const init = (root) => {
    for (const el of [root, ...root.querySelectorAll('*')]) {
      for (const [attribute, [plugin, name]] of Object.entries(DIRECTIVES)) {
        if (el.hasAttribute(attribute)) mounted.set(el, mountDirective(plugin, name, el));
      }
    }
  };
  const mount = (html) => {
    mounted = new Map();
    field = document.createElement('div');
    field.setAttribute('x-h-field', '');
    field.innerHTML = html;
    document.body.append(field);
    init(field);
  };
  // A part that mounts later, as from an x-if.
  const add = (html, before = null) => {
    const holder = document.createElement('div');
    holder.innerHTML = html;
    const el = holder.firstElementChild;
    field.insertBefore(el, before);
    init(el);
    return el;
  };
  // What Alpine does to an element an x-if takes out.
  const destroy = (el) => {
    mounted.get(el).ctx.cleanup.mock.calls[0][0]();
    el.remove();
  };
  // focusin runs the update synchronously.
  const focus = (el) => el.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
  // The observer's records arrive, then the scheduled frame runs.
  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));
  };
  const $ = (selector) => field.querySelector(selector);
  const described = (selector = 'input') => $(selector).getAttribute('aria-describedby');

  afterEach(() => {
    field.remove();
    vi.restoreAllMocks();
  });

  it('links a shown description and leaves a hidden error out', () => {
    mount('<label x-h-label for="a">Name</label><input id="a" /><p x-h-field-error style="display:none">Required</p><p x-h-field-description>As on the passport</p>');
    focus($('input'));
    const description = $('[data-slot=field-description]');
    expect(description.id).toMatch(/^hfp/);
    expect($('[data-slot=field-error]').id).toMatch(/^hfp/);
    expect(described()).toBe(description.id);
  });

  it('links the parts in the frame after they register', async () => {
    mount('<label x-h-label for="a">Name</label><input id="a" /><p x-h-field-description id="desc">Hint</p>');
    expect(described()).toBe(null);
    await settle();
    expect(described()).toBe('desc');
  });

  it('keeps author ids on the parts and links them in document order', () => {
    mount('<label x-h-label for="a">Name</label><input id="a" /><p x-h-field-error id="err">Required</p><p x-h-field-description id="desc">Hint</p>');
    focus($('input'));
    expect(described()).toBe('err desc');
  });

  it('links a part that registers later in its place in the document', () => {
    mount('<label x-h-label for="a">Name</label><input id="a" /><p x-h-field-description id="desc">Hint</p>');
    add('<p x-h-field-error id="err">Required</p>', $('#desc'));
    focus($('input'));
    expect(described()).toBe('err desc');
  });

  it('links a description inside field content', () => {
    mount('<input type="checkbox" id="a" /><div data-slot="field-content"><label x-h-label for="a">Terms</label><p x-h-field-description id="desc">Hint</p></div>');
    focus($('input'));
    expect(described()).toBe('desc');
  });

  it('keeps ids it does not manage and removes its own once hidden', () => {
    mount('<label x-h-label for="a">Name</label><input id="a" aria-describedby="tip" /><p x-h-field-description id="desc">Hint</p>');
    focus($('input'));
    expect(described()).toBe('tip desc');
    $('#desc').style.display = 'none';
    focus($('input'));
    expect(described()).toBe('tip');
  });

  it('unlinks a hidden error the page had linked by hand', () => {
    mount('<label x-h-label for="a">Name</label><input id="a" aria-describedby="err" /><p x-h-field-error id="err" style="display:none">Required</p>');
    focus($('input'));
    expect(described()).toBe(null);
  });

  it('unlinks a part that unregisters', () => {
    mount('<label x-h-label for="a">Name</label><input id="a" /><p x-h-field-description id="desc">Hint</p>');
    focus($('input'));
    expect(described()).toBe('desc');
    destroy($('#desc'));
    focus($('input'));
    expect(described()).toBe(null);
  });

  it('keeps the error an x-if swaps in when the one it replaces unregisters afterwards', () => {
    mount('<label x-h-label for="a">Name</label><input id="a" /><p x-h-field-error id="short">Too short</p>');
    focus($('input'));
    expect(described()).toBe('short');
    add('<p x-h-field-error id="taken">Already taken</p>');
    destroy($('#short'));
    focus($('input'));
    expect(described()).toBe('taken');
  });

  it('leaves the parts of a nested field to that field', () => {
    mount('<label x-h-label for="a">Name</label><input id="a" /><div x-h-field><p x-h-field-description id="inner">Inner</p></div>');
    focus($('input'));
    expect(described()).toBe(null);
  });

  it('describes the control the label points to, no other control or button', () => {
    mount('<label x-h-label for="a">Date</label><input id="a" /><input id="b" /><button type="button">Pick</button><p x-h-field-description id="desc">Hint</p>');
    focus($('#a'));
    expect(described('#a')).toBe('desc');
    expect(described('#b')).toBe(null);
    expect(described('button')).toBe(null);
  });

  it('links nothing when the label points to a control hidden from assistive technology', async () => {
    mount('<label x-h-label for="a">Month</label><input id="a" aria-hidden="true" tabindex="-1" /><button type="button" role="combobox">Pick</button><p x-h-field-description id="desc">Hint</p>');
    await settle();
    expect(described('#a')).toBe(null);
    expect(described('button')).toBe(null);
  });

  it('links nothing when the label points to no control', async () => {
    mount('<label x-h-label>Code</label><input aria-label="Digit 1" /><p x-h-field-description id="desc">Hint</p>');
    await settle();
    expect(described()).toBe(null);
  });

  it('updates at once only when focus lands on the control', () => {
    mount('<label x-h-label for="a">Date</label><input id="a" /><button type="button">Pick</button><p x-h-field-description id="desc">Hint</p>');
    focus($('button'));
    expect(described('#a')).toBe(null);
    focus($('#a'));
    expect(described('#a')).toBe('desc');
  });

  it('links the control once the id the label points to is set', async () => {
    mount('<label x-h-label for="late">Name</label><input /><p x-h-field-description id="desc">Hint</p>');
    await settle();
    expect(described()).toBe(null);
    $('input').id = 'late';
    await settle();
    expect(described()).toBe('desc');
  });

  it('releases the previous control when the label points to another one', async () => {
    mount('<label x-h-label for="a">Name</label><input id="a" /><input id="b" /><p x-h-field-description id="desc">Hint</p>');
    focus($('#a'));
    expect(described('#a')).toBe('desc');

    $('label').htmlFor = 'b';
    await settle();
    expect(described('#b')).toBe('desc');
    expect(described('#a')).toBe(null);
  });

  it('follows a part whose id changes', async () => {
    mount('<label x-h-label for="a">Name</label><input id="a" /><p x-h-field-description id="one">Hint</p>');
    focus($('input'));
    expect(described()).toBe('one');
    $('#one').id = 'two';
    await settle();
    expect(described()).toBe('two');
  });

  it('leaves out a part inside a hidden wrapper', () => {
    mount('<label x-h-label for="a">Name</label><input id="a" /><div style="display:none"><p x-h-field-description id="desc">Hint</p></div>');
    focus($('input'));
    expect(described()).toBe(null);
  });

  it('adds its ids again when the page rewrites aria-describedby', async () => {
    mount('<label x-h-label for="a">Name</label><input id="a" aria-describedby="one" /><p x-h-field-description id="desc">Hint</p>');
    focus($('input'));
    expect(described()).toBe('one desc');
    $('input').setAttribute('aria-describedby', 'two');
    await settle();
    expect(described()).toBe('two desc');
  });

  it('links a description to a control that is a button', () => {
    mount('<label x-h-label for="a">Fruit</label><button type="button" id="a" role="combobox">Pick</button><p x-h-field-description id="desc">Hint</p>');
    focus($('button'));
    expect(described('button')).toBe('desc');
  });

  it('writes no aria-invalid and leaves one set by script in place', async () => {
    mount('<label x-h-label for="a">Name</label><input id="a" required /><p x-h-field-error id="err">Required</p>');
    const input = $('input');
    vi.spyOn(input, 'matches').mockImplementation((selector) => selector === ':user-invalid');
    focus(input);
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    input.setAttribute('aria-invalid', 'true');
    await settle();
    focus(input);
    expect(input.getAttribute('aria-invalid')).toBe('true');
  });

  it('watches the box of a description and an error, and stops when one leaves', () => {
    const observe = vi.spyOn(ResizeObserver.prototype, 'observe');
    const unobserve = vi.spyOn(ResizeObserver.prototype, 'unobserve');
    mount('<label x-h-label for="a">Name</label><input id="a" /><p x-h-field-error id="err">Required</p><p x-h-field-description id="desc">Hint</p>');
    expect(observe.mock.calls.map(([part]) => part.id)).toEqual(['err', 'desc']);
    destroy($('#err'));
    expect(unobserve.mock.calls.map(([part]) => part.id)).toEqual(['err']);
  });

  it('observes nothing until a description or an error registers', () => {
    const observe = vi.spyOn(MutationObserver.prototype, 'observe');
    mount('<label x-h-label for="a">Name</label><input id="a" />');
    const listened = vi.spyOn(field, 'addEventListener');
    expect(observe).not.toHaveBeenCalled();
    add('<p x-h-field-description id="desc">Hint</p>');
    add('<p x-h-field-error id="err">Required</p>');
    expect(observe).toHaveBeenCalledTimes(1);
    expect(listened.mock.calls.map(([type]) => type)).toEqual(['focusin']);
  });

  it('runs no second pass after its own writes', async () => {
    mount('<label x-h-label for="a">Name</label><input id="a" /><p x-h-field-description>Hint</p>');
    const passes = vi.spyOn($('[data-slot=field-description]'), 'checkVisibility');
    await settle();
    expect(described()).toMatch(/^hfp/);
    expect(passes).toHaveBeenCalledTimes(1);
    await settle();
    expect(passes).toHaveBeenCalledTimes(1);
  });

  it('removes its listener and disconnects its observers on cleanup', () => {
    const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect');
    const boxesDisconnect = vi.spyOn(ResizeObserver.prototype, 'disconnect');
    mount('<label x-h-label for="a">Name</label><input id="a" /><p x-h-field-description id="desc">Hint</p>');
    const removed = vi.spyOn(field, 'removeEventListener');
    mounted.get(field).ctx.cleanup.mock.calls[0][0]();
    expect(removed.mock.calls.map(([type]) => type)).toEqual(['focusin']);
    expect(disconnect).toHaveBeenCalled();
    expect(boxesDisconnect).toHaveBeenCalled();
    focus($('input'));
    expect(described()).toBe(null);
    // The parts are torn down after their field.
    expect(() => destroy($('#desc'))).not.toThrow();
  });

  // A select, an OTP and a range hide their native input and register the
  // elements that stand in for it, as src/common/stand-in.js does for them.
  describe('with a control that hides its native input', () => {
    const standIn = (targets) => {
      const control = { targets: typeof targets === 'function' ? targets : () => targets, label: vi.fn() };
      field._h_field.register('control', control);
      return control;
    };
    const told = (control) => control.label.mock.calls.at(-1)[0];

    it('links the elements a control registers when the label points to none', async () => {
      mount('<label x-h-label>Fruit</label><button type="button" id="t">Pick</button><p x-h-field-description id="desc">Hint</p>');
      standIn([$('#t')]);
      await settle();
      expect(described('#t')).toBe('desc');
    });

    it('links the elements of every registered control, and leaves the others linked when one unregisters', async () => {
      mount('<label x-h-label>Quiet hours</label><button type="button" id="from">From</button><button type="button" id="to">To</button><p x-h-field-description id="desc">Hint</p>');
      const from = standIn([$('#from')]);
      standIn([$('#to')]);
      await settle();
      expect(described('#from')).toBe('desc');
      expect(described('#to')).toBe('desc');

      field._h_field.unregister('control', from);
      await settle();
      expect(described('#from')).toBe(null);
      expect(described('#to')).toBe('desc');
    });

    it('keeps to the control the label points to when another one is registered beside it', async () => {
      mount('<label x-h-label for="a">Phone</label><button type="button" id="t">Country</button><input id="a" /><p x-h-field-description id="desc">Hint</p>');
      standIn([$('#t')]);
      await settle();
      expect(described('#a')).toBe('desc');
      expect(described('#t')).toBe(null);
    });

    it('falls back to the registered elements when the label points to the hidden native input', async () => {
      mount('<label x-h-label for="a">Fruit</label><input id="a" aria-hidden="true" tabindex="-1" /><button type="button" id="t">Pick</button><p x-h-field-description id="desc">Hint</p>');
      standIn([$('#t')]);
      await settle();
      expect(described('#t')).toBe('desc');
      expect(described('#a')).toBe(null);
    });

    it('updates at once when focus lands on a registered element', () => {
      mount('<label x-h-label>Fruit</label><button type="button" id="t">Pick</button><button type="button" id="other">Other</button><p x-h-field-description id="desc">Hint</p>');
      standIn([$('#t')]);
      focus($('#other'));
      expect(described('#t')).toBe(null);
      focus($('#t'));
      expect(described('#t')).toBe('desc');
    });

    it('unlinks an element that leaves the list of a control', () => {
      mount('<label x-h-label>Code</label><input id="one" /><input id="two" /><p x-h-field-description id="desc">Hint</p>');
      const cells = [$('#one'), $('#two')];
      standIn(() => cells);
      focus($('#one'));
      expect(described('#two')).toBe('desc');
      cells.pop();
      focus($('#one'));
      expect(described('#one')).toBe('desc');
      expect(described('#two')).toBe(null);
    });

    it('runs a pass when an aria-invalid inside it changes', async () => {
      mount('<label x-h-label>Code</label><input id="one" /><input id="two" /><p x-h-field-description id="desc">Hint</p>');
      const [one, two] = [$('#one'), $('#two')];
      // An OTP names every cell while it is invalid.
      standIn(() => (two.getAttribute('aria-invalid') === 'true' ? [one, two] : [one]));
      await settle();
      expect(described('#two')).toBe(null);
      two.setAttribute('aria-invalid', 'true');
      await settle();
      expect(described('#two')).toBe('desc');
    });

    it('tells a control the label it holds when the control registers after it', () => {
      mount('<label x-h-label>Fruit</label><button type="button" id="t">Pick</button>');
      const control = standIn([$('#t')]);
      expect(told(control)).toBe($('label'));
    });

    it('tells every control the label that registers after them, and when it leaves', () => {
      mount('<button type="button" id="from">From</button><button type="button" id="to">To</button>');
      const from = standIn([$('#from')]);
      const to = standIn([$('#to')]);
      expect(told(from)).toBe(undefined);

      const label = add('<label x-h-label>Quiet hours</label>');
      expect(told(from)).toBe(label);
      expect(told(to)).toBe(label);

      destroy(label);
      expect(told(from)).toBe(undefined);
      expect(told(to)).toBe(undefined);
    });

    it('tells a control the label an x-if swaps in when the one it replaces unregisters afterwards', () => {
      mount('<label x-h-label id="short">Size</label><button type="button" id="t">Pick</button>');
      const control = standIn([$('#t')]);
      const long = add('<label x-h-label id="long">Font size</label>', $('#t'));
      expect(told(control)).toBe(long);
      destroy($('#short'));
      expect(told(control)).toBe(long);
    });

    it('observes nothing for a control alone', () => {
      const observe = vi.spyOn(MutationObserver.prototype, 'observe');
      mount('<label x-h-label>Fruit</label><button type="button" id="t">Pick</button>');
      const listened = vi.spyOn(field, 'addEventListener');
      standIn([$('#t')]);
      expect(observe).not.toHaveBeenCalled();
      expect(listened).not.toHaveBeenCalled();
    });
  });
});

describe('h-field-content', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('div');
  });

  it('adds base classes', () => {
    mountDirective(fieldsetPlugin, 'h-field-content', el);
    expect(el.classList.contains('vbox')).toBe(true);
    expect(el.classList.contains('flex-1')).toBe(true);
    expect(el.classList.contains('gap-1.5')).toBe(true);
  });

  it('sets data-slot="field-content"', () => {
    mountDirective(fieldsetPlugin, 'h-field-content', el);
    expect(el.getAttribute('data-slot')).toBe('field-content');
  });
});

describe('h-field-title', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('div');
  });

  it('adds flex and text-sm', () => {
    mountDirective(fieldsetPlugin, 'h-field-title', el);
    expect(el.classList.contains('flex')).toBe(true);
    expect(el.classList.contains('text-sm')).toBe(true);
    expect(el.classList.contains('font-medium')).toBe(true);
  });

  it('sets data-slot="field-title"', () => {
    mountDirective(fieldsetPlugin, 'h-field-title', el);
    expect(el.getAttribute('data-slot')).toBe('field-title');
  });
});

describe('h-field-description', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('p');
  });

  it('adds base classes', () => {
    mountDirective(fieldsetPlugin, 'h-field-description', el);
    expect(el.classList.contains('text-muted-foreground')).toBe(true);
    expect(el.classList.contains('text-sm')).toBe(true);
    expect(el.classList.contains('font-normal')).toBe(true);
  });

  it('sets data-slot="field-description"', () => {
    mountDirective(fieldsetPlugin, 'h-field-description', el);
    expect(el.getAttribute('data-slot')).toBe('field-description');
  });

  it('balances its lines only in a horizontal field', () => {
    mountDirective(fieldsetPlugin, 'h-field-description', el);
    expect(el.classList.contains('group-data-[orientation=horizontal]/field:text-balance')).toBe(true);
    expect([...el.classList].some((cls) => cls.startsWith('group-has-[[data-orientation'))).toBe(false);
  });

  it('adds deferred + immediate hide-on-error classes when data-hide-on-error="true"', () => {
    el.setAttribute('data-hide-on-error', 'true');
    mountDirective(fieldsetPlugin, 'h-field-description', el);
    expect(el.classList.contains('group-has-[input:user-invalid]/field:hidden')).toBe(true);
    expect(el.classList.contains('[[data-validate=immediate]_&]:group-has-[input:invalid]/field:hidden')).toBe(true);
    expect(el.classList.contains('group-has-[input:invalid]/field:hidden')).toBe(false);
    expect(el.classList.contains('group-has-[[aria-invalid=true]]/field:hidden')).toBe(true);
  });

  it('registers with its field and unregisters on cleanup', () => {
    const field = document.createElement('div');
    field._h_field = { register: vi.fn(), unregister: vi.fn() };
    field.append(el);
    const { ctx } = mountDirective(fieldsetPlugin, 'h-field-description', el);
    expect(field._h_field.register).toHaveBeenCalledWith('description', el);
    ctx.cleanup.mock.calls[0][0]();
    expect(field._h_field.unregister).toHaveBeenCalledWith('description', el);
  });

  it('registers nowhere outside a field', () => {
    const { ctx } = mountDirective(fieldsetPlugin, 'h-field-description', el);
    expect(ctx.cleanup).not.toHaveBeenCalled();
    expect(el.hasAttribute('id')).toBe(false);
  });
});

describe('h-field-error', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('p');
  });

  it('adds hidden and text-negative classes', () => {
    mountDirective(fieldsetPlugin, 'h-field-error', el);
    expect(el.classList.contains('hidden')).toBe(true);
    expect(el.classList.contains('text-negative')).toBe(true);
    expect(el.classList.contains('text-sm')).toBe(true);
  });

  it('sets data-slot="field-error"', () => {
    mountDirective(fieldsetPlugin, 'h-field-error', el);
    expect(el.getAttribute('data-slot')).toBe('field-error');
  });

  it('balances its lines only in a horizontal field', () => {
    mountDirective(fieldsetPlugin, 'h-field-error', el);
    expect(el.classList.contains('group-data-[orientation=horizontal]/field:text-balance')).toBe(true);
    expect([...el.classList].some((cls) => cls.startsWith('group-has-[[data-orientation'))).toBe(false);
  });

  it('adds deferred + immediate block classes for invalid states', () => {
    mountDirective(fieldsetPlugin, 'h-field-error', el);
    // deferred (default) shows the error after interaction/submit
    expect(el.classList.contains('group-has-[input:user-invalid]/field:block')).toBe(true);
    // immediate opt-in, gated by a data-validate="immediate" ancestor
    expect(el.classList.contains('[[data-validate=immediate]_&]:group-has-[input:invalid]/field:block')).toBe(true);
    // the bare on-load :invalid variant is gone
    expect(el.classList.contains('group-has-[input:invalid]/field:block')).toBe(false);
    // aria-invalid (explicit) is unchanged
    expect(el.classList.contains('group-has-[[aria-invalid=true]]/field:block')).toBe(true);
  });

  it('registers with its field and unregisters on cleanup', () => {
    const field = document.createElement('div');
    field._h_field = { register: vi.fn(), unregister: vi.fn() };
    field.append(el);
    const { ctx } = mountDirective(fieldsetPlugin, 'h-field-error', el);
    expect(field._h_field.register).toHaveBeenCalledWith('error', el);
    ctx.cleanup.mock.calls[0][0]();
    expect(field._h_field.unregister).toHaveBeenCalledWith('error', el);
  });

  it('registers nowhere outside a field', () => {
    const { ctx } = mountDirective(fieldsetPlugin, 'h-field-error', el);
    expect(ctx.cleanup).not.toHaveBeenCalled();
    expect(el.hasAttribute('id')).toBe(false);
  });
});

describe('h-fieldset-error', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('p');
  });

  it('sets data-slot="fieldset-error"', () => {
    mountDirective(fieldsetPlugin, 'h-fieldset-error', el);
    expect(el.getAttribute('data-slot')).toBe('fieldset-error');
  });

  it('is shown without depending on a field or an invalid control', () => {
    mountDirective(fieldsetPlugin, 'h-fieldset-error', el);
    expect(el.classList.contains('text-negative')).toBe(true);
    expect(el.classList.contains('text-sm')).toBe(true);
    expect(el.classList.contains('hidden')).toBe(false);
  });

  it('sets role="alert" by default', () => {
    mountDirective(fieldsetPlugin, 'h-fieldset-error', el);
    expect(el.getAttribute('role')).toBe('alert');
  });

  it('keeps a role set by the author', () => {
    el.setAttribute('role', 'status');
    mountDirective(fieldsetPlugin, 'h-fieldset-error', el);
    expect(el.getAttribute('role')).toBe('status');
  });
});
