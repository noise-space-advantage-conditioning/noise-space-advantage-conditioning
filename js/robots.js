/* Robot sections: success-within-T charts, hero race and every robot rollout video (data/robot_rollouts.json). AI-generated. */
(function () {
"use strict";
const { C } = window.NSAC;
const { getJSON, showTip, hideTip, watchVideos } = window.NSAC_SITE;
const POL = [
  { name: "NSAC+TAC-TD", color: C.accent, dash: null, w: 3 },
  { name: "Plain DP", color: "#4a4f55", dash: "7 5", w: 2.4 },
  { name: "TAC-TD", color: C.time, dash: "2 4", w: 2.4 },
];

/* success-within-T step chart, shared by ShapeFilter (share of rollouts) and block stacking (count of rollouts) */
function stepChart(host, T, o) {
  if (!T || !host) return;
  const W = 760, H = 340, M = { l: 54, r: 190, t: 34, b: 44 }, TMAX = o.tmax, TMIN = o.tmin || 0;
  const n0 = T.filter((r) => r.policy === POL[0].name).length;
  const x = d3.scaleLinear().domain([TMIN, TMAX]).range([M.l, W - M.r]);
  const y = d3.scaleLinear().domain([0, o.count ? n0 : 1]).range([H - M.b, M.t]);
  const val = (k, n) => (o.count ? k : k / n);
  const svg = d3.select(host).html("").append("svg").attr("viewBox", `0 0 ${W} ${H}`).attr("role", "img").attr("aria-label", o.title);
  svg.append("text").attr("x", 0).attr("y", 16).attr("font-size", 15).attr("font-weight", 600).attr("fill", C.ink).text(o.title);
  svg.append("g").attr("transform", `translate(0,${H - M.b})`).call(d3.axisBottom(x).ticks(6).tickFormat((d) => `${d} s`)).selectAll("text").attr("font-size", 11);
  svg.append("g").attr("transform", `translate(${M.l},0)`).call(d3.axisLeft(y).ticks(5).tickValues(o.count ? d3.range(0, n0 + 1, 4) : null).tickFormat(o.count ? d3.format("d") : d3.format(".0%")).tickSize(-(W - M.l - M.r)))
    .call((g) => g.selectAll(".tick line").attr("stroke", C.rule)).call((g) => g.select(".domain").remove()).selectAll("text").attr("font-size", 11);
  svg.append("text").attr("x", (M.l + W - M.r) / 2).attr("y", H - 8).attr("text-anchor", "middle").attr("font-size", 11).attr("fill", C.soft).text(o.xlabel);
  if (o.ylabel) svg.append("text").attr("transform", `translate(14,${(M.t + H - M.b) / 2}) rotate(-90)`).attr("text-anchor", "middle").attr("font-size", 11).attr("fill", C.soft).text(o.ylabel);
  // end labels, spread apart so equal finishes don't collide
  const ends = POL.map((p, i) => {
    const ts = T.filter((r) => r.policy === p.name && r.success && r.t !== null).map((r) => r.t).sort((a, b) => a - b);
    const n = T.filter((r) => r.policy === p.name).length;
    return { p, i, ts, n, y: y(val(ts.length, n)) };
  });
  const order = ends.slice().sort((a, b) => a.y - b.y || a.i - b.i);
  order.forEach((e, k) => { e.ly = k ? Math.max(e.y, order[k - 1].ly + 32) : e.y; });
  ends.slice().reverse().forEach(({ p, i, ts, n, ly }) => {   // ours drawn last, on top
    const pts = [[TMIN, val(ts.filter((t) => t < TMIN).length, n)]];
    ts.forEach((t, k) => { if (t >= TMIN) { pts.push([t, val(k, n)]); pts.push([t, val(k + 1, n)]); } });
    pts.push([TMAX, val(ts.length, n)]);
    svg.append("path").attr("d", d3.line().x((d) => x(d[0])).y((d) => y(d[1]))(pts)).attr("fill", "none").attr("stroke", p.color)
      .attr("stroke-width", p.w).attr("stroke-dasharray", p.dash);
    const med = d3.median(ts);
    svg.append("line").attr("x1", W - M.r + 4).attr("x2", W - M.r + 22).attr("y1", ly).attr("y2", ly).attr("stroke", p.color).attr("stroke-width", p.w).attr("stroke-dasharray", p.dash);
    svg.append("text").attr("x", W - M.r + 28).attr("y", ly + 4).attr("font-size", 12.5).attr("font-weight", i === 0 ? 700 : 500).attr("fill", C.ink).text(`${p.name} ${ts.length}/${n}`);
    svg.append("text").attr("x", W - M.r + 28).attr("y", ly + 18).attr("font-size", 10.5).attr("fill", C.soft).text(`median ${med.toFixed(1)} s`);
    svg.selectAll(null).data(ts).join("circle").attr("cx", (t) => x(t)).attr("cy", (t, k) => y(val(k + 1, n))).attr("r", 7).attr("fill", "transparent")
      .on("mousemove", (e, t) => showTip(e, `<b>${p.name}</b><br>${o.verb} at ${t.toFixed(1)} s<br>${ts.filter((u) => u <= t).length} of ${n} within ${t.toFixed(1)} s`))
      .on("mouseleave", hideTip);
  });
}
getJSON("data/sf_trials.json").then((T) => stepChart(document.getElementById("chart-sf"), T,
  { tmax: 60, title: "ShapeFilter: share of 25 rollouts inserted within T seconds", xlabel: "time limit T (rollouts were stopped at about one minute)", verb: "inserted" }));
getJSON("data/bs_trials.json").then((T) => {
  if (!T) return;
  stepChart(document.getElementById("chart-bs"), T, { tmin: 20, tmax: 100, title: "Block stacking: share of 24 rollouts stacked within T seconds",
    xlabel: "time limit T, from the first policy action (rollouts capped at 120 s; no success after 96 s)", verb: "stacked" });
  const el = document.getElementById("bs-table");
  if (!el) return;
  el.innerHTML = `<table class="res" style="max-width:640px"><thead><tr><th>Policy</th><th>Successes</th><th>Median time to stack</th></tr></thead><tbody>${
    POL.map((p, i) => { const r = T.filter((x) => x.policy === p.name), s = r.filter((x) => x.success), med = d3.median(s.map((x) => x.t)), b = (v) => (i === 0 ? `<b>${v}</b>` : v);
      return `<tr class="${i === 0 ? "o" : ""}"><td>${i === 0 ? `<b class="ours">${p.name}</b>` : p.name}</td><td>${b(`${s.length} / ${r.length}`)}</td><td>${b(`${med.toFixed(1)} s`)}</td></tr>`; }).join("")
  }</tbody></table>`;
});

/* ---------- robot rollout videos (data/robot_rollouts.json). AI-generated, 2026-12-29. ----------
   ShapeFilter: every one of the 75 rollouts, overhead | left camera side by side (the right camera is not released).
   Block stacking: every one of the 72 rollouts, scene | wrist camera side by side, brightened for display.
   Video time 0 = the paper's time axis (ShapeFilter: start of the overhead recording; block stacking: first policy action). */
const ORDER = ["NSAC+TAC-TD", "TAC-TD", "Plain DP"];
const ours = (p) => p.startsWith("NSAC");
const MODE = { regrasp_misaligned: "regrasped, but misaligned over the opening", lid_misaligned: "never lifted the cross off the lid",
  dropped: "dropped the cross", "table regrasp": "regrasp from the table", "direct on lid": "inserted directly from the lid" };
const SLOT = { L: "left", M: "middle", R: "right" };

getJSON("data/robot_rollouts.json").then((R) => {
  if (!R) return;
  const sf = R.shapefilter || [], bs = R.block_stacking || [];
  const pick = (p, t) => sf.find((r) => r.policy === p && r.trial === t);
  const a = pick("NSAC+TAC-TD", R.hero.nsac_trial), b = pick("Plain DP", R.hero.plain_trial);
  if (a && b) raceInit(document.getElementById("hero-race"), a, b);
  const sfEl = document.getElementById("sf-clips");
  if (sfEl && sf.length) sfSection(sfEl, sf, R.sf_batches || []);
  const bsEl = document.getElementById("bs-clips");
  if (bsEl && bs.length) {
    // one highlight per policy: its clean (not disputed) success closest to that policy's median completion time (lower one on ties)
    const hi = ORDER.map((p) => { const ok = bs.filter((r) => r.policy === p && r.success).sort((x, y) => x.seconds - y.seconds);
      const med = d3.median(ok, (r) => r.seconds); return ok.filter((r) => !r.disputed).sort((x, y) => Math.abs(x.seconds - med) - Math.abs(y.seconds - med) || x.seconds - y.seconds)[0]; });
    bsEl.innerHTML = `<h3 style="font-size:1.05rem">Median-time success of each policy (scene and wrist camera, 2× speed)</h3>
      <div class="bs-row">${hi.map((r) => `<figure><div class="roll-v"><video class="vid bs-hi" muted loop playsinline preload="none" poster="${r.poster}" data-src="${r.file}"></video><span class="clk">0.0 s</span></div>
        <figcaption><span class="badge S">stacked at ${r.seconds.toFixed(1)} s</span><b class="${ours(r.policy) ? "ours" : ""}">${r.policy}</b> · rollout ${r.trial} · yellow starts ${SLOT[r.yellow]}</figcaption></figure>`).join("")}</div>
      <p class="muted small" style="text-align:center">Brightened for viewing; the policy saw darker images (fixed exposure). Clock from the policy's first action.</p>
      <p style="text-align:center"><a class="btn" href="rollouts-blockstack.html">See all 72 rollouts, by policy, outcome and start →</a></p>`;
    bsEl.querySelectorAll(".roll-v").forEach((d, i) => { const v = d.querySelector("video"), c = d.querySelector(".clk"), end = hi[i].seconds + 2;
      v.addEventListener("timeupdate", () => { if (v.currentTime > end) v.currentTime = 0; });  // loop the attempt, not the idle tail
      v.addEventListener("loadedmetadata", () => { v.defaultPlaybackRate = 2; v.playbackRate = 2; });
      v.addEventListener("play", () => { v.playbackRate = 2; });
      v.addEventListener("timeupdate", () => { c.textContent = `${v.currentTime.toFixed(1)} s`; }); });
    watchVideos(bsEl);
  }
});

/* ShapeFilter: synced side-by-side of batch-matched successes (overhead camera) + all 75 rollouts */
function sfSection(el, sf, batches) {
  const LN = { "NSAC+TAC-TD": { tag: "NSAC+TAC-TD (ours)", cls: "ours", done: "" }, "Plain DP": { tag: "Plain DP", cls: "", done: "base" }, "TAC-TD": { tag: "TAC-TD", cls: "", done: "td" } };
  el.innerHTML = `<div class="controls" style="justify-content:center"><b>Side by side: same box placement</b><a class="btn" href="rollouts-shapefilter.html" style="margin-left:8px">See all 75 rollouts, by batch →</a></div>
    <div id="sf-side">
      <p class="muted small" style="text-align:center;max-width:820px;margin:0 auto">The 25 rollouts per policy were run in 5 batches; within a batch the box was placed in the same spot for all three policies.
        For each batch we show each policy's median-time success from that batch, overhead camera, real time, in sync.</p>
      <div class="controls"><span class="muted">Batch:</span><div class="seg" id="sf-batch"></div></div>
      <div class="pair-grid" id="sf-lanes" style="max-width:1180px"></div>
      <div class="pair-bar" style="max-width:1180px">
        <button class="btn" type="button" id="sf-play">Pause</button><button class="btn" type="button" id="sf-restart">Restart all</button>
        <input type="range" id="sf-slider" min="0" max="1000" value="0" step="1" aria-label="Scrub all three rollouts"><span class="race-clock" id="sf-clock">0.0 s</span>
      </div>
    </div>
    `;

  const lanes = el.querySelector("#sf-lanes"), slider = el.querySelector("#sf-slider"), clock = el.querySelector("#sf-clock"), playBtn = el.querySelector("#sf-play");
  let vids = [], done = [], cur = null, playing = false, scrubbing = false;
  const ended = (v) => v.ended || v.currentTime >= v.duration - 0.05;
  const T = () => Math.max(...vids.map((v) => v.duration || 0), 1);
  const setPlay = (on) => { playing = on; playBtn.textContent = on ? "Pause" : "Play"; vids.forEach((v) => (on && !ended(v) ? v.play().catch(() => {}) : v.pause())); };
  const seek = (t) => vids.forEach((v) => { v.currentTime = Math.min(t, (v.duration || 1e9) - 0.02); });
  const restart = () => { seek(0); setPlay(true); };
  const row = (p, t) => sf.find((r) => r.policy === p && r.trial === t);
  function load(tr) {
    cur = tr; setPlay(false);
    el.querySelectorAll("#sf-batch button").forEach((b) => b.classList.toggle("on", +b.dataset.b === tr.batch));
    lanes.style.gridTemplateColumns = `repeat(${tr.clips.length}, 1fr)`;
    lanes.innerHTML = tr.clips.map((c) => { const L = LN[c.policy], r = row(c.policy, c.trial);
      return `<figure style="margin:0"><div class="race-lane"><video class="vid cropL" muted playsinline preload="auto" poster="${r.poster}" src="${r.file}"></video>
        <span class="tag ${L.cls}">${L.tag}</span><span class="done ${L.done}">inserted ${r.seconds.toFixed(1)} s</span></div>
        <figcaption class="muted small">rollout ${r.trial} · ${MODE[r.mode] || r.mode}</figcaption></figure>`; }).join("");
    vids = Array.from(lanes.querySelectorAll("video")); done = Array.from(lanes.querySelectorAll(".done"));
    Promise.all(vids.map((v) => new Promise((res) => (v.readyState >= 1 ? res() : v.addEventListener("loadedmetadata", res, { once: true }))))).then(() => { if (cur === tr) restart(); });
  }
  (function loop() {
    if (cur && vids.length) {
      const t = Math.max(...vids.map((v) => v.currentTime));
      if (!scrubbing) slider.value = Math.round(1000 * Math.min(1, t / T()));
      clock.textContent = `${t.toFixed(1)} s`;
      cur.clips.forEach((c, i) => done[i] && done[i].classList.toggle("show", vids[i].currentTime >= row(c.policy, c.trial).seconds - 0.03));
      const run = vids.filter((v) => !ended(v));
      if (playing) run.slice(1).forEach((v) => { if (Math.abs(v.currentTime - run[0].currentTime) > 0.12) v.currentTime = run[0].currentTime; });
      if (playing && !run.length) setPlay(false);
    }
    requestAnimationFrame(loop);
  })();
  slider.addEventListener("input", () => { scrubbing = true; setPlay(false); seek((slider.value / 1000) * T()); });
  slider.addEventListener("change", () => { scrubbing = false; });
  playBtn.addEventListener("click", () => { if (!playing && vids.every(ended)) restart(); else setPlay(!playing); });
  el.querySelector("#sf-restart").addEventListener("click", restart);
  const bseg = el.querySelector("#sf-batch");
  bseg.innerHTML = batches.map((tr) => `<button type="button" data-b="${tr.batch}">batch ${tr.batch} · ${tr.clips.map((c) => row(c.policy, c.trial).seconds.toFixed(1)).join(" / ")} s</button>`).join("");
  bseg.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) load(batches.find((t) => t.batch === +b.dataset.b)); });

  new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting && playing) setPlay(false); }), { threshold: 0.1 }).observe(lanes);
  if (batches.length) load(batches[0]);
}

