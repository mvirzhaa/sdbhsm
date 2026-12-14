'use strict';
/**
 * Migrasi data dari dump MySQL/MariaDB sistem lama (hwuyroah_sdbhsm.sql) ke PostgreSQL.
 *   node scripts/migrate-from-mysql.js path/ke/hwuyroah_sdbhsm.sql
 * Jalankan setelah `npm run db:init`. Aman dijalankan ulang (data yang sudah ada dilewati).
 *
 * Pemetaan:
 *   tbl_users.active '9' -> role 'admin', lainnya -> 'konseli'
 *   password $2y$ (PHP) disimpan apa adanya (kompatibel dengan bcryptjs)
 *   tbl_answer -> answers, tbl_asdbhsm -> alternative_answers, tbl_testimonial -> testimonials
 */
const fs = require('fs');
const db = require('../src/db');

/** Ambil semua baris VALUES dari pernyataan INSERT untuk tabel tertentu. */
function parseInserts(sql, table) {
  const rows = [];
  const re = new RegExp('INSERT INTO `' + table + '` \\(([^)]*)\\) VALUES\\s*', 'g');
  let m;
  while ((m = re.exec(sql))) {
    const cols = m[1].split(',').map((c) => c.trim().replace(/`/g, ''));
    let i = re.lastIndex;
    // tokenisasi tuple sampai ';'
    while (i < sql.length) {
      while (/\s|,/.test(sql[i])) i++;
      if (sql[i] === ';') break;
      if (sql[i] !== '(') throw new Error(`Format tak terduga di posisi ${i}`);
      i++;
      const vals = [];
      while (true) {
        while (sql[i] === ' ') i++;
        if (sql[i] === "'") {
          let s = ''; i++;
          while (true) {
            const ch = sql[i];
            if (ch === '\\') { const n = sql[i + 1]; s += n === 'n' ? '\n' : n === 'r' ? '\r' : n === 't' ? '\t' : n === '0' ? '' : n; i += 2; continue; }
            if (ch === "'" && sql[i + 1] === "'") { s += "'"; i += 2; continue; }
            if (ch === "'") { i++; break; }
            s += ch; i++;
          }
          vals.push(s);
        } else {
          let t = '';
          while (sql[i] !== ',' && sql[i] !== ')') t += sql[i++];
          t = t.trim();
          vals.push(t.toUpperCase() === 'NULL' ? null : Number(t));
        }
        while (sql[i] === ' ') i++;
        if (sql[i] === ',') { i++; continue; }
        if (sql[i] === ')') { i++; break; }
      }
      rows.push(Object.fromEntries(cols.map((c, k) => [c, vals[k]])));
    }
    re.lastIndex = i;
  }
  return rows;
}

const ts = (v) => (v && !String(v).startsWith('0000') ? v + '+00' : null);

(async () => {
  const file = process.argv[2];
  if (!file) { console.error('Pemakaian: node scripts/migrate-from-mysql.js <file.sql>'); process.exit(1); }
  const sql = fs.readFileSync(file, 'utf8');
  const usersRows = parseInserts(sql, 'tbl_users');
  const answerRows = parseInserts(sql, 'tbl_answer');
  const altRows = parseInserts(sql, 'tbl_asdbhsm');
  const testiRows = parseInserts(sql, 'tbl_testimonial');
  console.log(`Ditemukan: ${usersRows.length} user, ${answerRows.length} jawaban, ${altRows.length} jawaban alternatif, ${testiRows.length} testimoni`);

  const stat = { users: 0, usersSkipped: 0, answers: 0, answersSkipped: 0, alt: 0, testi: 0 };
  await db.tx(async (c) => {
    for (const u of usersRows) {
      let username = (u.username || '').trim() || `user${u.memberID}`;
      let email = (u.email || '').trim().toLowerCase();
      if (!email.includes('@')) email = `user${u.memberID}@invalid.local`;
      const dup = await c.query('SELECT 1 FROM users WHERE username=$1 OR email=$2', [username, email]);
      if (dup.rowCount) { stat.usersSkipped++; continue; }
      await c.query(
        `INSERT INTO users (member_id, firstname, lastname, username, email, password_hash, gender, father, mother, address, contact, photo, role)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) ON CONFLICT (member_id) DO NOTHING`,
        [u.memberID, (u.firstname || '').trim() || '-', (u.lastname || '').trim(), username, email, u.password,
          ['L', 'P'].includes(u.gender) ? u.gender : null, u.father || null, u.mother || null,
          (u.address || '').trim() || null, (u.contact || '').trim() || null, u.photo || null,
          String(u.active) === '9' ? 'admin' : 'konseli']
      );
      stat.users++;
    }
    await c.query(`SELECT setval(pg_get_serial_sequence('users','member_id'), GREATEST((SELECT max(member_id) FROM users), 1))`);

    for (const a of altRows) {
      const r = await c.query(`INSERT INTO alternative_answers (question_id, answer_text) VALUES ($1,$2) ON CONFLICT DO NOTHING`, [a.IDsdbhsm, a.Asdbhsm.trim()]);
      stat.alt += r.rowCount;
    }

    for (const a of answerRows) {
      const exists = await c.query('SELECT 1 FROM users WHERE member_id=$1', [a.memberID]);
      if (!exists.rowCount) { stat.answersSkipped++; continue; }
      let matched = null;
      if (a.answer_side2) {
        const m = await c.query(`SELECT 1 FROM alternative_answers WHERE question_id=$1 AND lower(btrim(answer_text))=lower(btrim($2))`, [a.IDsdbhsm, a.answer_side2]);
        matched = m.rowCount > 0;
      }
      const r = await c.query(
        `INSERT INTO answers (id, member_id, question_id, answer_side_a, date_side_a, answer_side_b, date_side_b, side_b_matched)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT DO NOTHING`,
        [a.ID, a.memberID, a.IDsdbhsm, a.answer_side1, ts(a.date1) || new Date(), a.answer_side2 || null, ts(a.date2), matched]
      );
      stat.answers += r.rowCount;
    }
    await c.query(`SELECT setval(pg_get_serial_sequence('answers','id'), GREATEST((SELECT max(id) FROM answers), 1))`);

    for (const t of testiRows) {
      const r = await c.query(
        `INSERT INTO testimonials (member_id, testimoni, created_at, updated_at)
         SELECT $1, $2, $3, $3 WHERE EXISTS (SELECT 1 FROM users WHERE member_id=$1) ON CONFLICT DO NOTHING`,
        [Number(t.memberID), t.testimoni, ts(t.date) || new Date()]
      );
      stat.testi += r.rowCount;
    }
  });
  console.log('✔ Migrasi selesai:', stat);
  await db.pool.end();
})().catch((e) => { console.error('✖ Migrasi gagal:', e.message); process.exit(1); });
