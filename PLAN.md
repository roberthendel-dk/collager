# Collage – plan

## Udgangspunkt
Repoet var tomt, og kildekoden til Grafisk Legeplads er ikke vedlagt. Collage er derfor bygget fra bunden efter `KRAVSPEC.md`. Import af gamle Grafisk Legeplads-projekter kan ikke implementeres, før den gamle projektstruktur er kendt.

## Opbygning af repoet
- `src/` – kildefiler (HTML-skabelon, CSS og JavaScript-moduler i almindelige script-filer).
- `vendor/` – lokalt inkluderede biblioteker med licens (pdf-lib 1.17.1, MIT).
- `tools/build.mjs` – samler alt til én selvstændig fil: `collage-v1.0.html` (og `index.html` som kopi til GitHub Pages).
- `tests/` – Playwright-tests (Python) med genererede testbilleder.

## Datamodel
Projektet er ren JSON (ingen billeddata):
- `format` – designstørrelse i pixels (W × H), enhed (px/mm) og PPI.
- `layout` – et split-træ. Hvert split er en ret linje gennem to punkter (start og slut) i normaliserede koordinater; lodrette og vandrette linjer er blot specialtilfælde af skrå linjer. Blade er billedfelter.
- `cells` – billede og transformation pr. felt (billede-id, zoom, fokus x/y, rotation, spejling, udfyld/tilpas, justeringer).
- `layers` – frie lag: indsatte billeder (billede i billede), tekst, former og linjer.
- `style` – margen, billedafstand, hjørneradius, baggrund, fælles skillelinjeindstillinger.
- Originalbilleder ligger separat som Blobs (IndexedDB og projektfil) og ændres aldrig.

## Geometri og masker
Hvert felt er en konveks polygon, der fremkommer ved at klippe indholdsområdet med split-linjerne (halvplaner). Kanter, der er skabt af en split, er "indre" og trækkes ind med halv billedafstand, så afstanden er ens også ved skrå linjer. Skillelinjer tegnes én gang pr. split langs linjestykket – ingen dobbeltkanter. Arkitekturen kan udvides til krydsende linjer/knudepunkter ved at erstatte træet med en planar graf, uden at renderingen ændres.

## Fælles renderingsmotor
`buildDisplayList(projekt, valg)` producerer en liste af primitiver (baggrund, billede med klip og matrix, sti, tekst) i designkoordinater. Tre backends tegner samme liste:
- Canvas – livevisning (med små preview-billeder) og rastereksport (med originalfiler, gengivet på ny i eksportopløsningen).
- SVG – vektorer og tekst bevares, billeder indlejres.
- PDF (pdf-lib) – vektorer og tekst bevares, billeder indlejres i høj kvalitet med vektorklip.

## Faser
1. Geometri, displayliste, canvas-backend, import, bibliotek, traditionelle layouts, rastereksport.
2. Arbejdsflade, paneler, lag, beskæring, drag and drop, fortryd/gentag.
3. Billede i billede, former, kanter, skygger, magnetisk placering.
4. Justerbare og skrå skillelinjer, før og efter.
5. Frit layout, tekst og grafik.
6. Formater, Original opløsning, kvalitetskontrol, eksportdialog, PDF/SVG, PPI-metadata, print, udklipsholder.
7. Projektfil, automatisk lagring, egne skabeloner/formater/eksportindstillinger.
8. Mobil/tablet, lys/mørk tilstand, genveje, Hjælp.
9. Test og dokumentation.

## Biblioteker
- pdf-lib 1.17.1 (MIT) til PDF. Øvrige funktioner (EXIF, projektcontainer, PNG pHYs, JPEG JFIF-densitet) er skrevet selv.
- HEIC/TIFF afkodes kun, hvis browseren selv kan (Safari). Der er ingen lokal dekoder inkluderet.
