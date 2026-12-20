/* Collage – geometri: polygoner, split-træ, masker, stier og matricer */
'use strict';
const G = (() => {
  const EPS = 1e-9;

  // ---------- Matricer (canvas-rækkefølge [a,b,c,d,e,f]) ----------
  const M = {
    id: () => [1, 0, 0, 1, 0, 0],
    mul: (m, n) => [
      m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
      m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
      m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]],
    t: (x, y) => [1, 0, 0, 1, x, y],
    s: (x, y = x) => [x, 0, 0, y, 0, 0],
    r: (rad) => { const c = Math.cos(rad), s = Math.sin(rad); return [c, s, -s, c, 0, 0]; },
    ap: (m, p) => ({ x: m[0] * p.x + m[2] * p.y + m[4], y: m[1] * p.x + m[3] * p.y + m[5] }),
    inv: (m) => {
      const d = m[0] * m[3] - m[1] * m[2];
      return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d];
    },
    chain: (...ms) => ms.reduce((a, b) => M.mul(a, b)),
  };

  // ---------- Polygoner ----------
  // Polygon: [{x,y,e}] hvor e = kanten fra dette punkt til det næste er "indre" (skabt af en skillelinje)
  function area(poly) {
    let a = 0;
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      a += p.x * q.y - q.x * p.y;
    }
    return a / 2;
  }
  function bbox(pts) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of pts) { if (p.x < x0) x0 = p.x; if (p.y < y0) y0 = p.y; if (p.x > x1) x1 = p.x; if (p.y > y1) y1 = p.y; }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  // Behold den del af polygonen, hvor (v-P)·n >= 0
  function clip(poly, P, n) {
    const out = [], N = poly.length;
    for (let i = 0; i < N; i++) {
      const A = poly[i], B = poly[(i + 1) % N];
      const da = (A.x - P.x) * n.x + (A.y - P.y) * n.y;
      const db = (B.x - P.x) * n.x + (B.y - P.y) * n.y;
      const ina = da >= -EPS, inb = db >= -EPS;
      if (ina) out.push({ x: A.x, y: A.y, e: A.e });
      if (ina !== inb) {
        const t = da / (da - db);
        const I = { x: A.x + (B.x - A.x) * t, y: A.y + (B.y - A.y) * t };
        if (ina) { I.e = true; out.push(I); }
        else { I.e = A.e; out.push(I); }
      }
    }
    // fjern dubletter
    const res = [];
    for (const p of out) {
      const l = res[res.length - 1];
      if (l && Math.abs(l.x - p.x) < 1e-7 && Math.abs(l.y - p.y) < 1e-7) { l.e = p.e; continue; }
      res.push(p);
    }
    if (res.length > 1) {
      const f = res[0], l = res[res.length - 1];
      if (Math.abs(l.x - f.x) < 1e-7 && Math.abs(l.y - f.y) < 1e-7) res.pop();
    }
    return res.length >= 3 ? res : [];
  }
  function lineIntersect(p1, d1, p2, d2) {
    const den = d1.x * d2.y - d1.y * d2.x;
    if (Math.abs(den) < 1e-12) return null;
    const t = ((p2.x - p1.x) * d2.y - (p2.y - p1.y) * d2.x) / den;
    return { x: p1.x + d1.x * t, y: p1.y + d1.y * t };
  }
  // Indryk/udvid hver kant med off(i) (positiv = indad). Polygonen er med uret i skærmkoordinater.
  function offsetPoly(poly, offFn) {
    // fjern meget korte kanter (fx ved skæring tæt på et kurvepunkt); de giver ustabile hjørner
    if (poly.length > 4) {
      const q = [];
      for (const p of poly) { const l = q[q.length - 1]; if (l && Math.hypot(p.x - l.x, p.y - l.y) < 1.5) { l.e = p.e; continue; } q.push({ ...p }); }
      while (q.length > 3 && Math.hypot(q[0].x - q[q.length - 1].x, q[0].y - q[q.length - 1].y) < 1.5) q.pop();
      poly = q;
    }
    const N = poly.length;
    if (N < 3) return [];
    let lines = [];
    for (let i = 0; i < N; i++) {
      const A = poly[i], B = poly[(i + 1) % N];
      let dx = B.x - A.x, dy = B.y - A.y;
      const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
      const nx = -dy, ny = dx, o = offFn(i, A);
      lines.push({ p: { x: A.x + nx * o, y: A.y + ny * o }, d: { x: dx, y: dy }, e: A.e });
    }
    const a0 = area(poly);
    let out = [];
    // Kanter, der vendes om (typisk meget korte kanter i skarpe hjørner), fjernes, og nabokanterne skæres igen
    for (let iter = 0; iter < 200; iter++) {
      const M2 = lines.length;
      if (M2 < 3) return [];
      out = [];
      for (let i = 0; i < M2; i++) {
        const prev = lines[(i - 1 + M2) % M2], cur = lines[i];
        const I = lineIntersect(prev.p, prev.d, cur.p, cur.d) || cur.p;
        out.push({ x: I.x, y: I.y, e: cur.e });
      }
      const bad = [];
      for (let i = 0; i < M2; i++) {
        const A2 = out[i], B2 = out[(i + 1) % M2], d = lines[i].d;
        if ((B2.x - A2.x) * d.x + (B2.y - A2.y) * d.y < -1e-6) bad.push(i);
      }
      if (!bad.length) break;
      // fjern den korteste omvendte kant ad gangen
      let worst = bad[0], wl = Infinity;
      for (const i of bad) { const A2 = out[i], B2 = out[(i + 1) % M2], l = Math.hypot(B2.x - A2.x, B2.y - A2.y); if (l < wl) { wl = l; worst = i; } }
      lines = lines.filter((_, i) => i !== worst);
      if (iter === 199) return [];
    }
    const a1 = area(out);
    if (a1 * a0 <= 0 || Math.abs(a1) < 1) return [];
    return out;
  }
  function pointInPoly(pt, poly) {
    let ins = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a.y > pt.y) !== (b.y > pt.y) && pt.x < (b.x - a.x) * (pt.y - a.y) / (b.y - a.y) + a.x) ins = !ins;
    }
    return ins;
  }
  function segDist(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy || 1;
    let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / L2; t = Math.max(0, Math.min(1, t));
    return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t));
  }
  // Skæring mellem uendelig linje og konveks polygon -> linjestykke
  function lineInPoly(P, d, poly) {
    let tmin = Infinity, tmax = -Infinity;
    for (let i = 0; i < poly.length; i++) {
      const A = poly[i], B = poly[(i + 1) % poly.length];
      const e = { x: B.x - A.x, y: B.y - A.y };
      const den = d.x * e.y - d.y * e.x;
      if (Math.abs(den) < 1e-12) continue;
      const t = ((A.x - P.x) * e.y - (A.y - P.y) * e.x) / den;
      const u = ((A.x - P.x) * d.y - (A.y - P.y) * d.x) / den;
      if (u >= -1e-6 && u <= 1 + 1e-6) { tmin = Math.min(tmin, t); tmax = Math.max(tmax, t); }
    }
    if (!isFinite(tmin) || tmax - tmin < 1e-6) return null;
    return [{ x: P.x + d.x * tmin, y: P.y + d.y * tmin }, { x: P.x + d.x * tmax, y: P.y + d.y * tmax }];
  }

  // ---------- Split-træ ----------
  // leaf: {k:'leaf', id}; split: {k:'split', id, d:'v'|'h', a, b, c:[c0,c1]}
  // v: linjen går gennem (a,0) og (b,1) i normaliserede indholdskoordinater; c0 = venstre
  // h: linjen går gennem (0,a) og (1,b); c0 = øverst
  function splitLine(node, R) {
    if (node.d === 'v') {
      const P1 = { x: R.x + node.a * R.w, y: R.y }, P2 = { x: R.x + node.b * R.w, y: R.y + R.h };
      const d = { x: P2.x - P1.x, y: P2.y - P1.y };
      return { P: P1, d, n: { x: -d.y, y: d.x } };
    }
    const P1 = { x: R.x, y: R.y + node.a * R.h }, P2 = { x: R.x + R.w, y: R.y + node.b * R.h };
    const d = { x: P2.x - P1.x, y: P2.y - P1.y };
    return { P: P1, d, n: { x: d.y, y: -d.x } };
  }
  function rectPoly(x, y, w, h) {
    return [{ x, y, e: false }, { x: x + w, y, e: false }, { x: x + w, y: y + h, e: false }, { x, y: y + h, e: false }];
  }
  function leaves(node, out = []) {
    if (!node) return out;
    if (node.k === 'leaf') out.push(node); else { leaves(node.c[0], out); leaves(node.c[1], out); }
    return out;
  }
  function splits(node, out = []) {
    if (!node || node.k === 'leaf') return out;
    out.push(node); splits(node.c[0], out); splits(node.c[1], out);
    return out;
  }
  function findNode(node, id, parent = null) {
    if (!node) return null;
    if (node.id === id) return { node, parent };
    if (node.k === 'split') return findNode(node.c[0], id, node) || findNode(node.c[1], id, node);
    return null;
  }

  // ---------- Buede linjer ----------
  // Kvadratisk Bézier fra P1 til P2; toppunktet ligger bend × korde fra kordens midte (positiv = mod normalens side)
  function curvePoints(L, bend, N = 64) {
    const P1 = L.P, P2 = { x: L.P.x + L.d.x, y: L.P.y + L.d.y };
    const len = Math.hypot(L.d.x, L.d.y) || 1, nx = L.n.x / (Math.hypot(L.n.x, L.n.y) || 1), ny = L.n.y / (Math.hypot(L.n.x, L.n.y) || 1);
    const Q = { x: (P1.x + P2.x) / 2 + nx * 2 * bend * len, y: (P1.y + P2.y) / 2 + ny * 2 * bend * len };
    const pts = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, u = 1 - t;
      pts.push({ x: u * u * P1.x + 2 * u * t * Q.x + t * t * P2.x, y: u * u * P1.y + 2 * u * t * Q.y + t * t * P2.y });
    }
    // forlæng enderne lineært, så kurven altid krydser regionens kant
    const ext = (a, b) => { const dx = a.x - b.x, dy = a.y - b.y, l = Math.hypot(dx, dy) || 1; return { x: a.x + dx / l * len * 4, y: a.y + dy / l * len * 4 }; };
    return [ext(pts[0], pts[1]), ...pts, ext(pts[N], pts[N - 1])];
  }
  function segInter(a, b, c, d) {
    const r = { x: b.x - a.x, y: b.y - a.y }, s = { x: d.x - c.x, y: d.y - c.y };
    const den = r.x * s.y - r.y * s.x; if (Math.abs(den) < 1e-12) return null;
    const t = ((c.x - a.x) * s.y - (c.y - a.y) * s.x) / den, u = ((c.x - a.x) * r.y - (c.y - a.y) * r.x) / den;
    if (t < -1e-9 || t > 1 + 1e-9 || u < -1e-9 || u > 1 + 1e-9) return null;
    return { t, u, x: a.x + r.x * t, y: a.y + r.y * t };
  }
  // Del en polygon langs en polyline. Returnerer [side0, side1, indre kurvestykke]
  function splitByCurve(poly, pts, L) {
    const N = poly.length, hits = [];
    for (let i = 0; i < pts.length - 1; i++) for (let e = 0; e < N; e++) {
      const I = segInter(pts[i], pts[i + 1], poly[e], poly[(e + 1) % N]);
      if (I) hits.push({ s: i + I.t, seg: i, edge: e, x: I.x, y: I.y });
    }
    hits.sort((a, b) => a.s - b.s);
    const side = q => (q.x - L.P.x) * L.n.x + (q.y - L.P.y) * L.n.y;
    if (hits.length < 2) {
      const c = poly.reduce((a, q) => ({ x: a.x + q.x / N, y: a.y + q.y / N }), { x: 0, y: 0 });
      return side(c) >= 0 ? [poly, [], null] : [[], poly, null];
    }
    const h0 = hits[0], h1 = hits[hits.length - 1];
    const inner = [{ x: h0.x, y: h0.y }];
    for (let i = h0.seg + 1; i <= h1.seg; i++) inner.push({ x: pts[i].x, y: pts[i].y });
    inner.push({ x: h1.x, y: h1.y });
    const clean = arr => { const o = []; for (const q of arr) { const l = o[o.length - 1]; if (l && Math.abs(l.x - q.x) < 1e-7 && Math.abs(l.y - q.y) < 1e-7) { if (q.e !== undefined) l.e = q.e; continue; } o.push(q); } if (o.length > 1) { const f = o[0], l = o[o.length - 1]; if (Math.abs(l.x - f.x) < 1e-7 && Math.abs(l.y - f.y) < 1e-7) o.pop(); } return o.length >= 3 ? o : []; };
    const walk = (from, to) => { const o = []; let i = (from + 1) % N; for (let k = 0; k < N; k++) { o.push({ ...poly[i] }); if (i === to) break; i = (i + 1) % N; } return o; };
    // Løkke X: kurven fremad, derefter kanten fra h1 til h0
    const X = inner.map((q, i) => ({ ...q, e: i < inner.length - 1 ? true : poly[h1.edge].e }));
    const bx = walk(h1.edge, h0.edge);
    const loopX = clean([...X, ...bx]);
    const Y = inner.slice().reverse().map((q, i, a) => ({ ...q, e: i < a.length - 1 ? true : poly[h0.edge].e }));
    const by = walk(h0.edge, h1.edge);
    const loopY = clean([...Y, ...by]);
    const avg = arr => arr.length ? arr.reduce((a, q) => a + side(q), 0) / arr.length : 0;
    const sx = avg(bx), sy = avg(by);
    return sx >= sy ? [loopX, loopY, inner] : [loopY, loopX, inner];
  }

  // Beregn felter og skillelinjer. W,H = designstørrelse. opt: {margin, gap, bleed}
  function computeLayout(tree, W, H, opt) {
    const m = opt.margin || 0, gap = opt.gap || 0, bleed = opt.bleed || 0;
    const R = { x: m, y: m, w: Math.max(1, W - 2 * m), h: Math.max(1, H - 2 * m) };
    const cells = [], dividers = [];
    function rec(node, poly) {
      if (!poly.length) { if (node.k === 'leaf') cells.push({ id: node.id, raw: [], poly: [] }); else { leaves(node).forEach(l => cells.push({ id: l.id, raw: [], poly: [] })); } return; }
      if (node.k === 'leaf') { cells.push({ id: node.id, raw: poly }); return; }
      const L = splitLine(node, R);
      if (node.bend && Math.abs(node.bend) > 1e-4) {
        const [p0, p1, inner] = splitByCurve(poly, curvePoints(L, node.bend), L);
        dividers.push({ id: node.id, node, seg: inner ? [inner[0], inner[inner.length - 1]] : null, pts: inner, region: poly });
        rec(node.c[0], p0); rec(node.c[1], p1);
        return;
      }
      const seg = lineInPoly(L.P, L.d, poly);
      dividers.push({ id: node.id, node, seg, region: poly });
      rec(node.c[0], clip(poly, L.P, L.n));
      rec(node.c[1], clip(poly, L.P, { x: -L.n.x, y: -L.n.y }));
    }
    if (tree) rec(tree, rectPoly(R.x, R.y, R.w, R.h));
    const outerExpand = (bleed > 0 && m <= 0) ? bleed : 0;
    for (const c of cells) {
      if (!c.raw.length) { c.poly = []; c.bbox = { x: 0, y: 0, w: 0, h: 0 }; continue; }
      c.poly = (gap > 0 || outerExpand > 0) ? offsetPoly(c.raw, (i, A) => A.e ? gap / 2 : -outerExpand) : c.raw.map(p => ({ ...p }));
      c.bbox = bbox(c.poly.length ? c.poly : c.raw);
    }
    return { R, cells, dividers, W, H };
  }
  function validLayout(tree, W, H, opt) {
    const L = computeLayout(tree, W, H, { margin: opt.margin, gap: 0 });
    const min = L.R.w * L.R.h * 0.004;
    return L.cells.every(c => c.raw.length >= 3 && Math.abs(area(c.raw)) > min);
  }

  // ---------- Stier (kommandoer i designkoordinater) ----------
  const K = 0.5522847498;
  function polyPath(poly, r = 0) {
    const N = poly.length; if (N < 3) return [];
    if (r <= 0) {
      const p = [['M', poly[0].x, poly[0].y]];
      for (let i = 1; i < N; i++) p.push(['L', poly[i].x, poly[i].y]);
      p.push(['Z']); return p;
    }
    const out = [];
    for (let i = 0; i < N; i++) {
      const P = poly[(i - 1 + N) % N], V = poly[i], Q = poly[(i + 1) % N];
      const l1 = Math.hypot(V.x - P.x, V.y - P.y), l2 = Math.hypot(Q.x - V.x, Q.y - V.y);
      const rr = Math.min(r, l1 / 2, l2 / 2);
      const T1 = { x: V.x + (P.x - V.x) / l1 * rr, y: V.y + (P.y - V.y) / l1 * rr };
      const T2 = { x: V.x + (Q.x - V.x) / l2 * rr, y: V.y + (Q.y - V.y) / l2 * rr };
      out.push(i === 0 ? ['M', T1.x, T1.y] : ['L', T1.x, T1.y]);
      out.push(['C', T1.x + (V.x - T1.x) * K, T1.y + (V.y - T1.y) * K, T2.x + (V.x - T2.x) * K, T2.y + (V.y - T2.y) * K, T2.x, T2.y]);
    }
    out.push(['Z']); return out;
  }
  function ellipsePath(cx, cy, rx, ry) {
    const ox = rx * K, oy = ry * K;
    return [['M', cx - rx, cy], ['C', cx - rx, cy - oy, cx - ox, cy - ry, cx, cy - ry], ['C', cx + ox, cy - ry, cx + rx, cy - oy, cx + rx, cy],
      ['C', cx + rx, cy + oy, cx + ox, cy + ry, cx, cy + ry], ['C', cx - ox, cy + ry, cx - rx, cy + oy, cx - rx, cy], ['Z']];
  }
  // Form i lokale koordinater (centreret), w×h
  function shapePath(shape, w, h, radius = 0) {
    const x = -w / 2, y = -h / 2;
    switch (shape) {
      case 'circle': { const r = Math.min(w, h) / 2; return ellipsePath(0, 0, r, r); }
      case 'ellipse': return ellipsePath(0, 0, w / 2, h / 2);
      case 'rounded': return polyPath(rectPoly(x, y, w, h), Math.max(radius, Math.min(w, h) * 0.12));
      case 'triangle': return polyPath([{ x: 0, y }, { x: x + w, y: y + h }, { x, y: y + h }], radius);
      case 'parallelogram': { const s = w * 0.18; return polyPath([{ x: x + s, y }, { x: x + w, y }, { x: x + w - s, y: y + h }, { x, y: y + h }], radius); }
      case 'hexagon': return polyPath([{ x: x + w * 0.25, y }, { x: x + w * 0.75, y }, { x: x + w, y: 0 }, { x: x + w * 0.75, y: y + h }, { x: x + w * 0.25, y: y + h }, { x, y: 0 }], radius);
      case 'square': { const s = Math.min(w, h); return polyPath(rectPoly(-s / 2, -s / 2, s, s), radius); }
      default: return polyPath(rectPoly(x, y, w, h), radius);
    }
  }
  // Håndtegnet ellipse (som en tusch-ring): lidt ujævn, starter øverst til venstre og overlapper sig selv
  function seedOf(str) { let h = 2166136261; for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let a = seed || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function drawnEllipse(rx, ry, seed = 1) {
    const r = rng(seed), start = -2.35 + r() * 0.35, sweep = Math.PI * 2 + 0.32 + r() * 0.3;
    const p1 = r() * 6, p2 = r() * 6, tilt = -0.06 + r() * 0.04, N = 44, pts = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, a = start + sweep * t;
      const wob = 1 + 0.035 * Math.sin(3 * a + p1) + 0.018 * Math.sin(5 * a + p2);
      const drift = 1 + (t - 0.5) * 0.09;
      const x = Math.cos(a) * rx * wob * drift, y = Math.sin(a) * ry * wob * drift;
      pts.push({ x: x * Math.cos(tilt) - y * Math.sin(tilt), y: x * Math.sin(tilt) + y * Math.cos(tilt) });
    }
    const out = [['M', pts[0].x, pts[0].y]];
    for (let i = 0; i < N; i++) {
      const q0 = pts[i - 1] || pts[i], q1 = pts[i], q2 = pts[i + 1], q3 = pts[i + 2] || q2;
      out.push(['C', q1.x + (q2.x - q0.x) / 6, q1.y + (q2.y - q0.y) / 6, q2.x - (q3.x - q1.x) / 6, q2.y - (q3.y - q1.y) / 6, q2.x, q2.y]);
    }
    return out;
  }
  // Tegnet pil (som med tusch): let bølget bue fra venstre til højre med åbent pilehoved i enden
  function drawnArrow(w, bend, sw, seed = 1) {
    const r = rng(seed), p1 = r() * 6, amp = w * 0.006, N = 28, pts = [];
    const bq = -2 * (bend || 0) * w;
    for (let i = 0; i <= N; i++) {
      const t = i / N, u = 1 - t;
      const x = -w / 2 * u * u + 0 * 2 * u * t + w / 2 * t * t;
      const y = 2 * u * t * bq;
      const wob = Math.sin(t * Math.PI) * amp * Math.sin(t * 7 + p1);
      pts.push({ x, y: y + wob });
    }
    const out = [['M', pts[0].x, pts[0].y]];
    for (let i = 0; i < N; i++) {
      const q0 = pts[i - 1] || pts[i], q1 = pts[i], q2 = pts[i + 1], q3 = pts[i + 2] || q2;
      out.push(['C', q1.x + (q2.x - q0.x) / 6, q1.y + (q2.y - q0.y) / 6, q2.x - (q3.x - q1.x) / 6, q2.y - (q3.y - q1.y) / 6, q2.x, q2.y]);
    }
    // pilehoved langs tangenten i enden
    const tip = pts[N], prev = pts[N - 2];
    const a = Math.atan2(tip.y - prev.y, tip.x - prev.x), hl = Math.max(sw * 4, w * 0.14), sp = 0.55;
    const wing = s => ({ x: tip.x - Math.cos(a + s * sp) * hl, y: tip.y - Math.sin(a + s * sp) * hl });
    const w1 = wing(1), w2 = wing(-1);
    out.push(['M', w1.x, w1.y], ['L', tip.x, tip.y], ['L', w2.x, w2.y]);
    return out;
  }
  function txPath(path, m) {
    return path.map(c => {
      if (c[0] === 'Z') return c;
      const o = [c[0]];
      for (let i = 1; i < c.length; i += 2) { const p = M.ap(m, { x: c[i], y: c[i + 1] }); o.push(p.x, p.y); }
      return o;
    });
  }
  function pathPoints(path) { const pts = []; for (const c of path) for (let i = 1; i < c.length; i += 2) pts.push({ x: c[i], y: c[i + 1] }); return pts; }
  function pathToSvg(path, k = 1, f = 3) {
    const r = v => +(v * k).toFixed(f);
    return path.map(c => c[0] + (c.length > 1 ? c.slice(1).map(r).join(' ') : '')).join('');
  }

  // ---------- Billedplacering ----------
  // Beregn matrix fra originale billedpixels til designkoordinater
  // F = ramme {x,y,w,h} (uroteret), rotDeg = rammens egen rotation (for lag), t = transformation
  function imageMatrix(F, iw, ih, t, frameRot = 0) {
    const th = (t.rot || 0) * Math.PI / 180;
    const c = Math.abs(Math.cos(th)), s = Math.abs(Math.sin(th));
    const s0 = t.fit === 'fit'
      ? Math.min(F.w / (iw * c + ih * s), F.h / (iw * s + ih * c))
      : Math.max((F.w * c + F.h * s) / iw, (F.w * s + F.h * c) / ih);
    const sc = s0 * Math.max(0.05, t.zoom || 1);
    let px = (t.fx ?? 0.5) * iw, py = (t.fy ?? 0.5) * ih;
    if (t.fit !== 'fit') {
      const ex = (F.w / 2 * c + F.h / 2 * s) / sc, ey = (F.w / 2 * s + F.h / 2 * c) / sc;
      px = iw - 2 * ex >= 0 ? Math.max(ex, Math.min(iw - ex, px)) : iw / 2;
      py = ih - 2 * ey >= 0 ? Math.max(ey, Math.min(ih - ey, py)) : ih / 2;
    }
    const fl = [t.flipH ? -1 : 1, 0, 0, t.flipV ? -1 : 1, t.flipH ? iw : 0, t.flipV ? ih : 0];
    const cx = F.x + F.w / 2, cy = F.y + F.h / 2;
    return M.chain(M.t(cx, cy), M.r(frameRot * Math.PI / 180), M.r(th), M.s(sc), M.t(-px, -py), fl);
  }
  // Hvor stor del af billedet (i originalpixels pr. designpixel) – til kvalitetskontrol
  function matrixScale(m) { return Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])); }
  // Klamp fokus, så værdierne ikke "hænger" uden for det synlige område
  function clampFocus(F, iw, ih, t) {
    if (t.fit === 'fit') return;
    const th = (t.rot || 0) * Math.PI / 180, c = Math.abs(Math.cos(th)), s = Math.abs(Math.sin(th));
    const s0 = Math.max((F.w * c + F.h * s) / iw, (F.w * s + F.h * c) / ih), sc = s0 * (t.zoom || 1);
    const ex = (F.w / 2 * c + F.h / 2 * s) / sc / iw, ey = (F.w / 2 * s + F.h / 2 * c) / sc / ih;
    t.fx = 1 - 2 * ex >= 0 ? Math.max(ex, Math.min(1 - ex, t.fx)) : 0.5;
    t.fy = 1 - 2 * ey >= 0 ? Math.max(ey, Math.min(1 - ey, t.fy)) : 0.5;
  }

  return { M, area, bbox, clip, offsetPoly, pointInPoly, segDist, lineInPoly, splitLine, rectPoly, leaves, splits, findNode,
    computeLayout, validLayout, curvePoints, drawnEllipse, drawnArrow, seedOf, polyPath, ellipsePath, shapePath, txPath, pathPoints, pathToSvg, imageMatrix, matrixScale, clampFocus };
})();
