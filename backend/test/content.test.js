'use strict';
const test = require('node:test');
const assert = require('node:assert');
const c = require('../src/services/content');

test('markup: tebal, miring, jawaban peserta di-escape', () => {
  assert.strictEqual(c.markup('Halo **dunia** dan *kamu*'), 'Halo <b>dunia</b> dan <i>kamu</i>');
  assert.strictEqual(c.markup('Anda {a1}!', { 1: '<script>x</script>' }), 'Anda <b>&lt;script&gt;x&lt;/script&gt;</b>!');
  assert.strictEqual(c.markup('<img src=x onerror=1>'), '&lt;img src=x onerror=1&gt;');
  assert.strictEqual(c.markup('baris1\nbaris2'), 'baris1<br>baris2');
  assert.strictEqual(c.markup('Jawab {a1}', { 1: '**x**' }), 'Jawab <b>**x**</b>', 'markup dalam jawaban tidak diproses');
});

test('parseYoutube menerima ID dan berbagai bentuk tautan', () => {
  assert.strictEqual(c.parseYoutube('FeXcjEXsDOo'), 'FeXcjEXsDOo');
  assert.strictEqual(c.parseYoutube('https://www.youtube.com/watch?v=FeXcjEXsDOo&t=5s'), 'FeXcjEXsDOo');
  assert.strictEqual(c.parseYoutube('https://youtu.be/FeXcjEXsDOo?si=abc'), 'FeXcjEXsDOo');
  assert.strictEqual(c.parseYoutube('https://www.youtube.com/embed/FeXcjEXsDOo'), 'FeXcjEXsDOo');
  assert.strictEqual(c.parseYoutube('bukan video'), null);
});

test('validImageUrl hanya /uploads/ atau https', () => {
  assert.strictEqual(c.validImageUrl('/uploads/img/a.png'), '/uploads/img/a.png');
  assert.strictEqual(c.validImageUrl('https://contoh.id/a.jpg'), 'https://contoh.id/a.jpg');
  assert.strictEqual(c.validImageUrl('javascript:alert(1)'), null);
  assert.strictEqual(c.validImageUrl('/uploads/../etc/passwd'), null);
  assert.strictEqual(c.validImageUrl('http://contoh.id/a.jpg'), null);
});
