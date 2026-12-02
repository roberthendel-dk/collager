/* Collage – billeder, lokal lagring, projektfiler og metadata */
'use strict';
const STORE = (() => {
  const images = new Map(); // id -> {id,name,type,size,w,h,blob,prev,pw,ph,thumb,credit,added}
  const PREVIEW_MAX = (matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 900) ? 1400 : 2400;
  const uid = () => 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  const OK_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'image/bmp', 'image/heic', 'image/heif', 'image/tiff'];
  const extType = name => {
    const e = (name.split('.').pop() || '').toLowerCase();
    return { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif', heic: 'image/heic', heif: 'image/heif', tif: 'image/tiff', tiff: 'image/tiff', bmp: 'image/bmp' }[e] || '';
  };
  const typeLabel = t => ({ 'image/jpeg': 'JPEG', 'image/png': 'PNG', 'image/webp': 'WebP', 'image/gif': 'GIF', 'image/avif': 'AVIF', 'image/heic': 'HEIC', 'image/heif': 'HEIF', 'image/tiff': 'TIFF', 'image/bmp': 'BMP' }[t] || t || '?');

  // ---------- EXIF (kun læsning af kreditering) ----------
  function readExif(buf) {
    const dv = new DataView(buf), out = {};
    if (dv.byteLength < 4 || dv.getUint16(0) !== 0xFFD8) return out;
    let o = 2;
    while (o + 4 < dv.byteLength) {
      const mk = dv.getUint16(o); const len = dv.getUint16(o + 2);
      if (mk === 0xFFE1 && dv.getUint32(o + 4) === 0x45786966) {
        const t = o + 10, le = dv.getUint16(t) === 0x4949;
        const u16 = p => dv.getUint16(p, le), u32 = p => dv.getUint32(p, le);
        const ifd = t + u32(t + 4), cnt = u16(ifd);
        for (let i = 0; i < cnt; i++) {
          const e = ifd + 2 + i * 12; if (e + 12 > dv.byteLength) break;
          const tag = u16(e), type = u16(e + 2), num = u32(e + 4);
          if (type === 2 && (tag === 0x013B || tag === 0x8298)) {
            const p = num > 4 ? t + u32(e + 8) : e + 8;
            let s = ''; for (let j = 0; j < num - 1 && p + j < dv.byteLength; j++) { const c = dv.getUint8(p + j); if (c) s += String.fromCharCode(c); }
            try { s = decodeURIComponent(escape(s)); } catch (er) { /* latin1 */ }
            if (tag === 0x013B) out.artist = s.trim(); else out.copyright = s.trim();
          }
          if (tag === 0x0112) out.orientation = u16(e + 8);
        }
        break;
      }
      if ((mk & 0xFF00) !== 0xFF00 || mk === 0xFFDA) break;
      o += 2 + len;
    }
    return out;
  }

  async function decode(blob) {
    // createImageBitmap følger EXIF-orienteringen (standard 'from-image'); fallback til <img>
    if (window.createImageBitmap) {
      try { return await createImageBitmap(blob, { imageOrientation: 'from-image' }); } catch (e) { /* prøv <img> */ }
    }
    const url = URL.createObjectURL(blob);
    try {
      const img = new Image(); img.decoding = 'async'; img.src = url;
      await img.decode();
      return img;
    } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
  }
  const dims = b => ({ w: b.naturalWidth || b.width, h: b.naturalHeight || b.height });
  function scaled(src, max) {
    const { w, h } = dims(src), s = Math.min(1, max / Math.max(w, h));
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
    const ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(src, 0, 0, c.width, c.height);
    return c;
  }

  // Tilføj et billede. Originalen (blob) gemmes uændret.
  async function addBlob(blob, name, opt = {}) {
    const type = blob.type || extType(name);
    if (!type.startsWith('image/') && !OK_TYPES.includes(type)) throw new Error(`"${name}" er ikke en billedfil.`);
    let bmp;
    try { bmp = await decode(blob); }
    catch (e) {
      const t = typeLabel(type);
      throw new Error(['image/heic', 'image/heif', 'image/tiff'].includes(type)
        ? `"${name}" (${t}) kan ikke åbnes i denne browser. Safari kan normalt åbne ${t}; ellers gem billedet som JPEG eller PNG.`
        : `"${name}" kunne ikke læses. Filen kan være beskadiget, eller formatet understøttes ikke.`);
    }
    const { w, h } = dims(bmp);
    if (!w || !h) throw new Error(`"${name}" har ingen gyldige pixelmål.`);
    let credit = opt.credit || '';
    if (!credit && type === 'image/jpeg') {
      try { const ex = readExif(await blob.slice(0, 256 * 1024).arrayBuffer()); credit = ex.artist || ex.copyright || ''; } catch (e) { /* ignorer */ }
    }
    const prev = scaled(bmp, PREVIEW_MAX);
    const th = scaled(prev, 240);
    const thumb = th.toDataURL('image/jpeg', 0.8);
    if (bmp.close) bmp.close();
    const id = opt.id || uid();
    const rec = { id, name, type, size: blob.size, w, h, blob, prev, pw: prev.width, ph: prev.height, thumb, credit, added: opt.added || Date.now() };
    images.set(id, rec);
    return rec;
  }
  function remove(id) { images.delete(id); }
  const info = id => { const r = images.get(id); return r ? { w: r.w, h: r.h } : null; };
  const previewSrc = id => { const r = images.get(id); return r ? { bmp: r.prev, w: r.w, h: r.h } : null; };

  // Fulde originaler til eksport – afkodes efter behov og frigives bagefter
  function fullLoader() {
    const cache = new Map();
    return {
      async load(ids) {
        for (const id of ids) {
          if (cache.has(id)) continue;
          const r = images.get(id); if (!r) continue;
          const bmp = await decode(r.blob);
          cache.set(id, { bmp, w: r.w, h: r.h });
        }
      },
      get: id => cache.get(id) || previewSrc(id),
      release() { for (const v of cache.values()) if (v.bmp.close) v.bmp.close(); cache.clear(); },
    };
  }

  // ---------- IndexedDB ----------
  let dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      if (!window.indexedDB) return rej(new Error('IndexedDB er ikke tilgængelig'));
      const rq = indexedDB.open('collage', 1);
      rq.onupgradeneeded = () => {
        const d = rq.result;
        d.createObjectStore('blobs', { keyPath: 'id' });
        d.createObjectStore('kv');
        d.createObjectStore('templates', { keyPath: 'id' });
      };
      rq.onsuccess = () => res(rq.result);
      rq.onerror = () => rej(rq.error || new Error('IndexedDB kunne ikke åbnes'));
      rq.onblocked = () => rej(new Error('IndexedDB er blokeret'));
    });
    return dbp;
  }
  async function tx(store, mode, fn) {
    const d = await db();
    return new Promise((res, rej) => {
      const t = d.transaction(store, mode), s = t.objectStore(store);
      let out; const r = fn(s);
      if (r && 'onsuccess' in r) r.onsuccess = () => { out = r.result; };
      t.oncomplete = () => res(out);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error || new Error('Lagring afbrudt'));
    });
  }
  const idb = {
    get: (store, key) => tx(store, 'readonly', s => s.get(key)),
    put: (store, val, key) => tx(store, 'readwrite', s => key !== undefined ? s.put(val, key) : s.put(val)),
    del: (store, key) => tx(store, 'readwrite', s => s.delete(key)),
    keys: (store) => tx(store, 'readonly', s => s.getAllKeys()),
    all: (store) => tx(store, 'readonly', s => s.getAll()),
  };
  const savedBlobs = new Set();
  async function autosave(P) {
    const ids = [...images.keys()];
    for (const id of ids) {
      if (savedBlobs.has(id)) continue;
      const r = images.get(id);
      await idb.put('blobs', { id, name: r.name, type: r.type, blob: r.blob, credit: r.credit, added: r.added });
      savedBlobs.add(id);
    }
    await idb.put('kv', { project: P, order: ids, at: Date.now() }, 'current');
    const keys = await idb.keys('blobs');
    for (const k of keys) if (!images.has(k)) { await idb.del('blobs', k); savedBlobs.delete(k); }
  }
  async function restore() {
    const cur = await idb.get('kv', 'current');
    if (!cur || !cur.project) return null;
    const recs = await idb.all('blobs');
    const byId = Object.fromEntries(recs.map(r => [r.id, r]));
    const order = cur.order || recs.map(r => r.id);
    const errors = [];
    for (const id of order) {
      const r = byId[id]; if (!r) continue;
      try { await addBlob(r.blob, r.name, { id, credit: r.credit, added: r.added }); savedBlobs.add(id); } catch (e) { errors.push(e.message); }
    }
    return { project: cur.project, errors };
  }
  async function clearCurrent() { try { await idb.del('kv', 'current'); } catch (e) { /* */ } }

  // ---------- Projektcontainer ----------
  // "COLLAGE1" + uint32 (big endian) headerlængde + JSON + billedblobs efter hinanden
  const MAGIC = 'COLLAGE1';
  async function pack(kind, project, imgIds, extra = {}) {
    const list = [], parts = [];
    let off = 0;
    for (const id of imgIds) {
      const r = images.get(id); if (!r) continue;
      list.push({ id, name: r.name, type: r.type, credit: r.credit, offset: off, length: r.blob.size });
      parts.push(r.blob); off += r.blob.size;
    }
    const header = JSON.stringify({ app: 'Collage', kind, format: 1, version: APP_VERSION, saved: new Date().toISOString(), project, images: list, ...extra });
    const hb = new TextEncoder().encode(header);
    const pre = new Uint8Array(12);
    pre.set(new TextEncoder().encode(MAGIC), 0);
    new DataView(pre.buffer).setUint32(8, hb.length);
    return new Blob([pre, hb, ...parts], { type: 'application/octet-stream' });
  }
  async function unpack(file) {
    if (file.size < 12) throw new Error('Filen er for lille til at være en Collage-fil.');
    const pre = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const magic = new TextDecoder().decode(pre.slice(0, 8));
    let header, base;
    if (magic === MAGIC) {
      const hl = new DataView(pre.buffer).getUint32(8);
      if (hl <= 0 || hl > file.size - 12 || hl > 50 * 1024 * 1024) throw new Error('Projektfilen er beskadiget (ugyldig header).');
      try { header = JSON.parse(await file.slice(12, 12 + hl).text()); } catch (e) { throw new Error('Projektfilen er beskadiget (header kan ikke læses).'); }
      base = 12 + hl;
    } else if (pre[0] === 0x7B) {
      try { header = JSON.parse(await file.text()); } catch (e) { throw new Error('Filen er ikke gyldig JSON.'); }
      base = 0;
      if (!header.project && header.layout) header = { app: 'Collage', kind: 'project', project: header, images: [] };
    } else throw new Error('Filen er ikke et Collage-projekt.');
    if (!header || typeof header !== 'object' || header.app !== 'Collage' || !header.project) throw new Error('Filen er ikke et Collage-projekt.');
    const imgs = [];
    for (const im of Array.isArray(header.images) ? header.images : []) {
      if (typeof im.id !== 'string' || !/^[\w-]{1,64}$/.test(im.id)) continue;
      const o = +im.offset, l = +im.length;
      if (!(o >= 0 && l > 0 && base + o + l <= file.size)) { imgs.push({ ...im, missing: true }); continue; }
      imgs.push({ id: im.id, name: String(im.name || 'billede').slice(0, 200), type: String(im.type || ''), credit: String(im.credit || '').slice(0, 300), blob: file.slice(base + o, base + o + l, String(im.type || '')) });
    }
    return { header, imgs };
  }

  // ---------- Metadata: PPI ----------
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  async function setPPI(blob, ppi) {
    const u = new Uint8Array(await blob.arrayBuffer());
    if (blob.type === 'image/png' && u[1] === 0x50) {
      const ppm = Math.round(ppi / 0.0254);
      const chunk = new Uint8Array(21), dv = new DataView(chunk.buffer);
      dv.setUint32(0, 9); chunk.set([0x70, 0x48, 0x59, 0x73], 4); dv.setUint32(8, ppm); dv.setUint32(12, ppm); chunk[16] = 1;
      dv.setUint32(17, crc32(chunk.subarray(4, 17)));
      // fjern eksisterende pHYs og indsæt efter IHDR
      const parts = [u.subarray(0, 33), chunk]; let o = 33;
      while (o < u.length) {
        const len = new DataView(u.buffer, o, 4).getUint32(0), type = String.fromCharCode(...u.subarray(o + 4, o + 8));
        if (type !== 'pHYs') parts.push(u.subarray(o, o + 12 + len));
        o += 12 + len;
      }
      return new Blob(parts, { type: 'image/png' });
    }
    if (blob.type === 'image/jpeg' && u[0] === 0xFF && u[1] === 0xD8) {
      if (u[2] === 0xFF && u[3] === 0xE0 && String.fromCharCode(...u.subarray(6, 10)) === 'JFIF') {
        u[13] = 1; u[14] = ppi >> 8; u[15] = ppi & 255; u[16] = ppi >> 8; u[17] = ppi & 255;
        return new Blob([u], { type: 'image/jpeg' });
      }
      const app0 = new Uint8Array([0xFF, 0xE0, 0, 16, 0x4A, 0x46, 0x49, 0x46, 0, 1, 1, 1, ppi >> 8, ppi & 255, ppi >> 8, ppi & 255, 0, 0]);
      return new Blob([u.subarray(0, 2), app0, u.subarray(2)], { type: 'image/jpeg' });
    }
    return blob;
  }

  // ---------- Små lagre i localStorage ----------
  const ls = {
    get(k, d) { try { const v = localStorage.getItem('collage.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('collage.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  };

  return { images, addBlob, remove, info, previewSrc, fullLoader, idb, autosave, restore, clearCurrent, pack, unpack, setPPI, ls, typeLabel, extType, uid, decode, readExif, savedBlobs };
})();
