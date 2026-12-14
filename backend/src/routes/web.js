'use strict';
const express = require('express');
const { rateLimit } = require('express-rate-limit');
const users = require('../services/users');
const counseling = require('../services/counseling');
const { testimonials } = require('../services/misc');
const content = require('../services/content');
const { flash, requireLogin } = require('../lib/middleware');
const { AppError } = require('../lib/util');

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false,
  handler: (req, res, next) => next(new AppError('Terlalu banyak percobaan login. Coba lagi 15 menit lagi.', 429)),
});

/** Render ulang form dengan pesan kesalahan validasi */
function formError(res, view, e, locals = {}) {
  if (e instanceof AppError && [401, 403, 409, 422].includes(e.status)) {
    res.status(e.status);
    return res.render(view, { ...locals, error: e.message, errors: e.details || {} });
  }
  throw e;
}

function homeFor(u) { return u.role === 'admin' ? '/admin' : '/dashboard'; }

// ---------------- Autentikasi ----------------
router.get('/', (req, res) => res.redirect(req.user ? homeFor(req.user) : '/login'));

router.get(['/login', '/admin/login'], (req, res) => {
  if (req.user) return res.redirect(homeFor(req.user));
  res.render('auth/login', { title: 'Masuk', adminMode: req.path.startsWith('/admin') });
});

router.post(['/login', '/admin/login'], loginLimiter, async (req, res) => {
  const adminMode = req.path.startsWith('/admin');
  try {
    const u = await users.authenticate(req.body.login, req.body.password);
    if (adminMode && u.role !== 'admin') throw new AppError('Akun ini bukan akun admin', 403);
    await new Promise((ok, fail) => req.session.regenerate((err) => (err ? fail(err) : ok())));
    req.session.userId = u.member_id;
    flash(req, 'success', `Selamat datang, ${u.firstname}!`);
    res.redirect(homeFor(u));
  } catch (e) {
    formError(res, 'auth/login', e, { title: 'Masuk', adminMode, old: { login: req.body.login } });
  }
});

router.get('/register', (req, res) => {
  if (req.user) return res.redirect(homeFor(req.user));
  res.render('auth/register', { title: 'Daftar' });
});

router.post('/register', loginLimiter, async (req, res) => {
  try {
    await users.register(req.body);
    flash(req, 'success', 'Anda berhasil mendaftar. Silakan masuk dengan akun Anda.');
    res.redirect('/login');
  } catch (e) {
    const old = { ...req.body }; delete old.password;
    formError(res, 'auth/register', e, { title: 'Daftar', old });
  }
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/login'));
});

// ---------------- Beranda konseli ----------------
router.get('/dashboard', requireLogin, async (req, res) => {
  const progress = await counseling.progress(req.user.member_id);
  const qs = await counseling.questions(req.lang);
  const location = await require('../services/location').getConsent(req.user.member_id);
  res.render('konseli/dashboard', { title: 'Beranda', progress, qs, about: await content.about(req.lang), location });
});

// ---------------- Side A ----------------
router.get('/konseling/side-a/:seq', requireLogin, async (req, res) => {
  const seq = Number(req.params.seq);
  const p = await counseling.progress(req.user.member_id);
  const allowed = p.nextASeq || p.total;
  if (!(seq >= 1 && seq <= p.total)) return res.redirect('/konseling/side-a/1');
  if (seq > allowed) return res.redirect(`/konseling/side-a/${allowed}`);
  const q = await counseling.questionBySeq(seq, req.lang);
  const title = await counseling.sideATitle(req.user.member_id, q, req.lang);
  const ans = (await counseling.answersOf(req.user.member_id, req.lang)).find((a) => a.seq === seq);
  const media = await counseling.media(q.question_id);
  res.render('konseli/side-a', { title: `Side A - ${q.letter}`, q, qTitle: title, progress: p, media, old: { answer: ans ? ans.answer_side_a : '' } });
});

router.post('/konseling/side-a/:seq', requireLogin, async (req, res) => {
  const seq = Number(req.params.seq);
  try {
    const r = await counseling.saveSideA(req.user.member_id, seq, req.body.answer);
    res.redirect(r.nextSeq ? `/konseling/side-a/${r.nextSeq}` : '/konseling/evaluasi');
  } catch (e) {
    const q = await counseling.questionBySeq(seq, req.lang);
    const p = await counseling.progress(req.user.member_id);
    formError(res, 'konseli/side-a', e, {
      title: `Side A - ${q.letter}`, q, qTitle: await counseling.sideATitle(req.user.member_id, q, req.lang),
      progress: p, media: await counseling.media(q.question_id), old: { answer: req.body.answer },
    });
  }
});

