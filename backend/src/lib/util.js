'use strict';

class AppError extends Error {
  constructor(message, status = 400, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
}

/** Setara ucwords() PHP: huruf pertama tiap kata kapital. */
function titleCase(s) {
  return String(s ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/(^|[\s\-(])([a-zà-ÿ])/g, (m, p, c) => p + c.toUpperCase());
}

/** Isi placeholder {jawaban} {nama} pada template HTML admin; nilai di-escape. */
function fillTemplate(tpl, vars) {
  return String(tpl || '').replace(/\{(\w+)\}/g, (m, k) => (k in vars ? escapeHtml(vars[k]) : m));
}

/** Ubah HTML sederhana menjadi teks polos (untuk aplikasi mobile). */
function htmlToText(html) {
  return String(html || '')
    .replace(/<\/p>\s*<p>/gi, '\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function fullName(u) {
  return [u.firstname, u.lastname].filter(Boolean).join(' ').trim();
}

function str(v, max = 500) {
  if (v === undefined || v === null) return '';
  return String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
}

function fmtDate(d, lang) {
  if (!d) return '-';
  const dt = new Date(d);
  return dt.toLocaleString(lang === 'en' ? 'en-GB' : 'id-ID', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    timeZone: process.env.TZ_DISPLAY || 'Asia/Jakarta',
  });
}

module.exports = { AppError, escapeHtml, titleCase, fillTemplate, htmlToText, fullName, str, fmtDate };
