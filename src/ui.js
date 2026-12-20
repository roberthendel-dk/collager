/* Collage – paneler, dialoger og formater */
'use strict';

// ---------- Kontrolelementer ----------
function saveUi() { STORE.ls.set('ui', A.ui); }
function section(key, title, body, opt = {}) {
  const closed = A.ui.closed[key] ?? !!opt.closed;
  const s = el('div', { class: 'sec' + (closed ? ' closed' : '') + (opt.cls ? ' ' + opt.cls : '') });
  const hd = el('div', { class: 'hd', role: 'button', tabindex: 0, 'aria-expanded': String(!closed) }, el('span', { class: 'car', html: '▾' }), title);
  if (opt.tools) hd.append(el('span', { class: 'tools', onclick: e => e.stopPropagation() }, opt.tools));
  const toggle = () => { const c = s.classList.toggle('closed'); A.ui.closed[key] = c; hd.setAttribute('aria-expanded', String(!c)); saveUi(); };
  hd.addEventListener('click', toggle);
  hd.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
  s.append(hd, el('div', { class: 'bd' }, body));
  return s;
}
function row(label, ...ctl) { return el('div', { class: 'row' }, el('label', {}, label), el('div', { class: 'ctl' }, ...ctl)); }
function btn(content, fn, o = {}) {
  const b = el('button', { class: 'btn' + (o.cls ? ' ' + o.cls : ''), title: o.title, type: 'button', disabled: o.disabled, 'aria-label': o.title }, typeof content === 'string' && ICONS[content] ? ic(content) : content);
  if (o.label) b.append(o.label);
  b.addEventListener('click', fn); return b;
}
function numIn(get, set, o = {}) {
  const i = el('input', { type: 'number', min: o.min, max: o.max, step: o.step ?? 1, value: fmtNum(get(), o.dec ?? 0), style: o.w ? `width:${o.w}px` : null, 'aria-label': o.label });
  const read = () => { let v = parseFloat(String(i.value).replace(',', '.')); if (!isFinite(v)) return null; if (o.min != null) v = Math.max(o.min, v); if (o.max != null && !o.soft) v = Math.min(o.max, v); return v; };
  i.addEventListener('input', () => { const v = read(); if (v != null) { set(v); changed(true); } });
  i.addEventListener('change', () => { const v = read(); if (v != null) set(v); changed(); });
  return i;
}
const fmtNum = (v, d) => { const x = round(+v || 0, d); return String(x); };
function rangeNum(get, set, o = {}) {
  const r = el('input', { type: 'range', min: o.min, max: o.max, step: o.step ?? 1, value: get(), 'aria-label': o.label });
  const n = numIn(get, v => { set(v); r.value = v; }, { ...o, soft: true });
  r.addEventListener('input', () => { set(+r.value); n.value = fmtNum(+r.value, o.dec ?? 0); changed(true); });
  r.addEventListener('change', () => changed());
  const parts = [r, n]; if (o.unit) parts.push(el('span', { class: 'unit' }, o.unit));
  return parts;
}
function colorIn(get, set) {
  const norm = v => /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : /^#[0-9a-f]{3}$/i.test(v) ? '#' + v.slice(1).split('').map(c => c + c).join('').toLowerCase() : null;
  const c = el('input', { type: 'color', value: norm(get()) || '#000000', 'aria-label': 'Farve' });
  const t = el('input', { type: 'text', class: 'hex', value: (get() || '').toUpperCase(), maxlength: 7, spellcheck: 'false', 'aria-label': 'HEX-værdi' });
  c.addEventListener('input', () => { set(c.value); t.value = c.value.toUpperCase(); changed(true); });
  c.addEventListener('change', () => changed());
  t.addEventListener('change', () => { let v = t.value.trim(); if (!v.startsWith('#')) v = '#' + v; const nv = norm(v); if (nv) { set(nv); c.value = nv; t.value = nv.toUpperCase(); changed(); } else t.value = get().toUpperCase(); });
  return [c, t];
}
function quickColors(get, set) {
  return segIn([['#e3261c', 'Rød'], ['#ffffff', 'Hvid'], ['#ffd400', 'Gul'], ['#000000', 'Sort']], () => String(get()).toLowerCase(), set);
}
function selIn(opts, get, set, o = {}) {
  const s = el('select', { 'aria-label': o.label });
  for (const [v, l] of opts) s.append(el('option', { value: v, selected: String(get()) === String(v) }, l));
  s.addEventListener('change', () => { set(s.value); changed(); });
  return s;
}
function segIn(opts, get, set) {
  const s = el('div', { class: 'seg' });
  for (const [v, l, t] of opts) s.append(el('button', { type: 'button', class: get() === v ? 'on' : '', title: t, onclick: () => { set(v); changed(); } }, l));
  return s;
}
function chkIn(label, get, set) {
  const i = el('input', { type: 'checkbox', checked: !!get() });
  i.addEventListener('change', () => { set(i.checked); changed(); });
  return el('label', { class: 'chk' }, i, label);
}
// Længder vises i px eller mm afhængigt af formatet
const unitMM = () => A.P.format.unit === 'mm';
const toU = px => unitMM() ? px / A.P.format.ppi * 25.4 : px;
const fromU = v => unitMM() ? v * A.P.format.ppi / 25.4 : v;
function lenRange(get, set, maxPx, o = {}) {
  const mm = unitMM();
  return rangeNum(() => round(toU(get()), mm ? 2 : 0), v => set(fromU(v)), { min: 0, max: round(toU(maxPx), mm ? 1 : 0), step: mm ? 0.05 : 1, dec: mm ? 2 : 0, unit: mm ? 'mm' : 'px', ...o });
}

