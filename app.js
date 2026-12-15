{
const $ = id => document.getElementById(id);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nf = new Intl.NumberFormat("id-ID");
const fmtK = n => n >= 10000 ? (n / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 }) + " rb" : nf.format(n);
const TZ = { timeZone: "Asia/Jakarta" };
const tgl = d => new Date(d).toLocaleDateString("id-ID", { ...TZ, day: "numeric", month: "short", year: "numeric" });
const tglJam = d => new Date(d).toLocaleString("id-ID", { ...TZ, day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) + " WIB";
const C = window.CONFIG || {};
const WIL = ["Arek", "Mataraman", "Pantura", "Tapal Kuda", "Madura"];
const state = { tampil: 12, berita: "", q: "", wil: "", stat: "", sort: "post" };
let rows = [], demo = true;

// jam live
const tick = () => { $("jam").textContent = new Date().toLocaleTimeString("id-ID", { ...TZ, hour: "2-digit", minute: "2-digit", second: "2-digit" }); };
tick(); setInterval(tick, 1000);

// CSV sederhana (mendukung tanda kutip)
const parseCSV = txt => {
  const out = []; let row = [], cur = "", q = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (q) { if (c === '"' && txt[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true; else if (c === ",") { row.push(cur); cur = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && txt[i + 1] === "\n") i++; row.push(cur); out.push(row); row = []; cur = ""; }
    else cur += c;
  }
  if (cur || row.length) { row.push(cur); out.push(row); }
  const [h, ...rest] = out; const keys = h.map(k => k.trim().toLowerCase());
  return rest.filter(r => r.some(x => x.trim())).map(r => Object.fromEntries(keys.map((k, i) => [k, (r[i] || "").trim()])));
};
const norm = s => String(s).toLowerCase().replace(/kabupaten|kab\.|kota|dpc|pkb/g, "").replace(/[^a-z]/g, "");

async function loadMedsos() {
  let src = window.MEDSOS_CONTOH; demo = true;
  if (C.SHEET_CSV_URL) {
    try {
      const r = await fetch(C.SHEET_CSV_URL + (C.SHEET_CSV_URL.includes("?") ? "&" : "?") + "t=" + Date.now());
      if (!r.ok) throw new Error(r.status);
      src = parseCSV(await r.text()); demo = false;
    } catch (e) { console.warn("Sheet gagal dimuat, memakai angka contoh", e); }
  }
  const byKey = new Map(); src.forEach(s => { if (s.kode) byKey.set(s.kode, s); if (s.nama) byKey.set(norm(s.nama), s); });
  const now = new Date();
  rows = window.DPC.map(d => {
    const s = byKey.get(d.kode) || byKey.get(norm(d.nama)) || {};
    const n = k => Number(String(s[k] || "0").replace(/\./g, "").replace(",", ".")) || 0;
    const last = s.posting_terakhir ? new Date(s.posting_terakhir + "T12:00:00+07:00") : null;
    const age = last && !isNaN(last) ? Math.max(0, Math.floor((now - last) / 864e5)) : null;
    const status = age == null ? "Kosong" : age <= 2 ? "Aktif" : age <= 7 ? "Cukup" : "Pasif";
    return { ...d, ig: s.ig || d.ig, tiktok: s.tiktok || d.tiktok, fb: s.fb || d.fb, yt: s.yt || d.yt,
      fol: n("ig_followers") + n("tiktok_followers"), igf: n("ig_followers"), ttf: n("tiktok_followers"),
      post: n("ig_post_7h") + n("tiktok_post_7h"), last, age, status };
  });
  $("demo").hidden = !demo;
}

// berita: skor trending = liputan (jumlah media) x 3 + kebaruan
function beritaList() {
  const B = window.BERITA || { items: [] };
  const ref = new Date(B.diperbarui || Date.now());
  const items = B.items.map(it => {
    const age = (ref - new Date(it.tanggal)) / 864e5;
    const liputan = 1 + (it.lain || []).length;
    return { ...it, age, liputan, skor: liputan * 2 + Math.max(0, 7 - age) + (it.cakupan === "Jatim" ? 5 : it.cakupan === "Nasional" ? 2.5 : 0) };
  }).filter(it => it.age <= 7.5).sort((a, b) => b.skor - a.skor);
  return { B, items };
}
const mentions = (d, items) => items.filter(it => (it.dpc || []).includes(d.kode) || norm(it.judul).includes(norm(d.nama)) && norm(d.nama).length > 4).length;

function renderKpi(items) {
  const tot = rows.reduce((a, r) => a + r.fol, 0), post = rows.reduce((a, r) => a + r.post, 0);
  const aktif = rows.filter(r => r.status === "Aktif").length;
  $("kpis").innerHTML = [
    [items.length, "Berita PKB trending", "7 hari terakhir"],
    ["38", "DPC dipantau", "29 kabupaten + 9 kota"],
    [fmtK(tot), "Total pengikut", "Instagram + TikTok"],
    [nf.format(post), "Unggahan 7 hari", `${aktif} DPC aktif (${Math.round(aktif / 38 * 100)}%)`]
  ].map(([b, s, m]) => `<div class="kpi"><b>${esc(b)}</b><span>${esc(s)}</span><small>${esc(m)}</small></div>`).join("");
}

function renderNews(B, items) {
  const all = items.filter(i => !state.berita || i.cakupan === state.berita), list = all.slice(0, state.tampil);
  const max = Math.max(1, ...items.map(i => i.skor));
  $("beritaSub").textContent = `${all.length} berita, diurutkan dari jumlah media yang memberitakan, kebaruan, dan kedekatan dengan Jatim. Diperbarui ${tglJam(B.diperbarui)}.`;
  $("more").hidden = all.length <= state.tampil;
  $("news").innerHTML = list.length ? list.map((it, i) => `
    <article class="nw${i === 0 ? " top" : ""}">
      <div class="meta"><span class="rk">#${i + 1}</span><span class="tag">${esc(it.cakupan)}</span><span class="tag">${esc(it.topik || "Berita")}</span><span>${esc(it.sumber)} · ${esc(tgl(it.tanggal))}</span></div>
      <h3><a href="${esc(it.url)}" target="_blank" rel="noopener">${esc(it.judul)}</a></h3>
      ${it.ringkasan ? `<p>${esc(it.ringkasan)}</p>` : ""}
      ${(it.lain || []).length ? `<div class="also">Juga diberitakan: ${it.lain.map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.sumber)}</a>`).join(", ")}</div>` : ""}
      <div class="heat"><span>Tingkat ramai</span><span class="t"><i style="width:${Math.round(it.skor / max * 100)}%"></i></span><span>${it.liputan} media</span></div>
    </article>`).join("") : `<p class="empty">Belum ada berita pada filter ini.</p>`;
}

function renderRank() {
  const top = [...rows].sort((a, b) => b.post - a.post).slice(0, 10), max = Math.max(1, top[0]?.post || 1);
  $("rank").innerHTML = top.map(r => `<li><div><div class="n">${esc(r.nama)}</div><div class="t"><i style="width:${r.post / max * 100}%"></i></div></div><b>${r.post}</b></li>`).join("");
  const w = WIL.map(n => { const g = rows.filter(r => r.wilayah === n); return [n, g.length ? g.reduce((a, r) => a + r.post, 0) / g.length : 0]; });
  const wm = Math.max(1, ...w.map(x => x[1]));
  $("wil").innerHTML = w.map(([n, v]) => `<div class="row"><span>${esc(n)}</span><span class="t"><i style="width:${v / wm * 100}%"></i></span><b>${v.toFixed(1)}</b></div>`).join("") + `<p class="sub" style="font-size:13px">Rata-rata unggahan per DPC</p>`;
  const st = ["Aktif", "Cukup", "Pasif", "Kosong"].map(s => [s, rows.filter(r => r.status === s).length]).filter(x => x[0] !== "Kosong" || x[1]);
  $("stat").innerHTML = st.map(([n, v]) => `<div class="row"><span>${n === "Kosong" ? "Belum ada data" : n}</span><span class="t"><i style="width:${v / 38 * 100}%;background:${{ Aktif: "var(--g3)", Cukup: "var(--hot)", Pasif: "var(--off)" }[n] || "var(--mute)"}"></i></span><b>${v}</b></div>`).join("");
}

const acc = (label, v, base) => v ? `<a href="${esc(/^https?:/.test(v) ? v : base + v.replace(/^@/, ""))}" target="_blank" rel="noopener">${label} ${esc(/^https?:/.test(v) ? "" : "@" + v.replace(/^@/, ""))}</a>` : "";
function renderCards(items) {
  let list = rows.filter(r => (!state.wil || r.wilayah === state.wil) && (!state.stat || r.status === state.stat) && (!state.q || r.nama.toLowerCase().includes(state.q)));
  list.sort(state.sort === "nama" ? (a, b) => a.nama.localeCompare(b.nama) : state.sort === "fol" ? (a, b) => b.fol - a.fol : (a, b) => b.post - a.post);
  $("dpcSub").textContent = `Menampilkan ${list.length} dari 38 DPC`;
  $("cards").innerHTML = list.length ? list.map(r => {
    const links = acc("IG", r.ig, "https://instagram.com/") + acc("TikTok", r.tiktok, "https://tiktok.com/@") + (r.fb ? `<a href="${esc(r.fb)}" target="_blank" rel="noopener">Facebook</a>` : "") + (r.yt ? `<a href="${esc(r.yt)}" target="_blank" rel="noopener">YouTube</a>` : "");
    const m = mentions(r, beritaList().items);
    return `<article class="cd">
      <header><div><h3>${esc(r.nama)}</h3><div class="w">${esc(r.wilayah)}</div></div><span class="st ${r.status}">${r.status === "Kosong" ? "Belum ada data" : r.status}</span></header>
      <div class="nums"><div><b>${fmtK(r.igf)}</b><span>Pengikut IG</span></div><div><b>${fmtK(r.ttf)}</b><span>Pengikut TikTok</span></div><div><b>${r.post}</b><span>Unggahan 7 hari</span></div><div><b>${m}</b><span>Disebut di berita</span></div></div>
      <div class="acc">${links || `<span>Akun belum diisi</span>`}</div>
      <div class="foot2"><span>Unggahan terakhir: ${r.last ? esc(tgl(r.last)) : "–"}</span>${r.age != null ? `<span>${r.age === 0 ? "hari ini" : r.age + " hari lalu"}</span>` : ""}</div>
    </article>`;
  }).join("") : `<p class="empty">Tidak ada DPC yang cocok.</p>`;
}

function renderAll() {
  const { B, items } = beritaList();
  renderKpi(items); renderNews(B, items); renderRank(); renderCards(items);
  $("upd").textContent = `Data medsos ${demo ? "contoh" : "dimuat"} ${new Date().toLocaleTimeString("id-ID", { ...TZ, hour: "2-digit", minute: "2-digit" })} WIB · berita diperbarui ${tglJam(B.diperbarui)}`;
}

// kontrol
$("fWil").insertAdjacentHTML("beforeend", WIL.map(w => `<option>${w}</option>`).join(""));
$("fBerita").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  state.berita = b.dataset.v; state.tampil = 12; [...e.currentTarget.children].forEach(x => x.setAttribute("aria-pressed", x === b));
  const { B, items } = beritaList(); renderNews(B, items);
});
$("more").addEventListener("click", () => { state.tampil += 12; const { B, items } = beritaList(); renderNews(B, items); });
$("q").addEventListener("input", e => { state.q = e.target.value.trim().toLowerCase(); renderCards(); });
$("fWil").addEventListener("change", e => { state.wil = e.target.value; renderCards(); });
$("fStat").addEventListener("change", e => { state.stat = e.target.value; renderCards(); });
$("sort").addEventListener("change", e => { state.sort = e.target.value; renderCards(); });

// muat ulang berkala: berita.js (ditulis ulang oleh GitHub Actions) + Google Sheet
const reloadBerita = () => new Promise(res => {
  const s = document.createElement("script"); s.src = "data/berita.js?t=" + Date.now();
  s.onload = s.onerror = () => { s.remove(); res(); }; document.body.appendChild(s);
});
const refresh = async () => { await Promise.all([loadMedsos(), reloadBerita()]); renderAll(); };
loadMedsos().then(renderAll);
setInterval(refresh, Math.max(1, C.refreshMenit || 5) * 6e4);
}
