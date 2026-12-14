'use strict';
const express = require('express');
const config = require('../config');
const users = require('../services/users');
const counseling = require('../services/counseling');
const { testimonials, alternatives, questionsAdmin, stats, logActivity } = require('../services/misc');
const { flash, requireAdmin } = require('../lib/middleware');
const location = require('../services/location');
const content = require('../services/content');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { AppError } = require('../lib/util');

const datatable = require('./../lib/datatable');
const tables = require('./../lib/tables');
const rincianSvc = require('../services/rincian');
const router = express.Router();
router.use(requireAdmin);

function formError(res, view, e, locals = {}) {
  if (e instanceof AppError && [409, 422].includes(e.status)) {
    res.status(e.status);
    return res.render(view, { ...locals, error: e.message, errors: e.details || {} });
  }
  throw e;
}
const pg = (req) => ({ q: req.query.q || '', page: req.query.page || 1, pageSize: config.pageSize, lang: req.lang });

// ---------------- Dashboard ----------------
router.get('/', async (req, res) => {
  res.render('admin/dashboard', { title: 'Dashboard', s: await stats(req.lang), menu: 'dashboard' });
});

// ---------------- Konseli ----------------
router.get('/konseli', async (req, res) => {
  const rows = await users.listAll();
  await datatable.respond(req, res, tables.konseli, rows, 'admin/konseli', { title: 'Konseli', menu: 'konseli' });
});

router.get('/konseli/tambah', (req, res) => res.render('admin/konseli-form', { title: 'Tambah Konseli', mode: 'create', old: { role: 'konseli' }, menu: 'konseli' }));

router.post('/konseli/tambah', async (req, res) => {
  try {
    const u = await users.adminCreate(req.body);
    await logActivity(req.user.member_id, 'create', 'users', u.member_id, u.username);
    flash(req, 'success', `Konseli ${u.firstname} berhasil ditambahkan.`);
    res.redirect('/admin/konseli');
  } catch (e) {
    formError(res, 'admin/konseli-form', e, { title: 'Tambah Konseli', mode: 'create', old: { ...req.body, password: '' }, menu: 'konseli' });
  }
});

router.get('/konseli/:id', async (req, res) => {
  const k = await users.getById(req.params.id);
  if (!k) throw new AppError('Konseli tidak ditemukan', 404);
  const answers = await counseling.answersOf(k.member_id, req.lang);
  const testi = await testimonials.get(k.member_id);
  res.render('admin/konseli-view', { title: 'Detail Konseli', k, answers, testi, menu: 'konseli' });
});

router.get('/konseli/:id/edit', async (req, res) => {
  const k = await users.getById(req.params.id);
  if (!k) throw new AppError('Konseli tidak ditemukan', 404);
  res.render('admin/konseli-form', { title: 'Ubah Konseli', mode: 'edit', k, old: k, menu: 'konseli' });
});

router.post('/konseli/:id/edit', async (req, res) => {
  const k = await users.getById(req.params.id);
  if (!k) throw new AppError('Konseli tidak ditemukan', 404);
  try {
    await users.adminUpdate(k.member_id, req.body, req.user.member_id);
    await logActivity(req.user.member_id, 'update', 'users', k.member_id);
    flash(req, 'success', 'Data konseli berhasil diperbarui.');
    res.redirect(`/admin/konseli/${k.member_id}`);
  } catch (e) {
    formError(res, 'admin/konseli-form', e, { title: 'Ubah Konseli', mode: 'edit', k, old: { ...req.body, password: '' }, menu: 'konseli' });
  }
});

router.post('/konseli/:id/hapus', async (req, res) => {
  await users.adminDelete(req.params.id, req.user.member_id);
  await logActivity(req.user.member_id, 'delete', 'users', req.params.id);
  flash(req, 'success', 'Konseli beserta data konseling & testimoninya telah dihapus.');
  res.redirect('/admin/konseli');
});

