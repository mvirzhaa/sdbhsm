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
    const r = await fetch(base + path, { method: opt.method || 'GET', headers: { 'content-type': 'application/json', ...(opt.lang ? { 'x-lang': opt.lang } : {}), ...(opt.token ? { authorization: `Bearer ${opt.token}` } : {}) }, body: opt.body ? JSON.stringify(opt.body) : undefined });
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

    // Jawaban alternatif satu baris (ID + EN): jawaban Inggris juga dianggap "sadar"
    await db.query(`INSERT INTO alternative_answers (question_id, answer_text, answer_text_en) VALUES ('qu3', 'Tes Indonesia', 'Test English')`);
    const altEn = await call('/counseling/side-b/3', { method: 'POST', token, body: { answer: 'test english' } });
    assert.strictEqual(altEn.json.data.matched, true);
    await db.query(`DELETE FROM alternative_answers WHERE answer_text = 'Tes Indonesia'`);

    // Konten evaluasi dari basis data, dua bahasa, jawaban peserta disisipkan tebal & di-escape
    const evId = await call('/counseling/evaluation', { token });
    const evEn = await call('/counseling/evaluation', { token, lang: 'en' });
    assert.ok(evId.json.data.blocks.some((b) => b.type === 'heading' && b.text === 'Siapakah Anda?'));
    assert.ok(evEn.json.data.blocks.some((b) => b.type === 'heading' && b.text === 'Who are you?'));
    assert.ok(evEn.json.data.blocks.some((b) => b.html && b.html.includes('<b>Jawaban 1</b>')));

    const forbidden = await call('/admin/stats', { token });
    assert.strictEqual(forbidden.status, 403);

    // Dwibahasa: pertanyaan & pesan galat dalam bahasa Inggris
    const qsEn = await call('/questions', { token, lang: 'en' });
    assert.strictEqual(qsEn.json.data[0].question_text, 'Who are you?');
    const errEn = await call('/counseling/side-a/1', { method: 'POST', token, lang: 'en', body: { answer: '' } });
    assert.strictEqual(errEn.json.error.message, 'The answer cannot be empty');

    // Lokasi: ditolak sebelum izin, tersimpan (dibulatkan) setelah izin, terhapus saat izin dicabut
    const noConsent = await call('/location', { method: 'POST', token, body: { latitude: -6.5971, longitude: 106.806, source: 'android' } });
    assert.strictEqual(noConsent.status, 403);
    await call('/location/consent', { method: 'PUT', token, body: { consent: true } });
    const saved = await call('/location', { method: 'POST', token, body: { latitude: -6.5971, longitude: 106.806, source: 'android', city: 'Kota Bogor', region: 'Jawa Barat' } });
    assert.strictEqual(saved.json.data.saved, true);
    const row = await db.one(`SELECT latitude::float AS lat, longitude::float AS lng FROM user_locations WHERE id = $1`, [saved.json.data.id]);
    assert.deepStrictEqual([row.lat, row.lng], [-6.6, 106.81]);
    await call('/location/consent', { method: 'PUT', token, body: { consent: false } });
    const left = await db.one(`SELECT count(*) AS n FROM user_locations l JOIN users u USING (member_id) WHERE u.username = $1`, [uname]);
    assert.strictEqual(left.n, 0);

    await db.query('DELETE FROM users WHERE username = $1', [uname]);
  } finally {
    server.close();
    await db.pool.end();
  }
});
