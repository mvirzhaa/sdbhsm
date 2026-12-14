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
const i18n = require('./i18n');

const app = express();
if (config.trustProxy) app.set('trust proxy', 1);

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '..', 'views'));
app.disable('x-powered-by');

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https://i.ytimg.com', 'https://server.arcgisonline.com', 'https://*.tile.openstreetmap.org', 'https:'],
      frameSrc: ['https://www.youtube-nocookie.com', 'https://www.youtube.com'],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'"],
      styleSrcAttr: ["'unsafe-inline'"], // atribut style sederhana pada template
      fontSrc: ["'self'"],
      mediaSrc: ["'self'"],
      connectSrc: ["'self'"],
      upgradeInsecureRequests: config.isProd ? [] : null,
    },
  },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' }, // gambar /uploads dipakai aplikasi mobile
}));

if (config.basePath) {
  app.use((req, res, next) => {
    const origRedirect = res.redirect.bind(res);
    res.redirect = function redirectWithBase(statusOrUrl, targetUrl) {
      const prefix = (u) => (typeof u === 'string' && u.startsWith('/') && !u.startsWith('//') && u !== config.basePath && !u.startsWith(`${config.basePath}/`)
        ? `${config.basePath}${u}`
        : u);
      if (typeof statusOrUrl === 'number') return origRedirect(statusOrUrl, prefix(targetUrl));
      return origRedirect(prefix(statusOrUrl));
    };
    next();
  });
}

const router = express.Router();

router.use('/public', express.static(path.join(__dirname, '..', 'public'), { maxAge: config.isProd ? '7d' : 0 }));
router.use('/uploads', express.static(path.join(__dirname, '..', 'public', 'uploads'), { maxAge: config.isProd ? '7d' : 0 }));
router.use(i18n.middleware);
router.get(['/favicon.ico', '/favicon.png'], (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'favicon.png')));

// ---------------- REST API (mobile) ----------------
router.use('/api/v1', cors({ origin: config.corsOrigins.includes('*') ? true : config.corsOrigins }), express.json({ limit: '100kb' }), require('./routes/api'));

// ---------------- Web ----------------
router.use(express.urlencoded({ extended: false, limit: '100kb' }));
router.use(session({
  store: new PgSession({ pool: db.pool, tableName: 'session', createTableIfMissing: false }),
  name: 'sdbhsm.sid',
  secret: config.sessionSecret,
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProd && config.trustProxy,
    path: config.basePath || '/',
    maxAge: 1000 * 60 * 60 * 8,
  },
}));
router.use(webLocals);
router.use(verifyCsrf);
router.use('/', express.json({ limit: '10kb' }), require('./routes/location'));
router.use('/', require('./routes/web'));
router.use('/admin', require('./routes/admin'));

app.use(config.basePath || '/', router);

// ---------------- 404 & error ----------------
app.use((req, res, next) => next(new AppError('Halaman tidak ditemukan', 404)));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status || (err.type === 'entity.parse.failed' ? 400 : 500);
  if (status >= 500) console.error('[error]', err);
  const message = status >= 500 ? 'Terjadi kesalahan pada server' : err.message;
  if (req.originalUrl.startsWith(`${config.basePath}/api/`)) {
    const tt = req.t || ((x) => x);
    const details = err.details ? Object.fromEntries(Object.entries(err.details).map(([k, v]) => [k, tt(v)])) : undefined;
    return res.status(status).json({ error: { message: tt(message), details } });
  }
  res.status(status);
  try {
    res.locals.basePath = res.locals.basePath ?? config.basePath;
    res.locals.url = res.locals.url ?? ((p) => (p && typeof p === 'string' && p.startsWith('/') && !p.startsWith('//') ? `${config.basePath}${p}` : p));
    res.render('error', { title: 'Kesalahan', status, message: (req.t || ((x) => x))(message) });
  } catch {
    res.type('text').send(`${status} - ${message}`);
  }
});

module.exports = app;
