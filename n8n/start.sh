#!/bin/sh
# Turns Vercel's and Neon's settings into n8n's, then starts n8n.
# Secrets come from the Vercel project's environment variables, never from this file.
set -eu

missing=""
for name in PGHOST PGUSER PGPASSWORD PGDATABASE N8N_ENCRYPTION_KEY \
  N8N_INSTANCE_OWNER_EMAIL N8N_INSTANCE_OWNER_PASSWORD_HASH; do
  eval "value=\${$name:-}"
  [ -n "$value" ] || missing="$missing $name"
done
if [ -n "$missing" ]; then
  # Without these, n8n would lose its data or let the first visitor claim it.
  echo "n8n not started. Missing settings:$missing" >&2
  exit 1
fi

# Database (Neon). The direct address is used because n8n keeps its own connections.
export DB_TYPE=postgresdb
export DB_POSTGRESDB_HOST="${PGHOST_UNPOOLED:-$PGHOST}"
export DB_POSTGRESDB_DATABASE="$PGDATABASE"
export DB_POSTGRESDB_USER="$PGUSER"
export DB_POSTGRESDB_PASSWORD="$PGPASSWORD"
export DB_POSTGRESDB_SSL_ENABLED=true
export DB_POSTGRESDB_SCHEMA=n8n
# Vercel may run several copies at once, and they share one small database, so each takes few connections.
export DB_POSTGRESDB_POOL_SIZE=2
export DB_POSTGRESDB_CONNECTION_TIMEOUT=30000

# The owner account is set here, so nobody can claim a new n8n first.
export N8N_INSTANCE_OWNER_MANAGED_BY_ENV=true

# Vercel only allows writing to /tmp, and sends traffic to PORT (80 if unset).
export N8N_USER_FOLDER=/tmp
export N8N_LISTEN_ADDRESS=0.0.0.0
export N8N_PORT="${PORT:-80}"

# Public address, behind Vercel's proxy.
if [ -n "${VERCEL_PROJECT_PRODUCTION_URL:-}" ]; then
  export N8N_EDITOR_BASE_URL="https://$VERCEL_PROJECT_PRODUCTION_URL/"
  export N8N_WEBHOOK_URL="https://$VERCEL_PROJECT_PRODUCTION_URL/"
fi
export N8N_PROXY_HOPS=1

# Vercel gives 30 seconds to stop, and ends free plan requests after 300 seconds.
export N8N_GRACEFUL_SHUTDOWN_TIMEOUT=25
export EXECUTIONS_TIMEOUT=240

# Keep the free database small: remove run history after 3 days.
export EXECUTIONS_DATA_MAX_AGE=72

export N8N_DIAGNOSTICS_ENABLED=false
export N8N_VERSION_NOTIFICATIONS_ENABLED=false

# Drop the settings Neon added that n8n doesn't need, so workflows never see them.
for name in $(env | sed -nE 's/^((AWS_|NEON_|VITE_|POSTGRES_|DATABASE_URL|PG)[A-Z0-9_]*)=.*/\1/p'); do
  unset "$name"
done

node /prepare-db.js

exec n8n start
