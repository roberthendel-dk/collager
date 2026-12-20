/* Collage – kerne: model, historik, visning og direkte manipulation */
'use strict';
const APP_VERSION = '1.0';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'style') e.style.cssText = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'html') e.innerHTML = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(k));
  return e;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const round = (v, d = 0) => { const f = 10 ** d; return Math.round(v * f) / f; };

// ---------- Ikoner ----------
const ICONS = {
  new: '<path d="M4 2h6l3 3v9H4z"/><path d="M10 2v3h3"/>', open: '<path d="M2 4h4l1.5 1.5H14v7.5H2z"/>', save: '<path d="M3 2h8l2 2v10H3z"/><path d="M5 2v4h5V2M5 14v-4h6v4"/>',
  copy: '<rect x="5" y="5" width="8" height="9"/><path d="M3 11V2h7"/>', undo: '<path d="M5 3L2 6l3 3"/><path d="M2 6h7a4 4 0 010 8H6"/>', redo: '<path d="M11 3l3 3-3 3"/><path d="M14 6H7a4 4 0 000 8h3"/>',
  format: '<rect x="2" y="3" width="12" height="10"/><path d="M5 3v10M2 6h3"/>', theme: '<circle cx="8" cy="8" r="5.5"/><path d="M8 2.5v11A5.5 5.5 0 018 2.5z" fill="currentColor"/>',
  help: '<circle cx="8" cy="8" r="6"/><path d="M6.3 6.2a1.8 1.8 0 113 1.4c-.7.4-1.3.8-1.3 1.6M8 11.3v.2"/>', export: '<path d="M8 10V2M5 5l3-3 3 3"/><path d="M3 9v5h10V9"/>',
  pleft: '<rect x="2" y="3" width="12" height="10"/><path d="M6 3v10"/>', pright: '<rect x="2" y="3" width="12" height="10"/><path d="M10 3v10"/>',
  minus: '<path d="M3 8h10"/>', plus: '<path d="M3 8h10M8 3v10"/>', guides: '<path d="M8 1v14M1 8h14" stroke-dasharray="2 2"/>', magnet: '<path d="M4 2v6a4 4 0 008 0V2"/><path d="M4 5h2M10 5h2"/>',
  full: '<path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4"/>', grid: '<rect x="2" y="2" width="5" height="5"/><rect x="9" y="2" width="5" height="5"/><rect x="2" y="9" width="5" height="5"/><rect x="9" y="9" width="5" height="5"/>',
  image: '<rect x="2" y="3" width="12" height="10"/><circle cx="6" cy="6.5" r="1.2"/><path d="M2 12l4-3 3 2 2-2 3 3"/>', sliders: '<path d="M2 4h12M2 8h12M2 12h12"/><circle cx="5" cy="4" r="1.4" fill="currentColor"/><circle cx="10" cy="8" r="1.4" fill="currentColor"/><circle cx="6" cy="12" r="1.4" fill="currentColor"/>',
  x: '<path d="M4 4l8 8M12 4l-8 8"/>', eye: '<path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z"/><circle cx="8" cy="8" r="2"/>', eyeoff: '<path d="M2 2l12 12M6.5 4C7 3.7 7.5 3.5 8 3.5c4 0 6.5 4.5 6.5 4.5a12 12 0 01-1.8 2.3M10 11.9a5 5 0 01-2 .6C4 12.5 1.5 8 1.5 8A12 12 0 014 5"/>',
  lock: '<rect x="3.5" y="7" width="9" height="7"/><path d="M5.5 7V5a2.5 2.5 0 015 0v2"/>', unlock: '<rect x="3.5" y="7" width="9" height="7"/><path d="M5.5 7V5a2.5 2.5 0 014.8-1"/>',
  up: '<path d="M8 13V3M4 7l4-4 4 4"/>', down: '<path d="M8 3v10M4 9l4 4 4-4"/>', dup: '<rect x="5" y="5" width="8" height="8"/><path d="M3 11V3h8"/>', trash: '<path d="M3 4h10M6 4V2.5h4V4M4.5 4l.7 9.5h5.6l.7-9.5"/>',
  text: '<path d="M3 3h10M8 3v10"/>', shape: '<rect x="2.5" y="2.5" width="11" height="11"/>', line: '<path d="M2 14L14 2"/>', cell: '<rect x="2" y="2" width="12" height="12"/><path d="M8 2v12"/>',
  star: '<path d="M8 1.8l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6z"/>', more: '<circle cx="3.5" cy="8" r=".8" fill="currentColor"/><circle cx="8" cy="8" r=".8" fill="currentColor"/><circle cx="12.5" cy="8" r=".8" fill="currentColor"/>',
  flipH: '<path d="M8 1v14" stroke-dasharray="2 2"/><path d="M6 4L2 12h4zM10 4l4 8h-4z"/>', flipV: '<path d="M1 8h14" stroke-dasharray="2 2"/><path d="M4 6l8-4v4zM4 10l8 4v-4z"/>',
  rotL: '<path d="M3 8a5 5 0 105-5H5"/><path d="M6.5 1L4.5 3l2 2"/>', rotR: '<path d="M13 8a5 5 0 11-5-5h3"/><path d="M9.5 1l2 2-2 2"/>', splitV: '<rect x="2" y="2" width="12" height="12"/><path d="M8 2v12"/>', splitH: '<rect x="2" y="2" width="12" height="12"/><path d="M2 8h12"/>',
  import: '<path d="M9 3H2v10h12V8"/><path d="M2 11l3.5-3 2.5 2 1.5-1.5L14 12"/><path d="M12.5 1v5M10 3.5h5"/>', clip: '<rect x="4" y="3" width="8" height="11"/><path d="M6 3V2h4v1"/>',
};
function icon(name) { return `<svg viewBox="0 0 16 16">${ICONS[name] || ''}</svg>`; }
function ic(name) { const i = el('i', { 'data-ic': name }); i.innerHTML = icon(name); return i; }
function paintIcons(root = document) { $$('i[data-ic]', root).forEach(i => { if (!i.firstChild) i.innerHTML = icon(i.dataset.ic); }); }

// ---------- Model ----------
const defAdj = () => ({ b: 0, c: 0, s: 0, bw: false });
const defCell = (img = null) => ({ img, fit: 'fill', zoom: 1, fx: 0.5, fy: 0.5, rot: 0, flipH: false, flipV: false, adj: defAdj() });
function newProject() {
  const def = LAYOUTS.byId['t2-side'];
  return {
    v: 1, name: 'Collage',
    format: { w: 3000, h: 2000, unit: 'px', ppi: 300, label: '3:2', mmW: null, mmH: null },
    style: { margin: 0, gap: 0, radius: 0, bg: '#ffffff', transparent: false },
    lines: { mode: 'shared', width: 12, color: '#ffffff', opacity: 1, style: 'solid' },
    lineStyles: {}, hiddenDiv: {},
    type: 'trad',
    layout: { id: def.id, kind: def.cat, tree: def.build(), ba: null },
    cells: {}, layers: [],
    ba: { sync: false, labels: true },
    exp: null,
  };
}
const A = {
  P: newProject(), sel: null, crop: false,
  view: { z: 1, x: 0, y: 0, auto: true },
  guides: STORE.ls.get('guides', false), snap: STORE.ls.get('snap', true),
  ui: STORE.ls.get('ui', { closed: {} }),
  lastBuild: null, snapLines: [], dropHint: null, dragGhost: null,
};
const W = () => A.P.format.w, H = () => A.P.format.h;
const lineLike = L => L.type === 'shape' && (L.shape === 'line' || L.shape === 'arrow');
const leafIds = () => G.leaves(A.P.layout.tree).map(l => l.id);
const layerById = id => A.P.layers.find(l => l.id === id);
const lid = () => 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// ---------- Historik ----------
const hist = { u: [], r: [], cur: null };
function snapshot() { return JSON.stringify(A.P); }
function resetHistory() { hist.u = []; hist.r = []; hist.cur = snapshot(); updateUndoButtons(); }
function commit() {
  const s = snapshot();
  if (s === hist.cur) return false;
  if (hist.cur) { hist.u.push(hist.cur); if (hist.u.length > 150) hist.u.shift(); }
  hist.r = []; hist.cur = s;
  markDirty(); updateUndoButtons();
  return true;
}
function undo() { if (!hist.u.length) return; hist.r.push(hist.cur); hist.cur = hist.u.pop(); A.P = JSON.parse(hist.cur); afterRestore(); }
function redo() { if (!hist.r.length) return; hist.u.push(hist.cur); hist.cur = hist.r.pop(); A.P = JSON.parse(hist.cur); afterRestore(); }
function afterRestore() { validateSel(); A.crop = false; markDirty(); updateUndoButtons(); refresh(); }
function updateUndoButtons() { const u = $('[data-act=undo]'), r = $('[data-act=redo]'); if (u) u.disabled = !hist.u.length; if (r) r.disabled = !hist.r.length; }

