import { describe, expect, it } from 'vitest';
import { STATUSES } from '@upview/shared';
import { avatarKey, colors } from './colors';

const shape = (o: unknown): unknown =>
  o && typeof o === 'object'
    ? Object.fromEntries(
        Object.entries(o)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([k, v]) => [k, shape(v)]),
      )
    : typeof o;

describe('colors', () => {
  it('light and dark have exactly the same keys at every level', () => {
    expect(shape(colors.dark)).toEqual(shape(colors.light));
  });

  it('every status has dot, bg, text and border in both modes', () => {
    for (const mode of ['light', 'dark'] as const)
      for (const s of STATUSES)
        expect(Object.keys(colors[mode].status[s]).sort()).toEqual(['bg', 'border', 'dot', 'text']);
  });

  it('avatarKey is stable and always a real palette entry', () => {
    expect(avatarKey('Alex')).toBe(avatarKey('Alex'));
    for (const n of ['A', 'Samira', 'Marcus', 'Z'])
      expect(colors.light.avatars[avatarKey(n)]).toBeDefined();
  });
});
