# Snik og Stjel

Evens spill (startet 12.12.2026). Inspirert av Roblox-spillet Steal An Egg, men med egne figurer, egen verden og den gule EVN-roboten.

Kjerneløkke: løp ut i et biom, ta egget fra et reir mens mamma-dyret ikke ser, løp hjem til basen, eggene klekkes, dyrene samler mynter som du henter, og farten du trener på tredemølla, åpner neste biom.

- Ikke publisert. Publisering krever voksen godkjenning av konkret versjon.
- Alle tall i `data.js` er forslag og ikke godkjent av en voksen.
- Ingen E-coins ennå. Beløp og milepæler må godkjennes først. Roboten viser garderoben fra E-shop (bare pynt).

## Evens valg (12.12.2026)

- Navn: Snik og Stjel. Alle tre delene: snike og løpe, klekke, base med dyr som gir penger.
- Mamma-dyr vokter reirene. 6 reir per biom. 15 biomer, vokterne blir raskere: snegle, skilpadde, and, hare, rev, deretter ulv, elg, bjørn, ørn, krokodille, gorilla, løve, gepard, dinosaur og drage (forslaget for 6–15 godkjent av Even).

## Filer

| Fil | Innhold |
|---|---|
| `index.html` | Startkort, HUD, butikk, feilkort, felles EVN-NULLSTILL v1 og EVN-PAUSE v2 (kopiert uendret fra Min Bondegård 0.43.0) |
| `data.js` | Alle tall: egg, biomer, fart, tredemølle, plasser |
| `logikk.js` | Spillreglene uten grafikk: legge, klekke, samle, kjøpe, selge, lagring |
| `spill.js` | 3D-verden (three.js r128), roboten (`ecoins/helt-robot-v2.glb`), voktere, styring |

## Lagring

`evn-snik-og-stjel-v1`, format `{v: 1, seq, mynter, fart, molle, plasser: [null | {egg, biom, lagt} | {dyr, biom, fra}], stat}`. Tider er `Date.now()`, så egg klekkes også mens spillet er lukket. Et dyr samler høyst 120 sekunder med mynter før de må hentes. Ødelagt lagring kopieres til `-kopi`. `?test` gir egen lagring (`evn-snik-og-stjel-test`) og `window.SS` for tester.

## Tester

- `node test/snik-og-stjel/logikk.test.mjs`
- `node test/kjor.mjs` (spillet er lagt til i røyktesten)

## Versjoner

- **0.2.0** (ikke publisert): Even 12.12: tredemølle i stedet for sko. Løp oppover på mølla for å få fart ⚡ (aktiv trening, ingen passiv fart). Mølla kan oppgraderes til nivå 5 i butikken. Skilpaddebiomen åpnes med ⚡ 20. Større hage: 8 plasser fra start, opptil 24. Lagringer fra 0.1.x får fart etter skonivået.
- **0.1.1** (ikke publisert): Even 12.12: mamma-dyrene jager deg bare når du har tatt egget deres. Basen er en hage med gress, stakittgjerde og busker, og plassene er små hageflekker med blomster i stedet for lilla rundinger.
- **0.1.0** (ikke publisert): Første testversjon. Basen med 6 plasser, Sneglebiomen og Skilpaddebiomen (åpnes med sko nivå 3), porter med skilt for biom 3, butikk med sko, plasser og salg av dyr.
