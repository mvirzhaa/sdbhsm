'use strict';
const db = require('../db');
const { AppError, str } = require('../lib/util');

// ======================= Testimoni =======================
const testimonials = {
  async get(memberId) {
    return db.one(`SELECT * FROM testimonials WHERE member_id = $1`, [memberId]);
  },
  async save(memberId, text) {
    const t = str(text, 2000);
    if (!t) throw new AppError('Testimoni tidak boleh kosong', 422, { testimoni: 'Testimoni tidak boleh kosong' });
    return db.one(
      `INSERT INTO testimonials (member_id, testimoni) VALUES ($1,$2)
       ON CONFLICT (member_id) DO UPDATE SET testimoni = EXCLUDED.testimoni
       RETURNING *`,
      [memberId, t]
    );
  },
  async list({ q = '', page = 1, pageSize = 10 } = {}) {
    const kw = `%${str(q, 100)}%`;
    const where = `(firstname ILIKE $1 OR lastname ILIKE $1 OR testimoni ILIKE $1)`;
    const total = (await db.one(`SELECT count(*) AS n FROM v_testimonials WHERE ${where}`, [kw])).n;
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const p = Math.min(Math.max(1, Number(page) || 1), pages);
    const rows = await db.many(
      `SELECT * FROM v_testimonials WHERE ${where} ORDER BY updated_at DESC LIMIT ${Number(pageSize)} OFFSET ${(p - 1) * pageSize}`,
      [kw]
    );
    return { rows, total, page: p, pages, pageSize };
  },
  async all() {
    return db.many(`SELECT * FROM v_testimonials ORDER BY updated_at DESC`);
  },
  async getWithUser(memberId) {
    const row = await db.one(`SELECT * FROM v_testimonials WHERE member_id = $1`, [memberId]);
    if (!row) throw new AppError('Testimoni tidak ditemukan', 404);
    return row;
  },
  async remove(memberId) {
    const r = await db.query(`DELETE FROM testimonials WHERE member_id = $1`, [memberId]);
    if (!r.rowCount) throw new AppError('Testimoni tidak ditemukan', 404);
  },
};

// ======================= Jawaban alternatif =======================
const alternatives = {
  async list({ q = '', page = 1, pageSize = 10, questionId, lang } = {}) {
    const kw = `%${str(q, 100)}%`;
    const params = [kw];
    let where = `(question_id ILIKE $1 OR question_text ILIKE $1 OR answer_text ILIKE $1 OR answer_text_en ILIKE $1)`;
    if (questionId) { params.push(questionId); where += ` AND question_id = $2`; }
    const total = (await db.one(`SELECT count(*) AS n FROM v_alternative_answers WHERE ${where}`, params)).n;
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const p = Math.min(Math.max(1, Number(page) || 1), pages);
    const rows = await db.many(
      `SELECT * FROM v_alternative_answers WHERE ${where} ORDER BY seq, answer_text LIMIT ${Number(pageSize)} OFFSET ${(p - 1) * pageSize}`,
      params
    );
    return { rows: await require('./counseling').localizeRows(rows, lang), total, page: p, pages, pageSize };
  },
  async all(lang) {
    return require('./counseling').localizeRows(await db.many(`SELECT * FROM v_alternative_answers ORDER BY seq, answer_text`), lang);
  },
  async get(id) {
    const row = await db.one(`SELECT * FROM v_alternative_answers WHERE id = $1`, [id]);
    if (!row) throw new AppError('Jawaban alternatif tidak ditemukan', 404);
    return row;
  },
  _validate(input) {
    const question_id = str(input.question_id, 5);
    const answer_text = str(input.answer_text, 200);
    const answer_text_en = str(input.answer_text_en, 200) || null;
    const errors = {};
    if (!/^qu[1-6]$/.test(question_id)) errors.question_id = 'Pilih pertanyaan';
    if (!answer_text) errors.answer_text = 'Jawaban alternatif wajib diisi';
    if (Object.keys(errors).length) throw new AppError('Data belum valid', 422, errors);
    return { question_id, answer_text, answer_text_en };
  },
  async create(input) {
    const d = this._validate(input);
    try {
      return await db.one(`INSERT INTO alternative_answers (question_id, answer_text, answer_text_en) VALUES ($1,$2,$3) RETURNING *`, [d.question_id, d.answer_text, d.answer_text_en]);
    } catch (e) {
      if (e.code === '23505') throw new AppError('Jawaban alternatif tersebut sudah ada', 409, { answer_text: 'Sudah ada', answer_text_en: 'Sudah ada' });
      throw e;
    }
  },
  async update(id, input) {
    const d = this._validate(input);
    try {
      const row = await db.one(`UPDATE alternative_answers SET question_id=$1, answer_text=$2, answer_text_en=$3 WHERE id=$4 RETURNING *`, [d.question_id, d.answer_text, d.answer_text_en, id]);
      if (!row) throw new AppError('Jawaban alternatif tidak ditemukan', 404);
      return row;
    } catch (e) {
      if (e.code === '23505') throw new AppError('Jawaban alternatif tersebut sudah ada', 409, { answer_text: 'Sudah ada', answer_text_en: 'Sudah ada' });
      throw e;
    }
  },
  async remove(id) {
    const r = await db.query(`DELETE FROM alternative_answers WHERE id=$1`, [id]);
    if (!r.rowCount) throw new AppError('Jawaban alternatif tidak ditemukan', 404);
  },
};

