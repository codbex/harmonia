import { describe, expect, it, vi } from 'vitest';
import tilePlugin from '../../src/components/tile.js';
import { mountDirective } from '../test-utils.js';

describe('h-tile-group', () => {
  it('applies base classes and attributes', () => {
    const el = document.createElement('div');
    mountDirective(tilePlugin, 'h-tile-group', el);
    expect(el.classList.contains('group/tile-group')).toBe(true);
    expect(el.classList.contains('gap-2')).toBe(true);
    expect(el.getAttribute('role')).toBe('list');
    expect(el.getAttribute('data-slot')).toBe('tile-group');
  });

  it('preserves an author-set role instead of forcing list', () => {
    const el = document.createElement('div');
    el.setAttribute('role', 'radiogroup');
    mountDirective(tilePlugin, 'h-tile-group', el);
    expect(el.getAttribute('role')).toBe('radiogroup');
  });
});

describe('h-tile', () => {
  it('applies base classes', () => {
    const el = document.createElement('div');
    mountDirective(tilePlugin, 'h-tile', el);
    expect(el.classList.contains('group/tile')).toBe(true);
    expect(el.classList.contains('flex')).toBe(true);
    expect(el.classList.contains('items-center')).toBe(true);
    expect(el.classList.contains('rounded-lg')).toBe(true);
    expect(el.classList.contains('text-sm')).toBe(true);
    expect(el.getAttribute('data-slot')).toBe('tile');
  });

  it('applies outline variant classes', () => {
    const el = document.createElement('div');
    el.setAttribute('data-variant', 'outline');
    mountDirective(tilePlugin, 'h-tile', el);
    expect(el.classList.contains('border')).toBe(true);
    expect(el.classList.contains('border-border')).toBe(true);
  });

  it('applies shadow variant classes', () => {
    const el = document.createElement('div');
    el.setAttribute('data-variant', 'shadow');
    mountDirective(tilePlugin, 'h-tile', el);
    expect(el.classList.contains('border')).toBe(true);
    expect(el.classList.contains('shadow-sm')).toBe(true);
  });

  it('applies muted variant classes', () => {
    const el = document.createElement('div');
    el.setAttribute('data-variant', 'muted');
    mountDirective(tilePlugin, 'h-tile', el);
    expect(el.classList.contains('bg-muted')).toBe(true);
    expect(el.classList.contains('[--badge-ring:var(--muted)]')).toBe(true);
    expect(el.classList.contains('[--fade-color:var(--muted)]')).toBe(true);
  });

  it('applies default transparent variant classes when no variant set', () => {
    const el = document.createElement('div');
    mountDirective(tilePlugin, 'h-tile', el);
    expect(el.classList.contains('border')).toBe(true);
    expect(el.classList.contains('bg-transparent')).toBe(true);
    expect(el.classList.contains('border-transparent')).toBe(true);
  });

  it('does not apply selectable classes on a non-label element', () => {
    const el = document.createElement('div');
    mountDirective(tilePlugin, 'h-tile', el);
    expect(el.classList.contains('cursor-pointer')).toBe(false);
    expect(el.classList.contains('has-[input:checked]:border-primary')).toBe(false);
  });
});

describe('h-tile (as a link or a button)', () => {
  const mount = (tag) => {
    const el = document.createElement(tag);
    mountDirective(tilePlugin, 'h-tile', el);
    return el;
  };

  it.each(['a', 'button'])('lights up under the pointer on <%s>', (tag) => {
    const el = mount(tag);
    expect(el.classList.contains('hover:bg-secondary-hover')).toBe(true);
    expect(el.classList.contains('hover:text-secondary-foreground')).toBe(true);
  });

  it.each(['a', 'button'])('lets its description follow the hover on <%s>', (tag) => {
    expect(mount(tag).classList.contains('group/tile-control')).toBe(true);
  });

  // A disabled tile that lit up under the pointer would look like one that can be used.
  it.each(['a', 'button'])('is dimmed and takes no pointer while it is disabled on <%s>', (tag) => {
    const el = mount(tag);
    for (const name of ['disabled:pointer-events-none', 'disabled:opacity-disabled', 'aria-disabled:pointer-events-none', 'aria-disabled:opacity-disabled']) {
      expect(el.classList.contains(name), name).toBe(true);
    }
  });

  it('shows the pointer and starts its text on a button', () => {
    // A button shows the default cursor and centers its text.
    const el = mount('button');
    expect(el.classList.contains('cursor-pointer')).toBe(true);
    expect(el.classList.contains('text-start')).toBe(true);
  });

  it('leaves the pointer and the text of a link to the browser', () => {
    const el = mount('a');
    expect(el.classList.contains('cursor-pointer')).toBe(false);
    expect(el.classList.contains('text-start')).toBe(false);
  });

  it('leaves the type of a button to the user', () => {
    expect(mount('button').hasAttribute('type')).toBe(false);
  });

  it.each(['div', 'label'])('does not light up on <%s>', (tag) => {
    const el = mount(tag);
    expect(el.classList.contains('hover:bg-secondary-hover')).toBe(false);
    expect(el.classList.contains('hover:text-secondary-foreground')).toBe(false);
    expect(el.classList.contains('text-start')).toBe(false);
    expect(el.classList.contains('group/tile-control')).toBe(false);
    expect(el.classList.contains('disabled:opacity-disabled')).toBe(false);
    expect(el.classList.contains('aria-disabled:opacity-disabled')).toBe(false);
  });
});

