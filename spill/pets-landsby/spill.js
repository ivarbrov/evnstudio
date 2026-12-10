/* Pets-landsbyen – EVN Studio. Even 10.12.2026.
   Utforsk skogen, plukk epler, tem den rare hesten og hjelp skyggedyrene å bli snille igjen.
   De reddede dyrene flytter til landsbyen din. Første spillbare versjon (0.1). */
'use strict';
(function () {
if (window.PL_INGEN_WEBGL) return;
const VERSJON = window.PL_VERSJON || '0.2.0';
const TESTMODUS = new URLSearchParams(location.search).has('test');
const NOKKEL = TESTMODUS ? 'pets-landsby-test-v1' : 'pets-landsby-v1';
const $ = id => document.getElementById(id);
const TOUCH = matchMedia('(pointer: coarse)').matches;
const MAKS_EPLER = 10, MAKS_LIV = 5, VERDEN = 95, LANDSBY = 30;

/* ---------- Lagring ---------- */
let s = {v: 1, tamet: false, epler: 0, reddet: []};
try { const l = JSON.parse(localStorage.getItem(NOKKEL)); if (l && l.v === 1) s = Object.assign(s, l); } catch (e) {}
if (!Array.isArray(s.reddet)) s.reddet = [];
s.epler = Math.max(0, Math.min(MAKS_EPLER, s.epler | 0));
function lagre() { try { localStorage.setItem(NOKKEL, JSON.stringify(s)); } catch (e) {} }

/* ---------- Tilfeldig, men lik hver gang ---------- */
let frø = 20261210;
function rnd() { frø |= 0; frø = frø + 0x6D2B79F5 | 0; let t = Math.imul(frø ^ frø >>> 15, 1 | frø); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }

/* ---------- Scene ---------- */
const lerret = $('lerret');
const renderer = new THREE.WebGLRenderer({canvas: lerret, antialias: true});
renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fd4f0); scene.fog = new THREE.Fog(0x9fd4f0, 40, 95);
const kamera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
scene.add(new THREE.HemisphereLight(0xdff3ff, 0x4a6b2a, 0.5));
const sol = new THREE.DirectionalLight(0xfff2d6, 0.7);
sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024);
Object.assign(sol.shadow.camera, {left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 90});
scene.add(sol, sol.target);
function storrelse() { const b = innerWidth, h = innerHeight; renderer.setSize(b, h, false); kamera.aspect = b / h; kamera.fov = b < h ? 62 : 50; kamera.updateProjectionMatrix(); }
addEventListener('resize', storrelse); storrelse();

const mat = (farge, ekstra) => new THREE.MeshLambertMaterial(Object.assign({color: farge}, ekstra || {}));
function boks(b, h, d, m) { const x = new THREE.Mesh(new THREE.BoxGeometry(b, h, d), m); x.castShadow = true; x.receiveShadow = true; return x; }

/* ---------- Bakke, landsby og stier ---------- */
const bakke = new THREE.Mesh(new THREE.CircleGeometry(VERDEN + 30, 64), mat(0x5f9e3a));
bakke.rotation.x = -Math.PI / 2; bakke.receiveShadow = true; scene.add(bakke);
const plass = new THREE.Mesh(new THREE.CircleGeometry(LANDSBY, 64), mat(0x7cb342)); plass.rotation.x = -Math.PI / 2; plass.position.y = 0.01; plass.receiveShadow = true; scene.add(plass);