// ---------------- Konseling ----------------
router.get('/konseling', async (req, res) => {
  const rows = await counseling.adminEvery(req.lang);
  await datatable.respond(req, res, tables.konseling, rows, 'admin/konseling', { title: 'Konseling', menu: 'konseling' });
});

router.get('/konseling/:id/edit', async (req, res) => {
  const row = await counseling.adminGet(req.params.id, req.lang);
  res.render('admin/konseling-form', { title: 'Ubah Jawaban Konseling', row, old: row, menu: 'konseling' });
});

router.post('/konseling/:id/edit', async (req, res) => {
  const row = await counseling.adminGet(req.params.id, req.lang);
  try {
    await counseling.adminUpdate(row.id, req.body);
    await logActivity(req.user.member_id, 'update', 'answers', row.id);
    flash(req, 'success', 'Jawaban konseling berhasil diperbarui.');
    res.redirect('/admin/konseling');
  } catch (e) {
    formError(res, 'admin/konseling-form', e, { title: 'Ubah Jawaban Konseling', row, old: req.body, menu: 'konseling' });
  }
});

router.post('/konseling/:id/hapus', async (req, res) => {
  await counseling.adminDelete(req.params.id);
  await logActivity(req.user.member_id, 'delete', 'answers', req.params.id);
  flash(req, 'success', 'Data konseling dihapus.');
  res.redirect(req.get('referer') && req.get('referer').includes('/admin/konseli/') ? req.get('referer') : '/admin/konseling');
});

// ---------------- Testimoni ----------------
router.get('/testimoni', async (req, res) => {
  const rows = await testimonials.all();
  await datatable.respond(req, res, tables.testimoni, rows, 'admin/testimoni', { title: 'Testimoni', menu: 'testimoni' });
});

router.get('/testimoni/:memberId/edit', async (req, res) => {
  const t = await testimonials.getWithUser(req.params.memberId);
  res.render('admin/testimoni-form', { title: 'Ubah Testimoni', t, old: t, menu: 'testimoni' });
});

router.post('/testimoni/:memberId/edit', async (req, res) => {
  const t = await testimonials.getWithUser(req.params.memberId);
  try {
    await testimonials.save(t.member_id, req.body.testimoni);
    await logActivity(req.user.member_id, 'update', 'testimonials', t.member_id);
    flash(req, 'success', 'Testimoni berhasil diperbarui.');
    res.redirect('/admin/testimoni');
  } catch (e) {
    formError(res, 'admin/testimoni-form', e, { title: 'Ubah Testimoni', t, old: req.body, menu: 'testimoni' });
  }
});

router.post('/testimoni/:memberId/hapus', async (req, res) => {
  await testimonials.remove(req.params.memberId);
  await logActivity(req.user.member_id, 'delete', 'testimonials', req.params.memberId);
  flash(req, 'success', 'Testimoni dihapus.');
  res.redirect('/admin/testimoni');
});

// ---------------- Jawaban alternatif (ASDBHSM) ----------------
router.get('/alternatif', async (req, res) => {
  const rows = await alternatives.all(req.lang);
  await datatable.respond(req, res, tables.alternatif, rows, 'admin/alternatif', { title: 'Jawaban Alternatif', menu: 'alternatif' });
});

router.get('/alternatif/tambah', async (req, res) => {
  res.render('admin/alternatif-form', { title: 'Tambah Jawaban Alternatif', mode: 'create', old: { question_id: req.query.qid || 'qu1' }, qs: await counseling.questions(req.lang), menu: 'alternatif' });
});

router.post('/alternatif/tambah', async (req, res) => {
  try {
    const r = await alternatives.create(req.body);
    await logActivity(req.user.member_id, 'create', 'alternative_answers', r.id, r.answer_text);
    flash(req, 'success', 'Jawaban alternatif ditambahkan.');
    res.redirect('/admin/alternatif');
  } catch (e) {
    formError(res, 'admin/alternatif-form', e, { title: 'Tambah Jawaban Alternatif', mode: 'create', old: req.body, qs: await counseling.questions(req.lang), menu: 'alternatif' });
  }
});

