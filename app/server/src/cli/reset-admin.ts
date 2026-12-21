import pino from 'pino';
import { createInterface } from 'node:readline';
import { loadConfig } from '../config';
import { createPool } from '../core/db';
import { AppError } from '../core/errors';
import { message } from '../core/messages';
import { generateRecoveryPassword, resetAdminPassword } from '../modules/users/recovery';

// Reads a password without echoing characters when stdin is a TTY.
function readHidden(prompt: string): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY) {
      const rl = createInterface({ input: process.stdin, terminal: false });
      rl.once('line', (line) => {
        rl.close();
        resolve(line);
      });
      rl.once('close', () => reject(new Error('Input closed before reading password.')));
      return;
    }
    process.stdout.write(prompt);
    const stdin = process.stdin;
    let value = '';
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    const onData = (ch: string) => {
      if (ch === '\r' || ch === '\n' || ch === '\u0004') {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener('data', onData);
        process.stdout.write('\n');
        resolve(value);
      } else if (ch === '\u0003') {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener('data', onData);
        process.stdout.write('\n');
        reject(new Error('Cancelled.'));
      } else if (ch === '\u007f' || ch === '\b') {
        value = value.slice(0, -1);
      } else {
        value += ch;
      }
    };
    stdin.on('data', onData);
  });
}

// npm run reset-admin -- <username> [--generate]
// Never accepts a password on the command line (spec section 7).
const args = process.argv.slice(2);
const generate = args.includes('--generate');
const positional = args.filter((a) => a !== '--generate');

if (positional.length !== 1 || positional[0]!.startsWith('-')) {
  console.error('Usage: npm run reset-admin -- <username> [--generate]');
  process.exit(1);
}

const username = positional[0]!;
const log = pino({ level: 'info' });
const pool = createPool(loadConfig().appDatabaseUrl);

try {
  let password: string;
  if (generate) {
    password = generateRecoveryPassword(20);
  } else {
    const first = await readHidden('New password: ');
    const second = await readHidden('Confirm new password: ');
    if (first !== second) {
      log.warn({ event: 'admin_recovery', username, outcome: 'failure', reason: 'mismatch' }, 'admin_recovery');
      console.error('Passwords do not match.');
      process.exitCode = 1;
      password = '';
      await pool.end();
      process.exit(1);
    }
    password = first;
  }

  const res = await resetAdminPassword(pool, { username, password }, log);
  if (generate) {
    console.log(`Temporary password (shown once, not logged): ${password}`);
  }
  console.log(`Administrator "${res.username}" recovered. Sessions cleared: ${res.sessionsDeleted}. Password change required at next login.`);
} catch (err) {
  if (err instanceof AppError) {
    const reason = err.extra.errors?.map((e) => `${e.field}: ${message(e.code, 'en', e.params)}`).join('; ') ?? message(err.code, 'en');
    console.error(`Recovery failed. ${reason}`);
  } else {
    console.error(`Recovery failed. ${(err as Error).message}`);
  }
  process.exitCode = 1;
} finally {
  await pool.end();
}