// ---------- Miniaturer ----------
function layoutThumb(tree, o = {}) {
  const w = 60, h = 40;
  const L = G.computeLayout(tree, w, h, { margin: 0, gap: o.overlap ? 0 : 2.4 });
  let s = `<svg viewBox="0 0 ${w} ${h}">`;
  if (o.overlap) {
    L.cells.forEach((c, i) => { s += `<path class="c" style="opacity:${i ? 0.55 : 1}" d="${G.pathToSvg(G.polyPath(c.poly))}"/>`; });
    for (const d of L.dividers) if (d.seg) s += `<line x1="${d.seg[0].x}" y1="${d.seg[0].y}" x2="${d.seg[1].x}" y2="${d.seg[1].y}" stroke="currentColor" stroke-width="1.6"/>`;
  } else for (const c of L.cells) if (c.poly.length) s += `<path class="c" d="${G.pathToSvg(G.polyPath(c.poly))}"/>`;
  return s + '</svg>';
}
const PIP_SVG = {
  single: '<rect class="c" width="60" height="40"/>',
  br: '<rect class="c" width="60" height="40"/><rect class="p" x="38" y="24" width="18" height="12"/>',
  bl: '<rect class="c" width="60" height="40"/><rect class="p" x="4" y="24" width="18" height="12"/>',
  tr: '<rect class="c" width="60" height="40"/><rect class="p" x="38" y="4" width="18" height="12"/>',
  tl: '<rect class="c" width="60" height="40"/><rect class="p" x="4" y="4" width="18" height="12"/>',
  center: '<rect class="c" width="60" height="40"/><rect class="p" x="19" y="11" width="22" height="18"/>',
  circle: '<rect class="c" width="60" height="40"/><circle class="p" cx="46" cy="27" r="9"/>',
  two: '<rect class="c" width="60" height="40"/><rect class="p" x="22" y="26" width="15" height="10"/><rect class="p" x="41" y="26" width="15" height="10"/>',
  three: '<rect class="c" width="60" height="40"/><rect class="p" x="4" y="27" width="15" height="9"/><rect class="p" x="22.5" y="27" width="15" height="9"/><rect class="p" x="41" y="27" width="15" height="9"/>',
  detail: '<rect class="c" width="60" height="40"/><circle cx="20" cy="15" r="4" fill="none" stroke="currentColor" stroke-width="1"/><line x1="23" y1="18" x2="38" y2="24" stroke="currentColor" stroke-width=".8"/><circle class="p" cx="45" cy="27" r="10"/>',
  overlap: '<rect class="bgr" width="60" height="40"/><rect class="c" x="8" y="7" width="26" height="19" transform="rotate(-6 21 16)"/><rect class="p" x="26" y="14" width="26" height="19" transform="rotate(5 39 23)"/>',
  slant: '<path class="c" d="M0 0H33L27 40H0z"/><path class="c" style="opacity:.7" d="M35 0H60V40H29z"/><circle class="p" cx="31" cy="20" r="8"/>',
  ring: '<rect class="c" width="60" height="40"/><path d="M24 9c6-3 15-1 17 6 2 8-6 13-13 12-7-1-10-7-7-13 2-3 6-5 11-5" fill="none" style="stroke:var(--tx)" stroke-width="2.2" stroke-linecap="round"/>',
  arrow: '<rect class="c" width="60" height="40"/><path d="M18 31C24 22 32 15 41 12M34 10.5L41 12 38.5 18.5" fill="none" style="stroke:var(--tx)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  free: '<rect class="bgr" width="60" height="40"/><rect class="c" x="5" y="5" width="20" height="14" transform="rotate(-5 15 12)"/><rect class="c" x="33" y="4" width="20" height="15" transform="rotate(4 43 11)"/><rect class="p" x="14" y="20" width="22" height="16" transform="rotate(3 25 28)"/><rect class="c" x="38" y="21" width="16" height="13" transform="rotate(-7 46 27)"/>',
};
const PIP = [
  ['single', 'Ét hovedbillede'],
  ['br', 'Lille billede nederst til højre'], ['bl', 'Lille billede nederst til venstre'], ['tr', 'Lille billede øverst til højre'], ['tl', 'Lille billede øverst til venstre'],
  ['center', 'Centreret billede'], ['circle', 'Cirkulært billede'], ['two', 'To mindre billeder'], ['three', 'Tre mindre billeder'],
  ['detail', 'Forstørret detalje'], ['ring', 'Tegnet ring om en detalje (gennemsigtig indeni)'], ['arrow', 'Tegnet pil'], ['overlap', 'Overlappende billeder'], ['slant', 'Skrå collage med indsat billede'], ['free', 'Frit layout med overlappende lag'],
];
function nextImg(skip = []) {
  const u = unusedImages().filter(i => !skip.includes(i));
  if (u.length) return u[0];
  const all = [...STORE.images.keys()].filter(i => !skip.includes(i));
  return all[all.length - 1] || null;
}
function mainImg() { for (const id of leafIds()) { const c = A.P.cells[id]; if (c && c.img) return c.img; } return null; }
function ensureBase() {
  if (!A.P.layout.tree) {
    const def = LAYOUTS.byId.single; const tree = def.build();
    A.P.layout = { id: 'single', kind: 'single', tree, ba: null };
    A.P.cells = { [tree.id]: defCell(nextImg()) };
  }
}
function resetSingle() {
  const main = mainImg() || nextImg();
  const old = A.P.cells[leafIds()[0]];
  const tree = LAYOUTS.byId.single.build();
  A.P.layout = { id: 'single', kind: 'single', tree, ba: null };
  A.P.cells = { [tree.id]: old && old.img === main ? old : defCell(main) };
  A.P.lineStyles = {}; A.P.hiddenDiv = {};
}
function newArrow() {
  const m = Math.min(W(), H());
  return newShape('arrow', { name: 'Tegnet pil', w: m * 0.34, h: 10, bend: 0.22, rot: -35, fillOp: 0, stroke: '#e3261c', strokeW: Math.round(m * 0.012) });
}
function applyPip(key) {
  const m = Math.min(W(), H()), mg = m * 0.04, P = A.P;
  if (key === 'arrow') {
    const L = newArrow(); addLayer(L); A.pickDetail = L.id; requestRender();
    toast('Klik på det sted, pilen skal pege på. Pilen kan bagefter drejes, bues og flyttes.', '', 5000);
    return;
  }
  if (key === 'ring') {
    // Markering oven på det eksisterende – rydder intet
    const L = newShape('drawn', { name: 'Tegnet ring', w: m * 0.32, h: m * 0.36, fillOp: 0, stroke: '#e3261c', strokeW: Math.round(m * 0.012) });
    addLayer(L); A.pickDetail = L.id; requestRender();
    toast('Klik på det sted, der skal ringes ind. Ringen kan bagefter flyttes og skaleres.', '', 5000);
    return;
  }
  setType('pip', true);
  if (!['overlap', 'free', 'slant'].includes(key)) resetSingle();
  const mk = (o) => newImageLayer(o.img !== undefined ? o.img : nextImg(o.skip || []), o);
  const corner = (ax, ay, w, img) => {
    const L = mk({ w, img }); L.x = ax > 0 ? W() - mg - L.w / 2 : ax < 0 ? mg + L.w / 2 : W() / 2; L.y = ay > 0 ? H() - mg - L.h / 2 : ay < 0 ? mg + L.h / 2 : H() / 2; return L;
  };
  const added = [];
  switch (key) {
    case 'single': break;
    case 'br': case 'bl': case 'tr': case 'tl': ensureBase(); added.push(corner(key[1] === 'r' ? 1 : -1, key[0] === 'b' ? 1 : -1, W() * 0.3)); break;
    case 'center': ensureBase(); added.push(corner(0, 0, W() * 0.42)); break;
    case 'circle': { ensureBase(); const d = m * 0.36; const L = mk({ w: d, h: d, shape: 'circle', name: 'Cirkulært billede' }); L.x = W() - mg - d / 2; L.y = H() - mg - d / 2; added.push(L); break; }
    case 'two': case 'three': {
      ensureBase(); const n = key === 'two' ? 2 : 3, w = n === 2 ? W() * 0.24 : (W() - 2 * mg - 2 * mg * 0.5) / 3;
      const used = [];
      for (let i = 0; i < n; i++) {
        const L = mk({ w, h: w * 0.66, skip: used }); used.push(L.img);
        L.y = H() - mg - L.h / 2;
        L.x = n === 2 ? W() - mg - L.w / 2 - (1 - i) * (L.w + mg * 0.5) : mg + L.w / 2 + i * (L.w + mg * 0.5);
        added.push(L);
      }
      break;
    }
    case 'detail': {
      ensureBase(); const d = m * 0.4;
      const L = newImageLayer(null, { w: d, h: d, shape: 'circle', name: 'Forstørret detalje', border: { width: Math.round(m * 0.01), color: '#ffffff', opacity: 1 } });
      L.detail = { x: W() * 0.4, y: H() * 0.45, k: 3, marker: true, line: true };
      L.x = W() - mg - d / 2; L.y = H() - mg - d / 2; added.push(L);
      A.pickDetail = L.id;
      toast('Klik på det sted i billedet, der skal forstørres. Markeringen kan bagefter trækkes rundt.', '', 5000);
      break;
    }
    case 'overlap': case 'free': {
      P.layout = { id: 'free', kind: 'free', tree: null, ba: null }; P.cells = {};
      const spots = key === 'overlap' ? [[0.36, 0.42, -6, 0.46], [0.62, 0.58, 5, 0.46]] : [[0.27, 0.3, -5, 0.34], [0.72, 0.28, 4, 0.34], [0.38, 0.72, 3, 0.36], [0.76, 0.72, -7, 0.3]];
      const used = [];
      for (const [x, y, r, w] of spots) {
        const L = mk({ w: W() * w, skip: used, border: { width: Math.round(m * 0.018), color: '#ffffff', opacity: 1 }, shadow: { on: true, color: '#000000', dx: 0, dy: Math.round(m * 0.01), blur: Math.round(m * 0.035), opacity: 0.45 } });
        used.push(L.img); L.x = W() * x; L.y = H() * y; L.rot = r; added.push(L);
      }
      if (P.style.bg === '#ffffff') P.style.bg = '#e8e6e1';
      break;
    }
    case 'slant': {
      const def = LAYOUTS.byId['s2-v']; applyLayout(def); P.type = 'pip';
      const d = m * 0.34; const L = mk({ w: d, h: d, shape: 'circle', name: 'Indsat billede', border: { width: Math.round(m * 0.012), color: '#ffffff', opacity: 1 } });
      L.x = W() / 2; L.y = H() / 2; added.push(L); break;
    }
  }
  for (const L of added) P.layers.push(L);
  if (added.length) A.sel = { k: 'layer', id: added[added.length - 1].id };
  A.crop = false;
  changed();
  if (key === 'single') toast('Tilføj indsatte billeder med + Billede i billede.', '', 4500);
  else if (!STORE.images.size) toast('Tilføj billeder – træk dem ind i de grå felter, eller dobbeltklik på et felt.');
}

