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
const state = { tampilL: 12, live: "", tampil: 12, tampilJ: 9, berita: "", topikJ: "", q: "", wil: "", stat: "", sort: "total", rk: "total" };
let rows = [], demo = true;

// jam live
const tick = () => { $("jam").textContent = new Date().toLocaleTimeString("id-ID", { ...TZ, hour: "2-digit", minute: "2-digit", second: "2-digit" }); };
tick(); setInterval(tick, 1000);

const PL = { ig: ["Instagram", "https://instagram.com/"], tt: ["TikTok", "https://tiktok.com/@"], x: ["X", "https://x.com/"], fb: ["Facebook", "https://facebook.com/"], yt: ["YouTube", "https://youtube.com/"] };
const urlAkun = (p, h) => p === "fb" && /^ID\d+$/.test(h) ? "https://facebook.com/profile.php?id=" + h.slice(2) : PL[p][1] + h;
const statusDari = age => age == null ? "Kosong" : age <= 2 ? "Aktif" : age <= 7 ? "Cukup" : age <= 30 ? "Pasif" : "Tidak aktif";
let MS = {};
const PN = { ig: "Instagram", tt: "TikTok", x: "X" };
const lalu = t => { const m = Math.max(0, Math.round((Date.now() - new Date(t)) / 6e4)); return m < 1 ? "baru saja" : m < 60 ? m + " mnt lalu" : m < 1440 ? Math.floor(m / 60) + " jam lalu" : Math.floor(m / 1440) + " hari lalu"; };
const namaDPC = k => (window.DPC.find(d => d.kode === k) || {}).nama || k;
const baruLalu = () => { const f = (MS.feed || [])[0]; return f ? lalu(f.t) : "–"; };
const terbaruKet = () => { const f = (MS.feed || [])[0]; return f ? `${namaDPC(f.k)} · ${PN[f.p]}` : "IG + TikTok + X"; };
const norm = s => String(s).toLowerCase().replace(/kabupaten|kab\.|kota|dpc|pkb/g, "").replace(/[^a-z]/g, "");
function loadMedsos() {
  MS = window.MEDSOS || { dpc: {} };
  const snap = new Date(MS.diambil || Date.now());
  rows = window.DPC.map(d => {
    const m = MS.dpc[d.kode] || {}, s = m.skor || {};
    const age = s.last ? Math.max(0, Math.floor((snap - new Date(s.last + "T12:00:00+07:00")) / 864e5)) : null;
    const lt = (MS.feed || []).find(f => f.k === d.kode);
    return { ...d, m, lastT: lt ? new Date(lt.t) : (s.last ? new Date(s.last + "T12:00:00+07:00") : null), fol: s.pengikut || 0, post: s.p7 || 0, p30: s.p30 || 0, total: s.total || 0, insight: s.insight || 0, kuantitas: s.kuantitas || 0,
      last: s.last ? new Date(s.last + "T12:00:00+07:00") : null, age, status: statusDari(age) };
  });
  demo = false;
}

// berita: skor trending = jumlah media x 2 + kebaruan (+ bobot Jatim untuk berita PKB)
function skorBerita(B, bobot) {
  const ref = new Date(B.diperbarui || Date.now());
  return (B.items || []).map(it => {
    const age = (ref - new Date(it.tanggal)) / 864e5, liputan = 1 + (it.lain || []).length;
    return { ...it, age, liputan, skor: liputan * 2 + Math.max(0, 7 - age) + (it.hot ? 6 : 0) + (bobot ? (it.cakupan === "Jatim" ? 5 : it.cakupan === "Nasional" ? 2.5 : 0) : 0) };
  }).filter(it => it.age <= 7.5).sort((a, b) => b.skor - a.skor);
}
const beritaList = () => { const B = window.BERITA || { items: [] }; return { B, items: skorBerita(B, true) }; };
const jatimList = () => { const B = window.BERITA_JATIM || { items: [] }; return { B, items: skorBerita(B, false) }; };
const mentions = (d, items) => items.filter(it => (it.dpc || []).includes(d.kode) || norm(it.judul).includes(norm(d.nama)) && norm(d.nama).length > 4).length;

