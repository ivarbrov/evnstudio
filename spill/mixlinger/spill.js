/* Mixlinger – EVN Studio. Evens idé (13.11.2026, tatt opp igjen 11.12.2026).
   Velg en startmixling, utforsk den tette skogen, kjemp i sanntid med 2 trekk,
   fang svake ville Mixlinger og klekk egg. Fjell rundt kanten viser hvor verden slutter. */
'use strict';
(function () {
if (window.PL_INGEN_WEBGL) return;
const VERSJON = window.PL_VERSJON || '0.23.0';
const TESTMODUS = new URLSearchParams(location.search).has('test');
const NOKKEL = TESTMODUS ? 'mixlinger-test-v1' : 'mixlinger-v1';
const $ = id => document.getElementById(id);
const TOUCH = matchMedia('(pointer: coarse)').matches;
const MAKS_LIV = 5, VERDEN = 170, LEIR = 11, MAKS_LAG = 3, MAKS_EGG = 3, EGG_METER = 120;

/* ---------- Mixling-artene ---------- */
/* element: ild slår plante og is, plante slår vann, vann slår ild, lyn slår vann, is slår plante, mørke slår lyn (0.6: lyn, is og mørke) */
const EL = {
  ild: {ikon: '🔥', farge: 0xff7a1a, navn: 'ild', knapp: 'linear-gradient(#ff9a3d,#e0451c)'},
  vann: {ikon: '💧', farge: 0x3fa9ff, navn: 'vann', knapp: 'linear-gradient(#5cc8ff,#1f6fd1)'},
  plante: {ikon: '🌿', farge: 0x5fd35f, navn: 'plante', knapp: 'linear-gradient(#8be36f,#2f9a2f)'},
  lyn: {ikon: '⚡', farge: 0xffe14d, navn: 'lyn', knapp: 'linear-gradient(#fff07a,#e0b01c)'},
  is: {ikon: '❄️', farge: 0x9fe8ff, navn: 'is', knapp: 'linear-gradient(#d8f6ff,#5cb8e0)'},
  morke: {ikon: '🌑', farge: 0x9a6cff, navn: 'mørke', knapp: 'linear-gradient(#8a6cff,#3a2380)'},
  lys: {ikon: '✨', farge: 0xfff2a0, navn: 'lys', knapp: 'linear-gradient(#fffbe0,#f0c84a)'}
};
const STERK = {ild: ['plante', 'is'], plante: ['vann'], vann: ['ild'], lyn: ['vann'], is: ['plante'], morke: ['lyn', 'lys'], lys: ['morke']};
/* sjeldenhet: vanlig, sjelden, supersjelden, legendarisk (vekt i egg og kraftbonus) */
const SJELDEN = {sjelden: {navn: '⭐ Sjelden', vekt: 6, bonus: 6}, super: {navn: '🌟 Supersjelden', vekt: 3, bonus: 10}, legende: {navn: '👑 Legendarisk', vekt: 2, bonus: 15}, mytisk: {navn: '✨ Mytisk', vekt: 0, bonus: 25}};
const ARTER = {
  froggnist: {navn: 'Froggnist', ikon: '🐸', el: 'ild', start: true, t: ['Ildhopp', 'Flammetunge'],
    kropp: {form: 'frosk', farge: 0xff5a1f, farge2: 0xffd23f, b: 0.95, h: 0.5, l: 0.85, ben: 0.12, hode: 0.85, pigger: 4, horn: 1, flammer: 1}},
  bobblopus: {navn: 'Bobblopus', ikon: '🐙', el: 'vann', start: true, t: ['Bobleslag', 'Vannstråle'],
    kropp: {form: 'blekk', farge: 0x4f8dff, farge2: 0x8fc4ff, b: 1.0, h: 1.0, l: 1.0, ben: 0.3, hode: 0.8, pigger: 3}},
  kvistbamse: {navn: 'Kvistbamse', ikon: '🐻', el: 'plante', start: true, t: ['Kvistklem', 'Bladvirvel'],
    kropp: {form: 'bjorn', farge: 0x7a5030, farge2: 0x5fd35f, b: 1.0, h: 0.9, l: 1.2, ben: 0.4, hode: 0.8, kvister: true, pigger: 4}},
  gnistmus: {navn: 'Gnistmus', ikon: '🐭', el: 'ild', t: ['Gnistbitt', 'Glødkule'],
    kropp: {form: 'mus', farge: 0xffa53a, farge2: 0xff5a1a, b: 0.5, h: 0.45, l: 0.75, ben: 0.15, hode: 0.6, pigger: 3, flammer: 1}},
  glodrev: {navn: 'Glødrev', ikon: '🦊', el: 'ild', t: ['Flammehale', 'Askesky'],
    kropp: {form: 'rev', farge: 0xe0461f, farge2: 0x2a1a14, b: 0.5, h: 0.5, l: 1.05, ben: 0.4, hode: 0.6, horn: 1, flammer: 1, pigger: 2}},
  pyttand: {navn: 'Pyttand', ikon: '🦆', el: 'vann', t: ['Plask', 'Pyttbombe'],
    kropp: {form: 'and', farge: 0x7fd4e8, farge2: 0x3f8fb8, b: 0.7, h: 0.65, l: 0.8, ben: 0.25, hode: 0.55, vinger: 1, pigger: 2}},
  regnsnegl: {navn: 'Regnsnegl', ikon: '🐌', el: 'vann', t: ['Slimskli', 'Regnsky'],
    kropp: {form: 'snegl', farge: 0x8fd6e0, farge2: 0x2f6fa0, b: 0.55, h: 0.4, l: 1.2, ben: 0, hode: 0.55, pigger: 3}},
  mosegris: {navn: 'Mosegris', ikon: '🐷', el: 'plante', t: ['Mosetakling', 'Frøspytt'],
    kropp: {form: 'gris', farge: 0xf2a6b4, farge2: 0x5fa83a, b: 0.85, h: 0.7, l: 1.15, ben: 0.3, hode: 0.65, tenner: 1, pigger: 4}},
  sopphare: {navn: 'Sopphare', ikon: '🐰', el: 'plante', t: ['Sopphopp', 'Sporesky'],
    kropp: {form: 'hare', farge: 0xf0e6d0, farge2: 0xd9362a, b: 0.5, h: 0.55, l: 0.75, ben: 0.25, hode: 0.6, sopp: true}},
  /* bare fra egg */
  krystallkatt: {sj: 'sjelden', navn: 'Krystallkatt', ikon: '🐱', el: 'vann', egg: true, t: ['Krystallklo', 'Isregn'],
    kropp: {form: 'katt', farge: 0xbfe8ff, farge2: 0x7a5cff, b: 0.55, h: 0.5, l: 1.0, ben: 0.4, hode: 0.6, pigger: 4, vinger: 1}},
  solugle: {sj: 'sjelden', navn: 'Solugle', ikon: '🦉', el: 'ild', egg: true, t: ['Solvinge', 'Stjerneskudd'],
    kropp: {form: 'ugle', farge: 0xffc83f, farge2: 0xff7a1a, b: 0.75, h: 0.9, l: 0.7, ben: 0.2, hode: 0.75, vinger: 1, flammer: 1}},
  blomsterhjort: {sj: 'sjelden', navn: 'Blomsterhjort', ikon: '🦌', el: 'plante', egg: true, t: ['Gevirstøt', 'Blomsterregn'],
    kropp: {form: 'hjort', farge: 0xc98a55, farge2: 0xffb3d9, b: 0.6, h: 0.6, l: 1.3, ben: 0.9, hals: 0.45, hode: 0.5, horn: 2}},
  /* 0.6 (Even 11.12): nye og sjeldne */
  tordenulv: {navn: 'Tordenulv', ikon: '🐺', el: 'lyn', egg: true, sj: 'super', t: ['Lynbitt', 'Tordenbrøl'],
    kropp: {form: 'ulv', farge: 0x2a2a35, farge2: 0xffe14d, b: 0.6, h: 0.6, l: 1.2, ben: 0.5, hode: 0.62, pigger: 5, flammer: 1}},
  skyggeflaggermus: {navn: 'Skyggeflaggermus', ikon: '🦇', el: 'morke', egg: true, sj: 'super', t: ['Skyggebitt', 'Usynlig angrep'],
    kropp: {form: 'flaggermus', farge: 0x3a2a55, farge2: 0x8a5cff, b: 0.55, h: 0.5, l: 0.55, ben: 0.1, hode: 0.6, vinger: 1}},
  krystalldrage: {navn: 'Krystalldrage', ikon: '🐉', el: 'is', egg: true, sj: 'legende', t: ['Krystallklo', 'Frostpust'],
    kropp: {form: 'drage', farge: 0x8fd8f0, farge2: 0x5a7cff, b: 0.75, h: 0.65, l: 1.4, ben: 0.45, hode: 0.62, horn: 1, pigger: 6, vinger: 1}},
  lynekorn: {navn: 'Lynekorn', ikon: '🐿️', el: 'lyn', t: ['Lynhopp', 'Gnistnøtt'],
    kropp: {form: 'mus', buskhale: true, farge: 0xd9822f, farge2: 0xffe14d, b: 0.45, h: 0.45, l: 0.7, ben: 0.18, hode: 0.55, pigger: 3}},
  ispingvin: {navn: 'Ispingvin', ikon: '🐧', el: 'is', t: ['Isskli', 'Snøball'],
    kropp: {form: 'pingvin', farge: 0x23283a, farge2: 0x7fd4f0, b: 0.65, h: 0.85, l: 0.6, ben: 0.15, hode: 0.6, vinger: 1, pigger: 3}},
  /* 0.7 (Even 11.12: «gorilla og sånne er drit kule», valgte Lavagorilla, men de andre er også kule) */
  lavagorilla: {navn: 'Lavagorilla', ikon: '🦍', el: 'ild', egg: true, sj: 'super', t: ['Lavaneve', 'Vulkanslag'],
    kropp: {form: 'gorilla', farge: 0x1d1a20, farge2: 0xff5a1a, ansikt: 0x3a3238, b: 1.05, h: 0.95, l: 0.9, ben: 0.3, hode: 0.62, striper: 1, flammer: 1, pigger: 3}},
  /* 0.9 (Even 11.12: julekart) */
  glimtrein: {jul: true, navn: 'Glimtrein', ikon: '🦌', el: 'is', t: ['Gevirstøt', 'Nordlys'],
    kropp: {form: 'hjort', farge: 0x8a5a35, farge2: 0xffffff, b: 0.65, h: 0.62, l: 1.3, ben: 0.85, hals: 0.42, hode: 0.52, horn: 2, nese: 0xff2a2a, lue: 1, skjerf: 0xd92a2a}},
  pepperkakemus: {jul: true, navn: 'Pepperkakemus', ikon: '🍪', el: 'ild', t: ['Kakesmell', 'Ingefærild'],
    kropp: {form: 'mus', farge: 0xb5651d, farge2: 0xffffff, b: 0.55, h: 0.5, l: 0.75, ben: 0.18, hode: 0.62, striper: 1, lue: 1}},
  snobamse: {jul: true, navn: 'Snøbamse', ikon: '⛄', el: 'is', t: ['Snøklem', 'Snøskred'],
    kropp: {form: 'bjorn', farge: 0xf4f8ff, farge2: 0x9fd8ff, b: 1.0, h: 0.9, l: 1.15, ben: 0.4, hode: 0.8, pigger: 4, skjerf: 0x2aa84a, lue: 1}},
  nissepingvin: {jul: true, navn: 'Nissepingvin', ikon: '🐧', el: 'is', t: ['Gavekast', 'Isskli'],
    kropp: {form: 'pingvin', farge: 0x23283a, farge2: 0xd92a2a, b: 0.65, h: 0.85, l: 0.6, ben: 0.15, hode: 0.6, vinger: 1, lue: 1}},
  pepperkaketiger: {jul: true, sj: 'super', navn: 'Pepperkaketiger', ikon: '🐅', el: 'ild', t: ['Kakeklo', 'Ingefærbrøl'],
    kropp: {form: 'katt', farge: 0xb5651d, farge2: 0xffffff, b: 0.72, h: 0.62, l: 1.35, ben: 0.45, hode: 0.68, tigerstriper: 1, lue: 1, skjerf: 0x2aa84a}},
  stjerneugle: {jul: true, navn: 'Stjerneugle', ikon: '⭐', el: 'lyn', t: ['Stjerneskudd', 'Juleglans'],
    kropp: {form: 'ugle', farge: 0xffe14d, farge2: 0xd92a2a, b: 0.75, h: 0.9, l: 0.7, ben: 0.2, hode: 0.75, vinger: 1, skjerf: 0xd92a2a, lue: 1}},
  /* 0.14 (Even 11.12: en engel og en demon, egne figurer) */
  lyslove: {navn: 'Lysløve', ikon: '🦁', el: 'lys', egg: true, sj: 'legende', t: ['Lysbrøl', 'Himmelstråle'],
    kropp: {form: 'love', farge: 0xfff4e2, farge2: 0xffc83a, b: 0.8, h: 0.72, l: 1.4, ben: 0.5, hode: 0.68, hatt0: 'glorie'}},
  demonlove: {navn: 'Demonløve', ikon: '🦁', el: 'morke', egg: true, sj: 'legende', t: ['Skyggebrøl', 'Demonflamme'],
    kropp: {form: 'love', farge: 0x231c26, farge2: 0xc81e1e, b: 0.8, h: 0.72, l: 1.4, ben: 0.5, hode: 0.68, hatt0: 'demon', flammer: 1, pigger: 4}},
  /* 0.10 (Even 11.12: gruve-biom bak steinraset) */
  krystallmus: {navn: 'Krystallmus', ikon: '💎', el: 'is', t: ['Krystallbitt', 'Glitterskudd'],
    kropp: {form: 'mus', farge: 0x7a7f92, farge2: 0x9fe8ff, b: 0.55, h: 0.5, l: 0.8, ben: 0.18, hode: 0.62, pigger: 6}},
  junglekong: {navn: 'Junglekong', ikon: '🦍', el: 'plante', t: ['Junglebrøl', 'Lianepisk'],
    kropp: {form: 'gorilla', farge: 0x3b3a2c, farge2: 0x5fd35f, ansikt: 0x6a5a48, b: 1.0, h: 0.9, l: 0.85, ben: 0.3, hode: 0.6, blader: 1}},
  tordenbrol: {navn: 'Tordenbrøl', ikon: '🦍', el: 'lyn', egg: true, sj: 'sjelden', t: ['Tordenslag', 'Lynbrøl'],
    kropp: {form: 'gorilla', farge: 0x55596a, farge2: 0xffe14d, ansikt: 0x2c2e38, b: 1.0, h: 0.9, l: 0.85, ben: 0.3, hode: 0.6, striper: 1, pigger: 4}},
  /* 0.15 (Even 11.12: tre nye dyr, ett må være en hai) */
  bolgehai: {navn: 'Bølgehai', ikon: '🦈', el: 'vann', t: ['Haibitt', 'Bølgeslag'],
    kropp: {form: 'hai', farge: 0x3d6f9e, farge2: 0xeef4f8, b: 0.7, h: 0.6, l: 1.5, ben: 0.22, hode: 0.72}},
  skyggekatt: {navn: 'Skyggekatt', ikon: '🐈‍⬛', el: 'morke', egg: true, sj: 'sjelden', t: ['Skyggeklo', 'Mørkesprang'],
    kropp: {form: 'katt', farge: 0x2a2238, farge2: 0xa06aff, b: 0.6, h: 0.55, l: 1.15, ben: 0.42, hode: 0.62, pigger: 3, flammer: 1}},
  glodhjort: {navn: 'Glødhjort', ikon: '🦌', el: 'ild', t: ['Glødgevir', 'Askestorm'],
    kropp: {form: 'hjort', farge: 0x8a3a1f, farge2: 0xffa020, b: 0.6, h: 0.6, l: 1.3, ben: 0.9, hals: 0.45, hode: 0.5, horn: 2, flammer: 1}},
  /* 0.16 (Even 12.12: oni-figurer, japansk stil, egne design; ville bare i Japan, og fra egg) */
  hioni: {navn: 'Hi-oni', ikon: '👹', el: 'ild', sj: 'super', t: ['Køllesmell', 'Ildbrøl'],
    kropp: {rosa: 1, form: 'gorilla', oni: 1, farge: 0xd8332a, farge2: 0x231c1c, ansikt: 0xf0705a, b: 1.0, h: 0.95, l: 0.85, ben: 0.38, hode: 0.62, horn: 1, tenner: 1, flammer: 1}},
  korioni: {navn: 'Kōri-oni', ikon: '👹', el: 'is', sj: 'super', t: ['Iskølle', 'Frostbrøl'],
    kropp: {rosa: 1, form: 'gorilla', oni: 1, farge: 0x3a78d8, farge2: 0xeaf6ff, ansikt: 0x7fb0f0, b: 1.0, h: 0.95, l: 0.85, ben: 0.38, hode: 0.62, horn: 1, tenner: 1, pigger: 3}},
  kaminarioni: {navn: 'Kaminari-oni', ikon: '👹', el: 'lyn', sj: 'legende', t: ['Tordenkølle', 'Lynregn'],
    kropp: {rosa: 1, form: 'gorilla', oni: 1, farge: 0x2f8a4a, farge2: 0xffe14d, ansikt: 0x6fc07a, b: 1.1, h: 1.0, l: 0.9, ben: 0.4, hode: 0.64, horn: 1, tenner: 1, striper: 1}},
  /* 0.18 (Even 12.12: sjelden Mixling som bare kommer under «admin abuse» – én i hver server). Utseendet velger Even. */
  regnbuedrage: {navn: 'Regnbuedrage', ikon: '🌈', el: 'lys', sj: 'mytisk', abuse: true, t: ['Regnbuepust', 'Stjernestorm'],
    kropp: {form: 'drage', farge: 0xff5ab4, farge2: 0x3ad8ff, b: 0.85, h: 0.72, l: 1.6, ben: 0.5, hode: 0.68, horn: 2, pigger: 7, vinger: 1, flammer: 1, rosa: 1}},
  /* 0.22 (Even 12.12: eventyret – den slemme Mixling-kongen er sjefsbossen; kan ikke fanges) */
  mixlingkonge: {navn: 'Mixling-kongen', ikon: '👑', el: 'morke', sjef: true, t: ['Kongeslag', 'Skyggestorm'],
    kropp: {form: 'gorilla', farge: 0x2a1a3a, farge2: 0x9a3aff, ansikt: 0x6a4a8a, b: 1.1, h: 1.0, l: 0.9, ben: 0.4, hode: 0.66, horn: 1, tenner: 1, pigger: 5, flammer: 1, kappe: 0xb01a2a, hatt0: 'krone'}},
  megakonge: {navn: 'Mega-kongen', ikon: '👑', el: 'morke', sjef: true, t: ['Megaslag', 'Kongestorm'],
    kropp: {form: 'gorilla', farge: 0x14101e, farge2: 0xff3aa0, ansikt: 0x4a2a5a, b: 1.15, h: 1.05, l: 0.95, ben: 0.42, hode: 0.68, horn: 1, tenner: 1, pigger: 7, flammer: 1, kappe: 0x1a1a1a, hatt0: 'krone', rosa: 1, rustning: 1}},
  /* 0.21 (Even 12.12: «vi må ha flere dyr», litt overalt) */
  skyggeugle: {navn: 'Skyggeugle', ikon: '🦉', el: 'morke', t: ['Nattvinge', 'Skyggeskrik'],
    kropp: {form: 'ugle', farge: 0x3a3050, farge2: 0x9a5cff, b: 0.72, h: 0.85, l: 0.68, ben: 0.2, hode: 0.72, vinger: 1, pigger: 2}},
  frostrev: {navn: 'Frostrev', ikon: '🦊', el: 'is', t: ['Frostbitt', 'Snøvirvel'],
    kropp: {form: 'rev', farge: 0xeaf4fa, farge2: 0x5fb8f0, b: 0.5, h: 0.5, l: 1.05, ben: 0.4, hode: 0.6, pigger: 3}},
  pigghare: {navn: 'Pigghare', ikon: '🐰', el: 'plante', t: ['Pigghopp', 'Tornregn'],
    kropp: {form: 'hare', farge: 0x9a7a52, farge2: 0x5fd35f, b: 0.5, h: 0.55, l: 0.75, ben: 0.25, hode: 0.6, pigger: 5}},
  jungeltiger: {navn: 'Jungeltiger', ikon: '🐅', el: 'ild', sj: 'sjelden', t: ['Tigerklo', 'Flammesprang'],
    kropp: {form: 'katt', farge: 0xf08a1a, farge2: 0x1a1414, b: 0.72, h: 0.62, l: 1.35, ben: 0.45, hode: 0.68, tigerstriper: 1, flammer: 1}},
  froskekonge: {navn: 'Froskekonge', ikon: '🐸', el: 'plante', t: ['Kongehopp', 'Liljeslag'],
    kropp: {form: 'frosk', farge: 0x3aa83a, farge2: 0xffd23f, b: 0.9, h: 0.5, l: 0.85, ben: 0.12, hode: 0.85, hatt0: 'krone'}},
  lynpapegoye: {navn: 'Lynpapegøye', ikon: '🦜', el: 'lyn', t: ['Lynnebb', 'Tordenskrik'],
    kropp: {form: 'and', farge: 0xe8321e, farge2: 0x2a7ad9, b: 0.62, h: 0.62, l: 0.75, ben: 0.25, hode: 0.55, vinger: 1, pigger: 3}},
  grottebjorn: {navn: 'Grottebjørn', ikon: '🐻', el: 'morke', t: ['Grotteklem', 'Steinras'],
    kropp: {form: 'bjorn', farge: 0x55505a, farge2: 0x9fe8ff, b: 1.05, h: 0.92, l: 1.2, ben: 0.4, hode: 0.8, pigger: 6}},
  lavafrosk: {navn: 'Lavafrosk', ikon: '🐸', el: 'ild', sj: 'sjelden', t: ['Lavahopp', 'Magmaspytt'],
    kropp: {form: 'frosk', farge: 0x2a1a1a, farge2: 0xff5a1a, b: 0.9, h: 0.5, l: 0.85, ben: 0.12, hode: 0.85, flammer: 1, pigger: 4}},
  krystallflaggermus: {navn: 'Krystallflaggermus', ikon: '🦇', el: 'is', t: ['Krystallbitt', 'Ekkoskrik'],
    kropp: {form: 'flaggermus', farge: 0x6a7a92, farge2: 0x9fe8ff, b: 0.55, h: 0.5, l: 0.55, ben: 0.1, hode: 0.6, vinger: 1, pigger: 3}},
  /* 0.17 (Even 12.12: «flere dyr, mange» i Japan, bare oni-er) */
  mizuoni: {navn: 'Mizu-oni', ikon: '👹', el: 'vann', t: ['Bølgekølle', 'Fossesmell'],
    kropp: {rosa: 1, form: 'gorilla', oni: 1, farge: 0x2aa6b8, farge2: 0x103a5a, ansikt: 0x7fd6e0, b: 0.95, h: 0.9, l: 0.82, ben: 0.36, hode: 0.6, horn: 1, tenner: 1, pigger: 3}},
  moorioni: {navn: 'Mori-oni', ikon: '👹', el: 'plante', t: ['Rotkølle', 'Bladstorm'],
    kropp: {rosa: 1, form: 'gorilla', oni: 1, farge: 0x7a5232, farge2: 0x5fd35f, ansikt: 0xb08a62, b: 1.05, h: 0.95, l: 0.85, ben: 0.38, hode: 0.62, horn: 1, tenner: 1, blader: 1}},
  kageoni: {navn: 'Kage-oni', ikon: '👹', el: 'morke', sj: 'sjelden', t: ['Skyggekølle', 'Mørkebrøl'],
    kropp: {rosa: 1, form: 'gorilla', oni: 1, farge: 0x3a2a55, farge2: 0x9a5cff, ansikt: 0x6a5a88, b: 1.0, h: 0.95, l: 0.85, ben: 0.38, hode: 0.62, horn: 1, tenner: 1, flammer: 1}},
  hikarioni: {navn: 'Hikari-oni', ikon: '👹', el: 'lys', sj: 'legende', t: ['Gullkølle', 'Solstråle'],
    kropp: {rosa: 1, form: 'gorilla', oni: 1, farge: 0xf4ecd8, farge2: 0xffc83a, ansikt: 0xffe6b0, b: 1.1, h: 1.0, l: 0.9, ben: 0.4, hode: 0.64, horn: 1, tenner: 1, hatt0: 'glorie'}},
  chibioni: {navn: 'Chibi-oni', ikon: '👺', el: 'ild', t: ['Minikølle', 'Gnistsprett'],
    kropp: {rosa: 1, form: 'gorilla', oni: 1, farge: 0xff6a3a, farge2: 0x2a1a14, ansikt: 0xffa080, b: 0.6, h: 0.55, l: 0.5, ben: 0.22, hode: 0.62, horn: 1, tenner: 1}},
  kitsuneoni: {navn: 'Kitsune-oni', ikon: '🦊', el: 'ild', sj: 'sjelden', t: ['Revild', 'Ni-hale-flamme'],
    kropp: {rosa: 1, form: 'rev', farge: 0xf4f0ea, farge2: 0xd8321e, b: 0.5, h: 0.5, l: 1.05, ben: 0.4, hode: 0.6, horn: 1, tenner: 1, flammer: 1}},
  nekooni: {navn: 'Neko-oni', ikon: '🐱', el: 'morke', t: ['Oniklo', 'Nattsprang'],
    kropp: {rosa: 1, form: 'katt', farge: 0x2a2238, farge2: 0xd8321e, b: 0.55, h: 0.5, l: 1.0, ben: 0.4, hode: 0.62, horn: 1, tenner: 1, pigger: 3}},
  okamioni: {navn: 'Ōkami-oni', ikon: '🐺', el: 'is', sj: 'super', t: ['Frostbitt', 'Månehyl'],
    kropp: {rosa: 1, form: 'ulv', farge: 0xdfe8f2, farge2: 0x3a78d8, b: 0.65, h: 0.62, l: 1.25, ben: 0.5, hode: 0.64, horn: 1, tenner: 1, pigger: 5}},
  tatsuoni: {navn: 'Tatsu-oni', ikon: '🐉', el: 'vann', sj: 'legende', t: ['Dragebølge', 'Tyfon'],
    kropp: {rosa: 1, form: 'drage', farge: 0xd8321e, farge2: 0xffc83a, b: 0.75, h: 0.65, l: 1.5, ben: 0.45, hode: 0.62, horn: 2, tenner: 1, pigger: 7, vinger: 1}},
  /* 0.23 (Even 12.12: eventyret del 2) – de nest beste bor bak porten, de aller beste i Demonverdenen. Kommer ikke fra egg. */
  solfonix: {navn: 'Solfønix', ikon: '🦅', el: 'lys', sj: 'super', port: true, t: ['Solvinge', 'Fønixflamme'],
    kropp: {form: 'ugle', farge: 0xffb02a, farge2: 0xff4a1a, b: 0.8, h: 0.95, l: 0.75, ben: 0.22, hode: 0.72, vinger: 1, flammer: 1, pigger: 4, hatt0: 'glorie'}},
  stormdrage: {navn: 'Stormdrage', ikon: '🐉', el: 'lyn', sj: 'super', port: true, t: ['Stormklo', 'Lynorkan'],
    kropp: {form: 'drage', farge: 0x2a3a6a, farge2: 0xffe14d, b: 0.8, h: 0.7, l: 1.55, ben: 0.48, hode: 0.64, horn: 2, pigger: 7, vinger: 1, striper: 1}},
  krystallove: {navn: 'Krystalløve', ikon: '🦁', el: 'is', sj: 'super', port: true, t: ['Krystallbrøl', 'Isstorm'],
    kropp: {form: 'love', farge: 0xdff4ff, farge2: 0x5fb8f0, b: 0.82, h: 0.74, l: 1.4, ben: 0.5, hode: 0.68, pigger: 5}},
  gulltiger: {navn: 'Gulltiger', ikon: '🐅', el: 'lys', sj: 'super', port: true, t: ['Gullklo', 'Stjernesprang'],
    kropp: {form: 'katt', farge: 0xffd23f, farge2: 0x7a3a10, b: 0.75, h: 0.65, l: 1.4, ben: 0.46, hode: 0.68, tigerstriper: 1, pigger: 3}},
  tornekjempe: {navn: 'Tornekjempe', ikon: '🦍', el: 'plante', sj: 'super', port: true, t: ['Torneslag', 'Røttestorm'],
    kropp: {form: 'gorilla', farge: 0x2a5a22, farge2: 0xb0ff5a, ansikt: 0x5a7a42, b: 1.1, h: 1.0, l: 0.9, ben: 0.32, hode: 0.62, pigger: 7, blader: 1, horn: 1}},
  bolgekonge: {navn: 'Bølgekonge', ikon: '🦈', el: 'vann', sj: 'super', port: true, t: ['Kongebitt', 'Tsunami'],
    kropp: {form: 'hai', farge: 0x1a4a8a, farge2: 0x9fe8ff, b: 0.78, h: 0.66, l: 1.7, ben: 0.24, hode: 0.76, pigger: 5, hatt0: 'krone'}},
  avgrunnshai: {navn: 'Avgrunnshai', ikon: '🦈', el: 'morke', sj: 'legende', dyp: true, t: ['Avgrunnsbitt', 'Mørkebølge'],
    kropp: {form: 'hai', farge: 0x1a1424, farge2: 0xff2a4a, b: 0.85, h: 0.72, l: 1.8, ben: 0.26, hode: 0.8, pigger: 7, flammer: 1, horn: 1}},
  demondrage: {navn: 'Demondrage', ikon: '🐉', el: 'morke', sj: 'legende', dyp: true, t: ['Demonklo', 'Helvetesild'],
    kropp: {form: 'drage', farge: 0x2a0a14, farge2: 0xff3a1a, b: 0.9, h: 0.78, l: 1.7, ben: 0.52, hode: 0.7, horn: 2, tenner: 1, pigger: 8, vinger: 1, flammer: 1, hatt0: 'demon'}},
  flammedemon: {navn: 'Flammedemon', ikon: '👿', el: 'ild', sj: 'legende', dyp: true, t: ['Demonslag', 'Ildstorm'],
    kropp: {form: 'gorilla', farge: 0x3a0a0a, farge2: 0xff6a1a, ansikt: 0x8a1a1a, b: 1.15, h: 1.05, l: 0.95, ben: 0.36, hode: 0.66, horn: 1, tenner: 1, pigger: 6, flammer: 1, striper: 1}},
  skyggekraken: {navn: 'Skyggekraken', ikon: '🐙', el: 'morke', sj: 'legende', dyp: true, t: ['Tentakkelslag', 'Blekkstorm'],
    kropp: {form: 'blekk', farge: 0x3a1a4a, farge2: 0xff3aa0, b: 1.15, h: 1.1, l: 1.1, ben: 0.36, hode: 0.9, pigger: 6, horn: 1, tenner: 1}},
  magmaulv: {navn: 'Magmaulv', ikon: '🐺', el: 'ild', sj: 'legende', dyp: true, t: ['Magmabitt', 'Vulkanhyl'],
    kropp: {form: 'ulv', farge: 0x1a1414, farge2: 0xff4a0a, b: 0.7, h: 0.66, l: 1.35, ben: 0.52, hode: 0.66, horn: 1, tenner: 1, pigger: 7, flammer: 1}},
  /* 0.23: Vulkanen og Ørkenen */
  askebjorn: {navn: 'Askebjørn', ikon: '🐻', el: 'ild', t: ['Askeklem', 'Glødstøt'],
    kropp: {form: 'bjorn', farge: 0x3a3436, farge2: 0xff6a1a, b: 1.0, h: 0.9, l: 1.15, ben: 0.4, hode: 0.78, pigger: 5, flammer: 1}},
  glodgris: {navn: 'Glødgris', ikon: '🐗', el: 'ild', t: ['Glødtakling', 'Røykstøt'],
    kropp: {form: 'gris', farge: 0x8a3a2a, farge2: 0xffa020, b: 0.85, h: 0.7, l: 1.15, ben: 0.3, hode: 0.65, tenner: 1, pigger: 4, flammer: 1}},
  lavadrage: {navn: 'Lavadrage', ikon: '🐲', el: 'ild', sj: 'sjelden', t: ['Lavaklo', 'Magmapust'],
    kropp: {form: 'drage', farge: 0x2a1a1a, farge2: 0xff5a1a, b: 0.78, h: 0.66, l: 1.45, ben: 0.46, hode: 0.62, horn: 2, pigger: 6, vinger: 1, flammer: 1}},
  ildflaggermus: {navn: 'Ildflaggermus', ikon: '🦇', el: 'ild', t: ['Glødbitt', 'Flammeskrik'],
    kropp: {form: 'flaggermus', farge: 0x4a1a14, farge2: 0xff8a1a, b: 0.55, h: 0.5, l: 0.55, ben: 0.1, hode: 0.6, vinger: 1, flammer: 1}},
  sandhai: {navn: 'Sandhai', ikon: '🦈', el: 'ild', t: ['Sandbitt', 'Ørkenstorm'],
    kropp: {form: 'hai', farge: 0xd8b070, farge2: 0x8a5a2a, b: 0.7, h: 0.6, l: 1.5, ben: 0.22, hode: 0.72, pigger: 3}},
  kaktusbjorn: {navn: 'Kaktusbjørn', ikon: '🌵', el: 'plante', t: ['Piggklem', 'Kaktusskudd'],
    kropp: {form: 'bjorn', farge: 0x3f8a3a, farge2: 0xffe08a, b: 1.0, h: 0.95, l: 1.1, ben: 0.4, hode: 0.78, pigger: 9}},
  orkenrev: {navn: 'Ørkenrev', ikon: '🦊', el: 'lyn', t: ['Sandsprang', 'Gnistøre'],
    kropp: {form: 'rev', farge: 0xf0d090, farge2: 0xffe14d, b: 0.48, h: 0.48, l: 1.0, ben: 0.42, hode: 0.62, horn: 1, pigger: 2}},
  solkatt: {navn: 'Solkatt', ikon: '🐈', el: 'lys', sj: 'sjelden', t: ['Solklo', 'Hetebølge'],
    kropp: {form: 'katt', farge: 0xffe8b0, farge2: 0xffa020, b: 0.58, h: 0.52, l: 1.05, ben: 0.42, hode: 0.62, pigger: 3, hatt0: 'glorie'}},
  sandhare: {navn: 'Sandhare', ikon: '🐰', el: 'lyn', t: ['Sandhopp', 'Lynører'],
    kropp: {form: 'hare', farge: 0xe8c890, farge2: 0xffe14d, b: 0.5, h: 0.55, l: 0.75, ben: 0.25, hode: 0.6, pigger: 2}}
};
/* eggtrekning med vekter: vanlige 8, sjeldne 6, supersjeldne 3, legendariske 2 (ca. 2 %) */
const EGGVEKT = Object.keys(ARTER).filter(k => !ARTER[k].start && !ARTER[k].jul && !ARTER[k].abuse && !ARTER[k].sjef && !ARTER[k].port && !ARTER[k].dyp).map(k => [k, ARTER[k].sj ? SJELDEN[ARTER[k].sj].vekt : 8]);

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
/* Steder på jordkloden (Even 11.12: jordklode-skilt i leiren der du trykker for å reise videre) */
const HATTER_NAVN = ['nisse', 'glorie', 'demon', 'krone', 'cowboy', 'caps', 'floss'];
const STEDER = {
  skog: {navn: 'Skogen', ikon: '🌲', apen: true, himmel: 0x6f9a86, bakke: ['#467a30', 85], gran: 0.65, palme: 0, lov: [0x1f4a1c, 0x6fae48], frø: 0,
    ville: ['gnistmus', 'glodrev', 'pyttand', 'regnsnegl', 'mosegris', 'sopphare', 'lynekorn', 'ispingvin', 'junglekong', 'glodhjort', 'skyggeugle', 'frostrev', 'pigghare'], passTil: 'gruve'},
  jungel: {navn: 'Jungelen', ikon: '🌴', apen: true, himmel: 0x7aa872, bakke: ['#3d7a22', 100], gran: 0, palme: 0.45, lov: [0x145a1e, 0x86d24a], frø: 777,
    ville: ['junglekong', 'junglekong', 'junglekong', 'bolgehai', 'bolgehai', 'jungeltiger', 'froskekonge', 'froskekonge', 'lynpapegoye', 'lynpapegoye', 'mosegris', 'pyttand', 'regnsnegl', 'lynekorn', 'glodrev'], boss: {art: 'lavagorilla', x: 85, z: 85, niva: 25, liv: 700}},
  jul: {navn: 'Julelandet', ikon: '🎄', apen: true, himmel: 0xb8c8dc, bakke: ['#e6edf3', 205, 80, 18], gran: 1, palme: 0, lov: [0x1f4a1c, 0x6fae48], frø: 1225, antall: 1150,
    granF: [0x175a2c, 0xf4f8fa], jul: true, mengde: {busk: 200, stein: 140, sopp: 0, bregne: 0, gress: 0}, buskF: [0x9fb0b8, 0xf4f8fa],
    fjell: [0x8a919c, 0xc8d0da, 0xeef3f7], snogrense: 0.25,
    ville: ['glimtrein', 'pepperkakemus', 'snobamse', 'nissepingvin', 'stjerneugle']},
  gruve: {navn: 'Gruva', ikon: '⛏️', apen: true, himmel: 0x1c1a22, bakke: ['#4a4038', 25, 14, 12], gran: 0, palme: 0, stalagmitt: true, lov: [0x1f4a1c, 0x6fae48], frø: 4242, antall: 1300,
    mengde: {busk: 0, stein: 700, sopp: 0, bregne: 0, gress: 0}, fjell: [0x3a3634, 0x5a5450, 0x2a2624], snogrense: 9, lys: 0.55, krystaller: true, takenFog: [14, 52],
    ville: ['krystallmus', 'krystallmus', 'grottebjorn', 'grottebjorn', 'lavafrosk', 'krystallflaggermus', 'krystallflaggermus', 'gnistmus', 'lynekorn', 'glodrev'], passTil: 'skog'},
  /* 0.16 (Even 12.12: «lage en japan verden me oni og sån») – kirsebærtrær, røde porter, pagode og steinlykter */
  japan: {navn: 'Japan', ikon: '⛩️', apen: true, himmel: 0xf2d6e2, bakke: ['#f0a8c8', 330, 72, 70], gran: 0, palme: 0, lov: [0xff78b0, 0xffe4f0], frø: 8080, antall: 1700,
    mengde: {busk: 260, stein: 300, sopp: 0, bregne: 0, gress: 0}, buskF: [0xd8588e, 0xffb8d6], fjell: [0x8a7a86, 0xb8a6b4, 0xd890b4], snogrense: 0.5, japan: true,
    ville: ['hioni', 'hioni', 'korioni', 'korioni', 'mizuoni', 'mizuoni', 'moorioni', 'moorioni', 'chibioni', 'chibioni', 'chibioni', 'nekooni', 'nekooni', 'kitsuneoni', 'kageoni', 'okamioni', 'kaminarioni', 'hikarioni', 'tatsuoni']},
  /* 0.22 (Even 12.12: eventyret) – Mixling-kongens slott */
  slott: {navn: 'Kongeslottet', ikon: '🏰', apen: true, himmel: 0x5a4a6e, bakke: ['#4a4a3a', 70, 22, 18], gran: 0.85, palme: 0, lov: [0x2a2a3a, 0x5a4a6a], frø: 6060, antall: 1400,
    granF: [0x1a2a22, 0x3a4a44], mengde: {busk: 260, stein: 420, sopp: 120, bregne: 300, gress: 1200}, buskF: [0x2a2a30, 0x4a4a55], fjell: [0x3a3440, 0x5a5468, 0x2a2430], snogrense: 0.7, lys: 0.75, takenFog: [18, 62],
    ville: ['skyggeugle', 'skyggeugle', 'grottebjorn', 'kageoni', 'tordenulv', 'skyggeflaggermus', 'nekooni'],
    boss: {art: 'mixlingkonge', x: 0, z: -95, niva: 30, liv: 900, konge: true, navn: 'Mixling-kongen', ikon: '👑', farge: 0x9a3aff, skilt: '👑 Kongens borg'}},
  /* 0.23 (Even 12.12: eventyret del 2) – bak porten bor de nest beste Mixlingene, og der er det dype havet du dykker ned i */
  porten: {navn: 'Bak porten', ikon: '🚪', apen: false, himmel: 0x8a6ab8, bakke: ['#6a4aa8', 265, 30, 45], gran: 0.35, palme: 0, lov: [0x7a3ad8, 0xffb8ff], frø: 7070, antall: 1500,
    granF: [0x2a1a5a, 0x9a7aff], mengde: {busk: 300, stein: 260, sopp: 160, bregne: 400, gress: 1800}, buskF: [0x5a2aa8, 0xd08aff], fjell: [0x4a3a6a, 0x8a7ab0, 0x3a2a5a], snogrense: 0.6,
    porten: true, krystaller: true, krystallF: [0xffd23f, 0xffb8ff, 0x9fe8ff, 0xffffff], nivaBonus: 8, hilsen: '🚪 Du gikk gjennom porten! Her bor de nest beste Mixlingene. Finn det dype havet 🌊 for å dykke enda lenger ned...',
    ville: ['solfonix', 'stormdrage', 'krystallove', 'gulltiger', 'tornekjempe', 'bolgekonge', 'tordenulv', 'krystalldrage', 'lyslove']},
  /* Demonverdenen langt under det dype havet (Even 12.12): de aller beste Mixlingene, og de er ekstra sterke her */
  demon: {navn: 'Demonverdenen', ikon: '😈', apen: false, himmel: 0x1a0a22, bakke: ['#2a1426', 320, 10, 35], gran: 0, palme: 0, stalagmitt: true, tare: true, lov: [0x1f4a1c, 0x6fae48], frø: 6666, antall: 1100,
    mengde: {busk: 0, stein: 500, sopp: 0, bregne: 0, gress: 0}, fjell: [0x2a1a2a, 0x4a2a3a, 0x1a0a14], snogrense: 9, lys: 0.5, takenFog: [12, 48], krystaller: true, krystallF: [0xff2a4a, 0xff6a1a, 0xb02aff, 0xff3aa0],
    demon: true, bobler: true, nivaBonus: 20,
    hilsen: '😈 Velkommen til Demonverdenen, langt under havet! Her er Mixlingene EKSTRA sterke. Ta med de sterkeste! 💪', ville: ['avgrunnshai', 'avgrunnshai', 'demondrage', 'flammedemon', 'flammedemon', 'skyggekraken', 'skyggekraken', 'magmaulv', 'magmaulv', 'demonlove']},
  /* Mixling-landsbyen (Even 12.12): mange hus, kirke på en bakke, stier og et stort tre i midten. Her bor Mixlingene dine. */
  landsby: {navn: 'Mixling-landsbyen', ikon: '🏘️', apen: true, himmel: 0x8fc4e8, bakke: ['#5a9a3a', 90, 30, 40], gran: 0.5, palme: 0, lov: [0x2a6a22, 0x8ad25a], frø: 3131, antall: 900,
    mengde: {busk: 400, stein: 160, sopp: 200, bregne: 300, gress: 3000}, landsby: true, ville: []},
  orken: {navn: 'Ørkenen', ikon: '🏜️', apen: true, himmel: 0xf0d8a8, bakke: ['#e2c486', 40, 62, 55], gran: 0, palme: 0, stalagmitt: true, kaktus: true, lov: [0x1f4a1c, 0x6fae48], frø: 5151, antall: 650,
    mengde: {busk: 120, stein: 220, sopp: 0, bregne: 0, gress: 0}, buskF: [0x8a7a3a, 0xc8b060], fjell: [0xb08a5a, 0xe0c08a, 0x9a7a4a], snogrense: 9, orken: true,
    ville: ['sandhai', 'sandhai', 'kaktusbjorn', 'kaktusbjorn', 'orkenrev', 'orkenrev', 'solkatt', 'sandhare', 'sandhare', 'glodrev', 'gnistmus', 'lynekorn']},
  vulkan: {navn: 'Vulkanen', ikon: '🌋', apen: true, himmel: 0x5a3028, bakke: ['#3a2a26', 15, 14, 20], gran: 0, palme: 0, stalagmitt: true, lov: [0x1f4a1c, 0x6fae48], frø: 9191, antall: 800,
    mengde: {busk: 0, stein: 600, sopp: 0, bregne: 0, gress: 0}, fjell: [0x2a2224, 0x4a3a36, 0x1a1414], snogrense: 9, lys: 0.7, takenFog: [24, 100], vulkan: true, bobler: true, gnistF: 0xff8a2a,
    ville: ['askebjorn', 'askebjorn', 'glodgris', 'glodgris', 'lavadrage', 'ildflaggermus', 'ildflaggermus', 'lavafrosk', 'lavafrosk', 'gnistmus', 'glodhjort', 'glodrev']}
};
/* Julelandet er åpent i juletida (1. desember til 6. januar) og kommer tilbake hver jul. Jule-Mixlinger du har fanget, beholder du for alltid. */
const JULETID = (function () { const d = new Date(), m = d.getMonth(), dag = d.getDate(); return m === 11 || (m === 0 && dag <= 6); })();
STEDER.jul.apen = JULETID || TESTMODUS;
/* Pepperkakehuset (Even 11.12): én oppgave per dag i desember, premie på dag 24. Snilt: alle dager fram til i dag er åpne, så dager du gikk glipp av kan tas igjen, og ingenting går tapt. */
const DAG_I_DAG = (function () { const q = new URLSearchParams(location.search).get('dag'); if (TESTMODUS && q) return Math.max(0, Math.min(24, q | 0)); const d = new Date(); return d.getMonth() === 11 ? Math.min(24, d.getDate()) : d.getMonth() === 0 && d.getDate() <= 6 ? 24 : 0; })();
const OPPG = [['meter', 150, '🚶 Gå 150 meter'], ['fang', 1, '🎯 Fang 1 Mixling'], ['egg', 1, '🥚 Finn 1 egg'], ['svak', 2, '💫 Gjør 2 ville Mixlinger svake'], ['trekk', 25, '💥 Bruk trekk 25 ganger'], ['klekk', 1, '🐣 Klekk 1 egg']];
const oppgFor = dag => dag === 24 ? ['fang', 2, '🎄 Fang 2 jule-Mixlinger'] : OPPG[(dag - 1) % OPPG.length];
if (!s.tell || typeof s.tell !== 'object') s.tell = {};
if (!Array.isArray(s.hatter)) s.hatter = [];
s.hatter = s.hatter.filter(h => HATTER_NAVN.includes(h));
s.mix.forEach(m => { if (m.hatt && m.hatt !== 'ingen' && !s.hatter.includes(m.hatt)) delete m.hatt; });
if (!s.kal || typeof s.kal !== 'object') s.kal = {gjort: [], oppg: null};
if (!Array.isArray(s.kal.gjort)) s.kal.gjort = [];
STEDER.gruve.apen = !!s.gruveApen;
/* Eventyret: fase 0 = kongen venter, 1 = han eksploderte og bitene er spredt, 2 = alle biter funnet og han er tilbake sterkere, 3 = du har vunnet */
if (!s.konge || typeof s.konge !== 'object') s.konge = {fase: 0, biter: []};
if (!Array.isArray(s.konge.biter)) s.konge.biter = [];
STEDER.porten.apen = s.konge.fase >= 3;
STEDER.demon.apen = !!s.demonApen && s.konge.fase >= 3;
if (!STEDER[s.sted] || !STEDER[s.sted].apen) s.sted = 'skog';
const STED = STEDER[s.sted], VILLE = STED.ville;
let REIST = false; try { REIST = sessionStorage.getItem('mixlinger-reise') === '1'; sessionStorage.removeItem('mixlinger-reise'); } catch (e) {}
function lagre() { try { localStorage.setItem(NOKKEL, JSON.stringify(s)); } catch (e) {} }
const finnMix = id => s.mix.find(m => m.id === id);
const kraft = m => m.niva * 10 + (ARTER[m.art].sj ? SJELDEN[ARTER[m.art].sj].bonus : 0) + (ARTER[m.art].start ? 3 : 0);
const kraftTekst = m => `${ARTER[m.art].ikon} ⚡${kraft(m)}`;

/* ---------- Tilfeldig, men lik hver gang for verden ---------- */
let frø = 20261211 + STED.frø;
function rnd() { frø |= 0; frø = frø + 0x6D2B79F5 | 0; let t = Math.imul(frø ^ frø >>> 15, 1 | frø); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const tilf = Math.random;

/* ---------- Scene: mørk, tett skog ---------- */
const lerret = $('lerret');
const renderer = new THREE.WebGLRenderer({canvas: lerret, antialias: true});
renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color(STED.himmel); scene.fog = new THREE.Fog(STED.himmel, ...(STED.takenFog || [22, 70]));
const kamera = new THREE.PerspectiveCamera(50, 1, 0.1, 220);
scene.add(new THREE.HemisphereLight(0xd6f0e0, 0x2a3f1c, 0.55 * (STED.lys || 1)));
const sol = new THREE.DirectionalLight(0xfff0d0, 0.65 * (STED.lys || 1));
sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024);
Object.assign(sol.shadow.camera, {left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 90});
scene.add(sol, sol.target);
function storrelse() { const b = innerWidth, h = innerHeight; renderer.setSize(b, h, false); kamera.aspect = b / h; kamera.fov = b < h ? 62 : 50; kamera.updateProjectionMatrix(); }
addEventListener('resize', storrelse); storrelse();

const mat = (farge, ekstra) => new THREE.MeshLambertMaterial(Object.assign({color: farge}, ekstra || {}));
function boks(b, h, d, m) { const x = new THREE.Mesh(new THREE.BoxGeometry(b, h, d), m); x.castShadow = true; x.receiveShadow = true; return x; }

const bakkeTekstur = (function () {
  const c = document.createElement('canvas'); c.width = c.height = 256; const k = c.getContext('2d');
  k.fillStyle = STED.bakke[0]; k.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { const l = (STED.bakke[2] || 22) + rnd() * 22, h = STED.bakke[1] + rnd() * 30; k.fillStyle = `hsl(${h},${(STED.bakke[3] || 38) + rnd() * 20}%,${l}%)`; const x = rnd() * 256, y = rnd() * 256; k.fillRect(x, y, 1 + rnd() * 2, 2 + rnd() * 4); }
  for (let i = 0; i < 40; i++) { k.fillStyle = 'rgba(90,70,40,.18)'; k.beginPath(); k.arc(rnd() * 256, rnd() * 256, 4 + rnd() * 10, 0, 7); k.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(36, 36); return t;
})();
const bakke = new THREE.Mesh(new THREE.CircleGeometry(VERDEN + 40, 64), new THREE.MeshLambertMaterial({map: bakkeTekstur}));
bakke.rotation.x = -Math.PI / 2; bakke.receiveShadow = true; scene.add(bakke);
const hindre = [];

/* ---------- Naturlige former (Even 11.12: «realistisk, ikke firkantet») ----------
   Egne, enkle hjelpere i samme stil som Min Bondegård. Felles EVN-NATUR-modul finnes ikke ennå (bare plan). */
function hash3(x, y, z) { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); }
function vstoy(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf), l = (a, b, t) => a + (b - a) * t;
  return l(l(l(hash3(xi, yi, zi), hash3(xi + 1, yi, zi), u), l(hash3(xi, yi + 1, zi), hash3(xi + 1, yi + 1, zi), u), v),
           l(l(hash3(xi, yi, zi + 1), hash3(xi + 1, yi, zi + 1), u), l(hash3(xi, yi + 1, zi + 1), hash3(xi + 1, yi + 1, zi + 1), u), v), w);
}
const vcMat = new THREE.MeshLambertMaterial({vertexColors: true});
const vcFlat = new THREE.MeshLambertMaterial({vertexColors: true, flatShading: true});
/* farger etter høyde: fra mørk bunn til lys topp, med litt støy */
function farg(g, fra, til, ymin, ymax, stoy) {
  const p = g.attributes.position, a = new THREE.Color(fra), b = new THREE.Color(til), c = new THREE.Color(), f = [];
  for (let i = 0; i < p.count; i++) { const t = THREE.MathUtils.clamp((p.getY(i) - ymin) / (ymax - ymin), 0, 1); c.copy(a).lerp(b, t); c.multiplyScalar(1 + (vstoy(p.getX(i) * 3, p.getY(i) * 3, p.getZ(i) * 3) - 0.5) * (stoy || 0.25)); f.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(f, 3)); return g;
}
/* klump: kule med bulker (løvkrone, busk, stein) */
function klump(r, seg, amp, so, fl, frø0) {
  const g = new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = vstoy(v.x * so + frø0, v.y * so + 3.1, v.z * so + 7.7) - 0.5; v.multiplyScalar(1 + n * amp * 2); v.y *= fl; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}
/* gran: lag på lag med nedhengende, takkete skjørt */
function granGeo() {
  const lag = 6, pr = [new THREE.Vector2(0.001, -0.2)];
  for (let k = 0; k < lag; k++) { const y0 = k * 0.78, R = 1.8 - k * 0.27; pr.push(new THREE.Vector2(R * 0.55, y0 - 0.08), new THREE.Vector2(R, y0 - 0.18), new THREE.Vector2(R * 0.9, y0 - 0.1), new THREE.Vector2(R * 0.35, y0 + 0.5)); }
  pr.push(new THREE.Vector2(0.001, lag * 0.78 + 0.55));
  const g = new THREE.LatheGeometry(pr, 10), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.z, v.x), r = Math.hypot(v.x, v.z); const s = 1 + (vstoy(Math.cos(a) * 2, v.y * 1.4, Math.sin(a) * 2) - 0.5) * 0.4 + Math.abs(Math.sin(a * 5 + v.y * 3)) * 0.08; v.x *= s; v.z *= s; v.y -= r * r * 0.035; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals();
  const GF = STED.granF || [0x173d22, 0x4f8f45];
  const f = [], c = new THREE.Color(), mork = new THREE.Color(GF[0]), lys = new THREE.Color(GF[1]);
  for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getZ(i)), y = p.getY(i), Rk = 1.8 - Math.max(0, Math.floor((y + 0.2) / 0.78)) * 0.27; const rr = THREE.MathUtils.clamp(r / Rk, 0, 1); c.copy(mork).lerp(lys, STED.jul ? (rr > 0.93 ? 0.7 : rr * 0.15) : rr * rr * 0.8 + y / 5 * 0.25); f.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(f, 3));
  if (!STED.jul) return g;
  /* julelys: små lyspærer i fargerike rader rundt treet, og en stjerne på toppen */
  const u = g.toNonIndexed(), pos = Array.from(u.attributes.position.array), col = Array.from(u.attributes.color.array);
  const legg = (geo, farge) => { const q = geo.toNonIndexed().attributes.position, cc = new THREE.Color(farge); for (let i = 0; i < q.count; i++) { pos.push(q.getX(i), q.getY(i), q.getZ(i)); col.push(cc.r, cc.g, cc.b); } };
  const LF = [0xff3030, 0xffd23f, 0x3fa0ff, 0x50e060, 0xff7ad0];
  for (let k = 0; k < 5; k++) { const y0 = k * 0.78 - 0.12, R = (1.8 - k * 0.27) * 0.98;
    for (let j = 0; j < 7; j++) { const v = j / 7 * Math.PI * 2 + k * 0.6, pe = new THREE.SphereGeometry(0.11, 6, 4); pe.translate(Math.cos(v) * R, y0 - R * R * 0.035, Math.sin(v) * R); legg(pe, LF[(j + k) % 5]); } }
  const stjerne = new THREE.OctahedronGeometry(0.32, 0); stjerne.translate(0, 6 * 0.78 + 0.6, 0); legg(stjerne, 0xffe14d);
  const ut = new THREE.BufferGeometry(); ut.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ut.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); ut.computeVertexNormals(); return ut;
}
/* stamme som smalner av, med rotfot */
function stammeGeo(h, r) {
  const g = new THREE.CylinderGeometry(r * 0.55, r, h, 9, 4), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) + h / 2, t = y / h, fot = 1 + Math.max(0, 0.2 - t) * 2.5; p.setXYZ(i, p.getX(i) * fot + Math.sin(t * 2.4) * h * 0.03, y, p.getZ(i) * fot); }
  g.computeVertexNormals(); return farg(g, 0x3a2516, 0x6e4a2c, 0, h, 0.35);
}

