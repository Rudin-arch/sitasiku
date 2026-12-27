# SitasiKu

Ruang kerja referensi akademik untuk mengelola sumber, membuat kutipan dalam teks, dan menyusun daftar pustaka APA 7 atau IEEE. Antarmuka responsif, berbahasa Indonesia dan Inggris, dengan pencarian metadata DOI melalui Crossref.

## Menjalankan

```sh
npm ci
npm run dev
```

Jalankan `npm run build` untuk membuat versi produksi di `dist/`, dan `npm run preview` untuk melihat hasil build lokal.

Referensi disimpan di penyimpanan browser perangkat pengguna. Panel Google/Drive pada UI saat ini hanya simulasi; autentikasi Google dan sinkronisasi Drive sungguhan belum diintegrasikan. Metadata DOI hanya diminta dari Crossref ketika pengguna memulai pencarian. Periksa kembali metadata dan pedoman kampus sebelum mengumpulkan karya.

## Pemeriksaan

```sh
npm run typecheck
npm run build
```

## Deploy

Proyek menggunakan Vite dan konfigurasi `vercel.json` untuk build produksi ke `dist/`. Perubahan pada branch `main` akan memicu deployment Vercel bila integrasi GitHub proyek masih aktif.
