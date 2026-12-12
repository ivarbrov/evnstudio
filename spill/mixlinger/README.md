# Mixlinger

Evens spill i Pokémon-stil med egne skapninger (idé 13.11.2026, tatt opp igjen 11.12.2026).

## Evens valg (11.12.2026)
- Startdyr: Froggnist (ildfrosk), Bobblopus (vannblekksprut), Kvistbamse (plantebjørn).
- Nye Mixlinger får du ved å **fange** dem i kamp og ved å **klekke egg**.
- Kampene er i **sanntid**. Hver Mixling har **2 trekk**.
- 3 Mixlinger med deg, resten i leiren, og en ⭐ Utstyr beste-knapp.
- Alt er firkantet. Verden er en jordklode med flere steder (skog, jungel, ørken, vulkan) og bosser.
- Skogen er tett (som i 99 Nights). Kanten er **bratte fjell**, så du ser at du ikke kan gå lenger.

## Versjon 0.1.0 – første spillbare prototype
- Tett skog med Mixlinger-leiren og bål i midten, og fjell rundt hele kanten.
- Stien nordover går til jungelen, men passet er stengt («Kommer snart!»).
- 12 arter: 3 startdyr, 6 ville i skogen og 3 som bare kommer fra egg.
- Elementer: ild slår plante, plante slår vann, vann slår ild (×1,5 skade).
- Trekk 1 (💥, tast 1): nærangrep rundt hver Mixling. Trekk 2 (tast 2): skudd mot nærmeste ville Mixling.
- Ville Mixlinger angriper roboten. Ved 30 % liv blir de svake 💫 og kan fanges (🎯 / E).
- Egg ligger og lyser i skogen. Bær opptil 3 og gå 120 m, så klekkes de.
- Mixlingene får XP og går opp i nivå.
- Lagring: `mixlinger-v1` (testmodus `?test`: `mixlinger-test-v1`).

## Versjon 0.2.0 – kule og farlige (Even 11.12)
- Even syntes Mixlingene så feil ut og valgte «kule og farlige».
- Alle har sinte øyenbryn og en kraft-aura på bakken i elementfargen.
- Pigger på ryggen, horn, støttenner, vinger som flakser og flammer på halen, ulikt for hver art.
- Kraften vises over hver Mixling (⚡) og i lag-menyen. Mixlingene er større.

## Versjon 0.3.0 – runde tegnefilm-figurer (Even 11.12: «som Pokémon»)
- Mixlingene er ikke lenger klosser. De har runde, glatte kropper med tegnefilm-skygge (MeshToonMaterial).
- Store øyne med glans, sinte bryn, munn med hoggtenner, spisse ører, klør og en elementkrystall i panna.
- Pigger, horn, støttenner, vinger og flammer fra 0.2 beholdes. Egne figurer, ingen kopier.
- Verden (trær, fjell, leir) er uendret.

## Versjon 0.4.0 – realistisk verden (Even 11.12)
- Ingen klosser i verden lenger: graner med lag på lag, frodige løvtrær, busker, steiner, sopp, bregner og gress.
- Kuppeltelt med stenger og bardun, bål med steinring og kubber, stokk og vedstabel i leiren.
- Fjellene er ujevne klipper med snø på toppen. Steinras stenger veien til jungelen.
- Egg, skudd og fangeboble er runde. Laget går ved siden av roboten, så det aldri skjuler den.
- Naturen er laget med egne enkle hjelpere i samme stil som Min Bondegård, fordi felles EVN-NATUR bare er en plan.
- Ytelse er ikke målt på ekte mobil.

## Versjon 0.5.0 – dyr du kjenner igjen (Even 11.12: «de ligner ikke på seg selv, i hvert fall ikke haren»)
- Hver art har en egen dyreform (`form`) med kjennetegn: lange ører og bomullshale på haren, nebb og svømmeføtter på anda,
  snegle-hus og øyne på stilker, grisetryne og krøllhale, revens spisse ører og busk med hvit tupp, musens runde ører og lange hale,
  kattens værhår, uglens store øyne og øredusker, blekksprutens 8 armer, froskens brede hode og store bakbein, og gevir på hjorten.
