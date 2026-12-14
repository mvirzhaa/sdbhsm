'use strict';
/** Ekspor tabel data ke Excel (.xlsx) dan PDF. */
const path = require('path');
const fs = require('fs');
const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');
const { fmtDate } = require('./util');

const NAVY = '1E3A6B';
const FONT = path.join(__dirname, '..', '..', 'assets', 'fonts', 'DejaVuSans.ttf');
const FONT_B = path.join(__dirname, '..', '..', 'assets', 'fonts', 'DejaVuSans-Bold.ttf');

function meta(dt, ctx) {
  const t = ctx.t || ((x) => x);
  const parts = [];
  if (dt.q) parts.push(`${t('Pencarian')}: "${dt.q}"`);
  dt.filters.forEach((f) => {
    if (!f.value) return;
    const o = f.options.find((x) => String(x.value) === f.value);
    parts.push(`${t(f.label)}: ${o ? t(o.label) : f.value}`);
  });
  if (dt.dFrom || dt.dTo) parts.push(`${t('Tanggal')}: ${dt.dFrom || '…'} – ${dt.dTo || '…'}`);
  const gen = `${t('Dicetak')}: ${fmtDate(new Date(), ctx.lang)}${ctx.user ? ' · ' + [ctx.user.firstname, ctx.user.lastname].filter(Boolean).join(' ') : ''}`;
  return { title: t(dt.title), filters: parts.join(' · '), line: `${dt.total} ${t('baris')} · ${gen}` };
}

const exportCols = (dt) => dt.columns.filter((c) => c.export !== false);
const stamp = () => new Date().toISOString().slice(0, 10).replace(/-/g, '');

async function toXlsx(dt, ctx) {
  const t = ctx.t || ((x) => x);
  const m = meta(dt, ctx);
  const cols = exportCols(dt);
  const wb = new ExcelJS.Workbook();
  wb.creator = 'SDBHSM'; wb.created = new Date();
  const ws = wb.addWorksheet(String(m.title).replace(/[\[\]:*?/\\]/g, ' ').slice(0, 31) || 'Data');
  const n = Math.max(cols.length, 2);
  ws.addRow([m.title]); ws.mergeCells(1, 1, 1, n); ws.getCell(1, 1).font = { bold: true, size: 14, color: { argb: 'FF' + NAVY } };
  ws.addRow([m.filters ? `${m.filters}` : '']); ws.mergeCells(2, 1, 2, n); ws.getCell(2, 1).font = { size: 9, color: { argb: 'FF555555' } };
  ws.addRow([m.line]); ws.mergeCells(3, 1, 3, n); ws.getCell(3, 1).font = { size: 9, color: { argb: 'FF555555' } };
  const head = ws.addRow(cols.map((c) => t(c.label)));
  head.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + NAVY } };
    cell.alignment = { vertical: 'middle', wrapText: true };
  });
  const widths = cols.map((c) => String(t(c.label)).length + 2);
  dt.all.forEach((r) => {
    const vals = cols.map((c, i) => {
      let v;
      if (c.type === 'date') { const d = dt.value(c, r); v = d ? new Date(d) : null; }
      else if (c.type === 'number') { const x = dt.value(c, r); v = x == null || x === '' ? null : Number(x); }
      else v = dt.text(c, r);
      const len = v instanceof Date ? 20 : String(v ?? '').length;
      widths[i] = Math.min(60, Math.max(widths[i], len + 2));
      return v;
    });
    const row = ws.addRow(vals);
    row.eachCell((cell, i) => {
      const c = cols[i - 1];
      cell.alignment = { vertical: 'top', wrapText: c.type !== 'number' && c.type !== 'date' };
      if (c.type === 'date') cell.numFmt = 'dd mmm yyyy hh:mm';
    });
  });
  cols.forEach((c, i) => { ws.getColumn(i + 1).width = Math.max(10, widths[i]); });
  ws.views = [{ state: 'frozen', ySplit: 4 }];
  if (dt.all.length) ws.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4, column: cols.length } };
  const buffer = Buffer.from(await wb.xlsx.writeBuffer());
  return { buffer, filename: `${dt.key}-${stamp()}.xlsx`, type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' };
}

