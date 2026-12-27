# SitasiKu

Ruang kerja referensi akademik untuk mengelola sumber, membuat kutipan dalam teks, dan menyusun daftar pustaka APA 7 atau IEEE. Antarmuka responsif, berbahasa Indonesia dan Inggris, dengan pencarian metadata DOI melalui Crossref.

## Menjalankan

```sh
npm ci
npm run dev
```

Jalankan `npm run build` untuk membuat versi produksi di `dist/`, dan `npm run preview` untuk melihat hasil build lokal.

Login Google memakai Supabase Auth. Referensi dan preferensi tetap disimpan di browser pengguna; login tidak menyinkronkan data ke database atau Google Drive. Metadata DOI hanya diminta dari Crossref ketika pengguna memulai pencarian. Periksa kembali metadata dan pedoman kampus sebelum mengumpulkan karya.

## Pemeriksaan

```sh
npm run typecheck
npm run build
```

## Deploy

Proyek menggunakan Vite dan konfigurasi `vercel.json` untuk build produksi ke `dist/`. Perubahan pada branch `main` akan memicu deployment Vercel bila integrasi GitHub proyek masih aktif.

## Konfigurasi Google OAuth

1. Buat proyek Supabase dan aktifkan **Authentication → Sign In / Providers → Google**.
2. Buat OAuth Web Client di Google Cloud. Tambahkan callback URL Supabase yang tampil di halaman provider sebagai **Authorized redirect URI**, lalu masukkan Client ID dan Client Secret ke pengaturan provider Google di Supabase.
3. Di Supabase **Authentication → URL Configuration**, isi Site URL `https://sitasiku.vercel.app` dan allow-list `https://sitasiku.vercel.app/**` serta `http://localhost:5173/**`.
4. Tambahkan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY` pada environment variables Vercel untuk Preview dan Production, lalu redeploy.
5. Untuk pengembangan lokal, salin `.env.example` menjadi `.env.local` dan isi URL serta publishable key.

Jangan menaruh Google Client Secret, database password, atau Supabase `service_role` key di frontend, GitHub, atau file environment yang dikomit. Frontend hanya memakai publishable/anon key.
