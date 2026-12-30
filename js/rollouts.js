/* Rollout browser pages (rollouts-shapefilter.html, rollouts-blockstack.html). AI-generated, 2026-12-30.
   Data: data/robot_rollouts.json. Video time 0 = the paper's time axis (ShapeFilter: start of the overhead recording;
   block stacking: first policy action). Each card: lazy-loaded video that plays once when on screen, a clock in paper time,
   a "done" badge at the completion time, a Replay button, and click-to-enlarge. */
(function () {
"use strict";
const ORDER = ["NSAC+TAC-TD", "TAC-TD", "Plain DP"];
const KEY = { "NSAC+TAC-TD": "nsac_td", "TAC-TD": "td", "Plain DP": "plain" };
const ours = (p) => p.startsWith("NSAC");
const MODE = { regrasp_misaligned: "regrasped, but misaligned over the opening", lid_misaligned: "never lifted the cross off the lid",
  dropped: "dropped the cross", "table regrasp": "regrasp from the table", "direct on lid": "inserted directly from the lid" };
const SLOT = { L: "left", M: "middle", R: "right" };
const $ = (s, r = document) => r.querySelector(s);
const params = new URLSearchParams(location.search);
const setParam = (k, v) => { params.set(k, v); history.replaceState(null, "", `${location.pathname}?${params}`); };
let RATE = 1;

/* ---------- video cards ---------- */
const obs = new IntersectionObserver((es) => es.forEach((e) => {
  const v = e.target;
  if (e.isIntersecting) {
    if (!v.src) { v.src = v.dataset.src; v.playbackRate = RATE; }
    if (!v.dataset.played) { v.dataset.played = "1"; v.play().catch(() => {}); }
    else if (v.dataset.wasPlaying === "1") v.play().catch(() => {});
  } else { v.dataset.wasPlaying = v.paused || v.ended ? "0" : "1"; v.pause(); }
}), { rootMargin: "150px" });

function card(r, verb) {
  const done = r.success ? `${verb} ${r.seconds.toFixed(1)} s` : "";
  const cap = r.task === "sf" ? `${MODE[r.mode] || r.mode}` : `yellow brick starts ${SLOT[r.yellow]}${r.disputed ? " · stack completed, then knocked over by the robot (counted as success)" : ""}`;
  return `<figure class="rcard" data-sec="${r.success ? r.seconds : ""}">
    <div class="rv"><video muted playsinline preload="none" poster="${r.poster}" data-src="${r.file}"></video>
      <span class="clk">0.0 s</span>${done ? `<span class="dn">${done}</span>` : ""}
      <button type="button" class="rp" title="Replay">↻ Replay</button></div>
    <figcaption><span class="badge ${r.success ? "S" : "F"}">${r.success ? done : "failure"}</span>
      <b class="${ours(r.policy) ? "ours" : ""}">${r.policy}</b> · rollout ${r.trial}<br><span class="muted small">${cap}</span></figcaption></figure>`;
}
function wire(root) {
  root.querySelectorAll(".rcard").forEach((c) => {
    const v = $("video", c), clk = $(".clk", c), dn = $(".dn", c), sec = c.dataset.sec === "" ? null : +c.dataset.sec;
    v.addEventListener("timeupdate", () => { clk.textContent = `${v.currentTime.toFixed(1)} s`; if (dn) dn.classList.toggle("show", sec !== null && v.currentTime >= sec - 0.03); });
    v.addEventListener("ended", () => c.classList.add("ended"));
    v.addEventListener("play", () => { c.classList.remove("ended"); v.playbackRate = RATE; });
    v.addEventListener("loadedmetadata", () => { v.defaultPlaybackRate = RATE; v.playbackRate = RATE; });
    $(".rp", c).addEventListener("click", (e) => { e.stopPropagation(); if (!v.src) v.src = v.dataset.src; v.currentTime = 0; v.playbackRate = RATE; v.play().catch(() => {}); });
    v.addEventListener("click", () => enlarge(v, c));
    obs.observe(v);
  });
}
function setRate(r) { RATE = r; document.querySelectorAll(".rcard video, #lb video").forEach((v) => { v.defaultPlaybackRate = r; v.playbackRate = r; }); }
function restartAll(root) { root.querySelectorAll(".rcard video").forEach((v) => { if (!v.src) v.src = v.dataset.src; v.currentTime = 0; v.playbackRate = RATE; v.play().catch(() => {}); }); }

/* click a video: larger view with both cameras and player controls */
function enlarge(v, c) {
  let lb = $("#lb");
  if (!lb) {
    lb = document.createElement("div"); lb.id = "lb";
    lb.innerHTML = `<div class="lb-in"><button type="button" class="lb-x" title="Close">×</button><video controls muted playsinline></video><div class="lb-cap"></div></div>`;
    document.body.appendChild(lb);
    lb.addEventListener("click", (e) => { if (e.target === lb || e.target.classList.contains("lb-x")) { $("video", lb).pause(); lb.classList.remove("on"); } });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && lb.classList.contains("on")) { $("video", lb).pause(); lb.classList.remove("on"); } });
  }
  const big = $("video", lb); big.onloadedmetadata = () => { big.playbackRate = RATE; }; big.src = v.dataset.src; big.currentTime = 0; big.play().catch(() => {});
  $(".lb-cap", lb).innerHTML = $("figcaption", c).innerHTML; lb.classList.add("on"); v.pause();
}

