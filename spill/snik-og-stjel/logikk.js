/* Snik og Stjel – spillreglene uten grafikk. Tid er alltid Date.now()-millisekunder, så egg klekkes også mens spillet er lukket.
   Lagring: {v:1, seq, mynter, fart, molle, plasser:[null | {egg, biom, lagt} | {dyr, biom, fra}], stat:{stjalet, klekket, tatt}} */
(function (rot) {
  'use strict';
  var D = (typeof require === 'function' && typeof module !== 'undefined') ? require('./data.js') : rot.SS_D;
  var MAKS_MYNTER = 1e9;

  function ny() {
    var p = []; for (var i = 0; i < D.plasserStart; i++) p.push(null);
    return { v: 1, seq: 0, mynter: 0, fart: 0, molle: 1, plasser: p, stat: { stjalet: 0, klekket: 0, tatt: 0 } };
  }

  function heltall(x, min, maks, std) { x = Math.floor(Number(x)); return isFinite(x) ? Math.max(min, Math.min(maks, x)) : std; }

  // Leser lagring. Gir {s, ok}. ok=false betyr at lagringen ikke kunne brukes (ny tilstand er laget)
  function les(tekst, naa) {
    if (!tekst) return { s: ny(), ok: true, ny: true };
    try {
      var o = JSON.parse(tekst);
      if (!o || o.v !== 1 || !Array.isArray(o.plasser)) return { s: ny(), ok: false };
      var s = ny();
      s.seq = heltall(o.seq, 0, 1e12, 0);
      s.mynter = heltall(o.mynter, 0, MAKS_MYNTER, 0);
      if (o.fart !== undefined) s.fart = Math.max(0, Math.min(D.fart.maks, Number(o.fart) || 0));
      else if (o.sko !== undefined) s.fart = (heltall(o.sko, 1, 5, 1) - 1) * 10;   // 0.1.x hadde sko i stedet for fart
      s.molle = heltall(o.molle, 1, D.molle.length, 1);
      var antall = heltall(o.plasser.length, D.plasserStart, D.plasserMaks, D.plasserStart);
      s.plasser = [];
      for (var i = 0; i < antall; i++) {
        var p = o.plasser[i], b = p && heltall(p.biom, 0, D.biomer.length - 1, 0);
        if (p && D.egg[p.egg] && isFinite(p.lagt)) s.plasser.push({ egg: p.egg, biom: b, lagt: Math.min(Number(p.lagt), naa) });
        else if (p && D.egg[p.dyr] && isFinite(p.fra)) s.plasser.push({ dyr: p.dyr, biom: b, fra: Math.min(Number(p.fra), naa) });
        else s.plasser.push(null);
      }
      if (o.stat) ['stjalet', 'klekket', 'tatt'].forEach(function (k) { s.stat[k] = heltall(o.stat[k], 0, 1e9, 0); });
      return { s: s, ok: true };
    } catch (e) { return { s: ny(), ok: false }; }
  }

  function rullEgg(rnd) {
    var r = rnd() * 100, sum = 0;
    for (var i = 0; i < D.eggRekke.length; i++) { sum += D.egg[D.eggRekke[i]].sjanse; if (r < sum) return D.eggRekke[i]; }
    return 'vanlig';
  }

  function fart(s, baerer) { return (D.fart.basis + s.fart * D.fart.perPoeng) * (baerer ? D.egg[baerer].tyngde : 1); }
  function fartPoeng(s) { return Math.floor(s.fart + 1e-6); }
  function kanBiom(s, b) { var B = D.biomer[b]; return !!(B && B.spillbar && fartPoeng(s) >= (B.krevFart || 0)); }
  // Trening på tredemølla: dt sekunder løping. Gir hvor mange hele poeng som kom til
  function tren(s, dt) { var for0 = fartPoeng(s); s.fart = Math.min(D.fart.maks, s.fart + D.molle[s.molle - 1].tren * Math.max(0, Math.min(1, dt))); return fartPoeng(s) - for0; }
  function inntekt(p) { return p && p.dyr ? D.egg[p.dyr].inntekt * (D.biomer[p.biom].gange || 1) : 0; }
  function klekkTid(p) { return D.egg[p.egg].klekk * 1000; }

  // Legger egget på første ledige plass. Gir plassnummer, eller -1 når basen er full
  function leggEgg(s, egg, biom, naa) {
    var i = s.plasser.indexOf(null);
    if (i < 0) return -1;
    s.plasser[i] = { egg: egg, biom: biom, lagt: naa };
    s.stat.stjalet++;
    return i;
  }

  // Klekker egg som er ferdige. Dyret begynner å samle fra klekketidspunktet. Gir listen med plasser som klekket nå
  function klekk(s, naa) {
    var nye = [];
    s.plasser.forEach(function (p, i) {
      if (p && p.egg && naa >= p.lagt + klekkTid(p)) { s.plasser[i] = { dyr: p.egg, biom: p.biom, fra: p.lagt + klekkTid(p) }; s.stat.klekket++; nye.push(i); }
    });
    return nye;
  }
  function igjen(p, naa) { return p && p.egg ? Math.max(0, p.lagt + klekkTid(p) - naa) : 0; }

  function samlet(p, naa) {
    if (!p || !p.dyr) return 0;
    var sek = Math.max(0, Math.min(D.samleTak, (naa - p.fra) / 1000));
    return Math.floor(sek * inntekt(p));
  }
  // Henter myntene fra en plass. Brøkdelen som ikke er hel mynt ennå, blir liggende
  function samle(s, i, naa) {
    var p = s.plasser[i], m = samlet(p, naa);
    if (!m) return 0;
    var sek = Math.max(0, Math.min(D.samleTak, (naa - p.fra) / 1000)), brukt = m / inntekt(p);
    p.fra = naa - Math.max(0, sek - brukt) * 1000;
    s.mynter = Math.min(MAKS_MYNTER, s.mynter + m);
    return m;
  }

  function mollePris(s) { return s.molle < D.molle.length ? D.molle[s.molle].pris : null; }
  function kjopMolle(s) { var p = mollePris(s); if (p === null || s.mynter < p) return false; s.mynter -= p; s.molle++; return true; }
  function plassPris(s) { var k = (s.plasser.length - D.plasserStart) / 2; return s.plasser.length < D.plasserMaks ? D.plasserPris[k] : null; }
  function kjopPlasser(s) { var p = plassPris(s); if (p === null || s.mynter < p) return false; s.mynter -= p; s.plasser.push(null, null); return true; }
  function salgsPris(p) { return Math.round(inntekt(p) * D.salgFaktor); }
  function selg(s, i, naa) {
    var p = s.plasser[i]; if (!p || !p.dyr) return 0;
    var m = samle(s, i, naa) + salgsPris(p);
    s.mynter = Math.min(MAKS_MYNTER, s.mynter + salgsPris(p));
    s.plasser[i] = null;
    return m;
  }
  function inntektTotal(s) { return s.plasser.reduce(function (a, p) { return a + inntekt(p); }, 0); }

  var L = { ny: ny, les: les, rullEgg: rullEgg, fart: fart, fartPoeng: fartPoeng, tren: tren, kanBiom: kanBiom, inntekt: inntekt, leggEgg: leggEgg, klekk: klekk, igjen: igjen,
    samlet: samlet, samle: samle, mollePris: mollePris, kjopMolle: kjopMolle, plassPris: plassPris, kjopPlasser: kjopPlasser, salgsPris: salgsPris,
    selg: selg, inntektTotal: inntektTotal, D: D };
  if (typeof module !== 'undefined' && module.exports) module.exports = L; else rot.SS_L = L;
})(this);
