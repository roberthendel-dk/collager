# Collage – komplet udviklingsprompt

## 1. Rolle og opgave

Du er senior frontendudvikler, softwarearkitekt, UX/UI-designer og specialist i digital billedbehandling, fotografi og grafiske produktionsværktøjer.

Du skal udvikle et komplet, selvstændigt grafisk produktionsværktøj med navnet **Collage**.

Værktøjet er primært målrettet fotografer, journalister og redaktionelle medarbejdere, der hurtigt skal producere professionelle billedcollager til:

- Digitale artikler.
- Printaviser.
- Magasiner.
- Sociale medier.
- Fotografiske præsentationer.
- Billedsammenligninger.
- Dokumentation.
- Hjemmesider.

Værktøjet skal være et hurtigt og fleksibelt alternativ til at åbne Photoshop, InDesign eller Canva for at sammensætte flere billeder.

Det skal være et specialiseret collageværktøj og ikke et generelt grafisk designprogram.

Hvis kildekoden til Grafisk Legeplads er vedlagt, skal den eksisterende collagefunktion udskilles og videreudvikles. Bevar alle relevante collagefunktioner.

Fjern alle funktioner, afhængigheder og brugerfladeelementer, der vedrører Tidslinje, Social, Seriestudio og andre moduler.

## 2. Navn og identitet

Værktøjets navn er:

**Collage**

Under navnet skal der diskret stå:

Udviklet af RH · Version 1.0

Versionsnummeret skal opdateres ved nye udgivelser.

Tidligere produktnavne som Grafisk Legeplads, Grafikstudio og Social Studio må ikke fremgå af brugerfladen.

## 3. Grundlæggende tekniske krav

- Standalone-webapp.
- Leveres som én selvstændig HTML-fil.
- HTML, CSS og JavaScript.
- Ingen nødvendig backend.
- Ingen abonnementer.
- Ingen betalingsløsninger.
- Ingen API-nøgler.
- Ingen brugerregistrering.
- Ingen nødvendige eksterne tjenester.
- Kan placeres på et almindeligt webhotel.
- Kan åbnes lokalt på en computer.
- Skal så vidt muligt fungere offline.
- Alle nødvendige biblioteker skal være inkluderet i HTML-filen.
- Alle billeder og projektdata behandles lokalt i browseren.
- Dansk brugerflade.
- Understøttelse af macOS og Windows.
- Responsivt design til desktop, tablet og mobil.
- Understøttelse af Chrome, Safari, Firefox og Edge.

Indsæt følgende i dokumentets head:

`<meta name="robots" content="noindex, nofollow">`

Vær opmærksom på, at noindex ikke er en adgangsbeskyttelse.

---

# Design og brugerflade

## 4. Visuel identitet

Designet skal være minimalistisk, professionelt, kompakt og gennemarbejdet.

Lad dig inspirere af:

- Adobe Lightroom Classic.
- Adobe Photoshop.
- Adobe InDesign.
- Figma.
- Apple Photos.
- Capture One.

Værktøjet skal ligne et professionelt fotografisk arbejdsredskab og ikke en typisk AI-genereret webapp.

Undgå:

- Overdreven brug af afrundede hjørner.
- Gradienter.
- Unødvendige kort.
- Store overskrifter.
- Overdreven brug af farver.
- Store dashboards uden praktisk funktion.
- Dekorative elementer.
- Overflødige forklaringer.
- Unødvendigt mange klik.

Prioritér:

- Kompakte kontrolpaneler.
- Elegant typografi.
- Diskrete skillelinjer.
- Neutrale farver.
- Tydelige ikoner.
- Effektiv udnyttelse af skærmpladsen.
- Direkte manipulation af billeder.
- Et stort centralt arbejdsområde.
- Grafiske miniaturevisninger af collagetyper.

Fotografierne skal være det dominerende visuelle element.

Understøt lys og mørk tilstand.

## 5. Arbejdsflade

Desktopversionen skal bestå af fire primære områder.

### Topmenu

- Collage.
- Versionsnummer.
- Nyt projekt.
- Åbn projekt.
- Gem projekt.
- Fortryd.
- Gentag.
- Format.
- Lys/mørk tilstand.
- Hjælp.
- Eksportér.

Topmenuen skal være kompakt.

### Venstre panel

Funktionerne skal placeres i følgende rækkefølge:

1. Billede i billede.
2. Billeder.
3. Traditionelle collager.
4. Skrå collager.
5. Før og efter.
6. Frit layout.
7. Grafiske elementer.
8. Egne skabeloner.

