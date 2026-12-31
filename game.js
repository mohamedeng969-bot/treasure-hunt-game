/* TREASURE HUNT — Treasure World
   World 1: The Old Temple. Vertical slice, one level.
   No dependencies, no network. */
(function () {
'use strict';

/* ---------------- helpers ---------------- */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const approach = (v, target, delta) => v < target ? Math.min(v + delta, target) : Math.max(v - delta, target);
function hash(n) { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }

/* ---------------- dom ---------------- */
const cv = document.getElementById('cv');
const ctx = cv.getContext('2d', { alpha: false });
const stage = document.getElementById('stage');
const elHearts = document.getElementById('hearts');
const elTimer = document.getElementById('timer');
const elCoins = document.getElementById('coins');
const elCoinsTotal = document.getElementById('coinsTotal');
const elToast = document.getElementById('toast');
const elOverlay = document.getElementById('overlay');
const cards = {
  start: document.getElementById('card-start'),
  win: document.getElementById('card-win'),
  lose: document.getElementById('card-lose'),
  pause: document.getElementById('card-pause'),
  select: document.getElementById('card-select'),
  worlds: document.getElementById('card-worlds')
};

/* ---------------- tuning ---------------- */
const VIEW_H = 420;            // world units visible vertically
const ACCEL = 1900;
const AIR_ACCEL = 1250;
const FRICTION = 2400;
const MAX_SPEED = 268;
const GRAVITY = 2050;
const JUMP_V = -662;
const MAX_FALL = 980;
const COYOTE = 0.09;
const BUFFER = 0.12;
const JUMP_CUT = 0.42;
const HURT_INVULN = 1.25;
const START_HEARTS = 3;

/* ---------------- level ---------------- */
/* ---------------- levels ---------------- */
/* compact builder: p=platforms [x,y,w,h], c=coins [x,y], s=spikes [x,y,w],
   t=torches [x,y], m=movers [x0,y0,w,range,speed,phase,axis], k=crumbles [x,y,w,h] */
function mk(d) {
  return {
    name: d.n,
    width: d.w,
    spawn: { x: d.sx || 60, y: 340 },
    platforms: (d.p || []).map(function (a) { return { x: a[0], y: a[1], w: a[2], h: a[3] }; }),
    coins: (d.c || []).map(function (a) { return { x: a[0], y: a[1] }; }),
    spikes: (d.s || []).map(function (a) { return { x: a[0], y: a[1], w: a[2] }; }),
    torches: (d.t || []).map(function (a) { return { x: a[0], y: a[1] }; }),
    movers: (d.m || []).map(function (a) {
      return { x0: a[0], y0: a[1], w: a[2], h: 20, range: a[3], speed: a[4], phase: a[5] || 0, axis: a[6] || 'x', x: a[0], y: a[1], dx: 0, dy: 0 };
    }),
    crumbles: (d.k || []).map(function (a) { return { x: a[0], y: a[1], w: a[2], h: a[3], st: 0, timer: 0 }; }),
    treasure: d.tr ? { x: d.tr[0], y: d.tr[1], r: 74 } : null,
    goal: { x: d.g[0], y: d.g[1] || 206, w: 100, h: 134 },
    hints: []
  };
}

const LEVELS = [
{
  name: 'المعبد القديم',
  width: 5600,
  spawn: { x: 70, y: 340 },
  platforms: [
    { x: 0,    y: 340, w: 600, h: 120 },
    { x: 280,  y: 258, w: 96,  h: 18 },
    { x: 700,  y: 340, w: 340, h: 120 },
    { x: 1150, y: 340, w: 170, h: 120 },
    { x: 1320, y: 296, w: 140, h: 164 },
    { x: 1460, y: 252, w: 180, h: 208 },
    { x: 1640, y: 296, w: 120, h: 164 },
    { x: 1760, y: 340, w: 440, h: 120 },
    { x: 2300, y: 340, w: 260, h: 120 },
    { x: 2560, y: 276, w: 150, h: 24 },
    { x: 2760, y: 340, w: 180, h: 120 },
    { x: 3060, y: 340, w: 280, h: 120 },
    { x: 3340, y: 296, w: 130, h: 164 },
    { x: 3470, y: 252, w: 130, h: 208 },
    { x: 3600, y: 208, w: 150, h: 252 },
    { x: 3750, y: 340, w: 380, h: 120 },
    { x: 4250, y: 340, w: 320, h: 120 },
    { x: 4570, y: 296, w: 140, h: 164 },
    { x: 4710, y: 340, w: 240, h: 120 },
    { x: 4950, y: 340, w: 650, h: 120 }
  ],
  coins: [
    { x: 250, y: 302 }, { x: 328, y: 220 },
    { x: 606, y: 296 }, { x: 650, y: 260 }, { x: 672, y: 292 },
    { x: 1240, y: 300 },
    { x: 1390, y: 256 },
    { x: 1550, y: 212 },
    { x: 2234, y: 298 }, { x: 2276, y: 278 },
    { x: 2635, y: 234 },
    { x: 3200, y: 300 },
    { x: 3675, y: 166 },
    { x: 4190, y: 288 },
    { x: 4640, y: 256 },
    { x: 5010, y: 300 }, { x: 5090, y: 300 }
  ],
  spikes: [
    { x: 900,  y: 340, w: 48 },
    { x: 2400, y: 340, w: 54 },
    { x: 4850, y: 340, w: 64 }
  ],
  torches: [
    { x: 300, y: 244 }, { x: 830, y: 236 }, { x: 1500, y: 172 },
    { x: 1900, y: 240 }, { x: 2420, y: 232 }, { x: 2900, y: 240 },
    { x: 3400, y: 190 }, { x: 3800, y: 240 }, { x: 4400, y: 240 },
    { x: 5120, y: 232 }, { x: 5430, y: 190 }
  ],
  movers: [
    { x0: 2950, y0: 322, w: 96, h: 20, range: 54, speed: 1.15, phase: 0 },
    { x0: 4120, y0: 310, w: 96, h: 20, range: 62, speed: 0.95, phase: 2.1 }
  ],
  treasure: { x: 1995, y: 306, r: 74 },
  goal: { x: 5350, y: 206, w: 100, h: 134 },
  hints: [{ x: 1980, y: 300, r: 120, text: 'في حاجة بتلمع جوه الحيطة… اضغط E' }]
},
  mk({ n: 'السلالم المعلّقة', w: 4200, sx: 60, g: [3960],
    p: [[0,340,520,120],[640,340,160,120],[880,296,120,164],[1080,252,120,208],[1280,208,140,252],[1500,208,140,252],[1720,252,120,208],[1920,296,120,164],[2120,340,280,120],[2500,340,200,120],[2780,296,120,164],[2960,340,320,120],[3380,340,820,120]],
    c: [[300,302],[700,302],[940,258],[1140,214],[1350,170],[1570,170],[1780,214],[1980,258],[2200,302],[2600,302],[2840,258],[3100,302],[3500,302],[3700,302],[3950,302]],
    t: [[200,244],[1000,220],[1400,180],[2300,240],[3050,240],[3600,240]] }),

  mk({ n: 'أنهار النار', w: 4600, sx: 60, g: [4380],
    p: [[0,340,580,120],[700,340,240,120],[1060,340,260,120],[1440,340,200,120],[1760,340,300,120],[2180,340,220,120],[2520,340,260,120],[2900,340,200,120],[3220,340,300,120],[3640,340,240,120],[4000,340,600,120]],
    c: [[300,302],[800,302],[1150,302],[1520,302],[1900,302],[2250,302],[2640,302],[2980,302],[3300,302],[3720,302],[4100,302],[4250,302],[640,252],[2460,252],[3150,252],[3940,252]],
    s: [[1160,340,48],[2650,340,48],[3720,340,48]],
    t: [[200,244],[900,240],[1600,240],[2300,240],[3000,240],[3500,240],[4200,240]],
    m: [[600,300,90,40,0.9,0,'x'],[2440,300,90,45,1.1,1,'x'],[3080,296,90,40,1.0,2,'x'],[3880,300,90,40,0.8,0.5,'x']] }),

  mk({ n: 'الحجر المتفتّت', w: 4400, sx: 60, g: [4180],
    p: [[0,340,600,120],[820,340,240,120],[1360,340,220,120],[1880,340,200,120],[2380,340,240,120],[2920,340,220,120],[3440,340,960,120]],
    c: [[300,302],[900,302],[1450,302],[1950,302],[2450,302],[3000,302],[3550,302],[3700,302],[3900,302],[675,290],[1195,290],[1715,290],[2225,290],[2765,290],[3285,290]],
    s: [[960,340,48],[2500,340,48],[3550,340,48]],
    t: [[200,244],[1200,240],[1800,240],[2500,240],[3100,240],[3600,240],[4200,240]],
    k: [[640,340,70,18],[740,340,70,18],[1090,340,70,18],[1180,340,70,18],[1270,340,70,18],[1610,340,70,18],[1700,340,70,18],[1790,340,70,18],[2110,340,70,18],[2200,340,70,18],[2290,340,70,18],[2650,340,70,18],[2740,340,70,18],[2830,340,70,18],[3170,340,70,18],[3260,340,70,18],[3350,340,70,18]] }),

  mk({ n: 'القفزة الطويلة', w: 4800, sx: 60, g: [4380],
    p: [[0,340,420,120],[540,340,80,120],[740,320,80,140],[940,340,80,120],[1140,320,80,140],[1340,300,80,160],[1540,320,80,140],[1740,340,80,120],[1940,300,80,160],[2140,280,80,180],[2340,320,80,140],[2540,340,80,120],[2740,300,80,160],[2940,340,120,120],[3160,340,80,120],[3340,320,80,140],[3540,340,80,120],[3740,340,900,120]],
    c: [[460,302],[600,290],[800,270],[1000,290],[1200,270],[1400,250],[1600,270],[1800,290],[2000,250],[2200,230],[2400,270],[2600,290],[2800,250],[3000,290],[3220,290],[3400,270],[3600,290],[3900,302],[4100,302]],
    s: [[3800,340,48]],
    t: [[200,244],[1000,230],[2000,220],[3000,230],[3900,240]] }),

  mk({ n: 'المعبر', w: 4200, sx: 60, g: [3960],
    p: [[0,340,600,120],[720,340,320,120],[1140,340,260,120],[1520,340,300,120],[1920,340,260,120],[2300,340,320,120],[2720,340,240,120],[3080,340,1120,120]],
    c: [[300,302],[800,302],[1200,302],[1600,302],[2000,302],[2400,302],[2800,302],[3200,302],[3400,302],[3600,302],[640,250],[1440,250],[2160,250],[2900,250]],
    s: [[1700,340,48],[3300,340,48]],
    t: [[200,244],[900,240],[1800,240],[2500,240],[3100,240],[3600,240]],
    m: [[600,300,90,40,0.9,0,'x'],[1440,300,90,45,1.1,1,'x'],[2160,300,90,40,1.0,2,'x'],[2900,300,90,45,0.8,0.5,'x']] }),

  mk({ n: 'الشوك', w: 4600, sx: 60, g: [4400],
    p: [[0,340,540,120],[660,340,300,120],[1060,340,320,120],[1480,340,280,120],[1860,340,300,120],[2260,340,320,120],[2680,340,280,120],[3060,340,320,120],[3480,340,280,120],[3860,340,740,120]],
    c: [[300,302],[700,302],[1100,302],[1520,302],[1900,302],[2300,302],[2720,302],[3100,302],[3520,302],[3900,302],[4100,302]],
    s: [[780,340,48],[1180,340,48],[1600,340,48],[1980,340,48],[2380,340,48],[2800,340,48],[3180,340,48],[3600,340,48]],
    t: [[200,244],[900,240],[1700,240],[2500,240],[3300,240],[4000,240]] }),

  mk({ n: 'الخزنة', w: 5000, sx: 60, g: [4700], tr: [2260,300],
    p: [[0,340,640,120],[760,340,280,120],[1160,340,300,120],[1580,340,260,120],[1960,340,300,120],[2380,340,260,120],[2760,340,300,120],[3180,340,240,120],[3700,340,1300,120]],
    c: [[300,302],[900,302],[1300,302],[1700,302],[2100,302],[2500,302],[2900,302],[3300,302],[3800,302],[4000,302],[4200,302]],
    s: [[820,340,48],[2440,340,48],[4000,340,48]],
    t: [[200,244],[1000,240],[1900,240],[2700,240],[3500,240],[4200,240]],
    k: [[3450,340,70,18],[3540,340,70,18],[3620,340,70,18]] }),

  mk({ n: 'البرج', w: 5200, sx: 60, g: [5050],
    p: [[0,340,520,120],[640,340,260,120],[1000,300,160,160],[1260,260,160,200],[1520,220,160,240],[1780,260,140,200],[2020,300,140,160],[2260,340,300,120],[2660,340,240,120],[3000,300,160,160],[3260,260,160,200],[3520,220,180,240],[3800,260,140,200],[4040,340,280,120],[4420,340,260,120],[4780,340,420,120]],
    c: [[300,302],[750,302],[1080,262],[1340,222],[1600,182],[1850,222],[2090,262],[2350,302],[2740,302],[3080,262],[3340,222],[3610,182],[3870,222],[4120,302],[4500,302],[4900,302],[5050,302]],
    s: [[2350,340,48],[4500,340,48],[4900,340,48]],
    t: [[200,244],[1100,220],[1600,180],[2400,240],[3200,220],[3800,240],[4600,240]],
    m: [[2600,300,90,50,1.0,0,'x']] }),

  mk({ n: 'قلب المعبد', w: 6000, sx: 60, g: [5750], tr: [2260,300],
    p: [[0,340,580,120],[700,340,220,120],[1040,300,180,160],[1340,260,160,200],[1620,220,180,240],[1920,260,140,200],[2180,300,140,160],[2440,340,280,120],[2840,340,200,120],[3160,300,160,160],[3440,260,160,200],[3720,220,180,240],[4020,260,140,200],[4280,340,260,120],[4660,340,220,120],[5000,340,160,120],[5340,340,660,120]],
    c: [[300,302],[800,302],[1120,262],[1420,222],[1700,182],[1990,222],[2250,262],[2520,302],[2920,302],[3240,262],[3520,222],[3800,182],[4100,222],[4380,302],[4760,302],[5100,302],[5450,302],[5650,302]],
    s: [[2600,340,48],[5580,340,48]],
    t: [[200,244],[1100,220],[1700,180],[2400,240],[3300,220],[3900,240],[4600,240],[5500,240]],
    k: [[5190,340,120,18]] })

];

let LEVEL = LEVELS[0];
let levelIndex = 0;

/* ---------------- save ---------------- */
const SAVE_KEY = 'th_save_v1';
const DEFAULT_SAVE = { levels: {}, w2: {}, w3: {}, bestTime: null, bestStars: 0, coins: 0, treasure: false, runs: 0 };
let save = loadSave();

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return Object.assign({}, DEFAULT_SAVE);
    const o = JSON.parse(raw);
    const s = Object.assign({}, DEFAULT_SAVE, o && typeof o === 'object' ? o : {});
    if (!s.levels || typeof s.levels !== 'object') s.levels = {};
    if (!s.w2 || typeof s.w2 !== 'object') s.w2 = {};
    if (!s.w3 || typeof s.w3 !== 'object') s.w3 = {};
    // migrate a pre-levels save: one finished level, unknown stars
    if (!s.levels['1'] && s.bestTime != null) {
      s.levels['1'] = { stars: Math.max(1, s.bestStars || 1), bestTime: s.bestTime, coins: 0 };
    }
    return s;
  } catch (e) { return Object.assign({}, DEFAULT_SAVE); }
}
function writeSave() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {}
}

