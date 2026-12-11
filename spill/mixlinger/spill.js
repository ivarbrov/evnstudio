/* Mixlinger – EVN Studio. Evens idé (13.11.2026, tatt opp igjen 11.12.2026).
   Velg en startmixling, utforsk den tette skogen, kjemp i sanntid med 2 trekk,
   fang svake ville Mixlinger og klekk egg. Fjell rundt kanten viser hvor verden slutter. */
'use strict';
(function () {
if (window.PL_INGEN_WEBGL) return;
const VERSJON = window.PL_VERSJON || '0.3.0';
const TESTMODUS = new URLSearchParams(location.search).has('test');
const NOKKEL = TESTMODUS ? 'mixlinger-test-v1' : 'mixlinger-v1';
const $ = id => document.getElementById(id);
const TOUCH = matchMedia('(pointer: coarse)').matches;
const MAKS_LIV = 5, VERDEN = 90, LEIR = 11, MAKS_LAG = 3, MAKS_EGG = 3, EGG_METER = 120;

/* ---------- Mixling-artene ---------- */
/* element: ild slår plante, plante slår vann, vann slår ild */
const EL = {
  ild: {ikon: '🔥', farge: 0xff7a1a, navn: 'ild'},
  vann: {ikon: '💧', farge: 0x3fa9ff, navn: 'vann'},
  plante: {ikon: '🌿', farge: 0x5fd35f, navn: 'plante'}
};
const STERK = {ild: 'plante', plante: 'vann', vann: 'ild'};
const ARTER = {
  froggnist: {navn: 'Froggnist', ikon: '🐸', el: 'ild', start: true, t: ['Ildhopp', 'Flammetunge'],
    kropp: {farge: 0xff6a2a, farge2: 0xffd23f, b: 0.9, h: 0.55, l: 0.9, ben: 0.25, hode: 0.7, snute: 0.8, øre: 0.05, hale: 0.05, froskeoyne: true, horn: 1, pigger: 4, flammer: 1}},
  bobblopus: {navn: 'Bobblopus', ikon: '🐙', el: 'vann', start: true, t: ['Bobleslag', 'Vannstråle'],
    kropp: {farge: 0x4f8dff, farge2: 0xa8d8ff, b: 0.9, h: 0.9, l: 0.9, ben: 0.35, hode: 0.6, snute: 0.8, øre: 0.05, hale: 0.05, blekk: true, pigger: 3, horn: 1}},
  kvistbamse: {navn: 'Kvistbamse', ikon: '🐻', el: 'plante', start: true, t: ['Kvistklem', 'Bladvirvel'],
    kropp: {farge: 0x8a5a32, farge2: 0x5fd35f, b: 1.0, h: 0.85, l: 1.2, ben: 0.45, hode: 0.65, snute: 0.9, øre: 0.25, hale: 0.15, kvister: true, pigger: 5, horn: 1}},
  gnistmus: {navn: 'Gnistmus', ikon: '🐭', el: 'ild', t: ['Gnistbitt', 'Glødkule'],
    kropp: {farge: 0xffb02e, farge2: 0xff4a1a, b: 0.45, h: 0.4, l: 0.7, ben: 0.2, hode: 0.4, snute: 1.2, øre: 0.3, hale: 0.7, pigger: 3, flammer: 1}},
  glodrev: {navn: 'Glødrev', ikon: '🦊', el: 'ild', t: ['Flammehale', 'Askesky'],
    kropp: {farge: 0xd9361f, farge2: 0x2a1a14, b: 0.5, h: 0.5, l: 1.0, ben: 0.45, hode: 0.45, snute: 1.4, øre: 0.4, hale: 0.9, horn: 1, flammer: 1, pigger: 3}},
  pyttand: {navn: 'Pyttand', ikon: '🦆', el: 'vann', t: ['Plask', 'Pyttbombe'],
    kropp: {farge: 0x7fd4e8, farge2: 0xffc23f, b: 0.6, h: 0.55, l: 0.8, ben: 0.3, hals: 0.3, hode: 0.45, snute: 1.5, øre: 0.05, hale: 0.2, vinger: 1, pigger: 2}},
  regnsnegl: {navn: 'Regnsnegl', ikon: '🐌', el: 'vann', t: ['Slimskli', 'Regnsky'],
    kropp: {farge: 0x5fb8c9, farge2: 0x2f6fa0, b: 0.6, h: 0.7, l: 1.1, ben: 0.1, hode: 0.45, snute: 1, øre: 0.4, hale: 0.3, pigger: 4, horn: 1}},
  mosegris: {navn: 'Mosegris', ikon: '🐷', el: 'plante', t: ['Mosetakling', 'Frøspytt'],
    kropp: {farge: 0x7cbf4a, farge2: 0x4a7a2a, b: 0.8, h: 0.6, l: 1.1, ben: 0.35, hode: 0.55, snute: 1.1, øre: 0.25, hale: 0.25, pigger: 5, tenner: 1}},
  sopphare: {navn: 'Sopphare', ikon: '🐰', el: 'plante', t: ['Sopphopp', 'Sporesky'],
    kropp: {farge: 0xf0e6d0, farge2: 0xd9362a, b: 0.5, h: 0.5, l: 0.7, ben: 0.3, hode: 0.45, snute: 1, øre: 0.7, hale: 0.15, sopp: true, horn: 1, pigger: 2}},
  /* bare fra egg */
  krystallkatt: {navn: 'Krystallkatt', ikon: '🐱', el: 'vann', egg: true, t: ['Krystallklo', 'Isregn'],
    kropp: {farge: 0xc9f0ff, farge2: 0x7a5cff, b: 0.55, h: 0.5, l: 1.0, ben: 0.4, hode: 0.5, snute: 1, øre: 0.35, hale: 0.8, pigger: 4, vinger: 1}},
  solugle: {navn: 'Solugle', ikon: '🦉', el: 'ild', egg: true, t: ['Solvinge', 'Stjerneskudd'],
    kropp: {farge: 0xffd23f, farge2: 0xff7a1a, b: 0.7, h: 0.8, l: 0.7, ben: 0.25, hode: 0.65, snute: 0.7, øre: 0.3, hale: 0.3, vinger: 1, horn: 1, flammer: 1}},
  blomsterhjort: {navn: 'Blomsterhjort', ikon: '🦌', el: 'plante', egg: true, t: ['Gevirstøt', 'Blomsterregn'],
    kropp: {farge: 0xffb3d9, farge2: 0x5fd35f, b: 0.6, h: 0.6, l: 1.3, ben: 0.9, hals: 0.4, hode: 0.45, snute: 1.3, øre: 0.6, hale: 0.2, horn: 2, pigger: 3}}
};
const VILLE = ['gnistmus', 'glodrev', 'pyttand', 'regnsnegl', 'mosegris', 'sopphare'];
const EGGARTER = ['krystallkatt', 'solugle', 'blomsterhjort', 'gnistmus', 'glodrev', 'pyttand', 'regnsnegl', 'mosegris', 'sopphare'];

/* ---------- Lagring ---------- */
let s = {v: 1, mix: [], lag: [], egg: [], neste: 1};
try { const l = JSON.parse(localStorage.getItem(NOKKEL)); if (l && l.v === 1) s = Object.assign(s, l); } catch (e) {}
if (!Array.isArray(s.mix)) s.mix = [];
s.mix = s.mix.filter(m => m && ARTER[m.art]);
s.mix.forEach(m => { m.niva = Math.max(1, Math.min(50, m.niva | 0)); m.xp = Math.max(0, m.xp | 0); });
if (!Array.isArray(s.lag)) s.lag = [];
s.lag = s.lag.filter(id => s.mix.some(m => m.id === id)).slice(0, MAKS_LAG);
if (!s.lag.length && s.mix.length) s.lag = [s.mix[0].id];
if (!Array.isArray(s.egg)) s.egg = [];
s.egg = s.egg.slice(0, MAKS_EGG).map(e => Math.max(0, +e || 0));
s.neste = Math.max(s.neste | 0, ...s.mix.map(m => m.id + 1), 1);
function lagre() { try { localStorage.setItem(NOKKEL, JSON.stringify(s)); } catch (e) {} }
const finnMix = id => s.mix.find(m => m.id === id);
const kraft = m => m.niva * 10 + (ARTER[m.art].egg ? 6 : 0) + (ARTER[m.art].start ? 3 : 0);
const kraftTekst = m => `${ARTER[m.art].ikon} ⚡${kraft(m)}`;

/* ---------- Tilfeldig, men lik hver gang for verden ---------- */
let frø = 20261211;
function rnd() { frø |= 0; frø = frø + 0x6D2B79F5 | 0; let t = Math.imul(frø ^ frø >>> 15, 1 | frø); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const tilf = Math.random;

/* ---------- Scene: mørk, tett skog ---------- */
const lerret = $('lerret');
const renderer = new THREE.WebGLRenderer({canvas: lerret, antialias: true});
renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x6f9a86); scene.fog = new THREE.Fog(0x6f9a86, 22, 70);
const kamera = new THREE.PerspectiveCamera(50, 1, 0.1, 220);
scene.add(new THREE.HemisphereLight(0xd6f0e0, 0x2a3f1c, 0.55));
const sol = new THREE.DirectionalLight(0xfff0d0, 0.65);
sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024);
Object.assign(sol.shadow.camera, {left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 90});
scene.add(sol, sol.target);
function storrelse() { const b = innerWidth, h = innerHeight; renderer.setSize(b, h, false); kamera.aspect = b / h; kamera.fov = b < h ? 62 : 50; kamera.updateProjectionMatrix(); }
addEventListener('resize', storrelse); storrelse();

const mat = (farge, ekstra) => new THREE.MeshLambertMaterial(Object.assign({color: farge}, ekstra || {}));
function boks(b, h, d, m) { const x = new THREE.Mesh(new THREE.BoxGeometry(b, h, d), m); x.castShadow = true; x.receiveShadow = true; return x; }

const bakke = new THREE.Mesh(new THREE.CircleGeometry(VERDEN + 40, 64), mat(0x3f6e2c));
bakke.rotation.x = -Math.PI / 2; bakke.receiveShadow = true; scene.add(bakke);
const hindre = [];

/* Leiren i midten: lysning med bål, telt og skilt */
function lagSkilt(tekst, farge, x, z, rot, b) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 80; const k = c.getContext('2d');
  k.fillStyle = farge; k.fillRect(0, 0, 320, 80); k.fillStyle = '#fff'; k.font = 'bold 30px sans-serif'; k.textAlign = 'center'; k.fillText(tekst, 160, 52);
  const sk = new THREE.Mesh(new THREE.PlaneGeometry(b || 3, 0.75), new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(c)}));
  sk.position.set(x, 1.7, z); sk.rotation.y = rot || 0; scene.add(sk);
  const st = boks(0.12, 1.7, 0.12, mat(0x6b3d1d)); st.position.set(x, 0.85, z - 0.05); scene.add(st);
}
const flammer = [];
(function leir() {
  const l = new THREE.Mesh(new THREE.CircleGeometry(LEIR, 40), mat(0x7a9a4a)); l.rotation.x = -Math.PI / 2; l.position.y = 0.01; l.receiveShadow = true; scene.add(l);
  for (let i = 0; i < 8; i++) { const v = i / 8 * Math.PI * 2, st = boks(0.5, 0.35, 0.5, mat(0x8a8a8a)); st.position.set(Math.cos(v) * 1.1, 0.17, Math.sin(v) * 1.1); scene.add(st); }
  for (let i = 0; i < 3; i++) { const k = boks(0.25, 0.25, 1.6, mat(0x6b3d1d)); k.position.set(0, 0.15, 0); k.rotation.y = i * 1.05; scene.add(k); }
  const fm = new THREE.MeshBasicMaterial({color: 0xff8a1f}), fm2 = new THREE.MeshBasicMaterial({color: 0xffd23f});
  for (let i = 0; i < 5; i++) { const f = boks(0.35, 0.7, 0.35, i % 2 ? fm : fm2); f.castShadow = false; f.position.set(Math.cos(i * 1.3) * 0.3, 0.5, Math.sin(i * 1.3) * 0.3); scene.add(f); flammer.push(f); }
  const lys = new THREE.PointLight(0xffa040, 0.5, 9); lys.position.set(0, 1.5, 0); scene.add(lys);
  hindre.push({x: 0, z: 0, r: 1.5});
  /* telt */
  const telt = new THREE.Mesh(new THREE.ConeGeometry(2.2, 2.6, 4), mat(0xe8b04a)); telt.position.set(-5, 1.3, -4); telt.rotation.y = Math.PI / 4; telt.castShadow = true; scene.add(telt);
  hindre.push({x: -5, z: -4, r: 2});
  lagSkilt('Mixlinger-leiren', '#7a4a24', 4, -5, -0.3, 3.4);
})();

