'use strict';
const bcrypt = require('bcryptjs');
const db = require('../db');
const { AppError, str } = require('../lib/util');

const PUBLIC_COLS = `member_id, firstname, lastname, username, email, gender, father, mother,
  address, contact, photo, role, is_active, location_consent, location_consent_at, created_at, updated_at`;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Normalisasi & validasi data profil. mode: 'register' | 'profile' | 'admin-create' | 'admin-update' */
function validate(input, mode) {
  const d = {
    firstname: str(input.firstname, 200),
    lastname: str(input.lastname, 200),
    username: str(input.username, 50),
    email: str(input.email, 100).toLowerCase(),
    contact: str(input.contact, 50) || null,
    gender: ['L', 'P'].includes(input.gender) ? input.gender : null,
    father: str(input.father, 200) || null,
    mother: str(input.mother, 200) || null,
    address: str(input.address, 1000) || null,
    password: typeof input.password === 'string' ? input.password : '',
  };
  if (mode === 'admin-create' || mode === 'admin-update') {
    d.role = input.role === 'admin' ? 'admin' : 'konseli';
  }
  const errors = {};
  if (!d.firstname) errors.firstname = 'Nama depan wajib diisi';
  if (!d.lastname && mode === 'register') errors.lastname = 'Nama belakang wajib diisi';
  if (d.username.length < 3) errors.username = 'Username minimal 3 karakter';
  if (!EMAIL_RE.test(d.email)) errors.email = 'Format email tidak valid';
  const needPassword = mode === 'register' || mode === 'admin-create';
  if (needPassword && d.password.length < 6) errors.password = 'Password minimal 6 karakter';
  if (!needPassword && d.password && d.password.length < 6) errors.password = 'Password baru minimal 6 karakter';
  if (d.password.length > 72) errors.password = 'Password maksimal 72 karakter';
  if (Object.keys(errors).length) throw new AppError('Data belum valid', 422, errors);
  return d;
}

async function assertUnique(username, email, exceptId) {
  const row = await db.one(
    `SELECT username, email FROM users WHERE (username = $1 OR email = $2) AND member_id <> $3 LIMIT 1`,
    [username, email, exceptId || 0]
  );
  if (row) {
    const errors = {};
    if (row.username.toLowerCase() === username.toLowerCase()) errors.username = 'Username sudah terdaftar';
    if (row.email.toLowerCase() === email.toLowerCase()) errors.email = 'Email sudah terdaftar';
    throw new AppError('User atau email sudah terdaftar', 409, errors);
  }
}

async function register(input) {
  const d = validate(input, 'register');
  await assertUnique(d.username, d.email);
  const hash = await bcrypt.hash(d.password, 10);
  return db.one(
    `INSERT INTO users (firstname, lastname, username, email, password_hash, gender, contact, role)
     VALUES ($1,$2,$3,$4,$5,$6,$7,'konseli') RETURNING ${PUBLIC_COLS}`,
    [d.firstname, d.lastname, d.username, d.email, hash, d.gender, d.contact]
  );
}

/** Login dengan username ATAU email (seperti sistem lama). */
async function authenticate(login, password) {
  const id = str(login, 100);
  if (!id || !password) throw new AppError('Username/email dan password wajib diisi', 422);
  const u = await db.one(`SELECT * FROM users WHERE username = $1 OR email = $1 LIMIT 1`, [id]);
  // Hash PHP ($2y$) setara dengan $2b$ pada bcrypt
  const ok = u && (await bcrypt.compare(password, u.password_hash.replace(/^\$2y\$/, '$2b$')));
  if (!ok) throw new AppError('Username/email atau password salah', 401);
  if (!u.is_active) throw new AppError('Akun dinonaktifkan. Hubungi admin.', 403);
  delete u.password_hash;
  delete u.reset_token;
  return u;
}

async function getById(id) {
  return db.one(`SELECT ${PUBLIC_COLS} FROM users WHERE member_id = $1`, [id]);
}

