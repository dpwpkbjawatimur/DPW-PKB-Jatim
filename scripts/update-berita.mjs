// Menghimpun berita PKB 7 hari terakhir dari Google News RSS, mengelompokkan judul yang mirip,
// lalu menulis data/berita.js. Dijalankan oleh GitHub Actions tiap 30 menit (lihat .github/workflows).
// Jalankan manual: node scripts/update-berita.mjs   (uji tanpa internet: node scripts/update-berita.mjs contoh.xml)
import fs from "node:fs";
import vm from "node:vm";

const FILE = new URL("../data/berita.js", import.meta.url);
const DPC_FILE = new URL("../data/dpc.js", import.meta.url);
// Anggota Fraksi PKB DPRD Jatim 2024-2029 (sumber: daftar caleg terpilih, suarasurabaya.net)
const DPRD = ["Musyafak Rouf", "Anik Maslachah", "Sriatun", "Aida Fitriati", "Multazamudz Dzikri", "Ma'mulah Harun", "Ubaidillah", "Yoyok Mulyadi",
  "Anang Akhmad Syaifuddin", "Lailatul Qodriyah", "Hikmah Bafaqih", "Khofidah", "Ahmad Tamim", "Laili Abidah", "Erjik Bintoro", "Siti Mukiyarti",
  "Ahmad Athoillah", "Salim Azhar", "Muhammad Ashari", "Abdullah Muhdi", "Fauzan Fuadi", "Muhammad Mughni", "Makin Abbas", "Abdul Qodir",
  "Fauzan Ja'far", "Nur Faizin"];
// Anggota Fraksi PKB DPR RI dapil Jatim 2024-2029 (sumber: merdeka.com, pergantian KPU via rmol.id)
const DPR = ["Arzeti Bilbina", "Faisol Riza", "Anisah Syakur", "Nihayatul Wafiroh", "Nasim Khan", "Rivqy Abdul Halim", "Muhammad Khozin",
  "Hasanuddin Wahid", "Rino Lande", "Anggia Erma Rini", "An'im Falachuddin", "Iman Sukri", "Rusdi Kirana", "Halim Iskandar", "Anna Mu'awanah",
  "Ratna Juwita Sari", "Jazilul Fawaid", "Syafiuddin"];
const atau = (L, n) => { const g = []; for (let i = 0; i < L.length; i += n) g.push("(" + L.slice(i, i + n).map(x => `"${x}"`).join(" OR ") + ")"); return g; };
const KOTA_DPC = ["Surabaya", "Sidoarjo", "Gresik", "Mojokerto", "Jombang", "Malang", "Batu", "Kediri", "Blitar", "Tulungagung", "Trenggalek", "Nganjuk",
  "Madiun", "Magetan", "Ngawi", "Ponorogo", "Pacitan", "Tuban", "Lamongan", "Bojonegoro", "Pasuruan", "Probolinggo", "Lumajang", "Jember", "Bondowoso",
  "Situbondo", "Banyuwangi", "Bangkalan", "Sampang", "Pamekasan", "Sumenep"];
const MEDIA = ["beritajatim.com", "jatimtimes.com", "detik.com/jatim", "jatim.antaranews.com", "suarasurabaya.net", "liputanjatim.com", "radarsurabaya.jawapos.com",
  "jatim.times.co.id", "kompas.com", "surabaya.kompas.com", "jatimnow.com", "lensajatim.id", "surya.co.id", "memorandum.co.id", "kabarjatim.com", "nu.or.id"];
const QUERIES = [
  '"PKB" "Jawa Timur"', '"PKB Jatim"', '"DPW PKB Jatim"', '"DPW PKB Jawa Timur"', '"Fraksi PKB" Jatim', '"Fraksi PKB" "DPRD Jatim"', '"FPKB" Jatim', '"DPC PKB"',
  '"Partai Kebangkitan Bangsa" Jatim', '"Cak Imin" Jatim', '"Gus Halim" PKB', '"Garda Bangsa" Jatim', '"Perempuan Bangsa" Jatim', '"PKB" DPRD Jatim',
  ...atau(KOTA_DPC, 8).map(g => '"DPC PKB" ' + g), ...atau(KOTA_DPC, 8).map(g => '"Fraksi PKB" ' + g),
  ...atau(DPRD, 6).map(g => g + " DPRD"), ...atau(DPR, 6).map(g => g + " (PKB OR DPR)"),
  ...MEDIA.map(m => `PKB site:${m}`)
];
const NAMA = new RegExp([...DPRD, ...DPR].map(n => n.replace(/[.*+?^${}()|[\]\\']/g, ".?")).join("|"), "i");
// "PKB" juga singkatan Pajak Kendaraan Bermotor: buang judul seperti ini
const BUANG = /pajak|kendaraan|bbnkb|pemutihan|samsat|denda pkb|tunggakan/i;
const HARI = 7;

const load = (file, key) => { const ctx = { window: {} }; try { vm.runInNewContext(fs.readFileSync(file, "utf8"), ctx); } catch {} return ctx.window[key]; };
const DPC = load(DPC_FILE, "DPC") || [];
const lama = load(FILE, "BERITA") || { items: [] };

const decode = s => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").trim();
const tag = (x, t) => { const m = x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)); return m ? decode(m[1]) : ""; };
const parseRSS = xml => [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, x]) => {
  const sumber = tag(x, "source"); let judul = tag(x, "title");
  if (sumber && judul.endsWith(" - " + sumber)) judul = judul.slice(0, -(sumber.length + 3));
  return { judul, url: tag(x, "link"), tanggal: new Date(tag(x, "pubDate")).toISOString(), sumber: sumber || "Google News" };
});

