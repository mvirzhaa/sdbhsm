'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { build } = require('../src/lib/datatable');
const { exportTable } = require('../src/lib/export');

const rows = Array.from({ length: 25 }, (_, i) => ({ id: i + 1, nama: `Orang ${String.fromCharCode(65 + (i % 5))}${i}`, role: i % 2 ? 'admin' : 'konseli', tgl: new Date(2026, 0, i + 1) }));
const def = () => ({ key: 't', title: 'Uji', defaultSort: 'id', pageSize: 10, dateKey: 'tgl', columns: [
  { key: 'id', label: 'No', type: 'number' }, { key: 'nama', label: 'Nama' },
  { key: 'role', label: 'Peran', filter: { options: [{ value: 'admin', label: 'Admin' }, { value: 'konseli', label: 'Konseli' }] } },
  { key: 'tgl', label: 'Tanggal', type: 'date', text: (r) => r.tgl.toISOString().slice(0, 10) } ] });
const ctx = { t: (s) => s, lang: 'id', base: '/x' };

test('pagination, search, filter, sort', () => {
  assert.equal(build(def(), rows, {}, ctx).rows.length, 10);
  assert.equal(build(def(), rows, {}, ctx).pages, 3);
  assert.equal(build(def(), rows, { page: 3 }, ctx).rows.length, 5);
  assert.equal(build(def(), rows, { q: 'orang a' }, ctx).total, 5);
  assert.equal(build(def(), rows, { f_role: 'admin' }, ctx).total, 12);
  assert.equal(build(def(), rows, { sort: 'id', dir: 'desc' }, ctx).rows[0].id, 25);
  assert.equal(build(def(), rows, { d_from: '2026-01-10', d_to: '2026-01-12' }, ctx).total, 3);
});

test('export xlsx/pdf memakai semua baris terfilter', async () => {
  const dt = build(def(), rows, { f_role: 'admin' }, ctx);
  const x = await exportTable(dt, 'xlsx', ctx);
  assert.equal(x.buffer.slice(0, 2).toString(), 'PK');
  const p = await exportTable(dt, 'pdf', ctx);
  assert.equal(p.buffer.slice(0, 4).toString(), '%PDF');
  assert.ok(dt.all.length === 12);
});