/* samle deler [geometri, farge] til én geometri med fargede hjørner */
function samle(deler) {
  const pos = [], col = [], c = new THREE.Color();
  deler.forEach(([g, f]) => { const q = g.toNonIndexed().attributes.position, cf = q.count; c.set(f); for (let i = 0; i < cf; i++) { pos.push(q.getX(i), q.getY(i), q.getZ(i)); const n = 0.85 + vstoy(q.getX(i) * 3, q.getY(i) * 3, q.getZ(i) * 3) * 0.3; col.push(c.r * n, c.g * n, c.b * n); } });
  const ut = new THREE.BufferGeometry(); ut.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ut.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); ut.computeVertexNormals(); return ut;
}
/* kaktus i ørkenen: stamme med to armer og små blomster */
function kaktusGeo() {
  const G = 0x3f8a3a, d = [];
  const st = new THREE.CylinderGeometry(0.38, 0.42, 3.4, 10); st.translate(0, 1.7, 0); d.push([st, G]);
  const topp = new THREE.SphereGeometry(0.38, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2); topp.translate(0, 3.4, 0); d.push([topp, G]);
  [[1, 1.3, 0.9], [-1, 1.9, 0.7]].forEach(([sd, y, h]) => { const a = new THREE.CylinderGeometry(0.24, 0.24, 0.8, 8); a.rotateZ(Math.PI / 2); a.translate(sd * 0.6, y, 0); d.push([a, G]);
    const b = new THREE.CylinderGeometry(0.24, 0.26, h, 8); b.translate(sd * 0.95, y + h / 2 - 0.1, 0); d.push([b, G]);
    const c = new THREE.SphereGeometry(0.24, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2); c.translate(sd * 0.95, y + h - 0.1, 0); d.push([c, G]); });
  [[0, 3.75, 0, 0xff5a8a], [0.95, 2.25, 0, 0xffd23f]].forEach(([x, y, z, f]) => { const bl = new THREE.SphereGeometry(0.14, 6, 4); bl.translate(x, y, z); d.push([bl, f]); });
  return samle(d);
}
/* koraller og glødende tang i Demonverdenen */
function tareGeo() {
  const g = new THREE.ConeGeometry(0.45, 6.5, 7, 16); g.translate(0, 3.25, 0); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + Math.sin(y * 1.2) * 0.35); p.setZ(i, p.getZ(i) + Math.cos(y * 0.9) * 0.25); }
  g.computeVertexNormals(); farg(g, 0x1a0a22, 0xff2a6a, 0, 6.5, 0.4);
  const d = [[g, 0xffffff]];
  [[0.6, 1.8, 0.4], [-0.5, 3.0, -0.3], [0.3, 4.4, -0.5]].forEach(([x, y, z]) => { const k = new THREE.SphereGeometry(0.22, 8, 6); k.translate(x * 0.6, y, z * 0.6); d.push([k, 0xff6aa0]); });
  const ut = samle(d.slice(1)), a = g.toNonIndexed(), pos = Array.from(a.attributes.position.array).concat(Array.from(ut.attributes.position.array)), col = Array.from(a.attributes.color.array).concat(Array.from(ut.attributes.color.array));
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); r.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); r.computeVertexNormals(); return r;
}
function stalagGeo() {
  if (STED.kaktus) return kaktusGeo();
  if (STED.tare) return tareGeo();
  const g = new THREE.ConeGeometry(0.9, 4.6, 9, 8); g.translate(0, 2.3, 0); const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = vstoy(v.x * 2, v.y * 1.5, v.z * 2) - 0.5; v.x *= 1 + n * 0.6; v.z *= 1 + n * 0.6; v.x += Math.sin(v.y) * 0.08; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return farg(g, 0x2e2824, 0x7a7068, 0, 4.6, 0.5);
}
function palmStammeGeo() {
  const g = new THREE.CylinderGeometry(0.17, 0.3, 6, 9, 16), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 3, t = y / 6, ring = 1 + Math.abs(Math.sin(y * 5)) * 0.12; p.setXYZ(i, p.getX(i) * ring + Math.sin(t * Math.PI) * 0.55, y, p.getZ(i) * ring); }
  g.computeVertexNormals(); return farg(g, 0x5a3e22, 0xa88a5a, 0, 6, 0.5);
}
const palmMat = new THREE.MeshLambertMaterial({vertexColors: true, side: THREE.DoubleSide});
function palmKroneGeo() {
  const pos = [], col = [], c = new THREE.Color(), mork = new THREE.Color(0x1d5a1a), lysG = new THREE.Color(0x7fc444);
  for (let k = 0; k < 9; k++) { const v = k / 9 * Math.PI * 2 + (k % 2) * 0.2, L = 2.6 + (k % 3) * 0.4, N = 8;
    const pkt = j => { const t = j / N; return {r: t * L, y: 0.35 + Math.sin(t * 1.6) * 0.5 - t * t * 1.9, w: Math.sin(t * Math.PI) * 0.55 + 0.04}; };
    const xyz = (r, y, w) => [Math.cos(v) * r - Math.sin(v) * w, y, Math.sin(v) * r + Math.cos(v) * w];
    for (let j = 0; j < N; j++) { const a = pkt(j), b = pkt(j + 1);
      const A = xyz(a.r, a.y, -a.w), B = xyz(a.r, a.y + 0.05, a.w), C = xyz(b.r, b.y, -b.w), D = xyz(b.r, b.y + 0.05, b.w);
      [A, B, C, B, D, C].forEach((q, n) => { pos.push(...q); c.copy(mork).lerp(lysG, (n === 2 || n >= 4 ? (j + 1) : j) / N * 0.9 + (k % 2) * 0.1); col.push(c.r, c.g, c.b); }); } }
  for (let k = 0; k < 4; k++) { const n = new THREE.SphereGeometry(0.16, 8, 6).toNonIndexed(); n.translate(Math.cos(k * 1.6) * 0.25, 0.1, Math.sin(k * 1.6) * 0.25); const q = n.attributes.position; for (let i = 0; i < q.count; i++) { pos.push(q.getX(i), q.getY(i), q.getZ(i)); col.push(0.35, 0.22, 0.1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}

/* ---------- Leiren i midten: lysning med bål, kuppeltelt og skilt ---------- */
function lagSkilt(tekst, farge, x, z, rot, b) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 80; const k = c.getContext('2d');
  k.fillStyle = farge; k.fillRect(0, 0, 320, 80); k.strokeStyle = 'rgba(0,0,0,.25)'; for (let i = 1; i < 4; i++) { k.beginPath(); k.moveTo(0, i * 20); k.lineTo(320, i * 20 + (i % 2 ? 3 : -2)); k.stroke(); }
  k.fillStyle = '#fff'; k.font = 'bold 30px sans-serif'; k.textAlign = 'center'; k.fillText(tekst, 160, 52);
  const sk = new THREE.Mesh(new THREE.BoxGeometry(b || 3, 0.75, 0.08), [mat(0x7a4a24), mat(0x7a4a24), mat(0x7a4a24), mat(0x7a4a24), new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(c)}), mat(0x7a4a24)]);
  sk.position.set(x, 1.7, z); sk.rotation.y = rot || 0; sk.castShadow = true; scene.add(sk);
  const st = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.7, 8), mat(0x5a3a20)); st.position.set(x, 0.85, z - 0.08); st.castShadow = true; scene.add(st);
}
function stein(r, farge) { const g = farg(klump(r, 9, 0.22, 1.6, 0.7, r * 10), farge, new THREE.Color(farge).multiplyScalar(1.35).getHex(), -r, r, 0.3); const m = new THREE.Mesh(g, vcFlat); m.castShadow = true; m.receiveShadow = true; return m; }
const flammer = [];
(function leir() {
  const l = new THREE.Mesh(new THREE.CircleGeometry(LEIR, 40), new THREE.MeshLambertMaterial({color: 0xd8c890, transparent: true, opacity: 0.22, depthWrite: false})); l.rotation.x = -Math.PI / 2; l.position.y = 0.01; l.receiveShadow = true; scene.add(l);
  /* bål: steinring, kubbe-pyramide, glør og flammer */
  for (let i = 0; i < 10; i++) { const v = i / 10 * Math.PI * 2, st = stein(0.28 + (i % 3) * 0.04, 0x7d7a74); st.position.set(Math.cos(v) * 1.15, 0.15, Math.sin(v) * 1.15); st.rotation.y = v; scene.add(st); }
  const vedM = mat(0x5a3a20), endeM = mat(0xc9a273);
  for (let i = 0; i < 5; i++) { const v = i / 5 * Math.PI * 2, k = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.4, 9), [vedM, endeM, endeM]); k.castShadow = true; k.position.set(Math.cos(v) * 0.35, 0.42, Math.sin(v) * 0.35); k.rotation.set(0, -v, 0); k.rotateZ(0.95); scene.add(k); }
  const glor = new THREE.Mesh(new THREE.CircleGeometry(0.7, 20), new THREE.MeshBasicMaterial({color: 0xff5a1a})); glor.rotation.x = -Math.PI / 2; glor.position.y = 0.05; scene.add(glor);
  const fm = new THREE.MeshBasicMaterial({color: 0xff7a1a, transparent: true, opacity: 0.9}), fm2 = new THREE.MeshBasicMaterial({color: 0xffd23f, transparent: true, opacity: 0.95});
  for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(i % 2 ? 0.18 : 0.28, i % 2 ? 0.8 : 1.2, 10), i % 2 ? fm2 : fm); f.position.set(Math.cos(i * 1.7) * 0.18, 0.55, Math.sin(i * 1.7) * 0.18); scene.add(f); flammer.push(f); }
  const lys = new THREE.PointLight(0xffa040, 0.6, 10); lys.position.set(0, 1.6, 0); scene.add(lys);
  hindre.push({x: 0, z: 0, r: 1.5});
  /* kuppeltelt med buestenger, inngang og bardun */
  const telt = new THREE.Group(); telt.position.set(-5.5, 0, -4); telt.rotation.y = 0.6; scene.add(telt);
  const duk = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xe2862a)); duk.scale.set(1.9, 1.35, 1.6); duk.castShadow = true; duk.receiveShadow = true; telt.add(duk);
  const tak = new THREE.Mesh(new THREE.SphereGeometry(1.02, 24, 6, 0, Math.PI * 2, 0, 0.55), mat(0x2f6fa0)); tak.scale.set(1.9, 1.35, 1.6); telt.add(tak);
  const stangM = mat(0x333333);
  [0.6, -0.6].forEach(r => { const b = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 6, 24, Math.PI), stangM); b.scale.set(1.9 * 1.01, 1.35 * 1.01, 1); b.rotation.y = r + Math.PI / 2; b.position.y = 0; telt.add(b); });
  const dor = new THREE.Mesh(new THREE.CircleGeometry(0.55, 20, 0, Math.PI), new THREE.MeshBasicMaterial({color: 0x2a1a10})); dor.scale.set(1, 1.6, 1); dor.position.set(0, 0.01, 1.55); dor.rotation.x = -0.25; telt.add(dor);
  const klaff = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.9), new THREE.MeshLambertMaterial({color: 0xc46d1c, side: THREE.DoubleSide})); klaff.position.set(0.75, 0.45, 1.5); klaff.rotation.set(0, -0.7, 0.15); telt.add(klaff);
  [[2.6, 0], [-2.6, 0], [0, -2.3]].forEach(([x, z]) => { const pl = new THREE.Vector3(x * 0.68, 1.0, z * 0.6), pg = new THREE.Vector3(x, 0, z), d = pg.clone().sub(pl);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, d.length(), 4), mat(0xeeeeee)); t.position.copy(pl).add(pg).multiplyScalar(0.5); t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); telt.add(t);
    const pl2 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.01, 0.25, 5), stangM); pl2.position.set(x, 0.1, z); telt.add(pl2); });
  hindre.push({x: -5.5, z: -4, r: 2});
  /* stokk å sitte på og et lite vedfang */
  const stokk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 2.4, 12), [vedM, endeM, endeM]); stokk.rotation.set(0, 0.4, Math.PI / 2); stokk.position.set(3, 0.28, 2.2); stokk.castShadow = true; scene.add(stokk);
  for (let i = 0; i < 6; i++) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.9, 8), [vedM, endeM, endeM]); k.rotation.set(Math.PI / 2, 0, 0); k.position.set(5.5 + (i % 3) * 0.26, 0.13 + Math.floor(i / 3) * 0.23, -2.5); k.castShadow = true; scene.add(k); }
  lagSkilt('Mixlinger-leiren', '#7a4a24', 4, -5, -0.3, 3.4);
})();
/* Jordklode-skiltet: trykk på det (eller stå ved det og trykk 🌍) for å reise til et annet sted */
const KLODE = {x: -4.8, z: 3.2};
const klode = new THREE.Group();
(function () {
  const st = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 2.9, 10), mat(0x5a3a20)); st.position.set(KLODE.x, 1.45, KLODE.z); st.castShadow = true; scene.add(st);
  lagSkilt('🌍 Reis videre', '#2c5f9e', KLODE.x, KLODE.z + 0.12, 0, 2.6);
  klode.position.set(KLODE.x, 3.55, KLODE.z); scene.add(klode);
  const hav = new THREE.Mesh(new THREE.SphereGeometry(0.75, 32, 20), new THREE.MeshLambertMaterial({color: 0x2f7fe0, emissive: 0x0a2a5a})); hav.castShadow = true; klode.add(hav);
  const land = new THREE.MeshLambertMaterial({color: 0x4fb84a}), sand = new THREE.MeshLambertMaterial({color: 0xe8c878}), is = new THREE.MeshLambertMaterial({color: 0xf4f8ff});
  [[0.3, 0.4, land, 0.42], [2.2, -0.2, land, 0.36], [4.0, 0.5, sand, 0.3], [1.2, -0.6, land, 0.28], [5.2, -0.3, land, 0.25], [3.1, 0.1, sand, 0.22]].forEach(([lon, lat, mm, r]) => {
    const f = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mm); f.scale.set(1, 1, 0.25);
    const dir = new THREE.Vector3(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)); f.position.copy(dir).multiplyScalar(0.7); f.lookAt(dir.clone().multiplyScalar(2)); klode.add(f); });
  [1, -1].forEach(sd => { const p = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 8), is); p.scale.set(1, 0.3, 1); p.position.y = sd * 0.68; klode.add(p); });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.04, 8, 40), new THREE.MeshLambertMaterial({color: 0xf0c040})); ring.rotation.x = Math.PI / 2 + 0.4; klode.position.y = 3.55; scene.add(ring); ring.position.set(KLODE.x, 3.55, KLODE.z); klode.userData.ring = ring;
  const glod = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.9, 32), new THREE.MeshBasicMaterial({color: 0x6fc3ff, transparent: true, opacity: 0.5, side: THREE.DoubleSide})); glod.rotation.x = -Math.PI / 2; glod.position.set(KLODE.x, 0.04, KLODE.z); scene.add(glod); klode.userData.glod = glod;
  hindre.push({x: KLODE.x, z: KLODE.z, r: 0.5});
})();

