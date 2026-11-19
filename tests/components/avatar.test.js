import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import avatarPlugin from '../../src/components/avatar.js';
import { mountDirective } from '../test-utils.js';

describe('h-avatar', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('div');
    document.body.appendChild(el);
  });

  it('registers all avatar directives', () => {
    const { alpine } = mountDirective(avatarPlugin, 'h-avatar', el);
    expect(alpine._directives['h-avatar']).toBeDefined();
    expect(alpine._directives['h-avatar-image']).toBeDefined();
    expect(alpine._directives['h-avatar-fallback']).toBeDefined();
  });

  it('adds rounded-full when no rounded class present', () => {
    mountDirective(avatarPlugin, 'h-avatar', el);
    expect(el.classList.contains('rounded-full')).toBe(true);
  });

  it('does not add rounded-full if element already has a rounded class', () => {
    el.classList.add('rounded-lg');
    mountDirective(avatarPlugin, 'h-avatar', el);
    expect(el.classList.contains('rounded-full')).toBe(false);
    expect(el.classList.contains('rounded-lg')).toBe(true);
  });

  it('adds base layout classes', () => {
    mountDirective(avatarPlugin, 'h-avatar', el);
    expect(el.classList.contains('relative')).toBe(true);
    expect(el.classList.contains('flex')).toBe(true);
    expect(el.classList.contains('size-8')).toBe(true);
    expect(el.classList.contains('shrink-0')).toBe(true);
  });

  it('adds primary variant classes', () => {
    mountDirective(avatarPlugin, 'h-avatar', el);
    expect(el.classList.contains('data-[variant="primary"]:bg-primary/10')).toBe(true);
    expect(el.classList.contains('data-[variant="primary"]:text-primary')).toBe(true);
    expect(el.classList.contains('data-[variant="primary"]:border-primary')).toBe(true);
  });

  // The dash-match covers every sidebar-menu-* slot at once: menu button, menu
  // nav and their sub variants.
  it('recolors a variant avatar inside an active sidebar menu entry', () => {
    mountDirective(avatarPlugin, 'h-avatar', el);
    expect(el.classList.contains('[[data-slot|=sidebar-menu][data-active=true]_&[data-variant]]:bg-sidebar-primary-foreground/10')).toBe(true);
    expect(el.classList.contains('[[data-slot|=sidebar-menu][data-active=true]_&[data-variant]]:text-sidebar-primary-foreground')).toBe(true);
    expect(el.classList.contains('[[data-slot|=sidebar-menu]:active_&[data-variant]]:bg-sidebar-primary-foreground/10')).toBe(true);
    expect(el.classList.contains('[[data-slot|=sidebar-menu]:active_&[data-variant]]:text-sidebar-primary-foreground')).toBe(true);
  });

  it('sets data-slot="avatar"', () => {
    mountDirective(avatarPlugin, 'h-avatar', el);
    expect(el.getAttribute('data-slot')).toBe('avatar');
  });

  it('creates reactive _h_avatar with fallback=false', () => {
    mountDirective(avatarPlugin, 'h-avatar', el);
    expect(el._h_avatar).toBeDefined();
    expect(el._h_avatar.fallback).toBe(false);
  });

  it('fills solid with a standard palette color via data-color', () => {
    el.setAttribute('data-color', 'red');
    mountDirective(avatarPlugin, 'h-avatar', el);
    expect(el.classList.contains('bg-red-500')).toBe(true);
    expect(el.classList.contains('text-white')).toBe(true);
    expect(el.classList.contains('bg-secondary')).toBe(false);
    expect(el.classList.contains('text-secondary-foreground')).toBe(false);
  });

  it('uses a dark foreground for light data-color backgrounds', () => {
    el.setAttribute('data-color', 'white');
    mountDirective(avatarPlugin, 'h-avatar', el);
    expect(el.classList.contains('bg-white')).toBe(true);
    expect(el.classList.contains('text-black')).toBe(true);
  });

  it('ignores an unknown data-color and keeps the secondary base', () => {
    el.setAttribute('data-color', 'not-a-color');
    mountDirective(avatarPlugin, 'h-avatar', el);
    expect(el.classList.contains('bg-secondary')).toBe(true);
    expect(el.classList.contains('text-white')).toBe(false);
  });

  it('skips secondary hover classes on a button when data-color is set', () => {
    const btn = document.createElement('button');
    btn.setAttribute('data-color', 'blue');
    document.body.appendChild(btn);
    mountDirective(avatarPlugin, 'h-avatar', btn);
    expect(btn.classList.contains('cursor-pointer')).toBe(true);
    expect(btn.classList.contains('bg-blue-500')).toBe(true);
    expect(btn.classList.contains('hover:bg-secondary-hover')).toBe(false);
  });

  it('skips secondary hover classes on an anchor when data-color is set', () => {
    const anchor = document.createElement('a');
    anchor.setAttribute('data-color', 'blue');
    document.body.appendChild(anchor);
    mountDirective(avatarPlugin, 'h-avatar', anchor);
    expect(anchor.classList.contains('cursor-pointer')).toBe(true);
    expect(anchor.classList.contains('bg-blue-500')).toBe(true);
    expect(anchor.classList.contains('hover:bg-secondary-hover')).toBe(false);
  });

  it('adds cursor-pointer and a type for button elements', () => {
    const btn = document.createElement('button');
    document.body.appendChild(btn);
    mountDirective(avatarPlugin, 'h-avatar', btn);
    expect(btn.classList.contains('cursor-pointer')).toBe(true);
    expect(btn.classList.contains('hover:bg-secondary-hover')).toBe(true);
    expect(btn.getAttribute('type')).toBe('button');
  });

  it('keeps an author-set type on a button', () => {
    const btn = document.createElement('button');
    btn.setAttribute('type', 'submit');
    document.body.appendChild(btn);
    mountDirective(avatarPlugin, 'h-avatar', btn);
    expect(btn.getAttribute('type')).toBe('submit');
  });

  it('makes an anchor interactive without giving it a type', () => {
    const anchor = document.createElement('a');
    document.body.appendChild(anchor);
    mountDirective(avatarPlugin, 'h-avatar', anchor);
    expect(anchor.classList.contains('cursor-pointer')).toBe(true);
    expect(anchor.classList.contains('no-underline')).toBe(true);
    expect(anchor.classList.contains('hover:bg-secondary-hover')).toBe(true);
    expect(anchor.classList.contains('active:bg-secondary-active')).toBe(true);
    expect(anchor.hasAttribute('type')).toBe(false);
  });

  it('leaves any other element non-interactive', () => {
    mountDirective(avatarPlugin, 'h-avatar', el);
    expect(el.classList.contains('cursor-pointer')).toBe(false);
    expect(el.classList.contains('no-underline')).toBe(false);
    expect(el.hasAttribute('type')).toBe(false);
  });
});

