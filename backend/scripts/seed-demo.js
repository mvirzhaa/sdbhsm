'use strict';
/**
 * Data contoh (fiktif) untuk uji coba & demonstrasi.  npm run db:demo
 * Akun: admin / admin123   ·   konseli: aisyah / konseli123 (dan lainnya, password sama)
 * JANGAN dijalankan di basis data produksi.
 */
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const db = require('../src/db');

// [lat, lng, kota, provinsi, sumber] - koordinat perkiraan (dibulatkan) pusat kota
const places = [
  null,
  [-6.40, 106.82, 'Kota Depok', 'Jawa Barat', 'android'],
  [-6.48, 106.85, 'Kabupaten Bogor', 'Jawa Barat', 'web'],
  [-6.92, 106.93, 'Kota Sukabumi', 'Jawa Barat', 'android'],
  [-6.59, 106.79, 'Kota Bogor', 'Jawa Barat', 'ios'],
  [-6.82, 107.14, 'Kabupaten Cianjur', 'Jawa Barat', 'android'],
  [-6.21, 106.85, 'Jakarta Selatan', 'DKI Jakarta', 'web'],
  [-6.24, 107.00, 'Kota Bekasi', 'Jawa Barat', 'android'],
  [-6.56, 106.73, 'Kabupaten Bogor', 'Jawa Barat', 'web'],
  null,
];

const people = [
  ['Aisyah', 'Putri Rahmawati', 'aisyah', 'P', 'Bogor'],
  ['Fajar', 'Nugraha', 'fajar', 'L', 'Depok'],
  ['Nabila', 'Zahra', 'nabila', 'P', 'Cibinong'],
  ['Rizky', 'Maulana', 'rizky', 'L', 'Sukabumi'],
  ['Salsabila', 'Husna', 'salsa', 'P', 'Bogor'],
  ['Hafiz', 'Ramadhan', 'hafiz', 'L', 'Cianjur'],
  ['Zahra', 'Amalia', 'zahra', 'P', 'Jakarta'],
  ['Ilham', 'Saputra', 'ilham', 'L', 'Bekasi'],
  ['Kamila', 'Nurul Huda', 'kamila', 'P', 'Bogor'],
  ['Yusuf', 'Hidayat', 'yusuf', 'L', 'Tangerang'],
];

const sideA = [
  ['Mahasiswa', 'Bogor', 'Kampus', 'Lulus Kuliah', 'Belajar', 'Ilmu'],
  ['Fajar', 'Depok', 'Rumah', 'Sukses', 'Bekerja', 'Pengalaman'],
  ['Anak Pertama', 'Cibinong', 'Kelas', 'Menjadi Guru', 'Mengerjakan Tugas', 'Wawasan'],
  ['Pemuda', 'Sukabumi', 'Asrama', 'Kaya', 'Bermain Hp', 'Hiburan'],
  ['Salsa', 'Rahim Ibu', 'Lab Komputer', 'Surga', 'Mengisi Kuesioner', 'Ketenangan'],
  ['Manusia', 'Cianjur', 'Bumi', 'Akhirat', 'Kuliah', 'Teman Baru'],
];
const sideB = [
  ['Hamba Allah', 'Dari Allah', 'Alam Semesta', 'Surga Allah', 'Mencari Ridho Allah', 'Mendapat Ridho Allah'],
  ['Makhluk Allah', 'Dari Saripati Tanah', 'Alam Sementara', 'Kembali Kepada Allah', 'Beribadah Kepada Allah', 'Bermanfaat Bagi Orang Lain'],
  ['Manusia', 'Rahim Ibu', 'Dunia', 'Akhirat', 'Belajar', 'Ilmu Yang Bermanfaat'],
  ['Hamba Allah', 'Dari Kehendak Allah', 'Bumi Allah', 'Surga Allah', 'Mencari Ridho Allah', 'Membantu Mensejahterakan'],
];

const testis = [
  'Permainan kartu ini membuat saya berhenti sejenak dan merenungkan kembali tujuan hidup. Jawaban Side B saya jauh berbeda dari Side A.',
  'Pertanyaannya sederhana tetapi dalam. Video tentang alam semesta membuat saya merasa sangat kecil di hadapan Allah.',
  'Sangat membantu untuk muhasabah diri. Semoga bisa diikuti lebih banyak mahasiswa.',
  'Awalnya saya menjawab asal, tetapi evaluasi Side A membuat saya berpikir ulang. Terima kasih.',
];

