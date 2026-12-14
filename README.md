# SDBHSM v2 — Bimbingan dan Konseling Islami

Penulisan ulang aplikasi permainan kartu SDBHSM dari PHP + MySQL ke **Node.js + PostgreSQL**, ditambah **aplikasi mobile** (React Native / Expo).

| Folder | Isi |
| --- | --- |
| `backend/` | Server Express 5: web konseli, panel admin, REST API `/api/v1`, skema & migrasi PostgreSQL |
| `mobile/` | Aplikasi Android/iOS (Expo SDK 58, Expo Router) untuk konseli dan admin |
| `docs/diagram/` | Use case, activity diagram, ERD, arsitektur (PNG + sumber Graphviz .dot) |

## Mulai cepat (lokal)

```bash
# 1. PostgreSQL
sudo -u postgres psql -c "CREATE USER sdbhsm WITH PASSWORD 'sdbhsm';" \
  -c "CREATE DATABASE sdbhsm OWNER sdbhsm;" -d postgres
sudo -u postgres psql -d sdbhsm -c "CREATE EXTENSION IF NOT EXISTS citext;"

# 2. Server
cd backend
cp .env.example .env          # sesuaikan DATABASE_URL & rahasia
npm install
npm run db:init               # skema + data master + admin dari .env
npm run db:demo               # (opsional) data contoh: admin/admin123, aisyah/konseli123
npm start                     # http://localhost:3000

# 3. Migrasi data sistem lama (opsional)
node scripts/migrate-from-mysql.js ../hwuyroah_sdbhsm.sql

# 4. Aplikasi mobile
cd ../mobile
cp .env.example .env          # EXPO_PUBLIC_API_URL=http://IP-komputer:3000
npm install
npx expo start                # pindai QR dengan Expo Go
```

Dokumentasi sistem (use case, kebutuhan fungsional & non-fungsional, aktor, activity diagram, kamus data, API) dan manual guide bergambar tersedia sebagai dokumen terpisah.

## Baru di versi 2.1

- Jawab 6 pertanyaan dengan **suara** (web dan mobile).
- **Lokasi peserta** (dengan persetujuan, dibulatkan ±1 km) dan **Peta Sebaran** untuk admin.
- Tampilan **bahasa Indonesia / Inggris** di web dan mobile.

Rincian ada di `backend/README.md` dan `mobile/README.md`; diagram terbaru di `docs/diagram`.