function renderKpi(items) {
  const tot = rows.reduce((a, r) => a + r.fol, 0);
  $("kpis").innerHTML = [
    [items.length, "Berita PKB trending", "7 hari terakhir"],
    ["38", "DPC dipantau", "29 kabupaten + 9 kota"],
    [fmtK(tot), "Total pengikut", "IG, TikTok, X, Facebook, YouTube"],
    [baruLalu(), "Unggahan terbaru", terbaruKet()]
  ].map(([b, s, m]) => `<div class="kpi"><b>${esc(b)}</b><span>${esc(s)}</span><small>${esc(m)}</small></div>`).join("");
}

const kartuBerita = (it, i, max, top) => `
    <article class="nw${top ? " top" : ""}">
      <div class="meta"><span class="rk">#${i + 1}</span>${it.hot ? `<span class="tag hot">🔥 Hot</span>` : ""}${it.cakupan ? `<span class="tag">${esc(it.cakupan)}</span>` : ""}<span class="tag">${esc(it.topik || "Berita")}</span><span>${esc(it.sumber)} · ${esc(tgl(it.tanggal))}</span></div>
      <h3><a href="${esc(it.url)}" target="_blank" rel="noopener">${esc(it.judul)}</a></h3>
      ${it.ringkasan ? `<p>${esc(it.ringkasan)}</p>` : ""}
      ${(it.lain || []).length ? `<div class="also">Juga diberitakan: ${it.lain.slice(0, 6).map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.sumber)}</a>`).join(", ")}</div>` : ""}
      <div class="heat"><span>Tingkat ramai</span><span class="t"><i style="width:${Math.round(it.skor / max * 100)}%"></i></span><span>${it.liputan} media</span></div>
    </article>`;
function renderNews(B, items) {
  const all = items.filter(i => !state.berita || i.cakupan === state.berita), list = all.slice(0, state.tampil);
  const max = Math.max(1, ...items.map(i => i.skor));
  $("beritaSub").textContent = `${all.length} berita, diurutkan dari jumlah media yang memberitakan, kebaruan, dan kedekatan dengan Jatim. Diperbarui ${tglJam(B.diperbarui)}.`;
  $("more").hidden = all.length <= state.tampil;
  $("news").innerHTML = list.length ? list.map((it, i) => kartuBerita(it, i, max, i === 0)).join("") : `<p class="empty">Belum ada berita pada filter ini.</p>`;
}
function renderLive() {
  const all = (MS.feed || []).filter(f => !state.live || f.p === state.live), list = all.slice(0, state.tampilL);
  const d24 = (MS.feed || []).filter(f => Date.now() - new Date(f.t) < 864e5).length;
  $("liveSub").textContent = `Gabungan unggahan Instagram, TikTok dan X dari 38 DPC, terbaru di atas. ${d24} unggahan dalam 24 jam terakhir. Data akun dibaca ${tglJam(MS.diambil)}.`;
  $("moreL").hidden = all.length <= state.tampilL;
  $("feed").innerHTML = list.map(f => `<li><span class="pf ${f.p}">${PN[f.p]}</span><div><b>${esc(namaDPC(f.k))}</b><small>${esc(tglJam(f.t))}${f.v != null ? ` · ${nf.format(f.v)} tayangan` : ""}</small></div><time datetime="${esc(f.t)}">${esc(lalu(f.t))}</time><a href="${esc(f.u)}" target="_blank" rel="noopener">Buka</a></li>`).join("") || `<li class="empty">Belum ada unggahan.</li>`;
}
function renderJatim() {
  const { B, items } = jatimList();
  const T = (B.tren || []).slice(0, 12);
  $("tren").innerHTML = T.length ? `<h3>Lagi hot dicari di Jawa Timur <small>Google Trends, 24 jam</small></h3><ol>${T.map((t, i) => `<li><span class="rk">${i + 1}</span><div><b>${esc(t.kata)}</b><small>${esc(t.volume || "")} pencarian</small>${t.berita && t.berita[0] ? `<a href="${esc(t.berita[0].url)}" target="_blank" rel="noopener">${esc(t.berita[0].judul)} <i>${esc(t.berita[0].sumber)}</i></a>` : ""}</div></li>`).join("")}</ol>` : "";
  const tops = [...new Set(items.map(i => i.topik))].sort();
  if ($("fJatim").dataset.n !== tops.join()) {
    $("fJatim").dataset.n = tops.join();
    $("fJatim").innerHTML = [""].concat(tops).map(t => `<button aria-pressed="${t === state.topikJ}" data-v="${esc(t)}">${esc(t || "Semua")}</button>`).join("");
  }
  const all = items.filter(i => !state.topikJ || i.topik === state.topikJ), list = all.slice(0, state.tampilJ);
  const max = Math.max(1, ...items.map(i => i.skor));
  $("jatimSub").textContent = B.diperbarui ? `${all.length} berita umum di Jawa Timur (bukan berita PKB). Diperbarui ${tglJam(B.diperbarui)}.` : "Berita sedang dihimpun.";
  $("moreJ").hidden = all.length <= state.tampilJ;
  $("newsJ").innerHTML = list.length ? list.map((it, i) => kartuBerita(it, i, max, false)).join("") : `<p class="empty">Belum ada berita.</p>`;
}

const RK = { total: ["Skor gabungan", "Gabungan insight 50% dan kuantitas konten 50%"], insight: ["Insight 7 hari", "Jangkauan 7 hari terakhir: tayangan video TikTok dan Reels Instagram, rasio tayangan per pengikut, interaksi Facebook (suka dan komentar postingan terbaru), dan interaksi X"], kuantitas: ["Kuantitas konten", "Unggahan 7 & 30 hari di IG, TikTok, X, YouTube + jumlah platform yang aktif"] };
const STW = { Aktif: "var(--g3)", Cukup: "var(--hot)", Pasif: "var(--warn)", "Tidak aktif": "var(--off)" };
function renderRank() {
  const k = state.rk, top = [...rows].sort((a, b) => b[k] - a[k]).slice(0, 10);
  $("rkSub").textContent = RK[k][1] + ". Skala 0–100 relatif terhadap 38 DPC.";
  $("rank").innerHTML = top.map(r => `<li><div><div class="n">${esc(r.nama)} <small>${esc(r.wilayah)}</small></div><div class="t"><i style="width:${r[k]}%"></i></div></div><b>${r[k]}</b></li>`).join("");
  const w = WIL.map(n => { const g = rows.filter(r => r.wilayah === n); return [n, g.length ? g.reduce((a, r) => a + r[k], 0) / g.length : 0]; });
  $("wil").innerHTML = w.map(([n, v]) => `<div class="row"><span>${esc(n)}</span><span class="t"><i style="width:${v}%"></i></span><b>${Math.round(v)}</b></div>`).join("") + `<p class="sub" style="font-size:13px">Rata-rata ${esc(RK[k][0].toLowerCase())} per DPC</p>`;
  $("stat").innerHTML = ["Aktif", "Cukup", "Pasif", "Tidak aktif"].map(s => [s, rows.filter(r => r.status === s).length]).map(([n, v]) => `<div class="row"><span>${n}</span><span class="t"><i style="width:${v / 38 * 100}%;background:${STW[n]}"></i></span><b>${v}</b></div>`).join("");
  // tabel lengkap
  const P = ["ig", "tt", "x", "fb", "yt"];
  $("tbl").innerHTML = `<thead><tr><th>#</th><th>DPC</th><th>Skor</th><th>Insight</th><th>Kuantitas</th>${P.map(p => `<th>${PL[p][0]}</th>`).join("")}<th>Unggahan 30 hari</th><th>Terakhir</th></tr></thead><tbody>` +
    [...rows].sort((a, b) => b[k] - a[k]).map((r, i) => `<tr><td>${i + 1}</td><th scope="row">${esc(r.nama)}<span class="st ${r.status.replace(" ", "")}">${esc(r.status)}</span></th><td><b>${r.total}</b></td><td>${r.insight}</td><td>${r.kuantitas}</td>${P.map(p => { const a = r.m[p]; return `<td>${a ? `<a href="${esc(urlAkun(p, a.h))}" target="_blank" rel="noopener">${fmtK(a.fol || 0)}</a>${a.p30 != null ? `<small>${a.p30} post/30h${a.p30 === 0 && a.last ? " · " + esc(tgl(a.last)) : ""}</small>` : ""}` : `<span class="na">–</span>`}</td>`; }).join("")}<td>${r.p30}</td><td>${r.lastT ? esc(lalu(r.lastT)) : "–"}</td></tr>`).join("") + "</tbody>";
}

