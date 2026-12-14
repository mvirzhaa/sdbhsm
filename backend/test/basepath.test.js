'use strict';
const test = require('node:test');
const assert = require('node:assert');

test('BASE_PATH=/sdbhsm menyajikan aset statis dan prefix API 404', async () => {
  const prevBase = process.env.BASE_PATH;
  process.env.BASE_PATH = 'sdbhsm/';
  delete require.cache[require.resolve('../src/config')];
  delete require.cache[require.resolve('../src/app')];

  const config = require('../src/config');
  assert.strictEqual(config.basePath, '/sdbhsm');

  const app = require('../src/app');
  const db = require('../src/db');
  const server = app.listen(0);
  const origin = `http://127.0.0.1:${server.address().port}`;
  try {
    const logo = await fetch(`${origin}/sdbhsm/public/img/logo.png`);
    assert.strictEqual(logo.status, 200);

    const upload = await fetch(`${origin}/sdbhsm/uploads/img/peta_konsep_mahluk_allah.png`);
    assert.strictEqual(upload.status, 200);

    const apiUnauth = await fetch(`${origin}/sdbhsm/api/v1/counseling/progress`);
    assert.strictEqual(apiUnauth.status, 401);
    const body = await apiUnauth.json();
    assert.ok(body.error && body.error.message);
  } finally {
    server.close();
    await db.pool.end();
    if (prevBase === undefined) delete process.env.BASE_PATH;
    else process.env.BASE_PATH = prevBase;
  }
});

test('semua template EJS dapat dikompilasi tanpa syntax error', () => {
  const fs = require('fs');
  const path = require('path');
  const ejs = require('ejs');
  const viewsDir = path.join(__dirname, '..', 'views');
  function walk(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (p.endsWith('.ejs')) {
        ejs.compile(fs.readFileSync(p, 'utf8'), { filename: p });
      }
    }
  }
  walk(viewsDir);
});