describe('h-avatar-image', () => {
  let parentEl, imgEl;

  beforeEach(() => {
    parentEl = document.createElement('div');
    parentEl._h_avatar = { fallback: false };

    imgEl = document.createElement('img');
    parentEl.appendChild(imgEl);
    document.body.appendChild(parentEl);
  });

  it('adds base classes', () => {
    mountDirective(avatarPlugin, 'h-avatar-image', imgEl, { original: 'h-avatar-image' });
    expect(imgEl.classList.contains('aspect-square')).toBe(true);
    expect(imgEl.classList.contains('size-full')).toBe(true);
  });

  it('sets data-slot="avatar-image"', () => {
    mountDirective(avatarPlugin, 'h-avatar-image', imgEl, { original: 'h-avatar-image' });
    expect(imgEl.getAttribute('data-slot')).toBe('avatar-image');
  });

  it('sets role="img"', () => {
    mountDirective(avatarPlugin, 'h-avatar-image', imgEl, { original: 'h-avatar-image' });
    expect(imgEl.getAttribute('role')).toBe('img');
  });

  it('calls cleanup', () => {
    const { ctx } = mountDirective(avatarPlugin, 'h-avatar-image', imgEl, { original: 'h-avatar-image' });
    expect(ctx.cleanup).toHaveBeenCalled();
  });

  it('throws if no avatar parent', () => {
    const orphan = document.createElement('img');
    document.body.appendChild(orphan);
    expect(() => mountDirective(avatarPlugin, 'h-avatar-image', orphan, { original: 'h-avatar-image' })).toThrow();
  });

  describe('loading', () => {
    // happy-dom fetches no images and reports every image as complete, so the
    // load state is driven by hand.
    let complete, naturalHeight;

    beforeEach(() => {
      complete = false;
      naturalHeight = 0;
      Object.defineProperty(imgEl, 'complete', { configurable: true, get: () => complete });
      Object.defineProperty(imgEl, 'naturalHeight', { configurable: true, get: () => naturalHeight });
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    function mount() {
      return mountDirective(avatarPlugin, 'h-avatar-image', imgEl, { original: 'h-avatar-image' });
    }

    it('shows the fallback for an image that failed before the directive ran', () => {
      complete = true;
      mount();
      expect(parentEl._h_avatar.fallback).toBe(true);
      expect(imgEl.classList.contains('hidden')).toBe(true);
    });

    it('shows an image that loaded before the directive ran', () => {
      complete = true;
      naturalHeight = 16;
      mount();
      expect(parentEl._h_avatar.fallback).toBe(false);
      expect(imgEl.classList.contains('hidden')).toBe(false);
    });

    // #183: each src change started a 10 ms poll without stopping the last one.
    it('starts no timer while the src changes before the image settles', async () => {
      vi.useFakeTimers();
      mount();
      imgEl.setAttribute('src', 'photo-a.png');
      await Promise.resolve();
      imgEl.setAttribute('src', 'photo-b.png');
      await Promise.resolve();
      expect(vi.getTimerCount()).toBe(0);
    });

    it('shows the image once it loads', () => {
      parentEl._h_avatar.fallback = true;
      mount();
      complete = true;
      naturalHeight = 16;
      imgEl.dispatchEvent(new Event('load'));
      expect(parentEl._h_avatar.fallback).toBe(false);
      expect(imgEl.classList.contains('hidden')).toBe(false);
    });

    it('shows the fallback when the image fails', () => {
      mount();
      complete = true;
      imgEl.dispatchEvent(new Event('error'));
      expect(parentEl._h_avatar.fallback).toBe(true);
      expect(imgEl.classList.contains('hidden')).toBe(true);
    });

    // An image without a src fires neither load nor error.
    it('shows the fallback when the src is removed', async () => {
      imgEl.setAttribute('src', 'photo.png');
      complete = true;
      naturalHeight = 16;
      mount();
      imgEl.removeAttribute('src');
      await Promise.resolve();
      expect(parentEl._h_avatar.fallback).toBe(true);
      expect(imgEl.classList.contains('hidden')).toBe(true);
    });

    it('stops following the image on cleanup', async () => {
      const { ctx } = mount();
      ctx.cleanup.mock.calls[0][0]();
      complete = true;
      naturalHeight = 16;
      imgEl.dispatchEvent(new Event('load'));
      imgEl.removeAttribute('src');
      await Promise.resolve();
      expect(parentEl._h_avatar.fallback).toBe(false);
    });
  });
});

describe('h-avatar-fallback', () => {
  let parentEl, fallbackEl;

  beforeEach(() => {
    parentEl = document.createElement('div');
    parentEl._h_avatar = { fallback: false };

    fallbackEl = document.createElement('span');
    parentEl.appendChild(fallbackEl);
    document.body.appendChild(parentEl);
  });

  it('adds base classes including hidden', () => {
    mountDirective(avatarPlugin, 'h-avatar-fallback', fallbackEl, { original: 'h-avatar-fallback' });
    expect(fallbackEl.classList.contains('hidden')).toBe(true);
    expect(fallbackEl.classList.contains('flex')).toBe(true);
    expect(fallbackEl.classList.contains('size-full')).toBe(true);
  });

  it('sets data-slot="avatar-fallback"', () => {
    mountDirective(avatarPlugin, 'h-avatar-fallback', fallbackEl, { original: 'h-avatar-fallback' });
    expect(fallbackEl.getAttribute('data-slot')).toBe('avatar-fallback');
  });

  it('throws if no avatar parent', () => {
    const orphan = document.createElement('span');
    document.body.appendChild(orphan);
    expect(() => mountDirective(avatarPlugin, 'h-avatar-fallback', orphan, { original: 'h-avatar-fallback' })).toThrow();
  });

  it('removes hidden when avatar.fallback is true', () => {
    parentEl._h_avatar.fallback = true;
    mountDirective(avatarPlugin, 'h-avatar-fallback', fallbackEl, { original: 'h-avatar-fallback' });
    expect(fallbackEl.classList.contains('hidden')).toBe(false);
  });
});