// ======================= Pertanyaan (umpan balik) =======================
const questionsAdmin = {
  async update(qid, input) {
    const question_text = str(input.question_text, 200);
    const question_text_en = str(input.question_text_en, 200) || null;
    const feedback_match_en = str(input.feedback_match_en, 5000) || null;
    const feedback_reflect_en = str(input.feedback_reflect_en, 5000) || null;
    const feedback_match = str(input.feedback_match, 5000);
    const feedback_reflect = str(input.feedback_reflect, 5000);
    const mt = ['image', 'youtube', 'video', 'audio'].includes(input.reflect_media_type) ? input.reflect_media_type : null;
    const mu = mt ? str(input.reflect_media_url, 255) || null : null;
    const errors = {};
    if (!question_text) errors.question_text = 'Teks pertanyaan wajib diisi';
    if (!feedback_match) errors.feedback_match = 'Wajib diisi';
    if (!feedback_reflect) errors.feedback_reflect = 'Wajib diisi';
    if (Object.keys(errors).length) throw new AppError('Data belum valid', 422, errors);
    const row = await db.one(
      `UPDATE questions SET question_text=$1, feedback_match=$2, feedback_reflect=$3, reflect_media_type=$4, reflect_media_url=$5,
         question_text_en=$7, feedback_match_en=$8, feedback_reflect_en=$9
       WHERE question_id=$6 RETURNING *`,
      [question_text, feedback_match, feedback_reflect, mt, mu, qid, question_text_en, feedback_match_en, feedback_reflect_en]
    );
    if (!row) throw new AppError('Pertanyaan tidak ditemukan', 404);
    return row;
  },
};

// ======================= Statistik dashboard admin =======================
async function stats(lang) {
  const s = await db.one(`
    SELECT
      (SELECT count(*) FROM users WHERE role='konseli')                         AS konseli,
      (SELECT count(*) FROM users WHERE role='admin')                           AS admin,
      (SELECT count(DISTINCT member_id) FROM v_answers WHERE role='konseli')    AS peserta,
      (SELECT count(*) FROM v_counseling_progress WHERE side_a_done=6)          AS selesai_a,
      (SELECT count(*) FROM v_counseling_progress WHERE side_b_done=6)          AS selesai_b,
      (SELECT count(*) FROM testimonials)                                       AS testimoni,
      (SELECT count(*) FROM alternative_answers)                                AS alternatif`);
  const perQuestion = await db.many(`
    SELECT q.seq, q.letter, CASE WHEN $1 = 'en' THEN COALESCE(q.question_text_en, q.question_text) ELSE q.question_text END AS question_text,
           count(a.id) AS side_a, count(a.answer_side_b) AS side_b,
           count(*) FILTER (WHERE a.side_b_matched) AS sadar
    FROM questions q LEFT JOIN answers a ON a.question_id = q.question_id
    GROUP BY q.question_id ORDER BY q.seq`, [lang || 'id']);
  const perMonth = await db.many(`
    SELECT to_char(date_trunc('month', started_at), 'YYYY-MM') AS bulan, count(*) AS peserta
    FROM v_counseling_progress WHERE started_at IS NOT NULL
    GROUP BY 1 ORDER BY 1 DESC LIMIT 12`);
  const recent = await db.many(`
    SELECT member_id, firstname, lastname, side_a_done, side_b_done, last_activity
    FROM v_counseling_progress WHERE last_activity IS NOT NULL ORDER BY last_activity DESC LIMIT 5`);
  return { ...s, perQuestion, perMonth: perMonth.reverse(), recent };
}

async function logActivity(memberId, action, entity, entityId, detail) {
  try {
    await db.query(
      `INSERT INTO activity_log (member_id, action, entity, entity_id, detail) VALUES ($1,$2,$3,$4,$5)`,
      [memberId || null, action, entity, entityId == null ? null : String(entityId), detail || null]
    );
  } catch (e) {
    console.error('[log] gagal mencatat aktivitas:', e.message);
  }
}

module.exports = { testimonials, alternatives, questionsAdmin, stats, logActivity };
