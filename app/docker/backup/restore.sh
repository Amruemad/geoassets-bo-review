#!/bin/sh
# Restore a backup made by backup.sh (US-051 AC3).
#   restore.sh <backup-folder-name> [target-database]
# Without a target database the live database is REPLACED and the photos are restored too (stop the app first).
# With a target database (a scratch copy, for a test) only the database is restored; nothing live is touched.
set -eu
NAME="${1:?usage: restore.sh <backup-folder-name> [target-database]}"
DIR="/backups/$NAME"
[ -f "$DIR/db.dump" ] || { echo "No db.dump in $DIR"; exit 1; }
export PGHOST="${PGHOST:-db}"
export PGUSER="${POSTGRES_USER:?}"
export PGPASSWORD="${POSTGRES_PASSWORD:?}"
LIVE="${POSTGRES_DB:?}"
TARGET="${2:-$LIVE}"

psql -d postgres -v ON_ERROR_STOP=1 -c "DROP DATABASE IF EXISTS \"$TARGET\" WITH (FORCE)" -c "CREATE DATABASE \"$TARGET\""
# The dump was taken by the owner role; the geo_app grants and role settings come back with it.
pg_restore -d "$TARGET" --no-owner "$DIR/db.dump"
echo "Database $TARGET restored from $NAME"

if [ "$TARGET" = "$LIVE" ]; then
  find /photos -mindepth 1 -delete
  tar -xf "$DIR/photos.tar" -C /photos
  echo "Photos restored: $(find /photos -type f | wc -l) files"
fi
