/* Collage – eksport, projekter, skabeloner, hjælp og opstart */
'use strict';
const MAX_MP = 120e6, MAX_SIDE = 32767;

// ---------- Hjælpere ----------
function safeName(s) { return (String(s || 'collage').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-').trim() || 'collage').slice(0, 120); }
function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = el('a', { href: url, download: name }); document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
const fmtBytes = b => b > 1048576 ? (b / 1048576).toFixed(b > 104857600 ? 0 : 1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
const mmOf = (px, ppi) => px / ppi * 25.4;
const imgIdsInUse = () => [...usedCounts().keys()];

// Kan browseren lave et lærred i denne størrelse? (testes inden den egentlige rendering)
function canvasOK(w, h) {
  try {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); if (!x) return false;
    x.fillStyle = '#f00'; x.fillRect(w - 1, h - 1, 1, 1);
    const ok = x.getImageData(w - 1, h - 1, 1, 1).data[3] === 255;
    c.width = c.height = 0; return ok;
  } catch (e) { return false; }
}

// ---------- Eksportindstillinger ----------
function defaultExp() {
  return { fmt: 'jpeg', size: 'orig', scale: 1, w: W(), h: H(), long: 3840, ppi: A.P.format.ppi || 300, q: 92, transparent: false, name: safeName(A.P.name), print: false, mmW: null, bleed: 0, marks: false, gray: false, preset: 'max' };
}
const PRESETS = {
  max: { label: 'Maksimal kvalitet', v: { fmt: 'jpeg', size: 'orig', q: 98, transparent: false, print: false, bleed: 0, marks: false, gray: false } },
  print: { label: 'Print', v: { fmt: 'pdf', size: 'print', ppi: 300, q: 95, transparent: false, print: true, bleed: 3, marks: true, gray: false } },
  web: { label: 'Web', v: { fmt: 'jpeg', size: 'long', long: 2560, q: 85, ppi: 72, transparent: false, print: false, bleed: 0, marks: false, gray: false } },
  social: { label: 'Sociale medier', v: { fmt: 'jpeg', size: 'long', long: 2160, q: 90, ppi: 72, transparent: false, print: false, bleed: 0, marks: false, gray: false } },
  png: { label: 'Transparent PNG', v: { fmt: 'png', size: 'orig', transparent: true, print: false, bleed: 0, marks: false, gray: false } },
  custom: { label: 'Brugerdefineret', v: {} },
};
// Original opløsning: største skala, hvor intet billede opskaleres
function analyse(E) {
  const B = R.build(A.P, { imgInfo: STORE.info });
  const items = [];
  for (const p of B.dl) if (p.t === 'img') {
    const k = G.matrixScale(p.m), rec = STORE.images.get(p.img);
    const label = p.key.startsWith('cell:') ? `Felt ${leafIds().indexOf(p.key.slice(5)) + 1}` : (layerById(p.key.slice(6)) || {}).name || 'Lag';
    items.push({ k, rec, label });
  }
  const sOrig = items.length ? Math.min(...items.map(i => 1 / i.k)) : Math.max(1, 3000 / Math.max(W(), H()));
  return { items, sOrig };
}
function expScale(E, an) {
  const Wd = W(), Hd = H();
  switch (E.size) {
    case 'orig': return an.sOrig;
    case 'scale': return E.scale;
    case 'width': return Math.max(1, E.w) / Wd;
    case 'height': return Math.max(1, E.h) / Hd;
    case 'long': return E.long / Math.max(Wd, Hd);
    case 'print': { const mmW = E.mmW || (A.P.format.unit === 'mm' ? A.P.format.mmW : mmOf(Wd, A.P.format.ppi)); return (mmW / 25.4 * E.ppi) / Wd; }
    default: return 1;
  }
}
function expGeometry(E, S) {
  const ppd = E.ppi / 25.4 / S; // designpx pr. mm ved eksport
  const bleed = E.print ? (E.bleed || 0) * ppd : 0;
  const pad = E.print && E.marks ? bleed + 12 * ppd : bleed;
  const pw = Math.round((W() + 2 * pad) * S), ph = Math.round((H() + 2 * pad) * S);
  return { bleed, pad, pw, ph, ppd };
}

function openExport() {
  closeMobile();
  if (A.crop) { A.crop = false; requestRender(); }
  const E = Object.assign(defaultExp(), A.P.exp || {}, { name: (A.P.exp && A.P.exp.name) || safeName(A.P.name) });
  const userPresets = STORE.ls.get('exportPresets', []);
  const body = el('div', { class: 'cols' });
  const prevBox = el('div', { class: 'expprev' }), info = el('div'), qc = el('div', { class: 'qc' });
  const ctlBox = el('div');
  body.append(el('div', {}, prevBox, info), ctlBox);
  // Miniature (forhåndsvisning)
  (function thumb() {
    const B = R.build(A.P, { imgInfo: STORE.info });
    const s = 360 / Math.max(W(), H()), c = document.createElement('canvas'); c.width = Math.round(W() * s); c.height = Math.round(H() * s);
    const x = c.getContext('2d'); x.scale(s, s); R.drawCanvas(x, B.dl, STORE.previewSrc);
    prevBox.append(el('img', { src: c.toDataURL('image/png'), alt: 'Miniature af collagen' }));
  })();
  let an = analyse(E);
  let okBtn;
  const update = () => {
    const S = expScale(E, an), g = expGeometry(E, S);
    const mp = g.pw * g.ph;
    const mmW = mmOf(g.pw, E.ppi), mmH = mmOf(g.ph, E.ppi);
    const q = E.q / 100;
    let est = '';
    if (E.fmt === 'jpeg') est = '≈ ' + fmtBytes(mp * (0.08 + 0.75 * q ** 6) * 1.1);
    else if (E.fmt === 'webp') est = '≈ ' + fmtBytes(mp * (0.05 + 0.5 * q ** 6));
    else if (E.fmt === 'png') est = '≈ ' + fmtBytes(mp * 2.2);
    else if (E.fmt === 'pdf') est = '≈ ' + fmtBytes(mp * (0.08 + 0.75 * 0.95 ** 6) * 1.1);
    else est = '≈ ' + fmtBytes(mp * 0.9 * 1.37);
    info.replaceChildren(el('dl', { class: 'kv' },
      el('dt', {}, 'Pixelmål'), el('dd', {}, `${g.pw.toLocaleString('da-DK')} × ${g.ph.toLocaleString('da-DK')} px`),
      el('dt', {}, 'Megapixel'), el('dd', {}, (mp / 1e6).toFixed(1).replace('.', ',') + ' MP'),
      el('dt', {}, 'Printmål'), el('dd', {}, `${round(mmW, 1).toLocaleString('da-DK')} × ${round(mmH, 1).toLocaleString('da-DK')} mm ved ${E.ppi} PPI`),
      el('dt', {}, 'Filstørrelse'), el('dd', {}, est)));
    // Kvalitetskontrol
    qc.replaceChildren();
    const warn = [];
    if (mp > MAX_MP) warn.push(['e', `Over sikkerhedsgrænsen på 120 megapixel. Vælg en mindre størrelse.`]);
    if (g.pw > MAX_SIDE || g.ph > MAX_SIDE) warn.push(['e', `Siderne må højst være ${MAX_SIDE.toLocaleString('da-DK')} px.`]);
    for (const it of an.items) {
      const u = S * it.k, eff = E.ppi / u;
      if (u > 1.02) warn.push(['w', `${it.label}: opskaleres ${Math.round((u - 1) * 100)} % – opskalering tilføjer ikke flere detaljer.${E.print ? ` Effektiv opløsning ${Math.round(eff)} PPI.` : ''}`]);
      else if (E.print && eff < 240) warn.push(['w', `${it.label}: effektiv opløsning ${Math.round(eff)} PPI – kan være utilstrækkelig til print.`]);
      else warn.push(['o', `${it.label}: ${Math.round(it.rec.w)} × ${Math.round(it.rec.h)} px original · ${u < 1 ? 'nedskaleres ' + Math.round((1 - u) * 100) + ' %' : 'ingen opskalering'}${E.print ? ` · ${Math.round(eff)} PPI` : ''}`]);
    }
    if (E.fmt === 'jpeg' && (E.transparent || A.P.style.transparent)) warn.push(['w', 'JPEG understøtter ikke gennemsigtighed – baggrundsfarven bruges.']);
    if (E.fmt === 'webp') warn.push(['o', 'WebP gemmer ikke PPI i filen.']);
    if (E.fmt === 'pdf' || E.fmt === 'svg') warn.push(['o', 'Tekst, linjer og former gemmes som vektorer; billeder indlejres i den valgte opløsning.']);
    for (const [c, t] of warn) qc.append(el('div', { class: c }, el('span', {}, c === 'o' ? '✓' : '!'), el('span', {}, t)));
    if (okBtn) okBtn.disabled = mp > MAX_MP || g.pw > MAX_SIDE || g.ph > MAX_SIDE;
  };
  const set = (k, v, redraw) => { E[k] = v; E.preset = 'custom'; if (redraw) draw(); else update(); };
  const draw = () => {
    ctlBox.replaceChildren();
    const pr = el('div', { class: 'presets' });
    for (const [k, p] of Object.entries(PRESETS)) pr.append(btn(p.label, () => { Object.assign(E, p.v, { preset: k }); draw(); }, { cls: E.preset === k ? 'on' : '' }));
    userPresets.forEach((p, i) => pr.append(el('span', { style: 'display:inline-flex;gap:2px' }, btn(p.name, () => { Object.assign(E, p.v, { preset: 'u' + i }); draw(); }, { cls: E.preset === 'u' + i ? 'on' : '' }), btn('x', () => { userPresets.splice(i, 1); STORE.ls.set('exportPresets', userPresets); draw(); }, { title: 'Slet forudindstilling' }))));
    ctlBox.append(pr);
    const sel = (opts, k, redraw = true) => { const s = el('select'); for (const [v, l] of opts) s.append(el('option', { value: v, selected: String(E[k]) === String(v) }, l)); s.addEventListener('change', () => set(k, isNaN(+s.value) || s.value === '' ? s.value : +s.value, redraw)); return s; };
    const num = (k, o = {}) => { const i = el('input', { type: 'number', value: E[k] ?? '', min: o.min, max: o.max, step: o.step || 1 }); i.addEventListener('input', () => { const v = parseFloat(i.value); if (isFinite(v)) set(k, v); }); return i; };
    const chk = (label, k, redraw = true) => { const i = el('input', { type: 'checkbox', checked: !!E[k] }); i.addEventListener('change', () => set(k, i.checked, redraw)); return el('label', { class: 'chk' }, i, label); };
    ctlBox.append(row('Filformat', sel([['jpeg', 'JPEG'], ['png', 'PNG'], ['webp', 'WebP'], ['pdf', 'PDF'], ['svg', 'SVG']], 'fmt')));
    const nm = el('input', { type: 'text', value: E.name }); nm.addEventListener('input', () => { E.name = nm.value; });
    ctlBox.append(row('Filnavn', nm, el('span', { class: 'unit', style: 'width:auto' }, '.' + ({ jpeg: 'jpg' }[E.fmt] || E.fmt))));
    ctlBox.append(row('Størrelse', sel([['orig', 'Original opløsning'], ['scale', 'Skalering'], ['width', 'Bredde'], ['height', 'Højde'], ['long', 'Længste side (2K/4K/8K)'], ['print', 'Printmål (mm × PPI)']], 'size')));
    if (E.size === 'scale') ctlBox.append(row('Skalering', segIn([[1, '1×'], [2, '2×'], [3, '3×'], [4, '4×']], () => E.scale, v => set('scale', v, true))));
    if (E.size === 'width') ctlBox.append(row('Bredde', num('w', { min: 16 }), el('span', { class: 'unit' }, 'px')));
    if (E.size === 'height') ctlBox.append(row('Højde', num('h', { min: 16 }), el('span', { class: 'unit' }, 'px')));
    if (E.size === 'long') ctlBox.append(row('Længste side', segIn([[2048, '2K'], [3840, '4K'], [7680, '8K']], () => E.long, v => set('long', v, true)), num('long', { min: 16 }), el('span', { class: 'unit' }, 'px')));
    if (E.size === 'print') {
      if (!E.mmW) E.mmW = round(A.P.format.unit === 'mm' ? A.P.format.mmW : mmOf(W(), A.P.format.ppi), 1);
      const mmH = () => round(E.mmW * H() / W(), 1);
      const hInfo = el('span', { class: 'unit', style: 'width:auto' }, `× ${mmH()} mm`);
      const wi = num('mmW', { min: 5, step: 0.1 }); wi.addEventListener('input', () => { hInfo.textContent = `× ${mmH()} mm`; });
      ctlBox.append(row('Bredde', wi, hInfo));
    }
    ctlBox.append(row('Opløsning', segIn([[72, '72'], [150, '150'], [300, '300'], [600, '600']], () => E.ppi, v => set('ppi', v, true)), el('span', { class: 'unit', style: 'width:auto' }, 'PPI')));
    if (['jpeg', 'webp', 'pdf', 'svg'].includes(E.fmt)) {
      const r = el('input', { type: 'range', min: 40, max: 100, value: E.q }), n = el('span', { class: 'unit', style: 'width:30px' }, E.q);
      r.addEventListener('input', () => { n.textContent = r.value; set('q', +r.value); });
      ctlBox.append(row(E.fmt === 'pdf' || E.fmt === 'svg' ? 'Billedkvalitet' : 'Kvalitet', r, n));
    }
    if (E.fmt !== 'jpeg') ctlBox.append(row('Baggrund', chk('Transparent baggrund', 'transparent')));
    else ctlBox.append(row('Baggrund', el('span', { class: 'note' }, 'Baggrundsfarven ' + A.P.style.bg.toUpperCase())));
    ctlBox.append(row('Print', chk('Printtilstand', 'print')));
    if (E.print) {
      ctlBox.append(row('Beskæringstillæg', num('bleed', { min: 0, max: 20, step: 0.5 }), el('span', { class: 'unit' }, 'mm')));
      ctlBox.append(row('', chk('Skæremærker', 'marks')));
      ctlBox.append(row('', chk('Gråtoner', 'gray', false)));
      ctlBox.append(el('div', { class: 'note' }, 'RGB er standard. CMYK og PDF/X tilbydes ikke, fordi farvestyringen ikke er valideret. Beskæringstillæg forlænger baggrund og yderste billeder ud over skærekanten, når der ikke er ydre margen.'));
    }
    ctlBox.append(qc);
    update();
  };
  const savePreset = async () => { const n = await promptDlg('Gem eksportindstillinger', 'Navn', 'Mine indstillinger'); if (n) { const { name, preset, ...v } = E; userPresets.push({ name: n.slice(0, 40), v }); STORE.ls.set('exportPresets', userPresets); } openExportAgain(); };
  const openExportAgain = () => { A.P.exp = { ...E }; openExport(); };
  const copyB = btn('clip', () => copyToClipboard(E), { title: 'Kopiér collagen til udklipsholderen (PNG)', label: ' Kopiér' });
  const m = openModal({ title: 'Eksportér', body, wide: true, ok: 'Eksportér', footer: [btn('Gem indstillinger …', savePreset), copyB, el('span', { class: 'grow' })],
    onOk: async () => { A.P.exp = { ...E }; commit(); const ok = await runExport(E); return ok === true; } });
  okBtn = m.dlg.querySelector('.df .primary');
  draw();
}

async function runExport(E) {
  const an = analyse(E), S = expScale(E, an), g = expGeometry(E, S);
  if (g.pw * g.ph > MAX_MP || g.pw > MAX_SIDE || g.ph > MAX_SIDE) { showError('For store eksportdimensioner', [`${g.pw} × ${g.ph} px overskrider grænsen. Vælg en mindre størrelse.`]); return false; }
  const ext = { jpeg: 'jpg' }[E.fmt] || E.fmt;
  const name = safeName(E.name) + '.' + ext;
  const transparent = E.fmt === 'jpeg' ? false : (E.transparent || A.P.style.transparent);
  const B = R.build(A.P, { imgInfo: STORE.info, bleed: g.bleed, pad: g.pad, gray: E.print && E.gray, transparent, marks: E.print && E.marks, markLen: 8 * g.ppd, markGap: 2 * g.ppd, markW: 0.25 * g.ppd });
  if (E.print && E.marks && !transparent) { B.dl[0] = { ...B.dl[0] }; B.dl.unshift({ t: 'rect', x: 0, y: 0, w: B.W, h: B.H, fill: '#ffffff' }); }
  const loader = STORE.fullLoader();
  busy(true, 'Indlæser originalbilleder …');
  try {
    await tick();
    await loader.load([...new Set(B.dl.filter(p => p.t === 'img').map(p => p.img))]);
    busy(true, `Renderer ${g.pw.toLocaleString('da-DK')} × ${g.ph.toLocaleString('da-DK')} px …`);
    await tick();
    let blob;
    if (E.fmt === 'svg') {
      const svg = await R.toSVG(B, loader.get, { scale: S, quality: E.q / 100, title: A.P.name, progress: tick });
      blob = new Blob([svg], { type: 'image/svg+xml' });
    } else if (E.fmt === 'pdf') {
      const k = 72 / E.ppi * S;
      const trim = { x: g.pad, y: g.pad, w: W(), h: H() };
      const bytes = await R.toPDF(B, loader.get, { k, scale: S, quality: E.q / 100, title: A.P.name, trim: E.print ? trim : null, bleedBox: E.print && g.bleed ? { x: g.pad - g.bleed, y: g.pad - g.bleed, w: W() + 2 * g.bleed, h: H() + 2 * g.bleed } : null, progress: tick });
      blob = new Blob([bytes], { type: 'application/pdf' });
    } else {
      blob = await renderRaster(B, S, g, E, loader, transparent);
    }
    loader.release();
    busy(false);
    if (!blob || !blob.size) throw new Error('Den eksporterede fil er tom.');
    const info = `${g.pw} × ${g.ph} px, ${fmtBytes(blob.size)}`;
    if (['jpeg', 'png'].includes(E.fmt) && canSaveToPhotos(blob, name)) { offerPhotos(blob, name, info); return 'photos'; }
    download(blob, name);
    toast(`Eksporteret: ${name} (${info})`, '', 5000);
    return true;
  } catch (e) {
    loader.release(); busy(false);
    console.error(e);
    showError('Eksporten mislykkedes', [e.message || String(e), 'Prøv en mindre størrelse, et andet format eller luk andre faner for at frigøre hukommelse.']);
    return false;
  }
}
// ---------- iPhone/iPad/Android: gem i billedgalleriet via delingsmenuen ----------
function isMobileOS() {
  const ua = navigator.userAgent || '';
  return /iPhone|iPad|iPod|Android/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}
function canSaveToPhotos(blob, name) {
  try { return isMobileOS() && !!navigator.share && !!navigator.canShare && navigator.canShare({ files: [new File([blob], name, { type: blob.type })] }); } catch (e) { return false; }
}
// Delingsmenuen kræver et tryk fra brugeren, så den åbnes fra en knap, når billedet er klar
function offerPhotos(blob, name, info) {
  const file = new File([blob], name, { type: blob.type, lastModified: Date.now() });
  const url = URL.createObjectURL(blob);
  const body = el('div', {},
    el('div', { class: 'expprev', style: 'aspect-ratio:auto;height:200px;margin-bottom:10px' }, el('img', { src: url, alt: 'Eksporteret collage' })),
    el('p', {}, `${name} · ${info}`),
    el('p', { class: 'note' }, 'Tryk på "Gem i Fotos", og vælg derefter "Gem billede" i delingsmenuen. Billedet gemmes i fuld opløsning.'));
  const share = async () => {
    try { await navigator.share({ files: [file] }); toast('Billedet er delt – vælg "Gem billede" for at lægge det i Fotos.'); closeModal(); }
    catch (e) { if (e && e.name === 'AbortError') return; showError('Delingsmenuen kunne ikke åbnes', [e.message || String(e), 'Brug "Gem som fil" i stedet.']); }
  };
  openModal({ title: 'Billedet er klar', body, ok: 'Gem i Fotos', onOk: async () => { await share(); return false; },
    footer: [btn('Gem som fil', () => { download(blob, name); closeModal(); })], cancel: 'Luk',
    onClose: () => setTimeout(() => URL.revokeObjectURL(url), 1000) });
}
async function renderRaster(B, S, g, E, loader, transparent) {
  if (!canvasOK(g.pw, g.ph)) throw new Error(`Browseren kan ikke oprette et billede på ${g.pw} × ${g.ph} px. Vælg en mindre størrelse.`);
  const c = document.createElement('canvas'); c.width = g.pw; c.height = g.ph;
  const x = c.getContext('2d');
  if (E.fmt === 'jpeg') { x.fillStyle = A.P.style.bg; x.fillRect(0, 0, g.pw, g.ph); }
  x.setTransform(S, 0, 0, S, 0, 0);
  R.drawCanvas(x, B.dl, loader.get);
  const type = { jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[E.fmt];
  let blob = await new Promise(res => c.toBlob(res, type, E.q / 100));
  c.width = c.height = 0;
  if (!blob) throw new Error('Browseren kunne ikke kode billedet (muligvis for lidt hukommelse).');
  if (E.fmt === 'webp' && blob.type !== 'image/webp') throw new Error('Denne browser kan ikke gemme WebP. Vælg JPEG eller PNG.');
  if (E.fmt !== 'webp') blob = await STORE.setPPI(blob, E.ppi);
  return blob;
}
async function copyToClipboard(E) {
  if (!navigator.clipboard || !window.ClipboardItem) { showError('Kopiering ikke understøttet', ['Denne browser understøtter ikke kopiering af billeder til udklipsholderen. Brug Eksportér i stedet.']); return; }
  const an = analyse(E);
  const S = Math.min(expScale(E, an), 4096 / Math.max(W(), H()));
  const g = { pw: Math.round(W() * S), ph: Math.round(H() * S) };
  const B = R.build(A.P, { imgInfo: STORE.info });
  const loader = STORE.fullLoader();
  const make = async () => {
    await loader.load([...new Set(B.dl.filter(p => p.t === 'img').map(p => p.img))]);
    const c = document.createElement('canvas'); c.width = g.pw; c.height = g.ph;
    const x = c.getContext('2d'); x.setTransform(S, 0, 0, S, 0, 0); R.drawCanvas(x, B.dl, loader.get);
    const b = await new Promise(res => c.toBlob(res, 'image/png')); loader.release();
    if (!b) throw new Error('Kunne ikke kode billedet');
    return b;
  };
  try {
    busy(true, 'Kopierer …');
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': make() })]);
    busy(false); toast(`Collagen er kopieret (${g.pw} × ${g.ph} px PNG).`);
  } catch (e) { busy(false); loader.release(); showError('Kopiering mislykkedes', [e.message || String(e)]); }
}

// ---------- Projekter ----------
async function saveProject(copy = false) {
  try {
    let name = A.P.name || 'Collage';
    if (copy) { const n = await promptDlg('Gem kopi af projektet', 'Projektnavn', name + ' (kopi)'); if (!n || !n.trim()) return; name = n.trim(); }
    else if (!A.P.name || A.P.name === 'Collage') {
      // Første gang: spørg om et navn i stedet for at gemme som "Collage.collage"
      const d = new Date(), ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const n = await promptDlg('Gem projekt', 'Projektnavn', `Collage ${ds}`);
      if (!n || !n.trim()) return;
      name = A.P.name = n.trim().slice(0, 120); commit();
    }
    busy(true, 'Gemmer projekt …');
    const P = copy ? { ...JSON.parse(snapshot()), name } : A.P;
    const blob = await STORE.pack('project', P, [...STORE.images.keys()]);
    busy(false);
    download(blob, safeName(name) + '.collage');
    toast(`Projektet er gemt med ${STORE.images.size} originalbilleder (${fmtBytes(blob.size)}).`);
  } catch (e) { busy(false); showError('Projektet kunne ikke gemmes', [e.message || String(e)]); }
}
// Sikker indlæsning: kun kendte felter og gyldige værdier
const HEX = /^#[0-9a-f]{6}$/i;
const num = (v, d, a = -1e7, b = 1e7) => (typeof v === 'number' && isFinite(v)) ? clamp(v, a, b) : d;
const str = (v, d = '', n = 500) => typeof v === 'string' ? v.slice(0, n) : d;
const col = (v, d) => typeof v === 'string' && HEX.test(v) ? v : d;
const okId = v => typeof v === 'string' && /^[\w-]{1,64}$/.test(v);
function cleanAdj(a) { a = a || {}; return { b: num(a.b, 0, -100, 100), c: num(a.c, 0, -100, 100), s: num(a.s, 0, -100, 100), bw: !!a.bw }; }
function cleanT(t, imgOk) { t = t || {}; return { img: imgOk(t.img) ? t.img : null, fit: t.fit === 'fit' ? 'fit' : 'fill', zoom: num(t.zoom, 1, 0.05, 50), fx: num(t.fx, 0.5, 0, 1), fy: num(t.fy, 0.5, 0, 1), rot: num(t.rot, 0, -360, 360), flipH: !!t.flipH, flipV: !!t.flipV, adj: cleanAdj(t.adj) }; }
function cleanTree(n, depth = 0) {
  if (!n || typeof n !== 'object' || depth > 40 || !okId(n.id)) return null;
  if (n.k === 'leaf') return { k: 'leaf', id: n.id };
  if (n.k === 'split' && (n.d === 'v' || n.d === 'h') && Array.isArray(n.c) && n.c.length === 2) {
    const c0 = cleanTree(n.c[0], depth + 1), c1 = cleanTree(n.c[1], depth + 1);
    if (!c0 || !c1) return null;
    const o = { k: 'split', id: n.id, d: n.d, a: num(n.a, 0.5, -2, 3), b: num(n.b, 0.5, -2, 3), c: [c0, c1] };
    if (n.bend) o.bend = num(n.bend, 0, -0.5, 0.5);
    return o;
  }
  return null;
}
function sanitizeProject(p, imgOk) {
  const d = newProject();
  if (!p || typeof p !== 'object') throw new Error('Projektdata mangler.');
  const f = p.format || {};
  const P = d;
  P.name = str(p.name, 'Collage', 120);
  P.format = { w: Math.round(num(f.w, 3000, 50, 30000)), h: Math.round(num(f.h, 2000, 50, 30000)), unit: f.unit === 'mm' ? 'mm' : 'px', ppi: [72, 150, 300, 600].includes(f.ppi) ? f.ppi : 300, label: str(f.label, '', 60), mmW: f.unit === 'mm' ? num(f.mmW, null, 1, 5000) : null, mmH: f.unit === 'mm' ? num(f.mmH, null, 1, 5000) : null };
  const s = p.style || {};
  P.style = { margin: num(s.margin, 0, 0, 10000), gap: num(s.gap, 0, 0, 10000), radius: num(s.radius, 0, 0, 10000), bg: col(s.bg, '#ffffff'), transparent: !!s.transparent };
  const ls = p.lines || {}, cleanLine = (x, dd) => ({ width: num(x.width, dd.width, 0, 5000), color: col(x.color, dd.color), opacity: num(x.opacity, dd.opacity, 0, 1), style: ['solid', 'dashed', 'dotted'].includes(x.style) ? x.style : dd.style });
  P.lines = { mode: ls.mode === 'individual' ? 'individual' : 'shared', ...cleanLine(ls, d.lines) };
  P.lineStyles = {}; for (const [k, v] of Object.entries(p.lineStyles || {})) if (okId(k) && v) P.lineStyles[k] = cleanLine(v, P.lines);
  P.hiddenDiv = {}; for (const [k, v] of Object.entries(p.hiddenDiv || {})) if (okId(k)) P.hiddenDiv[k] = !!v;
  const lay = p.layout || {};
  const tree = lay.tree === null ? null : cleanTree(lay.tree);
  P.layout = { id: str(lay.id, 'custom', 40), kind: str(lay.kind, 'trad', 20), tree: lay.tree === null ? null : (tree || d.layout.tree), ba: ['side', 'overlap'].includes(lay.ba) ? lay.ba : null };
  P.type = ['trad', 'skraa', 'ba', 'free', 'pip'].includes(p.type) ? p.type : (P.layout.ba ? 'ba' : P.layout.tree === null ? 'free' : ['skraa'].includes(P.layout.kind) ? 'skraa' : 'trad');
  P.cells = {};
  for (const l of G.leaves(P.layout.tree)) P.cells[l.id] = cleanT((p.cells || {})[l.id], imgOk);
  P.ba = { sync: !!(p.ba && p.ba.sync), labels: p.ba ? p.ba.labels !== false : true };
  P.layers = [];
  for (const L of Array.isArray(p.layers) ? p.layers.slice(0, 500) : []) {
    if (!L || !okId(L.id)) continue;
    const base = { id: L.id, name: str(L.name, 'Lag', 80), x: num(L.x, 0), y: num(L.y, 0), w: num(L.w, 100, 1, 1e6), rot: num(L.rot, 0, -360, 360), opacity: num(L.opacity, 1, 0, 1), locked: !!L.locked, hidden: !!L.hidden, role: ['label', 'num'].includes(L.role) ? L.role : undefined };
    const sh = L.shadow || {}, shadow = { on: !!sh.on, color: col(sh.color, '#000000'), dx: num(sh.dx, 0), dy: num(sh.dy, 0), blur: num(sh.blur, 0, 0, 1e5), opacity: num(sh.opacity, 0.45, 0, 1) };
    if (L.type === 'image') {
      const shapes = ['rect', 'square', 'circle', 'ellipse', 'rounded', 'triangle', 'parallelogram', 'hexagon'];
      const b = L.border || {};
      const t = cleanT(L.t, imgOk); const img = imgOk(L.img) ? L.img : null; t.img = img;
      const dd = L.detail && typeof L.detail === 'object' ? { x: num(L.detail.x, 0), y: num(L.detail.y, 0), k: num(L.detail.k, 3, 1.01, 50), marker: L.detail.marker !== false, line: L.detail.line !== false, style: L.detail.style === 'drawn' ? 'drawn' : 'line', color: col(L.detail.color, '#e3261c'), width: num(L.detail.width, 0, 0, 1e4) || undefined } : undefined;
      P.layers.push({ ...base, type: 'image', detail: dd, img, h: num(L.h, 100, 1, 1e6), shape: shapes.includes(L.shape) ? L.shape : 'rect', radius: num(L.radius, 0, 0, 1e5), border: { width: num(b.width, 0, 0, 1e5), color: col(b.color, '#ffffff'), opacity: num(b.opacity, 1, 0, 1) }, shadow, t, lockRatio: L.lockRatio !== false });
    } else if (L.type === 'text') {
      const bg = L.bg || {};
      P.layers.push({ ...base, type: 'text', text: str(L.text, '', 5000), font: R.FONTS[L.font] ? L.font : 'Helvetica', size: num(L.size, 40, 1, 1e5), weight: L.weight >= 600 ? 700 : 400, color: col(L.color, '#ffffff'), lh: num(L.lh, 1.2, 0.5, 5), align: ['left', 'center', 'right'].includes(L.align) ? L.align : 'left', auto: !!L.auto, bg: { color: col(bg.color, '#000000'), opacity: num(bg.opacity, 0, 0, 1), pad: num(bg.pad, 0, 0, 1e5) } });
    } else if (L.type === 'shape') {
      const shapes = ['rect', 'rounded', 'ellipse', 'triangle', 'parallelogram', 'hexagon', 'line', 'circle', 'square', 'drawn', 'arrow'];
      P.layers.push({ ...base, type: 'shape', shape: shapes.includes(L.shape) ? L.shape : 'rect', h: num(L.h, 100, 0, 1e6), fill: col(L.fill, '#ffffff'), fillOp: num(L.fillOp, 1, 0, 1), stroke: col(L.stroke, '#ffffff'), strokeW: num(L.strokeW, 0, 0, 1e5), strokeOp: num(L.strokeOp, 1, 0, 1), style: ['solid', 'dashed', 'dotted'].includes(L.style) ? L.style : 'solid', radius: num(L.radius, 0, 0, 1e5), bend: num(L.bend, 0, -0.5, 0.5), lockRatio: !!L.lockRatio, shadow });
    }
  }
  P.exp = p.exp && typeof p.exp === 'object' ? { ...defaultExpSafe(), ...Object.fromEntries(Object.entries(p.exp).filter(([k, v]) => ['fmt', 'size', 'scale', 'w', 'h', 'long', 'ppi', 'q', 'transparent', 'name', 'print', 'mmW', 'bleed', 'marks', 'gray', 'preset'].includes(k) && ['string', 'number', 'boolean'].includes(typeof v) && (typeof v !== 'string' || v.length < 200))) } : null;
  return P;
}
function defaultExpSafe() { return { fmt: 'jpeg', size: 'orig', scale: 1, ppi: 300, q: 92 }; }
async function openProjectFile(file) {
  try {
    busy(true, 'Åbner projekt …');
    const { header, imgs } = await STORE.unpack(file);
    if (header.kind === 'template') { busy(false); await importTemplateFile(file); return; }
    const missing = [], errs = [];
    // Nyt projekt: ryd bibliotek
    STORE.images.clear(); STORE.savedBlobs.clear();
    for (const im of imgs) {
      if (im.missing) { missing.push(im.name || im.id); continue; }
      try { await STORE.addBlob(im.blob, im.name, { id: im.id, credit: im.credit }); } catch (e) { errs.push(e.message); }
      await tick();
    }
    const P = sanitizeProject(header.project, id => okId(id) && STORE.images.has(id));
    A.P = P; A.sel = null; A.crop = false; A.view.auto = true;
    resetHistory(); markDirty(); refresh();
    busy(false);
    const refs = new Set(); for (const c of Object.values(header.project.cells || {})) if (c && c.img) refs.add(c.img); for (const L of header.project.layers || []) if (L && L.img) refs.add(L.img);
    for (const r of refs) if (!STORE.images.has(r) && !missing.includes(r)) missing.push(r);
    if (missing.length || errs.length) showError('Projektet er åbnet med mangler', [...(missing.length ? [`${missing.length} billede(r) manglede i projektfilen. Felterne er tomme – importér billederne igen.`] : []), ...errs]);
    else toast(`Projektet "${P.name}" er åbnet.`);
  } catch (e) { busy(false); showError('Projektet kunne ikke åbnes', [e.message || String(e)]); }
}
async function newProjectAction() {
  const ok = !STORE.images.size && !A.P.layers.length ? true : await confirmDlg('Start et nyt projekt? Det nuværende arbejde fjernes fra browserens automatiske lagring. Gem projektet først, hvis du vil beholde det.', 'Nyt projekt');
  if (!ok) return;
  STORE.images.clear();
  A.P = newProject(); A.sel = null; A.crop = false; A.view.auto = true;
  resetHistory(); markDirty(); refresh();
}

// ---------- Egne skabeloner ----------
A.templates = [];
async function loadTemplates() { try { A.templates = (await STORE.idb.all('templates')).sort((a, b) => (b.fav - a.fav) || (b.created - a.created)); } catch (e) { A.templates = []; } }
function templatesBody() {
  const box = el('div');
  box.append(el('div', { class: 'btns' }, btn('Gem som skabelon …', saveTemplateDialog)));
  if (!A.templates.length) { box.append(el('div', { class: 'note' }, 'Gem den aktuelle collage som skabelon for at genbruge format, felter, linjer, tekster og eksportindstillinger.')); return box; }
  const g = el('div', { class: 'tpl' });
  for (const t of A.templates) {
    const it = el('div', { class: 'tp', title: t.name, tabindex: 0, role: 'button' }, el('img', { src: t.thumb, alt: '' }), el('div', { class: 'tn' }, t.fav ? el('span', { class: 'star', style: 'flex:none' }, '★') : null, el('span', {}, t.name), el('button', { class: 'ib', type: 'button', title: 'Flere handlinger', style: 'border:0;background:none;cursor:pointer;color:inherit', onclick: e => { e.stopPropagation(); tplMenu(t, e); } }, ic('more'))));
    it.addEventListener('click', () => applyTemplate(t));
    g.append(it);
  }
  box.append(g);
  return box;
}
function tplMenu(t, e) {
  const close = () => { m.remove(); document.removeEventListener('pointerdown', out, true); };
  const out = ev => { if (!m.contains(ev.target)) close(); };
  const act = fn => async () => { close(); await fn(); await loadTemplates(); renderLeft(); };
  const m = el('div', { class: 'menu' },
    el('button', { onclick: act(() => applyTemplate(t)) }, 'Anvend'),
    el('button', { onclick: act(async () => { t.fav = !t.fav; await STORE.idb.put('templates', t); }) }, t.fav ? 'Fjern fra favoritter' : 'Marker som favorit'),
    el('button', { onclick: act(async () => { const n = await promptDlg('Omdøb skabelon', 'Navn', t.name); if (n) { t.name = n.slice(0, 80); await STORE.idb.put('templates', t); } }) }, 'Omdøb …'),
    el('button', { onclick: act(async () => { await STORE.idb.put('templates', { ...t, id: STORE.uid(), name: t.name + ' (kopi)', created: Date.now() }); }) }, 'Duplikér'),
    el('button', { onclick: act(() => exportTemplate(t)) }, 'Eksportér …'),
    el('button', { onclick: act(async () => { if (await confirmDlg(`Slet skabelonen "${t.name}"?`, 'Slet')) await STORE.idb.del('templates', t.id); }) }, 'Slet'));
  document.body.append(m);
  const r = e.target.getBoundingClientRect();
  m.style.left = Math.min(r.left, innerWidth - 180) + 'px'; m.style.top = Math.min(r.bottom + 4, innerHeight - 220) + 'px';
  setTimeout(() => document.addEventListener('pointerdown', out, true), 0);
}
function thumbData(P, max = 300) {
  const s = max / Math.max(P.format.w, P.format.h), c = document.createElement('canvas');
  c.width = Math.round(P.format.w * s); c.height = Math.round(P.format.h * s);
  const x = c.getContext('2d'); x.scale(s, s);
  const B = R.build(P, { imgInfo: STORE.info, preview: true });
  R.drawCanvas(x, B.dl, STORE.previewSrc, { placeholder: (cx, p) => { R.tracePath(cx, p.clip); cx.fillStyle = '#9a9a9a'; cx.fill(); } });
  return c.toDataURL('image/jpeg', 0.8);
}
function saveTemplateDialog() {
  let name = A.P.name || 'Skabelon', withPhotos = false;
  const t = el('input', { type: 'text', value: name }); t.addEventListener('input', () => { name = t.value; });
  const ch = el('input', { type: 'checkbox' }); ch.addEventListener('change', () => { withPhotos = ch.checked; });
  openModal({ title: 'Gem som skabelon', body: el('div', {}, row('Navn', t), row('', el('label', { class: 'chk' }, ch, 'Medtag de aktuelle fotografier')),
    el('div', { class: 'note' }, 'Skabelonen gemmer format, felter, masker, skillelinjer, afstand, margener, billede i billede, tekster, grafiske elementer og eksportindstillinger.')), ok: 'Gem',
  onOk: async () => {
    try {
      const P = JSON.parse(snapshot());
      const ids = withPhotos ? imgIdsInUse() : [];
      if (!withPhotos) { for (const k in P.cells) P.cells[k].img = null; for (const L of P.layers) if (L.type === 'image') { L.img = null; L.t.img = null; } }
      const images = ids.map(id => { const r = STORE.images.get(id); return { id, name: r.name, type: r.type, credit: r.credit, blob: r.blob }; });
      const rec = { id: STORE.uid(), name: (name || 'Skabelon').slice(0, 80), fav: false, created: Date.now(), thumb: thumbData(P), project: P, withPhotos, images };
      await STORE.idb.put('templates', rec);
      await loadTemplates(); renderLeft(); toast('Skabelonen er gemt.');
    } catch (e) { showError('Skabelonen kunne ikke gemmes', [e.message || String(e)]); return false; }
  } });
}
async function applyTemplate(t) {
  const ok = await confirmDlg(`Anvend skabelonen "${t.name}"? Den aktuelle collage erstattes. Billederne i biblioteket bevares${t.withPhotos ? ', og skabelonens fotografier tilføjes' : ''}.`, 'Anvend');
  if (!ok) return;
  try {
    for (const im of t.images || []) if (!STORE.images.has(im.id)) { try { await STORE.addBlob(im.blob, im.name, { id: im.id, credit: im.credit }); } catch (e) { /* spring over */ } }
    const order = cellOrder().map(c => c.img).filter(Boolean).concat(unusedImages());
    const P = sanitizeProject(t.project, id => okId(id) && STORE.images.has(id));
    if (!t.withPhotos) {
      const q = [...new Set(order)];
      for (const id of G.leaves(P.layout.tree).map(l => l.id)) if (!P.cells[id].img && q.length) P.cells[id] = Object.assign(P.cells[id], { img: q.shift() });
      for (const L of P.layers) if (L.type === 'image' && !L.img && q.length) { L.img = q.shift(); L.t.img = L.img; }
    }
    P.name = A.P.name;
    A.P = P; A.sel = null; A.crop = false; A.view.auto = true; changed(); refresh();
  } catch (e) { showError('Skabelonen kunne ikke anvendes', [e.message || String(e)]); }
}
async function exportTemplate(t) {
  const ids = (t.images || []).map(i => i.id);
  // midlertidigt: brug pack med skabelonens egne billeder
  const tmp = new Map(); for (const im of t.images || []) if (!STORE.images.has(im.id)) { tmp.set(im.id, true); STORE.images.set(im.id, { ...im, size: im.blob.size }); }
  try {
    const blob = await STORE.pack('template', t.project, ids, { template: { name: t.name, withPhotos: t.withPhotos, thumb: t.thumb } });
    download(blob, safeName(t.name) + '.collageskabelon');
  } finally { for (const id of tmp.keys()) STORE.images.delete(id); }
}
async function importTemplateFile(file) {
  try {
    const { header, imgs } = await STORE.unpack(file);
    const meta = header.template || {};
    const P0 = header.project;
    const images = imgs.filter(i => !i.missing).map(i => ({ id: i.id, name: i.name, type: i.type, credit: i.credit, blob: i.blob }));
    const P = sanitizeProject(P0, id => okId(id));
    const rec = { id: STORE.uid(), name: str(meta.name || P.name, 'Skabelon', 80), fav: false, created: Date.now(), thumb: typeof meta.thumb === 'string' && meta.thumb.startsWith('data:image/') ? meta.thumb : '', project: P, withPhotos: !!images.length, images };
    if (!rec.thumb) rec.thumb = thumbData(P);
    await STORE.idb.put('templates', rec);
    await loadTemplates(); A.ui.closed.tpl = false; renderLeft(); toast(`Skabelonen "${rec.name}" er importeret.`);
  } catch (e) { showError('Skabelonen kunne ikke importeres', [e.message || String(e)]); }
}

// ---------- Hjælp ----------
function openHelp() {
  const mod = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? 'Cmd' : 'Ctrl';
  const keys = [[`${mod} + Z`, 'Fortryd'], [`${mod} + Shift + Z`, 'Gentag'], [`${mod} + S`, 'Gem projekt'], [`${mod} + O`, 'Åbn projekt'], [`${mod} + E`, 'Eksportér'], [`${mod} + D`, 'Duplikér valgt element'], ['Delete / Backspace', 'Slet valgt element'], ['Escape', 'Fjern markering eller afslut beskæring'], ['Enter', 'Start/afslut beskæring af valgt billede'], ['Piletaster', 'Flyt valgt element'], ['Shift + piletaster', 'Flyt i større trin'], [`${mod} + 0`, 'Tilpas til arbejdsområdet'], [`${mod} + 1`, 'Vis i 100 procent'], [`${mod} + + / −`, 'Zoom ind/ud'], ['Mellemrum + træk', 'Panorér arbejdsområdet'], [`${mod} + scroll / knib`, 'Zoom'], ['Shift under rotation', 'Rotér i trin på 15°'], ['Shift under skalering', 'Bevar proportioner'], ['Alt under skalering', 'Skalér fra midten']];
  const tbl = el('table', {}, ...keys.map(([k, v]) => el('tr', {}, el('td', {}, k), el('td', {}, v))));
  const body = el('div', { class: 'help' },
    el('h3', {}, 'Kom i gang'),
    el('p', {}, '1. Træk billeder ind, eller vælg Importér. 2. Vælg et layout i venstre panel – billederne placeres automatisk. 3. Klik på et billede, en skillelinje eller et lag for at se indstillingerne til højre. 4. Eksportér.'),
    el('p', {}, 'Dobbeltklik på et billede for at beskære: træk for at flytte fotografiet i rammen, scroll eller knib for at zoome. Træk et billede til et andet felt for at bytte plads. Træk i skillelinjer og deres endepunkter for at ændre layoutet.'),
    el('h3', {}, 'Tastaturgenveje'), tbl,
    el('h3', {}, 'Lagring'),
    el('p', {}, 'Arbejdet gemmes automatisk i browseren, men det erstatter ikke en projektfil. Gem projektet (.collage) – filen indeholder originalbillederne og kan åbnes på en anden computer.'),
    el('h3', {}, 'Redaktionel integritet'),
    el('p', {}, 'Collage ændrer aldrig fotografiernes indhold. Der er ingen generativ udfyldning, fjernelse af personer eller objekter eller anden AI-manipulation. Originalbillederne bevares uændret; beskæring og justeringer er ikke-destruktive.'),
    el('h3', {}, 'Om'),
    el('p', {}, `Collage · Udviklet af RH · Version ${APP_VERSION}. Alle billeder behandles lokalt i browseren. PDF-eksport bruger pdf-lib 1.17.1 (MIT-licens, © 2019 Andrew Dillon), som er indlejret i filen.`),
    el('p', {}, 'Bemærk: noindex i sidens metadata beder søgemaskiner om ikke at indeksere siden, men er ikke en adgangsbeskyttelse.'));
  openModal({ title: 'Hjælp', body, cancel: 'Luk', wide: true });
}

// ---------- Opstart ----------
function applyTheme(t) { $('#app').dataset.theme = t; document.documentElement.dataset.theme = t; STORE.ls.set('theme', t); requestRender(); }
async function boot() {
  $('#ver').textContent = APP_VERSION;
  applyTheme(STORE.ls.get('theme', matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'));
  paintIcons();
  initCanvas();
  const acts = {
    new: newProjectAction, open: () => $('#fileProj').click(), save: () => saveProject(false), savecopy: () => saveProject(true), undo, redo, format: openFormat,
    theme: () => applyTheme($('#app').dataset.theme === 'dark' ? 'light' : 'dark'), help: openHelp, export: openExport, import: () => { $('#fileImg').dataset.mode = ''; $('#fileImg').click(); },
    zoomIn: () => zoomCenter(1.25), zoomOut: () => zoomCenter(0.8), fit: fitView, z100: () => { const { w, h } = viewSize(); zoomAt(1, w / 2, h / 2); },
    guides: () => { A.guides = !A.guides; STORE.ls.set('guides', A.guides); refreshPanels(); requestRender(); },
    snap: () => { A.snap = !A.snap; STORE.ls.set('snap', A.snap); refreshPanels(); },
    fullscreen: () => { const d = document.documentElement; if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else if (d.requestFullscreen) d.requestFullscreen().catch(() => toast('Fuldskærm er ikke tilgængelig her.')); else if (d.webkitRequestFullscreen) d.webkitRequestFullscreen(); else toast('Fuldskærm understøttes ikke i denne browser.'); },
    toggleLeft: () => { $('#app').classList.toggle('noLeft'); requestRender(); }, toggleRight: () => { $('#app').classList.toggle('noRight'); requestRender(); },
    mLeft: () => { const a = $('#app'); a.classList.remove('mRight'); a.classList.toggle('mLeft'); }, mRight: () => { const a = $('#app'); a.classList.remove('mLeft'); a.classList.toggle('mRight'); },
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && acts[b.dataset.act]) { e.preventDefault(); acts[b.dataset.act](); } });
  $('#scrim').addEventListener('click', closeMobile);
  $('#fileImg').addEventListener('change', async e => {
    const files = [...e.target.files]; const mode = e.target.dataset.mode; e.target.value = ''; e.target.dataset.mode = '';
    if (!files.length) return;
    if (mode === 'logo') { await importFiles(files.slice(0, 1), ids => { const L = newImageLayer(ids[0], { name: 'Logo', w: W() * 0.18, border: { width: 0, color: '#ffffff', opacity: 1 }, t: { fit: 'fit' } }); const m = Math.min(W(), H()) * 0.04; L.x = W() - m - L.w / 2; L.y = m + L.h / 2; A.P.layers.push(L); A.sel = { k: 'layer', id: L.id }; }); return; }
    if (mode === 'pip') { await importFiles(files, ids => { ensureBase(); const m = Math.min(W(), H()); const L = newImageLayer(ids[ids.length - 1], { w: W() * 0.3 }); L.x = W() - m * 0.04 - L.w / 2; L.y = H() - m * 0.04 - L.h / 2; A.P.layers.push(L); A.sel = { k: 'layer', id: L.id }; }); return; }
    if (mode === 'pick' && pickImage.cb) { const cb = pickImage.cb; pickImage.cb = null; await importFiles(files, ids => cb(ids[0])); return; }
    await importFiles(files);
  });
  $('#fileProj').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) openProjectFile(f); });
  $('#fileTpl').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) importTemplateFile(f); });
  window.addEventListener('beforeunload', e => { if (saveBusy || $('#savestate').textContent === 'Ikke gemt') { e.preventDefault(); e.returnValue = ''; } });
  window.addEventListener('error', e => { console.error(e.error || e.message); });
  window.addEventListener('unhandledrejection', e => { console.error(e.reason); toast('Der opstod en uventet fejl: ' + ((e.reason && e.reason.message) || e.reason), 'err', 6000); });

  // Gendan igangværende arbejde
  let restored = false;
  try {
    busy(true, 'Gendanner igangværende arbejde …');
    const r = await STORE.restore();
    if (r) {
      A.P = sanitizeProject(r.project, id => okId(id) && STORE.images.has(id));
      restored = true;
      if (r.errors.length) toast(`${r.errors.length} billede(r) kunne ikke gendannes.`, 'warn', 6000);
    }
    await loadTemplates();
  } catch (e) {
    storageOK = false;
    setSaveState('Lokal lagring utilgængelig', 'err');
    toast('Browserens lokale lager er ikke tilgængeligt. Arbejdet gemmes ikke automatisk – gem projektet som fil.', 'warn', 8000);
  } finally { busy(false); }
  resetHistory();
  if (restored) { setSaveState('Gendannet fra browseren'); toast('Dit igangværende arbejde er gendannet.'); }
  else if (storageOK) setSaveState('Gemt i browseren');
  if (!R.SUPPORTS_FILTER) console.info('Collage: canvas-filtre understøttes ikke – justeringer beregnes pixel for pixel.');
  refresh();
  fitView();
  window.__collage = { A, R, G, STORE, LAYOUTS, applyLayout, importFiles, runExport, analyse, expScale, sanitizeProject, setFormat, commit, changed, undo, redo };
}
document.addEventListener('DOMContentLoaded', boot);
