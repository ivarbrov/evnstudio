/* Snik og Stjel 0.2.0 – Evens spill (12.12.2026). Robot stjeler egg fra mamma-dyr, løper hjem til basen, eggene klekkes og dyrene gir mynter.
   Verden: basen ved z=0, biomene ligger etter hverandre mot nord (minus z). Bare biom 1 og 2 er spillbare i denne versjonen. */
'use strict';
const D = window.SS_D, L = window.SS_L, $ = id => document.getElementById(id);
const PARAM = new URLSearchParams(location.search), TESTMODUS = PARAM.has('test');
const LAGRING = TESTMODUS ? 'evn-snik-og-stjel-test' : D.lagring;
const ROBOT_URL = '../../ecoins/helt-robot-v2.glb';
const REDUSERT = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (matchMedia('(pointer:coarse)').matches) document.documentElement.classList.add('touch');
addEventListener('pointerdown', e => document.documentElement.classList.toggle('touch', e.pointerType === 'touch'), { passive: true, capture: true });

/* ======================= Lagring ======================= */
let forste;
try { forste = L.les(localStorage.getItem(LAGRING), Date.now()); } catch (e) { forste = { s: L.ny(), ok: true, ny: true }; }
if (!forste.ok) try { localStorage.setItem(LAGRING + '-kopi', localStorage.getItem(LAGRING)); } catch (e) {}
const s = forste.s;
function lagre() { try { s.seq++; localStorage.setItem(LAGRING, JSON.stringify(s)); } catch (e) {} }

/* ======================= Verden ======================= */
const BASE_GRENSE = -13;              // nord for denne linja er du utenfor basen
const BIOM_START = -17, BIOM_L = 34;
const biomStart = i => BIOM_START - i * BIOM_L;            // sørkant av biom i
const portZ = i => biomStart(i);                           // porten inn til biom i (i ≥ 1)
const BREDDE = 16;
const HAGE_Z = -1, HAGE_R = 15;   // Even 12.12: større hage
const MOLLE = { x: 6, z: 4.5 };   // tredemølla
const REIR_POS = [[-8, -7], [7, -10], [-3.5, -15.5], [9, -19.5], [-8.5, -24], [3.5, -27.5]];
const PLASS_POS = []; for (let r = 0; r < 3; r++) for (let k = 0; k < 8; k++) PLASS_POS.push([-10.5 + k * 3, -2.5 - r * 3.3]);   // tre rader à 8 foran roboten

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true });
  if (!renderer.getContext()) throw new Error('webgl');
} catch (e) {
  renderer = null;
  const b = $('startBtn'), p = document.createElement('p');
  b.hidden = true; p.style.cssText = 'font-size:18px;font-weight:800;color:#b23a1f;margin:8px 0';
  p.textContent = 'Denne nettleseren kan ikke vise 3D-grafikk. Prøv en annen nettleser eller enhet.'; b.after(p);
}
const C = hex => new THREE.Color(hex).convertSRGBToLinear();
const scene = new THREE.Scene();
scene.background = C('#a9dcf5'); scene.fog = new THREE.Fog(C('#a9dcf5'), 45, 90);
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 200);
if (renderer) {
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.setSize(innerWidth, innerHeight);
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.tabIndex = 0; renderer.domElement.setAttribute('aria-label', 'Spillverdenen');
  document.body.prepend(renderer.domElement);
}
scene.add(new THREE.HemisphereLight(C('#ffffff'), C('#6f9c4e'), 0.75));
const sol = new THREE.DirectionalLight(C('#fff4dc'), 0.95);
sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024);
Object.assign(sol.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 60 });
scene.add(sol, sol.target);

const matCache = {};
const mat = (hex, o) => { const k = hex + JSON.stringify(o || {}); return matCache[k] || (matCache[k] = new THREE.MeshStandardMaterial(Object.assign({ color: C(hex), roughness: 0.85, flatShading: true }, o || {}))); };
function mesh(geo, m, x, y, z, skygge) { const o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); if (skygge) o.castShadow = true; o.receiveShadow = true; return o; }
function tekstSprite(tekst, farge, bakgrunn) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
  const c = cv.getContext('2d');
  c.fillStyle = bakgrunn || '#fffaf0'; c.strokeStyle = '#4b2e83'; c.lineWidth = 8;
  c.beginPath(); if (c.roundRect) c.roundRect(6, 6, 500, 116, 28); else c.rect(6, 6, 500, 116); c.fill(); c.stroke();
  c.fillStyle = farge || '#4b2e83'; c.font = '700 54px Nunito, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(tekst, 256, 68, 470);
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false })); sp.scale.set(6, 1.5, 1); return sp;
}