const hindre = [];   /* {x, z, r}: trær, steiner og hus som stopper deg */
/* Landsbyen (Even 10.12: forslag B + C): stor plass med innsjø og bro, og ett område for hver dyregruppe */
const INNSJO = {x: 21, z: 6, rx: 7, rz: 11};
const OMRADER = [
  {id: 'hest', navn: 'Hestebeite', x: -17, z: -14, farge: 0xa8d46f, skilt: '#a0703f'},
  {id: 'bjorn', navn: 'Bjørnehula', x: 10, z: -20, farge: 0xb3a68d, skilt: '#5a4a3a'},
  {id: 'kanin', navn: 'Kaninhagen', x: -18, z: 13, farge: 0xf5b6d0, skilt: '#c2457e'},
  {id: 'ulv', navn: 'Ulvetårnet', x: 4, z: 20, farge: 0xbba8f0, skilt: '#5a3fa0'}
];
function lagSkilt(tekst, farge, x, z, rot) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 80; const k = c.getContext('2d');
  k.fillStyle = farge; k.fillRect(0, 0, 256, 80); k.fillStyle = '#fff'; k.font = 'bold 32px sans-serif'; k.textAlign = 'center'; k.fillText(tekst, 128, 52);
  const sk = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.75), new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(c)}));
  sk.position.set(x, 1.7, z); sk.rotation.y = rot || 0; scene.add(sk);
  const st = boks(0.12, 1.7, 0.12, mat(0x6b3d1d)); st.position.set(x, 0.85, z - 0.05); scene.add(st);
}
function gjerde(x, z, b, d) {
  for (let i = 0; i <= b; i += 2) for (const zz of [z - d / 2, z + d / 2]) { if (zz === z + d / 2 && Math.abs(i - b / 2) < 2) continue; const p = boks(0.18, 0.9, 0.18, mat(0xa0703f)); p.position.set(x - b / 2 + i, 0.45, zz); scene.add(p); }
  for (let i = 0; i <= d; i += 2) for (const xx of [x - b / 2, x + b / 2]) { const p = boks(0.18, 0.9, 0.18, mat(0xa0703f)); p.position.set(xx, 0.45, z - d / 2 + i); scene.add(p); }
  [z - d / 2, z + d / 2].forEach((zz, j) => { const l = boks(b, 0.12, 0.08, mat(0xb98a55)); l.position.set(x, 0.7, zz); if (j === 0) scene.add(l); });
}
function hus(x, z, b, d, vegg, tak) {
  const g = new THREE.Group(); const v = boks(b, 2.2, d, mat(vegg)); v.position.y = 1.1; g.add(v);
  const t = new THREE.Mesh(new THREE.ConeGeometry(Math.max(b, d) * 0.78, 1.6, 4), mat(tak)); t.position.y = 3; t.rotation.y = Math.PI / 4; t.castShadow = true; g.add(t);
  const dor = boks(0.8, 1.4, 0.1, mat(0x6b3d1d)); dor.position.set(0, 0.7, d / 2 + 0.03); g.add(dor);
  g.position.set(x, 0, z); scene.add(g); hindre.push({x, z, r: Math.max(b, d) * 0.6});
}
function landsby() {
  /* hovedhuset og fontenen på torget */
  hus(0, -5, 4.5, 3.6, 0xc98b4f, 0xb5432f);
  const font = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2, 0.6, 20), mat(0xb8b8b8)); font.position.set(0, 0.3, 3); font.castShadow = true; scene.add(font);
  const vann = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.1, 20), mat(0x7fc4ef)); vann.position.set(0, 0.62, 3); scene.add(vann);
  hindre.push({x: 0, z: 3, r: 1.9});
  lagSkilt('Pets-landsbyen', '#7a4a24', 4, 6, -0.3);
  /* stier fra torget til hvert område */
  OMRADER.forEach(o => { const l = Math.hypot(o.x, o.z); const sti = new THREE.Mesh(new THREE.PlaneGeometry(2.4, l), mat(0xd9c49a)); sti.rotation.x = -Math.PI / 2; sti.rotation.z = -Math.atan2(o.x, o.z); sti.position.set(o.x / 2, 0.02, o.z / 2); sti.receiveShadow = true; scene.add(sti); });
  /* områdene */
  OMRADER.forEach(o => { const f = new THREE.Mesh(new THREE.CircleGeometry(6.5, 32), mat(o.farge)); f.rotation.x = -Math.PI / 2; f.position.set(o.x, 0.03, o.z); f.receiveShadow = true; scene.add(f); });
  const [H, B, K, U] = OMRADER;
  gjerde(H.x, H.z, 12, 10); hus(H.x - 3.5, H.z - 2.5, 3.2, 2.6, 0x9c5b34, 0x6b3d1d); lagSkilt(H.navn, H.skilt, H.x + 4, H.z + 6, 0);
  const hule = new THREE.Mesh(new THREE.SphereGeometry(3.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x8a8273)); hule.position.set(B.x, 0, B.z - 2); hule.castShadow = true; scene.add(hule); hindre.push({x: B.x, z: B.z - 2, r: 3});
  const apning = new THREE.Mesh(new THREE.CircleGeometry(1.2, 16, 0, Math.PI), new THREE.MeshBasicMaterial({color: 0x241c14})); apning.position.set(B.x, 0.02, B.z + 1.15); scene.add(apning);
  lagSkilt(B.navn, B.skilt, B.x + 4.5, B.z + 4, -0.2);
  for (let i = 0; i < 3; i++) { const bur = boks(1.4, 1, 1.1, mat(0xf2b8d0)); bur.position.set(K.x - 3 + i * 2.2, 0.5, K.z - 2.5); scene.add(bur); hindre.push({x: K.x - 3 + i * 2.2, z: K.z - 2.5, r: 0.8}); }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { const g = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.35, 5), mat(0xff8a1f)); g.position.set(K.x - 2 + j * 1, 0.18, K.z + 1 + i * 0.9); scene.add(g); }
  lagSkilt(K.navn, K.skilt, K.x + 4.5, K.z - 4, 0.3);
  const torn = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.6, 6, 10), mat(0xa597c9)); torn.position.set(U.x, 3, U.z + 1.5); torn.castShadow = true; scene.add(torn);
  const tornTak = new THREE.Mesh(new THREE.ConeGeometry(1.9, 2.2, 10), mat(0x5a3fa0)); tornTak.position.set(U.x, 7.1, U.z + 1.5); tornTak.castShadow = true; scene.add(tornTak); hindre.push({x: U.x, z: U.z + 1.5, r: 1.7});
  lagSkilt(U.navn, U.skilt, U.x - 4.5, U.z - 2, 0.2);
  /* innsjøen med brygge og bro */
  const sjo = new THREE.Mesh(new THREE.CircleGeometry(1, 40), mat(0x3d8fc9)); sjo.scale.set(INNSJO.rx, INNSJO.rz, 1); sjo.rotation.x = -Math.PI / 2; sjo.position.set(INNSJO.x, 0.04, INNSJO.z); scene.add(sjo);
  const bro = boks(INNSJO.rx * 2 + 2, 0.25, 2.2, mat(0xa0703f)); bro.position.set(INNSJO.x, 0.25, INNSJO.z); scene.add(bro);
  [-1, 1].forEach(sd => { const rek = boks(INNSJO.rx * 2 + 2, 0.12, 0.12, mat(0x6b3d1d)); rek.position.set(INNSJO.x, 0.9, INNSJO.z + sd * 1.05); scene.add(rek); });
  for (let i = 0; i < 7; i++) { const v = i / 7 * Math.PI * 2, n = new THREE.Mesh(new THREE.CircleGeometry(0.5, 10), mat(0x4caf50)); n.rotation.x = -Math.PI / 2; n.position.set(INNSJO.x + Math.cos(v) * INNSJO.rx * 0.6, 0.06, INNSJO.z + Math.sin(v) * INNSJO.rz * 0.6); if (Math.abs(n.position.z - INNSJO.z) > 2) scene.add(n); }
}
landsby();

