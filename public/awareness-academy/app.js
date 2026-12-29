{
/* ---------- helpers ---------- */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const words = s => String(s || "").trim().split(/\s+/).filter(Boolean).length;
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
const SS = {
  get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch {} }
};
const COLORS = ["#0064e0", "#c2185b", "#e0590b", "#0b7f8a", "#6a3fd1", "#d92d3a", "#2f6b2f", "#1d1d1f"];
const VISUALS = ["shield", "phish", "lock", "device", "doc", "alert", "people", "eye", "ai", "check", "cloud", "data", "code"];
const CLAUDE_VOICES = [["airy", "Airy: light and warm"], ["buttery", "Buttery: smooth and rich"], ["glassy", "Glassy: clear and bright"], ["rounded", "Rounded: calm and steady"]];
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const addDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const fmtDate = s => { if (!s) return ""; const [y, m, d] = String(s).split("-").map(Number); if (!y) return String(s); return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }); };
const rid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36);

const P = { course: null, i: 0, c: 0, playing: false, paused: false, kind: "none", gen: 0, tag: "", posMs: 0, cT0: 0, pausedAt: 0, voice: "", rate: 1, cap: true, chunks: [] };
let E = null, dirty = false;
let V = "home";
/* ---------- illustrations ---------- */
function VIS(k, c) {
  const W = "#ffffff", D = "#1c2050";
  const spark = (x, y, s) => `<path d="M${x} ${y - s}L${x + s * .3} ${y - s * .3}L${x + s} ${y}L${x + s * .3} ${y + s * .3}L${x} ${y + s}L${x - s * .3} ${y + s * .3}L${x - s} ${y}L${x - s * .3} ${y - s * .3}Z" fill="${W}" opacity=".85" class="spark"/>`;
  const ring = `<circle class="ring" cx="120" cy="90" r="82" fill="none" stroke="${W}" stroke-opacity=".12" stroke-width="2" stroke-dasharray="4 8"/>`;
  const m = {
    shield: `${ring}<path d="M120 18 62 40v42c0 38 24 62 58 76 34-14 58-38 58-76V40z" fill="${c}"/><path d="M120 18v140c34-14 58-38 58-76V40z" fill="${W}" opacity=".14"/><path d="m94 88 18 18 34-38" stroke="${W}" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${spark(196, 36, 9)}${spark(44, 130, 6)}`,
    phish: `${ring}<rect x="40" y="62" width="130" height="92" rx="10" fill="${W}"/><path d="m40 70 65 48 65-48" stroke="${c}" stroke-width="7" fill="none" stroke-linejoin="round"/><path d="M190 6v66" stroke="${W}" stroke-width="3"/><path d="M190 72v30a16 16 0 1 1-32 0" stroke="${W}" stroke-width="7" fill="none" stroke-linecap="round"/><path d="m158 102-8-8" stroke="${W}" stroke-width="7" stroke-linecap="round"/><circle cx="62" cy="52" r="18" fill="${c}"/><rect x="59" y="40" width="6" height="15" rx="3" fill="${W}"/><circle cx="62" cy="61" r="3.5" fill="${W}"/>`,
    lock: `${ring}<path d="M88 82V60a32 32 0 0 1 64 0v22" stroke="${W}" stroke-width="12" fill="none"/><rect x="66" y="78" width="108" height="84" rx="14" fill="${c}"/><circle cx="120" cy="112" r="11" fill="${W}"/><rect x="115" y="114" width="10" height="26" rx="5" fill="${W}"/>${[0, 1, 2, 3].map(i => `<circle cx="${42 + i * 14}" cy="40" r="5" fill="${W}" opacity=".7"/>`).join("")}${spark(200, 140, 8)}`,
    device: `${ring}<rect x="38" y="28" width="164" height="104" rx="10" fill="${D}" stroke="${W}" stroke-width="5"/><path d="M106 78v-8a14 14 0 0 1 28 0v8" stroke="${c}" stroke-width="6" fill="none"/><rect x="98" y="76" width="44" height="34" rx="6" fill="${c}"/><circle cx="120" cy="92" r="4" fill="${W}"/><path d="M18 140h204l-16 16H34z" fill="${W}"/>${spark(214, 26, 8)}`,
    doc: `${ring}<rect x="66" y="16" width="108" height="148" rx="10" fill="${W}"/>${[40, 56, 72, 104, 120, 136].map((y, i) => `<rect x="82" y="${y}" width="${i % 3 === 2 ? 50 : 76}" height="7" rx="3.5" fill="#c9cbe0"/>`).join("")}<rect x="82" y="86" width="64" height="11" rx="2" fill="${D}"/><rect x="100" y="134" width="56" height="11" rx="2" fill="${D}"/><circle cx="172" cy="140" r="24" fill="${c}"/><path d="m161 140 8 8 15-16" stroke="${W}" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
    alert: `${ring}<path d="M120 26 200 152H40z" fill="${c}" stroke="${c}" stroke-width="14" stroke-linejoin="round"/><rect x="113" y="70" width="14" height="46" rx="7" fill="${W}"/><circle cx="120" cy="134" r="8" fill="${W}"/><path d="M28 60a60 60 0 0 1 22-30M212 60a60 60 0 0 0-22-30" stroke="${W}" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>`,
    people: `${ring}<path d="M66 70 120 50 174 70" stroke="${W}" stroke-width="2" stroke-dasharray="4 5" opacity=".6"/><circle cx="66" cy="78" r="18" fill="${W}" opacity=".8"/><path d="M36 146a30 30 0 0 1 60 0z" fill="${W}" opacity=".8"/><circle cx="174" cy="78" r="18" fill="${W}" opacity=".8"/><path d="M144 146a30 30 0 0 1 60 0z" fill="${W}" opacity=".8"/><circle cx="120" cy="66" r="24" fill="${c}"/><path d="M80 156a40 40 0 0 1 80 0z" fill="${c}"/>${spark(120, 22, 8)}`,
    eye: `${ring}<path d="M24 90q96-90 192 0-96 90-192 0z" fill="${D}" stroke="${W}" stroke-width="6"/><circle cx="120" cy="90" r="34" fill="${c}"/><circle cx="120" cy="90" r="14" fill="${D}"/><circle cx="130" cy="80" r="6" fill="${W}"/>${spark(204, 36, 9)}`,
    ai: `${ring}${[0, 1, 2, 3].map(i => `<path d="M${88 + i * 21} 34v-16M${88 + i * 21} 146v16" stroke="${W}" stroke-width="5" stroke-linecap="round"/>`).join("")}${[0, 1, 2].map(i => `<path d="M54 ${62 + i * 28}h-16M186 ${62 + i * 28}h16" stroke="${W}" stroke-width="5" stroke-linecap="round"/>`).join("")}<rect x="62" y="34" width="116" height="112" rx="20" fill="${c}"/><circle cx="98" cy="84" r="10" fill="${W}"/><circle cx="142" cy="84" r="10" fill="${W}"/><path d="M98 116q22 14 44 0" stroke="${W}" stroke-width="6" fill="none" stroke-linecap="round"/>${spark(206, 30, 10)}${spark(30, 150, 7)}`,
    check: `${ring}<circle cx="120" cy="90" r="64" fill="${c}"/><path d="m88 92 22 22 44-48" stroke="${W}" stroke-width="14" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${spark(196, 30, 9)}`,
    cloud: `${ring}<path d="M66 130a34 34 0 0 1 4-68 44 44 0 0 1 84-8 32 32 0 0 1 22 76z" fill="${W}"/><path d="M104 118V82m0 0-14 14m14-14 14 14M138 82v36m0 0-14-14m14 14 14-14" stroke="${c}" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${spark(30, 40, 7)}`,
    code: `${ring}<rect x="30" y="30" width="180" height="120" rx="12" fill="${D}" stroke="${W}" stroke-width="5"/><path d="M30 54h180" stroke="${W}" stroke-width="4" opacity=".5"/><circle cx="46" cy="42" r="4" fill="${c}"/><circle cx="60" cy="42" r="4" fill="${W}" opacity=".6"/><path d="m92 80-22 20 22 20M148 80l22 20-22 20" stroke="${c}" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="m130 74-20 54" stroke="${W}" stroke-width="7" stroke-linecap="round"/>${spark(214, 24, 8)}`,
    data: `${ring}<ellipse cx="120" cy="44" rx="58" ry="18" fill="${W}"/><path d="M62 44v92c0 10 26 18 58 18s58-8 58-18V44c0 10-26 18-58 18S62 54 62 44z" fill="${c}"/><path d="M62 90c0 10 26 18 58 18s58-8 58-18" stroke="${W}" stroke-width="4" fill="none" opacity=".7"/>`
  };
  return `<svg class="v" viewBox="0 0 240 180" aria-hidden="true">${m[k] || m.shield}</svg>`;
}

/* ---------- course store ---------- */
const BUILT = window.BUILTIN_COURSES || [];
let saved = {};           // id -> course (override or custom), from db or this browser
let db = null, dbReady = false;
function allCourses() {
  const out = BUILT.map(b => saved[b.id] ? { ...saved[b.id], builtin: true } : b);
  Object.values(saved).forEach(c => { if (!BUILT.find(b => b.id === c.id)) out.push(c); });
  return out;
}
const getCourse = id => allCourses().find(c => c.id === id);
function normalize(c) {
  c = c || {};
  const sc = Array.isArray(c.scenes) ? c.scenes : [];
  const qz = Array.isArray(c.quiz) ? c.quiz : [];
  return {
    id: String(c.id || "c" + Date.now().toString(36)),
    title: String(c.title || "Untitled course"), subtitle: String(c.subtitle || ""), category: String(c.category || "Custom courses"),
    color: /^#[0-9a-f]{6}$/i.test(c.color || "") ? c.color : COLORS[0],
    voice: String(c.voice || "airy"), rate: Math.min(1.3, Math.max(.8, +c.rate || 1)),
    passMark: Math.min(100, Math.max(0, Math.round(+c.passMark || 80))),
    scenes: sc.map(s => ({ title: String(s.title || ""), narration: String(s.narration || ""), points: (Array.isArray(s.points) ? s.points : String(s.points || "").split("\n")).map(String).filter(x => x.trim()).slice(0, 5), visual: VISUALS.includes(s.visual) ? s.visual : "shield", module: String(s.module || ""), ...(s.ix && s.ix.type ? { ix: JSON.parse(JSON.stringify(s.ix)) } : {}), ...(s.talk && Array.isArray(s.talk.lines) ? { talk: JSON.parse(JSON.stringify(s.talk)) } : {}) })),
    director: !!c.director,
    hosts: Array.isArray(c.hosts) ? c.hosts.filter(h => window.CAST && window.CAST[h]) : [],
    hostVoices: c.hostVoices && typeof c.hostVoices === "object" ? { ...c.hostVoices } : {},
    quiz: qz.map(q => { const o = (Array.isArray(q.options) ? q.options : []).map(String).slice(0, 6); while (o.length < 2) o.push(""); return { q: String(q.q || ""), options: o, answer: Math.min(o.length - 1, Math.max(0, +q.answer || 0)), why: String(q.why || "") }; })
  };
}
async function persist(c) {
  c = normalize(c); c.updated = Date.now();
  saved[c.id] = c;
  if (db) { await db.doc("courses/" + c.id).set(c); return "shared"; }
  LS.set("aa.courses", saved); return "local";
}
async function unpersist(id) {
  delete saved[id];
  if (db) { await db.doc("courses/" + id).delete(); return; }
  LS.set("aa.courses", saved);
}
function storeNote() {
  const el = $("s-store"); if (!el) return;
  el.textContent = db ? "Saved courses are stored with this app, so every learner sees your edits." : "Saved courses are kept in this browser until shared storage connects.";
}
saved = LS.get("aa.courses", {});

/* ---------- identity, progress, organisations ---------- */
const S = { user: null, uid: "", me: null, admin: false, ready: false, signedIn: SS.get("aa.signed") === "1", guest: false,
  member: null, memberLoaded: false, request: null, myProg: {},
  orgs: {}, members: {}, progAll: {}, requests: {}, names: {} };
let progWriting = false, progAgain = false;
function progKey() { return "aa.p:" + (S.uid || "guest"); }
async function writeProg() {
  LS.set(progKey(), S.myProg);
  if (!db || !S.uid) return;
  if (progWriting) { progAgain = true; return; }
  progWriting = true;
  try { await db.doc("progress/" + S.uid).set({ uid: S.uid, courses: S.myProg, updated: Date.now() }); } catch {}
  progWriting = false;
  if (progAgain) { progAgain = false; writeProg(); }
}
function recordProgress(cid, patch) {
  const cur = S.myProg[cid] || {};
  S.myProg[cid] = { ...cur, ...patch, last: today() };
  writeProg();
  try {
    if (window.parent && window.parent !== window && (patch.passed || patch.watched || patch.best != null)) {
      const course = getCourse(cid);
      window.parent.postMessage({
        type: "scero_training_complete",
        courseId: cid,
        title: (course && course.title) || cid,
        category: (course && course.category) || "Security Awareness",
        score: S.myProg[cid].best ?? null,
        passed: !!S.myProg[cid].passed,
        watched: !!S.myProg[cid].watched,
        doneOn: S.myProg[cid].doneOn || today(),
      }, "*");
    }
  } catch {}
}
function statusOf(pr, due) {
  pr = pr || {};
  if (pr.passed) return { key: "done", label: "Completed", cls: "done" };
  const late = due && due < today();
  if (late) return { key: "late", label: "Overdue", cls: "late" };
  if (pr.scene > 0 || pr.watched || pr.best) return { key: "prog", label: "In progress", cls: "prog" };
  return { key: "todo", label: "Not started", cls: "" };
}
async function names(ids) {
  ids = [...new Set(ids.filter(Boolean))];
  if (!S.user || !ids.length) return S.names;
  try { const ps = await S.user.profiles(ids); Object.entries(ps || {}).forEach(([id, p]) => S.names[id] = p || {}); } catch {}
  return S.names;
}
const nm = id => (S.names[id] && S.names[id].name) || "Unnamed learner";
const em = id => (S.names[id] && S.names[id].email) || "";

/* ---------- voice engine ---------- */
let tts = null;
let bVoices = [];
function rankVoice(v) {
  let s = 0; const n = v.name;
  if (!/^en/i.test(v.lang)) s -= 100;
  if (/natural|neural|online|premium|enhanced/i.test(n)) s += 50;
  if (/aria|jenny|sonia|libby|natasha|emma|ava|samantha|serena|neerja|google uk english female|google us english/i.test(n)) s += 30;
  if (/female/i.test(n)) s += 10;
  return s;
}
function loadBrowserVoices() {
  try { bVoices = (speechSynthesis.getVoices() || []).slice().sort((a, b) => rankVoice(b) - rankVoice(a)).filter(v => /^en/i.test(v.lang)).slice(0, 12); } catch { bVoices = []; }
  fillVoiceSelects();
}
function voiceStatus() {
  const el = $("vstat");
  if (tts) { el.className = "vstat ok"; el.lastElementChild.textContent = "Natural voice ready"; }
  else if (bVoices.length) { el.className = "vstat"; el.lastElementChild.textContent = "Using device voice"; }
  else { el.className = "vstat"; el.lastElementChild.textContent = "Captions only"; }
}
function voiceOptions(selected, cast) {
  let h = "";
  if (cast) h += `<option value="cast"${selected === "cast" ? " selected" : ""}>Each presenter's own voice</option>`;
  if (tts) h += `<optgroup label="Natural voices">${CLAUDE_VOICES.map(([v, l]) => `<option value="${v}"${v === selected ? " selected" : ""}>${esc(l)}</option>`).join("")}</optgroup>`;
  if (bVoices.length) h += `<optgroup label="Device voices">${bVoices.map(v => `<option value="b:${esc(v.name)}"${"b:" + v.name === selected ? " selected" : ""}>${esc(v.name)}</option>`).join("")}</optgroup>`;
  if (!h) h = `<option value="">Captions only</option>`;
  return h;
}
function resolveVoice(v) {
  if (tts && v === "cast") return { kind: "claude", voice: "cast" };
  if (tts && CLAUDE_VOICES.some(x => x[0] === v)) return { kind: "claude", voice: v };
  if (bVoices.length) { const bv = (v && v.startsWith("b:") && bVoices.find(x => "b:" + x.name === v)) || bVoices[0]; return { kind: "browser", voice: bv }; }
  if (tts) return { kind: "claude", voice: "airy" };
  return { kind: "none" };
}
function fillVoiceSelects() {
  voiceStatus();
  if (P.course) { const s = $("c-voice"); s.innerHTML = voiceOptions(P.voice, P.course.hosts.length > 0); s.value = P.voice; if (!s.value && s.options.length) s.selectedIndex = 0; }
  if (E) { const s = $("e-voice"); s.innerHTML = voiceOptions(E.voice, (E.hosts || []).length > 0); s.value = E.voice; }
}
// Split narration into natural phrases. Short pieces keep device voices from cutting out,
// and let captions follow the voice.
function chunkText(text, max) {
  const sents = String(text).replace(/\s+/g, " ").trim().match(/[^.!?]+(?:[.!?]+["'”’)]*|$)\s*/g) || [String(text)];
  const out = []; let cur = "";
  const push = p => { p = p.trim(); if (!p) return; if (cur && cur.length + 1 + p.length > max) { out.push(cur); cur = p; } else cur = cur ? cur + " " + p : p; };
  for (let s of sents) {
    s = s.trim(); if (!s) continue;
    if (s.length > max) s.split(/(?<=[,;:])\s+/).forEach(push); else push(s);
  }
  if (cur) out.push(cur);
  return out.length ? out : [String(text)];
}
const sceneText = s => s.talk ? s.talk.lines.map(l => l[1]).join(" ") : (s.title ? s.title.replace(/[.!?:]*$/, ".") + " " : "") + s.narration;

/* ---------- views ---------- */
function show(v) {
  V = v;
  ["signin", "learn", "admin", "home", "player", "quiz", "result", "studio"].forEach(x => $("v-" + x).classList.toggle("hide", x !== v));
  $("hdr").classList.toggle("hide", v === "signin");
  if ($("nav-learn")) $("nav-learn").setAttribute("aria-current", v === "learn" ? "page" : "false");
  $("nav-home").setAttribute("aria-current", ["home", "player", "quiz", "result"].includes(v) ? "page" : "false");
  $("nav-studio").setAttribute("aria-current", v === "studio" ? "page" : "false");
  $("nav-admin").setAttribute("aria-current", v === "admin" ? "page" : "false");
  if (v !== "player") stopNarration();
  window.scrollTo(0, 0);
}
function setAccent(c) { document.documentElement.style.setProperty("--c", c); }
function goHome() { if (S.admin || S.guest) { renderHome(); show("home"); } else if (S.member) { renderLearn(); show("learn"); } else { renderHome(); show("home"); } }

/* ---------- library (admins / preview) ---------- */
function estMin(c) { const w = c.scenes.reduce((a, s) => a + words(s.talk ? s.talk.lines.map(l => l[1]).join(" ") : s.narration), 0), ix = c.scenes.filter(s => s.ix).length; return Math.max(1, Math.round(w / 150 + c.quiz.length * .35 + ix * .75)); }
function mods(c) { const m = []; c.scenes.forEach(s => { if (s.module && !m.includes(s.module)) m.push(s.module); }); return m; }
const TRACKS = (window.COURSE_TRACKS || []).map(t => t.name);
function trackOrder(c) { const i = TRACKS.indexOf(c.category); return i < 0 ? TRACKS.length : i; }
function tracksOf(cs) { const out = [...TRACKS]; cs.forEach(c => { if (!out.includes(c.category)) out.push(c.category); }); return out.filter(t => cs.some(c => c.category === t)); }
const LF = { q: "", len: "", track: "" };
function lenBand(m) { return m <= 10 ? "s" : m <= 25 ? "m" : "l"; }
function cardHTML(c) {
  const pr = S.myProg[c.id];
  const st = pr && pr.best != null ? (pr.passed ? `<span class="done">✓ Passed · best ${pr.best}%</span>` : `<span>Best score ${pr.best}%</span>`) : "";
  return `<article class="card" style="--c:${esc(c.color)}">
    <div class="top" style="background:linear-gradient(135deg, ${esc(c.color)} 0%, color-mix(in srgb, ${esc(c.color)} 72%, #0b6fd1) 100%)">${VIS(c.scenes[0]?.visual || "shield", "rgba(255,255,255,0.22)")}</div>
    <div class="body"><div style="display:flex;gap:6px;flex-wrap:wrap"><span class="tag">${c.builtin ? "Ready-made" : "Custom"}</span><span class="tag dur">~${estMin(c)} min</span></div><h3>${esc(c.title)}</h3><p>${esc(c.subtitle)}</p>
    <div class="meta">${mods(c).length > 1 ? `<span>${mods(c).length} modules</span>` : ""}<span>${c.scenes.length} scenes</span><span>${c.quiz.length} questions</span>${st}</div>
    <div class="acts"><button class="pri" data-play="${esc(c.id)}">▶ Start</button>${S.admin ? `<button class="ghost" data-edit="${esc(c.id)}">Customise</button>` : ""}</div></div></article>`;
}
function renderHome() {
  const all = allCourses().map(c => ({ ...c, category: c.category || "Custom courses" }));
  const total = all.reduce((a, c) => a + estMin(normalize(c)), 0);
  $("lib-sub").textContent = `${all.length} courses · about ${Math.round(total / 60 * 10) / 10} hours of narrated training. Assign them to client organisations in the Admin center.`;
  const tr = tracksOf(all);
  $("f-track").innerHTML = [["", "All tracks", all.length], ...tr.map(t => [t, t, all.filter(c => c.category === t).length])]
    .map(([v, l, n]) => `<button data-track="${esc(v)}" aria-pressed="${LF.track === v}">${esc(l)}<span>${n}</span></button>`).join("");
  const q = LF.q.trim().toLowerCase();
  const list = all.filter(c => (!LF.track || c.category === LF.track) && (!LF.len || lenBand(estMin(normalize(c))) === LF.len)
    && (!q || (c.title + " " + c.subtitle + " " + c.category).toLowerCase().includes(q)))
    .sort((a, b) => trackOrder(a) - trackOrder(b) || estMin(normalize(a)) - estMin(normalize(b)));
  const blurb = t => ((window.COURSE_TRACKS || []).find(x => x.name === t) || {}).blurb || "";
  const groups = tracksOf(list).map(t => `<section class="track"><h3>${esc(t)}</h3>${blurb(t) ? `<p>${esc(blurb(t))}</p>` : ""}<div class="grid">${list.filter(c => c.category === t).map(cardHTML).join("")}</div></section>`).join("");
  const add = S.admin ? `<section class="track"><div class="grid"><button class="newcard" id="newcard"><div><svg viewBox="0 0 48 48" width="44" height="44"><circle cx="24" cy="24" r="22" fill="var(--ac)"/><path d="M24 14v20M14 24h20" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg><b>Create a course</b>Paste your content and a narrated course and quiz are generated.</div></button></div></section>` : "";
  $("grid").innerHTML = (groups || `<div class="empty" style="margin-top:24px">No courses match. Try a different search or filter.</div>`) + add;
  const ic = BUILT[0];
  if (ic) { const s = ic.scenes[4] || ic.scenes[0]; $("hero-art").innerHTML = `<div class="glow" style="position:absolute;width:72%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle, rgba(42,139,230,0.38), rgba(238,107,31,0.16) 60%, transparent 75%);filter:blur(42px);left:-12%;top:-24%"></div>${VIS(s.visual, "#0064e0")}<ul>${s.points.map(p => `<li>${esc(p)}</li>`).join("")}</ul><div class="bar">${esc(s.narration.split(". ")[0])}.</div>`; }
  $("hero-new").classList.toggle("hide", !S.admin);
}
$("f-q").addEventListener("input", e => { LF.q = e.target.value; renderHome(); });
$("f-len").addEventListener("change", e => { LF.len = e.target.value; renderHome(); });
$("f-track").addEventListener("click", e => { const b = e.target.closest("[data-track]"); if (!b) return; LF.track = b.dataset.track; renderHome(); });
$("grid").addEventListener("click", e => {
  const p = e.target.closest("[data-play]"), ed = e.target.closest("[data-edit]");
  if (p) openPlayer(getCourse(p.dataset.play));
  else if (ed) openStudio(ed.dataset.edit);
  else if (e.target.closest("#newcard")) { openStudio(); openGen(); }
});
$("hero-play").onclick = () => openPlayer(getCourse("infosec"));
$("hero-new").onclick = () => { openStudio(); openGen(); };
if ($("nav-learn")) $("nav-learn").onclick = () => { renderLearn(); show("learn"); };
$("nav-home").onclick = () => { renderHome(); show("home"); };
$("home-btn").onclick = () => goHome();
$("nav-studio").onclick = () => openStudio();
$("nav-admin").onclick = () => openAdmin();

/* ---------- player ---------- */
function openPlayer(c, preview, due) {
  if (!c) return;
  P.course = normalize(c); P.preview = !!preview; P.playing = false; P.paused = false;
  P.rate = c.rate || 1;
  P.voice = P.course.hosts.length ? "cast" : c.voice;
  P.host = null; closeIx();
  $("stage").classList.toggle("has-host", P.course.hosts.length > 0);
  $("stage").classList.toggle("dir", P.course.director && P.course.hosts.length > 0);
  $("stage").dataset.shot = "medium"; $("stage").dataset.side = "left"; P.vigPrev = null; P.lastShot = "medium"; P.vstate = null;
  setAccent(P.course.color);
  $("p-title").textContent = (preview ? "Preview: " : "") + P.course.title;
  $("segs").innerHTML = P.course.scenes.map(() => "<span><i></i></span>").join("");
  let lastM = null;
  $("toc").innerHTML = P.course.scenes.map((s, i) => { const hd = s.module && s.module !== lastM ? `<h4>${esc(s.module)}</h4>` : ""; lastM = s.module || lastM; return hd + `<button data-i="${i}"><b>${i + 1}</b><span>${esc(s.title)}${s.ix ? `<em class="ixm">Interactive</em>` : ""}</span></button>`; }).join("");
  $("c-rate").value = P.rate; $("c-rate-t").textContent = (+P.rate).toFixed(2).replace(/0$/, "") + "×";
  $("endcard").classList.add("hide");
  const pr = !preview && S.myProg[P.course.id];
  const at = pr && pr.scene || 0;
  const startAt = at > 0 && at < P.course.scenes.length ? at : 0;
  $("bigplay").classList.remove("hide");
  $("bigplay-t").textContent = startAt ? `Resume from scene ${startAt + 1} of ${P.course.scenes.length}` : `Start lesson · ${P.course.scenes.length} scenes · about ${estMin(P.course)} min with quiz`;
  P.kind = resolveVoice(P.voice).kind; buildChunks();
  fillVoiceSelects();
  showScene(startAt, true);
  syncPlayBtn();
  show("player");
}
// Captions are always short phrases. The voice gets whole scenes where it can, so it flows without breaks.
function buildChunks() {
  P.chunks = P.course.scenes.map(s => s.talk ? s.talk.lines.map(l => l[1]) : chunkText(sceneText(s), 170));
  P.capStart = P.chunks.map(ch => { const tot = ch.reduce((a, t) => a + t.length + 1, 0); let acc = 0; return ch.map(t => { const st = acc / tot; acc += t.length + 1; return st; }); });
}
function capIndex(k, f) { const st = P.capStart[k] || [0]; let c = 0; for (let j = 0; j < st.length; j++) if (st[j] <= f + 1e-6) c = j; return c; }
// Whole-scene speech pieces from caption phrase c0 onwards, each up to max characters, with where they sit in the scene (0 to 1).
function speechParts(k, c0, max) {
  const ch = P.chunks[k] || [], st = P.capStart[k] || [0], out = []; let cur = [], from = c0;
  const tk = P.course.scenes[k] && P.course.scenes[k].talk;
  if (tk) return tk.lines.slice(c0).map((l, j) => ({ text: l[1], start: st[c0 + j], end: st[c0 + j + 1] ?? 1, who: l[0], c: c0 + j }));
  for (let j = c0; j < ch.length; j++) {
    if (cur.length && cur.join(" ").length + ch[j].length + 1 > max) { out.push({ text: cur.join(" "), start: st[from], end: st[j] }); cur = []; from = j; }
    cur.push(ch[j]);
  }
  if (cur.length) out.push({ text: cur.join(" "), start: st[from], end: 1 });
  return out;
}
const estLineMs = t => words(t) / (P.wpms || (2.5 / 1000) * P.rate);
function wholeSceneVoice(v) { return v && (v.localService || /natural|online/i.test(v.name)) && !/google/i.test(v.name); }
const chunkMs = t => Math.max(1200, words(t) / (2.5 * P.rate) * 1000);
function showScene(i, reset) {
  const s = P.course.scenes[i]; if (!s) return;
  P.i = i; P.c = 0; P.posMs = 0; P.cT0 = performance.now();
  if (!P.preview && P.playing && (S.myProg[P.course.id] || {}).scene !== i) recordProgress(P.course.id, { scene: i });
  const left = P.course.scenes.slice(i).reduce((a, x) => a + words(sceneText(x)), 0) / (2.5 * P.rate) / 60;
  $("c-time").textContent = `About ${Math.max(1, Math.round(left))} min of lesson left`;
  const IXL = { check: "Quick check", hotspot: "Spot the red flags", inbox: "Inbox triage", sort: "Sort it", branch: "Scenario" };
  const body = s.ix ? `<div class="ix-teaser">${iconSVG(s.ix.type === "branch" ? "users" : s.ix.type === "inbox" || s.ix.type === "hotspot" ? "mail" : "check")}<span>Your turn · ${esc(IXL[s.ix.type] || "Activity")}</span></div>`
    : `<ul>${s.points.map(p => `<li>${iconSVG(pickIcon(p))}<span>${esc(p)}</span></li>`).join("")}</ul>`;
  $("scene").innerHTML = `<div class="art">${VIS(s.ix ? "check" : s.visual, P.course.color)}</div><div><div class="num">${s.module ? esc(s.module) + " · " : ""}Scene ${i + 1} of ${P.course.scenes.length}</div><h3>${esc(s.title)}</h3>${body}</div>`;
  setHost(hostFor(i));
  renderTalk(s);
  if (isDir()) { $("stage").dataset.side = i % 2 ? "right" : "left"; direct(i, 0, true); }
  setCap((P.chunks[i] || [])[0] || "");
  [...$("segs").children].forEach((el, k) => el.firstChild.style.width = k < i ? "100%" : "0%");
  $("toc").querySelectorAll("button").forEach((el, k) => el.setAttribute("aria-current", k === i));
  if (!P.playing && reset !== false) revealAll(); else reveal();
}
function setCap(t) { if ($("cap").textContent !== t) $("cap").textContent = t; }
function reveal() {
  const lis = document.querySelectorAll("#scene li"), nc = (P.chunks[P.i] || [1]).length;
  const n = Math.ceil((P.c + 1) / nc * lis.length);
  lis.forEach((li, k) => { if (k < n) li.classList.add("on"); });
}
function revealAll() { document.querySelectorAll("#scene li").forEach(li => li.classList.add("on")); }
function enterChunk(k, c) {
  if (k !== P.i) showScene(k, false);
  P.c = c; P.cT0 = performance.now(); if (P.kind !== "claude") P.posMs = 0;
  setCap((P.chunks[k] || [])[c] || ""); reveal();
  if (isDir()) direct(k, c); else if (c % 2 === 1 || c === 0) gesture();
}
function tick() {
  if (V === "player" && P.course && P.playing && !P.paused) {
    const ch = P.chunks[P.i] || [""], t = ch[P.c] || "", d = chunkMs(t);
    const el = performance.now() - P.cT0;
    let f = (P.c + Math.min(1, el / d)) / ch.length;
    const L = P.kind === "claude" && P.curLine && P.lineMeta && P.lineMeta[P.curLine];
    if (L && L.k === P.i) {
      f = L.start + Math.min(.999, P.posMs / estLineMs(L.text)) * (L.end - L.start);
      const c = capIndex(P.i, f); if (c !== P.c) enterChunk(P.i, c);
    }
    const seg = $("segs").children[P.i]; if (seg) seg.firstChild.style.width = (Math.min(1, f) * 100) + "%";
    if (P.kind === "none" && el >= d) {
      if (P.c + 1 < ch.length) enterChunk(P.i, P.c + 1);
      else if (P.course.scenes[P.i].ix) openIx(P.i);
      else if (P.i + 1 < P.course.scenes.length) enterChunk(P.i + 1, 0);
      else finish();
    }
  }
  if (V === "player" && P.course) syncTalking();
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

function stopNarration() {
  P.gen++;
  try { if (tts && P.kind === "claude") tts.stop?.(); } catch {}
  try { if ("speechSynthesis" in window) speechSynthesis.cancel(); } catch {}
  P.playing = false; P.paused = false; syncPlayBtn();
}
function syncPlayBtn() { $("c-play").textContent = P.playing && !P.paused ? "❚❚ Pause" : (P.paused ? "▶ Resume" : "▶ Play"); }
function play(i, c0) {
  c0 = c0 || 0;
  // cancel anything still speaking, without stopping a Claude reading we're about to replace
  P.gen++;
  try { if ("speechSynthesis" in window) speechSynthesis.cancel(); } catch {}
  const g = P.gen;
  const rv = resolveVoice(P.voice);
  if (rv.kind !== P.kind) { P.kind = rv.kind; buildChunks(); }
  $("bigplay").classList.add("hide"); $("endcard").classList.add("hide");
  closeIx(); P.talker = null;
  P.playing = true; P.paused = false;
  showScene(i, false); enterChunk(i, c0);
  syncPlayBtn();
  const N = P.course.scenes.length;
  // Narration runs up to the next interactive scene, then pauses for the activity.
  let segEnd = N - 1;
  for (let k = i; k < N; k++) if (P.course.scenes[k].ix) { segEnd = k; break; }
  const endSeg = () => { if (P.course.scenes[segEnd].ix) openIx(segEnd); else finish(); };
  if (rv.kind === "claude") {
    P.tag = "g" + g + "_"; P.lineMeta = {}; P.curLine = null;
    const lines = (k, from) => speechParts(k, from, 1800).map((p, j) => {
      const id = `${P.tag}${k}_${from}_${j}`; P.lineMeta[id] = { k, ...p };
      return { text: p.text, voice: p.who && rv.voice === "cast" ? castVoice(p.who) : voiceFor(k, rv.voice), rate: P.rate, language: "en", id };
    });
    const onErr = err => {
      if (g !== P.gen) return;
      const code = err && err.code;
      if (code === "viewer_stopped" || code === "stopped") { P.playing = false; syncPlayBtn(); return; }
      if (code === "not_granted") { tts = null; }
      P.voice = bVoices[0] ? "b:" + bVoices[0].name : "";
      fillVoiceSelects(); play(P.i, P.c);
    };
    P.queued = i;
    // Keep the reading two scenes ahead, so the voice never waits between scenes.
    P.queue = upto => {
      while (P.queued < Math.min(upto, segEnd)) {
        const k = ++P.queued, last = k === segEnd;
        tts.add(lines(k, 0)).then(() => { if (g === P.gen && last) endSeg(); }).catch(onErr);
      }
    };
    tts.speak(lines(i, c0)).then(() => { if (g === P.gen && i === segEnd) endSeg(); }).catch(onErr);
    P.queue(i + 2);
  } else if (rv.kind === "browser") {
    const whole = wholeSceneVoice(rv.voice);
    const sayScene = (k, from) => {
      if (g !== P.gen) return;
      if (k > segEnd) return endSeg();
      const tk = P.course.scenes[k].talk;
      const parts = tk ? speechParts(k, from, 2400) : whole ? speechParts(k, from, 2400) : P.chunks[k].slice(from).map((t, j) => ({ text: t, start: P.capStart[k][from + j], end: P.capStart[k][from + j + 1] ?? 1, c: from + j }));
      parts.forEach((p, j) => {
        const u = new SpeechSynthesisUtterance(p.text);
        const pv = p.who ? (bVoices[Math.max(0, tk.cast.indexOf(p.who)) % bVoices.length] || rv.voice) : rv.voice;
        u.voice = pv; u.lang = pv.lang; u.rate = P.rate; u.pitch = p.who ? 1 + (tk.cast.indexOf(p.who) % 3) * .06 : 1.02;
        u.onstart = () => { P.uttOn = true; if (g === P.gen) enterChunk(k, p.c ?? capIndex(k, p.start)); };
        u.onboundary = e => { P.uttOn = true; if (g !== P.gen || !whole || tk) return; const f = p.start + (e.charIndex / p.text.length) * (p.end - p.start); const c = capIndex(k, f); if (c !== P.c) enterChunk(k, c); };
        u.onend = () => { P.uttOn = false; if (j === parts.length - 1 && g === P.gen && P.playing && !P.paused) setTimeout(() => sayScene(k + 1, 0), 500); };
        u.onerror = e => { P.uttOn = false; if (g === P.gen && !/interrupted|canceled/.test(e.error || "")) { P.kind = "none"; P.cT0 = performance.now(); } };
        speechSynthesis.speak(u);
      });
    };
    sayScene(i, c0);
  }
  // kind "none": tick() moves through phrases on a timer, with captions
}
function pause() {
  if (!P.playing) return;
  P.paused = true; P.pausedAt = performance.now();
  if (P.kind === "claude") { try { tts.pause(); } catch {} }
  else if (P.kind === "browser") { P.gen++; try { speechSynthesis.cancel(); } catch {} }
  syncPlayBtn();
}
function resume() {
  if (P.kind === "claude") { P.paused = false; try { tts.resume(); } catch { play(P.i, P.c); } syncPlayBtn(); return; }
  if (P.kind === "browser") { play(P.i, P.c); return; }
  P.paused = false; P.cT0 += performance.now() - P.pausedAt; syncPlayBtn();
}
function finish() {
  closeIx();
  if (!P.preview) recordProgress(P.course.id, { scene: 0, watched: true });
  P.playing = false; P.paused = false; syncPlayBtn();
  [...$("segs").children].forEach(el => el.firstChild.style.width = "100%");
  revealAll();
  $("endcard").classList.remove("hide");
  $("end-quiz").classList.toggle("hide", !P.course.quiz.length);
}
$("bigplay").onclick = () => play(P.i);
$("c-play").onclick = () => { if (P.playing && !P.paused) pause(); else if (P.paused) resume(); else play(P.i); };
$("c-prev").onclick = () => { const i = Math.max(0, P.i - 1); P.playing || P.inIx != null ? play(i) : showScene(i); };
$("c-next").onclick = () => { const i = Math.min(P.course.scenes.length - 1, P.i + 1); P.playing || P.inIx != null ? play(i) : showScene(i); };
$("toc").onclick = e => { const b = e.target.closest("[data-i]"); if (!b) return; play(+b.dataset.i); const r = $("stage").getBoundingClientRect(); if (r.top < 60 || r.top > innerHeight * .5) $("stage").scrollIntoView({ block: "start", behavior: "smooth" }); };
$("c-voice").onchange = e => { P.voice = e.target.value; if (P.playing) play(P.i, P.c); else { P.kind = resolveVoice(P.voice).kind; buildChunks(); } };
$("c-rate").oninput = e => { P.rate = +e.target.value; P.wpms = 0; $("c-rate-t").textContent = P.rate.toFixed(2).replace(/0$/, "") + "×"; try { if (P.kind === "claude" && P.playing) tts.setRate?.(P.rate); } catch {} };
$("c-rate").onchange = () => { if (P.playing && P.kind === "browser") play(P.i, P.c); };
$("c-cap").onclick = e => { P.cap = !P.cap; $("cap").classList.toggle("off", !P.cap); e.target.textContent = P.cap ? "CC on" : "CC off"; e.target.setAttribute("aria-pressed", P.cap); };
$("p-back").onclick = () => { if (P.preview) openStudio(E && E.id); else goHome(); };
$("end-replay").onclick = () => play(0);
$("c-restart").onclick = () => play(0);
$("end-quiz").onclick = () => startQuiz();
addEventListener("keydown", e => {
  if (V !== "player" || /input|textarea|select/i.test(e.target.tagName)) return;
  if (e.key === " ") { e.preventDefault(); $("c-play").click(); }
  if (e.key === "ArrowRight") $("c-next").click();
  if (e.key === "ArrowLeft") $("c-prev").click();
});
// one-off speech (quiz, previews)
function speakText(t, voice, talker) {
  const rv = resolveVoice(P.voice);
  const inIx = P.inIx != null;
  if (inIx) { P.gen++; try { if ("speechSynthesis" in window) speechSynthesis.cancel(); } catch {} } else stopNarration();
  P.talker = talker || null;
  const v = voice && CLAUDE_VOICES.some(x => x[0] === voice) && rv.voice === "cast" ? voice : voiceFor(P.i, rv.voice);
  if (rv.kind === "claude") tts.speak(chunkText(t, 600).map(x => ({ text: x, voice: v, rate: P.rate, language: "en" }))).catch(() => {});
  else if (rv.kind === "browser") chunkText(t, 170).forEach(x => { const u = new SpeechSynthesisUtterance(x); u.voice = rv.voice; u.lang = rv.voice.lang; u.rate = P.rate; u.pitch = 1.03; u.onstart = () => P.uttOn = true; u.onend = u.onerror = () => P.uttOn = false; speechSynthesis.speak(u); });
  else P.sayUntil = performance.now() + words(t) / 2.5 * 1000;
}

/* ---------- presenters ---------- */
function hostFor(i) {
  const c = P.course; if (!c || !c.hosts.length) return null;
  const order = mods(c), m = order.indexOf(c.scenes[i] && c.scenes[i].module);
  return c.hosts[Math.max(0, m) % c.hosts.length];
}
function castVoice(id) { return (P.course && P.course.hostVoices[id]) || (window.CAST[id] || {}).voice || "airy"; }
function voiceFor(k, v) { return v === "cast" ? castVoice(hostFor(k) || "maya") : v; }
function hostSvg() { return $("host-fig").querySelector("svg"); }
function setHost(id) {
  if (!id) { $("host-fig").innerHTML = ""; $("host-nm").textContent = ""; P.host = null; return; }
  if (P.host === id) return;
  P.host = id; const c = window.CAST[id];
  $("host-fig").innerHTML = drawCharacter(id, "enter");
  const sv = hostSvg(); setPose(sv, "wave"); poseT = performance.now() + 600;
  $("host-nm").innerHTML = `<b></b><span></span>`; $("host-nm").firstChild.textContent = c.name; $("host-nm").lastChild.textContent = c.role;
}
const POSES = ["present", "open", "chest", "present", "heart", "open"];
let poseN = 0, poseT = 0;
function setPose(el, p) { if (el && el.dataset.pose !== p) el.dataset.pose = p; }
// Change hand pose every so often while talking, like a presenter would.
function gesture() {
  const s = hostSvg(); if (!s) return;
  const now = performance.now(); if (now - poseT < 2600) return;
  poseT = now; setPose(s, POSES[poseN++ % POSES.length]);
}
let moodT = 0;
function hostMood(m) { const s = hostSvg(); if (!s) return; s.classList.remove("happy", "thinking"); s.classList.add(m); setFace(s, m === "happy" ? "happy" : "concerned"); setPose(s, m === "happy" ? "heart" : "chest"); poseT = performance.now(); clearTimeout(moodT); moodT = setTimeout(() => s.classList.remove("happy", "thinking"), 3500); }
function speakingNow() {
  if (P.kind === "claude") return P.ttsState === "speaking";
  if (P.kind === "browser") return !!P.uttOn;
  return (P.playing && !P.paused) || performance.now() < (P.sayUntil || 0);
}
let mouthT = 0;
function mouth(el, talking) {
  if (!el) return;
  if (talking) {
    const now = performance.now(); if (now < mouthT) return;
    mouthT = now + 85 + Math.random() * 75;
    const opts = ["1", "2", "3", "2", "1", "0"]; el.dataset.m = opts[Math.floor(Math.random() * opts.length)];
  } else el.dataset.m = el.classList.contains("happy") ? "4" : (BASE_MOUTH[el.dataset.face] || "0");
}
function syncTalking() {
  const on = speakingNow(), host = hostSvg();
  const who = P.talker && P.talker.isConnected ? P.talker : host;
  if (host) { host.classList.toggle("talking", on && who === host); mouth(host, on && who === host); }
  if (P.talker && P.talker.isConnected) { P.talker.classList.toggle("talking", on && who === P.talker); mouth(P.talker, on && who === P.talker); }
  if (host && on && who === host && host.dataset.pose === "rest") gesture();
  if (host && who === host) glance(host, on);
  if (host && !on && !P.playing && P.inIx == null && performance.now() - poseT > 6000) setPose(host, "rest");
}

/* ---------- director: shots, images, expressions ---------- */
const isDir = () => P.course && P.course.director && P.course.hosts.length > 0 && $("stage").classList.contains("dir");
function sentiment(t) {
  t = t.toLowerCase();
  if (/\?|ask yourself|think about|consider|imagine/.test(t)) return "thinking";
  if (/billion|million|within minutes|in seconds|surpris|in fact|even if|hundred/.test(t)) return "surprised";
  if (/never|don't|do not|attack|breach|stolen|steal|risk|danger|harm|fraud|malware|ransom|leak|mistake|threat|criminal|lose|lost|fake|suspicious/.test(t)) return "concerned";
  if (/good news|welcome|thank|great|well done|easy|simple|strongest|confidence|proud|safe/.test(t)) return "happy";
  if (/must|important|remember|rule|always/.test(t)) return "serious";
  return "neutral";
}
const BASE_MOUTH = { neutral: "0", happy: "4", concerned: "5", surprised: "3", thinking: "6", serious: "0" };
function setFace(el, f) { if (el && el.dataset.face !== f) el.dataset.face = f; }
function keyLine(k, text) {
  const s = P.course.scenes[k], tw = new Set(text.toLowerCase().match(/[a-z]{4,}/g) || []);
  let best = "", score = 0;
  (s.points || []).forEach(p => { const n = (p.toLowerCase().match(/[a-z]{4,}/g) || []).filter(w => tw.has(w)).length; if (n > score) { score = n; best = p; } });
  if (best) return best;
  const first = text.split(/(?<=[.!?])\s/)[0]; return first.length > 90 ? first.slice(0, 88).replace(/\s\S*$/, "") + "…" : first;
}
function newImage(k, text, label, mood) {
  if (!P.vstate) P.vstate = VIG.state(P.course.hosts, (P.course.id.length * 7 + P.course.scenes.length) % 97);
  const r = VIG.choose(P.vstate, text, P.course.scenes[k].visual, label, P.course.color, mood);
  P.vigPrev = r.key;
  const svg = r.svg;
  $("vis").innerHTML = svg; const v = $("vis").querySelector("svg"); if (v) v.classList.add("in");
  const art = $("scene").querySelector(".art"); if (art) art.innerHTML = svg;
}
function setShot(shot) {
  const st = $("stage"); if (st.dataset.shot === shot) return;
  st.dataset.shot = shot; P.lastShot = shot;
  const h = hostSvg(); if (!h) return;
  h.dataset.lean = shot === "closeup" ? "in" : shot === "visual" ? "side" : "none";
  setPose(h, shot === "visual" ? "point" : shot === "closeup" ? (Math.random() < .5 ? "open" : "chest") : "present"); poseT = performance.now();
  h.style.setProperty("--lx", shot === "visual" ? "2.2px" : "0px"); h.style.setProperty("--ly", "0px");
}
function direct(k, c, sceneStart) {
  const s = P.course.scenes[k]; if (!s) return;
  if (s.talk) { setShot("talk"); talkLine(k, c); return; }
  const text = (P.chunks[k] || [])[c] || s.title, h = hostSvg();
  setFace(h, sceneStart ? "happy" : sentiment(text));
  let shot = "medium";
  if (s.ix || c === 0) shot = "medium";
  else if (/never|always|remember|most important|the only|good news|biggest|key |simple rule|golden rule/i.test(text) && P.lastShot !== "closeup") shot = "closeup";
  else shot = P.lastShot === "visual" ? (c % 3 === 2 ? "closeup" : "medium") : "visual";
  if (shot === "closeup") $("quote").innerHTML = `<span></span>`, $("quote").firstChild.textContent = keyLine(k, text);
  const before = $("stage").dataset.shot;
  // New image only at the start of a scene and when cutting to a full-screen visual, and never one already shown.
  if (sceneStart) newImage(k, s.title + " " + (s.points[0] || ""), s.title, sentiment(text));
  else if (shot === "visual" && before !== "visual") newImage(k, text, keyLine(k, text), sentiment(text));
  setShot(shot);
  if (before === shot && !sceneStart) gesture();
}
/* ---------- conversations ---------- */
const BACKDROPS = {
  office: `<rect width="1000" height="560" fill="#dfe6f7"/><rect x="620" y="60" width="300" height="200" rx="10" fill="#c7d6f2" stroke="#b5c3e3" stroke-width="10"/><path d="M770 60 V260 M620 160 H920" stroke="#b5c3e3" stroke-width="8"/><rect x="80" y="90" width="200" height="120" rx="8" fill="#fff" opacity=".7"/><rect x="100" y="112" width="120" height="12" rx="6" fill="#b5c3e3"/><rect x="100" y="138" width="160" height="10" rx="5" fill="#cfd8ee"/><rect y="420" width="1000" height="140" fill="#c9b49a"/><path d="M40 420 h60 l-10 -70 h-40 z" fill="#f4b860"/><path d="M70 350 C50 300 40 280 46 250 C66 270 72 300 70 350 C74 300 90 270 110 260 C112 296 96 320 70 350" fill="#2bb3a3"/>`,
  meeting: `<rect width="1000" height="560" fill="#e6e1f5"/><rect x="330" y="50" width="340" height="190" rx="12" fill="#2b2f4a"/><rect x="346" y="64" width="308" height="162" rx="6" fill="#ffffff"/><rect x="370" y="90" width="150" height="14" rx="7" fill="#8a6fd6"/><rect x="370" y="120" width="250" height="10" rx="5" fill="#d8d1f0"/><rect x="370" y="142" width="210" height="10" rx="5" fill="#d8d1f0"/><rect x="370" y="176" width="60" height="34" rx="6" fill="#f4b860"/><rect x="444" y="160" width="60" height="50" rx="6" fill="#2bb3a3"/><rect x="518" y="146" width="60" height="64" rx="6" fill="#8a6fd6"/><rect y="430" width="1000" height="130" fill="#b9a7d8"/>`,
  cafe: `<rect width="1000" height="560" fill="#f6e8da"/>${[0,1,2,3].map(i => `<path d="M${130 + i * 240} 0 V60" stroke="#8a6a52" stroke-width="3"/><path d="M${105 + i * 240} 60 h50 l-10 28 h-30 z" fill="#f4b860"/><circle cx="${130 + i * 240}" cy="96" r="12" fill="#fff3c4" opacity=".8"/>`).join("")}<rect x="60" y="180" width="300" height="160" rx="10" fill="#e9d3bd"/><rect x="80" y="200" width="120" height="80" rx="6" fill="#fff"/><text x="94" y="230" font-family="Inter,sans-serif" font-size="20" font-weight="700" fill="#8a6a52">MENU</text><rect y="420" width="1000" height="140" fill="#c49a74"/>`,
  reception: `<rect width="1000" height="560" fill="#e1eef0"/><rect x="560" y="80" width="360" height="90" rx="12" fill="#2bb3a3"/><text x="600" y="138" font-family="Inter,sans-serif" font-size="34" font-weight="800" fill="#fff">RECEPTION</text><rect x="80" y="70" width="90" height="330" rx="8" fill="#2b2f4a"/><rect x="96" y="90" width="58" height="300" rx="4" fill="#3d4466"/><rect x="180" y="210" width="18" height="30" rx="4" fill="#c9cfe3"/><circle cx="189" cy="220" r="4" fill="#2bb3a3"/><rect y="420" width="1000" height="140" fill="#b7cfd2"/>`,
  home: `<rect width="1000" height="560" fill="#f3e9f1"/><rect x="70" y="60" width="240" height="300" rx="8" fill="#d9c3d3"/>${[0,1,2].map(i => `<rect x="80" y="${80 + i * 96}" width="220" height="8" fill="#b996ad"/>${[0,1,2,3,4].map(j => `<rect x="${92 + j * 40}" y="${40 + i * 96 + (j % 2) * 8}" width="26" height="${44 - (j % 2) * 8}" rx="3" fill="${["#e94e77","#2bb3a3","#f4b860","#6a3fd1","#3d7dd8"][j]}"/>`).join("")}`).join("")}<path d="M820 120 h70 l-20 60 h-30 z" fill="#f4b860"/><path d="M855 180 V300" stroke="#2b2233" stroke-width="5"/><rect y="420" width="1000" height="140" fill="#cdb7c6"/>`,
  site: `<rect width="1000" height="560" fill="#e9eef5"/>${[0,1,2].map(i => `<rect x="${60 + i * 300}" y="60" width="240" height="340" fill="none" stroke="#9aa6bf" stroke-width="10"/>${[0,1,2].map(j => `<rect x="${72 + i * 300}" y="${80 + j * 110}" width="${60 + (j * 30) % 90}" height="80" fill="${["#c49a74","#e2c08d","#b98a5e"][j]}"/>`).join("")}`).join("")}<rect y="420" width="1000" height="140" fill="#b8c1cf"/><path d="M0 470 h1000" stroke="#f5d300" stroke-width="12" stroke-dasharray="40 30"/>`
};
function renderTalk(s) {
  const el = $("talk");
  if (!s.talk) { el.innerHTML = ""; P.talkChars = null; return; }
  const cast = s.talk.cast.filter(id => window.CAST[id]), n = cast.length;
  const slots = { 1: [[35, 30]], 2: [[14, 32], [54, 32]], 3: [[4, 29], [36, 29], [68, 29]], 4: [[0, 25], [25, 25], [50, 25], [75, 25]] }[Math.min(4, n)] || [[35, 30]];
  el.innerHTML = `<svg class="bd" viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${BACKDROPS[s.talk.place] || BACKDROPS.office}</svg>
    ${cast.map((id, j) => `<div class="tk-c${j >= n / 2 ? " flip" : ""}" style="left:${slots[j][0]}%;width:${slots[j][1]}%" data-who="${id}"><div class="tk-fig">${drawCharacter(id)}</div><div class="tk-nm"><b></b><span></span></div></div>`).join("")}
    <div class="tk-b hide"><b></b><span></span></div><div class="tk-set"></div>`;
  el.querySelectorAll(".tk-c").forEach((c, j) => { c.querySelector(".tk-nm b").textContent = window.CAST[cast[j]].name; c.querySelector(".tk-nm span").textContent = window.CAST[cast[j]].role; });
  el.querySelector(".tk-set").textContent = s.talk.setting || "";
  P.talkChars = cast;
}
function talkLine(k, c) {
  const s = P.course.scenes[k], line = s.talk.lines[c]; if (!line) return;
  const [who, text] = line, el = $("talk");
  const cs = [...el.querySelectorAll(".tk-c")], sp = cs.find(x => x.dataset.who === who) || cs[0];
  const spIdx = cs.indexOf(sp);
  cs.forEach((x, j) => {
    const svg = x.querySelector("svg"); if (!svg) return;
    if (x !== sp) { svg.classList.remove("talking"); svg.dataset.m = "0"; }
    x.classList.toggle("speaking", x === sp);
    if (x === sp) { setFace(svg, sentiment(text)); setPose(svg, ["present", "open", "chest", "point"][c % 4]); svg.style.setProperty("--lx", "0px"); }
    else { setFace(svg, "neutral"); setPose(svg, "rest"); const flip = x.classList.contains("flip"); const toward = (spIdx > j) !== flip ? "2px" : "-2px"; svg.style.setProperty("--lx", toward); }
  });
  P.talker = sp && sp.querySelector("svg");
  const b = el.querySelector(".tk-b"); b.classList.remove("hide");
  b.querySelector("b").textContent = (window.CAST[who] || {}).name || ""; b.querySelector("span").textContent = text;
  const left = parseFloat(sp.style.left) + parseFloat(sp.style.width) / 2;
  b.style.left = Math.max(2, Math.min(52, left - 20)) + "%"; b.dataset.tail = left > 50 ? "r" : "l";
  setCap(((window.CAST[who] || {}).name || "") + ": " + text);
}
let glanceT = 0;
function glance(h, on) {
  if (!h || !isDir() || $("stage").dataset.shot === "visual") return;
  const now = performance.now(); if (now < glanceT) return;
  glanceT = now + 2500 + Math.random() * 3500;
  const looks = [["0px", "0px"], ["0px", "0px"], ["1.6px", "-1px"], ["-1.4px", "-.6px"], ["1.8px", ".6px"]];
  const [x, y] = on ? looks[Math.floor(Math.random() * looks.length)] : ["0px", "0px"];
  h.style.setProperty("--lx", x); h.style.setProperty("--ly", y);
}

/* ---------- interactive scenes ---------- */
function openIx(k) {
  const s = P.course.scenes[k]; if (!s || !s.ix) return finish();
  P.playing = false; P.paused = false; P.inIx = k; syncPlayBtn();
  P.c = (P.chunks[k] || [""]).length - 1; revealAll();
  const seg = $("segs").children[k]; if (seg) seg.firstChild.style.width = "100%";
  if (s.talk) $("stage").dataset.shot = "medium";
  $("stage").classList.add("ix-mode");
  const p = $("ixp"); p.classList.remove("hide");
  p.innerHTML = `<div class="ix-head"><span class="ix-tag">Your turn</span><h3></h3></div><div class="ix-body"></div><div class="ix-foot"><button type="button" class="pri" id="ix-go" disabled>Continue ▶</button><button type="button" class="ghost" id="ix-skip">Skip activity</button></div>`;
  p.querySelector("h3").textContent = s.title;
  gesture();
  IX.render(s.ix, p.querySelector(".ix-body"), {
    react(ok, text) { hostMood(ok ? "happy" : "thinking"); speakText(text, null, null); },
    say(text, voice, el) { speakText(text, voice, el); },
    done() { const b = $("ix-go"); if (b) b.disabled = false; }
  });
}
function closeIx() {
  if (P.inIx == null && $("ixp").classList.contains("hide")) return;
  P.inIx = null; P.talker = null;
  $("stage").classList.remove("ix-mode"); $("ixp").classList.add("hide"); $("ixp").innerHTML = "";
}
$("ixp").addEventListener("click", e => {
  const b = e.target.closest("#ix-go, #ix-skip"); if (!b || P.inIx == null) return;
  const k = P.inIx; closeIx();
  if (k + 1 < P.course.scenes.length) play(k + 1); else finish();
});
/* ---------- sign in & account requests ---------- */
function initials(n) { return String(n || "?").trim().split(/\s+/).slice(0, 2).map(x => x[0] || "").join("").toUpperCase() || "?"; }
function renderSignin() {
  const bt = BUILT.map(c => ({ ...c, category: c.category || "Custom courses" }));
  $("si-tiles").innerHTML = tracksOf(bt).map(t => { const cs = bt.filter(c => c.category === t); return `<div><i style="background:${esc(cs[0].color)}"></i>${esc(t)} · ${cs.length} course${cs.length > 1 ? "s" : ""}</div>`; }).join("");
  const card = $("si-card");
  if (!S.ready) { card.innerHTML = `<h2>Sign in</h2><p class="muted"><span class="spin"></span>Checking your account…</p>`; return; }
  if (!S.user || !S.uid) {
    card.innerHTML = `<h2>Sign in</h2><p class="muted">We couldn't confirm your account in this view. Open the app from your Claude workspace while signed in, or continue in preview mode, where progress is kept in this browser only.</p><button class="pri" id="si-guest" style="margin-top:18px">Continue in preview mode</button>`;
    $("si-guest").onclick = () => { S.guest = true; S.signedIn = true; SS.set("aa.signed", "1"); route(); };
    return;
  }
  const n = S.me && S.me.name || "", e = S.me && S.me.email || "";
  card.innerHTML = `<h2>Sign in</h2><p class="muted">Use the account your organisation invited. There's no separate password to remember.</p>
    <div class="si-prof"><span class="av">${esc(initials(n || e))}</span><div><b></b><small></small></div></div>
    <button class="pri" id="si-go">Continue as ${esc(n.split(" ")[0] || "you")}</button>
    <p class="si-note">Signed in to a different account? Switch accounts in Claude, then reopen this page.</p>`;
  card.querySelector(".si-prof b").textContent = n || "Your account";
  card.querySelector(".si-prof small").textContent = e;
  $("si-go").onclick = () => { S.signedIn = true; SS.set("aa.signed", "1"); route(); };
}
function renderRequest() {
  const card = $("si-card"), r = S.request;
  if (r) {
    card.innerHTML = `<h2>Request received</h2><p class="muted">Thanks. Your administrator will link your account to your organisation and assign your trainings. This page updates as soon as that happens.</p>
      <div class="si-prof"><span class="av">${esc(initials(S.me && S.me.name))}</span><div><b></b><small></small></div></div>
      <button class="ghost" id="rq-edit" style="width:100%">Edit my request</button>`;
    card.querySelector(".si-prof b").textContent = r.company || "";
    card.querySelector(".si-prof small").textContent = "Requested " + fmtDate(r.day);
    $("rq-edit").onclick = () => { S.request = null; renderRequest(); $("rq-co").value = r.company || ""; $("rq-ti").value = r.title || ""; $("rq-no").value = r.note || ""; };
    return;
  }
  card.innerHTML = `<h2>Create your account</h2><p class="muted">Tell us where you work, and your administrator will link you to your organisation's trainings.</p>
    <div class="si-prof"><span class="av">${esc(initials(S.me && S.me.name))}</span><div><b></b><small></small></div></div>
    <form id="rq-f"><div class="f1"><label for="rq-co">Company</label><input id="rq-co" required maxlength="120" autocomplete="organization"></div>
    <div class="f1"><label for="rq-ti">Job title (optional)</label><input id="rq-ti" maxlength="120" autocomplete="organization-title"></div>
    <div class="f1"><label for="rq-no">Message for the administrator (optional)</label><textarea id="rq-no" rows="2" maxlength="400"></textarea></div>
    <button class="pri" type="submit">Request access</button><p class="si-note" id="rq-msg"></p></form>`;
  card.querySelector(".si-prof b").textContent = S.me && S.me.name || "";
  card.querySelector(".si-prof small").textContent = S.me && S.me.email || "";
  $("rq-f").onsubmit = async ev => {
    ev.preventDefault();
    const doc = { uid: S.uid, company: $("rq-co").value.trim(), title: $("rq-ti").value.trim(), note: $("rq-no").value.trim(), day: today(), at: Date.now() };
    if (!doc.company) return;
    $("rq-msg").textContent = "Sending…";
    try { await db.doc("requests/" + S.uid).set(doc); S.request = doc; renderRequest(); }
    catch (err) { $("rq-msg").textContent = "Couldn't send the request. Your access to this app may be view-only; ask the person who shared it to give you Contributor access."; }
  };
}
function syncHeader() {
  $("nav-studio").classList.toggle("hide", !S.admin);
  $("nav-admin").classList.toggle("hide", !S.admin);
  if ($("nav-learn")) $("nav-learn").classList.toggle("hide", !S.member);
  $("nav-home").textContent = "Course library";
  $("who-n").textContent = S.guest ? "Preview mode" : (S.me && S.me.name || "");
}
function route() {
  syncHeader();
  if (!S.signedIn || !S.ready) { renderSignin(); show("signin"); return; }
  if (S.admin || S.guest) { if (["signin"].includes(V)) { renderHome(); show("home"); } else if (V === "home") renderHome(); else if (V === "learn") renderLearn(); else if (V === "admin") renderAdmin(); return; }
  if (!S.memberLoaded) { $("si-card").innerHTML = `<h2>Signing in…</h2><p class="muted"><span class="spin"></span>Loading your trainings.</p>`; show("signin"); return; }
  if (!S.member) { renderRequest(); show("signin"); $("hdr").classList.add("hide"); return; }
  if (["signin", "studio", "admin"].includes(V)) { renderLearn(); show("learn"); }
  else if (V === "learn") renderLearn();
  else if (V === "home") renderHome();
}
$("signout").onclick = () => { S.signedIn = false; S.guest = false; SS.set("aa.signed", null); stopNarration(); renderSignin(); show("signin"); };

/* ---------- learner: my trainings ---------- */
function myAssignments() {
  const m = S.member; if (!m) return [];
  return (m.courses || []).map(a => ({ ...a, course: getCourse(a.id) })).filter(a => a.course);
}
function renderLearn() {
  const m = S.member; if (!m) return;
  const as = myAssignments();
  const first = (S.me && S.me.name || "").split(" ")[0];
  $("l-hi").textContent = first ? `Welcome back, ${first}` : "My trainings";
  $("l-org").textContent = m.orgName || "";
  const st = as.map(a => statusOf(S.myProg[a.id], a.due));
  const done = st.filter(s => s.key === "done").length, late = st.filter(s => s.key === "late").length;
  $("l-stats").innerHTML = [[as.length, "Assigned", ""], [as.length - done, "Pending", ""], [late, "Overdue", late ? "warn" : ""], [done, "Completed", done ? "good" : ""]]
    .map(([n, l, c]) => `<div class="stat ${c}"><b>${n}</b><span>${l}</span></div>`).join("");
  if (!as.length) { $("l-list").innerHTML = `<div class="empty"><b>No trainings assigned yet.</b><br>Your administrator hasn't assigned any courses to your organisation. They'll appear here automatically.</div>`; return; }
  const row = (a, s) => {
    const c = normalize(a.course), pr = S.myProg[a.id] || {};
    const pct = s.key === "done" ? 100 : Math.round(((pr.watched ? c.scenes.length : (pr.scene || 0)) / c.scenes.length) * 90);
    const act = s.key === "done" ? "Review" : pr.watched ? "Take quiz" : (pr.scene > 0 ? "Resume" : "Start");
    const meta = [a.due ? (s.key === "late" ? `Was due ${fmtDate(a.due)}` : `Due ${fmtDate(a.due)}`) : "No due date", `~${estMin(c)} min`, s.key === "done" ? `Score ${pr.best}% · completed ${fmtDate(pr.doneOn)}` : (pr.best != null ? `Best quiz score ${pr.best}%` : "")].filter(Boolean);
    return `<div class="trow"><div class="tile" style="background:linear-gradient(135deg, ${esc(c.color)} 0%, color-mix(in srgb, ${esc(c.color)} 72%, #0b6fd1) 100%)">${VIS(c.scenes[0]?.visual || "shield", "rgba(255,255,255,0.22)")}</div><div><h3>${esc(c.title)}</h3>
      <div class="tm"><span class="pill ${s.cls}">${s.label}</span>${meta.map(x => `<span>${esc(x)}</span>`).join("")}</div>
      <div class="pbar"><i style="width:${pct}%;background:#0064e0"></i></div></div>
      <button class="${s.key === "done" ? "ghost" : "pri"}" data-go="${esc(a.id)}" data-act="${act}">${act}</button></div>`;
  };
  const pend = as.map((a, i) => [a, st[i]]).filter(x => x[1].key !== "done").sort((x, y) => (x[0].due || "9999") < (y[0].due || "9999") ? -1 : 1);
  const comp = as.map((a, i) => [a, st[i]]).filter(x => x[1].key === "done");
  $("l-list").innerHTML = (pend.length ? `<div class="lsec">To do</div>` + pend.map(x => row(...x)).join("") : `<div class="empty"><b>All done. 🎉</b><br>You've completed every assigned training.</div>`)
    + (comp.length ? `<div class="lsec">Completed</div>` + comp.map(x => row(...x)).join("") : "");
}
$("l-list").onclick = e => {
  const b = e.target.closest("[data-go]"); if (!b) return;
  const c = getCourse(b.dataset.go); if (!c) return;
  openPlayer(c);
  if (b.dataset.act === "Take quiz") { $("endcard").classList.remove("hide"); $("bigplay-t").textContent = "Replay lesson"; }
};

/* ---------- admin center ---------- */
const A = { tab: "overview", org: null, q: "", hits: [] };
function openAdmin() { renderAdmin(); show("admin"); }
const orgList = () => Object.values(S.orgs).sort((a, b) => a.name.localeCompare(b.name));
const orgMembers = oid => Object.values(S.members).filter(m => m.org === oid);
function orgStats(oid) {
  let total = 0, done = 0, late = 0;
  orgMembers(oid).forEach(m => (m.courses || []).forEach(a => { total++; const s = statusOf((S.progAll[m.uid] || {})[a.id], a.due); if (s.key === "done") done++; if (s.key === "late") late++; }));
  return { total, done, late, pct: total ? Math.round(done / total * 100) : 0 };
}
async function renderAdmin() {
  document.querySelectorAll(".tabs [data-tab]").forEach(b => b.setAttribute("aria-selected", b.dataset.tab === A.tab));
  const rc = Object.keys(S.requests).length; $("a-rc").textContent = rc; $("a-rc").classList.toggle("hide", !rc);
  await names([...Object.keys(S.members), ...Object.keys(S.requests)]);
  const body = $("a-body");
  if (!db) { body.innerHTML = `<div class="note">Shared storage isn't available in this view, so organisations and users can't be managed here.</div>`; return; }
  if (A.tab === "overview") {
    const orgs = orgList(); let T = 0, D = 0, L = 0;
    orgs.forEach(o => { const s = orgStats(o.id); T += s.total; D += s.done; L += s.late; });
    body.innerHTML = `<div class="big">${[[orgs.length, "Organizations"], [Object.keys(S.members).length, "Learners"], [T ? Math.round(D / T * 100) + "%" : "–", "Trainings completed"], [L, "Overdue"]].map(([n, l], i) => `<div class="stat ${i === 3 && L ? "warn" : ""}"><b>${n}</b><span>${l}</span></div>`).join("")}</div>
      ${orgs.length ? `<table class="rtab"><thead><tr><th>Organization</th><th>Learners</th><th>Courses</th><th style="width:40%">Completion</th><th>Overdue</th></tr></thead><tbody>${orgs.map(o => { const s = orgStats(o.id); return `<tr><td><button class="ghost" data-open="${esc(o.id)}">${esc(o.name)}</button></td><td>${orgMembers(o.id).length}</td><td>${(o.courses || []).length}</td><td><div class="cbar"><div class="pbar"><i style="width:${s.pct}%;background:var(--ac)"></i></div>${s.pct}%</div></td><td>${s.late}</td></tr>`; }).join("")}</tbody></table>`
        : `<div class="empty"><b>No organizations yet.</b><br>Create your first client organization to start assigning trainings.<br><br><button class="pri" data-tabgo="orgs">Create an organization</button></div>`}`;
    return;
  }
  if (A.tab === "requests") {
    const rs = Object.values(S.requests).sort((a, b) => a.at - b.at), orgs = orgList();
    body.innerHTML = `<div class="note">People who opened the app and asked for an account. Approve them into an organization to give them its assigned trainings.</div>` +
      (rs.length ? `<table class="rtab stack"><thead><tr><th>Person</th><th>Company they gave</th><th>Requested</th><th>Organization</th><th></th></tr></thead><tbody>${rs.map(r => `<tr><td><b>${esc(nm(r.uid))}</b><small>${esc(em(r.uid))}</small></td><td>${esc(r.company)}${r.title ? `<small>${esc(r.title)}</small>` : ""}${r.note ? `<small>“${esc(r.note)}”</small>` : ""}</td><td>${esc(fmtDate(r.day))}</td>
        <td><select data-rorg="${esc(r.uid)}" aria-label="Organization">${orgs.length ? orgs.map(o => `<option value="${esc(o.id)}"${o.name.toLowerCase() === String(r.company).toLowerCase() ? " selected" : ""}>${esc(o.name)}</option>`).join("") : `<option value="">Create an organization first</option>`}</select></td>
        <td style="white-space:nowrap"><button class="pri" data-approve="${esc(r.uid)}"${orgs.length ? "" : " disabled"}>Approve</button> <button class="ghost" data-decline="${esc(r.uid)}">Decline</button></td></tr>`).join("")}</tbody></table>`
        : `<div class="empty">No pending requests.</div>`);
    return;
  }
  // organizations
  const orgs = orgList();
  if (A.org && !S.orgs[A.org]) A.org = null;
  if (!A.org && orgs.length) A.org = orgs[0].id;
  const o = A.org && S.orgs[A.org];
  body.innerHTML = `<div class="olay"><aside><div class="olist">${orgs.map(x => { const s = orgStats(x.id); return `<button data-org="${esc(x.id)}" aria-current="${x.id === A.org}">${esc(x.name)}<small>${orgMembers(x.id).length} learners · ${s.pct}% complete</small></button>`; }).join("")}</div>
    <form id="o-new" style="margin-top:14px;display:grid;gap:8px"><label for="o-nm">New organization</label><input id="o-nm" placeholder="Company name" maxlength="120"><button class="pri" type="submit">+ Add organization</button></form></aside>
    <section id="o-detail"></section></div>`;
  $("o-new").onsubmit = async ev => { ev.preventDefault(); const n = $("o-nm").value.trim(); if (!n) return; const id = "o" + rid(); const doc = { id, name: n, courses: [], created: Date.now() }; S.orgs[id] = doc; A.org = id; await db.doc("orgs/" + id).set(doc); renderAdmin(); };
  if (!o) { $("o-detail").innerHTML = `<div class="empty">Add your first client organization on the left.</div>`; return; }
  const asg = {}; (o.courses || []).forEach(a => asg[a.id] = a);
  const ms = orgMembers(o.id), cs = allCourses();
  $("o-detail").innerHTML = `
    <div class="panel"><div class="f2" style="align-items:end"><div><label for="o-name">Organization name</label><input id="o-name" value="${esc(o.name)}" maxlength="120"></div><div style="display:flex;gap:8px;justify-content:flex-end"><button class="ghost" id="o-del">Delete organization</button></div></div>
      <h3>Assigned trainings</h3><p class="hint">Everyone in ${esc(o.name)} sees these on their dashboard. Due dates are optional.</p>
      <div class="asg-tools"><label for="o-due" style="margin:0">Due date for newly ticked courses</label><input type="date" id="o-due" value="${esc(A.due || "")}"><span class="muted" style="font-size:14px">${(o.courses || []).length} of ${cs.length} assigned</span></div>
      ${tracksOf(cs.map(c => ({ ...c, category: c.category || "Custom courses" }))).map(t => { const g = cs.filter(c => (c.category || "Custom courses") === t); return `<div class="asg-group"><div class="asg-h"><b>${esc(t)}</b><button type="button" class="ghost" data-selall="${esc(t)}">${g.every(c => asg[c.id]) ? "Clear all" : "Select all"}</button></div><div class="asg">${g.map(c => `<label><input type="checkbox" data-ac="${esc(c.id)}"${asg[c.id] ? " checked" : ""}><span class="nm">${esc(c.title)} <span class="muted" style="font-weight:400">· ~${estMin(normalize(c))} min</span></span><input type="date" data-ad="${esc(c.id)}" value="${esc(asg[c.id] && asg[c.id].due || "")}" aria-label="Due date for ${esc(c.title)}"></label>`).join("")}</div></div>`; }).join("")}
      <div style="display:flex;gap:8px;align-items:center;margin-top:14px;flex-wrap:wrap"><button class="pri" id="o-save">Save organization</button><span class="muted" id="o-msg" style="font-size:14px"></span></div></div>
    <div class="panel"><h3>Users</h3><p class="hint">Find people who have access to this app by name or email. If someone isn't found, share the app with them first (Contributor access), or ask them to open it and request an account.</p>
      <div class="srch"><input id="o-q" placeholder="Search by name or email" value="${esc(A.q)}" aria-label="Search people" autocomplete="off"><div class="hits ${A.hits.length ? "" : "hide"}" id="o-hits"></div></div>
      ${ms.length ? `<div class="scroll" style="margin-top:16px"><table class="rtab"><thead><tr><th>Learner</th>${(o.courses || []).map(a => `<th>${esc((getCourse(a.id) || {}).title || a.id)}</th>`).join("")}<th></th></tr></thead><tbody>${ms.map(m => `<tr><td><b>${esc(nm(m.uid))}</b><small>${esc(em(m.uid))}</small></td>${(o.courses || []).map(a => { const pr = (S.progAll[m.uid] || {})[a.id]; const s = statusOf(pr, a.due); return `<td><span class="pill ${s.cls}">${s.label}</span>${s.key === "done" ? `<small>${pr.best}% · ${esc(fmtDate(pr.doneOn))}</small>` : (pr && pr.best != null ? `<small>Quiz best ${pr.best}%</small>` : pr && pr.scene ? `<small>Scene ${pr.scene + 1}</small>` : "")}</td>`; }).join("")}<td><button class="ghost" data-rm="${esc(m.uid)}">Remove</button></td></tr>`).join("")}</tbody></table></div>` : `<div class="empty" style="margin-top:16px">No users in ${esc(o.name)} yet.</div>`}
    </div>`;
  renderHits();
}
function renderHits() {
  const h = $("o-hits"); if (!h) return;
  h.classList.toggle("hide", !A.hits.length);
  h.innerHTML = A.hits.map(x => { const m = S.members[x.id]; const other = m && m.org !== A.org ? ` (in ${esc((S.orgs[m.org] || {}).name || "another org")})` : ""; return `<button data-add="${esc(x.id)}" ${m && m.org === A.org ? "disabled" : ""}><span class="av" style="width:32px;height:32px;font-size:13px">${esc(initials(x.name || x.email))}</span><span><b></b> <small></small></span><span class="muted" style="margin-left:auto;font-size:13px">${m && m.org === A.org ? "Already added" : "Add" + other}</span></button>`; }).join("");
  [...h.children].forEach((b, i) => { b.querySelector("b").textContent = A.hits[i].name || "Unnamed"; b.querySelector("small").textContent = A.hits[i].email || ""; });
}
function memberDoc(uid, org) { return { uid, org: org.id, orgName: org.name, courses: (org.courses || []).map(a => ({ id: a.id, due: a.due || "" })), role: "learner", added: (S.members[uid] && S.members[uid].added) || Date.now() }; }
let searchT = 0;
$("a-body").addEventListener("change", e => {
  const t = e.target;
  if (t.id === "o-due") { A.due = t.value; return; }
  if (t.dataset.ac) { const dd = $("a-body").querySelector(`[data-ad="${CSS.escape(t.dataset.ac)}"]`); if (t.checked && dd && !dd.value && A.due) dd.value = A.due; const m = $("o-msg"); if (m) m.textContent = "Unsaved changes"; }
  if (t.dataset.ad) { const m = $("o-msg"); if (m) m.textContent = "Unsaved changes"; }
});
$("a-body").addEventListener("input", e => {
  if (e.target.id !== "o-q") return;
  A.q = e.target.value; clearTimeout(searchT);
  searchT = setTimeout(async () => {
    if (!S.user || !A.q.trim()) { A.hits = []; return renderHits(); }
    try { const r = await S.user.search(A.q.trim()); A.hits = (Array.isArray(r) ? r : (r && r.hits) || []).slice(0, 8).map(x => ({ id: x.id, name: x.name || "", email: x.email || "" })).filter(x => x.id && x.id !== S.uid); A.hits.forEach(x => S.names[x.id] = { name: x.name, email: x.email }); } catch { A.hits = []; }
    renderHits();
  }, 250);
});
$("a-body").addEventListener("focusin", async e => { if (e.target.id === "o-q" && !A.q && S.user) { try { const r = await S.user.search(""); A.hits = (Array.isArray(r) ? r : (r && r.hits) || []).slice(0, 8).map(x => ({ id: x.id, name: x.name || "", email: x.email || "" })).filter(x => x.id && x.id !== S.uid); renderHits(); } catch {} } });
$("a-body").addEventListener("click", async e => {
  const t = e.target.closest("button"); if (!t) return;
  const d = t.dataset;
  if (d.tabgo) { A.tab = d.tabgo; return renderAdmin(); }
  if (d.selall != null) {
    const boxes = [...t.closest(".asg-group").querySelectorAll("[data-ac]")], on = !boxes.every(b => b.checked);
    boxes.forEach(b => { b.checked = on; const dd = $("a-body").querySelector(`[data-ad="${CSS.escape(b.dataset.ac)}"]`); if (on && dd && !dd.value && A.due) dd.value = A.due; });
    t.textContent = on ? "Clear all" : "Select all"; $("o-msg").textContent = "Unsaved changes"; return;
  }
  if (d.open) { A.tab = "orgs"; A.org = d.open; return renderAdmin(); }
  if (d.org) { A.org = d.org; A.hits = []; A.q = ""; return renderAdmin(); }
  if (d.add) {
    const o = S.orgs[A.org]; if (!o) return;
    const doc = memberDoc(d.add, o); S.members[d.add] = doc; A.hits = []; A.q = "";
    try { await db.doc("members/" + d.add).set(doc); if (S.requests[d.add]) { delete S.requests[d.add]; await db.doc("requests/" + d.add).delete(); } } catch {}
    return renderAdmin();
  }
  if (d.rm) {
    if (!t.dataset.armed) { t.dataset.armed = 1; t.textContent = "Confirm remove"; return; }
    delete S.members[d.rm]; try { await db.doc("members/" + d.rm).delete(); } catch {} return renderAdmin();
  }
  if (d.approve) {
    const sel = $("a-body").querySelector(`[data-rorg="${CSS.escape(d.approve)}"]`), o = S.orgs[sel && sel.value]; if (!o) return;
    const doc = memberDoc(d.approve, o); S.members[d.approve] = doc; delete S.requests[d.approve];
    try { await db.doc("members/" + d.approve).set(doc); await db.doc("requests/" + d.approve).delete(); } catch {}
    return renderAdmin();
  }
  if (d.decline) {
    if (!t.dataset.armed) { t.dataset.armed = 1; t.textContent = "Confirm decline"; return; }
    delete S.requests[d.decline]; try { await db.doc("requests/" + d.decline).delete(); } catch {} return renderAdmin();
  }
  if (t.id === "o-save") {
    const o = S.orgs[A.org]; if (!o) return;
    const name = $("o-name").value.trim() || o.name;
    const courses = [...$("a-body").querySelectorAll("[data-ac]")].filter(x => x.checked).map(x => ({ id: x.dataset.ac, due: $("a-body").querySelector(`[data-ad="${CSS.escape(x.dataset.ac)}"]`).value || "" }));
    const doc = { ...o, name, courses, updated: Date.now() }; S.orgs[o.id] = doc;
    $("o-msg").textContent = "Saving…";
    try {
      await db.doc("orgs/" + o.id).set(doc);
      for (const m of orgMembers(o.id)) { const md = memberDoc(m.uid, doc); S.members[m.uid] = md; await db.doc("members/" + m.uid).set(md); }
      renderAdmin(); setTimeout(() => { const el = $("o-msg"); if (el) el.textContent = "Saved ✓ Learners see the changes now."; }, 0);
    } catch (err) { $("o-msg").textContent = "Couldn't save: " + (err && (err.message || err.code) || "error"); }
    return;
  }
  if (t.id === "o-del") {
    const o = S.orgs[A.org]; if (!o) return;
    if (orgMembers(o.id).length) { $("o-msg").textContent = "Remove this organization's users first."; return; }
    if (!t.dataset.armed) { t.dataset.armed = 1; t.textContent = "Click again to delete"; return; }
    delete S.orgs[o.id]; A.org = null; try { await db.doc("orgs/" + o.id).delete(); } catch {} return renderAdmin();
  }
});
document.querySelector(".tabs").onclick = e => { const b = e.target.closest("[data-tab]"); if (b) { A.tab = b.dataset.tab; renderAdmin(); } };
$("a-copy").onclick = async e => {
  const rows = [["Organization", "Learner", "Email", "Course", "Status", "Due", "Best score", "Completed on"]];
  orgList().forEach(o => orgMembers(o.id).forEach(m => (o.courses || []).forEach(a => { const pr = (S.progAll[m.uid] || {})[a.id] || {}; rows.push([o.name, nm(m.uid), em(m.uid), (getCourse(a.id) || {}).title || a.id, statusOf(pr, a.due).label, a.due || "", pr.best != null ? pr.best + "%" : "", pr.doneOn || ""]); })));
  const t = rows.map(r => r.map(x => String(x).replace(/\t|\n/g, " ")).join("\t")).join("\n");
  try { await navigator.clipboard.writeText(t); e.target.textContent = `Copied ${rows.length - 1} rows ✓`; } catch { e.target.textContent = "Copy not allowed here"; }
  setTimeout(() => e.target.textContent = "Copy report", 2500);
};
/* ---------- quiz ---------- */
const Q = { i: 0, answers: [], order: [], voice: false };
function startQuiz() {
  Q.i = 0; Q.answers = [];
  Q.order = P.course.quiz.map(q => q.options.map((_, k) => k).sort(() => Math.random() - .5));
  show("quiz"); renderQ();
}
function renderQ() {
  const qs = P.course.quiz, q = qs[Q.i];
  $("q-count").textContent = `${Q.i + 1} / ${qs.length}`;
  $("q-bar").style.width = (Q.i / qs.length * 100) + "%";
  $("q-q").textContent = q.q;
  $("q-opts").innerHTML = Q.order[Q.i].map((k, n) => `<button data-k="${k}"><b>${"ABCDEF"[n]}</b><span>${esc(q.options[k])}</span></button>`).join("");
  $("q-why").classList.add("hide"); $("q-next").classList.add("hide");
  if (Q.voice) speakText(q.q + " " + Q.order[Q.i].map((k, n) => "ABCDEF"[n] + ". " + q.options[k] + ".").join(" "));
}
$("q-opts").onclick = e => {
  const b = e.target.closest("[data-k]"); if (!b || b.disabled) return;
  const q = P.course.quiz[Q.i], k = +b.dataset.k, ok = k === q.answer;
  Q.answers[Q.i] = k;
  [...$("q-opts").children].forEach(x => { x.disabled = true; const kk = +x.dataset.k; if (kk === q.answer) x.classList.add("right"); else if (kk === k) x.classList.add("wrong"); });
  const w = $("q-why"); w.classList.remove("hide");
  w.innerHTML = `<b>${ok ? "Correct." : "Not quite."}</b> <span></span>`; w.lastChild.textContent = q.why;
  $("q-next").classList.remove("hide"); $("q-next").textContent = Q.i + 1 < P.course.quiz.length ? "Next →" : "See results →";
  if (Q.voice) speakText((ok ? "Correct. " : "Not quite. ") + q.why);
  $("q-next").focus();
};
$("q-next").onclick = () => { if (Q.i + 1 < P.course.quiz.length) { Q.i++; renderQ(); } else results(); };
$("q-read").onclick = () => { Q.voice = true; const q = P.course.quiz[Q.i]; speakText(q.q + " " + Q.order[Q.i].map((k, n) => "ABCDEF"[n] + ". " + q.options[k] + ".").join(" ")); };
$("q-back").onclick = () => { show("player"); };

/* ---------- results & certificate ---------- */
function results() {
  const c = P.course, qs = c.quiz;
  const right = qs.filter((q, i) => Q.answers[i] === q.answer).length;
  const pct = Math.round(right / qs.length * 100), pass = pct >= c.passMark;
  if (!P.preview) {
    const pr = S.myProg[c.id] || {};
    recordProgress(c.id, { best: Math.max(pr.best || 0, pct), passed: !!(pr.passed || pass), attempts: (pr.attempts || 0) + 1, doneOn: pr.doneOn || (pass ? today() : ""), watched: true });
  }
  $("r-ring").style.background = `conic-gradient(${pass ? "#1a7f4b" : "#c0392b"} ${pct}%, #eef0f3 0)`;
  $("r-ring").innerHTML = `<span style="background:var(--bg);width:104px;height:104px;border-radius:50%;display:grid;place-items:center">${pct}%</span>`;
  $("r-h").textContent = pass ? "You passed. Well done!" : "Almost there";
  $("r-sub").textContent = `${right} of ${qs.length} correct · pass mark ${c.passMark}%` + (pass ? "" : ". Review the answers below and try again.");
  $("r-cert-wrap").classList.toggle("hide", !pass);
  $("r-name").value = LS.get("aa.name", "") || (S.me && S.me.name) || "";
  certFill();
  $("r-ct").textContent = c.title;
  $("r-date").textContent = "Completed " + new Date().toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }) + ` · Score ${pct}%`;
  $("r-review").innerHTML = `<h3>Answer review</h3>` + qs.map((q, i) => { const ok = Q.answers[i] === q.answer; return `<div><b>${ok ? "✓" : "✗"} ${esc(q.q)}</b><span class="muted">Answer: ${esc(q.options[q.answer])}. ${esc(q.why)}</span></div>`; }).join("");
  show("result");
  if (Q.voice || pass) speakText(pass ? `Congratulations! You scored ${pct} percent and passed ${c.title}.` : `You scored ${pct} percent. The pass mark is ${c.passMark} percent. Have a look at the review and try again.`);
}
function certFill() { const n = $("r-name").value.trim(); $("r-nm").textContent = n || "Your name"; }
$("r-name").oninput = () => { certFill(); LS.set("aa.name", $("r-name").value.trim()); };
$("r-copy").onclick = async e => {
  const t = `Scero Certificate of Completion\n${$("r-nm").textContent} has successfully completed ${P.course.title}.\n${$("r-date").textContent}`;
  try { await navigator.clipboard.writeText(t); e.target.textContent = "Copied ✓"; } catch { e.target.textContent = "Copy not allowed here"; }
  setTimeout(() => e.target.textContent = "Copy certificate text", 2000);
};
if ($("r-print")) $("r-print").onclick = () => {
  const learner = $("r-nm").textContent || "Learner";
  const course = P.course ? P.course.title : "Compliance Course";
  const dateLine = $("r-date").textContent || "";
  const orgName = (S.member && S.member.orgName) || "Scero Organization";
  const code = "SCERO-CERT-" + new Date().getFullYear() + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
  const w = window.open("", "_blank", "width=920,height=680");
  if (!w) return window.print();
  w.document.write(`<!DOCTYPE html><html><head><title>Certificate - ${esc(course)}</title><style>body{margin:0;padding:40px;font-family:Inter,-apple-system,sans-serif;background:#f5f5f7;display:grid;place-items:center;min-height:100vh} .box{background:#fff;border:2px solid #0064e0;border-radius:20px;padding:56px 64px;max-width:780px;width:100%;text-align:center;box-shadow:0 20px 50px -24px rgba(15,23,42,.2);position:relative} .box:before{content:"";position:absolute;inset:12px;border:1px solid #cce0fa;border-radius:14px;pointer-events:none} .eyebrow{font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#0064e0} h1{font-size:38px;margin:20px 0 10px;color:#1d1d1f;letter-spacing:-.02em} .sub{color:#6e6e73;font-size:15px} .course{font-size:22px;font-weight:700;color:#0064e0;margin:14px 0} .meta{margin-top:24px;padding-top:18px;border-top:1px solid #e5e5ea;display:flex;justify-content:space-between;font-size:12px;color:#6e6e73} @media print{body{background:#fff;padding:0}.box{box-shadow:none}}</style></head><body><div class="box"><div class="eyebrow">Scero Compliance OS · Certificate of Completion</div><p class="sub" style="margin-top:18px">This certifies that</p><h1>${esc(learner)}</h1><p class="sub">of <b>${esc(orgName)}</b> has successfully completed</p><div class="course">${esc(course)}</div><p class="sub">${esc(dateLine)}</p><div class="meta"><span>Verification ID: <b>${code}</b></span><span>Aligned: SOC 2 CC2.2 · ISO 27001 A.6.3 · HR-06</span></div></div><script>setTimeout(()=>window.print(),300)<\/script></body></html>`);
  w.document.close();
};
$("r-retry").onclick = () => startQuiz();
$("r-lesson").onclick = () => { show("player"); showScene(0); };
$("r-home").onclick = () => { if (P.preview) openStudio(E && E.id); else goHome(); };
$("r-home").textContent = "Back to my trainings";

/* ---------- studio ---------- */
function openStudio(id) {
  if (!S.admin && !S.guest) return;
  const cs = allCourses();
  const c = (id && getCourse(id)) || (E && getCourse(E.id)) || cs[0];
  if (!E || !id || E.id !== c.id || !dirty) { E = normalize(clone(c)); E.builtin = !!BUILT.find(b => b.id === E.id); dirty = false; }
  $("s-gen").classList.add("hide"); $("s-editor").classList.remove("hide");
  renderStudio(); storeNote(); show("studio");
}
function renderList() {
  $("s-list").innerHTML = allCourses().map(c => `<button data-id="${esc(c.id)}" aria-current="${E && c.id === E.id}"><i style="background:${esc(c.color)}"></i>${esc(c.title)}</button>`).join("");
}
function renderStudio() {
  renderList();
  setAccent(E.color);
  $("e-title").value = E.title; $("e-sub").value = E.subtitle; $("e-pass").value = E.passMark;
  renderHostsEd();
  $("e-cat").value = E.category || ""; $("e-cats").innerHTML = tracksOf(allCourses().map(c => ({ ...c, category: c.category || "Custom courses" }))).map(t => `<option value="${esc(t)}">`).join("");
  $("e-rate").value = E.rate; $("e-rate-t").textContent = (+E.rate).toFixed(2).replace(/0$/, "") + "×";
  $("e-sw").innerHTML = COLORS.map(c => `<button style="background:${c}" data-c="${c}" aria-label="Colour ${c}" aria-pressed="${c === E.color}"></button>`).join("");
  $("e-voice").innerHTML = voiceOptions(E.voice); $("e-voice").value = E.voice;
  renderScenesEd(); renderQuizEd();
  const isB = !!BUILT.find(b => b.id === E.id);
  $("e-reset").classList.toggle("hide", !isB || !saved[E.id]);
  $("e-del").classList.toggle("hide", isB);
  msg(dirty ? "Unsaved changes" : "");
}
function renderScenesEd() {
  $("e-scenes").innerHTML = E.scenes.map((s, i) => `<div class="item">
    <div class="ih"><b>Scene ${i + 1}${s.talk ? " · Conversation" : ""}${s.ix ? ` · Interactive (${esc(s.ix.type)})` : ""}</b><button class="ghost" data-sact="up" data-i="${i}" aria-label="Move up">↑</button><button class="ghost" data-sact="down" data-i="${i}" aria-label="Move down">↓</button><button class="ghost" data-sact="del" data-i="${i}">Remove</button></div>
    <div class="f2"><div><label for="sm${i}">Module</label><input id="sm${i}" data-s="${i}" data-f="module" value="${esc(s.module)}" placeholder="e.g. Module 1 · Basics"></div><div><label for="st${i}">Title</label><input id="st${i}" data-s="${i}" data-f="title" value="${esc(s.title)}"></div>
    <div><label for="sv${i}">Illustration</label><select id="sv${i}" data-s="${i}" data-f="visual">${VISUALS.map(v => `<option${v === s.visual ? " selected" : ""}>${v}</option>`).join("")}</select></div></div>
    <div class="f1"><label for="sn${i}">Narration (${words(s.narration)} words, about ${Math.round(words(s.narration) / 2.5)}s)</label><textarea id="sn${i}" rows="4" data-s="${i}" data-f="narration">${esc(s.narration)}</textarea></div>
    <div><label for="sp${i}">On-screen key points (one per line)</label><textarea id="sp${i}" rows="3" data-s="${i}" data-f="points">${esc(s.points.join("\n"))}</textarea></div></div>`).join("");
}
function renderQuizEd() {
  $("e-quiz").innerHTML = E.quiz.map((q, i) => `<div class="item">
    <div class="ih"><b>Question ${i + 1}</b><button class="ghost" data-qact="addopt" data-i="${i}">+ Option</button><button class="ghost" data-qact="del" data-i="${i}">Remove</button></div>
    <div class="f1"><label for="qq${i}">Question</label><textarea id="qq${i}" rows="2" data-q="${i}" data-f="q">${esc(q.q)}</textarea></div>
    <label>Options (tick the correct one)</label>
    ${q.options.map((o, k) => `<div class="oprow"><input type="radio" name="qa${i}" id="qa${i}_${k}" data-q="${i}" data-f="answer" value="${k}"${k === q.answer ? " checked" : ""} aria-label="Mark option ${k + 1} correct"><input id="qo${i}_${k}" data-q="${i}" data-o="${k}" value="${esc(o)}" aria-label="Option ${k + 1}">${q.options.length > 2 ? `<button class="ghost" data-qact="delopt" data-i="${i}" data-k="${k}" aria-label="Remove option" style="min-height:40px;padding:0 10px">✕</button>` : ""}</div>`).join("")}
    <div class="f1" style="margin-top:8px"><label for="qw${i}">Explanation</label><textarea id="qw${i}" rows="2" data-q="${i}" data-f="why">${esc(q.why)}</textarea></div></div>`).join("");
}
function msg(t) { $("e-msg").textContent = t; }
function touch() { dirty = true; msg("Unsaved changes"); }
$("s-list").onclick = e => {
  const b = e.target.closest("[data-id]"); if (!b) return;
  if (dirty && E.id !== b.dataset.id) { msg("Save or discard first. Click again to discard."); if (!b.dataset.confirm) { b.dataset.confirm = 1; return; } }
  dirty = false; E = null; openStudio(b.dataset.id);
};
$("e-title").oninput = e => { E.title = e.target.value; touch(); };
$("e-sub").oninput = e => { E.subtitle = e.target.value; touch(); };
$("e-cat").oninput = e => { E.category = e.target.value; touch(); };
function renderHostsEd() {
  const el = $("e-hosts"), ms = mods(E), ids = Object.keys(window.CAST || {});
  E.hosts = E.hosts || []; E.hostVoices = E.hostVoices || {};
  if (!E.hosts.length) { el.innerHTML = `<label>Animated presenters</label><button type="button" class="ghost" id="h-add">+ Add animated presenters</button> <span class="muted" style="font-size:14px">A different character hosts each module.</span>`; return; }
  while (E.hosts.length < Math.max(1, ms.length)) E.hosts.push(ids[E.hosts.length % 5]);
  const used = [...new Set(E.hosts.slice(0, Math.max(1, ms.length)))];
  el.innerHTML = `<label>Animated presenters</label><div class="f2" style="margin-bottom:8px">${(ms.length ? ms : ["Whole course"]).map((m, i) => `<div><label for="h-m${i}" style="font-weight:500">${esc(m)}</label><select id="h-m${i}" data-hm="${i}">${ids.map(id => `<option value="${id}"${E.hosts[i] === id ? " selected" : ""}>${esc(CAST[id].name)} · ${esc(CAST[id].role)}</option>`).join("")}</select></div>`).join("")}</div>
    ${tts ? `<div class="f2">${used.map(id => `<div><label for="h-v-${id}" style="font-weight:500">${esc(CAST[id].name)}'s voice</label><select id="h-v-${id}" data-hv="${id}">${CLAUDE_VOICES.map(([v, l]) => `<option value="${v}"${(E.hostVoices[id] || CAST[id].voice) === v ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></div>`).join("")}</div>` : ""}
    <button type="button" class="ghost" id="h-rm">Remove presenters</button>`;
}
$("e-hosts").addEventListener("click", e => {
  if (e.target.id === "h-add") { const ids = Object.keys(CAST); E.hosts = mods(E).map((_, i) => ids[i % 5]); if (!E.hosts.length) E.hosts = [ids[0]]; touch(); renderHostsEd(); }
  if (e.target.id === "h-rm") { E.hosts = []; touch(); renderHostsEd(); }
});
$("e-hosts").addEventListener("change", e => {
  const t = e.target;
  if (t.dataset.hm != null) { E.hosts[+t.dataset.hm] = t.value; touch(); renderHostsEd(); }
  if (t.dataset.hv) { E.hostVoices[t.dataset.hv] = t.value; touch(); }
});
$("e-pass").oninput = e => { E.passMark = +e.target.value; touch(); };
$("e-rate").oninput = e => { E.rate = +e.target.value; $("e-rate-t").textContent = E.rate.toFixed(2).replace(/0$/, "") + "×"; touch(); };
$("e-voice").onchange = e => { E.voice = e.target.value; touch(); };
$("e-sw").onclick = e => { const b = e.target.closest("[data-c]"); if (!b) return; E.color = b.dataset.c; setAccent(E.color); [...$("e-sw").children].forEach(x => x.setAttribute("aria-pressed", x === b)); touch(); };
$("e-vtest").onclick = () => { P.voice = E.voice; P.rate = E.rate; speakText(`Hi there! I'll be your narrator for ${E.title || "this course"}. Let's get started.`); };
$("e-scenes").addEventListener("input", e => {
  const t = e.target, i = +t.dataset.s, f = t.dataset.f; if (isNaN(i) || !f) return;
  E.scenes[i][f] = f === "points" ? t.value.split("\n") : t.value; touch();
});
$("e-scenes").addEventListener("change", e => { if (e.target.dataset.f === "points") E.scenes[+e.target.dataset.s].points = e.target.value.split("\n").filter(x => x.trim()); });
$("e-scenes").onclick = e => {
  const b = e.target.closest("[data-sact]"); if (!b) return;
  const i = +b.dataset.i, a = b.dataset.sact, s = E.scenes;
  if (a === "del") s.splice(i, 1);
  if (a === "up" && i > 0) [s[i - 1], s[i]] = [s[i], s[i - 1]];
  if (a === "down" && i < s.length - 1) [s[i + 1], s[i]] = [s[i], s[i + 1]];
  touch(); renderScenesEd();
};
$("e-add-scene").onclick = () => { E.scenes.push({ module: (E.scenes[E.scenes.length - 1] || {}).module || "", title: "New scene", narration: "", points: [], visual: "shield" }); touch(); renderScenesEd(); $("st" + (E.scenes.length - 1)).focus(); };
$("e-quiz").addEventListener("input", e => {
  const t = e.target, i = +t.dataset.q; if (isNaN(i)) return;
  if (t.dataset.o != null) E.quiz[i].options[+t.dataset.o] = t.value;
  else if (t.dataset.f === "answer") E.quiz[i].answer = +t.value;
  else if (t.dataset.f) E.quiz[i][t.dataset.f] = t.value;
  touch();
});
$("e-quiz").addEventListener("change", e => { const t = e.target; if (t.dataset.f === "answer") { E.quiz[+t.dataset.q].answer = +t.value; touch(); } });
$("e-quiz").onclick = e => {
  const b = e.target.closest("[data-qact]"); if (!b) return;
  const i = +b.dataset.i, q = E.quiz[i];
  if (b.dataset.qact === "del") E.quiz.splice(i, 1);
  if (b.dataset.qact === "addopt" && q.options.length < 6) q.options.push("");
  if (b.dataset.qact === "delopt") { const k = +b.dataset.k; q.options.splice(k, 1); if (q.answer >= q.options.length) q.answer = 0; else if (q.answer > k) q.answer--; }
  touch(); renderQuizEd();
};
$("e-add-q").onclick = () => { E.quiz.push({ q: "", options: ["", "", "", ""], answer: 0, why: "" }); touch(); renderQuizEd(); $("qq" + (E.quiz.length - 1)).focus(); };
$("e-save").onclick = async () => {
  if (!E.scenes.length) return msg("Add at least one scene before saving.");
  E.scenes.forEach(s => s.points = s.points.filter(x => String(x).trim()));
  msg("Saving…");
  try { const where = await persist(E); dirty = false; msg(where === "shared" ? "Saved ✓ Everyone with access now sees this version." : "Saved in this browser ✓"); renderList(); $("e-reset").classList.toggle("hide", !BUILT.find(b => b.id === E.id)); }
  catch (err) { msg("Couldn't save: " + (err && (err.message || err.code) || "error")); }
};
$("e-preview").onclick = () => { if (!E.scenes.length) return msg("Add a scene to preview."); openPlayer(clone(E), true); };
$("e-dup").onclick = () => { E = normalize({ ...clone(E), id: "c" + Date.now().toString(36), title: E.title + " (copy)" }); E.builtin = false; dirty = true; renderStudio(); msg("Copy created. Save to keep it."); };
$("e-reset").onclick = async () => { const id = E.id; await unpersist(id); E = null; dirty = false; openStudio(id); msg("Restored the original version."); };
$("e-del").onclick = async e => {
  if (!e.target.dataset.armed) { e.target.dataset.armed = 1; e.target.textContent = "Click again to delete"; setTimeout(() => { delete e.target.dataset.armed; e.target.textContent = "Delete"; }, 3000); return; }
  const id = E.id; if (saved[id]) await unpersist(id); E = null; dirty = false; openStudio();
};
$("s-blank").onclick = () => {
  E = normalize({ id: "c" + Date.now().toString(36), title: "New course", subtitle: "", color: COLORS[3], voice: "airy", rate: 1, passMark: 80, scenes: [{ title: "Welcome", narration: "Welcome to this training. In the next few minutes we'll cover the essentials, and then you'll take a short quiz.", points: ["What you'll learn", "Why it matters"], visual: "shield" }], quiz: [{ q: "Sample question?", options: ["Option A", "Option B", "Option C", "Option D"], answer: 0, why: "" }] });
  dirty = true; $("s-gen").classList.add("hide"); $("s-editor").classList.remove("hide"); renderStudio(); show("studio");
};

/* ---------- Policy-to-Course Studio Generator (works offline & with AI) ---------- */
let sample = null;
(async () => { try { sample = await window.claude?.use?.("sample"); } catch { sample = null; } })();
function pickVisualForText(t) {
  t = String(t || "").toLowerCase();
  if (/phish|email|link|spam|spoof/.test(t)) return "phish";
  if (/password|mfa|auth|login|credential|access/.test(t)) return "lock";
  if (/laptop|device|byod|phone|endpoint|mdm/.test(t)) return "device";
  if (/cloud|aws|azure|gcp|saas|bucket/.test(t)) return "cloud";
  if (/code|owasp|api|vuln|repo|deploy|git/.test(t)) return "code";
  if (/ai|llm|prompt|model|chatgpt|copilot/.test(t)) return "ai";
  if (/privacy|gdpr|dpdp|pii|data|personal/.test(t)) return "data";
  if (/incident|breach|alert|report|escalat|ransom/.test(t)) return "alert";
  if (/harass|posh|respect|team|conduct|ethics|people|culture/.test(t)) return "people";
  if (/policy|audit|document|clause|compliance/.test(t)) return "doc";
  return "shield";
}
function buildLocalCourseFromText(rawTitle, audience, tone, src, targetScenes, targetQuestions, targetModules) {
  const clean = String(src || "").replace(/\r\n/g, "\n").trim();
  const blocks = clean.split(/\n{2,}/).map(b => b.replace(/\s+/g, " ").trim()).filter(b => b.length > 20);
  const sents = clean.replace(/\s+/g, " ").match(/[^.!?]+[.!?]+/g) || [clean];
  const title = rawTitle || (blocks[0] && blocks[0].length < 70 ? blocks[0].replace(/[#*:]/g, "").trim() : "Custom Compliance Training");
  const count = Math.max(4, Math.min(12, Math.max(blocks.length + 1, +targetScenes || 6)));
  const modCount = Math.max(2, Math.min(4, +targetModules || 2));
  const perMod = Math.ceil(count / modCount);
  const scenes = [];

  // Scene 1: Welcome
  scenes.push({
    module: "Module 1 · Introduction & Scope",
    title: `Welcome to ${title}`,
    narration: `Welcome to ${title}, designed for ${audience || "all team members"}. In this training, we translate our organization's requirements into practical day-to-day habits so you can protect our customers, colleagues, and compliance posture with confidence.`,
    points: ["Why this policy applies to your daily role", "Key obligations and prohibited actions", "How to escalate exceptions or incidents quickly"],
    visual: pickVisualForText(title + " " + clean.slice(0, 300)),
  });

  // Middle scenes extracted from user's policy paragraphs / sentences
  const bodyCount = Math.max(2, count - 2);
  const chunkSize = Math.max(1, Math.ceil(sents.length / bodyCount));
  for (let i = 0; i < bodyCount; i++) {
    const slice = blocks[i] && blocks.length >= bodyCount ? blocks[i] : sents.slice(i * chunkSize, (i + 1) * chunkSize).join(" ").trim();
    if (!slice) continue;
    const modIdx = Math.min(modCount, Math.floor((i + 1) / perMod) + 1);
    const wordsArr = slice.replace(/[#*`]/g, "").trim().split(/\s+/);
    const heading = wordsArr.slice(0, 6).join(" ").replace(/[,:;.-]+$/, "");
    const sentList = slice.match(/[^.!?]+[.!?]+/g) || [slice];
    const pts = sentList.slice(0, 3).map(x => x.trim().replace(/^[-•*]\s*/, "").slice(0, 88));
    while (pts.length < 2) pts.push("Follow documented approval and escalation procedures");
    scenes.push({
      module: `Module ${modIdx} · Core Requirements`,
      title: heading.length > 8 ? heading : `Key Requirement ${i + 1}`,
      narration: slice,
      points: pts,
      visual: pickVisualForText(slice),
    });
  }

  // Final scene: Recap
  scenes.push({
    module: `Module ${modCount} · Summary & Attestation`,
    title: "Key Takeaways & Next Steps",
    narration: `Before completing the knowledge check, remember our core principle for ${title}: when in doubt, pause, verify through official channels, and report concerns early. Complete the short quiz next to earn your verifiable Scero certificate.`,
    points: ["Apply these controls consistently across systems and teams", "Report suspected violations immediately to Security or HR", "Pass the quiz to record compliance in Scero"],
    visual: "check",
  });

  const quiz = buildLocalQuizFromScenes(title, scenes, Math.max(4, Math.min(10, +targetQuestions || 5)));
  return normalize({
    id: "c" + Date.now().toString(36),
    title,
    subtitle: `Narrated compliance module generated from organization policy content for ${audience || "all employees"}.`,
    category: "Custom courses",
    color: COLORS[0],
    voice: "airy",
    rate: 1,
    passMark: 80,
    scenes,
    quiz,
  });
}
function buildLocalQuizFromScenes(title, scenes, count) {
  const usable = scenes.filter(s => (s.points && s.points.length) || words(s.narration) > 12);
  const quiz = [];
  for (let i = 0; i < Math.min(count, Math.max(4, usable.length)); i++) {
    const sc = usable[i % usable.length];
    const correctPoint = (sc.points && sc.points[0]) || sc.title || "Follow documented company policy and verify requests";
    const opts = [
      correctPoint,
      "Bypass the standard process whenever a task feels urgent",
      "Share restricted details on personal tools to save time",
      "Wait for an annual audit before reporting an issue",
    ];
    const correctIdx = i % 4;
    if (correctIdx !== 0) [opts[0], opts[correctIdx]] = [opts[correctIdx], opts[0]];
    quiz.push({
      q: `Regarding "${sc.title}" in ${title}, which action aligns with company policy?`,
      options: opts,
      answer: correctIdx,
      why: `Policy guidance for "${sc.title}" requires: ${correctPoint}.`,
    });
  }
  return quiz;
}
function openGen() {
  $("s-gen").classList.remove("hide");
  $("s-editor").classList.add("hide");
  $("g-stream").textContent = "";
  $("g-go").disabled = false;
  setTimeout(() => $("g-title").focus(), 50);
}
$("s-gen-open").onclick = openGen;
$("g-cancel").onclick = () => { $("s-gen").classList.add("hide"); $("s-editor").classList.remove("hide"); };
$("g-file").onchange = async e => { const f = e.target.files[0]; if (!f) return; try { $("g-src").value = (await f.text()).slice(0, 60000); } catch { $("g-stream").textContent = "Couldn't read that file. Paste the text instead."; } };
function parseJSON(t) { const a = t.indexOf("{"), b = t.lastIndexOf("}"); if (a < 0 || b < a) throw new Error("No JSON"); return JSON.parse(t.slice(a, b + 1)); }
const SCHEMA = (wd) => `{"title":string,"subtitle":string (one sentence),"scenes":[{"module":string like "Module 1 · Topic name","title":string (max 6 words),"narration":string (about ${wd} words, spoken aloud, natural and conversational, no bullet characters, no markdown),"points":[3 short on-screen key points, max 9 words each],"visual":one of ${JSON.stringify(VISUALS)}}],"quiz":[{"q":string,"options":[4 strings],"answer":index 0-3 of the correct option,"why":string (one or two sentences explaining the answer)}]}`;
$("g-go").onclick = async () => {
  const src = $("g-src").value.trim();
  if (src.length < 40) { $("g-stream").textContent = "Paste a bit more policy content (at least a few sentences) so there's enough to build scenes from."; return; }
  const [n, qn, wd, nm] = $("g-len").value.split("|");
  $("g-go").disabled = true; $("g-go").innerHTML = `<span class="spin"></span>Building course…`;
  $("g-stream").textContent = "Structuring modules, narration, key points, and quiz…";
  try {
    let data = null;
    if (sample) {
      const prompt = `You are an expert instructional designer creating a short narrated e-learning module.
Course title (may be blank, then invent a good one): ${$("g-title").value.trim()}
Audience: ${$("g-aud").value.trim() || "general employees"}
Narration tone: ${$("g-tone").value}
Create exactly ${n} scenes grouped into ${nm} modules (every scene has its module name; scenes of a module are consecutive), and exactly ${qn} multiple-choice quiz questions. Each scene's narration must be about ${wd} words, so the course has the right length when spoken.
Reply with ONLY valid JSON (no code fences) in this shape:
${SCHEMA(wd)}

SOURCE CONTENT:
"""
${src.slice(0, 40000)}
"""`;
      const r = await sample(prompt, { modelTier: +n > 10 ? "complex" : "default", onText: ({ text }) => { $("g-stream").textContent = `Writing… ${text.length.toLocaleString()} characters so far\n\n` + text.slice(-500); } });
      if (!r.truncated) data = normalize({ ...parseJSON(r.text), id: "c" + Date.now().toString(36), color: COLORS[0], voice: "airy", rate: 1, passMark: 80 });
    }
    if (!data || !data.scenes.length) {
      data = buildLocalCourseFromText($("g-title").value.trim(), $("g-aud").value.trim(), $("g-tone").value, src, n, qn, nm);
    }
    E = data; E.builtin = false; dirty = true;
    $("s-gen").classList.add("hide"); $("s-editor").classList.remove("hide");
    renderStudio(); msg("Course generated ✨ Review scenes & quiz, preview, then click Save changes.");
    $("g-src").value = ""; $("g-title").value = "";
  } catch (err) {
    const data = buildLocalCourseFromText($("g-title").value.trim(), $("g-aud").value.trim(), $("g-tone").value, src, n, qn, nm);
    E = data; E.builtin = false; dirty = true;
    $("s-gen").classList.add("hide"); $("s-editor").classList.remove("hide");
    renderStudio(); msg("Course built from policy content ✨ Review, preview, then click Save changes.");
  } finally { $("g-go").disabled = false; $("g-go").textContent = "Generate course"; }
};
$("e-regen").onclick = async () => {
  const n = Math.max(4, E.quiz.length || 6);
  const b = $("e-regen"); b.disabled = true; b.innerHTML = `<span class="spin"></span>Generating questions…`;
  try {
    if (sample) {
      const content = E.scenes.map(s => `${s.title}: ${s.narration}`).join("\n\n");
      const prompt = `Write exactly ${n} multiple-choice quiz questions that test understanding of this training lesson. Reply with ONLY valid JSON: {"quiz":[{"q":string,"options":[4 strings],"answer":index 0-3,"why":string}]}\n\nLESSON "${E.title}":\n${content}`;
      const r = await sample(prompt, { modelTier: "default", onText: ({ text }) => { $("e-qstream").textContent = text.slice(-300); } });
      const q = normalize({ quiz: parseJSON(r.text).quiz }).quiz;
      if (q.length) { E.quiz = q; touch(); renderQuizEd(); $("e-qstream").textContent = "New quiz questions ready. Review and save."; return; }
    }
    E.quiz = buildLocalQuizFromScenes(E.title, E.scenes, n);
    touch(); renderQuizEd(); $("e-qstream").textContent = "Quiz questions regenerated from lesson scenes. Review and save.";
  } catch {
    E.quiz = buildLocalQuizFromScenes(E.title, E.scenes, n);
    touch(); renderQuizEd(); $("e-qstream").textContent = "Quiz questions regenerated from lesson scenes. Review and save.";
  } finally { b.disabled = false; b.textContent = "✨ Regenerate quiz from scenes"; }
};

/* Listen for deep-link commands from parent Scero Trainings Workspace */
window.addEventListener("message", ev => {
  try {
    const d = ev.data;
    if (!d || typeof d !== "object") return;
    if (d.type === "scero_open_course" && d.courseId) {
      const c = getCourse(d.courseId);
      if (c) openPlayer(c);
    } else if (d.type === "scero_open_view") {
      if (d.view === "studio") openStudio();
      else if (d.view === "studio_gen") { openStudio(); openGen(); }
      else if (d.view === "admin") openAdmin();
      else if (d.view === "learn") { renderLearn(); show("learn"); }
      else if (d.view === "home") { renderHome(); show("home"); }
    }
  } catch {}
});

/* ---------- boot ---------- */
const withTimeout = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);
const editing = () => { const a = document.activeElement; return a && /input|textarea|select/i.test(a.tagName) && a.closest("#a-body"); };
function refreshAll() {
  if (V === "home") renderHome();
  if (V === "learn") renderLearn();
  if (V === "admin" && !editing()) renderAdmin();
  if (V === "studio" && E && !dirty) { const c = getCourse(E.id); if (c) { E = normalize(clone(c)); renderStudio(); } else renderList(); }
  else if (V === "studio") renderList();
}
function mergeProg(a, b) {
  const out = { ...a };
  Object.entries(b || {}).forEach(([k, v]) => {
    const x = out[k] || {};
    out[k] = { ...x, ...v, best: Math.max(x.best ?? -1, v.best ?? -1) < 0 ? undefined : Math.max(x.best ?? 0, v.best ?? 0), passed: !!(x.passed || v.passed), watched: !!(x.watched || v.watched), doneOn: x.doneOn || v.doneOn || "" };
  });
  return out;
}

if ("speechSynthesis" in window) { loadBrowserVoices(); try { speechSynthesis.onvoiceschanged = loadBrowserVoices; } catch {} }
voiceStatus();
(async () => {
  try { tts = await window.claude?.use?.("tts"); } catch { tts = null; }
  if (tts) {
    try {
      tts.onState?.(({ state, reason }) => {
        P.ttsState = state;
        if (P.kind !== "claude") return;
        if (state === "idle" && reason === "viewer_stopped" && P.playing) { P.playing = false; P.paused = false; syncPlayBtn(); }
      });
      tts.onLine?.(({ id }) => {
        if (P.kind !== "claude" || !id || !P.tag || !id.startsWith(P.tag)) return;
        const L = P.lineMeta && P.lineMeta[id]; if (!L) return;
        const prev = P.curLine && P.lineMeta[P.curLine];
        if (prev && P.posMs > 1500) { const w = words(prev.text) / P.posMs; P.wpms = P.wpms ? P.wpms * .6 + w * .4 : w; }
        P.curLine = id; P.posMs = 0;
        enterChunk(L.k, capIndex(L.k, L.start));
        P.queue && P.queue(L.k + 2);
      });
      tts.onPosition?.(({ ms }) => { if (P.kind === "claude" && P.playing) P.posMs = ms; });
    } catch {}
  }
  if (P.course && !P.playing) { P.kind = resolveVoice(P.voice).kind; buildChunks(); }
  fillVoiceSelects();
})();

/* ---------- Scero SSO & Local Storage DB Bridge ---------- */
function createSceroBridge() {
  let sceroAuth = null;
  let sceroStore = null;
  try { sceroAuth = JSON.parse(localStorage.getItem("scero_auth") || "null"); } catch {}
  try { sceroStore = JSON.parse(localStorage.getItem("scero_static_store_v3") || "null"); } catch {}
  if (!sceroAuth || !sceroAuth.user) return null;

  try { if (window.self !== window.top) document.body.classList.add("scero-embedded"); } catch {}

  const DB_KEY = "aa.scero.db.v1";
  const DEFAULT_ASSIGNED = [
    { id: "infosec", due: addDays(30) },
    { id: "privacy", due: addDays(45) },
    { id: "aisec", due: addDays(45) },
    { id: "posh", due: addDays(60) },
  ];

  const rawRole = String(sceroAuth.user.role || "").toLowerCase();
  const isPlatformAdmin = ["superadmin", "platform_admin"].includes(rawRole);
  const isAdmin = ["superadmin", "platform_admin", "admin", "org_superadmin", "manager"].includes(rawRole);

  const curUid = sceroAuth.user.id || sceroAuth.user.email;
  const curOrgId = (sceroAuth.org && sceroAuth.org.id) || sceroAuth.user.org_id || "ORG-SCERO";
  const curOrgName = (sceroAuth.org && sceroAuth.org.name) || "Scero Organization";

  const loadState = () => {
    const cur = LS.get(DB_KEY, null);
    const state = (cur && typeof cur === "object") ? { courses: cur.courses || LS.get("aa.courses", {}), orgs: cur.orgs || {}, members: cur.members || {}, progress: cur.progress || {}, requests: cur.requests || {} } : { courses: LS.get("aa.courses", {}), orgs: {}, members: {}, progress: {}, requests: {} };
    const sceroOrgs = (sceroStore && Array.isArray(sceroStore.organizations) && sceroStore.organizations.length)
      ? sceroStore.organizations
      : (sceroAuth.org ? [sceroAuth.org] : [{ id: curOrgId, name: curOrgName }]);
    sceroOrgs.forEach(o => {
      if (!state.orgs[o.id]) {
        state.orgs[o.id] = { id: o.id, name: o.name || o.id, courses: clone(DEFAULT_ASSIGNED), created: Date.now() };
      } else if (o.name) {
        state.orgs[o.id].name = o.name;
      }
    });
    const sceroUsers = (sceroStore && Array.isArray(sceroStore.users) && sceroStore.users.length)
      ? sceroStore.users
      : [sceroAuth.user];
    sceroUsers.forEach(u => {
      const uidKey = u.id || u.email;
      const oid = u.org_id || curOrgId;
      const targetOrg = state.orgs[oid];
      if (uidKey && targetOrg && !state.members[uidKey]) {
        state.members[uidKey] = {
          uid: uidKey, org: targetOrg.id, orgName: targetOrg.name,
          courses: clone(targetOrg.courses), role: u.role || "user", added: Date.now()
        };
      }
    });
    if (!state.orgs[curOrgId]) {
      state.orgs[curOrgId] = { id: curOrgId, name: curOrgName, courses: clone(DEFAULT_ASSIGNED), created: Date.now() };
    }
    if (!state.members[curUid]) {
      const o = state.orgs[curOrgId];
      state.members[curUid] = { uid: curUid, org: o.id, orgName: o.name, courses: clone(o.courses || []), role: sceroAuth.user.role || "user", added: Date.now() };
    }
    LS.set(DB_KEY, state);
    return state;
  };

  let state = loadState();

  const visibleColEntries = (col) => {
    const bag = state[col] || {};
    if (isPlatformAdmin || col === "courses") return Object.entries(bag);
    if (col === "orgs") return Object.entries(bag).filter(([k]) => k === curOrgId);
    if (col === "members") return Object.entries(bag).filter(([, v]) => v && v.org === curOrgId);
    if (col === "progress") {
      const orgMemberIds = new Set(Object.values(state.members || {}).filter(m => m && m.org === curOrgId).map(m => m.uid));
      orgMemberIds.add(curUid);
      return Object.entries(bag).filter(([k]) => orgMemberIds.has(k));
    }
    return Object.entries(bag);
  };

  const colListeners = {};
  const docListeners = {};
  const emit = (col, id) => {
    const entries = visibleColEntries(col);
    (colListeners[col] || []).forEach(fn => {
      try { fn({ docs: entries.map(([k, v]) => ({ id: k, data: () => clone(v) })) }); } catch {}
    });
    if (id != null) {
      const p = col + "/" + id;
      const val = (state[col] || {})[id];
      (docListeners[p] || []).forEach(fn => {
        try { fn({ exists: val != null, id, data: () => val != null ? clone(val) : undefined }); } catch {}
      });
    }
  };
  const saveState = () => { LS.set(DB_KEY, state); LS.set("aa.courses", state.courses || {}); };

  const localDb = {
    collection(col) {
      return {
        onSnapshot(cb) {
          colListeners[col] = colListeners[col] || [];
          colListeners[col].push(cb);
          emit(col, null);
          return () => { colListeners[col] = (colListeners[col] || []).filter(x => x !== cb); };
        }
      };
    },
    doc(path) {
      const idx = path.indexOf("/");
      const col = path.slice(0, idx), id = path.slice(idx + 1);
      return {
        async get() {
          const v = (state[col] || {})[id];
          return { exists: v != null, id, data: () => v != null ? clone(v) : undefined };
        },
        async set(data) {
          state[col] = state[col] || {};
          state[col][id] = clone(data);
          saveState();
          emit(col, id);
        },
        async delete() {
          if (state[col]) delete state[col][id];
          saveState();
          emit(col, id);
        },
        onSnapshot(cb) {
          docListeners[path] = docListeners[path] || [];
          docListeners[path].push(cb);
          emit(col, id);
          return () => { docListeners[path] = (docListeners[path] || []).filter(x => x !== cb); };
        }
      };
    }
  };

  const allDirectoryUsers = () => {
    const map = {};
    const list = (sceroStore && Array.isArray(sceroStore.users)) ? sceroStore.users : [];
    list.filter(u => isPlatformAdmin || u.org_id === curOrgId).forEach(u => {
      const id = u.id || u.email;
      if (id) map[id] = { id, name: u.name || u.email, email: u.email || "" };
    });
    const emps = (sceroStore && Array.isArray(sceroStore.employees)) ? sceroStore.employees : [];
    emps.filter(e => isPlatformAdmin || e.org_id === curOrgId).forEach(e => {
      const id = e.id || e.email;
      if (id && !Object.values(map).some(x => x.email.toLowerCase() === String(e.email || "").toLowerCase())) {
        map[id] = { id, name: e.name || e.email, email: e.email || "" };
      }
    });
    map[curUid] = { id: curUid, name: sceroAuth.user.name || sceroAuth.user.email, email: sceroAuth.user.email || "" };
    return map;
  };

  const localUser = {
    async id() { return curUid; },
    async me() { return { id: curUid, name: sceroAuth.user.name || sceroAuth.user.email, email: sceroAuth.user.email || "" }; },
    async canEdit() { return isAdmin; },
    async profiles(ids) {
      const dir = allDirectoryUsers(), out = {};
      (ids || []).forEach(id => { if (dir[id]) out[id] = { name: dir[id].name, email: dir[id].email }; });
      return out;
    },
    async search(q) {
      const s = String(q || "").trim().toLowerCase();
      return Object.values(allDirectoryUsers()).filter(u => !s || u.name.toLowerCase().includes(s) || u.email.toLowerCase().includes(s));
    }
  };

  return { user: localUser, db: localDb, curUid, isAdmin };
}

renderSignin(); show("signin");
(async () => {
  const sceroBridge = createSceroBridge();
  if (sceroBridge) {
    S.user = sceroBridge.user;
    db = sceroBridge.db;
    S.signedIn = true;
    SS.set("aa.signed", "1");
  } else {
    try { S.user = await withTimeout(window.claude?.use?.("user") || Promise.resolve(null), 12000); } catch { S.user = null; }
    try { db = await withTimeout(window.claude?.use?.("db") || Promise.resolve(null), 12000); } catch { db = null; }
  }
  if (S.user) {
    try { S.uid = await S.user.id(); } catch {}
    try { S.me = await S.user.me(); } catch {}
    try { S.admin = !!(await S.user.canEdit()); } catch {}
  }
  S.myProg = mergeProg(LS.get(progKey(), {}), {});
  S.ready = true;
  storeNote();
  if (db) {
    try {
      db.collection("courses").onSnapshot(snap => {
        dbReady = true; const next = {};
        snap.docs.forEach(d => { const v = d.data(); if (v && v.id) next[v.id] = normalize(v); });
        saved = next; refreshAll();
      }, () => {});
    } catch {}
  }
  if (db && S.uid) {
    try { const ps = await db.doc("progress/" + S.uid).get(); if (ps.exists) { S.myProg = mergeProg(S.myProg, (ps.data() || {}).courses); } } catch {}
    if (S.admin) {
      try { db.doc("members/" + S.uid).onSnapshot(snap => { S.member = snap.exists ? snap.data() : null; syncHeader(); if (V === "learn") renderLearn(); }, () => {}); } catch {}
      try { db.collection("orgs").onSnapshot(snap => { const m = {}; snap.docs.forEach(d => { const v = d.data(); if (v && v.id) m[v.id] = v; }); S.orgs = m; refreshAll(); }, () => {}); } catch {}
      try { db.collection("members").onSnapshot(snap => { const m = {}; snap.docs.forEach(d => { const v = d.data(); if (v && v.uid) m[v.uid] = v; }); S.members = m; refreshAll(); }, () => {}); } catch {}
      try { db.collection("progress").onSnapshot(snap => { const m = {}; snap.docs.forEach(d => { const v = d.data(); if (v && v.uid) m[v.uid] = v.courses || {}; }); S.progAll = m; refreshAll(); }, () => {}); } catch {}
      try { db.collection("requests").onSnapshot(snap => { const m = {}; snap.docs.forEach(d => { const v = d.data(); if (v && v.uid) m[v.uid] = v; }); S.requests = m; if (V === "admin" && !editing()) renderAdmin(); else { const rc = Object.keys(m).length; $("a-rc").textContent = rc; $("a-rc").classList.toggle("hide", !rc); } }, () => {}); } catch {}
      S.memberLoaded = true;
    } else {
      const t = setTimeout(() => { if (!S.memberLoaded) { S.memberLoaded = true; route(); } }, 10000);
      try {
        db.doc("members/" + S.uid).onSnapshot(snap => { clearTimeout(t); S.member = snap.exists ? snap.data() : null; S.memberLoaded = true; route(); }, () => { clearTimeout(t); S.memberLoaded = true; route(); });
      } catch { S.memberLoaded = true; }
      try { db.doc("requests/" + S.uid).onSnapshot(snap => { S.request = snap.exists ? snap.data() : null; if (!S.member && V === "signin" && S.signedIn) renderRequest(); }, () => {}); } catch {}
    }
  } else S.memberLoaded = true;
  route();
})();
}
