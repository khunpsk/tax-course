/* Khmer tax course player — works offline from file:// (data is loaded as <script> files). */
(() => {
"use strict";

const SHOW_PAGES = (window.COURSE_CONFIG || {}).pages !== false;  // public copy ships without the school PDF pages
const EXAM_DATE = new Date("2026-12-01T08:00:00");
const GROUPS = {1: "មេរៀនក្រុមទី១", 2: "មេរៀនក្រុមទី២", 3: "មេរៀនក្រុមទី៣"};
const KH = "០១២៣៤៥៦៧៨៩";
const kh = n => String(n).replace(/\d/g, d => KH[d]);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const $ = (sel, el = document) => el.querySelector(sel);
const app = $("#app");
const INDEX = window.COURSE_INDEX || [];

/* ---------- progress (localStorage) ---------- */
const PKEY = "taxcourse.progress.v1";
let P = {};
try { P = JSON.parse(localStorage.getItem(PKEY)) || {}; } catch { P = {}; }
P.lessons ||= {}; P.wrong ||= {}; P.prefs ||= {voice: "m", rate: 1, auto: true}; P.exams ||= [];
const save = () => localStorage.setItem(PKEY, JSON.stringify(P));
const LP = code => (P.lessons[code] ||= {seen: [], quizBest: null, ex: {}});

/* ---------- data loading ---------- */
window.LESSON_DATA ||= {};
const loading = {};
function loadLesson(code) {
  if (window.LESSON_DATA[code]) return Promise.resolve(window.LESSON_DATA[code]);
  return loading[code] ||= new Promise((ok, fail) => {
    const s = document.createElement("script");
    s.src = `data/${code}.js`;
    s.onload = () => window.LESSON_DATA[code] ? ok(window.LESSON_DATA[code]) : fail(new Error(code));
    s.onerror = () => fail(new Error("cannot load " + code));
    document.head.appendChild(s);
  });
}
const loadAll = () => Promise.all(INDEX.map(l => loadLesson(l.code).catch(() => null))).then(a => a.filter(Boolean));

/* ---------- countdown ---------- */
function tickCountdown() {
  const ms = EXAM_DATE - new Date();
  const el = $("#countdown");
  if (ms <= 0) { el.textContent = "🎯 ថ្ងៃប្រឡង — សូមសំណាងល្អ!"; return; }
  const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5);
  el.textContent = `⏳ ប្រឡងថ្ងៃទី១ ធ្នូ · នៅសល់ ${kh(d)} ថ្ងៃ ${kh(h)} ម៉ោង`;
}
tickCountdown(); setInterval(tickCountdown, 60000);

/* ---------- router ---------- */
let cleanup = null;
function route() {
  if (cleanup) { cleanup(); cleanup = null; }
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  window.scrollTo(0, 0);
  if (!INDEX.length) { app.innerHTML = `<div class="card empty">មិនទាន់មានមេរៀន — សូមដំណើរការ <code>python tools\\build.py</code></div>`; return; }
  if (parts[0] === "lesson" && parts[1]) return showLesson(parts[1], parts[2] || "video");
  if (parts[0] === "exam") return showExam();
  if (parts[0] === "review") return showReview();
  if (parts[0] === "notes") return showAllNotes();
  if (parts[0] === "formulas") return showFormulas();
  if (parts[0] === "learn") return showLearn(parts[1]);
  showHome();
}
window.addEventListener("hashchange", route);

/* ---------- home ---------- */
function lessonPct(l) {
  const p = LP(l.code);
  const v = l.slides ? p.seen.length / l.slides : 0;
  const q = p.quizBest == null ? 0 : p.quizBest / 100;
  const e = l.exercises ? Object.keys(p.ex).length / l.exercises : 0;
  return Math.round((v * .5 + q * .3 + e * .2) * 100);
}
function showHome() {
  const tot = INDEX.reduce((a, l) => (a.s += l.slides, a.q += l.quiz, a.e += l.exercises, a), {s: 0, q: 0, e: 0});
  const overall = Math.round(INDEX.reduce((a, l) => a + lessonPct(l), 0) / INDEX.length);
  const wrongN = Object.values(P.wrong).reduce((a, v) => a + v.length, 0);
  let html = `<section class="hero">
    <div><h1>រៀនពន្ធដារជាមួយគ្រូ</h1>
    <p class="muted">មេរៀនទាំង ${kh(INDEX.length)} ពន្យល់ជាសំឡេងខ្មែរ ដូចគ្រូបង្រៀនផ្ទាល់។ រៀនតាមលំដាប់៖ <b>🎬 មើលវីដេអូ → ✍️ ធ្វើលំហាត់ → ❓ ធ្វើសំណួរ → 📌 រំលឹកចំណុចសំខាន់</b> រួចសាកប្រឡង។</p></div>
    <div class="stats">
      <div class="stat"><b>${kh(overall)}%</b>វឌ្ឍនភាព</div>
      <div class="stat"><b>${kh(tot.s)}</b>ស្លាយ</div>
      <div class="stat"><b>${kh(tot.e)}</b>លំហាត់</div>
      <div class="stat"><b>${kh(tot.q)}</b>សំណួរ</div>
      <a class="stat" href="#/review" style="text-decoration:none;color:inherit"><b style="color:var(--bad)">${kh(wrongN)}</b>ត្រូវរៀនឡើងវិញ</a>
    </div></section>
    <div class="card" style="margin-bottom:8px"><b>🗓 ផែនការរៀន ៤ ថ្ងៃ មុនប្រឡង</b>
      <ol style="margin:6px 0 0">
        <li><b>ថ្ងៃ ២៧ វិច្ឆិកា</b> — ក្រុមទី១៖ មើលវីដេអូ ធ្វើលំហាត់ និងសំណួរ ឲ្យបាន ៨០% ឡើង គ្រប់មេរៀន</li>
        <li><b>ថ្ងៃ ២៨ វិច្ឆិកា</b> — ក្រុមទី២ (អចលនទ្រព្យ ប្រថាប់ត្រា ចំណេញមូលធន ផ្លាកសញ្ញា យានយន្ត ប៉ាតង់)</li>
        <li><b>ថ្ងៃ ២៩ វិច្ឆិកា</b> — ក្រុមទី៣ (អាករលើតម្លៃបន្ថែម ពាណិជ្ជកម្មអេឡិចត្រូនិក គណនេយ្យសាមញ្ញ)</li>
        <li><b>ថ្ងៃ ៣០ វិច្ឆិកា</b> — ប្រឡងសាកល្បង ៥០–១២០ សំណួរ ២ ដង + រៀន “សំណួរដែលខុស” ឲ្យអស់ + អាន “សង្ខេបទាំងអស់”</li>
        <li><b>ព្រឹក ១ ធ្នូ</b> — អានតែ “សង្ខេបចំណុចសំខាន់” (អត្រា កាលកំណត់ ទោសទណ្ឌ) កុំរៀនថ្មី 🙂</li>
      </ol></div>`;
  for (const g of [1, 2, 3]) {
    const ls = INDEX.filter(l => l.group === g);
    if (!ls.length) continue;
    html += `<h2 class="group-title">${GROUPS[g]}</h2><div class="grid">`;
    for (const l of ls) {
      const p = LP(l.code), pct = lessonPct(l);
      const qb = p.quizBest == null ? `<span class="pill">មិនទាន់ធ្វើសំណួរ</span>`
        : `<span class="pill ${p.quizBest >= 80 ? "good" : "warn"}">សំណួរ ${kh(p.quizBest)}%</span>`;
      html += `<a class="card lesson-card" href="#/lesson/${l.code}">
        <div class="code">${esc(l.code)} · ${esc(l.title_en)}</div>
        <h3>${esc(l.title_km)}</h3>
        <div class="muted" style="font-size:14px">${esc(l.summary_km)}</div>
        <div class="pills"><span class="pill">🎬 ${kh(p.seen.length)}/${kh(l.slides)}</span>
          <span class="pill">✍️ ${kh(Object.keys(p.ex).length)}/${kh(l.exercises)}</span>${qb}</div>
        <div class="bar"><i style="width:${pct}%"></i></div></a>`;
    }
    html += `</div>`;
  }
  app.innerHTML = html;
}

/* ---------- lesson shell ---------- */
async function showLesson(code, tab) {
  app.innerHTML = `<div class="card empty">កំពុងផ្ទុកមេរៀន...</div>`;
  let L;
  try { L = await loadLesson(code); } catch { app.innerHTML = `<div class="card empty">រកមិនឃើញមេរៀន ${esc(code)}</div>`; return; }
  const i = INDEX.findIndex(x => x.code === code);
  const prev = INDEX[i - 1], next = INDEX[i + 1];
  const tabs = [["video", "🎬 វីដេអូមេរៀន"], ["ex", "✍️ លំហាត់"], ["quiz", "❓ សំណួរ"], ["notes", "📌 ចំណុចសំខាន់"]];
  app.innerHTML = `<div class="lesson-head">
      <a href="#/" class="btn alt" style="text-decoration:none">← ត្រឡប់</a>
      <div><div class="muted" style="font-size:13px">${esc(code)} · ${esc(L.title_en || "")}</div><h2>${esc(L.title_km)}</h2></div>
      <div style="margin-left:auto;display:flex;gap:6px">
        ${prev ? `<a class="btn alt" style="text-decoration:none" href="#/lesson/${prev.code}">‹ មេរៀនមុន</a>` : ""}
        ${next ? `<a class="btn alt" style="text-decoration:none" href="#/lesson/${next.code}">មេរៀនបន្ទាប់ ›</a>` : ""}
      </div></div>
    <div class="tabs">${tabs.map(([k, t]) => `<a href="#/lesson/${code}/${k}" class="${k === tab ? "on" : ""}">${t}</a>`).join("")}</div>
    <div id="tab"></div>`;
  const el = $("#tab");
  if (tab === "ex") return renderExercises(el, L);
  if (tab === "quiz") return runQuiz(el, L.quiz.map((q, k) => ({...q, code, idx: k})), {
    title: "សំណួរមេរៀន " + L.title_km, instant: true,
    onDone: pct => { const p = LP(code); p.quizBest = Math.max(p.quizBest ?? 0, pct); save(); }
  });
  if (tab === "notes") return renderNotes(el, [L]);
  renderPlayer(el, L, +(location.hash.split("/")[4] || 0));
}

/* ---------- teacher avatar ---------- */
const TEACHER = `<svg class="teacher" viewBox="0 0 120 150" aria-hidden="true">
  <ellipse cx="60" cy="146" rx="44" ry="4" fill="#0004"/>
  <path d="M18 150 Q20 96 60 92 Q100 96 102 150Z" fill="#f5f1e6"/>
  <path d="M50 94 L60 120 L70 94Z" fill="#fff"/><path d="M57 98 L60 128 L63 98Z" fill="#c9932b"/>
  <path d="M18 150 Q20 96 50 93 L44 150Z" fill="#1f3b5c"/><path d="M102 150 Q100 96 70 93 L76 150Z" fill="#1f3b5c"/>
  <g class="arm"><path d="M96 112 Q114 96 112 70" stroke="#1f3b5c" stroke-width="11" fill="none" stroke-linecap="round"/>
    <circle cx="112" cy="68" r="6" fill="#e0b18b"/><line x1="112" y1="66" x2="119" y2="40" stroke="#c9932b" stroke-width="3"/></g>
  <rect x="52" y="78" width="16" height="16" rx="5" fill="#d8a47f"/>
  <ellipse cx="60" cy="56" rx="25" ry="28" fill="#e6b891"/>
  <path d="M34 52 Q34 24 60 25 Q88 24 86 54 Q82 36 62 36 Q44 36 34 52Z" fill="#1b1b1f"/>
  <circle cx="50" cy="56" r="7.5" fill="none" stroke="#222" stroke-width="2"/><circle cx="70" cy="56" r="7.5" fill="none" stroke="#222" stroke-width="2"/>
  <line x1="57.5" y1="56" x2="62.5" y2="56" stroke="#222" stroke-width="2"/>
  <circle cx="50" cy="57" r="2.4" fill="#222"/><circle cx="70" cy="57" r="2.4" fill="#222"/>
  <path d="M43 46 Q50 42 56 45" stroke="#222" stroke-width="2" fill="none"/><path d="M64 45 Q70 42 77 46" stroke="#222" stroke-width="2" fill="none"/>
  <ellipse class="mouth" cx="60" cy="72" rx="6" ry="3" fill="#8a2f2f"/>
</svg>`;

/* ---------- video player ---------- */
function visualHTML(v) {
  if (!v || !v.type) return "";
  const it = x => `<span class="vi-icon">${esc(x.icon || "")}</span>`;
  const items = v.items || [];
  switch (v.type) {
    case "flow":
      return `<div class="vis v-flow">${items.map((x, k) => `${k ? `<span class="v-arrow r" data-g="v">➜</span>` : ""}<div class="v-step r" data-g="v">${it(x)}<b>${esc(x.label)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ""}</div>`).join("")}</div>`;
    case "cards":
      return `<div class="vis v-cards n${Math.min(items.length, 6)}">${items.map(x => `<div class="v-card r" data-g="v">${it(x)}<b>${esc(x.label)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ""}</div>`).join("")}</div>`;
    case "compare":
      return `<div class="vis v-compare">${(v.columns || []).map(c => `<div class="v-colm c-${esc(c.color || "blue")} r" data-g="v"><div class="v-head">${it(c)}<b>${esc(c.label)}</b></div><ul>${(c.points || []).map(p => `<li>${esc(p)}</li>`).join("")}</ul></div>`).join("")}</div>`;
    case "timeline":
      return `<div class="vis v-time">${items.map(x => `<div class="v-tl r" data-g="v"><span class="v-dot"></span><span class="v-when">${esc(x.when || "")}</span>${it(x)}<b>${esc(x.label)}</b></div>`).join("")}</div>`;
    case "formula":
      return `<div class="vis v-formula">${items.map(x => x.op ? `<span class="v-op r" data-g="v">${esc(x.op)}</span>` : `<div class="v-box r" data-g="v">${it(x)}<b>${esc(x.label)}</b></div>`).join("")}</div>`;
    case "big":
      return `<div class="vis v-big r" data-g="v">${it(v)}<div class="v-value">${esc(v.value || "")}</div><b>${esc(v.label || "")}</b></div>`;
    case "icons":
      return `<div class="vis v-icons">${items.map(x => `<div class="v-chip r" data-g="v">${it(x)}<b>${esc(x.label)}</b></div>`).join("")}</div>`;
  }
  return "";
}
function slideHTML(s, n, total, code) {
  const hasSide = s.table || s.example;
  const bullets = (s.bullets || []).map(b => `<li class="r">${esc(b)}</li>`).join("");
  let side = "";
  if (s.table) {
    side += `<table><thead><tr>${s.table.head.map(h => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${
      s.table.rows.map(r => `<tr class="rv r">${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  }
  if (s.example) {
    const e = s.example;
    side += `<div class="ex rv r"><b>ឧទាហរណ៍៖</b> ${esc(e.problem)}<ol>${(e.steps || []).map(x => `<li class="r">${esc(x)}</li>`).join("")}</ol>
      ${e.answer ? `<div class="ans rv r">➜ ${esc(e.answer)}</div>` : ""}</div>`;
  }
  const v = s.visual, strip = v && (v.type === "icons" || hasSide);
  const vis = visualHTML(strip && v.type !== "icons" ? {...v, type: "icons", items: v.items || (v.columns || []).map(c => ({icon: c.icon, label: c.label}))} : v);
  const page = SHOW_PAGES ? (s.source_pages || [])[0] : null;
  const thumb = page ? `<button class="src-thumb" data-page="${page}" title="មើលស្លាយដើម"><img src="pages/${code}/p${String(page).padStart(3, "0")}.jpg" alt=""><span>📄 ស្លាយដើម ទំ.${kh(page)}</span></button>` : "";
  let body;
  if (vis && !strip) {
    body = `<div class="s-body">${`<div class="s-col v-side">${vis}</div>`}${bullets ? `<div class="s-col"><ul>${bullets}</ul></div>` : ""}</div>`;
  } else {
    const twoCol = bullets && hasSide && !(s.table && s.table.head.length > 3);
    body = `${strip ? vis : ""}<div class="s-body" style="${twoCol ? "" : "flex-direction:column"}">
        ${bullets ? `<div class="s-col"><ul>${bullets}</ul></div>` : ""}
        ${side ? `<div class="s-col" ${twoCol ? 'style="flex:1.15"' : ""}>${side}</div>` : ""}
      </div>`;
  }
  return `<div class="s-num">${kh(n)} / ${kh(total)}</div>${thumb}
    <div class="frame">
      <div class="s-title">${s.emoji ? `<span class="s-emoji">${esc(s.emoji)}</span> ` : ""}${esc(s.title)}</div>
      ${body}
      ${s.tip ? `<div class="tip rv r">💡 ${esc(s.tip)}</div>` : ""}
    </div>
    <div class="caption"></div>${TEACHER}`;
}
function fitSlide(stage) {
  const frame = $(".frame", stage);
  let fs = 2.05, tfs = 1.6, efs = 1.65;
  const apply = () => { frame.style.setProperty("--fs", fs + "cqw"); frame.style.setProperty("--tfs", tfs + "cqw"); frame.style.setProperty("--efs", efs + "cqw"); };
  const over = () => frame.scrollHeight > frame.clientHeight + 12;  // Khmer glyphs hang a few px below the line box
  const strip0 = $(".v-icons", frame); if (strip0) strip0.style.display = "";
  apply();
  for (let k = 0; k < 12 && over() && fs > 1.5; k++) { fs *= .93; tfs *= .93; efs *= .93; apply(); }
  // still too tall: put the two content blocks side by side, or split table and example into columns
  const body = $(".s-body", frame), cols = body.querySelectorAll(".s-col");
  if (over() && body.style.flexDirection === "column") {
    if (cols.length === 2) body.style.flexDirection = "row";
    else if (cols.length === 1 && cols[0].querySelector("table") && cols[0].querySelector(".ex")) { cols[0].style.flexDirection = "row"; cols[0].style.alignItems = "flex-start"; }
    fs = 2.05; tfs = 1.6; efs = 1.65; apply();
  }
  // dense table/example slide: the small icon strip is a nice-to-have, readable text is not
  const strip = $(".v-icons", frame);
  if (strip && fs < 1.7 && over()) { strip.style.display = "none"; fs = 2.05; tfs = 1.6; efs = 1.65; apply();
    for (let k = 0; k < 12 && over() && fs > 1.5; k++) { fs *= .93; tfs *= .93; efs *= .93; apply(); } }
  for (let k = 0; k < 14 && over() && fs > 1.25; k++) { fs *= .93; tfs *= .93; efs *= .93; apply(); }
  frame.style.overflowY = over() ? "auto" : "hidden";
}
function openPages(code, pages, i) {
  if (!pages.length) return;
  const box = document.createElement("div");
  box.className = "lightbox";
  const draw = () => {
    box.innerHTML = `<div class="lb-bar"><b>📄 ស្លាយដើម ${esc(code)} — ទំព័រ ${kh(pages[i])}</b>
      <span>${pages.length > 1 ? `<button data-a="p">‹</button> ${kh(i + 1)}/${kh(pages.length)} <button data-a="n">›</button>` : ""}
      <button data-a="x">✕ បិទ</button></span></div>
      <img src="pages/${code}/p${String(pages[i]).padStart(3, "0")}.jpg" alt="">`;
  };
  draw();
  const key = e => { if (e.key === "Escape") close(); else if (e.key === "ArrowRight" && i < pages.length - 1) { i++; draw(); } else if (e.key === "ArrowLeft" && i > 0) { i--; draw(); } e.stopPropagation(); };
  const close = () => { box.remove(); document.removeEventListener("keydown", key, true); };
  box.onclick = e => {
    const a = e.target.closest("button")?.dataset.a;
    if (a === "x" || e.target === box) close();
    else if (a === "p" && i > 0) { i--; draw(); } else if (a === "n" && i < pages.length - 1) { i++; draw(); }
  };
  document.addEventListener("keydown", key, true);
  (document.fullscreenElement || document.body).appendChild(box);
}
function renderPlayer(el, L, startAt) {
  const code = L.code, S = L.slides, prog = LP(code), pref = P.prefs;
  let curVoice = pref.voice;
  let idx = Math.min(startAt ? startAt - 1 : (prog.last ?? 0), S.length - 1), started = false, advanceTimer = null;
  const SHOT = /[?&]shot/.test(location.search);
  const audio = new Audio();
  audio.preload = "auto";
  el.innerHTML = `<div class="player">
    <div>
      <div class="stage-wrap" id="sw">
        <div class="stage" id="stage"></div>
        <div class="controls">
          <button id="bPrev" title="ស្លាយមុន">⏮</button>
          <button id="bPlay" style="min-width:54px">▶</button>
          <button id="bNext" title="ស្លាយបន្ទាប់">⏭</button>
          <button id="bReplay" title="ស្តាប់ម្ដងទៀត">↺</button>
          <input type="range" class="seek" id="seek" min="0" max="1000" value="0">
          <span class="t" id="time">0:00</span>
          <select id="rate" title="ល្បឿន">${[.75, .9, 1, 1.15, 1.3, 1.5].map(r => `<option value="${r}" ${r == pref.rate ? "selected" : ""}>${r}x</option>`).join("")}</select>
          <select id="voice" title="សំឡេងគ្រូ"><option value="m" ${pref.voice === "m" ? "selected" : ""}>👨‍🏫 គ្រូប្រុស</option><option value="f" ${pref.voice === "f" ? "selected" : ""}>👩‍🏫 គ្រូស្រី</option></select>
          <label><input type="checkbox" id="auto" ${pref.auto ? "checked" : ""}> បន្តស្វ័យប្រវត្តិ</label>
          <button id="bFs" title="ពេញអេក្រង់">⛶</button>
        </div>
      </div>
      <div class="card src-strip" id="srcStrip"></div>
      <details class="card transcript" id="tr"><summary>📝 អត្ថបទដែលគ្រូនិយាយ (ស្លាយនេះ)</summary><div id="trText" style="margin-top:8px"></div></details>
    </div>
    <div class="card" style="padding:6px"><div style="padding:6px 8px;font-weight:600">បញ្ជីស្លាយ</div><div class="slide-list" id="list"></div></div>
  </div>`;
  const stage = $("#stage"), list = $("#list"), bPlay = $("#bPlay"), seek = $("#seek");
  list.innerHTML = S.map((s, k) => `<button data-k="${k}"><span class="n">${kh(k + 1)}</span><span>${esc(s.title)}</span></button>`).join("");

  const fmt = t => isFinite(t) ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}` : "0:00";
  const markSeen = k => { if (!prog.seen.includes(k)) { prog.seen.push(k); save(); } paintList(); };
  function paintList() {
    list.querySelectorAll("button").forEach(b => {
      const k = +b.dataset.k;
      b.classList.toggle("on", k === idx); b.classList.toggle("seen", prog.seen.includes(k));
    });
    const on = list.querySelector("button.on"); on && on.scrollIntoView({block: "nearest"});
  }
  function revealAll(all) {
    const items = [...stage.querySelectorAll(".r")];
    if (all) { items.forEach(x => x.classList.add("show")); return; }
    const dur = audio.duration || 60, t = audio.currentTime;
    const vis = items.filter(x => x.dataset.g === "v"), rest = items.filter(x => x.dataset.g !== "v");
    vis.forEach((x, k) => x.classList.toggle("show", k === 0 || t >= (k / vis.length) * dur * 0.55));
    rest.forEach((x, k) => x.classList.toggle("show", k === 0 || t >= (k / rest.length) * dur * 0.82));
    // a parent container must be visible when any child is
    stage.querySelectorAll(".ex").forEach(ex => { if (ex.querySelector(".show")) ex.classList.add("show"); });
    // dense slides scroll: keep the newest revealed item in view
    const frame = $(".frame", stage), shown = [...stage.querySelectorAll(".r.show")].pop();
    if (frame && shown && frame.style.overflowY === "auto") {
      const fr = frame.getBoundingClientRect(), er = shown.getBoundingClientRect();
      if (er.bottom > fr.bottom) frame.scrollTop += er.bottom - fr.bottom + 10;
    }
  }
  // The TTS service returns paragraph-sized cues for Khmer; split them into sentences timed by length.
  const cueCache = {};
  function sentenceCues() {
    const key = idx + curVoice;
    if (cueCache[key]) return cueCache[key];
    const raw = (S[idx].cues || {})[curVoice] || [];
    const out = [];
    for (const [a, b, text] of raw) {
      const parts = text.match(/[^។!?]+[។!?]*/g) || [text];
      const segs = [];
      for (const p of parts) {  // keep each caption short (about 2 lines)
        let s = p.trim();
        while (s.length > 140) { const cut = s.lastIndexOf(" ", 120) > 40 ? s.lastIndexOf(" ", 120) : 120; segs.push(s.slice(0, cut)); s = s.slice(cut).trim(); }
        if (s) segs.push(s);
      }
      const total = segs.reduce((n, s) => n + s.length, 0) || 1;
      let t = a;
      for (const s of segs) { const d = (b - a) * s.length / total; out.push([t, t + d, s]); t += d; }
    }
    return cueCache[key] = out;
  }
  function caption() {
    const cues = sentenceCues();
    const t = audio.currentTime;
    const c = cues.find(c => t >= c[0] - .05 && t < c[1]) || cues.find(c => t >= c[0] && t < c[1] + .3);
    $(".caption", stage).textContent = c ? c[2] : "";
  }
  function show(k, play) {
    clearTimeout(advanceTimer);
    idx = Math.max(0, Math.min(S.length - 1, k));
    prog.last = idx; save();
    const s = S[idx];
    stage.innerHTML = slideHTML(s, idx + 1, S.length, code);
    fitSlide(stage);
    stage.querySelectorAll("img").forEach(im => im.complete || im.addEventListener("load", () => fitSlide(stage), {once: true}));
    $("#trText").textContent = s.narration || "";
    const pg = SHOW_PAGES ? s.source_pages || [] : [];
    $("#srcStrip").innerHTML = pg.length ? `<b>📄 ស្លាយដើមរបស់សាលា (ចុចដើម្បីពង្រីក)៖</b><div class="strip">${pg.map((p, k) =>
      `<button data-k="${k}"><img loading="lazy" src="pages/${code}/p${String(p).padStart(3, "0")}.jpg" alt=""><span>ទំព័រ ${kh(p)}</span></button>`).join("")}</div>` : "";
    $("#srcStrip").onclick = e => { const b = e.target.closest("button"); if (b) openPages(code, pg, +b.dataset.k); };
    const th = $(".src-thumb", stage); if (th) th.onclick = () => openPages(code, pg, 0);
    curVoice = (s.audio || {})[pref.voice] ? pref.voice : (s.audio || {}).m ? "m" : "f";
    const src = (s.audio || {})[curVoice];
    if (src) audio.src = src; else audio.removeAttribute("src");
    audio.playbackRate = pref.rate;
    seek.value = 0; $("#time").textContent = "0:00";
    revealAll(!started);
    if (!started && !SHOT) {
      const b = document.createElement("button");
      b.className = "big-play"; b.innerHTML = `<span>▶ ចាប់ផ្ដើមរៀន</span>`;
      b.onclick = () => { started = true; b.remove(); revealAll(false); audio.play(); };
      stage.appendChild(b);
    } else if (play && src) {
      audio.play().catch(() => {});
    } else if (play && !src) {  // no voice for this slide yet: show it, then move on after a reading pause
      revealAll(true);
      if (pref.auto && idx < S.length - 1) advanceTimer = setTimeout(() => show(idx + 1, true), 8000);
    }
    paintList();
  }
  audio.addEventListener("play", () => { bPlay.textContent = "⏸"; $(".teacher", stage)?.classList.add("talk"); });
  audio.addEventListener("pause", () => { bPlay.textContent = "▶"; $(".teacher", stage)?.classList.remove("talk"); });
  audio.addEventListener("timeupdate", () => {
    if (audio.duration) seek.value = Math.round(audio.currentTime / audio.duration * 1000);
    $("#time").textContent = `${fmt(audio.currentTime)} / ${fmt(audio.duration)}`;
    if (started) revealAll(false);
    caption();
    if (audio.duration && audio.currentTime / audio.duration > .6) markSeen(idx);
  });
  audio.addEventListener("ended", () => {
    $(".teacher", stage)?.classList.remove("talk");
    revealAll(true); markSeen(idx);
    $(".caption", stage).textContent = "";
    if (pref.auto && idx < S.length - 1) advanceTimer = setTimeout(() => show(idx + 1, true), 1200);
    else if (idx === S.length - 1) {
      $(".caption", stage).innerHTML = `🎉 បញ្ចប់មេរៀន! ឥឡូវទៅ <a style="color:#f2c35b" href="#/lesson/${code}/ex">ធ្វើលំហាត់</a> និង <a style="color:#f2c35b" href="#/lesson/${code}/quiz">សំណួរ</a>`;
    }
  });
  bPlay.onclick = () => {
    if (!started) { started = true; stage.querySelector(".big-play")?.remove(); revealAll(false); }
    audio.paused ? audio.play() : audio.pause();
  };
  $("#bPrev").onclick = () => show(idx - 1, started);
  $("#bNext").onclick = () => show(idx + 1, started);
  $("#bReplay").onclick = () => { started = true; stage.querySelector(".big-play")?.remove(); audio.currentTime = 0; revealAll(false); audio.play(); };
  seek.oninput = () => { if (audio.duration) audio.currentTime = seek.value / 1000 * audio.duration; };
  $("#rate").onchange = e => { pref.rate = +e.target.value; audio.playbackRate = pref.rate; save(); };
  $("#voice").onchange = e => { pref.voice = e.target.value; save(); show(idx, started); };
  $("#auto").onchange = e => { pref.auto = e.target.checked; save(); };
  $("#bFs").onclick = () => document.fullscreenElement ? document.exitFullscreen() : $("#sw").requestFullscreen();
  list.onclick = e => { const b = e.target.closest("button"); if (b) show(+b.dataset.k, started); };
  const onKey = e => {
    if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.key === " ") { e.preventDefault(); bPlay.click(); }
    else if (e.key === "ArrowRight") show(idx + 1, started);
    else if (e.key === "ArrowLeft") show(idx - 1, started);
  };
  const onResize = () => fitSlide(stage);
  document.addEventListener("keydown", onKey);
  window.addEventListener("resize", onResize);
  document.addEventListener("fullscreenchange", onResize);
  cleanup = () => { audio.pause(); audio.src = ""; clearTimeout(advanceTimer);
    document.removeEventListener("keydown", onKey); window.removeEventListener("resize", onResize);
    document.removeEventListener("fullscreenchange", onResize); };
  show(idx, false);
  document.fonts && document.fonts.ready.then(() => fitSlide(stage));
}

/* ---------- exercises ---------- */
function splitCues(raw) {  // paragraph cues -> sentence cues timed by length
  const out = [];
  for (const [a, b, text] of raw || []) {
    const segs = (text.match(/[^។!?]+[។!?]*/g) || [text]).map(x => x.trim()).filter(Boolean);
    const total = segs.reduce((n, x) => n + x.length, 0) || 1;
    let t = a;
    for (const x of segs) { const d = (b - a) * x.length / total; out.push([t, t + d, x]); t += d; }
  }
  return out;
}
function renderExercises(el, L) {
  const p = LP(L.code), pref = P.prefs;
  const audio = new Audio();
  let playing = -1;
  const stat = () => { const st = $("#exStat"); if (st) st.textContent = `· បានធ្វើ ${kh(Object.keys(p.ex).length)}/${kh(L.exercises.length)} · ត្រូវ ${kh(Object.values(p.ex).filter(Boolean).length)}`; };
  const stepsHTML = e => {
    if (e.detailed_steps && e.detailed_steps.length) {
      return `<ol class="dsteps">${e.detailed_steps.map((st, j) => `<li data-j="${j}"><div class="do"><b>ជំហានទី ${kh(j + 1)}៖</b> ${esc(st.do)}</div>${st.why ? `<div class="why">🤔 ហេតុអ្វី? ${esc(st.why)}</div>` : ""}</li>`).join("")}</ol>`;
    }
    return `<ol class="dsteps">${(e.solution_steps || []).map((x, j) => `<li data-j="${j}"><div class="do">${esc(x)}</div></li>`).join("")}</ol>`;
  };
  el.innerHTML = `<div class="toolbar"><b>✍️ លំហាត់ ${kh(L.exercises.length)}</b><span class="muted" id="exStat"></span>
    <span class="muted">— ធ្វើលើក្រដាសសិន → ចុច “👀 ដំណោះស្រាយលម្អិត” ឬ “🎧 ស្តាប់គ្រូពន្យល់”។</span></div>` +
    L.exercises.map((e, k) => `<div class="card ex-item" data-k="${k}">
      <div class="ex-head"><span class="ex-n">លំហាត់ទី ${kh(k + 1)}</span>${e.topic ? `<span class="pill">${esc(e.topic)}</span>` : ""}
        <span class="ex-mark">${p.ex[k] === true ? "✅ ធ្វើត្រូវ" : p.ex[k] === false ? "❌ ត្រូវធ្វើម្ដងទៀត" : ""}</span></div>
      <div class="q">${esc(e.question)}</div>
      <div class="btns">
        ${e.hint ? `<button class="btn alt" data-a="hint">💡 ជំនួយ</button>` : ""}
        <button class="btn" data-a="sol">👀 ដំណោះស្រាយលម្អិត</button>
        ${e.audio ? `<button class="btn ok" data-a="listen">🎧 ស្តាប់គ្រូពន្យល់</button>` : ""}
      </div>
      <div class="hint" hidden>💡 ${esc(e.hint)}</div>
      <div class="solution" hidden>
        ${e.rule ? `<div class="rule">📘 <b>ច្បាប់/អត្រាដែលត្រូវប្រើ៖</b> ${esc(e.rule)}</div>` : ""}
        <div class="listen-bar" hidden><span class="lb-ico">🎧</span><span class="lb-text"></span><button class="btn alt" data-a="stop">⏹ ឈប់</button></div>
        ${stepsHTML(e)}
        <div class="ans">✔ ចម្លើយចុងក្រោយ៖ ${esc(e.answer)}</div>
        ${(e.mistakes || []).length ? `<div class="mistakes">⚠️ <b>កំហុសដែលសិស្សច្រើនធ្វើ៖</b><ul>${e.mistakes.map(m => `<li>${esc(m)}</li>`).join("")}</ul></div>` : ""}
        ${e.exam_tip ? `<div class="examtip">✍️ <b>សរសេរចម្លើយក្នុងប្រឡងឲ្យបានពិន្ទុពេញ៖</b> ${esc(e.exam_tip)}</div>` : ""}
        <div class="btns"><span class="muted">ខ្ញុំធ្វើបាន៖</span>
          <button class="btn ok" data-a="right">✓ ត្រូវ</button><button class="btn bad" data-a="wrong">✗ ខុស</button></div>
      </div>
    </div>`).join("");
  stat();
  const card = k => el.querySelector(`.ex-item[data-k="${k}"]`);
  const stopAudio = () => {
    audio.pause();
    if (playing >= 0) { const c = card(playing); c.querySelector(".listen-bar").hidden = true; c.querySelectorAll(".dsteps li").forEach(li => li.classList.remove("now", "done")); }
    playing = -1;
  };
  audio.addEventListener("timeupdate", () => {
    if (playing < 0 || !audio.duration) return;
    const c = card(playing), e = L.exercises[playing];
    const lis = [...c.querySelectorAll(".dsteps li")], n = lis.length;
    // intro (question + rule) ~15%, steps ~15-85%, mistakes/tip after
    const f = audio.currentTime / audio.duration, cur = Math.floor((f - 0.15) / 0.7 * n);
    lis.forEach((li, j) => { li.classList.toggle("now", j === cur); li.classList.toggle("done", j < cur); });
    const now = lis[cur]; if (now && now.dataset.seen !== "1") { now.dataset.seen = "1"; now.scrollIntoView({block: "nearest", behavior: "smooth"}); }
    const cues = splitCues((e.cues || {})[playVoice] || []);
    const cue = cues.find(q => audio.currentTime >= q[0] && audio.currentTime < q[1]);
    c.querySelector(".lb-text").textContent = cue ? cue[2] : "";
  });
  audio.addEventListener("ended", () => { const k = playing; stopAudio(); if (k >= 0) card(k).querySelectorAll(".dsteps li").forEach(li => li.classList.add("done")); });
  let playVoice = pref.voice;
  el.onclick = ev => {
    const b = ev.target.closest("button[data-a]"); if (!b) return;
    const c = b.closest(".ex-item"), k = +c.dataset.k, e = L.exercises[k];
    const a = b.dataset.a;
    if (a === "hint") $(".hint", c).hidden = !$(".hint", c).hidden;
    if (a === "sol") $(".solution", c).hidden = !$(".solution", c).hidden;
    if (a === "stop") stopAudio();
    if (a === "listen") {
      stopAudio();
      playVoice = (e.audio || {})[pref.voice] ? pref.voice : "m";
      $(".solution", c).hidden = false;
      c.querySelectorAll(".dsteps li").forEach(li => li.dataset.seen = "");
      c.querySelector(".listen-bar").hidden = false;
      playing = k; audio.src = e.audio[playVoice]; audio.playbackRate = pref.rate; audio.play().catch(() => {});
    }
    if (a === "right" || a === "wrong") {
      p.ex[k] = a === "right"; save(); stat();
      $(".ex-mark", c).textContent = p.ex[k] ? "✅ ធ្វើត្រូវ" : "❌ ត្រូវធ្វើម្ដងទៀត";
    }
  };
  const prev = cleanup;
  cleanup = () => { audio.pause(); audio.src = ""; prev && prev(); };
}

/* ---------- quiz engine ---------- */
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
function noteWrong(q, wrong) {
  const set = new Set(P.wrong[q.code] || []);
  wrong ? set.add(q.idx) : set.delete(q.idx);
  P.wrong[q.code] = [...set]; if (!P.wrong[q.code].length) delete P.wrong[q.code];
  save();
}
/* opts: {title, instant (feedback after each), timeLimit (sec), onDone(pct, results)} */
function runQuiz(el, questions, opts) {
  if (!questions.length) { el.innerHTML = `<div class="card empty">មិនមានសំណួរ</div>`; return; }
  const Q = questions.map(q => ({...q, order: shuffle(q.options.map((_, i) => i)), picked: null}));
  let i = 0, timer = null, left = opts.timeLimit || 0;
  const letters = "កខគឃងចឆជ";
  const finish = () => {
    clearInterval(timer);
    const right = Q.filter(q => q.picked === q.answer).length;
    const pct = Math.round(right / Q.length * 100);
    Q.forEach(q => noteWrong(q, q.picked !== q.answer));
    opts.onDone && opts.onDone(pct, Q);
    const byLesson = {};
    Q.forEach(q => { const b = byLesson[q.code] ||= {r: 0, n: 0}; b.n++; if (q.picked === q.answer) b.r++; });
    const msg = pct >= 90 ? "អស្ចារ្យណាស់! ត្រៀមខ្លួនរួចរាល់ 🏆" : pct >= 75 ? "ល្អណាស់! រៀនចំណុចខុសបន្តិចទៀត 💪" : pct >= 50 ? "មធ្យម — មើលវីដេអូឡើងវិញ ហើយធ្វើម្ដងទៀត 📖" : "ត្រូវខិតខំបន្ថែម — ចាប់ផ្ដើមពីវីដេអូមេរៀនម្ដងទៀត 🙂";
    el.innerHTML = `<div class="quiz-box"><div class="card result">
      <div class="muted">${esc(opts.title)}</div>
      <div class="score">${kh(pct)}%</div><div>ត្រូវ ${kh(right)} / ${kh(Q.length)} សំណួរ</div><p>${msg}</p>
      ${Object.keys(byLesson).length > 1 ? `<table style="margin:10px auto;border-collapse:collapse">${Object.entries(byLesson).map(([c, b]) =>
        `<tr><td style="padding:2px 12px">${esc((INDEX.find(x => x.code === c) || {}).title_km || c)}</td><td style="padding:2px 12px;font-weight:700;color:${b.r / b.n >= .8 ? "var(--ok)" : "var(--bad)"}">${kh(b.r)}/${kh(b.n)}</td></tr>`).join("")}</table>` : ""}
      <div class="btns" style="justify-content:center;display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn" id="again">↺ ធ្វើម្ដងទៀត</button>
        ${right < Q.length ? `<button class="btn bad" id="onlyWrong">ធ្វើតែសំណួរខុស (${kh(Q.length - right)})</button>` : ""}
      </div></div>
      <h3>ពិនិត្យចម្លើយ</h3>${Q.map((q, k) => `<div class="card" style="margin-bottom:10px">
        <div class="muted" style="font-size:13px">${kh(k + 1)}. ${q.picked === q.answer ? "✅" : "❌"} ${esc(q.code)}</div>
        <div style="font-weight:600">${esc(q.question)}</div>
        ${q.picked !== q.answer ? `<div style="color:var(--bad)">ចម្លើយរបស់អ្នក៖ ${q.picked == null ? "—" : esc(q.options[q.picked])}</div>` : ""}
        <div style="color:var(--ok)">ចម្លើយត្រូវ៖ ${esc(q.options[q.answer])}</div>
        <div class="explain">${esc(q.explanation)}</div></div>`).join("")}</div>`;
    $("#again").onclick = () => runQuiz(el, questions, opts);
    const ow = $("#onlyWrong"); if (ow) ow.onclick = () => runQuiz(el, Q.filter(q => q.picked !== q.answer).map(({order, picked, ...q}) => q), {...opts, timeLimit: 0});
  };
  const draw = () => {
    const q = Q[i];
    const answered = q.picked != null;
    const reveal = opts.instant && answered;
    el.innerHTML = `<div class="quiz-box">
      <div class="quiz-top"><b>${esc(opts.title)}</b>
        <span>${opts.timeLimit ? `<span class="timer" id="tm"></span> ` : ""}សំណួរ ${kh(i + 1)} / ${kh(Q.length)}</span></div>
      <div class="bar" style="margin-bottom:14px"><i style="width:${(i + 1) / Q.length * 100}%"></i></div>
      <div class="card">
        <div class="q-text">${esc(q.question)}</div>
        ${q.order.map((o, k) => {
          let cls = "";
          if (reveal) cls = o === q.answer ? "right" : o === q.picked ? "wrong" : "";
          else if (!opts.instant && o === q.picked) cls = "sel";
          return `<button class="opt ${cls}" data-o="${o}" ${reveal ? "disabled" : ""}><span class="k">${letters[k]}</span>${esc(q.options[o])}</button>`;
        }).join("")}
        ${reveal ? `<div class="explain">${q.picked === q.answer ? "✅ <b>ត្រូវហើយ!</b> " : "❌ <b>មិនត្រូវទេ។</b> "}${esc(q.explanation)}</div>` : ""}
      </div>
      <div style="display:flex;gap:8px;margin-top:12px;justify-content:space-between;flex-wrap:wrap">
        <button class="btn alt" id="qPrev" ${i === 0 ? "disabled" : ""}>‹ មុន</button>
        ${!opts.instant ? `<span class="muted">បានឆ្លើយ ${kh(Q.filter(x => x.picked != null).length)}/${kh(Q.length)}</span>` : ""}
        ${i < Q.length - 1 ? `<button class="btn" id="qNext">បន្ទាប់ ›</button>` : `<button class="btn ok" id="qDone">✔ បញ្ចប់ និងមើលពិន្ទុ</button>`}
        ${!opts.instant && i < Q.length - 1 ? `<button class="btn ok" id="qDone">✔ ប្រគល់ក្រដាស</button>` : ""}
      </div></div>`;
    el.querySelectorAll(".opt").forEach(b => b.onclick = () => { q.picked = +b.dataset.o; draw(); });
    $("#qPrev").onclick = () => { i--; draw(); };
    const n = $("#qNext"); if (n) n.onclick = () => { i++; draw(); };
    const d = $("#qDone"); if (d) d.onclick = () => {
      const un = Q.filter(x => x.picked == null).length;
      if (un && !confirm(`នៅមាន ${un} សំណួរមិនទាន់ឆ្លើយ។ បញ្ចប់ឬ?`)) return;
      finish();
    };
    paintTimer();
  };
  const paintTimer = () => { const t = $("#tm"); if (t) t.textContent = `⏱ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`; };
  if (opts.timeLimit) timer = setInterval(() => { left--; paintTimer(); if (left <= 0) { alert("អស់ម៉ោងហើយ!"); finish(); } }, 1000);
  const prevCleanup = cleanup;
  cleanup = () => { clearInterval(timer); prevCleanup && prevCleanup(); };
  draw();
}

/* ---------- mock exam ---------- */
async function showExam() {
  app.innerHTML = `<div class="card empty">កំពុងរៀបចំវិញ្ញាសា...</div>`;
  const all = await loadAll();
  const pool = all.flatMap(L => L.quiz.map((q, k) => ({...q, code: L.code, idx: k})));
  const last = P.exams.slice(-5).reverse();
  app.innerHTML = `<div class="card" style="max-width:820px;margin:0 auto">
    <h2>📝 ប្រឡងសាកល្បង (ដូចប្រឡងពិត)</h2>
    <p>ជ្រើសរើសសំណួរចៃដន្យពីមេរៀនទាំងអស់។ ក្នុងរបៀបប្រឡង មិនបង្ហាញចម្លើយរហូតដល់អ្នកប្រគល់ក្រដាស។ សំណួរខុសនឹងត្រូវរក្សាទុកក្នុង “សំណួរដែលខុស”។</p>
    <div class="toolbar">
      <label>ចំនួនសំណួរ <select id="n">${[30, 50, 80, 120].map(n => `<option ${n === 50 ? "selected" : ""}>${n}</option>`).join("")}<option value="${pool.length}">ទាំងអស់ (${pool.length})</option></select></label>
      <label>ពេលវេលា <select id="tl"><option value="0">គ្មានកំណត់</option><option value="45">៤៥ នាទី</option><option value="60" selected>៦០ នាទី</option><option value="90">៩០ នាទី</option></select></label>
      <label>មេរៀន <select id="grp"><option value="0">ទាំងអស់</option><option value="1">ក្រុមទី១</option><option value="2">ក្រុមទី២</option><option value="3">ក្រុមទី៣</option></select></label>
      <button class="btn ok" id="go">▶ ចាប់ផ្ដើមប្រឡង</button>
    </div>
    ${last.length ? `<h3>លទ្ធផលចុងក្រោយ</h3><ul>${last.map(x => `<li>${esc(x.date)} — <b>${kh(x.pct)}%</b> (${kh(x.n)} សំណួរ)</li>`).join("")}</ul>` : ""}
  </div>`;
  $("#go").onclick = () => {
    const g = +$("#grp").value;
    const src = g ? pool.filter(q => (INDEX.find(l => l.code === q.code) || {}).group === g) : pool;
    // balanced pick: round-robin across lessons so every lesson is examined
    const by = {}; shuffle(src).forEach(q => (by[q.code] ||= []).push(q));
    const n = Math.min(+$("#n").value, src.length), picked = [];
    while (picked.length < n) for (const c of Object.keys(by)) { if (by[c].length && picked.length < n) picked.push(by[c].pop()); }
    runQuiz(app, shuffle(picked), {title: "ប្រឡងសាកល្បង", instant: false, timeLimit: +$("#tl").value * 60,
      onDone: pct => { P.exams.push({date: new Date().toLocaleString(), pct, n}); save(); }});
  };
}

/* ---------- wrong-answer review ---------- */
async function showReview() {
  app.innerHTML = `<div class="card empty">កំពុងផ្ទុក...</div>`;
  const codes = Object.keys(P.wrong);
  if (!codes.length) { app.innerHTML = `<div class="card empty">🎉 មិនមានសំណួរខុសទេ! ធ្វើសំណួរមេរៀន ឬប្រឡងសាកល្បង ហើយសំណួរដែលខុសនឹងមកនៅទីនេះ។</div>`; return; }
  const Ls = await Promise.all(codes.map(c => loadLesson(c).catch(() => null)));
  const qs = [];
  Ls.forEach((L, k) => L && P.wrong[codes[k]].forEach(i => L.quiz[i] && qs.push({...L.quiz[i], code: L.code, idx: i})));
  runQuiz(app, shuffle(qs), {title: "🔁 រៀនសំណួរដែលធ្លាប់ខុស", instant: true});
}

/* ---------- revision notes ---------- */
function renderNotes(el, Ls) {
  el.innerHTML = `<div class="toolbar no-print"><button class="btn" onclick="print()">🖨 បោះពុម្ព</button>
    <span class="muted">អានចំណុចទាំងនេះ ម្ដងទៀតមុនថ្ងៃប្រឡង — គ្រប់អត្រា កាលកំណត់ និងទោសទណ្ឌ។</span></div>` +
    Ls.map(L => `<div class="card notes-group"><h3>${esc(L.code)} — ${esc(L.title_km)}</h3>
      <ol class="notes-list">${(L.key_points || []).map(k => `<li>${esc(k)}</li>`).join("")}</ol></div>`).join("");
}
async function showAllNotes() {
  app.innerHTML = `<div class="card empty">កំពុងផ្ទុក...</div>`;
  const all = await loadAll();
  app.innerHTML = `<h2>📌 សង្ខេបចំណុចសំខាន់ទាំងអស់</h2><div id="n"></div>`;
  renderNotes($("#n"), all);
}

/* ---------- formula sheet ---------- */
function loadFormulas() {
  if (window.FORMULAS) return Promise.resolve(window.FORMULAS);
  return new Promise((ok, fail) => {
    const sc = document.createElement("script");
    sc.src = "data/formulas.js?v=" + Date.now().toString().slice(0, 7);
    sc.onload = () => ok(window.FORMULAS || []); sc.onerror = fail;
    document.head.appendChild(sc);
  });
}
async function showFormulas() {
  app.innerHTML = `<div class="card empty">កំពុងផ្ទុក...</div>`;
  let F;
  try { F = await loadFormulas(); } catch { app.innerHTML = `<div class="card empty">រកមិនឃើញ data/formulas.js</div>`; return; }
  const order = [3, 1, 2], names = {3: "ក្រុមទី៣ — ប្រឡងបញ្ចប់ (សំខាន់បំផុត)", 1: "ក្រុមទី១", 2: "ក្រុមទី២"};
  const card = L => `<section class="card f-lesson" id="f-${esc(L.code)}"><h3>${esc(L.code)} — ${esc(L.title)}</h3>${L.items.map(it => `
      <div class="f-item"><div class="f-title">${esc(it.t)}</div>
        <div class="f-box">${it.f.map(x => `<div class="f-line">${esc(x)}</div>`).join("")}</div>
        ${it.how ? `<div class="f-how">🔎 <b>ពេលឃើញសំណួរ៖</b> ${esc(it.how)}</div>` : ""}
        ${(it.steps || []).length ? `<div class="f-steps"><b>📋 ជំហានដោះស្រាយ៖</b><ol>${it.steps.map(x => `<li>${esc(x)}</li>`).join("")}</ol></div>` : ""}
        ${(it.n || []).length ? `<ul class="f-notes">${it.n.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
        ${(it.ex || []).length ? `<div class="f-ex"><b>✏️ ឧទាហរណ៍៖</b>${it.ex.map(x => `<div>${esc(x)}</div>`).join("")}</div>` : ""}
        ${it.trap ? `<div class="f-trap">⚠️ ${esc(it.trap)}</div>` : ""}
      </div>`).join("")}</section>`;
  app.innerHTML = `<div class="toolbar no-print"><h2 style="margin:0">🧮 រូបមន្តគណនាទាំងអស់</h2>
      <button class="btn" onclick="print()">🖨 បោះពុម្ព</button></div>
    <div class="f-jump no-print">${order.map(g => F.filter(L => L.group === g).map(L => `<a href="#/formulas" data-j="f-${esc(L.code)}" class="pill ${g === 3 ? "good" : ""}">${esc(L.code)}</a>`).join("")).join("")}</div>
    <p class="muted">រូបមន្ត អត្រា និងឧទាហរណ៍ទាំងអស់ ដកស្រង់ពីស្លាយមេរៀន និងលំហាត់ដែលបានផ្ទៀងផ្ទាត់។ ចាប់ផ្តើមពីក្រុមទី៣ (VAT113 • VATEC • INTT115)។</p>
    <div class="card f-guide"><b>✍️ របៀបសរសេរចម្លើយលំហាត់គណនា ឲ្យបានពិន្ទុពេញ (ប្រើគ្រប់លំហាត់)</b><ol>
      <li><b>សរសេរទិន្នន័យ</b> ដែលសំណួរឲ្យ (ជាបញ្ជីខ្លីៗ)</li>
      <li><b>កំណត់ប្រភេទ</b> — ឧ. B2C ឬ B2B • ជាប់អាករ / 0% / មិនជាប់ • ធ្វេសប្រហែស ឬធ្ងន់ធ្ងរ • ថ្នាក់អ្នកជាប់ពន្ធ</li>
      <li><b>សរសេរច្បាប់/អត្រា</b> (ឧ. «មាត្រា ៦៥៖ អត្រា 10%») — គ្រូឲ្យពិន្ទុលើការដកស្រង់ច្បាប់</li>
      <li><b>សរសេររូបមន្តជាពាក្យ</b> មុន (ឧ. «អតប ត្រូវបង់ = ធាតុចេញ − ធាតុចូល»)</li>
      <li><b>ជំនួសលេខ</b> ហើយគណនាម្តងមួយជំហាន (កុំរំលង)</li>
      <li><b>ចម្លើយចុងក្រោយ</b> មានឯកតា (រៀល/ដុល្លារ) + អ្នកណាបង់ + ថ្ងៃកំណត់ + ទម្រង់ (បើមាន)</li>
    </ol><div class="muted">💡 រៀនតាមលំដាប់ក្នុងកាតនីមួយៗ៖ ប្រអប់ខ្មៅ (រូបមន្ត) → 🔎 ស្គាល់សំណួរ → 📋 ជំហាន → ✏️ ឧទាហរណ៍ → ⚠️ អន្ទាក់</div></div>` +
    order.map(g => `<h2 class="group-title">${names[g]}</h2>` + F.filter(L => L.group === g).map(card).join("")).join("");
  app.querySelector(".f-jump").onclick = e => { const a = e.target.closest("a[data-j]"); if (a) { e.preventDefault(); document.getElementById(a.dataset.j).scrollIntoView({behavior: "smooth"}); } };
}

/* ---------- learn from zero (group 3) ---------- */
function loadLearn() {
  if (window.LEARN) return Promise.resolve(window.LEARN);
  return new Promise((ok, fail) => {
    const sc = document.createElement("script");
    sc.src = "data/learn.js?v=" + Date.now().toString().slice(0, 7);
    sc.onload = () => ok(window.LEARN || []); sc.onerror = fail;
    document.head.appendChild(sc);
  });
}
function learnPic(p) {
  if (p.k === "flow") return `<div class="lp-flow">${p.items.map((it, i) => `${i ? '<div class="lp-arrow">➜</div>' : ""}<div class="lp-node"><div class="lp-emo">${esc(it[0])}</div><b>${esc(it[1])}</b><small>${esc(it[2] || "")}</small></div>`).join("")}</div>`;
  if (p.k === "vs") { const side = (x, c) => `<div class="lp-side ${c}"><div class="lp-emo">${esc(x.e)}</div><b>${esc(x.h)}</b><ul>${x.l.map(y => `<li>${esc(y)}</li>`).join("")}</ul></div>`; return `<div class="lp-vs">${side(p.a, "a")}<div class="lp-vsmid">VS</div>${side(p.b, "b")}</div>`; }
  if (p.k === "grid") return `<div class="lp-grid">${p.items.map(it => `<div class="lp-cell"><div class="lp-emo">${esc(it[0])}</div><b>${esc(it[1])}</b><small>${esc(it[2] || "")}</small></div>`).join("")}</div>`;
  if (p.k === "bar") return `<div class="lp-bar">${Array.from({length: p.n}, (_, i) => `<span class="${i >= p.n - p.hi ? "hi" : ""}"></span>`).join("")}</div><div class="lp-barleg"><span><i class="sw"></i>${esc(p.l1)}</span><span><i class="sw hi"></i>${esc(p.l2)}</span></div>`;
  if (p.k === "table") return `<div class="lp-tbl"><table><tr>${p.head.map(h => `<th>${esc(h)}</th>`).join("")}</tr>${p.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</table></div>`;
  return "";
}
async function showLearn(code) {
  app.innerHTML = `<div class="card empty">កំពុងផ្ទុក...</div>`;
  let L;
  try { L = await loadLearn(); } catch { app.innerHTML = `<div class="card empty">រកមិនឃើញ data/learn.js</div>`; return; }
  const cur = L.find(x => x.code === code) || L[0], idx = L.indexOf(cur), next = L[idx + 1];
  const ch = (c, i) => `<section class="card lp-ch" id="lp-${i}">
      <h3><span class="lp-big">${esc(c.e)}</span> ${esc(c.t)}</h3>
      <div class="lp-audio no-print">🔊 <b>ស្តាប់គ្រូពន្យល់៖</b><br><audio controls preload="none" src="audio/learn/${esc(cur.code)}/${String(i + 1).padStart(2, "0")}.mp3"></audio></div>
      <div class="lp-story">${c.story.map(x => `<p>${esc(x)}</p>`).join("")}</div>
      ${(c.pic || []).map(learnPic).join("")}
      ${(c.words || []).length ? `<div class="lp-words"><b>📖 ពាក្យត្រូវស្គាល់</b>${c.words.map(w => `<div><span>${esc(w[0])}</span> — ${esc(w[1])}</div>`).join("")}</div>` : ""}
      ${(c.f || []).length ? `<div class="f-box">${c.f.map(x => `<div class="f-line">${esc(x)}</div>`).join("")}</div>` : ""}
      ${c.ex ? `<div class="lp-ex"><b>✏️ ឧទាហរណ៍៖</b> ${esc(c.ex.q)}<ol>${c.ex.s.map(x => `<li>${esc(x)}</li>`).join("")}</ol><div class="lp-ans">✅ ចម្លើយ៖ ${esc(c.ex.a)}</div></div>` : ""}
      ${c.trap ? `<div class="f-trap">⚠️ ${esc(c.trap)}</div>` : ""}
      <div class="lp-rem">🧠 <b>ចាំមួយឃ្លា៖</b> ${esc(c.rem)}</div>
      ${c.chk ? `<details class="lp-chk"><summary>🙋 សាកល្បងខ្លួនឯង៖ ${esc(c.chk.q)} <span class="muted">(ចុចមើលចម្លើយ)</span></summary><div>✅ ${esc(c.chk.a)}</div></details>` : ""}
    </section>`;
  app.innerHTML = `<div class="toolbar no-print"><h2 style="margin:0">📖 រៀនពីសូន្យ — ពន្យល់សាមញ្ញៗ</h2>
      <button class="btn" onclick="print()">🖨 បោះពុម្ព</button></div>
    ${[3, 1, 2].filter(g => L.some(x => (x.group || 3) === g)).map(g => `<div class="lp-grp no-print"><b>${g === 3 ? "ក្រុមទី៣ (ប្រឡងបញ្ចប់)" : "ក្រុមទី" + "០១២៣"[g]}</b> ${L.filter(x => (x.group || 3) === g).map(x => `<a href="#/learn/${esc(x.code)}" class="pill ${x === cur ? "good" : ""}" title="${esc(x.title)}">${esc(x.code)}</a>`).join("")}</div>`).join("")}
    <div class="card lp-intro"><b>${esc(cur.code)} — ${esc(cur.title)}</b><p>${esc(cur.intro)}</p>
      <div class="muted">💡 អានម្តងមួយផ្នែក៖ រឿងសាមញ្ញ → រូបភាព → រូបមន្ត → ឧទាហរណ៍ → ចាំមួយឃ្លា → សាកល្បងខ្លួនឯង។ យល់ហើយ ទៅ <a href="#/formulas">🧮 រូបមន្ត</a> ដើម្បីរំលឹក។</div>
      <div class="lp-toc no-print">${cur.chapters.map((c, i) => `<a href="#/learn/${esc(cur.code)}" data-j="lp-${i}">${esc(c.e)} ${esc(c.t)}</a>`).join("")}<a href="#/learn/${esc(cur.code)}" data-j="lp-ex" class="lp-toc-ex">🏋️ លំហាត់អនុវត្ត</a></div></div>` +
    cur.chapters.map(ch).join("") +
    `<section class="card lp-ch" id="lp-ex"><h3><span class="lp-big">🏋️</span> លំហាត់អនុវត្ត — ${esc(cur.code)}</h3>
      <div class="lp-rem">💪 យល់រូបមន្តហើយ ឥឡូវសាកធ្វើលំហាត់ពិត៖ អានសំណួរ → សាកគិតលើក្រដាសសិន → ចុចមើលដំណោះស្រាយម្តងមួយជំហាន → ចុច ✅ ឬ ❌ ដើម្បីកត់ត្រា។ លំហាត់ដែលខុស ធ្វើម្តងទៀត!</div>
      <div id="lpExBox"><div class="muted">កំពុងផ្ទុកលំហាត់...</div></div></section>` +
    (next ? `<div class="toolbar no-print"><span></span><a class="btn" href="#/learn/${esc(next.code)}">មេរៀនបន្ទាប់ ➜ ${esc(next.code)}</a></div>` : "");
  loadLesson(cur.code).then(LD => { const box = document.getElementById("lpExBox"); if (box && LD.exercises && LD.exercises.length) renderExercises(box, LD); else if (box) box.innerHTML = ""; }).catch(() => { const box = document.getElementById("lpExBox"); if (box) box.innerHTML = `<div class="muted">មិនអាចផ្ទុកលំហាត់ — សូមបើកផ្ទាំង ✍️ លំហាត់ ក្នុងមេរៀន</div>`; });
  app.querySelector(".lp-toc").onclick = e => { const a = e.target.closest("a[data-j]"); if (a) { e.preventDefault(); document.getElementById(a.dataset.j).scrollIntoView({behavior: "smooth"}); } };
}

route();
})();