async function updateProfile(id, input) {
  const d = validate(input, 'profile');
  await assertUnique(d.username, d.email, id);
  const hash = d.password ? await bcrypt.hash(d.password, 10) : null;
  return db.one(
    `UPDATE users SET firstname=$1, lastname=$2, username=$3, email=$4, gender=$5, father=$6, mother=$7,
       address=$8, contact=$9, password_hash = COALESCE($10, password_hash)
     WHERE member_id=$11 RETURNING ${PUBLIC_COLS}`,
    [d.firstname, d.lastname, d.username, d.email, d.gender, d.father, d.mother, d.address, d.contact, hash, id]
  );
}

// ---------------- Admin ----------------
async function adminCreate(input) {
  const d = validate(input, 'admin-create');
  await assertUnique(d.username, d.email);
  const hash = await bcrypt.hash(d.password, 10);
  return db.one(
    `INSERT INTO users (firstname, lastname, username, email, password_hash, gender, father, mother, address, contact, role)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING ${PUBLIC_COLS}`,
    [d.firstname, d.lastname, d.username, d.email, hash, d.gender, d.father, d.mother, d.address, d.contact, d.role]
  );
}

async function adminUpdate(id, input, actorId) {
  const d = validate(input, 'admin-update');
  await assertUnique(d.username, d.email, id);
  if (Number(id) === Number(actorId) && d.role !== 'admin') {
    throw new AppError('Anda tidak dapat mencabut hak admin akun Anda sendiri', 422);
  }
  const isActive = input.is_active === undefined ? true : ['true', '1', 'on', true].includes(input.is_active);
  const hash = d.password ? await bcrypt.hash(d.password, 10) : null;
  const row = await db.one(
    `UPDATE users SET firstname=$1, lastname=$2, username=$3, email=$4, gender=$5, father=$6, mother=$7,
       address=$8, contact=$9, role=$10, is_active=$11, password_hash = COALESCE($12, password_hash)
     WHERE member_id=$13 RETURNING ${PUBLIC_COLS}`,
    [d.firstname, d.lastname, d.username, d.email, d.gender, d.father, d.mother, d.address, d.contact,
      d.role, isActive, hash, id]
  );
  if (!row) throw new AppError('Konseli tidak ditemukan', 404);
  return row;
}

async function adminDelete(id, actorId) {
  if (Number(id) === Number(actorId)) throw new AppError('Anda tidak dapat menghapus akun Anda sendiri', 422);
  const r = await db.query(`DELETE FROM users WHERE member_id = $1`, [id]);
  if (!r.rowCount) throw new AppError('Konseli tidak ditemukan', 404);
}

async function list({ q = '', page = 1, pageSize = 10, role } = {}) {
  const kw = `%${str(q, 100)}%`;
  const params = [kw];
  let where = `(firstname ILIKE $1 OR lastname ILIKE $1 OR username::text ILIKE $1 OR email::text ILIKE $1 OR contact ILIKE $1 OR address ILIKE $1)`;
  if (role) { params.push(role); where += ` AND role = $${params.length}`; }
  const total = (await db.one(`SELECT count(*) AS n FROM users WHERE ${where}`, params)).n;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const p = Math.min(Math.max(1, Number(page) || 1), pages);
  const rows = await db.many(
    `SELECT ${PUBLIC_COLS} FROM users WHERE ${where} ORDER BY member_id DESC LIMIT ${Number(pageSize)} OFFSET ${(p - 1) * pageSize}`,
    params
  );
  return { rows, total, page: p, pages, pageSize };
}

async function listAll(role) {
  return db.many(`SELECT ${PUBLIC_COLS} FROM users ${role ? 'WHERE role = $1' : ''} ORDER BY firstname, lastname`, role ? [role] : []);
}

module.exports = { register, authenticate, getById, updateProfile, adminCreate, adminUpdate, adminDelete, list, listAll, validate };
