import { firebaseConfig } from "./firebase-config.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInAnonymously, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, doc, onSnapshot, getDoc, getDocs, setDoc, updateDoc, deleteDoc, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const $ = s => document.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ST = { todo: "Yapılacak", doing: "Sürüyor", done: "Tamam" };
const NEXT = { todo: "doing", doing: "done", done: "todo" };
const SEC = document.body.dataset.sec === "h" ? "h" : "e";
const SECN = { e: "Erkekler", h: "Hanımlar" };
const SITE = "https://mbahattink.github.io/ummetin-gencleri/";
const secUrl = s => SITE + (s === "h" ? "hanimlar/" : "");
const C = n => (SEC === "h" && n !== "events" ? "h_" + n : n); // etkinlikler ortak, komite ve görevler bölüme ait
const S = { com: [], ev: [], task: [], got: {}, fEv: null, fSt: "", q: "", me: null, role: "viewer", codes: [] };
const ALPHA = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // karışan karakterler (0/O, 1/I/L) yok
const newCode = () => [...crypto.getRandomValues(new Uint32Array(8))].map(n => ALPHA[n % ALPHA.length]).join("");
const showCode = c => String(c).replace(/^(.{4})(.{4})$/, "$1-$2");
const normCode = s => String(s).toUpperCase().replace(/[^A-Z0-9]/g, "");
const fmtAt = ts => { const d = ts?.toDate?.(); return d ? d.toLocaleString("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : ""; };
const canEdit = () => S.role === "admin" || (S.role === "editor" && S.me?.sec === SEC);

const pd = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); return m ? new Date(+m[1], m[2] - 1, +m[3]) : null; };
const todayS = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const fmt = s => { const d = pd(s); return d ? d.toLocaleDateString("tr-TR", { day: "numeric", month: "long", weekday: "long" }) : ""; };
const fmtS = s => { const d = pd(s); return d ? d.toLocaleDateString("tr-TR", { day: "numeric", month: "short" }) : ""; };
const people = t => Array.isArray(t.people) ? t.people.filter(Boolean).map(String) : [];
const need = t => Math.max(1, +t.need || 1);
const evName = id => (S.ev.find(e => e.id === id) || {}).title || "";
const evSorted = () => [...S.ev].sort((a, b) => String(a.date).localeCompare(String(b.date)));
const comSorted = () => [...S.com].sort((a, b) => (+a.order || 99) - (+b.order || 99) || String(a.name).localeCompare(String(b.name), "tr"));
const nextEv = () => { const t = todayS(), l = evSorted(); return l.find(e => String(e.date) >= t) || l[l.length - 1] || null; };
const stats = ts => { let f = 0, n = 0, d = 0; for (const t of ts) { n += need(t); f += Math.min(people(t).length, need(t)); if (t.status === "done") d++; } return { f, n, d, c: ts.length }; };
const setStatus = (msg, warn) => { const el = $("#status"); el.textContent = msg || ""; el.className = "note" + (warn ? " warn" : ""); };
const errText = e => e?.code === "permission-denied" ? "Bu işlem için yetkiniz yok." : "Kaydedilemedi, bağlantınızı kontrol edip tekrar deneyin.";

/* ---------- render ---------- */
function renderSpot() {
  const e = nextEv(), el = $("#spot");
  if (!e) { el.innerHTML = '<small>Sıradaki etkinlik</small><h2>Henüz etkinlik yok</h2>'; return; }
  const s = stats(S.task.filter(t => t.event === e.id)), pct = s.n ? Math.round(s.f / s.n * 100) : 0;
  el.innerHTML = `<small>Sıradaki etkinlik</small><h2>${esc(e.title)}</h2>
   <div class="when">${esc(fmt(e.date))}${e.time ? " · " + esc(e.time) : ""}${e.place ? " · " + esc(e.place) : ""}</div>
   <div class="nums"><div><b>${s.c}</b><span>görev</span></div><div><b>${s.f}/${s.n}</b><span>kişi yerleşti</span></div><div><b>${s.d}</b><span>tamamlandı</span></div></div>
   <div class="bar" title="Doluluk %${pct}"><i style="width:${pct}%"></i></div>`;
}

