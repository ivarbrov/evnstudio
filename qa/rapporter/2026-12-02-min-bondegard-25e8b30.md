# EVN Game QA: Min Bondegård (min-bondegard) 0.43.0
Grunnlag: agent 2.2 (utkast), standard 1.2 utkast / gjeldende 1.1 (119ac87f3b1a36769c7e1339cc640fe3c895880f), commit 25e8b3044cc87b2d312f6475199ff846b6f87207
Testkvittering: evn1 commit=25e8b3044cc87b2d312f6475199ff846b6f87207 tester=a51af2d2d2c4 arbeidstre=rent statisk=ok royk=ok statistikk=ikke-innfort ui=ikke-innfort ecoins=ok
Nivå: full – versjonen foreslås publisert. 0.40–0.43 har ny logikk (nivå 23–25, `krever2`, byggegrense og rutenett for Frukthagen) og ny kode for julekalenderen. Oppdraget oppgir ingen standardversjon, så jeg har brukt den samme som i forrige kontroll.
Testet: Lokalt på 127.0.0.1:8798 med `/home/claude/wt-040` som rot (25e8b30, rent). Nettleseren var Chrome headless (`/usr/bin/google-chrome`, SwiftShader), styrt over DevTools-protokollen.
- **Metode:** Klikk, tastetrykk og berøring var syntetiske. Testtilstanden ble satt opp med `window.__spill` og spillets globale funksjoner, i egne midlertidige profiler.
- **Størrelser:** 1280×800 med mus. 375×812, 740×360, 320×568 og 568×320 med emulert berøring.
- **Skript:** Skriptene fra forrige kontroll ble kopiert til `/tmp/qa-mb430/skript/`, og bare port og stier ble endret. Jeg kjørte a1–a4, a5b, a6–a9, a7b, a8b, a10 (med `--disable-3d-apis`), a11, a11b og a12. Nye skript:
  - a13 og a13b: julekalenderen.
  - a14: nivå 23–25 og Frukthagen.
  - a15: 3D-kollisjon, rulling i kortet og fokus i pausekortet.
- **Automatiske tester:**
  - `test/kjor.mjs`: 99 ok, 0 feil, 0 varsel, 2 ikke innført (exit 0).
  - `logikk.test.mjs`: 210 ok, 0 feil.
  - `sim-jul.mjs` og `sim.mjs`: exit 0.
- **Forrige versjon:** Lagringen fra 0.15.11, nivå 10.
- **Datoen var ekte 2.12.2026.** Testene for november (a4) havnet derfor i desember.

## Oppfylte krav
- **F1:**
  - **Start, pause og avslutt (a1, a2):** Tab når Start, og Enter starter spillet. P pauser, og Esc fortsetter. Avslutt spør først med fokus på «Nei, spill videre». «Nei» blir i spillet, og «Ja» går til forsiden. Resultatene er like som på f5d538b.
  - **Julekalenderen (a13, a13b, a3):**
    - 3D-modellen har modellnøkkelen `bygd0-2`, høyde 4,3 og 2 klare luker 2.12.
    - Kortet viser «0 av 24 åpnet». Luke 1 og 2 har ✨, og de andre er låst med riktig `aria-label`.
    - Når en luke klikkes med musa, får den klassen `aapner` og en rotasjon, og så åpnes den med «📅 Luke 1: 25 🪙». Modellen blir `bygd1-1`.
    - Enter på en luke åpner den.
    - To raske klikk gir ingen dobbel åpning.
    - Med `prefers-reduced-motion` er det verken puls eller `aapner`.
    - Etter omlasting er luka fortsatt åpen.
    - Kalenderen kolliderer ikke med noe i 3D. Det er 0,09 m til bakeriet (a15).
  - **Nivå 23–25 (a14):**
    - Poteter kan plantes med knappetrykk.
    - Blåbærbusken kan kjøpes for 3500 med knappen. Bærene synes når de er modne, og man får 3 blåbær.
    - Eplepai, blåbærsyltetøy og honningkake står i riktig bygg.
    - Gårdsnivået stopper på 25, og byggemenyen viser blåbærbusken med 🔒 på nivå 22 (a8).
  - **Frukthagen (a14):**
    - På nivå 20 er den låst.
    - Uten Østjordet er knappen avslått, og kortet sier «Kjøp Østjordet først».
    - Med begge jordene kan den kjøpes: det koster 6000, og meldingen kommer.
    - Etter kjøpet er gjerdene mot Bakjordet og Østjordet borte, og Frukthagens eget gjerde står. Vegetasjonen og skiltet er skjult.
    - Hjørnet (19; 26,5) er ledig etter kjøpet og ikke før.
    - Epletreet kunne flyttes til (20; 27) med flyttefunksjonene, og roboten finner vei dit.
    - Alt er likt etter omlasting.
  - **Vinter i Elvedal, snømannen og naboene (a3, a4, a5b):** Fungerer som før. Julenissen og reinsdyret lages, og et trykk på dem gir «Ho ho ho!».
  - **Festbygg og meldingskø (a11, a11b, a12):** Resultatene er like som på f5d538b.