/* ---------------- input ---------------- */
const keys = Object.create(null);
const pad = { left: false, right: false, jump: false, interact: false };
let jumpPressed = false, interactPressed = false;

const LEFT_KEYS = ['ArrowLeft', 'KeyA'];
const RIGHT_KEYS = ['ArrowRight', 'KeyD'];
const JUMP_KEYS = ['Space', 'ArrowUp', 'KeyW', 'KeyK'];

function isLeft() { return pad.left || LEFT_KEYS.some(k => keys[k]); }
function isRight() { return pad.right || RIGHT_KEYS.some(k => keys[k]); }
function isJumpHeld() { return pad.jump || JUMP_KEYS.some(k => keys[k]); }

addEventListener('keydown', e => {
  if (e.repeat) { if (JUMP_KEYS.includes(e.code) || e.code === 'KeyE') e.preventDefault(); return; }
  if (JUMP_KEYS.includes(e.code)) { keys[e.code] = true; jumpPressed = true; e.preventDefault(); }
  else if (e.code === 'KeyE') { interactPressed = true; }
  else if (e.code === 'Escape' || e.code === 'KeyP') { togglePause(); }
  else { keys[e.code] = true; }
  if (e.code === 'Space') e.preventDefault();
}, { passive: false });

addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; pad.left = pad.right = pad.jump = pad.interact = false; });

/* touch pads: pointer events, with capture so a sliding thumb keeps working */
document.querySelectorAll('.pad').forEach(btn => {
  const act = btn.dataset.act;
  const on = ev => {
    ev.preventDefault();
    btn.classList.add('on');
    if (act === 'jump') { pad.jump = true; jumpPressed = true; }
    else if (act === 'interact') { pad.interact = true; interactPressed = true; }
    else pad[act] = true;
    try { btn.setPointerCapture(ev.pointerId); } catch (e) {}
  };
  const off = ev => {
    ev.preventDefault();
    btn.classList.remove('on');
    if (act === 'jump') pad.jump = false;
    else if (act === 'interact') pad.interact = false;
    else pad[act] = false;
  };
  btn.addEventListener('pointerdown', on);
  btn.addEventListener('pointerup', off);
  btn.addEventListener('pointercancel', off);
  btn.addEventListener('pointerleave', off);
  btn.addEventListener('contextmenu', e => e.preventDefault());
});

const IS_TOUCH = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
if (IS_TOUCH) document.body.classList.add('touch');

/* ---------------- landscape gate (phones only) ---------------- */
let started = false, rotateGateOn = false, gatePaused = false;
const elRotate = document.getElementById('rotate');

function goFullscreenLandscape() {
  if (!IS_TOUCH) return;
  try {
    const el = document.documentElement;
    const req = el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen;
    if (req && !document.fullscreenElement) {
      const p = req.call(el, { navigationUI: 'hide' });
      if (p && typeof p.catch === 'function') p.catch(function () {});
    }
  } catch (e) {}
  try {
    const so = screen.orientation;
    if (so && typeof so.lock === 'function') {
      const p = so.lock('landscape');
      if (p && typeof p.catch === 'function') p.catch(function () {});
    }
  } catch (e) {}
}

function checkOrientation() {
  if (!elRotate) return;
  const portrait = window.innerHeight > window.innerWidth;
  const need = IS_TOUCH && portrait && started;
  if (need && !rotateGateOn) {
    rotateGateOn = true;
    elRotate.hidden = false;
    if (S.mode === 'play') { S.mode = 'pause'; gatePaused = true; }
  } else if (!need && rotateGateOn) {
    rotateGateOn = false;
    elRotate.hidden = true;
    if (gatePaused && S.mode === 'pause') { S.mode = 'play'; gatePaused = false; }
  }
}
addEventListener('orientationchange', function () { setTimeout(checkOrientation, 60); });
addEventListener('resize', checkOrientation);

/* ---------------- canvas sizing ---------------- */
let view = { w: 0, h: 0, dpr: 1, scale: 1, visW: 700, visH: 400 };
function resize() {
  const r = stage.getBoundingClientRect();
  const dpr = Math.min(devicePixelRatio || 1, 2);
  view.w = Math.max(240, Math.round(r.width));
  view.h = Math.max(160, Math.round(r.height));
  view.dpr = dpr;
  cv.width = Math.round(view.w * dpr);
  cv.height = Math.round(view.h * dpr);
  // keep ~500 units of world across and at least ~360 down, so a phone portrait
  // view still shows what is coming and a landscape view does not shrink the hero
  view.scale = Math.min(view.w / 500, view.h / 360);
  view.visW = view.w / view.scale;
  view.visH = view.h / view.scale;
  buildGradients();
  ctx.imageSmoothingEnabled = true;
  padGeom = undefined;
}
addEventListener('resize', resize);
addEventListener('orientationchange', () => setTimeout(resize, 120));

/* ---------------- state ---------------- */
const S = {
  mode: 'start',        // start | play | win | lose | pause
  t: 0,                 // seconds of play
  clock: 0,             // wall clock for animation
  coins: 0,
  hearts: START_HEARTS,
  treasure: false,
  treasureRevealed: false,
  shake: 0,
  flash: 0,
  hintShown: false,
  toastT: 0,
  deaths: 0
};

const P = {
  x: LEVEL.spawn.x, y: LEVEL.spawn.y, vx: 0, vy: 0,
  w: 30, h: 40,
  onGround: false, coyote: 0, buffer: 0, facing: 1,
  squash: 0, invuln: 0, groundMover: null,
  scarf: []
};

let camX = 0, camY = 0;
let coins = [];
let crumbles = [];
let particles = [];
let dust = [];

function resetRun(keepTreasure) {
  S.t = 0; S.coins = 0; S.hearts = START_HEARTS; S.treasure = false;
  S.shake = 0; S.flash = 0; S.hintShown = false; S.deaths = 0;
  S.treasureRevealed = false;
  P.x = LEVEL.spawn.x; P.y = LEVEL.spawn.y; P.vx = 0; P.vy = 0;
  P.onGround = false; P.coyote = 0; P.buffer = 0; P.facing = 1;
  P.squash = 0; P.invuln = 0; P.groundMover = null;
  P.scarf = [];
  checkpoint = { x: LEVEL.spawn.x, y: LEVEL.spawn.y };
  coins = LEVEL.coins.map((c, i) => ({ x: c.x, y: c.y, got: false, phase: i * 0.7 }));
  crumbles = (LEVEL.crumbles || []).map(c => ({ x: c.x, y: c.y, w: c.w, h: c.h, st: 0, timer: 0, shake: 0 }));
  particles = [];
  camX = clamp(P.x - view.visW * 0.35, 0, Math.max(0, LEVEL.width - view.visW));
  camY = 0;
  syncHud();
}

let checkpoint = { x: LEVEL.spawn.x, y: LEVEL.spawn.y };

/* ---------------- hud ---------------- */
function syncHud() {
  const of = document.querySelector('.coin-chip .of');
  if (MODE === 'platform') {
    elCoins.textContent = S.coins;
    elCoinsTotal.textContent = LEVEL.coins.length;
    if (of) of.style.display = '';
    elHearts.style.visibility = '';
    let h = '';
    for (let i = 0; i < START_HEARTS; i++) h += '<i class="' + (i < S.hearts ? '' : 'off') + '"></i>';
    elHearts.innerHTML = h;
  } else {
    elCoins.textContent = MODE === 'puzzle' ? PZ.taps : MZ.moves;
    elCoinsTotal.textContent = '';
    if (of) of.style.display = 'none';
    elHearts.innerHTML = '';
    elHearts.style.visibility = 'hidden';
  }
  elTimer.textContent = fmtTime(S.t);
  elTimer.classList.toggle('warn', S.t > 100);
}
function fmtTime(t) {
  const m = Math.floor(t / 60), s = Math.floor(t % 60);
  return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
}
let toastTimer = 0;
function toast(msg, ms) {
  elToast.textContent = msg;
  elToast.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => elToast.classList.remove('on'), ms || 2200);
}

/* ---------------- audio (tiny synth, no files) ---------------- */
let actx = null;
function unlockAudio() {
  if (actx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try { actx = new AC(); } catch (e) { actx = null; }
}
function tone(freq, dur, type, vol, slideTo) {
  if (!actx || actx.state === 'suspended') return;
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type || 'square';
  o.frequency.setValueAtTime(freq, actx.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, actx.currentTime + dur);
  g.gain.setValueAtTime(0.0001, actx.currentTime);
  g.gain.exponentialRampToValueAtTime(vol || 0.08, actx.currentTime + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur);
  o.connect(g); g.connect(actx.destination);
  o.start(); o.stop(actx.currentTime + dur + 0.02);
}
const sfx = {
  jump: () => tone(300, 0.16, 'square', 0.055, 520),
  land: () => tone(150, 0.08, 'sine', 0.05, 90),
  coin: () => { tone(940, 0.09, 'sine', 0.07); setTimeout(() => tone(1420, 0.11, 'sine', 0.055), 55); },
  hurt: () => tone(200, 0.28, 'sawtooth', 0.07, 70),
  treasure: () => { [660, 880, 1320].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.06), i * 90)); },
  win: () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.32, 'triangle', 0.06), i * 110)); }
};

/* ---------------- particles ---------------- */
function burst(x, y, n, color, spread) {
  const sp = spread || 150;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = sp * (0.35 + Math.random() * 0.8);
    particles.push({
      x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60,
      life: 0, max: 0.45 + Math.random() * 0.45,
      color: color, size: 2 + Math.random() * 3, grav: 520
    });
  }
}
function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life += dt;
    if (p.life >= p.max) { particles.splice(i, 1); continue; }
    p.vy += p.grav * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
  }
}
for (let i = 0; i < 26; i++) {
  dust.push({ x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 1.8, s: 0.006 + Math.random() * 0.014, a: 0.06 + Math.random() * 0.16, p: Math.random() * 6.28 });
}

/* ---------------- collision ---------------- */
const solids = [];
function buildSolids() {
  solids.length = 0;
  for (let i = 0; i < LEVEL.platforms.length; i++) solids.push(LEVEL.platforms[i]);
  for (let i = 0; i < LEVEL.movers.length; i++) {
    const m = LEVEL.movers[i];
    solids.push({ x: m.x, y: m.y, w: m.w, h: m.h, mover: m });
  }
  for (let i = 0; i < crumbles.length; i++) {
    const c = crumbles[i];
    if (c.st === 2) continue;
    solids.push({ x: c.x, y: c.y, w: c.w, h: c.h, crumb: c });
  }
}
function updateMovers(dt) {
  for (let i = 0; i < LEVEL.movers.length; i++) {
    const m = LEVEL.movers[i];
    const prevX = m.x === undefined ? m.x0 : m.x;
    const prevY = m.y === undefined ? m.y0 : m.y;
    const off = Math.sin(S.clock * m.speed + m.phase) * m.range;
    m.x = m.axis === 'y' ? m.x0 : m.x0 + off;
    m.y = m.axis === 'y' ? m.y0 + off : m.y0;
    m.dx = m.x - prevX;
    m.dy = m.y - prevY;
  }
}
function overlaps(ax, ay, aw, ah, b) {
  return ax < b.x + b.w && ax + aw > b.x && ay < b.y + b.h && ay + ah > b.y;
}