/* Stien nordover og passet som er stengt av steinras */
const PASS = {x: 0, z: -VERDEN};
const ras = new THREE.Group(), inngang = new THREE.Group();
(function sti() {
  const s1 = new THREE.Mesh(new THREE.PlaneGeometry(3, VERDEN - LEIR, 1, 30), new THREE.MeshLambertMaterial({color: 0x9a8058})); s1.rotation.x = -Math.PI / 2; s1.position.set(0, 0.02, -(VERDEN + LEIR) / 2); s1.receiveShadow = true;
  const p = s1.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (0.8 + vstoy(p.getY(i) * 0.3, 0, 0) * 0.5)); scene.add(s1);
  if (STED.passTil) { lagSkilt(STED.passTil === 'gruve' ? '⛏️ Gruva' : '🌲 Ut til skogen', '#6a4a24', 2.8, -VERDEN + 7, 0, 3); }
  else { lagSkilt('⛰️ Steinras', '#6a5a4a', 2.8, -VERDEN + 7, 0, 3); lagSkilt('🌍 Reis fra leiren', '#2c5f9e', -2.8, -VERDEN + 7, 0, 3); }
  /* steinraset (kan sprenges av Lavagorillaen i skogen) */
  for (let i = 0; i < 7; i++) { const st = stein(0.8 + (i % 3) * 0.45, 0x8a857a); st.position.set(-3 + i, 0.5, -VERDEN + 2 + (i % 2) * 0.8); st.rotation.y = i; ras.add(st); }
  scene.add(ras);
  /* gruveinngang: tømmerramme inn i fjellet, mørk åpning, skinner og en gruvevogn */
  const tre = mat(0x6a4426), jern = mat(0x55585e);
  [-1.9, 1.9].forEach(x => { const st = boks(0.4, 3.6, 0.4, tre); st.position.set(x, 1.8, -VERDEN + 0.4); inngang.add(st); });
  const bjelke = boks(4.6, 0.45, 0.5, tre); bjelke.position.set(0, 3.7, -VERDEN + 0.4); inngang.add(bjelke);
  const hull = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.5), new THREE.MeshBasicMaterial({color: 0x050405})); hull.position.set(0, 1.75, -VERDEN + 0.2); inngang.add(hull);
  const bak = new THREE.Mesh(new THREE.SphereGeometry(4.5, 16, 10), mat(0x5a544c)); bak.scale.set(1.3, 1.1, 0.8); bak.position.set(0, 1.5, -VERDEN - 2.4); inngang.add(bak);
  [-0.55, 0.55].forEach(x => { const sk = boks(0.1, 0.1, VERDEN - LEIR - 6, jern); sk.position.set(x, 0.06, -(VERDEN + LEIR + 6) / 2 - 2); inngang.add(sk); });
  for (let z = -VERDEN + 1; z < -LEIR - 4; z += 1.2) { const sv = boks(1.6, 0.08, 0.3, tre); sv.position.set(0, 0.03, z); sv.castShadow = false; inngang.add(sv); }
  const vogn = new THREE.Group(); vogn.position.set(0, 0, -VERDEN + 9); inngang.add(vogn);
  const kasse = boks(1.3, 0.8, 1.8, mat(0x7a5a3a)); kasse.position.y = 0.75; vogn.add(kasse);
  const malm = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), mat(0x9fe8ff, {emissive: 0x2a6a8a})); malm.scale.set(1, 0.6, 1.3); malm.position.y = 1.2; vogn.add(malm);
  [[-0.65, -0.55], [0.65, -0.55], [-0.65, 0.55], [0.65, 0.55]].forEach(([x, z]) => { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 12), jern); h.rotation.z = Math.PI / 2; h.position.set(x, 0.25, z); vogn.add(h); });
  for (let z = -LEIR - 8; z > -VERDEN + 4; z -= 16) { const st = boks(0.15, 2, 0.15, tre); st.position.set(2.2, 1, z); inngang.add(st); const l = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({color: 0xffc860})); l.position.set(2.2, 2.1, z); inngang.add(l); }
  scene.add(inngang);
  settRas();
})();
function settRas() { const apen = STED.passTil === 'skog' || (STED.passTil === 'gruve' && s.gruveApen); ras.visible = !apen; inngang.visible = !!STED.passTil; }

/* Fjellene: bratte, ujevne klipper med snø på toppene */
(function fjell() {
  const lagFjell = (frø0, hoy) => { const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = vstoy(v.x * 2.2 + frø0, v.y * 2.2, v.z * 2.2 + frø0) - 0.5, n2 = vstoy(v.x * 6 + frø0, v.y * 6, v.z * 6) - 0.5;
      v.multiplyScalar(1 + n * 0.55 + n2 * 0.15); if (v.y < 0) v.y *= 0.2; v.y *= hoy; p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals();
    const f = [], c = new THREE.Color(), FJ = STED.fjell || [0x6e6a62, 0x9a958a, 0x3f5a2c], berg = new THREE.Color(FJ[0]), lys = new THREE.Color(FJ[1]), sno = new THREE.Color(0xf4f6f8);
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / hoy, n = vstoy(p.getX(i) * 4, p.getY(i) * 4, p.getZ(i) * 4); c.copy(berg).lerp(lys, n * 0.8); if (y > (STED.snogrense || 0.62) + n * 0.15) c.copy(sno); else if (y < 0.12) c.lerp(new THREE.Color(FJ[2]), 0.6); f.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(f, 3)); return g; };
  const former = [lagFjell(1, 1.3), lagFjell(5, 1.6), lagFjell(9, 1.15)];
  const n = Math.round(72 * VERDEN / 90), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  former.forEach((geo, k) => {
    const im = new THREE.InstancedMesh(geo, vcFlat, Math.ceil(n / 3)); let j = 0;
    for (let i = k; i < n; i += 3) { const v = i / n * Math.PI * 2 + (rnd() - 0.5) * 0.04, r = VERDEN + 10 + rnd() * 5, s = 10 + rnd() * 5, h = 13 + rnd() * 12;
      e.set(0, rnd() * 6, 0); q.setFromEuler(e); m.compose(new THREE.Vector3(Math.cos(v) * r, 0, Math.sin(v) * r), q, new THREE.Vector3(s, h, s)); im.setMatrixAt(j++, m); }
    im.count = j; im.castShadow = true; im.receiveShadow = true; scene.add(im);
  });
})();

/* Trær: tett skog med høye graner og frodige løvtrær */
let BOSS = STED.boss || null;
if (BOSS && BOSS.konge) { if (s.konge.fase === 2 || s.konge.fase === 3) BOSS = Object.assign({}, BOSS, {art: 'megakonge', niva: 45, liv: 1600, navn: 'Mega-kongen', farge: 0xff3aa0}); }
const SPESIAL = [{x: 0, z: 0, r: LEIR + 2}];
if (BOSS) SPESIAL.push({x: BOSS.x, z: BOSS.z, r: 22});
/* 0.23: plass til landsbyen, havet bak porten, vulkanen og pyramidene */
const TORG = {x: 0, z: 30}, KIRKE = {x: -40, z: 58}, DYKK = {x: 32, z: 22}, VULK = {x: 48, z: -46};
const PYRAMIDER = [[60, 50, 13], [88, 30, 9], [-70, -40, 11]];
if (STED.landsby) SPESIAL.push({x: 0, z: 22, r: 66});
if (STED.porten) SPESIAL.push({x: DYKK.x, z: DYKK.z, r: 12});
if (STED.vulkan) SPESIAL.push({x: VULK.x, z: VULK.z, r: 32});
if (STED.orken) PYRAMIDER.forEach(([x, z, r]) => SPESIAL.push({x, z, r: r * 1.3}));
const trær = [];
for (let i = 0; i < 14000 && trær.length < (STED.antall || 2300); i++) {
  const v = rnd() * Math.PI * 2, r = LEIR + 1 + Math.sqrt(rnd()) * (VERDEN - LEIR);
  const x = Math.cos(v) * r, z = Math.sin(v) * r;
  if (SPESIAL.some(p => Math.hypot(p.x - x, p.z - z) < p.r)) continue;
  if (Math.abs(x) < 2.8 && z < -LEIR) continue;   /* stien */
  if (trær.some(t => Math.hypot(t.x - x, t.z - z) < 2.6)) continue;
  const gran = rnd() < STED.gran; trær.push({x, z, s: 0.9 + rnd() * 0.8, gran, stalag: !!STED.stalagmitt, palme: !gran && STED.palme > 0 && rnd() < STED.palme, rot: rnd() * 6.28});
}
function settKrone(t, f) { const m = new THREE.Matrix4(); m.compose(new THREE.Vector3(t.x, t.y * t.s, t.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.rot), new THREE.Vector3(t.s * f, t.s * f, t.s * f)); t.inst.setMatrixAt(t.i, m); t.inst.instanceMatrix.needsUpdate = true; }
function synkTrær() {
  for (const t of trær) {
    const foran = t.z > sp.z - 2 && t.z < sp.z + 18 && Math.abs(t.x - sp.x) < 4 + (t.z - sp.z) * 0.3;
    if (foran !== t.skjult) { t.skjult = foran; settKrone(t, foran ? 0.15 : 1); }
  }
}
(function lagTrær() {
  const vanlige = trær.filter(t => !t.palme && !t.stalag), palmT = trær.filter(t => t.palme), stalT = trær.filter(t => t.stalag);
  const stamme = new THREE.InstancedMesh(stammeGeo(2.6, 0.32), vcMat, Math.max(1, vanlige.length));
  const granT = trær.filter(t => t.gran && !t.stalag), lovT = trær.filter(t => !t.gran && !t.palme && !t.stalag);
  const gran = new THREE.InstancedMesh(granGeo(), vcMat, granT.length);
  const lovGeo = farg(klump(1.9, 13, 0.3, 1.1, 0.85, 2), STED.lov[0], STED.lov[1], -1.6, 1.8, 0.3);
  const lov = new THREE.InstancedMesh(lovGeo, vcMat, lovT.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sk = new THREE.Vector3();
  vanlige.forEach((t, i) => { sk.setScalar(t.s); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.rot); m.compose(new THREE.Vector3(t.x, 0, t.z), q, sk); stamme.setMatrixAt(i, m); });
  stamme.count = vanlige.length; trær.forEach(t => hindre.push({x: t.x, z: t.z, r: (t.palme ? 0.35 : 0.45) * t.s}));
  /* palmer i jungelen: bøyd, ringete stamme og hengende blader */
  const palmeS = new THREE.InstancedMesh(palmStammeGeo(), vcMat, Math.max(1, palmT.length)), palmeK = new THREE.InstancedMesh(palmKroneGeo(), palmMat, Math.max(1, palmT.length));
  palmT.forEach((t, i) => { sk.setScalar(t.s); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.rot); m.compose(new THREE.Vector3(t.x, 0, t.z), q, sk); palmeS.setMatrixAt(i, m); t.inst = palmeK; t.i = i; t.y = 6; });
  palmeS.count = palmeK.count = palmT.length;
  /* stalagmitter i gruva: spisse steinsøyler (skjules når de står foran roboten) */
  const stal = new THREE.InstancedMesh(stalagGeo(), vcFlat, Math.max(1, stalT.length)); stal.count = stalT.length;
  stalT.forEach((t, i) => { t.inst = stal; t.i = i; t.y = 0; }); stal.castShadow = true; scene.add(stal);
  [palmeS, palmeK].forEach(x => { x.castShadow = true; scene.add(x); });
  granT.forEach((t, i) => { t.inst = gran; t.i = i; t.y = 1.1; });
  lovT.forEach((t, i) => { t.inst = lov; t.i = i; t.y = 3.6; });
  trær.forEach(t => { t.skjult = false; settKrone(t, 1); });
  [stamme, gran, lov].forEach(x => { x.castShadow = true; x.receiveShadow = true; scene.add(x); });
  /* busker, steiner, sopp, bregner og gresstuster */
  const BF = STED.buskF || [0x1d4418, 0x5f9e3e], buskGeo = farg(klump(0.8, 12, 0.3, 1.6, 0.65, 4), BF[0], BF[1], -0.5, 0.6, 0.3);
  const MG = Object.assign({busk: 650, stein: 260, sopp: 300, bregne: 850, gress: 3600}, STED.mengde || {});
  const busk = new THREE.InstancedMesh(buskGeo, vcMat, Math.max(1, MG.busk)); busk.count = MG.busk;
  for (let i = 0; i < MG.busk; i++) { const v = rnd() * 6.28, r = LEIR + 1 + rnd() * (VERDEN - LEIR - 1); m.compose(new THREE.Vector3(Math.cos(v) * r, 0.25, Math.sin(v) * r), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6), sk.setScalar(0.6 + rnd() * 0.8)); busk.setMatrixAt(i, m); }
  const steinGeo = farg(klump(0.7, 9, 0.25, 1.4, 0.6, 8), 0x6a675f, 0xa29d92, -0.4, 0.45, 0.3);
  const steiner = new THREE.InstancedMesh(steinGeo, vcFlat, Math.max(1, MG.stein)); steiner.count = MG.stein;
  for (let i = 0; i < MG.stein; i++) { const v = rnd() * 6.28, r = LEIR + 2 + rnd() * (VERDEN - LEIR - 3), s = 0.4 + rnd() * 1.1, x = Math.cos(v) * r, z = Math.sin(v) * r; m.compose(new THREE.Vector3(x, 0.1, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6), sk.setScalar(s)); steiner.setMatrixAt(i, m); if (s > 0.9) hindre.push({x, z, r: 0.55 * s}); }
  const fot = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.08, 0.3, 7), mat(0xf2ead8), Math.max(1, MG.sopp));
  const hatt = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xc8302a), Math.max(1, MG.sopp)); fot.count = hatt.count = MG.sopp;
  for (let i = 0; i < MG.sopp; i++) { const v = rnd() * 6.28, r = LEIR + 1 + rnd() * (VERDEN - LEIR - 1), x = Math.cos(v) * r, z = Math.sin(v) * r, s = 0.7 + rnd() * 0.8;
    m.compose(new THREE.Vector3(x, 0.15 * s, z), q.identity(), sk.setScalar(s)); fot.setMatrixAt(i, m); m.compose(new THREE.Vector3(x, 0.28 * s, z), q, sk.set(s, s * 0.8, s)); hatt.setMatrixAt(i, m); }
  const bregneGeo = (function () { const deler = []; for (let k = 0; k < 7; k++) { const b = new THREE.PlaneGeometry(0.22, 0.9, 1, 3); const p = b.attributes.position; for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + 0.45) / 0.9; p.setX(i, p.getX(i) * (1 - t * 0.8)); p.setZ(i, t * t * 0.35); p.setY(i, p.getY(i) + 0.45); } b.rotateX(-0.6); b.rotateY(k / 7 * Math.PI * 2); deler.push(b); }
    const g = new THREE.BufferGeometry(), pos = []; deler.forEach(d => { const x = d.toNonIndexed().attributes.position; for (let i = 0; i < x.count; i++) pos.push(x.getX(i), x.getY(i), x.getZ(i)); }); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; })();
  const bregne = new THREE.InstancedMesh(bregneGeo, new THREE.MeshLambertMaterial({color: 0x3f7f2e, side: THREE.DoubleSide}), Math.max(1, MG.bregne)); bregne.count = MG.bregne;
  for (let i = 0; i < MG.bregne; i++) { const v = rnd() * 6.28, r = LEIR + 1 + rnd() * (VERDEN - LEIR - 1); m.compose(new THREE.Vector3(Math.cos(v) * r, 0, Math.sin(v) * r), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6), sk.setScalar(0.8 + rnd() * 0.9)); bregne.setMatrixAt(i, m); }
  const gressGeo = (function () { const g = new THREE.ConeGeometry(0.05, 0.45, 3); g.translate(0, 0.22, 0); const pos = []; for (let k = 0; k < 5; k++) { const c = g.clone(); c.rotateZ((k - 2) * 0.22); c.rotateY(k * 1.3); c.translate((k - 2) * 0.05, 0, (k % 2) * 0.05); const x = c.toNonIndexed().attributes.position; for (let i = 0; i < x.count; i++) pos.push(x.getX(i), x.getY(i), x.getZ(i)); } const ut = new THREE.BufferGeometry(); ut.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ut.computeVertexNormals(); return ut; })();
  const gress = new THREE.InstancedMesh(gressGeo, new THREE.MeshLambertMaterial({color: 0x7cbf4a, side: THREE.DoubleSide}), Math.max(1, MG.gress)); gress.count = MG.gress;
  for (let i = 0; i < MG.gress; i++) { const v = rnd() * 6.28, r = 2 + rnd() * (VERDEN - 2); m.compose(new THREE.Vector3(Math.cos(v) * r, 0, Math.sin(v) * r), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6), sk.setScalar(0.7 + rnd() * 0.8)); gress.setMatrixAt(i, m); }
  [busk, steiner, fot, hatt].forEach(x => { x.castShadow = true; x.receiveShadow = true; });
  scene.add(busk, steiner, fot, hatt, bregne, gress);
})();

/* Lavagorillaens fjell i jungelen (Even 11.12): en fjelltopp med glødende lavasprekker der bossen bor */
const ARENA_R = 15;
const SJO = BOSS ? {x: BOSS.x + 8.5, z: BOSS.z + 1, r: 3.8} : null;
if (BOSS) (function () {
  const gulv = new THREE.Mesh(new THREE.CircleGeometry(ARENA_R + 2, 48), new THREE.MeshLambertMaterial({color: BOSS.konge ? 0x5a5664 : 0x4a4038})); gulv.rotation.x = -Math.PI / 2; gulv.position.set(BOSS.x, 0.03, BOSS.z); gulv.receiveShadow = true; scene.add(gulv);
  const lava = new THREE.MeshBasicMaterial({color: BOSS.farge || 0xff5a1a});
  for (let i = 0; i < 14; i++) { const v = i / 14 * Math.PI * 2 + 0.2, r = 3 + (i % 4) * 2.8, sp_ = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 3 + (i % 3)), lava); sp_.rotation.set(-Math.PI / 2, 0, v); sp_.position.set(BOSS.x + Math.cos(v) * r, 0.05, BOSS.z + Math.sin(v) * r); scene.add(sp_); }
  /* klipper rundt, med en åpning mot leiren */
  const inn = Math.atan2(-BOSS.z, -BOSS.x);
  for (let i = 0; i < 30; i++) { const v = i / 30 * Math.PI * 2; let d = v - inn; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; if (Math.abs(d) < 0.32) continue;
    const st = BOSS.konge ? boks(3.4, 5 + (i % 2) * 1.2, 2.2, mat(0x6a6672)) : stein(2 + (i % 3) * 0.8, 0x5a5048); if (BOSS.konge) st.rotation.y = -v; else st.scale.y = 2.2 + (i % 4) * 0.6; st.position.set(BOSS.x + Math.cos(v) * (ARENA_R + 2.5), BOSS.konge ? st.geometry.parameters.height / 2 : 1.5, BOSS.z + Math.sin(v) * (ARENA_R + 2.5)); if (!BOSS.konge) st.rotation.y = i; scene.add(st);
    hindre.push({x: st.position.x, z: st.position.z, r: 2.2}); }
  if (BOSS.konge) { /* tårn med spir og en trone */
    for (let i = 0; i < 6; i++) { const v = i / 6 * Math.PI * 2 + inn + 0.4; const t = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.8, 10, 12), mat(0x5a5664)); t.position.set(BOSS.x + Math.cos(v) * (ARENA_R + 4), 5, BOSS.z + Math.sin(v) * (ARENA_R + 4)); t.castShadow = true; scene.add(t);
      const tak = new THREE.Mesh(new THREE.ConeGeometry(2.1, 3.5, 12), mat(0x5a1a8a)); tak.position.set(t.position.x, 11.7, t.position.z); scene.add(tak);
      const fl = boks(0.05, 0.9, 1.3, mat(0x9a3aff)); fl.position.set(t.position.x, 14, t.position.z + 0.6); scene.add(fl); }
    const trone = boks(3, 4.5, 1.2, mat(0x7a1a2a)); trone.position.set(BOSS.x, 2.25, BOSS.z - ARENA_R + 3); scene.add(trone);
    const sete = boks(3, 1.2, 2.2, mat(0x7a1a2a)); sete.position.set(BOSS.x, 0.6, BOSS.z - ARENA_R + 4.4); scene.add(sete);
    const gull = boks(3.3, 0.4, 1.4, mat(0xffd23f)); gull.position.set(BOSS.x, 4.6, BOSS.z - ARENA_R + 3); scene.add(gull);
    /* vannet du må dytte kongen ut i (Even 12.12) */
    const vann = new THREE.Mesh(new THREE.CircleGeometry(SJO.r, 36), new THREE.MeshLambertMaterial({color: 0x2a7ad9, emissive: 0x0a2a5a})); vann.rotation.x = -Math.PI / 2; vann.position.set(SJO.x, 0.06, SJO.z); scene.add(vann);
    const kant = new THREE.Mesh(new THREE.RingGeometry(SJO.r, SJO.r + 0.5, 36), new THREE.MeshLambertMaterial({color: 0x8a8690})); kant.rotation.x = -Math.PI / 2; kant.position.set(SJO.x, 0.07, SJO.z); scene.add(kant); }
  if (!BOSS.konge) lagSkilt('🌋 Lavagorillaens fjell', '#8a2a1a', BOSS.x + Math.cos(inn) * (ARENA_R + 6) + 3, BOSS.z + Math.sin(inn) * (ARENA_R + 6), -inn - Math.PI / 2, 3.6);
  if (BOSS.konge) lagSkilt(BOSS.skilt, '#4a1a6a', BOSS.x + Math.cos(inn) * (ARENA_R + 6) + 3, BOSS.z + Math.sin(inn) * (ARENA_R + 6), -inn - Math.PI / 2, 3.6);
  const l = new THREE.PointLight(BOSS.konge ? 0xb06aff : 0xff6a2a, 1, 30); l.position.set(BOSS.x, 4, BOSS.z); scene.add(l);
})();

