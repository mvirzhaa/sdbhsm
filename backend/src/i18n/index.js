'use strict';
/**
 * Dwibahasa (Indonesia / Inggris).
 * Teks Indonesia dipakai sebagai kunci; berkas locales/en.json berisi terjemahannya.
 *   t('Masuk')                      -> 'Sign in' (bila bahasa = en)
 *   t('Halo {nama}', { nama: 'A' }) -> isian {nama} diganti
 * Pesan dinamis dari layanan (mis. "Selamat datang, Aisyah!") dicocokkan dengan pola di en.json → patterns.
 */
const fs = require('fs');
const path = require('path');

const LANGS = ['id', 'en'];
const DEFAULT = 'id';

const en = JSON.parse(fs.readFileSync(path.join(__dirname, 'locales', 'en.json'), 'utf8'));
const patterns = (en.__patterns || []).map(([re, rep]) => [new RegExp(re), rep]);

function fill(s, vars) {
  if (!vars) return s;
  return s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

function translate(lang, s, vars) {
  if (s === undefined || s === null) return '';
  let out = String(s);
  if (lang === 'en') {
    if (Object.prototype.hasOwnProperty.call(en, out)) out = en[out];
    else {
      for (const [re, rep] of patterns) {
        if (re.test(out)) { out = out.replace(re, rep); break; }
      }
    }
  }
  return fill(out, vars);
}

function makeT(lang) {
  const l = LANGS.includes(lang) ? lang : DEFAULT;
  const t = (s, vars) => translate(l, s, vars);
  t.lang = l;
  return t;
}

/** Tentukan bahasa: ?lang= → cookie → header X-Lang (mobile) → id */
function pickLang(req) {
  const q = String(req.query.lang || '').toLowerCase();
  if (LANGS.includes(q)) return { lang: q, fromQuery: true };
  const c = (req.headers.cookie || '').match(/(?:^|;\s*)lang=(id|en)\b/);
  if (c) return { lang: c[1] };
  // Aplikasi mobile mengirim header X-Lang; browser default ke bahasa Indonesia
  const h = String(req.get('x-lang') || '').toLowerCase();
  if (h.startsWith('en')) return { lang: 'en' };
  return { lang: DEFAULT };
}

function middleware(req, res, next) {
  const { lang, fromQuery } = pickLang(req);
  if (fromQuery) {
    res.cookie('lang', lang, { maxAge: 365 * 24 * 3600 * 1000, sameSite: 'lax', httpOnly: false });
  }
  req.lang = lang;
  req.t = makeT(lang);
  res.locals.lang = lang;
  res.locals.t = req.t;
  // URL halaman saat ini dengan ?lang= lain (untuk tombol ganti bahasa)
  res.locals.langUrl = (l) => {
    const u = new URL(req.originalUrl, 'http://x');
    u.searchParams.set('lang', l);
    return u.pathname + u.search;
  };
  next();
}

module.exports = { LANGS, DEFAULT, makeT, translate, middleware, pickLang };
