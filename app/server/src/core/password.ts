import argon2 from 'argon2';

// argon2id with the OWASP minimum settings (19 MiB, 2 passes). Hashes are salted by the library.
const OPTIONS = { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;

export function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, OPTIONS);
}

export async function verifyPassword(hash: string, password: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, password);
  } catch {
    return false;
  }
}

let dummy: Promise<string> | undefined;
// Verifying against a throw-away hash makes an unknown username take as long as a wrong password.
export async function burnVerifyTime(password: string): Promise<void> {
  dummy ??= hashPassword('not-a-real-password-0');
  await verifyPassword(await dummy, password);
}

// D-047: at least 8 characters, with a letter and a digit. The upper bound only stops oversized input.
export function isValidPassword(password: unknown): password is string {
  return (
    typeof password === 'string' &&
    password.length >= 8 &&
    password.length <= 200 &&
    /\p{L}/u.test(password) &&
    /\p{Nd}/u.test(password)
  );
}