/* Stien nordover og fjellveggen med stengt pass */
const PASS = {x: 0, z: -VERDEN};
(function sti() {
  const s1 = new THREE.Mesh(new THREE.PlaneGeometry(3, VERDEN - LEIR), mat(0x8a7350)); s1.rotation.x = -Math.PI / 2; s1.position.set(0, 0.02, -(VERDEN + LEIR) / 2); s1.receiveShadow = true; scene.add(s1);
  lagSkilt('🌴 Til jungelen', '#2f6b34', 2.6, -VERDEN + 6, 0, 3);
  for (let i = -1; i <= 1; i++) { const st = boks(2.2, 2.2, 2.2, mat(0x7a7468)); st.position.set(i * 1.8, 1.1, -VERDEN + 2); st.rotation.y = i * 0.4; scene.add(st); }
  lagSkilt('Kommer snart!', '#8a2a2a', -2.6, -VERDEN + 6, 0, 3);
})();

/* Fjellene: firkantede klipper som stenger kanten */
(function fjell() {
  const g = new THREE.BoxGeometry(1, 1, 1);
  const n = 110, f = new THREE.InstancedMesh(g, mat(0x8a8578), n), topp = new THREE.InstancedMesh(g, mat(0xf2f2f2), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < n; i++) {
    const v = i / n * Math.PI * 2, r = VERDEN + 6 + rnd() * 4, h = 14 + rnd() * 14, b = 8 + rnd() * 5;
    e.set(0, -v + (rnd() - 0.5) * 0.5, 0); q.setFromEuler(e);
    m.compose(new THREE.Vector3(Math.cos(v) * r, h / 2, Math.sin(v) * r), q, new THREE.Vector3(b, h, b)); f.setMatrixAt(i, m);
    m.compose(new THREE.Vector3(Math.cos(v) * r, h + 1, Math.sin(v) * r), q, new THREE.Vector3(b * 0.6, 3, b * 0.6)); topp.setMatrixAt(i, m);
  }
  f.castShadow = true; f.receiveShadow = true; scene.add(f, topp);
})();

/* Trær: tett skog med høye graner og løvtrær */
const SPESIAL = [{x: 0, z: 0, r: LEIR + 2}];
const trær = [];
for (let i = 0; i < 4000 && trær.length < 900; i++) {
  const v = rnd() * Math.PI * 2, r = LEIR + 1 + Math.sqrt(rnd()) * (VERDEN - LEIR);
  const x = Math.cos(v) * r, z = Math.sin(v) * r;
  if (SPESIAL.some(p => Math.hypot(p.x - x, p.z - z) < p.r)) continue;
  if (Math.abs(x) < 2.6 && z < -LEIR) continue;   /* stien */
  if (trær.some(t => Math.hypot(t.x - x, t.z - z) < 2.5)) continue;
  trær.push({x, z, s: 1 + rnd() * 0.9, gran: rnd() < 0.7});
}
function settKrone(t, f) { const m = new THREE.Matrix4(); m.compose(new THREE.Vector3(t.x, t.y * t.s, t.z), new THREE.Quaternion(), new THREE.Vector3(t.s * f, t.s * (t.gran ? 1.25 : 1) * f, t.s * f)); t.inst.setMatrixAt(t.i, m); t.inst.instanceMatrix.needsUpdate = true; }
function synkTrær() {
  for (const t of trær) {
    const foran = t.z > sp.z - 2 && t.z < sp.z + 18 && Math.abs(t.x - sp.x) < 4 + (t.z - sp.z) * 0.3;
    if (foran !== t.skjult) { t.skjult = foran; settKrone(t, foran ? 0.2 : 1); }
  }
}
(function lagTrær() {
  const stamme = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 2.4, 0.5), mat(0x5a3a20), trær.length);
  const granT = trær.filter(t => t.gran), lovT = trær.filter(t => !t.gran);
  const gran = new THREE.InstancedMesh(new THREE.ConeGeometry(1.6, 4.4, 4), mat(0x1f4f2a), granT.length);
  const lov = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 2.4, 2.6), mat(0x3f7f32), lovT.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sk = new THREE.Vector3();
  trær.forEach((t, i) => { sk.setScalar(t.s); m.compose(new THREE.Vector3(t.x, 1.2 * t.s, t.z), q, sk); stamme.setMatrixAt(i, m); hindre.push({x: t.x, z: t.z, r: 0.5 * t.s}); });
  granT.forEach((t, i) => { t.inst = gran; t.i = i; t.y = 3.6; });
  lovT.forEach((t, i) => { t.inst = lov; t.i = i; t.y = 3.3; });
  trær.forEach(t => { t.skjult = false; settKrone(t, 1); });
  [stamme, gran, lov].forEach(x => { x.castShadow = true; x.receiveShadow = true; scene.add(x); });
  const busk = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.8, 1), mat(0x2f6a26), 260);
  for (let i = 0; i < 260; i++) { const v = rnd() * 6.28, r = LEIR + 1 + rnd() * (VERDEN - LEIR - 1); m.compose(new THREE.Vector3(Math.cos(v) * r, 0.35, Math.sin(v) * r), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rnd() * 3, 0)), sk.setScalar(0.6 + rnd() * 0.8)); busk.setMatrixAt(i, m); }
  const sopp = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 0.25, 0.4), mat(0xd9362a), 90);
  for (let i = 0; i < 90; i++) { const v = rnd() * 6.28, r = LEIR + 1 + rnd() * (VERDEN - LEIR - 1); m.compose(new THREE.Vector3(Math.cos(v) * r, 0.3, Math.sin(v) * r), q, sk.setScalar(1)); sopp.setMatrixAt(i, m); }
  busk.castShadow = true; scene.add(busk, sopp);
})();

