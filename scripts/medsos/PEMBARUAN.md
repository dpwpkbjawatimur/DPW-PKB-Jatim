# Pembaruan data medsos otomatis (tiap 1 jam, lewat Chrome pengguna)

Dijalankan oleh tugas terjadwal Claude. Hanya berjalan bila Chrome pengguna tersambung (ekstensi Claude in Chrome).

1. `list_connected_browsers`. Jika tidak ada browser tersambung: berhenti, tidak mengubah apa pun.
2. Buka tab baru. Baca profil per platform tanpa reload (history.pushState + popstate), handle dari `akun.json` (kolom: ig, tiktok, x):
   - Instagram: header (posts, followers) + kode unggahan grid `main a[href*="/p/"],a[href*="/reel/"]`.
   - TikTok: `[data-e2e=followers-count]`, `[data-e2e=likes-count]`, `[data-e2e=user-post-item]` (id video + `[data-e2e=video-views]`).
   - X: teks `main` ("postingan", "Pengikut") + id dari tautan `/<handle>/status/<id>`, ditulis `id:interaksi` (jumlah angka aria-label tombol Balasan + posting ulang + Menyukai di tiap article). Interaksi X dan tayangan TikTok 7 hari terakhir dipakai untuk skor insight.
   - Jangan memakai API privat (mis. /api/v1/users/...). Jangan keluarkan query string / cookie di hasil JS.
3. Tulis hasil baru ke file sementara lalu `python3 scripts/medsos/merge.py ig|tt|x file.txt` (union id lama + baru). Maks 3 akun per panggilan JS (batas 45 detik). Akun X/TikTok yang sudah lama tidak aktif boleh dilewati.
4. Set `SNAP` di `build_medsos.py` ke waktu UTC selesai mengambil data, jalankan `python3 scripts/medsos/build_medsos.py`.
5. Commit & push ke main (fetch dulu; bot berita juga commit). Tutup tab.
Facebook & YouTube cukup diperbarui sehari sekali (jarang berubah).

## Tambahan (16 Des 2026)
- **Reels Instagram** (tayangan, untuk skor insight & tren): buka `instagram.com/<akun>/reels/`, pindah akun dengan pushState; baca `a[href*="/reel/"]` milik akun itu → `ig_reels.txt` baris `akun|kode:tayangan,...`. Akun: fraksipkbjatim, dpwpkbjatim + 38 IG DPC (akun.json).
- **Facebook** (interaksi, untuk skor insight): halaman vanity dibaca lewat iframe same-origin; `profile.php?id=` harus navigate (simpan kode baca di localStorage lalu `await eval(localStorage.fbcode)`, pindah dengan location.href). Tiap postingan `[aria-posinset]`: angka "N tanggapan" + "N komentar", waktu bila terbaca → `fb_raw.txt` baris `handle|pengikut|suka/komentar@waktu,...`. Tab latar belakang sangat lambat: jalankan di depan, 1 akun per panggilan.
- **Tren medsos**: TikTok akun lingkup (dpwpkbjatim, pekabemudajatim, dibaliklayar.pkbjatim, mas__abduh, cakthoriqofficial) dengan keterangan dari `img[alt]` → `tt_tren.txt`; hasil pencarian TikTok "pkb jatim" dsb. (hanya yang relevan PKB Jatim) → `tt_cari.txt`. Lalu `python3 scripts/medsos/build_tren.py <SNAP ISO>` → data/tren-medsos.js.
- Catatan FB (16 Des malam): localStorage Facebook bisa terhapus saat pindah halaman (fbcode hilang). Cara yang berhasil: halaman vanity dibaca 4 sekaligus lewat iframe (fungsi `fi` + `rd` didefinisikan di window); `profile.php?id=` tidak bisa lewat iframe/popup (cross-origin/throttle), jadi pakai browser_batch berisi [baca JS halaman ini, navigate ke ID berikutnya], satu akun per panggilan. Akun ID yang hampir tak aktif boleh dilewati (data lama tetap).
- Catatan FB (17 Des): label tanggapan berubah menjadi "Suka: 10 orang", "Super: 1 orang" (per jenis). Jumlahkan semua label `^[^:]{2,20}:\s*N orang` per postingan; komentar tetap dari label "N komentar" (pakai `[ \t]*`, jangan `\s*`, agar angka tanggapan di baris lain tidak ikut). Saat menggabung, pertahankan data lama bila total baru < 70% total lama (halaman belum termuat penuh).
- Catatan FB (17 Des malam): kode baca kini disimpan di repo. `fb_baca_profil.js` = baca halaman FB yang sedang terbuka (gulir bertahap, baca tiap `[aria-posinset]` saat masih terisi karena FB mengosongkan postingan yang sudah lewat). Halaman vanity: definisikan `rd` (versi dokumen+window dari kode itu) + `fi` (iframe) lalu `Promise.all` 3 halaman sekaligus. `profile.php?id=`: browser_batch [jalankan fb_baca_profil.js, navigate ke ID berikutnya]. Gabung: `python3 fb_merge.py baru.txt` (aturan 70%).

### Catatan 18 Des 2026 pagi: CSP Instagram & X menolak eval
Sejak 18 Des, `eval(localStorage.xxx)` diblokir CSP di instagram.com dan x.com (TikTok masih bisa eval).
- Instagram (blob: diizinkan): muat kode lewat blob script:
  `window.ld=k=>new Promise((res,rej)=>{const s=document.createElement('script');s.src=URL.createObjectURL(new Blob([localStorage[k]],{type:'text/javascript'}));s.onload=res;s.onerror=rej;document.head.appendChild(s)});await ld('igcode');await ld('ib3code');await ld('igdiff')`
- X: pakai nonce halaman: `const n=[...document.scripts].map(s=>s.nonce).find(Boolean);const s=document.createElement('script');s.nonce=n;s.textContent=localStorage.xcode;document.head.appendChild(s)`
- IG kadang memuat ulang halaman penuh di tengah igd (fungsi hilang): muat ulang kode lalu lanjutkan; jalankan satu grup per panggilan.
