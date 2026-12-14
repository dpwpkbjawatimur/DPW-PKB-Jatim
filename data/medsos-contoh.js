// ANGKA CONTOH untuk pratinjau tampilan. Bukan data asli.
// Saat SHEET_CSV_URL di config.js diisi, data ini otomatis diganti angka dari Google Sheet.
(function () {
  let s = 20261214; const r = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  const hari = d => { const t = new Date(); t.setDate(t.getDate() - d); return t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0"); };
  window.MEDSOS_CONTOH = window.DPC.map(d => ({
    kode: d.kode,
    ig_followers: Math.round(800 + r() * 14000), ig_post_7h: Math.round(r() * 14),
    tiktok_followers: Math.round(r() * 9000), tiktok_post_7h: Math.round(r() * 9),
    posting_terakhir: hari(Math.floor(r() * r() * 16))
  }));
})();