/* Mixlinger i tegnefilmstil (Even 11.12: «som Pokémon», men egne figurer): runde, glatte kropper,
   store øyne, sinte bryn og skarpe horn, pigger og hoggtenner */
const TOON = (function () { const d = new Uint8Array([90, 90, 90, 170, 170, 170, 255, 255, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RGBFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = farge => new THREE.MeshToonMaterial({color: farge, gradientMap: TOON});
const KULE = new THREE.SphereGeometry(1, 22, 16);
function kule(rx, ry, rz, m) { const x = new THREE.Mesh(KULE, m); x.scale.set(rx, ry, rz); x.castShadow = true; return x; }
function spiss(r, h, m) { const x = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), m); x.castShadow = true; return x; }
function lys(farge, f) { return new THREE.Color(farge).lerp(new THREE.Color(0xffffff), f).getHex(); }
function lagDyr(o, el) {
  const g = new THREE.Group(), kropp = new THREE.Group(); g.add(kropp);
  const elF = EL[el].farge;
  const m = toon(o.farge), m2 = toon(o.farge2 || o.farge), mage = toon(lys(o.farge, 0.55));
  const skarp = toon(lys(elF, 0.15)), ben_ = toon(0xfff4dc), svart = new THREE.MeshBasicMaterial({color: 0x161320}), hvit = new THREE.MeshBasicMaterial({color: 0xffffff});
  const by = o.ben + o.h / 2;
  const kr = kule(o.b * 0.58, o.h * 0.62, o.l * 0.55, m); kr.position.y = by; kropp.add(kr);
  const bl = kule(o.b * 0.42, o.h * 0.45, o.l * 0.35, mage); bl.position.set(0, by - o.h * 0.08, o.l * 0.25); kropp.add(bl);
  /* hodet */
  const hr = o.hode * 0.62, hode = new THREE.Group();
  if (o.blekk) hode.position.set(0, by + o.h * 0.25, o.l * 0.1);
  else hode.position.set(0, o.ben + o.h * 0.95 + (o.hals || 0), o.l * 0.5);
  kropp.add(hode);
  const ho = kule(hr, hr * 0.92, hr * Math.max(0.9, (o.snute || 1) * 0.75), m); hode.add(ho);
  if ((o.snute || 1) > 1.1) { const sn = kule(hr * 0.5, hr * 0.42, hr * 0.6, mage); sn.position.set(0, -hr * 0.25, hr * (o.snute || 1) * 0.6); hode.add(sn); }
  if (o.hals) { const h = kule(o.b * 0.25, o.hals * 0.8, o.b * 0.25, m); h.position.set(0, o.ben + o.h * 0.75 + o.hals * 0.4, o.l * 0.42); h.rotation.x = 0.35; kropp.add(h); }
  /* store øyne med glans og sinte bryn */
  const front = hr * Math.max(0.9, (o.snute || 1) * 0.75) * 0.78, oy = o.froskeoyne ? hr * 0.75 : hr * 0.18, oR = hr * (o.froskeoyne ? 0.34 : 0.3);
  [-1, 1].forEach(sd => {
    const x = sd * hr * 0.42, z = o.froskeoyne ? hr * 0.3 : front;
    if (o.froskeoyne) { const bul = kule(oR * 1.15, oR * 1.1, oR * 1.1, m); bul.position.set(x, oy, z - 0.04); hode.add(bul); }
    const hv = kule(oR * 0.85, oR, oR * 0.55, hvit); hv.castShadow = false; hv.position.set(x, oy, z + oR * 0.3); hode.add(hv);
    const pu = kule(oR * 0.5, oR * 0.62, oR * 0.3, svart); pu.castShadow = false; pu.position.set(x - sd * oR * 0.08, oy - oR * 0.05, z + oR * 0.7); hode.add(pu);
    const gl = kule(oR * 0.16, oR * 0.16, oR * 0.1, hvit); gl.castShadow = false; gl.position.set(x + oR * 0.18, oy + oR * 0.25, z + oR * 0.92); hode.add(gl);
    const br = kule(oR * 0.95, oR * 0.18, oR * 0.2, svart); br.castShadow = false; br.position.set(x + sd * oR * 0.05, oy + oR * 0.95, z + oR * 0.45); br.rotation.z = sd * 0.5; hode.add(br);
  });
  /* munn med hoggtenner */
  const mz = hr * Math.max(0.9, (o.snute || 1) * 0.75) * 0.92 + ((o.snute || 1) > 1.1 ? hr * 0.3 : 0);
  const munn = kule(hr * 0.3, hr * 0.07, hr * 0.08, svart); munn.castShadow = false; munn.position.set(0, -hr * 0.42, mz); hode.add(munn);
  [-1, 1].forEach(sd => { const t = spiss(hr * 0.06, hr * 0.2, ben_); t.position.set(sd * hr * 0.17, -hr * 0.52, mz + 0.01); t.rotation.x = Math.PI; hode.add(t); });
  /* spisse ører */
  if (o.øre > 0.1) [-1, 1].forEach(sd => { const ø = spiss(hr * 0.22, o.øre * 1.2, m2); ø.position.set(sd * hr * 0.55, hr * 0.7 + o.øre * 0.4, -hr * 0.1); ø.rotation.z = -sd * 0.35; hode.add(ø); });
  /* bein */
  const ben = [];
  if (o.blekk) {
    for (let i = 0; i < 6; i++) { const v = i / 6 * Math.PI * 2 + 0.5, p = new THREE.Group(); p.position.set(Math.cos(v) * o.b * 0.35, o.ben + 0.05, Math.sin(v) * o.l * 0.35);
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.04, o.ben + 0.35, 8), m2); l.castShadow = true; l.position.y = -(o.ben + 0.35) / 2; p.add(l);
      p.rotation.z = Math.cos(v) * 0.7; p.rotation.x = -Math.sin(v) * 0.7; kropp.add(p); ben.push(p); }
  } else {
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => { const p = new THREE.Group(); p.position.set(sx * o.b * 0.36, o.ben + 0.05, sz * o.l * 0.3);
      const l = kule(0.13 + o.b * 0.06, (o.ben + 0.12) / 2, 0.13 + o.b * 0.06, m2); l.position.y = -(o.ben + 0.05) / 2; p.add(l);
      const fot = kule(0.15 + o.b * 0.06, 0.08, 0.2 + o.b * 0.05, m2); fot.position.set(0, -o.ben, 0.05); p.add(fot);
      [-1, 0, 1].forEach(k => { const klo = spiss(0.035, 0.12, ben_); klo.position.set(k * 0.07, -o.ben, 0.25 + o.b * 0.04); klo.rotation.x = Math.PI / 2; p.add(klo); });
      kropp.add(p); ben.push(p); });
  }
  /* hale */
  const hale = new THREE.Group(); hale.position.set(0, o.ben + o.h * 0.6, -o.l * 0.42); kropp.add(hale);
  const hl = o.hale || 0.3;
  if (hl > 0.5) { const h = kule(0.18 + hl * 0.12, 0.18 + hl * 0.12, hl * 0.65, m2); h.position.z = -hl * 0.4; h.position.y = hl * 0.25; h.rotation.x = 0.6; hale.add(h); }
  else { const h = spiss(0.12, hl + 0.2, m2); h.rotation.x = -2; h.position.z = -(hl + 0.2) * 0.4; hale.add(h); }
  /* skarpe detaljer */
  if (o.kvister) [-1, 1].forEach(sd => { const k = spiss(0.07, 0.6, toon(0x5a3a20)); k.position.set(sd * hr * 0.45, hr * 0.95, 0); k.rotation.z = -sd * 0.5; hode.add(k); const bl2 = kule(0.18, 0.06, 0.14, m2); bl2.position.set(sd * hr * 0.75, hr * 1.2, 0); hode.add(bl2); });
  if (o.sopp) { const h = kule(hr * 1.1, hr * 0.45, hr * 1.1, m2); h.position.set(0, hr * 0.85, -0.05); hode.add(h); for (let i = 0; i < 5; i++) { const p = kule(0.07, 0.03, 0.07, hvit); p.position.set(Math.cos(i * 1.3) * hr * 0.6, hr * 1.15, Math.sin(i * 1.3) * hr * 0.6); hode.add(p); } }
  if (o.pigger) for (let i = 0; i < o.pigger; i++) { const f = o.pigger > 1 ? i / (o.pigger - 1) : 0.5; const p = spiss(0.08 + o.b * 0.06, 0.35 + o.h * 0.35 * (1 - Math.abs(f - 0.4)), skarp);
    p.position.set(0, by + o.h * 0.55, o.l * 0.3 - f * o.l * 0.75); p.rotation.x = -0.45; kropp.add(p); }
  if (o.horn) [-1, 1].forEach(sd => { const lang = o.horn > 1 ? 1.6 : 1;
    const h1 = spiss(hr * 0.13, hr * 0.55 * lang, ben_); h1.position.set(sd * hr * 0.38, hr * 0.95, -hr * 0.05); h1.rotation.set(-0.25, 0, -sd * 0.35); hode.add(h1);
    const h2 = spiss(hr * 0.07, hr * 0.4 * lang, ben_); h2.position.set(sd * hr * (0.38 + 0.2 * lang), hr * (0.95 + 0.4 * lang), -hr * 0.2); h2.rotation.set(-0.8, 0, -sd * 0.9); hode.add(h2); });
  if (o.tenner) [-1, 1].forEach(sd => { const t = spiss(0.06, 0.32, ben_); t.position.set(sd * hr * 0.35, -hr * 0.3, mz); t.rotation.x = -0.4; t.rotation.z = sd * 0.3; hode.add(t); });
  const vinger = [];
  if (o.vinger) [-1, 1].forEach(sd => { const pv = new THREE.Group(); pv.position.set(sd * o.b * 0.45, by + o.h * 0.25, -o.l * 0.05);
    const v = kule(o.b * 0.75, 0.05, o.l * 0.42, toon(lys(o.farge2 || o.farge, 0.2))); v.position.set(sd * o.b * 0.7, 0.05, -o.l * 0.12); v.rotation.y = sd * 0.35; pv.add(v);
    for (let k = 0; k < 3; k++) { const f = spiss(0.06, 0.35, skarp); f.position.set(sd * o.b * (0.9 + k * 0.25), 0.05, -o.l * (0.35 + k * 0.08)); f.rotation.x = -1.6; pv.add(f); }
    kropp.add(pv); vinger.push({pv, sd}); });
  const flammeL = [];
  if (o.flammer) { const fm = new THREE.MeshBasicMaterial({color: elF}), fm2 = new THREE.MeshBasicMaterial({color: 0xffe14d});
    for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.11 - (i % 2) * 0.03, 0.42, 8), i % 2 ? fm2 : fm); f.position.set((i - 2) * 0.07, 0.15, -(hl + 0.2) * 0.75 - (i % 2) * 0.06); hale.add(f); flammeL.push(f); } }
  /* elementkrystall i panna */
  const krys = new THREE.Mesh(new THREE.OctahedronGeometry(hr * 0.14, 0), new THREE.MeshBasicMaterial({color: elF})); krys.position.set(0, hr * 0.62, front * 0.85); hode.add(krys);
  /* kraft-aura på bakken */
  const aura = new THREE.Mesh(new THREE.RingGeometry(Math.max(o.b, o.l) * 0.6, Math.max(o.b, o.l) * 0.8, 32), new THREE.MeshBasicMaterial({color: elF, transparent: true, opacity: 0.55, side: THREE.DoubleSide}));
  aura.rotation.x = -Math.PI / 2; aura.position.y = 0.04; g.add(aura);
  g.userData = {kropp, hode, ben, hale, m, m2, vinger, flammeL, aura, fase: rnd() * 6, hoyde: hode.position.y + hr};
  return g;
}
function animerDyr(g, fart, dt) {
  const u = g.userData; u.fase += dt * (4 + fart * 1.6);
  const sv = Math.min(1, fart / 2) * 0.6;
  u.ben.forEach((b, i) => { b.rotation.x = Math.sin(u.fase + (i % 2 ? Math.PI : 0)) * sv; });
  u.kropp.position.y = Math.abs(Math.sin(u.fase)) * 0.08 * Math.min(1, fart);
  u.hale.rotation.y = Math.sin(u.fase * 0.7) * 0.4;
  u.vinger.forEach(w => { w.pv.rotation.z = w.sd * (0.2 + Math.sin(u.fase * 1.5) * 0.35); });
  u.flammeL.forEach((f, i) => { f.scale.y = 0.7 + Math.abs(Math.sin(u.fase * 2 + i)) * 0.8; });
  u.aura.rotation.z += dt * 1.5; u.aura.material.opacity = 0.35 + Math.sin(u.fase * 0.8) * 0.2;
}

