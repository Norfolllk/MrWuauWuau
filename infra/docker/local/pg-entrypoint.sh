#!/bin/sh
set -eu

CERTS=/var/lib/postgresql/certs
mkdir -p "$CERTS/db" "$CERTS/web"
cp /certs-src/ca.crt "$CERTS/ca.crt"
cp /certs-src/db/server.crt "$CERTS/db/server.crt"
cp /certs-src/db/server.key "$CERTS/db/server.key"
cp /certs-src/web/server.crt "$CERTS/web/server.crt"
cp /certs-src/web/server.key "$CERTS/web/server.key"
chown -R postgres:postgres "$CERTS"
chmod 700 "$CERTS"
chmod 644 "$CERTS/ca.crt" "$CERTS/db/server.crt" "$CERTS/web/server.crt"
chmod 600 "$CERTS/db/server.key" "$CERTS/web/server.key"

exec /usr/local/bin/docker-entrypoint.sh "$@"
