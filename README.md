# Geats portfolio

Portfolio Akhmad Fauzi, vanilla HTML/CSS/JavaScript dengan ES modules. Tidak ada framework, bundler, atau build step. Three.js dipin ke `0.160.0` melalui import map jsDelivr. Font Instrument Sans dan Geist Mono memakai Google Fonts.

## Jalankan lokal

```sh
npx serve@14.2.4 -l 4173
```

Buka `http://localhost:4173`. Gunakan server, bukan `file://`, karena modul JavaScript membutuhkan HTTP. `serve.json` memberi respons gambar transparan untuk slot screenshot yang belum diisi, sehingga placeholder tetap tampil tanpa request 404. File gambar nyata selalu didahulukan.

Deploy di Vercel sebagai situs statis, tanpa build command, dengan root repository sebagai output. `vercel.json` memakai urutan filesystem lalu fallback gambar. Hosting statis lain tetap dapat digunakan; gambar gagal dimuat tetap menjadi placeholder, tetapi tambahkan aturan fallback setara jika ingin menghindari 404 di console.

## Struktur

- `index.html`: struktur halaman, metadata, dialog proyek dan lightbox.
- `assets/css/styles.css`: token warna (void black, lime, violet, ice), tipografi Syne / Instrument Sans / Geist Mono, layout pinned, responsif, reduced motion, fallback tanpa WebGL.
- `assets/js/main.js`: render konten, orkestrasi scroll (hero, proyek horizontal, timeline), modal, loader, boot scene.
- `assets/js/core-scene.js`: laptop three.js yang dirakit saat load, menyebar menjadi komponen saat hero di-scroll, lalu menyatu kembali di Contact. Arah sebar tiap komponen diatur lewat `S(x, y, z, rx, ry, rz)`.
- `assets/js/tech-icons.js`: peta nama teknologi ke file di `assets/icons/`. Teknologi baru: tambahkan SVG dan satu baris di peta ini.
- `assets/icons/`: logo dari Devicon dan Simple Icons, ikon konsep dari Lucide (warna beberapa ikon disesuaikan untuk latar gelap).
- `assets/about/`: `fauzi.webp` dan `geats.webp`, foto tanpa latar dengan ukuran dan posisi yang sama (592 × 1504) agar efek reveal tepat bertumpuk.
- `assets/js/fx.js`: cursor kustom, elemen magnetik, split text, scramble, reveal, counter, efek henshin (hover membuka area Geats, klik/ketuk mengubah penuh), spotlight, jam lokal, smooth scroll Lenis (CDN, opsional).
- `assets/js/i18n.js` + `assets/js/i18n-v2.js`: kamus EN/ID; `i18n-v2.js` berisi teks redesign.
- `assets/js/projects-data.js`: satu sumber data kartu dan modal proyek.
- `assets/projects/<slug>/`: tiga slot screenshot tiap proyek; `01.webp` juga menjadi cover kartu.

Debug: `?debug` menampilkan `window.__scene.bench(n)` (ms per frame), `?nolenis` mematikan smooth scroll.

## Isi proyek

Letakkan gambar rasio **16:10**, disarankan 1600 × 1000 px, di:

```text
assets/projects/finance-workspace-api/01.webp
assets/projects/finance-workspace-api/02.webp
assets/projects/finance-workspace-api/03.webp
assets/projects/papanclip/01.webp
assets/projects/papanclip/02.webp
assets/projects/papanclip/03.webp
assets/projects/easykan/01.webp
assets/projects/easykan/02.webp
assets/projects/easykan/03.webp
assets/projects/K2-Net/01.webp
assets/projects/K2-Net/02.webp
assets/projects/K2-Net/03.webp
assets/projects/antre-in/01.webp
assets/projects/antre-in/02.webp
assets/projects/antre-in/03.webp
assets/projects/namikulo-course/01.webp
assets/projects/namikulo-course/02.webp
assets/projects/namikulo-course/03.webp
```

