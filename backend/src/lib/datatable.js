'use strict';
/**
 * Mesin tabel data (di memori) untuk panel admin: pencarian, filter, urut, halaman, dan unduhan.
 * Dipakai bersama oleh semua tabel agar perilakunya seragam. Cocok untuk ribuan baris.
 */
const PAGE_SIZES = [10, 25, 50, 100];
const TZ_OFFSET = process.env.TZ_OFFSET || '+07:00';

function build(def, rows, query = {}, ctx = {}) {
  const cols = def.columns;
  const val = (c, r) => (c.get ? c.get(r) : r[c.key]);
  const text = (c, r) => {
    if (c.text) return String(c.text(r, ctx) ?? '');
    const v = val(c, r);
    return v == null ? '' : String(v);
  };
  const str = (k) => String(query[k] ?? '').trim();

  // ---- filter pilihan ----
  const filters = cols.filter((c) => c.filter).map((c) => {
    const value = str('f_' + c.key);
    const explicit = Array.isArray(c.filter.options);
    let options = c.filter.options;
    if (!explicit) {
      const seen = new Set();
      rows.forEach((r) => { const x = text(c, r); if (x) seen.add(x); });
      options = [...seen].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).slice(0, 80).map((v) => ({ value: v, label: v }));
    }
    return { key: c.key, label: c.filter.label || c.label, value, options, explicit, col: c };
  });
  const dateCol = def.dateKey ? cols.find((c) => c.key === def.dateKey) : null;
  const dFrom = str('d_from'), dTo = str('d_to');
  const q = str('q').toLowerCase();

  let out = rows.filter((r) => {
    for (const f of filters) {
      if (!f.value) continue;
      const ok = f.explicit ? String(val(f.col, r) ?? '') === f.value : text(f.col, r) === f.value;
      if (!ok) return false;
    }
    if (dateCol && (dFrom || dTo)) {
      const v = val(dateCol, r);
      const tm = v ? new Date(v).getTime() : NaN;
      if (Number.isNaN(tm)) return false;
      if (dFrom && tm < new Date(`${dFrom}T00:00:00${TZ_OFFSET}`).getTime()) return false;
      if (dTo && tm >= new Date(`${dTo}T00:00:00${TZ_OFFSET}`).getTime() + 86400000) return false;
    }
    if (q) {
      let hit = false;
      for (const c of cols) { if (c.searchable !== false && text(c, r).toLowerCase().includes(q)) { hit = true; break; } }
      if (!hit) return false;
    }
    return true;
  });

  // ---- urut ----
  const sortCol = cols.find((c) => c.key === str('sort') && c.sortable !== false) || cols.find((c) => c.key === def.defaultSort) || cols[0];
  const dir = ['asc', 'desc'].includes(str('dir')) && cols.some((c) => c.key === str('sort') && c.sortable !== false) ? str('dir') : (def.defaultDir || 'asc');
  const mul = dir === 'desc' ? -1 : 1;
  const keyOf = (r) => {
    const v = val(sortCol, r);
    if (sortCol.type === 'date') return v ? new Date(v).getTime() : -Infinity;
    if (sortCol.type === 'number') return Number(v) || 0;
    return text(sortCol, r);
  };
  out = out.map((r, i) => ({ r, i, k: keyOf(r) })).sort((a, b) => {
    let d;
    if (typeof a.k === 'number' && typeof b.k === 'number') d = a.k - b.k;
    else d = String(a.k).localeCompare(String(b.k), undefined, { numeric: true, sensitivity: 'base' });
    return d * mul || a.i - b.i;
  }).map((x) => x.r);

  // ---- halaman ----
  const reqPs = Number(str('ps'));
  const pageSize = PAGE_SIZES.includes(reqPs) ? reqPs : (def.pageSize || 10);
  const total = out.length;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, Number(str('page')) || 1), pages);
  const pageRows = out.slice((page - 1) * pageSize, page * pageSize);

  const base = ctx.base || '';
  const url = (over = {}) => {
    const p = new URLSearchParams();
    Object.entries(query).forEach(([k, v]) => { if (k !== 'format' && v !== '' && v != null && !Array.isArray(v)) p.set(k, v); });
    Object.entries(over).forEach(([k, v]) => { if (v == null || v === '') p.delete(k); else p.set(k, v); });
    const s = p.toString();
    return base + (s ? '?' + s : '');
  };

  const resetUrl = (() => {
    const p = new URLSearchParams();
    Object.entries(query).forEach(([k, v]) => { if (['q', 'page', 'd_from', 'd_to', 'format'].includes(k) || k.startsWith('f_') || v === '' || v == null || Array.isArray(v)) return; p.set(k, v); });
    const x = p.toString();
    return base + (x ? '?' + x : '');
  })();

  return {
    def, key: def.key, resetUrl, title: def.title, columns: cols, base, query,
    q: str('q'), sort: sortCol.key, dir, page, pages, pageSize, pageSizes: PAGE_SIZES, total, allCount: rows.length,
    rows: pageRows, all: out, filters, dateCol, dFrom, dTo,
    active: Boolean(q || dFrom || dTo || filters.some((f) => f.value)),
    compact: Boolean(def.compact), url,
    text: (c, r) => text(c, r), value: (c, r) => val(c, r),
    cell: (key, r) => { const c = cols.find((x) => x.key === key); return c ? text(c, r) : ''; },
  };
}

/** Bangun tabel; bila ?format=xlsx|pdf kirim berkas, bila tidak render tampilan. */
async function respond(req, res, defFn, rows, view, locals = {}) {
  const ctx = { t: req.t, lang: req.lang, base: req.baseUrl + req.path, user: req.user };
  const def = defFn(ctx);
  const dt = build(def, rows, req.query, ctx);
  const f = req.query.format;
  if (f === 'xlsx' || f === 'pdf') {
    const out = await require('./export').exportTable(dt, f, ctx);
    res.set('Cache-Control', 'no-store');
    res.set('Content-Disposition', `attachment; filename="${out.filename}"`);
    return res.type(out.type).send(out.buffer);
  }
  return res.render(view, { ...locals, dt });
}

module.exports = { build, respond, PAGE_SIZES };
