'use strict';
/** Definisi kolom tabel data panel admin (dipakai mesin lib/datatable.js dan ekspor Excel/PDF). */
const { fmtDate } = require('./util');
const { TYPE_LABEL } = require('../services/content');

const name = (r) => `${r.firstname || ''} ${r.lastname || ''}`.trim();
const dateCol = (key, label, extra = {}) => ({ key, label, type: 'date', text: (r, c) => (r[key] ? fmtDate(r[key], c.lang) : '-'), ...extra });
const yes = (c, v, a, b) => c.t(v ? a : b);

const konseli = (c) => ({
  key: 'konseli', title: 'Daftar Konseli & Admin', defaultSort: 'created_at', defaultDir: 'desc', dateKey: 'created_at',
  columns: [
    { key: 'nama', label: 'Nama', get: name, w: 1.6 },
    { key: 'username', label: 'Username' },
    { key: 'email', label: 'Email', w: 1.8 },
    { key: 'contact', label: 'Kontak', text: (r) => r.contact || '-' },
    { key: 'role', label: 'Peran', text: (r) => c.t(r.role === 'admin' ? 'Admin' : 'Konseli'), filter: { options: [{ value: 'konseli', label: 'Konseli' }, { value: 'admin', label: 'Admin' }] }, w: 0.8 },
    { key: 'is_active', label: 'Status', get: (r) => (r.is_active ? 'aktif' : 'nonaktif'), text: (r) => c.t(r.is_active ? 'Aktif' : 'Nonaktif'), filter: { options: [{ value: 'aktif', label: 'Aktif' }, { value: 'nonaktif', label: 'Nonaktif' }] }, w: 0.8, hidden: true },
    { key: 'gender', label: 'Jenis kelamin', text: (r) => (r.gender === 'L' ? c.t('Laki-laki') : r.gender === 'P' ? c.t('Perempuan') : '-'), filter: { options: [{ value: 'L', label: 'Laki-laki' }, { value: 'P', label: 'Perempuan' }] }, hidden: true, w: 0.9 },
    { key: 'address', label: 'Alamat', text: (r) => r.address || '-', hidden: true, w: 2 },
    dateCol('created_at', 'Terdaftar', { hidden: true }),
  ],
});

const konseling = (c) => ({
  key: 'konseling', title: 'Data Konseling', defaultSort: 'date_side_a', defaultDir: 'desc', dateKey: 'date_side_a',
  columns: [
    { key: 'nama', label: 'Nama', get: name, w: 1.5 },
    { key: 'email', label: 'Email', hidden: true, w: 1.6 },
    { key: 'pertanyaan', label: 'Pertanyaan', get: (r) => r.seq, text: (r) => `${r.letter} - ${r.question_text}`, filter: { options: [1, 2, 3, 4, 5, 6].map((n) => ({ value: String(n), label: ['S', 'D', 'B', 'H', 'S', 'M'][n - 1] + ' (' + n + ')' })) }, w: 1.3 },
    { key: 'answer_side_a', label: 'Jawaban Side A', w: 1.5 },
    dateCol('date_side_a', 'Tanggal A'),
    { key: 'answer_side_b', label: 'Jawaban Side B', text: (r) => r.answer_side_b || '-', w: 1.5 },
    dateCol('date_side_b', 'Tanggal B'),
    { key: 'status', label: 'Status Side B', get: (r) => (r.side_b_matched ? 'sadar' : r.answer_side_b ? 'renung' : 'belum'), text: (r) => c.t(r.side_b_matched ? 'Sadar' : r.answer_side_b ? 'Mari renungkan' : 'Belum dijawab'), filter: { options: [{ value: 'sadar', label: 'Sadar' }, { value: 'renung', label: 'Mari renungkan' }, { value: 'belum', label: 'Belum dijawab' }] }, w: 0.9, hidden: true },
  ],
});