// Ændring: live = kun gentegning; ellers commit + paneler
function changed(live = false) {
  requestRender();
  if (live) return;
  commit();
  refreshPanels();
}
function refresh() { requestRender(); refreshPanels(); updateFormatLabel(); }

// ---------- Automatisk lagring ----------
let saveT = null, saveBusy = false, storageOK = true;
function setSaveState(txt, cls = '') { const s = $('#savestate'); if (s) { s.textContent = txt; s.className = cls; } }
function markDirty() {
  if (!storageOK) return;
  setSaveState('Ikke gemt', 'warn');
  clearTimeout(saveT); saveT = setTimeout(doAutosave, 900);
}
async function doAutosave() {
  if (saveBusy) { saveT = setTimeout(doAutosave, 600); return; }
  saveBusy = true; setSaveState('Gemmer …');
  try { await STORE.autosave(A.P); setSaveState('Gemt i browseren'); }
  catch (e) {
    const full = e && (e.name === 'QuotaExceededError' || /quota/i.test(e.message || ''));
    setSaveState(full ? 'Browserlager fyldt' : 'Lokal lagring utilgængelig', 'err');
    toast(full ? 'Browserens lokale lager er fyldt. Gem projektet som fil for ikke at miste arbejdet.' : 'Automatisk lagring virker ikke i denne browser (fx privat tilstand). Gem projektet som fil.', 'err', 7000);
    storageOK = !full ? false : true;
  } finally { saveBusy = false; }
}

// ---------- Beskeder ----------
function toast(msg, cls = '', ms = 3200) {
  const d = el('div', { class: cls }, msg); $('#toast').append(d);
  setTimeout(() => d.remove(), ms);
}
function busy(on, txt = 'Arbejder …') { $('#busy').classList.toggle('hidden', !on); $('#busytext').textContent = txt; }
const tick = () => new Promise(r => setTimeout(r, 0));

// ---------- Visning ----------
const vp = () => $('#viewport');
let cv, ctx, ov, dpr = 1;
function viewSize() { const r = vp().getBoundingClientRect(); return { w: r.width, h: r.height }; }
function fitView() {
  const { w, h } = viewSize(), pad = w < 600 ? 16 : 40;
  const z = Math.min((w - 2 * pad) / W(), (h - 2 * pad) / H());
  A.view = { z: Math.max(0.01, z), x: (w - W() * z) / 2, y: (h - H() * z) / 2, auto: true };
  requestRender();
}
function zoomAt(z, sx, sy) {
  z = clamp(z, 0.01, 16);
  const v = A.view, k = z / v.z;
  v.x = sx - (sx - v.x) * k; v.y = sy - (sy - v.y) * k; v.z = z; v.auto = false;
  requestRender();
}
function zoomCenter(f) { const { w, h } = viewSize(); zoomAt(A.view.z * f, w / 2, h / 2); }
const toDesign = (sx, sy) => ({ x: (sx - A.view.x) / A.view.z, y: (sy - A.view.y) / A.view.z });
const toScreen = p => ({ x: p.x * A.view.z + A.view.x, y: p.y * A.view.z + A.view.y });

let rq = 0;
function requestRender() { if (!rq) rq = requestAnimationFrame(() => { rq = 0; render(); }); }
let checker = null;
function render() {
  const { w, h } = viewSize();
  dpr = window.devicePixelRatio || 1;
  const cw = Math.round(w * dpr), ch = Math.round(h * dpr);
  if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
  if (A.view.auto) { const pad = w < 600 ? 16 : 40; const z = Math.min((w - 2 * pad) / W(), (h - 2 * pad) / H()); A.view.z = Math.max(0.01, z); A.view.x = (w - W() * A.view.z) / 2; A.view.y = (h - H() * A.view.z) / 2; }
  const v = A.view;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, cw, ch);
  ctx.setTransform(dpr * v.z, 0, 0, dpr * v.z, dpr * v.x, dpr * v.y);
  // side med skygge
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 18 * dpr; ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, W(), H()); ctx.restore();
  if (A.P.style.transparent) {
    if (!checker) { const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 16, 16); x.fillStyle = '#d9d9d9'; x.fillRect(0, 0, 8, 8); x.fillRect(8, 8, 8, 8); checker = x.createPattern(c, 'repeat'); }
    ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.beginPath(); ctx.rect(v.x, v.y, W() * v.z, H() * v.z); ctx.clip(); ctx.fillStyle = checker; ctx.fillRect(v.x, v.y, W() * v.z, H() * v.z); ctx.restore();
  } else { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W(), H()); }
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W(), H()); ctx.clip();
  const B = R.build(A.P, { imgInfo: STORE.info, preview: true });
  A.lastBuild = B;
  R.drawCanvas(ctx, B.dl, STORE.previewSrc, { placeholder: drawPlaceholder });
  ctx.restore();
  drawOverlay();
  vp().classList.toggle('picking', !!A.pickDetail);
  $('#zoomlabel').textContent = Math.round(v.z * 100) + ' %';
  if (STORE.images.size > 0 || A.P.layers.length > 0) A.showEmpty = false;
  $('#empty').classList.toggle('hidden', !A.showEmpty);
}
function drawPlaceholder(c, p) {
  c.save(); R.tracePath(c, p.clip);
  c.fillStyle = 'rgba(128,128,128,.28)'; c.fill(); c.clip();
  const bb = G.bbox(G.pathPoints(p.clip)), s = 1 / A.view.z;
  const cx = bb.x + bb.w / 2, cy = bb.y + bb.h / 2, r = Math.min(14 * s, bb.w / 4, bb.h / 4);
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.5 * s;
  c.beginPath(); c.moveTo(cx - r, cy); c.lineTo(cx + r, cy); c.moveTo(cx, cy - r); c.lineTo(cx, cy + r); c.stroke();
  c.restore();
}

