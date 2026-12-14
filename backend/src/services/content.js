'use strict';
/**
 * Konten halaman yang dikelola admin: evaluasi Side A, perbandingan, muhasabah, tentang.
 * Teks memakai penanda sederhana (bukan HTML): **tebal**, *miring*, {a1}..{a6} = jawaban Side A no. 1..6.
 */
const fs = require('fs');
const path = require('path');
const db = require('../db');
const { AppError, escapeHtml } = require('../lib/util');

const SECTIONS = {
  evaluasi: { label: 'Evaluasi Side A', types: ['heading', 'text', 'image', 'youtube'] },
  banding: { label: 'Catatan Perbandingan', types: ['text'] },
  muhasabah: { label: 'Muhasabah', types: ['text'] },
  tentang: { label: 'Tentang Permainan', types: ['text'] },
};
const TYPE_LABEL = { heading: 'Judul (S-D-B-H-S-M)', text: 'Paragraf', image: 'Gambar', youtube: 'Video YouTube' };
const LETTER_COLORS = { 1: '#ED7D31', 2: '#8C8C8C', 3: '#E0A800', 4: '#5B9BD5', 5: '#70AD47', 6: '#D9622B' };
const SAMPLE_ANSWERS = { 1: 'Fulan', 2: 'Bogor', 3: 'Jalanan', 4: 'Sukses', 5: 'Belajar', 6: 'Ilmu' };

/** Penanda → HTML aman. Jawaban peserta di-escape terpisah dan selalu tebal. */
function markup(src, answers = {}) {
  const toks = [];
  let s = String(src || '').replace(/\{a([1-6])\}/g, (m, n) => { toks.push(answers[n]); return `\u0000${toks.length - 1}\u0000`; });
  s = escapeHtml(s)
    .replace(/\*\*(.+?)\*\*/gs, '<b>$1</b>')
    .replace(/(^|[^*])\*(?!\s)([^*]+?)\*(?!\*)/g, '$1<i>$2</i>')
    .replace(/\r?\n/g, '<br>');
  return s.replace(/\u0000(\d+)\u0000/g, (m, i) => `<b>${escapeHtml(toks[i] ?? '')}</b>`);
}

function parseYoutube(v) {
  const s = String(v || '').trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  const m = s.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/);
  return m ? m[1] : null;
}

