'use strict';
/**
 * Uji integrasi API. Membutuhkan basis data uji yang SUDAH berisi data demo:
 *   TEST_DATABASE_URL=postgres://.../sdbhsm_test npm run db:init && npm run db:demo && npm test
 * Dilewati otomatis bila TEST_DATABASE_URL tidak diisi.
 */
const test = require('node:test');
const assert = require('node:assert');

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

test('alur konseli lewat API', { skip: !url && 'TEST_DATABASE_URL tidak diisi' }, async (t) => {
  const app = require('../src/app');
  const db = require('../src/db');
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}/api/v1`;
  const call = async (path, opt = {}) => {
    const r = await fetch(base + path, { method: opt.method || 'GET', headers: { 'content-type': 'application/json', ...(opt.token ? { authorization: `Bearer ${opt.token}` } : {}) }, body: opt.body ? JSON.stringify(opt.body) : undefined });
    return { status: r.status, json: await r.json() };
  };
  try {
    const uname = `uji${Date.now()}`;
    const reg = await call('/auth/register', { method: 'POST', body: { firstname: 'Uji', lastname: 'Coba', username: uname, email: `${uname}@contoh.test`, password: 'rahasia1' } });
    assert.strictEqual(reg.status, 201);
    const token = reg.json.data.token;

    const early = await call('/counseling/side-b/1', { method: 'POST', token, body: { answer: 'x' } });
    assert.strictEqual(early.status, 409, 'Side B ditolak sebelum Side A lengkap');

    for (let i = 1; i <= 6; i++) {
      const r = await call(`/counseling/side-a/${i}`, { method: 'POST', token, body: { answer: `jawaban ${i}` } });
      assert.strictEqual(r.status, 200);
    }
    const ok = await call('/counseling/side-b/1', { method: 'POST', token, body: { answer: 'hamba allah' } });
    assert.strictEqual(ok.json.data.matched, true);
    const no = await call('/counseling/side-b/2', { method: 'POST', token, body: { answer: 'Bogor' } });
    assert.strictEqual(no.json.data.matched, false);

    const forbidden = await call('/admin/stats', { token });
    assert.strictEqual(forbidden.status, 403);

    await db.query('DELETE FROM users WHERE username = $1', [uname]);
  } finally {
    server.close();
    await db.pool.end();
  }
});
