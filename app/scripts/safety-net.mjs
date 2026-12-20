// Pre-migration safety net (V2-T0). No dependencies. Drives the existing "backup" image (pg_dump, tar, psql).
//   node scripts/safety-net.mjs backup          one backup + SHA256SUMS
//   node scripts/safety-net.mjs restore-drill   restore the latest backup into scratch database geoassets_drill and compare
//   node scripts/safety-net.mjs restore <folder> --confirm   REPLACE the live database and photos (stop the app first)
// Options: --project <compose project, default geoassets>  --env <env file, default app/.env>
//          --photos <host folder or Docker volume, default app/data/photos>  --backups <host folder, default app/data/backups>
// Secrets are read from the env file and handed to Docker by file; they are never printed.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, isAbsolute, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const appDir = resolve(here, '..');

export function parseArgs(argv) {
  const [command, ...rest] = argv;
  const opts = { project: 'geoassets', env: resolve(appDir, '.env'), photos: resolve(appDir, 'data/photos'), backups: resolve(appDir, 'data/backups'), simulateLoss: false, confirm: false };
  const positional = [];
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a === '--simulate-loss') opts.simulateLoss = true;
    else if (a === '--confirm') opts.confirm = true;
    else if (['--project', '--env', '--photos', '--backups'].includes(a)) {
      const v = rest[++i];
      if (!v) throw new Error(`${a} needs a value`);
      opts[a.slice(2)] = v;
    } else positional.push(a);
  }
  return { command, opts, positional };
}

// A value that is a path on this machine becomes absolute; anything else is taken as a Docker volume name.
const asMount = (v) => (isAbsolute(v) || v.startsWith('.') || v.includes('/') || v.includes('\\') ? resolve(v) : v);

function docker(args, { capture = false } = {}) {
  const r = spawnSync('docker', args, { encoding: 'utf8', stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit' });
  if (r.error) throw r.error;
  return r;
}

function networkOfDb(project) {
  const ps = docker(['ps', '-q', '--filter', `label=com.docker.compose.project=${project}`, '--filter', 'label=com.docker.compose.service=db'], { capture: true });
  const id = ps.stdout.trim().split('\n')[0];
  if (!id) throw new Error(`No running database container for compose project "${project}". Start it first.`);
  const net = docker(['inspect', '-f', '{{range $k, $v := .NetworkSettings.Networks}}{{$k}} {{end}}', id], { capture: true });
  return net.stdout.trim().split(' ')[0];
}

function run(opts, script, extraEnv = [], extraArgs = []) {
  if (!existsSync(opts.env)) throw new Error(`Env file not found: ${opts.env}`);
  const envText = readFileSync(opts.env, 'utf8');
  if (!/^POSTGRES_PASSWORD=/m.test(envText)) throw new Error('POSTGRES_PASSWORD is not set in the env file');
  const photos = asMount(opts.photos);
  const backups = asMount(opts.backups);
  if (backups === opts.backups || isAbsolute(backups)) mkdirSync(backups, { recursive: true });
  const network = networkOfDb(opts.project);
  const build = docker(['build', '-q', '-t', 'geoassets-safety-backup', resolve(appDir, 'docker/backup')], { capture: true });
  if (build.status !== 0) throw new Error('Could not build the backup image');
  const args = ['run', '--rm', '--network', network, '--env-file', opts.env, '-e', 'PGHOST=db', '-e', 'TZ=Asia/Riyadh', ...extraEnv.flatMap((e) => ['-e', e]),
    '-v', `${backups}:/backups`, '-v', `${photos}:/photos${script === 'restore' ? '' : ':ro'}`, '-v', `${resolve(here, 'safety')}:/safety:ro`,
    'geoassets-safety-backup', ...extraArgs];
  return docker(args).status ?? 1;
}

function main() {
  const { command, opts, positional } = parseArgs(process.argv.slice(2));
  if (command === 'backup') return run(opts, 'backup', [], ['sh', '/safety/backup-now.sh']);
  if (command === 'restore-drill') return run(opts, 'drill', opts.simulateLoss ? ['DRILL_SIMULATE_LOSS=1'] : [], ['sh', '/safety/restore-drill.sh']);
  if (command === 'restore') {
    if (!positional[0] || !opts.confirm) throw new Error('usage: restore <backup-folder-name> --confirm  (replaces the live database and photos; stop the app first)');
    return run(opts, 'restore', [], ['restore.sh', positional[0]]);
  }
  throw new Error('usage: safety-net.mjs backup | restore-drill [--simulate-loss] | restore <folder> --confirm');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.exitCode = main(); } catch (e) { console.error(e.message); process.exitCode = 1; }
}