/* ---------------- player ---------------- */
function updatePlayer(dt) {
  const ax = (isRight() ? 1 : 0) - (isLeft() ? 1 : 0);

  if (ax !== 0) {
    const a = (P.onGround ? ACCEL : AIR_ACCEL) * dt;
    P.vx = approach(P.vx, ax * MAX_SPEED, a);
    P.facing = ax;
  } else {
    const f = (P.onGround ? FRICTION : FRICTION * 0.42) * dt;
    P.vx = approach(P.vx, 0, f);
  }

  if (jumpPressed) { P.buffer = BUFFER; jumpPressed = false; }
  P.buffer = Math.max(0, P.buffer - dt);
  P.coyote = P.onGround ? COYOTE : Math.max(0, P.coyote - dt);

  if (P.buffer > 0 && P.coyote > 0) {
    P.vy = JUMP_V;
    P.onGround = false; P.coyote = 0; P.buffer = 0; P.groundMover = null;
    P.squash = -0.16;
    sfx.jump();
    burst(P.x + P.w / 2, P.y + P.h, 5, '#8fa0b3', 90);
  }
  // variable jump height
  if (!isJumpHeld() && P.vy < JUMP_V * 0.58) P.vy = JUMP_V * 0.58;

  P.vy = Math.min(P.vy + GRAVITY * dt, MAX_FALL);

  if (P.groundMover) { P.x += P.groundMover.dx || 0; P.y += P.groundMover.dy || 0; }
  P.x += P.vx * dt;
  resolveAxis('x');
  P.y += P.vy * dt;
  const wasAir = !P.onGround;
  const landV = P.vy;
  P.onGround = false;
  resolveAxis('y', wasAir, landV);

  P.x = clamp(P.x, 0, LEVEL.width - P.w);
  P.squash = approach(P.squash, 0, dt * 2.6);
  P.invuln = Math.max(0, P.invuln - dt);

  // checkpoint on solid ground, away from ledges
  if (P.onGround && !P.groundMover) {
    for (let i = 0; i < LEVEL.platforms.length; i++) {
      const s = LEVEL.platforms[i];
      if (Math.abs(P.y + P.h - s.y) < 1.5 && P.x > s.x + 18 && P.x + P.w < s.x + s.w - 18) {
        checkpoint.x = P.x; checkpoint.y = P.y;
      }
    }
  }

  // scarf trail
  P.scarf.unshift({ x: P.x + P.w / 2 - P.facing * 5, y: P.y + 14 });
  if (P.scarf.length > 7) P.scarf.pop();

  // hazards
  if (P.y > 520) {
    if (P.invuln > 0) respawn(); else hurt('وقعت في الهاوية');
    return;
  }
  for (let i = 0; i < LEVEL.spikes.length; i++) {
    const s = LEVEL.spikes[i];
    if (overlaps(P.x + 3, P.y + 3, P.w - 6, P.h - 3, { x: s.x, y: s.y - 15, w: s.w, h: 15 })) {
      hurt('جبت في الشوك'); return;
    }
  }

  // coins
  for (let i = 0; i < coins.length; i++) {
    const c = coins[i];
    if (c.got) continue;
    if (Math.abs(c.x - (P.x + P.w / 2)) < 24 && Math.abs(c.y - (P.y + P.h / 2)) < 26) {
      c.got = true; S.coins++; syncHud(); sfx.coin();
      burst(c.x, c.y, 8, '#ffd97a', 120);
    }
  }

  // treasure
  const tr = LEVEL.treasure;
  if (!tr) { interactPressed = false; }
  const d = tr ? Math.hypot(P.x + P.w / 2 - tr.x, P.y + P.h / 2 - tr.y) : 9999;
  if (tr && !S.treasureRevealed && d < tr.r + 40) {
    if (!S.hintShown) { S.hintShown = true; toast('في حاجة بتلمع جوه الحيطة… اضغط E', 2600); }
  }
  if (interactPressed) {
    interactPressed = false;
    if (tr && !S.treasure && d < tr.r) {
      S.treasure = true; S.treasureRevealed = true;
      sfx.treasure();
      burst(tr.x, tr.y, 26, '#ffd97a', 220);
      toast('لقيت الكنز المخفي!', 2400);
    }
  } else { interactPressed = false; }

  // goal
  const g = LEVEL.goal;
  if (overlaps(P.x, P.y, P.w, P.h, g)) winGame();
}

function resolveAxis(axis, wasAir, landV) {
  for (let i = 0; i < solids.length; i++) {
    const s = solids[i];
    if (!overlaps(P.x, P.y, P.w, P.h, s)) continue;
    if (axis === 'x') {
      if (P.vx > 0) P.x = s.x - P.w;
      else if (P.vx < 0) P.x = s.x + s.w;
      P.vx = 0;
    } else {
      if (P.vy > 0) {
        P.y = s.y - P.h;
        if (P.vy > 180) {
          P.squash = clamp(P.vy / 2600, 0, 0.42);
          if (wasAir) { sfx.land(); burst(P.x + P.w / 2, P.y + P.h, 5, '#6f7d8e', 70); }
        }
        P.vy = 0; P.onGround = true;
        P.groundMover = s.mover || null;
        if (s.crumb && s.crumb.st === 0) { s.crumb.st = 1; s.crumb.timer = 0.75; }
      } else if (P.vy < 0) {
        P.y = s.y + s.h; P.vy = 0;
      }
    }
  }
}

function respawn() {
  P.x = checkpoint.x; P.y = checkpoint.y - 2;
  P.vx = 0; P.vy = 0; P.groundMover = null; P.scarf = [];
}
function hurt(reason) {
  if (P.invuln > 0 || S.mode !== 'play') return;
  S.hearts--; S.shake = 0.34; S.flash = 0.5; S.deaths++;
  sfx.hurt(); syncHud();
  burst(P.x + P.w / 2, P.y + P.h / 2, 16, '#c0403a', 200);
  if (S.hearts <= 0) { loseGame(reason); return; }
  respawn();
  P.invuln = HURT_INVULN;
}

/* ---------------- game states ---------------- */
function starsFor() {
  let s = 1;
  if (S.t <= 120) s++;
  if (S.coins === LEVEL.coins.length && S.treasure) s++;
  return s;
}
function winGame() {
  if (MODE !== 'platform') { finishSide(); return; }
  if (S.mode !== 'play') return;
  S.mode = 'win';
  sfx.win();
  const stars = starsFor();
  const time = S.t;
  const key = String(levelIndex + 1);
  const prev = save.levels[key] || { stars: 0, bestTime: null, coins: 0 };
  save.levels[key] = {
    stars: Math.max(prev.stars || 0, stars),
    bestTime: prev.bestTime == null ? time : Math.min(prev.bestTime, time),
    coins: Math.max(prev.coins || 0, S.coins)
  };
  if (save.bestTime == null || time < save.bestTime) save.bestTime = time;
  save.bestStars = Math.max(save.bestStars || 0, stars);
  save.coins = (save.coins || 0) + S.coins;
  save.treasure = !!(save.treasure || S.treasure);
  save.runs = (save.runs || 0) + 1;
  writeSave();

  document.getElementById('winTime').textContent = fmtTime(time);
  document.getElementById('winCoins').textContent = S.coins + ' / ' + LEVEL.coins.length;
  document.getElementById('winTreasure').textContent = S.treasure ? 'لقيته' : 'لسه';
  const st = document.getElementById('winStars');
  st.innerHTML = [0, 1, 2].map(i => '<span class="' + (i < stars ? 'on' : '') + '">★</span>').join('');
  const missing = [];
  if (time > 120) missing.push('خلصتها في أقل من دقيقتين');
  if (S.coins < LEVEL.coins.length) missing.push('اجمع كل العملات');
  if (!S.treasure) missing.push('تلاقي الكنز المخفي');
  document.getElementById('winNote').textContent = missing.length
    ? 'للنجمة الجاية: ' + missing.join('، و') + '.'
    : 'كملت المرحلة كاملة. تمام.';
  const lvlBest = save.levels[key] && save.levels[key].bestTime;
  document.getElementById('bestTime').textContent = fmtTime(save.bestTime);
  document.getElementById('bestTime2').textContent = fmtTime(lvlBest == null ? time : lvlBest);
  document.getElementById('winNext').hidden = levelIndex >= LEVELS.length - 1;
  syncWallet();
  showCard('win');
}
function loseGame(reason) {
  S.mode = 'lose';
  document.getElementById('loseReason').textContent = reason || 'القلوب خلصت.';
  showCard('lose');
}
function syncWallet() {
  const el = document.getElementById('walletLine');
  const c = save.coins || 0, s = save.bestStars || 0;
  if (c <= 0 && s <= 0) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = 'في خزنتك: <bdi>' + c + '</bdi> عملة · <bdi>' + s + '</bdi>/3 نجوم';
}

function showCard(which) {
  elOverlay.hidden = false;
  for (const k in cards) cards[k].hidden = (k !== which);
}
function hideCards() {
  elOverlay.hidden = true;
  for (const k in cards) cards[k].hidden = true;
}
function startLevel(i) {
  levelIndex = clamp(i, 0, curLevels().length - 1);
  unlockAudio();
  goFullscreenLandscape();
  hideCards();
  started = true;
  checkOrientation();
  S.shake = 0; S.flash = 0;
  if (WORLD === 1) {
    MODE = 'platform';
    LEVEL = LEVELS[levelIndex];
    resetRun();
    S.mode = 'play';
    syncLevelTag();
    toast('المرحلة ' + (levelIndex + 1) + ' · ' + LEVEL.name, 2400);
  } else if (WORLD === 2) {
    MODE = 'puzzle';
    startPuzzle(levelIndex);
    S.mode = 'play';
    syncLevelTag();
    toast(W2[levelIndex].name, 2200);
  } else {
    MODE = 'maze';
    startMaze(levelIndex);
    S.mode = 'play';
    syncLevelTag();
    toast(W3[levelIndex].name, 2200);
  }
  setPadMode();
  syncHud();
  if (elToast) elToast.classList.toggle('low', MODE !== 'platform');
  if (MODE !== 'platform' && elToast) elToast.classList.remove('on');
}
function startRun() { startLevel(levelIndex); }
function syncLevelTag() {
  const el = document.getElementById('lvlTag');
  if (el) el.textContent = (levelIndex + 1) + '/' + curLevels().length;
}

function buildLevelGrid() {
  const grid = document.getElementById('levelGrid');
  if (!grid) return;
  const list = curLevels(), rec0 = worldRec(WORLD);
  let html = '';
  for (let i = 0; i < list.length; i++) {
    const rec = rec0[String(i + 1)];
    const open = i === 0 || !!rec0[String(i)];
    const stars = rec ? rec.stars : 0;
    let starsHtml = '';
    if (open) {
      for (let k = 0; k < 3; k++) starsHtml += '<i class="' + (k < stars ? 'on' : '') + '">★</i>';
    } else {
      starsHtml = '<em>مقفول</em>';
    }
    html += '<button class="lvl' + (open ? '' : ' locked') + '" data-i="' + i + '"' + (open ? '' : ' disabled') + '>'
      + '<b>' + (i + 1) + '</b>'
      + '<span class="lvl-name">' + list[i].name + '</span>'
      + '<span class="lvl-stars">' + starsHtml + '</span>'
      + '</button>';
  }
  grid.innerHTML = html;
  Array.prototype.forEach.call(grid.querySelectorAll('.lvl'), function (b) {
    b.addEventListener('click', function () {
      if (b.disabled) return;
      startLevel(parseInt(b.getAttribute('data-i'), 10));
    });
  });
}

function openSelect(w) {
  if (w) { WORLD = w; MODE = WORLDS[w - 1].mode; }
  buildLevelGrid();
  const card = document.getElementById('card-select');
  if (card) card.className = 'card card-select w' + WORLD;
  const eb = document.getElementById('selectEyebrow');
  if (eb) eb.textContent = WORLDS[WORLD - 1].eyebrow;
  document.getElementById('selectTitle').textContent = 'المراحل';
  showCard('select');
}
function togglePause() {
  if (S.mode === 'play') { S.mode = 'pause'; showCard('pause'); }
  else if (S.mode === 'pause') { S.mode = 'play'; hideCards(); }
}

/* ---------------- wiring ---------------- */
document.getElementById('startBtn').addEventListener('click', openWorlds);
document.getElementById('winAgain').addEventListener('click', startRun);
document.getElementById('loseAgain').addEventListener('click', startRun);
document.getElementById('resumeBtn').addEventListener('click', togglePause);
document.getElementById('restartBtn').addEventListener('click', startRun);
document.getElementById('winNext').addEventListener('click', function () { startLevel(levelIndex + 1); });
document.getElementById('winSelect').addEventListener('click', openSelect);
document.getElementById('loseSelect').addEventListener('click', openSelect);
document.getElementById('selectClose').addEventListener('click', function () { openWorlds(); });
document.getElementById('pauseBtn').addEventListener('click', () => { if (S.mode === 'play' || S.mode === 'pause') togglePause(); });
addEventListener('pointerdown', unlockAudio, { once: true });

/* ---------------- camera ---------------- */
function updateCamera(dt) {
  const targetX = P.x + P.w / 2 - view.visW * 0.44 + clamp(P.vx * 0.22, -60, 60);
  const maxX = Math.max(0, LEVEL.width - view.visW);
  camX = lerp(camX, clamp(targetX, 0, maxX), 1 - Math.pow(0.0015, dt));
  camX = clamp(camX, 0, maxX);

  const maxY = Math.max(0, 480 - view.visH);
  let targetY;
  if (view.visH > 480) {
    // tall portrait: the whole level fits, so anchor the floor line and let the
    // upper hall fill the rest of the screen instead of following the player
    targetY = 340 - view.visH * 0.60;
    camY = lerp(camY, targetY, 1 - Math.pow(0.004, dt));
  } else {
    targetY = clamp(P.y + P.h / 2 - view.visH * 0.56, 0, maxY);
    camY = lerp(camY, targetY, 1 - Math.pow(0.002, dt));
    camY = clamp(camY, 0, maxY);
  }
}

