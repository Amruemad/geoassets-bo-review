# GeoAssets images (TASK-014b). Build context: app/ (see compose.yml). Targets: app, caddy.
#   docker compose --env-file ../.env up -d --build
# No secrets are copied in: .env files are excluded by Dockerfile.dockerignore and arrive at run time.

# ---- 1. dependencies and sources (shared by both targets) ----
FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY server/package.json server/
COPY web/package.json web/
RUN npm ci
COPY tsconfig.base.json ./
COPY shared shared
COPY server server
COPY web web
COPY docker/precompress.mjs docker/precompress.mjs
# Builds the web pages into web/dist, including the ArcGIS SDK files (D-066). Type checking is the test pipeline's job
# (npm run build), so an unfinished test file cannot block an image build; vite build alone makes the files.
RUN npm exec -w @geoassets/web -- vite build && node docker/precompress.mjs web/dist

# ---- 2. the app: Fastify API, started from TypeScript with tsx ----
FROM node:24-bookworm-slim AS app
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/package.json /app/package-lock.json ./
COPY --from=build /app/node_modules node_modules
COPY --from=build /app/shared shared
COPY --from=build /app/server server
COPY data/boundary data/boundary
COPY docker/app-start.sh /usr/local/bin/app-start.sh
RUN mkdir -p /data/photos && chown -R node:node /data
USER node
WORKDIR /app/server
EXPOSE 3000
CMD ["sh", "/usr/local/bin/app-start.sh"]

# ---- 3. Caddy with the built web pages (HTTPS, tls internal; D-039) ----
FROM caddy:2 AS caddy
COPY --from=build /app/web/dist /srv
