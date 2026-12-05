import { expect, it } from 'vitest';
import { matchesSearch, normalizeQuery } from './index';

it('normalizeQuery trims, lowercases and strips one leading #', () => {
  expect(normalizeQuery('  #CMP-104 ')).toBe('cmp-104');
});
it('matchesSearch matches code or title, case-insensitively', () => {
  const item = { code: 'CMP-104', title: 'Black Friday' };
  expect(matchesSearch(item, 'cmp-104')).toBe(true);
  expect(matchesSearch(item, 'friday')).toBe(true);
  expect(matchesSearch(item, 'xmas')).toBe(false);
});
