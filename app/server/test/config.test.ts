import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config';

const URL_OK = 'postgres://geo:secret@127.0.0.1:5433/geoassets';

describe('loadConfig', () => {
  it('fails without DATABASE_URL', () => {
    expect(() => loadConfig({})).toThrow(/DATABASE_URL/);
  });

  it('defaults to port 3000 and development', () => {
    expect(loadConfig({ DATABASE_URL: URL_OK })).toEqual({
      databaseUrl: URL_OK,
      port: 3000,
      nodeEnv: 'development',
    });
  });

  it('reads PORT and NODE_ENV', () => {
    const cfg = loadConfig({ DATABASE_URL: URL_OK, PORT: '3100', NODE_ENV: 'test' });
    expect(cfg.port).toBe(3100);
    expect(cfg.nodeEnv).toBe('test');
  });

  it.each(['abc', '0', '70000', '3000.5'])('rejects PORT %s', (port) => {
    expect(() => loadConfig({ DATABASE_URL: URL_OK, PORT: port })).toThrow(/PORT/);
  });

  it('rejects an unknown NODE_ENV', () => {
    expect(() => loadConfig({ DATABASE_URL: URL_OK, NODE_ENV: 'staging' })).toThrow(/NODE_ENV/);
  });
});
