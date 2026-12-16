# Friminutt GP · Enspiller

**[Spill i nettleseren](https://hrafnir.github.io/friminutt-gp-solo/)**

Kjør skolecupen mot elleve robotførere. Hvert løp tar tre minutter. Velg **Start cup** for å konkurrere om sammenlagtseieren på alle tre banene, eller velg **Enkeltløp** for å kjøre én bane.

Bilen gir gass selv. Styr med ← og →, brems med ↓ og bruk ↑ for å få ekstra fart. Hold mellomrom i svingen og slipp når sladden er ladet. Shift skyver andre biler unna. Trykk Esc for pause.

Du styrer gjennom hver sving. Slipper du styretastene, holder bilen kursen. Når mer enn halve bilen er utenfor, faller den av. Etter to sekunder fortsetter den fra midten av veien der den kjørte ut.

Velg **Førersete** eller **Bak bilen** på startsiden og bruk C for å bytte mens du kjører. Du kan også [starte med førervisning](https://hrafnir.github.io/friminutt-gp-solo/?kamera=1).

Hver elev kjører sitt eget løp. Du trenger ingen konto, spillkode eller felles nettverk. Når siden er lastet, foregår alt i nettleseren. Spillet lagrer språkvalg og egne rekorder lokalt på enheten.

## Hopptrening

Velg **Hopptrening** for å prøve den største rampen i skolegården. Etter hver landing får du et nytt forsøk. Trykk R for å starte tilløpet på nytt. Prøv å lande ett triks, en dobbel og en kombinasjon av salto og rull.

1. Kjør opp den oransje rampen. Vent til du er i lufta.
2. Hold ↑ eller ↓ for salto forlengs eller baklengs. Q og E ruller bilen til venstre og høyre. Du styrer fortsatt med ← og →.
3. Slipp litt før 360° eller bruk mellomrom for å bremse rotasjonen. Du må selv vende hjulene ned. Førerkameraet viser bilen utenfra under triks.

Hver landing innen 40° fra oppreist er trygg, og innen 13° er den perfekt. Én rotasjon gir 1,2 sekunder boost, hver ekstra gir 0,85. En kombinasjon gir 0,65 ekstra, en perfekt landing gir 0,45 ekstra. Maksimum er fire sekunder. To halve rotasjoner på hver sin akse gir en halvskru. Ved krasj stopper bilen i 1,4 sekunder. Du kan også hoppe uten å trikse.

## Spill uten internett

[Last ned spillet som HTML](https://raw.githubusercontent.com/Hrafnir/friminutt-gp-solo/main/index.html) med «Lagre lenke som …» og åpne filen i en oppdatert nettleser. All grafikk, skrift og spillkode følger med i filen.

## Utvikling

Kjør `npm ci`, `npm test` og `npm run build` med en nyere versjon av Node.js. GitHub Pages viser `index.html` fra roten av grenen `main`. Kjør byggingen på nytt etter endringer i `src`.

Three.js brukes under MIT-lisensen. Barlow Condensed og DM Sans er lisensiert under SIL Open Font License. Lisensene er inkludert i HTML-filen.
