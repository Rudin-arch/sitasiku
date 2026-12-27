# Status pekerjaan terhadap PRD §20

Proyek lokal sudah memuat situs statis, empat profil umum, mesin format APA 7/IEEE, lima jenis sumber, DOI, kutipan, daftar, penyimpanan, cadangan, salin, PDF, bantuan, pengujian unit dan e2e. Ini **belum** berarti seluruh syarat rilis terpenuhi.

## Lolos di lingkungan ini

- `npm test` dan `npm run vendor:check`.
- E2E dengan Edge yang terpasang (desktop dan emulasi HP): alur buku, validasi, dua tab, keamanan teks, DOI dengan jawaban tiruan, profil, cadangan/pulihkan, PDF, jalur salin manual, axe halaman awal dan lebar 320 px.

## Belum bisa dinyatakan selesai

- [ ] Buat repo GitHub publik, jalankan Actions, lindungi `main`, aktifkan alert, hubungkan Vercel Hobby, tetapkan alamat produksi, Deployment Check dan variabel `PRODUCTION_URL`. Mesin ini tidak memiliki `git` atau kredensial akun.
- [ ] Jalankan seluruh e2e pada browser Playwright Chrome, Firefox, WebKit dan emulasi HP di CI. Unduhan Chromium lokal gagal karena ruang drive C: tidak cukup. Edge bukan pengganti validasi browser lain.
- [ ] Lengkapi fixture dari **panduan resmi** untuk setiap kasus, dan cocokkan aturan PRD §7.6/7.12 yang masih berstatus belum pasti oleh manusia.
- [ ] Coba DOI ke Crossref asli, termasuk lima DOI jurnal Indonesia.
- [ ] Jalankan daftar periksa hasil tempel Word/Google Docs dan PDF di desktop, macOS, Android, iPhone serta cetak A4 (PRD §13.3–13.4).
- [ ] Uji pengguna minimal lima mahasiswa dari dua kampus dan ukur target PRD §14.
- [ ] Uji smoke di produksi serta prosedur rollback sebelum rilis.
- [ ] Lanjutkan pengujian mendalam: teks yang diekstrak dari PDF, batas halaman 200 referensi, variasi aksara dan URL panjang, pemeriksaan keyboard manual di perangkat nyata.

Fitur P1 dan roadmap v1.1/v2 memang ditunda sesuai PRD. Jangan menganggap hasil otomatis di satu browser sebagai bukti kesesuaian semua pedoman kampus.