/* ---------- Spilleren: EVN-roboten ---------- */
const spiller = new THREE.Group(); scene.add(spiller);
const sp = {x: 0, z: 5, rot: Math.PI, liv: MAKS_LIV, skadeT: 0, rolig: 0, mixer: null, klipp: {}, aktiv: null, gått: 0};
(function () {
  const reserve = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.6, 10), mat(0xffd23f));
  reserve.position.y = 0.9; reserve.castShadow = true; spiller.add(reserve);
  if (!THREE.GLTFLoader) return;
  new THREE.GLTFLoader().load('../../ecoins/helt-robot-v2.glb', gl => {
    const g = gl.scene, b0 = new THREE.Box3().setFromObject(g); g.scale.setScalar(1.7 / (b0.max.y - b0.min.y));
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    spiller.remove(reserve); spiller.add(g);
    sp.mixer = new THREE.AnimationMixer(g); gl.animations.forEach(a => { sp.klipp[a.name] = a; }); robotAnim('Idle');
  }, undefined, () => {});
})();
function robotAnim(n) { if (!sp.mixer) return; const k = sp.klipp[n] || sp.klipp.Idle; if (!k) return; const a = sp.mixer.clipAction(k); if (sp.aktiv === a) return; a.reset().fadeIn(0.15).play(); if (sp.aktiv) sp.aktiv.fadeOut(0.15); sp.aktiv = a; }

/* ---------- Bobler og livbarer ---------- */
const bobler = [];
function boble(tekst, hoyde, obj) { const el = document.createElement('div'); el.className = 'boble'; el.textContent = tekst; $('bobler').appendChild(el); const b = {el, hoyde, obj, vis: true}; bobler.push(b); return b; }
function fjernBoble(b) { b.el.remove(); bobler.splice(bobler.indexOf(b), 1); }

/* ---------- Laget ditt (opptil 3 følger deg) ---------- */
let følgere = [];
function byggLag() {
  følgere.forEach(f => { scene.remove(f.g); f.navn.el.remove(); bobler.splice(bobler.indexOf(f.navn), 1); });
  følgere = s.lag.map((id, i) => {
    const m = finnMix(id), a = ARTER[m.art];
    const g = lagDyr(a.kropp, a.el); g.scale.setScalar(1.6); scene.add(g);
    const f = {m, a, g, x: sp.x + 1.5 * (i - 1), z: sp.z + 2, rot: sp.rot, fart: 0, cd1: 0, cd2: 0, hopp: 0};
    f.navn = boble(kraftTekst(m), (a.kropp.ben + a.kropp.h + a.kropp.hode) * 1.6 + 1, g); f.navn.el.classList.add('liten');
    g.position.set(f.x, 0, f.z);
    return f;
  });
  oppdaterKnapper();
}

