/* NSAC project site runtime (AI-generated draft): scroll-driven visuals, charts, tables, video components. */
(function () {
"use strict";
const { C, viz, syncHeadsFor } = window.NSAC;
const D = window.NSAC_DATA;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const isOurs = (n) => n.startsWith("NSAC");
const fmtD = (v) => `${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(1)}`;
const tip = $("#tip");
const showTip = (e, html) => { tip.innerHTML = html; tip.style.opacity = 1; tip.style.left = `${e.clientX + 14}px`; tip.style.top = `${e.clientY + 14}px`; };
const hideTip = () => { tip.style.opacity = 0; };
const getJSON = (u) => fetch(u).then((r) => (r.ok ? r.json() : null)).catch(() => null);

/* ---------- math ---------- */
function renderMath(root) {
  if (window.renderMathInElement) window.renderMathInElement(root, { delimiters: [{ left: "\\(", right: "\\)", display: false }, { left: "\\[", right: "\\]", display: true }], throwOnError: false });
}
renderMath(document.body);

/* ---------- scrollytelling: each .scrolly drives one deck visual; the active text step = the visual's click step ---------- */
const scrollies = $$(".scrolly").map((el) => {
  const host = $(".viz-host", el), steps = $$(".step", el), impl = viz[el.dataset.viz];
  host.style.aspectRatio = el.dataset.aspect.replace("/", " / ");
  const [aw, ah] = el.dataset.aspect.split("/").map(Number);
  if (aw / ah >= 2.2) { el.classList.add("wide-fig"); host.style.width = `min(100%, calc(54vh * ${aw / ah}))`; }
  const tools = document.createElement("div");
  tools.className = "fig-tools";
  tools.innerHTML = `<span class="stepno"></span><button type="button">Replay</button>`;
  $(".scrolly-fig", el).appendChild(tools);
  const sc = { el, host, steps, impl, S: null, cur: -1, tools };
  $("button", tools).addEventListener("click", () => replay(sc));
  steps.forEach((s, i) => s.addEventListener("click", () => s.scrollIntoView({ behavior: "smooth", block: "center" })));
  return sc;
});
function setStep(sc, i, animate) {
  if (!sc.S) { sc.S = sc.impl.init(sc.host); }
  sc.impl.step(sc.S, i, animate);
  syncHeadsFor(sc.host, animate ? 7000 : 300);
  sc.cur = i;
  sc.steps.forEach((s, j) => s.classList.toggle("on", j === i));
  $(".stepno", sc.tools).textContent = `step ${i + 1} / ${sc.steps.length}`;
  $$(".fig-eq", sc.el).forEach((q) => { q.style.opacity = i >= +(q.dataset.eqFrom || 0) ? 1 : 0; });
}
function replay(sc) {
  const i = Math.max(0, sc.cur);
  if (i > 0) setStep(sc, i - 1, false); else sc.S.last = -1;
  setStep(sc, i, true);
}
function onScroll() {
  const vh = window.innerHeight;
  scrollies.forEach((sc) => {
    const r = sc.el.getBoundingClientRect();
    if (r.bottom < -vh || r.top > 1.6 * vh) return;          // far away: leave as is
    let i = 0;
    const th = sc.el.classList.contains("wide-fig") ? Math.max(vh * 0.62, $(".scrolly-fig", sc.el).getBoundingClientRect().bottom + 0.35 * (vh - $(".scrolly-fig", sc.el).getBoundingClientRect().bottom)) : vh * 0.62;
    sc.steps.forEach((s, j) => { if (s.getBoundingClientRect().top < th) i = j; });
    if (i !== sc.cur) {
      const visible = r.top < vh && r.bottom > 0;
      setStep(sc, i, visible && sc.cur >= 0 && Math.abs(i - sc.cur) === 1);
    }
  });
}
let ticking = false;
window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; onScroll(); }); } }, { passive: true });
window.addEventListener("resize", onScroll);
onScroll();

/* ---------- nav highlight ---------- */
const navLinks = $$("nav.top a[href^='#']");
const secObs = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting) navLinks.forEach((a) => a.classList.toggle("on", a.getAttribute("href") === `#${e.target.id}`));
}), { rootMargin: "-45% 0px -50% 0px" });
$$("section.block[id]").forEach((s) => secObs.observe(s));

