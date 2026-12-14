// Daftar 38 DPC PKB se-Jawa Timur (29 kabupaten + 9 kota), dikelompokkan per wilayah budaya.
// Akun medsos diisi lewat Google Sheet (lihat README) atau langsung di kolom ig/tiktok/fb/yt di bawah.
window.DPC = [
  ["sby","Kota Surabaya","Arek"],["sda","Kab. Sidoarjo","Arek"],["gsk","Kab. Gresik","Arek"],
  ["mjk-k","Kab. Mojokerto","Arek"],["mjk","Kota Mojokerto","Arek"],["jbg","Kab. Jombang","Arek"],
  ["mlg-k","Kab. Malang","Arek"],["mlg","Kota Malang","Arek"],["btu","Kota Batu","Arek"],
  ["kdr-k","Kab. Kediri","Mataraman"],["kdr","Kota Kediri","Mataraman"],["blt-k","Kab. Blitar","Mataraman"],
  ["blt","Kota Blitar","Mataraman"],["tag","Kab. Tulungagung","Mataraman"],["tgl","Kab. Trenggalek","Mataraman"],
  ["ngj","Kab. Nganjuk","Mataraman"],["mdn-k","Kab. Madiun","Mataraman"],["mdn","Kota Madiun","Mataraman"],
  ["mgt","Kab. Magetan","Mataraman"],["ngw","Kab. Ngawi","Mataraman"],["pon","Kab. Ponorogo","Mataraman"],
  ["pct","Kab. Pacitan","Mataraman"],
  ["tbn","Kab. Tuban","Pantura"],["lmg","Kab. Lamongan","Pantura"],["bjn","Kab. Bojonegoro","Pantura"],
  ["psr-k","Kab. Pasuruan","Tapal Kuda"],["psr","Kota Pasuruan","Tapal Kuda"],["prb-k","Kab. Probolinggo","Tapal Kuda"],
  ["prb","Kota Probolinggo","Tapal Kuda"],["lmj","Kab. Lumajang","Tapal Kuda"],["jbr","Kab. Jember","Tapal Kuda"],
  ["bws","Kab. Bondowoso","Tapal Kuda"],["sit","Kab. Situbondo","Tapal Kuda"],["bwi","Kab. Banyuwangi","Tapal Kuda"],
  ["bkl","Kab. Bangkalan","Madura"],["spg","Kab. Sampang","Madura"],["pmk","Kab. Pamekasan","Madura"],["smp","Kab. Sumenep","Madura"]
].map(([kode, nama, wilayah]) => ({ kode, nama, wilayah, ig: "", tiktok: "", fb: "", yt: "" }));
