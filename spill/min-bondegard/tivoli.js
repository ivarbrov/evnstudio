/* Min Bondegård – Gaming-bilen og Tivoliet (0.45.0 prototype, 0.45.1 større og bedre, Even 7.12).
   Gaming-bilen står alltid ved gården (Even: «2»). Trykk på den, få en kode som vises i 10 sekunder, og skriv den inn på tallknappene.
   Da setter roboten seg på bilen, bilen kjører av gårde, og dere kommer til Tivoliet (Even: «1»).
   Tivoliet er en egen 3D-scene som tegnes i stedet for gården mens du er der. Gården står urørt imens, og ingenting lagres herfra.
   Ingen tidsfrist: du kjører hjem når du vil. Ingen premier ennå (nye belønninger krever en voksen). */
(function () {
  'use strict';
  if (typeof FOT === 'undefined' || typeof THREE === 'undefined') return;   /* 0.45.3: uten 3D-grafikk stopper spill.js før FOT finnes */
  const T = {aktiv: false, kjorer: false, scene: null, kam: null, modus: 'rundt', t: 0, robot: null, robotMixer: null, robotLaster: false,
    hjul: null, gondoler: [], bane: null, vogn: null, karusell: null, hester: [], ball: null, bokser: [], kast: null, baller: 0, treff: 0, vinkel: 0, dra: null};
  const KODE = {kode: null, til: 0, inn: ''};
  const GB_NIVAA = 3, KODE_MS = 10000, RO = matchMedia('(prefers-reduced-motion: reduce)').matches;   /* 0.45.3: redusert bevegelse gir stille kamera og ikke fyrverkeri */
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
  function kodeBanner(k) { let b = document.getElementById('gbBanner'); if (!b) { b = document.createElement('div'); b.id = 'gbBanner'; b.setAttribute('aria-hidden', 'true'); document.body.appendChild(b); }
    b.textContent = '🔑 ' + k; b.classList.add('vis'); clearTimeout(kodeBanner.t); kodeBanner.t = setTimeout(() => b.classList.remove('vis'), KODE_MS); }   /* 0.45.3 (QA 9.12): koden synes også når tastaturet er rullet ned */
  window.visGamebil = function () { if (T.kjorer || T.aktiv) return; aapneHandling(gbT, '🎮 Gaming-bilen', kodeHtml); };
  let kodeTimer = 0;
  window.tivoliKnapp = function (g, k) {
    if (g === 'gbKode') { KODE.kode = String(1000 + Math.floor(Math.random() * 9000)); KODE.til = naa() + KODE_MS; KODE.inn = ''; tegnPaaNytt(); kodeBanner(KODE.kode);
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
    visTivoli(false); T.kjorer = true;   /* 0.45.3 (QA 9.12): sperret også på hjemturen */ const g = gbT.gruppe, retning = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), g.rotation.y);
    if (T.robot) { T.robot.position.set(-0.6 / g.scale.x, 2.52, 0); T.robot.rotation.y = Math.PI / 2; g.add(T.robot); robotSpill('Sitting'); }
    const mal = new THREE.Vector3(gbT.x, 0, gbT.z); T.tur = {t: 0, lengde: 2.2, start: mal.clone().addScaledVector(retning, -22), slutt: mal, retning, hjem: true,
      ferdig: () => { if (T.robot) g.remove(T.robot); if (typeof robot !== 'undefined' && robot) robot.visible = true; T.kjorer = false; sperr(false); plasser(gbT, gbT.x, gbT.z, gbT.r); melding('🏡 Hjemme på gården igjen!', 2400); } };
    sperr(true, '🚐 Bilen kjører hjem…'); kameraMaal = mal.clone();
  }
  function oppdaterTur(dt) { const r = T.tur; if (!r) return; r.t += dt; const k = Math.min(1, r.t / r.lengde), e = r.hjem ? 1 - Math.pow(1 - k, 3) : k * k; const g = gbT.gruppe;
    if (r.hjem) g.position.copy(r.start).lerp(r.slutt, e); else g.position.copy(r.start).addScaledVector(r.retning, e * 24);
    g.position.y = Math.abs(Math.sin(r.t * 18)) * 0.04;
    if (k >= 1) { T.tur = null; g.position.y = 0; r.ferdig(); } }

  /* ---------- Tivoliet (0.45.1: større og bedre, Even 7.12) ---------- */
  function lys(f, i) { return std({color: SRGB(f), emissive: SRGB(f), emissiveIntensity: i || 1, roughness: 0.4}); }
  const FARGER = [0xd8372e, 0x2e7d32, 0x1e88e5, 0xffc93c, 0x8e24aa, 0xff7043];
  const R_PLASS = 34;   // tivoliplassen
  function skog(sc, liste) {   /* 0.45.2: alle trærne som fire InstancedMesh i stedet for 440 enkeltmesher */
    const n = liste.length, m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sk = new THREE.Vector3(), c = new THREE.Color();
    const stamme = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.35, 2, 6), fm(0x5d4037, 0.9), n);
    const lag = [[2.6, 1.8], [3.8, 1.35], [4.8, 0.85]].map(([y, r]) => ({y, im: new THREE.InstancedMesh(new THREE.ConeGeometry(r, 1.6, 7), std({color: 0xffffff, roughness: 0.85}), n)}));
    liste.forEach(([x, z, k, f], i) => { sk.set(k, k, k);
      m.compose(v.set(x, 1 * k, z), q, sk); stamme.setMatrixAt(i, m);
      lag.forEach(l => { m.compose(v.set(x, l.y * k, z), q, sk); l.im.setMatrixAt(i, m); l.im.setColorAt(i, c.copy(SRGB(f))); }); });
    [stamme, ...lag.map(l => l.im)].forEach(im => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; sc.add(im); });
  }
  function lagBakgrunn(sc) {
    // gress med flekker i flere grønnfarger, og litt bølgete terreng utenfor plassen
    const gg = new THREE.PlaneGeometry(300, 300, 90, 90); const pos = gg.attributes.position, farger = [], c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), r = Math.hypot(x, y), n = Math.sin(x * 0.21) * Math.cos(y * 0.17) + Math.sin(x * 0.05 + y * 0.07);
      pos.setZ(i, r > 48 ? Math.min(18, (r - 48) * 0.07 * (1.6 + Math.sin(x * 0.04) * Math.cos(y * 0.05) * 1.4)) : -0.02);
      c.setHSL(0.27 + n * 0.02, 0.45 + n * 0.05, 0.3 + n * 0.04); farger.push(c.r, c.g, c.b); }
    gg.setAttribute('color', new THREE.Float32BufferAttribute(farger, 3)); gg.computeVertexNormals();
    const bakke = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.95})); bakke.rotation.x = -Math.PI / 2; sc.add(bakke);
    // fjell i horisonten med snø på toppen
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + 0.2, r = 128 + (i % 3) * 8, h = 26 + (i * 37 % 19);
      const f = mesh(new THREE.ConeGeometry(18 + (i % 4) * 4, h, 6), fm(0x4a3f6b, 0.95), Math.cos(a) * r, h / 2 - 2, Math.sin(a) * r, sc);
      mesh(new THREE.ConeGeometry((18 + (i % 4) * 4) * 0.33, h * 0.33, 6), fm(0xeeeaff, 0.9), Math.cos(a) * r, h - 2 - h * 0.165, Math.sin(a) * r, sc); }
    // skog i ring rundt tivoliet
    const trar = []; for (let i = 0; i < 110; i++) { const a = Math.random() * Math.PI * 2, r = 52 + Math.random() * 50; if (Math.abs(a - Math.PI / 2) < 0.25 && r < 75) continue; trar.push([Math.cos(a) * r, Math.sin(a) * r, 0.9 + Math.random() * 1.1, [0x2e6b30, 0x3b7d3a, 0x24572a][i % 3]]); }
    skog(sc, trar);
    // en innsjø med månen speilet
    const sjo = new THREE.Mesh(new THREE.CircleGeometry(14, 40), std({color: SRGB(0x1d3f7a), roughness: 0.15, metalness: 0.3, emissive: SRGB(0x0a1a3a), emissiveIntensity: 0.6})); sjo.rotation.x = -Math.PI / 2; sjo.position.set(-58, 0.05, -40); sjo.scale.set(1.6, 1, 1); sc.add(sjo);
    // månen og skyer
    const mane = mesh(new THREE.SphereGeometry(6, 24, 16), new THREE.MeshBasicMaterial({color: 0xfff6d8, fog: false}), -70, 62, -110, sc);
    const sky = new THREE.MeshBasicMaterial({color: 0x6b5ea8, transparent: true, opacity: 0.55, fog: false});
    T.skyer = []; for (let i = 0; i < 9; i++) { const g = new THREE.Group(); g.position.set(-120 + i * 30, 48 + (i % 3) * 7, -95 + (i % 2) * 30); sc.add(g);
      for (let j = 0; j < 4; j++) mesh(new THREE.SphereGeometry(4 + j % 2 * 2, 10, 8), sky, j * 4.5 - 7, (j % 2) * 1.5, 0, g).scale.y = 0.45; T.skyer.push(g); }
    // byen langt borte med lys i vinduene
    for (let i = 0; i < 16; i++) { const x = 70 + i * 4.2, h = 6 + (i * 53 % 13); const hus = mesh(new THREE.BoxGeometry(3.6, h, 3.6), fm(0x2b2546, 0.9), x, h / 2 + 2, 92 - i * 1.5, sc);
      for (let k = 0; k < 4; k++) mesh(new THREE.PlaneGeometry(0.6, 0.6), lys(0xffd877, 0.9), x - 0.8 + (k % 2) * 1.6, 3 + Math.floor(k / 2) * 2.4 + (i % 3), 92 - i * 1.5 - 1.81, sc).rotation.y = Math.PI; }
    // parkeringsplass med biler ved inngangen
    const p = new THREE.Mesh(new THREE.PlaneGeometry(36, 12), fm(0x55505e, 0.95)); p.rotation.x = -Math.PI / 2; p.position.set(0, 0.03, 46); sc.add(p);
    for (let i = 0; i < 7; i++) { if (i === 3) continue; const b = new THREE.Group(); b.position.set(-15 + i * 5, 0, 47); sc.add(b);
      mesh(avrundetBoks(1.8, 0.8, 3.4, 0.25, 2), fm(FARGER[i % 6], 0.45), 0, 0.6, 0, b); mesh(avrundetBoks(1.6, 0.6, 1.8, 0.2, 2), fm(0xbfe3f2, 0.2), 0, 1.25, -0.2, b); }
    // blomsterbed og hekker langs gjerdet
    for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2; if (Math.abs(a - Math.PI / 2) < 0.18) continue;
      mesh(new THREE.SphereGeometry(0.9, 8, 6), fm(0x2f6e35, 0.9), Math.cos(a) * (R_PLASS + 2.5), 0.6, Math.sin(a) * (R_PLASS + 2.5), sc).scale.y = 0.7;
      mesh(new THREE.SphereGeometry(0.22, 6, 5), fm([0xff6fa8, 0xffe14d, 0xffffff, 0x9575cd][i % 4], 0.6), Math.cos(a) * (R_PLASS + 2.5) + 0.3, 1.15, Math.sin(a) * (R_PLASS + 2.5), sc); }
    // stjerner
    const sg = new THREE.BufferGeometry(), sp = []; for (let i = 0; i < 500; i++) { const a = Math.random() * Math.PI * 2, h = 0.12 + Math.random() * 0.85; sp.push(Math.cos(a) * 160 * Math.cos(h), 160 * Math.sin(h), Math.sin(a) * 160 * Math.cos(h)); }
    sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sc.add(new THREE.Points(sg, new THREE.PointsMaterial({color: 0xffffff, size: 0.9, fog: false})));
  }
  function bod(sc, x, z, navn, f) { const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = Math.atan2(-x, -z); sc.add(b);
    mesh(avrundetBoks(4.4, 1.1, 1.6, 0.08, 1), fm(0xfff6e3, 0.6), 0, 0.55, 0, b); [-2.1, 2.1].forEach(px => mesh(new THREE.CylinderGeometry(0.08, 0.08, 3, 6), fm(0xffffff, 0.5), px, 1.5, 0.7, b));
    mesh(new THREE.BoxGeometry(4.4, 2.8, 0.1), fm(0xfff6e3, 0.7), 0, 1.4, -1.6, b);
    for (let i = 0; i < 9; i++) mesh(new THREE.BoxGeometry(0.5, 0.12, 3.6), fm(i % 2 ? 0xffffff : f, 0.5), -2 + i * 0.5, 3.0, -0.6, b);
    for (let i = 0; i < 8; i++) mesh(new THREE.SphereGeometry(0.1, 6, 5), lys([0xffe14d, 0xff4fd8][i % 2]), -1.75 + i * 0.5, 2.92, 1.18, b);
    mesh(new THREE.PlaneGeometry(3.4, 0.7), std({map: tekstTex(navn, '#fff6e3', '#b3161f', 340, 70, 42), roughness: 0.6, emissive: SRGB(0x332211), emissiveIntensity: 0.3}), 0, 3.5, 1.16, b); return b; }
  function lagTivoliScene() {
    const sc = new THREE.Scene(); sc.background = SRGB(0x2c2266); sc.fog = new THREE.Fog(SRGB(0x2c2266), 70, 175);
    sc.add(new THREE.HemisphereLight(0xb8c6ff, 0x3a2a55, 0.9)); const sol = new THREE.DirectionalLight(0xfff0d8, 0.8); sol.position.set(20, 30, 15); sc.add(sol);
    lagBakgrunn(sc);
    const plass = new THREE.Mesh(new THREE.CircleGeometry(R_PLASS, 64), fm(0xd9c7a3, 0.9)); plass.rotation.x = -Math.PI / 2; plass.position.y = 0.04; sc.add(plass);
    const sti = new THREE.Mesh(new THREE.PlaneGeometry(6, 14), fm(0xc9b48c, 0.9)); sti.rotation.x = -Math.PI / 2; sti.position.set(0, 0.05, R_PLASS + 5); sc.add(sti);
    // inngangsporten
    const port = new THREE.Group(); port.position.set(0, 0, R_PLASS); sc.add(port);
    [-4.5, 4.5].forEach(x => { mesh(new THREE.CylinderGeometry(0.45, 0.5, 7, 12), fm(0xd8372e, 0.5), x, 3.5, 0, port); mesh(new THREE.SphereGeometry(0.7, 14, 10), lys(0xffc93c, 0.5), x, 7.4, 0, port); });
    mesh(new THREE.PlaneGeometry(9, 2), std({map: tekstTex('EVN TIVOLI', '#d8372e', '#fff6e3', 512, 114, 78), roughness: 0.6, emissive: SRGB(0x441111), emissiveIntensity: 0.5}), 0, 6.3, 0.12, port);
    for (let i = 0; i < 16; i++) mesh(new THREE.SphereGeometry(0.14, 8, 6), lys(i % 2 ? 0xffe14d : 0xff4fd8), -4.4 + i * 0.59, 7.45, 0.2, port);
    // pariserhjulet
    const hjul = new THREE.Group(); hjul.position.set(-20, 12, -14); hjul.rotation.y = 0.5; sc.add(hjul); const ring = new THREE.Group(); hjul.add(ring); T.hjul = ring;
    [-0.6, 0.6].forEach(z => { mesh(new THREE.TorusGeometry(10, 0.2, 8, 56), fm(0xffffff, 0.5), 0, 0, z, ring); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, eik = mesh(new THREE.CylinderGeometry(0.07, 0.07, 10, 6), fm(0xffffff, 0.5), Math.cos(a) * 5, Math.sin(a) * 5, z, ring); eik.rotation.z = a - Math.PI / 2; } });
    for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; mesh(new THREE.SphereGeometry(0.18, 8, 6), lys([0xffe14d, 0xff4fd8, 0x00e5ff][i % 3]), Math.cos(a) * 10, Math.sin(a) * 10, 0.75, ring); }
    T.gondoler = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, gd = new THREE.Group(); gd.position.set(Math.cos(a) * 10, Math.sin(a) * 10, 0); ring.add(gd);
      mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 6), fm(0x9e9e9e, 0.5), 0, -0.45, 0, gd); const kurv = new THREE.Group(); kurv.position.y = -1.1; gd.add(kurv);
      mesh(avrundetBoks(1.4, 1.0, 1.2, 0.15, 2), fm(FARGER[i % 6], 0.5), 0, 0, 0, kurv); mesh(avrundetBoks(1.5, 0.12, 1.3, 0.05, 1), fm(0xffffff, 0.6), 0, 0.62, 0, kurv); T.gondoler.push(gd); }
    [-1, 1].forEach(z => [-1, 1].forEach(x => { const st = new THREE.Group(); st.position.set(0, -12, 0); hjul.add(st); const b = mesh(new THREE.CylinderGeometry(0.28, 0.32, 13.5, 8), fm(0xeeeeee, 0.5), x * 3.4, 6.2, z * 1.3, st); b.rotation.z = -x * 0.27; }));
    // berg-og-dal-banen, større og med en løkke opp
    const pkt = []; for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; pkt.push(new THREE.Vector3(20 + Math.cos(a) * 13, 2 + [1.5, 4, 11, 7, 3][i % 5] + (i < 5 ? 3 : 0), -14 + Math.sin(a) * 9)); }
    const bane = new THREE.CatmullRomCurve3(pkt, true, 'catmullrom', 0.5); T.bane = bane;
    sc.add(new THREE.Mesh(new THREE.TubeGeometry(bane, 260, 0.24, 6, true), fm(0xd8372e, 0.4)));
    for (let i = 0; i < 50; i++) { const p = bane.getPointAt(i / 50); mesh(new THREE.CylinderGeometry(0.1, 0.1, p.y, 6), fm(0xffffff, 0.6), p.x, p.y / 2, p.z, sc); }
    const vogn = new THREE.Group(); sc.add(vogn); T.vogn = vogn; [0, 1, 2, 3].forEach(i => { mesh(avrundetBoks(1.1, 0.6, 1.0, 0.15, 2), fm([0xffc93c, 0x1e88e5, 0x2e7d32, 0xff7043][i], 0.45), 0, 0.35, -i * 1.25, vogn); });
    // karusellen i midten
    const kar = new THREE.Group(); kar.position.set(0, 0, -2); sc.add(kar); T.karusell = kar; T.hester = [];
    mesh(new THREE.CylinderGeometry(5, 5, 0.4, 32), fm(0xfff6e3, 0.6), 0, 0.3, 0, kar); mesh(new THREE.ConeGeometry(5.6, 2.4, 24), fm(0xd8372e, 0.5), 0, 5.5, 0, kar);
    mesh(new THREE.CylinderGeometry(0.45, 0.45, 4.8, 12), fm(0xffc93c, 0.3), 0, 2.7, 0, kar); mesh(new THREE.SphereGeometry(0.4, 12, 8), lys(0xffe14d), 0, 6.9, 0, kar);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, x = Math.cos(a) * 3.7, z = Math.sin(a) * 3.7; mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.4, 6), fm(0xffc93c, 0.3), x, 2.6, z, kar);
      const hest = new THREE.Group(); hest.position.set(x, 1.4, z); hest.rotation.y = -a; kar.add(hest); const f = [0xffffff, 0xffb3d1, 0xb3e5fc, 0xfff59d][i % 4];
      mesh(avrundetBoks(0.5, 0.5, 1.2, 0.15, 2), fm(f, 0.5), 0, 0, 0, hest); mesh(avrundetBoks(0.35, 0.6, 0.4, 0.1, 2), fm(f, 0.5), 0, 0.35, 0.6, hest); T.hester.push(hest);
      mesh(new THREE.SphereGeometry(0.15, 8, 6), lys(0xffe14d), Math.cos(a) * 5.4, 4.4, Math.sin(a) * 5.4, kar); }
    // frittfallstårnet
    const ff = new THREE.Group(); ff.position.set(24, 0, 12); sc.add(ff);
    mesh(new THREE.CylinderGeometry(0.9, 1.2, 26, 12), fm(0x8e24aa, 0.5), 0, 13, 0, ff); mesh(new THREE.ConeGeometry(1.4, 2.4, 12), lys(0xffe14d, 0.6), 0, 27.2, 0, ff);
    for (let i = 0; i < 12; i++) mesh(new THREE.SphereGeometry(0.16, 8, 6), lys([0xff4fd8, 0x00e5ff][i % 2]), Math.cos(i) * 0.95, 2 + i * 2, Math.sin(i) * 0.95, ff);
    const sete = new THREE.Group(); ff.add(sete); T.ffSete = sete; mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.6, 16, 1, true), fm(0xffc93c, 0.4), 0, 0, 0, sete);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; mesh(avrundetBoks(0.7, 0.9, 0.6, 0.1, 1), fm(FARGER[i % 6], 0.5), Math.cos(a) * 2.6, -0.2, Math.sin(a) * 2.6, sete).rotation.y = -a; }
    T.ff = {fase: 0, t: 0, y: 1.5}; sete.position.y = 1.5;
    // radiobilbanen
    const rb = new THREE.Group(); rb.position.set(-2, 0, -24); sc.add(rb); T.rb = rb;
    mesh(new THREE.BoxGeometry(18, 0.3, 11), fm(0x37474f, 0.6), 0, 0.15, 0, rb);
    [[0, 5.6, 18, 0.4], [0, -5.6, 18, 0.4], [9.1, 0, 0.4, 11.6], [-9.1, 0, 0.4, 11.6]].forEach(([x, z, w, d]) => mesh(new THREE.BoxGeometry(w, 0.8, d), fm(0xffc93c, 0.5), x, 0.5, z, rb));
    [[-9, -5.6], [9, -5.6], [-9, 5.6], [9, 5.6]].forEach(([x, z]) => mesh(new THREE.CylinderGeometry(0.15, 0.15, 4, 6), fm(0xffffff, 0.5), x, 2.2, z, rb));
    T.biler = []; for (let i = 0; i < 7; i++) { const b = new THREE.Group(); rb.add(b); mesh(avrundetBoks(1.4, 0.55, 1.9, 0.3, 3), fm(FARGER[i % 6], 0.35), 0, 0.6, 0, b); mesh(new THREE.TorusGeometry(0.85, 0.12, 6, 20), fm(0x222222, 0.8), 0, 0.42, 0, b).rotation.x = Math.PI / 2;
      mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.4, 4), fm(0x9e9e9e, 0.5), 0, 2.4, -0.6, b);
      const a = Math.random() * Math.PI * 2; T.biler.push({g: b, x: -6 + (i % 4) * 4, z: -3 + Math.floor(i / 4) * 5, vx: Math.cos(a) * 3, vz: Math.sin(a) * 3, spiller: i === 0}); }
    // boder med spill
    T.ballBod = bod(sc, 13, 22, '🎯 Ballkast', 0xd8372e); T.andeBod = bod(sc, -13, 22, '🦆 Andefiske', 0x1e88e5); T.ringBod = bod(sc, -26, 10, '💍 Ringkast', 0x2e7d32);
    bod(sc, 27, -2, '🍭 Sukkerspinn', 0xff6fa8); bod(sc, -28, -4, '🌭 Pølser', 0xffa726);
    // Ballkast: seks bokser i pyramide
    const boksM = [fm(0xd8372e, 0.4), fm(0x1e88e5, 0.4), fm(0xffc93c, 0.4)];
    T.bokser = []; T.boksStart = []; [[0, -0.66], [0, 0], [0, 0.66], [1, -0.33], [1, 0.33], [2, 0]].forEach(([rad, x], i) => {
      const m = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.6, 14), boksM[i % 3], 0, 0, 0, T.ballBod); const p = new THREE.Vector3(x * 0.9, 1.42 + rad * 0.6, -0.1); m.position.copy(p); T.boksStart.push(p.clone()); T.bokser.push({m, v: null}); });
    T.ball = mesh(new THREE.SphereGeometry(0.18, 12, 10), fm(0xffffff, 0.4), 0, -5, 0, sc);
    // Andefiske: et rundt basseng der endene flyter rundt
    const bass = new THREE.Group(); bass.position.set(0, 1.12, 0.1); T.andeBod.add(bass); T.basseng = bass;
    mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.08, 32), std({color: SRGB(0x29b6f6), roughness: 0.15, emissive: SRGB(0x0a4a7a), emissiveIntensity: 0.4}), 0, 0, 0, bass);
    T.ender = []; for (let i = 0; i < 9; i++) { const e = new THREE.Group(); bass.add(e); mesh(new THREE.SphereGeometry(0.22, 12, 8), fm(0xffe14d, 0.5), 0, 0.15, 0, e).scale.set(1, 0.8, 1.25);
      mesh(new THREE.SphereGeometry(0.13, 10, 8), fm(0xffe14d, 0.5), 0, 0.37, 0.15, e); mesh(new THREE.ConeGeometry(0.06, 0.14, 6), fm(0xff7043, 0.5), 0, 0.35, 0.3, e).rotation.x = Math.PI / 2;
      T.ender.push({g: e, a: i / 9 * Math.PI * 2, r: 0.8 + (i % 3) * 0.3, fanget: 0, stjerne: i % 4 === 1}); }
    // Ringkast: ni flasker
    T.flasker = []; for (let i = 0; i < 9; i++) { const f = new THREE.Group(); f.position.set(-0.9 + (i % 3) * 0.9, 1.12, -0.5 + Math.floor(i / 3) * 0.45); T.ringBod.add(f);
      mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.5, 10), fm([0x2e7d32, 0x1e88e5, 0x8e24aa][i % 3], 0.2), 0, 0.25, 0, f); mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.3, 8), fm([0x2e7d32, 0x1e88e5, 0x8e24aa][i % 3], 0.2), 0, 0.65, 0, f);
      T.flasker.push({g: f, ring: null}); }
    T.ring = mesh(new THREE.TorusGeometry(0.17, 0.035, 8, 20), fm(0xff4fd8, 0.4), 0, -5, 0, sc); T.ring.rotation.x = Math.PI / 2; T.ringer = [];
    // lyslenker og lyktestolper rundt plassen
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, b = (k + 1) / 10 * Math.PI * 2, r = R_PLASS - 1; for (let i = 0; i <= 12; i++) { const u = i / 12, ang = a + (b - a) * u;
      mesh(new THREE.SphereGeometry(0.14, 6, 5), lys([0xffe14d, 0xff4fd8, 0x00e5ff][(i + k) % 3]), Math.cos(ang) * r, 4.6 - Math.sin(u * Math.PI) * 0.9, Math.sin(ang) * r, sc); }
      mesh(new THREE.CylinderGeometry(0.13, 0.13, 4.8, 6), fm(0x5d4037, 0.8), Math.cos(a) * r, 2.4, Math.sin(a) * r, sc); mesh(new THREE.SphereGeometry(0.35, 10, 8), lys(0xfff2b3, 0.8), Math.cos(a) * r, 5, Math.sin(a) * r, sc); }
    // fyrverkeri
    T.fyr = []; for (let i = 0; i < 4; i++) { const g = new THREE.BufferGeometry(), n = 90, p = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
      const pts = new THREE.Points(g, new THREE.PointsMaterial({color: [0xff4fd8, 0xffe14d, 0x00e5ff, 0x76ff03][i], size: 0.7, transparent: true, opacity: 0, fog: false})); sc.add(pts);
      const dir = []; for (let j = 0; j < n; j++) { const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u); dir.push(new THREE.Vector3(s * Math.cos(th), u, s * Math.sin(th)).multiplyScalar(0.8 + Math.random() * 0.4)); }
      T.fyr.push({pts, dir, t: 1 + i * 1.7, midt: new THREE.Vector3((Math.random() - 0.5) * 60, 30, -40)}); }
    T.scene = sc; T.kam = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 400);
  }
  function lagUI() { if (document.getElementById('tivoliUI')) return;
    const d = document.createElement('div'); d.id = 'tivoliUI'; d.setAttribute('role', 'toolbar'); d.setAttribute('aria-label', 'Tivoliet');
    d.innerHTML = [['hjul', '🎡 Pariserhjul'], ['bane', '🎢 Berg-og-dal'], ['fall', '🗼 Frittfall'], ['radio', '🚗 Radiobiler'], ['ball', '🎯 Ballkast'], ['and', '🦆 Andefiske'], ['ring', '💍 Ringkast'], ['rundt', '👀 Se rundt']]
      .map(([m, t]) => `<button class="knapp lys" type="button" data-t="${m}">${t}</button>`).join('') + '<button class="knapp gronn" type="button" data-t="hjem">🏡 Kjør hjem</button>';
    document.body.appendChild(d);
    const info = document.createElement('div'); info.id = 'tivoliInfo'; info.setAttribute('aria-live', 'polite'); document.body.appendChild(info);
    d.addEventListener('click', e => { const k = e.target.closest('button'); if (!k) return; const m = k.dataset.t; if (m === 'hjem') { reisHjem(); return; } settModus(m); });
    ['pointerdown', 'mousedown', 'touchstart', 'click'].forEach(ev => { d.addEventListener(ev, e => e.stopPropagation()); info.addEventListener(ev, e => e.stopPropagation()); });
    const lerret = renderer.domElement;
    lerret.addEventListener('pointerdown', e => { if (!T.aktiv) return; T.dra = {x: e.clientX, y: e.clientY, v: T.vinkel, flytt: 0}; T.peker = {x: e.clientX, y: e.clientY}; });
    lerret.addEventListener('pointermove', e => { if (!T.aktiv) return; if (T.dra) { const dx = e.clientX - T.dra.x; T.dra.flytt = Math.max(T.dra.flytt, Math.abs(dx) + Math.abs(e.clientY - T.dra.y)); if (T.modus === 'rundt') T.vinkel = T.dra.v - dx * 0.006; T.peker = {x: e.clientX, y: e.clientY}; } });
    lerret.addEventListener('pointerup', e => { if (!T.aktiv || !T.dra) return; const kort = T.dra.flytt < 12; T.dra = null; T.peker = null; if (kort) klikk(e.clientX, e.clientY); });
    addEventListener('keydown', e => { if (!T.aktiv || T.modus !== 'radio') return; if (e.key === 'ArrowLeft') T.styr = -1; if (e.key === 'ArrowRight') T.styr = 1; });
    addEventListener('keyup', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') T.styr = 0; });
  }
  function info(t) { const i = document.getElementById('tivoliInfo'); if (i) { i.textContent = t || ''; i.classList.toggle('vis', !!t); } }
  function settModus(m) { T.modus = m; T.t = 0; T.styr = 0;
    document.querySelectorAll('#tivoliUI [data-t]').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === m ? 'true' : 'false'));
    if (m === 'ball') nyBallRunde(); else if (m === 'and') nyAndeRunde(); else if (m === 'ring') nyRingRunde();
    else if (m === 'hjul') info('🎡 Du sitter i pariserhjulet. Se hvor høyt det er!'); else if (m === 'bane') info('🎢 Hold deg fast!');
    else if (m === 'fall') { T.ff.fase = 0; T.ff.t = 0; info('🗼 Nå heises du opp… helt til toppen!'); }
    else if (m === 'radio') info('🚗 Du kjører den røde bilen. Hold fingeren på skjermen der du vil kjøre!');
    else info('Dra for å se deg rundt. Velg noe å gjøre nederst.'); }
  const _r = new THREE.Raycaster(), _v = new THREE.Vector2(), _p = new THREE.Vector3();
  function straale(x, y) { _v.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); _r.setFromCamera(_v, T.kam); return _r; }
  function treffPlan(bod, x, y, dybde, hoyde) { const r = straale(x, y); bod.updateMatrixWorld(true);
    const plan = hoyde !== undefined ? new THREE.Plane(new THREE.Vector3(0, 1, 0), -bod.localToWorld(new THREE.Vector3(0, hoyde, 0)).y)
      : new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 0, 1).applyQuaternion(bod.quaternion), bod.localToWorld(new THREE.Vector3(0, 0, dybde)));
    return r.ray.intersectPlane(plan, new THREE.Vector3()); }
  function klikk(x, y) { if (T.modus === 'ball') kastBall(x, y); else if (T.modus === 'and') fiskAnd(x, y); else if (T.modus === 'ring') kastRing(x, y); }
  // Ballkast
  function nyBallRunde() { T.baller = 3; T.treff = 0; T.bokser.forEach((b, i) => { b.v = null; b.m.position.copy(T.boksStart[i]); b.m.rotation.set(0, 0, 0); b.m.visible = true; }); T.ball.position.y = -5; T.kast = null;
    info('🎯 Trykk på boksene for å kaste. Du har 3 baller.'); }
  function kastBall(x, y) { if (T.kast) return; if (T.baller <= 0) { nyBallRunde(); return; }
    const p = treffPlan(T.ballBod, x, y, -0.1); if (!p) return;
    T.kast = {t: 0, fra: T.kam.position.clone().add(new THREE.Vector3(0, -0.6, 0)), til: p}; T.baller--; }
  function oppdaterBall(dt) { const k = T.kast; if (k) { k.t += dt / 0.45; const u = Math.min(1, k.t);
      T.ball.position.copy(k.fra).lerp(k.til, u); T.ball.position.y += Math.sin(u * Math.PI) * 0.9;
      if (u >= 1) { T.kast = null; const lokal = T.ballBod.worldToLocal(k.til.clone()); let n = 0;
        T.bokser.forEach(b => { if (b.v) return; if (b.m.position.distanceTo(lokal) < 0.75) { b.v = new THREE.Vector3((Math.random() - 0.5) * 2, 2.5, -2.5); n++; } });
        T.bokser.forEach((b, i) => { if (b.v) return; const p = T.boksStart[i]; if (p.y > 1.5 && !T.bokser.some((c, j) => !c.v && j !== i && Math.abs(T.boksStart[j].y - (p.y - 0.6)) < 0.01 && Math.abs(T.boksStart[j].x - p.x) < 0.5)) { b.v = new THREE.Vector3((Math.random() - 0.5), 0.5, -1.5); n++; } });
        T.treff += n; const alle = T.bokser.every(b => b.v);
        if (alle) { info('🎉 ALLE NED! Du er kjempeflink! Trykk for en ny runde.'); T.baller = 0; fest(T.ballBod); }
        else if (T.baller <= 0) info(`Du traff ${T.treff} av 6. Trykk for en ny runde!`); else info(n ? `💥 Treff! ${T.baller} ${T.baller === 1 ? 'ball' : 'baller'} igjen.` : `Bom! ${T.baller} ${T.baller === 1 ? 'ball' : 'baller'} igjen.`); } }
    T.bokser.forEach(b => { if (!b.v) return; b.v.y -= 9.8 * dt; b.m.position.addScaledVector(b.v, dt); b.m.rotation.x += dt * 6; if (b.m.position.y < -1) b.m.visible = false; }); }
  // Andefiske
  function nyAndeRunde() { T.fangst = 0; T.stang = 5; T.ender.forEach(e => { e.fanget = 0; e.g.visible = true; }); info('🦆 Trykk på en and for å fiske den opp. Finner du en med ⭐ under? Du har 5 forsøk.'); }
  function fiskAnd(x, y) { if (T.stang <= 0) { nyAndeRunde(); return; } const r = straale(x, y); const hit = r.intersectObjects(T.ender.filter(e => !e.fanget).map(e => e.g), true)[0];
    T.stang--; if (!hit) { info(`Bom! ${T.stang} forsøk igjen.`); return; }
    const e = T.ender.find(q => q.g === hit.object.parent || q.g === hit.object); if (!e) return; e.fanget = 0.001; T.fangst++;
    if (e.stjerne) { info('⭐ STJERNEANDA! Du fant en av de sjeldne endene! 🎉'); fest(T.andeBod); }
    else info(T.stang > 0 ? `🦆 Fanget! ${T.stang} forsøk igjen.` : `Du fikk ${T.fangst} ender. Trykk for en ny runde!`); }
  function oppdaterEnder(dt, tid) { T.ender.forEach((e, i) => { if (e.fanget) { e.fanget += dt; e.g.position.y = e.fanget * 3; e.g.rotation.y += dt * 8; if (e.fanget > 0.8) e.g.visible = false; return; }
    const a = e.a + tid * (0.3 + (i % 3) * 0.08); e.g.position.set(Math.cos(a) * e.r, Math.sin(tid * 3 + i) * 0.03, Math.sin(a) * e.r); e.g.rotation.y = -a; }); }
  // Ringkast
  function nyRingRunde() { T.ringIgjen = 5; T.ringTreff = 0; T.ringer.forEach(r => r.parent && r.parent.remove(r)); T.ringer = []; T.flasker.forEach(f => { f.ring = null; }); T.ringKast = null;
    info('💍 Trykk på en flaske for å kaste ringen. Du har 5 ringer.'); }
  function kastRing(x, y) { if (T.ringKast) return; if (T.ringIgjen <= 0) { nyRingRunde(); return; }
    const p = treffPlan(T.ringBod, x, y, 0, 1.9); if (!p) return; p.x += (Math.random() - 0.5) * 0.25; p.z += (Math.random() - 0.5) * 0.25;
    T.ringKast = {t: 0, fra: T.kam.position.clone().add(new THREE.Vector3(0, -0.6, 0)), til: p}; T.ringIgjen--; T.ring.visible = true; }
  function oppdaterRing(dt) { const k = T.ringKast; if (!k) return; k.t += dt / 0.6; const u = Math.min(1, k.t);
    T.ring.position.copy(k.fra).lerp(k.til, u); T.ring.position.y += Math.sin(u * Math.PI) * 1.2; T.ring.rotation.z += dt * 12;
    if (u < 1) return; T.ringKast = null; T.ring.position.y = -5; const lokal = T.ringBod.worldToLocal(k.til.clone());
    const f = T.flasker.find(q => !q.ring && Math.hypot(q.g.position.x - lokal.x, q.g.position.z - lokal.z) < 0.2);
    const r = mesh(new THREE.TorusGeometry(0.17, 0.035, 8, 20), fm(0xff4fd8, 0.4), 0, 0, 0, T.ringBod); r.rotation.x = Math.PI / 2; T.ringer.push(r);
    if (f) { f.ring = r; r.position.set(f.g.position.x, f.g.position.y + 0.3, f.g.position.z); T.ringTreff++; info(T.ringTreff >= 3 ? '🎉 Tre ringer på flaskene! Du er en mester!' : `💍 Ringen satt! ${T.ringIgjen} ringer igjen.`); if (T.ringTreff === 3) fest(T.ringBod); }
    else { r.position.set(lokal.x, 1.13, lokal.z); info(T.ringIgjen > 0 ? `Nesten! ${T.ringIgjen} ringer igjen.` : `Du fikk ${T.ringTreff} ringer på. Trykk for en ny runde!`); } }
  // Frittfall
  function oppdaterFall(dt) { const f = T.ff, s = T.ffSete; f.t += dt;
    if (f.fase === 0) { s.position.y = Math.min(24, s.position.y + dt * 3.2); if (s.position.y >= 24) { f.fase = 1; f.t = 0; if (T.modus === 'fall') info('😮 Helt på toppen… 3… 2… 1…'); } }
    else if (f.fase === 1) { if (f.t > 2.2) { f.fase = 2; f.t = 0; f.v = 0; if (T.modus === 'fall') info('😱 AAAAAH!'); } }
    else if (f.fase === 2) { f.v += 22 * dt; s.position.y -= f.v * dt; if (s.position.y <= 2.5) { s.position.y = 2.5; f.fase = 3; f.t = 0; } }
    else if (f.fase === 3) { s.position.y = Math.max(1.5, s.position.y - dt * 0.8); if (f.t > 3) { f.fase = 0; f.t = 0; if (T.modus === 'fall') info('🗼 En gang til! Nå heises du opp…'); } } }
  // Radiobiler
  function oppdaterBiler(dt) { const B = T.biler;
    const sp = B[0]; if (T.modus === 'radio') { let mal = null; if (T.peker) { const p = straale(T.peker.x, T.peker.y).ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.3), new THREE.Vector3()); if (p) mal = T.rb.worldToLocal(p); }
      const fart = Math.hypot(sp.vx, sp.vz) || 1; let a = Math.atan2(sp.vx, sp.vz);
      if (mal) { const mA = Math.atan2(mal.x - sp.x, mal.z - sp.z); let d = mA - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; a += Math.max(-3 * dt, Math.min(3 * dt, d)); }
      else if (T.styr) a -= T.styr * 2.5 * dt;
      const ny = Math.min(5, fart + dt * 3); sp.vx = Math.sin(a) * ny; sp.vz = Math.cos(a) * ny; }
    B.forEach(b => { b.x += b.vx * dt; b.z += b.vz * dt; if (Math.abs(b.x) > 8.1) { b.x = Math.sign(b.x) * 8.1; b.vx *= -1; } if (Math.abs(b.z) > 4.6) { b.z = Math.sign(b.z) * 4.6; b.vz *= -1; } });
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
      if (d < 1.8 && d > 0.01) { const nx = dx / d, nz = dz / d, o = (1.8 - d) / 2; a.x -= nx * o; a.z -= nz * o; b.x += nx * o; b.z += nz * o; [a.vx, b.vx] = [b.vx, a.vx]; [a.vz, b.vz] = [b.vz, a.vz];
        if ((a.spiller || b.spiller) && T.modus === 'radio') { T.dunk = (T.dunk || 0) + 1; info(`💥 DUNK! ${T.dunk} ${T.dunk === 1 ? 'dunk' : 'dunk'} så langt!`); } } }
    B.forEach(b => { b.g.position.set(b.x, 0, b.z); b.g.rotation.y = Math.atan2(b.vx, b.vz); }); }
  // Fyrverkeri og feiring
  function fest(o) { const f = T.fyr[0]; if (o) { o.updateMatrixWorld(true); f.midt.copy(o.localToWorld(new THREE.Vector3(0, 9, 0))); } f.t = 0; f.tvang = true; }
  function oppdaterFyr(dt) { if (RO) { T.fyr.forEach(f => { f.pts.visible = false; }); return; } T.fyr.forEach((f, i) => { f.t += dt; if (f.t > 2.6 + i * 0.4) { f.t = 0; if (!f.tvang) f.midt.set((Math.random() - 0.5) * 60, 26 + Math.random() * 14, -30 - Math.random() * 30); f.tvang = false; }
    const u = f.t / 2.2, p = f.pts.geometry.attributes.position; for (let j = 0; j < f.dir.length; j++) { const d = f.dir[j], r = 7 * (1 - Math.pow(1 - Math.min(u, 1), 3)); p.setXYZ(j, f.midt.x + d.x * r, f.midt.y + d.y * r - u * u * 3, f.midt.z + d.z * r); }
    p.needsUpdate = true; f.pts.material.opacity = Math.max(0, 1 - u); }); }
  function visTivoli(paa) {
    if (paa) { if (!T.scene) lagTivoliScene(); lagUI(); T.aktiv = true; T.kjorer = false; sperr(false); document.body.classList.add('iTivoli');
      if (T.robot) { T.scene.add(T.robot); T.robot.position.set(2.5, 0, R_PLASS - 3); T.robot.rotation.y = Math.PI; robotSpill('Wave'); }
      lukkHandling(); settModus('rundt'); melding('🎡 Velkommen til Tivoliet!', 2600); const kh = document.querySelector('#tivoliUI [data-t="hjem"]'); if (kh) kh.scrollIntoView({inline: 'start', block: 'nearest'}); }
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
    const bu = (tid * 0.05) % 1; T.vogn.position.copy(T.bane.getPointAt(bu)); T.vogn.lookAt(T.bane.getPointAt((bu + 0.004) % 1));
    T.skyer.forEach((g, i) => { g.position.x += dt * (0.6 + i % 3 * 0.2); if (g.position.x > 150) g.position.x = -150; });
    oppdaterBall(dt); oppdaterEnder(dt, tid); oppdaterRing(dt); oppdaterFall(dt); oppdaterBiler(dt); oppdaterFyr(dt);
    const k = T.kam; k.aspect = innerWidth / innerHeight; k.updateProjectionMatrix(); const smal = innerWidth / innerHeight < 1;
    const foran = (bod, y, d, ly = 1.5) => { bod.updateMatrixWorld(true); k.position.lerp(bod.localToWorld(_m.set(0, y, d + (smal ? 2.5 : 0))), Math.min(1, dt * 4)); k.lookAt(bod.localToWorld(_f.set(0, ly, 0))); };
    if (RO && (T.modus === 'hjul' || T.modus === 'bane' || T.modus === 'fall')) { const m = {hjul: [-20, 12, -14], bane: [20, 6, -14], fall: [24, 12, 12]}[T.modus]; k.position.set(m[0] + 22, 14, m[2] + 26); k.lookAt(m[0], m[1], m[2]); }
    else if (T.modus === 'hjul') { T.gondoler[0].getWorldPosition(_m); k.position.copy(_m).add(new THREE.Vector3(0, -0.6, 2.2)); k.lookAt(0, 4, 18); }
    else if (T.modus === 'bane') { const u = (tid * 0.05) % 1; k.position.copy(T.bane.getPointAt(u)).add(new THREE.Vector3(0, 1.4, 0)); _f.copy(T.bane.getPointAt((u + 0.02) % 1)); _f.y += 1.0; k.lookAt(_f); }
    else if (T.modus === 'fall') { T.ffSete.getWorldPosition(_m); k.position.set(_m.x - 3.2, _m.y + 0.8, _m.z + 0.5); k.lookAt(_m.x - 30, _m.y * 0.35, _m.z + 18); }
    else if (T.modus === 'radio') { const b = T.biler[0], w = T.rb.localToWorld(_m.set(b.x, 0, b.z)); const bak = _f.set(-b.vx, 0, -b.vz).normalize().multiplyScalar(6);
      k.position.lerp(new THREE.Vector3(w.x + bak.x * 0.9, 3.6, w.z + bak.z * 0.9), Math.min(1, dt * 3)); k.lookAt(w.x - bak.x * 0.4, 0.6, w.z - bak.z * 0.4); }
    else if (T.modus === 'ball') foran(T.ballBod, 2.2, 6.5);
    else if (T.modus === 'and') foran(T.andeBod, 4.6, 3.6, 1.0);
    else if (T.modus === 'ring') foran(T.ringBod, 3.6, 4.6);
    else { T.vinkel += dt * 0.03; k.position.set(Math.sin(T.vinkel) * 52, 22, Math.cos(T.vinkel) * 52); k.lookAt(0, 4, 0); }
    renderer.render(T.scene, k); return true;
  };
  window.tivoliAktiv = () => T.aktiv || T.kjorer;
  try { if (typeof s !== 'undefined' && s && typeof ting !== 'undefined') window.tivoliPlasser(); } catch (e) { console.warn('tivoliPlasser', e); }   /* 0.45.3 (QA 9.12): plasserAlt kjørte før denne fila var lastet */
})();
