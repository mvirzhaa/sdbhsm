'use strict';
/** Data rinci di balik card statistik (Dashboard dan Peta Sebaran). */
const db = require('../db');
const location = require('./location');

const consentRows = (cond) => db.many(
  `SELECT u.member_id, u.firstname, u.lastname, u.username, u.email, u.created_at, u.location_consent_at, l.city, l.region
   FROM users u LEFT JOIN v_location_latest l ON l.member_id = u.member_id
   WHERE u.role = 'konseli' AND ${cond} ORDER BY u.member_id DESC`);

async function rows(key, query = {}) {
  switch (key) {
    case 'konseli':
      return db.many(`SELECT member_id, firstname, lastname, username, email, contact, gender, created_at FROM users WHERE role='konseli' ORDER BY member_id DESC`);
    case 'peserta':
      return db.many(`SELECT * FROM v_counseling_progress WHERE side_a_done > 0 ORDER BY last_activity DESC NULLS LAST`);
    case 'selesai':
      return db.many(`SELECT * FROM v_counseling_progress WHERE side_b_done = 6 ORDER BY last_activity DESC NULLS LAST`);
    case 'testimoni':
      return db.many(`SELECT * FROM v_testimonials ORDER BY updated_at DESC`);
    case 'peta':
      return (await location.summary({ from: query.from, to: query.to, source: query.source })).points;
    case 'izin': return consentRows('u.location_consent IS TRUE');
    case 'tolak': return consentRows('u.location_consent IS FALSE');
    case 'belum': return consentRows('u.location_consent IS NULL');
    default: return null;
  }
}
module.exports = { rows };