/* ---------- Ville Mixlinger ---------- */
const ville = [];
const VILL_ANTALL = 16;
function ledigPlass() {
  for (let n = 0; n < 60; n++) {
    const v = tilf() * Math.PI * 2, r = LEIR + 10 + Math.sqrt(tilf()) * (VERDEN - LEIR - 14);
    const x = Math.cos(v) * r, z = Math.sin(v) * r;
    if (!hindre.some(h => Math.hypot(h.x - x, h.z - z) < h.r + 1) && Math.hypot(x - sp.x, z - sp.z) > 18) return {x, z};
  }
  return {x: 30, z: 30};
}
function nyVill(art, plass) {
  art = art || VILLE[Math.floor(tilf() * VILLE.length)];
  const a = ARTER[art], p = plass || ledigPlass();
  const avst0 = Math.hypot(p.x, p.z);
  const niva = Math.max(1, Math.min(8, Math.round(1 + (avst0 - LEIR) / 18 + (tilf() - 0.5) * 2)));
  const g = lagDyr(a.kropp, a.el); g.scale.setScalar(1.5); scene.add(g);
  const maks = 8 + niva * 4;
  const d = {art, a, g, niva, maks, liv: maks, x: p.x, z: p.z, hjem: {x: p.x, z: p.z}, rot: tilf() * 6, fart: 0, tilst: 'vandrer', maal: null, vent: tilf() * 3, skyv: {x: 0, z: 0}, glimt: 0, angrepT: 0, svakT: 0};
  const bar = document.createElement('div'); bar.className = 'livbar'; bar.innerHTML = '<i></i><span></span>'; $('bobler').appendChild(bar); d.bar = bar;
  bar.lastChild.textContent = kraftTekst({art, niva}); bar.style.display = 'none';
  g.position.set(d.x, 0, d.z);
  ville.push(d); return d;
}
function fjernVill(d) { scene.remove(d.g); d.bar.remove(); ville.splice(ville.indexOf(d), 1); setTimeout(() => { if (ville.length < VILL_ANTALL) nyVill(); }, 15000); }

/* ---------- Egg i skogen ---------- */
const eggSteder = [];
const eggGeo = new THREE.BoxGeometry(0.5, 0.65, 0.5);
const eggFarger = [0xfff1c9, 0xd9f0ff, 0xffd9ec, 0xe0ffd0];
function nyttEgg() {
  const p = ledigPlass();
  const e = {x: p.x, z: p.z, mesh: new THREE.Mesh(eggGeo, mat(eggFarger[Math.floor(tilf() * 4)], {emissive: 0x332a10}))};
  e.mesh.position.set(e.x, 0.4, e.z); e.mesh.castShadow = true; scene.add(e.mesh);
  const glod = new THREE.Mesh(new THREE.CircleGeometry(0.9, 16), new THREE.MeshBasicMaterial({color: 0xfff07a, transparent: true, opacity: 0.45}));
  glod.rotation.x = -Math.PI / 2; glod.position.set(e.x, 0.03, e.z); scene.add(glod); e.glod = glod;
  eggSteder.push(e);
}

/* ---------- Partikler og prosjektiler ---------- */
const partikler = [];
const partGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
function gnister(x, y, z, farge, n, kraft) {
  const m = new THREE.MeshBasicMaterial({color: farge, transparent: true});
  for (let i = 0; i < n; i++) { const p = new THREE.Mesh(partGeo, m); p.position.set(x, y, z); scene.add(p); const k = kraft || 4;
    partikler.push({p, vx: (tilf() - 0.5) * k, vy: tilf() * k * 0.9 + 1, vz: (tilf() - 0.5) * k, t: 0.6 + tilf() * 0.4, m}); }
}
const skudd = [];
const skuddGeo = new THREE.BoxGeometry(0.35, 0.35, 0.35);

/* ---------- Input ---------- */
const taster = {};
const stikk = {x: 0, z: 0, aktiv: false, id: null, sx: 0, sy: 0};
let startet = false, pauset = false, dialog = false;
addEventListener('keydown', e => {
  taster[e.code] = true;
  if (!startet || e.repeat) return;
  if (e.code === 'KeyL' && !pauset && !$('velg').classList.contains('vis')) { if (dialog) lukkLag(); else apneLag(); return; }
  if (pauset || dialog) return;
  if (e.code === 'Digit1' || e.code === 'KeyQ') trekk(0);
  if (e.code === 'Digit2' || e.code === 'KeyF') trekk(1);
  if (e.code === 'KeyE' || e.code === 'Space') { e.preventDefault(); fang(); }
});
addEventListener('keyup', e => { taster[e.code] = false; });
addEventListener('blur', () => { for (const k in taster) taster[k] = false; });

const pinne = $('pinne'), knott = $('knott');
pinne.addEventListener('pointerdown', e => { stikk.aktiv = true; stikk.id = e.pointerId; const r = pinne.getBoundingClientRect(); stikk.sx = r.left + r.width / 2; stikk.sy = r.top + r.height / 2; pinne.setPointerCapture(e.pointerId); flyttStikk(e); });
pinne.addEventListener('pointermove', e => { if (stikk.aktiv && e.pointerId === stikk.id) flyttStikk(e); });
const slipp = e => { if (e.pointerId !== stikk.id) return; stikk.aktiv = false; stikk.x = stikk.z = 0; knott.style.transform = ''; };
pinne.addEventListener('pointerup', slipp); pinne.addEventListener('pointercancel', slipp);
function flyttStikk(e) { let dx = e.clientX - stikk.sx, dy = e.clientY - stikk.sy; const r = 48, l = Math.hypot(dx, dy); if (l > r) { dx *= r / l; dy *= r / l; } stikk.x = dx / r; stikk.z = dy / r; knott.style.transform = `translate(${dx}px,${dy}px)`; }
$('knappT1').addEventListener('click', () => trekk(0));
$('knappT2').addEventListener('click', () => trekk(1));
$('knappHandling').addEventListener('click', () => fang());
$('knappLag').addEventListener('click', () => { if (startet && !pauset) apneLag(); });

/* ---------- Meldinger og HUD ---------- */
function melding(t, ms) { const m = $('melding'); m.textContent = t; m.classList.add('vis'); clearTimeout(melding.t); melding.t = setTimeout(() => m.classList.remove('vis'), ms || 2800); }
function maalTekst() {
  if (s.mix.length < 2) return '🎯 Finn en vill Mixling, gjør den svak og fang den!';
  if (!s.egg.length && s.mix.length < 4) return '🥚 Finn et lysende egg i skogen';
  return `🐾 Du har ${s.mix.length} Mixlinger. Fang flere, eller gå mot fjellene!`;
}
function hud() {
  $('liv').textContent = '❤️'.repeat(sp.liv) + '🤍'.repeat(MAKS_LIV - sp.liv);
  $('venner').textContent = `🐾 ${s.mix.length}`;
  $('egg').textContent = s.egg.length ? '🥚 ' + s.egg.map(m => Math.min(99, Math.floor(m / EGG_METER * 100)) + '%').join(' ') : '🥚 0';
  $('maal').textContent = maalTekst();
}
function oppdaterKnapper() {
  const f = følgere[0]; if (!f) return;
  const el = EL[f.a.el];
  $('knappT1').querySelector('span').textContent = '💥';
  $('knappT2').querySelector('span').textContent = el.ikon;
  $('knappT1').setAttribute('aria-label', 'Trekk 1: ' + følgere.map(x => x.a.t[0]).join(', '));
  $('knappT2').setAttribute('aria-label', 'Trekk 2: ' + følgere.map(x => x.a.t[1]).join(', '));
  $('knappT1').style.background = 'linear-gradient(#ffd75e,#e08a1c)';
  $('knappT2').style.background = f.a.el === 'ild' ? 'linear-gradient(#ff9a3d,#e0451c)' : f.a.el === 'vann' ? 'linear-gradient(#5cc8ff,#1f6fd1)' : 'linear-gradient(#8be36f,#2f9a2f)';
}