/* Trær med InstancedMesh: raskt også på mobil */
const SPESIAL = [];   /* steder uten trær */
const EPLETRAER = [[40, 20], [-42, -10], [12, -44]].map(([x, z]) => ({x, z}));
const HEST_HJEM = {x: 48, z: -26};
EPLETRAER.forEach(e => SPESIAL.push({x: e.x, z: e.z, r: 5}));
SPESIAL.push({x: HEST_HJEM.x, z: HEST_HJEM.z, r: 8}, {x: 0, z: 0, r: LANDSBY + 3});
const trær = [];
for (let i = 0; i < 900 && trær.length < 460; i++) {
  const v = rnd() * Math.PI * 2, r = LANDSBY + 2 + Math.sqrt(rnd()) * (VERDEN - LANDSBY);
  const x = Math.cos(v) * r, z = Math.sin(v) * r;
  if (SPESIAL.some(p => Math.hypot(p.x - x, p.z - z) < p.r)) continue;
  if (trær.some(t => Math.hypot(t.x - x, t.z - z) < 3.2)) continue;
  trær.push({x, z, s: 0.8 + rnd() * 0.7, gran: rnd() < 0.55});
}
/* tett kant så du ikke går ut av verden */
for (let i = 0; i < 130; i++) { const v = i / 130 * Math.PI * 2, r = VERDEN + 4 + rnd() * 3; trær.push({x: Math.cos(v) * r, z: Math.sin(v) * r, s: 1.2 + rnd() * 0.5, gran: true}); }
function settKrone(t, f) { const m = new THREE.Matrix4(); m.compose(new THREE.Vector3(t.x, t.y * t.s, t.z), new THREE.Quaternion(), new THREE.Vector3(t.s * f, t.s * f, t.s * f)); t.inst.setMatrixAt(t.i, m); t.inst.instanceMatrix.needsUpdate = true; }
/* Trær mellom kameraet og roboten krymper, så du alltid ser deg selv */
function synkTrær() {
  for (const t of trær) {
    const foran = t.z > sp.z - 1 && t.z < sp.z + 14 && Math.abs(t.x - sp.x) < 2.2 + (t.z - sp.z) * 0.12;
    if (foran !== t.skjult) { t.skjult = foran; settKrone(t, foran ? 0.25 : 1); }
  }
}
(function lagTrær() {
  const stamme = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.32, 1.6, 6), mat(0x7a5230), trær.length);
  const granKrone = trær.filter(t => t.gran), lovKrone = trær.filter(t => !t.gran);
  const gran = new THREE.InstancedMesh(new THREE.ConeGeometry(1.5, 3.6, 7), mat(0x2f6b34), granKrone.length);
  const lov = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.6, 0), mat(0x4f9a3c), lovKrone.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sk = new THREE.Vector3();
  trær.forEach((t, i) => { sk.setScalar(t.s); m.compose(new THREE.Vector3(t.x, 0.8 * t.s, t.z), q, sk); stamme.setMatrixAt(i, m); hindre.push({x: t.x, z: t.z, r: 0.6 * t.s}); });
  granKrone.forEach((t, i) => { t.inst = gran; t.i = i; t.y = 3.1; });
  lovKrone.forEach((t, i) => { t.inst = lov; t.i = i; t.y = 2.7; });
  trær.forEach(t => { t.skjult = false; settKrone(t, 1); });
  [stamme, gran, lov].forEach(x => { x.castShadow = true; x.receiveShadow = true; scene.add(x); });
  /* busker og blomster for liv i skogen */
  const busk = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.7, 0), mat(0x3f8a32), 120);
  const blomst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 6, 4), mat(0xffffff), 200);
  const farger = [0xff6fa8, 0xffe14d, 0xffffff, 0x9b7bff];
  for (let i = 0; i < 120; i++) { const v = rnd() * 6.28, r = LANDSBY + 1 + rnd() * (VERDEN - LANDSBY - 1); m.compose(new THREE.Vector3(Math.cos(v) * r, 0.35, Math.sin(v) * r), q, sk.setScalar(0.7 + rnd() * 0.8)); busk.setMatrixAt(i, m); }
  for (let i = 0; i < 200; i++) { const v = rnd() * 6.28, r = 3 + rnd() * (VERDEN - 3); m.compose(new THREE.Vector3(Math.cos(v) * r, 0.12, Math.sin(v) * r), q, sk.setScalar(1)); blomst.setMatrixAt(i, m); blomst.setColorAt(i, new THREE.Color(farger[i % 4])); }
  busk.castShadow = true; scene.add(busk, blomst);
})();

/* ---------- Epletrær ---------- */
const eplGeo = new THREE.SphereGeometry(0.22, 10, 8), eplMat = mat(0xe8302a);
EPLETRAER.forEach(e => {
  const g = new THREE.Group();
  const st = boks(0.45, 2, 0.45, mat(0x7a5230)); st.position.y = 1; g.add(st);
  const kr = new THREE.Mesh(new THREE.IcosahedronGeometry(2, 1), mat(0x58b043)); kr.position.y = 3.2; kr.castShadow = true; g.add(kr);
  e.epler = [];
  for (let i = 0; i < 6; i++) { const v = i / 6 * Math.PI * 2, a = new THREE.Mesh(eplGeo, eplMat); a.position.set(Math.cos(v) * 1.7, 2.6 + (i % 2) * 0.8, Math.sin(v) * 1.7); g.add(a); e.epler.push(a); }
  e.vokse = 0; g.position.set(e.x, 0, e.z); scene.add(g); hindre.push({x: e.x, z: e.z, r: 0.6});
});

/* ---------- Dyr bygget av klosser ---------- */
function lagDyr(o) {
  const g = new THREE.Group(), kropp = new THREE.Group(); g.add(kropp);
  const m = mat(o.farge), m2 = mat(o.farge2 || o.farge);
  const b = boks(o.b, o.h, o.l, m); b.position.y = o.ben + o.h / 2; kropp.add(b);
  const hode = new THREE.Group(); hode.position.set(0, o.ben + o.h + (o.hals || 0), o.l / 2 + o.hode * 0.3); kropp.add(hode);
  const ho = boks(o.hode * 0.9, o.hode * 0.85, o.hode * (o.snute || 1.2), m); hode.add(ho);
  if (o.hals) { const h = boks(o.b * 0.45, o.hals + 0.3, o.b * 0.5, m); h.position.set(0, o.ben + o.h + o.hals / 2 - 0.1, o.l / 2 - 0.1); h.rotation.x = 0.35; kropp.add(h); }
  const oyeM = new THREE.MeshBasicMaterial({color: o.oye || 0x1a1a1a});
  [-1, 1].forEach(sd => { const oy = boks(0.1, 0.12, 0.06, oyeM); oy.castShadow = false; oy.position.set(sd * o.hode * 0.3, o.hode * 0.15, o.hode * (o.snute || 1.2) / 2); hode.add(oy); });
  [-1, 1].forEach(sd => { const ø = boks(0.14, o.øre || 0.3, 0.1, m2); ø.position.set(sd * o.hode * 0.3, o.hode * 0.5 + (o.øre || 0.3) / 2, -0.05); hode.add(ø); });
  const ben = [];
  [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => { const p = new THREE.Group(); p.position.set(sx * (o.b / 2 - 0.12), o.ben, sz * (o.l / 2 - 0.15)); const l = boks(0.2, o.ben, 0.2, m2); l.position.y = -o.ben / 2; p.add(l); kropp.add(p); ben.push(p); });
  const hale = boks(0.15, 0.15, o.hale || 0.5, m2); hale.position.set(0, o.ben + o.h * 0.8, -o.l / 2 - (o.hale || 0.5) / 2); hale.rotation.x = -0.5; kropp.add(hale);
  g.userData = {kropp, hode, ben, hale, m, m2, oyeM, fase: rnd() * 6, hoyde: o.ben + o.h + (o.hals || 0) + o.hode};
  return g;
}
function animerDyr(g, fart, dt) {
  const u = g.userData; u.fase += dt * (4 + fart * 1.6);
  const sv = Math.min(1, fart / 2) * 0.6;
  u.ben.forEach((b, i) => { b.rotation.x = Math.sin(u.fase + (i === 0 || i === 3 ? 0 : Math.PI)) * sv; });
  u.kropp.position.y = Math.abs(Math.sin(u.fase)) * 0.06 * Math.min(1, fart);
  u.hale.rotation.y = Math.sin(u.fase * 0.7) * 0.4;
}

