# PRD: SitasiKu

*Generator daftar pustaka untuk mahasiswa*

| | |
|---|---|
| **Nama produk** | SitasiKu |
| **Versi dokumen** | 4.1 (draf untuk ditinjau) |
| **Tanggal** | 26 Desember 2026 |
| **Pemilik** | rudin |
| **Menggantikan** | PRD 23 Desember 2026 |
| **Dokumen pendamping** | `PEDOMAN_SitasiKu.md`: aturan skripsi dan daftar pustaka, serta empat profil bawaan |
| **Lingkup rinci** | v1. Versi lain ditulis secukupnya di bagian 15 |

**Cara membaca:** bagian 1–4 untuk semua orang, bagian 5–10 dan 18–20 untuk pengembang, bagian 11–13 untuk penguji. **Mau langsung membangun? Mulai dari bagian 20.** Keputusan yang masih terbuka ada di bagian 17.

## Daftar isi

1. [Ringkasan](#1-ringkasan)
2. [Perubahan dari PRD sebelumnya](#2-perubahan-dari-prd-sebelumnya)
3. [Pengguna dan alur](#3-pengguna-dan-alur)
4. [Lingkup v1](#4-lingkup-v1)
5. [Kebutuhan fungsional](#5-kebutuhan-fungsional)
6. [Isian per jenis sumber](#6-isian-per-jenis-sumber)
7. [Aturan format](#7-aturan-format)
8. [Arsitektur](#8-arsitektur)
9. [Model data dan penyimpanan](#9-model-data-dan-penyimpanan)
10. [Keluaran: Word dan PDF](#10-keluaran-word-dan-pdf)
11. [Kebutuhan non-fungsional](#11-kebutuhan-non-fungsional)
12. [Teks antarmuka dan kondisi khusus](#12-teks-antarmuka-dan-kondisi-khusus)
13. [Strategi pengujian](#13-strategi-pengujian)
14. [Ukuran keberhasilan](#14-ukuran-keberhasilan)
15. [Roadmap](#15-roadmap)
16. [Risiko](#16-risiko)
17. [Keputusan terbuka](#17-keputusan-terbuka)
18. [Deploy: GitHub dan Vercel](#18-deploy-github-dan-vercel)
19. [Database: Supabase](#19-database-supabase)
20. [Panduan pengerjaan](#20-panduan-pengerjaan)
21. [Rujukan](#21-rujukan)
22. [Lampiran A: paket gaya tambahan, ditunda](#lampiran-a-paket-gaya-tambahan-ditunda)

---

## 1. Ringkasan

**SitasiKu** adalah web gratis dan open source yang membantu mahasiswa menyusun daftar pustaka, lalu menyalinnya ke Word atau mengunduhnya sebagai PDF. Hasilnya mengikuti pedoman kampus, bukan hanya aturan internasional.

**Posisi:** *daftar pustaka sesuai pedoman kampus Indonesia, gratis dan terbuka.*

**Masalah.** Menyusun referensi secara manual memakan waktu, dan urutan, tanda baca, serta huruf miring mudah keliru.

**Tujuan**

- Pengguna bisa membuat referensi pertama tanpa login atau panduan.
- Hasil format konsisten dan tetap rapi saat ditempel ke Word maupun diunduh sebagai PDF.
- Biaya nol dari awal sampai dipakai, dengan kode publik di GitHub dan web di Vercel.
- Setiap perubahan yang lolos uji otomatis tayang tanpa langkah manual.

**Prinsip saat harus memilih**

1. **Benar lebih penting daripada lengkap.** Lebih baik mendukung empat jenis sumber dengan tepat daripada sepuluh dengan ragu.
2. **Beri tahu, jangan menebak.** Data yang kurang atau meragukan ditandai, bukan diisi diam-diam.
3. **Data milik pengguna.** Data tersimpan di browser dan selalu bisa dibawa keluar.

**Bukan tujuan:** menggantikan Zotero atau Mendeley, memeriksa plagiarisme, atau menjamin kesesuaian dengan pedoman setiap kampus.

### Pembeda dari alat yang sudah ada

Hasil pengecekan 26 Desember 2026 dari halaman tiap alat, belum dari pemakaian langsung.

| Alat | Kekuatan | Celah untuk SitasiKu |
|---|---|---|
| ZoteroBib [R30] | Isi otomatis, 10.000+ gaya, gratis tanpa iklan | Tidak ditujukan khusus untuk pedoman kampus Indonesia |
| MyBib [R31] | Isi otomatis, 9.000+ gaya, unduh ke Word | Sama seperti di atas |
| Skripsita [R32] | APA 7 gratis dengan istilah Indonesia, format banyak kampus | Fitur lengkapnya berbayar dan perlu login |
| Sitasi, b3n3d1ck [R33] | Isi otomatis DOI, ISBN, dan OJS, istilah Indonesia, kutipan dalam teks | Peraturan dan profil kampus masih berupa rencana |

**Yang harus terasa beda di v1:**

1. **Profil pedoman** yang sumbernya bisa diperiksa siapa pun dan bisa disesuaikan pengguna dengan aturan kampusnya.
2. **Peraturan perundang-undangan** sebagai jenis sumber tersendiri.
3. **Jujur soal kekurangan data:** entri yang belum lengkap atau meragukan selalu ditandai.
4. **PDF dengan ukuran dan margin skripsi Indonesia.**

Profil umum saja belum cukup sebagai pembeda jangka panjang. Kekuatan utamanya baru lengkap setelah ada profil kampus tertentu di v1.1.

Isi otomatis DOI, istilah Indonesia, dan kutipan dalam teks **bukan pembeda**, melainkan syarat supaya layak dibandingkan. SitasiKu tidak bersaing pada jumlah gaya.

Karena ada proyek bernama mirip, tampilkan nama **SitasiKu** secara utuh dan jangan menyingkatnya menjadi "Sitasi".

## 2. Perubahan dari PRD sebelumnya

| Topik | Sebelumnya | Sekarang | Alasan |
|---|---|---|---|
| Cadangan `.json` | v2 | **v1** | Safari dapat menghapus penyimpanan situs setelah 7 hari pemakaian browser tanpa interaksi dengan situs itu [R8]. Skripsi dikerjakan berbulan-bulan, jadi risikonya nyata sejak hari pertama |
| Ganti format | "Tanpa isi ulang" | Tanpa isi ulang **untuk data yang sudah ada**, dengan tanda bila format baru butuh data tambahan | IEEE memakai kota penerbit dan tanggal akses, sedangkan APA 7 umumnya tidak |
| Nama penulis | Belum dirinci | Tiga tipe: orang, satu nama, lembaga | Banyak nama Indonesia hanya satu kata atau tanpa nama keluarga |
| Penulis dan tahun sama | Belum dibahas | Akhiran `2021a`, `2021b` otomatis di APA | Bagian dari aturan APA |
| Hasil format | Belum dirinci | Potongan teks bertanda miring, bukan string HTML | Satu sumber untuk pratinjau dan salinan, sekaligus mencegah XSS |
| Isi otomatis DOI | v2 | **v1** | Pesaing gratis sudah punya; tanpa ini SitasiKu lebih lambat dipakai |
| Istilah Indonesia | Belum ada | **v1, menjadi bawaan** | Lazim diminta kampus |
| Kutipan dalam teks | v2 | **v1** | Selalu dibutuhkan bersama daftar pustaka |
| Peraturan perundang-undangan | Belum ada | **v1** | Sumber umum di Indonesia dan belum terlayani baik |
| Profil pedoman | Belum ada | **v1: empat profil umum** yang bisa disesuaikan. Profil kampus tertentu menyusul | Semua tahap bisa dikerjakan tanpa menunggu pedoman satu kampus |
| Harvard, Chicago, MLA, Vancouver | v4 lewat CSL | **Ditunda**, rancangan di Lampiran A | Pesaing jauh di depan dalam jumlah gaya |
| Unduh PDF | Tidak ada | **Masuk v1** | Pengguna bisa langsung mencetak atau mengirim hasil tanpa Word |
| Hosting | GitHub Pages | **Vercel**, terhubung ke GitHub | Ada pratinjau untuk tiap pull request, header keamanan, dan fungsi server gratis bila kelak dibutuhkan |
| Database | Tidak ada | **Ditunda.** Rancangan Supabase disimpan di bagian 19 | v1 tidak membutuhkannya |
| Gaya lewat CSL | Direncanakan di v4 | Ditunda, dan perlu keputusan lisensi lebih dulu | citeproc-js berlisensi CPAL/AGPL, sedangkan proyek ini MIT [R7] |

Hal lain dari PRD lama tetap berlaku.

## 3. Pengguna dan alur

### Pengguna

| Pengguna | Situasi | Yang paling dibutuhkan |
|---|---|---|
| **Mahasiswa makalah** (utama) | 5–10 sumber, tenggat dekat, sering memakai HP | Cepat dan tanpa belajar dulu |
| **Mahasiswa skripsi** (utama) | Puluhan sumber selama berbulan-bulan | Data tidak hilang dan mudah diedit |
| **Mahasiswa teknik** (utama) | Memakai IEEE, urutan mengikuti kutipan | Nomor mudah diatur ulang |
| **Kontributor** (sekunder) | Menemukan format keliru | Aturan dan contoh uji mudah ditemukan |

Ini asumsi awal, belum hasil wawancara. Perlu dicek saat uji pengguna (bagian 14).

### Alur utama

```mermaid
flowchart TD
    A[Buka web] --> B{Ada daftar tersimpan?}
    B -- Tidak --> C[Form kosong dan petunjuk]
    B -- Ya --> D[Daftar tampil]
    C --> E[Pilih kampus atau gaya]
    D --> E
    E --> E1{Punya DOI?}
    E1 -- Ya --> E2[Tempel DOI, Cari]
    E1 -- Tidak --> F[Isi data, pratinjau berubah]
    E2 --> F
    F --> G[Simpan]
    G --> H{Data wajib lengkap?}
    H -- Tidak --> F
    H -- Ya --> I{Mirip referensi lain?}
    I -- Ya --> J[Peringatan: batal atau lanjut]
    J -- Batal --> F
    J -- Lanjut --> K[Masuk ke daftar]
    I -- Tidak --> K
    K --> L{Tambah sumber lagi?}
    L -- Ya --> E
    L -- Tidak --> M{Keluaran}
    K --> Q[Salin kutipan dalam teks]
    M -- Salin semua --> N[Tempel di Word]
    M -- Unduh PDF --> O[File PDF]
    N --> P[Cek pedoman kampus]
    O --> P
```

## 4. Lingkup v1

**Prioritas:** P0 wajib untuk rilis. P1 dikerjakan setelah semua P0 lolos dan tidak menahan rilis.

| P0 | P1 |
|---|---|
| Buku, jurnal, website, skripsi/tesis/disertasi, peraturan | Simpan draf form otomatis |
| APA 7 dan IEEE | Buku dengan editor |
| Empat profil umum yang bisa disesuaikan | Salin satu referensi |
| Isi otomatis dari DOI | Mode gelap |
| Istilah Indonesia dan Inggris | Gabungkan beberapa kutipan |
| Kutipan dalam teks | |
| Pratinjau langsung dan validasi | |
| Tambah, edit, hapus | |
| Urutan otomatis (APA) dan manual (IEEE) | |
| Peringatan referensi ganda | |
| Simpan di browser | |
| Cadangkan dan pulihkan `.json` | |
| Salin semua dengan huruf miring | |
| Unduh PDF | |

**Di luar v1:** login, sinkronisasi antarperangkat, isi otomatis dari ISBN atau tautan jurnal, prosiding, bab buku, `.docx`, `.bib`, `.ris`, beberapa daftar terpisah, dan gaya selain APA 7 dan IEEE.

Lingkup ini lebih besar dari MVP semula. Bila waktu mepet, yang dikurangi adalah pengaturan PDF (F-28), bukan lima fitur yang baru dimajukan.

## 5. Kebutuhan fungsional

Kolom "Selesai jika" adalah kriteria penerimaan. ID dipakai di issue dan nama tes.

### Input

| ID | P | Kebutuhan | Selesai jika |
|---|---|---|---|
| F-01 | P0 | Pilih format | Pilihan APA 7/IEEE tersimpan dan dipakai lagi saat web dibuka |
| F-02 | P0 | Pilih jenis sumber | Isian berganti sesuai bagian 6. Nilai pada isian yang sama (judul, penulis, tahun) tidak hilang |
| F-03 | P0 | Banyak penulis | Penulis bisa ditambah, dihapus, dan diubah urutannya, dengan tipe orang, satu nama, atau lembaga |
| F-04 | P0 | Pratinjau langsung | Pratinjau berubah saat mengetik. Data wajib yang kosong tampil sebagai penanda, misalnya `[tahun]` |
| F-05 | P0 | Validasi | Simpan ditolak bila ada data wajib kosong. Isian ditandai, pesan muncul di dekatnya, dan fokus pindah ke isian bermasalah pertama |
| F-06 | P0 | Normalisasi | Spasi berlebih dirapikan, DOI diubah ke bentuk baku, dan tanda hubung pada rentang halaman menjadi en dash |
| F-07 | P1 | Draf form | Isian yang belum disimpan kembali setelah halaman dimuat ulang |

### Isi otomatis DOI

| ID | P | Kebutuhan | Selesai jika |
|---|---|---|---|
| F-40 | P0 | Cari DOI | Semua bentuk masukan di 7.11 dikenali, dan form terisi dari Crossref |
| F-41 | P0 | Tidak menimpa diam-diam | Form yang sudah terisi hanya ditimpa setelah pengguna setuju |
| F-42 | P0 | Kegagalan tertangani | Setiap keadaan pada tabel 7.11 punya pesan, dan input manual selalu tetap bisa dipakai |

### Istilah dan profil pedoman

| ID | P | Kebutuhan | Selesai jika |
|---|---|---|---|
| F-43 | P0 | Bahasa istilah | Pilihan Indonesia/Inggris mengubah seluruh daftar, kutipan, dan PDF. Pilihan diingat |
| F-44 | P0 | Pilih profil | Memilih profil menerapkan gaya dasar, istilah, pola peraturan, judul daftar, dan pengaturan PDF sekaligus |
| F-45 | P0 | Asal-usul profil | Nama pedoman, tahun, tautan, tanggal pemeriksaan, dan daftar perbedaan dari gaya dasar bisa dilihat |
| F-46 | P0 | Empat profil umum | Semua contoh di `PEDOMAN_SitasiKu.md` bagian 4 dan 5 lolos. *Umum Indonesia (APA 7)* menjadi bawaan |
| F-54 | P0 | Sesuaikan profil | Pengguna bisa mengubah pilihan di 7.10, hasilnya tersimpan sebagai "Profil saya", ikut cadangan `.json`, dan bisa dikembalikan ke bawaan |
| F-47 | P0 | Tanpa profil | Pengguna tetap bisa memakai APA 7 atau IEEE tanpa profil, dan ada tautan untuk mengusulkan kampusnya |

### Kutipan dalam teks

| ID | P | Kebutuhan | Selesai jika |
|---|---|---|---|
| F-48 | P0 | Salin kutipan | Bentuk dalam kurung dan naratif sesuai 7.8, dengan halaman atau pasal opsional |
| F-49 | P0 | Kutipan ambigu | Peringatan muncul bila dua entri menghasilkan kutipan yang sama |
| F-50 | P0 | Kutipan berubah | Pemberitahuan muncul bila kutipan yang pernah disalin menjadi berbeda |
| F-51 | P1 | Gabungkan kutipan | Beberapa entri menjadi `(A, 2020; B, 2021)` atau `[1], [3]` |

### Peraturan perundang-undangan

| ID | P | Kebutuhan | Selesai jika |
|---|---|---|---|
| F-52 | P0 | Form peraturan | Isian menyesuaikan jenis menurut 7.9, dan nama lengkap disusun otomatis |
| F-53 | P0 | Format dan urutan | Contoh P-01 sampai P-04 lolos, dan Nomor 9 mendahului Nomor 12 pada tahun yang sama |

### Daftar

| ID | P | Kebutuhan | Selesai jika |
|---|---|---|---|
| F-10 | P0 | Edit | Form terisi data lama. Simpan memperbarui entri yang sama tanpa mengubah nomor IEEE. Ada tombol Batal |
| F-11 | P0 | Hapus | Muncul konfirmasi yang menyebut judul. Setelah dihapus, nomor dan akhiran tahun dihitung ulang |
| F-12 | P0 | Urutan APA | Mengikuti bagian 7.3 dan tidak bisa digeser manual |
| F-13 | P0 | Urutan IEEE | Bisa diatur dengan tombol naik/turun atau mengetik nomor. Geser (*drag*) boleh ada, tetapi bukan satu-satunya cara |
| F-14 | P0 | Ganti format | Seluruh daftar berubah. Urutan kutipan yang pernah diatur tetap tersimpan saat pindah ke APA lalu kembali |
| F-15 | P0 | Tanda belum lengkap | Setelah ganti format, entri yang kekurangan data diberi tanda beserta nama isiannya. Entri tetap bisa disalin |
| F-16 | P0 | Referensi ganda | Peringatan muncul sesuai aturan di bawah. Pengguna memilih batal atau tetap simpan |

**Aturan referensi ganda.** Dua entri dianggap ganda jika salah satu terpenuhi:

1. DOI sama setelah dinormalisasi.
2. ISBN sama setelah tanda hubung dibuang.
3. Judul (huruf kecil, tanpa tanda baca), tahun, dan nama belakang penulis pertama sama.
4. Untuk peraturan: jenis, lembaga, nomor, dan tahun sama.

Entri yang sedang diedit tidak dibandingkan dengan dirinya sendiri.

### Simpan dan keluaran

| ID | P | Kebutuhan | Selesai jika |
|---|---|---|---|
| F-20 | P0 | Simpan otomatis | Daftar tetap ada setelah halaman dimuat ulang |
| F-21 | P0 | Dua tab terbuka | Perubahan di satu tab muncul di tab lain dan tidak saling menimpa |
| F-22 | P0 | Cadangkan | Mengunduh `sitasiku-cadangan-YYYY-MM-DD.json` berisi seluruh data |
| F-23 | P0 | Pulihkan | File diperiksa dulu. Pengguna memilih **Gabungkan** atau **Ganti semua**. File rusak ditolak tanpa mengubah data |
| F-24 | P0 | Salin semua | Lolos pengujian Word di bagian 13.3 |
| F-25 | P0 | Salin manual | Bila akses clipboard gagal, teks berformat ditampilkan dan sudah terpilih |
| F-26 | P1 | Salin satu entri | Ada tombol di tiap entri |
| F-27 | P0 | Unduh PDF | Satu tombol mengunduh `sitasiku-daftar-pustaka-YYYY-MM-DD.pdf` berisi seluruh daftar dalam gaya dan urutan yang sedang dipakai. Isinya sama dengan pratinjau dan lolos 13.4 |
| F-28 | P0 | Pengaturan PDF | Ukuran kertas, margin, ukuran huruf, spasi, judul, dan nomor halaman bisa diubah sesuai 10.2, dan pilihannya diingat |
| F-29 | P0 | PDF gagal atau aksara tidak didukung | Pesan jelas muncul dan pengguna ditawari jalur cetak browser. Tidak pernah menghasilkan PDF dengan huruf hilang tanpa peringatan |

## 6. Isian per jenis sumber

Isian untuk peraturan perundang-undangan ada di 7.9.

**W** = wajib. **S** = disarankan: boleh kosong, tetapi diberi tanda. **O** = opsional. **–** = tidak dipakai di hasil, tetapi nilainya tetap disimpan.

| Isian | Buku APA | Buku IEEE | Jurnal APA | Jurnal IEEE | Web APA | Web IEEE | Tesis APA | Tesis IEEE |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| Penulis | S | S | S | S | S | S | W | W |
| Judul | W | W | W | W | W | W | W | W |
| Tahun | W* | W* | W* | W* | W* | O | W* | W* |
| Bulan | – | – | – | S | O | – | – | – |
| Tanggal | – | – | – | – | O | – | – | – |
| Edisi | O | O | | | | | | |
| Penerbit | W | W | | | | | | |
| Kota dan negara penerbit | – | S | | | | | | |
| ISBN (hanya untuk cek ganda) | – | – | | | | | | |
| Nama jurnal | | | W | W | | | | |
| Singkatan jurnal | | | – | S | | | | |
| Volume | | | S | S | | | | |
| Nomor terbitan | | | O | O | | | | |
| Halaman atau nomor artikel | | | S | S | | | | |
| DOI | O | O | S | S | | | | |
| URL | O | O | O | O | W | W | O | O |
| Nama situs | | | | | W | W | | |
| Tanggal akses | | | | | O | W | | |
| Jenis karya (skripsi/tesis/disertasi) | | | | | | | W | W |
| Universitas | | | | | | | W | W |
| Departemen | | | | | | | – | S |
| Kota dan negara universitas | | | | | | | – | S |
| Nama repositori | | | | | | | S** | – |

\* Bisa diganti dengan mencentang **Tanpa tahun**, supaya tahun yang lupa diisi tidak diam-diam menjadi `n.d.`.

\*\* Disarankan hanya bila URL diisi.

**Validasi nilai**

| Isian | Aturan |
|---|---|
| Tahun | Empat angka. Lebih dari tahun depan: beri peringatan, jangan tolak |
| DOI | Diawali `10.`. Awalan `https://doi.org/`, `http://dx.doi.org/`, dan `doi:` dibuang sebelum disimpan |
| URL | Hanya `http://` atau `https://` |
| ISBN | 10 atau 13 karakter dengan digit pemeriksa benar. Bila salah, beri peringatan |
| Tanggal akses | Terisi hari ini untuk website, bisa diubah |
| Judul | Bila seluruhnya huruf kapital, tampilkan saran perbaikan |

## 7. Aturan format

> Bila dokumen ini berbeda dari panduan resmi, panduan resmi yang berlaku. Lihat status verifikasi di 7.6.

### 7.1 Nama penulis

| Tipe | Masukan | APA 7 | IEEE |
|---|---|---|---|
| Orang | Depan: Budi Agus, Belakang: Santoso | `Santoso, B. A.` | `B. A. Santoso` |
| Orang, nama berhubung | Depan: Jean-Paul, Belakang: Martin | `Martin, J.-P.` | `J.-P. Martin` |
| Satu nama | Sukarno | `Sukarno` | `Sukarno` |
| Lembaga | Badan Pusat Statistik | `Badan Pusat Statistik` | `Badan Pusat Statistik` |

- Form memberi petunjuk: "Hanya punya satu nama? Pilih *Satu nama*."
- Gelar umum seperti Dr., Prof., S.T., dan M.Kom. memunculkan saran untuk dihapus. Web tidak menghapusnya sendiri.
- Pengguna menentukan sendiri mana nama belakang. Web tidak menebak marga atau nama keluarga.

**Jumlah penulis**

| Jumlah | APA 7 [R1] | IEEE [R4] |
|---|---|---|
| 1 | `A` | `A` |
| 2 | `A, & B` | `A and B` |
| 3–6 | Semua, `&` sebelum yang terakhir | Semua, `, and` sebelum yang terakhir |
| 7–20 | Semua, `&` sebelum yang terakhir | Penulis pertama + *et al.* |
| 21 ke atas | 19 pertama, `. . .`, lalu penulis terakhir tanpa `&` | Penulis pertama + *et al.* |

### 7.2 Pola per jenis sumber

Teks di antara `*` dicetak miring. Bagian yang kosong dihilangkan bersama tanda bacanya.

**APA 7**

| Jenis | Pola |
|---|---|
| Buku | `Penulis. (Tahun). *Judul* (2nd ed.). Penerbit. https://doi.org/…` |
| Jurnal | `Penulis. (Tahun). Judul artikel. *Nama Jurnal*, *Volume*(Nomor), Halaman. https://doi.org/…` |
| Website | `Penulis. (Tahun, Bulan Tanggal). *Judul halaman*. Nama Situs. URL` |
| Tesis dipublikasikan | `Penulis. (Tahun). *Judul* [Master's thesis, Universitas]. Repositori. URL` |
| Tesis tidak dipublikasikan | `Penulis. (Tahun). *Judul* [Unpublished master's thesis]. Universitas.` |

- Nama situs dihilangkan bila sama dengan penulis [R3].
- Tanggal akses hanya dipakai bila isi halaman berubah dari waktu ke waktu dan tidak diarsipkan: `Retrieved December 26, 2026, from URL` [R3]. Sediakan centang **Isi halaman sering berubah**.
- Bila DOI ada, URL tidak ditampilkan.
- Tesis dianggap dipublikasikan bila URL atau nama repositori diisi.

**IEEE**

| Jenis | Pola |
|---|---|
| Buku | `[1] Penulis, *Judul*, 2nd ed. Kota, Negara: Penerbit, Tahun.` |
| Jurnal | `[1] Penulis, "Judul artikel," *Singkatan Jurnal*, vol. x, no. x, pp. x–x, Bulan Tahun, doi: 10.…` |
| Website | `[1] Penulis. "Judul halaman." Nama Situs. Accessed: Bulan Tanggal, Tahun. [Online]. Available: URL` |
| Tesis | `[1] Penulis, "Judul," M.S. thesis, Departemen, Universitas, Kota, Negara, Tahun. [Online]. Available: URL` |

- Bila singkatan jurnal kosong, nama lengkap dipakai dan entri diberi tanda "singkatan disarankan".
- Satu halaman memakai `p.`, rentang memakai `pp.`, nomor artikel memakai `Art. no.`

Pola di atas memakai istilah Inggris. Padanan Indonesianya ada di 7.7.

**Padanan jenis karya**

| Pilihan | APA 7 | IEEE |
|---|---|---|
| Skripsi | `Undergraduate thesis` | `B.S. thesis` |
| Tesis | `Master's thesis` | `M.S. thesis` |
| Disertasi | `Doctoral dissertation` | `Ph.D. dissertation` |

### 7.3 Urutan APA

Bandingkan berurutan sampai ada perbedaan [R5]:

1. **Nama belakang penulis pertama**, huruf demi huruf. Abaikan spasi, kapital, tanda hubung, apostrof, dan aksen. Tanpa penulis, pakai judul dan abaikan `A`, `An`, `The` di awal.
2. **Inisial penulis pertama.**
3. **Penulis berikutnya.** Karya satu penulis mendahului karya bersama yang diawali penulis yang sama.
4. **Tahun.** Tanpa tahun lebih dulu, lalu dari yang terlama.
5. **Tanggal lebih rinci** pada tahun yang sama. Yang hanya bertahun lebih dulu.
6. **Judul** menurut abjad.

**Akhiran tahun.** Bila seluruh penulis dan tahunnya sama, beri `a`, `b`, `c` sesuai urutan akhir: `(2021a)`, `(2021b)`. Tanpa tahun menjadi `(n.d.-a)`, `(n.d.-b)`. Akhiran dihitung saat ditampilkan dan tidak disimpan.

### 7.4 Data yang tidak ada

| Kondisi | APA 7 [R2] | IEEE |
|---|---|---|
| Tanpa penulis | Judul pindah ke depan: `Judul. (Tahun). Sumber.` | Mulai dari judul |
| Tanpa tahun | `(n.d.)` | `n.d.` di posisi tahun; untuk website dihilangkan |
| Tanpa penulis dan tahun | `Judul. (n.d.). Sumber.` | Gabungan keduanya |

### 7.5 Tanda baca dan huruf

- Tidak boleh ada tanda baca ganda. Nama yang berakhir titik (`Santoso, B.`) tidak ditambah titik lagi.
- Judul yang berakhir `?` atau `!` tidak ditambah titik atau koma.
- Tidak ada titik setelah URL. Pada APA, tidak ada titik setelah DOI.
- Judul disimpan persis seperti yang diketik. APA memakai *sentence case* untuk judul karya, sedangkan IEEE memakai *title case* untuk judul buku. Mengubahnya otomatis berisiko merusak nama diri dan akronim, jadi v1 hanya memberi petunjuk.
- Bulan APA ditulis penuh dalam bahasa Inggris. Bulan IEEE: `Jan.`, `Feb.`, `Mar.`, `Apr.`, `May`, `June`, `July`, `Aug.`, `Sept.`, `Oct.`, `Nov.`, `Dec.`

### 7.6 Status verifikasi

| Aturan | Status |
|---|---|
| APA: jumlah penulis, data yang hilang, website, tesis dipublikasikan | Dicek ke situs resmi APA Style |
| APA: urutan dan akhiran tahun | Dicek ke blog APA dan panduan perpustakaan. Cocokkan dengan *Publication Manual* 9.44–9.49 |
| APA: buku, jurnal, tesis tidak dipublikasikan | Belum dicek ke sumber saat menyusun dokumen ini |
| IEEE: jumlah penulis, jurnal, tesis | Dicek ke panduan universitas yang merujuk IEEE Reference Guide |
| IEEE: website | **Panduan berbeda-beda.** Ada pola `URL (accessed …)` dan `Accessed: … [Online]. Available: URL`. Dokumen ini memakai pola kedua |
| IEEE: *et al.* miring, singkatan bulan, tanpa tahun, `Art. no.` | **Belum pasti.** Sumber berbeda atau belum dicek |

Panduan resmi IEEE terbaru berbentuk Google Docs dan isinya tidak terbaca saat penyusunan [R6]. **Semua baris yang belum dicek ke sumber resmi harus dicocokkan secara manual sebelum rilis (M5).** Pengerjaan tidak perlu menunggu: pakai aturan yang tertulis di sini, dan perbaiki bila ternyata berbeda.

### 7.7 Istilah Indonesia dan Inggris

Bahasa istilah dipilih terpisah dari gaya sitasi. Bawaannya **Indonesia**, dan profil kampus bisa mengubahnya.

| Unsur | Inggris | Indonesia |
|---|---|---|
| Penghubung penulis APA, di kalimat | `and` | `dan` |
| Penghubung penulis APA, dalam kurung dan daftar pustaka | `&` | `&` |
| Penghubung penulis (IEEE) | `and` | `dan` |
| Penulis lainnya (APA) | `et al.` | `dkk.` |
| Tanpa tahun | `n.d.` | `t.t.` |
| Edisi (APA) | `2nd ed.` | `Edisi ke-2` |
| Halaman di kutipan dalam teks | `p. 5`, `pp. 5–9` | `hlm. 5`, `hlm. 5–9` |
| Tanggal akses (APA) | `Retrieved December 26, 2026, from` | `Diakses 26 Desember 2026, dari` |
| Tanggal terbit (APA) | `(2024, March 5)` | `(2024, 5 Maret)` |
| Skripsi, tesis, disertasi (APA) | `Undergraduate thesis`, `Master's thesis`, `Doctoral dissertation` | `Skripsi`, `Tesis`, `Disertasi` |
| Skripsi, tesis, disertasi (IEEE) | `B.S. thesis`, `M.S. thesis`, `Ph.D. dissertation` | `Skripsi`, `Tesis`, `Disertasi` |
| Tidak dipublikasikan (APA) | `Unpublished master's thesis` | `Tesis tidak dipublikasikan` |

- **IEEE Indonesia** hanya mengganti `and` menjadi `dan` dan jenis karya menjadi Skripsi, Tesis, atau Disertasi. `et al.`, `2nd ed.`, `vol.`, `no.`, `pp.`, bulan, `Accessed:`, dan `[Online]. Available:` tetap berbahasa Inggris, mengikuti pedoman kampus yang memakai IEEE.
- Judul karya tidak pernah diterjemahkan.
- Istilah disimpan di `locales/id.js` dan `locales/en.js`. Formatter dilarang menulis istilah langsung.
- APA dan IEEE tidak menerbitkan versi Indonesia yang resmi untuk istilah ini. Tabel di atas disusun dari pedoman beberapa kampus; dasarnya ada di `PEDOMAN_SitasiKu.md` bagian 4 dan 5. Pedoman kampus selalu menang (7.10).

### 7.8 Kutipan dalam teks

Tiap referensi punya tombol **Kutip** dengan pratinjau dan tombol salin.

| Kasus | APA, dalam kurung | APA, naratif | IEEE |
|---|---|---|---|
| 1 penulis | `(Santoso, 2021)` | `Santoso (2021)` | `[1]` |
| 2 penulis | `(Santoso & Wijaya, 2021)` | `Santoso and Wijaya (2021)`; Indonesia: `Santoso dan Wijaya (2021)` | `[1]` |
| 3 penulis ke atas | `(Santoso et al., 2021)`; Indonesia: `(Santoso dkk., 2021)` | `Santoso et al. (2021)`; Indonesia: `Santoso dkk. (2021)` | `[1]` |
| Dengan halaman | `(Santoso, 2021, hlm. 5)` | `Santoso (2021, hlm. 5)` | `[1, hlm. 5]` |
| Penulis dan tahun sama | `(Santoso, 2021a)` | `Santoso (2021a)` | `[1]` |
| Tanpa tahun | `(Santoso, t.t.)` | `Santoso (t.t.)` | `[1]` |
| Tanpa penulis, artikel atau website | `("Judul," 2021)` | `"Judul" (2021)` | `[1]` |
| Tanpa penulis, buku | `(*Judul*, 2021)` | `*Judul* (2021)` | `[1]` |
| Peraturan | `(Undang-Undang Nomor 12 Tahun 2011)` | `Undang-Undang Nomor 12 Tahun 2011` | `[1]` |
| Peraturan, dengan pasal | `(Undang-Undang Nomor 12 Tahun 2011, Pasal 7)` | `Pasal 7 Undang-Undang Nomor 12 Tahun 2011` | `[1, Pasal 7]` |

- Aturan jumlah penulis dan bentuk naratif APA mengikuti panduan resmi [R25].
- Akhiran `a`, `b` memakai hitungan yang sama dengan daftar pustaka.
- Bila dua referensi berbeda menghasilkan kutipan yang sama, misalnya dua orang bermarga sama, tampilkan peringatan "Kutipan ini bisa tertukar" dan sebutkan entrinya. v1 tidak menyelesaikannya otomatis.
- **Kutipan yang sudah ditempel di Word tidak ikut berubah.** Bila nomor IEEE atau akhiran tahun berubah setelah pernah disalin, tampilkan pemberitahuan berisi kutipan lama dan yang baru.

### 7.9 Peraturan perundang-undangan

APA berpatokan pada aturan hukum Amerika Serikat untuk sumber hukum, sehingga tidak ada pola resmi untuk peraturan Indonesia [R26]. Panduan di Indonesia pun berbeda-beda [R27]. Karena itu polanya harus bisa diatur oleh profil kampus.

**Jenis yang didukung** [R28]

| Jenis | Isian lembaga atau daerah | Contoh nama |
|---|---|---|
| UUD 1945 | – | `Undang-Undang Dasar Negara Republik Indonesia Tahun 1945` |
| Undang-Undang | – | `Undang-Undang Republik Indonesia Nomor 12 Tahun 2011` |
| Perppu | – | `Peraturan Pemerintah Pengganti Undang-Undang Republik Indonesia Nomor …` |
| Peraturan Pemerintah | – | `Peraturan Pemerintah Republik Indonesia Nomor …` |
| Peraturan Presiden | – | `Peraturan Presiden Republik Indonesia Nomor …` |
| Peraturan Menteri | Wajib | `Peraturan Menteri {nama kementerian} Nomor …` |
| Peraturan Daerah | Wajib | `Peraturan Daerah {Provinsi/Kabupaten/Kota} {nama} Nomor …` |
| Lainnya | Nama jenis ditulis sendiri | Peraturan BI, OJK, KPU, Rektor, dan sebagainya |

**Isian**

| Isian | Status | Catatan |
|---|:-:|---|
| Jenis | W | Menentukan nama lengkap |
| Nomor | W | Teks bebas, karena bisa berbentuk `11/POJK.03/2022` |
| Tahun | W | |
| Tentang | W | Tanpa kata "tentang" di awal; bila diketik, dibuang |
| Lembaran atau Berita Negara: tahun, nomor, nomor tambahan | O | |
| URL | O | Sarankan situs JDIH resmi |
| Tanggal akses | O | Dipakai IEEE bila ada URL |

Untuk UUD 1945, hanya jenis yang wajib.

**Pola bawaan**

| Gaya | Pola |
|---|---|
| APA | `*Nama Nomor X Tahun YYYY tentang …*. Lembaran Negara Republik Indonesia Tahun YYYY Nomor X, Tambahan Lembaran Negara Republik Indonesia Nomor X. URL` |
| IEEE | `[1] *Nama Nomor X Tahun YYYY tentang …*. [Online]. Available: URL` |

- Alternatif untuk profil kampus: diawali `Republik Indonesia. (YYYY).` sebagai penulis.
- Di APA, peraturan diurutkan menurut namanya. Untuk jenis yang sama: tahun, lalu nomor sebagai angka, sehingga Nomor 9 mendahului Nomor 12. Akhiran `a`, `b` tidak dipakai.
- Pilihan **Pisahkan peraturan** mengumpulkannya di bawah judul "Peraturan Perundang-undangan", diurutkan menurut hierarki lalu tahun terlama. Urutan hierarkinya ada di `PEDOMAN_SitasiKu.md` bagian 5.5.
- Nama jenis, nomor, dan "tentang" tetap berbahasa Indonesia walau istilah Inggris dipilih.
- Form mengingatkan: "Cek apakah peraturan ini sudah diubah atau dicabut." SitasiKu tidak memeriksa status hukumnya.

### 7.10 Profil pedoman

v1 membawa empat profil umum. Isinya, termasuk berkas JSON siap pakai, ada di `PEDOMAN_SitasiKu.md` bagian 9.

| Profil | Gaya | Istilah | Tata letak PDF |
|---|---|---|---|
| **Umum Indonesia (APA 7)**, bawaan | APA 7 | Indonesia | A4, margin 4-4-3-3, spasi 1, antarentri 6 pt |
| **Umum Indonesia (IEEE)** | IEEE | Indonesia | Sama |
| **Internasional (APA 7)** | APA 7 | Inggris | A4, margin 2,54 cm, spasi 2 |
| **Internasional (IEEE)** | IEEE | Inggris | A4, kiri 3,81 cm, lainnya 2,54 cm, spasi 1 |

**Yang bisa disesuaikan pengguna (F-54):** "dan" atau "&" dalam kurung, "dkk." atau "et al.", koma sebelum "dkk.", peraturan dicampur atau dipisah, peraturan dengan atau tanpa "Republik Indonesia" sebagai penulis, judul daftar, dan pengaturan PDF. Dengan ini, sebagian besar perbedaan antarkampus bisa ditangani tanpa menunggu profil khusus.

**Profil kampus tertentu** menyusul di v1.1 dengan bentuk yang sama. Profil adalah **data, bukan kode**: satu berkas yang mewarisi APA 7 atau IEEE lalu mengubah hal tertentu saja.

```json
{
  "id": "universitas-contoh-2025",
  "name": "Universitas Contoh",
  "scope": "Fakultas Teknik, skripsi S1",
  "guideline": {
    "title": "Pedoman Penulisan Skripsi",
    "year": 2025,
    "url": "https://example.com/pedoman.pdf",
    "pages": "45–52"
  },
  "verified": { "date": "2026-12-26", "by": ["nama-github-1", "nama-github-2"] },
  "base": "apa7",
  "language": "id",
  "kind": "campus",
  "terms": { "etAl": "dkk.", "andParenthetical": "&", "noDate": "t.t." },
  "etAlComma": false,
  "regulation": { "author": null, "placement": "mixed", "showGazette": true },
  "listTitle": "DAFTAR PUSTAKA",
  "pdf": {
    "paper": "a4",
    "marginsCm": { "top": 4, "left": 4, "right": 3, "bottom": 3 },
    "fontSize": 12,
    "lineSpacing": 1,
    "entryGap": 6
  }
}
```

Contoh di atas fiktif.

**Aturan**

- Kunci yang boleh dipakai dibatasi oleh skema dan diperiksa di CI. Profil tidak bisa berisi pola bebas atau skrip.
- Bila pedoman kampus membutuhkan hal yang belum didukung, tambahkan pilihan baru ke skema beserta ujinya. Jangan menulis pengecualian khusus untuk satu kampus di formatter.
- Profil umum menampilkan: **"Rangkuman beberapa pedoman. Cek pedoman kampus Anda."**
- Profil kampus menampilkan nama dan tahun pedoman, tautannya, tanggal pemeriksaan, dan tulisan **"Profil komunitas, bukan layanan resmi kampus"**. Logo kampus tidak dipakai.
- Pedoman edisi baru menjadi profil baru. Profil lama tetap ada dan diberi tanda "ada versi lebih baru".
- Pengguna bisa melihat daftar perbedaan profil dari gaya dasarnya, misalnya "dkk., bukan et al.".
- Isi pedoman tidak disalin ke repo; cukup tautan dan nomor halaman.

**Cara menambah profil kampus**

1. Dapatkan pedoman resmi terbaru dan pastikan masih berlaku.
2. Isi daftar periksa: gaya dasar, bahasa istilah, penulis lebih dari dua, tanpa tahun, skripsi, peraturan, urutan, judul daftar, kertas, margin, dan spasi.
3. Ambil sedikitnya **8 contoh dari pedoman**, mencakup setiap jenis sumber yang dicontohkan, lalu jadikan contoh uji.
4. Bila contoh di pedoman saling bertentangan, catat dan tanyakan ke pembimbing atau perpustakaan. Jangan ditebak.
5. Orang kedua memeriksa sebelum digabung.

### 7.11 Isi otomatis dari DOI

Pengguna menempel DOI, menekan **Cari**, memeriksa hasilnya di form, lalu menyimpan. Hasil tidak pernah langsung masuk ke daftar.

**Masukan yang diterima:** `10.1234/abc`, `doi:10.1234/abc`, `https://doi.org/10.1234/abc`, dan teks yang memuat satu DOI. Tanda baca di ujung dibuang.

**Sumber data:** browser memanggil langsung `https://api.crossref.org/works/{doi}`. Gratis, tanpa kunci API, dan tidak memakai kuota Vercel. Batas jalur publik adalah 5 permintaan per detik dan 1 permintaan bersamaan [R9], jauh di atas kebutuhan satu pengguna.

| Isian SitasiKu | Data Crossref | Catatan |
|---|---|---|
| Jenis sumber | `type` | `journal-article` menjadi jurnal. `book`, `monograph`, `edited-book`, dan `reference-book` menjadi buku. `dissertation` menjadi tesis, dan jenjangnya dipilih pengguna |
| Penulis | `author[]` | `given` dan `family` menjadi orang. Hanya `family` menjadi satu nama. `name` menjadi lembaga |
| Judul | `title[0]`, `subtitle[0]` | Digabung dengan titik dua. Tag HTML dibuang |
| Tanggal | `published-print`, lalu `issued` | |
| Nama jurnal | `container-title[0]` | |
| Singkatan jurnal | `short-container-title[0]` | Untuk IEEE |
| Volume, nomor, halaman | `volume`, `issue`, `page` | Bila `page` kosong, pakai `article-number` |
| Penerbit | `publisher` | Hanya untuk buku |

Bentuk data ini sudah dicocokkan dengan satu artikel nyata di Crossref: jenis, singkatan jurnal, volume, nomor, halaman, dan tanggalnya tersedia.

| Keadaan | Perilaku |
|---|---|
| Form sudah terisi | Tanya dulu sebelum menimpa |
| Jenis tidak didukung, misalnya prosiding atau bab buku | Beri tahu jenisnya. Jangan dipaksa menjadi artikel jurnal |
| Judul atau nama seluruhnya kapital | Isi apa adanya dan beri tanda untuk diperiksa |
| DOI tidak ditemukan | "Data DOI ini tidak ada di Crossref. Isi manual, DOI tetap disimpan." Sebagian DOI didaftarkan di lembaga lain, seperti DataCite [R29] |
| Offline, 8 detik tanpa jawaban, atau dibatasi | Pesan jelas dan tombol Coba lagi. Form manual tetap berfungsi |
| Data kosong sebagian | Isi yang ada dan tandai yang wajib |

- Teks dari Crossref diperlakukan seperti masukan pengguna: divalidasi dan ditampilkan lewat `textContent`.
- Isian yang berasal dari DOI diberi label "Dari Crossref, periksa kembali".
- **Belum diuji:** panggilan langsung dari browser. Buktikan di pull request pertama fitur ini. Bila ternyata diblokir browser, pakai fungsi Vercel `api/doi` yang hanya menerima DOI dan hanya menghubungi Crossref.

### 7.12 Status verifikasi fitur baru

| Aturan | Status |
|---|---|
| Kutipan APA: jumlah penulis, naratif, tanpa tahun | Dicek ke situs resmi APA Style |
| Kutipan APA: tanpa penulis, nomor halaman | Bentuk judul dicek sebagian; letak halaman belum dicek |
| Kutipan IEEE dengan halaman | Dicek ke panduan universitas |
| Istilah Indonesia | Dicek ke pedoman UPI dan UNS untuk APA, dan Widyatama untuk IEEE. Urutan tanggal dan bentuk tanpa koma sebelum "dkk." adalah pilihan proyek |
| Pola peraturan | **Pilihan proyek.** Pemisahan menurut hierarki dicek ke pedoman Universitas Andalas dan Universitas Tidar |
| Jenis peraturan | Dicek ke uraian Pasal 7 dan 8 UU 12/2011 |

## 8. Arsitektur

Situs statis tanpa server dan tanpa proses build, disajikan Vercel dari folder `public/`. Berkas lain di repo tidak ikut tayang. JavaScript memakai ES modules, dengan tipe data lewat JSDoc.

```mermaid
flowchart LR
    UI[ui] --> Store[store]
    UI --> Validate[validate]
    Store --> LS[(localStorage)]
    Store --> Backup[backup]
    UI --> CR[crossref]
    CR --> API[(Crossref)]
    UI --> Cite[citation]
    UI --> Bib[bibliography]
    Prof[profil kampus dan istilah] --> Bib
    Prof --> Cite
    Bib --> Sort[sort]
    Cite --> Seg
    Bib --> APA[styles/apa7]
    Bib --> IEEE[styles/ieee]
    APA --> Seg[Segmen teks]
    IEEE --> Seg
    Seg --> DOM[Pratinjau]
    Seg --> Clip[clipboard]
    Seg --> PDF[pdf]
```

```text
/
├── public/                # hanya isi folder ini yang tayang
│   ├── index.html
│   ├── css/style.css
│   ├── js/
│   │   ├── core/          # murni, tanpa DOM, bisa diuji di Node
│   │   │   ├── names.js, normalize.js, validate.js
│   │   │   ├── duplicates.js, sort.js, bibliography.js
│   │   │   ├── citation.js, regulation.js, crossref-map.js
│   │   │   ├── locales/   # id.js, en.js
│   │   │   ├── profiles/  # satu file JSON per kampus, dan skemanya
│   │   │   └── styles/    # registry.js, apa7.js, ieee.js
│   │   ├── io/            # store.js, backup.js, clipboard.js, pdf.js, crossref.js
│   │   └── ui/            # form.js, list.js, messages.js
│   └── vendor/            # jsPDF, huruf, dan lisensinya
├── scripts/
│   ├── serve.mjs          # server lokal dengan header produksi
│   └── vendor.mjs         # menyalin jsPDF ke public/vendor/
├── tests/
│   ├── unit/
│   ├── e2e/
│   └── fixtures/          # satu file per gaya dan per kampus
├── .github/
│   ├── workflows/ci.yml, smoke.yml
│   └── dependabot.yml
├── vercel.json
├── playwright.config.js
├── package.json
├── AGENTS.md              # aturan untuk asisten coding AI
├── PRD.md                 # dokumen ini
├── PEDOMAN_SitasiKu.md    # aturan dan profil bawaan
├── CONTRIBUTING.md
└── LICENSE
```

**Kontrak penting.** Formatter mengembalikan segmen, bukan HTML:

```js
/** @typedef {{ text: string, italic?: boolean }} Segment */

/**
 * @param {Reference} ref
 * @param {{ number?: number, yearSuffix?: string, terms: Terms, profile?: Profile }} ctx
 * @returns {{ segments: Segment[], missing: string[] }}
 */
export function format(ref, ctx) {}
```

- Pratinjau, HTML clipboard, teks polos, dan PDF dibuat dari segmen yang sama, sehingga tidak bisa berbeda.
- `missing` berisi isian untuk tanda "belum lengkap" (F-15).
- Gaya baru cukup menambah satu file di `styles/`, satu baris di `registry.js`, dan contoh ujinya.

**Definisi gaya.** Perilaku tiap gaya ditulis sebagai data supaya `sort.js` dan antarmuka tidak perlu mengenal nama gaya:

```js
export const apa7 = {
  id: "apa7",
  label: "APA (edisi 7)",
  ordering: "alphabetical",   // atau "citation"
  numbering: null,            // atau "[n]"
  yearSuffix: true,
  citation: "author-date",    // atau "number"
  recommended: { book: [], journal: ["doi"], website: [], thesis: [], regulation: [] },
  format,
};
```

Urutan penerapan: gaya dasar, lalu bahasa istilah, lalu profil kampus. Fungsi yang dipakai bersama, seperti format tanggal, berada di `core/`, bukan disalin ke tiap gaya.

**Keputusan teknis**

| Keputusan | Alasan | Konsekuensi |
|---|---|---|
| Tanpa framework dan build | Satu halaman, mudah untuk kontributor pemula, langsung jalan di Vercel | Pembaruan DOM ditulis sendiri |
| Formatter sendiri | Dua gaya dan lima jenis sumber, mudah disesuaikan per kampus, tanpa beban lisensi | Aturan harus diuji ketat |
| localStorage | Data kecil dan API sederhana | Perlu cadangan. Ditinjau ulang bila v2 menyimpan data besar |

## 9. Model data dan penyimpanan

Kunci: `sitasiku:library`. localStorage terikat pada alamat web. Karena itu daftar di alamat pratinjau Vercel terpisah dari alamat produksi, dan daftar pengguna tidak ikut bila alamat produksi diganti.

```json
{
  "schemaVersion": 1,
  "revision": 12,
  "updatedAt": "2026-12-26T15:41:00.000Z",
  "settings": { "style": "apa7", "language": "id", "profileId": null },
  "citationOrder": ["7b1f0c1e-0000-4000-8000-000000000001"],
  "references": [
    {
      "id": "7b1f0c1e-0000-4000-8000-000000000001",
      "type": "journal",
      "authors": [
        { "kind": "person", "given": "Budi", "family": "Santoso" },
        { "kind": "single", "name": "Sukarno" },
        { "kind": "group", "name": "Badan Pusat Statistik" }
      ],
      "title": "Judul artikel",
      "noDate": false,
      "date": { "year": 2021, "month": 4, "day": null },
      "fields": {
        "journal": "Jurnal Contoh",
        "journalAbbrev": "J. Contoh",
        "volume": "8",
        "issue": "2",
        "pages": "101–115",
        "doi": "10.1234/contoh.2021.001"
      },
      "createdAt": "2026-12-26T15:40:00.000Z",
      "updatedAt": "2026-12-26T15:40:00.000Z"
    }
  ]
}
```

Peraturan memakai `"type": "regulation"`, tanpa penulis, dengan `title` berisi teks setelah "tentang" dan `fields` seperti ini:

```json
{
  "kind": "uu",
  "body": null,
  "number": "12",
  "gazette": { "name": "LN", "year": 2011, "number": "82", "supplement": "5234" },
  "url": null
}
```

Nilai `type`: `book`, `journal`, `website`, `thesis`, `regulation`. Kutipan yang pernah disalin dicatat per entri di `lastCopiedCitation` untuk F-50. Nama depan selalu disimpan lengkap; inisial dibuat saat ditampilkan. Volume, nomor, dan halaman berupa string karena bisa berisi huruf.

**Aturan penyimpanan**

| Situasi | Perilaku |
|---|---|
| Menulis data | Baca `revision` tersimpan. Bila lebih baru dari yang dipegang tab ini, muat data baru dulu, terapkan perubahan, lalu tulis |
| Tab lain berubah | Dengarkan event `storage` dan gambar ulang daftar. Form yang sedang diisi tidak disentuh |
| Data rusak | Salin nilai mentah ke kunci `:corrupt`, tampilkan pesan, dan tawarkan unduhan. Jangan ditimpa diam-diam |
| `schemaVersion` lama | Jalankan migrasi berurutan |
| `schemaVersion` lebih baru | Tolak menulis dan minta pengguna memuat ulang halaman |
| Kuota penuh | Data di memori tetap ada, dengan pesan dan tombol Cadangkan |
| Penyimpanan tidak tersedia | Web tetap berfungsi dan menampilkan peringatan permanen |

**Mencegah kehilangan data**

- Panggil `navigator.storage.persist()` setelah referensi pertama disimpan. Browser boleh menolaknya, jadi ini bukan jaminan.
- Ingatkan pengguna mencadangkan setelah ada 5 perubahan baru sejak cadangan terakhir. Pengingat bisa ditutup dan paling sering muncul sekali sehari.
- Pada Safari, pengingat menjelaskan bahwa data bisa terhapus bila web lama tidak dibuka.

**Pulihkan:** ukuran maksimal 2 MB, setiap entri divalidasi terhadap skema, dan properti yang tidak dikenal dibuang. Pada mode Gabungkan, `id` yang sama memakai `updatedAt` terbaru dan entri baru masuk ke akhir urutan kutipan.

## 10. Keluaran: Word dan PDF

### 10.1 Salin ke Word

Clipboard berisi dua bentuk sekaligus: `text/html` untuk Word dan `text/plain` untuk aplikasi lain.

```html
<p style="margin:0 0 0 36pt;text-indent:-36pt">Santoso, B. (2021). Judul artikel. <i>Jurnal Contoh</i>, <i>8</i>(2), 101–115.</p>
```

- Tiap referensi adalah satu paragraf dengan indentasi gantung 0,5 inci (36 pt).
- Kutipan dalam teks disalin sebagai potongan sebaris, tanpa paragraf baru.
- Nomor IEEE ditulis sebagai teks `[1]` diikuti tab, bukan daftar otomatis, supaya nomornya tidak berubah di Word.
- Jenis huruf dan ukuran tidak disertakan supaya bisa mengikuti dokumen pengguna.
- Teks pengguna selalu di-*escape* sebelum masuk ke HTML.

**Urutan percobaan**

1. `navigator.clipboard.write()` dengan `ClipboardItem`, dipanggil langsung dari klik tanpa jeda asinkron sebelumnya.
2. `document.execCommand('copy')` pada elemen tersembunyi yang terpilih.
3. Teks berformat yang sudah terpilih dengan petunjuk salin manual.

Pesan "Berhasil disalin" hanya muncul bila langkah 1 atau 2 benar-benar berhasil.

### 10.2 Unduh PDF

PDF dibuat **di browser pengguna**. Daftar tidak dikirim ke server, tidak ada biaya, dan fitur tetap jalan bila kuota fungsi Vercel habis.

| Pengaturan | Bawaan | Pilihan |
|---|---|---|
| Kertas | A4 | A4, Letter, F4 (21,5 × 33 cm) |
| Margin | Kiri 4, atas 4, kanan 3, bawah 3 cm | Bisa diubah per sisi, 1–6 cm. Tersedia tombol 2,54 cm semua sisi |
| Ukuran huruf | 12 pt | 11 atau 12 pt |
| Spasi baris | 1 | 1, 1,5, atau 2 |
| Jarak antar-referensi | 6 pt, setara 1,5 spasi | 0, 6, atau 12 pt |
| Judul | "DAFTAR PUSTAKA", tebal dan di tengah | Teks bebas atau tanpa judul |
| Nomor halaman | Nyala, mulai dari 1 | Mati, atau mulai dari nomor lain |

Nilai awal ini mengikuti profil Umum Indonesia. Margin 4-4-3-3 dipakai 6 dari 9 pedoman kampus yang marginnya terbaca lengkap; daftar pedomannya ada di `PEDOMAN_SitasiKu.md`.

**Tata letak**

- Memakai segmen yang sama dengan pratinjau, jadi huruf miring dan tanda bacanya tidak bisa berbeda.
- Kertas, margin, spasi, dan judul mengikuti profil yang dipilih; pengguna tetap bisa mengubahnya.
- Gaya abjad: indentasi gantung 0,5 inci. Gaya bernomor: nomor di margin kiri, teks sejajar di 0,5 inci.
- Teks rata kiri, bukan rata kanan-kiri, supaya URL panjang tidak merenggangkan spasi.
- URL yang tidak muat dipotong setelah `/`, `?`, `&`, `=`, `-`, atau `.`. Bila tidak ada, dipotong di huruf mana pun, tanpa menambah tanda hubung.
- Baris pertama sebuah referensi tidak boleh tertinggal sendirian di dasar halaman.
- Teks bisa dipilih, disalin, dan dicari. Jangan membuat PDF dari gambar.
- Metadata berisi judul, `SitasiKu` sebagai pembuat, dan bahasa. Tidak ada iklan atau cap air di halaman.

**Teknologi**

| Bagian | Pilihan | Catatan |
|---|---|---|
| Pustaka | jsPDF 4.2.1, lisensi MIT [R24] | Berkas `jspdf.umd.min.js` disimpan di `public/vendor/` |
| Huruf | Liberation Serif, lisensi SIL OFL 1.1 | Tampilannya setara Times New Roman, dan boleh disertakan di proyek gratis |
| Pemuatan | Hanya saat tombol PDF pertama kali ditekan | Sekitar 500 KB terkompresi, di luar batas 150 KB halaman awal |

- Huruf dipangkas ke aksara Latin, Yunani, dan Kiril, lalu disimpan sebagai modul JavaScript. Dengan begitu CSP tidak perlu dilonggarkan.
- Cantumkan teks lisensi jsPDF dan Liberation di `public/vendor/LICENSES.txt`.
- Pustaka diperbarui lewat `scripts/vendor.mjs` yang menyalin berkas dari `node_modules`. CI memeriksa bahwa salinannya cocok.

**Hasil uji coba.** Purwarupa sudah dijalankan di Chrome dengan header dari 18.4. Unduhan berhasil, teks bisa diekstrak, huruf miring dan aksen (`Ł`, `Ş`, `ū`) benar, dan 200 referensi menjadi 16 halaman berukuran 79 KB dalam sekitar 0,2 detik di komputer uji. Firefox, Safari, dan HP belum diuji. Pemotongan URL di purwarupa masih di huruf mana pun, belum mengikuti aturan di atas.

**Jalur cadangan**

1. Sebelum membuat PDF, periksa apakah semua huruf didukung. Aksara seperti Arab, Tionghoa, atau Jepang belum didukung.
2. Bila ada yang tidak didukung, atau pustaka gagal dimuat, tawarkan **Cetak lewat browser**, lalu pengguna memilih "Simpan sebagai PDF".
3. Jalur cetak memakai CSS `@media print` yang hanya menampilkan daftar.

**Keterbatasan:** PDF ini belum memiliki struktur (*tag*) untuk pembaca layar. Pengguna yang membutuhkannya diarahkan ke Salin ke Word.

## 11. Kebutuhan non-fungsional

Angka di bagian ini adalah target usulan.

| Aspek | Kebutuhan |
|---|---|
| **Kinerja** | Total unduhan awal maksimal 150 KB terkompresi. Pratinjau berubah dalam 100 ms dengan 200 referensi di HP kelas menengah. PDF 200 referensi selesai dalam 3 detik setelah pustaka dimuat |
| **Perangkat** | Lebar layar mulai 320 px tanpa geser horizontal |
| **Browser** | Dua versi utama terakhir Chrome, Edge, Firefox, dan Safari, termasuk Android dan iOS |
| **Aksesibilitas** | WCAG 2.2 AA. Semua fungsi bisa dipakai dengan keyboard, isian berlabel, kesalahan terhubung ke isian, status diumumkan ke pembaca layar, dan area sentuh minimal 44 px |
| **Privasi** | Tidak ada analitik atau cookie. Satu-satunya permintaan ke pihak ketiga adalah DOI yang dikirim ke Crossref saat pengguna menekan **Cari**, dan ini ditulis di dekat tombolnya. Font dan skrip disimpan di repo |
| **Keamanan** | Teks pengguna ditampilkan lewat `textContent`. CSP dan header lain dipasang lewat `vercel.json` |
| **Offline** | Setelah dimuat, semua fungsi v1 selain pencarian DOI berjalan tanpa internet selama halaman terbuka. PDF perlu internet saat pertama kali dipakai |
| **Bahasa** | Antarmuka Indonesia. Semua teks dikumpulkan di `messages.js` |

Isi header ada di bagian 18.4. `connect-src` hanya mengizinkan Crossref, sehingga browser menolak permintaan data ke tempat lain dan janji privasi bisa dibuktikan.

Karena `style-src 'self'` memblokir atribut `style` di halaman, elemen untuk salin cadangan (bagian 10, langkah 2 dan 3) memakai kelas CSS atau properti `element.style`. Perilaku ini perlu diuji khusus.

## 12. Teks antarmuka dan kondisi khusus

| Situasi | Teks | Tindakan |
|---|---|---|
| Daftar kosong | Belum ada referensi. Isi form untuk menambahkan yang pertama. | Tombol Salin dan Unduh PDF nonaktif |
| Data wajib kosong | Judul belum diisi. | Fokus ke isian |
| Belum lengkap untuk IEEE | Untuk IEEE, tambahkan: kota penerbit. | Tombol Lengkapi |
| Referensi ganda | Sumber ini mirip dengan "{judul}" yang sudah ada. | Batal / Tetap simpan |
| Hapus | Hapus "{judul}" dari daftar? | Batal / Hapus |
| Salin berhasil | {n} referensi disalin. Tempel di Word dengan Ctrl+V. | – |
| Salin gagal | Browser tidak mengizinkan salin otomatis. Teks di bawah sudah dipilih, tekan Ctrl+C. | Tampilkan teks |
| Mencari DOI | Mencari data… | Tombol Batal |
| DOI ditemukan | Data terisi dari Crossref. Periksa dulu sebelum menyimpan. | – |
| DOI tidak ditemukan | Data DOI ini tidak ada di Crossref. Isi manual, DOI tetap disimpan. | Isi manual |
| Jenis belum didukung | DOI ini adalah {jenis}, yang belum didukung. | Tutup |
| Form sudah terisi | Ganti isian yang ada dengan data dari DOI? | Batal / Ganti |
| Crossref tidak bisa dihubungi | Pencarian gagal. Periksa internet atau isi manual. | Coba lagi |
| Kutipan disalin | Kutipan disalin: {kutipan} | – |
| Kutipan berubah | Kutipan berubah dari {lama} menjadi {baru}. Perbarui di dokumen Anda. | Salin yang baru |
| Kutipan ambigu | Kutipan ini bisa tertukar dengan "{judul}". | Lihat |
| Profil umum dipilih | Rangkuman beberapa pedoman. Cek pedoman kampus Anda. | Sesuaikan |
| Profil kampus dipilih | Mengikuti {pedoman} ({tahun}). Profil komunitas, bukan layanan resmi kampus. | Lihat perbedaan |
| Membuat PDF | Menyiapkan PDF… | Tombol nonaktif sampai selesai |
| PDF berhasil | PDF berisi {n} referensi diunduh. | – |
| PDF gagal dimuat | PDF belum bisa dibuat. Periksa internet, lalu coba lagi. | Coba lagi / Cetak lewat browser |
| Aksara tidak didukung | Beberapa huruf di "{judul}" tidak bisa ditampilkan di PDF ini. | Cetak lewat browser / Batal |
| Penyimpanan tidak tersedia | Browser ini tidak menyimpan daftar. Salin atau cadangkan sebelum menutup halaman. | Tombol Cadangkan |
| Data rusak | Daftar tersimpan tidak bisa dibaca. Unduh salinannya sebelum memulai daftar baru. | Unduh / Mulai baru |
| File cadangan salah | File ini bukan cadangan yang valid. Daftar Anda tidak berubah. | Pilih file lain |
| Pengingat cadangan | Daftar hanya ada di browser ini. Unduh cadangan supaya tidak hilang. | Cadangkan / Nanti |

Petunjuk pintasan menyesuaikan perangkat: Cmd di Mac, "tekan lama" di HP.

Dekat tombol Salin dan Unduh PDF selalu ada catatan: *Cek kembali dengan pedoman kampus Anda.*

## 13. Strategi pengujian

### 13.1 Lapisan

| Lapisan | Cakupan | Alat |
|---|---|---|
| Unit | Semua modul `core/` | `node --test` |
| Contoh acuan | Contoh dari panduan resmi, dengan sumber dan nomor halaman di fixture | `node --test` |
| Ujung ke ujung | Alur utama, simpan, dua tab, cadangan, DOI dengan jawaban tiruan | Playwright |
| Aksesibilitas | Pemeriksaan otomatis dan uji keyboard manual | axe |
| Manual | Tempel ke Word dan perangkat nyata | Daftar periksa 13.3 |

Unit dan ujung ke ujung, di Chrome, Firefox, mesin Safari, dan ukuran layar HP, berjalan di GitHub Actions pada setiap pull request. Alat uji hanya dependensi pengembangan.

### 13.2 Contoh uji

Data berikut fiktif, kecuali UU 12/2011 pada P-01 dan P-02. Contoh A dan I memakai istilah **Inggris** supaya bisa dicocokkan dengan panduan resmi; contoh T dan P memakai istilah Indonesia. Fixture akhir juga harus memuat contoh dari panduan resmi. Tanda `*` menunjukkan huruf miring.

| ID | Kasus | Hasil yang diharapkan |
|---|---|---|
| A-01 | APA, jurnal, dua penulis | `Santoso, B., & Wijaya, A. (2021). Pola belajar mahasiswa. *Jurnal Contoh*, *8*(2), 101–115. https://doi.org/10.1234/contoh.2021.001` |
| A-02 | APA, buku edisi 2 | `Pratama, R. D. (2019). *Dasar statistika* (2nd ed.). Penerbit Contoh.` |
| A-03 | APA, satu nama | `Suharti. (2020). *Metode penelitian*. Penerbit Contoh.` |
| A-04 | APA, web, lembaga sama dengan situs | `Lembaga Contoh. (2024, March 5). *Panduan data terbuka*. https://example.com/panduan` |
| A-05 | APA, web, tanpa penulis dan tahun | `*Cara membaca grafik*. (n.d.). Situs Contoh. https://example.com/grafik` |
| A-06 | APA, tesis dipublikasikan | `Lestari, D. (2022). *Analisis jaringan kampus* [Master's thesis, Universitas Contoh]. Repositori Contoh. https://example.com/tesis` |
| A-07 | APA, judul berakhir tanda tanya | `Hadi, S. (2018). *Apa itu data?* Penerbit Contoh.` |
| A-08 | APA, 21 penulis | 19 penulis pertama, `. . .`, penulis ke-21, tanpa `&` |
| I-01 | IEEE, data A-01 | `[1] B. Santoso and A. Wijaya, "Pola belajar mahasiswa," *J. Contoh*, vol. 8, no. 2, pp. 101–115, Apr. 2021, doi: 10.1234/contoh.2021.001.` |
| I-02 | IEEE, data A-02 | `[2] R. D. Pratama, *Dasar statistika*, 2nd ed. Bandung, Indonesia: Penerbit Contoh, 2019.` |
| I-03 | IEEE, data A-04 | `[3] Lembaga Contoh. "Panduan data terbuka." Lembaga Contoh. Accessed: Dec. 26, 2026. [Online]. Available: https://example.com/panduan` |
| I-04 | IEEE, tesis | `[4] D. Lestari, "Analisis jaringan kampus," M.S. thesis, Dept. Inform., Universitas Contoh, Bandung, Indonesia, 2022. [Online]. Available: https://example.com/tesis` |
| I-05 | IEEE, 7 penulis | `B. Santoso *et al.*, …` |

**Istilah Indonesia**

| ID | Kasus | Hasil yang diharapkan |
|---|---|---|
| T-01 | APA, data A-01 | `Santoso, B., & Wijaya, A. (2021). Pola belajar mahasiswa. *Jurnal Contoh*, *8*(2), 101–115. https://doi.org/10.1234/contoh.2021.001` |
| T-02 | APA, data A-02 | `Pratama, R. D. (2019). *Dasar statistika* (Edisi ke-2). Penerbit Contoh.` |
| T-03 | APA, data A-04 | `Lembaga Contoh. (2024, 5 Maret). *Panduan data terbuka*. https://example.com/panduan` |
| T-04 | APA, data A-06 | `Lestari, D. (2022). *Analisis jaringan kampus* [Tesis, Universitas Contoh]. Repositori Contoh. https://example.com/tesis` |
| T-05 | IEEE, data A-01 | `[1] B. Santoso dan A. Wijaya, "Pola belajar mahasiswa," *J. Contoh*, vol. 8, no. 2, pp. 101–115, Apr. 2021, doi: 10.1234/contoh.2021.001.` |

**Profil umum:** semua contoh di `PEDOMAN_SitasiKu.md` bagian 4 dan 5 menjadi uji tambahan. Bila contohnya berbeda dari tabel ini, hentikan dan perbaiki dokumennya dulu.

**Peraturan**

| ID | Kasus | Hasil yang diharapkan |
|---|---|---|
| P-01 | APA, lengkap | `*Undang-Undang Republik Indonesia Nomor 12 Tahun 2011 tentang Pembentukan Peraturan Perundang-undangan*. Lembaran Negara Republik Indonesia Tahun 2011 Nomor 82, Tambahan Lembaran Negara Republik Indonesia Nomor 5234.` |
| P-02 | IEEE, dengan URL | `[5] *Undang-Undang Republik Indonesia Nomor 12 Tahun 2011 tentang Pembentukan Peraturan Perundang-undangan*. [Online]. Available: https://example.com/uu` |
| P-03 | Peraturan Menteri, data fiktif | `*Peraturan Menteri Contoh Nomor 3 Tahun 2020 tentang Data Terbuka*.` |
| P-04 | UUD 1945 | `*Undang-Undang Dasar Negara Republik Indonesia Tahun 1945*.` |

**Kutipan dalam teks:** setiap baris tabel 7.8 menjadi uji, dalam istilah Indonesia dan Inggris.

**DOI:** uji memakai jawaban Crossref yang disimpan di `fixtures/`, supaya CI tidak bergantung pada layanan luar. Kasus wajib: artikel lengkap, penulis tanpa nama depan, penulis lembaga, judul bertag HTML, tanpa halaman, prosiding, 404, 429, dan waktu habis. Satu uji manual ke layanan asli dilakukan sebelum rilis, termasuk 5 DOI jurnal Indonesia.

**Contoh urutan APA.** Masukan acak harus menjadi:

1. `Santoso, B. (n.d.).`
2. `Santoso, B. (2019).`
3. `Santoso, B. (2021a). Analisis …`
4. `Santoso, B. (2021b). Pola …`
5. `Santoso, B., & Wijaya, A. (2015).`
6. `Santoso, D. (2010).`

**Kasus batas yang wajib diuji:** `<script>` di judul, tanda kutip di judul IEEE, emoji dan aksara non-Latin, URL sangat panjang, nama tanpa nama depan, 200 referensi, dan DOI dalam empat bentuk penulisan.

### 13.3 Daftar periksa tempel

Uji 10 referensi campuran dalam APA dan IEEE:

- [ ] Word di Windows dari Chrome dan Edge
- [ ] Word di macOS dari Safari dan Chrome
- [ ] Word versi web
- [ ] Google Docs
- [ ] Word di Android dan iOS

Lolos jika huruf miring benar, indentasi gantung benar, tiap referensi satu paragraf, dan nomor IEEE tidak berubah. Indentasi di HP dan Google Docs dicatat, tetapi tidak menahan rilis.

### 13.4 Pengujian PDF

**Otomatis di CI**

- Teks yang diekstrak dari PDF sama dengan teks polos di pratinjau, setelah pemenggalan baris disatukan, untuk APA dan IEEE.
- Hanya bagian yang miring di pratinjau yang memakai huruf miring di PDF.
- Tidak ada teks melewati margin, termasuk URL 300 karakter tanpa spasi.
- Diuji pada 1, 50, dan 200 referensi, dan tidak ada referensi hilang di pergantian halaman.
- Aksara yang tidak didukung memunculkan peringatan, bukan PDF rusak.
- Tidak ada pelanggaran CSP dan tidak ada permintaan ke luar alamat sendiri.

**Manual**

- [ ] Unduh dan buka di Chrome, Edge, Firefox, dan Safari
- [ ] Unduh dan buka di Android dan iPhone
- [ ] Buka di Adobe Acrobat Reader
- [ ] Cetak di kertas A4: margin sesuai pengaturan
- [ ] Jalur cetak browser hanya menampilkan daftar

## 14. Ukuran keberhasilan

Karena tidak ada analitik, data berasal dari uji langsung dan GitHub.

| Ukuran | Target usulan | Cara mengukur |
|---|---|---|
| Menyelesaikan tugas tanpa bantuan | Minimal 4 dari 5 mahasiswa | Uji pengguna |
| Waktu sampai referensi pertama disalin | Kurang dari 2 menit | Stopwatch saat uji |
| Ketepatan format | 100% contoh acuan lolos | CI |
| Kesesuaian dengan pedoman kampus peserta | Setelah profil disesuaikan, tidak ada perbedaan pada 5 referensi miliknya | Uji pengguna |
| Pencarian DOI jurnal Indonesia | Minimal 4 dari 5 DOI terisi tanpa salah | Uji manual |
| Hasil tempel di Word desktop | 100% butir wajib lolos | Daftar periksa 13.3 |
| Kesalahan format setelah rilis | Contoh uji ditambahkan pada setiap perbaikan | Issue berlabel `format` |

**Tugas uji pengguna**

1. Buat referensi dari satu buku fisik.
2. Tambahkan satu artikel jurnal memakai DOI, lalu salin kutipannya.
   Tambahkan juga satu undang-undang.
3. Perbaiki tahun yang salah.
4. Ganti ke IEEE dan ubah urutannya.
5. Salin ke Word.
6. Unduh sebagai PDF.

Pilih peserta yang beragam: dari minimal dua kampus berbeda, dua memakai HP, satu pengguna IEEE, dan satu pengguna Safari.

Sebelum uji, tanyakan dua hal: alat apa yang dipakai sekarang, dan apa yang masih diperbaiki manual? Bila jawabannya tidak menyebut pedoman kampus, tinjau ulang posisi produk di bagian 1. Lima orang cukup untuk menemukan masalah besar, tetapi tidak cukup untuk menarik kesimpulan statistik.

## 15. Roadmap

### Tahapan v1

| Tahap | Isi | Selesai jika |
|---|---|---|
| **M0 Fondasi** | Repo, CI, Vercel, halaman kosong tayang | Pull request uji menghasilkan pratinjau, dan merge ke `main` tayang otomatis |
| **M1 Mesin format** | `core/`, istilah, peraturan, kutipan, fixture, verifikasi 7.6 dan 7.12 | Semua contoh acuan lolos |
| **M2 Aplikasi dasar** | Form, pratinjau, daftar, penyimpanan | F-01 sampai F-06, F-10 sampai F-16, F-20 dan F-21 lolos |
| **M2b DOI dan profil** | Crossref, empat profil umum | F-40 sampai F-54 lolos |
| **M3 Keluaran** | Salin, unduh PDF, cadangkan, pulihkan | F-22 sampai F-25, F-27 sampai F-29, serta 13.3 dan 13.4 lolos |
| **M4 Uji pengguna** | Uji 5 mahasiswa, perbaikan, aksesibilitas | Target bagian 14 tercapai |
| **M5 Rilis** | README, panduan kontribusi, pemeriksaan produksi | Semua butir gerbang rilis di 20.3 terpenuhi |

Fondasi deploy dikerjakan pertama supaya setiap tahap berikutnya langsung bisa dicoba di web. Mesin format menyusul karena risiko terbesar produk ini adalah hasil yang salah.

### Setelah v1

| Versi | Isi | Catatan |
|---|---|---|
| **v1.1** | **Profil kampus tertentu yang pertama**, prosiding, bab buku, isi otomatis ISBN, sisa P1 | Prosiding penting untuk pengguna IEEE |
| **v1.2** | Profil kampus tambahan dari kontributor | Memakai alur di 7.10 |
| **v2** | Pemeriksa daftar pustaka yang sudah jadi, tautan jurnal OJS, `.docx`, `.bib`, `.ris`, beberapa daftar | Pemeriksa adalah calon pembeda berikutnya |

**Ditunda tanpa jadwal**

| Fitur | Dibuka lagi bila | Rancangan |
|---|---|---|
| Harvard, Chicago, MLA, Vancouver | Pedoman kampus sasaran memintanya | Lampiran A |
| Sinkronisasi dengan Supabase | Banyak pengguna meminta memakai HP dan laptop bergantian, dan cadangan `.json` tidak cukup | Bagian 19 |
| Gaya lain lewat CSL | Sepuluh gaya atau lebih dibutuhkan | K-04 |

**Catatan untuk ISBN dan tautan jurnal**

- **Open Library** membatasi 1 permintaan per detik tanpa identitas, atau 3 dengan `User-Agent` yang memuat email [R10].
- **Google Books** membutuhkan pengelolaan kunci API. Simpan sebagai variabel lingkungan Vercel, bukan di repo.
- **Tautan OJS** perlu fungsi server karena browser umumnya tidak boleh membaca halaman situs lain. Batasi ukuran, waktu, dan alamat tujuan. Vercel melarang pemakaian sebagai proxy umum atau *scraper* [R16], jadi pastikan dulu fitur ini diperbolehkan.

## 16. Risiko

| Risiko | Peluang | Dampak | Penanganan |
|---|:-:|:-:|---|
| Format keliru | Sedang | Tinggi | Contoh acuan, verifikasi 7.6, tombol "Laporkan format keliru" ke GitHub |
| Data browser terhapus | Sedang | Tinggi | Cadangan di v1 dan pengingat |
| Aturan kampus berbeda | Tinggi | Tinggi | Profil kampus, pola peraturan yang bisa diatur, dan catatan dekat tombol Salin |
| Profil kampus salah atau kedaluwarsa | Sedang | Tinggi | Contoh dari pedoman, pemeriksaan dua orang, tanggal dan tautan ditampilkan |
| Profil dikira resmi dari kampus | Sedang | Sedang | Tulisan "Profil komunitas" dan tanpa logo |
| Profil umum dianggap berlaku di semua kampus | Tinggi | Sedang | Peringatan saat memilih, dan tombol Sesuaikan |
| Profil kampus tertentu tidak pernah dibuat | Sedang | Tinggi | Jadikan target pertama v1.1; tanpa itu pembeda SitasiKu lemah |
| Crossref lambat, berubah, atau tidak bisa dipanggil dari browser | Rendah | Sedang | Input manual selalu ada, dan ada cadangan fungsi Vercel |
| Lingkup v1 membesar | Tinggi | Sedang | Urutan pengerjaan 20.2; pengaturan PDF dikurangi lebih dulu |
| Pesaing lebih dulu punya profil kampus | Sedang | Sedang | Rilis satu kampus secepatnya, lalu buka kontribusi |
| Nama Indonesia salah dipecah | Tinggi | Sedang | Tiga tipe penulis dan pratinjau langsung |
| Unduhan PDF berperilaku lain di HP, terutama iPhone | Sedang | Sedang | Uji di perangkat nyata, dan sediakan jalur cetak |
| Celah keamanan di jsPDF | Rendah | Sedang | Dependabot memantau `node_modules`, `vendor.mjs` menyalin versi baru |
| Hasil tempel berbeda antaraplikasi | Sedang | Sedang | Daftar periksa 13.3 dan salin manual |
| Panduan gaya berubah | Sedang | Sedang | Cantumkan edisi di `id` gaya, antarmuka, dan fixture. Edisi baru menjadi gaya baru, bukan menimpa yang lama |
| Data DOI tidak lengkap atau keliru | Tinggi | Sedang | Pengguna memeriksa sebelum menyimpan |
| Paket gratis berubah atau kuota habis | Rendah | Sedang | Situs statis bisa dipindah ke hosting lain tanpa mengubah kode; data pengguna ada di browser dan file cadangan |
| Pemakaian dianggap komersial oleh Vercel | Rendah | Tinggi | Tanpa iklan, fitur berbayar, atau tautan afiliasi (18.1) |
| Pemeliharaan bergantung pada satu orang | Tinggi | Sedang | Tanpa server, sedikit dependensi, panduan kontribusi |

Peluang dan dampak adalah penilaian awal, bukan hasil pengukuran.

## 17. Keputusan terbuka

| ID | Pertanyaan | Rekomendasi | Dibutuhkan sebelum |
|---|---|---|---|
| K-01 | Istilah dalam hasil: Inggris (`&`, `n.d.`, `Master's thesis`) atau Indonesia (`dan`, `t.t.`, `Tesis`)? | **Diputuskan:** keduanya di v1, bawaan Indonesia. Ketepatan terhadap panduan resmi diuji dengan istilah Inggris | – |
| K-02 | Pola website IEEE yang mana? | `Accessed: … [Online]. Available: …`, lalu cocokkan dengan panduan resmi terbaru | M1 |
| K-03 | Alamat web? | Nama produk sudah ditetapkan: **SitasiKu**. Targetnya `sitasiku.vercel.app`; ketersediaannya baru pasti saat proyek dibuat. Cadangan: `sitasiku-app`. Jangan diganti setelah rilis, karena daftar pengguna lama tidak ikut | M0 |
| K-04 | Mesin CSL untuk gaya lain? | Tinjau lisensi dulu. citeproc-js memakai CPAL atau AGPL, dan `@citation-js/plugin-csl` yang berlisensi MIT tetap memakainya [R7]. Gaya dan locale CSL berlisensi CC BY-SA | Bila dibuka |
| K-05 | Gaya tambahan mana yang benar-benar dibutuhkan? | Kumpulkan pedoman dari beberapa kampus sasaran, lalu tentukan apakah Lampiran A perlu dibuka | Setelah v1 |
| K-06 | Apakah Chicago Notes-Bibliography berguna tanpa catatan kaki? | Tanyakan ke mahasiswa sejarah atau seni. Bila tidak, tetap ditunda | Bila dibuka |
| K-07 | Kampus dan fakultas pertama? | Tidak menahan v1. Pilih kampus Anda sendiri, karena pedomannya mudah didapat dan ada orang yang bisa memeriksa | v1.1 |
| K-08 | Pola bawaan peraturan? | **Diputuskan:** tanpa penulis, diawali nama peraturan, dicampur menurut abjad. Pola lain lewat Sesuaikan | – |
| K-09 | Prosiding masuk v1? | **Diputuskan:** tidak, masuk v1.1 | – |

## 18. Deploy: GitHub dan Vercel

### 18.1 Biaya nol

| Layanan | Dipakai untuk | Batas gratis | Bila batas tercapai |
|---|---|---|---|
| **GitHub** | Kode, issue, pull request | Repo publik tanpa batas jumlah | – |
| **GitHub Actions** | Uji otomatis | Gratis untuk repo publik dengan runner standar [R17] | Antre, tidak ditagih |
| **Vercel Hobby** | Hosting, pratinjau, fungsi | 100 GB transfer, 1 juta permintaan CDN, 1 juta panggilan fungsi per bulan; 100 deploy per hari [R15] | Layanan dijeda, umumnya sampai 30 hari, dan perlu diaktifkan lagi. Tidak ditagih |
| **Supabase Free** (ditunda) | Sinkronisasi opsional | 2 proyek aktif, database 500 MB, transfer 5 GB, 50.000 pengguna aktif per bulan [R18] | Sinkronisasi berhenti, aplikasi tetap jalan |
| **Crossref** | Data DOI | Gratis tanpa kunci; jalur publik 5 permintaan per detik [R9] | Pencarian ditolak sementara, input manual tetap jalan |
| **Domain** | Alamat web | `sitasiku.vercel.app` atau cadangannya, sudah termasuk | Domain sendiri berbayar dan tidak dibutuhkan |

Dengan halaman 150 KB, 100 GB cukup untuk sekitar 650 ribu kunjungan pertama. Batas 1 juta permintaan akan tercapai lebih dulu: bila satu kunjungan memuat 20 berkas, kira-kira 50 ribu kunjungan per bulan tanpa cache.

**Aturan supaya tetap gratis**

1. Repo harus **publik**.
2. Jangan memasukkan kartu pembayaran atau mengambil uji coba Pro di layanan mana pun.
3. Hanya untuk pemakaian **nonkomersial**, sesuai ketentuan paket Hobby [R16]. Tanpa iklan, fitur berbayar, atau tautan afiliasi. Aturan tentang donasi sedang tidak jelas, jadi tanyakan ke Vercel sebelum memasang tombol donasi.
4. Dependensi baru harus gratis dan berlisensi terbuka.

Ketentuan Hobby juga mengizinkan Vercel memakai konten proyek untuk melatih AI [R16]. Kode proyek ini memang publik, dan daftar pustaka pengguna tidak pernah dikirim ke Vercel.

### 18.2 Alur otomatis

```mermaid
flowchart LR
    A[Branch baru] --> B[Pull request]
    B --> C[GitHub Actions: ci]
    B --> D[Vercel: pratinjau]
    C --> E{Lolos semua?}
    D --> E
    E -- Tidak --> A
    E -- Ya --> F[Merge ke main]
    F --> G[Vercel: produksi]
    G --> H[Smoke test]
    H -- Gagal --> I[Instant Rollback]
```

Vercel men-deploy setiap push secara bawaan, dan `main` menjadi versi produksi [R19]. Tidak perlu token atau skrip deploy.

### 18.3 Penyiapan sekali saja

**GitHub**

1. Buat repo publik `sitasiku` di akun pribadi, dengan lisensi MIT.
2. Masukkan berkas di 18.4, jalankan `npm install`, lalu commit bersama `package-lock.json`.
3. Tunggu CI berjalan sekali supaya nama `ci` dikenali.
4. Di **Settings → Rules → Rulesets**, lindungi `main`: wajib lewat pull request, wajib lolos `ci`, dan larang force push.
5. Aktifkan Dependabot alerts, secret scanning, dan push protection.

**Vercel**

1. Daftar paket **Hobby** dengan akun GitHub.
2. Pilih **Add New → Project**, beri akses hanya ke repo ini, lalu impor.
3. Isi nama proyek `sitasiku` (huruf kecil semua). Nama ini menjadi alamat web (K-03).
4. Biarkan pengaturan build. Semuanya diatur oleh `vercel.json`.
5. Tekan **Deploy**, lalu buka alamat produksinya.
6. Di pengaturan proyek, tambahkan `ci` sebagai **Deployment Check** supaya versi baru tidak tayang sebelum uji lolos [R20].
7. Di GitHub, buat variabel Actions `PRODUCTION_URL` berisi alamat produksi.

Pratinjau dapat meminta login Vercel. Untuk uji pengguna, pakai alamat produksi atau buat tautan berbagi dari Vercel.

### 18.4 Berkas siap pakai

Konfigurasi ini sudah dicoba di lingkungan lokal: server, header, uji unit, dan sintaks workflow. Deploy ke Vercel dan workflow di GitHub belum dijalankan.

`vercel.json`

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "framework": null,
  "installCommand": "",
  "buildCommand": "",
  "outputDirectory": "public",
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "Content-Security-Policy",
          "value": "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src https://api.crossref.org; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
        },
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "Referrer-Policy", "value": "no-referrer" },
        { "key": "Permissions-Policy", "value": "camera=(), microphone=(), geolocation=()" }
      ]
    }
  ]
}
```

`package.json`

```json
{
  "name": "sitasiku",
  "private": true,
  "type": "module",
  "engines": { "node": "24.x" },
  "scripts": {
    "dev": "node scripts/serve.mjs",
    "test": "node --test \"tests/unit/**/*.test.js\"",
    "test:e2e": "playwright test"
  },
  "devDependencies": {
    "@axe-core/playwright": "^4.14.1",
    "@playwright/test": "^1.66.1",
    "jspdf": "^4.2.1"
  }
}
```

`scripts/serve.mjs`

```js
// Server lokal: menyajikan public/ dengan header yang sama seperti vercel.json
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";

const root = join(import.meta.dirname, "..", "public");
const config = JSON.parse(
  await readFile(join(import.meta.dirname, "..", "vercel.json"), "utf8"),
);
const headers = Object.fromEntries(
  config.headers[0].headers.map(({ key, value }) => [key, value]),
);
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
};
const port = Number(process.env.PORT ?? 4173);

createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    const file = normalize(join(root, path.endsWith("/") ? path + "index.html" : path));
    if (!file.startsWith(root + sep)) throw new Error("di luar public/");
    const body = await readFile(file);
    res.writeHead(200, {
      ...headers,
      "Content-Type": types[extname(file)] ?? "application/octet-stream",
    });
    res.end(body);
  } catch {
    res.writeHead(404, headers).end("Tidak ditemukan");
  }
}).listen(port, () => console.log(`http://localhost:${port}`));
```

`playwright.config.js`

```js
import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.BASE_URL ?? "http://localhost:4173";

export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  use: { baseURL, trace: "retain-on-failure" },
  projects: [
    { name: "chrome", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "safari", use: { ...devices["Desktop Safari"] } },
    { name: "hp", use: { ...devices["Pixel 7"] } },
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : { command: "npm run dev", url: baseURL, reuseExistingServer: !process.env.CI },
});
```

`.github/workflows/ci.yml`

```yaml
name: CI

on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  ci:
    name: ci
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: npm
      - run: npm ci
      - run: npm test
      - run: npx playwright install --with-deps
      - run: npm run test:e2e
```

`.github/workflows/smoke.yml`

```yaml
name: Smoke test produksi

on:
  workflow_dispatch:
  repository_dispatch:
    types: [vercel.deployment.promoted]

permissions:
  contents: read

jobs:
  smoke:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: npm
      - run: npm ci
      - run: npx playwright install --with-deps chromium
      - run: npx playwright test --project=chrome --grep @smoke
        env:
          BASE_URL: ${{ vars.PRODUCTION_URL }}
```

`.github/dependabot.yml`

```yaml
version: 2
updates:
  - package-ecosystem: npm
    directory: /
    schedule:
      interval: monthly
  - package-ecosystem: github-actions
    directory: /
    schedule:
      interval: monthly
```

Minimal satu uji e2e diberi tag `@smoke`: buka halaman, isi satu buku, simpan, lalu periksa hasilnya.

### 18.5 Bila produksi bermasalah

1. Di Vercel, pilih **Instant Rollback**. Paket Hobby hanya bisa kembali ke **satu** versi produksi sebelumnya [R21], jadi lakukan sebelum men-deploy lagi.
2. Buat issue dan uji yang gagal karena bug itu.
3. Perbaiki lewat pull request biasa.
4. Setelah rollback, penayangan otomatis berhenti. Promosikan versi yang sudah benar untuk menyalakannya lagi.

## 19. Database: Supabase

> **Ditunda.** Jangan memasang Supabase di v1. Bagian ini hanya rancangan.

### 19.1 Kapan dipakai

| Kebutuhan | Butuh database? | Solusi |
|---|:-:|---|
| Menyimpan daftar di satu perangkat | Tidak | localStorage |
| Pindah perangkat sesekali | Tidak | File cadangan `.json` |
| Isi otomatis DOI | Tidak | Browser memanggil Crossref langsung |
| Profil kampus | Tidak | Berkas JSON di repo |
| Daftar sama di HP dan laptop | **Ya** | Supabase |

**Keputusan: tanpa database.** Lebih sedikit bagian yang bisa rusak, dan pengguna tidak perlu login. Supabase dipertimbangkan lagi menurut syarat di bagian 15.

### 19.2 Skema

Satu baris per pengguna, berisi dokumen JSON yang sama dengan bagian 9. Simpan sebagai `supabase/migrations/0001_libraries.sql`:

```sql
create table public.libraries (
  user_id    uuid primary key default auth.uid()
             references auth.users (id) on delete cascade,
  data       jsonb not null,
  revision   bigint not null default 1,
  updated_at timestamptz not null default now(),
  constraint data_is_object check (jsonb_typeof(data) = 'object'),
  constraint data_max_256kb check (octet_length(data::text) <= 262144)
);

alter table public.libraries enable row level security;

revoke all on public.libraries from anon, authenticated;
grant select, delete on public.libraries to authenticated;
grant insert (data), update (data) on public.libraries to authenticated;

create policy "baca milik sendiri" on public.libraries
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "buat milik sendiri" on public.libraries
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "ubah milik sendiri" on public.libraries
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "hapus milik sendiri" on public.libraries
  for delete to authenticated using ((select auth.uid()) = user_id);

create function public.bump_library_revision() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.revision := old.revision + 1;
  new.updated_at := now();
  return new;
end;
$$;

create trigger libraries_bump before update on public.libraries
  for each row execute function public.bump_library_revision();
```

Skema ini sudah diuji di Postgres lokal dengan tiruan `auth.uid()`: pengguna lain dan pengunjung tanpa login tidak bisa membaca, mengubah, atau menghapus data orang, dan penyimpanan dengan `revision` lama tidak menimpa data baru. Ulangi ujinya di proyek Supabase asli.

Dengan batas 256 KB per pengguna, database 500 MB menampung sedikitnya sekitar 2.000 pengguna bila semuanya penuh, sebelum dikurangi kebutuhan sistem.

### 19.3 Aturan sinkronisasi

- **Browser tetap sumber utama.** Semua fitur berjalan tanpa login dan tanpa Supabase.
- Simpan ke server memakai syarat `revision` yang terakhir dibaca. Bila tidak ada baris yang berubah, ambil versi server, gabungkan seperti F-23, lalu coba lagi.
- Entri yang dihapus dicatat sebagai `deletedAt` supaya tidak muncul lagi dari perangkat lain.
- **Supabase menjeda proyek gratis yang sepi selama 7 hari** [R22]. Bila tidak bisa dihubungi, tampilkan "Sinkronisasi sedang tidak tersedia. Daftar tetap aman di perangkat ini." dan coba lagi nanti. Pemilik mengaktifkannya kembali dari dasbor.
- Paket gratis tidak menyertakan cadangan otomatis [R18]. Ekspor database secara manual sebelum mengubah skema.

### 19.4 Login dan rahasia

- Login hanya lewat **Google atau GitHub**. Jangan pakai login email: pengirim bawaan Supabase dibatasi 2 email per jam dan hanya mengirim ke anggota tim proyek [R23].
- Pakai dua proyek Supabase: satu untuk produksi, satu untuk pratinjau.
- URL dan *publishable key* boleh ada di browser karena data dijaga oleh RLS. *Secret key* hanya boleh ada di variabel lingkungan Vercel, dan tidak pernah di repo.
- `connect-src` ditambah alamat proyek Supabase saja.
- Sediakan **Hapus akun dan data**, serta keterangan privasi yang menyebut data apa yang disimpan dan di mana.

## 20. Panduan pengerjaan

### 20.1 Isi `AGENTS.md`

Berkas ini dibaca oleh asisten coding AI dan kontributor baru.

```markdown
# Aturan proyek SitasiKu

- PRD.md adalah acuan produk, PEDOMAN_SitasiKu.md acuan format.
  Bila keduanya atau kode berbeda, tanyakan dulu.
- Semua layanan harus gratis: GitHub publik, Vercel Hobby, Crossref publik.
- Tanpa database dan tanpa login. Jangan memasang Supabase.
- Hanya gaya APA 7 dan IEEE. Lampiran A tidak dikerjakan.
- Istilah diambil dari locales/, bukan ditulis di formatter.
- Profil kampus adalah data JSON. Jangan mengarang isi pedoman kampus.
- Uji DOI memakai fixture, bukan memanggil Crossref.
- Tanpa framework dan tanpa build. Hanya isi public/ yang tayang.
- public/js/core/ tidak boleh menyentuh DOM, localStorage, atau jaringan.
- PDF dibuat di browser dengan jsPDF dari public/vendor/. Jangan memakai
  layanan atau server pembuat PDF.
- Formatter mengembalikan segmen, bukan HTML. Jangan memakai innerHTML.
- Jangan menebak aturan sitasi. Aturan berstatus belum pasti di PRD 7.6
  dan 7.12 harus dicocokkan dengan panduan resmi oleh manusia.
- Setiap perubahan lewat pull request kecil, lengkap dengan uji.
- Jangan melemahkan, melewati, atau menghapus uji supaya CI lolos.
- Jangan pernah commit rahasia atau kunci API.
- Sebelum selesai: npm test dan npm run test:e2e harus lolos.
```

### 20.2 Urutan pull request

| # | Isi | Mengacu | Selesai jika |
|:-:|---|---|---|
| 1 | Fondasi: berkas 18.4, `AGENTS.md`, halaman awal, satu uji `@smoke` | 18 | Tayang di Vercel, CI hijau |
| 2 | Nama, normalisasi, validasi, istilah Indonesia dan Inggris | 6, 7.1, 7.7 | Uji unit lolos |
| 3 | Formatter APA 7 dan contohnya | 7.2, 7.4, 7.5 | A-01 sampai A-08, T-01 sampai T-04 lolos |
| 4 | Formatter IEEE dan contohnya | 7.2, 7.4, 7.5 | I-01 sampai I-05, T-05 lolos |
| 5 | Peraturan perundang-undangan | 7.9 | P-01 sampai P-04 lolos |
| 6 | Urutan, akhiran tahun, cek ganda | 5, 7.3, 7.9 | Contoh urutan lolos |
| 7 | Kutipan dalam teks | 7.8 | Semua baris 7.8 dan F-49 lolos |
| 8 | Skema profil dan empat profil umum | 7.10, PEDOMAN 9 | F-46 lolos, profil salah ditolak CI |
| 9 | Penyimpanan, migrasi, dua tab | 9 | F-20 dan F-21 lolos |
| 10 | Form dan pratinjau untuk lima jenis sumber | 5, 12 | F-01 sampai F-06, F-52 lolos |
| 11 | Daftar: edit, hapus, urutan, ganti format | 5, 12 | F-10 sampai F-16 lolos |
| 12 | Pencarian DOI | 7.11 | F-40 sampai F-42 lolos |
| 13 | Pilih bahasa dan profil, Sesuaikan, tombol Kutip | 7.7, 7.8, 7.10 | F-43 sampai F-45, F-47, F-48, F-50, F-54 lolos |
| 14 | Salin ke Word | 10.1 | F-24 dan F-25 lolos |
| 15 | Cadangkan dan pulihkan | 9 | F-22 dan F-23 lolos |
| 16 | Unduh PDF: `vendor.mjs`, huruf, tata letak, pengaturan, jalur cetak | 10.2, 13.4 | F-27 sampai F-29 lolos |
| 17 | Halaman bantuan ringkas dari pedoman: cara mengutip dan daftar periksa | PEDOMAN 4 dan 8 | Bisa dibaca di HP dan dengan keyboard |
| 18 | Aksesibilitas, tampilan HP, kinerja | 11 | Target bagian 11 tercapai |
| 19 | README, panduan kontribusi, perbaikan uji pengguna | 14 | Gerbang rilis terpenuhi |

**Tidak ada tahap yang menunggu keputusan atau berkas dari luar.** Pengecekan aturan ke panduan resmi (7.6 dan 7.12) dilakukan manusia sebelum rilis.

**Contoh perintah untuk asisten AI:**

> Baca `AGENTS.md` dan `PRD.md`. Kerjakan pull request nomor 3 pada bagian 20.2 saja. Tulis ujinya lebih dulu dari contoh di bagian 13.2, lalu buat kodenya sampai lolos. Sebutkan aturan yang belum pasti, jangan ditebak.

### 20.3 Gerbang rilis

Tidak ada perangkat lunak yang bisa dijamin bebas bug. Yang bisa dijanjikan: **tidak ada bug berat yang diketahui saat rilis, dan bug yang sudah diperbaiki tidak muncul lagi.**

| Tingkat | Contoh | Aturan |
|---|---|---|
| **Berat** | Data hilang, format salah, tidak bisa menyimpan, menyalin, atau mengunduh PDF, celah keamanan | Rilis ditahan. Bila sudah tayang, rollback dulu |
| **Sedang** | Fitur terganggu tetapi ada cara lain | Diperbaiki sebelum rilis berikutnya |
| **Ringan** | Tampilan kurang rapi | Masuk daftar tunggu |

v1 boleh dirilis bila semua ini terpenuhi:

- [ ] Semua kebutuhan P0 punya uji dan lolos di keempat konfigurasi browser
- [ ] Semua contoh acuan APA dan IEEE lolos
- [ ] Tidak ada aturan "belum pasti" di 7.6 dan 7.12
- [ ] Empat profil umum lolos semua contoh di pedoman
- [ ] Pencarian DOI dicoba ke layanan asli, termasuk 5 DOI jurnal Indonesia
- [ ] Daftar periksa Word di 13.3 dan PDF di 13.4 lolos di perangkat nyata
- [ ] Uji axe tanpa pelanggaran serius, dan semua fungsi bisa dipakai dengan keyboard
- [ ] Uji 5 mahasiswa selesai dan targetnya tercapai
- [ ] Tidak ada bug berat atau sedang yang terbuka
- [ ] Smoke test produksi lolos dan rollback pernah dicoba
- [ ] Tidak ada layanan berbayar atau kartu pembayaran yang terpasang

Setiap laporan bug berat harus menghasilkan satu uji otomatis sebelum ditutup.

## 21. Rujukan

Diakses 26 Desember 2026.

| Kode | Sumber |
|---|---|
| R1 | APA Style, [Elements of reference list entries](https://apastyle.apa.org/style-grammar-guidelines/references/elements-list-entry) |
| R2 | APA Style, [Missing reference information](https://apastyle.apa.org/style-grammar-guidelines/references/missing-information) |
| R3 | APA Style, [Webpage on a website references](https://apastyle.apa.org/style-grammar-guidelines/references/examples/webpage-website-references) dan [Published dissertation or thesis references](https://apastyle.apa.org/style-grammar-guidelines/references/examples/published-dissertation-references) |
| R4 | University of Canterbury, [IEEE style](https://www.canterbury.ac.nz/study/study-support-info/citations-and-referencing/ieee-style); Federation University, [Thesis in IEEE](https://www.federation.edu.au/library/study-resources/fedcite/ieee/thesis-and-conference-papers/); SJSU, [IEEE Citation Guide](https://gcp-web.sjsu.edu/writingcenter/docs/handouts/IEEE%20Citation%20Guide%202024.pdf) |
| R5 | APA Style Blog, [Alphabetization](https://blog.apastyle.org/apastyle/2010/05/alphabetization-in-apa-style.html) (2010, sebelum APA 7); University of Lethbridge, [APA 7 reference order](https://library.ulethbridge.ca/apa7style/general-guidelines/reference) |
| R6 | IEEE, [Reference Guide](https://ieeeauthorcenter.ieee.org/wp-content/uploads/IEEE-Reference-Guide.pdf) (mengarah ke Google Docs, **isinya belum dibaca**) |
| R7 | Yarn, [citeproc](https://classic.yarnpkg.com/en/package/citeproc); npm, [@citation-js/plugin-csl](https://npmjs.com/package/@citation-js/plugin-csl) |
| R8 | WebKit Bugzilla, [bug 276998](https://bugs.webkit.org/show_bug.cgi?id=276998); Didomi, [7-day cap on script-writable storage](https://docs.didomi.io/releases-and-announcements/announcements/apple-implements-7-day-cap-on-script-writable-storage) |
| R9 | Crossref, [Access and authentication](https://crossref.org/documentation/retrieve-metadata/rest-api/access-and-authentication/) |
| R10 | Open Library, [Developer Center](https://openlibrary.org/developers/api) |
| R11 | University of Sussex, [Harvard style](https://www.sussex.ac.uk/skillshub/?id=379) (*Cite Them Right* edisi 13); Oxford Brookes University, [Harvard](https://radar.brookes.ac.uk/radar/file/370e1de4-8ea3-18c5-0eb6-676d7efc9533/1/harvard.pdf) |
| R12 | CMOS, [Author-Date: Sample Citations](https://www.chicagomanualofstyle.org/tools_citationguide/citation-guide-2); University of Queensland, [Chicago 18 Notes and Bibliography](https://guides.library.uq.edu.au/referencing/chicago-18th-edition-notes-and-bibliography); APSU, [Notes and Bibliography](https://www.apsu.edu/writingcenter/writing-resources/chicago-notes-guide-handout.pdf) |
| R13 | MLA Style Center, [Citing a dissertation](https://style.mla.org/citing-dissertations/); SNHU, [Multiple sources by the same author](https://libanswers.snhu.edu/faq/406206); Herkimer College, [MLA 9 Works Cited](https://www.herkimer.edu/assets/LibraryFiles/2022-Citation-Guides/MLA-9-Works-Cited.pdf) |
| R14 | NLM, [Samples of Formatted References](https://www.nlm.nih.gov/bsd/uniform_requirements.html); RGU, [Webpages](https://library.rgu.ac.uk/vancouver-referencing-templates/webpages); University of Auckland, [Thesis](https://auckland.libguides.com/vancouver/thesis-dissertation) |
| R15 | Vercel, [Hobby Plan](https://vercel.com/docs/plans/hobby) |
| R16 | Vercel, [Terms of Service](https://vercel.com/legal/terms) dan [Fair Use Guidelines](https://vercel.com/docs/limits/fair-use-guidelines) |
| R17 | GitHub, [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions) |
| R18 | Supabase, [Pricing](https://supabase.com/pricing) |
| R19 | Vercel, [Deploying GitHub Projects](https://vercel.com/docs/git/vercel-for-github) |
| R20 | Vercel, [Deployment Checks](https://vercel.com/docs/deployment-checks) dan [pengumumannya](https://vercel.com/changelog/block-vercel-deployment-promotions-with-github-actions) |
| R21 | Vercel, [Instant Rollback](https://vercel.com/docs/instant-rollback) |
| R22 | Supabase, [Project Pausing](https://supabase.com/docs/guides/platform/free-project-pausing) |
| R23 | Supabase, [Rate limits](https://supabase.com/docs/guides/platform/rate-limits) dan [Custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) |
| R24 | npm, [jsPDF](https://www.npmjs.com/package/jspdf); Liberation Fonts, [repositori](https://github.com/liberationfonts/liberation-fonts) |
| R25 | APA Style, [Author–date citation system](https://apastyle.apa.org/style-grammar-guidelines/citations/basic-principles/author-date) |
| R26 | University of Western Australia, [APA: legal sources](https://guides.library.uwa.edu.au/apa/formats_legal_sources); James Cook University, [APA: legal](https://libguides.jcu.edu.au/apa/legal) |
| R27 | Deepublish, [Daftar pustaka undang-undang](https://penerbitdeepublish.com/panduan-menulis/cara-menulis-daftar-pustaka-undang-undang/); SIP Law Firm, [Daftar pustaka undang-undang](https://siplawfirm.id/daftar-pustaka-undang-undang?lang=id); Beginisob, [APA 7 untuk peraturan](https://www.beginisob.com/2025/12/daftar-pustaka-apa-7-untuk-undang.html) |
| R28 | [UU Nomor 12 Tahun 2011](https://www.peraturan.go.id/files3/uu-no-12-tahun-2011_asli.pdf) (sudah diubah dua kali, terakhir dengan UU 13/2022); uraian jenisnya di [Jurnal Legislasi Indonesia](https://e-jurnal.peraturan.go.id/index.php/jli/article/download/889/pdf) |
| R29 | Crossref Community, [DOI tidak ditemukan di API](https://community.crossref.org/t/known-working-doi-gives-resource-not-found-in-crossref-api/4111) |
| R30 | [ZoteroBib FAQ](https://zbib.org/faq) |
| R31 | [MyBib](https://www.mybib.com/premium-features) |
| R32 | [Skripsita, generator daftar pustaka](https://www.skripsita.com/generator-daftar-pustaka) |
| R33 | [b3n3d1ck/sitasi](https://github.com/b3n3d1ck/sitasi) |

## Lampiran A. Paket gaya tambahan (ditunda)

Bagian ini **tidak dikerjakan di v1**. Disimpan supaya hasil risetnya tidak hilang. Dibuka lagi hanya bila kampus sasaran memintanya (K-05).

### A.1 Paket gaya tambahan

Rancangan untuk lima gaya di luar APA dan IEEE. Data yang sudah diisi untuk APA atau IEEE langsung terpakai.

| Gaya | Edisi acuan | Sistem | Umum dipakai di |
|---|---|---|---|
| **Harvard** | *Cite Them Right*, edisi 13 | Nama–tahun | Bisnis, ilmu sosial |
| **Chicago Author-Date** | CMOS 18 | Nama–tahun | Ilmu sosial, sains |
| **Vancouver** | Contoh NLM/ICMJE | Bernomor | Kedokteran, kesehatan |
| **MLA** | Edisi 9 | Nama–halaman | Bahasa, sastra |
| **Chicago Notes-Bibliography** | CMOS 18 | Catatan kaki | Sejarah, seni |

- **Harvard bukan satu standar tunggal.** Tiap universitas punya variasi. Antarmuka harus menulis "Harvard (Cite Them Right)", bukan hanya "Harvard".
- **Chicago Notes-Bibliography** di sini hanya menghasilkan daftar pustaka. Catatan kaki belum didukung, dan antarmuka harus mengatakannya.

### A.2 Perbedaan antargaya

| Aspek | APA 7 | IEEE | Harvard | Chicago AD | Chicago NB | MLA 9 | Vancouver |
|---|---|---|---|---|---|---|---|
| Urutan daftar | Abjad | Kutipan | Abjad | Abjad | Abjad | Abjad | Kutipan |
| Nomor | – | `[1]` | – | – | – | – | `1.` |
| Nama depan | Inisial | Inisial | Inisial | Penuh | Penuh | Penuh | Inisial tanpa titik |
| Penulis sama, diurutkan menurut | Tahun | – | Tahun | Tahun | Judul | Judul | – |
| Akhiran `2021a` | Ya | – | Ya | Ya | – | – | – |
| Penulis berulang | Ditulis lagi | Ditulis lagi | Ditulis lagi | Ditulis lagi | Ditulis lagi | `---.` | Ditulis lagi |
| Tanpa tahun | `n.d.` | `n.d.` | `no date` | `n.d.` | Dihilangkan | Dihilangkan | `[date unknown]` |
| Judul artikel | Polos | `"…"` | `'…'` | `"…"` | `"…"` | `"…"` | Polos |
| Judul buku | Miring | Miring | Miring | Miring | Miring | Miring | Polos |
| Huruf judul karya berbahasa Inggris | Sentence | Artikel sentence, buku title | Sentence | Title | Title | Title | Sentence |
| Rentang halaman | `101–115` | `pp. 101–115` | `pp. 101–115` | `101–115` | `101–115` | `pp. 101–15` | `101-15` |
| Tanggal | `2024, March 5` | `Mar. 5, 2024` | `5 March 2024` | `March 5, 2024` | `March 5, 2024` | `5 Mar. 2024` | `2024 Mar 5` |
| Kota penerbit | – | Ya | – | – | – | – | Ya |

### A.3 Penulis pada gaya tambahan

| Jumlah | Harvard [R11] | Chicago AD/NB [R12] | MLA 9 [R13] | Vancouver [R14] |
|---|---|---|---|---|
| 1 | `Santoso, B.A.` | `Santoso, Budi Agus` | `Santoso, Budi Agus` | `Santoso BA` |
| 2 | `Santoso, B. and Wijaya, A.` | `Santoso, Budi, and Andi Wijaya` | `Santoso, Budi, and Andi Wijaya` | `Santoso B, Wijaya A` |
| 3 | `A, B and C` | `A, B, and C` | Pertama + `et al.` | Semua, dipisah koma |
| 4–6 | Pertama + *et al.* | Semua, `, and` sebelum yang terakhir | Pertama + `et al.` | Semua, dipisah koma |
| 7 ke atas | Pertama + *et al.* | 3 pertama + `et al.` | Pertama + `et al.` | 6 pertama + `et al.` |

- Pada Chicago dan MLA, hanya penulis pertama yang dibalik.
- Sebagian kampus meminta semua penulis ditulis pada Harvard, termasuk 4 orang ke atas. Sediakan pilihan **Tulis semua penulis**, bawaan mati.
- Chicago 18 tidak lagi menganjurkan tanda pisah panjang untuk nama berulang; nama ditulis lagi [R12].
- **Chicago dan MLA butuh nama depan lengkap.** Bila pengguna hanya mengisi inisial, seperti `B.`, entri diberi tanda "nama depan lengkap disarankan". Web tidak menebaknya.

### A.4 Pola gaya tambahan

**Harvard (Cite Them Right)**

| Jenis | Pola |
|---|---|
| Buku | `Penulis (Tahun) *Judul*. 2nd edn. Penerbit.` |
| Jurnal | `Penulis (Tahun) 'Judul artikel', *Nama Jurnal*, Volume(Nomor), pp. x–x. Available at: https://doi.org/…` |
| Website | `Penulis (Tahun) *Judul halaman*. Available at: URL (Accessed: 26 December 2026).` |
| Tesis | `Penulis (Tahun) *Judul*. Master's thesis. Universitas. Available at: URL (Accessed: …).` |

**Chicago Author-Date**

| Jenis | Pola |
|---|---|
| Buku | `Penulis. Tahun. *Judul*. 2nd ed. Penerbit.` |
| Jurnal | `Penulis. Tahun. "Judul artikel." *Nama Jurnal* Volume (Nomor): x–x. https://doi.org/….` |
| Website | `Penulis. Tahun. "Judul halaman." Nama Situs, Bulan Tanggal. URL.` |
| Website tanpa tahun | `Penulis. n.d. "Judul halaman." Nama Situs. Accessed Bulan Tanggal, Tahun. URL.` |
| Tesis | `Penulis. Tahun. "Judul." Master's thesis, Universitas. Repositori. URL.` |

**Chicago Notes-Bibliography**

| Jenis | Pola |
|---|---|
| Buku | `Penulis. *Judul*. 2nd ed. Penerbit, Tahun.` |
| Jurnal | `Penulis. "Judul artikel." *Nama Jurnal* Volume, no. Nomor (Tahun): x–x. https://doi.org/….` |
| Website | `Penulis. "Judul halaman." Nama Situs, Bulan Tanggal, Tahun. URL.` |
| Tesis | `Penulis. "Judul." Master's thesis, Universitas, Tahun. Repositori. URL.` |

**MLA 9**

| Jenis | Pola |
|---|---|
| Buku | `Penulis. *Judul*. 2nd ed., Penerbit, Tahun.` |
| Jurnal | `Penulis. "Judul artikel." *Nama Jurnal*, vol. x, no. x, Bulan Tahun, pp. x–x, https://doi.org/….` |
| Website | `Penulis. "Judul halaman." *Nama Situs*, Tanggal Bulan Tahun, URL.` |
| Tesis | `Penulis. *Judul*. Tahun. Universitas, master's thesis. *Repositori*, URL.` |

**Vancouver**

| Jenis | Pola |
|---|---|
| Buku | `1. Penulis. Judul. 2nd ed. Kota: Penerbit; Tahun.` |
| Jurnal | `1. Penulis. Judul artikel. Singkatan Jurnal. Tahun Bulan;Volume(Nomor):x-x. doi: 10.…` |
| Website | `1. Penulis. Judul halaman [Internet]. Tahun Bulan Tanggal [cited Tahun Bulan Tanggal]. Available from: URL` |
| Tesis cetak | `1. Penulis. Judul [master's thesis]. Kota: Universitas; Tahun.` |
| Tesis daring | `1. Penulis. Judul [master's thesis on the Internet]. Kota: Universitas; Tahun [cited …]. Available from: URL` |

**Aturan yang mudah terlewat**

| Gaya | Aturan |
|---|---|
| MLA | Tidak lagi membedakan tesis dipublikasikan dan tidak [R13] |
| MLA | Lembaga yang sama dengan nama situs tidak ditulis sebagai penulis; entri dimulai dari judul |
| MLA | URL ditulis tanpa `https://`, tetapi DOI tetap lengkap. Tanggal akses opsional, dan dipakai otomatis bila tanggal terbit kosong |
| MLA | `---.` hanya dipakai bila seluruh penulis persis sama dengan entri tepat di atasnya |
| Chicago | Tempat terbit tidak lagi wajib [R12]. Nama situs dihilangkan bila sama dengan penulis |
| Harvard | Tanggal akses tidak dipakai bila memakai DOI |
| Vancouver | Tidak ada huruf miring. Halaman memakai tanda hubung biasa dan disingkat |

**Penyingkatan halaman**

| Masukan | Vancouver | MLA |
|---|---|---|
| 101–115 | `101-15` | `101–15` |
| 103–104 | `103-4` | `103–04` |
| 395–401 | `395-401` | `395–401` |
| 1195–1205 | `1195-205` | `1195–205` |
| e12–e18 | Tidak disingkat | Tidak disingkat |

Data selalu disimpan lengkap. Penyingkatan hanya terjadi saat ditampilkan.

### A.5 Judul: sentence case dan title case

Satu judul bisa butuh dua bentuk: APA memakai *sentence case*, MLA dan Chicago memakai *title case*. Mengubahnya otomatis tidak aman untuk nama diri dan akronim.

- `title` menyimpan judul seperti diketik dan dipakai semua gaya.
- `titleHeadline` bersifat opsional, hanya untuk judul berbahasa Inggris, dan dipakai oleh gaya yang membutuhkan *title case*.
- Tombol **Sarankan Title Case** mengisi `titleHeadline`, lalu pengguna memeriksanya.
- Judul berbahasa Indonesia ditampilkan apa adanya.

### A.6 Isian yang ditandai saat memilih gaya tambahan

| Isian | Harvard | Chicago AD/NB | MLA | Vancouver |
|---|:-:|:-:|:-:|:-:|
| Nama depan lengkap | – | S | S | – |
| Kota penerbit | – | – | – | S |
| Kota universitas | – | – | – | S |
| Singkatan jurnal | – | – | – | S |
| Tanggal akses website | W | W bila tanpa tahun | W bila tanpa tahun | W |

Isian wajib dasar (judul, tahun atau centang Tanpa tahun, penerbit, nama jurnal, URL, universitas) mengikuti bagian 6. Entri lama yang belum punya isian "W" di atas tetap ditampilkan dan bisa disalin, tetapi diberi tanda.

### A.7 Status verifikasi gaya tambahan

| Aturan | Status |
|---|---|
| Harvard: jurnal, website, tesis, jumlah penulis | Dicek ke panduan University of Sussex (edisi 13). Buku aslinya berbayar dan belum dicek |
| Harvard: titik penutup setelah DOI, urutan karya dengan penulis dan tahun sama | **Belum dicek** |
| Chicago AD: buku, jurnal, tesis, jumlah penulis, `n.d.` | Dicek ke panduan ringkas resmi CMOS. Huruf miring tidak terbaca di salinannya |
| Chicago NB: seluruh pola | Dicek ke panduan perpustakaan untuk jurnal dan jumlah penulis. Halaman resminya meminta login |
| MLA: tesis | Dicek ke MLA Style Center |
| MLA: jumlah penulis, penulis berulang | Dicek ke panduan universitas |
| MLA: website lembaga, URL tanpa `https://`, penyingkatan halaman | **Belum dicek** ke *MLA Handbook* |
| Vancouver: jurnal, buku, jumlah penulis | Dicek ke halaman contoh NLM. NLM sendiri kini menulis semua penulis; dokumen ini mengikuti batas enam |
| Vancouver: website dan tesis daring | Dicek ke panduan universitas; polanya bervariasi |
| Vancouver: `[date unknown]`, titik setelah DOI, istilah skripsi | **Belum dicek** |

**Syarat rilis:** sebuah gaya baru muncul di pilihan setelah semua barisnya dicocokkan dengan panduan dan contoh acuannya lolos.

### A.8 Contoh uji

**Gaya tambahan.** Memakai data yang sama dengan A-01 (jurnal), A-02 (buku), A-04 (website), dan A-06 (tesis), diakses 26 Desember 2026. Judul mengikuti ketikan karena `titleHeadline` kosong.

| ID | Kasus | Hasil yang diharapkan |
|---|---|---|
| H-01 | Harvard, jurnal | `Santoso, B. and Wijaya, A. (2021) 'Pola belajar mahasiswa', *Jurnal Contoh*, 8(2), pp. 101–115. Available at: https://doi.org/10.1234/contoh.2021.001` |
| H-02 | Harvard, buku | `Pratama, R.D. (2019) *Dasar statistika*. 2nd edn. Penerbit Contoh.` |
| H-03 | Harvard, website | `Lembaga Contoh (2024) *Panduan data terbuka*. Available at: https://example.com/panduan (Accessed: 26 December 2026).` |
| H-04 | Harvard, tesis | `Lestari, D. (2022) *Analisis jaringan kampus*. Master's thesis. Universitas Contoh. Available at: https://example.com/tesis (Accessed: 26 December 2026).` |
| C-01 | Chicago AD, jurnal | `Santoso, Budi, and Andi Wijaya. 2021. "Pola belajar mahasiswa." *Jurnal Contoh* 8 (2): 101–115. https://doi.org/10.1234/contoh.2021.001.` |
| C-02 | Chicago AD, buku | `Pratama, Rizky Dwi. 2019. *Dasar statistika*. 2nd ed. Penerbit Contoh.` |
| C-03 | Chicago AD, website | `Lembaga Contoh. 2024. "Panduan data terbuka." March 5. https://example.com/panduan.` |
| C-04 | Chicago AD, tesis | `Lestari, Dewi. 2022. "Analisis jaringan kampus." Master's thesis, Universitas Contoh. Repositori Contoh. https://example.com/tesis.` |
| N-01 | Chicago NB, jurnal | `Santoso, Budi, and Andi Wijaya. "Pola belajar mahasiswa." *Jurnal Contoh* 8, no. 2 (2021): 101–115. https://doi.org/10.1234/contoh.2021.001.` |
| N-02 | Chicago NB, buku | `Pratama, Rizky Dwi. *Dasar statistika*. 2nd ed. Penerbit Contoh, 2019.` |
| N-03 | Chicago NB, website | `Lembaga Contoh. "Panduan data terbuka." March 5, 2024. https://example.com/panduan.` |
| N-04 | Chicago NB, tesis | `Lestari, Dewi. "Analisis jaringan kampus." Master's thesis, Universitas Contoh, 2022. Repositori Contoh. https://example.com/tesis.` |
| M-01 | MLA, jurnal | `Santoso, Budi, and Andi Wijaya. "Pola belajar mahasiswa." *Jurnal Contoh*, vol. 8, no. 2, Apr. 2021, pp. 101–15, https://doi.org/10.1234/contoh.2021.001.` |
| M-02 | MLA, buku | `Pratama, Rizky Dwi. *Dasar statistika*. 2nd ed., Penerbit Contoh, 2019.` |
| M-03 | MLA, website, lembaga sama dengan situs | `"Panduan data terbuka." *Lembaga Contoh*, 5 Mar. 2024, example.com/panduan.` |
| M-04 | MLA, tesis | `Lestari, Dewi. *Analisis jaringan kampus*. 2022. Universitas Contoh, master's thesis. *Repositori Contoh*, example.com/tesis.` |
| V-01 | Vancouver, jurnal | `1. Santoso B, Wijaya A. Pola belajar mahasiswa. J Contoh. 2021 Apr;8(2):101-15. doi: 10.1234/contoh.2021.001` |
| V-02 | Vancouver, buku | `2. Pratama RD. Dasar statistika. 2nd ed. Bandung: Penerbit Contoh; 2019.` |
| V-03 | Vancouver, website | `3. Lembaga Contoh. Panduan data terbuka [Internet]. 2024 Mar 5 [cited 2026 Dec 26]. Available from: https://example.com/panduan` |
| V-04 | Vancouver, tesis daring | `4. Lestari D. Analisis jaringan kampus [master's thesis on the Internet]. Bandung: Universitas Contoh; 2022 [cited 2026 Dec 26]. Available from: https://example.com/tesis` |

Titik pada singkatan jurnal (`J. Contoh`) dibuang di Vancouver. Batas jumlah penulis di A.3 diuji pada 3, 4, 6, dan 7 orang untuk setiap gaya. Untuk MLA, uji juga `---.` pada dua karya dengan penulis sama dan pastikan tidak muncul bila salah satu punya penulis tambahan.

### A.9 Kebutuhan fungsional

| ID | Kebutuhan | Selesai jika |
|---|---|---|
| F-30 | Pilih dari tujuh gaya | Pilihan dikelompokkan: *Nama–tahun* (APA, Harvard, Chicago Author-Date), *Bernomor* (IEEE, Vancouver), *Humaniora* (MLA, Chicago Notes-Bibliography). Edisi tampil di tiap nama |
| F-31 | Pindah gaya tanpa kehilangan data | Berpindah melewati ketujuh gaya lalu kembali menghasilkan teks yang sama persis dengan awal |
| F-32 | Urutan kutipan bersama | IEEE dan Vancouver memakai satu urutan. Mengubahnya di satu gaya berlaku di gaya lain |
| F-33 | Tanda per gaya | Isian yang kurang mengikuti bagian A.6, dengan jumlah entri yang perlu dilengkapi |
| F-34 | Bandingkan gaya | Satu entri bisa dilihat dalam semua gaya sekaligus untuk dicocokkan dengan pedoman kampus |
| F-35 | Judul daftar | Judul sesuai gaya (*References*, *Works Cited*, *Bibliography*) bisa ikut disalin. Bawaan mati, dan teksnya bisa diganti menjadi "Daftar Pustaka" |

### A.10 Urutan pengerjaan

**Urutan pengerjaan paket gaya.** Tiap gaya dirilis sendiri begitu lolos.

| Urutan | Gaya | Alasan |
|:-:|---|---|
| 1 | Harvard | Paling dekat dengan APA: urutan, akhiran tahun, dan inisial sudah ada |
| 2 | Vancouver | Memakai urutan kutipan milik IEEE; tambahan utamanya penyingkatan halaman |
| 3 | Chicago Author-Date | Membawa kebutuhan baru: nama depan lengkap dan *title case* |
| 4 | Chicago Notes-Bibliography | Sebagian besar pola berbagi dengan nomor 3 |
| 5 | MLA 9 | Aturan khusus terbanyak: `---.`, lembaga sama dengan situs, URL tanpa protokol |
