# Testrapport – Collage 1.0

## Hvordan der er testet
Testene er automatiske og kører i Playwright mod den færdige fil `collage-v1.0.html`. Testbillederne genereres af `tests/make_fixtures.py`: billeder på 6000 × 4000 og 4000 × 6000 px i JPEG, 3000 × 2000 px i PNG og 2400 × 2400 px i WebP samt et JPEG med EXIF-orientering 6 og EXIF-kreditering.

Eksportfilerne kontrolleres udefra med Pillow (pixelmål, PPI og pixelværdier), `pdfinfo` og `pdftoppm` (sidestørrelse og rendering af PDF) og pypdf (at teksten i PDF'en er tekst og ikke et billede). SVG-filen renderes i Chrome og sammenlignes med PNG-eksporten.

Overensstemmelsen mellem forhåndsvisning og eksport er målt som gennemsnitlig absolut afvigelse pr. farvekanal (0–255) mellem livevisningens rendering (med preview-billeder) og eksportfilerne i samme størrelse.

## Gennemførte tests

| Gruppe | Test | Resultat | Detaljer |
|---|---|---|---|
| Billeder | Import af flere højopløselige billeder (JPEG, PNG, WebP) | Bestået | Originale pixelmål bevaret; originalfilen gemt byte for byte. |
| Billeder | Korrekt EXIF-orientering og kreditering | Bestået | EXIF-orientering 6 vises stående (2000×3000); rød markør havner øverst til højre som forventet. |
| Billeder | Beskæring og zoom (dobbeltklik, træk, scroll) | Bestået | Fokus 0.50→0.43, zoom 1→1.57; Escape afslutter. |
| Billeder | Rotation og spejlvending | Bestået | Vandret og lodret spejlvending samt 180° rotation kontrolleret i eksporten. |
| Billeder | Udskiftning og flytning mellem billedfelter (drag and drop) | Bestået | Træk fra felt 1 til felt 2 bytter billederne; klik i biblioteket udskifter billedet i det valgte felt. |
| Collagelayouts | Alle foruddefinerede layouts (traditionelle, asymmetriske, skrå, før/efter) | Bestået | 45 layouts gennemgået; felterne dækker hele fladen uden huller eller overlap (arealkontrol). |
| Collagelayouts | Skift af layout uden tab af importerede billeder | Bestået | Billedbiblioteket bevares; felternes billeder og beskæring følger med i rækkefølge. |
| Collagelayouts | Skift af collagetype rydder de gamle lag; samme type bevarer dem | Bestået | Billede i billede → før/efter rydder de indsatte billeder; skift mellem traditionelle layouts bevarer tekst; fortryd virker. |
| Collagelayouts | Flytning af lige skillelinje med musen; nabofelter tilpasser sig | Bestået | Linje flyttet fra 0.333 til 0.408; næste linje tilpasset proportionalt (0.704). |
| Collagelayouts | Skrå linje: træk i endepunkt og numerisk vinkel | Bestået | Endepunkt trukket på arbejdsfladen; vinkel indtastet numerisk (−15°) og vist korrekt (10°). |
| Collagelayouts | Tilføj og fjern billedfelter | Bestået | Felt delt vandret (2→3) og fjernet igen (3→2). |
| Collagelayouts | Frit layout og før og efter (synkroniseret zoom, mærkater) | Bestået | Tom collage oprettet; før/efter med mærkater (Før/Efter → 1995/2027) og synkroniseret zoom. |
| Skillelinjer | Ensartet tykkelse ved skrå linjer, individuelle farver/tykkelser, 0, stiplet og prikket | Bestået | Skrå linje på 20 px måles til 19.2 px vinkelret på linjen; individuel farve/tykkelse, tykkelse 0, stiplet og prikket kontrolleret. |
| Skillelinjer | Buede skillelinjer (træk i bue-håndtag, masker, billedafstand, eksport) og buet grafisk linje | Bestået | Bue-håndtag gav bue -0.11; felterne dækker fladen uden huller både med og uden billedafstand; buet grafisk linje; eksport PNG/PDF/SVG. |
| Skillelinjer | Transparente mellemrum (billedafstand uden linjer) | Bestået | Mellemrum på 40 px er gennemsigtigt i PNG; felterne er uigennemsigtige. Ingen dobbeltkanter (linjebredde 0). |
| Billede i billede | Cirkulært og rektangulært billede, formskift, kant, skygge, rotation og lag | Bestået | Cirkel, formskift (sekskant→rektangel) uden tab, tre overlappende lag, lagrækkefølge, rotation med håndtag (90°), kant og skygge. |
| Billede i billede | Forstørret detalje: peg på stedet, træk markeringen, forstørrelse og eksport | Bestået | Klik på billedet vælger detaljen; midten af forstørrelsen viser præcis det udpegede område; eksport i alle formater. |
| Billede i billede | Ét hovedbillede som udgangspunkt for billede i billede | Bestået | Ét hovedbillede uden indsatte billeder; + Billede i billede lægger derefter billeder oven på. |
| Billede i billede | Tegnet ring: som detaljemarkering og som grafisk element, rød som standard, valgfri farve | Bestået | Tegnet ring som detaljemarkering og grafisk element; rød som standard; hurtigvalg (hvid, gul) og fri farve; eksport PNG/PDF/SVG. |
| Billede i billede | Tegnet pil: peg på stedet, rød som standard, bue og retning; samme stregtykkelse i PNG og PDF | Bestået | Spidsen lander præcis, hvor der klikkes; vend retning; magenta streg dækker 4606 px i PNG og 4649 px i PDF. |
| Billede i billede | Skalering med håndtag, magnetisk placering og præcis indtastning | Bestået | Hjørnehåndtag skalerer med låste proportioner; magnetisk placering ved midterlinjen; X indtastet; hurtig placering. |
| Projekthåndtering | Fortryd og gentag (knapper og genveje) | Bestået | Ctrl+Z, Ctrl+Shift+Z, knapper, Ctrl+D, Shift+pil, Delete; Backspace i tekstfelt sletter ikke laget. |
| Projekthåndtering | Gem og genåbn projekt (med originalbilleder) | Bestået | Projektfil (653 KB) indeholder originalerne; genåbnet med identisk tilstand. |
| Projekthåndtering | Gem spørger om projektnavn første gang (ikke "Collage.collage") | Bestået | Forslag "Collage 2026-12-20"; gemt som "Brand på Axeltorv.collage"; næste gem bruger navnet direkte. |
| Projekthåndtering | Automatisk lagring og gendannelse efter genindlæsning | Bestået | Status "Gemt i browseren"; projekt og billeder gendannet efter genindlæsning. |
| Projekthåndtering | Egne skabeloner (gem, anvend, favorit, eksport/import) | Bestået | Skabelon gemt uden fotos, anvendt med de aktuelle billeder; eksporteret og importeret igen. |
| Projekthåndtering | Fejlhåndtering: beskadiget projektfil og ugyldig billedfil | Bestået | Forståelige fejlmeddelelser; intet vises som gennemført. |
| Eksport | JPEG, PNG, WebP, SVG og PDF – pixelmål, PPI-metadata og vektorer | Bestået | JPEG 6000×4000 @300 PPI; PNG 1234 px @150 PPI; WebP 1500×1000; SVG med indlejrede billeder, vektorlinjer og tekst; PDF 720×480 pt (3000 px @300 PPI) med søgbar tekst. |
| Eksport | Transparent baggrund, brugerdefinerede mål, printmål i mm ved 300 PPI, 4K og 8K | Bestået | A4 210 mm @300 PPI = 2480×3508; 4K (3840) og 8K (7680) længste side; transparent PNG; JPEG med baggrundsfarve. |
| Eksport | Original opløsning og kvalitetskontrol (ingen opskalering) | Bestået | Original opløsning = skala 0.300: det mindste billede (800×600) gengives 1:1; ved 8K advares om opskalering. |
| Eksport | Overensstemmelse mellem forhåndsvisning og eksport (canvas, PDF, SVG) | Bestået | Gns. afvigelse (0–255): forhåndsvisning↔PNG 0.07, PNG↔PDF 0.90, PNG↔SVG 0.40. |
| Eksport | Hjælpelinjer, markeringer og håndtag kommer ikke med i eksporten | Bestået | Eksport med og uden markering/hjælpelinjer er pixel-identisk. |
| Eksport | Store fotografiske projekter (6 × 24 MP, ~100 MP eksport) | Bestået | 12000×8000 px (96 MP) JPEG på 1.4 s; 20000 px (267 MP) afvises med forklaring. |
| Eksport | Kopiering til udklipsholder og eksportdialogens forudindstillinger | Bestået | Forudindstillinger skifter; PNG kopieret til udklipsholderen; eksport via dialogen gennemført. |
| Platforme | Tablet (1024×768) og mobil (390×844) med touch: skuffer, layoutvalg, flytning med fingeren, knib-zoom | Bestået | Touch: flytning af billede i billede og knib-zoom virker; 1024×768: zoom 0.17→0.61; 390×844: zoom 0.12→0.44. |
| Platforme | iPhone: eksporteret billede gemmes i Fotos via delingsmenuen (ikke Overførsler) | Bestået | JPEG (87 KB) sendt til delingsmenuen med "Gem billede"; ingen download. PDF gemmes fortsat som fil. |
| Platforme | Lys og mørk tilstand, fuldskærm og Hjælp | Bestået | Tema light→dark; Hjælp viser genvejsoversigt. |

**37 af 37 tests bestået.**

## Ikke gennemført

Følgende kunne ikke testes i dette miljø (Linux-container med Chrome, uden adgang til andre browsere eller fysiske enheder):

| Område | Status | Bemærkning |
|---|---|---|
| Safari (macOS og iPadOS/iOS) | Ikke testet | Koden har fallback for manglende canvas-filtre (pixelberegning) og for Safaris knibebevægelser (`gesturechange`). iOS begrænser lærreder til ca. 16,7 MP; eksporten tester lærredet først og giver en forståelig fejl. Bør testes manuelt. |
| Firefox | Ikke testet | Bruger kun standard-API'er. Kopiering af billeder til udklipsholderen kræver ClipboardItem; mangler det, vises en besked. |
| Edge | Ikke testet separat | Bygger på samme Chromium-motor som den testede Chrome. |
| Windows og macOS | Ikke testet | Genveje håndterer både Cmd og Ctrl. Hjælp viser den rigtige tast ud fra platformen. |
| Gem i Fotos på fysisk iPhone/iPad | Ikke testet | Delingsmenuen er testet med en efterlignet iPhone (brugeragent og share-funktion). På en rigtig iPhone skal "Gem billede" vælges i delingsmenuen. |
| Fysisk iPad og mobiltelefon | Ikke testet | Touch, flytning med fingeren og knib-zoom er testet med emulerede touch-hændelser i Chrome (1024 × 768 og 390 × 844). |
| HEIC og TIFF | Ikke testet | Der er ingen lokal dekoder. Filerne kan åbnes, hvor browseren selv kan afkode dem (typisk Safari); ellers vises en forklarende fejl. |
| Rigtige kamerafiler (fx 45–60 MP) | Ikke testet | Testet med syntetiske 24 MP-billeder og en eksport på 96 MP. |
| Fyldt browserlager | Ikke testet | Fejlen fanges og vises som "Browserlager fyldt" med opfordring til at gemme som fil. |
| Import af Grafisk Legeplads-projekter | Ikke implementeret | Hverken kildekoden eller eksempler på projektfiler var tilgængelige, så strukturen er ukendt. Kan tilføjes, når der foreligger en eksempelfil. |
| Visuel kontrol af PDF i Acrobat/InDesign | Ikke testet | PDF'en er kontrolleret med poppler (pdfinfo/pdftoppm) og pypdf. |

## Kendte begrænsninger
- PDF og SVG gemmer tekst, linjer og former som vektorer. Billeder indlejres som raster i den valgte opløsning, og skygger rasteriseres i PDF.
- PDF bruger standardfontene Helvetica, Times og Courier. Tegn uden for deres tegnsæt (fx emoji) erstattes med "?" i PDF. Linjeskift beregnes i browseren, så små forskelle i tegnbredde kan forekomme i forhold til skærmens skrifttype.
- Forhåndsvisningen bruger nedskalerede kopier (op til 2400 px, 1400 px på små touch-enheder). Ved meget høj zoom er livevisningen derfor mindre skarp end eksporten.
- Lige linjer i gitterlayouts (fx 2 × 2) er opbygget som et træ. Den gennemgående linje flytter hele rækken eller kolonnen, mens linjerne i de enkelte halvdele kan flyttes uafhængigt.
- WebP-filer får ikke PPI-metadata, fordi formatet ikke har et standardfelt til det.
