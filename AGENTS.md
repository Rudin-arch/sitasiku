# Aturan proyek SitasiKu

- `PRD_Generator_Daftar_Pustaka_v2.md` adalah acuan produk; `PEDOMAN_SitasiKu.md` adalah acuan format. Pedoman kampus pengguna selalu menang.
- Tanpa database, login, framework, atau build. Hanya `public/` yang ditayangkan.
- Core tidak boleh menyentuh DOM, jaringan, atau penyimpanan. Formatter mengembalikan segmen teks, bukan HTML.
- Jangan mengarang profil kampus atau referensi; jangan menyimpan kunci API.
- Gaya sitasi yang tersedia didefinisikan di `src/citations.ts`; jangan menambah label tanpa formatter, tes, dan pemulihan preferensi yang sesuai. Istilah dibaca dari locale/profil.
- Uji DOI memakai fixture; jangan bergantung pada Crossref dalam CI.
- PDF dibuat di browser. Periksa huruf yang didukung sebelum mengunduh.
- Jalankan `npm test` sebelum menyelesaikan perubahan; jangan melemahkan pengujian untuk meloloskannya.
