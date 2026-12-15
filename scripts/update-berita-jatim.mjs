// Menghimpun berita UMUM Jawa Timur (di luar berita PKB) yang ramai 7 hari terakhir dari Google News RSS,
// mengelompokkan judul yang mirip, lalu menulis data/berita-jatim.js. Dijalankan GitHub Actions tiap 30 menit.
// Uji tanpa internet: node scripts/update-berita-jatim.mjs contoh.xml
import fs from "node:fs";
import vm from "node:vm";

const FILE = new URL("../data/berita-jatim.js", import.meta.url);
const DPC_FILE = new URL("../data/dpc.js", import.meta.url);
const HARI = 7;
const QUERIES = ['"Jawa Timur"', "Jatim", "Surabaya", '"Pemprov Jatim"', "Khofifah", '"Polda Jatim"', '"DPRD Jatim"',
  "Malang", "Sidoarjo", "Jember", "Banyuwangi", "Kediri", "Madura", "Gresik", "Pasuruan", "Probolinggo", "Tuban Bojonegoro", "Madiun Ponorogo"];
// bukan berita PKB, dan bukan "PKB" = Pajak Kendaraan Bermotor yang tetap boleh masuk sebagai berita umum
const PARTAI = /\bpkb\b|kebangkitan bangsa|cak imin|muhaimin|garda bangsa|gus halim/i;
const SAMPAH = /live streaming|link nonton|nonton gratis|jadwal acara|siaran langsung|prediksi skor|togel|slot/i;
const PAJAK = /pajak|samsat|kendaraan|bbnkb|pemutihan/i;

const load = (file, key) => { const ctx = { window: {} }; try { vm.runInNewContext(fs.readFileSync(file, "utf8"), ctx); } catch {} return ctx.window[key]; };
const DPC = load(DPC_FILE, "DPC") || [];
const lama = load(FILE, "BERITA_JATIM") || { items: [] };
const kota = n => n.replace(/^(Kab\.|Kota) /, "");
const JATIM = new RegExp(`jatim|jawa timur|madura|${DPC.map(d => kota(d.nama)).join("|")}|khofifah|emil dardak|unair|\\bits\\b|tanjung perak|juanda|bromo|semeru|suramadu|persebaya|arema|madura united|persik|bonek`, "i");
const LUAR = /malang(?:nya)?\s+(?:melintang)|kediri\s+jawa tengah/i;

const decode = s => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").trim();
const tag = (x, t) => { const m = x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)); return m ? decode(m[1]) : ""; };
const parseRSS = xml => [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, x]) => {
  const sumber = tag(x, "source"); let judul = tag(x, "title");
  if (sumber && judul.endsWith(" - " + sumber)) judul = judul.slice(0, -(sumber.length + 3));
  return { judul, url: tag(x, "link"), tanggal: new Date(tag(x, "pubDate")).toISOString(), sumber: sumber || "Google News" };
});
const STOP = new Set("yang dan di ke dari untuk dengan pada dalam ini itu akan juga oleh soal jadi para bagi atas agar minta jatim jawa timur kota kabupaten".split(" "));
const tok = s => new Set(s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(w => w.length > 2 && !STOP.has(w)));
const mirip = (a, b) => { const A = tok(a), B = tok(b); let i = 0; A.forEach(w => B.has(w) && i++); return i / Math.max(1, Math.min(A.size, B.size)); };
const TOPIK = [["Bencana & cuaca", /banjir|longsor|gempa|erupsi|semeru|cuaca|hujan|angin|kebakaran|bencana|kekeringan/i],
  ["Hukum & kriminal", /polisi|polda|polres|ditangkap|tersangka|korupsi|kejari|kejati|pengadilan|vonis|pembunuhan|narkoba|kpk|penipuan|kecelakaan|tewas/i],
  ["Ekonomi", /ekonomi|harga|umkm|inflasi|investasi|pasar|bank|pinjol|ump|umk|upah|ekspor|petani|beras|nelayan|bansos/i],
  ["Pemerintahan", /pemprov|gubernur|bupati|wali kota|walikota|dprd|apbd|pemkab|pemkot|pilkada|khofifah|kebijakan/i],
  ["Pendidikan & kesehatan", /sekolah|guru|siswa|kampus|universitas|pesantren|santri|rumah sakit|rsud|kesehatan|dbd|stunting|mbg|makan bergizi/i],
  ["Olahraga", /persebaya|arema|persik|madura united|deltras|liga|timnas|pon|atlet|sepak bola/i],
  ["Transportasi & infrastruktur", /tol|jalan|jembatan|kereta|bandara|pelabuhan|bus|mudik|nataru|infrastruktur/i]];
