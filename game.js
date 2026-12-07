// =====================================================
//  OBJECT 0 — Етап 21
//  Как да убиеш Обект 02: архивът, бомбата (3 части), поддръжката (газ),
//  генераторът (мини игра), трупът на количка, капанът с пещта, краят (засега)
// =====================================================

import * as THREE from 'three';
import {
  makeTexture, addNoise, doorMat, makeDoorHandles,
  makeBed, makeLocker, makeFootlocker, makeDesk, makeChair,
  makeFlashlightModel, makeLetter, makeDeskLamp,
  makeFilingCabinet, makeShelf, makeSafe, makeLoosePaper, makeSign,
  makeKeyOnHook, makeFuse, makeGenerator, makeBarrel, makeCrate, makeRubble,
  makeFloorPatch, makeWallPatch, makeBunkBed, makeRadio, makeCards, makeClothes,
  makeMattress, makeScratches, makePartition, makeShowerHead, makeSink, makeMirror,
  makeBench, makeBucket, makePuddle, makeLongTable, makeTray, makeCounter, makeStove,
  makeChalkboard,
  makeCRT, makeConsole, makeTeletype, makeClock, makeMapTable, makeRadioStation,
  makeRailing, makePipe, makeBars, makeCorpse, makeMonster,
  makeOperatingTable, makeSurgicalLamp, makeTank, makeLabBench, makeGurney, makeIVStand,
  makeMorgueWall, makeBodyBag, makeIncinerator, makeIncineratorPanel, makeAshCart, makeGunRack, makeAmmoBox,
  makeSandbags, makeHazmatSuit, makeRestraintChair, makeTypewriter, makeArchiveRack,
  makeElevatorGate, makeStairsUp, makeDrain, makeWater, makeFieldPhone,
  makeMedkit, makePistol, makeMedCabinet,
  makeSmallKey, makeStickyNote, makeVentGrate, makeFPGun,
  makeAlarmClock, makeExplosivesBox, makeSapperBag, makeBomb, makeBoiler, makeGasMain, makeWorkbench, makeDebris,
  makeOutdoorSet, makeCeilingHole, makeRubbleAfter,
  makeScareWardrobe, makeScareCabinet, makeScareLocker, makeScareLamp, makeScareShelf,
  makeMonster2, makeSyringe, makeSyringeSmall, makeFPSyringe, makeAmmoPack,
} from './models.js';
import {
  INTRO_LINES, OBJECTIVES, VOICE, LETTER_KOLEV, NOTE_IVANOV, NOTE_B3, NOTE_LOG, RADIO_LINES, PIN_LINES, DOOR_SIGNS, MAP_ROOMS,
  NOTE_MARINOV, NOTE_SUBJECT02, OBJECTIVE_HINTS, BOMB_HINTS,
} from './story.js';
import {
  initAudio, setVolume, setMusicVolume, pauseAudio, resumeAudio,
  startMenuMusic, updateMenuMusic, stopMenuMusic,
  playFlashlight, playPaper, playFootstep, playLand, playDoor, playLocked,
  startSiren, updateSiren, stopSiren, sirenLeft,
  playKey, playSpark, playFuseIn, playLever, playGeneratorStart,
  startGeneratorHum, setGeneratorHumLevel, stopGeneratorHum, playPowerOn, playDrip,
  playKick, playBang, playDoorCrash, playGrowl, playCamClick, playStatic,
  startRadioStatic, setRadioStaticLevel, stopRadioStatic, playRadioTune, playPowerDown,
  startAmbience, stopAmbience, playEerieTone, setThreatLevel, stopThreat, playSting,
  playHeartbeat, playBreath, playThreatHit, playRoar,
  playMonsterStep, playSwipe, playHit, playScreech, playBite, playShove, playStruggle,
  playLocker, playSniff, playTick, playDoorSlam, playSplash, playStairs,
  playGunshot, playDryFire, playHolster, playFleshHit, playPickup, playMedkit,
  playDialTick, playDialSet, playSafeWrong, playSafeOpen, playSearch, playCrawl,
  setMonsterKind, playRoar2, playGrowl2, playGlass, playStab, playM1Death, playRip, playCrunch, playBodyImpact,
  playBeep, playExplosion, playGasHiss, playZap, playClick, playCrank, playEngineCough, playBackfire, playSqueak,
  playIgnite, setFireLevel, stopFire, playM2Death, setHeliLevel, stopHeli,
  playScareStab, playWoodCreak, playWardrobeCrash, playDrawerSlam, playLockerBurst, playClatter, playLampDrop,
  playShelfCollapse, playScare, playM2Slam, audioReady, audioDebug,
} from './audio.js';
import {
  say, setVoiceVolume, setSubtitles, pauseVoice, resumeVoice, stopVoice, registerVoiceFiles,
} from './voice.js';

// Записаните реплики: папка voice/, името на файла = ключът + .mp3
// (например voice/wake.mp3). Ако файла го няма — говори браузърът.
{
  const map = {};
  for (const [key, text] of Object.entries(VOICE)) map[text] = key;
  for (const [key, text] of Object.entries(PIN_LINES)) map[text] = 'pin_' + key;
  RADIO_LINES.forEach((text, i) => { map[text] = 'radio' + (i + 1); });
  registerVoiceFiles(map);
}

// ---------- НАСТРОЙКИ НА ИГРАТА (пробвай да ги променяш!) ----------
const CELL = 3;              // размер на едно квадратче от картата (метри) — беше 2
const DOOR_W = 1.6;          // ширина на вратите (метри)
const WALL_H = 3;            // височина на стените
const EYE_H = 1.6;           // височина на очите, когато стоиш
const CROUCH_EYE_H = 0.9;    // височина на очите, когато си клекнал
const CRAWL_EYE_H = 0.5;     // във вентилацията (пълзиш)
const CRAWL_SPEED = 1.5;
const WALK_SPEED = 3;        // скорост при ходене
const RUN_SPEED = 5.5;       // скорост при тичане (Shift)
const CROUCH_SPEED = 1.5;    // скорост, когато си клекнал (C)
const JUMP_SPEED = 4.2;      // колко силно скачаш (Space)
const GRAVITY = 12;          // гравитация
const PLAYER_RADIUS = 0.35;  // колко "дебел" е играчът
const BASE_MOUSE_SENS = 0.0022;
const FLASH_POWER = 20;      // сила на фенерчето
const USE_DISTANCE = 2.5;    // от колко далеч можеш да ползваш нещо с E
const SAVE_VERSION = 7;      // сменя се, когато картата се промени
const SIREN_SECONDS = 10;    // колко време вие сирената в началото
const POWER_LIGHT = 8;       // сила на лампите, когато има ток
const POWER_AMBIENT = 0.1;   // колко по-светло става навсякъде с ток

// ---------- НАСТРОЙКИ ОТ МЕНЮТО (пазят се в браузъра) ----------
const DEFAULT_SETTINGS = {
  volume: 0.7,
  music: 0.5,
  sens: 1,
  fov: 75,
  bright: 0.05,
  scale: 0.45,
  invertY: false,
  headBob: true,
  subtitles: true,
  showFps: false,
};

let settings = loadSettings();
setVolume(settings.volume);
setMusicVolume(settings.music);
setVoiceVolume(settings.volume);
setSubtitles(settings.subtitles);

function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem('object0_settings'));
    return { ...DEFAULT_SETTINGS, ...saved };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function saveSettings() {
  try {
    localStorage.setItem('object0_settings', JSON.stringify(settings));
  } catch {
    // ако браузърът не дава да пазим — нищо страшно
  }
}

// ---------- КАРТА НА ПЪРВИЯ ЕТАЖ ----------
//  # = стена     . = под     R = червена аварийна лампа
//  D = врата     L = заключена врата (за по-късно)
//  K = врата, за която трябва ключ (генераторът)
//  B = заяла врата — разбиваш я с ритници
//  C = врата, която се отключва от командния център
//  N = вратата на поддръжката (зад завалените развалини)
//  Всяко квадратче е 3 x 3 метра. Коридорите са 2 квадратчета (6 м).
const MAP = [
  "#############################################",
  "#.......#..##################################",
  "#.......#..#....###........##........########",
  "#......RD..#....###........##........########",
  "#.......#..D....###........##........########",
  "#.......#..#....###........##........########",
  "#########.R#....###........##........########",
  "#.......#..#....###........##........########",
  "#.......D..###########D#########C############",
  "#.......#..######......................######",
  "#########..######.R....................######",
  "#.......#..#....#..########B#########..#....#",
  "#.......#..........#................#..#..R.#",
  "#.......D..........#................#..D....#",
  "#.......#..#....#..#................#..#....#",
  "#.......#..######..#................#..#....#",
  "#########..######..#................#..######",
  "#.......#..######..#................#..######",
  "#.......#..######..#................#..#....#",
  "#.......D..######..#................#..#....#",
  "#.......#R.######..#................#..L....#",
  "#.......#..######..#................#..#....#",
  "#########..######..#................#..#....#",
  "#########..######..#................#..######",
  "#########..######..##################..######",
  "#########.......#......................######",
  "#########.......#....................R.######",
  "##############N######D########.##############",
  "##########.......#.......#####K##############",
  "##########.R.....#.......#####.##############",
  "##########.......#.......##........##########",
  "##########.......#.......##.R......##########",
  "##########.....R.#.......##........##########",
  "##########.......##########........##########",
  "###########################........##########",
  "#############################################",
];

//  ЕТАЖ 2 — МАЗЕТО (G = стъкло, V = вентилация — само ти се побираш, M = кабинетът на Маринов,
//  Y = лабораторията — трябва ключът от Казарма 2)
const MAP2 = [
  "#############################################",
  "#VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV#######",
  "#V........##.............##.........#V#######",
  "#V........##.............##.........#V#######",
  "#V........##.............##.........#V#######",
  "#V........##.............##.........#V#######",
  "#V........##.............##.........#V#######",
  "#V........##.............##.........#V#######",
  "#V........##.............##.........#V#######",
  "#V###D############Y############D#####V#######",
  "#V##....R...........R.........R..####V#######",
  "#VVVVVVVVVVVVVVVVVVVVVVVVV.##########V#######",
  "#V.........##...........##.#.....####V#######",
  "#V.........##...........##.#.....####V#######",
  "#V.........##...........##.#.....#.....######",
  "#V.........##...........##R#.....#.....######",
  "#V.........##...........##.#.....#..R..######",
  "#V.........##...........##.#.....#.....######",
  "#V.........##...........##.#.....#.....#....#",
  "#V####D###########D#######.###D###.....#..R.#",
  "#V#......R...........R........R........D....#",
  "#V####D########D#######D#######M##.....#....#",
  "#V##.....######.#######.#######.##.....#....#",
  "#V##.....######.#####......##.....##D########",
  "#V####D########.#####......##.....##..#######",
  "#V..........#......##......##.....##..#######",
  "#V..........G......##......##.....##R.#######",
  "#V..........G......##......##.....##..#######",
  "#V..........G......##......####D####..#.....#",
  "#V##.####.##G......##......##.....##..#.....#",
  "#V....##....#......##......##.....##..#.....#",
  "#V....##....VVVVVVVVVVVVVVVVV.....##..D.....#",
  "#V....##....################V.....##.R#.....#",
  "#V....##....################V.....##..#.....#",
  "#VVVVVVVVVVVVVVVVVVVVVVVVVVVV################",
  "#############################################",
];

// Двата етажа в една обща карта: етаж 1 вляво (колони 0..44),
// етаж 2 вдясно (колони 50..94). Между тях — дебела стена.
const L1_W = 45;
const L2_OFF = 50;
const GRID = MAP.map((row, r) => row.padEnd(L2_OFF, '#') + MAP2[r]);

const MAP_H = GRID.length;
const MAP_W = Math.max(...GRID.map(row => row.length));

function cellAt(col, row) {
  if (row < 0 || row >= MAP_H) return '#';
  const ch = GRID[row][col];
  if (ch === undefined || ch === ' ') return '#';
  return ch;
}

function isWall(col, row) {
  const ch = cellAt(col, row);
  return ch === '#' || ch === 'G'; // G = стъкло — също не се минава
}

function isWallAt(x, z) {
  return isWall(Math.floor(x / CELL), Math.floor(z / CELL));
}

function cellCenter(col, row) {
  return { x: col * CELL + CELL / 2, z: row * CELL + CELL / 2 };
}

// Стаята в метри (от картата с колони/редове)
function roomBounds(id) {
  const r = MAP_ROOMS.find((room) => room.id === id);
  return { x0: r.c0 * CELL, z0: r.r0 * CELL, x1: (r.c1 + 1) * CELL, z1: (r.r1 + 1) * CELL };
}

// ---------- RENDERER, СЦЕНА, КАМЕРА ----------
const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
renderer.setPixelRatio(1);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
scene.fog = new THREE.Fog(0x000000, 2, 24);

// =====================================================
//  ЛАМПИТЕ — за бързина
//  Всички лампи в базата са "виртуални" (VLamp). Истински светлини
//  има само LIGHT_POOL на брой — те се слагат на местата на
//  най-близките до теб лампи. Така видеокартата смята 8 лампи, а не 20+.
// =====================================================
const lamps = [];
class VLamp extends THREE.Object3D {
  constructor(color, intensity = 1, distance = 10, decay = 2) {
    super();
    this.color = new THREE.Color(color);
    this.intensity = intensity;
    this.distance = distance;
    this.decay = decay;
    lamps.push(this);
  }
}
const LIGHT_POOL = 8;
const lightPool = [];
for (let i = 0; i < LIGHT_POOL; i++) {
  const l = new THREE.PointLight(0xffffff, 0, 10, 2);
  scene.add(l);
  lightPool.push(l);
}
const lampCand = [];
function updateLightPool(viewer) {
  lampCand.length = 0;
  for (const l of lamps) {
    if (l.intensity <= 0.01) continue;
    const d = Math.hypot(l.position.x - viewer.x, l.position.z - viewer.z);
    if (d > l.distance + 26) continue; // твърде далеч — не се вижда
    lampCand.push({ l, d });
  }
  lampCand.sort((a, b) => a.d - b.d);
  for (let i = 0; i < LIGHT_POOL; i++) {
    const p = lightPool[i];
    const c = lampCand[i];
    if (c) {
      p.position.copy(c.l.position);
      p.color.copy(c.l.color);
      p.intensity = c.l.intensity;
      p.distance = c.l.distance;
      p.decay = c.l.decay;
    } else {
      p.intensity = 0;
    }
  }
}

// след 24 м мъглата е пълна — няма смисъл да рисуваме по-далеч (ПО-БЪРЗО)
const camera = new THREE.PerspectiveCamera(settings.fov, 1, 0.05, 34);
camera.rotation.order = 'YXZ';
scene.add(camera);

function resize() {
  renderer.setSize(
    Math.floor(window.innerWidth * settings.scale),
    Math.floor(window.innerHeight * settings.scale),
    false
  );
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// ---------- ТЕКСТУРИ НА СТЕНИ, ПОД, ТАВАН ----------
const wallTex = makeTexture(32, 48, (g, w, h) => {
  g.fillStyle = '#8a8775';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#3e5a48';
  g.fillRect(0, h * 0.55, w, h * 0.45);
  g.fillStyle = '#22221c';
  g.fillRect(0, Math.floor(h * 0.55) - 1, w, 1);
  for (let i = 0; i < 7; i++) {
    g.fillStyle = 'rgba(40, 30, 20, 0.3)';
    g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 5, 3 + Math.random() * 12);
  }
  addNoise(g, w, h, 30);
});

const floorTex = makeTexture(32, 32, (g, w, h) => {
  g.fillStyle = '#4a4640';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#3a3732';
  g.fillRect(0, 0, 16, 16);
  g.fillRect(16, 16, 16, 16);
  g.fillStyle = '#1e1c18';
  g.fillRect(0, 0, w, 1);
  g.fillRect(0, 0, 1, h);
  g.fillRect(0, 16, w, 1);
  g.fillRect(16, 0, 1, h);
  addNoise(g, w, h, 25);
});
floorTex.repeat.set((MAP_W * CELL) / 2, (MAP_H * CELL) / 2); // една плочка = 2 м

const ceilTex = makeTexture(32, 32, (g, w, h) => {
  g.fillStyle = '#2e2e2c';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#1a1a18';
  g.fillRect(0, 0, w, 1);
  g.fillRect(0, 0, 1, h);
  addNoise(g, w, h, 20);
});
ceilTex.repeat.set((MAP_W * CELL) / 2, (MAP_H * CELL) / 2);

// =====================================================
//  СВЕТЪТ: стени, врати, лампи
// =====================================================

// Всичко, в което може да се блъснеш (освен стените) — правоъгълници
const solids = [];
// h = колко е висока пречката. Без h — изчислява се сама от модела (виж computeSolidHeights).
// Infinity — не може да се прескочи (стени, развалини, асансьорната шахта...)
function addSolid(cx, cz, w, d, h) {
  solids.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, h });
}
let worldReady = false; // става true, когато целият свят е построен (вижда се в doorLockedNow)
const MAX_CLIMB = 0.72; // по-ниските мебели (пейки, сандъци, легла) можеш да ги прескочиш или да скочиш отгоре

// Неща, в които "лъчът" от очите може да удари (за E)
const rayTargets = [];

// Тела, които можеш да претърсиш (E). loot() връща какво намираш.
const searchables = [];
function makeSearchable(obj, loot) {
  const id = searchables.length;
  searchables.push(obj);
  obj.userData.interact = {
    hold: 2, // задържаш E точно 2 секунди, докато ровиш (само телата се задържат)
    prompt: () => (player.searched.includes(id) ? null : 'Search body'),
    use: () => {
      player.searched.push(id);
      playSearch();
      showToast(loot() || 'NOTHING USEFUL');
    },
  };
}

const wallGeo = new THREE.BoxGeometry(CELL, WALL_H, CELL);
const wallMat = new THREE.MeshLambertMaterial({ map: wallTex });

const emergencyLights = []; // червените лампи
const doors = [];
const wallCells = [];       // стените на етаж 1 — рисуваме ги наведнъж (по-бързо)
const wallCellsL2 = [];     // стените на етаж 2

// =====================================================
//  ВЕНТИЛАЦИЯТА (етаж 2) — тесни тръби (1 x 1 м).
//  Само ти се побираш вътре — чудовищата НЕ могат да влязат.
//  Всяко квадратче "V" е разделено на 3 x 3 парчета по 1 м:
//  средата е празна, ъглите са плътни, страните — според връзките.
// =====================================================
const VENT_OPENINGS = [
  // [колона, ред, накъде е отворът към стаята]
  [53, 1, 'S'], [64, 1, 'S'], [72, 1, 'S'], [80, 1, 'S'],   // инсинератор, лаборатория x2, склад Б
  [87, 13, 'S'],                                             // контролния пункт
  [51, 15, 'E'], [68, 11, 'S'], [59, 11, 'N'],               // операционна, стаите на учените, коридора
  [51, 26, 'E'], [51, 31, 'E'], [62, 31, 'W'],               // килиите (коридора, килия 01, килия 02)
  [66, 31, 'N'], [73, 31, 'N'], [78, 32, 'E'],               // наблюдение, морга, архив
];
const VDIR = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
const ventConnCache = new Map();
function ventConns(col, row) {
  const key = col + ',' + row;
  let c = ventConnCache.get(key);
  if (!c) {
    c = {};
    for (const d of ['N', 'S', 'E', 'W']) {
      const [dc, dr] = VDIR[d];
      c[d] = cellAt(col + dc, row + dr) === 'V' ||
        VENT_OPENINGS.some((o) => o[0] === col && o[1] === row && o[2] === d);
    }
    ventConnCache.set(key, c);
  }
  return c;
}
// Празно ли е парчето (i, j) — 0..2 по X и по Z
function ventSubOpen(col, row, i, j) {
  if (i === 1 && j === 1) return true;
  const c = ventConns(col, row);
  if (i === 1 && j === 0) return c.N;
  if (i === 1 && j === 2) return c.S;
  if (i === 0 && j === 1) return c.W;
  if (i === 2 && j === 1) return c.E;
  return false; // ъглите винаги са плътни
}
// Блъскаш ли се в стената на тръбата в точка (x, z)?
function ventBlocked(x, z) {
  const col = Math.floor(x / CELL);
  const row = Math.floor(z / CELL);
  if (cellAt(col, row) !== 'V') return false;
  const i = Math.min(2, Math.max(0, Math.floor(((x - col * CELL) / CELL) * 3)));
  const j = Math.min(2, Math.max(0, Math.floor(((z - row * CELL) / CELL) * 3)));
  return !ventSubOpen(col, row, i, j);
}
function isVentAt(x, z) {
  return cellAt(Math.floor(x / CELL), Math.floor(z / CELL)) === 'V';
}
// Точно къде са дупките на вентилацията (средата на всеки отвор, на ръба на стената)
const VENT_HOLES = VENT_OPENINGS.map(([col, row, d]) => ({
  x: col * CELL + CELL / 2 + VDIR[d][0] * (CELL / 2),
  z: row * CELL + CELL / 2 + VDIR[d][1] * (CELL / 2),
}));
// Пълзиш ли? Само ако си ВЪТРЕ във вентилацията или съвсем до някой отвор.
// (По-рано гледаше дали наблизо има тръба — а тръбите минават в стените,
//  затова клякаше покрай цялата стена. Вече не.)
function nearVent(x, z) {
  if (isVentAt(x, z)) return true;
  for (const h of VENT_HOLES) {
    if (h.blocked) continue; // запушен (решетката е заяла)
    if (Math.abs(x - h.x) < 1.0 && Math.abs(z - h.z) < 1.0) return true;
  }
  return false;
}

let ventFloorMat = null;
const ventPillarGeo = new THREE.BoxGeometry(CELL / 3, WALL_H, CELL / 3);
const ventTopGeo = new THREE.BoxGeometry(CELL / 3, WALL_H - 1, CELL / 3);
const ventFloorGeo = new THREE.PlaneGeometry(CELL / 3, CELL / 3);
function buildVent(col, row) {
  if (!ventFloorMat) ventFloorMat = makeFloorPatch(1, 1, 'steel', 1).material;
  const s = CELL / 3;
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      const x = col * CELL + s * (i + 0.5);
      const z = row * CELL + s * (j + 0.5);
      if (!ventSubOpen(col, row, i, j)) {
        const p = new THREE.Mesh(ventPillarGeo, wallMat);
        p.position.set(x, WALL_H / 2, z);
        scene.add(p);
      } else {
        // таванът на тръбата (на 1 м) и метален под
        const t = new THREE.Mesh(ventTopGeo, wallMat);
        t.position.set(x, 1 + (WALL_H - 1) / 2, z);
        scene.add(t);
        const f = new THREE.Mesh(ventFloorGeo, ventFloorMat);
        f.rotation.x = -Math.PI / 2;
        f.position.set(x, 0.012, z);
        scene.add(f);
        const top = new THREE.Mesh(ventFloorGeo, ventFloorMat);
        top.rotation.x = Math.PI / 2;
        top.position.set(x, 0.995, z);
        scene.add(top);
      }
    }
  }
  // отворите към стаите: рамка и свалена решетка на пода
  const c = ventConns(col, row);
  for (const d of ['N', 'S', 'E', 'W']) {
    const [dc, dr] = VDIR[d];
    if (!c[d] || cellAt(col + dc, row + dr) === 'V') continue;
    if (col === 53 && row === 1) continue; // в пещта — там решетката си е на мястото (в модела на пещта)
    const cx = col * CELL + CELL / 2 + dc * (CELL / 2 + 0.03);
    const cz = row * CELL + CELL / 2 + dr * (CELL / 2 + 0.03);
    const frameMat = new THREE.MeshLambertMaterial({ color: 0x4a4c48 });
    const along = dc !== 0; // стената е по Z
    const bar = (w, h, d2, x, y, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d2), frameMat);
      m.position.set(x, y, z);
      scene.add(m);
    };
    if (along) {
      bar(0.06, 0.08, 1.12, cx, 1.02, cz);
      bar(0.06, 1.04, 0.07, cx, 0.52, cz - 0.53);
      bar(0.06, 1.04, 0.07, cx, 0.52, cz + 0.53);
    } else {
      bar(1.12, 0.08, 0.06, cx, 1.02, cz);
      bar(0.07, 1.04, 0.06, cx - 0.53, 0.52, cz);
      bar(0.07, 1.04, 0.06, cx + 0.53, 0.52, cz);
    }
    const gr = makeVentGrate();
    gr.position.set(cx + dc * 0.9 + (along ? 0 : 0.5), 0, cz + dr * 0.9 + (along ? 0.5 : 0));
    gr.rotation.y = 0.3 + Math.random() * 0.5;
    scene.add(gr);
  }
}

// първо етаж 1, после етаж 2 (така номерата на вратите в старите записи не се менят)
for (const [colA, colB] of [[0, L2_OFF], [L2_OFF, MAP_W]]) for (let row = 0; row < MAP_H; row++) {
  for (let col = colA; col < colB; col++) {
    const ch = cellAt(col, row);
    const { x, z } = cellCenter(col, row);

    if (ch === 'G') buildWindow(col, row);
    if (ch === 'V') buildVent(col, row);

    if (ch === '#') {
      const touchesFloor =
        !isWall(col + 1, row) || !isWall(col - 1, row) ||
        !isWall(col, row + 1) || !isWall(col, row - 1);
      if (touchesFloor) (col < L2_OFF ? wallCells : wallCellsL2).push([x, z]);
    }

    if (ch === 'R') {
      const light = new VLamp(0xff2a1a, 5, 14, 2);
      light.position.set(x, WALL_H - 0.4, z);
      scene.add(light);
      const lampMat = new THREE.MeshBasicMaterial({ color: 0xff3322 });
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.4), lampMat);
      lamp.position.set(x, WALL_H - 0.06, z);
      scene.add(lamp);
      emergencyLights.push({ light, lampMat, phase: Math.random() * Math.PI * 2, l2: col >= L2_OFF });
    }

    if ('DLKBCMY'.includes(ch)) {
      buildDoor(col, row, ch);
    }
  }
}
// новите врати — накрая, за да не се объркат номерата на вратите в старите записи
for (let row = 0; row < MAP_H; row++) {
  for (let col = 0; col < MAP_W; col++) if (cellAt(col, row) === 'N') buildDoor(col, row, 'N');
}

// Всички стени като една "InstancedMesh" — едно рисуване вместо стотици
// (по една за всеки етаж — етажът, на който не си, изобщо не се рисува)
const tmpMatrix = new THREE.Matrix4();
function makeWalls(cells) {
  const w = new THREE.InstancedMesh(wallGeo, wallMat, Math.max(1, cells.length));
  cells.forEach(([x, z], i) => {
    tmpMatrix.makeTranslation(x, WALL_H / 2, z);
    w.setMatrixAt(i, tmpMatrix);
  });
  w.instanceMatrix.needsUpdate = true;
  scene.add(w);
  return w;
}
const walls = makeWalls(wallCells);
const wallsL2 = makeWalls(wallCellsL2);

// Слага нещо плоско (табела, карта) на стена.
// col,row = квадратчето със стената, face = коя страна: 'N', 'S', 'E', 'W'
function placeOnWall(mesh, col, row, face, y, along = 0) {
  const { x, z } = cellCenter(col, row);
  const off = CELL / 2 + 0.02;
  if (face === 'N') { mesh.position.set(x + along, y, z - off); mesh.rotation.y = Math.PI; }
  if (face === 'S') { mesh.position.set(x + along, y, z + off); mesh.rotation.y = 0; }
  if (face === 'E') { mesh.position.set(x + off, y, z + along); mesh.rotation.y = Math.PI / 2; }
  if (face === 'W') { mesh.position.set(x - off, y, z + along); mesh.rotation.y = -Math.PI / 2; }
  scene.add(mesh);
  return mesh;
}

// Врата в квадратче (col, row). type: 'D' обикновена, 'L' заключена, 'K' трябва ключ
function buildDoor(col, row, type) {
  const { x, z } = cellCenter(col, row);
  const wallsNorthSouth = isWall(col, row - 1) && isWall(col, row + 1);
  const DOOR_H = 2.4;

  // Парче стена над вратата
  const header = new THREE.Mesh(new THREE.BoxGeometry(CELL, WALL_H - DOOR_H, CELL), wallMat);
  header.position.set(x, DOOR_H + (WALL_H - DOOR_H) / 2, z);
  scene.add(header);

  // Табела над вратата
  const sign = DOOR_SIGNS[col + ',' + row];
  if (sign) {
    placeOnWall(makeSign([sign.text], 1.3), col, row, sign.side, 2.7);
  }

  // Парчета стена отляво и отдясно на вратата (квадратчето е по-широко от вратата)
  const side = (CELL - DOOR_W) / 2;
  const sideOff = DOOR_W / 2 + side / 2;
  for (const sgn of [-1, 1]) {
    const piece = new THREE.Mesh(
      wallsNorthSouth
        ? new THREE.BoxGeometry(CELL, DOOR_H, side)
        : new THREE.BoxGeometry(side, DOOR_H, CELL),
      wallMat
    );
    if (wallsNorthSouth) {
      piece.position.set(x, DOOR_H / 2, z + sgn * sideOff);
      addSolid(x, z + sgn * sideOff, CELL, side, Infinity); // стена — не се прескача
    } else {
      piece.position.set(x + sgn * sideOff, DOOR_H / 2, z);
      addSolid(x + sgn * sideOff, z, side, CELL, Infinity);
    }
    scene.add(piece);
  }

  // "Панта" — точката, около която вратата се върти
  const pivot = new THREE.Group();
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.1, DOOR_H, DOOR_W), doorMat);

  if (wallsNorthSouth) {
    pivot.position.set(x, 0, z - DOOR_W / 2);
    panel.position.set(0, DOOR_H / 2, DOOR_W / 2);
  } else {
    pivot.position.set(x - DOOR_W / 2, 0, z);
    panel.rotation.y = Math.PI / 2;
    panel.position.set(DOOR_W / 2, DOOR_H / 2, 0);
  }
  // истински дръжки от двете страни — на свободния ръб, не до пантите
  panel.add(makeDoorHandles(DOOR_W, DOOR_H));
  pivot.add(panel);
  scene.add(pivot);
  rayTargets.push(pivot);

  const door = {
    pivot,
    panel,
    panelPos: panel.position.clone(),
    panelRotY: panel.rotation.y,
    wallsNorthSouth,
    doorH: DOOR_H,
    fall: null,
    cellX: x,
    cellZ: z,
    isOpen: false,
    locked: type === 'L',   // заключена (за по-късно)
    needsKey: type === 'K', // трябва ключ за генератора
    breakable: type === 'B', // заяла — разбива се с 2 ритника
    remote: type === 'C',   // отключва се от командния център
    keyId: type === 'M' ? 'marinov' : type === 'Y' ? 'lab' : null, // трябва ключ (Маринов / лабораторията)
    needsPower: type === 'B',                 // командният център: без ток бравата не пуска изобщо
    storageLock: col === 39 && row === 13,    // склада: заключен, докато не видиш, че ти трябва бушон
    maint: type === 'N',                      // поддръжката: зад развалините (до взрива)
    kicks: 0,
    broken: false,
    shake: 0,
    angle: 0,
    swing: 1, // +1 / -1 — на коя страна се отваря крилото (винаги НАДАЛЕЧ от този, който отваря)
    box: wallsNorthSouth
      ? { minX: x - 0.1, maxX: x + 0.1, minZ: z - DOOR_W / 2, maxZ: z + DOOR_W / 2 }
      : { minX: x - DOOR_W / 2, maxX: x + DOOR_W / 2, minZ: z - 0.1, maxZ: z + 0.1 },
  };

  pivot.userData.interact = {
    prompt: () => {
      if (door.broken) return null;
      if (door.maint && !player.maintOpen) return null; // заринато е — не стигаш до нея
      if (door.needsPower && !player.powerOn) return 'Locked';
      if (door.storageLock && !player.genInspected) return 'Locked';
      if (door.breakable) return 'Force the door';
      if (door.locked || (door.needsKey && !player.hasGenKey)) return 'Locked';
      if (door.remote && !player.camsDone) return 'Locked';
      if (door.keyId === 'marinov' && !player.hasMarinovKey) return 'Locked';
      if (door.keyId === 'lab' && !player.hasLabKey) return 'Locked';
      if (door.isOpen && doorBlocked(door)) return null; // стоиш на пътя на крилото
      return door.isOpen ? 'Close door' : 'Open door';
    },
    use: () => {
      if (door.broken) return;
      if (door.maint && !player.maintOpen) return;
      if (door.needsPower && !player.powerOn) {
        // електронна брава — без ток не мърда (после заяжда и трябва да я разбиеш)
        playLocked();
        showToast('LOCKED — NO POWER');
        return;
      }
      if (door.storageLock && !player.genInspected) {
        playLocked();
        showToast("IT'S LOCKED");
        return;
      }
      if (door.breakable) {
        kickDoor(door);
        return;
      }
      if (door.locked) {
        playLocked();
        showToast("IT'S LOCKED");
        if (col === 39 && row === 20 && !player.saidStairsLocked) {
          player.saidStairsLocked = true;
          say(VOICE.stairsLocked);
        }
        return;
      }
      if (door.keyId === 'marinov' && !player.hasMarinovKey) {
        playLocked();
        showToast("LOCKED — DR. MARINOV'S OFFICE");
        if (!player.saidMarinovLocked) {
          player.saidMarinovLocked = true;
          say(VOICE.marinovLocked);
          if (!player.safeOpen) setObjective(hasAllNotes() ? 'openSafe' : 'findCode');
        }
        return;
      }
      if (door.keyId === 'lab' && !player.hasLabKey) {
        playLocked();
        showToast('LOCKED — LABORATORY');
        if (!player.saidLabLocked) {
          player.saidLabLocked = true;
          say(VOICE.labLocked);
        }
        return;
      }
      if (door.remote && !player.camsDone) {
        playLocked();
        showToast('LOCKED — REMOTE DOOR CONTROL');
        if (!player.saidRadioLocked) {
          player.saidRadioLocked = true;
          say(VOICE.radioLocked);
        }
        return;
      }
      if (door.needsKey && !player.hasGenKey) {
        playLocked();
        showToast('LOCKED — YOU NEED A KEY');
        if (!player.saidNeedKey) {
          say(VOICE.needKey);
          player.saidNeedKey = true;
        }
        return;
      }
      if (door.isOpen && doorBlocked(door)) return; // стоиш точно там, където минава вратата
      if (!door.isOpen) swingAwayFrom(door, player.x, player.z); // буташ я — отваря се от теб
      door.isOpen = !door.isOpen;
      playDoor(door.isOpen);
    },
  };
  door.interact = pivot.userData.interact;

  doors.push(door);
}

// Накъде да се отвори вратата: винаги НАДАЛЕЧ от този, който я отваря
// (иначе отвътре изглежда, че я дърпаш откъм пантите и тя се връща към теб)
// pivot.rotation.y = swing * angle:
//   врата в стена север-юг:   swing +1 → крилото отива към +X, -1 → към -X
//   врата в стена изток-запад: swing +1 → крилото отива към -Z, -1 → към +Z
function swingAwayFrom(door, fromX, fromZ) {
  if (door.angle > 0.05) return; // вече е отворена / в движение — не я обръщаме по средата
  if (door.wallsNorthSouth) door.swing = fromX < door.cellX ? 1 : -1;
  else door.swing = fromZ > door.cellZ ? 1 : -1;
}

// Стоиш ли там, където минава вратата, докато се затваря?
// (само в самия отвор или в "четвъртинката", която крилото обхожда — не в целия квадрат)
function doorBlocked(door) {
  const r = PLAYER_RADIUS + 0.05;
  const b = door.box;
  if (player.x + r > b.minX && player.x - r < b.maxX && player.z + r > b.minZ && player.z - r < b.maxZ) return true;
  // пантата (както в buildDoor)
  const px = door.wallsNorthSouth ? door.cellX : door.cellX - DOOR_W / 2;
  const pz = door.wallsNorthSouth ? door.cellZ - DOOR_W / 2 : door.cellZ;
  if (Math.hypot(player.x - px, player.z - pz) > DOOR_W + r) return false;
  // крилото е от страната, накъдето се е отворило (swing)
  if (door.wallsNorthSouth) {
    const onSide = door.swing > 0 ? player.x > door.cellX - r : player.x < door.cellX + r;
    return onSide && player.z > pz - r;
  }
  const onSide = door.swing > 0 ? player.z < door.cellZ + r : player.z > door.cellZ - r;
  return onSide && player.x > px - r;
}

// Гледаш към отворена врата (през отвора)? — можеш да я затвориш и отвън
function doorwayTarget(o, dir, far) {
  let best = null;
  let bestT = far;
  for (const d of doors) {
    if (!d.isOpen || d.broken || d.angle < 1.2) continue;
    if (Math.abs(d.cellX - o.x) > 5 || Math.abs(d.cellZ - o.z) > 5) continue;
    let t;
    let along;
    if (d.wallsNorthSouth) {
      if (Math.abs(dir.x) < 1e-4) continue;
      t = (d.cellX - o.x) / dir.x;
      along = o.z + dir.z * t - d.cellZ;
    } else {
      if (Math.abs(dir.z) < 1e-4) continue;
      t = (d.cellZ - o.z) / dir.z;
      along = o.x + dir.x * t - d.cellX;
    }
    const y = o.y + dir.y * t;
    if (t > 0.2 && t < bestT && Math.abs(along) < DOOR_W / 2 && y > 0 && y < d.doorH) {
      best = d;
      bestT = t;
    }
  }
  return best;
}

// Слага модел на пода и го добавя за E-лъча
function place(obj, x, z, rotY = 0) {
  obj.position.set(x, 0, z);
  obj.rotation.y = rotY;
  scene.add(obj);
  rayTargets.push(obj);
  return obj;
}

// =====================================================
//  ШКАФЧЕТАТА — можеш да се скриеш вътре
// =====================================================
const lockers = [];
let hidden = null; // шкафчето, в което си в момента
const crosshairEl = document.getElementById('crosshair');

function placeLocker(x, z, rotY = 0) {
  const g = place(makeLocker(), x, z, rotY);
  // накъде гледа вратичката
  const locker = { group: g, x, z, fx: Math.sin(rotY), fz: Math.cos(rotY) };
  locker.yaw = Math.atan2(-locker.fx, -locker.fz); // накъде гледаш, когато си вътре
  g.userData.interact = {
    prompt: () => (hidden ? null : 'Hide in locker'),
    use: () => enterLocker(locker),
  };
  lockers.push(locker);
  return g;
}

const lockerViewEl = document.getElementById('lockerView');
const lockerGameEl = document.getElementById('lockerGame');
const lgTrack = document.getElementById('lgTrack');
const lgMissEl = document.getElementById('lgMiss');

function enterLocker(locker) {
  if (hidden || player.pinned || player.dead) return;
  if (cartState.pushing) stopPushing();
  hidden = locker;
  player.hideFrom = { x: player.x, z: player.z };
  player.x = locker.x;
  player.z = locker.z;
  player.yaw = locker.yaw;
  player.pitch = 0;
  pushX = 0;
  pushZ = 0;
  playLocker(true);
  lockerViewEl.classList.remove('hidden');
  crosshairEl.style.visibility = 'hidden';

  // Чу ли те чудовището, докато влизаше? (близо е и няма стена между вас)
  if (monster.group.visible && !['feed', 'pin', 'leap'].includes(monster.state)) {
    const d = Math.hypot(MONSTER_POS.x - locker.x, MONSTER_POS.z - locker.z);
    const fx = locker.x + locker.fx * 1.2;
    const fz = locker.z + locker.fz * 1.2;
    if (d < 14 && lineClear(MONSTER_POS.x, MONSTER_POS.z, fx, fz)) {
      monster.state = 'toLocker';
      monster.stateT = 0;
      monster.lockerTarget = { x: locker.x + locker.fx * 1.35, z: locker.z + locker.fz * 1.35 };
      monster.path = [];
    }
  }
}

function exitLocker() {
  if (!hidden || lg.active) return;
  const l = hidden;
  hidden = null;
  // излизаш пред шкафчето
  for (const d of [0.85, 0.7, 0.55]) {
    if (canStand(l.x + l.fx * d, l.z + l.fz * d)) {
      player.x = l.x + l.fx * d;
      player.z = l.z + l.fz * d;
      break;
    }
  }
  playLocker(false);
  lockerViewEl.classList.add('hidden');
  crosshairEl.style.visibility = '';
}

// Камерата, докато си вътре — гледаш през процепите
function updateLockerCamera() {
  if (!hidden) return;
  camera.position.set(hidden.x + hidden.fx * 0.12, 1.58, hidden.z + hidden.fz * 0.12);
  camera.rotation.set(player.pitch, player.yaw, 0);
}

// Вътре можеш да въртиш главата само малко
function clampLockerLook() {
  if (!hidden) return;
  let a = player.yaw - hidden.yaw;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  a = Math.max(-0.45, Math.min(0.45, a));
  player.yaw = hidden.yaw + a;
  player.pitch = Math.max(-0.35, Math.min(0.3, player.pitch));
}

// ---------- МИНИ ИГРАТА: "HOLD YOUR BREATH" ----------
// Кръгчетата идват отдясно наляво. Натисни E, когато кръгчето е в кръга в средата.
const LG_TOTAL = 10;      // колко кръгчета идват
const LG_MAX_MISS = 2;    // при 2 грешки — хваща те
const LG_WINDOW = 0.07;   // колко точно трябва да уцелиш (част от лентата)
const lg = { active: false, spawned: 0, judged: 0, misses: 0, dots: [], spawnT: 0, endT: 0, result: null };

function startLockerGame() {
  lg.active = true;
  lg.spawned = 0;
  lg.judged = 0;
  lg.misses = 0;
  lg.spawnT = 0.8;
  lg.endT = 0;
  lg.result = null;
  for (const d of lg.dots) d.el.remove();
  lg.dots = [];
  lgMissEl.textContent = '';
  lockerGameEl.classList.remove('hidden');
}

function stopLockerGame() {
  lg.active = false;
  for (const d of lg.dots) d.el.remove();
  lg.dots = [];
  lockerGameEl.classList.add('hidden');
}

function lgMiss(dot) {
  lg.misses++;
  if (dot) dot.el.classList.add('miss');
  lgMissEl.textContent = '✕ '.repeat(lg.misses);
  playTick(false);
  // чудовището "чу" нещо — души и ръмжи по-силно
  playSniff(1, 0);
  camShake = Math.max(camShake, 0.15);
  heartLevel = Math.min(1, heartLevel + 0.2);
  if (lg.misses >= LG_MAX_MISS) {
    lg.result = 'caught';
    lg.endT = 0.5;
  }
}

// Натисна E
function lockerPress() {
  if (!lg.active || lg.result) return;
  let best = null;
  for (const d of lg.dots) {
    if (d.judged) continue;
    if (!best || Math.abs(d.u - 0.5) < Math.abs(best.u - 0.5)) best = d;
  }
  if (best && Math.abs(best.u - 0.5) <= LG_WINDOW) {
    best.judged = true;
    best.el.classList.add('hit');
    lg.judged++;
    playTick(true);
  } else {
    lgMiss(null); // натисна в грешния момент
  }
}

function updateLockerGame(dt) {
  if (!lg.active) return;
  if (lg.result) {
    lg.endT -= dt;
    if (lg.endT <= 0) {
      const r = lg.result;
      stopLockerGame();
      if (r === 'caught') pullOutOfLocker();
      else lockerSafe();
    }
    return;
  }
  // нови кръгчета (по-късните са по-бързи)
  lg.spawnT -= dt;
  if (lg.spawnT <= 0 && lg.spawned < LG_TOTAL) {
    const el = document.createElement('div');
    el.className = 'lgDot';
    lgTrack.appendChild(el);
    lg.dots.push({ el, u: 0, judged: false, travel: 1.9 - lg.spawned * 0.05 });
    lg.spawned++;
    lg.spawnT = 0.75 + Math.random() * 0.5;
  }
  for (const d of lg.dots) {
    d.u += dt / d.travel;
    d.el.style.left = ((1 - d.u) * 100).toFixed(2) + '%';
    // мина средата без да натиснеш
    if (!d.judged && d.u > 0.5 + LG_WINDOW) {
      d.judged = true;
      lg.judged++;
      lgMiss(d);
      if (lg.result) return;
    }
  }
  // махаме излезлите
  lg.dots = lg.dots.filter((d) => {
    if (d.u > 1.05) {
      d.el.remove();
      return false;
    }
    return true;
  });
  // всички минаха — оцеля
  if (lg.spawned >= LG_TOTAL && lg.judged >= LG_TOTAL && lg.misses < LG_MAX_MISS) {
    lg.result = 'safe';
    lg.endT = 0.6;
  }
}

// Не те чу — тръгва си
function lockerSafe() {
  monster.state = 'search';
  monster.stateT = 0;
  monster.lastKnown = { x: MONSTER_POS.x, z: MONSTER_POS.z };
}

// Хвана те — изважда те от шкафчето
function pullOutOfLocker() {
  const l = hidden;
  if (!l) return;
  hidden = null;
  lockerViewEl.classList.add('hidden');
  crosshairEl.style.visibility = '';
  player.x = l.x + l.fx * 0.8;
  player.z = l.z + l.fz * 0.8;
  if (!canStand(player.x, player.z)) {
    player.x = l.x + l.fx * 0.6;
    player.z = l.z + l.fz * 0.6;
  }
  player.yaw = Math.atan2(-(MONSTER_POS.x - player.x), -(MONSTER_POS.z - player.z));
  player.pitch = 0;
  playLocker(true);
  playHit();
  hurtFlash = 1;
  camShake = 0.6;
  // хвърля те встрани от шкафчето
  const sx = -l.fz;
  const sz = l.fx;
  const side = Math.random() < 0.5 ? -1 : 1;
  pushX = (l.fx * 2 + sx * side * 4);
  pushZ = (l.fz * 2 + sz * side * 4);
  damagePlayer(swipeDamage());
  if (player.dead) return;
  // реве — имаш секунда да побегнеш
  monster.state = 'roar';
  monster.stateT = ROAR_TIME - 1.3;
  playRoar(1, 0);
  scareSpike = 1;
}

function resetLockers() {
  hidden = null;
  stopLockerGame();
  lockerViewEl.classList.add('hidden');
  crosshairEl.style.visibility = '';
}

// Настолни лампи (понякога премигват)
const deskLamps = [];
function addDeskLamp(x, z, rotY, power) {
  const lamp = makeDeskLamp();
  lamp.group.position.set(x, 0.785, z);
  lamp.group.rotation.y = rotY;
  scene.add(lamp.group);
  const light = new VLamp(0xffb060, power, 7, 2);
  light.position.set(x + 0.05, 1.05, z + 0.1);
  scene.add(light);
  deskLamps.push({ light, bulbMat: lamp.bulbMat, power, flicker: 0 });
}

// =====================================================
//  КАЗАРМА 1 (тук се събуждаш) — всичко е спрямо стените на стаята
// =====================================================
const B1 = roomBounds('b1'); // x 3..24, z 3..18
const B1_W = B1.x1 - B1.x0;
const BED_X = [0, 1, 2, 3].map((i) => B1.x0 + (B1_W * (i + 0.5)) / 4); // 4 легла на всяка стена
const MY_BED = { x: BED_X[1], z: B1.z0 + 1.05 };                      // нашето легло

for (const bx of BED_X) {
  place(makeBed(bx === MY_BED.x), bx, B1.z0 + 1.05, 0);
  addSolid(bx, B1.z0 + 1.05, 1.0, 2.0);
  place(makeFootlocker(), bx, B1.z0 + 2.35);
  addSolid(bx, B1.z0 + 2.35, 0.8, 0.45);

  place(makeBed(Math.random() < 0.4), bx, B1.z1 - 1.05, Math.PI);
  addSolid(bx, B1.z1 - 1.05, 1.0, 2.0);
  place(makeFootlocker(), bx, B1.z1 - 2.35);
  addSolid(bx, B1.z1 - 2.35, 0.8, 0.45);
}

// по 2 шкафчета между леглата
for (let i = 0; i < 3; i++) {
  const lx = (BED_X[i] + BED_X[i + 1]) / 2;
  for (const dx of [-0.42, 0.42]) {
    placeLocker(lx + dx, B1.z0 + 0.3);
    placeLocker(lx + dx, B1.z1 - 0.3, Math.PI);
  }
  addSolid(lx, B1.z0 + 0.3, 1.65, 0.5);
  addSolid(lx, B1.z1 - 0.3, 1.65, 0.5);
}

const DESK_A = { x: MY_BED.x, z: B1.z0 + 7.0 };
place(makeDesk(), DESK_A.x, DESK_A.z);
addSolid(DESK_A.x, DESK_A.z, 1.4, 0.8);
place(makeChair(), DESK_A.x - 0.2, DESK_A.z + 0.65, Math.PI);
addSolid(DESK_A.x - 0.2, DESK_A.z + 0.65, 0.45, 0.45);

const DESK_B = { x: BED_X[2] + 1.5, z: B1.z0 + 7.5 };
place(makeDesk(), DESK_B.x, DESK_B.z);
addSolid(DESK_B.x, DESK_B.z, 1.4, 0.8);

const fallenChair = place(makeChair(), DESK_B.x + 0.6, DESK_B.z + 1.3, 0.6);
fallenChair.rotation.z = Math.PI / 2;
fallenChair.position.y = 0.22;
addSolid(DESK_B.x + 0.6, DESK_B.z + 1.3, 0.7, 0.7);

addDeskLamp(DESK_A.x - 0.5, DESK_A.z - 0.2, 0.5, 3);

// Фенерчето и писмото на бюрото
const flashlightItem = makeFlashlightModel();
flashlightItem.position.set(DESK_A.x - 0.1, 0.815, DESK_A.z + 0.1);
flashlightItem.rotation.y = 0.4;
flashlightItem.userData.interact = {
  prompt: () => 'Pick up flashlight',
  use: () => pickUpFlashlight(),
};

const letterItem = makeLetter();
letterItem.position.set(DESK_A.x + 0.2, 0.79, DESK_A.z - 0.05);
letterItem.rotation.z = -0.25;
letterItem.userData.interact = {
  prompt: () => 'Read letter',
  use: () => {
    openNote(LETTER_KOLEV);
    playPaper(true);
    player.letterRead = true;
  },
};

// =====================================================
//  ТАБЕЛИ В КОРИДОРИТЕ
// =====================================================
// Първата табела — точно срещу вратата на казармата
placeOnWall(makeSign(["CAPTAIN'S OFFICE  →"], 1.8), 11, 3, 'W', 1.7);
// Табела преди поста на охраната
placeOnWall(makeSign([
  'CANTEEN  ←',
  "CAPTAIN'S OFFICE  →",
  'STORAGE  →',
  'GENERATOR ROOM  →',
], 1.4), 11, 10, 'W', 1.6);
// Голяма табела, когато влезеш в кръговия коридор
placeOnWall(makeSign([
  "CAPTAIN'S OFFICE  ←",
  'RADIO ROOM  ←',
  'STORAGE  ←',
  'STAIRS  →',
  'MEDICAL  →',
  'GENERATOR ROOM  →',
], 1.4), 19, 12, 'W', 1.6, CELL / 2);
// До тесния коридор към генератора
placeOnWall(makeSign(['GENERATOR ROOM  ←'], 1.4), 29, 27, 'N', 1.7);

// =====================================================
//  ПОСТЪТ НА ОХРАНАТА
// =====================================================
const POST = roomBounds('post'); // x 36..48, z 33..45
place(makeDesk(), POST.x0 + 6, POST.z0 + 0.6);
addSolid(POST.x0 + 6, POST.z0 + 0.6, 1.4, 0.8);
place(makeChair(), POST.x0 + 6, POST.z0 + 1.5, Math.PI);
addSolid(POST.x0 + 6, POST.z0 + 1.5, 0.45, 0.45);
place(makeRadio(), POST.x0 + 6.4, POST.z0 + 0.55).position.y = 0.785;
place(makeFilingCabinet(), POST.x0 + 0.32, POST.z0 + 1.0, Math.PI / 2);
addSolid(POST.x0 + 0.32, POST.z0 + 1.0, 0.62, 0.6);
// паднало шкафче
const fallenLocker = makeLocker();
fallenLocker.rotation.z = Math.PI / 2;
fallenLocker.position.set(POST.x0 + 6.5, 0.4, POST.z1 - 0.6);
scene.add(fallenLocker);
addSolid(POST.x0 + 5.5, POST.z1 - 0.6, 2.0, 0.55);
placeLocker(POST.x0 + 7.4, POST.z1 - 0.3, Math.PI);
addSolid(POST.x0 + 7.4, POST.z1 - 0.3, 0.8, 0.5);
for (let i = 0; i < 6; i++) {
  const p = makeLoosePaper();
  p.position.set(POST.x0 + 1 + Math.random() * 10, 0.005 + i * 0.0005, POST.z0 + 3 + Math.random() * 6);
  scene.add(p);
}

// =====================================================
//  ЗАВАЛЕНИЯТ КОРИДОР — квадратчета 14..15, редове 25..26
// =====================================================
// (таванът се е срутил: бетон до тавана, вратата на поддръжката е зад него)
const rubble = makeRubble();
rubble.position.set(15 * CELL, 0, 26 * CELL);
scene.add(rubble);
rayTargets.push(rubble);
addSolid(15 * CELL + 0.05, 26 * CELL, 5.9, 6, Infinity); // (от предния ръб на купчината до стената)
const rubbleSolid = solids[solids.length - 1];
const RUBBLE_SOLID_BOX = { ...rubbleSolid };
// дупката в тавана (остава и след взрива)
const ceilingHole = makeCeilingHole();
ceilingHole.position.set(15 * CELL - 0.5, WALL_H, 26 * CELL);
scene.add(ceilingHole);
// след взрива: бетонът е разхвърлян към стените, пътят до вратата е чист
const rubbleAfter = makeRubbleAfter();
rubbleAfter.position.set(15 * CELL, 0, 26 * CELL);
rubbleAfter.visible = false;
scene.add(rubbleAfter);
// мястото, където слагаш бомбата (пред развалините)
const BOMB_SPOT = { x: 14 * CELL + 0.3, z: 26 * CELL };

// =====================================================
//  КАБИНЕТЪТ НА КАПИТАН ИВАНОВ
// =====================================================
const OFFICE = roomBounds('office'); // x 57..81, z 6..24
const CAP_DESK = { x: OFFICE.x0 + 12, z: OFFICE.z0 + 6 };

const capDesk = place(makeDesk(), CAP_DESK.x, CAP_DESK.z);
capDesk.scale.set(1.3, 1, 1.15); // по-голямо бюро — все пак е капитан
addSolid(CAP_DESK.x, CAP_DESK.z, 1.85, 0.95);

place(makeChair(), CAP_DESK.x, CAP_DESK.z - 0.9, 0);
addSolid(CAP_DESK.x, CAP_DESK.z - 0.9, 0.45, 0.45);
place(makeChair(), CAP_DESK.x - 0.7, CAP_DESK.z + 1.3, Math.PI);
addSolid(CAP_DESK.x - 0.7, CAP_DESK.z + 1.3, 0.45, 0.45);
place(makeChair(), CAP_DESK.x + 0.8, CAP_DESK.z + 1.4, Math.PI + 0.3);
addSolid(CAP_DESK.x + 0.8, CAP_DESK.z + 1.4, 0.5, 0.5);

addDeskLamp(CAP_DESK.x + 0.9, CAP_DESK.z - 0.3, -0.4, 2.5);

place(makeFilingCabinet(), OFFICE.x0 + 0.32, OFFICE.z0 + 1.0, Math.PI / 2);
place(makeFilingCabinet(), OFFICE.x0 + 0.32, OFFICE.z0 + 1.55, Math.PI / 2);
addSolid(OFFICE.x0 + 0.32, OFFICE.z0 + 1.27, 0.62, 1.1);

place(makeShelf(), OFFICE.x0 + 0.22, OFFICE.z0 + 10, Math.PI / 2);
addSolid(OFFICE.x0 + 0.22, OFFICE.z0 + 10, 0.42, 1.22);
place(makeShelf(), OFFICE.x1 - 0.22, OFFICE.z0 + 7, -Math.PI / 2);
addSolid(OFFICE.x1 - 0.22, OFFICE.z0 + 7, 0.42, 1.22);
place(makeShelf(), OFFICE.x1 - 0.22, OFFICE.z0 + 8.3, -Math.PI / 2);
addSolid(OFFICE.x1 - 0.22, OFFICE.z0 + 8.3, 0.42, 1.22);

// Маса за съвещания в долната част на кабинета
const MEET = { x: OFFICE.x0 + 9, z: OFFICE.z1 - 5 };
place(makeLongTable(3.2), MEET.x, MEET.z);
addSolid(MEET.x, MEET.z, 3.2, 0.9);
for (const dx of [-1, 0, 1]) {
  place(makeChair(), MEET.x + dx, MEET.z - 0.8, 0);
  place(makeChair(), MEET.x + dx + 0.1, MEET.z + 0.8, Math.PI);
}
addSolid(MEET.x, MEET.z - 0.8, 2.5, 0.45);
addSolid(MEET.x + 0.1, MEET.z + 0.8, 2.5, 0.45);

const capSafe = place(makeSafe(), OFFICE.x1 - 0.32, OFFICE.z1 - 1.6, -Math.PI / 2);
addSolid(OFFICE.x1 - 0.32, OFFICE.z1 - 1.6, 0.62, 0.72);

for (let i = 0; i < 14; i++) {
  const p = makeLoosePaper();
  p.position.set(OFFICE.x0 + 2 + Math.random() * 18, 0.005 + i * 0.0005, OFFICE.z0 + 8 + Math.random() * 6);
  scene.add(p);
}

// Бележката на капитана
const ivanovNote = makeLetter();
ivanovNote.position.set(CAP_DESK.x - 0.45, 0.79, CAP_DESK.z + 0.05);
ivanovNote.rotation.z = 0.35;
ivanovNote.userData.interact = {
  prompt: () => 'Read note',
  use: () => {
    openNote(NOTE_IVANOV);
    playPaper(true);
    player.noteRead = true;
  },
};
scene.add(ivanovNote);
rayTargets.push(ivanovNote);

// ---------- Картата на базата на стената ----------
// Рисува картата от самия MAP — така винаги е вярна
function drawBaseMap(g, w, h) {
  g.fillStyle = '#cbbf9a'; // стара хартия
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(120, 90, 50, ${0.04 + Math.random() * 0.08})`;
    g.beginPath();
    g.arc(Math.random() * w, Math.random() * h, 10 + Math.random() * 60, 0, Math.PI * 2);
    g.fill();
  }

  const top = h * 0.1;
  const pad = w * 0.03;
  const cell = Math.min((w - pad * 2) / L1_W, (h - top - pad) / MAP_H);
  const ox = (w - cell * L1_W) / 2;
  const oy = top + (h - top - pad - cell * MAP_H) / 2;

  g.fillStyle = '#2f2a1e';
  g.font = `bold ${Math.round(h * 0.04)}px "Arial Black", Arial, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('OBJECT 0  —  LEVEL 1  —  EVACUATION PLAN', w / 2, top * 0.5);

  // под
  for (let r = 0; r < MAP_H; r++) {
    for (let c = 0; c < L1_W; c++) {
      if (!isWall(c, r)) {
        g.fillStyle = '#e8e0c4';
        g.fillRect(ox + c * cell, oy + r * cell, cell + 0.5, cell + 0.5);
      }
    }
  }
  // стени и врати
  const t = Math.max(2, cell * 0.14);
  for (let r = 0; r < MAP_H; r++) {
    for (let c = 0; c < L1_W; c++) {
      if (isWall(c, r)) continue;
      const x = ox + c * cell;
      const y = oy + r * cell;
      g.fillStyle = '#3a3426';
      if (isWall(c, r - 1)) g.fillRect(x, y, cell, t);
      if (isWall(c, r + 1)) g.fillRect(x, y + cell - t, cell, t);
      if (isWall(c - 1, r)) g.fillRect(x, y, t, cell);
      if (isWall(c + 1, r)) g.fillRect(x + cell - t, y, t, cell);
      const ch = cellAt(c, r);
      if ('DLKBCN'.includes(ch)) {
        g.fillStyle = '#7a3020';
        if (isWall(c, r - 1)) g.fillRect(x + cell / 2 - t / 2, y, t, cell);
        else g.fillRect(x, y + cell / 2 - t / 2, cell, t);
      }
    }
  }
  // заваленият коридор — с кръстчета
  g.strokeStyle = '#3a3426';
  g.lineWidth = Math.max(1, cell * 0.08);
  for (const [c, r] of [[14, 25], [15, 25], [14, 26], [15, 26]]) {
    const x = ox + c * cell;
    const y = oy + r * cell;
    g.beginPath();
    g.moveTo(x + cell * 0.2, y + cell * 0.2);
    g.lineTo(x + cell * 0.8, y + cell * 0.8);
    g.moveTo(x + cell * 0.8, y + cell * 0.2);
    g.lineTo(x + cell * 0.2, y + cell * 0.8);
    g.stroke();
  }
  // имена на стаите
  g.fillStyle = '#3a3426';
  const roomCenter = (room) => ({
    x: ox + ((room.c0 + room.c1 + 1) / 2) * cell,
    y: oy + ((room.r0 + room.r1 + 1) / 2) * cell,
  });
  for (const room of MAP_ROOMS) {
    if (room.level === 2) continue; // картата горе е само на етаж 1
    const size = room.c1 - room.c0 < 5 ? 0.5 : 0.62;
    g.font = `bold ${Math.round(cell * size)}px Arial, sans-serif`;
    const p = roomCenter(room);
    g.fillText(room.name, p.x, p.y);
  }
  // капитанът е заградил генератора с червено
  const gen = roomCenter(MAP_ROOMS.find((r) => r.id === 'generator'));
  g.strokeStyle = '#b02a1e';
  g.lineWidth = Math.max(2, cell * 0.15);
  g.beginPath();
  g.ellipse(gen.x, gen.y, cell * 3.4, cell * 1.6, -0.08, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = '#b02a1e';
  g.font = `italic bold ${Math.round(cell * 0.8)}px Georgia, serif`;
  g.fillText('POWER!', gen.x + cell * 6, gen.y);
  // "YOU ARE HERE" — в кабинета
  const here = roomCenter(MAP_ROOMS.find((r) => r.id === 'office'));
  g.beginPath();
  g.arc(here.x, here.y + cell * 0.9, cell * 0.3, 0, Math.PI * 2);
  g.fill();
  g.font = `bold ${Math.round(cell * 0.5)}px Arial, sans-serif`;
  g.fillText('YOU ARE HERE', here.x, here.y + cell * 1.7);
}

// Картата на етаж 2 (мазето) — войникът я е носил. Вентилацията е с пунктир.
function drawL2Map(g, w, h) {
  g.fillStyle = '#c9bd98';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(120, 90, 50, ${0.04 + Math.random() * 0.08})`;
    g.beginPath();
    g.arc(Math.random() * w, Math.random() * h, (10 + Math.random() * 60) * (w / 1200), 0, Math.PI * 2);
    g.fill();
  }
  const W = 45;
  const top = h * 0.1;
  const pad = w * 0.03;
  const cell = Math.min((w - pad * 2) / W, (h - top - pad) / MAP_H);
  const ox = (w - cell * W) / 2;
  const oy = top + (h - top - pad - cell * MAP_H) / 2;
  const at = (c, r) => cellAt(L2_OFF + c, r);
  const solid = (c, r) => {
    const ch = at(c, r);
    return ch === '#' || ch === 'G' || ch === 'V';
  };

  g.fillStyle = '#2f2a1e';
  g.font = `bold ${Math.round(h * 0.035)}px "Arial Black", Arial, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('OBJECT 0  —  LEVEL 2  —  RESTRICTED', w / 2, top * 0.5);

  for (let r = 0; r < MAP_H; r++) {
    for (let c = 0; c < W; c++) {
      if (!solid(c, r)) {
        g.fillStyle = '#e6ddbf';
        g.fillRect(ox + c * cell, oy + r * cell, cell + 0.5, cell + 0.5);
      }
    }
  }
  const t = Math.max(1, cell * 0.14);
  for (let r = 0; r < MAP_H; r++) {
    for (let c = 0; c < W; c++) {
      const x = ox + c * cell;
      const y = oy + r * cell;
      const ch = at(c, r);
      if (ch === 'G') {
        // стъкло
        g.fillStyle = '#6a8aa0';
        g.fillRect(x + cell * 0.35, y, cell * 0.3, cell);
        continue;
      }
      if (ch === 'V') {
        // вентилацията — пунктир по тръбите
        const k = ventConns(L2_OFF + c, r);
        g.strokeStyle = '#3c5a74';
        g.lineWidth = Math.max(1, cell * 0.16);
        g.setLineDash([cell * 0.22, cell * 0.16]);
        g.beginPath();
        const cx = x + cell / 2;
        const cy = y + cell / 2;
        if (k.N) { g.moveTo(cx, cy); g.lineTo(cx, y); }
        if (k.S) { g.moveTo(cx, cy); g.lineTo(cx, y + cell); }
        if (k.W) { g.moveTo(cx, cy); g.lineTo(x, cy); }
        if (k.E) { g.moveTo(cx, cy); g.lineTo(x + cell, cy); }
        g.stroke();
        g.setLineDash([]);
        continue;
      }
      if (solid(c, r)) continue;
      // стена — към '#' и към тръбите (освен там, където е отворът на тръбата)
      const wallTo = (dc, dr, back) => {
        const ch2 = at(c + dc, r + dr);
        if (ch2 === '#') return true;
        if (ch2 !== 'V') return false;
        return !VENT_OPENINGS.some((o) => o[0] === L2_OFF + c + dc && o[1] === r + dr && o[2] === back);
      };
      g.fillStyle = '#3a3426';
      if (wallTo(0, -1, 'S')) g.fillRect(x, y, cell, t);
      if (wallTo(0, 1, 'N')) g.fillRect(x, y + cell - t, cell, t);
      if (wallTo(-1, 0, 'E')) g.fillRect(x, y, t, cell);
      if (wallTo(1, 0, 'W')) g.fillRect(x + cell - t, y, t, cell);
      if ('DLKBCMY'.includes(ch)) {
        g.fillStyle = '#7a3020';
        if (solid(c, r - 1)) g.fillRect(x + cell / 2 - t / 2, y, t, cell);
        else g.fillRect(x, y + cell / 2 - t / 2, cell, t);
      }
    }
  }
  // отворите на вентилацията — малки квадратчета
  g.fillStyle = '#3c5a74';
  for (const hole of VENT_HOLES) {
    const hx = ox + (hole.x / CELL - L2_OFF) * cell;
    const hy = oy + (hole.z / CELL) * cell;
    g.fillRect(hx - cell * 0.22, hy - cell * 0.22, cell * 0.44, cell * 0.44);
  }
  // имената на стаите
  g.fillStyle = '#3a3426';
  for (const room of MAP_ROOMS) {
    if (room.level !== 2) continue;
    const size = room.c1 - room.c0 < 5 ? 0.42 : 0.55;
    g.font = `bold ${Math.round(cell * size)}px Arial, sans-serif`;
    g.fillText(room.name, ox + ((room.c0 + room.c1 + 1) / 2 - L2_OFF) * cell, oy + ((room.r0 + room.r1 + 1) / 2) * cell);
  }
  // легенда долу
  g.textAlign = 'left';
  g.strokeStyle = '#3c5a74';
  g.lineWidth = Math.max(1, cell * 0.16);
  g.setLineDash([cell * 0.22, cell * 0.16]);
  g.beginPath();
  g.moveTo(ox + cell * 39, oy + cell * 35.4);
  g.lineTo(ox + cell * 41, oy + cell * 35.4);
  g.stroke();
  g.setLineDash([]);
  g.fillStyle = '#2f2a1e';
  g.font = `bold ${Math.round(cell * 0.45)}px Arial, sans-serif`;
  g.fillText('VENTILATION', ox + cell * 41.4, oy + cell * 35.45);
  // войникът е писал с червено
  g.fillStyle = '#b02a1e';
  g.strokeStyle = '#b02a1e';
  g.font = `italic bold ${Math.round(cell * 0.7)}px Georgia, serif`;
  g.textAlign = 'center';
  g.fillText('VENTS = SAFE!', ox + cell * 20, oy + cell * 10.55);
  g.lineWidth = Math.max(1, cell * 0.1);
  g.beginPath();
  g.moveTo(ox + cell * 22.6, oy + cell * 10.6);
  g.lineTo(ox + cell * 25.3, oy + cell * 11.3);
  g.stroke();
  const here = MAP_ROOMS.find((r) => r.id === 'l2stairs');
  const hx = ox + ((here.c0 + here.c1 + 1) / 2 - L2_OFF) * cell;
  const hy = oy + ((here.r0 + here.r1 + 1) / 2) * cell;
  g.beginPath();
  g.arc(hx, hy + cell * 1.0, cell * 0.28, 0, Math.PI * 2);
  g.fill();
  g.font = `bold ${Math.round(cell * 0.42)}px Arial, sans-serif`;
  g.fillText('YOU ARE HERE', hx, hy + cell * 1.7);
}

const mapCanvas = document.createElement('canvas');
mapCanvas.width = 1024;
mapCanvas.height = 820;
drawBaseMap(mapCanvas.getContext('2d'), 1024, 820);
const mapTex = new THREE.CanvasTexture(mapCanvas);
mapTex.colorSpace = THREE.SRGBColorSpace;
mapTex.anisotropy = 4;
const wallMap = new THREE.Mesh(
  new THREE.PlaneGeometry(3.0, 2.4),
  new THREE.MeshLambertMaterial({ map: mapTex })
);
placeOnWall(wallMap, 23, 1, 'S', 1.65);
wallMap.userData.interact = {
  prompt: () => 'Look at map',
  use: () => {
    openMap();
    playPaper(true);
  },
};
rayTargets.push(wallMap);

// ---------- Ключът за генератора — на стената до картата ----------
// Табло за ключове на стената (ключът виси на него)
const keyBoard = new THREE.Group();
keyBoard.add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.03), new THREE.MeshLambertMaterial({ color: 0x5a3f26 })));
for (const hx of [-0.13, 0.13]) {
  const hook = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.06), new THREE.MeshLambertMaterial({ color: 0x777770 }));
  hook.position.set(hx, 0.1, 0.03);
  keyBoard.add(hook);
}
placeOnWall(keyBoard, 23, 1, 'S', 1.52, 2.1);
keyBoard.position.z -= 0.005;
const genKey = makeKeyOnHook();
placeOnWall(genKey, 23, 1, 'S', 1.5, 2.1);
genKey.userData.interact = {
  prompt: () => 'Take generator room key',
  use: () => {
    player.hasGenKey = true;
    removeItem(genKey);
    playKey();
    showToast('GENERATOR ROOM KEY');
    say(VOICE.takeKey);
    if (['light', 'letter', 'office'].includes(player.objective)) setObjective('generator');
  },
};
rayTargets.push(genKey);

// =====================================================
//  СКЛАДЪТ — x 120..132, z 33..48 (вратата е на запад)
// =====================================================
const STORAGE = roomBounds('storage');
for (const sx of [2, 4.5, 7]) {
  place(makeShelf(), STORAGE.x0 + sx, STORAGE.z0 + 0.22, 0);
  place(makeShelf(), STORAGE.x0 + sx, STORAGE.z1 - 0.22, Math.PI);
}
addSolid(STORAGE.x0 + 4.5, STORAGE.z0 + 0.22, 6.2, 0.45);
addSolid(STORAGE.x0 + 4.5, STORAGE.z1 - 0.22, 6.2, 0.45);
// редица рафтове в средата
place(makeShelf(), STORAGE.x0 + 5, STORAGE.z0 + 5, 0);
place(makeShelf(), STORAGE.x0 + 5, STORAGE.z0 + 5.45, Math.PI);
addSolid(STORAGE.x0 + 5, STORAGE.z0 + 5.22, 1.25, 0.9);
place(makeShelf(), STORAGE.x0 + 5, STORAGE.z1 - 5, 0);
place(makeShelf(), STORAGE.x0 + 5, STORAGE.z1 - 4.55, Math.PI);
addSolid(STORAGE.x0 + 5, STORAGE.z1 - 4.78, 1.25, 0.9);

// Работна маса до източната стена
const workbench = place(makeDesk(), STORAGE.x1 - 0.45, STORAGE.z0 + 7, Math.PI / 2);
addSolid(STORAGE.x1 - 0.45, STORAGE.z0 + 7, 0.85, 1.45);

// Сандъци
place(makeCrate(0.7), STORAGE.x1 - 0.5, STORAGE.z0 + 1.3);
place(makeCrate(0.6), STORAGE.x1 - 1.3, STORAGE.z0 + 1.2, 0.3);
const crateTop = place(makeCrate(0.55), STORAGE.x1 - 0.5, STORAGE.z0 + 1.3, 0.5);
crateTop.position.y = 0.7;
addSolid(STORAGE.x1 - 0.9, STORAGE.z0 + 1.25, 1.5, 0.8);
place(makeCrate(0.7), STORAGE.x1 - 0.5, STORAGE.z1 - 1.3, 0.2);
addSolid(STORAGE.x1 - 0.5, STORAGE.z1 - 1.3, 0.8, 0.8);

// Резервният бушон на масата
const fuseItem = makeFuse();
fuseItem.position.set(STORAGE.x1 - 0.5, 0.82, STORAGE.z0 + 6.8);
fuseItem.rotation.y = 0.6;
fuseItem.userData.interact = {
  prompt: () => 'Take spare fuse',
  use: () => {
    player.hasFuse = true;
    removeItem(fuseItem);
    playKey();
    showToast('SPARE FUSE');
    say(VOICE.takeFuse);
    if (player.objective === 'fuse') setObjective('fix');
  },
};

// =====================================================
//  СТАЯТА С ГЕНЕРАТОРА — x 81..105, z 90..105
// =====================================================
const GEN_ROOM = roomBounds('generator');
const GEN_POS = { x: GEN_ROOM.x0 + 12, z: GEN_ROOM.z0 + 7.5 };
const generator = makeGenerator();
generator.group.position.set(GEN_POS.x, 0, GEN_POS.z);
scene.add(generator.group);
rayTargets.push(generator.group);
addSolid(GEN_POS.x, GEN_POS.z, 3.5, 1.7);

// Искрите излизат от таблото
const sparkLight = new VLamp(0x9fd0ff, 0, 6, 2);
sparkLight.position.set(GEN_POS.x - 0.9, 1.1, GEN_POS.z - 0.95);
scene.add(sparkLight);
let sparkTime = 0;   // колко още свети искрата
let genStartTimer = 0; // > 0 докато генераторът "кашля"

generator.group.userData.interact = {
  prompt: () => {
    if (player.genSmashed) return player.genRepaired || genUI.open ? null : 'Repair the generator';
    if (player.powerOn || genStartTimer > 0) return null;
    if (player.fuseInstalled) return 'Start generator';
    if (player.hasFuse) return 'Replace fuse';
    return 'Check generator';
  },
  use: () => {
    if (player.genSmashed) {
      repairGenerator();
      return;
    }
    useGenerator();
  },
};

function useGenerator() {
  if (player.powerOn || genStartTimer > 0 || player.genSmashed) return;

  if (player.fuseInstalled) {
    // Пускаме го
    playLever();
    generator.lever.rotation.x = -0.5;
    playGeneratorStart();
    genStartTimer = 2.2;
    return;
  }

  if (player.hasFuse) {
    // Слагаме новия бушон
    player.hasFuse = false;
    player.fuseInstalled = true;
    playFuseIn();
    showToast('FUSE REPLACED');
    say(VOICE.fuseIn);
    setObjective('start');
    return;
  }

  // Разглеждаме го — не работи
  doSpark(1);
  if (!player.genInspected) {
    player.genInspected = true;
    say(VOICE.broken);
    setObjective('fuse');
  } else {
    showToast('THE FUSE IS BURNED OUT');
  }
}

function doSpark(vol) {
  sparkTime = 0.08 + Math.random() * 0.08;
  playSpark(vol);
}

// Варели, сандъци и рафт в стаята с генератора
place(makeBarrel(), GEN_ROOM.x0 + 1.2, GEN_ROOM.z0 + 1.2);
place(makeBarrel(), GEN_ROOM.x0 + 1.9, GEN_ROOM.z0 + 1.4, 0.5);
place(makeBarrel(), GEN_ROOM.x0 + 1.3, GEN_ROOM.z0 + 2.0, 1);
addSolid(GEN_ROOM.x0 + 1.55, GEN_ROOM.z0 + 1.6, 1.4, 1.5);
place(makeCrate(0.7), GEN_ROOM.x1 - 1.2, GEN_ROOM.z0 + 1.2);
const genCrateTop = place(makeCrate(0.6), GEN_ROOM.x1 - 1.2, GEN_ROOM.z0 + 1.2, 0.4);
genCrateTop.position.y = 0.7;
addSolid(GEN_ROOM.x1 - 1.2, GEN_ROOM.z0 + 1.2, 0.8, 0.8);
place(makeShelf(), GEN_ROOM.x0 + 0.22, GEN_ROOM.z0 + 7, Math.PI / 2);
addSolid(GEN_ROOM.x0 + 0.22, GEN_ROOM.z0 + 7, 0.42, 1.22);
place(makeShelf(), GEN_ROOM.x0 + 0.22, GEN_ROOM.z0 + 8.3, Math.PI / 2);
addSolid(GEN_ROOM.x0 + 0.22, GEN_ROOM.z0 + 8.3, 0.42, 1.22);
place(makeBarrel(), GEN_ROOM.x1 - 1.9, GEN_ROOM.z1 - 1);
addSolid(GEN_ROOM.x1 - 1.9, GEN_ROOM.z1 - 1, 0.7, 0.7);
place(makeBarrel(), GEN_ROOM.x1 - 1, GEN_ROOM.z1 - 1);
addSolid(GEN_ROOM.x1 - 1, GEN_ROOM.z1 - 1, 0.7, 0.7);

// =====================================================
//  БАНЯТА — x 3..24, z 21..30 (вратата е на изток)
// =====================================================
const SHOW = roomBounds('showers');
// плочки по пода и по стените (до 2.2 м)
const showFloor = makeFloorPatch(SHOW.x1 - SHOW.x0, SHOW.z1 - SHOW.z0, 'shower', 1);
showFloor.position.set((SHOW.x0 + SHOW.x1) / 2, 0.01, (SHOW.z0 + SHOW.z1) / 2);
scene.add(showFloor);

function tileWall(w, cx, cz, rotY) {
  const t = makeWallPatch(w, 2.2, 'wallTile', 1);
  t.position.x = cx;
  t.position.z = cz;
  t.rotation.y = rotY;
  scene.add(t);
}
const SHOW_W = SHOW.x1 - SHOW.x0;
const SHOW_D = SHOW.z1 - SHOW.z0;
tileWall(SHOW_W, SHOW.x0 + SHOW_W / 2, SHOW.z0 + 0.01, 0);            // север
tileWall(SHOW_W, SHOW.x0 + SHOW_W / 2, SHOW.z1 - 0.01, Math.PI);      // юг
tileWall(SHOW_D, SHOW.x0 + 0.01, SHOW.z0 + SHOW_D / 2, Math.PI / 2);  // запад
// изток — без мястото на вратата (квадратчето по средата)
tileWall(CELL, SHOW.x1 - 0.01, SHOW.z0 + CELL / 2, -Math.PI / 2);
tileWall(CELL, SHOW.x1 - 0.01, SHOW.z1 - CELL / 2, -Math.PI / 2);

// 6 душ-кабини на северната стена
for (let i = 0; i <= 6; i++) {
  const px = SHOW.x0 + 2 + i * 2;
  place(makePartition(1.4, 2), px, SHOW.z0 + 0.7);
  addSolid(px, SHOW.z0 + 0.7, 0.1, 1.4);
  if (i < 6) place(makeShowerHead(), px + 1, SHOW.z0);
}

// мивки и огледала на южната стена — едното е надраскано
for (let i = 0; i < 5; i++) {
  const sx = SHOW.x0 + 5 + i * 2;
  place(makeSink(), sx, SHOW.z1, Math.PI);
  const mirror = makeMirror(i === 2 ? "IT'S IN\nTHE WALLS" : '');
  mirror.position.set(sx, 1.55, SHOW.z1 - 0.02);
  mirror.rotation.y = Math.PI;
  scene.add(mirror);
}
addSolid(SHOW.x0 + 9, SHOW.z1 - 0.25, 9, 0.5);

// пейки в средата, дрехи на едната
for (const bx of [SHOW.x0 + 6, SHOW.x0 + 12]) {
  place(makeBench(2.6), bx, SHOW.z0 + 4.5);
  addSolid(bx, SHOW.z0 + 4.5, 2.6, 0.4);
}
const towel = place(makeClothes(), SHOW.x0 + 12.3, SHOW.z0 + 4.5, 0.4);
towel.position.y = 0.47;

place(makeBucket(), SHOW.x0 + 0.6, SHOW.z1 - 1.2, 0.3);
addSolid(SHOW.x0 + 0.6, SHOW.z1 - 1.2, 0.4, 0.4);
// локви (водата още тече)
for (const [px, pz, w, d] of [
  [SHOW.x0 + 7, SHOW.z0 + 2.2, 3, 1.6],
  [SHOW.x0 + 15, SHOW.z0 + 5.6, 2.2, 1.3],
  [SHOW.x0 + 19, SHOW.z0 + 4.4, 1.4, 0.9],
]) {
  const puddle = makePuddle(w, d);
  puddle.position.x = px;
  puddle.position.z = pz;
  scene.add(puddle);
}

// Повредена лампа — когато пуснеш тока, тя само премигва
const brokenLights = [];
{
  const light = new VLamp(0xdde6ff, 0, 12, 2);
  light.position.set(SHOW.x0 + 10, WALL_H - 0.3, SHOW.z0 + 4.5);
  scene.add(light);
  brokenLights.push({ light, power: 5, on: false, timer: 0 });
}
// Откъде капе вода (втората кабина)
const DRIPS = [{ x: SHOW.x0 + 5, z: SHOW.z0 + 0.8 }]; // откъде капе вода (в мазето има още)
let dripTimer = 1;

// =====================================================
//  КАЗАРМА 2 — двуетажни легла, игра на карти (x 3..24, z 33..48)
// =====================================================
const B2 = roomBounds('b2');
for (const bx of [B2.x0 + 2.5, B2.x0 + 7, B2.x0 + 11.5, B2.x0 + 16]) {
  place(makeBunkBed(), bx, B2.z0 + 1.05, 0);
  addSolid(bx, B2.z0 + 1.05, 1.1, 2.0);
  place(makeFootlocker(), bx, B2.z0 + 2.35);
  addSolid(bx, B2.z0 + 2.35, 0.8, 0.45);

  place(makeBunkBed(), bx, B2.z1 - 1.05, Math.PI);
  addSolid(bx, B2.z1 - 1.05, 1.1, 2.0);
  place(makeFootlocker(), bx, B2.z1 - 2.35);
  addSolid(bx, B2.z1 - 2.35, 0.8, 0.45);
}
// шкафчетата са на западната стена
for (let i = 0; i < 8; i++) {
  placeLocker(B2.x0 + 0.3, B2.z0 + 4.2 + i * 0.85, Math.PI / 2);
}
addSolid(B2.x0 + 0.3, B2.z0 + 4.2 + 3.5 * 0.85, 0.5, 8 * 0.85);

// масата с картите — играта е прекъсната по средата
const CARD_T = { x: B2.x0 + 11, z: B2.z0 + 7.5 };
place(makeLongTable(2), CARD_T.x, CARD_T.z);
addSolid(CARD_T.x, CARD_T.z, 2, 0.9);
place(makeCards(), CARD_T.x - 0.2, CARD_T.z).position.y = 0.78;
place(makeRadio(), CARD_T.x + 0.7, CARD_T.z - 0.2, -0.3).position.y = 0.775;
place(makeChair(), CARD_T.x - 0.5, CARD_T.z - 0.75, 0);
place(makeChair(), CARD_T.x + 0.5, CARD_T.z + 0.75, Math.PI);
place(makeChair(), CARD_T.x - 0.5, CARD_T.z + 0.8, Math.PI + 0.4);
addSolid(CARD_T.x - 0.5, CARD_T.z - 0.75, 0.45, 0.45);
addSolid(CARD_T.x, CARD_T.z + 0.78, 1.5, 0.5);
const b2Chair = place(makeChair(), CARD_T.x + 1.4, CARD_T.z - 1.2, -0.8); // съборен стол
b2Chair.rotation.z = Math.PI / 2;
b2Chair.position.y = 0.22;
addSolid(CARD_T.x + 1.4, CARD_T.z - 1.2, 0.7, 0.7);

// разхвърляни дрехи
for (const [cx, cz, r] of [
  [B2.x0 + 4.5, B2.z0 + 4.3, 0.3],
  [B2.x0 + 14, B2.z0 + 10.5, 2.1],
  [B2.x0 + 8.5, B2.z0 + 9.2, 4],
]) {
  place(makeClothes(), cx, cz, r);
}
// бюро в ъгъла до вратата — в чекмеджето е резервният ключ за лабораторията
const b2Desk = place(makeDesk(), B2.x1 - 1.2, B2.z1 - 3.2, Math.PI / 2);
addSolid(B2.x1 - 1.2, B2.z1 - 3.2, 0.8, 1.4);
const b2Drawer = new THREE.Group();
b2Drawer.add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.5), new THREE.MeshLambertMaterial({ color: 0x5a3f26 })));
b2Drawer.position.set(0.45, 0.6, -0.1);
b2Desk.add(b2Drawer);
const labKey = makeSmallKey('LAB', '#7a2a1a');
labKey.position.set(0, 0.062, 0);
labKey.rotation.y = 0.5;
b2Drawer.add(labKey);
for (let i = 0; i < 3; i++) {
  const p = makeLoosePaper();
  p.position.set(B2.x0 + 6 + Math.random() * 10, 0.005 + i * 0.0005, B2.z0 + 4 + Math.random() * 6);
  scene.add(p);
}

// =====================================================
//  КАЗАРМА 3 — тук са се барикадирали (x 3..24, z 51..66)
// =====================================================
const B3 = roomBounds('b3');
// барикадата до вратата — бутната навътре (нещо е влязло)
const b3Desk = place(makeDesk(), B3.x1 - 1.6, B3.z0 + 5.4, 0.5);
b3Desk.rotation.z = Math.PI / 2;
b3Desk.position.y = 0.7;
addSolid(B3.x1 - 1.9, B3.z0 + 5.4, 1.0, 1.4);
place(makeBed(true), B3.x1 - 2.5, B3.z0 + 10.2, 1.2);
addSolid(B3.x1 - 2.5, B3.z0 + 10.2, 2.0, 1.6);
const b3Flipped = place(makeBed(false), B3.x1 - 4.6, B3.z0 + 7.6, 0.25);
b3Flipped.rotation.z = Math.PI;
b3Flipped.position.y = 0.9;
addSolid(B3.x1 - 4.6, B3.z0 + 7.6, 1.3, 2.2);

// леглата по стените — едни наред, други разбутани
place(makeBed(true), B3.x0 + 2.6, B3.z0 + 1.05, 0);
addSolid(B3.x0 + 2.6, B3.z0 + 1.05, 1.0, 2.0);
place(makeBed(true), B3.x0 + 7.9, B3.z0 + 1.3, 0.35);
addSolid(B3.x0 + 7.9, B3.z0 + 1.3, 1.6, 2.2);
const b3Up = place(makeBed(false), B3.x0 + 13.1, B3.z0 + 1.05, 0);
b3Up.rotation.z = Math.PI;
b3Up.position.y = 0.9;
addSolid(B3.x0 + 13.1, B3.z0 + 1.05, 1.0, 2.0);
place(makeBed(true), B3.x0 + 7.9, B3.z1 - 1.05, Math.PI);
addSolid(B3.x0 + 7.9, B3.z1 - 1.05, 1.0, 2.0);
place(makeBed(false), B3.x0 + 13.1, B3.z1 - 1.4, Math.PI - 0.5);
addSolid(B3.x0 + 13.1, B3.z1 - 1.4, 1.8, 2.2);

// матраци по пода
for (const [mx, mz, r] of [
  [B3.x0 + 10.5, B3.z0 + 6.5, 1.3],
  [B3.x0 + 6, B3.z0 + 8.8, 0.2],
  [B3.x0 + 1.2, B3.z1 - 2.2, 0.05],
]) {
  place(makeMattress(), mx, mz, r);
}
// съборени шкафчета
for (const [lx, lz, r] of [[B3.x0 + 4.5, B3.z0 + 4.8, 0.3], [B3.x0 + 16.5, B3.z1 - 4.2, -0.9]]) {
  const l = makeLocker();
  l.rotation.set(0, r, Math.PI / 2);
  l.position.set(lx, 0.4, lz);
  scene.add(l);
  addSolid(lx, lz, 1.9, 1.9);
}
place(makeFootlocker(), B3.x0 + 1.8, B3.z1 - 4.2, 0.2);
addSolid(B3.x0 + 1.8, B3.z1 - 4.2, 0.8, 0.5);

// следи от нокти по стените и високо — до вентилацията
for (const [x, y, z, rotY] of [
  [B3.x0 + 5, 1.2, B3.z0 + 0.03, 0],
  [B3.x0 + 10.5, 2.3, B3.z0 + 0.03, 0],
  [B3.x0 + 0.03, 1.6, B3.z0 + 7, Math.PI / 2],
  [B3.x0 + 0.03, 2.4, B3.z0 + 10.5, Math.PI / 2],
  [B3.x0 + 17, 0.9, B3.z1 - 0.03, Math.PI],
  [B3.x0 + 3.5, 2.5, B3.z1 - 0.03, Math.PI],
]) {
  const sc = makeScratches();
  sc.position.set(x, y, z);
  sc.rotation.y = rotY;
  scene.add(sc);
}
// решетка на вентилацията — изкривена
const vent = new THREE.Mesh(
  new THREE.BoxGeometry(0.9, 0.5, 0.06),
  new THREE.MeshLambertMaterial({ color: 0x2a2a26 })
);
vent.position.set(B3.x0 + 3.5, 2.55, B3.z1 - 0.06);
vent.rotation.z = 0.2;
scene.add(vent);

// бележката на Христов — на матрака в ъгъла
const b3Note = makeLetter();
b3Note.position.set(B3.x0 + 1.3, 0.145, B3.z1 - 2.4);
b3Note.rotation.z = 0.6;
b3Note.userData.interact = {
  prompt: () => 'Read note',
  use: () => {
    openNote(NOTE_B3);
    playPaper(true);
  },
};
scene.add(b3Note);
rayTargets.push(b3Note);
for (let i = 0; i < 5; i++) {
  const p = makeLoosePaper();
  p.position.set(B3.x0 + 3 + Math.random() * 14, 0.005 + i * 0.0005, B3.z0 + 3 + Math.random() * 9);
  scene.add(p);
}

// =====================================================
//  СТОЛОВАТА — x 36..48, z 6..24 (вратата е на запад)
// =====================================================
const CANT = roomBounds('canteen');
const cantFloor = makeFloorPatch(CANT.x1 - CANT.x0, CANT.z1 - CANT.z0, 'lino', 1.5);
cantFloor.position.set((CANT.x0 + CANT.x1) / 2, 0.01, (CANT.z0 + CANT.z1) / 2);
scene.add(cantFloor);

// тезгяхът за храна, а зад него — кухнята
const COUNTER_Z = CANT.z0 + 4;
place(makeCounter(9), CANT.x0 + 5.5, COUNTER_Z);
addSolid(CANT.x0 + 5.5, COUNTER_Z, 9.1, 0.8);
place(makeStove(), CANT.x0 + 3, CANT.z0 + 0.45);
addSolid(CANT.x0 + 3, CANT.z0 + 0.45, 1.4, 0.8);
place(makeStove(), CANT.x0 + 5, CANT.z0 + 0.45);
addSolid(CANT.x0 + 5, CANT.z0 + 0.45, 1.4, 0.8);
place(makeShelf(), CANT.x0 + 8, CANT.z0 + 0.22, 0);
addSolid(CANT.x0 + 8, CANT.z0 + 0.22, 1.25, 0.45);
place(makeCrate(0.6), CANT.x1 - 0.5, CANT.z0 + 0.6, 0.2);
place(makeCrate(0.6), CANT.x1 - 0.5, CANT.z0 + 1.4, -0.1);
addSolid(CANT.x1 - 0.5, CANT.z0 + 1, 0.8, 1.6);
// тенджера на земята
const pot = new THREE.Mesh(
  new THREE.CylinderGeometry(0.25, 0.25, 0.35, 12),
  new THREE.MeshLambertMaterial({ color: 0x6a6a64 })
);
pot.rotation.z = Math.PI / 2;
pot.position.set(CANT.x0 + 6.5, 0.25, CANT.z0 + 2.2);
scene.add(pot);

// менюто на черна дъска
const board = makeChalkboard(['MENU  14.XI.86', 'BREAKFAST: KASHA', 'LUNCH: BEAN SOUP', 'DINNER: ---']);
board.position.set(CANT.x0 + 6, 1.9, CANT.z0 + 0.02);
scene.add(board);

// две дълги маси с пейки
const CANT_TABLES = [CANT.x0 + 3.5, CANT.x0 + 8.5];
CANT_TABLES.forEach((tx, i) => {
  const tz = CANT.z0 + 12;
  place(makeLongTable(6), tx, tz, Math.PI / 2);
  place(makeBench(6), tx - 0.8, tz, Math.PI / 2);
  if (i === 0) {
    place(makeBench(6), tx + 0.8, tz, Math.PI / 2);
    addSolid(tx, tz, 2.0, 6);
  } else {
    // съборената пейка
    const fallen = place(makeBench(6), tx + 1.3, tz + 0.4, Math.PI / 2 + 0.15);
    // ПОПРАВКА: преди се въртеше около Z и пейката стоеше права нагоре във въздуха.
    // Сега е катурната на една страна — седалката е отвесна, краката стърчат встрани.
    fallen.rotation.order = 'YXZ';
    fallen.rotation.x = Math.PI / 2;
    fallen.position.y = 0.175;
    addSolid(tx - 0.2, tz, 1.4, 6);
    addSolid(tx + 1.3, tz + 0.4, 0.7, 6);
  }
  // табли с храна
  for (let k = 0; k < 4; k++) {
    const tr = place(makeTray(), tx + (Math.random() - 0.5) * 0.4, tz - 2.2 + k * 1.4, Math.random());
    tr.position.y = 0.775;
  }
});
// разпилени табли по пода
for (const [x, z, r] of [[CANT.x0 + 6, CANT.z0 + 8, 0.4], [CANT.x0 + 1.5, CANT.z0 + 16.5, 2], [CANT.x0 + 10.6, CANT.z0 + 15, 1]]) {
  const tr = place(makeTray(), x, z, r);
  tr.position.y = 0.012; // над балатума
}
for (let i = 0; i < 4; i++) {
  const p = makeLoosePaper();
  p.position.set(CANT.x0 + 1 + Math.random() * 10, 0.015 + i * 0.0005, CANT.z0 + 6 + Math.random() * 11);
  scene.add(p);
}

// =====================================================
//  ЕТАП 8 — помощни неща за вратите
// =====================================================
function doorAt(col, row) {
  const { x, z } = cellCenter(col, row);
  return doors.find((d) => d.cellX === x && d.cellZ === z);
}
const COMMAND_DOOR = doorAt(27, 11);
const RADIO_DOOR = doorAt(32, 8);
const STAIRS_DOOR = doorAt(39, 20);

// Риташ заключената врата на командния център — на втория път поддава
function kickDoor(door) {
  if (kickAnim.t >= 0) return; // кракът още не се е прибрал
  kickAnim.t = 0;
  const fromX = player.x;
  const fromZ = player.z;
  // ударът е, когато кракът стигне вратата
  later(() => {
    door.kicks++;
    landDip = 0.12; // камерата "подскача" от удара
    camShake = Math.max(camShake, 0.2);
    if (door.kicks < 2) {
      playKick(false);
      door.shake = 0.35;
      showToast('IT GIVES A LITTLE...');
      say(VOICE.jammed);
    } else {
      playKick(true);
      breakDoor(door, fromX, fromZ);
      sayLater(VOICE.doorBroke, 1.0);
    }
  }, KICK_HIT);
}

// ---------- Кракът на Василев (вижда се, когато риташ) ----------
const KICK_TIME = 0.55;
const KICK_HIT = 0.16;
const kickAnim = { t: -1 };
const kickLeg = new THREE.Group();
{
  const pants = new THREE.MeshLambertMaterial({ color: 0x3f4630 });
  const boot = new THREE.MeshLambertMaterial({ color: 0x1a1814 });
  const leg = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.17, 0.75), pants);
  leg.position.z = -0.375;
  kickLeg.add(leg);
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.24, 0.3), boot);
  b.position.set(0, 0.02, -0.82);
  kickLeg.add(b);
  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.32), boot);
  sole.position.set(0, -0.12, -0.83);
  kickLeg.add(sole);
}
kickLeg.visible = false;
kickLeg.userData.dynamic = true; // да не се "слепва" с мебелите
camera.add(kickLeg);

function updateKickLeg(dt) {
  if (kickAnim.t < 0) return;
  kickAnim.t += dt;
  const t = kickAnim.t;
  // 0 -> KICK_HIT: кракът излита напред; после се прибира
  let out;
  if (t < KICK_HIT) out = t / KICK_HIT;
  else if (t < KICK_HIT + 0.08) out = 1;
  else out = Math.max(0, 1 - (t - KICK_HIT - 0.08) / (KICK_TIME - KICK_HIT - 0.08));
  const e = out * out * (3 - 2 * out);
  kickLeg.visible = true;
  kickLeg.position.set(0.14, -1.1 + e * 0.5, -0.05 - e * 0.35);
  kickLeg.rotation.set(0.15 + e * 0.25, -0.12, 0);
  if (t >= KICK_TIME) {
    kickAnim.t = -1;
    kickLeg.visible = false;
  }
}

// Счупена врата — изкъртва се и ПАДА на пода (в посока обратна на този, който я счупи)
function breakDoor(door, fromX, fromZ, instant = false) {
  if (door.broken) return;
  door.broken = true;
  door.isOpen = true;
  door.angle = Math.PI / 2; // вече не спира никого
  door.pivot.rotation.y = 0;
  // накъде пада
  let axis;
  let sign;
  if (door.wallsNorthSouth) {
    axis = 'x';
    sign = door.cellX - fromX >= 0 ? 1 : -1;
  } else {
    axis = 'z';
    sign = door.cellZ - fromZ >= 0 ? 1 : -1;
  }
  // вратата вече се върти около долния си ръб
  const g = new THREE.Group();
  g.position.set(door.cellX, 0.05, door.cellZ);
  door.pivot.remove(door.panel);
  door.panel.position.set(0, door.doorH / 2, 0);
  door.panel.rotation.set(0, door.wallsNorthSouth ? 0 : Math.PI / 2, 0);
  g.add(door.panel);
  scene.add(g);
  door.fall = { g, axis, sign, theta: 0, omega: 2.4, bounces: 0, done: false };
  if (instant) {
    door.fall.theta = Math.PI / 2;
    door.fall.done = true;
  }
  applyFall(door.fall);
}

function applyFall(f) {
  if (f.axis === 'z') f.g.rotation.set(f.sign * f.theta, 0, 0);
  else f.g.rotation.set(0, 0, -f.sign * f.theta);
}

// Вратата пада като дъска: колкото повече се наклони, толкова по-бързо
function updateFallingDoor(door, dt) {
  const f = door.fall;
  if (!f || f.done) return;
  f.omega += ((3 * 9.8) / (2 * door.doorH)) * Math.sin(Math.max(0.05, f.theta)) * dt;
  f.theta += f.omega * dt;
  if (f.theta >= Math.PI / 2) {
    f.theta = Math.PI / 2;
    if (f.bounces === 0) {
      // удря пода!
      const d = Math.hypot(player.x - door.cellX, player.z - door.cellZ);
      playDoorSlam(Math.max(0.25, 1 - d / 40), panTo(door.cellX, door.cellZ) * 0.6);
      if (d < 8) camShake = Math.max(camShake, 0.25);
    }
    if (f.omega > 1.5 && f.bounces < 2) {
      f.omega = -f.omega * 0.22; // малко отскача
      f.bounces++;
    } else {
      f.done = true;
    }
  }
  applyFall(f);
}

// Вратата обратно на мястото си (нова игра / зареждане)
function unbreakDoor(door) {
  if (door.fall) {
    door.fall.g.remove(door.panel);
    scene.remove(door.fall.g);
    door.fall = null;
  }
  if (door.panel.parent !== door.pivot) {
    door.pivot.add(door.panel);
  }
  door.panel.position.copy(door.panelPos);
  door.panel.rotation.set(0, door.panelRotY, 0);
}

// Екрани с шум (монитори в командния център)
const noiseCanvas = document.createElement('canvas');
noiseCanvas.width = 48;
noiseCanvas.height = 36;
const noiseCtx = noiseCanvas.getContext('2d');
const noiseTex = new THREE.CanvasTexture(noiseCanvas);
noiseTex.magFilter = THREE.NearestFilter;
noiseTex.minFilter = THREE.NearestFilter;
const screenMat = new THREE.MeshBasicMaterial({ map: noiseTex, color: 0x111111 });
let noiseTimer = 0;
function drawScreenNoise() {
  const img = noiseCtx.createImageData(48, 36);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 60 + Math.random() * 140;
    img.data[i] = v * 0.85;
    img.data[i + 1] = v;
    img.data[i + 2] = v * 0.9;
    img.data[i + 3] = 255;
  }
  noiseCtx.putImageData(img, 0, 0);
  // хоризонтална ивица, която "тече"
  noiseCtx.fillStyle = 'rgba(255,255,255,0.25)';
  noiseCtx.fillRect(0, Math.floor(Math.random() * 36), 48, 3);
  noiseTex.needsUpdate = true;
}
drawScreenNoise();

// =====================================================
//  КОМАНДНИЯТ ЦЕНТЪР — x 60..108, z 36..72 (вратата е на север)
// =====================================================
const CMD = roomBounds('command');
const CMD_CX = (CMD.x0 + CMD.x1) / 2; // 84 — срещу вратата

// Стената с мониторите (на юг)
const monRack = new THREE.Mesh(
  new THREE.BoxGeometry(5, 2.6, 0.6),
  new THREE.MeshLambertMaterial({ color: 0x3a3e3a })
);
monRack.position.set(CMD_CX, 1.3, CMD.z1 - 0.3);
scene.add(monRack);
addSolid(CMD_CX, CMD.z1 - 0.3, 5, 0.6);
for (let row = 0; row < 3; row++) {
  for (let i = -2; i <= 2; i++) {
    const broken = (row === 1 && i === 2) || (row === 2 && i === -1);
    const crt = makeCRT(broken ? null : screenMat, 0.75);
    crt.position.set(CMD_CX + i * 0.92, 0.25 + row * 0.8, CMD.z1 - 0.62);
    crt.rotation.y = Math.PI;
    scene.add(crt);
  }
}

// Пултът на охраната — тук гледаш камерите
const SEC_DESK = { x: CMD_CX, z: CMD.z1 - 2.1 };
const secConsole = place(makeConsole(screenMat), SEC_DESK.x, SEC_DESK.z, Math.PI);
addSolid(SEC_DESK.x, SEC_DESK.z, 1.6, 0.85);
place(makeChair(), SEC_DESK.x, SEC_DESK.z - 0.9, 0);
secConsole.userData.interact = {
  prompt: () => {
    if (viewingCams) return null;
    return player.powerOn ? 'Use security cameras' : 'Security cameras (no power)';
  },
  use: () => {
    if (!player.powerOn) {
      playLocked();
      showToast('NO POWER');
      say(VOICE.noPower);
      return;
    }
    enterCams();
  },
};

// Дневникът на дежурния — на малкото бюро до пулта
place(makeDesk(), SEC_DESK.x + 2.2, SEC_DESK.z, Math.PI);
addSolid(SEC_DESK.x + 2.2, SEC_DESK.z, 1.4, 0.8);
const dutyLog = makeLetter();
dutyLog.position.set(SEC_DESK.x + 2.0, 0.79, SEC_DESK.z - 0.05);
dutyLog.rotation.z = 0.2;
dutyLog.userData.interact = {
  prompt: () => 'Read duty log',
  use: () => {
    openNote(NOTE_LOG);
    playPaper(true);
    if (!player.logRead) {
      player.logRead = true;
      sayLater(VOICE.readLog, 0.4);
    }
  },
};
scene.add(dutyLog);
rayTargets.push(dutyLog);

// Редици пултове на операторите (гледат към мониторите)
let consoleN = 0;
for (const cz of [CMD.z0 + 9, CMD.z0 + 15, CMD.z0 + 21]) {
  for (const cx of [CMD.x0 + 8, CMD.x0 + 14, CMD.x0 + 20, CMD.x1 - 20, CMD.x1 - 14, CMD.x1 - 8]) {
    consoleN++;
    place(makeConsole(consoleN % 5 === 0 ? null : screenMat), cx, cz, Math.PI);
    addSolid(cx, cz, 1.6, 0.85);
    // столовете — някои са съборени или избутани
    if (consoleN % 4 === 1) {
      const ch = place(makeChair(), cx + 0.5, cz - 1.4, 0.4 + consoleN);
      ch.rotation.z = Math.PI / 2;
      ch.position.y = 0.22;
      addSolid(cx + 0.5, cz - 1.4, 0.7, 0.7);
    } else {
      place(makeChair(), cx - 0.2, cz - 0.95, (consoleN % 3) * 0.4 - 0.4);
      addSolid(cx - 0.2, cz - 0.95, 0.5, 0.5);
    }
  }
}

// Масата с картата на базата
place(makeMapTable(mapTex), CMD.x0 + 9, CMD.z1 - 7);
addSolid(CMD.x0 + 9, CMD.z1 - 7, 3, 2);

// Телетайп на бюро до западната стена
place(makeDesk(), CMD.x0 + 0.45, CMD.z0 + 6, Math.PI / 2);
addSolid(CMD.x0 + 0.45, CMD.z0 + 6, 0.85, 1.45);
place(makeTeletype(), CMD.x0 + 0.5, CMD.z0 + 6, Math.PI / 2).position.y = 0.785;

// Шкафове и рафтове по стените
for (let i = 0; i < 4; i++) {
  place(makeFilingCabinet(), CMD.x0 + 0.32, CMD.z0 + 12 + i * 0.6, Math.PI / 2);
}
addSolid(CMD.x0 + 0.32, CMD.z0 + 12.9, 0.62, 2.4);
for (const sz of [CMD.z0 + 8, CMD.z0 + 9.3, CMD.z0 + 22]) {
  place(makeShelf(), CMD.x1 - 0.22, sz, -Math.PI / 2);
  addSolid(CMD.x1 - 0.22, sz, 0.42, 1.22);
}

// Часовникът — спрял в 01:40, когато спря токът
const cmdClock = makeClock();
cmdClock.position.set(CMD_CX - 4, 2.3, CMD.z0 + 0.03);
scene.add(cmdClock);

// Вентилацията на източната стена — решетката е изкъртена и лежи на пода
const ventHole = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.6), new THREE.MeshBasicMaterial({ color: 0x000000 }));
ventHole.position.set(CMD.x1 - 0.03, 2.5, CMD.z0 + 15);
ventHole.rotation.y = -Math.PI / 2;
scene.add(ventHole);
const ventGrate = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.05, 0.6), new THREE.MeshLambertMaterial({ color: 0x2a2a26 }));
ventGrate.position.set(CMD.x1 - 1.4, 0.03, CMD.z0 + 15.6);
ventGrate.rotation.y = 0.5;
scene.add(ventGrate);
for (const [y, dz] of [[2.0, -0.8], [1.3, 0.4]]) {
  const sc = makeScratches();
  sc.position.set(CMD.x1 - 0.03, y, CMD.z0 + 15 + dz);
  sc.rotation.y = -Math.PI / 2;
  scene.add(sc);
}
const ventBlood = makePuddle(1.4, 0.9, 0x3a0a08);
ventBlood.position.set(CMD.x1 - 1.0, 0.02, CMD.z0 + 15);
scene.add(ventBlood);

for (let i = 0; i < 18; i++) {
  const p = makeLoosePaper();
  p.position.set(CMD.x0 + 3 + Math.random() * 42, 0.005 + i * 0.0005, CMD.z0 + 3 + Math.random() * 28);
  scene.add(p);
}

// =====================================================
//  РАДИО СТАЯТА — x 87..111, z 6..24 (вратата е на юг)
// =====================================================
const RADIO = roomBounds('radio');
const RADIO_POS = { x: (RADIO.x0 + RADIO.x1) / 2, z: RADIO.z0 + 0.45 };
const radioStation = makeRadioStation();
place(radioStation.group, RADIO_POS.x, RADIO_POS.z);
addSolid(RADIO_POS.x, RADIO_POS.z, 2.6, 0.9);
place(makeChair(), RADIO_POS.x - 0.1, RADIO_POS.z + 0.95, Math.PI);
radioStation.group.userData.interact = {
  prompt: () => {
    if (player.m2Dead) return player.finalCall ? null : player.powerOn ? 'Call for help' : 'Radio (no power)';
    if (player.radioUsed) return null;
    return player.powerOn ? 'Use radio' : 'Radio (no power)';
  },
  use: () => {
    if (!player.powerOn) {
      showToast('NO POWER');
      return;
    }
    if (player.m2Dead) {
      if (!player.finalCall) startFinalCall();
      return;
    }
    if (player.radioUsed) return;
    startRadioCall();
  },
};
placeOnWall(makeSign(['FREQUENCIES', 'CENTRAL  —  4.625', 'RESERVE  —  6.810'], 1.4), 33, 1, 'S', 2.3);

// Бюра с апаратура отстрани
for (const dx of [-6, 6]) {
  place(makeDesk(), RADIO_POS.x + dx, RADIO.z0 + 0.45);
  addSolid(RADIO_POS.x + dx, RADIO.z0 + 0.45, 1.4, 0.8);
  place(makeRadio(), RADIO_POS.x + dx + 0.2, RADIO.z0 + 0.4).position.y = 0.785;
}
place(makeDesk(), RADIO.x0 + 0.45, RADIO.z0 + 8, Math.PI / 2);
addSolid(RADIO.x0 + 0.45, RADIO.z0 + 8, 0.85, 1.45);
place(makeTeletype(), RADIO.x0 + 0.5, RADIO.z0 + 8, Math.PI / 2).position.y = 0.785;
for (let i = 0; i < 3; i++) {
  place(makeFilingCabinet(), RADIO.x1 - 0.32, RADIO.z0 + 3 + i * 0.6, -Math.PI / 2);
}
addSolid(RADIO.x1 - 0.32, RADIO.z0 + 3.6, 0.62, 1.8);
// кабели по пода
for (let i = 0; i < 4; i++) {
  const cable = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 3 + Math.random() * 3), new THREE.MeshLambertMaterial({ color: 0x151515 }));
  cable.position.set(RADIO_POS.x - 2 + i * 1.3, 0.015, RADIO.z0 + 3);
  cable.rotation.y = (Math.random() - 0.5) * 0.8;
  scene.add(cable);
}
// радистът не е избягал...
makeSearchable(place(makeCorpse(), RADIO.x1 - 3, RADIO.z1 - 3, 2.2), () => 'DOG TAGS — PVT. S. ATANASOV, RADIO OPERATOR');
const radioBlood = makePuddle(2.2, 1.5, 0x3a0a08);
radioBlood.position.set(RADIO.x1 - 3.2, 0.02, RADIO.z1 - 3.4);
scene.add(radioBlood);
const radioChair = place(makeChair(), RADIO.x1 - 5, RADIO.z1 - 4.5, 1);
radioChair.rotation.z = Math.PI / 2;
radioChair.position.y = 0.22;
for (let i = 0; i < 6; i++) {
  const p = makeLoosePaper();
  p.position.set(RADIO.x0 + 3 + Math.random() * 18, 0.005 + i * 0.0005, RADIO.z0 + 3 + Math.random() * 12);
  scene.add(p);
}

// =====================================================
//  СТЪЛБИТЕ КЪМ НИВО 2 — x 120..132, z 54..69 (вратата е на запад)
// =====================================================
const STAIRS = roomBounds('stairs');
const HOLE = { x0: STAIRS.x1 - 4, x1: STAIRS.x1 - 0.5, z0: STAIRS.z0 + 3.5, z1: STAIRS.z0 + 10 };
const holeW = HOLE.x1 - HOLE.x0;
const holeD = HOLE.z1 - HOLE.z0;
const stairHole = new THREE.Mesh(new THREE.PlaneGeometry(holeW, holeD), new THREE.MeshBasicMaterial({ color: 0x000000 }));
stairHole.rotation.x = -Math.PI / 2;
stairHole.position.set((HOLE.x0 + HOLE.x1) / 2, 0.015, (HOLE.z0 + HOLE.z1) / 2);
scene.add(stairHole);
// първите стъпала, които изчезват в тъмното
for (let i = 0; i < 5; i++) {
  const v = 0.22 - i * 0.045;
  const step = new THREE.Mesh(
    new THREE.PlaneGeometry(holeW - 0.2, 0.3),
    new THREE.MeshLambertMaterial({ color: new THREE.Color(v, v, v * 0.95) })
  );
  step.rotation.x = -Math.PI / 2;
  step.position.set((HOLE.x0 + HOLE.x1) / 2, 0.02, HOLE.z0 + 0.2 + i * 0.45);
  scene.add(step);
}
stairHole.userData.interact = {
  prompt: () => 'Go down to Level 2',
  use: () => {
    // долу можеш да слезеш чак след като си видял чудовището при генератора
    if (!player.sawMonster) {
      say(VOICE.stairsDown);
      return;
    }
    goToLevel(2);
  },
};
rayTargets.push(stairHole);
addSolid((HOLE.x0 + HOLE.x1) / 2, (HOLE.z0 + HOLE.z1) / 2, holeW, holeD);
const railW = place(makeRailing(holeD), HOLE.x0 - 0.05, (HOLE.z0 + HOLE.z1) / 2, Math.PI / 2);
const railS = place(makeRailing(holeW), (HOLE.x0 + HOLE.x1) / 2, HOLE.z1 + 0.05);
placeOnWall(makeSign(['LEVEL 2  ↓', 'AUTHORIZED PERSONNEL ONLY'], 1.6), 44, 19, 'W', 2.1);
place(makeDesk(), STAIRS.x0 + 1.5, STAIRS.z1 - 0.45);
addSolid(STAIRS.x0 + 1.5, STAIRS.z1 - 0.45, 1.4, 0.8);
place(makeBarrel(), STAIRS.x0 + 0.6, STAIRS.z0 + 0.6);
addSolid(STAIRS.x0 + 0.6, STAIRS.z0 + 0.6, 0.7, 0.7);
// следа от чудовището — появява се, когато разбие вратата
const stairsTrail = new THREE.Group();
for (let i = 0; i < 6; i++) {
  const t = i / 5;
  const pd = makePuddle(0.6 + Math.random() * 0.5, 0.4 + Math.random() * 0.3, 0x2a0806);
  pd.position.set(HOLE.x0 - 0.8 - t * (HOLE.x0 - STAIRS.x0 - 1.5), 0.021, HOLE.z0 + 1 + t * 3.5);
  stairsTrail.add(pd);
}
stairsTrail.visible = false;
scene.add(stairsTrail);

// =====================================================
//  ЧУДОВИЩЕТО — до генератора (засега само стои)
// =====================================================
const monster = makeMonster();
const MONSTER_POS = { x: GEN_POS.x + 3.4, z: GEN_POS.z - 1.6 };
monster.group.position.set(MONSTER_POS.x, 0, MONSTER_POS.z);
// гледа към входа на стаята
monster.baseYaw = Math.atan2((GEN_ROOM.x0 + 10.5) - MONSTER_POS.x, GEN_ROOM.z0 - MONSTER_POS.z);
monster.group.rotation.y = monster.baseYaw;
monster.group.visible = false;
monster.lookYaw = 0;
monster.tw = { roll: 0, yaw: 0 };
monster.roarT = 0;
monster.roarCooldown = 0;
monster.kind = 1; // 1 = Обект 01 (чува), 2 = Обект 02 (вижда)
scene.add(monster.group);
let growlTimer = 6;
let breathTimer = 1;

// Тялото на първото чудовище — пазим го, за да можем да го върнем (нова игра / зареждане)
const BODY_KEYS = ['group', 'body', 'scale', 'torso', 'neck', 'head', 'jaw', 'armL', 'armR', 'legL', 'legR', 'eyeMat', 'extra'];
const m1Parts = {};
for (const k of BODY_KEYS) m1Parts[k] = monster[k];
function setMonsterBody(parts) {
  for (const k of BODY_KEYS) monster[k] = parts[k];
}

// ОБЕКТ 02 — скрит, докато не дойде сцената в лабораторията
const m2 = makeMonster2();
m2.group.visible = false;
Object.assign(m2, { tw: { roll: 0, yaw: 0 }, lookYaw: 0, walkPhase: 0, speedNow: 0, gape: 0, roarT: 0, stateT: 0, attackT: 0, attackArm: 1 });
scene.add(m2.group);

// Движенията на чудовището. pose: 'stand' (стои), 'eat' (яде), 'stare' (гледа те)
function animMonster(m, pose, t, dt) {
  // от време на време главата му рязко "потрепва"
  if (Math.random() < dt * 0.7) {
    m.tw.roll = (Math.random() - 0.5) * 0.9;
    m.tw.yaw = (Math.random() - 0.5) * 0.6;
  }
  m.tw.roll *= Math.max(0, 1 - dt * 5);
  m.tw.yaw *= Math.max(0, 1 - dt * 5);
  // Обект 02: малките ръчички на гърдите потрепват, очите "пулсират"
  if (m.extra) {
    m.extra.forEach((e, i) => {
      e.rotation.x = -0.4 + Math.sin(t * 13 + i * 2) * 0.25 + (Math.random() < 0.02 ? 0.5 : 0);
    });
  }
  if (m.eyeMat) {
    const glow = 0.75 + Math.sin(t * 2.6) * 0.15 + Math.random() * 0.1;
    m.eyeMat.color.setRGB(glow, 0.1 * glow, 0.05 * glow);
  }

  if (pose === 'slam') {
    // Обект 02: вдига ДВЕТЕ ръце високо над главата и ги стоварва кръстосано
    const k = Math.min(1, (m.attackT || 0) / (m.attackDur || 1));
    let up;
    let down;
    if (k < 0.45) {
      up = Math.sin((k / 0.45) * Math.PI / 2);
      down = 0;
    } else if (k < 0.58) {
      const u = (k - 0.45) / 0.13;
      up = 1 - u;
      down = u;
    } else {
      up = 0;
      down = 1 - (k - 0.58) / 0.42;
    }
    m.body.position.y = -down * 0.15 * m.scale;
    for (const [l, s] of [[m.legL, -1], [m.legR, 1]]) {
      l.hip.rotation.set(-0.2 - down * 0.5, 0, s * 0.12);
      l.knee.rotation.x = 0.3 + down * 0.6;
    }
    m.torso.rotation.set(0.35 - up * 0.4 + down * 0.8, 0, 0);
    m.neck.rotation.x = -0.4 - up * 0.3 - down * 0.5;
    m.head.rotation.set(0, 0, m.tw.roll * 0.3);
    m.jaw.rotation.x = 0.3 + up * 0.7 + down * 0.3;
    for (const [a, s] of [[m.armL, -1], [m.armR, 1]]) {
      a.shoulder.rotation.set(-0.5 - up * 2.5 + down * 0.3, 0, s * (0.25 + up * 0.35 - down * 0.55));
      a.elbow.rotation.x = -0.3 - up * 0.6 + down * 0.2;
    }
    return;
  }
  if (pose === 'chargeWind') {
    // снишава се като бик, гледа те, едната ръка рие по пода
    const k = Math.min(1, (m.stateT || 0) / 0.3);
    const shake = Math.sin(t * 40) * 0.03;
    m.body.position.y = -0.3 * k * m.scale;
    for (const [l, s] of [[m.legL, -1], [m.legR, 1]]) {
      l.hip.rotation.set(-0.8 * k, 0, s * 0.2);
      l.knee.rotation.x = 1.3 * k;
    }
    m.torso.rotation.set(0.9 + 0.3 * k + shake, 0, 0);
    m.neck.rotation.x = -1.0 * k - 0.2;
    m.head.rotation.set(0, 0, shake * 2);
    m.jaw.rotation.x = 0.6 + 0.3 * k;
    for (const [a, s] of [[m.armL, -1], [m.armR, 1]]) {
      a.shoulder.rotation.set(0.4 * k - 0.2 + (s > 0 ? Math.sin(t * 7) * 0.45 : 0), 0, s * 0.35);
      a.elbow.rotation.x = -0.5;
    }
    return;
  }
  if (pose === 'charge') {
    // тича право напред: ниско, главата напред, ръцете назад
    const ph = m.walkPhase || 0;
    m.body.position.y = (-0.12 - Math.abs(Math.sin(ph)) * 0.08) * m.scale;
    for (const [l, s] of [[m.legL, -1], [m.legR, 1]]) {
      const sw = Math.sin(ph) * s;
      l.hip.rotation.set(-sw * 0.9 - 0.35, 0, s * 0.08);
      l.knee.rotation.x = 0.4 + Math.max(0, Math.cos(ph) * s) * 1.1;
    }
    m.torso.rotation.set(1.15 + Math.sin(ph * 2) * 0.05, 0, 0);
    m.neck.rotation.x = -1.1;
    m.head.rotation.set(0, 0, Math.sin(t * 30) * 0.05);
    m.jaw.rotation.x = 0.9;
    for (const [a, s] of [[m.armL, -1], [m.armR, 1]]) {
      a.shoulder.rotation.set(0.7 + Math.sin(ph) * s * 0.3, 0, s * 0.35);
      a.elbow.rotation.x = -0.4;
    }
    return;
  }
  if (pose === 'maul') {
    // наведено над жертвата — разкъсва я с двете ръце и хапе
    const k = t * 9;
    m.body.position.y = -0.4 * m.scale;
    for (const [l, s] of [[m.legL, -1], [m.legR, 1]]) {
      l.hip.rotation.set(-0.95, 0, s * 0.35);
      l.knee.rotation.x = 1.6;
    }
    m.torso.rotation.set(1.05 + Math.sin(k) * 0.12, Math.sin(k * 0.5) * 0.25, Math.sin(k * 0.7) * 0.08);
    m.neck.rotation.x = 0.15 + Math.abs(Math.sin(k * 1.3)) * 0.45;
    m.head.rotation.set(0, Math.sin(k * 1.1) * 0.5, Math.sin(k * 1.7) * 0.4);
    m.jaw.rotation.x = 0.25 + Math.abs(Math.sin(k * 1.3)) * 0.8;
    for (const [a, s] of [[m.armL, -1], [m.armR, 1]]) {
      const ph = Math.sin(k + (s > 0 ? 0 : Math.PI)); // ръцете се редуват
      a.shoulder.rotation.set(-1.9 + ph * 1.1, 0, s * (0.3 + Math.max(0, ph) * 0.3));
      a.elbow.rotation.x = -0.9 + ph * 0.6;
    }
    return;
  }

  const sides = [[m.legL, -1], [m.legR, 1]];
  const arms = [[m.armL, -1], [m.armR, 1]];

  if (pose === 'eat') {
    m.body.position.y = -0.42 * m.scale;
    for (const [l, s] of sides) {
      l.hip.rotation.set(-1.0, 0, s * 0.25);
      l.knee.rotation.x = 1.8;
    }
    m.torso.rotation.x = 1.15 + Math.sin(t * 7) * 0.04;
    m.neck.rotation.x = 0.2 + Math.sin(t * 7) * 0.15;
    m.head.rotation.set(0, m.tw.yaw, m.tw.roll * 0.5);
    m.jaw.rotation.x = 0.3 + Math.abs(Math.sin(t * 7)) * 0.25;
    for (const [a, s] of arms) {
      a.shoulder.rotation.set(-1.3 + Math.sin(t * 5 + s) * 0.25, 0, s * 0.15);
      a.elbow.rotation.x = -0.6 + Math.sin(t * 5 + s) * 0.2;
    }
    return;
  }

  m.body.position.y = 0;
  m.torso.rotation.y = 0;
  m.torso.rotation.z = 0;
  for (const [l, s] of sides) {
    l.hip.rotation.set(-0.12, 0, s * 0.05);
    l.knee.rotation.x = 0.25;
  }
  if (pose === 'walk') {
    // приведено напред, ръцете висят и се люлеят, краката крачат
    const ph = m.walkPhase || 0;
    const fast = Math.min(1, (m.speedNow || 0) / 4);
    m.body.position.y = -Math.abs(Math.sin(ph)) * 0.06 * m.scale;
    for (const [l, s] of sides) {
      const sw = Math.sin(ph) * s;
      l.hip.rotation.set(-sw * (0.35 + fast * 0.3) - 0.1, 0, s * 0.06);
      l.knee.rotation.x = 0.25 + Math.max(0, Math.cos(ph) * s) * (0.5 + fast * 0.5);
    }
    m.torso.rotation.x = 0.5 + fast * 0.3 + Math.abs(Math.sin(ph)) * 0.04;
    m.neck.rotation.x = -0.55 - fast * 0.3;
    m.head.rotation.set(0, m.lookYaw + m.tw.yaw * 0.5, m.tw.roll * 0.5 + Math.sin(ph) * 0.08);
    m.jaw.rotation.x = 0.2 + fast * 0.35 + (m.gape || 0) * 0.4;
    m.gape = Math.max(0, (m.gape || 0) - dt * 0.8);
    for (const [a, s] of arms) {
      // когато гони — ръцете са протегнати напред към теб
      const swing = Math.sin(ph) * s * 0.4;
      a.shoulder.rotation.set(-0.5 - fast * 0.6 + swing, 0, s * (0.15 + fast * 0.1));
      a.elbow.rotation.x = -0.3 - fast * 0.3;
    }
    return;
  }
  if (pose === 'attack') {
    // замахва с едната ръка отгоре и надолу през теб
    const k = Math.min(1, (m.attackT || 0) / ATTACK_TIME);
    const s0 = m.attackArm;
    let up;     // колко е вдигната ръката (0..1)
    let across; // колко е минала през тялото (0..1)
    let lean;   // наклон на тялото
    if (k < 0.38) {
      const u = k / 0.38;
      up = u; across = 0; lean = 0.45 - u * 0.25;          // засилва се
    } else if (k < 0.55) {
      const u = (k - 0.38) / 0.17;
      up = 1 - u; across = u; lean = 0.2 + u * 0.7;         // УДАР
    } else {
      const u = (k - 0.55) / 0.45;
      up = 0; across = 1 - u; lean = 0.9 - u * 0.4;         // връща се
    }
    m.body.position.y = 0;
    for (const [l, s] of sides) {
      l.hip.rotation.set(s === s0 ? -0.5 * across : 0.15, 0, s * 0.1);
      l.knee.rotation.x = 0.35 + (s === s0 ? across * 0.4 : 0);
    }
    m.torso.rotation.set(lean, 0, 0);
    m.torso.rotation.y = s0 * (0.35 * up - 0.45 * across);   // извива се в удара
    m.neck.rotation.x = -0.6 - lean * 0.3;
    m.head.rotation.set(0, 0, m.tw.roll * 0.3);
    m.jaw.rotation.x = 0.4 + up * 0.5 + across * 0.3;
    for (const [a, s] of arms) {
      if (s === s0) {
        a.shoulder.rotation.set(-0.5 - up * 2.2 - across * 0.4, 0, s * (0.2 + up * 0.7 - across * 0.9));
        a.elbow.rotation.x = -0.2 - up * 0.9;
      } else {
        a.shoulder.rotation.set(-0.7, 0, s * 0.35);
        a.elbow.rotation.x = -0.5;
      }
    }
    return;
  }
  if (pose === 'sniff') {
    // наведено към шкафчето, души, главата бавно се върти
    m.torso.rotation.x = 0.75 + Math.sin(t * 1.3) * 0.05;
    m.neck.rotation.x = -0.25 + Math.sin(t * 4) * 0.05;
    m.head.rotation.set(0, Math.sin(t * 0.9) * 0.35, Math.sin(t * 1.7) * 0.15 + m.tw.roll * 0.5);
    m.jaw.rotation.x = 0.1 + Math.abs(Math.sin(t * 2)) * 0.15;
    for (const [a, s] of arms) {
      a.shoulder.rotation.set(-0.75, 0, s * 0.2);
      a.elbow.rotation.x = -0.4;
    }
    return;
  }
  if (pose === 'crouch') {
    // кляка ниско, ръцете назад — ще скочи
    const k = Math.min(1, (m.stateT || 0) / 0.25);
    const shake = Math.sin(t * 50) * 0.02;
    m.body.position.y = -0.35 * k * m.scale;
    for (const [l, s] of sides) {
      l.hip.rotation.set(-0.9 * k, 0, s * 0.2);
      l.knee.rotation.x = 1.5 * k;
    }
    m.torso.rotation.set(0.6 + 0.5 * k + shake, 0, 0);
    m.neck.rotation.x = -0.9 * k - 0.3;
    m.head.rotation.set(0, 0, shake * 3);
    m.jaw.rotation.x = 0.4 + k * 0.5;
    for (const [a, s] of arms) {
      a.shoulder.rotation.set(0.5 * k - 0.4, 0, s * (0.3 + 0.4 * k));
      a.elbow.rotation.x = -0.6;
    }
    return;
  }
  if (pose === 'leap') {
    // във въздуха — тялото изпънато напред, ръцете разперени към теб
    m.body.position.y = 0;
    for (const [l, s] of sides) {
      l.hip.rotation.set(0.7, 0, s * 0.15);
      l.knee.rotation.x = 1.2;
    }
    m.torso.rotation.set(1.25, 0, 0);
    m.neck.rotation.x = -1.0;
    m.head.rotation.set(0, 0, 0);
    m.jaw.rotation.x = 0.95;
    for (const [a, s] of arms) {
      a.shoulder.rotation.set(-1.9, 0, s * 0.7);
      a.elbow.rotation.x = -0.3;
    }
    return;
  }
  if (pose === 'pin') {
    // върху теб — наведено надолу, хапе, главата се мята
    m.body.position.y = -0.42 * m.scale;
    for (const [l, s] of sides) {
      l.hip.rotation.set(-1.0, 0, s * 0.35);
      l.knee.rotation.x = 1.8;
    }
    const bite = Math.abs(Math.sin(t * 13));
    m.torso.rotation.set(1.2 + Math.sin(t * 13) * 0.06, 0, Math.sin(t * 7) * 0.05);
    m.neck.rotation.x = 0.1 + bite * 0.35;
    m.head.rotation.set(0, Math.sin(t * 9) * 0.35, Math.sin(t * 11) * 0.3);
    m.jaw.rotation.x = 0.2 + bite * 0.8;
    for (const [a, s] of arms) {
      // ръцете те притискат за раменете
      a.shoulder.rotation.set(-1.15 + Math.sin(t * 6 + s) * 0.1, 0, s * 0.45);
      a.elbow.rotation.x = -0.5;
    }
    return;
  }
  if (pose === 'stagger') {
    // замаяно — олюлява се, държи се за главата
    const sw = Math.sin(t * 5);
    m.body.position.y = 0;
    for (const [l, s] of sides) {
      l.hip.rotation.set(-0.2 + sw * 0.15 * s, 0, s * 0.12);
      l.knee.rotation.x = 0.4;
    }
    m.torso.rotation.set(0.7 + sw * 0.1, 0, sw * 0.15);
    m.neck.rotation.x = 0.2;
    m.head.rotation.set(0, sw * 0.4, sw * 0.3);
    m.jaw.rotation.x = 0.5;
    for (const [a, s] of arms) {
      a.shoulder.rotation.set(-1.6, 0, s * 0.3);
      a.elbow.rotation.x = -1.3;
    }
    return;
  }
  if (pose === 'roar') {
    // изправя се, отмята глава, разперва ръце и реве
    const k = Math.max(0, m.roarT) / ROAR_TIME;       // 1 -> 0
    const shake = Math.sin(t * 45) * 0.04;
    const back = k > 0.8 ? (1 - k) / 0.2 : 1;         // бързо се изправя
    m.torso.rotation.x = 0.45 - back * 0.35 + shake * 0.5;
    m.neck.rotation.x = -0.5 - back * 0.45 + shake;
    m.head.rotation.set(0, m.lookYaw * 0.7, shake * 2);
    m.jaw.rotation.x = 0.2 + back * 0.85;
    for (const [a, s] of arms) {
      a.shoulder.rotation.set(-0.45 - back * 0.5, 0, s * (0.12 + back * 0.65));
      a.elbow.rotation.x = -0.3 - back * 0.5;
    }
    return;
  }
  if (pose === 'stare') {
    // стои изправено и гледа нагоре — право в камерата
    m.torso.rotation.x = 0.3 + Math.sin(t * 20) * 0.005;
    m.neck.rotation.x = -0.75;
    m.head.rotation.set(0, 0, 0.35);
    m.jaw.rotation.x = 0.55;
    for (const [a, s] of arms) {
      a.shoulder.rotation.set(-0.5, 0, s * 0.2);
      a.elbow.rotation.x = -0.5;
    }
    return;
  }
  // 'stand' — диша тежко, приведено
  const breath = Math.sin(t * 1.6);
  m.torso.rotation.x = 0.45 + breath * 0.03;
  m.neck.rotation.x = -0.5;
  m.head.rotation.set(0, m.lookYaw + m.tw.yaw, m.tw.roll);
  // устата се отваря, докато диша, а понякога зейва широко
  m.gape = Math.max(0, (m.gape || 0) - dt * 0.8);
  m.jaw.rotation.x = 0.15 + Math.max(0, breath) * 0.15 + m.gape * 0.5;
  for (const [a, s] of arms) {
    a.shoulder.rotation.set(-0.45 + Math.sin(t * 0.9 + s) * 0.05, 0, s * 0.12);
    a.elbow.rotation.x = -0.25 + Math.sin(t * 0.7 + s) * 0.05;
  }
}

// Трупът на Обект 01 — лежи по гръб, разкъсан
// mode: 'floor' (на пода — ръцете встрани, легнали) или 'cart' (на количката — ръцете покрай тялото)
// (ПОПРАВКА: лактите бяха свити нагоре — предмишниците стърчаха във въздуха)
function poseCorpse(m, twitch, t, mode = 'floor') {
  const j = (a) => (Math.random() - 0.5) * a * twitch;
  m.torso.rotation.set(0.12 + j(0.3), j(0.2), 0.1 + j(0.2));
  m.neck.rotation.set(0.45 + j(0.5), 0, 0);
  m.head.rotation.set(0, 0.9 + j(0.6), 0.35);
  m.jaw.rotation.x = 0.85 + j(0.4);
  for (const [l, s] of [[m.legL, -1], [m.legR, 1]]) {
    l.hip.rotation.set(0.2 + j(0.6), 0, s * 0.35);
    l.knee.rotation.x = 0.45 + j(0.6);
  }
  for (const [a, s] of [[m.armL, -1], [m.armR, 1]]) {
    if (mode === 'cart') {
      a.shoulder.rotation.set(0.1, 0, s * 0.16);           // покрай тялото, легнали на количката
      a.elbow.rotation.x = 0.08;
    } else {
      a.shoulder.rotation.set(0.1 + j(0.3), 0, s * 1.1 + j(0.4)); // встрани, легнали на пода
      a.elbow.rotation.x = 0.15 + Math.abs(j(0.3));          // предмишницата — към пода, не нагоре
    }
  }
}

// Генераторът е строшен — чудовището се появява до него
function smashGenerator() {
  player.genSmashed = true;
  generator.group.rotation.set(0.04, 0.18, 0);
  monster.group.visible = true;
  resetMonsterAI();
}

// =====================================================
//  ЧУДОВИЩЕТО: стои, чува, реве, гони, удря
//  Състояния: 'idle' (стои до генератора), 'roar' (реве),
//  'chase' (гони те), 'attack' (замахва), 'search' (търси),
//  'return' (връща се при генератора)
// =====================================================
const MONSTER_HOME = { x: MONSTER_POS.x, z: MONSTER_POS.z };
const MONSTER_CHASE_SPEED = 4.6; // ти ходиш с 3, тичаш с 5.5 — тичай!
const MONSTER_WALK_SPEED = 1.5;  // когато търси или се връща
const MONSTER_RADIUS = 0.5;
const ATTACK_START = 1.9;        // от колко близо започва да замахва
const ATTACK_REACH = 2.3;        // до къде стига ударът
const ATTACK_TIME = 1.0;         // колко трае един замах
const HIT_MOMENT = 0.5;          // кога точно удря (от началото на замаха)

function resetMonsterAI() {
  MONSTER_POS.x = MONSTER_HOME.x;
  MONSTER_POS.z = MONSTER_HOME.z;
  monster.group.position.set(MONSTER_POS.x, 0, MONSTER_POS.z);
  monster.yaw = monster.baseYaw;
  monster.group.rotation.y = monster.yaw;
  monster.state = 'idle';
  monster.stateT = 0;
  monster.path = [];
  monster.pathTimer = 0;
  monster.lastKnown = { x: MONSTER_HOME.x, z: MONSTER_HOME.z };
  monster.lostT = 0;
  monster.walkPhase = 0;
  monster.speedNow = 0;
  monster.attackT = 0;
  monster.attackArm = 1;
  monster.hitDone = false;
  monster.stuckT = 0;
  monster.sideT = 0;
  monster.sideDir = 1;
  monster.noticeT = 0;
  monster.firstPounce = true;  // първата атака е скок (за да го пробваш)
  monster.pounceCooldown = 0;
  monster.leapHeight = 0;
  monster.pinDir = null;
  monster.idleT = 6;
  monster.blockedT = 0;
  monster.patrolTarget = null;
  monster.lookYaw = 0;
  monster.investigating = false;
  monster.followT = null;
  monster.leftHome = false;
}

// Обект 01 обикаля свободно (и слиза долу след теб), след като веднъж те е подгонило
// (или вече си минал нататък в историята — например след зареждане)
function m1Roams() {
  return monster.kind === 1 && player.sawMonster && !player.labSceneDone &&
    (monster.leftHome || !['power2', 'survive'].includes(player.objective));
}

// Има ли права линия без стени и затворени врати между две точки?
function lineClear(ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const steps = Math.ceil(Math.hypot(dx, dz) / 0.3);
  for (let i = 1; i < steps; i++) {
    const px = ax + (dx * i) / steps;
    const pz = az + (dz * i) / steps;
    if (isWallAt(px, pz) || isVentAt(px, pz)) return false;
    for (const d of doors) {
      if (d.angle < 1.2 && px > d.box.minX && px < d.box.maxX && pz > d.box.minZ && pz < d.box.maxZ) return false;
    }
  }
  return true;
}

// Може ли чудовището да мине през това квадратче от картата?
// Квадратчета, които са изцяло заети от голяма мебел (пещта) — чудовището ги заобикаля
// Заключена ли е вратата в момента? (за чудовищата — каквото е заключено за теб, е заключено и за тях)
function doorLockedNow(d) {
  if (!worldReady) return false; // (докато се строи светът — играчът още не съществува)
  if (d.broken) return false;
  if (d.locked || d.breakable) return true;
  if (d.remote && !player.camsDone) return true;
  if (d.needsKey && !player.hasGenKey) return true;
  if (d.keyId === 'marinov' && !player.hasMarinovKey) return true;
  if (d.keyId === 'lab' && !player.hasLabKey) return true;
  if (d.storageLock && !player.genInspected) return true;
  if (d.maint && !player.maintOpen) return true;
  return false;
}

const FURNITURE_CELLS = new Set(['55,2', '56,2']);
const RUBBLE_CELLS = new Set(['14,25', '15,25', '14,26', '15,26']); // заваленият коридор (до взрива)
function monsterPassable(col, row) {
  const ch = cellAt(col, row);
  if (ch === '#') return false;
  if (FURNITURE_CELLS.has(col + ',' + row)) return false;
  if (ch === 'V') return false; // във вентилацията не се побира
  if (!player.maintOpen && RUBBLE_CELLS.has(col + ',' + row)) return false; // развалините
  if ('DLKBCMYN'.includes(ch)) {
    const d = doorAt(col, row);
    if (!d) return true;
    if (doorLockedNow(d)) return false; // ПОПРАВКА: не минава през заключени врати
  }
  return true;
}

// Търси път по квадратчетата на картата (BFS) — връща точки, по които да върви
function findPath(fx, fz, tx, tz) {
  const sc = Math.floor(fx / CELL);
  const sr = Math.floor(fz / CELL);
  const tc = Math.floor(tx / CELL);
  const tr = Math.floor(tz / CELL);
  if (sc === tc && sr === tr) return [{ x: tx, z: tz }];
  const key = (c, r) => r * MAP_W + c;
  const prev = new Map();
  prev.set(key(sc, sr), -1);
  const queue = [[sc, sr]];
  let found = false;
  while (queue.length) {
    const [c, r] = queue.shift();
    if (c === tc && r === tr) {
      found = true;
      break;
    }
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nc = c + dc;
      const nr = r + dr;
      const k = key(nc, nr);
      if (prev.has(k) || !monsterPassable(nc, nr)) continue;
      prev.set(k, key(c, r));
      queue.push([nc, nr]);
    }
  }
  if (!found) return [];
  const cells = [];
  let k = key(tc, tr);
  while (k !== -1) {
    cells.push(k);
    k = prev.get(k);
  }
  cells.reverse();
  const pts = cells.slice(1).map((kk) => cellCenter(kk % MAP_W, Math.floor(kk / MAP_W)));
  pts[pts.length - 1] = { x: tx, z: tz };
  return pts;
}

// Може ли чудовището да застане тук? (стени и мебели; вратите ги отваря)
function monsterCanStand(x, z) {
  const r = MONSTER_RADIUS;
  if (isWallAt(x - r, z - r) || isWallAt(x + r, z - r) || isWallAt(x - r, z + r) || isWallAt(x + r, z + r)) return false;
  // във вентилацията НЕ се побира
  if (isVentAt(x - r, z - r) || isVentAt(x + r, z - r) || isVentAt(x - r, z + r) || isVentAt(x + r, z + r)) return false;
  for (const s of solids) {
    if (s.playerOnly) continue; // (паднал гардероб — то просто го прегазва)
    if (x + r > s.minX && x - r < s.maxX && z + r > s.minZ && z - r < s.maxZ) return false;
  }
  // заключените врати са стена и за него
  for (const d of doors) {
    if (d.isOpen || !doorLockedNow(d)) continue;
    const b = d.box;
    if (x + r > b.minX && x - r < b.maxX && z + r > b.minZ && z - r < b.maxZ) return false;
  }
  return true;
}

// Върви към точка (tx, tz) със скорост speed
function monsterMoveTo(tx, tz, speed, dt) {
  let dx = tx - MONSTER_POS.x;
  let dz = tz - MONSTER_POS.z;
  const d = Math.hypot(dx, dz);
  if (d < 0.05) {
    monster.speedNow = 0;
    return d;
  }
  dx /= d;
  dz /= d;
  // заседнало е в мебел — заобикаля настрани
  if (monster.sideT > 0) {
    monster.sideT -= dt;
    const sx = -dz * monster.sideDir;
    const sz = dx * monster.sideDir;
    dx = dx * 0.3 + sx;
    dz = dz * 0.3 + sz;
    const l = Math.hypot(dx, dz);
    dx /= l;
    dz /= l;
  }
  const step = Math.min(d, speed * dt);
  const ox = MONSTER_POS.x;
  const oz = MONSTER_POS.z;
  if (monsterCanStand(MONSTER_POS.x + dx * step, MONSTER_POS.z)) MONSTER_POS.x += dx * step;
  if (monsterCanStand(MONSTER_POS.x, MONSTER_POS.z + dz * step)) MONSTER_POS.z += dz * step;
  const moved = Math.hypot(MONSTER_POS.x - ox, MONSTER_POS.z - oz);
  monster.speedNow = moved / Math.max(dt, 0.001);
  if (moved < step * 0.3) {
    monster.stuckT += dt;
    if (monster.stuckT > 0.4) {
      monster.stuckT = 0;
      monster.sideT = 0.7;
      monster.sideDir = Math.random() < 0.5 ? -1 : 1;
    }
  } else {
    monster.stuckT = 0;
  }
  // обръща се натам, накъдето върви
  turnMonsterTo(Math.atan2(dx, dz), dt, 6);
  // отваря вратите по пътя си (с трясък)
  for (const door of doors) {
    if (!door.isOpen && !doorLockedNow(door) &&
        Math.hypot(door.cellX - MONSTER_POS.x, door.cellZ - MONSTER_POS.z) < 2.2) {
      swingAwayFrom(door, MONSTER_POS.x, MONSTER_POS.z);
      door.isOpen = true;
      playBang(Math.max(0.2, 1 - Math.hypot(door.cellX - player.x, door.cellZ - player.z) / 40) * 0.6,
        panTo(door.cellX, door.cellZ) * 0.7);
    }
  }
  return d;
}

function turnMonsterTo(yaw, dt, speed) {
  let a = yaw - monster.yaw;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  monster.yaw += a * Math.min(1, dt * speed);
}

// Върви по пътя към (tx, tz). Ако те "вижда" направо — тръгва право към теб.
function monsterGo(tx, tz, speed, dt) {
  if (lineClear(MONSTER_POS.x, MONSTER_POS.z, tx, tz)) {
    monster.path = [];
    return monsterMoveTo(tx, tz, speed, dt);
  }
  monster.pathTimer -= dt;
  if (monster.pathTimer <= 0 || monster.path.length === 0) {
    monster.pathTimer = 0.4;
    monster.path = findPath(MONSTER_POS.x, MONSTER_POS.z, tx, tz);
  }
  if (monster.path.length === 0) {
    monster.speedNow = 0;
    return Math.hypot(tx - MONSTER_POS.x, tz - MONSTER_POS.z);
  }
  // прескача точки, до които вече може да отиде направо
  while (monster.path.length > 1 && lineClear(MONSTER_POS.x, MONSTER_POS.z, monster.path[1].x, monster.path[1].z)) {
    monster.path.shift();
  }
  const p = monster.path[0];
  const left = monsterMoveTo(p.x, p.z, speed, dt);
  if (left < 0.8 && monster.path.length > 1) monster.path.shift();
  return Math.hypot(tx - MONSTER_POS.x, tz - MONSTER_POS.z);
}

// ВИЖДА ли те? (само Обект 02)
// В тъмното — до 22 м, с включен фенер — до 30 м. Вижда само пред себе си
// (±72°), но ако си на 3.5 м — усеща те и отзад. Във вентилацията
// и в шкафчето не те вижда. През стени и затворени врати — също не.
const M2_SIGHT = 22;
const M2_SIGHT_LIGHT = 30;
const M2_FOV = 1.25;
function monsterSees(dist) {
  if (hidden || player.crawling || player.dead) return false;
  if (dist > (player.flashOn ? M2_SIGHT_LIGHT : M2_SIGHT)) return false;
  // надушило е стръвта в пещта — мисли само за нея (вижда те само отблизо)
  if (monster.state === 'return' && monster.patrolTarget === FURNACE_BAIT && dist > 9) return false;
  if (dist > 3.5) {
    let a = Math.atan2(player.x - MONSTER_POS.x, player.z - MONSTER_POS.z) - (monster.yaw + monster.lookYaw);
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    if (Math.abs(a) > M2_FOV) return false;
  }
  return lineClear(MONSTER_POS.x, MONSTER_POS.z, player.x, player.z);
}

// Обект 02 не се връща "у дома" — обикаля мазето и те търси.
// Понякога отива право там, където си (по-умно е от първото).
function pickPatrol() {
  const onL2 = onLevel2(MONSTER_POS.x);
  // стръвта в пещта го привлича (ако е долу)
  if (monster.kind === 2 && onL2 && player.bodyInFurnace && !player.m2Dead) return FURNACE_BAIT;
  const list = onL2 ? (monster.kind === 2 ? M2_PATROL : M1_PATROL_L2) : M2_PATROL_L1;
  let best = list[Math.floor(Math.random() * list.length)];
  if (Math.random() < 0.35) {
    let bd = Infinity;
    for (const p of list) {
      const d = Math.hypot(p.x - player.x, p.z - player.z);
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
  }
  if (monster.patrolTarget === best) best = list[(list.indexOf(best) + 1) % list.length];
  return best;
}

// Чува ли те в момента? Стоиш ли на място — не. През стена — не.
function monsterHears(dist) {
  const moving = (keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD) && !readingNote && !viewingCams;
  if (!moving) return false;
  if (player.crawling) return false; // във вентилацията не те чува
  const running = keys.ShiftLeft || keys.ShiftRight;
  const crouching = keys.KeyC;
  const range = crouching ? HEAR_CROUCH : running ? HEAR_RUN : HEAR_WALK;
  if (dist > range) return false;
  return lineClear(MONSTER_POS.x, MONSTER_POS.z, player.x, player.z);
}

function startChase() {
  monster.leftHome = true;
  monster.state = 'chase';
  monster.stateT = 0;
  monster.lostT = 0;
  monster.lastKnown = { x: player.x, z: player.z };
  const esc = monster.kind === 2 ? 'escape2' : 'escape';
  if (player.objective !== esc) {
    setObjective(esc);
    say(VOICE.run);
  }
}

// ---------- ЗАСИЛВАНЕТО на Обект 02 (понякога) ----------
const M2_ATTACK_TIME = 1.15;  // ударът с двете ръце е по-бавен...
const M2_HIT_MOMENT = 0.62;
const M2_ATTACK_REACH = 2.6;  // ...но стига по-далеч
const CHARGE_MIN = 5;         // засилва се, ако си на 5..14 м и те вижда
const CHARGE_MAX = 14;
const CHARGE_WIND = 0.85;     // колко време се снишава (тогава бягай встрани!)
const CHARGE_SPEED = 10.5;
const CHARGE_MAX_DIST = 18;
const CHARGE_DAMAGE = 35;
let chargeHintShown = false;

// Има ли място да се засили право към теб (без мебели по пътя)?
function chargeLaneClear(ax, az, bx, bz) {
  if (!lineClear(ax, az, bx, bz)) return false;
  const d = Math.hypot(bx - ax, bz - az);
  for (let t = 0.6; t < d - 0.6; t += 0.5) {
    if (!monsterCanStand(ax + ((bx - ax) * t) / d, az + ((bz - az) * t) / d)) return false;
  }
  return true;
}
function wantsCharge(dist, dt) {
  if (dist < CHARGE_MIN || dist > CHARGE_MAX || monster.chargeCooldown > 0) return false;
  if (Math.random() > dt * 0.6) return false; // не винаги — "чат-пат"
  return chargeLaneClear(MONSTER_POS.x, MONSTER_POS.z, player.x, player.z);
}
function startCharge() {
  monster.state = 'chargeWind';
  monster.stateT = 0;
  monster.chargeCooldown = 13 + Math.random() * 7;
  playScreech(1, panTo(MONSTER_POS.x, MONSTER_POS.z) * 0.6);
  scareSpike = 1;
  if (!chargeHintShown) {
    chargeHintShown = true;
    showToast("IT'S CHARGING — DODGE TO THE SIDE!");
    say(VOICE.m2Charge);
  }
}
// Блъска ли се тук? (стени, мебели, заключени врати)
function chargeBlocked(x, z) {
  if (!monsterCanStand(x, z)) return true;
  for (const d of doors) {
    if (!(d.locked || (d.remote && !player.camsDone) || (d.breakable && !d.broken))) continue;
    if (x + 0.5 > d.box.minX && x - 0.5 < d.box.maxX && z + 0.5 > d.box.minZ && z - 0.5 < d.box.maxZ) return true;
  }
  return false;
}
function updateCharge(dt, time, dist) {
  const dir = monster.chargeDir;
  const step = CHARGE_SPEED * dt;
  const nx = MONSTER_POS.x + dir.x * step;
  const nz = MONSTER_POS.z + dir.z * step;
  turnMonsterTo(Math.atan2(dir.x, dir.z), dt, 12);
  animMonster(monster, 'charge', time, dt);
  // удари те!
  if (!monster.chargeHit && !hidden && dist < 1.5) {
    monster.chargeHit = true;
    playBodyImpact(1, 0);
    playHit();
    hurtFlash = 1;
    camShake = 0.9;
    landDip = 0.3;
    pushX = dir.x * 13;
    pushZ = dir.z * 13;
    player.hitsTaken = (player.hitsTaken || 0) + 1;
    damagePlayer(CHARGE_DAMAGE);
    if (player.dead) return;
    monster.state = 'chargeEnd';
    monster.stateT = 0;
    return;
  }
  if (chargeBlocked(nx, nz)) {
    // БЛЪСНА СЕ в стената — замаян е за малко (бягай!)
    if (monster.chargeDist > 1) {
      const near = Math.max(0.2, 1 - dist / 35);
      playDoorCrash(near, panTo(MONSTER_POS.x, MONSTER_POS.z) * 0.7);
      playBodyImpact(near * 0.7, panTo(MONSTER_POS.x, MONSTER_POS.z) * 0.7);
      if (dist < 12) camShake = Math.max(camShake, 0.3);
    }
    monster.state = 'stunned';
    monster.stateT = 0;
    monster.stunTime = 2.0;
    monster.speedNow = 0;
    monster.lastKnown = { x: player.x, z: player.z };
    return;
  }
  MONSTER_POS.x = nx;
  MONSTER_POS.z = nz;
  monster.chargeDist += step;
  monster.speedNow = CHARGE_SPEED;
  // вратите по пътя — разбива ги
  for (const door of doors) {
    if (!door.isOpen && !doorLockedNow(door) && Math.hypot(door.cellX - MONSTER_POS.x, door.cellZ - MONSTER_POS.z) < 2.4) {
      swingAwayFrom(door, MONSTER_POS.x, MONSTER_POS.z);
      door.isOpen = true;
      playBang(Math.max(0.2, 1 - dist / 40) * 0.8, panTo(door.cellX, door.cellZ) * 0.7);
    }
  }
  if (monster.chargeDist > CHARGE_MAX_DIST) {
    monster.state = 'chargeEnd';
    monster.stateT = 0;
  }
}

// Колко взима един удар (второто удря по-силно)
function swipeDamage() {
  return monster.kind === 2 ? M2_SWIPE_DAMAGE : SWIPE_DAMAGE;
}

// Удари те (засега без да ти взима кръв — само се вижда и чува)
function hitPlayer() {
  playHit();
  hurtFlash = 1;
  camShake = 0.45;
  landDip = 0.15;
  // отхвърля те назад
  const dx = player.x - MONSTER_POS.x;
  const dz = player.z - MONSTER_POS.z;
  const d = Math.max(0.01, Math.hypot(dx, dz));
  pushX = (dx / d) * 6;
  pushZ = (dz / d) * 6;
  player.hitsTaken = (player.hitsTaken || 0) + 1;
  damagePlayer(swipeDamage());
}
let hurtFlash = 0;
let camShake = 0;
let pushX = 0;
let pushZ = 0;
const hurtEl = document.getElementById('hurt');

function updateMonster(dt, time) {
  if (!monster.group.visible || labScene.active || furnace.active || ending.active) return;
  updateM2Follow(dt); // ходи между етажите след теб (Обект 01 — след първото гонене, Обект 02 — след взрива)
  const dx = player.x - MONSTER_POS.x;
  const dz = player.z - MONSTER_POS.z;
  const dist = Math.hypot(dx, dz);
  const heard = !hidden && monsterHears(dist); // в шкафчето не те чува
  const isM2 = monster.kind === 2;
  // второто те и ВИЖДА (проверява 10 пъти в секунда — по-бързо за компютъра)
  monster.seeT = (monster.seeT || 0) - dt;
  if (monster.seeT <= 0) {
    monster.seeT = 0.1;
    monster.seesNow = isM2 && monsterSees(dist);
  }
  const seen = isM2 && monster.seesNow;
  const toPlayer = Math.atan2(dx, dz);
  monster.stateT += dt;
  monster.roarCooldown -= dt;

  // ---------- какво прави ----------
  if (monster.state === 'baitEat' && !hidden && ((heard && dist < 7) || dist < 3)) {
    monster.state = 'roar';
    monster.stateT = 0;
    roarAtPlayer(dist);
  }
  if (monster.state === 'idle' || monster.state === 'search' || monster.state === 'return') {
    // чу те, или си точно до него — РЕВЕ и тръгва
    let noticed = heard || seen || (!hidden && dist < 2.2);
    // първата среща: ако стоиш и го гледаш дълго — пак те "надушва"
    if (!isM2 && !hidden && player.sawMonster && monster.state === 'idle' && dist < 15 &&
        lineClear(MONSTER_POS.x, MONSTER_POS.z, player.x, player.z)) {
      monster.noticeT += dt;
      if (monster.noticeT > 7) noticed = true;
    }
    if (noticed) {
      monster.state = 'roar';
      monster.stateT = 0;
      roarAtPlayer(dist);
    }
  }

  if (monster.state === 'idle') {
    monster.speedNow = 0;
    turnMonsterTo(monster.baseYaw, dt, 2);
    if (isM2) {
      // при трупа — яде; другаде — стои и се оглежда, после продължава да обикаля
      const atHome = !player.bodyMoved && Math.hypot(MONSTER_POS.x - M2_HOME.x, MONSTER_POS.z - M2_HOME.z) < 1.5;
      monster.lookYaw = atHome ? 0 : Math.sin(monster.stateT * 0.7) * 0.9;
      animMonster(monster, atHome ? 'eat' : 'stand', time, dt);
      monster.idleT -= dt;
      if (monster.idleT <= 0) {
        monster.state = 'return';
        monster.stateT = 0;
        monster.path = [];
        monster.patrolTarget = pickPatrol();
      }
    } else {
      animMonster(monster, 'stand', time, dt);
      if (m1Roams()) {
        // постои малко, оглежда се... и тръгва нанякъде
        monster.lookYaw = Math.sin(monster.stateT * 0.7) * 0.7;
        monster.idleT -= dt;
        if (monster.idleT <= 0) {
          monster.state = 'return';
          monster.stateT = 0;
          monster.path = [];
          monster.patrolTarget = pickPatrol();
        }
      }
    }
  } else if (monster.state === 'roar') {
    monster.speedNow = 0;
    turnMonsterTo(toPlayer, dt, 5);
    monster.roarT = ROAR_TIME - monster.stateT;
    animMonster(monster, 'roar', time, dt);
    if (monster.stateT >= ROAR_TIME) startChase();
  } else if (monster.state === 'chase' && monster.investigating && !hidden && (seen || (heard && dist < 8) || dist < 3)) {
    // дойде да види какъв е шумът — и те откри!
    monster.investigating = false;
    monster.state = 'roar';
    monster.stateT = 0;
    roarAtPlayer(dist);
  } else if (monster.state === 'chase') {
    // следи те, докато те чува / вижда (или е съвсем близо)
    if (!hidden && (heard || seen || dist < 3)) {
      monster.lastKnown = { x: player.x, z: player.z };
      monster.lostT = 0;
    } else {
      monster.lostT += dt;
    }
    const left = monsterGo(monster.lastKnown.x, monster.lastKnown.z, isM2 ? M2_CHASE_SPEED : MONSTER_CHASE_SPEED, dt);
    monster.pounceCooldown -= dt;
    monster.chargeCooldown = (monster.chargeCooldown || 0) - dt;
    if (isM2 && !hidden && seen && wantsCharge(dist, dt)) {
      startCharge();
    } else if (isM2 && !hidden && dist < ATTACK_START + 0.3 && lineClear(MONSTER_POS.x, MONSTER_POS.z, player.x, player.z)) {
      monster.state = 'attack';
      monster.attackT = 0;
      monster.attackDur = M2_ATTACK_TIME;
      monster.hitDone = false;
    } else if (isM2) {
      // (ако идва да провери шум — търси по-дълго, пътят може да е дълъг)
      if ((left < 1 && monster.lostT > 0.5) || monster.lostT > (monster.investigating ? 35 : 12) ||
          (monster.lostT > 2 && monster.speedNow < 0.1)) {
        monster.state = 'search';
        monster.stateT = 0;
        monster.investigating = false;
      }
    } else if (!hidden && wantsPounce(dist, dt)) {
      startPounce();
    } else if (!hidden && dist < ATTACK_START && monster.firstPounce) {
      // прекалено близо за скок — отстъпва крачка назад и скача
      monster.state = 'backoff';
      monster.stateT = 0;
    } else if (!hidden && dist < ATTACK_START && lineClear(MONSTER_POS.x, MONSTER_POS.z, player.x, player.z)) {
      monster.state = 'attack';
      monster.attackT = 0;
      monster.attackDur = ATTACK_TIME;
      monster.hitDone = false;
      monster.attackArm = -monster.attackArm;
    } else if ((left < 1 && monster.lostT > 0.5) || monster.lostT > 12 ||
               (monster.lostT > 2 && monster.speedNow < 0.1)) { // не може да стигне там (напр. вентилацията)
      // стигна там, където те чу последно — няма те
      monster.state = 'search';
      monster.stateT = 0;
    }
    animMonster(monster, 'walk', time, dt);
  } else if (monster.state === 'attack') {
    monster.speedNow = 0;
    turnMonsterTo(toPlayer, dt, isM2 ? 5 : 8);
    monster.attackT += dt;
    const whoosh = isM2 ? 0.5 : 0.38;
    if (monster.attackT >= whoosh && monster.attackT - dt < whoosh) {
      playSwipe(isM2 ? 1.3 : 1, panTo(MONSTER_POS.x, MONSTER_POS.z) * 0.5);
    }
    if (!monster.hitDone && monster.attackT >= (isM2 ? M2_HIT_MOMENT : HIT_MOMENT)) {
      monster.hitDone = true;
      if (dist < (isM2 ? M2_ATTACK_REACH : ATTACK_REACH) && !hidden) hitPlayer();
      else if (isM2) playM2Slam(Math.max(0.25, 1 - dist / 30), panTo(MONSTER_POS.x, MONSTER_POS.z) * 0.6); // остриетата удрят пода
    }
    animMonster(monster, isM2 ? 'slam' : 'attack', time, dt);
    if (monster.attackT >= (isM2 ? M2_ATTACK_TIME : ATTACK_TIME)) {
      monster.state = 'chase';
      monster.lastKnown = { x: player.x, z: player.z };
      monster.lostT = 0;
    }
  } else if (monster.state === 'baitEat') {
    // яде трупа в пещта — не спира (сега е моментът!)
    monster.speedNow = 0;
    turnMonsterTo(Math.PI, dt, 3);
    animMonster(monster, 'eat', time, dt);
    monster.munchT = (monster.munchT || 0) - dt;
    if (monster.munchT <= 0) {
      monster.munchT = 0.7 + Math.random() * 0.9;
      if (dist < 24) {
        const v = (1 - dist / 24) * 0.55;
        if (Math.random() < 0.5) playRip(v, panTo(MONSTER_POS.x, MONSTER_POS.z) * 0.7);
        else playCrunch(v, panTo(MONSTER_POS.x, MONSTER_POS.z) * 0.7);
      }
    }
  } else if (monster.state === 'chargeWind') {
    // снишава се, гледа те, рие с ръка — СЕГА ЩЕ СЕ ЗАСИЛИ
    monster.speedNow = 0;
    turnMonsterTo(toPlayer, dt, 9);
    animMonster(monster, 'chargeWind', time, dt);
    if (monster.stateT >= CHARGE_WIND) {
      const d = Math.max(0.01, dist);
      monster.chargeDir = { x: dx / d, z: dz / d }; // посоката се "заключва" — отскочи встрани!
      monster.chargeDist = 0;
      monster.chargeHit = false;
      monster.state = 'charge';
      monster.stateT = 0;
      playMonsterStep(1, panTo(MONSTER_POS.x, MONSTER_POS.z) * 0.6);
    }
  } else if (monster.state === 'charge') {
    updateCharge(dt, time, dist);
  } else if (monster.state === 'chargeEnd') {
    // спира се след удара
    monster.speedNow = Math.max(0, monster.speedNow - dt * 20);
    turnMonsterTo(toPlayer, dt, 4);
    animMonster(monster, 'stand', time, dt);
    if (monster.stateT > 0.7) {
      monster.state = 'chase';
      monster.stateT = 0;
      monster.lastKnown = { x: player.x, z: player.z };
      monster.lostT = 0;
    }
  } else if (monster.state === 'backoff') {
    // крачка назад, за да има място за скок
    const ax = MONSTER_POS.x - dx / Math.max(dist, 0.01);
    const az = MONSTER_POS.z - dz / Math.max(dist, 0.01);
    monsterMoveTo(ax, az, 2.5, dt);
    turnMonsterTo(toPlayer, dt, 8);
    animMonster(monster, 'walk', time, dt);
    if (dist > POUNCE_MIN + 0.3 || monster.stateT > 0.8) startPounce();
  } else if (monster.state === 'pounceWind') {
    // кляка и се засилва
    monster.speedNow = 0;
    turnMonsterTo(toPlayer, dt, 10);
    animMonster(monster, 'crouch', time, dt);
    if (monster.stateT >= POUNCE_WIND) startLeap();
  } else if (monster.state === 'leap') {
    updateLeap(dt, time);
  } else if (monster.state === 'pin') {
    updatePin(dt, time);
  } else if (monster.state === 'thrown' || monster.state === 'stunned') {
    if (monster.state === 'stunned') {
      animMonster(monster, 'stagger', time, dt);
      if (monster.stateT > monster.stunTime) {
        monster.state = 'chase';
        monster.stateT = 0;
        monster.lastKnown = { x: player.x, z: player.z };
        monster.lostT = 0;
      }
    } else {
      updateThrown(dt, time);
    }
  } else if (monster.state === 'toLocker') {
    // чу те как влизаш в шкафчето — идва бавно към него
    if (!hidden) {
      monster.state = 'chase';
      monster.lastKnown = { x: player.x, z: player.z };
      monster.lostT = 0;
    } else {
      const left = monsterGo(monster.lockerTarget.x, monster.lockerTarget.z, 2.3, dt);
      animMonster(monster, 'walk', time, dt);
      if (left < 0.45 || monster.stateT > 12) {
        monster.state = 'atLocker';
        monster.stateT = 0;
        monster.sniffT = 0.3;
        startLockerGame();
      }
    }
  } else if (monster.state === 'atLocker') {
    // стои пред шкафчето и души
    monster.speedNow = 0;
    if (hidden) turnMonsterTo(Math.atan2(hidden.x - MONSTER_POS.x, hidden.z - MONSTER_POS.z), dt, 4);
    animMonster(monster, 'sniff', time, dt);
    monster.sniffT -= dt;
    if (monster.sniffT <= 0) {
      monster.sniffT = 1.3 + Math.random() * 0.8;
      playSniff(1, panTo(MONSTER_POS.x, MONSTER_POS.z) * 0.5);
    }
    if (!lg.active && !hidden && monster.state === 'atLocker') {
      monster.state = 'search';
      monster.stateT = 0;
    }
  } else if (monster.state === 'feed') {
    // (смъртта се движи от updateDeath)
  } else if (monster.state === 'search') {
    // стои и "слуша", върти глава
    monster.speedNow = 0;
    monster.lookYaw = Math.sin(monster.stateT * 1.5) * 0.9;
    animMonster(monster, 'stand', time, dt);
    if (monster.stateT > (isM2 ? 6 : 4)) {
      monster.state = 'return';
      monster.stateT = 0;
      monster.path = [];
      if (isM2 || m1Roams()) monster.patrolTarget = pickPatrol();
      if (player.objective === 'escape2') {
        say(VOICE.lostM2);
        if (!player.readArchive && !player.saidThinkArchive) {
          player.saidThinkArchive = true;
          sayLater(VOICE.thinkArchive, 3.6);
        }
        setObjective(questObjective() || 'survive2');
      }
      if (player.objective === 'escape') {
        if (dist > 10) say(VOICE.lostIt);
        // след първото гонене — надолу
        if (!onLevel2(player.x) && !player.arrivedL2) {
          setObjective('goDown');
          sayLater(VOICE.goDown, 3.5);
        } else {
          setObjective(player.arrivedL2 ? 'explore' : 'survive');
        }
      }
    }
  } else if (monster.state === 'return') {
    const roams = isM2 || m1Roams();
    const target = roams ? (monster.patrolTarget || (isM2 ? M2_HOME : MONSTER_HOME)) : MONSTER_HOME;
    // към стръвта в пещта върви по-бързо (надушва я)
    const left = monsterGo(target.x, target.z, isM2 ? (target === FURNACE_BAIT ? 2.6 : 1.9) : MONSTER_WALK_SPEED, dt);
    animMonster(monster, 'walk', time, dt);
    // (ако не може да стигне — след малко се отказва и спира тук)
    monster.blockedT = monster.speedNow < 0.1 ? (monster.blockedT || 0) + dt : 0;
    if (isM2 && target === FURNACE_BAIT && left < 0.6) {
      monster.state = 'baitEat'; // влезе в пещта и почна да яде
      monster.stateT = 0;
    } else if (left < 0.3 || (roams && (monster.stateT > 45 || monster.blockedT > 3))) {
      monster.state = 'idle';
      monster.stateT = 0;
      monster.noticeT = 0;
      if (roams) {
        monster.baseYaw = target === M2_HOME ? 0 : monster.yaw;
        monster.idleT = isM2 ? 5 + Math.random() * 6 : 4 + Math.random() * 5;
      }
    }
  }
  if (monster.state !== 'search') monster.lookYaw *= Math.max(0, 1 - dt * 4);

  monster.group.position.set(MONSTER_POS.x, monster.state === 'leap' ? monster.leapHeight : 0, MONSTER_POS.z);
  monster.group.rotation.y = monster.yaw;

  // тежки стъпки
  monster.stepGap = (monster.stepGap || 0) - dt;
  if (monster.speedNow > 0.3) {
    const before = Math.floor(monster.walkPhase / Math.PI);
    monster.walkPhase += dt * (2 + monster.speedNow * (isM2 ? 1.0 : 1.6)); // второто крачи по-бавно и по-тежко
    if (Math.floor(monster.walkPhase / Math.PI) !== before && dist < 35 && monster.stepGap <= 0) {
      monster.stepGap = 0.2; // не повече от 5 стъпки в секунда (иначе звукът се задъхва)
      playMonsterStep((1 - dist / 35) ** 1.2, panTo(MONSTER_POS.x, MONSTER_POS.z) * 0.8);
    }
  }

  // диша тежко — чуваш го отдалече
  breathTimer -= dt;
  if (breathTimer <= 0) {
    breathTimer = monster.state === 'chase' ? 1.8 + Math.random() * 0.6 : 3.2 + Math.random() * 1.2;
    if (dist < 26) playBreath((1 - dist / 26) ** 1.3, panTo(MONSTER_POS.x, MONSTER_POS.z) * 0.8);
  }
  // ръмжи от време на време (и зейва с уста)
  growlTimer -= dt;
  if (growlTimer <= 0) {
    growlTimer = monster.state === 'chase' ? 4 + Math.random() * 3 : 7 + Math.random() * 7;
    if (dist < 30 && monster.state !== 'roar') {
      playGrowl((1 - dist / 30) ** 1.5, panTo(MONSTER_POS.x, MONSTER_POS.z) * 0.8);
      monster.gape = 1;
      breathTimer = Math.max(breathTimer, 2.5);
    }
  }

  // видя го за първи път
  if (!player.sawMonster && dist < 13 && player.z > GEN_ROOM.z0 - 3 &&
      lineClear(player.x, player.z, MONSTER_POS.x, MONSTER_POS.z)) {
    player.sawMonster = true;
    makeCheckpoint(); // ако умреш — почваш оттук
    playGrowl(1, panTo(MONSTER_POS.x, MONSTER_POS.z) * 0.6);
    say(VOICE.seeMonster);
    sayLater(VOICE.stayQuiet, 4.5);
    setObjective('survive');
  }
}

// =====================================================
//  СКОКЪТ: чудовището скача върху теб — натискай E!
// =====================================================
const POUNCE_MIN = 2.2;      // от колко близо може да скочи
const POUNCE_MAX = 8;        // от колко далеч
const POUNCE_WIND = 0.6;     // колко време се засилва (клякa)
const PIN_TIME = 5.5;        // колко време имаш да се измъкнеш
const STRUGGLE_PER_PRESS = 0.1;
const STRUGGLE_DECAY = 0.2;  // лентата пада сама, ако не натискаш
const SWIPE_DAMAGE = 18;     // 100 кръв → издържаш 5 удара, 6-ят те убива
const BITE_DAMAGE = 15;      // ако се измъкнеш — пак те е ухапало

const pin = { t: 0, meter: 0, biteT: 0, screechT: 0, saidMid: false, jolt: 0 };
const struggleEl = document.getElementById('struggle');
const struggleFill = document.getElementById('struggleFill');
const healthFill = document.getElementById('healthFill');
const headWorld = new THREE.Vector3();
let deathT = -1;
let checkpoint = null; // откъде почваш отново, ако умреш

// Решава дали да скочи (вместо да замахне)
function wantsPounce(dist, dt) {
  if (dist < POUNCE_MIN || dist > POUNCE_MAX) return false;
  if (!lineClear(MONSTER_POS.x, MONSTER_POS.z, player.x, player.z)) return false;
  if (monster.firstPounce) return true; // първата атака винаги е скок
  return monster.pounceCooldown <= 0 && Math.random() < dt * 0.4; // иначе — понякога
}

function startPounce() {
  monster.state = 'pounceWind';
  monster.stateT = 0;
  monster.firstPounce = false;
  monster.pounceCooldown = 12;
  playScreech(1, panTo(MONSTER_POS.x, MONSTER_POS.z) * 0.6);
  scareSpike = 1;
}

function startLeap() {
  monster.state = 'leap';
  monster.stateT = 0;
  monster.leapFrom = { x: MONSTER_POS.x, z: MONSTER_POS.z };
  // скача точно там, където си в момента
  monster.leapTo = { x: player.x, z: player.z };
  const d = Math.hypot(player.x - MONSTER_POS.x, player.z - MONSTER_POS.z);
  monster.leapTime = Math.max(0.35, Math.min(0.75, d / 10));
  playRoar(0.8, panTo(MONSTER_POS.x, MONSTER_POS.z) * 0.5);
}

function updateLeap(dt, time) {
  const u = Math.min(1, monster.stateT / monster.leapTime);
  MONSTER_POS.x = monster.leapFrom.x + (monster.leapTo.x - monster.leapFrom.x) * u;
  MONSTER_POS.z = monster.leapFrom.z + (monster.leapTo.z - monster.leapFrom.z) * u;
  monster.leapHeight = Math.sin(u * Math.PI) * 1.1;
  turnMonsterTo(Math.atan2(monster.leapTo.x - monster.leapFrom.x, monster.leapTo.z - monster.leapFrom.z), dt, 10);
  animMonster(monster, 'leap', time, dt);
  if (u >= 1) {
    monster.leapHeight = 0;
    const d = Math.hypot(player.x - MONSTER_POS.x, player.z - MONSTER_POS.z);
    if (d < 1.7 && !player.dead) {
      startPin();
    } else {
      // пропусна! (отскочи навреме) — малко се олюлява
      playMonsterStep(1, panTo(MONSTER_POS.x, MONSTER_POS.z) * 0.6);
      // ако е паднало в мебел/стена — връщаме го на последното свободно място
      if (!monsterCanStand(MONSTER_POS.x, MONSTER_POS.z)) {
        MONSTER_POS.x = monster.leapFrom.x + (monster.leapTo.x - monster.leapFrom.x) * 0.6;
        MONSTER_POS.z = monster.leapFrom.z + (monster.leapTo.z - monster.leapFrom.z) * 0.6;
      }
      monster.state = 'stunned';
      monster.stateT = 0;
      monster.stunTime = 1.0;
    }
  }
}

// Върху теб е
function startPin() {
  player.pinned = true;
  monster.state = 'pin';
  monster.stateT = 0;
  pin.t = 0;
  pin.meter = 0;
  pin.biteT = 0.4;
  pin.screechT = 0.9;
  pin.saidMid = false;
  pin.jolt = 0;
  // откъде дойде — оттам ще е тялото му
  const dx = monster.leapFrom.x - player.x;
  const dz = monster.leapFrom.z - player.z;
  const d = Math.max(0.01, Math.hypot(dx, dz));
  monster.pinDir = { x: dx / d, z: dz / d };
  playHit();
  hurtFlash = 1;
  camShake = 0.6;
  pushX = 0;
  pushZ = 0;
  struggleEl.classList.remove('hidden');
  say(PIN_LINES.start);
}

// Натисна E
function struggle() {
  if (!player.pinned) return;
  pin.meter = Math.min(1, pin.meter + STRUGGLE_PER_PRESS);
  pin.jolt = 0.15;
  playStruggle();
  if (pin.meter >= 1) breakFree(); // лентата се напълни — измъкна се!
}

function updatePin(dt, time) {
  pin.t += dt;
  pin.meter = Math.max(0, pin.meter - STRUGGLE_DECAY * dt);
  struggleFill.style.width = Math.round(pin.meter * 100) + '%';

  // тялото му е върху теб, главата — над лицето ти
  MONSTER_POS.x = player.x + monster.pinDir.x * 1.55;
  MONSTER_POS.z = player.z + monster.pinDir.z * 1.55;
  monster.yaw = Math.atan2(-monster.pinDir.x, -monster.pinDir.z);
  animMonster(monster, 'pin', time, dt);

  // пищи и хапе
  pin.screechT -= dt;
  if (pin.screechT <= 0) {
    pin.screechT = 1.4 + Math.random() * 0.6;
    if (Math.random() < 0.5) playScreech(1, (Math.random() - 0.5) * 0.4);
    else playRoar(0.9, (Math.random() - 0.5) * 0.3);
  }
  pin.biteT -= dt;
  if (pin.biteT <= 0) {
    pin.biteT = 0.35 + Math.random() * 0.3;
    playBite(0.7);
    camShake = Math.max(camShake, 0.2);
    hurtFlash = Math.max(hurtFlash, 0.5);
  }
  if (!pin.saidMid && pin.t > 2.6) {
    pin.saidMid = true;
    say(PIN_LINES.mid);
  }

  if (pin.t >= PIN_TIME) die();
}

// Камерата, докато лежиш под него — гледаш нагоре към лицето му
function updatePinCamera(dt) {
  pin.jolt = Math.max(0, pin.jolt - dt);
  camera.position.set(player.x, 0.35 + pin.jolt * 0.3, player.z);
  monster.head.getWorldPosition(headWorld);
  camera.lookAt(headWorld);
  camera.rotation.z += Math.sin(pin.t * 30) * 0.03 + (Math.random() - 0.5) * pin.jolt * 0.4;
}

// Измъкна се!
function breakFree() {
  player.pinned = false;
  struggleEl.classList.add('hidden');
  playShove();
  say(PIN_LINES.free);
  damagePlayer(BITE_DAMAGE, false);
  // гледаш към него, когато ставаш
  player.yaw = Math.atan2(-(MONSTER_POS.x - player.x), -(MONSTER_POS.z - player.z));
  player.pitch = 0;
  player.eye = 0.4;
  // отхвърляш го назад
  monster.state = 'thrown';
  monster.stateT = 0;
  monster.stunTime = 1.6;
  scareSpike = 1;
}

// Отхвърлено назад — после малко замаяно
function updateThrown(dt, time) {
  if (monster.stateT < 0.4) {
    const sp = 6 * (1 - monster.stateT / 0.4);
    const nx = MONSTER_POS.x + monster.pinDir.x * sp * dt;
    const nz = MONSTER_POS.z + monster.pinDir.z * sp * dt;
    if (monsterCanStand(nx, MONSTER_POS.z)) MONSTER_POS.x = nx;
    if (monsterCanStand(MONSTER_POS.x, nz)) MONSTER_POS.z = nz;
  }
  // ако е останало в мебел — избутваме го навън
  if (!monsterCanStand(MONSTER_POS.x, MONSTER_POS.z)) {
    MONSTER_POS.x += monster.pinDir.x * dt * 3;
    MONSTER_POS.z += monster.pinDir.z * dt * 3;
  }
  animMonster(monster, 'stagger', time, dt);
  if (monster.stateT > 0.4 + monster.stunTime) {
    monster.state = 'chase';
    monster.stateT = 0;
    monster.lastKnown = { x: player.x, z: player.z };
    monster.lostT = 0;
  }
}

// Губиш кръв
function damagePlayer(amount, canKill = true) {
  if (cartState.pushing) stopPushing(); // удари те — пускаш количката
  player.health = Math.max(canKill ? 0 : 1, player.health - amount);
  updateHealthBar();
  if (player.health <= 0) die();
}

function updateHealthBar() {
  healthFill.style.width = Math.max(0, player.health) + '%';
}

// =====================================================
//  СМЪРТ
// =====================================================
function die() {
  if (player.dead) return;
  player.dead = true;
  player.pinned = false;
  struggleEl.classList.add('hidden');
  deathT = 0;
  monster.state = 'feed';
  monster.stateT = 0;
  if (!monster.pinDir) monster.pinDir = { x: Math.sin(monster.yaw), z: Math.cos(monster.yaw) };
  stopVoice();
  say(PIN_LINES.die);
  playRoar(1, 0);
  playBite(1);
  hurtFlash = 1;
  camShake = 1;
}

function updateDeath(dt, time) {
  if (deathT < 0) return;
  deathT += dt;
  hurtFlash = 1;
  // чудовището "яде"
  MONSTER_POS.x = player.x + monster.pinDir.x * 1.55;
  MONSTER_POS.z = player.z + monster.pinDir.z * 1.55;
  animMonster(monster, 'pin', time * 0.7, dt);
  // падаш на пода, светът се накланя
  const k = Math.min(1, deathT / 1.2);
  camera.position.set(player.x, 0.35 - k * 0.15, player.z);
  monster.head.getWorldPosition(headWorld);
  camera.lookAt(headWorld);
  camera.rotation.z += k * 0.9;
  if (deathT > 0.5 && deathT - dt <= 0.5) playBite(1);
  if (deathT > 1.0 && deathT - dt <= 1.0) playBite(0.8);
  if (deathT > 1.8) {
    deathT = -1;
    gameState = 'dead';
    stopThreat();
    stopAmbience();
    stopVoice();
    showScreen('deathScreen');
    if (document.pointerLockElement) document.exitPointerLock();
  }
}

// Запазва точката, откъдето почваш, ако умреш
function makeCheckpoint() {
  checkpoint = makeSaveData();
}

function resetPounce() {
  resetLockers();
  player.pinned = false;
  player.dead = false;
  deathT = -1;
  struggleEl.classList.add('hidden');
  updateHealthBar();
}

// Удар: червено на екрана, трепери, отхвърля те назад
function updateHurt(dt) {
  if (hurtFlash > 0) hurtFlash = Math.max(0, hurtFlash - dt * 1.4);
  // колкото по-малко кръв имаш, толкова по-червени са краищата на екрана
  const low = Math.max(0, 1 - player.health / 100) * 0.55;
  hurtEl.style.opacity = Math.max(hurtFlash, low).toFixed(2);
  if (camShake > 0) {
    camShake = Math.max(0, camShake - dt);
    const k = camShake * 0.25;
    camera.position.x += (Math.random() - 0.5) * k;
    camera.position.y += (Math.random() - 0.5) * k;
    camera.rotation.z = (Math.random() - 0.5) * k * 0.6;
  }
  if (Math.abs(pushX) + Math.abs(pushZ) > 0.05) {
    const sx = pushX * dt;
    const sz = pushZ * dt;
    if (canStand(player.x + sx, player.z, player.y)) player.x += sx;
    if (canStand(player.x, player.z + sz, player.y)) player.z += sz;
    pushX *= Math.max(0, 1 - dt * 6);
    pushZ *= Math.max(0, 1 - dt * 6);
  }
}

// =====================================================
//  СТРАХЪТ: сърцето, звукът при чудовището, атмосферата
// =====================================================
// Вижда ли играчът точката (x, z)? (няма стена или затворена врата между тях)
function canSee(x, z) {
  return lineClear(player.x, player.z, x, z);
}

// Докъде виждаш в тъмното? (зависи от тока, етажа и дали фенерът свети натам)
function sightRange(cosToTarget) {
  const onL2 = onLevel2(player.x);
  let range = onL2 ? (player.powerOn && player.genRepaired ? 15 : 9) : (player.powerOn ? 18 : 11);
  if (player.flashOn && cosToTarget > Math.cos(0.42)) range = Math.max(range, onL2 ? 17 : 21);
  if (monster.kind === 2) range += 3; // светещите червени очи и пукнатини се виждат отдалече
  return range;
}

// Гледаш ли към чудовището в момента — и наистина ли го ВИЖДАШ?
// (преди музиката тръгваше, щом е в края на тъмния коридор, без да го виждаш)
function lookingAtMonster() {
  if (!monster.group.visible) return false;
  const dx = MONSTER_POS.x - player.x;
  const dz = MONSTER_POS.z - player.z;
  const dist = Math.hypot(dx, dz);
  if (dist > 28) return false;
  // посоката, накъдето гледаш
  const fx = -Math.sin(player.yaw);
  const fz = -Math.cos(player.yaw);
  const cos = (dx * fx + dz * fz) / Math.max(0.01, dist);
  if (cos < Math.cos(0.75)) return false; // извън погледа
  if (dist > sightRange(cos)) return false; // твърде далеч в тъмното
  return canSee(MONSTER_POS.x, MONSTER_POS.z);
}

let heartTimer = 0;
let heartLevel = 0;      // 0 = спокойно, 1 = сърцето ще изскочи
let threatHold = 0;      // колко още да звучи "страшният" звук, след като не го виждаш
let lastSeenAgo = 999;   // преди колко секунди го видя за последно
let eerieTimer = 20;
let threatBeat = 0;
let fearLos = false;
let fearLosT = 0;

function updateFear(dt) {
  // --- колко близо е чудовището? ---
  let near = 0;
  let seen = false;
  if (monster.group.visible) {
    const dist = Math.hypot(player.x - MONSTER_POS.x, player.z - MONSTER_POS.z);
    // сърцето: ако няма как да го видиш (стена), усещаш го само отблизо
    fearLosT -= dt;
    if (fearLosT <= 0) {
      fearLosT = 0.2;
      fearLos = dist < 26 && canSee(MONSTER_POS.x, MONSTER_POS.z);
    }
    near = fearLos ? Math.max(0, Math.min(1, 1 - (dist - 2) / 24)) : Math.max(0, Math.min(1, 1 - (dist - 2) / 12)) * 0.7;
    seen = lookingAtMonster();
  }
  // сцената в лабораторията сама казва колко е страшно
  if (labScene.active) {
    near = labScene.near;
    seen = labScene.seen;
  }
  if (furnace.active) {
    near = furnace.near;
    seen = false;
  }
  if (ending.active) {
    near = 0;
    seen = false;
  }
  // на камерите: докато го гледаш на камера 4 — също страшно
  if (viewingCams && camIndex === MONSTER_CAM) {
    if (camScene.stage <= 1) near = Math.max(near, 0.45);
    if (camScene.stage === 2 || camScene.stage === 3) {
      near = 1;
      seen = true;
    }
  }

  // --- докато те гони, музиката не спира ---
  if (monster.group.visible && ['roar', 'chase', 'attack', 'backoff', 'pounceWind', 'leap', 'pin', 'thrown', 'stunned', 'feed', 'toLocker', 'atLocker', 'chargeWind', 'charge', 'chargeEnd'].includes(monster.state) && !monster.investigating) {
    threatHold = Math.max(threatHold, 5);
  }

  // --- рев: всичко избухва веднага ---
  if (scareSpike > 0) {
    scareSpike = 0;
    threatHold = 8;
    heartLevel = Math.max(heartLevel, 0.85);
    lastSeenAgo = 0; // да не удари и "видях го" веднага след рева
  }

  // --- звукът, когато го видиш ---
  if (seen) {
    if (lastSeenAgo > 12) playSting(viewingCams ? 0.6 : 1); // първо виждане — рязък удар
    lastSeenAgo = 0;
    threatHold = 6;
  } else {
    lastSeenAgo += dt;
    threatHold = Math.max(0, threatHold - dt);
  }
  setThreatLevel(threatHold > 0 ? 0.6 + near * 0.4 : 0);
  // барабанът в ритъм — по-бързо, колкото е по-близо
  if (threatHold > 0) {
    threatBeat -= dt;
    if (threatBeat <= 0) {
      threatBeat = 0.62 - near * 0.27;
      playThreatHit(Math.min(1, threatHold / 3) * (0.5 + near * 0.5));
    }
  }

  // --- сърцето: колкото по-близо, толкова по-бързо и по-силно ---
  const target = Math.max(near, seen ? 0.6 : 0, threatHold > 0 ? 0.4 : 0);
  heartLevel += (target - heartLevel) * Math.min(1, dt * (target > heartLevel ? 2 : 0.4));
  if (heartLevel > 0.08) {
    heartTimer -= dt;
    if (heartTimer <= 0) {
      const bpm = 65 + heartLevel * 95; // от 65 до 160 удара в минута
      heartTimer = 60 / bpm;
      playHeartbeat(0.25 + heartLevel * 0.75);
    }
  }

  // --- тихата атмосфера: от време на време далечен стъклен тон ---
  eerieTimer -= dt;
  if (eerieTimer <= 0) {
    eerieTimer = 25 + Math.random() * 25;
    if (threatHold <= 0) playEerieTone();
  }
}

function resetFear() {
  scareSpike = 0;
  monster.roarT = 0;
  monster.roarCooldown = 0;
  resetMonsterAI();
  hurtFlash = 0;
  camShake = 0;
  pushX = 0;
  pushZ = 0;
  heartLevel = 0;
  heartTimer = 0;
  threatHold = 0;
  lastSeenAgo = 999;
  setThreatLevel(0);
}

// Колко далеч те чува (метри)
const HEAR_RUN = 20;
const HEAR_WALK = 11;
const HEAR_CROUCH = 4.5;

// Чудовището те чу и реве
function roarAtPlayer(dist) {
  monster.roarT = ROAR_TIME;
  monster.roarCooldown = 10;
  breathTimer = ROAR_TIME + 1;
  growlTimer = Math.max(growlTimer, ROAR_TIME + 3);
  playRoar(Math.max(0.45, 1 - dist / 40), panTo(MONSTER_POS.x, MONSTER_POS.z) * 0.7);
  landDip = 0.06;
  scareSpike = 1; // музиката и сърцето — веднага
}
const ROAR_TIME = 2.3;
let scareSpike = 0;

// Отляво (-1) или отдясно (1) спрямо накъдето гледаш е точката (x, z)?
function panTo(x, z) {
  const dx = x - player.x;
  const dz = z - player.z;
  const d = Math.max(1, Math.hypot(dx, dz));
  const right = { x: Math.cos(player.yaw), z: -Math.sin(player.yaw) };
  return Math.max(-1, Math.min(1, (dx * right.x + dz * right.z) / d));
}

// =====================================================
//  ДВЕ МЕСТА ИЗВЪН КАРТАТА — виждат се само на камерите
//  (мазето на ниво 2 и килиите в Сектор B)
// =====================================================
const setFloorMat = new THREE.MeshLambertMaterial({ color: 0x3a3833 });
const setWallMat = new THREE.MeshLambertMaterial({ map: wallTex });
function buildSet(x0, z0, w, d) {
  const h = WALL_H;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), setFloorMat);
  fl.rotation.x = -Math.PI / 2;
  fl.position.set(x0 + w / 2, 0, z0 + d / 2);
  scene.add(fl);
  const ce = fl.clone();
  ce.rotation.x = Math.PI / 2;
  ce.position.y = h;
  scene.add(ce);
  for (const [cx, cz, ww, dd] of [
    [x0 + w / 2, z0 - 0.15, w, 0.3], [x0 + w / 2, z0 + d + 0.15, w, 0.3],
    [x0 - 0.15, z0 + d / 2, 0.3, d], [x0 + w + 0.15, z0 + d / 2, 0.3, d],
  ]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(ww, h, dd), setWallMat);
    wall.position.set(cx, h / 2, cz);
    scene.add(wall);
  }
}
const setLights = [];
function setLight(color, x, y, z, power) {
  const l = new VLamp(color, power, 14, 2);
  l.position.set(x, y, z);
  scene.add(l);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color }));
  bulb.position.set(x, y + 0.15, z);
  scene.add(bulb);
  setLights.push({ light: l, power, flicker: 0 });
}

// --- Мазето (ниво 2, склад Б) ---
const BASE = { x0: 400, z0: 0, w: 12, d: 10 };
buildSet(BASE.x0, BASE.z0, BASE.w, BASE.d);
setLight(0xffc880, BASE.x0 + 5, 2.6, BASE.z0 + 5, 3);
for (const sx of [1.5, 3, 4.5]) {
  const sh = makeShelf();
  sh.position.set(BASE.x0 + sx, 0, BASE.z0 + 0.25);
  scene.add(sh);
}
for (const [cx, cz, s] of [[BASE.x0 + 10.8, BASE.z0 + 8.8, 0.8], [BASE.x0 + 10, BASE.z0 + 9.1, 0.6], [BASE.x0 + 0.8, BASE.z0 + 9, 0.7]]) {
  const c = makeCrate(s);
  c.position.set(cx, 0, cz);
  scene.add(c);
}
const bBarrel = makeBarrel();
bBarrel.position.set(BASE.x0 + 0.8, 0, BASE.z0 + 5);
scene.add(bBarrel);
for (const py of [2.5, 2.75]) {
  const pipe = makePipe(BASE.w, 0.07);
  pipe.position.set(BASE.x0 + BASE.w / 2, py, BASE.z0 + 0.15);
  scene.add(pipe);
}
const camCorpse = makeCorpse();
camCorpse.position.set(BASE.x0 + 4, 0, BASE.z0 + 7);
camCorpse.rotation.y = 2.4;
scene.add(camCorpse);
const baseBlood = makePuddle(2.6, 1.8, 0x2a0806);
baseBlood.position.set(BASE.x0 + 4, 0.02, BASE.z0 + 6.8);
scene.add(baseBlood);
// второ тяло до стената
const camCorpse2 = makeCorpse();
camCorpse2.position.set(BASE.x0 + 9, 0, BASE.z0 + 2);
camCorpse2.rotation.y = -0.7;
scene.add(camCorpse2);

const camMonster = makeMonster();
const EAT_POS = { x: BASE.x0 + 4.6, z: BASE.z0 + 6.1 };
const STARE_POS = { x: BASE.x0 + 9.6, z: BASE.z0 + 2.6 };
camMonster.lookYaw = 0;
camMonster.tw = { roll: 0, yaw: 0 };
scene.add(camMonster.group);

// --- Килиите в Сектор B ---
const CELLS = { x0: 400, z0: 30, w: 12, d: 10 };
buildSet(CELLS.x0, CELLS.z0, CELLS.w, CELLS.d);
setLight(0xcfe0ff, CELLS.x0 + 6, 2.7, CELLS.z0 + 6, 3);
for (const [i, cx] of [[1, CELLS.x0 + 3], [2, CELLS.x0 + 9]]) {
  // решетките отпред, вратата (средата) е отворена
  for (const side of [-1, 1]) {
    const bars = makeBars(1.4);
    bars.position.set(cx + side * 1.6, 0, CELLS.z0 + 3.5);
    scene.add(bars);
  }
  const door = makeBars(1.6);
  door.position.set(cx - 0.8 + 0.1, 0, CELLS.z0 + 3.5 + 0.8);
  door.rotation.y = -Math.PI / 2 + 0.3;
  scene.add(door);
  const sign = makeSign(['SUBJECT 0' + i], 1.4);
  sign.position.set(cx, 2.75, CELLS.z0 + 3.56);
  scene.add(sign);
  const bed = makeBed(true);
  bed.position.set(cx + 0.9, 0, CELLS.z0 + 1.1);
  bed.rotation.y = i === 1 ? 0.3 : -0.2;
  scene.add(bed);
  for (const [sy, sx] of [[1.2, -1.2], [1.9, 0.4]]) {
    const sc = makeScratches();
    sc.position.set(cx + sx, sy, CELLS.z0 + 0.03);
    scene.add(sc);
  }
  // стени между килиите
  const div = new THREE.Mesh(new THREE.BoxGeometry(0.2, WALL_H, 3.5), setWallMat);
  div.position.set(cx + 3, WALL_H / 2, CELLS.z0 + 1.75);
  scene.add(div);
}
const cellCorpse = makeCorpse();
cellCorpse.position.set(CELLS.x0 + 6.5, 0, CELLS.z0 + 6.5);
cellCorpse.rotation.y = 1.2;
scene.add(cellCorpse);
const cellBlood = makePuddle(2, 1.3, 0x2a0806);
cellBlood.position.set(CELLS.x0 + 6.6, 0.02, CELLS.z0 + 6.4);
scene.add(cellBlood);

// =====================================================
//  ОХРАНИТЕЛНИТЕ КАМЕРИ
// =====================================================
function secCam(name, pos, look) {
  const cam = new THREE.PerspectiveCamera(62, 1, 0.05, 60);
  cam.position.set(pos[0], pos[1], pos[2]);
  cam.lookAt(look[0], look[1], look[2]);
  return { name, cam };
}
const SEC_CAMS = [
  secCam('CAM 1 — LEVEL 1 / WEST CORRIDOR', [32.4, 2.7, 3.4], [29.5, 0.4, 28]),
  secCam('CAM 2 — GENERATOR ROOM', [GEN_ROOM.x0 + 0.4, 2.7, GEN_ROOM.z0 + 0.4], [GEN_POS.x, 0.6, GEN_POS.z]),
  secCam('CAM 3 — STAIRS / LEVEL 2 ACCESS', [STAIRS.x0 + 0.4, 2.7, STAIRS.z0 + 0.4], [HOLE.x0, 0.3, HOLE.z1]),
  secCam('CAM 4 — LEVEL 2 / STORAGE B', [BASE.x0 + 11.6, 2.75, BASE.z0 + 0.4], [EAT_POS.x, 0.6, EAT_POS.z]),
  secCam('CAM 5 — SECTOR B / CONTAINMENT', [CELLS.x0 + 11.6, 2.75, CELLS.z0 + 9.6], [CELLS.x0 + 5.5, 1.0, CELLS.z0 + 2.5]),
];
const MONSTER_CAM = 3;

let viewingCams = false;
let camIndex = 0;
// Сцената на камера 4: 0 яде, 1 видя го (трябва да смениш камерата), 2 гледа те, 3 "SIGNAL LOST", 4 изчезна
const camScene = { stage: 0, watch: 0, away: false, t: 0 };
let camNoiseLevel = 0.12;

const camHud = document.getElementById('camHud');
const camNoiseCanvas = document.getElementById('camNoise');
const camNoiseCtx = camNoiseCanvas.getContext('2d');
const camLostEl = document.getElementById('camLost');

function resetCamScene() {
  camScene.stage = 0;
  camScene.watch = 0;
  camScene.away = false;
  camScene.t = 0;
  camMonster.group.visible = true;
  camMonster.group.position.set(EAT_POS.x, 0, EAT_POS.z);
  camMonster.group.rotation.y = Math.atan2(-0.6, 0.9); // с гръб към камерата, над тялото
}

function enterCams() {
  viewingCams = true;
  camIndex = 0;
  hud.style.visibility = 'hidden';
  camHud.classList.remove('hidden');
  camLostEl.classList.add('hidden');
  canvas.style.filter = 'grayscale(1) contrast(1.3) brightness(1.15)';
  for (const c of SEC_CAMS) {
    c.cam.aspect = camera.aspect;
    c.cam.updateProjectionMatrix();
  }
  playCamClick();
  showCam();
}

function exitCams() {
  if (!viewingCams) return;
  viewingCams = false;
  hud.style.visibility = '';
  camHud.classList.add('hidden');
  canvas.style.filter = '';
  playCamClick();
  // ако излезеш точно когато то гледа в камерата — сцената свършва
  if (camScene.stage === 2 || camScene.stage === 3) finishCamScene();
}

function switchCam(dir) {
  if (camScene.stage === 3) return; // докато е "SIGNAL LOST"
  if (camIndex === MONSTER_CAM && camScene.stage === 1) camScene.away = true;
  camIndex = (camIndex + dir + SEC_CAMS.length) % SEC_CAMS.length;
  playCamClick();
  playStatic(0.12, 0.6);
  camNoiseLevel = 0.6;
  showCam();
  // връщаш се на камера 4 — а то вече те чака
  if (camIndex === MONSTER_CAM && camScene.stage === 1 && camScene.away) {
    camScene.stage = 2;
    camScene.t = 0;
    camMonster.group.position.set(STARE_POS.x, 0, STARE_POS.z);
    const c = SEC_CAMS[MONSTER_CAM].cam.position;
    camMonster.group.rotation.y = Math.atan2(c.x - STARE_POS.x, c.z - STARE_POS.z);
  }
}

function showCam() {
  document.getElementById('camName').textContent = SEC_CAMS[camIndex].name;
}

function finishCamScene() {
  camScene.stage = 4;
  camMonster.group.visible = false;
  camLostEl.classList.add('hidden');
  if (!player.camsDone) {
    player.camsDone = true;
    sayLater(VOICE.camGone, 0.4);
    later(() => {
      showToast('RADIO ROOM DOOR UNLOCKED');
      playLever();
      say(VOICE.doorsOpen);
      if (['command', 'cams'].includes(player.objective)) setObjective('radio');
    }, 5);
  }
}

function updateCams(dt, time) {
  // часът долу вляво
  const sec = 3 * 3600 + 17 * 60 + Math.floor(player.playTime);
  const hh = String(Math.floor(sec / 3600)).padStart(2, '0');
  const mm = String(Math.floor(sec / 60) % 60).padStart(2, '0');
  const ss = String(sec % 60).padStart(2, '0');
  document.getElementById('camTime').textContent = `14.XI.1986   ${hh}:${mm}:${ss}`;

  // чудовището на камера 4
  if (camScene.stage <= 1) animMonster(camMonster, 'eat', time, dt);
  if (camScene.stage === 2) animMonster(camMonster, 'stare', time, dt);

  if (camIndex === MONSTER_CAM) {
    if (camScene.stage === 0) {
      camScene.watch += dt;
      if (camScene.watch > 2.5) {
        camScene.stage = 1;
        say(VOICE.camMonster);
      }
    } else if (camScene.stage === 2) {
      camScene.t += dt;
      camNoiseLevel = Math.max(camNoiseLevel, 0.15 + camScene.t * 0.15);
      if (camScene.t > 1.8) {
        camScene.stage = 3;
        camScene.t = 0;
        playStatic(1.4, 1.2);
        playGrowl(0.4, 0);
        camMonster.group.visible = false;
        camLostEl.classList.remove('hidden');
      }
    }
  }
  if (camScene.stage === 3) {
    camScene.t += dt;
    camNoiseLevel = 1;
    if (camScene.t > 1.6) finishCamScene();
  }

  // шумът върху картината
  camNoiseLevel += (0.12 - camNoiseLevel) * Math.min(1, dt * 3);
  if (camScene.stage === 3) camNoiseLevel = 1;
  camNoiseCanvas.style.opacity = camNoiseLevel.toFixed(2);
  const img = camNoiseCtx.createImageData(160, 100);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() * 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  camNoiseCtx.putImageData(img, 0, 0);
}

// =====================================================
//  РАДИОТО — опит да извикаш помощ
// =====================================================
let radioT = -1; // > = 0, докато върви сцената
const RADIO_EVENTS = [
  { t: 0, fn: () => say(VOICE.radioStart) },
  { t: 2.2, fn: () => playRadioTune() },
  { t: 4.8, fn: () => { setRadioStaticLevel(0.5); say(RADIO_LINES[0], { radio: true }); } },
  { t: 9.6, fn: () => say(RADIO_LINES[1], { radio: true }) },
  { t: 14.4, fn: () => { setRadioStaticLevel(0.3); say(VOICE.radioAnswer); } },
  { t: 17.6, fn: () => cutThePower() },
  { t: 19.8, fn: () => say(VOICE.powerCut) },
  { t: 23.2, fn: () => { say(VOICE.atGenerator); setObjective('power2'); } },
];
let radioNext = 0;

function startRadioCall() {
  player.radioUsed = true;
  radioT = 0;
  radioNext = 0;
  startRadioStatic();
  radioStation.lampMat.color.setHex(0xffb040);
  if (player.objective === 'radio') setObjective('call');
}

// Точно преди да кажеш нещо — токът спира. Чудовището е при генератора.
function cutThePower() {
  stopVoice();
  stopRadioStatic();
  playPowerDown();
  radioStation.lampMat.color.setHex(0x221a10);
  smashGenerator();
  setPower(false, true);
}

function updateRadio(dt) {
  if (radioT < 0) return;
  radioT += dt;
  while (radioNext < RADIO_EVENTS.length && radioT >= RADIO_EVENTS[radioNext].t) {
    RADIO_EVENTS[radioNext].fn();
    radioNext++;
  }
  if (radioNext >= RADIO_EVENTS.length) radioT = -1;
}

// =====================================================
//  ЧУДОВИЩЕТО РАЗБИВА ВРАТАТА НА СТЪЛБИТЕ
// =====================================================
let stairsT = -1;
let stairsNext = 0;
function bangVolume() {
  const d = Math.hypot(player.x - STAIRS_DOOR.cellX, player.z - STAIRS_DOOR.cellZ);
  return Math.max(0.6, 1 - d / 90);
}
// удар по вратата: звук + целият коридор трепери (колкото си по-близо — повече)
function stairsBang(k = 1) {
  const v = bangVolume() * k;
  playBang(v, panTo(STAIRS_DOOR.cellX, STAIRS_DOOR.cellZ) * 0.7);
  camShake = Math.max(camShake, 0.12 + v * 0.25);
}
const STAIRS_EVENTS = [
  { t: 0, fn: () => stairsBang(1) },
  { t: 1.4, fn: () => stairsBang(1.05) },
  { t: 1.9, fn: () => say(VOICE.bangWhat) },
  { t: 3.0, fn: () => stairsBang(1.15) },
  { t: 3.55, fn: () => stairsBang(1.25) },
  { t: 4.2, fn: () => {
    const v = bangVolume();
    playDoorCrash(Math.min(1.3, v * 1.3), panTo(STAIRS_DOOR.cellX, STAIRS_DOOR.cellZ) * 0.7);
    camShake = Math.max(camShake, 0.3 + v * 0.45);
    breakStairsDoor();
  } },
  { t: 5.0, fn: () => playRoar(bangVolume(), panTo(STAIRS_DOOR.cellX, STAIRS_DOOR.cellZ) * 0.7) },
  { t: 7.4, fn: () => say(VOICE.onOurFloor) },
  { t: 13, fn: () => { if (player.objective === 'radio') say(VOICE.hurry); } },
];

function breakStairsDoor(instant = false) {
  player.stairsBroken = true;
  // чудовището я блъска откъм стълбите — пада към коридора
  breakDoor(STAIRS_DOOR, STAIRS_DOOR.cellX + CELL, STAIRS_DOOR.cellZ, instant);
  STAIRS_DOOR.locked = false;
  stairsTrail.visible = true;
}

function updateStairsEvent(dt) {
  if (!player.stairsStarted) {
    const d = Math.hypot(player.x - RADIO_DOOR.cellX, player.z - RADIO_DOOR.cellZ);
    const inCommand = player.x > CMD.x0 && player.x < CMD.x1 && player.z > CMD.z0 && player.z < CMD.z1;
    if (player.camsDone && !viewingCams && !inCommand && d < 15) {
      player.stairsStarted = true;
      stairsT = 0;
      stairsNext = 0;
    }
    return;
  }
  if (stairsT < 0) return;
  stairsT += dt;
  while (stairsNext < STAIRS_EVENTS.length && stairsT >= STAIRS_EVENTS[stairsNext].t) {
    STAIRS_EVENTS[stairsNext].fn();
    stairsNext++;
  }
  if (stairsNext >= STAIRS_EVENTS.length) stairsT = -1;
}

// Всичко от етап 8 обратно в началото (нова игра / зареждане)
function resetStage8() {
  resetLabScene(); // първо — връща Обект 01 като "чудовището"
  resetFurnaceQuest();
  resetEnding();
  noteOnClose = null;
  if (viewingCams) exitCams();
  resetFear();
  resetPounce();
  resetCamScene();
  radioT = -1;
  stairsT = -1;
  stopRadioStatic();
  radioStation.lampMat.color.setHex(0x221a10);
  monster.group.visible = false;
  generator.group.rotation.set(0, 0, 0);
  stairsTrail.visible = false;
  STAIRS_DOOR.locked = true;
  resetLevelMove();
  applyInventoryState();
  applyPuzzleState();
}

// След зареждане — светът да изглежда както в записа
function applyStage8State() {
  if (player.stairsStarted && !player.stairsBroken) player.stairsBroken = true;
  if (player.stairsBroken) breakStairsDoor(true);
  if (player.radioUsed && !player.genSmashed) {
    player.genSmashed = true;
    if (['radio', 'call'].includes(player.objective)) setObjective('power2');
  }
  if (player.genSmashed) smashGenerator();
  if (player.camsDone) {
    camScene.stage = 4;
    camMonster.group.visible = false;
  }
}

resetCamScene();

// =====================================================
//  ЕТАЖ 2 — МАЗЕТО
//  В общата карта е вдясно (колони 50..94), x = 150..285 м.
//  Стълбите не са истински — слизаш с "преход" (екранът потъмнява).
// =====================================================
const L2_X0 = L2_OFF * CELL;           // 150 м — оттук нататък е етаж 2
function onLevel2(x) {
  return x >= L2_X0 - 5;
}

// Лампите в мазето (не зависят от тока горе)
const l2Lights = [];
function l2Lamp(color, x, y, z, power, distance, mode = 'steady', bulb = true) {
  const l = new VLamp(color, power, distance, 2);
  l.position.set(x, y, z);
  scene.add(l);
  let bulbMat = null;
  if (bulb) {
    bulbMat = new THREE.MeshBasicMaterial({ color });
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), bulbMat);
    b.position.set(x, y + 0.12, z);
    scene.add(b);
  }
  l2Lights.push({ light: l, power, mode, flicker: 0, phase: Math.random() * 6, bulbMat, color });
  return l;
}

// Помощник: нещо с колизия (място по X и Z, размери w x d)
function put(obj, x, z, rotY, w, d) {
  place(obj, x, z, rotY);
  if (w) addSolid(x, z, w, d);
  return obj;
}
function bloodAt(x, z, w = 1.5, d = 1) {
  const p = makePuddle(w, d, 0x3a0806);
  p.position.x = x;
  p.position.z = z;
  p.rotation.z = Math.random() * 3;
  scene.add(p);
}
function papersIn(R, n) {
  for (let i = 0; i < n; i++) {
    const p = makeLoosePaper();
    p.position.set(R.x0 + 1 + Math.random() * (R.x1 - R.x0 - 2), 0.005 + i * 0.0005, R.z0 + 1 + Math.random() * (R.z1 - R.z0 - 2));
    scene.add(p);
  }
}
function wallSign(lines, x, y, z, rotY, width = 1.6) {
  const sgn = makeSign(lines, width);
  sgn.position.set(x, y, z);
  sgn.rotation.y = rotY;
  scene.add(sgn);
}
// Тръба покрай стена: от (x0,z0) до (x1,z1) на височина y
function pipeRun(x0, z0, x1, z1, y, r = 0.08) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const p = makePipe(len, r);
  p.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
  if (Math.abs(z1 - z0) > Math.abs(x1 - x0)) {
    p.rotation.set(Math.PI / 2, 0, 0); // по дължина на Z
  }
  scene.add(p);
}

// ---------- Стъкло между килиите и наблюдението (квадратчета "G") ----------
function buildWindow(col, row) {
  const { x, z } = cellCenter(col, row);
  const lower = new THREE.Mesh(new THREE.BoxGeometry(CELL, 1.0, CELL), wallMat);
  lower.position.set(x, 0.5, z);
  scene.add(lower);
  const upper = new THREE.Mesh(new THREE.BoxGeometry(CELL, WALL_H - 2.3, CELL), wallMat);
  upper.position.set(x, 2.3 + (WALL_H - 2.3) / 2, z);
  scene.add(upper);
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(CELL, 1.3),
    new THREE.MeshLambertMaterial({ color: 0x9fc4d0, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
  );
  glass.position.set(x, 1.65, z);
  glass.rotation.y = Math.PI / 2;
  scene.add(glass);
  // рамка
  const frame = new THREE.MeshLambertMaterial({ color: 0x2a2c2a });
  for (const dz of [-CELL / 2 + 0.05, CELL / 2 - 0.05]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.3, 0.1), frame);
    f.position.set(x, 1.65, z + dz);
    scene.add(f);
  }
  // пукнатина на едно от стъклата
  if (row === 27) {
    const crack = makeScratches();
    crack.position.set(x - 0.01, 1.7, z);
    crack.rotation.y = -Math.PI / 2;
    scene.add(crack);
  }
}

// ---------- Тръби по таваните на коридорите ----------
pipeRun(53 * CELL, 60.35, 84 * CELL, 60.35, 2.75, 0.09);
pipeRun(53 * CELL, 60.65, 84 * CELL, 60.65, 2.5, 0.06);
pipeRun(54 * CELL, 30.35, 83 * CELL, 30.35, 2.75, 0.09);
pipeRun(54 * CELL, 32.6, 83 * CELL, 32.6, 2.6, 0.06);
pipeRun(228.35, 33, 228.35, 60, 2.75, 0.09);
// решетки на вентилацията по коридорите
for (const [x, z, ry] of [[175, 63 - 0.03, Math.PI], [210, 30.03, 0], [235, 63 - 0.03, Math.PI], [230.97, 45, -Math.PI / 2]]) {
  const v = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.05), new THREE.MeshLambertMaterial({ color: 0x1e1e1c }));
  v.position.set(x, 2.5, z);
  v.rotation.y = ry;
  scene.add(v);
}
// локви в коридорите
for (const [x, z] of [[170, 61.5], [196, 62], [229.5, 47], [214, 31.5], [240, 61]]) {
  const p = makePuddle(1.6 + Math.random(), 1, 0x1a2020);
  p.position.x = x;
  p.position.z = z;
  scene.add(p);
}
// табели със стрелки в коридора
wallSign(['<  SECTOR B', 'LABORATORY  ^'], 229.5, 1.8, 62.97, Math.PI, 1.5); // на южната стена на коридора

// =====================================================
//  СТЪЛБИТЕ (етаж 2)
// =====================================================
const L2S = roomBounds('l2stairs'); // x 270..282, z 54..69
const STAIRS_UP = { x: L2S.x1 - 2.25, z: L2S.z0 + 6.75 };
const stairsUp = put(makeStairsUp(3.5, 6.5, 3), STAIRS_UP.x, STAIRS_UP.z, 0, 3.6, 6.6);
stairsUp.userData.interact = {
  prompt: () => 'Go up to Level 1',
  use: () => goToLevel(1),
};
wallSign(['LEVEL 1  ^'], L2S.x1 - 2.25, 2.3, L2S.z0 + 0.03, 0, 1.2);
put(makeBarrel(), L2S.x0 + 0.7, L2S.z1 - 0.7, 0, 0.7, 0.7);
put(makeCrate(0.7), L2S.x0 + 0.7, L2S.z0 + 0.7, 0.3, 0.8, 0.8);
const L2_SPAWN = { x: STAIRS_UP.x - 0.2, z: STAIRS_UP.z + 4.7, yaw: Math.PI / 2 };

// =====================================================
//  КОНТРОЛНИЯТ ПУНКТ — тук са се били хората на Иванов
// =====================================================
const CHK = roomBounds('checkpoint'); // x 252..267, z 42..69
put(makeDesk(), CHK.x0 + 10, CHK.z0 + 5, Math.PI, 1.4, 0.8);
place(makeFieldPhone(), CHK.x0 + 9.6, CHK.z0 + 5).position.y = 0.785;
const chkChair = place(makeChair(), CHK.x0 + 11.2, CHK.z0 + 6.6, 2);
chkChair.rotation.z = Math.PI / 2;
chkChair.position.y = 0.22;
// чували с пясък срещу коридора
put(makeSandbags(6), CHK.x0 + 3.5, CHK.z0 + 13, Math.PI / 2, 0.5, 6);
put(makeSandbags(4), CHK.x0 + 3.5, CHK.z0 + 24.5, Math.PI / 2, 0.5, 4);
put(makeGunRack(0), CHK.x1 - 0.15, CHK.z0 + 6, -Math.PI / 2, 0.3, 1.8);
// телата
const CHK_LOOT = ['DOG TAGS — CPL. V. STOYANOV', "A PHOTO OF A LITTLE GIRL. 'COME HOME, DADDY.'", 'AN EMPTY MAGAZINE', ''];
for (const [x, z, r] of [[CHK.x0 + 6, CHK.z0 + 12, 0.4], [CHK.x0 + 9, CHK.z0 + 19, 2.1], [CHK.x0 + 5, CHK.z0 + 23, 4], [CHK.x0 + 12, CHK.z0 + 9, 1.2]]) {
  const loot = CHK_LOOT.shift();
  makeSearchable(place(makeCorpse(), x, z, r), () => loot);
  bloodAt(x + 0.2, z, 2, 1.4);
}
// гилзи и сандъчета с патрони
const brassMat = new THREE.MeshLambertMaterial({ color: 0xb8933a });
for (let i = 0; i < 30; i++) {
  const sh = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.05), brassMat);
  sh.position.set(CHK.x0 + 3 + Math.random() * 3, 0.01, CHK.z0 + 9 + Math.random() * 18);
  sh.rotation.y = Math.random() * 3;
  scene.add(sh);
}
for (const [x, z] of [[CHK.x0 + 4.5, CHK.z0 + 15], [CHK.x0 + 4.4, CHK.z0 + 22], [CHK.x0 + 13, CHK.z0 + 2]]) {
  put(makeAmmoBox(), x, z, Math.random(), 0.45, 0.3);
}
// драскотини и кръв по стените — нещо е минало оттук
for (const [x, y, z, ry] of [[CHK.x0 + 0.03, 1.4, CHK.z0 + 8, Math.PI / 2], [CHK.x1 - 0.03, 1.9, CHK.z0 + 22, -Math.PI / 2], [CHK.x0 + 7, 1.2, CHK.z0 + 0.03, 0]]) {
  const sc = makeScratches();
  sc.position.set(x, y, z);
  sc.rotation.y = ry;
  scene.add(sc);
}
l2Lamp(0xffd8a0, CHK.x0 + 8, 2.6, CHK.z0 + 10, 2.5, 11, 'flicker');
papersIn(CHK, 6);

// Барикадата в коридора — разбита (оставен е проход)
const bDesk = place(makeDesk(), 83 * CELL + 1.2, 60.55, 1.3);
bDesk.rotation.z = Math.PI / 2;
bDesk.position.y = 0.7;
addSolid(83 * CELL + 1.0, 60.5, 1.6, 0.8);
put(makeCrate(0.6), 83 * CELL + 1.8, 62.6, 0.4, 0.7, 0.7);
put(makeCrate(0.6), 82 * CELL + 2.2, 62.65, 1.1, 0.7, 0.7);
const bChair = place(makeChair(), 82 * CELL + 1, 61.5, 0.8);
bChair.rotation.z = Math.PI / 2;
bChair.position.y = 0.22;

// =====================================================
//  ИНСИНЕРАТОРЪТ (пещта)
// =====================================================
const INC = roomBounds('incinerator'); // x 156..180, z 6..27
const INC_CX = (INC.x0 + INC.x1) / 2;
// Голямата пещ — заема северната стена. Камерата е вляво (над отвора на вентилацията).
const incinerator = makeIncinerator();
put(incinerator.group, INC.x0, INC.z0, 0);
addSolid(INC.x0 + 0.75, INC.z0 + 2.3, 1.5, 4.6);   // лявата стена
addSolid(INC.x0 + 2.2, INC.z0 + 4.3, 1.4, 0.6);    // отпред, вляво от отвора
addSolid(INC.x0 + 7.1, INC.z0 + 4.3, 2.0, 0.6);    // отпред, вдясно от отвора
addSolid(INC.x0 + 7.8, INC.z0 + 2.0, 0.6, 4.0);    // стената между камерата и горелката
addSolid(INC.x0 + 11.8, INC.z0 + 2.7, 7.4, 5.4);   // горелката, вентилаторът и тръбите
addSolid(INC.x0 + 2.68, INC.z0 + 4.76, 0.24, 0.34); // релсите на вратата
addSolid(INC.x0 + 6.32, INC.z0 + 4.76, 0.24, 0.34);
// решетката отзад в камерата — заяла (не можеш да минеш във вентилацията оттук)
addSolid(INC.x0 + 4.5, INC.z0 + 0.15, 1.2, 0.3, Infinity);
const incGrateSolid = solids[solids.length - 1];
// вратата на пещта — когато е спусната, не можеш да минеш през нея
addSolid(INC.x0 + 4.5, INC.z0 + 4.76, 3.4, 0.3, Infinity);
const incDoorSolid = solids[solids.length - 1];
const INC_DOOR_BOX = { ...incDoorSolid };
const incVentHole = VENT_HOLES.find((h) => Math.abs(h.x - (INC.x0 + 4.5)) < 0.2 && Math.abs(h.z - INC.z0) < 0.2);
if (incVentHole) incVentHole.blocked = true;
// пред отвора: сажди, релси, жълто-черна лента
const hazard1 = makeFloorPatch(4.4, 1.0, 'hazard', 1);
hazard1.position.set(INC.x0 + 4.5, 0.012, INC.z0 + 6.6);
scene.add(hazard1);
// жарта вътре в камерата свети в оранжево
const emberLight = l2Lamp(0xff6a20, INC.x0 + 4.5, 0.5, INC.z0 + 1.8, 3.0, 9, 'ember', false);
wallSign(['INCINERATOR No.2', 'KEEP CLEAR'], INC.x0 + 4.5, 2.78, INC.z0 + 5.17, 0, 1.4);
wallSign(['DANGER', 'HIGH TEMPERATURE'], INC.x0 + 17.2, 2.1, INC.z0 + 0.03, 0, 1.4);

// Пултът — оттук се пуска пещта (гледаш над него право към вратата)
const INC_PANEL = { x: INC.x0 + 15.6, z: INC.z0 + 7.6 };
const incPanel = makeIncineratorPanel();
put(incPanel.group, INC_PANEL.x, INC_PANEL.z, 1.31, 1.1, 1.1);
l2Lamp(0xdde4ff, INC_PANEL.x + 0.6, 2.6, INC_PANEL.z, 1.5, 7, 'flicker');
const incFloor = makeFloorPatch(2.6, 2.6, 'hazard', 1);
incFloor.position.set(INC_PANEL.x + 0.4, 0.011, INC_PANEL.z);
scene.add(incFloor);

// газовите бутилки и главната газова тръба (по стената към изток)
const gasRed = new THREE.MeshLambertMaterial({ color: 0x8a1a14 });
const gasTop = new THREE.MeshLambertMaterial({ color: 0x2a2826 });
for (const x of [INC.x0 + 18.7, INC.x0 + 19.15, INC.x0 + 19.6]) {
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 1.45, 12), gasRed);
  c.position.set(x, 0.725, INC.z0 + 0.45);
  scene.add(c);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.16, 8), gasTop);
  cap.position.set(x, 1.53, INC.z0 + 0.45);
  scene.add(cap);
}
const gasStrap = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.05), gasTop);
gasStrap.position.set(INC.x0 + 19.15, 1.1, INC.z0 + 0.64);
scene.add(gasStrap);
addSolid(INC.x0 + 19.15, INC.z0 + 0.45, 1.3, 0.5);
pipeRun(INC.x0 + 15.5, INC.z0 + 0.3, INC.x1, INC.z0 + 0.3, 2.45, 0.09);

// количките с пепел, чувалите с тела, бъчвите
put(makeAshCart(), INC.x0 + 1.2, INC.z0 + 7.2, 0.1, 1.0, 1.2);
put(makeAshCart(), INC.x0 + 9.2, INC.z0 + 6.6, -0.4, 1.0, 1.2);
for (const [x, z, r] of [[INC_CX - 3, INC.z0 + 9, 0.2], [INC_CX + 2, INC.z0 + 10, 1.4], [INC_CX - 6.5, INC.z0 + 12, 0.6]]) {
  put(makeBodyBag(), x, z, r);
}
for (const [x, z] of [[INC.x1 - 0.6, INC.z0 + 0.7], [INC.x1 - 1.4, INC.z0 + 0.7], [INC.x1 - 0.6, INC.z0 + 1.5]]) {
  put(makeBarrel(), x, z, 0, 0.7, 0.7);
}
put(makeGurney(true), INC.x0 + 3, INC.z1 - 4, 0.4, 1.2, 2);
pipeRun(INC.x0 + 0.3, INC.z0 + 2, INC.x0 + 0.3, INC.z1 - 2, 2.6, 0.1);
// шкафчета до източната стена — криеш се, докато то влезе в пещта
for (const z of [INC.z0 + 11.6, INC.z0 + 12.45]) placeLocker(INC.x1 - 0.3, z, -Math.PI / 2);
addSolid(INC.x1 - 0.3, INC.z0 + 12.03, 0.5, 1.65);

// =====================================================
//  ЛАБОРАТОРИЯТА НА МАРИНОВ
// =====================================================
const LAB = roomBounds('lab'); // x 186..225, z 6..27
for (const [x, spec] of [[LAB.x0 + 5, true], [LAB.x0 + 10, true], [LAB.x1 - 10, false], [LAB.x1 - 5, true]]) {
  put(makeTank(0x3a9a5a, spec), x, LAB.z0 + 1.6, 0, 1.4, 1.4);
  if (!spec) {
    const goo = makePuddle(3, 2, 0x2a6a3a);
    goo.position.set(x, 0.021, LAB.z0 + 3.4);
    scene.add(goo);
    for (let i = 0; i < 8; i++) {
      const shard = new THREE.Mesh(
        new THREE.BoxGeometry(0.15 + Math.random() * 0.2, 0.01, 0.1 + Math.random() * 0.2),
        new THREE.MeshLambertMaterial({ color: 0x9fc0b0, transparent: true, opacity: 0.4 })
      );
      shard.position.set(x + (Math.random() - 0.5) * 3, 0.03, LAB.z0 + 3 + Math.random() * 2);
      shard.rotation.y = Math.random() * 3;
      scene.add(shard);
    }
  }
}
l2Lamp(0x55ff88, LAB.x0 + 7.5, 1.5, LAB.z0 + 2.6, 2.2, 9, 'steady', false);
l2Lamp(0x55ff88, LAB.x1 - 5, 1.5, LAB.z0 + 2.6, 1.8, 8, 'steady', false);
for (const [x, z, r] of [[LAB.x0 + 10, LAB.z0 + 9, 0], [LAB.x1 - 10, LAB.z0 + 9, 0], [LAB.x0 + 10, LAB.z0 + 14, Math.PI], [LAB.x1 - 10, LAB.z0 + 14, Math.PI]]) {
  put(makeLabBench(4), x, z, r, 4.1, 0.9);
}
for (const [x, z, r] of [[LAB.x0 + 9, LAB.z0 + 10.2, Math.PI], [LAB.x1 - 11, LAB.z0 + 12.8, 0.3]]) {
  put(makeChair(), x, z, r, 0.45, 0.45);
}
const labStool = place(makeChair(), LAB.x0 + 18, LAB.z0 + 11.5, 1);
labStool.rotation.z = Math.PI / 2;
labStool.position.y = 0.22;
const formula = makeChalkboard(['SUBJECT 01 - DAY 41', 'DOSE 12ml / 4h', 'REACTION: ++', 'DO NOT INCREASE!']);
formula.position.set(LAB.x0 + 0.03, 1.8, LAB.z0 + 12);
formula.rotation.y = Math.PI / 2;
scene.add(formula);
for (let i = 0; i < 3; i++) {
  put(makeFilingCabinet(), LAB.x1 - 0.32, LAB.z0 + 14 + i * 0.6, -Math.PI / 2, 0.62, 0.6);
}
put(makeConsole(null), LAB.x1 - 0.45, LAB.z0 + 6, -Math.PI / 2, 0.85, 1.6);
put(makeIVStand(), LAB.x0 + 2, LAB.z1 - 2, 0, 0.4, 0.4);
put(makeGurney(false), LAB.x0 + 4, LAB.z1 - 3, Math.PI / 2, 2, 0.8);
papersIn(LAB, 10);

// Бюрото на Маринов в лабораторията — на него е антидотът (М-7)
const ANTI_DESK = { x: LAB.x0 + 23, z: LAB.z0 + 5 };           // 209, 11
const ANTI_STAND = { x: ANTI_DESK.x, z: ANTI_DESK.z + 1.3 };    // тук застава Василев
put(makeDesk(), ANTI_DESK.x, ANTI_DESK.z, Math.PI, 1.4, 0.8);
put(makeChair(), ANTI_DESK.x + 0.9, ANTI_DESK.z - 0.9, 0.6, 0.45, 0.45);
const antiLamp = makeDeskLamp();
antiLamp.group.position.set(ANTI_DESK.x + 0.5, 0.785, ANTI_DESK.z - 0.2);
antiLamp.group.rotation.y = 3.6;
scene.add(antiLamp.group);
l2Lamp(0xffd8a0, ANTI_DESK.x + 0.4, 1.15, ANTI_DESK.z, 1.7, 6, 'steady', false);
for (let i = 0; i < 3; i++) {
  const p = makeLoosePaper();
  p.position.set(ANTI_DESK.x - 0.5 + i * 0.22, 0.788 + i * 0.001, ANTI_DESK.z - 0.1 + (i % 2) * 0.1);
  p.rotation.y = Math.random() * 0.6;
  scene.add(p);
}
const labSyringe = makeSyringe();
labSyringe.position.set(ANTI_DESK.x - 0.05, 0.786, ANTI_DESK.z + 0.18);
labSyringe.rotation.y = 0.15;
scene.add(labSyringe);
rayTargets.push(labSyringe);
labSyringe.userData.interact = {
  prompt: () => (player.labSceneDone || labScene.active ? null : 'Take the antidote (M-7)'),
  use: () => startLabScene(),
};
// Тъмният ъгъл, откъдето излиза Обект 02 (там няма лампи)
const M2_LAIR = { x: LAB.x1 - 3.5, z: LAB.z1 - 3 };            // 221.5, 24

// =====================================================
//  СКЛАД Б (тук го видя на камера 4)
// =====================================================
const SB = roomBounds('storageb'); // x 231..258, z 6..27
for (const x of [3, 6, 9, 15, 18, 21]) put(makeShelf(), SB.x0 + x, SB.z0 + 0.25, 0, 1.25, 0.45);
for (const z of [5, 8, 11]) put(makeShelf(), SB.x0 + 0.25, SB.z0 + z, Math.PI / 2, 0.45, 1.25);
for (const x of [8, 11, 14]) {
  place(makeShelf(), SB.x0 + x, SB.z0 + 9, 0);
  place(makeShelf(), SB.x0 + x, SB.z0 + 9.45, Math.PI);
}
addSolid(SB.x0 + 11, SB.z0 + 9.22, 7.3, 0.9);
for (const [x, z, s, r] of [[SB.x1 - 1, SB.z1 - 1, 0.9, 0.1], [SB.x1 - 2.1, SB.z1 - 0.9, 0.7, 0.4], [SB.x1 - 1, SB.z1 - 2.2, 0.8, 0.7], [SB.x0 + 4, SB.z1 - 1.2, 0.8, 0.2]]) {
  put(makeCrate(s), x, z, r, s + 0.1, s + 0.1);
}
for (const [x, z] of [[SB.x0 + 1, SB.z1 - 1], [SB.x0 + 1.8, SB.z1 - 1.1]]) put(makeBarrel(), x, z, 0, 0.7, 0.7);
pipeRun(SB.x0 + 1, SB.z0 + 0.6, SB.x1 - 1, SB.z0 + 0.6, 2.5, 0.07);
pipeRun(SB.x0 + 1, SB.z0 + 0.6, SB.x1 - 1, SB.z0 + 0.6, 2.75, 0.07);
// тялото, което видя на камерата — и още едно
makeSearchable(place(makeCorpse(), SB.x0 + 9, SB.z0 + 15, 2.4), () => 'DOG TAGS — LT. DIMOV');
bloodAt(SB.x0 + 9, SB.z0 + 14.8, 3, 2);
makeSearchable(place(makeCorpse(), SB.x1 - 5, SB.z0 + 4, -0.7), () => '');
bloodAt(SB.x1 - 5, SB.z0 + 4, 1.6, 1.2);
l2Lamp(0xffc880, SB.x0 + 12, 2.6, SB.z0 + 13, 2.6, 12, 'flicker');
papersIn(SB, 4);

// =====================================================
//  ОПЕРАЦИОННАТА
// =====================================================
const SUR = roomBounds('surgery'); // x 156..183, z 36..57
const surFloor = makeFloorPatch(SUR.x1 - SUR.x0, SUR.z1 - SUR.z0, 'shower', 1);
surFloor.position.set((SUR.x0 + SUR.x1) / 2, 0.01, (SUR.z0 + SUR.z1) / 2);
scene.add(surFloor);
for (const [x, bloody] of [[SUR.x0 + 7, true], [SUR.x1 - 7, false]]) {
  put(makeOperatingTable(bloody), x, SUR.z0 + 9, 0, 0.9, 2.1);
  place(makeSurgicalLamp(WALL_H), x, SUR.z0 + 9, 0);
  put(makeIVStand(), x + 1.2, SUR.z0 + 8, 0, 0.4, 0.4);
  if (bloody) bloodAt(x, SUR.z0 + 9.3, 1.8, 1.4);
}
l2Lamp(0xe8f0ff, SUR.x0 + 7, 2.0, SUR.z0 + 9, 3, 9, 'flicker', false);
const drain1 = makeDrain();
drain1.position.set((SUR.x0 + SUR.x1) / 2, 0, SUR.z0 + 11);
scene.add(drain1);
for (const x of [SUR.x0 + 13, SUR.x0 + 13.85, SUR.x0 + 14.7]) placeLocker(x, SUR.z0 + 0.3);
addSolid(SUR.x0 + 13.85, SUR.z0 + 0.3, 2.5, 0.5);
for (const z of [SUR.z0 + 5, SUR.z0 + 7]) {
  place(makeSink(), SUR.x1, z, -Math.PI / 2);
  addSolid(SUR.x1 - 0.25, z, 0.5, 0.6);
}
put(makeRestraintChair(), SUR.x1 - 2.5, SUR.z1 - 3, -2.4, 0.7, 0.7);
put(makeGurney(true), SUR.x0 + 3, SUR.z1 - 4, Math.PI / 2 + 0.2, 2.1, 0.9);
put(makeLongTable(1.6), SUR.x0 + 13.5, SUR.z0 + 15, 0, 1.6, 0.9);
for (let i = 0; i < 3; i++) place(makeTray(), SUR.x0 + 13 + i * 0.5, SUR.z0 + 15, i).position.y = 0.775;
papersIn(SUR, 4);

// =====================================================
//  СТАИТЕ НА УЧЕНИТЕ
// =====================================================
const QU = roomBounds('quarters'); // x 189..222, z 36..57
for (const x of [4, 10, 23, 29]) {
  put(makeBed(Math.random() < 0.5), QU.x0 + x, QU.z0 + 1.05, 0, 1.0, 2.0);
  put(makeFootlocker(), QU.x0 + x + 1.2, QU.z0 + 0.5, Math.PI / 2, 0.45, 0.8);
  put(makeBed(Math.random() < 0.5), QU.x0 + x, QU.z1 - 1.05, Math.PI, 1.0, 2.0);
  put(makeFootlocker(), QU.x0 + x + 1.2, QU.z1 - 0.5, Math.PI / 2, 0.45, 0.8);
}
for (const x of [QU.x0 + 7, QU.x0 + 26]) {
  placeLocker(x - 0.42, QU.z0 + 0.3);
  placeLocker(x + 0.42, QU.z0 + 0.3);
  addSolid(x, QU.z0 + 0.3, 1.65, 0.5);
}
put(makeDesk(), QU.x0 + 0.45, QU.z0 + 9, Math.PI / 2, 0.85, 1.45);
put(makeChair(), QU.x0 + 1.4, QU.z0 + 9, -Math.PI / 2, 0.45, 0.45);
place(makeTypewriter(), QU.x0 + 0.5, QU.z0 + 9.2, Math.PI / 2).position.y = 0.785;
put(makeDesk(), QU.x0 + 0.45, QU.z0 + 12.5, Math.PI / 2, 0.85, 1.45);
for (const z of [8, 9.3]) put(makeShelf(), QU.x1 - 0.22, QU.z0 + z, -Math.PI / 2, 0.42, 1.22);
put(makeLongTable(1.8), QU.x0 + 16.5, QU.z0 + 10.5, 0, 1.8, 0.9);
place(makeCards(), QU.x0 + 16.3, QU.z0 + 10.5).position.y = 0.78;
place(makeRadio(), QU.x0 + 17.1, QU.z0 + 10.3, 0.4).position.y = 0.775;
put(makeChair(), QU.x0 + 16, QU.z0 + 9.7, 0, 0.45, 0.45);
const quChair = place(makeChair(), QU.x0 + 17.5, QU.z0 + 12, 2.4);
quChair.rotation.z = Math.PI / 2;
quChair.position.y = 0.22;
for (const [x, z, r] of [[QU.x0 + 6, QU.z0 + 7, 1], [QU.x0 + 21, QU.z0 + 14, 3]]) place(makeClothes(), x, z, r);
papersIn(QU, 8);

// =====================================================
//  ОРЪЖЕЙНАТА (почти празна — хората на Иванов са взели оръжията)
// =====================================================
const ARM = roomBounds('armory'); // x 234..249, z 36..57
for (const [x, guns] of [[ARM.x0 + 3, 0], [ARM.x0 + 7.5, 1], [ARM.x0 + 12, 0]]) {
  put(makeGunRack(guns), x, ARM.z0 + 0.1, 0, 1.8, 0.35);
}
// клетка с решетки (вратата е отворена)
put(makeBars(5.5), ARM.x0 + 2.75, ARM.z0 + 9, 0, 5.5, 0.15);
put(makeBars(5.5), ARM.x1 - 2.75, ARM.z0 + 9, 0, 5.5, 0.15);
const armGate = makeBars(1.6);
armGate.position.set(ARM.x0 + 6.3, 0, ARM.z0 + 9.8);
armGate.rotation.y = -1.2;
scene.add(armGate);
for (const z of [3, 5.5]) put(makeShelf(), ARM.x0 + 0.25, ARM.z0 + z, Math.PI / 2, 0.45, 1.25);
for (const [x, z] of [[ARM.x1 - 1, ARM.z0 + 3], [ARM.x1 - 1.6, ARM.z0 + 3.4], [ARM.x1 - 1, ARM.z0 + 4], [ARM.x0 + 5, ARM.z0 + 6]]) {
  put(makeAmmoBox(), x, z, Math.random(), 0.45, 0.3);
}
put(makeDesk(), ARM.x0 + 2.5, ARM.z1 - 6, 0, 1.4, 0.8);
place(makeFieldPhone(), ARM.x0 + 2.2, ARM.z1 - 6).position.y = 0.785;
put(makeCrate(0.8), ARM.x1 - 1, ARM.z1 - 1, 0.2, 0.9, 0.9);
placeLocker(ARM.x0 + 0.3, ARM.z1 - 3, Math.PI / 2);
addSolid(ARM.x0 + 0.3, ARM.z1 - 3, 0.5, 0.8);
papersIn(ARM, 3);

// =====================================================
//  ДЕЗИНФЕКЦИЯТА (преди Сектор Б)
// =====================================================
const DEC = roomBounds('decon'); // x 162..177, z 66..72
const decFloor = makeFloorPatch(DEC.x1 - DEC.x0, DEC.z1 - DEC.z0, 'hazard', 1.5);
decFloor.position.set((DEC.x0 + DEC.x1) / 2, 0.012, (DEC.z0 + DEC.z1) / 2);
scene.add(decFloor);
for (const x of [DEC.x0 + 2, DEC.x1 - 2]) {
  place(makeShowerHead(), x, DEC.z0, 0);
  place(makeShowerHead(), x, DEC.z1, Math.PI);
}
for (const z of [DEC.z0 + 2, DEC.z0 + 4]) put(makeHazmatSuit(), DEC.x0 + 0.2, z, Math.PI / 2, 0.4, 0.6);
put(makeHazmatSuit(), DEC.x1 - 0.2, DEC.z0 + 3, -Math.PI / 2, 0.4, 0.6);
put(makeBench(2.2), DEC.x0 + 3.5, DEC.z0 + 3, Math.PI / 2, 0.4, 2.2);
const decDrain = makeDrain();
decDrain.position.set((DEC.x0 + DEC.x1) / 2, 0.003, (DEC.z0 + DEC.z1) / 2);
scene.add(decDrain);
wallSign(['AUTHORIZED', 'PERSONNEL ONLY'], DEC.x1 - 3.5, 2.1, DEC.z0 + 0.03, 0, 1.4);

// =====================================================
//  СЕКТОР Б — КИЛИИТЕ
// =====================================================
const CON = roomBounds('containment'); // x 156..186, z 75..102
const BARS_Z = 29 * CELL; // 87 — тук са решетките на килиите
for (const gc of [54, 59]) {
  const gx = gc * CELL;
  // неподвижните решетки отстрани и отворената вратичка
  place(makeBars(0.8), gx + 0.4, BARS_Z, 0);
  place(makeBars(0.8), gx + CELL - 0.4, BARS_Z, 0);
  addSolid(gx + 0.4, BARS_Z, 0.8, 0.2);
  addSolid(gx + CELL - 0.4, BARS_Z, 0.8, 0.2);
  const gate = makeBars(1.4);
  gate.position.set(gx + 0.8 + 0.05, 0, BARS_Z - 0.7);
  gate.rotation.y = Math.PI / 2 + 0.3;
  scene.add(gate);
  // греда отгоре с табела
  const beam = new THREE.Mesh(new THREE.BoxGeometry(CELL, 0.5, 0.3), wallMat);
  beam.position.set(gx + CELL / 2, WALL_H - 0.25, BARS_Z + 0.15);
  scene.add(beam);
  placeOnWall(makeSign([gc === 54 ? 'SUBJECT 01' : 'SUBJECT 02'], 1.3), gc, 29, 'N', 2.62);
}
const hazCon = makeFloorPatch(10, 1.6, 'hazard', 1.2);
hazCon.position.set((CON.x0 + CON.x1) / 2, 0.012, BARS_Z - 1);
scene.add(hazCon);
// килия 01
const C1 = { x0: CON.x0, x1: 56 * CELL, z0: BARS_Z + CELL, z1: CON.z1 };
put(makeRestraintChair(), (C1.x0 + C1.x1) / 2, C1.z1 - 3, Math.PI, 0.7, 0.7);
put(makeBed(true), C1.x0 + 1, C1.z1 - 1.2, 0.1, 1.1, 2.1);
bloodAt((C1.x0 + C1.x1) / 2, C1.z1 - 4, 2.2, 1.6);
for (const [x, y, z, ry] of [[C1.x0 + 0.03, 1.5, C1.z0 + 4, Math.PI / 2], [C1.x1 - 0.03, 1.1, C1.z0 + 6, -Math.PI / 2], [C1.x0 + 5, 2.2, C1.z1 - 0.03, Math.PI]]) {
  const sc = makeScratches();
  sc.position.set(x, y, z);
  sc.rotation.y = ry;
  scene.add(sc);
}
// вериги на стената
for (const x of [C1.x0 + 4, C1.x0 + 8]) {
  const ch = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.9, 0.04), new THREE.MeshLambertMaterial({ color: 0x4a4a46 }));
  ch.position.set(x, 1.3, C1.z1 - 0.06);
  scene.add(ch);
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 6, 10), new THREE.MeshLambertMaterial({ color: 0x4a4a46 }));
  cuff.position.set(x, 0.82, C1.z1 - 0.08);
  scene.add(cuff);
}
// килия 02 — още по-разбита
const C2 = { x0: 58 * CELL, x1: CON.x1, z0: BARS_Z + CELL, z1: CON.z1 };
const c2bed = place(makeBed(false), C2.x0 + 3, C2.z1 - 3, 0.7);
c2bed.rotation.z = Math.PI;
c2bed.position.y = 0.9;
addSolid(C2.x0 + 3, C2.z1 - 3, 1.8, 2.2);
place(makeMattress(), C2.x1 - 2, C2.z0 + 3, 1.2);
for (let i = 0; i < 6; i++) {
  const sc = makeScratches();
  const onEast = i % 2;
  sc.position.set(onEast ? C2.x1 - 0.03 : C2.x0 + 0.03, 0.6 + Math.random() * 2, C2.z0 + 1.5 + i * 1.7);
  sc.rotation.y = onEast ? -Math.PI / 2 : Math.PI / 2;
  scene.add(sc);
}
bloodAt(C2.x0 + 6, C2.z0 + 5, 1.4, 1);
// коридорът пред килиите
put(makeGurney(false), CON.x0 + 2, CON.z0 + 3, 0.3, 1, 2);
put(makeIVStand(), CON.x0 + 3.5, CON.z0 + 1.5, 0, 0.4, 0.4);
put(makeDesk(), CON.x1 - 2.5, CON.z0 + 1, 0, 1.4, 0.8);
put(makeChair(), CON.x1 - 2.5, CON.z0 + 1.9, Math.PI, 0.45, 0.45);
// кървава следа от килия 01 към вратата
for (let i = 0; i < 7; i++) {
  const t = i / 6;
  const p = makePuddle(0.5 + Math.random() * 0.4, 0.35, 0x2a0806);
  p.position.set(54 * CELL + 1.5 + t * (56 * CELL + 1.5 - 54 * CELL - 1.5), 0.022, BARS_Z - 0.8 - t * (BARS_Z - 0.8 - CON.z0 - 0.5));
  scene.add(p);
}
// камерата (CAM 5) в ъгъла
const cam5 = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.18, 0.4), darkCamMat());
cam5.position.set(CON.x1 - 0.4, 2.7, CON.z0 + 0.4);
cam5.rotation.set(-0.4, Math.PI * 0.75, 0);
scene.add(cam5);
l2Lamp(0xcfe0ff, (CON.x0 + CON.x1) / 2, 2.6, CON.z0 + 5, 3, 13, 'flicker');
l2Lamp(0xff4030, C2.x0 + 6, 2.6, C2.z0 + 6, 1.2, 8, 'pulse');
papersIn({ x0: CON.x0, x1: CON.x1, z0: CON.z0, z1: BARS_Z - 1 }, 5);

function darkCamMat() {
  return new THREE.MeshLambertMaterial({ color: 0x222220 });
}

// =====================================================
//  НАБЛЮДЕНИЕТО (гледаш през стъклото към килиите)
// =====================================================
const OBS = roomBounds('observation'); // x 189..207, z 75..93
for (const z of [OBS.z0 + 5, OBS.z0 + 8.5, OBS.z0 + 12]) {
  put(makeConsole(z === OBS.z0 + 8.5 ? null : screenMat), OBS.x0 + 1.2, z, Math.PI / 2, 0.85, 1.6);
  put(makeChair(), OBS.x0 + 2.3, z, -Math.PI / 2, 0.45, 0.45);
}
for (let i = 0; i < 3; i++) put(makeFilingCabinet(), OBS.x1 - 0.32, OBS.z0 + 2 + i * 0.6, -Math.PI / 2, 0.62, 0.6);
put(makeDesk(), OBS.x1 - 2.5, OBS.z1 - 0.5, Math.PI, 1.4, 0.8);
place(makeTypewriter(), OBS.x1 - 2.6, OBS.z1 - 0.55, Math.PI).position.y = 0.785;
for (const z of [OBS.z1 - 3]) put(makeShelf(), OBS.x1 - 0.22, z, -Math.PI / 2, 0.42, 1.22);
l2Lamp(0x8fb0ff, OBS.x0 + 3, 2.2, OBS.z0 + 8.5, 1.6, 7, 'steady', false);
papersIn(OBS, 6);

// =====================================================
//  МОРГАТА
// =====================================================
const MOR = roomBounds('morgue'); // x 213..231, z 69..93
const morFloor = makeFloorPatch(MOR.x1 - MOR.x0, MOR.z1 - MOR.z0, 'shower', 1);
morFloor.position.set((MOR.x0 + MOR.x1) / 2, 0.01, (MOR.z0 + MOR.z1) / 2);
scene.add(morFloor);
for (const z of [MOR.z0 + 7, MOR.z0 + 15]) {
  put(makeMorgueWall(3, -1), MOR.x0 + 0.7, z, Math.PI / 2, 0.8, 2.6);
  put(makeMorgueWall(3, z === MOR.z0 + 7 ? 4 : -1), MOR.x1 - 0.7, z, -Math.PI / 2, 0.8, 2.6);
}
addSolid(MOR.x1 - 1.6, MOR.z0 + 7, 1.8, 0.8); // издърпаното чекмедже
const MCX = (MOR.x0 + MOR.x1) / 2;
put(makeOperatingTable(true), MCX, MOR.z0 + 10, 0, 0.9, 2.1);
place(makeSurgicalLamp(WALL_H), MCX, MOR.z0 + 10, 0);
const drain2 = makeDrain();
drain2.position.set(MCX, 0, MOR.z0 + 12);
scene.add(drain2);
put(makeGurney(true), MCX - 4, MOR.z1 - 4, 0.1, 0.9, 2);
put(makeGurney(true), MCX + 4, MOR.z1 - 4.5, -0.2, 0.9, 2);
put(makeBodyBag(), MCX - 1, MOR.z1 - 1.5, Math.PI / 2 + 0.1);
put(makeBodyBag(), MCX + 1.5, MOR.z1 - 2.5, Math.PI / 2 - 0.3);
put(makeLongTable(1.6), MCX + 2.5, MOR.z0 + 6, 0, 1.6, 0.9);
for (let i = 0; i < 2; i++) place(makeTray(), MCX + 2.1 + i * 0.6, MOR.z0 + 6, i).position.y = 0.775;
l2Lamp(0x9fc0ff, MCX, 2.4, MOR.z0 + 10, 2.4, 11, 'steady');

// =====================================================
//  КАБИНЕТЪТ НА Д-Р МАРИНОВ
// =====================================================
const MAR = roomBounds('marinov'); // x 237..252, z 69..84
const MCX2 = (MAR.x0 + MAR.x1) / 2;
put(makeDesk(), MCX2, MAR.z0 + 7.5, 0, 1.4, 0.8);
put(makeChair(), MCX2, MAR.z0 + 8.4, Math.PI, 0.45, 0.45);
place(makeTypewriter(), MCX2 - 0.2, MAR.z0 + 7.45, Math.PI).position.y = 0.785;
const marLamp = makeDeskLamp();
marLamp.group.position.set(MCX2 + 0.5, 0.785, MAR.z0 + 7.3);
marLamp.group.rotation.y = 2.6;
scene.add(marLamp.group);
l2Lamp(0xffb060, MCX2 + 0.5, 1.1, MAR.z0 + 7.2, 1.8, 6, 'flicker', false);
for (const z of [2, 3.3, 4.6, 5.9]) put(makeShelf(), MAR.x0 + 0.22, MAR.z0 + z, Math.PI / 2, 0.42, 1.22);
for (let i = 0; i < 3; i++) put(makeFilingCabinet(), MAR.x1 - 0.32, MAR.z0 + 2 + i * 0.6, -Math.PI / 2, 0.62, 0.6);
const marBoard = makeChalkboard(['OBJECT 0', 'PHASE III', 'SUBJECTS: 2', '!!!']);
marBoard.position.set(MAR.x1 - 0.03, 1.8, MAR.z0 + 9);
marBoard.rotation.y = -Math.PI / 2;
scene.add(marBoard);
put(makeBed(true), MAR.x1 - 0.6, MAR.z1 - 1.5, 0, 1.0, 2.0);
put(makeSafe(), MAR.x0 + 0.5, MAR.z1 - 1, Math.PI / 2, 0.7, 0.8);
const marChair = place(makeChair(), MAR.x0 + 4, MAR.z1 - 3, 1.7);
marChair.rotation.z = Math.PI / 2;
marChair.position.y = 0.22;
papersIn(MAR, 14);

// Бележките на Маринов — на бюрото, до пишещата машина
const marinovNote = makeLetter();
marinovNote.position.set(MCX2 + 0.2, 0.79, MAR.z0 + 7.62);
marinovNote.rotation.z = -0.25;
marinovNote.userData.interact = {
  prompt: () => "Read Dr. Marinov's notes",
  use: () => {
    openNote(NOTE_MARINOV, true);
    playPaper(true);
    if (!player.readMarinov) noteOnClose = afterMarinovNote;
  },
};
scene.add(marinovNote);
rayTargets.push(marinovNote);

// Прочете бележката за първи път
function afterMarinovNote() {
  player.readMarinov = true;
  say(VOICE.readMarinov);
  sayLater(VOICE.tornPage, 4.4);
  if (player.labSceneDone) return;
  if (player.hasLabKey) {
    setObjective('getAntidote');
    sayLater(VOICE.labHaveKey, 7.6);
  } else {
    setObjective('findLabKey');
  }
}

// =====================================================
//  АРХИВЪТ
// =====================================================
const ARC = roomBounds('archive'); // x 237..252, z 87..102
for (const z of [ARC.z0 + 4, ARC.z0 + 8, ARC.z0 + 12]) {
  for (const x of [ARC.x0 + 1.5, ARC.x0 + 3.5, ARC.x0 + 5.5, ARC.x1 - 5.5, ARC.x1 - 3.5, ARC.x1 - 1.5]) {
    place(makeArchiveRack(), x, z, 0);
  }
  addSolid(ARC.x0 + 3.5, z, 6, 0.6);
  addSolid(ARC.x1 - 3.5, z, 6, 0.6);
}
// паднали кашони
const cardboard = new THREE.MeshLambertMaterial({ color: 0x9a7a4a });
for (let i = 0; i < 6; i++) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.45), cardboard);
  b.position.set(ARC.x0 + 6.2 + Math.random() * 2.5, 0.16, ARC.z0 + 2 + Math.random() * 12);
  b.rotation.set(0, Math.random() * 3, Math.random() < 0.5 ? Math.PI / 2 : 0);
  scene.add(b);
}
papersIn(ARC, 16);

// =====================================================
//  ТОВАРНИЯТ АСАНСЬОР (няма ток)
// =====================================================
const ELV = roomBounds('elevator'); // x 267..282, z 84..102
const SHAFT_X = ELV.x1 - 3;
const shaft = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 7), new THREE.MeshBasicMaterial({ color: 0x000000 }));
shaft.rotation.x = -Math.PI / 2;
shaft.position.set(SHAFT_X, 0.015, (ELV.z0 + ELV.z1) / 2);
scene.add(shaft);
addSolid(SHAFT_X, (ELV.z0 + ELV.z1) / 2, 5.6, 7, Infinity);
put(makeElevatorGate(7), SHAFT_X - 2.9, (ELV.z0 + ELV.z1) / 2, Math.PI / 2);
for (const dz of [-1.5, 0, 1.2]) {
  const cable = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.9, 0.04), new THREE.MeshLambertMaterial({ color: 0x1a1a18 }));
  cable.position.set(SHAFT_X + 0.5, 1.5, (ELV.z0 + ELV.z1) / 2 + dz);
  scene.add(cable);
}
const elvHaz = makeFloorPatch(2.5, 7, 'hazard', 1);
elvHaz.position.set(SHAFT_X - 4.3, 0.012, (ELV.z0 + ELV.z1) / 2);
scene.add(elvHaz);
const elvPanel = new THREE.Group();
elvPanel.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.5, 0.1), new THREE.MeshLambertMaterial({ color: 0x4a4c48 })));
const elvBtn = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.04), new THREE.MeshBasicMaterial({ color: 0x5a0a08 }));
elvBtn.position.set(0, 0.1, 0.06);
elvPanel.add(elvBtn);
// ПОПРАВКА: пултът висеше във въздуха в средата на стаята — сега е на колоната на решетката
elvPanel.position.set(SHAFT_X - 2.9 - 0.13, 1.3, (ELV.z0 + ELV.z1) / 2 - 3.5);
elvPanel.rotation.y = -Math.PI / 2;
scene.add(elvPanel);
{
  // кабелът на пулта — по колоната надолу до пода
  const conduit = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.05, 0.05), new THREE.MeshLambertMaterial({ color: 0x2a2a28 }));
  conduit.position.set(SHAFT_X - 2.9 - 0.11, 0.52, (ELV.z0 + ELV.z1) / 2 - 3.5 + 0.1);
  scene.add(conduit);
}
wallSign(['FREIGHT ELEVATOR', 'OUT OF ORDER'], (ELV.x0 + ELV.x1) / 2 - 2, 2.2, ELV.z0 + 0.03, 0, 1.6);
put(makeCrate(0.9), ELV.x0 + 1, ELV.z1 - 1, 0.1, 1, 1);
put(makeCrate(0.7), ELV.x0 + 2.1, ELV.z1 - 0.9, 0.5, 0.8, 0.8);
put(makeBarrel(), ELV.x0 + 0.7, ELV.z0 + 0.7, 0, 0.7, 0.7);
l2Lamp(0xff3020, SHAFT_X - 3.5, 2.6, (ELV.z0 + ELV.z1) / 2, 1.5, 9, 'pulse');

// =====================================================
//  НАВОДНЕНИЯТ ТУНЕЛ
// =====================================================
const TUN = roomBounds('tunnel'); // x 258..264, z 72..102
const water = makeWater(TUN.x1 - TUN.x0, TUN.z1 - TUN.z0);
water.position.set((TUN.x0 + TUN.x1) / 2, 0.14, (TUN.z0 + TUN.z1) / 2);
scene.add(water);
pipeRun(TUN.x0 + 0.3, TUN.z0, TUN.x0 + 0.3, TUN.z1, 2.6, 0.12);
pipeRun(TUN.x1 - 0.3, TUN.z0, TUN.x1 - 0.3, TUN.z1, 0.5, 0.15);
pipeRun(TUN.x1 - 0.3, TUN.z0, TUN.x1 - 0.3, TUN.z1, 2.75, 0.07);
for (const [x, z, r] of [[TUN.x0 + 1.5, TUN.z0 + 9, 0.6], [TUN.x1 - 1.3, TUN.z1 - 6, 1.4]]) {
  const plank = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 1.6), new THREE.MeshLambertMaterial({ color: 0x5a4a30 }));
  plank.position.set(x, 0.16, z);
  plank.rotation.y = r;
  scene.add(plank);
}
// в края на тунела — затрупано
// (ПОПРАВКА: купчината гледаше настрани и задната ѝ част стърчеше извън хитбокса — минаваше се в "стената")
const tunRubble = makeRubble(3.4, false);
tunRubble.rotation.y = -Math.PI / 2;                    // наклонената страна — към теб (на север)
tunRubble.position.set((TUN.x0 + TUN.x1) / 2, 0, TUN.z1 - 3);
scene.add(tunRubble);
addSolid((TUN.x0 + TUN.x1) / 2, TUN.z1 - 1.7, 6, 3.4, Infinity); // цялата купчина — от предния ръб до стената
DRIPS.push(
  { x: (TUN.x0 + TUN.x1) / 2, z: TUN.z0 + 12 },
  { x: SB.x0 + 20, z: SB.z0 + 3 },
  { x: CON.x0 + 8, z: CON.z0 + 4 },
  { x: 200, z: 61.5 }
);
function inWater() {
  return player.x > TUN.x0 && player.x < TUN.x1 && player.z > TUN.z0 && player.z < TUN.z1;
}

// =====================================================
//  ПРЕХОД МЕЖДУ ЕТАЖИТЕ (по стълбите)
// =====================================================
const L1_SPAWN = { x: HOLE.x0 - 1.4, z: (HOLE.z0 + HOLE.z1) / 2, yaw: Math.PI / 2 };
const fadeEl = document.getElementById('fade');
const levelMove = { t: -1, to: 1, done: false };
function goToLevel(n) {
  if (levelMove.t >= 0) return;
  if (cartState.pushing) stopPushing();
  levelMove.t = 0;
  levelMove.to = n;
  levelMove.done = false;
  fadeEl.style.opacity = '1';
  playStairs();
}
function updateLevelMove(dt) {
  if (levelMove.t < 0) return;
  levelMove.t += dt;
  if (!levelMove.done && levelMove.t >= 0.75) {
    const sp = levelMove.to === 2 ? L2_SPAWN : L1_SPAWN;
    player.x = sp.x;
    player.z = sp.z;
    player.yaw = sp.yaw;
    player.pitch = 0;
    player.y = 0;
    player.vy = 0;
    pushX = 0;
    pushZ = 0;
    levelMove.done = true;
    fadeEl.style.opacity = '0';
  }
  if (levelMove.t >= 1.6) levelMove.t = -1;
}
function resetLevelMove() {
  levelMove.t = -1;
  fadeEl.style.opacity = '0';
}

// Лампите в мазето: премигват / пулсират / жарта трепти
function updateL2Lights(time, dt) {
  for (const l of l2Lights) {
    if (l.mode === 'flicker') {
      if (l.flicker <= 0 && Math.random() < dt * 0.4) l.flicker = 0.1 + Math.random() * 0.5;
      if (l.flicker > 0) {
        l.flicker -= dt;
        const on = Math.random() < 0.45;
        l.light.intensity = on ? l.power : l.power * 0.05;
        if (l.bulbMat) l.bulbMat.color.setHex(on ? l.color : 0x111111);
      } else {
        l.light.intensity = l.power;
        if (l.bulbMat) l.bulbMat.color.setHex(l.color);
      }
    } else if (l.mode === 'pulse') {
      const p = Math.max(0, Math.sin(time * 2.2 + l.phase));
      l.light.intensity = l.power * (0.2 + p * 0.8);
    } else if (l.mode === 'fire') {
      // пещта гори — силна, трепкаща светлина
      l.light.intensity = l.power * (2.2 + Math.random() * 0.9);
      incinerator.emberMat.color.setRGB(1, 0.62 + Math.random() * 0.2, 0.18);
    } else if (l.mode === 'ember') {
      l.light.intensity = l.power * (0.75 + Math.sin(time * 3.1) * 0.1 + Math.random() * 0.15);
      incinerator.emberMat.color.setRGB(0.9 + Math.random() * 0.1, 0.3 + Math.random() * 0.1, 0.05);
    } else {
      l.light.intensity = l.power;
    }
  }
}

// =====================================================
//  ТОКЪТ: лампи на тавана, които светват, когато пуснеш генератора
// =====================================================
// Пана на тавана (светят без истинска светлина — евтино за компютъра)
const panelCells = [];
for (let r = 0; r < MAP_H; r++) {
  for (let c = 0; c < MAP_W; c++) {
    if (c < L1_W && cellAt(c, r) === '.' && (c + r) % 4 === 0) panelCells.push(cellCenter(c, r));
  }
}
const panelMat = new THREE.MeshBasicMaterial({ color: 0x1a1a1a });
const ceilingPanels = new THREE.InstancedMesh(
  new THREE.BoxGeometry(1.6, 0.05, 0.4), panelMat, panelCells.length
);
panelCells.forEach((p, i) => {
  tmpMatrix.makeTranslation(p.x, WALL_H - 0.03, p.z);
  ceilingPanels.setMatrixAt(i, tmpMatrix);
});
ceilingPanels.instanceMatrix.needsUpdate = true;
scene.add(ceilingPanels);

// Истински лампи — само на няколко места
const powerLights = [];
for (const [x, z] of [
  [10 * CELL, 12.5 * CELL],       // коридорът при казармите
  [27 * CELL, 10 * CELL],         // кръговия коридор — север
  [27 * CELL, 26 * CELL],         // кръговия коридор — юг
  [38 * CELL, 18 * CELL],         // кръговия коридор — изток
  [(OFFICE.x0 + OFFICE.x1) / 2, (OFFICE.z0 + OFFICE.z1) / 2], // кабинета
  [CMD_CX, (CMD.z0 + CMD.z1) / 2],  // командния център
  [GEN_POS.x - 2, GEN_ROOM.z0 + 2], // генератора
]) {
  const l = new VLamp(0xdde6ff, 0, 22, 2);
  l.position.set(x, WALL_H - 0.3, z);
  scene.add(l);
  powerLights.push(l);
}
// ЕТАЖ 2: пана и лампи — светват, когато поправиш генератора (вторият път, когато пускаш тока)
const panelCellsL2 = [];
for (let r = 0; r < MAP_H; r++) {
  for (let c = L2_OFF; c < MAP_W; c++) {
    if (cellAt(c, r) === '.' && (c + r) % 4 === 0) panelCellsL2.push(cellCenter(c, r));
  }
}
const panelMatL2 = new THREE.MeshBasicMaterial({ color: 0x1a1a1a }); // (отделно — етаж 2 светва по-късно)
const ceilingPanelsL2 = new THREE.InstancedMesh(
  new THREE.BoxGeometry(1.6, 0.05, 0.4), panelMatL2, panelCellsL2.length
);
panelCellsL2.forEach((p, i) => {
  tmpMatrix.makeTranslation(p.x, WALL_H - 0.03, p.z);
  ceilingPanelsL2.setMatrixAt(i, tmpMatrix);
});
ceilingPanelsL2.instanceMatrix.needsUpdate = true;
scene.add(ceilingPanelsL2);
const powerLightsL2 = [];
{
  const spots = [];
  for (const room of MAP_ROOMS) {
    if (room.level !== 2 || room.id === 'tunnel' || room.id === 'decon') continue;
    const b = roomBounds(room.id);
    spots.push([(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2]);
  }
  // коридорите
  for (const [c, r] of [[8, 10], [20, 10], [30, 10], [10, 20], [25, 20], [35, 17], [5, 15], [20, 15], [5, 26], [23, 25], [31, 26], [40, 10], [40, 20]]) {
    if (cellAt(L2_OFF + c, r) === '.') {
      const p = cellCenter(L2_OFF + c, r);
      spots.push([p.x, p.z]);
    }
  }
  for (const [x, z] of spots) {
    const l = new VLamp(0xdde6ff, 0, 18, 2);
    l.position.set(x, WALL_H - 0.3, z);
    scene.add(l);
    powerLightsL2.push(l);
  }
}
let powerFlicker = 0; // докато е > 0, лампите премигват (палят се)

function setPower(on, instant) {
  player.powerOn = on;
  powerFlicker = on && !instant ? 1.8 : 0;
  if (on) {
    startGeneratorHum();
    generator.lampMat.color.setHex(0x22ff44);
    generator.lever.rotation.x = -0.5;
  } else {
    stopGeneratorHum();
    generator.lampMat.color.setHex(0x551111);
    generator.lever.rotation.x = 0.5;
  }
}

// =====================================================
//  ПОД, ТАВАН, ОБЩА СВЕТЛИНА, ФЕНЕРЧЕ
// =====================================================
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(MAP_W * CELL, MAP_H * CELL),
  new THREE.MeshLambertMaterial({ map: floorTex })
);
floor.rotation.x = -Math.PI / 2;
floor.position.set((MAP_W * CELL) / 2, 0, (MAP_H * CELL) / 2);
scene.add(floor);

const ceiling = new THREE.Mesh(
  new THREE.PlaneGeometry(MAP_W * CELL, MAP_H * CELL),
  new THREE.MeshLambertMaterial({ map: ceilTex })
);
ceiling.rotation.x = Math.PI / 2;
ceiling.position.set((MAP_W * CELL) / 2, WALL_H, (MAP_H * CELL) / 2);
scene.add(ceiling);

const ambient = new THREE.AmbientLight(0xffffff, settings.bright);
scene.add(ambient);

const flashlight = new THREE.SpotLight(0xfff1d0, FLASH_POWER, 30, 0.45, 0.5, 2);
flashlight.position.set(0.2, -0.2, 0);
camera.add(flashlight);
camera.add(flashlight.target);
flashlight.target.position.set(0, 0, -5);

let flickerTime = 0;

// =====================================================
//  ПРЕДМЕТИТЕ — слагане обратно и махане
// =====================================================
const allItems = [flashlightItem, letterItem, genKey, fuseItem];

// =====================================================
//  МЕДИЦИНСКАТА СТАЯ (етаж 1) — тук са аптечките
// =====================================================
const MED = roomBounds('medical'); // x 54..75, z 84..99 (вратата е на север)
const medFloor = makeFloorPatch(MED.x1 - MED.x0, MED.z1 - MED.z0, 'shower', 1);
medFloor.position.set((MED.x0 + MED.x1) / 2, 0.01, (MED.z0 + MED.z1) / 2);
scene.add(medFloor);
for (const x of [MED.x0 + 3, MED.x0 + 7.5, MED.x0 + 12]) {
  place(makeBed(x !== MED.x0 + 7.5), x, MED.z1 - 1.05, Math.PI);
  addSolid(x, MED.z1 - 1.05, 1.0, 2.0);
  place(makeIVStand(), x + 1.1, MED.z1 - 0.6);
  addSolid(x + 1.1, MED.z1 - 0.6, 0.4, 0.4);
}
for (const x of [MED.x0 + 5.25, MED.x0 + 9.75]) {
  place(makePartition(2.2, 1.9), x, MED.z1 - 1.1);
  addSolid(x, MED.z1 - 1.1, 0.1, 2.2);
}
for (const z of [MED.z0 + 4, MED.z0 + 5.2, MED.z0 + 6.4]) {
  place(makeMedCabinet(), MED.x1 - 0.4, z, -Math.PI / 2);
  addSolid(MED.x1 - 0.2, z, 0.42, 1.0);
}
place(makeSink(), MED.x0, MED.z0 + 4, Math.PI / 2);
addSolid(MED.x0 + 0.25, MED.z0 + 4, 0.5, 0.6);
place(makeGurney(false), MED.x0 + 2, MED.z0 + 8, 0.15);
addSolid(MED.x0 + 2, MED.z0 + 8, 1.0, 2.0);
place(makeDesk(), MED.x1 - 3, MED.z0 + 1.2, 0);
addSolid(MED.x1 - 3, MED.z0 + 1.2, 1.4, 0.8);
place(makeChair(), MED.x1 - 3, MED.z0 + 2.1, Math.PI);
addDeskLamp(MED.x1 - 2.5, MED.z0 + 1.1, -0.4, 2);
// масата с аптечките
const MED_TABLE = { x: MED.x0 + 14, z: MED.z0 + 8 };
place(makeLongTable(2), MED_TABLE.x, MED_TABLE.z);
addSolid(MED_TABLE.x, MED_TABLE.z, 2, 0.9);
for (let i = 0; i < 6; i++) {
  const bandage = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.08), new THREE.MeshLambertMaterial({ color: 0xe8e4d8 }));
  bandage.position.set(MED.x0 + 4 + Math.random() * 12, 0.025, MED.z0 + 4 + Math.random() * 6);
  scene.add(bandage);
}
for (const [x, z] of [[MED.x0 + 7, MED.z0 + 9], [MED.x0 + 3.2, MED.z1 - 3.2]]) {
  const p = makePuddle(1, 0.7, 0x3a0806);
  p.position.x = x;
  p.position.z = z;
  scene.add(p);
}
for (let i = 0; i < 5; i++) {
  const p = makeLoosePaper();
  p.position.set(MED.x0 + 2 + Math.random() * 16, 0.008 + i * 0.0005, MED.z0 + 2 + Math.random() * 9);
  scene.add(p);
}

// =====================================================
//  ИНВЕНТАР — аптечка (носиш само 1) и пистолет
//  Фенерът е "вграден" — не заема място, пали се с F.
// =====================================================
const MEDKIT_HEAL = 50;
const PISTOL_MAG = 12;

const medkitItems = [];
for (let i = 0; i < 3; i++) {
  const mk = makeMedkit();
  mk.position.set(MED_TABLE.x - 0.6 + i * 0.6, 0.775, MED_TABLE.z + (i === 1 ? 0.1 : -0.1));
  mk.rotation.y = (Math.random() - 0.5) * 0.5;
  scene.add(mk);
  rayTargets.push(mk);
  const index = i;
  mk.userData.interact = {
    prompt: () => (player.medkits >= 1 ? 'Medkit (you can carry only one)' : 'Take medkit'),
    use: () => {
      if (player.medkits >= 1) {
        showToast('YOU CAN CARRY ONLY ONE MEDKIT');
        return;
      }
      player.medkits = 1;
      player['medTaken' + index] = true;
      removeItem(mk);
      playPickup();
      showToast('MEDKIT  —  [H] TO USE');
      updateInventoryHud();
    },
  };
  medkitItems.push(mk);
  allItems.push(mk);
}

// Пистолетът — последният останал в оръжейната на етаж 2
const pistolItem = makePistol();
// (беше точно върху полевия телефон — затова "потъваше" в него)
pistolItem.position.set(ARM.x0 + 2.85, 0.818, ARM.z1 - 5.95);
pistolItem.rotation.set(0, 0.6, Math.PI / 2);
pistolItem.scale.setScalar(1.8); // по-голям, за да се вижда на бюрото
scene.add(pistolItem);
rayTargets.push(pistolItem);
pistolItem.userData.interact = {
  prompt: () => 'Take pistol',
  use: () => {
    player.hasPistol = true;
    player.ammo += PISTOL_MAG; // + патроните, които вече си намерил
    removeItem(pistolItem);
    playPickup();
    playHolster(true);
    showToast('PISTOL  —  12 ROUNDS  —  [1] DRAW, CLICK TO SHOOT');
    updateInventoryHud();
  },
};
allItems.push(pistolItem);

// Патрони — 10 кутийки, разпръснати из мазето (по 6 патрона)
const AMMO_PER_PACK = 6;
const AMMO_SPOTS = [
  [CHK.x0 + 10.45, CHK.z0 + 5.1, 0.785],   // бюрото в контролния пункт
  [QU.x0 + 0.5, QU.z0 + 12.3, 0.785],      // второто бюро в стаите на учените
  [SUR.x1 - 7, SUR.z0 + 9.6, 0.935],        // чистата операционна маса
  [SB.x0 + 16.5, SB.z0 + 1.05, 0],          // на пода до рафтовете в склад Б
  [MOR.x0 + 12.1, MOR.z0 + 6.15, 0.775],    // масата с подносите в моргата
  [OBS.x1 - 1.95, OBS.z1 - 0.45, 0.785],    // бюрото в наблюдението
  [ARC.x0 + 7.2, ARC.z0 + 10, 0],           // на пода в архива
  [ELV.x0 + 1, ELV.z1 - 1, 0.9],            // на сандъка до асансьора
  [CON.x1 - 2.1, CON.z0 + 1.1, 0.785],      // бюрото пред килиите
  [INC.x0 + 19.5, INC.z0 + 4.6, 0],         // на пода в инсинератора (до газовите бутилки)
];
const ammoItems = AMMO_SPOTS.map(([x, z, y], index) => {
  const a = makeAmmoPack();
  a.position.set(x, y, z);
  a.rotation.y = Math.random() * Math.PI;
  scene.add(a);
  rayTargets.push(a);
  a.userData.interact = {
    prompt: () => 'Take ammo',
    use: () => {
      player.ammoTaken[index] = true;
      player.ammo += AMMO_PER_PACK;
      removeItem(a);
      playPickup();
      showToast(player.hasPistol ? 'AMMO  +' + AMMO_PER_PACK : 'PISTOL AMMO  +' + AMMO_PER_PACK + '  (NO PISTOL YET)');
      if (!player.saidAmmo) {
        player.saidAmmo = true;
        sayLater(player.hasPistol ? VOICE.foundAmmo : VOICE.ammoNoGun, 0.3);
      }
      updateInventoryHud();
    },
  };
  allItems.push(a);
  return a;
});

// Пистолетът в ръката (вижда се, когато го извадиш с 1)
const fpParts = makeFPGun(); // пистолетът + двете ръце
const fpGun = fpParts.group;
fpGun.userData.dynamic = true;
fpGun.visible = false;
camera.add(fpGun);
const muzzleFlash = new THREE.Mesh(
  new THREE.PlaneGeometry(0.12, 0.12),
  new THREE.MeshBasicMaterial({ color: 0xffd070, transparent: true, opacity: 0.9, depthWrite: false })
);
muzzleFlash.position.set(0, 0.024, -0.125);
muzzleFlash.visible = false;
fpGun.add(muzzleFlash);
const muzzleLamp = new VLamp(0xffc060, 0, 9, 2);
scene.add(muzzleLamp);

const gun = { out: false, show: 0, cooldown: 0, recoil: 0, flash: 0 };

// Изваждаш / прибираш пистолета (клавиш 1)
function toggleGun() {
  if (cartState.pushing || genUI.open) return;
  if (!player.hasPistol) {
    showToast('NO WEAPON');
    return;
  }
  gun.out = !gun.out;
  playHolster(gun.out);
  updateInventoryHud();
}

// Стреляш (ляв бутон на мишката)
function shoot() {
  if (!gun.out || gun.show < 0.9 || gun.cooldown > 0) return;
  if (player.pinned || player.dead || hidden || readingNote || viewingCams || levelMove.t >= 0 || safeUI.open || player.crawling ||
    labScene.active || furnace.active || genUI.open || cartState.pushing) return;
  if (player.ammo <= 0) {
    playDryFire();
    gun.cooldown = 0.3;
    showToast('NO AMMO');
    return;
  }
  player.ammo--;
  gun.cooldown = 0.35;
  gun.recoil = 1;
  gun.flash = 0.06;
  playGunshot();
  camShake = Math.max(camShake, 0.12);
  camera.getWorldPosition(muzzleLamp.position);
  updateInventoryHud();

  if (monster.group.visible && bulletHitsMonster()) {
    monsterShot();
  } else {
    gunshotHeard(); // изстрелът се чува надалеч
  }
}

// Улучи ли чудовището? (лъч от средата на екрана)
const shotDir = new THREE.Vector3();
const shotPos = new THREE.Vector3();
function bulletHitsMonster() {
  camera.getWorldPosition(shotPos);
  camera.getWorldDirection(shotDir);
  const mx = MONSTER_POS.x - shotPos.x;
  const mz = MONSTER_POS.z - shotPos.z;
  const hh = shotDir.x * shotDir.x + shotDir.z * shotDir.z;
  if (hh < 0.0001) return false;
  const t = (mx * shotDir.x + mz * shotDir.z) / hh; // колко далеч по лъча е най-близо до него
  if (t < 0 || t > 40) return false;
  const px = shotPos.x + shotDir.x * t;
  const py = shotPos.y + shotDir.y * t;
  const pz = shotPos.z + shotDir.z * t;
  if (Math.hypot(px - MONSTER_POS.x, pz - MONSTER_POS.z) > 0.55) return false;
  if (py < 0.2 || py > 2.8) return false;
  if (!lineClear(player.x, player.z, MONSTER_POS.x, MONSTER_POS.z)) return false;
  spawnBlood(px, py, pz);
  return true;
}

// Куршумът само го ЗАБАВЯ — спира за малко и пищи
function monsterShot() {
  playFleshHit(panTo(MONSTER_POS.x, MONSTER_POS.z) * 0.6);
  if (['pin', 'leap', 'feed'].includes(monster.state)) return;
  playScreech(0.9, panTo(MONSTER_POS.x, MONSTER_POS.z) * 0.6);
  monster.state = 'stunned';
  monster.stateT = 0;
  monster.stunTime = monster.kind === 2 ? 0.8 : 1.3; // второто се съвзема по-бързо
  monster.pounceCooldown = Math.max(monster.pounceCooldown, 3);
  monster.lastKnown = { x: player.x, z: player.z };
  scareSpike = 1;
}

// Чудовището чу изстрела
function gunshotHeard() {
  if (!monster.group.visible) return;
  const d = Math.hypot(player.x - MONSTER_POS.x, player.z - MONSTER_POS.z);
  if (d > 45) return;
  if (['idle', 'search', 'return'].includes(monster.state)) {
    monster.state = 'roar';
    monster.stateT = 0;
    roarAtPlayer(d);
  } else if (monster.state === 'chase') {
    monster.lastKnown = { x: player.x, z: player.z };
    monster.lostT = 0;
  }
}

// Пръски кръв, когато го улучиш
const bloodBits = [];
const bloodBitMat = new THREE.MeshBasicMaterial({ color: 0x6a0806 });
const bloodBitGeo = new THREE.BoxGeometry(0.05, 0.05, 0.05); // една обща за всички капки
function spawnBlood(x, y, z, mat = bloodBitMat, n = 8, spread = 3, life = 0.6) {
  if (bloodBits.length > 60) return; // твърде много наведнъж — стига
  for (let i = 0; i < n; i++) {
    const b = new THREE.Mesh(bloodBitGeo, mat);
    b.position.set(x, y, z);
    b.userData.v = { x: (Math.random() - 0.5) * spread, y: Math.random() * 2.5, z: (Math.random() - 0.5) * spread };
    b.userData.life = life;
    scene.add(b);
    bloodBits.push(b);
  }
}

// Ползваш аптечка (клавиш H)
function useMedkit() {
  if (player.medkits < 1) {
    showToast('NO MEDKIT');
    return;
  }
  if (player.health >= 100) {
    showToast('HEALTH IS FULL');
    return;
  }
  if (player.pinned || player.dead) return;
  player.medkits = 0;
  player.health = Math.min(100, player.health + MEDKIT_HEAL);
  updateHealthBar();
  playMedkit();
  showToast('+' + MEDKIT_HEAL + ' HEALTH');
  updateInventoryHud();
}

function updateGun(dt) {
  const canShow = gun.out && !hidden && !player.pinned && !player.dead && !viewingCams && !readingNote &&
    !player.crawling && !safeUI.open && !labScene.active && !furnace.active && !genUI.open && !cartState.pushing &&
    finalCall.t < 0 && !ending.active;
  gun.show += ((canShow ? 1 : 0) - gun.show) * Math.min(1, dt * 10);
  gun.cooldown = Math.max(0, gun.cooldown - dt);
  gun.recoil = Math.max(0, gun.recoil - dt * 6);
  fpGun.visible = gun.show > 0.02;
  // ръката леко се клати, когато вървиш
  const sway = Math.sin(bobTime) * 0.006;
  fpGun.position.set(0.12 + sway, -0.15 - (1 - gun.show) * 0.4 + Math.abs(sway) * 0.5, -0.33 + gun.recoil * 0.04);
  fpGun.rotation.set(gun.recoil * 0.22, 0.07, 0.02);
  fpParts.slide.position.z = gun.recoil * 0.035; // плъзгачът отскача назад
  // проблясък от цевта
  if (gun.flash > 0) {
    gun.flash -= dt;
    muzzleFlash.visible = true;
    muzzleFlash.rotation.z = Math.random() * 3;
    muzzleLamp.intensity = 5;
  } else {
    muzzleFlash.visible = false;
    muzzleLamp.intensity = 0;
  }
  // капките кръв падат
  for (let i = bloodBits.length - 1; i >= 0; i--) {
    const b = bloodBits[i];
    const v = b.userData.v;
    v.y -= 9.8 * dt;
    b.position.x += v.x * dt;
    b.position.y = Math.max(0.02, b.position.y + v.y * dt);
    b.position.z += v.z * dt;
    b.userData.life -= dt;
    if (b.userData.life <= 0) {
      scene.remove(b);
      bloodBits.splice(i, 1);
    }
  }
}

// =====================================================
//  СЦЕНАТА В ЛАБОРАТОРИЯТА
//  Отиваш до бюрото и взимаш антидота -> зад теб идва Обект 01 ->
//  забиваш му иглата -> от тъмното излиза ОБЕКТ 02, разкъсва първото
//  и после те поглежда. Сцената свършва — БЯГАЙ към вентилацията!
// =====================================================
const M1_STOP = { x: ANTI_STAND.x - 0.25, z: ANTI_STAND.z + 2.3 };  // докъдето стига до теб
const M1_FALL = { x: ANTI_STAND.x - 0.4, z: ANTI_STAND.z + 4.0 };   // тук пада (краката му)
const M2_HOME = { x: ANTI_STAND.x - 0.4, z: ANTI_STAND.z + 4.9 };   // Обект 02 — над трупа
const LAB_DOOR_OUT = { x: 68 * CELL + CELL / 2, z: LAB.z1 + 1.4 };  // пред вратата на лабораторията
const M2_LEAP_FROM = { x: LAB.x1 - 7.4, z: LAB.z1 - 4.2 };          // оттук скача (над масата)
const M2_CHASE_SPEED = 5.2;   // почти колкото тичаш ти (5.5) — не спирай!
const M2_SWIPE_DAMAGE = 25;   // 4 удара и си мъртъв
const M1_BASE_YAW = monster.baseYaw;
// Местата, които Обект 02 обикаля из мазето ([колона, ред] от MAP2)
const M2_PATROL = [
  M2_HOME,
  ...[[8, 10], [20, 10], [30, 10], [10, 20], [25, 20], [35, 17], [5, 15], [20, 15], [27, 6], [5, 26], [23, 25], [31, 26]]
    .map(([c, r]) => cellCenter(L2_OFF + c, r)),
].filter((p) => monsterCanStand(p.x, p.z));
// Обект 01 долу: същите места, но не и в лабораторията (там е резервоарът с Обект 02)
const M1_PATROL_L2 = M2_PATROL.filter((p) => p !== M2_HOME && !(p.x > LAB.x0 && p.x < LAB.x1 && p.z > LAB.z0 && p.z < LAB.z1));

const labScene = {
  active: false, phase: 'off', t: 0, path: [], flags: {},
  near: 0, seen: false,
  m1: { x: 0, z: 0, yaw: 0 },
  m2: { x: 0, z: 0, yaw: 0, y: 0, pose: 'crouch' },
  lungeT: -1, impactT: -1, leapT: -1, fall: 0, sfxT: 0, stepT: 0,
  armV: null, lamps: [],
};
const cineEl = document.getElementById('cine');

// Спринцовката в ръката (от първо лице)
const fpSyr = makeFPSyringe();
fpSyr.visible = false;
fpSyr.userData.dynamic = true;
camera.add(fpSyr);

// Празната спринцовка остава забита в гърдите на Обект 01
const stuckSyringe = makeSyringeSmall();
stuckSyringe.visible = false;
stuckSyringe.position.set(0.05, 0.68, 0.2);
stuckSyringe.rotation.set(0, Math.PI / 2 + 0.3, -0.4);
m1Parts.torso.add(stuckSyringe);

// Локвата кръв под трупа
const m1Puddle = makePuddle(1, 1, 0x3a0605);
m1Puddle.visible = false;
scene.add(m1Puddle);

// Ръката, която Обект 02 откъсва
const m1Arm = m1Parts.armR.shoulder;
const M1_ARM_POS = { x: m1Arm.position.x, y: m1Arm.position.y, z: m1Arm.position.z };

function easeIO(k) {
  k = Math.max(0, Math.min(1, k));
  return k * k * (3 - 2 * k);
}
function turnAngle(cur, target, k) {
  let a = target - cur;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return cur + a * Math.min(1, k);
}
// камерата гледа към точката (x, y, z) — плавно
function camLookAt(x, y, z, dt, speed) {
  const d = Math.max(0.3, Math.hypot(x - player.x, z - player.z));
  const yaw = Math.atan2(-(x - player.x), -(z - player.z));
  const pitch = Math.atan2(y - (player.y + player.eye), d);
  const k = 1 - Math.exp(-dt * speed);
  player.yaw = turnAngle(player.yaw, yaw, k);
  player.pitch += (pitch - player.pitch) * k;
}
// придвижва точка p към (tx, tz) със скорост speed; връща колко остава
function moveToward(p, tx, tz, speed, dt) {
  const dx = tx - p.x;
  const dz = tz - p.z;
  const d = Math.hypot(dx, dz);
  if (d < 0.001) return 0;
  const step = Math.min(d, speed * dt);
  p.x += (dx / d) * step;
  p.z += (dz / d) * step;
  return d - step;
}

function canStartLabScene() {
  return !labScene.active && !player.labSceneDone && !player.dead && !player.pinned && !hidden &&
    !readingNote && !viewingCams && !safeUI.open && levelMove.t < 0 && gameState === 'playing';
}

function startLabScene() {
  if (!canStartLabScene()) return;
  player.readMarinov = true; // вече знае какво е това
  labScene.active = true;
  labScene.phase = 'walk';
  labScene.t = 0;
  labScene.flags = {};
  labScene.lungeT = -1;
  labScene.impactT = -1;
  labScene.leapT = -1;
  labScene.fall = 0;
  labScene.sfxT = 0;
  labScene.stepT = 0;
  labScene.armV = null;
  labScene.near = 0.25;
  labScene.seen = false;
  // пътят до бюрото (ако си от другата страна — заобикаля)
  labScene.path = [];
  if (player.z < ANTI_DESK.z + 0.6) {
    const sx = player.x < ANTI_DESK.x ? ANTI_DESK.x - 1.3 : ANTI_DESK.x + 1.3;
    labScene.path.push({ x: sx, z: player.z }, { x: sx, z: ANTI_STAND.z });
  }
  labScene.path.push({ x: ANTI_STAND.x, z: ANTI_STAND.z });
  // пистолетът се прибира, фенерът светва
  if (gun.out) {
    gun.out = false;
    playHolster(false);
    updateInventoryHud();
  }
  if (player.hasFlashlight) player.flashOn = true;
  laterQueue.length = 0;
  hud.classList.add('cinematic');
  cineEl.classList.add('on');
  // Обект 01 идва за сцената (засега не се вижда)
  setMonsterKind(1);
  monster.group.visible = false;
  monster.state = 'scene';
  monster.stateT = 0;
  monster.gape = 0;
  labScene.m1 = { x: LAB_DOOR_OUT.x, z: LAB_DOOR_OUT.z, yaw: Math.PI };
  // Обект 02 — свит в тъмния ъгъл
  labScene.m2 = { x: M2_LAIR.x, z: M2_LAIR.z, yaw: Math.atan2(ANTI_STAND.x - M2_LAIR.x, ANTI_STAND.z - M2_LAIR.z), y: 0, pose: 'crouch' };
  m2.group.visible = false;
  // лампите в лабораторията (ще премигват при рева)
  labScene.lamps = l2Lights.filter((l) => l.light.position.x > LAB.x0 && l.light.position.x < LAB.x1 &&
    l.light.position.z > LAB.z0 && l.light.position.z < LAB.z1);
}

// Слага трупа на Обект 01 на мястото му (k = колко е паднал, 0..1)
function placeM1Corpse(x, z, k, twitch, time) {
  const g = m1Parts.group;
  g.visible = true;
  g.position.set(x, 0, z + 0.6 * k);
  g.rotation.y = Math.PI;               // главата му сочи на юг (от теб)
  m1Parts.body.rotation.set(-Math.PI / 2 * easeIO(k), 0, 0);
  m1Parts.body.position.set(0, 0.17 * k, 0);
  if (k > 0.3) poseCorpse(m1Parts, twitch, time);
}

// Откъсната ръка лежи на пода (след зареждане)
function placeTornArm() {
  scene.attach(m1Arm);
  m1Arm.scale.setScalar(m1Parts.scale);
  layArmFlat(M1_FALL.x + 1.7, M1_FALL.z + 1.6, 0.9);
}
// ПОПРАВКА: ръката стърчеше с китката във въздуха — сега лежи цялата на пода
function layArmFlat(x, z, yaw) {
  m1Arm.rotation.order = 'YXZ';                  // първо легнала (X), после завъртяна по пода (Y)
  m1Arm.rotation.set(Math.PI / 2, yaw, 0);
  m1Arm.position.set(x, 0.065 * m1Parts.scale + 0.01, z);
  m1Parts.armR.elbow.rotation.set(-0.06, 0, 0);   // изпъната (леко към пода)
}

// Обект 02 става "чудовището" (ИИ-то вече управлява него)
function becomeM2(x, z, yaw) {
  setMonsterBody(m2);
  monster.kind = 2;
  setMonsterKind(2);
  m2.group.visible = true;
  MONSTER_POS.x = x;
  MONSTER_POS.z = z;
  monster.yaw = yaw;
  monster.baseYaw = 0;
  monster.group.position.set(x, 0, z);
  monster.group.rotation.y = yaw;
  monster.body.position.y = 0;
  monster.state = 'idle';
  monster.stateT = 0;
  monster.path = [];
  monster.pathTimer = 0;
  monster.lostT = 0;
  monster.lastKnown = { x, z };
  monster.firstPounce = false;
  monster.pounceCooldown = 6;
  monster.chargeCooldown = 7;
  monster.idleT = 8;
  monster.patrolTarget = M2_HOME;
  monster.lookYaw = 0;
  monster.leapHeight = 0;
  monster.pinDir = null;
  monster.attackT = 0;
  monster.hitDone = false;
  monster.stuckT = 0;
  monster.sideT = 0;
  monster.blockedT = 0;
  monster.noticeT = 0;
}

function endLabScene() {
  labScene.active = false;
  labScene.phase = 'off';
  hud.classList.remove('cinematic');
  cineEl.classList.remove('on');
  fpSyr.visible = false;
  camera.fov = settings.fov;
  camera.updateProjectionMatrix();
  for (const l of labScene.lamps) l.mode = 'steady';
  player.labSceneDone = true;
  // Обект 02 поема — реве и тръгва след теб
  becomeM2(labScene.m2.x, labScene.m2.z, labScene.m2.yaw);
  monster.state = 'roar';
  monster.stateT = 0;
  roarAtPlayer(Math.hypot(player.x - MONSTER_POS.x, player.z - MONSTER_POS.z));
  setObjective('escape2');
  sayLater(VOICE.sceneRun, 0.5);
  makeCheckpoint(); // ако умреш — почваш от тук
}

// Нова игра / зареждане: всичко от сцената обратно
function resetLabScene() {
  if (labScene.active) {
    for (const l of labScene.lamps) l.mode = 'steady';
  }
  labScene.active = false;
  labScene.phase = 'off';
  hud.classList.remove('cinematic');
  cineEl.classList.remove('on');
  fpSyr.visible = false;
  camera.fov = settings.fov;
  camera.updateProjectionMatrix();
  // Обект 01 си е пак чудовището
  setMonsterBody(m1Parts);
  monster.kind = 1;
  setMonsterKind(1);
  monster.baseYaw = M1_BASE_YAW;
  m1Parts.body.rotation.set(0, 0, 0);
  m1Parts.body.position.set(0, 0, 0);
  stuckSyringe.visible = false;
  m1Puddle.visible = false;
  if (m1Arm.parent !== m1Parts.torso) m1Parts.torso.add(m1Arm);
  m1Arm.position.set(M1_ARM_POS.x, M1_ARM_POS.y, M1_ARM_POS.z);
  m1Arm.rotation.order = 'XYZ';
  m1Arm.rotation.set(0, 0, 0);
  m1Arm.scale.set(1, 1, 1);
  m2.group.visible = false;
  labSyringe.visible = true;
}

// След зареждане — ако сцената е минала: трупът лежи, Обект 02 е тук
function applyLabState(data) {
  labSyringe.visible = !player.labSceneDone;
  if (!player.labSceneDone) return;
  becomeM2(M2_HOME.x, M2_HOME.z, 0);
  placeM1Corpse(M1_FALL.x, M1_FALL.z, 1, 0, 0);
  stuckSyringe.visible = true;
  m1Puddle.visible = true;
  m1Puddle.position.set(M1_FALL.x, 0.022, M1_FALL.z + 1.8);
  m1Puddle.scale.set(2.4, 2.0, 1);
  placeTornArm();
  // записано, докато те гони (например точката след сцената) — пак те вижда
  if (data && data.m2Alert && Math.hypot(player.x - M2_HOME.x, player.z - M2_HOME.z) < 14) {
    monster.yaw = Math.atan2(player.x - M2_HOME.x, player.z - M2_HOME.z);
    monster.group.rotation.y = monster.yaw;
    monster.state = 'roar';
    monster.stateT = 0;
    roarAtPlayer(Math.hypot(player.x - M2_HOME.x, player.z - M2_HOME.z));
  }
}

// ---------- самата сцена (всеки кадър) ----------
function updateLabScene(dt, time) {
  if (!labScene.active) return;
  const S = labScene;
  const f = S.flags;
  const once = (key) => (f[key] ? false : (f[key] = true));
  const m1 = S.m1;
  const M2 = S.m2;

  // ---- 1. Василев сам отива до бюрото ----
  if (S.phase === 'walk') {
    const target = S.path[0];
    const left = moveToward(player, target.x, target.z, 2.1, dt);
    camLookAt(labSyringe.position.x, 0.9, labSyringe.position.z, dt, 4);
    S.stepT -= dt;
    if (S.stepT <= 0) {
      S.stepT = 0.48;
      playFootstep('walk');
    }
    if (left < 0.02) {
      S.path.shift();
      if (S.path.length === 0) {
        S.phase = 'main';
        S.t = 0;
      }
    }
    return;
  }

  S.t += dt;
  const T = S.t;
  const panM1 = panTo(m1.x, m1.z) * 0.7;
  const panM2 = panTo(M2.x, M2.z) * 0.7;

  // ---- 2. Взима спринцовката ----
  if (once('look')) say(VOICE.sceneAntidote);
  if (T < 2.3) camLookAt(labSyringe.position.x, 0.8, labSyringe.position.z, dt, 4);
  if (T >= 1.3 && once('take')) {
    labSyringe.visible = false;
    playGlass();
    fpSyr.visible = true;
  }
  // ръката със спринцовката
  if (fpSyr.visible) {
    let y = -0.2;
    let zz = -0.36;
    let rx = 0.15;
    const up = easeIO((T - 1.3) / 0.6);
    y = -0.5 + up * 0.3;
    if (S.lungeT >= 0) {
      const u = T - S.lungeT;
      if (u < 0.22) {            // засилва се назад
        zz = -0.36 + easeIO(u / 0.22) * 0.1;
        y += easeIO(u / 0.22) * 0.06;
        rx = 0.15 - easeIO(u / 0.22) * 0.3;
      } else if (u < 0.34) {     // ЗАБИВА!
        const k = easeIO((u - 0.22) / 0.12);
        zz = -0.26 - k * 0.34;
        y = -0.14 + k * 0.02;
        rx = -0.15 + k * 0.1;
      } else {                   // ръката се прибира — празна
        const k = easeIO((u - 0.5) / 0.5);
        zz = -0.6 + k * 0.2;
        y = -0.12 - k * 0.45;
        rx = -0.05;
        if (u > 1.0) fpSyr.visible = false;
      }
    }
    fpSyr.position.set(0.13, y, zz);
    fpSyr.rotation.set(rx, 0.12, 0.1);
  }

  // ---- 3. Обект 01 идва зад теб ----
  if (T >= 2.0 && once('m1in')) {
    monster.group.visible = true;
    const door = doors.find((d) => d.keyId === 'lab');
    if (door && !door.isOpen) {
      swingAwayFrom(door, m1.x, m1.z);
      door.isOpen = true;
      playBang(0.9, panM1);
    }
    playGrowl(1, panM1);
    S.near = 0.5;
  }
  if (T >= 2.0 && S.lungeT < 0) {
    let speed = 0;
    if (T < 3.3) speed = 1.8;                // влиза бавно
    else if (T >= 5.0) speed = 5.2;          // ...и тръгва към теб
    const left = moveToward(m1, M1_STOP.x, M1_STOP.z, speed, dt);
    m1.yaw = turnAngle(m1.yaw, Math.atan2(player.x - m1.x, player.z - m1.z), dt * 6);
    monster.speedNow = speed;
    if (speed > 0) {
      const before = Math.floor(monster.walkPhase / Math.PI);
      monster.walkPhase += dt * (2 + speed * 1.6);
      if (Math.floor(monster.walkPhase / Math.PI) !== before) playMonsterStep(1, panM1);
    }
    if (T >= 3.3 && T < 5.0) {
      if (once('behind')) {
        say(VOICE.sceneBehind);
        playRoar(1, panM1);
        scareSpike = 1;
        S.near = 0.8;
        S.seen = true;
      }
      monster.roarT = ROAR_TIME * (1 - (T - 3.3) / 1.7);
      animMonster(monster, 'roar', time, dt);
    } else {
      animMonster(monster, 'walk', time, dt);
    }
    if (T >= 5.0) {
      const d = Math.hypot(player.x - m1.x, player.z - m1.z);
      S.near = Math.max(S.near, 1 - (d - 2) / 14);
      if (d < 7 && once('stabLine')) say(VOICE.sceneStab);
      if (left < 0.05 || d < 2.45) {
        S.lungeT = T;               // замахва — ти забиваш иглата
        monster.attackT = 0;
        monster.attackArm = 1;
      }
    }
    if (T > 2.5) camLookAt(m1.x, 2.15, m1.z, dt, T < 3.4 ? 3.2 : 6);
  }

  // ---- 4. Забиваш иглата ----
  if (S.lungeT >= 0) {
    const u = T - S.lungeT;
    if (u < 0.32) {
      monster.attackT = Math.min(0.36, u * 1.2) * ATTACK_TIME; // вдига ръката...
      animMonster(monster, 'attack', time, dt);
      camLookAt(m1.x, 2.0, m1.z, dt, 8);
    }
    if (u >= 0.3 && once('stab')) {
      playStab();
      camShake = 0.5;
      stuckSyringe.visible = true;
      spawnBlood(m1.x + (player.x - m1.x) * 0.25, 1.75, m1.z + (player.z - m1.z) * 0.25);
      playM1Death(1, panM1, 2.6);
      scareSpike = 1;
    }
    // залита назад, пищи
    if (u >= 0.32 && S.impactT < 0) {
      moveToward(m1, M1_FALL.x, M1_FALL.z, 1.1, dt);
      animMonster(monster, 'stagger', time, dt);
      if (S.leapT < 0 && u < 1.6) camLookAt(m1.x, 1.9, m1.z, dt, 4);
    }

    // ---- 5. От тъмното — ОБЕКТ 02 ----
    if (u >= 1.0 && once('eyes')) {
      m2.group.visible = true;
      m2.stateT = 1;
    }
    if (u >= 1.4 && once('roar2')) {
      playRoar2(1, panM2, true);
      scareSpike = 1;
      S.near = 1;
      for (const l of S.lamps) {
        l.mode = 'flicker';
        l.flicker = 1.6;
      }
    }
    if (u >= 2.2 && once('what')) say(VOICE.sceneWhat);
    if (m2.group.visible && S.impactT < 0) {
      if (u < 1.4) {
        M2.pose = 'crouch';
      } else if (u < 3.0) {
        M2.pose = 'roar';
        m2.roarT = ROAR_TIME * (1 - (u - 1.4) / 1.6);
        M2.yaw = turnAngle(M2.yaw, Math.atan2(player.x - M2.x, player.z - M2.z), dt * 4);
      } else if (S.leapT < 0) {
        // тича към масата и скача
        M2.pose = 'walk';
        m2.speedNow = 7;
        const before = Math.floor(m2.walkPhase / Math.PI);
        m2.walkPhase += dt * (2 + 7 * 1.6);
        if (Math.floor(m2.walkPhase / Math.PI) !== before) playMonsterStep(1.2, panM2);
        const left = moveToward(M2, M2_LEAP_FROM.x, M2_LEAP_FROM.z, 7, dt);
        M2.yaw = turnAngle(M2.yaw, Math.atan2(M2_LEAP_FROM.x - M2.x, M2_LEAP_FROM.z - M2.z), dt * 10);
        if (left < 0.05) {
          S.leapT = T;
          S.leapFrom = { x: M2.x, z: M2.z };
          playGrowl2(1, panM2, true);
        }
      }
      if (S.leapT >= 0) {
        // скокът — право върху Обект 01
        const k = Math.min(1, (T - S.leapT) / 0.6);
        M2.pose = 'leap';
        M2.x = S.leapFrom.x + (m1.x - S.leapFrom.x) * k;
        M2.z = S.leapFrom.z + (m1.z + 0.5 - S.leapFrom.z) * k;
        M2.y = Math.sin(k * Math.PI) * 1.5;
        M2.yaw = turnAngle(M2.yaw, Math.atan2(m1.x - M2.x, m1.z - M2.z), dt * 10);
        if (k >= 1) {
          S.impactT = T;
          M2.y = 0;
        }
      }
      if (u >= 1.4) camLookAt(M2.x, 1.6 + M2.y, M2.z, dt, S.leapT >= 0 ? 7 : 3.5);
    }
  }

  // ---- 6. Разкъсва го ----
  if (S.impactT >= 0) {
    const v = T - S.impactT;
    if (once('impact')) {
      playBodyImpact(1, panM2);
      playM1Death(0.85, panM2, 1.5);
      camShake = 0.7;
      M1_FALL.x = m1.x;
      M1_FALL.z = m1.z;
      m1Puddle.visible = true;
      m1Puddle.position.set(m1.x, 0.022, m1.z + 1.8);
      S.sfxT = 0.25;
      setMonsterKind(2);
    }
    S.fall = Math.min(1, v / 0.4);
    const twitch = Math.max(0, 1 - v / 3.2);
    placeM1Corpse(M1_FALL.x, M1_FALL.z, S.fall, twitch, time);
    const ps = 0.6 + Math.min(1, v / 3) * 1.8;
    m1Puddle.scale.set(ps, ps * 0.85, 1);
    // Обект 02 е върху него
    M2.x += (M2_HOME.x - M2.x) * Math.min(1, dt * 6);
    M2.z += (M2_HOME.z - M2.z) * Math.min(1, dt * 6);
    if (v < 3.2) {
      M2.pose = 'maul';
      M2.yaw = turnAngle(M2.yaw, 0, dt * 6);
      S.sfxT -= dt;
      if (S.sfxT <= 0) {
        S.sfxT = 0.3 + Math.random() * 0.18;
        const r = Math.random();
        if (r < 0.4) playRip(0.9, panM2);
        else if (r < 0.75) playCrunch(0.9, panM2);
        else playBite(0.8);
        spawnBlood(M1_FALL.x + (Math.random() - 0.5) * 0.6, 0.6 + Math.random() * 0.5, M1_FALL.z + 1.4 + Math.random() * 0.6);
      }
      if (v >= 0.2 && once('g1')) playGrowl2(1, panM2, true);
      if (v >= 1.9 && once('g2')) playGrowl2(0.9, panM2, true);
      // откъсва му ръката
      if (v >= 1.5 && once('arm')) {
        scene.attach(m1Arm);
        S.armV = { x: 2.2, y: 3.2, z: 1.4, rx: 7, rz: 5 };
        playRip(1.3, panM2);
        playCrunch(1.2, panM2);
        camShake = 0.35;
        for (let i = 0; i < 3; i++) spawnBlood(M1_FALL.x + 0.4, 0.9, M1_FALL.z + 1.5);
      }
      camLookAt(M2.x, 1.1, M2.z + 0.6, dt, 3);
    } else {
      // ---- 7. Спира... обръща се... и те поглежда ----
      if (once('stop')) S.near = 1;
      if (v < 4.6) {
        M2.pose = 'stand';
        // първо обръща главата към теб, после и цялото тяло
        const want = Math.atan2(player.x - M2.x, player.z - M2.z);
        let rest = want - M2.yaw;
        while (rest > Math.PI) rest -= Math.PI * 2;
        while (rest < -Math.PI) rest += Math.PI * 2;
        m2.lookYaw = Math.max(-1.1, Math.min(1.1, rest)) * Math.min(1, (v - 3.2) * 2);
        if (v > 3.6) M2.yaw = turnAngle(M2.yaw, want, dt * 2.4);
        if (v >= 3.3 && once('g3')) playGrowl2(0.6, panM2, true);
      } else {
        M2.pose = 'stare';
        m2.lookYaw = 0;
        M2.yaw = turnAngle(M2.yaw, Math.atan2(player.x - M2.x, player.z - M2.z), dt * 6);
      }
      camLookAt(M2.x, 2.0, M2.z, dt, 2.5);
      // камерата се "приближава" към очите му
      const zoom = easeIO((v - 4.6) / 1.2);
      camera.fov = settings.fov - zoom * 18;
      camera.updateProjectionMatrix();
      if (v >= 6.2) {
        endLabScene();
        return;
      }
    }
  }

  // ---- откъснатата ръка лети и пада ----
  if (S.armV) {
    m1Arm.position.x += S.armV.x * dt;
    m1Arm.position.y += S.armV.y * dt;
    m1Arm.position.z += S.armV.z * dt;
    m1Arm.rotation.x += S.armV.rx * dt;
    m1Arm.rotation.z += S.armV.rz * dt;
    S.armV.y -= 9.8 * dt;
    if (m1Arm.position.y <= 0.12 && S.armV.y < 0) {
      layArmFlat(m1Arm.position.x, m1Arm.position.z, m1Arm.rotation.y); // пада и остава да лежи на пода
      S.armV = null;
    }
  }

  // ---- моделите в света ----
  if (S.impactT < 0) {
    monster.group.position.set(m1.x, 0, m1.z);
    monster.group.rotation.y = m1.yaw;
  }
  if (m2.group.visible) {
    m2.stateT += dt;
    m2.group.position.set(M2.x, M2.y, M2.z);
    m2.group.rotation.y = M2.yaw;
    animMonster(m2, M2.pose, time, dt);
    // в тъмния ъгъл в началото се виждат само очите
    if (S.flags.stop) m2.eyeMat.color.setRGB(1, 0.16, 0.06);
  }
}

// =====================================================
//  ЕТАП 21 — КАК ДА УБИЕШ ОБЕКТ 02
//  Архивът -> бомба (3 части) -> взрив -> поддръжката (газ) ->
//  генераторът (мини игра) -> трупът на количката -> пещта -> огън
// =====================================================

// ---------- Досието в архива на Маринов ----------
const archiveBox = new THREE.Group();
{
  const cardboard = new THREE.MeshLambertMaterial({ color: 0x9a7a4a });
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.32, 0.38), cardboard);
  b.position.y = 0.16;
  archiveBox.add(b);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.04, 0.4), cardboard);
  lid.position.set(0.32, 0.03, 0.1);
  lid.rotation.y = 0.5;
  archiveBox.add(lid);
  const stamp = new THREE.Mesh(
    new THREE.PlaneGeometry(0.4, 0.12),
    new THREE.MeshLambertMaterial({
      emissive: 0x141210,
      map: makeTexture(96, 28, (c, w, h) => {
        c.fillStyle = '#9a7a4a';
        c.fillRect(0, 0, w, h);
        c.strokeStyle = '#a01818';
        c.lineWidth = 2;
        c.strokeRect(3, 3, w - 6, h - 6);
        c.fillStyle = '#a01818';
        c.font = 'bold 12px Arial';
        c.textAlign = 'center';
        c.fillText('SUBJECT 02', w / 2, 18);
      }),
    })
  );
  stamp.position.set(0, 0.2, 0.192);
  archiveBox.add(stamp);
  const papers = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 0.3), new THREE.MeshLambertMaterial({ color: 0xd8d0b8 }));
  papers.position.y = 0.33;
  archiveBox.add(papers);
}
place(archiveBox, ARC.x1 - 1.3, ARC.z0 + 1.6, -0.4);
addSolid(ARC.x1 - 1.3, ARC.z0 + 1.6, 0.6, 0.5);
archiveBox.userData.interact = {
  prompt: () => (player.labSceneDone ? "Search the box ('SUBJECT 02')" : "A box ('SUBJECT 02')"),
  use: () => {
    openNote(NOTE_SUBJECT02);
    playPaper(true);
    if (!player.readArchive && player.labSceneDone) noteOnClose = afterArchive;
  },
};
function afterArchive() {
  player.readArchive = true;
  say(VOICE.readArchive);
  sayLater(VOICE.readArchive2, 4.0);
  sayLater(VOICE.readArchive3, 8.6);
  refreshQuest();
  makeCheckpoint();
}

// ---------- Частите за бомбата ----------
function bombParts() {
  return (player.hasTNT ? 1 : 0) + (player.hasDetonator ? 1 : 0) + (player.hasTimer ? 1 : 0);
}
function gotBombPart() {
  if (bombParts() === 3 && !player.hasBomb && !player.maintOpen) {
    player.hasBomb = true;
    later(() => {
      showToast('HOMEMADE EXPLOSIVE  —  PLACE IT ON THE RUBBLE');
      playSearch();
    }, 2.4);
    sayLater(VOICE.bombReady, 2.6);
  }
  updateInventoryHud();
  refreshQuest();
}

// 1) будилникът — до твоето легло (Казарма 1)
const alarmClock = makeAlarmClock();
alarmClock.position.set(MY_BED.x + 0.22, 0.4, B1.z0 + 2.35);
alarmClock.rotation.y = -0.3;
scene.add(alarmClock);
rayTargets.push(alarmClock);
alarmClock.userData.interact = {
  prompt: () => (player.readArchive ? 'Take the alarm clock' : null),
  use: () => {
    player.hasTimer = true;
    removeItem(alarmClock);
    playPickup();
    showToast('TIMER (ALARM CLOCK)  ' + bombParts() + '/3');
    sayLater(VOICE.takeClock, 0.3);
    gotBombPart();
  },
};
allItems.push(alarmClock);

// 2) детонаторът — в кутията "EXPLOSIVES" в командния център
const explBox = makeExplosivesBox();
place(explBox.group, CMD.x1 - 0.14, CMD.z0 + 19.5, -Math.PI / 2);
explBox.group.position.y = 1.35;
explBox.group.userData.interact = {
  prompt: () => (player.readArchive && !player.hasDetonator ? 'Open the explosives box' : null),
  use: () => {
    player.hasDetonator = true;
    explBox.door.rotation.y = -1.9;
    explBox.detonator.visible = false;
    playLocker(true);
    playPickup();
    showToast('DETONATOR  ' + bombParts() + '/3');
    sayLater(VOICE.takeDetonator, 0.3);
    gotBombPart();
  },
};

// 3) тротилът — мъртъв сапьор в контролния пункт (етаж 2)
const sapper = place(makeCorpse(), CHK.x0 + 10.5, CHK.z0 + 24, 0.8);
bloodAt(CHK.x0 + 10.6, CHK.z0 + 24, 1.6, 1.1);
const sapperBag = makeSapperBag();
place(sapperBag.group, CHK.x0 + 11.6, CHK.z0 + 22.9, 2.6);
sapperBag.group.userData.interact = {
  prompt: () => (player.readArchive && !player.hasTNT ? 'Take the TNT' : null),
  use: () => {
    player.hasTNT = true;
    sapperBag.tnt.visible = false;
    playSearch();
    showToast('TNT BLOCK  ' + bombParts() + '/3');
    sayLater(VOICE.takeTNT, 0.3);
    gotBombPart();
  },
};

// ---------- Бомбата на развалините ----------
const bombObj = makeBomb();
bombObj.group.visible = false;
bombObj.group.userData.dynamic = true;
bombObj.group.position.set(BOMB_SPOT.x, 0, BOMB_SPOT.z);
bombObj.group.rotation.y = Math.PI / 2;
scene.add(bombObj.group);
const BOMB_TIME = 10;
const bombState = { t: -1, flash: 0 };
const blastLight = new VLamp(0xffa050, 0, 22, 2);
blastLight.position.set(BOMB_SPOT.x + 1, 1.5, BOMB_SPOT.z);
scene.add(blastLight);
const dustMat = new THREE.MeshBasicMaterial({ color: 0x8a8478 });

rubble.userData.interact = {
  prompt: () => {
    if (player.maintOpen || bombState.t >= 0) return null;
    if (player.hasBomb) return 'Place the explosive';
    return player.readArchive ? 'Collapsed corridor (you need an explosive)' : 'Collapsed corridor';
  },
  use: () => {
    if (player.maintOpen || bombState.t >= 0) return;
    if (!player.hasBomb) {
      showToast(player.readArchive ? 'MAKE AN EXPLOSIVE FIRST  ' + bombParts() + '/3' : 'THE CORRIDOR HAS COLLAPSED');
      return;
    }
    player.hasBomb = false;
    bombObj.group.visible = true;
    bombState.t = BOMB_TIME;
    playKey();
    showToast('RUN!  10 SECONDS');
    say(VOICE.bombPlaced);
    updateInventoryHud();
  },
};

function updateBomb(dt) {
  if (bombState.flash > 0) {
    bombState.flash = Math.max(0, bombState.flash - dt * 2.5);
    blastLight.intensity = bombState.flash * 9;
  }
  if (bombState.t < 0) return;
  const before = Math.ceil(bombState.t);
  bombState.t -= dt;
  bombObj.ledMat.color.setHex((bombState.t % 1) > 0.5 ? 0xff2010 : 0x300404);
  if (Math.ceil(bombState.t) !== before && bombState.t > 0) playBeep(bombState.t < 3.2);
  if (bombState.t <= 0) explodeBomb();
}

function explodeBomb() {
  bombState.t = -1;
  bombState.flash = 1;
  bombObj.group.visible = false;
  rubble.visible = false;
  rubbleAfter.visible = true;
  disableSolid(rubbleSolid);
  player.maintOpen = true;
  const d = Math.hypot(player.x - BOMB_SPOT.x, player.z - BOMB_SPOT.z);
  playExplosion(Math.max(0.55, 1.15 - d / 70), panTo(BOMB_SPOT.x, BOMB_SPOT.z) * 0.6);
  camShake = Math.max(camShake, d < 30 ? 1.6 - d / 30 : 0.35);
  for (let i = 0; i < 4; i++) spawnBlood(BOMB_SPOT.x + 1, 0.6 + i * 0.5, BOMB_SPOT.z, dustMat, 12, 7, 1.6);
  // от тавана над теб се сипе прах (цялата база се разтърси)
  if (d < 40) {
    for (let i = 0; i < 3; i++) {
      later(() => spawnBlood(player.x + (Math.random() - 0.5) * 3, 2.8, player.z + (Math.random() - 0.5) * 3, dustMat, 6, 1.2, 1.4), 0.2 + i * 0.35);
    }
  }
  if (d < 5) {
    hurtFlash = 1;
    const k = Math.max(0.3, d);
    pushX = ((player.x - BOMB_SPOT.x) / k) * 10;
    pushZ = ((player.z - BOMB_SPOT.z) / k) * 10;
    damagePlayer(65);
  } else if (d < 9) {
    hurtFlash = 0.7;
    damagePlayer(20);
  }
  // Обект 02 чу взрива долу — идва горе!
  player.m2Up = true;
  if (monster.kind === 2) {
    monster.followT = 9;
    monster.followHot = true;               // идва бързо — право към взрива
    monster.followTarget = { x: BOMB_SPOT.x + 2, z: BOMB_SPOT.z };
  }
  sayLater(VOICE.bombAfter, 2.4);
  refreshQuest();
  if (!player.dead) makeCheckpoint();
}

// ---------- Поддръжката (етаж 1): котел, тръби, ГЛАВНИЯТ ГАЗОВ КРАН ----------
const MAINT = roomBounds('maint'); // x 30..51, z 84..102
const gasMain = makeGasMain();
place(gasMain.group, MAINT.x0 + 17, MAINT.z0 + 0.05, 0);
addSolid(MAINT.x0 + 17, MAINT.z0 + 0.3, 3.4, 0.6);
gasMain.group.userData.interact = {
  prompt: () => (player.gasOn || gasAnim.t >= 0 ? null : 'Open the gas valve'),
  use: () => {
    if (player.gasOn || gasAnim.t >= 0) return;
    gasAnim.t = 0;
    playGasHiss();
  },
};
const gasAnim = { t: -1 };
function updateGasValve(dt) {
  if (gasAnim.t < 0) return;
  gasAnim.t += dt;
  const k = Math.min(1, gasAnim.t / 2.2);
  gasMain.wheel.rotation.z = -k * Math.PI * 3;
  gasMain.needle.rotation.z = 1.3 - k * 2.0;
  if (k >= 1) {
    gasAnim.t = -1;
    player.gasOn = true;
    showToast('GAS: ON');
    say(VOICE.gasOn);
    updateFurnacePanel();
    refreshQuest();
    makeCheckpoint();
  }
}
put(makeBoiler(), MAINT.x0 + 2.6, MAINT.z0 + 3.2, 0, 2.3, 2.3);
put(makeWorkbench(), MAINT.x0 + 10, MAINT.z1 - 0.5, Math.PI, 2.4, 0.8);
for (let i = 0; i < 4; i++) put(makeFilingCabinet(), MAINT.x0 + 0.32, MAINT.z0 + 8 + i * 0.65, Math.PI / 2, 0.62, 0.6);
for (const z of [MAINT.z0 + 7, MAINT.z0 + 10]) put(makeShelf(), MAINT.x1 - 0.22, z, -Math.PI / 2, 0.42, 1.22);
for (const [x, z] of [[MAINT.x1 - 0.7, MAINT.z1 - 0.7], [MAINT.x1 - 1.5, MAINT.z1 - 0.6]]) put(makeBarrel(), x, z, 0, 0.7, 0.7);
put(makeCrate(0.8), MAINT.x0 + 0.8, MAINT.z1 - 0.8, 0.3, 0.9, 0.9);
pipeRun(MAINT.x0 + 1, MAINT.z0 + 0.3, MAINT.x1 - 1, MAINT.z0 + 0.3, 2.6, 0.1);
pipeRun(MAINT.x0 + 0.3, MAINT.z0 + 1, MAINT.x0 + 0.3, MAINT.z1 - 1, 2.45, 0.08);
pipeRun(MAINT.x1 - 0.3, MAINT.z0 + 1, MAINT.x1 - 0.3, MAINT.z1 - 1, 2.6, 0.12);
place(makeCorpse(false), MAINT.x0 + 12, MAINT.z0 + 9, 1.9);
bloodAt(MAINT.x0 + 12.1, MAINT.z0 + 9, 1.6, 1.2);
// (ПОПРАВКА: беше точно над вратата — сега е на стената до газовия кран)
wallSign(['DANGER', 'GAS LINES'], MAINT.x0 + 19.6, 2.0, MAINT.z0 + 0.03, 0, 1.2);

// ---------- Пултът на пещта: лампичките ГАЗ и ТОК ----------
function updateFurnacePanel() {
  incPanel.gasLampMat.color.setHex(player.gasOn ? 0x30ff50 : 0x2a1a08);
  incPanel.powerLampMat.color.setHex(player.genRepaired && player.powerOn ? 0x30ff50 : 0x2a1a08);
  incPanel.lampMat.color.setHex(player.gasOn && player.genRepaired ? 0xff3020 : 0x3a0a08);
}

// ---------- Обект 02 ходи между етажите (след взрива) ----------
const M2_PATROL_L1 = [[9, 4], [9, 12], [9, 20], [12, 25], [18, 12], [18, 20], [25, 9], [34, 9], [37, 15], [37, 24],
  [25, 25], [21, 30], [30, 32], [14, 4], [33, 4], [23, 4], [28, 16], [41, 13], [13, 13]]
  .map(([c, r]) => cellCenter(c, r))
  .filter((p) => monsterCanStand(p.x, p.z));
const M2_ARRIVE = {
  1: { x: HOLE.x0 - 1.3, z: (HOLE.z0 + HOLE.z1) / 2 },
  2: { x: L2_SPAWN.x - 0.8, z: L2_SPAWN.z },
};
const HOT_STATES = ['chase', 'roar', 'search', 'attack', 'chargeWind', 'charge', 'chargeEnd', 'stunned'];

// вика се от updateMonster — ако си на друг етаж, след малко идва и то
function updateM2Follow(dt) {
  const can = monster.kind === 2 ? player.m2Up && !player.m2Dead : m1Roams();
  if (!can || player.dead || monster.state === 'baitEat' || levelMove.t >= 0 ||
      ['feed', 'pin', 'leap', 'pounceWind', 'scene'].includes(monster.state)) {
    monster.followT = null;
    return;
  }
  const mL2 = onLevel2(MONSTER_POS.x);
  const pL2 = onLevel2(player.x);
  if (mL2 === pL2) {
    monster.followT = null;
    return;
  }
  if (monster.followT == null) {
    monster.followT = HOT_STATES.includes(monster.state) ? 6 + Math.random() * 3 : 25 + Math.random() * 20;
    monster.followHot = HOT_STATES.includes(monster.state);
  }
  monster.followT -= dt;
  if (monster.followT > 0) return;
  const lvl = pL2 ? 2 : 1;
  const sp = M2_ARRIVE[lvl];
  // не изскача точно до теб — изчаква малко, ако си до стълбите
  if (Math.hypot(player.x - sp.x, player.z - sp.z) < 5 && !monster.followHot) {
    monster.followT = 3;
    return;
  }
  monster.followT = null;
  MONSTER_POS.x = sp.x;
  MONSTER_POS.z = sp.z;
  monster.path = [];
  monster.pathTimer = 0;
  monster.stateT = 0;
  monster.lostT = 0;
  monster.yaw = lvl === 1 ? -Math.PI / 2 : -Math.PI / 2;
  if (monster.followHot) {
    // гонеше те (или чу взрива) — тръгва право натам
    monster.state = 'chase';
    monster.investigating = true;
    monster.lastKnown = monster.followTarget || { x: player.x, z: player.z };
    monster.followTarget = null;
  } else {
    monster.state = 'return';
    monster.patrolTarget = pickPatrol();
  }
  // чуваш го как се качва/слиза
  const v = Math.max(0.25, 1 - Math.hypot(player.x - sp.x, player.z - sp.z) / 45);
  playMonsterStep(v, panTo(sp.x, sp.z) * 0.7);
  later(() => playMonsterStep(v, panTo(sp.x, sp.z) * 0.7), 0.5);
  later(() => playGrowl(v, panTo(sp.x, sp.z) * 0.7), 0.9);
  if (monster.kind === 2 && lvl === 1 && !player.saidM2Followed) {
    player.saidM2Followed = true;
    sayLater(VOICE.m2Followed, 1.8);
  }
}

// Силен шум (грешен кабел, изгърмял двигател) — идва да види какво е
function makeNoise(x, z, radius) {
  if (!monster.group.visible || monster.kind !== 2 || player.m2Dead) return;
  if (onLevel2(MONSTER_POS.x) !== onLevel2(x)) return;
  if (Math.hypot(MONSTER_POS.x - x, MONSTER_POS.z - z) > radius) return;
  if (['idle', 'search', 'return', 'baitEat'].includes(monster.state)) {
    monster.state = 'chase';
    monster.stateT = 0;
    monster.lostT = 0;
    monster.path = [];
    monster.investigating = true;
    monster.lastKnown = { x, z };
    playGrowl(0.6, panTo(MONSTER_POS.x, MONSTER_POS.z) * 0.7);
  } else if (monster.state === 'chase') {
    monster.lastKnown = { x, z };
  }
}

// ---------- ГЕНЕРАТОРЪТ: мини игра (кабели + палене) ----------
const genUIEl = document.getElementById('genUI');
const genCanvas = document.getElementById('genCanvas');
const genCtx = genCanvas.getContext('2d');
const genStepEl = document.getElementById('genStep');
const genHelpEl = document.getElementById('genHelp');
const WIRES = [['RED', '#c8302a'], ['YELLOW', '#d8c030'], ['BLUE', '#2a62c0'], ['WHITE', '#e8e4d8']];
const GEN_W = 560;
const GEN_H = 340;
const GREEN_ZONE = [0.62, 0.82];
const genUI = {
  open: false, phase: 'wires', cx: GEN_W / 2, cy: GEN_H / 2, held: -1, order: [0, 1, 2, 3],
  connected: [false, false, false, false], rpm: 0, wasHolding: false, lock: false, wins: 0,
  msg: '', msgT: 0, doneT: -1, crankT: 0,
};
const stubY = (i) => 60 + i * 72;

function repairGenerator() {
  if (player.genRepaired) return;
  if (!player.readArchive) {
    showToast("IT'S WRECKED");
    if (!player.saidGenWrecked) {
      player.saidGenWrecked = true;
      say(VOICE.genWrecked);
    }
    return;
  }
  openGenUI();
}
function openGenUI() {
  if (genUI.open) return;
  genUI.open = true;
  genUI.cx = GEN_W / 2;
  genUI.cy = GEN_H / 2;
  genUI.held = -1;
  genUI.rpm = 0;
  genUI.wasHolding = false;
  genUI.lock = false;
  genUI.doneT = -1;
  genUI.msg = '';
  if (!player.genWiresDone) {
    genUI.phase = 'wires';
    genUI.connected = [false, false, false, false];
    genUI.order = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
    if (!player.saidGenFix) {
      player.saidGenFix = true;
      say(VOICE.genFixStart);
    }
  } else {
    genUI.phase = 'crank';
  }
  if (gun.out) {
    gun.out = false;
    updateInventoryHud();
  }
  genUI.lock = true; // E, с който отвори — не се брои, докато не го пуснеш
  genUIEl.classList.remove('hidden');
  crosshairEl.style.visibility = 'hidden';
  drawGenUI();
}
function closeGenUI() {
  if (!genUI.open) return;
  genUI.open = false;
  genUIEl.classList.add('hidden');
  crosshairEl.style.visibility = '';
}
function genClick() {
  if (genUI.phase !== 'wires') return;
  if (genUI.held < 0) {
    for (let i = 0; i < 4; i++) {
      if (!genUI.connected[i] && Math.abs(genUI.cx - 70) < 34 && Math.abs(genUI.cy - stubY(i)) < 26) {
        genUI.held = i;
        playClick();
        return;
      }
    }
    return;
  }
  for (let j = 0; j < 4; j++) {
    if (Math.abs(genUI.cx - (GEN_W - 70)) < 34 && Math.abs(genUI.cy - stubY(j)) < 26) {
      const color = genUI.order[j];
      if (color === genUI.held && !genUI.connected[color]) {
        genUI.connected[color] = true;
        playClick();
        doSpark(0.3);
        if (genUI.connected.every(Boolean)) {
          player.genWiresDone = true;
          genUI.msg = 'WIRES CONNECTED';
          genUI.msgT = 1.5;
          later(() => {
            if (genUI.open) genUI.phase = 'crank';
          }, 0.8);
        }
      } else {
        // ГРЕШНО — искри и трясък (чува се надалеч)
        playZap();
        doSpark(1);
        makeNoise(GEN_POS.x, GEN_POS.z, 16);
        genUI.msg = 'WRONG WIRE!';
        genUI.msgT = 1.2;
        camShake = Math.max(camShake, 0.15);
      }
      genUI.held = -1;
      return;
    }
  }
  genUI.held = -1;
}
function genFinish() {
  player.genRepaired = true;
  playGeneratorStart();
  setPower(true, false);
  sayLater(VOICE.genRunning, 1.2);
  updateFurnacePanel();
  genUI.doneT = 1.6;
  genUI.msg = 'THE GENERATOR IS RUNNING!';
  genUI.msgT = 2;
}
function updateGenUI(dt) {
  if (!genUI.open) return;
  // идва чудовището — бягай!
  if (monster.group.visible && monster.kind === 2 && !onLevel2(MONSTER_POS.x) &&
      ['chase', 'attack', 'roar', 'chargeWind', 'charge'].includes(monster.state) &&
      Math.hypot(MONSTER_POS.x - player.x, MONSTER_POS.z - player.z) < 9) {
    closeGenUI();
    showToast("IT'S COMING!");
    return;
  }
  genUI.msgT = Math.max(0, genUI.msgT - dt);
  if (genUI.doneT >= 0) {
    genUI.doneT -= dt;
    if (genUI.doneT < 0) {
      closeGenUI();
      refreshQuest();
      makeCheckpoint();
      return;
    }
  } else if (genUI.phase === 'crank') {
    const holding = !!keys.KeyE && !genUI.lock;
    if (holding) {
      genUI.rpm += dt * (0.42 + genUI.rpm * 0.9);
      genUI.crankT -= dt;
      if (genUI.crankT <= 0) {
        genUI.crankT = 0.16 / (0.6 + genUI.rpm);
        playCrank(genUI.rpm);
      }
      if (genUI.rpm >= 1) {
        // ПРЕКАЛИ — изгърмява (силно!)
        playBackfire();
        doSpark(1);
        makeNoise(GEN_POS.x, GEN_POS.z, 40);
        camShake = Math.max(camShake, 0.3);
        genUI.rpm = 0;
        genUI.wins = Math.max(0, genUI.wins - 1);
        genUI.lock = true;
        genUI.msg = 'TOO FAST — IT STALLED!';
        genUI.msgT = 1.5;
        if (!player.saidGenStall) {
          player.saidGenStall = true;
          say(VOICE.genStall);
        }
      }
    } else {
      if (genUI.wasHolding && !genUI.lock) {
        if (genUI.rpm >= GREEN_ZONE[0] && genUI.rpm <= GREEN_ZONE[1]) {
          genUI.wins++;
          playEngineCough();
          genUI.msg = genUI.wins >= 3 ? '' : 'GOOD! ' + genUI.wins + '/3';
          genUI.msgT = 1.0;
          if (genUI.wins >= 3) genFinish();
        } else {
          genUI.msg = 'TOO WEAK';
          genUI.msgT = 0.9;
        }
        genUI.rpm = Math.min(genUI.rpm, 0.2);
      }
      genUI.rpm = Math.max(0, genUI.rpm - dt * 0.7);
      if (!keys.KeyE) genUI.lock = false;
    }
    genUI.wasHolding = holding;
  }
  drawGenUI();
}
function drawGenUI() {
  const g = genCtx;
  g.fillStyle = '#1b1e1c';
  g.fillRect(0, 0, GEN_W, GEN_H);
  g.strokeStyle = '#3a3e3a';
  g.lineWidth = 6;
  g.strokeRect(3, 3, GEN_W - 6, GEN_H - 6);
  if (genUI.phase === 'wires') {
    genStepEl.textContent = 'Connect the cables to the matching terminals';
    genHelpEl.textContent = 'Mouse — move  ·  Click — grab / connect  ·  [Q] — leave';
    // вляво: кабелите; вдясно: клемите (надписите са изгорели — гледай ивиците)
    for (let i = 0; i < 4; i++) {
      const y = stubY(i);
      g.fillStyle = '#0c0c0c';
      g.fillRect(14, y - 9, 40, 18);
      g.fillStyle = WIRES[i][1];
      g.fillRect(40, y - 12, 34, 24);
      g.fillStyle = 'rgba(0,0,0,0.35)';
      g.fillRect(40, y + 5, 34, 7);
      const j = genUI.order.indexOf(i);
      const ty = stubY(j);
      g.fillStyle = '#5a5e5a';
      g.fillRect(GEN_W - 88, ty - 18, 52, 36);
      g.fillStyle = WIRES[i][1];
      g.fillRect(GEN_W - 82, ty - 6, 40, 12);
      g.fillStyle = 'rgba(15,12,10,0.6)';                 // изгоряло
      for (let k = 0; k < 5; k++) g.fillRect(GEN_W - 86 + ((i * 13 + k * 17) % 44), ty - 16 + ((k * 11 + i * 7) % 28), 9, 6);
    }
    // свързаните кабели
    g.lineWidth = 9;
    for (let i = 0; i < 4; i++) {
      if (!genUI.connected[i]) continue;
      const j = genUI.order.indexOf(i);
      g.strokeStyle = WIRES[i][1];
      g.beginPath();
      g.moveTo(74, stubY(i));
      g.bezierCurveTo(GEN_W / 2, stubY(i), GEN_W / 2, stubY(j), GEN_W - 88, stubY(j));
      g.stroke();
    }
    // кабелът в ръката
    if (genUI.held >= 0) {
      g.strokeStyle = WIRES[genUI.held][1];
      g.beginPath();
      g.moveTo(74, stubY(genUI.held));
      g.bezierCurveTo(GEN_W / 3, stubY(genUI.held), genUI.cx - 60, genUI.cy, genUI.cx, genUI.cy);
      g.stroke();
    }
    // курсорът
    g.strokeStyle = '#f0ead8';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(genUI.cx, genUI.cy, 9, 0, Math.PI * 2);
    g.moveTo(genUI.cx - 14, genUI.cy);
    g.lineTo(genUI.cx + 14, genUI.cy);
    g.moveTo(genUI.cx, genUI.cy - 14);
    g.lineTo(genUI.cx, genUI.cy + 14);
    g.stroke();
  } else {
    genStepEl.textContent = 'Hold [E] to crank — release in the GREEN  (' + genUI.wins + '/3)';
    genHelpEl.textContent = 'Too far = it stalls with a loud bang!  ·  [Q] — leave';
    const cx = GEN_W / 2;
    const cy = 250;
    const r = 150;
    g.lineWidth = 22;
    g.strokeStyle = '#3a3e3a';
    g.beginPath();
    g.arc(cx, cy, r, Math.PI, Math.PI * 2);
    g.stroke();
    g.strokeStyle = '#2a9a3a';
    g.beginPath();
    g.arc(cx, cy, r, Math.PI + GREEN_ZONE[0] * Math.PI, Math.PI + GREEN_ZONE[1] * Math.PI);
    g.stroke();
    g.strokeStyle = '#b02a1e';
    g.beginPath();
    g.arc(cx, cy, r, Math.PI + 0.9 * Math.PI, Math.PI * 2);
    g.stroke();
    const a = Math.PI + Math.min(1, genUI.rpm) * Math.PI;
    g.strokeStyle = '#f0ead8';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(a) * (r - 8), cy + Math.sin(a) * (r - 8));
    g.stroke();
    for (let k = 0; k < 3; k++) {
      g.fillStyle = k < genUI.wins ? '#3ad04a' : '#3a3e3a';
      g.beginPath();
      g.arc(cx - 40 + k * 40, cy + 40, 11, 0, Math.PI * 2);
      g.fill();
    }
  }
  if (genUI.msgT > 0 && genUI.msg) {
    g.fillStyle = genUI.msg.includes('WRONG') || genUI.msg.includes('STALL') ? '#e04030' : '#e8e0c0';
    g.font = 'bold 22px Arial';
    g.textAlign = 'center';
    g.fillText(genUI.msg, GEN_W / 2, genUI.phase === 'wires' ? GEN_H - 18 : 90);
    g.textAlign = 'left';
  }
}

// ---------- КОЛИЧКАТА с трупа на Обект 01 ----------
const CART_START = { x: LAB.x0 + 13, z: LAB.z1 - 2.0, yaw: Math.PI / 2 };
const CART_ASIDE = { x: INC.x0 + 12.5, z: INC.z0 + 8.6, yaw: 1.2 };     // след като оставиш трупа
const FURNACE_BAIT = { x: INC.x0 + 4.5, z: INC.z0 + 3.4 };               // там Обект 02 яде
const BODY_IN_FURNACE = { x: INC.x0 + 3.0, z: INC.z0 + 2.3 };
const cart = makeGurney(false);
cart.userData.dynamic = true;
scene.add(cart);
rayTargets.push(cart);
const cartState = { pushing: false, x: CART_START.x, z: CART_START.z, yaw: CART_START.yaw, squeakT: 0, dist: 1.35 };
function placeCart(x, z, yaw) {
  cartState.x = x;
  cartState.z = z;
  cartState.yaw = yaw;
  cart.position.set(x, 0, z);
  cart.rotation.y = yaw;
}
placeCart(CART_START.x, CART_START.z, CART_START.yaw);
cart.userData.interact = {
  prompt: () => (cartState.pushing || player.bodyInFurnace || !player.labSceneDone ? null : 'Push the gurney'),
  use: () => startPushing(),
};
function startPushing() {
  if (cartState.pushing || player.bodyInFurnace) return;
  cartState.pushing = true;
  if (gun.out) {
    gun.out = false;
    updateInventoryHud();
  }
  playSqueak(1);
}
function stopPushing() {
  cartState.pushing = false;
}
// има ли място за количката тук? (стени, мебели, затворени врати)
function cartPointFree(x, z) {
  const r = 0.3;
  if (isWallAt(x - r, z - r) || isWallAt(x + r, z - r) || isWallAt(x - r, z + r) || isWallAt(x + r, z + r)) return false;
  if (isVentAt(x, z)) return false;
  for (const s of solids) {
    if (x + r > s.minX && x - r < s.maxX && z + r > s.minZ && z - r < s.maxZ) return false;
  }
  for (const d of doors) {
    if (d.angle < 1.2) {
      const s = d.box;
      if (x + r > s.minX && x - r < s.maxX && z + r > s.minZ && z - r < s.maxZ) return false;
    }
  }
  return true;
}
function cartFits(px, pz, yaw) {
  const fx = -Math.sin(yaw);
  const fz = -Math.cos(yaw);
  return cartPointFree(px + fx * 1.3, pz + fz * 1.3) && cartPointFree(px + fx * 2.2, pz + fz * 2.2);
}
// всеки кадър, докато буташ
function updateCart(dt, moving) {
  if (!cartState.pushing) return;
  if (player.crawling || hidden || player.pinned || player.dead || levelMove.t >= 0) {
    stopPushing();
    return;
  }
  const fx = -Math.sin(player.yaw);
  const fz = -Math.cos(player.yaw);
  // ако отпред е стена (при завиване) — количката е по-близо до теб
  let dd = 1.35;
  while (dd > 0.75 && !cartPointFree(player.x + fx * dd, player.z + fz * dd)) dd -= 0.15;
  cartState.dist += (dd - cartState.dist) * Math.min(1, dt * 10);
  placeCart(player.x + fx * cartState.dist, player.z + fz * cartState.dist, player.yaw);
  if (moving) {
    cartState.squeakT -= dt;
    if (cartState.squeakT <= 0) {
      cartState.squeakT = 0.55 + Math.random() * 0.4;
      playSqueak(0.8);
    }
  }
}
// трупът на Обект 01: къде е центърът му (за да го натовариш)
function m1BodyCenter() {
  const p = m1Parts.group.position;
  return { x: p.x, z: p.z + 1.4 };
}
function cartContext() {
  if (!cartState.pushing) return null;
  if (!player.bodyOnCart && !player.bodyInFurnace && player.labSceneDone) {
    const c = m1BodyCenter();
    if (Math.hypot(cartState.x - c.x, cartState.z - c.z) < 2.8) {
      return { prompt: 'Load the body onto the gurney', use: loadBody };
    }
  }
  if (player.bodyOnCart) {
    const fx = cartState.x - Math.sin(cartState.yaw);
    const fz = cartState.z - Math.cos(cartState.yaw);
    if (fx > INC.x0 + 2.9 && fx < INC.x0 + 6.1 && fz < INC.z0 + 5.6 && fz > INC.z0 + 1) {
      return { prompt: 'Leave the body in the furnace', use: unloadToFurnace };
    }
  }
  return { prompt: 'Let go of the gurney', use: stopPushing };
}
function attachBodyToCart() {
  const g = m1Parts.group;
  cart.add(g);
  g.visible = true;
  g.position.set(0, 0.69, 1.45);
  g.rotation.set(0, 0, 0);
  m1Parts.body.rotation.set(-Math.PI / 2, 0, 0);
  m1Parts.body.position.set(0, 0.17, 0);
  poseCorpse(m1Parts, 0, 0, 'cart');
}
function placeBodyInFurnace() {
  const g = m1Parts.group;
  scene.add(g);
  g.visible = true;
  g.position.set(BODY_IN_FURNACE.x, 0, BODY_IN_FURNACE.z);
  g.rotation.set(0, -Math.PI / 2, 0);
  m1Parts.body.rotation.set(-Math.PI / 2, 0, 0);
  m1Parts.body.position.set(0, 0.17, 0);
  poseCorpse(m1Parts, 0, 0);
}
function loadBody() {
  attachBodyToCart();
  player.bodyOnCart = true;
  player.bodyMoved = true;
  playBodyImpact(0.4, 0);
  playSearch();
  showToast('THE BODY IS ON THE GURNEY');
  say(VOICE.loadBody);
  refreshQuest();
}
function unloadToFurnace() {
  placeBodyInFurnace();
  player.bodyOnCart = false;
  player.bodyInFurnace = true;
  stopPushing();
  placeCart(CART_ASIDE.x, CART_ASIDE.z, CART_ASIDE.yaw);
  playBodyImpact(0.6, panTo(BODY_IN_FURNACE.x, BODY_IN_FURNACE.z) * 0.5);
  showToast('THE BAIT IS IN THE FURNACE');
  sayLater(VOICE.bodyInFurnace, 0.6);
  refreshQuest();
  // надушва го — тръгва натам
  if (monster.kind === 2 && monster.group.visible && onLevel2(MONSTER_POS.x) &&
      ['idle', 'search', 'return'].includes(monster.state)) {
    monster.state = 'return';
    monster.stateT = 0;
    monster.path = [];
    monster.patrolTarget = FURNACE_BAIT;
    later(() => playGrowl(0.5, panTo(MONSTER_POS.x, MONSTER_POS.z) * 0.7), 2.5);
  }
  makeCheckpoint();
}

// ---------- КАПАНЪТ: лостът и огънят ----------
function m2InChamber() {
  return MONSTER_POS.x > INC.x0 + 1.9 && MONSTER_POS.x < INC.x0 + 7.1 && MONSTER_POS.z > INC.z0 && MONSTER_POS.z < INC.z0 + 4.2;
}
const incEmber = l2Lights.find((l) => l.light === emberLight);
incPanel.group.userData.interact = {
  prompt: () => (player.m2Dead || furnace.active ? null : 'Pull the lever'),
  use: () => pullLever(),
};
function pullLever() {
  if (player.m2Dead || furnace.active) return;
  if (!player.gasOn) {
    playLocked();
    showToast('NO GAS');
    say(VOICE.noGas);
    return;
  }
  if (!player.genRepaired || !player.powerOn) {
    playLocked();
    showToast('NO POWER');
    say(VOICE.noPowerFurnace);
    return;
  }
  if (!(player.bodyInFurnace && monster.kind === 2 && monster.group.visible && monster.state === 'baitEat' && m2InChamber())) {
    playLocked();
    showToast('NOT YET');
    say(VOICE.notYet);
    return;
  }
  startFurnaceScene();
}
const furnace = { active: false, t: 0, flags: {}, bangT: 0, burnT: -1, near: 0 };
const DOOR_UP_Y = 2.3;
function startFurnaceScene() {
  furnace.active = true;
  furnace.t = 0;
  furnace.flags = {};
  furnace.bangT = 1.4;
  furnace.near = 1;
  if (gun.out) {
    gun.out = false;
    updateInventoryHud();
  }
  laterQueue.length = 0;
  hud.classList.add('cinematic');
  cineEl.classList.add('on');
  playLever();
  say(VOICE.trapPull);
  scareSpike = 1;
}
function updateFurnace(dt, time) {
  // огънят гори още малко след сцената
  if (furnace.burnT >= 0) {
    furnace.burnT -= dt;
    const k = Math.max(0, furnace.burnT / 30);
    setFireLevel(k * 0.8);
    incinerator.doorMat.emissive.setRGB(0.55 * k, 0.1 * k, 0.02 * k);
    if (furnace.burnT < 0) {
      stopFire();
      incinerator.fireGap.visible = false;
      if (incEmber) incEmber.mode = 'ember';
    }
  }
  if (!furnace.active) return;
  furnace.t += dt;
  const T = furnace.t;
  const once = (k) => (furnace.flags[k] ? false : (furnace.flags[k] = true));
  const door = incinerator.door;
  const pan = panTo(INC.x0 + 4.5, INC.z0 + 4.8) * 0.6;
  // лостът пада
  incPanel.lever.rotation.x = -0.5 + Math.min(1, T / 0.25) * 1.1;
  // вратата пада (с ускорение) и се ТРЯСКА долу
  if (T > 0.15 && T < 0.6) {
    const k = Math.min(1, (T - 0.15) / 0.4);
    door.position.y = DOOR_UP_Y * (1 - k * k);
  }
  if (T >= 0.55 && once('slam')) {
    door.position.y = 0;
    playDoorCrash(1, pan);
    playBodyImpact(1, pan);
    camShake = 0.7;
    monster.group.visible = false; // вече е затворено вътре
  }
  if (T >= 0.75 && once('roar')) playRoar2(1, pan, true);
  // ПАЛИ СЕ
  if (T >= 1.4 && once('fire')) {
    playIgnite();
    setFireLevel(1);
    incinerator.fireGap.visible = true;
    if (incEmber) incEmber.mode = 'fire';
    camShake = Math.max(camShake, 0.3);
  }
  if (T >= 1.7 && once('scream1')) playM2Death(1, pan);
  if (T >= 4.6 && once('scream2')) playM2Death(0.7, pan);
  // удря по вратата отвътре — все по-слабо
  if (T > 1.4 && T < 8) {
    furnace.bangT -= dt;
    if (furnace.bangT <= 0) {
      furnace.bangT = 0.3 + Math.random() * 0.35 + Math.max(0, T - 5) * 0.25;
      playBang(Math.max(0.3, 1 - T / 10), pan);
      furnace.shake = 0.25;
      camShake = Math.max(camShake, 0.12);
    }
  }
  furnace.shake = Math.max(0, (furnace.shake || 0) - dt);
  door.position.x = 4.5 + (furnace.shake > 0 ? (Math.random() - 0.5) * 0.06 : 0);
  door.position.z = 4.76 + (furnace.shake > 0 ? 0.04 : 0);
  // вратата се нажежава
  if (T > 1.4) {
    const g = Math.min(1, (T - 1.4) / 6);
    incinerator.doorMat.emissive.setRGB(0.55 * g, 0.1 * g, 0.02 * g);
  }
  furnace.near = T < 8 ? 1 : Math.max(0, 1 - (T - 8) / 2);
  if (T >= 8.6 && once('over')) say(VOICE.trapOver);
  // камерата гледа вратата на пещта
  camLookAt(INC.x0 + 4.5, 1.3, INC.z0 + 4.8, dt, 3);
  if (T >= 11) endFurnaceScene();
}
function endFurnaceScene() {
  furnace.active = false;
  // ако стоиш точно под вратата — отместваш се навън
  if (player.x > INC.x0 + 2.6 && player.x < INC.x0 + 6.4 && player.z < INC.z0 + 5.4 && player.z > INC.z0 + 3.4) {
    player.z = INC.z0 + 5.45;
  }
  hud.classList.remove('cinematic');
  cineEl.classList.remove('on');
  player.m2Dead = true;
  monster.group.visible = false;
  monster.state = 'idle';
  furnace.burnT = 30;
  incPanel.lever.rotation.x = 0.6;
  refreshQuest();
  makeCheckpoint();
}

// ---------- КРАЯТ (засега): обаждането по радиото ----------
const finalCall = { t: -1 };
function startFinalCall() {
  if (finalCall.t >= 0) return;
  player.finalCall = true;
  finalCall.t = 0;
  hud.classList.add('cinematic');
  cineEl.classList.add('on');
  startRadioStatic();
  setRadioStaticLevel(0.3);
  radioStation.lampMat.color.setHex(0xffb040);
  setObjective(null);
}
function updateFinalCall(dt) {
  if (finalCall.t < 0) return;
  const before = finalCall.t;
  finalCall.t += dt;
  const at = (s) => before < s && finalCall.t >= s;
  camLookAt(RADIO_POS.x, 1.0, RADIO_POS.z, dt, 3);
  if (at(0.6)) say(VOICE.callHelp);
  if (at(8.0)) {
    setRadioStaticLevel(0.6);
    playStatic(0.6, 0.8);
  }
  if (at(9.2)) say(RADIO_LINES[2], { radio: true });
  if (at(17)) fadeEl.style.opacity = '1';
  if (at(18.5)) {
    finalCall.t = -1;
    stopRadioStatic();
    startEnding(); // спасяването... и последната сцена
  }
}
function showEndScreen() {
  gameState = 'ended';
  stopThreat();
  stopAmbience();
  stopFire();
  stopVoice();
  hud.classList.remove('cinematic');
  cineEl.classList.remove('on');
  fadeEl.style.transition = '';
  fadeEl.style.opacity = '0';
  stopHeli();
  showScreen('endScreen');
  if (document.pointerLockElement) document.exitPointerLock();
}

// ---------- ЦЕЛТА (какво да правиш сега) ----------
function questObjective() {
  if (!player.labSceneDone) return null;
  if (player.m2Dead) return player.finalCall ? null : 'callHelp';
  if (!player.readArchive) return 'archive';
  if (!player.maintOpen) return player.hasBomb || bombState.t >= 0 ? 'placeBomb' : 'bomb';
  if (!player.gasOn) return 'gas';
  if (!player.genRepaired) return 'genFix';
  if (!player.bodyInFurnace) return player.bodyOnCart ? 'bodyToFurnace' : 'getBody';
  return 'trap';
}
function refreshQuest() {
  // докато те гони — целта е "БЯГАЙ"
  if (player.objective === 'escape2' && monster.kind === 2 && monster.group.visible && HOT_STATES.includes(monster.state) &&
      monster.state !== 'search') return;
  const k = questObjective();
  if (k) setObjective(k);
}

// ---------- Нова игра / зареждане ----------
function disableSolid(s) {
  s.minX = s.maxX = s.minZ = s.maxZ = -9999;
}
// Спуснатата врата на пещта е стена (ПОПРАВКА: преди минаваше през нея)
function syncFurnaceDoorSolid() {
  const down = player.m2Dead && !ending.active; // след капана вратата е спусната завинаги
  if (down && incDoorSolid.minX < -9000) Object.assign(incDoorSolid, INC_DOOR_BOX);
  else if (!down && incDoorSolid.minX > -9000) disableSolid(incDoorSolid);
}
function resetFurnaceQuest() {
  bombState.t = -1;
  bombState.flash = 0;
  blastLight.intensity = 0;
  bombObj.group.visible = false;
  rubble.visible = true;
  rubbleAfter.visible = false;
  Object.assign(rubbleSolid, RUBBLE_SOLID_BOX);
  gasAnim.t = -1;
  gasMain.wheel.rotation.z = 0;
  gasMain.needle.rotation.z = 1.3;
  explBox.door.rotation.y = 0;
  explBox.detonator.visible = true;
  sapperBag.tnt.visible = true;
  closeGenUI();
  genUI.wins = 0;
  stopPushing();
  if (m1Parts.group.parent === cart) scene.add(m1Parts.group);
  placeCart(CART_START.x, CART_START.z, CART_START.yaw);
  furnace.active = false;
  furnace.burnT = -1;
  incinerator.door.position.set(4.5, DOOR_UP_Y, 4.76);
  incinerator.doorMat.emissive.setRGB(0, 0, 0);
  incinerator.fireGap.visible = false;
  if (incEmber) incEmber.mode = 'ember';
  incPanel.lever.rotation.x = -0.5;
  stopFire();
  finalCall.t = -1;
  monster.followT = null;
  updateFurnacePanel();
  syncFurnaceDoorSolid();
}
function applyFurnaceState(data) {
  if (player.maintOpen) {
    rubble.visible = false;
    rubbleAfter.visible = true;
    disableSolid(rubbleSolid);
  }
  if (data && data.hasBombArmed) player.hasBomb = true; // беше записано по време на броенето
  if (player.gasOn) {
    gasMain.wheel.rotation.z = -Math.PI * 3;
    gasMain.needle.rotation.z = -0.7;
  }
  if (player.hasDetonator) {
    explBox.door.rotation.y = -1.9;
    explBox.detonator.visible = false;
  }
  if (player.hasTNT) sapperBag.tnt.visible = false;
  if (player.genRepaired) setPower(true, true);
  // количката и трупът
  if (data && typeof data.cartX === 'number') placeCart(data.cartX, data.cartZ, data.cartYaw || 0);
  if (player.bodyInFurnace) placeBodyInFurnace();
  else if (player.bodyOnCart) attachBodyToCart();
  // Обект 02
  if (player.m2Dead) {
    monster.group.visible = false;
    incinerator.door.position.y = 0;
    syncFurnaceDoorSolid();
    incPanel.lever.rotation.x = 0.6;
  } else if (player.labSceneDone && data) {
    if (data.m2Level === 1 && !onLevel2(MONSTER_POS.x)) {
      // нищо — вече е горе
    } else if (data.m2Level === 1) {
      // горе е — на най-далечното място от теб
      let best = M2_PATROL_L1[0];
      let bd = -1;
      for (const p of M2_PATROL_L1) {
        const d = Math.hypot(p.x - player.x, p.z - player.z);
        if (d > bd) {
          bd = d;
          best = p;
        }
      }
      MONSTER_POS.x = best.x;
      MONSTER_POS.z = best.z;
      monster.state = 'idle';
      monster.stateT = 0;
      monster.idleT = 4;
      monster.baseYaw = monster.yaw;
    } else if (player.bodyInFurnace) {
      // ПОПРАВКА: преди се появяваше направо в пещта и ядеше.
      // Сега е далеч от теб и от пещта — след малко надушва стръвта и тръгва натам (имаш време да се скриеш)
      let best = M2_HOME;
      let bd = -1;
      for (const p of M2_PATROL) {
        if (p === FURNACE_BAIT) continue;
        const dFur = Math.hypot(p.x - FURNACE_BAIT.x, p.z - FURNACE_BAIT.z);
        if (dFur < 22 || dFur > 50) continue; // не до пещта, но и не на края на света (да не чакаш цяла вечност)
        if (findPath(p.x, p.z, FURNACE_BAIT.x, FURNACE_BAIT.z).length === 0) continue; // (трябва да може да стигне до пещта)
        const d = Math.min(Math.hypot(p.x - player.x, p.z - player.z), dFur);
        if (d > bd) {
          bd = d;
          best = p;
        }
      }
      MONSTER_POS.x = best.x;
      MONSTER_POS.z = best.z;
      monster.state = 'idle';
      monster.stateT = 0;
      monster.idleT = 8;
      monster.patrolTarget = null;
      monster.baseYaw = monster.yaw;
    }
    monster.group.position.set(MONSTER_POS.x, 0, MONSTER_POS.z);
    monster.group.rotation.y = monster.yaw;
  }
  updateFurnacePanel();
  updateInventoryHud();
}


// =====================================================
//  КРАЯТ НА ЧАСТ 1
//  1) "SIX HOURS LATER"  2) излизаш от тунела на светло (хеликоптери)
//  3) припадаш  4) будиш се — сержант Жеков и сержант Горянов над теб
//  5) ...а в пещта нещо се движи. Вратата се вдига. ТО излиза и реве.
//  6) TO BE CONTINUED
// =====================================================
const OUT = { x: -300, z: 0 };                       // къде е външният свят (далеч от базата)
const outdoor = makeOutdoorSet();
outdoor.group.position.set(OUT.x, 0, OUT.z);
outdoor.group.visible = false;
outdoor.group.userData.dynamic = true;
scene.add(outdoor.group);
const sunLight = new THREE.DirectionalLight(0xfff4e0, 1.6);
sunLight.position.set(OUT.x - 60, 80, OUT.z + 40);
sunLight.target.position.set(OUT.x, 0, OUT.z);
const whiteEl = document.getElementById('whiteOut');
const captionEl = document.getElementById('endCaption');
const ending = { active: false, shot: '', t: 0, flags: {} };

function setFade(el, v, secs) {
  el.style.transition = `opacity ${secs}s`;
  el.style.opacity = String(v);
}
function setCam(x, y, z, yaw, pitch, roll = 0) {
  camera.position.set(x, y, z);
  camera.rotation.set(pitch, yaw, roll);
}
// светът навън: светло небе, мъгла, слънце
function outdoorEnv(on) {
  outdoor.group.visible = on;
  if (on) {
    scene.background = new THREE.Color(0xc9d2da);
    scene.fog.color.setHex(0xc9d2da);
    ambient.intensity = 1.25;
    if (!sunLight.parent) {
      scene.add(sunLight);
      scene.add(sunLight.target);
    }
    camera.far = 420;
  } else {
    scene.background = new THREE.Color(0x000000);
    scene.fog.color.setHex(0x000000);
    scene.fog.near = 2;
    ambient.intensity = settings.bright;
    if (sunLight.parent) {
      scene.remove(sunLight);
      scene.remove(sunLight.target);
    }
    camera.far = 34;
  }
  camera.updateProjectionMatrix();
}

function startEnding() {
  ending.active = true;
  ending.shot = 'caption';
  ending.t = 0;
  ending.flags = {};
  stopRadioStatic();
  stopThreat();
  stopAmbience();
  stopFire();
  player.flashOn = false;
  hud.classList.add('cinematic');
  cineEl.classList.add('on');
  setFade(fadeEl, 1, 0.01);
  captionEl.textContent = 'SIX HOURS LATER...';
  setFade(captionEl, 1, 1.2);
  outdoorEnv(true); // слънцето се добавя на черния екран (иначе ще "засече")
}
function nextShot(name) {
  ending.shot = name;
  ending.t = 0;
  ending.flags = {};
}

function updateEnding(dt, time) {
  if (!ending.active) return;
  ending.t += dt;
  const T = ending.t;
  const once = (k) => (ending.flags[k] ? false : (ending.flags[k] = true));
  const O = OUT;
  // витлата се въртят, снегът вали
  if (outdoor.group.visible) {
    outdoor.heli1.rotor.rotation.y += dt * 22;
    outdoor.heli1.tail.rotation.x += dt * 40;
    outdoor.heli2.rotor.rotation.y += dt * 24;
    outdoor.heli2.tail.rotation.x += dt * 40;
    outdoor.heli2.group.position.y += Math.sin(time * 0.7) * 0.01;
    const p = outdoor.flakes.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let y = p.getY(i) - dt * 1.2;
      if (y < 0) y += 18;
      p.setY(i, y);
    }
    p.needsUpdate = true;
    scene.fog.near = 40;
    scene.fog.far = 330;
    ambient.intensity = 1.25;                               // (updateLights го сваля всеки кадър)
  }

  // ---- 1. "SIX HOURS LATER..." ----
  if (ending.shot === 'caption') {
    setCam(O.x + 22, 1.6, O.z, Math.PI / 2, 0);
    if (T > 0.6) setHeliLevel(0.2);
    if (T >= 3.2 && once('cap')) setFade(captionEl, 0, 0.8);
    if (T >= 4.2) {
      nextShot('exit');
      setFade(fadeEl, 0, 1.4);
    }
    return;
  }

  // ---- 2. Излизаш от тунела на светло ----
  if (ending.shot === 'exit') {
    const k = Math.min(1, T / 9);
    const x = O.x + 22 - k * 26;                           // от дълбоко в тунела до 4 м навън
    const bob = Math.sin(T * 7) * 0.035;
    setCam(x, 1.6 + bob, O.z + Math.sin(T * 3.5) * 0.04, Math.PI / 2 + Math.sin(T * 0.8) * 0.05, 0.02, Math.sin(T * 3.5) * 0.01);
    if (T >= 2.0 && once('day')) say(VOICE.daylight);
    // колкото по-близо до изхода — толкова по-ярко (очите не са свикнали)
    const nearExit = x - O.x;                               // 0 = устието
    let white = 0;
    if (nearExit < 9) white = Math.min(0.92, (9 - nearExit) / 8);
    if (nearExit < 0) white = Math.max(0.3, 0.92 + nearExit * 0.12);
    whiteEl.style.transition = 'none';
    whiteEl.style.opacity = String(white);
    setHeliLevel(0.25 + k * 0.75);
    // войниците тичат към теб
    for (const s of outdoor.runners) {
      const kk = Math.max(0, (T - 4) / 6);
      s.group.position.x = s.start.x + kk * 14;
      const ph = time * 9 + s.start.z;
      s.legL.hip.rotation.x = Math.sin(ph) * 0.7;
      s.legR.hip.rotation.x = -Math.sin(ph) * 0.7;
      s.armL.sh.rotation.x = -Math.sin(ph) * 0.6;
      s.armR.sh.rotation.x = Math.sin(ph) * 0.6;
    }
    if (T >= 9.6) nextShot('faint');
    return;
  }

  // ---- 3. Припадаш ----
  if (ending.shot === 'faint') {
    const k = Math.min(1, T / 2.6);
    const sway = Math.sin(T * 2.2) * 0.12 * (1 - k * 0.3);
    setCam(O.x - 4, 1.6 - k * k * 1.35, O.z, Math.PI / 2 + sway, -0.15 * k + 0.1 * Math.sin(T * 1.7), k * 1.15);
    if (once('f0')) say(VOICE.madeIt);
    if (T >= 0.4 && once('h1')) playHeartbeat(0.9);
    if (T >= 1.3 && once('h2')) playHeartbeat(0.8);
    if (T >= 2.4 && once('h3')) playHeartbeat(0.6);
    setHeliLevel(Math.max(0.25, 1 - k * 0.75));            // звукът "заглъхва"
    if (T >= 1.2 && once('w')) setFade(whiteEl, 1, 1.2);
    if (T >= 2.6 && once('thud')) playBodyImpact(0.4, 0);
    if (T >= 2.9 && once('b')) setFade(fadeEl, 1, 0.5);
    if (T >= 3.8) {
      nextShot('wake');
      setFade(whiteEl, 0, 0.01);
      // двамата сержанти са над теб
      const zh = outdoor.zhekov.group;
      const go = outdoor.goryanov.group;
      zh.visible = true;
      go.visible = true;
      zh.position.set(-6.4, 0, -0.85);
      zh.rotation.y = 0;                                     // наведен към теб (към +Z)
      go.position.set(-6.4, 0, 0.85);
      go.rotation.y = Math.PI;                               // от другата страна
      outdoor.heli2.group.position.set(-16, 20, -3);         // виси точно над вас
      for (const s of outdoor.runners) s.group.visible = false;
    }
    return;
  }

  // ---- 4. Будиш се: "Василев! Василев! Тук сме!" ----
  if (ending.shot === 'wake') {
    // лежиш на снега и гледаш нагоре; премигваш
    setCam(O.x - 6, 0.3, O.z + 0.05, Math.PI / 2 + Math.sin(T * 0.4) * 0.05, 1.0 + Math.sin(T * 0.6) * 0.03, 0.12);
    setHeliLevel(0.35 + Math.min(0.4, T * 0.05));
    if (T >= 1.6 && once('o1')) setFade(fadeEl, 0.25, 0.6);    // очите се отварят...
    if (T >= 2.5 && once('o2')) setFade(fadeEl, 0.85, 0.25);   // ...затварят...
    if (T >= 3.0 && once('o3')) setFade(fadeEl, 0, 0.7);       // ...и пак се отварят
    if (T >= 3.2 && once('z1')) say(VOICE.zhekov1, { speaker: 'ZHEKOV', pitch: 0.95, rate: 1.1 });
    if (T >= 6.0 && once('g1')) say(VOICE.goryanov1, { speaker: 'GORYANOV', pitch: 0.6, rate: 0.95 });
    if (T >= 10.6 && once('z2')) say(VOICE.zhekov2, { speaker: 'ZHEKOV', pitch: 0.95, rate: 1.1 });
    // Жеков те разтърсва
    const shake = T > 10.6 && T < 12 ? Math.sin(T * 18) * 0.15 : 0;
    outdoor.zhekov.armR.sh.rotation.x = -1.2 + shake;
    outdoor.zhekov.torso.rotation.z = shake * 0.2;
    if (T >= 13.2 && once('dark')) setFade(fadeEl, 1, 1.4);
    if (T >= 15) {
      // връщаме се в базата... за последен път
      outdoorEnv(false);
      stopHeli();
      nextShot('furnace');
    }
    return;
  }

  // ---- 5. Пещта. Нещо се движи вътре. ----
  if (ending.shot === 'furnace') {
    const cx = INC.x0 + 6.4;
    const cz = INC.z0 + 13.5;
    const tx = INC.x0 + 4.5;
    const tz = INC.z0 + 4.8;
    player.x = cx;                                            // (за лампите наоколо)
    player.z = cz;
    const yaw = Math.atan2(-(tx - cx), -(tz - cz));
    const door = incinerator.door;
    if (once('setup')) {
      becomeM2(INC.x0 + 4.5, INC.z0 + 2.4, 0);               // Обект 02... жив
      monster.group.visible = false;
      monster.speedNow = 0;
      door.position.set(4.5, 0, 4.76);
      incinerator.doorMat.emissive.setRGB(0.12, 0.02, 0);
      if (incEmber) incEmber.mode = 'ember';
      monster.group.visible = false;
      setFade(fadeEl, 0, 2.0);
      camera.fov = settings.fov;
      camera.updateProjectionMatrix();
    }
    // удари отвътре
    for (const [k, at, v] of [['b1', 2.4, 0.5], ['b2', 3.3, 0.7], ['b3', 3.9, 0.9]]) {
      if (T >= at && once(k)) {
        playBang(v, 0);
        ending.shake = 0.25;
      }
    }
    if (T >= 4.3 && once('growl')) playGrowl2(0.9, 0, true);
    ending.shake = Math.max(0, (ending.shake || 0) - dt);
    // вратата се вдига — то я избутва нагоре
    let doorY = 0;
    if (T > 4.8) doorY = Math.min(2.3, (T - 4.8) * 1.6) + Math.sin(T * 30) * 0.03;
    door.position.y = doorY;
    door.position.x = 4.5 + (ending.shake > 0 ? (Math.random() - 0.5) * 0.06 : 0);
    if (T >= 4.8 && once('scrape')) playDoorCrash(0.6, 0);
    // излиза — бавно, димящо
    if (T >= 5.0) {
      if (once('show')) {
        monster.group.visible = true;
        MONSTER_POS.x = INC.x0 + 4.5;
        MONSTER_POS.z = INC.z0 + 2.4;
        monster.yaw = 0;
      }
      if (T < 8.6) {
        const k = Math.min(1, (T - 5) / 3.6);
        MONSTER_POS.z = INC.z0 + 2.4 + k * 5.0;
        monster.speedNow = 1.4;
        const before = Math.floor(monster.walkPhase / Math.PI);
        monster.walkPhase += dt * 3.2;
        if (Math.floor(monster.walkPhase / Math.PI) !== before) playMonsterStep(0.9, 0); // (setMonsterKind(2) -> стъпките на Обект 02)
        animMonster(monster, 'walk', time, dt);
        if (Math.random() < dt * 8) spawnBlood(MONSTER_POS.x, 1.6 + Math.random(), MONSTER_POS.z, dustMat, 3, 0.8, 1.2);
      } else {
        // спира, поглежда те... и РЕВЕ
        monster.yaw = turnAngle(monster.yaw, Math.atan2(cx - MONSTER_POS.x, cz - MONSTER_POS.z), dt * 6);
        if (once('roar')) {
          playRoar2(1, 0, true);
          camShake = 0.5;
          monster.roarT = ROAR_TIME;
        }
        monster.roarT = Math.max(0, monster.roarT - dt);
        animMonster(monster, 'roar', time, dt);
        const zoom = Math.min(1, (T - 8.6) / 1.5);
        camera.fov = settings.fov - zoom * 16;
        camera.updateProjectionMatrix();
      }
      monster.group.position.set(MONSTER_POS.x, 0, MONSTER_POS.z);
      monster.group.rotation.y = monster.yaw;
    }
    const shakeOff = camShake > 0 ? (Math.random() - 0.5) * camShake * 0.1 : 0;
    camShake = Math.max(0, camShake - dt);
    setCam(cx + shakeOff, 1.5, cz, yaw, -0.03);
    if (T >= 10.6 && once('cut')) {
      // рязко — черно и тишина
      setFade(fadeEl, 1, 0.01);
      monster.group.visible = false;
    }
    if (T >= 12) {
      ending.active = false;
      captionEl.style.opacity = '0';
      showEndScreen();
    }
  }
}

// Нова игра / зареждане — всичко от края обратно
function resetEnding() {
  ending.active = false;
  outdoorEnv(false);
  stopHeli();
  outdoor.zhekov.group.visible = false;
  outdoor.goryanov.group.visible = false;
  outdoor.heli2.group.position.set(-46, 16, -16);
  for (const s of outdoor.runners) {
    s.group.visible = true;
    s.group.position.set(s.start.x, 0, s.start.z);
  }
  setFade(whiteEl, 0, 0.01);
  setFade(captionEl, 0, 0.01);
  fadeEl.style.transition = '';
  camera.fov = settings.fov;
  camera.updateProjectionMatrix();
}


// =====================================================
//  JUMPSCARE-ИТЕ — на случайни места по целия мап (всяка нова игра — други места)
//  Гардероби падат, чекмеджета изхвърчат, шкафчета се отварят с трясък,
//  лампи падат от тавана, рафтове се откачат.
//  Местата се търсят сами: до стена, далеч от врати, предмети и важни неща,
//  и само там, където има достатъчно място (нищо друго не е там).
//  Паднал гардероб = ниска пречка (можеш да я прескочиш) — никога не затваря пътя.
// =====================================================
const SCARE_EXCLUDE_ROOMS = ['lab', 'incinerator', 'maint', 'tunnel', 'elevator', 'stairs', 'l2stairs'];
const SCARE_COUNT = { wardrobe: 3, cabinet: 3, locker: 2, lamp: 2, shelf: 2 };
const scareSpots = [];   // възможните места (намират се веднъж, при зареждане)
const scares = [];       // предметите (едни и същи — само се местят при нова игра)
const scareState = { seed: 1, cd: 0 };
const paperBitMat = new THREE.MeshBasicMaterial({ color: 0xe8e2cc });
const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffc860 });

// случайни числа, които се повтарят за едно и също "seed" (за да е същото след зареждане)
function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- предметите (създават се веднъж) ---
for (const [type, n] of Object.entries(SCARE_COUNT)) {
  for (let i = 0; i < n; i++) {
    const m = type === 'wardrobe' ? makeScareWardrobe() : type === 'cabinet' ? makeScareCabinet() :
      type === 'locker' ? makeScareLocker() : type === 'lamp' ? makeScareLamp() : makeScareShelf();
    m.group.position.set(-500, -50, -500); // засега скрит далеч
    m.group.visible = false;
    scene.add(m.group);
    let solid = null;
    if (type !== 'lamp' && type !== 'shelf') {
      addSolid(-9999, -9999, 0.1, 0.1, Infinity);
      solid = solids[solids.length - 1];
    }
    scares.push({ type, m, solid, spot: null, t: -1, done: false });
  }
}

// --- търсим местата (веднъж, преди моделите да се слеят) ---
function findScareSpots() {
  const OPEN = '.R';
  let boxes = null;
  try {
    // всички предмети наоколо (кутии по клетки — за бърза проверка)
    scene.updateMatrixWorld(true);
    const skip = new Set();
    for (const r of [monster.group, m2.group, camMonster.group, outdoor.group, cart, bombObj.group, ...scares.map((s) => s.m.group)]) {
      r.traverse((o) => skip.add(o));
    }
    boxes = new Map();
    const bb = new THREE.Box3();
    scene.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || skip.has(o)) return;
      bb.setFromObject(o);
      if (bb.isEmpty() || bb.max.y < 0.06) return;                       // петна по пода
      if (bb.max.x - bb.min.x > 12 || bb.max.z - bb.min.z > 12) return;  // подът, таванът, стените
      const b = bb.clone();
      for (let c = Math.floor(b.min.x / CELL); c <= Math.floor(b.max.x / CELL); c++) {
        for (let r = Math.floor(b.min.z / CELL); r <= Math.floor(b.max.z / CELL); r++) {
          const k = c + ',' + r;
          if (!boxes.has(k)) boxes.set(k, []);
          boxes.get(k).push(b);
        }
      }
    });
  } catch (err) {
    boxes = null; // (без проверката — само по картата)
  }
  // нещо друго в това пространство?
  const occupied = (x0, x1, y0, y1, z0, z1) => {
    for (const s of solids) {
      if (s.minX < -9000) continue;
      if (x1 > s.minX - 0.05 && x0 < s.maxX + 0.05 && z1 > s.minZ - 0.05 && z0 < s.maxZ + 0.05) return true;
    }
    if (!boxes) return false;
    for (let c = Math.floor(x0 / CELL); c <= Math.floor(x1 / CELL); c++) {
      for (let r = Math.floor(z0 / CELL); r <= Math.floor(z1 / CELL); r++) {
        for (const b of boxes.get(c + ',' + r) || []) {
          if (x1 > b.min.x && x0 < b.max.x && z1 > b.min.z && z0 < b.max.z && y1 > b.min.y && y0 < b.max.y) return true;
        }
      }
    }
    return false;
  };
  // къде са важните неща (предмети, бележки, врати, шкафчета...)
  const important = [];
  try {
    const v = new THREE.Vector3();
    for (const o of rayTargets) {
      o.getWorldPosition(v);
      if (Number.isFinite(v.x)) important.push([v.x, v.z]);
    }
  } catch (err) { /* (няма значение) */ }
  const rooms = SCARE_EXCLUDE_ROOMS.map((id) => roomBounds(id));
  // правоъгълник (в света) от рамка, свързана със стената: a = по стената, b = навън от стената
  const rect = (cx, cz, dx, dz, a0, a1, b0, b1) => {
    const px = -dz;
    const pz = dx; // по стената
    const xs = [];
    const zs = [];
    for (const a of [a0, a1]) {
      for (const b of [b0, b1]) {
        xs.push(cx + px * a - dx * b);
        zs.push(cz + pz * a - dz * b);
      }
    }
    return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  };
  for (let r = 1; r < MAP_H - 1; r++) {
    for (let c = 1; c < MAP_W - 1; c++) {
      if (cellAt(c, r) !== '.') continue;
      let bad = false;
      for (let dr = -1; dr <= 1 && !bad; dr++) {
        for (let dc = -1; dc <= 1; dc++) if (!(OPEN + '#').includes(cellAt(c + dc, r + dr))) bad = true;
      }
      if (bad) continue;
      const cc = cellCenter(c, r);
      if (rooms.some((b) => cc.x > b.x0 && cc.x < b.x1 && cc.z > b.z0 && cc.z < b.z1)) continue;
      if (Math.hypot(cc.x - WAKE_SPOT.x, cc.z - WAKE_SPOT.z) < 9) continue;
      for (const [dx, dz] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
        if (cellAt(c + dx, r + dz) !== '#') continue;                       // стена от тази страна
        if (!OPEN.includes(cellAt(c - dx, r - dz)) || !OPEN.includes(cellAt(c - 2 * dx, r - 2 * dz))) continue; // широко е отпред
        // стената е на CELL/2 от центъра. Предметът е опрян в нея.
        const wx = cc.x + dx * (CELL / 2);
        const wz = cc.z + dz * (CELL / 2);
        const x = wx - dx * 0.3;
        const z = wz - dz * 0.3;
        if (important.some(([ix, iz]) => Math.hypot(ix - x, iz - z) < 3.2)) continue;
        // мястото до стената (гардероб) + там, където ще падне
        let R = rect(wx, wz, dx, dz, -0.65, 0.65, 0.02, 0.65);
        if (occupied(R[0], R[1], 0.05, 2.05, R[2], R[3])) continue;
        R = rect(wx, wz, dx, dz, -0.7, 0.7, 0.65, 2.75);
        if (occupied(R[0], R[1], 0.05, 0.8, R[2], R[3])) continue;
        // таванът над мястото за лампата (1.1 м от стената)
        R = rect(wx, wz, dx, dz, -0.75, 0.75, 0.85, 1.35);
        const lampOk = !occupied(R[0], R[1], 1.6, WALL_H - 0.01, R[2], R[3]) && (c + r) % 4 !== 0;
        scareSpots.push({ x, z, wx, wz, dx, dz, yaw: Math.atan2(-dx, -dz), level2: c >= L2_OFF, lampOk });
      }
    }
  }
}

// --- нова подредба (seed) ---
function layoutScares(seed, doneList = []) {
  scareState.seed = seed;
  scareState.cd = 0;
  const rnd = seededRandom(seed);
  const order = scareSpots.map((s, i) => [rnd(), i]).sort((a, b) => a[0] - b[0]).map((p) => scareSpots[p[1]]);
  const used = [];
  // половината горе, половината долу (редуваме)
  scares.forEach((s, i) => {
    resetScare(s);
    const wantL2 = i % 2 === 1;
    let pick = null;
    for (const pass of [0, 1]) {
      for (const sp of order) {
        if (used.includes(sp)) continue;
        if (pass === 0 && sp.level2 !== wantL2) continue;
        if (s.type === 'lamp' && !sp.lampOk) continue;
        if (used.some((u) => Math.hypot(u.x - sp.x, u.z - sp.z) < 14)) continue;
        pick = sp;
        break;
      }
      if (pick) break;
    }
    if (!pick) return;
    used.push(pick);
    placeScare(s, pick);
  });
  for (const i of doneList) if (scares[i] && scares[i].spot) finishScare(scares[i]);
}

function resetScare(s) {
  s.spot = null;
  s.t = -1;
  s.done = false;
  s.m.group.visible = false;
  s.m.group.position.set(-500, -50, -500);
  if (s.solid) disableSolid(s.solid);
  const m = s.m;
  if (s.type === 'wardrobe') {
    m.pivot.rotation.x = 0;
    for (const d of m.doors) d.hinge.rotation.y = 0;
  } else if (s.type === 'cabinet') {
    for (const d of m.drawers) d.position.z = 0;
  } else if (s.type === 'locker') {
    m.door.rotation.y = 0;
    m.junk.position.set(0.05, 1.42, 0);
    m.junk.rotation.set(0, 0, 0);
  } else if (s.type === 'lamp') {
    m.pivot.rotation.set(0, 0, 0);
    setLampDrop(m, 0);
    m.glowMat.color.setHex(0x2a2a26);
  } else if (s.type === 'shelf') {
    m.hinge.rotation.z = 0;
    for (const b of m.boxes) {
      b.mesh.position.copy(b.home);
      b.mesh.rotation.set(0, b.rot, 0);
      b.v = null;
    }
  }
}

function setLampDrop(m, len) {
  const L = 0.05 + len;
  m.cable.scale.y = L;
  m.cable.position.y = -L / 2;
  m.lamp.position.y = -L - 0.05;
}

// плътното място на предмета (в света) — според стената
function scareRect(s, a0, a1, b0, b1, h, playerOnly = false) {
  const sp = s.spot;
  const px = -sp.dz;
  const pz = sp.dx;
  const xs = [];
  const zs = [];
  for (const a of [a0, a1]) {
    for (const b of [b0, b1]) {
      xs.push(sp.wx + px * a - sp.dx * b);
      zs.push(sp.wz + pz * a - sp.dz * b);
    }
  }
  Object.assign(s.solid, { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs), h, playerOnly });
}

function placeScare(s, sp) {
  s.spot = sp;
  const g = s.m.group;
  g.visible = true;
  g.rotation.set(0, sp.yaw, 0);
  const out = s.type === 'lamp' ? 1.1 : s.type === 'shelf' ? 0.2 :
    (s.type === 'wardrobe' ? 0.55 : s.type === 'cabinet' ? 0.6 : 0.5) / 2 + 0.02;
  s.px = sp.wx - sp.dx * out; // къде е (в света)
  s.pz = sp.wz - sp.dz * out;
  if (s.type === 'lamp') {
    g.position.set(s.px, WALL_H - 0.02, s.pz);
  } else if (s.type === 'shelf') {
    g.position.set(s.px, 0, s.pz);
  } else {
    const depth = s.type === 'wardrobe' ? 0.55 : s.type === 'cabinet' ? 0.6 : 0.5;
    g.position.set(s.px, 0, s.pz);
    const w = s.type === 'wardrobe' ? 0.56 : s.type === 'cabinet' ? 0.26 : 0.41;
    scareRect(s, -w, w, 0.02, depth + 0.02, Infinity);
  }
}

// веднага в "след" положение (след зареждане)
function finishScare(s) {
  const m = s.m;
  s.done = true;
  s.t = -1;
  if (s.type === 'wardrobe') {
    m.pivot.rotation.x = Math.PI / 2 - 0.03;
    for (const d of m.doors) d.hinge.rotation.y = -d.s * 1.1;
    scareRect(s, -0.58, 0.58, 0.55, 2.55, 0.58, true);
  } else if (s.type === 'cabinet') {
    m.drawers.forEach((d, i) => { d.position.z = 0.3 + i * 0.04; });
    scareRect(s, -0.26, 0.26, 0.02, 1.02, Infinity);
  } else if (s.type === 'locker') {
    m.door.rotation.y = -1.9;
    m.junk.position.set(0.4, 0.1, 0.75);
    m.junk.rotation.set(0.3, 0.8, 1.2);
  } else if (s.type === 'lamp') {
    setLampDrop(m, 1.0);
    m.glowMat.color.setHex(0x2a2a26);
  } else if (s.type === 'shelf') {
    m.hinge.rotation.z = 1.15;
    m.boxes.forEach((b, i) => {
      b.mesh.position.set(-0.4 + i * 0.4, b.size * 0.4, 0.25 + i * 0.12);
      b.mesh.rotation.set(0, i * 0.9, 0);
    });
  }
}

// --- нова игра ---
function resetScares() {
  layoutScares((Math.random() * 1e9) >>> 0);
}

// Има ли нещо по-важно в момента? (тогава не плашим)
function scareBusy() {
  return hidden || readingNote || viewingCams || safeUI.open || genUI.open || player.pinned || player.dead ||
    labScene.active || furnace.active || finalCall.t >= 0 || ending.active || levelMove.t >= 0 || threatHold > 0 ||
    player.playTime < 40;
}

function updateScares(dt, time) {
  scareState.cd -= dt;
  for (const s of scares) {
    if (!s.spot) continue;
    if (s.t >= 0) {
      animateScare(s, dt);
      continue;
    }
    if (s.done) {
      if (s.type === 'lamp') {
        // паднала лампа — люлее се леко и вечно
        s.m.pivot.rotation.x = Math.sin(time * 1.3 + s.spot.x) * 0.04;
      }
      continue;
    }
    if (scareState.cd > 0 || scareBusy()) continue;
    if (onLevel2(player.x) !== s.spot.level2) continue;
    const g = { x: s.px, z: s.pz };
    const dx = g.x - player.x;
    const dz = g.z - player.z;
    const d = Math.hypot(dx, dz);
    // стигнеш ли наблизо — пада ВЕДНАГА (без клатене, без предупреждение)
    if (d > (s.type === 'lamp' ? 4.5 : s.type === 'wardrobe' ? 4.3 : 4.0) || d < 0.6) continue;
    // трябва да е горе-долу пред теб (или съвсем близо)
    const fx = -Math.sin(player.yaw);
    const fz = -Math.cos(player.yaw);
    if ((dx * fx + dz * fz) / d < 0.45 && d > 2.2) continue;
    if (!lineClear(player.x, player.z, g.x, g.z)) continue;
    triggerScare(s);
  }
}

// Кога (в секунди след началото на записа) е УДАРЪТ — точно както е в новия звук
const SCARE_HIT = { wardrobe: 1.45, cabinet: 0.85, locker: 1.45, lamp: 1.05, shelf: 1.07 };
// Колко трае на екрана, докато стигне удара (гардеробът пада 0.3 с, другите — веднага).
// Звукът почва точно толкова преди удара — началото на записа (пукането, клатенето) го няма.
const SCARE_LEAD = { wardrobe: 0.3, cabinet: 0.07, locker: 0.05, lamp: 0.05, shelf: 0.05 };
function triggerScare(s) {
  s.t = 0;
  s.flags = {};
  scareState.cd = 25 + Math.random() * 20; // следващият — не веднага
  const g = { x: s.px, z: s.pz };
  const pan = panTo(g.x, g.z) * 0.8;
  const d = Math.hypot(g.x - player.x, g.z - player.z);
  const vol = Math.max(0.55, 1.15 - d / 12);
  s.vol = vol;
  s.pan = pan;
  s.hitAt = SCARE_LEAD[s.type];
  // новият звук (СИЛЕН) — направо от удара; ако още не е готов, старият
  s.baked = playScare(s.type === 'cabinet' ? 'drawers' : s.type, Math.max(1, vol), SCARE_HIT[s.type] - SCARE_LEAD[s.type]);
  if (!s.baked && s.type === 'wardrobe') playWoodCreak(vol, pan);
}
// ударът (в момента, в който се случва)
function scareImpact(s) {
  const g = { x: s.px, z: s.pz };
  heartLevel = Math.max(heartLevel, 0.8);
  if (s.type === 'locker' || s.type === 'wardrobe' || s.type === 'shelf') makeNoise(g.x, g.z, s.type === 'wardrobe' ? 18 : 14);
  if (s.baked) return; // звукът вече свири — той си има удара
  if (s.type === 'lamp') {
    playLampDrop(s.vol, s.pan);
    playScareStab(0.7);
  } else if (s.type === 'shelf') {
    playShelfCollapse(s.vol, s.pan);
    playScareStab(0.6);
  } else if (s.type === 'locker') {
    playLockerBurst(s.vol * 1.1, s.pan);
    playScareStab(0.9);
  } else if (s.type === 'cabinet') {
    playScareStab(0.8);
  }
}

// изкарва те от мястото, където е паднал гардеробът (иначе ще заседнеш)
function pushOutOfSolid(sol) {
  const r = PLAYER_RADIUS + 0.02;
  if (!(player.x + r > sol.minX && player.x - r < sol.maxX && player.z + r > sol.minZ && player.z - r < sol.maxZ)) return;
  const opts = [
    [sol.minX - r, player.z], [sol.maxX + r, player.z], [player.x, sol.minZ - r], [player.x, sol.maxZ + r],
  ].sort((a, b) => Math.hypot(a[0] - player.x, a[1] - player.z) - Math.hypot(b[0] - player.x, b[1] - player.z));
  for (const [x, z] of opts) {
    if (canStand(x, z, player.y)) {
      player.x = x;
      player.z = z;
      return;
    }
  }
  player.y = Math.max(player.y, sol.h); // няма къде — качваш се отгоре
}

function animateScare(s, dt) {
  s.t += dt;
  const t = s.t;
  const m = s.m;
  const once = (k) => (s.flags[k] ? false : (s.flags[k] = true));
  const g = { x: s.px, z: s.pz };
  const H = s.hitAt;
  if (s.type === 'wardrobe') {
    // пада напред ВЕДНАГА (без клатене) — стига пода точно на удара
    {
      const k = Math.min(1, t / H);
      const a = Math.min(Math.PI / 2 - 0.03, 0.06 + (Math.PI / 2 - 0.09) * k * k);
      m.pivot.rotation.x = a;
      for (const d of m.doors) d.hinge.rotation.y = -d.s * Math.min(1.1, k * 1.3);
      if (a >= Math.PI / 2 - 0.03 && once('hit')) {
        if (!s.baked) {
          playWardrobeCrash(s.vol, s.pan);
          playScareStab(0.8);
        }
        scareImpact(s);
        const dist = Math.hypot(g.x - player.x, g.z - player.z);
        camShake = Math.max(camShake, Math.max(0.12, 0.55 - dist * 0.06));
        const fx = g.x - s.spot.dx * 1.4;
        const fz = g.z - s.spot.dz * 1.4;
        spawnBlood(fx, 0.2, fz, dustMat, 12, 3, 1.2);
        makeNoise(g.x, g.z, 18);
        scareRect(s, -0.58, 0.58, 0.55, 2.55, 0.58, true);
        pushOutOfSolid(s.solid);
        s.hitT = t;
      }
      if (s.hitT !== undefined) {
        // подскача веднъж
        const b = t - s.hitT;
        m.pivot.rotation.x = Math.PI / 2 - 0.03 - Math.max(0, Math.sin(b * 14) * 0.08 * Math.exp(-b * 6));
        if (b > 0.8) finishScare(s);
      }
    }
  } else if (s.type === 'cabinet') {
    // трите чекмеджета изхвърчат ВЕДНАГА (без тракане преди това) — точно на ударите в звука
    m.group.rotation.z = 0;
    const DRAWER_T = [0.85, 1.03, 1.17].map((x) => x - SCARE_HIT.cabinet + H);
    m.drawers.forEach((d, i) => {
      const k = t - DRAWER_T[i];
      if (k < 0) return;
      if (once('d' + i)) {
        if (i === 0) scareImpact(s);
        if (!s.baked) playDrawerSlam(s.vol, s.pan);
        else camShake = Math.max(camShake, 0.08);
        spawnBlood(g.x - s.spot.dx * 0.6, 0.35 + i * 0.4, g.z - s.spot.dz * 0.6, paperBitMat, 5, 2.2, 0.9);
      }
      const target = 0.3 + i * 0.04;
      d.position.z = k < 0.08 ? (k / 0.08) * (target + 0.04) : target + 0.04 * Math.cos((k - 0.08) * 30) * Math.exp(-(k - 0.08) * 12);
    });
    if (t > DRAWER_T[2] + 0.08 && once('solid')) {
      scareRect(s, -0.26, 0.26, 0.02, 1.02, Infinity);
      pushOutOfSolid(s.solid);
    }
    if (t > DRAWER_T[2] + 0.45) finishScare(s);
  } else if (s.type === 'locker') {
    // вратичката ИЗХВЪРЧА веднага
    const u = t - H;
    if (u < 0) {
      m.door.rotation.y = 0;
      return;
    }
    if (once('burst')) {
      scareImpact(s);
      camShake = Math.max(camShake, 0.2);
    }
    const k = Math.min(1, u / 0.12);
    m.door.rotation.y = -1.9 * k + (u > 0.12 ? Math.sin((u - 0.12) * 22) * 0.18 * Math.exp(-(u - 0.12) * 7) : 0);
    if (u > 0.1) {
      const f = Math.min(1, (u - 0.1) / 0.55);
      m.junk.position.set(0.05 + 0.35 * f, 1.42 - 1.32 * f * f, 0.75 * f);
      m.junk.rotation.set(f * 0.3, f * 0.8, f * 1.2);
      if (f >= 1 && once('land')) playClatter(s.vol, s.pan);
    }
    if (u > 1.2) finishScare(s);
  } else if (s.type === 'lamp') {
    // без трепкане преди това — токът пука и пада на кабела веднага, люлее се, искри, примигва
    const u = t - H;
    if (u < 0) return;
    if (once('drop')) scareImpact(s);
    const k = Math.min(1, u / 0.22);
    setLampDrop(m, k * k * 1.0);
    const sw = u > 0.22 ? Math.sin((u - 0.22) * 2.8) * 0.5 * Math.exp(-(u - 0.22) * 0.5) : 0;
    m.pivot.rotation.x = sw;
    m.pivot.rotation.z = 0;
    m.glowMat.color.setHex(u < 2.2 && Math.random() < 0.45 ? 0xd8e4ff : 0x2a2a26);
    if (u < 1.6 && Math.random() < dt * 9) {
      const p = new THREE.Vector3();
      m.lamp.getWorldPosition(p);
      if (Number.isFinite(p.x)) spawnBlood(p.x, p.y, p.z, sparkMat, 2, 1.5, 0.5);
    }
    if (u > 4) {
      s.done = true;
      s.t = -1;
      m.glowMat.color.setHex(0x2a2a26);
    }
  } else if (s.type === 'shelf') {
    // без подскачане преди това — всичко се срива веднага
    const u = t - H;
    if (u < 0) return;
    if (once('fall')) scareImpact(s);
    const k = Math.min(1, u / 0.3);
    m.hinge.rotation.z = 1.15 * k * k + (u > 0.3 ? Math.sin((u - 0.3) * 16) * 0.1 * Math.exp(-(u - 0.3) * 5) : 0);
    m.boxes.forEach((b, i) => {
      if (u < 0.08 + i * 0.07) return;
      if (!b.v) b.v = { x: (Math.random() - 0.5) * 0.8, y: 0.3, z: 0.6 + Math.random() * 0.6, r: (Math.random() - 0.5) * 6 };
      const p = b.mesh.position;
      if (p.y > b.size * 0.4) {
        b.v.y -= 9.8 * dt;
        p.x += b.v.x * dt;
        p.y += b.v.y * dt;
        p.z += b.v.z * dt;
        b.mesh.rotation.z += b.v.r * dt;
      } else {
        p.y = b.size * 0.4;
        b.mesh.rotation.z = 0;
      }
    });
    if (u > 1.6) finishScare(s);
  }
}

// Инвентарът долу вдясно
const invGunEl = document.getElementById('invGun');
const invMedEl = document.getElementById('invMed');
const invAmmoEl = document.getElementById('invAmmo');
const invMapEl = document.getElementById('invMap');
const invBombEl = document.getElementById('invBomb');
function updateInventoryHud() {
  invMapEl.classList.toggle('hidden', !player.hasL2Map);
  invBombEl.classList.toggle('hidden', !player.hasBomb);
  invGunEl.classList.toggle('hidden', !player.hasPistol);
  invGunEl.classList.toggle('active', gun.out);
  invAmmoEl.textContent = player.ammo;
  invMedEl.classList.toggle('hidden', player.medkits < 1);
}

// След зареждане / нова игра
function applyInventoryState() {
  gun.out = false;
  gun.show = 0;
  if (player.hasPistol) removeItem(pistolItem);
  medkitItems.forEach((mk, i) => {
    if (player['medTaken' + i]) removeItem(mk);
  });
  ammoItems.forEach((a, i) => {
    if (player.ammoTaken[i]) removeItem(a);
  });
  if (player.hasTimer) removeItem(alarmClock);
  updateInventoryHud();
}

// =====================================================
//  ПЪЗЕЛЪТ СЪС СЕЙФА НА КАПИТАНА
//  На вратичката има 4 цветни листчета: червено, жълто, зелено, синьо.
//  Числата: червено и зелено — в бюрото на капитана,
//           жълто и синьо — у мъртвата д-р Стоянова (етаж 2).
//  Кодът е числата подредени по цветовете: 23 - 67 - 5 - 86
//  Шайбата се върти като на стар сейф: наляво, надясно, наляво, надясно.
// =====================================================
const NOTE_COLORS = { red: '#c0302a', yellow: '#d8c030', green: '#3a9a4a', blue: '#2a5ab0' };
const SAFE_CODE = [23, 67, 5, 86];

// листчетата на вратичката (без числа — само реда на цветовете)
['red', 'yellow', 'green', 'blue'].forEach((c, i) => {
  const n = makeStickyNote(NOTE_COLORS[c]);
  n.position.set(0.17 + i * 0.1, 0.68, 0.022);
  n.rotation.z = (Math.random() - 0.5) * 0.2;
  capSafe.userData.door.add(n);
});
// ключът за кабинета на Маринов — на рафтчето вътре
const marinovKey = makeSmallKey('DR. MARINOV', '#2a4a8a');
marinovKey.position.set(0, 0.41, 0.05);
capSafe.add(marinovKey);
capSafe.userData.interact = {
  prompt: () => {
    if (!player.safeOpen) return 'Open safe';
    if (!player.hasMarinovKey) return "Take Dr. Marinov's office key";
    return null;
  },
  use: () => {
    if (!player.safeOpen) {
      openSafeUI();
      return;
    }
    if (!player.hasMarinovKey) {
      player.hasMarinovKey = true;
      marinovKey.visible = false;
      playKey();
      showToast("DR. MARINOV'S OFFICE KEY");
      updateInventoryHud();
      setObjective('marinov');
    }
  },
};

// чекмеджето в бюрото на капитана (с червеното и зеленото листче)
const capDrawer = new THREE.Group();
capDrawer.add(new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.1, 0.4), new THREE.MeshLambertMaterial({ color: 0x5a3f26 })));
capDrawer.position.set(0.35, 0.68, -0.21);
capDesk.add(capDrawer);
const drawerNotes = [];
for (const [c, num, x] of [['red', '23', -0.08], ['green', '5', 0.08]]) {
  const n = makeStickyNote(NOTE_COLORS[c], num);
  n.rotation.x = -Math.PI / 2;
  n.rotation.z = Math.random() - 0.5;
  n.position.set(x, 0.052, 0);
  capDrawer.add(n);
  drawerNotes.push(n);
}
capDesk.userData.interact = {
  prompt: () => (player.noteRed ? null : 'Search desk'),
  use: () => {
    player.noteRed = true;
    player.noteGreen = true;
    capDrawer.position.z = -0.48; // чекмеджето излиза
    for (const n of drawerNotes) n.visible = false;
    playSearch();
    showToast('2 NOTES:  RED 23  ·  GREEN 5');
    sayLater(VOICE.foundNotesRed, 0.4);
    updateNotesHud();
    checkCodeObjective();
  },
};

// Мъртвата д-р Стоянова в стаите на учените (с жълтото и синьото листче)
const stoyanova = place(makeCorpse(true), QU.x0 + 2.4, QU.z0 + 10.8, 1.3);
const vasNotes = [];
for (const [c, num, dx] of [['yellow', '67', 0.5], ['blue', '86', 0.62]]) {
  const n = makeStickyNote(NOTE_COLORS[c], num);
  n.rotation.x = -Math.PI / 2;
  n.rotation.z = Math.random();
  n.position.set(QU.x0 + 2.4 + dx, 0.02, QU.z0 + 10.3 + dx * 0.3);
  scene.add(n);
  vasNotes.push(n);
}
bloodAt(QU.x0 + 2.3, QU.z0 + 10.6, 1.4, 1);
makeSearchable(stoyanova, () => {
  player.noteYellow = true;
  player.noteBlue = true;
  for (const n of vasNotes) n.visible = false;
  sayLater(VOICE.foundVasileva, 0.4);
  updateNotesHud();
  checkCodeObjective();
  return 'DR. E. STOYANOVA — 2 NOTES:  YELLOW 67  ·  BLUE 86';
});

// Казарма 2: бюрото — в чекмеджето е резервният ключ за лабораторията
b2Desk.userData.interact = {
  prompt: () => (player.hasLabKey ? null : 'Search desk'),
  use: () => {
    player.hasLabKey = true;
    b2Drawer.position.z = -0.45; // чекмеджето излиза
    labKey.visible = false;
    playSearch();
    playKey();
    showToast('LABORATORY KEY');
    if (player.labSceneDone) return;
    if (player.readMarinov) {
      sayLater(VOICE.foundLabKey, 0.4);
      setObjective('getAntidote');
    } else {
      sayLater(VOICE.labKeyEarly, 0.4);
    }
  },
};

function hasAllNotes() {
  return player.noteRed && player.noteYellow && player.noteGreen && player.noteBlue;
}
function checkCodeObjective() {
  if (player.objective === 'findCode' && hasAllNotes()) setObjective('openSafe');
}

// Листчетата, които имаш — вляво от инвентара
const noteEls = {
  red: document.getElementById('noteRed'),
  yellow: document.getElementById('noteYellow'),
  green: document.getElementById('noteGreen'),
  blue: document.getElementById('noteBlue'),
};
function updateNotesHud() {
  const have = { red: player.noteRed, yellow: player.noteYellow, green: player.noteGreen, blue: player.noteBlue };
  for (const c in noteEls) noteEls[c].classList.toggle('hidden', !have[c] || player.safeOpen);
}

// ---------- Шайбата на сейфа ----------
const safeUIEl = document.getElementById('safeUI');
const safeDial = document.getElementById('safeDial');
const safeCtx = safeDial.getContext('2d');
const safeStepEl = document.getElementById('safeStep');
const safeSlots = [...document.querySelectorAll('#safeNotes .sn')];
const safeUI = { open: false, value: 0, step: 0, entered: [], lastDir: 0, hold: 0, resetT: 0, doorT: -1 };

function openSafeUI() {
  if (player.safeOpen || safeUI.open) return;
  safeUI.open = true;
  safeUI.step = 0;
  safeUI.entered = [];
  safeUI.lastDir = 0;
  safeUIEl.classList.remove('hidden');
  crosshairEl.style.visibility = 'hidden';
  if (!player.saidSafe) {
    player.saidSafe = true;
    say(VOICE.safeColors);
  } else if (!hasAllNotes()) {
    say(VOICE.safeNotAll);
  }
  if (player.objective === 'findCode' && hasAllNotes()) setObjective('openSafe');
  drawSafe();
}
function closeSafeUI() {
  safeUI.open = false;
  safeUIEl.classList.add('hidden');
  crosshairEl.style.visibility = '';
}

function turnDial(delta) {
  const before = Math.floor(safeUI.value);
  safeUI.value = (safeUI.value + delta + 100) % 100;
  if (Math.floor(safeUI.value) !== before) playDialTick();
  if (delta !== 0) safeUI.lastDir = Math.sign(delta);
}

// Натисна E — числото под стрелката се записва (без значение накъде си въртял)
function setSafeNumber() {
  if (safeUI.resetT > 0) return;
  safeUI.value = Math.round(safeUI.value) % 100;
  safeUI.entered.push(safeUI.value);
  safeUI.step++;
  safeUI.lastDir = 0;
  playDialSet();
  if (safeUI.step === 4) {
    const ok = safeUI.entered.every((n, i) => n === SAFE_CODE[i]);
    if (ok) {
      player.safeOpen = true;
      playSafeOpen();
      closeSafeUI();
      safeUI.doorT = 0;
      updateNotesHud();
      sayLater(VOICE.safeOpened, 0.8);
    } else {
      playSafeWrong();
      showToast('WRONG CODE');
      safeUI.resetT = 0.8;
    }
  }
  drawSafe();
}

function updateSafe(dt) {
  // вратичката се отваря
  if (safeUI.doorT >= 0) {
    safeUI.doorT = Math.min(1, safeUI.doorT + dt * 1.5);
    const e = 1 - (1 - safeUI.doorT) ** 3;
    capSafe.userData.door.rotation.y = -1.9 * e;
    if (safeUI.doorT >= 1) safeUI.doorT = -1;
  }
  if (!safeUI.open) return;
  if (safeUI.resetT > 0) {
    safeUI.resetT -= dt;
    if (safeUI.resetT <= 0) {
      safeUI.step = 0;
      safeUI.entered = [];
    }
  }
  // A / D — едно натискане = едно число; задържиш ли — върти бързо
  const dir = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0);
  if (dir !== 0) {
    safeUI.hold += dt;
    if (safeUI.hold > 0.3) turnDial(dir * dt * (6 + Math.min(1, safeUI.hold - 0.3) * 24));
  } else {
    if (safeUI.hold > 0) safeUI.value = Math.round(safeUI.value) % 100; // спира точно на число
    safeUI.hold = 0;
  }
  drawSafe();
}

function drawSafe() {
  const g = safeCtx;
  const W = safeDial.width;
  const c = W / 2;
  g.clearRect(0, 0, W, W);
  // шайбата
  g.fillStyle = '#2a2c2a';
  g.beginPath(); g.arc(c, c, c - 6, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#8a8a80';
  g.lineWidth = 4;
  g.beginPath(); g.arc(c, c, c - 8, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#c8c8bc';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let n = 0; n < 100; n++) {
    const a = ((n - safeUI.value) / 100) * Math.PI * 2 - Math.PI / 2;
    const big = n % 5 === 0;
    const r1 = c - 14;
    const r2 = c - (big ? 30 : 22);
    g.strokeStyle = big ? '#e0e0d4' : '#8a8a80';
    g.lineWidth = big ? 3 : 1.5;
    g.beginPath();
    g.moveTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1);
    g.lineTo(c + Math.cos(a) * r2, c + Math.sin(a) * r2);
    g.stroke();
    if (n % 10 === 0) {
      g.font = 'bold 20px "Courier New", monospace';
      g.fillText(String(n), c + Math.cos(a) * (c - 50), c + Math.sin(a) * (c - 50));
    }
  }
  // дръжката в средата
  g.fillStyle = '#4a4c48';
  g.beginPath(); g.arc(c, c, 46, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#e8e0c8';
  g.font = 'bold 34px "Courier New", monospace';
  g.fillText(String(Math.round(safeUI.value) % 100).padStart(2, '0'), c, c + 2);
  // стрелката отгоре
  g.fillStyle = '#d23a2a';
  g.beginPath(); g.moveTo(c - 10, 0); g.lineTo(c + 10, 0); g.lineTo(c, 18); g.fill();
  // кое число и накъде
  if (safeUI.resetT > 0) safeStepEl.textContent = 'WRONG CODE';
  else safeStepEl.textContent = 'NUMBER ' + (safeUI.step + 1) + ' / 4';
  safeSlots.forEach((el, i) => { el.textContent = safeUI.entered[i] !== undefined ? safeUI.entered[i] : ''; });
}

// =====================================================
//  ОЩЕ ТЕЛА — всички могат да се претърсят
// =====================================================
function addBody(x, z, rot, coat, loot) {
  const b = place(makeCorpse(coat), x, z, rot);
  bloodAt(x + 0.1, z, 1.6, 1.1);
  makeSearchable(b, loot);
  return b;
}
addBody(SHOW.x0 + 5, SHOW.z0 + 2.4, Math.PI / 2 + 0.2, false, () => "DOG TAGS — PVT. D. DIMITROV 'MITKO'");
addBody(CANT.x0 + 8, CANT.z0 + 7, 1.2, false, () => "A LETTER FROM HOME: 'MAMA IS WAITING FOR YOU...'");
addBody(POST.x0 + 3, POST.z0 + 7, 2.5, false, () => 'AN EMPTY HOLSTER');
addBody(LAB.x0 + 20, LAB.z0 + 18, 0.7, true, () => 'ID CARD — DR. P. GEORGIEV, LABORATORY');
addBody(CON.x0 + 6, CON.z0 + 6, 2.0, true, () => 'ID CARD — DR. K. NIKOLOV, SECTOR B');
addBody(SUR.x0 + 10, SUR.z1 - 3, 1.0, true, () => '');
addBody(ARC.x0 + 7.5, ARC.z0 + 14, 1.4, true, () => 'A DEAD FLASHLIGHT BATTERY');
addBody(ELV.x0 + 3, ELV.z0 + 4, 0.5, false, () => 'WORK GLOVES AND A BROKEN RADIO');
addBody(INC.x0 + 6, INC.z0 + 19, 2.7, true, () => '');

// Войник до вратата на стаята със стълбите (етаж 2) — в ръката му е картата на мазето.
// (слага се последен, за да не се объркат старите записи на претърсените тела)
const MAP_SOLDIER = { x: L2S.x0 + 3.4, z: L2S.z0 + 9.5 };
addBody(MAP_SOLDIER.x, MAP_SOLDIER.z, 2.3, false, () => {
  player.hasL2Map = true;
  l2MapPaper.visible = false;
  updateInventoryHud();
  openMap(2);
  playPaper(true);
  sayLater(VOICE.foundL2Map, 0.3);
  return 'MAP OF LEVEL 2  —  [M] TO VIEW';
});
const l2MapCanvas = document.createElement('canvas');
l2MapCanvas.width = 256;
l2MapCanvas.height = 205;
drawL2Map(l2MapCanvas.getContext('2d'), 256, 205);
const l2MapTex = new THREE.CanvasTexture(l2MapCanvas);
l2MapTex.colorSpace = THREE.SRGBColorSpace;
const l2MapPaper = new THREE.Mesh(
  new THREE.PlaneGeometry(0.34, 0.27),
  new THREE.MeshLambertMaterial({ map: l2MapTex, emissive: 0x141210 })
);
l2MapPaper.rotation.set(-Math.PI / 2, 0, 0.7);
l2MapPaper.position.set(MAP_SOLDIER.x - 0.55, 0.03, MAP_SOLDIER.z + 0.45);
l2MapPaper.userData.dynamic = true;
scene.add(l2MapPaper);

// След нова игра / зареждане — сейфът, бюрото и листчетата да са както трябва
function applyPuzzleState() {
  closeSafeUI();
  safeUI.doorT = -1;
  capSafe.userData.door.rotation.y = player.safeOpen ? -1.9 : 0;
  marinovKey.visible = !player.hasMarinovKey;
  capDrawer.position.z = player.noteRed ? -0.48 : -0.21;
  for (const n of drawerNotes) n.visible = !player.noteRed;
  for (const n of vasNotes) n.visible = !player.noteYellow;
  b2Drawer.position.z = player.hasLabKey ? -0.45 : -0.1;
  labKey.visible = !player.hasLabKey;
  l2MapPaper.visible = !player.hasL2Map;
  updateNotesHud();
}


function removeItem(item) {
  if (item.parent) item.parent.remove(item);
  const i = rayTargets.indexOf(item);
  if (i >= 0) rayTargets.splice(i, 1);
}

function resetItems() {
  for (const item of allItems) {
    if (!item.parent) scene.add(item);
    if (!rayTargets.includes(item)) rayTargets.push(item);
  }
}

function pickUpFlashlight() {
  player.hasFlashlight = true;
  player.flashOn = true;
  removeItem(flashlightItem);
  playFlashlight(true);
  showToast('FLASHLIGHT  —  [F] ON / OFF');
  if (player.objective === 'light') {
    if (player.letterRead) checkBarracksDone();
    else setObjective('letter');
  }
}

// Взел ли е и фенерчето, и писмото? -> героят казва нещо и отива при капитана
function checkBarracksDone() {
  if (player.hasFlashlight && player.letterRead &&
      (player.objective === 'light' || player.objective === 'letter')) {
    setObjective('office');
    sayLater(VOICE.findCaptain, 0.5);
  }
}

function resetDoors() {
  for (const d of doors) {
    d.isOpen = false;
    d.angle = 0;
    unbreakDoor(d);
    d.kicks = 0;
    d.broken = false;
    d.shake = 0;
    d.swing = 1;
    d.pivot.rotation.y = 0;
  }
}

function resetWorld() {
  resetItems();
  resetDoors();
  setPower(false, true);
  genStartTimer = 0;
  sparkTime = 0;
  laterQueue.length = 0;
  resetStage8();
  resetScares(); // нова подредба на jumpscare-ите
}

// Реплика след малко (например след като затвориш писмото)
const laterQueue = [];
function sayLater(text, delay) {
  laterQueue.push({ fn: () => say(text), t: delay });
}
// Прави нещо след малко (delay секунди)
function later(fn, delay) {
  laterQueue.push({ fn, t: delay });
}

// =====================================================
//  ИГРАЧЪТ
// =====================================================
// Къде стоиш, когато свърши началната сцена (до леглото)
const WAKE_SPOT = { x: MY_BED.x - 0.95, z: MY_BED.z + 0.35, yaw: 3.30, pitch: -0.2 };

const player = {};

function resetPlayer() {
  player.x = WAKE_SPOT.x;
  player.z = WAKE_SPOT.z;
  player.y = 0;
  player.vy = 0;
  player.onGround = true;
  player.eye = EYE_H;
  player.yaw = WAKE_SPOT.yaw;
  player.pitch = WAKE_SPOT.pitch;
  // предмети и история
  player.hasFlashlight = false;
  player.flashOn = false;
  player.letterRead = false;
  player.noteRead = false;
  player.hasGenKey = false;
  player.hasFuse = false;
  player.fuseInstalled = false;
  player.powerOn = false;
  player.genInspected = false;
  player.saidOffice = false;
  player.saidNeedKey = false;
  player.health = 100;
  player.hasPistol = false;
  player.ammo = 0;
  player.medkits = 0;
  player.medTaken0 = false;
  player.medTaken1 = false;
  player.medTaken2 = false;
  player.searched = [];
  player.noteRed = false;
  player.noteGreen = false;
  player.noteYellow = false;
  player.noteBlue = false;
  player.safeOpen = false;
  player.hasMarinovKey = false;
  player.saidVents = false;
  player.saidSafe = false;
  player.saidMarinovLocked = false;
  player.arrivedL2 = false;
  player.inMarinov = false;
  player.hasLabKey = false;
  player.readMarinov = false;
  player.labSceneDone = false;
  player.saidLabLocked = false;
  player.saidAmmo = false;
  player.hasL2Map = false;
  player.ammoTaken = [];
  for (const f of ['readArchive', 'hasTNT', 'hasDetonator', 'hasTimer', 'hasBomb', 'maintOpen', 'gasOn', 'genRepaired',
    'genWiresDone', 'm2Up', 'bodyOnCart', 'bodyInFurnace', 'bodyMoved', 'm2Dead', 'finalCall', 'saidThinkArchive',
    'saidM2Followed', 'saidGenWrecked', 'saidGenFix', 'saidGenStall']) player[f] = false;
  player.crawling = false;
  player.pinned = false;
  player.dead = false;
  // етап 8
  player.saidCommand = false;
  player.logRead = false;
  player.camsDone = false;
  player.saidRadioLocked = false;
  player.saidStairsLocked = false;
  player.stairsStarted = false;
  player.stairsBroken = false;
  player.radioUsed = false;
  player.genSmashed = false;
  player.sawMonster = false;
  player.objective = 'light';
  player.playTime = 0;
}
resetPlayer();

let bobTime = 0;
let lastStep = 0;
let bobAmount = 0;
let landDip = 0;

// На каква височина е "подът" под играча? (0, или горната част на ниска мебел, ако си върху нея)
function groundAt(x, z) {
  const r = PLAYER_RADIUS;
  let g = 0;
  for (const s of solids) {
    if (!(s.h < Infinity)) continue;
    if (x + r > s.minX && x - r < s.maxX && z + r > s.minZ && z - r < s.maxZ && s.h > g) g = s.h;
  }
  return g;
}

// Колко високо е всяка пречка — от моделите, които са върху нея (веднъж, при зареждане)
function computeSolidHeights() {
  const auto = solids.filter((s) => s.h === undefined);
  try {
    scene.updateMatrixWorld(true);
    for (const s of auto) s.top = 0;
    const skip = new Set();
    for (const r of [monster.group, m2.group, camMonster.group, outdoor.group, cart, bombObj.group]) r.traverse((o) => skip.add(o));
    const bb = new THREE.Box3();
    scene.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || skip.has(o)) return;
      bb.setFromObject(o);
      if (bb.isEmpty() || bb.min.y > 0.6) return;                      // виси/стои отгоре на нещо
      if (bb.max.x - bb.min.x > 12 || bb.max.z - bb.min.z > 12) return; // подът, стените на целия етаж
      const cx = (bb.min.x + bb.max.x) / 2;
      const cz = (bb.min.z + bb.max.z) / 2;
      for (const s of auto) {
        if (cx > s.minX - 0.05 && cx < s.maxX + 0.05 && cz > s.minZ - 0.05 && cz < s.maxZ + 0.05 && bb.max.y > s.top) s.top = bb.max.y;
      }
    });
    for (const s of auto) s.h = s.top > 0.05 && s.top <= MAX_CLIMB ? s.top : Infinity;
  } catch (err) {
    console.warn('OBJECT 0: solid heights skipped', err);
  }
  for (const s of auto) if (!(s.h > 0)) s.h = Infinity;
}

// Може ли играчът да застане на (x, z)?
function canStand(x, z, y = 0) {
  const r = PLAYER_RADIUS;
  if (isWallAt(x - r, z - r) || isWallAt(x + r, z - r) ||
      isWallAt(x - r, z + r) || isWallAt(x + r, z + r)) {
    return false;
  }
  // стените на вентилацията
  if (ventBlocked(x - r, z - r) || ventBlocked(x + r, z - r) ||
      ventBlocked(x - r, z + r) || ventBlocked(x + r, z + r)) {
    return false;
  }
  for (const s of solids) {
    if (y >= s.h - 0.03) continue; // над нея си (скочил си) — минаваш отгоре
    if (x + r > s.minX && x - r < s.maxX && z + r > s.minZ && z - r < s.maxZ) return false;
  }
  // чудовището (засега само стои)
  if (monster.group.visible && Math.hypot(x - MONSTER_POS.x, z - MONSTER_POS.z) < r + 0.55) return false;
  for (const d of doors) {
    if (d.angle < 1.2) {
      const s = d.box;
      if (x + r > s.minX && x - r < s.maxX && z + r > s.minZ && z - r < s.maxZ) return false;
    }
  }
  return true;
}

// =====================================================
//  СЪСТОЯНИЕ НА ИГРАТА И МЕНЮТА
// =====================================================
//  'menu' / 'intro' / 'playing' / 'paused'
let gameState = 'menu';
let resumeState = 'playing';
let readingNote = false;

const screens = ['splash', 'mainMenu', 'pauseMenu', 'slotsMenu', 'settingsMenu', 'confirmMenu', 'deathScreen', 'endScreen'];
const hud = document.getElementById('hud');
const hint = document.getElementById('hint');
const promptEl = document.getElementById('prompt');
const objectiveEl = document.getElementById('objective');
const noteScreen = document.getElementById('noteScreen');
const introEl = document.getElementById('intro');

let currentScreen = 'splash';

function showScreen(id) {
  for (const s of screens) {
    document.getElementById(s).classList.toggle('hidden', s !== id);
  }
  hud.classList.toggle('hidden', id !== null);
  currentScreen = id;
}

function homeScreen() {
  if (gameState === 'dead') return 'deathScreen';
  return gameState === 'menu' ? 'mainMenu' : 'pauseMenu';
}

const toast = document.getElementById('toast');
let toastTimer = null;
function showToast(text) {
  toast.textContent = text;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

function setObjective(key) {
  player.objective = key;
  if (!key) {
    objectiveEl.innerHTML = '';
    return;
  }
  let text = OBJECTIVES[key];
  let hint = OBJECTIVE_HINTS[key] || '';
  if (key === 'bomb') {
    // показва колко части имаш и къде са тези, които ти липсват
    text += '  (' + bombParts() + '/3)';
    hint = [['tnt', player.hasTNT], ['detonator', player.hasDetonator], ['timer', player.hasTimer]]
      .filter(([, have]) => !have).map(([k]) => BOMB_HINTS[k]).join('<br>');
  }
  objectiveEl.innerHTML = '<b>OBJECTIVE:</b> ' + text + (hint ? '<div class="ohint">' + hint + '</div>' : '');
}

// ---------- БЕЛЕЖКИ И КАРТА ----------
const notePaper = document.getElementById('notePaper');
const noteMap = document.getElementById('noteMap');

let noteOnClose = null; // какво да стане, когато затвориш бележката
function openNote(text, torn = false) {
  document.getElementById('noteText').textContent = text;
  notePaper.classList.toggle('torn', torn); // долната част е откъсната
  notePaper.classList.remove('hidden');
  noteMap.classList.add('hidden');
  noteScreen.classList.remove('hidden');
  readingNote = true;
}

const bigMaps = {}; // нарисуваните големи карти (рисуват се само веднъж)
function openMap(level = 1) {
  if (!bigMaps[level]) {
    const c = document.createElement('canvas');
    c.width = 1200;
    c.height = 960;
    (level === 2 ? drawL2Map : drawBaseMap)(c.getContext('2d'), 1200, 960);
    bigMaps[level] = c;
  }
  noteMap.width = 1200;
  noteMap.height = 960;
  noteMap.getContext('2d').drawImage(bigMaps[level], 0, 0);
  notePaper.classList.add('hidden');
  noteMap.classList.remove('hidden');
  noteScreen.classList.remove('hidden');
  readingNote = true;
}

function closeNote() {
  noteScreen.classList.add('hidden');
  readingNote = false;
  if (noteOnClose) {
    const fn = noteOnClose;
    noteOnClose = null;
    fn();
  }
  checkBarracksDone(); // ако току-що е прочел писмото
}

// ---------- ХВАЩАНЕ НА МИШКАТА ----------
let skipNextMouseMove = false;

function requestLock() {
  if (window.self !== window.top) {
    showToast('OPEN THE GAME IN CHROME / EDGE');
    return;
  }
  let p = null;
  try {
    // "unadjustedMovement" = суров вход от мишката. Поправя скоковете в Chrome.
    p = canvas.requestPointerLock({ unadjustedMovement: true });
  } catch (err) {
    p = null;
  }
  if (p && p.catch) {
    p.catch((err) => {
      if (err && err.name === 'NotSupportedError') {
        const p2 = canvas.requestPointerLock();
        if (p2 && p2.catch) p2.catch(() => showToast('CLICK AGAIN'));
      } else {
        showToast('CLICK AGAIN');
      }
    });
  }
}

document.addEventListener('pointerlockerror', () => showToast('CLICK AGAIN'));

// Стрелба — ляв бутон на мишката
document.addEventListener('mousedown', (e) => {
  if (e.button !== 0 || gameState !== 'playing' || document.pointerLockElement !== canvas) return;
  if (genUI.open) {
    genClick();
    return;
  }
  shoot();
});

canvas.addEventListener('click', () => {
  if ((gameState === 'playing' || gameState === 'intro') && !document.pointerLockElement) {
    requestLock();
  }
});

document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === canvas;

  if (locked) {
    skipNextMouseMove = true;
    if (gameState === 'paused') gameState = resumeState;
    showScreen(null);
    resumeAudio();
    resumeVoice();
  } else if (gameState === 'playing' || gameState === 'intro') {
    resumeState = gameState;
    gameState = 'paused';
    showScreen('pauseMenu');
    pauseAudio();
    pauseVoice();
  }
  for (const k in keys) keys[k] = false;
});

function enterGame(state) {
  initAudio();
  stopMenuMusic(1.5);
  startAmbience();
  gameState = state;
  resumeState = state;
  showScreen(null);
  requestLock();
}

// ---------- ПОТВЪРЖДЕНИЕ ----------
let confirmYes = null;
let confirmBack = null;

function askConfirm(text, sub, onYes, backTo) {
  document.getElementById('confirmText').textContent = text;
  document.getElementById('confirmSub').textContent = sub;
  confirmYes = onYes;
  confirmBack = backTo;
  showScreen('confirmMenu');
}

document.getElementById('btnYes').onclick = () => confirmYes && confirmYes();
document.getElementById('btnNo').onclick = () => showScreen(confirmBack);

// =====================================================
//  НАЧАЛНА СЦЕНА (ИНТРО)
// =====================================================
let introTime = 0;
let sirenStarted = false;
let wakeLineSaid = false;

const MB = MY_BED;
const INTRO_KEYS = [
  { t: 0,    x: MB.x,        y: 0.8,  z: MB.z - 0.45, yaw: Math.PI,        pitch: 1.35 },  // лежиш
  { t: 7.5,  x: MB.x,        y: 0.8,  z: MB.z - 0.45, yaw: Math.PI + 0.35, pitch: 1.15 },  // оглеждаш се
  { t: 9.0,  x: MB.x,        y: 0.8,  z: MB.z - 0.45, yaw: Math.PI - 0.25, pitch: 1.2 },
  { t: 11.0, x: MB.x,        y: 1.15, z: MB.z,        yaw: Math.PI,        pitch: 0.05 },  // сядаш
  { t: 12.5, x: MB.x - 0.35, y: 1.1,  z: MB.z + 0.2,  yaw: Math.PI / 2 + 0.3, pitch: -0.1 }, // към ръба
  { t: 14.0, x: WAKE_SPOT.x, y: EYE_H, z: WAKE_SPOT.z, yaw: WAKE_SPOT.yaw, pitch: WAKE_SPOT.pitch }, // ставаш
];
const INTRO_END = 14.3;
const WAKE_LINE_TIME = 11.2; // кога казва "Oh shit..."

function smooth(s) {
  return s * s * (3 - 2 * s);
}

function introCamera(t) {
  let a = INTRO_KEYS[0];
  let b = INTRO_KEYS[INTRO_KEYS.length - 1];
  for (let i = 0; i < INTRO_KEYS.length - 1; i++) {
    if (t >= INTRO_KEYS[i].t && t <= INTRO_KEYS[i + 1].t) {
      a = INTRO_KEYS[i];
      b = INTRO_KEYS[i + 1];
      break;
    }
  }
  if (t >= b.t) a = b;
  const s = a === b ? 1 : smooth((t - a.t) / (b.t - a.t));
  const lerp = (p, q) => p + (q - p) * s;
  camera.position.set(lerp(a.x, b.x), lerp(a.y, b.y), lerp(a.z, b.z));
  camera.rotation.set(lerp(a.pitch, b.pitch), lerp(a.yaw, b.yaw), 0);
}

function typed(text, startT, t, speed = 22) {
  if (t < startT) return '';
  return text.slice(0, Math.floor((t - startT) * speed));
}

function startNewGame() {
  resetPlayer();
  resetWorld();
  closeNote();
  stopVoice();
  setObjective(null);
  introTime = 0;
  stopSiren();
  sirenStarted = false;
  wakeLineSaid = false;
  hud.style.visibility = 'hidden';
  introEl.classList.remove('hidden');
  introEl.style.opacity = 1;
  enterGame('intro');
}

function updateIntro(dt) {
  introTime += dt;
  const t = introTime;

  const title = document.getElementById('introTitle');
  const line1 = document.getElementById('introLine1');
  const line2 = document.getElementById('introLine2');

  if (t < 5.5) {
    introEl.style.background = '#000';
    introEl.style.opacity = 1;
    title.style.opacity = t < 1 ? t : t > 4.5 ? Math.max(0, 5.5 - t) : 1;
    const glitch = Math.random() < 0.08;
    title.style.transform = glitch ? `translate(${(Math.random() - 0.5) * 14}px, ${(Math.random() - 0.5) * 6}px)` : 'none';
    title.style.letterSpacing = glitch ? '24px' : '18px';
    line1.textContent = typed(INTRO_LINES[0], 1.2, t);
    line2.textContent = typed(INTRO_LINES[1], 2.6, t);
    line1.style.opacity = line2.style.opacity = t > 4.5 ? Math.max(0, 5.5 - t) : 1;
  } else {
    title.style.opacity = 0;
    line1.style.opacity = 0;
    line2.style.opacity = 0;

    if (!sirenStarted) {
      startSiren(SIREN_SECONDS);
      sirenStarted = true;
    }

    const u = t - 5.5;
    let dark;
    if (u < 0.7) dark = 1 - (u / 0.7) * 0.5;
    else if (u < 1.0) dark = 0.5 + ((u - 0.7) / 0.3) * 0.5;
    else if (u < 2.5) dark = 1 - (u - 1.0) / 1.5;
    else dark = 0;
    introEl.style.opacity = dark;

    const blur = Math.max(0, 6 - u * 2);
    canvas.style.filter = blur > 0 ? `blur(${blur}px)` : '';
  }

  // Героят сяда на леглото и казва първата реплика
  if (!wakeLineSaid && t >= WAKE_LINE_TIME) {
    wakeLineSaid = true;
    say(VOICE.wake);
  }

  introCamera(t);

  if (t >= INTRO_END) finishIntro();
}

function finishIntro() {
  if (!sirenStarted) {
    startSiren(SIREN_SECONDS);
    sirenStarted = true;
  }
  if (!wakeLineSaid) {
    wakeLineSaid = true;
    say(VOICE.wake);
  }
  introEl.classList.add('hidden');
  hud.style.visibility = '';
  canvas.style.filter = '';
  player.x = WAKE_SPOT.x;
  player.z = WAKE_SPOT.z;
  player.yaw = WAKE_SPOT.yaw;
  player.pitch = WAKE_SPOT.pitch;
  gameState = 'playing';
  resumeState = 'playing';
  setObjective('light');
  hint.classList.remove('fade');
  setTimeout(() => hint.classList.add('fade'), 7000);
  if (!document.pointerLockElement) {
    gameState = 'paused';
    showScreen('pauseMenu');
  }
}

// =====================================================
//  ЗАПИС И ЗАРЕЖДАНЕ
// =====================================================
const SLOT_COUNT = 3;
// Кои неща от играча се пазят в записа
const SAVED_FLAGS = [
  'hasFlashlight', 'flashOn', 'letterRead', 'noteRead', 'hasGenKey', 'hasFuse',
  'fuseInstalled', 'powerOn', 'genInspected', 'saidOffice', 'saidNeedKey',
  'saidCommand', 'logRead', 'camsDone', 'saidRadioLocked', 'saidStairsLocked',
  'stairsStarted', 'stairsBroken', 'radioUsed', 'genSmashed', 'sawMonster',
  'hasPistol', 'medTaken0', 'medTaken1', 'medTaken2',
  'noteRed', 'noteGreen', 'noteYellow', 'noteBlue', 'safeOpen', 'hasMarinovKey',
  'saidVents', 'saidSafe', 'saidMarinovLocked', 'arrivedL2', 'inMarinov',
  'hasLabKey', 'readMarinov', 'labSceneDone', 'saidLabLocked', 'saidAmmo', 'hasL2Map',
  'readArchive', 'hasTNT', 'hasDetonator', 'hasTimer', 'hasBomb', 'maintOpen', 'gasOn', 'genRepaired', 'genWiresDone',
  'm2Up', 'bodyOnCart', 'bodyInFurnace', 'bodyMoved', 'm2Dead', 'finalCall', 'saidThinkArchive', 'saidM2Followed',
  'saidGenWrecked', 'saidGenFix', 'saidGenStall',
];

function slotKey(n) {
  return 'object0_save_' + n;
}

function readSlot(n) {
  try {
    return JSON.parse(localStorage.getItem(slotKey(n)));
  } catch {
    return null;
  }
}

function isValidSave(data) {
  return data && data.version === SAVE_VERSION;
}

function makeSaveData() {
  const data = {
    version: SAVE_VERSION,
    x: player.x,
    z: player.z,
    yaw: player.yaw,
    pitch: player.pitch,
    objective: player.objective,
    doors: doors.map((d) => d.isOpen),
    swings: doors.map((d) => d.swing),
    kicks: doors.map((d) => d.kicks),
    sirenLeft: sirenLeft(),
    playTime: player.playTime,
    health: player.health,
    ammo: player.ammo,
    medkits: player.medkits,
    searched: player.searched.slice(),
    ammoTaken: player.ammoTaken.slice(),
    // Обект 02 те гони в момента на записа?
    m2Alert: monster.kind === 2 && ['roar', 'chase', 'attack', 'stunned', 'chargeWind', 'charge', 'chargeEnd'].includes(monster.state),
    m2Level: onLevel2(MONSTER_POS.x) ? 2 : 1,
    hasBombArmed: bombState.t >= 0,
    cartX: cartState.x,
    cartZ: cartState.z,
    cartYaw: cartState.yaw,
    scareSeed: scareState.seed,
    scaresDone: scares.map((s, i) => (s.done || s.t >= 0 ? i : -1)).filter((i) => i >= 0),
    date: Date.now(),
  };
  for (const f of SAVED_FLAGS) data[f] = player[f];
  return data;
}

function writeSlot(n) {
  const data = makeSaveData();
  try {
    localStorage.setItem(slotKey(n), JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

function applySave(data) {
  resetPlayer();
  resetWorld();
  closeNote();
  stopVoice();
  introEl.classList.add('hidden');
  hud.style.visibility = '';
  canvas.style.filter = '';

  player.x = data.x;
  player.z = data.z;
  player.yaw = data.yaw;
  player.pitch = data.pitch;
  player.playTime = data.playTime || 0;
  player.health = typeof data.health === 'number' ? data.health : 100;
  player.ammo = data.ammo || 0;
  player.medkits = data.medkits || 0;
  player.searched = Array.isArray(data.searched) ? data.searched.slice() : [];
  player.ammoTaken = Array.isArray(data.ammoTaken) ? data.ammoTaken.map((v) => !!v) : [];
  for (const f of SAVED_FLAGS) player[f] = !!data[f];
  setObjective(data.objective);
  if (typeof data.scareSeed === 'number') layoutScares(data.scareSeed, Array.isArray(data.scaresDone) ? data.scaresDone : []);

  // махаме предметите, които вече са взети
  if (player.hasFlashlight) removeItem(flashlightItem);
  if (player.hasGenKey) removeItem(genKey);
  if (player.hasFuse || player.fuseInstalled) removeItem(fuseItem);

  initAudio();
  stopSiren();
  if (data.sirenLeft > 0) startSiren(data.sirenLeft);
  setPower(player.powerOn, true);

  (data.doors || []).forEach((open, i) => {
    if (doors[i]) {
      doors[i].isOpen = open;
      doors[i].swing = (data.swings && data.swings[i] === -1) ? -1 : 1;
      doors[i].angle = open ? Math.PI / 2 : 0;
      doors[i].pivot.rotation.y = doors[i].swing * doors[i].angle;
    }
  });
  (data.kicks || []).forEach((k, i) => {
    if (doors[i]) {
      doors[i].kicks = k;
      if (k >= 2) {
        const d = doors[i];
        // пада навътре (от коридора)
        breakDoor(d, d.wallsNorthSouth ? d.cellX - CELL : d.cellX, d.wallsNorthSouth ? d.cellZ : d.cellZ - CELL, true);
      }
    }
  });
  applyStage8State();
  resetPounce();
  applyInventoryState();
  applyPuzzleState();
  applyLabState(data);
  applyFurnaceState(data);
  // ако умреш след зареждане — почваш от този запис
  checkpoint = player.sawMonster ? data : null;
}

function newestSlot() {
  let best = null;
  for (let n = 1; n <= SLOT_COUNT; n++) {
    const s = readSlot(n);
    if (isValidSave(s) && (!best || s.date > best.data.date)) best = { n, data: s };
  }
  return best;
}

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return m + 'm ' + String(s).padStart(2, '0') + 's';
}

function formatDate(ms) {
  const d = new Date(ms);
  const pad = (v) => String(v).padStart(2, '0');
  return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear() +
    ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
}

function openSlots(mode) {
  document.getElementById('slotsTitle').textContent = mode === 'save' ? 'SAVE GAME' : 'LOAD GAME';
  const list = document.getElementById('slotList');
  list.innerHTML = '';

  for (let n = 1; n <= SLOT_COUNT; n++) {
    const data = readSlot(n);
    const valid = isValidSave(data);
    const btn = document.createElement('button');
    btn.className = 'slot';

    if (valid) {
      btn.innerHTML = 'Slot ' + n +
        '<small>' + formatDate(data.date) + ' · played ' + formatTime(data.playTime) + '</small>';
    } else if (data) {
      btn.innerHTML = 'Slot ' + n + '<small>— old version, can\'t load —</small>';
      if (mode === 'load') btn.disabled = true;
    } else {
      btn.innerHTML = 'Slot ' + n + '<small>— empty —</small>';
      if (mode === 'load') btn.disabled = true;
    }

    btn.onclick = () => {
      if (mode === 'save') {
        const doSave = () => {
          showToast(writeSlot(n) ? 'GAME SAVED' : 'SAVE FAILED');
          showScreen('pauseMenu');
        };
        if (data) {
          askConfirm('OVERWRITE SLOT ' + n + '?', 'The old save will be lost.', doSave, 'slotsMenu');
        } else {
          doSave();
        }
      } else {
        applySave(data);
        showToast('GAME LOADED');
        enterGame('playing');
      }
    };
    list.appendChild(btn);
  }
  showScreen('slotsMenu');
}

// =====================================================
//  НАСТРОЙКИ (екранът)
// =====================================================
const setVol = document.getElementById('setVol');
const setMusic = document.getElementById('setMusic');
const setSens = document.getElementById('setSens');
const setFov = document.getElementById('setFov');
const setBright = document.getElementById('setBright');
const setScale = document.getElementById('setScale');
const setInvert = document.getElementById('setInvert');
const setBob = document.getElementById('setBob');
const setSubs = document.getElementById('setSubs');
const setFps = document.getElementById('setFps');

function fillSettingsUI() {
  setVol.value = settings.volume;
  setMusic.value = settings.music;
  setSens.value = settings.sens;
  setFov.value = settings.fov;
  setBright.value = settings.bright;
  setScale.value = settings.scale;
  setInvert.checked = settings.invertY;
  setBob.checked = settings.headBob;
  setSubs.checked = settings.subtitles;
  setFps.checked = settings.showFps;
  updateSettingsLabels();
}

function updateSettingsLabels() {
  document.getElementById('valVol').textContent = Math.round(settings.volume * 100) + '%';
  document.getElementById('valMusic').textContent = Math.round(settings.music * 100) + '%';
  document.getElementById('valSens').textContent = Number(settings.sens).toFixed(1);
  document.getElementById('valFov').textContent = settings.fov + '°';
  document.getElementById('valBright').textContent = Math.round((settings.bright / 0.15) * 100) + '%';
  document.getElementById('valScale').textContent = Math.round(settings.scale * 100) + '%';
}

function applySettings() {
  setVolume(settings.volume);
  setMusicVolume(settings.music);
  setVoiceVolume(settings.volume);
  setSubtitles(settings.subtitles);
  camera.fov = settings.fov;
  resize();
  updateSettingsLabels();
  saveSettings();
}

setVol.oninput = () => { settings.volume = Number(setVol.value); applySettings(); };
setMusic.oninput = () => { settings.music = Number(setMusic.value); applySettings(); };
setSens.oninput = () => { settings.sens = Number(setSens.value); applySettings(); };
setFov.oninput = () => { settings.fov = Number(setFov.value); applySettings(); };
setBright.oninput = () => { settings.bright = Number(setBright.value); applySettings(); };
setScale.oninput = () => { settings.scale = Number(setScale.value); applySettings(); };
setInvert.onchange = () => { settings.invertY = setInvert.checked; applySettings(); };
setBob.onchange = () => { settings.headBob = setBob.checked; applySettings(); };
setSubs.onchange = () => { settings.subtitles = setSubs.checked; applySettings(); };
setFps.onchange = () => { settings.showFps = setFps.checked; applySettings(); };

document.getElementById('btnSettingsReset').onclick = () => {
  settings = { ...DEFAULT_SETTINGS };
  fillSettingsUI();
  applySettings();
};

document.getElementById('btnSettingsBack').onclick = () => showScreen(homeScreen());

function openSettings() {
  fillSettingsUI();
  showScreen('settingsMenu');
}

// =====================================================
//  БУТОНИ В МЕНЮТАТА
// =====================================================
const btnContinue = document.getElementById('btnContinue');

function refreshMainMenu() {
  btnContinue.classList.toggle('hidden', !newestSlot());
}

btnContinue.onclick = () => {
  const best = newestSlot();
  if (!best) return;
  applySave(best.data);
  enterGame('playing');
};

document.getElementById('btnNew').onclick = startNewGame;
document.getElementById('btnLoad').onclick = () => openSlots('load');
document.getElementById('btnSettings').onclick = openSettings;

document.getElementById('btnResume').onclick = requestLock;
document.getElementById('btnSave').onclick = () => {
  if (resumeState === 'intro' || genStartTimer > 0 || viewingCams || radioT >= 0 || stairsT >= 0 ||
      player.pinned || player.dead || hidden || levelMove.t >= 0 || safeUI.open || ['pounceWind', 'leap'].includes(monster.state) ||
      labScene.active || furnace.active || finalCall.t >= 0 || ending.active || genUI.open) { // (по време на сцена — не)
    showToast("CAN'T SAVE NOW");
    return;
  }
  openSlots('save');
};
document.getElementById('btnPauseLoad').onclick = () => openSlots('load');
document.getElementById('btnPauseSettings').onclick = openSettings;

document.getElementById('btnExit').onclick = () => {
  askConfirm('EXIT TO MENU?', 'Unsaved progress will be lost.', () => {
    goToMainMenu();
  }, 'pauseMenu');
};

// Връщане в главното меню (от паузата или след смърт)
function goToMainMenu() {
  {
    gameState = 'menu';
    stopSiren();
    stopVoice();
    stopAmbience();
    stopThreat();
    resetPlayer();
    resetWorld();
    closeNote();
    setObjective(null);
    introEl.classList.add('hidden');
    canvas.style.filter = '';
    refreshMainMenu();
    showScreen('mainMenu');
    resumeAudio();
    startMenuMusic();
  }
}

// ---------- Екранът "YOU DIED" ----------
document.getElementById('btnRetry').onclick = () => {
  if (checkpoint) {
    applySave(checkpoint);
    showToast('TRY AGAIN');
    enterGame('playing');
  } else {
    startNewGame();
  }
};
document.getElementById('btnDeathLoad').onclick = () => openSlots('load');
document.getElementById('btnDeathMenu').onclick = () => goToMainMenu();
document.getElementById('btnEndMenu').onclick = () => goToMainMenu();

document.getElementById('btnSlotsBack').onclick = () => showScreen(homeScreen());

window.addEventListener('keydown', (e) => {
  if (e.code !== 'Escape' || gameState === 'playing' || gameState === 'intro') return;
  if (currentScreen === 'slotsMenu' || currentScreen === 'settingsMenu') {
    showScreen(homeScreen());
  } else if (currentScreen === 'confirmMenu') {
    showScreen(confirmBack);
  }
});

// =====================================================
//  УПРАВЛЕНИЕ В ИГРАТА
// =====================================================
const keys = {};
let jumpPressed = false;
let lookTarget = null;

window.addEventListener('keydown', (e) => {
  keys[e.code] = true;

  if (gameState === 'intro' && e.code === 'Space') {
    e.preventDefault();
    finishIntro();
    return;
  }
  if (gameState !== 'playing') return;

  // чудовището е върху теб — натискай E!
  if (player.pinned) {
    if (e.code === 'KeyE' && !e.repeat) struggle();
    return;
  }
  if (player.dead) return;
  if (labScene.active || furnace.active || finalCall.t >= 0 || ending.active) return; // сцена — не можеш да правиш нищо

  // мини играта с генератора: E се държи (вижда се в updateGenUI), Q = излизаш
  if (genUI.open) {
    if (e.code === 'KeyQ' && !e.repeat) closeGenUI();
    return;
  }

  // сейфът: A / D = едно число, E = записваш числото, Q = излизаш
  if (safeUI.open) {
    if (!e.repeat && (e.code === 'KeyA' || e.code === 'ArrowLeft')) turnDial(1);
    if (!e.repeat && (e.code === 'KeyD' || e.code === 'ArrowRight')) turnDial(-1);
    if (e.code === 'KeyE' && !e.repeat) setSafeNumber();
    if (e.code === 'KeyQ' && !e.repeat) closeSafeUI();
    return;
  }

  // в шкафчето: E = мини играта или излизане
  if (hidden) {
    if (e.code === 'KeyE' && !e.repeat) {
      if (lg.active) lockerPress();
      else exitLocker();
    }
    return;
  }

  // докато гледаш камерите
  if (viewingCams) {
    if (e.repeat) return;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') switchCam(-1);
    if (e.code === 'KeyD' || e.code === 'ArrowRight') switchCam(1);
    if (e.code === 'KeyE') exitCams();
    return;
  }

  if (e.code === 'KeyE' && !e.repeat) {
    if (readingNote) {
      closeNote();
      playPaper(false);
    } else if (lookTarget && lookTarget.hold) {
      startHoldUse(lookTarget); // ровиш — задръж E
    } else if (lookTarget) {
      lookTarget.use();
    }
  }
  // M — картата на мазето (ако я имаш)
  if (e.code === 'KeyM' && !e.repeat && player.hasL2Map) {
    if (readingNote) {
      closeNote();
      playPaper(false);
    } else if (!player.pinned) {
      openMap(2);
      playPaper(true);
    }
  }
  if (e.code === 'Digit1' && !e.repeat) toggleGun();
  if (e.code === 'KeyH' && !e.repeat) useMedkit();
  if (e.code === 'KeyF' && !e.repeat && player.hasFlashlight) {
    player.flashOn = !player.flashOn;
    playFlashlight(player.flashOn);
  }
  if (e.code === 'Space') {
    e.preventDefault();
    if (!e.repeat) jumpPressed = true;
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
  if (e.code === 'KeyE') cancelHoldUse();
});

// ---------- ЗАДРЪЖ E (претърсване) ----------
// Пуснеш ли E или погледнеш встрани — спира. Звукът: ровене.
const holdRingEl = document.getElementById('holdRing');
// Времето се мери с истинския часовник — точно 2 секунди, дори при слаб FPS
const holdUse = { target: null, t: 0, soundT: 0, start: 0 };
function startHoldUse(target) {
  holdUse.target = target;
  holdUse.t = 0;
  holdUse.soundT = 0;
  holdUse.start = performance.now();
}
function cancelHoldUse() {
  holdUse.target = null;
  holdUse.t = 0;
  holdRingEl.classList.remove('on');
}
function updateHoldUse(dt) {
  if (!holdUse.target) return;
  if (!keys.KeyE || lookTarget !== holdUse.target || player.pinned || player.dead || hidden || readingNote ||
      gameState !== 'playing') {
    cancelHoldUse();
    return;
  }
  holdUse.t = (performance.now() - holdUse.start) / 1000;
  holdUse.soundT -= dt;
  if (holdUse.soundT <= 0) {
    holdUse.soundT = 0.7;
    playSearch();
    makeNoise(player.x, player.z, 4); // ровенето се чува съвсем отблизо
  }
  const k = Math.min(1, holdUse.t / holdUse.target.hold);
  holdRingEl.style.setProperty('--p', k.toFixed(3));
  holdRingEl.classList.add('on');
  if (k >= 1) {
    const t = holdUse.target;
    cancelHoldUse();
    t.use();
  }
}

// Понякога Chrome праща грешно ОГРОМНО движение на мишката — пропускаме го
let lastMouseSize = 0;
let ignoredLast = false;

document.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement !== canvas) return;
  if (gameState !== 'playing' || readingNote || viewingCams || player.pinned || player.dead || labScene.active ||
      furnace.active || finalCall.t >= 0 || ending.active) return;
  if (genUI.open) {
    // мишката мести курсора в мини играта
    genUI.cx = Math.max(10, Math.min(GEN_W - 10, genUI.cx + e.movementX * 0.9));
    genUI.cy = Math.max(10, Math.min(GEN_H - 10, genUI.cy + e.movementY * 0.9));
    return;
  }
  if (safeUI.open) return; // (мишката вече не върти шайбата — само A / D)

  if (skipNextMouseMove) {
    skipNextMouseMove = false;
    return;
  }

  const size = Math.abs(e.movementX) + Math.abs(e.movementY);
  if (size > 200 && size > lastMouseSize * 6 && !ignoredLast) {
    ignoredLast = true;
    return;
  }
  ignoredLast = false;
  lastMouseSize = size;

  const sens = BASE_MOUSE_SENS * settings.sens;
  player.yaw -= e.movementX * sens;
  player.pitch -= e.movementY * sens * (settings.invertY ? -1 : 1);
  player.pitch = Math.max(-1.4, Math.min(1.4, player.pitch));
  clampLockerLook();
});

// =====================================================
//  ОБНОВЯВАНЕ ВСЕКИ КАДЪР
// =====================================================
function updatePlayer(dt) {
  player.playTime += dt;

  const busy = readingNote || viewingCams || player.pinned || player.dead || !!hidden || levelMove.t >= 0 || safeUI.open ||
    labScene.active || furnace.active || finalCall.t >= 0 || genUI.open || ending.active; // не можеш да мърдаш
  // до или във вентилацията — Василев сам кляка и пълзи
  player.crawling = nearVent(player.x, player.z);
  if (player.crawling && isVentAt(player.x, player.z) && !player.saidVents) {
    player.saidVents = true;
    say(VOICE.vents);
  }
  let mx = 0;
  let mz = 0;
  if (!busy) {
    if (keys.KeyW) mz -= 1;
    if (keys.KeyS) mz += 1;
    if (keys.KeyA) mx -= 1;
    if (keys.KeyD) mx += 1;
  }

  const moving = mx !== 0 || mz !== 0;
  const pushing = cartState.pushing; // буташ количката — бавно, без тичане и клякане
  const crouching = ((keys.KeyC && !busy) || player.crawling) && !pushing;
  const running = (keys.ShiftLeft || keys.ShiftRight) && !crouching && !pushing;

  const targetEye = player.crawling ? CRAWL_EYE_H : crouching ? CROUCH_EYE_H : EYE_H;
  player.eye += (targetEye - player.eye) * Math.min(1, dt * 10);

  if (jumpPressed && player.onGround && !crouching && !busy && !pushing) {
    player.vy = JUMP_SPEED;
    player.onGround = false;
  }
  jumpPressed = false;

  const ground = groundAt(player.x, player.z); // подът — или пейката/сандъка, на който стоиш
  player.vy -= GRAVITY * dt;
  player.y += player.vy * dt;

  if (player.y <= ground) {
    if (!player.onGround && player.vy < -3) {
      landDip = Math.min(0.15, -player.vy * 0.025);
      playLand();
    }
    player.y = ground;
    player.vy = 0;
    player.onGround = true;
  } else if (player.y > ground + 0.05) {
    player.onGround = false; // слезе от ръба — падаш
  }

  if (moving) {
    const len = Math.hypot(mx, mz);
    mx /= len;
    mz /= len;

    let speed = WALK_SPEED;
    if (running) speed = RUN_SPEED;
    if (crouching) speed = CROUCH_SPEED;
    if (player.crawling) speed = CRAWL_SPEED;
    if (pushing) speed = 2.2;

    const sin = Math.sin(player.yaw);
    const cos = Math.cos(player.yaw);
    const dx = (mx * cos + mz * sin) * speed * dt;
    const dz = (-mx * sin + mz * cos) * speed * dt;

    // с количката: не може да мине през стени и мебели
    if (canStand(player.x + dx, player.z, player.y) && (!pushing || cartFits(player.x + dx, player.z, player.yaw))) player.x += dx;
    if (canStand(player.x, player.z + dz, player.y) && (!pushing || cartFits(player.x, player.z + dz, player.yaw))) player.z += dz;

    if (player.onGround) {
      bobTime += dt * (running ? 12 : crouching ? 5 : 8);
      const step = Math.floor(bobTime / Math.PI);
      if (step !== lastStep) {
        lastStep = step;
        const kind = running ? 'run' : crouching ? 'crouch' : 'walk';
        if (player.crawling) playCrawl();
        else if (inWater()) playSplash(kind);
        else playFootstep(kind);
      }
    }
  }

  updateCart(dt, moving);

  let targetBob = 0;
  if (moving && player.onGround && settings.headBob) {
    targetBob = running ? 1.4 : crouching ? 0.6 : 1;
  }
  bobAmount += (targetBob - bobAmount) * Math.min(1, dt * 8);
  landDip += (0 - landDip) * Math.min(1, dt * 8);

  camera.position.set(
    player.x + Math.cos(bobTime * 0.5) * 0.03 * bobAmount,
    player.y + player.eye + Math.sin(bobTime) * 0.045 * bobAmount - landDip,
    player.z
  );
  camera.rotation.set(player.pitch, player.yaw, 0);
}

// Неща в историята, които стават сами (когато влезеш някъде и т.н.)
function updateStory(dt) {
  // реплики "след малко"
  for (let i = laterQueue.length - 1; i >= 0; i--) {
    laterQueue[i].t -= dt;
    if (laterQueue[i].t <= 0 && !readingNote) {
      const item = laterQueue[i];
      laterQueue.splice(i, 1);
      item.fn();
    }
  }

  // влезе в кабинета за първи път
  if (!player.saidOffice &&
      player.x > OFFICE.x0 && player.x < OFFICE.x1 &&
      player.z > OFFICE.z0 && player.z < OFFICE.z1) {
    player.saidOffice = true;
    say(VOICE.enterOffice);
  }

  // командният център
  const inCommand = player.x > CMD.x0 && player.x < CMD.x1 && player.z > CMD.z0 && player.z < CMD.z1;
  if (inCommand && !player.saidCommand) {
    player.saidCommand = true;
    say(VOICE.enterCommand);
  }
  if (inCommand && player.objective === 'command') setObjective('cams');

  // слезе на етаж 2 за първи път
  if (!player.arrivedL2 && onLevel2(player.x) && levelMove.t < 0) {
    player.arrivedL2 = true;
    if (['goDown', 'survive', 'escape'].includes(player.objective)) setObjective('explore');
    sayLater(VOICE.arriveL2, 1.2);
  }
  // влезе в кабинета на Маринов
  if (!player.inMarinov && player.x > MAR.x0 && player.x < MAR.x1 && player.z > MAR.z0 && player.z < MAR.z1) {
    player.inMarinov = true;
    say(VOICE.marinovOffice);
    setObjective('searchOffice');
  }

  // лабораторията: стигнеш ли до бюрото с антидота — сцената
  if (!player.labSceneDone && player.readMarinov && !player.crawling && levelMove.t < 0 &&
      player.x > ANTI_STAND.x - 6 && player.x < ANTI_STAND.x + 3.5 &&
      player.z > ANTI_STAND.z - 0.3 && player.z < ANTI_STAND.z + 7) {
    startLabScene();
  }

  // радио стаята
  if (player.objective === 'radio' &&
      player.x > RADIO.x0 && player.x < RADIO.x1 && player.z > RADIO.z0 && player.z < RADIO.z1) {
    setObjective('call');
  }
}

// Към какво гледаш? (лъч от центъра на екрана)
const raycaster = new THREE.Raycaster();
const nearTargets = [];
const screenCenter = new THREE.Vector2(0, 0);

function updateLookTarget() {
  lookTarget = null;
  let text = '';
  if (labScene.active || furnace.active || finalCall.t >= 0 || genUI.open || ending.active) {
    promptEl.textContent = '';
    return;
  }
  // буташ количката — E прави това, което има смисъл тук
  if (cartState.pushing && !readingNote) {
    const c = cartContext();
    lookTarget = { use: c.use };
    promptEl.textContent = '[E] ' + c.prompt;
    return;
  }
  if (hidden) {
    promptEl.textContent = lg.active ? '' : '[E] Leave locker';
    return;
  }
  if (safeUI.open) {
    promptEl.textContent = '';
    return;
  }
  if (!readingNote && !viewingCams && !player.pinned && !player.dead) {
    raycaster.setFromCamera(screenCenter, camera);
    // ПО-БЪРЗО: проверяваме само нещата, които могат да се ползват и са близо,
    // а стените — по картата (вместо хиляди триъгълници всеки кадър)
    const o = raycaster.ray.origin;
    const dir = raycaster.ray.direction;
    let far = USE_DISTANCE;
    for (let t = 0.1; t < USE_DISTANCE; t += 0.1) {
      if (isWallAt(o.x + dir.x * t, o.z + dir.z * t)) {
        far = t;
        break;
      }
    }
    raycaster.far = far;
    nearTargets.length = 0;
    for (const obj of rayTargets) {
      if (!obj.userData.interact) continue;
      if (Math.abs(obj.position.x - player.x) > 6 || Math.abs(obj.position.z - player.z) > 6) continue;
      nearTargets.push(obj);
    }
    const hits = raycaster.intersectObjects(nearTargets, true);
    if (hits.length > 0) {
      let obj = hits[0].object;
      while (obj && !obj.userData.interact) obj = obj.parent;
      if (obj) {
        const p = obj.userData.interact.prompt();
        if (p) {
          lookTarget = obj.userData.interact;
          text = (lookTarget.hold ? '[HOLD E] ' : '[E] ') + p;
        }
      }
    }
    // нищо не гледаш — но гледаш през отворена врата? (за да я затвориш и отвън)
    if (!lookTarget) {
      const d = doorwayTarget(o, dir, Math.min(far, USE_DISTANCE));
      if (d && !doorBlocked(d)) {
        lookTarget = d.interact;
        text = '[E] Close door';
      }
    }
  }
  promptEl.textContent = text;
}

function updateDoors(dt) {
  for (const d of doors) {
    if (d.broken) {
      updateFallingDoor(d, dt);
      continue;
    }
    // счупената врата се отваря рязко и се удря в стената
    const target = d.broken ? 1.95 : d.isOpen ? Math.PI / 2 : 0;
    const speed = d.broken ? 9 : 2.5;
    d.angle += Math.sign(target - d.angle) * Math.min(Math.abs(target - d.angle), dt * speed);
    // след ритник вратата трепери
    let shake = 0;
    if (d.shake > 0) {
      d.shake -= dt;
      shake = Math.sin(d.shake * 70) * 0.03 * (d.shake / 0.35);
    }
    d.pivot.rotation.y = d.swing * d.angle + shake;
  }
}

// Генераторът: искри, "кашляне" при палене, бучене
function updateGenerator(dt) {
  const dist = Math.hypot(player.x - GEN_POS.x, player.z - GEN_POS.z);

  // искри, докато е повреден
  if ((!player.fuseInstalled || player.genSmashed) && dist < 14 && Math.random() < dt * (player.genSmashed ? 1.5 : 0.6)) {
    doSpark(Math.max(0, 1 - dist / 14));
  }
  if (sparkTime > 0) {
    sparkTime -= dt;
    sparkLight.intensity = Math.random() < 0.6 ? 6 : 1;
  } else {
    sparkLight.intensity = 0;
  }

  // пали се
  if (genStartTimer > 0) {
    genStartTimer -= dt;
    if (genStartTimer <= 0) {
      setPower(true, false);
      playPowerOn();
      showToast('POWER RESTORED');
      sayLater(VOICE.powerOn, 1.8);
      sayLater(VOICE.goCommand, 5.5);
      setObjective('command');
    }
  }

  // бученето е по-силно, когато си близо
  if (player.powerOn) {
    const level = Math.max(0, 1 - dist / 30);
    setGeneratorHumLevel(0.04 + level * level);
  }
}

// Капе вода в банята — чува се, когато си наблизо
function updateDrip(dt) {
  dripTimer -= dt;
  if (dripTimer > 0) return;
  dripTimer = 0.6 + Math.random() * 1.4;
  // най-близкото място, където капе
  let best = DRIPS[0];
  for (const d of DRIPS) {
    if (Math.hypot(d.x - player.x, d.z - player.z) < Math.hypot(best.x - player.x, best.z - player.z)) best = d;
  }
  const dx = best.x - player.x;
  const dz = best.z - player.z;
  const dist = Math.hypot(dx, dz);
  if (dist > 20) return;
  // наляво или надясно спрямо накъдето гледаш
  const right = { x: Math.cos(player.yaw), z: -Math.sin(player.yaw) };
  const pan = Math.max(-1, Math.min(1, (dx * right.x + dz * right.z) / Math.max(1, dist)));
  const vol = (1 - dist / 20) ** 2;
  playDrip(vol, pan * 0.8);
}

// В главното меню камерата гледа по кръговия коридор
function updateMenuCamera(time) {
  camera.position.set(35 * CELL, EYE_H, 10 * CELL);
  camera.rotation.set(Math.sin(time * 0.13) * 0.05, Math.PI / 2 + Math.sin(time * 0.1) * 0.25, 0);
}

function updateFlashlight(dt) {
  let on;
  if (gameState === 'menu') on = true;
  else if (gameState === 'intro' || viewingCams || hidden) on = false;
  else on = player.hasFlashlight && player.flashOn;

  if (!on) {
    flashlight.intensity = 0;
    return;
  }
  if (flickerTime <= 0 && Math.random() < 0.002) {
    flickerTime = 0.2 + Math.random() * 0.4;
  }
  if (flickerTime > 0) {
    flickerTime -= dt;
    flashlight.intensity = Math.random() < 0.5 ? 0 : FLASH_POWER * 0.3;
  } else {
    flashlight.intensity = FLASH_POWER;
  }
}

function updateLights(time, dt) {
  // Има ли ток в момента? (докато се пали — лампите премигват)
  let lit = player.powerOn;
  if (lit && powerFlicker > 0) {
    powerFlicker -= dt;
    lit = Math.random() < 0.45;
  }

  for (const l of powerLights) l.intensity = lit ? POWER_LIGHT : 0;
  panelMat.color.setHex(lit ? 0xe8f0ff : 0x1a1a1a);
  // етаж 2 светва, когато поправиш генератора (преди това кабелите долу не работят)
  const litL2 = lit && player.genRepaired;
  for (const l of powerLightsL2) l.intensity = litL2 ? POWER_LIGHT * 0.8 : 0;
  panelMatL2.color.setHex(litL2 ? 0xe8f0ff : 0x1a1a1a);
  const onL2 = onLevel2(player.x) && gameState !== 'menu';
  ambient.intensity = settings.bright + (lit && (!onL2 || litL2) ? POWER_AMBIENT : 0);
  scene.fog.far = onL2 ? (litL2 ? 22 : 18) : 24; // в мазето се вижда по-малко
  walls.visible = !onL2;          // рисуваме само стените на етажа, където си
  wallsL2.visible = onL2;
  if (viewingCams) ambient.intensity += 0.35; // камерите виждат и на тъмно
  if (hidden) ambient.intensity += 0.22;      // от шкафчето очите ти са свикнали с тъмното

  // екраните в командния център
  screenMat.color.setHex(lit ? 0xffffff : 0x111111);
  if (lit) {
    noiseTimer -= dt;
    if (noiseTimer <= 0 && Math.hypot(player.x - CMD_CX, player.z - (CMD.z0 + CMD.z1) / 2) < 45) {
      noiseTimer = 0.08;
      drawScreenNoise();
    }
  }

  // лампите в мазето и килиите (на камерите) премигват
  for (const l of setLights) {
    if (l.flicker <= 0 && Math.random() < dt * 0.5) l.flicker = 0.1 + Math.random() * 0.4;
    if (l.flicker > 0) {
      l.flicker -= dt;
      l.light.intensity = Math.random() < 0.5 ? l.power * 0.2 : l.power;
    } else {
      l.light.intensity = l.power;
    }
  }

  // червените аварийни лампи угасват, когато има ток
  updateL2Lights(time, dt);
  for (const e of emergencyLights) {
    if (player.powerOn && (!e.l2 || player.genRepaired)) {
      e.light.intensity = 0;
      e.lampMat.color.setRGB(0.15, 0.03, 0.03);
    } else {
      const pulse = Math.max(0, Math.sin(time * 2.5 + e.phase));
      e.light.intensity = 0.8 + pulse * 5;
      e.lampMat.color.setRGB(0.3 + pulse * 0.7, 0.05 + pulse * 0.15, 0.05);
    }
  }

  // повредената лампа в банята — премига на пресекулки (само с ток)
  for (const b of brokenLights) {
    if (!lit) {
      b.light.intensity = 0;
      continue;
    }
    b.timer -= dt;
    if (b.timer <= 0) {
      b.on = !b.on;
      b.timer = b.on ? 0.03 + Math.random() * 0.12 : 0.1 + Math.random() * 1.6;
    }
    b.light.intensity = b.on ? b.power : 0;
  }

  for (const l of deskLamps) {
    if (l.flicker <= 0 && Math.random() < 0.005) l.flicker = 0.1 + Math.random() * 0.5;
    if (l.flicker > 0) {
      l.flicker -= dt;
      const on = Math.random() < 0.4;
      l.light.intensity = on ? l.power * 0.7 : 0.05;
      l.bulbMat.color.setHex(on ? 0xffc070 : 0x3a2a18);
    } else {
      l.light.intensity = l.power;
      l.bulbMat.color.setHex(0xffc070);
    }
  }
}

// =====================================================
//  ГЛАВЕН ЦИКЪЛ
// =====================================================
const clock = new THREE.Clock();

function loop() {
  requestAnimationFrame(loop);

  const dt = Math.min(clock.getDelta(), 0.05);
  const time = clock.elapsedTime;

  if (gameState === 'playing') {
    updateLabScene(dt, time); // сцената в лабораторията (мести те преди камерата)
    updateFurnace(dt, time);  // капанът с пещта
    syncFurnaceDoorSolid();
    updateFinalCall(dt);      // обаждането по радиото накрая
    updatePlayer(dt);
    updateLookTarget();
    updateHoldUse(dt);
    updateStory(dt);
    updateGenerator(dt);
    updateDrip(dt);
    updateSiren(dt);
    updateRadio(dt);
    updateStairsEvent(dt);
    updateScares(dt, time);   // jumpscare-ите
    updateMonster(dt, time);
    if (viewingCams) updateCams(dt, time);
    updateFear(dt);
    if (player.pinned) updatePinCamera(dt);
    updateDeath(dt, time);
    updateLockerGame(dt);
    updateLockerCamera();
    updateKickLeg(dt);
    updateLevelMove(dt);
    updateGun(dt);
    updateSafe(dt);
    updateBomb(dt);
    updateGasValve(dt);
    updateGenUI(dt);
    updateHurt(dt);
  } else if (gameState === 'intro') {
    updateIntro(dt);
    updateSiren(dt);
  } else if (gameState === 'menu') {
    updateMenuCamera(time);
    updateMenuMusic();
  }
  updateDoors(dt);
  updateFlashlight(dt);
  updateLights(time, dt);

  if (gameState === 'playing') updateEnding(dt, time);
  updateFps(dt);
  updateLightPool(viewingCams ? SEC_CAMS[camIndex].cam.position : camera.position);

  if (viewingCams && gameState === 'playing' || viewingCams && gameState === 'paused') {
    const c = SEC_CAMS[camIndex].cam;
    if (c.aspect !== camera.aspect) {
      c.aspect = camera.aspect;
      c.updateProjectionMatrix();
    }
    renderer.render(scene, c);
  } else {
    renderer.render(scene, camera);
  }
}

// =====================================================
//  СЛЕПВАНЕ НА МЕБЕЛИТЕ — за бързина
//  Всички неподвижни парченца с един и същи материал (в една
//  част от картата) стават едно голямо парче. Изглежда същото,
//  но видеокартата рисува стотици неща вместо хиляди.
// =====================================================
function mergeStatic() {
  scene.updateMatrixWorld(true);
  // тези неща се движат или с тях се прави нещо — не ги пипаме
  const keep = new Set();
  const roots = [monster.group, camMonster.group, stairsTrail, m2.group, fpSyr, m1Puddle, cart, bombObj.group, rubbleAfter,
    outdoor.group, ...scares.map((sc) => sc.m.group), ...allItems];
  scene.traverse((o) => {
    if (o.userData.interact || o.userData.dynamic) roots.push(o);
  });
  for (const r of roots) r.traverse((o) => keep.add(o));

  const CHUNK = 24; // метра — една "част" от картата
  const buckets = new Map();
  const tmp = new THREE.Vector3();
  scene.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || keep.has(o)) return;
    if (Array.isArray(o.material) || o.material.transparent) return;
    const g = o.geometry;
    if (!g.attributes.position || !g.attributes.normal || !g.attributes.uv) return;
    let visible = true;
    o.traverseAncestors((a) => { if (!a.visible) visible = false; });
    if (!visible || !o.visible) return;
    o.getWorldPosition(tmp);
    const key = o.material.uuid + '|' + Math.floor(tmp.x / CHUNK) + '|' + Math.floor(tmp.z / CHUNK);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(o);
  });

  const v = new THREE.Vector3();
  const nm = new THREE.Matrix3();
  let before = 0;
  let after = 0;
  for (const list of buckets.values()) {
    before += list.length;
    if (list.length < 2) {
      after++;
      continue;
    }
    let vc = 0;
    let ic = 0;
    for (const m of list) {
      const g = m.geometry;
      vc += g.attributes.position.count;
      ic += g.index ? g.index.count : g.attributes.position.count;
    }
    const pos = new Float32Array(vc * 3);
    const nor = new Float32Array(vc * 3);
    const uv = new Float32Array(vc * 2);
    const idx = new Uint32Array(ic);
    let vo = 0;
    let io = 0;
    for (const m of list) {
      const g = m.geometry;
      const pa = g.attributes.position;
      const na = g.attributes.normal;
      const ua = g.attributes.uv;
      nm.getNormalMatrix(m.matrixWorld);
      for (let i = 0; i < pa.count; i++) {
        v.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld);
        pos[(vo + i) * 3] = v.x;
        pos[(vo + i) * 3 + 1] = v.y;
        pos[(vo + i) * 3 + 2] = v.z;
        v.fromBufferAttribute(na, i).applyMatrix3(nm).normalize();
        nor[(vo + i) * 3] = v.x;
        nor[(vo + i) * 3 + 1] = v.y;
        nor[(vo + i) * 3 + 2] = v.z;
        uv[(vo + i) * 2] = ua.getX(i);
        uv[(vo + i) * 2 + 1] = ua.getY(i);
      }
      if (g.index) {
        for (let k = 0; k < g.index.count; k++) idx[io++] = g.index.getX(k) + vo;
      } else {
        for (let k = 0; k < pa.count; k++) idx[io++] = k + vo;
      }
      vo += pa.count;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.computeBoundingSphere();
    const merged = new THREE.Mesh(geo, list[0].material);
    scene.add(merged);
    rayTargets.push(merged); // да спира погледа (не можеш да "ползваш" през мебел)
    for (const m of list) m.parent.remove(m);
    after++;
  }
  console.log('OBJECT 0: merged ' + before + ' meshes into ' + after);
}

// ---------- БРОЯЧ НА КАДРИТЕ (FPS) ----------
const fpsEl = document.getElementById('fps');
let fpsFrames = 0;
let fpsTime = 0;
function updateFps(dt) {
  fpsEl.classList.toggle('hidden', !settings.showFps);
  if (!settings.showFps) return;
  fpsFrames++;
  fpsTime += dt;
  if (fpsTime >= 0.5) {
    fpsEl.textContent = Math.round(fpsFrames / fpsTime) + ' FPS';
    fpsFrames = 0;
    fpsTime = 0;
  }
}

// ---------- НАЧАЛЕН ЕКРАН "CLICK ANYWHERE" ----------
document.getElementById('splash').addEventListener('click', () => {
  initAudio();
  startMenuMusic();
  refreshMainMenu();
  showScreen('mainMenu');
});

// Старт
computeSolidHeights(); // (преди сливането — тогава моделите още са отделни)
worldReady = true;
findScareSpots();
resetScares();
try {
  mergeStatic();
} catch (err) {
  console.warn('OBJECT 0: merge skipped', err);
}
refreshMainMenu();
showScreen('splash');
document.getElementById('loading').classList.add('hidden');
window.gameReady = true;
loop();