router.get('/alternatif/:id/edit', async (req, res) => {
  const row = await alternatives.get(req.params.id);
  res.render('admin/alternatif-form', { title: 'Ubah Jawaban Alternatif', mode: 'edit', row, old: row, qs: await counseling.questions(req.lang), menu: 'alternatif' });
});

router.post('/alternatif/:id/edit', async (req, res) => {
  const row = await alternatives.get(req.params.id);
  try {
    await alternatives.update(row.id, req.body);
    await logActivity(req.user.member_id, 'update', 'alternative_answers', row.id);
    flash(req, 'success', 'Jawaban alternatif diperbarui.');
    res.redirect('/admin/alternatif');
  } catch (e) {
    formError(res, 'admin/alternatif-form', e, { title: 'Ubah Jawaban Alternatif', mode: 'edit', row, old: req.body, qs: await counseling.questions(req.lang), menu: 'alternatif' });
  }
});

router.post('/alternatif/:id/hapus', async (req, res) => {
  await alternatives.remove(req.params.id);
  await logActivity(req.user.member_id, 'delete', 'alternative_answers', req.params.id);
  flash(req, 'success', 'Jawaban alternatif dihapus.');
  res.redirect('/admin/alternatif');
});

// ---------------- Pertanyaan & umpan balik ----------------
router.get('/pertanyaan', async (req, res) => {
  res.render('admin/pertanyaan', { title: 'Pertanyaan & Umpan Balik', qs: await counseling.questions(), menu: 'pertanyaan' });
});

router.get('/pertanyaan/:qid/edit', async (req, res) => {
  const q = await counseling.question(req.params.qid);
  res.render('admin/pertanyaan-form', { title: `Ubah Pertanyaan ${q.letter}`, q, old: q, menu: 'pertanyaan' });
});

router.post('/pertanyaan/:qid/edit', async (req, res) => {
  const q = await counseling.question(req.params.qid);
  try {
    await questionsAdmin.update(q.question_id, req.body);
    await logActivity(req.user.member_id, 'update', 'questions', q.question_id);
    flash(req, 'success', 'Pertanyaan & umpan balik diperbarui.');
    res.redirect('/admin/pertanyaan');
  } catch (e) {
    formError(res, 'admin/pertanyaan-form', e, { title: `Ubah Pertanyaan ${q.letter}`, q, old: req.body, menu: 'pertanyaan' });
  }
});