// ---------- Venstre panel ----------
function renderLeft() {
  const left = $('#left'), st = left.scrollTop;
  left.replaceChildren();
  const nImgs = STORE.images.size, cur = A.P.layout.id;
  // 1. Billeder
  left.append(section('lib', `Billeder${nImgs ? ' (' + nImgs + ')' : ''}`, libraryBody()));
  // 2. Billede i billede
  const pipThumbs = el('div', { class: 'thumbs' });
  for (const [k, name] of PIP) pipThumbs.append(el('button', { class: 'lt' + (k === 'single' && A.P.type === 'pip' && A.P.layout.id === 'single' ? ' on' : ''), title: name, 'aria-label': name, type: 'button', html: `<svg viewBox="0 0 60 40">${PIP_SVG[k]}</svg>`, onclick: () => applyPip(k) }));
  left.append(section('pip', 'Billede i billede', [
    el('button', { class: 'bigbtn', type: 'button', onclick: () => addPipQuick() }, '+ Billede i billede'), pipThumbs,
  ], { cls: 'pip' }));
  // 3. Traditionelle
  const trad = [];
  const groups = [[2, 'To billeder'], [3, 'Tre billeder'], [4, 'Fire billeder'], [5, 'Flere billeder']];
  const sug = nImgs || (cellOrder().filter(c => c.img).length);
  trad.push(el('div', { class: 'sub' }, 'Ét billede'), thumbGrid(LAYOUTS.list.filter(l => l.cat === 'single'), cur, sug));
  for (const [n, t] of groups) {
    const items = LAYOUTS.list.filter(l => l.cat === 'trad' && (n === 5 ? l.n >= 5 : l.n === n));
    trad.push(el('div', { class: 'sub' }, t), thumbGrid(items, cur, sug));
  }
  trad.push(el('div', { class: 'btns' }, btn('Frit gitter …', customGridDialog, { title: 'Opret gitter med valgfrit antal rækker og kolonner' }), btn('Automatisk', autoLayout, { title: 'Automatisk layout ud fra billedernes proportioner' })));
  if (sug) trad.push(el('div', { class: 'note' }, `Prikken markerer layouts til ${sug} billede${sug > 1 ? 'r' : ''}.`));
  left.append(section('trad', 'Traditionelle collager', trad));
  left.append(section('skraa', 'Skrå collager', [thumbGrid(LAYOUTS.list.filter(l => l.cat === 'skraa'), cur, sug), el('div', { class: 'note' }, 'Træk i en linje for at flytte den, eller i dens endepunkter for at ændre hældningen.')]));
  left.append(section('ba', 'Før og efter', [thumbGrid(LAYOUTS.list.filter(l => l.cat === 'ba'), cur, 0, true)]));
  left.append(section('free', 'Frit layout', [el('div', { class: 'btns' },
    btn('Tom collage', () => { setType('free', true); A.P.layout = { id: 'free', kind: 'free', tree: null, ba: null }; A.P.cells = {}; A.sel = null; changed(); }, { title: 'Tom arbejdsflade uden felter' }),
    btn('Bordlayout', () => applyPip('free'), { title: 'Fotografier placeret som på et bord' })),
  el('div', { class: 'note' }, 'Træk billeder fra biblioteket ind på arbejdsfladen for at placere dem frit.')], { closed: true }));
  left.append(section('gfx', 'Grafiske elementer', graphicsBody(), { closed: true }));
  left.append(section('tpl', 'Egne skabeloner', templatesBody(), { closed: true, tools: [btn('open', () => $('#fileTpl').click(), { title: 'Importér skabelon fra fil' })] }));
  paintIcons(left);
  left.scrollTop = st;
}
function thumbGrid(items, cur, sug, overlapAware) {
  const g = el('div', { class: 'thumbs' });
  for (const l of items) {
    const b = el('button', { class: 'lt' + (l.id === cur ? ' on' : '') + (sug && l.n === sug && l.cat !== 'ba' ? ' sug' : ''), type: 'button', title: l.name, 'aria-label': l.name, html: layoutThumb(l.build(), { overlap: overlapAware && l.ba === 'overlap' }) });
    b.addEventListener('click', () => applyLayout(l));
    g.append(b);
  }
  return g;
}
function addPipQuick() {
  const add = id => { ensureBase(); const m = Math.min(W(), H()); const L = newImageLayer(id, { w: W() * 0.3 }); L.x = W() - m * 0.04 - L.w / 2; L.y = H() - m * 0.04 - L.h / 2; addLayer(L); };
  if (!STORE.images.size) { importFiles.pending = true; $('#fileImg').dataset.mode = 'pip'; $('#fileImg').click(); return; }
  pickImage(add, { allowImport: true, title: 'Vælg billede til billede i billede' });
}
function customGridDialog() {
  let r = 3, c = 3;
  const body = el('div', {}, row('Rækker', numIn(() => r, v => { r = v; }, { min: 1, max: 12 })), row('Kolonner', numIn(() => c, v => { c = v; }, { min: 1, max: 12 })));
  openModal({ title: 'Frit gitter', body, ok: 'Opret', onOk: () => { applyLayout({ id: 'grid', cat: 'trad', build: () => LAYOUTS.customGrid(Math.round(r), Math.round(c)) }); } });
}
function autoLayout() {
  const ids = [...new Set(cellOrder().map(c => c.img).filter(Boolean).concat(unusedImages()))];
  if (!ids.length) { toast('Importér billeder først.'); return; }
  const asp = ids.map(id => { const i = STORE.info(id); return i.w / i.h; });
  const tree = LAYOUTS.auto(asp, W() / H());
  const leaves = G.leaves(tree);
  setType('trad');
  A.P.layout = { id: 'auto', kind: 'trad', tree, ba: null }; A.P.cells = {}; A.P.lineStyles = {};
  leaves.forEach((l, i) => { A.P.cells[l.id] = defCell(ids[i] || null); });
  A.sel = null; changed();
  toast('Automatisk layout er beregnet ud fra billedernes proportioner. Vælg Format › Tilpas, hvis proportionerne skal følge billederne.');
}

// ---------- Billedbibliotek ----------
function libraryBody() {
  const used = usedCounts();
  let list = [...STORE.images.values()];
  const s = A.ui.libSort || 'added';
  if (s === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'da'));
  else if (s === 'size') list.sort((a, b) => b.w * b.h - a.w * a.h);
  else if (s === 'unused') list.sort((a, b) => (used.get(a.id) || 0) - (used.get(b.id) || 0));
  else list.sort((a, b) => a.added - b.added);
  const imp = el('button', { class: 'bigbtn', type: 'button', title: 'Importér billeder – eller træk dem ind på arbejdsfladen', onclick: () => { $('#fileImg').dataset.mode = ''; $('#fileImg').click(); } }, '+ Importér billeder');
  const tools = list.length < 2 ? null : el('div', { class: 'libtools' },
    selIn([['added', 'Importrækkefølge'], ['name', 'Navn'], ['size', 'Opløsning'], ['unused', 'Ubrugte først']], () => s, v => { A.ui.libSort = v; saveUi(); renderLeft(); }, { label: 'Sortering' }),
  );
  const grid = el('div', { class: 'lib' });
  for (const r of list) {
    const n = used.get(r.id) || 0;
    const title = `${r.name}\n${r.w} × ${r.h} px · ${STORE.typeLabel(r.type)} · ${(r.size / 1048576).toFixed(1)} MB\n${n ? `Anvendt ${n} gang${n > 1 ? 'e' : ''}` : 'Ikke anvendt'}${r.credit ? '\nKreditering: ' + r.credit : ''}`;
    const it = el('div', { class: 'li' + (n ? '' : ' unused'), style: `background-image:url(${r.thumb})`, draggable: 'true', title, tabindex: 0, role: 'button', 'aria-label': r.name },
      el('span', { class: 'cnt' }, n ? `${n}×` : 'Ubrugt'),
      el('button', { class: 'x', title: 'Fjern fra biblioteket', type: 'button', onclick: e => { e.stopPropagation(); removeImage(r.id); } }, ic('x')));
    it.addEventListener('dragstart', e => { e.dataTransfer.setData('text/x-collage-img', r.id); e.dataTransfer.effectAllowed = 'copy'; });
    it.addEventListener('click', () => useLibraryImage(r.id));
    it.addEventListener('keydown', e => { if (e.key === 'Enter') useLibraryImage(r.id); });
    grid.append(it);
  }
  const unusedN = list.filter(r => !used.get(r.id)).length;
  return [imp, tools, grid, el('div', { class: 'libinfo' }, list.length ? `${list.length} billede${list.length === 1 ? '' : 'r'} · ${unusedN} ubrugt${unusedN === 1 ? '' : 'e'}. Klik for at indsætte i det valgte felt, eller træk et billede ind.` : 'Ingen billeder endnu. Træk filer ind, vælg Importér, eller indsæt fra udklipsholderen.'),
    unusedN ? el('div', { class: 'btns' }, btn('Fjern ubrugte', () => { for (const r of list) if (!used.get(r.id)) STORE.remove(r.id); changed(); toast('Ubrugte billeder er fjernet fra biblioteket.'); })) : null];
}
function useLibraryImage(id) {
  const s = A.sel;
  if (s && s.k === 'cell') { A.P.cells[s.id] = Object.assign(A.P.cells[s.id] || defCell(), defCell(id)); changed(); return; }
  if (s && s.k === 'layer') { const L = layerById(s.id); if (L && L.type === 'image') { L.img = id; L.t = defCell(id); changed(); return; } }
  for (const lidv of leafIds()) { const c = A.P.cells[lidv]; if (!c || !c.img) { A.P.cells[lidv] = Object.assign(c || defCell(), defCell(id)); select({ k: 'cell', id: lidv }); changed(); return; } }
  const L = newImageLayer(id, { name: STORE.images.get(id).name, border: { width: 0, color: '#ffffff', opacity: 1 } });
  addLayer(L);
  closeMobile();
}
function removeImage(id) {
  const n = usedCounts().get(id) || 0;
  const doIt = () => {
    for (const lidv of leafIds()) { const c = A.P.cells[lidv]; if (c && c.img === id) c.img = null; }
    for (const L of A.P.layers) if (L.type === 'image' && L.img === id) L.img = null;
    STORE.remove(id); changed();
  };
  if (n) confirmDlg(`Billedet er anvendt ${n} gang${n > 1 ? 'e' : ''} i collagen. Fjernes det, bliver felterne tomme.`, 'Fjern billede').then(ok => ok && doIt());
  else doIt();
}

