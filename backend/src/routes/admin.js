'use strict';
const express = require('express');
const config = require('../config');
const users = require('../services/users');
const counseling = require('../services/counseling');
const { testimonials, alternatives, questionsAdmin, stats, logActivity } = require('../services/misc');
const { flash, requireAdmin } = require('../lib/middleware');
const location = require('../services/location');
const { AppError } = require('../lib/util');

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
  const data = await users.list({ ...pg(req), role: req.query.role || undefined });
  res.render('admin/konseli', { title: 'Konseli', data, q: req.query.q || '', role: req.query.role || '', menu: 'konseli' });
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
  const data = await counseling.adminList(pg(req));
  res.render('admin/konseling', { title: 'Konseling', data, q: req.query.q || '', menu: 'konseling' });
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
  const data = await testimonials.list(pg(req));
  res.render('admin/testimoni', { title: 'Testimoni', data, q: req.query.q || '', menu: 'testimoni' });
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
  const data = await alternatives.list({ ...pg(req), questionId: req.query.qid || undefined });
  res.render('admin/alternatif', { title: 'Jawaban Alternatif', data, q: req.query.q || '', qid: req.query.qid || '', qs: await counseling.questions(req.lang), menu: 'alternatif' });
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

// ---------------- Peta sebaran lokasi ----------------
router.get('/sebaran', async (req, res) => {
  const f = { from: req.query.from || '', to: req.query.to || '', source: req.query.source || '' };
  const d = await location.summary(f);
  res.render('admin/sebaran', { title: 'Peta Sebaran Pengguna', d, f, menu: 'sebaran', withMap: true });
});

router.get('/sebaran.csv', async (req, res) => {
  const d = await location.summary({ from: req.query.from, to: req.query.to, source: req.query.source });
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [['member_id', 'nama', 'peran', 'latitude', 'longitude', 'kota', 'provinsi', 'negara', 'sumber', 'waktu'].join(',')];
  d.points.forEach((p) => lines.push([p.member_id, esc(`${p.firstname} ${p.lastname}`), p.role, p.lat, p.lng, esc(p.city), esc(p.region), esc(p.country), p.source, new Date(p.created_at).toISOString()].join(',')));
  res.type('text/csv').attachment('sebaran-pengguna-sdbhsm.csv').send('\ufeff' + lines.join('\n'));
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
