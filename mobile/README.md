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
