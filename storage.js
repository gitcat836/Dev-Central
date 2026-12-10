const { AsyncLocalStorage } = require('node:async_hooks');
const fs = require('node:fs');
const path = require('node:path');
const { Pool } = require('pg');
const { CREATE_TABLE_SQL, TABLE_NAME } = require('./db-schema');

const DATA_DIR = path.resolve(process.env.DATA_DIR || __dirname);
const DATABASE_URL = String(process.env.DATABASE_URL || '').trim();
const LOCK_ID = '8314173202287853';
const defaultPool = DATABASE_URL
  ? new Pool({
      connectionString: DATABASE_URL,
      max: 1,
      connectionTimeoutMillis: 10000,
      idleTimeoutMillis: 10000
    })
  : null;

function createStorage({
  pool = defaultPool,
  dataDir = DATA_DIR,
  isVercel = !!process.env.VERCEL
} = {}) {
  const requestContext = new AsyncLocalStorage();
  let schemaPromise;

  function ensureSchema() {
    if (!schemaPromise) {
      schemaPromise = pool.query(CREATE_TABLE_SQL).catch(error => {
        schemaPromise = null;
        throw error;
      });
    }
    return schemaPromise;
  }

  function readJson(name, fallback) {
    const context = requestContext.getStore();
    if (context) {
      return context.documents.has(name) ? context.documents.get(name) : fallback;
    }
    if (pool) throw new Error('Database state can only be read during an API request.');
    try {
      return JSON.parse(fs.readFileSync(path.join(dataDir, name), 'utf8'));
    } catch {
      return fallback;
    }
  }

  function writeJson(name, data) {
    const context = requestContext.getStore();
    if (context) {
      context.documents.set(name, data);
      context.dirty.add(name);
      return true;
    }
    if (pool) throw new Error('Database state can only be written during an API request.');
    try {
      fs.mkdirSync(dataDir, { recursive: true });
      fs.writeFileSync(path.join(dataDir, name), JSON.stringify(data, null, 2));
      return true;
    } catch (error) {
      console.error('[data] could not write ' + name + ':', error.message);
      return false;
    }
  }

  async function finishTransaction(context, statusCode) {
    try {
      if (statusCode >= 500) {
        await context.client.query('ROLLBACK');
        return;
      }

      for (const name of context.dirty) {
        await context.client.query(`
          INSERT INTO ${TABLE_NAME} (key, value, updated_at)
          VALUES ($1, $2::jsonb, NOW())
          ON CONFLICT (key)
          DO UPDATE SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at
        `, [name, JSON.stringify(context.documents.get(name))]);
      }
      await context.client.query('COMMIT');
    } catch (error) {
      try {
        await context.client.query('ROLLBACK');
      } catch (rollbackError) {
        console.error('[storage] rollback failed:', rollbackError.message);
      }
      throw error;
    } finally {
      context.client.release();
    }
  }

  async function apiStorageMiddleware(req, res, next) {
    if (!pool) {
      if (isVercel) {
        return res.status(503).json({ error: 'Persistent storage is not configured.' });
      }
      return next();
    }

    let client;
    try {
      await ensureSchema();
      client = await pool.connect();
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock($1::bigint)', [LOCK_ID]);
      const { rows } = await client.query(`SELECT key, value FROM ${TABLE_NAME}`);
      const context = {
        client,
        documents: new Map(rows.map(row => [row.key, row.value])),
        dirty: new Set()
      };

      const originalEnd = res.end;
      let ending = false;
      res.end = function (...args) {
        if (ending) return this;
        ending = true;
        finishTransaction(context, res.statusCode)
          .then(() => originalEnd.apply(this, args))
          .catch(error => {
            console.error('[storage] could not commit request:', error.message);
            if (!res.headersSent) {
              res.statusCode = 500;
              res.removeHeader('Content-Length');
              res.removeHeader('ETag');
              res.removeHeader('Set-Cookie');
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              originalEnd.call(this, JSON.stringify({ error: 'Could not save your request. Please try again.' }));
            } else {
              originalEnd.apply(this, args);
            }
          });
        return this;
      };

      requestContext.run(context, next);
    } catch (error) {
      if (client) {
        try {
          await client.query('ROLLBACK');
        } catch (rollbackError) {
          console.error('[storage] rollback failed:', rollbackError.message);
        }
        client.release();
      }
      next(error);
    }
  }

  return { apiStorageMiddleware, readJson, writeJson };
}

const storage = createStorage();

module.exports = { ...storage, createStorage };
