# SitasiKu

Ruang kerja referensi akademik untuk mengelola sumber, membuat kutipan dalam teks, dan menyusun daftar pustaka APA 7 atau IEEE. Antarmuka responsif, berbahasa Indonesia dan Inggris, dengan impor DOI/PDF, RIS/BibTeX, serta ekspor Word.

## Menjalankan

```sh
npm ci
npm run dev
```

Jalankan `npm run build` untuk membuat versi produksi di `dist/`, dan `npm run preview` untuk melihat hasil build lokal.

Login Google memakai Supabase Auth dan **wajib** untuk menggunakan ruang kerja. Sebelum menerbitkan versi ini, jalankan `supabase/workspace.sql` sekali melalui SQL Editor proyek Supabase, lalu pastikan tabel, RPC, dan kebijakan RLS tersedia. Referensi, proyek, dan preferensi tersimpan otomatis per akun Google di database Supabase dengan pemeriksaan revisi agar suntingan antarperangkat tidak diam-diam menimpa data. Sesi autentikasi tetap dikelola oleh Supabase Auth di browser. Data referensi dan proyek lama di browser **tidak otomatis dihapus atau diatribusikan** ke akun baru: tombol **Impor data lama** meminta konfirmasi, menggabungkan data, memverifikasi hasil cloud, lalu menghapus hanya salinan browser lama. Jika verifikasi atau jaringan gagal, salinan browser dipertahankan; referensi lama juga dipertahankan bila masih ada proyek akun lain di browser ini yang belum dimigrasi. Setiap proyek memiliki gaya APA 7/IEEE dan profil tata letak daftar pustaka sendiri. Kutipan mendukung banyak referensi dan nomor halaman. Referensi dapat ditambah lewat DOI, PDF/gambar, form manual, dan impor RIS/BibTeX; duplikat diperingatkan. Daftar pustaka dapat disalin, dicetak ke PDF, atau diekspor sebagai DOCX. Google Drive tetap opsional untuk cadangan manual, bukan penyimpanan utama. PDF/gambar diproses di browser (PDF.js/Tesseract.js), DOI kandidat dikirim ke Crossref, dan metadata harus ditinjau sebelum disimpan. Periksa kembali metadata dan pedoman kampus sebelum mengumpulkan karya.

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
6. Aktifkan Google Drive API pada proyek Google Cloud yang sama. Tambahkan scope non-sensitive `https://www.googleapis.com/auth/drive.file` dan `https://www.googleapis.com/auth/drive.appdata` ke OAuth consent screen; selama aplikasi berstatus Testing, tambahkan akun penguji di Audience. Sebelum dipakai publik, lengkapi Branding dan terbitkan aplikasi. Izin Drive diminta saat pengguna pertama kali memilih cadangan/pemulihan; token provider tidak disimpan dalam kode atau environment variable.

Jangan menaruh Google Client Secret, database password, atau Supabase `service_role` key di frontend, GitHub, atau file environment yang dikomit. Frontend hanya memakai publishable/anon key.
