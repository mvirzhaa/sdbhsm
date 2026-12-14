'use strict';
/**
 * REST API v1 untuk aplikasi mobile SDBHSM.
 * Autentikasi: Authorization: Bearer <JWT> (didapat dari POST /api/v1/auth/login).
 * Format respons: { data: ... } atau { error: { message, details } }.
 */
const express = require('express');
const { rateLimit } = require('express-rate-limit');
const config = require('../config');
const users = require('../services/users');
const counseling = require('../services/counseling');
const { testimonials, alternatives, stats, logActivity } = require('../services/misc');
const content = require('../services/content');
const { signToken, apiAuth, apiAdmin } = require('../lib/middleware');
const location = require('../services/location');
const { htmlToText } = require('../lib/util');

const router = express.Router();

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });

const ok = (res, data, status = 200) => res.status(status).json({ data });

/** Tambahkan versi teks polos ke blok HTML (agar mudah dirender di mobile). */
function withText(blocks) {
  return blocks.map((b) => (b.html ? { ...b, text: htmlToText(b.html) } : b));
}

// ---------------- Info & autentikasi ----------------
router.get('/health', async (req, res) => ok(res, { status: 'ok', app: config.appName, time: new Date().toISOString() }));

router.get('/about', async (req, res) => ok(res, { paragraphs: (await content.about(req.lang)).map(htmlToText) }));

router.post('/auth/register', authLimiter, async (req, res) => {
  const u = await users.register(req.body);
  ok(res, { user: u, token: signToken(u) }, 201);
});

router.post('/auth/login', authLimiter, async (req, res) => {
  const u = await users.authenticate(req.body.login, req.body.password);
  ok(res, { user: u, token: signToken(u) });
});

router.use(apiAuth);

router.get('/auth/me', (req, res) => ok(res, { user: req.user }));

// ---------------- Profil ----------------
router.get('/profile', (req, res) => ok(res, req.user));
router.put('/profile', async (req, res) => ok(res, await users.updateProfile(req.user.member_id, req.body)));

// ---------------- Konseling ----------------
router.get('/questions', async (req, res) => {
  const qs = await counseling.questions(req.lang);
  ok(res, qs.map((q) => ({ question_id: q.question_id, seq: q.seq, letter: q.letter, question_text: q.question_text, color: content.LETTER_COLORS[q.seq] })));
});

router.get('/counseling/progress', async (req, res) => ok(res, await counseling.progress(req.user.member_id)));

router.get('/counseling/side-a/:seq', async (req, res) => {
  const q = await counseling.questionBySeq(req.params.seq, req.lang);
  const ans = (await counseling.answersOf(req.user.member_id, req.lang)).find((a) => a.seq === q.seq);
  ok(res, {
    question_id: q.question_id, seq: q.seq, letter: q.letter,
    title: await counseling.sideATitle(req.user.member_id, q, req.lang),
    answer: ans ? ans.answer_side_a : null,
  });
});

router.post('/counseling/side-a/:seq', async (req, res) => {
  const r = await counseling.saveSideA(req.user.member_id, req.params.seq, req.body.answer);
  ok(res, { seq: r.question.seq, answer: r.answer, nextSeq: r.nextSeq, sideAComplete: r.sideAComplete });
});

router.get('/counseling/evaluation', async (req, res) => {
  const answers = await counseling.answersOf(req.user.member_id, req.lang);
  const a = Object.fromEntries(answers.map((x) => [x.seq, x.answer_side_a]));
  ok(res, {
    answers: answers.map((x) => ({ seq: x.seq, letter: x.letter, question_text: x.question_text, answer: x.answer_side_a, date: x.date_side_a })),
    blocks: answers.length === 6 ? withText(await content.sideAEvaluation(a, req.lang)) : [],
  });
});

router.get('/counseling/side-b/:seq', async (req, res) => {
  const q = await counseling.questionBySeq(req.params.seq, req.lang);
  const fb = await counseling.sideBFeedback(req.user, q.seq, req.lang);
  ok(res, {
    question_id: q.question_id, seq: q.seq, letter: q.letter, title: q.question_text,
    feedback: fb ? { answer: fb.answer, matched: fb.matched, html: fb.feedbackHtml, text: htmlToText(fb.feedbackHtml), media: fb.media } : null,
  });
});

router.post('/counseling/side-b/:seq', async (req, res) => {
  const r = await counseling.answerSideB(req.user, req.params.seq, req.body.answer, req.lang);
  ok(res, {
    seq: r.question.seq, answer: r.answer, matched: r.matched,
    feedbackHtml: r.feedbackHtml, feedbackText: htmlToText(r.feedbackHtml), media: r.media, nextSeq: r.nextSeq,
  });
});

