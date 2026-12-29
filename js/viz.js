/* NSAC project site: visuals ported from the talk deck (open-slide/slides/nsac-talk/index.tsx).
   Each visual has init(host) -> state and step(state, i, animate). d3 and katex are globals (vendored). */
(function () {
"use strict";
const d3 = window.d3, katex = window.katex;
const C = {
  ink: "#1b1d1c", soft: "#5e6662", rule: "#e2ded5", bg: "#fbfaf7", bgSoft: "#f1efe9",
  accent: "#1f6f5c", accentSoft: "#e1efea", noise: "#7a4fb5", time: "#2a8fd0", timeInk: "#2b77b5",
  good: "#1b9e77", goodInk: "#15805f", bad: "#b83a30", warn: "#c98a12"
};
const inkOf = (c) => (c === C.time ? C.timeInk : c === C.good ? C.goodInk : c);
const HEADS = /* @__PURE__ */ new WeakMap();
function syncHeads(root) {
  if (!root) return;
  root.querySelectorAll("svg path").forEach((el) => {
    const p = el;
    if (p.getAttribute("data-head") === "1") return;
    let h = HEADS.get(p);
    const want = !!p.getAttribute("marker-end");
    if (!want) {
      if (h) h.setAttribute("display", "none");
      return;
    }
    if (!h) {
      h = document.createElementNS("http://www.w3.org/2000/svg", "path");
      h.setAttribute("data-head", "1");
      p.parentNode?.insertBefore(h, p.nextSibling);
      HEADS.set(p, h);
    }
    let len = 0;
    try {
      len = p.getTotalLength();
    } catch {
      len = 0;
    }
    if (!(len > 0.5)) {
      h.setAttribute("display", "none");
      return;
    }
    const e = p.getPointAtLength(len), b = p.getPointAtLength(Math.max(0, len - 2));
    const sw = parseFloat(p.getAttribute("stroke-width") || "2.5");
    const L = Math.max(11, 4.6 * sw), Wd = 0.42 * L;
    let dx = e.x - b.x, dy = e.y - b.y;
    const n = Math.hypot(dx, dy) || 1;
    dx /= n;
    dy /= n;
    const tx = e.x + dx * 0.15 * L, ty = e.y + dy * 0.15 * L, bx = tx - dx * L, by = ty - dy * L;
    h.setAttribute("d", `M${tx},${ty} L${bx - dy * Wd},${by + dx * Wd} L${bx + dx * 0.25 * L},${by + dy * 0.25 * L} L${bx + dy * Wd},${by - dx * Wd} Z`);
    h.setAttribute("fill", p.getAttribute("stroke") || "#000");
    h.removeAttribute("display");
    const op = p.getAttribute("opacity");
    if (op !== null) h.setAttribute("opacity", op);
    else h.removeAttribute("opacity");
  });
}
function syncHeadsFor(root, ms) {
  syncHeads(root);
  if (typeof requestAnimationFrame === "undefined") return;
  const t0 = performance.now();
  const tick = () => {
    syncHeads(root);
    if (performance.now() - t0 < ms) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

const toy = (() => {
  const W = 1160, H = 545;
  const L = 150, STRIDE = 75;
  const TILE = { x0: 40, y0: 52, w: 72, h: 62, gap: 8, cols: 14, scale: 0.4 };
  const DEMO_A = [[95, 478], [1080, 478]];
  const DEMO_B = [[95, 432], [250, 432], [380, 418], [500, 352], [610, 300], [730, 296], [840, 342], [940, 412], [1010, 432], [1080, 432]];
  const ROLLOUT = [[95, 455], [240, 455], [360, 438], [470, 388], [570, 352], [670, 352], [770, 392], [880, 446], [980, 455], [1080, 455]];
  const ROLLOUT_RL = [[95, 455], [260, 453], [390, 436], [500, 418], [610, 414], [720, 426], [850, 448], [980, 455], [1080, 455]];
  const WEIGHT = { ok: 1, recovery: 0.4, mistake: 0.1 };
  const line = d3.line().curve(d3.curveCatmullRom.alpha(0.5));
  let uidCounter = 0;
  function chunksOf(pathNode, demo) {
    const total = pathNode.getTotalLength(), out = [];
    for (let s = 0; s + L <= total + 0.5; s += STRIDE) {
      const p0 = pathNode.getPointAtLength(s), pts = [];
      for (let d = 0; d <= L; d += 6) {
        const p = pathNode.getPointAtLength(Math.min(total, s + d));
        pts.push([p.x - p0.x, p.y - p0.y]);
      }
      const dy = pts[pts.length - 1][1];
      const kind = demo === "B" && dy < -30 ? "mistake" : demo === "B" && dy > 30 ? "recovery" : "ok";
      out.push({ demo, s, x: p0.x, y: p0.y, pts, kind, w: WEIGHT[kind] });
    }
    return out;
  }
  function build(host) {
    const uid = `toy${++uidCounter}`;
    host.innerHTML = "";
    const svg = d3.select(host).append("svg").attr("viewBox", `0 0 ${W} ${H}`).style("width", "100%").style("height", "100%").style("overflow", "visible");
    const zones = svg.append("g");
    [[60, "start"], [1050, "goal"]].forEach(([x, label]) => {
      zones.append("rect").attr("x", x).attr("y", 400).attr("width", 70).attr("height", 105).attr("rx", 12).attr("fill", C.bgSoft).attr("stroke", C.rule).attr("stroke-width", 1.5);
      zones.append("text").attr("x", x + 35).attr("y", 528).attr("text-anchor", "middle").attr("font-size", 18).attr("fill", C.soft).text(label);
    });
    const demos = svg.append("g");
    const pa = demos.append("path").attr("d", line(DEMO_A)).attr("fill", "none").attr("stroke", C.ink).attr("stroke-width", 4).attr("stroke-linecap", "round");
    const pb = demos.append("path").attr("d", line(DEMO_B)).attr("fill", "none").attr("stroke", C.ink).attr("stroke-width", 4).attr("stroke-linecap", "round");
    demos.append("text").attr("x", 160).attr("y", 506).attr("font-size", 17).attr("fill", C.soft).text("expert demo 1");
    demos.append("text").attr("x", 160).attr("y", 420).attr("font-size", 17).attr("fill", C.soft).text("expert demo 2");
    const chunks = [...chunksOf(pa.node(), "A"), ...chunksOf(pb.node(), "B")];
    chunks.forEach((c, i) => {
      c.tx = TILE.x0 + i % TILE.cols * (TILE.w + TILE.gap);
      c.ty = TILE.y0 + Math.floor(i / TILE.cols) * (TILE.h + TILE.gap);
    });
    const overlay = svg.append("g").attr("opacity", 0);
    chunks.filter((c) => c.kind !== "ok").forEach((c) => overlay.append("path").attr("d", line(c.pts.map(([x, y]) => [x + c.x, y + c.y]))).attr("fill", "none").attr("stroke", c.kind === "mistake" ? C.bad : C.warn).attr("stroke-width", 7).attr("stroke-linecap", "round").attr("opacity", 0.85));
    overlay.append("text").attr("x", 470).attr("y", 300).attr("text-anchor", "end").attr("font-size", 20).attr("font-weight", 600).attr("fill", C.bad).text("mistake");
    overlay.append("text").attr("x", 905).attr("y", 345).attr("font-size", 20).attr("font-weight", 600).attr("fill", C.warn).text("recovery");
    const obs = svg.append("g").attr("opacity", 0);
    chunks.forEach((c) => obs.append("circle").attr("cx", c.x).attr("cy", c.y).attr("r", 4.5).attr("fill", C.soft));
    const win = svg.append("g").attr("opacity", 0);
    win.append("path").attr("class", "halo").attr("fill", "none").attr("stroke", C.accentSoft).attr("stroke-width", 18).attr("stroke-linecap", "round");
    win.append("path").attr("class", "seg").attr("fill", "none").attr("stroke", C.ink).attr("stroke-width", 7).attr("stroke-linecap", "round");
    win.append("circle").attr("class", "dot").attr("r", 9).attr("fill", C.ink);
    const wlabO = win.append("text").attr("font-size", 22).attr("font-style", "italic").attr("fill", C.ink);
    wlabO.append("tspan").text("o");
    wlabO.append("tspan").attr("font-size", 14).attr("dy", 5).text("t");
    const wlabA = win.append("text").attr("font-size", 22).attr("font-style", "italic").attr("fill", C.ink);
    wlabA.append("tspan").text("a");
    wlabA.append("tspan").attr("font-size", 14).attr("dy", 5).text("t:t+H");
    const tset = svg.append("g").attr("opacity", 0);
    tset.append("text").attr("x", TILE.x0).attr("y", TILE.y0 - 16).attr("font-size", 19).attr("fill", C.soft).html('training set: (<tspan font-style="italic">o</tspan><tspan font-size="13" dy="4" font-style="italic">t</tspan><tspan dy="-4">, </tspan><tspan font-style="italic">a</tspan><tspan font-size="13" dy="4" font-style="italic">t:t+H</tspan><tspan dy="-4">) pairs</tspan>');
    chunks.forEach((c) => tset.append("rect").attr("x", c.tx).attr("y", c.ty).attr("width", TILE.w).attr("height", TILE.h).attr("rx", 8).attr("fill", C.bgSoft).attr("stroke", C.rule));
    const cs = svg.append("g").selectAll("g").data(chunks).join("g").attr("opacity", 0).attr("transform", (c) => `translate(${c.x},${c.y}) scale(1)`);
    cs.append("path").attr("d", (c) => line(c.pts)).attr("fill", "none").attr("stroke", C.soft).attr("stroke-width", 3.5).attr("stroke-linecap", "round").attr("vector-effect", "non-scaling-stroke");
    cs.append("circle").attr("r", 4).attr("fill", C.soft);
    const xs = svg.append("g").attr("opacity", 0);
    chunks.filter((c) => c.kind !== "ok").forEach((c) => {
      xs.append("rect").attr("x", c.tx).attr("y", c.ty).attr("width", TILE.w).attr("height", TILE.h).attr("rx", 8).attr("fill", C.bg).attr("opacity", 0.7);
      xs.append("path").attr("d", `M${c.tx + 14},${c.ty + 12} L${c.tx + TILE.w - 14},${c.ty + TILE.h - 12} M${c.tx + TILE.w - 14},${c.ty + 12} L${c.tx + 14},${c.ty + TILE.h - 12}`).attr("stroke", C.bad).attr("stroke-width", 3.5).attr("stroke-linecap", "round");
    });
    const ws = svg.append("g").attr("opacity", 0);
    chunks.forEach((c) => ws.append("text").attr("x", c.tx + TILE.w - 6).attr("y", c.ty + TILE.h - 6).attr("text-anchor", "end").attr("font-size", 12).attr("font-family", "Menlo, monospace").attr("fill", c.kind === "mistake" ? C.bad : c.kind === "recovery" ? C.warn : C.soft).text(`w=${c.w}`));
    function rollout(points, color, label, lx, ly, dashed) {
      const id = `${uid}-${label.replace(/\W/g, "")}`;
      const g = svg.append("g").attr("opacity", 0);
      const mpath = svg.append("defs").append("mask").attr("id", id).attr("maskUnits", "userSpaceOnUse").append("path").attr("d", line(points)).attr("fill", "none").attr("stroke", "#fff").attr("stroke-width", 14);
      const path = g.append("path").attr("d", line(points)).attr("fill", "none").attr("stroke", color).attr("stroke-width", 4).attr("stroke-dasharray", dashed ? "12 9" : null).attr("stroke-linecap", "round").attr("mask", `url(#${id})`);
      const robot = g.append("circle").attr("r", 11).attr("fill", color).attr("stroke", C.bg).attr("stroke-width", 3);
      g.append("text").attr("x", lx).attr("y", ly).attr("text-anchor", "middle").attr("font-size", 19).attr("font-weight", 600).attr("fill", inkOf(color)).text(label);
      return { g, mpath, path, robot };
    }
    const roll = rollout(ROLLOUT, C.bad, "BC policy rollout", 640, 404, true);
    const rollRL = rollout(ROLLOUT_RL, C.good, "offline RL policy rollout", 560, 452, false);
    return { svg, pa, pb, chunks, cs, overlay, obs, win, wlabO, wlabA, tset, xs, ws, roll, rollRL, last: -1 };
  }
  const toTile = (c) => `translate(${c.tx + 8},${c.ty + TILE.h / 2}) scale(${TILE.scale})`;
  const toDemo = (c) => `translate(${c.x},${c.y}) scale(1)`;
  function playRollout(R, animate, dur = 2600) {
    R.g.attr("opacity", 1);
    const node = R.path.node(), len = node.getTotalLength();
    if (animate) {
      const p0 = node.getPointAtLength(0);
      R.mpath.attr("stroke-dasharray", `${len} ${len}`).attr("stroke-dashoffset", len).transition().duration(dur).ease(d3.easeSinInOut).attr("stroke-dashoffset", 0);
      R.robot.attr("transform", `translate(${p0.x},${p0.y})`).transition().duration(dur).ease(d3.easeSinInOut).attrTween("transform", () => (t) => {
        const p = node.getPointAtLength(t * len);
        return `translate(${p.x},${p.y})`;
      });
    } else {
      R.mpath.attr("stroke-dasharray", null).attr("stroke-dashoffset", 0);
      const p = node.getPointAtLength(len);
      R.robot.attr("transform", `translate(${p.x},${p.y})`);
    }
  }
  function bcState(S, i, prev, animate) {
    const set = (sel, attr, val, ms = 400) => animate ? sel.transition().duration(ms).attr(attr, val) : sel.attr(attr, val);
    [S.pa, S.pb].forEach((p) => {
      const len = p.node().getTotalLength();
      if (animate && i === 0 && prev <= 0) {
        p.attr("stroke-dasharray", `${len} ${len}`).attr("stroke-dashoffset", len).transition().duration(1300).ease(d3.easeCubicInOut).attr("stroke-dashoffset", 0).on("end", function() {
          d3.select(this).attr("stroke-dasharray", null);
        });
      } else p.attr("stroke-dasharray", null).attr("stroke-dashoffset", 0);
    });
    set(S.obs, "opacity", i >= 1 ? 1 : 0, 300);
    if (i === 1 && animate) {
      S.win.attr("opacity", 1);
      const run = (pathNode, delay, dur) => {
        const total = pathNode.getTotalLength();
        return S.win.transition().delay(delay).duration(dur).ease(d3.easeLinear).tween("slide", () => (t) => {
          const s = t * (total - L), pts = [];
          for (let k = 0; k <= L; k += 6) {
            const p = pathNode.getPointAtLength(s + k);
            pts.push([p.x, p.y]);
          }
          S.win.select(".halo").attr("d", line(pts));
          S.win.select(".seg").attr("d", line(pts));
          S.win.select(".dot").attr("cx", pts[0][0]).attr("cy", pts[0][1]);
          S.wlabO.attr("x", pts[0][0] - 10).attr("y", pts[0][1] - 18);
          const e = pts[pts.length - 1];
          S.wlabA.attr("x", e[0] - 20).attr("y", e[1] - 18);
        });
      };
      run(S.pa.node(), 0, 1800).on("end", () => run(S.pb.node(), 150, 2400));
    } else set(S.win, "opacity", 0, 200);
    set(S.tset, "opacity", i >= 2 ? 1 : 0);
    if (i >= 2) {
      if (animate && prev < 2) S.cs.attr("transform", toDemo).attr("opacity", 1).transition().delay((c, k) => 200 + k * 45).duration(900).ease(d3.easeCubicInOut).attr("transform", toTile);
      else S.cs.attr("transform", toTile).attr("opacity", 1);
    } else if (animate) S.cs.transition().duration(500).attr("transform", toDemo).attr("opacity", 0);
    else S.cs.attr("transform", toDemo).attr("opacity", 0);
    const col = (c) => i >= 3 && c.kind === "mistake" ? C.bad : i >= 3 && c.kind === "recovery" ? C.warn : C.soft;
    set(S.cs.select("path"), "stroke", col);
    set(S.cs.select("circle"), "fill", col);
    set(S.overlay, "opacity", i >= 3 ? 1 : 0);
    if (i >= 4) playRollout(S.roll, animate && prev < 4);
    else set(S.roll.g, "opacity", 0, 200);
  }
  const bc = {
    init: build,
    step(S, i, animate) {
      const prev = S.last;
      S.last = i;
      S.svg.selectAll("*").interrupt();
      bcState(S, i, prev, animate);
    }
  };
  const offline = {
    init: build,
    step(S, i, animate) {
      const prev = S.last;
      S.last = i;
      S.svg.selectAll("*").interrupt();
      bcState(S, 4, 4, false);
      const set = (sel, attr, val) => animate ? sel.transition().duration(400).attr(attr, val) : sel.attr(attr, val);
      set(S.xs, "opacity", i === 1 ? 1 : 0);
      set(S.ws, "opacity", i >= 2 ? 1 : 0);
      set(S.cs, "opacity", (c) => i >= 2 ? 0.15 + 0.85 * c.w : 1);
      set(S.roll.g, "opacity", i >= 3 ? 0.25 : 1);
      if (i >= 3) playRollout(S.rollRL, animate && prev < 3, 1700);
      else set(S.rollRL.g, "opacity", 0);
    }
  };
  /* SITE ADDITION (2026-12-18, not in the deck): advantage-conditioned BC as in pi*0.6 (TAC) on the same toy. */
  const tac = {
    init(host) {
      const S = build(host);
      const sub = (t, parts) => parts.forEach(([txt, o]) => { const sp = t.append("tspan").text(txt); if (o) Object.entries(o).forEach(([k, v]) => sp.attr(k, v)); });
      S.chunks.forEach((c) => { c.I = c.kind === "mistake" ? 0 : 1; });
      const lab = S.svg.insert("g", () => S.cs.node().parentNode).attr("opacity", 0);
      S.chunks.forEach((c) => lab.append("path").attr("d", line(c.pts.map(([x, y]) => [x + c.x, y + c.y]))).attr("fill", "none")
        .attr("stroke", c.I ? C.good : C.bad).attr("stroke-width", 8).attr("stroke-linecap", "round").attr("opacity", 0.55));
      const eq = S.svg.append("g").attr("opacity", 0);
      const e1 = eq.append("text").attr("x", 1110).attr("y", 236).attr("text-anchor", "end").attr("font-size", 22).attr("fill", C.ink);
      sub(e1, [["A", { "font-style": "italic" }], ["t", { "font-size": 14, dy: 5, "font-style": "italic" }], [" = r + V(o", { dy: -5 }], ["t+H", { "font-size": 14, dy: 5, "font-style": "italic" }],
        [") − V(o", { dy: -5 }], ["t", { "font-size": 14, dy: 5, "font-style": "italic" }], [")", { dy: -5 }]]);
      eq.append("text").attr("x", 1110).attr("y", 262).attr("text-anchor", "end").attr("font-size", 16).attr("fill", C.soft).text("did this chunk make more progress than usual?");
      const leg = eq.append("g").attr("transform", "translate(40,262)");
      [[C.good, "A ≥ 0: improving"], [C.bad, "A < 0: not improving"]].forEach(([col, t], k) => {
        leg.append("line").attr("x1", k * 210).attr("x2", k * 210 + 26).attr("y1", -6).attr("y2", -6).attr("stroke", col).attr("stroke-width", 8).attr("stroke-linecap", "round").attr("opacity", 0.7);
        leg.append("text").attr("x", k * 210 + 34).attr("y", 0).attr("font-size", 16).attr("fill", C.soft).text(t);
      });
      const il = S.svg.append("g").attr("opacity", 0);
      S.chunks.forEach((c) => {
        il.append("rect").attr("x", c.tx).attr("y", c.ty).attr("width", 72).attr("height", 62).attr("rx", 8).attr("fill", "none").attr("stroke", c.I ? C.good : C.bad).attr("stroke-width", 2.5);
        il.append("text").attr("x", c.tx + 66).attr("y", c.ty + 56).attr("text-anchor", "end").attr("font-size", 13).attr("font-family", "Menlo, monospace").attr("font-weight", 600).attr("fill", c.I ? C.goodInk : C.bad).text(`I=${c.I}`);
      });
      const cond = S.svg.append("g").attr("opacity", 0);
      const t2 = cond.append("text").attr("x", 1120).attr("y", 36).attr("text-anchor", "end").attr("font-size", 20).attr("font-weight", 600).attr("fill", C.timeInk);
      sub(t2, [["train  π", {}], ["θ", { "font-size": 13, dy: 5 }], ["(a", { dy: -5, "font-style": "italic" }], ["t:t+H", { "font-size": 13, dy: 5, "font-style": "italic" }],
        [" | o", { dy: -5, "font-style": "italic" }], ["t", { "font-size": 13, dy: 5, "font-style": "italic" }], [", I)", { dy: -5, "font-style": "italic" }]]);
      S.rollRL.g.select("text").text("advantage-conditioned rollout, I = 1");
      Object.assign(S, { lab, eq, il, cond });
      return S;
    },
    step(S, i, animate) {
      const prev = S.last;
      S.last = i;
      S.svg.selectAll("*").interrupt();
      bcState(S, 2, i === 0 ? prev : 2, animate && i === 0);
      const set = (sel, attr, val) => animate ? sel.transition().duration(450).attr(attr, val) : sel.attr(attr, val);
      set(S.lab, "opacity", i >= 1 ? 1 : 0);
      set(S.eq, "opacity", i === 1 || i === 2 ? 1 : 0);
      set(S.il, "opacity", i >= 2 ? 1 : 0);
      set(S.cs.select("path"), "stroke", (c) => i >= 2 ? (c.I ? C.good : C.bad) : C.soft);
      set(S.cs.select("circle"), "fill", (c) => i >= 2 ? (c.I ? C.good : C.bad) : C.soft);
      set(S.cond, "opacity", i >= 3 ? 1 : 0);
      set(S.lab, "opacity", i >= 4 ? 0.35 : i >= 1 ? 1 : 0);
      if (i >= 4) playRollout(S.rollRL, animate && prev < 4, 2000);
      else set(S.rollRL.g, "opacity", 0);
    }
  };
  return { bc, offline, tac };
})();
const genPolicy = (() => {
  const W = 640, H = 500;
  const line = d3.line().curve(d3.curveCatmullRom.alpha(0.5));
  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s = s * 1664525 + 1013904223 >>> 0;
      return s / 4294967296;
    };
  }
  function gauss(r) {
    let u = 0;
    while (!u) u = r();
    const v = r();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  function chunkPts2(sigma, w, h, seed) {
    const r = rng(seed), pts = [];
    for (let j = 0; j < 16; j++) {
      const u = j / 15, cx = 10 + u * (w - 20), cy = h * 0.68 - Math.sin(u * Math.PI * 0.9) * h * 0.38;
      pts.push([Math.max(4, Math.min(w - 4, cx + gauss(r) * sigma * w * 0.14)), Math.max(4, Math.min(h - 4, cy + gauss(r) * sigma * h * 0.24))]);
    }
    return pts;
  }
  return {
    init(host) {
      host.innerHTML = "";
      const groups = {};
      const svg = d3.select(host).append("svg").attr("viewBox", `0 0 ${W} ${H}`).style("position", "absolute").style("inset", 0).style("width", "100%").style("height", "100%").style("overflow", "visible");
      const ov = d3.select(host).append("div").style("position", "absolute").style("inset", 0).style("pointer-events", "none");
      const tex = (group, x, y, src, size, color) => {
        const d = ov.append("div").attr("class", "nsac-label").style("left", `${x / W * 100}%`).style("top", `${y / H * 100}%`).style("transform", "translate(-50%, -50%)").style("font-size", `${size * 1.5}px`).style("color", inkOf(color)).style("opacity", 0).html(katex.renderToString(src, { throwOnError: false }));
        (groups[group] = groups[group] || []).push(d);
      };
      const defs = svg.append("defs");
      const mid = `gp${Math.random().toString(36).slice(2, 7)}`;
      void defs;
      const arrow = (g, x1, y1, x2, y2, color, id, w = 2.5) => g.append("path").attr("d", `M${x1},${y1} L${x2},${y2}`).attr("stroke", color).attr("stroke-width", w).attr("fill", "none").attr("marker-end", `url(#${mid}-${id})`);
      const box = (g, x, y, w, h, stroke, fillc) => g.append("rect").attr("x", x).attr("y", y).attr("width", w).attr("height", h).attr("rx", 10).attr("fill", fillc || C.bg).attr("stroke", stroke).attr("stroke-width", 2);
      const frame = (g, x, y, sigma, seed, stroke) => {
        box(g, x, y, 88, 66, stroke, C.bgSoft);
        g.append("path").attr("d", line(chunkPts2(sigma, 88, 66, seed).map(([a, b]) => [a + x, b + y]))).attr("fill", "none").attr("stroke", sigma > 0 ? C.noise : C.ink).attr("stroke-width", 2.5).attr("stroke-linecap", "round").attr("stroke-linejoin", "round");
      };
      const top = svg.append("g").attr("opacity", 0);
      top.append("text").attr("x", 0).attr("y", 22).attr("font-size", 17).attr("fill", C.soft).text("direct policy (e.g. Gaussian)");
      tex("top", 22, 82, "o", 22, C.ink);
      arrow(top, 38, 82, 76, 82, C.ink, "ink");
      box(top, 80, 52, 96, 60, C.ink);
      tex("top", 128, 82, "\\pi_\\theta", 22, C.ink);
      arrow(top, 176, 82, 218, 82, C.ink, "ink");
      frame(top, 222, 49, 0, 7, C.ink);
      tex("top", 266, 132, "a", 20, C.ink);
      arrow(top, 310, 82, 352, 82, C.ink, "ink");
      box(top, 356, 52, 110, 60, C.accent);
      tex("top", 411, 82, "Q(o, a)", 20, C.ink);
      top.append("path").attr("d", "M411,113 C411,168 128,168 128,114").attr("fill", "none").attr("stroke", C.good).attr("stroke-width", 3).attr("marker-end", `url(#${mid}-good)`);
      tex("top", 270, 176, "\\nabla_a Q \\text{: one step back}", 17, C.good);
      const gen = svg.append("g").attr("opacity", 0);
      const Y = 300;
      [{ x: 0, s: 1, l: "x^K \\sim \\mathcal{N}(0, I)" }, { x: 128, s: 0.6, l: "x^{K-1}" }, { x: 296, s: 0.22, l: "x^{1}" }, { x: 424, s: 0, l: "x^0 = a" }].forEach((f, k) => {
        frame(gen, f.x, Y, f.s, 11 + k * 5, f.s > 0 ? C.noise : C.ink);
        tex("gen", f.x + 44, Y + 86, f.l, 17, f.s > 0 ? C.noise : C.ink);
      });
      tex("gen", 256, Y + 33, "\\cdots", 24, C.noise);
      [[88, 128], [216, 240], [268, 296], [384, 424]].forEach(([a, b]) => arrow(gen, a + 2, Y + 33, b - 4, Y + 33, C.noise, "noise", 2));
      tex("gen", 108, Y + 14, "\\epsilon_\\theta", 15, C.noise);
      tex("gen", 404, Y + 14, "\\epsilon_\\theta", 15, C.noise);
      const crit = svg.append("g").attr("opacity", 0);
      arrow(crit, 514, Y + 33, 530, Y + 33, C.ink, "ink", 2);
      box(crit, 534, Y + 3, 100, 60, C.accent);
      tex("crit", 584, Y + 33, "Q(o, a)", 19, C.ink);
      [0, 128, 296].forEach((x) => tex("crit", x + 44, Y - 22, "Q(o, x^k)\\,?", 15, C.bad));
      const grad = svg.append("g").attr("opacity", 0);
      grad.append("path").attr("d", `M584,${Y + 64} C584,${Y + 148} 44,${Y + 148} 44,${Y + 100}`).attr("fill", "none").attr("stroke", C.bad).attr("stroke-width", 3).attr("stroke-dasharray", "9 7").attr("marker-end", `url(#${mid}-bad)`);
      tex("grad", 314, Y + 168, "\\nabla \\text{ must flow back through all } K \\text{ denoising steps}", 17, C.bad);
      return { top, gen, crit, grad, groups };
    },
    step(S, i, animate) {
      const ms = animate ? 400 : 0;
      S.top.transition().duration(ms).attr("opacity", 1);
      S.gen.transition().duration(ms).attr("opacity", i >= 1 ? 1 : 0);
      S.crit.transition().duration(ms).attr("opacity", i >= 1 ? 1 : 0);
      S.grad.transition().duration(ms).attr("opacity", i >= 1 ? 1 : 0);
      const vis = { top: true, gen: i >= 1, crit: i >= 1, grad: i >= 1 };
      Object.entries(S.groups).forEach(([k, divs]) => divs.forEach((d) => d.style("opacity", vis[k] ? 1 : 0)));
    }
  };
})();
const curve = d3.line().curve(d3.curveCatmullRom.alpha(0.5));
function rngS(seed) {
  let s = seed >>> 0;
  return () => {
    s = s * 1664525 + 1013904223 >>> 0;
    return s / 4294967296;
  };
}
function gaussS(r) {
  let u = 0;
  while (!u) u = r();
  const v = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
function chunkPts(sigma, w, h, seed, shape = 0) {
  const r = rngS(seed), pts = [];
  for (let j = 0; j < 16; j++) {
    const u = j / 15, cx = 10 + u * (w - 20);
    const cy = shape === 1 ? h * 0.32 + Math.sin(u * Math.PI * 0.9) * h * 0.38 : shape === 2 ? h * 0.78 - u * h * 0.56 : h * 0.68 - Math.sin(u * Math.PI * 0.9) * h * 0.38;
    pts.push([Math.max(4, Math.min(w - 4, cx + gaussS(r) * sigma * w * 0.14)), Math.max(4, Math.min(h - 4, cy + gaussS(r) * sigma * h * 0.24))]);
  }
  return pts;
}
function makeStage(host, W, H) {
  host.innerHTML = "";
  const svg = d3.select(host).append("svg").attr("viewBox", `0 0 ${W} ${H}`).style("position", "absolute").style("inset", 0).style("width", "100%").style("height", "100%").style("overflow", "visible");
  const ov = d3.select(host).append("div").style("position", "absolute").style("inset", 0).style("pointer-events", "none").style("container-type", "inline-size");
  const defs = svg.append("defs");
  const mid = `m${Math.random().toString(36).slice(2, 8)}`;
  const COLS = { ink: C.ink, soft: C.soft, good: C.good, bad: C.bad, noise: C.noise, time: C.time, accent: C.accent, warn: C.warn };
  void defs;
  void COLS;
  const G = {}, T = {};
  const g = (name) => G[name] ||= svg.append("g").attr("opacity", 0);
  const tex = (name, x, y, src, size, color = C.ink, anchor = "middle") => {
    const tx = anchor === "middle" ? "-50%" : anchor === "end" ? "-100%" : "0";
    const d = ov.append("div").attr("class", "nsac-label").style("left", `${x / W * 100}%`).style("top", `${y / H * 100}%`).style("transform", `translate(${tx}, -50%)`).style("font-size", `${size / W * 100}cqw`).style("color", inkOf(color)).style("opacity", 0).html(katex.renderToString(src, { throwOnError: false }));
    (T[name] ||= []).push(d);
    return d;
  };
  const txt = (name, x, y, s, size, color = C.soft, anchor = "start", weight = 400) => g(name).append("text").attr("x", x).attr("y", y).attr("font-size", size).attr("fill", inkOf(color)).attr("text-anchor", anchor).attr("font-weight", weight).text(s);
  const arrow = (name, d, key = "ink", w = 2.5, dash = null) => g(name).append("path").attr("d", d).attr("fill", "none").attr("stroke", COLS[key]).attr("stroke-width", w).attr("stroke-dasharray", dash).attr("marker-end", `url(#${mid}-${key})`);
  const frame = (name, x, y, w, h, sigma, seed, stroke, shape = 0, sw = 2.5) => {
    const grp = g(name);
    grp.append("rect").attr("x", x).attr("y", y).attr("width", w).attr("height", h).attr("rx", 10).attr("fill", C.bgSoft).attr("stroke", stroke).attr("stroke-width", sw);
    grp.append("path").attr("d", curve(chunkPts(sigma, w, h, seed, shape).map(([a, b]) => [a + x, b + y]))).attr("fill", "none").attr("stroke", sigma > 0 ? C.noise : C.ink).attr("stroke-width", 2.5).attr("stroke-linecap", "round").attr("stroke-linejoin", "round");
  };
  const show = (vis, animate, delays = {}) => {
    const op = (k) => vis[k] === true ? 1 : typeof vis[k] === "number" ? vis[k] : 0;
    Object.entries(G).forEach(([k, el]) => (animate ? el.transition().delay(delays[k] || 0).duration(450) : el.interrupt()).attr("opacity", op(k)));
    Object.entries(T).forEach(([k, ds]) => ds.forEach((d) => d.style("transition", animate ? `opacity .45s ${(delays[k] || 0) / 1e3}s` : "none").style("opacity", op(k))));
  };
  return { svg, g, tex, txt, arrow, frame, show, G, T, last: -1 };
}
const augMdp = (mode) => ({
  init(host) {
    const setupMode = mode === "setup";
    const W = 1260, H = setupMode ? 230 : 640, S = makeStage(host, W, H);
    const X = [230, 530, 830, 1130], Y0 = setupMode ? 110 : 300, R = [110, 255, 470];
    const tl = ["t", "t+1", "t+2", "t+3"], kl = ["K", "K-1", "1"];
    const setup = mode === "setup";
    if (setup) {
      const N = [{ x: 90, l: "o_0" }, { x: 390, l: "o_t" }, { x: 630, l: "o_{t+1}" }, { x: 870, l: "o_{t+2}" }, { x: 1170, l: "o_T" }];
      N.forEach((n) => {
        S.g("orig").append("circle").attr("cx", n.x).attr("cy", Y0).attr("r", 52).attr("fill", C.bgSoft).attr("stroke", C.ink).attr("stroke-width", 2.5);
        S.tex("orig", n.x, Y0, n.l, 30);
      });
      S.tex("orig", 240, Y0, String.raw`\cdots`, 34, C.time);
      S.tex("orig", 1020, Y0, String.raw`\cdots`, 34, C.time);
      [[146, 200], [282, 334], [906 + 18, 980], [1062, 1114]].forEach(([a, b]) => S.arrow("origArrows", `M${a},${Y0} L${b},${Y0}`, "time", 3, "7 6"));
      [[390, 630], [630, 870]].forEach(([a, b]) => S.arrow("origArrows", `M${a + 56},${Y0} L${b - 58},${Y0}`, "time", 3));
      S.tex("origArrows", 510, Y0 - 42, String.raw`a_t \sim \pi_{ref}`, 26, C.time);
      S.tex("origArrows", 510, Y0 + 46, String.raw`P(o_{t+1}\mid o_t, a_t)`, 22, C.soft);
      S.tex("origArrows", 750, Y0 + 46, String.raw`r_{t+1}`, 22, C.soft);
    }
    if (!setup) X.forEach((x, i) => {
      S.g("orig").append("circle").attr("cx", x).attr("cy", Y0).attr("r", 52).attr("fill", C.bgSoft).attr("stroke", C.ink).attr("stroke-width", 2.5);
      S.tex("orig", x, Y0, `o_{${tl[i]}}`, 30);
    });
    const ERX = 118, ERY = 44;
    const envStep = (i) => {
      const a = [X[i] + 60, R[2]], b = [X[i + 1] - 60, R[0]];
      const n = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / n, uy = (b[1] - a[1]) / n;
      const toOutline = (p, c, sx, sy) => {
        const px = (p[0] - c[0]) / ERX, py = (p[1] - c[1]) / ERY, qx = sx / ERX, qy = sy / ERY;
        const A = qx * qx + qy * qy, B = 2 * (px * qx + py * qy), Cc = px * px + py * py - 1;
        return (-B + Math.sqrt(B * B - 4 * A * Cc)) / (2 * A);
      };
      const t0 = toOutline(a, [X[i], R[2]], ux, uy) + 3, t1 = toOutline(b, [X[i + 1], R[0]], -ux, -uy) + 3;
      return `M${(a[0] + ux * t0).toFixed(1)},${(a[1] + uy * t0).toFixed(1)} L${(b[0] - ux * t1).toFixed(1)},${(b[1] - uy * t1).toFixed(1)}`;
    };
    S.links = [];
    if (mode === "build") X.slice(0, 3).forEach((x, i) => S.links.push({
      p: S.arrow("links", `M${x + 56},${Y0} L${X[i + 1] - 58},${Y0}`, "time", 3),
      h: `M${x + 56},${Y0} L${X[i + 1] - 58},${Y0}`,
      d: envStep(i)
    }));
    if (!setup) {
      S.tex("origArrows", (X[0] + X[1]) / 2, Y0 - 42, setup ? String.raw`a_t \sim \pi_{ref}` : String.raw`a_t \sim \pi`, 26, C.time);
      S.tex("origArrows", (X[0] + X[1]) / 2, Y0 + 46, String.raw`P(o_{t+1}\mid o_t, a_t)`, 22, C.soft);
      S.tex("origArrows", (X[1] + X[2]) / 2, Y0 + 46, String.raw`r_{t+1}`, 22, C.soft);
    }
    const bub = S.g("bub");
    S.bubbles = [];
    X.forEach((x, i) => R.forEach((y, r) => {
      const e = bub.append("ellipse").attr("cx", x).attr("cy", y).attr("rx", 118).attr("ry", 44).attr("fill", C.bgSoft).attr("stroke", C.noise).attr("stroke-width", 2.5);
      S.bubbles.push({ e, y });
      S.tex(r === 2 ? "bubLabB" : "bubLab", x, y, String.raw`(o_{${tl[i]}},\, x_{${tl[i]}}^{${kl[r]}},\, ${kl[r]})`, 21);
      if (r === 2) S.tex("bottomHi", x, y, String.raw`(\textcolor{${C.time}}{\boldsymbol{o_{${tl[i]}}}},\, x_{${tl[i]}}^{${kl[r]}},\, ${kl[r]})`, 21);
    }));
    X.forEach((x) => S.tex("bubLab", x, 363, String.raw`\vdots`, 28, C.noise));
    kl.forEach((k, r) => S.tex("bubLab", 88, R[r], `k=${k}`, 22, C.noise, "end"));
    X.forEach((x) => {
      S.arrow("vert", `M${x},${R[0] + 46} L${x},${R[1] - 48}`, "noise", 2.5);
      S.arrow("vert", `M${x},${R[1] + 46} L${x},${R[2] - 48}`, "noise", 2.5, "6 6");
    });
    S.tex("vert", X[0] + 14, (R[0] + R[1]) / 2, String.raw`\text{denoise}`, 20, C.noise, "start");
    X.slice(0, 3).forEach((x, i) => S.arrow("diag", envStep(i), "time", 3));
    S.tex("legend", 300, 590, String.raw`\textcolor{${C.noise}}{\downarrow\ \text{denoising step}}\qquad \textcolor{${C.time}}{\nearrow\ \text{env step: } o_{t+1}\sim P(\cdot\mid o_t,a_t),\ x^K_{t+1}\sim\mathcal{N}(0,I)}`, 22, C.ink, "start");
    S.tex("rew", X[0] + 142, 372, String.raw`\tilde r = r_t`, 22, C.time, "start");
    S.tex("rew", X[0] - 14, (R[0] + R[1]) / 2, String.raw`\tilde r = 0`, 22, C.noise, "end");
    S.rollArrow = S.arrow("rollArrow", `M${X[0] - 120},600 L${X[3] + 120},600`, "time", 7);
    S.rollFrom = `M${X[0] - 120},600 L${X[0] - 110},600`;
    S.rollTo = `M${X[0] - 120},600 L${X[3] + 120},600`;
    S.tex("rollout", (X[0] + X[3]) / 2, 565, String.raw`\pi_{ref}\ \text{was rolled out on the time axis only (collapsed MDP)} \;\Rightarrow\; \mathcal{D}`, 24, C.time);
    X.forEach((x) => S.g("learn").append("rect").attr("x", x - 132).attr("y", 54).attr("width", 264).attr("height", 474).attr("rx", 26).attr("fill", C.noise).attr("fill-opacity", 0.06).attr("stroke", C.noise).attr("stroke-width", 3).attr("stroke-dasharray", "10 8"));
    S.Y0 = Y0;
    return S;
  },
  step(S, i, animate) {
    const prev = S.last;
    S.last = i;
    if (mode === "setup") return S.show({ orig: 1, origArrows: 1 }, animate);
    if (mode === "challenge") {
      const draw = animate && i >= 1 && prev < 1;
      S.show(
        { bub: 1, bubLab: 1, bubLabB: i < 1, bottomHi: i >= 1, vert: 1, diag: 1, rollArrow: i >= 1, rollout: i >= 1, learn: i >= 2 },
        animate,
        draw ? { rollArrow: 0, rollout: 900, bottomHi: 300, bubLabB: 300 } : {}
      );
      S.rollArrow.interrupt();
      if (draw) S.rollArrow.attr("d", S.rollFrom).transition().duration(1400).ease(d3.easeCubicInOut).attr("d", S.rollTo);
      else S.rollArrow.attr("d", S.rollTo);
      return;
    }
    S.svg.selectAll("*").interrupt();
    const morph = animate && i >= 1 && prev === 0;
    S.show(
      { orig: i === 0, origArrows: i === 0, links: 1, bub: i >= 1, bubLab: i >= 1, bubLabB: i >= 1, vert: i >= 1, legend: i >= 1, rew: i >= 1 },
      animate,
      morph ? { orig: 600, bub: 600, bubLab: 2e3, bubLabB: 2e3, vert: 2e3, legend: 4400, rew: 4600 } : {}
    );
    S.links.forEach((l) => {
      l.p.interrupt();
      if (morph) l.p.attr("d", l.h).transition().delay(2800).duration(1600).ease(d3.easeCubicInOut).attr("d", l.d);
      else if (animate && i === 0) l.p.transition().duration(700).ease(d3.easeCubicInOut).attr("d", l.h);
      else l.p.attr("d", i >= 1 ? l.d : l.h);
    });
    S.bubbles.forEach(({ e, y }) => {
      e.interrupt();
      if (morph) e.attr("cy", S.Y0).attr("rx", 52).attr("ry", 52).transition().delay(600).duration(1800).ease(d3.easeCubicInOut).attr("cy", y).attr("rx", 118).attr("ry", 44);
      else e.attr("cy", y).attr("rx", 118).attr("ry", 44);
    });
  }
});
const dpChain = {
  init(host) {
    const W = 860, H = 640, S = makeStage(host, W, H);
    const Y = 572, R = 40;
    const N = [{ x: 50, l: "o_0" }, { x: 250, l: "o_t" }, { x: 470, l: "o_{t+1}" }, { x: 660, l: "o_{t+2}" }, { x: 815, l: "o_T" }];
    S.g("timeHi").append("rect").attr("x", 4).attr("y", Y - 56).attr("width", W - 8).attr("height", 112).attr("rx", 56).attr("fill", C.time).attr("fill-opacity", 0.1).attr("stroke", C.time).attr("stroke-width", 3);
    S.tex("timeHi", 560, Y + 84, String.raw`\text{advantage } A^{\pi_{ref}}(o_t, a_t)\text{: judged along the time axis}`, 22, C.time);
    N.forEach((n) => {
      S.g("mdp").append("circle").attr("cx", n.x).attr("cy", Y).attr("r", R).attr("fill", C.bgSoft).attr("stroke", C.ink).attr("stroke-width", 2.5);
      S.tex("mdp", n.x, Y, n.l, 24);
    });
    S.tex("mdp", 148, Y, String.raw`\cdots`, 28, C.time);
    S.tex("mdp", 738, Y, String.raw`\cdots`, 28, C.time);
    [[92, 128], [168, 206], [702, 718], [758, 772]].forEach(([a, b]) => S.arrow("mdp", `M${a},${Y} L${b},${Y}`, "time", 2.5, "6 5"));
    S.arrow("mdp", `M${250 + R + 4},${Y} L${470 - R - 4},${Y}`, "time", 3);
    S.arrow("mdp", `M${470 + R + 4},${Y} L${660 - R - 4},${Y}`, "time", 3);
    const CX = 360, FW = 124, FH = 76;
    const F = [{ y: 8, s: 1, l: String.raw`x_t^K \sim \mathcal{N}(0, I)` }, { y: 110, s: 0.6, l: "x_t^{K-1}" }, { y: 250, s: 0.2, l: "x_t^{1}" }, { y: 352, s: 0, l: "x_t^0 = a_t" }];
    F.forEach((f, j) => {
      S.frame("col", CX - FW / 2, f.y, FW, FH, f.s, 90 + j, f.s > 0 ? C.noise : C.ink);
      S.tex("col", CX + FW / 2 + 30, f.y + FH / 2, f.l, 21, f.s > 0 ? C.noise : C.ink, "start");
    });
    S.tex("col", CX, 214, String.raw`\vdots`, 28, C.noise);
    [[8 + FH, 110], [110 + FH, 196], [232, 250], [250 + FH, 352]].forEach(([a, b], j) => S.arrow("col", `M${CX},${a + 4} L${CX},${b - 5}`, "noise", 2.5, j === 1 || j === 2 ? "6 5" : null));
    S.tex("col", CX + 12, 8 + FH + 14, String.raw`\epsilon_\theta`, 19, C.noise, "start");
    S.tex("col", CX + 12, 250 + FH + 14, String.raw`\epsilon_\theta`, 19, C.noise, "start");
    S.arrow("feed", `M${CX},${352 + FH + 4} L${CX},${Y - 8}`, "ink", 3);
    S.arrow("feed", `M${250},${Y - R - 4} C${250},${300} ${250},${200} ${CX - FW / 2 - 6},${150}`, "soft", 2, "5 5");
    S.tex("feed", 214, 300, String.raw`\text{conditioned on } o_t`, 19, C.soft, "end");
    S.g("dim").append("rect").attr("x", CX - FW / 2 - 16).attr("y", 0).attr("width", FW + 32).attr("height", 352 + FH + 10).attr("rx", 18).attr("fill", C.bg).attr("fill-opacity", 0.7).attr("stroke", C.soft).attr("stroke-width", 2.5).attr("stroke-dasharray", "9 7");
    return S;
  },
  step(S, i, animate) {
    S.show({ mdp: i >= 1, col: i >= 2, feed: i >= 2, timeHi: i >= 3, dim: i >= 3 }, animate);
  }
};
const noiseGrid = {
  init(host) {
    const W = 1500, H = 500, S = makeStage(host, W, H);
    const x0 = 110, x1 = 1390, Y = 250, K = 50, B = 4;
    const xk = (k) => x0 + (K - k) / K * (x1 - x0);
    S.g("bands");
    S.arrow("axis", `M${x0 - 30},${Y} L${x1 + 40},${Y}`, "soft", 2);
    S.tex("axis", x0, Y + 70, String.raw`k = K \;(\text{pure noise})`, 22, C.noise);
    S.tex("axis", x1, Y + 70, String.raw`k = 0 \;(\text{action } a_t)`, 22, C.ink);
    for (let k = K; k >= 0; k--) S.g("dense").append("circle").attr("cx", xk(k)).attr("cy", Y).attr("r", 5).attr("fill", C.noise);
    const grid = [K, 36, 22, 10, 0];
    grid.forEach((k, j) => S.frame("frames", xk(k) - 60, 40, 120, 84, k / K, 40 + j, k ? C.noise : C.ink));
    grid.forEach((k, j) => {
      S.g("grid").append("circle").attr("cx", xk(k)).attr("cy", Y).attr("r", 15).attr("fill", C.bg).attr("stroke", C.noise).attr("stroke-width", 4);
      S.tex("grid", xk(k), Y - 44, `k_${B - j}`, 24, C.noise);
    });
    grid.slice(0, B).forEach((k, j) => {
      const a = xk(k), b = xk(grid[j + 1]);
      S.g("bands").append("rect").attr("x", a).attr("y", Y - 26).attr("width", b - a).attr("height", 52).attr("fill", j % 2 ? C.accentSoft : C.bgSoft).attr("opacity", 0.9);
      S.g("ind").append("rect").attr("x", (a + b) / 2 - 62).attr("y", Y + 108).attr("width", 124).attr("height", 52).attr("rx", 10).attr("fill", C.accentSoft).attr("stroke", C.accent).attr("stroke-width", 2);
      S.tex("ind", (a + b) / 2, Y + 134, `I_${B - j}`, 26, C.accent);
    });
    S.tex("ind", 750, Y + 196, String.raw`\text{We assign all noise levels between two coarser grid points the same improvement label}`, 22, C.accent);
    S.tex("ind", 750, Y + 226, String.raw`\text{as the higher-noise end of the band.}`, 22, C.accent);
    return S;
  },
  step(S, i, animate) {
    S.show({ axis: 1, frames: 1, bands: i >= 1, dense: i >= 1 ? 0.2 : 1, grid: i >= 1, ind: i >= 2 }, animate);
  }
};
const advEst = {
  init(host) {
    const W = 1500, H = 630, S = makeStage(host, W, H);
    const FW = 150, FH = 96, LX = 200, MX = 680, YS = [24, 152, 280, 408], cy = (j) => YS[j] + FH / 2;
    const RX = 1170, RW = 170, RH = 116, RC = { at: 264, p: 84, pp: 444 };
    const seeds = [71, 72, 73, 74];
    S.g("band").append("rect").attr("x", 110).attr("y", 4).attr("width", 790).attr("height", 516).attr("rx", 22).attr("fill", C.bgSoft).attr("stroke", C.rule).attr("stroke-width", 2);
    S.g("bandHi").append("rect").attr("x", 110).attr("y", 4).attr("width", 790).attr("height", 516).attr("rx", 22).attr("fill", C.accentSoft).attr("stroke", C.accent).attr("stroke-width", 3);
    const link = (i, j) => `M${LX + FW + 6},${cy(i)} C${LX + FW + 150},${cy(i)} ${MX - 150},${cy(j)} ${MX - 8},${cy(j)}`;
    S.crossAll = [];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      S.arrow("cross", link(i, j), "soft", 1.8);
      S.crossAll.push(S.arrow("crossAll", link(i, j), "accent", 2.2));
    }
    S.draws = [];
    for (let e = 0; e < 4; e++) {
      S.draws.push(S.arrow("straight", `M${LX + FW + 6},${cy(e)} L${MX - 8},${cy(e)}`, "accent", 4));
      S.draws.push(S.arrow("outAtHi", `M${MX + FW + 6},${cy(e)} C${MX + FW + 150},${cy(e)} ${RX - 150},${RC.at} ${RX - 8},${RC.at}`, "accent", 3.5));
      S.arrow("outAt", `M${MX + FW + 6},${cy(e)} C${MX + FW + 150},${cy(e)} ${RX - 150},${RC.at} ${RX - 8},${RC.at}`, "soft", 2.2);
    }
    [[0, "p"], [1, "p"], [2, "pp"], [3, "pp"]].forEach(([e, r]) => S.arrow("outOther", `M${MX + FW + 6},${cy(e)} C${MX + FW + 150},${cy(e)} ${RX - 150},${RC[r]} ${RX - 8},${RC[r]}`, "soft", 2.2));
    seeds.forEach((sd, e) => {
      S.frame("left", LX, YS[e], FW, FH, 0.5, sd, C.noise);
      S.frame("mid", MX, YS[e], FW, FH, 0.2, sd, C.noise);
      S.tex("left", LX - 18, cy(e), `\\epsilon_${e + 1}`, 24, C.noise, "end");
    });
    S.frame("rightAt", RX, RC.at - RH / 2, RW, RH, 0, 3, C.accent, 0, 4);
    S.tex("rightAt", RX + RW + 22, RC.at, String.raw`a_t`, 30, C.accent, "start");
    S.frame("rightOther", RX, RC.p - RH / 2, RW, RH, 0, 5, C.ink, 1);
    S.frame("rightOther", RX, RC.pp - RH / 2, RW, RH, 0, 6, C.ink, 2);
    S.tex("rightOther", RX + RW + 22, RC.p, "a'", 30, C.ink, "start");
    S.tex("rightOther", RX + RW + 22, RC.pp, "a''", 30, C.ink, "start");
    S.tex("colLab", LX + FW / 2, 556, String.raw`x_t^{k_j}`, 26, C.noise);
    S.tex("colLab", MX + FW / 2, 556, String.raw`x_t^{k_{j-1}}`, 26, C.noise);
    S.tex("colLab", RX + RW / 2, 556, String.raw`\text{clean action}`, 22, C.ink);
    S.tex("bandLab", (LX + FW + MX) / 2, 604, String.raw`\text{band } (k_{j-1}, k_j]`, 24, C.soft);
    const AX = (LX + FW + MX) / 2;
    for (let e = 0; e < 4; e++) S.tex("alab", AX, cy(e) - 24, `A(\\epsilon_${e + 1})`, 21, C.accent);
    S.g("avg").append("rect").attr("x", AX - 78).attr("y", 12).attr("width", 156).attr("height", 470).attr("rx", 16).attr("fill", "none").attr("stroke", C.accent).attr("stroke-width", 3).attr("stroke-dasharray", "9 7");
    S.tex("avg", AX, 604, String.raw`\text{average over } \epsilon`, 24, C.accent);
    S.g("pill").append("rect").attr("x", AX - 62).attr("y", 232).attr("width", 124).attr("height", 64).attr("rx", 32).attr("fill", C.bg).attr("stroke", C.accent).attr("stroke-width", 3);
    S.tex("pill", AX, 264, String.raw`\bar A`, 34, C.accent);
    S.tex("pillLab", AX, 604, String.raw`\text{every path in the band gets } \bar A`, 24, C.accent);
    return S;
  },
  step(S, i, animate) {
    const prev = S.last;
    S.last = i;
    S.svg.selectAll("*").interrupt();
    const fwd1 = animate && i === 1 && prev === 0, fwd3 = animate && i === 3 && prev === 2;
    S.show({
      band: 1,
      bandHi: i >= 3,
      left: 1,
      mid: 1,
      rightAt: 1,
      colLab: 1,
      cross: i === 0 ? 1 : 0.12,
      crossAll: i >= 3 ? 0.8 : 0,
      straight: i >= 1,
      outAt: i === 0 ? 1 : 0,
      outAtHi: i >= 1,
      outOther: i === 0 ? 1 : 0.12,
      rightOther: i === 0 ? 1 : 0.25,
      bandLab: i <= 1,
      alab: i === 2,
      avg: i === 2,
      pill: i >= 3,
      pillLab: i >= 3
    }, animate, fwd1 ? { straight: 0, outAtHi: 0 } : fwd3 ? { bandHi: 0, pill: 1800, pillLab: 1800 } : {});
    const drawOn2 = (paths, ms, stagger) => paths.forEach((p, n) => {
      const len = p.node().getTotalLength(), mk = p.attr("marker-end");
      p.attr("marker-end", null).attr("stroke-dasharray", `${len} ${len}`).attr("stroke-dashoffset", len).transition().delay(n * stagger).duration(ms).ease(d3.easeSinInOut).attr("stroke-dashoffset", 0).on("end", function() {
        d3.select(this).attr("stroke-dasharray", null).attr("stroke-dashoffset", null).attr("marker-end", mk);
      });
      p.attr("data-mk", mk);
    });
    const reset = (paths) => paths.forEach((p) => {
      if (p.attr("data-mk")) p.attr("marker-end", p.attr("data-mk"));
      p.attr("stroke-dasharray", null).attr("stroke-dashoffset", null);
    });
    reset(S.draws);
    reset(S.crossAll);
    if (fwd1) drawOn2(S.draws, 1600, 120);
    if (fwd3) drawOn2(S.crossAll, 1400, 25);
  }
};
const ALG = {
  start: [70, 330],
  goal: [745, 330],
  L: 105,
  demos: [
    [[70, 330], [300, 332], [520, 328], [698, 330]],
    [[70, 312], [200, 290], [300, 200], [420, 140], [550, 160], [640, 240], [702, 310]],
    [[70, 350], [220, 380], [340, 470], [470, 520], [590, 470], [670, 390], [702, 350]]
  ],
  focusDemo: 1,
  focusChunk: 1
};
const segPts = (node, s0, s1, n = 14) => d3.range(n + 1).map((j) => {
  const p = node.getPointAtLength(s0 + (s1 - s0) * j / n);
  return [p.x, p.y];
});
function algScene(S, demoIdx) {
  const g = S.g("scene");
  g.append("circle").attr("cx", ALG.goal[0]).attr("cy", ALG.goal[1]).attr("r", 52).attr("fill", C.accentSoft).attr("stroke", C.accent).attr("stroke-width", 2.5).attr("stroke-dasharray", "7 6");
  S.txt("scene", ALG.goal[0], ALG.goal[1] + 7, "goal", 21, C.accent, "middle", 600);
  g.append("rect").attr("x", 30).attr("y", 280).attr("width", 60).attr("height", 100).attr("rx", 12).attr("fill", C.bgSoft).attr("stroke", C.rule).attr("stroke-width", 1.5);
  S.txt("scene", 60, 404, "start", 19, C.soft, "middle");
  return demoIdx.map((d) => S.g("demos").append("path").attr("d", curve(ALG.demos[d])).attr("fill", "none").attr("stroke", C.ink).attr("stroke-width", 4).attr("stroke-linecap", "round"));
}
function algChunks(node) {
  const T = node.getTotalLength(), out = [];
  for (let s = 0; s < T - 12; s += ALG.L) out.push({ s0: s, s1: Math.min(T, s + ALG.L), pts: segPts(node, s, Math.min(T, s + ALG.L)) });
  return out;
}
function chunkFrame(S, layer, x, y, w, h, raw, sigma, seed, stroke, sw = 2.5) {
  const g = S.g(layer), r = rngS(seed);
  g.append("rect").attr("x", x).attr("y", y).attr("width", w).attr("height", h).attr("rx", 10).attr("fill", C.bgSoft).attr("stroke", stroke).attr("stroke-width", sw);
  const xs = raw.map((p) => p[0]), ys = raw.map((p) => p[1]);
  const bx = (Math.min(...xs) + Math.max(...xs)) / 2, by = (Math.min(...ys) + Math.max(...ys)) / 2;
  const sc = Math.min((w - 30) / (Math.max(...xs) - Math.min(...xs) || 1), (h - 26) / (Math.max(...ys) - Math.min(...ys) || 1));
  const al = Math.sqrt(Math.max(0, 1 - sigma * sigma));
  const pts = raw.map(([px, py]) => [
    Math.max(x + 5, Math.min(x + w - 5, x + w / 2 + (px - bx) * sc * al + gaussS(r) * sigma * w * 0.15)),
    Math.max(y + 5, Math.min(y + h - 5, y + h / 2 + (py - by) * sc * al + gaussS(r) * sigma * h * 0.24))
  ]);
  g.append("path").attr("d", curve(pts)).attr("fill", "none").attr("stroke", sigma > 0 ? C.noise : C.ink).attr("stroke-width", 2.5).attr("stroke-linecap", "round").attr("stroke-linejoin", "round");
}
function pulse(S, pathSel, delay, dur, color) {
  const node = pathSel.node(), len = node.getTotalLength(), p0 = node.getPointAtLength(0);
  const c = S.g("pulses").append("circle").attr("r", 8).attr("fill", color).attr("cx", p0.x).attr("cy", p0.y).attr("opacity", 0);
  c.transition().delay(delay).duration(dur).ease(d3.easeSinInOut).attr("opacity", 1).tween("move", () => (t) => {
    const p = node.getPointAtLength(t * len);
    c.attr("cx", p.x).attr("cy", p.y);
  }).transition().duration(150).attr("opacity", 0).remove();
}
function drawOn(p, delay, dur) {
  const len = p.node().getTotalLength(), mk = p.attr("marker-end"), dash = p.attr("data-dash") ?? p.attr("stroke-dasharray");
  p.attr("data-dash", dash ?? "").attr("marker-end", null).attr("stroke-dasharray", `${len} ${len}`).attr("stroke-dashoffset", len).transition().delay(delay).duration(dur).ease(d3.easeSinInOut).attr("stroke-dashoffset", 0).on("end", function() {
    d3.select(this).attr("stroke-dasharray", dash || null).attr("stroke-dashoffset", null).attr("marker-end", mk);
  });
}
function undraw(p) {
  const d = p.attr("data-dash");
  if (d !== null) p.attr("stroke-dasharray", d || null);
  p.attr("stroke-dashoffset", null);
}
const algValues = {
  init(host) {
    const W = 1600, H = 620, S = makeStage(host, W, H);
    const paths = algScene(S, [0, 1, 2]);
    S.demoPaths = paths;
    S.chunkEls = [];
    paths.forEach((p, d) => algChunks(p.node()).forEach((c, j) => {
      const el = S.g("chunks").append("g");
      el.append("path").attr("d", curve(segPts(p.node(), c.s0 + 4, c.s1 - 4))).attr("fill", "none").attr("stroke", C.ink).attr("stroke-width", 5).attr("stroke-linecap", "round");
      el.append("circle").attr("cx", c.pts[0][0]).attr("cy", c.pts[0][1]).attr("r", 6).attr("fill", C.bg).attr("stroke", C.ink).attr("stroke-width", 2.5);
      S.chunkEls.push(el);
    }));
    const fnode = paths[ALG.focusDemo].node(), fc = algChunks(fnode)[ALG.focusChunk];
    const o = fc.pts[0], e = fc.pts[fc.pts.length - 1];
    S.g("focus").append("path").attr("d", curve(fc.pts)).attr("fill", "none").attr("stroke", C.accentSoft).attr("stroke-width", 22).attr("stroke-linecap", "round");
    S.g("focus").append("path").attr("d", curve(fc.pts)).attr("fill", "none").attr("stroke", C.accent).attr("stroke-width", 7).attr("stroke-linecap", "round");
    S.g("focus").append("circle").attr("cx", o[0]).attr("cy", o[1]).attr("r", 9).attr("fill", C.accent);
    S.tex("focus", o[0] - 18, o[1] - 4, "o_t", 26, C.accent, "end");
    S.tex("focus", (o[0] + e[0]) / 2 + 26, (o[1] + e[1]) / 2 + 22, "a_t", 26, C.accent, "start");
    const T = fnode.getTotalLength();
    S.rest = S.g("rest").append("path").attr("d", curve(segPts(fnode, fc.s1, T, 40))).attr("fill", "none").attr("stroke", C.accent).attr("stroke-width", 5).attr("stroke-dasharray", "10 8").attr("stroke-linecap", "round");
    S.tex("rest", 430, 222, String.raw`G_t = -(\text{steps to the goal})`, 24, C.accent);
    const FX = 930, FW = 160, FH = 96, FY = [60, 192, 324, 456], sig = [0, 0.22, 0.42, 0.65];
    const labs = [String.raw`a_t = x_t^{k_0}`, "x_t^{k_1}", "x_t^{k_2}", "x_t^{k_3}"];
    FY.forEach((y, j) => {
      chunkFrame(S, `lv${j}`, FX, y, FW, FH, fc.pts, sig[j], 501, j ? C.noise : C.accent, j ? 2.5 : 3.5);
      S.tex(`lv${j}`, FX - 16, y + FH / 2, labs[j], 24, j ? C.noise : C.accent, "end");
      if (j) S.arrow(`lv${j}`, `M${FX + FW / 2},${FY[j - 1] + FH + 5} L${FX + FW / 2},${y - 6}`, "noise", 2.5);
    });
    S.tex("lv1", FX + FW / 2 + 14, FY[1] - 20, String.raw`\text{noise}`, 19, C.noise, "start");
    S.conn = S.arrow("conn", curve([[e[0] + 14, e[1] - 8], [400, 80], [620, 66], [740, 92], [772, 106]]), "accent", 2.5, "7 6");
    const VX = 1250, VW = 180, VY = 220, VH = 120;
    S.g("vpsi").append("rect").attr("x", VX).attr("y", VY).attr("width", VW).attr("height", VH).attr("rx", 20).attr("fill", C.bg).attr("stroke", C.accent).attr("stroke-width", 3.5);
    S.tex("vpsi", VX + VW / 2, VY + VH / 2, String.raw`V_\psi`, 42, C.accent);
    S.vin = FY.map((y, j) => S.arrow("vin", `M${FX + FW + 6},${y + FH / 2} C${FX + FW + 90},${y + FH / 2} ${VX - 90},${VY + 22 + j * 25} ${VX - 7},${VY + 22 + j * 25}`, "soft", 2.2));
    FY.forEach((y, j) => S.tex("vin", FX + FW + 14, y + FH / 2 - 18, `k_${j}`, 19, C.soft, "start"));
    S.oin = S.arrow("vin", curve([[o[0], o[1] - 14], [o[0] + 6, 70], [o[0] + 60, 26], [VX + 40, 24], [VX + VW / 2, 50], [VX + VW / 2, VY - 7]]), "accent", 2.5);
    S.tex("vin", 860, 44, "o_t", 24, C.accent);
    S.vout = S.arrow("target", `M${VX + VW + 6},${VY + VH / 2} L${VX + VW + 70},${VY + VH / 2}`, "accent", 3);
    S.tex("target", VX + VW + 84, VY + VH / 2, "G_t", 32, C.accent, "start");
    const PY = 500, PH = 100;
    S.g("vphi").append("rect").attr("x", VX).attr("y", PY).attr("width", VW).attr("height", PH).attr("rx", 20).attr("fill", C.bg).attr("stroke", C.time).attr("stroke-width", 3.5);
    S.tex("vphi", VX + VW / 2, PY + PH / 2, String.raw`V_\phi`, 40, C.time);
    S.tex("vphi", VX - 74, PY + PH / 2, "o_t", 26, C.time, "end");
    S.pin = S.arrow("vphi", `M${VX - 64},${PY + PH / 2} L${VX - 7},${PY + PH / 2}`, "time", 3);
    S.pout = S.arrow("vphi", `M${VX + VW + 6},${PY + PH / 2} L${VX + VW + 70},${PY + PH / 2}`, "time", 3);
    S.tex("vphi", VX + VW + 84, PY + PH / 2, "G_t", 32, C.time, "start");
    return S;
  },
  step(S, i, animate) {
    const prev = S.last;
    S.last = i;
    S.svg.selectAll("*").interrupt();
    S.g("pulses").selectAll("*").remove();
    const fwd = animate && i === prev + 1;
    S.show({
      scene: 1,
      demos: i === 0 ? 1 : 0.15,
      chunks: i === 1 ? 1 : i >= 2 ? 0.18 : 0,
      focus: i >= 2,
      lv0: i >= 3,
      lv1: i >= 3,
      lv2: i >= 3,
      lv3: i >= 3,
      conn: i >= 3,
      vpsi: i >= 4,
      vin: i >= 4,
      rest: i >= 5,
      target: i >= 5,
      vphi: i >= 6,
      pulses: 1
    }, animate, fwd && i === 3 ? { lv1: 700, lv2: 1300, lv3: 1900 } : fwd && i === 5 ? { target: 1500 } : {});
    [S.rest, S.conn, ...S.demoPaths].forEach(undraw);
    S.chunkEls.forEach((el) => el.attr("opacity", 1));
    if (fwd && i === 0) S.demoPaths.forEach((p, n) => drawOn(p, n * 300, 1400));
    if (fwd && i === 1) S.chunkEls.forEach((el, n) => el.attr("opacity", 0).transition().delay(n * 70).duration(300).attr("opacity", 1));
    if (fwd && i === 3) drawOn(S.conn, 0, 700);
    if (fwd && i === 4) {
      [...S.vin, S.oin].forEach((p, n) => pulse(S, p, 500 + n * 120, 1300, n < 4 ? C.noise : C.accent));
    }
    if (fwd && i === 5) drawOn(S.rest, 0, 1500);
    if (fwd && i === 6) {
      pulse(S, S.pin, 500, 700, C.time);
      pulse(S, S.pout, 1250, 600, C.time);
    }
  }
};
const ALG_BITS = { time: 0, noise: [0, 0, 1] };
const algLabels = {
  init(host) {
    const W = 1600, H = 620, S = makeStage(host, W, H);
    const [p] = algScene(S, [ALG.focusDemo]);
    const node = p.node(), chunks = algChunks(node), fc = chunks[ALG.focusChunk];
    chunks.forEach((c) => S.g("chunks").append("circle").attr("cx", c.pts[0][0]).attr("cy", c.pts[0][1]).attr("r", 6).attr("fill", C.bg).attr("stroke", C.ink).attr("stroke-width", 2.5));
    const o = fc.pts[0], e = fc.pts[fc.pts.length - 1];
    S.g("focus").append("path").attr("d", curve(fc.pts)).attr("fill", "none").attr("stroke", C.accentSoft).attr("stroke-width", 22).attr("stroke-linecap", "round");
    S.g("focus").append("path").attr("d", curve(fc.pts)).attr("fill", "none").attr("stroke", C.accent).attr("stroke-width", 7).attr("stroke-linecap", "round");
    S.g("focus").append("circle").attr("cx", o[0]).attr("cy", o[1]).attr("r", 9).attr("fill", C.accent);
    S.g("focus").append("circle").attr("cx", e[0]).attr("cy", e[1]).attr("r", 8).attr("fill", C.bg).attr("stroke", C.accent).attr("stroke-width", 3);
    S.tex("focus", o[0] - 4, o[1] + 34, "o_t", 26, C.accent);
    S.tex("focus", e[0] + 20, e[1] + 30, "o_{t+L}", 24, C.accent, "start");
    S.tex("focus", (o[0] + e[0]) / 2 + 30, (o[1] + e[1]) / 2 + 20, "a_t", 26, C.accent, "start");
    const mx = (o[0] + e[0]) / 2 - 50, my = (o[1] + e[1]) / 2 - 70;
    S.tArc = S.arrow("time", `M${o[0] - 6},${o[1] - 14} Q${mx},${my} ${e[0] - 8},${e[1] - 16}`, "time", 4);
    S.tex("time", mx - 30, my - 6, String.raw`\hat A^L_t`, 28, C.time, "end");
    const chip = (layer, x, y, w, h, bit) => {
      S.g(layer).append("rect").attr("x", x).attr("y", y).attr("width", w).attr("height", h).attr("rx", 12).attr("fill", bit ? C.good : C.bad).attr("fill-opacity", 0.14).attr("stroke", bit ? C.good : C.bad).attr("stroke-width", 2.5);
    };
    chip("time", 40, 40, 250, 64, ALG_BITS.time);
    S.tex("time", 165, 72, String.raw`I^{\mathrm{time}}_t = ${ALG_BITS.time}`, 28, ALG_BITS.time ? C.good : C.bad);
    const CX = [870, 1080, 1290], AX = 1460, FW = 130, FH = 80, RY = [130, 250, 370];
    const cyR = (r) => RY[r] + FH / 2, sig = [0.6, 0.38, 0.18];
    RY.forEach((y, r) => {
      CX.forEach((x, c) => chunkFrame(S, "grid", x, y, FW, FH, fc.pts, sig[c], 700 + r, C.noise));
      S.tex("grid", CX[0] - 14, cyR(r), `\\epsilon_${r + 1}`, 24, C.noise, "end");
    });
    chunkFrame(S, "grid", AX, RY[1], FW, FH, fc.pts, 0, 1, C.accent, 3.5);
    ["x_t^{k_3}", "x_t^{k_2}", "x_t^{k_1}"].forEach((l, c) => S.tex("grid", CX[c] + FW / 2, 488, l, 24, C.noise));
    S.tex("grid", AX + FW / 2, 488, String.raw`a_t = x_t^{k_0}`, 24, C.accent);
    S.bandArr = { 1: [], 2: [], 3: [] };
    RY.forEach((y, r) => {
      [[0, 3], [1, 2]].forEach(([c, b]) => {
        const d2 = `M${CX[c] + FW + 5},${cyR(r)} L${CX[c + 1] - 7},${cyR(r)}`;
        S.arrow("gridArr", d2, "soft", 2.2);
        S.bandArr[b].push(S.arrow(`hi${b}`, d2, "accent", 3.5));
      });
      const d = `M${CX[2] + FW + 5},${cyR(r)} C${CX[2] + FW + 30},${cyR(r)} ${AX - 30},${cyR(1)} ${AX - 7},${cyR(1)}`;
      S.arrow("gridArr", d, "soft", 2.2);
      S.bandArr[1].push(S.arrow("hi1", d, "accent", 3.5));
    });
    const bandMid = { 3: (CX[0] + CX[1] + FW) / 2, 2: (CX[1] + CX[2] + FW) / 2, 1: (CX[2] + AX + FW) / 2 };
    const bandSpan = { 3: [CX[0] + FW / 2, CX[1] + FW / 2], 2: [CX[1] + FW / 2, CX[2] + FW / 2], 1: [CX[2] + FW / 2, AX + FW / 2] };
    [3, 2, 1].forEach((b) => {
      const [a, z] = bandSpan[b];
      S.g(`abar${b}`).append("path").attr("d", `M${a + 8},${112} L${a + 8},${96} L${z - 8},${96} L${z - 8},${112}`).attr("fill", "none").attr("stroke", C.accent).attr("stroke-width", 2.5);
      S.tex(`abar${b}`, bandMid[b], 70, String.raw`\bar A(o_t, k_${b}, a_t)`, 21, C.accent);
      const bit = ALG_BITS.noise[b - 1];
      chip(`bit${b}`, bandMid[b] - 82, 528, 164, 58, bit);
      S.tex(`bit${b}`, bandMid[b], 557, String.raw`I^{\mathrm{noise}}_{t,${b}} = ${bit}`, 21, bit ? C.good : C.bad);
    });
    return S;
  },
  step(S, i, animate) {
    const prev = S.last;
    S.last = i;
    S.svg.selectAll("*").interrupt();
    const fwd = animate && i === prev + 1;
    S.show({
      scene: 1,
      demos: 1,
      chunks: 1,
      focus: 1,
      time: i >= 1,
      grid: i >= 2,
      gridArr: i >= 2,
      hi3: i >= 3,
      hi2: i >= 3,
      hi1: i >= 3,
      abar3: i >= 3,
      abar2: i >= 3,
      abar1: i >= 3,
      bit3: i >= 4,
      bit2: i >= 4,
      bit1: i >= 4
    }, animate, fwd && i === 3 ? { hi2: 900, abar2: 900, hi1: 1800, abar1: 1800 } : fwd && i === 4 ? { bit2: 300, bit1: 600 } : fwd && i === 1 ? { time: 0 } : {});
    undraw(S.tArc);
    if (fwd && i === 1) drawOn(S.tArc, 0, 900);
  }
};
const ALG_TABLE = [[1, 1, 0, 1], [0, 1, 0, 0], [1, 0, 1, 1], [1, 1, 1, 0], [0, 0, 1, 1]];
const algTrain = {
  init(host) {
    const W = 1600, H = 600, S = makeStage(host, W, H);
    const TX = { time: 250, b: [350, 430, 510] }, RY = (r) => 140 + r * 66, CH = 46;
    S.tex("table", 90, 40, String.raw`\text{labels (offline)}`, 22, C.soft);
    S.tex("table", TX.time, 72, String.raw`I^{\mathrm{time}}_t`, 22, C.time);
    S.tex("table", TX.b[1], 40, String.raw`I^{\mathrm{noise}}_{t,b}`, 22, C.noise);
    TX.b.forEach((x, b) => S.tex("table", x, 80, `b{=}${b + 1}`, 18, C.soft));
    const bitChip = (layer, x, y, bit) => {
      const g = S.g(layer).append("g").attr("transform", `translate(${x},${y})`);
      g.append("rect").attr("x", -CH / 2).attr("y", -CH / 2).attr("width", CH).attr("height", CH).attr("rx", 9).attr("fill", bit ? C.good : C.bad).attr("fill-opacity", 0.13).attr("stroke", bit ? C.good : C.bad).attr("stroke-width", 2);
      g.append("text").attr("y", 8).attr("text-anchor", "middle").attr("font-size", 24).attr("font-weight", 600).attr("fill", inkOf(bit ? C.good : C.bad)).text(bit);
      return g;
    };
    ALG_TABLE.forEach((row, r) => {
      S.tex("table", 90, RY(r), `(o_{${r + 1}}, a_{${r + 1}})`, 22, C.ink);
      row.forEach((bit, c) => bitChip("table", c ? TX.b[c - 1] : TX.time, RY(r), bit));
    });
    S.tex("table", 90, RY(5) - 8, String.raw`\vdots`, 24, C.soft);
    S.rowHi = S.g("rowHi").append("rect").attr("x", 20).attr("width", 530).attr("height", 60).attr("rx", 14).attr("fill", "none").attr("stroke", C.accent).attr("stroke-width", 3);
    S.chipHi = [0, 1].map(() => S.g("chipHi").append("rect").attr("width", CH + 14).attr("height", CH + 14).attr("rx", 12).attr("fill", "none").attr("stroke", C.ink).attr("stroke-width", 3.5));
    S.tablePos = (r, c) => [c ? TX.b[c - 1] : TX.time, RY(r)];
    const AX0 = 640, AX1 = 1120, AY = 440, bx = [AX0, 800, 960, AX1];
    [3, 2, 1].forEach((b, n) => {
      S.g("axis").append("rect").attr("x", bx[n]).attr("y", AY - 20).attr("width", bx[n + 1] - bx[n]).attr("height", 40).attr("fill", n % 2 ? C.accentSoft : C.bgSoft);
      S.tex("axis", (bx[n] + bx[n + 1]) / 2, AY + 42, `b{=}${b}`, 18, C.soft);
    });
    S.arrow("axis", `M${AX0 - 10},${AY} L${AX1 + 30},${AY}`, "soft", 2);
    [String.raw`K{=}k_3`, "k_2", "k_1", String.raw`0{=}k_0`].forEach((l, n) => {
      S.g("axis").append("line").attr("x1", bx[n]).attr("x2", bx[n]).attr("y1", AY - 22).attr("y2", AY + 22).attr("stroke", C.soft).attr("stroke-width", 2);
      S.tex("axis", bx[n], AY + 42, l, 20, C.soft);
    });
    S.tex("axis", (AX0 + AX1) / 2, AY + 84, String.raw`\text{diffusion step } k`, 21, C.soft);
    S.mark = S.g("mark").append("g");
    S.mark.append("path").attr("d", "M-12,-30 L12,-30 L0,-8 Z").attr("fill", C.noise);
    S.mark.append("text").attr("y", -40).attr("text-anchor", "middle").attr("font-size", 26).attr("font-style", "italic").attr("font-family", "KaTeX_Math, serif").attr("fill", C.noise).text("k");
    S.kx = (b, f) => bx[3 - b] + f * (bx[4 - b] - bx[3 - b]);
    const chunkRaw = d3.range(15).map((j) => [j * 10, -Math.sin(j / 14 * Math.PI * 0.85) * 45 - j * 2]);
    chunkFrame(S, "xkA", 860, 120, 160, 96, chunkRaw, 0.45, 901, C.noise);
    chunkFrame(S, "xkB", 860, 120, 160, 96, chunkRaw.map(([x, y]) => [x, -y]), 0.75, 902, C.noise);
    S.tex("xk", 940, 240, String.raw`x_t^k = \alpha_k a_t + \sigma_k \epsilon`, 22, C.noise);
    const DX = 1220, DW = 190, DY = 200, DH = 120;
    S.g("block").append("rect").attr("x", DX).attr("y", DY).attr("width", DW).attr("height", DH).attr("rx", 20).attr("fill", C.bg).attr("stroke", C.noise).attr("stroke-width", 3.5);
    S.tex("block", DX + DW / 2, DY + DH / 2, String.raw`\epsilon_\theta`, 42, C.noise);
    S.inX = S.arrow("xk", `M${1026},${168} C${1120},${168} ${1120},${DY + 40} ${DX - 7},${DY + 40}`, "noise", 2.5);
    S.tex("block", DX + DW / 2, 104, String.raw`o_t,\ k`, 26, C.ink);
    S.inO = S.arrow("block", `M${DX + DW / 2},${124} L${DX + DW / 2},${DY - 7}`, "ink", 2.5);
    const CY = 470, CXs = [DX + 80, DX + 170];
    S.tex("cond", DX + 40, CY, String.raw`c_{t,k} =`, 26, C.ink, "end");
    S.slot = CXs.map((x) => [x, CY]);
    S.condChips = [0, 1].map((c) => {
      const g = bitChip("cond", S.slot[c][0], CY, 1);
      return g;
    });
    S.tex("cond", CXs[0], CY + 46, String.raw`I^{\mathrm{time}}_t`, 20, C.time);
    S.tex("cond", CXs[1], CY + 46, String.raw`I^{\mathrm{noise}}_{t,b(k)}`, 20, C.noise);
    S.inC = S.arrow("cond", `M${(CXs[0] + CXs[1]) / 2},${CY - 32} C${(CXs[0] + CXs[1]) / 2},${CY - 80} ${DX + DW / 2},${CY - 80} ${DX + DW / 2},${DY + DH + 7}`, "ink", 2.5);
    S.arrow("loss", `M${DX + DW + 6},${DY + DH / 2} L${DX + DW + 56},${DY + DH / 2}`, "ink", 2.5);
    S.tex("loss", DX + DW + 64, DY + DH / 2, String.raw`\lVert \epsilon - \epsilon_\theta \rVert_2^2`, 26, C.ink, "start");
    S.loopP = S.arrow("loop", `M${1530},${DY + 30} C${1540},${0} ${640},${-10} ${560},${30}`, "soft", 2.5, "8 7");
    S.tex("loop", 1060, 50, String.raw`\text{repeat}`, 22, C.soft);
    const IX = [150, 430, 710, 990, 1270], IS = [0.9, 0.6, 0.35, 0.15, 0];
    IX.forEach((x, n) => {
      chunkFrame(S, "inf", x, 240, 160, 96, chunkRaw, IS[n], 950, n === 4 ? C.ink : C.noise, n === 4 ? 3.5 : 2.5);
      if (n < 4) {
        S.arrow("inf", `M${x + 166},${288} L${IX[n + 1] - 8},${288}`, "noise", 2.5);
        S.g("inf").append("rect").attr("x", x + 168).attr("y", 186).attr("width", 104).attr("height", 44).attr("rx", 10).attr("fill", C.accentSoft).attr("stroke", C.accent).attr("stroke-width", 2);
        S.tex("inf", x + 220, 208, "c = (1,1)", 20, C.accent);
      }
    });
    ["x_t^K", "", "", "", "a_t"].forEach((l, n) => l && S.tex("inf", IX[n] + 80, 368, l, 24, n === 4 ? C.ink : C.noise));
    S.samples = [{ row: 2, band: 2, f: 0.45 }, { row: 1, band: 3, f: 0.6 }];
    return S;
  },
  step(S, i, animate) {
    const prev = S.last;
    S.last = i;
    S.svg.selectAll("*").interrupt();
    S.g("pulses").selectAll("*").remove();
    const fwd = animate && i === prev + 1, inf = i >= 5, dim = inf ? 0 : 1;
    const smpN = i >= 4 ? 1 : 0, smp = S.samples[smpN], ph = i >= 4 ? 3 : i;
    const re = fwd && i === 4;
    const t = re ? { row: 0, mark: 500, xk: 900, chip: 1300, fly: 1700 } : { row: 0, mark: 300, xk: 700, chip: 200, fly: 500 };
    S.show({
      table: dim,
      axis: dim,
      block: dim,
      rowHi: ph >= 1 ? dim : 0,
      mark: ph >= 1 ? dim : 0,
      xk: ph >= 1 ? dim : 0,
      xkA: ph >= 1 && smpN === 0 ? dim : 0,
      xkB: smpN === 1 ? dim : 0,
      chipHi: ph >= 2 ? dim : 0,
      cond: ph >= 2 ? dim : 0,
      loss: ph >= 3 ? dim : 0,
      loop: ph >= 3 ? dim : 0,
      inf,
      pulses: 1
    }, animate, fwd && i === 1 ? { mark: t.mark, xk: t.xk, xkA: t.xk } : re ? { xkB: t.xk } : fwd && i === 3 ? { loss: 900, loop: 1300 } : {});
    const [, ry] = S.tablePos(smp.row, 0);
    const kx = S.kx(smp.band, smp.f);
    const mv = (sel, delay, dur) => animate && (fwd && (i === 1 || re)) ? sel.transition().delay(delay).duration(dur).ease(d3.easeCubicInOut) : sel;
    mv(S.rowHi, t.row, 600).attr("y", ry - 30);
    if (animate && fwd && (i === 1 || re)) S.mark.attr("transform", `translate(${kx},${300})`).attr("opacity", 0).transition().delay(t.mark).duration(700).ease(d3.easeBounceOut).attr("transform", `translate(${kx},${440})`).attr("opacity", 1);
    else S.mark.attr("transform", `translate(${kx},${440})`).attr("opacity", 1);
    const cells = [[smp.row, 0], [smp.row, smp.band]];
    cells.forEach(([r, c], n) => {
      const [x, y] = S.tablePos(r, c);
      S.chipHi[n].attr("x", x - 30).attr("y", y - 30);
    });
    const flying = animate && fwd && (i === 2 || re);
    cells.forEach(([r, c], n) => {
      const bit = ALG_TABLE[r][c], g = S.condChips[n], col = bit ? C.good : C.bad;
      g.select("rect").attr("fill", col).attr("stroke", col);
      g.select("text").attr("fill", inkOf(col)).text(bit);
      const [tx, ty] = S.tablePos(r, c), [sx, sy] = S.slot[n];
      if (flying) g.attr("transform", `translate(${tx},${ty})`).transition().delay(t.fly + n * 250).duration(1100).ease(d3.easeCubicInOut).attr("transform", `translate(${sx},${sy})`);
      else g.attr("transform", `translate(${sx},${sy})`);
    });
    if (fwd && i === 3) [S.inX, S.inO, S.inC].forEach((p, n) => pulse(S, p, n * 120, 800, n === 0 ? C.noise : C.ink));
  }
};
const PAIRED = {
  starts: [120, 250, 380, 510],
  // per start: [A path, B path, A succeeds?, B succeeds?]
  runs: [
    [[[90, 120], [320, 128], [520, 150], [700, 212], [850, 284]], [[90, 120], [200, 62], [360, 92], [520, 58], [700, 118], [850, 280]], true, true],
    [[[90, 250], [215, 305], [330, 192], [500, 165], [690, 232], [848, 292]], [[90, 250], [300, 442], [520, 455], [710, 386], [848, 310]], true, true],
    [[[90, 380], [330, 470], [520, 472], [710, 398], [848, 318]], [[90, 380], [250, 352], [415, 330]], true, false],
    [[[90, 510], [300, 572], [560, 584], [760, 562], [865, 538]], [[90, 510], [260, 478], [418, 432]], false, false]
  ]
};
const pairedSteps = {
  init(host) {
    const W = 1e3, H = 610, S = makeStage(host, W, H);
    const curveP = d3.line().curve(d3.curveCatmullRom.alpha(0.5));
    S.g("scene").append("rect").attr("x", 430).attr("y", 200).attr("width", 130).attr("height", 220).attr("rx", 18).attr("fill", "#d9d4ca").attr("stroke", C.soft).attr("stroke-width", 2);
    S.txt("scene", 495, 316, "obstacle", 20, C.soft, "middle");
    S.g("scene").append("circle").attr("cx", 900).attr("cy", 300).attr("r", 62).attr("fill", C.accentSoft).attr("stroke", C.accent).attr("stroke-width", 2.5).attr("stroke-dasharray", "7 6");
    S.txt("scene", 900, 306, "goal", 21, C.accent, "middle", 600);
    PAIRED.starts.forEach((y, j) => {
      S.g("scene").append("circle").attr("cx", 90).attr("cy", y).attr("r", 13).attr("fill", C.bg).attr("stroke", C.ink).attr("stroke-width", 3);
      S.tex("scene", 48, y, `s_${j + 1}`, 24, C.ink, "end");
    });
    [["A", C.accent, "policy A"], ["B", "#4a4f55", "policy B"]].forEach(([k, col, lab], i) => {
      S.g("legend").append("line").attr("x1", 640 + i * 190).attr("x2", 690 + i * 190).attr("y1", 585).attr("y2", 585).attr("stroke", col).attr("stroke-width", 5).attr("stroke-linecap", "round");
      S.txt("legend", 700 + i * 190, 592, lab, 21, C.ink);
    });
    S.paths = [];
    PAIRED.runs.forEach(([pa, pb, okA, okB], j) => {
      [[pa, okA, C.accent, "A"], [pb, okB, "#4a4f55", "B"]].forEach(([pts, ok, col, who]) => {
        const layer = okA && okB ? "pairOk" : "pairBad";
        const p = S.g(layer).append("path").attr("d", curveP(pts)).attr("fill", "none").attr("stroke", col).attr("stroke-width", 4.5).attr("stroke-linecap", "round").attr("stroke-dasharray", who === "B" ? "11 8" : null);
        const end = pts[pts.length - 1];
        if (!ok) {
          const m = S.g(layer + "X");
          m.append("path").attr("d", `M${end[0] - 11},${end[1] - 11} L${end[0] + 11},${end[1] + 11} M${end[0] + 11},${end[1] - 11} L${end[0] - 11},${end[1] + 11}`).attr("stroke", C.bad).attr("stroke-width", 5).attr("stroke-linecap", "round");
        }
        S.paths.push({ p, layer, dash: who === "B" ? "11 8" : null });
      });
    });
    S.tex("excl", 70, 412, String.raw`\text{excluded}`, 19, C.bad, "start");
    S.tex("excl", 70, 542, String.raw`\text{excluded}`, 19, C.bad, "start");
    return S;
  },
  step(S, i, animate) {
    const prev = S.last;
    S.last = i;
    S.svg.selectAll("*").interrupt();
    S.show(
      { scene: 1, legend: i >= 1, pairOk: i >= 1, pairBad: i >= 1 ? i >= 2 ? 0.18 : 1 : 0, pairOkX: i >= 1, pairBadX: i >= 1 ? i >= 2 ? 0.25 : 1 : 0, excl: i >= 2 },
      animate,
      animate && i === 1 && prev === 0 ? { pairOkX: 2200, pairBadX: 2200 } : {}
    );
    S.paths.forEach(({ p, dash }) => {
      const len = p.node().getTotalLength();
      if (animate && i === 1 && prev === 0) {
        p.attr("stroke-dasharray", `${len} ${len}`).attr("stroke-dashoffset", len).transition().duration(2200).ease(d3.easeSinInOut).attr("stroke-dashoffset", 0).on("end", function() {
          d3.select(this).attr("stroke-dasharray", dash).attr("stroke-dashoffset", null);
        });
      } else p.attr("stroke-dasharray", dash).attr("stroke-dashoffset", null);
    });
  }
};

window.NSAC = {
  C, inkOf, syncHeads, syncHeadsFor, makeStage, chunkPts, curve,
  viz: {
    toyBC: toy.bc, toyOffline: toy.offline, toyTAC: toy.tac, genPolicy,
    augSetup: augMdp("setup"), augBuild: augMdp("build"), augChallenge: augMdp("challenge"),
    dpChain, noiseGrid, advEst, algValues, algLabels, algTrain, pairedSteps
  }
};
})();
