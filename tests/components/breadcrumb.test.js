import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import breadcrumbPlugin from '../../src/components/breadcrumb.js';
import { cleanupMounted, mountDirective, stubFrames } from '../test-utils.js';

// A breadcrumb without a variant fades its edges. A fade is set up and checked in a frame, which this runs.
let runFrames;

beforeEach(() => {
  ({ run: runFrames } = stubFrames());
});

afterEach(() => {
  // All fades share one frame, so a fade left over from one test would still wait in the next.
  cleanupMounted();
  vi.unstubAllGlobals();
});

describe('h-breadcrumb', () => {
  it('applies base classes', () => {
    const el = document.createElement('nav');
    mountDirective(breadcrumbPlugin, 'h-breadcrumb', el);
    expect(el.classList.contains('flex')).toBe(true);
    expect(el.classList.contains('items-center')).toBe(true);
    expect(el.classList.contains('rounded-control')).toBe(true);
    expect(el.classList.contains('text-sm')).toBe(true);
    expect(el.classList.contains('text-muted-foreground')).toBe(true);
  });

  it('applies p-1 and no variant or height classes by default', () => {
    const el = document.createElement('nav');
    mountDirective(breadcrumbPlugin, 'h-breadcrumb', el);
    expect(el.classList.contains('p-1')).toBe(true);
    expect(el.classList.contains('px-2')).toBe(false);
    expect(el.classList.contains('border')).toBe(false);
    expect(el.classList.contains('h-9')).toBe(false);
    expect(el.classList.contains('px-3')).toBe(false);
  });

  it('applies border and default size for outline variant', () => {
    const el = document.createElement('nav');
    el.setAttribute('data-variant', 'outline');
    mountDirective(breadcrumbPlugin, 'h-breadcrumb', el);
    expect(el.classList.contains('border')).toBe(true);
    expect(el.classList.contains('h-9')).toBe(true);
    expect(el.classList.contains('px-3')).toBe(true);
  });

  it('applies md size when data-size is md and variant is outline', () => {
    const el = document.createElement('nav');
    el.setAttribute('data-variant', 'outline');
    el.setAttribute('data-size', 'md');
    mountDirective(breadcrumbPlugin, 'h-breadcrumb', el);
    expect(el.classList.contains('h-8')).toBe(true);
    expect(el.classList.contains('px-2.5')).toBe(true);
    expect(el.classList.contains('h-9')).toBe(false);
  });

  it('applies sm size when data-size is sm and variant is outline', () => {
    const el = document.createElement('nav');
    el.setAttribute('data-variant', 'outline');
    el.setAttribute('data-size', 'sm');
    mountDirective(breadcrumbPlugin, 'h-breadcrumb', el);
    expect(el.classList.contains('h-6.5')).toBe(true);
    expect(el.classList.contains('px-2')).toBe(true);
    expect(el.classList.contains('h-9')).toBe(false);
  });

  it('applies only p-1 when data-size is set but no variant', () => {
    const el = document.createElement('nav');
    el.setAttribute('data-size', 'md');
    mountDirective(breadcrumbPlugin, 'h-breadcrumb', el);
    expect(el.classList.contains('p-1')).toBe(true);
    expect(el.classList.contains('px-2.5')).toBe(false);
    expect(el.classList.contains('h-8')).toBe(false);
    expect(el.classList.contains('h-9')).toBe(false);
  });

  it('sets role, aria-label, and data-slot attributes', () => {
    const el = document.createElement('nav');
    mountDirective(breadcrumbPlugin, 'h-breadcrumb', el);
    expect(el.getAttribute('role')).toBe('navigation');
    expect(el.getAttribute('aria-label')).toBe('breadcrumb');
    expect(el.getAttribute('data-slot')).toBe('breadcrumb');
  });

  it('lays out left to right even on a right-to-left page', () => {
    const el = document.createElement('nav');
    el.setAttribute('dir', 'rtl');
    mountDirective(breadcrumbPlugin, 'h-breadcrumb', el);
    expect(el.getAttribute('dir')).toBe('ltr');
  });

  it('keeps an author aria-label or aria-labelledby', () => {
    const named = document.createElement('nav');
    named.setAttribute('aria-label', 'Навигационна пътека');
    mountDirective(breadcrumbPlugin, 'h-breadcrumb', named);
    expect(named.getAttribute('aria-label')).toBe('Навигационна пътека');

    const labelled = document.createElement('nav');
    labelled.setAttribute('aria-labelledby', 'location-heading');
    mountDirective(breadcrumbPlugin, 'h-breadcrumb', labelled);
    expect(labelled.hasAttribute('aria-label')).toBe(false);
  });

  it('keeps the host on one line by default, so only the list wraps', () => {
    const el = document.createElement('nav');
    mountDirective(breadcrumbPlugin, 'h-breadcrumb', el);
    expect(el.classList.contains('flex-nowrap')).toBe(true);
    expect(el.classList.contains('flex-wrap')).toBe(false);
    expect(el.classList.contains('overflow-x-scroll')).toBe(false);
  });

  it('fades and clips its edges in the default variant', () => {
    const el = document.createElement('nav');
    mountDirective(breadcrumbPlugin, 'h-breadcrumb', el);
    runFrames();
    expect(el.classList.contains('before:sticky')).toBe(true);
    expect(el.classList.contains('after:sticky')).toBe(true);
    expect(el.classList.contains('[--fade-size:2rem]')).toBe(true);
    expect(el.classList.contains('overflow-hidden')).toBe(true);
  });

  it('fades without clipping when it scrolls', () => {
    const el = document.createElement('nav');
    el.setAttribute('data-overflow', 'scroll');
    mountDirective(breadcrumbPlugin, 'h-breadcrumb', el);
    runFrames();
    expect(el.classList.contains('before:sticky')).toBe(true);
    expect(el.classList.contains('overflow-hidden')).toBe(false);
  });

  it('neither fades nor clips in the outline variant', () => {
    const el = document.createElement('nav');
    el.setAttribute('data-variant', 'outline');
    mountDirective(breadcrumbPlugin, 'h-breadcrumb', el);
    expect(el.classList.contains('before:sticky')).toBe(false);
    expect(el.classList.contains('[--fade-size:2rem]')).toBe(false);
    expect(el.classList.contains('overflow-hidden')).toBe(false);
    expect(el.classList.contains('p-1')).toBe(false);
  });

  it('clips without fading in the outline variant that does not wrap', () => {
    const el = document.createElement('nav');
    el.setAttribute('data-variant', 'outline');
    el.setAttribute('data-overflow', 'nowrap');
    mountDirective(breadcrumbPlugin, 'h-breadcrumb', el);
    expect(el.classList.contains('overflow-hidden')).toBe(true);
    expect(el.classList.contains('before:sticky')).toBe(false);
    expect(el.classList.contains('p-1')).toBe(false);
  });

  it('drops the fade and the clip when the variant changes to outline', async () => {
    const el = document.createElement('nav');
    mountDirective(breadcrumbPlugin, 'h-breadcrumb', el);
    runFrames();
    expect(el.classList.contains('before:sticky')).toBe(true);
    expect(el.style.getPropertyValue('--h-fade-gap')).toBe('0rem');
    el.setAttribute('data-variant', 'outline');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(el.classList.contains('before:sticky')).toBe(false);
    expect(el.classList.contains('overflow-hidden')).toBe(false);
    expect(el.classList.contains('p-1')).toBe(false);
    expect(el.classList.contains('px-3')).toBe(true);
    expect(el.style.getPropertyValue('--h-fade-gap')).toBe('');
    el.removeAttribute('data-variant');
    await new Promise((resolve) => setTimeout(resolve, 0));
    runFrames();
    expect(el.classList.contains('before:sticky')).toBe(true);
    expect(el.classList.contains('overflow-hidden')).toBe(true);
  });

  it('shows the end fade only while items run past the end', () => {
    const el = document.createElement('nav');
    el.setAttribute('data-overflow', 'nowrap');
    Object.defineProperty(el, 'scrollWidth', { value: 500, configurable: true });
    Object.defineProperty(el, 'clientWidth', { value: 300, configurable: true });
    mountDirective(breadcrumbPlugin, 'h-breadcrumb', el);
    runFrames();
    expect(el.classList.contains('after:opacity-0')).toBe(false);
    expect(el.classList.contains('before:opacity-0')).toBe(true);
  });

  it('applies flex-nowrap and no scroll when data-overflow is nowrap', () => {
    const el = document.createElement('nav');
    el.setAttribute('data-overflow', 'nowrap');
    mountDirective(breadcrumbPlugin, 'h-breadcrumb', el);
    expect(el.classList.contains('flex-nowrap')).toBe(true);
    expect(el.classList.contains('flex-wrap')).toBe(false);
    expect(el.classList.contains('overflow-x-scroll')).toBe(false);
  });

  it('applies scroll classes when data-overflow is scroll', () => {
    const el = document.createElement('nav');
    el.setAttribute('data-overflow', 'scroll');
    mountDirective(breadcrumbPlugin, 'h-breadcrumb', el);
    expect(el.classList.contains('overflow-x-scroll')).toBe(true);
    expect(el.classList.contains('scrollbar-none')).toBe(true);
    expect(el.classList.contains('flex-wrap')).toBe(false);
  });

  describe('scroll mode resize behaviour', () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('registers resize and scroll listeners and cleans them up', () => {
      const addSpy = vi.spyOn(window, 'addEventListener');
      const removeSpy = vi.spyOn(window, 'removeEventListener');
      const addElSpy = vi.spyOn(HTMLElement.prototype, 'addEventListener');
      const removeElSpy = vi.spyOn(HTMLElement.prototype, 'removeEventListener');

      const el = document.createElement('nav');
      el.setAttribute('data-overflow', 'scroll');
      const { ctx } = mountDirective(breadcrumbPlugin, 'h-breadcrumb', el);

      expect(addSpy).toHaveBeenCalledWith('resize', expect.any(Function));
      expect(addElSpy).toHaveBeenCalledWith('scroll', expect.any(Function));

      for (const [cleanupFn] of ctx.cleanup.mock.calls) cleanupFn();

      // One for the scroll-to-end tracking, one for the edge fade, on the window and on the element alike.
      const addedResize = addSpy.mock.calls.filter(([event]) => event === 'resize').map(([, fn]) => fn);
      const removedResize = removeSpy.mock.calls.filter(([event]) => event === 'resize').map(([, fn]) => fn);
      expect(addedResize).toHaveLength(2);
      expect(removedResize).toEqual(expect.arrayContaining(addedResize));
      const added = addElSpy.mock.calls.filter(([event]) => event === 'scroll').map(([, fn]) => fn);
      const removed = removeElSpy.mock.calls.filter(([event]) => event === 'scroll').map(([, fn]) => fn);
      expect(added).toHaveLength(2);
      expect(removed).toEqual(expect.arrayContaining(added));
    });

    it('scrolls to end on resize when user has not scrolled left', () => {
      const el = document.createElement('nav');
      el.setAttribute('data-overflow', 'scroll');

      Object.defineProperty(el, 'scrollWidth', { value: 500, configurable: true });
      Object.defineProperty(el, 'clientWidth', { value: 300, configurable: true });

      mountDirective(breadcrumbPlugin, 'h-breadcrumb', el);

      window.dispatchEvent(new Event('resize'));

      expect(el.scrollLeft).toBe(500);
    });

    it('does not scroll on resize when user has scrolled left', () => {
      const el = document.createElement('nav');
      el.setAttribute('data-overflow', 'scroll');

      Object.defineProperty(el, 'scrollWidth', { value: 500, configurable: true });
      Object.defineProperty(el, 'clientWidth', { value: 300, configurable: true });

      mountDirective(breadcrumbPlugin, 'h-breadcrumb', el);

      // Simulate user scrolling left
      el.scrollLeft = 50;
      el.dispatchEvent(new Event('scroll'));

      window.dispatchEvent(new Event('resize'));

      expect(el.scrollLeft).toBe(50);
    });

    it('scrolls to end on resize after user scrolls back to end', () => {
      const el = document.createElement('nav');
      el.setAttribute('data-overflow', 'scroll');

      Object.defineProperty(el, 'scrollWidth', { value: 500, configurable: true });
      Object.defineProperty(el, 'clientWidth', { value: 300, configurable: true });

      mountDirective(breadcrumbPlugin, 'h-breadcrumb', el);

      // User scrolls left
      el.scrollLeft = 50;
      el.dispatchEvent(new Event('scroll'));

      // User scrolls back to end
      el.scrollLeft = 200;
      el.dispatchEvent(new Event('scroll'));

      // Resize should now scroll to end again
      window.dispatchEvent(new Event('resize'));
      expect(el.scrollLeft).toBe(500);
    });
  });
});