- Sopphare har sopper på ryggen i stedet for en hatt som skjulte ørene.

Felles løsninger: EVN-PAUSE v2 (med kart) og EVN-NULLSTILL v1 kopiert uendret fra Pets-landsbyen 0.2.0 (som har dem fra Min Bondegård 0.43.0), `statistikk.js`, EVN-roboten (`ecoins/helt-robot-v2.glb`), Three.js r128 fra `vendor/`. Ingen EVN Game Template er implementert ennå.

Ikke publisert. Krever Evens spilltest, EVN Game QA og voksen godkjenning.

## Versjon 0.6.0 – nye og sjeldne Mixlinger (Even 11.12: «ja, adde de og noen flere»)
- Tre nye elementer: lyn ⚡, is ❄️ og mørke 🌑. Lyn slår vann, is slår plante, ild slår is, mørke slår lyn.
- Fem nye arter: Tordenulv (lyn), Skyggeflaggermus (mørke) og Krystalldrage (is) fra egg; Lynekorn (lyn) og Ispingvin (is) vilt i skogen.
- Sjeldenhet: ⭐ Sjelden, 🌟 Supersjelden og 👑 Legendarisk. Sjeldne gir mer kraft og klekkes sjeldnere.
- Krystalldragen er legendarisk (ca. 2 % av eggene).

## Versjon 0.7.0 – gorillaer (Even 11.12: «gorilla og sånne er drit kule», valgte Lavagorilla, «men andre er også kule»)
- Ny dyreform: gorilla med brede skuldre, lange armer, store never og gorillaansikt.
- 🔥 Lavagorilla (🌟 Supersjelden, fra egg): svart med glødende lavasprekker og flammer på nevene.
- 🌿 Junglekong (vill i skogen): brun med store blader på ryggen og en bladkrone.
- ⚡ Tordenbrøl (⭐ Sjelden, fra egg): grå med lynstriper og gule pigger.

## Versjon 0.8.0 – jordklode-skilt og jungelen (Even 11.12: «det må bli et jordklode-skilt der vi trykker for å dra videre», «med campen»)
- Et jordklode-skilt i leiren med en snurrende jordklode. Stå ved det og trykk 🌍 (E), eller trykk rett på kloden.
- Reisekartet viser 🌲 Skogen, 🌴 Jungelen, 🏜️ Ørkenen og 🌋 Vulkanen. Ørkenen og vulkanen er låst («Kommer snart»).
- 🌴 Jungelen er nytt sted: palmer, frodige løvtrær og mest Junglekong-gorillaer.
- Stedet lagres (`sted` i lagringen). En reise laster siden på nytt og starter spillet med en gang, uten å telle en ny spillstart i statistikken.
- Passet nord i skogen er fortsatt stengt av steinras, med skilt om å reise fra leiren.

## Versjon 0.9.0 – Julelandet (Even 11.12: «lag et Christmas-map», «med bare jule-Mixlinger», «som bare vi kan få i jula»)
- 🎄 Julelandet er nytt sted på jordkloden: snø, juletrær med lys og stjerne, gaver, snømenn og snø som faller.
- Bare jule-Mixlinger lever der: 🦌 Glimtrein, 🍪 Pepperkakemus, ⛄ Snøbamse, 🐧 Nissepingvin og ⭐ Stjerneugle.
- Julelandet er åpent fra 1. desember til 6. januar og kommer tilbake hver jul. Jule-Mixlinger du har fanget, beholder du for alltid. De kommer ikke fra egg.
- Testmodus (`?test`) har Julelandet åpent hele året.

## Versjon 0.9.1 – nisseluer (Even 11.12: «vi må ha hatter på dyrene», «julehatt nå»)
- Alle fem jule-Mixlingene har nisselue.

