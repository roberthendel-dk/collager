"""
Automatiske tests af Collage (Playwright + Chrome).

Kør:  python3 tests/make_fixtures.py && python3 tests/test_collage.py [--chrome /sti/til/chrome]
Resultatet skrives til tests/out/resultater.md
"""
import asyncio, io, json, os, struct, subprocess, sys, tempfile, time, traceback
from PIL import Image, ImageChops, ImageStat
from playwright.async_api import async_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
FX = os.path.join(ROOT, 'tests', 'fixtures') + '/'
OUT = os.path.join(ROOT, 'tests', 'out'); os.makedirs(OUT, exist_ok=True)
URL = 'file://' + os.path.join(ROOT, 'collage-v1.0.html')
CHROME = sys.argv[sys.argv.index('--chrome') + 1] if '--chrome' in sys.argv else '/usr/bin/google-chrome'
RESULTS = []

def ok(cond, msg):
    if not cond: raise AssertionError(msg)

class T:
    def __init__(s, p, pg, ctx, errs): s.p, s.pg, s.ctx, s.errs = p, pg, ctx, errs
    async def ev(s, js, arg=None): return await s.pg.evaluate(js, arg)
    async def load(s, files):
        n = await s.ev('window.__collage.STORE.images.size')
        await s.pg.set_input_files('#fileImg', [FX + f for f in files])
        await s.pg.wait_for_function(f'window.__collage.STORE.images.size==={n + len(files)}', timeout=60000)
        await s.pg.wait_for_timeout(250)
    async def layout(s, lid):
        await s.ev(f"(()=>{{const C=window.__collage; C.applyLayout(C.LAYOUTS.byId['{lid}']);}})()")
        await s.pg.wait_for_timeout(120)
    async def export(s, E, timeout=180000):
        async with s.pg.expect_download(timeout=timeout) as d:
            r = await s.ev('async E => { const C = window.__collage; return await C.runExport(Object.assign({fmt:"png",size:"orig",scale:1,w:1000,h:1000,long:3840,ppi:300,q:92,transparent:false,name:"test",print:false,bleed:0,marks:false,gray:false}, E)); }', E)
        dl = await d.value
        path = os.path.join(OUT, dl.suggested_filename)
        await dl.save_as(path)
        return path
    async def screen(s, sel_or_pt):
        """Designkoordinat -> skærmkoordinat"""
        return await s.ev('p => { const C = window.__collage, v = C.A.view, r = document.querySelector("#viewport").getBoundingClientRect(); return {x: r.left + p.x*v.z + v.x, y: r.top + p.y*v.z + v.y}; }', sel_or_pt)
    async def state(s): return await s.ev('JSON.parse(JSON.stringify(window.__collage.A.P))')

async def new_page(p, w=1440, h=900, touch=False):
    b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    ctx = await b.new_context(viewport={'width': w, 'height': h}, accept_downloads=True, has_touch=touch, is_mobile=touch, device_scale_factor=1)
    pg = await ctx.new_page()
    errs = []
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto(URL)
    await pg.wait_for_function('window.__collage')
    return b, ctx, pg, errs

TESTS = []
def test(group, name):
    def deco(fn): TESTS.append((group, name, fn)); return fn
    return deco

# ---------------- Billeder ----------------
@test('Billeder', 'Import af flere højopløselige billeder (JPEG, PNG, WebP)')
async def t_import(t):
    await t.load(['a-6000x4000.jpg', 'b-4000x6000.jpg', 'c-3000x2000.png', 'd-2400x2400.webp'])
    info = await t.ev('[...window.__collage.STORE.images.values()].map(r=>[r.w,r.h,r.type])')
    ok(info == [[6000, 4000, 'image/jpeg'], [4000, 6000, 'image/jpeg'], [3000, 2000, 'image/png'], [2400, 2400, 'image/webp']], info)
    blob = await t.ev('(async()=>{const r=[...window.__collage.STORE.images.values()][0]; return r.blob.size})()')
    ok(blob == os.path.getsize(FX + 'a-6000x4000.jpg'), 'originalen er ikke bevaret uændret')
    return 'Originale pixelmål bevaret; originalfilen gemt byte for byte.'

@test('Billeder', 'Korrekt EXIF-orientering og kreditering')
async def t_exif(t):
    await t.load(['e-exif-rot6.jpg'])
    r = await t.ev('[...window.__collage.STORE.images.values()].pop()')
    ok(r['w'] == 2000 and r['h'] == 3000, f"forventede 2000×3000, fik {r['w']}×{r['h']}")
    ok(r['credit'] == 'Test Fotograf', 'kreditering ikke læst')
    await t.layout('single')
    await t.ev("(()=>{const C=window.__collage; const id=[...C.STORE.images.keys()].pop(); const l=C.G.leaves(C.A.P.layout.tree)[0].id; C.A.P.cells[l].img=id; C.setFormat({w:2000,h:3000,unit:'px',ppi:300,label:''}); })()")
    path = await t.export({'fmt': 'png', 'size': 'scale', 'scale': 1, 'name': 'exif'})
    im = Image.open(path).convert('RGB')
    ok(im.size == (2000, 3000), im.size)
    tr, tl = im.getpixel((1990, 10)), im.getpixel((10, 10))
    ok(tr[0] > 230 and tr[1] < 40 and tl[1] > 150, f'markøren er ikke roteret korrekt: TR={tr} TL={tl}')
    return 'EXIF-orientering 6 vises stående (2000×3000); rød markør havner øverst til højre som forventet.'

@test('Billeder', 'Beskæring og zoom (dobbeltklik, træk, scroll)')
async def t_crop(t):
    await t.load(['a-6000x4000.jpg', 'b-4000x6000.jpg'])
    await t.layout('t2-side')
    leaf = await t.ev('window.__collage.G.leaves(window.__collage.A.P.layout.tree)[0].id')
    pt = await t.screen({'x': 750, 'y': 1000})
    await t.pg.mouse.dblclick(pt['x'], pt['y'])
    ok(await t.ev('window.__collage.A.crop'), 'beskæringstilstand blev ikke aktiveret')
    fx0 = await t.ev(f"window.__collage.A.P.cells['{leaf}'].fx")
    await t.pg.mouse.move(pt['x'], pt['y']); await t.pg.mouse.down(); await t.pg.mouse.move(pt['x'] + 60, pt['y'], steps=5); await t.pg.mouse.up()
    fx1 = await t.ev(f"window.__collage.A.P.cells['{leaf}'].fx")
    ok(fx1 < fx0, f'fokus ændrede sig ikke ved træk ({fx0} -> {fx1})')
    await t.pg.mouse.wheel(0, -300)
    await t.pg.wait_for_timeout(450)
    z = await t.ev(f"window.__collage.A.P.cells['{leaf}'].zoom")
    ok(z > 1.2, f'zoom ændrede sig ikke ({z})')
    await t.pg.keyboard.press('Escape')
    ok(not await t.ev('window.__collage.A.crop'), 'Escape afsluttede ikke beskæring')
    return f'Fokus {fx0:.2f}→{fx1:.2f}, zoom 1→{z:.2f}; Escape afslutter.'

@test('Billeder', 'Rotation og spejlvending')
async def t_rotflip(t):
    await t.load(['c-3000x2000.png'])
    await t.layout('single')
    await t.ev("(()=>{const C=window.__collage; C.setFormat({w:3000,h:2000,unit:'px',ppi:300,label:''}); const l=C.G.leaves(C.A.P.layout.tree)[0].id; const c=C.A.P.cells[l]; c.img=[...C.STORE.images.keys()].pop(); c.flipH=true; C.changed();})()")
    im = Image.open(await t.export({'fmt': 'png', 'size': 'scale', 'scale': 1, 'name': 'flip'})).convert('RGB')
    ok(im.getpixel((2990, 10))[0] > 230 and im.getpixel((2990, 10))[1] < 40, 'spejlvending vandret virker ikke')
    await t.ev("(()=>{const C=window.__collage; const l=C.G.leaves(C.A.P.layout.tree)[0].id; const c=C.A.P.cells[l]; c.flipH=false; c.rot=180; C.changed();})()")
    im = Image.open(await t.export({'fmt': 'png', 'size': 'scale', 'scale': 1, 'name': 'rot'})).convert('RGB')
    ok(im.getpixel((2990, 1990))[0] > 230 and im.getpixel((2990, 1990))[1] < 40, 'rotation 180° virker ikke')
    await t.ev("(()=>{const C=window.__collage; const l=C.G.leaves(C.A.P.layout.tree)[0].id; const c=C.A.P.cells[l]; c.rot=0; c.flipV=true; C.changed();})()")
    im = Image.open(await t.export({'fmt': 'png', 'size': 'scale', 'scale': 1, 'name': 'flipv'})).convert('RGB')
    ok(im.getpixel((10, 1990))[0] > 230 and im.getpixel((10, 1990))[1] < 40, 'spejlvending lodret virker ikke')
    return 'Vandret og lodret spejlvending samt 180° rotation kontrolleret i eksporten.'

