export type NodeEnv = 'development' | 'test' | 'production';

export interface Config {
  databaseUrl: string;
  port: number;
  nodeEnv: NodeEnv;
}

const NODE_ENVS: readonly NodeEnv[] = ['development', 'test', 'production'];

// Configuration comes only from the environment (.env in development, the compose file in production).
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const databaseUrl = env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL is not set');

  const rawPort = env.PORT ?? '3000';
  const port = Number(rawPort);
  if (!/^\d+$/.test(rawPort) || port < 1 || port > 65535) {
    throw new Error(`PORT must be a whole number from 1 to 65535, got "${rawPort}"`);
  }

  const nodeEnv = (env.NODE_ENV ?? 'development') as NodeEnv;
  if (!NODE_ENVS.includes(nodeEnv)) {
    throw new Error(`NODE_ENV must be one of ${NODE_ENVS.join(', ')}, got "${nodeEnv}"`);
  }

  return { databaseUrl, port, nodeEnv };
}
