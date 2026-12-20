# Ændringslog

## 1.0 – 2. december 2026

Første udgave af Collage som selvstændigt værktøj.

### Udgangspunkt
- Kildekoden til Grafisk Legeplads var ikke vedlagt, og repoet var tomt. Collage er derfor bygget fra bunden efter `KRAVSPEC.md`. Der er ingen rester af Tidslinje, Social, Seriestudio eller andre moduler, og gamle produktnavne står ingen steder i brugerfladen.

### Implementeret
- **Fælles renderingsmotor.** En displayliste med tre backends: canvas (til livevisning og rastereksport), SVG og PDF. Livevisning og eksport bruger samme geometri og transformationsdata.
- **Layoutmotor med split-træ.** Hver linje er defineret ved et start- og et slutpunkt, og lige linjer er specialtilfælde af skrå. Felterne er konvekse polygoner. Billedafstanden trækkes ind vinkelret på hver kant, så den er ens ved skrå linjer.
- Proportional tilpasning af nabofelter, når en linje flyttes. Ugyldige flytninger, der ville give for små felter, afvises.
- 45 layouts, frit gitter, automatisk layout og frit layout.
- Billede i billede med 12 skabeloner, 8 masker, kant, skygge, rotation, lås, skjul og lagrækkefølge.
- Beskæringstilstand (dobbeltklik), drag and drop mellem felter, fra biblioteket og af filer, indsættelse fra udklipsholderen og EXIF-orientering.
- Ikke-destruktive justeringer. Hvor browseren ikke har canvas-filtre, bruges samme formler pixel for pixel.
- Før og efter med overlappende opdeling (lodret, vandret og diagonal), synkroniseret zoom og redigerbare mærkater.
- **Eksport** i JPEG, PNG, WebP, PDF og SVG:
  - PPI-metadata i JPEG (JFIF) og PNG (pHYs).
  - Printtilstand med beskæringstillæg, skæremærker, TrimBox/BleedBox og gråtoner.
  - Sikkerhedsgrænse på 120 megapixel og 32.767 px pr. side. Lærredet testes, inden der renderes.
  - Original opløsning: største størrelse, hvor intet billede opskaleres.
- **Projektfil (`.collage`):** en binær container med JSON-header og originalblobs. Ved indlæsning valideres og renses alle felter.
- Automatisk lagring i IndexedDB med statusvisning og advarsel, hvis lageret er utilgængeligt eller fyldt.
- Egne skabeloner (med eller uden fotos) med favoritter, omdøbning, duplikering, sletning, import og eksport. Egne formater og egne eksportindstillinger gemmes i localStorage.
- Fortryd og gentag, tastaturgenveje, lys og mørk tilstand, fuldskærm, Hjælp, responsivt design med skuffer, touch og knibebevægelser.

### Tilføjet efter første udgave
- Buede skillelinjer (billedmaskerne følger buen, også med billedafstand) og buet grafisk linje.
- Forstørret detalje, der peger på et sted i billedet, med markering og forbindelseslinje.
- Ny collagetype rydder de gamle lag.
- Gem spørger om projektnavn første gang.
- Tegnet ring (tuschring) som detaljemarkering og som grafisk element; rød som standard med hurtigvalg af farve.
- Tegnet pil i samme tuschstil som ringen, med bue og vend retning.
- Favicon og ikon til hjemmeskærmen.
- Rettet: streger i PDF-eksporten blev for tynde ved andre størrelser end 72 PPI × 1 (stregtykkelsen blev skaleret to gange).
- På iPhone/iPad/Android kan eksporterede billeder gemmes direkte i Fotos via delingsmenuen.
- Billeder ligger nu øverst i venstre panel og Billede i billede lige under (afviger bevidst fra kravspecifikationens rækkefølge).

### Ikke implementeret (forberedt i arkitekturen)
- Frit krydsende skillelinjer og linjer med fælles knudepunkter. Maskemotoren arbejder allerede med vilkårlige konvekse polygoner og linjer gennem to punkter. Træet skal erstattes af en planar graf for at understøtte det.
- Import af egne skrifttyper og indlejring af egne skrifttyper i PDF. PDF bruger i dag standardfonte: Helvetica, Times og Courier.
- CMYK og PDF/X tilbydes ikke, fordi farvestyringen ikke er valideret.
- Import af Grafisk Legeplads-projekter (se TESTRAPPORT.md).
