import { afterEach, describe, expect, it } from 'vitest';
import { readStorage, writeStorage } from '../../src/common/storage';
import { refuseLocalStorage } from '../test-utils';

describe('readStorage / writeStorage', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('reads back what was written', () => {
    expect(writeStorage('storage.test', 'value')).toBe(true);
    expect(localStorage.getItem('storage.test')).toBe('value');
    expect(readStorage('storage.test')).toBe('value');
  });

  it('reads null for a key that was never written', () => {
    expect(readStorage('storage.missing')).toBeNull();
  });

  describe('where the browser refuses storage', () => {
    let restore;

    afterEach(() => {
      restore();
    });

    it('reads null instead of throwing', () => {
      localStorage.setItem('storage.test', 'value');
      restore = refuseLocalStorage();
      expect(() => localStorage).toThrow();
      expect(readStorage('storage.test')).toBeNull();
    });

    it('reports a write that could not be saved instead of throwing', () => {
      restore = refuseLocalStorage();
      expect(writeStorage('storage.test', 'value')).toBe(false);
      restore();
      expect(localStorage.getItem('storage.test')).toBeNull();
    });
  });

  it('reports a write the storage itself rejects, such as a full one', () => {
    const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        setItem() {
          throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
        },
      },
    });
    try {
      expect(writeStorage('storage.test', 'value')).toBe(false);
    } finally {
      Object.defineProperty(globalThis, 'localStorage', original);
    }
  });
});
