#!/bin/sh
# Runs INSIDE the backup image (see ../safety-net.mjs). Takes one backup with backup.sh now, then writes SHA256SUMS
# for db.dump and photos.tar in the new folder. Prints the folder name on the last line.
set -eu
backup.sh now
name="$(ls -1d /backups/geoassets-* | sort | tail -n 1 | xargs basename)"
( cd "/backups/$name" && sha256sum db.dump photos.tar > SHA256SUMS && sha256sum -c SHA256SUMS )
echo "BACKUP_FOLDER=$name"