// ---------- Grafiske elementer ----------
function graphicsBody() {
  const m = () => Math.min(W(), H());
  const credit = () => { for (const r of STORE.images.values()) if (r.credit) return r.credit; return 'Fotografens navn'; };
  const items = [
    ['Overskrift', () => newText('Overskrift', { name: 'Overskrift', size: Math.round(m() * 0.075), weight: 700, w: W() * 0.84, y: H() * 0.12, bg: { opacity: 0.55 } })],
    ['Underoverskrift', () => newText('Underoverskrift', { name: 'Underoverskrift', size: Math.round(m() * 0.045), w: W() * 0.84, y: H() * 0.24, bg: { opacity: 0.55 } })],
    ['Billedtekst', () => newText('Billedtekst', { name: 'Billedtekst', size: Math.round(m() * 0.03), w: W() * 0.9, y: H() * 0.9, bg: { opacity: 0.6 } })],
    ['Fotokreditering', () => { const L = newText('Foto: ' + credit(), { name: 'Fotokreditering', size: Math.round(m() * 0.022), auto: true, align: 'right', bg: { opacity: 0.5, pad: Math.round(m() * 0.008) } }); L.w = labelWidth(L); L.x = W() - m() * 0.02 - L.w / 2; L.y = H() - m() * 0.02 - (L.size * L.lh + 2 * L.bg.pad) / 2; return L; }],
    ['Nummerering', () => { addNumbers(); return null; }],
    ['Logo', () => { $('#fileImg').dataset.mode = 'logo'; $('#fileImg').click(); return null; }],
    ['Vandmærke', () => newText('© Navn', { name: 'Vandmærke', size: Math.round(m() * 0.09), weight: 700, auto: true, opacity: 0.35, align: 'center' })],
    ['Fritekst', () => newText('Tekst', { name: 'Fritekst', w: W() * 0.5 })],
    ['Linje', () => newShape('line', { name: 'Linje', w: W() * 0.4, h: 10 })],
    ['Buet linje', () => newShape('line', { name: 'Buet linje', w: W() * 0.4, h: 10, bend: 0.2 })],
    ['Rektangel', () => newShape('rect', { name: 'Rektangel', w: W() * 0.3, h: H() * 0.2 })],
    ['Cirkel', () => newShape('ellipse', { name: 'Cirkel' })],
    ['Tegnet pil', () => newArrow()],
    ['Tegnet ring', () => newShape('drawn', { name: 'Tegnet ring', w: m() * 0.32, h: m() * 0.36, fillOp: 0, stroke: '#e3261c', strokeW: Math.round(m() * 0.012) })],
    ['Trekant', () => newShape('triangle', { name: 'Trekant' })],
  ];
  const g = el('div', { class: 'btns' });
  for (const [label, fn] of items) g.append(btn(label, () => { const L = fn(); if (L) addLayer(L); closeMobile(); }));
  return [g, el('div', { class: 'note' }, 'Elementer kan flyttes frit. Dobbeltklik på en tekst for at redigere den.')];
}
function addNumbers() {
  const B = R.build(A.P, { imgInfo: STORE.info });
  const cells = B.lay.cells.filter(c => c.poly.length);
  if (!cells.length) { toast('Nummerering placeres i collagens billedfelter.'); return; }
  A.P.layers = A.P.layers.filter(L => L.role !== 'num');
  const m = Math.min(W(), H()), sz = Math.round(m * 0.035), mg = m * 0.02;
  cells.forEach((c, i) => {
    const L = newText(String(i + 1), { name: 'Nummer ' + (i + 1), role: 'num', size: sz, weight: 700, auto: true, align: 'center', color: '#ffffff', bg: { color: '#000000', opacity: 0.7, pad: Math.round(sz * 0.35) } });
    L.w = labelWidth(L); L.x = c.bbox.x + mg + L.w / 2; L.y = c.bbox.y + mg + (L.size * L.lh + 2 * L.bg.pad) / 2;
    A.P.layers.push(L);
  });
  changed();
}

