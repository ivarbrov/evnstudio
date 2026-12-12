// Snik og Stjel – test av spillreglene.  node test/snik-og-stjel/logikk.test.mjs
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const L = require('../../spill/snik-og-stjel/logikk.js'), D = L.D;
let ok = 0, feil = 0;
const sjekk = (navn, v) => { if (v) ok++; else { feil++; console.log('FEIL:', navn); } };

// Sjansene summerer til 100
sjekk('eggsjanser = 100', D.eggRekke.reduce((a, k) => a + D.egg[k].sjanse, 0) === 100);
sjekk('15 biomer', D.biomer.length === 15);

// Rulling følger sjansene (grovt)
let n = { vanlig: 0, sjelden: 0, episk: 0, legendarisk: 0 }, x = 1;
const rnd = () => { x = (x * 16807) % 2147483647; return (x - 1) / 2147483646; };
for (let i = 0; i < 100000; i++) n[L.rullEgg(rnd)]++;
sjekk('vanlig ca. 70 %', Math.abs(n.vanlig / 1000 - 70) < 1.5);
sjekk('legendarisk ca. 2 %', Math.abs(n.legendarisk / 1000 - 2) < 0.5);

// Legge, klekke og samle
const t0 = 1_000_000;
let s = L.ny();
sjekk('legg egg', L.leggEgg(s, 'vanlig', 0, t0) === 0);
sjekk('ikke klekket før tiden', L.klekk(s, t0 + 14_999).length === 0);
sjekk('klekket etter 15 s', L.klekk(s, t0 + 15_000).length === 1 && s.plasser[0].dyr === 'vanlig');
sjekk('samler 10 etter 10 s', L.samlet(s.plasser[0], t0 + 25_000) === 10);
sjekk('tak 120 s', L.samlet(s.plasser[0], t0 + 15_000 + 999_000) === 120);
sjekk('samle gir mynter', L.samle(s, 0, t0 + 25_500) === 10 && s.mynter === 10);
sjekk('brøkdel ligger igjen', Math.abs(L.samlet(s.plasser[0], t0 + 26_000) - 1) < 1e-9);
sjekk('kan ikke samle to ganger', L.samle(s, 0, t0 + 25_500) === 0);

// Biom 2 gir tre ganger så mye
L.leggEgg(s, 'sjelden', 1, t0); L.klekk(s, t0 + 30_000);
sjekk('biom 2 ganger 3', L.inntekt(s.plasser[1]) === 9);

// Full base
s = L.ny(); for (let i = 0; i < 8; i++) L.leggEgg(s, 'vanlig', 0, t0);
sjekk('full base gir -1', L.leggEgg(s, 'vanlig', 0, t0) === -1);

// Tredemølle og fart
s = L.ny();
sjekk('starter med 8 plasser', s.plasser.length === 8);
sjekk('fart 0 gir 4,2 m/s', Math.abs(L.fart(s, null) - 4.2) < 1e-9);
sjekk('biom 2 låst med fart 0', !L.kanBiom(s, 1));
let nye = 0; for (let i = 0; i < 40 * 60; i++) nye += L.tren(s, 1 / 60);
sjekk('40 s på mølle nivå 1 gir 20 poeng', L.fartPoeng(s) === 20 && nye === 20);
sjekk('biom 2 åpen med fart 20', L.kanBiom(s, 1));
sjekk('biom 3 ikke spillbar', !L.kanBiom(s, 2));
sjekk('stort dt kuttes til 1 s', (() => { const x = L.ny(); L.tren(x, 999); return x.fart === 0.5; })());
s.mynter = 59; sjekk('for lite til mølle 2', !L.kjopMolle(s) && s.molle === 1);
s.mynter = 60; sjekk('kjøp mølle 2', L.kjopMolle(s) && s.molle === 2 && s.mynter === 0);
s.mynter = 1e6; while (L.kjopMolle(s)); sjekk('mølle maks 5', s.molle === 5);
for (let i = 0; i < 1000; i++) L.tren(s, 1);
sjekk('fart maks 100', s.fart === 100);
while (L.kjopPlasser(s));
sjekk('plasser maks 24', s.plasser.length === 24);
sjekk('fart med egg lavere', L.fart(s, 'legendarisk') < L.fart(s, null));
sjekk('legendarisk med fart 0 er raskere enn sneglen', L.fart(L.ny(), 'legendarisk') > D.biomer[0].vokterFart);
const s3 = L.ny(); s3.fart = D.biomer[1].krevFart;
sjekk('legendarisk med fart 20 er raskere enn skilpadden', L.fart(s3, 'legendarisk') > D.biomer[1].vokterFart);
sjekk('gammel lagring med sko 3 gir fart 20', L.les(JSON.stringify({ v: 1, sko: 3, plasser: [] }), 0).s.fart === 20);

// Selge
s = L.ny(); L.leggEgg(s, 'episk', 0, t0); L.klekk(s, t0 + 60_000);
const m = L.selg(s, 0, t0 + 60_000);
sjekk('selg episk = 160', m === 160 && s.mynter === 160 && s.plasser[0] === null);

// Lagring
const tekst = JSON.stringify(s);
let r = L.les(tekst, t0 + 70_000);
sjekk('les egen lagring', r.ok && r.s.mynter === 160 && r.s.plasser.length === 8);
sjekk('ødelagt lagring', !L.les('{oi', t0).ok);
sjekk('feil versjon', !L.les('{"v":2,"plasser":[]}', t0).ok);
r = L.les(JSON.stringify({ v: 1, mynter: 1e20, sko: 99, plasser: [{ egg: 'drage', lagt: 1 }, { dyr: 'vanlig', biom: 0, fra: 9e15 }] }), t0);
sjekk('urimelige tall kuttes', r.ok && r.s.mynter === 1e9 && r.s.fart === 40 && r.s.plasser.length === 8 && r.s.plasser[0] === null && r.s.plasser[1].fra === t0);
sjekk('ingen lagring gir ny', L.les(null, t0).ny);

console.log(`${ok} ok, ${feil} feil`);
process.exit(feil ? 1 : 0);