Gambar muncul otomatis setelah file tersedia; tidak perlu mengubah JavaScript. Screenshot memakai lazy loading, rasio tetap, crop `object-fit: cover`, dan lightbox. File kosong/tidak valid tetap menjadi placeholder. Gambar transparan 1 × 1 px hanya penanda teknis untuk file yang belum tersedia, bukan screenshot contoh. Tiga screenshot Namikulo Course dikonversi dari PNG ke WebP tanpa memotong isi; PNG asli tetap tersimpan lokal dan diabaikan Git.

Isi `links.live` dan `links.repo` dalam `projects-data.js` dengan URL publik yang sudah dikonfirmasi. Nilai kosong menandakan akses privat: modal menampilkan keterangan serta tautan email untuk membahas detail proyek, dengan judul proyek dalam subjek. Tautan publik yang sudah tersedia tetap ditampilkan. Peran Papanclip adalah Full-Stack Developer, Finance Workspace API adalah Backend Developer, EasyKan, K2-Net, dan Antre-In adalah Full-Stack Developer, serta Namikulo Course adalah Full-Stack Developer & QA. Papanclip memakai `tech` untuk daftar singkat di kartu dan `techGroups` untuk stack lengkap di modal; proyek lain dapat memakai `previewTech` untuk kartu. `problem` dan `contribution` menambahkan konteks proyek secara opsional. Semua peran dan keterangan akses tersedia dalam EN/ID.

Deep link contoh: `/#project=finance-workspace-api`. Modal mendukung Tab/Shift+Tab, Escape, backdrop, tombol sebelumnya/berikutnya, browser Back/Forward, dan pengembalian fokus ke kartu pemicu.

## Arah desain (redesign imersif)

Hero menampilkan laptop 3D utuh. Saat di-scroll, hero tetap di tempat sementara laptop terlepas dan komponennya menyebar ke seluruh layar, lalu keluar dari layar ketika About masuk. Di Contact semua komponen menyatu kembali. About menampilkan foto satu badan yang berubah menjadi Kamen Rider Geats Mark IX mengikuti kursor.

- Proyek tampil sebagai galeri horizontal pinned dengan kartu berperspektif 3D (desktop ≥1025px); di layar kecil menjadi daftar vertikal.
- Reduced motion: tanpa loader animasi, tanpa smooth scroll, tanpa animasi idle, dan laptop tidak menyebar.
- WebGL tidak tersedia, kehilangan context, atau perangkat ≤2 core / ≤2 GB: latar gradien statis dan hero tidak di-pin.
- Ringan: tanpa postprocessing/bloom, glow redup tanpa clipping, MeshStandardMaterial, 600 bintang (260 mobile), tanpa grain dan backdrop blur. Pixel ratio dibatasi (1.5 desktop, 1.25 mobile) dan turun otomatis bila frame lambat; saat inti tersembunyi hanya 1 dari 3 frame dirender; render berhenti saat tab tersembunyi.

## TODO pemilik

- [ ] Perbarui screenshot apabila tampilan proyek berubah; 18 screenshot untuk enam proyek sudah tersedia.
- [ ] Tentukan apakah Namikulo Course perlu ditambahkan ke CV pada revisi berikutnya.
- [ ] Perbarui narasi Papanclip jika evaluasi kualitas bahasa AI menghasilkan perubahan; jangan mengklaim akurasi atau stabilitas penuh tanpa bukti.
- [ ] Sesuaikan ringkasan CV dengan kata kunci lowongan yang dituju; tata letak yang mudah dibaca ATS tidak menjamin lolos seleksi.

`QA.md` dan `docs/qa/` menyimpan hasil verifikasi lokal dan diabaikan Git, bersama `.agents/`, cache, serta konfigurasi pribadi. File aplikasi, screenshot proyek, dan konfigurasi hosting tetap disimpan di repository.

## Deployment

Repository terhubung ke Vercel. Push ke `main` memicu deployment produksi. Situs memakai preset Other, tanpa build command, dengan root repository sebagai output; tidak perlu menjalankan server lokal untuk pengunjung. Semua file dalam `assets/` harus ikut dipublikasikan bersama `index.html`, foto, favicon, dan PDF. `vercel.json` sudah menyertakan aturan fallback screenshot dan unduhan CV.

Domain produksi: https://geats-portfolio.vercel.app/. Canonical, `og:url`, serta URL gambar Open Graph/Twitter memakai domain ini.
