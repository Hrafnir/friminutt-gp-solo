# Friminutt GP · Enspiller

**[Spill i nettleseren](https://hrafnir.github.io/friminutt-gp-solo/)**

Kjør skolecupen mot elleve robotførere. Velg **Start cup** for å kjøre alle fire banene med henholdsvis 4, 3, 4 og 3 runder. Velg **Enkeltløp** for å velge bane og 1–9 runder. Tiden er et anslag. Først over målstreken etter siste runde vinner. Du får alltid kjøre ferdig, og personlige tidsrekorder lagres for hver kombinasjon av bane og rundetall.

Bilen gir gass selv. Styr med ← og →, brems med ↓ og bruk ↑ for å få ekstra fart. Hold mellomrom i svingen og slipp når sladden er ladet. Trykk Shift når Dytt lyser oransje. Trykk Esc for pause.

Du styrer gjennom hver sving. Slipper du styretastene, holder bilen kursen. Når mer enn halve bilen er utenfor, faller den av. Etter to sekunder fortsetter den fra midten av veien der den kjørte ut.

Velg **Førersete** eller **Bak bilen** på startsiden og bruk C for å bytte mens du kjører. Du kan også [starte med førervisning](https://hrafnir.github.io/friminutt-gp-solo/?kamera=1).

Hver elev kjører sitt eget løp. Du trenger ingen konto, spillkode eller felles nettverk. Når siden er lastet, foregår alt i nettleseren. Spillet lagrer språkvalg og egne rekorder lokalt på enheten.

## Boost og dytt

**Boost** og **Dytt** deler én måler med plass til 100. Alle starter med 35. Måleren fylles under kjøring, raskere ved sladd, i dragsuget bak andre og på turkise felt. Et landet triks gir både umiddelbar fart og mer på måleren.

- **Pil opp eller W** på bakken bruker 30 og gir 1,45 sekunder ekstra fart. Trykk én gang når knappen lyser turkis. I lufta gjør den samme tasten en forlengssalto.
- **Shift** dytter alle sårbare biler innen 14 meter unna. Knappen lyser oransje og viser antallet. Et treff koster 15 totalt og gir fem sekunder ventetid. Bom er gratis. Bilene er beskyttet de første to sekundene, i lufta, under quiz og ved retur etter uhell.
- Du kan også klikke på knappene. Bruk **Lyd på** for å dempe motor, vind og andre lydeffekter.

## Rektors kontor

Her kjører dere mellom kjempestore bøker, en kaffekopp og en skrivebordslampe. Seks hopp per runde gir to vanlige trikshopp, to boosthopp og to skrålandinger.

- **Turkis** betyr hull i banen. Sikt rett fram. Trykk **↑ eller W** når meldingen «Trykk ↑ nå!» vises før hoppet. Hvis måleren er tom, får du nok energi til én boost i tilløpet. Bommer du på hoppet, faller du i to sekunder og settes ned på den andre siden.
- **Lilla** betyr skrålanding. Hold **Q** for venstre eller **E** for høyre i omtrent et halvt sekund i lufta. Slipp når måleren viser grønt. Banen heller 45°. En landing inntil 24° fra vinkelen er trygg, og inntil 9° er perfekt. Feil vinkel gir 1,4 sekunder stopp.

## Hopptrening

Velg **Hopptrening** for å prøve den største rampen i skolegården. Etter hver landing får du et nytt forsøk. Trykk R for å starte tilløpet på nytt. Prøv å lande ett triks, en dobbel og en kombinasjon av salto og rull.

1. Kjør opp den oransje rampen. Vent til du er i lufta.
2. Hold ↑ eller ↓ for salto forlengs eller baklengs. Q og E ruller bilen til venstre og høyre. Du styrer fortsatt med ← og →.
3. Slipp litt før 360° eller bruk mellomrom for å bremse rotasjonen. Du må selv vende hjulene ned. Førerkameraet viser bilen utenfra under triks.

På vanlige hopp er en landing innen 40° fra oppreist trygg, og innen 13° er den perfekt. Én rotasjon gir 1,2 sekunder boost, hver ekstra gir 0,85. En kombinasjon gir 0,65 ekstra, en perfekt landing gir 0,45 ekstra. Maksimum er fire sekunder. To halve rotasjoner på hver sin akse gir en halvskru. Ved krasj stopper bilen i 1,4 sekunder. Du kan også hoppe uten å trikse.

## Spill uten internett

[Last ned spillet som HTML](https://raw.githubusercontent.com/Hrafnir/friminutt-gp-solo/main/index.html) med «Lagre lenke som …» og åpne filen i en oppdatert nettleser. All grafikk, skrift og spillkode følger med i filen.

## Utvikling

Kjør `npm ci`, `npm test` og `npm run build` med en nyere versjon av Node.js. GitHub Pages viser `index.html` fra roten av grenen `main`. Kjør byggingen på nytt etter endringer i `src`.

Three.js brukes under MIT-lisensen. Barlow Condensed og DM Sans er lisensiert under SIL Open Font License. Lisensene er inkludert i HTML-filen.