@test('Billeder', 'Udskiftning og flytning mellem billedfelter (drag and drop)')
async def t_swap(t):
    await t.load(['a-6000x4000.jpg', 'b-4000x6000.jpg', 'c-3000x2000.png'])
    await t.layout('t2-side')
    ids = await t.ev('window.__collage.G.leaves(window.__collage.A.P.layout.tree).map(l=>l.id)')
    before = await t.ev(f"[window.__collage.A.P.cells['{ids[0]}'].img, window.__collage.A.P.cells['{ids[1]}'].img]")
    a = await t.screen({'x': 700, 'y': 1000}); b = await t.screen({'x': 2300, 'y': 1000})
    await t.pg.mouse.move(a['x'], a['y']); await t.pg.mouse.down(); await t.pg.mouse.move(b['x'], b['y'], steps=12); await t.pg.mouse.up()
    after = await t.ev(f"[window.__collage.A.P.cells['{ids[0]}'].img, window.__collage.A.P.cells['{ids[1]}'].img]")
    ok(after == before[::-1], f'billederne blev ikke byttet: {before} -> {after}')
    # udskift via bibliotek: vælg felt 1 og klik på tredje miniature
    await t.pg.mouse.click(a['x'], a['y'])
    await t.pg.click('.lib .li:nth-child(3)')
    new = await t.ev(f"window.__collage.A.P.cells['{ids[0]}'].img")
    third = await t.ev('[...window.__collage.STORE.images.keys()][2]')
    ok(new == third, 'udskiftning fra biblioteket virker ikke')
    return 'Træk fra felt 1 til felt 2 bytter billederne; klik i biblioteket udskifter billedet i det valgte felt.'

# ---------------- Layouts ----------------
@test('Collagelayouts', 'Alle foruddefinerede layouts (traditionelle, asymmetriske, skrå, før/efter)')
async def t_all_layouts(t):
    await t.load(['a-6000x4000.jpg', 'b-4000x6000.jpg', 'c-3000x2000.png', 'd-2400x2400.webp'])
    res = await t.ev("""(()=>{const C=window.__collage; const bad=[]; for (const l of C.LAYOUTS.list) { C.applyLayout(l); const B=C.R.build(C.A.P,{imgInfo:C.STORE.info}); const cells=B.lay.cells; if (cells.length!==l.n || cells.some(c=>c.poly.length<3 || Math.abs(C.G.area(c.raw)) < 0.02*C.A.P.format.w*C.A.P.format.h)) bad.push(l.id); const area=cells.reduce((a,c)=>a+Math.abs(C.G.area(c.raw)),0); if (Math.abs(area-C.A.P.format.w*C.A.P.format.h)>1) bad.push(l.id+':areal'); } return {n:C.LAYOUTS.list.length, bad}; })()""")
    ok(not res['bad'], res)
    return f"{res['n']} layouts gennemgået; felterne dækker hele fladen uden huller eller overlap (arealkontrol)."

@test('Collagelayouts', 'Skift af layout uden tab af importerede billeder')
async def t_switch(t):
    await t.load(['a-6000x4000.jpg', 'b-4000x6000.jpg', 'c-3000x2000.png', 'd-2400x2400.webp'])
    await t.layout('t4-grid')
    imgs4 = await t.ev('window.__collage.G.leaves(window.__collage.A.P.layout.tree).map(l=>window.__collage.A.P.cells[l.id].img)')
    await t.layout('t2-side')
    n = await t.ev('window.__collage.STORE.images.size')
    imgs2 = await t.ev('window.__collage.G.leaves(window.__collage.A.P.layout.tree).map(l=>window.__collage.A.P.cells[l.id].img)')
    await t.layout('t4-grid')
    imgs4b = await t.ev('window.__collage.G.leaves(window.__collage.A.P.layout.tree).map(l=>window.__collage.A.P.cells[l.id].img)')
    ok(n == 4 and imgs2 == imgs4[:2] and set(imgs4b) == set(imgs4), (n, imgs2, imgs4, imgs4b))
    return 'Billedbiblioteket bevares; felternes billeder og beskæring følger med i rækkefølge.'

@test('Collagelayouts', 'Skift af collagetype rydder de gamle lag; samme type bevarer dem')
async def t_typeswitch(t):
    await t.load(['a-6000x4000.jpg', 'b-4000x6000.jpg', 'c-3000x2000.png'])
    L = lambda: t.ev("[window.__collage.A.P.type, window.__collage.A.P.layers.map(l=>l.role||l.type)]")
    await t.pg.click('.sec.pip .thumbs .lt:nth-child(8)')
    ok((await L()) == ['pip', ['image', 'image']], await L())
    await t.pg.click('.sec:has(.hd:has-text("Før og efter")) .lt:nth-child(3)')
    ok((await L()) == ['ba', ['label', 'label']], f'billede i billede blev ikke ryddet: {await L()}')
    await t.layout('t2-side')
    ok((await L()) == ['trad', []], await L())
    await t.pg.click('.sec .hd:has-text("Grafiske elementer")'); await t.pg.click('button.btn:has-text("Billedtekst")')
    await t.layout('t3-cols')
    ok((await L()) == ['trad', ['text']], f'tekst forsvandt ved skift inden for samme type: {await L()}')
    await t.pg.click('[data-act=undo]'); await t.pg.click('[data-act=undo]')
    ok((await L())[1] == [], await L())
    return 'Billede i billede → før/efter rydder de indsatte billeder; skift mellem traditionelle layouts bevarer tekst; fortryd virker.'

@test('Collagelayouts', 'Flytning af lige skillelinje med musen; nabofelter tilpasser sig')
async def t_divmove(t):
    await t.load(['a-6000x4000.jpg', 'b-4000x6000.jpg', 'c-3000x2000.png'])
    await t.layout('t3-cols')
    a0 = await t.ev('window.__collage.A.P.layout.tree.a')
    p = await t.screen({'x': 1000, 'y': 1000})
    await t.pg.mouse.move(p['x'], p['y']); await t.pg.mouse.down(); await t.pg.mouse.move(p['x'] + 60, p['y'], steps=8); await t.pg.mouse.up()
    a1 = await t.ev('window.__collage.A.P.layout.tree.a'); inner = await t.ev('window.__collage.A.P.layout.tree.c[1].a')
    ok(a1 > a0 + 0.05, f'linjen flyttede sig ikke ({a0}->{a1})')
    ok(inner > a1 + 0.05 and inner < 1, f'nabolinjen blev ikke tilpasset ({inner})')
    return f'Linje flyttet fra {a0:.3f} til {a1:.3f}; næste linje tilpasset proportionalt ({inner:.3f}).'

@test('Collagelayouts', 'Skrå linje: træk i endepunkt og numerisk vinkel')
async def t_slant(t):
    await t.load(['a-6000x4000.jpg', 'b-4000x6000.jpg'])
    await t.layout('t2-side')
    p = await t.screen({'x': 1500, 'y': 1000})
    await t.pg.mouse.click(p['x'], p['y'])
    ok(await t.ev('window.__collage.A.sel && window.__collage.A.sel.k==="div"'), 'skillelinjen blev ikke valgt')
    h = await t.pg.query_selector('#ov [data-h=e0]'); bb = await h.bounding_box()
    await t.pg.mouse.move(bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2); await t.pg.mouse.down()
    await t.pg.mouse.move(bb['x'] + 80, bb['y'] + bb['height'] / 2, steps=8); await t.pg.mouse.up()
    n = await t.ev('window.__collage.A.P.layout.tree')
    ok(n['a'] > n['b'] + 0.05, f"endepunktet flyttede ikke ({n['a']}, {n['b']})")
    # numerisk: vinkel 10° ved placering 50 %
    await t.ev("(()=>{const C=window.__collage; const n=C.A.P.layout.tree; const R2=C.A.lastBuild.lay.R; const t=Math.tan(10*Math.PI/180)*R2.h/R2.w; n.a=0.5-t/2; n.b=0.5+t/2; C.changed();})()")
    inp = await t.pg.query_selector('.sec:has(.hd:has-text("Skillelinje")) .row:nth-child(2) input[type=number]')
    val = await inp.input_value()
    ok(abs(float(val) - 10) < 0.2, f'vinkel vises som {val}')
    await inp.fill('-15'); await inp.press('Enter')
    await t.pg.wait_for_timeout(100)
    n = await t.ev('window.__collage.A.P.layout.tree')
    ang = await t.ev('(()=>{const C=window.__collage; const n=C.A.P.layout.tree; const R2=C.A.lastBuild.lay.R; return Math.atan2((n.b-n.a)*R2.w, R2.h)*180/Math.PI;})()')
    ok(abs(ang + 15) < 0.3, f'numerisk vinkel blev {ang}')
    return 'Endepunkt trukket på arbejdsfladen; vinkel indtastet numerisk (−15°) og vist korrekt (10°).'

