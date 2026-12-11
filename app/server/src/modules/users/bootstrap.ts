export interface AdminInput {
  username: string;
  password: string;
  full_name: string;
}

function option(argv: string[], name: string): string | undefined {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : undefined;
}

// The first administrator (npm run user:create-admin). Nothing is hard-coded: the username and the
// password come from arguments or from ADMIN_USERNAME / ADMIN_PASSWORD. Prefer the environment for the
// password, because command-line arguments can be seen by other users of the machine.
export function parseAdminInput(argv: string[], env: NodeJS.ProcessEnv): AdminInput {
  const username = option(argv, 'username') ?? env.ADMIN_USERNAME;
  const password = option(argv, 'password') ?? env.ADMIN_PASSWORD;
  if (!username) throw new Error('Missing username: use --username or ADMIN_USERNAME');
  if (!password) throw new Error('Missing password: use ADMIN_PASSWORD (or --password)');
  const full_name = option(argv, 'full-name') ?? env.ADMIN_FULL_NAME ?? 'System Administrator';
  return { username, password, full_name };
}