// ---------- Højre panel ----------
function renderRight() {
  const p = $('#props'), st = $('#right').scrollTop;
  p.replaceChildren();
  const s = A.sel;
  if (!s) p.append(...collagePanel());
  else if (s.k === 'cell') p.append(...cellPanel(s.id));
  else if (s.k === 'div') p.append(...dividerPanel(s.id));
  else if (s.k === 'layer') { const L = layerById(s.id); if (L) p.append(...layerPanel(L)); }
  paintIcons(p);
  $('#right').scrollTop = st;
}
function collagePanel() {
  const P = A.P, st = P.style, m = Math.min(W(), H());
  const out = [];
  out.push(section('c-fmt', 'Collage', [
    el('div', { class: 'row' }, el('button', { type: 'button', class: 'fmtval', title: 'Ændr format', 'aria-label': 'Format: ' + fmtLabel() + '. Klik for at ændre.', onclick: openFormat }, fmtIcon(18, 14), el('span', { class: 'lbl' }, el('span', { class: 'muted' }, 'Format  '), fmtLabel()), el('span', { class: 'chev', html: '›' }))),
    row('Ydre margen', ...lenRange(() => st.margin, v => { st.margin = v; }, m * 0.25)),
    row('Billedafstand', ...lenRange(() => st.gap, v => { st.gap = v; }, m * 0.1)),
    row('Hjørneradius', ...lenRange(() => st.radius, v => { st.radius = v; }, m * 0.15)),
    row('Baggrund', ...colorIn(() => st.bg, v => { st.bg = v; })),
    row('', chkIn('Transparent baggrund', () => st.transparent, v => { st.transparent = v; })),
    el('div', { class: 'note' }, 'Billedafstand er mellemrummet mellem billederne, hvor baggrunden ses. Skillelinjer tegnes oven på mellemrummet, og billedkanter sidder på de enkelte billeder.'),
  ]));
  if (P.layout.tree && G.splits(P.layout.tree).length) out.push(section('c-lines', 'Skillelinjer', linesBody(null)));
  if (P.layout.ba) {
    out.push(section('c-ba', 'Før og efter', [
      row('', chkIn('Synkroniseret zoom og placering', () => P.ba.sync, v => { P.ba.sync = v; })),
      row('', chkIn('Vis mærkater', () => P.ba.labels, v => { P.ba.labels = v; ensureLabels(true); })),
      ...(P.ba.labels ? [row('Mærkat 1', labelInput(0)), row('Mærkat 2', labelInput(1)),
        el('div', { class: 'btns' }, btn('Før / Efter', () => setLabels('Før', 'Efter')), btn('Original / Redigeret', () => setLabels('Original', 'Redigeret')), btn('Dengang / Nu', () => setLabels('Dengang', 'Nu')), btn('Placér igen', () => { ensureLabels(true); changed(); })),
        el('div', { class: 'note' }, 'Vælg en mærkat på arbejdsfladen for at ændre placering, størrelse, farve, typografi og baggrund.')] : []),
      el('div', { class: 'note' }, 'Træk i opdelingen for at flytte den. Ved synkronisering styrer det første billede zoom og placering for begge.'),
    ]));
  }
  out.push(section('c-info', 'Oversigt', [el('div', { class: 'note' }, `${leafIds().length} billedfelter · ${P.layers.length} lag · ${STORE.images.size} billeder i biblioteket.`), el('div', { class: 'note' }, 'Klik på et billede, en skillelinje eller et lag for at se dets indstillinger. Dobbeltklik på et billede for at beskære det.')]));
  return out;
}
function labelInput(i) {
  const L = A.P.layers.filter(l => l.role === 'label')[i];
  const t = el('input', { type: 'text', value: L ? L.text : '' });
  t.addEventListener('input', () => { if (L) { L.text = t.value; changed(true); } });
  t.addEventListener('change', () => changed());
  return t;
}
function setLabels(a, b) { const ls = A.P.layers.filter(l => l.role === 'label'); if (ls[0]) ls[0].text = a; if (ls[1]) ls[1].text = b; changed(); }
function linesBody(id) {
  const P = A.P, m = Math.min(W(), H());
  const indiv = P.lines.mode === 'individual';
  const target = id && indiv ? (P.lineStyles[id] = P.lineStyles[id] || { ...P.lines }) : P.lines;
  const parts = [
    row('Indstillinger', segIn([['shared', 'Fælles'], ['individual', 'Individuelle']], () => P.lines.mode, v => { P.lines.mode = v; })),
    row('Tykkelse', ...lenRange(() => target.width, v => { target.width = v; }, m * 0.06)),
    row('Farve', ...colorIn(() => target.color, v => { target.color = v; })),
    row('Opacitet', ...rangeNum(() => Math.round(target.opacity * 100), v => { target.opacity = v / 100; }, { min: 0, max: 100, unit: '%' })),
    row('Linjestil', segIn([['solid', 'Fuld'], ['dashed', 'Stiplet'], ['dotted', 'Prikket']], () => target.style, v => { target.style = v; })),
  ];
  if (id && indiv) parts.push(el('div', { class: 'btns' }, btn('Anvend på alle linjer', () => { const t = { ...target }; P.lines = { ...P.lines, width: t.width, color: t.color, opacity: t.opacity, style: t.style }; for (const n of G.splits(P.layout.tree)) P.lineStyles[n.id] = { ...t }; changed(); toast('Linjens indstillinger er anvendt på alle skillelinjer.'); })));
  parts.push(el('div', { class: 'note' }, indiv ? (id ? 'Ændringerne gælder kun den valgte linje.' : 'Vælg en linje på arbejdsfladen for at ændre den individuelt. Værdierne her er standard for nye linjer.') : 'Alle skillelinjer bruger de samme indstillinger. Tykkelse 0 skjuler linjerne.'));
  return parts;
}
function cellPanel(id) {
  const P = A.P; let c = P.cells[id]; if (!c) c = P.cells[id] = defCell();
  const rec = c.img && STORE.images.get(c.img);
  const out = [];
  const B = A.lastBuild, cb = B && B.lay.cells.find(x => x.id === id);
  out.push(section('cell-img', 'Billede', [
    rec ? el('div', { class: 'note' }, `${rec.name} · ${rec.w} × ${rec.h} px${rec.credit ? ' · ' + rec.credit : ''}`) : el('div', { class: 'note' }, 'Feltet er tomt. Vælg et billede, eller træk et ind fra biblioteket.'),
    el('div', { class: 'btns' }, btn(rec ? 'Udskift …' : 'Vælg billede …', () => pickImage(img => { Object.assign(c, defCell(img)); changed(); }, { allowImport: true })), rec ? btn('Fjern', () => { c.img = null; changed(); }) : null),
    cb && rec ? qualityNote(cb, c) : null,
  ]));
  if (rec) out.push(...transformSections(c, 'cell', () => A.lastBuild && A.lastBuild.lay.cells.find(x => x.id === id)?.bbox));
  out.push(section('cell-field', 'Billedfelt', [
    el('div', { class: 'btns' }, btn('splitV', () => splitCell(id, 'v'), { title: 'Del feltet lodret', label: ' Del lodret' }), btn('splitH', () => splitCell(id, 'h'), { title: 'Del feltet vandret', label: ' Del vandret' })),
    el('div', { class: 'btns' }, btn('trash', () => removeCell(id), { title: 'Fjern billedfeltet', label: ' Fjern felt', disabled: leafIds().length < 2, cls: 'danger' })),
    el('div', { class: 'note' }, 'Træk et billede til et andet felt for at bytte plads. Træk i skillelinjerne for at ændre feltets størrelse.'),
  ]));
  return out;
}
function qualityNote(cb, c) {
  const info = STORE.info(c.img); if (!info) return null;
  const F = A.P.layout.ba === 'overlap' ? A.lastBuild.lay.R : cb.bbox;
  const k = G.matrixScale(G.imageMatrix(F, info.w, info.h, c));
  const maxW = Math.round(W() / k);
  return el('div', { class: 'note' + (k > 1 ? ' warn' : '') }, k > 1 ? `Ved ${W()} px bredde opskaleres billedet ${Math.round((k - 1) * 100)} %. Uden opskalering: højst ${maxW} px bredde.` : `Billedet rækker til ${maxW} px bredde uden opskalering.`);
}
// Fælles beskærings- og justeringssektioner for felter og indsatte billeder
function transformSections(t, key) {
  const out = [];
  out.push(section(key + '-crop', 'Beskæring', [
    row('Tilpasning', segIn([['fill', 'Udfyld', 'Billedet fylder hele rammen'], ['fit', 'Tilpas', 'Hele billedet vises']], () => t.fit, v => { t.fit = v; if (v === 'fill' && t.zoom < 1) t.zoom = 1; })),
    row('Zoom', ...rangeNum(() => Math.round(t.zoom * 100), v => { t.zoom = Math.max(t.fit === 'fit' ? 0.1 : 1, v / 100); }, { min: t.fit === 'fit' ? 10 : 100, max: 1000, unit: '%' })),
    row('Vandret fokus', ...rangeNum(() => Math.round(t.fx * 100), v => { t.fx = v / 100; }, { min: 0, max: 100, unit: '%' })),
    row('Lodret fokus', ...rangeNum(() => Math.round(t.fy * 100), v => { t.fy = v / 100; }, { min: 0, max: 100, unit: '%' })),
    row('Rotation', ...rangeNum(() => t.rot, v => { t.rot = v; }, { min: -180, max: 180, step: 0.5, dec: 1, unit: '°' })),
    el('div', { class: 'btns' },
      btn('rotL', () => { t.rot = ((t.rot - 90 + 180) % 360 + 360) % 360 - 180; changed(); }, { title: 'Rotér 90° mod uret' }),
      btn('rotR', () => { t.rot = ((t.rot + 90 + 180) % 360 + 360) % 360 - 180; changed(); }, { title: 'Rotér 90° med uret' }),
      btn('flipH', () => { t.flipH = !t.flipH; changed(); }, { title: 'Spejlvend vandret', cls: t.flipH ? 'on' : '' }),
      btn('flipV', () => { t.flipV = !t.flipV; changed(); }, { title: 'Spejlvend lodret', cls: t.flipV ? 'on' : '' }),
      btn('Nulstil', () => { Object.assign(t, { fit: 'fill', zoom: 1, fx: 0.5, fy: 0.5, rot: 0, flipH: false, flipV: false }); changed(); }, { title: 'Nulstil beskæringen' })),
    el('div', { class: 'btns' }, btn(A.crop ? 'Afslut beskæring' : 'Beskær på arbejdsfladen', () => { A.crop = !A.crop; refresh(); }, { cls: A.crop ? 'on' : '' })),
    el('div', { class: 'note' }, 'Dobbeltklik på billedet for at beskære. Træk for at flytte fotografiet i rammen; scroll eller knib for at zoome.'),
  ]));
  const a = t.adj || (t.adj = defAdj());
  out.push(section(key + '-adj', 'Justeringer', [
    row('Lysstyrke', ...rangeNum(() => a.b, v => { a.b = v; }, { min: -100, max: 100 })),
    row('Kontrast', ...rangeNum(() => a.c, v => { a.c = v; }, { min: -100, max: 100 })),
    row('Mætning', ...rangeNum(() => a.s, v => { a.s = v; }, { min: -100, max: 100 })),
    row('', chkIn('Sort-hvid', () => a.bw, v => { a.bw = v; })),
    el('div', { class: 'btns' }, btn('Nulstil justeringer', () => { t.adj = defAdj(); changed(); })),
    el('div', { class: 'note' }, 'Ikke-destruktivt: originalbilledet ændres aldrig.'),
  ], { closed: true }));
  return out;
}
function dividerPanel(id) {
  const n = findSplit(id); if (!n) return [];
  const inf = splitInfo(n);
  const out = [];
  out.push(section('div-geo', 'Skillelinje', [
    row('Placering', ...rangeNum(() => round(inf.pos * 100, 1), v => { splitFromInfo(n, v / 100, splitInfo(n).ang); }, { min: 0, max: 100, step: 0.1, dec: 1, unit: '%' })),
    row('Hældning', ...rangeNum(() => round(inf.ang, 1), v => { splitFromInfo(n, splitInfo(n).pos, v); }, { min: -60, max: 60, step: 0.5, dec: 1, unit: '°' })),
    row(n.d === 'v' ? 'Start (top)' : 'Start (venstre)', numIn(() => round(n.a * 100, 1), v => { setSplit(n, v / 100, n.b); }, { step: 0.1, dec: 1, min: -50, max: 150 }), el('span', { class: 'unit' }, '%')),
    row(n.d === 'v' ? 'Slut (bund)' : 'Slut (højre)', numIn(() => round(n.b * 100, 1), v => { setSplit(n, n.a, v / 100); }, { step: 0.1, dec: 1, min: -50, max: 150 }), el('span', { class: 'unit' }, '%')),
    row('Bue', ...rangeNum(() => Math.round((n.bend || 0) * 100), v => { const old = n.bend; n.bend = v / 100; if (!G.validLayout(A.P.layout.tree, W(), H(), { margin: A.P.style.margin })) n.bend = old; }, { min: -50, max: 50, unit: '%' })),
    el('div', { class: 'btns' }, btn('Gør lige', () => { const p = (n.a + n.b) / 2; n.bend = 0; setSplit(n, p, p); changed(); }), btn('Midt', () => { const d = (n.b - n.a) / 2; setSplit(n, 0.5 - d, 0.5 + d); changed(); })),
    el('div', { class: 'note' }, 'Træk i linjen for at flytte den, i endepunkterne for at ændre hældningen og i det lille kvadrat på midten for at bue den. Billederne følger linjen automatisk.'),
  ]));
  out.push(section('div-style', 'Udseende', linesBody(id)));
  return out;
}
function layerPanel(L) {
  const out = [], m = Math.min(W(), H());
  const posRows = [
    row('X', numIn(() => round(toU(L.x), unitMM() ? 1 : 0), v => { L.x = fromU(v); }, { step: unitMM() ? 0.1 : 1, dec: 1 }), el('span', { class: 'unit' }, unitMM() ? 'mm' : 'px'),
      numIn(() => round(toU(L.y), unitMM() ? 1 : 0), v => { L.y = fromU(v); }, { step: unitMM() ? 0.1 : 1, dec: 1, label: 'Y' }), el('span', { class: 'unit' }, 'Y')),
    row('Bredde', numIn(() => round(toU(L.w), 1), v => { const nw = Math.max(1, fromU(v)); if (L.lockRatio && L.type !== 'text' && !lineLike(L)) L.h *= nw / L.w; L.w = nw; if (L.auto) L.auto = false; }, { step: 1, dec: 1, min: 1 }), el('span', { class: 'unit' }, unitMM() ? 'mm' : 'px'),
      L.type === 'text' || lineLike(L) ? null : numIn(() => round(toU(L.h), 1), v => { const nh = Math.max(1, fromU(v)); if (L.lockRatio && L.type !== 'text' && !lineLike(L)) L.w *= nh / L.h; L.h = nh; }, { step: 1, dec: 1, min: 1, label: 'Højde' }), L.type === 'text' || lineLike(L) ? null : el('span', { class: 'unit' }, 'H')),
    row('Rotation', ...rangeNum(() => round(L.rot || 0, 1), v => { L.rot = v; }, { min: -180, max: 180, step: 0.5, dec: 1, unit: '°' })),
  ];
  if (L.type === 'image' || (L.type === 'shape' && !lineLike(L))) posRows.push(row('', chkIn('Lås proportioner', () => !!L.lockRatio, v => { L.lockRatio = v; })));
  const pos9 = el('div', { class: 'pos9' });
  const names = ['Øverst til venstre', 'Øverst i midten', 'Øverst til højre', 'Midt til venstre', 'Centreret', 'Midt til højre', 'Nederst til venstre', 'Nederst i midten', 'Nederst til højre'];
  for (let i = 0; i < 9; i++) pos9.append(el('button', { type: 'button', title: names[i], 'aria-label': names[i], onclick: () => quickPlace(L, (i % 3) - 1, Math.floor(i / 3) - 1) }));
  posRows.push(row('Hurtig placering', pos9));
  if (L.type === 'image' && L.detail) {
    const D = L.detail;
    out.push(section('l-det', 'Forstørret detalje', [
      row('Forstørrelse', ...rangeNum(() => round(D.k, 1), v => { D.k = clamp(v, 1.2, 20); }, { min: 1.2, max: 12, step: 0.1, dec: 1, unit: '×' })),
      row('', chkIn('Vis markering på billedet', () => D.marker !== false, v => { D.marker = v; })),
      ...(D.marker !== false ? [row('Markering', segIn([['line', 'Fin linje'], ['drawn', 'Tegnet ring']], () => D.style || 'line', v => { D.style = v; }))] : []),
      ...(D.marker !== false && D.style === 'drawn' ? [row('Ringens farve', ...colorIn(() => D.color || '#e3261c', v => { D.color = v; })), row('', quickColors(() => D.color || '#e3261c', v => { D.color = v; })),
        row('Ringens tykkelse', ...lenRange(() => D.width || Math.round(Math.max(Math.min(W(), H()) * 0.008, 1)), v => { D.width = Math.max(1, v); }, m * 0.04))] : []),
      row('', chkIn('Forbindelseslinje', () => D.line !== false, v => { D.line = v; })),
      el('div', { class: 'btns' }, btn('Peg på nyt sted', () => { A.pickDetail = L.id; requestRender(); toast('Klik på det sted i billedet, der skal forstørres.'); })),
      row('Form', selIn([['circle', 'Cirkel'], ['rect', 'Rektangel'], ['square', 'Kvadrat'], ['ellipse', 'Ellipse'], ['rounded', 'Afrundet rektangel'], ['hexagon', 'Sekskant']], () => L.shape, v => { L.shape = v; })),
      el('div', { class: 'note' }, D.style === 'drawn' ? 'Træk i markeringen på billedet for at vælge detaljen, og i dens håndtag for at ændre forstørrelsen. Ring og linje bruger ringens farve.' : 'Træk i den stiplede markering på billedet for at vælge detaljen, og i dens håndtag for at ændre forstørrelsen. Markering og linje bruger kantens farve.'),
    ]));
    out.push(section('l-pos', 'Placering og størrelse', posRows));
    out.push(section('l-border', 'Kant og skygge', borderRows(L, m)));
  } else if (L.type === 'image') {
    const rec = L.img && STORE.images.get(L.img);
    out.push(section('l-img', 'Indsat billede', [
      rec ? el('div', { class: 'note' }, `${rec.name} · ${rec.w} × ${rec.h} px`) : el('div', { class: 'note' }, 'Intet billede valgt.'),
      el('div', { class: 'btns' }, btn(rec ? 'Udskift …' : 'Vælg billede …', () => pickImage(id => { L.img = id; L.t = defCell(id); if (L.lockRatio && L.shape === 'rect') { const i = STORE.info(id); L.h = L.w * i.h / i.w; } changed(); }, { allowImport: true }))),
      row('Form', selIn([['rect', 'Rektangel'], ['square', 'Kvadrat'], ['circle', 'Cirkel'], ['ellipse', 'Ellipse'], ['rounded', 'Afrundet rektangel'], ['triangle', 'Trekant'], ['parallelogram', 'Parallelogram'], ['hexagon', 'Sekskant']], () => L.shape, v => { L.shape = v; })),
    ]));
    out.push(section('l-pos', 'Placering og størrelse', posRows));
    out.push(section('l-border', 'Kant og skygge', borderRows(L, m)));
    if (rec) out.push(...transformSections(L.t, 'l'));
  } else if (L.type === 'text') {
    const ta = el('textarea', { rows: 3, spellcheck: 'true', 'aria-label': 'Tekst' }); ta.value = L.text;
    ta.addEventListener('input', () => { L.text = ta.value; changed(true); });
    ta.addEventListener('change', () => changed());
    out.push(section('l-text', 'Tekst', [ta,
      row('Skrifttype', selIn(Object.keys(R.FONTS).map(f => [f, f]), () => L.font, v => { L.font = v; })),
      row('Størrelse', ...rangeNum(() => Math.round(L.size), v => { L.size = Math.max(1, v); }, { min: 4, max: Math.round(m * 0.25), unit: 'px' })),
      row('Vægt', segIn([[400, 'Normal'], [700, 'Fed']], () => L.weight >= 600 ? 700 : 400, v => { L.weight = v; })),
      row('Farve', ...colorIn(() => L.color, v => { L.color = v; })),
      row('Linjeafstand', ...rangeNum(() => round(L.lh, 2), v => { L.lh = v; }, { min: 0.8, max: 3, step: 0.05, dec: 2 })),
      row('Justering', segIn([['left', 'Venstre'], ['center', 'Midt'], ['right', 'Højre']], () => L.align, v => { L.align = v; })),
      row('', chkIn('Automatisk bredde', () => L.auto, v => { L.auto = v; })),
      row('Baggrund', ...colorIn(() => L.bg.color, v => { L.bg.color = v; })),
      row('Baggr. opacitet', ...rangeNum(() => Math.round(L.bg.opacity * 100), v => { L.bg.opacity = v / 100; }, { min: 0, max: 100, unit: '%' })),
      row('Luft', ...rangeNum(() => Math.round(L.bg.pad), v => { L.bg.pad = v; }, { min: 0, max: Math.round(m * 0.06), unit: 'px' })),
      row('Opacitet', ...rangeNum(() => Math.round(L.opacity * 100), v => { L.opacity = v / 100; }, { min: 0, max: 100, unit: '%' })),
    ]));
    out.push(section('l-pos', 'Placering', posRows));
  } else if (L.type === 'shape') {
    const line = lineLike(L) || L.shape === 'drawn';
    const rows = [];
    if (!line) rows.push(row('Form', selIn([['rect', 'Rektangel'], ['rounded', 'Afrundet rektangel'], ['ellipse', 'Ellipse/cirkel'], ['triangle', 'Trekant'], ['parallelogram', 'Parallelogram'], ['hexagon', 'Sekskant']], () => L.shape, v => { L.shape = v; })),
      row('Fyld', ...colorIn(() => L.fill, v => { L.fill = v; })), row('Fyld opacitet', ...rangeNum(() => Math.round(L.fillOp * 100), v => { L.fillOp = v / 100; }, { min: 0, max: 100, unit: '%' })));
    rows.push(row(line ? 'Farve' : 'Kantfarve', ...colorIn(() => L.stroke, v => { L.stroke = v; })), L.shape === 'drawn' || L.shape === 'arrow' ? row('', quickColors(() => L.stroke, v => { L.stroke = v; })) : null,
      row(line ? 'Tykkelse' : 'Kanttykkelse', ...lenRange(() => L.strokeW, v => { L.strokeW = v; }, m * 0.05)),
      row(line ? 'Opacitet' : 'Kant opacitet', ...rangeNum(() => Math.round(L.strokeOp * 100), v => { L.strokeOp = v / 100; }, { min: 0, max: 100, unit: '%' })));
    if (L.shape === 'line') rows.push(row('Linjestil', segIn([['solid', 'Fuld'], ['dashed', 'Stiplet'], ['dotted', 'Prikket']], () => L.style, v => { L.style = v; })), row('Bue', ...rangeNum(() => Math.round((L.bend || 0) * 100), v => { L.bend = v / 100; }, { min: -50, max: 50, unit: '%' })));
    else if (L.shape === 'arrow') rows.push(row('Bue', ...rangeNum(() => Math.round((L.bend || 0) * 100), v => { L.bend = v / 100; }, { min: -50, max: 50, unit: '%' })),
      el('div', { class: 'btns' }, btn('Vend retning', () => { L.rot = ((L.rot || 0) + 180 + 180) % 360 - 180; L.bend = -(L.bend || 0); changed(); }, { title: 'Spidsen peger den anden vej' }), btn('Spejl buen', () => { L.bend = -(L.bend || 0); changed(); })),
      el('div', { class: 'note' }, 'Træk i endehåndtagene for længden og i det runde håndtag for at dreje pilen.'));
    else if (L.shape !== 'drawn') rows.push(row('Hjørneradius', ...lenRange(() => L.radius, v => { L.radius = v; }, m * 0.15)));
    if (!line) rows.push(row('Opacitet', ...rangeNum(() => Math.round(L.opacity * 100), v => { L.opacity = v / 100; }, { min: 0, max: 100, unit: '%' })));
    out.push(section('l-shape', L.shape === 'drawn' ? 'Tegnet ring' : L.shape === 'arrow' ? 'Tegnet pil' : line ? 'Linje' : 'Form', rows));
    out.push(section('l-pos', 'Placering og størrelse', posRows));
    out.push(section('l-sh', 'Skygge', shadowRows(L, m), { closed: true }));
  }
  out.push(section('l-layer', 'Lag', [
    row('Navn', (() => { const t = el('input', { type: 'text', value: L.name }); t.addEventListener('change', () => { L.name = t.value.slice(0, 80) || L.name; changed(); }); return t; })()),
    el('div', { class: 'btns' },
      btn('up', () => moveLayer(L.id, 1), { title: 'Flyt frem' }), btn('down', () => moveLayer(L.id, -1), { title: 'Flyt tilbage' }),
      btn('Forrest', () => moveLayer(L.id, 'top')), btn('Bagest', () => moveLayer(L.id, 'bottom'))),
    el('div', { class: 'btns' },
      btn('dup', () => duplicateLayer(L.id), { title: 'Duplikér (Cmd/Ctrl+D)' }),
      btn(L.locked ? 'lock' : 'unlock', () => { L.locked = !L.locked; changed(); }, { title: L.locked ? 'Lås op' : 'Lås', cls: L.locked ? 'on' : '' }),
      btn(L.hidden ? 'eyeoff' : 'eye', () => { L.hidden = !L.hidden; changed(); }, { title: L.hidden ? 'Vis' : 'Skjul' }),
      btn('trash', () => deleteLayer(L.id), { title: 'Slet (Delete)', cls: 'danger', disabled: L.locked })),
  ]));
  return out;
}
function borderRows(L, m) {
  return [
    el('div', { class: 'sub' }, 'Kant'),
    row('Tykkelse', ...lenRange(() => L.border.width, v => { L.border.width = v; }, m * 0.05)),
    row('Farve', ...colorIn(() => L.border.color, v => { L.border.color = v; })),
    row('Kant opacitet', ...rangeNum(() => Math.round(L.border.opacity * 100), v => { L.border.opacity = v / 100; }, { min: 0, max: 100, unit: '%' })),
    row('Hjørneradius', ...lenRange(() => L.radius, v => { L.radius = v; }, m * 0.2)),
    row('Billedopacitet', ...rangeNum(() => Math.round(L.opacity * 100), v => { L.opacity = v / 100; }, { min: 0, max: 100, unit: '%' })),
    el('div', { class: 'sub' }, 'Skygge'), ...shadowRows(L, m),
  ];
}
function shadowRows(L, m) {
  const s = L.shadow;
  const rows = [row('', chkIn('Skygge', () => s.on, v => { s.on = v; }))];
  if (s.on) rows.push(
    row('Farve', ...colorIn(() => s.color, v => { s.color = v; })),
    row('Afstand X', ...lenRange(() => s.dx, v => { s.dx = v; }, m * 0.05, { min: -round(toU(m * 0.05)) })),
    row('Afstand Y', ...lenRange(() => s.dy, v => { s.dy = v; }, m * 0.05, { min: -round(toU(m * 0.05)) })),
    row('Sløring', ...lenRange(() => s.blur, v => { s.blur = v; }, m * 0.1)),
    row('Opacitet', ...rangeNum(() => Math.round(s.opacity * 100), v => { s.opacity = v / 100; }, { min: 0, max: 100, unit: '%' })));
  return rows;
}
function quickPlace(L, ax, ay) {
  const m = Math.min(W(), H()) * 0.04;
  const { pts } = layerCorners(L), bb = G.bbox(pts);
  const hw = bb.w / 2, hh = bb.h / 2;
  L.x = ax < 0 ? m + hw : ax > 0 ? W() - m - hw : W() / 2;
  L.y = ay < 0 ? m + hh : ay > 0 ? H() - m - hh : H() / 2;
  changed();
}

