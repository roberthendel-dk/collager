// Samler Collage til én selvstændig HTML-fil: node tools/build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const rd = p => readFileSync(join(root, p), 'utf8');
const VERSION = '1.0';
const safe = s => s.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');

const js = ['geom.js', 'layouts.js', 'render.js', 'store.js', 'app.js', 'ui.js', 'io.js'].map(f => `/* ---- ${f} ---- */\n` + rd('src/' + f)).join('\n');
const pdflib = `/*! pdf-lib 1.17.1 | MIT License | (c) 2019 Andrew Dillon | https://github.com/Hopding/pdf-lib */\n` + rd('vendor/pdf-lib.min.js');
let html = rd('src/index.html');
html = html.replace('/*CSS*/', () => rd('src/style.css'))
  .replace('/*PDFLIB*/', () => safe(pdflib))
  .replace('/*JS*/', () => `/*! Collage ${VERSION} – Udviklet af RH */\n` + safe(js));
const b64 = f => 'data:image/png;base64,' + readFileSync(join(root, f)).toString('base64');
for (const n of [32, 64, 180]) html = html.replace(`/*ICON${n}*/`, () => b64(`assets/ikon-${n}.png`));
const out = `collage-v${VERSION}.html`;
writeFileSync(join(root, out), html);
writeFileSync(join(root, 'index.html'), html);
console.log(`${out}: ${(html.length / 1024).toFixed(0)} KB`);
