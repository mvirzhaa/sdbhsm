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

## Fitur v2.1

- **Jawab dengan suara** — tombol mikrofon di Side A/Side B memakai Web Speech API browser (Chrome, Edge, Safari; wajib HTTPS kecuali localhost). Bahasa pengenalan mengikuti bahasa halaman (`id-ID`/`en-US`).
- **Lokasi peserta (opt-in)** — konseli memilih Izinkan/Tidak di beranda; dapat dicabut di Profil (riwayat ikut terhapus). Koordinat dibulatkan (`LOCATION_PRECISION`), dicatat paling sering tiap `LOCATION_INTERVAL_HOURS`. Admin: menu **Peta Sebaran** (`/admin/sebaran`, unduh `/admin/sebaran.csv`). API: `GET/PUT /api/v1/location/consent`, `POST /api/v1/location`, `GET /api/v1/admin/locations`.
- **Dwibahasa ID/EN** — tombol ID/EN di setiap halaman, atau `?lang=en`; pilihan disimpan di cookie `lang`. API memakai header `X-Lang: en`. Kamus ada di `src/i18n/locales/en.json`; teks pertanyaan/umpan balik Inggris disunting admin di menu Pertanyaan.
- Basis data lama: cukup jalankan ulang `npm run db:init` (skema idempoten menambah tabel `user_locations` dan kolom baru).

## Fitur v2.2

- **Konten Halaman (admin)** — menu **Konten Halaman** (`/admin/konten`) mengelola halaman evaluasi Side A, perbandingan, Muhasabah, dan Tentang: teks (`**tebal**`, `*miring*`, placeholder `{a1}`–`{a6}` untuk jawaban peserta), gambar (unggah ke `public/uploads/img`, maks 3 MB) dan video YouTube (tempel tautan), masing-masing versi Indonesia dan Inggris, urutan bebas, aktif/nonaktif, dan pratinjau. Konten awal diisi otomatis dari `database/content-seed.json` hanya jika tabel masih kosong.
- **Jawaban Alternatif dwibahasa satu baris** — kolom `answer_text_en` pada `alternative_answers`; kecocokan jawaban peserta memeriksa kedua versi. Data lama tidak diubah.
- **Semua tabel data admin** (Konseli, Konseling, Testimoni, Jawaban Alternatif, Konten, sebaran per wilayah, dan rincian card) memiliki pencarian, filter, urut kolom, pagination (10/25/50/100), serta unduhan **Excel** dan **PDF** (`?format=xlsx|pdf`) yang mengikuti pencarian/filter aktif dan memuat semua baris hasilnya. Mesin tabel di `src/lib/datatable.js` (di memori, nyaman hingga ±10 ribu baris), definisi kolom di `src/lib/tables.js`, ekspor di `src/lib/export.js` (exceljs, pdfkit, font DejaVu di `assets/fonts`).
- **Card dapat diklik** — card di Dashboard dan Peta Sebaran membuka `/admin/rincian/:key` (konseli, peserta, selesai, testimoni, peta, izin, tolak, belum) berisi tabel rinci yang dapat dicari/difilter/diunduh.
- **Tema emerald** — palet hijau emerald dengan gradasi halus di web dan aplikasi mobile.
- Basis data lama: jalankan ulang `npm run db:init`, lalu `npm install` (menambah exceljs dan pdfkit).