// ---------- Overlay (håndtag, markering, hjælpelinjer – aldrig i eksport) ----------
const SVGNS = 'http://www.w3.org/2000/svg';
function sv(tag, attrs) { const e = document.createElementNS(SVGNS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; }
function pathScreen(path) { return path.map(c => c[0] === 'Z' ? 'Z' : c[0] + c.slice(1).map((v, i) => (i % 2 ? v * A.view.z + A.view.y : v * A.view.z + A.view.x).toFixed(1)).join(' ')).join(''); }
function layerCorners(L) {
  const hgt = L.type === 'text' ? (L._h || L.size * 1.4) : lineLike(L) ? Math.max(L.strokeW, 1) * (L.shape === 'arrow' ? 3 : 1) + Math.abs(L.bend || 0) * L.w * 2 : L.h;
  const m = R.layerBase(L), w = L.w / 2, h = hgt / 2;
  return { m, w, h, pts: [{ x: -w, y: -h }, { x: w, y: -h }, { x: w, y: h }, { x: -w, y: h }].map(p => G.M.ap(m, p)) };
}
function drawOverlay() {
  ov.replaceChildren();
  const z = A.view.z, B = A.lastBuild; if (!B) return;
  const sel = A.sel, acc = getComputedStyle(document.documentElement).getPropertyValue('--sel').trim() || '#4f8fe8';
  const tl = toScreen({ x: 0, y: 0 });
  ov.append(sv('rect', { x: tl.x, y: tl.y, width: W() * z, height: H() * z, fill: 'none', stroke: 'rgba(128,128,128,.5)', 'stroke-width': 1 }));
  if (A.guides) {
    const g = { stroke: 'rgba(0,200,255,.55)', 'stroke-width': 1, 'stroke-dasharray': '4 4', fill: 'none' };
    const c = toScreen({ x: W() / 2, y: H() / 2 });
    ov.append(sv('line', { x1: c.x, y1: tl.y, x2: c.x, y2: tl.y + H() * z, ...g }), sv('line', { x1: tl.x, y1: c.y, x2: tl.x + W() * z, y2: c.y, ...g }));
    const m = A.P.style.margin; if (m > 0) ov.append(sv('rect', { x: tl.x + m * z, y: tl.y + m * z, width: (W() - 2 * m) * z, height: (H() - 2 * m) * z, ...g }));
  }
  for (const s of A.snapLines) {
    const a = toScreen(s[0]), b = toScreen(s[1]);
    ov.append(sv('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: '#ff3fa4', 'stroke-width': 1 }));
  }
  if (A.dropHint) ov.append(sv('path', { d: pathScreen(A.dropHint), fill: 'rgba(79,143,232,.25)', stroke: acc, 'stroke-width': 2 }));
  if (!sel) return;
  if (sel.k === 'cell') {
    const c = B.lay.cells.find(c => c.id === sel.id); if (!c || !c.poly.length) return;
    ov.append(sv('path', { d: pathScreen(G.polyPath(c.poly, A.P.style.radius)), fill: 'none', stroke: acc, 'stroke-width': 2 }));
    if (A.crop) cropFrame(B.dl.find(p => p.key === 'cell:' + sel.id), acc);
  } else if (sel.k === 'div') {
    const d = B.lay.dividers.find(d => d.id === sel.id); if (!d || !d.seg) return;
    const [a, b] = d.seg.map(toScreen);
    const pts = (d.pts || d.seg).map(toScreen);
    ov.append(sv('path', { d: 'M' + pts.map(q => q.x.toFixed(1) + ' ' + q.y.toFixed(1)).join('L'), fill: 'none', stroke: acc, 'stroke-width': 3, 'stroke-opacity': .6 }));
    const mp = d.pts ? pts[Math.floor(pts.length / 2)] : { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const bh = sv('rect', { x: mp.x - 6, y: mp.y - 6, width: 12, height: 12, transform: `rotate(45 ${mp.x} ${mp.y})`, class: 'h', 'data-h': 'bend', style: 'cursor:pointer' });
    bh.append(sv('title', {})); bh.firstChild.textContent = 'Træk for at bue linjen';
    ov.append(bh);
    ov.append(sv('circle', { cx: a.x, cy: a.y, r: 6, class: 'h ep', 'data-h': 'e0', style: 'cursor:crosshair' }));
    ov.append(sv('circle', { cx: b.x, cy: b.y, r: 6, class: 'h ep', 'data-h': 'e1', style: 'cursor:crosshair' }));
  } else if (sel.k === 'layer') {
    const L = layerById(sel.id); if (!L) return;
    const { pts } = layerCorners(L), sp = pts.map(toScreen);
    ov.append(sv('path', { d: `M${sp.map(p => p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join('L')}Z`, fill: 'none', stroke: acc, 'stroke-width': 1.5, 'stroke-dasharray': L.locked ? '4 3' : '' }));
    if (A.crop && L.type === 'image') { cropFrame(B.dl.find(p => p.key === 'layer:' + L.id), acc); return; }
    if (L.locked || L.hidden) return;
    if (L.detail) {
      const D = L.detail, r = Math.min(L.w, L.h) / 2 / (D.k || 3), c = toScreen(D), e = toScreen({ x: D.x + r, y: D.y });
      ov.append(sv('circle', { cx: c.x, cy: c.y, r: Math.max(4, r * A.view.z), fill: 'none', stroke: acc, 'stroke-width': 1.5, 'stroke-dasharray': '4 3' }));
      ov.append(sv('circle', { cx: e.x, cy: e.y, r: 5.5, class: 'h ep', 'data-h': 'dk', style: 'cursor:ew-resize' }));
    }
    const mid = (p, q) => ({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 });
    const hs = L.type === 'text' || lineLike(L)
      ? [['e', mid(sp[1], sp[2])], ['w', mid(sp[3], sp[0])]]
      : [['nw', sp[0]], ['n', mid(sp[0], sp[1])], ['ne', sp[1]], ['e', mid(sp[1], sp[2])], ['se', sp[2]], ['s', mid(sp[2], sp[3])], ['sw', sp[3]], ['w', mid(sp[3], sp[0])]];
    for (const [k, p] of hs) ov.append(sv('rect', { x: p.x - 4.5, y: p.y - 4.5, width: 9, height: 9, class: 'h', 'data-h': k, style: 'cursor:pointer' }));
    const top = mid(sp[0], sp[1]), cen = mid(sp[0], sp[2]);
    const dx = top.x - cen.x, dy = top.y - cen.y, dl = Math.hypot(dx, dy) || 1;
    const rp = { x: top.x + dx / dl * 22, y: top.y + dy / dl * 22 };
    ov.append(sv('line', { x1: top.x, y1: top.y, x2: rp.x, y2: rp.y, stroke: acc, 'stroke-width': 1 }));
    ov.append(sv('circle', { cx: rp.x, cy: rp.y, r: 5.5, class: 'h', 'data-h': 'rot', style: 'cursor:grab' }));
  }
}
function cropFrame(p, acc) {
  if (!p || !p.m) return;
  const info = STORE.info(p.img); if (!info) return;
  const pts = [{ x: 0, y: 0 }, { x: info.w, y: 0 }, { x: info.w, y: info.h }, { x: 0, y: info.h }].map(q => toScreen(G.M.ap(p.m, q)));
  ov.append(sv('path', { d: `M${pts.map(q => q.x.toFixed(1) + ' ' + q.y.toFixed(1)).join('L')}Z`, fill: 'rgba(79,143,232,.06)', stroke: acc, 'stroke-width': 1, 'stroke-dasharray': '5 4' }));
}

// ---------- Træffertest ----------
function hitLayer(p, includeLocked = false) {
  for (let i = A.P.layers.length - 1; i >= 0; i--) {
    const L = A.P.layers[i];
    if (L.hidden || (L.locked && !includeLocked)) continue;
    const { m, w, h } = layerCorners(L), q = G.M.ap(G.M.inv(m), p);
    const tol = 6 / A.view.z;
    if (L.type === 'shape' && L.shape === 'drawn') {
      const rr = Math.hypot(q.x / (w || 1), q.y / (h || 1)), band = (L.strokeW / 2 + 10 / A.view.z) / Math.max(1, Math.min(w, h));
      if (Math.abs(rr - 1) <= band + 0.08) return L;
      continue;
    }
    if (Math.abs(q.x) <= w + (lineLike(L) ? tol : 0) && Math.abs(q.y) <= h + (lineLike(L) ? tol : 0)) return L;
  }
  return null;
}
function hitDetailMarker(p) {
  for (let i = A.P.layers.length - 1; i >= 0; i--) {
    const L = A.P.layers[i];
    if (!L.detail || L.hidden || L.locked) continue;
    const r = Math.min(L.w, L.h) / 2 / (L.detail.k || 3);
    if (Math.hypot(p.x - L.detail.x, p.y - L.detail.y) <= Math.max(r, 12 / A.view.z)) return L;
  }
  return null;
}
function hitDivider(p) {
  const B = A.lastBuild; if (!B) return null;
  let best = null, bd = 8 / A.view.z;
  for (const d of B.lay.dividers) {
    if (!d.seg) continue;
    const pts = d.pts || d.seg;
    for (let i = 0; i < pts.length - 1; i++) { const dd = G.segDist(p, pts[i], pts[i + 1]); if (dd < bd) { bd = dd; best = d; } }
  }
  return best;
}
function hitCell(p) {
  const B = A.lastBuild; if (!B) return null;
  for (const c of B.lay.cells) if (c.poly.length && G.pointInPoly(p, c.poly)) return c;
  // i afstanden mellem felter: nærmeste rå polygon
  for (const c of B.lay.cells) if (c.raw.length && G.pointInPoly(p, c.raw)) return c;
  return null;
}
function select(s) { A.sel = s; if (!s) A.crop = false; refreshPanels(); requestRender(); }
function validateSel() {
  const s = A.sel; if (!s) return;
  if (s.k === 'layer' && !layerById(s.id)) A.sel = null;
  if (s.k === 'cell' && !leafIds().includes(s.id)) A.sel = null;
  if (s.k === 'div' && !G.splits(A.P.layout.tree).some(n => n.id === s.id)) A.sel = null;
}

// ---------- Transformationer ----------
function frameFor(sel) {
  const B = A.lastBuild || R.build(A.P, { imgInfo: STORE.info, preview: true });
  if (sel.k === 'cell') {
    const c = B.lay.cells.find(c => c.id === sel.id); if (!c) return null;
    return { F: A.P.layout.ba === 'overlap' ? B.lay.R : c.bbox, rot: 0, t: A.P.cells[sel.id] };
  }
  const L = layerById(sel.id); if (!L || L.type !== 'image') return null;
  return { F: R.imageFrame(L), rot: L.rot || 0, t: L.t };
}
function panImage(sel, dx, dy) {
  const f = frameFor(sel); if (!f || !f.t || !f.t.img) return;
  const info = STORE.info(f.t.img); if (!info) return;
  const t = f.t, th = ((t.rot || 0) + f.rot) * Math.PI / 180;
  const c = Math.abs(Math.cos((t.rot || 0) * Math.PI / 180)), s = Math.abs(Math.sin((t.rot || 0) * Math.PI / 180));
  const F = f.F;
  const s0 = t.fit === 'fit' ? Math.min(F.w / (info.w * c + info.h * s), F.h / (info.w * s + info.h * c)) : Math.max((F.w * c + F.h * s) / info.w, (F.w * s + F.h * c) / info.h);
  const sc = s0 * (t.zoom || 1);
  const ux = (dx * Math.cos(-th) - dy * Math.sin(-th)) / sc, uy = (dx * Math.sin(-th) + dy * Math.cos(-th)) / sc;
  t.fx -= ux / info.w; t.fy -= uy / info.h;
  G.clampFocus(F, info.w, info.h, t);
}
function zoomImage(sel, f) {
  const fr = frameFor(sel); if (!fr || !fr.t) return;
  const t = fr.t; t.zoom = clamp((t.zoom || 1) * f, t.fit === 'fit' ? 0.1 : 1, 20);
  const info = t.img && STORE.info(t.img); if (info) G.clampFocus(fr.F, info.w, info.h, t);
}

// ---------- Skillelinjer ----------
function regionBounds(node) {
  const B = A.lastBuild; const d = B && B.lay.dividers.find(d => d.id === node.id);
  if (!d) return { lo: 0, hi: 1 };
  const R2 = B.lay.R, bb = G.bbox(d.region);
  return node.d === 'v' ? { lo: (bb.x - R2.x) / R2.w, hi: (bb.x + bb.w - R2.x) / R2.w } : { lo: (bb.y - R2.y) / R2.h, hi: (bb.y + bb.h - R2.y) / R2.h };
}
function remap(node, side, dir, lo, oldA, newA, oldB, newB) {
  // Flyt efterkommende linjer med samme retning proportionalt, så nabofelter tilpasser sig
  const f = (v, o, n) => side === 0 ? lo + (v - lo) * ((n - lo) / ((o - lo) || 1e-9)) : lo - (lo - v) * ((lo - n) / ((lo - o) || 1e-9));
  (function rec(nd) {
    if (!nd || nd.k !== 'split') return;
    if (nd.d === dir) { nd.a = f(nd.a, oldA, newA); nd.b = f(nd.b, oldB, newB); }
    rec(nd.c[0]); rec(nd.c[1]);
  })(node);
}
function setSplit(node, a, b) {
  const tree = A.P.layout.tree;
  const before = JSON.stringify(tree);
  const rb = regionBounds(node);
  const oa = node.a, ob = node.b;
  node.a = a; node.b = b;
  remap(node.c[0], 0, node.d, rb.lo, oa, a, ob, b);
  remap(node.c[1], 1, node.d, rb.hi, oa, a, ob, b);
  if (!G.validLayout(tree, W(), H(), { margin: A.P.style.margin })) {
    A.P.layout.tree = JSON.parse(before);
    return false;
  }
  return true;
}
function findSplit(id) { const r = G.findNode(A.P.layout.tree, id); return r ? r.node : null; }
// Linjens placering og vinkel (grader) til panelet
function splitInfo(node) {
  const R2 = (A.lastBuild || {}).lay ? A.lastBuild.lay.R : { w: W(), h: H() };
  const pos = (node.a + node.b) / 2;
  const ang = node.d === 'v' ? Math.atan2((node.b - node.a) * R2.w, R2.h) : Math.atan2((node.b - node.a) * R2.h, R2.w);
  return { pos, ang: ang * 180 / Math.PI };
}
function splitFromInfo(node, pos, angDeg) {
  const R2 = A.lastBuild.lay.R, t = Math.tan(angDeg * Math.PI / 180);
  const delta = node.d === 'v' ? t * R2.h / R2.w : t * R2.w / R2.h;
  return setSplit(node, pos - delta / 2, pos + delta / 2);
}

// ---------- Layout ----------
function cellOrder() { return leafIds().map(id => A.P.cells[id]).filter(Boolean); }
function usedCounts() {
  const m = new Map();
  for (const id of leafIds()) { const c = A.P.cells[id]; if (c && c.img) m.set(c.img, (m.get(c.img) || 0) + 1); }
  for (const L of A.P.layers) if (L.type === 'image' && L.img) m.set(L.img, (m.get(L.img) || 0) + 1);
  return m;
}
function unusedImages() { const u = usedCounts(); return [...STORE.images.keys()].filter(id => !u.has(id)); }
// Collagetype: trad, skraa, ba, free eller pip. Skift af type rydder de gamle lag.
const typeOf = def => !def ? 'trad' : def.cat === 'single' ? 'trad' : def.cat;
function setType(t, force = false) {
  if (force || (A.P.type || 'trad') !== t) { A.P.layers = []; A.sel = null; A.crop = false; A.pickDetail = null; }
  A.P.type = t;
}
function applyLayout(def, tree) {
  const old = cellOrder();
  const wasBA = !!A.P.layout.ba;
  tree = tree || def.build();
  A.P.layout = { id: def ? def.id : 'custom', kind: def ? def.cat : 'trad', tree, ba: def && def.ba || null };
  A.P.cells = {}; A.P.lineStyles = {}; A.P.hiddenDiv = {};
  const ids = leafIds();
  ids.forEach((id, i) => { if (old[i]) A.P.cells[id] = old[i]; });
  // fyld tomme felter med ubrugte billeder
  const un = unusedImages().concat(old.slice(ids.length).map(c => c && c.img).filter(Boolean));
  const extra = [...new Set(un)];
  for (const id of ids) { if (!A.P.cells[id] || !A.P.cells[id].img) { const img = extra.shift(); A.P.cells[id] = Object.assign(A.P.cells[id] || defCell(), { img: img || null }); } }
  if (wasBA && !A.P.layout.ba) A.P.layers = A.P.layers.filter(L => L.role !== 'label');
  setType(typeOf(def));
  if (A.P.layout.ba) ensureLabels(true);
  A.sel = null; A.crop = false;
  changed();
}
function ensureLabels(reposition) {
  const have = A.P.layers.filter(L => L.role === 'label');
  if (!A.P.ba.labels) { A.P.layers = A.P.layers.filter(L => L.role !== 'label'); return; }
  const B = R.build(A.P, { imgInfo: STORE.info });
  const cells = B.lay.cells.filter(c => c.poly.length);
  if (cells.length < 2) return;
  const sz = Math.round(Math.min(W(), H()) * 0.04), pad = Math.round(sz * 0.45), mg = Math.round(Math.min(W(), H()) * 0.03);
  const texts = [have[0] ? have[0].text : 'Før', have[1] ? have[1].text : 'Efter'];
  const c0 = cells[0], c1 = cells[1];
  const cen0 = { x: c0.bbox.x + c0.bbox.w / 2, y: c0.bbox.y + c0.bbox.h / 2 };
  const corners = b => [{ x: b.x, y: b.y, ax: 1, ay: 1 }, { x: b.x + b.w, y: b.y, ax: -1, ay: 1 }, { x: b.x + b.w, y: b.y + b.h, ax: -1, ay: -1 }, { x: b.x, y: b.y + b.h, ax: 1, ay: -1 }];
  const k2 = corners(c1.bbox).sort((p, q) => Math.hypot(q.x - cen0.x, q.y - cen0.y) - Math.hypot(p.x - cen0.x, p.y - cen0.y))[0];
  const k1 = corners(c0.bbox)[0];
  [k1, k2].forEach((k, i) => {
    let L = have[i];
    if (!L) { L = newText(texts[i], { role: 'label', size: sz, weight: 700, color: '#ffffff', bg: { color: '#000000', opacity: 0.6, pad }, auto: true, name: i ? 'Mærkat: efter' : 'Mærkat: før' }); A.P.layers.push(L); }
    else if (!reposition) return;
    const wdt = labelWidth(L);
    L.w = wdt; L.x = k.x + k.ax * (mg + wdt / 2); L.y = k.y + k.ay * (mg + (L.size * L.lh + 2 * L.bg.pad) / 2);
  });
}
function labelWidth(L) { const c = R.wrapText({ ...L, w: 1e6 }); const m = document.createElement('canvas').getContext('2d'); m.font = R.fontCss(L.font, L.size, L.weight); return Math.ceil(Math.max(...c.lines.map(s => m.measureText(s).width)) + 2 * c.pad + 2); }
function splitCell(id, dir) {
  const r = G.findNode(A.P.layout.tree, id); if (!r) return;
  const B = A.lastBuild, c = B.lay.cells.find(c => c.id === id); if (!c) return;
  const R2 = B.lay.R;
  if (!dir) dir = c.bbox.w >= c.bbox.h ? 'v' : 'h';
  const pos = dir === 'v' ? (c.bbox.x + c.bbox.w / 2 - R2.x) / R2.w : (c.bbox.y + c.bbox.h / 2 - R2.y) / R2.h;
  const nl = LAYOUTS.Lf();
  const sp = { k: 'split', d: dir, a: pos, b: pos, id: LAYOUTS.nid(), c: [r.node, nl] };
  if (r.parent) r.parent.c[r.parent.c.indexOf(r.node)] = sp; else A.P.layout.tree = sp;
  const img = unusedImages()[0] || null;
  A.P.cells[nl.id] = defCell(img);
  A.P.layout.id = 'custom';
  select({ k: 'cell', id: nl.id }); changed();
}
function removeCell(id) {
  const r = G.findNode(A.P.layout.tree, id); if (!r || !r.parent) { if (A.P.cells[id]) { A.P.cells[id].img = null; changed(); } return; }
  const tree = A.P.layout.tree, sib = r.parent.c[0] === r.node ? r.parent.c[1] : r.parent.c[0];
  const gp = G.findNode(tree, r.parent.id).parent;
  if (gp) gp.c[gp.c.indexOf(r.parent)] = sib; else A.P.layout.tree = sib;
  delete A.P.cells[id]; A.P.layout.id = 'custom';
  select(null); changed();
}
function swapCells(a, b) { const t = A.P.cells[a]; A.P.cells[a] = A.P.cells[b]; A.P.cells[b] = t; changed(); }

// ---------- Lag ----------
function newImageLayer(img, o = {}) {
  o = Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
  delete o.img; delete o.skip;
  const m = Math.min(W(), H());
  let w = o.w || W() * 0.3, h = o.h;
  if (!h) { const inf = img && STORE.info(img); h = inf ? w * inf.h / inf.w : w * 0.75; }
  return Object.assign({ id: lid(), type: 'image', name: o.name || 'Indsat billede', img: img || null, x: W() / 2, y: H() / 2, w, h, rot: 0, shape: 'rect', radius: 0, opacity: 1,
    border: { width: Math.round(m * 0.006), color: '#ffffff', opacity: 1 }, shadow: { on: false, color: '#000000', dx: 0, dy: Math.round(m * 0.006), blur: Math.round(m * 0.02), opacity: 0.45 },
    t: defCell(img), lockRatio: true, locked: false, hidden: false }, o, { t: Object.assign(defCell(img), o.t || {}) });
}
function newText(text, o = {}) {
  const m = Math.min(W(), H());
  return Object.assign({ id: lid(), type: 'text', name: o.name || 'Tekst', text, x: W() / 2, y: H() / 2, w: W() * 0.6, rot: 0, font: 'Helvetica', size: Math.round(m * 0.05), weight: 400, color: '#ffffff', lh: 1.2, align: 'left', bg: { color: '#000000', opacity: 0, pad: Math.round(m * 0.015) }, opacity: 1, locked: false, hidden: false }, o, { bg: Object.assign({ color: '#000000', opacity: 0, pad: Math.round(m * 0.015) }, o.bg || {}) });
}
function newShape(shape, o = {}) {
  const m = Math.min(W(), H());
  return Object.assign({ id: lid(), type: 'shape', shape, name: o.name || 'Form', x: W() / 2, y: H() / 2, w: m * 0.3, h: m * 0.3, rot: 0, fill: '#ffffff', fillOp: shape === 'line' || shape === 'arrow' ? 0 : 1, stroke: '#ffffff', strokeW: shape === 'line' ? Math.round(m * 0.006) : 0, strokeOp: 1, style: 'solid', radius: 0, opacity: 1,
    shadow: { on: false, color: '#000000', dx: 0, dy: Math.round(m * 0.006), blur: Math.round(m * 0.02), opacity: 0.45 }, locked: false, hidden: false }, o);
}
function addLayer(L, selectIt = true) { A.P.layers.push(L); if (selectIt) A.sel = { k: 'layer', id: L.id }; A.crop = false; changed(); }
function duplicateLayer(id) {
  const L = layerById(id); if (!L) return;
  const c = JSON.parse(JSON.stringify(L)); c.id = lid(); c.name = L.name + ' (kopi)'; c.x += Math.min(W(), H()) * 0.03; c.y += Math.min(W(), H()) * 0.03; c.role = undefined;
  A.P.layers.splice(A.P.layers.indexOf(L) + 1, 0, c); select({ k: 'layer', id: c.id }); changed();
}
function deleteLayer(id) { A.P.layers = A.P.layers.filter(l => l.id !== id); if (A.sel && A.sel.id === id) A.sel = null; changed(); }
function moveLayer(id, dir) {
  const a = A.P.layers, i = a.findIndex(l => l.id === id); if (i < 0) return;
  const j = dir === 'top' ? a.length - 1 : dir === 'bottom' ? 0 : clamp(i + dir, 0, a.length - 1);
  const [L] = a.splice(i, 1); a.splice(j, 0, L); changed();
}

// ---------- Magnetisk placering ----------
function snapMove(L, nx, ny) {
  A.snapLines = [];
  if (!A.snap) return { x: nx, y: ny };
  const tol = 7 / A.view.z;
  const { w, h } = layerCorners(L);
  const rot = (L.rot || 0) * Math.PI / 180, c = Math.abs(Math.cos(rot)), s = Math.abs(Math.sin(rot));
  const hw = w * c + h * s, hh = w * s + h * c;
  const xs = [0, W() / 2, W()], ys = [0, H() / 2, H()];
  const m = A.P.style.margin; if (m > 0) { xs.push(m, W() - m); ys.push(m, H() - m); }
  for (const c2 of (A.lastBuild ? A.lastBuild.lay.cells : [])) if (c2.poly.length) { xs.push(c2.bbox.x, c2.bbox.x + c2.bbox.w); ys.push(c2.bbox.y, c2.bbox.y + c2.bbox.h); }
  for (const o of A.P.layers) {
    if (o === L || o.hidden) continue;
    const k = layerCorners(o), bb = G.bbox(k.pts);
    xs.push(bb.x, bb.x + bb.w / 2, bb.x + bb.w); ys.push(bb.y, bb.y + bb.h / 2, bb.y + bb.h);
  }
  let bx = null, by = null;
  for (const off of [-hw, 0, hw]) for (const x of xs) { const d = Math.abs(nx + off - x); if (d < tol && (!bx || d < bx.d)) bx = { d, x: x - off, line: x }; }
  for (const off of [-hh, 0, hh]) for (const y of ys) { const d = Math.abs(ny + off - y); if (d < tol && (!by || d < by.d)) by = { d, y: y - off, line: y }; }
  if (bx) { nx = bx.x; A.snapLines.push([{ x: bx.line, y: 0 }, { x: bx.line, y: H() }]); }
  if (by) { ny = by.y; A.snapLines.push([{ x: 0, y: by.line }, { x: W(), y: by.line }]); }
  return { x: nx, y: ny };
}

// ---------- Pointerhåndtering ----------
const ptrs = new Map();
let drag = null, spaceDown = false;
function evPos(e) { const r = vp().getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
function onDown(e) {
  if (e.button === 2) return;
  if (e.target.closest && e.target.closest('#empty')) return;
  // Tomt projekt: første klik viser importkortet, næste klik skjuler det igen
  if (!STORE.images.size && !A.P.layers.length && e.button === 0 && !spaceDown) { A.showEmpty = !A.showEmpty; requestRender(); }
  vp().focus({ preventScroll: true });
  const sp = evPos(e);
  ptrs.set(e.pointerId, sp);
  vp().setPointerCapture(e.pointerId);
  if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()];
    drag = { mode: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y), z0: A.view.z, c0: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, vx: A.view.x, vy: A.view.y, last: 1 };
    return;
  }
  if (ptrs.size > 2) return;
  const p = toDesign(sp.x, sp.y);
  const h = e.target.closest && e.target.closest('.h');
  if (e.button === 1 || spaceDown) { drag = { mode: 'pan', s: sp, vx: A.view.x, vy: A.view.y }; vp().classList.add('panning'); return; }
  if (A.pickDetail) {
    const L = layerById(A.pickDetail); A.pickDetail = null; vp().classList.remove('picking');
    if (L && L.detail) { L.detail.x = clamp(p.x, 0, W()); L.detail.y = clamp(p.y, 0, H()); A.sel = { k: 'layer', id: L.id }; changed(); return; }
    if (L && L.shape === 'drawn') { L.x = clamp(p.x, 0, W()); L.y = clamp(p.y, 0, H()); A.sel = { k: 'layer', id: L.id }; changed(); return; }
    if (L && L.shape === 'arrow') { const th = (L.rot || 0) * Math.PI / 180; L.x = p.x - Math.cos(th) * L.w / 2; L.y = p.y - Math.sin(th) * L.w / 2; A.sel = { k: 'layer', id: L.id }; changed(); return; }
  }
  if (h && A.sel && h.dataset.h === 'dk') { drag = { mode: 'detK', L: layerById(A.sel.id) }; return; }
  if (h && A.sel) {
    const k = h.dataset.h;
    if (A.sel.k === 'div' && k === 'bend') { const n = findSplit(A.sel.id); drag = { mode: 'bend', node: n, p0: p, c0: n.bend || 0 }; return; }
    if (A.sel.k === 'div') { const n = findSplit(A.sel.id); drag = { mode: k === 'mid' ? 'divMove' : 'divEnd', end: k === 'e1' ? 1 : 0, node: n, p0: p, a0: n.a, b0: n.b, seg: A.lastBuild.lay.dividers.find(d => d.id === n.id).seg }; return; }
    const L = layerById(A.sel.id);
    if (k === 'rot') { drag = { mode: 'rot', L }; return; }
    drag = { mode: 'resize', L, h: k, x0: L.x, y0: L.y, w0: L.w, h0: L.h, size0: L.size };
    return;
  }
  // Beskæringstilstand: flyt fotografiet inden for rammen
  if (A.crop && A.sel) {
    const inSel = A.sel.k === 'cell' ? (hitCell(p) || {}).id === A.sel.id : (hitLayer(p, true) || {}).id === A.sel.id;
    if (inSel) { drag = { mode: 'crop', last: p }; return; }
    A.crop = false;
  }
  const DM = hitDetailMarker(p);
  if (DM && hitLayer(p) !== DM) { select({ k: 'layer', id: DM.id }); drag = { mode: 'detMove', L: DM, dx: DM.detail.x - p.x, dy: DM.detail.y - p.y }; return; }
  const L = hitLayer(p);
  if (L) {
    select({ k: 'layer', id: L.id });
    drag = { mode: 'move', L, p0: p, x0: L.x, y0: L.y, moved: false };
    return;
  }
  const d = hitDivider(p);
  if (d && !A.P.hiddenDiv[d.id]) { const n = findSplit(d.id); select({ k: 'div', id: d.id }); drag = { mode: 'divMove', node: n, p0: p, a0: n.a, b0: n.b }; return; }
  const c = hitCell(p);
  if (c) { select({ k: 'cell', id: c.id }); drag = { mode: 'cellDrag', id: c.id, s: sp, moved: false }; return; }
  select(null);
  drag = { mode: 'pan', s: sp, vx: A.view.x, vy: A.view.y, soft: true };
}
function onMove(e) {
  if (!ptrs.has(e.pointerId)) return;
  const sp = evPos(e); ptrs.set(e.pointerId, sp);
  if (!drag) return;
  if (drag.mode === 'pinch') {
    if (ptrs.size < 2) return;
    const [a, b] = [...ptrs.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y), c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    if (A.crop && A.sel) { zoomImage(A.sel, d / drag.d0 / drag.last); drag.last = d / drag.d0; changed(true); return; }
    const z = clamp(drag.z0 * d / drag.d0, 0.01, 16), k = z / drag.z0;
    A.view = { z, x: c.x - (drag.c0.x - drag.vx) * k, y: c.y - (drag.c0.y - drag.vy) * k, auto: false };
    requestRender(); return;
  }
  const p = toDesign(sp.x, sp.y);
  if (drag.mode === 'pan') {
    if (drag.soft && Math.hypot(sp.x - drag.s.x, sp.y - drag.s.y) < 4) return;
    A.view.x = drag.vx + sp.x - drag.s.x; A.view.y = drag.vy + sp.y - drag.s.y; A.view.auto = false; requestRender(); return;
  }
  if (drag.mode === 'crop') { panImage(A.sel, p.x - drag.last.x, p.y - drag.last.y); drag.last = p; changed(true); return; }
  if (drag.mode === 'move') {
    if (drag.L.locked) return;
    if (!drag.moved && Math.hypot(p.x - drag.p0.x, p.y - drag.p0.y) * A.view.z < 3) return;
    drag.moved = true;
    const s = snapMove(drag.L, drag.x0 + p.x - drag.p0.x, drag.y0 + p.y - drag.p0.y);
    drag.L.x = s.x; drag.L.y = s.y; changed(true); return;
  }
  if (drag.mode === 'detMove') { const D = drag.L.detail; D.x = clamp(p.x + drag.dx, 0, W()); D.y = clamp(p.y + drag.dy, 0, H()); changed(true); return; }
  if (drag.mode === 'detK') { const L = drag.L, D = L.detail, dist = Math.max(1, Math.hypot(p.x - D.x, p.y - D.y)); D.k = round(clamp(Math.min(L.w, L.h) / 2 / dist, 1.2, 20), 2); changed(true); return; }
  if (drag.mode === 'rot') {
    const L = drag.L; let a = Math.atan2(p.y - L.y, p.x - L.x) * 180 / Math.PI + 90;
    if (e.shiftKey) a = Math.round(a / 15) * 15;
    a = ((a + 180) % 360 + 360) % 360 - 180;
    L.rot = round(a, 1); changed(true); return;
  }
  if (drag.mode === 'resize') { resizeLayer(drag, p, e.shiftKey, e.altKey); changed(true); return; }
  if (drag.mode === 'bend') {
    const n = drag.node, L2 = G.splitLine(n, A.lastBuild.lay.R), len = Math.hypot(L2.d.x, L2.d.y) || 1, nl = Math.hypot(L2.n.x, L2.n.y) || 1;
    const dist = ((p.x - drag.p0.x) * L2.n.x + (p.y - drag.p0.y) * L2.n.y) / nl;
    let c = clamp(drag.c0 + dist / len, -0.5, 0.5); if (Math.abs(c) < 0.008) c = 0;
    const old = n.bend; n.bend = round(c, 4);
    if (!G.validLayout(A.P.layout.tree, W(), H(), { margin: A.P.style.margin })) n.bend = old;
    changed(true); return;
  }
  if (drag.mode === 'divMove') {
    const n = drag.node, R2 = A.lastBuild.lay.R;
    const dd = n.d === 'v' ? (p.x - drag.p0.x) / R2.w : (p.y - drag.p0.y) / R2.h;
    if (setSplit(n, drag.a0 + dd, drag.b0 + dd)) { drag.p0 = p; drag.a0 = n.a; drag.b0 = n.b; }
    changed(true); return;
  }
  if (drag.mode === 'divEnd') {
    const n = drag.node, R2 = A.lastBuild.lay.R, seg = drag.seg;
    const fixed = seg[1 - drag.end], moving = seg[drag.end];
    const np = n.d === 'v' ? { x: p.x, y: moving.y } : { x: moving.x, y: p.y };
    const N = q => ({ x: (q.x - R2.x) / R2.w, y: (q.y - R2.y) / R2.h });
    const f = N(fixed), m = N(np);
    let a, b;
    if (n.d === 'v') { if (Math.abs(m.y - f.y) < 1e-6) return; const k = (m.x - f.x) / (m.y - f.y); a = f.x - k * f.y; b = a + k; }
    else { if (Math.abs(m.x - f.x) < 1e-6) return; const k = (m.y - f.y) / (m.x - f.x); a = f.y - k * f.x; b = a + k; }
    if (setSplit(n, a, b)) { const d = R.build(A.P, { imgInfo: STORE.info }).lay.dividers.find(d => d.id === n.id); if (d && d.seg) drag.seg = drag.end === 0 ? [d.seg[0], d.seg[1]] : d.seg; }
    changed(true); return;
  }
  if (drag.mode === 'cellDrag') {
    if (!drag.moved && Math.hypot(sp.x - drag.s.x, sp.y - drag.s.y) < 6) return;
    drag.moved = true;
    const c = hitCell(p);
    A.dropHint = c && c.id !== drag.id ? G.polyPath(c.poly.length ? c.poly : c.raw) : null;
    requestRender();
  }
}
function resizeLayer(d, p, shift, alt) {
  if (d.L.auto) d.L.auto = false;
  const L = d.L, hx = d.h.includes('e') ? 1 : d.h.includes('w') ? -1 : 0, hy = d.h.includes('s') ? 1 : d.h.includes('n') ? -1 : 0;
  const th = (L.rot || 0) * Math.PI / 180, c = Math.cos(th), s = Math.sin(th);
  const h0 = L.type === 'text' ? (L._h || 0) : d.h0;
  const center = alt;
  const A0 = center ? { x: d.x0, y: d.y0 } : { x: d.x0 + c * (-hx * d.w0 / 2) - s * (-hy * h0 / 2), y: d.y0 + s * (-hx * d.w0 / 2) + c * (-hy * h0 / 2) };
  const vx = (p.x - A0.x) * c + (p.y - A0.y) * s, vy = -(p.x - A0.x) * s + (p.y - A0.y) * c;
  const k = center ? 2 : 1, min = 8 / A.view.z;
  let nw = hx ? Math.max(min, hx * vx * k) : d.w0, nh = hy ? Math.max(min, hy * vy * k) : d.h0;
  const lock = (L.lockRatio && L.type !== 'text' && !lineLike(L)) || shift;
  if (lock && L.type !== 'text' && hx && hy) { const f = Math.max(nw / d.w0, nh / d.h0); nw = d.w0 * f; nh = d.h0 * f; }
  else if (lock && L.type !== 'text' && (hx || hy)) { if (hx) nh = d.h0 * nw / d.w0; else nw = d.w0 * nh / d.h0; }
  L.w = nw; if (L.type !== 'text') L.h = nh;
  if (center) { L.x = d.x0; L.y = d.y0; return; }
  const hh = L.type === 'text' ? h0 : L.h;
  const ox = hx * L.w / 2, oy = hy * hh / 2;
  L.x = A0.x + c * ox - s * oy; L.y = A0.y + s * ox + c * oy;
}
function onUp(e) {
  ptrs.delete(e.pointerId);
  try { vp().releasePointerCapture(e.pointerId); } catch (er) { /* */ }
  if (!drag) return;
  const d = drag;
  if (d.mode === 'pinch') { if (ptrs.size === 0) { drag = null; if (A.crop) changed(); } return; }
  drag = null; vp().classList.remove('panning'); A.snapLines = [];
  if (d.mode === 'cellDrag') {
    A.dropHint = null;
    if (d.moved) { const c = hitCell(toDesign(...Object.values(evPos(e)))); if (c && c.id !== d.id) { swapCells(d.id, c.id); select({ k: 'cell', id: c.id }); return; } }
    requestRender(); return;
  }
  if (d.mode === 'pan') { if (d.soft) requestRender(); return; }
  changed();
}
function onDbl(e) {
  const sp = evPos(e), p = toDesign(sp.x, sp.y);
  const L = hitLayer(p);
  if (L) {
    if (L.type === 'image' && L.detail) { A.pickDetail = L.id; toast('Klik på det sted i billedet, der skal forstørres.'); requestRender(); return; }
    if (L.type === 'image') { if (!L.img) { pickImage(id => { L.img = id; L.t = defCell(id); changed(); }); return; } A.sel = { k: 'layer', id: L.id }; A.crop = !A.crop; refresh(); return; }
    if (L.type === 'text') { select({ k: 'layer', id: L.id }); setTimeout(() => { const t = $('#props textarea'); if (t) { t.focus(); t.select(); } }, 30); return; }
    return;
  }
  const c = hitCell(p);
  if (c) {
    const cell = A.P.cells[c.id];
    if (!cell || !cell.img) { A.sel = { k: 'cell', id: c.id }; pickImage(id => { A.P.cells[c.id] = Object.assign(cell || defCell(), defCell(id)); changed(); }); return; }
    A.sel = { k: 'cell', id: c.id }; A.crop = !A.crop; refresh();
  }
}
function onWheel(e) {
  e.preventDefault();
  const sp = evPos(e);
  if (A.crop && A.sel && !e.ctrlKey) { zoomImage(A.sel, Math.exp(-e.deltaY * 0.0015)); changed(true); clearTimeout(onWheel.t); onWheel.t = setTimeout(() => changed(), 350); return; }
  if (e.ctrlKey || e.metaKey) { zoomAt(A.view.z * Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0025)), sp.x, sp.y); return; }
  A.view.x -= e.deltaX; A.view.y -= e.deltaY; A.view.auto = false; requestRender();
}