- **F2:** Gården er lik etter omlasting. Nullstilling spør med fokus på «Nei, behold alt». «Nei» beholder alt, og «Ja» sletter (a2).
- **F3:** Lagringen fra 0.15.11 lastes uendret, og nye felt legges til. Ødelagt JSON og `v:99` gir ny gård, melding og kopi. Juks gir øvre grense (a2).
- **U1:** Startkortet viser «Versjon 0.43.0», og tittelen og `MB_VERSJON` stemmer. Start og Tilbake synes i alle de fem størrelsene (a9).
- **T2:** Tab blir i pausekortet og i avslutt-dialogen, og feilkortet har fokus (a1, a2).
- **T3:** Den statiske suiten er OK for zoom. `prefers-reduced-motion` slår av puls og rotasjon på lukene (a13).
- **K1:** Ingen ufangede feil, ingen 404 og ingen forespørsler ut av localhost i noe skript (a7). Unntaket er a10, se B3.
- **K2:** En kastet feil gir «Oi, noe gikk galt 🐔» med fokus på «Last på nytt» (a1).
- **K3:** Tittel, startkort, `MB_VERSJON`, README og `ENDRINGSLOGG.md` har med 0.43.0. Se også merknadene om README og endringsloggen under «Anbefalte forbedringer».
- **S1:** Den statiske suiten er OK, og CSP er ikke endret. Lukene får tall fra en tekstur som lages med `canvas`.
- **S2:** Spillet har ingen konto, chat, reklame eller ekte penger, og E-coins-suiten er OK. Admin er skjult på evnstudio.no (a7).
- **S3:** Spillet har ingen fritekst.
- **B1:** Musikken kan slås av, og valget huskes etter omlasting (a1).
- **ST1, ST3 og ST6 (a7, a7b):** Testet med omdirigert evnstudio.no og en stubb for GoatCounter.
  - Før start kommer ingen hendelse.
  - `start-min-bondegard` kom én gang, også etter en ekstra `evn-start` og en pause.
  - `document.cookie` er tom.

## Kritiske feil som må rettes
Ingen funnet i det som er testet.

## Andre avvik fra felles standard
- **T1, verifisert feil (ny i 0.43.0 på 375 px), lukene er for smale på mobil:**
  - **Gjenskaping:** Åpne `?test&amp;maned=12`, eie julekalenderen, åpne kortet og måle `.luke` med `getBoundingClientRect` (a13, emulert).
  - **Målt:**
    - 375×812: 43×50 px.
    - 320×568: 34×50 px.
    - 1280×800: 57–61×50–53 px.
  - **Årsak:** `.kalTavle` har 4 px kant og 10 px innfelling på hver side, så hver av de seks kolonnene blir cirka 4–5 px smalere enn i 0.39.4.
  - **0.39.4, regnet ut og ikke målt:** cirka 48 px på 375 og cirka 39 px på 320. På 320 var kravet altså allerede brutt før, men det er blitt verre.
- **ST2, verifisert feil (kjent, felles kode):** `spilletid-min-bondegard-01min` sendes etter 68 s med pausekortet oppe (a7b).
- **ST4, verifisert feil (kjent, felles kode):** En kastet feil under spilling gir ingen `feil-min-bondegard-spill` (a7b).
- **ST5 og ST7, verifisert feil (kjent, ikke rettet):** `versjon-min-bondegard-0.43.0` sendes aldri (a7).

## Anbefalte forbedringer
- **Kalendermodellen frigjør ikke geometri (mulig problem):**
  - Etter 10 nye modeller gikk `renderer.info.memory.geometries` fra 464 til 916, altså cirka 45 per gang (a13).
  - Modellen lages på nytt ved hver luke som åpnes, og når antallet klare luker endres.
  - Mønsteret fantes før, men den nye modellen har flere deler. Den lager også nye materialer for hver luke.
  - Om det merkes i en lang økt på mobil, er ikke testet.
- **Naboer ber om nye varer før byggene finnes:** Dette utvider det kjente funnet om honning.
  - **Gjenskaping:** En ny gård på nivå 24–25 uten blåbærbusk, paibakeri eller epletre. Ved 400 trekninger (`L.nyNabo`, i node) ble blåbær, syltetøy, eplepai og honningkake bedt om 21–49 ganger hver.
- **Pause mens luka svinger opp:** Pausen lukker kortet, og luka åpnes ikke. Barnet må åpne kortet igjen. Det henger ikke, men luka åpnes heller ikke.
- **Fokus etter Enter på en luke:** Fokus går til `body` når kortet tegnes på nytt. Tab finner tilbake.
- **Låste luker har ikke lenger 🔒:** De er bare dempet. Klare luker har ✨, så T4 er ikke brutt.
  - Kontrastberegning: 4,2–6,4:1 for tall på 19 px i fet skrift, og 9,0:1 for «⭐ 0 av 24 åpnet».