Billede i billede skal være foldet ud som standard og have en tydelig placering øverst.

Vis collagetyper som grafiske miniatureillustrationer frem for lange tekstlister.

### Centralt arbejdsområde

- Stor livevisning af collagen.
- Direkte redigering.
- Flytning af billeder.
- Skalering.
- Beskæring.
- Zoom.
- Tilpas til arbejdsområdet.
- Visning i 100 procent.
- Hjælpelinjer.
- Magnetisk placering.
- Fuldskærmsvisning.

Arbejdsområdet skal automatisk tilpasse sig skærmstørrelsen.

### Højre panel

Kontekstafhængige indstillinger for det valgte billede, den valgte ramme, skillelinje eller det valgte grafiske element.

Vis kun relevante indstillinger.

Sektionerne skal kunne foldes sammen.

Sidepanelerne skal kunne skjules individuelt.

Et lagpanel skal være tilgængeligt nederst i højre panel eller som en separat foldbar sektion.

## 6. Mobil og tablet

Værktøjet skal også kunne anvendes på en iPad og en mobiltelefon.

På mindre skærme skal sidepanelerne erstattes af sammenklappelige paneler eller skuffer.

Understøt:

- Touchbetjening.
- Flytning af billeder med fingeren.
- Skalering.
- Knibebevægelser til zoom.
- Valg af collagelayout.
- Beskæring.
- Billede i billede.
- Eksport.

Det centrale arbejdsområde skal have førsteprioritet.

---

# Collagetyper

## 7. Traditionelle collager

Inkluder som minimum følgende layouts:

### To billeder

- To billeder ved siden af hinanden.
- To billeder over hinanden.
- Stort billede til venstre.
- Stort billede til højre.
- Stort billede øverst.
- Stort billede nederst.

### Tre billeder

- Tre lige store billeder ved siden af hinanden.
- Tre lige store billeder over hinanden.
- Ét stort og to mindre billeder.
- Ét stort billede øverst og to mindre nederst.
- Ét stort billede nederst og to mindre øverst.

### Fire billeder

- Klassisk 2 × 2.
- Ét stort og tre mindre billeder.
- Fire billeder i en vandret stribe.
- Fire billeder i en lodret stribe.
- Asymmetriske layouts.

### Flere billeder

- 3 × 3.
- 4 × 4.
- Redaktionelle mosaikker.
- Vandrette billedstriber.
- Lodrette billedstriber.
- Asymmetriske billedgitre.
- Hovedbillede med flere detaljebilleder.
- Frit defineret gitter.
- Automatisk layout.

Inkluder desuden mulighed for at arbejde med ét enkelt hovedbillede, eksempelvis som grundlag for billede i billede.

Brugeren skal kunne ændre layout uden at importere billederne på ny.

Værktøjet skal kunne foreslå relevante layouts ud fra antallet af importerede billeder.

## 8. Skrå collager

Skrå collager skal være en selvstændig kategori.

Understøt:

- To billeder med skrå lodret opdeling.
- To billeder med skrå vandret opdeling.
- Tre billeder med skrå skillelinjer.
- Fire billeder med skrå skillelinjer.
- Parallelle skrå skillelinjer.
- Individuelt vinklede skillelinjer.
- Asymmetriske diagonale layouts.
- Diagonal før/efter-visning.
- Kombinationer af lige og skrå skillelinjer.

Brugeren skal kunne ændre:

- Hældning.
- Placering.
- Startpunkt.
- Slutpunkt.
- Billedafstand.
- Linjetykkelse.
- Linjefarve.
- Linjens opacitet.
- Linjestil.

Skillelinjerne skal kunne ændres direkte på arbejdsfladen ved at trække i deres endepunkter.

Det skal også være muligt at angive linjens placering og vinkel numerisk.

Billedernes masker skal automatisk følge skillelinjerne.

Undgå utilsigtede mellemrum, overlap og synlige fejl i billedmaskerne.

Arkitekturen skal forberedes til krydsende linjer og linjer med fælles knudepunkter.

## 9. Justerbare collagelayouts

Færdige collagelayouts skal alene fungere som udgangspunkt.

Brugeren skal efterfølgende kunne:

- Ændre størrelsen på de enkelte billedfelter.
- Flytte vandrette skillelinjer.
- Flytte lodrette skillelinjer.
- Flytte skrå skillelinjer.
- Ændre billedernes indbyrdes proportioner.
- Tilføje billedfelter.
- Fjerne billedfelter.
- Bytte om på billeder.