/* ---------- Kamp ---------- */
const avst = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const kanTreffes = d => d.tilst !== 'svak' && d.tilst !== 'fanget';
function nærmesteVill(fra, maks) { let best = null, bd = maks; ville.forEach(d => { if (!kanTreffes(d)) return; const a = avst(d, fra); if (a < bd) { bd = a; best = d; } }); return best; }
function skade(f, d, grunn) {
  let x = grunn * (1 + (f.m.niva - 1) * 0.2);
  let tekst = '';
  if (STERK[f.a.el] === d.a.el) { x *= 1.5; tekst = 'Supereffektivt! '; }
  else if (STERK[d.a.el] === f.a.el) { x *= 0.6; }
  return {x, tekst};
}
function treff(d, f, grunn, fra) {
  if (!kanTreffes(d)) return;
  const r = skade(f, d, grunn);
  d.liv -= r.x; d.glimt = 0.25;
  if (r.tekst && !treff.tid) { treff.tid = 1.5; melding('💥 ' + r.tekst + f.a.navn + ' er sterk mot ' + EL[d.a.el].navn + '!', 1500); }
  const a = Math.atan2(d.x - fra.x, d.z - fra.z); d.skyv.x = Math.sin(a) * 7; d.skyv.z = Math.cos(a) * 7;
  if (d.tilst === 'vandrer') d.tilst = 'jakter';
  if (d.liv <= d.maks * 0.3) {
    d.liv = Math.max(1, d.liv); d.tilst = 'svak'; d.svakT = 12;
    d.svakBoble = boble('💫', d.g.userData.hoyde + 1, d.g);
    melding(`💫 ${d.a.navn} er svak! Gå bort og trykk ${TOUCH ? '🎯' : 'E'} for å fange den.`, 3200);
    gi_xp(1);
  }
}
function trekk(nr) {
  if (!startet || pauset || dialog || !følgere.length) return;
  let brukt = false;
  følgere.forEach((f, i) => {
    if (nr === 0 ? f.cd1 > 0 : f.cd2 > 0) return;
    if (nr === 0) {
      /* nærtrekk: hopper fram og treffer alle rundt seg */
      const mål = nærmesteVill(f, 7);
      if (mål) { f.x += (mål.x - f.x) * 0.6; f.z += (mål.z - f.z) * 0.6; f.rot = Math.atan2(mål.x - f.x, mål.z - f.z); }
      f.cd1 = 0.9; f.hopp = 0.35; brukt = true;
      gnister(f.x, 0.6, f.z, EL[f.a.el].farge, 18, 6);
      ville.forEach(d => { if (avst(d, f) < 3.4) treff(d, f, 3, f); });
    } else {
      const mål = nærmesteVill(f, 17);
      if (!mål) { if (i === 0) melding('Ingen ville Mixlinger i nærheten 🌲', 1400); return; }
      f.cd2 = 1.6; brukt = true; f.rot = Math.atan2(mål.x - f.x, mål.z - f.z);
      const k = new THREE.Mesh(skuddGeo, new THREE.MeshBasicMaterial({color: EL[f.a.el].farge})); k.position.set(f.x, 1, f.z); scene.add(k);
      skudd.push({k, f, mål, x: f.x, z: f.z, t: 0});
    }
  });
  if (brukt && følgere[0]) melding(`${følgere[0].a.ikon} ${følgere.map(f => f.a.t[nr]).join(' + ')}!`, 900);
}
function gi_xp(n) {
  følgere.forEach(f => {
    f.m.xp += n;
    const trengs = f.m.niva * 3;
    if (f.m.xp >= trengs && f.m.niva < 50) { f.m.xp -= trengs; f.m.niva++; gnister(f.x, 1.5, f.z, 0xffe14d, 24); melding(`⭐ ${f.a.navn} gikk opp til nivå ${f.m.niva}!`, 2600); f.navn.el.textContent = kraftTekst(f.m); }
  });
  lagre();
}
function nærSvak() { let best = null, bd = 4.5; ville.forEach(d => { if (d.tilst !== 'svak') return; const a = avst(d, sp); if (a < bd) { bd = a; best = d; } }); return best; }
function fang() {
  if (!startet || pauset || dialog) return;
  const d = nærSvak(); if (!d || d.fangT) return;
  d.tilst = 'fanget'; d.fangT = 1.2;
  const bur = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 1.6), new THREE.MeshBasicMaterial({color: 0x9ff0ff, transparent: true, opacity: 0.45, wireframe: false}));
  bur.position.set(d.x, 0.8, d.z); scene.add(bur); d.bur = bur;
  melding('🎯 Fangeboksen ristet...', 1200);
}
function fangFerdig(d) {
  scene.remove(d.bur); d.bur = null; d.fangT = 0;
  const sjanse = 0.55 + (1 - d.liv / d.maks) * 0.4 + (d.forsok || 0) * 0.15;
  if (tilf() < sjanse) {
    if (d.svakBoble) fjernBoble(d.svakBoble);
    gnister(d.x, 1, d.z, 0x9ff0ff, 30);
    const ny = {id: s.neste++, art: d.art, niva: d.niva, xp: 0};
    s.mix.push(ny);
    let tekst = `🎉 Du fanget ${d.a.navn}!`;
    if (s.lag.length < MAKS_LAG) { s.lag.push(ny.id); byggLag(); tekst += ' Den blir med deg.'; } else tekst += ' Den venter i leiren.';
    lagre(); melding(tekst, 3200); gi_xp(1); fjernVill(d); hud();
  } else {
    d.forsok = (d.forsok || 0) + 1; d.tilst = 'svak'; d.svakT = Math.max(d.svakT, 6);
    gnister(d.x, 1, d.z, 0xffffff, 12);
    melding(`😮 ${d.a.navn} slapp ut! Prøv igjen.`, 1800);
  }
}

/* ---------- Egg ---------- */
function klekk(i) {
  s.egg.splice(i, 1);
  let art = EGGARTER[Math.floor(tilf() * EGGARTER.length)];
  if (tilf() < 0.45) art = ['krystallkatt', 'solugle', 'blomsterhjort'][Math.floor(tilf() * 3)];
  const ny = {id: s.neste++, art, niva: 2, xp: 0}; s.mix.push(ny);
  let tekst = `🐣 Egget klekket! Det ble en ${ARTER[art].navn} ${ARTER[art].ikon}!`;
  if (ARTER[art].egg) tekst += ' Den finnes bare i egg!';
  if (s.lag.length < MAKS_LAG) { s.lag.push(ny.id); byggLag(); }
  gnister(sp.x, 1.5, sp.z, 0xfff07a, 30);
  lagre(); melding(tekst, 4200); hud();
}

/* ---------- Lag-menyen ---------- */
function lagKort(m, klikk, med) {
  const a = ARTER[m.art], b = document.createElement('button'); b.type = 'button'; b.className = 'mix' + (med ? ' med' : '');
  b.innerHTML = `<span class="ik"></span><span><b></b><small></small></span>`;
  b.querySelector('.ik').textContent = a.ikon;
  b.querySelector('b').textContent = `${a.navn} ${EL[a.el].ikon}` + (med ? ' ✅' : '');
  b.querySelector('small').textContent = m.niva ? `⚡ Kraft ${kraft(m)} · nivå ${m.niva} · ${a.t[0]} og ${a.t[1]}` : `${a.t[0]} og ${a.t[1]}`;
  b.addEventListener('click', klikk); return b;
}
function tegnLag() {
  const l = $('lagListe'); l.innerHTML = '';
  [...s.mix].sort((x, y) => kraft(y) - kraft(x)).forEach(m => {
    const med = s.lag.includes(m.id);
    l.appendChild(lagKort(m, () => {
      if (med) { if (s.lag.length === 1) { melding('Du må ha minst én Mixling med deg!', 1800); return; } s.lag = s.lag.filter(x => x !== m.id); }
      else { if (s.lag.length >= MAKS_LAG) { melding('Du kan bare ha 3 med deg. Ta ut en først.', 2000); return; } s.lag.push(m.id); }
      lagre(); byggLag(); tegnLag();
    }, med));
  });
}
function apneLag() { if (!startet || !s.mix.length) return; dialog = true; tegnLag(); $('lag').classList.add('vis'); if (window.EVNPauseInert) EVNPauseInert($('lag')); $('lagBeste').focus(); }
function lukkLag() { dialog = false; $('lag').classList.remove('vis'); if (window.EVNPauseInert) EVNPauseInert(null); sist = performance.now(); }
$('lagLukk').addEventListener('click', lukkLag);
$('lagBeste').addEventListener('click', () => {
  s.lag = [...s.mix].sort((x, y) => kraft(y) - kraft(x)).slice(0, MAKS_LAG).map(m => m.id);
  lagre(); byggLag(); tegnLag(); melding('⭐ De sterkeste er med deg nå!', 1800);
});
addEventListener('keydown', e => { if (e.key === 'Escape' && dialog) { e.preventDefault(); e.stopImmediatePropagation(); lukkLag(); } }, true);

/* ---------- Startvalg ---------- */
function visStartvalg() {
  dialog = true; const l = $('velgListe'); l.innerHTML = '';
  ['froggnist', 'bobblopus', 'kvistbamse'].forEach(art => {
    l.appendChild(lagKort({art, niva: 0}, () => {
      const ny = {id: s.neste++, art, niva: 1, xp: 0}; s.mix = [ny]; s.lag = [ny.id]; lagre();
      $('velg').classList.remove('vis'); if (window.EVNPauseInert) EVNPauseInert(null); dialog = false; sist = performance.now();
      byggLag(); hud();
      melding(`${ARTER[art].ikon} ${ARTER[art].navn} er din første Mixling! Finn ville Mixlinger i skogen.`, 4200);
    }));
  });
  $('velg').classList.add('vis'); if (window.EVNPauseInert) EVNPauseInert($('velg'));
  const f = l.querySelector('button'); if (f) f.focus();
}