// ---------------- Konten halaman (evaluasi Side A, perbandingan, muhasabah, tentang) ----------------
const secOf = (req) => {
  const k = req.params.section;
  if (!content.SECTIONS[k]) throw new AppError('Bagian konten tidak ditemukan', 404);
  return k;
};
const kontenCtx = (section, extra = {}) => ({ section, sections: content.SECTIONS, typeLabel: content.TYPE_LABEL, menu: 'konten', ...extra });
const IMG_MAGIC = [
  ['image/png', 'png', (b) => b.length > 8 && b.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))],
  ['image/jpeg', 'jpg', (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff],
  ['image/webp', 'webp', (b) => b.length > 12 && b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP'],
  ['image/gif', 'gif', (b) => b.length > 6 && /^GIF8[79]a$/.test(b.slice(0, 6).toString())],
];

router.get('/konten', (req, res) => res.redirect('/admin/konten/evaluasi'));

router.post('/konten/unggah', express.raw({ type: IMG_MAGIC.map((m) => m[0]), limit: '3mb' }), async (req, res) => {
  try {
    const buf = req.body;
    const kind = Buffer.isBuffer(buf) && IMG_MAGIC.find((m) => m[0] === req.get('content-type') && m[2](buf));
    if (!kind) throw new AppError('Berkas harus gambar PNG, JPG, WEBP, atau GIF (maksimal 3 MB)', 422);
    const name = `konten-${Date.now()}-${crypto.randomBytes(3).toString('hex')}.${kind[1]}`;
    const dir = path.join(__dirname, '..', '..', 'public', 'uploads', 'img');
    await fs.promises.mkdir(dir, { recursive: true });
    await fs.promises.writeFile(path.join(dir, name), buf);
    await logActivity(req.user.member_id, 'upload', 'content_blocks', null, name);
    res.json({ url: `/uploads/img/${name}` });
  } catch (e) {
    res.status(e.status || 500).json({ error: { message: req.t(e.status ? e.message : 'Terjadi kesalahan pada server') } });
  }
});

router.post('/konten/pengaturan', async (req, res) => {
  await content.setSetting('muhasabah_author', req.body.author_id, req.body.author_en);
  await logActivity(req.user.member_id, 'update', 'content_settings', null, 'muhasabah_author');
  flash(req, 'success', 'Nama penulis muhasabah disimpan.');
  res.redirect('/admin/konten/muhasabah');
});

router.get('/konten/pratinjau/:section', async (req, res) => {
  const section = secOf(req);
  const blocks = await content.render(section, req.lang, content.SAMPLE_ANSWERS);
  const author = section === 'muhasabah' ? await content.getSetting('muhasabah_author', req.lang) : '';
  res.render('admin/konten-pratinjau', kontenCtx(section, { title: 'Pratinjau Konten', blocks, author }));
});

router.get('/konten/blok/:id/edit', async (req, res) => {
  const b = await content.get(req.params.id);
  if (!b) throw new AppError('Blok tidak ditemukan', 404);
  res.render('admin/konten-form', kontenCtx(b.section, { title: 'Ubah Blok', mode: 'edit', type: b.type, b, old: b }));
});

router.post('/konten/blok/:id/edit', async (req, res) => {
  const b = await content.get(req.params.id);
  if (!b) throw new AppError('Blok tidak ditemukan', 404);
  try {
    await content.update(b.id, req.body);
    await logActivity(req.user.member_id, 'update', 'content_blocks', b.id);
    flash(req, 'success', 'Blok konten diperbarui.');
    res.redirect(`/admin/konten/${b.section}#blok-${b.id}`);
  } catch (e) {
    formError(res, 'admin/konten-form', e, kontenCtx(b.section, { title: 'Ubah Blok', mode: 'edit', type: b.type, b, old: { ...req.body, active: req.body.active === 'on' } }));
  }
});

router.post('/konten/blok/:id/geser', async (req, res) => {
  const b = await content.move(req.params.id, req.body.dir === 'naik' ? 'naik' : 'turun');
  res.redirect(`/admin/konten/${b.section}#blok-${b.id}`);
});

router.post('/konten/blok/:id/aktif', async (req, res) => {
  const b = await content.setActive(req.params.id, req.body.active === '1');
  await logActivity(req.user.member_id, 'update', 'content_blocks', b.id, b.active ? 'aktif' : 'nonaktif');
  res.redirect(`/admin/konten/${b.section}#blok-${b.id}`);
});

router.post('/konten/blok/:id/hapus', async (req, res) => {
  const b = await content.remove(req.params.id);
  await logActivity(req.user.member_id, 'delete', 'content_blocks', b.id);
  flash(req, 'success', 'Blok konten dihapus.');
  res.redirect(`/admin/konten/${b.section}`);
});

router.get('/konten/:section', async (req, res) => {
  const section = secOf(req);
  const rows = await content.list(section);
  const author = section === 'muhasabah' ? await content.getSettingRaw('muhasabah_author') : null;
  const numbered = rows.map((r, i) => ({ ...r, no: i + 1 }));
  await datatable.respond(req, res, (c) => tables.konten({ ...c, t: c.t }), numbered, 'admin/konten', kontenCtx(section, { title: 'Konten Halaman', author, typeLabel: content.TYPE_LABEL }));
});

router.get('/konten/:section/tambah', async (req, res) => {
  const section = secOf(req);
  const types = content.SECTIONS[section].types;
  const type = types.includes(req.query.type) ? req.query.type : types[0];
  const next = (await content.list(section)).filter((b) => b.type === 'heading').length + 1;
  const old = { active: true, seq: Math.min(next, 6), letter: ['S', 'D', 'B', 'H', 'S', 'M'][Math.min(next, 6) - 1] };
  res.render('admin/konten-form', kontenCtx(section, { title: 'Tambah Blok', mode: 'create', type, old }));
});

router.post('/konten/:section/tambah', async (req, res) => {
  const section = secOf(req);
  const type = String(req.body.type || '');
  try {
    const b = await content.create(section, type, { ...req.body, active: req.body.active === 'on' ? 'on' : 'off' });
    await logActivity(req.user.member_id, 'create', 'content_blocks', b.id, type);
    flash(req, 'success', 'Blok konten ditambahkan.');
    res.redirect(`/admin/konten/${section}#blok-${b.id}`);
  } catch (e) {
    formError(res, 'admin/konten-form', e, kontenCtx(section, { title: 'Tambah Blok', mode: 'create', type, old: { ...req.body, active: req.body.active === 'on' } }));
  }
});

// ---------------- Peta sebaran lokasi ----------------
router.get('/sebaran', async (req, res) => {
  const f = { from: req.query.from || '', to: req.query.to || '', source: req.query.source || '' };
  const d = await location.summary(f);
  if (['xlsx', 'pdf'].includes(req.query.format)) return datatable.respond(req, res, tables.wilayah, d.byRegion, null, {});
  const wctx = { t: req.t, lang: req.lang, base: req.baseUrl + req.path };
  const wil = datatable.build(tables.wilayah(wctx), d.byRegion, req.query, wctx);
  res.render('admin/sebaran', { title: 'Peta Sebaran Pengguna', d, f, wil, menu: 'sebaran', withMap: true });
});

router.get('/sebaran.csv', async (req, res) => {
  const d = await location.summary({ from: req.query.from, to: req.query.to, source: req.query.source });
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [['member_id', 'nama', 'peran', 'latitude', 'longitude', 'kota', 'provinsi', 'negara', 'sumber', 'waktu'].join(',')];
  d.points.forEach((p) => lines.push([p.member_id, esc(`${p.firstname} ${p.lastname}`), p.role, p.lat, p.lng, esc(p.city), esc(p.region), esc(p.country), p.source, new Date(p.created_at).toISOString()].join(',')));
  res.type('text/csv').attachment('sebaran-pengguna-sdbhsm.csv').send('\ufeff' + lines.join('\n'));
});

// ---------------- Rincian card (dashboard & peta sebaran) ----------------
router.get('/rincian/:key', async (req, res) => {
  const key = req.params.key;
  const meta = tables.RINCIAN[key];
  if (!meta) return res.status(404).render('error', { title: 'Tidak ditemukan', message: 'Rincian tidak ditemukan.' });
  const rows = await rincianSvc.rows(key, req.query);
  const sebaranKeys = ['peta', 'izin', 'tolak', 'belum'];
  const back = sebaranKeys.includes(key) ? '/admin/sebaran' : '/admin';
  await datatable.respond(req, res, tables.rincian(key), rows, 'admin/rincian', { title: meta.title, menu: sebaranKeys.includes(key) ? 'sebaran' : 'dashboard', back });
});

// ---------------- Cetak laporan ----------------
router.get('/cetak/konseli', async (req, res) => {
  res.render('admin/cetak', { title: 'Laporan Data Konseli', kind: 'konseli', rows: await users.listAll('konseli'), printedBy: req.user });
});
router.get('/cetak/konseling', async (req, res) => {
  res.render('admin/cetak', { title: 'Laporan Data Konseling', kind: 'konseling', rows: await counseling.adminAll(req.lang), printedBy: req.user });
});
router.get('/cetak/testimoni', async (req, res) => {
  res.render('admin/cetak', { title: 'Laporan Testimoni', kind: 'testimoni', rows: await testimonials.all(), printedBy: req.user });
});

module.exports = router;