router.post('/counseling/reset', async (req, res) => {
  if (req.body.mode === 'semua') await counseling.resetAll(req.user.member_id);
  else await counseling.resetSideB(req.user.member_id);
  ok(res, await counseling.progress(req.user.member_id));
});

router.get('/counseling/result', async (req, res) => {
  const answers = await counseling.answersOf(req.user.member_id, req.lang);
  ok(res, {
    progress: await counseling.progress(req.user.member_id),
    answers: answers.map((x) => ({
      seq: x.seq, letter: x.letter, question_text: x.question_text,
      side_a: x.answer_side_a, date_a: x.date_side_a, side_b: x.answer_side_b, date_b: x.date_side_b, matched: x.side_b_matched,
    })),
    compare: (await content.compareNote(req.lang)).map(htmlToText),
    muhasabah: (await content.muhasabah(req.lang)).map(htmlToText),
    author: await content.getSetting('muhasabah_author', req.lang),
  });
});

// ---------------- Testimoni ----------------
router.get('/testimonial', async (req, res) => ok(res, await testimonials.get(req.user.member_id)));
router.put('/testimonial', async (req, res) => ok(res, await testimonials.save(req.user.member_id, req.body.testimoni)));

// ---------------- Lokasi ----------------
router.get('/location/consent', async (req, res) => ok(res, await location.getConsent(req.user.member_id)));
router.put('/location/consent', async (req, res) => ok(res, await location.setConsent(req.user.member_id, req.body.consent === null ? null : req.body.consent === true)));
router.post('/location', async (req, res) => ok(res, await location.record(req.user.member_id, { ...req.body, source: ['android', 'ios'].includes(req.body.source) ? req.body.source : 'android' })));

// ---------------- Admin ----------------
const admin = express.Router();
admin.use(apiAdmin);
const pg = (req) => ({ q: req.query.q || '', page: req.query.page || 1, pageSize: Math.min(Number(req.query.pageSize) || config.pageSize, 100), lang: req.lang });

admin.get('/stats', async (req, res) => ok(res, await stats(req.lang)));
admin.get('/locations', async (req, res) => ok(res, await location.summary({ from: req.query.from, to: req.query.to, source: req.query.source })));

admin.get('/users', async (req, res) => ok(res, await users.list({ ...pg(req), role: req.query.role || undefined })));
admin.get('/users/:id', async (req, res) => {
  const k = await users.getById(req.params.id);
  if (!k) return res.status(404).json({ error: { message: 'Konseli tidak ditemukan' } });
  ok(res, { user: k, answers: await counseling.answersOf(k.member_id, req.lang), testimonial: await testimonials.get(k.member_id) });
});
admin.post('/users', async (req, res) => {
  const u = await users.adminCreate(req.body);
  await logActivity(req.user.member_id, 'create', 'users', u.member_id, 'api');
  ok(res, u, 201);
});
admin.put('/users/:id', async (req, res) => {
  const u = await users.adminUpdate(req.params.id, req.body, req.user.member_id);
  await logActivity(req.user.member_id, 'update', 'users', u.member_id, 'api');
  ok(res, u);
});
admin.delete('/users/:id', async (req, res) => {
  await users.adminDelete(req.params.id, req.user.member_id);
  await logActivity(req.user.member_id, 'delete', 'users', req.params.id, 'api');
  ok(res, { deleted: true });
});

admin.get('/answers', async (req, res) => ok(res, await counseling.adminList(pg(req))));
admin.put('/answers/:id', async (req, res) => ok(res, await counseling.adminUpdate(req.params.id, req.body)));
admin.delete('/answers/:id', async (req, res) => { await counseling.adminDelete(req.params.id); ok(res, { deleted: true }); });

admin.get('/testimonials', async (req, res) => ok(res, await testimonials.list(pg(req))));
admin.delete('/testimonials/:memberId', async (req, res) => { await testimonials.remove(req.params.memberId); ok(res, { deleted: true }); });

admin.get('/alternatives', async (req, res) => ok(res, await alternatives.list({ ...pg(req), questionId: req.query.qid || undefined })));
admin.post('/alternatives', async (req, res) => ok(res, await alternatives.create(req.body), 201));
admin.put('/alternatives/:id', async (req, res) => ok(res, await alternatives.update(req.params.id, req.body)));
admin.delete('/alternatives/:id', async (req, res) => { await alternatives.remove(req.params.id); ok(res, { deleted: true }); });

router.use('/admin', admin);

router.use((req, res) => res.status(404).json({ error: { message: 'Endpoint tidak ditemukan' } }));

module.exports = router;
