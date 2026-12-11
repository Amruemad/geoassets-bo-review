#!/bin/sh
# Container start: apply the database migrations (as the owner), then start the API (as geo_app).
set -e
npm run db:migrate
exec npm run start