/* ---------------- glow sprites ---------------- */
function makeGlow(size, inner, outer) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const rad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  rad.addColorStop(0, inner);
  rad.addColorStop(0.45, outer);
  rad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rad;
  g.fillRect(0, 0, size, size);
  return c;
}
const glowWarm = makeGlow(128, 'rgba(255,186,80,0.85)', 'rgba(220,120,30,0.28)');
const glowGold = makeGlow(128, 'rgba(255,220,130,0.9)', 'rgba(232,182,74,0.25)');
const glowCold = makeGlow(128, 'rgba(140,210,255,0.75)', 'rgba(60,130,190,0.22)');
function drawGlow(img, x, y, r, alpha) {
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = 1;
}

/* ---------------- drawing ---------------- */
let skyGrad = null, vignette = null;
function buildGradients() {
  skyGrad = ctx.createLinearGradient(0, 0, 0, view.h);
  skyGrad.addColorStop(0, '#0d1b28');
  skyGrad.addColorStop(0.55, '#0a141f');
  skyGrad.addColorStop(1, '#05080f');
  vignette = ctx.createRadialGradient(view.w / 2, view.h * 0.48, Math.min(view.w, view.h) * 0.32, view.w / 2, view.h * 0.5, Math.max(view.w, view.h) * 0.78);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.62)');
}
function rr(x, y, w, h, r) {
  const k = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.lineTo(x + w - k, y); ctx.quadraticCurveTo(x + w, y, x + w, y + k);
  ctx.lineTo(x + w, y + h - k); ctx.quadraticCurveTo(x + w, y + h, x + w - k, y + h);
  ctx.lineTo(x + k, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - k);
  ctx.lineTo(x, y + k); ctx.quadraticCurveTo(x, y, x + k, y);
  ctx.closePath();
}

function drawBackground() {
  const s = view.scale * view.dpr;
  ctx.setTransform(s, 0, 0, s, 0, 0);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, view.w, view.h);

  // far: the distant hall, rows of pointed arches
  drawLayer(0.18, () => {
    const p = 0.18, step = 250;
    const L = camX * p - 60;
    const start = Math.floor((camX * p) / step) - 1;
    const end = start + Math.ceil(view.visW / step) + 2;
    ctx.fillStyle = '#08121c';
    ctx.fillRect(L, -780, view.visW + 140, 1290);
    for (let i = start; i <= end; i++) {
      const bx = i * step;
      ctx.fillStyle = '#0b1a27';
      ctx.beginPath();
      ctx.moveTo(bx + 30, 350);
      ctx.lineTo(bx + 30, 250);
      ctx.quadraticCurveTo(bx + step / 2, 132, bx + step - 30, 250);
      ctx.lineTo(bx + step - 30, 350);
      ctx.closePath();
      ctx.fill();
      if (hash(i * 2.3) > 0.45) drawGlow(glowWarm, bx + step / 2, 270, 66, 0.09);
      // upper gallery arch, seen only when the view is taller than the level
      ctx.fillStyle = '#0a1723';
      ctx.beginPath();
      ctx.moveTo(bx + 46, -110);
      ctx.lineTo(bx + 46, -290);
      ctx.quadraticCurveTo(bx + step / 2, -420, bx + step - 46, -290);
      ctx.lineTo(bx + step - 46, -110);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#060e17';
      ctx.fillRect(bx + step - 34, 190, 34, 320);
      ctx.fillStyle = 'rgba(232,182,74,0.05)';
      ctx.fillRect(bx + step - 34, 196, 34, 3);
    }
  });

  // mid: the near wall, columns, ceiling beams, banners
  drawLayer(0.42, () => {
    const p = 0.42, step = 290;
    const L = camX * p - 60;
    ctx.fillStyle = '#101d29';
    ctx.fillRect(L, -780, view.visW + 140, 1290);
    // stone course lines
    for (let y = -780; y < 500; y += 64) {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(L, y, view.visW + 140, 2);
    }
    const start = Math.floor((camX * p) / step) - 1;
    const end = start + Math.ceil(view.visW / step) + 2;
    for (let i = start; i <= end; i++) {
      const bx = i * step;
      // column shaft
      ctx.fillStyle = '#16283a';
      ctx.fillRect(bx + 40, 24, 52, 470);
      ctx.fillStyle = 'rgba(255,255,255,0.028)';
      ctx.fillRect(bx + 46, 30, 8, 460);
      ctx.fillRect(bx + 78, 30, 6, 460);
      // capital + base
      ctx.fillStyle = '#1d3346';
      ctx.fillRect(bx + 32, 14, 68, 16);
      ctx.fillRect(bx + 34, 300, 64, 12);
      ctx.fillStyle = 'rgba(232,182,74,0.12)';
      ctx.fillRect(bx + 40, 30, 52, 3);
      // hanging banner
      if (hash(i * 5.1) > 0.5) {
        const by = 74, bw = 40;
        ctx.fillStyle = '#4a1d20';
        ctx.beginPath();
        ctx.moveTo(bx + 150, by);
        ctx.lineTo(bx + 150 + bw, by);
        ctx.lineTo(bx + 150 + bw, by + 92);
        ctx.lineTo(bx + 150 + bw / 2, by + 112);
        ctx.lineTo(bx + 150, by + 92);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(232,182,74,0.45)';
        ctx.fillRect(bx + 150, by, bw, 4);
        ctx.beginPath();
        ctx.moveTo(bx + 150 + bw / 2, by + 34);
        ctx.lineTo(bx + 150 + bw / 2 + 9, by + 50);
        ctx.lineTo(bx + 150 + bw / 2, by + 66);
        ctx.lineTo(bx + 150 + bw / 2 - 9, by + 50);
        ctx.closePath(); ctx.fill();
      }
      // high slit window in the upper wall
      if (hash(i * 7.3) > 0.3) {
        ctx.fillStyle = 'rgba(255,196,110,0.055)';
        ctx.fillRect(bx + 150, -300, 18, 130);
        ctx.fillStyle = 'rgba(255,216,150,0.11)';
        ctx.fillRect(bx + 154, -292, 10, 114);
        drawGlow(glowWarm, bx + 159, -235, 64, 0.07);
      }
      // chain
      if (hash(i * 9.7) > 0.62) {
        const cx2 = bx + 250;
        ctx.strokeStyle = 'rgba(120,145,170,0.20)';
        ctx.lineWidth = 1.6;
        for (let y = 0; y < 110; y += 9) {
          ctx.beginPath();
          ctx.ellipse(cx2, y + 5, 2.4, 4.6, 0, 0, 6.283);
          ctx.stroke();
        }
      }
    }
    // ceiling beam across the top
    ctx.fillStyle = '#0a1219';
    ctx.fillRect(L, 0, view.visW + 140, 22);
    ctx.fillStyle = 'rgba(232,182,74,0.07)';
    ctx.fillRect(L, 22, view.visW + 140, 2);
  });

  // light shafts
  drawLayer(0.72, () => {
    const step = 620;
    const start = Math.floor((camX * 0.72) / step) - 1;
    const end = start + Math.ceil(view.visW / step) + 2;
    for (let i = start; i <= end; i++) {
      const bx = i * step + 90;
      ctx.fillStyle = 'rgba(255,206,120,0.05)';
      ctx.beginPath();
      ctx.moveTo(bx, 0); ctx.lineTo(bx + 64, 0);
      ctx.lineTo(bx + 200, 500); ctx.lineTo(bx + 30, 500);
      ctx.closePath(); ctx.fill();
    }
  });
}

function drawLayer(parallax, fn) {
  const s = view.scale * view.dpr;
  const shakeX = S.shake > 0 ? (Math.random() - 0.5) * S.shake * 26 * s : 0;
  ctx.setTransform(s, 0, 0, s, -camX * parallax * s + shakeX, -camY * parallax * 0.55 * s);
  fn();
}

function drawWorld() {
  const s = view.scale * view.dpr;
  const shakeMag = S.shake > 0 ? S.shake * 26 : 0;
  const sx = (Math.random() - 0.5) * shakeMag * s;
  const sy = (Math.random() - 0.5) * shakeMag * s;
  ctx.setTransform(s, 0, 0, s, -camX * s + sx, -camY * s + sy);

  // abyss
  ctx.fillStyle = '#05080f';
  ctx.fillRect(camX - 20, 340, view.visW + 60, 900);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = 'rgba(70,120,160,' + (0.016 + i * 0.007) + ')';
    ctx.fillRect(camX - 20, 395 + i * 9, view.visW + 60, 3);
  }

  drawPlatforms();
  drawCrumbles();
  drawSpikes();
  drawTorches();
  drawTreasure();
  drawGoal();
  drawCoins();
  drawMovers();
  drawPlayer();
  drawParticles();
}

function drawPlatforms() {
  for (let i = 0; i < LEVEL.platforms.length; i++) {
    const p = LEVEL.platforms[i];
    if (p.x + p.w < camX - 40 || p.x > camX + view.visW + 40) continue;
    // body
    ctx.fillStyle = '#1b2836';
    ctx.fillRect(p.x, p.y, p.w, p.h);
    // stone courses
    for (let y = p.y + 26; y < p.y + p.h - 8; y += 30) {
      ctx.fillStyle = 'rgba(0,0,0,0.20)';
      ctx.fillRect(p.x, y, p.w, 2);
    }
    for (let x = p.x + 6; x < p.x + p.w - 6; x += 38) {
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(x, p.y + 12, 2, p.h - 12);
      if (hash(x) > 0.6) {
        ctx.fillStyle = 'rgba(255,255,255,0.03)';
        ctx.fillRect(x + 7, p.y + 34 + hash(x + 3) * 30, 16, 3);
      }
    }
    // top face
    ctx.fillStyle = '#2b3f52';
    ctx.fillRect(p.x, p.y, p.w, 9);
    ctx.fillStyle = '#3a5266';
    ctx.fillRect(p.x, p.y, p.w, 3);
    ctx.fillStyle = 'rgba(232,182,74,0.55)';
    ctx.fillRect(p.x, p.y, p.w, 2);
    // under-shadow
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.fillRect(p.x, p.y + p.h - 12, p.w, 12);
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.fillRect(p.x, p.y, 2, p.h);
    ctx.fillRect(p.x + p.w - 2, p.y, 2, p.h);
    // gold rivets
    ctx.fillStyle = 'rgba(232,182,74,0.30)';
    ctx.fillRect(p.x + 4, p.y + 4, 3, 3);
    ctx.fillRect(p.x + p.w - 7, p.y + 4, 3, 3);
  }
}

function drawCrumbles() {
  for (let i = 0; i < crumbles.length; i++) {
    const c = crumbles[i];
    if (c.st === 2) continue;
    if (c.x + c.w < camX - 40 || c.x > camX + view.visW + 40) continue;
    const jitter = c.st === 1 ? Math.sin(S.clock * 44 + i) * 1.6 : 0;
    const x = c.x + jitter;
    ctx.fillStyle = c.st === 1 ? '#3b3226' : '#2a3440';
    ctx.fillRect(x, c.y, c.w, c.h);
    ctx.fillStyle = c.st === 1 ? '#7a5f24' : 'rgba(232,182,74,0.45)';
    ctx.fillRect(x, c.y, c.w, 2);
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + c.w * 0.34, c.y + 2); ctx.lineTo(x + c.w * 0.46, c.y + c.h);
    ctx.moveTo(x + c.w * 0.72, c.y + 1); ctx.lineTo(x + c.w * 0.62, c.y + c.h);
    ctx.stroke();
  }
}

function drawMovers() {
  for (let i = 0; i < LEVEL.movers.length; i++) {
    const m = LEVEL.movers[i];
    if (m.x + m.w < camX - 40 || m.x > camX + view.visW + 40) continue;
    ctx.fillStyle = '#2a3a2c';
    ctx.fillRect(m.x, m.y, m.w, m.h);
    ctx.fillStyle = '#3c5240';
    ctx.fillRect(m.x, m.y, m.w, 4);
    ctx.fillStyle = 'rgba(232,182,74,0.35)';
    ctx.fillRect(m.x, m.y, m.w, 1.5);
    ctx.strokeStyle = 'rgba(180,200,150,0.16)';
    ctx.lineWidth = 1;
    ctx.strokeRect(m.x + 0.5, m.y + 0.5, m.w - 1, m.h - 1);
  }
}