// Bakke og sti
const bakke = mesh(new THREE.PlaneGeometry(80, 260), mat('#7cc25a'), 0, 0, -90); bakke.rotation.x = -Math.PI / 2; scene.add(bakke);
for (let i = 0; i < 2; i++) { const b = D.biomer[i], f = mesh(new THREE.PlaneGeometry(BREDDE * 2, BIOM_L), mat(b.bakke), 0, 0.01, biomStart(i) - BIOM_L / 2); f.rotation.x = -Math.PI / 2; scene.add(f); }
{ const sti = mesh(new THREE.PlaneGeometry(3.2, 3 * BIOM_L + 14), mat('#c9a46a'), 0, 0.02, BIOM_START - 1.5 * BIOM_L + 6); sti.rotation.x = -Math.PI / 2; scene.add(sti); }
// Basen
{
  // Even 12.12: basen er en hage. Gress, hekk og et lite stakittgjerde rundt
  const plattform = mesh(new THREE.CylinderGeometry(HAGE_R, HAGE_R + 0.5, 0.3, 56), mat('#a8e07c'), 0, 0.15, HAGE_Z); scene.add(plattform);
  const kant = mesh(new THREE.TorusGeometry(HAGE_R + 0.1, 0.22, 6, 64), mat('#b07a43'), 0, 0.3, HAGE_Z); kant.rotation.x = Math.PI / 2; scene.add(kant);
  const stolpe = new THREE.BoxGeometry(0.22, 0.9, 0.12), busk = new THREE.SphereGeometry(0.7, 10, 7), blomst = new THREE.SphereGeometry(0.16, 8, 6);
  for (let a = 0; a < 84; a++) { const v = a / 84 * Math.PI * 2, x = Math.sin(v) * (HAGE_R + 0.25), z = HAGE_Z + Math.cos(v) * (HAGE_R + 0.25); if (z < HAGE_Z - 10 && Math.abs(x) < 2.6) continue;   // åpning mot stien
    const o = mesh(stolpe, mat('#fff6e6'), x, 0.6, z); o.rotation.y = v; scene.add(o); }
  for (const [x, z] of [[-6, 11], [6, 11], [-13, 1.5], [13.2, 0.5], [-5, 8.5], [4.5, 9.5]]) { const b = mesh(busk, mat('#4f9e3f'), x, 0.65, z, true); b.scale.set(1.2, 0.9, 1.2); scene.add(b);
    for (let k = 0; k < 3; k++) scene.add(mesh(blomst, mat(['#ff7eb6', '#ffd23f', '#ffffff'][k]), x + Math.cos(k * 2.1) * 0.75, 1.05, z + Math.sin(k * 2.1) * 0.75)); }
  const skilt = tekstSprite('🌷 Hagen din', '#4b2e83'); skilt.scale.set(4.4, 1.1, 1); skilt.position.set(11.5, 2.2, -13.5); scene.add(skilt);
  // Butikkbod
  const bod = new THREE.Group(); bod.position.set(-6.5, 0, 4.5);
  bod.add(mesh(new THREE.BoxGeometry(3, 1.1, 1.4), mat('#b8743a'), 0, 0.85, 0, true));
  [-1.3, 1.3].forEach(x => bod.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6), mat('#7a4a22'), x, 1.3, 0)));
  const tak = mesh(new THREE.BoxGeometry(3.4, 0.2, 1.9), mat('#e85d75'), 0, 2.6, 0, true); tak.rotation.x = -0.15; bod.add(tak);
  const bs = tekstSprite('🛒 Butikk'); bs.scale.set(3.2, 0.8, 1); bs.position.set(0, 3.3, 0); bod.add(bs);
  scene.add(bod);
}
// Tredemølla (Even 12.12): løp oppover på den for å få fart ⚡
const molle = { g: new THREE.Group(), striper: [], skilt: null, niva: 0 };
{
  const g = molle.g; g.position.set(MOLLE.x, 0.3, MOLLE.z);
  g.add(mesh(new THREE.BoxGeometry(2.1, 0.35, 3.8), mat('#5b6270'), 0, 0.17, 0, true));
  g.add(mesh(new THREE.BoxGeometry(1.6, 0.06, 3.4), mat('#25252d'), 0, 0.37, 0));
  const stripe = new THREE.BoxGeometry(1.5, 0.02, 0.12);
  for (let i = 0; i < 8; i++) { const st = mesh(stripe, mat('#6c6c78'), 0, 0.41, -1.6 + i * 0.43); g.add(st); molle.striper.push(st); }
  for (const x of [-0.9, 0.9]) g.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.5, 8), mat('#9aa3b5'), x, 1.1, -1.8, true));
  g.add(mesh(new THREE.BoxGeometry(1.9, 0.1, 0.12), mat('#9aa3b5'), 0, 1.8, -1.8));
  g.add(mesh(new THREE.BoxGeometry(0.9, 0.45, 0.1), mat('#1d3b5c', { emissive: C('#3ad4ff'), emissiveIntensity: 0.5 }), 0, 2.05, -1.85));
  scene.add(g);
}
function oppdaterMolle() {
  if (molle.niva === s.molle) return; molle.niva = s.molle;
  if (molle.skilt) molle.g.remove(molle.skilt);
  molle.skilt = tekstSprite(`🏃 Tredemølle nivå ${s.molle}`); molle.skilt.scale.set(4.6, 1.15, 1); molle.skilt.position.set(0, 3.2, -1.8); molle.g.add(molle.skilt);
}
const paMolle = () => Math.abs(robotPos.x - MOLLE.x) < 1.1 && Math.abs(robotPos.z - MOLLE.z) < 1.9;
let molleT = 0;
function trenPaMolle(dt, v) {
  robotPos.x += (MOLLE.x - robotPos.x) * Math.min(1, dt * 10);
  retning = snuMot(retning, Math.PI, dt * 12); spill('Running');
  molleT += dt;
  if (!REDUSERT) molle.striper.forEach(st => { st.position.z += dt * 4; if (st.position.z > 1.7) st.position.z -= 3.44; });
  const for0 = L.fartPoeng(s), nye = L.tren(s, dt);
  if (nye > 0) {
    flyt('+' + nye + ' ⚡', new THREE.Vector3(robotPos.x, 2.6, robotPos.z)); oppdaterHud();
    const apnet = D.biomer.findIndex((B, i) => i > 0 && B.spillbar && for0 < B.krevFart && L.fartPoeng(s) >= B.krevFart);
    if (apnet > 0) { oppdaterPorter(); lagre(); melding(`🎉 Du har ⚡ ${D.biomer[apnet].krevFart} fart! ${D.biomer[apnet].navn} er åpen! ${D.biomer[apnet].emoji}`, 4000); }
  }
}