/* Gruva: lysende krystaller og lykter */
if (STED.krystaller) (function () {
  const N = 420, m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), KF = STED.krystallF || [0x7fe0ff, 0xb08aff, 0x7fffb0, 0xffd080];
  const kr = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.45, 0), new THREE.MeshBasicMaterial(), N);
  for (let i = 0; i < N; i++) { const v = rnd() * 6.28, r = LEIR + 1 + rnd() * (VERDEN - LEIR + 2), s = 0.6 + rnd() * 1.6; e.set((rnd() - 0.5) * 0.8, rnd() * 6, (rnd() - 0.5) * 0.8); q.setFromEuler(e);
    m.compose(new THREE.Vector3(Math.cos(v) * r, 0.3 * s, Math.sin(v) * r), q, new THREE.Vector3(s * 0.7, s * 1.8, s * 0.7)); kr.setMatrixAt(i, m); kr.setColorAt(i, new THREE.Color(KF[i % 4])); }
  scene.add(kr);
  const l1 = new THREE.PointLight(STED.demon ? 0xff2a4a : STED.porten ? 0xffd23f : 0x7fe0ff, 0.8, 26); l1.position.set(0, 5, 0); scene.add(l1);
})();

/* Pepperkakehuset i leiren i Julelandet */
const HUS = {x: -8.2, z: 7.2};
if (STED.jul) (function () {
  const g = new THREE.Group(); g.position.set(HUS.x, 0, HUS.z); g.rotation.y = 0.7; scene.add(g);
  const kake = mat(0xb5651d), glasur = mat(0xffffff), snø = mat(0xf8fbff);
  const vegg = boks(3.2, 2.2, 2.6, kake); vegg.position.y = 1.1; g.add(vegg);
  [-1, 1].forEach(sd => { const t = boks(3.6, 0.18, 2.1, snø); t.position.set(0, 2.75, sd * 0.68); t.rotation.x = sd * 0.72; g.add(t);
    const k = boks(3.7, 0.12, 0.12, glasur); k.position.set(0, 2.25, sd * 1.4); g.add(k); });
  const dor = boks(0.8, 1.3, 0.1, mat(0x7a3a10)); dor.position.set(0, 0.65, 1.32); g.add(dor);
  [-1, 1].forEach(sd => { const v = boks(0.6, 0.6, 0.1, mat(0xffe08a, {emissive: 0x806020})); v.position.set(sd * 1, 1.3, 1.32); g.add(v);
    const r = boks(0.72, 0.08, 0.12, glasur); r.position.set(sd * 1, 1.64, 1.33); g.add(r); });
  const SF = [0xd92a2a, 0x2aa84a, 0xffd23f, 0x2a7ad9, 0xff7ad0];
  for (let i = 0; i < 12; i++) { const k = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), mat(SF[i % 5])); k.position.set(-1.4 + i * 0.26, 2.05, 1.36); g.add(k); }
  [-1, 1].forEach(sd => { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.6, 10), mat(0xffffff)); st.position.set(sd * 0.75, 0.8, 1.9); g.add(st);
    for (let k = 0; k < 4; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 6, 12), mat(0xd92a2a)); r.rotation.x = Math.PI / 2; r.position.set(sd * 0.75, 0.2 + k * 0.4, 1.9); g.add(r); } });
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  lagSkilt('🍪 Pepperkakehuset', '#8a3a10', HUS.x + 2.4, HUS.z + 2.2, 0.7, 3.2);
  hindre.push({x: HUS.x, z: HUS.z, r: 2.1});
})();

/* Julelandet: gaver, snømenn og snø som faller */
const snøfall = {p: null};
if (STED.jul) (function () {
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sk = new THREE.Vector3(), N = 70;
  const pakke = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.6, 0.7), new THREE.MeshLambertMaterial(), N), band = new THREE.InstancedMesh(new THREE.BoxGeometry(0.74, 0.64, 0.16), new THREE.MeshLambertMaterial(), N), band2 = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.64, 0.74), new THREE.MeshLambertMaterial(), N);
  const PF = [0xd92a2a, 0x2a7ad9, 0x2aa84a, 0xa040d0, 0xffb020], BF = [0xffe14d, 0xffffff, 0xd92a2a];
  for (let i = 0; i < N; i++) { const v = rnd() * 6.28, r = i < 8 ? 2.4 + rnd() * 1.2 : LEIR + 2 + rnd() * (VERDEN - LEIR - 4), s = 0.7 + rnd() * 0.7, x = Math.cos(v) * r, z = Math.sin(v) * r;
    m.compose(new THREE.Vector3(x, 0.3 * s, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6), sk.setScalar(s)); [pakke, band, band2].forEach(x => x.setMatrixAt(i, m));
    pakke.setColorAt(i, new THREE.Color(PF[i % 5])); const bc = new THREE.Color(BF[i % 3]); band.setColorAt(i, bc); band2.setColorAt(i, bc); }
  [pakke, band, band2].forEach(x => { x.castShadow = true; scene.add(x); });
  const snø = mat(0xf8fbff), kull = mat(0x222222), gul = mat(0xff8a1a), lue = mat(0xd92a2a);
  [[6, 5.5], [-8, 30], [25, -20], [-30, -35], [40, 20], [-15, 55]].forEach(([x, z], i) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = i; scene.add(g);
    [[0.75, 0.6], [0.55, 1.6], [0.4, 2.35]].forEach(([r, y]) => { const k = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), snø); k.position.y = y; k.castShadow = true; g.add(k); });
    [-1, 1].forEach(sd => { const o = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), kull); o.position.set(sd * 0.14, 2.45, 0.36); g.add(o); });
    const ne = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.4, 8), gul); ne.rotation.x = Math.PI / 2; ne.position.set(0, 2.35, 0.55); g.add(ne);
    const l = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.6, 14), lue); l.position.y = 2.9; g.add(l); const d = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), snø); d.position.y = 3.2; g.add(d);
    hindre.push({x, z, r: 0.8}); });
  const n = 1500, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 60; pos[i * 3 + 1] = Math.random() * 20; pos[i * 3 + 2] = (Math.random() - 0.5) * 60; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  snøfall.p = new THREE.Points(geo, new THREE.PointsMaterial({color: 0xffffff, size: 0.18, transparent: true, opacity: 0.9})); snøfall.p.frustumCulled = false; scene.add(snøfall.p);
})();

/* Japan: røde torii-porter, steinlykter, en pagode og kirsebærblader som daler */
if (STED.japan) (function () {
  const rod = mat(0xd8321e), sort = mat(0x1e1a1a), stein = mat(0x9a968c), tak = mat(0x2f3440), lyktL = mat(0xffe08a, {emissive: 0x806020});
  const torii = (x, z, sk) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.atan2(x, z); g.scale.setScalar(sk); scene.add(g);
    [-1, 1].forEach(sd => { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 4, 12), rod); st.position.set(sd * 1.7, 2, 0); g.add(st); const fot = boks(0.6, 0.35, 0.6, sort); fot.position.set(sd * 1.7, 0.17, 0); g.add(fot); hindre.push({x: x + Math.cos(g.rotation.y) * sd * 1.7 * sk, z: z - Math.sin(g.rotation.y) * sd * 1.7 * sk, r: 0.35 * sk}); });
    const b1 = boks(5.2, 0.35, 0.45, sort); b1.position.y = 4.15; g.add(b1); const b2 = boks(4.8, 0.3, 0.4, rod); b2.position.y = 3.85; g.add(b2);
    const b3 = boks(4.2, 0.25, 0.3, rod); b3.position.y = 3.2; g.add(b3); const tv = boks(0.5, 0.7, 0.1, sort); tv.position.set(0, 3.55, 0.2); g.add(tv);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; }); };
  torii(0, -11, 1.1); [[22, 18], [-28, 32], [45, -30], [-50, -24], [62, 52], [-70, 60], [90, -10], [-15, -85]].forEach(([x, z]) => torii(x, z, 0.9));
  const lykt = (x, z) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    const a = boks(0.7, 0.25, 0.7, stein); a.position.y = 0.12; g.add(a); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.9, 8), stein); b.position.y = 0.7; g.add(b);
    const c = boks(0.6, 0.45, 0.6, lyktL); c.position.y = 1.35; g.add(c); const d = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.4, 4), stein); d.position.y = 1.8; d.rotation.y = Math.PI / 4; g.add(d);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; }); hindre.push({x, z, r: 0.45}); };
  [[-2.4, -9], [2.4, -9], [8, 6], [-9, 8], [30, 10], [-20, 40], [50, -40], [-40, -30]].forEach(([x, z]) => lykt(x, z));
  /* pagode med fem etasjer */
  const P = {x: 12, z: -10}, pg = new THREE.Group(); pg.position.set(P.x, 0, P.z); pg.rotation.y = -0.6; scene.add(pg);
  const base = boks(4, 0.6, 4, stein); base.position.y = 0.3; pg.add(base);
  for (let k = 0; k < 5; k++) { const w = 3 - k * 0.42, y = 0.6 + k * 1.35; const v = boks(w, 1.0, w, k ? rod : mat(0xf2e8d8)); v.position.y = y + 0.5; pg.add(v);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.45, w * 0.95, 0.35, 4), tak); t.rotation.y = Math.PI / 4; t.position.y = y + 1.17; pg.add(t); }
  const spir = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 1.6, 8), mat(0xd8b04a)); spir.position.y = 0.6 + 5 * 1.35 + 0.6; pg.add(spir);
  pg.traverse(o => { if (o.isMesh) o.castShadow = true; }); hindre.push({x: P.x, z: P.z, r: 2.4});
  /* kirsebærblader */
  const n = 900, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 60; pos[i * 3 + 1] = Math.random() * 20; pos[i * 3 + 2] = (Math.random() - 0.5) * 60; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  snøfall.p = new THREE.Points(geo, new THREE.PointsMaterial({color: 0xffb3d0, size: 0.2, transparent: true, opacity: 0.9})); snøfall.p.frustumCulled = false; scene.add(snøfall.p);
})();

/* ---------- 0.23: nye steder (Even 12.12: eventyret del 2) ---------- */
const bobleP = {p: null}, stedAnim = [], beboere = [];
function stiStykke(x1, z1, x2, z2, b, farge) {
  const dx = x2 - x1, dz = z2 - z1, l = Math.hypot(dx, dz), m = new THREE.Mesh(new THREE.PlaneGeometry(b, l), new THREE.MeshLambertMaterial({color: farge || 0xb09a6a}));
  m.rotation.order = 'YXZ'; m.rotation.set(-Math.PI / 2, Math.atan2(dx, dz), 0); m.position.set((x1 + x2) / 2, 0.025, (z1 + z2) / 2); m.receiveShadow = true; scene.add(m); return m;
}
function takGeo(r, l) { const g = new THREE.CylinderGeometry(r, r, l, 3); g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2); g.scale(1, 0.6, 1); return g; }
function partikkelSky(n, farge, str) {
  const pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 60; pos[i * 3 + 1] = Math.random() * 20; pos[i * 3 + 2] = (Math.random() - 0.5) * 60; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(geo, new THREE.PointsMaterial({color: farge, size: str, transparent: true, opacity: 0.75})); p.frustumCulled = false; scene.add(p); return p;
}
/* Mixling-landsbyen: hus rundt et stort tre, stier, og kirka på bakken */
const HUSLISTE = [];
if (STED.landsby) (function () {
  const VF = [0xf4e4c8, 0xe8a87a, 0xa8d0e8, 0xf0d070, 0xd8e8c0, 0xf0b8c8, 0xffffff], TF = [0x9a2a1a, 0x3a4a6a, 0x5a3a2a, 0x2a5a3a, 0x7a2a4a];
  const tre = mat(0x7a4a24), vindu = mat(0xffe08a, {emissive: 0x806020}), stein_ = mat(0x8a8680);
  const hus = (x, z, i) => { const g = new THREE.Group(), rot = Math.atan2(TORG.x - x, TORG.z - z); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g);
    const st = 0.85 + (i % 3) * 0.15; g.scale.setScalar(st);
    const v = boks(4, 2.6, 3.4, mat(VF[i % VF.length])); v.position.y = 1.3; g.add(v);
    const t = new THREE.Mesh(takGeo(2.4, 4.6), mat(TF[i % TF.length])); t.rotation.y = Math.PI / 2; t.position.y = 2.6 + 0.72; t.castShadow = true; g.add(t);
    const d = boks(0.8, 1.5, 0.1, tre); d.position.set(0, 0.75, 1.72); g.add(d);
    [-1.3, 1.3].forEach(sx => { const w = boks(0.7, 0.7, 0.1, vindu); w.position.set(sx, 1.5, 1.72); g.add(w); const k = boks(0.84, 0.1, 0.16, tre); k.position.set(sx, 1.1, 1.74); g.add(k); });
    const pipe = boks(0.5, 1.4, 0.5, stein_); pipe.position.set(1.1, 3.7, -0.4); g.add(pipe);
    const trapp = boks(1.4, 0.2, 0.6, stein_); trapp.position.set(0, 0.1, 2.0); g.add(trapp);
    hindre.push({x, z, r: 2.5 * st}); HUSLISTE.push({x: x + Math.sin(rot) * 3.6, z: z + Math.cos(rot) * 3.6});
    stiStykke(x + Math.sin(rot) * 2.2, z + Math.cos(rot) * 2.2, TORG.x - Math.sin(rot) * 6.5, TORG.z - Math.cos(rot) * 6.5, 1.6); };
  let i = 0;
  for (let k = 0; k < 8; k++) { const v = k / 8 * Math.PI * 2 + 0.2; hus(TORG.x + Math.cos(v) * 15, TORG.z + Math.sin(v) * 15, i++); }
  for (let k = 0; k < 14; k++) { const v = k / 14 * Math.PI * 2 + 0.1, x = TORG.x + Math.cos(v) * 31, z = TORG.z + Math.sin(v) * 31;
    if (Math.hypot(x, z) < LEIR + 6 || Math.hypot(x - KIRKE.x, z - KIRKE.z) < 16 || (Math.abs(x) < 6 && z < 0)) continue; hus(x, z, i++); }
  /* rund sti rundt treet, og sti fra leiren og til kirka */
  const ring = new THREE.Mesh(new THREE.RingGeometry(5.2, 7, 40), new THREE.MeshLambertMaterial({color: 0xb09a6a})); ring.rotation.x = -Math.PI / 2; ring.position.set(TORG.x, 0.026, TORG.z); scene.add(ring);
  stiStykke(0, LEIR - 1, TORG.x, TORG.z - 6.5, 2.4);
  stiStykke(TORG.x - 5, TORG.z + 4, KIRKE.x + 8, KIRKE.z - 6, 2);
  /* det store treet i midten */
  const stamme = new THREE.Mesh(stammeGeo(8, 1.6), vcMat); stamme.position.set(TORG.x, 0, TORG.z); stamme.castShadow = true; scene.add(stamme);
  const kroneG = farg(klump(4.2, 16, 0.25, 0.8, 0.8, 5), 0x1f5a1c, 0x8ad25a, -3, 3.5, 0.3);
  [[0, 10.5, 0, 1.2], [3, 9, 1.5, 0.85], [-3, 9.2, -1, 0.9], [1, 9.4, -3, 0.8], [-1.5, 9, 3, 0.8]].forEach(([x, y, z, sk]) => { const k = new THREE.Mesh(kroneG, vcMat); k.position.set(TORG.x + x, y, TORG.z + z); k.scale.setScalar(sk); k.castShadow = true; scene.add(k); });
  for (let k = 0; k < 18; k++) { const v = k / 18 * Math.PI * 2, b = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), mat([0xff5a8a, 0xffd23f, 0xffffff, 0xa06aff][k % 4])); b.position.set(TORG.x + Math.cos(v) * 3.3, 0.2, TORG.z + Math.sin(v) * 3.3); scene.add(b); }
  hindre.push({x: TORG.x, z: TORG.z, r: 2.4});
  /* kirka på bakken */
  const bakke_ = new THREE.Mesh(new THREE.SphereGeometry(13, 36, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({color: 0x5a9a3a})); bakke_.scale.y = 0.42; bakke_.position.set(KIRKE.x, 0, KIRKE.z); bakke_.receiveShadow = true; scene.add(bakke_);
  hindre.push({x: KIRKE.x, z: KIRKE.z, r: 12});
  const kg = new THREE.Group(), kr = Math.atan2(TORG.x - KIRKE.x, TORG.z - KIRKE.z); kg.position.set(KIRKE.x, 5.2, KIRKE.z); kg.rotation.y = kr; scene.add(kg);
  const kv = boks(5, 4, 8, mat(0xf4f0e8)); kv.position.y = 2; kg.add(kv);
  const kt = new THREE.Mesh(takGeo(3, 8.6), mat(0x8a2a1a)); kt.position.y = 4 + 0.9; kt.castShadow = true; kg.add(kt);
  const tarn = boks(2.4, 8, 2.4, mat(0xf4f0e8)); tarn.position.set(0, 4, 4.6); kg.add(tarn);
  const spir = new THREE.Mesh(new THREE.ConeGeometry(1.8, 4.5, 4), mat(0x8a2a1a)); spir.rotation.y = Math.PI / 4; spir.position.set(0, 10.25, 4.6); spir.castShadow = true; kg.add(spir);
  const klokke = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), mat(0xffd23f)); klokke.position.set(0, 6.6, 5.85); kg.add(klokke);
  const kd = boks(1.2, 2.2, 0.1, tre); kd.position.set(0, 1.1, 5.85); kg.add(kd);
  [-1, 1].forEach(sd => { for (let k = 0; k < 3; k++) { const w = boks(0.1, 1.6, 0.8, mat(0x8ad0ff, {emissive: 0x204060})); w.position.set(sd * 2.55, 2.3, -2.5 + k * 2.2); kg.add(w); } });
  /* trapp ned bakken */
  for (let k = 0; k < 9; k++) { const t = boks(2.4, 0.35, 1.2, stein_); const d = 6.8 + k * 0.75; t.position.set(KIRKE.x + Math.sin(kr) * d, 5.2 - (k + 1) * 0.58, KIRKE.z + Math.cos(kr) * d); t.rotation.y = kr; scene.add(t); }
  lagSkilt('🏘️ Mixling-landsbyen', '#4a7a2a', -3.2, LEIR + 1.5, 0, 3.6);
  lagSkilt('⛪ Kirkebakken', '#6a4a24', TORG.x - 9, TORG.z + 9, -0.8, 3);
})();
function beboerMål(b) { const h = HUSLISTE[Math.floor(tilf() * HUSLISTE.length)] || TORG; return tilf() < 0.4 ? {x: TORG.x + (tilf() - 0.5) * 14, z: TORG.z + (tilf() - 0.5) * 14} : {x: h.x + (tilf() - 0.5) * 4, z: h.z + (tilf() - 0.5) * 4}; }
/* Mixlingene som ikke er med deg på tur, bor i landsbyen og rusler rundt */
function lagBeboere() {
  if (!STED.landsby) return;
  const hjemme = s.mix.filter(m => !s.lag.includes(m.id)).slice(0, 24);
  hjemme.forEach((m, i) => { const a = ARTER[m.art], g = lagDyr(a.kropp, a.el, m.hatt); g.scale.setScalar(1.3); scene.add(g);
    const p = beboerMål(), b = {m, a, g, x: p.x, z: p.z, mål: beboerMål(), vent: tilf() * 3, rot: tilf() * 6, hilst: 0}; g.position.set(b.x, 0, b.z); beboere.push(b); });
}
/* Bak porten: gylne søyler, svevende lyskuler og det dype havet du kan dykke ned i */
if (STED.porten) (function () {
  const gull = mat(0xffd23f, {emissive: 0x403000}), marmor = mat(0xf4f0ff);
  [[-8, -12], [8, -12], [-14, 6], [14, 8], [40, -30], [-45, 25], [60, 40], [-60, -50], [20, 70], [-25, -75]].forEach(([x, z], i) => {
    const h = 4 + (i % 3) * 1.5, st = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, h, 12), marmor); st.position.set(x, h / 2, z); st.castShadow = true; scene.add(st);
    const t = boks(1.7, 0.4, 1.7, gull); t.position.set(x, h + 0.2, z); scene.add(t);
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), new THREE.MeshBasicMaterial({color: [0xffd23f, 0xffb8ff, 0x9fe8ff][i % 3]})); o.position.set(x, h + 1.4, z); scene.add(o);
    stedAnim.push(dt => { o.position.y = h + 1.4 + Math.sin(performance.now() / 600 + i) * 0.35; });
    hindre.push({x, z, r: 0.8}); });
  /* det dype havet */
  const hav = new THREE.Mesh(new THREE.CircleGeometry(7, 48), new THREE.MeshLambertMaterial({color: 0x0a2a6a, emissive: 0x051a4a})); hav.rotation.x = -Math.PI / 2; hav.position.set(DYKK.x, 0.05, DYKK.z); scene.add(hav);
  const dyp = new THREE.Mesh(new THREE.CircleGeometry(3.2, 36), new THREE.MeshBasicMaterial({color: 0x020814})); dyp.rotation.x = -Math.PI / 2; dyp.position.set(DYKK.x, 0.07, DYKK.z); scene.add(dyp);
  const virvel = new THREE.Mesh(new THREE.RingGeometry(2.6, 6.2, 48, 1, 0, Math.PI * 1.4), new THREE.MeshBasicMaterial({color: 0x5ab0ff, transparent: true, opacity: 0.45, side: THREE.DoubleSide})); virvel.rotation.x = -Math.PI / 2; virvel.position.set(DYKK.x, 0.09, DYKK.z); scene.add(virvel);
  stedAnim.push(dt => { virvel.rotation.z += dt * 1.6; });
  for (let k = 0; k < 16; k++) { const v = k / 16 * Math.PI * 2, st = stein(0.6 + (k % 3) * 0.25, 0x6a6a8a); st.position.set(DYKK.x + Math.cos(v) * 7.6, 0.2, DYKK.z + Math.sin(v) * 7.6); scene.add(st); }
  lagSkilt('🌊 Det dype havet', '#1a3a7a', DYKK.x - 9, DYKK.z - 4, 0.6, 3.2);
  lagSkilt('🚪 Bak porten', '#4a2a7a', 4, -5, -0.3, 3);
})();
const vedDykk = () => !!STED.porten && Math.hypot(sp.x - DYKK.x, sp.z - DYKK.z) < 9;
function dykk() {
  s.demonApen = true; STEDER.demon.apen = true; lagre();
  gnister(sp.x, 0.5, sp.z, 0x5ab0ff, 40, 3);
  melding('🌊 Du dykker ned... dypere... og dypere... 😈', 2000); reisTil('demon');
}
/* Demonverdenen: lavasprekker, demonporter med horn og bobler som stiger opp */
if (STED.demon) (function () {
  const lava = new THREE.MeshBasicMaterial({color: 0xff3a1a}), sort = mat(0x1a0a10), horn = mat(0xe8dcc8);
  for (let i = 0; i < 90; i++) { const v = rnd() * 6.28, r = LEIR + 4 + rnd() * (VERDEN - LEIR - 8), sp_ = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 2 + rnd() * 4), lava); sp_.rotation.set(-Math.PI / 2, 0, rnd() * 6); sp_.position.set(Math.cos(v) * r, 0.04, Math.sin(v) * r); scene.add(sp_); }
  [[0, -14], [30, 30], [-40, 20], [55, -45], [-60, -60], [80, 60]].forEach(([x, z]) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.atan2(x, z); scene.add(g);
    [-1, 1].forEach(sd => { const st = boks(1, 6, 1, sort); st.position.set(sd * 2.4, 3, 0); g.add(st); hindre.push({x: x + Math.cos(g.rotation.y) * sd * 2.4, z: z - Math.sin(g.rotation.y) * sd * 2.4, r: 0.8});
      const h = new THREE.Mesh(new THREE.ConeGeometry(0.35, 2.2, 10), horn); h.position.set(sd * 2.9, 7, 0); h.rotation.z = -sd * 0.5; g.add(h); });
    const b = boks(6.2, 0.9, 1.1, sort); b.position.y = 6.2; g.add(b);
    const o = new THREE.Mesh(new THREE.CircleGeometry(1.8, 24), new THREE.MeshBasicMaterial({color: 0xff2a4a, transparent: true, opacity: 0.55, side: THREE.DoubleSide})); o.position.y = 3.2; o.scale.y = 1.4; g.add(o);
    stedAnim.push(() => { o.material.opacity = 0.4 + Math.sin(performance.now() / 300 + x) * 0.2; }); });
  const l = new THREE.PointLight(0xff2a4a, 1.2, 40); l.position.set(0, 6, 0); scene.add(l);
  bobleP.p = partikkelSky(700, 0x8ad0ff, 0.22);
  lagSkilt('😈 Demonverdenen', '#5a0a1a', 4, -5, -0.3, 3.2);
})();
/* Vulkanen: en stor vulkan med røyk, lavasjøer og gløder i lufta */
if (STED.vulkan) (function () {
  const g = new THREE.ConeGeometry(30, 34, 40, 10, true), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const r = Math.hypot(v.x, v.z); if (v.y > 12) { const k = (v.y - 12) / 5; v.x *= 1 + k * 0.6; v.z *= 1 + k * 0.6; v.y = Math.min(v.y, 15); }
    const n = vstoy(v.x * 0.3, v.y * 0.3, v.z * 0.3) - 0.5; v.x *= 1 + n * 0.25; v.z *= 1 + n * 0.25; p.setXYZ(i, v.x, v.y, v.z); }
  g.translate(0, 17 - 2, 0); g.computeVertexNormals(); farg(g, 0x2a2224, 0x5a4440, 0, 30, 0.5);
  const fjell_ = new THREE.Mesh(g, vcFlat); fjell_.position.set(VULK.x, -15, VULK.z); fjell_.castShadow = true; scene.add(fjell_);
  const krater = new THREE.Mesh(new THREE.CircleGeometry(4.6, 32), new THREE.MeshBasicMaterial({color: 0xff5a1a})); krater.rotation.x = -Math.PI / 2; krater.position.set(VULK.x, 15.05, VULK.z); scene.add(krater);
  hindre.push({x: VULK.x, z: VULK.z, r: 16});
  const rmat = new THREE.MeshLambertMaterial({color: 0x555055, transparent: true, opacity: 0.6}), røyk = [];
  for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(2.5 + (k % 3), 10, 8), rmat); m.userData.t = k / 14; scene.add(m); røyk.push(m); }
  stedAnim.push(dt => røyk.forEach((m, k) => { m.userData.t = (m.userData.t + dt * 0.06) % 1; const t = m.userData.t; m.position.set(VULK.x + Math.sin(k * 2) * 3 + t * 10, 16 + t * 30, VULK.z + Math.cos(k * 3) * 3); m.scale.setScalar(0.6 + t * 1.6); }));
  const lava = new THREE.MeshBasicMaterial({color: 0xff6a1a});
  [[30, 10, 4], [-25, -30, 3.5], [-50, 40, 4.5], [20, 60, 3], [60, 20, 3.5], [-80, -10, 4], [0, -50, 3], [-30, 80, 3.5], [90, -10, 3]].forEach(([x, z, r]) => {
    const pl = new THREE.Mesh(new THREE.CircleGeometry(r, 28), lava); pl.rotation.x = -Math.PI / 2; pl.position.set(x, 0.05, z); scene.add(pl);
    for (let k = 0; k < 9; k++) { const v = k / 9 * Math.PI * 2, st = stein(0.5 + (k % 2) * 0.3, 0x3a3234); st.position.set(x + Math.cos(v) * (r + 0.4), 0.15, z + Math.sin(v) * (r + 0.4)); scene.add(st); }
    hindre.push({x, z, r: r + 0.3}); stedAnim.push(() => { pl.material.color.setHSL(0.05 + Math.sin(performance.now() / 500 + x) * 0.02, 1, 0.55); }); });
  for (let i = 0; i < 60; i++) { const v = rnd() * 6.28, r = LEIR + 4 + rnd() * (VERDEN - LEIR - 8), sp_ = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 2 + rnd() * 3), lava); sp_.rotation.set(-Math.PI / 2, 0, rnd() * 6); sp_.position.set(Math.cos(v) * r, 0.04, Math.sin(v) * r); scene.add(sp_); }
  const l = new THREE.PointLight(0xff6a2a, 1.4, 60); l.position.set(VULK.x, 18, VULK.z); scene.add(l);
  bobleP.p = partikkelSky(500, 0xffa040, 0.16);
  lagSkilt('🌋 Vulkanen', '#8a2a1a', 4, -5, -0.3, 3);
})();
/* Ørkenen: sanddyner, pyramider og en oase med palmer */
if (STED.orken) (function () {
  const sand = 0xe2c486;
  PYRAMIDER.forEach(([x, z, r]) => { const p = new THREE.Mesh(new THREE.ConeGeometry(r, r * 1.3, 4), mat(0xd8b070)); p.rotation.y = Math.PI / 4; p.position.set(x, r * 0.65, z); p.castShadow = true; p.receiveShadow = true; scene.add(p);
    const topp = new THREE.Mesh(new THREE.ConeGeometry(r * 0.12, r * 0.16, 4), mat(0xffd23f, {emissive: 0x403000})); topp.rotation.y = Math.PI / 4; topp.position.set(x, r * 1.3 - r * 0.08, z); scene.add(topp);
    hindre.push({x, z, r: r * 0.85}); });
  const dyneG = farg(klump(6, 14, 0.15, 0.3, 0.22, 3), 0xc8a868, 0xf0d898, -1, 1.5, 0.2);
  for (let i = 0; i < 40; i++) { const v = rnd() * 6.28, r = LEIR + 10 + rnd() * (VERDEN - LEIR - 14), d = new THREE.Mesh(dyneG, vcMat); d.position.set(Math.cos(v) * r, 0, Math.sin(v) * r); d.scale.set(1 + rnd(), 1, 0.6 + rnd() * 0.6); d.rotation.y = rnd() * 6; d.receiveShadow = true; scene.add(d); }
  const O = {x: -30, z: 34};
  const vann = new THREE.Mesh(new THREE.CircleGeometry(5, 32), new THREE.MeshLambertMaterial({color: 0x3ab0d8, emissive: 0x0a3a5a})); vann.rotation.x = -Math.PI / 2; vann.position.set(O.x, 0.05, O.z); scene.add(vann);
  const gress = new THREE.Mesh(new THREE.RingGeometry(5, 7.5, 32), new THREE.MeshLambertMaterial({color: 0x6aa83a})); gress.rotation.x = -Math.PI / 2; gress.position.set(O.x, 0.04, O.z); scene.add(gress);
  hindre.push({x: O.x, z: O.z, r: 5});
  const ps = palmStammeGeo(), pk = palmKroneGeo();
  for (let k = 0; k < 6; k++) { const v = k / 6 * Math.PI * 2, x = O.x + Math.cos(v) * 6.6, z = O.z + Math.sin(v) * 6.6; const st = new THREE.Mesh(ps, vcMat); st.position.set(x, 0, z); st.rotation.y = v; st.castShadow = true; scene.add(st);
    const kr = new THREE.Mesh(pk, palmMat); kr.position.set(x + Math.cos(v) * 0.55, 6, z - Math.sin(v) * 0.55); kr.rotation.y = v; kr.castShadow = true; scene.add(kr); hindre.push({x, z, r: 0.4}); }
  lagSkilt('🏜️ Ørkenen', '#a8782a', 4, -5, -0.3, 3);
  lagSkilt('🌴 Oasen', '#4a8a3a', O.x + 8, O.z - 6, 0.5, 2.6);
})();
function oppdaterSted(dt) {
  stedAnim.forEach(f => f(dt));
  beboere.forEach(b => {
    if (b.vent > 0) { b.vent -= dt; animerDyr(b.g, 0, dt); }
    else { const dx = b.mål.x - b.x, dz = b.mål.z - b.z, a = Math.hypot(dx, dz);
      if (a < 0.6) { b.vent = 2 + tilf() * 5; b.mål = beboerMål(); }
      else { b.x += dx / a * 1.7 * dt; b.z += dz / a * 1.7 * dt; b.rot = Math.atan2(dx, dz); }
      animerDyr(b.g, a < 0.6 ? 0 : 1.7, dt); }
    b.g.position.set(b.x, 0, b.z); b.g.rotation.y = b.rot;
    b.hilst -= dt; if (b.hilst <= 0 && Math.hypot(sp.x - b.x, sp.z - b.z) < 2.6) { b.hilst = 25; melding(`${b.a.ikon} ${b.a.navn} bor her og er glad for å se deg! 💛`, 1800); }
  });
}

