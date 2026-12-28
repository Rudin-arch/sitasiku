# SitasiKu

Ruang kerja referensi akademik untuk mengelola sumber, membuat kutipan dalam teks, dan menyusun daftar pustaka APA 7 atau IEEE. Antarmuka responsif, berbahasa Indonesia dan Inggris, dengan impor DOI/PDF, RIS/BibTeX, serta ekspor Word.

## Menjalankan

```sh
npm ci
npm run dev
```

Jalankan `npm run build` untuk membuat versi produksi di `dist/`, dan `npm run preview` untuk melihat hasil build lokal.

Login Google memakai Supabase Auth dan **wajib** untuk menggunakan ruang kerja, tetapi beranda dapat dibuka tanpa login. Jalankan `supabase/workspace.sql` pada proyek Supabase sebelum mengaktifkan ruang kerja baru. Referensi, proyek, dan preferensi tersimpan otomatis per akun Google di database Supabase dengan pemeriksaan revisi agar suntingan antarperangkat tidak diam-diam menimpa data. Sesi autentikasi tetap dikelola di browser. Data lama di browser **tidak otomatis dihapus atau diatribusikan** ke akun baru: tombol **Impor data lama** meminta konfirmasi, menggabungkan data, memverifikasi hasil cloud, lalu menghapus hanya salinan browser lama; salinan dipertahankan jika verifikasi gagal atau masih diperlukan akun lain. Setiap proyek memiliki pilihan gaya sitasi dan profil daftar pustaka sendiri. Kutipan mendukung banyak referensi dan nomor halaman. Referensi dapat ditambah lewat DOI, PDF/gambar, form manual, dan impor RIS/BibTeX. Daftar pustaka dapat disalin, dicetak ke PDF, atau diekspor ke DOCX. Google Drive tetap opsional untuk cadangan manual. PDF/gambar diproses di browser; DOI kandidat dikirim ke Crossref. Periksa kembali metadata dan pedoman kampus sebelum mengumpulkan karya.

Gaya tersedia: APA 7, IEEE, Harvard (author-date), Chicago (author-date), Vancouver, AMA, MLA 9, OSCOLA, Bluebook, dan ACS. Pilihan gaya tersimpan pada setiap proyek. Format hukum menyediakan kolom yurisdiksi, pengadilan, nomor perkara, reporter, nomor peraturan, serta lembaran negara; periksa kembali aturan perkara/pengadilan dan edisi pedoman yang berlaku sebelum digunakan dalam naskah akhir. Singkatan jurnal resmi dapat diisi untuk Vancouver, AMA, dan ACS. Format di aplikasi adalah pola umum, bukan pengganti panduan institusi atau jurnal.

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