function seg(label, opts, cur, on) {
  const id = `seg-${Math.random().toString(36).slice(2, 8)}`;
  setTimeout(() => document.getElementById(id).addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return;
    b.parentNode.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b)); on(b.dataset.v); }), 0);
  return `<span class="muted">${label}</span><div class="seg" id="${id}">${opts.map(([v, n]) => `<button type="button" data-v="${v}" class="${String(v) === String(cur) ? "on" : ""}">${n}</button>`).join("")}</div>`;
}

fetch("data/robot_rollouts.json").then((r) => r.json()).then((R) => {
  const host = $("#rollouts");
  if (host.dataset.task === "sf") sfPage(host, R.shapefilter.map((r) => ({ ...r, task: "sf" })));
  else bsPage(host, R.block_stacking.map((r) => ({ ...r, task: "bs" })));
});

/* ---------- Modified Shapefilter: batch x policy ---------- */
function sfPage(host, rows) {
  let batch = Math.min(5, Math.max(1, +params.get("batch") || 1)), cams = params.get("cams") === "both" ? "both" : "top";
  RATE = 1;
  host.innerHTML = `<div class="controls sticky-ctl">${seg("Batch:", [1, 2, 3, 4, 5].map((b) => [b, `batch ${b}`]), batch, (v) => { batch = +v; setParam("batch", v); draw(); })}
      ${seg("Speed:", [[1, "1×"], [2, "2×"]], 1, (v) => setRate(+v))}
      ${seg("Cameras:", [["top", "overhead"], ["both", "overhead + side"]], cams, (v) => { cams = v; setParam("cams", v); draw(); })}
      <button type="button" class="btn" id="rall">Restart all</button></div>
    <div id="cols"></div>`;
  $("#rall").addEventListener("click", () => restartAll(host));
  function draw() {
    const el = $("#cols", host); el.className = `cols3 ${cams === "top" ? "crop-sf" : ""}`;
    el.innerHTML = ORDER.map((p) => { const rs = rows.filter((r) => r.batch === batch && r.policy === p).sort((a, b) => a.trial - b.trial);
      const k = rs.filter((r) => r.success).length;
      return `<div class="col"><h3 class="${ours(p) ? "ours" : ""}">${p} <span class="muted small">${k}/${rs.length} succeeded</span></h3>${rs.map((r) => card(r, "inserted at")).join("")}</div>`; }).join("");
    wire(el);
  }
  draw();
}

/* ---------- Block stacking: policy, then outcome x yellow start ---------- */
function bsPage(host, rows) {
  const pk = { nsac_td: "NSAC+TAC-TD", td: "TAC-TD", plain: "Plain DP" };
  let pol = pk[params.get("policy")] || ORDER[0], cams = params.get("cams") === "scene" ? "scene" : "both";
  RATE = 2;
  const tabs = ORDER.map((p) => { const rs = rows.filter((r) => r.policy === p), k = rs.filter((r) => r.success).length;
    return `<button type="button" class="ptab ${p === pol ? "on" : ""}" data-p="${p}"><b class="${ours(p) ? "ours" : ""}">${p}</b><span class="muted small">${k}/${rs.length} succeeded</span></button>`; }).join("");
  host.innerHTML = `<div class="ptabs">${tabs}</div>
    <div class="controls sticky-ctl">${seg("Speed:", [[2, "2×"], [1, "1×"]], 2, (v) => setRate(+v))}
      ${seg("Cameras:", [["both", "scene + wrist"], ["scene", "scene"]], cams, (v) => { cams = v; setParam("cams", v); draw(); })}
      <span class="muted">Jump to:</span><a href="#g-S">successes</a><a href="#g-F">failures</a></div>
    <div id="groups"></div>`;
  host.querySelector(".ptabs").addEventListener("click", (e) => { const b = e.target.closest(".ptab"); if (!b) return;
    pol = b.dataset.p; setParam("policy", KEY[pol]); host.querySelectorAll(".ptab").forEach((x) => x.classList.toggle("on", x === b)); draw(); });
  function draw() {
    const el = $("#groups", host); el.className = cams === "scene" ? "crop-bs" : "";
    const rs = rows.filter((r) => r.policy === pol);
    el.innerHTML = [["S", "Successes", true], ["F", "Failures", false]].map(([id, name, ok]) => {
      const g = rs.filter((r) => r.success === ok);
      return `<h2 id="g-${id}" class="grp">${name} <span class="muted small">${g.length} of ${rs.length}</span></h2>` + ["L", "M", "R"].map((s) => {
        const gs = g.filter((r) => r.yellow === s).sort((a, b) => a.trial - b.trial);
        return `<h3 class="sub">Yellow brick starts ${SLOT[s]} <span class="muted small">${gs.length} of ${rs.filter((r) => r.yellow === s).length}</span></h3>`
          + (gs.length ? `<div class="rgrid ${cams === "scene" ? "g3" : "g2"}">${gs.map((r) => card(r, "stacked at")).join("")}</div>` : `<p class="muted small">none</p>`);
      }).join("");
    }).join("");
    wire(el);
  }
  draw();
}
})();