// ---------- Lagpanel ----------
function renderLayers() {
  const box = $('#layers'); box.replaceChildren();
  const body = [];
  const sel = A.sel;
  const rowFor = (label, type, isSel, onSel, tools = [], o = {}) => {
    const r = el('div', { class: 'ly' + (isSel ? ' on' : ''), tabindex: 0, role: 'button', draggable: o.drag ? 'true' : null }, el('span', { class: 'ty' }, ic(type)), el('span', { class: 'nm', title: label }, label), ...tools);
    r.addEventListener('click', onSel);
    r.addEventListener('keydown', e => { if (e.key === 'Enter') onSel(); });
    if (o.rename) r.querySelector('.nm').addEventListener('dblclick', e => { e.stopPropagation(); const nm = r.querySelector('.nm'); const t = el('input', { type: 'text', value: label }); nm.replaceChildren(t); t.focus(); t.select(); const done = () => { o.rename(t.value); }; t.addEventListener('blur', done); t.addEventListener('keydown', ev => { if (ev.key === 'Enter') t.blur(); if (ev.key === 'Escape') { t.value = label; t.blur(); } }); });
    return r;
  };
  const ib = (name, fn, title, off) => { const b = el('button', { class: 'ib' + (off ? ' off' : ''), title, type: 'button', 'aria-label': title }, ic(name)); b.addEventListener('click', e => { e.stopPropagation(); fn(); }); return b; };
  const layers = [...A.P.layers].reverse();
  if (layers.length) body.push(el('div', { class: 'lyg' }, 'Frie lag'));
  for (const L of layers) {
    const r = rowFor(L.name || L.type, L.type === 'image' ? 'image' : L.type === 'text' ? 'text' : (lineLike(L) ? 'line' : 'shape'), sel && sel.k === 'layer' && sel.id === L.id, () => select({ k: 'layer', id: L.id }),
      [ib(L.hidden ? 'eyeoff' : 'eye', () => { L.hidden = !L.hidden; changed(); }, L.hidden ? 'Vis' : 'Skjul', L.hidden), ib(L.locked ? 'lock' : 'unlock', () => { L.locked = !L.locked; changed(); }, L.locked ? 'Lås op' : 'Lås', !L.locked)],
      { drag: true, rename: v => { if (v.trim()) L.name = v.trim().slice(0, 80); changed(); } });
    r.addEventListener('dragstart', e => { e.dataTransfer.setData('text/x-collage-layer', L.id); });
    r.addEventListener('dragover', e => { if ([...e.dataTransfer.types].includes('text/x-collage-layer')) { e.preventDefault(); r.classList.add('dragover'); } });
    r.addEventListener('dragleave', () => r.classList.remove('dragover'));
    r.addEventListener('drop', e => {
      e.preventDefault(); r.classList.remove('dragover');
      const id = e.dataTransfer.getData('text/x-collage-layer'); if (!id || id === L.id) return;
      const a = A.P.layers, from = a.findIndex(x => x.id === id); const [M2] = a.splice(from, 1);
      a.splice(a.findIndex(x => x.id === L.id) + 1, 0, M2); changed();
    });
    body.push(r);
  }
  const splits = G.splits(A.P.layout.tree);
  if (splits.length) {
    body.push(el('div', { class: 'lyg' }, 'Skillelinjer'));
    splits.forEach((n, i) => body.push(rowFor(`Skillelinje ${i + 1}${n.bend ? ' (buet)' : n.a !== n.b ? ' (skrå)' : ''}`, 'line', sel && sel.k === 'div' && sel.id === n.id, () => select({ k: 'div', id: n.id }),
      [ib(A.P.hiddenDiv[n.id] ? 'eyeoff' : 'eye', () => { A.P.hiddenDiv[n.id] = !A.P.hiddenDiv[n.id]; changed(); }, A.P.hiddenDiv[n.id] ? 'Vis' : 'Skjul', A.P.hiddenDiv[n.id])])));
  }
  const leaves = leafIds();
  if (leaves.length) {
    body.push(el('div', { class: 'lyg' }, 'Billedfelter'));
    leaves.forEach((id, i) => { const c = A.P.cells[id], r2 = c && c.img && STORE.images.get(c.img); body.push(rowFor(`Felt ${i + 1}${r2 ? ' – ' + r2.name : ' (tomt)'}`, 'cell', sel && sel.k === 'cell' && sel.id === id, () => select({ k: 'cell', id }))); });
  }
  box.append(section('layers', 'Lag', body.length ? body : [el('div', { class: 'note' }, 'Ingen lag.')]));
  paintIcons(box);
}
function refreshPanels() {
  renderLeft(); renderRight(); renderLayers(); updateFormatLabel(); updateUndoButtons();
  $('[data-act=guides]').classList.toggle('on', A.guides);
  $('[data-act=snap]').classList.toggle('on', A.snap);
  vp().classList.toggle('crop', A.crop);
}