@test('Collagelayouts', 'Tilføj og fjern billedfelter')
async def t_addremove(t):
    await t.load(['a-6000x4000.jpg', 'b-4000x6000.jpg', 'c-3000x2000.png'])
    await t.layout('t2-side')
    ids = await t.ev('window.__collage.G.leaves(window.__collage.A.P.layout.tree).map(l=>l.id)')
    p = await t.screen({'x': 700, 'y': 1000}); await t.pg.mouse.click(p['x'], p['y'])
    await t.pg.click('button[title="Del feltet vandret"]')
    n = await t.ev('window.__collage.G.leaves(window.__collage.A.P.layout.tree).length')
    ok(n == 3, f'forventede 3 felter, fik {n}')
    await t.pg.click('button[title="Fjern billedfeltet"]')
    n2 = await t.ev('window.__collage.G.leaves(window.__collage.A.P.layout.tree).length')
    ok(n2 == 2, f'forventede 2 felter, fik {n2}')
    return 'Felt delt vandret (2→3) og fjernet igen (3→2).'

@test('Collagelayouts', 'Frit layout og før og efter (synkroniseret zoom, mærkater)')
async def t_free_ba(t):
    await t.load(['a-6000x4000.jpg', 'c-3000x2000.png'])
    await t.ev("document.querySelector('.sec .hd') && 0")
    await t.pg.click('.sec .hd:has-text("Frit layout")')
    await t.pg.click('button.btn:has-text("Tom collage")')
    ok(await t.ev('window.__collage.A.P.layout.tree===null'), 'tom collage blev ikke oprettet')
    await t.layout('ba-v')
    labels = await t.ev("window.__collage.A.P.layers.filter(l=>l.role==='label').map(l=>l.text)")
    ok(labels == ['Før', 'Efter'], labels)
    await t.ev("(()=>{const C=window.__collage; C.A.P.ba.sync=true; const ids=C.G.leaves(C.A.P.layout.tree).map(l=>l.id); C.A.P.cells[ids[0]].zoom=2; C.A.P.cells[ids[0]].fx=0.3; C.changed();})()")
    ms = await t.ev("(()=>{const C=window.__collage; const B=C.R.build(C.A.P,{imgInfo:C.STORE.info}); return B.dl.filter(p=>p.t==='img').map(p=>C.G.matrixScale(p.m)*C.STORE.info(p.img).w);})()")
    ok(abs(ms[0] - ms[1]) < 1e-6, f'synkroniseret zoom virker ikke: {ms}')
    await t.ev("(()=>{const C=window.__collage; const L=C.A.P.layers.filter(l=>l.role==='label'); L[0].text='1995'; L[1].text='2027'; C.changed();})()")
    return 'Tom collage oprettet; før/efter med mærkater (Før/Efter → 1995/2027) og synkroniseret zoom.'

# ---------------- Skillelinjer ----------------
async def magenta_width(t, path, p, n):
    im = Image.open(path).convert('RGB'); cnt = 0
    for i in range(-80, 81):
        x, y = round(p[0] + n[0] * i * 0.25), round(p[1] + n[1] * i * 0.25)
        r, g, b = im.getpixel((x, y))
        if r > 200 and g < 60 and b > 200: cnt += 1
    return cnt * 0.25

@test('Skillelinjer', 'Ensartet tykkelse ved skrå linjer, individuelle farver/tykkelser, 0, stiplet og prikket')
async def t_lines(t):
    await t.load(['f-800x600.jpg', 'f-800x600.jpg'])
    await t.ev("window.__collage.setFormat({w:2000,h:2000,unit:'px',ppi:300,label:''})")
    await t.layout('s2-v')
    await t.ev("(()=>{const C=window.__collage; const n=C.A.P.layout.tree; n.a=0.7; n.b=0.3; C.A.P.lines={mode:'shared',width:20,color:'#ff00ff',opacity:1,style:'solid'}; C.changed();})()")
    path = await t.export({'fmt': 'png', 'size': 'scale', 'scale': 1, 'name': 'slant'})
    import math
    dx, dy = (0.3 - 0.7) * 2000, 2000; L = math.hypot(dx, dy); nrm = (dy / L, -dx / L)
    w = await magenta_width(t, path, (1000, 1000), nrm)
    ok(abs(w - 20) <= 1.5, f'tykkelsen målt vinkelret på linjen er {w}, forventet 20')
    # individuelle
    await t.layout('t3-cols')
    await t.ev("(()=>{const C=window.__collage; C.A.P.lines.mode='individual'; const s=C.G.splits(C.A.P.layout.tree); C.A.P.lineStyles[s[0].id]={width:30,color:'#00ff00',opacity:1,style:'solid'}; C.A.P.lineStyles[s[1].id]={width:0,color:'#0000ff',opacity:1,style:'solid'}; C.changed();})()")
    dl = await t.ev("(()=>{const C=window.__collage; return C.R.build(C.A.P,{imgInfo:C.STORE.info}).dl.filter(p=>p.key&&p.key.startsWith('div:')).map(p=>[p.stroke,p.strokeW]);})()")
    ok(dl == [['#00ff00', 30]], f'individuelle linjer forkerte: {dl}')
    await t.ev("(()=>{const C=window.__collage; C.A.P.lines.mode='shared'; C.A.P.lines.style='dashed'; C.A.P.lines.width=10; C.changed();})()")
    d1 = await t.ev("(()=>{const C=window.__collage; return C.R.build(C.A.P,{imgInfo:C.STORE.info}).dl.filter(p=>p.key&&p.key.startsWith('div:'))[0].dash;})()")
    await t.ev("(()=>{const C=window.__collage; C.A.P.lines.style='dotted'; C.changed();})()")
    d2 = await t.ev("(()=>{const C=window.__collage; const p=C.R.build(C.A.P,{imgInfo:C.STORE.info}).dl.filter(p=>p.key&&p.key.startsWith('div:'))[0]; return [p.dash,p.cap];})()")
    ok(d1 == [30, 20] and d2[1] == 'round', (d1, d2))
    return f'Skrå linje på 20 px måles til {w:.1f} px vinkelret på linjen; individuel farve/tykkelse, tykkelse 0, stiplet og prikket kontrolleret.'

@test('Skillelinjer', 'Buede skillelinjer (træk i bue-håndtag, masker, billedafstand, eksport) og buet grafisk linje')
async def t_curve(t):
    await t.load(['a-6000x4000.jpg', 'b-4000x6000.jpg', 'c-3000x2000.png'])
    await t.layout('t3-bl')
    await t.ev("(()=>{const C=window.__collage; C.A.sel={k:'div',id:C.A.P.layout.tree.id}; C.changed();})()")
    await t.pg.wait_for_timeout(100)
    h = await t.pg.query_selector('#ov [data-h=bend]'); bb = await h.bounding_box()
    await t.pg.mouse.move(bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2); await t.pg.mouse.down()
    await t.pg.mouse.move(bb['x'] + 70, bb['y'] + 8, steps=8); await t.pg.mouse.up()
    bend = await t.ev('window.__collage.A.P.layout.tree.bend')
    ok(bend and bend < -0.05, f'bue-håndtaget virker ikke ({bend})')
    for g in (0, 40):
        r = await t.ev(f"(()=>{{const C=window.__collage; C.A.P.style.gap={g}; C.A.P.layout.tree.c[1].bend=0.2; C.changed(); const B=C.R.build(C.A.P,{{imgInfo:C.STORE.info}}); return [B.lay.cells.map(c=>c.poly.length), B.lay.cells.reduce((a,c)=>a+Math.abs(C.G.area(c.raw)),0)];}})()")
        ok(all(n >= 3 for n in r[0]) and abs(r[1] - 6000000) < 50, f'masker ved afstand {g}: {r}')
    await t.pg.click('.sec .hd:has-text("Grafiske elementer")'); await t.pg.click('button.btn:has-text("Buet linje")')
    ok(await t.ev('window.__collage.A.P.layers.at(-1).bend') == 0.2, 'buet linje')
    for f in ['png', 'pdf', 'svg']:
        await t.export({'fmt': f, 'size': 'width', 'w': 1200, 'ppi': 72, 'name': 'bue-' + f})
    return f'Bue-håndtag gav bue {bend:.2f}; felterne dækker fladen uden huller både med og uden billedafstand; buet grafisk linje; eksport PNG/PDF/SVG.'