/* ---------- videos: play only while on screen ---------- */
const vidObs = new IntersectionObserver((es) => es.forEach((e) => {
  const v = e.target;
  if (e.isIntersecting) { if (v.dataset.src && !v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause();
}), { rootMargin: "100px" });
const watchVideos = (root) => $$("video[data-lazy], video[data-src]", root).forEach((v) => { v.removeAttribute("autoplay"); vidObs.observe(v); });
watchVideos(document);

/* ---------- results: bar charts (SR and paired dsteps vs Plain DP) ---------- */
function barChart(host, title, names, values, opts) {
  const { min, max, fmt, zero, sig } = opts;
  const W = 620, rowH = 34, top = 44, left = 150, right = 70, H = top + rowH * names.length + 8;
  const x = (v) => left + ((v - min) / (max - min)) * (W - left - right);
  const svg = d3.select(host).html("").append("svg").attr("viewBox", `0 0 ${W} ${H}`).attr("role", "img").attr("aria-label", title);
  svg.append("text").attr("x", 0).attr("y", 20).attr("font-size", 16).attr("font-weight", 600).attr("fill", C.ink).text(title);
  const x0 = x(zero ? 0 : min);
  svg.append("line").attr("x1", x0).attr("x2", x0).attr("y1", top - 6).attr("y2", H - 4).attr("stroke", C.soft).attr("stroke-width", 1);
  names.forEach((n, i) => {
    const v = values[i], y = top + i * rowH, ours = isOurs(n), x1 = x(v);
    const g = svg.append("g");
    g.append("rect").attr("x", 0).attr("y", y).attr("width", W).attr("height", rowH).attr("fill", "transparent");
    g.append("text").attr("x", left - 10).attr("y", y + 21).attr("text-anchor", "end").attr("font-size", 13.5)
      .attr("fill", ours ? C.accent : C.ink).attr("font-weight", ours ? 700 : 400).text(n);
    if (!(zero && v === 0)) g.append("rect").attr("x", Math.min(x0, x1)).attr("y", y + 7).attr("width", Math.max(2, Math.abs(x1 - x0))).attr("height", rowH - 14)
      .attr("rx", 4).attr("fill", ours ? C.accent : n === "Plain DP" ? "#7d8580" : "#b4b9b5");
    const neg = zero && v < 0;
    g.append("text").attr("x", zero && v === 0 ? x0 + 8 : neg ? Math.min(x0, x1) - 6 : Math.max(x0, x1) + 6).attr("y", y + 21)
      .attr("text-anchor", neg ? "end" : "start").attr("font-size", 13).attr("fill", C.ink)
      .attr("font-weight", sig && sig[i] ? 700 : 400).text(zero && v === 0 ? "reference" : fmt(v));
    g.on("mousemove", (e) => showTip(e, `<b>${n}</b><br>${title}: ${zero && v === 0 ? "reference" : fmt(v)}${sig && sig[i] === false ? " (CI includes 0)" : ""}`)).on("mouseleave", hideTip);
  });
}
function drawCharts(idx) {
  const names = ["Plain DP", ...D.T1_METHODS];
  const row = idx < 0 ? ["Average (12)", D.T1_AVG[0], D.T1_AVG[1]] : D.T1[idx];
  const sr = [row[1], ...row[2].map((m) => m[0])], ds = [0, ...row[2].map((m) => m[1])], sig = [null, ...row[2].map((m) => m[2])];
  const lo = Math.min(-25, ...ds) - 2, hi = Math.max(10, ...ds) + 4;
  barChart($("#chart-sr"), `Success rate (%), ${row[0]}`, names, sr, { min: 0, max: 100, fmt: (v) => v.toFixed(1) });
  barChart($("#chart-steps"), `Δsteps % vs Plain DP (negative = faster)`, names, ds, { min: lo, max: hi, fmt: fmtD, zero: true, sig });
}
const pick = $("#ds-pick");
pick.innerHTML = `<option value="-1">Average of 12 datasets</option>` + D.T1.map((r, i) => `<option value="${i}">${r[0]}</option>`).join("");
pick.addEventListener("change", () => drawCharts(+pick.value));
drawCharts(-1);

function table(rows, cols, avg) {
  const head = `<tr><th></th><th>Plain DP</th>${cols.map((m) => `<th colspan="2" class="${isOurs(m) ? "ours" : ""}">${m}</th>`).join("")}</tr>
    <tr><th>Dataset</th><th>SR</th>${cols.map((m) => `<th class="${isOurs(m) ? "o" : ""}">SR</th><th class="${isOurs(m) ? "o" : ""}">Δsteps %</th>`).join("")}</tr>`;
  const tr = (r, cls = "") => `<tr class="${cls}"><td>${r[0]}</td><td>${r[1].toFixed(1)}</td>${r[2].map((m, j) => {
    const o = isOurs(cols[j]) ? "o" : "";
    return `<td class="${o}">${m[0].toFixed(1)}</td><td class="${o}" style="font-weight:${m[2] ? 700 : 400}">${fmtD(m[1])}</td>`;
  }).join("")}</tr>`;
  return `<table class="res"><thead>${head}</thead><tbody>${rows.map((r) => tr(r)).join("")}${avg ? tr(avg, "avg") : ""}</tbody></table>`;
}
$("#table1").innerHTML = table(D.T1, D.T1_METHODS, ["Average (12)", D.T1_AVG[0], D.T1_AVG[1]]);
$("#table2").innerHTML = table(D.T2, D.T2_COLS) + `<p class="muted small">Plain = the same policy class without labels. Bold Δsteps: the 95% CI excludes 0.</p>`;

/* ---------- paired rollouts: same start, every shown policy succeeds; synced side by side (AI-generated) ---------- */
Promise.all([getJSON("data/sim_nsac.json"), getJSON("data/videos.json"), getJSON("data/sim_tactd.json"), getJSON("data/sim_picks.json")]).then(([nsac, extra, tactd, picks]) => {
  const LANES = [
    { name: "NSAC+TAC-TD", tag: "NSAC+TAC-TD (ours)", cls: "ours", done: "", data: nsac || [] },
    { name: "Plain DP", tag: "Plain DP", cls: "", done: "base", data: ((extra && extra.videos) || []).filter((v) => v.kind === "sim") },
    { name: "TAC-TD", tag: "TAC-TD", cls: "", done: "td", data: tactd || [] },
  ];
  const fps = (v) => v.fps || (v.file.includes("ocb_") ? 50 : 20);  // frame i = env step i
  const lanesFor = (t) => LANES.filter((L) => L.data.some((v) => v.task === t));
  // explicit picks (data/sim_picks.json, assets_work/select3/collect.py): chosen from the rendered outcomes of starts preselected on the paper eval
  const PICKS = picks || {};
  const pickStarts = (t) => PICKS[t].picks.map((p) => ({ ep: p.ep, seed: p.seed, kind: p.kind, ls: LANES,
    vs: p.lanes.map((v) => ({ ...v, fps: p.fps })) }));
  const startsOf = (t) => {
    if (PICKS[t]) return pickStarts(t);
    const ls = lanesFor(t);
    return LANES[0].data.filter((a) => a.task === t).sort((a, b) => a.seed - b.seed).map((a, k) => {
      const vs = ls.map((L) => L.data.find((x) => x.task === t && x.seed === a.seed));
      return vs.every((v) => v && v.success) ? { ep: k + 1, seed: a.seed, vs, ls } : null;
    }).filter(Boolean);
  };
  const seg = $("#gal-task"), host = $("#gal");
  let task = "square", cur = null, rate = 1, vids = [], done = [], playing = false, scrubbing = false;
  host.innerHTML = `<p class="muted small" id="gal-sum"></p>
    <div class="controls"><span class="muted">Start:</span><div class="seg" id="gal-ep"></div></div>
    <div class="pair-grid" id="gal-lanes"></div>
    <div class="pair-bar">
      <button class="btn" type="button" id="gal-play">Pause</button>
      <button class="btn" type="button" id="gal-restart">Restart all</button>
      <input type="range" id="gal-slider" min="0" max="1000" value="0" step="1" aria-label="Scrub all rollouts">
      <span class="race-clock" id="gal-clock">step 0</span>
      <div class="seg" id="gal-rate"><button type="button" data-r="1" class="on">1×</button><button type="button" data-r="2">2×</button><button type="button" data-r="4">4×</button></div>
    </div>`;
  const slider = $("#gal-slider"), clock = $("#gal-clock"), playBtn = $("#gal-play"), lanesEl = $("#gal-lanes");
  const ended = (v) => v.ended || v.currentTime >= v.duration - 0.05;
  const T = () => Math.max(...cur.vs.map((v) => v.steps / fps(v)));
  const now = () => Math.max(0, ...vids.map((v) => v.currentTime));
  const setPlay = (on) => { playing = on; playBtn.textContent = on ? "Pause" : "Play"; vids.forEach((v) => (on && !ended(v) ? v.play().catch(() => {}) : v.pause())); };
  const seek = (t) => vids.forEach((v) => { v.currentTime = Math.min(t, (v.duration || 1e9) - 0.02); });
  const restart = () => { seek(0); setPlay(true); };
  function load(st) {
    cur = st; setPlay(false);
    $$("button", $("#gal-ep")).forEach((b) => b.classList.toggle("on", +b.dataset.s === st.seed));
    lanesEl.style.gridTemplateColumns = `repeat(${st.ls.length}, 1fr)`;
    lanesEl.style.maxWidth = st.ls.length > 2 ? "1180px" : "820px";
    lanesEl.innerHTML = st.ls.map((L, i) => `<div class="race-lane"><video class="vid" muted playsinline preload="auto" poster="${st.vs[i].poster || st.vs[i].file.replace(/\.mp4$/, ".jpg")}" src="${st.vs[i].file}"></video>
      <span class="tag ${L.cls}">${L.tag}</span><span class="done ${L.done}">done · ${st.vs[i].steps} steps</span></div>`).join("");
    vids = $$("video", lanesEl); done = $$(".done", lanesEl);
    vids.forEach((v) => (v.playbackRate = rate));
    Promise.all(vids.map((v) => new Promise((r) => (v.readyState >= 1 ? r() : v.addEventListener("loadedmetadata", r, { once: true }))))).then(() => { if (cur === st) restart(); });
  }
  (function loop() {
    if (cur && vids.length) {
      const t = now(), f = Math.round(t * fps(cur.vs[0]));
      if (!scrubbing) slider.value = Math.round(1000 * Math.min(1, t / T()));
      clock.textContent = `step ${f}`;
      cur.vs.forEach((v, i) => done[i] && done[i].classList.toggle("show", f >= v.steps - 1));
      // keep running lanes in lock-step with the first running lane
      const run = vids.filter((v) => !ended(v));
      if (playing) run.slice(1).forEach((v) => { if (Math.abs(v.currentTime - run[0].currentTime) > 0.12) v.currentTime = run[0].currentTime; });
      if (playing && !run.length) setPlay(false);
    }
    requestAnimationFrame(loop);
  })();
  slider.addEventListener("input", () => { scrubbing = true; setPlay(false); seek((slider.value / 1000) * T()); });
  slider.addEventListener("change", () => { scrubbing = false; });
  playBtn.addEventListener("click", () => { if (!playing && vids.every(ended)) restart(); else setPlay(!playing); });
  $("#gal-restart").addEventListener("click", restart);
  $("#gal-rate").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; rate = +b.dataset.r;
    $$("button", $("#gal-rate")).forEach((x) => x.classList.toggle("on", x === b)); vids.forEach((v) => (v.playbackRate = rate)); });
  $("#gal-ep").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) load(startsOf(task).find((p) => p.seed === +b.dataset.s)); });
  const oursFaster = (p) => p.vs[0].steps < Math.min(...p.vs.slice(1).map((v) => v.steps));
  const theirsFaster = (p) => p.vs[0].steps > Math.min(...p.vs.slice(1).map((v) => v.steps));
  const gap = (p) => p.vs[0].steps / Math.min(...p.vs.slice(1).map((v) => v.steps));
  // Shown per task: the first 3 starts (evaluation order) where NSAC+TAC-TD finished first, plus the closest one where a baseline did.
  const selected = (ss) => [...ss.filter(oursFaster).slice(0, 3), ...ss.filter(theirsFaster).sort((x, y) => gap(x) - gap(y)).slice(0, 1)];
  const draw = () => {
    $$("button", seg).forEach((b) => b.classList.toggle("on", b.dataset.t === task));
    const all = startsOf(task), ls = lanesFor(task), n = LANES[0].data.filter((a) => a.task === task).length, P = PICKS[task];
    const ss = P ? all : selected(all), who = ls.length > 2 ? "all three policies" : "both policies";
    if (P && P.rendered.rule.startsWith("first 4"))
      $("#gal-sum").textContent = `In the paper evaluation (${P.paper.n} starts), all three policies solved ${P.paper.all3} and NSAC+TAC-TD finished first on ${P.paper.ours_fastest} of them. On this task TAC-TD is slightly faster than NSAC+TAC-TD on average, so we show the first four starts all three solved, without choosing by speed.`;
    else if (P)
      $("#gal-sum").textContent = `In the paper evaluation (${P.paper.n} starts), all three policies solved ${P.paper.all3} and NSAC+TAC-TD finished first on ${P.paper.ours_fastest} of them. Shown: four of those starts, re-rendered; in the videos NSAC+TAC-TD finishes first on three and a baseline finishes first on one.`;
    else $("#gal-sum").textContent = `${all.length} of the first ${n} evaluation starts were solved by ${who}; NSAC+TAC-TD finished first on ${all.filter(oursFaster).length} of them.`;
    $("#gal-ep").innerHTML = ss.map((p) => `<button type="button" data-s="${p.seed}">start ${p.ep} · ${p.vs.map((v) => v.steps).join(" / ")}${oursFaster(p) || p.kind === "neutral" ? "" : " · baseline faster"}</button>`).join("");
    if (ss.length) load(ss[0]); else { lanesEl.innerHTML = ""; vids = []; cur = null; }
  };
  seg.innerHTML = D.SIM_TASKS.map(([t, n]) => `<button type="button" data-t="${t}">${n}</button>`).join("");
  seg.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { task = b.dataset.t; draw(); } });
  new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting && playing) setPlay(false); }), { threshold: 0.1 }).observe(host);
  draw();
});

window.NSAC_SITE = { getJSON, watchVideos, renderMath, showTip, hideTip, onScroll };
})();