Når et billedfelt ændrer størrelse, skal de tilstødende felter tilpasse sig, hvor layoutet kræver det.

Brugeren skal ikke være låst til foruddefinerede skabeloner.

---

# Import og billedhåndtering

## 10. Import af billeder

Understøt:

- Drag and drop.
- Filvælger.
- Import af flere billeder samtidigt.
- Indsættelse fra udklipsholderen, hvor browseren understøtter det.

Understøt som minimum:

- JPEG.
- PNG.
- WebP.

Understøt desuden TIFF og HEIC, hvor browseren eller en lokalt inkluderet dekoder understøtter det.

Håndter EXIF-orientering korrekt.

Originalbillederne skal bevares uændret.

Værktøjet må aldrig automatisk reducere originalbilledernes opløsning ved import.

Forhåndsvisningen må anvende mindre billedversioner af hensyn til ydeevnen. Eksporten skal altid tage udgangspunkt i originalfilerne.

## 11. Billedbibliotek

Alle importerede billeder skal fremgå af et kompakt billedbibliotek med miniaturevisninger.

Vis efter behov:

- Filnavn.
- Originale pixelmål.
- Filtype.
- Om billedet allerede er anvendt.
- Antal placeringer i collagen.
- Fotokreditering, hvis den findes.

Brugeren skal kunne:

- Trække billeder ind i collagen.
- Anvende samme billede flere gange.
- Udskifte billeder.
- Fjerne ubrugte billeder.
- Sortere billeder.
- Importere flere billeder under arbejdet.

Det skal være tydeligt, hvilke billeder der endnu ikke er anvendt.

Ved skift af layout skal importerede billeder bevares i billedbiblioteket.

## 12. Individuel billedredigering

For hvert billede skal brugeren kunne:

- Flytte billedet inden for rammen.
- Zoome ind og ud.
- Beskære.
- Rotere.
- Spejlvende vandret.
- Spejlvende lodret.
- Udskifte billedet.
- Nulstille beskæringen.
- Ændre billedrammens størrelse.
- Bytte placering med et andet billede.
- Vælge mellem udfyldning og tilpasning.

Billeder skal kunne flyttes mellem felterne med drag and drop.

Tilføj enkle, ikke-destruktive billedjusteringer:

- Lysstyrke.
- Kontrast.
- Mætning.
- Sort-hvid.

Værktøjet skal ikke forsøge at erstatte Lightroom eller Photoshop som billedredigeringsprogram.

Originalbilledet må aldrig overskrives.

## 13. Beskæring og billedplacering

Skeln tydeligt mellem:

- Flytning af hele billedrammen.
- Flytning af fotografiet inden for billedrammen.

Brugeren skal kunne dobbeltklikke på et billede for at aktivere beskæringstilstanden.

Vis indstillinger for:

- Zoom.
- Vandret fokus.
- Lodret fokus.
- Rotation.
- Udfyldning.
- Tilpasning.
- Nulstilling.

Ved skift af layout skal den eksisterende beskæring og billedets fokus så vidt muligt bevares.

---

# Billede i billede

## 14. Grundlæggende funktion

Billede i billede er en af værktøjets vigtigste funktioner.

Funktionen skal ligge øverst i venstre panel og må ikke gemme sig blandt traditionelle collagelayouts.

Vis en tydelig knap:

**+ Billede i billede**

Brugeren skal kunne placere et eller flere billeder oven på:

- Et enkelt hovedbillede.
- En traditionel collage.
- En skrå collage.
- Andre indsatte billeder.
- En ensfarvet baggrund.
- En transparent baggrund.

Hvert indsat billede skal fungere som et selvstændigt grafisk lag.

Brugeren skal kunne anvende et eksisterende importeret billede eller importere et nyt.

## 15. Skabeloner til billede i billede

Inkluder følgende skabeloner:

- Hovedbillede med lille billede nederst til højre.
- Hovedbillede med lille billede nederst til venstre.
- Hovedbillede med lille billede øverst til højre.
- Hovedbillede med lille billede øverst til venstre.
- Hovedbillede med centreret billede.
- Hovedbillede med cirkulært billede.
- Hovedbillede med to mindre billeder.
- Hovedbillede med tre mindre billeder.
- Hovedbillede med forstørret detalje.
- Overlappende billeder.
- Skrå collage med indsat billede.
- Frit layout med overlappende billedlag.

Vis skabelonerne med grafiske miniatureillustrationer.

Skabelonerne skal kunne tilpasses frit efter valg.

## 16. Former og billedmasker

Understøt følgende former:

- Rektangel.
- Kvadrat.
- Cirkel.
- Ellipse.
- Afrundet rektangel.
- Trekant.
- Parallelogram.
- Sekskant.

Billedet skal automatisk beskæres inden for formen.

Brugeren skal kunne ændre formen uden at miste billedet eller dets øvrige indstillinger.

## 17. Placering og størrelse

Indsatte billeder skal kunne:

- Flyttes frit.
- Skaleres.
- Roteres.
- Duplikeres.
- Udskiftes.
- Slettes.
- Låses.
- Skjules.
- Flyttes frem og tilbage i lagrækkefølgen.

Understøt præcis indtastning af:

- X-position.
- Y-position.
- Bredde.
- Højde.
- Rotation.

Brugeren skal kunne låse billedets proportioner.

Vis hurtige placeringsmuligheder:

- Øverst til venstre.
- Øverst i midten.
- Øverst til højre.
- Midt til venstre.
- Centreret.
- Midt til højre.
- Nederst til venstre.
- Nederst i midten.
- Nederst til højre.

Implementer hjælpelinjer og magnetisk placering ved kanter, midterlinjer og andre elementer.

## 18. Billedkanter og skygger

For hvert indsat billede skal brugeren individuelt kunne definere:

- Kantfarve.
- Kanttykkelse.
- Kantens opacitet.
- Hjørneradius.
- Billedets opacitet.
- Skygge.
- Skyggens farve.
- Skyggens afstand.
- Skyggens sløring.
- Skyggens opacitet.

Kanttykkelsen skal kunne indstilles til 0.

Skygge skal være slået fra som standard.

Farver skal kunne vælges med en farvevælger eller indtastes som HEX-værdi.

## 19. Forstørrede detaljebilleder

Brugeren skal kunne anvende samme fotografi som både hovedbillede og indsat detaljebillede.

Det skal eksempelvis være muligt at:

- Fremhæve en detalje i et større fotografi.
- Vise et forstørret udsnit.
- Placere detaljen i en cirkulær billedramme.
- Justere detaljens forstørrelse.
- Ændre detaljens fokus.

Funktionen skal kunne anvendes til fotografisk og journalistisk dokumentation.

---

# Skillelinjer og rammer

## 20. Skillelinjer

Skillelinjer skal have selvstændige grafiske egenskaber.

Brugeren skal kunne definere:

- Linjetykkelse.
- Linjefarve.
- Linjens opacitet.
- Linjestil.
- Placering.
- Hældning.
- Startpunkt.
- Slutpunkt.

Understøt følgende linjestile:

- Fuld linje.
- Stiplet linje.
- Prikket linje.

Fuld linje er standard.

Tykkelsen skal kunne angives i pixels eller millimeter afhængigt af projektets format.

Skrå linjer skal have en ensartet visuel tykkelse.

Linjetykkelsen skal kunne sættes til 0.

## 21. Fælles og individuelle linjeindstillinger

Brugeren skal kunne vælge mellem:

### Fælles indstillinger

Alle skillelinjer anvender samme:

- Farve.
- Tykkelse.
- Opacitet.
- Linjestil.

### Individuelle indstillinger

Hver enkelt skillelinje kan tilpasses uafhængigt af de øvrige.

Når brugeren vælger en skillelinje, skal dens egenskaber vises i højre panel.

Tilføj en funktion til at anvende den valgte linjes indstillinger på alle øvrige skillelinjer.

## 22. Billedafstand, skillelinjer og billedkanter

Skeln tydeligt mellem tre forskellige egenskaber.

**Billedafstand**

Det tomme mellemrum mellem billederne, hvor baggrunden kan ses.

**Skillelinje**

En selvstændig grafisk linje mellem billederne.

**Billedkant**

En individuel ramme omkring et billede.

De tre egenskaber skal kunne anvendes uafhængigt af hinanden.

Det skal blandt andet være muligt at lave:

- Collager helt uden afstand eller kanter.
- Collager med hvide skillelinjer.
- Collager med sorte skillelinjer.
- Collager med farvede skillelinjer.
- Collager med transparente mellemrum.
- Collager med forskellige linjefarver.
- Collager med individuelle billedkanter.

Undgå dobbelte kanter og utilsigtet ekstra linjetykkelse.

## 23. Collagens øvrige udseende

Brugeren skal kunne ændre:

- Ydre margen.
- Baggrundsfarve.
- Transparent baggrund.
- Hjørneradius.
- Billedafstand.
- Billedrammer.
- Proportioner.
- Samlet størrelse.

Indstillingerne skal opdateres direkte i livevisningen.

---