describe('h-breadcrumb-list', () => {
  it('applies base classes', () => {
    const el = document.createElement('ol');
    mountDirective(breadcrumbPlugin, 'h-breadcrumb-list', el);
    expect(el.classList.contains('flex')).toBe(true);
    expect(el.classList.contains('items-center')).toBe(true);
    expect(el.classList.contains('gap-1.5')).toBe(true);
  });

  it('sets data-slot attribute', () => {
    const el = document.createElement('ol');
    mountDirective(breadcrumbPlugin, 'h-breadcrumb-list', el);
    expect(el.getAttribute('data-slot')).toBe('breadcrumb-list');
  });

  it('applies flex-wrap by default', () => {
    const el = document.createElement('ol');
    mountDirective(breadcrumbPlugin, 'h-breadcrumb-list', el);
    expect(el.classList.contains('flex-wrap')).toBe(true);
    expect(el.classList.contains('flex-nowrap')).toBe(false);
  });

  it('applies flex-nowrap when parent breadcrumb has data-overflow nowrap', () => {
    const nav = document.createElement('nav');
    nav.setAttribute('data-slot', 'breadcrumb');
    nav.setAttribute('data-overflow', 'nowrap');
    const el = document.createElement('ol');
    nav.appendChild(el);
    mountDirective(breadcrumbPlugin, 'h-breadcrumb-list', el);
    expect(el.classList.contains('flex-nowrap')).toBe(true);
    expect(el.classList.contains('flex-wrap')).toBe(false);
  });

  it('applies flex-nowrap when parent breadcrumb has data-overflow scroll', () => {
    const nav = document.createElement('nav');
    nav.setAttribute('data-slot', 'breadcrumb');
    nav.setAttribute('data-overflow', 'scroll');
    const el = document.createElement('ol');
    nav.appendChild(el);
    mountDirective(breadcrumbPlugin, 'h-breadcrumb-list', el);
    expect(el.classList.contains('flex-nowrap')).toBe(true);
    expect(el.classList.contains('flex-wrap')).toBe(false);
  });
});

