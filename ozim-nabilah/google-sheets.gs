// Buku tamu Ozim & Nabilah: menyatukan catatan dari semua perangkat petugas.
// Tempel di Apps Script milik spreadsheet, lalu terapkan sebagai aplikasi web (akses: Siapa saja).
var KOLOM = ['Nama', 'Kategori', 'Jumlah hadir', 'Jam', 'Status', 'id', 'waktu', 'ubah'];

function lembar_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var s = ss.getSheetByName('Kehadiran') || ss.insertSheet('Kehadiran');
  if (s.getLastRow() === 0) {
    s.getRange(1, 1, 1, KOLOM.length).setValues([KOLOM]).setFontWeight('bold');
    s.setFrozenRows(1);
    s.hideColumns(6, 3);
  }
  return s;
}

function teks_(v, n) { return "'" + String(v === undefined || v === null ? '' : v).slice(0, n); }

function doPost(e) {
  var kunci = LockService.getScriptLock();
  kunci.waitLock(20000);
  try {
    var masuk = JSON.parse(e.postData.contents).baris || [];
    var s = lembar_();
    var n = s.getLastRow() - 1;
    var isi = n > 0 ? s.getRange(2, 1, n, KOLOM.length).getValues() : [];
    var letak = {};
    isi.forEach(function (b, i) { letak[String(b[5])] = i; });
    masuk.slice(0, 2000).forEach(function (r) {
      var i = letak[r.id];
      if (i !== undefined && Number(isi[i][7]) >= Number(r.ubah)) return;
      var jam = Utilities.formatDate(new Date(Number(r.waktu)), 'Asia/Jakarta', 'dd/MM/yyyy HH:mm');
      var b = [teks_(r.nama, 100), teks_(r.kategori, 40), Number(r.jumlah) || 1, teks_(jam, 20),
               r.hapus ? 'Dihapus' : 'Hadir', teks_(r.id, 40), Number(r.waktu), Number(r.ubah)];
      if (i === undefined) { i = isi.length; letak[r.id] = i; isi.push(b); } else { isi[i] = b; }
      s.getRange(i + 2, 1, 1, KOLOM.length).setValues([b]);
    });
    SpreadsheetApp.flush();
    var bersih = function (v) { return String(v).replace(/^'/, ''); };
    var keluar = isi.filter(function (b) { return b[5]; }).map(function (b) {
      return { id: bersih(b[5]), nama: bersih(b[0]), kategori: bersih(b[1]), jumlah: Number(b[2]) || 1,
               waktu: Number(b[6]), ubah: Number(b[7]), hapus: b[4] === 'Dihapus' };
    });
    return ContentService.createTextOutput(JSON.stringify({ baris: keluar })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    kunci.releaseLock();
  }
}

function doGet() { return ContentService.createTextOutput('Buku tamu Ozim & Nabilah aktif.'); }