// Pynt: trær langs kanten, sopp og steiner i biomene
const pseudo = (() => { let x = 7; return () => (x = (x * 16807) % 2147483647) / 2147483647; })();
{
  const stamme = new THREE.CylinderGeometry(0.25, 0.35, 1.6, 6), krone = new THREE.ConeGeometry(1.6, 3.4, 7);
  for (let z = 18; z > biomStart(2) - 10; z -= 4.5) for (const side of [-1, 1]) {
    const x = side * (BREDDE + 2 + pseudo() * 5), t = new THREE.Group(); t.position.set(x, 0, z + pseudo() * 2);
    t.add(mesh(stamme, mat('#7a4f2a'), 0, 0.8, 0, true)); t.add(mesh(krone, mat(pseudo() < 0.5 ? '#3f8f3a' : '#4fa645'), 0, 3, 0, true));
    const sk = 0.8 + pseudo() * 0.6; t.scale.setScalar(sk); scene.add(t);
  }
  const fot = new THREE.CylinderGeometry(0.15, 0.2, 0.5, 6), hatt = new THREE.SphereGeometry(0.45, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  for (let n = 0; n < 26; n++) {
    const g = new THREE.Group(); g.position.set((pseudo() - 0.5) * BREDDE * 2, 0, biomStart(0) - 2 - pseudo() * (BIOM_L - 4));
    if (Math.abs(g.position.x) < 2) continue;
    g.add(mesh(fot, mat('#f3ead8'), 0, 0.25, 0)); g.add(mesh(hatt, mat(pseudo() < 0.5 ? '#e0453a' : '#f0a43a'), 0, 0.48, 0, true));
    g.scale.setScalar(0.7 + pseudo() * 0.8); scene.add(g);
  }
  const stein = new THREE.DodecahedronGeometry(0.6, 0);
  for (let n = 0; n < 22; n++) {
    const x = (pseudo() - 0.5) * BREDDE * 2; if (Math.abs(x) < 2) continue;
    const o = mesh(stein, mat('#a29a8c'), x, 0.2, biomStart(1) - 2 - pseudo() * (BIOM_L - 4), true);
    o.scale.set(0.8 + pseudo(), 0.5 + pseudo() * 0.5, 0.8 + pseudo()); o.rotation.y = pseudo() * 6; scene.add(o);
  }
  // Dam i skilpaddebiomen
  const dam = mesh(new THREE.CircleGeometry(3.2, 28), mat('#5bb4e0', { roughness: 0.3 }), -10.5, 0.03, biomStart(1) - 13); dam.rotation.x = -Math.PI / 2; scene.add(dam);
}

/* ---------- Modeller ---------- */
const GEO = {
  egg: new THREE.SphereGeometry(0.42, 14, 10),
  kule: new THREE.SphereGeometry(0.5, 14, 10),
  stilk: new THREE.CylinderGeometry(0.05, 0.06, 0.5, 6),
  oye: new THREE.SphereGeometry(0.11, 8, 6),
  pupill: new THREE.SphereGeometry(0.055, 6, 5),
  ring: new THREE.TorusGeometry(0.33, 0.07, 6, 16),
  kuppel: new THREE.SphereGeometry(0.8, 16, 9, 0, Math.PI * 2, 0, Math.PI / 2),
  bein: new THREE.CylinderGeometry(0.13, 0.15, 0.4, 6),
  blomst: new THREE.SphereGeometry(0.13, 8, 6)
};
function lagEgg(type) {
  const E = D.egg[type], m = mesh(GEO.egg, mat(E.farge, type === 'vanlig' ? {} : { emissive: C(E.farge), emissiveIntensity: type === 'legendarisk' ? 0.55 : 0.25 }), 0, 0, 0, true);
  m.scale.set(1, 1.3, 1); return m;
}
function lagOyne(g, y, z, avstand, skala) {
  for (const s of [-1, 1]) {
    const st = mesh(GEO.stilk, mat('#b6dd86'), s * avstand, y, z); st.rotation.z = -s * 0.25; st.scale.setScalar(skala); g.add(st);
    const o = mesh(GEO.oye, mat('#ffffff'), s * (avstand + 0.06 * skala), y + 0.27 * skala, z); o.scale.setScalar(skala); g.add(o);
    const p = mesh(GEO.pupill, mat('#1b1b1b'), s * (avstand + 0.06 * skala), y + 0.27 * skala, z + 0.09 * skala); p.scale.setScalar(skala); g.add(p);
  }
}
function lagSnegle(skallFarge) {
  const g = new THREE.Group();
  const kropp = mesh(GEO.kule, mat('#b6dd86'), 0, 0.22, 0.1, true); kropp.scale.set(0.75, 0.45, 1.9); g.add(kropp);
  const hode = mesh(GEO.kule, mat('#b6dd86'), 0, 0.45, 0.75, true); hode.scale.set(0.6, 0.6, 0.6); g.add(hode);
  lagOyne(g, 0.78, 0.82, 0.14, 1);
  const skall = mesh(GEO.kule, mat(skallFarge), 0, 0.85, -0.25, true); skall.scale.set(0.75, 1.25, 1.25); g.add(skall);
  for (const side of [-1, 1]) for (const r of [1, 0.55]) { const sp = mesh(GEO.ring, mat('#5a3b1c'), side * 0.385, 0.85, -0.25); sp.rotation.y = Math.PI / 2; sp.scale.set(r * 1.6, r * 1.6, 0.6); g.add(sp); }   // spiral på begge sider av skallet
  g.userData.skall = skall;
  return g;
}
function lagSkilpadde(skallFarge) {
  const g = new THREE.Group();
  const skall = mesh(GEO.kuppel, mat(skallFarge), 0, 0.3, 0, true); skall.scale.set(1, 0.85, 1.2); g.add(skall);
  const kant = mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.12, 18), mat('#e8d9a6'), 0, 0.3, 0); kant.scale.set(1, 1, 1.2); g.add(kant);
  for (const [x, z] of [[0, 0.1], [-0.4, -0.3], [0.4, -0.3], [-0.38, 0.45], [0.38, 0.45]]) { const f = mesh(GEO.kule, mat('#4d7a34'), x, 0.68 - Math.abs(x) * 0.25, z * 1.1); f.scale.set(0.38, 0.08, 0.38); g.add(f); }
  const hode = mesh(GEO.kule, mat('#9fcf6e'), 0, 0.45, 1.15, true); hode.scale.set(0.55, 0.5, 0.65); g.add(hode);
  for (const s of [-1, 1]) { g.add(mesh(GEO.oye, mat('#ffffff'), s * 0.15, 0.58, 1.33)); g.add(mesh(GEO.pupill, mat('#1b1b1b'), s * 0.15, 0.59, 1.42)); }
  for (const [x, z] of [[-0.55, 0.6], [0.55, 0.6], [-0.55, -0.6], [0.55, -0.6]]) g.add(mesh(GEO.bein, mat('#9fcf6e'), x, 0.2, z, true));
  g.userData.skall = skall;
  return g;
}
const lagDyr = (biom, skallFarge) => biom === 1 ? lagSkilpadde(skallFarge) : lagSnegle(skallFarge);