## Versjon 0.9.2 – gul robot (Even 11.12: «kan vi bli gule i stedet for brun robot»)
- Roboten så brun ut fordi spillet tegner uten sRGB-utdata og robotens metallglans ble mørk uten miljølys. Fargene i robotmodellen gjøres nå om ved innlasting, og hovedfargen er EVN-gul (#ffcc00). Selve modellfila er ikke endret.

## Versjon 0.10.0 – gruva og større verden (Even 11.12: «fiks steinraset til gruvebiom og mye større plass», «vi trenger Lavagorillaen for å åpne steinraset»)
- Verden er nesten dobbelt så bred (radius 90 → 170 m) i alle steder, med flere trær, ville Mixlinger (30) og egg (9).
- Steinraset nord i skogen er inngangen til ⛏️ Gruva. Bare Lavagorillaen kan knuse det, og den må være med deg. Når det er knust, er gruva åpen for alltid (`gruveApen` i lagringen) og kan også velges på jordkloden.
- Gruva: mørk hule med stalagmitter, lysende krystaller, skinner, gruvevogn og lykter. Gå ut samme vei for å komme tilbake til skogen.
- Ny Mixling: 💎 Krystallmus (is), som bare lever i gruva.

## Versjon 0.11.0 – Lavagorilla-boss i jungelen (Even 11.12: «i jungelen kan vi også få Lavagorillaen, den er en boss på fjellet i jungelen, veldig kraftig, alle dine pets må være på, nivå 25»)
- 🌋 Lavagorillaens fjell: en fjelltopp med klipper og glødende lavasprekker i jungelen, med åpning mot leiren og skilt.
- Bossen er en kjempestor Lavagorilla på nivå 25 med 700 liv og egen livbar øverst. Den slår i bakken (2 ❤️) når du er nær, og kaster lavaklumper når du er langt unna (1 ❤️).
- Du må ha alle 3 Mixlingene med deg. Ellers brøler den og dytter deg ut.
- Slår du den, får du en Lavagorilla på nivå 10. Bossen kommer tilbake etter 3 minutter. Går du ut av fjellet, får bossen livet sitt tilbake.

## Versjon 0.12.0 – pepperkakehuset (Even 11.12: «et pepperkakehus som gir deg en oppgave hver dag, belønning på dag 24 er pepperkake-🐅»)
- 🍪 Pepperkakehus i leiren i Julelandet med en kalender med 24 luker. Hver luke er en liten oppgave (gå, fang, finn egg, gjør svake, bruk trekk, klekk), og den kan gjøres hvor som helst.
- Premier: ekstra XP, og et egg hver fjerde dag. Dag 24: 🐅 Pepperkaketiger (🌟 supersjelden, nivå 10) for oppgaven «Fang 2 jule-Mixlinger».
- Snilt: alle luker fram til dagens dato er åpne, så dager du gikk glipp av kan tas igjen. Ingen rekker som brytes, og ingenting går tapt. Fra 25. desember til 6. januar er alle 24 åpne. Testmodus kan velge dag med `?test&dag=N`.
- Lagring: `tell` (tellere) og `kal` (`gjort`, `oppg`).

## Versjon 0.13.0 – hatter (Even 11.12: «hatter til alle», med engle- og demonhatter som inspirasjon)
- Sju hatter: 🎅 nisselue, 😇 engleglorie (med små hvite vinger), 😈 demonhorn (med mørke vinger), 👑 krone, 🤠 cowboyhatt, 🧢 caps og 🎩 flosshatt.
- Lysende hatter ligger rundt i verden (3 om gangen, vist som 🎩 på kartet). Når du går bort til en, får du hatten for alltid (`hatter` i lagringen).
- Velg hatt med 🎩-knappen ved hver Mixling i 🐾-menyen (`hatt` på hver Mixling). Jule-Mixlinger har nisselue til du velger noe annet.
- Hattene er bare pynt og endrer ikke kraften.

## Versjon 0.14.0 – Lysløve og Demonløve

Evens engel og demon (egne design):

- Ny form `love` (løve) med manke, runde ører og hale med dusk.
- Nytt element ✨ lys (sterk mot mørke; mørke er sterk mot lys).
- **Lysløve** ✨ – hvit med gullmanke, glorie og vinger. 👑 Legendarisk, fra egg.
- **Demonløve** 🌑 – svart med rød manke, horn, vinger og flammer. 👑 Legendarisk, fra egg.

## Versjon 0.15.0 – Bølgehai, Skyggekatt og Glødhjort

Even ønsket tre nye dyr, og ett skulle være en hai:

- Ny form `hai`: lang kropp, ryggfinne, sidefinner, halefinne, gjeller og rad med tenner, på korte bein.
- **Bølgehai** 🦈 (vann) – vill i Jungelen, og kan komme fra egg.
- **Skyggekatt** 🐈‍⬛ (mørke) – ⭐ sjelden, bare fra egg.
- **Glødhjort** 🦌 (ild) – vill i Skogen, og kan komme fra egg.

## Versjon 0.16.0 – Oni-er og Japan

Even ønsket oni-figurer i japansk stil (egne design), ikke bare fra egg, og en egen Japan-verden med bare oni-er:

- Oni-utseende: vill manke, horn, hoggtenner, tigerstripet lendeklede og pigget kølle.
- **Hi-oni** 👹 (ild, 🌟 supersjelden), **Kōri-oni** 👹 (is, 🌟 supersjelden), **Kaminari-oni** 👹 (lyn, 👑 legendarisk).
- Nytt sted **Japan** ⛩️ på jordkloden: kirsebærtrær, røde torii-porter, steinlykter, pagode og kirsebærblader som daler. Bare oni-er lever vilt der. Oni-er kan også komme fra egg.

## Versjon 0.16.1 – Rosa Japan

- Evens ønske: bakken i Japan er rosa, og det finnes bare kirsebærtrær der (ingen grantrær, gress eller bregner). Buskene og fjellfoten er også rosa.

## Versjon 0.17.0 – Mange flere oni-er

Even ønsket mange flere dyr i Japan (bare oni-er):

- Oni-troll: **Mizu-oni** (vann), **Mori-oni** (plante), **Kage-oni** (mørke, ⭐), **Hikari-oni** (lys, 👑, glorie) og lille **Chibi-oni** (ild).
- Oni-dyr med horn og hoggtenner: **Kitsune-oni** (rev, ild, ⭐), **Neko-oni** (katt, mørke), **Ōkami-oni** (ulv, is, 🌟) og **Tatsu-oni** (drage, vann, 👑).
- Japan har nå 12 oni-arter. Alle kan også komme fra egg.

## Versjon 0.17.1 – Rosa oni-aura

- Evens ønske: alle oni-ene har en rosa aura rundt seg (rosa ring på bakken og en lysende rosa kuppel).

## Versjon 0.18.0 – Nye dyr først, hemmelig ord og admin abuse

- Evens ønske: «ikke gøy å få de om og om igjen». Egg gir nå alltid en art du ikke har ennå (så lenge det finnes noen), og ville Mixlinger som dukker opp på nytt, er oftest (75 %) arter du ikke har fanget.
- 🔑-knapp: skriv et hemmelig ord. Riktig ord starter en **admin abuse** i 3 minutter (én gang per ord). Ordet lagres bare som en sjekksum i `HEMMELIGE`. Legg til en ny sjekksum for å lage et nytt ord.
- Under admin abuse dukker 5 sjeldne Mixlinger opp i nærheten. Det er 50 % sjanse (`MYTISK_SJANSE`) for at den nye ✨ mytiske **Regnbuedrage** spawner «i din server», på nivå 12 med en rosa lysstråle. Det som ikke er fanget når tida er ute, forsvinner.
- Ny sjeldenhet ✨ Mytisk (kraftbonus 25). Mytiske kommer ikke fra egg.

## Versjon 0.19.0 – Bokstavjakt og EVN Koder

Evens idé (som admin abuse på Roblox):

- Under admin abuse blir bokstavene i det hemmelige ordet gjemt rundt i verden, med gule lysstråler og 🔤 på kartet. Bokstaver du finner, beholder du.
- **EVN Koder** 🔐 står i leiren. Har du alle bokstavene, triller du hjulene til riktig ord og får den ✨ mytiske **Regnbuedragen** (én per ord).
- Admin abuse starter av seg selv én gang hver gang du spiller (etter 2–5 minutter). Admin (Even) kan også starte den med admin-koden under 🔑.
- Ordet byttes i `ORD` (base64) i `spill.js`.
- Ikke laget: «bare de tre første i verden får den». Det krever en delt server og venter på voksen beslutning.

## Versjon 0.20.0 – EVN Koder-pølsevogna

- Evens ønske: EVN Koder er en **pølsevogn** 🌭 du kan trille. Den har rød og hvit parasoll, en stor pølse med sennep, hjul, håndtak, kodehjul og et skilt.
- Gå inn i vogna for å dytte den rundt. Trykk E (🌭) ved siden av den for å åpne kodehjulene.

## Versjon 0.20.1 – Pølsevogna står fast

- Evens ønske: EVN Koder-pølsevogna står fast (stuck) i leiren og kan ikke trilles.

## Versjon 0.21.0 – Flere dyr overalt

- Evens ønske: «vi må ha flere dyr», litt overalt.
- Skogen: **Skyggeugle** (mørke), **Frostrev** (is), **Pigghare** (plante).
- Jungelen: **Jungeltiger** (ild, ⭐), **Froskekonge** (plante, med krone), **Lynpapegøye** (lyn).
- Gruva: **Grottebjørn** (mørke), **Lavafrosk** (ild, ⭐), **Krystallflaggermus** (is).
- Japan har fortsatt bare oni-er, og Julelandet bare jule-Mixlinger.

## Versjon 0.22.0 – Eventyret, del 1: Mixling-kongen

Evens eventyr (egen historie):

- Nytt sted **Kongeslottet** 🏰 med borgmurer, tårn, trone og et vann i arenaen.
- Den slemme **Mixling-kongen** 👑 (nivå 30, 900 liv, krone og kappe). Du trenger 3 Mixlinger med deg.
- Når du vinner, eksploderer han i **16 biter + 5 beskyttere**: 3 i hver fot, 3 i hver arm, 2 i magen, hals, hode, 2 fotbeskyttere, 2 armbeskyttere og 1 ansiktsbeskytter. De er spredt over Skogen, Jungelen, Gruva, Japan og Slottet (lilla lysstråler og ikoner på kartet).
- Når alle 21 er funnet, kommer han tilbake som **Mega-kongen** (nivå 45, 1600 liv, rustning). Slå ham til han vakler 💫, og **dytt ham ut i vannet** 🌊.
- Vrien: han lever fortsatt, og en **port** åpner seg bak tronen. Bak porten er de nest beste Mixlingene, og Demonverdenen under havet har de beste. Det kommer i neste del. Du får kongekrona 👑 som hatt.
- Lagring: `s.konge = {fase, biter}`.

## Versjon 0.23.0 – Eventyret, del 2: Bak porten, Demonverdenen, landsbyen, vulkanen og ørkenen

- **Bak porten** 🚪: når Mega-kongen er dyttet i vannet, fører porten bak tronen hit. Lilla, magisk land med gylne søyler. Her bor de **nest beste** Mixlingene (ville, nivå +8): Solfønix, Stormdrage, Krystalløve, Gulltiger, Tornekjempe og Bølgekonge (alle 🌟, kommer ikke fra egg).
- **Det dype havet** 🌊 bak porten: stå ved virvelen og trykk E for å dykke ned.
- **Demonverdenen** 😈 langt under havet: mørk, røde lavasprekker, koraller, demonporter og bobler som stiger. De **aller beste** Mixlingene, og de er ekstra sterke her (nivå +20): Avgrunnshai, Demondrage, Flammedemon, Skyggekraken og Magmaulv (alle 👑, kommer ikke fra egg).
- **Mixling-landsbyen** 🏘️: hus rundt et stort tre, stier, og en kirke på en bakke. Mixlingene som ikke er med deg på tur, bor og rusler her. Ingen ville Mixlinger.
- **Vulkanen** 🌋: stor vulkan med røyk, lavasjøer og gløder. Nye: Askebjørn, Glødgris, Lavadrage (⭐) og Ildflaggermus.
- **Ørkenen** 🏜️: sanddyner, kaktuser, pyramider og en oase. Nye: Sandhai, Kaktusbjørn, Ørkenrev, Solkatt (⭐) og Sandhare.
- Lagring: `s.demonApen`. Bak porten åpnes av `s.konge.fase >= 3`.
