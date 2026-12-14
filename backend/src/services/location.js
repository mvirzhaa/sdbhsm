'use strict';
/**
 * Lokasi peserta untuk peta sebaran penggunaan aplikasi.
 * Prinsip privasi (UU No. 27/2022 tentang Pelindungan Data Pribadi):
 *  - hanya dicatat bila pengguna memberi persetujuan (users.location_consent = TRUE);
 *  - koordinat dibulatkan (default 2 desimal ≈ 1,1 km) sehingga tidak menunjuk rumah;
 *  - mencabut persetujuan menghapus seluruh riwayat lokasi pengguna;
 *  - paling sering satu catatan per pengguna tiap LOCATION_INTERVAL_HOURS (default 6 jam).
 */
const db = require('../db');
const { AppError, str } = require('../lib/util');

const PRECISION = Math.min(Math.max(Number(process.env.LOCATION_PRECISION ?? 2), 1), 5);
const INTERVAL_HOURS = Number(process.env.LOCATION_INTERVAL_HOURS ?? 6);
const GEOCODER = (process.env.GEOCODER || '').toLowerCase(); // 'nominatim' atau kosong
const GEOCODER_UA = process.env.GEOCODER_USER_AGENT || 'SDBHSM/2.0 (sdbhsm@uika-bogor.ac.id)';

const round = (v) => Number(Number(v).toFixed(PRECISION));

async function setConsent(memberId, consent) {
  const val = consent === null ? null : Boolean(consent);
  await db.tx(async (c) => {
    await c.query(`UPDATE users SET location_consent = $1, location_consent_at = now() WHERE member_id = $2`, [val, memberId]);
    if (val !== true) await c.query(`DELETE FROM user_locations WHERE member_id = $1`, [memberId]);
  });
  return { consent: val };
}

async function getConsent(memberId) {
  const r = await db.one(`SELECT location_consent, location_consent_at FROM users WHERE member_id = $1`, [memberId]);
  const last = await db.one(`SELECT city, region, country, source, created_at FROM user_locations WHERE member_id = $1 ORDER BY created_at DESC LIMIT 1`, [memberId]);
  return { consent: r ? r.location_consent : null, consentAt: r ? r.location_consent_at : null, last };
}

/** Isi nama kota/provinsi lewat Nominatim (OpenStreetMap) bila diaktifkan; kegagalan diabaikan. */
async function reverseGeocode(id, lat, lng) {
  if (GEOCODER !== 'nominatim') return;
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10&accept-language=id&lat=${lat}&lon=${lng}`;
    const res = await fetch(url, { headers: { 'User-Agent': GEOCODER_UA }, signal: AbortSignal.timeout(5000) });
    if (!res.ok) return;
    const j = await res.json();
    const a = j.address || {};
    const city = a.city || a.town || a.regency || a.county || a.municipality || a.village || null;
    await db.query(`UPDATE user_locations SET city = COALESCE(city, $1), region = COALESCE(region, $2), country = COALESCE(country, $3) WHERE id = $4`,
      [city && str(city, 100), a.state ? str(a.state, 100) : null, a.country ? str(a.country, 100) : null, id]);
  } catch (e) {
    console.warn('[lokasi] reverse geocode gagal:', e.message);
  }
}

/** Simpan lokasi. Mengembalikan { saved, reason }. */
async function record(memberId, input) {
  const consent = await db.one(`SELECT location_consent FROM users WHERE member_id = $1`, [memberId]);
  if (!consent || consent.location_consent !== true) throw new AppError('Izin lokasi belum diberikan', 403);
  const lat = Number(input.latitude);
  const lng = Number(input.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180 || (lat === 0 && lng === 0)) {
    throw new AppError('Koordinat tidak valid', 422);
  }
  const source = ['web', 'android', 'ios'].includes(input.source) ? input.source : 'web';
  const acc = Number(input.accuracy);
  const recent = await db.one(
    `SELECT id FROM user_locations WHERE member_id = $1 AND created_at > now() - ($2 || ' hours')::interval LIMIT 1`,
    [memberId, String(INTERVAL_HOURS)]
  );
  if (recent) return { saved: false, reason: 'recent' };
  const row = await db.one(
    `INSERT INTO user_locations (member_id, latitude, longitude, accuracy_m, source, city, region, country)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
    [memberId, round(lat), round(lng), Number.isFinite(acc) ? Math.round(acc) : null, source,
      str(input.city, 100) || null, str(input.region, 100) || null, str(input.country, 100) || null]
  );
  if (!input.city) reverseGeocode(row.id, round(lat), round(lng)); // tidak ditunggu
  return { saved: true, id: row.id };
}

/** Data peta sebaran untuk admin. */
async function summary({ from, to, source } = {}) {
  const params = [];
  const where = [];
  if (from) { params.push(from); where.push(`created_at >= $${params.length}::date`); }
  if (to) { params.push(to); where.push(`created_at < ($${params.length}::date + 1)`); }
  if (['web', 'android', 'ios'].includes(source)) { params.push(source); where.push(`source = $${params.length}`); }
  const w = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const points = await db.many(
    `SELECT member_id, firstname, lastname, role, latitude::float AS lat, longitude::float AS lng, source, city, region, country, created_at
     FROM v_location_latest ${w} ORDER BY created_at DESC`, params);
  const byRegion = await db.many(
    `SELECT COALESCE(region, '(belum diketahui)') AS region, COALESCE(city, '(belum diketahui)') AS city, count(*) AS total
     FROM v_location_latest ${w} GROUP BY 1, 2 ORDER BY total DESC, region, city`, params);
  const bySource = await db.many(`SELECT source, count(*) AS total FROM v_location_latest ${w} GROUP BY 1 ORDER BY total DESC`, params);
  const consent = await db.one(`
    SELECT count(*) FILTER (WHERE location_consent IS TRUE)  AS setuju,
           count(*) FILTER (WHERE location_consent IS FALSE) AS menolak,
           count(*) FILTER (WHERE location_consent IS NULL)  AS belum
    FROM users WHERE role = 'konseli'`);
  return { points, byRegion, bySource, consent, precision: PRECISION };
}

module.exports = { setConsent, getConsent, record, summary, PRECISION };
