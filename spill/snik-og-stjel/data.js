/* Snik og Stjel – alle tall på ett sted. Brukes av spillet og testene.
   Even 12.12.2026: stjel egg fra mamma-dyr, klekk dem i basen, dyrene gir mynter. 15 biomer, vokterne blir raskere.
   Alle tall er FORSLAG til første testversjon og er ikke godkjent av en voksen. */
(function (rot) {
  'use strict';
  var D = {
    versjon: '0.1.1',
    lagring: 'evn-snik-og-stjel-v1',

    // Eggtyper. sjanse i prosent, klekk i sekunder, inntekt i mynter per sekund (før biomens gange-tall), tyngde = fart mens du bærer egget
    egg: {
      vanlig:      { navn: 'Vanlig',      sjanse: 70, klekk: 15, inntekt: 1,  tyngde: 0.80, farge: '#f3ecdc', skall: '#c98a4b' },
      sjelden:     { navn: 'Sjelden',     sjanse: 20, klekk: 30, inntekt: 3,  tyngde: 0.72, farge: '#8fc4ff', skall: '#3f86dc' },
      episk:       { navn: 'Episk',       sjanse: 8,  klekk: 60, inntekt: 8,  tyngde: 0.64, farge: '#cf9bff', skall: '#9450d0' },
      legendarisk: { navn: 'Legendarisk', sjanse: 2,  klekk: 90, inntekt: 20, tyngde: 0.55, farge: '#ffe066', skall: '#e8b10c' }
    },
    eggRekke: ['vanlig', 'sjelden', 'episk', 'legendarisk'],

    // Even valgte biom 1–5 (snegle, skilpadde, and, hare, rev) og godkjente forslaget for 6–15. Bare de to første er spillbare i 0.1.1
    biomer: [
      { navn: 'Sneglebiomen',      dyr: 'snegle',     emoji: '🐌', vokterFart: 1.5, sikt: 5.5, gange: 1,  krevSko: 1, spillbar: true,  bakke: '#8fcf6a', pynt: 'sopp' },
      { navn: 'Skilpaddebiomen',   dyr: 'skilpadde',  emoji: '🐢', vokterFart: 2.6, sikt: 6.5, gange: 3,  krevSko: 3, spillbar: true,  bakke: '#d9c784', pynt: 'stein' },
      { navn: 'Andebiomen',        dyr: 'and',        emoji: '🦆', krevSko: 4 },
      { navn: 'Harebiomen',        dyr: 'hare',       emoji: '🐰', krevSko: 5 },
      { navn: 'Revebiomen',        dyr: 'rev',        emoji: '🦊' },
      { navn: 'Ulvebiomen',        dyr: 'ulv',        emoji: '🐺' },
      { navn: 'Elgbiomen',         dyr: 'elg',        emoji: '🦌' },
      { navn: 'Bjørnebiomen',      dyr: 'bjørn',      emoji: '🐻' },
      { navn: 'Ørnebiomen',        dyr: 'ørn',        emoji: '🦅' },
      { navn: 'Krokodillebiomen',  dyr: 'krokodille', emoji: '🐊' },
      { navn: 'Gorillabiomen',     dyr: 'gorilla',    emoji: '🦍' },
      { navn: 'Løvebiomen',        dyr: 'løve',       emoji: '🦁' },
      { navn: 'Gepardbiomen',      dyr: 'gepard',     emoji: '🐆' },
      { navn: 'Dinosaurbiomen',    dyr: 'dinosaur',   emoji: '🦖' },
      { navn: 'Dragebiomen',       dyr: 'drage',      emoji: '🐉' }
    ],
    reirPerBiom: 6,          // Even: 6 reir
    nyttEggEtter: 6,         // sekunder før et tomt reir får nytt egg

    // Sko: fart i meter per sekund og pris i mynter
    sko: [
      { fart: 4.2, pris: 0 },
      { fart: 4.8, pris: 40 },
      { fart: 5.4, pris: 120 },
      { fart: 6.0, pris: 350 },
      { fart: 6.6, pris: 900 }
    ],
    // Plasser i basen
    plasserStart: 6,
    plasserMaks: 12,
    plasserPris: [150, 300, 600],   // hver gir 2 plasser til

    samleTak: 120,          // et dyr samler mynter i høyst 120 sekunder før du må hente dem
    salgFaktor: 20          // et dyr selges for inntekt × 20
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = D; else rot.SS_D = D;
})(this);