# Før og efter

## 24. Billedsammenligning

Før og efter skal være en selvstændig kategori.

Funktionen skal blandt andet kunne anvendes til:

- Uredigeret og redigeret fotografi.
- Før og efter en renovering.
- Historiske og nutidige fotografier.
- Dokumentation af forandringer.
- Sammenligning af forskellige billedbehandlinger.

Inkluder følgende layouts:

- Før og efter ved siden af hinanden.
- Før og efter over hinanden.
- Lodret opdeling af overlappende billeder.
- Vandret opdeling af overlappende billeder.
- Diagonal opdeling af overlappende billeder.

Brugeren skal kunne flytte opdelingen direkte på arbejdsfladen.

Tilføj mulighed for synkroniseret zoom og billedplacering, så to versioner af samme fotografi kan sammenlignes præcist.

Brugeren skal selv kunne vælge, om billederne skal have mærkater.

Standardmærkater:

- Før.
- Efter.

Mærkaterne skal kunne ændres, eksempelvis til:

- Original.
- Redigeret.
- 1995.
- 2027.
- Dengang.
- Nu.

Mærkaternes placering, størrelse, farve, typografi og baggrund skal kunne ændres.

---

# Frit layout og grafiske elementer

## 25. Frit layout

Brugeren skal kunne oprette en tom collage uden et foruddefineret layout.

Billeder skal kunne placeres frit på arbejdsfladen.

Understøt:

- Overlappende billeder.
- Individuel billedrotation.
- Forskellige billedstørrelser.
- Forskellige billedformer.
- Individuelle billedkanter.
- Skygger.
- Transparent baggrund.
- Lagstyring.

Det skal eksempelvis være muligt at lave en collage, der minder om en samling fotografier placeret på et bord.

## 26. Tekst og grafiske elementer

Brugeren skal kunne tilføje enkle grafiske elementer, som understøtter collagen.

Understøt:

- Overskrift.
- Underoverskrift.
- Billedtekst.
- Fotokreditering.
- Nummerering.
- Logo.
- Vandmærke.
- Fritekst.
- Linjer.
- Rektangler.
- Cirkler.
- Simple grafiske former.

Elementerne skal kunne placeres frit.

Tekstindstillinger:

- Skrifttype.
- Skriftstørrelse.
- Skriftvægt.
- Farve.
- Linjeafstand.
- Justering.
- Baggrund.

Funktionerne skal understøtte collageproduktion og må ikke udvikle sig til et selvstændigt designprogram.

## 27. Lagstyring

Implementer et samlet lagpanel.

Lagpanelet skal kunne vise:

- Hovedbilleder.
- Indsatte billeder.
- Tekstfelter.
- Logoer.
- Vandmærker.
- Grafiske former.
- Skillelinjer.

Elementer skal, hvor det er relevant, kunne:

- Vælges.
- Skjules.
- Låses.
- Omdøbes.
- Duplikeres.
- Slettes.
- Flyttes i lagrækkefølgen.

Elementer, der er bundet til et bestemt layout, skal bevare deres nødvendige geometriske relationer.

Det valgte lag skal fremhæves på arbejdsfladen.

---

# Formater og dimensioner

## 28. Standardformater

Understøt som minimum:

- 1:1.
- 4:5.
- 5:4.
- 9:16.
- 16:9.
- 3:2.
- 2:3.
- 4:3.
- 3:4.
- 21:9.
- A3.
- A4.
- A5.
- Brugerdefinerede pixelmål.
- Brugerdefinerede printmål i millimeter.

Understøt både vandret og lodret orientering.

Brugeren skal kunne gemme egne formater, eksempelvis en avis' spaltebredder.

Ved ændring af format skal billeder, lag og øvrige indstillinger bevares.

## 29. Automatisk størrelse

Tilføj en funktion med navnet **Original opløsning**.

Funktionen skal beregne et hensigtsmæssigt eksportformat ud fra:

- Originalbilledernes pixelmål.
- De enkelte billedfelters størrelse.
- Billedernes beskæring.
- Collagens proportioner.
- Billedernes placering.

Formålet er at udnytte originalbilledernes opløsning bedst muligt uden unødvendig opskalering.

Vis eventuelle billedfelter, hvor opløsningen begrænser den samlede kvalitet.

Brugeren skal fortsat kunne vælge en højere eller lavere eksportopløsning manuelt.

---

# Eksport

## 30. Eksport i maksimal opløsning

Eksporten er en af værktøjets vigtigste funktioner.

Collagen må aldrig blot eksporteres som et screenshot af brugerfladen.