// ---------- Dialoger ----------
let modalClose = null;
function openModal({ title, body, ok, onOk, cancel = 'Annullér', wide, footer, onClose }) {
  const m = $('#modal'); m.replaceChildren();
  const d = el('div', { class: 'dlg' + (wide ? ' wide' : '') });
  const okB = ok ? el('button', { class: 'primary', type: 'button' }, ok) : null;
  const close = () => { m.classList.add('hidden'); m.replaceChildren(); modalClose = null; if (onClose) onClose(); };
  modalClose = close;
  if (okB) okB.addEventListener('click', async () => { const r = onOk ? await onOk() : true; if (r !== false) close(); });
  d.append(el('div', { class: 'dh' }, title, btn('x', close, { title: 'Luk' })), el('div', { class: 'db' }, body),
    el('div', { class: 'df' }, ...(footer || []), cancel ? btn(cancel, close) : null, okB));
  m.append(d); m.classList.remove('hidden'); paintIcons(m);
  m.onclick = e => { if (e.target === m) close(); };
  setTimeout(() => { const f = d.querySelector('.db input, .db select, .db textarea, .df .primary'); if (f) f.focus(); }, 20);
  return { close, dlg: d };
}
function closeModal() { if (modalClose) modalClose(); }
function confirmDlg(msg, ok = 'OK') { return new Promise(res => { let done = false; openModal({ title: 'Bekræft', body: el('p', {}, msg), ok, onOk: () => { done = true; res(true); }, onClose: () => { if (!done) res(false); } }); }); }
function promptDlg(title, label, value = '') {
  return new Promise(res => {
    const t = el('input', { type: 'text', value }); let done = false;
    t.addEventListener('keydown', e => { if (e.key === 'Enter') { done = true; res(t.value); closeModal(); } });
    openModal({ title, body: row(label, t), ok: 'OK', onOk: () => { done = true; res(t.value); }, onClose: () => { if (!done) res(null); } });
  });
}
function showError(title, list) {
  openModal({ title, body: el('div', {}, ...list.map(s => el('p', {}, s))), ok: 'OK', cancel: null });
}
function pickImage(cb, o = {}) {
  const grid = el('div', { class: 'pick' });
  for (const r of STORE.images.values()) {
    const it = el('div', { class: 'li', style: `background-image:url(${r.thumb})`, title: `${r.name}\n${r.w} × ${r.h} px`, tabindex: 0, role: 'button' });
    it.addEventListener('click', () => { closeModal(); cb(r.id); });
    grid.append(it);
  }
  const imp = btn('Importér nyt …', () => { closeModal(); pickImage.cb = cb; $('#fileImg').dataset.mode = 'pick'; $('#fileImg').click(); });
  openModal({ title: o.title || 'Vælg billede', body: STORE.images.size ? grid : el('p', {}, 'Biblioteket er tomt.'), footer: [imp], cancel: 'Luk' });
}

