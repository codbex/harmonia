import { vi } from 'vitest';

let activeEffect = null;
// Each proxy's target, for `raw`.
const targets = new WeakMap();

function reactive(obj) {
  // Null prototype so inherited keys like 'constructor' (read by array
  // methods during tracking) are not mistaken for existing dep sets.
  const deps = Object.create(null);
  const proxy = new Proxy(obj, {
    get(target, key) {
      if (activeEffect && typeof key === 'string') {
        if (!deps[key]) deps[key] = new Set();
        deps[key].add(activeEffect);
      }
      return Reflect.get(target, key);
    },
    set(target, key, value) {
      const existed = Object.prototype.hasOwnProperty.call(target, key);
      // Alpine's reactivity does not trigger effects when the value is unchanged.
      if (existed && Reflect.get(target, key) === value) return true;
      const result = Reflect.set(target, key, value);
      if (deps[key]) {
        for (const fn of [...deps[key]]) fn();
      }
      // Appending to an array grows its length, and Alpine notifies effects that
      // read `length` even though the push writes it back unchanged.
      if (!existed && Array.isArray(target) && deps['length']) {
        for (const fn of [...deps['length']]) fn();
      }
      return result;
    },
  });
  targets.set(proxy, obj);
  return proxy;
}

function effect(fn) {
  const prev = activeEffect;
  activeEffect = fn;
  try {
    fn();
  } finally {
    activeEffect = prev;
  }
}

export function createMockAlpine() {
  const _directives = {};
  const _magics = {};
  return {
    _directives,
    _magics,
    directive(name, fn) {
      _directives[name] = fn;
    },
    magic(name, fn) {
      _magics[name] = fn;
    },
    reactive,
    raw(value) {
      return targets.get(value) ?? value;
    },
    findClosest(el, fn) {
      let current = el;
      while (current) {
        if (fn(current)) return current;
        current = current.parentElement;
      }
      return null;
    },
    prefixed(str) {
      return `x-${str}`;
    },
    closestDataStack() {
      return [{}];
    },
    addScopeToNode: vi.fn(),
    mutateDom(fn) {
      fn();
    },
    nextTick(fn) {
      fn();
    },
    initTree: vi.fn(),
    destroyTree: vi.fn(),
  };
}

export function createMockContext(alpine, overrides = {}) {
  return {
    cleanup: vi.fn(),
    effect,
    evaluate: vi.fn().mockReturnValue(null),
    evaluateLater: () => (cb) => cb(''),
    Alpine: alpine,
    ...overrides,
  };
}

export function mountDirective(plugin, directiveName, el, bindings = {}, contextOverrides = {}) {
  const alpine = createMockAlpine();
  plugin(alpine);
  const fn = alpine._directives[directiveName];
  if (!fn) throw new Error(`Directive '${directiveName}' not registered on mock alpine. Available: ${Object.keys(alpine._directives).join(', ')}`);
  const ctx = createMockContext(alpine, contextOverrides);
  fn(el, { modifiers: [], expression: '', ...bindings }, ctx);
  return { el, ctx, alpine };
}

/**
 * The entries a browser would send for `form`, as `[name, value]` pairs.
 * happy-dom fires no `formdata` event when a form is collected, so this
 * collects the named, enabled fields itself and dispatches the event on the form.
 */
export function collectForm(form) {
  const formData = new FormData();
  for (const field of form.elements) {
    if (field.name && !field.disabled) formData.append(field.name, field.value);
  }
  const event = new Event('formdata');
  event.formData = formData;
  form.dispatchEvent(event);
  return [...formData];
}

/**
 * Makes reading `localStorage` throw, as a browser does in an iframe sandboxed
 * without `allow-same-origin`. Returns a function that puts the real storage back.
 */
export function refuseLocalStorage() {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() {
      throw new DOMException('The document is sandboxed.', 'SecurityError');
    },
  });
  return () => Object.defineProperty(globalThis, 'localStorage', original);
}