describe('h-tile (in a group)', () => {
  function group(role) {
    const el = document.createElement('div');
    if (role) el.setAttribute('role', role);
    mountDirective(tilePlugin, 'h-tile-group', el);
    return el;
  }

  function tileIn(parent, tag = 'div', role) {
    const el = document.createElement(tag);
    if (role) el.setAttribute('role', role);
    parent.appendChild(el);
    mountDirective(tilePlugin, 'h-tile', el);
    return el;
  }

  it('is a list item of a group that is a list', () => {
    expect(tileIn(group()).getAttribute('role')).toBe('listitem');
  });

  it('is a list item when an element sits between it and the group', () => {
    const wrapper = document.createElement('div');
    group().appendChild(wrapper);
    expect(tileIn(wrapper).getAttribute('role')).toBe('listitem');
  });

  it('keeps a role set on it', () => {
    expect(tileIn(group(), 'div', 'presentation').getAttribute('role')).toBe('presentation');
  });

  it('gets no role in a group with a role of its own', () => {
    expect(tileIn(group('radiogroup')).hasAttribute('role')).toBe(false);
    expect(tileIn(group('group')).hasAttribute('role')).toBe(false);
  });

  it('gets no role as a label, a link or a button, which keep their own', () => {
    for (const tag of ['label', 'a', 'button']) {
      expect(tileIn(group(), tag).hasAttribute('role')).toBe(false);
    }
  });

  it('gets no role outside a group', () => {
    const el = document.createElement('div');
    mountDirective(tilePlugin, 'h-tile', el);
    expect(el.hasAttribute('role')).toBe(false);
  });
});