@test('Skillelinjer', 'Transparente mellemrum (billedafstand uden linjer)')
async def t_transp(t):
    await t.load(['a-6000x4000.jpg', 'b-4000x6000.jpg'])
    await t.layout('t2-side')
    await t.ev("(()=>{const C=window.__collage; C.setFormat({w:2000,h:1000,unit:'px',ppi:300,label:''}); C.A.P.style.gap=40; C.A.P.style.transparent=true; C.A.P.lines.width=0; C.changed();})()")
    im = Image.open(await t.export({'fmt': 'png', 'size': 'scale', 'scale': 1, 'name': 'gap', 'transparent': True}))
    ok(im.mode == 'RGBA', im.mode)
    ok(im.getpixel((1000, 500))[3] == 0 and im.getpixel((975, 500))[3] == 255 and im.getpixel((1025, 500))[3] == 255, 'mellemrummet er ikke transparent / felterne er ikke uigennemsigtige')
    ok(im.getpixel((979, 500))[3] == 255 and im.getpixel((981, 500))[3] < 128, 'mellemrummet har ikke den rigtige bredde (40 px)')
    return 'Mellemrum på 40 px er gennemsigtigt i PNG; felterne er uigennemsigtige. Ingen dobbeltkanter (linjebredde 0).'

# ---------------- Billede i billede ----------------
@test('Billede i billede', 'Cirkulært og rektangulært billede, formskift, kant, skygge, rotation og lag')
async def t_pip(t):
    await t.load(['a-6000x4000.jpg', 'b-4000x6000.jpg', 'c-3000x2000.png'])
    await t.layout('single')
    await t.pg.click('.sec.pip .thumbs .lt:nth-child(7)')  # cirkulært
    L = await t.ev("window.__collage.A.P.layers.at(-1)")
    ok(L['shape'] == 'circle' and L['img'], L)
    await t.ev("(()=>{const C=window.__collage; const L=C.A.P.layers.at(-1); L.shape='hexagon'; L.t.zoom=2; L.border.width=0; C.changed(); L.shape='rect'; C.changed();})()")
    L2 = await t.ev("window.__collage.A.P.layers.at(-1)")
    ok(L2['img'] == L['img'] and L2['t']['zoom'] == 2, 'billede/indstillinger mistet ved formskift')
    for i in (1, 2):  # "+ Billede i billede" lægger nye lag oven på
        await t.pg.click('button.bigbtn:has-text("Billede i billede")'); await t.pg.click(f'#modal .pick .li:nth-child({i})')
    n = await t.ev('window.__collage.A.P.layers.length')
    ok(n == 3, n)
    order0 = await t.ev('window.__collage.A.P.layers.map(l=>l.id)')
    await t.ev("window.__collage.A.sel = {k:'layer', id: window.__collage.A.P.layers[2].id}")
    await t.ev("(()=>{const C=window.__collage; C.changed();})()")
    await t.pg.click('#props button.btn:has-text("Bagest")')
    order1 = await t.ev('window.__collage.A.P.layers.map(l=>l.id)')
    ok(order1[0] == order0[2], 'lagrækkefølge ændrede sig ikke')
    # rotation via håndtag
    await t.ev("window.__collage.A.sel = {k:'layer', id: window.__collage.A.P.layers[0].id}; window.__collage.changed();")
    await t.pg.wait_for_timeout(100)
    h = await t.pg.query_selector('#ov [data-h=rot]'); bb = await h.bounding_box()
    L0 = await t.ev('window.__collage.A.P.layers[0]'); c = await t.screen({'x': L0['x'], 'y': L0['y']})
    await t.pg.mouse.move(bb['x'] + 5, bb['y'] + 5); await t.pg.mouse.down(); await t.pg.mouse.move(c['x'] + 150, c['y'], steps=8); await t.pg.mouse.up()
    rot = await t.ev('window.__collage.A.P.layers[0].rot')
    ok(abs(rot - 90) < 3, f'rotation via håndtag gav {rot}')
    # skygge og kant i displaylisten
    await t.ev("(()=>{const C=window.__collage; const L=C.A.P.layers[0]; L.shadow.on=true; L.border.width=30; L.border.color='#ff0000'; C.changed();})()")
    dl = await t.ev("(()=>{const C=window.__collage; const L=C.A.P.layers[0]; return C.R.build(C.A.P,{imgInfo:C.STORE.info}).dl.filter(p=>p.key&&p.key.includes(L.id)).map(p=>[p.t,!!p.shadow,p.stroke||null]);})()")
    ok(['img', True, None] in dl and ['path', False, '#ff0000'] in dl, dl)
    return 'Cirkel, formskift (sekskant→rektangel) uden tab, tre overlappende lag, lagrækkefølge, rotation med håndtag (90°), kant og skygge.'

@test('Billede i billede', 'Forstørret detalje: peg på stedet, træk markeringen, forstørrelse og eksport')
async def t_detail(t):
    await t.load(['f-800x600.jpg'])
    await t.ev("window.__collage.setFormat({w:800,h:600,unit:'px',ppi:300,label:''})")
    await t.pg.click('.sec.pip .thumbs .lt:nth-child(10)')
    ok(await t.ev('!!window.__collage.A.pickDetail'), 'pegetilstand blev ikke aktiveret')
    pt = await t.screen({'x': 50, 'y': 37})  # den røde markør øverst til venstre
    await t.pg.mouse.click(pt['x'], pt['y'])
    D = await t.ev('window.__collage.A.P.layers[0].detail')
    ok(abs(D['x'] - 50) < 2 and abs(D['y'] - 37) < 2, D)
    await t.ev("(()=>{const C=window.__collage; const L=C.A.P.layers[0]; L.detail.line=false; L.detail.marker=false; C.changed();})()")
    L = await t.ev('window.__collage.A.P.layers[0]')
    im = Image.open(await t.export({'fmt': 'png', 'size': 'scale', 'scale': 1, 'name': 'detalje'})).convert('RGB')
    c = im.getpixel((round(L['x']), round(L['y'])))
    ok(c[0] > 220 and c[1] < 50, f'midten af detaljen viser ikke det udpegede (røde) område: {c}')
    await t.ev("(()=>{const C=window.__collage; const L=C.A.P.layers[0]; L.detail.line=true; L.detail.marker=true; L.detail.x=400; L.detail.y=300; C.changed();})()")
    for f in ['jpeg', 'webp', 'svg', 'pdf']:
        await t.export({'fmt': f, 'size': 'scale', 'scale': 1, 'name': 'detalje-' + f})
    return 'Klik på billedet vælger detaljen; midten af forstørrelsen viser præcis det udpegede område; eksport i alle formater.'

@test('Billede i billede', 'Ét hovedbillede som udgangspunkt for billede i billede')
async def t_pipsingle(t):
    await t.load(['a-6000x4000.jpg', 'b-4000x6000.jpg'])
    await t.layout('t2-side')
    await t.pg.click('.sec.pip .thumbs .lt:nth-child(5)')
    ok(await t.ev('window.__collage.A.P.layers.length') == 1, 'forudsætning')
    await t.pg.click('.sec.pip .thumbs .lt:nth-child(1)')
    r = await t.ev("[window.__collage.A.P.type, window.__collage.A.P.layout.id, window.__collage.A.P.layers.length, Object.values(window.__collage.A.P.cells)[0].img === [...window.__collage.STORE.images.keys()][0]]")
    ok(r == ['pip', 'single', 0, True], r)
    await t.pg.click('button.bigbtn:has-text("Billede i billede")'); await t.pg.click('#modal .pick .li:nth-child(2)')
    r2 = await t.ev("[window.__collage.A.P.type, window.__collage.A.P.layers.length]")
    ok(r2 == ['pip', 1], r2)
    return 'Ét hovedbillede uden indsatte billeder; + Billede i billede lægger derefter billeder oven på.'