/* Mixlinger i tegnefilmstil (Even 11.12: «som Pokémon», men egne figurer): runde, glatte kropper,
   store øyne, sinte bryn og skarpe horn, pigger og hoggtenner */
const TOON = (function () { const d = new Uint8Array([90, 90, 90, 170, 170, 170, 255, 255, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RGBFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = farge => new THREE.MeshToonMaterial({color: farge, gradientMap: TOON});
const KULE = new THREE.SphereGeometry(1, 22, 16);
function kule(rx, ry, rz, m) { const x = new THREE.Mesh(KULE, m); x.scale.set(rx, ry, rz); x.castShadow = true; return x; }
function spiss(r, h, m) { const x = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), m); x.castShadow = true; return x; }
function lys(farge, f) { return new THREE.Color(farge).lerp(new THREE.Color(0xffffff), f).getHex(); }
/* Hatter (Even 11.12: «hatter på dyrene», med engle- og demonhatter) */
const HATTER = {nisse: {navn: 'Nisselue', ikon: '🎅'}, glorie: {navn: 'Engleglorie', ikon: '😇'}, demon: {navn: 'Demonhorn', ikon: '😈'}, krone: {navn: 'Krone', ikon: '👑'}, cowboy: {navn: 'Cowboyhatt', ikon: '🤠'}, caps: {navn: 'Caps', ikon: '🧢'}, floss: {navn: 'Flosshatt', ikon: '🎩'}};
function lagHatt(H, hr) {
  const g = new THREE.Group(); g.position.set(0, hr * 0.62, -hr * 0.05);
  const add = (m, x, y, z) => { m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; g.add(m); return m; };
  const syl = (rt, rb, h, m, seg) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 20), m);
  if (H === 'nisse') { const lm = toon(0xd92a2a), hv = toon(0xffffff); g.rotation.set(-0.35, 0, 0.15);
    add(new THREE.Mesh(new THREE.ConeGeometry(hr * 0.62, hr * 1.3, 16), lm), 0, hr * 0.6); const kant = add(new THREE.Mesh(new THREE.TorusGeometry(hr * 0.6, hr * 0.12, 8, 20), hv)); kant.rotation.x = Math.PI / 2; add(kule(hr * 0.17, hr * 0.17, hr * 0.17, hv), 0, hr * 1.28); }
  if (H === 'glorie') { const r = add(new THREE.Mesh(new THREE.TorusGeometry(hr * 0.55, hr * 0.08, 8, 28), new THREE.MeshBasicMaterial({color: 0xfff27a})), 0, hr * 0.75); r.rotation.x = Math.PI / 2; r.castShadow = false; }
  if (H === 'demon') { const rm = toon(0xc81e1e); [-1, 1].forEach(sd => { const a = add(new THREE.Mesh(new THREE.ConeGeometry(hr * 0.16, hr * 0.7, 10), rm), sd * hr * 0.42, hr * 0.25); a.rotation.z = -sd * 0.5;
    const b = add(new THREE.Mesh(new THREE.ConeGeometry(hr * 0.08, hr * 0.4, 8), rm), sd * hr * 0.75, hr * 0.62); b.rotation.z = sd * 0.3; }); }
  if (H === 'krone') { const gm = toon(0xffc82a); add(syl(hr * 0.5, hr * 0.45, hr * 0.32, gm), 0, hr * 0.12);
    for (let k = 0; k < 6; k++) { const v = k / 6 * Math.PI * 2; add(new THREE.Mesh(new THREE.ConeGeometry(hr * 0.1, hr * 0.3, 6), gm), Math.cos(v) * hr * 0.47, hr * 0.42, Math.sin(v) * hr * 0.47); add(kule(hr * 0.06, hr * 0.06, hr * 0.06, toon([0xd92a2a, 0x2a7ad9, 0x2aa84a][k % 3])), Math.cos(v) * hr * 0.5, hr * 0.14, Math.sin(v) * hr * 0.5); } }
  if (H === 'cowboy') { const bm = toon(0x8a5a2a); const br = add(syl(hr * 1.05, hr * 1.05, hr * 0.06, bm, 28)); br.scale.z = 0.85; add(syl(hr * 0.42, hr * 0.5, hr * 0.55, bm), 0, hr * 0.28); add(syl(hr * 0.51, hr * 0.51, hr * 0.1, toon(0x3a2010)), 0, hr * 0.08); }
  if (H === 'caps') { const cm = toon(0x2a6ad9); add(new THREE.Mesh(new THREE.SphereGeometry(hr * 0.6, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), cm)); const sk = add(syl(hr * 0.5, hr * 0.5, hr * 0.05, cm, 18), 0, 0, hr * 0.55); sk.scale.z = 0.7; add(kule(hr * 0.08, hr * 0.05, hr * 0.08, toon(0xffffff)), 0, hr * 0.6); }
  if (H === 'floss') { const sm = toon(0x18161e); add(syl(hr * 0.8, hr * 0.8, hr * 0.06, sm, 24)); add(syl(hr * 0.45, hr * 0.42, hr * 0.85, sm), 0, hr * 0.43); add(syl(hr * 0.46, hr * 0.46, hr * 0.15, toon(0xd92a2a)), 0, hr * 0.12); }
  return g;
}
function lagDyr(o, el, hatt) {
  const F = o.form || 'firbent';
  const g = new THREE.Group(), kropp = new THREE.Group(); g.add(kropp);
  const elF = EL[el].farge;
  const m = toon(o.farge), m2 = toon(o.farge2 || o.farge), mage = toon(lys(o.farge, 0.55)), rosa = toon(0xf7a6b8), oransj = toon(0xffa020);
  const skarp = toon(lys(elF, 0.15)), ben_ = toon(0xfff4dc), svart = new THREE.MeshBasicMaterial({color: 0x161320}), hvit = new THREE.MeshBasicMaterial({color: 0xffffff}), hvitT = toon(0xffffff);
  const legg = (mesh, x, y, z, foreldre) => { mesh.position.set(x, y, z); (foreldre || kropp).add(mesh); return mesh; };
  const by = o.ben + o.h / 2;
  const hr = o.hode * 0.62, hode = new THREE.Group(); kropp.add(hode);
  /* kropp og plassering av hodet etter dyreform */
  if (F === 'ugle' || F === 'pingvin') { legg(kule(o.b * 0.55, o.h * 0.6, o.l * 0.55, m), 0, by, 0); legg(kule(o.b * 0.4, o.h * 0.42, o.l * 0.3, F === 'pingvin' ? hvitT : mage), 0, by - o.h * 0.05, o.l * 0.28); hode.position.set(0, o.ben + o.h + hr * 0.55, 0.05); }
  else if (F === 'and') { legg(kule(o.b * 0.55, o.h * 0.5, o.l * 0.6, m), 0, by, 0); legg(kule(o.b * 0.42, o.h * 0.35, o.l * 0.4, mage), 0, by - o.h * 0.12, o.l * 0.15); legg(kule(hr * 0.45, hr * 0.9, hr * 0.45, m), 0, by + o.h * 0.45, o.l * 0.4); hode.position.set(0, by + o.h * 0.55 + hr * 0.9, o.l * 0.45); }
  else if (F === 'snegl') { legg(kule(o.b * 0.45, o.h * 0.4, o.l * 0.62, m), 0, o.h * 0.35, 0);
    const hus = legg(kule(o.b * 0.62, o.b * 0.66, o.b * 0.6, m2), 0, o.h * 0.6 + o.b * 0.5, -o.l * 0.12);
    for (let k = 0; k < 2; k++) { const sp = new THREE.Mesh(new THREE.TorusGeometry(o.b * (0.42 - k * 0.2), 0.05, 8, 24), toon(lys(o.farge2, 0.35))); sp.rotation.y = Math.PI / 2; legg(sp, o.b * 0.6 - k * 0.02, hus.position.y, hus.position.z); const sp2 = sp.clone(); legg(sp2, -o.b * 0.6 + k * 0.02, hus.position.y, hus.position.z); }
    hode.position.set(0, o.h * 0.55, o.l * 0.55); }
  else if (F === 'blekk') { legg(kule(o.b * 0.62, o.h * 0.62, o.l * 0.62, m), 0, o.ben + o.h * 0.55, 0); legg(kule(o.b * 0.4, o.h * 0.35, o.l * 0.3, mage), 0, o.ben + o.h * 0.35, o.l * 0.38); hode.position.set(0, o.ben + o.h * 0.5, o.l * 0.32); }
  else if (F === 'gorilla') { const t = legg(kule(o.b * 0.62, o.h * 0.62, o.l * 0.5, m), 0, by + o.h * 0.1, 0); t.rotation.x = -0.4;
    legg(kule(o.b * 0.75, o.h * 0.3, o.l * 0.38, m), 0, by + o.h * 0.42, o.l * 0.12);
    legg(kule(o.b * 0.4, o.h * 0.4, o.l * 0.22, toon(o.ansikt)), 0, by + o.h * 0.05, o.l * 0.32); hode.position.set(0, by + o.h * 0.6, o.l * 0.42); }
  else if (F === 'hai') { const kr = legg(kule(o.b * 0.55, o.h * 0.55, o.l * 0.62, m), 0, by, 0); kr.rotation.x = -0.08; legg(kule(o.b * 0.45, o.h * 0.38, o.l * 0.5, m2), 0, by - o.h * 0.18, o.l * 0.05);
    const ry = spiss(0.12 + o.b * 0.12, 0.85, m); ry.rotation.x = -0.5; legg(ry, 0, by + o.h * 0.62, -o.l * 0.05);
    [-1, 1].forEach(sd => { const sf = kule(0.42, 0.05, 0.2, m); sf.rotation.set(0.2, sd * 0.5, -sd * 0.5); legg(sf, sd * o.b * 0.6, by - o.h * 0.1, o.l * 0.15); });
    hode.position.set(0, by + o.h * 0.05, o.l * 0.55); }
  else if (F === 'frosk') { legg(kule(o.b * 0.6, o.h * 0.6, o.l * 0.55, m), 0, by, -o.l * 0.05); legg(kule(o.b * 0.45, o.h * 0.4, o.l * 0.35, mage), 0, by - o.h * 0.15, o.l * 0.2); hode.position.set(0, by + o.h * 0.25, o.l * 0.38); }
  else { legg(kule(o.b * 0.58, o.h * 0.62, o.l * 0.55, m), 0, by, 0); legg(kule(o.b * 0.42, o.h * 0.45, o.l * 0.35, mage), 0, by - o.h * 0.08, o.l * 0.25); hode.position.set(0, o.ben + o.h * 0.95 + (o.hals || 0), o.l * 0.5);
    if (o.hals) { const h = kule(o.b * 0.25, o.hals * 0.8, o.b * 0.25, m); h.rotation.x = 0.35; legg(h, 0, o.ben + o.h * 0.75 + o.hals * 0.4, o.l * 0.42); } }
  /* hodet */
  if (F !== 'blekk') { const ho = F === 'frosk' ? kule(hr * 1.35, hr * 0.75, hr * 0.95, m) : F === 'hai' ? kule(hr * 0.9, hr * 0.78, hr * 1.3, m) : kule(hr, hr * 0.92, hr * 0.9, m); hode.add(ho); }
  /* snute, nebb og nese */
  let front = hr * 0.72, munnZ = hr * 0.85, munnY = -hr * 0.4, tenner = ['bjorn', 'rev', 'katt', 'mus', 'frosk', 'ulv', 'drage', 'flaggermus', 'love'].includes(F);
  if (F === 'blekk') { front = hr * 0.55; munnZ = o.l * 0.32; }
  if (['rev', 'katt', 'mus', 'hjort', 'ulv', 'drage', 'love'].includes(F)) { const L = {rev: 0.75, katt: 0.4, mus: 0.6, hjort: 0.65, ulv: 0.7, drage: 0.75, love: 0.5}[F];
    const sn = kule(hr * 0.42, hr * 0.34, hr * L, F === 'rev' ? toon(0xfff1e0) : m); sn.rotation.x = 0.15; legg(sn, 0, -hr * 0.25, hr * 0.6, hode);
    if (o.nese) legg(kule(hr * 0.2, hr * 0.18, hr * 0.18, new THREE.MeshBasicMaterial({color: o.nese})), 0, -hr * 0.18, hr * (0.6 + L * 0.95), hode); else legg(kule(hr * 0.12, hr * 0.1, hr * 0.1, svart), 0, -hr * 0.18, hr * (0.6 + L * 0.95), hode); munnZ = hr * (0.5 + L * 0.8); munnY = -hr * 0.45; }
  if (F === 'bjorn') { legg(kule(hr * 0.45, hr * 0.35, hr * 0.35, mage), 0, -hr * 0.3, hr * 0.72, hode); legg(kule(hr * 0.17, hr * 0.12, hr * 0.1, svart), 0, -hr * 0.15, hr * 1.04, hode); munnZ = hr * 0.98; munnY = -hr * 0.52; }
  if (F === 'gris') { const tr = new THREE.Mesh(new THREE.CylinderGeometry(hr * 0.32, hr * 0.36, hr * 0.3, 18), rosa); tr.rotation.x = Math.PI / 2; legg(tr, 0, -hr * 0.2, hr * 0.92, hode);
    [-1, 1].forEach(sd => legg(kule(hr * 0.06, hr * 0.1, hr * 0.04, svart), sd * hr * 0.12, -hr * 0.2, hr * 1.08, hode)); munnZ = hr * 0.85; munnY = -hr * 0.55; }
  if (F === 'and') { const n1 = kule(hr * 0.42, hr * 0.12, hr * 0.62, oransj); legg(n1, 0, -hr * 0.12, hr * 0.95, hode); const n2 = kule(hr * 0.38, hr * 0.08, hr * 0.52, oransj); legg(n2, 0, -hr * 0.27, hr * 0.9, hode); munnZ = -9; }
  if (F === 'ugle') { [-1, 1].forEach(sd => { const sk = kule(hr * 0.42, hr * 0.42, hr * 0.12, toon(lys(o.farge, 0.45))); legg(sk, sd * hr * 0.38, hr * 0.1, hr * 0.78, hode); });
    const ne = spiss(hr * 0.12, hr * 0.35, oransj); ne.rotation.x = Math.PI * 0.85; legg(ne, 0, -hr * 0.2, hr * 0.95, hode); front = hr * 0.84; munnZ = -9; }
  if (F === 'pingvin') { const ne = spiss(hr * 0.13, hr * 0.45, oransj); ne.rotation.x = Math.PI / 2; legg(ne, 0, -hr * 0.15, hr * 1.05, hode); munnZ = -9; }
  if (F === 'drage') [-1, 1].forEach(sd => legg(kule(hr * 0.05, hr * 0.05, hr * 0.05, svart), sd * hr * 0.12, -hr * 0.12, hr * 1.25, hode));
  if (F === 'hare') { legg(kule(hr * 0.1, hr * 0.08, hr * 0.08, rosa), 0, -hr * 0.12, hr * 0.92, hode); [-1, 1].forEach(sd => legg(kule(hr * 0.08, hr * 0.14, hr * 0.04, hvitT), sd * hr * 0.08, -hr * 0.5, hr * 0.85, hode)); munnY = -hr * 0.35; }
  if (F === 'gorilla') { const am = toon(o.ansikt); legg(kule(hr * 0.66, hr * 0.62, hr * 0.42, am), 0, -hr * 0.12, hr * 0.6, hode); legg(kule(hr * 0.52, hr * 0.36, hr * 0.32, am), 0, -hr * 0.42, hr * 0.78, hode);
    legg(kule(hr * 0.82, hr * 0.17, hr * 0.28, m), 0, hr * 0.42, hr * 0.62, hode);
    [-1, 1].forEach(sd => { legg(kule(hr * 0.07, hr * 0.05, hr * 0.04, svart), sd * hr * 0.1, -hr * 0.3, hr * 1.08, hode); legg(kule(hr * 0.16, hr * 0.2, hr * 0.08, am), sd * hr * 0.95, hr * 0.05, 0, hode); });
    front = hr * 0.78; munnZ = hr * 1.06; munnY = -hr * 0.55; tenner = true; }
  if (F === 'frosk') { front = hr * 0.5; munnZ = hr * 0.92; munnY = -hr * 0.2; }
  if (F === 'hai') { legg(kule(hr * 0.75, hr * 0.35, hr * 0.9, m2), 0, -hr * 0.42, hr * 0.25, hode); front = hr * 0.98; munnZ = hr * 1.12; munnY = -hr * 0.38;
    for (let k = 0; k < 7; k++) { const t = spiss(hr * 0.06, hr * 0.18, ben_); t.rotation.x = Math.PI; const v = (k - 3) * 0.28; legg(t, Math.sin(v) * hr * 0.55, munnY - hr * 0.06, munnZ - (1 - Math.cos(v)) * hr * 0.9 + 0.02, hode); }
    [-1, 1].forEach(sd => { for (let k = 0; k < 3; k++) { const gl = kule(hr * 0.03, hr * 0.28, hr * 0.03, svart); gl.castShadow = false; legg(gl, sd * hr * 0.82, -hr * 0.05, -hr * 0.25 - k * hr * 0.2, hode); } }); }
  /* øyne: store, med glans og sinte bryn (sneglen har øyne på stilker, frosken oppå hodet) */
  const oR = hr * (F === 'ugle' ? 0.34 : F === 'frosk' ? 0.36 : F === 'blekk' ? 0.28 : 0.28);
  [-1, 1].forEach(sd => {
    let x = sd * hr * (F === 'frosk' ? 0.7 : F === 'blekk' ? 0.35 : F === 'hai' ? 0.5 : 0.42), y = hr * 0.18, z = front;
    if (F === 'frosk') { y = hr * 0.75; z = hr * 0.25; legg(kule(oR * 1.2, oR * 1.15, oR * 1.15, m), x, y, z - 0.04, hode); }
    if (F === 'blekk') { y = o.h * 0.15; z = o.l * 0.25; }
    if (F === 'snegl') { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, hr * 1.4, 8), m); st.rotation.z = -sd * 0.3; legg(st, x * 0.7 + sd * hr * 0.2, hr * 0.9, 0, hode); x = sd * hr * 0.7; y = hr * 1.6; z = hr * 0.05; }
    legg(kule(oR * 0.85, oR, oR * 0.55, hvit), x, y, z + oR * 0.3, hode).castShadow = false;
    if (F === 'ugle') legg(kule(oR * 0.68, oR * 0.78, oR * 0.3, new THREE.MeshBasicMaterial({color: 0xff9a1a})), x, y, z + oR * 0.62, hode);
    legg(kule(oR * 0.5, oR * 0.62, oR * 0.3, svart), x - sd * oR * 0.08, y - oR * 0.05, z + oR * 0.72, hode).castShadow = false;
    legg(kule(oR * 0.16, oR * 0.16, oR * 0.1, hvit), x + oR * 0.18, y + oR * 0.25, z + oR * 0.95, hode).castShadow = false;
    const br = kule(oR * 0.95, oR * 0.18, oR * 0.2, svart); br.castShadow = false; br.rotation.z = sd * 0.5; legg(br, x + sd * oR * 0.05, y + oR * 0.95, z + oR * 0.45, hode);
  });
  /* munn, hoggtenner og værhår */
  if (munnZ > -5) { const munn = kule(hr * (F === 'frosk' ? 0.8 : F === 'hai' ? 0.55 : 0.28), hr * 0.06, hr * 0.08, svart); munn.castShadow = false; legg(munn, 0, munnY, munnZ, hode);
    if (tenner) [-1, 1].forEach(sd => { const t = spiss(hr * 0.06, hr * 0.2, ben_); t.rotation.x = Math.PI; legg(t, sd * hr * (F === 'frosk' ? 0.4 : 0.15), munnY - hr * 0.1, munnZ + 0.01, hode); }); }
  if (['katt', 'mus', 'rev'].includes(F)) [-1, 1].forEach(sd => { for (let k = 0; k < 3; k++) { const v = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, hr * 0.9, 3), svart); v.rotation.z = Math.PI / 2 + (k - 1) * 0.2 * sd; legg(v, sd * hr * 0.5, -hr * 0.25 + (k - 1) * 0.04, munnZ - hr * 0.15, hode); } });
  /* ører */
  if (F === 'hare') [-1, 1].forEach(sd => { const ø = new THREE.Group(); ø.position.set(sd * hr * 0.3, hr * 0.7, -hr * 0.1); ø.rotation.z = -sd * 0.18; ø.rotation.x = -0.15; hode.add(ø);
    legg(kule(hr * 0.2, hr * 0.95, hr * 0.11, m), 0, hr * 0.85, 0, ø); legg(kule(hr * 0.11, hr * 0.75, hr * 0.05, rosa), 0, hr * 0.85, hr * 0.08, ø); });
  if (F === 'mus') [-1, 1].forEach(sd => { legg(kule(hr * 0.48, hr * 0.48, hr * 0.08, m), sd * hr * 0.72, hr * 0.7, -hr * 0.1, hode); legg(kule(hr * 0.32, hr * 0.32, hr * 0.05, rosa), sd * hr * 0.72, hr * 0.7, -hr * 0.03, hode); });
  if (F === 'love') { /* manke: mange tuster rundt hodet */
    for (let k = 0; k < 14; k++) { const v = k / 14 * Math.PI * 2, t = kule(hr * 0.42, hr * 0.42, hr * 0.32, m2); t.position.set(Math.cos(v) * hr * 0.95, Math.sin(v) * hr * 0.92 + hr * 0.05, -hr * 0.25); hode.add(t); }
    legg(kule(hr * 1.05, hr * 1.0, hr * 0.5, m2), 0, 0, -hr * 0.45, hode);
    [-1, 1].forEach(sd => legg(kule(hr * 0.22, hr * 0.22, hr * 0.1, m), sd * hr * 0.62, hr * 0.78, hr * 0.05, hode)); }
  if (F === 'bjorn') [-1, 1].forEach(sd => { legg(kule(hr * 0.27, hr * 0.27, hr * 0.12, m), sd * hr * 0.68, hr * 0.72, -hr * 0.05, hode); legg(kule(hr * 0.15, hr * 0.15, hr * 0.05, m2), sd * hr * 0.68, hr * 0.72, hr * 0.06, hode); });
  if (F === 'flaggermus') [-1, 1].forEach(sd => { const ø = spiss(hr * 0.38, hr * 1.2, m); ø.rotation.z = -sd * 0.35; legg(ø, sd * hr * 0.55, hr * 1.1, -hr * 0.05, hode); const in_ = spiss(hr * 0.22, hr * 0.8, m2); in_.rotation.z = -sd * 0.35; legg(in_, sd * hr * 0.58, hr * 1.05, hr * 0.06, hode); });
  if (F === 'rev' || F === 'katt' || F === 'ulv') [-1, 1].forEach(sd => { const H = F === 'rev' ? hr * 0.95 : F === 'ulv' ? hr * 0.75 : hr * 0.6, ø = spiss(hr * (F === 'katt' ? 0.26 : 0.32), H, m); ø.rotation.z = -sd * 0.25; legg(ø, sd * hr * 0.5, hr * 0.7 + H * 0.4, -hr * 0.05, hode);
    const tupp = spiss(hr * 0.12, H * 0.35, F === 'katt' ? toon(lys(o.farge2, 0.2)) : m2); tupp.rotation.z = -sd * 0.25; legg(tupp, sd * hr * (0.5 + 0.25 * 0.6), hr * 0.7 + H * 0.82, -hr * 0.05, hode); });
  if (F === 'gris') [-1, 1].forEach(sd => { const ø = spiss(hr * 0.28, hr * 0.5, m); ø.rotation.set(1.1, 0, -sd * 0.5); legg(ø, sd * hr * 0.55, hr * 0.7, hr * 0.15, hode); });
  if (F === 'hjort') [-1, 1].forEach(sd => { const ø = kule(hr * 0.4, hr * 0.15, hr * 0.12, m); ø.rotation.z = sd * 0.4; legg(ø, sd * hr * 0.95, hr * 0.45, -hr * 0.1, hode); });
  if (F === 'ugle') [-1, 1].forEach(sd => { const ø = spiss(hr * 0.15, hr * 0.5, m2); ø.rotation.z = -sd * 0.45; legg(ø, sd * hr * 0.6, hr * 0.85, 0, hode); });
  /* bein */
  const ben = [];
  if (F === 'blekk') {
    for (let i = 0; i < 8; i++) { const v = i / 8 * Math.PI * 2, p = new THREE.Group(); p.position.set(Math.cos(v) * o.b * 0.4, o.ben + 0.1, Math.sin(v) * o.l * 0.4);
      const a = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, o.ben + 0.2, 8), m2), b = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.02, 0.35, 8), m2);
      a.position.y = -(o.ben + 0.2) / 2; b.position.set(0, -(o.ben + 0.2) - 0.1, 0.1); b.rotation.x = -1.1; p.add(a, b); a.castShadow = b.castShadow = true;
      p.rotation.y = -v + Math.PI / 2; p.rotateX(0.55); kropp.add(p); ben.push(p); }
  } else if (F === 'and' || F === 'ugle' || F === 'pingvin') {
    [-1, 1].forEach(sd => { const p = new THREE.Group(); p.position.set(sd * o.b * 0.25, o.ben + 0.02, 0); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, o.ben + 0.05, 8), oransj); l.position.y = -o.ben / 2; p.add(l);
      if (F !== 'ugle') { const fot = kule(0.2, 0.03, 0.24, oransj); fot.position.set(0, -o.ben, 0.12); p.add(fot); } else [-1, 0, 1].forEach(k => { const klo = spiss(0.04, 0.2, svart); klo.position.set(k * 0.08, -o.ben, 0.12); klo.rotation.x = Math.PI / 2; p.add(klo); });
      kropp.add(p); ben.push(p); });
  } else if (F === 'frosk') {
    [-1, 1].forEach(sd => { const p = new THREE.Group(); p.position.set(sd * o.b * 0.42, by - o.h * 0.1, o.l * 0.25); const l = kule(0.1, 0.2, 0.1, m); l.position.y = -0.12; p.add(l); const fot = kule(0.16, 0.04, 0.16, m2); fot.position.set(sd * 0.05, -o.ben - o.h * 0.35, 0.08); p.add(fot); kropp.add(p); ben.push(p); });
    [-1, 1].forEach(sd => { const p = new THREE.Group(); p.position.set(sd * o.b * 0.55, by - o.h * 0.15, -o.l * 0.25); p.add(kule(0.25, 0.22, 0.38, m)); const fot = kule(0.2, 0.04, 0.36, m2); fot.position.set(sd * 0.1, -o.h * 0.3, 0.2); p.add(fot); kropp.add(p); ben.push(p); });
  } else if (F === 'gorilla') {
    const arm = by + o.h * 0.4, am = toon(o.ansikt);
    [-1, 1].forEach(sd => { const p = new THREE.Group(); p.position.set(sd * o.b * 0.62, arm, o.l * 0.22); p.rotation.z = -sd * 0.12;
      const ov = kule(0.24 + o.b * 0.06, arm * 0.32, 0.24 + o.b * 0.06, m); ov.position.y = -arm * 0.28; p.add(ov);
      const un = kule(0.2 + o.b * 0.05, arm * 0.3, 0.2 + o.b * 0.05, m); un.position.y = -arm * 0.7; p.add(un);
      const neve = kule(0.24, 0.18, 0.26, am); neve.position.set(0, -arm + 0.12, 0.06); p.add(neve); p.userData.neve = neve.position;
      kropp.add(p); ben.push(p); });
    [-1, 1].forEach(sd => { const p = new THREE.Group(); p.position.set(sd * o.b * 0.38, o.ben + 0.05, -o.l * 0.25);
      const l = kule(0.22, (o.ben + 0.15) / 2, 0.22, m); l.position.y = -(o.ben + 0.05) / 2; p.add(l); const fot = kule(0.2, 0.08, 0.26, am); fot.position.set(0, -o.ben, 0.06); p.add(fot); kropp.add(p); ben.push(p); });
  } else if (F !== 'snegl') {
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => { const p = new THREE.Group(); p.position.set(sx * o.b * 0.36, o.ben + 0.05, sz * o.l * 0.3);
      const tykk = F === 'hjort' ? 0.07 : 0.13 + o.b * 0.06;
      const benM = F === 'rev' ? m2 : m; const l = kule(tykk, (o.ben + 0.12) / 2, tykk, benM); l.position.y = -(o.ben + 0.05) / 2; p.add(l);
      const lang = F === 'hare' && sz < 0 ? 2.2 : 1;
      const fot = F === 'hjort' ? kule(0.08, 0.07, 0.1, svart) : F === 'gris' ? kule(0.12, 0.08, 0.12, toon(0x5a3a2a)) : kule(0.15 + o.b * 0.06, 0.08, (0.2 + o.b * 0.05) * lang, benM); fot.position.set(0, -o.ben, 0.05 * lang); p.add(fot);
      if (!['hjort', 'gris', 'hare'].includes(F)) [-1, 0, 1].forEach(k => { const klo = spiss(0.035, 0.12, ben_); klo.position.set(k * 0.07, -o.ben, 0.25 + o.b * 0.04); klo.rotation.x = Math.PI / 2; p.add(klo); });
      kropp.add(p); ben.push(p); });
  }
  /* hale */
  const hale = new THREE.Group(); hale.position.set(0, by + o.h * 0.1, -o.l * 0.45); kropp.add(hale);
  if (F === 'hare') legg(kule(0.2, 0.2, 0.18, hvitT), 0, 0.05, -0.08, hale);
  else if (F === 'gris') { const k = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.035, 8, 16, Math.PI * 1.6), rosa); legg(k, 0, 0.05, -0.1, hale); }
  else if (F === 'mus' && o.buskhale) { const b = kule(0.22, 0.5, 0.22, m2); b.rotation.x = -0.3; legg(b, 0, 0.45, -0.25, hale); legg(kule(0.2, 0.22, 0.2, m2), 0, 0.95, -0.1, hale); }
  else if (F === 'hai') { const a = kule(0.18, 0.2, 0.5, m); legg(a, 0, 0, -0.3, hale);
    const ø = spiss(0.12, 0.8, m); ø.rotation.x = -0.75; legg(ø, 0, 0.3, -0.85, hale); const n = spiss(0.1, 0.55, m); n.rotation.x = -2.4; legg(n, 0, -0.2, -0.8, hale); }
  else if (F === 'love') { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, 1.1, 8), m); a.rotation.x = 0.7; legg(a, 0, 0.4, -0.45, hale); legg(kule(0.16, 0.2, 0.16, m2), 0, 0.85, -0.85, hale); }
  else if (F === 'mus' || F === 'katt') { const L = F === 'mus' ? 1.1 : 0.9; const a = new THREE.Mesh(new THREE.CylinderGeometry(0.03, F === 'katt' ? 0.07 : 0.05, L, 8), F === 'mus' ? rosa : m); a.rotation.x = F === 'katt' ? 0.6 : -1.2; legg(a, 0, L * (F === 'katt' ? 0.4 : 0.1), -L * 0.4, hale); }
  else if (F === 'rev' || F === 'ulv') { const b = kule(0.24, 0.24, 0.6, m); b.rotation.x = 0.5; legg(b, 0, 0.2, -0.45, hale); const t = kule(0.16, 0.16, 0.2, F === 'rev' ? hvitT : m2); legg(t, 0, 0.45, -0.95, hale); }
  else if (F === 'drage') { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.2, 1.4, 10), m); a.rotation.x = -1.25; a.castShadow = true; legg(a, 0, -0.1, -0.65, hale); const sp_ = spiss(0.16, 0.35, skarp); sp_.rotation.x = -1.6; legg(sp_, 0, -0.32, -1.38, hale); }
  else if (F === 'bjorn' || F === 'hjort') legg(kule(0.12, 0.12, 0.1, F === 'hjort' ? hvitT : m), 0, 0, -0.02, hale);
  else if (F === 'and') { const t = spiss(0.12, 0.3, m); t.rotation.x = -2.3; legg(t, 0, 0.05, -0.1, hale); }
  else if (F === 'ugle') for (let k = -1; k <= 1; k++) { const f = kule(0.09, 0.03, 0.3, m2); f.rotation.set(0.6, k * 0.35, 0); legg(f, k * 0.08, -o.h * 0.25, -0.12, hale); }
  /* skarpe og spesielle detaljer */
  if (o.kappe) { const km = toon(o.kappe); km.side = THREE.DoubleSide; const k = kule(o.b * 0.7, o.h * 0.75, 0.08, km); k.rotation.x = 0.25; legg(k, 0, by + o.h * 0.05, -o.l * 0.42);
    const kr = new THREE.Mesh(new THREE.TorusGeometry(o.b * 0.42, 0.08, 8, 20), toon(0xffd23f)); kr.rotation.x = Math.PI / 2; legg(kr, 0, by + o.h * 0.55, o.l * 0.05); }
  if (o.rustning) { const rm = toon(0x8a8f9a); [-1, 1].forEach(sd => { const sk = kule(0.42, 0.22, 0.42, rm); legg(sk, sd * o.b * 0.66, by + o.h * 0.5, o.l * 0.12); const sp_ = spiss(0.1, 0.4, rm); legg(sp_, sd * o.b * 0.66, by + o.h * 0.75, o.l * 0.12); });
    legg(kule(o.b * 0.5, o.h * 0.4, 0.1, rm), 0, by + o.h * 0.1, o.l * 0.4); }
  if (o.kvister) [-1, 1].forEach(sd => { const k = spiss(0.07, 0.6, toon(0x5a3a20)); k.rotation.z = -sd * 0.5; legg(k, sd * hr * 0.35, hr * 1.0, -hr * 0.2, hode); legg(kule(0.18, 0.06, 0.14, m2), sd * hr * 0.62, hr * 1.25, -hr * 0.2, hode); });
  /* hatt: valgt av spilleren, ellers nisselue på jule-Mixlinger */
  const H = hatt ? (hatt === 'ingen' ? null : hatt) : (o.lue ? 'nisse' : o.hatt0 || null);
  if (H) { const ht = lagHatt(H, hr); hode.add(ht);
    if (H === 'glorie' || H === 'demon') [-1, 1].forEach(sd => { const vm = H === 'glorie' ? toon(0xffffff) : toon(0x3a1020), v = new THREE.Group(); v.position.set(sd * o.b * 0.25, by + o.h * 0.35, -o.l * 0.2); kropp.add(v);
      for (let k = 0; k < 3; k++) { const f = H === 'glorie' ? kule(0.32 - k * 0.07, 0.06, 0.16, vm) : spiss(0.1, 0.55 - k * 0.1, vm); f.position.set(sd * (0.25 + k * 0.16), 0.12 + k * 0.1, -0.05 - k * 0.05); f.rotation.z = -sd * (H === 'glorie' ? 0.4 + k * 0.25 : 1.2 + k * 0.3); v.add(f); } }); }
  if (o.skjerf) { const sm = toon(o.skjerf), r = new THREE.Mesh(new THREE.TorusGeometry(o.b * 0.3, 0.09, 8, 20), sm); r.rotation.x = Math.PI / 2 + 0.5; legg(r, 0, o.ben + o.h * 0.8, o.l * 0.42);
    const e = kule(0.1, 0.28, 0.05, sm); e.rotation.z = 0.3; legg(e, o.b * 0.2, o.ben + o.h * 0.55, o.l * 0.55); }
  if (o.tigerstriper) { const gm = toon(o.farge2);
    for (let k = 0; k < 5; k++) { const z = o.l * (0.3 - k * 0.14), f = Math.sqrt(Math.max(0.15, 1 - Math.pow(z / (o.l * 0.55), 2))); legg(kule(o.b * 0.58 * f + 0.04, o.h * 0.62 * f + 0.04, 0.05, gm), 0, by, z); }
    for (let k = -1; k <= 1; k++) { const st = kule(hr * 0.06, hr * 0.22, hr * 0.06, gm); st.rotation.z = k * 0.35; st.rotation.x = 0.5; legg(st, k * hr * 0.22, hr * 0.55, hr * 0.68, hode); } }
  if (o.striper) { const lm = new THREE.MeshBasicMaterial({color: o.farge2}); const P = [[0.9, 0.3, 0.5], [-0.9, 0.2, 0.3], [0.7, 0.6, -0.4], [-0.75, 0.55, -0.3], [0.3, 0.9, -0.2], [-0.35, 0.85, 0.1], [0.85, -0.2, -0.1], [-0.85, -0.25, 0.1]];
    P.forEach(([x, y, z], i) => { const st = kule(0.06, 0.3, 0.05, lm); st.rotation.set(i * 0.7, 0, 0.5 + i); st.castShadow = false; legg(st, x * o.b * 0.58, by + o.h * 0.1 + y * o.h * 0.5, z * o.l * 0.45); }); }
  if (o.blader) { const bm = toon(o.farge2), bm2 = toon(lys(o.farge2, 0.25));
    for (let i = 0; i < 9; i++) { const v = i / 9 * Math.PI * 2, bl = kule(0.42, 0.06, 0.22, i % 2 ? bm : bm2); bl.rotation.set(0.3, v, 0.4); legg(bl, Math.cos(v) * o.b * 0.45, by + o.h * 0.68 + (i % 3) * 0.06, -o.l * 0.05 + Math.sin(v) * o.l * 0.3); }
    for (let i = 0; i < 5; i++) { const bl = kule(hr * 0.42, hr * 0.08, hr * 0.22, i % 2 ? bm : bm2); bl.rotation.set(-0.5, (i - 2) * 0.5, 0); legg(bl, (i - 2) * hr * 0.28, hr * 0.85, -hr * 0.1, hode); } }
  if (o.sopp) for (let i = 0; i < 3; i++) { const z = o.l * 0.15 - i * o.l * 0.25, x = (i - 1) * 0.1, y = by + o.h * 0.5; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.22, 8), hvitT); legg(st, x, y + 0.08, z);
    legg(new THREE.Mesh(new THREE.SphereGeometry(0.16 - i * 0.02, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), m2), x, y + 0.18, z); for (let k = 0; k < 3; k++) legg(kule(0.03, 0.015, 0.03, hvit), x + Math.cos(k * 2.1) * 0.08, y + 0.27, z + Math.sin(k * 2.1) * 0.08); }
  if (o.pigger) { const ry = F === 'snegl' ? o.h * 0.6 + o.b * 1.1 : F === 'ugle' ? by + o.h * 0.55 : F === 'blekk' ? o.ben + o.h * 1.12 : by + o.h * 0.55;
    for (let i = 0; i < o.pigger; i++) { const f = o.pigger > 1 ? i / (o.pigger - 1) : 0.5; const p = spiss(0.08 + o.b * 0.06, 0.32 + o.h * 0.3 * (1 - Math.abs(f - 0.4)), skarp);
      p.rotation.x = -0.45; legg(p, 0, ry, (F === 'snegl' ? -o.l * 0.12 + o.b * 0.4 : o.l * 0.3) - f * (F === 'snegl' ? o.b * 0.8 : o.l * 0.75)); } }
  if (o.horn === 1) [-1, 1].forEach(sd => { const h1 = spiss(hr * 0.13, hr * 0.55, ben_); h1.rotation.set(-0.25, 0, -sd * 0.35); legg(h1, sd * hr * 0.38, hr * 0.95, -hr * 0.05, hode);
    const h2 = spiss(hr * 0.07, hr * 0.4, ben_); h2.rotation.set(-0.8, 0, -sd * 0.9); legg(h2, sd * hr * 0.58, hr * 1.35, -hr * 0.2, hode); });
  if (o.horn === 2) [-1, 1].forEach(sd => { const gm = toon(0xd9c09a), gr = (a, b, r) => { const d = b.clone().sub(a), c = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.7, r, d.length(), 7), gm); c.position.copy(a).add(b).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); c.castShadow = true; hode.add(c); };
    const a = new THREE.Vector3(sd * hr * 0.35, hr * 0.8, 0), b = new THREE.Vector3(sd * hr * 0.9, hr * 2.0, -hr * 0.3), c = new THREE.Vector3(sd * hr * 1.3, hr * 2.9, -hr * 0.2);
    gr(a, b, 0.07); gr(b, c, 0.05); gr(b, new THREE.Vector3(sd * hr * 0.5, hr * 2.6, hr * 0.2), 0.045); gr(a.clone().lerp(b, 0.4), new THREE.Vector3(sd * hr * 1.4, hr * 1.6, hr * 0.3), 0.045);
    [c, b].forEach(p => legg(kule(0.08, 0.08, 0.08, m2), p.x, p.y + 0.05, p.z, hode)); });
  if (o.tenner) [-1, 1].forEach(sd => { const t = spiss(0.06, 0.32, ben_); t.rotation.x = -0.4; t.rotation.z = sd * 0.3; legg(t, sd * hr * 0.3, -hr * 0.3, hr * 0.95, hode); });
  const vinger = [];
  if (o.vinger) [-1, 1].forEach(sd => { const fugl = F === 'and' || F === 'ugle' || F === 'pingvin'; const pv = new THREE.Group(); pv.position.set(sd * o.b * (fugl ? 0.5 : 0.45), by + o.h * (fugl ? 0.1 : 0.25), -o.l * 0.05);
    if (fugl) { const v = kule(0.07, o.h * 0.45, o.l * 0.45, m2); v.rotation.x = 0.5; v.position.set(sd * 0.05, 0, -0.05); pv.add(v); for (let k = 0; k < 3; k++) { const f = kule(0.04, 0.05, 0.22, m2); f.position.set(sd * 0.06, -o.h * 0.25 - k * 0.05, -o.l * 0.38 - k * 0.04); pv.add(f); } }
    else { const v = kule(o.b * 0.75, 0.05, o.l * 0.42, toon(lys(o.farge2 || o.farge, 0.2))); v.position.set(sd * o.b * 0.7, 0.05, -o.l * 0.12); v.rotation.y = sd * 0.35; pv.add(v);
      for (let k = 0; k < 3; k++) { const f = spiss(0.06, 0.35, skarp); f.position.set(sd * o.b * (0.9 + k * 0.25), 0.05, -o.l * (0.35 + k * 0.08)); f.rotation.x = -1.6; pv.add(f); } }
    kropp.add(pv); vinger.push({pv, sd: fugl ? sd * 0.4 : sd}); });
  const flammeL = [];
  if (o.flammer) { const fm = new THREE.MeshBasicMaterial({color: elF}), fm2 = new THREE.MeshBasicMaterial({color: 0xffe14d});
    if (F === 'gorilla') ben.slice(0, 2).forEach(p => { for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.15 - (i % 2) * 0.04, 0.6, 8), i % 2 ? fm2 : fm); f.position.set(p.userData.neve.x + (i - 1.5) * 0.1, p.userData.neve.y + 0.35, p.userData.neve.z + 0.1); p.add(f); flammeL.push(f); } });
    else for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.11 - (i % 2) * 0.03, 0.42, 8), i % 2 ? fm2 : fm); f.position.set((i - 2) * 0.07, 0.3, -0.2 - (i % 2) * 0.06 - (F === 'rev' ? 0.8 : 0)); hale.add(f); flammeL.push(f); } }
  /* oni: vill manke, tigerstripet lendeklede og pigget kølle i høyre hånd */
  if (o.oni) { const hm = toon(o.farge2);
    for (let k = 0; k < 9; k++) { const v = (k / 8 - 0.5) * 2.6, t = spiss(hr * 0.2, hr * 0.7, hm); t.rotation.set(-0.9 - Math.abs(v) * 0.15, 0, -v * 0.55); legg(t, Math.sin(v) * hr * 0.75, hr * 0.55 + Math.cos(v) * hr * 0.3, -hr * 0.35, hode); }
    const gul = toon(0xf2c23a), sv = toon(0x1a1414);
    legg(kule(o.b * 0.66, 0.2, o.l * 0.52, gul), 0, o.ben + 0.12, 0);
    for (let k = 0; k < 6; k++) { const v = k / 6 * Math.PI * 2, st = kule(0.05, 0.2, 0.05, sv); st.rotation.z = 0.4; legg(st, Math.cos(v) * o.b * 0.64, o.ben + 0.12, Math.sin(v) * o.l * 0.5); }
    const p = ben[0], n = p.userData.neve, kø = new THREE.Group(); kø.position.set(n.x, n.y, n.z + 0.05); kø.rotation.set(0.35, 0, 0.75); p.add(kø);
    const tre = toon(0x5a4030), stål = toon(0x8a8f9a);
    const sk = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.5, 8), tre); sk.position.y = -0.1; kø.add(sk);
    const ho = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 1.0, 10), tre); ho.position.y = 0.6; ho.castShadow = true; kø.add(ho);
    for (let k = 0; k < 12; k++) { const v = k * 2.4, y = 0.25 + (k % 4) * 0.22, pg = spiss(0.05, 0.14, stål); pg.position.set(Math.cos(v) * 0.2, y, Math.sin(v) * 0.2); pg.rotation.set(Math.sin(v) * Math.PI / 2, 0, -Math.cos(v) * Math.PI / 2); kø.add(pg); } }
  /* elementkrystall i panna */
  if (F !== 'blekk') legg(new THREE.Mesh(new THREE.OctahedronGeometry(hr * 0.13, 0), new THREE.MeshBasicMaterial({color: elF})), 0, hr * 0.62, front * 0.88, hode);
  /* kraft-aura på bakken */
  const aura = new THREE.Mesh(new THREE.RingGeometry(Math.max(o.b, o.l) * 0.6, Math.max(o.b, o.l) * (o.rosa ? 0.95 : 0.8), 32), new THREE.MeshBasicMaterial({color: o.rosa ? 0xff6ab4 : elF, transparent: true, opacity: 0.55, side: THREE.DoubleSide}));
  aura.rotation.x = -Math.PI / 2; aura.position.y = 0.04; g.add(aura);
  if (o.rosa) { const R = Math.max(o.b, o.l, o.h + o.ben) * 0.95, sky = new THREE.Mesh(new THREE.SphereGeometry(R, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({color: 0xff6ec0, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide}));
    sky.scale.y = 1.15; sky.position.y = 0.02; g.add(sky); }
  g.userData = {kropp, hode, ben, hale, m, m2, vinger, flammeL, aura, svev: F === 'flaggermus', fase: rnd() * 6, hoyde: hode.position.y + hr * (F === 'hare' ? 2.4 : 1)};
  return g;
}
function animerDyr(g, fart, dt) {
  const u = g.userData; u.fase += dt * (4 + fart * 1.6);
  const sv = Math.min(1, fart / 2) * 0.6;
  u.ben.forEach((b, i) => { b.rotation.x = Math.sin(u.fase + (i % 2 ? Math.PI : 0)) * sv; });
  u.kropp.position.y = u.svev ? 0.7 + Math.sin(u.fase * 0.9) * 0.15 : Math.abs(Math.sin(u.fase)) * 0.08 * Math.min(1, fart);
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
    /* spillet tegner uten sRGB-utdata, så robotens farger gjøres om tilbake: da blir den gul (#ffcc00) og ikke brun */
    g.traverse(o => { if (!o.isMesh) return; o.castShadow = true; (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
      if (m.map) { m.map.encoding = THREE.LinearEncoding; m.map.needsUpdate = true; }
      if (m.emissiveMap) { m.emissiveMap.encoding = THREE.LinearEncoding; m.emissiveMap.needsUpdate = true; }
      if (m.color) m.color.convertLinearToSRGB(); if (m.emissive) m.emissive.convertLinearToSRGB();
      if (m.name === 'Main') m.color.setHex(0xffcc00); if (m.metalness !== undefined) m.metalness = Math.min(m.metalness, 0.15); m.needsUpdate = true; }); });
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
    const g = lagDyr(a.kropp, a.el, m.hatt); g.scale.setScalar(1.6); scene.add(g);
    const f = {m, a, g, x: sp.x + 1.5 * (i - 1), z: sp.z + 2, rot: sp.rot, fart: 0, cd1: 0, cd2: 0, hopp: 0};
    f.navn = boble(kraftTekst(m), (a.kropp.ben + a.kropp.h + a.kropp.hode) * 1.6 + 1, g); f.navn.el.classList.add('liten');
    g.position.set(f.x, 0, f.z);
    return f;
  });
  oppdaterKnapper();
}