function renderCards(items) {
  items = items || beritaList().items;
  let list = rows.filter(r => (!state.wil || r.wilayah === state.wil) && (!state.stat || r.status === state.stat) && (!state.q || r.nama.toLowerCase().includes(state.q)));
  list.sort(state.sort === "nama" ? (a, b) => a.nama.localeCompare(b.nama) : state.sort === "fol" ? (a, b) => b.fol - a.fol : state.sort === "baru" ? (a, b) => (b.lastT || 0) - (a.lastT || 0) : (a, b) => b.total - a.total);
  $("dpcSub").textContent = `Menampilkan ${list.length} dari 38 DPC`;
  $("cards").innerHTML = list.length ? list.map(r => {
    const links = ["ig", "tt", "x", "fb", "yt"].map(p => r.m[p] ? `<a href="${esc(urlAkun(p, r.m[p].h))}" target="_blank" rel="noopener">${PL[p][0]} <b>${fmtK(r.m[p].fol || 0)}</b></a>` : "").join("");
    const m = mentions(r, items);
    return `<article class="cd">
      <header><div><h3>${esc(r.nama)}</h3><div class="w">${esc(r.wilayah)} · skor ${r.total}</div></div><span class="st ${r.status.replace(" ", "")}">${esc(r.status)}</span></header>
      <div class="nums"><div><b>${fmtK(r.fol)}</b><span>Total pengikut</span></div><div><b>${r.last ? lalu(r.lastT) : "–"}</b><span>Unggahan terakhir</span></div><div><b>${r.p30}</b><span>Unggahan 30 hari</span></div><div><b>${m}</b><span>Disebut di berita</span></div></div>
      <div class="bars"><span>Insight</span><i style="--v:${r.insight}%"></i><b>${r.insight}</b><span>Kuantitas</span><i style="--v:${r.kuantitas}%"></i><b>${r.kuantitas}</b></div>
      <div class="acc">${links || `<span>Akun belum ditemukan</span>`}</div>
      <div class="foot2"><span>Unggahan terakhir: ${r.last ? esc(tgl(r.last)) : "–"}</span>${r.age != null ? `<span>${r.age === 0 ? "hari ini" : r.age + " hari lalu"}</span>` : ""}</div>
    </article>`;
  }).join("") : `<p class="empty">Tidak ada DPC yang cocok.</p>`;
}