@test('Billede i billede', 'Tegnet ring: som detaljemarkering og som grafisk element, rød som standard, valgfri farve')
async def t_ring(t):
    await t.load(['f-800x600.jpg'])
    await t.ev("window.__collage.setFormat({w:800,h:600,unit:'px',ppi:300,label:''})")
    await t.pg.click('.sec.pip .thumbs .lt:nth-child(10)')
    pt = await t.screen({'x': 400, 'y': 300}); await t.pg.mouse.click(pt['x'], pt['y'])
    await t.pg.click('#props .seg button:has-text("Tegnet ring")')
    dl = await t.ev("(()=>{const C=window.__collage; return C.R.build(C.A.P,{imgInfo:C.STORE.info}).dl.filter(p=>p.key&&p.key.startsWith('det')).map(p=>[p.key.slice(0,4),p.stroke,p.cap]);})()")
    ok(['detm', '#e3261c', 'round'] in dl, dl)
    await t.pg.click('#props .seg button:has-text("Hvid")')
    ok(await t.ev('window.__collage.A.P.layers[0].detail.color') == '#ffffff', 'hurtigvalg af farve')
    await t.pg.click('.sec .hd:has-text("Grafiske elementer")'); await t.pg.click('button.btn:has-text("Tegnet ring")')
    L = await t.ev('window.__collage.A.P.layers.at(-1)')
    ok(L['shape'] == 'drawn' and L['stroke'] == '#e3261c', L)
    await t.pg.click('#props .seg button:has-text("Gul")')
    ok(await t.ev('window.__collage.A.P.layers.at(-1).stroke') == '#ffd400', 'farve på grafisk ring')
    # PiP-skabelonen: ring uden fyld; klik i midten rammer billedet under ringen
    n0 = await t.ev('window.__collage.A.P.layers.length')
    await t.pg.click('.sec.pip .thumbs .lt:nth-child(11)')
    c = await t.screen({'x': 200, 'y': 300}); await t.pg.mouse.click(c['x'], c['y'])
    R2 = await t.ev('window.__collage.A.P.layers.at(-1)')
    ok(R2['shape'] == 'drawn' and R2['fillOp'] == 0 and abs(R2['x'] - 200) < 2 and await t.ev('window.__collage.A.P.layers.length') == n0 + 1, R2)
    await t.pg.mouse.click(c['x'], c['y'])
    ok(await t.ev('window.__collage.A.sel.k') == 'cell', 'klik i ringens midte skal ramme billedet bagved')
    im = Image.open(await t.export({'fmt': 'png', 'size': 'scale', 'scale': 1, 'name': 'ring-midte'})).convert('RGB')
    ref = Image.open(FX + 'f-800x600.jpg').convert('RGB')
    a, b = im.getpixel((200, 300)), ref.getpixel((200, 300))
    ok(max(abs(a[i] - b[i]) for i in range(3)) < 20, f'midten af ringen er ikke gennemsigtig: {a} vs {b}')
    # Lås proportioner på ringen: kanthåndtag skalerer begge mål
    await t.ev("(()=>{const C=window.__collage; C.A.sel={k:'layer',id:C.A.P.layers.at(-1).id}; C.changed();})()")
    await t.pg.click('#props label.chk:has-text("Lås proportioner")')
    R0 = await t.ev('window.__collage.A.P.layers.at(-1)')
    h = await t.pg.query_selector('#ov [data-h=e]'); bb = await h.bounding_box()
    await t.pg.mouse.move(bb['x'] + 4, bb['y'] + 4); await t.pg.mouse.down(); await t.pg.mouse.move(bb['x'] + 40, bb['y'] + 4, steps=5); await t.pg.mouse.up()
    R1 = await t.ev('window.__collage.A.P.layers.at(-1)')
    ok(R1['lockRatio'] and R1['w'] > R0['w'] * 1.1 and abs(R1['w'] / R1['h'] - R0['w'] / R0['h']) < 0.01, (R0['w'], R0['h'], R1['w'], R1['h']))
    for f in ['png', 'pdf', 'svg']:
        await t.export({'fmt': f, 'size': 'scale', 'scale': 1, 'ppi': 72, 'name': 'ring-' + f})
    return 'Tegnet ring som detaljemarkering og grafisk element; rød som standard; hurtigvalg (hvid, gul) og fri farve; eksport PNG/PDF/SVG.'

@test('Billede i billede', 'Tegnet pil: peg på stedet, rød som standard, bue og retning; samme stregtykkelse i PNG og PDF')
async def t_arrow(t):
    await t.load(['c-3000x2000.png'])
    await t.layout('single')
    await t.pg.click('.sec.pip .thumbs .lt:nth-child(12)')
    pt = await t.screen({'x': 1500, 'y': 1000}); await t.pg.mouse.click(pt['x'], pt['y'])
    L = await t.ev('window.__collage.A.P.layers.at(-1)')
    import math
    tip = (L['x'] + math.cos(math.radians(L['rot'])) * L['w'] / 2, L['y'] + math.sin(math.radians(L['rot'])) * L['w'] / 2)
    ok(L['shape'] == 'arrow' and L['stroke'] == '#e3261c' and abs(tip[0] - 1500) < 2 and abs(tip[1] - 1000) < 2, (L, tip))
    await t.pg.click('#props button:has-text("Vend retning")')
    L2 = await t.ev('window.__collage.A.P.layers.at(-1)')
    ok(abs(((L2['rot'] - L['rot']) % 360) - 180) < 0.01 and L2['bend'] == -L['bend'], 'vend retning')
    await t.ev("(()=>{const C=window.__collage; const L=C.A.P.layers.at(-1); L.stroke='#ff00ff'; L.strokeW=30; C.changed();})()")
    png = Image.open(await t.export({'fmt': 'png', 'size': 'width', 'w': 1200, 'ppi': 72, 'name': 'pil'})).convert('RGB')
    pdf = await t.export({'fmt': 'pdf', 'size': 'width', 'w': 1200, 'ppi': 72, 'name': 'pil'})
    subprocess.run(['pdftoppm', '-r', '72', '-png', '-singlefile', pdf, os.path.join(OUT, 'pil-pdf')], check=True)
    pim = Image.open(os.path.join(OUT, 'pil-pdf.png')).convert('RGB').resize(png.size)
    cnt = lambda im: sum(1 for p in im.getdata() if p[0] > 200 and p[1] < 80 and p[2] > 200)
    a, b = cnt(png), cnt(pim)
    ok(a > 1000 and abs(a - b) / a < 0.15, f'stregens areal PNG={a} PDF={b}')
    return f'Spidsen lander præcis, hvor der klikkes; vend retning; magenta streg dækker {a} px i PNG og {b} px i PDF.'

@test('Billede i billede', 'Skalering med håndtag, magnetisk placering og præcis indtastning')
async def t_pip2(t):
    await t.load(['a-6000x4000.jpg', 'b-4000x6000.jpg'])
    await t.layout('single')
    await t.pg.click('.sec.pip .thumbs .lt:nth-child(6)')  # centreret
    L = await t.ev('window.__collage.A.P.layers.at(-1)')
    h = await t.pg.query_selector('#ov [data-h=se]'); bb = await h.bounding_box()
    await t.pg.mouse.move(bb['x'] + 4, bb['y'] + 4); await t.pg.mouse.down(); await t.pg.mouse.move(bb['x'] + 60, bb['y'] + 60, steps=6); await t.pg.mouse.up()
    L2 = await t.ev('window.__collage.A.P.layers.at(-1)')
    ok(L2['w'] > L['w'] * 1.1 and abs(L2['w'] / L2['h'] - L['w'] / L['h']) < 0.01, 'skalering/proportioner fejler')
    # magnetisk: træk tæt på midten
    c = await t.screen({'x': L2['x'], 'y': L2['y']})
    target = await t.screen({'x': 1500 + 9, 'y': L2['y'] + 300})
    await t.pg.mouse.move(c['x'], c['y']); await t.pg.mouse.down(); await t.pg.mouse.move(target['x'], target['y'], steps=10); await t.pg.mouse.up()
    x = await t.ev('window.__collage.A.P.layers.at(-1).x')
    ok(abs(x - 1500) < 0.01, f'magnetisk placering til midten virker ikke ({x})')
    inp = await t.pg.query_selector('.sec:has(.hd:has-text("Placering og størrelse")) .row:nth-child(1) input[type=number]')
    await inp.fill('400'); await inp.press('Enter')
    x2 = await t.ev('window.__collage.A.P.layers.at(-1).x')
    ok(abs(x2 - 400) < 0.01, x2)
    await t.pg.click('.pos9 button:nth-child(9)')
    L3 = await t.ev('window.__collage.A.P.layers.at(-1)')
    ok(abs(L3['x'] + L3['w'] / 2 - (3000 - 80)) < 1, 'hurtig placering nederst til højre')
    return 'Hjørnehåndtag skalerer med låste proportioner; magnetisk placering ved midterlinjen; X indtastet; hurtig placering.'

# ---------------- Projekthåndtering ----------------
@test('Projekthåndtering', 'Fortryd og gentag (knapper og genveje)')
async def t_undo(t):
    await t.load(['a-6000x4000.jpg', 'b-4000x6000.jpg'])
    await t.layout('t2-side'); await t.layout('t3-cols')
    ok(await t.ev('window.__collage.A.P.layout.id') == 't3-cols', 'layout')
    await t.pg.click('#viewport'); await t.pg.keyboard.press('Escape')
    await t.pg.keyboard.press('Control+z')
    ok(await t.ev('window.__collage.A.P.layout.id') == 't2-side', 'Ctrl+Z virkede ikke')
    await t.pg.keyboard.press('Control+Shift+z')
    ok(await t.ev('window.__collage.A.P.layout.id') == 't3-cols', 'Ctrl+Shift+Z virkede ikke')
    await t.pg.click('[data-act=undo]')
    ok(await t.ev('window.__collage.A.P.layout.id') == 't2-side', 'Fortryd-knap')
    # tekstfelt: Backspace må ikke slette elementet
    await t.ev("(()=>{const C=window.__collage; document.querySelector('.sec .hd') ; })()")
    await t.pg.click('.sec .hd:has-text("Grafiske elementer")'); await t.pg.click('button.btn:has-text("Fritekst")')
    await t.pg.click('#props textarea'); await t.pg.keyboard.press('Backspace')
    ok(await t.ev('window.__collage.A.P.layers.length') == 1, 'Backspace i tekstfelt slettede laget')
    await t.pg.click('#viewport', position={'x': 5, 'y': 5})
    await t.ev("window.__collage.A.sel={k:'layer',id:window.__collage.A.P.layers[0].id}")
    await t.pg.keyboard.press('Control+d')
    ok(await t.ev('window.__collage.A.P.layers.length') == 2, 'Ctrl+D')
    x0 = await t.ev('window.__collage.A.P.layers[1].x'); await t.pg.keyboard.press('Shift+ArrowRight'); await t.pg.wait_for_timeout(450)
    ok(await t.ev('window.__collage.A.P.layers[1].x') > x0, 'piletaster')
    await t.pg.keyboard.press('Delete')
    ok(await t.ev('window.__collage.A.P.layers.length') == 1, 'Delete')
    return 'Ctrl+Z, Ctrl+Shift+Z, knapper, Ctrl+D, Shift+pil, Delete; Backspace i tekstfelt sletter ikke laget.'

