'use strict';
const db = require('../db');
const { AppError, titleCase, fillTemplate, str, fullName } = require('../lib/util');

/** Ganti teks pertanyaan/umpan balik ke versi Inggris bila lang = 'en' dan tersedia. */
function localize(q, lang) {
  if (!q || lang !== 'en') return q;
  return {
    ...q,
    question_text_id: q.question_text,
    question_text: q.question_text_en || q.question_text,
    feedback_match: q.feedback_match_en || q.feedback_match,
    feedback_reflect: q.feedback_reflect_en || q.feedback_reflect,
  };
}

/** Terjemahkan kolom question_text pada baris v_answers / v_alternative_answers. */
async function localizeRows(rows, lang) {
  if (lang !== 'en' || !rows.length) return rows;
  const qs = await db.many(`SELECT question_id, question_text_en FROM questions`);
  const m = Object.fromEntries(qs.map((q) => [q.question_id, q.question_text_en]));
  return rows.map((r) => (m[r.question_id] ? { ...r, question_text: m[r.question_id] } : r));
}

async function questions(lang) {
  return (await db.many(`SELECT * FROM questions ORDER BY seq`)).map((q) => localize(q, lang));
}

async function question(qid) {
  const q = await db.one(`SELECT * FROM questions WHERE question_id = $1`, [qid]);
  if (!q) throw new AppError('Pertanyaan tidak ditemukan', 404);
  return q;
}

async function questionBySeq(seq, lang) {
  const q = await db.one(`SELECT * FROM questions WHERE seq = $1`, [Number(seq)]);
  if (!q) throw new AppError('Pertanyaan tidak ditemukan', 404);
  return localize(q, lang);
}

async function media(qid) {
  return db.many(`SELECT media_type, file_name, title FROM question_media WHERE question_id = $1 ORDER BY media_id`, [qid]);
}

async function answersOf(memberId, lang) {
  return localizeRows(await db.many(`SELECT * FROM v_answers WHERE member_id = $1 ORDER BY seq`, [memberId]), lang);
}

/** Status progres konseling: berapa pertanyaan Side A/B sudah dijawab & langkah berikutnya. */
async function progress(memberId) {
  const qs = await questions();
  const ans = await answersOf(memberId);
  const byQ = Object.fromEntries(ans.map((a) => [a.question_id, a]));
  const nextA = qs.find((q) => !byQ[q.question_id]);
  const sideADone = qs.filter((q) => byQ[q.question_id]).length;
  const nextB = qs.find((q) => !(byQ[q.question_id] && byQ[q.question_id].answer_side_b));
  const sideBDone = qs.filter((q) => byQ[q.question_id] && byQ[q.question_id].answer_side_b).length;
  return {
    total: qs.length,
    sideADone,
    sideBDone,
    sideAComplete: sideADone === qs.length,
    sideBComplete: sideBDone === qs.length,
    nextASeq: nextA ? nextA.seq : null,
    nextBSeq: sideADone === qs.length && nextB ? nextB.seq : null,
  };
}

/** Judul pertanyaan Side A; pertanyaan ke-6 menyebut jawaban ke-5 (seperti sistem lama). */
async function sideATitle(memberId, q, lang) {
  if (q.seq !== 6) return q.question_text;
  const prev = await db.one(
    `SELECT a.answer_side_a FROM answers a JOIN questions q ON q.question_id=a.question_id WHERE a.member_id=$1 AND q.seq=5`,
    [memberId]
  );
  if (!prev) return q.question_text;
  return lang === 'en' ? `What benefit do you gain from ${prev.answer_side_a}?` : `Manfaat apa yang Anda peroleh dari ${prev.answer_side_a} ?`;
}

function cleanAnswer(raw) {
  const a = titleCase(str(raw, 500));
  if (!a) throw new AppError('Jawaban tidak boleh kosong', 422, { answer: 'Jawaban tidak boleh kosong' });
  return a;
}

/** Simpan jawaban Side A (insert atau perbarui). Harus urut. */
async function saveSideA(memberId, seq, rawAnswer) {
  const q = await questionBySeq(seq);
  const p = await progress(memberId);
  const allowedMax = p.nextASeq || p.total;
  if (q.seq > allowedMax) throw new AppError(`Jawab dulu pertanyaan nomor ${allowedMax}`, 409);
  const answer = cleanAnswer(rawAnswer);
  await db.query(
    `INSERT INTO answers (member_id, question_id, answer_side_a, date_side_a)
     VALUES ($1,$2,$3, now())
     ON CONFLICT (member_id, question_id)
     DO UPDATE SET answer_side_a = EXCLUDED.answer_side_a, date_side_a = now()`,
    [memberId, q.question_id, answer]
  );
  const next = q.seq < p.total ? q.seq + 1 : null;
  return { question: q, answer, nextSeq: next, sideAComplete: next === null };
}