Grafikken skal renderes på ny i den ønskede eksportopløsning.

Originalbillederne skal anvendes.

Understøt:

- JPEG.
- PNG.
- WebP.
- PDF.
- SVG.

Eksporten skal visuelt stemme overens med arbejdsfladen.

Skillelinjer, billedkanter, tekst og grafiske elementer skal skaleres proportionalt.

Hjælpelinjer, markeringsrammer og redigeringshåndtag må aldrig fremgå af eksporten.

## 31. Eksportindstillinger

Understøt:

- Original opløsning.
- Brugerdefineret bredde.
- Brugerdefineret højde.
- 2K.
- 4K.
- 8K, hvor browserens ressourcer tillader det.
- Skalering på 1×.
- Skalering på 2×.
- Skalering på 3×.
- Skalering på 4×.
- JPEG-kvalitet.
- WebP-kvalitet.
- Transparent baggrund.
- Filnavn.
- 72 PPI.
- 150 PPI.
- 300 PPI.
- 600 PPI.

Ved print skal pixelmål beregnes ud fra de fysiske dimensioner og den ønskede opløsning.

Indlejr den valgte opløsning i filens metadata, hvor filformatet understøtter det.

JPEG-eksport skal erstatte transparent baggrund med den valgte baggrundsfarve.

Vis de endelige pixelmål inden eksport.

## 32. Eksportdialog

Eksportdialogen skal være enkel og professionel.

Vis:

- Miniaturevisning.
- Filformat.
- Filnavn.
- Dimensioner.
- Opløsning.
- Fysiske printmål.
- Kvalitet.
- Baggrund.
- Estimeret filstørrelse, hvor det er muligt.
- Eventuelle kvalitetsadvarsler.

Tilføj hurtige eksportindstillinger:

- Maksimal kvalitet.
- Print.
- Web.
- Sociale medier.
- Transparent PNG.
- Brugerdefineret.

Brugeren skal kunne gemme egne eksportindstillinger.

Eksport må ikke være begrænset til typiske webformater eller størrelser på eksempelvis 1080 pixels.

## 33. Kvalitetskontrol

Vis:

- Samlede pixelmål.
- Fysiske printmål.
- Valgt PPI.
- Effektiv billedopløsning efter beskæring.
- Om billeder opskaleres.
- Om billedernes opløsning er tilstrækkelig til print.

Advar ved utilstrækkelig billedopløsning.

Brugeren skal fortsat kunne eksportere efter en advarsel.

Opskalering må ikke præsenteres som en reel forbedring af billedets detaljegrad.

Implementer effektiv hukommelseshåndtering.

Tag højde for browserens maksimale canvasdimensioner.

Anvend som udgangspunkt en sikkerhedsgrænse på 120 megapixels, men håndhæv også lavere grænser, hvis den konkrete browsers ressourcer kræver det.

Højere opløsninger må kun tilbydes, hvis eksportmotoren understøtter dem på en robust og testet måde.

## 34. Printtilstand

Understøt:

- Bredde i millimeter.
- Højde i millimeter.
- Spaltebredde.
- Opløsning.
- Margener.
- Beskæringstillæg.
- Skæremærker.
- Farve.
- Gråtoner.

PDF skal så vidt muligt bevare tekst, linjer og grafiske former som vektorer.

Billeder skal indlejres i høj kvalitet.

SVG skal bevare vektorelementer og indlejrede billeder, så filen ikke er afhængig af lokale billedstier.

RGB er standard.

CMYK og PDF/X må kun tilbydes, hvis korrekt farvestyring og valideret eksport er implementeret.

Indlejring af egne skrifttyper i PDF er en ønsket videreudvikling.

## 35. Kopiering til udklipsholder

Tilføj mulighed for at kopiere den færdige collage til udklipsholderen, hvor browseren understøtter det.

Brugeren skal derefter kunne indsætte collagen direkte i andre programmer.

Funktionen må ikke erstatte almindelig fileksport.

---

# Projekter og skabeloner

## 36. Projekthåndtering

Brugeren skal kunne:

- Oprette nyt projekt.
- Gemme projekt.
- Åbne eksisterende projekt.
- Duplikere projekt.
- Genbruge tidligere projekter.
- Gemme egne collageskabeloner.
- Gemme egne formater.
- Gemme egne eksportindstillinger.
- Fortryde.
- Gentage.

En projektfil skal kunne indeholde:

- Originalbilleder.
- Billedreferencer.
- Layoutindstillinger.
- Billedmasker.
- Beskæringer.
- Skillelinjer.
- Billede i billede.
- Lag.
- Tekster.
- Grafiske elementer.
- Eksportindstillinger.