// ---------- Tastatur ----------
function isTyping(e) { const t = e.target; return t && (t.tagName === 'INPUT' && !['range', 'checkbox', 'color', 'button'].includes(t.type) || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable); }
function onKey(e) {
  const mod = e.metaKey || e.ctrlKey, k = e.key;
  if (!$('#modal').classList.contains('hidden')) { if (k === 'Escape') closeModal(); return; }
  if (mod && k.toLowerCase() === 's') { e.preventDefault(); saveProject(); return; }
  if (mod && k.toLowerCase() === 'o') { e.preventDefault(); $('#fileProj').click(); return; }
  if (mod && k.toLowerCase() === 'e') { e.preventDefault(); openExport(); return; }
  if (isTyping(e)) return;
  if (mod && k.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (mod && k.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
  if (mod && k.toLowerCase() === 'd') { e.preventDefault(); if (A.sel && A.sel.k === 'layer') duplicateLayer(A.sel.id); return; }
  if (mod && k === '0') { e.preventDefault(); fitView(); return; }
  if (mod && k === '1') { e.preventDefault(); const { w, h } = viewSize(); A.view.auto = false; zoomAt(1, w / 2, h / 2); return; }
  if (mod && (k === '+' || k === '=')) { e.preventDefault(); zoomCenter(1.25); return; }
  if (mod && k === '-') { e.preventDefault(); zoomCenter(0.8); return; }
  if (k === ' ') { if (!spaceDown) { spaceDown = true; vp().classList.add('space'); } e.preventDefault(); return; }
  if (k === 'Escape' && A.pickDetail) { A.pickDetail = null; vp().classList.remove('picking'); toast('Markeringen kan trækkes rundt på billedet.'); return; }
  if (k === 'Escape' && A.showEmpty) { A.showEmpty = false; requestRender(); return; }
  if (k === 'Escape') { if (A.crop) { A.crop = false; refresh(); } else select(null); closeMobile(); return; }
  if (k === 'Enter' && A.sel && (A.sel.k === 'cell' || (layerById(A.sel.id) || {}).type === 'image')) { A.crop = !A.crop; refresh(); return; }
  if ((k === 'Delete' || k === 'Backspace') && A.sel) {
    e.preventDefault();
    if (A.sel.k === 'layer') { const L = layerById(A.sel.id); if (L && !L.locked) deleteLayer(L.id); }
    else if (A.sel.k === 'cell') { if (A.crop) return; leafIds().length > 1 ? removeCell(A.sel.id) : removeCell(A.sel.id); }
    return;
  }
  if (k.startsWith('Arrow') && A.sel) {
    e.preventDefault();
    const dx = k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0, dy = k === 'ArrowUp' ? -1 : k === 'ArrowDown' ? 1 : 0;
    const big = e.shiftKey ? 10 : 1;
    if (A.sel.k === 'layer') { const L = layerById(A.sel.id); if (!L || L.locked) return; const st = Math.max(1, Math.round(1 / A.view.z)) * big; L.x += dx * st; L.y += dy * st; }
    else if (A.sel.k === 'div') { const n = findSplit(A.sel.id); const st = 0.001 * big, d = n.d === 'v' ? dx : dy; setSplit(n, n.a + d * st, n.b + d * st); }
    else if (A.sel.k === 'cell' && A.crop) { panImage(A.sel, -dx * 4 * big / A.view.z, -dy * 4 * big / A.view.z); }
    changed(true); clearTimeout(onKey.t); onKey.t = setTimeout(() => changed(), 400);
  }
}
function onKeyUp(e) { if (e.key === ' ') { spaceDown = false; vp().classList.remove('space'); } }

// ---------- Import ----------
async function importFiles(files, target) {
  files = [...files].filter(f => f && (f.type.startsWith('image/') || STORE.extType(f.name)));
  if (!files.length) { toast('Ingen billedfiler fundet.', 'warn'); return []; }
  busy(true, `Importerer ${files.length} billede${files.length > 1 ? 'r' : ''} …`);
  const added = [], errs = [];
  for (const f of files) {
    try { added.push(await STORE.addBlob(f, f.name || 'udklip.png')); } catch (e) { errs.push(e.message); }
    await tick();
  }
  busy(false);
  if (errs.length) showError('Nogle filer kunne ikke importeres', errs);
  if (!added.length) return [];
  if (target) target(added.map(r => r.id));
  else {
    const ids = added.map(r => r.id);
    if (A.P.layout.tree) {
      for (const lidv of leafIds()) { const c = A.P.cells[lidv]; if ((!c || !c.img) && ids.length) A.P.cells[lidv] = Object.assign(c || defCell(), defCell(ids.shift())); }
    }
  }
  toast(`${added.length} billede${added.length > 1 ? 'r' : ''} importeret.`);
  if (STORE.images.size && A.view.auto) fitView();
  changed();
  return added;
}
function placeAtPoint(id, p) {
  const L = hitLayer(p);
  if (L && L.type === 'image') { L.img = id; L.t = defCell(id); changed(); return; }
  const c = hitCell(p);
  if (c) { A.P.cells[c.id] = Object.assign(A.P.cells[c.id] || defCell(), defCell(id)); select({ k: 'cell', id: c.id }); changed(); return; }
  const nl = newImageLayer(id, { name: STORE.images.get(id).name, border: { width: 0, color: '#ffffff', opacity: 1 } });
  nl.x = p.x; nl.y = p.y; addLayer(nl);
}
// ---------- Start ----------
function initCanvas() {
  cv = $('#cv'); ctx = cv.getContext('2d'); ov = $('#ov');
  const v = vp();
  v.addEventListener('pointerdown', onDown);
  v.addEventListener('pointermove', onMove);
  v.addEventListener('pointerup', onUp);
  v.addEventListener('pointercancel', onUp);
  v.addEventListener('dblclick', onDbl);
  v.addEventListener('wheel', onWheel, { passive: false });
  v.addEventListener('contextmenu', e => e.preventDefault());
  // Safari: knibebevægelser på pegeplade
  let gz = 1;
  v.addEventListener('gesturestart', e => { e.preventDefault(); gz = A.view.z; });
  v.addEventListener('gesturechange', e => { e.preventDefault(); const sp = evPos(e); zoomAt(gz * e.scale, sp.x, sp.y); });
  // drag and drop af filer og bibliotek
  v.addEventListener('dragover', e => {
    e.preventDefault();
    const files = [...(e.dataTransfer.types || [])].includes('Files');
    v.classList.toggle('dropping', files);
    if (!files) { const sp = evPos(e), p = toDesign(sp.x, sp.y), c = hitLayer(p) ? null : hitCell(p); A.dropHint = c ? G.polyPath(c.poly.length ? c.poly : c.raw) : null; requestRender(); }
  });
  v.addEventListener('dragleave', e => { if (e.target === v) { v.classList.remove('dropping'); A.dropHint = null; requestRender(); } });
  v.addEventListener('drop', async e => {
    e.preventDefault(); v.classList.remove('dropping'); A.dropHint = null;
    const sp = evPos(e), p = toDesign(sp.x, sp.y);
    const libId = e.dataTransfer.getData('text/x-collage-img');
    if (libId && STORE.images.has(libId)) { placeAtPoint(libId, p); return; }
    if (e.dataTransfer.files && e.dataTransfer.files.length) {
      const files = [...e.dataTransfer.files];
      if (files.length === 1 && /\.(collage|json)$/i.test(files[0].name)) { openProjectFile(files[0]); return; }
      const c = hitCell(p), L = hitLayer(p);
      await importFiles(files, (c || L) && files.length === 1 ? ids => placeAtPoint(ids[0], p) : null);
    }
    requestRender();
  });
  new ResizeObserver(() => requestRender()).observe(v);
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('paste', async e => {
    if (isTyping(e)) return;
    const files = [...(e.clipboardData ? e.clipboardData.files : [])].filter(f => f.type.startsWith('image/'));
    if (files.length) { e.preventDefault(); await importFiles(files.map((f, i) => new File([f], f.name && f.name !== 'image.png' ? f.name : `udklip-${Date.now()}-${i}.png`, { type: f.type }))); }
  });
}
