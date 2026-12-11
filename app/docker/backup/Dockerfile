# Backup and restore tools: pg_dump 16 (matches the postgis/postgis:16 server), tar, tzdata for Riyadh time.
FROM postgres:16-alpine
RUN apk add --no-cache tzdata
COPY backup.sh restore.sh /usr/local/bin/
RUN chmod +x /usr/local/bin/backup.sh /usr/local/bin/restore.sh
CMD ["/usr/local/bin/backup.sh"]