(async () => {
  const hashAdmin = await bcrypt.hash('admin123', 10);
  const hash = await bcrypt.hash('konseli123', 10);
  await db.tx(async (c) => {
    await c.query(`TRUNCATE answers, testimonials, activity_log, session, alternative_answers, user_locations RESTART IDENTITY`);
    await c.query(fs.readFileSync(path.join(__dirname, '..', 'database', 'seed.sql'), 'utf8').replace(/\b(BEGIN|COMMIT);/g, ''));
    await c.query(`DELETE FROM users`);
    await c.query(`ALTER SEQUENCE users_member_id_seq RESTART WITH 1`);
    await c.query(
      `INSERT INTO users (firstname, lastname, username, email, password_hash, gender, contact, address, role, created_at)
       VALUES ('Rahma','Konselor','admin','admin@sdbhsm.test',$1,'P','081200000001','Jl. KH Sholeh Iskandar, Bogor','admin', now() - interval '200 days')`,
      [hashAdmin]
    );
    const base = Date.now();
    for (let i = 0; i < people.length; i++) {
      const [f, l, u, g, city] = people[i];
      const created = new Date(base - (170 - i * 15) * 86400000);
      const { rows } = await c.query(
        `INSERT INTO users (firstname, lastname, username, email, password_hash, gender, contact, address, father, mother, role, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'konseli',$11) RETURNING member_id`,
        [f, l, u, `${u}@contoh.test`, hash, g, `0812${String(3400000 + i * 7711).padStart(7, '0')}`, `${city}, Jawa Barat`,
          i % 2 ? 'Bapak ' + l.split(' ')[0] : null, i % 2 ? 'Ibu Siti' : null, created]
      );
      const id = rows[0].member_id;
      const pl = places[i];
      if (pl) {
        await c.query(`UPDATE users SET location_consent = TRUE, location_consent_at = $2 WHERE member_id = $1`, [id, created]);
        await c.query(`INSERT INTO user_locations (member_id, latitude, longitude, accuracy_m, source, city, region, country, created_at)
          VALUES ($1,$2,$3,$4,$5,$6,$7,'Indonesia',$8)`, [id, pl[0], pl[1], 1200, pl[4], pl[2], pl[3], new Date(created.getTime() + 3000000)]);
      } else if (i === 9) {
        await c.query(`UPDATE users SET location_consent = FALSE, location_consent_at = now() WHERE member_id = $1`, [id]);
      }
      if (i === 0) continue; // aisyah: belum mulai (untuk demo alur dari awal)
      const doneA = i === 9 ? 3 : 6;               // yusuf baru sampai pertanyaan 3
      const doneB = i >= 7 ? 0 : 6;                // ilham & kamila belum Side B
      const a = sideA[i % sideA.length];
      const bb = sideB[i % sideB.length];
      for (let q = 1; q <= doneA; q++) {
        const tA = new Date(created.getTime() + 3600000 + q * 60000);
        const tB = new Date(tA.getTime() + 1200000);
        const ansB = q <= doneB ? bb[q - 1] : null;
        let matched = null;
        if (ansB) {
          const m = await c.query(`SELECT 1 FROM alternative_answers WHERE question_id=$1 AND lower(answer_text)=lower($2)`, [`qu${q}`, ansB]);
          matched = m.rowCount > 0;
        }
        await c.query(
          `INSERT INTO answers (member_id, question_id, answer_side_a, date_side_a, answer_side_b, date_side_b, side_b_matched)
           VALUES ($1,$2,$3,$4,$5,$6,$7)`,
          [id, `qu${q}`, a[q - 1], tA, ansB, ansB ? tB : null, matched]
        );
      }
      if (doneB === 6 && i <= testis.length) {
        await c.query(`INSERT INTO testimonials (member_id, testimoni, created_at, updated_at) VALUES ($1,$2,$3,$3)`,
          [id, testis[i - 1], new Date(created.getTime() + 7200000)]);
      }
    }
  });
  console.log('✔ Data demo dibuat. Admin: admin/admin123 · Konseli: aisyah/konseli123');
  await db.pool.end();
})().catch((e) => { console.error('✖', e.message); process.exit(1); });