/* ---------- Spilleren: EVN-roboten ---------- */
const spiller = new THREE.Group(); scene.add(spiller);
const sp = {x: 0, z: 8, rot: Math.PI, liv: MAKS_LIV, skadeT: 0, rolig: 0, mixer: null, klipp: {}, aktiv: null};
(function () {
if (window.PL_INGEN_WEBGL) return;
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

/* ---------- Hesten med flammeman ---------- */
const hest = lagDyr({farge: 0xf4ead8, farge2: 0xd9c8a8, b: 0.8, h: 0.8, l: 1.9, ben: 1.1, hals: 0.7, hode: 0.55, snute: 1.5, øre: 0.25, hale: 0.1});
const flammeMat = new THREE.MeshBasicMaterial({color: 0xff7a1a});
const man = [];
for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.6, 5), flammeMat); f.position.set(0, 2.75 - i * 0.16, 0.9 - i * 0.2); hest.userData.kropp.add(f); man.push(f); }
for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.7, 5), flammeMat); f.position.set(0, 1.75 - i * 0.2, -1.05 - i * 0.25); f.rotation.x = -2.2; hest.userData.kropp.add(f); man.push(f); }
scene.add(hest);
const hs = {x: HEST_HJEM.x, z: HEST_HJEM.z, rot: 0, fart: 0, cdIld: 0, cdEple: 0, spark: 0};
if (s.tamet) { hs.x = sp.x + 2; hs.z = sp.z + 2; }

/* Tekstbobler over ting (HTML, følger 3D-posisjonen) */
const bobler = [];
function boble(tekst, hoyde) { const el = document.createElement('div'); el.className = 'boble'; el.textContent = tekst; $('bobler').appendChild(el); const b = {el, hoyde, obj: null, vis: true}; bobler.push(b); return b; }
const hestBoble = boble('❓', 3.6); hestBoble.obj = hest; if (s.tamet) hestBoble.vis = false;

/* ---------- Skyggedyrene ---------- */
const DYRTYPER = [
  {navn: 'Prikkebjørn', farge: 0x7fb6ff, farge2: 0xffffff, b: 1.1, h: 0.9, l: 1.4, ben: 0.5, hode: 0.7, snute: 0.9, øre: 0.25, hale: 0.2},
  {navn: 'Glitterrev', farge: 0xff9a3d, farge2: 0xfff1e0, b: 0.5, h: 0.45, l: 1.0, ben: 0.4, hode: 0.45, snute: 1.4, øre: 0.35, hale: 0.8},
  {navn: 'Hoppekanin', farge: 0xffb3d9, farge2: 0xffffff, b: 0.5, h: 0.5, l: 0.7, ben: 0.3, hode: 0.45, snute: 1, øre: 0.7, hale: 0.15},
  {navn: 'Lillaulv', farge: 0xa07cff, farge2: 0xe6dbff, b: 0.6, h: 0.55, l: 1.2, ben: 0.6, hode: 0.5, snute: 1.4, øre: 0.35, hale: 0.7},
  {navn: 'Grønnhjort', farge: 0x6fd36f, farge2: 0xd8ffd0, b: 0.6, h: 0.6, l: 1.3, ben: 0.9, hals: 0.4, hode: 0.45, snute: 1.3, øre: 0.6, hale: 0.2},
  {navn: 'Stripegris', farge: 0xffc4a8, farge2: 0x8f5b47, b: 0.8, h: 0.6, l: 1.1, ben: 0.35, hode: 0.55, snute: 1.1, øre: 0.25, hale: 0.25},
  {navn: 'Gullgrevling', farge: 0xffd23f, farge2: 0x40372c, b: 0.6, h: 0.4, l: 0.9, ben: 0.3, hode: 0.45, snute: 1.3, øre: 0.15, hale: 0.3},
  {navn: 'Regnbuelama', farge: 0xffffff, farge2: 0xff6fa8, b: 0.6, h: 0.7, l: 1.1, ben: 0.9, hals: 0.8, hode: 0.45, snute: 1.2, øre: 0.4, hale: 0.25}
];
const HJEM = [[-44, 32], [36, 44], [66, 10], [-66, -4], [-20, -64], [42, -62], [-56, 54], [70, -40]];
/* hvilket område hvert dyr flytter til: bjørn, rev, kanin, ulv, hjort, gris, grevling, lama */
const DYR_OMRADE = ['bjorn', 'ulv', 'kanin', 'ulv', 'hest', 'kanin', 'bjorn', 'hest'];
const SKYGGE = 0x2b2140, SKYGGE2 = 0x1a1428;
const dyr = DYRTYPER.map((t, i) => {
  const g = lagDyr(Object.assign({}, t, {farge: SKYGGE, farge2: SKYGGE2, oye: 0xc77dff}));
  scene.add(g);
  const reddet = s.reddet.includes(i);
  const om = OMRADER.find(o => o.id === DYR_OMRADE[i]), nr = DYR_OMRADE.slice(0, i).filter(x => x === DYR_OMRADE[i]).length;
  const slot = {x: om.x + (nr ? 2.5 : -1), z: om.z + 2 + nr};
  const d = {i, type: t, g, hjem: {x: HJEM[i][0], z: HJEM[i][1]}, slot, x: reddet ? slot.x : HJEM[i][0], z: reddet ? slot.z : HJEM[i][1], rot: rnd() * 6, fart: 0,
    tilst: reddet ? 'landsby' : 'vandrer', liv: 3, maal: null, vent: rnd() * 3, slag: 0, skyv: {x: 0, z: 0}, glimt: 0};
  const bar = document.createElement('div'); bar.className = 'livbar'; bar.innerHTML = '<i></i>'; $('bobler').appendChild(bar); d.bar = bar;
  if (reddet) blirSnill(d, true);
  return d;
});
function blirSnill(d, stille) {
  const u = d.g.userData; u.m.color.setHex(d.type.farge); u.m2.color.setHex(d.type.farge2); u.oyeM.color.setHex(0x1a1a1a);
  d.tilst = stille ? 'landsby' : 'gaarHjem'; d.liv = 0; d.bar.style.display = 'none';
  if (!stille) { gnister(d.x, 1, d.z, 0xfff07a, 26); }
}

