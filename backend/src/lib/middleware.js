'use strict';
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');
const config = require('../config');
const users = require('../services/users');
const { AppError, fmtDate, fullName } = require('./util');
const { LETTER_COLORS } = require('../content/evaluation');

const assetV = ['css/app.css', 'js/app.js']
  .map((f) => {
    try { return Math.floor(fs.statSync(path.join(__dirname, '..', '..', 'public', f)).mtimeMs); }
    catch { return 0; }
  })
  .join('-');

// ---------------- Web (sesi) ----------------

/** Muat user sesi, token CSRF, flash, dan helper tampilan ke res.locals */
async function webLocals(req, res, next) {
  try {
    if (!req.session.csrf) req.session.csrf = crypto.randomBytes(24).toString('hex');
    res.locals.csrf = req.session.csrf;
    res.locals.flash = req.session.flash || null;
    delete req.session.flash;
    res.locals.user = null;
    if (req.session.userId) {
      const u = await users.getById(req.session.userId);
      if (u && u.is_active) {
        req.user = u;
        res.locals.user = u;
      } else {
        delete req.session.userId;
      }
    }
    res.locals.appName = config.appName;
    res.locals.basePath = config.basePath;
    res.locals.assetV = assetV;
    res.locals.url = (p) => (config.basePath && p && typeof p === 'string' && p.startsWith('/') && !p.startsWith('//') && p !== config.basePath && !p.startsWith(`${config.basePath}/`)
      ? `${config.basePath}${p}`
      : p);
    res.locals.path = req.path;
    res.locals.fmtDate = (d) => fmtDate(d, req.lang);
    res.locals.fullName = fullName;
    res.locals.letterColors = LETTER_COLORS;
    res.locals.errors = {};
    res.locals.old = {};
    next();
  } catch (e) {
    next(e);
  }
}

function verifyCsrf(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const token = (req.body && req.body._csrf) || req.get('x-csrf-token');
  if (!token || token !== req.session.csrf) {
    return next(new AppError('Sesi formulir kedaluwarsa. Muat ulang halaman lalu coba lagi.', 403));
  }
  next();
}

function flash(req, type, message) {
  req.session.flash = { type, message };
}

function requireLogin(req, res, next) {
  if (!req.user) {
    flash(req, 'warning', 'Silakan masuk terlebih dahulu.');
    return res.redirect('/login');
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user) return res.redirect('/admin/login');
  if (req.user.role !== 'admin') {
    flash(req, 'danger', 'Halaman tersebut khusus admin.');
    return res.redirect('/dashboard');
  }
  next();
}

// ---------------- API (JWT) ----------------

function signToken(user) {
  return jwt.sign({ sub: user.member_id, role: user.role }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
}

async function apiAuth(req, res, next) {
  try {
    const h = req.get('authorization') || '';
    const m = h.match(/^Bearer\s+(.+)$/i);
    if (!m) throw new AppError('Token tidak ada. Silakan login.', 401);
    let payload;
    try {
      payload = jwt.verify(m[1], config.jwtSecret);
    } catch {
      throw new AppError('Token tidak valid atau kedaluwarsa. Silakan login ulang.', 401);
    }
    const u = await users.getById(payload.sub);
    if (!u || !u.is_active) throw new AppError('Akun tidak ditemukan atau nonaktif', 401);
    req.user = u;
    next();
  } catch (e) {
    next(e);
  }
}

function apiAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') return next(new AppError('Khusus admin', 403));
  next();
}

module.exports = { webLocals, verifyCsrf, flash, requireLogin, requireAdmin, signToken, apiAuth, apiAdmin };
