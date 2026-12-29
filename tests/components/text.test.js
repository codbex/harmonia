import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import cardPlugin from '../../src/components/card.js';
import textPlugin from '../../src/components/text.js';
import tilePlugin from '../../src/components/tile.js';
import { mountDirective } from '../test-utils.js';

describe('h-text', () => {
  it('sets data-slot="text"', () => {
    const el = document.createElement('p');
    mountDirective(textPlugin, 'h-text', el, { modifiers: [] });
    expect(el.getAttribute('data-slot')).toBe('text');
  });

  it('applies h1 classes for h1 modifier', () => {
    const el = document.createElement('h1');
    mountDirective(textPlugin, 'h-text', el, { modifiers: ['h1'] });
    expect(el.classList.contains('text-4xl')).toBe(true);
    expect(el.classList.contains('font-extrabold')).toBe(true);
    expect(el.classList.contains('tracking-tight')).toBe(true);
  });

  it('applies h2 classes for h2 modifier', () => {
    const el = document.createElement('h2');
    mountDirective(textPlugin, 'h-text', el, { modifiers: ['h2'] });
    expect(el.classList.contains('text-3xl')).toBe(true);
    expect(el.classList.contains('font-semibold')).toBe(true);
  });

  it('applies h3 classes for h3 modifier', () => {
    const el = document.createElement('h3');
    mountDirective(textPlugin, 'h-text', el, { modifiers: ['h3'] });
    expect(el.classList.contains('text-2xl')).toBe(true);
    expect(el.classList.contains('font-semibold')).toBe(true);
  });

  it('applies h4 classes for h4 modifier', () => {
    const el = document.createElement('h4');
    mountDirective(textPlugin, 'h-text', el, { modifiers: ['h4'] });
    expect(el.classList.contains('text-xl')).toBe(true);
    expect(el.classList.contains('font-semibold')).toBe(true);
  });

  it('applies h5 classes for h5 modifier', () => {
    const el = document.createElement('h5');
    mountDirective(textPlugin, 'h-text', el, { modifiers: ['h5'] });
    expect(el.classList.contains('text-base')).toBe(true);
    expect(el.classList.contains('font-semibold')).toBe(true);
  });

  it('applies h6 classes for h6 modifier', () => {
    const el = document.createElement('h6');
    mountDirective(textPlugin, 'h-text', el, { modifiers: ['h6'] });
    expect(el.classList.contains('text-sm')).toBe(true);
    expect(el.classList.contains('font-semibold')).toBe(true);
  });

  it('applies blockquote classes for blockquote modifier', () => {
    const el = document.createElement('blockquote');
    mountDirective(textPlugin, 'h-text', el, { modifiers: ['blockquote'] });
    expect(el.classList.contains('mt-6')).toBe(true);
    expect(el.classList.contains('border-l-2')).toBe(true);
    expect(el.classList.contains('pl-6')).toBe(true);
    expect(el.classList.contains('italic')).toBe(true);
  });

  it('applies code-inline classes for code-inline modifier', () => {
    const el = document.createElement('code');
    mountDirective(textPlugin, 'h-text', el, { modifiers: ['code-inline'] });
    expect(el.classList.contains('bg-muted')).toBe(true);
    expect(el.classList.contains('font-mono')).toBe(true);
    expect(el.classList.contains('whitespace-pre')).toBe(true);
  });

  it('applies code classes for code modifier', () => {
    const el = document.createElement('pre');
    mountDirective(textPlugin, 'h-text', el, { modifiers: ['code'] });
    expect(el.classList.contains('bg-muted')).toBe(true);
    expect(el.classList.contains('font-mono')).toBe(true);
    expect(el.classList.contains('p-3')).toBe(true);
    expect(el.classList.contains('whitespace-pre')).toBe(true);
    expect(el.classList.contains('overflow-x-auto')).toBe(true);
  });

  it('applies lead classes for lead modifier', () => {
    const el = document.createElement('p');
    mountDirective(textPlugin, 'h-text', el, { modifiers: ['lead'] });
    expect(el.classList.contains('text-muted-foreground')).toBe(true);
    expect(el.classList.contains('text-xl')).toBe(true);
  });

  it('applies lg classes for lg modifier', () => {
    const el = document.createElement('p');
    mountDirective(textPlugin, 'h-text', el, { modifiers: ['lg'] });
    expect(el.classList.contains('text-lg')).toBe(true);
    expect(el.classList.contains('font-semibold')).toBe(true);
  });

  it('applies sm classes for sm modifier', () => {
    const el = document.createElement('p');
    mountDirective(textPlugin, 'h-text', el, { modifiers: ['sm'] });
    expect(el.classList.contains('text-sm')).toBe(true);
    expect(el.classList.contains('leading-none')).toBe(true);
    expect(el.classList.contains('font-medium')).toBe(true);
  });

  it('applies xs classes for xs modifier', () => {
    const el = document.createElement('p');
    mountDirective(textPlugin, 'h-text', el, { modifiers: ['xs'] });
    expect(el.classList.contains('text-xs')).toBe(true);
    expect(el.classList.contains('leading-none')).toBe(true);
    expect(el.classList.contains('font-medium')).toBe(true);
  });

  it('applies muted classes for muted modifier', () => {
    const el = document.createElement('p');
    mountDirective(textPlugin, 'h-text', el, { modifiers: ['muted'] });
    expect(el.classList.contains('text-muted-foreground')).toBe(true);
    expect(el.classList.contains('text-sm')).toBe(true);
  });

  describe('muted text in a clickable card part and in a tile written on a link or a button', () => {
    // The classes that follow the state of such a part or tile.
    const following = (el) => [...el.classList].filter((className) => /^group-.+\/(card|tile)-control:/.test(className));
    const mount = (modifiers) => {
      const el = document.createElement('p');
      mountDirective(textPlugin, 'h-text', el, { modifiers });
      return el;
    };

    it.each([
      'group-hover/card-control:text-secondary-foreground',
      'group-active/card-control:text-secondary-foreground',
      'group-aria-pressed/card-control:text-secondary-foreground',
      'group-aria-current/card-control:text-secondary-foreground',
      'group-hover/tile-control:text-secondary-foreground',
    ])('adds %s for the muted modifier', (className) => {
      expect(mount(['muted']).classList.contains(className)).toBe(true);
    });

    it.each([[[]], [['h1']], [['blockquote']], [['code-inline']], [['lead']], [['lg']], [['sm']], [['xs']]])('adds none of them with the modifiers %j', (modifiers) => {
      expect(following(mount(modifiers))).toEqual([]);
    });

    // The descriptions and the muted text each write these classes out, so a state one of them gains has to reach the others.
    it('follows every state the card description and the tile description follow', () => {
      const cardDescription = document.createElement('div');
      mountDirective(cardPlugin, 'h-card-description', cardDescription);
      const tileDescription = document.createElement('div');
      mountDirective(tilePlugin, 'h-tile-description', tileDescription);

      const expected = [...following(cardDescription), ...following(tileDescription)];
      expect(expected).not.toEqual([]);
      expect(following(mount(['muted'])).sort()).toEqual(expected.sort());
    });
  });

  it('applies default leading-7 class when no modifier', () => {
    const el = document.createElement('p');
    mountDirective(textPlugin, 'h-text', el, { modifiers: [] });
    expect(el.classList.contains('leading-7')).toBe(true);
  });

  describe('code text, which scrolls a line that is too long', () => {
    let observers;
    let OriginalResizeObserver;

    // happy-dom delivers MutationObserver records in a later task.
    const mutationsDelivered = () => new Promise((resolve) => setTimeout(resolve, 0));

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
      document.body.innerHTML = '';
    });

    function mountCode() {
      const el = document.createElement('pre');
      el.textContent = "console.log('Hello');";
      document.body.appendChild(el);
      return { el, ...mountDirective(textPlugin, 'h-text', el, { modifiers: ['code'] }) };
    }

    function setBox(el, { scrollWidth = 300, clientWidth = 300 } = {}) {
      Object.defineProperty(el, 'scrollWidth', { value: scrollWidth, configurable: true });
      Object.defineProperty(el, 'clientWidth', { value: clientWidth, configurable: true });
    }

    it('draws its focus ring along its inside edge', () => {
      const { el } = mountCode();
      for (const name of ['outline-ring/50', '-outline-offset-[--spacing(0.75)]', 'focus-visible:outline-[--spacing(0.75)]']) {
        expect(el.classList.contains(name)).toBe(true);
      }
    });

    it('keeps the role of its element', () => {
      const { el } = mountCode();
      expect(el.hasAttribute('role')).toBe(false);
    });

    it('is a tab stop only while a line is too long to fit', () => {
      const { el, ctx } = mountCode();
      expect(observers.length).toBe(1);
      expect(observers[0].observe).toHaveBeenCalledWith(el);
      // Nothing reads the layout while the page is still being initialized.
      expect(el.hasAttribute('tabindex')).toBe(false);

      setBox(el, { scrollWidth: 800 });
      observers[0].cb();
      expect(el.getAttribute('tabindex')).toBe('0');

      setBox(el);
      observers[0].cb();
      expect(el.hasAttribute('tabindex')).toBe(false);

      ctx.cleanup.mock.calls.forEach(([fn]) => fn());
      expect(observers[0].disconnect).toHaveBeenCalled();
    });

    // The text is inline, so no box reports that it changed.
    it('follows a text that changes, also inside an element of its own', async () => {
      const { el } = mountCode();
      setBox(el, { scrollWidth: 800 });
      el.textContent = 'const aLine = "that is much wider than the block that holds it";';
      await mutationsDelivered();
      expect(el.getAttribute('tabindex')).toBe('0');

      const code = document.createElement('code');
      code.textContent = 'short';
      el.replaceChildren(code);
      setBox(el);
      await mutationsDelivered();
      expect(el.hasAttribute('tabindex')).toBe(false);

      setBox(el, { scrollWidth: 800 });
      code.firstChild.data = 'const aLine = "that is much wider than the block that holds it";';
      await mutationsDelivered();
      expect(el.getAttribute('tabindex')).toBe('0');
    });

    it.each([[[]], [['h1']], [['blockquote']], [['code-inline']], [['lead']], [['muted']]])('follows nothing with the modifiers %j, which never scroll', (modifiers) => {
      const el = document.createElement('p');
      const { ctx } = mountDirective(textPlugin, 'h-text', el, { modifiers });
      expect(observers.length).toBe(0);
      expect(ctx.cleanup).not.toHaveBeenCalled();
    });
  });
});