/* ---------- Reir og voktere ---------- */
const reirListe = [];
for (let b = 0; b < 2; b++) REIR_POS.forEach(([x, dz], n) => {
  const z = biomStart(b) + dz, g = new THREE.Group(); g.position.set(x, 0, z);
  const kvist = mesh(new THREE.TorusGeometry(0.75, 0.22, 6, 14), mat('#8a5a2b'), 0, 0.2, 0, true); kvist.rotation.x = Math.PI / 2; g.add(kvist);
  g.add(mesh(new THREE.CylinderGeometry(0.7, 0.6, 0.12, 14), mat('#6b4422'), 0, 0.08, 0));
  scene.add(g);
  const vokter = lagDyr(b, b === 1 ? '#3f8f3a' : '#c98a4b'); vokter.scale.setScalar(b === 1 ? 1.5 : 1.7);
  vokter.position.set(x + (x > 0 ? -1.8 : 1.8), 0, z + 0.6); scene.add(vokter);
  const sint = tekstSprite('❗ Sint!', '#d01f1f'); sint.visible = false; sint.scale.set(2.8, 0.7, 1); scene.add(sint);
  reirListe.push({ biom: b, nr: n, pos: g.position, gruppe: g, egg: null, eggMesh: null, tid: 0.5 + n * 0.3,
    vokter: { g: vokter, hjem: vokter.position.clone(), modus: 'hjemme', maal: vokter.position.clone(), vent: 0, sint } });
});
function settEgg(r, type) {
  if (r.eggMesh) { r.gruppe.remove(r.eggMesh); r.eggMesh = null; }
  r.egg = type;
  if (type) { r.eggMesh = lagEgg(type); r.eggMesh.position.y = 0.55; r.gruppe.add(r.eggMesh); }
}

/* ---------- Porter ---------- */
const porter = [];
for (let i = 1; i <= 2; i++) {
  const z = portZ(i), g = new THREE.Group(); g.position.set(0, 0, z);
  for (const x of [-BREDDE, BREDDE]) g.add(mesh(new THREE.BoxGeometry(0.8, 4, 0.8), mat('#8d7bb8'), x, 2, 0, true));
  const vegg = mesh(new THREE.BoxGeometry(BREDDE * 2, 3.2, 0.3), new THREE.MeshStandardMaterial({ color: C('#a77bff'), transparent: true, opacity: 0.35, emissive: C('#6b3fd0'), emissiveIntensity: 0.4 }), 0, 1.6, 0);
  g.add(vegg); scene.add(g);
  porter.push({ i, z, g, vegg, skilt: null, tekst: '' });
}
function oppdaterPorter() {
  porter.forEach(p => {
    const B = D.biomer[p.i], apen = L.kanBiom(s, p.i);
    const tekst = apen ? `${B.emoji} ${B.navn}` : B.spillbar ? `🔒 ${B.emoji} Trenger ⚡ ${B.krevFart} fart` : `${B.emoji} ${B.navn}: kommer snart!`;
    p.vegg.visible = !apen;
    if (tekst !== p.tekst) { if (p.skilt) p.g.remove(p.skilt); p.skilt = tekstSprite(tekst); p.skilt.scale.set(9, 2.25, 1); p.skilt.position.set(0, 4.6, 0); p.g.add(p.skilt); p.tekst = tekst; }
  });
}
function nordgrense() { for (let i = 1; i < D.biomer.length; i++) if (!L.kanBiom(s, i)) return portZ(i) + 0.8; return -1e9; }

/* ---------- Plassene i basen ---------- */
const plassVis = [], etiketter = $('etiketter');
function lagPlass(i) {
  const [x, z] = PLASS_POS[i], g = new THREE.Group(); g.position.set(x, 0.3, z);
  // Even 12.12: hver plass er en liten hageflekk med jord, gress, trekant og blomster (før: lilla runding)
  g.add(mesh(new THREE.CylinderGeometry(1.2, 1.25, 0.12, 24), mat('#7a5230'), 0, 0.06, 0));
  g.add(mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.16, 24), mat('#6fc44e'), 0, 0.08, 0));
  for (let k = 0; k < 4; k++) { const v = k / 4 * Math.PI * 2 + 0.4; g.add(mesh(GEO.blomst, mat(['#ff7eb6', '#ffd23f', '#ffffff', '#b98cff'][k]), Math.cos(v) * 0.92, 0.26, Math.sin(v) * 0.92)); }
  scene.add(g);
  const et = document.createElement('div'); et.className = 'etikett'; et.style.display = 'none'; etiketter.appendChild(et);
  plassVis[i] = { g, innhold: null, nokkel: '', et, tekst: '' };
}
function synkPlasser() {
  s.plasser.forEach((p, i) => {
    if (!plassVis[i]) lagPlass(i);
    const v = plassVis[i], n = !p ? '' : p.egg ? 'e' + p.egg + p.biom : 'd' + p.dyr + p.biom;
    if (n === v.nokkel) return;
    if (v.innhold) v.g.remove(v.innhold);
    v.innhold = null; v.nokkel = n;
    if (p && p.egg) { v.innhold = lagEgg(p.egg); v.innhold.position.y = 0.62; }
    else if (p && p.dyr) { v.innhold = lagDyr(p.biom, D.egg[p.dyr].skall); v.innhold.scale.setScalar(0.65); v.innhold.position.y = 0.14; v.innhold.rotation.y = Math.PI / 2 - 0.45; }   // fra siden, så skallet synes
    if (v.innhold) v.g.add(v.innhold);
  });
}
function etikettTekst(p, naa) {
  if (!p) return ['', ''];
  if (p.egg) return ['⏳ ' + Math.ceil(L.igjen(p, naa) / 1000) + ' s', ''];
  const m = L.samlet(p, naa); return ['🪙 ' + m, m > 0 ? 'mynt' : ''];
}

