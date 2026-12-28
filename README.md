# SitasiKu

Ruang kerja referensi akademik untuk mengelola sumber, membuat kutipan dalam teks, dan menyusun daftar pustaka APA 7 atau IEEE. Antarmuka responsif, berbahasa Indonesia dan Inggris, dengan impor DOI/PDF, RIS/BibTeX, serta ekspor Word.

## Menjalankan

```sh
npm ci
npm run dev
```

Jalankan `npm run build` untuk membuat versi produksi di `dist/`, dan `npm run preview` untuk melihat hasil build lokal.

Login Google memakai Supabase Auth. Referensi dan preferensi tetap disimpan di browser pengguna. Fitur **Proyek Saya** hanya tersedia saat login; setiap proyek memiliki pilihan gaya APA 7/IEEE dan profil tata letak daftar pustaka sendiri, sementara referensinya tetap berada di koleksi utama. Tombol **Sinkronkan dengan Drive** secara manual menggabungkan proyek, keanggotaan, dan metadata referensi lintas perangkat melalui **Drive Saya/SitasiKu/sitasiku-projects.json** serta cadangan referensi; konflik referensi meminta konfirmasi. Tidak ada sinkronisasi otomatis. Daftar pustaka dan kutipan dapat difilter berdasarkan proyek; kutipan dapat menggabungkan beberapa sumber dan nomor halaman. Referensi dapat ditambah melalui DOI, PDF/gambar, atau form manual. Koleksi mendukung impor RIS/BibTeX dan kemungkinan duplikat ditandai sebelum penyimpanan. Daftar pustaka dapat disalin, dicetak sebagai PDF, atau diekspor sebagai DOCX. Di Pengaturan, pengguna dapat memberi izin `drive.file` dan `drive.appdata` secara terpisah lalu menggabungkan referensi dan menyimpan atau mengambil cadangan manual dari **Drive Saya/SitasiKu/sitasiku-references.json**. `drive.appdata` hanya dipakai untuk membaca cadangan lama yang tersembunyi; saat penyimpanan berikutnya, cadangan baru dibuat di folder terlihat tanpa menghapus cadangan lama. Referensi dengan ID sama tetapi isi berbeda dipertahankan sebagai dua salinan; nomor IEEE baru diberi nomor unik. Penghapusan tidak disinkronkan. Akses Drive yang kedaluwarsa meminta ulang OAuth lalu melanjutkan tindakan yang dimulai pengguna (maksimal satu percobaan ulang); token Google tidak disimpan di kode. Tidak ada sinkronisasi referensi otomatis ataupun database referensi. Pencarian DOI manual dan deteksi DOI dari PDF/gambar memakai Crossref. Dokumen diproses di browser (PDF teks dengan PDF.js, gambar dengan OCR Tesseract.js); hanya DOI kandidat yang dikirim ke Crossref dan referensi hanya ditambahkan setelah pengguna meninjau/mengonfirmasi. File dibatasi 20 MB dan format hanya PDF/gambar. Periksa kembali metadata dan pedoman kampus sebelum mengumpulkan karya.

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
