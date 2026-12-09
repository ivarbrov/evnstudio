/* Min Bondegård – spillregler uten grafikk.
   Rene funksjoner over én tilstand. Ingen three.js og ingen DOM, så reglene kan testes i Node (test/min-bondegard/logikk.test.mjs).
   Tid: alle jobber har en fast slutt-tid i millisekunder (Date.now()). En jobb er ferdig når klokka har passert slutt-tiden,
   også mens spillet er lukket (planens beslutning B1). Ferdige ting ligger og venter til spilleren henter dem, og forsvinner fra tilstanden når de hentes.
   Derfor kan ingenting bli ferdig eller hentet to ganger, uansett hvor ofte spillet lastes på nytt.
   Går klokka bakover, kortes ventetiden ned til jobbens egen lengde (normaliserTid), så ingenting blir stående fast. */
(function (rot) {
  'use strict';
  var D = (typeof module !== 'undefined' && module.exports) ? require('./data.js') : rot.MB_DATA;
  var VERSJON = 1;

  function ny(naa) {
    var s = {
      v: VERSJON, seq: 0, opprettet: naa, sist: naa,
      nivaa: 1, xp: 0, mynter: D.startMynter,
      lager: {}, akre: [], dyr: {}, bygg: {}, plasser: {},
      oppl: { steg: 0 }, stat: { hostet: 0, egg: 0, laget: 0, solgt: 0, levert: 0, kunder: 0, matet: 0 }, telt: {},   // 0.44.0: matet og telt (antall laget av hver vare) til oppdragene
      oppd: { nr: 0, ferdig: 0, liste: [] },
      omrader: {},
      best: { nr: 0, fro: (Math.floor(naa) % 2147483646) + 1, liste: [] },
      rebus: { gate: null, neste: naa, siste: [], loste: 0 },
      gaver: { uaapnet: [], dag: '', pynt: {} },
      fiske: { slutt: null },   // 0.27.0: snøret er ute til «slutt»
      pynt: [], pyntNr: 0,   // 0.26.0: pynt fra pyntebutikken, hver med type og plass
      arr: {}, skinn: { eid: {}, valgt: null }, kal: { aar: 0, apnet: [], stjerne: false }
    };
    for (var k in D.startLager) s.lager[k] = D.startLager[k];
    giNivaa(s, 1, naa);
    return s;
  }

  // Det som følger med et nivå (også nivå 1 ved start). Returnerer det som er nytt, til feiringen.
  function giNivaa(s, n, naa) {
    var nytt = { nivaa: n, mynter: 0, avlinger: [], dyr: [], flereDyr: [], bygg: [], oppskrifter: [], akre: 0 };
    if (n > 1) { var m = D.nivaaMynter(n); s.mynter += m; nytt.mynter = m; }
    var antall = D.ved(D.akre, n);
    while (s.akre.length < antall) { s.akre.push({ id: 'a' + (s.akre.length + 1), x: null, z: null, avling: null, start: 0, slutt: 0 }); nytt.akre++; }
    for (var a in D.avlinger) if (D.avlinger[a].nivaa === n) { nytt.avlinger.push(a); if (n > 1) s.lager[a] = (s.lager[a] || 0) + D.nyAvlingFro; }
    for (var d in D.dyr) if (D.dyr[d].nivaa === n && !s.dyr[d] && !D.dyr[d].hus) {
      s.dyr[d] = []; for (var i = 0; i < D.dyrAntall(d, n); i++) s.dyr[d].push({ slutt: null });
      nytt.dyr.push(d);
    }
    // 0.22.0: flere dyr av en art spilleren allerede har (en høne til på nivå 11, en ku til på nivå 13)
    for (var d2 in s.dyr) { var mer = 0; while (s.dyr[d2].length < D.dyrAntall(d2, n)) { s.dyr[d2].push({ slutt: null }); mer++; } if (mer) nytt.flereDyr.push({ art: d2, antall: mer }); }
    for (var b in D.bygg) if (D.bygg[b].nivaa === n && !s.bygg[b] && !D.bygg[b].arr) {
      s.bygg[b] = { eid: D.bygg[b].pris === 0, x: null, z: null, r: 0, ko: [] };
      nytt.bygg.push(b);
    }
    for (var o in D.oppskrifter) if (D.oppskrifter[o].nivaa === n && !D.oppskrifter[o].krever && !D.bygg[D.oppskrifter[o].bygg].arr) nytt.oppskrifter.push(o);   // festens oppskrifter følger ikke med nivået
    nytt.omrader = []; for (var om in D.omrader) if (D.omrader[om].nivaa === n) nytt.omrader.push(om);
    nytt.tavle = n === D.bestillinger.nivaa; nytt.bestillinger = fyllBestillinger(s, naa); nytt.oppdrag = n === D.oppdrag.nivaa; if (s.oppd) fyllOppdrag(s);
    return nytt;
  }

  function giXP(s, xp, naa) {
    var nye = [];
    s.xp += xp;
    while (s.nivaa < D.maksNivaa && s.xp >= D.xpNeste[s.nivaa]) {
      s.xp -= D.xpNeste[s.nivaa];
      s.nivaa++;
      nye.push(giNivaa(s, s.nivaa, naa));
      if (s.gaver) s.gaver.uaapnet.push({ kilde: 'nivaa', levert: true });   // gaveeske for hvert nytt nivå (0.12.0)
    }
    return nye;
  }

  // ---------- Lager ----------
  function lagerType(v) { return D.avlinger[v] ? 'silo' : 'lave'; }
  function kapasitet(s, type) { return D.ved(type === 'silo' ? D.silo : D.lave, s.nivaa); }
  function bruk(s, type) { var n = 0; for (var v in s.lager) if (lagerType(v) === type) n += s.lager[v]; return n; }
  function plass(s, type) { return kapasitet(s, type) - bruk(s, type); }
  function har(s, inn) { for (var v in inn) if ((s.lager[v] || 0) < inn[v]) return false; return true; }
  function ta(s, inn) { for (var v in inn) { s.lager[v] -= inn[v]; if (!s.lager[v]) delete s.lager[v]; } }
  function legg(s, v, n) { s.lager[v] = (s.lager[v] || 0) + n; }

  // ---------- Åkre ----------
  function akerStatus(f, naa) { return !f.avling ? 'tom' : naa >= f.slutt ? 'moden' : 'vokser'; }
  function bonusAktiv(s, naa) { return !!(s.gaver && s.gaver.bonus > (naa || 0)); }   // «gratis i en måned» fra gaveesken: gratis å plante og gratis fôrkvern
  function kanPlante(s, i, avling, naa) {
    var f = s.akre[i], A = D.avlinger[avling];
    if (!f || !A) return 'ukjent';
    if (f.avling) return 'opptatt';
    if (A.nivaa > s.nivaa) return 'laast';
    if (bonusAktiv(s, naa)) return null;
    if ((s.lager[avling] || 0) > 0) return null;
    if (A.gratis) return null;
    if (!s.akre.some(function (a) { return a.avling === avling; })) return null;   // Progresjonsregel F2: 0 i silo og ingen på åkrene gir gratis frø
    return 'ingen-fro';
  }
  function plant(s, i, avling, naa) {
    var g = kanPlante(s, i, avling, naa); if (g) return { ok: false, grunn: g };
    var f = s.akre[i], gratis = !(s.lager[avling] > 0) || bonusAktiv(s, naa);
    if (!gratis) ta(s, mk(avling, 1));
    f.avling = avling; f.start = naa; f.slutt = naa + D.avlinger[avling].tid * 1000;
    return { ok: true, gratis: gratis };
  }
  function host(s, i, naa) {
    var f = s.akre[i];
    if (!f || akerStatus(f, naa) !== 'moden') return { ok: false, grunn: 'ikke-moden' };
    if (plass(s, 'silo') < 2) return { ok: false, grunn: 'silo-full' };
    var a = f.avling, A = D.avlinger[a];
    legg(s, a, 2); f.avling = null; f.start = 0; f.slutt = 0; s.stat.hostet++;
    return { ok: true, vare: a, antall: 2, xp: A.xp, nye: giXP(s, A.xp, naa) };
  }

  // ---------- Dyr ----------
  function dyrStatus(d, naa) { return d.slutt === null ? 'sulten' : naa >= d.slutt ? 'klar' : 'spiser'; }
  function mat(s, art, naa) {
    var A = D.dyr[art], liste = s.dyr[art] || [], n = 0;
    for (var i = 0; i < liste.length; i++) {
      if (liste[i].slutt !== null) continue;
      if (!(s.lager[A.spiser] > 0)) break;
      ta(s, mk(A.spiser, 1)); liste[i].slutt = naa + A.tid * 1000; n++; s.stat.matet++;
    }
    var sultne = liste.filter(function (d) { return d.slutt === null; }).length;
    return { ok: n > 0, antall: n, grunn: n ? null : (sultne ? 'mangler-for' : 'ingen-sultne') };
  }
  function samleDyr(s, art, naa) {
    var A = D.dyr[art], liste = s.dyr[art] || [], n = 0, full = false, nye = [];
    for (var i = 0; i < liste.length; i++) {
      if (dyrStatus(liste[i], naa) !== 'klar') continue;
      if (plass(s, 'lave') < 1) { full = true; break; }
      legg(s, A.produkt, 1); liste[i].slutt = null; n++;
    }
    if (n) { if (art === 'hone') s.stat.egg += n; nye = giXP(s, A.xp * n, naa); }
    return { ok: n > 0, antall: n, vare: A.produkt, xp: A.xp * n, nye: nye, grunn: n ? null : full ? 'lave-full' : 'ingen-klare' };
  }

  // ---------- Produksjon ----------
  function uferdige(b, naa) { return b.ko.filter(function (j) { return naa < j.slutt; }); }
  // 0.37.0 Gavemaskinen pakker inn én ting du har laget i et bygg (Even 20.11: «en ting du har laget»). Ikke fôr, ikke eventvarer
  function pakkbar(v) { return !!D.oppskrifter[v] && !D.erFor(v) && !(D.varer[v] && D.varer[v].arr); }
  function pakkbare(s) { return Object.keys(s.lager).filter(function (v) { return s.lager[v] > 0 && pakkbar(v); }).sort(function (a, b) { return s.lager[b] - s.lager[a] || (a < b ? -1 : 1); }); }
  function kanProdusere(s, bygg, vare, naa, pakk) {
    var b = s.bygg[bygg], o = D.oppskrifter[vare];
    if (!b || !o || o.bygg !== bygg) return 'ukjent';
    if (!b.eid) return 'ikke-bygd';
    if (o.nivaa > s.nivaa) return 'laast';
    // 0.20.2 (QA 17.11): festens bygg lager bare ting mens festen er åpen. Ellers fyller festvarene låven uten å kunne sendes
    if (D.bygg[bygg] && D.bygg[bygg].arr && D.arr[D.bygg[bygg].arr].maned !== maned(naa)) return 'stengt';
    if (o.krever && arrTrinn(s, o.krever.arr) < o.krever.trinn) return 'laast';
    if (D.bygg[bygg] && D.bygg[bygg].selv) return 'selv';   // 0.32.0: treet starter selv
    if (uferdige(b, naa).length >= D.koPlasser) return 'ko-full';
    if (!gratis && !(bygg === 'forkvern' && bonusAktiv(s, naa)) && !har(s, o.inn)) return 'mangler';
    if (o.pakk && !gratis) { if (pakk ? !(pakkbar(pakk) && (s.lager[pakk] || 0) >= o.pakk) : !pakkbare(s).length) return 'mangler-pakk'; }
    return null;
  }
  function produser(s, bygg, vare, naa, pakk) {
    var g = kanProdusere(s, bygg, vare, naa, pakk); if (g) return { ok: false, grunn: g };
    var b = s.bygg[bygg], o = D.oppskrifter[vare], u = uferdige(b, naa);
    var start = u.length ? u[u.length - 1].slutt : naa;     // jobbene går etter hverandre
    if (!gratis && !(bygg === 'forkvern' && bonusAktiv(s, naa))) ta(s, o.inn);
    var pakket = null; if (o.pakk && !gratis) { pakket = pakk || pakkbare(s)[0]; ta(s, mk(pakket, o.pakk)); }
    b.ko.push({ vare: vare, start: start, slutt: start + o.tid * 1000 });
    return { ok: true, pakket: pakket };
  }
  // 0.32.0 Bygg som lager varen sin selv (epletreet, Even 18.11): når køen er tom, starter en ny runde. Frukten venter til den blir plukket
  function selvStart(s, naa) { var n = 0;
    for (var bg in D.bygg) { var v = D.bygg[bg].selv, sb = s.bygg[bg]; if (!v || !sb || !sb.eid || sb.ko.length) continue;
      sb.ko.push({ vare: v, start: naa, slutt: naa + D.oppskrifter[v].tid * 1000 }); n++; }
    return n; }
  function hentProdukter(s, bygg, naa) {
    var b = s.bygg[bygg], n = 0, xp = 0, varer = {}, full = false;
    if (!b) return { ok: false, grunn: 'ukjent' };
    for (var i = 0; i < b.ko.length;) {
      var j = b.ko[i];
      if (naa < j.slutt) { i++; continue; }
      var ut = D.oppskrifter[j.vare].ut;
      if (plass(s, 'lave') < ut) { full = true; i++; continue; }
      legg(s, j.vare, ut); b.ko.splice(i, 1); n += ut; s.telt[j.vare] = (s.telt[j.vare] || 0) + ut; xp += D.produktXP(j.vare); varer[j.vare] = (varer[j.vare] || 0) + ut; s.stat.laget += ut;
    }
    return { ok: n > 0, antall: n, varer: varer, xp: xp, nye: n ? giXP(s, xp, naa) : [], grunn: n ? null : full ? 'lave-full' : 'ingen-klare' };
  }
  // ---------- Fiskebrygga (0.27.0) ----------
  function kanKaste(s) { if (!s.omrader.elvebredden) return 'ikke-kjopt'; if (s.fiske.slutt !== null) return 'ute'; return null; }
  function kast(s, naa) { var g = kanKaste(s); if (g) return { ok: false, grunn: g }; s.fiske.slutt = naa + D.fiske.tid * 1000; return { ok: true }; }
  function fiskKlar(s, naa) { return s.fiske.slutt !== null && s.fiske.slutt <= naa; }
  function halInn(s, naa) {
    if (s.fiske.slutt === null) return { ok: false, grunn: 'ikke-kastet' }; if (s.fiske.slutt > naa) return { ok: false, grunn: 'venter' };
    if (plass(s, 'lave') < 1) return { ok: false, grunn: 'lave-full' };
    var sum = 0, i; for (i = 0; i < D.fiske.fisk.length; i++) sum += D.fiske.fisk[i][1]; var r = tilf(s) * sum, vare = D.fiske.fisk[0][0];
    for (i = 0; i < D.fiske.fisk.length; i++) { r -= D.fiske.fisk[i][1]; if (r < 0) { vare = D.fiske.fisk[i][0]; break; } }
    s.lager[vare] = (s.lager[vare] || 0) + 1; s.fiske.slutt = null; return { ok: true, vare: vare, xp: D.fiske.xp, nye: giXP(s, D.fiske.xp, naa) };
  }
  // ---------- Pyntebutikken (0.26.0) ----------
  function kanKjopePynt(s, type) { var P = D.pynt[type]; if (!P) return 'ukjent'; if (s.nivaa < D.pyntNivaa) return 'laast'; if (s.pynt.length >= D.pyntMaks) return 'fullt'; if (s.mynter < P.pris) return 'mynter'; return null; }
  function kjopPynt(s, type) { var g = kanKjopePynt(s, type); if (g) return { ok: false, grunn: g }; s.mynter -= D.pynt[type].pris; s.pyntNr++; var e = { id: 'k' + s.pyntNr, t: type, x: null, z: null, r: 0 }; s.pynt.push(e); return { ok: true, pynt: e }; }
  function selgPynt(s, id) { for (var i = 0; i < s.pynt.length; i++) if (s.pynt[i].id === id) { var m = Math.floor(D.pynt[s.pynt[i].t].pris * D.pyntRetur); s.mynter += m; s.pynt.splice(i, 1); return { ok: true, mynter: m }; } return { ok: false, grunn: 'ukjent' }; }
  function kjopBygg(s, bygg) {
    var b = s.bygg[bygg], B = D.bygg[bygg];
    if (!b || !B) return { ok: false, grunn: 'laast' };
    if (b.eid) return { ok: false, grunn: 'eid' };
    if (s.mynter < B.pris) return { ok: false, grunn: 'mynter' };
    s.mynter -= B.pris; b.eid = true;
    var nyeDyr = B.dyr ? giDyr(s, B.dyr) : 0;
    return { ok: true, dyr: nyeDyr };
  }
  // Et dyrehus gir dyrene sine når det er kjøpt (kyrne kommer med fjøset)
  function giDyr(s, art) { if (s.dyr[art]) return 0; var n = D.dyrAntall(art, s.nivaa); s.dyr[art] = []; for (var i = 0; i < n; i++) s.dyr[art].push({ slutt: null }); return n; }
  // ---------- Områder (Ivar 12.11) ----------
  function kanKjopeOmrade(s, id) {
    var O = D.omrader[id]; if (!O) return 'ukjent';
    if (s.omrader[id]) return 'eid'; if (s.nivaa < O.nivaa) return 'laast'; if (O.krever && !s.omrader[O.krever]) return 'krever'; if (O.krever2 && !s.omrader[O.krever2]) return 'krever'; if (s.mynter < O.pris) return 'mynter';
    return null;
  }
  function kjopOmrade(s, id) { var g = kanKjopeOmrade(s, id); if (g) return { ok: false, grunn: g }; s.mynter -= D.omrader[id].pris; s.omrader[id] = true; return { ok: true }; }

  // ---------- Markedsbua (progresjonsregel F3) ----------
  function kanSelge(v) { return !D.erFor(v) && !(D.varer[v] && D.varer[v].arr); }
  function selg(s, v, n) {
    if (!kanSelge(v)) return { ok: false, grunn: 'for' };
    n = Math.min(n, s.lager[v] || 0);
    if (n <= 0) return { ok: false, grunn: 'tom' };
    ta(s, mk(v, n)); var m = D.pris(v) * n; s.mynter += m; s.stat.solgt += n;
    return { ok: true, antall: n, mynter: m };
  }

  // ---------- Bestillinger (progresjonsregel F5) ----------
  // Tilfeldige valg bruker et frø som ligger i tilstanden. Da gir samme tilstand samme bestilling, og reglene kan testes.
  function tilf(s) { s.best.fro = (Math.imul(s.best.fro, 1103515245) + 12345) & 0x7fffffff; return s.best.fro / 2147483648; }   // Math.imul: heltall uten tap av presisjon (QA 10.11)
  // Kan spilleren lage varen nå? Avling: låst opp. Dyreprodukt: har dyret. Produkt: har bygget (eller har snart råd til det) og kan lage alle råvarene.
  function kanLage(s, v, dybde, naa) {   // naa = true: bare det spilleren kan lage nå, med bygg som er kjøpt (gåtene)
    if ((dybde || 0) > 6 || D.nivaaFor(v) > s.nivaa || D.nivaaFor(v) > D.innholdTil) return false;
    if (D.avlinger[v]) return true;
    for (var d in D.dyr) if (D.dyr[d].produkt === v) return !!s.dyr[d] && kanLage(s, D.dyr[d].spiser, (dybde || 0) + 1, naa);
    var o = D.oppskrifter[v]; if (!o) return false;
    if (o.krever && arrTrinn(s, o.krever.arr) < o.krever.trinn) return false;
    var b = s.bygg[o.bygg]; if (!b || (!b.eid && (naa || D.bygg[o.bygg].pris > s.mynter + 300))) return false;
    for (var k in o.inn) if (!kanLage(s, k, (dybde || 0) + 1, naa)) return false;
    return true;
  }
  function bestPool(s) {
    var alle = Object.keys(D.avlinger).concat(Object.keys(D.varer));
    return alle.filter(function (v) { return !D.erFor(v) && !(D.varer[v] && D.varer[v].arr) && kanLage(s, v) && D.kjedeTid(v) <= D.bestillinger.maksKjede; });
  }
  function bestVerdi(varer) { var v = 0; for (var k in varer) v += D.verdi(k) * varer[k]; return v; }
  function nyBestilling(s, naa) {
    var pool = bestPool(s); if (!pool.length) return null;
    var vekt = pool.map(function (v) { return 1 + D.nivaaFor(v) / 3; }), sum = vekt.reduce(function (a, b) { return a + b; }, 0);
    var trekk = function () { var x = tilf(s) * sum; for (var i = 0; i < pool.length; i++) { x -= vekt[i]; if (x <= 0) return pool[i]; } return pool[pool.length - 1]; };
    var valg = s.nivaa >= 7 ? [1, 1, 2, 2, 3] : [1, 2], k = valg[Math.floor(tilf(s) * valg.length)], varer = {};
    for (var j = 0; j < k; j++) { var v = trekk(), q = D.avlinger[v] ? 2 + Math.floor(tilf(s) * 4) : 1 + Math.floor(tilf(s) * 3); varer[v] = Math.min(12, (varer[v] || 0) + q); }
    var verdi = bestVerdi(varer);
    return { id: 'b' + (++s.best.nr), varer: varer, mynter: D.bestillingMynter(verdi), xp: D.bestillingXP(verdi), siden: naa };
  }
  function bestPlasser(s) { return s.nivaa >= D.bestillinger.nivaa ? D.ved(D.bestillinger.plasser, s.nivaa) : 0; }
  function fyllBestillinger(s, naa) {
    var n = 0, maks = bestPlasser(s);
    while (s.best.liste.length < maks) { var o = nyBestilling(s, naa); if (!o) break; s.best.liste.push(o); n++; }
    return n;
  }
  function kanLevere(s, i) { var o = s.best.liste[i]; return !!o && har(s, o.varer); }
  // Leverer bestillingen: varene tas fra lageret, mynter og XP gis, og en ny bestilling tar plassen. Kan ikke leveres to ganger, for den gamle er borte.
  function lever(s, i, naa) {
    var o = s.best.liste[i]; if (!o) return { ok: false, grunn: 'ukjent' };
    if (!har(s, o.varer)) return { ok: false, grunn: 'mangler' };
    ta(s, o.varer); s.mynter += o.mynter; s.stat.levert++;
    var ny = nyBestilling(s, naa); if (ny) s.best.liste[i] = ny; else s.best.liste.splice(i, 1);
    return { ok: true, mynter: o.mynter, xp: o.xp, varer: o.varer, nye: giXP(s, o.xp, naa) };
  }
  // Bytte er alltid gratis (F5)
  function byttBestilling(s, i, naa) {
    if (!s.best.liste[i]) return { ok: false, grunn: 'ukjent' };
    var gml = JSON.stringify(s.best.liste[i].varer), ny = null;
    for (var f = 0; f < 5; f++) { ny = nyBestilling(s, naa); if (!ny || JSON.stringify(ny.varer) !== gml) break; }   // helst ikke den samme om igjen
    if (!ny) return { ok: false, grunn: 'ingen' };
    s.best.liste[i] = ny; return { ok: true };
  }
  function boerByttes(s, i, naa) { var o = s.best.liste[i]; return !!o && !har(s, o.varer) && naa - o.siden >= D.bestillinger.bytteForslag * 1000; }

  // ---------- Kunder ved markedsbua (Even 11.11) ----------
  // En kunde ber om én vare spilleren kan lage. Ønsket lagres ikke: kjører kunden videre, skjer det ingenting.
  function kundePris(v, n) { return Math.round(D.pris(v) * n * D.kunder.faktor); }
  function nyKunde(s) {
    var pool = bestPool(s); if (!pool.length) return null;
    var v = pool[Math.floor(tilf(s) * pool.length)], n = D.avlinger[v] ? 2 + Math.floor(tilf(s) * 3) : 1 + Math.floor(tilf(s) * 2);
    return { vare: v, antall: n, mynter: kundePris(v, n) };
  }
  // Prisen regnes ut her, ikke fra ønsket, så den alltid følger reglene.
  function selgTilKunde(s, k) {
    if (!k || !(D.avlinger[k.vare] || D.varer[k.vare]) || D.erFor(k.vare)) return { ok: false, grunn: 'ukjent' };
    var n = Math.max(1, Math.min(6, Math.floor(k.antall) || 1)), harN = s.lager[k.vare] || 0;
    if (harN < n) return { ok: false, grunn: 'mangler', mangler: n - harN };
    ta(s, mk(k.vare, n)); var m = kundePris(k.vare, n); s.mynter += m; s.stat.kunder++;
    return { ok: true, antall: n, mynter: m };
  }

  // ---------- Naboer på besøk (0.34.0, Even 19.11) ----------
  // En nabo ber om én, to eller tre ulike varer spilleren kan lage. Prisen regnes ut her, så den alltid følger reglene.
  function naboPris(liste) { var m = 0; for (var i = 0; i < liste.length; i++) m += Math.round(D.pris(liste[i].vare) * liste[i].antall * D.naboer.faktor); return m; }
  // 0.35.0: favoritten til en nabo er varer fra bestemte bygg, produktet til et dyr, eller avlinger
  function naboLiker(hvem, v) { var N = D.naboer.liste[hvem], l = N && N.liker; if (!l) return false;
    if (D.avlinger[v]) return l.indexOf('avling') >= 0; var o = D.oppskrifter[v]; if (o && l.indexOf(o.bygg) >= 0) return true;
    for (var a in D.dyr) if (D.dyr[a].produkt === v && l.indexOf(a) >= 0) return true; return false; }
  function nesteNabo(s) { var ids = Object.keys(D.naboer.liste); return ids[Math.floor(tilf(s) * ids.length)]; }
  function nyNabo(s, hvem) {
    if (!D.naboer.liste[hvem] || s.nivaa < D.naboer.nivaa) return null;
    var pool = bestPool(s).slice(); if (!pool.length) return null;
    var n = Math.min(pool.length, 1 + Math.floor(tilf(s) * D.naboer.maksTing)), liste = [];
    for (var i = 0; i < n; i++) { var fav = pool.filter(function (x) { return naboLiker(hvem, x); }), fra = fav.length && tilf(s) < D.naboer.likerSjanse ? fav : pool;
      var v = fra[Math.floor(tilf(s) * fra.length)]; pool.splice(pool.indexOf(v), 1); liste.push({ vare: v, antall: D.avlinger[v] ? 2 + Math.floor(tilf(s) * 3) : 1 + Math.floor(tilf(s) * 2) }); }
    return { hvem: hvem, liste: liste, mynter: naboPris(liste) };
  }
  function selgTilNabo(s, o) {
    if (!o || !D.naboer.liste[o.hvem] || !Array.isArray(o.liste) || !o.liste.length || o.liste.length > D.naboer.maksTing) return { ok: false, grunn: 'ukjent' };
    var liste = [], sett = {}, mangler = [], i;
    for (i = 0; i < o.liste.length; i++) { var v = o.liste[i].vare; if (sett[v] || !(D.avlinger[v] || D.varer[v]) || D.erFor(v)) return { ok: false, grunn: 'ukjent' }; sett[v] = true;
      var n = Math.max(1, Math.min(6, Math.floor(o.liste[i].antall) || 1)); liste.push({ vare: v, antall: n }); if ((s.lager[v] || 0) < n) mangler.push({ vare: v, antall: n - (s.lager[v] || 0) }); }
    if (mangler.length) return { ok: false, grunn: 'mangler', mangler: mangler };
    for (i = 0; i < liste.length; i++) ta(s, mk(liste[i].vare, liste[i].antall));
    var m = naboPris(liste); s.mynter += m; s.stat.kunder++; return { ok: true, mynter: m, liste: liste };
  }

  // ---------- Oppdrag (0.44.0, Even 7.12) ----------
  // Et oppdrag teller fra der telleren sto da det ble laget (start). Ingen tidsfrist. Premien regnes ut fra reglene, så lagringen kan ikke gi mer.
  var OPPD_TELLER = { host: function (s) { return s.stat.hostet; }, egg: function (s) { return s.stat.egg; }, mat: function (s) { return s.stat.matet; },
    lever: function (s) { return s.stat.levert; }, kunder: function (s) { return s.stat.kunder; }, gate: function (s) { return s.rebus.loste; },
    lag: function (s, v) { return s.telt[v] || 0; } };
  function oppdTeller(s, o) { return OPPD_TELLER[o.type](s, o.vare); }
  function oppdLagPool(s) {   // varer fra bygg spilleren eier, som ikke er for eller festvarer
    return Object.keys(D.oppskrifter).filter(function (v) { var o = D.oppskrifter[v], b = s.bygg[o.bygg];
      return D.varer[v] && !D.erFor(v) && !D.varer[v].arr && !D.bygg[o.bygg].arr && !D.bygg[o.bygg].selv && b && b.eid && kanLage(s, v, 0, true); }); }
  function oppdTyper(s) { var T = D.oppdrag.typer, ut = [];
    for (var t in T) { if (s.nivaa < (T[t].nivaa || D.oppdrag.nivaa)) continue;
      if ((t === 'egg' || t === 'mat') && !(s.dyr.hone && s.dyr.hone.length)) continue;
      if (t === 'lag' && !oppdLagPool(s).length) continue; ut.push(t); }
    return ut; }
  function oppdPremie(s, type, vare, maal) { var verdi = type === 'lag' ? D.verdi(vare) : D.oppdrag.typer[type].verdi;
    var m = Math.max(D.oppdrag.minMynter, Math.round(verdi * maal * D.oppdrag.myntFaktor));
    return { mynter: m, xp: Math.max(D.oppdrag.minXP, Math.round(m * D.oppdrag.xpAndel)) }; }
  function oppdMaal(s, type, vare) { var M = D.oppdrag.typer[type].maal, n = M[0] + M[1] * s.nivaa;
    if (type === 'lag') n = n + (D.kjedeTid(vare) < 300 ? 2 : 0);
    return Math.max(1, Math.min(D.oppdrag.maksMaal, Math.round(n + tilf(s) * 2))); }
  function nyttOppdrag(s, unnta) {
    var typer = oppdTyper(s), brukt = s.oppd.liste.map(function (o) { return o.type + (o.vare || ''); }).concat(unnta || []);
    var valg = typer.filter(function (t) { return t === 'lag' || brukt.indexOf(t) < 0; }); if (!valg.length) valg = typer; if (!valg.length) return null;
    var type = valg[Math.floor(tilf(s) * valg.length)], vare;
    if (type === 'lag') { var pool = oppdLagPool(s).filter(function (v) { return brukt.indexOf('lag' + v) < 0; }); if (!pool.length) pool = oppdLagPool(s); vare = pool[Math.floor(tilf(s) * pool.length)]; }
    var maal = oppdMaal(s, type, vare), p = oppdPremie(s, type, vare, maal), o = { id: 'o' + (++s.oppd.nr), type: type, maal: maal, mynter: p.mynter, xp: p.xp };
    if (vare) o.vare = vare; o.start = oppdTeller(s, o); return o; }
  function fyllOppdrag(s) { var n = 0; if (s.nivaa < D.oppdrag.nivaa) return 0;
    while (s.oppd.liste.length < D.oppdrag.plasser) { var o = nyttOppdrag(s); if (!o) break; s.oppd.liste.push(o); n++; } return n; }
  function oppdFremdrift(s, i) { var o = s.oppd.liste[i]; if (!o) return 0; return Math.max(0, Math.min(o.maal, oppdTeller(s, o) - o.start)); }
  function oppdKlar(s, i) { var o = s.oppd.liste[i]; return !!o && oppdFremdrift(s, i) >= o.maal; }
  function hentOppdrag(s, i, naa) { var o = s.oppd.liste[i]; if (!o) return { ok: false, grunn: 'ukjent' }; if (!oppdKlar(s, i)) return { ok: false, grunn: 'ikke-ferdig' };
    s.mynter += o.mynter; s.oppd.ferdig++; var ny = nyttOppdrag(s, [o.type + (o.vare || '')]); if (ny) s.oppd.liste[i] = ny; else s.oppd.liste.splice(i, 1);
    return { ok: true, mynter: o.mynter, xp: o.xp, nye: giXP(s, o.xp, naa) }; }
  function byttOppdrag(s, i) { var o = s.oppd.liste[i]; if (!o) return { ok: false, grunn: 'ukjent' }; if (oppdKlar(s, i)) return { ok: false, grunn: 'ferdig' };
    var ny = nyttOppdrag(s, [o.type + (o.vare || '')]); if (!ny) return { ok: false, grunn: 'ingen' }; s.oppd.liste[i] = ny; return { ok: true }; }   // alltid gratis

  // ---------- Tid ----------
  // Ingen ventetid kan bli lengre enn jobben selv. Det hindrer at en klokke som har gått bakover, låser spillet.
  function normaliserTid(s, naa) {
    s.akre.forEach(function (f) { if (f.avling) { var t = D.avlinger[f.avling].tid * 1000; if (f.slutt - naa > t) { f.slutt = naa + t; f.start = naa; } } });
    for (var art in s.dyr) { var t = D.dyr[art].tid * 1000; s.dyr[art].forEach(function (d) { if (d.slutt !== null && d.slutt - naa > t) d.slutt = naa + t; }); }
    for (var b in s.bygg) {
      var forrige = naa;
      s.bygg[b].ko.forEach(function (j) { var t = D.oppskrifter[j.vare].tid * 1000; if (j.slutt - Math.max(forrige, naa) > t) { j.slutt = Math.max(forrige, naa) + t; j.start = j.slutt - t; } forrige = j.slutt; });
    }
    s.best.liste.forEach(function (o) { if (o.siden > naa) o.siden = naa; });
    if (naa > s.sist) s.sist = naa;
  }

  // ---------- Lagring ----------
  var tall = function (x, d) { return typeof x === 'number' && isFinite(x) ? x : d; };
  // Godtar bare kjente felt og gyldige verdier. Returnerer null hvis lagringen ikke kan brukes (da startes et nytt spill, og den gamle beholdes som kopi).
  function valider(r, naa) {
    if (!r || typeof r !== 'object' || typeof r.v !== 'number') return null;
    if (r.v > VERSJON) return null;           // lagret av en nyere versjon: ikke rør den
    var s = ny(naa);
    s.nivaa = Math.max(1, Math.min(D.maksNivaa, Math.floor(tall(r.nivaa, 1))));
    // gi alt som følger med nivåene opp til lagret nivå (åkre, dyr, bygg), uten mynter og frø
    for (var n = 2; n <= s.nivaa; n++) { var m = s.mynter; var l = JSON.stringify(s.lager); giNivaa(s, n, naa); s.mynter = m; s.lager = JSON.parse(l); }
    s.xp = Math.max(0, tall(r.xp, 0)); s.mynter = Math.min(1e9, Math.max(0, Math.floor(tall(r.mynter, D.startMynter))));   // 0.39.2 (QA 21.11): urimelige tall kuttes
    s.seq = Math.max(0, Math.floor(tall(r.seq, 0))); s.opprettet = tall(r.opprettet, naa); s.sist = tall(r.sist, naa);
    s.lager = {};
    if (r.lager && typeof r.lager === 'object') for (var v in r.lager) if ((D.avlinger[v] || D.varer[v]) && tall(r.lager[v], 0) > 0) s.lager[v] = Math.min(9999, Math.floor(r.lager[v]));   // urimelige tall kuttes (QA 9.11)
    if (Array.isArray(r.akre)) r.akre.forEach(function (f, i) {
      if (!f || i >= s.akre.length) return; var a = s.akre[i];
      a.x = typeof f.x === 'number' && isFinite(f.x) ? f.x : null; a.z = typeof f.z === 'number' && isFinite(f.z) ? f.z : null;
      if (D.avlinger[f.avling]) { a.avling = f.avling; a.start = tall(f.start, naa); a.slutt = tall(f.slutt, naa); }
    });
    // Årstidsfester (0.16.0): antall sendt er det eneste som lagres. Premiene regnes ut fra tallet, så lagringen kan ikke gi mer enn reglene.
    if (r.arr && typeof r.arr === 'object') for (var aid in D.arr) { var ra = r.arr[aid]; if (!ra || typeof ra !== 'object' || s.nivaa < D.arr[aid].nivaa) continue;
      arrStart(s, aid); s.arr[aid].levert = Math.max(0, Math.min(9999, Math.floor(tall(ra.levert, 0)))); arrPremier(s, aid, 0); }
    if (r.kal && typeof r.kal === 'object') { s.kal.aar = Math.floor(tall(r.kal.aar, 0)); s.kal.stjerne = r.kal.stjerne === true;   // 0.38.0 julekalenderen
      if (Array.isArray(r.kal.apnet)) r.kal.apnet.forEach(function (d) { d = Math.floor(tall(d, 0)); if (d >= 1 && d <= 24 && s.kal.apnet.indexOf(d) < 0) s.kal.apnet.push(d); }); }
    if (r.skinn && typeof r.skinn === 'object' && typeof r.skinn.valgt === 'string' && s.skinn.eid[r.skinn.valgt]) s.skinn.valgt = r.skinn.valgt; else if (r.skinn && r.skinn.valgt === null) s.skinn.valgt = null;
    if (r.bygg && typeof r.bygg === 'object') for (var b in s.bygg) { var rb = r.bygg[b]; if (!rb || typeof rb !== 'object') continue;
      var sb = s.bygg[b]; sb.eid = sb.eid || rb.eid === true;
      sb.x = typeof rb.x === 'number' && isFinite(rb.x) ? rb.x : null; sb.z = typeof rb.z === 'number' && isFinite(rb.z) ? rb.z : null; sb.r = tall(rb.r, 0);
      if (Array.isArray(rb.ko)) rb.ko.slice(0, 6).forEach(function (j) { if (j && D.oppskrifter[j.vare] && D.oppskrifter[j.vare].bygg === b) sb.ko.push({ vare: j.vare, start: tall(j.start, naa), slutt: tall(j.slutt, naa) }); });
    }
    // Dyr: dyrehus som er kjøpt, gir dyrene sine. Kyr fra 0.9.x, der fjøset ikke fantes, tas ikke med.
    for (var hb in s.bygg) if (D.bygg[hb].dyr && s.bygg[hb].eid) giDyr(s, D.bygg[hb].dyr);
    for (var da in s.dyr) while (s.dyr[da].length < D.dyrAntall(da, s.nivaa)) s.dyr[da].push({ slutt: null });   // 0.22.0: lagringer fra før får dyrene som hører til nivået
    if (r.dyr && typeof r.dyr === 'object') for (var art in s.dyr) if (Array.isArray(r.dyr[art])) r.dyr[art].slice(0, D.dyrAntall(art, s.nivaa)).forEach(function (d, i) {
      if (i >= s.dyr[art].length) s.dyr[art].push({ slutt: null });
      s.dyr[art][i].slutt = d && typeof d.slutt === 'number' && isFinite(d.slutt) ? d.slutt : null;
    });
    if (Array.isArray(r.pynt)) r.pynt.slice(0, D.pyntMaks).forEach(function (e) { if (!e || !D.pynt[e.t]) return; s.pyntNr++; var ok = typeof e.x === 'number' && typeof e.z === 'number' && isFinite(e.x) && isFinite(e.z); s.pynt.push({ id: 'k' + s.pyntNr, t: e.t, x: ok ? e.x : null, z: ok ? e.z : null, r: Math.max(0, Math.min(3, Math.floor(tall(e.r, 0)))) }); });
    if (r.plasser && typeof r.plasser === 'object') for (var p in r.plasser) { var q = r.plasser[p]; if (q && typeof q.x === 'number' && typeof q.z === 'number' && isFinite(q.x) && isFinite(q.z)) s.plasser[p] = { x: q.x, z: q.z, r: tall(q.r, 0) }; }
    // Bestillinger: bare kjente varer og rimelige antall. Mynter og XP regnes ut på nytt, så lagringen kan ikke gi mer enn reglene.
    if (r.best && typeof r.best === 'object') {
      s.best.nr = Math.min(1e9, Math.max(0, Math.floor(tall(r.best.nr, 0)))); var fro = Math.floor(tall(r.best.fro, 1)); s.best.fro = fro >= 1 && fro < 2147483648 ? fro : 1;
      s.best.liste = [];
      if (Array.isArray(r.best.liste)) r.best.liste.slice(0, bestPlasser(s)).forEach(function (o) {
        if (!o || typeof o.varer !== 'object' || !o.varer) return; var varer = {}, n = 0;
        for (var v in o.varer) { var q = Math.floor(tall(o.varer[v], 0)); if ((D.avlinger[v] || D.varer[v]) && !D.erFor(v) && D.nivaaFor(v) <= D.innholdTil && q >= 1 && q <= 12 && n < 3) { varer[v] = q; n++; } }
        if (!n) return; var verdi = bestVerdi(varer);
        var id = typeof o.id === 'string' ? o.id.slice(0, 12) : ''; if (!id || s.best.liste.some(function (x) { return x.id === id; })) id = 'b' + (++s.best.nr);
        s.best.liste.push({ id: id, varer: varer, mynter: D.bestillingMynter(verdi), xp: D.bestillingXP(verdi), siden: tall(o.siden, naa) });
      });
    } else s.best.liste = [];
    fyllBestillinger(s, naa);
    if (r.omrader && typeof r.omrader === 'object') for (var om in D.omrader) if (r.omrader[om] === true && s.nivaa >= D.omrader[om].nivaa) s.omrader[om] = true;
    if (r.fiske && typeof r.fiske === 'object' && s.omrader.elvebredden && typeof r.fiske.slutt === 'number' && isFinite(r.fiske.slutt)) s.fiske.slutt = Math.min(r.fiske.slutt, naa + D.fiske.tid * 1000);
    if (r.rebus && typeof r.rebus === 'object') {
      if (typeof r.rebus.gate === 'string' && D.gater[r.rebus.gate] && D.nivaaFor(r.rebus.gate) <= s.nivaa) s.rebus.gate = r.rebus.gate;
      s.rebus.neste = Math.min(tall(r.rebus.neste, naa), naa + D.rebus.pause * 1000); s.rebus.loste = Math.max(0, Math.floor(tall(r.rebus.loste, 0)));
      if (Array.isArray(r.rebus.siste)) s.rebus.siste = r.rebus.siste.filter(function (v) { return typeof v === 'string' && D.gater[v]; }).slice(-4);
    }
    if (r.gaver && typeof r.gaver === 'object') {
      if (Array.isArray(r.gaver.uaapnet)) s.gaver.uaapnet = r.gaver.uaapnet.filter(function (g) { return g && (g.kilde === 'dag' || g.kilde === 'nivaa'); }).slice(0, 20).map(function (g) { return { kilde: g.kilde, levert: !!g.levert }; });
      if (typeof r.gaver.dag === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.gaver.dag)) s.gaver.dag = r.gaver.dag;
      s.gaver.bonus = Math.min(tall(r.gaver.bonus, 0), naa + (D.gave.bonusDager + 1) * 86400000); s.gaver.gullgard = r.gaver.gullgard === true; s.gaver.gullPaa = s.gaver.gullgard && r.gaver.gullPaa !== false;
      if (r.gaver.pynt && typeof r.gaver.pynt === 'object') D.gave.pynt.concat(D.arrPynt.filter(function (p) { return !!s.gaver.pynt[p]; })).forEach(function (p) { var q = r.gaver.pynt[p]; if (q && typeof q === 'object') s.gaver.pynt[p] = { x: typeof q.x === 'number' && isFinite(q.x) ? q.x : null, z: typeof q.z === 'number' && isFinite(q.z) ? q.z : null, r: [0, 1, 2, 3].indexOf(q.r) >= 0 ? q.r : 0 }; });
    }
    if (r.telt && typeof r.telt === 'object') for (var tv in r.telt) if (D.varer[tv]) { var tn = Math.floor(tall(r.telt[tv], 0)); if (tn > 0) s.telt[tv] = Math.min(1e7, tn); }   // 0.44.0
    if (r.oppl && typeof r.oppl === 'object') s.oppl.steg = Math.max(0, Math.floor(tall(r.oppl.steg, 0)));
    if (r.stat && typeof r.stat === 'object') for (var st in s.stat) s.stat[st] = Math.max(0, Math.floor(tall(r.stat[st], 0)));
    ['silo', 'lave'].forEach(function (type) {   // mer enn plassen i lageret kuttes (QA 9.11)
      var over = bruk(s, type) - kapasitet(s, type);
      Object.keys(s.lager).sort(function (a, b) { return s.lager[b] - s.lager[a]; }).forEach(function (v) {
        if (over <= 0 || lagerType(v) !== type) return; var n = Math.min(over, s.lager[v]); s.lager[v] -= n; over -= n; if (!s.lager[v]) delete s.lager[v]; });
    });
    s.oppd.liste = [];   // giNivaa over har laget oppdrag før tellerne var lest inn
    if (r.oppd && typeof r.oppd === 'object' && s.nivaa >= D.oppdrag.nivaa) {   // 0.44.0 oppdragene: premien regnes ut på nytt, og fremdriften kan ikke være lagret høyere enn telleren
      s.oppd.nr = Math.min(1e9, Math.max(0, Math.floor(tall(r.oppd.nr, 0)))); s.oppd.ferdig = Math.min(1e7, Math.max(0, Math.floor(tall(r.oppd.ferdig, 0))));
      if (Array.isArray(r.oppd.liste)) r.oppd.liste.slice(0, D.oppdrag.plasser).forEach(function (o) {
        if (!o || !D.oppdrag.typer[o.type] || oppdTyper(s).indexOf(o.type) < 0) return; if (o.type === 'lag' && (typeof o.vare !== 'string' || oppdLagPool(s).indexOf(o.vare) < 0)) return;
        var q = { id: typeof o.id === 'string' ? o.id.slice(0, 12) : 'o' + (++s.oppd.nr), type: o.type, maal: Math.max(1, Math.min(D.oppdrag.maksMaal, Math.floor(tall(o.maal, 1)))) };
        if (o.type === 'lag') q.vare = o.vare; var p = oppdPremie(s, q.type, q.vare, q.maal); q.mynter = p.mynter; q.xp = p.xp;
        var na = oppdTeller(s, q); q.start = Math.min(na, Math.max(0, Math.floor(tall(o.start, na)))); s.oppd.liste.push(q); });
    }
    fyllOppdrag(s);
    normaliserTid(s, naa);
    return s;
  }

  // ---------- Rebus' gåter (0.11.0, Even 13.11) ----------
  // Rebus stiller en gåte om en vare. Spilleren svarer ved å gi ham varen. Riktig svar gir mynter og XP, feil svar koster ingenting.
  function gatePool(s) { return Object.keys(D.gater).filter(function (v) { return kanLage(s, v, 0, true); }); }
  function nyGate(s, naa) {
    if (s.nivaa < D.rebus.nivaa) return null;
    var pool = gatePool(s).filter(function (v) { return s.rebus.siste.indexOf(v) < 0; }); if (!pool.length) pool = gatePool(s); if (!pool.length) return null;
    var v = pool[Math.floor(tilf(s) * pool.length)]; s.rebus.gate = v; s.rebus.siste = s.rebus.siste.concat(v).slice(-4); return v;
  }
  function harGate(s, naa) { if (!s.rebus.gate && naa >= s.rebus.neste) nyGate(s, naa); return s.rebus.gate; }
  function gateLonn(v) { return { mynter: Math.round(D.pris(v) * D.rebus.myntFaktor + D.rebus.myntPluss), xp: D.rebus.xp + D.nivaaFor(v) }; }
  function svarGate(s, v, naa) {
    var g = s.rebus.gate; if (!g) return { ok: false, grunn: 'ingen' };
    if (v !== g) return { ok: false, grunn: 'feil' };
    var l = gateLonn(v); s.mynter += l.mynter; s.rebus.gate = null; s.rebus.neste = naa + D.rebus.pause * 1000; s.rebus.loste++;
    return { ok: true, vare: v, mynter: l.mynter, xp: l.xp, nye: giXP(s, l.xp, naa) };
  }
  function byttGate(s, naa) { if (!s.rebus.gate) return null; var gml = s.rebus.gate; s.rebus.gate = null; var ny2 = nyGate(s, naa); if (!ny2) s.rebus.gate = gml; return s.rebus.gate; }

  // ---------- Gaveesker (0.12.0, Even 14.11, godkjent av Ivar 14.11) ----------
  // Én gratis eske per dag (Blomsterkatten har den med) og én per nytt nivå. Kan aldri kjøpes. Ingen rekke av dager, og esken venter til den åpnes.
  // Sjansene står i D.gave.sjanser og vises på kortet. Superrar gir gullpynt, som bare er pynt. Har du all pynten, får du mynter i stedet.
  function giDagsgave(s, dato) { if (s.gaver.dag === dato) return false; s.gaver.dag = dato; s.gaver.uaapnet.push({ kilde: 'dag', levert: false }); return true; }
  function leverGaver(s) { var n = 0; s.gaver.uaapnet.forEach(function (g) { if (!g.levert) { g.levert = true; n++; } }); return n; }
  function klareGaver(s) { return s.gaver.uaapnet.filter(function (g) { return g.levert; }).length; }
  function aapneGave(s, naa) {
    var i = -1; s.gaver.uaapnet.some(function (g, j) { if (g.levert) { i = j; return true; } return false; }); if (i < 0) return { ok: false, grunn: 'ingen' };
    var gave = s.gaver.uaapnet.splice(i, 1)[0], G = D.gave;
    // 0.12.1 (Even 14.11): én liste med premier og sjanser. Gaven for nytt nivå gir aldri bare penger
    var r = { ok: true, kilde: gave.kilde, mynter: 0, xp: 0, nye: [] };
    var avl = Object.keys(D.avlinger).filter(function (a) { return D.avlinger[a].nivaa <= s.nivaa; }),
        ferdig = Object.keys(D.gater).filter(function (v) { return !D.avlinger[v] && kanLage(s, v, 0, true); }),
        voksende = s.akre.filter(function (f) { return f.avling && f.slutt > naa; }),
        bygg = Object.keys(D.bygg).filter(function (b) { var B = D.bygg[b]; return !B.arr && s.bygg[b] && !s.bygg[b].eid && B.nivaa <= Math.min(s.nivaa, D.innholdTil); })
          .sort(function (a, b) { return D.bygg[a].pris - D.bygg[b].pris; });
    function vare(liste, n) { var v = liste[Math.floor(tilf(s) * liste.length)]; if (plass(s, lagerType(v)) >= n) { legg(s, v, n); r.vare = v; r.antall = n; } else r.mynter += D.pris(v) * n; }
    var liste = G.premier.filter(function (p) { return !(gave.kilde === 'nivaa' && p[0] === 'mynter'); }), sum = 0, tot = 0;
    liste.forEach(function (p) { tot += p[1]; });
    var x = tilf(s) * tot, pr = liste[liste.length - 1];
    for (var k = 0; k < liste.length; k++) { sum += liste[k][1]; if (x < sum) { pr = liste[k]; break; } }
    r.premie = pr[0]; r.sjeldenhet = pr[3] || 'vanlig'; var n = pr[2];
    if (pr[0] === 'mynter') r.mynter = n[0] + Math.floor(tilf(s) * (n[1] - n[0] + 1));
    else if (pr[0] === 'xp') { r.xp = n; r.nye = giXP(s, n, naa); }
    else if (pr[0] === 'frovarer') { if (ferdig.length && tilf(s) < 0.5) vare(ferdig, 2); else vare(avl, 4); }
    else if (pr[0] === 'maskin') { if (bygg.length) { r.bygg = bygg[0]; s.bygg[r.bygg].eid = true; if (D.bygg[r.bygg].dyr) r.dyr = giDyr(s, D.bygg[r.bygg].dyr); } else r.mynter = G.maskinMynter; }
    else if (pr[0] === 'superhost') { if (voksende.length) { voksende.forEach(function (f) { f.slutt = naa; }); r.superhost = voksende.length; } else vare(avl, 4); }
    else if (pr[0] === 'maned') { s.gaver.bonus = Math.max(s.gaver.bonus || 0, naa) + G.bonusDager * 86400000; r.bonus = s.gaver.bonus; }
    else if (pr[0] === 'pynt') { var ny = G.pynt.filter(function (p) { return !s.gaver.pynt[p]; }); if (ny.length) { r.pynt = ny[Math.floor(tilf(s) * ny.length)]; s.gaver.pynt[r.pynt] = { x: null, z: null, r: 0 }; } else r.mynter = G.superrarMynter; }
    else if (pr[0] === 'gullgard') { if (!s.gaver.gullgard) { s.gaver.gullgard = true; s.gaver.gullPaa = true; r.gullgard = true; } else r.mynter = G.superrarMynter; }
    s.mynter += r.mynter; return r;
  }

  // ---------- Årstidsfester (0.16.0, Even 11.11 og 15.11) ----------
  // Festen er åpen i sin måned. Spilleren lager festens vare og sender den med varebilen. Premiene kommer trinnvis etter hvor mye som er sendt.
  // Ingenting går tapt: det som er sendt, står til neste år, og premiene er permanente (hattene på dyrene vises bare i festmåneden).
  // Måneden (1–12) for et tidspunkt. Testmodus kan overstyre med L.settManed(n)
  // Admin i testversjonen (0.21.0): lage uten råvarer. Av som standard, og slås bare på fra adminpanelet
  var gratis = false;
  function settGratis(b) { gratis = !!b; }
  var manedTest = null;
  function maned(naa) { return manedTest || new Date(naa).getMonth() + 1; }
  function settManed(n) { manedTest = n >= 1 && n <= 12 ? n : null; }
  function arrId(s, maned) { for (var id in D.arr) if (D.arr[id].maned === maned && s.nivaa >= D.arr[id].nivaa) return id; return null; }
  function arrStart(s, id) {
    var A = D.arr[id]; if (!A) return false;
    if (!s.arr[id]) s.arr[id] = { levert: 0 };
    for (var b in D.bygg) if (D.bygg[b].arr === id && !s.bygg[b]) s.bygg[b] = { eid: !!(D.bygg[b].tre || D.bygg[b].kal), x: null, z: null, r: 0, ko: [] };   // 0.37.0: alle eventbygg. Juletreet er gratis og står der med en gang
    return true;
  }
  function arrTrinn(s, id) { var a = s.arr && s.arr[id], n = 0; if (!a || !D.arr[id]) return 0; D.arr[id].trinn.forEach(function (t) { if (a.levert >= t.n) n++; }); return n; }
  function arrHar(s, id, premie) { var A = D.arr[id]; if (!A) return false; var n = arrTrinn(s, id); return A.trinn.some(function (t, i) { return t.premie === premie && i < n; }); }
  // Gir premiene for trinnene fra og med «fra». Skinn og pynt lagres som eid. Hatter og oppskrift følger av antall sendt.
  function arrPremier(s, id, fra) {
    var nye = D.arr[id].trinn.slice(fra, arrTrinn(s, id));
    nye.forEach(function (t) {
      if (t.premie === 'skinn') s.skinn.eid[t.skinn] = true;
      if (t.premie === 'pynt' && !s.gaver.pynt[t.pynt]) s.gaver.pynt[t.pynt] = { x: null, z: null, r: 0 };
    });
    return nye;
  }
  function arrLever(s, id, maned, naa) {
    var A = D.arr[id]; if (!A || arrId(s, maned) !== id) return { ok: false, grunn: 'stengt' };
    arrStart(s, id);
    var n = s.lager[A.vare] || 0; if (n <= 0) return { ok: false, grunn: 'mangler' };
    var for0 = arrTrinn(s, id); ta(s, mk(A.vare, n)); s.arr[id].levert = Math.min(9999, s.arr[id].levert + n);
    var m = D.pris(A.vare) * n; s.mynter += m;
    var premier = arrPremier(s, id, for0);
    premier.forEach(function (t) { if (t.premie === 'skinn') s.skinn.valgt = t.skinn; });
    return { ok: true, antall: n, mynter: m, xp: A.xp * n, premier: premier, nye: giXP(s, A.xp * n, naa) };
  }
  // ---------- Julekalenderen (0.38.0, Even 20.11) ----------
  // 24 luker i desember. Dagens luke og alle tidligere luker kan åpnes, også i romjula, så ingen taper på å stå over en dag (forslag fra Claude).
  // Innholdet er forslag til en voksen har godkjent det. Luke 24 gir gullstjernen til toppen av juletreet, og den beholdes
  var dagTest = null;
  function settDag(n) { dagTest = n >= 1 && n <= 31 ? n : null; }
  function kalAar(s, naa) { var aar = new Date(naa).getFullYear(); if (s.kal.aar !== aar) { s.kal.aar = aar; s.kal.apnet = []; } }
  function kanAapneLuke(s, dag, naa) {
    if (maned(naa) !== 12) return 'stengt'; if (s.nivaa < D.arr.jul.nivaa) return 'laast'; if (!(dag >= 1 && dag <= 24)) return 'ukjent';
    kalAar(s, naa); if (s.kal.apnet.indexOf(dag) >= 0) return 'apnet'; if (dag > (dagTest || new Date(naa).getDate())) return 'senere';
    return null;
  }
  function aapneLuke(s, dag, naa) {
    var g = kanAapneLuke(s, dag, naa); if (g) return { ok: false, grunn: g };
    var L2 = D.kal.luker[dag - 1], r = { ok: true, dag: dag, type: L2[0], antall: L2[1], mynter: 0, premier: [] };
    s.kal.apnet.push(dag);
    if (L2[0] === 'mynter') { s.mynter += L2[1]; r.mynter = L2[1]; }
    else if (L2[0] === 'pepperkaker') { arrStart(s, 'jul'); var f = arrTrinn(s, 'jul'); s.arr.jul.levert = Math.min(9999, s.arr.jul.levert + L2[1]); r.premier = arrPremier(s, 'jul', f); r.premier.forEach(function (t) { if (t.premie === 'skinn') s.skinn.valgt = t.skinn; }); }
    else if (L2[0] === 'stjerne') { s.kal.stjerne = true; s.mynter += L2[1]; r.mynter = L2[1]; }
    else { s.lager[L2[0]] = Math.min(9999, (s.lager[L2[0]] || 0) + L2[1]); r.vare = L2[0]; }   // varer i lageret, også om låven er full
    return r;
  }
  /* 0.21.2 (QA 18.11, Even 18.11): festvarer som er til overs når festen er slutt, hentes av bilen. Spilleren får samme pris som i festen,
     men ingen XP og ingen framgang i festen. Uferdige og ferdige varer i køen på festbyggene regnes med. Da sperrer de ikke låven resten av året.
     0.39.0: alle varer og bygg som hører til festen (Vinter i Elvedal har gavepapir og julegaver, og to maskiner) */
  function arrRydd(s, maned) {
    var antall = 0, mynter = 0, varer = {};
    for (var id in D.arr) { var A = D.arr[id]; if (A.maned === maned) continue;
      for (var v in D.varer) { if (D.varer[v].arr !== id) continue; var n = s.lager[v] || 0; if (n > 0) { delete s.lager[v]; varer[v] = (varer[v] || 0) + n; } }
      for (var b in D.bygg) { var bg = s.bygg[b]; if (D.bygg[b].arr !== id || !bg || !bg.ko || !bg.ko.length) continue;
        bg.ko.forEach(function (j) { if (j && D.oppskrifter[j.vare]) varer[j.vare] = (varer[j.vare] || 0) + D.oppskrifter[j.vare].ut; }); bg.ko = []; } }
    for (var w in varer) { antall += varer[w]; mynter += D.pris(w) * varer[w]; }
    s.mynter += mynter; return { antall: antall, mynter: mynter, varer: varer };
  }
  function velgSkinn(s, id) { if (id && !s.skinn.eid[id]) return false; s.skinn.valgt = id || null; return true; }

  function mk(v, n) { var o = {}; o[v] = n; return o; }

  var L = {
    VERSJON: VERSJON, D: D, ny: ny, giXP: giXP, giNivaa: giNivaa,
    lagerType: lagerType, kapasitet: kapasitet, bruk: bruk, plass: plass, har: har,
    akerStatus: akerStatus, kanPlante: kanPlante, plant: plant, host: host,
    dyrStatus: dyrStatus, mat: mat, samleDyr: samleDyr,
    uferdige: uferdige, kanProdusere: kanProdusere, produser: produser, hentProdukter: hentProdukter, kjopBygg: kjopBygg,
    kanLage: kanLage, bestPool: bestPool, nyBestilling: nyBestilling, bestPlasser: bestPlasser, fyllBestillinger: fyllBestillinger, kanLevere: kanLevere, lever: lever, byttBestilling: byttBestilling, boerByttes: boerByttes,
    giDyr: giDyr, kanKjopeOmrade: kanKjopeOmrade, kjopOmrade: kjopOmrade,
    nyKunde: nyKunde, selgTilKunde: selgTilKunde, kundePris: kundePris, nyNabo: nyNabo, selgTilNabo: selgTilNabo, naboLiker: naboLiker, nesteNabo: nesteNabo,
    kanSelge: kanSelge, selg: selg, normaliserTid: normaliserTid, valider: valider,
    nyGate: nyGate, harGate: harGate, svarGate: svarGate, byttGate: byttGate, gateLonn: gateLonn,
    kanKaste: kanKaste, kast: kast, fiskKlar: fiskKlar, halInn: halInn, kanKjopePynt: kanKjopePynt, kjopPynt: kjopPynt, selgPynt: selgPynt, maned: maned, settManed: settManed, settGratis: settGratis, arrId: arrId, arrStart: arrStart, settDag: settDag, kanAapneLuke: kanAapneLuke, aapneLuke: aapneLuke, pakkbar: pakkbar, pakkbare: pakkbare, arrTrinn: arrTrinn, selvStart: selvStart, arrHar: arrHar, arrLever: arrLever, arrRydd: arrRydd, velgSkinn: velgSkinn,
    oppdTeller: oppdTeller, oppdLagPool: oppdLagPool, nyttOppdrag: nyttOppdrag, fyllOppdrag: fyllOppdrag, oppdFremdrift: oppdFremdrift, oppdKlar: oppdKlar, hentOppdrag: hentOppdrag, byttOppdrag: byttOppdrag,
    giDagsgave: giDagsgave, bonusAktiv: bonusAktiv, leverGaver: leverGaver, klareGaver: klareGaver, aapneGave: aapneGave
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = L; else rot.MBLogikk = L;
})(typeof window !== 'undefined' ? window : globalThis);