function validImageUrl(u) {
  const s = String(u || '').trim();
  if (s.startsWith('/uploads/') && !s.includes('..') && /^[\w\-./]+$/.test(s)) return s;
  if (/^https:\/\/[^\s"'<>]+$/.test(s)) return s;
  return null;
}

async function list(section) {
  return db.many('SELECT * FROM content_blocks WHERE section = $1 ORDER BY position, id', [section]);
}
async function get(id) { return db.one('SELECT * FROM content_blocks WHERE id = $1', [id]); }

function clean(section, type, input) {
  const sec = SECTIONS[section];
  const err = {};
  if (!sec) throw new AppError('Bagian tidak dikenal', 404);
  if (!sec.types.includes(type)) throw new AppError('Jenis blok tidak tersedia untuk bagian ini', 422);
  const o = { type, body_id: null, body_en: null, url: null, caption_id: null, caption_en: null, seq: null, letter: null };
  const s = (k) => String(input[k] ?? '').trim();
  if (type === 'heading' || type === 'text') {
    o.body_id = s('body_id'); o.body_en = s('body_en') || null;
    if (!o.body_id) err.body_id = 'Teks Indonesia wajib diisi';
    if (o.body_id.length > 4000) err.body_id = 'Maksimal 4000 karakter';
  }
  if (type === 'heading') {
    o.seq = Number(input.seq); o.letter = s('letter').toUpperCase().slice(0, 1);
    if (!(o.seq >= 1 && o.seq <= 6)) err.seq = 'Pilih nomor pertanyaan 1–6';
    if (!o.letter) err.letter = 'Huruf wajib diisi';
  }
  if (type === 'image') {
    o.url = validImageUrl(input.url);
    if (!o.url) err.url = 'Isi alamat gambar yang diawali /uploads/ atau https://';
  }
  if (type === 'youtube') {
    o.url = parseYoutube(input.url);
    if (!o.url) err.url = 'Tautan atau ID video YouTube tidak dikenali';
  }
  if (type === 'image' || type === 'youtube') {
    o.caption_id = s('caption_id').slice(0, 255) || null; o.caption_en = s('caption_en').slice(0, 255) || null;
  }
  if (Object.keys(err).length) throw new AppError('Periksa kembali isian Anda', 422, err);
  return o;
}

async function create(section, type, input) {
  const o = clean(section, type, input);
  const pos = await db.one('SELECT COALESCE(MAX(position), 0) + 1 AS p FROM content_blocks WHERE section = $1', [section]);
  return db.one(
    `INSERT INTO content_blocks (section, position, type, seq, letter, body_id, body_en, url, caption_id, caption_en, active)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10, $11) RETURNING *`,
    [section, pos.p, o.type, o.seq, o.letter, o.body_id, o.body_en, o.url, o.caption_id, o.caption_en, input.active !== 'off']
  );
}

async function update(id, input) {
  const cur = await get(id);
  if (!cur) throw new AppError('Blok tidak ditemukan', 404);
  const o = clean(cur.section, cur.type, input);
  return db.one(
    `UPDATE content_blocks SET seq=$2, letter=$3, body_id=$4, body_en=$5, url=$6, caption_id=$7, caption_en=$8, active=$9, updated_at=now()
     WHERE id=$1 RETURNING *`,
    [id, o.seq, o.letter, o.body_id, o.body_en, o.url, o.caption_id, o.caption_en, input.active === 'on']
  );
}

async function remove(id) {
  const cur = await get(id);
  if (!cur) throw new AppError('Blok tidak ditemukan', 404);
  await db.query('DELETE FROM content_blocks WHERE id = $1', [id]);
  return cur;
}

async function setActive(id, active) {
  const r = await db.one('UPDATE content_blocks SET active=$2, updated_at=now() WHERE id=$1 RETURNING *', [id, active]);
  if (!r) throw new AppError('Blok tidak ditemukan', 404);
  return r;
}

/** Tukar urutan dengan blok sebelum/sesudahnya dalam bagian yang sama. */
async function move(id, dir) {
  return db.tx(async (c) => {
    const { rows } = await c.query('SELECT * FROM content_blocks WHERE id = $1 FOR UPDATE', [id]);
    const cur = rows[0];
    if (!cur) throw new AppError('Blok tidak ditemukan', 404);
    const { rows: all } = await c.query('SELECT id FROM content_blocks WHERE section = $1 ORDER BY position, id', [cur.section]);
    const ids = all.map((r) => r.id);
    const i = ids.indexOf(cur.id), j = dir === 'naik' ? i - 1 : i + 1;
    if (j < 0 || j >= ids.length) return cur;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    for (let k = 0; k < ids.length; k++) await c.query('UPDATE content_blocks SET position = $2 WHERE id = $1', [ids[k], k + 1]);
    return cur;
  });
}

const pickLang = (lang, id, en) => (lang === 'en' && en && String(en).trim() ? en : id);

/** Blok aktif siap tampil. `answers` = {1..6: jawaban Side A}. */
async function render(section, lang, answers = {}) {
  const rows = await db.many('SELECT * FROM content_blocks WHERE section = $1 AND active ORDER BY position, id', [section]);
  return rows.map((r) => {
    if (r.type === 'heading') return { type: 'heading', seq: r.seq, letter: r.letter, text: pickLang(lang, r.body_id, r.body_en) };
    if (r.type === 'text') return { type: 'text', html: markup(pickLang(lang, r.body_id, r.body_en), answers) };
    const caption = pickLang(lang, r.caption_id, r.caption_en) || '';
    return r.type === 'image' ? { type: 'image', url: r.url, caption } : { type: 'youtube', id: r.url, caption };
  });
}
const sideAEvaluation = (a, lang) => render('evaluasi', lang, a);
const paragraphs = async (section, lang) => (await render(section, lang)).map((b) => b.html);
const compareNote = (lang) => paragraphs('banding', lang);
const muhasabah = (lang) => paragraphs('muhasabah', lang);
const about = (lang) => paragraphs('tentang', lang);

async function getSetting(key, lang) {
  const r = await db.one('SELECT value_id, value_en FROM content_settings WHERE key = $1', [key]);
  return r ? pickLang(lang, r.value_id, r.value_en) : '';
}
async function getSettingRaw(key) {
  return (await db.one('SELECT value_id, value_en FROM content_settings WHERE key = $1', [key])) || { value_id: '', value_en: '' };
}
async function setSetting(key, valueId, valueEn) {
  await db.query(
    `INSERT INTO content_settings (key, value_id, value_en) VALUES ($1,$2,$3)
     ON CONFLICT (key) DO UPDATE SET value_id = EXCLUDED.value_id, value_en = EXCLUDED.value_en`,
    [key, String(valueId || '').trim().slice(0, 200), String(valueEn || '').trim().slice(0, 200) || null]
  );
}

/** Isi konten awal bila tabel masih kosong (aman dijalankan berulang). */
async function seedIfEmpty() {
  const n = await db.one('SELECT COUNT(*)::int AS n FROM content_blocks');
  if (n.n === 0) {
    const seed = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'database', 'content-seed.json'), 'utf8'));
    for (const section of Object.keys(SECTIONS)) {
      let pos = 1;
      for (const b of seed[section] || []) {
        await db.query(
          `INSERT INTO content_blocks (section, position, type, seq, letter, body_id, body_en, url, caption_id, caption_en)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
          [section, pos++, b.type, b.seq ?? null, b.letter ?? null, b.body_id ?? null, b.body_en ?? null, b.url ?? null, b.caption_id ?? null, b.caption_en ?? null]
        );
      }
    }
  }
  const seed = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'database', 'content-seed.json'), 'utf8'));
  for (const [k, v] of Object.entries(seed.settings || {})) {
    await db.query('INSERT INTO content_settings (key, value_id, value_en) VALUES ($1,$2,$3) ON CONFLICT (key) DO NOTHING', [k, v.id, v.en]);
  }
  return n.n === 0;
}

module.exports = {
  SECTIONS, TYPE_LABEL, LETTER_COLORS, SAMPLE_ANSWERS,
  markup, parseYoutube, validImageUrl,
  list, get, create, update, remove, setActive, move,
  render, sideAEvaluation, compareNote, muhasabah, about,
  getSetting, getSettingRaw, setSetting, seedIfEmpty,
};
