require('dotenv').config();

const fs = require('node:fs');
const path = require('node:path');
const { Pool } = require('pg');
const { CREATE_TABLE_SQL, TABLE_NAME } = require('./db-schema');

const DATA_DIR = path.resolve(process.env.DATA_DIR || __dirname);
const DATABASE_URL = String(process.env.DATABASE_URL || '').trim();
const DATA_FILES = [
  'users.json',
  'sessions.json',
  'orders.json',
  'checkouts.json',
  'applications.json',
  'messages.json',
  'giveaways.json',
  'giveaway-history.json',
  'promos.json'
];

async function main() {
  if (!DATABASE_URL || /REPLACE_ME|YOUR_PASSWORD/i.test(DATABASE_URL)) {
    throw new Error('Set DATABASE_URL to the destination database before migrating local data.');
  }

  const pool = new Pool({ connectionString: DATABASE_URL, max: 1 });
  try {
    await pool.query(CREATE_TABLE_SQL);
    for (const name of DATA_FILES) {
      const file = path.join(DATA_DIR, name);
      if (!fs.existsSync(file)) continue;

      const value = JSON.parse(fs.readFileSync(file, 'utf8'));
      const result = await pool.query(`
        INSERT INTO ${TABLE_NAME} (key, value, updated_at)
        VALUES ($1, $2::jsonb, NOW())
        ON CONFLICT (key) DO NOTHING
      `, [name, JSON.stringify(value)]);
      console.log(result.rowCount ? `Imported ${name}` : `Skipped existing database entry: ${name}`);
    }
  } finally {
    await pool.end();
  }
}

main().catch(error => {
  console.error('[migration] failed:', error.message);
  process.exitCode = 1;
});