const topik = j => (TOPIK.find(([, r]) => r.test(j)) || ["Umum"])[0];
const dpcDari = j => DPC.filter(d => new RegExp(`\\b${kota(d.nama)}\\b`, "i").test(j)).map(d => d.kode);

async function ambil() {
  if (process.argv[2]) return parseRSS(fs.readFileSync(process.argv[2], "utf8"));
  const all = [];
  for (const q of QUERIES) {
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(q + " when:" + HARI + "d")}&hl=id&gl=ID&ceid=ID:id`;
    try { const r = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 (monitoring-bot)" } }); if (r.ok) all.push(...parseRSS(await r.text())); else console.warn(q, r.status); }
    catch (e) { console.warn(q, e.message); }
  }
  return all;
}

// Tren pencarian Google Trends khusus Jawa Timur (geo ID-JI): kata kunci yang sedang naik + berita terkait
async function ambilTren() {
  const xml = process.argv[3] ? fs.readFileSync(process.argv[3], "utf8") : await fetch("https://trends.google.com/trending/rss?geo=ID-JI", { headers: { "user-agent": "Mozilla/5.0 (monitoring-bot)" } }).then(r => r.ok ? r.text() : "").catch(() => "");
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, x]) => ({
    kata: tag(x, "title"), volume: tag(x, "ht:approx_traffic"), tanggal: new Date(tag(x, "pubDate") || Date.now()).toISOString(),
    berita: [...x.matchAll(/<ht:news_item>([\s\S]*?)<\/ht:news_item>/g)].slice(0, 3).map(([, n]) => ({ judul: tag(n, "ht:news_item_title"), url: tag(n, "ht:news_item_url"), sumber: tag(n, "ht:news_item_source") }))
  })).filter(t => t.kata);
}
const tren = await ambilTren();
const angka = v => parseInt(String(v).replace(/\D/g, "")) || 0;
tren.sort((a, b) => angka(b.volume) - angka(a.volume));
const now = Date.now();
const baru = (await ambil()).filter(b => b.judul && !PARTAI.test(b.judul) && JATIM.test(b.judul) && !LUAR.test(b.judul) && !SAMPAH.test(b.judul) && !(PAJAK.test(b.judul) && /\bpkb\b/i.test(b.judul)));
const kumpulan = [];
for (const b of [...lama.items, ...baru]) {
  if (now - new Date(b.tanggal) > HARI * 864e5 || PARTAI.test(b.judul) || SAMPAH.test(b.judul)) continue;
  const k = kumpulan.find(c => c.url === b.url || mirip(c.judul, b.judul) >= 0.6);
  if (!k) { kumpulan.push({ topik: topik(b.judul), ringkasan: "", lain: [], dpc: dpcDari(b.judul), ...b, lain: b.lain || [] }); continue; }
  if (k.url === b.url || k.sumber === b.sumber || k.lain.some(l => l.sumber === b.sumber)) continue;
  k.lain.push({ sumber: b.sumber, url: b.url });
}
if (!kumpulan.length) { console.log("Tidak ada berita Jatim, file tidak diubah."); process.exit(0); }
const kunciTren = tren.map(t => t.kata.toLowerCase().split(/\s+/).filter(w => w.length > 2)).filter(w => w.length);
for (const k of kumpulan) { const j = k.judul.toLowerCase(); k.hot = kunciTren.some(ws => ws.every(w => j.includes(w))); }
kumpulan.sort((a, b) => (b.lain.length - a.lain.length) || (new Date(b.tanggal) - new Date(a.tanggal)));
const out = { diperbarui: new Date().toISOString(), metode: "Google News RSS + Google Trends (Jawa Timur) otomatis", tren: tren.length ? tren.slice(0, 20) : (lama.tren || []), items: kumpulan.slice(0, 150) };
fs.writeFileSync(FILE, "// Ditulis otomatis oleh scripts/update-berita-jatim.mjs.\nwindow.BERITA_JATIM = " + JSON.stringify(out, null, 2) + ";\n");
console.log(`Tersimpan ${out.items.length} kelompok berita Jatim dari ${baru.length} artikel.`);