/* ---------- Ville Mixlinger ---------- */
const ville = [];
const VILL_ANTALL = 30;
function ledigPlass() {
  for (let n = 0; n < 60; n++) {
    const v = tilf() * Math.PI * 2, r = LEIR + 10 + Math.sqrt(tilf()) * (VERDEN - LEIR - 14);
    const x = Math.cos(v) * r, z = Math.sin(v) * r;
    if (!hindre.some(h => Math.hypot(h.x - x, h.z - z) < h.r + 1) && Math.hypot(x - sp.x, z - sp.z) > 18 && !(BOSS && Math.hypot(x - BOSS.x, z - BOSS.z) < 24)) return {x, z};
  }
  return {x: 30, z: 30};
}
function nyVill(art, plass) {
  if (!art && !VILLE.length) return null;   /* ingen ville i landsbyen */
  if (!art) { /* oftest en art du ikke har fanget ennå (Even 12.12) */
    const nye = VILLE.filter(k => !s.mix.some(m => m.art === k)), L = nye.length && tilf() < 0.75 ? nye : VILLE;
    art = L[Math.floor(tilf() * L.length)]; }
  const a = ARTER[art], p = plass || ledigPlass();
  const avst0 = Math.hypot(p.x, p.z);
  const nb = STED.nivaBonus || 0, niva = Math.max(1 + nb, Math.min(8 + nb, Math.round(1 + nb + (avst0 - LEIR) / 18 + (tilf() - 0.5) * 2)));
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
const eggGeo = new THREE.SphereGeometry(0.3, 18, 14); eggGeo.scale(1, 1.3, 1);
const eggFarger = [0xfff1c9, 0xd9f0ff, 0xffd9ec, 0xe0ffd0];
function nyttEgg() {
  const p = ledigPlass();
  const e = {x: p.x, z: p.z, mesh: new THREE.Mesh(eggGeo, mat(eggFarger[Math.floor(tilf() * 4)], {emissive: 0x332a10}))};
  e.mesh.position.set(e.x, 0.4, e.z); e.mesh.castShadow = true; scene.add(e.mesh);
  const glod = new THREE.Mesh(new THREE.CircleGeometry(0.9, 16), new THREE.MeshBasicMaterial({color: 0xfff07a, transparent: true, opacity: 0.45}));
  glod.rotation.x = -Math.PI / 2; glod.position.set(e.x, 0.03, e.z); scene.add(glod); e.glod = glod;
  eggSteder.push(e);
}

/* ---------- Hatter i verden: lysende hatter du kan finne ---------- */
const hattSteder = [];
function nyHatt() {
  const mangler = HATTER_NAVN.filter(h => !s.hatter.includes(h) && !hattSteder.some(x => x.h === h)); if (!mangler.length) return;
  const h = mangler[Math.floor(tilf() * mangler.length)], p = ledigPlass();
  const g = new THREE.Group(); g.position.set(p.x, 0.6, p.z); scene.add(g); const ht = lagHatt(h, 0.7); ht.position.set(0, 0, 0); g.add(ht);
  const glod = new THREE.Mesh(new THREE.CircleGeometry(1, 18), new THREE.MeshBasicMaterial({color: 0xd28aff, transparent: true, opacity: 0.5})); glod.rotation.x = -Math.PI / 2; glod.position.set(p.x, 0.03, p.z); scene.add(glod);
  hattSteder.push({h, x: p.x, z: p.z, g, glod});
}

/* ---------- Partikler og prosjektiler ---------- */
const partikler = [];
const partGeo = new THREE.IcosahedronGeometry(0.09, 0);
function gnister(x, y, z, farge, n, kraft) {
  const m = new THREE.MeshBasicMaterial({color: farge, transparent: true});
  for (let i = 0; i < n; i++) { const p = new THREE.Mesh(partGeo, m); p.position.set(x, y, z); scene.add(p); const k = kraft || 4;
    partikler.push({p, vx: (tilf() - 0.5) * k, vy: tilf() * k * 0.9 + 1, vz: (tilf() - 0.5) * k, t: 0.6 + tilf() * 0.4, m}); }
}
const skudd = [];
const skuddGeo = new THREE.SphereGeometry(0.22, 14, 10);

/* ---------- Input ---------- */
const taster = {};
const stikk = {x: 0, z: 0, aktiv: false, id: null, sx: 0, sy: 0};
let startet = false, pauset = false, dialog = false;
addEventListener('keydown', e => {
  taster[e.code] = true;
  if (!startet || e.repeat) return;
  if (e.code === 'KeyL' && !pauset && !$('velg').classList.contains('vis') && !$('reise').classList.contains('vis') && !$('kal').classList.contains('vis')) { if (dialog) lukkLag(); else apneLag(); return; }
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
  $('knappT2').style.background = EL[f.a.el].knapp;
}

/* ---------- Kamp ---------- */
const avst = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const kanTreffes = d => d.tilst !== 'svak' && d.tilst !== 'fanget';
function nærmesteVill(fra, maks) { let best = null, bd = maks; ville.forEach(d => { if (!kanTreffes(d)) return; const a = avst(d, fra); if (a < bd) { bd = a; best = d; } }); return best; }
function skade(f, d, grunn) {
  let x = grunn * (1 + (f.m.niva - 1) * 0.2);
  let tekst = '';
  if (STERK[f.a.el].includes(d.a.el)) { x *= 1.5; tekst = 'Supereffektivt! '; }
  else if (STERK[d.a.el].includes(f.a.el)) { x *= 0.6; }
  return {x, tekst};
}
function treff(d, f, grunn, fra) {
  if (!kanTreffes(d)) return;
  const r = skade(f, d, grunn);
  d.liv -= r.x; d.glimt = 0.25;
  if (r.tekst && !treff.tid) { treff.tid = 1.5; melding('💥 ' + r.tekst + f.a.navn + ' er sterk mot ' + EL[d.a.el].navn + '!', 1500); }
  const a = Math.atan2(d.x - fra.x, d.z - fra.z), kb = d.boss ? 0.6 : 7; d.skyv.x = Math.sin(a) * kb; d.skyv.z = Math.cos(a) * kb;
  if (d.boss && d.liv <= 0 && BOSS.konge && s.konge.fase === 2) { d.liv = 1; if (!d.vakler) { d.vakler = true; d.tilst = 'vakler'; d.svakBoble = boble('💫', d.g.userData.hoyde * 4.6 + 1, d.g); melding('💫 Mega-kongen vakler! Løp inn i ham og DYTT ham ut i vannet! 🌊', 5000); } return; }
  if (d.boss) { if (d.liv <= 0) bossSlått(d); return; }
  if (d.tilst === 'vandrer') d.tilst = 'jakter';
  if (d.liv <= d.maks * 0.3) {
    d.liv = Math.max(1, d.liv); d.tilst = 'svak'; d.svakT = 12;
    d.svakBoble = boble('💫', d.g.userData.hoyde + 1, d.g); tell('svak');
    melding(`💫 ${d.a.navn} er svak! Gå bort og trykk ${TOUCH ? '🎯' : 'E'} for å fange den.`, 3200);
    gi_xp(1);
  }
}
function bossSlått(d) {
  d.tilst = 'fanget'; ville.splice(ville.indexOf(d), 1); d.bar.remove();
  for (let i = 0; i < 8; i++) setTimeout(() => gnister(d.x + (Math.random() - 0.5) * 4, 2, d.z + (Math.random() - 0.5) * 4, i % 2 ? (BOSS.farge || 0xff5a1a) : 0xffd23f, 30, 2.5), i * 120);
  setTimeout(() => scene.remove(d.g), 500);
  if (BOSS.konge) { kongeSlått(d); return; }
  const ny = {id: s.neste++, art: 'lavagorilla', niva: 10, xp: 0}; s.mix.push(ny);
  let tekst = '🏆 Du slo Lavagorillaen! 🦍🔥 Den ble vennen din!';
  if (s.lag.length < MAKS_LAG) { s.lag.push(ny.id); byggLag(); } else tekst += ' Den venter i leiren.';
  gi_xp(3);
  lagre(); hud(); melding(tekst, 5000); bossVis(null);
  setTimeout(() => { if (BOSS) nyBoss(); }, 180000);
}
function bossVis(d) {
  let el = $('bossbar');
  if (el && d && el.dataset.navn !== BOSS.navn) { el.remove(); el = null; }
  if (!el) { el = document.createElement('div'); el.id = 'bossbar'; el.setAttribute('aria-hidden', 'true'); el.style.cssText = 'position:fixed;left:50%;top:92px;transform:translateX(-50%);width:min(420px,70vw);background:rgba(20,10,10,.85);border:3px solid #ff7a2a;border-radius:14px;padding:6px 10px;color:#fff;font:800 15px Nunito,system-ui,sans-serif;text-align:center;z-index:5;display:none';
    el.dataset.navn = BOSS.navn || ''; el.innerHTML = '<div>' + (BOSS.konge ? `${BOSS.ikon} ${BOSS.navn} · Nivå ${BOSS.niva}` : '🦍🔥 Lavagorillaen · Nivå 25') + '</div><div style="height:12px;background:#3a2020;border-radius:6px;margin-top:4px;overflow:hidden"><i style="display:block;height:100%;background:linear-gradient(90deg,#ff3a1a,#ffb02a);width:100%"></i></div>'; document.body.appendChild(el); }
  el.style.display = d ? 'block' : 'none'; if (d) el.querySelector('i').style.width = Math.max(0, d.liv / d.maks * 100) + '%';
}
/* ---------- Eventyret: Mixling-kongens 16 biter og 5 beskyttere (Even 12.12) ---------- */
const BITER = [];
[['venstre fot', '🦶', 3], ['høyre fot', '🦶', 3], ['venstre arm', '💪', 3], ['høyre arm', '💪', 3], ['mage', '🟣', 2], ['hals', '🔗', 1], ['hode', '😈', 1]].forEach(([n, ik, a]) => { for (let i = 1; i <= a; i++) BITER.push({id: n + i, navn: `${n[0].toUpperCase() + n.slice(1)}-bit ${a > 1 ? i : ''}`.trim(), ikon: ik}); });
[['Fotbeskytter venstre', '🛡️'], ['Fotbeskytter høyre', '🛡️'], ['Armbeskytter venstre', '🛡️'], ['Armbeskytter høyre', '🛡️'], ['Ansiktsbeskytter', '🎭']].forEach(([n, ik]) => BITER.push({id: n, navn: n, ikon: ik}));
/* bitene fordeles på stedene: skog 6, jungel 5, gruve 4, japan 4, slott 2 */
const BITSTED = ['skog', 'skog', 'skog', 'skog', 'skog', 'skog', 'jungel', 'jungel', 'jungel', 'jungel', 'jungel', 'gruve', 'gruve', 'gruve', 'gruve', 'japan', 'japan', 'japan', 'japan', 'slott', 'slott'];
BITER.forEach((b, i) => { b.sted = BITSTED[i]; });
const kongeBiter = [];
function bitTekstur(ik) { const c = document.createElement('canvas'); c.width = c.height = 128; const k = c.getContext('2d');
  k.fillStyle = '#4a1a6a'; k.beginPath(); k.arc(64, 64, 60, 0, 7); k.fill(); k.lineWidth = 8; k.strokeStyle = '#c86aff'; k.stroke();
  k.font = '70px system-ui'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(ik, 64, 70); return new THREE.CanvasTexture(c); }
function leggUtBiter() {
  if (s.konge.fase !== 1) return;
  BITER.filter(b => b.sted === s.sted && !s.konge.biter.includes(b.id) && !kongeBiter.some(x => x.id === b.id)).forEach(b => { const p = ledigPlass();
    const sp_ = new THREE.Sprite(new THREE.SpriteMaterial({map: bitTekstur(b.ikon)})); sp_.scale.set(1.5, 1.5, 1); sp_.position.set(p.x, 1.3, p.z); scene.add(sp_);
    const str = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 40, 10, 1, true), new THREE.MeshBasicMaterial({color: 0xb06aff, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide})); str.position.set(p.x, 20, p.z); scene.add(str);
    kongeBiter.push(Object.assign({x: p.x, z: p.z, g: sp_, str}, b)); });
}
function oppdaterBiter() {
  for (let i = kongeBiter.length - 1; i >= 0; i--) { const B = kongeBiter[i]; B.g.position.y = 1.3 + Math.sin(performance.now() / 320 + i) * 0.15;
    if (Math.hypot(sp.x - B.x, sp.z - B.z) < 1.8) { scene.remove(B.g, B.str); kongeBiter.splice(i, 1); if (!s.konge.biter.includes(B.id)) s.konge.biter.push(B.id); gnister(B.x, 1.3, B.z, 0xb06aff, 24);
      const n = s.konge.biter.length, her = BITER.filter(b => b.sted === s.sted && !s.konge.biter.includes(b.id)).length;
      if (n >= BITER.length) { s.konge.fase = 2; lagre(); melding('😱 Du fant alle bitene... men de flyr av gårde! Mixling-kongen bygger seg selv opp igjen, ENDA STERKERE! Reis til Kongeslottet 🏰 for den siste kampen!', 7000); }
      else { lagre(); melding(`${B.ikon} Du fant: ${B.navn}! (${n}/${BITER.length})` + (her ? ` ${her} til her.` : ' Ingen flere her. Reis videre med jordkloden 🌍'), 3800); } } }
}
function kongeSlått(d) {
  gi_xp(5); bossVis(null);
  if (s.konge.fase === 0) { s.konge.fase = 1; s.konge.biter = []; lagre(); hud();
    for (let i = 0; i < 16; i++) setTimeout(() => gnister(d.x + (Math.random() - 0.5) * 8, 3, d.z + (Math.random() - 0.5) * 8, i % 2 ? 0x9a3aff : 0xffd23f, 40, 4), i * 90);
    melding('💥💥 KABOOM! Mixling-kongen eksploderte i 16 biter og 5 beskyttere! De er spredt over hele jordkloden. Finn alle sammen! 🔍', 7000);
    setTimeout(leggUtBiter, 1500); return; }
}
function kongeIVannet(d) {
  d.tilst = 'fanget'; ville.splice(ville.indexOf(d), 1); d.bar.remove(); if (d.svakBoble) fjernBoble(d.svakBoble); bossVis(null);
  for (let i = 0; i < 12; i++) setTimeout(() => gnister(SJO.x + (Math.random() - 0.5) * 5, 0.5, SJO.z + (Math.random() - 0.5) * 5, i % 2 ? 0x2a7ad9 : 0xffffff, 30, 3), i * 100);
  let t = 0; const synk = () => { t += 0.05; d.g.position.y = -t * 3; d.g.position.x = SJO.x; d.g.position.z = SJO.z; if (t < 1.2) setTimeout(synk, 50); else scene.remove(d.g); }; synk();
  s.konge.fase = 3; if (!s.hatter.includes('krone')) s.hatter.push('krone'); gi_xp(10); lagre(); hud();
  melding('🌊💦 PLASK! Du dyttet Mega-kongen ut i vannet! 🏆 Du fikk kongekrona 👑 (🐾 → 🎩).', 6000);
  setTimeout(() => { gnister(SJO.x, 0.4, SJO.z, 0x9a3aff, 20, 1); melding('🫧 ...men det bobler i vannet. Mixling-kongen LEVER FORTSATT! 😱 Og se: en port har åpnet seg bak tronen! 🚪', 7000); visPort(); }, 6500);
}
/* Porten bak tronen (Even 12.12): fører til de nest beste Mixlingene. Kommer i neste del av eventyret. */
const PORT = BOSS && BOSS.konge ? {x: BOSS.x, z: BOSS.z - ARENA_R + 0.8} : null;
let portG = null;
function visPort() {
  if (!PORT || portG) return;
  portG = new THREE.Group(); portG.position.set(PORT.x + 6, 0, PORT.z); scene.add(portG);
  [-1, 1].forEach(sd => { const st = boks(0.8, 6, 0.8, mat(0x3a2a4a)); st.position.set(sd * 2, 3, 0); portG.add(st); });
  const topp = boks(5, 0.9, 0.9, mat(0x3a2a4a)); topp.position.y = 6.2; portG.add(topp);
  const virvel = new THREE.Mesh(new THREE.CircleGeometry(1.7, 32), new THREE.MeshBasicMaterial({color: 0xb06aff, transparent: true, opacity: 0.8, side: THREE.DoubleSide})); virvel.position.y = 3; virvel.scale.y = 1.6; portG.add(virvel); portG.userData.virvel = virvel;
}
const vedPort = () => !!portG && Math.hypot(sp.x - PORT.x - 6, sp.z - PORT.z) < 3.5;
const lavaKast = [];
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
  if (brukt) tell('trekk');
  if (brukt && følgere[0]) melding(`${følgere[0].a.ikon} ${følgere.map(f => f.a.t[nr]).join(' + ')}!`, 900);
}
function tell(k, n) {
  s.tell[k] = (s.tell[k] || 0) + (n || 1);
  const o = s.kal.oppg; if (!o || o.ferdig || o.type !== k) return;
  if (s.tell[k] - o.start >= o.mål) { o.ferdig = true; lagre(); melding(`🍪 Oppgaven for dag ${o.dag} er gjort! Gå til pepperkakehuset i Julelandet for å hente premien.`, 4200); }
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
const vedKlode = () => Math.hypot(sp.x - KLODE.x, sp.z - KLODE.z) < 3.6;
const vedHus = () => !!STED.jul && Math.hypot(sp.x - HUS.x, sp.z - HUS.z) < 4;
const vedPass = () => !!STED.passTil && Math.hypot(sp.x - PASS.x, sp.z - (PASS.z + 4)) < 5;
const harLava = () => følgere.some(f => f.m.art === 'lavagorilla');
function brukPass() {
  if (STED.passTil === 'skog') { melding('🌲 Ut av gruva...', 1200); reisTil('skog'); return; }
  if (s.gruveApen) { melding('⛏️ Inn i gruva...', 1200); reisTil('gruve'); return; }
  if (!harLava()) { melding(s.mix.some(m => m.art === 'lavagorilla') ? '🦍🔥 Ta med Lavagorillaen (🐾) for å knuse steinraset!' : '🦍🔥 Bare Lavagorillaen er sterk nok til å knuse steinraset. Finn den i et egg!', 3400); return; }
  /* Lavagorillaen knuser steinraset */
  const f = følgere.find(x => x.m.art === 'lavagorilla'); f.x = 0; f.z = -VERDEN + 5;
  for (let i = 0; i < 6; i++) setTimeout(() => gnister((Math.random() - 0.5) * 6, 1, -VERDEN + 2.5, i % 2 ? 0xff5a1a : 0xffd23f, 26, 2), i * 120);
  s.gruveApen = true; STEDER.gruve.apen = true; lagre(); settRas();
  melding('💥 Lavagorillaen knuste steinraset! Gruva er åpen ⛏️', 3600);
}
function fang() {
  if (!startet || pauset || dialog) return;
  const d = nærSvak(); if (!d && vedKlode()) { apneReise(); return; }
  if (!d && vedPass()) { brukPass(); return; }
  if (!d && vedHus()) { apneKal(); return; }
  if (!d && vedKoder()) { apneKoder(); return; }
  if (!d && vedPort()) { STEDER.porten.apen = true; melding('🚪 Du går gjennom porten...', 1200); reisTil('porten'); return; }
  if (!d && vedDykk()) { dykk(); return; }
  if (!d || d.fangT) return;
  d.tilst = 'fanget'; d.fangT = 1.2;
  const bur = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({color: 0x9ff0ff, transparent: true, opacity: 0.4}));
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
    lagre(); melding(tekst, 3200); gi_xp(1); fjernVill(d); hud(); tell(ARTER[d.art].jul ? 'fang' : 'fangVanlig'); if (!ARTER[d.art].jul && s.kal.oppg && s.kal.oppg.dag !== 24) tell('fang');
  } else {
    d.forsok = (d.forsok || 0) + 1; d.tilst = 'svak'; d.svakT = Math.max(d.svakT, 6);
    gnister(d.x, 1, d.z, 0xffffff, 12);
    melding(`😮 ${d.a.navn} slapp ut! Prøv igjen.`, 1800);
  }
}

