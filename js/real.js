/* "The same pipeline on a real demo": a mistake-rich robomimic square demo, synced with the learned time value V_phi,
   the TD time label and the 10 noise-band labels from the exact label table the sim policies trained on. AI-generated. */
(function () {
"use strict";
const { C } = window.NSAC;
const { getJSON, showTip, hideTip } = window.NSAC_SITE;
const host = document.getElementById("real-demo");
if (!host) return;
const EVENTS = {
  14: { file: "real_square_demo_14_936steps.mp4", text: "nut slips and drops, two missed grasps, regrasp, misaligned insertions",
    ev: [[11.2, "grasp"], [12.8, "drop"], [20.3, "miss"], [23.3, "miss"], [32.2, "regrasp"], [33, "insertion attempts"], [46, "seated"]] },
  6: { file: "real_square_demo_6_1051steps.mp4", text: "two missed grasps, then ~20 s of hesitant, misaligned insertion",
    ev: [[12.0, "miss"], [15.4, "miss"], [18.6, "grasp"], [25, "hesitant insertion"], [52, "seated"]] },
  51: { file: "real_square_demo_51_771steps.mp4", text: "nut jams cocked on the peg, four push corrections",
    ev: [[10.0, "grasp"], [13.5, "jams"], [19, "release"], [26.1, "push"], [28.4, "push"], [34.6, "push"], [37.6, "push"], [38, "seated"]] },
};
getJSON("data/real_square.json").then((R) => {
  if (!R) return;
  host.innerHTML = `
  <div class="controls"><span class="muted">Demo:</span><div class="seg" id="rd-pick"></div><span class="muted small" id="rd-text"></span></div>
  <div class="rd-grid">
    <div><video class="vid" id="rd-vid" muted playsinline controls preload="metadata"></video>
      <div class="rd-now" id="rd-now"></div></div>
    <div class="rd-charts"><svg id="rd-svg"></svg><canvas id="rd-cv"></canvas><div class="rd-head" id="rd-head"></div></div>
  </div>
  <p class="muted small">Square, robomimic multi-human demo. Values and labels are the ones in the training table of our square NSAC+TAC-TD policies
    (3 critics averaged, 48 noise draws per level; noise labels use 10 bands on the 100-step DDPM schedule). Labels come from learned critics, so they are noisy frame to frame.</p>`;
  const vid = host.querySelector("#rd-vid"), svg = d3.select(host.querySelector("#rd-svg")), cv = host.querySelector("#rd-cv"), head = host.querySelector("#rd-head");
  const charts = host.querySelector(".rd-charts");
  const W = 900, M = { l: 110, r: 64 }, H1 = 190, HS = 26, HN = 150, GAP = 34, top = 24;
  const yS = top + H1 + GAP, yN = yS + HS + GAP, Htot = yN + HN + 40;
  let D = null, x = null;
  const seg = host.querySelector("#rd-pick");
  seg.innerHTML = R.demos.map((d) => `<button type="button" data-d="${d.demo}">demo ${d.demo} · ${(d.n / 20).toFixed(0)} s</button>`).join("");
  seg.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) load(+b.dataset.d); });

  function load(id) {
    D = R.demos.find((d) => d.demo === id);
    seg.querySelectorAll("button").forEach((b) => b.classList.toggle("on", +b.dataset.d === id));
    host.querySelector("#rd-text").textContent = EVENTS[id].text;
    vid.src = `assets/video/${EVENTS[id].file}`;
    vid.play().catch(() => {});
    draw();
  }
  function draw() {
    const n = D.n;
    x = d3.scaleLinear().domain([0, n - 1]).range([M.l, W - M.r]);
    svg.attr("viewBox", `0 0 ${W} ${Htot}`).html("");
    const ymax = Math.max(d3.max(D.v_steps.filter((v) => v !== null)), d3.max(D.true_steps)) * 1.05;
    const y = d3.scaleLinear().domain([0, ymax]).range([top + H1, top]);
    // events
    EVENTS[D.demo].ev.forEach(([s, lab], i) => {
      const xx = x(Math.min(n - 1, s * 20));
      svg.append("line").attr("x1", xx).attr("x2", xx).attr("y1", top - 4).attr("y2", yN + HN).attr("stroke", C.rule).attr("stroke-width", 1.2);
      svg.append("text").attr("x", xx + 3).attr("y", top - 8 + (i % 2) * 12).attr("font-size", 10.5).attr("fill", C.soft).text(lab);
    });
    // panel 1: steps to go
    svg.append("g").attr("transform", `translate(${M.l},0)`).call(d3.axisLeft(y).ticks(4).tickSize(-4)).call((g) => g.select(".domain").remove()).selectAll("text").attr("font-size", 10);
    svg.append("text").attr("x", 0).attr("y", top + 8).attr("font-size", 12).attr("font-weight", 600).attr("fill", C.timeInk).text("steps to go");
    svg.append("text").attr("x", 0).attr("y", top + 24).attr("font-size", 10.5).attr("fill", C.soft).text("V_φ(o_t), learned");
    svg.append("text").attr("x", 0).attr("y", top + 38).attr("font-size", 10.5).attr("fill", C.soft).text("- - this demo");
    const ln = d3.line().defined((d) => d !== null).x((d, i) => x(i));
    svg.append("path").attr("d", ln.y((d) => y(d))(D.true_steps)).attr("fill", "none").attr("stroke", C.soft).attr("stroke-width", 1.4).attr("stroke-dasharray", "5 4");
    svg.append("path").attr("d", ln.y((d) => y(d))(D.v_steps)).attr("fill", "none").attr("stroke", C.time).attr("stroke-width", 2);
    // labels for strips
    svg.append("text").attr("x", 0).attr("y", yS + 12).attr("font-size", 12).attr("font-weight", 600).attr("fill", C.timeInk).text("time label");
    svg.append("text").attr("x", 0).attr("y", yS + 25).attr("font-size", 10).attr("fill", C.soft).text("TD advantage ≥ 0");
    svg.append("text").attr("x", 0).attr("y", yN + 12).attr("font-size", 12).attr("font-weight", 600).attr("fill", C.noise).text("noise labels");
    svg.append("text").attr("x", 0).attr("y", yN + 26).attr("font-size", 10).attr("fill", C.soft).text("one row per band");
    svg.append("text").attr("x", W - M.r + 6).attr("y", yN + 9).attr("font-size", 9.5).attr("fill", C.soft).text("high noise");
    svg.append("text").attr("x", W - M.r + 6).attr("y", yN + HN - 2).attr("font-size", 9.5).attr("fill", C.soft).text("low noise");
    svg.append("text").attr("x", (M.l + W - M.r) / 2).attr("y", yN + HN + 30).attr("text-anchor", "middle").attr("font-size", 11).attr("fill", C.soft).text("environment step (20 per second) · click to seek");
    svg.append("g").attr("transform", `translate(0,${yN + HN})`).call(d3.axisBottom(x).ticks(8).tickSize(3)).selectAll("text").attr("font-size", 10);
    // strips on a canvas laid over the svg (cells are 1 frame wide)
    const rect = charts.getBoundingClientRect(), sc = rect.width / W, dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(rect.width * dpr); cv.height = Math.round(Htot * sc * dpr);
    cv.style.width = `${rect.width}px`; cv.style.height = `${Htot * sc}px`;
    const g = cv.getContext("2d"); g.setTransform(sc * dpr, 0, 0, sc * dpr, 0, 0); g.clearRect(0, 0, W, Htot);
    const cw = (W - M.l - M.r) / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = D.adv_td[i] === null ? C.rule : D.adv_td[i] >= 0 ? C.good : C.bad; g.globalAlpha = 0.85; g.fillRect(x(i) - cw / 2, yS, cw + 0.4, HS);
      for (let b = 0; b < 10; b++) {
        g.fillStyle = !D.noise_bits[i] ? C.rule : D.noise_bits[i][b] ? C.good : C.bad; g.globalAlpha = 0.8;
        g.fillRect(x(i) - cw / 2, yN + (9 - b) * (HN / 10), cw + 0.4, HN / 10 - 1);
      }
    }
    g.globalAlpha = 1;
    head.style.height = `${(yN + HN - top + 4) * sc}px`; head.style.top = `${(top - 4) * sc}px`;
    tick();
  }
  const frameAt = (clientX) => { const r = charts.getBoundingClientRect(); return Math.max(0, Math.min(D.n - 1, Math.round(x.invert((clientX - r.left) * (W / r.width))))); };
  const last = (arr, f) => { while (f > 0 && (arr[f] === null || arr[f] === undefined)) f--; return arr[f]; };
  function now(f) {
    const bits = last(D.noise_bits, f), good = last(D.adv_td, f) >= 0;
    host.querySelector("#rd-now").innerHTML =
      `<span>t = ${(f / 20).toFixed(1)} s · step ${f}</span>
       <span>predicted steps to go <b>${last(D.v_steps, f).toFixed(0)}</b> (actual ${D.true_steps[f]})</span>
       <span>time label <b class="${good ? "c-good" : "c-bad"}">${good ? "good" : "bad"}</b> · noise labels
       <span class="bits">${bits.slice().reverse().map((b) => `<i class="${b ? "g" : "b"}"></i>`).join("")}</span><span class="muted small">high → low noise</span></span>`;
  }
  function tick() {
    if (!D) return;
    const f = Math.max(0, Math.min(D.n - 1, Math.round(vid.currentTime * 20)));
    const r = charts.getBoundingClientRect();
    head.style.left = `${x(f) * (r.width / W)}px`;
    now(f);
  }
  vid.addEventListener("timeupdate", tick);
  (function loop() { if (!vid.paused) tick(); requestAnimationFrame(loop); })();
  charts.addEventListener("click", (e) => { vid.currentTime = frameAt(e.clientX) / 20; tick(); });
  charts.addEventListener("mousemove", (e) => {
    const f = frameAt(e.clientX);
    showTip(e, `t = ${(f / 20).toFixed(1)} s<br>V_φ: ${last(D.v_steps, f).toFixed(0)} steps to go<br>TD advantage: ${last(D.adv_td, f).toFixed(1)} steps<br>noise bands good: ${last(D.noise_bits, f).reduce((a, b) => a + b, 0)} / 10`);
  });
  charts.addEventListener("mouseleave", hideTip);
  window.addEventListener("resize", () => D && draw());
  // play only when visible
  new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? vid.play().catch(() => {}) : vid.pause())), { threshold: 0.2 }).observe(vid);
  load(R.demos[0].demo);
});
})();