/* ---------- Partikler: flammer, gnister og eplekast ---------- */
const partikler = [];
const partGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
function gnister(x, y, z, farge, n, kraft) {
  const m = new THREE.MeshBasicMaterial({color: farge, transparent: true});
  for (let i = 0; i < n; i++) { const p = new THREE.Mesh(partGeo, m); p.position.set(x, y, z); scene.add(p); const k = kraft || 4;
    partikler.push({p, vx: (rnd() - 0.5) * k, vy: rnd() * k * 0.9 + 1, vz: (rnd() - 0.5) * k, t: 0.6 + rnd() * 0.4, m}); }
}
const kast = [];

/* ---------- Input ---------- */
const taster = {};
const stikk = {x: 0, z: 0, aktiv: false, id: null, sx: 0, sy: 0};
let startet = false, pauset = false;
addEventListener('keydown', e => {
  taster[e.code] = true;
  if (!startet || pauset || e.repeat) return;
  if (e.code === 'Digit1' || e.code === 'KeyQ') ildspark();
  if (e.code === 'Digit2' || e.code === 'KeyF') eplekast();
  if (e.code === 'KeyE' || e.code === 'Space') { e.preventDefault(); handling(); }
});
addEventListener('keyup', e => { taster[e.code] = false; });
addEventListener('blur', () => { for (const k in taster) taster[k] = false; });

const pinne = $('pinne'), knott = $('knott');
pinne.addEventListener('pointerdown', e => { stikk.aktiv = true; stikk.id = e.pointerId; const r = pinne.getBoundingClientRect(); stikk.sx = r.left + r.width / 2; stikk.sy = r.top + r.height / 2; pinne.setPointerCapture(e.pointerId); flyttStikk(e); });
pinne.addEventListener('pointermove', e => { if (stikk.aktiv && e.pointerId === stikk.id) flyttStikk(e); });
const slipp = e => { if (e.pointerId !== stikk.id) return; stikk.aktiv = false; stikk.x = stikk.z = 0; knott.style.transform = ''; };
pinne.addEventListener('pointerup', slipp); pinne.addEventListener('pointercancel', slipp);
function flyttStikk(e) { let dx = e.clientX - stikk.sx, dy = e.clientY - stikk.sy; const r = 48, l = Math.hypot(dx, dy); if (l > r) { dx *= r / l; dy *= r / l; } stikk.x = dx / r; stikk.z = dy / r; knott.style.transform = `translate(${dx}px,${dy}px)`; }
$('knappIld').addEventListener('click', () => ildspark());
$('knappEple').addEventListener('click', () => eplekast());
$('knappHandling').addEventListener('click', () => handling());

/* ---------- Meldinger og mål ---------- */
function melding(t, ms) { const m = $('melding'); m.textContent = t; m.classList.add('vis'); clearTimeout(melding.t); melding.t = setTimeout(() => m.classList.remove('vis'), ms || 2800); }
function maalTekst() {
  if (!s.tamet && s.epler === 0) return '🍎 Finn et epletre og plukk epler';
  if (!s.tamet) return '🐴 Finn den rare hesten i skogen og gi den et eple';
  if (s.reddet.length < dyr.length) return `🌑 Hjelp skyggedyrene! ${s.reddet.length} av ${dyr.length} er snille igjen`;
  return '🏡 Alle dyrene bor i landsbyen! Oppgradering kommer snart';
}
function malPunkt() {
  if (!s.tamet && s.epler === 0) { let b = null, bd = 1e9; EPLETRAER.forEach(e => { const a = Math.hypot(e.x - sp.x, e.z - sp.z); if (a < bd) { bd = a; b = e; } }); return b; }
  if (!s.tamet) return hs;
  return null;
}
function oppdaterPil() {
  const m = malPunkt(), p = $('pil');
  if (!m || Math.hypot(m.x - sp.x, m.z - sp.z) < 7) { p.hidden = true; return; }
  p.hidden = false; p.style.transform = `rotate(${Math.atan2(m.x - sp.x, -(m.z - sp.z))}rad)`;
}
function hud() {
  $('liv').textContent = '❤️'.repeat(sp.liv) + '🤍'.repeat(MAKS_LIV - sp.liv);
  $('epler').textContent = `🍎 ${s.epler}/${MAKS_EPLER}`;
  $('venner').textContent = `🐾 ${s.reddet.length}/${dyr.length}`;
  $('maal').textContent = maalTekst();
  $('knappIld').hidden = $('knappEple').hidden = !s.tamet;
  $('knappEple').querySelector('small').textContent = s.epler;
}