function renderTren() {
  const T = window.TREN_MEDSOS || { tt: [], ig: [] };
  $("tmSub").textContent = T.diambil ? `Konten dari akun DPW, Fraksi, 38 DPC dan tokoh PKB Jatim, ditambah hasil pencarian TikTok "PKB Jatim". Dibaca ${tglJam(T.diambil)}.` : "Data sedang dihimpun.";
  const li = (x, i) => `<li><span class="rk">${i + 1}</span><div><b>${esc(x.nama)}</b>${x.cap ? `<p>${esc(x.cap)}</p>` : ""}<small>${nf.format(x.v)} ${esc(x.m)} · ${esc(lalu(x.t))}</small></div><a href="${esc(x.u)}" target="_blank" rel="noopener">Tonton</a></li>`;
  $("tmTT").innerHTML = (T.tt || []).slice(0, 10).map(li).join("") || `<li class="empty">Belum ada data.</li>`;
  $("tmIG").innerHTML = (T.ig || []).slice(0, 10).map(li).join("") || `<li class="empty">Belum ada data.</li>`;
}

function renderAll() {
  const { B, items } = beritaList();
  renderKpi(items); renderNews(B, items); renderLive(); renderTren(); renderJatim(); renderRank(); renderCards(items);
  $("upd").textContent = `Data medsos diambil ${tglJam(MS.diambil)} · berita diperbarui ${tglJam(B.diperbarui)}`;
}