const testimoni = () => ({
  key: 'testimoni', title: 'Testimoni', defaultSort: 'updated_at', defaultDir: 'desc', dateKey: 'updated_at',
  columns: [
    { key: 'nama', label: 'Nama', get: name, w: 1.2 },
    { key: 'email', label: 'Email', hidden: true, w: 1.4 },
    { key: 'testimoni', label: 'Testimoni', w: 4 },
    dateCol('updated_at', 'Tanggal'),
  ],
});

const alternatif = () => ({
  key: 'alternatif', title: 'Jawaban Alternatif', defaultSort: 'seq',
  columns: [
    { key: 'seq', label: 'Kode', type: 'number', text: (r) => r.question_id, filter: { options: [1, 2, 3, 4, 5, 6].map((n) => ({ value: String(n), label: 'qu' + n + ' - ' + ['S', 'D', 'B', 'H', 'S', 'M'][n - 1] })) }, w: 0.7 },
    { key: 'question_text', label: 'Pertanyaan SDBHSM', w: 1.5 },
    { key: 'answer_text', label: 'Jawaban (Indonesia)', w: 1.5 },
    { key: 'answer_text_en', label: 'Jawaban (Inggris)', text: (r) => r.answer_text_en || '-', filter: { label: 'Versi Inggris', options: [{ value: 'terisi', label: 'Terisi' }, { value: 'kosong', label: 'Kosong' }] }, w: 1.5, get: (r) => (r.answer_text_en ? 'terisi' : 'kosong') },
  ],
});

const konten = (c) => ({
  key: 'konten', title: 'Konten Halaman', defaultSort: 'no', pageSize: 25,
  columns: [
    { key: 'no', label: '#', type: 'number', w: 0.4 },
    { key: 'jenis', label: 'Jenis', get: (r) => r.type, text: (r) => c.t(TYPE_LABEL[r.type] || r.type), filter: { options: Object.keys(TYPE_LABEL).map((k) => ({ value: k, label: TYPE_LABEL[k] })) }, w: 1 },
    { key: 'isi_id', label: 'Isi (Indonesia)', text: (r) => String((r.type === 'image' || r.type === 'youtube' ? (r.caption_id || r.url) : r.body_id) || '').replace(/\*+/g, ''), w: 4 },
    { key: 'isi_en', label: 'Isi (Inggris)', text: (r) => String((r.type === 'image' || r.type === 'youtube' ? r.caption_en : r.body_en) || '').replace(/\*+/g, ''), w: 4, hidden: true },
    { key: 'en_status', label: 'Inggris', filter: { label: 'Versi Inggris', options: [{ value: 'terisi', label: 'Terisi' }, { value: 'kosong', label: 'Kosong' }] }, get: (r) => ((r.type === 'image' || r.type === 'youtube' ? r.caption_en : r.body_en) ? 'terisi' : 'kosong'), text: (r) => c.t((r.type === 'image' || r.type === 'youtube' ? r.caption_en : r.body_en) ? 'Terisi' : 'Kosong'), w: 0.8 },
    { key: 'active', label: 'Tampil', get: (r) => (r.active ? 'aktif' : 'nonaktif'), text: (r) => c.t(r.active ? 'Aktif' : 'Nonaktif'), filter: { options: [{ value: 'aktif', label: 'Aktif' }, { value: 'nonaktif', label: 'Nonaktif' }] }, w: 0.8 },
    { key: 'url', label: 'Tautan / ID', text: (r) => r.url || '', hidden: true, w: 1.5 },
  ],
});

const wilayah = (c) => ({
  key: 'sebaran-wilayah', title: 'Sebaran per Wilayah', defaultSort: 'total', defaultDir: 'desc', compact: true, pageSize: 10,
  columns: [
    { key: 'region', label: 'Provinsi', text: (r) => (r.region === '(belum diketahui)' ? c.t('(belum diketahui)') : r.region), filter: {} },
    { key: 'city', label: 'Kota/Kabupaten', text: (r) => (r.city === '(belum diketahui)' ? c.t('(belum diketahui)') : r.city) },
    { key: 'total', label: 'Jumlah', type: 'number', thClass: 'text-end', w: 0.6 },
  ],
});

