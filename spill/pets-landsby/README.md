# Pets-landsbyen

Evens idé (10.12.2026): utforsk skogen, tem rare dyr og bygg en landsby for dem.

## Versjon 0.1.0 – første spillbare prototype

- Skog å utforske, med landsbyplass i midten.
- Tre epletrær. Gå inntil et tre for å plukke epler (maks 10).
- Den rare hesten med flammeman. Gi den et eple, så blir den med deg.
- Hesten har to angrep (Evens valg): 🔥 Ildspark (nære fiender) og 🍎 Eplekast (fiender langt unna, koster ett eple).
- Åtte skyggedyr. Når de blir slått, blir de snille igjen og flytter til landsbyen.
- Lagring: `pets-landsby-v1` (testmodus `?test`: `pets-landsby-test-v1`).

Felles løsninger: EVN-PAUSE v2 (med kart), EVN-NULLSTILL v1, `statistikk.js`, EVN-roboten (`ecoins/helt-robot-v2.glb`), Three.js r128 fra `vendor/`.
Ingen EVN Game Template er implementert ennå, så fellesblokkene er kopiert uendret fra Min Bondegård 0.43.0.

Ikke publisert. Krever Evens spilltest, EVN Game QA og voksen godkjenning.

## Versjon 0.2.0 – større landsby (Even: forslag B + C)

- Landsbyplassen er 30 m i radius (før 12), og verden er 95 m (før 68).
- Innsjø med bro, fontene på torget og fire dyreområder: Hestebeite, Bjørnehula, Kaninhagen og Ulvetårnet.
- Hvert reddet dyr flytter til sitt eget område.
- En gul pil viser veien til nærmeste epletre eller til hesten.

## Neste ideer
- Oppgradere landsbyen (hus til dyrene).
- Flere rare dyr med egen yndlingsmat.
- Flere områder enn skogen.