Projektfilen skal kunne åbnes på en anden computer uden adgang til den oprindelige computers billedmapper, når originalbillederne er inkluderet.

Undersøg, om collageprojekter fra Grafisk Legeplads kan importeres. Implementer kompatibilitet, hvis den eksisterende projektstruktur gør det muligt.

## 37. Automatisk lagring

Anvend lokal browserlagring og IndexedDB, hvor det er relevant.

Igangværende arbejde skal så vidt muligt automatisk gendannes ved genåbning.

Vis diskret:

- Gemt.
- Ikke gemt.
- Gemmer.

Advar, hvis browserens lokale lager er utilgængeligt eller fyldt.

Gør det tydeligt, at automatisk browserlagring ikke erstatter en gemt projektfil.

## 38. Egne skabeloner

Brugeren skal kunne gemme en collage som en genanvendelig skabelon.

En skabelon skal kunne bevare:

- Format.
- Billedfelternes placering.
- Billedfelternes størrelse.
- Billedmasker.
- Skillelinjer.
- Linjetykkelser.
- Linjefarver.
- Billedafstand.
- Margener.
- Billedrammer.
- Billede i billede.
- Tekstplaceringer.
- Grafiske elementer.
- Eksportindstillinger.

Brugeren skal kunne vælge, om skabelonen også skal indeholde de aktuelle fotografier.

Skabeloner skal vises med miniaturevisninger.

Understøt:

- Omdøbning.
- Duplikering.
- Sletning.
- Favoritter.
- Import.
- Eksport.

## 39. Tastaturgenveje

Understøt som minimum:

- Cmd/Ctrl + Z: Fortryd.
- Cmd/Ctrl + Shift + Z: Gentag.
- Cmd/Ctrl + S: Gem projekt.
- Cmd/Ctrl + O: Åbn projekt.
- Cmd/Ctrl + D: Dupliker valgt element.
- Delete/Backspace: Slet valgt element.
- Escape: Fjern markering eller afslut redigering.
- Piletaster: Flyt valgt element.
- Shift + piletaster: Flyt valgt element i større trin.

Genvejene må ikke skabe konflikter med almindelig tekstredigering.

Vis en samlet oversigt over tastaturgenveje under Hjælp.

---

# Redaktionel integritet

## 40. Fotografisk troværdighed

Værktøjet skal være egnet til journalistisk brug.

Det må ikke automatisk ændre fotografiernes journalistiske indhold.

Der må ikke foretages:

- Generativ udfyldning.
- Automatisk fjernelse af personer.
- Automatisk fjernelse af objekter.
- Generering af nyt fotografisk indhold.
- AI-baseret manipulation af billedmotiver.

Originalbillederne skal bevares.

Fotokreditering og kildeangivelse skal være lette at tilføje.

Fotografisk komposition, almindelig beskæring og enkle ikke-destruktive billedjusteringer er tilladt.

---

# Teknisk kvalitet

## 41. Udviklingsprincipper

Værktøjet skal være et reelt produktionsredskab og ikke en visuel prototype.

Alle synlige knapper skal fungere.

Implementer:

- Ikke-destruktiv billedredigering.
- Robust rendering.
- Effektiv hukommelseshåndtering.
- Præcise billedmasker.
- Ensartet rendering.
- Fejlhåndtering.
- Lokal lagring.
- Responsivt design.
- Tilgængelige kontrolpaneler.
- Præcis eksport.
- Sikker behandling af importerede projektfiler.

Anvend Canvas API, SVG, OffscreenCanvas og relevante lokalt inkluderede open source-biblioteker, hvor det er hensigtsmæssigt.

Anvend fallback-løsninger, hvor browseren ikke understøtter en bestemt teknologi.

Undgå unødvendige frameworks og eksterne afhængigheder.

Bevar relevante licensoplysninger for inkluderede biblioteker.

## 42. Renderingsmotor

Anvend en fælles, struktureret datamodel for collagen.

Adskil:

- Projektdata.
- Originalbilleder.
- Layoutgeometri.
- Billedtransformationer.
- Billedmasker.
- Lag.
- Forhåndsvisning.
- Eksport.

Forhåndsvisning og eksport skal anvende samme geometriske principper og transformationsdata.

Anvend om muligt en fælles renderingsmotor, så der ikke opstår forskelle mellem den viste collage og den eksporterede fil.

Store fotografier skal kunne håndteres uden unødvendig kopiering af billeddata i hukommelsen.

