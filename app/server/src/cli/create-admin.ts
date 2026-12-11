import { loadConfig } from '../config';
import { createPool } from '../core/db';
import { AppError } from '../core/errors';
import { message } from '../core/messages';
import { parseAdminInput } from '../modules/users/bootstrap';
import { createUser } from '../modules/users/service';

// npm run user:create-admin: creates the first System Administrator. Never prints the password.
const pool = createPool(loadConfig().appDatabaseUrl);
try {
  const input = parseAdminInput(process.argv.slice(2), process.env);
  const user = await createUser(pool, { ...input, role: 'admin' });
  console.log(`Administrator "${user.username}" created.`);
} catch (err) {
  if (err instanceof AppError) {
    const reason = err.extra.errors?.map((e) => `${e.field}: ${message(e.code, 'en', e.params)}`).join('; ') ?? message(err.code, 'en');
    console.error(`Could not create the administrator. ${reason}`);
  } else {
    console.error((err as Error).message);
  }
  process.exitCode = 1;
} finally {
  await pool.end();
}
