#!/bin/sh
# Nightly backup (US-051, D-054). Each backup is a folder in /backups:
#   geoassets-YYYYMMDD-HHMMSS/db.dump      pg_dump custom format (users, categories, assets, history, boundaries)
#   geoassets-YYYYMMDD-HHMMSS/photos.tar   every photo file
# Usage:  backup.sh          wait for BACKUP_TIME every day (the container's main process)
#         backup.sh now      make one backup immediately and exit (0 = ok)
# Settings (compose.yml / app/.env): BACKUP_TIME (HH:MM, Riyadh time, default 02:00), BACKUP_KEEP (default 7),
# TZ, POSTGRES_USER / POSTGRES_PASSWORD / POSTGRES_DB, PGHOST.
set -u

BACKUP_TIME="${BACKUP_TIME:-02:00}"
BACKUP_KEEP="${BACKUP_KEEP:-7}"
export PGHOST="${PGHOST:-db}"
export PGUSER="${POSTGRES_USER:?POSTGRES_USER is not set}"
export PGPASSWORD="${POSTGRES_PASSWORD:?POSTGRES_PASSWORD is not set}"
DB="${POSTGRES_DB:?POSTGRES_DB is not set}"

log() { echo "[$(date '+%Y-%m-%d %H:%M:%S %Z')] $*"; }

run_backup() {
  [ -d /backups ] && [ -w /backups ] || { log "ERROR backup failed: the folder /backups is missing or not writable"; return 1; }
  name="geoassets-$(date +%Y%m%d-%H%M%S)"
  tmp="/backups/.tmp-$name"
  rm -rf "$tmp"
  mkdir "$tmp" || { log "ERROR backup failed: cannot create $tmp (disk full?)"; return 1; }
  if ! err=$(pg_dump -Fc -d "$DB" -f "$tmp/db.dump" 2>&1); then
    log "ERROR backup failed: pg_dump: $err"; rm -rf "$tmp"; return 1
  fi
  if ! err=$(tar -cf "$tmp/photos.tar" -C /photos . 2>&1); then
    log "ERROR backup failed: photos copy: $err"; rm -rf "$tmp"; return 1
  fi
  mv "$tmp" "/backups/$name" || { log "ERROR backup failed: cannot finish $name"; rm -rf "$tmp"; return 1; }
  log "OK backup $name ($(du -sh "/backups/$name" | cut -f1))"
  # Retention: keep the newest BACKUP_KEEP, delete the older ones (US-051 AC2).
  ls -1d /backups/geoassets-* 2>/dev/null | sort -r | tail -n +"$((BACKUP_KEEP + 1))" | while read -r old; do
    rm -rf "$old" && log "removed old backup $(basename "$old")"
  done
  return 0
}

if [ "${1:-}" = "now" ]; then run_backup; exit $?; fi

log "backup service started: daily at $BACKUP_TIME ($TZ), keeping $BACKUP_KEEP"
last_day=""
while true; do
  date +%s > /tmp/heartbeat
  if [ "$(date +%H:%M)" = "$BACKUP_TIME" ] && [ "$(date +%Y%m%d)" != "$last_day" ]; then
    last_day="$(date +%Y%m%d)"
    run_backup || log "the next backup will be tried tomorrow at $BACKUP_TIME"
  fi
  sleep 20
done
