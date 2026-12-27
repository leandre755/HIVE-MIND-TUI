import { describe, it, expect } from '@jest/globals';
import { MergeStrategy } from '../config/hiveSettingsSchema.js';
import { customDeepMerge } from '../utils/deepMerge.js';

const replaceByDefault = () => undefined;

describe('customDeepMerge', () => {
  it('merges nested objects, the last source winning', () => {
    const merged = customDeepMerge(
      replaceByDefault,
      { ui: { theme: 'dark', footer: { hideCWD: false, showLabels: false } }, model: 'default' },
      { ui: { footer: { hideCWD: true } } },
      { ui: { theme: 'light' } },
    );

    expect(merged).toEqual({
      ui: { theme: 'light', footer: { hideCWD: true, showLabels: false } },
      model: 'default',
    });
  });

  it('does not change its sources', () => {
    const defaults = { ui: { theme: 'dark' } };

    customDeepMerge(replaceByDefault, defaults, { ui: { theme: 'light' } });

    expect(defaults).toEqual({ ui: { theme: 'dark' } });
  });

  it.each([
    [undefined, ['b', 'c']],
    [MergeStrategy.CONCAT, ['a', 'b', 'b', 'c']],
    [MergeStrategy.UNION, ['a', 'b', 'c']],
  ])('merges arrays with the %s strategy', (strategy, expected) => {
    const merged = customDeepMerge(
      () => strategy,
      { folders: ['a', 'b'] },
      { folders: ['b', 'c'] },
    );

    expect(merged.folders).toEqual(expected);
  });

  it('ignores keys that would change the prototype', () => {
    const merged = customDeepMerge(
      replaceByDefault,
      JSON.parse('{"ui":{"__proto__":{"polluted":true}},"__proto__":{"polluted":true}}'),
    );

    expect(merged).toEqual({ ui: {} });
    expect(Reflect.get({}, 'polluted')).toBeUndefined();
  });
});
