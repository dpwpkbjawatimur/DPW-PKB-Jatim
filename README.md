# Media Monitoring DPC PKB se-Jawa Timur

Situs statis (HTML/CSS/JS, tanpa server) untuk memantau akun media sosial 38 DPC PKB se-Jawa Timur
dan berita PKB yang sedang trending selama 7 hari terakhir. Bisa dibuka siapa saja tanpa login.

## Membuka di komputer
Klik dua kali `index.html`. Semua data dimuat dari folder `data/`.

## Isi folder
| File | Fungsi |
|---|---|
| `index.html`, `style.css`, `app.js` | Tampilan dan logika dasbor |
| `config.js` | Pengaturan: tautan Google Sheet dan interval muat ulang |
| `data/dpc.js` | Daftar 38 DPC per wilayah (Arek, Mataraman, Pantura, Tapal Kuda, Madura) |
| `data/berita.js` | Berita 7 hari terakhir. Ditulis ulang otomatis tiap 30 menit |
| `data/medsos-contoh.js` | Angka CONTOH untuk pratinjau. Tidak dipakai lagi setelah Google Sheet terhubung |
| `scripts/update-berita.mjs` | Pengambil berita dari Google News RSS |
| `.github/workflows/update-berita.yml` | Jadwal otomatis GitHub Actions |

## 1. Mengisi data medsos DPC (realtime lewat Google Sheet)
Instagram dan TikTok tidak menyediakan data akun orang lain secara gratis tanpa izin pemilik akun,
jadi angka diisi oleh admin media tiap DPC di satu Google Sheet bersama. Begitu sheet diubah,
dasbor ikut berubah pada muat ulang berikutnya (default 5 menit).

1. Buat Google Sheet dengan baris judul persis seperti ini:
   `kode,nama,ig,ig_followers,ig_post_7h,tiktok,tiktok_followers,tiktok_post_7h,fb,yt,posting_terakhir`
2. Isi satu baris per DPC. `kode` boleh dikosongkan asal `nama` diisi (misalnya `Kab. Sidoarjo`).
   `ig` dan `tiktok` cukup nama akun tanpa @, `fb` dan `yt` berupa tautan lengkap,
   `posting_terakhir` berformat `2026-12-14`.
3. File > Bagikan > Publikasikan ke web > pilih sheet > format **CSV** > Publikasikan. Salin tautannya.
4. Tempel tautan itu di `config.js` pada `SHEET_CSV_URL`. Pita kuning "angka contoh" otomatis hilang.

Tip: beri hak edit sheet ke admin tiap DPC, atau pakai Google Form yang tersambung ke sheet itu.

## 2. Berita trending otomatis
`scripts/update-berita.mjs` mengambil berita dari Google News (kata kunci di `QUERIES`), membuang berita
"PKB" yang berarti Pajak Kendaraan Bermotor, mengelompokkan judul yang mirip, lalu mengurutkan
menurut jumlah media yang memberitakan dan kebaruan. Ringkasan yang diisi manual di `data/berita.js`
tetap dipertahankan.

## 3. Menayangkan gratis (GitHub Pages)
1. Buat repositori publik di GitHub, unggah seluruh isi folder ini.
2. Settings > Pages > Deploy from a branch > `main` / root. Situs tayang di `https://<akun>.github.io/<repo>/`.
3. Settings > Actions > General > Workflow permissions > **Read and write**. Berita akan diperbarui tiap 30 menit.
   Bisa juga dijalankan manual dari tab Actions > Perbarui berita PKB > Run workflow.

Alternatif gratis lain: Netlify atau Cloudflare Pages (seret folder ke dasbornya), tetapi pembaruan
berita otomatis tetap butuh GitHub Actions atau penjadwal sejenis.

## Yang bisa diubah berikutnya
- Kata kunci berita: `QUERIES` di `scripts/update-berita.mjs`.
- Batas status Aktif/Cukup/Pasif: fungsi `loadMedsos` di `app.js`.
- Warna: variabel `--g1`, `--g2`, `--g3`, `--lime` di awal `style.css`.


## Data medsos (IG, TikTok, X, Facebook)
- `data/medsos.js` adalah snapshot dari profil publik tiap akun DPC (daftar akun dari spreadsheet tim media + pencarian manual).
- Bahan mentah dan rumus skor ada di `scripts/medsos/` (`akun.json` = handle per DPC). Perbarui angka lalu jalankan `python3 scripts/medsos/build_medsos.py`.
- Skor 0-100 = peringkat persentil antar-38 DPC: Insight (pengikut 4 platform + suka TikTok), Kualitas (median tayangan TikTok 30 hari + tayangan per pengikut), Kuantitas (unggahan 7/30 hari IG+TikTok+X + jumlah platform aktif). Gabungan = 35/30/35.
- Facebook hanya pengikut/teman (tanggal unggahan tidak terbaca).

## Berita trending Jawa Timur (umum)
`scripts/update-berita-jatim.mjs` menghimpun berita umum Jatim (bukan berita PKB) ke `data/berita-jatim.js`, ikut workflow yang sama tiap 30 menit.