function renderFilters() {
  const sel = $("#fEv");
  sel.innerHTML = '<option value="">Tüm etkinlikler</option><option value="_genel">Genel (etkinlikten bağımsız)</option>' +
    evSorted().map(e => `<option value="${esc(e.id)}">${esc(e.title)}${e.date ? " · " + esc(fmtS(e.date)) : ""}</option>`).join("");
  sel.value = S.fEv ?? "";
  if (sel.value !== (S.fEv ?? "")) sel.value = "";
  const sts = [["", "Hepsi"], ["open", "Kişi aranan"], ["todo", "Yapılacak"], ["doing", "Sürüyor"], ["done", "Tamam"]];
  $("#fSt").innerHTML = sts.map(([k, l]) => `<button type="button" class="chip" data-st="${k}" aria-pressed="${S.fSt === k}">${l}</button>`).join("");
}

function taskVisible(t) {
  const ev = S.fEv ?? "";
  if (ev === "_genel" && t.event) return false;
  if (ev && ev !== "_genel" && t.event !== ev) return false;
  if (S.fSt === "open" && people(t).length >= need(t)) return false;
  if (S.fSt && S.fSt !== "open" && (t.status || "todo") !== S.fSt) return false;
  if (S.q && !(t.title + " " + people(t).join(" ") + " " + (t.note || "")).toLocaleLowerCase("tr").includes(S.q)) return false;
  return true;
}

function taskHtml(t) {
  const st = ST[t.status] ? t.status : "todo", p = people(t), open = need(t) - p.length, ed = canEdit();
  const stEl = ed ? `<button type="button" class="st ${st}" data-cyc="${esc(t.id)}" title="Durumu değiştir">${ST[st]}</button>` : `<span class="st ${st}">${ST[st]}</span>`;
  const meta = [!S.fEv && t.event ? evName(t.event) : "", t.due ? "Son tarih: " + fmtS(t.due) : "", t.note || ""].filter(Boolean).map(esc).join(" · ");
  const by = t.by ? `Son düzenleyen: ${esc(t.by)}${fmtAt(t.at) ? " · " + esc(fmtAt(t.at)) : ""}` : "";
  return `<article class="task ${st === "done" ? "done" : ""} ${ed ? "edit" : ""}" data-task="${esc(t.id)}">
   <div class="th"><b>${esc(t.title)}</b>${stEl}</div>
   <div class="ppl">${p.map(n => `<span>${esc(n)}</span>`).join("")}${open > 0 ? `<span class="open">${open} kişi aranıyor</span>` : ""}</div>
   ${meta ? `<div class="meta">${meta}</div>` : ""}${by ? `<div class="meta">${by}</div>` : ""}</article>`;
}

function renderBoard() {
  const vis = S.task.filter(taskVisible), ed = canEdit();
  const cols = comSorted().map(c => ({ c, ts: vis.filter(t => t.committee === c.id) }));
  const orphan = vis.filter(t => !S.com.some(c => c.id === t.committee));
  if (orphan.length) cols.push({ c: { id: "", name: "Komitesi belirsiz" }, ts: orphan });
  if (!cols.length) {
    $("#board").innerHTML = `<div class="empty">${S.got.com ? "Henüz komite yok." : "Yükleniyor…"}</div>` +
      (S.got.com && S.got.ev && S.role === "admin" ? '<div><button type="button" class="btn" id="seedBtn">Başlangıç komitelerini, Sabah Namazı Buluşması etkinliğini ve görevlerini ekle</button></div>' : "");
    return;
  }
  $("#board").innerHTML = cols.map(({ c, ts }) => {
    ts.sort((a, b) => (a.status === "done") - (b.status === "done") || String(a.due || "9").localeCompare(String(b.due || "9")));
    const s = stats(ts);
    return `<section class="col"><h3>${esc(c.name)}<span>${s.f}/${s.n} kişi</span></h3>
     ${c.id ? `<div class="lead">Sorumlu: ${esc(c.lead || "belirlenecek")}</div>` : ""}
     ${ts.map(taskHtml).join("") || '<div class="empty">Bu filtrede görev yok.</div>'}
     ${ed && c.id ? `<button type="button" class="add" data-addcom="${esc(c.id)}">+ Görev ekle</button>` : ""}</section>`;
  }).join("");
}

