'use strict';
const path = require('path');
const express = require('express');
const session = require('express-session');
const PgSession = require('connect-pg-simple')(session);
const helmet = require('helmet');
const cors = require('cors');
const config = require('./config');
const db = require('./db');
const { webLocals, verifyCsrf } = require('./lib/middleware');
const { AppError } = require('./lib/util');

const app = express();
if (config.trustProxy) app.set('trust proxy', 1);

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '..', 'views'));
app.disable('x-powered-by');

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https://i.ytimg.com'],
      frameSrc: ['https://www.youtube-nocookie.com', 'https://www.youtube.com'],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'"],
      styleSrcAttr: ["'unsafe-inline'"], // atribut style sederhana pada template
      fontSrc: ["'self'"],
      mediaSrc: ["'self'"],
      upgradeInsecureRequests: config.isProd ? [] : null,
    },
  },
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' }, // gambar /uploads dipakai aplikasi mobile
}));

app.use('/public', express.static(path.join(__dirname, '..', 'public'), { maxAge: config.isProd ? '7d' : 0 }));
app.use('/uploads', express.static(path.join(__dirname, '..', 'public', 'uploads'), { maxAge: config.isProd ? '7d' : 0 }));
app.get(['/favicon.ico', '/favicon.png'], (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'favicon.png')));

// ---------------- REST API (mobile) ----------------
app.use('/api/v1', cors({ origin: config.corsOrigins.includes('*') ? true : config.corsOrigins }), express.json({ limit: '100kb' }), require('./routes/api'));

// ---------------- Web ----------------
app.use(express.urlencoded({ extended: false, limit: '100kb' }));
app.use(session({
  store: new PgSession({ pool: db.pool, tableName: 'session', createTableIfMissing: false }),
  name: 'sdbhsm.sid',
  secret: config.sessionSecret,
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: { httpOnly: true, sameSite: 'lax', secure: config.isProd && config.trustProxy, maxAge: 1000 * 60 * 60 * 8 },
}));
app.use(webLocals);
app.use(verifyCsrf);
app.use('/', require('./routes/web'));
app.use('/admin', require('./routes/admin'));

// ---------------- 404 & error ----------------
app.use((req, res, next) => next(new AppError('Halaman tidak ditemukan', 404)));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status || (err.type === 'entity.parse.failed' ? 400 : 500);
  if (status >= 500) console.error('[error]', err);
  const message = status >= 500 ? 'Terjadi kesalahan pada server' : err.message;
  if (req.originalUrl.startsWith('/api/')) {
    return res.status(status).json({ error: { message, details: err.details } });
  }
  res.status(status);
  try {
    res.render('error', { title: 'Kesalahan', status, message });
  } catch {
    res.type('text').send(`${status} - ${message}`);
  }
});

module.exports = app;
