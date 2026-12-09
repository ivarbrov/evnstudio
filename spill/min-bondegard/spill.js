/* Min Bondegård – spillet (0.8.0)
   Bygger på den grafiske testscenen 0.7.4 (samme verden, modeller og dyr). Spillreglene ligger i logikk.js, tallene i data.js.
   Denne fila kobler reglene til verden: åkre og bygg som kan flyttes, robotens jobber, grensesnittet, lagring og opplæringen. */
'use strict';
const L = window.MBLogikk, D = window.MB_DATA;
const SPILLVERSJON = window.MB_VERSJON;
const TESTMODUS = new URLSearchParams(location.search).has('test');
if (TESTMODUS) document.body.classList.add('test');
/* 0.18.0: admin, se nederst i fila */
/* 0.21.0 (Even 17.11, QA 17.11): admin finnes bare i den private forhåndsvisningen (MB_ADMIN) og på utviklerens egen maskin. Adressen ?test&admin virker ikke på evnstudio.no */
const ADMIN = !!window.MB_ADMIN || (TESTMODUS && new URLSearchParams(location.search).has('admin') && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname));
if (ADMIN) { D.dyr.geit.nivaa = D.oppskrifter.geitefor.nivaa = D.bygg.geitefjos.nivaa = D.maksNivaa; }   /* 0.32.0 (Even 18.11): geitene hører til nivå 26, men admin har dem i testversjonen mens nivåene bygges */
if (ADMIN) { window.MB_ZOOM_MAKS = 400; camera.far = 1200; camera.updateProjectionMatrix(); }   /* 0.27.1 (Even 18.11): admin kan zoome langt ut */
const admLager = () => { try { return JSON.parse(localStorage.getItem('mb-admin') || '{}'); } catch (e) { return {}; } };
const adm = {gratis: false, x5: false, forrige: null, regn: [], biler: [], regnT: 0};
const LAGRING = TESTMODUS ? 'evn-min-bondegard-test' : 'evn-min-bondegard-v1';
const $ = id => document.getElementById(id);
const naa = () => Date.now();
const fmtTid = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return s >= 60 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : s + ' s'; };
const navn = v => D.info(v).navn, ikon = v => D.info(v).ikon;
if (matchMedia('(pointer:coarse)').matches) document.documentElement.classList.add('touch');
addEventListener('pointerdown', e => document.documentElement.classList.toggle('touch', e.pointerType === 'touch'), {passive: true, capture: true});

// Det som er laget i denne versjonen. Resten av nivå 1–10 ligger i data.js og kommer i fase 2–4.
const I_SPILLET = {avlinger: ['hvete', 'mais', 'erter', 'sukkerror', 'gulrot', 'gresskar', 'potet'], bygg: ['blabaerbusk', 'julekalender', 'forkvern', 'bakeri', 'meieri', 'fjos', 'sukkerverk', 'popkorn', 'kjokken', 'grisebinge', 'paibakeri', 'sauefjos', 'vevstol', 'geitefjos', 'epletre', 'bikube', 'festbord', 'gavepapirmaskin', 'gavemaskin', 'juletre'], dyr: ['hone', 'ku', 'gris', 'sau', 'geit'], omrader: ['enga', 'skogkanten', 'jordet', 'ostjordet', 'bakjordet', 'elvebredden', 'frukthagen']};   /* 0.9.8: meieri, fjøs og kyr (Ivar 12.11) */

/* ======================= Lagring (F2, F3) ======================= */
let s = null, lagringFeilet = false;
function lesLagring() {
  let raw = null;
  try { raw = localStorage.getItem(LAGRING); } catch (e) {}
  if (raw === null) return {s: L.ny(naa()), ny: true};
  let obj = null; try { obj = JSON.parse(raw); } catch (e) {}
  const v = L.valider(obj, naa());
  if (v) return {s: v, ny: false, sist: obj && typeof obj.sist === 'number' ? obj.sist : v.sist};
  try { const gml = localStorage.getItem(LAGRING + '-kopi'); if (gml !== null && gml !== raw) localStorage.setItem(LAGRING + '-kopi2', gml); localStorage.setItem(LAGRING + '-kopi', raw); } catch (e) {}   /* to siste uleselige lagringer tas vare på (QA 9.11) */   // ødelagt eller for ny lagring tas vare på, også når det finnes en eldre kopi (QA 9.11, F3)
  return {s: L.ny(naa()), ny: true, reddet: true};
}
function lagre() {
  if (!s) return;
  s.seq++; s.sist = Math.max(s.sist, naa());
  try { localStorage.setItem(LAGRING, JSON.stringify(s)); lagringFeilet = false; } catch (e) { lagringFeilet = true; }
}
// Har en annen fane lagret nyere fremgang, brukes den. Da kan ingenting hentes to ganger i to faner.
function sjekkAnnenFane() {
  try { const r = JSON.parse(localStorage.getItem(LAGRING)); if (r && typeof r.seq === 'number' && r.seq > s.seq) { const v = L.valider(r, naa()); if (v) { s = v; plasserAlt(); synk(true); lukkHandling(); } } } catch (e) {}
}
addEventListener('storage', e => { if (e.key === LAGRING) sjekkAnnenFane(); });
const forste = lesLagring(); s = forste.s;
const sistSett = forste.sist || s.sist;

/* ======================= Hjelpere for 3D ======================= */
const ikonTex = new Map();
function ikonTekstur(tegn, bakgrunn = '#fffaf0') {
  const k = tegn + bakgrunn; if (ikonTex.has(k)) return ikonTex.get(k);
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = 'rgba(0,0,0,.18)'; x.beginPath(); x.arc(64, 68, 56, 0, 7); x.fill();
  x.fillStyle = bakgrunn; x.beginPath(); x.arc(64, 62, 56, 0, 7); x.fill(); x.lineWidth = 6; x.strokeStyle = '#e9b949'; x.stroke();
  x.font = '68px system-ui, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(tegn, 64, 66);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; ikonTex.set(k, t); return t;
}
function lagIkon(hoydeY) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: ikonTekstur('❔'), depthTest: false, transparent: true})); sp.scale.setScalar(1.25); sp.renderOrder = 10; sp.visible = false; sp.userData.y0 = hoydeY; return sp; }
function settIkon(sp, tegn) { if (!tegn) { sp.visible = false; return; } sp.visible = true; const t = ikonTekstur(tegn); if (sp.material.map !== t) { sp.material.map = t; sp.material.needsUpdate = true; } }
const pilTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#ffd23f'; x.strokeStyle = '#8a4b00'; x.lineWidth = 8;
  x.beginPath(); x.moveTo(40, 8); x.lineTo(88, 8); x.lineTo(88, 62); x.lineTo(114, 62); x.lineTo(64, 120); x.lineTo(14, 62); x.lineTo(40, 62); x.closePath(); x.fill(); x.stroke(); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; })();
let pil = null;
function eierAv(g) { g.traverse(o => { if (o.isMesh) o.userData.eier = g; }); }

/* ======================= Åkre i spillet ======================= */
// Én gruppe per åker, så åkrene kan flyttes (planens beslutning B3). Plantene er ferdige geometrier per avling og stadium, delt mellom alle åkrene.
const STR = 3.05, AKER_FOT = 3.4;
const PROTO = {};
let MAT_PLANTE = null, JORD_GEO = null, RAMME_GEO = null;
function lagAkerProto() {
  MAT_PLANTE = std({vertexColors: true, roughness: 0.7, side: THREE.DoubleSide});
  const g = new THREE.PlaneGeometry(STR - 0.25, STR - 0.25, 24, 24); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
  for (let k = 0; k < p.count; k++) { const lx = p.getX(k), lz = p.getZ(k); const kant = Math.min(1, (STR / 2 - 0.12 - Math.max(Math.abs(lx), Math.abs(lz))) * 5);
    p.setY(k, (0.08 + Math.cos(lz / (STR - 0.25) * Math.PI * 2 * 5) * 0.07) * Math.max(0, kant) + 0.18 + (hash(lx * 9, lz * 9, 3) - 0.5) * 0.03); }
  g.computeVertexNormals(); teksturUV(g, 1.3, 1.3); JORD_GEO = g;
  const ramme = []; [[0, STR / 2, 0], [0, -STR / 2, 0], [STR / 2, 0, 1], [-STR / 2, 0, 1]].forEach(([dx, dz, rot]) => ramme.push({geo: avrundetBoks(STR + 0.25, 0.28, 0.24, 0.1, 2), m: M4(dx, 0.16, dz, 0, rot ? Math.PI / 2 : 0, 0), farge: 0x9a6a3c}));
  RAMME_GEO = samle(ramme);
  const fure = fn => { for (let r = 0; r < 5; r++) for (let k = 0; k < 7; k++) fn(-STR / 2 + 0.36 + k * 0.385 + (r % 2) * 0.09, -STR / 2 + 0.33 + r * 0.6, r, k); };
  const GRONN = 0x74c443, MODEN = 0xe3bb4b, AKS = 0xf2cb5c, MAISGR = 0x5fae3a;
  // frø og spirer (felles for alle avlinger)
  const haug = new THREE.SphereGeometry(0.1, 8, 4); const d0 = []; fure((x, z) => d0.push({geo: haug, m: M4(x, 0.27, z, 0, 0, 0, 1.4, 0.45, 1.4), farge: 0x5d3d24})); PROTO.fro = samle(d0);
  const spireG = new THREE.SphereGeometry(0.1, 10, 6); spireG.scale(1.1, 0.22, 0.5); spireG.translate(0.09, 0, 0);
  const d1 = []; fure((x, z, r, k) => [0, 2.1, 4.2].forEach(a => d1.push({geo: spireG, m: M4(x, 0.36, z, 0, a + k, 0.45), farge: GRONN}))); PROTO.spire = samle(d1);
  // hvete: grønn og moden
  const straG = new THREE.ConeGeometry(0.028, 1, 4); straG.translate(0, 0.5, 0);
  const bladG = new THREE.ConeGeometry(0.05, 0.6, 3); bladG.translate(0, 0.3, 0); bladG.scale(1, 1, 0.25);
  const aksG = new THREE.SphereGeometry(0.055, 6, 4); aksG.scale(1, 2.8, 1);
  [false, true].forEach(moden => { const d = []; fure((x, z) => { for (let s2 = 0; s2 < 7; s2++) { const a = s2 / 7 * 6.28 + hash(x, z, s2), lean = 0.06 + hash(z, x, s2) * 0.2, hh = (moden ? 1.05 : 0.7) * (0.85 + hash(x, s2, z) * 0.3);
      const e = new THREE.Euler(Math.sin(a) * lean, 0, Math.cos(a) * lean); const bx = x + Math.cos(a) * 0.05, bz = z + Math.sin(a) * 0.05;
      d.push({geo: straG, m: M4(bx, 0.26, bz, e.x, 0, e.z, 1, hh, 1), farge: moden ? MODEN : GRONN});
      if (!moden && s2 % 2 === 0) d.push({geo: bladG, m: M4(bx, 0.26, bz, e.x * 3, a, e.z * 3, 1, 0.8, 1), farge: GRONN});
      if (moden) { const top = new THREE.Vector3(0, hh, 0).applyEuler(e); d.push({geo: aksG, m: M4(bx + top.x, 0.26 + top.y, bz + top.z, e.x, 0, e.z), farge: AKS}); } } });
    PROTO[moden ? 'hvete3' : 'hvete2'] = samle(d); });
  // mais: grønn og moden
  const stengG = new THREE.CylinderGeometry(0.03, 0.055, 1, 6); stengG.translate(0, 0.5, 0);
  const maisBlad = new THREE.BufferGeometry(); maisBlad.setAttribute('position', new THREE.Float32BufferAttribute([0,0,0, 0.35,0.06,0.08, 0.35,0.06,-0.08, 0.35,0.06,0.08, 0.72,-0.02,0, 0.35,0.06,-0.08], 3)); maisBlad.computeVertexNormals();
  const kolbeG = new THREE.SphereGeometry(0.09, 8, 6); kolbeG.scale(1, 2.5, 1); const duskG = new THREE.ConeGeometry(0.1, 0.25, 6);
  [false, true].forEach(moden => { const d = []; for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
    const px = -STR / 2 + 0.45 + k * 0.72 + hash(r, k, 4) * 0.1, pz = -STR / 2 + 0.45 + r * 0.72, hh = (moden ? 1.75 : 1.05) * (0.9 + hash(k, r, 5) * 0.2);
    d.push({geo: stengG, m: M4(px, 0.26, pz, 0, 0, 0, 1, hh, 1), farge: MAISGR});
    for (let b = 0; b < 5; b++) d.push({geo: maisBlad, m: M4(px, 0.38 + b * hh * 0.19, pz, 0, b * 2.3 + k + r, -0.25 - b * 0.08 - hash(b, k, r) * 0.2, moden ? 1 : 0.8), farge: MAISGR});
    if (moden) { d.push({geo: kolbeG, m: M4(px + 0.08, 0.26 + hh * 0.55, pz, 0, k, 0.35), farge: 0xf6cd3d}, {geo: kolbeG, m: M4(px - 0.08, 0.26 + hh * 0.42, pz + 0.04, 0, k + 3, -0.4), farge: 0xf6cd3d}, {geo: duskG, m: M4(px, 0.26 + hh + 0.08, pz), farge: 0xd9b764}); }
  } PROTO[moden ? 'mais3' : 'mais2'] = samle(d); });
  // erter (0.9.0): lave, runde busker på rekke. Modne har lyse belger
  const buskG = new THREE.SphereGeometry(0.2, 8, 6), belgG = new THREE.SphereGeometry(0.05, 6, 4); belgG.scale(1, 2.6, 1); const pinneG = new THREE.CylinderGeometry(0.018, 0.018, 0.9, 4); pinneG.translate(0, 0.45, 0);
  [false, true].forEach(moden => { const d = []; fure((x, z, r, k) => { const hh = (moden ? 1 : 0.7) * (0.85 + hash(x, z, 6) * 0.3);
      d.push({geo: buskG, m: M4(x, 0.3 + 0.14 * hh, z, 0, k, 0, 1.05, hh, 1.05), farge: k % 2 ? 0x4fae45 : 0x62bd4c}, {geo: buskG, m: M4(x + 0.05, 0.3 + 0.36 * hh, z, 0, k * 2, 0, 0.75, 0.8 * hh, 0.75), farge: 0x74c95a});
      if (k % 3 === 0) d.push({geo: pinneG, m: M4(x, 0.26, z), farge: 0xb08a5a});
      if (moden) for (let b = 0; b < 3; b++) { const a = b * 2.1 + k; d.push({geo: belgG, m: M4(x + Math.cos(a) * 0.17, 0.3 + (0.2 + b * 0.1) * hh, z + Math.sin(a) * 0.17, 0, 0, 0.35), farge: 0xb9e26a}); } });
    PROTO[moden ? 'erter3' : 'erter2'] = samle(d); });
  // sukkerrør (0.10.0): høye, leddete stilker med lange blader. Modne er høyere og gulgrønne
  const rorG = new THREE.CylinderGeometry(0.045, 0.055, 1, 6); rorG.translate(0, 0.5, 0); const leddG = new THREE.CylinderGeometry(0.06, 0.06, 0.04, 6);
  [false, true].forEach(moden => { const d = []; for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) for (let st = 0; st < 2; st++) {
    const px = -STR / 2 + 0.42 + k * 0.56 + st * 0.12 + hash(r, k, 7) * 0.08, pz = -STR / 2 + 0.42 + r * 0.72 + st * 0.1, hh = (moden ? 2.0 : 1.2) * (0.85 + hash(k, r, st) * 0.3), f = moden ? 0x9fbf45 : 0x5fae3a;
    d.push({geo: rorG, m: M4(px, 0.26, pz, (hash(st, r, k) - 0.5) * 0.12, 0, (hash(k, st, r) - 0.5) * 0.12, 1, hh, 1), farge: f});
    for (let l = 1; l < 4; l++) d.push({geo: leddG, m: M4(px, 0.26 + hh * l / 4, pz), farge: moden ? 0xc6c25a : 0x4f9a33});
    for (let b = 0; b < 3; b++) d.push({geo: maisBlad, m: M4(px, 0.26 + hh * (0.55 + b * 0.15), pz, 0, b * 2.4 + k + r, -0.15 - b * 0.1, 1.1, 1, 1), farge: moden ? 0x8fb84a : MAISGR}); }
    PROTO[moden ? 'sukkerror3' : 'sukkerror2'] = samle(d); });
  // gulrot (0.10.0): fjærlette grønne topper. Modne viser den oransje toppen av rota i jorda
  const toppG = new THREE.ConeGeometry(0.035, 0.42, 3); toppG.translate(0, 0.21, 0); const rotG = new THREE.ConeGeometry(0.075, 0.22, 8); rotG.rotateX(Math.PI); rotG.translate(0, 0.02, 0);
  [false, true].forEach(moden => { const d = []; fure((x, z, r, k) => { const hh = (moden ? 1.1 : 0.75) * (0.85 + hash(x, z, 8) * 0.3);
      for (let b = 0; b < 6; b++) { const a = b / 6 * 6.28 + k; d.push({geo: toppG, m: M4(x, 0.3, z, Math.sin(a) * 0.45, 0, Math.cos(a) * 0.45, 1, hh, 1), farge: b % 2 ? 0x5cb346 : 0x4aa23a}); }
      if (moden) d.push({geo: rotG, m: M4(x, 0.3, z), farge: 0xf08a24}); });
    PROTO[moden ? 'gulrot3' : 'gulrot2'] = samle(d); });
  // gresskar (0.23.0): ranker med store blader langs bakken. Modne har store, oransje gresskar
  const gbladG = new THREE.CircleGeometry(0.2, 7); gbladG.rotateX(-Math.PI / 2); const gkG = new THREE.SphereGeometry(0.2, 10, 8); gkG.scale(1, 0.78, 1); const stilkG = new THREE.CylinderGeometry(0.025, 0.035, 0.12, 5);
  [false, true].forEach(moden => { const d = []; for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) { const px = -STR / 2 + 0.6 + k * 0.92 + (hash(r, k, 11) - 0.5) * 0.2, pz = -STR / 2 + 0.6 + r * 0.92 + (hash(k, r, 12) - 0.5) * 0.2;
      for (let bl = 0; bl < 5; bl++) { const a = bl / 5 * 6.28 + k + r, rr = 0.22 + hash(bl, r, k) * 0.16; d.push({geo: gbladG, m: M4(px + Math.cos(a) * rr, 0.33 + hash(bl, k, r) * 0.08, pz + Math.sin(a) * rr, 0.25, a, 0, moden ? 1 : 0.75, 1, moden ? 1 : 0.75), farge: bl % 2 ? 0x4f9e3c : 0x62b148}); }
      const st = moden ? 1 + hash(r, k, 13) * 0.35 : 0.42; d.push({geo: gkG, m: M4(px, 0.28 + 0.15 * st, pz, 0, hash(k, r, 14) * 3, 0, st, st, st), farge: moden ? (hash(r, k, 15) > 0.5 ? 0xf08a24 : 0xe9781c) : 0x8fbf4a}, {geo: stilkG, m: M4(px, 0.28 + 0.33 * st, pz), farge: 0x5a7a2e}); }
    PROTO[moden ? 'gresskar3' : 'gresskar2'] = samle(d); });
  // potet (0.41.0): lave, buskete planter med hvite blomster. Modne har brune poteter i jorda
  const ptopG = new THREE.SphereGeometry(0.2, 8, 6), pblomG = new THREE.SphereGeometry(0.045, 6, 4), potG = new THREE.SphereGeometry(0.09, 8, 6); potG.scale(1.25, 0.8, 1);
  [false, true].forEach(moden => { const d = []; fure((x, z, r, k) => { const hh = (moden ? 1 : 0.7) * (0.85 + hash(x, z, 16) * 0.3);
      d.push({geo: ptopG, m: M4(x, 0.3 + 0.12 * hh, z, 0, k, 0, 1.15, hh * 0.9, 1.15), farge: k % 2 ? 0x4c9a3c : 0x5aa844}, {geo: ptopG, m: M4(x + 0.06, 0.3 + 0.3 * hh, z - 0.04, 0, k * 2, 0, 0.75, 0.7 * hh, 0.75), farge: 0x66b34e});
      if (moden) { for (let b = 0; b < 3; b++) { const a = b * 2.1 + k; d.push({geo: pblomG, m: M4(x + Math.cos(a) * 0.12, 0.3 + 0.42 * hh, z + Math.sin(a) * 0.12), farge: 0xfaf6ea}); }
        d.push({geo: potG, m: M4(x + 0.18, 0.29, z + 0.1, 0, k, 0), farge: 0xb98a4e}, {geo: potG, m: M4(x - 0.16, 0.29, z - 0.12, 0, k + 2, 0), farge: 0xa77a42}); } });
    PROTO[moden ? 'potet3' : 'potet2'] = samle(d); });
}
function lagAkerGruppe(f) {
  const g = new THREE.Group(); scene.add(g);
  const jord = new THREE.Mesh(JORD_GEO, MAT.jord); jord.receiveShadow = true; g.add(jord);
  const ramme = new THREE.Mesh(RAMME_GEO, MAT.vertex); ramme.castShadow = true; ramme.receiveShadow = true; g.add(ramme);
  const plante = new THREE.Mesh(PROTO.fro, MAT_PLANTE); plante.castShadow = true; plante.visible = false; g.add(plante);
  const treff = new THREE.Mesh(new THREE.BoxGeometry(AKER_FOT, 0.7, AKER_FOT), new THREE.MeshBasicMaterial({visible: false})); treff.position.y = 0.35; g.add(treff);
  eierAv(g); klikkbar(g);
  return {type: 'aker', id: f.id, gruppe: g, plante, stadie: '', fot: [AKER_FOT, AKER_FOT], hoyde: 2.4};
}
function akerStadie(f, t) {
  if (!f.avling) return '';
  const p = (t - f.start) / Math.max(1, f.slutt - f.start);
  return p >= 1 ? f.avling + '3' : p >= 0.6 ? f.avling + '2' : p >= 0.25 ? 'spire' : 'fro';
}

/* ======================= Nye bygg: forkvern, bakeri og silo ======================= */
// Samme stil som låven og hønsehuset: røde planker, hvite kanter, avrundede former. Enkle modeller, slått sammen per materiale.
function tak(g, w, d, y, hoydeTak, mat = MAT.tak) {
  const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(0, hoydeTak); sh.lineTo(-w / 2, 0);
  const gv = new THREE.ExtrudeGeometry(sh, {depth: d, bevelEnabled: false}); gv.translate(0, 0, -d / 2); teksturUV(gv, 0.4, 0.4); mesh(gv, MAT.rodPlank, 0, y, 0, g);
  const len = Math.hypot(w / 2 + 0.3, hoydeTak + 0.1); [-1, 1].forEach(sd => { const m = mesh(teksturUV(new THREE.BoxGeometry(len, 0.14, d + 0.5), len / 1.3, (d + 0.5) / 1.3), mat, sd * (w / 4 + 0.05), y + hoydeTak / 2 + 0.08, 0, g); m.rotation.z = -sd * Math.atan2(hoydeTak, w / 2); });
  mesh(new THREE.CylinderGeometry(0.09, 0.09, d + 0.5, 8), MAT.mork || fm(0x4a3426), 0, y + hoydeTak + 0.12, 0, g).rotation.x = Math.PI / 2;
}
function skiltTekst(tekst, w = 1.6) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#f3e2bd'; x.fillRect(0, 0, 320, 96); x.strokeStyle = '#9a6a3c'; x.lineWidth = 10; x.strokeRect(5, 5, 310, 86);
  x.fillStyle = '#5a3416'; x.font = 'bold 50px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(tekst, 160, 52);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return new THREE.Mesh(new THREE.BoxGeometry(w, w * 0.3, 0.06), [MAT.lysPlank, MAT.lysPlank, MAT.lysPlank, MAT.lysPlank, std({map: t}), MAT.lysPlank]);
}
function lagForkvern() {
  const g = new THREE.Group();
  mesh(teksturUV(new THREE.BoxGeometry(2.3, 1.7, 2.0), 1, 0.8), MAT.rodPlank, 0, 0.95, 0, g);
  mesh(avrundetBoks(2.5, 0.2, 2.2, 0.05, 1), MAT.brunPlank, 0, 0.1, 0, g);
  tak(g, 2.5, 2.0, 1.8, 0.9);
  [[-1.18, 1], [1.18, 1]].forEach(([x]) => mesh(avrundetBoks(0.12, 1.75, 0.12, 0.02, 1), MAT.hvitTrim, x, 0.95, 1.03, g));
  mesh(teksturUV(new THREE.BoxGeometry(0.8, 1.2, 0.08), 0.35, 0.5), MAT.lysPlank, 0.35, 0.75, 1.02, g);
  // kvernstein på siden og trakt på taket
  const stein = fm(0xb8b2a6, 0.9); const k = mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.26, 24), stein, -1.35, 0.68, 0.35, g); k.rotation.z = Math.PI / 2; k.rotation.y = 0.1;
  mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.3, 10), fm(0x6b5a48), -1.5, 0.68, 0.35, g).rotation.z = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(0.42, 0.18, 0.55, 12), MAT.brunPlank, 0.6, 2.95, -0.3, g);
  // kornsekk
  const sekk = mesh(new THREE.SphereGeometry(0.32, 12, 10), fm(0xd9c29a, 0.95), -0.65, 0.42, 1.25, g); sekk.scale.set(1, 1.2, 0.85);
  const sk = skiltTekst('Forkvern', 1.4); sk.position.set(0, 2.15, 1.05); g.add(sk);
  bake(g); return g;
}
function lagBakeri() {
  const g = new THREE.Group();
  mesh(teksturUV(new THREE.BoxGeometry(3.2, 2.0, 2.6), 1.4, 0.9), MAT.rodPlank, 0, 1.1, 0, g);
  mesh(avrundetBoks(3.4, 0.2, 2.8, 0.05, 1), fm(0xb9b0a2, 0.9), 0, 0.1, 0, g);
  tak(g, 3.4, 2.6, 2.1, 1.15, MAT.tak2);
  [[-1.6], [1.6]].forEach(([x]) => mesh(avrundetBoks(0.12, 2.0, 0.12, 0.02, 1), MAT.hvitTrim, x, 1.1, 1.33, g));
  mesh(teksturUV(new THREE.BoxGeometry(0.8, 1.35, 0.08), 0.35, 0.5), MAT.lysPlank, -0.7, 0.8, 1.32, g);
  mesh(new THREE.BoxGeometry(0.9, 0.7, 0.06), MAT.glass, 0.75, 1.25, 1.32, g);
  [[1.0, 0.1, 0.75, 1.62], [1.0, 0.1, 0.75, 0.88], [0.1, 0.8, 0.27, 1.25], [0.1, 0.8, 1.23, 1.25]].forEach(([w, h, x, y]) => mesh(new THREE.BoxGeometry(w, h, 0.1), MAT.hvitTrim, x, y, 1.36, g));
  // pipe av murstein og en markise over vinduet
  mesh(avrundetBoks(0.5, 1.3, 0.5, 0.05, 1), fm(0xb5553a, 0.9), 0.9, 3.0, -0.4, g); mesh(avrundetBoks(0.62, 0.14, 0.62, 0.04, 1), fm(0x8f3f2b, 0.9), 0.9, 3.68, -0.4, g);
  for (let i = 0; i < 5; i++) { const m = mesh(new THREE.BoxGeometry(0.24, 0.05, 0.55), fm(i % 2 ? 0xffffff : 0xe2493a, 0.8), 0.33 + i * 0.21, 1.86, 1.55, g); m.rotation.x = 0.45; }
  const sk = skiltTekst('Bakeri', 1.5); sk.position.set(0, 2.45, 1.33); g.add(sk);
  bake(g); return g;
}
function lagMeieri() {   /* 0.9.8: hvitt meieri med blått tak, melkespann og en stor melkeflaske på taket */
  const g = new THREE.Group(), hvit = fm(0xf6f1e6, 0.85), blaa = fm(0x4f86c6, 0.7);
  mesh(teksturUV(new THREE.BoxGeometry(3.0, 2.0, 2.6), 1.3, 0.9), hvit, 0, 1.1, 0, g);
  mesh(avrundetBoks(3.2, 0.2, 2.8, 0.05, 1), fm(0xb9b0a2, 0.9), 0, 0.1, 0, g);
  tak(g, 3.2, 2.6, 2.1, 1.0, blaa);
  [[-1.5], [1.5]].forEach(([x]) => mesh(avrundetBoks(0.12, 2.0, 0.12, 0.02, 1), blaa, x, 1.1, 1.33, g));
  mesh(teksturUV(new THREE.BoxGeometry(0.8, 1.35, 0.08), 0.35, 0.5), fm(0x7fa9d6, 0.7), -0.65, 0.8, 1.32, g);
  mesh(new THREE.BoxGeometry(0.8, 0.65, 0.06), MAT.glass, 0.7, 1.25, 1.32, g);
  [[0.92, 0.1, 0.7, 1.6], [0.92, 0.1, 0.7, 0.9], [0.1, 0.75, 0.29, 1.25], [0.1, 0.75, 1.11, 1.25]].forEach(([w, h, x, y]) => mesh(new THREE.BoxGeometry(w, h, 0.1), MAT.hvitTrim, x, y, 1.36, g));
  const flaske = new THREE.Group(); flaske.position.set(0.85, 2.75, -0.2); g.add(flaske);
  mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.8, 16), hvit, 0, 0.4, 0, flaske); mesh(new THREE.CylinderGeometry(0.16, 0.3, 0.3, 16), hvit, 0, 0.95, 0, flaske); mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 16), blaa, 0, 1.15, 0, flaske);
  mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.2, 16), blaa, 0, 0.45, 0, flaske);
  const spann = fm(0xb8c2c8, 0.35); [-1.15, -0.8].forEach((x, i) => { mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.5, 14), spann, x, 0.25, 1.65 - i * 0.12, g); mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.14, 14), spann, x, 0.56, 1.65 - i * 0.12, g); });
  const sk = skiltTekst('Meieri', 1.5); sk.position.set(0, 2.45, 1.33); g.add(sk);
  bake(g); return g;
}
function lagSukkerverk() {   /* 0.10.0: lyst bygg med høy pipe og en sukkersekk */
  const g = new THREE.Group(), lys = fm(0xe9d9b6, 0.85);
  mesh(teksturUV(new THREE.BoxGeometry(3.0, 2.1, 2.6), 1.3, 0.9), lys, 0, 1.15, 0, g);
  mesh(avrundetBoks(3.2, 0.2, 2.8, 0.05, 1), fm(0xb9b0a2, 0.9), 0, 0.1, 0, g);
  tak(g, 3.2, 2.6, 2.2, 1.0, MAT.tak2);
  [[-1.5], [1.5]].forEach(([x]) => mesh(avrundetBoks(0.12, 2.1, 0.12, 0.02, 1), MAT.hvitTrim, x, 1.15, 1.33, g));
  mesh(teksturUV(new THREE.BoxGeometry(0.8, 1.35, 0.08), 0.35, 0.5), MAT.lysPlank, -0.65, 0.8, 1.32, g);
  mesh(new THREE.BoxGeometry(0.8, 0.65, 0.06), MAT.glass, 0.7, 1.3, 1.32, g);
  mesh(new THREE.CylinderGeometry(0.22, 0.28, 2.0, 12), fm(0xb5553a, 0.9), -0.9, 3.4, -0.5, g); mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.16, 12), fm(0x8f3f2b, 0.9), -0.9, 4.42, -0.5, g);
  const sekk = mesh(new THREE.SphereGeometry(0.34, 12, 10), fm(0xf7f3ea, 0.95), 1.2, 0.4, 1.7, g); sekk.scale.set(1, 1.15, 0.85);
  [[0.9, 1.75], [1.25, 1.95]].forEach(([x, z]) => mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.1, 6), fm(0x7fb04a, 0.8), x, 0.55, z, g).rotation.z = 0.35);   /* sukkerrør lent mot veggen */
  const sk = skiltTekst('Sukkerverk', 1.7); sk.position.set(0, 2.5, 1.33); g.add(sk);
  bake(g); return g;
}
function lagPopkorn() {   /* 0.10.0: popkornvogn med rødt og hvitt tak og en glassboks full av popkorn */
  const g = new THREE.Group(), rod = fm(0xd8402f, 0.7), hvit = fm(0xfaf6ee, 0.8);
  mesh(avrundetBoks(2.4, 1.0, 1.6, 0.1, 2), rod, 0, 0.9, 0, g);
  [[-0.9, 0.55], [0.9, 0.55], [-0.9, -0.55], [0.9, -0.55]].forEach(([x, z]) => { const h = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.14, 14), fm(0x3b3b3b, 0.6), x, 0.3, z * 1.2, g); h.rotation.x = Math.PI / 2; });
  mesh(new THREE.BoxGeometry(1.5, 1.0, 1.1), MAT.glass, 0, 1.9, 0, g);
  for (let i = 0; i < 26; i++) mesh(new THREE.SphereGeometry(0.11, 6, 5), fm(0xfff1c2, 0.8), -0.6 + (i % 6) * 0.24, 1.5 + Math.floor(i / 6) * 0.12, -0.35 + (i % 4) * 0.22, g);
  [[-0.78, 0.58], [0.78, 0.58], [-0.78, -0.58], [0.78, -0.58]].forEach(([x, z]) => mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 6), hvit, x, 2.15, z, g));
  for (let i = 0; i < 6; i++) { const m = mesh(new THREE.ConeGeometry(1.5, 0.7, 6, 1, false, i / 6 * Math.PI * 2, Math.PI / 3), i % 2 ? hvit : rod, 0, 3.25, 0, g); m.rotation.y = 0; }
  const sk = skiltTekst('Popkorn', 1.4); sk.position.set(0, 1.0, 0.82); g.add(sk);
  bake(g); return g;
}
function lagKjokken() {   /* 0.10.0: gårdskjøkken med gul vegg, rødt tak, pipe og et lite bord med pannekaker */
  const g = new THREE.Group(), gul = fm(0xf2d27a, 0.85);
  mesh(teksturUV(new THREE.BoxGeometry(3.4, 2.1, 2.8), 1.4, 0.9), gul, 0, 1.15, 0, g);
  mesh(avrundetBoks(3.6, 0.2, 3.0, 0.05, 1), fm(0xb9b0a2, 0.9), 0, 0.1, 0, g);
  tak(g, 3.6, 2.8, 2.2, 1.15, MAT.tak);
  [[-1.7], [1.7]].forEach(([x]) => mesh(avrundetBoks(0.12, 2.1, 0.12, 0.02, 1), MAT.hvitTrim, x, 1.15, 1.43, g));
  mesh(teksturUV(new THREE.BoxGeometry(0.8, 1.35, 0.08), 0.35, 0.5), MAT.rodPlank, -0.8, 0.8, 1.42, g);
  mesh(new THREE.BoxGeometry(0.9, 0.7, 0.06), MAT.glass, 0.75, 1.3, 1.42, g);
  for (let i = 0; i < 5; i++) { const m = mesh(new THREE.BoxGeometry(0.24, 0.05, 0.55), fm(i % 2 ? 0xffffff : 0x3f8f4a, 0.8), 0.33 + i * 0.21, 1.9, 1.65, g); m.rotation.x = 0.45; }
  mesh(avrundetBoks(0.5, 1.4, 0.5, 0.05, 1), fm(0xb5553a, 0.9), -1.0, 3.2, -0.5, g);
  const bord = new THREE.Group(); bord.position.set(1.2, 0, 2.0); g.add(bord); mesh(avrundetBoks(0.9, 0.08, 0.6, 0.02, 1), MAT.lysPlank, 0, 0.72, 0, bord);
  [[-0.38, -0.24], [0.38, -0.24], [-0.38, 0.24], [0.38, 0.24]].forEach(([x, z]) => mesh(new THREE.BoxGeometry(0.06, 0.7, 0.06), MAT.brunPlank, x, 0.36, z, bord));
  for (let i = 0; i < 4; i++) mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 14), fm(0xe0a24a, 0.7), 0, 0.8 + i * 0.045, 0, bord);
  const sk = skiltTekst('Kjøkken', 1.5); sk.position.set(0, 2.5, 1.43); g.add(sk);
  bake(g); return g;
}
const GRIS_BINGE = [-2.75, 2.75, -1.45, 3.35];   /* 0.13.0: bingen innenfor gjerdet, lokalt */
const FJOS_BEITE = [-3.85, 3.85, -2.7, 5.45];   /* 0.9.9 (Ivar 12.11): større beite, 8 × 8,5 m */   /* beitet innenfor gjerdet, lokalt: x0, x1, z0, z1 */
function lagFjos() {   /* 0.9.8: lite rødt fjøs bak og et inngjerdet beite foran, ca. 6 × 8 m (Ivar 12.11). Kyrne lages for seg */
  const g = new THREE.Group(), W = 5.4, Dd = 2.7, Hw = 2.3, zf = -4.25;
  const bunn = new THREE.PlaneGeometry(8.0, 8.5); bunn.rotateX(-Math.PI / 2); mesh(bunn, fm(0x8fbf5a, 1), 0, 0.03, 1.4, g, false).receiveShadow = true;   /* litt lysere gress på beitet */
  const jord = new THREE.CircleGeometry(1.4, 20); jord.rotateX(-Math.PI / 2); mesh(jord, MAT.jord, 0, 0.04, -2.0, g, false).scale.set(1.5, 1, 0.6);
  const fj = new THREE.Group(); fj.position.z = zf; g.add(fj);   /* taket lages rundt sentrum av gruppa, så fjøset står i en egen gruppe */
  mesh(teksturUV(new THREE.BoxGeometry(W, Hw, Dd), W / 2.2, Hw / 2.2), MAT.rodPlank, 0, 0.3 + Hw / 2, 0, fj);
  mesh(avrundetBoks(W + 0.2, 0.3, Dd + 0.2, 0.05, 1), fm(0x9c968c, 0.9), 0, 0.15, 0, fj);
  tak(fj, W + 0.2, Dd, 0.3 + Hw, 1.3, MAT.tak);
  [-W / 2 + 0.08, W / 2 - 0.08].forEach(x => mesh(avrundetBoks(0.16, Hw, 0.16, 0.03, 1), MAT.hvitTrim, x, 0.3 + Hw / 2, zf + Dd / 2 + 0.03, g));
  const zp = zf + Dd / 2 + 0.05; mesh(teksturUV(new THREE.BoxGeometry(1.6, 1.8, 0.08), 0.7, 0.8), MAT.rodPlank, 0, 1.2, zp, g);
  [[1.7, 0.14, 0, 2.1], [1.7, 0.14, 0, 0.32], [0.14, 1.9, -0.8, 1.2], [0.14, 1.9, 0.8, 1.2]].forEach(([w, h, x, y]) => mesh(avrundetBoks(w, h, 0.1, 0.02, 1), MAT.hvitTrim, x, y, zp + 0.04, g));
  [0.85, -0.85].forEach(rz => { const m = mesh(avrundetBoks(2.3, 0.13, 0.08, 0.02, 1), MAT.hvitTrim, 0, 1.2, zp + 0.05, g); m.rotation.z = rz; });
  [-1.85, 1.85].forEach(x => { mesh(new THREE.BoxGeometry(0.7, 0.6, 0.06), MAT.glass, x, 1.75, zp, g); mesh(avrundetBoks(0.86, 0.1, 0.1, 0.02, 1), MAT.hvitTrim, x, 2.1, zp + 0.03, g); mesh(avrundetBoks(0.86, 0.1, 0.1, 0.02, 1), MAT.hvitTrim, x, 1.42, zp + 0.03, g); });
  // krybbe med høy inntil fjøsveggen, og et vannkar
  mesh(teksturUV(avrundetBoks(2.0, 0.45, 0.5, 0.05, 1), 1, 0.3), MAT.brunPlank, 0, 0.3, -2.5, g); mesh(teksturUV(avrundetBoks(1.85, 0.14, 0.38, 0.05, 1), 1, 0.3), MAT.hoy, 0, 0.55, -2.5, g);
  mesh(new THREE.CylinderGeometry(0.45, 0.38, 0.4, 16), fm(0x9aa3a8, 0.4), 3.1, 0.2, 4.7, g); mesh(new THREE.CircleGeometry(0.42, 16), std({color: SRGB(0x5bb6e0), roughness: 0.15}), 3.1, 0.36, 4.7, g, false).rotation.x = -Math.PI / 2;
  // gjerde rundt beitet, åpent mot fjøset
  const stolper = [], lekter = [], [x0, x1, z0, z1] = [-4.0, 4.0, -2.9, 5.6];
  const side = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 1.5)), rot = Math.atan2(-(bz - az), bx - ax);
    for (let i = 0; i <= n; i++) { const t = i / n; stolper.push({geo: avrundetBoks(0.16, 1.0, 0.16, 0.04, 1), m: M4(ax + (bx - ax) * t, 0.5, az + (bz - az) * t)}); }
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; [0.4, 0.78].forEach(y => lekter.push({geo: avrundetBoks(L / n + 0.1, 0.1, 0.06, 0.02, 1), m: M4(ax + (bx - ax) * t, y, az + (bz - az) * t, 0, rot, 0)})); } };
  side(x0, z0, x0, z1); side(x0, z1, x1, z1); side(x1, z1, x1, z0); side(x0, z0, -W / 2, z0); side(W / 2, z0, x1, z0);
  mesh(samle(stolper.map(d => ({geo: teksturUV(d.geo, 0.3, 1), m: d.m}))), MAT.brunPlank, 0, 0, 0, g); mesh(samle(lekter.map(d => ({geo: teksturUV(d.geo, 1, 0.2), m: d.m}))), MAT.lysPlank, 0, 0, 0, g);
  const sk = skiltTekst('Fjøs', 1.3); sk.position.set(0, 2.45, zp + 0.05); g.add(sk);
  bake(g); return g;
}
function lagGrisebinge(sau) {   /* 0.23.0: sauefjøset bruker samme form, med gress i stedet for gjørme, lyse vegger og høy i krybba */   /* 0.13.0: lite grisehus med skråtak bak, og en inngjerdet binge med gjørmepytt og trau foran (ca. 6 × 7 m) */
  const g = new THREE.Group(), W = 4.2, Dd = 1.9, zf = -2.55;
  const bunn = new THREE.PlaneGeometry(5.8, 5.0); bunn.rotateX(-Math.PI / 2); mesh(bunn, fm(sau ? 0x8fcf5e : 0xa98b5e, 1), 0, 0.03, 0.95, g, false).receiveShadow = true;
  if (!sau) { const gj = new THREE.CircleGeometry(1.0, 22); gj.rotateX(-Math.PI / 2); mesh(gj, std({color: SRGB(0x6b4a2e), roughness: 0.25}), 1.0, 0.045, 1.7, g, false).scale.set(1.3, 1, 0.85); }   /* gjørmepytt */
  const hs = new THREE.Group(); hs.position.z = zf; g.add(hs);
  mesh(teksturUV(new THREE.BoxGeometry(W, 1.6, Dd), W / 2, 0.8), sau ? MAT.lysPlank : MAT.brunPlank, 0, 0.8, 0, hs);
  const tk = mesh(teksturUV(new THREE.BoxGeometry(W + 0.4, 0.14, Dd + 0.6), 2, 1), sau ? MAT.tak : MAT.tak2, 0, 1.85, 0.1, hs); tk.rotation.x = 0.28;
  mesh(new THREE.BoxGeometry(1.0, 1.0, 0.06), fm(0x3a2a1c, 0.9), -0.9, 0.5, Dd / 2 + 0.01, hs);   /* døråpning */
  [-W / 2 + 0.08, W / 2 - 0.08].forEach(x => mesh(avrundetBoks(0.14, 1.6, 0.14, 0.03, 1), MAT.hvitTrim, x, 0.8, Dd / 2 + 0.03, hs));
  mesh(teksturUV(avrundetBoks(1.8, 0.35, 0.45, 0.05, 1), 1, 0.3), MAT.brunPlank, 0, 0.2, -1.1, g); mesh(new THREE.BoxGeometry(1.6, 0.06, 0.32), fm(sau ? 0x9fbf45 : 0xd99a3e, 0.9), 0, 0.38, -1.1, g);   /* trau med for */
  if (sau) [[-1.7, 2.4], [1.9, 0.3]].forEach(([x, z]) => mesh(new THREE.SphereGeometry(0.34, 10, 8), fm(0xe6cf7a, 0.95), x, 0.2, z, g).scale.set(1.2, 0.7, 1));   /* høyballer */
  const stolper = [], lekter = [], [x0, x1, z0, z1] = [-2.9, 2.9, -1.6, 3.5];
  const side = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 1.4)), rot = Math.atan2(-(bz - az), bx - ax);
    for (let i = 0; i <= n; i++) { const t = i / n; stolper.push({geo: avrundetBoks(0.15, 0.85, 0.15, 0.04, 1), m: M4(ax + (bx - ax) * t, 0.42, az + (bz - az) * t)}); }
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; [0.3, 0.62].forEach(y => lekter.push({geo: avrundetBoks(L / n + 0.1, 0.1, 0.06, 0.02, 1), m: M4(ax + (bx - ax) * t, y, az + (bz - az) * t, 0, rot, 0)})); } };
  side(x0, z0, x0, z1); side(x0, z1, x1, z1); side(x1, z1, x1, z0); side(x0, z0, -W / 2, z0); side(W / 2, z0, x1, z0);
  mesh(samle(stolper.map(d => ({geo: teksturUV(d.geo, 0.3, 1), m: d.m}))), MAT.brunPlank, 0, 0, 0, g); mesh(samle(lekter.map(d => ({geo: teksturUV(d.geo, 1, 0.2), m: d.m}))), MAT.lysPlank, 0, 0, 0, g);
  const sk = skiltTekst(sau === 'geit' ? 'Geiter' : sau ? 'Sauer' : 'Griser', 1.2); sk.position.set(0.9, 1.25, zf + Dd / 2 + 0.05); g.add(sk);
  bake(g); return g;
}
function lagPaibakeri() {   /* 0.23.0: lyst bakeri med blått tak og en stor pai over døra. Forslag, Even bestemmer utseendet */
  const g = new THREE.Group();
  mesh(teksturUV(new THREE.BoxGeometry(3.2, 2.0, 2.6), 1.4, 0.9), MAT.lysPlank, 0, 1.1, 0, g);
  mesh(avrundetBoks(3.4, 0.2, 2.8, 0.05, 1), fm(0xb9b0a2, 0.9), 0, 0.1, 0, g);
  tak(g, 3.4, 2.6, 2.1, 1.15, MAT.tak);
  [[-1.6], [1.6]].forEach(([x]) => mesh(avrundetBoks(0.12, 2.0, 0.12, 0.02, 1), MAT.hvitTrim, x, 1.1, 1.33, g));
  mesh(teksturUV(new THREE.BoxGeometry(0.8, 1.35, 0.08), 0.35, 0.5), MAT.brunPlank, 0.75, 0.8, 1.32, g);
  mesh(new THREE.BoxGeometry(0.9, 0.7, 0.06), MAT.glass, -0.7, 1.25, 1.32, g);
  [[1.0, 0.1, -0.7, 1.62], [1.0, 0.1, -0.7, 0.88], [0.1, 0.8, -1.18, 1.25], [0.1, 0.8, -0.22, 1.25]].forEach(([w, h, x, y]) => mesh(new THREE.BoxGeometry(w, h, 0.1), MAT.hvitTrim, x, y, 1.36, g));
  mesh(avrundetBoks(0.5, 1.3, 0.5, 0.05, 1), fm(0xb5553a, 0.9), -0.9, 3.0, -0.4, g); mesh(avrundetBoks(0.62, 0.14, 0.62, 0.04, 1), fm(0x8f3f2b, 0.9), -0.9, 3.68, -0.4, g);
  /* den store paien: form, fyll og flettet lokk */
  const pg = new THREE.Group(); pg.position.set(0, 2.75, 1.45); pg.rotation.x = 1.15; g.add(pg);
  mesh(new THREE.CylinderGeometry(0.62, 0.5, 0.22, 20), fm(0xd9a25a, 0.85), 0, 0, 0, pg); mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.06, 20), fm(0xf08a24, 0.7), 0, 0.12, 0, pg);
  mesh(new THREE.TorusGeometry(0.6, 0.07, 8, 22), fm(0xe8b76a, 0.85), 0, 0.12, 0, pg).rotation.x = Math.PI / 2;
  [-0.3, 0, 0.3].forEach(x => { mesh(new THREE.BoxGeometry(0.09, 0.04, 1.05), fm(0xe8b76a, 0.85), x, 0.16, 0, pg); mesh(new THREE.BoxGeometry(1.05, 0.04, 0.09), fm(0xe8b76a, 0.85), 0, 0.17, x, pg); });
  const sk = skiltTekst('Pai', 1.1); sk.position.set(0, 1.9, 1.34); g.add(sk);
  bake(g); return g;
}
function lagVevstol() {   /* 0.24.0: åpent skur med en vevstol, et halvferdig teppe og garnnøster. Forslag, Even bestemmer utseendet */
  const g = new THREE.Group();
  mesh(avrundetBoks(3.3, 0.16, 3.0, 0.05, 1), fm(0xb9b0a2, 0.9), 0, 0.08, 0, g);
  [[-1.5, -1.3], [1.5, -1.3], [-1.5, 1.3], [1.5, 1.3]].forEach(([x, z]) => mesh(avrundetBoks(0.16, 2.3, 0.16, 0.03, 1), MAT.brunPlank, x, 1.3, z, g));
  mesh(teksturUV(new THREE.BoxGeometry(3.2, 2.2, 0.1), 1.4, 1), MAT.lysPlank, 0, 1.26, -1.35, g);
  tak(g, 3.5, 3.1, 2.4, 0.95, MAT.tak2);
  /* selve veven: to stolper, bom oppe og nede, renning og et stripete teppe */
  [-0.75, 0.75].forEach(x => mesh(avrundetBoks(0.12, 1.7, 0.12, 0.02, 1), MAT.brunPlank, x, 1.0, 0.2, g));
  mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.7, 10), MAT.brunPlank, 0, 1.8, 0.2, g).rotation.z = Math.PI / 2; mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.7, 10), MAT.brunPlank, 0, 0.45, 0.2, g).rotation.z = Math.PI / 2;
  for (let i = 0; i < 9; i++) mesh(new THREE.BoxGeometry(0.02, 1.3, 0.02), fm(0xf3eee3, 0.8), -0.6 + i * 0.15, 1.12, 0.2, g);
  [0xe2493a, 0xf2c230, 0x3f8fd6, 0xe2493a, 0x4cb22c].forEach((f, i) => mesh(new THREE.BoxGeometry(1.34, 0.13, 0.05), fm(f, 0.85), 0, 0.56 + i * 0.13, 0.23, g));
  [[1.05, 0.34, 0.9, 0xe2493a, 0.2], [0.75, 0.3, 1.1, 0x3f8fd6, 0.16], [1.2, 0.3, 0.55, 0xf2c230, 0.15]].forEach(([x, y, z, f, r]) => mesh(new THREE.SphereGeometry(r, 12, 10), fm(f, 0.9), x, y, z, g));
  mesh(avrundetBoks(0.9, 0.12, 0.4, 0.03, 1), MAT.brunPlank, 0, 0.5, 0.95, g); [-0.35, 0.35].forEach(x => mesh(avrundetBoks(0.08, 0.4, 0.3, 0.02, 1), MAT.brunPlank, x, 0.3, 0.95, g));   /* krakk */
  const sk = skiltTekst('Vevstol', 1.5); sk.position.set(0, 2.75, 1.56); g.add(sk);
  bake(g); return g;
}
function lagSilo() {
  const g = new THREE.Group();
  mesh(teksturUV(new THREE.CylinderGeometry(1.15, 1.2, 4.6, 24, 1, true), 3, 2.6), MAT.rodPlank, 0, 2.3, 0, g);
  [0.5, 2.3, 4.1].forEach(y => mesh(new THREE.TorusGeometry(1.19, 0.07, 6, 28), MAT.hvitTrim, 0, y, 0, g).rotation.x = Math.PI / 2);
  const kuppel = new THREE.SphereGeometry(1.22, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2); mesh(kuppel, fm(0x9fb0b8, 0.35), 0, 4.6, 0, g);
  mesh(new THREE.ConeGeometry(0.18, 0.3, 10), fm(0x9fb0b8, 0.35), 0, 5.95, 0, g);
  for (let i = 0; i < 9; i++) mesh(new THREE.BoxGeometry(0.42, 0.05, 0.05), MAT.hvitTrim, 0, 0.5 + i * 0.45, 1.23, g);
  [-0.21, 0.21].forEach(x => mesh(new THREE.BoxGeometry(0.05, 4.2, 0.05), MAT.hvitTrim, x, 2.4, 1.23, g));
  mesh(avrundetBoks(2.6, 0.18, 2.6, 0.06, 1), fm(0xb9b0a2, 0.9), 0, 0.09, 0, g);
  bake(g); return g;
}
function lagByggeplass(tekst) {
  const g = new THREE.Group();
  const jg = new THREE.PlaneGeometry(3.2, 2.8); jg.rotateX(-Math.PI / 2); teksturUV(jg, 1.2, 1.2); const j = mesh(jg, MAT.jord, 0, 0.04, 0, g, false); j.receiveShadow = true;
  [[-1.4, -1.2], [1.4, -1.2], [-1.4, 1.2], [1.4, 1.2]].forEach(([x, z]) => mesh(new THREE.BoxGeometry(0.1, 0.7, 0.1), MAT.lysPlank, x, 0.35, z, g));
  for (let i = 0; i < 4; i++) mesh(avrundetBoks(1.8, 0.12, 0.25, 0.03, 1), MAT.lysPlank, -0.5, 0.08 + i * 0.13, 0.4 + (i % 2) * 0.05, g).rotation.y = (i % 2) * 0.12;
  const st = new THREE.Group(); st.position.set(0.8, 0, 0.9); g.add(st); mesh(new THREE.BoxGeometry(0.1, 1.2, 0.1), MAT.brunPlank, 0, 0.6, 0, st);
  const sk = skiltTekst(tekst, 1.3); sk.position.set(0, 1.2, 0.06); st.add(sk);
  bake(g); return g;
}

/* ======================= Bestillingstavle og lastebil (fase 2) ======================= */
function lagTavle() {
  const g = new THREE.Group();
  [-0.75, 0.75].forEach(x => mesh(avrundetBoks(0.14, 2.1, 0.14, 0.03, 1), MAT.brunPlank, x, 1.05, 0, g));
  mesh(teksturUV(avrundetBoks(1.9, 1.25, 0.1, 0.03, 1), 1, 0.7), MAT.lysPlank, 0, 1.45, 0, g);
  [[-0.5, 1.62, 0xfff3c4], [0.08, 1.66, 0xd9f2c4], [0.55, 1.5, 0xffe0d2], [-0.2, 1.18, 0xdcecff]].forEach(([x, y, f], i) => { const l = mesh(new THREE.BoxGeometry(0.4, 0.46, 0.02), fm(f, 0.8), x, y, 0.065, g); l.rotation.z = (i % 2 ? 1 : -1) * 0.06; });
  const sh = new THREE.Shape(); sh.moveTo(-1.1, 0); sh.lineTo(1.1, 0); sh.lineTo(0, 0.4); sh.lineTo(-1.1, 0);
  const tg = new THREE.ExtrudeGeometry(sh, {depth: 0.5, bevelEnabled: false}); tg.translate(0, 0, -0.25); mesh(tg, MAT.tak, 0, 2.15, 0, g);
  const treff = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.6, 1), new THREE.MeshBasicMaterial({visible: false})); treff.position.y = 1.3; g.add(treff);
  return g;
}
/* 0.44.0 Oppdragstavla (Even 7.12): en grønn tavle med tre lapper og en blink på toppen */
function lagOppdTavle() {
  const g = new THREE.Group(), gron = fm(0x2e7d32, 0.7), gull = fm(0xffc93c, 0.35), hvit = fm(0xffffff, 0.8), rod = fm(0xd8372e, 0.5);
  [-0.8, 0.8].forEach(x => mesh(avrundetBoks(0.14, 2.3, 0.14, 0.03, 1), MAT.brunPlank, x, 1.15, 0, g));
  mesh(avrundetBoks(2.0, 1.35, 0.12, 0.04, 1), gull, 0, 1.5, 0, g); mesh(new THREE.BoxGeometry(1.84, 1.2, 0.04), gron, 0, 1.5, 0.05, g);
  [[-0.55, 0xfff6e3], [0, 0xfff3c4], [0.55, 0xe3f2fd]].forEach(([x, f], i) => { const l = mesh(new THREE.BoxGeometry(0.46, 0.8, 0.02), fm(f, 0.85), x, 1.48, 0.08, g); l.rotation.z = (i - 1) * 0.05;
    mesh(new THREE.BoxGeometry(0.12, 0.12, 0.02), fm(0x6aa84f, 0.6), x - 0.12, 1.72, 0.095, g); [1.72, 1.5, 1.28].forEach(y => mesh(new THREE.BoxGeometry(0.22, 0.035, 0.02), fm(0x9e9e9e, 0.8), x + 0.06, y, 0.095, g)); });
  const blink = new THREE.Group(); blink.position.set(0, 2.62, 0); g.add(blink);   /* blinken på toppen */
  [[0.42, rod], [0.32, hvit], [0.22, rod], [0.12, hvit], [0.05, rod]].forEach(([r, m], i) => { const c = mesh(new THREE.CylinderGeometry(r, r, 0.05, 28), m, 0, 0, 0.02 + i * 0.012, blink); c.rotation.x = Math.PI / 2; });
  mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 6), MAT.brunPlank, 0, 2.3, -0.03, g);
  const treff = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.1, 1), new THREE.MeshBasicMaterial({visible: false})); treff.position.y = 1.5; g.add(treff);
  return g;
}
let bil = null; const bilKo = {n: 0, fase: 0, t: 0}, BIL_Z = VEI_Z + 1.0;   /* 0.15.5: litt lenger ut, så varebilen ikke kjører gjennom bilen til Blomst */   /* lastebilen holder ytre felt, kundene kjører innerst mot gården */
function lagLastebil(skinn) {
  if (skinn === 'jul') { const g = lagSlede(); g.userData.skinn = 'jul'; g.visible = false; scene.add(g); return g; }   /* 0.37.0 Julesleden */
  const fest = skinn === 'bursdag', g = new THREE.Group(), rod = fm(fest ? 0x4caf50 : 0xd9463a, 0.5), lys = fm(0xfff6e3, 0.6), mork = fm(0x3a3a40, 0.7);
  mesh(avrundetBoks(1.5, 1.35, 1.7, 0.2, 3), rod, 1.35, 1.25, 0, g);                       // førerhus
  mesh(avrundetBoks(0.9, 0.7, 1.75, 0.15, 3), rod, 2.25, 0.9, 0, g);                        // panser
  mesh(new THREE.BoxGeometry(0.06, 0.6, 1.3), fm(0xbfe3f2, 0.2), 2.11, 1.5, 0, g);          // frontrute
  mesh(avrundetBoks(3.0, 0.2, 1.9, 0.05, 1), MAT.brunPlank, -0.9, 0.75, 0, g);              // plan
  [[-0.9, 1.15, 0.92, 3.0, 0.08], [-0.9, 1.15, -0.92, 3.0, 0.08], [-2.38, 1.15, 0, 0.08, 1.9]].forEach(([x, y, z, w, d]) => mesh(avrundetBoks(w, 0.7, d, 0.03, 1), MAT.lysPlank, x, y, z, g));
  /* 0.16.0 Bursdagsbilen (Evens tegning 15.11): grønn bil, tre røde ballonger bak og gaver på planet */
  if (fest) { [[0xe0473a, 0xffd23f], [0x3d8bd9, 0xffffff], [0xf39c34, 0xe0473a]].forEach(([c, b], i) => { const x = -1.7 + i * 0.75, z = i === 1 ? -0.3 : 0.3; mesh(avrundetBoks(0.6, 0.5, 0.6, 0.05, 1), fm(c, 0.6), x, 1.12, z, g); mesh(new THREE.BoxGeometry(0.62, 0.52, 0.12), fm(b, 0.5), x, 1.12, z, g); mesh(new THREE.BoxGeometry(0.12, 0.52, 0.62), fm(b, 0.5), x, 1.12, z, g); });
    [[-2.3, 0.55, 2.9], [-2.3, 0, 3.3], [-2.3, -0.55, 2.8]].forEach(([x, z, y]) => { mesh(new THREE.CylinderGeometry(0.012, 0.012, y - 1.5, 4), fm(0xffffff, 0.8), x, (y + 1.5) / 2, z, g); mesh(new THREE.SphereGeometry(0.3, 14, 12), fm(0xe0473a, 0.35), x, y + 0.28, z, g).scale.set(1, 1.2, 1); }); }
  else [[-1.6, 0.3, 0], [-0.5, -0.35, 0], [-1.58, 0.28, 0.25]].forEach(([x, z, r], i) => { const k = mesh(avrundetBoks(0.7, 0.55, 0.7, 0.05, 1), MAT.brunPlank, x, 1.15 + (i === 2 ? 0.55 : 0), z, g); k.rotation.y = r; });   // kasser. 0.15.6 (Even 15.11: «eska flyr»): den øverste står rett oppå den nederste
  [[1.9, 0.95], [1.9, -0.95], [-1.6, 0.95], [-1.6, -0.95]].forEach(([x, z]) => { const h = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 14), mork, x, 0.42, z, g); h.rotation.x = Math.PI / 2; const n = mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.32, 10), lys, x, 0.42, z, g); n.rotation.x = Math.PI / 2; });
  [0.55, -0.55].forEach(z => mesh(new THREE.SphereGeometry(0.13, 8, 6), fm(0xfff2a8, 0.3), 2.7, 0.95, z, g));
  const sk = skiltTekst(fest ? 'EVN har bursdag' : 'Min gård', fest ? 2.4 : 1.5); sk.position.set(-0.9, 1.2, 0.97); g.add(sk);
  g.userData.skinn = skinn || null; g.visible = false; scene.add(g); return g;
}
/* 0.15.0 (Even 15.11): varebilen er gårdens egen. Den står parkert på gården, kjører ut med varene når en bestilling leveres, og kommer tilbake.
   Skinn fra årstidsbilene (bursdag, valentin osv.) kommer senere og bytter bare utseendet. Bare til pynt: reglene er allerede brukt. */
const VAREBIL_PLASS = [-5.5, 1.7];   /* Even 15.11: lenger bak, helt inntil låven */   /* Even 15.11: på gårdsveien inntil låven, med fronten mot veien. Gårdsveien er alltid fri for bygg */
let varebilT = null;
window.akerY = (x, z) => { for (const u of ting.values()) if (u.type === 'aker' && u.plassert && Math.abs(x - u.x) < STR / 2 - 0.1 && Math.abs(z - u.z) < STR / 2 - 0.1) return 0.27; return 0; };   /* høyden på jorda i åkeren */
function synkVarebil() {
  const sk = (s.skinn && s.skinn.valgt) || null;   /* 0.16.0: skinnet byttes når bilen står parkert */
  if (bil && bil.userData.skinn !== sk && bilKo.fase === 0) { scene.remove(bil); const i = klikkbare.indexOf(bil); if (i >= 0) klikkbare.splice(i, 1); ting.delete('varebil'); varebilT = null; bil = null; }
  if (!bil) bil = lagLastebil(sk);
  if (!varebilT) { varebilT = {type: 'varebil', id: 'varebil', gruppe: bil, fot: FOT.varebil, hoyde: 2.6}; ting.set('varebil', varebilT); eierAv(bil); klikkbar(bil); varebilT.ikon = lagIkon(varebilT.hoyde); bil.add(varebilT.ikon); }
  if (!varebilT.plassert) { plasser(varebilT, ...VAREBIL_PLASS, 0); bil.visible = true; bil.rotation.y = -Math.PI / 2; }
}
function kjorLastebil() { bilKo.n++; if (!bil) synkVarebil(); const redusert = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (bilKo.fase !== 0) return;
  if (redusert) { sprett.push({o: bil, t: 0}); bilKo.n = 0; return; }   /* redusert bevegelse: bilen spretter litt der den står */
  const x0 = varebilT.x, z0 = varebilT.z; bilKo.fase = 1; bilKo.t = 0;
  bilKo.vei = [[x0, VEI_Z - 1.6, 's'], [x0 + 2.6, BIL_Z, 's'], [36, BIL_Z]];   /* rett ut gårdsveien og østover */ bilKo.i = 0;   /* ut gårdsveien og østover */
  bilKo.hjem = [[-36, BIL_Z], [x0 + 3.6, BIL_Z, 'n'], [x0, VEI_Z - 1.6, 'b'], [x0, z0, 'b']];   /* forbi porten og rygg inn gårdsveien til låven (n = brems ned, b = rygg) */
}
function oppdaterBil(dt) {
  if (!bil || bilKo.fase === 0) return;
  if (bilKo.fase === 2) { bilKo.t += dt; if (bilKo.t > 2.5) { bilKo.fase = 3; bilKo.vei = bilKo.hjem; bilKo.i = 0; bil.position.set(-36, 0, BIL_Z); bil.rotation.y = 0; bil.visible = true; } return; }   /* ute på levering */
  const m = bilKo.vei[bilKo.i], dx = m[0] - bil.position.x, dz = m[1] - bil.position.z, d = Math.hypot(dx, dz), sist = bilKo.i === bilKo.vei.length - 1;
  const bak = m[2] === 'b', fart = bak ? 1.5 : m[2] === 's' ? 2.2 : Math.max(1.4, Math.min(7, m[2] === 'n' ? d * 1.0 + 2.2 : 99, 1.4 + bilKo.t * 3)); bilKo.t += dt;
  const steg = Math.min(d, fart * dt), naer = d < 0.8;
  /* 0.15.5 (Even 15.11: «varebilen må lære seg å svinge bedre»): bilen kjører dit fronten peker og svinger med en svingradius på ca. 2,6 m, også når den rygger */
  if (d > 0.01) { const maal = bak ? Math.atan2(dz, -dx) : Math.atan2(-dz, dx);
    if (naer) { bil.position.x += dx / d * steg; bil.position.z += dz / d * steg; bil.rotation.y = snuMot(bil.rotation.y, maal, dt * 4); }
    else { let df = maal - bil.rotation.y; df = Math.atan2(Math.sin(df), Math.cos(df)); const maks = fart / 2.6 * dt; bil.rotation.y += Math.max(-maks, Math.min(maks, df));
      const r = bak ? -1 : 1; bil.position.x += Math.cos(bil.rotation.y) * steg * r; bil.position.z -= Math.sin(bil.rotation.y) * steg * r; } }
  if (Math.hypot(m[0] - bil.position.x, m[1] - bil.position.z) < (sist ? 0.02 : 0.5)) { bilKo.i++;
    if (bilKo.i >= bilKo.vei.length) {
      if (bilKo.fase === 1) { bilKo.fase = 2; bilKo.t = 0; bil.visible = false; }
      else { const igjen = bilKo.n > 1; bilKo.fase = 0; bilKo.n = 0; plasser(varebilT, varebilT.x, varebilT.z, 0); bil.rotation.y = -Math.PI / 2; synkVarebil(); if (igjen) kjorLastebil(); } } }   /* QA 15.11: en levering mens bilen var ute gir en ny tur */
  bil.position.y = hoyde(bil.position.x, bil.position.z) + Math.abs(Math.sin((bil.position.x + bil.position.z) * 1.7)) * 0.04;
}

/* ======================= Kunder som kjører innom (Even 11.11: «drive through») =======================
   Blomsterkatten er hentet fra grenen prototype/bondegard-kattekunde (testscene 0.8.6, laget etter Evens tegning). Modellen er uendret.
   I spillet sitter hun i en liten åpen bil, stopper på veien foran markedsbua og sier hva hun vil kjøpe. Trykk på henne eller snakkebobla for å selge.
   Har du ikke varen, venter hun litt og kjører videre. Det gir ingen straff. */
const KATT_VARIANTER = [
  {navn: 'Lavendel', pels: 0xcaa8e6},
  {navn: 'Mynte', pels: 0xa8dcc6},
  {navn: 'Fersken', pels: 0xf5c3a4},
];
const BOD_FORAN = new THREE.Vector3(-10.3, 0, 9.5), VEI_INN = new THREE.Vector3(-10.3, 0, 12.6);
let katt = null, kattBobleTid = 0, kattVariant = 0;
const kattBoble = document.getElementById('kattBoble');
function filtTekstur() { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const d = x.createImageData(128, 128);
  for (let i = 0; i < d.data.length; i += 4) { const v = 150 + Math.random() * 105; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 10); return t; }
function hjerteGeo(s) { const h = new THREE.Shape(); h.moveTo(0, -0.9 * s); h.bezierCurveTo(-0.15 * s, -0.55 * s, -1 * s, -0.2 * s, -0.75 * s, 0.35 * s); h.bezierCurveTo(-0.55 * s, 0.85 * s, -0.05 * s, 0.75 * s, 0, 0.3 * s);
  h.bezierCurveTo(0.05 * s, 0.75 * s, 0.55 * s, 0.85 * s, 0.75 * s, 0.35 * s); h.bezierCurveTo(1 * s, -0.2 * s, 0.15 * s, -0.55 * s, 0, -0.9 * s); return new THREE.ShapeGeometry(h, 10); }
function pinne(a, b, r, mat, parent) { const d = new THREE.Vector3().subVectors(b, a), m = mesh(new THREE.CylinderGeometry(r * 0.8, r, d.length(), 6), mat, 0, 0, 0, parent, false);
  m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(OPP, d.clone().normalize()); return m; }
// Etter at en form er bøyd, får sømmen (der første og siste rad møtes) felles normaler, så den ikke synes som en strek
function glattSoem(geo) { const p = geo.attributes.position, n = geo.attributes.normal, m = new Map();
  for (let i = 0; i < p.count; i++) { const k = p.getX(i).toFixed(4) + ',' + p.getY(i).toFixed(4) + ',' + p.getZ(i).toFixed(4); if (!m.has(k)) m.set(k, []); m.get(k).push(i); }
  m.forEach(l => { if (l.length < 2) return; const v = new THREE.Vector3(); l.forEach(i => v.x += n.getX(i)); l.forEach(i => v.y += n.getY(i)); l.forEach(i => v.z += n.getZ(i)); v.normalize(); l.forEach(i => n.setXYZ(i, v.x, v.y, v.z)); }); return geo; }
const kjoleFarge = hex => SRGB(hex).lerp(SRGB(0xe6d0fa), 0.1); // kjolen er litt lysere enn pelsen
function lagKatt() {
  const g = new THREE.Group(), kropp = new THREE.Group(); g.add(kropp); g.visible = false; scene.add(g);
  const pels = std({color: SRGB(KATT_VARIANTER[0].pels), roughness: 0.95, bumpMap: filtTekstur(), bumpScale: 0.014}); pels.userData.egen = true; // egen farge per katt
  const rosa = fm(0xf3a9c3, 0.9), lilla = fm(0x55307a, 0.4), gronn = fm(0x86b84e, 0.8);
  // Kropp (0.8.4, etter Evens figurtegning): kjole av mykt stoff med noen brede folder, en avrundet, tykk skjørtekant og blå hjerter
  // (to til venstre og tre til høyre forfra). Alle buede deler er dreide profiler, så overgangene blir myke uten mange små detaljer.
  const V2 = (r, y) => new THREE.Vector2(r, y), dreid = (pkt, n, seg) => new THREE.LatheGeometry(new THREE.SplineCurve(pkt.map(([r, y]) => V2(r, y))).getPoints(n), seg, Math.PI); /* sømmen havner bak */
  const kjole = std({color: kjoleFarge(KATT_VARIANTER[0].pels), roughness: 0.85, side: THREE.DoubleSide});
  // Profil fra skjørtekanten (innsiden av den rullede kanten) opp til en jevn, avrundet halsåpning
  const prof = [[0.462, 0.245], [0.476, 0.228], [0.497, 0.224], [0.508, 0.238], [0.502, 0.255], [0.478, 0.3], [0.435, 0.375], [0.383, 0.46], [0.33, 0.56], [0.29, 0.66], [0.262, 0.76], [0.248, 0.86], [0.241, 0.94], [0.222, 0.995], [0.185, 1.024], [0.15, 1.032], [0.13, 1.026], [0.124, 1.01]];
  const ytre = new THREE.SplineCurve(prof.slice(4).map(([r, y]) => V2(r, y))).getPoints(40);
  const rAt = y => { for (let i = 1; i < ytre.length; i++) if (ytre[i].y >= y) { const p = ytre[i - 1], q = ytre[i]; return p.x + (q.x - p.x) * (y - p.y) / (q.y - p.y); } return ytre[ytre.length - 1].x; };
  // Seks brede, svake folder som starter på overkroppen og blir dypere nedover, og en kant som faller mykt litt lavere der folden går ut
  const kjoleP = (v, y, r) => { const fb = Math.sin(v * 6 + 0.3), w = Math.min(1, Math.max(0, (0.95 - y) / 0.68)) ** 1.25, k = 1 + 0.045 * w * fb, d = Math.min(1, Math.max(0, (0.45 - y) / 0.2)) * 0.02 * ((1 + fb) / 2) ** 2;
    return new THREE.Vector3(Math.sin(v) * r * k, y - d, Math.cos(v) * r * k * 0.9); };
  const kjoleGeo = dreid(prof, 64, 48);
  { const p = kjoleGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), q = kjoleP(Math.atan2(x, z), p.getY(i), Math.hypot(x, z)); p.setXYZ(i, q.x, q.y, q.z); } kjoleGeo.computeVertexNormals(); glattSoem(kjoleGeo); }
  const skjorte = new THREE.Group(); skjorte.position.y = 1.0; kropp.add(skjorte);
  mesh(kjoleGeo, kjole, 0, -1.0, 0, skjorte);
  // Hjertene ligger på stoffet: posisjon og retning regnes fra den samme flaten som kjolen
  const hjKant = fm(0x3f8fe6, 0.6), gFyll = hjerteGeo(0.037), gKant = hjerteGeo(0.05), hy = 0.335, e = 0.01;
  [-0.77, -0.56, 0.45, 0.66, 0.87].forEach(v => { const p = kjoleP(v, hy, rAt(hy)), n = kjoleP(v + e, hy, rAt(hy)).sub(p).cross(kjoleP(v, hy + e, rAt(hy + e)).sub(p)).normalize();
    [[gKant, hjKant, 0.008], [gFyll, kjole, 0.013]].forEach(([geo, mat, ut]) => { const h = mesh(geo, mat, 0, 0, 0, skjorte, false); h.position.copy(p).addScaledVector(n, ut); h.position.y -= 1.0; h.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n); }); });
  bakeDirekte(skjorte);
  // Korte bein med føtter som er flate under og har tre tær antydet i formen
  // Pote: én avrundet form med to grunne skiller foran, så tre tær anes uten egne deler. Føttene er i tillegg flate under.
  const pote = (flat, ty) => { const geo = new THREE.SphereGeometry(1, 36, 18).rotateY(-Math.PI / 2), p = geo.attributes.position; /* teksturens søm havner bak */
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const foran = Math.min(1, Math.max(0, (z - 0.25) / 0.5)) * Math.min(1, Math.max(0, (ty - y) / 0.6));
      const skille = 1 - 0.13 * foran * (Math.exp(-(((x - 0.3) / 0.085) ** 2)) + Math.exp(-(((x + 0.3) / 0.085) ** 2))), bred = 1 + 0.06 * foran;
      x *= skille * bred; z *= skille; if (flat && y < 0) y *= 0.45; p.setXYZ(i, x, y, z); }
    geo.computeVertexNormals(); return glattSoem(geo); };
  const fot = pote(true, 0.9), haand = pote(false, 0.35);
  const beina = [-1, 1].map(s => { const bg = new THREE.Group(); bg.position.set(s * 0.15, 0.44, 0); g.add(bg);
    mesh(new THREE.CylinderGeometry(0.115, 0.11, 0.36, 14), pels, 0, -0.18, 0, bg);
    mesh(fot, pels, 0, -0.4, 0.05, bg).scale.set(0.135, 0.09, 0.18);
    bakeDirekte(bg); return bg; });
  // Armer: én myk, dreid form fra skulderen til håndleddet, en pote med tre tær antydet i formen og et kort, avrundet pufferme som smalner inn mot armen
  const armer = [-1, 1].map(s => { const ag = new THREE.Group(); ag.position.set(s * 0.235, 0.97, 0.02); ag.rotation.z = s * 0.62; kropp.add(ag);
    mesh(dreid([[0.001, -0.29], [0.056, -0.27], [0.063, -0.18], [0.068, -0.06], [0.062, 0.02], [0.001, 0.05]], 16, 14), pels, 0, 0, 0, ag);
    mesh(haand, pels, 0, -0.32, 0.012, ag).scale.set(0.082, 0.08, 0.09);
    mesh(dreid([[0.064, -0.12], [0.07, -0.138], [0.082, -0.143], [0.092, -0.132], [0.108, -0.1], [0.116, -0.05], [0.112, 0.0], [0.094, 0.04], [0.055, 0.072], [0.001, 0.08]], 20, 16), kjole, 0, 0, 0, ag);
    bakeDirekte(ag); return ag; });
  // Lang hale festet nederst på ryggen (ved hoftene). Den kommer ut gjennom en liten åpning i kjolen, svinger litt ut til siden,
  // buer opp bak kroppen og ender i en myk, avrundet tupp. Krøllen holdes godt bak og under hodet.
  const hale = new THREE.Group(); hale.position.set(0, 0.48, -0.3); kropp.add(hale);
  const hk = new THREE.CatmullRomCurve3([[0, 0, 0], [-0.03, -0.03, -0.12], [-0.1, -0.02, -0.25], [-0.2, 0.08, -0.36], [-0.28, 0.24, -0.42], [-0.31, 0.4, -0.42], [-0.29, 0.5, -0.34], [-0.24, 0.52, -0.26], [-0.21, 0.45, -0.25], [-0.22, 0.39, -0.3]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const hs = 40, hr = 10, tg = new THREE.TubeGeometry(hk, hs, 0.058, hr), tupp = 1.2 - 0.5;
  { const p = tg.attributes.position, c = new THREE.Vector3(), q = new THREE.Vector3();
    for (let i = 0; i <= hs; i++) { hk.getPointAt(i / hs, c); const f = 1.2 - 0.5 * (i / hs) ** 1.2; for (let j = 0; j <= hr; j++) { const k = i * (hr + 1) + j; q.fromBufferAttribute(p, k).sub(c).multiplyScalar(f).add(c); p.setXYZ(k, q.x, q.y, q.z); } } tg.computeVertexNormals(); glattSoem(tg); }
  mesh(tg, pels, 0, 0, 0, hale); mesh(new THREE.SphereGeometry(0.058 * tupp, 12, 10), pels, -0.22, 0.39, -0.3, hale);
  { // Åpningen: en liten, rullet stoffkant rundt halen der den går ut av kjolen
    const q = new THREE.Vector3(), ut = t => { hk.getPointAt(t, q); q.add(hale.position); const sp = kjoleP(Math.atan2(q.x, q.z / 0.9), q.y, rAt(q.y)); return Math.hypot(q.x, q.z) > Math.hypot(sp.x, sp.z); };
    let t0 = 0; while (t0 < 0.5 && !ut(t0)) t0 += 0.01; hk.getPointAt(t0, q);
    mesh(new THREE.TorusGeometry(0.084, 0.018, 8, 20), kjole, q.x, q.y, q.z, hale).quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), hk.getTangentAt(t0)); }
  bakeDirekte(hale);
  // Hode: stort og rundt, med myke kinn, litt mer dybde i ansiktet og store spisse ører
  const hode = new THREE.Group(); hode.position.y = 1.4; kropp.add(hode);
  // Den nedre delen av hodet er litt fyldigere, så kinnene blir myke og ansiktet får mer dybde, uten skarpe overganger
  const A = 0.52, B = 0.39, C = 0.47, fylde = yu => 1 + 0.075 * Math.exp(-(((yu + 0.32) / 0.3) ** 2));
  const hodeGeo = new THREE.SphereGeometry(1, 32, 20).rotateY(-Math.PI / 2); /* teksturens søm havner bak */ { const p = hodeGeo.attributes.position; for (let i = 0; i < p.count; i++) { const f = fylde(p.getY(i)); p.setXYZ(i, p.getX(i) * A * f, p.getY(i) * B, p.getZ(i) * C * f); } hodeGeo.computeVertexNormals(); glattSoem(hodeGeo); }
  mesh(hodeGeo, pels, 0, 0, 0, hode);
  [-1, 1].forEach(s => { const o = new THREE.Group(); o.position.set(s * 0.35, 0.21, -0.03); o.rotation.z = -s * 0.36; hode.add(o);
    mesh(new THREE.ConeGeometry(0.2, 0.48, 16), pels, 0, 0.19, 0, o).scale.z = 0.62;
    const inn = mesh(new THREE.ConeGeometry(0.135, 0.35, 12), rosa, 0, 0.16, 0.07, o, false); inn.scale.z = 0.35; o.updateMatrix(); [...o.children].forEach(m => { m.applyMatrix4(o.matrix); hode.add(m); }); hode.remove(o); });
  const flate = (x, y, ut = 0.004) => { const f = fylde(y / B); return new THREE.Vector3(x, y, C * f * Math.sqrt(Math.max(0, 1 - (x / (A * f)) ** 2 - (y / B) ** 2)) + ut); };
  const oyne = new THREE.Group(); oyne.position.y = 0.03; hode.add(oyne); /* begge øynene i én gruppe, så de blunker sammen og tegnes med ett kall */
  [-1, 1].forEach(s => { const p = flate(s * 0.16, 0.03, -0.006);
    mesh(new THREE.SphereGeometry(1, 12, 10), lilla, p.x, 0, p.z, oyne, false).scale.set(0.034, 0.046, 0.022);
    mesh(new THREE.SphereGeometry(0.011, 6, 4), fm(0xffffff, 0.3), p.x + 0.01, 0.017, p.z + 0.019, oyne, false); }); bakeDirekte(oyne);
  // Munn: liten strek ned fra nesen og en myk «w»
  const munn = [[0, -0.075], [0, -0.115]].map(([x, y]) => flate(x, y));
  mesh(new THREE.TubeGeometry(new THREE.LineCurve3(munn[0], munn[1]), 2, 0.011, 6), lilla, 0, 0, 0, hode, false);
  const w = new THREE.CatmullRomCurve3([[-0.13, -0.1], [-0.1, -0.15], [-0.045, -0.165], [0, -0.115], [0.045, -0.165], [0.1, -0.15], [0.13, -0.1]].map(([x, y]) => flate(x, y)));
  mesh(new THREE.TubeGeometry(w, 24, 0.011, 6), lilla, 0, 0, 0, hode, false);
  // Blomster mellom ørene: prestekrage, rosa knopp og en kvist med blå knopper
  const blomst = new THREE.Group(); blomst.position.set(0, B * 0.75, 0); hode.add(blomst);
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  pinne(V(-0.1, 0), V(-0.2, 0.52, 0.02), 0.014, gronn, blomst); pinne(V(0.08, 0), V(0.14, 0.48, 0.01), 0.013, gronn, blomst); pinne(V(0.12, 0.22), V(0.3, 0.4, 0.02), 0.01, gronn, blomst);
  const P = [-0.2, 0.55, 0.03], kronblad = fm(0xfff3f5, 0.7);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, b = mesh(new THREE.SphereGeometry(1, 8, 6), kronblad, P[0] + Math.cos(a) * 0.075, P[1] + Math.sin(a) * 0.075, P[2], blomst, false); b.scale.set(0.072, 0.025, 0.012); b.rotation.z = a; }
  mesh(new THREE.SphereGeometry(1, 10, 8), fm(0xf2b21d, 0.6), P[0], P[1], P[2] + 0.012, blomst, false).scale.set(0.042, 0.042, 0.022);
  mesh(new THREE.SphereGeometry(1, 10, 8), fm(0xe8699b, 0.6), 0.14, 0.52, 0.01, blomst, false).scale.set(0.035, 0.06, 0.035);
  [[0.3, 0.42], [0.23, 0.37], [0.34, 0.36]].forEach(([x, y]) => mesh(new THREE.SphereGeometry(0.026, 8, 6), fm(0xc4dcf2, 0.6), x, y, 0.02, blomst, false));
  [[-0.14, 0.18, 0.6], [0.11, 0.25, -0.6], [-0.18, 0.36, -0.5]].forEach(([x, y, r]) => { const l = mesh(new THREE.SphereGeometry(1, 8, 6), gronn, x, y, 0.01, blomst, false); l.scale.set(0.065, 0.02, 0.025); l.rotation.z = r; }); bakeDirekte(blomst); bakeDirekte(hode);
  // Usynlig trykkflate som følger katten
  const treff = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 2.4, 10), new THREE.MeshBasicMaterial({visible: false})); treff.position.y = 1.2; g.add(treff); treff.userData.eier = g; klikkbar(treff);
  g.scale.setScalar(0.92); g.userData = {katt: true, hjerteY: 2.45, kropp, skjorte, hode, oyne, blomst, pels, kjole, gangV: 0, lopV: 0, lop: false, beina, armer, hale, tilst: 'borte', tid: 1.5, vei: [], etter: null, hopp: 0, fase: 0, blunk: 2};
  katt = g;
}
function kattSi(tekst, tid = 3) { kattBoble.textContent = tekst; kattBoble.style.display = 'block'; kattBobleTid = tid; }
const KATT_HOPP = 0.75; // sekunder: sats, svev og landing
function oppdaterKatt(dt, t) { if (!katt) return; const u = katt.userData, fart = u.lop ? 3.4 : 1.5;
  if (u.tilst === 'borte') { u.tid -= dt; if (u.tid <= 0) { if (u.vart) kattVariant = (kattVariant + 1) % KATT_VARIANTER.length; u.vart = true; u.pels.color.copy(SRGB(KATT_VARIANTER[kattVariant].pels)); u.kjole.color.copy(kjoleFarge(KATT_VARIANTER[kattVariant].pels));
      katt.position.set(-32, 0, VEI_INN.z); katt.rotation.y = Math.PI / 2; u.vei = [VEI_INN.clone(), BOD_FORAN.clone()]; u.etter = 'ankomst'; u.tilst = 'gaar'; u.lop = false; katt.visible = true; } return; }
  let gaar = false;
  if (u.tilst === 'gaar') { tmp.copy(u.vei[0]).sub(katt.position); tmp.y = 0; const d = tmp.length();
    if (d < 0.06) { u.vei.shift(); if (!u.vei.length) { if (u.etter === 'ankomst') { u.tilst = 'onsker'; u.tid = 4.5;  } else if (u.etter === 'kunde') u.tilst = 'staar'; else if (u.etter === 'kundeUt') { u.tilst = 'staar'; katt.visible = false; } else { u.tilst = 'borte'; u.tid = rr(4, 8); katt.visible = false; } } }
    else { katt.rotation.y = snuMot(katt.rotation.y, Math.atan2(tmp.x, tmp.z), dt * 6); katt.position.addScaledVector(tmp.normalize(), Math.min(d, dt * fart)); gaar = true; } }
  else if (u.tilst === 'onsker') { katt.rotation.y = snuMot(katt.rotation.y, Math.atan2(-10.5 - katt.position.x, 8.0 - katt.position.z), dt * 5); u.tid -= dt;
    if (u.tid <= 0) { u.tilst = 'glad'; u.tid = 2.2; u.hopp = KATT_HOPP; visHjerte(_v1.copy(katt.position).add(_v2.set(0, u.hjerteY, 0))); kattSi('Takk! 💜', 2); } }
  else if (u.tilst === 'glad') { u.tid -= dt; if (u.tid <= 0) { u.vei = [VEI_INN.clone(), V3(32, VEI_INN.z)]; u.etter = 'ut'; u.tilst = 'gaar'; u.lop = true; } }
  else if (u.tilst === 'demo') { gaar = u.demo === 'gaa' || u.demo === 'lope'; u.lop = u.demo === 'lope'; if (u.demo === 'hoppe' && u.hopp <= 0) { u.demoPause = (u.demoPause || 0) - dt; if (u.demoPause <= 0) { u.hopp = KATT_HOPP; u.demoPause = 0.45; } } }
  // Bevegelse (0.8.6). Stå, gå og løp glir over i hverandre. Beina svinger fra hoftene og løftes litt når de føres frem, uten å nå
  // skjørtet. Kjolen vrir seg og løfter kanten litt i fart og i svev. Halen svaier og strekker seg bakover i løp. Blomstene svaier forsiktig.
  u.gangV = mot(u.gangV, gaar && !u.lop ? 1 : 0, 6, dt); u.lopV = mot(u.lopV, gaar && u.lop ? 1 : 0, 6, dt); const fartV = u.gangV + u.lopV;
  u.fase += dt * (9 * u.gangV + 15 * u.lopV); const s = Math.sin(u.fase), c = Math.cos(u.fase), jubel = u.tilst === 'glad' || (u.hopp > 0 && !u.stille);   /* 0.9.7: hoppet ut av bilen er rolig, uten viftende armer (Ivar 12.11: «hun rister») */
  // Hopp: 0-0,18 sats (synker sammen), 0,18-0,82 svev, 0,82-1 landing (myk fjæring)
  let hy = 0, klem = 0, svev = 0; if (u.hopp > 0) { u.hopp = Math.max(0, u.hopp - dt); const p = 1 - u.hopp / KATT_HOPP;
    if (p < 0.18) klem = Math.sin(p / 0.18 * Math.PI / 2) * 0.08; else if (p < 0.82) { const q = (p - 0.18) / 0.64; hy = Math.sin(q * Math.PI) * 0.5; svev = Math.sin(q * Math.PI); klem = -0.05 * Math.sin(q * Math.PI); } else klem = Math.sin((p - 0.82) / 0.18 * Math.PI) * 0.1; }
  const benAmp = 0.42 * u.gangV + 0.5 * u.lopV;
  u.beina.forEach((b, i) => { const sg = i ? -1 : 1; b.rotation.x = mot(b.rotation.x, svev > 0.05 ? -0.3 * svev : sg * s * benAmp, 16, dt); b.position.y = 0.44 + Math.max(0, sg * c) * 0.03 * fartV; });
  u.kropp.rotation.x = mot(u.kropp.rotation.x, 0.04 * u.gangV + 0.13 * u.lopV, 6, dt); // lener seg litt frem i fart
  u.kropp.rotation.z = mot(u.kropp.rotation.z, s * (0.04 * u.gangV + 0.03 * u.lopV) + (fartV < 0.1 ? Math.sin(t * 0.6) * 0.015 : 0), 8, dt);
  u.kropp.rotation.y = mot(u.kropp.rotation.y, s * (0.06 * u.gangV + 0.08 * u.lopV), 10, dt);
  u.kropp.scale.y = (1 + Math.sin(t * 2.2) * 0.012 * (1 - Math.min(1, fartV))) * (1 - klem);
  const flar = 0.025 * u.lopV + 0.07 * svev + Math.abs(s) * 0.01 * fartV; u.skjorte.scale.set(1 + flar, 1 - flar * 0.6, 1 + flar);
  u.armer.forEach((a, i) => { const sd = i ? 1 : -1, sg = i ? 1 : -1; a.rotation.x = mot(a.rotation.x, jubel ? -0.6 : sg * s * (0.5 * u.gangV + 0.85 * u.lopV), 12, dt);
    a.rotation.z = mot(a.rotation.z, sd * (jubel ? 1.55 + Math.sin(t * 14) * 0.25 * (1 - svev) : 0.62 + 0.1 * u.lopV), 10, dt); });
  u.hale.rotation.z = Math.sin(t * 2.4) * 0.22 * (1 - u.lopV * 0.5) + s * 0.12 * fartV; u.hale.rotation.y = Math.sin(t * 1.3) * 0.15;
  u.hale.rotation.x = mot(u.hale.rotation.x, -0.3 * u.lopV - 0.35 * svev + 0.15 * klem, 8, dt);
  katt.position.y = (u.iBil ? u.bilY : Math.max(0, hoyde(katt.position.x, katt.position.z))) + Math.abs(s) * (0.03 * u.gangV + 0.07 * u.lopV) + hy;
  u.blomst.rotation.z = Math.sin(t * 1.7) * 0.05 + s * 0.06 * fartV; u.blomst.rotation.x = mot(u.blomst.rotation.x, -0.12 * u.gangV - 0.28 * u.lopV + 0.25 * klem - 0.15 * svev + Math.sin(t * 1.1) * 0.03, 5, dt);
  u.hode.rotation.z = mot(u.hode.rotation.z, fartV > 0.1 ? 0 : Math.sin(t * 0.9) * 0.05, 4, dt);
  u.blunk -= dt; const lukk = u.blunk < 0.12; u.oyne.scale.y = lukk ? 0.12 : 1; if (u.blunk < 0) u.blunk = rr(2, 5);
  if (kattBobleTid > 0) { kattBobleTid -= dt; katt.getWorldPosition(tmp); tmp.y += 2.3; tmp.project(camera); kattBoble.style.transform = `translate3d(${Math.round(Math.min(innerWidth - 118, Math.max(118, (tmp.x + 1) / 2 * innerWidth)))}px, ${Math.round((1 - tmp.y) / 2 * innerHeight)}px, 0) translate(-50%, -100%)`; /* holdes inne på skjermen. 0.9.7: transform i stedet for left/top, så nettleseren slipper ny layout hver frame */ if (kattBobleTid <= 0 || !katt.visible || (katt.parent && !katt.parent.visible)) { kattBoble.style.display = 'none'; kattBobleTid = 0; } }
}

const KUNDE_STOPP = -10.4, KUNDE_Z = VEI_Z - 0.9, BILFARGER = [0xf4b6d2, 0xa8dcc6, 0xf5c3a4, 0xbcd6f5]; let bilFarge = 0;
const kunde = {fase: 'borte', t: 6, onske: null, bil: null, lakk: null, ute: 0};
// 0.9.6 (Even 11.11): vi skal se at det er Blomsterkatten. Når bilen har stoppet, hopper hun ut og står ved siden av bilen, så kjolen og hjertene synes.
/* 0.9.7 (Ivar 12.11: «det hakker når hun går ut av bilen»): hun gjør nå ett ordentlig hopp ut og inn, med kattens egen hoppanimasjon
   (sats, svev, landing). Størrelsen er den samme i bilen og ute, og snakkebobla kommer først når hun har landet. */
const KATT_SETE = [-0.2, 0.92, 0], KATT_UTE = [-0.1, 0, -1.65], KATT_SKALA = 0.78;
const KATT_GATE = new THREE.Vector3(KUNDE_STOPP + KATT_UTE[0], 0, KUNDE_Z + KATT_UTE[2]);   /* der hun står når hun kommer gående: samme sted som ved bilen */
function kattPlass(dt) { const maal = kunde.fase === 'venter' || kunde.fase === 'takk' ? 1 : 0;
  if (kunde.mal !== maal) { kunde.mal = maal; kunde.anim = 0; katt.userData.hopp = KATT_HOPP; katt.userData.stille = true; }
  kunde.anim = Math.min(1, kunde.anim + dt / KATT_HOPP);
  const a = Math.min(1, Math.max(0, (kunde.anim - 0.18) / 0.64)), q0 = a * a * (3 - 2 * a), q = maal ? q0 : 1 - q0, l = i => KATT_SETE[i] + (KATT_UTE[i] - KATT_SETE[i]) * q;
  katt.position.x = l(0); katt.position.z = l(2); katt.userData.bilY = l(1) + Math.sin(a * Math.PI) * 0.25; kunde.ute = q; }
function lagKundebil() {
  const g = new THREE.Group(), lakk = std({color: SRGB(0xf4b6d2), roughness: 0.45}), lys = fm(0xfff6e3, 0.6), mork = fm(0x3a3a40, 0.7);
  mesh(avrundetBoks(3.0, 0.62, 1.5, 0.28, 4), lakk, 0, 0.72, 0, g);                               // karosseri
  mesh(avrundetBoks(1.0, 0.3, 1.3, 0.14, 3), lakk, 1.0, 1.08, 0, g);                               // panser
  mesh(avrundetBoks(0.7, 0.34, 1.3, 0.14, 3), lakk, -1.15, 1.1, 0, g);                             // bagasjelokk
  const rute = mesh(new THREE.BoxGeometry(0.06, 0.5, 1.2), fm(0xcfeaf5, 0.2), 0.52, 1.3, 0, g); rute.rotation.z = -0.3;
  const pute = fm(0xfff1d6, 0.75);   /* 0.15.3 (Even 15.11: «det brune midt i bilen»): et lyst sete med ryggstø i stedet for den brune plata */
  mesh(avrundetBoks(1.0, 0.16, 1.15, 0.07, 2), pute, -0.2, 1.06, 0, g);                            // sete
  mesh(avrundetBoks(0.16, 0.55, 1.15, 0.07, 2), pute, -0.78, 1.34, 0, g);                          // ryggstø
  const hjul = [[1.0, 0.78], [1.0, -0.78], [-1.0, 0.78], [-1.0, -0.78]].map(([x, z]) => { const w = new THREE.Group(); w.position.set(x, 0.36, z); g.add(w); const h = mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 14), mork, 0, 0, 0, w); h.rotation.x = Math.PI / 2; const n = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.28, 10), lys, 0, 0, 0, w); n.rotation.x = Math.PI / 2; return w; });   /* 0.15.4: hjulene er egne grupper, så de kan rulle */
  g.userData.hjul = hjul;
  [0.45, -0.45].forEach(z => mesh(new THREE.SphereGeometry(0.12, 8, 6), fm(0xfff2a8, 0.3), 1.5, 0.82, z, g));
  /* 0.15.3 (Even 15.11: «bilen til Blomst burde se mer ut som en blomst»): en stor blomst bak setet, blomsterhjul, blader langs sidene og små blomster på panseret */
  const kronb = fm(0xff7eb6, 0.5), midt = fm(0xffd23f, 0.45), blad = fm(0x6cc04a, 0.6), kule = new THREE.SphereGeometry(1, 10, 8);
  const blomst = (x, y, z, r, n, parent, rx, rz) => { const b = new THREE.Group(); b.position.set(x, y, z); b.rotation.set(rx || 0, 0, rz || 0); parent.add(b);
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, p = mesh(kule, kronb, Math.cos(a) * r * 0.62, 0, Math.sin(a) * r * 0.62, b); p.scale.set(r * 0.5, r * 0.12, r * 0.28); p.rotation.y = -a; }
    const m = mesh(kule, midt, 0, r * 0.06, 0, b); m.scale.set(r * 0.32, r * 0.16, r * 0.32); return b; };
  mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.9, 6), blad, -1.25, 1.65, 0, g);                       // stilk
  [[0.25, 1], [-0.25, -1]].forEach(([z, sd]) => { const l = mesh(kule, blad, -1.25, 1.55, z, g); l.scale.set(0.12, 0.08, 0.28); l.rotation.x = sd * 0.5; });
  blomst(-1.25, 2.12, 0, 0.85, 7, g, 0.45, -0.25);                                                         // den store blomsten, vendt litt fremover
  [0.32, -0.32].forEach(z => blomst(1.05, 1.24, z, 0.32, 5, g));                                       // små blomster på panseret
  hjul.forEach(w => blomst(0, 0, Math.sign(w.position.z) * 0.14, 0.42, 6, w, Math.sign(w.position.z) * Math.PI / 2, 0));   // blomsterhjul, ruller med hjulet
  [0.77, -0.77].forEach(z => [-0.6, 0.4].forEach(x => { const l = mesh(kule, blad, x, 0.78, z, g); l.scale.set(0.42, 0.14, 0.05); l.rotation.z = x < 0 ? 0.25 : -0.25; }));   // blader langs sidene
  const treff = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.2, 2.0), new THREE.MeshBasicMaterial({visible: false})); treff.position.y = 1.6; g.add(treff); treff.userData.eier = g; klikkbar(treff);
  g.userData.katt = true; g.visible = false; scene.add(g); kunde.lakk = lakk; return g;
}
function kundeStart() {
  kunde.nr = (kunde.nr || 0) + 1; kunde.gaaende = kunde.nr % 3 === 0 && !matchMedia('(prefers-reduced-motion: reduce)').matches;   /* 0.9.7 (Ivar 12.11): hver tredje gang kommer hun gående */
  if (kunde.gaaende) { if (!kunde.bil) kunde.bil = lagKundebil(); if (!katt) lagKatt(); kunde.onske = L.nyKunde(s); if (!kunde.onske) { kunde.t = 20; kunde.gaaende = false; return; }
    kunde.bil.visible = false; scene.add(katt); katt.scale.setScalar(KATT_SKALA); katt.position.set(-27, 0, KUNDE_Z); katt.rotation.y = Math.PI / 2; katt.visible = true;
    Object.assign(katt.userData, {iBil: false, tilst: 'gaar', vei: [new THREE.Vector3(-13.0, 0, KUNDE_Z), KATT_GATE.clone()], etter: 'kunde',   /* Even 15.11: hun går på veien og inn gjennom åpningen, ikke gjennom gjerdet */ lop: false, hopp: 0, stille: false}); kunde.fase = 'inn'; kunde.t = 0; kunde.sagt = false; kunde.anim = 1; return; }
  if (katt && katt.parent !== kunde.bil && kunde.bil) { kunde.bil.add(katt); katt.visible = true; Object.assign(katt.userData, {iBil: true, bilY: KATT_SETE[1], tilst: 'ibil'}); }   /* tilbake i bilen etter en gåtur */
  if (!kunde.bil) { kunde.bil = lagKundebil(); lagKatt(); scene.remove(katt); kunde.bil.add(katt); katt.position.set(KATT_SETE[0], 0, 0); katt.scale.setScalar(KATT_SKALA); katt.visible = true; Object.assign(katt.userData, {iBil: true, bilY: KATT_SETE[1], tilst: 'ibil'}); }
  kunde.onske = L.nyKunde(s); if (!kunde.onske) { kunde.t = 20; return; }
  bilFarge = (bilFarge + 1) % BILFARGER.length; kunde.lakk.color.copy(SRGB(BILFARGER[bilFarge]));   /* Blomsterkatten er alltid lilla, som på Evens tegning. Bilen skifter farge */
  const redusert = matchMedia('(prefers-reduced-motion: reduce)').matches;
  kunde.bil.position.set(redusert ? KUNDE_STOPP : -34, 0, KUNDE_Z); kunde.bil.visible = true; katt.rotation.y = Math.PI / 2; kunde.fase = redusert ? 'venter' : 'inn'; kunde.t = 0; kunde.ute = 0; kunde.mal = redusert ? 1 : 0; kunde.anim = 1; kunde.sagt = false;
}
/* 0.14.1 (Even 15.11): katten heter Blomst */
function kundeSi(ekstra) { const o = kunde.onske; kattBoble.innerHTML = ekstra || `<b>Blomst:</b> ${o.antall} ${ikon(o.vare)} ${navn(o.vare).toLowerCase()}, takk!<small>Trykk for å selge · ${o.mynter} 🪙</small>`; kattBoble.style.display = 'block'; kattBobleTid = 999; }
function kundeTrykk() {
  if (kunde.fase !== 'venter' || !kunde.sagt) return;
  const r = L.selgTilKunde(s, kunde.onske), u = katt.userData;
  if (!r.ok) { u.hopp = KATT_HOPP; u.stille = false; kundeSi(`Du mangler ${r.mangler} ${navn(kunde.onske.vare).toLowerCase()}. Jeg venter litt! 💜`); setTimeout(() => { if (kunde.fase === 'venter') kundeSi(); }, 2600); return; }
  u.hopp = KATT_HOPP; u.stille = false; visHjerte(katt.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 2.2, 0)));
  kundeSi(`Takk! 💜 +${r.mynter} 🪙`); flyt('+' + r.mynter + ' 🪙', katt.getWorldPosition(new THREE.Vector3()).setY(2.6)); kunde.fase = 'takk'; kunde.t = 0; gi(null); const m = ting.get('marked'); if (m) robotJobb(m);
}
$('kattBoble').addEventListener('click', kundeTrykk);
$('kattBoble').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); kundeTrykk(); } });
function kundeGaaende(dt, t) { const u = katt.userData;
  if (kunde.fase === 'inn') { if (u.tilst === 'staar') { kunde.fase = 'venter'; kunde.t = 0; leverGaver('Blomst'); } }
  else if (kunde.fase === 'venter') { if (!kunde.sagt) { kunde.sagt = true; kundeSi(); } kunde.t += dt; katt.rotation.y = snuMot(katt.rotation.y, Math.PI / 4, dt * 3); if (D.kunder.venter && kunde.t > D.kunder.venter) { kundeSi('Kanskje neste gang! 👋'); kunde.fase = 'takk'; kunde.t = 0; }   /* 0.34.0: venter er 0, så hun blir til hun har fått varen */ }
  else if (kunde.fase === 'takk') { kunde.t += dt; if (kunde.t > 1.8) { kunde.fase = 'hjem'; kattBobleTid = 0.01; Object.assign(u, {tilst: 'gaar', vei: [new THREE.Vector3(-12.5, 0, KUNDE_Z), new THREE.Vector3(-27, 0, KUNDE_Z)], etter: 'kundeUt'}); } }
  else if (kunde.fase === 'hjem') { if (u.tilst === 'staar') { kunde.fase = 'borte'; kunde.gaaende = false; kunde.t = D.kunder.pause[0] + Math.random() * (D.kunder.pause[1] - D.kunder.pause[0]); } }
  oppdaterKatt(dt, t);
}
/* 0.34.0 Naboer (Even 19.11). Bleep er tvillingen til roboten vår, i lys gul. Han kommer gående inn fra veien, ber om én, to eller tre ting,
   og blir stående til han har fått dem. Han og Blomst kommer aldri samtidig. Traktor og varebil, og de fire andre naboene, kommer senere */
const nabo = {fase: 'borte', t: null, g: null, mixer: null, klipp: {}, aktiv: null, onske: null, vei: [], laster: false, hvem: 'bleep', mat: []};
const naboBoble = document.getElementById('naboBoble'), NABO_STAA = new THREE.Vector3(KUNDE_STOPP + 3.2, 0, KUNDE_Z - 0.7);   /* i veikanten ved gårdsbua, et stykke fra der Blomst pleier å stå */
function naboSpill(navn) { const k = nabo.klipp[navn] || nabo.klipp.Idle; if (!k || !nabo.mixer) return; const a = nabo.mixer.clipAction(k); if (nabo.aktiv === a) return; a.reset().fadeIn(0.2).play(); if (nabo.aktiv) nabo.aktiv.fadeOut(0.2); nabo.aktiv = a; }
function naboLast() { if (nabo.laster || nabo.g) return; nabo.laster = true;
  new THREE.GLTFLoader().load(ROBOT_URL, gl => { const g = gl.scene, b0 = new THREE.Box3().setFromObject(g); g.scale.setScalar(1.9 / (b0.max.y - b0.min.y));
    g.traverse(o => { if (!o.isMesh) return; o.castShadow = true; o.material = o.material.clone(); if (o.material.name === 'Main') nabo.mat.push(o.material); });   /* bare hovedfargen byttes, og den settes for hvert besøk i naboStart. Grått, svart og øyne er som hos roboten vår */
    const treff = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 2.4, 10), new THREE.MeshBasicMaterial({visible: false})); treff.position.y = 1.2 / g.scale.y; treff.scale.setScalar(1 / g.scale.y); g.add(treff); treff.userData.eier = g; klikkbar(treff);
    g.visible = false; scene.add(g); nabo.g = g; nabo.mixer = new THREE.AnimationMixer(g); gl.animations.forEach(a => { nabo.klipp[a.name] = a; }); nabo.laster = false; }, undefined, () => { nabo.laster = false; nabo.t = 120; }); }
function naboTekst() { const o = nabo.onske, N = D.naboer.liste[o.hvem], ting = o.liste.map(l => `${l.antall} ${ikon(l.vare)} ${navn(l.vare).toLowerCase()}`);
  return `<b>${N.navn}:</b> ${ting.length > 1 ? ting.slice(0, -1).join(', ') + ' og ' + ting[ting.length - 1] : ting[0]}, takk!<small>Trykk for å selge · ${o.mynter} 🪙</small>`; }
function naboSi(html) { naboBoble.innerHTML = html || naboTekst(); naboBoble.style.display = 'block'; }
function naboStart() { if (!nabo.g) { naboLast(); nabo.t = 3; return; } nabo.hvem = L.nesteNabo(s); nabo.onske = L.nyNabo(s, nabo.hvem); if (!nabo.onske) { nabo.t = 30; return; }
  const farge = SRGB(D.naboer.liste[nabo.hvem].farge).multiplyScalar(0.72); nabo.mat.forEach(m => m.color.copy(farge));   /* 0.35.0: samme robot, ny farge for hver nabo. Dempes fordi robotens materialer lyses opp av scenelyset */
  const g = nabo.g; g.position.set(-27, hoyde(-27, KUNDE_Z), KUNDE_Z); g.rotation.y = Math.PI / 2; g.visible = true;
  nabo.vei = [new THREE.Vector3(-13.0, 0, KUNDE_Z), NABO_STAA.clone()]; nabo.fase = 'inn'; nabo.t = 0; naboSpill('Walking');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { g.position.set(NABO_STAA.x, hoyde(NABO_STAA.x, NABO_STAA.z), NABO_STAA.z); nabo.vei = []; } }
function naboGaa(dt) { const g = nabo.g, m = nabo.vei[0]; if (!m) return true; const dx = m.x - g.position.x, dz = m.z - g.position.z, d = Math.hypot(dx, dz), steg = 2.6 * dt;
  if (d <= steg) { g.position.x = m.x; g.position.z = m.z; nabo.vei.shift(); } else { g.position.x += dx / d * steg; g.position.z += dz / d * steg; g.rotation.y = snuMot(g.rotation.y, Math.atan2(dx, dz), dt * 8); }
  g.position.y = hoyde(g.position.x, g.position.z); return !nabo.vei.length; }
function naboTrykk() { if (nabo.fase !== 'venter') return; const N = D.naboer.liste[nabo.onske.hvem], r = L.selgTilNabo(s, nabo.onske);
  if (!r.ok) { if (r.grunn !== 'mangler') return; naboSpill('No'); const ml = r.mangler.map(m => m.antall + ' ' + navn(m.vare).toLowerCase()); naboSi(`Du mangler ${ml.length > 1 ? ml.slice(0, -1).join(', ') + ' og ' + ml[ml.length - 1] : ml[0]}. Jeg venter! ${N.hjerte}`); setTimeout(() => { if (nabo.fase === 'venter') { naboSi(); naboSpill('Idle'); } }, 2800); return; }
  const pos = nabo.g.position.clone().setY(nabo.g.position.y + 2.6); visHjerte(pos); flyt('+' + r.mynter + ' 🪙', pos); naboSi(`Takk, nabo! ${N.hjerte} +${r.mynter} 🪙`); naboSpill('ThumbsUp'); nabo.fase = 'takk'; nabo.t = 0; gi(null); const m = ting.get('marked'); if (m) robotJobb(m); }
naboBoble.addEventListener('click', naboTrykk);
naboBoble.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); naboTrykk(); } });
function oppdaterNabo(dt, t) {
  if (!startet) return;
  if (nabo.fase === 'borte') { if (s.nivaa < D.naboer.nivaa || s.oppl.steg < OPPL.length) return;
    if (nabo.t === null) { nabo.t = (D.naboer.pause[0] + Math.random() * (D.naboer.pause[1] - D.naboer.pause[0])) * (ADMIN ? 0.15 : 1); naboLast(); }
    nabo.t -= dt; if (nabo.t <= 0 && kunde.fase === 'borte' && bilKo.fase === 0) naboStart(); return; }
  const g = nabo.g; nabo.mixer.update(dt);
  if (nabo.fase === 'inn') { if (naboGaa(dt)) { nabo.fase = 'venter'; naboSpill('Wave'); naboSi(); setTimeout(() => { if (nabo.fase === 'venter') naboSpill('Idle'); }, 1800); } }
  else if (nabo.fase === 'venter') { g.rotation.y = snuMot(g.rotation.y, Math.PI / 4, dt * 3); }
  else if (nabo.fase === 'takk') { nabo.t += dt; if (nabo.t > 2.0) { nabo.fase = 'hjem'; naboBoble.style.display = 'none'; nabo.vei = [new THREE.Vector3(-13.0, 0, KUNDE_Z), new THREE.Vector3(-27, 0, KUNDE_Z)]; naboSpill('Walking'); if (matchMedia('(prefers-reduced-motion: reduce)').matches) nabo.vei = []; } }
  else if (nabo.fase === 'hjem') { if (naboGaa(dt)) { g.visible = false; nabo.fase = 'borte'; nabo.t = null; } }
  if (naboBoble.style.display === 'block') { tmp.copy(g.position); tmp.y += 2.5; tmp.project(camera); naboBoble.style.transform = `translate3d(${Math.round(Math.min(innerWidth - 118, Math.max(118, (tmp.x + 1) / 2 * innerWidth)))}px, ${Math.round((1 - tmp.y) / 2 * innerHeight)}px, 0) translate(-50%, -100%)`; }
}
function oppdaterKunde(dt, t) {
  if (!startet) return;
  if (kunde.fase === 'borte') { if (s.oppl.steg < 3 && s.nivaa < 2) return;   /* ikke midt i den første opplæringen */ kunde.t -= dt; if (kunde.t <= 0 && bilKo.fase === 0 && nabo.fase === 'borte') kundeStart(); return; }   /* 0.34.0: én gjest om gangen */
  if (kunde.gaaende) { kundeGaaende(dt, t); return; }
  const b = kunde.bil;
  if (b && b.userData.hjul) { const dx = b.position.x - (b.userData.sx === undefined ? b.position.x : b.userData.sx); b.userData.sx = b.position.x; if (Math.abs(dx) < 5) b.userData.hjul.forEach(w => { w.rotation.z -= dx / 0.36; }); }   /* Even 15.11: hjulene til Blomst ruller */
  if (kunde.fase === 'inn') { const igjen = KUNDE_STOPP - b.position.x; b.position.x += Math.max(1.2, Math.min(7, igjen * 1.2)) * dt; if (b.position.x >= KUNDE_STOPP) { b.position.x = KUNDE_STOPP; kunde.fase = 'venter'; kunde.t = 0; leverGaver('Blomst'); } }
  else if (kunde.fase === 'venter') { if (!kunde.sagt && kunde.anim >= 1) { kunde.sagt = true; kundeSi(); } kunde.t += dt; katt.rotation.y = snuMot(katt.rotation.y, Math.PI / 4, dt * 3); if (D.kunder.venter && kunde.t > D.kunder.venter) { kundeSi('Kanskje neste gang! 👋'); kunde.fase = 'takk'; kunde.t = 0; }   /* 0.34.0: venter er 0, så hun blir til hun har fått varen */ }
  else if (kunde.fase === 'takk') { kunde.t += dt; if (kunde.t > 1.8) { kunde.fase = 'hjem'; kunde.t = 0; } }
  else if (kunde.fase === 'hjem') { kunde.t += dt; if (kunde.mal === 0 && kunde.anim >= 1) { kunde.fase = 'ut'; kattBobleTid = 0.01; if (matchMedia('(prefers-reduced-motion: reduce)').matches) b.position.x = 99; } }
  else if (kunde.fase === 'ut') { katt.rotation.y = snuMot(katt.rotation.y, Math.PI / 2, dt * 4); const borte = b.position.x - KUNDE_STOPP; b.position.x += Math.max(1.2, Math.min(8, 1.2 + borte * 1.2)) * dt; if (b.position.x > 34) { b.visible = false; kattBoble.style.display = 'none'; kunde.fase = 'borte'; kunde.t = D.kunder.pause[0] + Math.random() * (D.kunder.pause[1] - D.kunder.pause[0]); } }
  b.position.y = hoyde(b.position.x, KUNDE_Z);
  kattPlass(dt); oppdaterKatt(dt, t);
}

/* ======================= Ting på gården ======================= */
// Alt spilleren kan trykke på. Åkre, forkvern, bakeri og silo kan flyttes. Låven, hønsehuset, beitet og markedsbua står fast i denne versjonen.
const ting = new Map();
const FOT = {blabaerbusk: [2.2, 2.2], julekalender: [2.4, 1.4], gavepapirmaskin: [2.6, 2.4], gavemaskin: [2.8, 2.6], juletre: [2.6, 2.6], festbord: [2.8, 2.2], forkvern: [3.0, 2.8], bakeri: [3.8, 3.4], meieri: [3.6, 3.4], fjos: [8.2, 11.4], sukkerverk: [3.6, 3.4], popkorn: [3.0, 2.8], kjokken: [4.0, 3.8], grisebinge: [6.2, 7.4], sauefjos: [6.2, 7.4], geitefjos: [6.2, 7.4], epletre: [2.6, 2.6], bikube: [2.2, 2.2], paibakeri: [3.8, 3.4], vevstol: [3.6, 3.4], hundehus: [2.4, 2.4], silo: [3.0, 3.0], tavle: [2.2, 1.0], oppd: [2.2, 1.0], varebil: [2.2, 5.4]};
const STANDARD = {
  akre: [[1.5, 1.55], [4.95, 1.55], [8.4, 1.55], [1.5, 5.0], [4.95, 5.0], [8.4, 5.0], [1.5, 8.45], [4.95, 8.45], [8.4, 8.45], [11.85, 1.55], [11.85, 5.0], [11.85, 8.45], [15.6, 1.55], [15.6, 5.0], [15.6, 8.45]],   /* 0.22.0: åker 13–15 (nivå 13) står på Enga. Er den ikke kjøpt, finner spillet nærmeste ledige plass */
  blabaerbusk: [12.2, 12.6],   /* 0.41.0: ved epletreet og bikuben */
  gavepapirmaskin: [-6.6, 8.4], gavemaskin: [-9.8, 8.4], juletre: [-1.2, 1.4], julekalender: [-10.0, 5.0],   /* 0.37.0 Vinter i Elvedal: maskinene ved porten, treet midt på tunet */
  festbord: [-2.2, 8.2], forkvern: [0.7, -5.4], bakeri: [-11.5, 2.5], meieri: [16.4, 7.6], fjos: [17.8, -4.5], sukkerverk: [15.6, 3.6], popkorn: [19.8, 3.4], kjokken: [20.0, 7.7], grisebinge: [-20.0, -6.0], paibakeri: [-10.5, 18.6], sauefjos: [3.5, 19.2], geitefjos: [-6.5, 24.5], epletre: [9.5, 9.5], bikube: [12.2, 9.5], vevstol: [-10.5, 26.0], hundehus: [-2.6, -2.4],   /* 0.23.0: de nye byggene foreslås på Jordet. Er det ikke kjøpt, finner spillet nærmeste ledige plass */ silo: [-0.4, -10.0], tavle: [-2.3, 4.6], oppd: [2.6, 4.6]   /* 0.9.7 (Ivar 12.11): siloen helt inntil låven, lenger bak */
};
const JORD = [-13.7, 13.5, 15.4, 22.6], JORD_X1_OST = 23.5, JORD_Z1_BAK = 29.6; const frukt = () => !!(s.omrader && s.omrader.frukthagen); const jordX1 = () => s.omrader && s.omrader.ostjordet ? JORD_X1_OST : JORD[1], jordZ1 = () => s.omrader && s.omrader.bakjordet ? JORD_Z1_BAK : JORD[3];   /* 0.22.0: Bakjordet gjør Jordet dypere. Sammen med Østjordet blir det en L */   /* 0.20.0: Østjordet gjør Jordet bredere mot øst */   /* 0.17.0: der ting kan stå på Jordet: x0, x1, z0, z1 */
const GARD = {x0: -15.55, x1: 13.6, z0: -11.55, z1: 10.2}, GARD_X1 = 13.6, GARD_X1_ENGA = 22.0, GARD_X0 = -15.55, GARD_X0_SKOG = -24.0, SKOG_Z1 = -1.0;   /* 0.13.0: Skogkanten gjør gården bredere mot vest bak låven (bare der z < -1, så Rebus' lysning er fri) */   /* 0.9.8: gården blir bredere når Enga er kjøpt */
let hinder = [];   // faste hindringer: [x0, x1, z0, z1]
function finnHinder() {
  hinder = [];
  const b = new THREE.Box3();
  scene.children.forEach(o => { if (!['laave', 'dyr', 'markedsbod'].includes(o.userData.kat) || o.userData.art2 || o.isInstancedMesh || o.isSprite) return;
    b.setFromObject(o); if (b.isEmpty() || b.max.x - b.min.x > 20) return; const benk = b.min.x < -9.6 && b.max.x > -9.6 && b.min.z < -0.55 && b.max.z > -0.55;   /* roboten setter seg på benken */
    hinder.push(benk ? [b.min.x, b.max.x, b.min.z, b.max.z, 'vei'] : [b.min.x, b.max.x, b.min.z, b.max.z]); });
  // gårdsveien, benken og småting fra testscenen
  hinder.push([-6.95, -4.05, -1.5, 12, 'vei'], [-10.75, -8.45, -1.0, 0.3, 'vei'], [-11.4, -10.7, -0.85, -0.15], [-2.0, -0.6, -3.9, -2.5], [-2.7, -2.1, -2.3, -1.6], [-9.9, -8.9, 6.4, 7.4], [-9.3, -8.1, 8.4, 9.4], [-13.0, -8.0, 8.7, 10.2]);
}
function fotRekt(t, x, z, r) { const [w, d] = t.fot; const [a, b] = (r || 0) % 2 ? [d, w] : [w, d]; return [x - a / 2, x + a / 2, z - b / 2, z + b / 2]; }
const overlapp = (p, q) => p[0] < q[1] - 0.02 && p[1] > q[0] + 0.02 && p[2] < q[3] - 0.02 && p[3] > q[2] + 0.02;
function erLedig(t, x, z, r) {
  const p = fotRekt(t, x, z, r);
  const paJordet = s.omrader && s.omrader.jordet && p[0] >= JORD[0] && p[2] >= JORD[2] && ((p[1] <= jordX1() && p[3] <= JORD[3]) || (p[1] <= JORD[1] && p[3] <= jordZ1()) || (frukt() && p[1] <= JORD_X1_OST && p[3] <= JORD_Z1_BAK));   /* 0.42.0: med Frukthagen er hele firkanten din. 0.17.0: Jordet over veien er en egen del av gården */
  if (!paJordet && (p[0] < GARD.x0 || p[1] > GARD.x1 || p[2] < GARD.z0 || p[3] > GARD.z1)) return false;
  if (!paJordet && p[0] < GARD_X0 && p[3] > SKOG_Z1) return false;   /* Skogkanten-delen går bare bak låven */
  if (hinder.some(h => overlapp(p, h))) return false;
  for (const [id, u] of ting) if (u !== t && u.fot && u.plassert && overlapp(p, fotRekt(u, u.x, u.z, u.r))) return false;
  return true;
}
function finnLedigPlass(t, nx, nz) {
  if (erLedig(t, nx, nz, t.r)) return [nx, nz];
  let best = null, bd = 1e9;
  const zMaks = s.omrader && s.omrader.jordet ? jordZ1() : GARD.z1;
  const xMaks = s.omrader && s.omrader.jordet ? Math.max(GARD.x1, jordX1()) : GARD.x1;
  for (let x = GARD.x0; x <= xMaks; x += 0.25) for (let z = GARD.z0; z <= zMaks; z += 0.25) { const d = (x - nx) ** 2 + (z - nz) ** 2; if (d < bd && erLedig(t, x, z, t.r)) { bd = d; best = [x, z]; } }
  return best;
}
function plasser(t, x, z, r) { t.x = x; t.z = z; t.r = r || 0; t.plassert = true; t.gruppe.position.set(x, 0, z); t.gruppe.rotation.y = t.r * Math.PI / 2; t.gruppe.updateMatrixWorld(true); }
// Leser plasseringen fra lagringen. Har en ting ingen plass ennå (ny åker, nytt bygg), får den standardplassen eller nærmeste ledige plass.
function plasserAlt() {
  synkArr();
  const enga = !!(s.omrader && s.omrader.enga), skog = !!(s.omrader && s.omrader.skogkanten); GARD.x1 = enga ? GARD_X1_ENGA : GARD_X1; GARD.x0 = skog ? GARD_X0_SKOG : GARD_X0;
  if (window.mbEnga) window.mbEnga(enga); if (window.mbSkog) window.mbSkog(skog); if (window.mbJorde) window.mbJorde(s.omrader && s.omrader.jordet, s.omrader && s.omrader.ostjordet, s.omrader && s.omrader.bakjordet, frukt()); if (window.mbElv) window.mbElv(s.omrader && s.omrader.elvebredden); synkBrygge(); synkHoner(); synkHund();
  s.akre.forEach((f, i) => {
    let t = ting.get(f.id); if (!t) { t = lagAkerGruppe(f); ting.set(f.id, t); }
    if (f.x === null) { const [sx, sz] = STANDARD.akre[i] || [0, 0]; const p = finnLedigPlass(t, sx, sz) || [sx, sz]; f.x = p[0]; f.z = p[1]; }
    plasser(t, f.x, f.z, 0);
  });
  const GML = {forkvern: [1.0, -9.7], bakeri: [0.7, -5.4]};   /* bygg som står på gammel standardplass (0.8.0–0.8.6), får ny */
  const stdV = s.plasser.std ? s.plasser.std.x : 0;   /* hvilken standardplassering lagringen har sett (engangsflagg, QA 10.11) */
  for (const b in GML) { const sb = s.bygg[b]; if (stdV < 3 && sb && sb.x === GML[b][0] && sb.z === GML[b][1] && !ting.has(b)) { sb.x = null; sb.z = null; } }
  /* 0.15.8 (QA 15.11): siloen plasseres før byggene, så en ny byggeplass ikke havner oppå den */
  let si = ting.get('silo'); if (!si) { const g = lagSilo(); scene.add(g); eierAv(g); klikkbar(g); si = {type: 'silo', id: 'silo', gruppe: g, fot: FOT.silo, hoyde: 6.6}; si.ikon = lagIkon(si.hoyde); g.add(si.ikon); ting.set('silo', si); }
  if (stdV < 3 && s.plasser.silo && ((s.plasser.silo.x === 11.95 && s.plasser.silo.z === -2.4) || (s.plasser.silo.x === -13.6 && s.plasser.silo.z === -1.75) || (s.plasser.silo.x === 1 && s.plasser.silo.z === -9.7))) delete s.plasser.silo;
  if (stdV < 4 && s.plasser.silo && s.plasser.silo.x === 1 && s.plasser.silo.z === -8.4) delete s.plasser.silo;   /* 0.9.7: standardplassen fra 0.8.10 flyttes inntil låven. En silo spilleren har flyttet selv, står der den står */   /* gamle standardplasser flyttes til ny */
  if (stdV < 5 && s.plasser.tavle && Math.abs(s.plasser.tavle.x + 2.4) < 0.3 && Math.abs(s.plasser.tavle.z - 8.6) < 0.3) delete s.plasser.tavle;   /* 0.15.3 (Even 15.11): tavla på standardplassen ved porten flyttes nærmere åkrene. En tavle spilleren har flyttet selv, blir stående */
  const ps = s.plasser.silo || (() => { const p = finnLedigPlass(si, ...STANDARD.silo) || STANDARD.silo; return (s.plasser.silo = {x: p[0], z: p[1], r: 0}); })();
  plasser(si, ps.x, ps.z, ps.r);
  for (const b in s.bygg) { const sb = s.bygg[b]; if (sb && !sb.eid && sb.x !== null && FOT[b] && overlapp(fotRekt({fot: FOT[b]}, sb.x, sb.z, sb.r), fotRekt(si, si.x, si.z, si.r))) { sb.x = null; sb.z = null; if (ting.has(b)) { const t = ting.get(b); t.plassert = false; } } }   /* 0.15.11 (QA 15.11): en byggeplass som står oppå siloen, får ny plass */
  for (const b of [...I_SPILLET.bygg.filter(x => !D.bygg[x].arr), ...I_SPILLET.bygg.filter(x => D.bygg[x].arr)]) { const sb = s.bygg[b]; if (!sb) continue; let t = ting.get(b);   /* 0.39.4 (QA 22.11): festbyggene plasseres sist, så en ny plass ikke havner oppå et vanlig bygg som ikke er plassert ennå */
    if (D.bygg[b].arr && !treSynlig(b)) { if (t) { t.gruppe.visible = false; t.plassert = false; } continue; }   /* 0.39.2 (QA 21.11): festens bygg står bare i festmåneden */
    if (D.bygg[b].arr && (!t || !t.plassert) && sb.x !== null && festPlassOpptatt(b, sb)) { sb.x = null; sb.z = null; if (t) t.plassert = false; }   /* 0.39.3 (QA 21.11): står noe der nå, også etter omlasting, får bygget ny plass */   /* 0.37.0: juletreet står i desember, og hele året når det er ditt */
    if (!t && sb.x === null && !finnLedigPlass({fot: FOT[b], r: 0}, ...STANDARD[b])) continue;   /* 0.9.8: ingen ledig plass ennå. Byggemenyen foreslår å kjøpe Enga */
    const modell = sb.eid ? 'bygd' + (D.bygg[b].tre ? treTrinn() + (treStjerne() ? '*' : '') : '') + (D.bygg[b].kal ? s.kal.apnet.length + '-' + kalKlare().length : '') : 'plass';
    if (t && t.modell !== modell) { scene.remove(t.gruppe); t.gruppe.traverse(o => { if (o.geometry) o.geometry.dispose(); });   /* 0.45.2 (QA 2.12): frigjør geometrien når modellen lages på nytt */ const i = klikkbare.indexOf(t.gruppe); if (i >= 0) klikkbare.splice(i, 1); ting.delete(b); t = null; }
    if (!t) { const g = sb.eid ? MODELL[b]() : lagByggeplass(D.bygg[b].navn.replace(/ og beite$/, '').replace(/et$|en$|a$/, '')); scene.add(g); eierAv(g); klikkbar(g);
      t = {type: 'bygg', id: b, gruppe: g, fot: FOT[b], hoyde: sb.eid ? HOYDE[b] : 3.0, modell}; t.ikon = lagIkon(t.hoyde); g.add(t.ikon); ting.set(b, t); }
    if (sb.x === null) { const [sx, sz] = STANDARD[b]; const p = finnLedigPlass(t, sx, sz) || [sx, sz]; sb.x = p[0]; sb.z = p[1]; }
    plasser(t, sb.x, sb.z, sb.r); t.gruppe.visible = true;
  }
  synkVinterManed(); if (typeof POST_PLASS !== 'undefined') synkPost();
  // Bestillingstavla kommer på nivå 4, ved gårdsveien. Den får nærmeste ledige plass hvis noe står der.
  if (s.nivaa >= D.bestillinger.nivaa) { let tv = ting.get('tavle');
    if (!tv) { const g = lagTavle(); scene.add(g); eierAv(g); klikkbar(g); tv = {type: 'tavle', id: 'tavle', gruppe: g, fot: FOT.tavle, hoyde: 3.1}; tv.ikon = lagIkon(tv.hoyde); g.add(tv.ikon); ting.set('tavle', tv); }
    if (s.plasser.tavle && !ting.get('tavle').plassert && !erLedig(tv, s.plasser.tavle.x, s.plasser.tavle.z, 0)) delete s.plasser.tavle;   /* en lagret plass utenfor gården eller oppå noe brukes ikke (QA 10.11) */
    const pt = s.plasser.tavle || (() => { const p = finnLedigPlass(tv, ...STANDARD.tavle) || STANDARD.tavle; return (s.plasser.tavle = {x: p[0], z: p[1], r: 0}); })();
    plasser(tv, pt.x, pt.z, 0); }
  // 0.44.0 Oppdragstavla kommer på nivå 3. Den kan flyttes, og plassen lagres i s.plasser.oppd
  if (s.nivaa >= D.oppdrag.nivaa) { let ot = ting.get('oppd');
    if (!ot) { const g = lagOppdTavle(); scene.add(g); eierAv(g); klikkbar(g); ot = {type: 'oppd', id: 'oppd', gruppe: g, fot: FOT.oppd, hoyde: 3.4}; ot.ikon = lagIkon(ot.hoyde); g.add(ot.ikon); ting.set('oppd', ot); }
    if (s.plasser.oppd && !ot.plassert && !erLedig(ot, s.plasser.oppd.x, s.plasser.oppd.z, s.plasser.oppd.r || 0)) delete s.plasser.oppd;
    const po = s.plasser.oppd || (() => { const p = finnLedigPlass(ot, ...STANDARD.oppd) || STANDARD.oppd; return (s.plasser.oppd = {x: p[0], z: p[1], r: 0}); })();
    plasser(ot, po.x, po.z, po.r || 0); }
  if (window.tivoliPlasser) tivoliPlasser();   /* 0.45.0 Gaming-bilen (tivoli.js) */
  synkVarebil();
  { const h = ting.get('honsehus'), ph = s.plasser.honsehus; if (h && ph && (ph.x !== h.x || ph.z !== h.z)) { plasser(h, ph.x, ph.z, 0); flyttHoner(h); } }
  s.plasser.std = {x: 5, z: 0, r: 0};
  synkKyr(); synkPynt(); synkKjopPynt(); settGullgard(s.gaver.gullgard && s.gaver.gullPaa);
}
const MODELL = {blabaerbusk: lagBlabaerbusk, gavepapirmaskin: lagGavepapirmaskin, gavemaskin: lagGavemaskin, juletre: () => lagJuletre(treTrinn(), treStjerne()), julekalender: lagJulekalender, festbord: lagFestbord, forkvern: lagForkvern, bakeri: lagBakeri, meieri: lagMeieri, fjos: lagFjos, sukkerverk: lagSukkerverk, popkorn: lagPopkorn, kjokken: lagKjokken, grisebinge: () => lagGrisebinge(false), geitefjos: () => lagGrisebinge('geit'), epletre: lagEpletre, bikube: lagBikube, sauefjos: () => lagGrisebinge(true), paibakeri: lagPaibakeri, vevstol: lagVevstol}, HOYDE = {blabaerbusk: 2.4, julekalender: 4.3, gavepapirmaskin: 3.4, gavemaskin: 3.6, juletre: 5.2, vevstol: 3.9, festbord: 2.9, grisebinge: 3.2, geitefjos: 3.2, epletre: 4.4, bikube: 2.9, sauefjos: 3.2, paibakeri: 4.2, forkvern: 3.6, bakeri: 4.2, meieri: 4.2, fjos: 4.6, sukkerverk: 4.8, popkorn: 4.0, kjokken: 4.4};
// Kyrne på beitet ved fjøset (0.9.8). Beitet følger fjøset når det flyttes eller snus.
// 0.13.0: kyr og griser bruker samme kode. Beitet/bingen følger bygget når det flyttes eller snus
const DYRHUS = {
  fjos: {art: 'ku', beite: FJOS_BEITE, krybbe: [-1.05, 1.05, -2.8, -2.2], st: [0, -1.35], steder: [], start: i => [i % 2 ? 1.8 : -1.8, 1.2 + i * 1.3]},
  grisebinge: {art: 'gris', beite: GRIS_BINGE, krybbe: [-0.9, 0.9, -1.35, -0.85], st: [0, -0.2], steder: [[1.0, 1.7, 'gjorme']], start: i => [i % 2 ? 1.3 : -1.3, 1.0 + i * 0.7]},
  sauefjos: {art: 'sau', beite: GRIS_BINGE, krybbe: [-0.9, 0.9, -1.35, -0.85], st: [0, -0.2], steder: [], start: i => [i % 2 ? 1.3 : -1.3, 1.0 + i * 0.7]},
  geitefjos: {art: 'geit', beite: GRIS_BINGE, krybbe: [-0.9, 0.9, -1.35, -0.85], st: [0, -0.2], steder: [], start: i => [i % 2 ? 1.3 : -1.3, 1.0 + i * 0.7]}
};
const dyrIHus = {fjos: [], grisebinge: [], sauefjos: [], geitefjos: []}, husBinge = {};
const kyr = dyrIHus.fjos;
/* 0.22.0: flere høner enn de tre fra start (en til på nivå 11). De nye står ved siden av de andre i hønsegården */
function synkHoner() { const n = Math.min(8, (s.dyr.hone || []).length); if (typeof hoener === 'undefined' || hoener.length < 3) return;
  while (hoener.length < n) { const a = hoener[0].position, c = hoener[2].position, i = hoener.length; hoener.push(lagHone((a.x + c.x) / 2 + (i - 3) * 0.7, Math.min(a.z, c.z) - 0.2 + (i % 2) * 0.5, 1)); } }
function synkDyrehus(hus) {
  const H = DYRHUS[hus], u = ting.get(hus), liste = s.dyr[H.art] || []; if (!u || !s.bygg[hus] || !s.bygg[hus].eid || !window.__dyr) return;
  const a = (u.r || 0) * Math.PI / 2, c = Math.cos(a), sn = Math.sin(a), V = (x, z) => [u.x + x * c + z * sn, u.z - x * sn + z * c];
  const rekt = pts => { const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]); return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]; };
  const [b0, b1, b2, b3] = H.beite, [k0, k1, k2, k3] = H.krybbe, ytre = rekt([V(b0, b2), V(b1, b2), V(b0, b3), V(b1, b3)]), krybbe = rekt([V(k0, k2), V(k1, k2), V(k0, k3), V(k1, k3)]), st = V(...H.st);
  const ny = {navn: hus, x0: ytre[0], x1: ytre[1], z0: ytre[2], z1: ytre[3], hinder: [krybbe], steder: [{x: st[0], z: st[1], se: Math.PI / 2 + a, akt: 'krybbe'}, ...H.steder.map(([x, z, akt]) => { const q = V(x, z); return {x: q[0], z: q[1], akt}; })]};
  if (!husBinge[hus]) husBinge[hus] = Object.assign(ny, {dyr: []}); else Object.assign(husBinge[hus], ny);
  const mesh2 = dyrIHus[hus];
  liste.forEach((d, i) => { const p = V(...H.start(i));
    if (!mesh2[i]) { const g = window.__dyr.lag(H.art, p[0], p[1], husBinge[hus]); eierAv(g); klikkbar(g); mesh2[i] = g; }
    else { mesh2[i].position.set(p[0], mesh2[i].position.y, p[1]); mesh2[i].userData.mal.set(p[0], 0, p[1]); } });
}
function synkKyr() { synkDyrehus('fjos'); synkDyrehus('grisebinge'); synkDyrehus('sauefjos'); synkDyrehus('geitefjos'); }
// Faste ting fra testscenen
const HUS0 = [6.5, -5.0];   /* hønsehusets midtpunkt i testscenen */
const husRobotRekt = () => [BINGER.hone.x0, BINGER.hone.x1, BINGER.hone.z0, BINGER.hone.z1];   /* roboten stiller seg ved løpegården */
function flyttHoner(t) {   /* løpegården, hønene og kyllingene følger hønsehuset */
  const dx = t.x - t.ax, dz = t.z - t.az; if (!dx && !dz) return; t.ax = t.x; t.az = t.z; const b = BINGER.hone;
  b.x0 += dx; b.x1 += dx; b.z0 += dz; b.z1 += dz; b.hinder.forEach(h => { h[0] += dx; h[1] += dx; h[2] += dz; h[3] += dz; }); b.steder.forEach(st => { st.x += dx; st.z += dz; });
  [...hoener, ...(window.__kyllinger || [])].forEach(h => { h.position.x += dx; h.position.z += dz; if (h.userData.mal) { h.userData.mal.x += dx; h.userData.mal.z += dz; } });
  t.robotRekt = husRobotRekt(); if (window.mbFlyttBlob) window.mbFlyttBlob(6.5, -8, t.x - HUS0[0] + 6.5, t.z - HUS0[1] - 8); boksCache.delete(t);
}
let hus = null, lave = null, bod = null;
function finnFasteTing() {
  for (const o of klikkbare) { const k = o.userData.kat; if (k === 'honsehus' && o.isGroup && !o.userData.art && !hus) hus = o; if (k === 'laave' && o.isGroup && !lave) lave = o; if (k === 'markedsbod' && !bod) bod = o; }
  if (hus) { /* 0.9.9 (Ivar 12.11): hønsehuset kan flyttes. Huset, løpegården og småtingene samles i én gruppe med sentrum midt i, og hønene følger med */
    const rot = new THREE.Group(); rot.position.set(HUS0[0], 0, HUS0[1]); rot.userData.kat = 'honsehus'; scene.add(rot);
    scene.children.filter(o => o !== rot && o.userData.kat === 'honsehus' && !o.isInstancedMesh && !o.userData.art && !o.userData.art2 && !o.isSprite).forEach(o => rot.attach(o));
    { const b = new THREE.Box3(), med = []; scene.traverse(o => { if (!o.isMesh || o.isInstancedMesh || !o.parent || o.parent.userData.kat !== 'detaljer') return; b.setFromObject(o); if (b.min.x > 2.9 && b.max.x < 3.9 && b.min.z > -6.9 && b.max.z < -5.9) med.push(o); }); med.forEach(o => rot.attach(o)); }   /* forsekken ved hønsehuset følger med */
    const t = {type: 'honsehus', id: 'honsehus', gruppe: rot, hus, fot: [7.8, 9.6], hoyde: 5.2, ax: HUS0[0], az: HUS0[1]}; t.robotRekt = husRobotRekt(); t.ikon = lagIkon(t.hoyde); hus.add(t.ikon); ting.set('honsehus', t); plasser(t, HUS0[0], HUS0[1], 0); }
  if (lave) ting.set('laave', {type: 'laave', id: 'laave', gruppe: lave, hoyde: 9});
  if (bod) { const t = {type: 'marked', id: 'marked', gruppe: bod, hoyde: 4.2}; t.ikon = lagIkon(t.hoyde); bod.add(t.ikon); ting.set('marked', t); }
}
// Egg ved hønsehuset: ett egg per høne som er ferdig
const eggMesh = [];
function lagEgg() { const g = new THREE.SphereGeometry(0.17, 12, 10); g.scale(1, 1.3, 1); const m = fm(0xfff1d6, 0.45);
  const h = ting.get('honsehus'), p = h ? h.gruppe : scene, ox = h ? HUS0[0] : 0, oz = h ? HUS0[1] : 0;   /* eggene ligger i hønsehusgruppa, så de følger med når den flyttes */
  [[4.6, -4.25], [5.5, -4.35], [6.4, -4.25], [7.3, -4.35], [8.2, -4.25], [4.2, -3.6], [9.6, -3.2], [3.4, -3.0], [3.4, -2.0]].forEach(([x, z]) => { const e = mesh(g, m, x - ox, 0.22, z - oz, p); e.visible = false; eggMesh.push(e); }); }

/* ======================= Synk: tilstand → verden ======================= */
/* ======================= Gaveesker (0.12.0, Even 14.11, godkjent av Ivar 14.11) ======================= */
// Én gratis eske hver dag (Blomsterkatten har den med) og én per nytt nivå. Den står ved låven til du åpner den. Sjansene står på kortet.
const GAVE_PLASS = [2.6, -5.8],   /* 0.29.1 (Even 18.11): ved siden av låven, mot siloen. Før: ved markedsbua */
   SJ = {vanlig: ['Vanlig', '#8c8c8c', '⚪'], uvanlig: ['Uvanlig', '#2e9e48', '🟢'], sjelden: ['Sjelden', '#2f6fd6', '🔵'], superrar: ['Superrar', '#d4a017', '🟡'], legendarisk: ['Legendarisk', '#b03fd1', '🌈']};
const PREMIENAVN = {mynter: 'mynter', xp: '75 XP', frovarer: 'frø eller varer', maskin: 'en maskin', superhost: 'superhøst', maned: 'gratis i 7 dager', pynt: 'gullpynt', gullgard: 'Gullgården'};
let gaveT = null, gaveVent = 0;
const iDag = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
function lagGaveeske() { const g = new THREE.Group(), rod = fm(0xe0473a, 0.6), gul = fm(0xffd23f, 0.5);
  mesh(avrundetBoks(0.9, 0.75, 0.9, 0.06, 2), rod, 0, 0.38, 0, g); mesh(avrundetBoks(1.0, 0.18, 1.0, 0.05, 2), rod, 0, 0.82, 0, g);
  mesh(new THREE.BoxGeometry(0.18, 0.95, 1.02), gul, 0, 0.47, 0, g); mesh(new THREE.BoxGeometry(1.02, 0.95, 0.18), gul, 0, 0.47, 0, g);
  [-1, 1].forEach(sd => { const l = mesh(new THREE.TorusGeometry(0.17, 0.06, 8, 16), gul, sd * 0.16, 1.02, 0, g); l.rotation.y = Math.PI / 2; l.rotation.x = sd * 0.5; });
  bake(g); return g; }
function synkGaver() {
  if (s.oppl.steg < OPPL.length) return;   /* ikke midt i opplæringen */
  if (L.giDagsgave(s, iDag())) lagre();
  if (s.gaver.uaapnet.some(g => !g.levert) && !(gaveVent > 0)) gaveVent = 60;
  const n = L.klareGaver(s);
  if (!gaveT && n) { const g = lagGaveeske(); scene.add(g); eierAv(g); klikkbar(g); gaveT = {type: 'gave', id: 'gave', gruppe: g, hoyde: 1.6}; gaveT.ikon = lagIkon(gaveT.hoyde); g.add(gaveT.ikon); ting.set('gave', gaveT); g.position.set(GAVE_PLASS[0], hoyde(...GAVE_PLASS), GAVE_PLASS[1]); g.rotation.y = 0.4; }
  if (gaveT) { gaveT.gruppe.visible = n > 0; settIkon(gaveT.ikon, n ? '🎁' : null); }
}
/* ---------- 0.38.0 Julekalenderen (Even 20.11). Innholdet er forslag ---------- */
const LUKE_IKON = {mynter: '🪙', gavepapir: '📜', julegave: '🎁', pepperkaker: '🍪', stjerne: '⭐'};
const lukeTexC = new Map();
function lukeTex(n, bg, fg, klar) {   /* 0.43.0: tall og gullkant på hver luke */
  const k = n + bg + fg + klar; if (lukeTexC.has(k)) return lukeTexC.get(k);
  const c = document.createElement('canvas'); c.width = 64; c.height = 80; const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, 64, 80); x.strokeStyle = '#ffc93c'; x.lineWidth = 4; x.strokeRect(5, 5, 54, 70);
  x.strokeStyle = 'rgba(0,0,0,0.18)'; x.lineWidth = 2; x.strokeRect(12, 12, 40, 56);
  if (klar) { x.fillStyle = 'rgba(255,230,120,0.55)'; x.beginPath(); x.arc(32, 40, 24, 0, 7); x.fill(); }
  x.fillStyle = fg; x.font = '700 34px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(n), 32, 42);
  x.fillStyle = '#ffc93c'; x.beginPath(); x.arc(52, 40, 3.2, 0, 7); x.fill();
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; lukeTexC.set(k, t); return t; }
function stjerneForm(r1, r2) { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? r2 : r1, a = Math.PI / 2 + i * Math.PI / 5; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return sh; }
function kalKlare() { const t = naa(), l = []; for (let d = 1; d <= 24; d++) if (L.kanAapneLuke(s, d, t) === null) l.push(d); return l; }
function lagJulekalender() {   /* 0.43.0 (Even 2.12: «en ordentlig en»): et lite julehus med snø på taket, gullstjerne og 24 luker med tall som åpner seg */
  const g = new THREE.Group(), rod = fm(0xb3161f, 0.45), mork = fm(0x6e0d12, 0.6), gull = fm(0xffc93c, 0.3), sno = fm(0xffffff, 0.9), tre = MAT.brunPlank;
  mesh(avrundetBoks(2.5, 0.22, 1.2, 0.08, 2), sno, 0, 0.11, 0, g);
  [-1.0, 1.0].forEach(x => { mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.9, 10), tre, x, 0.62, 0, g);
    const lykt = new THREE.Group(); lykt.position.set(x * 0.72, 0.4, 0.38); g.add(lykt);   /* små lykter på sidene */
    mesh(new THREE.BoxGeometry(0.2, 0.26, 0.2), std({color: SRGB(0xffe08a), emissive: SRGB(0xffb43c), emissiveIntensity: 0.9, roughness: 0.4}), 0, 0, 0, lykt);
    mesh(new THREE.BoxGeometry(0.26, 0.05, 0.26), mork, 0, 0.155, 0, lykt); mesh(new THREE.BoxGeometry(0.26, 0.05, 0.26), mork, 0, -0.155, 0, lykt); });
  mesh(avrundetBoks(2.3, 2.0, 0.42, 0.06, 2), rod, 0, 2.0, 0, g);
  mesh(new THREE.BoxGeometry(2.04, 1.68, 0.06), mork, 0, 2.0, 0.19, g);   /* mørk bakvegg bak lukene */
  [[0, 2.96, 2.34, 0.06], [0, 1.04, 2.34, 0.06]].forEach(([x, y, w, h]) => mesh(new THREE.BoxGeometry(w, h, 0.46), gull, x, y, 0, g));
  [-1.15, 1.15].forEach(x => mesh(new THREE.BoxGeometry(0.06, 1.98, 0.46), gull, x, 2.0, 0, g));
  const tak = new THREE.Shape(); tak.moveTo(-1.32, 0); tak.lineTo(1.32, 0); tak.lineTo(0, 0.62); tak.lineTo(-1.32, 0);
  const tg = new THREE.ExtrudeGeometry(tak, {depth: 0.56, bevelEnabled: false}); tg.translate(0, 0, -0.28); mesh(tg, rod, 0, 2.99, 0, g);
  const sg = new THREE.ExtrudeGeometry(tak, {depth: 0.62, bevelEnabled: false}); sg.translate(0, 0, -0.31); const sm = mesh(sg, sno, 0, 3.05, 0, g); sm.scale.set(1.02, 0.55, 1);   /* snø på taket */
  const st = new THREE.ExtrudeGeometry(stjerneForm(0.26, 0.11), {depth: 0.08, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1}); st.translate(0, 0, -0.04);
  mesh(st, std({color: SRGB(0xffd23f), emissive: SRGB(0xffa000), emissiveIntensity: 0.55, roughness: 0.3}), 0, 3.84, 0, g);
  const apnet = (s && s.kal && s.kal.apnet) || [], klare = s && s.kal ? kalKlare() : [];
  const FARGE = [['#c81f2a', '#fff6e3'], ['#2e7d32', '#fff6e3'], ['#fff6e3', '#b3161f']], inni = fm(0x2a1510, 0.9);
  const premieM = std({color: SRGB(0xffd23f), emissive: SRGB(0xffb000), emissiveIntensity: 0.6, roughness: 0.35});
  for (let i = 0; i < 24; i++) { const d = i + 1, kol = i % 6, rad = Math.floor(i / 6), x = -0.85 + kol * 0.34, y = 2.6 - rad * 0.4;
    const [bg, fg] = FARGE[(kol + rad) % 3], kl = klare.includes(d), sidem = fm(0x8a5a2b, 0.7);
    const front = std({map: lukeTex(d, bg, fg, kl), roughness: 0.55, emissive: kl ? SRGB(0xffc93c) : SRGB(0x000000), emissiveIntensity: kl ? 0.25 : 0});
    const hengsel = new THREE.Group(); hengsel.position.set(x - 0.14, y, 0.235); g.add(hengsel);
    const dor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.035), [sidem, sidem, sidem, sidem, front, sidem]); dor.position.x = 0.14; hengsel.add(dor);
    if (apnet.includes(d)) { hengsel.rotation.y = -1.75; mesh(new THREE.BoxGeometry(0.24, 0.3, 0.02), inni, x, y, 0.215, g);
      mesh(d === 24 ? new THREE.ExtrudeGeometry(stjerneForm(0.1, 0.045), {depth: 0.03, bevelEnabled: false}) : new THREE.SphereGeometry(0.06, 10, 8), premieM, x, y - (d === 24 ? 0 : 0.03), 0.24, g); } }
  const treff = new THREE.Mesh(new THREE.BoxGeometry(2.6, 4.0, 1.2), new THREE.MeshBasicMaterial({visible: false})); treff.position.y = 2.0; g.add(treff);
  return g; }
function visKalender(u) {   /* 0.43.0: kalenderen ser ut som julehuset, og luka svinger opp når du åpner den */
  aapneHandling(u, '📅 Julekalenderen', () => { const t = naa(), apnet = s.kal.apnet.length;
    let p = `<p>Én luke hver dag fram til julaften. Har du gått glipp av en dag, kan du åpne den senere. I luke 24 ligger det noe ekstra fint. ⭐</p><div class="kalTavle"><div class="kalTopp">⭐ ${apnet} av 24 åpnet</div><div class="kal">`;
    for (let d = 1; d <= 24; d++) { const g = L.kanAapneLuke(s, d, t), L2 = D.kal.luker[d - 1], f = 'f' + ((d - 1) % 6 + Math.floor((d - 1) / 6)) % 3;
      p += g === 'apnet' ? `<button class="luke apnet" type="button" disabled aria-label="Luke ${d} er åpnet"><b>${d}</b><small>${LUKE_IKON[L2[0]] || ikon(L2[0])}</small></button>`
        : g ? `<button class="luke ${f}" type="button" disabled aria-label="Luke ${d} kan åpnes ${d}. desember"><b>${d}</b></button>`
        : `<button class="luke ${f} klar" type="button" data-g="luke" data-v="${d}" aria-label="Åpne luke ${d}"><b>${d}</b><i aria-hidden="true">✨</i></button>`; }
    return p + '</div></div><div class="knapper"><button class="knapp lys" data-g="flytt">✋ Flytt</button></div>'; });
}
function lukeTekst(r) { return r.type === 'stjerne' ? `⭐ Gullstjernen til toppen av juletreet, og ${r.mynter} 🪙!` : r.type === 'mynter' ? `${r.mynter} 🪙` : r.type === 'pepperkaker' ? `${r.antall} 🍪 pepperkaker` : `${r.antall} ${ikon(r.vare)} ${(D.varer[r.vare].flertall || navn(r.vare).toLowerCase())}`; }

/* ---------- 0.38.0 Snømannen (Even 20.11) ----------
   Den siste uka i november bygger Rebus en snømann ved huset sitt, litt hver dag. Trykker du på den, ser du hvor lenge det er til Vinter i Elvedal.
   I desember står snømannen med nisselue der Rebus pleier å vente, og gir vintergåtene. Rebus er tilbake når snøen er borte */
var snoG = null, snoNokkel = '';
const SNO_BYGG = [-15.6, 6.4], DAG_MS = 86400000;
const vinterSno = () => MANED() === 12 && s.oppl.steg >= OPPL.length && s.nivaa >= D.rebus.nivaa;
function julStart() { const n = new Date(naa()); return new Date(n.getMonth() === 11 ? n.getFullYear() + 1 : n.getFullYear(), 11, 1).getTime(); }   /* 1. desember kl. 00 */
function snoTrinn() {
  if (vinterSno()) return 6; if (MANED() === 12) return -1; if (ADMIN && admLager().ned) return 4;   /* admin kan se nedtellingen før den siste uka */
  if (MANED() !== 11 || s.nivaa < D.arr.jul.nivaa) return -1;
  const d = Math.ceil((julStart() - naa()) / DAG_MS); return d <= 10 ? Math.min(5, Math.floor((10 - d) * 5 / 9)) : -1; }   /* 0.39.1 (Even og Ivar 21.11): Rebus begynner 21. november, ti dager før */   /* admin kan se nedtellingen før den siste uka */
function lagSnomann(n) {
  const g = new THREE.Group(), sno = fm(0xffffff, 0.95), kull = fm(0x222226, 0.8), rod = fm(0xd8262f, 0.5);
  const ball = (r, y) => mesh(new THREE.SphereGeometry(r, 18, 14), sno, 0, y, 0, g);
  if (n === 0) ball(0.35, 0.3);
  else { ball(0.62, 0.55); if (n >= 2) ball(0.45, 1.45); if (n >= 3) ball(0.33, 2.1); }
  if (n >= 4) { [-0.11, 0.11].forEach(x => mesh(new THREE.SphereGeometry(0.045, 8, 6), kull, x, 2.18, 0.29, g)); mesh(new THREE.ConeGeometry(0.06, 0.32, 10), fm(0xf08a24, 0.6), 0, 2.1, 0.45, g).rotation.x = Math.PI / 2;
    [1.6, 1.4, 1.2].forEach(y => mesh(new THREE.SphereGeometry(0.05, 8, 6), kull, 0, y, 0.44, g)); }
  if (n >= 5) { [-1, 1].forEach(sd => { const a = mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.9, 6), MAT.brunPlank, sd * 0.72, 1.65, 0, g); a.rotation.z = sd * -1.0; });
    mesh(new THREE.TorusGeometry(0.33, 0.07, 8, 18), fm(0x3d8bd9, 0.7), 0, 1.82, 0, g).rotation.x = Math.PI / 2; mesh(new THREE.BoxGeometry(0.14, 0.42, 0.06), fm(0x3d8bd9, 0.7), 0.18, 1.6, 0.3, g); }
  if (n >= 6) { const lue = new THREE.Group(); lue.position.set(0, 2.32, 0); lue.rotation.z = 0.25; g.add(lue);
    mesh(new THREE.ConeGeometry(0.3, 0.6, 16), rod, 0, 0.3, 0, lue); mesh(new THREE.CylinderGeometry(0.33, 0.34, 0.1, 16), sno, 0, 0.02, 0, lue); mesh(new THREE.SphereGeometry(0.09, 8, 6), sno, 0, 0.62, 0, lue); }
  const treff = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 2.8, 8), new THREE.MeshBasicMaterial({visible: false})); treff.position.y = 1.3; g.add(treff);
  return g; }
function synkSnomann() {
  if (typeof hoyde !== 'function' || !s) return;
  const n = snoTrinn(), plass = n === 6 ? REV_GARD : SNO_BYGG, k = n + '|' + plass;
  if (k === snoNokkel) return; snoNokkel = k;
  if (snoG) { scene.remove(snoG); const i = klikkbare.indexOf(snoG); if (i >= 0) klikkbare.splice(i, 1); snoG = null; }
  if (n < 0) return;
  snoG = lagSnomann(n); snoG.position.set(plass[0], hoyde(plass[0], plass[1]), plass[1]); snoG.rotation.y = n === 6 ? Math.PI / 4 : Math.PI / 2; scene.add(snoG); eierAv(snoG); klikkbar(snoG); }
function fmtNed(ms) { if (ms <= 0) return 'nå!'; const sek = Math.floor(ms / 1000), d = Math.floor(sek / 86400), ti = Math.floor(sek % 86400 / 3600), mi = Math.floor(sek % 3600 / 60), se = sek % 60;
  const del = [d ? d + (d === 1 ? ' dag' : ' dager') : '', ti ? ti + (ti === 1 ? ' time' : ' timer') : '', mi ? mi + (mi === 1 ? ' minutt' : ' minutter') : '', se + (se === 1 ? ' sekund' : ' sekunder')].filter(x => x);
  return del.length > 1 ? del.slice(0, -1).join(', ') + ' og ' + del[del.length - 1] : del[0]; }
function visNedtelling() {
  aapneHandling(null, '⛄ Snømannen', () => `<p>Rebus bygger en snømann! Han blir ferdig til Vinter i Elvedal. ❄️</p><p style="font-size:19px;line-height:1.35">Vinter i Elvedal starter om<br><b data-ned="${julStart()}">${fmtNed(julStart() - naa())}</b></p>`);
}
function snoTrykk() { if (snoTrinn() === 6) visGate(); else visNedtelling(); }

/* ---------- 0.38.0 Julenissen og reinsdyret (Even 20.11) ----------
   I desember går de langs veien foran gården og vinker. Trykker du på dem, sier nissen «God jul!» og reinsdyret hopper.
   Har du julesleden, trekker reinsdyret den. Bare til pynt. Gaven fra nissen hver dag venter på en voksen */
/* 0.40.0 (Even 21.11: «julenissen og Rudolf er stygg», valgte å lage begge på nytt): rundere og søtere, i samme stil som roboten og Rebus.
   Store øyne med glans, myke former, tydelige farger. Reinsdyret har stort gevir, lys mule, rød nese, hvit bringe og seletøy med bjelle */
function oyePar(g, x, y, z, r, avst, rot = 0) {   /* store blanke øyne som hos Rebus */
  const hvit = fm(0xffffff, 0.35), sort = fm(0x1d1a22, 0.25), glans = new THREE.MeshBasicMaterial({color: 0xffffff});
  [-1, 1].forEach(sd => { const o = new THREE.Group(); o.position.set(x + sd * avst, y, z); o.rotation.y = rot; g.add(o);
    mesh(new THREE.SphereGeometry(r, 16, 12), hvit, 0, 0, 0, o).scale.set(1, 1.15, 0.6);
    mesh(new THREE.SphereGeometry(r * 0.62, 14, 10), sort, 0, -r * 0.08, r * 0.3, o).scale.set(1, 1.15, 0.6);
    mesh(new THREE.SphereGeometry(r * 0.2, 8, 6), glans, r * 0.18, r * 0.22, r * 0.55, o, false); });
}
function lagRein(g, x = 0, y = 0, z = 0) {
  const r = new THREE.Group(); r.position.set(x, y, z); g.add(r);
  const brun = fm(0x9a6236, 0.8), lys = fm(0xf1e3cc, 0.8), mork = fm(0x4a2c1a, 0.85), gevir = fm(0xe9d2a6, 0.7), rod = fm(0xd8262f, 0.45), gull = fm(0xffc93c, 0.3);
  const kropp = mesh(new THREE.SphereGeometry(0.55, 20, 16), brun, 0, 0.92, -0.05, r); kropp.scale.set(0.8, 0.74, 1.18);
  mesh(new THREE.SphereGeometry(0.42, 16, 12), lys, 0, 0.86, 0.34, r).scale.set(0.68, 0.72, 0.72);   /* lys bringe */
  const ben = [[0.22, 0.38], [-0.22, 0.38], [0.22, -0.48], [-0.22, -0.48]].map(([bx, bz]) => { const b = new THREE.Group(); b.position.set(bx, 0.68, bz); r.add(b);
    mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.56, 10), brun, 0, -0.28, 0, b); mesh(new THREE.SphereGeometry(0.12, 10, 8), mork, 0, -0.6, 0.02, b).scale.set(1, 0.7, 1.2); return b; });
  mesh(new THREE.SphereGeometry(0.12, 10, 8), lys, 0, 1.12, -0.72, r);   /* hale */
  const hode = new THREE.Group(); hode.position.set(0, 1.5, 0.62); r.add(hode);
  mesh(new THREE.CylinderGeometry(0.17, 0.24, 0.5, 12), brun, 0, -0.25, -0.12, hode).rotation.x = 0.35;   /* hals */
  mesh(new THREE.SphereGeometry(0.36, 18, 14), brun, 0, 0.05, 0, hode).scale.set(1, 0.95, 1);
  mesh(new THREE.SphereGeometry(0.22, 14, 10), lys, 0, -0.06, 0.28, hode).scale.set(1.05, 0.85, 0.9);   /* mule */
  mesh(new THREE.SphereGeometry(0.07, 12, 10), rod, 0, -0.01, 0.5, hode);   /* rød nese */
  oyePar(hode, 0, 0.12, 0.27, 0.085, 0.14);
  [-1, 1].forEach(sd => { const o = mesh(new THREE.SphereGeometry(0.12, 10, 8), brun, sd * 0.33, 0.14, -0.05, hode); o.scale.set(0.5, 0.35, 1); o.rotation.z = sd * 0.6;   /* ører */
    const gv = new THREE.Group(); gv.position.set(sd * 0.16, 0.32, -0.05); gv.rotation.z = sd * -0.35; hode.add(gv);   /* gevir */
    mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.55, 8), gevir, 0, 0.27, 0, gv);
    [[0.25, 0.14, 0.9], [0.42, 0.12, 0.5], [0.52, 0.1, -0.2]].forEach(([gy, gl, a]) => { const t = mesh(new THREE.CylinderGeometry(0.03, 0.035, gl * 2, 8), gevir, sd * gl * Math.sin(a) * 0.9, gy, gl * Math.cos(a) * 0.5, gv); t.rotation.z = sd * -a; t.rotation.x = 0.3; });
    mesh(new THREE.SphereGeometry(0.045, 8, 6), gevir, 0, 0.55, 0, gv); });
  /* seletøy: rød krage med gullbjelle */
  mesh(new THREE.TorusGeometry(0.22, 0.05, 8, 18), rod, 0, 1.3, 0.5, r).rotation.x = Math.PI / 2 - 0.4;
  mesh(new THREE.SphereGeometry(0.08, 12, 10), gull, 0, 1.18, 0.68, r);
  const sal = mesh(new THREE.SphereGeometry(0.47, 18, 10, 0, Math.PI * 2, 0, 0.9), rod, 0, 0.9, -0.12, r); sal.scale.set(0.84, 0.78, 0.8);   /* sal-teppe */
  r.userData.ben = ben; return r;
}
function lagNisse(g, x = 0, y = 0, z = 0) {
  const n = new THREE.Group(); n.position.set(x, y, z); g.add(n);
  const rod = fm(0xd8262f, 0.5), hvit = fm(0xffffff, 0.9), hud = fm(0xf5c9a4, 0.7), sort = fm(0x222226, 0.5), gull = fm(0xffc93c, 0.3);
  mesh(new THREE.SphereGeometry(0.34, 18, 14), rod, 0, 0.3, 0, n).scale.set(1, 0.95, 0.9);   /* rund kropp */
  mesh(new THREE.TorusGeometry(0.31, 0.06, 8, 20), sort, 0, 0.28, 0, n).rotation.x = Math.PI / 2;   /* belte */
  mesh(avrundetBoks(0.13, 0.11, 0.05, 0.02, 1), gull, 0, 0.28, 0.31, n);
  mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.4, 8), hvit, 0, 0.42, 0.29, n).rotation.x = 0.1;   /* pelskant foran */
  /* hode */
  mesh(new THREE.SphereGeometry(0.26, 18, 14), hud, 0, 0.82, 0, n);
  oyePar(n, 0, 0.88, 0.21, 0.065, 0.09);
  mesh(new THREE.SphereGeometry(0.06, 10, 8), fm(0xf2a08a, 0.6), 0, 0.8, 0.26, n);   /* nese */
  [-1, 1].forEach(sd => mesh(new THREE.SphereGeometry(0.05, 8, 6), fm(0xf7a6a6, 0.8), sd * 0.15, 0.78, 0.2, n));   /* røde kinn */
  /* skjegg av hvite kuler */
  [[0, 0.66, 0.18, 0.17], [-0.13, 0.7, 0.15, 0.12], [0.13, 0.7, 0.15, 0.12], [0, 0.55, 0.2, 0.13], [-0.09, 0.59, 0.19, 0.1], [0.09, 0.59, 0.19, 0.1]].forEach(([bx, by, bz, br]) => mesh(new THREE.SphereGeometry(br, 12, 10), hvit, bx, by, bz, n));
  mesh(new THREE.TorusGeometry(0.06, 0.025, 6, 12, Math.PI), hvit, 0, 0.74, 0.24, n).rotation.z = Math.PI;   /* bart */
  /* lue med hvit kant og dusk som henger */
  mesh(new THREE.TorusGeometry(0.25, 0.07, 10, 22), hvit, 0, 0.98, 0, n).rotation.x = Math.PI / 2;
  const lue = new THREE.Group(); lue.position.set(0, 1.0, 0); lue.rotation.x = -0.35; n.add(lue);
  mesh(new THREE.ConeGeometry(0.25, 0.5, 18), rod, 0, 0.25, -0.02, lue); mesh(new THREE.SphereGeometry(0.08, 10, 8), hvit, 0, 0.5, -0.02, lue);
  /* armer med votter */
  const arm = new THREE.Group(); arm.position.set(0.3, 0.45, 0); n.add(arm);
  mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.34, 10), rod, 0, 0.17, 0, arm); mesh(new THREE.SphereGeometry(0.09, 10, 8), sort, 0, 0.38, 0, arm);
  const arm2 = new THREE.Group(); arm2.position.set(-0.3, 0.45, 0); arm2.rotation.z = 0.5; n.add(arm2);
  mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.34, 10), rod, 0, -0.17, 0, arm2); mesh(new THREE.SphereGeometry(0.09, 10, 8), sort, 0, -0.36, 0, arm2);
  [-1, 1].forEach(sd => mesh(avrundetBoks(0.14, 0.12, 0.22, 0.05, 2), sort, sd * 0.16, 0.02, 0.06, n));   /* støvler */
  n.userData.arm = arm; return n;
}
var nisseG = null, nisseX = -12, nisseRetn = 1, nisseHopp = 0, nisseRein = null, nisseFigur = null;
const NISSE_X = [-13, 12];
function oppdaterNisse(dt, t) {
  const paa = MANED() === 12 && s.nivaa >= D.arr.jul.nivaa && !(s.skinn && s.skinn.valgt === 'jul' && bilKo.fase !== 0);   /* mens sleden er ute, er det de som trekker den */
  if (!paa) { if (nisseG) nisseG.visible = false; return; }
  if (!nisseG) { nisseG = new THREE.Group(); nisseRein = lagRein(nisseG); nisseFigur = lagNisse(nisseG, 0, 1.3, -0.25); scene.add(nisseG); eierAv(nisseG); klikkbar(nisseG); }
  nisseG.visible = true; const redusert = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!redusert) { nisseX += nisseRetn * dt * 0.9; if (nisseX > NISSE_X[1]) nisseRetn = -1; if (nisseX < NISSE_X[0]) nisseRetn = 1; }
  nisseHopp = Math.max(0, nisseHopp - dt * 1.6);
  const z = VEI_Z + 2.9; nisseG.position.set(nisseX, hoyde(nisseX, z) + Math.sin(nisseHopp * Math.PI) * 0.9, z); nisseG.rotation.y = snuMot(nisseG.rotation.y, nisseRetn > 0 ? Math.PI / 2 : -Math.PI / 2, dt * 3);
  if (!redusert) nisseRein.userData.ben.forEach((b, i) => { b.rotation.x = Math.sin(t * 6 + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * 0.4; });
  nisseFigur.userData.arm.rotation.z = -0.6 - Math.max(0, Math.sin(t * 4)) * (nisseHopp > 0 ? 1.4 : 0.6);   /* vinker */
}
function nisseTrykk() { nisseHopp = 1; melding('🎅 Ho ho ho! God jul fra julenissen og reinsdyret! 🦌', 3200); }

/* 0.36.0 Julenissebrevet (Even 20.11): et brev fra julenissen som forteller om Vinter i Elvedal. Det dukker opp på skjermen første gang,
   og ligger etterpå i postkassa ved innkjørselen. Foreløpig bare i testversjonen, når admin har slått på vinteren. Eventet selv er ikke bygd.
   Teksten er godkjent av Even 20.11. Tallene og den daglige gaven er forslag til en voksen har godkjent dem */
var postT = null;
var POST_PLASS = [KUNDE_STOPP + 7.6, VEI_Z - 5.2];
const BREV = `<div class="brev"><p><b>Kjære bonde!</b></p>
  <p>I morgen kommer vinteren til Elvedal. Da blir gården din hvit av snø, og det blir is på elva. ❄️</p>
  <p>Jeg trenger hjelp til å lage julegaver. Slik gjør du det:</p>
  <ol><li>Lag <b>gavepapir</b> av hvete i gavepapirmaskinen.</li><li>Pakk inn en ting du har laget, i gavemaskinen.</li><li><b>Lever gaven.</b> Da får du en <b>pepperkake</b>.</li></ol>
  <p>Jo flere pepperkaker du får, jo finere blir juletreet. Du kan også få nisseluer til dyrene, oppskrift på pepperkakehus og julepynt til gården. Den som får 250 pepperkaker, får <b>julesleden</b>! 🛷</p>
  <p>Rebus har bygd en <b>snømann</b> til deg. Han har vintergåter. ⛄</p>
  <p>Husk <b>julekalenderen</b>. Det er én luke hver dag fram til julaften, og i luke 24 ligger det noe ekstra fint. ⭐</p>
  <p>Fra 1. til 24. desember får du en gave hver dag. Jeg og reinsdyret mitt kommer med den til gården. 🦌🎁</p>
  <p>God jul!<br><b>Hilsen julenissen 🎅</b></p></div>`;
function brevPaa() { return ADMIN && !!admLager().vinter; }
function lagPostkasse() { const g = new THREE.Group(), tre = fm(0x8a5a33, 0.9), rod = fm(0xd8372e, 0.55), gul = fm(0xffd23f, 0.5), hvit = fm(0xffffff, 0.9);
  mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.0, 8), tre, 0, 0.5, 0, g); mesh(avrundetBoks(0.5, 0.34, 0.72, 0.08, 2), rod, 0, 1.15, 0, g);
  mesh(new THREE.BoxGeometry(0.04, 0.3, 0.06), gul, 0.27, 1.3, 0.2, g); mesh(new THREE.BoxGeometry(0.04, 0.14, 0.2), gul, 0.27, 1.42, 0.13, g);   /* flagget er oppe: det er post */
  mesh(avrundetBoks(0.54, 0.09, 0.76, 0.04, 2), hvit, 0, 1.35, 0, g);   /* snø på lokket */
  bake(g); return g; }
function synkPost() {
  const paa = brevPaa();
  if (!postT && paa) { const g = lagPostkasse(); scene.add(g); eierAv(g); klikkbar(g); postT = {type: 'post', id: 'post', gruppe: g, hoyde: 1.9, fot: [1.0, 1.0]}; postT.ikon = lagIkon(postT.hoyde); g.add(postT.ikon); ting.set('post', postT); }
  if (postT && paa) { postT.plassert = false; const p = finnLedigPlass(postT, ...POST_PLASS) || POST_PLASS; plasser(postT, p[0], p[1], 0); }   /* 0.37.0: postkassa finner en ledig plass, så maskinene ikke står oppå den */
  if (postT) { postT.gruppe.visible = paa; if (!paa) postT.plassert = false; settIkon(postT.ikon, paa && !admLager().brevLest ? '💌' : null); }
}
function oppdTekst(o) { const T = D.oppdrag.typer[o.type], n = o.maal;
  if (o.type === 'lag') return `${ikon(o.vare)} Lag ${n} ${(n === 1 ? navn(o.vare) : (D.info(o.vare).flertall || navn(o.vare))).toLowerCase()}`;
  if (o.type === 'egg') return `${T.ikon} Samle ${n} egg`;
  return `${T.ikon} ${T.tekst} ${n} ${n === 1 ? 'gang' : 'ganger'}`; }
function visOppdrag() {   /* 0.44.0 Oppdragstavla (Even 7.12) */
  aapneHandling(ting.get('oppd'), '🎯 Oppdragstavla', () => { let p = '<p>Klar et oppdrag og hent premien. Det er ingen tidsfrist. Liker du ikke et oppdrag, kan du bytte det gratis.</p>';
    s.oppd.liste.forEach((o, i) => { const f = L.oppdFremdrift(s, i), klar = f >= o.maal, pst = Math.round(f / o.maal * 100);
      p += `<div class="oppd${klar ? ' klar' : ''}"><b>${oppdTekst(o)}</b><div class="oppdStolpe" role="progressbar" aria-valuemin="0" aria-valuemax="${o.maal}" aria-valuenow="${f}" aria-label="${f} av ${o.maal}"><i style="width:${pst}%"></i><span>${f} / ${o.maal}</span></div>
        <div class="oppdRad"><small>Premie: ${o.mynter} 🪙 og ${o.xp} XP</small>${klar ? `<button class="knapp gronn" data-g="oppdHent" data-v="${i}">🎁 Hent premien</button>` : `<button class="knapp lys" data-g="oppdBytt" data-v="${i}">🔄 Bytt</button>`}</div></div>`; });
    if (!s.oppd.liste.length) p += '<p>Ingen oppdrag akkurat nå.</p>';
    return p + `<p style="font-size:15px">🏅 Oppdrag du har klart: <b>${s.oppd.ferdig}</b></p><div class="knapper"><button class="knapp lys" data-g="flytt">✋ Flytt</button></div>`; });
}
function visBrev() { aapneHandling(postT, '💌 Brev fra julenissen', () => BREV); if (!admLager().brevLest) { admLagre(l => { l.brevLest = true; }); synkPost(); } }
function leverGaver(hvem) { const n = L.leverGaver(s); if (n) { melding(`🎁 ${hvem} har levert en gave! Den står ved låven.`, 3400); lagre(); synkGaver(); } }
function visGave(res) {
  aapneHandling(gaveT, '🎁 Gaveeske', () => { const n = L.klareGaver(s); let p = '';
    if (res) { const [nv, farge, ik] = SJ[res.sjeldenhet], ting2 = res.gullgard ? '✨ GULLGÅRDEN! ✨' : res.pynt ? `${D.gave.pyntNavn[res.pynt]} ✨ til gården` : res.bygg ? `${D.bygg[res.bygg].ikon} ${D.bygg[res.bygg].navn} gratis!` : res.bonus ? `🎁 Gratis i ${D.gave.bonusDager} dager!` : res.superhost ? `🌟 Superhøst! ${res.superhost} ${res.superhost === 1 ? 'åker er' : 'åkre er'} klare nå` : res.xp ? `⭐ ${res.xp} XP` : res.vare ? `${res.antall} ${ikon(res.vare)} ${navn(res.vare).toLowerCase()}` : `${res.mynter} 🪙`;
      if (res.gullgard) p += '<p style="font-size:15px;text-align:center">Alt det hvite på gården er gull! Du kan slå den av og på her.</p>';
      if (res.bonus) p += `<p style="font-size:15px;text-align:center">Gratis å plante og gratis forkvern i ${D.gave.bonusDager} dager.</p>`;
      if (res.bygg) p += `<p style="font-size:15px;text-align:center">${ting.get(res.bygg) ? 'Det står på gården nå.' : 'Det kommer når det blir ledig plass.'}</p>`;
      p += `<p style="text-align:center;font-size:15px;margin:0"><b style="color:${farge}">${ik} ${nv}</b></p><p style="text-align:center;font-size:24px;margin:6px 0 10px"><b>${ting2}</b></p>`; if (res.pynt) p += '<p style="font-size:15px;text-align:center">Gullpynten står på gården. Du kan flytte den.</p>'; }
    else p += `<p>${n === 1 ? 'Du har én gave.' : `Du har ${n} gaver.`} Trykk for å åpne!</p>`;
    if (n) p += `<div class="knapper"><button class="knapp gronn" data-g="aapneGave">🎁 ${res ? 'Åpne neste' : 'Åpne'}${n > 1 ? ` (${n})` : ''}</button></div>`;
    if (L.bonusAktiv(s, naa())) p += `<p style="font-size:15px">🎁 Gratis å plante og gratis forkvern i ${Math.ceil((s.gaver.bonus - naa()) / 86400000)} dager til.</p>`;
    if (s.gaver.gullgard) p += `<div class="knapper"><button class="knapp lys" data-g="gullgard">✨ Gullgården: ${s.gaver.gullPaa ? 'på' : 'av'}</button></div>`;
    p += `<p style="font-size:14px;opacity:.85">Sjanser: ${D.gave.premier.map(q => `${PREMIENAVN[q[0]]} ${String(q[1]).replace('.', ',')} %`).join(' · ')}. Gaven for nytt nivå gir aldri bare mynter.</p>`; return p; });
}
// Gullgården (legendarisk, Even 14.11): låve, bygg, tak og pynt får gullfarge. Kan slås av og på.
let gullOrig = null, gullNaa = false;
function settGullgard(paa) { paa = !!paa; gullHvitt(paa); if (paa === gullNaa) return; gullNaa = paa;
  const mats = [MAT.hvitTrim].filter(Boolean), gull = h => new THREE.Color(h).convertSRGBToLinear();   /* 0.24.2 (Even 17.11): bare det hvite blir gull. Vegger og tak beholder fargen sin */
  if (!gullOrig) gullOrig = mats.map(m => ({m, map: m.map, farge: m.color.clone(), met: m.metalness, ru: m.roughness}));
  gullOrig.forEach((o, i) => { const m = o.m; if (paa) { m.map = null; m.color.copy(gull(0xffcf33)); m.metalness = 0.7; m.roughness = 0.28; } else { m.map = o.map; m.color.copy(o.farge); m.metalness = o.met; m.roughness = o.ru; } m.needsUpdate = true; }); }
/* 0.24.2: det hvite på byggene er bakt inn som farge per hjørne, så det må farges om der. Originalfargene tas vare på og settes tilbake når gullet slås av */
function gullHvitt(paa) {
  const hvit = new THREE.Color(0xf3eee3).convertSRGBToLinear(), gull = new THREE.Color(0xffc21a).convertSRGBToLinear(), sett = new Set();
  for (const u of ting.values()) if (['bygg', 'laave', 'honsehus', 'silo', 'hundehus', 'marked', 'tavle'].includes(u.type)) [u.gruppe, u.hus].forEach(g => g && g.traverse(o => { if (o.isMesh && o.geometry && o.geometry.attributes.color) sett.add(o.geometry); }));
  sett.forEach(geo => { const c = geo.attributes.color, a = c.array, n = c.itemSize;
    if (paa && !geo.userData.gullOrig) { geo.userData.gullOrig = a.slice(); for (let i = 0; i < a.length; i += n) if (Math.abs(a[i] - hvit.r) < 0.035 && Math.abs(a[i + 1] - hvit.g) < 0.035 && Math.abs(a[i + 2] - hvit.b) < 0.035) { a[i] = gull.r; a[i + 1] = gull.g; a[i + 2] = gull.b; } c.needsUpdate = true; }
    else if (!paa && geo.userData.gullOrig) { a.set(geo.userData.gullOrig); delete geo.userData.gullOrig; c.needsUpdate = true; } });
}
// Gullpynt fra superrare gaver. Bare pynt, kan flyttes.
const PYNT_FOT = [1.4, 1.4];
function lagPynt(id) { const g = new THREE.Group(), gull = std({color: SRGB(0xf5c542), metalness: 0.75, roughness: 0.25}), stein = fm(0xb9b0a2, 0.9);
  mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.35, 16), stein, 0, 0.18, 0, g);
  if (id === 'gullhone') { mesh(new THREE.SphereGeometry(0.33, 16, 12), gull, 0, 0.68, 0, g).scale.set(1.1, 0.95, 0.9); mesh(new THREE.SphereGeometry(0.2, 14, 10), gull, 0.26, 1.02, 0, g); mesh(new THREE.ConeGeometry(0.07, 0.16, 8), gull, 0.47, 1.0, 0, g).rotation.z = -Math.PI / 2; mesh(new THREE.ConeGeometry(0.16, 0.32, 8), gull, -0.32, 0.86, 0, g).rotation.z = 0.9; [-0.06, 0.06].forEach(z => mesh(new THREE.SphereGeometry(0.06, 8, 6), gull, 0.26, 1.24, z, g)); }
  else if (id === 'gullegg') { mesh(new THREE.TorusGeometry(0.34, 0.1, 8, 20), fm(0xc9a35a, 1), 0, 0.42, 0, g).rotation.x = Math.PI / 2; mesh(new THREE.SphereGeometry(0.3, 18, 14), gull, 0, 0.75, 0, g).scale.set(1, 1.3, 1); }
  else if (id === 'gullgulrot') { const k = mesh(new THREE.ConeGeometry(0.2, 0.9, 12), gull, 0, 0.82, 0, g); k.rotation.z = Math.PI; for (let i = 0; i < 4; i++) { const b = mesh(new THREE.ConeGeometry(0.05, 0.4, 5), gull, Math.cos(i * 1.6) * 0.06, 1.42, Math.sin(i * 1.6) * 0.06, g); b.rotation.set(Math.sin(i * 1.6) * 0.4, 0, Math.cos(i * 1.6) * 0.4); } }
  else if (id === 'regnbue') { [0xe0473a, 0xf39c34, 0xf7d23e, 0x5cb85c, 0x3d8bd9, 0x8e5cc7].forEach((c, i) => { const b = mesh(new THREE.TorusGeometry(0.62 - i * 0.07, 0.04, 8, 28, Math.PI), fm(c, 0.6), 0, 0.36, 0, g); }); [-0.6, 0.6].forEach(x => mesh(new THREE.SphereGeometry(0.16, 10, 8), fm(0xffffff, 0.9), x, 0.42, 0, g).scale.set(1.3, 0.8, 1)); }
  else if (id === 'bursdagspynt') { const krem = fm(0xfff1d6, 0.6), rosa = fm(0xff8fb8, 0.5); mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.26, 18), krem, 0, 0.48, 0, g); mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.06, 18), rosa, 0, 0.5, 0, g); mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.22, 16), krem, 0, 0.72, 0, g); mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.05, 16), rosa, 0, 0.74, 0, g);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 6), fm(0x3d8bd9, 0.5), Math.cos(a) * 0.16, 0.91, Math.sin(a) * 0.16, g); mesh(new THREE.SphereGeometry(0.03, 6, 5), fm(0xffd23f, 0.3), Math.cos(a) * 0.16, 1.01, Math.sin(a) * 0.16, g); }
    [[0xe0473a, 0.5, 0.1, 2.0], [0xffd23f, -0.45, 0.2, 2.25], [0x3d8bd9, 0.05, -0.5, 2.15]].forEach(([c, x, z, y]) => { const p = mesh(new THREE.CylinderGeometry(0.012, 0.012, y - 0.3, 4), fm(0xffffff, 0.8), x * 0.8, (y + 0.3) / 2, z * 0.8, g); p.rotation.set(-z * 0.2, 0, x * 0.2); mesh(new THREE.SphereGeometry(0.24, 14, 12), fm(c, 0.35), x, y + 0.2, z, g).scale.set(1, 1.2, 1); }); }
  else if (id === 'gullfontene') { mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.2, 18), gull, 0, 0.45, 0, g); mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.04, 18), std({color: SRGB(0x5bb6e0), roughness: 0.15}), 0, 0.56, 0, g); mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.55, 8), gull, 0, 0.8, 0, g); mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.1, 14), gull, 0, 1.08, 0, g); mesh(new THREE.SphereGeometry(0.1, 10, 8), std({color: SRGB(0x8fd3f2), roughness: 0.1}), 0, 1.2, 0, g); }
  else { const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? 0.17 : 0.42; st[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr2, Math.sin(a) * rr2); } const sg = new THREE.ExtrudeGeometry(st, {depth: 0.14, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2}); sg.translate(0, 0, -0.07); mesh(sg, gull, 0, 0.85, 0, g); mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.3, 6), gull, 0, 0.45, 0, g); }
  return g; }
function synkPynt() {
  for (const id of D.gave.pynt.concat(D.arrPynt)) { const p = s.gaver.pynt[id]; if (!p) continue; let t = ting.get('pynt-' + id);
    if (!t) { const g = lagPynt(id); scene.add(g); eierAv(g); klikkbar(g); t = {type: 'pynt', id: 'pynt-' + id, pid: id, gruppe: g, fot: PYNT_FOT, hoyde: id === 'bursdagspynt' ? 2.9 : 1.8}; t.ikon = lagIkon(t.hoyde); g.add(t.ikon); ting.set(t.id, t); }
    if (p.x === null) { const q = finnLedigPlass(t, -4.6, 3.6) || [-4.6, 3.6]; p.x = q[0]; p.z = q[1]; }
    plasser(t, p.x, p.z, p.r || 0); }
}
/* 0.27.0 Fiskebrygga (Even og Ivar 17.–18.11). Brygga står på fiskeplassen ved elva og kommer når Elvebredden er kjøpt.
   «Kast og vent»: trykk på brygga, kast snøret, og hal inn når duppen hopper. Roboten går ikke dit, for brygga ligger utenfor gården */
let brygge = null, dupp = null;
function lagBrygge() {
  const g = new THREE.Group(), tre = MAT.brunPlank, L = 5.2, W = 1.7;
  for (let i = 0; i < 13; i++) mesh(teksturUV(avrundetBoks(W, 0.09, 0.36, 0.02, 1), 0.8, 0.2), tre, 0, 0, -0.2 - i * 0.4, g);
  [[-0.75, -0.3], [0.75, -0.3], [-0.75, -2.6], [0.75, -2.6], [-0.75, -5.0], [0.75, -5.0]].forEach(([x, z]) => mesh(new THREE.CylinderGeometry(0.1, 0.11, 2.0, 8), tre, x, -0.75, z, g));
  [-0.78, 0.78].forEach(x => mesh(avrundetBoks(0.1, 0.1, L, 0.02, 1), tre, x, -0.08, -L / 2 - 0.05, g));
  mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.36, 12), fm(0x4a7fb5, 0.6), 0.5, 0.23, -1.2, g); mesh(new THREE.TorusGeometry(0.2, 0.02, 6, 14, Math.PI), fm(0x8a8f96, 0.5), 0.5, 0.4, -1.2, g);   /* bøtte */
  const stang = mesh(new THREE.CylinderGeometry(0.02, 0.035, 2.6, 6), fm(0x8a5a36, 0.8), -0.35, 1.0, -4.6, g); stang.rotation.x = -0.75;
  mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.1, 10), fm(0x2e2a28, 0.5), -0.27, 0.42, -3.95, g).rotation.z = Math.PI / 2;
  mesh(avrundetBoks(0.5, 0.3, 0.34, 0.04, 1), fm(0xc0392b, 0.7), -0.5, 0.2, -2.0, g);   /* fiskeskrin */
  const sk = skiltTekst('Brygga', 1.3); sk.position.set(0, 1.5, -0.1); g.add(sk); [-0.5, 0.5].forEach(x => mesh(avrundetBoks(0.08, 1.4, 0.08, 0.02, 1), tre, x, 0.7, -0.14, g));
  bake(g); return g;
}
function synkBrygge() {
  const eid = !!(s.omrader && s.omrader.elvebredden);
  if (eid && !brygge && typeof elvKant === 'function') {
    const x = FISKEPLASS.x; let z = -13; while (z > -30 && elvKant(x, z) > 0.4) z -= 0.1;   /* bredden: der vannet begynner */
    const g = lagBrygge(); g.position.set(x, VANN_Y + 0.5, z + 1.2); scene.add(g); eierAv(g); klikkbar(g); brygge = {gruppe: g, x, z: z + 1.2, ikon: lagIkon(2.6)}; g.add(brygge.ikon);
    dupp = new THREE.Group(); mesh(new THREE.SphereGeometry(0.13, 10, 8), fm(0xe2332b, 0.5), 0, 0.05, 0, dupp); mesh(new THREE.SphereGeometry(0.13, 10, 8, 0, 6.3, 0, 1.6), fm(0xffffff, 0.5), 0, 0.06, 0, dupp); mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 5), fm(0x2e2a28, 0.5), 0, 0.25, 0, dupp);
    dupp.position.set(x - 0.35, VANN_Y, z + 1.2 - 6.6); scene.add(dupp);
  }
  if (window.mbIsHull) window.mbIsHull(brygge ? brygge.x - 0.35 : 0, brygge ? brygge.z - 6.6 : 0, eid && !!brygge);
  if (brygge) { brygge.gruppe.visible = eid; if (dupp) dupp.visible = eid && s.fiske.slutt !== null; settIkon(brygge.ikon, eid && L.fiskKlar(s, naa()) ? '🎣' : null); }
}
function oppdaterBrygge(dt, t) { if (!dupp || !dupp.visible) return; const klar = L.fiskKlar(s, naa()); dupp.position.y = VANN_Y + (klar ? -0.08 + Math.abs(Math.sin(t * 9)) * 0.22 : Math.sin(t * 2.2) * 0.04); dupp.rotation.z = klar ? Math.sin(t * 9) * 0.3 : Math.sin(t * 1.7) * 0.08; }
function visBrygge() {
  aapneHandling(null, '🎣 Fiskebrygga', () => { const t0 = naa(), fisk = D.fiske.fisk.map(f => `${ikon(f[0])} ${navn(f[0])}: du har ${s.lager[f[0]] || 0}`).join(' · ');
    let p = `<p>Her fisker du i elva. Du vet ikke hvilken fisk du får før du haler inn.</p><p style="font-size:15px">${fisk}</p>`;
    if (s.fiske.slutt === null) p += '<p>Kast snøret og vent til duppen hopper.</p><div class="knapper"><button class="knapp gronn" data-g="kast" type="button">🎣 Kast snøret</button></div>';
    else if (!L.fiskKlar(s, t0)) p += `<p>Duppen ligger i vannet. Fisken biter om ca. ${Math.max(1, Math.ceil((s.fiske.slutt - t0) / 1000))} sekunder. Du kan gjøre andre ting mens du venter.</p><div class="knapper"><button class="knapp lys" data-g="lukk" type="button">OK</button></div>`;
    else p += `<p><b>Det napper!</b> ${L.plass(s, 'lave') < 1 ? 'Låven er full. Selg noe først, så haler du inn.' : 'Hal inn fisken.'}</p><div class="knapper"><button class="knapp gronn" data-g="hal" type="button" ${L.plass(s, 'lave') < 1 ? 'disabled' : ''}>🐟 Hal inn</button></div>`;
    return p; });
}
/* 0.26.0 Pyntebutikken (Even 17.11): pynt kjøpt for mynter. Hver ting har sin egen plass og kan flyttes, snus og selges */
function lagKjopPynt(type) {
  const g = new THREE.Group(), hvit = fm(0xf3eee3, 0.7), stein = fm(0xb9b0a2, 0.9), tre = MAT.brunPlank, gronn = fm(0x4fae45, 0.9);
  if (type === 'stakitt') { [-0.8, -0.4, 0, 0.4, 0.8].forEach(x => { mesh(avrundetBoks(0.16, 0.8, 0.06, 0.02, 1), hvit, x, 0.42, 0, g); mesh(new THREE.ConeGeometry(0.1, 0.16, 4), hvit, x, 0.9, 0, g).rotation.y = Math.PI / 4; }); [0.3, 0.62].forEach(y => mesh(new THREE.BoxGeometry(1.96, 0.08, 0.05), hvit, 0, y, -0.04, g)); }
  else if (type === 'hekk') { mesh(avrundetBoks(1.5, 0.9, 0.75, 0.3, 3), gronn, 0, 0.5, 0, g); [[-0.5, 0.95, 0.1], [0.1, 1.0, -0.1], [0.55, 0.92, 0.05]].forEach(([x, y, z]) => mesh(new THREE.SphereGeometry(0.28, 10, 8), fm(0x62bd4c, 0.9), x, y, z, g)); }
  else if (type === 'blomsterbed') { mesh(avrundetBoks(1.55, 0.3, 0.95, 0.06, 1), tre, 0, 0.15, 0, g); mesh(new THREE.BoxGeometry(1.4, 0.08, 0.8), fm(0x5d3d24, 1), 0, 0.3, 0, g);
    [0xe2493a, 0xf2c230, 0xff8fb8, 0xffffff, 0x8e5cc7, 0xf39c34, 0xe2493a, 0xf2c230].forEach((f, i) => { const x = -0.55 + (i % 4) * 0.37, z = i < 4 ? -0.2 : 0.2; mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 5), gronn, x, 0.47, z, g); mesh(new THREE.SphereGeometry(0.11, 8, 6), fm(f, 0.6), x, 0.66, z, g); }); }
  else if (type === 'lykt') { mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.14, 10), stein, 0, 0.07, 0, g); mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.9, 8), fm(0x2e2a28, 0.6), 0, 1.05, 0, g); mesh(avrundetBoks(0.34, 0.4, 0.34, 0.05, 1), std({color: SRGB(0xffe9a3), emissive: SRGB(0xffc94a), emissiveIntensity: 0.9, roughness: 0.4}), 0, 2.15, 0, g); mesh(new THREE.ConeGeometry(0.3, 0.2, 4), fm(0x2e2a28, 0.6), 0, 2.45, 0, g).rotation.y = Math.PI / 4; }
  else if (type === 'benk') { mesh(teksturUV(avrundetBoks(1.7, 0.1, 0.5, 0.03, 1), 1, 0.3), tre, 0, 0.5, 0.05, g); mesh(teksturUV(avrundetBoks(1.7, 0.5, 0.08, 0.03, 1), 1, 0.3), tre, 0, 0.85, -0.22, g); [-0.7, 0.7].forEach(x => mesh(avrundetBoks(0.1, 0.5, 0.5, 0.02, 1), fm(0x2e2a28, 0.6), x, 0.25, 0.02, g)); }
  else if (type === 'flagg') { mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.16, 10), stein, 0, 0.08, 0, g); mesh(new THREE.CylinderGeometry(0.04, 0.05, 4.2, 8), hvit, 0, 2.2, 0, g); mesh(new THREE.SphereGeometry(0.08, 8, 6), fm(0xf2c230, 0.4), 0, 4.34, 0, g);
    mesh(new THREE.BoxGeometry(1.1, 0.7, 0.03), fm(0x4cb22c, 0.8), 0.6, 3.85, 0, g); mesh(new THREE.BoxGeometry(1.1, 0.16, 0.035), fm(0xf2c230, 0.8), 0.6, 3.85, 0, g); }   /* gårdens eget flagg: grønt med gul stripe */
  else if (type === 'fuglebad') { mesh(new THREE.CylinderGeometry(0.3, 0.38, 0.14, 14), stein, 0, 0.07, 0, g); mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.8, 10), stein, 0, 0.5, 0, g); mesh(new THREE.CylinderGeometry(0.48, 0.3, 0.16, 16), stein, 0, 0.96, 0, g); mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.03, 16), std({color: SRGB(0x6cb7e0), roughness: 0.15}), 0, 1.04, 0, g);
    mesh(new THREE.SphereGeometry(0.1, 10, 8), fm(0xe2493a, 0.7), 0.3, 1.14, 0.1, g).scale.set(1.3, 1, 1); mesh(new THREE.SphereGeometry(0.06, 8, 6), fm(0xe2493a, 0.7), 0.42, 1.22, 0.1, g); mesh(new THREE.ConeGeometry(0.02, 0.06, 5), fm(0xf2a72e, 0.5), 0.5, 1.22, 0.1, g).rotation.z = -Math.PI / 2; }
  else if (type === 'fontene') { mesh(new THREE.CylinderGeometry(1.05, 1.1, 0.4, 22), stein, 0, 0.2, 0, g); mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.04, 22), std({color: SRGB(0x6cb7e0), roughness: 0.15}), 0, 0.4, 0, g); mesh(new THREE.CylinderGeometry(0.14, 0.2, 1.0, 10), stein, 0, 0.9, 0, g); mesh(new THREE.CylinderGeometry(0.5, 0.3, 0.14, 16), stein, 0, 1.4, 0, g); mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 16), std({color: SRGB(0x6cb7e0), roughness: 0.15}), 0, 1.47, 0, g);
    mesh(new THREE.SphereGeometry(0.13, 10, 8), std({color: SRGB(0xa9dcf5), roughness: 0.1}), 0, 1.72, 0, g).scale.set(1, 1.6, 1); }
  bake(g); return g;
}
const KP_HOYDE = {stakitt: 1.4, hekk: 1.7, blomsterbed: 1.3, lykt: 3.0, benk: 1.6, flagg: 4.8, fuglebad: 1.8, fontene: 2.5};
function synkKjopPynt() {
  const finnes = new Set(s.pynt.map(e => 'kp-' + e.id));
  for (const [id, u] of [...ting]) if (u.type === 'kpynt' && !finnes.has(id)) { scene.remove(u.gruppe); u.gruppe.traverse(o => { const i = klikkbare.indexOf(o); if (i >= 0) klikkbare.splice(i, 1); }); const i = klikkbare.indexOf(u.gruppe); if (i >= 0) klikkbare.splice(i, 1); ting.delete(id); }
  for (const e of s.pynt) { let u = ting.get('kp-' + e.id);
    if (!u) { const g = lagKjopPynt(e.t); scene.add(g); eierAv(g); klikkbar(g); u = {type: 'kpynt', id: 'kp-' + e.id, e, gruppe: g, fot: D.pynt[e.t].fot, hoyde: KP_HOYDE[e.t] || 1.8}; u.ikon = lagIkon(u.hoyde); g.add(u.ikon); ting.set(u.id, u); }
    u.e = e; if (e.x === null) { const q = finnLedigPlass(u, robot ? robot.position.x : 0, robot ? robot.position.z + 2 : 3) || [0, 3]; e.x = q[0]; e.z = q[1]; }
    plasser(u, e.x, e.z, e.r || 0); }
}
function visKjopPynt(u) { const P = D.pynt[u.e.t], retur = Math.floor(P.pris * D.pyntRetur);
  aapneHandling(u, P.ikon + ' ' + P.navn, () => `<p>Fra pyntebutikken. Den er bare til pynt.</p><div class="knapper"><button class="knapp lys" data-g="flytt">✋ Flytt</button><button class="knapp lys" data-g="selgPynt">Selg for ${retur} 🪙</button></div>`); }
function visPynt(u) { aapneHandling(u, '✨ ' + D.gave.pyntNavn[u.pid], () => (D.arrPynt.includes(u.pid) ? '<p>Premie fra Bursdagsfesten. Den er bare til pynt. 🎈</p>' : '<p>Superrar gullpynt fra en gaveeske. Den er bare til pynt.</p>') + '<div class="knapper"><button class="knapp lys" data-g="flytt">✋ Flytt</button></div>'); }

/* ======================= Årstidsfester (0.16.0, Even 11.11 og 15.11) ======================= */
// Festen er åpen i sin måned. I testmodus kan måneden settes med ?test&maned=2
const MANED = () => { if (ADMIN && admLager().vinter) return 12; const p = +new URLSearchParams(location.search).get('maned'); return TESTMODUS && p >= 1 && p <= 12 ? p : new Date().getMonth() + 1; };   /* 0.37.0: admin-bryteren «Vinter i Elvedal» gjør det desember */
function settReglerManed() { const p = +new URLSearchParams(location.search).get('maned'); L.settManed(ADMIN && admLager().vinter ? 12 : TESTMODUS && p >= 1 && p <= 12 ? p : null); }
settReglerManed();   /* 0.20.2: reglene bruker samme måned som visningen */   /* 0.20.2: reglene bruker samme måned som visningen */
let arrNaa = null, arrNy = false;
function synkArr() { arrNaa = L.arrId(s, MANED()); if (!arrNaa) return; if (!s.arr[arrNaa]) arrNy = true; L.arrStart(s, arrNaa); }
function lagFestbord() {   /* et langbord med duk, festhatter, flagg og en ballong */
  const g = new THREE.Group(), duk = fm(0xfff6e3, 0.7), rod = fm(0xe0473a, 0.5), gul = fm(0xffd23f, 0.5), bla = fm(0x3d8bd9, 0.5);
  mesh(avrundetBoks(2.3, 0.12, 1.3, 0.05, 2), duk, 0, 0.92, 0, g); mesh(new THREE.BoxGeometry(2.32, 0.3, 1.32), fm(0xff8fb8, 0.7), 0, 0.74, 0, g);
  [[-1.0, -0.5], [1.0, -0.5], [-1.0, 0.5], [1.0, 0.5]].forEach(([x, z]) => mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 8), MAT.brunPlank, x, 0.45, z, g));
  [[-0.7, 0.1, rod, gul], [0, -0.15, bla, rod], [0.7, 0.15, gul, bla]].forEach(([x, z, c, d]) => { mesh(new THREE.ConeGeometry(0.2, 0.5, 14), c, x, 1.23, z, g); mesh(new THREE.SphereGeometry(0.06, 8, 6), d, x, 1.5, z, g); });
  [-1.25, 1.25].forEach(x => mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.3, 8), MAT.brunPlank, x, 1.15, -0.72, g));
  for (let i = 0; i < 7; i++) { const x = -0.96 + i * 0.32, f = mesh(new THREE.ConeGeometry(0.13, 0.28, 3), [rod, gul, bla][i % 3], x, 2.08 - Math.sin(i / 6 * Math.PI) * 0.16, -0.72, g); f.rotation.x = Math.PI; f.scale.z = 0.2; }
  mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.0, 4), fm(0xffffff, 0.8), 1.25, 2.55, -0.72, g); mesh(new THREE.SphereGeometry(0.28, 14, 12), fm(0xe0473a, 0.35), 1.25, 3.2, -0.72, g).scale.set(1, 1.2, 1);
  return g;
}
/* ======================= Vinter i Elvedal (0.37.0, Even 18.–20.11) =======================
   Du lager gavepapir av hvete, pakker inn en ting du har laget, og legger gaven under juletreet. Hver gave er én pepperkake.
   Treet får mer pynt for hvert trinn. Alle tall er forslag til en voksen har godkjent dem. Julekalenderen, snømannen og nissen kommer senere */
var vinterVist = null;
function treTrinn() { return s && s.arr && s.arr.jul ? Math.min(3, L.arrTrinn(s, 'jul')) : 0; }   // 0 bart tre, 1 kuler, 2 lys, 3 gaver under. 0.38.0: stjernen kommer fra luke 24
const treStjerne = () => !!(s && s.kal && s.kal.stjerne);
function festPlassOpptatt(b, sb) {   /* 0.39.3: ser både på det som står på gården nå og på lagrede plasser for bygg som ikke er plassert ennå */
  const meg = fotRekt({fot: FOT[b]}, sb.x, sb.z, sb.r);
  for (const u of ting.values()) if (u.id !== b && u.plassert && u.fot && overlapp(meg, fotRekt(u, u.x, u.z, u.r))) return true;
  for (const b2 in s.bygg) { const s2 = s.bygg[b2]; if (b2 === b || !s2 || s2.x === null || !FOT[b2] || (D.bygg[b2] && D.bygg[b2].arr && !treSynlig(b2))) continue;
    if (overlapp(meg, fotRekt({fot: FOT[b2]}, s2.x, s2.z, s2.r))) return true; }
  for (const f of s.akre) if (f.x !== null && overlapp(meg, [f.x - STR / 2, f.x + STR / 2, f.z - STR / 2, f.z + STR / 2])) return true;
  return false; }
function treSynlig(b) { const a = D.bygg[b].arr; return arrNaa === a || (!!D.bygg[b].tre && L.arrHar(s, a, 'tre')); }   /* 0.38.0: julekalenderen står bare i desember. 0.39.2 (QA 21.11): det gjør festmaskinene også */
function synkVinterManed() { const paa = MANED() === 12; if (paa === vinterVist || !window.mbVinter) return; vinterVist = paa; window.mbVinter(paa); synkBrygge(); }   /* snø i desember. Bare utseende */
function gaveBoks(w, c, band, x, y, z, g, r = 0) { const b = new THREE.Group(); b.position.set(x, y, z); b.rotation.y = r; g.add(b);
  mesh(avrundetBoks(w, w * 0.8, w, w * 0.08, 1), fm(c, 0.55), 0, w * 0.4, 0, b); mesh(new THREE.BoxGeometry(w + 0.02, w * 0.82, w * 0.16), fm(band, 0.45), 0, w * 0.4, 0, b); mesh(new THREE.BoxGeometry(w * 0.16, w * 0.82, w + 0.02), fm(band, 0.45), 0, w * 0.4, 0, b);
  [-1, 1].forEach(sd => { const l = mesh(new THREE.TorusGeometry(w * 0.16, w * 0.05, 6, 12), fm(band, 0.45), sd * w * 0.12, w * 0.88, 0, b); l.rotation.y = Math.PI / 2; l.rotation.x = sd * 0.5; });
  return b; }
function lagJuletre(n, stj) {
  const g = new THREE.Group(), gronn = fm(0x2f7d3f, 0.85), mork = fm(0x23633a, 0.85), sno = fm(0xffffff, 0.9);
  mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.8, 10), MAT.brunPlank, 0, 0.4, 0, g);
  mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.36, 14), fm(0xc0392b, 0.6), 0, 0.18, 0, g);   // potte
  [[1.35, 1.5, 1.15, gronn], [1.08, 1.3, 2.05, mork], [0.8, 1.1, 2.85, gronn], [0.5, 0.9, 3.55, mork]].forEach(([r, h, y, m]) => { mesh(new THREE.ConeGeometry(r, h, 16), m, 0, y, 0, g); mesh(new THREE.ConeGeometry(r * 0.55, h * 0.35, 16), sno, 0, y + h * 0.36, 0, g); });
  if (n >= 1) [[0.95, 1.05, 0], [0.75, 1.5, 2.1], [0.85, 1.85, 4.2], [0.6, 2.4, 1.0], [0.55, 2.8, 3.3], [0.35, 3.3, 5.3], [1.0, 1.0, 3.0], [0.7, 2.0, 5.6]].forEach(([r, y, a], i) =>
    mesh(new THREE.SphereGeometry(0.13, 10, 8), fm([0xe0473a, 0xffd23f, 0x3d8bd9][i % 3], 0.25), Math.cos(a) * r, y, Math.sin(a) * r, g));   // kuler
  if (n >= 2) { const lys = new THREE.MeshBasicMaterial({color: SRGB(0xfff3a0)});
    for (let i = 0; i < 26; i++) { const k = i / 26, y = 0.95 + k * 2.7, r = 1.2 * (1 - k * 0.82), a = k * Math.PI * 7; mesh(new THREE.SphereGeometry(0.06, 6, 5), lys, Math.cos(a) * r, y, Math.sin(a) * r, g, false); } }
  if (n >= 3) [[0.95, 0.5, 0xe0473a, 0xffd23f, 0.3], [-0.9, 0.7, 0x3d8bd9, 0xffffff, -0.2], [0.15, 1.1, 0x4caf50, 0xe0473a, 0.6], [-0.4, -1.0, 0xffd23f, 0xe0473a, 0.1]].forEach(([x, z, c, b, r], i) => gaveBoks(0.42 + (i % 2) * 0.12, c, b, x, 0, z, g, r));
  if (stj) { const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.16 : 0.38, a = i / 10 * Math.PI * 2 + Math.PI / 2; st[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    const sg = new THREE.ExtrudeGeometry(st, {depth: 0.1, bevelEnabled: false}); sg.translate(0, 0, -0.05); mesh(sg, new THREE.MeshBasicMaterial({color: SRGB(0xffd23f)}), 0, 4.32, 0, g); }
  else mesh(new THREE.ConeGeometry(0.08, 0.3, 8), mork, 0, 4.15, 0, g);
  const treff = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 4.4, 8), new THREE.MeshBasicMaterial({visible: false})); treff.position.y = 2.2; g.add(treff);
  return g;
}
function lagGavepapirmaskin() {   /* en maskin med en stor rull gavepapir på toppen */
  const g = new THREE.Group(), rod = fm(0xd8372e, 0.5), gul = fm(0xffd23f, 0.45), hvit = fm(0xfff6e3, 0.7);
  mesh(avrundetBoks(2.2, 0.3, 1.9, 0.06, 2), MAT.brunPlank, 0, 0.15, 0, g);
  mesh(avrundetBoks(1.7, 1.3, 1.5, 0.15, 3), rod, 0, 0.95, 0, g);
  mesh(new THREE.BoxGeometry(1.72, 0.14, 1.52), gul, 0, 1.25, 0, g);
  [-0.45, 0.45].forEach(z => mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.6, 8), gul, 0, 1.85, z, g));
  const rull = new THREE.Group(); rull.position.set(0, 2.15, 0); rull.rotation.x = Math.PI / 2; g.add(rull);
  mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.2, 18), hvit, 0, 0, 0, rull);
  for (let i = 0; i < 5; i++) mesh(new THREE.CylinderGeometry(0.425, 0.425, 0.1, 18), rod, 0, -0.5 + i * 0.25, 0, rull);
  mesh(new THREE.BoxGeometry(1.0, 0.04, 0.9), hvit, 0.95, 0.68, 0, g).rotation.z = -0.2;   // papiret kommer ut
  [[0.95, 0.76, -0.2], [0.95, 0.76, 0.2]].forEach(([x, y, z]) => mesh(new THREE.BoxGeometry(0.9, 0.012, 0.06), rod, x, y, z, g).rotation.z = -0.2);
  mesh(new THREE.SphereGeometry(0.1, 10, 8), fm(0x4caf50, 0.3), -0.55, 1.35, 0.76, g);
  return g;
}
function lagGavemaskin() {   /* en grønn maskin med en stor sløyfe og ferdige gaver på et bånd */
  const g = new THREE.Group(), gronn = fm(0x3a9a4c, 0.5), rod = fm(0xe0473a, 0.45), mork = fm(0x3a3a40, 0.7);
  mesh(avrundetBoks(2.4, 0.3, 2.1, 0.06, 2), MAT.brunPlank, 0, 0.15, 0, g);
  mesh(avrundetBoks(1.7, 1.6, 1.6, 0.18, 3), gronn, -0.2, 1.1, 0, g);
  mesh(new THREE.BoxGeometry(1.72, 1.62, 0.2), rod, -0.2, 1.1, 0, g); mesh(new THREE.BoxGeometry(0.2, 1.62, 1.62), rod, -0.2, 1.1, 0, g);
  [-1, 1].forEach(sd => { const l = mesh(new THREE.TorusGeometry(0.34, 0.11, 8, 16), rod, -0.2 + sd * 0.3, 2.1, 0, g); l.rotation.y = Math.PI / 2; l.rotation.x = sd * 0.45; });
  mesh(new THREE.SphereGeometry(0.14, 10, 8), rod, -0.2, 2.0, 0, g);
  mesh(new THREE.BoxGeometry(1.1, 0.12, 0.8), mork, 1.05, 0.55, 0, g);   // bånd
  gaveBoks(0.36, 0xffd23f, 0xe0473a, 0.85, 0.61, 0, g); gaveBoks(0.3, 0x3d8bd9, 0xffffff, 1.35, 0.61, 0.1, g, 0.4);
  return g;
}
function lagSlede() {   /* 0.37.0 Julesleden: rød slede med gull, meier og gaver. Reinsdyret kommer med julekalenderen */
  const g = new THREE.Group(), rod = fm(0xc81f2a, 0.4), gull = fm(0xffc93c, 0.3), mork = fm(0x5a3a22, 0.8);
  mesh(avrundetBoks(3.4, 0.9, 1.8, 0.25, 3), rod, -0.3, 1.05, 0, g);
  mesh(avrundetBoks(0.9, 1.5, 1.8, 0.3, 3), rod, -1.75, 1.45, 0, g);   // høy rygg bak
  mesh(avrundetBoks(0.5, 0.9, 1.7, 0.2, 3), rod, 1.25, 1.35, 0, g).rotation.z = -0.5;   // fronten bøyer opp
  [[-0.3, 1.52, 0.91, 3.4, 0.06], [-0.3, 1.52, -0.91, 3.4, 0.06]].forEach(([x, y, z, w, d]) => mesh(new THREE.BoxGeometry(w, 0.1, d), gull, x, y, z, g));
  mesh(avrundetBoks(1.2, 0.25, 1.5, 0.08, 2), fm(0x2f7d3f, 0.7), -0.9, 1.55, 0, g);   // sete
  [0.82, -0.82].forEach(z => { mesh(new THREE.BoxGeometry(3.8, 0.1, 0.12), gull, -0.1, 0.18, z, g);
    const krok = mesh(new THREE.TorusGeometry(0.35, 0.06, 8, 16, Math.PI * 1.2), gull, 1.8, 0.55, z, g); krok.rotation.z = -Math.PI * 0.55;
    [-1.4, -0.2, 0.9].forEach(x => mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.55, 6), mork, x, 0.45, z * 0.95, g)); });
  gaveBoks(0.6, 0x3d8bd9, 0xffd23f, 0.35, 1.5, 0.3, g, 0.3); gaveBoks(0.5, 0xffd23f, 0xe0473a, 0.5, 1.5, -0.4, g, -0.2); gaveBoks(0.42, 0x4caf50, 0xffffff, 0.4, 1.98, 0.0, g, 0.5);
  mesh(new THREE.SphereGeometry(0.45, 12, 10), fm(0x9b6b3c, 0.9), -1.55, 2.25, 0.2, g).scale.set(1, 1.2, 1);   // sekk med gaver
  const sk = skiltTekst('God jul', 1.4); sk.position.set(-0.3, 1.1, 0.92); g.add(sk);
  /* 0.38.0 (Even 20.11): reinsdyret trekker sleden, og julenissen sitter på setet */
  const rein = lagRein(g, 3.6, 0, 0); rein.rotation.y = Math.PI / 2; const nis = lagNisse(g, -0.9, 1.68, 0); nis.rotation.y = Math.PI / 2;
  [0.22, -0.22].forEach(z => { const l = mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.0, 5), fm(0x5a3a22, 0.8), 2.3, 1.25, z, g); l.rotation.z = Math.PI / 2 - 0.08; });
  g.userData.rein = rein;
  return g;
}
const ARR_TEKST = {
  bursdag: {intro: A => `EVN Studio har bursdag i november! Lag ${navn(A.vare).toLowerCase()}er ${ikon(A.vare)} i Festbordet, og send dem med varebilen.`, sendt: 'Du har sendt', knapp: '🚚 Send', slutt: 'Festen er åpen hele november. Det du har sendt, blir med til neste år.'},
  jul: {intro: () => 'Lag 📜 gavepapir av hvete i Gavepapirmaskinen. Pakk inn en ting du har laget i Gavemaskinen. Legg gavene under juletreet, så kjører varebilen dem til naboene. Hver gave er én 🍪 pepperkake.', sendt: 'Du har', knapp: '🎁 Legg under treet', slutt: 'Vinter i Elvedal varer hele desember. Pepperkakene dine blir med til neste år.'}
};
function arrDel(A, id) {   /* premietrinnene, felles for varebilen (Bursdagsfesten) og juletreet (Vinter i Elvedal) */
  const a = s.arr[id], T = ARR_TEKST[id] || ARR_TEKST.bursdag, har = s.lager[A.vare] || 0, enhet = A.poeng ? '🍪' : ikon(A.vare);
  let p = `<p>${T.intro(A)}</p><p><b>${T.sendt} ${a.levert} ${enhet}${A.poeng ? (a.levert === 1 ? ' pepperkake' : ' pepperkaker') : ''}.</b></p>`;
  p += A.trinn.map(tr => `<div class="rad"><span class="stort">${a.levert >= tr.n ? '✅' : '🎁'}</span><span class="midt">${tr.tekst}<small>${a.levert >= tr.n ? 'Du har fått den!' : `${tr.n} ${enhet} · ${tr.n - a.levert} igjen`}</small></span></div>`).join('');
  p += `<div class="knapper"><button class="knapp gronn" data-g="arrSend" ${har ? '' : 'disabled'}>${T.knapp}${har ? ' ' + har + ' ' + ikon(A.vare) : ''}</button></div>`;
  if (!har) { const fb = s.bygg[A.bygg], O = D.oppskrifter[A.vare], B = D.bygg[A.bygg];
    p += `<p style="font-size:15px">${fb && fb.eid ? `Du har ingen ${D.varer[A.vare].flertall || navn(A.vare).toLowerCase() + 'er'} nå. Lag dem i ${B.navn} av ${Object.keys(O.inn).map(k => O.inn[k] + ' ' + ikon(k)).join(' + ')}${O.pakk ? ' + en ting du har laget' : ''}.` : `Bygg ${B.navn} ${B.ikon} først. Det koster ${B.pris} 🪙.`}</p>`; }
  return p + `<p style="font-size:15px">${T.slutt}</p>`;
}
function visJuletre(u) {
  const A = D.arr.jul;
  aapneHandling(u, '🎄 Juletreet', () => {
    if (arrNaa !== 'jul') return `<p>Juletreet er ditt for alltid. 🎄 Det har ${['ingen pynt', 'kuler', 'kuler og lys', 'kuler, lys og gaver', 'kuler, lys, gaver og stjerne'][treTrinn()]}.</p><p style="font-size:15px">${A.navn} kommer tilbake i desember.</p><div class="knapper"><button class="knapp lys" data-g="flytt">✋ Flytt</button></div>`;
    return arrDel(A, 'jul') + '<div class="knapper"><button class="knapp lys" data-g="flytt">✋ Flytt</button></div>'; });
}
let pakkValg = null;   /* hva gavemaskinen pakker inn. Huskes til du bytter */
function pakkRad() { const liste = L.pakkbare(s); if (!liste.includes(pakkValg)) pakkValg = liste[0] || null;
  if (!pakkValg) return '<p style="font-size:15px">🎁 Du har ingen ting å pakke inn. Lag noe i et annet bygg først, for eksempel brød 🍞 i bakeriet.</p>';
  return `<div class="rad"><span class="stort">${ikon(pakkValg)}</span><span class="midt">Pakker inn: ${navn(pakkValg).toLowerCase()}<small>Du har ${s.lager[pakkValg]}${liste.length > 1 ? ` · du kan velge mellom ${liste.length} ting` : ''}</small></span>${liste.length > 1 ? '<button class="knapp lys" data-g="pakkBytt" type="button">Bytt</button>' : ''}</div>`; }
// Festhatter på dyrene: vises i festmåneden når første premie er nådd. 0.37.0: nisseluer i desember
function synkDyrehatter() {
  if (!window.__dyr) return; const paa = !!arrNaa && L.arrHar(s, arrNaa, 'hatter'), tr = paa && D.arr[arrNaa].trinn.find(x => x.premie === 'hatter'), type = (tr && tr.hatt) || 'fest';
  for (const g of window.__dyr.alle) { const u = g.userData, a = u.art2 || u.art; if (!u.hode || !['hone', 'ku', 'gris'].includes(a)) continue;
    if (paa && u.festhatt && u.hattType !== type) { u.hode.remove(u.festhatt); u.festhatt = null; }
    if (paa && !u.festhatt) { const r = a === 'hone' ? 0.31 : a === 'ku' ? 0.42 : 0.38, h = new THREE.Group(), farger = [0xe0473a, 0x3d8bd9, 0xffd23f, 0x8e5cc7], c = type === 'nisse' ? 0xd8262f : farger[window.__dyr.alle.indexOf(g) % 4];
      mesh(new THREE.ConeGeometry(r * 0.55, r * 1.5, 14), fm(c, 0.5), 0, r * 0.75, 0, h); mesh(new THREE.SphereGeometry(r * (type === 'nisse' ? 0.22 : 0.18), 8, 6), fm(0xffffff, type === 'nisse' ? 0.95 : 0.6), 0, r * 1.52, 0, h);
      if (type === 'nisse') mesh(new THREE.CylinderGeometry(r * 0.6, r * 0.62, r * 0.22, 14), fm(0xffffff, 0.95), 0, r * 0.08, 0, h);   /* nisselue: rød med hvit kant og dusk */
      h.position.set(-r * 0.1, r * 0.82, 0); h.rotation.z = type === 'nisse' ? 0.3 : 0.12; u.hode.add(h); u.festhatt = h; u.hattType = type; }
    if (u.festhatt) u.festhatt.visible = paa; }
}
function visVarebil(u) {
  const A = arrNaa && D.arr[arrNaa];
  aapneHandling(u, A ? A.ikon + ' ' + A.navn : '🚚 Varebilen', () => {
    let p = '';
    if (A && A.tre) p += `<p>${A.ikon} Gavene legger du under juletreet. Da kjører varebilen dem til naboene. Du har ${s.arr[arrNaa].levert} 🍪 ${s.arr[arrNaa].levert === 1 ? 'pepperkake' : 'pepperkaker'}.</p><div class="knapper"><button class="knapp gronn" data-g="visTre" type="button">🎄 Gå til juletreet</button></div>`;
    else if (A) p += arrDel(A, arrNaa);
    const eide = Object.keys(s.skinn.eid);
    if (eide.length) p += '<p><b>Utseende på bilen</b></p><div class="knapper">' + [null, ...eide].map(id => `<button class="knapp ${(s.skinn.valgt || null) === id ? '' : 'lys'}" data-g="skinn" data-v="${id || ''}" ${(s.skinn.valgt || null) === id ? 'aria-pressed="true"' : ''}>${id ? D.skinn[id] : 'Vanlig bil'}${(s.skinn.valgt || null) === id ? ' ✓' : ''}</button>`).join('') + '</div>';
    if (ting.get('tavle')) p += '<div class="knapper"><button class="knapp lys" data-g="tavle">📋 Bestillinger</button></div>';
    return p; });
}

/* ======================= Rebus' gåter (0.11.0, Even 13.11) ======================= */
// Rebus står i skogkanten med et spørsmålstegn over seg når han har en gåte. Du svarer ved å gi ham det gåten handler om.
let revIkon = null, gateFor = undefined;
function synkGate() {
  const t = naa(), aktiv = s.oppl.steg >= OPPL.length && s.nivaa >= D.rebus.nivaa, g = aktiv ? L.harGate(s, t) : null;
  if (gateFor !== undefined && g && g !== gateFor) { melding(vinterSno() ? '⛄ Snømannen har en ny vintergåte!' : '🦊 Rebus har en ny gåte! Han kommer ut av huset sitt.', 3400); lagre(); }
  const forste = !revKlar; gateFor = g;
  if (rev) { revKlar = true; if (!revIkon) { revIkon = lagIkon(0); scene.add(revIkon); } settIkon(revIkon, g ? '❓' : null);
    if (vinterSno()) return;
    const paaGard = !!g || performance.now() < revHjemEtter;   /* 0.11.1 (Even 13.11): Rebus går inn på gården når han har en gåte, og hjem igjen etterpå */
    if (paaGard && revSted !== 'gard' && (!revGang || revGang.hjem)) revGaa(false, forste); else if (!paaGard && revSted !== 'hjem' && (!revGang || !revGang.hjem)) revGaa(true, forste); }
}
// Rebus går stien ned til veien, langs veien og inn porten til en plass ved markedsbua. Hjem går han samme vei tilbake.
const REV_HJEM = [-17.6, 4.0], REV_GARD = [-8.0, 1.3];   /* 0.15.3 (Even 15.11): Rebus venter ved benken foran låven, ikke ved porten */
/* 0.15.0 (Even 15.11: «forbedre gåingen til Rebus»): farten passer skrittene i gåklippet. Klippet flytter foten ca. 0,5 m per halve skritt på 1,07 s,
   altså ca. 0,9 m/s. Han går 1,2 m/s, og klippet spilles 1,3 ganger så fort, så føttene ikke sklir. Svingene er mykere, og han blir ikke avbrutt av vinking mens han går */
/* 0.23.0 (Even 17.11: «Rebus flytter inn»): Rebus har et lite hus i skogkanten. Han er inne når han ikke har en gåte, og kommer ut av døra når han har en.
   Mens opplæringen pågår, står han utenfor som før. Trykker du på huset, kommer han ut og hilser */
const REV_HUS = [-19.4, 4.0]; let revehus = null, revUteTil = 0;
function lagRevehus() {
  const g = new THREE.Group(), W = 2.3, H = 1.5, Dd = 2.0;
  mesh(avrundetBoks(W + 0.3, 0.16, Dd + 0.3, 0.05, 1), fm(0xb9b0a2, 0.9), 0, 0.08, 0, g);
  mesh(teksturUV(new THREE.BoxGeometry(W, H, Dd), 1.1, 0.75), MAT.brunPlank, 0, 0.16 + H / 2, 0, g);
  tak(g, W + 0.2, Dd, 0.16 + H, 1.0, MAT.tak2);
  mesh(new THREE.BoxGeometry(0.95, 1.05, 0.08), fm(0x2e2118, 0.95), 0, 0.16 + 0.525, Dd / 2 + 0.01, g);   /* døråpningen */
  const bue = mesh(new THREE.CylinderGeometry(0.475, 0.475, 0.08, 18, 1, false, 0, Math.PI), fm(0x2e2118, 0.95), 0, 0.16 + 1.05, Dd / 2 + 0.01, g); bue.rotation.x = Math.PI / 2; bue.rotation.y = Math.PI / 2;
  [-0.56, 0.56].forEach(x => mesh(avrundetBoks(0.12, 1.1, 0.1, 0.02, 1), MAT.hvitTrim, x, 0.16 + 0.55, Dd / 2 + 0.05, g));
  const sk = skiltTekst('Rebus', 1.1); sk.position.set(0, 0.16 + H + 0.42, Dd / 2 + 0.06); g.add(sk);
  mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.26, 10), fm(0xc8683a, 0.9), 1.0, 0.13, Dd / 2 + 0.45, g);   /* blomsterpotte */
  [[0xf2c230, 0], [0xf08a24, 2.1], [0xffffff, 4.2]].forEach(([f, a]) => mesh(new THREE.SphereGeometry(0.1, 8, 6), fm(f, 0.7), 1.0 + Math.cos(a) * 0.1, 0.36, Dd / 2 + 0.45 + Math.sin(a) * 0.1, g));
  bake(g); return g;
}
function synkRevehus() {
  if (revehus || typeof hoyde !== 'function') return;
  revehus = lagRevehus(); revehus.position.set(REV_HUS[0], hoyde(REV_HUS[0], REV_HUS[1]), REV_HUS[1]); revehus.rotation.y = Math.PI / 2; revehus.userData.revehus = true; scene.add(revehus); eierAv(revehus); klikkbar(revehus);
}
/* 0.24.0 (Even 8.11 og 17.11): gårdshunden Syltetøy. Stor, gul og snill. Hun kommer på nivå 20, bor i hundehuset og følger roboten. Bare til pynt */
let hund = null, hundSpor = [], hundSitt = 0, hundHopp = 0;
/* 0.25.0 (Even 17.11: «ekstra gøy»): Syltetøy har fått jobb. Av og til snuser hun seg fram til noe som er gravd ned, graver, og venter ved en liten jordhaug til du trykker på den.
   Trykker du på henne, kaster roboten en pinne som hun henter. Skatten er liten (5–15 mynter eller 2 frø), kan ikke kjøpes, og blir liggende til du henter den. Tallene er forslag */
const HUND_SKATT = {pause: [150, 240], mynter: [5, 15], fro: 2, froSjanse: 0.3};
let hundJobb = null, hundNeste = 0, hundHaug = null, hundPinne = null;
function hundLedigPunkt(avstand) { for (let i = 0; i < 24; i++) { const a = Math.random() * 6.28, r = avstand * (0.6 + Math.random() * 0.6), x = robot.position.x + Math.cos(a) * r, z = robot.position.z + Math.sin(a) * r;
    let v = null;   /* stedet må kunne nås til fots. Det trenger ikke være ledig byggeplass */ try { v = finnVei({x: hund.position.x, z: hund.position.z}, [x - 0.3, x + 0.3, z - 0.3, z + 0.3], 0.6); } catch (e) {}
    if (!v) try { v = finnVei({x: robot.position.x, z: robot.position.z}, [x - 0.3, x + 0.3, z - 0.3, z + 0.3], 0.6); } catch (e) {}   /* står hun selv inntil noe, går hun via roboten */
    if (!v) continue; const vei = v.map(q => [q.x, q.z]), fra = vei.length ? vei[vei.length - 1] : [hund.position.x, hund.position.z], d = Math.hypot(x - fra[0], z - fra[1]) || 1;
    vei.push([x - (x - fra[0]) / d * 0.9, z - (z - fra[1]) / d * 0.9]); return {x, z, vei}; } return null; }   /* hun stopper 0,9 m før stedet, så haugen eller pinnen ligger foran henne */
function hundStartGrav() { const m = hundLedigPunkt(6); if (!m) { hundNeste = performance.now() + 20000; return; } hundJobb = {type: 'grav', fase: 'gaar', vei: m.vei, x: m.x, z: m.z, t: 0}; }
function hundStartPinne() {
  const m = hundLedigPunkt(7); if (!m) { hundTrykkHopp(); return; }
  if (!hundPinne) { hundPinne = mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.7, 6), fm(0x8a5a36, 0.9), 0, 0, 0, scene); hundPinne.rotation.z = Math.PI / 2; }
  hundPinne.visible = true; hund.userData.hode.remove(hundPinne); scene.add(hundPinne);
  hundJobb = {type: 'pinne', fase: 'kast', vei: m.vei, x: m.x, z: m.z, t: 0, fra: [robot.position.x, robot.position.z]}; melding('🐶 Hent pinnen, Syltetøy!', 2200);
}
function hundTrykkHopp() { hundHopp = 0.5; if (typeof visHjerte === 'function') visHjerte(hund.position.clone().setY(hund.position.y + 1.6)); }
function hundLagHaug(x, z) {
  const g = new THREE.Group(); mesh(new THREE.SphereGeometry(0.42, 12, 8), fm(0x6b4a2e, 1), 0, 0, 0, g).scale.set(1.2, 0.45, 1.2); [[0.3, 0.1], [-0.25, 0.25], [0.05, -0.32]].forEach(([dx, dz]) => mesh(new THREE.SphereGeometry(0.12, 8, 6), fm(0x7d5836, 1), dx, 0.06, dz, g));
  g.position.set(x, Math.max(hoyde(x, z), window.akerY ? window.akerY(x, z) : 0), z); g.userData.hundHaug = true; scene.add(g); eierAv(g); klikkbar(g); const ik = lagIkon(1.5); g.add(ik); settIkon(ik, '✨'); return g;
}
function hundHentSkatt() {
  if (!hundHaug) return; const pos = hundHaug.position.clone().setY(hundHaug.position.y + 1.2); let tekst;
  const avl = Object.keys(D.avlinger).filter(a => D.avlinger[a].nivaa <= s.nivaa);
  if (Math.random() < HUND_SKATT.froSjanse && L.plass(s, 'silo') >= HUND_SKATT.fro) { const a = avl[Math.floor(Math.random() * avl.length)]; s.lager[a] = (s.lager[a] || 0) + HUND_SKATT.fro; tekst = '+' + HUND_SKATT.fro + ' ' + ikon(a); }
  else { const m = HUND_SKATT.mynter[0] + Math.floor(Math.random() * (HUND_SKATT.mynter[1] - HUND_SKATT.mynter[0] + 1)); s.mynter += m; tekst = '+' + m + ' 🪙'; }
  flyt(tekst, pos); const i = klikkbare.indexOf(hundHaug); if (i >= 0) klikkbare.splice(i, 1); scene.remove(hundHaug); hundHaug = null; hundJobb = null; hundNeste = performance.now() + (HUND_SKATT.pause[0] + Math.random() * (HUND_SKATT.pause[1] - HUND_SKATT.pause[0])) * 1000;
  hundTrykkHopp(); melding('🐶 Flink bisk! Syltetøy fant noe til deg.', 2600); lagre(); synk();
}
/* 0.32.0 Epletreet (Even 18.11): står for alltid. De røde eplene vises når de er modne, og blir borte når de er plukket */
function lagEpletre() {
  const g = new THREE.Group(), blad = fm(0x5fae3e, 0.9), blad2 = fm(0x4a9634, 0.9);
  mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.9, 10), MAT.brunPlank, 0, 0.95, 0, g);
  [[0, 2.7, 0, 1.25, blad], [0.75, 2.4, 0.25, 0.85, blad2], [-0.7, 2.45, -0.2, 0.9, blad2], [0.1, 3.4, -0.1, 0.8, blad], [-0.1, 2.5, 0.75, 0.8, blad]].forEach(([x, y, z, r, m]) => mesh(new THREE.SphereGeometry(r, 14, 10), m, x, y, z, g));
  const ring = new THREE.CircleGeometry(1.2, 20); ring.rotateX(-Math.PI / 2); mesh(ring, fm(0x7a5a38, 1), 0, 0.03, 0, g, false).receiveShadow = true;
  bake(g);
  const epler = new THREE.Group(), rod = fm(0xd9382e, 0.45);
  for (let k = 0; k < 12; k++) { const a = k * 2.4, hoy = k % 3, r = hoy === 2 ? 1.0 : hoy === 1 ? 1.5 : 1.62; mesh(new THREE.SphereGeometry(0.2, 10, 8), rod, Math.cos(a) * r, hoy === 2 ? 3.45 : hoy === 1 ? 2.85 : 2.2, Math.sin(a) * r, epler); }   /* utenpå krona, så de synes fra alle kanter */
  epler.visible = false; g.add(epler); g.userData.epler = epler; return g;
}
function lagBlabaerbusk() {   /* 0.41.0: en rund, grønn busk på et lite jordbed. Blåbærene synes når de er modne */
  const g = new THREE.Group(), blad = fm(0x3f8f3a, 0.9), blad2 = fm(0x56a646, 0.9);
  const ring = new THREE.CircleGeometry(1.05, 20); ring.rotateX(-Math.PI / 2); mesh(ring, fm(0x7a5a38, 1), 0, 0.03, 0, g, false).receiveShadow = true;
  [[0, 0.75, 0, 0.8, blad], [0.55, 0.6, 0.2, 0.55, blad2], [-0.5, 0.62, -0.15, 0.58, blad2], [0.1, 1.2, -0.1, 0.55, blad], [-0.2, 0.6, 0.55, 0.5, blad2], [0.3, 0.55, -0.55, 0.5, blad]].forEach(([x, y, z, r, m]) => mesh(new THREE.SphereGeometry(r, 14, 10), m, x, y, z, g));
  bake(g);
  const baer = new THREE.Group(), bla = fm(0x3b4fae, 0.35);
  for (let k = 0; k < 26; k++) { const a = k * 2.39, y = 0.45 + (k % 5) * 0.19, r = 0.95 - Math.abs(y - 0.8) * 0.5; mesh(new THREE.SphereGeometry(0.09, 8, 6), bla, Math.cos(a) * r, y, Math.sin(a) * r, baer); }
  baer.visible = false; g.add(baer); g.userData.epler = baer; return g;
}
function synkEpletre() { const t = naa(); for (const b of ['epletre', 'bikube', 'blabaerbusk']) { const u = ting.get(b), sb = s.bygg[b]; if (u && sb && u.gruppe.userData.epler) u.gruppe.userData.epler.visible = !!sb.eid && sb.ko.some(j => t >= j.slutt); } }
/* 0.33.0 Bikuben (Even 18.11): gul bikube av halm på en liten benk, med bier som surrer rundt. Honningkrukka vises når honningen er klar */
function lagBikube() {
  const g = new THREE.Group(), halm = fm(0xe9b93f, 0.95), halm2 = fm(0xd9a32c, 0.95), tre = MAT.brunPlank;
  mesh(avrundetBoks(1.5, 0.12, 1.1, 0.03, 1), tre, 0, 0.62, 0, g); [[-0.6, -0.4], [0.6, -0.4], [-0.6, 0.4], [0.6, 0.4]].forEach(([x, z]) => mesh(avrundetBoks(0.12, 0.6, 0.12, 0.02, 1), tre, x, 0.3, z, g));
  [[0.52, 0.86], [0.5, 1.06], [0.45, 1.26], [0.37, 1.45], [0.26, 1.62], [0.13, 1.76]].forEach(([r, y], i) => mesh(new THREE.TorusGeometry(r, 0.115, 8, 20), i % 2 ? halm2 : halm, -0.15, y, 0, g).rotation.x = Math.PI / 2);
  mesh(new THREE.SphereGeometry(0.42, 14, 10), halm2, -0.15, 1.15, 0, g).scale.set(1, 1.5, 1);
  mesh(new THREE.CircleGeometry(0.12, 12), fm(0x2e2a28, 0.9), -0.15, 0.95, 0.63, g, false);   /* flygehullet */
  [[0.9, 0.9, 0xf06aa8], [1.05, 0.5, 0xffd23f], [-1.0, 0.8, 0xffffff]].forEach(([x, z, c]) => { mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 5), fm(0x4a9634, 0.9), x, 0.2, z, g); mesh(new THREE.SphereGeometry(0.1, 8, 6), fm(c, 0.6), x, 0.44, z, g); });
  bake(g);
  const krukke = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.3, 12), fm(0xf2a81d, 0.3), 0.5, 0.83, 0.25, krukke); mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 12), fm(0xf3eee3, 0.6), 0.5, 1.0, 0.25, krukke);
  krukke.visible = false; g.add(krukke); g.userData.epler = krukke;
  const bier = []; for (let k = 0; k < 6; k++) { const bie = new THREE.Group(); mesh(new THREE.SphereGeometry(0.055, 8, 6), fm(0xffd23f, 0.5), 0, 0, 0, bie).scale.set(1.4, 1, 1); mesh(new THREE.SphereGeometry(0.04, 6, 5), fm(0x2e2a28, 0.6), 0.06, 0, 0, bie); g.add(bie); bier.push(bie); }
  g.userData.bier = bier; return g;
}
function oppdaterBier(t) { const u = ting.get('bikube'); if (!u || !u.gruppe.userData.bier || !u.gruppe.visible) return;
  u.gruppe.userData.bier.forEach((bie, k) => { const a = t * (1.3 + k * 0.23) + k * 1.9, r = 0.75 + 0.3 * Math.sin(t * 0.7 + k); bie.position.set(-0.15 + Math.cos(a) * r, 1.3 + 0.45 * Math.sin(t * 1.9 + k * 2.1), Math.sin(a) * r); bie.rotation.y = -a - Math.PI / 2; }); }
function lagHundehus() {
  const g = new THREE.Group(), W = 1.9, H = 1.1, Dd = 1.8;
  mesh(avrundetBoks(W + 0.25, 0.12, Dd + 0.25, 0.04, 1), fm(0xb9b0a2, 0.9), 0, 0.06, 0, g);
  mesh(teksturUV(new THREE.BoxGeometry(W, H, Dd), 1, 0.6), MAT.rodPlank, 0, 0.12 + H / 2, 0, g);
  tak(g, W + 0.2, Dd, 0.12 + H, 0.8, MAT.tak);
  mesh(new THREE.BoxGeometry(0.8, 0.7, 0.08), fm(0x2e2118, 0.95), 0, 0.12 + 0.35, Dd / 2 + 0.01, g);
  const bue = mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.08, 16, 1, false, 0, Math.PI), fm(0x2e2118, 0.95), 0, 0.12 + 0.7, Dd / 2 + 0.01, g); bue.rotation.x = Math.PI / 2; bue.rotation.y = Math.PI / 2;
  const sk = skiltTekst('Syltetøy', 1.3); sk.position.set(0, 0.12 + H + 0.33, Dd / 2 + 0.06); g.add(sk);
  mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.12, 14), fm(0x3f8fd6, 0.6), 0.95, 0.06, Dd / 2 + 0.5, g); mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 14), fm(0x8a5a36, 0.9), 0.95, 0.12, Dd / 2 + 0.5, g);   /* matskål */
  bake(g); return g;
}
function lagHund() {
  const g = new THREE.Group(), K = new THREE.Group(); g.add(K);
  const gul = fm(0xedb84a, 0.75), lys = fm(0xf8dc93, 0.75), mork = fm(0xc98a2c, 0.75), svart = fm(0x2a2320, 0.5);
  mesh(new THREE.SphereGeometry(0.42, 20, 14), gul, 0, 0.72, 0, K).scale.set(1.55, 0.95, 0.95);
  mesh(new THREE.SphereGeometry(0.3, 14, 10), lys, 0.42, 0.62, 0, K).scale.set(0.9, 1.0, 0.8);   /* lyst bryst */
  const bein2 = [[0.42, 0.2], [0.42, -0.2], [-0.42, 0.2], [-0.42, -0.2]].map(([x, z]) => { const b = new THREE.Group(); b.position.set(x, 0.55, z); K.add(b); mesh(new THREE.CylinderGeometry(0.1, 0.085, 0.55, 10), gul, 0, -0.26, 0, b); mesh(new THREE.SphereGeometry(0.11, 10, 8), lys, 0.03, -0.52, 0, b).scale.set(1.25, 0.6, 1); return b; });
  const hode = new THREE.Group(); hode.position.set(0.72, 1.05, 0); K.add(hode);
  mesh(new THREE.SphereGeometry(0.33, 18, 14), gul, 0, 0, 0, hode);
  mesh(avrundetBoks(0.34, 0.22, 0.26, 0.08, 2), lys, 0.3, -0.08, 0, hode); mesh(new THREE.SphereGeometry(0.07, 10, 8), svart, 0.47, -0.02, 0, hode);
  mesh(new THREE.SphereGeometry(0.055, 8, 6), fm(0xe86a7a, 0.6), 0.36, -0.2, 0, hode).scale.set(1, 0.5, 1.2);   /* tunge */
  [0.14, -0.14].forEach(z => { mesh(new THREE.SphereGeometry(0.055, 10, 8), svart, 0.26, 0.09, z, hode); mesh(new THREE.SphereGeometry(0.018, 6, 5), fm(0xffffff, 0.3), 0.3, 0.11, z, hode); });
  const orer = [1, -1].map(sd => { const o = new THREE.Group(); o.position.set(-0.02, 0.2, sd * 0.27); hode.add(o); mesh(new THREE.SphereGeometry(0.16, 10, 8), mork, 0, -0.14, sd * 0.03, o).scale.set(0.7, 1.35, 0.4); return o; });
  mesh(new THREE.TorusGeometry(0.25, 0.045, 8, 18), fm(0xd9362b, 0.6), 0.52, 0.86, 0, K).rotation.y = Math.PI / 2;   /* rødt halsbånd */
  mesh(new THREE.SphereGeometry(0.06, 8, 6), fm(0xf2c230, 0.4), 0.6, 0.62, 0, K);
  const hale = new THREE.Group(); hale.position.set(-0.6, 0.9, 0); K.add(hale); const hm = mesh(new THREE.ConeGeometry(0.11, 0.6, 10), gul, -0.16, 0.2, 0, hale); hm.rotation.z = 0.7;
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
  g.userData = {K, bein: bein2, hode, orer, hale, fase: 0, hund: true}; g.scale.setScalar(1.05); return g;
}
function synkHund() {
  const skal = s.nivaa >= D.hund.nivaa;
  let hh = ting.get('hundehus');
  if (skal && !hh) { const g = lagHundehus(); scene.add(g); eierAv(g); klikkbar(g); hh = {type: 'hundehus', id: 'hundehus', gruppe: g, fot: FOT.hundehus, hoyde: 2.4}; ting.set('hundehus', hh); }
  if (hh) { hh.gruppe.visible = skal; if (skal) { if (s.plasser.hundehus && !hh.plassert && !erLedig(hh, s.plasser.hundehus.x, s.plasser.hundehus.z, 0)) delete s.plasser.hundehus;
    const ph = s.plasser.hundehus || (() => { const p = finnLedigPlass(hh, ...STANDARD.hundehus) || STANDARD.hundehus; return (s.plasser.hundehus = {x: p[0], z: p[1], r: 0}); })(); plasser(hh, ph.x, ph.z, ph.r || 0); } }
  if (skal && !hund) { hund = lagHund(); scene.add(hund); eierAv(hund); klikkbar(hund); const p = hh ? [hh.x + 1.6, hh.z + 1.2] : [0, 0]; hund.position.set(p[0], 0, p[1]); hundSpor = []; }
  if (hund) hund.visible = skal;
}
function oppdaterHund(dt, t) {
  if (!hund || !hund.visible || typeof robot === 'undefined' || !robot) return;
  const u = hund.userData, p = hund.position, rp = robot.position, siste = hundSpor[hundSpor.length - 1];
  if (!siste || Math.hypot(rp.x - siste[0], rp.z - siste[1]) > 0.3) hundSpor.push([rp.x, rp.z]);   /* hunden går i robotens spor, så hun går utenom det roboten går utenom */
  if (Math.hypot(rp.x - p.x, rp.z - p.z) > 28 || hundSpor.length > 160) { p.x = rp.x - 1.2; p.z = rp.z - 0.6; hundSpor = []; }
  let gaar = false, graver = 0;
  if (!hundNeste) hundNeste = performance.now() + 45000;   /* første skatt litt etter at hun har kommet */
  if (!hundJobb && !hundHaug && performance.now() > hundNeste && hundSpor.length <= 5) hundStartGrav();
  if (hundJobb) { const J = hundJobb; hundSpor = [];
    if (J.fase === 'kast') { J.t += dt / 0.9; const k = Math.min(1, J.t); hundPinne.position.set(J.fra[0] + (J.x - J.fra[0]) * k, 1.4 + Math.sin(k * Math.PI) * 2.2 - k * 1.3, J.fra[1] + (J.z - J.fra[1]) * k); hundPinne.rotation.y += dt * 12; if (k >= 1) { hundPinne.position.y = Math.max(hoyde(J.x, J.z), 0) + 0.06; J.fase = 'gaar'; } }
    if (J.fase === 'gaar' || J.fase === 'hjem') { const m = J.vei[0];
      if (!m) { if (J.type === 'grav') { J.fase = 'graver'; J.t = 0; } else if (J.fase === 'gaar') { scene.remove(hundPinne); u.hode.add(hundPinne); hundPinne.position.set(0.42, -0.14, 0); hundPinne.rotation.set(Math.PI / 2, 0, 0); let v = null; try { v = finnVei({x: p.x, z: p.z}, [rp.x - 0.4, rp.x + 0.4, rp.z - 0.4, rp.z + 0.4], 1.4); } catch (e) {} J.vei = v ? v.map(q => [q.x, q.z]) : []; J.fase = 'hjem'; }
        else { hundPinne.visible = false; hundJobb = null; hundTrykkHopp(); } }
      else { const dx = m[0] - p.x, dz = m[1] - p.z, d = Math.hypot(dx, dz), steg = dt * 5.5; if (d <= steg) { p.x = m[0]; p.z = m[1]; J.vei.shift(); } else { p.x += dx / d * steg; p.z += dz / d * steg; hund.rotation.y = snuMot(hund.rotation.y, Math.atan2(-dz, dx), dt * 9); } gaar = true; } }
    else if (J.fase === 'graver') { J.t += dt; graver = 1; if (J.t > 2.6) { hundHaug = hundLagHaug(J.x, J.z); J.fase = 'venter'; melding('🐶 Syltetøy har funnet noe! Trykk på jordhaugen.', 3200); } }
  }
  else {   /* 0.25.1 (Even 17.11: «Syltetøy glitcher»): jevn fart etter hvor langt bak hun er, i stedet for å rykke fra punkt til punkt og stoppe mellom hvert */
    const ekstra = hundSpor.length - 5, maal = ekstra > 0 ? Math.min(7, 0.8 + ekstra * 1.3) : 0; u.fart = (u.fart || 0) + (maal - (u.fart || 0)) * Math.min(1, dt * 5);
    if (u.fart > 0.2 && hundSpor.length > 4) { let igjen = u.fart * dt; const x0 = p.x, z0 = p.z;
      while (igjen > 0 && hundSpor.length > 4) { const m = hundSpor[0], dx = m[0] - p.x, dz = m[1] - p.z, d = Math.hypot(dx, dz); if (d <= igjen) { p.x = m[0]; p.z = m[1]; hundSpor.shift(); igjen -= d; } else { p.x += dx / d * igjen; p.z += dz / d * igjen; igjen = 0; } }
      const ddx = p.x - x0, ddz = p.z - z0; if (Math.hypot(ddx, ddz) > 1e-4) hund.rotation.y = snuMot(hund.rotation.y, Math.atan2(-ddz, ddx), dt * 6); gaar = true; }
    else { u.fart = 0; const dx = rp.x - p.x, dz = rp.z - p.z; if (Math.hypot(dx, dz) > 0.5) hund.rotation.y = snuMot(hund.rotation.y, Math.atan2(-dz, dx), dt * 2.5); } }
  u.gaarT = gaar ? 0.3 : Math.max(0, (u.gaarT || 0) - dt); gaar = u.gaarT > 0;   /* beina stopper ikke og starter ikke for hvert lille opphold */
  hundSitt = gaar || graver ? 0 : hundSitt + dt; const sitt = THREE.MathUtils.smoothstep(hundSitt, 1.2, 1.8);
  u.fase += dt * (gaar ? 13 : 0); const sv = gaar ? Math.sin(u.fase) * 0.55 : 0;
  u.bein[0].rotation.z = sv; u.bein[3].rotation.z = sv; u.bein[1].rotation.z = -sv; u.bein[2].rotation.z = -sv;
  if (graver) { const gs = Math.sin(t * 22) * 0.7; u.bein[0].rotation.z = 0.5 + gs; u.bein[1].rotation.z = 0.5 - gs; }   /* graver med forbeina */
  u.bein[2].rotation.z += sitt * 1.2; u.bein[3].rotation.z += sitt * 1.2;
  u.K.rotation.z = graver ? -0.3 : sitt * 0.42; u.K.position.y = (gaar ? Math.abs(Math.sin(u.fase)) * 0.05 : 0) - sitt * 0.16;
  u.hale.rotation.y = Math.sin(t * (gaar ? 9 : 13)) * (gaar ? 0.35 : 0.7); u.hode.rotation.z = Math.sin(t * 1.3) * 0.06 - sitt * 0.3; u.orer.forEach((o, i) => { o.rotation.x = (i ? -1 : 1) * (0.1 + Math.abs(Math.sin(u.fase)) * 0.25); });
  const bakke = Math.max(typeof hoyde === 'function' ? hoyde(p.x, p.z) : 0, window.akerY ? window.akerY(p.x, p.z) : 0); u.bakke = u.bakke === undefined ? bakke : u.bakke + (bakke - u.bakke) * Math.min(1, dt * 10);   /* mykt opp på åkerkanten, som roboten */
  p.y = u.bakke + (hundHopp > 0 ? Math.sin((0.5 - (hundHopp = Math.max(0, hundHopp - dt))) / 0.5 * Math.PI) * 0.5 : 0);
}
function hundTrykk() { if (hundJobb && hundJobb.fase === 'venter') { hundHentSkatt(); return; } if (hundJobb) { hundTrykkHopp(); return; } hundStartPinne(); }
const revInne = () => !!rev && revSted === 'hjem' && !revGang && s.oppl.steg >= OPPL.length && performance.now() > revUteTil;
const REV_FART = 1.2, REV_TAKT = 1.3; window.revOpptatt = () => !!revGang;
let revSted = 'hjem', revGang = null, revFlate = null, revY = 0.044, revKlar = false, revHjemEtter = 0;
function revVei() { const v = [[stiX(4.6), 4.6]]; for (let z = 6; z <= VEI_Z - 1.2; z += 1.4) v.push([stiX(z), z]); v.push([stiX(VEI_Z - 1.2), VEI_Z - 1.2], [-14.6, VEI_Z - 1.2], [-13.2, VEI_Z + 1.3], [-7.6, VEI_Z + 1.3], [-6.3, VEI_Z - 1.2], [-5.5, 10.2]);
  /* 0.17.1 (Even 16.11: «Rebus går gjennom byggene»): inne på gården går han samme vei som roboten ville gått, utenom bygg og åkerkanter. Står noe på plassen hans, stopper han ved siden av */
  let inn = null; try { inn = finnVei({x: -5.5, z: 10.2}, [REV_GARD[0] - 0.3, REV_GARD[0] + 0.3, REV_GARD[1] - 0.3, REV_GARD[1] + 0.3], 0.8); } catch (e) {}
  if (inn && inn.length) inn.forEach(q => v.push([q.x, q.z])); else if (inn === null) v.push([-5.5, 8.6]); else v.push(REV_GARD);
  return v; }   /* 0.15.2 (Even 15.11): ytterst på veien, så han ikke går gjennom bilen til Blomst */
function revGaa(hjem, straks) {
  if (!rev) return; const v = revVei(), hus = s.oppl.steg >= OPPL.length; if (hjem) { v.reverse().push(REV_HJEM); if (hus) v.push(REV_HUS); } else { v.unshift(REV_HJEM); if (hus && revInne()) v.unshift(REV_HUS); }   /* 0.23.0: ut av og inn i huset */
  if (straks || matchMedia('(prefers-reduced-motion: reduce)').matches) { revSett(...v[v.length - 1]); revSted = hjem ? 'hjem' : 'gard'; revGang = null; rev.rotation.y = hjem ? Math.PI / 2 + 0.35 : Math.PI / 4; return; }
  const p = rev.position; let i = 0, best = 1e9; v.forEach((q, j) => { const d = Math.hypot(q[0] - p.x, q[1] - p.z); if (d < best) { best = d; i = j; } });   /* fra nærmeste punkt, også om han snur midt i */
  revGang = {vei: v, i: Math.min(i + 1, v.length - 1), hjem, tid: 0}; revSted = 'gaar'; revSpill('Walking'); if (revAktiv) revAktiv.timeScale = REV_TAKT;
}
function revSett(x, z) { rev.position.set(x, hoyde(x, z) + revY, z); if (!revFlate) revFlate = scene.children.find(o => o.userData.eier === rev && o.geometry && o.geometry.type === 'CylinderGeometry'); if (revFlate) revFlate.position.set(x, rev.position.y + 1.1, z); }
function oppdaterRev(dt, t) {
  synkRevehus(); synkSnomann(); if (!rev) return;
  if (vinterSno()) { rev.visible = false; if (revIkon && revIkon.visible && snoG) revIkon.position.set(snoG.position.x, snoG.position.y + 3.3 + Math.sin(t * 3) * 0.12, snoG.position.z); return; }   /* 0.38.0: i desember er det snømannen som har gåtene */
  { const inne = revInne(); if (rev.visible === inne) { rev.visible = !inne; if (inne) revSett(...REV_HUS); else if (!revGang) { revSett(...REV_HJEM); rev.rotation.y = Math.PI / 2 + 0.35; } } }
  if (revGang) { const m = revGang.vei[revGang.i], dx = m[0] - rev.position.x, dz = m[1] - rev.position.z, d = Math.hypot(dx, dz), steg = dt * REV_FART * Math.min(1, 0.35 + revGang.tid++ * 0.05);
    if (d <= steg) { revSett(m[0], m[1]); if (++revGang.i >= revGang.vei.length) { revSted = revGang.hjem ? 'hjem' : 'gard'; revGang = null; rev.rotation.y = revSted === 'hjem' ? Math.PI / 2 + 0.35 : Math.PI / 4; revSpill('Idle'); if (revSted === 'gard') { revSpill('Wave', false); setTimeout(() => { if (!revGang) revSpill('Idle'); }, 2200); } } }
    else { revSett(rev.position.x + dx / d * steg, rev.position.z + dz / d * steg); rev.rotation.y = snuMot(rev.rotation.y, Math.atan2(dx, dz), dt * 5); } }
  if (revIkon && revIkon.visible) revIkon.position.set(rev.position.x, rev.position.y + 2.9 + Math.sin(t * 3) * 0.12, rev.position.z);
}
function visGate() {
  const sn = vinterSno();
  if (!revGang && !sn) { revSpill('Wave', false); setTimeout(() => { if (!revGang) revSpill('Idle'); }, 2200); }
  aapneHandling(null, sn ? '⛄ Snømannens vintergåte' : '🦊 Rebus\' gåte', () => {
    const t = naa(), g = L.harGate(s, t);
    if (!g) return `<p>${sn ? 'God jul, nabo! Jeg fryser fast i en ny vintergåte.' : 'Takk for sist, nabo! Jeg tenker på en ny gåte.'} Kom tilbake om <b data-slutt="${s.rebus.neste}">${fmtTid(s.rebus.neste - t)}</b>. ${sn ? '⛄' : '🦊'}</p><p style="font-size:15px">Du har løst ${s.rebus.loste} ${s.rebus.loste === 1 ? 'gåte' : 'gåter'}.</p>`;
    /* 0.11.2 (Ivar 13.11: «feil svaralternativ»): det riktige svaret er alltid med, sammen med fem andre ting spilleren kjenner, i fast tilfeldig rekkefølge */
    const l = L.gateLonn(g); let f = [...(g + s.rebus.loste)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); const rnd2 = () => (f = (Math.imul(f, 1103515245) + 12345) >>> 0) / 4294967296;
    const andre = Object.keys(D.gater).filter(v => v !== g && D.nivaaFor(v) <= s.nivaa).map(v => [v, rnd2()]).sort((a, b) => a[1] - b[1]).map(a => a[0]).slice(0, 5);   /* 0.15.11 (QA 15.11): tilfeldige feilsvar, så svaret ikke skiller seg ut som det eneste du ikke har */
    const har = [g, ...andre].map(v => [v, rnd2()]).sort((a, b) => a[1] - b[1]).map(a => a[0]);
    return `<p style="font-size:19px;line-height:1.35"><b>${D.gater[g]}</b></p>
      <p style="font-size:15px">Si svaret, så får du <b>${l.mynter} 🪙</b> og <b>${l.xp} XP</b>.</p>
      ${har.length ? `<div class="knapper" style="flex-wrap:wrap">${har.map(v => `<button class="knapp lys" data-g="svar" data-v="${v}" aria-label="Svar ${navn(v)}">${ikon(v)} ${navn(v)}</button>`).join('')}</div>` : ''}
      <div class="knapper"><button class="knapp lys" data-g="nyGate">🔄 En annen gåte</button></div>`;
  });
}
function synk(alt) {
  synkGate(); synkGaver(); synkBilknapp(); synkMusikknapp(); synkBildeknapp(); L.selvStart(s, naa()); synkEpletre(); synkBrygge();
  const t = naa();
  for (const f of s.akre) { const u = ting.get(f.id); if (!u) continue; const st = akerStadie(f, t); if (st !== u.stadie || alt) { u.stadie = st; u.plante.visible = !!st; if (st) u.plante.geometry = PROTO[st]; } }
  const honer = s.dyr.hone || []; let klare = 0, sultne = 0;
  honer.forEach((d, i) => { const st = L.dyrStatus(d, t); if (st === 'klar') klare++; if (st === 'sulten') sultne++; if (eggMesh[i]) eggMesh[i].visible = st === 'klar'; });
  const h = ting.get('honsehus'); if (h) settIkon(h.ikon, klare ? '🥚' : sultne ? '🍽️' : null);
  for (const b of I_SPILLET.bygg) { const u = ting.get(b), sb = s.bygg[b]; if (!u || !sb) continue;
    if (!sb.eid) { settIkon(u.ikon, s.mynter >= D.bygg[b].pris ? '🔨' : null); continue; }
    if (D.bygg[b].dyr) { const l = s.dyr[D.bygg[b].dyr] || []; settIkon(u.ikon, l.some(d => L.dyrStatus(d, t) === 'klar') ? ikon(D.dyr[D.bygg[b].dyr].produkt) : l.some(d => d.slutt === null) ? '🍽️' : null); continue; }
    const klar = sb.ko.find(j => t >= j.slutt); settIkon(u.ikon, klar ? ikon(klar.vare) : sb.ko.length ? '⏳' : null); }
  const si = ting.get('silo'); if (si) settIkon(si.ikon, L.plass(s, 'silo') < 4 ? '⚠️' : null);
  const ot = ting.get('oppd'); if (ot) settIkon(ot.ikon, s.oppd.liste.some((o, i) => L.oppdKlar(s, i)) ? '✅' : null);   /* 0.44.0 */
  if (varebilT && bilKo.fase === 0) settIkon(varebilT.ikon, arrNaa && s.lager[D.arr[arrNaa].vare] > 0 ? D.arr[arrNaa].ikon : null);
  synkDyrehatter(); if (arrNy && startet && !pauset) { arrNy = false; const A = D.arr[arrNaa]; if (A) melding(`${A.ikon} ${A.navn} har startet! Trykk på varebilen for å se hva du kan vinne.`, 5200); }
  const tv = ting.get('tavle'); if (tv) { const kan = s.best.liste.some((o, i) => L.kanLevere(s, i)); settIkon(tv.ikon, kan ? '🚚' : s.best.liste.some((o, i) => L.boerByttes(s, i, t)) ? '🔄' : null); $('tavleKnapp').classList.toggle('klar', kan); }
  { const skjul = s.nivaa < D.bestillinger.nivaa; if ($('tavleKnapp').hidden !== skjul) { $('tavleKnapp').hidden = skjul; layoutHud(); } }
  const m = ting.get('marked'); if (m) settIkon(m.ikon, L.plass(s, 'silo') < 4 || L.plass(s, 'lave') < 4 ? '🪙' : null);
  oppdaterHud();
}
const ikonListe = () => [...ting.values()].filter(u => u.ikon && u.ikon.visible);

/* ======================= HUD ======================= */
// Toppfeltet får den plassen knappene til høyre ikke bruker. Revens tips og meldinger legger seg under begge (0.9.0: en knapp til på nivå 4).
let hudBunn = 0;
function layoutHud() { const h = $('hoyre'), hud = $('hud'); if (h.hidden) return;
  const hb = h.getBoundingClientRect(), smal = innerWidth - hb.width - 28 < 170;   /* på smale skjermer legger toppfeltet seg under knappene */
  hud.style.top = smal ? Math.round(hb.bottom + 6) + 'px' : ''; hud.style.maxWidth = smal ? 'calc(100vw - 20px)' : `calc(100vw - ${Math.ceil(hb.width) + 28}px)`;
  hudBunn = Math.round(Math.max(hud.getBoundingClientRect().bottom, h.getBoundingClientRect().bottom) + 8);
  $('revTips').style.top = matchMedia('(max-height:560px)').matches ? '' : hudBunn + 'px'; }
addEventListener('resize', layoutHud);
let visteMynter = null;
function oppdaterHud() {
  $('nivaa').textContent = s.nivaa;
  const maks = s.nivaa >= D.maksNivaa, beh = maks ? 1 : D.xpNeste[s.nivaa];
  $('xpFyll').style.width = (maks ? 100 : Math.min(100, s.xp / beh * 100)) + '%';
  $('xpTekst').textContent = maks ? 'Maks nivå i denne versjonen' : `${Math.floor(s.xp)}/${beh} XP`;
  $('xpBar').setAttribute('aria-valuemax', beh); $('xpBar').setAttribute('aria-valuenow', Math.floor(s.xp));
  if (visteMynter !== null && visteMynter !== s.mynter) { const p = $('pMynter'); p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump'); }
  visteMynter = s.mynter; $('mynter').textContent = s.mynter;
}
var meldingVent = [], meldingKo = null;
function spillKo(ko) { if (ko !== meldingKo) return; if (pauset) { meldingVent.push(...ko); meldingKo = null; return; }   /* 0.39.4 (QA 22.11): neste melding vises først når den forrige er ferdig */
  const n = ko.shift(); if (!n) { meldingKo = null; return; } const ms = Math.min(n[1], 3500); melding.fraKo = true; melding(n[0], ms); melding.fraKo = false; setTimeout(() => spillKo(ko), ms + 200); }
function melding(tekst, ms = 2600) { if (pauset) { meldingVent.push([tekst, ms]); return; }   /* 0.39.2 (QA 21.11): meldinger venter til pausen er over */
  if (meldingKo && !melding.fraKo) { meldingKo.push([tekst, ms]); if (meldingKo.length > 3) meldingKo.splice(0, meldingKo.length - 3); return; }   /* 0.45.2 (QA 2.12): høyst tre i kø */   /* 0.39.4: nye meldinger stiller seg bak køen */
  const m = $('melding'); m.textContent = tekst; const rt = $('revTips'), rr = rt ? rt.getBoundingClientRect() : null; m.style.top = rr && rr.height > 0 && rr.top < innerHeight / 2 ? Math.round(rr.bottom + 6) + 'px' : hudBunn ? hudBunn + 'px' : '';   /* 0.8.15: meldingen legger seg under revens tips, ikke oppå */ m.classList.add('vis'); clearTimeout(melding.t); melding.t = setTimeout(() => m.classList.remove('vis'), ms); }
const _p = new THREE.Vector3();
function flyt(tekst, pos, forsink = 0) {
  if (!pos) return;   /* QA 10.11 (K1): uten posisjon vises ingen flytetekst */
  setTimeout(() => { _p.copy(pos).project(camera); if (_p.z > 1) return; const d = document.createElement('div'); d.className = 'flyt'; d.textContent = tekst;
    d.style.left = ((_p.x + 1) / 2 * innerWidth) + 'px'; d.style.top = ((1 - _p.y) / 2 * innerHeight) + 'px'; document.body.appendChild(d); setTimeout(() => d.remove(), 1500); }, forsink);
}
function midtAv(u, y = 2) { return new THREE.Vector3(u.gruppe.position.x, y, u.gruppe.position.z); }

/* ======================= Roboten gjør jobben ======================= */
// Reglene venter ikke på roboten: det spilleren gjør, skjer med en gang. Roboten går dit og viser det (høyst 5 jobber i kø).
// Veifinning (Even 9.11: «roboten går gjennom gjerde på hønsegården»): rutenett på 0,5 m over gården. Bygg, gjerder og binger er
// stengt, åkrene kan roboten gå over. Korteste vei finnes med Dijkstra (8 retninger) og rettes ut der roboten ser fram.
const RUTENETT = 0.5, ROBOT_R = 0.4, RX0 = GARD_X0_SKOG, NX = Math.round((Math.max(GARD_X1_ENGA, JORD_X1_OST + 0.5) - RX0) / RUTENETT) + 1, NZ = Math.round((JORD_Z1_BAK + 0.4 - GARD.z0) / RUTENETT) + 1;   /* rutenettet dekker hele den største gården */
const boksCache = new Map();
function tingRekt(u) {
  if (u.fot) return fotRekt(u, u.x, u.z, u.r);
  if (!boksCache.has(u)) { const b = new THREE.Box3().setFromObject(u.gruppe); boksCache.set(u, [b.min.x, b.max.x, b.min.z, b.max.z]); }
  return boksCache.get(u);
}
function stengtKart() {
  const stengt = new Uint8Array(NX * NZ), rekt = hinder.filter(h => h[4] !== 'vei');
  for (const u of ting.values()) if (u.fot && u.plassert && u.type !== 'aker') rekt.push(fotRekt(u, u.x, u.z, u.r));
  for (const [a, b, c, d] of rekt) {
    const i0 = Math.max(0, Math.floor((a - ROBOT_R - RX0) / RUTENETT)), i1 = Math.min(NX - 1, Math.ceil((b + ROBOT_R - RX0) / RUTENETT));
    const j0 = Math.max(0, Math.floor((c - ROBOT_R - GARD.z0) / RUTENETT)), j1 = Math.min(NZ - 1, Math.ceil((d + ROBOT_R - GARD.z0) / RUTENETT));
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const x = RX0 + i * RUTENETT, z = GARD.z0 + j * RUTENETT;
      if (x > a - ROBOT_R && x < b + ROBOT_R && z > c - ROBOT_R && z < d + ROBOT_R) stengt[i * NZ + j] = 1; }
  }
  for (let i = 0; i < NX; i++) { const x = RX0 + i * RUTENETT; if (x > GARD.x1 + 0.3 || x < GARD.x0 - 0.3) { for (let j = 0; j < NZ; j++) if (GARD.z0 + j * RUTENETT <= GARD.z1 + 0.3) stengt[i * NZ + j] = 1; }   /* 0.20.0: sør for veien avgjøres under, så Østjordet kan nås */   /* Enga og Skogkanten er stengt til de er kjøpt */
    else if (x < GARD_X0 - 0.3) for (let j = 0; j < NZ; j++) if (GARD.z0 + j * RUTENETT > SKOG_Z1 + 0.3) stengt[i * NZ + j] = 1; }
  /* 0.17.0: sør for gården er alt stengt, bortsett fra gårdsveien over veien og Jordet når det er kjøpt */
  const jordet = !!(s.omrader && s.omrader.jordet);
  for (let i = 0; i < NX; i++) { const x = RX0 + i * RUTENETT; for (let j = 0; j < NZ; j++) { const z = GARD.z0 + j * RUTENETT; if (z <= GARD.z1 + 0.3) continue;
    const overgang = jordet && Math.abs(x + 5.5) < 1.3 && z < JORD[2] + 0.2, inne = jordet && x > JORD[0] - 0.4 && z > JORD[2] - 0.4 && ((x < jordX1() + 0.4 && z < JORD[3] + 0.4) || (x < JORD[1] + 0.4 && z < jordZ1() + 0.4) || (frukt() && x < JORD_X1_OST + 0.4 && z < JORD_Z1_BAK + 0.4));
    if (!overgang && !inne) stengt[i * NZ + j] = 1; } }
  return stengt;
}
const avstRekt = (x, z, r) => Math.hypot(Math.max(r[0] - x, 0, x - r[1]), Math.max(r[2] - z, 0, z - r[3]));
function finnVei(fra, maal, naer) {   // maal: [x0, x1, z0, z1]. Ferdig når roboten er nærmere enn «naer» meter
  const stengt = stengtKart(), cx = i => RX0 + i * RUTENETT, cz = j => GARD.z0 + j * RUTENETT;
  let si = Math.round((fra.x - RX0) / RUTENETT), sj = Math.round((fra.z - GARD.z0) / RUTENETT);
  si = Math.max(0, Math.min(NX - 1, si)); sj = Math.max(0, Math.min(NZ - 1, sj));
  if (stengt[si * NZ + sj]) { let best = -1, bd = 1e9; for (let k = 0; k < NX * NZ; k++) if (!stengt[k]) { const d = (cx(Math.floor(k / NZ)) - fra.x) ** 2 + (cz(k % NZ) - fra.z) ** 2; if (d < bd) { bd = d; best = k; } } if (best < 0) return null; si = Math.floor(best / NZ); sj = best % NZ; }
  const kost = new Float32Array(NX * NZ).fill(1e9), forrige = new Int32Array(NX * NZ).fill(-1), ferdig = new Uint8Array(NX * NZ);
  const start = si * NZ + sj; kost[start] = 0; const ko = [start]; let mal = -1;
  while (ko.length) {
    let bi = 0; for (let k = 1; k < ko.length; k++) if (kost[ko[k]] < kost[ko[bi]]) bi = k;
    const c = ko[bi]; ko[bi] = ko[ko.length - 1]; ko.pop(); if (ferdig[c]) continue; ferdig[c] = 1;
    const i = Math.floor(c / NZ), j = c % NZ;
    if (avstRekt(cx(i), cz(j), maal) <= naer) { mal = c; break; }
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { if (!di && !dj) continue; const ni = i + di, nj = j + dj;
      if (ni < 0 || nj < 0 || ni >= NX || nj >= NZ) continue; const n = ni * NZ + nj; if (stengt[n] || ferdig[n]) continue;
      if (di && dj && (stengt[(i + di) * NZ + j] || stengt[i * NZ + j + dj])) continue;   // ikke skjær hjørner
      const k2 = kost[c] + (di && dj ? 1.414 : 1); if (k2 < kost[n]) { kost[n] = k2; forrige[n] = c; ko.push(n); } }
  }
  if (mal < 0) return null;
  const celler = []; for (let c = mal; c >= 0; c = forrige[c]) celler.unshift(c);
  const pkt = celler.map(c => new THREE.Vector3(cx(Math.floor(c / NZ)), 0, cz(c % NZ)));
  const fri = (a, b) => { const n = Math.ceil(a.distanceTo(b) / (RUTENETT / 3)); for (let k = 1; k < n; k++) { const x = a.x + (b.x - a.x) * k / n, z = a.z + (b.z - a.z) * k / n;
    const i = Math.round((x - RX0) / RUTENETT), j = Math.round((z - GARD.z0) / RUTENETT); if (stengt[i * NZ + j]) return false; } return true; };
  const ut = []; let a = new THREE.Vector3(fra.x, 0, fra.z), k = 0;
  while (k < pkt.length - 1) { let m = pkt.length - 1; while (m > k + 1 && !fri(a, pkt[m])) m--; ut.push(pkt[m]); a = pkt[m]; k = m; }
  if (!ut.length) ut.push(pkt[pkt.length - 1]);
  return ut;
}
// Brukes også av testscenens ventetur (benken, beitet osv.), så roboten aldri går gjennom gjerder på vei dit
window.punktFritt = p => { const rekt = hinder.filter(h => h[4] !== 'vei'); for (const u of ting.values()) if (u.fot && u.plassert && u.type !== 'aker') rekt.push(fotRekt(u, u.x, u.z, u.r));
  return !rekt.some(h => p.x > h[0] - ROBOT_R && p.x < h[1] + ROBOT_R && p.z > h[2] - ROBOT_R && p.z < h[3] + ROBOT_R); };
window.ruteTil = (fra, p) => finnVei(fra, [p.x, p.x, p.z, p.z], 0.5) || [];
const jobber = []; let jobbTimer = 0;
function robotJobb(u) { if (!robot || !u) return; jobber.push(u); while (jobber.length > 5) jobber.shift(); if (modus !== 'jobb') nesteJobb(); }
function nesteJobb() {
  clearTimeout(jobbTimer); if (!robot) return;
  if (modus === 'dans') { jobbTimer = setTimeout(nesteJobb, 600); return; }
  const u = jobber.shift();
  if (!u) { if (modus === 'jobb') { modus = 'vent'; ventTimer = 2.5; ventSteg = 0; spill('Idle'); } return; }
  modus = 'jobb'; snuTil = null;
  let fra = robot.position; const vei = [];
  (utVei || []).forEach(q => { vei.push(...window.ruteTil(fra, q), q); fra = q; }); utVei = null;   /* også veien ut fra benken går rundt hindringer */
  const r = u.robotRekt || tingRekt(u); vei.push(...(finnVei(fra, r, u.type === 'aker' ? 0.6 : 1.0) || []));
  const p = u.gruppe.position;
  const ferdig = () => { snuTil = {r: Math.atan2(p.x - robot.position.x, p.z - robot.position.z), ferdig: () => { spill('Yes', false); jobbTimer = setTimeout(nesteJobb, 1000); }}; spill('Idle', true, 0.15); };
  if (vei.length) gaaTil(vei, ferdig); else ferdig();
}

/* ======================= Nytt nivå ======================= */
const nivaaKo = []; let nivaaVises = false, nivaaTimer = 0;
function feirNivaa(nye) { if (!nye || !nye.length) return; nivaaKo.push(...nye); if (!nivaaVises) visNesteNivaa(); }
/* 0.14.0: E-coins (godkjent av Ivar 12.11): 20 på nivå 5 og 40 på nivå 10, via felles ecoins.js. Ikke i testmodus, så testing ikke gir ekte E-coins */
const ECOIN_NIVAA = {5: 'bondegard.nivaa.5', 10: 'bondegard.nivaa.10'};
const ecoins = () => (!TESTMODUS && window.EVNEcoins) || null;
function ecoinAvstem() { try { const E = ecoins(); if (E) E.avstem(Object.keys(ECOIN_NIVAA).filter(n => s.nivaa >= +n).map(n => ECOIN_NIVAA[n]), 'Min Bondegård'); } catch (e) {} }
function nyttTekst(n) {
  const nytt = [], senere = [];
  if (ECOIN_NIVAA[n.nivaa] && ecoins()) { const m = ecoins().milepael(ECOIN_NIVAA[n.nivaa]); if (m) nytt.push(`🪙 ${m.e} E-coins til roboten`); }
  n.avlinger.forEach(a => (I_SPILLET.avlinger.includes(a) ? nytt : senere).push(ikon(a) + ' ' + navn(a)));
  n.bygg.forEach(b => (I_SPILLET.bygg.includes(b) ? nytt : senere).push(D.bygg[b].ikon + ' ' + D.bygg[b].navn.replace(/^./, c => c.toLowerCase())));
  if (D.hund && n.nivaa === D.hund.nivaa) nytt.push('🐶 gårdshunden Syltetøy');
  n.dyr.forEach(d => (I_SPILLET.dyr.includes(d) ? nytt : senere).push(D.dyr[d].ikon + ' ' + D.dyr[d].flertall.toLowerCase()));
  (n.flereDyr || []).forEach(f => nytt.push(D.dyr[f.art].ikon + ' ' + (f.antall === 1 ? 'en ' + D.dyr[f.art].navn.toLowerCase() + ' til' : f.antall + ' ' + D.dyr[f.art].flertall.toLowerCase() + ' til')));
  if (n.akre) nytt.push('🟫 ' + n.akre + ' nye åkre');
  if (n.tavle) nytt.push('📋 bestillinger og varebil');
  if (n.oppdrag) nytt.push('🎯 oppdragstavla');
  if (s.oppl.steg >= OPPL.length) nytt.push('🎁 en gaveeske ved låven');
  (n.omrader || []).filter(o => I_SPILLET.omrader.includes(o)).forEach(o => nytt.push('🌿 ' + D.omrader[o].navn + ' kan kjøpes'));
  let t = '+' + n.mynter + ' 🪙'; if (nytt.length) t += ' · Nytt: ' + nytt.join(', ');
  if (senere.length) t += '<br><span style="font-size:15px;opacity:.8">Kommer i neste versjon: ' + senere.join(', ') + '</span>';
  return t;
}
function visNesteNivaa() {
  const n = nivaaKo.shift(); if (!n) { nivaaVises = false; $('nivaaOpp').classList.remove('vis'); return; }
  if (ECOIN_NIVAA[n.nivaa]) try { const E = ecoins(); if (E) E.belonn(ECOIN_NIVAA[n.nivaa]); } catch (e) {}
  nivaaVises = true; $('nivaaTittel').textContent = `Nivå ${n.nivaa}! ⭐`; $('nivaaTekst').innerHTML = nyttTekst(n); $('nivaaOpp').classList.add('vis');
  if (robot && !matchMedia('(prefers-reduced-motion: reduce)').matches) { jobber.length = 0; clearTimeout(jobbTimer); nyttNivaa(); jobbTimer = setTimeout(nesteJobb, 4300); }
  clearTimeout(nivaaTimer); nivaaTimer = setTimeout(visNesteNivaa, 4000);
}
$('nivaaOpp').addEventListener('click', () => { clearTimeout(nivaaTimer); visNesteNivaa(); });

/* ======================= Handlinger ======================= */
function gi(res, pos) {   // felles etter en handling: XP, nye nivåer, lagring
  if (res && res.xp) flyt('+' + res.xp + ' XP ⭐', pos, 250);
  if (res && res.nye && res.nye.length) { plasserAlt(); feirNivaa(res.nye); }   /* nye åkre og bygg får plass med en gang */
  lagre(); synk(true); fremOppl();
}
function lagerFullt(type) {
  aapneHandling(null, type === 'silo' ? '🌾 Siloen er full' : '📦 Låven er full', () =>
    `<p>${type === 'silo' ? 'Det er ikke plass til flere avlinger.' : 'Det er ikke plass til flere varer.'} Selg noe i markedsbua, eller bruk det i forkvernen eller bakeriet.</p>
     <div class="knapper"><button class="knapp" data-g="marked">🏪 Til markedsbua</button><button class="knapp lys" data-g="lager">📦 Se lageret</button></div>`);
}
function hostAlt(u0) {
  const t = naa(); let n = 0, xp = 0, nye = [], full = false, varer = {};
  s.akre.forEach((f, i) => { if (L.akerStatus(f, t) !== 'moden') return; const r = L.host(s, i, t);
    if (r.ok) { n++; xp += r.xp; nye.push(...r.nye); varer[r.vare] = (varer[r.vare] || 0) + 2; const u = ting.get(f.id); flyt('+2 ' + ikon(r.vare), midtAv(u, 1.6), n * 60); sprett.push({o: u.gruppe, t: 0}); } else if (r.grunn === 'silo-full') full = true; });
  if (n) { robotJobb(u0); gi({xp, nye}, midtAv(u0, 2.2)); }
  if (full) lagerFullt('silo');
  return n;
}
function plantPaa(i, avling) {
  const r = L.plant(s, i, avling, naa()); if (!r.ok) return false;
  const u = ting.get(s.akre[i].id); sprett.push({o: u.gruppe, t: 0}); robotJobb(u); return true;
}
const artFor = u => (D.bygg[u.id] && D.bygg[u.id].dyr) || 'hone';
const FOR_TIPS = {hone: 'Lag hønsefor av hvete i forkvernen. ⚙️', ku: 'Lag kufor av erter og mais i forkvernen. ⚙️', gris: 'Lag grisefor av gulrot og erter i forkvernen. ⚙️', sau: 'Lag sauefor av hvete og erter i forkvernen. ⚙️', geit: 'Lag geitefor av mais og gulrot i forkvernen. ⚙️'};
function mat(u) {
  const art = artFor(u), r = L.mat(s, art, naa());
  if (r.ok) { flyt('🍽️ ×' + r.antall, midtAv(u, 3)); robotJobb(u); (art === 'hone' ? hoener : dyrIHus[u.id] || []).forEach((h, i) => setTimeout(() => { h.userData.hopp = 0.5; visHjerte(h.position.clone().add(new THREE.Vector3(0, art === 'ku' ? 2.6 : 1.8, 0))); }, 300 + i * 200)); gi(null); }
  else if (r.grunn === 'mangler-for') melding('Du har ikke mer ' + navn(D.dyr[art].spiser).toLowerCase() + '. ' + FOR_TIPS[art]);
  return r;
}
function samleEgg(u) {
  const art = artFor(u), r = L.samleDyr(s, art, naa());
  if (r.ok) { flyt('+' + r.antall + ' ' + ikon(D.dyr[art].produkt), midtAv(u, 3)); robotJobb(u); gi(r, midtAv(u, 3)); }
  else if (r.grunn === 'lave-full') lagerFullt('lave');
  return r;
}
function hent(b) {
  const u = ting.get(b), r = L.hentProdukter(s, b, naa());
  if (r.ok) { let k = 0; for (const v in r.varer) flyt('+' + r.varer[v] + ' ' + ikon(v), midtAv(u, 3), 120 * k++); robotJobb(u); gi(r, midtAv(u, 3)); }
  else if (r.grunn === 'lave-full') lagerFullt('lave');
  return r;
}

/* ======================= Dra over åkrene (Even 10.11, etter bilder fra Hay Day) ======================= */
// Plante: dra frøet fra handlingskortet over tomme åkre. Høste: trykk på en moden åker og dra over de andre.
// Et vanlig trykk på en moden åker høster alt som er modent, som før.
let draModus = null, undertrykkTrykk = false;
const _draRay = new THREE.Raycaster(), _draNdc = new THREE.Vector2(), _bakke = new THREE.Vector3();
function akerVed(x, y) {
  _draNdc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); _draRay.setFromCamera(_draNdc, camera);
  if (!_draRay.ray.intersectPlane(bakkePlan, _bakke)) return -1;
  return s.akre.findIndex(f => { const u = ting.get(f.id); if (!u) return false; const r = fotRekt(u, u.x, u.z, 0); return _bakke.x > r[0] && _bakke.x < r[1] && _bakke.z > r[2] && _bakke.z < r[3]; });
}
function draIkon(tegn, x, y) { const d = $('draIkon'); if (!tegn) { d.style.display = 'none'; return; } d.textContent = tegn; d.style.display = 'block'; d.style.left = x + 'px'; d.style.top = y + 'px'; }
function draOver(x, y) {
  const m = draModus; if (!m || pauset) return;
  if (m.type === 'plant' && !m.dratt) { if (Math.hypot(x - m.x0, y - m.y0) < 12) return;   /* et lite skjelv er fortsatt et trykk (QA 10.11) */
    m.dratt = true; lukkHandling(); m.px = x; m.py = y;
    if (m.valgt >= 0) draPlant(m, m.valgt); }   /* QA 10.11: den valgte åkeren plantes først */
  if (m.type === 'plant' && !m.ute) { const k = m.kort; if (x > k[0] && x < k[1] && y > k[2] && y < k[3]) { draIkon(m.ikon, x, y); m.px = x; m.py = y; return; } m.ute = true; }   /* åkre som lå skjult bak kortet, plantes ikke før fingeren har vært utenfor */   /* kortet lukkes med en gang draget begynner, så ingen åker plantes i skjul bak det */
  draIkon(m.ikon, x, y);
  // raske sveip: sjekk også punktene mellom forrige og denne posisjonen
  if (m.px !== undefined) { const d = Math.hypot(x - m.px, y - m.py), n = Math.floor(d / 18); for (let k = 1; k < n; k++) draEn(m, m.px + (x - m.px) * k / n, m.py + (y - m.py) * k / n); }
  m.px = x; m.py = y; draEn(m, x, y);
}
function draEn(m, x, y) {
  const i = akerVed(x, y); if (i < 0 || m.ferdige.has(i)) return;
  if (m.type === 'host' && i === m.start && !m.flyttet) return;
  if (!m.flyttet && m.type === 'plant') lukkHandling();   /* kortet skal ikke dekke åkrene */
  if (!m.flyttet && m.type === 'host') { m.flyttet = true; draHost(m, m.start); }   /* den første åkeren høstes også */
  if (m.type === 'plant') draPlant(m, i); else { m.flyttet = true; m.ferdige.add(i); draHost(m, i); }
  synk();
}
function draPlant(m, i) {
  m.flyttet = true; m.ferdige.add(i); const f = s.akre[i], u = ting.get(f.id);
  if (!f.avling && plantPaa(i, m.avling)) { m.n++; flyt(ikon(m.avling), midtAv(u, 1.4)); }
  synk();
}
function draHost(m, i) {
  m.ferdige.add(i); const f = s.akre[i], u = ting.get(f.id), t = naa();
  if (L.akerStatus(f, t) === 'moden') { const r = L.host(s, i, t);
    if (r.ok) { m.n++; m.xp += r.xp; m.nye.push(...r.nye); flyt('+2 ' + ikon(r.vare), midtAv(u, 1.6)); sprett.push({o: u.gruppe, t: 0}); if (m.n === 1) robotJobb(u); }
    else if (r.grunn === 'silo-full') m.full = true; }
}
function sluttDra() {
  const m = draModus; if (!m) return; draModus = null; draIkon(null);
  if (!m.flyttet) { if (m.type === 'host') hostAlt(ting.get(s.akre[m.start].id)); else if (m.dratt) { undertrykkTrykk = true; setTimeout(() => { undertrykkTrykk = false; }, 50); } return; }    // vanlig trykk: høst alt, eller «Plant» på knappen
  undertrykkTrykk = true; setTimeout(() => { undertrykkTrykk = false; }, 50);
  if (m.n) gi(m.type === 'host' ? {xp: m.xp, nye: m.nye} : null, m.n ? midtAv(ting.get(s.akre[[...m.ferdige][0]].id), 2.2) : null);
  if (m.full) lagerFullt('silo');
}
addEventListener('pointermove', e => { if (draModus) { e.preventDefault(); draOver(e.clientX, e.clientY); } }, {passive: false});
addEventListener('pointerup', sluttDra); addEventListener('pointercancel', sluttDra);
window.spillDraStart = (x, y) => {
  if (!startet || pauset || flytt || dialogApen()) return false;
  const i = akerVed(x, y); if (i < 0 || L.akerStatus(s.akre[i], naa()) !== 'moden') return false;
  draModus = {type: 'host', ikon: '🧺', start: i, ferdige: new Set(), flyttet: false, n: 0, xp: 0, nye: []};
  return true;
};
// Frøet i handlingskortet kan dras ut på åkrene
$('handlingInnhold').addEventListener('pointerdown', e => {
  const k = e.target.closest('.fro'); if (!k || k.disabled) return; e.preventDefault();
  try { k.releasePointerCapture(e.pointerId); } catch (er) {}
  const kort = $('handling').getBoundingClientRect(), valgt = aktivTing ? s.akre.findIndex(f => f.id === aktivTing.id) : -1;
  draModus = {type: 'plant', avling: k.dataset.a, ikon: ikon(k.dataset.a), ferdige: new Set(), flyttet: false, n: 0, x0: e.clientX, y0: e.clientY, valgt, kort: [kort.left, kort.right, kort.top, kort.bottom], ute: false};
});
// Slippes frøet på selve knappen uten å ha vært ute på gården, er det et vanlig trykk på «Plant»

/* ======================= Handlingskortet (UI4) ======================= */
let aktivTing = null, tegnInnhold = null;
function aapneHandling(u, tittel, tegn) {
  aktivTing = u; tegnInnhold = tegn; $('handlingTittel').textContent = tittel; $('handlingInnhold').innerHTML = tegn();
  $('handling').classList.add('vis');
  if (sisteInput === 'tast') { const b = $('handlingInnhold').querySelector('button:not(:disabled)') || $('handlingLukk'); b.focus({preventScroll: true}); }
}
function tegnPaaNytt() { if (!$('handling').classList.contains('vis') || !tegnInnhold) return; const fokus = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.g : null;
  $('handlingInnhold').innerHTML = tegnInnhold(); if (fokus) { const b = $('handlingInnhold').querySelector(`[data-g="${fokus}"]`); if (b && !b.disabled) b.focus({preventScroll: true}); } }
function lukkHandling() { $('handling').classList.remove('vis'); aktivTing = null; tegnInnhold = null; }
$('handlingLukk').addEventListener('click', lukkHandling);
function oppdaterTider() { if (!$('handling').classList.contains('vis')) return; const t = naa();
  $('handlingInnhold').querySelectorAll('[data-slutt]').forEach(e => { const r = +e.dataset.slutt - t; e.textContent = r > 0 ? fmtTid(r) : 'ferdig!'; });
  $('handlingInnhold').querySelectorAll('[data-ned]').forEach(e => { e.textContent = fmtNed(+e.dataset.ned - t); });   /* 0.38.0 nedtellingen til Vinter i Elvedal */
  if ($('handlingInnhold').querySelector('[data-slutt]') && [...$('handlingInnhold').querySelectorAll('[data-slutt]')].some(e => +e.dataset.slutt <= t && !e.dataset.ferdig)) tegnPaaNytt(); }

function visAker(u) {
  const i = s.akre.findIndex(f => f.id === u.id), f = s.akre[i], t = naa(), st = L.akerStatus(f, t);
  if (st === 'moden') { lukkHandling(); hostAlt(u); return; }
  if (st === 'vokser') { aapneHandling(u, ikon(f.avling) + ' ' + navn(f.avling), () => f.avling && naa() < f.slutt
      ? `<p>Vokser. Ferdig om <b data-slutt="${f.slutt}">${fmtTid(f.slutt - naa())}</b>. Da kan du høste 2 ${navn(f.avling).toLowerCase()}.</p><div class="knapper"><button class="knapp lys" data-g="flytt">✋ Flytt åkeren</button></div>`
      : `<p>${f.avling ? 'Moden! 🎉' : 'Høstet.'}</p><div class="knapper">${f.avling ? '<button class="knapp gronn" data-g="host">Høst</button>' : ''}<button class="knapp lys" data-g="flytt">✋ Flytt åkeren</button></div>`); return; }
  aapneHandling(u, '🟫 Tom åker', () => {
    const tomme = s.akre.filter(a => !a.avling).length;
    return '<p>Hva vil du plante? Du planter 1 og høster 2.<br><small>✋ Tips: trykk «Plant» flere ganger, eller dra «Plant» ut over åkrene.</small></p>' + I_SPILLET.avlinger.map(a => { const A = D.avlinger[a];
      if (A.nivaa <= s.nivaa && L.kanPlante(s, i, a, naa()) === 'ingen-fro') return `<div class="rad"><span class="stort">${A.ikon}</span><span class="midt">${A.navn}<small class="mangler">Du har ingen frø. Høst ${A.navn.toLowerCase()} som vokser, så får du flere.</small></span><button class="knapp" disabled>Plant</button></div>`;
      if (A.nivaa > s.nivaa) return `<div class="rad"><span class="stort">${A.ikon}</span><span class="midt">${A.navn}<small>Låses opp på nivå ${A.nivaa}</small></span><button class="knapp" disabled>🔒</button></div>`;
      const har = s.lager[a] || 0;
      return `<div class="rad"><span class="stort">${A.ikon}</span><span class="midt">${A.navn}<small>${fmtTid(A.tid * 1000)} · +${A.xp} XP · du har ${har}${L.bonusAktiv(s, naa()) ? ' · gratis 🎁' : har ? '' : ' (gratis frø)'}</small></span><button class="knapp gronn fro" data-g="plant" data-a="${a}" title="Trykk, eller dra frøet over åkrene">${A.ikon} Plant</button>${tomme > 1 ? `<button class="knapp lys" data-g="plantAlle" data-a="${a}" title="Plant på alle tomme åkre">Alle (${tomme})</button>` : ''}</div>`; }).join('') +
      '<div class="knapper"><button class="knapp lys" data-g="flytt">✋ Flytt åkeren</button></div>';
  });
}
function visDyr(u, art) {   /* hønsehuset og fjøset (0.9.8) bruker samme kort */
  const r = samleEgg(u), A = D.dyr[art], P = A.produkt, F = A.spiser;
  aapneHandling(u, art === 'ku' ? '🐄 Fjøs og beite' : art === 'gris' ? '🐖 Grisebinge' : art === 'sau' ? '🐑 Sauefjøs' : art === 'geit' ? '🐐 Geitefjøs' : '🐔 Hønsehuset', () => {
    const t = naa(), h = s.dyr[art] || [], sultne = h.filter(d => d.slutt === null).length, klare = h.filter(d => L.dyrStatus(d, t) === 'klar').length, fr = s.lager[F] || 0;
    const spiser = h.filter(d => L.dyrStatus(d, t) === 'spiser').map(d => d.slutt).sort((a, b) => a - b), pn = navn(P).toLowerCase();
    let p = `<p>${h.length} ${A.flertall.toLowerCase()}. ${sultne ? `${sultne} er sultne.` : 'Alle har fått mat.'}${spiser.length ? ` Neste ${pn} om <b data-slutt="${spiser[0]}">${fmtTid(spiser[0] - t)}</b>.` : ''}</p>`;
    if (klare) p += `<div class="knapper"><button class="knapp" data-g="egg">${ikon(P)} Hent ${klare} ${pn}</button></div>`;
    p += `<div class="rad"><span class="stort">${ikon(F)}</span><span class="midt">${navn(F)}<small class="${fr ? '' : 'mangler'}">Du har ${fr}. Én ${A.navn.toLowerCase()} spiser 1 og gir 1 ${pn} (+${A.xp} XP).</small></span><button class="knapp gronn" data-g="mat" ${sultne && fr ? '' : 'disabled'}>Gi mat</button></div>`;
    if (!fr) p += `<p style="font-size:15px">${FOR_TIPS[art]}</p>`;
    p += '<div class="knapper"><button class="knapp lys" data-g="flytt">✋ Flytt</button></div>';
    return p;
  });
  return r;
}
const OMR = {   /* 0.13.0: Enga og Skogkanten bruker samme kjøpskort */
  enga: {ikon: '🌿', midt: [18, 0, -1], tekst: 'En stor eng øst for gården. Da blir gården bredere, og du får plass til fjøs, beite og meieri.', eid: 'Enga er din. Her er det plass til fjøset og meieriet.', takk: 'Enga er din! 🌿 Nå er det plass til fjøs og meieri.'},
  elvebredden: {ikon: '🎣', midt: [3, 0, -16], tekst: 'Stranda ved elva. Her får du en fiskebrygge, så du kan fiske abbor, ørret og gjedde.', eid: 'Elvebredden er din. Trykk på brygga for å fiske.', takk: 'Elvebredden er din! 🎣 Trykk på brygga for å fiske.'},
  bakjordet: {ikon: '🌻', midt: [0, 0, 26.5], tekst: 'Mer jorde bak Jordet. Gjerdet imellom tas bort, så det blir dobbelt så dypt.', eid: 'Bakjordet er ditt. Her er det plass til store bygg.', takk: 'Bakjordet er ditt! 🌻 Nå er Jordet dobbelt så stort.'},
  frukthagen: {ikon: '🍎', midt: [19, 0, 26.5], tekst: 'Hjørnet mellom Østjordet og Bakjordet. Gjerdene tas bort, så hele jordet blir én stor firkant med plass til trær, busker og bikuber.', eid: 'Frukthagen er din. Her er det plass til mer.', takk: 'Frukthagen er din! 🍎 Nå er hele jordet ditt.'},
  ostjordet: {ikon: '🌾', midt: [19, 0, 19], tekst: 'Mer jorde, rett øst for Jordet. Gjerdet imellom tas bort, så du får ett stort jorde.', eid: 'Østjordet er ditt. Her er det plass til mer.', takk: 'Østjordet er ditt! 🌾 Nå er jordet enda større.'},
  jordet: {ikon: '🌻', midt: [0, 0, 19], tekst: 'Et stort jorde på andre siden av veien. Du får et nytt gjerde og plass til flere åkre og bygg.', eid: 'Jordet er ditt. Her er det plass til mer.', takk: 'Jordet er ditt! 🌻 Flytt åkre og bygg hit med ✋ Flytt.'},
  skogkanten: {ikon: '🌲', midt: [-19, 0, -6], tekst: 'Skogen bak låven. Trærne ryddes, gjerdet flyttes, og du får plass til grisebingen og mer.', eid: 'Skogkanten er din. Her er det plass til grisebingen.', takk: 'Skogkanten er din! 🌲 Nå er det plass til grisebingen.'}
};
function visOmradeKjop(id) {
  const E = D.omrader[id], O = OMR[id];
  aapneHandling(null, O.ikon + ' ' + E.navn, () => { if (s.omrader[id]) return `<p>${O.eid}</p>`;
    const g = L.kanKjopeOmrade(s, id);
    return `<p>${O.tekst}</p>
      <div class="knapper"><button class="knapp gronn" data-g="kjopOmrade" data-o="${id}" ${g ? 'disabled' : ''}>${O.ikon} Kjøp for ${E.pris} 🪙</button></div>
      ${g === 'krever' ? `<p style="font-size:15px">🔒 Kjøp ${[E.krever, E.krever2].filter(k => k && !s.omrader[k]).map(k => D.omrader[k].navn).join(' og ')} først.</p>` : g === 'laast' ? `<p style="font-size:15px">🔒 ${E.navn} kan kjøpes på nivå ${E.nivaa}.</p>` : g === 'mynter' ? `<p style="font-size:15px">Du har ${s.mynter} 🪙. Selg noe i markedsbua for å få flere.</p>` : ''}`; });
}
const visEnga = () => visOmradeKjop('enga');
function visBygg(u) {
  const b = u.id, sb = s.bygg[b], B = D.bygg[b];
  if (!sb.eid) { aapneHandling(u, B.ikon + ' ' + B.navn, () => `<p>Her kan du bygge ${B.navn.toLowerCase()}. Det koster <b>${B.pris} 🪙</b>.</p><div class="knapper"><button class="knapp gronn" data-g="kjop" ${s.mynter >= B.pris ? '' : 'disabled'}>🔨 Bygg for ${B.pris} 🪙</button><button class="knapp lys" data-g="flytt">✋ Flytt</button></div>${s.mynter >= B.pris ? '' : `<p style="font-size:15px">Du har ${s.mynter} 🪙. Selg noe i markedsbua for å få flere.</p>`}`); return; }
  if (B.tre) { visJuletre(u); return; }
  if (B.kal) { visKalender(u); return; }
  hent(b); if (L.selvStart(s, naa())) lagre();
  if (B.selv) { synkEpletre(); aapneHandling(u, B.ikon + ' ' + B.navn, () => { const t = naa(), v = B.selv, o = D.oppskrifter[v], j = sb.ko[0], fl = D.varer[v].flertall || navn(v).toLowerCase();
    let p = `<p>${B.navn} står her for alltid og gir ${o.ut} ${fl} hver gang, helt av seg selv.</p>`;
    if (j && t < j.slutt) p += `<p>${ikon(v)} ${B.vent} <b data-slutt="${j.slutt}">${fmtTid(j.slutt - t)}</b>. Du har ${s.lager[v] || 0} ${ikon(v)}.</p>`;
    else if (j) p += `<p><b>${B.klar}</b> Låven er full, så du må selge noe før du kan hente.</p><div class="knapper"><button class="knapp" data-g="hent">Hent ${ikon(v)}</button></div>`;
    return p + '<div class="knapper"><button class="knapp lys" data-g="flytt">✋ Flytt</button></div>'; }); return; }
  aapneHandling(u, B.ikon + ' ' + B.navn, () => {
    const t = naa(), opp = Object.keys(D.oppskrifter).filter(v => { const o = D.oppskrifter[v]; return o.bygg === b && o.nivaa <= s.nivaa && (!o.krever || L.arrTrinn(s, o.krever.arr) >= o.krever.trinn); });
    const plasser = []; for (let k = 0; k < D.koPlasser; k++) { const j = L.uferdige(sb, t)[k]; plasser.push(j ? `<div class="plass full">${ikon(j.vare)} <span data-slutt="${j.slutt}">${fmtTid(j.slutt - t)}</span></div>` : '<div class="plass">ledig</div>'); }
    const klare = sb.ko.filter(j => t >= j.slutt);
    let p = `<div class="ko" aria-label="Køen">${plasser.join('')}</div>`;
    if (klare.length) p += `<div class="knapper"><button class="knapp" data-g="hent">Hent ${klare.map(j => ikon(j.vare)).join(' ')}</button></div>`;
    if (b === 'forkvern' && L.bonusAktiv(s, t)) p += `<p style="font-size:15px">🎁 Gratis forkvern i ${Math.ceil((s.gaver.bonus - t) / 86400000)} dager til. Du trenger ingen varer.</p>`;
    p += opp.map(v => { const o = D.oppskrifter[v], g = L.kanProdusere(s, b, v, t);
      const inn = Object.keys(o.inn).map(k => `${o.inn[k]} ${ikon(k)}`).join(' + '), mangler = Object.keys(o.inn).filter(k => (s.lager[k] || 0) < o.inn[k]);
      return `<div class="rad"><span class="stort">${ikon(v)}</span><span class="midt">${o.ut > 1 ? o.ut + ' ' : ''}${navn(v)} · ${fmtTid(o.tid * 1000)}${D.produktXP(v) ? ' · +' + D.produktXP(v) + ' XP' : ''}<small class="${mangler.length ? 'mangler' : ''}">${inn}${mangler.length ? ' · du mangler ' + mangler.map(k => (o.inn[k] - (s.lager[k] || 0)) + ' ' + navn(k).toLowerCase()).join(', ') : ''}</small></span><button class="knapp gronn" data-g="lag" data-v="${v}" ${g ? 'disabled' : ''}>Lag</button></div>${o.pakk ? pakkRad() : ''}`; }).join('');
    if (D.bygg[b].arr && D.arr[D.bygg[b].arr].maned !== MANED()) p += `<p style="font-size:15px">🔒 ${D.arr[D.bygg[b].arr].navn} er over for i år. ${D.bygg[b].navn} åpner igjen i ${MANEDER[D.arr[D.bygg[b].arr].maned - 1]}.</p>`;
    if (L.uferdige(sb, t).length >= D.koPlasser) p += '<p style="font-size:15px">Køen er full. Vent til en jobb er ferdig.</p>';
    return p + '<div class="knapper"><button class="knapp lys" data-g="flytt">✋ Flytt</button></div>';
  });
}
$('handlingInnhold').addEventListener('click', e => {
  const k = e.target.closest('button'); if (!k || k.disabled) return; const g = k.dataset.g, u = aktivTing; const t = naa();
  if ((g === 'plant') && undertrykkTrykk) return;
  if (g === 'svar') { const r = L.svarGate(s, k.dataset.v, t), p = rev ? rev.position.clone().setY(3) : null;
    if (r.ok) { const sn = vinterSno(), p2 = sn && snoG ? snoG.position.clone().setY(3) : p; lukkHandling(); flyt('+' + r.mynter + ' 🪙', p2); if (!sn) { hilsRev(false); revHjemEtter = performance.now() + 3000; } else if (snoG) sprett.push({o: snoG, t: 0}); melding(`Riktig! Det var ${navn(r.vare).toLowerCase()}! ${sn ? '⛄' : '🦊'}🎉`, 2800); gi(r, p2); }
    else if (r.grunn === 'feil') { melding('Nei, det er ikke ' + navn(k.dataset.v).toLowerCase() + '. Prøv igjen! ' + (vinterSno() ? '⛄' : '🦊'), 2600); }
    return; }
  if (g === 'gullgard') { s.gaver.gullPaa = !s.gaver.gullPaa; settGullgard(s.gaver.gullPaa); lagre(); tegnPaaNytt(); return; }
  if (g === 'aapneGave') { const r = L.aapneGave(s, t); if (r.ok) { if (gaveT) sprett.push({o: gaveT.gruppe, t: 0}); if (r.mynter) flyt('+' + r.mynter + ' 🪙', midtAv(gaveT, 2)); else if (r.vare) flyt('+' + r.antall + ' ' + ikon(r.vare), midtAv(gaveT, 2)); if (r.pynt) synkPynt(); if (r.bygg || r.gullgard) plasserAlt(); if (r.xp) gi(r, midtAv(gaveT, 2)); lagre(); synkGaver(); synk(true); if (!(r.nye && r.nye.length)) visGave(r); } return; }
  if (g === 'nyGate') { L.byttGate(s, t); gateFor = s.rebus.gate; lagre(); tegnPaaNytt(); return; }
  if (g === 'plant' || g === 'plantAlle') { const a = k.dataset.a; const i = s.akre.findIndex(f => f.id === u.id);
    let n = plantPaa(i, a) ? 1 : 0; if (g === 'plantAlle') s.akre.forEach((f, j) => { if (!f.avling && plantPaa(j, a)) n++; });
    if (n) { flyt(ikon(a) + (n > 1 ? ' ×' + n : ''), midtAv(u, 1.5)); lukkHandling(); gi(null);
      /* 0.9.2 (Ivar 11.11): etter ett trykk på «Plant» står kortet klart på nærmeste tomme åker, så det går fort å så litt av hvert */
      if (g === 'plant') { let neste = null, bd = 1e9; s.akre.forEach(f => { if (f.avling) return; const t2 = ting.get(f.id); if (!t2) return; const d = (t2.x - u.x) ** 2 + (t2.z - u.z) ** 2; if (d < bd) { bd = d; neste = t2; } });
        if (neste) { sprett.push({o: neste.gruppe, t: 0}); visAker(neste); const kn = $('handlingInnhold').querySelector(`[data-g="plant"][data-a="${a}"]`); if (kn && sisteInput === 'tast') kn.focus({preventScroll: true}); } } } else melding('Du har ikke frø til ' + navn(a).toLowerCase() + '.'); return; }
  if (g === 'host') { lukkHandling(); hostAlt(u); return; }
  if (g === 'egg') { samleEgg(u); tegnPaaNytt(); return; }
  if (g === 'mat') { mat(u); tegnPaaNytt(); return; }
  if (g === 'hent') { hent(u.id); tegnPaaNytt(); return; }
  if (g === 'lag') { const v = k.dataset.v; const r = L.produser(s, u.id, v, t, D.oppskrifter[v].pakk ? pakkValg : undefined); if (r.ok) { flyt(ikon(v) + ' ⏳' + (r.pakket ? ' ' + ikon(r.pakket) : ''), midtAv(u, 3)); robotJobb(u); gi(null); } tegnPaaNytt(); return; }
  if (window.tivoliKnapp && tivoliKnapp(g, k, u, t)) return;
  if (g === 'oppdHent') { if (t < (window.oppdSperre || 0)) return; window.oppdSperre = t + 600; const r = L.hentOppdrag(s, +k.dataset.v, t); if (r.ok) { melding(`🎯 Oppdrag klart! +${r.mynter} 🪙 og +${r.xp} XP`, 3000); const ot = ting.get('oppd'); gi({xp: r.xp, nye: r.nye}, ot ? midtAv(ot, 3) : null); } tegnPaaNytt(); return; }
  if (g === 'oppdBytt') { if (t < (window.oppdSperre || 0)) return; window.oppdSperre = t + 600; if (L.byttOppdrag(s, +k.dataset.v).ok) { lagre(); melding('🔄 Nytt oppdrag på tavla', 2000); } tegnPaaNytt(); return; }
  if (g === 'luke' && !k.dataset.snu && !matchMedia('(prefers-reduced-motion: reduce)').matches) { k.dataset.snu = '1'; k.classList.add('aapner'); k.disabled = true; const v = k.dataset.v; setTimeout(() => { const b = $('handlingInnhold').querySelector(`[data-g="luke"][data-v="${v}"]`); if (!b || aktivTing !== u || pauset) return; b.dataset.snu = '1'; b.disabled = false; b.click(); }, 450); return; }   /* 0.43.0: luka svinger opp før premien kommer */
  if (g === 'luke') { const r = L.aapneLuke(s, +k.dataset.v, t); if (r.ok) { flyt('📅 ' + lukeTekst(r), midtAv(u, 3)); lagre(); if (r.type === 'stjerne' || r.premier.length) plasserAlt(); else { const kt = ting.get('julekalender'); if (kt) { kt.modell = null; plasserAlt(); } } synk(true);
      melding(r.type === 'stjerne' ? '⭐ Luke 24: ' + lukeTekst(r) : r.premier.length ? '🎉 Ny premie: ' + r.premier.map(x => x.tekst).join(' · ') + '!' : `📅 Luke ${r.dag}: ${lukeTekst(r)}`, r.type === 'stjerne' ? 5200 : 3000); } tegnPaaNytt(); return; }
  if (g === 'pakkBytt') { const l = L.pakkbare(s); pakkValg = l[(l.indexOf(pakkValg) + 1) % l.length] || null; tegnPaaNytt(); return; }
  if (g === 'visTre') { const tr = ting.get('juletre'); lukkHandling(); if (tr && tr.plassert) { kameraMaal = tr.gruppe.position.clone(); sprett.push({o: tr.gruppe, t: 0}); visJuletre(tr); } return; }
  if (g === 'kjop') { const r = L.kjopBygg(s, u.id); if (r.ok) { flyt('-' + D.bygg[u.id].pris + ' 🪙', midtAv(u, 3)); lagre(); plasserAlt(); synk(true); robotJobb(ting.get(u.id)); bruk(ting.get(u.id)); if (r.dyr) { const A = D.dyr[D.bygg[u.id].dyr]; melding(`${r.dyr} ${A.flertall.toLowerCase()} flytter inn! Gi dem ${navn(A.spiser).toLowerCase()}. ${A.ikon}`, 3600); } fremOppl(); } return; }
  if (g === 'kjopOmrade') { const id = k.dataset.o, O = OMR[id], r = L.kjopOmrade(s, id); if (r.ok) { lukkHandling(); flyt('-' + D.omrader[id].pris + ' 🪙', new THREE.Vector3(O.midt[0], 3, O.midt[2])); lagre(); plasserAlt(); synk(true); kameraMaal = new THREE.Vector3(...O.midt); melding(O.takk, 3600); } return; }
  if (g === 'arrSend') { const r = L.arrLever(s, arrNaa, MANED(), t), p = midtAv(u, 3);
    if (r.ok) { const jul = !!D.arr[arrNaa].tre; flyt('+' + r.mynter + ' 🪙' + (jul ? '  +' + r.antall + ' 🍪' : ''), p); kjorLastebil(); if (r.premier.some(x => x.premie === 'pynt')) synkPynt(); if (jul && r.premier.length) plasserAlt(); gi(r, p);
      melding(r.premier.length ? '🎉 Ny premie: ' + r.premier.map(x => x.tekst).join(' · ') + '!' : jul ? `🎄 ${r.antall} ${r.antall > 1 ? 'gaver' : 'gave'} under treet! Varebilen kjører ${r.antall > 1 ? 'dem' : 'den'} til naboene. +${r.antall} 🍪` : `🚚 Varebilen kjører ut med ${r.antall} ${navn(D.arr[arrNaa].vare).toLowerCase()}${r.antall > 1 ? 'er' : ''}!`, r.premier.length ? 5200 : 3000); }
    tegnPaaNytt(); return; }
  if (g === 'skinn') { if (L.velgSkinn(s, k.dataset.v || null)) { lagre(); if (bilKo.fase === 0) { lukkHandling(); synkVarebil(); synk(true); sprett.push({o: bil, t: 0}); } else { melding('Bilen bytter utseende når den er hjemme igjen. 🚚'); tegnPaaNytt(); } } return; }
  if (g === 'tavle') { lukkHandling(); visTavle(); return; }
  if (g === 'flytt') { startFlytt(u); return; }
  if (g === 'nyttBilde') { lukkHandling(); setTimeout(visBilde, 350); return; }
  if (g === 'mus') { musVelg(k.dataset.m); tegnPaaNytt(); return; }
  if (g === 'kast') { const r = L.kast(s, naa()); if (r.ok) { lagre(); synkBrygge(); tegnPaaNytt(); melding('🎣 Snøret er ute. Fisken biter om litt.', 2600); } return; }
  if (g === 'hal') { const r = L.halInn(s, naa()); if (r.ok) { lukkHandling(); gi(r); flyt('+1 ' + ikon(r.vare), brygge.gruppe.position.clone().setY(brygge.gruppe.position.y + 2.2)); melding('🐟 Du fikk en ' + navn(r.vare).toLowerCase() + '!', 2800); lagre(); synkBrygge(); synk(true); } return; }
  if (g === 'lukk') { lukkHandling(); return; }
  if (g === 'selgPynt') { const r = L.selgPynt(s, u.e.id); if (r.ok) { flyt('+' + r.mynter + ' 🪙', midtAv(u, 2)); lukkHandling(); synkKjopPynt(); lagre(); synk(true); } return; }
  if (g === 'marked') { lukkHandling(); visMarked(); return; }
  if (g === 'lager') { lukkHandling(); visLager(); return; }
});

/* ======================= Lager og markedsbu ======================= */
const dialoger = ['lager', 'marked', 'byggMeny', 'tavle'];
let forrigeFokus = null;
function aapneDialog(id) { lukkHandling(); forrigeFokus = document.activeElement; $(id).classList.add('vis'); if (window.EVNPauseInert) EVNPauseInert($(id)); const b = $(id).querySelector('.kryss'); if (b) b.focus({preventScroll: true}); }
function lukkDialog(id) { $(id).classList.remove('vis'); if (window.EVNPauseInert) EVNPauseInert(null); try { if (forrigeFokus && forrigeFokus.focus) forrigeFokus.focus({preventScroll: true}); } catch (e) {} }
document.querySelectorAll('[data-lukk]').forEach(b => b.addEventListener('click', () => lukkDialog(b.dataset.lukk)));
dialoger.forEach(id => $(id).addEventListener('click', e => { if (e.target === $(id)) lukkDialog(id); }));
const dialogApen = () => dialoger.some(id => $(id).classList.contains('vis'));
function lagerMaaler(type) { const k = L.kapasitet(s, type), b = L.bruk(s, type), f = Math.round(b / k * 100);
  return `<div><span>${type === 'silo' ? '🌾 Siloen' : '📦 Låven'}</span><b>${b} / ${k}</b><i class="${f >= 85 ? 'nesten' : ''}" style="--f:${f}%"></i><small>${type === 'silo' ? 'avlinger' : 'egg, for og mat'}</small></div>`; }
function varerSortert() { return Object.keys(s.lager).filter(v => s.lager[v] > 0).sort((a, b) => (L.lagerType(a) === L.lagerType(b) ? 0 : L.lagerType(a) === 'silo' ? -1 : 1) || navn(a).localeCompare(navn(b), 'nb')); }
function visLager() {
  $('lagerMaaler').innerHTML = lagerMaaler('silo') + lagerMaaler('lave');
  const v = varerSortert();
  $('lagerListe').innerHTML = v.length ? v.map(k => `<div class="rad"><span class="stort">${ikon(k)}</span><span class="midt">${navn(k)}<small>${L.lagerType(k) === 'silo' ? 'i siloen' : 'i låven'}</small></span><b style="font-size:22px">${s.lager[k]}</b></div>`).join('') : '<p>Lageret er tomt.</p>';
  if (!$('lager').classList.contains('vis')) aapneDialog('lager');
}
$('lagerTilMarked').addEventListener('click', () => { lukkDialog('lager'); visMarked(); });
$('lagerKnapp').addEventListener('click', visLager);
function visMarked() {
  $('markedMynter').textContent = s.mynter;
  const v = varerSortert().filter(L.kanSelge);
  $('markedListe').innerHTML = v.length ? v.map(k => `<div class="rad"><span class="stort">${ikon(k)}</span><span class="midt">${navn(k)}<small>Du har ${s.lager[k]} · ${D.pris(k)} 🪙 per stk.</small></span><button class="knapp" data-selg="${k}" data-n="1">Selg 1</button>${s.lager[k] > 1 ? `<button class="knapp lys" data-selg="${k}" data-n="${s.lager[k]}" aria-label="Selg alle ${s.lager[k]}">Alle</button>` : ''}</div>`).join('')
    : '<p>Du har ingenting å selge ennå. Høst, samle egg eller bak brød først.</p>';
  if (!$('marked').classList.contains('vis')) aapneDialog('marked');
}
$('markedListe').addEventListener('click', e => { const k = e.target.closest('[data-selg]'); if (!k) return; const v = k.dataset.selg, r = L.selg(s, v, +k.dataset.n);
  if (r.ok) { const m = ting.get('marked'); if (m) flyt('+' + r.mynter + ' 🪙', midtAv(m, 3.5)); lagre(); synk(); fremOppl('solgt'); const fokus = v; visMarked(); const b = $('markedListe').querySelector(`[data-selg="${fokus}"]`) || $('markedListe').querySelector('button') || $('marked').querySelector('.kryss'); b.focus({preventScroll: true}); } });

/* ======================= Slik får du XP (Even 9.11) ======================= */
function visXP() {
  aapneHandling(null, '⭐ Slik får du XP', () => {
    const r = [];
    for (const a of I_SPILLET.avlinger) { const A = D.avlinger[a]; r.push([A.ikon, 'Høst ' + A.navn.toLowerCase(), A.xp + ' XP per åker', A.nivaa]); }
    for (const d of I_SPILLET.dyr) { const A = D.dyr[d]; r.push([ikon(A.produkt), 'Hent ' + navn(A.produkt).toLowerCase(), A.xp + ' XP per ' + navn(A.produkt).toLowerCase(), A.nivaa]); }
    for (const v in D.oppskrifter) { const o = D.oppskrifter[v]; if (!I_SPILLET.bygg.includes(o.bygg) || D.erFor(v)) continue; r.push([ikon(v), 'Hent ' + navn(v).toLowerCase(), D.produktXP(v) + ' XP', o.nivaa]); }
    r.push(['📋', 'Lever bestillinger', 'mest XP av alt', D.bestillinger.nivaa]);
    const rader = r.map(([i, h, x, n]) => `<div class="rad"><span class="stort">${i}</span><span class="midt">${h}<small>${n > s.nivaa ? '🔒 Nivå ' + n : x}</small></span><b>${n > s.nivaa ? '' : '+' + x.split(' ')[0]}</b></div>`).join('');
    const neste = s.nivaa >= D.maksNivaa ? '' : `<p>Du har <b>${Math.floor(s.xp)} av ${D.xpNeste[s.nivaa]} XP</b>. Når streken er full, kommer du til nivå ${s.nivaa + 1}.</p>`;
    return neste + rader + '<p style="font-size:15px">Hønsefor og salg i markedsbua gir ikke XP, men du trenger dem for å få mer.</p>';
  });
}
$('pNivaa').addEventListener('click', visXP);
$('pNivaa').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); visXP(); } });

/* ======================= Byggemenyen ======================= */
// Viser alle bygg og dyrehus for nivå 1–10: bygd, kan bygges nå, eller hvilket nivå de kommer på. Øverst står det som kommer på neste nivå.
// Bingene for kyr og griser er ikke ferdig bygd fra start (Ivar 9.11). De kommer som egne bygg, større enn i testscenen.
const DYREHUS = [
  {navn: 'Hønsehuset', ikon: '🐔', nivaa: 1, bygd: () => true}
];
function nesteNivaaTekst() {
  if (s.nivaa >= D.maksNivaa) return 'Du er på høyeste nivå i denne versjonen. 🎉';
  const n = s.nivaa + 1, ting2 = [];
  for (const a in D.avlinger) if (D.avlinger[a].nivaa === n) ting2.push(D.avlinger[a].ikon + ' ' + D.avlinger[a].navn);
  for (const b in D.bygg) if (D.bygg[b].nivaa === n) ting2.push(D.bygg[b].ikon + ' ' + D.bygg[b].navn);
  DYREHUS.forEach(h => { if (h.nivaa === n) ting2.push(h.ikon + ' ' + h.navn); });
  for (const o of I_SPILLET.omrader) if (D.omrader[o].nivaa === n) ting2.push('🌿 ' + D.omrader[o].navn + ' kan kjøpes');
  if (D.ved(D.akre, n) > D.ved(D.akre, s.nivaa)) ting2.push('🟫 ' + (D.ved(D.akre, n) - D.ved(D.akre, s.nivaa)) + ' nye åkre');
  if (n === 4) ting2.push('📋 Bestillinger og varebil');
  return `<b>Nivå ${n}:</b> ` + (ting2.length ? ting2.join(', ') : 'mynter og XP') + ` · ${Math.max(0, D.xpNeste[s.nivaa] - Math.floor(s.xp))} XP igjen`;
}
function visByggMeny() {
  $('byggNeste').innerHTML = nesteNivaaTekst();
  const rad = (ikonT, navnT, under, knapp) => `<div class="rad"><span class="stort">${ikonT}</span><span class="midt">${navnT}<small>${under}</small></span>${knapp}</div>`;
  const eng = s.omrader.enga;   /* 0.9.8: områdene står øverst. De gir plass til nye bygg */
  const rader = I_SPILLET.omrader.map(id => { const E = D.omrader[id], O = OMR[id];
    return s.omrader[id] ? rad(O.ikon, E.navn, 'Kjøpt ✅', `<button class="knapp lys" data-vis="omr:${id}">Vis</button>`) : E.nivaa > s.nivaa ? rad(O.ikon, E.navn + ' (mer plass)', `🔒 Nivå ${E.nivaa} · ${E.pris} 🪙`, '')
      : rad(O.ikon, E.navn + ' (mer plass)', `${E.pris} 🪙${s.mynter < E.pris ? ' · du har ' + s.mynter : ''}`, `<button class="knapp gronn" data-vis="omr:${id}">Kjøp</button>`); });
  rader.push(...Object.keys(D.bygg).map(b => { const B = D.bygg[b], sb = s.bygg[b];
    if (B.arr && !sb) return '';   /* festens maskin vises bare når festen har startet */
    if (B.arr && !treSynlig(b)) return '';
    if (B.nivaa > D.maksNivaa) return '';   /* 0.39.2 (QA 21.11): bygg over maksnivået vises ikke (geitefjøset på nivå 26) */
    if (sb && sb.eid) return rad(B.ikon, B.navn, 'Bygd ✅', `<button class="knapp lys" data-vis="${b}">Vis</button>`);
    if (B.nivaa > s.nivaa) return rad(B.ikon, B.navn, `🔒 Nivå ${B.nivaa} · ${B.pris} 🪙`, '');
    if (!I_SPILLET.bygg.includes(b)) return rad(B.ikon, B.navn, `${B.pris} 🪙 · kommer i en senere versjon`, '');
    if (!ting.get(b)) return rad(B.ikon, B.navn, ...(() => { const neste = I_SPILLET.omrader.find(id => !s.omrader[id] && D.omrader[id].nivaa <= s.nivaa); return neste ? [`${B.pris} 🪙 · ingen ledig plass. Kjøp ${D.omrader[neste].navn} først ${OMR[neste].ikon}`, `<button class="knapp lys" data-vis="omr:${neste}">${D.omrader[neste].navn}</button>`] : [`${B.pris} 🪙 · ingen ledig plass. Flytt noe for å få plass ✋`, '']; })());
    return rad(B.ikon, B.navn, `${B.pris} 🪙${s.mynter < B.pris ? ' · du har ' + s.mynter : ''}`, `<button class="knapp gronn" data-vis="${b}">Bygg</button>`); }));
  DYREHUS.forEach(h => rader.push(h.bygd && h.bygd() ? rad(h.ikon, h.navn, 'Bygd ✅', '<button class="knapp lys" data-vis="honsehus">Vis</button>')
    : rad(h.ikon, h.navn, h.nivaa <= s.nivaa ? 'Kommer i neste versjon av spillet' : `🔒 Nivå ${h.nivaa}${h.pris ? ' · ' + h.pris + ' 🪙' : ''}`, '')));   /* 0.9.3: ikke vis lås og nivå når nivået er nådd, men bygget ikke er laget ennå */
  /* 0.26.0: pyntebutikken nederst i byggemenyen */
  rader.push(`<p style="margin:14px 0 4px"><b>🌷 Pyntebutikken</b>${s.nivaa < D.pyntNivaa ? ` · åpner på nivå ${D.pyntNivaa}` : ` · ${s.pynt.length} av ${D.pyntMaks} ting`}</p>`);
  if (s.nivaa >= D.pyntNivaa) Object.keys(D.pynt).forEach(p => { const P = D.pynt[p], n = s.pynt.filter(e => e.t === p).length, g = L.kanKjopePynt(s, p);
    rader.push(rad(P.ikon, P.navn, `${P.pris} 🪙${n ? ' · du har ' + n : ''}${g === 'mynter' ? ' · du har ' + s.mynter + ' 🪙' : g === 'fullt' ? ' · det er fullt' : ''}`, `<button class="knapp gronn" data-pynt="${p}" ${g ? 'disabled' : ''}>Kjøp</button>`)); });
  $('byggListe').innerHTML = rader.join('');
  if (!$('byggMeny').classList.contains('vis')) aapneDialog('byggMeny');
}
$('byggKnapp').addEventListener('click', visByggMeny);
$('byggListe').addEventListener('click', e => { const kp = e.target.closest('[data-pynt]'); if (!kp || kp.disabled) return;
  const r = L.kjopPynt(s, kp.dataset.pynt); if (!r.ok) return; lukkDialog('byggMeny'); synkKjopPynt(); lagre(); synk(true);
  const u = ting.get('kp-' + r.pynt.id); if (u) { flyt('-' + D.pynt[r.pynt.t].pris + ' 🪙', midtAv(u, 2)); kameraMaal = u.gruppe.position.clone(); startFlytt(u); } });   /* rett til «sett her», så du bestemmer plassen */
$('byggListe').addEventListener('click', e => { const k = e.target.closest('[data-vis]'); if (!k) return; if (k.dataset.vis.startsWith('omr:') || k.dataset.vis === 'enga') { const id = k.dataset.vis.replace('omr:', ''); lukkDialog('byggMeny'); kameraMaal = new THREE.Vector3(...OMR[id].midt); visOmradeKjop(id); return; } const u = ting.get(k.dataset.vis); lukkDialog('byggMeny'); if (!u) return;
  kameraMaal = u.gruppe.position.clone(); sprett.push({o: u.gruppe, t: 0}); bruk(u); });

/* ======================= Bestillinger (fase 2, progresjonsregel F5) ======================= */
function visTavle() {
  const t = naa();
  $('tavleListe').innerHTML = s.best.liste.map((o, i) => { const kan = L.kanLevere(s, i), bytt = L.boerByttes(s, i, t);
    const varer = Object.keys(o.varer).map(v => { const h = s.lager[v] || 0, ok = h >= o.varer[v]; return `<span class="${ok ? 'harnok' : 'mangler'}">${o.varer[v]} ${ikon(v)} ${navn(v).toLowerCase()} <small>(du har ${h})</small></span>`; }).join('<br>');
    return `<div class="rad best${kan ? ' klar' : ''}"><span class="midt">${varer}<small>Du får ${o.mynter} 🪙 og ${o.xp} XP${bytt ? ' · Vanskelig? Du kan bytte gratis.' : ''}</small></span><button class="knapp gronn" data-lever="${i}" ${kan ? '' : 'disabled'} aria-label="Send bestilling ${i + 1} med varebilen">🚚 Send</button><button class="knapp lys${bytt ? ' anbefalt' : ''}" data-bytt="${i}" aria-label="Bytt bestilling ${i + 1}">Bytt</button></div>`; }).join('') || '<p>Ingen bestillinger akkurat nå.</p>';
  if (!$('tavle').classList.contains('vis')) aapneDialog('tavle');
}
$('tavleKnapp').addEventListener('click', visTavle);
let tavleSperre = 0;
$('tavleListe').addEventListener('click', e => { const k = e.target.closest('button'); if (!k || k.disabled) return; const t = naa(), tv = ting.get('tavle');
  if (t < tavleSperre) return; tavleSperre = t + 600;   /* to raske trykk skal ikke sende eller bytte to bestillinger (QA 10.11) */
  if (k.dataset.lever !== undefined) { const r = L.lever(s, +k.dataset.lever, t); if (!r.ok) { visTavle(); return; }
    kjorLastebil(); melding(`🚚 Varebilen kjører ut med varene: +${r.mynter} 🪙 og +${r.xp} XP`, 3200); gi({xp: r.xp, nye: r.nye}, tv ? midtAv(tv, 3) : null); if (tv) robotJobb(tv);
    if (r.nye && r.nye.length) lukkDialog('tavle'); else { visTavle(); const b = $('tavleListe').querySelector('[data-lever]:not(:disabled)') || $('tavle').querySelector('.kryss'); if (b && sisteInput === 'tast') b.focus({preventScroll: true}); } }   /* fokus til neste «Send», aldri til «Bytt» (QA 10.11) */
  else if (k.dataset.bytt !== undefined) { if (L.byttBestilling(s, +k.dataset.bytt, t).ok) { lagre(); synk(true); visTavle(); melding('Ny bestilling! 📋'); } } });

/* ======================= Flytting (planens beslutning B3) ======================= */
let flytt = null, fotMesh = null;
function startFlytt(u) {
  lukkHandling(); if (!u.fot) return;
  if (!fotMesh) { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); fotMesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color: 0x4cd137, transparent: true, opacity: 0.45, depthWrite: false})); fotMesh.renderOrder = 2; scene.add(fotMesh); }
  flytt = {u, x0: u.x, z0: u.z, r0: u.r, x: u.x, z: u.z, r: u.r};
  $('flyttSnu').hidden = u.type === 'aker' || u.type === 'silo' || u.type === 'honsehus' || u.type === 'hundehus';
  $('flyttLinje').classList.add('vis'); $('flyttTekst').textContent = `Dra, eller trykk der du vil ha ${u.type === 'aker' ? 'åkeren' : u.type === 'silo' ? 'siloen' : u.type === 'honsehus' ? 'hønsehuset' : u.type === 'pynt' ? D.gave.pyntNavn[u.pid].toLowerCase() : u.type === 'kpynt' ? D.pynt[u.e.t].navn.toLowerCase() : u.type === 'hundehus' ? 'hundehuset' : D.bygg[u.id].navn.toLowerCase()}. Grønt betyr ledig.`;
  oppdaterFlytt(); $('flyttOk').focus({preventScroll: true});
}
function oppdaterFlytt() { const {u} = flytt; u.gruppe.position.set(flytt.x, 0, flytt.z); u.gruppe.rotation.y = flytt.r * Math.PI / 2;
  const p = fotRekt(u, flytt.x, flytt.z, flytt.r); flytt.ok = erLedig(u, flytt.x, flytt.z, flytt.r);
  fotMesh.visible = true; fotMesh.position.set((p[0] + p[1]) / 2, 0.08, (p[2] + p[3]) / 2); fotMesh.scale.set(p[1] - p[0], 1, p[3] - p[2]); fotMesh.material.color.set(flytt.ok ? 0x4cd137 : 0xe84118);
  $('flyttOk').disabled = !flytt.ok; }
function sluttFlytt(behold) {
  const {u} = flytt;
  if (behold && flytt.ok) { plasser(u, flytt.x, flytt.z, flytt.r);
    if (u.type === 'aker') { const f = s.akre.find(a => a.id === u.id); f.x = u.x; f.z = u.z; } else if (u.type === 'bygg') { Object.assign(s.bygg[u.id], {x: u.x, z: u.z, r: u.r}); if (DYRHUS[u.id]) synkKyr(); } else if (u.type === 'silo') s.plasser.silo = {x: u.x, z: u.z, r: u.r}; else if (u.type === 'oppd') s.plasser.oppd = {x: u.x, z: u.z, r: u.r}; else if (u.type === 'gamebil') s.plasser.gamebil = {x: u.x, z: u.z, r: u.r}; else if (u.type === 'hundehus') s.plasser.hundehus = {x: u.x, z: u.z, r: u.r}; else if (u.type === 'honsehus') { s.plasser.honsehus = {x: u.x, z: u.z, r: 0}; flyttHoner(u); } else if (u.type === 'pynt') s.gaver.pynt[u.pid] = {x: u.x, z: u.z, r: u.r}; else if (u.type === 'kpynt') Object.assign(u.e, {x: u.x, z: u.z, r: u.r});
    lagre(); robotJobb(u); melding('Flyttet! ✋'); }
  else plasser(u, flytt.x0, flytt.z0, flytt.r0);
  flytt = null; fotMesh.visible = false; $('flyttLinje').classList.remove('vis');
}
$('flyttOk').addEventListener('click', () => sluttFlytt(true));
$('flyttAvbryt').addEventListener('click', () => sluttFlytt(false));
$('flyttSnu').addEventListener('click', () => { flytt.r = (flytt.r + 1) % 4; oppdaterFlytt(); });
const bakkePlan = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), _treff = new THREE.Vector3();
// Dra med finger eller mus flytter tingen (kameraet står stille så lenge flyttingen pågår)
const _dra = new THREE.Raycaster(), _ndc = new THREE.Vector2();
window.spillDra = (x, y) => { if (!flytt) return false; _ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); _dra.setFromCamera(_ndc, camera); flyttTil(_dra); return true; };
function flyttTil(ray) { if (!ray.ray.intersectPlane(bakkePlan, _treff)) return; flytt.x = Math.round(_treff.x * 4) / 4; flytt.z = Math.round(_treff.z * 4) / 4; oppdaterFlytt(); }

/* ======================= Trykk på gården ======================= */
let startet = false, pauset = false, sisteInput = 'mus';
addEventListener('keydown', () => { sisteInput = 'tast'; }, true);
addEventListener('pointerdown', () => { sisteInput = 'mus'; }, true);
function tingFor(o) {
  if (!o) return null;
  for (const u of ting.values()) if (u.gruppe === o) return u;
  if (o.userData.art === 'hone' || o.userData.art === 'kylling' || o.userData.kat === 'honsehus') return ting.get('honsehus');
  if (o.userData.art2 === 'ku') return ting.get('fjos');
  if (o.userData.art2 === 'gris') return ting.get('grisebinge');
  if (o.userData.art2 === 'sau') return ting.get('sauefjos');
  if (o.userData.art2 === 'geit') return ting.get('geitefjos');
  if (o.userData.kat === 'laave') return ting.get('laave');
  if (o.userData.kat === 'markedsbod') return ting.get('marked');
  return null;
}
function bruk(u) {
  if (!u) return;
  if (u.type !== 'honsehus' && u.type !== 'laave') sprett.push({o: u.gruppe, t: 0}); else if (u.hus) sprett.push({o: u.hus, t: 0});
  if (u.type === 'aker') visAker(u);
  else if (u.type === 'honsehus') visDyr(u, 'hone');
  else if (u.type === 'bygg' && DYRHUS[u.id] && s.bygg[u.id].eid) visDyr(u, DYRHUS[u.id].art);
  else if (u.type === 'bygg') visBygg(u);
  else if (u.type === 'silo' || u.type === 'laave') visLager();
  else if (u.type === 'hundehus') aapneHandling(u, '🐶 Huset til Syltetøy', () => '<p>Her bor gårdshunden Syltetøy. Hun følger roboten rundt på gården. Trykk på henne, så blir hun glad!</p><div class="knapper"><button class="knapp lys" data-g="flytt">✋ Flytt huset</button></div>');
  else if (u.type === 'marked') { visMarked(); fremOppl('marked'); }
  else if (u.type === 'varebil' && (arrNaa || Object.keys(s.skinn.eid).length)) visVarebil(u);
  else if (u.type === 'tavle' || (u.type === 'varebil' && ting.get('tavle'))) visTavle();
  else if (u.type === 'varebil') melding(`🚚 Dette er varebilen din. Fra nivå ${D.bestillinger.nivaa} kjører den ut med bestillingene.`, 3200);
  else if (u.type === 'gave') visGave();
  else if (u.type === 'post') visBrev();
  else if (u.type === 'oppd') visOppdrag();
  else if (u.type === 'gamebil') visGamebil();
  else if (u.type === 'pynt') visPynt(u);
  else if (u.type === 'kpynt') visKjopPynt(u);
}
window.spillTrykk = (o, t, ray) => {
  if (!startet || pauset || undertrykkTrykk || draModus || (window.tivoliAktiv && tivoliAktiv())) return true;   /* et drag håndteres i sluttDra. 0.45.0: ikke mens du er på Tivoliet */
  if (flytt) { flyttTil(ray); return true; }
  if (o && o.userData.katt) { kundeTrykk(); return true; }
  if (o && brygge && o === brygge.gruppe) { kameraMaal = brygge.gruppe.position.clone(); visBrygge(); return true; }
  if (o && nabo.g && o === nabo.g) { naboTrykk(); return true; }
  if (o && snoG && o === snoG) { kameraMaal = snoG.position.clone(); snoTrykk(); return true; }
  if (o && nisseG && o === nisseG) { nisseTrykk(); return true; }
  if (o && o === hund) { hundTrykk(); return true; }
  if (o && hundHaug && o === hundHaug) { hundHentSkatt(); return true; }
  if (o && rev && (o === revehus || o === rev)) { if (revInne()) { revUteTil = performance.now() + 9000; rev.visible = true; revSett(...REV_HJEM); rev.rotation.y = Math.PI / 2 + 0.35; } o = rev; }   /* 0.23.0: et trykk på huset henter Rebus ut */
  if (o === rev) { if (s.oppl.steg >= OPPL.length && s.nivaa >= D.rebus.nivaa) visGate(); else { if (!revGang) hilsRev(false); visOppl(true); } return true; }
  if (o && o.userData.omrade && ['eng', 'skog', 'jorde', 'jorde2', 'jorde3', 'jorde4', 'elv'].includes(o.userData.omrade.tema)) { visOmradeKjop({eng: 'enga', skog: 'skogkanten', jorde: 'jordet', jorde2: 'ostjordet', jorde3: 'bakjordet', jorde4: 'frukthagen', elv: 'elvebredden'}[o.userData.omrade.tema]); return true; }
  const u = tingFor(o);
  if (u) { if (o && o.userData.art) { o.userData.hopp = 0.4; } bruk(u); return true; }
  lukkHandling();
  return !o || !o.userData.omrade ? !!o : false;   // «Til salgs»-skilt viser fortsatt områdeinfo fra testscenen
};

/* ======================= Tastatur (T2) ======================= */
// Piltastene velger ting på gården (kameraet følger med), Enter bruker den. L åpner lageret.
let valgtI = -1;
function velgbare() { return [...s.akre.map(f => ting.get(f.id)), ...I_SPILLET.bygg.map(b => ting.get(b)), ting.get('honsehus'), ting.get('silo'), ting.get('marked'), ting.get('tavle'), ting.get('oppd'), ting.get('gamebil'), ting.get('varebil')].filter(Boolean); }   /* 0.20.2 (QA 17.11): varebilen kan velges med tastaturet, så festen kan brukes uten mus */
let kameraMaal = null;
addEventListener('keydown', e => {
  if (!startet || pauset || dialogApen() || $('evnPause') && $('evnPause').classList.contains('vis') || $('feil').classList.contains('vis')) return;
  if (window.tivoliAktiv && tivoliAktiv()) return;   /* 0.45.3 (QA 9.12): gårdstastene virker ikke på Tivoliet */
  if (nivaaVises && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) { e.preventDefault(); clearTimeout(nivaaTimer); visNesteNivaa(); return; }
  if (flytt) { const st = {ArrowLeft: [-0.5, 0], ArrowRight: [0.5, 0], ArrowUp: [0, -0.5], ArrowDown: [0, 0.5]}[e.key];
    if (st) { e.preventDefault(); const c = Math.cos(cam.yaw), sn = Math.sin(cam.yaw); flytt.x += st[0] * c + st[1] * sn; flytt.z += -st[0] * sn + st[1] * c; flytt.x = Math.round(flytt.x * 4) / 4; flytt.z = Math.round(flytt.z * 4) / 4; oppdaterFlytt(); }
    if (e.key === 'r' || e.key === 'R') { if (!$('flyttSnu').hidden) { flytt.r = (flytt.r + 1) % 4; oppdaterFlytt(); } }
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); sluttFlytt(false); }
    return; }
  if (e.key === 'Escape' && $('handling').classList.contains('vis')) { e.preventDefault(); e.stopImmediatePropagation(); lukkHandling(); return; }
  if (e.key === 'l' || e.key === 'L') { e.preventDefault(); visLager(); return; }
  if (e.key === 'b' || e.key === 'B') { e.preventDefault(); visByggMeny(); return; }
  if ((e.key === 't' || e.key === 'T') && s.nivaa >= D.bestillinger.nivaa) { e.preventDefault(); visTavle(); return; }
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { if ($('handling').contains(document.activeElement) && document.activeElement.tagName === 'BUTTON' && false) return;
    e.preventDefault(); const v = velgbare(); valgtI = (valgtI + (e.key === 'ArrowRight' ? 1 : v.length - 1)) % v.length; const u = v[valgtI]; kameraMaal = u.gruppe.position.clone(); sprett.push({o: u.gruppe, t: 0}); bruk(u); }
});
dialoger.forEach(id => $(id).addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); lukkDialog(id); } }));

/* ======================= Opplæring med Rebus ======================= */
// Kort og frivillig: fem steg, ett om gangen. Steget går videre når spilleren har gjort det. Kan lukkes og hentes fram ved å trykke på reven.
const OPPL = [
  {tekst: '<b>Hei, nabo!</b> Jeg er Rebus, og jeg bor i skogkanten. Skal vi gjøre denne lille gården til den fineste i hele Elvedal? Trykk på en åker og <b>plant hvete</b>. 🌾', maal: () => ting.get(s.akre[0].id)},
  {tekst: 'Bra! Mens hveten vokser, kan du trykke på <b>hønsehuset</b> og gi hønene mat. 🐔', maal: () => ting.get('honsehus')},
  {tekst: 'Hønene spiser og legger egg. Når hveten blir <b>gul</b>, trykker du på åkeren for å <b>høste</b>.', maal: () => { const f = s.akre.find(a => a.avling) || s.akre[0]; return ting.get(f.id); }},
  {tekst: 'Supert! Når hønseforet tar slutt, lager du nytt av hvete i <b>forkvernen</b>. Prøv nå! ⚙️', maal: () => ting.get('forkvern')},
  {tekst: 'Du kan <b>selge</b> det du ikke trenger i <b>markedsbua</b>. Da får du mynter til nye ting. Lykke til, nabo! 🦊', maal: () => ting.get('marked')}
];
let opplSkjult = false;
function visOppl(tving) {
  const st = s.oppl.steg; if (st >= OPPL.length) { if (tving) { $('revTekst').innerHTML = 'Hei igjen, nabo! Husk å <b>mate hønene</b> og <b>selge</b> det du ikke trenger. Du er flink! 🦊'; $('revTips').classList.add('vis'); clearTimeout(visOppl.t); visOppl.t = setTimeout(() => $('revTips').classList.remove('vis'), 6000); } return; }
  if (tving) opplSkjult = false;
  if (opplSkjult) { $('revTips').classList.remove('vis'); if (pil) pil.visible = false; return; }
  $('revTekst').innerHTML = OPPL[st].tekst; $('revTips').classList.add('vis');
  if (!pil) { pil = new THREE.Sprite(new THREE.SpriteMaterial({map: pilTex, depthTest: false, transparent: true})); pil.scale.setScalar(1.3); pil.renderOrder = 11; scene.add(pil); }
  const u = OPPL[st].maal(); pil.visible = !!u; if (u) pil.userData.u = u;
}
function fremOppl(hva) {
  const st = s.oppl.steg; if (st >= OPPL.length) return;
  const ok = [() => s.akre.some(f => f.avling) || s.stat.hostet > 0, () => (s.dyr.hone || []).some(d => d.slutt !== null) || s.stat.egg > 0, () => s.stat.hostet > 0,
    () => s.bygg.forkvern.ko.length > 0 || s.stat.laget > 0, () => hva === 'marked' || hva === 'solgt' || s.stat.solgt > 0][st]();
  if (ok) { s.oppl.steg++; lagre(); if (s.oppl.steg >= OPPL.length) { $('revTips').classList.remove('vis'); if (pil) pil.visible = false; if (rev) hilsRev(false); return; } opplSkjult = false; visOppl(); }
}
$('revLukk').addEventListener('click', () => { opplSkjult = true; $('revTips').classList.remove('vis'); if (pil) pil.visible = false; });

/* ======================= Hver bildeoppdatering ======================= */
let synkT = 0, lagreT = 0;
window.spillPauset = () => pauset;
window.spillOppdater = (dt, t) => {
  for (const u of ikonListe()) u.ikon.position.y = u.ikon.userData.y0 + Math.sin(t * 3 + u.gruppe.position.x) * 0.12;
  if (pil && pil.visible && pil.userData.u) { const p = pil.userData.u.gruppe.position, h = pil.userData.u.hoyde || 3; pil.position.set(p.x, h + 1.2 + Math.abs(Math.sin(t * 4)) * 0.6, p.z); }
  if (kameraMaal) { cam.target.lerp(_p.set(kameraMaal.x, 0, kameraMaal.z), Math.min(1, dt * 5)); plasserKamera(); if (cam.target.distanceTo(_p) < 0.05) kameraMaal = null; }
  oppdaterBil(dt); oppdaterKunde(dt, t); oppdaterNabo(dt, t); oppdaterRev(dt, t); oppdaterNisse(dt, t); oppdaterHund(dt, t); oppdaterBrygge(dt, t); if ((epleTikk += dt) > 1) { epleTikk = 0; synkEpletre(); } oppdaterBier(t);
  if (ADMIN) { try { oppdaterAdmin(dt, t); } catch (e) { if (!adm.feilVist) { adm.feilVist = true; console.warn('admin', e); } } }   /* 0.24.1: en feil i admin skal aldri stoppe spillet */
  if (gaveVent > 0 && startet && !pauset) { gaveVent -= dt; if (gaveVent <= 0) leverGaver('Blomst'); }   /* kommer hun ikke innen ett minutt, står gaven der likevel */
  synkT += dt; if (synkT > 0.25) { synkT = 0; synk(); oppdaterTider(); }
  lagreT += dt; if (lagreT > 15 && startet) { lagreT = 0; lagre(); }
};
addEventListener('pagehide', lagre);
document.addEventListener('visibilitychange', () => { if (document.hidden) lagre(); else { sjekkAnnenFane(); L.normaliserTid(s, naa()); synk(true); } });
addEventListener('focus', sjekkAnnenFane);

/* ======================= Start ======================= */
// Verden bygges før startkortet vises. Roboten og reven lastes i bakgrunnen og dukker opp når de er klare.
window.spillKlar = () => {};
$('startBtn').textContent = forste.ny ? '▶ Start' : '▶ Til gården';
$('versjon').textContent = 'Versjon ' + SPILLVERSJON + (TESTMODUS ? ' · testmodus' : '');
function borteTekst() {
  const t = naa(); if (forste.ny || t - sistSett < 60000) return '';
  const deler = [], modne = s.akre.filter(f => L.akerStatus(f, t) === 'moden').length, egg = (s.dyr.hone || []).filter(d => L.dyrStatus(d, t) === 'klar').length;
  let ferdig = 0; for (const b in s.bygg) ferdig += s.bygg[b].ko.filter(j => t >= j.slutt).length;
  if (modne) deler.push(`${modne} ${modne === 1 ? 'åker er moden' : 'åkre er modne'}`); if (egg) deler.push(`${egg} egg er klare`); if (ferdig) deler.push(`${ferdig} ${ferdig === 1 ? 'vare er ferdig' : 'varer er ferdige'}`);
  return deler.length ? 'Mens du var borte: ' + deler.join(', ') + '. 🌞' : '';
}
$('startBtn').addEventListener('click', () => {
  if (startet) return;
  startet = true; setTimeout(ecoinAvstem, 1500);
  const ryddet = L.arrRydd(s, MANED());   /* 0.21.2. 0.21.3 (QA 18.11): ryddes før «Mens du var borte» telles. Meldingen venter til spillet ikke er pauset */
   $('start').classList.remove('vis'); $('last').style.display = 'none'; $('hud').hidden = false; $('hoyre').hidden = false; layoutHud(); setTimeout(layoutHud, 400);
  try { document.dispatchEvent(new Event('evn-start')); } catch (e) {}
  lagre(); synk(true);
  if (forste.reddet) melding('Den gamle lagringen kunne ikke leses. Den er tatt vare på, og du starter en ny gård.', 5000);
  else { const b = borteTekst();
    if (ryddet.antall) { const vis = () => { if (pauset) { setTimeout(vis, 500); return; }   /* venter til pausekortet er borte, og til revens tips har fått plassen sin */
        melding(`🚚 Festen er over. Bilen hentet ${Object.keys(ryddet.varer).map(v => ryddet.varer[v] + ' ' + (ryddet.varer[v] === 1 ? navn(v).toLowerCase() : (D.varer[v].flertall || navn(v).toLowerCase() + 'er'))).join(' og ')} som var til overs. Du fikk ${ryddet.mynter} mynter.`, 6000); if (b) setTimeout(() => melding(b, 5000), 6300); }; setTimeout(vis, 1500); }
    else if (b) melding(b, 5000); }
  if (s.oppl.steg < OPPL.length) setTimeout(() => { visOppl(); if (rev && s.oppl.steg === 0) hilsRev(false); }, 600);
  try { renderer.domElement.focus({preventScroll: true}); } catch (e) {}
});

/* ======================= Felles pause, nullstilling og feilkort ======================= */
addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !startet || $('evnPause').classList.contains('vis')) return;
  const d = dialoger.find(id => $(id).classList.contains('vis'));
  if (d) { e.preventDefault(); e.stopImmediatePropagation(); lukkDialog(d); return; }
  if (flytt) { e.preventDefault(); e.stopImmediatePropagation(); sluttFlytt(false); return; }
  if ($('handling').classList.contains('vis')) { e.preventDefault(); e.stopImmediatePropagation(); lukkHandling(); }
}, true);   /* QA 9.11 (T2): Esc lukker det som er åpent i stedet for å åpne pausen over det */
window.__evnP = EVNPause({
  mappe: TESTMODUS ? 'min-bondegard-test' : 'min-bondegard', avsluttId: 'evnAvslutt',
  tema: {panel: 'rgba(31,74,28,.97)', ink: '#fff', hi: '#ffd23f', btn: '#ffd23f', btnInk: '#3b2a00', font: "'Nunito', system-ui, sans-serif", head: "'Lilita One', sans-serif", headW: 400},
  knapp: b => { b.className = 'rund'; b.style.cssText = 'padding:0;font-size:22px'; $('hoyre').insertBefore(b, $('evnAvslutt')); },
  // Pausen legger seg ikke over feilkortet, flyttingen eller feiringen
  kanPause: () => startet && !$('feil').classList.contains('vis'),
  // Aktiv spilletid (ST2): ikke i pause, ikke med lageret eller markedsbua åpen, ikke før spillet er startet
  aktiv: () => startet && !pauset && !dialogApen(),
  pause: () => { { const m = $('melding'); if (m.classList.contains('vis')) { meldingVent.push([m.textContent, 3500, true]); m.classList.remove('vis'); clearTimeout(melding.t); } if (meldingKo) { meldingVent.push(...meldingKo); meldingKo = null; } } pauset = true; if (draModus) { const m = draModus; draModus = null; draIkon(null); undertrykkTrykk = true; if (m.n) gi(m.type === 'host' ? {xp: m.xp, nye: m.nye} : null, midtAv(ting.get(s.akre[[...m.ferdige][0]].id), 2.2)); } lagre(); if (flytt) sluttFlytt(false); dialoger.forEach(id => { if ($(id).classList.contains('vis')) { $(id).classList.remove('vis'); if (window.EVNPauseInert) EVNPauseInert(null); } }); lukkHandling(); },   /* QA 9.11 (T2): pausen legger seg ikke over en åpen dialog */
  fortsett: () => { pauset = false; undertrykkTrykk = false; L.normaliserTid(s, naa()); synk(true); if (meldingVent.length) { const syn = meldingVent.filter(x => x[2]).slice(-1), ko = [...syn, ...meldingVent.filter(x => !x[2]).slice(-3)]; meldingVent = []; meldingKo = ko; setTimeout(() => spillKo(ko), 300); } },   /* 0.39.3: meldingene vises etter hverandre, høyst de tre siste. 0.39.4: én om gangen i en kø, og meldingen som var synlig da pausen begynte, kommer først */
  lagre,
  styring: () => document.documentElement.classList.contains('touch')
    ? '👆 Trykk på en åker, et dyr eller et hus<br>✋ Dra med én finger for å flytte deg<br>🤏 Knip med to fingre for å zoome<br>📦 Lageret: knappen øverst til høyre<br>🦊 Trykk på Rebus for et tips'
    : '🖱️ Klikk på en åker, et dyr eller et hus<br>Dra for å flytte deg, rull for å zoome<br>⬅️➡️ Velg ting · Enter: bruk<br>B: bygg · L: lageret · T: bestillinger · P eller Esc: pause<br>🦊 Klikk på Rebus for et tips'
});
EVNNullstill({
  nokler: [LAGRING, LAGRING + '-kopi', LAGRING + '-kopi2'],
  tema: {panel: '#2f6b2a', ink: '#fff', hi: '#ffd23f', btn: '#ffd23f', btnInk: '#3b2a00', font: "'Nunito', system-ui, sans-serif", head: "'Lilita One', sans-serif", headW: 400},
  tekst: 'Hele gården, myntene, nivået og alt i lageret blir borte.',
  harLagring: () => !forste.ny || s.nivaa > 1 || s.stat.hostet > 0,
  plasser: el => $('evnTilbake').after(el),
  vis: () => $('start').classList.contains('vis')
});
let feilVist = false;
function visFeil() { if (feilVist || window.MB_INGEN_WEBGL) return; feilVist = true; try { if (startet) lagre(); } catch (er) {} try { if (window.EVNPauseInert) EVNPauseInert($('feil')); } catch (er) {} $('feil').classList.add('vis'); $('feilLast').focus(); }
addEventListener('error', e => { if (e.error) visFeil(); });
addEventListener('unhandledrejection', visFeil);
$('feilLast').addEventListener('click', () => location.reload());
document.addEventListener('focusin', e => { if ($('feil').classList.contains('vis') && !$('feil').contains(e.target)) $('feilLast').focus(); }, true);
// Trykk på grensesnittet skal ikke flytte kameraet eller trykke på gården bak
['hud', 'hoyre', 'handling', 'revTips', 'flyttLinje', 'nivaaOpp', 'melding'].forEach(id => ['pointerdown', 'wheel'].forEach(ev => $(id).addEventListener(ev, e => e.stopPropagation(), {passive: true})));

/* ======================= Bygg verden og start løkka ======================= */
bygg();
if (innerWidth < innerHeight) { cam.target.set(3.2, 0, -1.2); cam.dist = 74; plasserKamera(); }   /* høykant: hele tunet i bildet */
lagAkerProto(); finnFasteTing(); finnHinder(); plasserAlt(); lagEgg(); synk(true);
loop();

/* ======================= Admin (0.18.0, Even 16.11) =======================
   Bare i den private forhåndsvisningen (window.MB_ADMIN settes av byggeskriptet) og i testmodus med ?test&admin.
   Finnes ikke for vanlige spillere på evnstudio.no. Det admin gir, er ikke en del av spillets økonomi. */
function admLagre(f) { const l = admLager(); f(l); try { localStorage.setItem('mb-admin', JSON.stringify(l)); } catch (e) {} }
const admPlantNivaa = {}; for (const a in D.avlinger) admPlantNivaa[a] = D.avlinger[a].nivaa;   /* de vanlige nivåene, så «Slett» kan sette dem tilbake */
function admPlanter() { const paa = !!admLager().planter; for (const a in D.avlinger) D.avlinger[a].nivaa = paa ? 1 : admPlantNivaa[a]; }   /* alle plantene kan plantes uansett nivå */
/* 0.20.3 (Even 17.11): «Slett» tar bort det admin har gitt. Det du har tjent selv, beholder du */
function admSlettSkinn(id) {
  admLagre(l => { l.skinn = (l.skinn || []).filter(x => x !== id); });
  const tjent = Object.keys(D.arr).some(a => D.arr[a].trinn.some((tr, i) => tr.premie === 'skinn' && tr.skinn === id && i < L.arrTrinn(s, a)));
  if (!tjent) { delete s.skinn.eid[id]; if (s.skinn.valgt === id) s.skinn.valgt = null; }
  return !tjent;
}
function admSlettArr(id) {   /* 0.37.0: felles for Bursdagsfesten og Vinter i Elvedal */
  const A = D.arr[id], l = admLager(), f = l[id]; if (!f || !s.arr[id]) return false;
  s.arr[id].levert = Math.min(s.arr[id].levert, f.levert);
  const n = L.arrTrinn(s, id);
  A.trinn.forEach((tr, i) => { if (i < n) return; if (tr.premie === 'skinn' && !(l.skinn || []).includes(tr.skinn)) { delete s.skinn.eid[tr.skinn]; if (s.skinn.valgt === tr.skinn) s.skinn.valgt = null; } if (tr.premie === 'pynt') delete s.gaver.pynt[tr.pynt]; });
  const eide = f.bygg || (f.bord ? [A.bygg] : []);
  arrBygg(id).forEach(b => { if (!eide.includes(b) && s.bygg[b]) { s.bygg[b].eid = false; s.bygg[b].ko = []; } });
  s.lager[A.vare] = Math.max(0, (s.lager[A.vare] || 0) - 5);
  admLagre(x => { delete x[id]; });
  return true;
}
const arrBygg = id => Object.keys(D.bygg).filter(b => D.bygg[b].arr === id && !D.bygg[b].tre);
function admArr(id) {   /* alle premiene fra en fest, og festens bygg ferdig bygd */
  const A = D.arr[id];
  if (!admLager()[id]) admLagre(l => { l[id] = {levert: s.arr[id] ? s.arr[id].levert : 0, bygg: arrBygg(id).filter(b => s.bygg[b] && s.bygg[b].eid)}; });   /* husker hva du hadde fra før */
  for (let i = 0; i < 400 && s.nivaa < A.nivaa; i++) L.giXP(s, 5, naa());   /* festen krever nivå 3, ellers tas premiene ikke vare på i lagringen */
  L.arrStart(s, id); s.arr[id].levert = Math.max(s.arr[id].levert, A.trinn[A.trinn.length - 1].n);
  arrBygg(id).forEach(b => { if (s.bygg[b]) s.bygg[b].eid = true; });
  A.trinn.forEach(tr => { if (tr.premie === 'skinn') s.skinn.eid[tr.skinn] = true; if (tr.premie === 'pynt' && !s.gaver.pynt[tr.pynt]) s.gaver.pynt[tr.pynt] = {x: null, z: null, r: 0}; });
  s.lager[A.vare] = (s.lager[A.vare] || 0) + 5; const sk = A.trinn.find(tr => tr.premie === 'skinn'); if (sk) L.velgSkinn(s, sk.skinn);
}
function admSkinn() { (admLager().skinn || []).forEach(id => { if (D.skinn[id]) s.skinn.eid[id] = true; }); }
function visAdmin() {
  aapneHandling(null, '👑 Admin', () => `<p>Her bestemmer du. Dette finnes bare i testversjonen.</p>
    <div class="rad"><span class="stort">❄️</span><span class="midt">Vinter i Elvedal<small>${admLager().vinter ? 'Er på: det er desember, med snø og juleevent' : 'Gjør det desember: snø, is på elva og juleeventet'}</small></span><button class="knapp ${admLager().vinter ? 'lys' : 'gronn'}" data-g="adm" data-v="vinter" type="button">${admLager().vinter ? 'Slå av' : 'Slå på'}</button></div>
    <div class="rad"><span class="stort">🪙</span><span class="midt">Myntregn<small>Det regner mynter over gården</small></span><button class="knapp" data-g="adm" data-v="regn" type="button">Start</button></div>
    <div class="rad"><span class="stort">🚚</span><span class="midt">Bilkaos<small>Alle bilene kommer på én gang</small></span><button class="knapp" data-g="adm" data-v="biler" type="button">Start</button></div>
    <div class="rad"><span class="stort">🐔</span><span class="midt">Kjempedyr<small>Dyrene blir kjempestore en liten stund</small></span><button class="knapp" data-g="adm" data-v="kjempe" type="button">Start</button></div>
    <div class="rad"><span class="stort">⏩</span><span class="midt">Alt ferdig nå<small>Åkre, dyr og bygg blir ferdige med en gang</small></span><button class="knapp" data-g="adm" data-v="ferdig" type="button">Start</button></div>
    <div class="rad"><span class="stort">✖️</span><span class="midt">5 ganger mynter<small>${adm.x5 ? 'Er på' : 'Er av'}</small></span><button class="knapp" data-g="adm" data-v="x5" type="button">${adm.x5 ? 'Slå av' : 'Slå på'}</button></div>
    <div class="rad"><span class="stort">👑</span><span class="midt">Premium<small>${admLager().premium ? 'Er på: gullgård, superbonde og premium-pakka' : 'Gullgård, superbonde og premium-pakka. Gratis for deg'}</small></span><button class="knapp ${admLager().premium ? 'lys' : 'gronn'}" data-g="adm" data-v="premium" type="button">${admLager().premium ? 'Slå av' : 'Slå på'}</button></div>
    <div class="rad"><span class="stort">🚚</span><span class="midt">Biler<small>Få bilene og ta dem på</small></span><button class="knapp" data-g="adm" data-v="visBiler" type="button">Åpne</button></div>
    <div class="rad"><span class="stort">📦</span><span class="midt">Varer<small>Få varer rett i lageret</small></span><button class="knapp" data-g="adm" data-v="visVarer" type="button">Åpne</button></div>
    <div class="rad"><span class="stort">🏠</span><span class="midt">Bygg<small>Få byggene uten å betale</small></span><button class="knapp" data-g="adm" data-v="visBygg" type="button">Åpne</button></div>
    <div class="rad"><span class="stort">🆓</span><span class="midt">Lage uten råvarer<small>${adm.gratis ? 'Er på' : 'Er av'}</small></span><button class="knapp" data-g="adm" data-v="gratis" type="button">${adm.gratis ? 'Slå av' : 'Slå på'}</button></div>
    <div class="rad"><span class="stort">🎉</span><span class="midt">Alle bursdagstingene<small>Festbordet, hatter, kake, bil og pynt</small></span><button class="knapp" data-g="adm" data-v="bursdag" type="button" ${admLager().bursdag ? 'disabled' : ''}>Få</button><button class="knapp" data-g="adm" data-v="bursdagSlett" type="button" ${admLager().bursdag ? '' : 'disabled'}>Slett</button></div>
    <div class="rad"><span class="stort">⛄</span><span class="midt">Nedtelling<small>${admLager().ned ? 'Er på: Rebus bygger snømannen i november' : 'Se snømannen og nedtellingen før den siste uka i november'}</small></span><button class="knapp ${admLager().ned ? 'lys' : 'gronn'}" data-g="adm" data-v="ned" type="button">${admLager().ned ? 'Slå av' : 'Slå på'}</button></div>
    <div class="rad"><span class="stort">📅</span><span class="midt">Alle lukene i julekalenderen<small>Åpner alle 24 luker, med gullstjernen. Slå på vinteren for å se dem</small></span><button class="knapp" data-g="adm" data-v="kal" type="button" ${s.kal.apnet.length >= 24 ? 'disabled' : ''}>Få</button><button class="knapp" data-g="adm" data-v="kalSlett" type="button" ${s.kal.apnet.length || s.kal.stjerne ? '' : 'disabled'}>Slett</button></div>
    <div class="rad"><span class="stort">🎄</span><span class="midt">Alle juletingene<small>Maskinene, nisseluer, pepperkakehus, juletreet med all pynt og julesleden. Slå på vinteren for å se dem</small></span><button class="knapp" data-g="adm" data-v="jul" type="button" ${admLager().jul ? 'disabled' : ''}>Få</button><button class="knapp" data-g="adm" data-v="julSlett" type="button" ${admLager().jul ? '' : 'disabled'}>Slett</button></div>
    <div class="rad"><span class="stort">🌱</span><span class="midt">Alle plantene<small>${admLager().planter ? 'Du kan plante alt' : 'Plant alt, uansett nivå'}</small></span><button class="knapp" data-g="adm" data-v="planter" type="button" ${admLager().planter ? 'disabled' : ''}>Få</button><button class="knapp" data-g="adm" data-v="planterSlett" type="button" ${admLager().planter ? '' : 'disabled'}>Slett</button></div>
    <div class="rad"><span class="stort">💰</span><span class="midt">1000 mynter</span><button class="knapp" data-g="adm" data-v="mynter" type="button">Få</button><button class="knapp" data-g="adm" data-v="mynterSlett" type="button" ${s.mynter > 0 ? '' : 'disabled'}>Slett</button></div>
    <div class="rad"><span class="stort">⭐</span><span class="midt">Ett nivå opp<small>Du er på nivå ${s.nivaa}</small></span><button class="knapp" data-g="adm" data-v="nivaa" type="button">Få</button></div>`);
}
/* 0.21.0 (Even 17.11): bilene. Vanlige spillere ser bilene de har fått, og kan bytte. Admin kan få dem gratis */
const MANEDER = ['januar', 'februar', 'mars', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'desember'];
const festFor = id => Object.keys(D.arr).find(a => D.arr[a].trinn.some(tr => tr.premie === 'skinn' && tr.skinn === id));
function visBiler() {
  aapneHandling(null, '🚚 Bilene dine', () => {
    const valgt = s.skinn.valgt || null, tilbake = ADMIN ? '<div class="knapper"><button class="knapp lys" data-g="adm" data-v="tilbake" type="button">← Admin</button></div>' : '';
    const paa = id => `<button class="knapp ${valgt === id ? '' : 'gronn'}" data-g="skinn" data-v="${id || ''}" type="button" ${valgt === id ? 'disabled aria-pressed="true"' : ''}>${valgt === id ? 'På ✓' : 'Ta på'}</button>`;
    let p = `<div class="rad"><span class="stort">🚚</span><span class="midt">Vanlig varebil<small>Den røde bilen</small></span>${paa(null)}</div>`;
    p += Object.keys(D.skinn).map(id => { const a = festFor(id), A = a && D.arr[a], har = !!s.skinn.eid[id], fraAdmin = ADMIN && (admLager().skinn || []).includes(id);
      const hvor = A ? `Premie i ${A.navn} i ${MANEDER[A.maned - 1]}` : 'Festbil';
      return `<div class="rad"><span class="stort">${A ? A.ikon : '🚚'}</span><span class="midt">${D.skinn[id]}<small>${har ? 'Du har den' : '🔒 ' + hvor}</small></span>${har ? paa(id) : ADMIN ? `<button class="knapp" data-g="adm" data-v="skinn" data-id="${id}" type="button">Få</button>` : ''}${fraAdmin ? `<button class="knapp lys" data-g="adm" data-v="skinnSlett" data-id="${id}" type="button">Slett</button>` : ''}</div>`; }).join('');
    Object.keys(D.arr).forEach(a => { const A = D.arr[a], st = s.arr[a]; if (!st) return;
      p += `<p><b>${A.ikon} Resten av pakka fra ${A.navn}</b></p>` + A.trinn.filter(tr => tr.premie !== 'skinn').map(tr => `<div class="rad"><span class="stort">${st.levert >= tr.n ? '✅' : '🔒'}</span><span class="midt">${tr.tekst}<small>${st.levert >= tr.n ? 'Du har den' : `Send ${tr.n} ${ikon(A.vare)}`}</small></span></div>`).join(''); });
    return p + tilbake; });
}
/* 0.28.0 Musikk (Even 18.11): to egne melodier laget i koden med Web Audio. Ingen lydfiler og ingen lånt musikk.
   Musikknappen står ved admin- og bilknappen og er for alle. Valget lagres i «mb-musikk». Musikken stopper i pause og når fanen er skjult */
var epleTikk = 0;
var MUS = {ctx: null, ut: null, valg: 'gard', timer: null, neste: 0, steg: 0};
try { const v = localStorage.getItem('mb-musikk'); if (v === 'av' || v === 'gard' || v === 'vinter') MUS.valg = v; } catch (e) {}
var SANG = {   /* 0.28.2 (Even 18.11: «stygg musikk», både lyd og melodi): nye melodier på fem toner (pentatonisk), mykere klang, lavere tempo og litt ekko */
  gard: {navn: 'Gårdssangen', ikon: '🌻', stegTid: 60 / 100 / 2, takt: 8,
    melodi: [76,0,79,0,81,79,76,0, 74,0,76,0,72,0,0,0, 81,0,84,0,81,79,76,0, 79,0,76,0,79,0,0,0, 81,0,84,0,86,84,81,0, 84,0,81,0,79,0,76,0, 74,0,79,0,74,76,79,0, 76,0,74,0,72,0,0,0],
    akk: [[48,64,67], [48,64,67], [53,65,69], [48,64,67], [45,64,69], [53,65,69], [55,62,67], [48,64,67]]},
  vinter: {navn: 'Vintersangen', ikon: '❄️', stegTid: 60 / 72 / 2, takt: 6,
    melodi: [76,0,0,0,72,0, 69,0,0,0,72,0, 76,0,79,0,76,0, 74,0,0,0,0,0, 81,0,0,0,79,0, 76,0,0,0,72,0, 74,0,79,0,74,0, 69,0,0,0,0,0],
    akk: [[45,60,64], [41,60,65], [48,60,64], [43,59,62], [45,60,64], [41,60,65], [43,59,62], [45,60,64]]}
};
function musHz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
function musTone(t, m, type, vol, a, d, over) { const c = MUS.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = musHz(m) * (over || 1);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); o.connect(g); g.connect(MUS.ut); o.start(t); o.stop(t + a + d + 0.05); }
function musSteg(t) { const S = SANG[MUS.valg]; if (!S) return; const n = MUS.steg % S.melodi.length, i = n % S.takt, A = S.akk[Math.floor(n / S.takt) % S.akk.length], m = S.melodi[n];
  if (MUS.valg === 'gard') {   /* myk marimba, rolig bass og to stille akkordtoner */
    if (m) { musTone(t, m, 'sine', 0.2, 0.006, 0.42); musTone(t, m, 'sine', 0.025, 0.004, 0.09, 4); }
    if (i === 0) musTone(t, A[0] - 12, 'sine', 0.26, 0.02, 0.5); if (i === 4) musTone(t, A[0] - 5, 'sine', 0.18, 0.02, 0.4);
    if (i === 2 || i === 6) { musTone(t, A[1], 'sine', 0.045, 0.01, 0.22); musTone(t, A[2], 'sine', 0.045, 0.01, 0.22); }
  } else {   /* klokkespill med lang klang over en stille, myk akkord */
    if (m) { musTone(t, m, 'sine', 0.17, 0.005, 2.0); musTone(t, m, 'sine', 0.035, 0.005, 0.8, 2); }
    if (i === 0) { musTone(t, A[0] - 12, 'sine', 0.2, 0.08, 2.2); A.forEach(x => musTone(t, x, 'sine', 0.035, 0.5, 2.0)); }
  }
  MUS.steg++; }
function musTikk() { const c = MUS.ctx; if (!c) return;
  if (pauset || document.hidden || !startet || MUS.valg === 'av') { if (c.state === 'running') c.suspend(); return; }
  if (c.state === 'suspended') { c.resume(); return; }
  if (MUS.neste < c.currentTime) MUS.neste = c.currentTime + 0.05;
  while (MUS.neste < c.currentTime + 0.35) { musSteg(MUS.neste); MUS.neste += SANG[MUS.valg].stegTid; } }
function musStart() { if (MUS.valg === 'av' || !startet) return;   /* kalles etter et trykk, for nettleseren krever det før lyd */
  try { if (!MUS.ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; MUS.ctx = new AC(); const c = MUS.ctx, lp = c.createBiquadFilter(), ekko = c.createDelay(1), fb = c.createGain(), vaat = c.createGain(); MUS.ut = c.createGain(); MUS.ut.gain.value = 0.4;
      lp.type = 'lowpass'; lp.frequency.value = 3200; ekko.delayTime.value = 0.32; fb.gain.value = 0.28; vaat.gain.value = 0.22;   /* demper skarpe toner og gir litt rom */
      MUS.ut.connect(lp); lp.connect(c.destination); lp.connect(ekko); ekko.connect(fb); fb.connect(ekko); ekko.connect(vaat); vaat.connect(c.destination); }
    if (!MUS.timer) MUS.timer = setInterval(() => { try { musTikk(); } catch (e) {} }, 100); musTikk(); } catch (e) {} }
function musVelg(v) { if (v !== 'av' && !SANG[v]) return; MUS.valg = v; MUS.steg = 0; MUS.neste = 0; try { localStorage.setItem('mb-musikk', v); } catch (e) {} musStart(); musTikk(); synkMusikknapp(); }
function synkMusikknapp() { const kn = $('musikkKnapp'); if (!kn || !MUS) return; kn.hidden = !startet; kn.firstElementChild.textContent = MUS.valg === 'av' ? '🔇' : '🎵'; kn.setAttribute('aria-label', 'Musikk: ' + (MUS.valg === 'av' ? 'av' : SANG[MUS.valg].navn)); }
function visMusikk() { aapneHandling(null, '🎵 Musikk', () => '<p>Velg hvilken sang du vil høre mens du spiller.</p><div class="knapper">' +
  ['gard', 'vinter'].map(v => `<button class="knapp ${MUS.valg === v ? 'gronn' : 'lys'}" data-g="mus" data-m="${v}" type="button">${SANG[v].ikon} ${SANG[v].navn}${MUS.valg === v ? ' ✓' : ''}</button>`).join('') +
  `<button class="knapp ${MUS.valg === 'av' ? 'gronn' : 'lys'}" data-g="mus" data-m="av" type="button">🔇 Ingen musikk${MUS.valg === 'av' ? ' ✓' : ''}</button></div>`); }
['pointerdown', 'keydown'].forEach(ev => window.addEventListener(ev, () => { if (!MUS.ctx) musStart(); }, {passive: true, capture: true}));
/* 0.30.0 Bildeknapp (Even 18.11): ta et bilde av gården og vis det til venner. Bildet lages på enheten og sendes ikke noe sted.
   Spilleren lagrer det selv. Navnet på spillet og nivået står nederst i bildet */
let bildeUrl = null;
function taBilde() {
  try { renderer.render(scene, camera);   /* tegn og kopier i samme omgang, ellers er lerretet tomt */
    const k = renderer.domElement, W = Math.min(1600, k.width), H = Math.round(W * k.height / k.width), c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'); x.drawImage(k, 0, 0, W, H);
    const h = Math.round(H * 0.075); x.fillStyle = 'rgba(31,74,28,.88)'; x.fillRect(0, H - h, W, h);
    x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.font = `800 ${Math.round(h * 0.5)}px Nunito, system-ui, sans-serif`; x.fillText('Min Bondegård · nivå ' + s.nivaa, Math.round(h * 0.45), H - h / 2);
    x.textAlign = 'right'; x.font = `700 ${Math.round(h * 0.4)}px Nunito, system-ui, sans-serif`; x.fillText('evnstudio.no', W - Math.round(h * 0.45), H - h / 2);
    bildeUrl = c.toDataURL('image/jpeg', 0.9); return true; } catch (e) { bildeUrl = null; return false; } }
function visBilde() {
  const ok = taBilde();
  aapneHandling(null, '📷 Bilde av gården', () => ok ? `<p>Her er bildet av gården din. Du kan lagre det og vise det til noen.</p>
    <img src="${bildeUrl}" alt="Bilde av gården din" style="width:100%;border-radius:12px;display:block;margin:6px 0 10px">
    <div class="knapper"><a class="knapp gronn" href="${bildeUrl}" download="min-bondegard.jpg" style="text-decoration:none;text-align:center">💾 Lagre bildet</a><button class="knapp lys" data-g="nyttBilde" type="button">📷 Ta et nytt</button></div>
    <p style="font-size:14px">Virker ikke «Lagre»? Hold fingeren på bildet, eller høyreklikk, og velg «Lagre bilde».</p>`
    : '<p>Det gikk ikke å ta bilde akkurat nå. Prøv en gang til.</p>'); }
function synkBildeknapp() { const kn = $('bildeKnapp'); if (kn) kn.hidden = !startet; }
function synkBilknapp() { const kn = $('bilKnapp'); if (kn) kn.hidden = ADMIN || !startet || !(arrNaa || Object.keys(s.skinn.eid).length); }
function visAdmVarer() {
  aapneHandling(null, '📦 Varer', () => `<p>Trykk «Få» for å få 5 av en vare. «Slett» tar bort 5.</p>` +
    Object.keys(D.avlinger).concat(Object.keys(D.varer).filter(v => !D.avlinger[v])).map(v => `<div class="rad"><span class="stort">${ikon(v)}</span><span class="midt">${navn(v)}<small>Du har ${s.lager[v] || 0}</small></span><button class="knapp" data-g="adm" data-v="vare" data-id="${v}" type="button">Få</button><button class="knapp lys" data-g="adm" data-v="vareSlett" data-id="${v}" type="button" ${(s.lager[v] || 0) > 0 ? '' : 'disabled'}>Slett</button></div>`).join('') +
    '<div class="knapper"><button class="knapp lys" data-g="adm" data-v="tilbake" type="button">← Admin</button></div>');
}
function visAdmBygg() {
  aapneHandling(null, '🏠 Bygg', () => { const gitt = admLager().bygg || [], liste = I_SPILLET.bygg.filter(x => s.bygg[x]);
    return `<p>Her får du byggene du har låst opp, uten å betale. Gå opp i nivå for å låse opp flere.</p>` +
    liste.map(x => { const B = D.bygg[x], eid = s.bygg[x].eid; return `<div class="rad"><span class="stort">${B.ikon}</span><span class="midt">${B.navn}<small>${eid ? 'Du har det' : B.pris + ' 🪙 vanligvis'}</small></span><button class="knapp" data-g="adm" data-v="bygg" data-id="${x}" type="button" ${eid ? 'disabled' : ''}>Få</button><button class="knapp lys" data-g="adm" data-v="byggSlett" data-id="${x}" type="button" ${gitt.includes(x) && eid ? '' : 'disabled'}>Slett</button></div>`; }).join('') +
    '<div class="knapper"><button class="knapp lys" data-g="adm" data-v="tilbake" type="button">← Admin</button></div>'; });
}
/* 0.23.1 (Even 17.11): Premium i admin, gratis. Tre deler: gullgård med krone, superbonde (alt går dobbelt så fort og gir dobbelt XP) og premium-pakka (alle festbiler og all pynt).
   Bare i testversjonen. Spillet har ingen premium for vanlige spillere, og ingenting kan kjøpes for ekte penger */
function admXpSum() { let x = s.xp; for (let n = 1; n < s.nivaa; n++) x += D.xpNeste[n] || 0; return x; }   /* 0.24.1: funksjon, ikke const. Den brukes fra første bilde, før resten av fila er lest */
function admPremium(paa) {
  if (paa) {
    const f = {gull: !!s.gaver.gullgard, gullPaa: !!s.gaver.gullPaa, skinn: [], pynt: []};
    Object.keys(D.skinn).forEach(id => { if (!s.skinn.eid[id]) { s.skinn.eid[id] = true; f.skinn.push(id); } });
    D.gave.pynt.concat(D.arrPynt).forEach(id => { if (!s.gaver.pynt[id]) { s.gaver.pynt[id] = {x: null, z: null, r: 0}; f.pynt.push(id); } });
    s.gaver.gullgard = true; s.gaver.gullPaa = true;
    admLagre(l => { l.premium = f; l.skinn = [...new Set([...(l.skinn || []), ...f.skinn])]; });
  } else {
    const f = admLager().premium; if (!f) return;
    f.skinn.forEach(id => admSlettSkinn(id)); f.pynt.forEach(id => { delete s.gaver.pynt[id]; });
    s.gaver.gullgard = f.gull; s.gaver.gullPaa = f.gull && f.gullPaa;
    admLagre(l => { delete l.premium; });
  }
  adm.xpSum = admXpSum(); lagre(); plasserAlt(); if (bilKo.fase === 0) synkVarebil(); synk(true); synkKrone();
}
function synkKrone() { const k = $('krone'); if (k) k.hidden = !(ADMIN && admLager().premium); }
function admSuperbonde(dt) {   /* alt som vokser eller lages, tar halv tid. XP du tjener, dobles */
  const t0 = naa();
  s.akre.forEach(f => { if (!f.avling) return; const halv = D.avlinger[f.avling].tid * 500; if (f.slutt - f.start > halv + 1) f.slutt = f.start + halv; });
  for (const d in s.dyr) { const halv = D.dyr[d].tid * 500; s.dyr[d].forEach(x => { if (x.slutt && x.slutt - t0 > halv) x.slutt = t0 + halv; }); }
  for (const x in s.bygg) { let forrige = 0; (s.bygg[x].ko || []).forEach(j => { const halv = D.oppskrifter[j.vare].tid * 500; if (j.slutt <= t0) { forrige = j.slutt; return; } const start = Math.max(forrige, Math.min(j.start, t0)); if (j.slutt - start > halv + 1) { j.start = start; j.slutt = start + halv; } forrige = j.slutt; }); }
  const sum = admXpSum(); if (adm.xpSum === undefined) adm.xpSum = sum;
  if (sum > adm.xpSum && s.nivaa < D.maksNivaa) { const ekstra = sum - adm.xpSum, nye = L.giXP(s, ekstra, t0); adm.xpSum = admXpSum(); if (nye.length) gi({nye}); } else adm.xpSum = sum;
}
function admMyntregn() {
  const geo = new THREE.CylinderGeometry(0.42, 0.42, 0.1, 16), mat = std({color: SRGB(0xffd23f), emissive: SRGB(0x8a6a00), metalness: 0.4, roughness: 0.3});
  for (let i = 0; i < 90; i++) { const m = new THREE.Mesh(geo, mat); m.position.set(-14 + Math.random() * 30, 14 + Math.random() * 26, -9 + Math.random() * 19); m.rotation.set(Math.random() * 3, 0, Math.random() * 3); m.userData.v = 7 + Math.random() * 4; scene.add(m); adm.regn.push(m); }
  adm.regnT = 0; s.mynter += 100; adm.forrige = s.mynter; lagre(); synk(); melding('🪙 Myntregn! +100 mynter', 3200);
}
function admBilkaos() {
  if (adm.biler.length) return;
  const lag = [() => lagLastebil(), () => lagLastebil('bursdag'), lagKundebil, () => lagLastebil('bursdag'), lagKundebil, () => lagLastebil(), lagKundebil, () => lagLastebil('bursdag')];
  lag.forEach((f, i) => { const lakk0 = kunde.lakk, b = f(), ret = i % 2 ? -1 : 1; kunde.lakk = lakk0; b.visible = true; b.traverse(o => { const k = klikkbare.indexOf(o); if (k >= 0) klikkbare.splice(k, 1); });   /* bare til pynt: kan ikke trykkes på */ b.userData.ret = ret; b.userData.fart = 7; b.userData.fase = i * 1.3;   /* 0.21.1 (Even 17.11): samme fart og 9 m mellom bilene i hver fil, så de ikke kjører gjennom hverandre */
    b.position.set(-ret * (40 + Math.floor(i / 2) * 9), 0, VEI_Z + ret * 1.15); b.rotation.y = ret > 0 ? 0 : Math.PI; scene.add(b); adm.biler.push(b); });
  melding('🚚 Bilkaos! Tut tut!', 3200);
}
function oppdaterAdmin(dt, t) {
  if (admLager().premium) admSuperbonde(dt); else adm.xpSum = undefined;
  if (adm.forrige === null) adm.forrige = s.mynter;
  if (adm.x5 && s.mynter > adm.forrige) s.mynter += (s.mynter - adm.forrige) * 4;   /* 5 ganger mynter: det du tjener, ganges med fem */
  adm.forrige = s.mynter;
  for (let i = adm.regn.length - 1; i >= 0; i--) { const m = adm.regn[i]; m.position.y -= m.userData.v * dt; m.rotation.x += dt * 5; m.rotation.z += dt * 3; if (m.position.y < 0.1) { scene.remove(m); adm.regn.splice(i, 1); } }
  if (adm.regn.length === 0 && adm.regnT === 0) adm.regnT = 1;
  if (adm.kjempeT > 0 || adm.kjempeS > 1) {   /* kjempedyr: vokser mykt opp, og krymper mykt tilbake */
    adm.kjempeT = Math.max(0, (adm.kjempeT || 0) - dt); const maal = adm.kjempeT > 0 ? 2.4 : 1; adm.kjempeS = (adm.kjempeS || 1) + (maal - (adm.kjempeS || 1)) * Math.min(1, dt * 3); if (Math.abs(adm.kjempeS - maal) < 0.01) adm.kjempeS = maal;
    const alle = (window.__dyr && window.__dyr.alle) || []; alle.forEach(d => { const g = d.gruppe || d.g || d; if (g && g.scale) g.scale.setScalar((g.userData.admS0 || (g.userData.admS0 = g.scale.x)) * adm.kjempeS); });
  }
  for (let i = adm.biler.length - 1; i >= 0; i--) { const b = adm.biler[i], u = b.userData; b.position.x += u.ret * u.fart * dt; b.position.y = Math.abs(Math.sin(t * 6 + u.fase)) * 0.25;
    if (u.hjul) u.hjul.forEach(w => { w.rotation.z -= u.ret * u.fart * dt / 0.36; });
    if (u.ret * b.position.x > 46) { scene.remove(b); adm.biler.splice(i, 1); } }
}
if (ADMIN) {
  admSkinn(); admPlanter(); synkKrone(); synkVinterManed(); synkPost();
  const kn = $('adminKnapp'); if (kn) { kn.hidden = false; kn.addEventListener('click', visAdmin); }
} else {
  const kn = $('bilKnapp'); if (kn) kn.addEventListener('click', visBiler);
}
{ const mk = $('musikkKnapp'); if (mk) mk.addEventListener('click', visMusikk); const bk = $('bildeKnapp'); if (bk) bk.addEventListener('click', visBilde); }   /* for alle, også admin (0.28.1: knappen virket ikke for admin) */
if (ADMIN) {
  $('handlingInnhold').addEventListener('click', e => {
    const k = e.target.closest('button[data-g="adm"]'); if (!k || k.disabled) return; const v = k.dataset.v;
    if (v === 'regn') { lukkHandling(); admMyntregn(); }
    else if (v === 'vinter') { const paa = !admLager().vinter; admLagre(l => { l.vinter = paa; }); settReglerManed(); lagre(); plasserAlt(); if (bilKo.fase === 0) synkVarebil(); synk(true); lukkHandling(); if (paa) admLagre(l => { l.brevLest = false; }); synkPost(); melding(paa ? '❄️ Nå er det desember og vinter i Elvedal!' : 'Vinteren er slått av. Nå er det vanlig måned igjen', 3000); if (paa) setTimeout(() => { if (brevPaa() && !pauset && !$('handling').classList.contains('vis')) visBrev(); }, 1800); }   /* 0.36.0: brevet fra julenissen kommer når vinteren slås på */
    else if (v === 'premium') { const paa = !admLager().premium; admPremium(paa); tegnPaaNytt(); melding(paa ? '👑 Premium er på! Gullgård, dobbel fart og dobbel XP.' : 'Premium er av', 3400); }
    else if (v === 'kjempe') { lukkHandling(); adm.kjempeT = 20; melding('🐔 Kjempedyr!', 3200); }
    else if (v === 'ferdig') { const t0 = naa(); s.akre.forEach(f => { if (f.avling && f.slutt > t0) f.slutt = t0; }); for (const d in s.dyr) s.dyr[d].forEach(x => { if (x.slutt && x.slutt > t0) x.slutt = t0; }); for (const x in s.bygg) (s.bygg[x].ko || []).forEach(j => { if (j.slutt > t0) { j.slutt = t0; j.start = Math.min(j.start, t0); } }); lagre(); synk(true); lukkHandling(); melding('⏩ Alt er ferdig!', 3200); }
    else if (v === 'biler') { lukkHandling(); admBilkaos(); }
    else if (v === 'x5') { adm.x5 = !adm.x5; adm.forrige = s.mynter; tegnPaaNytt(); melding(adm.x5 ? '✖️ 5 ganger mynter er på' : '5 ganger mynter er av'); }
    else if (v === 'skinn') { const id = k.dataset.id; if (!D.skinn[id]) return; s.skinn.eid[id] = true; admLagre(l => { l.skinn = [...new Set([...(l.skinn || []), id])]; });
      lagre(); synk(true); tegnPaaNytt(); melding('🚚 Du fikk ' + D.skinn[id] + '! Trykk «Ta på».'); }
    else if (v === 'visBiler') visBiler();
    else if (v === 'visVarer') visAdmVarer();
    else if (v === 'visBygg') visAdmBygg();
    else if (v === 'tilbake') visAdmin();
    else if (v === 'gratis') { adm.gratis = !adm.gratis; L.settGratis(adm.gratis); tegnPaaNytt(); melding(adm.gratis ? '🆓 Nå kan du lage alt uten råvarer' : 'Nå trenger du råvarer igjen'); }
    else if (v === 'vare' || v === 'vareSlett') { const id = k.dataset.id; if (!D.varer[id] && !D.avlinger[id]) return; s.lager[id] = Math.max(0, (s.lager[id] || 0) + (v === 'vare' ? 5 : -5)); lagre(); synk(true); tegnPaaNytt(); }
    else if (v === 'bygg') { const id = k.dataset.id, sb = s.bygg[id]; if (!sb || sb.eid || !D.bygg[id]) return; sb.eid = true; admLagre(l => { l.bygg = [...new Set([...(l.bygg || []), id])]; }); lagre(); plasserAlt(); synk(true); tegnPaaNytt(); melding(D.bygg[id].ikon + ' Du fikk ' + D.bygg[id].navn + '!'); }
    else if (v === 'byggSlett') { const id = k.dataset.id, sb = s.bygg[id]; if (!sb || !(admLager().bygg || []).includes(id)) return; sb.eid = false; sb.ko = []; admLagre(l => { l.bygg = (l.bygg || []).filter(x => x !== id); }); lagre(); plasserAlt(); synk(true); tegnPaaNytt(); melding('🗑️ ' + D.bygg[id].navn + ' er slettet'); }
    else if (v === 'ned') { admLagre(l => { l.ned = !l.ned; }); synkSnomann(); tegnPaaNytt(); melding(admLager().ned ? '⛄ Rebus bygger snømannen ved huset sitt. Trykk på den!' : 'Nedtellingen er slått av', 3200); }
    else if (v === 'kal') { const ekte = MANED() === 12; L.settManed(12); L.settDag(24); for (let d = 1; d <= 24; d++) L.aapneLuke(s, d, naa()); L.settDag(null); settReglerManed(); lagre(); plasserAlt(); synk(true); tegnPaaNytt(); melding('📅 Alle lukene er åpnet, og du fikk gullstjernen!' + (ekte ? '' : ' Slå på vinteren for å se den.'), 3600); }
    else if (v === 'kalSlett') { s.kal.apnet = []; s.kal.stjerne = false; lagre(); plasserAlt(); synk(true); tegnPaaNytt(); melding('🗑️ Lukene er lukket, og stjernen er tatt bort. Mynter og varer du fikk, beholder du', 3600); }
    else if (v === 'jul') { admArr('jul'); lagre(); plasserAlt(); if (bilKo.fase === 0) synkVarebil(); synk(true); tegnPaaNytt(); melding('🎄 Du fikk alle juletingene!' + (arrNaa === 'jul' ? '' : ' Slå på vinteren for å se dem.'), 3600); }
    else if (v === 'julSlett') { if (admSlettArr('jul')) { lagre(); plasserAlt(); if (bilKo.fase === 0) synkVarebil(); synk(true); tegnPaaNytt(); melding('🗑️ Juletingene fra admin er slettet', 3200); } }
    else if (v === 'bursdag') { admArr('bursdag'); lagre(); plasserAlt(); if (bilKo.fase === 0) synkVarebil(); synk(true); tegnPaaNytt(); melding('🎉 Du fikk alle bursdagstingene!', 3200); }
    else if (v === 'planter') { admLagre(l => { l.planter = true; }); admPlanter(); synk(true); tegnPaaNytt(); melding('🌱 Nå kan du plante alt!', 3200); }
    else if (v === 'skinnSlett') { const id = k.dataset.id; const bort = admSlettSkinn(id); lagre(); if (bilKo.fase === 0) synkVarebil(); synk(true); tegnPaaNytt(); melding(bort ? '🗑️ ' + D.skinn[id] + ' er slettet' : 'Den har du tjent selv, så den beholder du'); }
    else if (v === 'bursdagSlett') { if (admSlettArr('bursdag')) { lagre(); plasserAlt(); if (bilKo.fase === 0) synkVarebil(); synk(true); tegnPaaNytt(); melding('🗑️ Bursdagstingene fra admin er slettet', 3200); } }
    else if (v === 'planterSlett') { admLagre(l => { l.planter = false; }); admPlanter(); synk(true); tegnPaaNytt(); melding('🗑️ Plantene følger nivået igjen', 3200); }
    else if (v === 'mynterSlett') { s.mynter = Math.max(0, s.mynter - 1000); adm.forrige = s.mynter; lagre(); synk(); tegnPaaNytt(); }
    else if (v === 'mynter') { s.mynter += 1000; adm.forrige = s.mynter; lagre(); synk(); tegnPaaNytt(); }
    else if (v === 'nivaa') { const n0 = s.nivaa; for (let i = 0; i < 400 && s.nivaa === n0; i++) L.giXP(s, 5, naa()); lagre(); plasserAlt(); synk(true); tegnPaaNytt(); }
  });
}
window.__spill = {finnVei, tingRekt, get s() { return s; }, L, D, ting, erLedig, finnLedigPlass, hinder: () => hinder, synk, lagre, bruk, get startet() { return startet; }, robotJobb, plasserAlt, gi, kunde, kundeTrykk};
