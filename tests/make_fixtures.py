"""Genererer testbilleder i høj opløsning, herunder ét med EXIF-rotation."""
import sys, os
from PIL import Image, ImageDraw, ImageFont
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), 'fixtures')
os.makedirs(out, exist_ok=True)
def img(name, w, h, c1, c2, label, fmt='JPEG', exif=None):
    im = Image.new('RGB', (w, h), c1)
    d = ImageDraw.Draw(im)
    for i in range(0, w, max(1, w // 12)):
        d.rectangle([i, 0, i + w // 24, h], fill=c2)
    d.ellipse([w*0.3, h*0.3, w*0.7, h*0.7], fill=(255, 255, 255))
    # markør øverst til venstre: rød firkant (bruges til at teste orientering)
    d.rectangle([0, 0, w // 8, h // 8], fill=(255, 0, 0))
    try:
        f = ImageFont.truetype('DejaVuSans-Bold.ttf', h // 8)
        d.text((w*0.35, h*0.42), label, fill=(0, 0, 0), font=f)
    except Exception:
        d.text((w*0.4, h*0.45), label, fill=(0, 0, 0))
    p = os.path.join(out, name)
    if exif is not None:
        im.save(p, fmt, quality=92, exif=exif)
    else:
        im.save(p, fmt, quality=92) if fmt in ('JPEG', 'WEBP') else im.save(p, fmt)
    return p
img('a-6000x4000.jpg', 6000, 4000, (40, 90, 160), (60, 120, 200), 'A')
img('b-4000x6000.jpg', 4000, 6000, (160, 60, 40), (200, 90, 60), 'B')
img('c-3000x2000.png', 3000, 2000, (40, 140, 70), (70, 180, 100), 'C', 'PNG')
img('d-2400x2400.webp', 2400, 2400, (130, 60, 150), (170, 90, 190), 'D', 'WEBP')
# E: gemt liggende 3000x2000 med EXIF-orientering 6 (skal vises stående 2000x3000)
from PIL import Image as I
e = I.new('RGB', (3000, 2000), (200, 180, 40)); dd = ImageDraw.Draw(e); dd.rectangle([0, 0, 375, 250], fill=(255, 0, 0))
ex = e.getexif(); ex[0x0112] = 6; ex[0x013B] = 'Test Fotograf'
e.save(os.path.join(out, 'e-exif-rot6.jpg'), 'JPEG', quality=92, exif=ex.tobytes())
img('f-800x600.jpg', 800, 600, (90, 90, 90), (120, 120, 120), 'F')
print('ok', out)