describe('h-breadcrumb-item', () => {
  it('applies base classes', () => {
    const el = document.createElement('li');
    mountDirective(breadcrumbPlugin, 'h-breadcrumb-item', el);
    expect(el.classList.contains('group')).toBe(true);
    expect(el.classList.contains('inline-flex')).toBe(true);
    expect(el.classList.contains('items-center')).toBe(true);
    expect(el.classList.contains('gap-1.5')).toBe(true);
  });

  it('sets data-slot attribute', () => {
    const el = document.createElement('li');
    mountDirective(breadcrumbPlugin, 'h-breadcrumb-item', el);
    expect(el.getAttribute('data-slot')).toBe('breadcrumb-item');
  });

  // Each of these replaces the content of its element, and the separator with it.
  it.each(['x-text', 'x-html', 'x-h-translate', 'x-h-date-format', 'x-h-include'])('throws for %s on the item itself', (attribute) => {
    const el = document.createElement('li');
    el.setAttribute(attribute, 'page');
    expect(() => mountDirective(breadcrumbPlugin, 'h-breadcrumb-item', el, { original: 'x-h-breadcrumb-item' })).toThrow(`x-h-breadcrumb-item cannot be used on an element with ${attribute}`);
  });

  it('prepends a separator svg with aria-hidden and role presentation', () => {
    const el = document.createElement('li');
    mountDirective(breadcrumbPlugin, 'h-breadcrumb-item', el);
    const separator = el.firstChild;
    expect(separator).toBeTruthy();
    expect(separator.tagName.toLowerCase()).toBe('svg');
    expect(separator.getAttribute('aria-hidden')).toBe('true');
    expect(separator.getAttribute('role')).toBe('presentation');
  });

  it('separator has group-first-of-type:hidden class', () => {
    const el = document.createElement('li');
    mountDirective(breadcrumbPlugin, 'h-breadcrumb-item', el);
    expect(el.firstChild.classList.contains('group-first-of-type:hidden')).toBe(true);
  });

  it('prepends separator before existing children', () => {
    const el = document.createElement('li');
    const link = document.createElement('a');
    el.appendChild(link);
    mountDirective(breadcrumbPlugin, 'h-breadcrumb-item', el);
    expect(el.children[0].tagName.toLowerCase()).toBe('svg');
    expect(el.children[1].tagName).toBe('A');
  });

  it('prepends separator when element has no children', () => {
    const el = document.createElement('li');
    mountDirective(breadcrumbPlugin, 'h-breadcrumb-item', el);
    expect(el.children.length).toBe(1);
    expect(el.children[0].tagName.toLowerCase()).toBe('svg');
  });
});

