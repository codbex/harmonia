import { findAncestorState } from '../common/ancestor';
import { rejectModelEventModifiers } from '../common/model';
import { disabledControlClasses } from '../common/shared-classes';
import { ChevronLeft, ChevronRight, createSvg } from './../common/icons';

// Whether focus is in `el`, read from the root `el` lives in.
// That root names the host of a shadow root that holds focus, so a web component in a slide counts.
const holdsFocus = (el) => el.contains(el.getRootNode().activeElement);

export default function (Alpine) {
  Alpine.directive('h-carousel', (el, { original }, { cleanup, effect, Alpine }) => {
    rejectModelEventModifiers(Alpine, el, original);
    el.classList.add('relative', 'overflow-hidden', 'outline-ring/50', 'focus-outline');
    el.setAttribute('data-slot', 'carousel');
    el.setAttribute('role', 'region');
    if (!el.hasAttribute('aria-roledescription')) el.setAttribute('aria-roledescription', 'carousel');
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
    if (!el.hasAttribute('aria-label') && !el.hasAttribute('aria-labelledby')) {
      el.setAttribute('aria-label', 'Carousel');
    }

    const loop = el.getAttribute('data-loop') !== 'false';
    const autoplay = el.hasAttribute('data-autoplay');
    const interval = Number(el.getAttribute('data-interval')) || 5000;
    // x-model is wired before this directive runs, so it is known here.
    const model = Object.prototype.hasOwnProperty.call(el, '_x_model') ? el._x_model : null;
    // Mirrors the model, so the carousel's own writes are not read back as requests.
    let modelIndex = model?.get();
    const start = Number.isInteger(modelIndex) ? modelIndex : Number(el.getAttribute('data-start')) || 0;

    // `instant` is set when the shown slide only changed its index, so the track
    // moves there without sliding past the other slides. It starts set, so a
    // carousel that starts on a later slide does not slide to it on load.
    // `itemLabel` is the template the slides are named with. It lives on the root, so a change reaches every slide.
    const state = Alpine.reactive({ active: start, count: 0, slides: [], instant: true, itemLabel: el.getAttribute('data-item-label') || '{index} of {count}' });
    el._h_carousel = state;
    // A bound label that changes later, on a language switch, is applied immediately.
    const labelObserver = new MutationObserver(() => {
      state.itemLabel = el.getAttribute('data-item-label') || '{index} of {count}';
    });
    labelObserver.observe(el, { attributes: true, attributeFilter: ['data-item-label'] });

    let timer;
    let hovered = false;

    // Slides register themselves rather than being queried, so the set is never
    // read mid-render. Registration is in mount order, which x-for and later
    // insertions make differ from the order on the page, so it is sorted on publish.
    const registered = [];
    // Only plain arrays are read here, since a slide registers from inside the
    // x-for effect, which would otherwise track the carousel's state.
    let published = [];
    // The slide on screen. The carousel stays on it when other slides come, go or move.
    let current;
    // An index the model asked for. It is applied with the slides, since a page
    // may replace its list and set the index in the same tick.
    let requested = null;
    let reconcileQueued = false;
    // The slides unregister as the carousel is torn down, and the reconcile
    // they queue must not move a carousel that is gone or write to its model.
    let destroyed = false;

    function orderedSlides() {
      return [...registered].sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    }

    function publish() {
      const ordered = orderedSlides();
      if (ordered.length === published.length && ordered.every((slide, i) => slide === published[i])) return false;
      published = ordered;
      state.slides = ordered;
      state.count = ordered.length;
      return true;
    }

    function announce(target) {
      if (model) {
        modelIndex = target;
        model.set(target);
      }
      el.dispatchEvent(new CustomEvent('change', { detail: { value: target } }));
    }

    function clamp(i) {
      return Math.max(0, Math.min(i, published.length - 1));
    }

    // The model moves the carousel straight to its slide, without the slide
    // animation and without a change event, as the page already knows the index.
    function applyRequested() {
      const asked = requested;
      requested = null;
      // Without slides it waits like data-start, and is clamped once they arrive.
      if (!published.length) {
        state.active = asked;
        return;
      }
      const target = clamp(asked);
      current = published[target];
      if (target !== asked) {
        modelIndex = target;
        model.set(target);
      }
      if (target === state.active) return;
      state.instant = true;
      state.active = target;
      restartAutoplay();
    }

    // An x-for pass removes and adds its slides one at a time, so the active
    // slide is settled once, after the whole pass.
    function reconcile() {
      reconcileQueued = false;
      if (destroyed) return;
      // A pass can move slides after its last add or remove.
      publish();
      if (requested !== null) {
        applyRequested();
        return;
      }
      const shown = current;
      const index = published.indexOf(shown);
      const target = index !== -1 ? index : clamp(state.active);
      current = published[target];
      if (target === state.active) return;
      // The track slides only away from a slide that was on screen.
      state.instant = index !== -1 || shown === undefined;
      state.active = target;
      announce(target);
    }

    function queueReconcile() {
      if (reconcileQueued) return;
      reconcileQueued = true;
      queueMicrotask(reconcile);
    }

    function syncSlides() {
      if (publish()) queueReconcile();
    }

    state.register = (slide) => {
      registered.push(slide);
      syncSlides();
    };
    state.unregister = (slide) => {
      const index = registered.indexOf(slide);
      if (index !== -1) registered.splice(index, 1);
      syncSlides();
    };

    // x-for moves a keyed slide without initializing it again, so a reordered list shows only in the DOM.
    const observer = new MutationObserver(syncSlides);
    observer.observe(el, { childList: true, subtree: true });

    function tick() {
      // Focus inside holds the slide, whatever the pointer does meanwhile.
      // It is read here and not kept in a flag, since Firefox and WebKit send no `focusout` for a focused control that is removed with its slide.
      if (holdsFocus(el)) return;
      if (!loop && state.active >= state.count - 1) {
        clearInterval(timer);
        return;
      }
      state.goTo(state.active + 1);
    }

    function restartAutoplay() {
      clearInterval(timer);
      if (autoplay && !hovered && state.count > 1) {
        timer = setInterval(tick, interval);
      }
    }

    state.goTo = (i) => {
      const n = state.count;
      if (n === 0) return;
      const target = loop ? ((i % n) + n) % n : Math.max(0, Math.min(i, n - 1));
      current = published[target];
      if (target !== state.active) {
        state.instant = false;
        state.active = target;
        announce(target);
      }
      restartAutoplay();
    };
    state.next = () => state.goTo(state.active + 1);
    state.prev = () => state.goTo(state.active - 1);

    const onKeydown = (event) => {
      // Keys pressed inside a slide belong to its content, such as a text field.
      const slide = event.target.closest('[data-slot=carousel-item]');
      if (slide && el.contains(slide)) return;
      switch (event.key) {
        case 'ArrowLeft':
          event.preventDefault();
          state.prev();
          break;
        case 'ArrowRight':
          event.preventDefault();
          state.next();
          break;
        case 'Home':
          event.preventDefault();
          state.goTo(0);
          break;
        case 'End':
          event.preventDefault();
          state.goTo(state.count - 1);
          break;
        default:
          break;
      }
    };

    const onEnter = () => {
      hovered = true;
      clearInterval(timer);
    };
    const onLeave = () => {
      hovered = false;
      restartAutoplay();
    };
    // A whole interval passes after focus has left, as it does after the pointer has.
    const onFocusOut = () => restartAutoplay();

    el.addEventListener('keydown', onKeydown);
    el.addEventListener('mouseenter', onEnter);
    el.addEventListener('mouseleave', onLeave);
    el.addEventListener('focusout', onFocusOut);

    // Start (or restart) autoplay once the slides have registered and bumped the count.
    effect(() => {
      const _count = state.count;
      restartAutoplay();
    });

    // Alpine's own x-model listener takes an input event that bubbles up from a
    // field inside a slide for a new value and writes the field's text over the
    // index. It was added first, so this one runs after it and puts the value back.
    const onInput = (event) => {
      if (event.target !== el) model.set(modelIndex);
    };

    // Reads only the model. A value written from inside an effect would be lost,
    // so the request is applied in the reconcile microtask. The mirror keeps the
    // last whole number, which is what the input listener above puts back.
    if (model) {
      effect(() => {
        const value = model.get();
        if (!Number.isInteger(value) || value === modelIndex) return;
        modelIndex = value;
        requested = value;
        queueReconcile();
      });
      el.addEventListener('input', onInput);
    }

    cleanup(() => {
      destroyed = true;
      clearInterval(timer);
      observer.disconnect();
      labelObserver.disconnect();
      el.removeEventListener('input', onInput);
      el.removeEventListener('keydown', onKeydown);
      el.removeEventListener('mouseenter', onEnter);
      el.removeEventListener('mouseleave', onLeave);
      el.removeEventListener('focusout', onFocusOut);
    });
  });

  Alpine.directive('h-carousel-content', (el, { original }, { effect, Alpine }) => {
    const root = findAncestorState(Alpine, el, '_h_carousel');
    if (!root) throw new Error(`${original} must be inside a carousel`);

    el.classList.add('flex', 'transition-transform', 'duration-500', 'ease-out', 'motion-reduce:transition-none');
    el.setAttribute('data-slot', 'carousel-content');

    effect(() => {
      const { active, instant } = root._h_carousel;
      if (instant) el.style.transition = 'none';
      el.style.transform = `translateX(-${active * 100}%)`;
      if (instant) {
        // Commits the move before the transition comes back.
        el.offsetHeight;
        el.style.transition = '';
      }
    });
  });

  Alpine.directive('h-carousel-item', (el, { original }, { effect, cleanup, Alpine }) => {
    const root = findAncestorState(Alpine, el, '_h_carousel');
    if (!root) throw new Error(`${original} must be inside a carousel`);

    root._h_carousel.register(el);

    el.classList.add('relative', 'w-full', 'shrink-0', 'grow-0', 'basis-full', 'min-w-0');
    el.setAttribute('data-slot', 'carousel-item');
    el.setAttribute('role', 'group');
    if (!el.hasAttribute('aria-roledescription')) el.setAttribute('aria-roledescription', 'slide');

    // One template for the whole carousel, so it lives on the root rather than
    // on every slide. An aria-label written on the slide itself still wins.
    const hasLabel = el.hasAttribute('aria-label');

    effect(() => {
      const { active, count, slides, itemLabel } = root._h_carousel;
      const index = slides.indexOf(el);
      const isActive = active === index;
      el.setAttribute('aria-hidden', String(!isActive));
      // Focus left in a slide that goes inert would drop to the page, so it moves to the carousel.
      if (!isActive && holdsFocus(el)) root.focus({ preventScroll: true });
      // Keeps Tab out of a slide that is off screen, which would scroll the carousel to it.
      el.toggleAttribute('inert', !isActive);
      el.setAttribute('data-active', String(isActive));
      // The count and the order change as slides come, go and move, so the
      // label is rebuilt on every run rather than substituted once.
      if (!hasLabel) el.setAttribute('aria-label', itemLabel.replace('{index}', String(index + 1)).replace('{count}', String(count)));
    });

    cleanup(() => root._h_carousel.unregister(el));
  });

  Alpine.directive('h-carousel-control', (el, { modifiers, original }, { effect, cleanup, Alpine }) => {
    const root = findAncestorState(Alpine, el, '_h_carousel');
    if (!root) throw new Error(`${original} must be inside a carousel`);

    const isPrev = modifiers.includes('previous');
    const loop = el.closest('[data-slot=carousel]')?.getAttribute('data-loop') !== 'false';

    el.classList.add(
      'absolute',
      'top-1/2',
      '-translate-y-1/2',
      'z-10',
      'flex',
      'size-9',
      'items-center',
      'justify-center',
      'rounded-full',
      'shadow-button',
      'bg-background/70',
      'text-foreground',
      'cursor-pointer',
      'hover:bg-background',
      'outline-ring/50',
      'focus-outline',
      ...disabledControlClasses,
      'svg-defaults',
      isPrev ? 'left-4' : 'right-4'
    );
    if (el.tagName === 'BUTTON' && !el.hasAttribute('type')) el.setAttribute('type', 'button');
    el.setAttribute('data-slot', 'carousel-control');

    if (!el.hasChildNodes()) {
      el.appendChild(
        createSvg({
          icon: isPrev ? ChevronLeft : ChevronRight,
          classes: 'size-4',
          attrs: { 'aria-hidden': true, role: 'presentation' },
        })
      );
    }

    if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', isPrev ? 'Previous slide' : 'Next slide');

    const handler = () => root._h_carousel[isPrev ? 'prev' : 'next']();
    el.addEventListener('click', handler);

    if (!loop) {
      effect(() => {
        const { active, count } = root._h_carousel;
        const atEnd = isPrev ? active <= 0 : active >= count - 1;
        el.disabled = atEnd;
        el.setAttribute('aria-disabled', String(atEnd));
      });
    }

    cleanup(() => {
      el.removeEventListener('click', handler);
    });
  });

  Alpine.directive('h-carousel-indicators', (el, { original }, { effect, cleanup, Alpine }) => {
    const root = findAncestorState(Alpine, el, '_h_carousel');
    if (!root) throw new Error(`${original} must be inside a carousel`);

    el.classList.add('absolute', 'bottom-3', 'left-1/2', '-translate-x-1/2', 'z-10', 'flex', 'gap-2');
    el.setAttribute('data-slot', 'carousel-indicators');
    el.setAttribute('role', 'group');
    if (!el.hasAttribute('aria-label') && !el.hasAttribute('aria-labelledby')) {
      el.setAttribute('aria-label', 'Choose slide');
    }

    const slideLabel = () => el.getAttribute('data-slide-label') || 'Slide';

    let dots = [];
    const handlers = [];

    // A bound label that changes later, on a language switch, is applied immediately.
    const labelObserver = new MutationObserver(() => dots.forEach((btn, i) => btn.setAttribute('aria-label', `${slideLabel()} ${i + 1}`)));
    labelObserver.observe(el, { attributes: true, attributeFilter: ['data-slide-label'] });

    function clearHandlers() {
      handlers.forEach(({ btn, fn }) => btn.removeEventListener('click', fn));
      handlers.length = 0;
    }

    effect(() => {
      const count = root._h_carousel.count;
      const active = root._h_carousel.active;

      if (dots.length !== count) {
        clearHandlers();
        el.replaceChildren();
        dots = [];
        for (let i = 0; i < count; i++) {
          const btn = document.createElement('button');
          btn.setAttribute('type', 'button');
          btn.classList.add('size-3', 'rounded-full', 'shadow-xs', 'cursor-pointer', 'transition-colors', 'motion-reduce:transition-none', 'outline-ring/50', 'focus-outline');
          btn.setAttribute('aria-label', `${slideLabel()} ${i + 1}`);
          const fn = () => root._h_carousel.goTo(i);
          btn.addEventListener('click', fn);
          handlers.push({ btn, fn });
          el.appendChild(btn);
          dots.push(btn);
        }
      }

      dots.forEach((btn, i) => {
        const isActive = i === active;
        btn.classList.toggle('bg-primary', isActive);
        btn.classList.toggle('bg-background/70', !isActive);
        if (isActive) btn.setAttribute('aria-current', 'true');
        else btn.removeAttribute('aria-current');
      });
    });

    cleanup(() => {
      labelObserver.disconnect();
      clearHandlers();
    });
  });
}