describe('h-tile (selectable label)', () => {
  it('applies selectable classes when mounted on a label', () => {
    const el = document.createElement('label');
    mountDirective(tilePlugin, 'h-tile', el);
    expect(el.classList.contains('cursor-pointer')).toBe(true);
    expect(el.classList.contains('has-[input:checked]:bg-secondary/20')).toBe(true);
    expect(el.classList.contains('has-[input:checked]:border-primary')).toBe(true);
    expect(el.classList.contains('has-[input:focus-visible]:ring-primary/50')).toBe(true);
    expect(el.classList.contains('has-[input:disabled]:opacity-disabled')).toBe(true);
    expect(el.classList.contains('has-[input:disabled]:cursor-not-allowed')).toBe(true);
  });

  it('defers native-constraint styling to :user-invalid with an immediate opt-in', () => {
    const el = document.createElement('label');
    mountDirective(tilePlugin, 'h-tile', el);
    expect(el.classList.contains('has-[input:user-invalid]:border-negative')).toBe(true);
    expect(el.classList.contains('[[data-validate=immediate]_&:has(input:invalid)]:border-negative')).toBe(true);
    expect(el.classList.contains('has-[input:invalid]:border-negative')).toBe(false);
  });

  it('forces the outline look on a label', () => {
    const el = document.createElement('label');
    mountDirective(tilePlugin, 'h-tile', el);
    expect(el.classList.contains('border')).toBe(true);
    expect(el.classList.contains('border-border')).toBe(true);
  });

  it('ignores data-variant on a label', () => {
    const el = document.createElement('label');
    el.setAttribute('data-variant', 'muted');
    mountDirective(tilePlugin, 'h-tile', el);
    expect(el.classList.contains('border-border')).toBe(true);
    expect(el.classList.contains('bg-muted')).toBe(false);
  });

  it('warns when a selectable tile wraps extra interactive elements', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const el = document.createElement('label');
    el.innerHTML = '<input type="checkbox" /><button>Action</button>';
    mountDirective(tilePlugin, 'h-tile', el);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('does not warn for a valid single-control selectable tile', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const el = document.createElement('label');
    el.innerHTML = '<input type="checkbox" /><span>Label text</span>';
    mountDirective(tilePlugin, 'h-tile', el);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe('h-tile-header', () => {
  it('applies base classes and data-slot', () => {
    const el = document.createElement('div');
    mountDirective(tilePlugin, 'h-tile-header', el);
    expect(el.classList.contains('flex')).toBe(true);
    expect(el.classList.contains('basis-full')).toBe(true);
    expect(el.classList.contains('items-center')).toBe(true);
    expect(el.classList.contains('justify-between')).toBe(true);
    expect(el.getAttribute('data-slot')).toBe('tile-header');
  });
});

describe('h-tile-media', () => {
  it('applies base classes and attributes', () => {
    const el = document.createElement('div');
    mountDirective(tilePlugin, 'h-tile-media', el);
    expect(el.classList.contains('flex')).toBe(true);
    expect(el.classList.contains('shrink-0')).toBe(true);
    expect(el.classList.contains('items-center')).toBe(true);
    expect(el.getAttribute('data-slot')).toBe('tile-media');
  });

  it('sets no role, since it only holds an icon, an avatar or an image', () => {
    const el = document.createElement('div');
    mountDirective(tilePlugin, 'h-tile-media', el);
    expect(el.hasAttribute('role')).toBe(false);
  });

  it('applies icon variant classes', () => {
    const el = document.createElement('div');
    el.setAttribute('data-variant', 'icon');
    mountDirective(tilePlugin, 'h-tile-media', el);
    expect(el.classList.contains('size-8')).toBe(true);
    expect(el.classList.contains('border')).toBe(true);
    expect(el.classList.contains('rounded-lg')).toBe(true);
    expect(el.classList.contains('bg-muted')).toBe(true);
  });

  it('applies image variant classes', () => {
    const el = document.createElement('div');
    el.setAttribute('data-variant', 'image');
    mountDirective(tilePlugin, 'h-tile-media', el);
    expect(el.classList.contains('size-10')).toBe(true);
    expect(el.classList.contains('rounded-lg')).toBe(true);
    expect(el.classList.contains('overflow-hidden')).toBe(true);
  });

  it('applies default transparent bg for no variant', () => {
    const el = document.createElement('div');
    mountDirective(tilePlugin, 'h-tile-media', el);
    expect(el.classList.contains('bg-transparent')).toBe(true);
  });
});

describe('h-tile-content', () => {
  it('applies base classes and data-slot', () => {
    const el = document.createElement('div');
    mountDirective(tilePlugin, 'h-tile-content', el);
    expect(el.classList.contains('vbox')).toBe(true);
    expect(el.classList.contains('flex-1')).toBe(true);
    expect(el.classList.contains('gap-1')).toBe(true);
    expect(el.getAttribute('data-slot')).toBe('tile-content');
  });
});

describe('h-tile-title', () => {
  it('applies base classes and data-slot', () => {
    const el = document.createElement('div');
    mountDirective(tilePlugin, 'h-tile-title', el);
    expect(el.classList.contains('flex')).toBe(true);
    expect(el.classList.contains('w-fit')).toBe(true);
    expect(el.classList.contains('items-center')).toBe(true);
    expect(el.classList.contains('text-sm')).toBe(true);
    expect(el.classList.contains('font-medium')).toBe(true);
    expect(el.getAttribute('data-slot')).toBe('tile-title');
  });
});

describe('h-tile-description', () => {
  it('applies base classes and data-slot', () => {
    const el = document.createElement('div');
    mountDirective(tilePlugin, 'h-tile-description', el);
    expect(el.classList.contains('text-muted-foreground')).toBe(true);
    expect(el.classList.contains('text-sm')).toBe(true);
    expect(el.classList.contains('line-clamp-2')).toBe(true);
    expect(el.classList.contains('text-balance')).toBe(false);
    expect(el.getAttribute('data-slot')).toBe('tile-description');
  });

  it('takes the text color of a hovered tile written on a link or a button', () => {
    const el = document.createElement('div');
    mountDirective(tilePlugin, 'h-tile-description', el);
    expect(el.classList.contains('group-hover/tile-control:text-secondary-foreground')).toBe(true);
  });

  it.each(['line-clamp-1', 'line-clamp-none', 'line-clamp-none!'])('keeps a %s class the user set instead of the default two lines', (clamp) => {
    const el = document.createElement('div');
    el.classList.add(clamp);
    mountDirective(tilePlugin, 'h-tile-description', el);
    expect(el.classList.contains(clamp)).toBe(true);
    expect(el.classList.contains('line-clamp-2')).toBe(false);
  });
});

describe('h-tile-actions', () => {
  it('applies base classes and data-slot', () => {
    const el = document.createElement('div');
    mountDirective(tilePlugin, 'h-tile-actions', el);
    expect(el.classList.contains('flex')).toBe(true);
    expect(el.classList.contains('items-center')).toBe(true);
    expect(el.classList.contains('gap-2')).toBe(true);
    expect(el.getAttribute('data-slot')).toBe('tile-actions');
  });
});

describe('h-tile-footer', () => {
  it('applies base classes and data-slot', () => {
    const el = document.createElement('div');
    mountDirective(tilePlugin, 'h-tile-footer', el);
    expect(el.classList.contains('flex')).toBe(true);
    expect(el.classList.contains('basis-full')).toBe(true);
    expect(el.classList.contains('items-center')).toBe(true);
    expect(el.classList.contains('justify-between')).toBe(true);
    expect(el.getAttribute('data-slot')).toBe('tile-footer');
  });
});