// kontrol
const pilih = (el, b) => [...el.children].forEach(x => x.setAttribute("aria-pressed", x === b));
$("fWil").insertAdjacentHTML("beforeend", WIL.map(w => `<option>${w}</option>`).join(""));
$("fBerita").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  state.berita = b.dataset.v; state.tampil = 12; pilih(e.currentTarget, b);
  const { B, items } = beritaList(); renderNews(B, items);
});
$("fJatim").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; state.topikJ = b.dataset.v; state.tampilJ = 9; pilih(e.currentTarget, b); renderJatim(); });
$("fLive").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; state.live = b.dataset.v; state.tampilL = 12; pilih(e.currentTarget, b); renderLive(); });
$("moreL").addEventListener("click", () => { state.tampilL += 12; renderLive(); });
setInterval(() => { document.querySelectorAll("#feed time").forEach(t => t.textContent = lalu(t.getAttribute("datetime"))); const k = document.querySelector(".kpi:last-child b"); if (k) k.textContent = baruLalu(); }, 3e4);
$("fRank").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; state.rk = b.dataset.v; pilih(e.currentTarget, b); renderRank(); });
$("more").addEventListener("click", () => { state.tampil += 12; const { B, items } = beritaList(); renderNews(B, items); });
$("moreJ").addEventListener("click", () => { state.tampilJ += 9; renderJatim(); });
$("q").addEventListener("input", e => { state.q = e.target.value.trim().toLowerCase(); renderCards(); });
$("fWil").addEventListener("change", e => { state.wil = e.target.value; renderCards(); });
$("fStat").addEventListener("change", e => { state.stat = e.target.value; renderCards(); });
$("sort").addEventListener("change", e => { state.sort = e.target.value; renderCards(); });

// muat ulang berkala: file data ditulis ulang oleh GitHub Actions / pembaruan medsos
const muat = f => new Promise(res => { const s = document.createElement("script"); s.src = f + "?t=" + Date.now(); s.onload = s.onerror = () => { s.remove(); res(); }; document.body.appendChild(s); });
// jika index.html di server sudah versi baru (cache browser masih lama), muat ulang halaman otomatis
const versi = document.querySelector('meta[name="versi"]')?.content;
const cekVersi = async () => { try { const t = await (await fetch("index.html?t=" + Date.now(), { cache: "no-store" })).text(); const m = t.match(/name="versi" content="([^"]+)"/); if (m && versi && m[1] !== versi) location.reload(); } catch (e) {} };
const refresh = async () => { cekVersi(); await Promise.all(["data/berita.js", "data/berita-jatim.js", "data/medsos.js", "data/tren-medsos.js"].map(muat)); loadMedsos(); renderAll(); };
loadMedsos(); renderAll(); refresh(); // langsung ambil versi terbaru (melewati cache browser)
setInterval(refresh, Math.max(1, C.refreshMenit || 5) * 6e4);

// Ekspor PDF: buka semua daftar lalu pakai dialog cetak browser (pilih "Simpan sebagai PDF")
$("pdf").addEventListener("click", () => {
  const tgl = new Date().toLocaleDateString("id-ID", { ...TZ, day: "2-digit", month: "2-digit", year: "numeric" }).replace(/\//g, "-");
  const judul = document.title; document.title = "Monitoring DPC PKB Jatim " + tgl;
  document.querySelectorAll("details").forEach(d => d.open = true);
  window.addEventListener("afterprint", () => { document.title = judul; }, { once: true });
  window.print();
});
}
