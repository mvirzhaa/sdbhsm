'use strict';
/**
 * Inisialisasi basis data: membuat skema, data master, dan (opsional) akun admin pertama.
 *   npm run db:init
 * Variabel opsional: ADMIN_USERNAME, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME
 */
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const db = require('../src/db');

(async () => {
  const dir = path.join(__dirname, '..', 'database');
  await db.query(fs.readFileSync(path.join(dir, 'schema.sql'), 'utf8'));
  console.log('✔ Skema dibuat');
  await db.query(fs.readFileSync(path.join(dir, 'seed.sql'), 'utf8'));
  console.log('✔ Data master (pertanyaan, jawaban alternatif) dimasukkan');

  const seeded = await require('../src/services/content').seedIfEmpty();
  console.log(seeded ? '✔ Konten evaluasi/muhasabah dimasukkan' : '✔ Konten halaman sudah ada (tidak ditimpa)');

  const { ADMIN_USERNAME, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME } = process.env;
  if (ADMIN_USERNAME && ADMIN_EMAIL && ADMIN_PASSWORD) {
    const [first, ...rest] = (ADMIN_NAME || 'Admin SDBHSM').split(' ');
    const hash = await bcrypt.hash(ADMIN_PASSWORD, 10);
    await db.query(
      `INSERT INTO users (firstname, lastname, username, email, password_hash, role)
       VALUES ($1,$2,$3,$4,$5,'admin')
       ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash, role = 'admin'`,
      [first, rest.join(' '), ADMIN_USERNAME, ADMIN_EMAIL, hash]
    );
    console.log(`✔ Akun admin "${ADMIN_USERNAME}" siap`);
  } else {
    console.log('ℹ Lewati pembuatan admin (isi ADMIN_USERNAME, ADMIN_EMAIL, ADMIN_PASSWORD di .env untuk membuatnya)');
  }
  await db.pool.end();
})().catch((e) => { console.error('✖ Gagal:', e.message); process.exit(1); });