/* ---------- Handlinger ---------- */
const avst = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function nærHest() { return !s.tamet && avst(sp, hs) < 4; }
function handling() {
  if (!startet || pauset) return;
  if (nærHest()) {
    if (s.epler < 1) { melding('Hesten vil ha et eple 🍎 Finn et epletre!'); return; }
    s.epler--; s.tamet = true; lagre();
    gnister(hs.x, 2, hs.z, 0xff5c8a, 30); hestBoble.el.textContent = '❤️'; setTimeout(() => { hestBoble.vis = false; }, 1600);
    melding('🐴 Hesten elsker eplet! Den er vennen din nå og blir med deg!', 4200);
    setTimeout(() => { if (s.reddet.length < dyr.length) melding('🔥 Ildspark (1) for fiender nær hesten. 🍎 Eplekast (2) for fiender langt unna.', 6000); }, 4400);
    hud(); return;
  }
}
function nærmesteSkygge(maks) { let best = null, bd = maks; dyr.forEach(d => { if (d.liv <= 0 || d.tilst === 'landsby' || d.tilst === 'gaarHjem') return; const a = avst(d, hs); if (a < bd) { bd = a; best = d; } }); return best; }
function treff(d, skade, fra) {
  if (d.liv <= 0) return;
  d.liv -= skade; d.glimt = 0.25;
  const a = Math.atan2(d.x - fra.x, d.z - fra.z); d.skyv.x = Math.sin(a) * 9; d.skyv.z = Math.cos(a) * 9;
  if (d.liv <= 0) {
    blirSnill(d, false); s.reddet.push(d.i); lagre();
    melding(`✨ ${d.type.navn} er snill igjen! Den flytter til landsbyen din 🏡`, 3600);
    if (s.reddet.length === dyr.length) setTimeout(feiring, 1800);
  }
  hud();
}
function ildspark() {
  if (!startet || pauset || !s.tamet || hs.cdIld > 0) return;
  hs.cdIld = 1.0; hs.spark = 0.35;
  const mål = nærmesteSkygge(8); if (mål) hs.rot = Math.atan2(mål.x - hs.x, mål.z - hs.z) + Math.PI;   /* sparker bakover */
  const bx = hs.x - Math.sin(hs.rot) * 1.3, bz = hs.z - Math.cos(hs.rot) * 1.3;
  gnister(bx, 0.6, bz, 0xff7a1a, 22, 6); gnister(bx, 0.6, bz, 0xffd23f, 12, 5);
  dyr.forEach(d => { if (d.liv > 0 && d.tilst !== 'landsby' && Math.hypot(d.x - bx, d.z - bz) < 3.6) treff(d, 2, {x: bx, z: bz}); });
}
function eplekast() {
  if (!startet || pauset || !s.tamet || hs.cdEple > 0) return;
  if (s.epler < 1) { melding('Tomt for epler 🍎 Plukk flere fra et epletre!'); return; }
  const mål = nærmesteSkygge(16); if (!mål) { melding('Ingen skyggedyr i nærheten 🌲'); return; }
  s.epler--; lagre(); hs.cdEple = 0.5; hud();
  const a = new THREE.Mesh(eplGeo, eplMat); a.castShadow = true; a.position.set(hs.x, 2, hs.z); scene.add(a);
  kast.push({a, fra: {x: hs.x, z: hs.z}, mål, t: 0, varighet: Math.max(0.35, avst(hs, mål) / 18)});
  hs.rot = Math.atan2(mål.x - hs.x, mål.z - hs.z);
}
function feiring() {
  $('feiring').classList.add('vis'); if (window.EVNPauseInert) EVNPauseInert($('feiring')); $('feiringOk').focus();
}
$('feiringOk').addEventListener('click', () => { $('feiring').classList.remove('vis'); if (window.EVNPauseInert) EVNPauseInert(null); });

/* ---------- Bevegelse og kollisjon ---------- */
function skyvUt(o, r) {
  for (const h of hindre) { const dx = o.x - h.x, dz = o.z - h.z, d = Math.hypot(dx, dz), min = h.r + r; if (d < min && d > 0.001) { o.x = h.x + dx / d * min; o.z = h.z + dz / d * min; } }
  { const nx = (o.x - INNSJO.x) / INNSJO.rx, nz = (o.z - INNSJO.z) / INNSJO.rz, e = Math.hypot(nx, nz); if (e < 1 && Math.abs(o.z - INNSJO.z) > 0.9) { o.x = INNSJO.x + nx / e * INNSJO.rx; o.z = INNSJO.z + nz / e * INNSJO.rz; } }
  const d = Math.hypot(o.x, o.z); if (d > VERDEN) { o.x *= VERDEN / d; o.z *= VERDEN / d; }
}
function snu(a, mål, k) { let d = mål - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * Math.min(1, k); }
function sliten() {
  melding('😴 Uff, du ble sliten! Du hviler deg i landsbyen.', 3600);
  sp.x = 0; sp.z = 8; sp.liv = MAKS_LIV; if (s.tamet) { hs.x = 2; hs.z = 9; }
  dyr.forEach(d => { if (d.liv > 0 && d.tilst === 'jakter') { d.tilst = 'vandrer'; d.liv = 3; } });
  hud();
}

