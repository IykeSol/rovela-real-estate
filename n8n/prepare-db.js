// Creates n8n's private area (schema) in the database before n8n starts.
// Neon's sign-up service and web API can read the default "public" area, so n8n must not use it.
const { createRequire } = require('module');
const { Client } = createRequire('/usr/local/lib/node_modules/n8n/package.json')('pg');

(async () => {
  const db = new Client({
    host: process.env.DB_POSTGRESDB_HOST,
    database: process.env.DB_POSTGRESDB_DATABASE,
    user: process.env.DB_POSTGRESDB_USER,
    password: process.env.DB_POSTGRESDB_PASSWORD,
    ssl: true,
    connectionTimeoutMillis: 30000,
  });
  await db.connect();
  await db.query('CREATE SCHEMA IF NOT EXISTS n8n');
  await db.query('REVOKE ALL ON SCHEMA n8n FROM PUBLIC');
  const { rows } = await db.query(
    `SELECT rolname FROM pg_roles
     WHERE rolname IN ('authenticated', 'anonymous') AND has_schema_privilege(rolname, 'n8n', 'USAGE')`);
  await db.end();
  if (rows.length) throw new Error('web API roles can open the n8n schema: ' + rows.map((r) => r.rolname).join(', '));
  console.log('Database ready: n8n schema is private');
})().catch((error) => {
  console.error('n8n not started. Database problem:', error.message);
  process.exit(1);
});