// ---------------- Evaluasi Side A ----------------
router.get('/konseling/evaluasi', requireLogin, async (req, res) => {
  const p = await counseling.progress(req.user.member_id);
  if (!p.sideADone) { flash(req, 'info', 'Mulai permainan kartu terlebih dahulu.'); return res.redirect('/dashboard'); }
  if (!p.sideAComplete) return res.redirect(`/konseling/side-a/${p.nextASeq}`);
  const answers = await counseling.answersOf(req.user.member_id, req.lang);
  const a = Object.fromEntries(answers.map((x) => [x.seq, x.answer_side_a]));
  res.render('konseli/evaluasi', { title: 'Evaluasi Side A', answers, blocks: await content.sideAEvaluation(a, req.lang), progress: p });
});

// ---------------- Side B ----------------
router.get('/konseling/side-b/:seq', requireLogin, async (req, res) => {
  const seq = Number(req.params.seq);
  const p = await counseling.progress(req.user.member_id);
  if (!p.sideAComplete) { flash(req, 'warning', 'Selesaikan Side A terlebih dahulu.'); return res.redirect('/dashboard'); }
  const allowed = p.nextBSeq || p.total;
  if (!(seq >= 1 && seq <= p.total)) return res.redirect('/konseling/side-b/1');
  if (seq > allowed) return res.redirect(`/konseling/side-b/${allowed}`);
  const q = await counseling.questionBySeq(seq, req.lang);
  const fb = req.query.lihat ? await counseling.sideBFeedback(req.user, seq, req.lang) : null;
  res.render('konseli/side-b', { title: `Side B - ${q.letter}`, q, progress: p, feedback: fb, old: {} });
});

router.post('/konseling/side-b/:seq', requireLogin, async (req, res) => {
  const seq = Number(req.params.seq);
  try {
    await counseling.answerSideB(req.user, seq, req.body.answer, req.lang);
    res.redirect(`/konseling/side-b/${seq}?lihat=1`);
  } catch (e) {
    const q = await counseling.questionBySeq(seq, req.lang);
    formError(res, 'konseli/side-b', e, {
      title: `Side B - ${q.letter}`, q, progress: await counseling.progress(req.user.member_id), feedback: null, old: { answer: req.body.answer },
    });
  }
});

router.post('/konseling/ulang', requireLogin, async (req, res) => {
  if (req.body.mode === 'semua') {
    await counseling.resetAll(req.user.member_id);
    flash(req, 'info', 'Permainan dimulai ulang dari Side A.');
    return res.redirect('/konseling/side-a/1');
  }
  await counseling.resetSideB(req.user.member_id);
  flash(req, 'info', 'Side B dimulai ulang.');
  res.redirect('/konseling/side-b/1');
});

// ---------------- Hasil konseling ----------------
router.get('/konseling', requireLogin, async (req, res) => {
  const p = await counseling.progress(req.user.member_id);
  const answers = await counseling.answersOf(req.user.member_id, req.lang);
  res.render('konseli/hasil', {
    title: 'Hasil Konseling', progress: p, answers,
    compare: await content.compareNote(req.lang), muhasabah: await content.muhasabah(req.lang), author: await content.getSetting('muhasabah_author', req.lang),
  });
});

// ---------------- Profil ----------------
router.get('/profil', requireLogin, async (req, res) => res.render('konseli/profil', { title: 'Akun Saya', location: await require('../services/location').getConsent(req.user.member_id) }));

router.get('/profil/edit', requireLogin, (req, res) => res.render('konseli/profil-edit', { title: 'Ubah Profil', old: req.user }));

router.post('/profil/edit', requireLogin, async (req, res) => {
  try {
    await users.updateProfile(req.user.member_id, req.body);
    flash(req, 'success', 'Anda berhasil memperbarui data. Terima kasih.');
    res.redirect('/profil');
  } catch (e) {
    formError(res, 'konseli/profil-edit', e, { title: 'Ubah Profil', old: { ...req.body, password: '' } });
  }
});

// ---------------- Testimoni ----------------
router.get('/testimoni', requireLogin, async (req, res) => {
  const t = await testimonials.get(req.user.member_id);
  res.render('konseli/testimoni', { title: 'Testimoni', testi: t, edit: !t || req.query.edit === '1', old: { testimoni: t ? t.testimoni : '' } });
});

router.post('/testimoni', requireLogin, async (req, res) => {
  try {
    const existed = await testimonials.get(req.user.member_id);
    await testimonials.save(req.user.member_id, req.body.testimoni);
    flash(req, 'success', existed ? 'Testimoni berhasil diperbarui. Terima kasih.' : 'Terima kasih atas testimoni Anda.');
    res.redirect('/testimoni');
  } catch (e) {
    formError(res, 'konseli/testimoni', e, { title: 'Testimoni', testi: null, edit: true, old: { testimoni: req.body.testimoni } });
  }
});

module.exports = router;
