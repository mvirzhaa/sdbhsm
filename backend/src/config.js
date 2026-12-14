'use strict';
require('dotenv').config({ quiet: true });

function required(name, fallback) {
  const v = process.env[name] ?? fallback;
  if (v === undefined || v === '') throw new Error(`Variabel lingkungan ${name} belum diatur (lihat .env.example)`);
  return v;
}

const env = process.env.NODE_ENV || 'development';
const rawBasePath = (process.env.BASE_PATH || '').trim().replace(/\/+$/, '');
const basePath = rawBasePath && rawBasePath !== '/' ? (rawBasePath.startsWith('/') ? rawBasePath : `/${rawBasePath}`) : '';

const config = {
  env,
  isProd: env === 'production',
  port: Number(process.env.PORT || 3000),
  basePath,
  appName: process.env.APP_NAME || 'SDBHSM',
  databaseUrl: required('DATABASE_URL', env === 'production' ? undefined : 'postgres://sdbhsm:sdbhsm@localhost:5432/sdbhsm'),
  dbSsl: process.env.DB_SSL === 'true',
  sessionSecret: required('SESSION_SECRET', env === 'production' ? undefined : 'dev-session-secret-ganti-di-produksi'),
  jwtSecret: required('JWT_SECRET', env === 'production' ? undefined : 'dev-jwt-secret-ganti-di-produksi'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigins: (process.env.CORS_ORIGINS || '*').split(',').map((s) => s.trim()),
  trustProxy: process.env.TRUST_PROXY === 'true',
  pageSize: Number(process.env.PAGE_SIZE || 10),
};

module.exports = config;
