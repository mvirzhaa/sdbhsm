'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { titleCase, fillTemplate, htmlToText, escapeHtml } = require('../src/lib/util');

test('titleCase meniru ucwords PHP', () => {
  assert.strictEqual(titleCase('  hamba   allah '), 'Hamba Allah');
  assert.strictEqual(titleCase('kampus UIKA'), 'Kampus UIKA');
});

test('fillTemplate meng-escape isian konseli', () => {
  const out = fillTemplate('Jika <b>{jawaban}</b> - {nama}', { jawaban: '<script>x</script>', nama: 'Aisyah' });
  assert.strictEqual(out, 'Jika <b>&lt;script&gt;x&lt;/script&gt;</b> - Aisyah');
});

test('htmlToText menghapus tag', () => {
  assert.strictEqual(htmlToText('<b>A</b><p>B</p>'), 'A\n\nB');
  assert.strictEqual(escapeHtml('"&'), '&quot;&amp;');
});
