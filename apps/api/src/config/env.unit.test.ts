import { describe, expect, it } from 'vitest';

import { loadEnv } from './env.ts';

const DATABASE_URL = 'postgresql://portfolio@localhost:5434/portfolio_dev';

/** The message `loadEnv` throws for `source`. */
function failureOf(source: Record<string, string>): string {
  try {
    loadEnv(source);
  } catch (error) {
    return (error as Error).message;
  }
  throw new Error('loadEnv accepted an invalid environment');
}

describe('loadEnv', () => {
  it('reads a valid environment, with the defaults for what is unset', () => {
    expect(loadEnv({ DATABASE_URL })).toEqual({
      NODE_ENV: 'development',
      PORT: 3400,
      HOST: '127.0.0.1',
      DATABASE_URL,
    });
  });

  // The server used to listen on every interface.
  it('listens on the loopback unless HOST says otherwise', () => {
    expect(loadEnv({ DATABASE_URL }).HOST).toBe('127.0.0.1');
    expect(loadEnv({ DATABASE_URL, HOST: '0.0.0.0' }).HOST).toBe('0.0.0.0');
  });

  it('names an invalid HOST without showing it', () => {
    const message = failureOf({ DATABASE_URL, HOST: 'bad host/xyz' });
    expect(message).toContain('HOST must be a host name or an IP address');
    expect(message).not.toContain('bad host/xyz');
  });

  it('reads the port as a number', () => {
    expect(loadEnv({ DATABASE_URL, PORT: '8080', NODE_ENV: 'production' })).toMatchObject({
      PORT: 8080,
      NODE_ENV: 'production',
    });
  });

  it('names a missing variable and its rule', () => {
    expect(failureOf({})).toContain('DATABASE_URL must be a postgres:// or postgresql:// URL');
  });

  // Online there is no apps/api/.env: the message also points at the host's settings.
  it('says where to set the variables, locally and online', () => {
    const message = failureOf({});
    expect(message).toContain('apps/api/.env locally');
    expect(message).toContain("the host's environment settings online");
  });

  it('names every invalid variable, and never shows a value', () => {
    const message = failureOf({
      DATABASE_URL: 'mysql://admin:s3cr3t-value@db.example.com/app',
      PORT: 'not-a-port-xyz',
      NODE_ENV: 'staging-abc',
    });
    expect(message).toContain('NODE_ENV must be development, test, or production');
    expect(message).toContain('PORT must be a port number from 1 to 65535');
    expect(message).toContain('DATABASE_URL must be a postgres:// or postgresql:// URL');
    for (const value of ['s3cr3t-value', 'not-a-port-xyz', 'staging-abc']) {
      expect(message).not.toContain(value);
    }
  });
});