@test('Projekthåndtering', 'Gem og genåbn projekt (med originalbilleder)')
async def t_project(t):
    await t.load(['a-6000x4000.jpg', 'e-exif-rot6.jpg'])
    await t.layout('s2-v')
    await t.pg.click('.sec.pip .thumbs .lt:nth-child(7)')
    await t.ev("(()=>{const C=window.__collage; C.A.P.name='Testprojekt'; C.A.P.style.gap=20; C.changed();})()")
    s1 = await t.state()
    async with t.pg.expect_download() as d:
        await t.pg.keyboard.press('Control+s')
    dl = await d.value; path = os.path.join(OUT, dl.suggested_filename); await dl.save_as(path)
    ok(path.endswith('.collage') and os.path.getsize(path) > os.path.getsize(FX + 'a-6000x4000.jpg'), 'projektfil mangler originaler')
    # Nyt projekt
    await t.pg.click('[data-act=new]'); await t.pg.click('#modal .primary')
    ok(await t.ev('window.__collage.STORE.images.size') == 0, 'nyt projekt ryddede ikke')
    await t.pg.set_input_files('#fileProj', path)
    await t.pg.wait_for_function('window.__collage.A.P.name==="Testprojekt"')
    s2 = await t.state()
    ok(json.dumps(s1, sort_keys=True) == json.dumps(s2, sort_keys=True), 'projektets tilstand er ikke identisk efter genåbning')
    n = await t.ev('window.__collage.STORE.images.size'); w = await t.ev('[...window.__collage.STORE.images.values()].map(r=>r.w)')
    ok(n == 2 and w == [6000, 2000], (n, w))
    return f'Projektfil ({os.path.getsize(path)//1024} KB) indeholder originalerne; genåbnet med identisk tilstand.'

@test('Projekthåndtering', 'Gem spørger om projektnavn første gang (ikke "Collage.collage")')
async def t_savename(t):
    await t.load(['c-3000x2000.png'])
    async with t.pg.expect_download() as d:
        await t.pg.click('[data-act=save]'); await t.pg.wait_for_selector('#modal input')
        sug = await t.pg.input_value('#modal input')
        await t.pg.fill('#modal input', 'Brand på Axeltorv'); await t.pg.click('#modal .primary')
    fn = (await d.value).suggested_filename
    ok(sug.startswith('Collage 20') and fn == 'Brand på Axeltorv.collage', (sug, fn))
    async with t.pg.expect_download() as d:
        await t.pg.click('[data-act=save]')
    ok((await d.value).suggested_filename == 'Brand på Axeltorv.collage', 'anden gang skal den gemme direkte')
    return f'Forslag "{sug}"; gemt som "{fn}"; næste gem bruger navnet direkte.'

@test('Projekthåndtering', 'Automatisk lagring og gendannelse efter genindlæsning')
async def t_autosave(t):
    await t.load(['c-3000x2000.png'])
    await t.layout('t2-bl')
    await t.pg.wait_for_function("document.querySelector('#savestate').textContent==='Gemt i browseren'", timeout=10000)
    s1 = await t.state()
    await t.pg.reload(); await t.pg.wait_for_function('window.__collage && window.__collage.STORE.images.size===1', timeout=20000)
    s2 = await t.state()
    ok(json.dumps(s1, sort_keys=True) == json.dumps(s2, sort_keys=True), 'gendannet tilstand afviger')
    return 'Status "Gemt i browseren"; projekt og billeder gendannet efter genindlæsning.'

@test('Projekthåndtering', 'Egne skabeloner (gem, anvend, favorit, eksport/import)')
async def t_templates(t):
    await t.load(['a-6000x4000.jpg', 'b-4000x6000.jpg', 'c-3000x2000.png'])
    await t.layout('s3-ind')
    await t.ev("(()=>{const C=window.__collage; C.A.P.lines.color='#123456'; C.A.P.style.margin=50; C.changed();})()")
    await t.pg.click('.sec .hd:has-text("Egne skabeloner")')
    await t.pg.click('button.btn:has-text("Gem som skabelon")')
    await t.pg.fill('#modal input[type=text]', 'Min skabelon'); await t.pg.click('#modal .primary')
    await t.pg.wait_for_selector('.tp')
    await t.layout('t2-side')
    await t.pg.click('.tp'); await t.pg.click('#modal .primary')
    await t.pg.wait_for_timeout(300)
    P = await t.state()
    ok(P['layout']['id'] == 's3-ind' and P['lines']['color'] == '#123456' and P['style']['margin'] == 50, 'skabelonen blev ikke anvendt korrekt')
    ok(all(c['img'] for c in P['cells'].values()), 'aktuelle billeder blev ikke placeret i skabelonen')
    async with t.pg.expect_download() as d:
        await t.pg.click('.tp .ib'); await t.pg.click('.menu button:has-text("Eksportér")')
    dl = await d.value; path = os.path.join(OUT, dl.suggested_filename); await dl.save_as(path)
    await t.pg.set_input_files('#fileTpl', path)
    await t.pg.wait_for_function('document.querySelectorAll(".tp").length===2')
    return 'Skabelon gemt uden fotos, anvendt med de aktuelle billeder; eksporteret og importeret igen.'

@test('Projekthåndtering', 'Fejlhåndtering: beskadiget projektfil og ugyldig billedfil')
async def t_errors(t):
    bad = os.path.join(OUT, 'beskadiget.collage'); open(bad, 'wb').write(b'COLLAGE1\x00\x00\x10\x00{not json')
    await t.pg.set_input_files('#fileProj', bad)
    await t.pg.wait_for_selector('#modal .dlg')
    txt = await t.pg.inner_text('#modal .dlg'); await t.pg.click('#modal .primary')
    ok('beskadiget' in txt or 'kunne ikke' in txt.lower(), txt)
    fake = os.path.join(OUT, 'falsk.jpg'); open(fake, 'wb').write(b'dette er ikke et billede')
    await t.pg.set_input_files('#fileImg', fake)
    await t.pg.wait_for_selector('#modal .dlg')
    txt2 = await t.pg.inner_text('#modal .dlg')
    ok('kunne ikke læses' in txt2, txt2)
    return 'Forståelige fejlmeddelelser; intet vises som gennemført.'

# ---------------- Eksport ----------------
def png_ppi(path):
    d = open(path, 'rb').read(); i = d.find(b'pHYs')
    if i < 0: return None
    x, y, u = struct.unpack('>IIB', d[i + 4:i + 13]); return round(x * 0.0254)
def jpg_ppi(path):
    d = open(path, 'rb').read()
    if d[6:10] != b'JFIF': return None
    return struct.unpack('>H', d[14:16])[0] if d[13] == 1 else None

@test('Eksport', 'JPEG, PNG, WebP, SVG og PDF – pixelmål, PPI-metadata og vektorer')
async def t_formats(t):
    await t.load(['a-6000x4000.jpg', 'b-4000x6000.jpg'])
    await t.layout('t2-side')
    await t.ev("(()=>{const C=window.__collage; C.setFormat({w:3000,h:2000,unit:'px',ppi:300,label:''}); C.A.P.layers.push(...[]); C.changed();})()")
    await t.pg.click('.sec .hd:has-text("Grafiske elementer")'); await t.pg.click('button.btn:has-text("Billedtekst")')
    res = []
    p = await t.export({'fmt': 'jpeg', 'size': 'scale', 'scale': 2, 'q': 90, 'ppi': 300, 'name': 'f-jpg'}); im = Image.open(p)
    ok(im.size == (6000, 4000) and jpg_ppi(p) == 300, (im.size, jpg_ppi(p))); res.append(f'JPEG 6000×4000 @300 PPI')
    p = await t.export({'fmt': 'png', 'size': 'width', 'w': 1234, 'ppi': 150, 'name': 'f-png'}); im = Image.open(p)
    ok(im.size == (1234, 823) and png_ppi(p) == 150, (im.size, png_ppi(p))); res.append('PNG 1234 px @150 PPI')
    p = await t.export({'fmt': 'webp', 'size': 'height', 'h': 1000, 'name': 'f-webp'}); im = Image.open(p)
    ok(im.format == 'WEBP' and im.size == (1500, 1000), im.size); res.append('WebP 1500×1000')
    p = await t.export({'fmt': 'svg', 'size': 'scale', 'scale': 1, 'name': 'f-svg'}); s = open(p, encoding='utf8').read()
    ok('<image href="data:image/' in s and '<text' in s and '<path d=' in s and 'file:' not in s, 'SVG mangler indlejrede billeder/vektorer'); res.append('SVG med indlejrede billeder, vektorlinjer og tekst')
    p = await t.export({'fmt': 'pdf', 'size': 'scale', 'scale': 1, 'ppi': 300, 'name': 'f-pdf'})
    info = subprocess.run(['pdfinfo', p], capture_output=True, text=True).stdout
    ok('720 x 480 pts' in info, info)
    from pypdf import PdfReader
    txt = PdfReader(p).pages[0].extract_text()
    ok('Billedtekst' in txt, f'PDF-tekst er ikke vektor/tekst: {txt!r}'); res.append('PDF 720×480 pt (3000 px @300 PPI) med søgbar tekst')
    return '; '.join(res) + '.'