/* ======================= Roboten ======================= */
let robot = null, mixer = null, klipp = {}, aktivKlipp = null, hatt = null;
const robotPos = new THREE.Vector3(0, 0, 5);
let retning = Math.PI, baerer = null, baererMesh = null, svimmel = 0;
function spill(navn) {
  const k = klipp[navn]; if (!k || !mixer) return;
  const a = mixer.clipAction(k); if (aktivKlipp === a) return;
  a.reset().fadeIn(0.18).play(); if (aktivKlipp) aktivKlipp.fadeOut(0.18); aktivKlipp = a;
}
function lastRobot(ferdig) {
  if (!THREE.GLTFLoader) { lagReserveRobot(); return ferdig(); }
  new THREE.GLTFLoader().load(ROBOT_URL, gl => {
    robot = gl.scene; const b = new THREE.Box3().setFromObject(robot); robot.scale.setScalar(1.9 / (b.max.y - b.min.y));
    robot.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    try { if (window.EVNTilbehor && window.EVNEcoins) { const t = EVNTilbehor.lag(THREE, robot); t.vis(EVNEcoins.antrekk()); EVNEcoins.pa(d => t.vis(d.antrekk)); } } catch (e) {}
    scene.add(robot); mixer = new THREE.AnimationMixer(robot); gl.animations.forEach(a => klipp[a.name] = a); spill('Idle');
    ferdig();
  }, undefined, () => { lagReserveRobot(); ferdig(); });
}
function lagReserveRobot() { robot = new THREE.Group(); robot.add(mesh(new THREE.BoxGeometry(0.9, 1.6, 0.7), mat('#ffcc00'), 0, 0.8, 0, true)); scene.add(robot); }

/* ======================= Styring ======================= */
const taster = new Set();
const TAST = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
addEventListener('keydown', e => {
  if (!startet || pauset) return;
  if (TAST[e.code]) { taster.add(e.code); e.preventDefault(); }
  if (e.code === 'KeyB' && !e.repeat) { e.preventDefault(); apneButikk(); }
});
addEventListener('keyup', e => taster.delete(e.code));
addEventListener('blur', () => taster.clear());
const spak = { id: null, x0: 0, y0: 0, dx: 0, dy: 0 }, spakEl = $('spak'), spakKnott = spakEl.querySelector('i');
if (renderer) {
  const c = renderer.domElement;
  c.addEventListener('pointerdown', e => {
    if (!startet || pauset || spak.id !== null) return;
    spak.id = e.pointerId; spak.x0 = e.clientX; spak.y0 = e.clientY; spak.dx = spak.dy = 0;
    spakEl.style.left = e.clientX + 'px'; spakEl.style.top = e.clientY + 'px'; spakEl.style.display = 'block'; spakKnott.style.transform = 'translate(-50%,-50%)';
    $('spakHint').classList.remove('vis');
    try { c.setPointerCapture(e.pointerId); } catch (er) {}
  });
  c.addEventListener('pointermove', e => {
    if (e.pointerId !== spak.id) return;
    let dx = e.clientX - spak.x0, dy = e.clientY - spak.y0; const d = Math.hypot(dx, dy), R = 50;
    if (d > R) { dx *= R / d; dy *= R / d; }
    spak.dx = dx / R; spak.dy = dy / R; spakKnott.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  });
  const slipp = e => { if (e.pointerId !== spak.id) return; spak.id = null; spak.dx = spak.dy = 0; spakEl.style.display = 'none'; };
  c.addEventListener('pointerup', slipp); c.addEventListener('pointercancel', slipp);
}
function nullstillStyring() { taster.clear(); spak.id = null; spak.dx = spak.dy = 0; spakEl.style.display = 'none'; }
function styreVektor() {
  let x = spak.dx, z = spak.dy;
  taster.forEach(k => { x += TAST[k][0]; z += TAST[k][1]; });
  const d = Math.hypot(x, z); if (d > 1) { x /= d; z /= d; }
  return d < 0.15 ? null : { x, z, styrke: Math.min(1, d) };
}

/* ======================= Grensesnitt ======================= */
let meldingT = 0;
function melding(tekst, ms) { const m = $('melding'); m.textContent = tekst; m.classList.add('vis'); clearTimeout(meldingT); meldingT = setTimeout(() => m.classList.remove('vis'), ms || 3000); }
let skiltT = 0;
function visBiomSkilt(tekst) { const e = $('biomSkilt'); e.textContent = tekst; e.classList.add('vis'); clearTimeout(skiltT); skiltT = setTimeout(() => e.classList.remove('vis'), 1800); }
function flyt(tekst, pos3) {
  const v = pos3.clone().project(camera), e = document.createElement('div'); e.className = 'flyt'; e.textContent = tekst;
  e.style.left = ((v.x + 1) / 2 * innerWidth) + 'px'; e.style.top = ((1 - v.y) / 2 * innerHeight) + 'px';
  document.body.appendChild(e); setTimeout(() => e.remove(), 1300);
}
function oppdaterHud() {
  $('mynter').textContent = s.mynter.toLocaleString('nb-NO'); $('fartPoeng').textContent = L.fartPoeng(s);
  $('baererPille').hidden = !baerer; if (baerer) $('baerer').textContent = D.egg[baerer.type].navn + ' egg';
}

