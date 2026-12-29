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

// `prefix` stands for the one a page sets with `Alpine.prefix()`.
export function createMockAlpine({ prefix = 'x-' } = {}) {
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
    prefixed(str = '') {
      return `${prefix}${str}`;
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

// The context of every directive mountDirective mounted and no test has cleaned up yet.
const mountedContexts = [];

export function mountDirective(plugin, directiveName, el, bindings = {}, contextOverrides = {}, { prefix } = {}) {
  const alpine = createMockAlpine({ prefix });
  plugin(alpine);
  const fn = alpine._directives[directiveName];
  if (!fn) throw new Error(`Directive '${directiveName}' not registered on mock alpine. Available: ${Object.keys(alpine._directives).join(', ')}`);
  const ctx = createMockContext(alpine, contextOverrides);
  mountedContexts.push(ctx);
  fn(el, { modifiers: [], expression: '', ...bindings }, ctx);
  return { el, ctx, alpine };
}

/**
 * Runs the cleanups of every directive mounted so far, as Alpine does when an element goes.
 * A test file calls it after each test when a page-wide change, such as one of `<html lang>`,
 * would otherwise reach the directives of earlier tests too.
 */
export function cleanupMounted() {
  for (const ctx of mountedContexts.splice(0)) ctx.cleanup.mock.calls.forEach(([fn]) => fn());
}

/**
 * Stands in for `requestAnimationFrame` and `cancelAnimationFrame` until `vi.unstubAllGlobals()`.
 * A callback waits until `run` is called, as it waits for the next frame in a browser, and a cancelled one never runs.
 * `frames` holds the callbacks that wait, by their id.
 */
export function stubFrames() {
  const frames = new Map();
  let last = 0;
  vi.stubGlobal('requestAnimationFrame', (callback) => {
    frames.set(++last, callback);
    return last;
  });
  vi.stubGlobal('cancelAnimationFrame', (id) => frames.delete(id));
  const run = () => {
    const due = [...frames.values()];
    frames.clear();
    due.forEach((callback) => callback());
  };
  return { frames, run };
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