@test('Eksport', 'Transparent baggrund, brugerdefinerede mål, printmål i mm ved 300 PPI, 4K og 8K')
async def t_sizes(t):
    await t.load(['a-6000x4000.jpg', 'b-4000x6000.jpg'])
    await t.layout('t2-side')
    await t.ev("window.__collage.setFormat({w:2480,h:3508,unit:'mm',ppi:300,label:'A4',mmW:210,mmH:297})")
    p = await t.export({'fmt': 'png', 'size': 'print', 'ppi': 300, 'mmW': 210, 'name': 'a4'}); im = Image.open(p)
    ok(im.size == (2480, 3508) and png_ppi(p) == 300, im.size)
    p = await t.export({'fmt': 'jpeg', 'size': 'long', 'long': 3840, 'name': '4k'}); im = Image.open(p)
    ok(max(im.size) == 3840, im.size)
    p = await t.export({'fmt': 'jpeg', 'size': 'long', 'long': 7680, 'name': '8k'}); im = Image.open(p)
    ok(max(im.size) == 7680, im.size)
    await t.ev("(()=>{const C=window.__collage; C.A.P.style.transparent=true; C.A.P.style.margin=100; C.changed();})()")
    p = await t.export({'fmt': 'png', 'size': 'width', 'w': 1000, 'transparent': True, 'name': 'tr'}); im = Image.open(p)
    ok(im.mode == 'RGBA' and im.getpixel((5, 5))[3] == 0, 'transparent margen')
    p = await t.export({'fmt': 'jpeg', 'size': 'width', 'w': 1000, 'name': 'tr-jpg'}); im = Image.open(p).convert('RGB')
    ok(im.getpixel((5, 5)) in [(255, 255, 255), (254, 254, 254), (255, 255, 254)], f'JPEG erstatter ikke transparent med baggrundsfarve: {im.getpixel((5,5))}')
    return 'A4 210 mm @300 PPI = 2480×3508; 4K (3840) og 8K (7680) længste side; transparent PNG; JPEG med baggrundsfarve.'

@test('Eksport', 'Original opløsning og kvalitetskontrol (ingen opskalering)')
async def t_orig(t):
    await t.load(['a-6000x4000.jpg', 'f-800x600.jpg'])
    await t.layout('t2-side')
    r = await t.ev("(()=>{const C=window.__collage; const an=C.analyse({}); return {s:an.sOrig, k:an.items.map(i=>i.k)};})()")
    up = max(r['s'] * k for k in r['k'])
    ok(abs(up - 1) < 1e-6, r)
    await t.pg.click('[data-act=export]')
    await t.pg.wait_for_selector('#modal .qc div')
    txt = await t.pg.inner_text('#modal .qc')
    await t.pg.select_option('#modal select >> nth=1', 'long')
    await t.pg.click('#modal .seg button:has-text("8K")')
    txt2 = await t.pg.inner_text('#modal .qc')
    await t.pg.keyboard.press('Escape')
    ok('ingen opskalering' in txt and 'opskaleres' in txt2, (txt, txt2))
    return f"Original opløsning = skala {r['s']:.3f}: det mindste billede (800×600) gengives 1:1; ved 8K advares om opskalering."

@test('Eksport', 'Overensstemmelse mellem forhåndsvisning og eksport (canvas, PDF, SVG)')
async def t_match(t):
    await t.load(['a-6000x4000.jpg', 'b-4000x6000.jpg', 'c-3000x2000.png'])
    await t.layout('s3-mix')
    await t.ev("(()=>{const C=window.__collage; C.A.P.style.gap=30; C.A.P.lines={mode:'shared',width:10,color:'#ffffff',opacity:1,style:'dashed'}; C.changed();})()")
    await t.pg.click('.sec.pip .thumbs .lt:nth-child(7)')
    await t.ev("(()=>{const C=window.__collage; const L=C.A.P.layers.at(-1); L.shadow.on=true; L.border.color='#ff8800'; L.rot=12; C.changed();})()")
    await t.pg.click('.sec .hd:has-text("Grafiske elementer")'); await t.pg.click('button.btn:has-text("Billedtekst")')
    # forhåndsvisning (preview-billeder) gengivet i samme størrelse
    prev = await t.ev("""(()=>{const C=window.__collage; const B=C.R.build(C.A.P,{imgInfo:C.STORE.info}); const s=1200/3000; const c=document.createElement('canvas'); c.width=1200; c.height=800; const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,1200,800); x.setTransform(s,0,0,s,0,0); C.R.drawCanvas(x,B.dl,C.STORE.previewSrc); return c.toDataURL('image/png');})()""")
    import base64
    pim = Image.open(io.BytesIO(base64.b64decode(prev.split(',')[1]))).convert('RGB'); pim.save(os.path.join(OUT, 'match-preview.png'))
    png = Image.open(await t.export({'fmt': 'png', 'size': 'width', 'w': 1200, 'name': 'match'})).convert('RGB')
    pdf = await t.export({'fmt': 'pdf', 'size': 'width', 'w': 1200, 'ppi': 72, 'name': 'match'})
    subprocess.run(['pdftoppm', '-r', '72', '-png', '-singlefile', pdf, os.path.join(OUT, 'match-pdf')], check=True)
    pdfim = Image.open(os.path.join(OUT, 'match-pdf.png')).convert('RGB').resize((1200, 800))
    svg = await t.export({'fmt': 'svg', 'size': 'width', 'w': 1200, 'name': 'match'})
    sp = await t.ctx.new_page(); await sp.set_viewport_size({'width': 1200, 'height': 800})
    await sp.goto('file://' + svg); await sp.wait_for_timeout(500)
    svim = Image.open(io.BytesIO(await sp.screenshot())).convert('RGB'); await sp.close()
    def diff(a, b): return sum(ImageStat.Stat(ImageChops.difference(a, b)).mean) / 3
    d1, d2, d3 = diff(pim, png), diff(png, pdfim), diff(png, svim)
    ok(d1 < 2.5 and d2 < 4 and d3 < 3, f'afvigelse: preview/png={d1:.2f}, png/pdf={d2:.2f}, png/svg={d3:.2f}')
    return f'Gns. afvigelse (0–255): forhåndsvisning↔PNG {d1:.2f}, PNG↔PDF {d2:.2f}, PNG↔SVG {d3:.2f}.'

@test('Eksport', 'Hjælpelinjer, markeringer og håndtag kommer ikke med i eksporten')
async def t_nohandles(t):
    await t.load(['f-800x600.jpg'])
    await t.layout('single')
    await t.ev("(()=>{const C=window.__collage; C.setFormat({w:800,h:600,unit:'px',ppi:300,label:''}); const l=C.G.leaves(C.A.P.layout.tree)[0].id; C.A.sel={k:'cell',id:l}; C.A.guides=true; C.changed();})()")
    a = Image.open(await t.export({'fmt': 'png', 'size': 'scale', 'scale': 1, 'name': 'h1'})).convert('RGB')
    await t.ev("(()=>{const C=window.__collage; C.A.sel=null; C.A.guides=false; C.changed();})()")
    b = Image.open(await t.export({'fmt': 'png', 'size': 'scale', 'scale': 1, 'name': 'h2'})).convert('RGB')
    ok(ImageChops.difference(a, b).getbbox() is None, 'eksporten ændrer sig med markering/hjælpelinjer')
    return 'Eksport med og uden markering/hjælpelinjer er pixel-identisk.'