/* ---------- Butikk ---------- */
let butikkApen = false, forrigeFokus = null;
function apneButikk() {
  if (!startet || pauset || butikkApen) return;
  butikkApen = true; forrigeFokus = document.activeElement; nullstillStyring();
  visButikk(); $('butikk').classList.add('vis'); if (window.EVNPauseInert) EVNPauseInert($('butikk')); $('butikkLukk').focus();
}
function lukkButikk() {
  if (!butikkApen) return; butikkApen = false; $('butikk').classList.remove('vis'); if (window.EVNPauseInert) EVNPauseInert(null);
  try { (forrigeFokus && forrigeFokus !== document.body ? forrigeFokus : renderer.domElement).focus({ preventScroll: true }); } catch (e) {}
}
function rad(html, knapp, pris, fn, klasse) {
  const r = document.createElement('div'); r.className = 'rad';
  r.innerHTML = `<div class="tekst">${html}</div>`;
  if (knapp) { const b = document.createElement('button'); b.type = 'button'; b.textContent = knapp; if (klasse) b.className = klasse; b.disabled = pris !== null && s.mynter < pris; b.addEventListener('click', fn); r.appendChild(b); }
  return r;
}
function visButikk() {
  const v = $('butikkVarer'), d = $('butikkDyr'); v.innerHTML = ''; d.innerHTML = '';
  const naa = Date.now(), mp = L.mollePris(s), pp = L.plassPris(s);
  v.appendChild(rad(`<b>🪙 ${s.mynter.toLocaleString('nb-NO')} mynter</b><br>Dyrene dine gir ${L.inntektTotal(s)} mynter i sekundet.`));
  if (mp !== null) v.appendChild(rad(`<b>🏃 Tredemølle nivå ${s.molle + 1}</b><br>Gir ${D.molle[s.molle].tren.toLocaleString('nb-NO')} ⚡ i sekundet i stedet for ${D.molle[s.molle - 1].tren.toLocaleString('nb-NO')} når du løper på den.`, `🪙 ${mp}`, mp, () => { if (L.kjopMolle(s)) { lagre(); oppdaterMolle(); melding(`🏃 Tredemølla er nå nivå ${s.molle}! Du trener fortere.`); oppdaterHud(); visButikk(); } }));
  else v.appendChild(rad(`<b>🏃 Tredemølla er på høyeste nivå!</b>`));
  { const neste = D.biomer.find((B, i) => i > 0 && B.spillbar && !L.kanBiom(s, i)); if (neste) v.appendChild(rad(`${neste.emoji} ${neste.navn} åpner seg når du har <b>⚡ ${neste.krevFart}</b> fart. Du har ⚡ ${L.fartPoeng(s)}.`)); }
  if (pp !== null) v.appendChild(rad(`<b>🌷 2 plasser til i hagen</b><br>Nå har du ${s.plasser.length} plasser.`, `🪙 ${pp}`, pp, () => { if (L.kjopPlasser(s)) { lagre(); synkPlasser(); oppdaterHud(); visButikk(); } }));
  let n = 0;
  s.plasser.forEach((p, i) => {
    if (!p || !p.dyr) return; n++;
    const B = D.biomer[p.biom], E = D.egg[p.dyr], pris = L.salgsPris(p);
    d.appendChild(rad(`<b>${B.emoji} ${E.navn} ${B.dyr}</b><br>${L.inntekt(p)} ${L.inntekt(p) === 1 ? 'mynt' : 'mynter'} i sekundet`, `Selg 🪙 ${pris}`, null, () => { const m = L.selg(s, i, Date.now()); lagre(); synkPlasser(); oppdaterHud(); melding(`Du solgte dyret for ${m} mynter.`); visButikk(); }, 'selg'));
  });
  if (!n) d.appendChild(rad('Ingen dyr ennå. Stjel et egg og ta det med hjem! 🥚'));
}
$('butikkKnapp').addEventListener('click', apneButikk);
$('butikkLukk').addEventListener('click', lukkButikk);
$('butikk').addEventListener('click', e => { if (e.target === $('butikk')) lukkButikk(); });
addEventListener('keydown', e => { if (butikkApen && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); lukkButikk(); } }, true);

/* ======================= Spillet ======================= */
let startet = false, pauset = false, sistBiom = -1, fullMeldt = 0;
function hvilketBiom(z) { if (z > BIOM_START) return -1; return Math.min(D.biomer.length - 1, Math.floor((BIOM_START - z) / BIOM_L)); }

function plukkOpp(r) {
  baerer = { type: r.egg, biom: r.biom, reir: r };
  settEgg(r, null); r.tid = D.nyttEggEtter;
  baererMesh = lagEgg(baerer.type); baererMesh.scale.multiplyScalar(0.9); scene.add(baererMesh);
  const E = D.egg[baerer.type];
  melding(`Du tok et ${E.navn.toLowerCase()} egg! Løp hjem! 🏃`, 2200);
  oppdaterHud();
}
function slippEgg() { if (baererMesh) scene.remove(baererMesh); baererMesh = null; baerer = null; oppdaterHud(); }
function tatt(r) {
  const v = r.vokter, B = D.biomer[r.biom];
  if (baerer) { const rr = baerer.reir; if (!rr.egg) { settEgg(rr, baerer.type); rr.tid = 0; } slippEgg(); s.stat.tatt++; }
  robotPos.z += 3.5;   // dyttes litt tilbake mot basen
  svimmel = 0.9; spill(klipp.No ? 'No' : 'Idle');
  v.modus = 'tilbake'; v.sint.visible = false;
  melding(`${B.emoji} Mamma-${B.dyr} tok egget tilbake! Prøv igjen.`, 2600);
}

