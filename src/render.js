/* Collage – fælles renderingsmotor: displayliste + backends (canvas, SVG, PDF) */
'use strict';
const R = (() => {
  const { M } = G;

  // ---------- Farver ----------
  function hexRgb(h) {
    h = String(h || '#000').replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h.slice(0, 6), 16) || 0;
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  function rgba(h, a = 1) { const c = hexRgb(h); return `rgba(${c.r},${c.g},${c.b},${a})`; }
  function grayHex(h) {
    const c = hexRgb(h), y = Math.round(0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b);
    const s = y.toString(16).padStart(2, '0'); return '#' + s + s + s;
  }

  // ---------- Skrifttyper ----------
  const FONTS = {
    'Helvetica': { css: '"Helvetica Neue", Helvetica, Arial, sans-serif', pdf: 'Helvetica' },
    'Arial': { css: 'Arial, Helvetica, sans-serif', pdf: 'Helvetica' },
    'System': { css: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', pdf: 'Helvetica' },
    'Verdana': { css: 'Verdana, Geneva, sans-serif', pdf: 'Helvetica' },
    'Georgia': { css: 'Georgia, "Times New Roman", serif', pdf: 'Times' },
    'Times': { css: '"Times New Roman", Times, serif', pdf: 'Times' },
    'Courier': { css: '"Courier New", Courier, monospace', pdf: 'Courier' },
  };
  const fontCss = (f, size, weight) => `${weight >= 600 ? 700 : 400} ${size}px ${(FONTS[f] || FONTS.Helvetica).css}`;
  let mctx = null;
  function measure() { if (!mctx) mctx = document.createElement('canvas').getContext('2d'); return mctx; }
  function wrapText(L) {
    const ctx = measure(); ctx.font = fontCss(L.font, L.size, L.weight);
    const pad = L.bg && L.bg.opacity > 0 ? (L.bg.pad || 0) : 0;
    const maxW = Math.max(L.size, L.w - 2 * pad);
    const lines = [];
    if (L.auto) {
      for (const s of String(L.text ?? '').split('\n')) lines.push(s);
      const lh = L.size * (L.lh || 1.2);
      const w = Math.ceil(Math.max(...lines.map(s => ctx.measureText(s).width)) + 2 * pad + 2);
      return { lines, pad, lh, h: lines.length * lh + 2 * pad, w };
    }
    for (const para of String(L.text ?? '').split('\n')) {
      const words = para.split(/(\s+)/);
      let cur = '';
      for (const w of words) {
        const test = cur + w;
        if (cur && ctx.measureText(test.trimEnd()).width > maxW && w.trim()) { lines.push(cur.trimEnd()); cur = w.trimStart(); }
        else cur = test;
      }
      lines.push(cur.trimEnd());
    }
    const lh = L.size * (L.lh || 1.2);
    return { lines, pad, lh, h: lines.length * lh + 2 * pad };
  }

  // ---------- Filtre ----------
  const hasAdj = a => a && (a.b || a.c || a.s || a.bw);
  function filterCss(a) {
    if (!hasAdj(a)) return '';
    const f = [];
    if (a.b) f.push(`brightness(${1 + a.b / 100})`);
    if (a.c) f.push(`contrast(${1 + a.c / 100})`);
    if (a.s) f.push(`saturate(${1 + a.s / 100})`);
    if (a.bw) f.push('grayscale(1)');
    return f.join(' ');
  }
  const SUPPORTS_FILTER = (() => {
    try { const c = document.createElement('canvas').getContext('2d'); c.filter = 'blur(1px)'; return c.filter === 'blur(1px)'; } catch (e) { return false; }
  })();
  let forceManualFilter = false;
  // Samme formler som CSS-filtrene, til browsere uden ctx.filter
  function applyAdjust(img, a) {
    const d = img.data, br = 1 + (a.b || 0) / 100, ct = 1 + (a.c || 0) / 100, sa = 1 + (a.s || 0) / 100;
    const lr = 0.2126, lg = 0.7152, lb = 0.0722;
    const sm = [lr + (1 - lr) * sa, lg - lg * sa, lb - lb * sa, lr - lr * sa, lg + (1 - lg) * sa, lb - lb * sa, lr - lr * sa, lg - lg * sa, lb + (1 - lb) * sa];
    for (let i = 0; i < d.length; i += 4) {
      let r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255;
      if (br !== 1) { r *= br; g *= br; b *= br; }
      if (ct !== 1) { r = (r - 0.5) * ct + 0.5; g = (g - 0.5) * ct + 0.5; b = (b - 0.5) * ct + 0.5; }
      r = Math.min(1, Math.max(0, r)); g = Math.min(1, Math.max(0, g)); b = Math.min(1, Math.max(0, b));
      if (sa !== 1) { const R2 = sm[0] * r + sm[1] * g + sm[2] * b, G2 = sm[3] * r + sm[4] * g + sm[5] * b, B2 = sm[6] * r + sm[7] * g + sm[8] * b; r = R2; g = G2; b = B2; }
      if (a.bw) { const y = lr * r + lg * g + lb * b; r = g = b = y; }
      d[i] = Math.round(Math.min(1, Math.max(0, r)) * 255); d[i + 1] = Math.round(Math.min(1, Math.max(0, g)) * 255); d[i + 2] = Math.round(Math.min(1, Math.max(0, b)) * 255);
    }
    return img;
  }

  // ---------- Displayliste ----------
  function lineStyle(P, id) {
    if (P.lines.mode === 'individual' && P.lineStyles && P.lineStyles[id]) return { ...P.lines, ...P.lineStyles[id] };
    return P.lines;
  }
  function dashFor(style, w) {
    if (style === 'dashed') return [w * 3, w * 2];
    if (style === 'dotted') return [0.001, w * 2];
    return null;
  }
  function layerBase(L) { return M.mul(M.t(L.x, L.y), M.r((L.rot || 0) * Math.PI / 180)); }
  function imageFrame(L) {
    if (L.shape === 'circle' || L.shape === 'square') { const s = Math.min(L.w, L.h); return { x: -s / 2, y: -s / 2, w: s, h: s }; }
    return { x: -L.w / 2, y: -L.h / 2, w: L.w, h: L.h };
  }
  function cellTransform(P, leafIds, id) {
    const c = P.cells[id];
    if (!c) return null;
    if (P.layout.ba && P.ba && P.ba.sync && leafIds.length >= 2 && id === leafIds[1] && P.cells[leafIds[0]]) {
      const s = P.cells[leafIds[0]];
      return { ...c, zoom: s.zoom, fx: s.fx, fy: s.fy, rot: s.rot, fit: s.fit, flipH: s.flipH, flipV: s.flipV };
    }
    return c;
  }

  // o: {imgInfo(id)->{w,h}, bleed, pad, gray, transparent, marks, preview}
  function build(P, o = {}) {
    const W = P.format.w, H = P.format.h, st = P.style;
    const bleed = o.bleed || 0, pad = o.pad || 0, gray = !!o.gray;
    const col = c => gray ? grayHex(c) : c;
    const dl = [];
    const transparent = o.transparent ?? st.transparent;
    if (!transparent) dl.push({ t: 'rect', x: -bleed, y: -bleed, w: W + 2 * bleed, h: H + 2 * bleed, fill: col(st.bg) });
    const lay = G.computeLayout(P.layout.tree, W, H, { margin: st.margin, gap: st.gap, bleed });
    const leafIds = G.leaves(P.layout.tree).map(l => l.id);
    const cellImgs = [];
    const overlap = P.layout.ba === 'overlap';
    let frameAll = lay.R;
    if (overlap && bleed > 0 && st.margin <= 0) frameAll = { x: -bleed, y: -bleed, w: W + 2 * bleed, h: H + 2 * bleed };
    for (const c of lay.cells) {
      if (!c.poly.length) continue;
      const t = cellTransform(P, leafIds, c.id);
      const info = t && t.img && o.imgInfo(t.img);
      const clip = G.polyPath(c.poly, st.radius);
      if (!info) { if (o.preview) dl.push({ t: 'ph', key: 'cell:' + c.id, clip }); continue; }
      const F = overlap ? frameAll : c.bbox;
      const m = G.imageMatrix(F, info.w, info.h, t);
      const adj = gray ? { ...(t.adj || {}), bw: true } : t.adj;
      dl.push({ t: 'img', key: 'cell:' + c.id, img: t.img, m, clip, opacity: 1, adj, opaque: t.fit !== 'fit' });
      cellImgs.push({ raw: c.raw, img: t.img, m, adj });
    }
    // Skillelinjer
    for (const d of lay.dividers) {
      if (!d.seg || (P.hiddenDiv && P.hiddenDiv[d.id])) continue;
      const ls = lineStyle(P, d.id);
      if (!(ls.width > 0) || !(ls.opacity > 0)) continue;
      let [a, b] = d.seg;
      if (d.pts) {
        const pts = d.pts.map(q => ({ ...q }));
        if (bleed > 0 && st.margin <= 0) {
          const onEdge = q => q.x <= 0.5 || q.y <= 0.5 || q.x >= W - 0.5 || q.y >= H - 0.5, e = bleed * 2;
          const ext = (q, r) => { const dx = q.x - r.x, dy = q.y - r.y, l = Math.hypot(dx, dy) || 1; return { x: q.x + dx / l * e, y: q.y + dy / l * e }; };
          if (onEdge(pts[0])) pts[0] = ext(pts[0], pts[1]);
          const n = pts.length - 1; if (onEdge(pts[n])) pts[n] = ext(pts[n], pts[n - 1]);
        }
        dl.push({ t: 'path', key: 'div:' + d.id, d: pts.map((q, i) => [i ? 'L' : 'M', q.x, q.y]), stroke: col(ls.color), strokeW: ls.width, strokeOp: ls.opacity, dash: dashFor(ls.style, ls.width), cap: ls.style === 'dotted' ? 'round' : 'butt', join: 'round' });
        continue;
      }
      if (bleed > 0 && st.margin <= 0) {
        const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, e = bleed * 2;
        const onEdge = p => p.x <= 0.5 || p.y <= 0.5 || p.x >= W - 0.5 || p.y >= H - 0.5;
        if (onEdge(a)) a = { x: a.x - dx / L * e, y: a.y - dy / L * e };
        if (onEdge(b)) b = { x: b.x + dx / L * e, y: b.y + dy / L * e };
      }
      dl.push({ t: 'path', key: 'div:' + d.id, d: [['M', a.x, a.y], ['L', b.x, b.y]], stroke: col(ls.color), strokeW: ls.width, strokeOp: ls.opacity, dash: dashFor(ls.style, ls.width), cap: ls.style === 'dotted' ? 'round' : 'butt' });
    }
    // Frie lag
    for (const L of P.layers) {
      if (L.hidden) continue;
      const base = layerBase(L), op = L.opacity ?? 1;
      if (L.type === 'image') {
        const clipLocal = G.shapePath(L.shape, L.w, L.h, L.radius || 0);
        const clip = G.txPath(clipLocal, base);
        const sh = L.shadow && L.shadow.on ? { ...L.shadow, color: col(L.shadow.color) } : null;
        if (L.detail) {
          // Forstørret detalje: viser det billede, der ligger under markeringen, forstørret k gange
          const D = L.detail, k = Math.max(1.01, D.k || 3);
          const src = cellImgs.find(c => G.pointInPoly({ x: D.x, y: D.y }, c.raw));
          const mw = L.w / k, mh = L.h / k, s = Math.min(L.w, L.h) / 2;
          const lw = (L.border && L.border.width > 0 ? L.border.width : Math.round(Math.min(W, H) * 0.004)) * 0.6;
          const lc = col(L.border && L.border.width > 0 ? L.border.color : '#ffffff');
          if (D.line !== false) {
            const dx = L.x - D.x, dy = L.y - D.y, dist = Math.hypot(dx, dy) || 1, r0 = Math.min(mw, mh) / 2 * (D.style === 'drawn' && D.marker !== false ? 1.3 : 1);
            if (dist > s + r0) dl.push({ t: 'path', key: 'detl:' + L.id, d: [['M', D.x + dx / dist * r0, D.y + dy / dist * r0], ['L', L.x - dx / dist * s, L.y - dy / dist * s]], stroke: D.style === 'drawn' && D.marker !== false ? col(D.color || '#e3261c') : lc, strokeW: D.style === 'drawn' && D.marker !== false ? (D.width || Math.max(lw * 2.2, Math.min(W, H) * 0.008)) * 0.55 : lw, strokeOp: op, cap: 'round' });
          }
          if (D.marker !== false && D.style === 'drawn') {
            const dc = col(D.color || '#e3261c'), dw = D.width || Math.max(lw * 2.2, Math.min(W, H) * 0.008);
            dl.push({ t: 'path', key: 'detm:' + L.id, d: G.txPath(G.drawnEllipse(mw / 2 * 1.18, mh / 2 * 1.18, G.seedOf(L.id)), M.t(D.x, D.y)), stroke: dc, strokeW: dw, strokeOp: op, cap: 'round', join: 'round' });
          } else if (D.marker !== false) dl.push({ t: 'path', key: 'detm:' + L.id, d: G.txPath(G.shapePath(L.shape, mw, mh, (L.radius || 0) / k), M.mul(M.t(D.x, D.y), M.r((L.rot || 0) * Math.PI / 180))), stroke: lc, strokeW: lw, strokeOp: op });
          if (src) {
            const m = M.chain(M.t(L.x, L.y), M.s(k), M.t(-D.x, -D.y), src.m);
            const adj = gray ? { ...(src.adj || {}), bw: true } : src.adj;
            dl.push({ t: 'img', key: 'layer:' + L.id, img: src.img, m, clip, opacity: op, adj, shadow: sh, opaque: false });
          } else if (o.preview) dl.push({ t: 'ph', key: 'layer:' + L.id, clip, shadow: sh });
        }
        const info = !L.detail && L.img && o.imgInfo(L.img);
        if (L.detail) { /* tegnet ovenfor */ } else if (info) {
          const m = M.mul(base, G.imageMatrix(imageFrame(L), info.w, info.h, L.t));
          const adj = gray ? { ...(L.t.adj || {}), bw: true } : L.t.adj;
          dl.push({ t: 'img', key: 'layer:' + L.id, img: L.img, m, clip, opacity: op, adj, shadow: sh, opaque: L.t.fit !== 'fit' });
        } else if (o.preview && !L.detail) dl.push({ t: 'ph', key: 'layer:' + L.id, clip, shadow: sh });
        const bw = L.border ? L.border.width : 0;
        if (bw > 0 && L.border.opacity > 0) {
          const bp = G.txPath(G.shapePath(L.shape, Math.max(1, L.w - bw), Math.max(1, L.h - bw), Math.max(0, (L.radius || 0) - bw / 2)), base);
          dl.push({ t: 'path', key: 'layerb:' + L.id, d: bp, stroke: col(L.border.color), strokeW: bw, strokeOp: L.border.opacity * op, join: 'miter' });
        }
      } else if (L.type === 'text') {
        const w = wrapText(L);
        L._h = w.h;
        if (L.auto && w.w) L.w = w.w;
        dl.push({ t: 'text', key: 'layer:' + L.id, cx: L.x, cy: L.y, w: L.w, h: w.h, rot: L.rot || 0, lines: w.lines, lh: w.lh, pad: w.pad,
          font: L.font, size: L.size, weight: L.weight, color: col(L.color), align: L.align || 'left', opacity: op,
          bg: L.bg && L.bg.opacity > 0 ? { color: col(L.bg.color), opacity: L.bg.opacity } : null });
      } else if (L.type === 'shape') {
        const sh = L.shadow && L.shadow.on ? { ...L.shadow, color: col(L.shadow.color) } : null;
        if (L.shape === 'arrow') {
          const d = G.txPath(G.drawnArrow(L.w, L.bend || 0, L.strokeW, G.seedOf(L.id)), base);
          dl.push({ t: 'path', key: 'layer:' + L.id, d, stroke: col(L.stroke), strokeW: L.strokeW, strokeOp: (L.strokeOp ?? 1) * op, cap: 'round', join: 'round', shadow: sh });
        } else if (L.shape === 'drawn') {
          const d = G.txPath(G.drawnEllipse(L.w / 2, L.h / 2, G.seedOf(L.id)), base);
          dl.push({ t: 'path', key: 'layer:' + L.id, d, stroke: col(L.stroke), strokeW: L.strokeW, strokeOp: (L.strokeOp ?? 1) * op, cap: 'round', join: 'round', shadow: sh });
        } else if (L.shape === 'line') {
          const bq = -2 * (L.bend || 0) * L.w, k2 = 2 / 3;
          const d = G.txPath(L.bend ? [['M', -L.w / 2, 0], ['C', -L.w / 2 + k2 * (L.w / 2), k2 * bq, L.w / 2 + k2 * (-L.w / 2), k2 * bq, L.w / 2, 0]] : [['M', -L.w / 2, 0], ['L', L.w / 2, 0]], base);
          dl.push({ t: 'path', key: 'layer:' + L.id, d, stroke: col(L.stroke), strokeW: L.strokeW, strokeOp: (L.strokeOp ?? 1) * op, dash: dashFor(L.style, L.strokeW), cap: L.style === 'dotted' ? 'round' : 'butt', shadow: sh });
        } else {
          const d = G.txPath(G.shapePath(L.shape, L.w, L.h, L.radius || 0), base);
          dl.push({ t: 'path', key: 'layer:' + L.id, d, fill: L.fillOp > 0 ? col(L.fill) : null, fillOp: (L.fillOp ?? 1) * op,
            stroke: L.strokeW > 0 ? col(L.stroke) : null, strokeW: L.strokeW, strokeOp: (L.strokeOp ?? 1) * op, shadow: sh, join: 'miter' });
        }
      }
    }
    // Skæremærker
    if (o.marks) {
      const len = o.markLen || 40, gap = bleed + (o.markGap || 8), w = o.markW || 1;
      const segs = [];
      for (const [x, sx] of [[0, -1], [W, 1]]) for (const [y, sy] of [[0, -1], [H, 1]]) {
        segs.push([['M', x + sx * gap, y], ['L', x + sx * (gap + len), y]]);
        segs.push([['M', x, y + sy * gap], ['L', x, y + sy * (gap + len)]]);
      }
      for (const d of segs) dl.push({ t: 'path', key: 'mark', d, stroke: '#000000', strokeW: w, strokeOp: 1 });
    }
    if (pad) for (const p of dl) shift(p, pad, pad);
    return { dl, lay, W: W + 2 * pad, H: H + 2 * pad, pad };
  }
  function shift(p, dx, dy) {
    const T = M.t(dx, dy);
    if (p.t === 'rect') { p.x += dx; p.y += dy; }
    if (p.clip) p.clip = G.txPath(p.clip, T);
    if (p.m) p.m = M.mul(T, p.m);
    if (p.d) p.d = G.txPath(p.d, T);
    if (p.t === 'text') { p.cx += dx; p.cy += dy; }
  }

  // ---------- Canvas-backend ----------
  function tracePath(ctx, path) {
    ctx.beginPath();
    for (const c of path) {
      if (c[0] === 'M') ctx.moveTo(c[1], c[2]);
      else if (c[0] === 'L') ctx.lineTo(c[1], c[2]);
      else if (c[0] === 'C') ctx.bezierCurveTo(c[1], c[2], c[3], c[4], c[5], c[6]);
      else if (c[0] === 'Z') ctx.closePath();
    }
  }
  function curScale(ctx) { const t = ctx.getTransform(); return Math.sqrt(Math.abs(t.a * t.d - t.b * t.c)); }
  // Tegn skygge som en sløret, forskudt kopi af formen (uden at selve formen ses)
  function drawShadow(ctx, path, sh, stroke) {
    const S = curScale(ctx), OFF = 20000;
    ctx.save();
    ctx.shadowColor = rgba(sh.color, sh.opacity ?? 0.4);
    ctx.shadowBlur = (sh.blur || 0) * S;
    ctx.shadowOffsetX = (sh.dx || 0) * S + OFF;
    ctx.shadowOffsetY = (sh.dy || 0) * S;
    ctx.translate(-OFF / S, 0);
    tracePath(ctx, path);
    if (stroke) { ctx.lineWidth = stroke.w; ctx.strokeStyle = '#000'; ctx.lineCap = stroke.cap || 'butt'; if (stroke.dash) ctx.setLineDash(stroke.dash); ctx.stroke(); }
    else { ctx.fillStyle = '#000'; ctx.fill(); }
    ctx.restore();
  }
  function bboxOf(path) { return G.bbox(G.pathPoints(path)); }

  // Rasterisér et billedprimitiv til dets klip-boks i skalaen S (designpx -> pixels)
  // getSrc(imgId) -> {bmp, w, h}  (w,h = originale mål)
  function rasterImg(p, S, getSrc, opt = {}) {
    const src = getSrc(p.img); if (!src) return null;
    const bb = bboxOf(p.clip);
    const cw = Math.max(1, Math.ceil(bb.w * S)), ch = Math.max(1, Math.ceil(bb.h * S));
    const c = makeCanvas(cw, ch), ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    if (opt.clip) { ctx.setTransform(S, 0, 0, S, -bb.x * S, -bb.y * S); tracePath(ctx, p.clip); ctx.clip(); }
    if (opt.bg) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = opt.bg; ctx.fillRect(0, 0, cw, ch); }
    ctx.setTransform(S, 0, 0, S, -bb.x * S, -bb.y * S);
    const m = M.mul(p.m, M.s(src.w / src.bmp.width, src.h / src.bmp.height));
    ctx.transform(...m);
    ctx.drawImage(src.bmp, 0, 0);
    if (hasAdj(p.adj)) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const id = ctx.getImageData(0, 0, cw, ch);
      ctx.putImageData(applyAdjust(id, p.adj), 0, 0);
    }
    return { canvas: c, bb: { x: bb.x, y: bb.y, w: cw / S, h: ch / S } };
  }
  function makeCanvas(w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
  }

  function drawText(ctx, p) {
    ctx.save();
    ctx.translate(p.cx, p.cy); ctx.rotate(p.rot * Math.PI / 180);
    ctx.globalAlpha = p.opacity;
    const x0 = -p.w / 2, y0 = -p.h / 2;
    if (p.bg) { ctx.fillStyle = rgba(p.bg.color, p.bg.opacity); ctx.fillRect(x0, y0, p.w, p.h); }
    ctx.font = fontCss(p.font, p.size, p.weight);
    ctx.fillStyle = p.color; ctx.textBaseline = 'alphabetic';
    ctx.textAlign = p.align;
    const tx = p.align === 'center' ? 0 : p.align === 'right' ? p.w / 2 - p.pad : x0 + p.pad;
    p.lines.forEach((ln, i) => {
      const base = y0 + p.pad + i * p.lh + (p.lh - p.size) / 2 + p.size * 0.8;
      ctx.fillText(ln, tx, base);
    });
    ctx.restore();
  }

  // getSrc(imgId) -> {bmp,w,h}; opt.placeholder(ctx,p) for 'ph'
  function drawCanvas(ctx, dl, getSrc, opt = {}) {
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    for (const p of dl) {
      if (opt.skip && opt.skip(p)) continue;
      if (p.t === 'rect') { ctx.fillStyle = p.fill; ctx.fillRect(p.x, p.y, p.w, p.h); }
      else if (p.t === 'ph') { if (p.shadow) drawShadow(ctx, p.clip, p.shadow); opt.placeholder && opt.placeholder(ctx, p); }
      else if (p.t === 'img') {
        const src = getSrc(p.img);
        if (!src) { opt.placeholder && opt.placeholder(ctx, p); continue; }
        if (p.shadow) drawShadow(ctx, p.clip, p.shadow);
        ctx.save();
        tracePath(ctx, p.clip); ctx.clip();
        ctx.globalAlpha = p.opacity;
        if (hasAdj(p.adj) && (!SUPPORTS_FILTER || forceManualFilter)) {
          const S = curScale(ctx);
          const r = rasterImg(p, Math.min(S, 4096 / Math.max(1, bboxOf(p.clip).w)), getSrc);
          if (r) ctx.drawImage(r.canvas, r.bb.x, r.bb.y, r.bb.w, r.bb.h);
        } else {
          if (hasAdj(p.adj)) ctx.filter = filterCss(p.adj);
          ctx.transform(...M.mul(p.m, M.s(src.w / src.bmp.width, src.h / src.bmp.height)));
          ctx.drawImage(src.bmp, 0, 0);
        }
        ctx.restore();
      } else if (p.t === 'path') {
        if (p.shadow) drawShadow(ctx, p.d, p.shadow, p.fill ? null : { w: p.strokeW, dash: p.dash, cap: p.cap });
        ctx.save();
        tracePath(ctx, p.d);
        if (p.fill) { ctx.globalAlpha = p.fillOp ?? 1; ctx.fillStyle = p.fill; ctx.fill(); }
        if (p.stroke && p.strokeW > 0) {
          ctx.globalAlpha = p.strokeOp ?? 1; ctx.strokeStyle = p.stroke; ctx.lineWidth = p.strokeW;
          ctx.lineCap = p.cap || 'butt'; ctx.lineJoin = p.join || 'miter'; ctx.setLineDash(p.dash || []);
          ctx.stroke();
        }
        ctx.restore();
      } else if (p.t === 'text') drawText(ctx, p);
    }
  }

  // ---------- SVG-backend ----------
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const n = v => +(+v).toFixed(3);
  async function toSVG(build, getSrc, o) {
    const { dl, W, H } = build, S = o.scale, q = o.quality ?? 0.92;
    const defs = [], body = [];
    let k = 0;
    const shadowEl = (path, sh, stroke) => {
      const id = 'f' + (k++);
      defs.push(`<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${n((sh.blur || 0) / 2)}"/></filter>`);
      const d = G.pathToSvg(path);
      return stroke
        ? `<path d="${d}" fill="none" stroke="${sh.color}" stroke-width="${n(stroke.w)}" stroke-opacity="${sh.opacity ?? 0.4}" transform="translate(${n(sh.dx || 0)} ${n(sh.dy || 0)})" filter="url(#${id})"/>`
        : `<path d="${d}" fill="${sh.color}" fill-opacity="${sh.opacity ?? 0.4}" transform="translate(${n(sh.dx || 0)} ${n(sh.dy || 0)})" filter="url(#${id})"/>`;
    };
    for (const p of dl) {
      if (p.t === 'rect') body.push(`<rect x="${n(p.x)}" y="${n(p.y)}" width="${n(p.w)}" height="${n(p.h)}" fill="${p.fill}"/>`);
      else if (p.t === 'img') {
        const jpeg = p.opaque && p.opacity >= 1;
        const r = rasterImg(p, S, getSrc, { clip: !jpeg });
        if (!r) continue;
        if (p.shadow) body.push(shadowEl(p.clip, p.shadow));
        const url = r.canvas.toDataURL(jpeg ? 'image/jpeg' : 'image/png', q);
        const id = 'c' + (k++);
        defs.push(`<clipPath id="${id}"><path d="${G.pathToSvg(p.clip)}"/></clipPath>`);
        body.push(`<g clip-path="url(#${id})"${p.opacity < 1 ? ` opacity="${p.opacity}"` : ''}><image href="${url}" x="${n(r.bb.x)}" y="${n(r.bb.y)}" width="${n(r.bb.w)}" height="${n(r.bb.h)}" preserveAspectRatio="none"/></g>`);
        r.canvas.width = r.canvas.height = 0;
        if (o.progress) await o.progress();
      } else if (p.t === 'path') {
        if (p.shadow) body.push(shadowEl(p.d, p.shadow, p.fill ? null : { w: p.strokeW }));
        const a = [`d="${G.pathToSvg(p.d)}"`];
        a.push(p.fill ? `fill="${p.fill}" fill-opacity="${n(p.fillOp ?? 1)}"` : 'fill="none"');
        if (p.stroke && p.strokeW > 0) {
          a.push(`stroke="${p.stroke}" stroke-width="${n(p.strokeW)}" stroke-opacity="${n(p.strokeOp ?? 1)}" stroke-linecap="${p.cap || 'butt'}" stroke-linejoin="${p.join || 'miter'}"`);
          if (p.dash) a.push(`stroke-dasharray="${p.dash.map(n).join(' ')}"`);
        }
        body.push(`<path ${a.join(' ')}/>`);
      } else if (p.t === 'text') {
        const x0 = -p.w / 2, y0 = -p.h / 2;
        const anchor = p.align === 'center' ? 'middle' : p.align === 'right' ? 'end' : 'start';
        const tx = p.align === 'center' ? 0 : p.align === 'right' ? p.w / 2 - p.pad : x0 + p.pad;
        let s = `<g transform="translate(${n(p.cx)} ${n(p.cy)}) rotate(${n(p.rot)})"${p.opacity < 1 ? ` opacity="${p.opacity}"` : ''}>`;
        if (p.bg) s += `<rect x="${n(x0)}" y="${n(y0)}" width="${n(p.w)}" height="${n(p.h)}" fill="${p.bg.color}" fill-opacity="${p.bg.opacity}"/>`;
        s += `<text font-family="${esc((FONTS[p.font] || FONTS.Helvetica).css)}" font-size="${n(p.size)}" font-weight="${p.weight >= 600 ? 700 : 400}" fill="${p.color}" text-anchor="${anchor}" xml:space="preserve">`;
        p.lines.forEach((ln, i) => { s += `<tspan x="${n(tx)}" y="${n(y0 + p.pad + i * p.lh + (p.lh - p.size) / 2 + p.size * 0.8)}">${esc(ln)}</tspan>`; });
        s += '</text></g>';
        body.push(s);
      }
    }
    return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${Math.round(W * S)}" height="${Math.round(H * S)}" viewBox="0 0 ${n(W)} ${n(H)}">\n<title>${esc(o.title || 'Collage')}</title>\n<defs>${defs.join('')}</defs>\n${body.join('\n')}\n</svg>\n`;
  }

  // ---------- PDF-backend (pdf-lib) ----------
  async function canvasBytes(c, type, q) {
    const b = await new Promise((res, rej) => c.toBlob(x => x ? res(x) : rej(new Error('Kunne ikke kode billedet')), type, q));
    return new Uint8Array(await b.arrayBuffer());
  }
  // o: {k (pt pr. designpx), scale (rasterpx pr. designpx), quality, title, trim:{x,y,w,h} i designpx, bleedBox}
  async function toPDF(build, getSrc, o) {
    const PL = window.PDFLib;
    if (!PL) throw new Error('PDF-modulet kunne ikke indlæses');
    const { PDFDocument, rgb, StandardFonts, pushGraphicsState, popGraphicsState, moveTo, lineTo, appendBezierCurve, closePath, clip, endPath, degrees } = PL;
    const { dl, W, H } = build, k = o.k, S = o.scale;
    const doc = await PDFDocument.create();
    doc.setTitle(o.title || 'Collage'); doc.setCreator('Collage 1.0'); doc.setProducer('Collage 1.0 (pdf-lib)');
    const page = doc.addPage([W * k, H * k]);
    if (o.trim) { const t = o.trim; page.setTrimBox(t.x * k, (H - t.y - t.h) * k, t.w * k, t.h * k); }
    if (o.bleedBox) { const t = o.bleedBox; page.setBleedBox(t.x * k, (H - t.y - t.h) * k, t.w * k, t.h * k); }
    const X = x => x * k, Y = y => (H - y) * k;
    const C = h => { const c = hexRgb(h); return rgb(c.r / 255, c.g / 255, c.b / 255); };
    const fontCache = {};
    async function font(name, bold) {
      const map = { Helvetica: [StandardFonts.Helvetica, StandardFonts.HelveticaBold], Times: [StandardFonts.TimesRoman, StandardFonts.TimesRomanBold], Courier: [StandardFonts.Courier, StandardFonts.CourierBold] };
      const key = name + bold;
      if (!fontCache[key]) fontCache[key] = await doc.embedFont(map[name][bold ? 1 : 0]);
      return fontCache[key];
    }
    const clipOps = path => {
      const ops = [pushGraphicsState()];
      for (const c of path) {
        if (c[0] === 'M') ops.push(moveTo(X(c[1]), Y(c[2])));
        else if (c[0] === 'L') ops.push(lineTo(X(c[1]), Y(c[2])));
        else if (c[0] === 'C') ops.push(appendBezierCurve(X(c[1]), Y(c[2]), X(c[3]), Y(c[4]), X(c[5]), Y(c[6])));
        else if (c[0] === 'Z') ops.push(closePath());
      }
      ops.push(clip(), endPath());
      return ops;
    };
    async function shadowRaster(path, sh, stroke) {
      // Skygger findes ikke som vektor i PDF – de rasteriseres separat
      const bb = bboxOf(path), b = (sh.blur || 0) * 1.5 + (stroke ? stroke.w : 0);
      const box = { x: bb.x + (sh.dx || 0) - b, y: bb.y + (sh.dy || 0) - b, w: bb.w + 2 * b, h: bb.h + 2 * b };
      const s = Math.min(S, 3000 / Math.max(box.w, box.h));
      const c = makeCanvas(Math.max(1, Math.ceil(box.w * s)), Math.max(1, Math.ceil(box.h * s)));
      const ctx = c.getContext('2d');
      ctx.setTransform(s, 0, 0, s, -box.x * s, -box.y * s);
      drawShadow(ctx, path, sh, stroke);
      const img = await doc.embedPng(await canvasBytes(c, 'image/png'));
      page.drawImage(img, { x: X(box.x), y: Y(box.y + c.height / s), width: c.width / s * k, height: c.height / s * k });
    }
    for (const p of dl) {
      if (p.t === 'rect') page.drawRectangle({ x: X(p.x), y: Y(p.y + p.h), width: p.w * k, height: p.h * k, color: C(p.fill) });
      else if (p.t === 'img') {
        if (p.shadow) await shadowRaster(p.clip, p.shadow);
        const jpeg = p.opaque;
        const r = rasterImg(p, S, getSrc, { clip: !jpeg });
        if (!r) continue;
        const bytes = await canvasBytes(r.canvas, jpeg ? 'image/jpeg' : 'image/png', o.quality ?? 0.95);
        r.canvas.width = r.canvas.height = 0;
        const emb = jpeg ? await doc.embedJpg(bytes) : await doc.embedPng(bytes);
        page.pushOperators(...clipOps(p.clip));
        page.drawImage(emb, { x: X(r.bb.x), y: Y(r.bb.y + r.bb.h), width: r.bb.w * k, height: r.bb.h * k, opacity: p.opacity });
        page.pushOperators(popGraphicsState());
        if (o.progress) await o.progress();
      } else if (p.t === 'path') {
        if (p.shadow) await shadowRaster(p.d, p.shadow, p.fill ? null : { w: p.strokeW, dash: p.dash, cap: p.cap });
        const opts = { x: 0, y: H * k, scale: k };
        if (p.fill) { opts.color = C(p.fill); opts.opacity = p.fillOp ?? 1; }
        if (p.stroke && p.strokeW > 0) {
          opts.borderColor = C(p.stroke); opts.borderWidth = p.strokeW; opts.borderOpacity = p.strokeOp ?? 1;
          if (p.dash) opts.borderDashArray = p.dash;
          opts.borderLineCap = p.cap === 'round' ? PL.LineCapStyle.Round : PL.LineCapStyle.Butt;
        }
        const rj = p.join === 'round' && PL.setLineJoin && PL.LineJoinStyle;
        if (rj) page.pushOperators(pushGraphicsState(), PL.setLineJoin(PL.LineJoinStyle.Round));
        page.drawSvgPath(G.pathToSvg(p.d), opts);
        if (rj) page.pushOperators(popGraphicsState());
      } else if (p.t === 'text') {
        const fam = (FONTS[p.font] || FONTS.Helvetica).pdf, f = await font(fam, p.weight >= 600);
        const cs = new Set(f.getCharacterSet ? f.getCharacterSet() : []);
        const safe = s => cs.size ? Array.from(s).map(ch => cs.has(ch.codePointAt(0)) ? ch : '?').join('') : s;
        const th = p.rot * Math.PI / 180, ct = Math.cos(th), st = Math.sin(th);
        const loc = (lx, ly) => ({ x: p.cx + lx * ct - ly * st, y: p.cy + lx * st + ly * ct });
        const x0 = -p.w / 2, y0 = -p.h / 2;
        if (p.bg) {
          const pts = [loc(x0, y0), loc(-x0, y0), loc(-x0, -y0), loc(x0, -y0)];
          page.drawSvgPath(G.pathToSvg([['M', pts[0].x, pts[0].y], ['L', pts[1].x, pts[1].y], ['L', pts[2].x, pts[2].y], ['L', pts[3].x, pts[3].y], ['Z']]), { x: 0, y: H * k, scale: k, color: C(p.bg.color), opacity: p.bg.opacity * p.opacity });
        }
        p.lines.forEach((ln, i) => {
          const s = safe(ln);
          const tw = f.widthOfTextAtSize(s, p.size);
          const lx = p.align === 'center' ? -tw / 2 : p.align === 'right' ? p.w / 2 - p.pad - tw : x0 + p.pad;
          const ly = y0 + p.pad + i * p.lh + (p.lh - p.size) / 2 + p.size * 0.8;
          const o2 = loc(lx, ly);
          page.drawText(s, { x: X(o2.x), y: Y(o2.y), size: p.size * k, font: f, color: C(p.color), opacity: p.opacity, rotate: degrees(-p.rot) });
        });
      }
    }
    return await doc.save();
  }

  return { build, drawCanvas, rasterImg, toSVG, toPDF, wrapText, hexRgb, rgba, grayHex, FONTS, fontCss, filterCss, SUPPORTS_FILTER, applyAdjust, tracePath, lineStyle, layerBase, imageFrame,
    setManualFilter: v => { forceManualFilter = v; } };
})();