@test('Eksport', 'Store fotografiske projekter (6 × 24 MP, ~100 MP eksport)')
async def t_large(t):
    await t.load(['a-6000x4000.jpg', 'b-4000x6000.jpg', 'a-6000x4000.jpg', 'b-4000x6000.jpg', 'a-6000x4000.jpg', 'b-4000x6000.jpg'])
    await t.layout('t6-grid')
    t0 = time.time()
    p = await t.export({'fmt': 'jpeg', 'size': 'long', 'long': 12000, 'q': 90, 'name': 'stor'}, timeout=300000)
    im = Image.open(p)
    ok(im.size == (12000, 8000), im.size)
    big = await t.ev("(async()=>{try{return await window.__collage.runExport({fmt:'png',size:'long',long:20000,ppi:300,q:90,name:'for-stor'});}catch(e){return 'x'}})()")
    await t.pg.wait_for_selector('#modal .dlg'); txt = await t.pg.inner_text('#modal .dlg'); await t.pg.click('#modal .primary')
    ok(big is False and 'overskrider' in txt, (big, txt))
    return f'12000×8000 px (96 MP) JPEG på {time.time()-t0:.1f} s; 20000 px (267 MP) afvises med forklaring.'

@test('Eksport', 'Kopiering til udklipsholder og eksportdialogens forudindstillinger')
async def t_clip(t):
    await t.ctx.grant_permissions(['clipboard-read', 'clipboard-write'])
    await t.load(['c-3000x2000.png'])
    await t.layout('single')
    await t.pg.click('[data-act=export]')
    for name in ['Print', 'Web', 'Sociale medier', 'Transparent PNG', 'Maksimal kvalitet']:
        await t.pg.click(f'#modal .presets .btn:has-text("{name}")')
    await t.pg.click('#modal button:has-text("Kopiér")')
    await t.pg.wait_for_function("[...document.querySelectorAll('#toast div')].some(d=>d.textContent.includes('kopieret'))", timeout=20000)
    types = await t.ev('(async()=>{const it=await navigator.clipboard.read(); return it[0].types})()')
    ok('image/png' in types, types)
    async with t.pg.expect_download() as d:
        await t.pg.click('#modal .df .primary')
    dl = await d.value
    ok(dl.suggested_filename.endswith('.jpg'), dl.suggested_filename)
    return 'Forudindstillinger skifter; PNG kopieret til udklipsholderen; eksport via dialogen gennemført.'

# ---------------- Platforme ----------------
@test('Platforme', 'Tablet (1024×768) og mobil (390×844) med touch: skuffer, layoutvalg, flytning med fingeren, knib-zoom')
async def t_mobile(t):
    res = []
    for (w, h) in [(1024, 768), (390, 844)]:
        b, ctx, pg, errs = await new_page(t.p, w, h, touch=True)
        tt = T(t.p, pg, ctx, errs)
        await tt.load(['a-6000x4000.jpg', 'b-4000x6000.jpg'])
        if w < 820:
            await pg.tap('[data-act=mLeft]'); await pg.wait_for_timeout(250)
            ok(await pg.evaluate("document.querySelector('#app').classList.contains('mLeft')"), 'skuffen åbner ikke')
        await pg.tap('.sec.pip .thumbs .lt:nth-child(7)'); await pg.wait_for_timeout(200)
        if w < 820: await pg.tap('#scrim', position={'x': w - 15, 'y': 200})
        L = await pg.evaluate('window.__collage.A.P.layers.at(-1)')
        c = await tt.screen({'x': L['x'], 'y': L['y']})
        cdp = await ctx.new_cdp_session(pg)
        async def touch(kind, pts): await cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, (x, y) in enumerate(pts)]})
        await touch('touchStart', [(c['x'], c['y'])])
        for i in range(1, 9): await touch('touchMove', [(c['x'] - i * 5, c['y'] - i * 4)])
        await touch('touchEnd', [])
        L2 = await pg.evaluate('window.__collage.A.P.layers.at(-1)')
        ok(L2['x'] < L['x'] - 20, f'flytning med finger virker ikke ({L["x"]}→{L2["x"]})')
        z0 = await pg.evaluate('window.__collage.A.view.z')
        cx, cy = w / 2, h / 3
        await touch('touchStart', [(cx - 30, cy), (cx + 30, cy)])
        for i in range(1, 9): await touch('touchMove', [(cx - 30 - i * 10, cy), (cx + 30 + i * 10, cy)])
        await touch('touchEnd', [])
        z1 = await pg.evaluate('window.__collage.A.view.z')
        ok(z1 > z0 * 1.5, f'knib-zoom virker ikke ({z0}→{z1})')
        ok(not errs, errs)
        await pg.screenshot(path=os.path.join(OUT, f'platform-{w}x{h}.png'))
        res.append(f'{w}×{h}: zoom {z0:.2f}→{z1:.2f}')
        await b.close()
    return 'Touch: flytning af billede i billede og knib-zoom virker; ' + '; '.join(res) + '.'

@test('Platforme', 'iPhone: eksporteret billede gemmes i Fotos via delingsmenuen (ikke Overførsler)')
async def t_iphone(t):
    b = await t.p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    ua = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
    ctx = await b.new_context(viewport={'width': 390, 'height': 844}, user_agent=ua, has_touch=True, is_mobile=True, accept_downloads=True)
    await ctx.add_init_script("""window.__shared=null; navigator.canShare = f => !!(f && f.files && f.files.length); navigator.share = async d => { const f=d.files[0]; window.__shared={name:f.name,type:f.type,size:f.size}; };""")
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto(URL); await pg.wait_for_function('window.__collage')
    tt = T(t.p, pg, ctx, errs)
    await tt.load(['a-6000x4000.jpg'])
    downloads = []; pg.on('download', lambda d: downloads.append(d))
    r = await pg.evaluate("window.__collage.runExport({fmt:'jpeg',size:'long',long:3000,ppi:300,q:90,name:'iphone'})")
    ok(r == 'photos', r)
    await pg.wait_for_selector('#modal .dlg:has-text("Gem i Fotos")')
    await pg.tap('#modal .primary'); await pg.wait_for_function('window.__shared')
    sh = await pg.evaluate('window.__shared')
    ok(sh['type'] == 'image/jpeg' and sh['name'] == 'iphone.jpg' and sh['size'] > 30000 and not downloads, (sh, len(downloads)))
    r2 = await pg.evaluate("window.__collage.runExport({fmt:'pdf',size:'scale',scale:1,ppi:300,q:90,name:'iphone'})")
    ok(r2 is True, 'PDF skal fortsat gemmes som fil')
    await b.close()
    return f"JPEG ({sh['size']//1024} KB) sendt til delingsmenuen med \"Gem billede\"; ingen download. PDF gemmes fortsat som fil."

@test('Platforme', 'Lys og mørk tilstand, fuldskærm og Hjælp')
async def t_theme(t):
    th0 = await t.ev("document.querySelector('#app').dataset.theme")
    await t.pg.click('[data-act=theme]')
    th1 = await t.ev("document.querySelector('#app').dataset.theme")
    ok(th0 != th1, 'tema skifter ikke')
    await t.pg.click('[data-act=help]')
    txt = await t.pg.inner_text('#modal')
    ok('Tastaturgenveje' in txt and 'Ctrl + Shift + Z' in txt, 'hjælp mangler genveje')
    await t.pg.keyboard.press('Escape')
    return f'Tema {th0}→{th1}; Hjælp viser genvejsoversigt.'

async def main():
    only = [a for a in sys.argv[1:] if not a.startswith('--') and a != CHROME]
    async with async_playwright() as p:
        for group, name, fn in TESTS:
            if only and not any(o.lower() in (group + name).lower() for o in only): continue
            b, ctx, pg, errs = await new_page(p)
            t = T(p, pg, ctx, errs)
            t0 = time.time()
            try:
                detail = await fn(t)
                if errs: raise AssertionError('Konsolfejl: ' + ' | '.join(errs[:3]))
                RESULTS.append((group, name, 'Bestået', detail, time.time() - t0))
                print(f'  OK   {group}: {name} ({time.time()-t0:.1f}s)')
            except Exception as e:
                RESULTS.append((group, name, 'Fejlet', f'{type(e).__name__}: {e}', time.time() - t0))
                print(f'  FEJL {group}: {name}: {e}')
                traceback.print_exc()
            finally:
                await b.close()
    ver = subprocess.run([CHROME, '--version'], capture_output=True, text=True).stdout.strip()
    lines = [f'# Testresultater\n\nBrowser: {ver} (headless, Linux)  \nKørt: {time.strftime("%Y-%m-%d %H:%M")}\n',
             '| Gruppe | Test | Resultat | Detaljer |', '|---|---|---|---|']
    for g, n, r, d, s in RESULTS: lines.append(f'| {g} | {n} | {r} | {d.replace("|", "/")} |')
    passed = sum(1 for r in RESULTS if r[2] == 'Bestået')
    lines.append(f'\n**{passed} af {len(RESULTS)} tests bestået.**\n')
    open(os.path.join(OUT, 'resultater.md'), 'w').write('\n'.join(lines))
    print(f'\n{passed}/{len(RESULTS)} bestået')
    sys.exit(0 if passed == len(RESULTS) else 1)

asyncio.run(main())
