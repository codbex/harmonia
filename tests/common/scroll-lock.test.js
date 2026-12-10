import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { scrollLock } from '../../src/common/scroll-lock.js';

describe('scrollLock', () => {
  const html = document.documentElement;
  let handles;

  const lock = () => {
    const handle = scrollLock();
    handles.push(handle);
    return handle;
  };

  beforeEach(() => {
    handles = [];
  });

  afterEach(() => {
    // The hold is shared by every handle, so each one has to be released or it
    // keeps the document held into the next test.
    handles.forEach((handle) => handle.release());
    html.style.overflow = '';
  });

  it('hides the document overflow while held and restores it on release', () => {
    const scroll = lock();
    scroll.hold();
    expect(html.style.overflow).toBe('hidden');
    scroll.release();
    expect(html.style.overflow).toBe('');
  });

  it('puts a pre-existing inline overflow back', () => {
    html.style.overflow = 'auto';
    const scroll = lock();
    scroll.hold();
    expect(html.style.overflow).toBe('hidden');
    scroll.release();
    expect(html.style.overflow).toBe('auto');
  });

  it('holds once however often hold is called', () => {
    const scroll = lock();
    scroll.hold();
    scroll.hold();
    scroll.release();
    expect(html.style.overflow).toBe('');
  });

  it('ignores a release on a handle that is not holding', () => {
    const scroll = lock();
    scroll.release();
    scroll.hold();
    expect(html.style.overflow).toBe('hidden');
    scroll.release();
    scroll.release();
    expect(html.style.overflow).toBe('');
  });

  it('keeps the document held until the last of several handles releases', () => {
    const first = lock();
    const second = lock();
    first.hold();
    second.hold();
    first.release();
    expect(html.style.overflow).toBe('hidden');
    second.release();
    expect(html.style.overflow).toBe('');
  });

  // The initial close of an overlay that never opened releases a handle that
  // never held, which must not count against a sibling overlay's hold.
  it('leaves another handle holding when a handle that never held releases', () => {
    const holder = lock();
    const bystander = lock();
    holder.hold();
    bystander.release();
    expect(html.style.overflow).toBe('hidden');
    holder.release();
    expect(html.style.overflow).toBe('');
  });
});
