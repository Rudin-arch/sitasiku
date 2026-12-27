# SitasiKu

Generator daftar pustaka APA 7 dan IEEE untuk mahasiswa, dengan istilah Indonesia/Inggris, profil umum, peraturan perundang-undangan, kutipan dalam teks, pencarian DOI, cadangan JSON, salin ke Word, dan PDF.

**Pedoman kampus selalu lebih utama.** Aplikasi ini tidak memverifikasi isi atau status hukum sumber yang dimasukkan.

## Menjalankan

```sh
npm install
npm run dev
```

Buka `http://localhost:4173`. Data hanya ada di `localStorage` browser ini; gunakan tombol **Unduh cadangan** secara berkala. DOI dikirim ke Crossref hanya ketika pengguna menekan Cari. Tidak ada login, database, iklan, atau analitik.

## Pengujian

```sh
npm test
npm run vendor:check
npx playwright install
npm run test:e2e
```

Jika unduhan browser Playwright tidak memungkinkan dan Edge sudah terpasang di Windows, `USE_SYSTEM_EDGE=1 npx playwright test --project=chrome` (di PowerShell: `$env:USE_SYSTEM_EDGE='1'; npx playwright test --project=chrome`). Ini **tidak** menggantikan uji lintas browser.

## Struktur dan rilis

- `public/`: seluruh situs statis, termasuk pustaka PDF dan huruf lokal.
- `public/js/core/`: fungsi format murni yang menghasilkan segmen `{text, italic}`.
- `public/js/io/`: penyimpanan, Crossref, Word, PDF.
- `tests/`: pengujian format dan alur utama.
- `PRD_Generator_Daftar_Pustaka_v2.md`, `PEDOMAN_SitasiKu.md`: acuan.

`vercel.json` menayangkan hanya `public/` dan memasang header keamanan. Untuk penerbitan, hubungkan repo publik ke Vercel Hobby. Pengaturan GitHub/Vercel, uji Word dan PDF di perangkat nyata, 5 peserta, serta verifikasi aturan sitasi yang ditandai belum pasti dalam PRD **belum dilakukan** di lingkungan lokal. Jangan menyatakan v1 siap rilis sampai semua gerbang pada PRD §20.3 diperiksa.

## Vendor dan lisensi

`npm run vendor` menyalin jsPDF dari `node_modules` ke `public/vendor/`; CI memeriksa kesesuaiannya. Huruf `SitasiKu Serif` adalah subset dari Liberation Serif 2.1.5 yang diganti nama sesuai SIL OFL. Untuk membuat ulang: pasang `fonttools` dan jalankan `python scripts/subset-fonts.py PATH_KE_TTF_LIBERATION_SERIF`. Lisensi lengkap ada di `public/vendor/LICENSES.txt`. Kode aplikasi: MIT (`LICENSE`).