/** Jawab Side B: dibandingkan dengan jawaban alternatif, lalu beri umpan balik reflektif. */
async function answerSideB(user, seq, rawAnswer, lang) {
  const q = await questionBySeq(seq, lang);
  const p = await progress(user.member_id);
  if (!p.sideAComplete) throw new AppError('Selesaikan Side A terlebih dahulu', 409);
  const allowedMax = p.nextBSeq || p.total;
  if (q.seq > allowedMax) throw new AppError(`Jawab dulu pertanyaan nomor ${allowedMax} pada Side B`, 409);
  const answer = cleanAnswer(rawAnswer);
  const match = await db.one(
    `SELECT id FROM alternative_answers WHERE question_id = $1 AND (lower(btrim(answer_text)) = lower(btrim($2)) OR lower(btrim(answer_text_en)) = lower(btrim($2))) LIMIT 1`,
    [q.question_id, answer]
  );
  const matched = Boolean(match);
  const r = await db.query(
    `UPDATE answers SET answer_side_b=$1, date_side_b=now(), side_b_matched=$2 WHERE member_id=$3 AND question_id=$4`,
    [answer, matched, user.member_id, q.question_id]
  );
  if (!r.rowCount) throw new AppError('Jawaban Side A untuk pertanyaan ini belum ada', 409);
  return { question: q, answer, ...buildFeedback(q, answer, matched, user), nextSeq: q.seq < p.total ? q.seq + 1 : null };
}

function buildFeedback(q, answer, matched, user) {
  const vars = { jawaban: answer, nama: fullName(user) };
  const html = fillTemplate(matched ? q.feedback_match : q.feedback_reflect, vars);
  const mediaOut = !matched && q.reflect_media_url ? { type: q.reflect_media_type, url: q.reflect_media_url } : null;
  return { matched, feedbackHtml: html, media: mediaOut };
}

/** Umpan balik Side B yang tersimpan (untuk ditampilkan ulang). */
async function sideBFeedback(user, seq, lang) {
  const q = await questionBySeq(seq, lang);
  const a = await db.one(`SELECT * FROM answers WHERE member_id=$1 AND question_id=$2`, [user.member_id, q.question_id]);
  if (!a || !a.answer_side_b) return null;
  return { question: q, answer: a.answer_side_b, ...buildFeedback(q, a.answer_side_b, a.side_b_matched, user) };
}

/** Mulai ulang Side B (konseli ingin mengulang refleksi). */
async function resetSideB(memberId) {
  await db.query(`UPDATE answers SET answer_side_b=NULL, date_side_b=NULL, side_b_matched=NULL WHERE member_id=$1`, [memberId]);
}

/** Mulai ulang seluruh permainan. */
async function resetAll(memberId) {
  await db.query(`DELETE FROM answers WHERE member_id=$1`, [memberId]);
}

// ---------------- Admin ----------------
async function adminList({ q = '', page = 1, pageSize = 10, lang } = {}) {
  const kw = `%${str(q, 100)}%`;
  const where = `(firstname ILIKE $1 OR lastname ILIKE $1 OR email::text ILIKE $1 OR answer_side_a ILIKE $1 OR answer_side_b ILIKE $1 OR question_text ILIKE $1)`;
  const total = (await db.one(`SELECT count(*) AS n FROM v_answers WHERE ${where}`, [kw])).n;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const p = Math.min(Math.max(1, Number(page) || 1), pages);
  const rows = await db.many(
    `SELECT * FROM v_answers WHERE ${where} ORDER BY member_id DESC, seq ASC LIMIT ${Number(pageSize)} OFFSET ${(p - 1) * pageSize}`,
    [kw]
  );
  return { rows: await localizeRows(rows, lang), total, page: p, pages, pageSize };
}

async function adminEvery(lang) {
  return localizeRows(await db.many(`SELECT * FROM v_answers ORDER BY member_id DESC, seq`), lang);
}

async function adminAll(lang) {
  return localizeRows(await db.many(`SELECT * FROM v_answers WHERE role='konseli' ORDER BY member_id, seq`), lang);
}

async function adminGet(id, lang) {
  const row = await db.one(`SELECT * FROM v_answers WHERE id = $1`, [id]);
  if (!row) throw new AppError('Data konseling tidak ditemukan', 404);
  return (await localizeRows([row], lang))[0];
}

async function adminUpdate(id, input) {
  const a = cleanAnswer(input.answer_side_a);
  const bRaw = str(input.answer_side_b, 500);
  const b = bRaw ? titleCase(bRaw) : null;
  const cur = await adminGet(id);
  let matched = null;
  if (b) {
    matched = Boolean(await db.one(
      `SELECT 1 FROM alternative_answers WHERE question_id=$1 AND (lower(btrim(answer_text))=lower(btrim($2)) OR lower(btrim(answer_text_en))=lower(btrim($2)))`,
      [cur.question_id, b]
    ));
  }
  return db.one(
    `UPDATE answers SET answer_side_a=$1, answer_side_b=$2, side_b_matched=$3,
       date_side_b = CASE WHEN $2::text IS NULL THEN NULL ELSE COALESCE(date_side_b, now()) END
     WHERE id=$4 RETURNING *`,
    [a, b, matched, id]
  );
}

async function adminDelete(id) {
  const r = await db.query(`DELETE FROM answers WHERE id=$1`, [id]);
  if (!r.rowCount) throw new AppError('Data konseling tidak ditemukan', 404);
}

module.exports = {
  localize, localizeRows, questions, question, questionBySeq, media, answersOf, progress, sideATitle,
  saveSideA, answerSideB, sideBFeedback, resetSideB, resetAll,
  adminList, adminAll, adminEvery, adminGet, adminUpdate, adminDelete,
};
