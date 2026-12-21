#!/bin/sh
# Railway single-container start:
# 1. Apply migrations + load bundled Kingdom boundary (as DB owner).
# 2. Optionally bootstrap the first admin when ADMIN_USERNAME + ADMIN_PASSWORD are set (never prints password).
# 3. Start Fastify API on 127.0.0.1:3000 (as geo_app).
# 4. Wait until /api/health responds, then run Caddy on Railway's public $PORT.
set -e

RAILWAY_PORT="${PORT:-8080}"
export RAILWAY_PORT

# Fastify binds internally to 3000 while Caddy binds publicly to $RAILWAY_PORT.
export PORT=3000

echo "[railway-start] running database migrations..."
npm run db:migrate

if [ -n "${ADMIN_USERNAME:-}" ] && [ -n "${ADMIN_PASSWORD:-}" ]; then
  echo "[railway-start] ensuring bootstrap administrator exists (username=${ADMIN_USERNAME})..."
  npm run user:create-admin || echo "[railway-start] bootstrap admin skipped (already exists or rejected)"
fi

echo "[railway-start] starting Fastify API on 127.0.0.1:3000..."
npm run start &
API_PID=$!

# Forward stop signals cleanly so Node shuts down gracefully.
trap 'kill -TERM "$API_PID" 2>/dev/null || true; exit 0' TERM INT

i=0
until node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" 2>/dev/null; do
  if ! kill -0 "$API_PID" 2>/dev/null; then
    echo "[railway-start] ERROR: Fastify API exited before becoming healthy" >&2
    exit 1
  fi
  i=$((i + 1))
  if [ "$i" -ge 60 ]; then
    echo "[railway-start] ERROR: Fastify API did not become healthy in time" >&2
    kill -TERM "$API_PID" 2>/dev/null || true
    exit 1
  fi
  sleep 1
done

echo "[railway-start] Fastify API healthy; starting Caddy on :${RAILWAY_PORT}..."
caddy run --config /etc/caddy/Caddyfile --adapter caddyfile &
CADDY_PID=$!

trap 'kill -TERM "$CADDY_PID" "$API_PID" 2>/dev/null || true; wait "$CADDY_PID" "$API_PID" 2>/dev/null || true; exit 0' TERM INT

# Exit if either process dies so Railway restarts the container cleanly.
while kill -0 "$API_PID" 2>/dev/null && kill -0 "$CADDY_PID" 2>/dev/null; do
  sleep 2
done
kill -TERM "$CADDY_PID" "$API_PID" 2>/dev/null || true
exit 1