// ---------- Format ----------
const RATIOS = [['1:1', 1, 1], ['4:5', 4, 5], ['5:4', 5, 4], ['9:16', 9, 16], ['16:9', 16, 9], ['3:2', 3, 2], ['2:3', 2, 3], ['4:3', 4, 3], ['3:4', 3, 4], ['21:9', 21, 9]];
const PAPER = [['A3', 297, 420], ['A4', 210, 297], ['A5', 148, 210]];
// Lille proportional illustration af formatet
function fmtIcon(bw = 18, bh = 14, f = A.P.format) {
  const s = Math.min(bw / f.w, bh / f.h), w = Math.max(3, Math.round(f.w * s)), h = Math.max(3, Math.round(f.h * s));
  return el('span', { class: 'fmticon', style: `width:${bw}px;height:${bh}px`, 'aria-hidden': 'true' }, el('span', { style: `width:${w}px;height:${h}px` }));
}
function fmtLabel(f = A.P.format) {
  if (f.unit === 'mm' && f.mmW) return `${f.label ? f.label + ' · ' : ''}${round(f.mmW, 1)} × ${round(f.mmH, 1)} mm · ${f.ppi} PPI`;
  return `${f.label ? f.label + ' · ' : ''}${f.w} × ${f.h} px`;
}
function updateFormatLabel() { $('#fmtlabel').textContent = fmtLabel(); const fb = $('.fmtbtn i[data-ic], .fmtbtn .fmticon'); if (fb) fb.replaceWith(fmtIcon(16, 14)); $('#dimlabel').textContent = `${W()} × ${H()} px${A.P.format.unit === 'mm' ? ` · ${round(A.P.format.mmW, 1)} × ${round(A.P.format.mmH, 1)} mm` : ''}`; }
function setFormat(f) {
  const P = A.P, rx = f.w / P.format.w, ry = f.h / P.format.h, s = Math.sqrt(rx * ry);
  if (Math.abs(rx - 1) > 1e-9 || Math.abs(ry - 1) > 1e-9) {
    for (const L of P.layers) {
      L.x *= rx; L.y *= ry; L.w *= s; if (L.h) L.h *= s;
      if (L.detail) { L.detail.x *= rx; L.detail.y *= ry; }
      if (L.size) L.size *= s; if (L.bg) L.bg.pad *= s; if (L.border) L.border.width *= s; if (L.strokeW) L.strokeW *= s; if (L.radius) L.radius *= s;
      if (L.shadow) { L.shadow.dx *= s; L.shadow.dy *= s; L.shadow.blur *= s; }
    }
    P.style.margin *= s; P.style.gap *= s; P.style.radius *= s; P.lines.width *= s;
    for (const k in P.lineStyles) if (P.lineStyles[k].width) P.lineStyles[k].width *= s;
  }
  P.format = f; A.view.auto = true; changed();
}
function openFormat() {
  const cur = { ...A.P.format };
  let f = { ...cur };
  let saved = STORE.ls.get('formats', []);
  const body = el('div');
  const draw = () => {
    body.replaceChildren();
    const land = f.w >= f.h;
    const grid = el('div', { class: 'fmtgrid' });
    for (const [lab, a, b] of RATIOS) {
      const big = 3000, w = a >= b ? big : Math.round(big * a / b), h = a >= b ? Math.round(big * b / a) : big;
      const on = f.label === lab;
      grid.append(el('button', { type: 'button', class: on ? 'on' : '', onclick: () => { f = { w, h, unit: 'px', ppi: f.ppi, label: lab, mmW: null, mmH: null }; draw(); } }, el('span', { class: 'r', style: `width:${a >= b ? 26 : 26 * a / b}px;height:${a >= b ? 26 * b / a : 26}px` }), lab));
    }
    for (const [lab, mw, mh] of PAPER) {
      const on = f.label === lab;
      grid.append(el('button', { type: 'button', class: on ? 'on' : '', onclick: () => { const W2 = land ? mh : mw, H2 = land ? mw : mh; f = mmFormat(W2, H2, f.ppi, lab); draw(); } }, el('span', { class: 'r', style: `width:${land ? 26 : 18}px;height:${land ? 18 : 26}px` }), lab));
    }
    body.append(grid);
    body.append(row('Orientering', segIn([['l', 'Vandret'], ['p', 'Lodret']], () => land ? 'l' : 'p', v => { if ((v === 'l') !== land) { f = { ...f, w: f.h, h: f.w, mmW: f.mmH, mmH: f.mmW }; if (/^\d+:\d+$/.test(f.label || '')) { const [a, b] = f.label.split(':'); f.label = `${b}:${a}`; } } draw(); })));
    body.append(el('div', { class: 'sub' }, 'Brugerdefineret'));
    body.append(row('Enhed', segIn([['px', 'Pixels'], ['mm', 'Millimeter']], () => f.unit, v => { if (v === 'mm' && f.unit !== 'mm') f = mmFormat(f.w / f.ppi * 25.4, f.h / f.ppi * 25.4, f.ppi, f.label); else if (v === 'px') f = { ...f, unit: 'px', mmW: null, mmH: null }; draw(); })));
    if (f.unit === 'px') {
      body.append(row('Bredde', numIn(() => f.w, v => { f.w = Math.round(clamp(v, 50, 30000)); f.label = ''; }, { min: 50, max: 30000 }), el('span', { class: 'unit' }, 'px'), numIn(() => f.h, v => { f.h = Math.round(clamp(v, 50, 30000)); f.label = ''; }, { min: 50, max: 30000, label: 'Højde' }), el('span', { class: 'unit' }, 'px')));
    } else {
      body.append(row('Bredde', numIn(() => round(f.mmW, 1), v => { f = mmFormat(v, f.mmH, f.ppi, ''); }, { min: 5, max: 3000, step: 0.1, dec: 1 }), el('span', { class: 'unit' }, 'mm'), numIn(() => round(f.mmH, 1), v => { f = mmFormat(f.mmW, v, f.ppi, ''); }, { min: 5, max: 3000, step: 0.1, dec: 1, label: 'Højde' }), el('span', { class: 'unit' }, 'mm')));
    }
    body.append(row('Opløsning', selIn([[72, '72 PPI'], [150, '150 PPI'], [300, '300 PPI'], [600, '600 PPI']], () => f.ppi, v => { f = f.unit === 'mm' ? mmFormat(f.mmW, f.mmH, +v, f.label) : { ...f, ppi: +v }; draw(); })));
    body.append(el('div', { class: 'note' }, `Arbejdsformat: ${f.w} × ${f.h} px${f.unit === 'mm' ? ` (${round(f.mmW, 1)} × ${round(f.mmH, 1)} mm ved ${f.ppi} PPI)` : ''}. Billeder, lag og indstillinger bevares ved skift af format. Eksportopløsningen vælges ved eksport.`));
    const main = mainImg();
    const fromImgs = btn('Brug hovedbilledets mål', () => {
      const i = STORE.info(main); if (!i) return;
      f = { w: Math.min(30000, i.w), h: Math.min(30000, i.h), unit: 'px', ppi: f.ppi, label: '' };
      draw();
    }, { title: 'Formatet får hovedbilledets proportioner og pixelmål', disabled: !main });
    body.append(el('div', { class: 'btns' }, fromImgs));
    body.append(el('div', { class: 'sub' }, 'Egne formater'));
    const list = el('div', { class: 'btns' });
    saved.forEach((s, i) => list.append(el('span', { style: 'display:inline-flex;gap:2px' }, btn(s.name, () => { f = { ...s.f }; draw(); }, { title: fmtLabel(s.f) }), btn('x', () => { saved.splice(i, 1); STORE.ls.set('formats', saved); draw(); }, { title: 'Slet format' }))));
    if (!saved.length) list.append(el('span', { class: 'note' }, 'Gem fx en avis\' spaltebredder som egne formater.'));
    body.append(list);
    body.append(el('div', { class: 'btns' }, btn('Gem som eget format …', async () => { const n = await promptDlg('Gem format', 'Navn', f.label || `${fmtLabel(f)}`); if (n) { saved.push({ name: n.slice(0, 60), f: { ...f, label: n.slice(0, 60) } }); STORE.ls.set('formats', saved); } openFormatWith(f); })));
  };
  const openFormatWith = ff => { f = ff; saved = STORE.ls.get('formats', []); openModal({ title: 'Format', body, ok: 'Anvend', onOk: () => setFormat({ ...f }) }); draw(); };
  openFormatWith(f);
}
function mmFormat(mw, mh, ppi, label) { return { w: Math.max(50, Math.round(mw / 25.4 * ppi)), h: Math.max(50, Math.round(mh / 25.4 * ppi)), unit: 'mm', ppi, label: label || '', mmW: mw, mmH: mh }; }

// ---------- Mobil ----------
function closeMobile() { $('#app').classList.remove('mLeft', 'mRight'); }
