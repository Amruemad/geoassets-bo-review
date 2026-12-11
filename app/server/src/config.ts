export type NodeEnv = 'development' | 'test' | 'production';

// Time limits (Q-057, D-056, D-047). Production defaults; .env.test shortens them.
export interface Limits {
  sessionMaxMinutes: number;
  sessionIdleMinutes: number;
  lockoutMinutes: number;
  lockoutAttempts: number;
}

export interface Config {
  /** Owner connection: migrations and the test-database reset only. */
  databaseUrl: string;
  /** The running app connects here, as the least-privilege role geo_app (D-086). */
  appDatabaseUrl: string;
  port: number;
  nodeEnv: NodeEnv;
  limits: Limits;
}

export const APP_DB_ROLE = 'geo_app';

export const DEFAULT_LIMITS: Limits = {
  sessionMaxMinutes: 8 * 60,
  sessionIdleMinutes: 60,
  lockoutMinutes: 15,
  lockoutAttempts: 5,
};

const NODE_ENVS: readonly NodeEnv[] = ['development', 'test', 'production'];

function positive(env: NodeJS.ProcessEnv, name: string, fallback: number, whole = false): number {
  const raw = env[name];
  if (raw === undefined || raw === '') return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0 || (whole && !Number.isInteger(value))) {
    throw new Error(`${name} must be a positive ${whole ? 'whole ' : ''}number, got "${raw}"`);
  }
  return value;
}

// Configuration comes only from the environment (.env in development, the compose file in production).
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const databaseUrl = env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL is not set');
  const appDbPassword = env.APP_DB_PASSWORD;
  if (!appDbPassword) throw new Error('APP_DB_PASSWORD is not set');

  const rawPort = env.PORT ?? '3000';
  const port = Number(rawPort);
  if (!/^\d+$/.test(rawPort) || port < 1 || port > 65535) {
    throw new Error(`PORT must be a whole number from 1 to 65535, got "${rawPort}"`);
  }

  const nodeEnv = (env.NODE_ENV ?? 'development') as NodeEnv;
  if (!NODE_ENVS.includes(nodeEnv)) {
    throw new Error(`NODE_ENV must be one of ${NODE_ENVS.join(', ')}, got "${nodeEnv}"`);
  }

  const appUrl = new URL(databaseUrl);
  appUrl.username = APP_DB_ROLE;
  appUrl.password = appDbPassword;

  return {
    databaseUrl,
    appDatabaseUrl: appUrl.toString(),
    port,
    nodeEnv,
    limits: {
      sessionMaxMinutes: positive(env, 'SESSION_MAX_HOURS', DEFAULT_LIMITS.sessionMaxMinutes / 60) * 60,
      sessionIdleMinutes: positive(env, 'SESSION_IDLE_MINUTES', DEFAULT_LIMITS.sessionIdleMinutes),
      lockoutMinutes: positive(env, 'LOCKOUT_MINUTES', DEFAULT_LIMITS.lockoutMinutes),
      lockoutAttempts: positive(env, 'LOCKOUT_ATTEMPTS', DEFAULT_LIMITS.lockoutAttempts, true),
    },
  };
}