function drawSpikes() {
  for (let i = 0; i < LEVEL.spikes.length; i++) {
    const s = LEVEL.spikes[i];
    if (s.x + s.w < camX - 40 || s.x > camX + view.visW + 40) continue;
    const n = Math.floor(s.w / 16);
    for (let k = 0; k < n; k++) {
      const x = s.x + k * 16;
      ctx.fillStyle = '#9aa7b5';
      ctx.beginPath();
      ctx.moveTo(x, s.y); ctx.lineTo(x + 8, s.y - 16); ctx.lineTo(x + 16, s.y);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.moveTo(x + 8, s.y - 16); ctx.lineTo(x + 16, s.y); ctx.lineTo(x + 8, s.y);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#0c1119';
    ctx.fillRect(s.x, s.y - 2, s.w, 3);
  }
}

function drawTorches() {
  for (let i = 0; i < LEVEL.torches.length; i++) {
    const t = LEVEL.torches[i];
    if (t.x < camX - 80 || t.x > camX + view.visW + 80) continue;
    const flick = 0.82 + Math.sin(S.clock * 9 + i * 1.7) * 0.1 + Math.sin(S.clock * 21 + i) * 0.05;
    drawGlow(glowWarm, t.x, t.y, 78 * flick, 0.4 * flick);
    // sconce on the wall
    ctx.fillStyle = '#0b1219';
    ctx.fillRect(t.x - 8, t.y + 4, 16, 6);
    ctx.fillStyle = '#3a2a18';
    ctx.fillRect(t.x - 2, t.y, 4, 18);
    ctx.fillStyle = '#7a5522';
    ctx.fillRect(t.x - 7, t.y - 3, 14, 5);
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.ellipse(t.x, t.y - 7, 4.5 * flick, 8 * flick, 0, 0, 6.283);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.ellipse(t.x, t.y - 6, 2.2 * flick, 4.4 * flick, 0, 0, 6.283);
    ctx.fill();
  }
}

function drawCoins() {
  for (let i = 0; i < coins.length; i++) {
    const c = coins[i];
    if (c.got) continue;
    if (c.x < camX - 40 || c.x > camX + view.visW + 40) continue;
    const bob = Math.sin(S.clock * 2.4 + c.phase) * 3;
    const spin = Math.abs(Math.cos(S.clock * 2.6 + c.phase));
    const y = c.y + bob;
    ctx.fillStyle = '#a97a1f';
    ctx.beginPath(); ctx.ellipse(c.x, y, 11 * (0.25 + spin * 0.75), 11, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#e8b64a';
    ctx.beginPath(); ctx.ellipse(c.x, y, 9 * (0.25 + spin * 0.75), 9, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.ellipse(c.x - 2, y - 3, 3.2 * (0.25 + spin * 0.75), 3.4, 0, 0, 6.283); ctx.fill();
  }
}

function drawTreasure() {
  const t = LEVEL.treasure;
  if (!t) return;
  if (t.x < camX - 120 || t.x > camX + view.visW + 120) return;
  // niche carved into the wall
  ctx.fillStyle = '#0a1119';
  ctx.beginPath();
  ctx.moveTo(t.x - 34, t.y + 34); ctx.lineTo(t.x - 34, t.y - 18);
  ctx.quadraticCurveTo(t.x, t.y - 46, t.x + 34, t.y - 18);
  ctx.lineTo(t.x + 34, t.y + 34); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(232,182,74,0.22)'; ctx.lineWidth = 2; ctx.stroke();

  if (!S.treasure) {
    const pulse = 0.45 + Math.sin(S.clock * 2.2) * 0.18;
    drawGlow(glowGold, t.x, t.y, 46, 0.30 * pulse);
    // cracks hinting something behind the stone
    ctx.strokeStyle = 'rgba(232,182,74,' + (0.35 * pulse + 0.1) + ')';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(t.x - 10, t.y - 6); ctx.lineTo(t.x - 2, t.y + 2); ctx.lineTo(t.x - 7, t.y + 12);
    ctx.moveTo(t.x + 4, t.y - 10); ctx.lineTo(t.x + 12, t.y - 2); ctx.lineTo(t.x + 8, t.y + 10);
    ctx.stroke();
  } else {
    drawGlow(glowGold, t.x, t.y, 62, 0.5);
    // small idol
    ctx.fillStyle = '#e8b64a';
    ctx.beginPath();
    ctx.moveTo(t.x, t.y - 22); ctx.lineTo(t.x + 12, t.y - 2);
    ctx.lineTo(t.x + 7, t.y + 12); ctx.lineTo(t.x - 7, t.y + 12);
    ctx.lineTo(t.x - 12, t.y - 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff2c4';
    ctx.beginPath(); ctx.arc(t.x, t.y - 4, 4, 0, 6.283); ctx.fill();
  }
}

function drawGoal() {
  const g = LEVEL.goal;
  if (g.x + g.w < camX - 60 || g.x > camX + view.visW + 60) return;
  const pulse = 0.75 + Math.sin(S.clock * 2) * 0.25;
  drawGlow(glowGold, g.x + g.w / 2, g.y + g.h * 0.6, 110, 0.35 * pulse);
  // portal
  ctx.fillStyle = 'rgba(255,214,130,' + (0.12 + pulse * 0.1) + ')';
  ctx.beginPath();
  ctx.moveTo(g.x + 8, g.y + g.h); ctx.lineTo(g.x + 8, g.y + 34);
  ctx.quadraticCurveTo(g.x + g.w / 2, g.y - 12, g.x + g.w - 8, g.y + 34);
  ctx.lineTo(g.x + g.w - 8, g.y + g.h); ctx.closePath(); ctx.fill();
  // pillars
  ctx.fillStyle = '#2b3f52';
  ctx.fillRect(g.x, g.y + 10, 12, g.h - 10);
  ctx.fillRect(g.x + g.w - 12, g.y + 10, 12, g.h - 10);
  ctx.fillStyle = '#e8b64a';
  ctx.fillRect(g.x - 3, g.y + 6, 18, 6);
  ctx.fillRect(g.x + g.w - 15, g.y + 6, 18, 6);
  // arch
  ctx.strokeStyle = '#e8b64a'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(g.x + 4, g.y + 40);
  ctx.quadraticCurveTo(g.x + g.w / 2, g.y - 16, g.x + g.w - 4, g.y + 40);
  ctx.stroke();
  // floating gem
  const gy = g.y + 62 + Math.sin(S.clock * 1.8) * 5;
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.moveTo(g.x + g.w / 2, gy - 9); ctx.lineTo(g.x + g.w / 2 + 7, gy);
  ctx.lineTo(g.x + g.w / 2, gy + 9); ctx.lineTo(g.x + g.w / 2 - 7, gy);
  ctx.closePath(); ctx.fill();
}

function drawPlayer() {
  const px = P.x + P.w / 2, py = P.y + P.h;
  if (P.onGround) {
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath(); ctx.ellipse(px, py - 1, 17, 5, 0, 0, 6.283); ctx.fill();
  }
  ctx.globalAlpha = P.invuln > 0 && Math.floor(S.clock * 18) % 2 === 0 ? 0.35 : 1;

  // scarf: a ribbon that lags behind the hero
  if (P.scarf.length > 2) {
    const pts = P.scarf;
    const top = [], bot = [];
    for (let i = 0; i < pts.length; i++) {
      const wdt = 4.6 * (1 - i / pts.length) + 0.7;
      const yy = pts[i].y + Math.sin(S.clock * 9 + i * 0.85) * 2.1;
      const xx = pts[i].x - P.facing * i * 1.35;
      top.push([xx, yy - wdt]);
      bot.push([xx, yy + wdt]);
    }
    ctx.beginPath();
    ctx.moveTo(top[0][0], top[0][1]);
    for (let i = 1; i < top.length; i++) ctx.lineTo(top[i][0], top[i][1]);
    for (let i = bot.length - 1; i >= 0; i--) ctx.lineTo(bot[i][0], bot[i][1]);
    ctx.closePath();
    ctx.fillStyle = '#a8302a';
    ctx.fill();
  }

  const sy = 1 - P.squash, sxx = 1 + P.squash * 0.72;
  ctx.save();
  ctx.translate(px, py);
  ctx.scale(sxx, sy);
  const f = P.facing;
  // cloak
  ctx.fillStyle = '#20394f';
  ctx.beginPath();
  ctx.moveTo(-13, 0); ctx.lineTo(-10, -24); ctx.lineTo(10, -24); ctx.lineTo(13, 0);
  ctx.closePath(); ctx.fill();
  // hood
  ctx.fillStyle = '#2b4d68';
  ctx.beginPath();
  ctx.moveTo(-11, -22);
  ctx.quadraticCurveTo(-13, -41, 0, -42);
  ctx.quadraticCurveTo(13, -41, 11, -22);
  ctx.closePath(); ctx.fill();
  // face
  ctx.fillStyle = '#08111a';
  ctx.beginPath(); ctx.ellipse(f * 1.6, -29, 7.4, 8, 0, 0, 6.283); ctx.fill();
  // eyes
  ctx.fillStyle = '#8fe3ff';
  ctx.fillRect(f * 1.6 - 4.2, -31, 3, 2.6);
  ctx.fillRect(f * 1.6 + 1.4, -31, 3, 2.6);
  // collar + clasp
  ctx.fillStyle = '#e8b64a';
  ctx.fillRect(-11, -24.5, 22, 2.6);
  ctx.beginPath(); ctx.arc(f * 3.5, -19.5, 2.7, 0, 6.283); ctx.fill();
  // boots
  ctx.fillStyle = '#16232f';
  ctx.fillRect(-10, -4, 8, 4);
  ctx.fillRect(2, -4, 8, 4);
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawParticles() {
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const a = 1 - p.life / p.max;
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function drawOverlayEffects() {
  const s = view.dpr;
  ctx.setTransform(s, 0, 0, s, 0, 0);
  // dust motes (screen space, drifting)
  for (let i = 0; i < dust.length; i++) {
    const d = dust[i];
    const x = ((d.x + S.clock * d.s) % 1.15 - 0.075) * view.w;
    const y = ((d.y + Math.sin(S.clock * 0.4 + d.p) * 0.02) % 1) * view.h;
    ctx.globalAlpha = d.a;
    ctx.fillStyle = '#ffd9a0';
    ctx.beginPath(); ctx.arc(x, y, d.r, 0, 6.283); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, view.w, view.h);
  if (S.flash > 0) {
    ctx.fillStyle = 'rgba(192,64,58,' + (S.flash * 0.55) + ')';
    ctx.fillRect(0, 0, view.w, view.h);
  }
}

/* ---------------- loop ---------------- */
function updateCrumbles(dt) {
  for (let i = 0; i < crumbles.length; i++) {
    const c = crumbles[i];
    if (c.st === 1) {
      c.timer -= dt;
      if (c.timer <= 0) {
        c.st = 2; c.timer = 2.6;
        burst(c.x + c.w / 2, c.y + c.h, 12, '#7d8b99', 130);
        if (P.groundMover === null && P.onGround && Math.abs(P.y + P.h - c.y) < 6) P.onGround = false;
      }
    } else if (c.st === 2) {
      c.timer -= dt;
      if (c.timer <= 0) { c.st = 0; c.timer = 0; }
    }
  }
}

function stepPhysics(dt) {
  S.t += dt;
  updateMovers(dt);
  updateCrumbles(dt);
  buildSolids();
  updatePlayer(dt);
}

let lastT = 0, acc = 0;
function frame(now) {
  if (!lastT) lastT = now;
  let dt = (now - lastT) / 1000;
  lastT = now;
  if (dt > 0.1) dt = 0.1;
  S.clock += dt;
  S.shake = Math.max(0, S.shake - dt * 1.6);
  S.flash = Math.max(0, S.flash - dt * 2.2);

  if (S.mode === 'play') {
    if (MODE === 'platform') {
      acc += dt;
      let guard = 0;
      while (acc >= 1 / 60 && guard++ < 6) { stepPhysics(1 / 60); acc -= 1 / 60; }
    } else if (MODE === 'puzzle') {
      S.t += dt; PZ.t = S.t; updatePuzzle(dt);
    } else {
      S.t += dt; updateMaze(dt);
    }
    updateParticles(dt);
    if (Math.floor(S.t * 4) !== Math.floor((S.t - dt) * 4)) syncHud();
  } else {
    acc = 0;
    if (S.mode === 'start' && MODE === 'platform') { updateMovers(dt); buildSolids(); }
    if (MODE === 'puzzle') updatePuzzle(dt);
    updateParticles(dt);
  }
  if (MODE === 'platform') { updateCamera(dt); drawBackground(); drawWorld(); }
  else if (MODE === 'puzzle') drawPuzzle();
  else drawMaze();
  drawOverlayEffects();
  requestAnimationFrame(frame);
}

/* =====================================================================
   WORLDS 2 + 3  —  Lost Desert (Mystery Puzzle) and Frozen Kingdom (Lost Maze)
   Added alongside world one. World one code above is untouched.
   ===================================================================== */

const WORLDS = [
  { id: 1, mode: 'platform', eyebrow: 'العالم الأول · المعبد القديم', name: 'المعبد القديم', tag: 'مغامرة', accent: '#e8b64a' },
  { id: 2, mode: 'puzzle', eyebrow: 'العالم الثاني · الصحراء الضائعة', name: 'الصحراء الضائعة', tag: 'ألغاز', accent: '#e0a95c' },
  { id: 3, mode: 'maze', eyebrow: 'العالم الثالث · المملكة المتجمّدة', name: 'المملكة المتجمّدة', tag: 'متاهة', accent: '#9fd8ff' }
];
let WORLD = 1;
let MODE = 'platform';
const FONT = getComputedStyle(document.body).fontFamily || 'sans-serif';

function worldRec(w) { return w === 1 ? save.levels : (w === 2 ? save.w2 : save.w3); }
function worldStars(w) {
  const r = worldRec(w); let s = 0;
  for (let i = 1; i <= 10; i++) if (r[String(i)]) s += r[String(i)].stars || 0;
  return s;
}
function worldDone(w) {
  const r = worldRec(w);
  for (let i = 1; i <= 10; i++) if (!r[String(i)]) return false;
  return true;
}
function worldOpen(w) { return true; }
function curLevels() { return WORLD === 1 ? LEVELS : (WORLD === 2 ? W2 : W3); }

function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(arr, R) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(R() * (i + 1));
    const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
  }
  return arr;
}

/* ---------------- glyphs (drawn, never loaded) ---------------- */
function drawGlyph(g, id, r, color, rot) {
  g.save();
  g.translate(0, 0);
  g.rotate(rot || 0);
  g.strokeStyle = color; g.fillStyle = color;
  g.lineWidth = Math.max(1.6, r * 0.16);
  g.lineCap = 'round'; g.lineJoin = 'round';
  switch (id % 8) {
    case 0: // sealed circle
      g.beginPath(); g.arc(0, 0, r * 0.72, 0, 6.283); g.stroke();
      g.beginPath(); g.arc(0, 0, r * 0.2, 0, 6.283); g.fill();
      break;
    case 1: // blade
      g.beginPath(); g.moveTo(0, -r * 0.85); g.lineTo(r * 0.78, r * 0.62); g.lineTo(-r * 0.78, r * 0.62);
      g.closePath(); g.stroke();
      break;
    case 2: // eye of sand
      g.beginPath();
      g.moveTo(-r * 0.85, 0);
      g.quadraticCurveTo(0, -r * 0.85, r * 0.85, 0);
      g.quadraticCurveTo(0, r * 0.85, -r * 0.85, 0);
      g.closePath(); g.stroke();
      g.beginPath(); g.arc(0, 0, r * 0.24, 0, 6.283); g.fill();
      break;
    case 3: // crescent
      g.beginPath(); g.arc(0, 0, r * 0.72, 0.5, 5.3); g.stroke();
      g.beginPath(); g.arc(r * 0.26, -r * 0.08, r * 0.5, 0, 6.283); g.stroke();
      break;
    case 4: // wave
      g.beginPath();
      g.moveTo(-r * 0.8, r * 0.25);
      g.quadraticCurveTo(-r * 0.4, -r * 0.5, 0, r * 0.1);
      g.quadraticCurveTo(r * 0.4, r * 0.65, r * 0.8, -r * 0.2);
      g.stroke();
      break;
    case 5: // four-point star
      g.beginPath();
      g.moveTo(0, -r * 0.9); g.lineTo(r * 0.22, -r * 0.22); g.lineTo(r * 0.9, 0);
      g.lineTo(r * 0.22, r * 0.22); g.lineTo(0, r * 0.9); g.lineTo(-r * 0.22, r * 0.22);
      g.lineTo(-r * 0.9, 0); g.lineTo(-r * 0.22, -r * 0.22);
      g.closePath(); g.stroke();
      break;
    case 6: // three bars
      g.beginPath();
      g.moveTo(-r * 0.7, -r * 0.5); g.lineTo(r * 0.7, -r * 0.5);
      g.moveTo(-r * 0.7, 0); g.lineTo(r * 0.7, 0);
      g.moveTo(-r * 0.7, r * 0.5); g.lineTo(r * 0.7, r * 0.5);
      g.stroke();
      break;
    default: // spiral
      g.beginPath();
      g.arc(0, 0, r * 0.75, -0.4, 4.2);
      g.arc(0, 0, r * 0.38, 4.2, 7.4);
      g.stroke();
      break;
  }
  g.restore();
}

/* =====================================================================
   WORLD 2 — Mystery Puzzle
   ===================================================================== */
const W2 = [
  { name: 'الختم الأول', type: 'match', w: 4, h: 3, seed: 11, good: 3, hint: 'دوس على الأختام اللي زي الختم الكبير.' },
  { name: 'الختم المزدوج', type: 'match', w: 5, h: 3, seed: 12, good: 4, hint: 'نفس الختم، بس في أختام قريبة منه.' },
  { name: 'الترتيب الأول', type: 'order', w: 4, h: 3, seed: 21, hint: 'دوس على الأرقام من الأصغر للأكبر.' },
  { name: 'الترتيب الكبير', type: 'order', w: 5, h: 4, seed: 22, hint: 'من الأصغر للأكبر، بالترتيب.' },
  { name: 'الاتجاه الأول', type: 'rotate', w: 3, h: 3, seed: 31, hint: 'لف كل حجرة لما تشاور على فوق.' },
  { name: 'الاتجاه المختلط', type: 'rotate', w: 4, h: 3, seed: 32, hint: 'لف كل حجر لحد ما تشاور على فوق.' },
  { name: 'المصباح الأول', type: 'toggle', w: 3, h: 3, seed: 41, taps: 2, hint: 'كل حجر بتقلب نفسها واللي جانبها. نوّر الكل.' },
  { name: 'قاعة المصابيح', type: 'toggle', w: 3, h: 3, seed: 42, taps: 3, hint: 'نوّر كل الحجر. اللي جانبها بيتقلب معاها.' },
  { name: 'الأزواج', type: 'pairs', w: 4, h: 3, seed: 51, hint: 'دوس على ختمين زي بعض، واحد ورا التاني.' },
  { name: 'قلب العاصفة', type: 'toggle', w: 4, h: 4, seed: 43, taps: 4, hint: 'أكبر لوح. نوّر الكل.' }
];

const PZ = {
  spec: null, tiles: [], taps: 0, mistakes: 0, t: 0,
  shake: 0, flash: 0, solved: false, first: -1, target: 0, targetRot: 0, keyShown: 0
};

function buildPuzzle(spec) {
  const R = rng(spec.seed);
  const n = spec.w * spec.h;
  const tiles = [];
  for (let i = 0; i < n; i++) tiles.push({ g: 0, n: 0, on: 1, r: 0, done: 0, bad: 0, hit: 0, pop: 0 });
  let sol = [];
  if (spec.type === 'match') {
    const main = Math.floor(R() * 8);
    let decoy = (main + 1 + Math.floor(R() * 6)) % 8;
    const idx = shuffle(tiles.map((_, i) => i), R);
    const good = idx.slice(0, spec.good);
    for (let i = 0; i < n; i++) {
      tiles[i].g = i % 5 === 0 ? (i % 10 === 0 ? (main + 3) % 8 : decoy) : main;
      tiles[i].good = 0;
    }
    good.forEach(i => { tiles[i].g = main; tiles[i].good = 1; });
    // make sure the decoys never equal the seal
    for (let i = 0; i < n; i++) if (!tiles[i].good && tiles[i].g === main) tiles[i].g = decoy;
    sol = good.slice();
    PZ.target = main;
  } else if (spec.type === 'order') {
    const idx = shuffle(tiles.map((_, i) => i), R);
    for (let k = 0; k < n; k++) {
      tiles[idx[k]].n = k + 1;
      tiles[idx[k]].g = k % 8;
    }
    sol = idx.slice().sort((a, b) => tiles[a].n - tiles[b].n);
  } else if (spec.type === 'rotate') {
    for (let i = 0; i < n; i++) {
      tiles[i].g = 1 + (i % 4);
      tiles[i].r = Math.floor(R() * 4);
      if (tiles[i].r === 0 && R() > 0.5) tiles[i].r = 2;
    }
    tiles.forEach((t, i) => { for (let k = 0; k < (4 - t.r) % 4; k++) sol.push(i); });
  } else if (spec.type === 'toggle') {
    for (let i = 0; i < n; i++) { tiles[i].on = 1; tiles[i].g = i % 8; }
    const picks = shuffle(tiles.map((_, i) => i), R).slice(0, spec.taps);
    picks.forEach(i => { applyToggle(tiles, spec.w, spec.h, i); sol.push(i); });
    // sol must undo the scramble, and applying it twice is a no-op, so replay is the answer
  } else if (spec.type === 'pairs') {
    const pairs = Math.floor(n / 2);
    const order = shuffle(tiles.map((_, i) => i), R);
    for (let p = 0; p < pairs; p++) {
      const g = p % 8;
      tiles[order[p * 2]].g = g;
      tiles[order[p * 2 + 1]].g = g;
      sol.push(order[p * 2], order[p * 2 + 1]);
    }
  }
  return { tiles: tiles, sol: sol };
}

function applyToggle(tiles, w, h, i) {
  const x = i % w, y = Math.floor(i / w);
  const flip = j => { tiles[j].on = tiles[j].on ? 0 : 1; tiles[j].pop = 1; };
  flip(i);
  if (x > 0) flip(i - 1);
  if (x < w - 1) flip(i + 1);
  if (y > 0) flip(i - w);
  if (y < h - 1) flip(i + w);
}

function startPuzzle(i) {
  const spec = W2[i];
  PZ.spec = spec;
  const built = buildPuzzle(spec);
  PZ.tiles = built.tiles;
  PZ.sol = built.sol;
  PZ.taps = 0; PZ.mistakes = 0; PZ.t = 0;
  PZ.shake = 0; PZ.flash = 0; PZ.solved = false; PZ.first = -1;
  PZ.keyShown = 0;
  S.t = 0;
}

function puzzleSolved() {
  const t = PZ.tiles, spec = PZ.spec;
  if (spec.type === 'match') return t.every(q => !q.good || q.done);
  if (spec.type === 'order') return t.every(q => q.done);
  if (spec.type === 'rotate') return t.every(q => q.r === 0);
  if (spec.type === 'toggle') return t.every(q => q.on === 1);
  if (spec.type === 'pairs') return t.every(q => q.done);
  return false;
}

function puzzleTap(i) {
  if (S.mode !== 'play' || PZ.solved) return;
  const t = PZ.tiles, spec = PZ.spec;
  if (!t || !t[i]) return;
  const tile = t[i];
  PZ.taps++;
  if (spec.type === 'match') {
    if (tile.good) { tile.done = 1; tile.pop = 1; sfx.coin(); }
    else { PZ.mistakes++; PZ.shake = 1; sfx.hurt(); }
  } else if (spec.type === 'order') {
    const want = t.filter(q => q.done).length + 1;
    if (tile.n === want && !tile.done) { tile.done = 1; tile.pop = 1; sfx.coin(); }
    else if (!tile.done) { PZ.mistakes++; PZ.shake = 1; sfx.hurt(); }
  } else if (spec.type === 'rotate') {
    tile.r = (tile.r + 1) % 4; tile.pop = 1;
    tone(360 + tile.r * 70, 0.07, 'sine', 0.04);
  } else if (spec.type === 'toggle') {
    applyToggle(t, spec.w, spec.h, i); sfx.land();
  } else if (spec.type === 'pairs') {
    if (tile.done) return;
    if (PZ.first < 0) { PZ.first = i; tile.hit = 1; tone(520, 0.08, 'sine', 0.05); }
    else if (PZ.first === i) { PZ.first = -1; tile.hit = 0; }
    else {
      const a = t[PZ.first], b = tile;
      if (a.g === b.g) {
        a.done = 1; b.done = 1; a.hit = 0; b.hit = 0; PZ.first = -1; sfx.coin();
      } else {
        a.hit = 0; b.hit = 0; PZ.first = -1; PZ.mistakes++; PZ.shake = 1; sfx.hurt();
      }
    }
  }
  if (puzzleSolved()) {
    PZ.solved = true;
    PZ.flash = 1;
    burst(view.w / 2, view.h / 2, 26, '#ffd98a', 220);
    finishSide();
  }
}

function puzzleStars() {
  const spec = PZ.spec;
  const fast = spec.type === 'toggle' ? 55 : 40;
  if (PZ.mistakes === 0 && PZ.t <= fast) return 3;
  if (PZ.mistakes <= 1 && PZ.t <= fast * 2) return 2;
  return 1;
}

function pzBands() {
  const spec = PZ.spec;
  const badge = !!(spec && spec.type === 'match');
  const hint = 22;                       // rule line
  const band = badge ? 66 : 8;           // reserved for the reference seal
  const top = hint + band;
  const padX = 12;
  const padB = IS_TOUCH ? 84 : 16;       // keep clear of the on-screen buttons
  return { top: top, padX: padX, padB: padB, badge: badge, hintY: 15, badgeY: hint + band / 2 };
}

let padGeom;
function padBand() {
  if (padGeom === undefined) {
    padGeom = null;
    if (IS_TOUCH) {
      const cvr = cv.getBoundingClientRect();
      let top = Infinity, wmax = 0;
      Array.prototype.forEach.call(document.querySelectorAll('.pad'), function (el) {
        const r = el.getBoundingClientRect();
        if (!r.width) return;
        top = Math.min(top, r.top - cvr.top);
        wmax = Math.max(wmax, r.width);
      });
      if (isFinite(top)) padGeom = { top: top, width: wmax };
    }
  }
  return padGeom;
}

function pzLayout() {
  const spec = PZ.spec;
  const B = pzBands();
  const pads = padBand();
  const build = function (padB) {
    const availW = Math.max(60, view.w - B.padX * 2);
    const availH = Math.max(60, view.h - B.top - padB);
    let cw = availW / spec.w, ch = availH / spec.h;
    const cap = 1.35;
    if (cw > ch * cap) cw = ch * cap;
    else if (ch > cw * cap) ch = cw * cap;
    const gw = cw * spec.w, gh = ch * spec.h;
    return {
      cw: cw, ch: ch, cell: Math.min(cw, ch), gw: gw, gh: gh,
      x0: (view.w - gw) / 2, y0: B.top + (availH - gh) / 2,
      w: spec.w, h: spec.h
    };
  };
  let L = build(16);
  if (pads) {
    const clearOfPads = L.gw <= view.w - 2 * (pads.width + 22);
    if (!clearOfPads) L = build(Math.max(16, view.h - pads.top + 8));
  }
  return L;
}

function pzCellAt(x, y) {
  const L = pzLayout();
  const cx = Math.floor((x - L.x0) / L.cw), cy = Math.floor((y - L.y0) / L.ch);
  if (cx < 0 || cy < 0 || cx >= L.w || cy >= L.h) return -1;
  return cy * L.w + cx;
}

function updatePuzzle(dt) {
  PZ.shake = Math.max(0, PZ.shake - dt * 3);
  PZ.flash = Math.max(0, PZ.flash - dt * 1.6);
  for (let i = 0; i < PZ.tiles.length; i++) {
    const q = PZ.tiles[i];
    if (q.pop > 0) q.pop = Math.max(0, q.pop - dt * 3.2);
  }
}

function clearCanvas(color) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, cv.width, cv.height);
}

function drawPuzzle() {
  const s = view.dpr;
  clearCanvas('#2a1a0c');
  ctx.setTransform(s, 0, 0, s, 0, 0);
  const spec = PZ.spec;
  if (!spec) return;

  // sky: desert night, sun low, heat haze
  const g = ctx.createLinearGradient(0, 0, 0, view.h);
  g.addColorStop(0, '#2a1a0c');
  g.addColorStop(0.45, '#3a2410');
  g.addColorStop(1, '#150e07');
  ctx.fillStyle = g; ctx.fillRect(0, 0, view.w, view.h);

  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = '#e8b45c';
  ctx.beginPath(); ctx.arc(view.w * 0.78, view.h * 0.22, Math.min(view.w, view.h) * 0.16, 0, 6.283); ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = 0.16;
  for (let d = 0; d < 3; d++) {
    const y = view.h * (0.62 + d * 0.13) + Math.sin(S.clock * 0.5 + d) * 6;
    ctx.fillStyle = d === 0 ? '#c98a3e' : '#a76c2c';
    ctx.beginPath();
    ctx.moveTo(0, view.h);
    ctx.quadraticCurveTo(view.w * 0.22, y - 40, view.w * 0.5, y);
    ctx.quadraticCurveTo(view.w * 0.8, y + 34, view.w, y - 18);
    ctx.lineTo(view.w, view.h); ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  // header: rule line
  const L = pzLayout();
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255,225,170,0.82)';
  ctx.font = '700 13px ' + FONT;
  ctx.fillText(spec.hint, view.w / 2, pzBands().hintY);
  ctx.restore();

  const shake = PZ.shake * 6;
  const ox = Math.sin(S.clock * 60) * shake;

  // seal target for match levels
  if (spec.type === 'match') {
    const B = pzBands();
    const bw = 64, bh = 56;
    ctx.save();
    ctx.translate(view.w / 2, B.badgeY + ox * 0.4);
    // soft glow behind the badge
    ctx.save();
    ctx.globalAlpha = 0.55;
    drawGlow(glowGold, 0, 0, 52, 0.5);
    ctx.restore();
    ctx.fillStyle = 'rgba(232,180,92,0.16)';
    rr(-bw / 2, -bh / 2, bw, bh, 11); ctx.fill();
    ctx.strokeStyle = 'rgba(255,205,120,0.85)'; ctx.lineWidth = 1.8;
    rr(-bw / 2, -bh / 2, bw, bh, 11); ctx.stroke();
    drawGlyph(ctx, PZ.target, 18, '#ffe7a8', 0);
    ctx.restore();
    // label beside the badge, in the site's own type
    ctx.save();
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.font = '800 12.5px ' + FONT;
    ctx.fillStyle = 'rgba(255,225,170,0.85)';
    ctx.fillText('الختم الكبير', view.w / 2 - bw / 2 - 10, B.badgeY);
    ctx.restore();
  }

  const cw = L.cw, ch = L.ch, cell = L.cell;
  const gap = Math.max(3, Math.min(cw, ch) * 0.06);
  for (let i = 0; i < PZ.tiles.length; i++) {
    const q = PZ.tiles[i];
    const x = L.x0 + (i % L.w) * cw + ox;
    const y = L.y0 + Math.floor(i / L.w) * ch;
    const cx = x + cw / 2, cy = y + ch / 2;
    const sw = cw - gap * 2, sh = ch - gap * 2;
    const size = Math.min(sw, sh);
    const pop = 1 + q.pop * 0.12;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(pop, pop);
    ctx.translate(-cx, -cy);

    // stone slab
    const lit = spec.type === 'toggle' ? q.on : (q.done ? 1 : 0);
    const base = ctx.createLinearGradient(x, y, x, y + size);
    if (lit) { base.addColorStop(0, '#6b4a24'); base.addColorStop(1, '#3a2510'); }
    else { base.addColorStop(0, '#33241a'); base.addColorStop(1, '#1d140d'); }
    ctx.fillStyle = base;
    rr(x + gap, y + gap, sw, sh, Math.max(4, size * 0.16)); ctx.fill();

    ctx.strokeStyle = lit ? 'rgba(255,205,120,0.75)' : 'rgba(200,150,90,0.22)';
    ctx.lineWidth = lit ? 1.6 : 1;
    rr(x + gap, y + gap, sw, sh, Math.max(4, size * 0.16)); ctx.stroke();

    if (lit) {
      ctx.save();
      ctx.globalAlpha = 0.35;
      drawGlow(glowGold, cx, cy, size * 0.72, 0.5);
      ctx.restore();
    }

    // glyph / number / arrow
    ctx.save();
    ctx.translate(cx, cy);
    const col = q.done ? '#ffe7a8' : (lit ? '#ffd98a' : 'rgba(214,170,110,0.6)');
    if (spec.type === 'order') {
      ctx.fillStyle = col;
      ctx.font = '900 ' + Math.round(size * 0.42) + 'px ' + FONT;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(q.n), 0, 0);
    } else if (spec.type === 'rotate') {
      drawGlyph(ctx, q.g, size * 0.3, q.r === 0 ? '#ffe7a8' : col, q.r * Math.PI / 2);
    } else if (spec.type === 'pairs') {
      drawGlyph(ctx, q.g, size * 0.28, col, 0);
    } else {
      drawGlyph(ctx, q.g, size * 0.28, col, 0);
    }
    ctx.restore();

    if (q.hit) {
      ctx.strokeStyle = 'rgba(255,235,170,0.9)'; ctx.lineWidth = 2;
      rr(x + gap, y + gap, sw, sh, Math.max(4, size * 0.16)); ctx.stroke();
    }
    if (spec.type === 'pairs' && q.done) {
      ctx.save();
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = '#000';
      rr(x + gap, y + gap, sw, sh, Math.max(4, size * 0.16)); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  if (PZ.flash > 0) {
    ctx.fillStyle = 'rgba(255,215,140,' + (PZ.flash * 0.3) + ')';
    ctx.fillRect(0, 0, view.w, view.h);
  }
}

/* =====================================================================
   WORLD 3 — Lost Maze  (ice corridors, light radius, dead ends)
   ===================================================================== */
const W3 = [
  { name: 'الدهليز الأول', w: 9, h: 7, seed: 101, light: 3.4 },
  { name: 'الممر المتجمد', w: 9, h: 9, seed: 104, light: 3.2 },
  { name: 'الحلقات', w: 11, h: 9, seed: 106, light: 3.0 },
  { name: 'الزوايا', w: 11, h: 9, seed: 138, light: 2.8 },
  { name: 'الصالة الكبيرة', w: 13, h: 9, seed: 120, light: 2.6 },
  { name: 'الأنفاق', w: 13, h: 9, seed: 114, light: 2.4 },
  { name: 'الظلام', w: 15, h: 9, seed: 107, light: 2.2 },
  { name: 'القلب الجليدي', w: 15, h: 9, seed: 152, light: 2.0 },
  { name: 'السراديب', w: 17, h: 9, seed: 108, light: 1.8 },
  { name: 'تاج الشتاء', w: 17, h: 9, seed: 148, light: 1.6 }
];

const MZ = {
  m: null, x: 0, y: 0, tx: 0, ty: 0, mv: 1, moves: 0, dir: 1,
  seen: null, par: 0, t: 0, swiped: null, flash: 0, bump: 0
};

function mazeGen(w, h, seed) {
  const R = rng(seed);
  const right = new Uint8Array(w * h), down = new Uint8Array(w * h);
  const seen = new Uint8Array(w * h);
  const stack = [[0, 0]];
  seen[0] = 1;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const x = cur[0], y = cur[1];
    const nbr = [];
    if (x + 1 < w && !seen[y * w + x + 1]) nbr.push([1, 0]);
    if (x - 1 >= 0 && !seen[y * w + x - 1]) nbr.push([-1, 0]);
    if (y + 1 < h && !seen[(y + 1) * w + x]) nbr.push([0, 1]);
    if (y - 1 >= 0 && !seen[(y - 1) * w + x]) nbr.push([0, -1]);
    if (!nbr.length) { stack.pop(); continue; }
    const d = nbr[Math.floor(R() * nbr.length)];
    const nx = x + d[0], ny = y + d[1];
    if (d[0] === 1) right[y * w + x] = 1;
    else if (d[0] === -1) right[y * w + x - 1] = 1;
    else if (d[1] === 1) down[y * w + x] = 1;
    else down[(y - 1) * w + x] = 1;
    seen[ny * w + nx] = 1;
    stack.push([nx, ny]);
  }
  return { w: w, h: h, right: right, down: down };
}

function mazeBfs(m) {
  const w = m.w, h = m.h, dist = new Int32Array(w * h).fill(-1);
  const q = [0]; dist[0] = 0;
  for (let i = 0; i < q.length; i++) {
    const c = q[i], x = c % w, y = Math.floor(c / w);
    const nb = [];
    if (x + 1 < w && m.right[c]) nb.push(c + 1);
    if (x > 0 && m.right[c - 1]) nb.push(c - 1);
    if (y + 1 < h && m.down[c]) nb.push(c + w);
    if (y > 0 && m.down[c - w]) nb.push(c - w);
    for (let k = 0; k < nb.length; k++) {
      if (dist[nb[k]] < 0) { dist[nb[k]] = dist[c] + 1; q.push(nb[k]); }
    }
  }
  return dist;
}

function startMaze(i) {
  const spec = W3[i];
  const m = mazeGen(spec.w, spec.h, spec.seed);
  const dist = mazeBfs(m);
  MZ.m = m; MZ.spec = spec;
  MZ.x = 0; MZ.y = 0; MZ.tx = 0; MZ.ty = 0; MZ.mv = 1;
  MZ.moves = 0; MZ.dir = 1; MZ.t = 0; MZ.flash = 0; MZ.bump = 0;
  MZ.par = dist[m.w * m.h - 1];
  MZ.seen = new Uint8Array(m.w * m.h);
  S.t = 0;
}

function mazeCan(x, y, dx, dy) {
  const m = MZ.m;
  if (dx === 1) return x + 1 < m.w && m.right[y * m.w + x];
  if (dx === -1) return x > 0 && m.right[y * m.w + x - 1];
  if (dy === 1) return y + 1 < m.h && m.down[y * m.w + x];
  if (dy === -1) return y > 0 && m.down[(y - 1) * m.w + x];
  return false;
}

function mazeStep(dx, dy) {
  if (S.mode !== 'play' || !MZ.m || MZ.mv < 1) return;
  if (dx !== 0) MZ.dir = dx > 0 ? 1 : -1;
  if (!mazeCan(MZ.x, MZ.y, dx, dy)) { MZ.bump = 1; return; }
  MZ.tx = MZ.x + dx; MZ.ty = MZ.y + dy;
  MZ.mv = 0; MZ.moves++;
  tone(300, 0.05, 'sine', 0.03);
}

function updateMaze(dt) {
  MZ.bump = Math.max(0, MZ.bump - dt * 4);
  MZ.flash = Math.max(0, MZ.flash - dt * 2);
  if (MZ.mv < 1) {
    MZ.mv += dt / 0.13;
    if (MZ.mv >= 1) {
      MZ.mv = 1; MZ.x = MZ.tx; MZ.y = MZ.ty;
      if (MZ.x === MZ.m.w - 1 && MZ.y === MZ.m.h - 1) {
        MZ.flash = 1;
        burst(view.w / 2, view.h / 2, 24, '#cdeaff', 200);
        finishSide();
        return;
      }
    }
    return;
  }
  let dx = 0, dy = 0;
  const left = pad.left || LEFT_KEYS.some(k => keys[k]);
  const right = pad.right || RIGHT_KEYS.some(k => keys[k]);
  const up = pad.jump || keys['ArrowUp'] || keys['KeyW'] || keys['KeyK'] || keys['Space'];
  const down = pad.interact || keys['ArrowDown'] || keys['KeyS'];
  if (left) dx = -1; else if (right) dx = 1;
  else if (up) dy = -1; else if (down) dy = 1;
  if (dx || dy) mazeStep(dx, dy);
}

function mazeStars() {
  const par = Math.max(1, MZ.par);
  if (MZ.moves <= Math.ceil(par * 1.2)) return 3;
  if (MZ.moves <= Math.ceil(par * 1.7)) return 2;
  return 1;
}

function drawMaze() {
  const s = view.dpr;
  clearCanvas('#08131c');
  ctx.setTransform(s, 0, 0, s, 0, 0);
  const m = MZ.m;
  if (!m) return;

  const g = ctx.createLinearGradient(0, 0, 0, view.h);
  g.addColorStop(0, '#0a1a26');
  g.addColorStop(0.6, '#08131c');
  g.addColorStop(1, '#040a11');
  ctx.fillStyle = g; ctx.fillRect(0, 0, view.w, view.h);

  // aurora
  ctx.save();
  ctx.globalAlpha = 0.18;
  for (let i = 0; i < 3; i++) {
    const y = view.h * 0.18 + i * 16 + Math.sin(S.clock * 0.6 + i) * 8;
    ctx.fillStyle = i === 1 ? '#7fd6ff' : '#4aa0c8';
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.quadraticCurveTo(view.w * 0.3, y - 26, view.w * 0.6, y + 6);
    ctx.quadraticCurveTo(view.w * 0.85, y + 26, view.w, y - 4);
    ctx.lineTo(view.w, y + 22); ctx.lineTo(0, y + 30);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  const top = 30, pad = 8;
  const availW = Math.max(80, view.w - pad * 2), availH = Math.max(80, view.h - top - pad);
  let cw = availW / m.w, ch = availH / m.h;
  const cap = 1.85;
  if (cw > ch * cap) cw = ch * cap;
  else if (ch > cw * cap) ch = cw * cap;
  const cell = Math.min(cw, ch);
  const gw = cw * m.w, gh = ch * m.h;
  const x0 = (view.w - gw) / 2, y0 = top + (availH - gh) / 2;

  const px = x0 + (MZ.x + (MZ.tx - MZ.x) * MZ.mv + 0.5) * cw;
  const py = y0 + (MZ.y + (MZ.ty - MZ.y) * MZ.mv + 0.5) * ch;
  const R = MZ.spec.light * cell;

  // floor + walls, revealed by the lantern
  for (let y = 0; y < m.h; y++) {
    for (let x = 0; x < m.w; x++) {
      const cx = x0 + (x + 0.5) * cw, cy = y0 + (y + 0.5) * ch;
      const d = Math.hypot(cx - px, cy - py);
      const inLight = d <= R;
      if (inLight) MZ.seen[y * m.w + x] = 1;
      if (!MZ.seen[y * m.w + x]) {
        ctx.globalAlpha = 0.07;
        ctx.fillStyle = '#3f7f9e';
        ctx.fillRect(x0 + x * cw, y0 + y * ch, cw - 1, ch - 1);
        ctx.globalAlpha = 1;
        continue;
      }
      const a = inLight ? Math.max(0.55, 1 - d / (R * 1.6)) : 0.3;

      ctx.globalAlpha = a;
      // ice floor
      const fg = ctx.createLinearGradient(cx, cy - ch / 2, cx, cy + ch / 2);
      fg.addColorStop(0, '#2d5f7a');
      fg.addColorStop(1, '#1a3f55');
      ctx.fillStyle = fg;
      ctx.fillRect(x0 + x * cw, y0 + y * ch, cw, ch);

      // walls on closed sides
      ctx.fillStyle = '#69b6d8';
      const t = Math.max(2.2, cell * 0.14);
      if (!mazeCan(x, y, 0, -1)) ctx.fillRect(x0 + x * cw, y0 + y * ch, cw, t);
      if (!mazeCan(x, y, 0, 1)) ctx.fillRect(x0 + x * cw, y0 + (y + 1) * ch - t, cw, t);
      if (!mazeCan(x, y, -1, 0)) ctx.fillRect(x0 + x * cw, y0 + y * ch, t, ch);
      if (!mazeCan(x, y, 1, 0)) ctx.fillRect(x0 + (x + 1) * cw - t, y0 + y * ch, t, ch);
      ctx.globalAlpha = 1;
    }
  }

  // exit gate
  const ex = x0 + (m.w - 0.5) * cw, ey = y0 + (m.h - 0.5) * ch;
  const ed = Math.hypot(ex - px, ey - py);
  const eSeen = MZ.seen[(m.h - 1) * m.w + (m.w - 1)];
  if (eSeen && ed <= R * 1.8) {
    ctx.save();
    ctx.globalAlpha = ed <= R ? 1 : 0.5;
    drawGlow(glowCold, ex, ey, cell * 1.1, 0.6);
    ctx.fillStyle = '#bfe9ff';
    ctx.beginPath(); ctx.arc(ex, ey, cell * 0.26, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#7fd6ff'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(ex, ey, cell * 0.42, 0, 6.283); ctx.stroke();
    ctx.restore();
  }

  // hero (same silhouette, smaller)
  ctx.save();
  ctx.translate(px, py + Math.sin(S.clock * 6) * 1.2);
  const k = cell / 44;
  ctx.scale(k * MZ.dir, k);
  ctx.fillStyle = '#20394f';
  ctx.beginPath();
  ctx.moveTo(-9, 8); ctx.lineTo(-7, -8); ctx.lineTo(7, -8); ctx.lineTo(9, 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2b4d68';
  ctx.beginPath();
  ctx.moveTo(-8, -7); ctx.quadraticCurveTo(-9, -20, 0, -21);
  ctx.quadraticCurveTo(9, -20, 8, -7);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#08111a';
  ctx.beginPath(); ctx.ellipse(1.4, -13, 5.2, 5.6, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#8fe3ff';
  ctx.fillRect(-2.6, -14.4, 2.2, 1.9);
  ctx.fillRect(1.2, -14.4, 2.2, 1.9);
  ctx.fillStyle = '#e8b64a';
  ctx.fillRect(-8, -8.4, 16, 1.9);
  ctx.restore();

  // lantern ring
  ctx.save();
  const ring = ctx.createRadialGradient(px, py, R * 0.55, px, py, R * 1.15);
  ring.addColorStop(0, 'rgba(140,210,255,0.10)');
  ring.addColorStop(1, 'rgba(4,10,17,0)');
  ctx.fillStyle = ring;
  ctx.beginPath(); ctx.arc(px, py, R * 1.15, 0, 6.283); ctx.fill();
  ctx.restore();

  // header
  ctx.save();
  ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(200,235,255,0.8)';
  ctx.font = '700 12.5px ' + FONT;
  ctx.fillText('وصل للبوابة الزرقا. الضو بيوري حواليك بس.', view.w / 2, 15);
  ctx.restore();

  if (MZ.flash > 0) {
    ctx.fillStyle = 'rgba(190,235,255,' + (MZ.flash * 0.35) + ')';
    ctx.fillRect(0, 0, view.w, view.h);
  }
}

/* =====================================================================
   side-mode plumbing
   ===================================================================== */
function finishSide() {
  if (S.mode !== 'play') return;
  S.mode = 'win';
  sfx.win();
  const stars = MODE === 'puzzle' ? puzzleStars() : mazeStars();
  const rec = worldRec(WORLD);
  const key = String(levelIndex + 1);
  const prev = rec[key] || { stars: 0, bestTime: null, moves: null };
  const cur = MODE === 'puzzle' ? PZ.taps : MZ.moves;
  rec[key] = {
    stars: Math.max(prev.stars || 0, stars),
    bestTime: prev.bestTime == null ? S.t : Math.min(prev.bestTime, S.t),
    moves: prev.moves == null ? cur : Math.min(prev.moves, cur)
  };
  writeSave();

  const dts = document.querySelectorAll('#card-win .stats dt');
  const dds = document.querySelectorAll('#card-win .stats dd');
  document.getElementById('winTime').textContent = fmtTime(S.t);
  if (MODE === 'puzzle') {
    if (dts[1]) dts[1].textContent = 'اللمسات';
    if (dts[2]) dts[2].textContent = 'الأخطاء';
    document.getElementById('winCoins').textContent = String(PZ.taps);
    document.getElementById('winTreasure').textContent = String(PZ.mistakes);
  } else {
    if (dts[1]) dts[1].textContent = 'الخطوات';
    if (dts[2]) dts[2].textContent = 'أقصر طريق';
    document.getElementById('winCoins').textContent = String(MZ.moves);
    document.getElementById('winTreasure').textContent = String(MZ.par);
  }
  const st = document.getElementById('winStars');
  st.innerHTML = [0, 1, 2].map(i => '<span class="' + (i < stars ? 'on' : '') + '">★</span>').join('');
  const note = MODE === 'puzzle'
    ? (PZ.mistakes === 0 ? 'حلتها من غير غلطة. تمام.' : 'للنجمة الجاية: من غير أخطاء، وأسرع.')
    : 'للنجمة الجاية: خطوات أقل من ' + Math.ceil(MZ.par * 1.2) + '.';
  document.getElementById('winNote').textContent = note;
  document.getElementById('winNext').hidden = levelIndex >= curLevels().length - 1;
  document.getElementById('bestTime2').textContent = fmtTime(rec[key].bestTime);
  showCard('win');
}

function setPadMode() {
  const jump = document.querySelector('.pad[data-act="jump"]');
  const inter = document.querySelector('.pad[data-act="interact"]');
  if (jump) jump.textContent = '▲';
  if (inter) inter.textContent = MODE === 'maze' ? '▼' : 'E';
}

/* =====================================================================
   world map
   ===================================================================== */
function buildWorldGrid() {
  const grid = document.getElementById('worldGrid');
  if (!grid) return;
  let html = '';
  for (let i = 0; i < WORLDS.length; i++) {
    const w = WORLDS[i];
    const open = worldOpen(w.id);
    const done = worldDone(w.id);
    const stars = worldStars(w.id);
    const cleared = Object.keys(worldRec(w.id)).filter(k => /^[1-9]$|^10$/.test(k)).length;
    const prog = done ? 'خلصت العالم' : (open ? cleared + '/10' : 'مقفول');
    html += '<button class="world w' + w.id + (open ? '' : ' locked') + '" data-w="' + w.id + '"' + (open ? '' : ' disabled') + '>'
      + '<span class="w-tag">' + w.tag + '</span>'
      + '<b>' + w.name + '</b>'
      + '<span class="w-prog" dir="rtl">' + prog + '</span>'
      + '<span class="w-stars" dir="ltr">' + stars + ' ★</span>'
      + '</button>';
  }
  grid.innerHTML = html;
  Array.prototype.forEach.call(grid.querySelectorAll('.world'), function (b) {
    b.addEventListener('click', function () {
      if (b.disabled) return;
      openSelect(parseInt(b.getAttribute('data-w'), 10));
    });
  });
}

function openWorlds() {
  buildWorldGrid();
  showCard('worlds');
}


/* ---------------- side-mode pointer input ---------------- */
function cvPoint(ev) {
  const r = cv.getBoundingClientRect();
  return {
    x: (ev.clientX - r.left) * (view.w / r.width),
    y: (ev.clientY - r.top) * (view.h / r.height)
  };
}
cv.addEventListener('pointerdown', function (ev) {
  if (S.mode !== 'play') return;
  const p = cvPoint(ev);
  if (MODE === 'puzzle') {
    const i = pzCellAt(p.x, p.y);
    if (i >= 0) puzzleTap(i);
  } else if (MODE === 'maze') {
    MZ.swipe = { x: p.x, y: p.y };
  }
});
cv.addEventListener('pointerup', function (ev) {
  if (MODE !== 'maze' || !MZ.swipe) return;
  const p = cvPoint(ev);
  const dx = p.x - MZ.swipe.x, dy = p.y - MZ.swipe.y;
  MZ.swipe = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
  if (Math.abs(dx) > Math.abs(dy)) mazeStep(dx > 0 ? 1 : -1, 0);
  else mazeStep(0, dy > 0 ? 1 : -1);
});
document.getElementById('worldsClose').addEventListener('click', function () { showCard('start'); });
document.getElementById('winWorlds').addEventListener('click', function () { openWorlds(); });
document.getElementById('loseWorlds').addEventListener('click', function () { openWorlds(); });

/* ---------------- boot ---------------- */
resize();
buildGradients();
resetRun();
if (save.bestTime != null) document.getElementById('bestTime').textContent = fmtTime(save.bestTime);
syncWallet();
syncLevelTag();
showCard('start');
requestAnimationFrame(frame);

/* test hook: drives nothing by itself, only lets a headless run inspect state */
window.__TH__ = {
  state: () => ({
    mode: S.mode, t: +S.t.toFixed(2), coins: S.coins, total: LEVEL.coins.length,
    hearts: S.hearts, treasure: S.treasure, x: +P.x.toFixed(1), y: +P.y.toFixed(1),
    vx: +P.vx.toFixed(1), vy: +P.vy.toFixed(1), onGround: P.onGround,
    camX: +camX.toFixed(1), stars: S.mode === 'win' ? starsFor() : 0
  }),
  place: (x, y) => { P.x = x; P.y = y; P.vx = 0; P.vy = 0; camX = clamp(x - view.visW / 2, 0, LEVEL.width - view.visW); },
  win: () => winGame(),
  start: (i) => startLevel(i),
  levels: () => LEVELS.length,
  save: () => save,
  level: () => LEVEL,
  world: () => WORLD,
  viewport: () => ({ w: view.w, h: view.h, scale: view.scale, dpr: view.dpr }),
  mode: () => MODE,
  worlds: () => WORLDS.map(w => ({ id: w.id, name: w.name, open: worldOpen(w.id), done: worldDone(w.id), stars: worldStars(w.id) })),
  openWorlds: () => openWorlds(),
  openSelect: (w) => openSelect(w),
  startIn: (w, i) => { WORLD = w; MODE = WORLDS[w - 1].mode; startLevel(i); },
  puzzle: () => PZ.spec ? {
    type: PZ.spec.type, w: PZ.spec.w, h: PZ.spec.h, hint: PZ.spec.hint,
    tiles: PZ.tiles.map(q => ({ g: q.g, n: q.n, on: q.on, r: q.r, done: q.done, good: !!q.good })),
    sol: PZ.sol.slice(), taps: PZ.taps, mistakes: PZ.mistakes, t: +S.t.toFixed(2)
  } : null,
  tap: (i) => puzzleTap(i),
  cellAt: (x, y) => pzCellAt(x, y),
  cellRect: (i) => { const L = pzLayout(); return { x: L.x0 + (i % L.w) * L.cw, y: L.y0 + Math.floor(i / L.w) * L.ch, w: L.cw, h: L.ch }; },
  maze: () => MZ.m ? {
    w: MZ.m.w, h: MZ.m.h, right: Array.from(MZ.m.right), down: Array.from(MZ.m.down),
    x: MZ.x, y: MZ.y, tx: MZ.tx, ty: MZ.ty, mv: +MZ.mv.toFixed(2),
    moves: MZ.moves, par: MZ.par, light: MZ.spec.light, t: +S.t.toFixed(2)
  } : null,
  step: (dx, dy) => mazeStep(dx, dy),
  gen: (w, h, s) => { const m = mazeGen(w, h, s); const d = mazeBfs(m); return d[w * h - 1]; },
  side: () => ({ mode: MODE, world: WORLD, index: levelIndex, state: S.mode, t: +S.t.toFixed(2), taps: PZ.taps, mistakes: PZ.mistakes, solved: PZ.solved, moves: MZ.moves, par: MZ.par })
};
})();