const STOP = new Set("yang dan di ke dari untuk dengan pada dalam ini itu akan juga oleh soal jadi para bagi atas agar minta".split(" "));
const tok = s => new Set(s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(w => w.length > 2 && !STOP.has(w)));
const mirip = (a, b) => { const A = tok(a), B = tok(b); let i = 0; A.forEach(w => B.has(w) && i++); return i / Math.max(1, Math.min(A.size, B.size)); };
const kota = n => n.replace(/^(Kab\.|Kota) /, "");
const NASIONAL = /cak imin|muhaimin|dpp pkb|dpr ri|fpkb dpr|fraksi pkb dpr|menteri|kementerian|nasional|presiden|prabowo|pilkada lewat dprd|partai kebangkitan bangsa/i;
const LUAR = /jawa barat|jabar|jawa tengah|jateng|diy|jogja|yogyakarta|bandung|sulsel|sulawesi|sumatera|kalimantan|riau|banten|jakarta|bali|ntb|ntt|papua barat|aceh|lampung|depok|bekasi|bogor|tangsel|karawang|kuningan|majalengka|kapuas|kuansing|gunungkidul|buton/i;
const cakupan = j => NAMA.test(j) || /jatim|jawa timur|surabaya/i.test(j) || DPC.some(d => new RegExp(`\\b${kota(d.nama)}\\b`, "i").test(j)) ? "Jatim" : NASIONAL.test(j) && !LUAR.test(j) ? "Nasional" : "Luar Jatim";
const TOPIK = [["Ekonomi", /pinjol|umkm|ekonomi|kredit|bank|petani|nelayan/i], ["Pemilu", /pilkada|pilgub|pemilu|caleg|elektabilitas|survei|koalisi/i],
  ["Organisasi", /muscab|muswil|pelantikan|kader|konsolidasi|garda bangsa|pengurus/i], ["Kemanusiaan", /bencana|banjir|posko|bantuan|papua|korban/i],
  ["Pendidikan", /pesantren|sekolah|guru|santri|pendidikan/i], ["Legislasi", /dprd|dpr|fraksi|perda|ruu|anggaran/i]];
const topik = j => (TOPIK.find(([, r]) => r.test(j)) || ["Politik"])[0];
const dpcDari = j => DPC.filter(d => new RegExp(`\\b${kota(d.nama)}\\b`, "i").test(j)).map(d => d.kode);

async function ambil() {
  if (process.argv[2]) return parseRSS(fs.readFileSync(process.argv[2], "utf8"));
  const all = [];
  for (const q of QUERIES) {
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(q + " when:" + HARI + "d")}&hl=id&gl=ID&ceid=ID:id`;
    try { const r = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 (monitoring-bot)" } }); if (r.ok) all.push(...parseRSS(await r.text())); else console.warn(q, r.status); }
    catch (e) { console.warn(q, e.message); }
    await new Promise(r => setTimeout(r, 400));
  }
  return all;
}

const now = Date.now();
const baru = (await ambil()).filter(b => b.judul && !BUANG.test(b.judul) && (/pkb|kebangkitan bangsa|cak imin|muhaimin|garda bangsa|gus halim|perempuan bangsa/i.test(b.judul) || NAMA.test(b.judul)));
// gabungkan dengan item lama (menjaga ringkasan yang sudah ditulis manual), buang yang lewat 7 hari
const kumpulan = [];
for (const b of [...lama.items.map(i => ({ ...i, cakupan: cakupan(i.judul) })), ...baru]) {
  if (now - new Date(b.tanggal) > HARI * 864e5) continue;
  const k = kumpulan.find(c => c.url === b.url || mirip(c.judul, b.judul) >= 0.6);
  if (!k) { kumpulan.push({ cakupan: cakupan(b.judul), topik: topik(b.judul), ringkasan: "", lain: [], dpc: dpcDari(b.judul), ...b }); continue; }
  if (k.url === b.url || k.sumber === b.sumber || (k.lain || []).some(l => l.sumber === b.sumber)) continue;
  (k.lain ||= []).push({ sumber: b.sumber, url: b.url });
}
if (!kumpulan.length) { console.log("Tidak ada berita baru, file tidak diubah."); process.exit(0); }
kumpulan.sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal));
const out = { diperbarui: new Date().toISOString(), metode: "Google News RSS otomatis", items: kumpulan.slice(0, 300) };
fs.writeFileSync(FILE, "// Ditulis otomatis oleh scripts/update-berita.mjs. Ringkasan boleh diisi manual, akan dipertahankan.\nwindow.BERITA = " + JSON.stringify(out, null, 2) + ";\n");
console.log(`Tersimpan ${out.items.length} kelompok berita dari ${baru.length} artikel baru.`);