function toPdf(dt, ctx) {
  const t = ctx.t || ((x) => x);
  const m = meta(dt, ctx);
  const cols = exportCols(dt);
  const landscape = cols.length > 4;
  const doc = new PDFDocument({ size: 'A4', layout: landscape ? 'landscape' : 'portrait', margin: 32, bufferPages: true, info: { Title: m.title, Author: 'SDBHSM' } });
  const hasFont = fs.existsSync(FONT) && fs.existsSync(FONT_B);
  const F = hasFont ? 'R' : 'Helvetica', FB = hasFont ? 'B' : 'Helvetica-Bold';
  if (hasFont) { doc.registerFont('R', FONT); doc.registerFont('B', FONT_B); }
  const chunks = [];
  doc.on('data', (c) => chunks.push(c));
  const done = new Promise((resolve) => doc.on('end', () => resolve(Buffer.concat(chunks))));

  const left = doc.page.margins.left, W = doc.page.width - left - doc.page.margins.right;
  const bottom = doc.page.height - 44;
  const weights = cols.map((c) => c.w || (c.type === 'date' ? 1.1 : c.type === 'number' ? 0.6 : 1.2));
  const sum = weights.reduce((a, b) => a + b, 0);
  const widths = weights.map((w) => (w / sum) * W);
  const pad = 4;

  doc.font(FB).fontSize(14).fillColor('#' + NAVY).text(m.title, left, doc.y);
  if (m.filters) doc.font(F).fontSize(8).fillColor('#555555').text(m.filters);
  doc.font(F).fontSize(8).fillColor('#555555').text(m.line);
  doc.moveDown(0.6);

  const drawHead = () => {
    const y = doc.y; doc.font(FB).fontSize(8);
    const h = Math.max(...cols.map((c, i) => doc.heightOfString(t(c.label), { width: widths[i] - pad * 2 }))) + pad * 2;
    doc.rect(left, y, W, h).fill('#' + NAVY);
    let x = left; doc.fillColor('#FFFFFF');
    cols.forEach((c, i) => { doc.text(t(c.label), x + pad, y + pad, { width: widths[i] - pad * 2 }); x += widths[i]; });
    doc.y = y + h;
  };
  drawHead();
  dt.all.forEach((r, idx) => {
    const cells = cols.map((c) => { const s = dt.text(c, r); return s.length > 700 ? s.slice(0, 700) + '…' : s; });
    doc.font(F).fontSize(8);
    const h = Math.max(...cells.map((s, i) => doc.heightOfString(s || ' ', { width: widths[i] - pad * 2 }))) + pad * 2;
    if (doc.y + h > bottom) { doc.addPage(); drawHead(); }
    const y = doc.y;
    if (idx % 2 === 1) doc.rect(left, y, W, h).fill('#F1F4F9');
    doc.fillColor('#111111').font(F).fontSize(8);
    let x = left;
    cells.forEach((s, i) => { doc.text(s, x + pad, y + pad, { width: widths[i] - pad * 2 }); x += widths[i]; });
    doc.moveTo(left, y + h).lineTo(left + W, y + h).lineWidth(0.3).strokeColor('#D5DBE5').stroke();
    doc.y = y + h;
  });
  if (!dt.all.length) doc.font(F).fontSize(9).fillColor('#666666').text(t('Tidak ada data'), left, doc.y + 8);

  const range = doc.bufferedPageRange();
  for (let i = 0; i < range.count; i++) {
    doc.switchToPage(i);
    doc.page.margins.bottom = 0;
    doc.font(F).fontSize(7.5).fillColor('#777777');
    doc.text(`SDBHSM · ${m.title}`, left, doc.page.height - 28, { width: W / 2, lineBreak: false });
    doc.text(`${t('Halaman')} ${i + 1}/${range.count}`, left + W / 2, doc.page.height - 28, { width: W / 2, align: 'right', lineBreak: false });
  }
  doc.end();
  return done.then((buffer) => ({ buffer, filename: `${dt.key}-${stamp()}.pdf`, type: 'application/pdf' }));
}

async function exportTable(dt, format, ctx) {
  return format === 'pdf' ? toPdf(dt, ctx) : toXlsx(dt, ctx);
}

module.exports = { exportTable, toXlsx, toPdf };
