'use strict';
const config = require('./config');
const app = require('./app');
const db = require('./db');

require('./services/content').seedIfEmpty().catch((e) => console.error('[konten] gagal mengisi konten awal:', e.message));

const server = app.listen(config.port, () => {
  console.log(`[sdbhsm] berjalan di http://localhost:${config.port} (${config.env})`);
});

function shutdown(sig) {
  console.log(`[sdbhsm] ${sig} diterima, menutup server...`);
  server.close(() => db.pool.end().then(() => process.exit(0)));
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