/* ---------- Bevegelse ---------- */
function skyvUt(o, r) {
  for (const h of hindre) { const dx = o.x - h.x, dz = o.z - h.z; if (Math.abs(dx) > 4 || Math.abs(dz) > 4) continue; const d = Math.hypot(dx, dz), min = h.r + r; if (d < min && d > 0.001) { o.x = h.x + dx / d * min; o.z = h.z + dz / d * min; } }
  const d = Math.hypot(o.x, o.z); if (d > VERDEN) { o.x *= VERDEN / d; o.z *= VERDEN / d; if (o === sp && !skyvUt.meldt) { skyvUt.meldt = true; melding('⛰️ Fjellene er for bratte! Du kan ikke gå lenger.', 2600); setTimeout(() => { skyvUt.meldt = false; }, 6000); } }
  if (o.z < -VERDEN + 4 && Math.abs(o.x) < 4) { o.z = -VERDEN + 4; if (o === sp && !skyvUt.pass) { skyvUt.pass = true; melding('🌴 Veien til jungelen er stengt. Den kommer snart!', 2600); setTimeout(() => { skyvUt.pass = false; }, 6000); } }
}
function snu(a, mål, k) { let d = mål - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * Math.min(1, k); }
function sliten() {
  melding('😴 Uff, du ble sliten! Du hviler deg i leiren.', 3600);
  sp.x = 0; sp.z = 5; sp.liv = MAKS_LIV;
  følgere.forEach((f, i) => { f.x = 1.5 * (i - 1); f.z = 7; });
  ville.forEach(d => { if (d.tilst === 'jakter') { d.tilst = 'vandrer'; d.liv = d.maks; } });
  hud();
}

function oppdater(dt) {
  treff.tid = Math.max(0, (treff.tid || 0) - dt);
  /* spilleren */
  let mx = 0, mz = 0;
  if (taster.KeyW || taster.ArrowUp) mz -= 1; if (taster.KeyS || taster.ArrowDown) mz += 1;
  if (taster.KeyA || taster.ArrowLeft) mx -= 1; if (taster.KeyD || taster.ArrowRight) mx += 1;
  if (stikk.aktiv) { mx = stikk.x; mz = stikk.z; }
  const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
  const fart = 6.5 * Math.min(1, l);
  const fx = sp.x, fz = sp.z;
  sp.x += mx * fart * dt; sp.z += mz * fart * dt; skyvUt(sp, 0.45);
  const steg = Math.hypot(sp.x - fx, sp.z - fz); sp.gått += steg;
  if (l > 0.1) sp.rot = snu(sp.rot, Math.atan2(mx, mz), dt * 12);
  robotAnim(l > 0.1 ? 'Running' : 'Idle');
  if (sp.mixer) sp.mixer.update(dt);
  spiller.position.set(sp.x, 0, sp.z); spiller.rotation.y = sp.rot;
  if (sp.skadeT > 0) { sp.skadeT -= dt; spiller.visible = Math.floor(sp.skadeT * 12) % 2 === 0; } else spiller.visible = true;
  sp.rolig += dt; if (sp.rolig > 5 && sp.liv < MAKS_LIV) { sp.liv++; sp.rolig = 2; hud(); }
  if (Math.hypot(sp.x, sp.z) < LEIR && sp.liv < MAKS_LIV && sp.rolig > 1) { sp.liv = MAKS_LIV; hud(); }

  /* egg: bær dem mens du går, så klekkes de */
  if (s.egg.length && steg > 0) {
    for (let i = 0; i < s.egg.length; i++) s.egg[i] += steg;
    const ferdig = s.egg.findIndex(m => m >= EGG_METER);
    if (ferdig >= 0) klekk(ferdig);
    oppdater.eggT = (oppdater.eggT || 0) + steg; if (oppdater.eggT > 4) { oppdater.eggT = 0; hud(); lagre(); }
  }
  for (let i = eggSteder.length - 1; i >= 0; i--) {
    const e = eggSteder[i]; e.mesh.rotation.y += dt; e.mesh.position.y = 0.4 + Math.sin(performance.now() / 300 + i) * 0.08;
    if (Math.hypot(sp.x - e.x, sp.z - e.z) < 1.6) {
      if (s.egg.length >= MAKS_EGG) { if (!e.meldt) { e.meldt = true; melding('🧺 Eggkurven er full! Gå litt, så klekkes eggene.', 2400); } continue; }
      scene.remove(e.mesh, e.glod); eggSteder.splice(i, 1); s.egg.push(0); lagre(); hud();
      melding(`🥚 Du fant et egg! Gå ${EGG_METER} meter, så klekkes det.`, 3000);
      setTimeout(nyttEgg, 40000);
    } else e.meldt = false;
  }

  /* laget følger etter deg */
  følgere.forEach((f, i) => {
    f.cd1 = Math.max(0, f.cd1 - dt); f.cd2 = Math.max(0, f.cd2 - dt);
    const sv = sp.rot + Math.PI + (i - (følgere.length - 1) / 2) * 0.9;
    const mx2 = sp.x + Math.sin(sv) * 2.4, mz2 = sp.z + Math.cos(sv) * 2.4;
    const dx = mx2 - f.x, dz = mz2 - f.z, d = Math.hypot(dx, dz);
    if (d > 25) { f.x = mx2; f.z = mz2; }
    const v = d > 0.5 ? Math.min(8, d * 2.4) : 0;
    if (v > 0 && f.hopp <= 0) { f.x += dx / d * v * dt; f.z += dz / d * v * dt; f.rot = snu(f.rot, Math.atan2(dx, dz), dt * 8); }
    f.fart = v; skyvUt(f, 0.5);
    let y = 0; if (f.hopp > 0) { f.hopp -= dt; y = Math.sin(Math.max(0, f.hopp) / 0.35 * Math.PI) * 1.2; }
    f.g.position.set(f.x, y, f.z); f.g.rotation.y = f.rot; animerDyr(f.g, f.fart, dt);
  });
  $('knappT1').classList.toggle('vent', !følgere.some(f => f.cd1 <= 0));
  $('knappT2').classList.toggle('vent', !følgere.some(f => f.cd2 <= 0));

  /* ville Mixlinger */
  ville.slice().forEach(d => {
    let mål = null, v = 0;
    const ds = avst(d, sp);
    if (d.tilst === 'vandrer') {
      if (ds < 8 && følgere.length) d.tilst = 'jakter';
      d.vent -= dt; if (!d.maal || d.vent <= 0) { d.maal = {x: d.hjem.x + (tilf() - 0.5) * 10, z: d.hjem.z + (tilf() - 0.5) * 10}; d.vent = 3 + tilf() * 3; }
      mål = d.maal; v = 1.4;
    } else if (d.tilst === 'jakter') {
      if (ds > 20) { d.tilst = 'vandrer'; d.liv = Math.min(d.maks, d.liv + d.maks * 0.3); }
      mål = sp; v = 3.2;
      d.angrepT -= dt;
      if (ds < 1.4 && d.angrepT <= 0 && sp.skadeT <= 0) { d.angrepT = 1.2; sp.liv--; sp.skadeT = 1.4; sp.rolig = 0; gnister(sp.x, 1, sp.z, EL[d.a.el].farge, 10); hud(); if (sp.liv <= 0) sliten(); }
    } else if (d.tilst === 'svak') {
      d.svakT -= dt;
      if (d.svakT <= 0) { d.tilst = 'jakter'; d.liv = d.maks * 0.6; if (d.svakBoble) { fjernBoble(d.svakBoble); d.svakBoble = null; } }
    } else if (d.tilst === 'fanget') {
      d.fangT -= dt; if (d.bur) { d.bur.rotation.y = Math.sin(d.fangT * 20) * 0.15; }
      if (d.fangT <= 0) { fangFerdig(d); return; }
    }
    if (mål) { const dx = mål.x - d.x, dz = mål.z - d.z, a = Math.hypot(dx, dz); if (a > 0.3) { d.x += dx / a * v * dt; d.z += dz / a * v * dt; d.rot = snu(d.rot, Math.atan2(dx, dz), dt * 6); d.fart = v; } else d.fart = 0; } else d.fart = 0;
    d.x += d.skyv.x * dt; d.z += d.skyv.z * dt; d.skyv.x *= Math.pow(0.02, dt); d.skyv.z *= Math.pow(0.02, dt);
    skyvUt(d, 0.5);
    d.g.position.set(d.x, 0, d.z); d.g.rotation.y = d.rot; animerDyr(d.g, d.fart, dt);
    d.g.userData.kropp.rotation.z = d.tilst === 'svak' || d.tilst === 'fanget' ? 0.5 : 0;
    if (d.glimt > 0) { d.glimt -= dt; d.g.userData.m.emissive.setHex(d.glimt > 0 ? 0x803030 : 0); }
  });

  /* prosjektiler */
  for (let i = skudd.length - 1; i >= 0; i--) {
    const k = skudd[i]; k.t += dt;
    const dx = k.mål.x - k.x, dz = k.mål.z - k.z, a = Math.hypot(dx, dz);
    if (a < 0.8 || k.t > 2 || !ville.includes(k.mål)) {
      scene.remove(k.k); skudd.splice(i, 1);
      if (ville.includes(k.mål)) { gnister(k.mål.x, 0.8, k.mål.z, EL[k.f.a.el].farge, 12); treff(k.mål, k.f, 2.5, k); }
      continue;
    }
    k.x += dx / a * 20 * dt; k.z += dz / a * 20 * dt; k.k.position.set(k.x, 1 + Math.sin(k.t * 10) * 0.1, k.z); k.k.rotation.x += dt * 8; k.k.rotation.y += dt * 6;
  }
  for (let i = partikler.length - 1; i >= 0; i--) { const p = partikler[i]; p.t -= dt; p.vy -= 9 * dt; p.p.position.x += p.vx * dt; p.p.position.y = Math.max(0.05, p.p.position.y + p.vy * dt); p.p.position.z += p.vz * dt; p.m.opacity = Math.min(1, p.t * 2); if (p.t <= 0) { scene.remove(p.p); partikler.splice(i, 1); } }
  flammer.forEach((f, i) => { f.scale.y = 0.8 + Math.sin(performance.now() / 90 + i) * 0.3; });

  const svak = nærSvak();
  $('knappHandling').hidden = !svak;
  $('hint').textContent = svak ? (TOUCH ? `Trykk 🎯 for å fange ${svak.a.navn}` : `Trykk E for å fange ${svak.a.navn}`) : '';

  synkTrær();
  const kd = innerWidth < innerHeight ? 14 : 11;
  kamera.position.lerp(new THREE.Vector3(sp.x, kd * 1.25, sp.z + kd * 0.8), 1 - Math.pow(0.001, dt));
  kamera.lookAt(sp.x, 1, sp.z);
  sol.position.set(sp.x + 15, 30, sp.z + 10); sol.target.position.set(sp.x, 0, sp.z);
}

