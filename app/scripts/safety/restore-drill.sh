#!/bin/sh
# Runs INSIDE the backup image (see ../safety-net.mjs). Restores the latest backup into the scratch database
# geoassets_drill and a scratch folder, compares it with the source, prints PASS or FAIL, drops the scratch database.
# Never touches the live database or the live photo folder. Exit 0 only on PASS.
# Optional: DRILL_SIMULATE_LOSS=1 deletes one row from the scratch copy first (proves the drill can fail).
set -u
export PGHOST="${PGHOST:-db}"
export PGUSER="${POSTGRES_USER:?}"
export PGPASSWORD="${POSTGRES_PASSWORD:?}"
LIVE="${POSTGRES_DB:?}"
SCRATCH="geoassets_drill"
TABLES="app_user category asset asset_photo asset_history boundary session"
[ "$SCRATCH" != "$LIVE" ] || { echo "FAIL: scratch database name equals the live one"; exit 1; }

name="$(ls -1d /backups/geoassets-* 2>/dev/null | sort | tail -n 1 | xargs -r basename)"
[ -n "$name" ] || { echo "FAIL: no backup found in /backups"; exit 1; }
dir="/backups/$name"
echo "Drill: backup $name -> database $SCRATCH (live database $LIVE is not touched)"
fail=0
diffs=""
add() { diffs="$diffs
  - $1"; fail=1; }

[ -f "$dir/SHA256SUMS" ] || add "SHA256SUMS missing in $name"
( cd "$dir" && sha256sum -c SHA256SUMS >/dev/null 2>&1 ) || add "checksum of db.dump or photos.tar does not match SHA256SUMS"

restore.sh "$name" "$SCRATCH" >/dev/null 2>&1 || add "restore into $SCRATCH failed"
tmp="$(mktemp -d)"
mkdir "$tmp/photos"
tar -xf "$dir/photos.tar" -C "$tmp/photos" || add "photos.tar cannot be unpacked"

if [ "${DRILL_SIMULATE_LOSS:-}" = "1" ]; then
  psql -d "$SCRATCH" -v ON_ERROR_STOP=1 -qAt -c "DELETE FROM asset_history WHERE id = (SELECT min(id) FROM asset_history)" >/dev/null || { echo "FAIL: could not simulate the loss"; exit 1; }
  echo "(simulated loss: one asset_history row removed from the scratch copy)"
fi

count() { psql -d "$1" -qAt -c "SELECT count(*) FROM \"$2\"" 2>/dev/null || echo "error"; }
echo "Row counts (source / restored):"
for t in $TABLES; do
  a="$(count "$LIVE" "$t")"; b="$(count "$SCRATCH" "$t")"
  echo "  $t: $a / $b"
  [ "$a" = "$b" ] || add "table $t: source $a, restored $b"
done

list() { ( cd "$1" && find . -type f -exec sha256sum {} + 2>/dev/null | sort -k2 ); }
list /photos > "$tmp/src.txt"; list "$tmp/photos" > "$tmp/res.txt"
echo "Photo files (source / restored): $(wc -l < "$tmp/src.txt") / $(wc -l < "$tmp/res.txt")"
cmp -s "$tmp/src.txt" "$tmp/res.txt" || add "photo files differ in number or checksum ($(diff "$tmp/src.txt" "$tmp/res.txt" | grep -c '^[<>]') lines differ)"

psql -d postgres -qAt -c "DROP DATABASE IF EXISTS \"$SCRATCH\" WITH (FORCE)" >/dev/null 2>&1 || add "scratch database $SCRATCH could not be dropped"
rm -rf "$tmp"

if [ "$fail" = "0" ]; then echo "PASS"; exit 0; fi
echo "FAIL:$diffs"; exit 1