function oppdater(dt) {
  /* spilleren */
  let mx = 0, mz = 0;
  if (taster.KeyW || taster.ArrowUp) mz -= 1; if (taster.KeyS || taster.ArrowDown) mz += 1;
  if (taster.KeyA || taster.ArrowLeft) mx -= 1; if (taster.KeyD || taster.ArrowRight) mx += 1;
  if (stikk.aktiv) { mx = stikk.x; mz = stikk.z; }
  const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
  const fart = 6.5 * Math.min(1, l);
  sp.x += mx * fart * dt; sp.z += mz * fart * dt; skyvUt(sp, 0.45);
  if (l > 0.1) sp.rot = snu(sp.rot, Math.atan2(mx, mz), dt * 12);
  robotAnim(l > 0.1 ? 'Running' : 'Idle');
  if (sp.mixer) sp.mixer.update(dt);
  spiller.position.set(sp.x, 0, sp.z); spiller.rotation.y = sp.rot;
  if (sp.skadeT > 0) { sp.skadeT -= dt; spiller.visible = Math.floor(sp.skadeT * 12) % 2 === 0; } else spiller.visible = true;
  sp.rolig += dt; if (sp.rolig > 5 && sp.liv < MAKS_LIV) { sp.liv++; sp.rolig = 2; hud(); }

  /* epler plukkes når du står ved treet */
  EPLETRAER.forEach(e => {
    const henger = e.epler.filter(a => a.visible);
    if (henger.length < e.epler.length) { e.vokse += dt; if (e.vokse > 8) { e.vokse = 0; e.epler.find(a => !a.visible).visible = true; } }
    if (Math.hypot(sp.x - e.x, sp.z - e.z) < 3.2 && henger.length) {
      e.plukk = (e.plukk || 0) - dt;
      if (e.plukk <= 0 && s.epler < MAKS_EPLER) { e.plukk = 0.3; henger[0].visible = false; s.epler++; lagre(); hud(); if (s.epler === 1 && !s.tamet) melding('🍎 Du plukket et eple! Nå kan du finne hesten.'); }
      else if (s.epler >= MAKS_EPLER && !e.fullMeldt) { e.fullMeldt = true; melding('Kurven er full! 🧺'); }
    } else e.fullMeldt = false;
  });

  /* hesten */
  man.forEach((f, i) => { f.scale.y = 0.8 + Math.sin(performance.now() / 90 + i) * 0.25; });
  hs.cdIld = Math.max(0, hs.cdIld - dt); hs.cdEple = Math.max(0, hs.cdEple - dt);
  if (s.tamet) {
    const bakX = sp.x - Math.sin(sp.rot) * 2.6 + Math.cos(sp.rot) * 1.2, bakZ = sp.z - Math.cos(sp.rot) * 2.6 - Math.sin(sp.rot) * 1.2;
    const dx = bakX - hs.x, dz = bakZ - hs.z, d = Math.hypot(dx, dz);
    if (d > 30) { hs.x = bakX; hs.z = bakZ; }
    const v = d > 0.6 ? Math.min(8, d * 2.2) : 0;
    if (v > 0) { hs.x += dx / d * v * dt; hs.z += dz / d * v * dt; if (hs.spark <= 0) hs.rot = snu(hs.rot, Math.atan2(dx, dz), dt * 8); }
    hs.fart = v;
  } else { hs.fart = 0; hs.rot += dt * 0.15; }
  skyvUt(hs, 0.7);
  if (hs.spark > 0) { hs.spark -= dt; hest.userData.kropp.rotation.x = Math.sin(hs.spark / 0.35 * Math.PI) * 0.35; } else hest.userData.kropp.rotation.x = 0;
  hest.position.set(hs.x, 0, hs.z); hest.rotation.y = hs.rot; animerDyr(hest, hs.fart, dt);
  hestBoble.el.textContent = !s.tamet ? (nærHest() ? (s.epler ? '🍎?' : '❓') : '❓') : hestBoble.el.textContent;
  const kanGi = nærHest();
  $('knappHandling').hidden = !kanGi;
  $('hint').textContent = kanGi ? (TOUCH ? 'Trykk ✋ for å gi hesten et eple' : 'Trykk E for å gi hesten et eple') : '';

  /* skyggedyrene */
  dyr.forEach(d => {
    let mål = null, v = 0;
    const ds = avst(d, sp);
    if (d.tilst === 'vandrer') {
      if (s.tamet && ds < 10) { d.tilst = 'jakter'; }
      d.vent -= dt; if (!d.maal || d.vent <= 0) { d.maal = {x: d.hjem.x + (rnd() - 0.5) * 10, z: d.hjem.z + (rnd() - 0.5) * 10}; d.vent = 3 + rnd() * 3; }
      mål = d.maal; v = 1.4;
      if (!s.tamet && ds < 6 && !d.meldt) { d.meldt = true; melding('🌑 Et skyggedyr! Du trenger en dyrevenn for å hjelpe det.', 3400); }
    } else if (d.tilst === 'jakter') {
      if (ds > 18) d.tilst = 'vandrer'; mål = sp; v = 3.3;
      if (ds < 1.3 && sp.skadeT <= 0) { sp.liv--; sp.skadeT = 1.4; sp.rolig = 0; hud(); if (sp.liv <= 0) sliten(); }
    } else if (d.tilst === 'gaarHjem') { mål = d.slot; v = 5; if (avst(d, d.slot) < 0.5) { d.tilst = 'landsby'; } }
    else if (d.tilst === 'landsby') {
      d.vent -= dt; if (!d.maal || d.vent <= 0) { d.maal = {x: d.slot.x + (rnd() - 0.5) * 3, z: d.slot.z + (rnd() - 0.5) * 3}; d.vent = 3 + rnd() * 4; }
      mål = d.maal; v = 1;
    }
    if (mål) { const dx = mål.x - d.x, dz = mål.z - d.z, a = Math.hypot(dx, dz); if (a > 0.3) { d.x += dx / a * v * dt; d.z += dz / a * v * dt; d.rot = snu(d.rot, Math.atan2(dx, dz), dt * 6); d.fart = v; } else d.fart = 0; }
    d.x += d.skyv.x * dt; d.z += d.skyv.z * dt; d.skyv.x *= Math.pow(0.02, dt); d.skyv.z *= Math.pow(0.02, dt);
    if (d.tilst !== 'gaarHjem') skyvUt(d, 0.5);
    d.g.position.set(d.x, 0, d.z); d.g.rotation.y = d.rot; animerDyr(d.g, d.fart, dt);
    if (d.glimt > 0) { d.glimt -= dt; d.g.userData.m.emissive && d.g.userData.m.emissive.setHex(d.glimt > 0 ? 0x803060 : 0); }
  });

  /* eplekast i bue */
  for (let i = kast.length - 1; i >= 0; i--) {
    const k = kast[i]; k.t += dt; const f = Math.min(1, k.t / k.varighet);
    k.a.position.set(k.fra.x + (k.mål.x - k.fra.x) * f, 2 + Math.sin(f * Math.PI) * 3 - f * 1.4, k.fra.z + (k.mål.z - k.fra.z) * f);
    if (f >= 1) { scene.remove(k.a); kast.splice(i, 1); gnister(k.mål.x, 0.8, k.mål.z, 0xe8302a, 10); treff(k.mål, 1, k.fra); }
  }
  for (let i = partikler.length - 1; i >= 0; i--) { const p = partikler[i]; p.t -= dt; p.vy -= 9 * dt; p.p.position.x += p.vx * dt; p.p.position.y = Math.max(0.05, p.p.position.y + p.vy * dt); p.p.position.z += p.vz * dt; p.m.opacity = Math.min(1, p.t * 2); if (p.t <= 0) { scene.remove(p.p); partikler.splice(i, 1); } }

  synkTrær(); oppdaterPil();
  /* kamera og sol følger spilleren */
  const kd = innerWidth < innerHeight ? 15 : 12;
  kamera.position.lerp(new THREE.Vector3(sp.x, kd * 1.25, sp.z + kd * 0.8), 1 - Math.pow(0.001, dt));
  kamera.lookAt(sp.x, 1, sp.z);
  sol.position.set(sp.x + 15, 30, sp.z + 10); sol.target.position.set(sp.x, 0, sp.z);
}

/* Bobler og livbarer følger 3D-figurene på skjermen */
const v3 = new THREE.Vector3();
function tilSkjerm(x, y, z, el) { v3.set(x, y, z).project(kamera); if (v3.z > 1 || Math.abs(v3.x) > 1.2 || Math.abs(v3.y) > 1.2) { el.style.display = 'none'; return; } el.style.display = ''; el.style.transform = `translate(${(v3.x + 1) / 2 * innerWidth}px,${(1 - v3.y) / 2 * innerHeight}px) translate(-50%,-100%)`; }
function oppdaterBobler() {
  bobler.forEach(b => { if (!b.vis) { b.el.style.display = 'none'; return; } tilSkjerm(b.obj.position.x, b.hoyde, b.obj.position.z, b.el); });
  dyr.forEach(d => { if (d.liv <= 0 || d.tilst === 'landsby' || avst(d, sp) > 20) { d.bar.style.display = 'none'; return; } tilSkjerm(d.x, d.g.userData.hoyde + 0.5, d.z, d.bar); d.bar.firstChild.style.width = (d.liv / 3 * 100) + '%'; });
}