/* Bobler og livbarer følger 3D-figurene på skjermen */
const v3 = new THREE.Vector3();
function tilSkjerm(x, y, z, el) { v3.set(x, y, z).project(kamera); if (v3.z > 1 || Math.abs(v3.x) > 1.2 || Math.abs(v3.y) > 1.2) { el.style.display = 'none'; return; } el.style.display = ''; el.style.transform = `translate(${(v3.x + 1) / 2 * innerWidth}px,${(1 - v3.y) / 2 * innerHeight}px) translate(-50%,-100%)`; }
function oppdaterBobler() {
  bobler.forEach(b => { if (!b.vis) { b.el.style.display = 'none'; return; } tilSkjerm(b.obj.position.x, b.hoyde, b.obj.position.z, b.el); });
  ville.forEach(d => { if (avst(d, sp) > 22) { d.bar.style.display = 'none'; return; } tilSkjerm(d.x, d.g.userData.hoyde * 1.5 + 0.6, d.z, d.bar); d.bar.firstChild.style.width = Math.max(0, d.liv / d.maks * 100) + '%'; d.bar.firstChild.style.background = d.tilst === 'svak' || d.tilst === 'fanget' ? '#ffd23f' : '#ff5c5c'; });
}

/* ---------- Løkke ---------- */
let sist = performance.now();
function løkke(t) {
  requestAnimationFrame(løkke);
  const dt = Math.min(0.05, (t - sist) / 1000); sist = t;
  if (startet && !pauset && !dialog) oppdater(dt);
  else if (!startet) { kamera.position.set(Math.sin(t / 7000) * 26, 20, Math.cos(t / 7000) * 26); kamera.lookAt(0, 1, 0); sol.position.set(15, 30, 10); flammer.forEach((f, i) => { f.scale.y = 0.8 + Math.sin(t / 90 + i) * 0.3; }); }
  renderer.render(scene, kamera); if (startet) oppdaterBobler();
}
for (let i = 0; i < VILL_ANTALL; i++) nyVill(VILLE[i % VILLE.length]);
for (let i = 0; i < 5; i++) nyttEgg();
requestAnimationFrame(løkke);
spiller.position.set(sp.x, 0, sp.z);

/* ---------- Start, pause og kart ---------- */
document.body.classList.toggle('touch', TOUCH);
$('startBtn').addEventListener('click', () => {
  if (startet) return;
  startet = true; $('start').classList.remove('vis'); $('hud').hidden = false; $('kontroller').hidden = false;
  hud(); try { document.dispatchEvent(new Event('evn-start')); } catch (e) {}
  if (!s.mix.length) visStartvalg();
  else { byggLag(); melding('Velkommen tilbake! Mixlingene dine venter 🐾', 3000); }
  if (TESTMODUS) setTimeout(() => melding('🧪 Testmodus: egen lagring', 2000), 3200);
});
const TEMA = {panel: 'rgba(24,48,32,.97)', ink: '#fff', hi: '#ffd23f', btn: '#ffd23f', btnInk: '#3b2a00', font: "'Nunito', system-ui, sans-serif", head: "'Lilita One', sans-serif", headW: 400};
window.__evnP = EVNPause({
  mappe: TESTMODUS ? 'mixlinger-test' : 'mixlinger', avsluttId: 'evnAvslutt',
  tema: TEMA,
  knapp: (b, k) => { $('hoyre').insertBefore(b, $('evnAvslutt')); if (k) $('hoyre').insertBefore(k, b); },
  kanPause: () => startet && !dialog && !$('feil').classList.contains('vis'),
  aktiv: () => startet && !pauset && !dialog,
  pause: () => { pauset = true; for (const k in taster) taster[k] = false; stikk.aktiv = false; stikk.x = stikk.z = 0; knott.style.transform = ''; lagre(); },
  fortsett: () => { pauset = false; sist = performance.now(); },
  lagre: lagre,
  styring: () => TOUCH
    ? '🕹️ Dra i spaken nede til venstre for å gå<br>💥 Trekk 1: nærangrep · 🔥💧🌿 Trekk 2: skudd<br>🎯 Fang en svak Mixling når du står ved den<br>🐾 Velg hvem som er med deg<br>🥚 Gå med egg, så klekkes de'
    : '⬆️⬇️⬅️➡️ eller WASD: gå<br>1: 💥 nærangrep · 2: 🔥💧🌿 skudd<br>E: fang en svak Mixling<br>L: Mixlingene dine<br>🥚 Gå med egg, så klekkes de<br>M: kart · P eller Esc: pause',
  kart: {
    forhold: 1,
    info: () => `🐾 ${s.mix.length} Mixlinger`,
    tegn: (c, b, h) => {
      const sk = b / ((VERDEN + 14) * 2), px = x => b / 2 + x * sk, pz = z => h / 2 + z * sk, f = Math.min(2, Math.max(1, b / 600));
      c.fillStyle = '#8a8578'; c.beginPath(); c.arc(b / 2, h / 2, (VERDEN + 12) * sk, 0, 7); c.fill();
      c.fillStyle = '#3f6e2c'; c.beginPath(); c.arc(b / 2, h / 2, VERDEN * sk, 0, 7); c.fill();
      c.fillStyle = '#1f4f2a'; trær.forEach(t => { c.fillRect(px(t.x) - 1.5, pz(t.z) - 1.5, 3, 3); });
      c.fillStyle = '#7a9a4a'; c.beginPath(); c.arc(px(0), pz(0), LEIR * sk, 0, 7); c.fill();
      c.fillStyle = '#8a7350'; c.fillRect(px(-1.5), pz(-VERDEN), 3 * sk, (VERDEN - LEIR) * sk);
      const ikon = (t, x, z, st) => { c.font = `${(st || 22) * f}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, px(x), pz(z)); };
      ikon('🏕️', 0, 0); ikon('🌴', 0, -VERDEN - 6);
      eggSteder.forEach(e => ikon('🥚', e.x, e.z, 16));
      ville.forEach(d => ikon(d.a.ikon, d.x, d.z, 14));
      c.fillStyle = '#ffd23f'; c.strokeStyle = '#000'; c.lineWidth = 2; c.beginPath(); c.arc(px(sp.x), pz(sp.z), 8 * f, 0, 7); c.fill(); c.stroke();
    }
  }
});
EVNNullstill({
  nokler: [NOKKEL], tekst: 'Alle Mixlingene og eggene dine blir borte.',
  tema: TEMA,
  plasser: el => { $('startBtn').after(el); }, vis: () => !startet
});
/* Testkrok for automatiske tester (bare med ?test) */
if (TESTMODUS) window.__mx = {s, sp, ville, følgere: () => følgere, eggSteder, trekk, fang, treff, klekk, apneLag, lukkLag, byggLag, lagDyr, ARTER, scene, kamera};
})();
