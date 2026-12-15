# Pembaruan data medsos otomatis (tiap 2 jam, lewat Chrome pengguna)

Dijalankan oleh tugas terjadwal Claude. Hanya berjalan bila Chrome pengguna tersambung (ekstensi Claude in Chrome).

1. `list_connected_browsers`. Jika tidak ada browser tersambung: berhenti, tidak mengubah apa pun.
2. Buka tab baru. Baca profil per platform tanpa reload (history.pushState + popstate), handle dari `akun.json` (kolom: ig, tiktok, x):
   - Instagram: header (posts, followers) + kode unggahan grid `main a[href*="/p/"],a[href*="/reel/"]`.
   - TikTok: `[data-e2e=followers-count]`, `[data-e2e=likes-count]`, `[data-e2e=user-post-item]` (id video + `[data-e2e=video-views]`).
   - X: teks `main` ("postingan", "Pengikut") + id dari tautan `/<handle>/status/<id>`.
   - Jangan memakai API privat (mis. /api/v1/users/...). Jangan keluarkan query string / cookie di hasil JS.
3. Gabungkan ke `ig_raw.txt`, `tt_raw.txt`, `x_raw.txt` (union id lama + baru; angka pengikut terbaru).
4. Set `SNAP` di `build_medsos.py` ke waktu UTC selesai mengambil data, jalankan `python3 scripts/medsos/build_medsos.py`.
5. Commit & push ke main (fetch dulu; bot berita juga commit). Tutup tab.
Facebook & YouTube cukup diperbarui sehari sekali (jarang berubah).