function oppdaterVoktere(dt, t) {
  const robotBiom = hvilketBiom(robotPos.z);
  reirListe.forEach(r => {
    const v = r.vokter, g = v.g, B = D.biomer[r.biom];
    const dRobot = Math.hypot(robotPos.x - g.position.x, robotPos.z - g.position.z);
    const dReir = Math.hypot(robotPos.x - r.pos.x, robotPos.z - r.pos.z);
    const minEgg = baerer && baerer.reir === r;
    if (v.modus !== 'jakt' && svimmel <= 0 && robotBiom === r.biom && dRobot < B.sikt && minEgg) { v.modus = 'jakt';   // Even 12.12: mamma-dyret jager deg bare når du har tatt egget hennes
      v.sint.visible = true; }
    if (v.modus === 'jakt' && (robotBiom !== r.biom || dRobot > B.sikt * 1.7 || !minEgg)) { v.modus = 'tilbake'; v.sint.visible = false; }
    let mx, mz, fart;
    if (v.modus === 'jakt') { mx = robotPos.x; mz = robotPos.z; fart = B.vokterFart; }
    else if (v.modus === 'tilbake') { mx = v.hjem.x; mz = v.hjem.z; fart = B.vokterFart * 0.8; if (Math.hypot(mx - g.position.x, mz - g.position.z) < 0.3) v.modus = 'hjemme'; }
    else { v.vent -= dt; if (v.vent <= 0) { const a = Math.random() * Math.PI * 2, rr = 0.8 + Math.random() * 1.6; v.maal.set(r.pos.x + Math.cos(a) * rr * 1.4, 0, r.pos.z + Math.sin(a) * rr); v.vent = 3 + Math.random() * 3; } mx = v.maal.x; mz = v.maal.z; fart = B.vokterFart * 0.35; }
    const dx = mx - g.position.x, dz = mz - g.position.z, d = Math.hypot(dx, dz);
    if (d > 0.05) {
      const steg = Math.min(d, fart * dt); g.position.x += dx / d * steg; g.position.z += dz / d * steg;
      g.rotation.y = snuMot(g.rotation.y, Math.atan2(dx, dz), dt * 5);
      // Hold vokteren inne i sitt eget biom
      g.position.z = Math.max(biomStart(r.biom) - BIOM_L + 1, Math.min(biomStart(r.biom) - 0.5, g.position.z));
    }
    // Liten vugging når den kryper
    const s0 = g.userData.s0 || (g.userData.s0 = g.scale.x); g.scale.set(s0 * (1 + (d > 0.05 && !REDUSERT ? Math.sin(t * 8 + r.nr) * 0.04 : 0)), s0, s0);
    if (v.sint.visible) v.sint.position.set(g.position.x, 3 + (REDUSERT ? 0 : Math.sin(t * 6) * 0.15), g.position.z);
    if (v.modus === 'jakt' && svimmel <= 0 && dRobot < 1.2 + (r.biom === 1 ? 0.3 : 0)) tatt(r);
  });
}
function oppdaterReir(dt) {
  reirListe.forEach(r => {
    if (r.egg || (baerer && baerer.reir === r)) return;
    r.tid -= dt; if (r.tid <= 0) settEgg(r, L.rullEgg(Math.random));
  });
}
const vinkelDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
const snuMot = (a, b, k) => a + vinkelDiff(a, b) * Math.min(1, k);

function oppdaterRobot(dt) {
  if (svimmel > 0) { svimmel -= dt; if (svimmel <= 0) spill('Idle'); return; }
  const v = styreVektor();
  if (v && v.z < -0.3 && paMolle()) { trenPaMolle(dt, v); return; }   // løper oppover på mølla: står stille og får fart
  if (v) {
    const f = L.fart(s, baerer && baerer.type) * v.styrke;
    robotPos.x += v.x * f * dt; robotPos.z += v.z * f * dt;
    retning = snuMot(retning, Math.atan2(v.x, v.z), dt * 12);
    spill(v.styrke > 0.55 ? 'Running' : 'Walking');
  } else spill('Idle');
  robotPos.x = Math.max(-BREDDE + 0.6, Math.min(BREDDE - 0.6, robotPos.x));
  robotPos.z = Math.min(HAGE_Z + HAGE_R - 1, Math.max(nordgrense(), robotPos.z));
  // Plukk opp
  if (!baerer) for (const r of reirListe) if (r.egg && Math.hypot(robotPos.x - r.pos.x, robotPos.z - r.pos.z) < 1.25) { plukkOpp(r); break; }
  // Hjemme i basen
  if (baerer && robotPos.z > BASE_GRENSE) {
    const naa = Date.now(), i = L.leggEgg(s, baerer.type, baerer.biom, naa);
    if (i < 0) { if (naa - fullMeldt > 4000) { fullMeldt = naa; melding('Hagen er full! Selg et dyr eller kjøp flere plasser i butikken 🛒', 3500); } }
    else { const E = D.egg[baerer.type]; slippEgg(); lagre(); synkPlasser(); melding(`Hjemme! Egget klekkes om ${E.klekk} sekunder. 🥚`, 2600); }
  }
  // Samle mynter
  const naa = Date.now();
  s.plasser.forEach((p, i) => {
    if (!p || !p.dyr) return; const [x, z] = PLASS_POS[i];
    if (Math.hypot(robotPos.x - x, robotPos.z - z) < 1.3) { const m = L.samle(s, i, naa); if (m) { flyt('+' + m + ' 🪙', new THREE.Vector3(x, 1.6, z)); oppdaterHud(); lagre(); } }
  });
  // Nytt biom
  const b = hvilketBiom(robotPos.z);
  if (b !== sistBiom) { sistBiom = b; if (b >= 0) visBiomSkilt(`${D.biomer[b].emoji} ${D.biomer[b].navn}`); else visBiomSkilt('🌷 Hagen din'); }
}

const kamMaal = new THREE.Vector3(), kamPos = new THREE.Vector3(), proj = new THREE.Vector3();
function oppdaterKamera(dt, forsteGang) {
  kamMaal.set(robotPos.x * 0.6, 0, robotPos.z - 2);
  const onsket = new THREE.Vector3(robotPos.x * 0.6, 8.5, robotPos.z + 9);
  if (forsteGang) kamPos.copy(onsket); else kamPos.lerp(onsket, Math.min(1, dt * 5));
  camera.position.copy(kamPos); camera.lookAt(kamPos.x, 0.8, kamPos.z - 11.5);
  sol.position.set(robotPos.x + 8, 20, robotPos.z + 6); sol.target.position.set(robotPos.x, 0, robotPos.z - 2);
}
let etikettT = 0;
function oppdaterEtiketter(dt) {
  etikettT -= dt; const naa = Date.now();
  if (etikettT <= 0) { etikettT = 0.25; const nye = L.klekk(s, naa); if (nye.length) { synkPlasser(); lagre(); nye.forEach(i => { const p = s.plasser[i], B = D.biomer[p.biom]; melding(`🎉 Egget klekket! Du fikk en ${D.egg[p.dyr].navn.toLowerCase()} ${B.dyr} ${B.emoji}`, 3200); flyt('🎉', new THREE.Vector3(PLASS_POS[i][0], 1.8, PLASS_POS[i][1])); }); } }
  s.plasser.forEach((p, i) => {
    const v = plassVis[i]; if (!v) return;
    const [tekst, klasse] = etikettTekst(p, naa);
    proj.set(PLASS_POS[i][0], 2, PLASS_POS[i][1]).project(camera);
    if (!tekst || proj.z > 1) { v.et.style.display = 'none'; return; }
    v.et.style.display = 'block';
    if (tekst !== v.tekst) { v.et.textContent = tekst; v.tekst = tekst; v.et.className = 'etikett ' + klasse; }
    v.et.style.left = ((proj.x + 1) / 2 * innerWidth) + 'px'; v.et.style.top = ((1 - proj.y) / 2 * innerHeight) + 'px';
  });
  // Dyrene vugger litt
  if (!REDUSERT) plassVis.forEach((v, i) => { if (v && v.innhold && s.plasser[i] && s.plasser[i].dyr) v.innhold.position.y = 0.14 + Math.abs(Math.sin(performance.now() / 400 + i)) * 0.08; });
}

