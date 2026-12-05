import { describe, expect, it } from 'vitest';
import { loadConfig } from './config';

describe('loadConfig', () => {
  it('applies defaults', () => {
    expect(loadConfig({})).toMatchObject({
      NODE_ENV: 'development',
      PORT: 4000,
      DATABASE_URL: './data/app.db',
      WEB_ORIGIN: 'http://localhost:3000',
      LOG_LEVEL: 'info',
    });
  });
  it('throws naming the invalid key', () => {
    expect(() => loadConfig({ PORT: 'abc' })).toThrowError(/PORT/);
  });
  it('rejects a WEB_ORIGIN that is not an origin', () => {
    expect(() => loadConfig({ WEB_ORIGIN: 'not a url' })).toThrowError(/WEB_ORIGIN/);
  });
});