/* ---------- Løkke ---------- */
let sist = performance.now();
function løkke(t) {
  requestAnimationFrame(løkke);
  const dt = Math.min(0.05, (t - sist) / 1000); sist = t;
  if (startet && !pauset) oppdater(dt);
  else if (!startet) { kamera.position.set(Math.sin(t / 7000) * 30, 22, Math.cos(t / 7000) * 30); kamera.lookAt(0, 1, 0); sol.position.set(15, 30, 10); }
  renderer.render(scene, kamera); if (startet) oppdaterBobler();
}
requestAnimationFrame(løkke);
spiller.position.set(sp.x, 0, sp.z); hest.position.set(hs.x, 0, hs.z);
dyr.forEach(d => d.g.position.set(d.x, 0, d.z));

/* ---------- Start, pause og kart ---------- */
document.body.classList.toggle('touch', TOUCH);
$('startBtn').addEventListener('click', () => {
  if (startet) return;
  startet = true; $('start').classList.remove('vis'); $('hud').hidden = false; $('kontroller').hidden = false;
  hud(); try { document.dispatchEvent(new Event('evn-start')); } catch (e) {}
  melding(s.tamet ? 'Velkommen tilbake! Hesten venter på deg 🐴' : 'Velkommen til skogen! Finn et epletre 🍎', 3600);
  if (TESTMODUS) melding('🧪 Testmodus: egen lagring', 2000);
});
window.__evnP = EVNPause({
  mappe: TESTMODUS ? 'pets-landsby-test' : 'pets-landsby', avsluttId: 'evnAvslutt',
  tema: {panel: 'rgba(31,58,40,.97)', ink: '#fff', hi: '#ffd23f', btn: '#ffd23f', btnInk: '#3b2a00', font: "'Nunito', system-ui, sans-serif", head: "'Lilita One', sans-serif", headW: 400},
  knapp: (b, k) => { $('hoyre').insertBefore(b, $('evnAvslutt')); if (k) $('hoyre').insertBefore(k, b); },
  kanPause: () => startet && !$('feil').classList.contains('vis'),
  aktiv: () => startet && !pauset,
  pause: () => { pauset = true; for (const k in taster) taster[k] = false; stikk.aktiv = false; stikk.x = stikk.z = 0; knott.style.transform = ''; lagre(); },
  fortsett: () => { pauset = false; sist = performance.now(); },
  lagre: lagre,
  styring: () => TOUCH
    ? '🕹️ Dra i spaken nede til venstre for å gå<br>🍎 Gå inntil et epletre for å plukke<br>✋ Gi hesten et eple når du står ved den<br>🔥 Ildspark · 🍎 Eplekast'
    : '⬆️⬇️⬅️➡️ eller WASD: gå<br>🍎 Gå inntil et epletre for å plukke<br>E: gi hesten et eple<br>1: 🔥 Ildspark · 2: 🍎 Eplekast<br>M: kart · P eller Esc: pause',
  kart: {
    forhold: 1,
    info: () => `🐾 ${s.reddet.length} av ${dyr.length} reddet`,
    tegn: (c, b, h) => {
      const sk = b / ((VERDEN + 6) * 2), px = x => b / 2 + x * sk, pz = z => h / 2 + z * sk;
      c.fillStyle = '#5f9e3a'; c.beginPath(); c.arc(b / 2, h / 2, VERDEN * sk, 0, 7); c.fill();
      c.fillStyle = '#2f6b34'; trær.forEach(t => { c.fillRect(px(t.x) - 1.5, pz(t.z) - 1.5, 3, 3); });
      c.fillStyle = '#8cc152'; c.beginPath(); c.arc(px(0), pz(0), LANDSBY * sk, 0, 7); c.fill();
      c.fillStyle = '#5aaee0'; c.beginPath(); c.ellipse(px(INNSJO.x), pz(INNSJO.z), INNSJO.rx * sk, INNSJO.rz * sk, 0, 0, 7); c.fill();
      const ikon = (t, x, z, st) => { c.font = `${(st || 24) * Math.min(2, Math.max(1, b / 600))}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, px(x), pz(z)); };
      ikon('🏡', 0, -5); ikon('🐴', OMRADER[0].x, OMRADER[0].z, 18); ikon('🐻', OMRADER[1].x, OMRADER[1].z, 18); ikon('🐰', OMRADER[2].x, OMRADER[2].z, 18); ikon('🐺', OMRADER[3].x, OMRADER[3].z, 18); EPLETRAER.forEach(e => ikon('🍎', e.x, e.z));
      if (!s.tamet) ikon('❓', hs.x, hs.z);
      dyr.forEach(d => { if (d.liv > 0 && d.tilst !== 'landsby') { c.fillStyle = '#2b2140'; c.beginPath(); c.arc(px(d.x), pz(d.z), 6 * Math.min(2, Math.max(1, b / 600)), 0, 7); c.fill(); } });
      c.fillStyle = '#ffd23f'; c.strokeStyle = '#000'; c.lineWidth = 2; c.beginPath(); c.arc(px(sp.x), pz(sp.z), 8 * Math.min(2, Math.max(1, b / 600)), 0, 7); c.fill(); c.stroke();
    }
  }
});
EVNNullstill({
  nokler: [NOKKEL], tekst: 'Hesten, eplene og alle dyrene i landsbyen blir borte.',
  tema: {panel: 'rgba(31,58,40,.97)', ink: '#fff', hi: '#ffd23f', btn: '#ffd23f', btnInk: '#3b2a00', font: "'Nunito', system-ui, sans-serif", head: "'Lilita One', sans-serif", headW: 400},
  plasser: el => { $('startBtn').after(el); }, vis: () => !startet
});
/* Testkrok for automatiske tester (bare med ?test) */
if (TESTMODUS) window.__pl = {s, sp, hs, dyr, EPLETRAER, ildspark, eplekast, handling, treff};
})();
