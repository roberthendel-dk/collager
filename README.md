# Collage

**Udviklet af RH · Version 1.0**

Collage er et specialiseret værktøj til billedcollager. Det er lavet til fotografer, journalister og redaktionelle medarbejdere. Hele værktøjet er én HTML-fil, der kører i browseren uden server, konto eller abonnement. Alle billeder behandles lokalt på din egen computer.

## Brug

- **Lokalt:** Åbn `collage-v1.0.html` i Chrome, Edge, Safari eller Firefox.
- **På et webhotel:** Upload `collage-v1.0.html`. Omdøb den eventuelt til `index.html` i sin egen mappe, fx `/collage/`. Der er ingen andre filer.
- **Testmiljø:** `index.html` i repoet er en kopi af den samme fil, så den kan bruges med GitHub Pages.

Filen indeholder `<meta name="robots" content="noindex, nofollow">`. Det beder søgemaskiner om ikke at indeksere siden, men beskytter ikke mod adgang.

## Funktioner

- **Billedbiblioteket** ligger øverst i venstre panel, med **Billede i billede** lige under med 15 skabeloner, herunder ét hovedbillede uden indsatte billeder en tegnet ring, der er gennemsigtig indeni og bruges til at ringe en detalje ind, og en tegnet pil, hvor du klikker der, hvor spidsen skal pege. Der er 8 masker: rektangel, kvadrat, cirkel, ellipse, afrundet rektangel, trekant, parallelogram og sekskant. Hvert billede kan have kant og skygge, og en detalje kan vises forstørret: du peger på stedet i billedet, og markering, forstørrelse og forbindelseslinje følger med. Markeringen kan være en fin linje eller en tegnet ring i valgfri farve.
- **Layouts:** 45 i alt: 29 traditionelle, 10 skrå, 5 før/efter og ét med et enkelt hovedbillede. Dertil frit gitter, automatisk layout ud fra billedernes proportioner og frit layout uden felter.
- **Skillelinjer** kan trækkes direkte på arbejdsfladen, både hele linjen og dens endepunkter. Placering, vinkel, start og slut kan også indtastes som tal. Linjerne kan bues ved at trække i kvadratet på midten eller med skyderen Bue, og billedmaskerne følger buen. Indstillingerne kan være fælles for alle linjer eller individuelle, og linjen kan være fuld, stiplet eller prikket.
- **Billedafstand, skillelinje og billedkant** er tre uafhængige egenskaber. Skrå linjer giver ens afstand og samme linjetykkelse som lige linjer.
- **Billedbibliotek** med pixelmål, filtype, kreditering fra EXIF og antal placeringer. Ubrugte billeder er markeret.
- **Ikke-destruktiv redigering:** beskæring, zoom, fokus, rotation, spejlvending, udfyld/tilpas, lysstyrke, kontrast, mætning og sort-hvid. Originalfilen ændres aldrig.
- **Tekst og grafik:** overskrift, underoverskrift, billedtekst, fotokreditering, nummerering, logo, vandmærke, fritekst, linje, buet linje, tegnet ring og tegnet pil (som med tusch, røde som standard), rektangel, cirkel og trekant.
- **Lagpanel:** lag kan vælges, skjules, låses, omdøbes, duplikeres, slettes og flyttes i rækkefølgen (også ved at trække).
- **Formater:** 1:1, 4:5, 5:4, 9:16, 16:9, 3:2, 2:3, 4:3, 3:4 og 21:9 samt A3, A4 og A5. Desuden egne mål i pixels eller millimeter, og egne gemte formater som fx spaltebredder.
- **Eksport** i JPEG, PNG, WebP, PDF og SVG, gengivet på ny fra originalfilerne:
  - Størrelse: Original opløsning, 1×–4×, bredde, højde, 2K, 4K, 8K eller printmål i mm × PPI.
  - PPI gemmes i JPEG og PNG.
  - Printtilstand med beskæringstillæg, skæremærker og gråtoner.
  - Kvalitetskontrol, der advarer mod opskalering.
  - Kopiering til udklipsholderen.
  - På iPhone, iPad og Android gemmes JPEG og PNG via delingsmenuen ("Gem billede"), så de havner i Fotos/billedgalleriet og ikke i Overførsler. "Gem som fil" er stadig muligt.
- **Projektfiler (`.collage`)** indeholder originalbillederne og kan åbnes på en anden computer. Arbejdet gemmes også automatisk i browseren (IndexedDB) og har egne skabeloner. Fortryd og gentag dækker op til 150 trin.
- **Øvrigt:** lys og mørk tilstand, tastaturgenveje (se Hjælp i appen), touch- og knibebevægelser samt skuffer på mobil og tablet.

## Ikon

Faviconet og ikonet til hjemmeskærmen (iPhone/iPad) er indlejret i HTML-filen. Kildefilerne ligger i `assets/`.

## Redaktionel integritet

Collage ændrer aldrig fotografiernes indhold. Der er ingen generativ udfyldning og ingen automatisk fjernelse af personer eller objekter.

## Udvikling

```
src/            kildefiler (HTML-skabelon, CSS, JavaScript)
vendor/         pdf-lib 1.17.1 (MIT) med licens
tools/build.mjs samler alt til collage-v1.0.html og index.html
tests/          Playwright-tests og generator af testbilleder
```

Byg: `node tools/build.mjs`

Test (kræver Python 3, Pillow, pypdf, Playwright og poppler-utils):

```
python3 tests/make_fixtures.py
python3 tests/test_collage.py [--chrome /sti/til/chrome]
```

Kildefilerne er almindelige scripts uden framework og uden byggetrin ud over sammenkædningen.

## Licenser

- Collage: © RH.
- [pdf-lib](https://github.com/Hopding/pdf-lib) 1.17.1: MIT-licens, © 2019 Andrew Dillon. Indlejret i HTML-filen. Licensteksten ligger i `vendor/pdf-lib-LICENSE.md`.