// ---------- Rincian card (klik card → daftar rinci) ----------
const person = (extra = {}) => ({ key: 'nama', label: 'Nama', get: name, href: (r) => `/admin/konseli/${r.member_id}`, w: 1.5, ...extra });
const RINCIAN = {
  konseli: { title: 'Konseli Terdaftar', cols: (c) => [person(), { key: 'username', label: 'Username' }, { key: 'email', label: 'Email', w: 1.8 }, { key: 'contact', label: 'Kontak', text: (r) => r.contact || '-' }, { key: 'gender', label: 'Jenis kelamin', text: (r) => (r.gender === 'L' ? c.t('Laki-laki') : r.gender === 'P' ? c.t('Perempuan') : '-'), filter: {} }, dateCol('created_at', 'Terdaftar')], sort: 'created_at', dir: 'desc', date: 'created_at' },
  peserta: { title: 'Konseli yang Ikut Konseling', cols: () => [person(), { key: 'email', label: 'Email', w: 1.8 }, { key: 'side_a_done', label: 'Side A (dari 6)', type: 'number', w: 0.8 }, { key: 'side_b_done', label: 'Side B (dari 6)', type: 'number', w: 0.8 }, { key: 'side_b_matched', label: 'Jawaban sadar', type: 'number', w: 0.8 }, dateCol('started_at', 'Mulai'), dateCol('last_activity', 'Terakhir aktif')], sort: 'last_activity', dir: 'desc', date: 'started_at' },
  selesai: { title: 'Selesai Side A & B', cols: () => [person(), { key: 'email', label: 'Email', w: 1.8 }, { key: 'side_b_matched', label: 'Jawaban sadar', type: 'number', w: 0.8 }, dateCol('started_at', 'Mulai'), dateCol('last_activity', 'Selesai')], sort: 'last_activity', dir: 'desc', date: 'last_activity' },
  testimoni: { title: 'Testimoni', cols: () => [person(), { key: 'testimoni', label: 'Testimoni', w: 4 }, dateCol('updated_at', 'Tanggal')], sort: 'updated_at', dir: 'desc', date: 'updated_at' },
  peta: { title: 'Pengguna di Peta', cols: (c) => [person(), { key: 'city', label: 'Kota/Kabupaten', text: (r) => r.city || '-', filter: {} }, { key: 'region', label: 'Provinsi', text: (r) => r.region || '-', filter: {} }, { key: 'source', label: 'Sumber', text: (r) => (r.source === 'ios' ? 'iOS' : r.source.charAt(0).toUpperCase() + r.source.slice(1)), filter: {}, w: 0.8 }, { key: 'lat', label: 'Lintang', type: 'number', w: 0.8 }, { key: 'lng', label: 'Bujur', type: 'number', w: 0.8 }, dateCol('created_at', 'Lokasi terakhir')], sort: 'created_at', dir: 'desc', date: 'created_at' },
  izin: { title: 'Konseli Mengizinkan Lokasi', cols: () => consentCols(), sort: 'location_consent_at', dir: 'desc', date: 'location_consent_at' },
  tolak: { title: 'Konseli Menolak Lokasi', cols: () => consentCols(), sort: 'location_consent_at', dir: 'desc', date: 'location_consent_at' },
  belum: { title: 'Konseli Belum Memilih Izin Lokasi', cols: () => consentCols(), sort: 'created_at', dir: 'desc', date: 'created_at' },
};
function consentCols() {
  return [person(), { key: 'username', label: 'Username' }, { key: 'email', label: 'Email', w: 1.8 }, dateCol('location_consent_at', 'Waktu keputusan'), { key: 'city', label: 'Kota/Kabupaten', text: (r) => r.city || '-' }, { key: 'region', label: 'Provinsi', text: (r) => r.region || '-' }, dateCol('created_at', 'Terdaftar')];
}
const rincian = (key) => (c) => {
  const d = RINCIAN[key];
  return { key: `rincian-${key}`, title: d.title, defaultSort: d.sort, defaultDir: d.dir, dateKey: d.date, columns: d.cols(c) };
};

module.exports = { konseli, konseling, testimoni, alternatif, konten, wilayah, rincian, RINCIAN, name };