- **Byggemenyen viser «Kjøp» for Frukthagen** før Bakjordet og Østjordet er kjøpt. Kortet forklarer hvorfor. Bakjordet og Østjordet har samme mønster fra før.
- **Dokumentasjon:**
  - README har en løs linje «0.39.2 (foreslått publisert) …:» uten innhold, rett over 0.39.4.
  - `ENDRINGSLOGG.md` sier «godkjent av Ivar 21.11» for hele 0.16.0–0.43.0, selv om tallene i 0.41–0.42 er forslag og 0.43.0 er fra 2.12.
  - I `data.js` står kommentaren «Navn og pris er godkjent av Ivar 21.11» om Østjordet nå på linja for Frukthagen.
- **Uendret fra før:**
  - Meldingskøen har ingen øvre grense etter en pause (a12 T5: lengde 10).
  - Tab kan gå ut av handlingskortet. Det ble sett igjen i kalenderkortet (a13).
  - `varebil×hinder` står i `overlapper()`.
  - Tilbake-lenken og Nullstill overlapper som rektangler på startkortet (a6).
- **Rettet eller avklart:**
  - Handlingskortet kan rulles (`overflow:auto`, a15), så nederste rad i kalenderen kan nås på 320×568.
  - I a6 lå «Send» og «Bestillinger» ikke lenger utenfor skjermen. Kortet hadde annet innhold i desember, så jeg kan ikke si at dette er rettet.
- **Ingen automatisk test** i `test/` for kalenderkortet, for Frukthagens gjerder og byggegrense, eller for lukenes størrelse.
- **Standardens oversikt** mangler fortsatt Min Bondegård.

## Kontroller som ikke kunne utføres
- **Y1 (E):** Ingen referansemobil er valgt, og bildefrekvensen kan ikke måles med SwiftShader.
- **Y2:** Bare delvis testet. En etterlignet skjult fane pauser spillet (a8, a12). At hastigheten er uavhengig av skjermfrekvensen, er ikke testet.
- **T1 og T3 (E):** Ekte berøring og knip krever en faktisk enhet.
- **T4:** Ikke testet for hele spillet. Bare kalenderens farger er regnet på.
- **U2 og U3 (V):** Even må teste:
  - om barn forstår kalenderen, Frukthagen og de nye oppskriftene
  - om den nye julenissen og reinsdyret ser bra ut. Jeg har ikke vurdert dem visuelt.
- **B1 (E):** At lyden faktisk høres.
- **B3:**
  - Med `--disable-3d-apis` er Start skjult, og startkortet sier at 3D ikke virker.
  - `Error creating WebGL context` og `VEI_Z is not defined` kommer fortsatt. Det er kjent og uendret.
  - Lavere grafikk på svake enheter (E) er ikke testet.
- **S4:** Kun kodelest.
- **ST8:** `test/statistikk/` finnes ikke (kvittering: «ikke-innfort»). Om hendelsene kommer fram i GoatCounter, kan bare en voksen med innlogging sjekke.
- **November:** Snømannens nedtelling og Bursdagsfesten i november er ikke kjørt på denne committen, fordi det er ekte desember. Koden er ikke endret.
- **Ekte døgnskifte:** Om lukene i 3D lyser riktig etter midnatt uten en ny `plasserAlt`, er ikke testet.
- **Visuelt:** Bare skjermbilder av kalenderen, busken og Frukthagen i `/tmp/qa-mb430/bilder/`. Potetåkeren og julesleden med de nye figurene er ikke sett.
- **Tall (V og en voksen):** Priser, nivå og XP i 0.41–0.42 er forslag og ikke godkjent.
- **Kode A uten automatisk test:** F2, F3, T1, T2, T4, K2, Y2, B1 og B3.
- **B2 og B4–B7:** Ikke relevante, fordi spillet ikke har kart, kamp, læringsfakta, app eller fritekst.
- **UI1–UI10 og klarspråk:** Ikke tatt i bruk for spillet, og klarspråk har status forslag.

## Klar for testing hos Even?
JA MED FORBEHOLD – F1, F2 og F3 er testet på 25e8b30 uten kritiske feil. Forbeholdene er tre:
- Lukene i kalenderen er under 44 px brede på mobil (T1).
- ST2, ST4 og ST5 er kjente avvik i felles statistikk.
- Y1, T4, ekte berøring og B3 på svake enheter er ikke testet.

Testserveren på 8798 er stoppet, og ingen Chrome- eller node-prosesser fra kontrollen kjører. Repoet er uendret, men en feil underveis må nevnes. En bakgrunnskjede manglet `cd`, og den skrev åtte filer med feilutdata i `spill/`: `a7.ut`, `a7b.ut`, `a8.ut`, `a8b.ut`, `a11.ut`, `a11b.ut`, `a12.ut` og `kjede2.log`. Filene var ikke sporet av git, og jeg slettet nøyaktig disse. `git status` er rent på 25e8b30. Utdata ligger i `/tmp/qa-mb430/` (`*.ut`, `kjor.log`, `sim.log`, `simjul.log`) og skjermbilder i `/tmp/qa-mb430/bilder/`. Ingenting i rapporten bygger på lagret minne.
