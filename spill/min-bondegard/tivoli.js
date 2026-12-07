/* Min Bondegård – Gaming-bilen og Tivoliet (0.45.0, prototype, Even 7.12).
   Gaming-bilen står alltid ved gården (Even: «2»). Trykk på den, få en kode som vises i 10 sekunder, og skriv den inn på tallknappene.
   Da setter roboten seg på bilen, bilen kjører av gårde, og dere kommer til Tivoliet (Even: «1»).
   Tivoliet er en egen 3D-scene som tegnes i stedet for gården mens du er der. Gården står urørt imens, og ingenting lagres herfra.
   Ingen tidsfrist: du kjører hjem når du vil. Ingen premier ennå (nye belønninger krever en voksen). */
(function () {
  'use strict';
  const T = {aktiv: false, kjorer: false, scene: null, kam: null, modus: 'rundt', t: 0, robot: null, robotMixer: null, robotLaster: false,
    hjul: null, gondoler: [], bane: null, vogn: null, karusell: null, hester: [], ball: null, bokser: [], kast: null, baller: 0, treff: 0, vinkel: 0, dra: null};
  const KODE = {kode: null, til: 0, inn: ''};
  const GB_NIVAA = 3, KODE_MS = 10000;
  FOT.gamebil = [2.4, 5.0]; STANDARD.gamebil = [6.5, 4.6];

  /* ---------- Gaming-bilen på gården ---------- */
  function tekstTex(tekst, bg, fg, w, h, str) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.font = `800 ${str}px system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(tekst, w / 2, h / 2 + 2);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; }
  function lagGamebil() {
    const g = new THREE.Group(), lilla = fm(0x6a3dc8, 0.45), mork = fm(0x2b2b33, 0.7), glass = fm(0x9fd8f5, 0.15), hvit = fm(0xffffff, 0.8);
    const neon = (f) => std({color: SRGB(f), emissive: SRGB(f), emissiveIntensity: 0.9, roughness: 0.4});
    mesh(avrundetBoks(4.4, 1.9, 2.1, 0.35, 3), lilla, 0, 1.45, 0, g);                       // kassen
    mesh(avrundetBoks(1.2, 1.2, 2.0, 0.25, 3), lilla, 2.55, 1.05, 0, g);                    // panser
    mesh(new THREE.BoxGeometry(0.06, 0.8, 1.7), glass, 2.25, 1.85, 0, g);                   // frontrute
    [1, -1].forEach(sd => { mesh(new THREE.BoxGeometry(4.0, 0.12, 0.03), neon(0x00e5ff), 0, 0.85, sd * 1.06, g); mesh(new THREE.BoxGeometry(4.0, 0.12, 0.03), neon(0xff4fd8), 0, 2.25, sd * 1.06, g);
      const skjerm = mesh(new THREE.PlaneGeometry(2.6, 0.95), std({map: tekstTex('🎮 SPILL', '#14102a', '#ffe14d', 256, 96, 56), emissive: SRGB(0xffffff), emissiveMap: null, emissiveIntensity: 0.15, roughness: 0.5}), -0.4, 1.55, sd * 1.07, g);
      if (sd < 0) skjerm.rotation.y = Math.PI; });
    [[1.6, 1], [1.6, -1], [-1.4, 1], [-1.4, -1]].forEach(([x, z]) => { const h = mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.35, 16), mork, x, 0.45, z * 0.98, g); h.rotation.x = Math.PI / 2;
      const nav = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.37, 10), hvit, x, 0.45, z * 0.98, g); nav.rotation.x = Math.PI / 2; });
    mesh(avrundetBoks(1.3, 0.12, 1.3, 0.05, 1), mork, -0.6, 2.46, 0, g);                    // setet på taket, der roboten sitter
    const ant = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 6), mork, -1.8, 2.8, 0.6, g); const kule = mesh(new THREE.SphereGeometry(0.1, 10, 8), neon(0xff4fd8), -1.8, 3.25, 0.6, g);
    const treff = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.2, 2.4), new THREE.MeshBasicMaterial({visible: false})); treff.position.y = 1.5; g.add(treff);
    g.rotation.y = 0; return g;
  }
  let gbT = null;
  window.tivoliPlasser = function () {
    if (s.nivaa < GB_NIVAA) { if (gbT) gbT.gruppe.visible = false; return; }
    if (!gbT) { const g = lagGamebil(); scene.add(g); eierAv(g); klikkbar(g); gbT = {type: 'gamebil', id: 'gamebil', gruppe: g, fot: FOT.gamebil, hoyde: 3.6}; gbT.ikon = lagIkon(gbT.hoyde); g.add(gbT.ikon); ting.set('gamebil', gbT); }
    if (T.kjorer) return;
    if (s.plasser.gamebil && !gbT.plassert && !erLedig(gbT, s.plasser.gamebil.x, s.plasser.gamebil.z, s.plasser.gamebil.r || 0)) delete s.plasser.gamebil;
    const p = s.plasser.gamebil || (() => { const q = finnLedigPlass(gbT, ...STANDARD.gamebil) || STANDARD.gamebil; return (s.plasser.gamebil = {x: q[0], z: q[1], r: 0}); })();
    plasser(gbT, p.x, p.z, p.r || 0); gbT.gruppe.visible = true; settIkon(gbT.ikon, '🎮');
  };

  /* ---------- Koden ---------- */
  function kodeHtml() { const t = naa(), vis = KODE.kode && t < KODE.til;
    let p = '<p>Gaming-bilen kjører deg til <b>Tivoliet</b>! 🎡 Trykk «Få kode». Koden vises i 10 sekunder. Skriv den inn, så setter roboten seg på.</p>';
    p += `<div class="gbKode" aria-live="polite">${vis ? KODE.kode.split('').map(c => `<b>${c}</b>`).join('') : KODE.kode ? '<span>Koden er skjult. Husker du den?</span>' : '<span>Ingen kode ennå</span>'}</div>`;
    p += `<div class="gbInn" aria-label="Det du har skrevet">${[0, 1, 2, 3].map(i => `<b>${KODE.inn[i] || ''}</b>`).join('')}</div>`;
    if (KODE.kode) { p += '<div class="gbTaster">'; for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9]) p += `<button class="knapp lys" type="button" data-g="gbTall" data-v="${n}">${n}</button>`;
      p += '<button class="knapp lys" type="button" data-g="gbSlett" aria-label="Slett">⌫</button><button class="knapp lys" type="button" data-g="gbTall" data-v="0">0</button><button class="knapp gronn" type="button" data-g="gbOk">Kjør! 🚐</button></div>'; }
    return p + `<div class="knapper"><button class="knapp ${KODE.kode ? 'lys' : 'gronn'}" type="button" data-g="gbKode">🔑 ${KODE.kode ? 'Ny kode' : 'Få kode'}</button><button class="knapp lys" type="button" data-g="flytt">✋ Flytt</button></div>`; }
  window.visGamebil = function () { if (T.kjorer || T.aktiv) return; aapneHandling(gbT, '🎮 Gaming-bilen', kodeHtml); };
  let kodeTimer = 0;
  window.tivoliKnapp = function (g, k) {
    if (g === 'gbKode') { KODE.kode = String(1000 + Math.floor(Math.random() * 9000)); KODE.til = naa() + KODE_MS; KODE.inn = ''; tegnPaaNytt();
      clearTimeout(kodeTimer); kodeTimer = setTimeout(() => { if (aktivTing === gbT) tegnPaaNytt(); }, KODE_MS + 50); return true; }
    if (g === 'gbTall') { if (KODE.inn.length < 4) KODE.inn += k.dataset.v; tegnPaaNytt(); return true; }
    if (g === 'gbSlett') { KODE.inn = KODE.inn.slice(0, -1); tegnPaaNytt(); return true; }
    if (g === 'gbOk') { if (KODE.inn === KODE.kode) { KODE.kode = null; KODE.inn = ''; lukkHandling(); reisTil(); }
      else { KODE.inn = ''; melding('Feil kode. Prøv igjen, eller trykk «Ny kode».', 2600); tegnPaaNytt(); } return true; }
    return false;
  };

  /* ---------- Reisen ---------- */
  function lastRobot(ferdig) { if (T.robot) { ferdig(); return; } if (T.robotLaster) return; T.robotLaster = true;
    new THREE.GLTFLoader().load(ROBOT_URL, gl => { const g = gl.scene, b0 = new THREE.Box3().setFromObject(g); g.scale.setScalar(1.9 / (b0.max.y - b0.min.y));
      T.robot = g; T.robotMixer = new THREE.AnimationMixer(g); T.klipp = {}; gl.animations.forEach(a => { T.klipp[a.name] = a; }); T.robotLaster = false; ferdig(); }, undefined, () => { T.robotLaster = false; ferdig(); }); }
  function robotSpill(n) { if (!T.robotMixer || !T.klipp) return; const k = T.klipp[n] || T.klipp.Idle; if (!k) return; T.robotMixer.stopAllAction(); T.robotMixer.clipAction(k).reset().play(); }
  function sperr(paa, tekst) { let o = document.getElementById('tivoliSperre');
    if (!o) { o = document.createElement('div'); o.id = 'tivoliSperre'; document.body.appendChild(o); }
    o.innerHTML = tekst ? `<div>${tekst}</div>` : ''; o.classList.toggle('vis', !!paa); }
  function reisTil() {
    T.kjorer = true; sperr(true, '🚐 Roboten setter seg på…');
    lastRobot(() => {
      const g = gbT.gruppe; if (T.robot) { T.robot.position.set(-0.6 / g.scale.x, 2.52, 0); T.robot.rotation.y = Math.PI / 2; T.robot.scale.setScalar(T.robot.scale.x); g.add(T.robot); robotSpill('Sitting'); }
      if (typeof robot !== 'undefined' && robot) robot.visible = false;
      kameraMaal = g.position.clone();
      const start = g.position.clone(), retning = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), g.rotation.y);
      T.tur = {t: 0, lengde: 2.6, start, retning, ferdig: () => { visTivoli(true); } };
      sperr(true, '🚐 Bilen kjører til Tivoliet…');
    });
  }
  function reisHjem() {
    visTivoli(false); const g = gbT.gruppe, retning = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), g.rotation.y);
    if (T.robot) { T.robot.position.set(-0.6 / g.scale.x, 2.52, 0); T.robot.rotation.y = Math.PI / 2; g.add(T.robot); robotSpill('Sitting'); }
    const mal = new THREE.Vector3(gbT.x, 0, gbT.z); T.tur = {t: 0, lengde: 2.2, start: mal.clone().addScaledVector(retning, -22), slutt: mal, retning, hjem: true,
      ferdig: () => { if (T.robot) g.remove(T.robot); if (typeof robot !== 'undefined' && robot) robot.visible = true; T.kjorer = false; sperr(false); plasser(gbT, gbT.x, gbT.z, gbT.r); melding('🏡 Hjemme på gården igjen!', 2400); } };
    sperr(true, '🚐 Bilen kjører hjem…'); kameraMaal = mal.clone();
  }
  function oppdaterTur(dt) { const r = T.tur; if (!r) return; r.t += dt; const k = Math.min(1, r.t / r.lengde), e = r.hjem ? 1 - Math.pow(1 - k, 3) : k * k; const g = gbT.gruppe;
    if (r.hjem) g.position.copy(r.start).lerp(r.slutt, e); else g.position.copy(r.start).addScaledVector(r.retning, e * 24);
    g.position.y = Math.abs(Math.sin(r.t * 18)) * 0.04;
    if (k >= 1) { T.tur = null; g.position.y = 0; r.ferdig(); } }

  /* ---------- Tivoliet ---------- */
  function lys(f, i) { return std({color: SRGB(f), emissive: SRGB(f), emissiveIntensity: i || 1, roughness: 0.4}); }
  function lagTivoliScene() {
    const sc = new THREE.Scene(); sc.background = SRGB(0x2c2266); sc.fog = new THREE.Fog(SRGB(0x2c2266), 45, 110);
    sc.add(new THREE.HemisphereLight(0xb8c6ff, 0x3a2a55, 0.9)); const sol = new THREE.DirectionalLight(0xfff0d8, 0.9); sol.position.set(20, 30, 15); sc.add(sol);
    const bakke = new THREE.Mesh(new THREE.CircleGeometry(60, 48), fm(0x4f8f3a, 0.95)); bakke.rotation.x = -Math.PI / 2; sc.add(bakke);
    const plass = new THREE.Mesh(new THREE.CircleGeometry(22, 48), fm(0xd9c7a3, 0.9)); plass.rotation.x = -Math.PI / 2; plass.position.y = 0.02; sc.add(plass);
    // stjerner
    const sg = new THREE.BufferGeometry(), sp = []; for (let i = 0; i < 300; i++) { const a = Math.random() * Math.PI * 2, h = 0.15 + Math.random() * 0.8; sp.push(Math.cos(a) * 90 * Math.cos(h), 90 * Math.sin(h), Math.sin(a) * 90 * Math.cos(h)); }
    sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sc.add(new THREE.Points(sg, new THREE.PointsMaterial({color: 0xffffff, size: 0.6, fog: false})));
    // inngangsporten
    const port = new THREE.Group(); port.position.set(0, 0, 20); sc.add(port);
    [-4, 4].forEach(x => { mesh(new THREE.CylinderGeometry(0.35, 0.4, 6, 12), fm(0xd8372e, 0.5), x, 3, 0, port); mesh(new THREE.SphereGeometry(0.55, 14, 10), fm(0xffc93c, 0.3), x, 6.3, 0, port); });
    const skilt = mesh(new THREE.PlaneGeometry(8, 1.8), std({map: tekstTex('EVN TIVOLI', '#d8372e', '#fff6e3', 512, 116, 78), roughness: 0.6, emissive: SRGB(0x331111), emissiveIntensity: 0.4}), 0, 5.4, 0.1, port);
    for (let i = 0; i < 14; i++) mesh(new THREE.SphereGeometry(0.12, 8, 6), lys(i % 2 ? 0xffe14d : 0xff4fd8), -3.9 + i * 0.6, 6.4, 0.15, port);
    // pariserhjulet
    const hjul = new THREE.Group(); hjul.position.set(-12, 11, -8); sc.add(hjul); const ring = new THREE.Group(); hjul.add(ring); T.hjul = ring;
    [-0.6, 0.6].forEach(z => { const r = mesh(new THREE.TorusGeometry(9, 0.18, 8, 48), fm(0xffffff, 0.5), 0, 0, z, ring); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, eik = mesh(new THREE.CylinderGeometry(0.07, 0.07, 9, 6), fm(0xffffff, 0.5), Math.cos(a) * 4.5, Math.sin(a) * 4.5, z, ring); eik.rotation.z = a - Math.PI / 2; } });
    for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; mesh(new THREE.SphereGeometry(0.16, 8, 6), lys([0xffe14d, 0xff4fd8, 0x00e5ff][i % 3]), Math.cos(a) * 9, Math.sin(a) * 9, 0.75, ring); }
    const farger = [0xd8372e, 0x2e7d32, 0x1e88e5, 0xffc93c, 0x8e24aa, 0xff7043];
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, gd = new THREE.Group(); gd.position.set(Math.cos(a) * 9, Math.sin(a) * 9, 0); ring.add(gd);
      mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 6), fm(0x9e9e9e, 0.5), 0, -0.45, 0, gd); const kurv = new THREE.Group(); kurv.position.y = -1.1; gd.add(kurv);
      mesh(avrundetBoks(1.3, 1.0, 1.1, 0.15, 2), fm(farger[i % 6], 0.5), 0, 0, 0, kurv); mesh(avrundetBoks(1.4, 0.12, 1.2, 0.05, 1), fm(0xffffff, 0.6), 0, 0.62, 0, kurv); T.gondoler.push(gd); }
    [-1, 1].forEach(z => [-1, 1].forEach(x => { const b = mesh(new THREE.CylinderGeometry(0.25, 0.3, 12.5, 8), fm(0xeeeeee, 0.5), x * 3.2, 5.6, z * 1.3, sc); b.position.add(new THREE.Vector3(-12, 0, -8)); b.rotation.z = -x * 0.27; }));
    // berg-og-dal-banen
    const pkt = []; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; pkt.push(new THREE.Vector3(14 + Math.cos(a) * 11, 2.5 + (i % 4 === 1 ? 7 : i % 4 === 3 ? 3.5 : 1.5) + (i < 4 ? 2 : 0), -6 + Math.sin(a) * 7)); }
    const bane = new THREE.CatmullRomCurve3(pkt, true, 'catmullrom', 0.5); T.bane = bane;
    sc.add(new THREE.Mesh(new THREE.TubeGeometry(bane, 220, 0.22, 6, true), fm(0xd8372e, 0.4)));
    for (let i = 0; i < 40; i++) { const p = bane.getPointAt(i / 40); const st = mesh(new THREE.CylinderGeometry(0.09, 0.09, p.y, 6), fm(0xffffff, 0.6), p.x, p.y / 2, p.z, sc); }
    const vogn = new THREE.Group(); sc.add(vogn); T.vogn = vogn; [0, 1, 2].forEach(i => { mesh(avrundetBoks(1.1, 0.6, 1.0, 0.15, 2), fm([0xffc93c, 0x1e88e5, 0x2e7d32][i], 0.45), 0, 0.35, -i * 1.25, vogn); });
    // karusellen
    const kar = new THREE.Group(); kar.position.set(0, 0, -2); sc.add(kar); T.karusell = kar;
    mesh(new THREE.CylinderGeometry(4.5, 4.5, 0.4, 32), fm(0xfff6e3, 0.6), 0, 0.3, 0, kar); const tak = mesh(new THREE.ConeGeometry(5, 2.2, 24), fm(0xd8372e, 0.5), 0, 5.3, 0, kar);
    mesh(new THREE.CylinderGeometry(0.4, 0.4, 4.6, 12), fm(0xffc93c, 0.3), 0, 2.6, 0, kar);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, x = Math.cos(a) * 3.3, z = Math.sin(a) * 3.3; mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.2, 6), fm(0xffc93c, 0.3), x, 2.5, z, kar);
      const hest = new THREE.Group(); hest.position.set(x, 1.4, z); hest.rotation.y = -a; kar.add(hest); const f = [0xffffff, 0xffb3d1, 0xb3e5fc, 0xfff59d][i % 4];
      mesh(avrundetBoks(0.5, 0.5, 1.2, 0.15, 2), fm(f, 0.5), 0, 0, 0, hest); mesh(avrundetBoks(0.35, 0.6, 0.4, 0.1, 2), fm(f, 0.5), 0, 0.35, 0.6, hest); T.hester.push(hest);
      mesh(new THREE.SphereGeometry(0.14, 8, 6), lys(0xffe14d), Math.cos(a) * 4.8, 4.2, Math.sin(a) * 4.8, kar); }
    // boder
    const bod = (x, z, navn, f) => { const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = Math.atan2(-x, -z + 8); sc.add(b);
      mesh(avrundetBoks(4, 1.1, 1.6, 0.08, 1), fm(0xfff6e3, 0.6), 0, 0.55, 0, b); [-1.9, 1.9].forEach(px => mesh(new THREE.CylinderGeometry(0.08, 0.08, 3, 6), fm(0xffffff, 0.5), px, 1.5, 0.7, b));
      for (let i = 0; i < 8; i++) mesh(new THREE.BoxGeometry(0.5, 0.12, 1.9), fm(i % 2 ? 0xffffff : f, 0.5), -1.75 + i * 0.5, 3.0, 0.2, b);
      mesh(new THREE.PlaneGeometry(3.2, 0.7), std({map: tekstTex(navn, '#fff6e3', '#b3161f', 320, 70, 44), roughness: 0.6}), 0, 3.5, 1.16, b); return b; };
    T.ballBod = bod(9, 10, '🎯 Ballkast', 0xd8372e); bod(-9, 10, '🦆 Andefiske', 0x1e88e5); bod(-15, 4, '💍 Ringkast', 0x2e7d32);
    // boksene i Ballkast: en pyramide på disken
    const boksM = [fm(0xd8372e, 0.4), fm(0x1e88e5, 0.4), fm(0xffc93c, 0.4)];
    T.boksStart = []; [[0, 0, -0.66], [0, 0, 0], [0, 0, 0.66], [1, 0, -0.33], [1, 0, 0.33], [2, 0, 0]].forEach(([rad, , x], i) => {
      const m = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.6, 14), boksM[i % 3], 0, 0, 0, T.ballBod); const p = new THREE.Vector3(x * 0.9, 1.42 + rad * 0.6, -0.1); m.position.copy(p); T.boksStart.push(p.clone()); T.bokser.push({m, v: null}); });
    T.ball = mesh(new THREE.SphereGeometry(0.18, 12, 10), fm(0xffffff, 0.4), 0, -5, 0, sc);
    // lyslenker
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, b = (k + 1) / 6 * Math.PI * 2; for (let i = 0; i <= 10; i++) { const u = i / 10, ang = a + (b - a) * u, r = 21;
      mesh(new THREE.SphereGeometry(0.13, 6, 5), lys([0xffe14d, 0xff4fd8, 0x00e5ff][(i + k) % 3]), Math.cos(ang) * r, 4.2 - Math.sin(u * Math.PI) * 0.8, Math.sin(ang) * r, sc); }
      mesh(new THREE.CylinderGeometry(0.12, 0.12, 4.4, 6), fm(0x5d4037, 0.8), Math.cos(a) * 21, 2.2, Math.sin(a) * 21, sc); }
    T.scene = sc; T.kam = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 300);
  }
  function lagUI() { if (document.getElementById('tivoliUI')) return;
    const d = document.createElement('div'); d.id = 'tivoliUI'; d.setAttribute('role', 'toolbar'); d.setAttribute('aria-label', 'Tivoliet');
    d.innerHTML = '<button class="knapp lys" type="button" data-t="hjul">🎡 Pariserhjul</button><button class="knapp lys" type="button" data-t="bane">🎢 Berg-og-dal</button><button class="knapp lys" type="button" data-t="ball">🎯 Ballkast</button><button class="knapp lys" type="button" data-t="rundt">👀 Se rundt</button><button class="knapp gronn" type="button" data-t="hjem">🏡 Kjør hjem</button>';
    document.body.appendChild(d);
    const info = document.createElement('div'); info.id = 'tivoliInfo'; info.setAttribute('aria-live', 'polite'); document.body.appendChild(info);
    d.addEventListener('click', e => { const k = e.target.closest('button'); if (!k) return; const m = k.dataset.t; if (m === 'hjem') { reisHjem(); return; } settModus(m); });
    ['pointerdown', 'mousedown', 'touchstart', 'click'].forEach(ev => { d.addEventListener(ev, e => e.stopPropagation()); info.addEventListener(ev, e => e.stopPropagation()); });
    const lerret = renderer.domElement;
    lerret.addEventListener('pointerdown', e => { if (!T.aktiv) return; T.dra = {x: e.clientX, y: e.clientY, v: T.vinkel, flytt: 0}; });
    lerret.addEventListener('pointermove', e => { if (!T.aktiv || !T.dra) return; const dx = e.clientX - T.dra.x; T.dra.flytt = Math.max(T.dra.flytt, Math.abs(dx) + Math.abs(e.clientY - T.dra.y)); if (T.modus === 'rundt') T.vinkel = T.dra.v - dx * 0.006; });
    lerret.addEventListener('pointerup', e => { if (!T.aktiv || !T.dra) return; const kort = T.dra.flytt < 10; T.dra = null; if (kort && T.modus === 'ball') kastBall(e.clientX, e.clientY); });
  }
  function info(t) { const i = document.getElementById('tivoliInfo'); if (i) { i.textContent = t || ''; i.classList.toggle('vis', !!t); } }
  function settModus(m) { T.modus = m; T.t = 0;
    document.querySelectorAll('#tivoliUI [data-t]').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === m ? 'true' : 'false'));
    if (m === 'ball') { nyRunde(); } else if (m === 'hjul') info('🎡 Du sitter i pariserhjulet. Se hvor høyt det er!'); else if (m === 'bane') info('🎢 Hold deg fast!'); else info('Dra for å se deg rundt. Velg noe å gjøre nederst.'); }
  function nyRunde() { T.baller = 3; T.treff = 0; T.bokser.forEach((b, i) => { b.v = null; b.m.position.copy(T.boksStart[i]); b.m.rotation.set(0, 0, 0); b.m.visible = true; }); T.ball.position.y = -5; T.kast = null;
    info('🎯 Trykk på boksene for å kaste. Du har 3 baller.'); }
  const _r = new THREE.Raycaster(), _v = new THREE.Vector2(), _p = new THREE.Vector3();
  function kastBall(x, y) { if (T.kast || T.baller <= 0) { if (T.baller <= 0) nyRunde(); return; }
    _v.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); _r.setFromCamera(_v, T.kam);
    const bod = T.ballBod; bod.updateMatrixWorld(true); const plan = new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 0, 1).applyQuaternion(bod.quaternion), bod.localToWorld(new THREE.Vector3(0, 0, -0.1)));
    if (!_r.ray.intersectPlane(plan, _p)) return;
    const fra = T.kam.position.clone().add(new THREE.Vector3(0, -0.6, 0)); T.kast = {t: 0, fra, til: _p.clone()}; T.baller--; }
  function oppdaterBall(dt) { const k = T.kast; if (!k) return; k.t += dt / 0.45; const u = Math.min(1, k.t);
    T.ball.position.copy(k.fra).lerp(k.til, u); T.ball.position.y += Math.sin(u * Math.PI) * 0.9;
    if (u >= 1) { T.kast = null; const lokal = T.ballBod.worldToLocal(k.til.clone()); let n = 0;
      T.bokser.forEach(b => { if (b.v) return; if (b.m.position.distanceTo(lokal) < 0.75) { b.v = new THREE.Vector3((Math.random() - 0.5) * 2, 2.5, -2.5); n++; } });
      // bokser uten noe under faller også
      T.bokser.forEach((b, i) => { if (b.v) return; const p = T.boksStart[i]; if (p.y > 1.5 && !T.bokser.some((c, j) => !c.v && j !== i && Math.abs(T.boksStart[j].y - (p.y - 0.6)) < 0.01 && Math.abs(T.boksStart[j].x - p.x) < 0.5)) { b.v = new THREE.Vector3((Math.random() - 0.5), 0.5, -1.5); n++; } });
      T.treff += n; const alle = T.bokser.every(b => b.v);
      if (alle) info('🎉 ALLE NED! Du er kjempeflink! Trykk for en ny runde.'); else if (T.baller <= 0) info(`Du traff ${T.treff} av 6. Trykk for en ny runde!`); else info(n ? `💥 Treff! ${T.baller} ${T.baller === 1 ? 'ball' : 'baller'} igjen.` : `Bom! ${T.baller} ${T.baller === 1 ? 'ball' : 'baller'} igjen.`);
      if (alle) T.baller = 0; }
  }
  function oppdaterBokser(dt) { T.bokser.forEach(b => { if (!b.v) return; b.v.y -= 9.8 * dt; b.m.position.addScaledVector(b.v, dt); b.m.rotation.x += dt * 6; if (b.m.position.y < -1) b.m.visible = false; }); }
  function visTivoli(paa) {
    if (paa) { if (!T.scene) lagTivoliScene(); lagUI(); T.aktiv = true; T.kjorer = false; sperr(false); document.body.classList.add('iTivoli');
      if (T.robot) { T.scene.add(T.robot); T.robot.position.set(2.5, 0, 16); T.robot.rotation.y = Math.PI; robotSpill('Wave'); }
      lukkHandling(); settModus('rundt'); melding('🎡 Velkommen til Tivoliet!', 2600); }
    else { T.aktiv = false; document.body.classList.remove('iTivoli'); info(''); }
  }

  /* ---------- Løkka ---------- */
  const _m = new THREE.Vector3(), _f = new THREE.Vector3();
  window.tivoliTegn = function (dt, tid) {
    if (T.tur) oppdaterTur(dt);
    if (!T.aktiv) { if (T.robotMixer) T.robotMixer.update(dt); return false; }
    T.t += dt; if (T.robotMixer) T.robotMixer.update(dt);
    T.hjul.rotation.z += dt * 0.12; T.gondoler.forEach(gd => { gd.rotation.z = -T.hjul.rotation.z; });
    T.karusell.rotation.y += dt * 0.5; T.hester.forEach((h, i) => { h.position.y = 1.4 + Math.sin(tid * 2 + i) * 0.3; });
    const bu = (tid * 0.06) % 1; T.vogn.position.copy(T.bane.getPointAt(bu)); T.vogn.lookAt(T.bane.getPointAt((bu + 0.004) % 1));
    oppdaterBall(dt); oppdaterBokser(dt);
    const k = T.kam; k.aspect = innerWidth / innerHeight; k.updateProjectionMatrix();
    if (T.modus === 'hjul') { const gd = T.gondoler[0]; gd.getWorldPosition(_m); k.position.copy(_m).add(new THREE.Vector3(0, -0.6, 2.2)); k.lookAt(0, 4, 12); }
    else if (T.modus === 'bane') { const u = (tid * 0.06) % 1; k.position.copy(T.bane.getPointAt(u)).add(new THREE.Vector3(0, 1.4, 0)); _f.copy(T.bane.getPointAt((u + 0.02) % 1)); _f.y += 1.0; k.lookAt(_f); }
    else if (T.modus === 'ball') { T.ballBod.updateMatrixWorld(true); const foran = T.ballBod.localToWorld(new THREE.Vector3(0, 2.2, 6.5)); k.position.lerp(foran, Math.min(1, dt * 4)); k.lookAt(T.ballBod.localToWorld(_m.set(0, 1.7, 0))); }
    else { T.vinkel += dt * 0.04; k.position.set(Math.sin(T.vinkel) * 34, 15, Math.cos(T.vinkel) * 34); k.lookAt(0, 4, 0); }
    renderer.render(T.scene, k); return true;
  };
  window.tivoliAktiv = () => T.aktiv || T.kjorer;
})();