function raceInit(host, a, b) {
  host.innerHTML = `<div class="race-grid">
    <div class="race-lane"><video class="vid cropL" muted playsinline preload="auto" src="${a.file}" poster="${a.poster}"></video>
      <span class="tag ours">NSAC+TAC-TD (ours)</span><span class="done">inserted ${a.seconds.toFixed(1)} s</span>
      <div class="callout">Task completed faster as proficient reorientation behavior prioritized despite other behaviors in training data</div></div>
    <div class="race-lane"><video class="vid cropL" muted playsinline preload="auto" src="${b.file}" poster="${b.poster}"></video>
      <span class="tag">Plain DP</span><span class="done base">inserted ${b.seconds.toFixed(1)} s</span>
      <div class="callout base">Slow task completion due to presence of sub-optimal behaviors in training data</div></div></div>
    <div class="race-bar"><button class="btn" type="button">Replay</button><span class="race-clock">0.0 s</span>
      <span class="muted small">Extended ShapeFilter task using Franka arm and Tesollo hand: reorient the cross and insert it into the box</span></div>`;
  const vids = Array.from(host.querySelectorAll("video")), done = host.querySelectorAll(".done"), clock = host.querySelector(".race-clock");
  // callouts appear when NSAC+TAC-TD has finished reorienting the cross on the table and lifts it (~10.3 s in its clip),
  // while Plain DP is still regrasping on the table (it lifts at ~13.5 s). Times read off 0.5 s frame sheets (build/hero_frames/).
  const FLIP_T = 10.3, callouts = host.querySelectorAll(".callout");
  const secs = [a.seconds, b.seconds];
  const start = () => { vids.forEach((v) => { v.currentTime = 0; v.play().catch(() => {}); }); done.forEach((d) => d.classList.remove("show")); };
  host.querySelector("button").addEventListener("click", start);
  (function loop() {
    const t = Math.max(...vids.map((v) => v.currentTime));
    clock.textContent = `${t.toFixed(1)} s`;
    vids.forEach((v, i) => done[i].classList.toggle("show", v.currentTime >= secs[i]));
    callouts.forEach((c) => c.classList.toggle("show", vids[0].currentTime >= FLIP_T || vids[0].ended));
    requestAnimationFrame(loop);
  })();
  new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && vids[0].currentTime === 0) start(); }), { threshold: 0.5 }).observe(host);
}
})();
