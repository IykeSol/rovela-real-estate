// Creates n8n's private area (schema) in the database before n8n starts.
// Neon's sign-up service and web API can read the default "public" area, so n8n must not use it.
const { createRequire } = require('module');
const { Client } = createRequire('/usr/local/lib/node_modules/n8n/package.json')('pg');

async function prepare() {
  const db = new Client({
    host: process.env.DB_POSTGRESDB_HOST,
    database: process.env.DB_POSTGRESDB_DATABASE,
    user: process.env.DB_POSTGRESDB_USER,
    password: process.env.DB_POSTGRESDB_PASSWORD,
    ssl: true,
    connectionTimeoutMillis: 15000,
  });
  db.on('error', () => {}); // a dropped connection also fails the query below
  try {
    await db.connect();
    // Only the first start creates it. Several copies changing it at once would get in each other's way.
    const made = await db.query("SELECT 1 FROM pg_namespace WHERE nspname = 'n8n'");
    if (!made.rows.length) {
      await db.query('CREATE SCHEMA IF NOT EXISTS n8n');
      await db.query('REVOKE ALL ON SCHEMA n8n FROM PUBLIC');
    }
    const { rows } = await db.query(
      `SELECT rolname FROM pg_roles
       WHERE rolname IN ('authenticated', 'anonymous') AND has_schema_privilege(rolname, 'n8n', 'USAGE')`);
    if (rows.length) throw Object.assign(new Error('web API roles can open the n8n schema: ' + rows.map((r) => r.rolname).join(', ')), { final: true });
  } finally {
    await db.end().catch(() => {});
  }
}

// A busy database gets time to recover. Quitting at once would only make Vercel start another copy.
(async () => {
  const end = Date.now() + 90000;
  for (let wait = 2000; ; wait = Math.min(wait * 2, 15000)) {
    try {
      await prepare();
      console.log('Database ready: n8n schema is private');
      return;
    } catch (error) {
      if (error.final || Date.now() + wait > end) throw error;
      console.error('Database busy, trying again:', error.message);
      await new Promise((r) => setTimeout(r, wait * (0.75 + Math.random() / 2)));
    }
  }
})().catch((error) => {
  console.error('n8n not started. Database problem:', error.message);
  process.exit(1);
});