describe('h-breadcrumb-link', () => {
  it('applies base classes', () => {
    const el = document.createElement('a');
    mountDirective(breadcrumbPlugin, 'h-breadcrumb-link', el);
    expect(el.classList.contains('cursor-pointer')).toBe(true);
    expect(el.classList.contains('hbox')).toBe(true);
    expect(el.classList.contains('gap-1.5')).toBe(true);
    expect(el.classList.contains('items-center')).toBe(true);
    expect(el.classList.contains('whitespace-nowrap')).toBe(true);
    expect(el.classList.contains('text-primary')).toBe(true);
    expect(el.classList.contains('transition-colors')).toBe(true);
    expect(el.classList.contains('underline-offset-4')).toBe(true);
    expect(el.classList.contains('hover:underline')).toBe(true);
    expect(el.classList.contains('hover:text-primary-hover')).toBe(true);
    expect(el.classList.contains('active:text-primary-active')).toBe(true);
    expect(el.classList.contains('[&>svg]:size-4')).toBe(true);
    expect(el.classList.contains('[&>svg]:text-current')).toBe(true);
  });

  it('sets data-slot attribute', () => {
    const el = document.createElement('a');
    mountDirective(breadcrumbPlugin, 'h-breadcrumb-link', el);
    expect(el.getAttribute('data-slot')).toBe('breadcrumb-link');
  });
});

describe('h-breadcrumb-page', () => {
  it('applies base classes', () => {
    const el = document.createElement('span');
    mountDirective(breadcrumbPlugin, 'h-breadcrumb-page', el);
    expect(el.classList.contains('hbox')).toBe(true);
    expect(el.classList.contains('gap-1.5')).toBe(true);
    expect(el.classList.contains('items-center')).toBe(true);
    expect(el.classList.contains('whitespace-nowrap')).toBe(true);
    expect(el.classList.contains('text-foreground')).toBe(true);
    expect(el.classList.contains('font-normal')).toBe(true);
    expect(el.classList.contains('[&>svg]:size-4')).toBe(true);
    expect(el.classList.contains('[&>svg]:text-current')).toBe(true);
  });

  it('sets accessibility attributes and data-slot', () => {
    const el = document.createElement('span');
    mountDirective(breadcrumbPlugin, 'h-breadcrumb-page', el);
    expect(el.getAttribute('role')).toBe('link');
    expect(el.getAttribute('aria-current')).toBe('page');
    expect(el.getAttribute('aria-disabled')).toBe('true');
    expect(el.getAttribute('data-slot')).toBe('breadcrumb-page');
  });
});
