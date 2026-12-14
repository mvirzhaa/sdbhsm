# SDBHSM v2 — Backend (Node.js + PostgreSQL)

## Perintah
| Perintah | Fungsi |
| --- | --- |
| `npm start` | Menjalankan server (`PORT`, default 3000) |
| `npm run dev` | Mode pengembangan (auto reload) |
| `npm run db:init` | Membuat skema (`database/schema.sql`), data master (`database/seed.sql`), akun admin dari `.env` |
| `npm run db:demo` | Data contoh fiktif — **menghapus data**, jangan di produksi |
| `npm run db:migrate-mysql -- <dump.sql>` | Impor data dari dump MySQL sistem lama |
| `npm test` | Uji unit; uji API berjalan bila `TEST_DATABASE_URL` diisi (DB berisi data master) |

## Struktur
- `src/app.js` — Express: Helmet/CSP, sesi PostgreSQL, CSRF, rute
- `src/routes/web.js` — halaman konseli; `src/routes/admin.js` — panel admin; `src/routes/api.js` — REST API JWT
- `src/services/` — logika bisnis (dipakai web & API)
- `src/content/evaluation.js` — teks evaluasi Side A & Muhasabah
- `views/` — template EJS; `public/` — CSS/JS/gambar, pustaka Bootstrap & Chart.js lokal

## Produksi
Isi `NODE_ENV=production`, rahasia acak di `.env`, jalankan dengan PM2 di belakang Nginx + HTTPS (`TRUST_PROXY=true`).
