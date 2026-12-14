import { findAncestorState } from '../common/ancestor';
import uuidv4 from '../utils/uuid';

export default function (Alpine) {
  Alpine.directive('h-fieldset', (el) => {
    el.classList.add('vbox', 'gap-6');
    el.setAttribute('data-slot', 'fieldset');
  });

  Alpine.directive('h-legend', (el, { modifiers }) => {
    el.classList.add('mb-3', 'font-medium', modifiers.includes('label') ? 'text-sm' : 'text-base');
    el.setAttribute('data-slot', 'legend');
  });

  Alpine.directive('h-field-group', (el) => {
    el.classList.add('group/field-group', '@container/field-group', 'vbox', 'w-full', 'gap-4', 'data-[type=checkbox]:gap-3', 'data-[type=radio]:gap-3', '[&>[data-slot=field-group]]:gap-4');
    el.setAttribute('data-slot', 'field-group');
  });

  Alpine.directive('h-field', (el, _, { cleanup }) => {
    el.classList.add(
      'group/field',
      'w-full',
      'gap-3',
      'has-[[aria-invalid=true]]:text-negative',
      'has-[input:user-invalid]:text-negative',
      'has-[textarea:user-invalid]:text-negative',
      '[[data-validate=immediate]_&:has(input:invalid)]:text-negative',
      '[[data-validate=immediate]_&:has(textarea:invalid)]:text-negative',
      // The two classes above read the attribute on an ancestor only. These two read it on the field itself.
      'data-[validate=immediate]:has-[input:invalid]:text-negative',
      'data-[validate=immediate]:has-[textarea:invalid]:text-negative'
    );
    switch (el.getAttribute('data-orientation')) {
      case 'horizontal':
        el.classList.add(
          'hbox',
          'items-center',
          '[&>[data-slot=field-label]]:flex-auto',
          'has-[>[data-slot=field-content]]:items-start',
          'has-[>[data-slot=field-error]]:grid',
          'has-[>[data-slot=field-description]]:grid',
          'has-[>[data-slot=field-error]]:grid-cols-[auto_1fr]',
          'has-[>[data-slot=field-description]]:grid-cols-[auto_1fr]',
          '[&>[data-slot=field-error]]:col-start-2',
          '[&>[data-slot=field-description]]:col-start-2'
        );
        break;
      case 'responsive':
        el.classList.add(
          'vbox',
          '[&>*:not([data-slot=field-label],[data-slot=checkbox],[data-slot=radio],[data-slot=switch],[data-slot=range][data-orientation=vertical])]:w-full',
          '[&>.sr-only]:w-auto',
          '@md/field-group:flex-row',
          '@md/field-group:items-center',
          '@md/field-group:[&>*]:w-auto',
          '@md/field-group:[&>[data-slot=field-label]]:flex-auto',
          '@md/field-group:has-[>[data-slot=field-content]]:items-start',
          '@md/field-group:has-[>[data-slot=field-error]]:grid',
          '@md/field-group:has-[>[data-slot=field-description]]:grid',
          '@md/field-group:has-[>[data-slot=field-error]]:grid-cols-[auto_1fr]',
          '@md/field-group:has-[>[data-slot=field-description]]:grid-cols-[auto_1fr]',
          '@md/field-group:[&>[data-slot=field-error]]:col-start-2',
          '@md/field-group:[&>[data-slot=field-description]]:col-start-2'
        );
        break;
      default:
        el.classList.add('vbox', '[&>*:not([data-slot=checkbox],[data-slot=radio],[data-slot=switch],[data-slot=range][data-orientation=vertical])]:w-full', '[&>.sr-only]:w-auto');
    }
    el.setAttribute('role', 'group');
    el.setAttribute('data-slot', 'field');

    const parts = { label: undefined, description: undefined, error: undefined };
    // The controls that hide their native input (a select, an OTP, a range). A field can hold several under one label.
    const standIns = new Set();
    // Every part id the field has linked, so one that changed, or whose part left, is unlinked.
    const known = new Set();
    // The elements the field last wrote to.
    let linked = [];
    let frame = 0;
    // A field with no description and no error has nothing to link, so it observes nothing.
    let observing = false;

    function tellLabel() {
      for (const control of standIns) control.label(parts.label);
    }

    // The elements that take the description and the error.
    function controls() {
      // Read on every pass rather than kept, since the id the label points to can be bound and change.
      const target = parts.label?.control;
      if (target && el.contains(target) && target.getAttribute('aria-hidden') !== 'true') return [target];
      // The label points nowhere, or at a hidden native input, so the elements that stand in for such inputs take over.
      return [...standIns].flatMap((control) => control.targets());
    }

    // Sets the field's part ids on a control. IDs the page or another component put there are kept.
    function link(control, ids) {
      const current = control.getAttribute('aria-describedby') || '';
      const kept = current.split(/\s+/).filter((id) => id && !known.has(id));
      const value = [...kept, ...ids].join(' ');
      if (value === current) return;
      if (value) control.setAttribute('aria-describedby', value);
      else control.removeAttribute('aria-describedby');
    }

    function update() {
      const current = controls();
      // An element the field no longer describes gives back what the field wrote.
      for (const control of linked) {
        if (!current.includes(control)) link(control, []);
      }
      linked = current;
      if (current.length) {
        const described = [parts.description, parts.error].filter(Boolean);
        for (const part of described) {
          if (!part.id) part.id = `hfp${uuidv4()}`;
          known.add(part.id);
        }
        // A hidden element referenced by aria-describedby still feeds the accessible description, so a hidden part is unlinked rather than left in place.
        // An environment without checkVisibility (such as a test DOM) takes every part as shown.
        const shown = described
          .filter((part) => part.checkVisibility?.() ?? true)
          .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
          .map((part) => part.id);
        for (const control of current) link(control, shown);
      }
      // The field's own writes need no second pass.
      observer.takeRecords();
    }

    function schedule() {
      if (frame || !observing) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        update();
      });
    }

    // What shows or hides a part is its CSS, driven by states that change nothing
    // in the DOM and often fire no event (:user-invalid, a class, a hidden wrapper),
    // so the boxes of the parts are watched, not the causes.
    const boxes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    // What is in the DOM: an id or a for that is bound and arrives or changes later,
    // a control mounted later, an aria-describedby the page rewrites, and an
    // aria-invalid, which decides how many cells of an OTP are described.
    const observer = new MutationObserver(schedule);
    // Synchronous, so the description is current when focus lands on the control.
    const onFocusIn = (event) => {
      if (controls().includes(event.target)) update();
    };

    el._h_field = {
      register(name, part) {
        if (name === 'control') {
          standIns.add(part);
          part.label(parts.label);
        } else if (name === 'label') {
          parts.label = part;
          tellLabel();
        } else {
          parts[name] = part;
          boxes?.observe(part);
          if (!observing) {
            observing = true;
            observer.observe(el, { subtree: true, childList: true, attributes: true, attributeFilter: ['id', 'for', 'aria-describedby', 'aria-invalid'] });
            el.addEventListener('focusin', onFocusIn);
          }
        }
        schedule();
      },
      unregister(name, part) {
        if (name === 'control') {
          standIns.delete(part);
        } else {
          if (name !== 'label') boxes?.unobserve(part);
          // A part that an x-if swaps in can register before the one it replaces unregisters.
          if (parts[name] !== part) return;
          parts[name] = undefined;
          if (name === 'label') tellLabel();
        }
        schedule();
      },
    };

    cleanup(() => {
      observing = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      boxes?.disconnect();
      el.removeEventListener('focusin', onFocusIn);
    });
  });

  Alpine.directive('h-field-content', (el) => {
    el.classList.add('group/field-content', 'vbox', 'flex-1', 'gap-1.5', 'leading-snug');
    el.setAttribute('data-slot', 'field-content');
  });

  // Deprecated in 3.8.0. Remove this directive in the next major version (4.0.0).
  Alpine.directive('h-field-title', (el) => {
    el.classList.add('flex', 'w-fit', 'items-center', 'gap-2', 'text-sm', 'leading-snug', 'font-medium', 'group-data-[disabled=true]/field:opacity-disabled');
    el.setAttribute('data-slot', 'field-title');
  });

  Alpine.directive('h-field-description', (el, _, { cleanup }) => {
    el.classList.add(
      'text-muted-foreground',
      'text-sm',
      'leading-normal',
      'font-normal',
      'group-data-[orientation=horizontal]/field:text-balance',
      'last:mt-0',
      'nth-last-2:-mt-1',
      '[&>a:hover]:text-primary',
      '[&>a]:underline',
      '[&>a]:underline-offset-4'
    );
    el.setAttribute('data-slot', 'field-description');

    if (el.getAttribute('data-hide-on-error') === 'true') {
      el.classList.add(
        '[[data-slot=field]_[aria-invalid=true]~&]:hidden',
        'group-has-[[aria-invalid=true]]/field:hidden',
        '[[data-slot=field]_input:user-invalid~&]:hidden',
        '[[data-slot=field]_textarea:user-invalid~&]:hidden',
        'group-has-[input:user-invalid]/field:hidden',
        'group-has-[textarea:user-invalid]/field:hidden',
        '[[data-validate=immediate]_[data-slot=field]_input:invalid~&]:hidden',
        '[[data-validate=immediate]_[data-slot=field]_textarea:invalid~&]:hidden',
        '[[data-validate=immediate]_&]:group-has-[input:invalid]/field:hidden',
        '[[data-validate=immediate]_&]:group-has-[textarea:invalid]/field:hidden'
      );
    }

    // A description also sits under a legend, outside any field.
    const field = findAncestorState(Alpine, el, '_h_field');
    if (field) {
      field._h_field.register('description', el);
      cleanup(() => field._h_field.unregister('description', el));
    }
  });

  Alpine.directive('h-field-error', (el, _, { cleanup }) => {
    el.classList.add(
      'hidden',
      '[[data-slot=field]_[aria-invalid=true]~&]:block',
      'group-has-[[aria-invalid=true]]/field:block',
      '[[data-slot=field]_input:user-invalid~&]:block',
      '[[data-slot=field]_textarea:user-invalid~&]:block',
      'group-has-[input:user-invalid]/field:block',
      'group-has-[textarea:user-invalid]/field:block',
      '[[data-validate=immediate]_[data-slot=field]_input:invalid~&]:block',
      '[[data-validate=immediate]_[data-slot=field]_textarea:invalid~&]:block',
      '[[data-validate=immediate]_&]:group-has-[input:invalid]/field:block',
      '[[data-validate=immediate]_&]:group-has-[textarea:invalid]/field:block',
      'text-negative',
      'text-sm',
      'leading-normal',
      'font-normal',
      'group-data-[orientation=horizontal]/field:text-balance'
    );
    el.setAttribute('data-slot', 'field-error');

    const field = findAncestorState(Alpine, el, '_h_field');
    if (field) {
      field._h_field.register('error', el);
      cleanup(() => field._h_field.unregister('error', el));
    }
  });

  Alpine.directive('h-fieldset-error', (el) => {
    el.classList.add('text-negative', 'text-sm', 'leading-normal', 'font-normal');
    el.setAttribute('data-slot', 'fieldset-error');
    if (!el.hasAttribute('role')) el.setAttribute('role', 'alert');
  });
}
