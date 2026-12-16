import { describe, expect, it } from 'vitest';
import * as Harmonia from '../src/module.js';

// Exports that are not auto-registered plugins.
const NON_PLUGIN_EXPORTS = new Set([
  'version',
  'registerComponents',
  'default',
  'chartToImage',
  'chartToSvg',
  'createDateFormatter',
  'getBreakpointListener',
  'getColorScheme',
  'getSystemColorScheme',
  'setColorScheme',
  'addColorSchemeListener',
  'removeColorSchemeListener',
  'getLanguageStorageKey',
  'setLanguageStorageKey',
  'getNativeNotificationPermission',
  'isNativeNotificationSupported',
  'requestNativeNotificationPermission',
  'showNativeNotification',
]);

// Plugins exported for manual opt-in that must stay OUT of registerComponents.
const OPT_IN_PLUGINS = new Set([Harmonia.Lucide, Harmonia.I18next]);

function collectRegistered() {
  const registered = new Set();
  Harmonia.registerComponents((plugin) => registered.add(plugin));
  return registered;
}

describe('registerComponents', () => {
  it('registers the chip component (regression for the index/module sync bug)', () => {
    expect(collectRegistered().has(Harmonia.Chip)).toBe(true);
  });

  it('registers every exported component plugin', () => {
    const registered = collectRegistered();
    for (const [name, value] of Object.entries(Harmonia)) {
      if (NON_PLUGIN_EXPORTS.has(name) || typeof value !== 'function' || OPT_IN_PLUGINS.has(value)) continue;
      expect(registered.has(value), `${name} should be registered by registerComponents`).toBe(true);
    }
  });

  it('does not auto-register the opt-in Lucide plugin', () => {
    expect(collectRegistered().has(Harmonia.Lucide)).toBe(false);
  });

  it('does not auto-register the opt-in I18next plugin', () => {
    expect(collectRegistered().has(Harmonia.I18next)).toBe(false);
  });

  it('carries the functions of the I18next plugin on its export', () => {
    expect(Harmonia.I18next.attach).toBeTypeOf('function');
    expect(Harmonia.I18next.setLibraryOptional).toBeTypeOf('function');
    expect(Harmonia.I18next.setDocumentLanguage).toBeTypeOf('function');
    expect(Harmonia.I18next.addLanguageGuard).toBeTypeOf('function');
    expect(Harmonia.I18next.removeLanguageGuard).toBeTypeOf('function');
    expect(Harmonia.I18next.addLanguageListener).toBeTypeOf('function');
    expect(Harmonia.I18next.removeLanguageListener).toBeTypeOf('function');
    expect(Harmonia.I18next.t).toBeTypeOf('function');
    expect(Harmonia.I18next.i18n.changeLanguage).toBeTypeOf('function');
  });
});