const klokke = new THREE.Clock();
let lagreT = 0;
function loop() {
  requestAnimationFrame(loop);
  if (!renderer) return;
  const dt = Math.min(klokke.getDelta(), 0.05), t = klokke.elapsedTime;
  if (pauset) return;
  if (startet && !butikkApen) { oppdaterRobot(dt); oppdaterVoktere(dt, t); oppdaterReir(dt); lagreT += dt; if (lagreT > 5) { lagreT = 0; lagre(); } }
  if (robot) { robot.position.copy(robotPos); robot.rotation.y = retning; }
  if (baererMesh) { baererMesh.position.set(robotPos.x, 2.45 + (REDUSERT ? 0 : Math.sin(t * 9) * 0.05), robotPos.z); }
  if (mixer) mixer.update(dt);
  oppdaterKamera(dt, false);
  oppdaterEtiketter(dt);
  renderer.render(scene, camera);
}
addEventListener('resize', () => { if (!renderer) return; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

/* ---------- Oppstart ---------- */
reirListe.forEach(r => settEgg(r, L.rullEgg(Math.random)));
oppdaterPorter(); oppdaterMolle(); synkPlasser(); oppdaterKamera(0, true);
if (renderer) {
  lastRobot(() => { const b = $('startBtn'); b.disabled = false; b.textContent = '▶ Start'; });
  loop();
}
$('startBtn').addEventListener('click', () => {
  if (startet) return;
  startet = true;
  $('start').classList.remove('vis'); $('hud').hidden = false; $('hoyre').hidden = false;
  try { document.dispatchEvent(new Event('evn-start')); } catch (e) {}
  oppdaterHud(); lagre();
  if (!forste.ok) melding('Den gamle lagringen kunne ikke leses. Den er tatt vare på, og du starter en ny base.', 5000);
  else if (forste.ny) setTimeout(() => melding('Løp opp stien og stjel et egg fra et reir! 🥚 Tredemølla til høyre gir deg fart ⚡', 5000), 400);
  else { const n = L.klekk(s, Date.now()).length; synkPlasser(); if (n) melding(`Mens du var borte, klekket ${n} ${n === 1 ? 'egg' : 'egg'}! 🎉`, 4000); }
  $('spakHint').classList.add('vis'); setTimeout(() => $('spakHint').classList.remove('vis'), 7000);
  try { renderer.domElement.focus({ preventScroll: true }); } catch (e) {}
});

/* ======================= Felles pause, nullstilling og feilkort ======================= */
window.__evnP = EVNPause({
  mappe: TESTMODUS ? 'snik-og-stjel-test' : 'snik-og-stjel', avsluttId: 'evnAvslutt',
  tema: { panel: 'rgba(61,36,112,.97)', ink: '#fff', hi: '#ffe36b', btn: '#ffe36b', btnInk: '#4a2a00', font: "'Nunito', system-ui, sans-serif", head: "'Lilita One', sans-serif", headW: 400 },
  knapp: b => { b.className = 'rund'; b.style.cssText = 'padding:0;font-size:22px;color:#222'; $('hoyre').insertBefore(b, $('evnAvslutt')); },
  kanPause: () => startet && !$('feil').classList.contains('vis'),
  aktiv: () => startet && !pauset && !butikkApen,
  pause: () => { pauset = true; nullstillStyring(); lukkButikk(); lagre(); },
  fortsett: () => { pauset = false; klokke.getDelta(); },
  lagre,
  styring: () => document.documentElement.classList.contains('touch')
    ? '👆 Dra med fingeren for å gå<br>🥚 Gå inn i et reir for å ta egget<br>🏠 Løp hjem til hagen med egget<br>🪙 Gå bort til dyrene dine for å hente mynter<br>🏃 Dra oppover på tredemølla for å få fart ⚡<br>🛒 Butikken: knappen øverst til høyre'
    : '⬆️⬇️⬅️➡️ eller WASD: gå<br>🥚 Gå inn i et reir for å ta egget<br>🏠 Løp hjem til hagen med egget<br>🪙 Gå bort til dyrene dine for å hente mynter<br>🏃 Løp oppover (⬆️ eller W) på tredemølla for å få fart ⚡<br>B: butikk · P eller Esc: pause'
});
EVNNullstill({
  nokler: [LAGRING, LAGRING + '-kopi'],
  tema: { panel: '#3d2470', ink: '#fff', hi: '#ffe36b', btn: '#ffe36b', btnInk: '#4a2a00', font: "'Nunito', system-ui, sans-serif", head: "'Lilita One', sans-serif", headW: 400 },
  tekst: 'Alle eggene, dyrene, myntene og farten din blir borte.',
  harLagring: () => !forste.ny || s.mynter > 0 || s.plasser.some(p => p),
  plasser: el => $('evnTilbake').after(el),
  vis: () => $('start').classList.contains('vis')
});
let feilVist = false;
function visFeil() { if (feilVist || !renderer) return; feilVist = true; try { if (startet) lagre(); } catch (er) {} try { if (window.EVNPauseInert) EVNPauseInert($('feil')); } catch (er) {} $('feil').classList.add('vis'); $('feilLast').focus(); }
addEventListener('error', e => { if (e.error) visFeil(); });
addEventListener('unhandledrejection', visFeil);
$('feilLast').addEventListener('click', () => location.reload());
addEventListener('pagehide', () => { if (startet) lagre(); });

/* Testverktøy (?test): egen lagring, og window.SS for automatiske tester */
window.SS = { s, robotPos, MOLLE, reirListe, L, D, nordgrense, plukk: () => { const r = reirListe.find(x => x.egg && x.biom === 0); if (r) { robotPos.set(r.pos.x, 0, r.pos.z); } } };
