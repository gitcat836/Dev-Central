const test = require('node:test');
const assert = require('node:assert/strict');
const { createStorage } = require('./storage');
const { TABLE_NAME } = require('./db-schema');

function createFakePool(initialDocuments = new Map(), failWrites = false) {
  const persisted = new Map(initialDocuments);
  let transaction = null;
  const client = {
    async query(sql, params = []) {
      const statement = sql.trim();
      if (statement === 'BEGIN') {
        transaction = new Map(persisted);
      } else if (statement.startsWith('SELECT pg_advisory_xact_lock')) {
        return { rows: [] };
      } else if (statement.startsWith('SELECT key, value')) {
        return { rows: Array.from(transaction, ([key, value]) => ({ key, value })) };
      } else if (statement.startsWith(`INSERT INTO ${TABLE_NAME}`)) {
        if (failWrites) throw new Error('test write failure');
        transaction.set(params[0], JSON.parse(params[1]));
      } else if (statement === 'COMMIT') {
        persisted.clear();
        transaction.forEach((value, key) => persisted.set(key, value));
        transaction = null;
      } else if (statement === 'ROLLBACK') {
        transaction = null;
      } else {
        throw new Error('Unexpected fake database query: ' + statement);
      }
      return { rows: [] };
    },
    release() {}
  };

  return {
    persisted,
    async query() { return { rows: [] }; },
    async connect() { return client; }
  };
}

function makeResponse() {
  return {
    statusCode: 200,
    headersSent: false,
    headers: {},
    status(code) {
      this.statusCode = code;
      return this;
    },
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value;
      return this;
    },
    removeHeader(name) {
      delete this.headers[name.toLowerCase()];
      return this;
    },
    json(value) {
      this.setHeader('content-type', 'application/json');
      return this.end(JSON.stringify(value));
    },
    end(body) {
      this.body = body;
      this.headersSent = true;
      this.resolve(this);
      return this;
    }
  };
}

function runRequest(middleware, action) {
  return new Promise((resolve, reject) => {
    const res = makeResponse();
    res.resolve = resolve;
    middleware({}, res, error => {
      if (error) return reject(error);
      try {
        action(res);
      } catch (actionError) {
        reject(actionError);
      }
    });
  });
}

test('database-backed JSON changes commit before the response is sent', async () => {
  const pool = createFakePool(new Map([['users.json', [{ email: 'old@example.com' }]]]));
  const storage = createStorage({ pool, isVercel: true });

  const response = await runRequest(storage.apiStorageMiddleware, res => {
    const users = storage.readJson('users.json', []);
    users.push({ email: 'new@example.com' });
    storage.writeJson('users.json', users);
    res.json({ ok: true });
  });

  assert.equal(response.statusCode, 200);
  assert.deepEqual(pool.persisted.get('users.json'), [
    { email: 'old@example.com' },
    { email: 'new@example.com' }
  ]);
});

test('failed database writes return an error instead of a success response', async () => {
  const pool = createFakePool(new Map(), true);
  const storage = createStorage({ pool, isVercel: true });

  const response = await runRequest(storage.apiStorageMiddleware, res => {
    storage.writeJson('orders.json', [{ id: 'cs_test' }]);
    res.json({ ok: true });
  });

  assert.equal(response.statusCode, 500);
  assert.deepEqual(JSON.parse(response.body), {
    error: 'Could not save your request. Please try again.'
  });
  assert.equal(pool.persisted.has('orders.json'), false);
});

test('Vercel API requests fail clearly when the database is not configured', async () => {
  const storage = createStorage({ pool: null, isVercel: true });
  const response = await runRequest(storage.apiStorageMiddleware, () => {
    assert.fail('The route should not run without persistent storage.');
  });

  assert.equal(response.statusCode, 503);
  assert.deepEqual(JSON.parse(response.body), {
    error: 'Persistent storage is not configured.'
  });
});