function renderCom() {
  const ed = canEdit();
  $("#comList").innerHTML = comSorted().map(c => {
    const ts = S.task.filter(t => t.committee === c.id), s = stats(ts);
    const who = [...new Set(ts.flatMap(people))].sort((a, b) => a.localeCompare(b, "tr"));
    return `<div class="row ${ed ? "edit" : ""}" ${ed ? `data-com="${esc(c.id)}"` : ""}><div><h3>${esc(c.name)}</h3><p>Sorumlu: ${esc(c.lead || "belirlenecek")}${c.desc ? " · " + esc(c.desc) : ""}</p></div>
     <div class="side"><b>${s.f}/${s.n}</b>kişi · ${s.c} görev</div>
     ${who.length ? `<div class="who">${who.map(n => `<span>${esc(n)}</span>`).join("")}</div>` : ""}</div>`;
  }).join("") || `<div class="empty">${S.got.com ? "Henüz komite yok." : "Yükleniyor…"}</div>`;
}

function renderEv() {
  const t = todayS(), ed = canEdit();
  $("#evList").innerHTML = evSorted().map(e => {
    const s = stats(S.task.filter(x => x.event === e.id)), past = String(e.date) < t;
    return `<div class="row ${ed ? "edit" : ""}" ${ed ? `data-ev="${esc(e.id)}"` : ""} style="${past ? "opacity:.65" : ""}"><div><h3>${esc(e.title)}</h3>
     <p>${esc(fmt(e.date))}${e.time ? " · " + esc(e.time) : ""}${e.place ? " · " + esc(e.place) : ""}${past ? " · geçti" : ""}</p>${e.desc ? `<p>${esc(e.desc)}</p>` : ""}</div>
     <div class="side"><b>${s.f}/${s.n}</b>kişi · ${s.d}/${s.c} tamam</div></div>`;
  }).join("") || `<div class="empty">${S.got.ev ? "Henüz etkinlik yok." : "Yükleniyor…"}</div>`;
}

function renderAcc() {
  // önce yöneticiler, sonra bu bölümün sorumluları, sonra diğer bölüm
  const rank = c => c.role === "admin" ? 0 : (c.sec === "h" ? "h" : "e") === SEC ? 1 : 2;
  const l = [...S.codes].sort((a, b) => rank(a) - rank(b) || String(a.name).localeCompare(String(b.name), "tr"));
  $("#accList").innerHTML = l.map(c => {
    const mine = S.me?.code === c.id;
    return `<div class="row"><div><h3>${esc(c.name)}</h3><p>${c.role === "admin" ? "Yönetici (iki bölüm)" : "Sorumlu · " + SECN[c.sec === "h" ? "h" : "e"]}${mine ? " · siz" : ""}</p><div class="code">${esc(showCode(c.id))}</div></div>
     <div class="rowbtns"><button type="button" class="btn ghost sm" data-copy="${esc(showCode(c.id))}" data-n="${esc(c.name)}" data-u="${esc(secUrl(c.role === "admin" ? SEC : c.sec))}">Mesajı kopyala</button>
     ${mine ? "" : `<button type="button" class="btn danger sm" data-rm="${esc(c.id)}">Kaldır</button>`}</div></div>`;
  }).join("") || '<div class="empty">Henüz kimse eklenmedi.</div>';
}

function renderAuth() {
  const m = S.me;
  $("#who").textContent = m ? `${m.name} · ${m.role === "admin" ? "yönetici" : "sorumlu"}${m.role === "editor" && m.sec !== SEC ? " (" + SECN[m.sec] + "; bu bölümde yalnızca görüntüleme)" : ""}` : "";
  $("#otherSec").hidden = S.role !== "admin";
  $("#loginBtn").textContent = m ? "Çıkış" : "Sorumlu girişi";
  for (const id of ["newTask", "newCom", "newEv"]) $("#" + id).hidden = !canEdit();
  $("#navAdmin").hidden = S.role !== "admin";
}

function renderAll() { renderSpot(); renderFilters(); renderBoard(); renderCom(); renderEv(); renderAuth(); }

