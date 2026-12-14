# SDBHSM v2 — Aplikasi Mobile (Expo SDK 58)

```bash
cp .env.example .env   # EXPO_PUBLIC_API_URL=alamat server backend
npm install
npx expo start         # uji dengan Expo Go
npx eas-cli@latest build -p android --profile preview   # buat APK
```

- Rute (Expo Router) di `src/app/`: `login`, `register`, `(tabs)/` (Beranda, Konseling, Testimoni, Akun), `side-a/[seq]`, `evaluasi`, `side-b/[seq]`, `profil-edit`, `admin/*`.
- `src/lib/api.js` — klien REST API; token JWT disimpan di `expo-secure-store`.
- `src/components/ui.js` — komponen tampilan (warna kartu S-D-B-H-S-M).

## Fitur v2.1

- **Jawab dengan suara** memakai `expo-speech-recognition` (modul native). Fitur ini hanya aktif pada build EAS/development build (`eas build -p android`); di Expo Go tombol mikrofon disembunyikan dan pengguna dapat memakai mikrofon keyboard. Pengenalan suara diproses oleh layanan Google (Android) / Apple (iOS).
- **Lokasi** memakai `expo-location`; dikirim hanya setelah konseli menekan Izinkan. Nama kota diisi oleh geocoder perangkat.
- **Bahasa ID/EN**: tombol di halaman Masuk dan menu Akun; disimpan di SecureStore dan dikirim ke API lewat header `X-Lang`.
- Admin: Panel Admin → **Sebaran Lokasi**.