/* ---------- Egg ---------- */
function klekk(i) {
  s.egg.splice(i, 1);
  /* Even 12.12: «ikke gøy å få de om og om igjen» – egg gir en art du ikke har ennå, så lenge det finnes noen */
  const mangler = EGGVEKT.filter(([k]) => !s.mix.some(m => m.art === k)), POOL = mangler.length ? mangler : EGGVEKT;
  let sum = POOL.reduce((a, [, v]) => a + v, 0), x = tilf() * sum, art = POOL[0][0];
  for (const [k, v] of POOL) { if ((x -= v) < 0) { art = k; break; } }
  const ny = {id: s.neste++, art, niva: 2, xp: 0}; s.mix.push(ny);
  let tekst = `🐣 Egget klekket! Det ble en ${ARTER[art].navn} ${ARTER[art].ikon}!` + (mangler.length ? ' 🆕 Ny for deg!' : '');
  if (ARTER[art].sj) tekst = (art === 'krystalldrage' ? '👑 WOW! ' : '') + tekst + ` ${SJELDEN[ARTER[art].sj].navn}!`;
  if (ARTER[art].egg) tekst += ' Den finnes bare i egg!';
  if (s.lag.length < MAKS_LAG) { s.lag.push(ny.id); byggLag(); }
  gnister(sp.x, 1.5, sp.z, 0xfff07a, 30);
  lagre(); melding(tekst, 4200); hud(); tell('klekk');
}

/* ---------- Lag-menyen ---------- */
function lagKort(m, klikk, med) {
  const a = ARTER[m.art], b = document.createElement('button'); b.type = 'button'; b.className = 'mix' + (med ? ' med' : '');
  b.innerHTML = `<span class="ik"></span><span><b></b><small></small></span>`;
  b.querySelector('.ik').textContent = a.ikon;
  b.querySelector('b').textContent = `${a.navn} ${EL[a.el].ikon}` + (a.sj ? ' ' + SJELDEN[a.sj].navn.split(' ')[0] : '') + (med ? ' ✅' : '');
  b.querySelector('small').textContent = m.niva ? `⚡ Kraft ${kraft(m)} · nivå ${m.niva} · ${a.t[0]} og ${a.t[1]}` : `${a.t[0]} og ${a.t[1]}`;
  b.addEventListener('click', klikk); return b;
}
function tegnLag() {
  const l = $('lagListe'); l.innerHTML = '';
  [...s.mix].sort((x, y) => kraft(y) - kraft(x)).forEach(m => {
    const med = s.lag.includes(m.id);
    const rad = document.createElement('div'); rad.className = 'lagrad';
    rad.appendChild(lagKort(m, () => {
      if (med) { if (s.lag.length === 1) { melding('Du må ha minst én Mixling med deg!', 1800); return; } s.lag = s.lag.filter(x => x !== m.id); }
      else { if (s.lag.length >= MAKS_LAG) { melding('Du kan bare ha 3 med deg. Ta ut en først.', 2000); return; } s.lag.push(m.id); }
      lagre(); byggLag(); tegnLag();
    }, med));
    const hk = document.createElement('button'); hk.type = 'button'; hk.className = 'hattk';
    const nå = m.hatt ? (m.hatt === 'ingen' ? null : m.hatt) : (ARTER[m.art].kropp.lue ? 'nisse' : ARTER[m.art].kropp.hatt0 || null);
    hk.textContent = nå ? HATTER[nå].ikon : '🎩'; hk.setAttribute('aria-label', `Velg hatt til ${ARTER[m.art].navn}` + (nå ? ` (nå: ${HATTER[nå].navn})` : ''));
    hk.addEventListener('click', () => tegnHattvalg(m)); rad.appendChild(hk);
    l.appendChild(rad);
  });
}
function tegnHattvalg(m) {
  const l = $('lagListe'); l.innerHTML = '';
  const t = document.createElement('p'); t.className = 'styring'; t.style.margin = '4px 0';
  t.textContent = s.hatter.length ? `Velg hatt til ${ARTER[m.art].navn}:` : `Du har ingen hatter ennå. Se etter lysende hatter ute i verden! 🎩✨`; l.appendChild(t);
  const valg = [['ingen', '❌', 'Ingen hatt'], ...s.hatter.map(h => [h, HATTER[h].ikon, HATTER[h].navn])];
  valg.forEach(([k, ik, navn]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'mix' + (m.hatt === k ? ' med' : '');
    b.innerHTML = `<span class="ik">${ik}</span><span><b>${navn}</b></span>`;
    b.addEventListener('click', () => { m.hatt = k; lagre(); byggLag(); tegnLag(); melding(k === 'ingen' ? `${ARTER[m.art].navn} tok av hatten.` : `${ik} ${ARTER[m.art].navn} har fått ${navn.toLowerCase()}!`, 1800); const f = $('lagListe').querySelector('button'); if (f) f.focus(); });
    l.appendChild(b); });
  const tb = document.createElement('button'); tb.type = 'button'; tb.className = 'mix'; tb.innerHTML = '<span class="ik">⬅️</span><span><b>Tilbake</b></span>'; tb.addEventListener('click', () => tegnLag()); l.appendChild(tb);
  const f = l.querySelector('button'); if (f) f.focus();
}
function apneLag() { if (!startet || !s.mix.length) return; dialog = true; tegnLag(); $('lag').classList.add('vis'); if (window.EVNPauseInert) EVNPauseInert($('lag')); $('lagBeste').focus(); }
function lukkLag() { dialog = false; $('lag').classList.remove('vis'); if (window.EVNPauseInert) EVNPauseInert(null); sist = performance.now(); }
$('lagLukk').addEventListener('click', lukkLag);
$('lagBeste').addEventListener('click', () => {
  s.lag = [...s.mix].sort((x, y) => kraft(y) - kraft(x)).slice(0, MAKS_LAG).map(m => m.id);
  lagre(); byggLag(); tegnLag(); melding('⭐ De sterkeste er med deg nå!', 1800);
});
addEventListener('keydown', e => { if (e.key === 'Escape' && dialog && $('lag').classList.contains('vis')) { e.preventDefault(); e.stopImmediatePropagation(); lukkLag(); } }, true);

/* ---------- Reise med jordkloden ---------- */
function apneReise() {
  if (!startet || pauset) return;
  dialog = true; const l = $('reiseListe'); l.innerHTML = '';
  Object.keys(STEDER).forEach(k => { const st = STEDER[k], her = k === s.sted;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'mix' + (her ? ' med' : ''); b.disabled = !st.apen || her;
    b.innerHTML = `<span class="ik">${st.ikon}</span><span><b>${st.navn}</b><small>${her ? '📍 Du er her' : k === 'porten' ? (st.apen ? '⭐ Her bor de nest beste Mixlingene' : '🔒 Vinn over Mega-kongen først') : k === 'demon' ? (st.apen ? '😈 De aller beste – og ekstra sterke!' : '🔒 Dykk ned i det dype havet bak porten') : k === 'landsby' ? '🏘️ Her bor Mixlingene dine' : k === 'slott' && st.apen ? (s.konge.fase === 0 ? '👑 Slå den slemme Mixling-kongen!' : s.konge.fase === 1 ? `🔍 Finn kongens biter: ${s.konge.biter.length}/21` : s.konge.fase === 2 ? '⚔️ Den siste kampen venter!' : '🚪 En port har åpnet seg bak tronen...') : !st.apen && k === 'gruve' ? '🔒 Åpne steinraset i skogen først' : st.apen ? (k === 'jul' ? '🎄 Bare i juletida! Trykk for å reise hit' : '▶ Trykk for å reise hit') : k === 'jul' ? '🔒 Åpner igjen 1. desember' : '🔒 Kommer snart'}</small></span>`;
    if (st.apen && !her) b.addEventListener('click', () => reisTil(k));
    l.appendChild(b); });
  $('reise').classList.add('vis'); if (window.EVNPauseInert) EVNPauseInert($('reise'));
  ($('reiseListe').querySelector('button:not([disabled])') || $('reiseLukk')).focus();
}
function lukkReise() { dialog = false; $('reise').classList.remove('vis'); if (window.EVNPauseInert) EVNPauseInert(null); sist = performance.now(); }
function reisTil(k) {
  s.sted = k; lagre(); try { sessionStorage.setItem('mixlinger-reise', '1'); } catch (e) {}
  $('reiseListe').innerHTML = `<p style="font-size:22px;font-weight:800;text-align:center">${STEDER[k].ikon} Reiser til ${STEDER[k].navn.toLowerCase()}...</p>`;
  setTimeout(() => location.reload(), TESTMODUS ? 50 : 700);
}
$('reiseLukk').addEventListener('click', lukkReise);
/* Admin-kode (Even 12.12): Even er admin og kan starte en admin abuse med koden. Koden lagres bare som en sjekksum. */
const HEMMELIGE = ['1mzhhrl'];
const sjekksum = t => { let x = 2166136261; for (const c of t) { x ^= c.codePointAt(0); x = Math.imul(x, 16777619) >>> 0; } return x.toString(36); };
if (!Array.isArray(s.koder)) s.koder = [];
function apneKode() {
  if (!startet || pauset || dialog) return;
  dialog = true; $('kodeInn').value = ''; $('kodeSvar').textContent = '';
  $('kode').classList.add('vis'); if (window.EVNPauseInert) EVNPauseInert($('kode')); $('kodeInn').focus();
}
function lukkKode() { dialog = false; $('kode').classList.remove('vis'); if (window.EVNPauseInert) EVNPauseInert(null); sist = performance.now(); }
function provKode() {
  const ord = $('kodeInn').value.trim().toUpperCase().replace(/\s+/g, ''), h = sjekksum(ord), svar = $('kodeSvar');
  if (!ord) return;
  if (!HEMMELIGE.includes(h)) { svar.style.color = '#c0392b'; svar.textContent = '❌ Feil ord. Prøv igjen!'; $('kodeInn').select(); return; }
  if (abuse.t > 0) { svar.style.color = '#7a6a3a'; svar.textContent = '🛡️ Admin abuse er allerede i gang!'; return; }
  lukkKode(); startAbuse();
}
/* Admin abuse (Even 12.12, som på Roblox): bokstavene i det hemmelige ordet blir gjemt i verden.
   Finn alle, ta dem med til EVN Koder i leiren og trill hjulene til riktig ord. Da får du den mytiske Mixlingen (én per ord).
   Abuse starter av seg selv én gang hver gang du spiller (etter 2–5 minutter), og admin (Even) kan starte den med koden under 🔑.
   I abusen dukker også 5 sjeldne Mixlinger opp. Bokstaver du har funnet, beholder du. */
const ABUSE_TID = 180, MYTISK = 'regnbuedrage', ORD = atob('RVZFTg=='); /* bytt ordet her (base64) */
const abuse = {t: 0, dyr: [], auto: STED.landsby ? 0 : 120 + tilf() * 180};
if (typeof s.bokst !== 'string') s.bokst = '';
const bokstaver = [];
function bokstavTekstur(b) { const c = document.createElement('canvas'); c.width = c.height = 128; const k = c.getContext('2d');
  k.fillStyle = '#ffd23f'; k.beginPath(); k.arc(64, 64, 60, 0, 7); k.fill(); k.lineWidth = 8; k.strokeStyle = '#b8860b'; k.stroke();
  k.fillStyle = '#3a2a00'; k.font = '900 80px system-ui'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(b, 64, 70); return new THREE.CanvasTexture(c); }
function abusePlass(min, maks) {
  for (let n = 0; n < 80; n++) { const v = tilf() * Math.PI * 2, r = min + tilf() * (maks - min), x = sp.x + Math.cos(v) * r, z = sp.z + Math.sin(v) * r;
    if (Math.hypot(x, z) < VERDEN - 6 && Math.hypot(x, z) > LEIR + 3 && !hindre.some(o => Math.hypot(o.x - x, o.z - z) < o.r + 1.2)) return {x, z}; }
  return ledigPlass();
}
function manglerBokst() { const igjen = ORD.split(''); s.bokst.split('').forEach(b => { const i = igjen.indexOf(b); if (i >= 0) igjen.splice(i, 1); }); return igjen; }
function startAbuse() {
  abuse.t = ABUSE_TID; abuse.auto = 0;
  const sjeldne = Object.keys(ARTER).filter(k => ['super', 'legende'].includes(ARTER[k].sj) && !ARTER[k].jul && !ARTER[k].abuse && !ARTER[k].port && !ARTER[k].dyp);
  for (let i = 0; i < 5; i++) { const d = nyVill(sjeldne[Math.floor(tilf() * sjeldne.length)], abusePlass(16, 38)); if (d) { d.abuse = true; abuse.dyr.push(d); } }
  if (!s.koder.includes(sjekksum(ORD))) manglerBokst().filter((b, i, L) => L.slice(0, i + 1).filter(x => x === b).length > bokstaver.filter(x => x.b === b).length).forEach(b => {
    const p = abusePlass(22, 70), sp_ = new THREE.Sprite(new THREE.SpriteMaterial({map: bokstavTekstur(b)})); sp_.scale.set(1.6, 1.6, 1); sp_.position.set(p.x, 1.4, p.z); scene.add(sp_);
    const str = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 40, 10, 1, true), new THREE.MeshBasicMaterial({color: 0xffd23f, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide})); str.position.set(p.x, 20, p.z); scene.add(str);
    bokstaver.push({b, x: p.x, z: p.z, g: sp_, str}); });
  $('abuse').classList.add('vis'); gnister(sp.x, 2, sp.z, 0xff8ad8, 50);
  melding(s.koder.includes(sjekksum(ORD)) ? '🛡️ ADMIN ABUSE! Sjeldne Mixlinger er ute i verden!' : `🛡️ ADMIN ABUSE! Bokstavene i det hemmelige ordet er gjemt. Se etter de gule lysstrålene, og ta dem med til EVN Koder-pølsevogna 🌭`, 6000);
}
function oppdaterAbuse(dt) {
  for (let i = bokstaver.length - 1; i >= 0; i--) { const B = bokstaver[i]; B.g.position.y = 1.4 + Math.sin(performance.now() / 300 + i) * 0.15;
    if (Math.hypot(sp.x - B.x, sp.z - B.z) < 1.8) { scene.remove(B.g, B.str); bokstaver.splice(i, 1); s.bokst += B.b; lagre(); gnister(B.x, 1.4, B.z, 0xffd23f, 24);
      const m = manglerBokst().length; melding(m ? `🔤 Du fant bokstaven ${B.b}! ${m} igjen.` : `🔤 Du fant bokstaven ${B.b}! Du har alle! Gå til EVN Koder-pølsevogna 🌭`, 3600); } }
  if (abuse.auto > 0 && startet && !pauset && !dialog) { abuse.auto -= dt; if (abuse.auto <= 0) startAbuse(); }
  if (abuse.t <= 0) return;
  abuse.t -= dt;
  $('abuse').textContent = `🛡️ Admin abuse ${Math.floor(Math.max(0, abuse.t) / 60)}:${String(Math.floor(Math.max(0, abuse.t) % 60)).padStart(2, '0')}` + (s.koder.includes(sjekksum(ORD)) ? '' : ` · 🔤 ${ORD.length - manglerBokst().length}/${ORD.length}`);
  if (abuse.t <= 0) { abuse.dyr.forEach(d => { if (ville.includes(d) && d.tilst !== 'fanget') { gnister(d.x, 1, d.z, 0xff8ad8, 12); scene.remove(d.g); d.bar.remove(); ville.splice(ville.indexOf(d), 1); } });
    bokstaver.forEach(B => scene.remove(B.g, B.str)); bokstaver.length = 0;
    abuse.dyr = []; $('abuse').classList.remove('vis'); melding('🛡️ Admin abuse er over! Bokstavene du fant, har du fortsatt.', 3200); }
}
/* EVN Koder: maskin i leiren med hjul du triller */
/* EVN Koder er en pølsevogn (Even 12.12). Den står fast (stuck) i leiren. */
const KODER = {x: 6.2, z: 5.2, g: null, hjul: []};
(function () {
  const g = new THREE.Group(); g.position.set(KODER.x, 0, KODER.z); g.rotation.y = -0.9; scene.add(g); KODER.g = g;
  const rod = mat(0xd8321e), hvit = mat(0xf8f4ea), sølv = mat(0xb8bcc4), svart = mat(0x222222);
  const kropp = boks(2.2, 1.0, 1.1, rod); kropp.position.y = 0.95; g.add(kropp);
  const stripe = boks(2.22, 0.18, 1.12, hvit); stripe.position.y = 1.2; g.add(stripe);
  const disk = boks(2.4, 0.1, 1.3, sølv); disk.position.y = 1.5; g.add(disk);
  /* stor pølse på disken */
  const pm = mat(0xb5562a), pøl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.3, 14), pm); pøl.rotation.z = Math.PI / 2; pøl.position.set(0, 1.85, 0); g.add(pøl);
  [-1, 1].forEach(sd => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), pm); e.position.set(sd * 0.65, 1.85, 0); g.add(e); });
  const brød = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.2, 14, 1, false, 0, Math.PI), mat(0xe8b86a)); brød.rotation.set(0, 0, Math.PI / 2); brød.position.set(0, 1.78, 0); g.add(brød);
  const sennep = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.035, 6, 30, Math.PI * 6), mat(0xffd23f)); sennep.scale.set(1, 1, 1); for (let k = 0; k < 5; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), mat(0xffd23f)); d.position.set(-0.5 + k * 0.25, 2.07, (k % 2 ? 0.06 : -0.06)); g.add(d); }
  /* parasoll */
  const stang = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 8), sølv); stang.position.set(-0.8, 2.3, 0); g.add(stang);
  for (let k = 0; k < 8; k++) { const bit = new THREE.Mesh(new THREE.ConeGeometry(1.25, 0.55, 8, 1, true, k / 8 * Math.PI * 2, Math.PI / 4), k % 2 ? hvit : rod); bit.material = bit.material.clone(); bit.material.side = THREE.DoubleSide; bit.position.set(-0.8, 3.25, 0); g.add(bit); }
  /* hjul og håndtak */
  [-1, 1].forEach(sd => { const h = new THREE.Group(); h.position.set(0.5, 0.42, sd * 0.62); g.add(h);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.08, 8, 20), svart); h.add(ring);
    for (let k = 0; k < 3; k++) { const e = boks(0.7, 0.05, 0.05, sølv); e.rotation.z = k * Math.PI / 3; h.add(e); } KODER.hjul.push(h); });
  const fot = boks(0.1, 0.45, 0.1, sølv); fot.position.set(-0.9, 0.22, 0); g.add(fot);
  const hånd = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.2, 8), sølv); hånd.rotation.x = Math.PI / 2; hånd.position.set(-1.45, 1.25, 0); g.add(hånd);
  [-1, 1].forEach(sd => { const a = boks(0.4, 0.05, 0.05, sølv); a.position.set(-1.25, 1.2, sd * 0.5); a.rotation.z = -0.3; g.add(a); });
  /* kodehjul på siden og skilt foran */
  for (let i = 0; i < 4; i++) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.25, 14), hvit); h.rotation.x = Math.PI / 2; h.position.set(-0.6 + i * 0.4, 0.75, 0.58); g.add(h); }
  const c = document.createElement('canvas'); c.width = 320; c.height = 80; const k = c.getContext('2d'); k.fillStyle = '#ffd23f'; k.fillRect(0, 0, 320, 80); k.fillStyle = '#7a1a10'; k.font = 'bold 34px sans-serif'; k.textAlign = 'center'; k.fillText('🌭 EVN Koder', 160, 54);
  const skilt = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.5), new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(c)})); skilt.position.set(0, 2.75, 0.02); skilt.rotation.y = 0; g.add(skilt);
  const skilt2 = skilt.clone(); skilt2.rotation.y = Math.PI; g.add(skilt2);
  const ramme = boks(2.1, 0.56, 0.02, mat(0x7a1a10)); ramme.position.set(0, 2.75, 0); g.add(ramme);
  [-1, 1].forEach(sd => { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), sølv); st.position.set(sd * 0.95, 2.2, 0); g.add(st); });
  g.traverse(o => { if (o.isMesh && o !== skilt && o !== skilt2) o.castShadow = true; });
  hindre.push({x: KODER.x, z: KODER.z, r: 1.4});
})();
const vedKoder = () => Math.hypot(sp.x - KODER.x, sp.z - KODER.z) < 2.8;
const hjul = [];
function apneKoder() {
  if (!startet || pauset || dialog) return;
  dialog = true; const r = $('koderHjul'); r.innerHTML = ''; hjul.length = 0;
  const ferdig = s.koder.includes(sjekksum(ORD)), har = [...new Set(s.bokst.split(''))].sort(), mangler = manglerBokst().length;
  $('koderInfo').textContent = ferdig ? '✅ Du har allerede løst denne koden. Vent på et nytt hemmelig ord!' : mangler ? `🔤 Du har ${ORD.length - mangler} av ${ORD.length} bokstaver. Finn resten under admin abuse!` : '🎉 Du har alle bokstavene! Trill hjulene til riktig ord.';
  for (let i = 0; i < ORD.length; i++) { const b = document.createElement('button'); b.type = 'button'; b.className = 'kodehjul'; b.textContent = '?'; b.disabled = ferdig || !har.length;
    b.setAttribute('aria-label', `Hjul ${i + 1}`); hjul.push(-1);
    b.addEventListener('click', () => { hjul[i] = (hjul[i] + 1) % har.length; b.textContent = har[hjul[i]]; b.classList.remove('rull'); void b.offsetWidth; b.classList.add('rull'); $('koderSvar').textContent = ''; });
    r.appendChild(b); }
  $('koderOk').disabled = ferdig || mangler > 0; $('koderSvar').textContent = '';
  $('koder').classList.add('vis'); if (window.EVNPauseInert) EVNPauseInert($('koder')); (r.querySelector('button:not([disabled])') || $('koderLukk')).focus();
}
function lukkKoder() { dialog = false; $('koder').classList.remove('vis'); if (window.EVNPauseInert) EVNPauseInert(null); sist = performance.now(); }
function provKoder() {
  const har = [...new Set(s.bokst.split(''))].sort(), ord = hjul.map(i => i < 0 ? '?' : har[i]).join(''), svar = $('koderSvar');
  if (manglerBokst().length || s.koder.includes(sjekksum(ORD))) return;
  if (ord !== ORD) { svar.style.color = '#c0392b'; svar.textContent = '❌ Ikke riktig ord. Trill videre!'; return; }
  /* TODO (venter på voksen): «de tre første i verden» trenger en delt server. Nå får alle som løser koden, én. */
  s.koder.push(sjekksum(ORD)); s.bokst = '';
  const ny = {id: s.neste++, art: MYTISK, niva: 12, xp: 0}; s.mix.push(ny); if (s.lag.length < MAKS_LAG) { s.lag.push(ny.id); byggLag(); }
  lagre(); hud(); gnister(sp.x, 1.5, sp.z, 0xff8ad8, 60);
  svar.style.color = '#1e7a3a'; svar.textContent = `🎉 RIKTIG KODE! Du fikk ${ARTER[MYTISK].navn} ${ARTER[MYTISK].ikon} ✨ Mytisk!`; $('koderOk').disabled = true; hjul.forEach((_, i) => { $('koderHjul').children[i].disabled = true; });
}
$('koderOk').addEventListener('click', provKoder);
$('koderLukk').addEventListener('click', lukkKoder);
addEventListener('keydown', e => { if (e.key === 'Escape' && $('koder').classList.contains('vis')) { e.preventDefault(); e.stopImmediatePropagation(); lukkKoder(); } }, true);
$('knappKode').addEventListener('click', apneKode);
$('kodeOk').addEventListener('click', provKode);
$('kodeLukk').addEventListener('click', lukkKode);
$('kodeInn').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') provKode(); if (e.key === 'Escape') lukkKode(); });
$('kodeInn').addEventListener('keyup', e => e.stopPropagation());
addEventListener('keydown', e => { if (e.key === 'Escape' && $('kode').classList.contains('vis')) { e.preventDefault(); e.stopImmediatePropagation(); lukkKode(); } }, true);
addEventListener('keydown', e => { if (e.key === 'Escape' && $('reise').classList.contains('vis')) { e.preventDefault(); e.stopImmediatePropagation(); lukkReise(); } }, true);
/* trykk rett på jordkloden */
const peker = new THREE.Raycaster(), pv2 = new THREE.Vector2();
lerret.addEventListener('pointerdown', e => {
  if (!startet || pauset || dialog) return;
  pv2.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); peker.setFromCamera(pv2, kamera);
  if (!peker.intersectObject(klode, true).length) return;
  if (Math.hypot(sp.x - KLODE.x, sp.z - KLODE.z) < 9) apneReise(); else melding('🌍 Gå nærmere jordkloden for å reise', 1800);
});