## 43. Fejlhåndtering

Vis forståelige fejlmeddelelser ved:

- Ugyldige billedfiler.
- Ikke-understøttede filformater.
- Beskadigede projektfiler.
- Manglende billeder.
- Utilstrækkelig hukommelse.
- For store eksportdimensioner.
- Manglende adgang til lokal lagring.
- Manglende browserunderstøttelse.
- Mislykket eksport.

Værktøjet må ikke vise en funktion som gennemført, hvis den reelt er mislykkedes.

Igangværende arbejde skal så vidt muligt bevares ved fejl.

---

# Fremtidig udvikling

## 44. Ønskede videreudviklinger

Arkitekturen skal forberedes til følgende funktioner:

- Buede skillelinjer.
- Frit krydsende skillelinjer.
- Linjer med fælles knudepunkter.
- Avancerede billedmasker.
- Automatisk collage baseret på billedernes proportioner.
- Mere avanceret magnetisk placering.
- Automatisk nummerering.
- Automatisk fotokreditering fra billedmetadata.
- Eksport til flere formater samtidigt.
- Masseproduktion af collager baseret på samme skabelon.
- Import af egne skrifttyper.
- Logobibliotek.
- Interaktiv før/efter-visning til hjemmesider.

Disse funktioner er ønskede videreudviklinger og skal ikke præsenteres som færdige, medmindre de faktisk er implementeret.

Værktøjet skal fortsat være et specialiseret collageværktøj.

Der skal ikke tilføjes tidslinjer, sociale medier-generatorer, diagrammer, kort, AI-chat eller andre selvstændige moduler.

---

# Test og leverance

## 45. Funktionstest

Test som minimum:

### Billeder

- Import af flere højopløselige billeder.
- Korrekt EXIF-orientering.
- Beskæring.
- Zoom.
- Rotation.
- Spejlvending.
- Udskiftning.
- Flytning mellem billedfelter.

### Collagelayouts

- Traditionelle collager.
- Asymmetriske collager.
- Skrå collager.
- Frit layout.
- Før og efter.
- Skift af layout uden tab af importerede billeder.
- Ændring af skillelinjernes placering.

### Skillelinjer

- Individuelle linjefarver.
- Individuelle linjetykkelser.
- Linjetykkelse på 0.
- Stiplede linjer.
- Prikkede linjer.
- Transparente mellemrum.
- Ensartet tykkelse ved skrå linjer.

### Billede i billede

- Cirkulært billede i billede.
- Rektangulært billede i billede.
- Flere overlappende billeder.
- Ændring af billedform.
- Rotation.
- Individuel beskæring.
- Skalering.
- Lagstyring.
- Billedkanter.
- Skygger.
- Magnetisk placering.

### Projekthåndtering

- Gem og genåbn projekt.
- Automatisk lagring.
- Gendannelse af projekt.
- Egne skabeloner.
- Fortryd og gentag.
- Import af kompatible ældre projekter.

### Eksport

- JPEG.
- PNG.
- WebP.
- SVG.
- PDF.
- Transparent baggrund.
- Brugerdefinerede pixelmål.
- Printmål i millimeter.
- 300 PPI.
- Original opløsning.
- 4K.
- 8K, hvor browseren understøtter det.
- Store fotografiske projekter.
- Overensstemmelse mellem forhåndsvisning og eksport.

### Platforme

- Desktop.
- Tablet.
- Mobil.
- Chrome.
- Safari.
- Firefox.
- Edge.

Angiv tydeligt, hvilke tests der faktisk er gennemført, og hvilke der ikke har været mulige.

## 46. Leverance

Lever den komplette webapp som én selvstændig HTML-fil.

Anvend et versionsbaseret filnavn:

`collage-v1.0.html`

Lever ikke pseudokode, ufuldstændige kodeeksempler eller en mockup som erstatning for den fungerende webapp.

Beskriv afslutningsvis:

- Implementerede funktioner.
- Gennemførte ændringer.
- Udførte tests.
- Eventuelle begrænsninger.
- Kompatibilitet med tidligere collageprojekter.

Prioritér i følgende rækkefølge:

1. Eksportkvalitet.
2. Bevarelse af originalbilledernes kvalitet.
3. Stabilitet.
4. Brugervenlighed.
5. Fleksible collagelayouts.
6. Professionelt design.
7. Hastighed.
8. Yderligere funktioner.

Det færdige værktøj skal opleves som et specialiseret, professionelt fotografisk produktionsredskab, der gør det muligt at lave selv avancerede collager på få minutter.