/* ---------- views ---------- */
const VIEWS = ["pano", "komiteler", "etkinlikler", "yetkililer"];
function route() {
  let v = location.hash.slice(1);
  if (!VIEWS.includes(v) || (v === "yetkililer" && S.role !== "admin")) v = "pano";
  for (const a of document.querySelectorAll("nav a")) a.dataset.v === v ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
  for (const k of VIEWS) $("#v-" + k).hidden = k !== v;
}
addEventListener("hashchange", route);

/* ---------- filters ---------- */
$("#fEv").addEventListener("change", e => { S.fEv = e.target.value; renderBoard(); });
$("#fSt").addEventListener("click", e => { const b = e.target.closest("[data-st]"); if (!b) return; S.fSt = b.dataset.st; renderFilters(); renderBoard(); });
$("#fQ").addEventListener("input", e => { S.q = e.target.value.trim().toLocaleLowerCase("tr"); renderBoard(); });

renderAll(); route();

/* ---------- firebase ---------- */
if (firebaseConfig.apiKey === "BURAYA") {
  setStatus("Kurulum tamamlanmadı: firebase-config.js dosyasına Firebase proje bilgileri girilmeli.", true);
  $("#loginBtn").hidden = true;
} else {
  start();
}

function start() {
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);

  /* data */
  setStatus("Veriler yükleniyor…");
  const timer = setTimeout(() => setStatus("Verilere şu an ulaşılamıyor; gösterilenler güncel olmayabilir.", true), 10000);
  const sub = (name, key) => onSnapshot(collection(db, name), snap => {
    S[key] = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    S.got[key] = 1;
    if (S.got.com && S.got.ev && S.got.task) { clearTimeout(timer); setStatus(""); }
    if (key === "ev" && S.fEv === null) { const n = nextEv(); S.fEv = n ? n.id : ""; }
    renderAll();
  }, err => { clearTimeout(timer); setStatus("Veriler okunamadı (" + (err.code || "hata") + ").", true); });
  sub(C("committees"), "com"); sub("events", "ev"); sub(C("tasks"), "task");

  /* auth + role: her cihaz anonim bir oturum açar, oturum bir giriş koduna bağlanır */
  let codesUnsub = null, codeUnsub = null;
  function setMe(me) {
    S.me = me; S.role = me ? me.role : "viewer";
    if (codesUnsub) { codesUnsub(); codesUnsub = null; }
    if (S.role === "admin") codesUnsub = onSnapshot(collection(db, "codes"), snap => { S.codes = snap.docs.map(d => ({ id: d.id, ...d.data() })); renderAcc(); }, () => {});
    renderAll(); route();
  }
  function watchCode(code) {
    if (codeUnsub) { codeUnsub(); codeUnsub = null; }
    if (!code) return;
    // kod silinirse ya da rolü değişirse anında yansısın
    codeUnsub = onSnapshot(doc(db, "codes", code), snap => {
      if (!snap.exists()) { setMe(null); signOut(auth); setStatus("Giriş kodunuz kaldırıldı; düzenleme yetkiniz sona erdi.", true); return; }
      const c = snap.data(); setMe({ code, name: c.name, role: c.role === "admin" ? "admin" : "editor", sec: c.sec === "h" ? "h" : "e" });
    }, () => {});
  }
  onAuthStateChanged(auth, async u => {
    if (!u) { watchCode(null); setMe(null); return; }
    if (!u.isAnonymous) {
      // kurucu hesabı (yalnızca ilk kurulum için): kod listesini okuyabiliyorsa yöneticidir
      try { await getDocs(collection(db, "codes")); setMe({ code: "", name: "Kurucu", role: "admin" }); } catch { setMe(null); }
      return;
    }
    try {
      const s = await getDoc(doc(db, "sessions", u.uid));
      if (s.exists()) watchCode(s.data().code);
    } catch {}
  });

  async function logout() {
    const u = auth.currentUser;
    watchCode(null);
    if (u?.isAnonymous) { try { await deleteDoc(doc(db, "sessions", u.uid)); } catch {} }
    await signOut(auth); setMe(null);
  }
  function openLogin() {
    cur = null;
    form.innerHTML = `<h2>Sorumlu girişi</h2>
     <p class="note">Yöneticinin size verdiği giriş kodunu yazın.</p>
     <label>Giriş kodu<input name="code" class="codein" required autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="12" placeholder="XXXX-XXXX"></label>
     <div class="err" id="dErr"></div>
     <div class="acts"><span class="sp"></span><button type="button" class="btn ghost" data-close>Vazgeç</button><button class="btn" type="submit">Giriş yap</button></div>`;
    form.dataset.mode = "login";
    dlg.showModal();
    form.code.focus();
  }
  async function login(raw) {
    const code = normCode(raw);
    if (code.length !== 8) throw new Error("Kod 8 karakter olmalı.");
    if (auth.currentUser && !auth.currentUser.isAnonymous) await signOut(auth);
    const cred = auth.currentUser || (await signInAnonymously(auth)).user;
    const c = await getDoc(doc(db, "codes", code));
    if (!c.exists()) throw new Error("Bu kod geçerli değil. Yöneticinizden kontrol etmesini isteyin.");
    await setDoc(doc(db, "sessions", cred.uid), { code });
    watchCode(code);
  }

  $("#loginBtn").addEventListener("click", () => { S.me ? logout() : openLogin(); });

  /* access management */
  $("#accForm").addEventListener("submit", async e => {
    e.preventDefault();
    const f = e.target, name = f.name.value.trim().replace(/\s+/g, " "), role = f.role.value, sec = f.sec.value === "h" ? "h" : "e";
    $("#accErr").textContent = "";
    if (!name) return;
    if (S.codes.some(c => c.name.toLocaleLowerCase("tr") === name.toLocaleLowerCase("tr"))) { $("#accErr").textContent = "Bu isimde biri zaten var; ayırt etmek için soyadını da yazın."; return; }
    try { await setDoc(doc(db, "codes", newCode()), role === "admin" ? { name, role } : { name, role, sec }); f.reset(); }
    catch (err) { $("#accErr").textContent = errText(err); }
  });
  $("#accList").addEventListener("click", async e => {
    const cp = e.target.closest("[data-copy]");
    if (cp) {
      const msg = `Selamün aleyküm ${cp.dataset.n}, Ümmetin Gençleri görev panosu için giriş kodun: ${cp.dataset.copy}\n${cp.dataset.u} adresini açıp "Sorumlu girişi"ne bas ve bu kodu yaz.`;
      try { await navigator.clipboard.writeText(msg); cp.textContent = "Kopyalandı"; setTimeout(() => cp.textContent = "Mesajı kopyala", 2000); }
      catch { $("#accErr").textContent = "Kopyalanamadı; kodu elle iletin."; }
      return;
    }
    const b = e.target.closest("[data-rm]"); if (!b) return;
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "Emin misiniz?"; return; }
    try { await deleteDoc(doc(db, "codes", b.dataset.rm)); }
    catch (err) { $("#accErr").textContent = errText(err); }
  });

  /* dialog */
  const dlg = $("#dlg"), form = $("#dForm");
  const opt = (list, val, blank) => (blank ? `<option value="">${blank}</option>` : "") + list.map(x => `<option value="${esc(x.id)}" ${x.id === val ? "selected" : ""}>${esc(x.title || x.name)}</option>`).join("");
  const acts = id => `<div class="err" id="dErr"></div><div class="acts">${id ? '<button type="button" class="btn danger" data-del>Sil</button>' : ""}<span class="sp"></span><button type="button" class="btn ghost" data-close>Vazgeç</button><button class="btn" type="submit">Kaydet</button></div>`;
  let cur = null;

  function openTask(t = {}) {
    form.dataset.mode = ""; cur = { kind:"tasks", id: t.id };
    form.innerHTML = `<h2>${t.id ? "Görevi düzenle" : "Yeni görev"}</h2>
     <label>Görev<input name="title" required maxlength="120" value="${esc(t.title)}" placeholder="Örn. Çay dağıtımı"></label>
     <div class="two"><label>Komite<select name="committee" required>${opt(comSorted(), t.committee)}</select></label>
     <label>Etkinlik<select name="event">${opt(evSorted(), t.event, "Genel (etkinlikten bağımsız)")}</select></label></div>
     <label>Üstlenenler (her satıra bir isim)<textarea name="people">${esc(people(t).join("\n"))}</textarea></label>
     <div class="two"><label>Gereken kişi sayısı<input name="need" type="number" min="1" max="200" value="${esc(t.need || 1)}"></label>
     <label>Durum<select name="status">${Object.entries(ST).map(([k, l]) => `<option value="${k}" ${(t.status || "todo") === k ? "selected" : ""}>${l}</option>`).join("")}</select></label></div>
     <div class="two"><label>Son tarih<input name="due" type="date" value="${esc(t.due)}"></label>
     <label>Not<input name="note" maxlength="200" value="${esc(t.note)}"></label></div>${acts(t.id)}`;
    dlg.showModal();
  }
  function openCom(c = {}) {
    form.dataset.mode = ""; cur = { kind:"committees", id: c.id };
    form.innerHTML = `<h2>${c.id ? "Komiteyi düzenle" : "Yeni komite"}</h2>
     <label>Komite adı<input name="name" required maxlength="60" value="${esc(c.name)}"></label>
     <div class="two"><label>Sorumlu<input name="lead" maxlength="60" value="${esc(c.lead)}" placeholder="Ad Soyad"></label>
     <label>Sıra<input name="order" type="number" min="1" max="99" value="${esc(c.order || S.com.length + 1)}"></label></div>
     <label>Ne yapar?<textarea name="desc" maxlength="300">${esc(c.desc)}</textarea></label>${acts(c.id)}`;
    dlg.showModal();
  }
  function openEv(e = {}) {
    form.dataset.mode = ""; cur = { kind:"events", id: e.id };
    form.innerHTML = `<h2>${e.id ? "Etkinliği düzenle" : "Yeni etkinlik"}</h2>
     <label>Etkinlik adı<input name="title" required maxlength="100" value="${esc(e.title)}"></label>
     <div class="two"><label>Tarih<input name="date" type="date" required value="${esc(e.date)}"></label>
     <label>Saat<input name="time" maxlength="30" value="${esc(e.time)}" placeholder="07.00 - 10.00"></label></div>
     <label>Yer<input name="place" maxlength="80" value="${esc(e.place)}"></label>
     <label>Açıklama<textarea name="desc" maxlength="400">${esc(e.desc)}</textarea></label>${acts(e.id)}`;
    dlg.showModal();
  }

  form.addEventListener("click", async e => {
    if (e.target.closest("[data-close]")) { dlg.close(); return; }
    const del = e.target.closest("[data-del]");
    if (del) {
      if (!del.dataset.sure) { del.dataset.sure = 1; del.textContent = "Emin misiniz? Sil"; return; }
      try { await deleteDoc(doc(db, C(cur.kind), cur.id)); dlg.close(); } catch (err) { $("#dErr").textContent = errText(err); }
    }
  });
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(form)); let d;
    if (form.dataset.mode === "login") {
      const btn = form.querySelector("[type=submit]"); btn.disabled = true; $("#dErr").textContent = "";
      try { await login(fd.code); dlg.close(); }
      catch (err) { $("#dErr").textContent = err.code ? errText(err) : err.message; }
      finally { btn.disabled = false; }
      return;
    }
    if (cur.kind === "tasks") d = { title: fd.title.trim(), committee: fd.committee, event: fd.event || "", people: fd.people.split(/\n|,/).map(s => s.trim()).filter(Boolean), need: Math.max(1, +fd.need || 1), status: fd.status, due: fd.due || "", note: fd.note.trim(), by: S.me.name, at: serverTimestamp() };
    else if (cur.kind === "committees") d = { name: fd.name.trim(), lead: fd.lead.trim(), order: +fd.order || 99, desc: fd.desc.trim() };
    else d = { title: fd.title.trim(), date: fd.date, time: fd.time.trim(), place: fd.place.trim(), desc: fd.desc.trim() };
    const btn = form.querySelector("[type=submit]"); btn.disabled = true;
    try { cur.id ? await setDoc(doc(db, C(cur.kind), cur.id), d) : await addDoc(collection(db, C(cur.kind)), d); dlg.close(); }
    catch (err) { $("#dErr").textContent = errText(err); }
    finally { btn.disabled = false; }
  });

  document.addEventListener("click", async e => {
    if (!canEdit() || e.target.closest("dialog")) return;
    const cyc = e.target.closest("[data-cyc]");
    if (cyc) {
      const t = S.task.find(x => x.id === cyc.dataset.cyc); if (!t) return; cyc.disabled = true;
      try { await updateDoc(doc(db, C("tasks"), t.id), { status: NEXT[t.status] || "doing", by: S.me.name, at: serverTimestamp() }); } catch (err) { setStatus(errText(err), true); cyc.disabled = false; }
      return;
    }
    const add = e.target.closest("[data-addcom]");
    if (add) { openTask({ committee: add.dataset.addcom, event: S.fEv && S.fEv !== "_genel" ? S.fEv : (nextEv() || {}).id }); return; }
    const tk = e.target.closest("[data-task]"); if (tk) { const t = S.task.find(x => x.id === tk.dataset.task); if (t) openTask(t); return; }
    const c = e.target.closest("[data-com]"); if (c) { openCom(S.com.find(x => x.id === c.dataset.com)); return; }
    const ev = e.target.closest("[data-ev]"); if (ev) { openEv(S.ev.find(x => x.id === ev.dataset.ev)); return; }
  });
  $("#board").addEventListener("click", async e => {
    const b = e.target.closest("#seedBtn"); if (!b) return;
    b.disabled = true;
    const coms = [
      ["program", "Program & İçerik", "Vaaz, sohbet, zikir, Kur'an-ı Kerim ve ilahi akışı; konuşmacılarla iletişim"],
      ["ikram", "İkram & Hediye", "İkramlar ve sürpriz hediyeler"],
      ["ulasim", "Ulaşım & Servis", "Yurtlara servis, güzergâh ve saatler"],
      ["medya", "Medya & Tanıtım", "Afiş, sosyal medya, fotoğraf ve video"]
    ];
    const EV = "sabah-namazi-2026-12-20";
    const tasks = [
      ["program", "Konuşmacılarla saat ve konu teyidi", 1],
      ["program", "Program akışı ve sunucu", 1],
      ["program", "Ses sistemi ve mikrofon kontrolü", 1],
      ["program", "Kur'an ve ilahi dinletisinin koordinasyonu", 1],
      ["ikram", "İkramların tedariki", 2],
      ["ikram", "Sürpriz hediyelerin hazırlanması", 2],
      ["ikram", "Dağıtım ekibi", 4],
      ["ikram", "Etkinlik sonrası toplama ve temizlik", 3],
      ["ulasim", "Servis verilecek yurtların belirlenmesi", 1],
      ["ulasim", "Araç ve şoför ayarlanması", 1],
      ["ulasim", "Güzergâh ve saatlerin duyurulması", 1],
      ["ulasim", "Her serviste bir sorumlu", 3],
      ["medya", "Afişin gruplarda ve sosyal medyada paylaşılması", 2],
      ["medya", "Yurtlarda duyuru yapılması", 3],
      ["medya", "Fotoğraf ve video çekimi", 2],
      ["medya", "Etkinlik sonrası paylaşım", 1]
    ];
    try {
      for (const [i, [id, name, desc]] of coms.entries()) await setDoc(doc(db, C("committees"), id), { name, desc, lead: "", order: i + 1 });
      if (!S.task.length) for (const [i, [committee, title, n]] of tasks.entries())
        await setDoc(doc(db, C("tasks"), "t" + String(i + 1).padStart(2, "0")), { title, committee, event: EV, people: [], need: n, status: "todo", due: "", note: "", by: S.me.name, at: serverTimestamp() });
      if (!S.ev.length) await setDoc(doc(db, "events", EV), {
        title: "Sabah Namazı Buluşması · Ricalü'l Fecr", date: "2026-12-20", time: "07.00 - 10.00", place: "Cami Kebir",
        desc: "Namaz öncesi vaaz, ikramlar ve sürpriz hediyeler, sohbet, zikir, Kur'an-ı Kerim ve ilahi dinletisi. Konuşmacılar: Dr. Yakup Aktaş, Halil İbrahim Arslan, Ahmet Kuzu."
      });
    } catch (err) { setStatus(errText(err), true); b.disabled = false; }
  });
  $("#newTask").addEventListener("click", () => openTask({ event: S.fEv && S.fEv !== "_genel" ? S.fEv : (nextEv() || {}).id }));
  $("#newCom").addEventListener("click", () => openCom());
  $("#newEv").addEventListener("click", () => openEv());
}