/* ---------- Pepperkakehuset: dagens oppgave ---------- */
function apneKal() { if (!startet || pauset) return; dialog = true; tegnKal(); $('kal').classList.add('vis'); if (window.EVNPauseInert) EVNPauseInert($('kal')); ($('kal').querySelector('.kalvalg') || $('kalLukk')).focus(); }
function lukkKal() { dialog = false; $('kal').classList.remove('vis'); if (window.EVNPauseInert) EVNPauseInert(null); sist = performance.now(); }
function tegnKal() {
  const o = s.kal.oppg, el = $('kalOppg'), rute = $('kalRuter');
  if (!DAG_I_DAG) { el.innerHTML = '<p class="styring">Pepperkakehuset har oppgaver fra 1. til 24. desember. Kom tilbake da! 🎄</p>'; rute.innerHTML = ''; return; }
  if (o) {
    const igjen = Math.max(0, o.mål - ((s.tell[o.type] || 0) - o.start)), vis = o.type === 'meter' ? Math.ceil(igjen) + ' m igjen' : igjen + ' igjen';
    el.innerHTML = `<p style="font-size:18px;font-weight:800;margin:6px 0">Dag ${o.dag}: ${o.tekst}</p>` + (o.ferdig ? `<button class="stor kalvalg" id="kalHent" type="button" style="font-size:22px;min-height:50px">🎁 Hent premien!</button>` : `<p class="styring">${vis}. ${o.dag === 24 ? 'Jule-Mixlinger finner du her i Julelandet.' : 'Du kan gjøre den hvor som helst.'}</p>`);
    const h = $('kalHent'); if (h) h.addEventListener('click', hentPremie);
  } else {
    const neste = []; for (let d = 1; d <= DAG_I_DAG; d++) if (!s.kal.gjort.includes(d)) neste.push(d);
    el.innerHTML = neste.length ? '<p class="styring" style="margin:4px 0">Velg en luke. Har du gått glipp av en dag, kan du ta den nå!</p>' : '<p class="styring">Du har gjort alle lukene til nå! Kom tilbake i morgen 🎄</p>';
  }
  rute.innerHTML = '';
  for (let d = 1; d <= 24; d++) { const b = document.createElement('button'); b.type = 'button'; const gjort = s.kal.gjort.includes(d), apen = d <= DAG_I_DAG && !gjort && !o;
    b.className = 'kalrute' + (gjort ? ' gjort' : '') + (apen ? ' kalvalg' : ''); b.disabled = !apen; b.textContent = gjort ? '✅' : d === 24 ? (d <= DAG_I_DAG ? '🐅' : '🔒') : d <= DAG_I_DAG ? d : '🔒';
    b.setAttribute('aria-label', `Dag ${d}` + (gjort ? ', gjort' : d > DAG_I_DAG ? ', ikke åpen ennå' : ''));
    if (apen) b.addEventListener('click', () => { const [type, mål, tekst] = oppgFor(d); s.kal.oppg = {dag: d, type, mål, tekst, start: s.tell[type] || 0, ferdig: false}; lagre(); tegnKal(); const f = $('kalLukk'); if (f) f.focus(); });
    rute.appendChild(b); }
}
function hentPremie() {
  const o = s.kal.oppg; if (!o || !o.ferdig) return;
  s.kal.gjort.push(o.dag); s.kal.oppg = null;
  if (o.dag === 24) {
    const ny = {id: s.neste++, art: 'pepperkaketiger', niva: 10, xp: 0}; s.mix.push(ny); if (s.lag.length < MAKS_LAG) { s.lag.push(ny.id); byggLag(); }
    melding('🐅🎄 GOD JUL! Du fikk Pepperkaketigeren! Den er din for alltid.', 5200); gnister(sp.x, 1.5, sp.z, 0xffd23f, 40);
  } else if (o.dag % 4 === 0 && s.egg.length < MAKS_EGG) { s.egg.push(0); melding(`🎁 Premie for dag ${o.dag}: et egg! 🥚`, 3200); }
  else { gi_xp(3); melding(`🎁 Premie for dag ${o.dag}: Mixlingene dine fikk ekstra XP! ⭐`, 3200); }
  lagre(); hud(); tegnKal();
}
$('kalLukk').addEventListener('click', lukkKal);
addEventListener('keydown', e => { if (e.key === 'Escape' && $('kal').classList.contains('vis')) { e.preventDefault(); e.stopImmediatePropagation(); lukkKal(); } }, true);

/* ---------- Startvalg ---------- */
function visStartvalg() {
  dialog = true; const l = $('velgListe'); l.innerHTML = '';
  ['froggnist', 'bobblopus', 'kvistbamse'].forEach(art => {
    l.appendChild(lagKort({art, niva: 0}, () => {
      const ny = {id: s.neste++, art, niva: 1, xp: 0}; s.mix = [ny]; s.lag = [ny.id]; lagre();
      $('velg').classList.remove('vis'); if (window.EVNPauseInert) EVNPauseInert(null); dialog = false; sist = performance.now();
      byggLag(); hud();
      melding(`${ARTER[art].ikon} ${ARTER[art].navn} er din første Mixling! Finn ville Mixlinger i ${STED.navn.toLowerCase()}.`, 4200);
    }));
  });
  $('velg').classList.add('vis'); if (window.EVNPauseInert) EVNPauseInert($('velg'));
  const f = l.querySelector('button'); if (f) f.focus();
}

/* ---------- Bevegelse ---------- */
function skyvUt(o, r) {
  for (const h of hindre) { const dx = o.x - h.x, dz = o.z - h.z; if (Math.abs(dx) > 4 || Math.abs(dz) > 4) continue; const d = Math.hypot(dx, dz), min = h.r + r; if (d < min && d > 0.001) { o.x = h.x + dx / d * min; o.z = h.z + dz / d * min; } }
  const d = Math.hypot(o.x, o.z); if (d > VERDEN) { o.x *= VERDEN / d; o.z *= VERDEN / d; if (o === sp && !skyvUt.meldt) { skyvUt.meldt = true; melding('⛰️ Fjellene er for bratte! Du kan ikke gå lenger.', 2600); setTimeout(() => { skyvUt.meldt = false; }, 6000); } }
  if (o.z < -VERDEN + 4 && Math.abs(o.x) < 4) { o.z = -VERDEN + 4; if (o === sp && !skyvUt.pass && !STED.passTil) { skyvUt.pass = true; melding('⛰️ Passet er stengt av steinras. Bruk 🌍-skiltet i leiren for å reise!', 3000); setTimeout(() => { skyvUt.pass = false; }, 6000); } }
}
function snu(a, mål, k) { let d = mål - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * Math.min(1, k); }
function sliten() {
  melding('😴 Uff, du ble sliten! Du hviler deg i leiren.', 3600);
  sp.x = 0; sp.z = 5; sp.liv = MAKS_LIV;
  følgere.forEach((f, i) => { f.x = 1.5 * (i - 1); f.z = 7; });
  ville.forEach(d => { if (d.tilst === 'jakter') { d.tilst = 'vandrer'; d.liv = d.maks; } if (d.boss) { d.liv = d.maks; d.x = BOSS.x; d.z = BOSS.z; if (d.vakler) { d.vakler = false; d.tilst = 'boss'; if (d.svakBoble) { fjernBoble(d.svakBoble); d.svakBoble = null; } } } });
  hud();
}

function oppdater(dt) {
  treff.tid = Math.max(0, (treff.tid || 0) - dt); oppdaterAbuse(dt); oppdaterBiter(); if (portG) portG.userData.virvel.rotation.z += dt * 2;
  /* spilleren */
  let mx = 0, mz = 0;
  if (taster.KeyW || taster.ArrowUp) mz -= 1; if (taster.KeyS || taster.ArrowDown) mz += 1;
  if (taster.KeyA || taster.ArrowLeft) mx -= 1; if (taster.KeyD || taster.ArrowRight) mx += 1;
  if (stikk.aktiv) { mx = stikk.x; mz = stikk.z; }
  const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
  const fart = 6.5 * Math.min(1, l);
  const fx = sp.x, fz = sp.z;
  sp.x += mx * fart * dt; sp.z += mz * fart * dt; skyvUt(sp, 0.45);
  const steg = Math.hypot(sp.x - fx, sp.z - fz); sp.gått += steg; if (steg > 0) tell('meter', steg);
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
      scene.remove(e.mesh, e.glod); eggSteder.splice(i, 1); s.egg.push(0); lagre(); hud(); tell('egg');
      melding(`🥚 Du fant et egg! Gå ${EGG_METER} meter, så klekkes det.`, 3000);
      setTimeout(nyttEgg, 40000);
    } else e.meldt = false;
  }

  /* hatter: plukk opp når du går bort til dem */
  for (let i = hattSteder.length - 1; i >= 0; i--) { const H = hattSteder[i]; H.g.rotation.y += dt * 1.5; H.g.position.y = 0.6 + Math.sin(performance.now() / 350 + i) * 0.1;
    if (Math.hypot(sp.x - H.x, sp.z - H.z) < 1.8) { scene.remove(H.g, H.glod); hattSteder.splice(i, 1); if (!s.hatter.includes(H.h)) s.hatter.push(H.h); lagre();
      gnister(H.x, 1, H.z, 0xd28aff, 24); melding(`${HATTER[H.h].ikon} Du fant en ${HATTER[H.h].navn.toLowerCase()}! Gi den til en Mixling i 🐾-menyen (trykk 🎩).`, 4200); setTimeout(nyHatt, 60000); } }

  /* laget følger etter deg */
  følgere.forEach((f, i) => {
    f.cd1 = Math.max(0, f.cd1 - dt); f.cd2 = Math.max(0, f.cd2 - dt);
    /* ved siden av og bak roboten sett fra kameraet, så de aldri skjuler den */
    const PL = [[-2.4, 0.4], [2.4, 0.4], [0, -2.4]][i];
    const mx2 = sp.x + PL[0], mz2 = sp.z + PL[1];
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
    } else if (d.tilst === 'boss') {
      const iArena = Math.hypot(sp.x - BOSS.x, sp.z - BOSS.z) < ARENA_R + 1;
      bossVis(iArena || ds < 26 ? d : null);
      if (iArena && følgere.length < MAKS_LAG) {
        /* bossen er så sterk at du må ha alle 3 Mixlingene med deg */
        const a = Math.atan2(sp.x - BOSS.x, sp.z - BOSS.z); sp.x = BOSS.x + Math.sin(a) * (ARENA_R + 3); sp.z = BOSS.z + Math.cos(a) * (ARENA_R + 3);
        if (!d.advart) { d.advart = true; melding(BOSS.konge ? `👑 HA HA HA! Jeg er ${BOSS.navn}, nivå ${BOSS.niva}! Kom tilbake med ${MAKS_LAG} Mixlinger (🐾) hvis du tør!` : `🦍🔥 BRØØØL! Lavagorillaen er nivå 25. Du må ha ${MAKS_LAG} Mixlinger med deg (🐾) for å slåss!`, 4200); setTimeout(() => { d.advart = false; }, 5000); }
      }
      if (iArena && følgere.length >= MAKS_LAG) {
        mål = ds > 3.2 ? sp : null; v = 2.6;
        d.angrepT -= dt; d.kastT -= dt;
        if (ds < 5 && d.angrepT <= 0) { d.angrepT = 2.6; d.slag = 0.5;
          for (let i = 0; i < 16; i++) { const vv = i / 16 * Math.PI * 2; gnister(d.x + Math.cos(vv) * 3.5, 0.3, d.z + Math.sin(vv) * 3.5, BOSS.farge || 0xff5a1a, 2, 1.5); }
          if (ds < 4.5 && sp.skadeT <= 0) { sp.liv -= 2; sp.skadeT = 1.4; sp.rolig = 0; hud(); melding(BOSS.konge ? `💥 ${BOSS.navn} slo i bakken!` : '💥 Lavagorillaen slo i bakken!', 1200); if (sp.liv <= 0) { sp.liv = 0; sliten(); } } }
        if (ds >= 5 && d.kastT <= 0) { d.kastT = 3.2;
          const k = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6, 0), new THREE.MeshBasicMaterial({color: BOSS.farge || 0xff5a1a})); k.position.set(d.x, 4, d.z); scene.add(k);
          lavaKast.push({k, fra: {x: d.x, z: d.z}, til: {x: sp.x, z: sp.z}, t: 0}); }
      } else { mål = Math.hypot(d.x - BOSS.x, d.z - BOSS.z) > 1 ? d.hjem : null; v = 2; if (!iArena) { d.liv = Math.min(d.maks, d.liv + d.maks * 0.05 * dt); } }
      if (d.slag > 0) { d.slag -= dt; d.g.userData.kropp.position.y = Math.sin(d.slag / 0.5 * Math.PI) * 1.2; }
    } else if (d.tilst === 'vakler') {
      /* Mega-kongen er svimmel: han angriper ikke, og du kan dytte ham */
      bossVis(d); const R = 2.6;
      if (ds < R && ds > 0.01) { const px = (d.x - sp.x) / ds, pz = (d.z - sp.z) / ds; d.x = sp.x + px * R; d.z = sp.z + pz * R; }
      d.rot += dt * 2; d.g.userData.kropp.rotation.z = Math.sin(performance.now() / 200) * 0.15;
      if (Math.hypot(d.x - SJO.x, d.z - SJO.z) < SJO.r - 0.5) { kongeIVannet(d); return; }
    } else if (d.tilst === 'svak') {
      d.svakT -= dt;
      if (d.svakT <= 0) { d.tilst = 'jakter'; d.liv = d.maks * 0.6; if (d.svakBoble) { fjernBoble(d.svakBoble); d.svakBoble = null; } }
    } else if (d.tilst === 'fanget') {
      d.fangT -= dt; if (d.bur) { d.bur.rotation.y = Math.sin(d.fangT * 20) * 0.15; }
      if (d.fangT <= 0) { fangFerdig(d); return; }
    }
    if (mål) { const dx = mål.x - d.x, dz = mål.z - d.z, a = Math.hypot(dx, dz); if (a > 0.3) { d.x += dx / a * v * dt; d.z += dz / a * v * dt; d.rot = snu(d.rot, Math.atan2(dx, dz), dt * 6); d.fart = v; } else d.fart = 0; } else d.fart = 0;
    d.x += d.skyv.x * dt; d.z += d.skyv.z * dt; d.skyv.x *= Math.pow(0.02, dt); d.skyv.z *= Math.pow(0.02, dt);
    skyvUt(d, d.boss ? 1.6 : 0.5);
    if (d.boss) { const r = Math.hypot(d.x - BOSS.x, d.z - BOSS.z); if (r > ARENA_R - 2) { d.x = BOSS.x + (d.x - BOSS.x) / r * (ARENA_R - 2); d.z = BOSS.z + (d.z - BOSS.z) / r * (ARENA_R - 2); } }
    d.g.position.set(d.x, 0, d.z); d.g.rotation.y = d.rot; animerDyr(d.g, d.fart, dt);
    d.g.userData.kropp.rotation.z = d.tilst === 'svak' || d.tilst === 'fanget' ? 0.5 : 0;
    if (d.glimt > 0) { d.glimt -= dt; d.g.userData.m.emissive.setHex(d.glimt > 0 ? 0x803030 : 0); }
  });

  /* lavakast fra bossen: flyr i en bue og treffer der roboten sto */
  for (let i = lavaKast.length - 1; i >= 0; i--) { const L = lavaKast[i]; L.t += dt / 1.1; const t = Math.min(1, L.t);
    L.k.position.set(L.fra.x + (L.til.x - L.fra.x) * t, 4 + Math.sin(t * Math.PI) * 6 - t * 4, L.fra.z + (L.til.z - L.fra.z) * t); L.k.rotation.x += dt * 6;
    if (t >= 1) { scene.remove(L.k); lavaKast.splice(i, 1); gnister(L.til.x, 0.4, L.til.z, 0xff5a1a, 18, 1.5);
      if (Math.hypot(sp.x - L.til.x, sp.z - L.til.z) < 1.8 && sp.skadeT <= 0) { sp.liv--; sp.skadeT = 1.4; sp.rolig = 0; hud(); if (sp.liv <= 0) sliten(); } } }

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

  const svak = nærSvak(), reis = !svak && vedKlode(), pass = !svak && !reis && vedPass(), hus = !svak && !reis && !pass && vedHus(), kod = !svak && !reis && !pass && !hus && vedKoder(), prt = !svak && vedPort(), dyk = !svak && vedDykk(), hk = svak ? 'fang' : reis ? 'reis' : pass ? 'pass' : hus ? 'hus' : kod ? 'koder' : prt ? 'port' : dyk ? 'dykk' : '';
  const kn = $('knappHandling'); kn.hidden = !hk;
  if (hk && kn.dataset.m !== hk) { kn.dataset.m = hk; kn.innerHTML = '<kbd>E</kbd>' + (hk === 'fang' ? '🎯' : hk === 'reis' ? '🌍' : hk === 'hus' ? '🍪' : hk === 'koder' ? '🌭' : hk === 'port' ? '🚪' : hk === 'dykk' ? '🌊' : STED.passTil === 'skog' ? '🌲' : '⛏️'); kn.setAttribute('aria-label', hk === 'fang' ? 'Fang' : hk === 'reis' ? 'Reis videre' : hk === 'hus' ? 'Pepperkakehuset' : hk === 'koder' ? 'EVN Koder' : hk === 'port' ? 'Porten' : hk === 'dykk' ? 'Dykk ned' : 'Gruva'); }
  $('hint').textContent = svak ? (TOUCH ? `Trykk 🎯 for å fange ${svak.a.navn}` : `Trykk E for å fange ${svak.a.navn}`) : reis ? (TOUCH ? 'Trykk 🌍 for å reise videre' : 'Trykk E for å reise videre') : pass ? (STED.passTil === 'skog' ? 'Trykk ' + (TOUCH ? '🌲' : 'E') + ' for å gå ut av gruva' : s.gruveApen ? 'Trykk ' + (TOUCH ? '⛏️' : 'E') + ' for å gå inn i gruva' : 'Trykk ' + (TOUCH ? '⛏️' : 'E') + ' ved steinraset') : hus ? 'Trykk ' + (TOUCH ? '🍪' : 'E') + ' for å gå inn i pepperkakehuset' : '';
  if (bobleP.p) { const a = bobleP.p.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) + dt * (STED.demon ? 1.4 : 2); if (y > 20) y -= 20; a.setY(i, y); a.setX(i, a.getX(i) + Math.sin(y * 2 + i) * dt * 0.2); } a.needsUpdate = true; bobleP.p.position.set(sp.x, 0, sp.z); }
  oppdaterSted(dt);
  if (snøfall.p) { const a = snøfall.p.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) - dt * 2.2; if (y < 0) y += 20; a.setY(i, y); a.setX(i, a.getX(i) + Math.sin(y + i) * dt * 0.3); } a.needsUpdate = true; snøfall.p.position.set(sp.x, 0, sp.z); }
  klode.rotation.y += dt * 0.6; klode.userData.glod.material.opacity = 0.3 + Math.abs(Math.sin(performance.now() / 500)) * 0.4;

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
  ville.forEach(d => { if (d.boss || avst(d, sp) > 22) { d.bar.style.display = 'none'; return; } tilSkjerm(d.x, d.g.userData.hoyde * 1.5 + 0.6, d.z, d.bar); d.bar.firstChild.style.width = Math.max(0, d.liv / d.maks * 100) + '%'; d.bar.firstChild.style.background = d.tilst === 'svak' || d.tilst === 'fanget' ? '#ffd23f' : '#ff5c5c'; });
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
if (VILLE.length) for (let i = 0; i < VILL_ANTALL; i++) nyVill(VILLE[i % VILLE.length]);
lagBeboere();
if (STED.landsby && !beboere.length) setTimeout(() => { if (startet) melding('🏘️ Her skal Mixlingene dine bo! De som ikke er med deg på tur, flytter inn her.', 5000); }, 4000);
function nyBoss() {
  const a = ARTER[BOSS.art], g = lagDyr(a.kropp, a.el); g.scale.setScalar(4); scene.add(g);
  const d = {art: BOSS.art, a, g, niva: BOSS.niva, maks: BOSS.liv, liv: BOSS.liv, x: BOSS.x, z: BOSS.z, hjem: {x: BOSS.x, z: BOSS.z}, rot: 0, fart: 0, tilst: 'boss', boss: true, skyv: {x: 0, z: 0}, glimt: 0, angrepT: 2, kastT: 3};
  const bar = document.createElement('div'); bar.className = 'livbar'; bar.innerHTML = '<i></i><span></span>'; $('bobler').appendChild(bar); d.bar = bar; bar.style.display = 'none';
  bar.lastChild.textContent = '👑 BOSS · Nivå ' + BOSS.niva;
  if (BOSS.konge) g.scale.setScalar(4.6);
  g.position.set(d.x, 0, d.z); ville.push(d); return d;
}
if (BOSS && !(BOSS.konge && (s.konge.fase === 1 || s.konge.fase === 3))) nyBoss();
if (BOSS && BOSS.konge && s.konge.fase === 3) visPort();
for (let i = 0; i < 9; i++) nyttEgg();
leggUtBiter();
for (let i = 0; i < 3; i++) nyHatt();
requestAnimationFrame(løkke);
spiller.position.set(sp.x, 0, sp.z);

/* ---------- Start, pause og kart ---------- */
document.body.classList.toggle('touch', TOUCH);
function startSpill(reist) {
  if (startet) return;
  startet = true; $('start').classList.remove('vis'); $('hud').hidden = false; $('kontroller').hidden = false;
  /* en reise laster siden på nytt: da teller vi ikke en ny spillstart */
  hud(); if (!reist) try { document.dispatchEvent(new Event('evn-start')); } catch (e) {}
  if (!s.mix.length) visStartvalg();
  else { byggLag(); melding(reist ? (STED.hilsen || `${STED.ikon} Velkommen til ${STED.navn.toLowerCase()}!`) : 'Velkommen tilbake! Mixlingene dine venter 🐾', STED.hilsen && reist ? 6000 : 3000); }
  if (TESTMODUS) setTimeout(() => melding('🧪 Testmodus: egen lagring', 2000), 3200);
}
$('startBtn').addEventListener('click', () => startSpill(false));
if (REIST && s.mix.length) setTimeout(() => startSpill(true), 0);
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
    info: () => `${STED.ikon} ${STED.navn} · 🐾 ${s.mix.length} Mixlinger`,
    tegn: (c, b, h) => {
      const sk = b / ((VERDEN + 14) * 2), px = x => b / 2 + x * sk, pz = z => h / 2 + z * sk, f = Math.min(2, Math.max(1, b / 600));
      c.fillStyle = '#8a8578'; c.beginPath(); c.arc(b / 2, h / 2, (VERDEN + 12) * sk, 0, 7); c.fill();
      c.fillStyle = STED.bakke[0]; c.beginPath(); c.arc(b / 2, h / 2, VERDEN * sk, 0, 7); c.fill();
      c.fillStyle = '#1f4f2a'; trær.forEach(t => { c.fillRect(px(t.x) - 1.5, pz(t.z) - 1.5, 3, 3); });
      c.fillStyle = '#7a9a4a'; c.beginPath(); c.arc(px(0), pz(0), LEIR * sk, 0, 7); c.fill();
      c.fillStyle = '#8a7350'; c.fillRect(px(-1.5), pz(-VERDEN), 3 * sk, (VERDEN - LEIR) * sk);
      const ikon = (t, x, z, st) => { c.font = `${(st || 22) * f}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, px(x), pz(z)); };
      ikon('🏕️', 0, 0); ikon('🌍', KLODE.x, KLODE.z, 18); if (BOSS) ikon(BOSS.konge ? '🏰' : '🌋', BOSS.x, BOSS.z, 26); kongeBiter.forEach(B => ikon(B.ikon, B.x, B.z, 16)); ikon('⛰️', 0, -VERDEN - 6);
      eggSteder.forEach(e => ikon('🥚', e.x, e.z, 16));
      ville.forEach(d => ikon(d.a.ikon, d.x, d.z, 14));
      hattSteder.forEach(H => ikon('🎩', H.x, H.z, 16)); bokstaver.forEach(B => ikon('🔤', B.x, B.z, 18)); ikon('🌭', KODER.x, KODER.z, 16);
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
if (TESTMODUS) window.__mx = {s, sp, ville, følgere: () => følgere, eggSteder, trekk, fang, treff, klekk, apneLag, lukkLag, byggLag, lagDyr, ARTER, scene, kamera, PASS, VERDEN, BOSS, HUS, apneKal, lukkKal, DAG_I_DAG, tell, hattSteder, HATTER, lagHatt, tegnHattvalg, apneReise, lukkReise, reisTil, STED, KLODE, abuse, startAbuse, apneKode, bokstaver, apneKoder, KODER, ORD, manglerBokst, kongeBiter, BITER, BOSS_: () => BOSS, SJO, visPort, vedPort, beboere, DYKK, vedDykk, TORG, KIRKE, VULK, STEDER};
})();
