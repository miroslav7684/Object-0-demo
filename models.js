// =====================================================
//  OBJECT 0 — models.js
//  Текстури и 3D модели (легла, шкафчета, бюра...)
//  Всичко е направено от прости кутии и цилиндри.
// =====================================================

import * as THREE from 'three';

// ---------- ТЕКСТУРИ ----------
// Рисуваме малка картинка с код и я правим на текстура
export function makeTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter; // остри пиксели (ретро)
  tex.minFilter = THREE.NearestFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Добавя "шум" — прави текстурата да изглежда мръсна и стара
export function addNoise(g, w, h, amount) {
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * amount;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
}

function lambert(tex) {
  return new THREE.MeshLambertMaterial({ map: tex });
}

// Тъмен метал (рамки на легла, крака на бюра)
const metalMat = lambert(makeTexture(16, 16, (g, w, h) => {
  g.fillStyle = '#44484a';
  g.fillRect(0, 0, w, h);
  addNoise(g, w, h, 25);
}));

// Военно одеяло — маслинено зелено с ивица
const blanketMat = lambert(makeTexture(32, 32, (g, w, h) => {
  g.fillStyle = '#4a5232';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#3a4026';
  g.fillRect(0, 4, w, 2);
  g.fillRect(0, h - 6, w, 2);
  addNoise(g, w, h, 30);
}));

// Матрак / възглавница — мръсно бяло
const clothMat = lambert(makeTexture(16, 16, (g, w, h) => {
  g.fillStyle = '#9c978a';
  g.fillRect(0, 0, w, h);
  addNoise(g, w, h, 20);
}));

// Шкафче — зелен метал с отвори за въздух и дръжка
const lockerMat = lambert(makeTexture(32, 64, (g, w, h) => {
  g.fillStyle = '#4d5a48';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#2c332a';
  for (let i = 0; i < 5; i++) g.fillRect(8, 6 + i * 3, 16, 1); // отвори горе
  for (let i = 0; i < 5; i++) g.fillRect(8, h - 20 + i * 3, 16, 1); // отвори долу
  g.fillRect(0, 0, 1, h);
  g.fillRect(w - 1, 0, 1, h);
  g.fillStyle = '#888';
  g.fillRect(24, 30, 2, 6); // дръжка
  g.fillStyle = '#ddd';
  g.fillRect(10, 24, 10, 4); // етикет с име
  addNoise(g, w, h, 25);
}));

// Сандъче в края на леглото
const footlockerMat = lambert(makeTexture(32, 16, (g, w, h) => {
  g.fillStyle = '#3f4a30';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#6b6b60';
  g.fillRect(0, 0, w, 2);
  g.fillRect(0, h - 2, w, 2);
  g.fillRect(14, 4, 4, 4); // ключалка
  addNoise(g, w, h, 25);
}));

// Дърво за бюрата
const woodMat = lambert(makeTexture(32, 32, (g, w, h) => {
  g.fillStyle = '#5a4630';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#4a3824';
  for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 1);
  addNoise(g, w, h, 25);
}));

// Метална врата — тъмнозелена с нитове и малко прозорче
export const doorMat = lambert(makeTexture(32, 48, (g, w, h) => {
  g.fillStyle = '#3d4a40';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#2a332c';
  g.fillRect(2, 2, w - 4, 1);
  g.fillRect(2, h - 3, w - 4, 1);
  g.fillRect(2, 2, 1, h - 4);
  g.fillRect(w - 3, 2, 1, h - 4);
  g.fillStyle = '#0b0d0c';
  g.fillRect(11, 8, 10, 8); // прозорче
  // (дръжката вече е истинско 3D парче — makeDoorHandles; ако е нарисувана тук,
  //  от другата страна на вратата излиза огледално — до пантите)
  g.fillStyle = '#5a6a5c';
  for (let i = 0; i < 6; i++) {
    g.fillRect(4, 5 + i * 7, 1, 1); // нитове
    g.fillRect(w - 5, 5 + i * 7, 1, 1);
  }
  addNoise(g, w, h, 20);
}));

// Дръжки на вратата — от двете страни, винаги на свободния ръб (далеч от пантите).
// Една обща геометрия за всички врати → по 1 draw call на врата.
// Координатите са в пространството на крилото: дебелина по X, височина по Y, ширина по Z;
// свободният ръб е при +Z.
const handleMat = new THREE.MeshLambertMaterial({ color: 0x9b9b90 });
let handleGeo = null;
export function makeDoorHandles(doorW, doorH) {
  if (!handleGeo) {
    const parts = [];
    const add = (w, h, d, x, y, z) => {
      const m = new THREE.Matrix4().makeTranslation(x, y, z);
      parts.push([new THREE.BoxGeometry(w, h, d), m]);
    };
    const zc = doorW / 2 - 0.17;   // 17 см от ръба
    const yc = 1.02 - doorH / 2;   // на 1 м от пода
    for (const sx of [-1, 1]) {
      add(0.014, 0.24, 0.065, sx * 0.057, yc + 0.03, zc);        // планка
      add(0.05, 0.036, 0.036, sx * 0.085, yc, zc);               // шийка
      add(0.026, 0.03, 0.15, sx * 0.104, yc, zc - 0.06);         // лост (сочи към пантите)
      add(0.012, 0.03, 0.012, sx * 0.062, yc - 0.075, zc);       // ключалка
    }
    handleGeo = mergeGeometryList(parts);
  }
  return new THREE.Mesh(handleGeo, handleMat);
}

// Писмо — бяла хартия с редове
const paperMat = new THREE.MeshLambertMaterial({
  map: makeTexture(32, 44, (g, w, h) => {
    g.fillStyle = '#d8d2c0';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#55524a';
    for (let y = 5; y < h - 4; y += 3) {
      g.fillRect(3, y, 10 + Math.random() * 16, 1);
    }
    addNoise(g, w, h, 15);
  }),
});

// Малка помощна функция — кутия на точно място
function box(w, h, d, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
}

// ---------- МОДЕЛИ ----------
// Всеки модел връща група (Group), която после слагаме в света.

// Легло 1 x 2 метра. Главата е към -Z (rotation завърта цялото легло).
// messy = true -> одеялото е отметнато (нашето легло)
export function makeBed(messy = false) {
  const g = new THREE.Group();
  // крака
  for (const [x, z] of [[-0.47, -0.97], [0.47, -0.97], [-0.47, 0.97], [0.47, 0.97]]) {
    g.add(box(0.05, 0.42, 0.05, metalMat, x, 0.21, z));
  }
  g.add(box(1.0, 0.06, 2.0, metalMat, 0, 0.42, 0));        // рамка
  g.add(box(1.0, 0.5, 0.05, metalMat, 0, 0.65, -1.0));     // табла при главата
  g.add(box(1.0, 0.25, 0.05, metalMat, 0, 0.55, 1.0));     // табла при краката
  g.add(box(0.94, 0.14, 1.9, clothMat, 0, 0.52, 0));       // матрак
  g.add(box(0.6, 0.1, 0.32, clothMat, 0, 0.64, -0.72));    // възглавница
  if (messy) {
    const b = box(0.96, 0.05, 1.1, blanketMat, 0.12, 0.62, 0.5);
    b.rotation.z = -0.12;
    b.rotation.y = 0.15;
    g.add(b);
  } else {
    g.add(box(0.98, 0.06, 1.5, blanketMat, 0, 0.62, 0.2));  // оправено одеяло
  }
  return g;
}

// Шкафче (високо)
export function makeLocker() {
  // Гледа към +Z (там е вратичката). Може да се скриеш вътре.
  const g = new THREE.Group();
  g.add(box(0.8, 2.0, 0.5, lockerMat, 0, 1.0, 0));
  const slitMat = new THREE.MeshBasicMaterial({ color: 0x050505 });
  // процепите горе на вратичката (през тях гледаш, когато си вътре)
  for (let i = 0; i < 5; i++) {
    g.add(box(0.42, 0.025, 0.01, slitMat, 0, 1.55 + i * 0.06, 0.252));
  }
  // процепи долу
  for (let i = 0; i < 3; i++) {
    g.add(box(0.42, 0.025, 0.01, slitMat, 0, 0.25 + i * 0.06, 0.252));
  }
  g.add(box(0.03, 0.14, 0.03, metalMat, 0.3, 1.05, 0.265));   // дръжката
  g.add(box(0.005, 1.96, 0.01, slitMat, -0.395, 1.0, 0.252)); // ръбът на вратичката
  return g;
}

// Сандъче
export function makeFootlocker() {
  const g = new THREE.Group();
  g.add(box(0.8, 0.4, 0.45, footlockerMat, 0, 0.2, 0));
  return g;
}

// Бюро 1.4 x 0.8
export function makeDesk() {
  const g = new THREE.Group();
  g.add(box(1.4, 0.05, 0.8, woodMat, 0, 0.76, 0));
  for (const [x, z] of [[-0.65, -0.35], [0.65, -0.35], [-0.65, 0.35], [0.65, 0.35]]) {
    g.add(box(0.05, 0.74, 0.05, metalMat, x, 0.37, z));
  }
  g.add(box(0.45, 0.2, 0.7, woodMat, 0.45, 0.63, 0)); // чекмедже
  return g;
}

// Стол
export function makeChair() {
  const g = new THREE.Group();
  g.add(box(0.45, 0.05, 0.45, woodMat, 0, 0.45, 0));
  g.add(box(0.45, 0.45, 0.04, woodMat, 0, 0.7, -0.21));
  for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) {
    g.add(box(0.04, 0.45, 0.04, metalMat, x, 0.22, z));
  }
  return g;
}

// Фенерче (лежи настрани)
export function makeFlashlightModel() {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshLambertMaterial({ color: 0x1c1c1c });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.2, 10), bodyMat);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.028, 0.06, 10), bodyMat);
  head.position.y = 0.12;
  const lens = new THREE.Mesh(
    new THREE.CircleGeometry(0.036, 10),
    new THREE.MeshBasicMaterial({ color: 0x8a8670 })
  );
  lens.position.y = 0.151;
  lens.rotation.x = -Math.PI / 2;
  g.add(body, head, lens);
  g.rotation.z = Math.PI / 2; // лежи на бюрото
  return g;
}

// Писмо (лист хартия, лежи на бюрото)
export function makeLetter() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.29), paperMat);
  m.rotation.x = -Math.PI / 2;
  return m;
}

// Настолна лампа. Връща групата и материала на крушката (за премигване).
export function makeDeskLamp() {
  const g = new THREE.Group();
  g.add(box(0.14, 0.02, 0.14, metalMat, 0, 0.01, 0));
  g.add(box(0.02, 0.3, 0.02, metalMat, 0, 0.16, 0));
  const shadeMat = new THREE.MeshLambertMaterial({ color: 0x3a4a3a, side: THREE.DoubleSide });
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.12, 10, 1, true), shadeMat);
  shade.position.set(0, 0.32, 0.04);
  shade.rotation.x = 0.5;
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffc070 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), bulbMat);
  bulb.position.set(0, 0.29, 0.06);
  g.add(shade, bulb);
  return { group: g, bulbMat };
}

// ---------- МЕБЕЛИ ЗА КАБИНЕТА ----------

// Сив метал (шкафове за документи, сейф)
const greyMetalMat = lambert(makeTexture(32, 32, (g, w, h) => {
  g.fillStyle = '#5b5f5c';
  g.fillRect(0, 0, w, h);
  addNoise(g, w, h, 22);
}));

// Шкаф за документи с 4 чекмеджета (0.5 x 1.3 x 0.6). Предната страна гледа към +Z.
const cabinetFrontMat = lambert(makeTexture(16, 32, (g, w, h) => {
  g.fillStyle = '#5b5f5c';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#3a3d3b';
  for (let i = 1; i < 4; i++) g.fillRect(0, i * 8, w, 1); // процепи между чекмеджетата
  g.fillStyle = '#a8a89c';
  for (let i = 0; i < 4; i++) g.fillRect(6, i * 8 + 3, 4, 1); // дръжки
  addNoise(g, w, h, 20);
}));

export function makeFilingCabinet() {
  const g = new THREE.Group();
  const mats = [greyMetalMat, greyMetalMat, greyMetalMat, greyMetalMat, cabinetFrontMat, greyMetalMat];
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.3, 0.6), mats);
  m.position.y = 0.65;
  g.add(m);
  return g;
}

// Метален рафт с кутии и папки (1.2 x 2 x 0.4)
const boxMat = lambert(makeTexture(16, 16, (g, w, h) => {
  g.fillStyle = '#7a6448';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#5a4832';
  g.fillRect(0, 7, w, 2);
  addNoise(g, w, h, 25);
}));

export function makeShelf() {
  const g = new THREE.Group();
  for (const [x, z] of [[-0.58, -0.18], [0.58, -0.18], [-0.58, 0.18], [0.58, 0.18]]) {
    g.add(box(0.04, 2.0, 0.04, metalMat, x, 1.0, z));
  }
  for (const y of [0.1, 0.7, 1.3, 1.9]) {
    g.add(box(1.2, 0.03, 0.4, metalMat, 0, y, 0));
  }
  // кутии и папки на рафтовете
  for (const y of [0.1, 0.7, 1.3]) {
    let x = -0.5;
    while (x < 0.45) {
      const w = 0.15 + Math.random() * 0.25;
      if (Math.random() < 0.75) {
        const hgt = 0.2 + Math.random() * 0.25;
        g.add(box(w - 0.02, hgt, 0.3, boxMat, x + w / 2, y + 0.015 + hgt / 2, 0));
      }
      x += w;
    }
  }
  return g;
}

// Сейф (0.7 x 0.8 x 0.6) с кръгла ключалка. Предната страна гледа към +Z.
export function makeSafe() {
  const g = new THREE.Group();
  const safeMat = new THREE.MeshLambertMaterial({ color: 0x2a2e2c });
  // кутията е куха отпред (стени по 5 см), вътре е тъмно и има рафтче
  g.add(box(0.7, 0.8, 0.05, safeMat, 0, 0.4, -0.275));   // гръб
  g.add(box(0.05, 0.8, 0.6, safeMat, -0.325, 0.4, 0));   // ляво
  g.add(box(0.05, 0.8, 0.6, safeMat, 0.325, 0.4, 0));    // дясно
  g.add(box(0.7, 0.05, 0.6, safeMat, 0, 0.775, 0));      // горе
  g.add(box(0.7, 0.05, 0.6, safeMat, 0, 0.025, 0));      // долу
  g.add(box(0.6, 0.7, 0.01, new THREE.MeshBasicMaterial({ color: 0x0c0c0b }), 0, 0.4, -0.245)); // тъмно вътре
  g.add(box(0.6, 0.02, 0.5, safeMat, 0, 0.39, 0.0));    // рафтче
  // вратичката — върти се около лявата си страна
  const door = new THREE.Group();
  door.position.set(-0.34, 0, 0.31);
  door.add(box(0.68, 0.76, 0.04, safeMat, 0.34, 0.4, 0.0));
  const dial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.07, 0.03, 16),
    new THREE.MeshLambertMaterial({ color: 0x9a9a8c })
  );
  dial.rotation.x = Math.PI / 2;
  dial.position.set(0.24, 0.42, 0.03);
  door.add(dial);
  door.add(box(0.03, 0.18, 0.03, greyMetalMat, 0.52, 0.42, 0.035)); // дръжка
  g.add(door);
  g.userData.door = door;
  return g;
}

// Разпилян лист хартия на пода
export function makeLoosePaper() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.29), paperMat);
  m.rotation.x = -Math.PI / 2;
  m.rotation.z = Math.random() * Math.PI * 2;
  return m;
}

// ---------- ТАБЕЛИ ----------
// Табела с текст. lines = масив от редове. width = ширина в метри.
// Предната страна гледа към +Z.
export function makeSign(lines, width = 1.6) {
  const cw = 512;
  const lineH = 64;
  const ch = lines.length * lineH + 24;
  const c = document.createElement('canvas');
  c.width = cw;
  c.height = ch;
  const g = c.getContext('2d');

  // тъмнозелен метал с бял надпис (военен стил)
  g.fillStyle = '#2e3a2c';
  g.fillRect(0, 0, cw, ch);
  g.strokeStyle = '#c9c5b0';
  g.lineWidth = 6;
  g.strokeRect(8, 8, cw - 16, ch - 16);
  g.fillStyle = '#e6e2cc';
  g.font = 'bold 38px "Arial Black", Arial, sans-serif';
  g.textBaseline = 'middle';
  lines.forEach((text, i) => {
    g.fillText(text, 28, 12 + lineH * i + lineH / 2);
  });
  // ръжда и мръсотия
  for (let i = 0; i < 25; i++) {
    g.fillStyle = `rgba(${90 + Math.random() * 40}, ${50 + Math.random() * 20}, 20, ${0.15 + Math.random() * 0.25})`;
    g.fillRect(Math.random() * cw, Math.random() * ch, 3 + Math.random() * 20, 2 + Math.random() * 10);
  }
  addNoise(g, cw, ch, 25);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const height = width * (ch / cw);
  return new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshLambertMaterial({ map: tex })
  );
}

// ---------- ПРЕДМЕТИ ЗА ГЕНЕРАТОРА ----------

// Ключ, закачен на кукичка, с хартиено етикетче "GEN". Предната страна гледа към +Z.
export function makeKeyOnHook() {
  // Голям ключ с червена табелка "GEN" — да се вижда отдалече
  const g = new THREE.Group();
  const brass = new THREE.MeshLambertMaterial({ color: 0xd8a83c, emissive: 0x2a1c04 });
  g.add(box(0.05, 0.05, 0.1, metalMat, 0, 0.12, 0.05));            // кукичката
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.013, 8, 16), brass);
  ring.position.set(0, 0.05, 0.1);
  g.add(ring);
  g.add(box(0.03, 0.2, 0.014, brass, 0, -0.1, 0.1));               // тялото на ключа
  g.add(box(0.055, 0.025, 0.014, brass, 0.025, -0.17, 0.1));       // зъбчетата
  g.add(box(0.04, 0.02, 0.014, brass, 0.02, -0.12, 0.1));
  // табелката
  const tag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.16, 0.09),
    new THREE.MeshLambertMaterial({
      emissive: 0x220000,
      map: makeTexture(64, 36, (c, w, h) => {
        c.fillStyle = '#b8241a';
        c.fillRect(0, 0, w, h);
        c.strokeStyle = '#f0e6c8';
        c.lineWidth = 3;
        c.strokeRect(2, 2, w - 4, h - 4);
        c.fillStyle = '#f0e6c8';
        c.font = 'bold 22px Arial';
        c.fillText('GEN', 9, 27);
      }),
    })
  );
  tag.position.set(0.11, 0.0, 0.108);
  tag.rotation.z = -0.35;
  g.add(tag);
  return g;
}

// Голям индустриален бушон (лежи на масата)
export function makeFuse() {
  const g = new THREE.Group();
  const ceramic = new THREE.MeshLambertMaterial({ color: 0xd8d2c0 });
  const copper = new THREE.MeshLambertMaterial({ color: 0xb87333 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 10), ceramic);
  const cap1 = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.025, 10), copper);
  const cap2 = cap1.clone();
  cap1.position.y = 0.075;
  cap2.position.y = -0.075;
  g.add(body, cap1, cap2);
  g.rotation.z = Math.PI / 2;
  return g;
}

// Дизелов генератор. Предната страна (с таблото) гледа към -Z.
// Връща групата и неща, които трябват на играта (лампичката на таблото).
const generatorMat = lambert(makeTexture(32, 32, (g, w, h) => {
  g.fillStyle = '#4a5a3a';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#3a4630';
  for (let y = 4; y < h; y += 6) g.fillRect(0, y, w, 1);
  g.fillStyle = '#c9a227';
  g.fillRect(2, 2, 8, 3); // жълто предупреждение
  addNoise(g, w, h, 28);
}));

const panelMat = lambert(makeTexture(32, 32, (g, w, h) => {
  g.fillStyle = '#2a2e2c';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#d8d2c0';
  g.fillRect(4, 4, 8, 6);   // уред
  g.fillRect(16, 4, 8, 6);  // уред
  g.fillStyle = '#111';
  g.fillRect(6, 14, 20, 12); // кутия за бушони
  g.fillStyle = '#b87333';
  g.fillRect(9, 18, 14, 4);  // мястото на бушона
  addNoise(g, w, h, 20);
}));

export function makeGenerator() {
  const g = new THREE.Group();
  // основата
  g.add(box(3.4, 0.2, 1.6, metalMat, 0, 0.1, 0));
  // двигателят
  g.add(box(2.2, 1.2, 1.3, generatorMat, -0.4, 0.8, 0));
  // охлаждането (решетка)
  g.add(box(0.8, 1.3, 1.4, greyMetalMat, 1.1, 0.85, 0));
  // таблото отпред
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.6, 0.08), panelMat);
  panel.position.set(-0.9, 1.0, -0.7);
  panel.rotation.y = Math.PI; // текстурата гледа навън
  g.add(panel);
  // ауспух до тавана
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.6, 8), metalMat);
  pipe.position.set(-1.2, 2.2, 0.3);
  g.add(pipe);
  // лост за стартиране
  const lever = new THREE.Group();
  lever.add(box(0.04, 0.35, 0.04, metalMat, 0, 0.17, 0));
  lever.add(box(0.1, 0.06, 0.06, new THREE.MeshLambertMaterial({ color: 0x9a2a1e }), 0, 0.36, 0));
  lever.position.set(-0.3, 0.95, -0.7);
  lever.rotation.x = 0.5;
  g.add(lever);
  // лампичка на таблото (червена = не работи, зелена = работи)
  const lampMat = new THREE.MeshBasicMaterial({ color: 0x551111 });
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), lampMat);
  lamp.position.set(-0.6, 1.22, -0.75);
  g.add(lamp);
  return { group: g, lampMat, lever };
}

// Варел с гориво
export function makeBarrel() {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: 0x5a2a1e });
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 12), mat);
  b.position.y = 0.45;
  g.add(b);
  const rim = new THREE.MeshLambertMaterial({ color: 0x3a1a12 });
  for (const y of [0.25, 0.65]) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.03, 12), rim);
    r.position.y = y;
    g.add(r);
  }
  return g;
}

// Дървен сандък
const crateMat = lambert(makeTexture(32, 32, (g, w, h) => {
  g.fillStyle = '#6a5436';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#4a3a24';
  g.fillRect(0, 0, w, 3);
  g.fillRect(0, h - 3, w, 3);
  g.fillRect(0, 0, 3, h);
  g.fillRect(w - 3, 0, 3, h);
  for (let i = 0; i < w; i += 2) g.fillRect(i, i, 2, 2); // диагонал
  addNoise(g, w, h, 25);
}));

export function makeCrate(size = 0.7) {
  const g = new THREE.Group();
  g.add(box(size, size, size, crateMat, 0, size / 2, 0));
  return g;
}

// Развалини — бетонни парчета и паднала греда (заваленият коридор)
// Заваленият коридор: таванът се е срутил — купчина бетон до тавана.
// Отпред (към -X) е наклонена, отзад е плътна. Покрива и вратата на поддръжката.
// Локално: x -2.9..3, z -3..3 (два квадрата 6x6 м). Слети парчета — бързо.
function rubbleConcrete() {
  return lambert(makeTexture(32, 32, (c, w, h) => {
    c.fillStyle = '#6e6c64';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) {
      c.fillStyle = Math.random() < 0.5 ? 'rgba(40,38,34,0.45)' : 'rgba(150,146,136,0.35)';
      c.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 5, 1 + Math.random() * 3);
    }
    addNoise(c, w, h, 40);
  }));
}
const rebarMat = new THREE.MeshLambertMaterial({ color: 0x4a2e1e });

// depth — колко е дълбока купчината (отпред е наклонена, към -X). doorSide — по-висока при южната стена (там е вратата)
export function makeRubble(depth = 5.9, doorSide = true) {
  const g = new THREE.Group();
  const concrete = rubbleConcrete();
  const dark = new THREE.MeshLambertMaterial({ color: 0x3a3832 });
  const H = 2.95;
  const X0 = 3 - depth; // предният ръб
  // колко висока е купчината тук
  const height = (x, z) => {
    let h = 1.25 + (x - X0) * 0.75;
    if (doorSide && z > 1.3) h += 0.95;  // при южната стена (вратата) — до тавана
    if (z < -1.6) h += 0.5;
    return Math.min(H, h);
  };
  // отзад — плътна маса (не се вижда, но няма дупки)
  const backX = X0 + 2.6;
  if (backX < 2.9) g.add(box(3 - backX, H, 6, dark, (backX + 3) / 2, H / 2, 0));
  // отпред — парчета бетон на колони
  for (let x = X0 + 0.05; x < Math.min(2.8, X0 + 2.7); x += 0.5) {
    for (let z = -2.8; z <= 2.85; z += 0.52) {
      const top = height(x, z) + (Math.random() - 0.5) * 0.25;
      let y = 0;
      while (y < top - 0.15) {
        const sz = 0.35 + Math.random() * 0.5;
        const sy = Math.min(top - y, sz * (0.6 + Math.random() * 0.5));
        const b = box(sz * (0.8 + Math.random() * 0.5), sy + 0.12, sz,
          Math.random() < 0.85 ? concrete : dark,
          x + (Math.random() - 0.5) * 0.3, y + sy / 2, z + (Math.random() - 0.5) * 0.3);
        b.rotation.set((Math.random() - 0.5) * 0.6, Math.random() * 3, (Math.random() - 0.5) * 0.6);
        g.add(b);
        y += sy * 0.85;
      }
    }
  }
  // големи плочи от тавана — наклонени, опрени една в друга
  for (const [z, tilt, dx] of [[-1.7, 0.75, 1.7], [0.4, 0.62, 1.9], [2.0, 0.85, 1.3]]) {
    const x = Math.min(2.2, X0 + dx);
    const slab = box(2.9, 0.22, 1.7, concrete, x, 1.5, z);
    slab.rotation.set((Math.random() - 0.5) * 0.25, (Math.random() - 0.5) * 0.3, tilt);
    g.add(slab);
    // арматурата стърчи от ръба
    for (let i = 0; i < 4; i++) {
      const r = box(0.03, 0.9 + Math.random() * 0.6, 0.03, rebarMat, x - 1.1, 0.5 + Math.random() * 0.4, z - 0.6 + i * 0.4);
      r.rotation.set((Math.random() - 0.5) * 0.9, 0, 0.6 + Math.random() * 0.8);
      g.add(r);
    }
  }
  // паднала стоманена греда и спукана тръба
  const beam = box(0.22, 0.3, 4.6, metalMat, X0 + 1.3, 1.25, 0.2);
  beam.rotation.set(0.42, 0.35, 0.1);
  g.add(beam);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 8), metalMat);
  pipe.position.set(X0 + 0.8, 1.9, -0.9);
  pipe.rotation.set(0.3, 0, 1.1);
  g.add(pipe);
  // прах по пода пред купчината
  g.add(box(1.4, 0.03, 5.8, dark, X0 - 0.5, 0.015, 0));
  for (let i = 0; i < 26; i++) {
    const s = 0.08 + Math.random() * 0.25;
    const b = box(s, s * 0.6, s, concrete, X0 - 0.1 - Math.random() * 1.8, s * 0.3, (Math.random() - 0.5) * 5.6);
    b.rotation.set(Math.random(), Math.random() * 3, Math.random());
    g.add(b);
  }
  return bakeStatic(g);
}

// Дупката в тавана над срутването (остава и след взрива)
export function makeCeilingHole() {
  const g = new THREE.Group();
  const concrete = rubbleConcrete();
  const black = new THREE.MeshBasicMaterial({ color: 0x000000 });
  g.add(box(2.6, 0.02, 2.4, black, 0, -0.012, 0));
  // назъбени ръбове
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const b = box(0.5 + Math.random() * 0.4, 0.18 + Math.random() * 0.2, 0.35, concrete,
      Math.cos(a) * 1.35, -0.12 - Math.random() * 0.12, Math.sin(a) * 1.25);
    b.rotation.set((Math.random() - 0.5) * 0.5, -a, (Math.random() - 0.5) * 0.5);
    g.add(b);
  }
  // висящи кабели и арматура
  for (let i = 0; i < 6; i++) {
    const len = 0.5 + Math.random() * 0.9;
    const c = box(0.025, len, 0.025, i < 3 ? black : rebarMat, (Math.random() - 0.5) * 2, -len / 2, (Math.random() - 0.5) * 2);
    c.rotation.set((Math.random() - 0.5) * 0.4, 0, (Math.random() - 0.5) * 0.4);
    g.add(c);
  }
  return bakeStatic(g);
}

// След взрива: бетонът е разхвърлян към стените, пътят към вратата е чист
export function makeRubbleAfter() {
  const g = new THREE.Group();
  const concrete = rubbleConcrete();
  const dark = new THREE.MeshLambertMaterial({ color: 0x3a3832 });
  // купчини по северната и източната стена
  for (let i = 0; i < 46; i++) {
    const s = 0.2 + Math.random() * 0.6;
    let x;
    let z;
    if (i < 26) {
      x = -2.6 + Math.random() * 5.4;
      z = -2.9 + Math.random() * 1.3;            // покрай северната стена
    } else {
      x = 1.6 + Math.random() * 1.3;
      z = -1.6 + Math.random() * 4.4;            // покрай източната стена
    }
    const b = box(s, s * 0.7, s * 0.9, Math.random() < 0.8 ? concrete : dark, x, s * 0.3, z);
    b.rotation.set(Math.random(), Math.random() * 3, Math.random());
    g.add(b);
  }
  // счупена плоча и греда
  const slab = box(2.2, 0.2, 1.3, concrete, 1.4, 0.35, -2.1);
  slab.rotation.set(0.1, 0.4, 0.28);
  g.add(slab);
  const beam = box(0.22, 0.3, 3.6, metalMat, 2.5, 0.2, 0.6);
  beam.rotation.set(0.05, 0.25, 0.15);
  g.add(beam);
  for (let i = 0; i < 5; i++) {
    const r = box(0.03, 1 + Math.random() * 0.8, 0.03, rebarMat, 1 + Math.random() * 1.6, 0.4, -2.3 + Math.random() * 0.6);
    r.rotation.set((Math.random() - 0.5) * 1.2, 0, 0.9 + Math.random() * 0.6);
    g.add(r);
  }
  // ситни парчета и прах навсякъде (ниски — не пречат)
  g.add(box(5.6, 0.02, 5.6, dark, 0, 0.012, 0));
  for (let i = 0; i < 40; i++) {
    const s = 0.05 + Math.random() * 0.14;
    const b = box(s, s * 0.6, s, concrete, (Math.random() - 0.5) * 5.6, s * 0.3, (Math.random() - 0.5) * 5.6);
    b.rotation.set(Math.random(), Math.random() * 3, Math.random());
    g.add(b);
  }
  // черно петно от взрива
  const scorch = new THREE.Mesh(new THREE.CircleGeometry(1.6, 16), new THREE.MeshBasicMaterial({ color: 0x141210, transparent: true, opacity: 0.75 }));
  scorch.rotation.x = -Math.PI / 2;
  scorch.position.set(-1.4, 0.026, 0);
  g.add(scorch);
  return bakeStatic(g);
}

// =====================================================
//  НОВИТЕ СТАИ: казарми 2 и 3, баня, столова
// =====================================================

// ---------- Плочки ----------
// kind: 'shower' (бели плочки на пода), 'wallTile' (зеленикави плочки по стената),
//       'lino' (балатум на квадрати в столовата)
function makeTileTexture(kind) {
  return makeTexture(32, 32, (g, w, h) => {
    if (kind === 'hazard') {
      // жълто-черни ивици
      g.fillStyle = '#c8a020';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#1a1a14';
      for (let i = -32; i < 64; i += 16) {
        g.beginPath();
        g.moveTo(i, 0); g.lineTo(i + 8, 0); g.lineTo(i + 8 + 32, h); g.lineTo(i + 32, h);
        g.fill();
      }
      addNoise(g, w, h, 30);
      return;
    }
    if (kind === 'steel') {
      // метален под с решетка
      g.fillStyle = '#4a4c4a';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#5c5e5a';
      for (let y = 2; y < h; y += 6) for (let x = (y % 12 ? 0 : 3); x < w; x += 6) g.fillRect(x, y, 3, 1);
      addNoise(g, w, h, 18);
      return;
    }
    if (kind === 'lino') {
      g.fillStyle = '#8a3a2e';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#c8bfa4';
      g.fillRect(0, 0, 16, 16);
      g.fillRect(16, 16, 16, 16);
      addNoise(g, w, h, 30);
      return;
    }
    g.fillStyle = kind === 'shower' ? '#a9a99e' : '#8fa597';
    g.fillRect(0, 0, w, h);
    g.fillStyle = kind === 'shower' ? '#5e5e56' : '#4e5e54';
    for (let i = 0; i < w; i += 8) {
      g.fillRect(i, 0, 1, h); // фуги
      g.fillRect(0, i, w, 1);
    }
    // мръсни петна и напукани плочки
    for (let i = 0; i < 4; i++) {
      g.fillStyle = 'rgba(70, 60, 40, 0.3)';
      g.fillRect(Math.floor(Math.random() * 4) * 8 + 1, Math.floor(Math.random() * 4) * 8 + 1, 7, 7);
    }
    addNoise(g, w, h, 22);
  });
}

// Парче под с плочки (лежи на пода). w по X, d по Z, tile = колко метра е една текстура
export function makeFloorPatch(w, d, kind, tile = 1) {
  const tex = makeTileTexture(kind);
  tex.repeat.set(w / tile, d / tile);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ map: tex }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.01;
  return m;
}

// Парче стена с плочки. Гледа към +Z. Долният ръб е на y = 0.
export function makeWallPatch(w, h, kind, tile = 1) {
  const tex = makeTileTexture(kind);
  tex.repeat.set(w / tile, h / tile);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tex }));
  m.position.y = h / 2;
  return m;
}

// ---------- Казарма 2 ----------
// Двуетажно легло 1 x 2 метра (като обикновеното, главата към -Z)
export function makeBunkBed() {
  const g = new THREE.Group();
  for (const [x, z] of [[-0.47, -0.97], [0.47, -0.97], [-0.47, 0.97], [0.47, 0.97]]) {
    g.add(box(0.05, 1.9, 0.05, metalMat, x, 0.95, z)); // високи крака
  }
  for (const y of [0.4, 1.4]) {
    g.add(box(1.0, 0.05, 2.0, metalMat, 0, y, 0));        // рамка
    g.add(box(0.94, 0.12, 1.9, clothMat, 0, y + 0.08, 0)); // матрак
    g.add(box(0.6, 0.08, 0.3, clothMat, 0, y + 0.18, -0.72)); // възглавница
    g.add(box(0.96, 0.05, 1.3, blanketMat, 0, y + 0.17, 0.25)); // одеяло
  }
  // стълбичка отстрани
  for (const y of [0.7, 1.0, 1.3]) {
    g.add(box(0.04, 0.03, 0.35, metalMat, 0.5, y, 0.75));
  }
  return g;
}

// Малко радио на масата
export function makeRadio() {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: 0x3a3226 });
  g.add(box(0.32, 0.18, 0.12, mat, 0, 0.09, 0));
  g.add(box(0.12, 0.1, 0.01, new THREE.MeshLambertMaterial({ color: 0x8a8070 }), -0.07, 0.1, 0.061));
  g.add(box(0.01, 0.25, 0.01, metalMat, 0.13, 0.3, 0)); // антена
  return g;
}

// Карти за игра, разпилени на масата
export function makeCards() {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: 0xe8e2d0 });
  for (let i = 0; i < 7; i++) {
    const c = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.09), mat);
    c.rotation.x = -Math.PI / 2;
    c.rotation.z = Math.random() * Math.PI;
    c.position.set((Math.random() - 0.5) * 0.5, 0.002 + i * 0.001, (Math.random() - 0.5) * 0.4);
    g.add(c);
  }
  return g;
}

// Дрехи на пода (смачкана униформа)
export function makeClothes() {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: 0x4a5232 });
  g.add(box(0.5, 0.06, 0.35, mat, 0, 0.03, 0));
  const sleeve = box(0.4, 0.05, 0.12, mat, 0.2, 0.03, 0.2);
  sleeve.rotation.y = 0.7;
  g.add(sleeve);
  return g;
}

// ---------- Казарма 3 ----------
// Матрак, хвърлен на пода
export function makeMattress() {
  const g = new THREE.Group();
  g.add(box(0.94, 0.14, 1.9, clothMat, 0, 0.07, 0));
  return g;
}

// Следи от нокти по стената. Гледа към +Z.
export function makeScratches() {
  const tex = makeTexture(64, 64, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = 'rgba(20, 16, 12, 0.9)';
    g.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.moveTo(14 + i * 10, 6 + i * 2);
      g.lineTo(8 + i * 11, 58 - i * 3);
      g.stroke();
    }
  });
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.9),
    new THREE.MeshLambertMaterial({ map: tex, transparent: true })
  );
  return m;
}

// ---------- Банята ----------
// Преградна стена между душовете (тънка). Дълга по Z.
export function makePartition(depth = 1.4, height = 2) {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: 0x7c8a80 });
  g.add(box(0.05, height, depth, mat, 0, height / 2 + 0.1, 0));
  return g;
}

// Душ на стената (тръба + глава). Гледа към +Z.
export function makeShowerHead() {
  const g = new THREE.Group();
  const chrome = new THREE.MeshLambertMaterial({ color: 0x9a9a92 });
  g.add(box(0.04, 1.0, 0.04, chrome, 0, 1.7, 0.02));     // тръбата
  g.add(box(0.04, 0.04, 0.25, chrome, 0, 2.2, 0.13));    // рамото
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.04, 10), chrome);
  head.position.set(0, 2.16, 0.26);
  g.add(head);
  g.add(box(0.12, 0.06, 0.05, chrome, 0, 1.1, 0.04));    // кранчето
  return g;
}

// Мивка. Гледа към +Z (стои до стена).
export function makeSink() {
  const g = new THREE.Group();
  const porcelain = new THREE.MeshLambertMaterial({ color: 0xcfcbbd });
  g.add(box(0.55, 0.15, 0.4, porcelain, 0, 0.82, 0.2));
  g.add(box(0.08, 0.75, 0.08, porcelain, 0, 0.38, 0.15)); // крак
  g.add(box(0.03, 0.12, 0.12, metalMat, 0, 0.95, 0.06));  // чешма
  return g;
}

// Огледало (напукано). text = надпис, надраскан по него (или празно)
export function makeMirror(text = '') {
  const tex = makeTexture(64, 80, (g, w, h) => {
    g.fillStyle = '#5a6466';
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(200, 210, 210, 0.15)';
    g.fillRect(4, 4, 20, h - 8); // отблясък
    // пукнатини
    g.strokeStyle = 'rgba(230, 230, 230, 0.7)';
    g.lineWidth = 1;
    const cx = 20 + Math.random() * 24;
    const cy = 20 + Math.random() * 40;
    for (let i = 0; i < 7; i++) {
      const a = Math.random() * Math.PI * 2;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(a) * 40, cy + Math.sin(a) * 40);
      g.stroke();
    }
    g.strokeStyle = '#2a2a26';
    g.lineWidth = 3;
    g.strokeRect(1, 1, w - 2, h - 2);
    if (text) {
      g.fillStyle = 'rgba(120, 20, 15, 0.9)';
      g.font = 'bold 9px Arial';
      g.textAlign = 'center';
      text.split('\n').forEach((line, i) => g.fillText(line, w / 2, 30 + i * 12));
    }
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.75), new THREE.MeshLambertMaterial({ map: tex }));
}

// Дървена пейка. Дълга по X.
export function makeBench(len = 2) {
  const g = new THREE.Group();
  g.add(box(len, 0.05, 0.35, woodMat, 0, 0.45, 0));
  for (const x of [-len / 2 + 0.1, len / 2 - 0.1]) {
    g.add(box(0.05, 0.43, 0.3, metalMat, x, 0.22, 0));
  }
  return g;
}

// Кофа с бърсалка
export function makeBucket() {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: 0x6a6e66 });
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.32, 10, 1, true), mat);
  b.material.side = THREE.DoubleSide;
  b.position.y = 0.16;
  g.add(b);
  const stick = box(0.03, 1.3, 0.03, woodMat, 0.05, 0.75, 0);
  stick.rotation.z = 0.25;
  g.add(stick);
  return g;
}

// Локва вода на пода
export function makePuddle(w = 1.5, d = 1, color = 0x1e2422) {
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(0.5, 14),
    new THREE.MeshLambertMaterial({ color, transparent: true, opacity: 0.75 })
  );
  m.scale.set(w, d, 1);
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.02;
  return m;
}

// ---------- Столовата ----------
// Дълга маса. Дълга по X.
export function makeLongTable(len = 4) {
  const g = new THREE.Group();
  g.add(box(len, 0.05, 0.9, woodMat, 0, 0.75, 0));
  for (const x of [-len / 2 + 0.15, 0, len / 2 - 0.15]) {
    g.add(box(0.06, 0.73, 0.7, metalMat, x, 0.36, 0));
  }
  return g;
}

// Тава с чиния и лъжица
export function makeTray() {
  const g = new THREE.Group();
  g.add(box(0.4, 0.02, 0.3, greyMetalMat, 0, 0.01, 0));
  const plate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.07, 0.03, 12),
    new THREE.MeshLambertMaterial({ color: 0xd8d2c0 })
  );
  plate.position.set(-0.06, 0.035, 0);
  g.add(plate);
  g.add(box(0.02, 0.01, 0.14, metalMat, 0.12, 0.025, 0));
  return g;
}

// Тезгях за раздаване на храна. Дълъг по X, отпред е +Z.
export function makeCounter(len = 4) {
  const g = new THREE.Group();
  g.add(box(len, 0.9, 0.7, greyMetalMat, 0, 0.45, 0));
  g.add(box(len + 0.05, 0.05, 0.8, metalMat, 0, 0.92, 0)); // плот
  // стъклото отгоре (за храната)
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(len, 0.35, 0.02),
    new THREE.MeshLambertMaterial({ color: 0x99aaaa, transparent: true, opacity: 0.25 })
  );
  glass.position.set(0, 1.2, 0.2);
  g.add(glass);
  return g;
}

// Готварска печка с голяма тенджера
export function makeStove() {
  const g = new THREE.Group();
  g.add(box(1.4, 0.9, 0.8, greyMetalMat, 0, 0.45, 0));
  g.add(box(1.4, 0.04, 0.8, metalMat, 0, 0.92, 0));
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.35, 12), metalMat);
  pot.position.set(-0.3, 1.12, 0);
  g.add(pot);
  g.add(box(0.5, 0.03, 0.35, metalMat, 0.35, 0.95, 0)); // тиган
  return g;
}

// Черна дъска с менюто. Гледа към +Z.
export function makeChalkboard(lines) {
  const tex = makeTexture(256, 160, (g, w, h) => {
    g.fillStyle = '#1e2a22';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#6a5436';
    g.lineWidth = 8;
    g.strokeRect(0, 0, w, h);
    g.fillStyle = '#e8e4d4';
    g.font = 'bold 18px "Courier New", monospace';
    lines.forEach((t, i) => g.fillText(t, 16, 34 + i * 26));
    addNoise(g, w, h, 18);
  });
  tex.magFilter = THREE.LinearFilter;
  return new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), new THREE.MeshLambertMaterial({ map: tex }));
}

// =====================================================
//  ЕТАП 8: командният център, радиото, стълбите, чудовището
// =====================================================

// Малък текстов екран / табло с лампички и копчета (за пултовете)
const panelTex = makeTexture(64, 32, (g, w, h) => {
  g.fillStyle = '#3c4440';
  g.fillRect(0, 0, w, h);
  const colors = ['#c23a2a', '#d8b030', '#3aa84a', '#d8d0c0', '#222'];
  for (let y = 4; y < h - 4; y += 7) {
    for (let x = 4; x < w - 4; x += 7) {
      g.fillStyle = colors[Math.floor(Math.random() * colors.length)];
      g.fillRect(x, y, 3, 3);
    }
  }
  addNoise(g, w, h, 20);
});
const panelMatC = new THREE.MeshLambertMaterial({ map: panelTex });
const consoleMat = new THREE.MeshLambertMaterial({ color: 0x5a6258 });
const darkMat = new THREE.MeshLambertMaterial({ color: 0x1c1c1a });
const blackMat = new THREE.MeshBasicMaterial({ color: 0x000000 });

// Стар телевизор (CRT). screenMat = материалът на екрана (за шум/картина). Гледа към +Z.
export function makeCRT(screenMat, size = 0.45) {
  const g = new THREE.Group();
  g.add(box(size, size * 0.85, size * 0.9, darkMat, 0, size * 0.425, 0));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(size * 0.8, size * 0.62), screenMat || blackMat);
  scr.position.set(0, size * 0.44, size * 0.451);
  g.add(scr);
  return g;
}

// Пулт на оператор: бюро с наклонено табло и малък монитор отгоре. Отпред е +Z.
export function makeConsole(screenMat) {
  const g = new THREE.Group();
  g.add(box(1.6, 0.75, 0.8, consoleMat, 0, 0.375, 0));
  g.add(box(1.6, 0.04, 0.85, metalMat, 0, 0.77, 0.02));
  const slope = box(1.5, 0.35, 0.05, panelMatC, 0, 0.95, -0.25);
  slope.rotation.x = -0.6;
  g.add(slope);
  const crt = makeCRT(screenMat, 0.42);
  crt.position.set(0.45, 0.79, -0.15);
  g.add(crt);
  // телефон
  g.add(box(0.2, 0.08, 0.16, darkMat, -0.55, 0.83, 0.2));
  g.add(box(0.22, 0.04, 0.05, darkMat, -0.55, 0.89, 0.2));
  return g;
}

// Телетайп (машина, която печата съобщения) с лента хартия
export function makeTeletype() {
  const g = new THREE.Group();
  const body = new THREE.MeshLambertMaterial({ color: 0x8a8470 });
  g.add(box(0.6, 0.25, 0.5, body, 0, 0.125, 0));
  g.add(box(0.5, 0.05, 0.2, darkMat, 0, 0.27, 0.12));
  g.add(box(0.4, 0.01, 0.6, paperMat, 0, 0.26, -0.45)); // лентата
  return g;
}

// Часовник на стената — спрял в 01:40. Гледа към +Z.
export function makeClock() {
  const tex = makeTexture(64, 64, (g, w, h) => {
    g.fillStyle = '#e8e2d0';
    g.beginPath(); g.arc(32, 32, 30, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#222'; g.lineWidth = 3;
    g.beginPath(); g.arc(32, 32, 29, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.fillStyle = '#222';
      g.fillRect(32 + Math.sin(a) * 24 - 1, 32 - Math.cos(a) * 24 - 1, 2, 2);
    }
    const hand = (ang, len, wdt) => {
      g.lineWidth = wdt;
      g.beginPath(); g.moveTo(32, 32);
      g.lineTo(32 + Math.sin(ang) * len, 32 - Math.cos(ang) * len); g.stroke();
    };
    hand(((1 + 40 / 60) / 12) * Math.PI * 2, 14, 3); // часовата
    hand((40 / 60) * Math.PI * 2, 22, 2);             // минутната
  });
  tex.magFilter = THREE.LinearFilter;
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(0.3, 20),
    new THREE.MeshLambertMaterial({ map: tex, transparent: true })
  );
  return m;
}

// Маса с карта (картата се подава като текстура)
export function makeMapTable(mapTexture) {
  const g = new THREE.Group();
  g.add(box(3, 0.85, 2, consoleMat, 0, 0.425, 0));
  const top = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.8), new THREE.MeshLambertMaterial({ map: mapTexture }));
  top.rotation.x = -Math.PI / 2;
  top.position.y = 0.855;
  g.add(top);
  return g;
}

// Голямата радиостанция. Отпред е +Z. Връща групата и материала на лампичките.
export function makeRadioStation() {
  const g = new THREE.Group();
  // масата
  g.add(box(2.6, 0.05, 0.9, woodMat, 0, 0.76, 0));
  for (const [x, z] of [[-1.25, -0.4], [1.25, -0.4], [-1.25, 0.4], [1.25, 0.4]]) {
    g.add(box(0.05, 0.74, 0.05, metalMat, x, 0.37, z));
  }
  // шкафът с апаратурата
  const dialTex = makeTexture(64, 64, (c, w, h) => {
    c.fillStyle = '#4a4a40';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#d8cfa8';
    c.fillRect(6, 6, 52, 18); // скала с честоти
    c.fillStyle = '#222';
    for (let x = 8; x < 56; x += 4) c.fillRect(x, 14, 1, x % 8 === 0 ? 8 : 4);
    c.fillStyle = '#b02a1e';
    c.fillRect(30, 7, 2, 16); // стрелката
    for (const x of [12, 32, 52]) {
      c.fillStyle = '#1a1a18';
      c.beginPath(); c.arc(x, 44, 7, 0, Math.PI * 2); c.fill(); // копчета
    }
    addNoise(c, w, h, 15);
  });
  dialTex.magFilter = THREE.LinearFilter;
  const front = new THREE.MeshLambertMaterial({ map: dialTex });
  const cabinetMat = new THREE.MeshLambertMaterial({ color: 0x4a4a40 });
  for (const x of [-0.75, 0, 0.75]) {
    g.add(box(0.7, 0.7, 0.45, cabinetMat, x, 1.14, -0.2));
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.66), front);
    f.position.set(x, 1.14, 0.026);
    g.add(f);
  }
  // лампичките (светят, когато радиото работи)
  const lampMat = new THREE.MeshBasicMaterial({ color: 0x221a10 });
  for (const x of [-0.95, -0.2, 0.55]) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), lampMat);
    l.position.set(x, 1.42, 0.03);
    g.add(l);
  }
  // микрофон на стойка
  g.add(box(0.12, 0.02, 0.12, darkMat, 0.3, 0.79, 0.25));
  g.add(box(0.02, 0.22, 0.02, metalMat, 0.3, 0.9, 0.25));
  const mic = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.12, 8), darkMat);
  mic.position.set(0.3, 1.04, 0.27);
  mic.rotation.x = 0.4;
  g.add(mic);
  // слушалки
  g.add(box(0.16, 0.02, 0.03, darkMat, -0.4, 0.8, 0.25));
  for (const x of [-0.48, -0.32]) g.add(box(0.06, 0.08, 0.08, darkMat, x, 0.82, 0.25));
  return { group: g, lampMat };
}

// Перила (дълги по X)
export function makeRailing(len) {
  const g = new THREE.Group();
  g.add(box(len, 0.05, 0.05, metalMat, 0, 1.0, 0));
  g.add(box(len, 0.04, 0.04, metalMat, 0, 0.5, 0));
  for (let x = -len / 2; x <= len / 2 + 0.01; x += 1) {
    g.add(box(0.05, 1.0, 0.05, metalMat, x, 0.5, 0));
  }
  return g;
}

// Тръба (дълга по X)
export function makePipe(len, r = 0.08) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), metalMat);
  m.rotation.z = Math.PI / 2;
  return m;
}

// Решетки на килия (стена от пръти, дълга по X)
export function makeBars(len, height = 2.6) {
  const g = new THREE.Group();
  g.add(box(len, 0.08, 0.08, metalMat, 0, height, 0));
  g.add(box(len, 0.08, 0.08, metalMat, 0, 0.04, 0));
  for (let x = -len / 2; x <= len / 2 + 0.01; x += 0.18) {
    g.add(box(0.035, height, 0.035, metalMat, x, height / 2, 0));
  }
  return g;
}

// Мъртъв войник на пода (лежи по гръб, главата към -Z)
export function makeCorpse(coat = false) {
  // coat = true -> учен с бяла престилка
  const g = new THREE.Group();
  const uniform = new THREE.MeshLambertMaterial({ color: coat ? 0xc8c4b6 : 0x3e4630 });
  const skin = new THREE.MeshLambertMaterial({ color: 0x8a7a6a });
  const boots = new THREE.MeshLambertMaterial({ color: 0x1a1814 });
  g.add(box(0.45, 0.2, 0.65, uniform, 0, 0.1, -0.2));          // тялото
  g.add(box(0.22, 0.2, 0.24, skin, 0, 0.1, -0.68));           // главата
  const l1 = box(0.16, 0.15, 0.85, uniform, -0.12, 0.08, 0.55);
  l1.rotation.y = 0.12;
  g.add(l1);
  const l2 = box(0.16, 0.15, 0.85, uniform, 0.14, 0.08, 0.5);
  l2.rotation.y = -0.25;
  g.add(l2);
  g.add(box(0.14, 0.14, 0.2, boots, -0.17, 0.08, 1.0));
  g.add(box(0.14, 0.14, 0.2, boots, 0.25, 0.08, 0.92));
  const a1 = box(0.12, 0.12, 0.6, uniform, -0.4, 0.07, -0.1);
  a1.rotation.y = 0.9;
  g.add(a1);
  const a2 = box(0.12, 0.12, 0.6, uniform, 0.35, 0.07, -0.45);
  a2.rotation.y = -0.4;
  g.add(a2);
  return g;
}

// =====================================================
//  СЛИВАНЕ НА ЧАСТИТЕ НА ЧУДОВИЩЕТО — за бързина
//  Чудовището е от ~200 малки кутийки. Всяка се рисува отделно.
//  Тук всички кутийки, които се движат ЗАЕДНО (на една и съща става)
//  и са от един и същи материал, стават едно парче. Изглежда същото,
//  но видеокартата рисува ~5 пъти по-малко неща.
// =====================================================
function mergeGeometryList(list) {
  let vc = 0;
  let ic = 0;
  for (const [g] of list) {
    vc += g.attributes.position.count;
    ic += g.index ? g.index.count : g.attributes.position.count;
  }
  const pos = new Float32Array(vc * 3);
  const nor = new Float32Array(vc * 3);
  const uv = new Float32Array(vc * 2);
  const idx = new Uint32Array(ic);
  const v = new THREE.Vector3();
  const nm = new THREE.Matrix3();
  let vo = 0;
  let io = 0;
  for (const [g, m] of list) {
    nm.getNormalMatrix(m);
    const pa = g.attributes.position;
    const na = g.attributes.normal;
    const ua = g.attributes.uv;
    for (let i = 0; i < pa.count; i++) {
      v.fromBufferAttribute(pa, i).applyMatrix4(m);
      pos[(vo + i) * 3] = v.x;
      pos[(vo + i) * 3 + 1] = v.y;
      pos[(vo + i) * 3 + 2] = v.z;
      v.fromBufferAttribute(na, i).applyMatrix3(nm).normalize();
      nor[(vo + i) * 3] = v.x;
      nor[(vo + i) * 3 + 1] = v.y;
      nor[(vo + i) * 3 + 2] = v.z;
      uv[(vo + i) * 2] = ua ? ua.getX(i) : 0;
      uv[(vo + i) * 2 + 1] = ua ? ua.getY(i) : 0;
    }
    if (g.index) {
      for (let k = 0; k < g.index.count; k++) idx[io++] = g.index.getX(k) + vo;
    } else {
      for (let k = 0; k < pa.count; k++) idx[io++] = k + vo;
    }
    vo += pa.count;
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeBoundingSphere();
  return geo;
}

// Слива неподвижните парчета на група (по материал) — много по-малко draw calls.
// InstancedMesh, Points и светлините си остават както са.
function bakeStatic(root) {
  const byMat = new Map();
  const collect = (node, parentMat) => {
    if (!Array.isArray(node.children)) return;
    for (const c of node.children.slice()) {
      c.updateMatrix();
      const m = new THREE.Matrix4().multiplyMatrices(parentMat, c.matrix);
      if (c.isMesh && !c.isInstancedMesh) {
        if (!byMat.has(c.material)) byMat.set(c.material, []);
        byMat.get(c.material).push([c.geometry, m]);
        node.remove(c);
      } else if (c.isGroup) {
        collect(c, m);
        if (c.children.length === 0) node.remove(c);
      }
    }
  };
  collect(root, new THREE.Matrix4());
  for (const [mat, list] of byMat) root.add(new THREE.Mesh(mergeGeometryList(list), mat));
  return root;
}

function bakeRig(rig) {
  const joints = [rig.body, rig.torso, rig.neck, rig.head, rig.jaw,
    rig.armL.shoulder, rig.armL.elbow, rig.armR.shoulder, rig.armR.elbow,
    rig.legL.hip, rig.legL.knee, rig.legR.hip, rig.legR.knee, ...(rig.extra || [])];
  const isJoint = new Set(joints);
  for (const j of joints) {
    if (!j || !Array.isArray(j.children)) continue;
    const byMat = new Map();
    // събира всички парчета на тази става (и на неподвижните групи в нея)
    const collect = (node, parentMat) => {
      for (const c of node.children.slice()) {
        if (isJoint.has(c)) continue;
        c.updateMatrix();
        const m = new THREE.Matrix4().multiplyMatrices(parentMat, c.matrix);
        if (c.isMesh) {
          if (!byMat.has(c.material)) byMat.set(c.material, []);
          byMat.get(c.material).push([c.geometry, m]);
          node.remove(c);
        } else {
          collect(c, m);
          if (c.children.length === 0) node.remove(c);
        }
      }
    };
    collect(j, new THREE.Matrix4());
    for (const [mat, list] of byMat) j.add(new THREE.Mesh(mergeGeometryList(list), mat));
  }
  return rig;
}

// =====================================================
//  ЧУДОВИЩЕТО (Обект 01)
//  Около 2.8 м високо (почти до тавана), изпито, бледо, цялото в кръв.
//  Без очи — ловува по звук. По него още висят парчета униформа.
//  Гледа към +Z. Има "стави", за да може да се движи.
// =====================================================
export const MONSTER_SCALE = 1.12; // колко по-голямо (около 2.8 м — опира тавана)

// Кожа с кръв, вени и рани
function monsterSkinTex(bloodiness) {
  return makeTexture(64, 64, (g, w, h) => {
    g.fillStyle = '#b0a592';
    g.fillRect(0, 0, w, h);
    // вени
    g.strokeStyle = 'rgba(60, 50, 90, 0.5)';
    g.lineWidth = 1;
    for (let i = 0; i < 10; i++) {
      g.beginPath();
      let x = Math.random() * w;
      let y = Math.random() * h;
      g.moveTo(x, y);
      for (let k = 0; k < 4; k++) {
        x += (Math.random() - 0.5) * 20;
        y += Math.random() * 16;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    // синини и разкъсана кожа
    for (let i = 0; i < 10; i++) {
      g.fillStyle = 'rgba(100, 50, 60, 0.35)';
      g.fillRect(Math.random() * w, Math.random() * h, 3 + Math.random() * 6, 3 + Math.random() * 6);
    }
    // кръв — петна и струйки, които текат надолу
    for (let i = 0; i < 14 * bloodiness; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      g.fillStyle = Math.random() < 0.5 ? 'rgba(110, 8, 6, 0.85)' : 'rgba(60, 4, 3, 0.9)';
      g.fillRect(x, y, 2 + Math.random() * 5, 2 + Math.random() * 4);
      g.fillRect(x + 1, y, 1 + Math.random() * 2, 6 + Math.random() * 18);
    }
    addNoise(g, w, h, 28);
  });
}

export function makeMonster() {
  const skin = new THREE.MeshLambertMaterial({ map: monsterSkinTex(1) });
  const bloodySkin = new THREE.MeshLambertMaterial({ map: monsterSkinTex(3) });
  const darkSkin = new THREE.MeshLambertMaterial({ color: 0x5e4a42 });
  const blood = new THREE.MeshLambertMaterial({ color: 0x6a0a08 });
  const darkBlood = new THREE.MeshLambertMaterial({ color: 0x320404 });
  const growthMat = new THREE.MeshLambertMaterial({ color: 0x8a4a46 });
  const boneMat = new THREE.MeshLambertMaterial({ color: 0xc8bea4 });
  const uniform = new THREE.MeshLambertMaterial({ map: makeTexture(32, 32, (g, w, h) => {
    g.fillStyle = '#434a2e';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 10; i++) {
      g.fillStyle = 'rgba(70, 6, 4, 0.8)';
      g.fillRect(Math.random() * w, Math.random() * h, 3 + Math.random() * 8, 3 + Math.random() * 8);
    }
    addNoise(g, w, h, 30);
  }) });
  const teethMat = new THREE.MeshLambertMaterial({ color: 0xcfc29c });
  const mouthMat = new THREE.MeshBasicMaterial({ color: 0x120303 });
  const clawMat = new THREE.MeshLambertMaterial({ color: 0x1e1612 });

  // outer = там, където стои в света; body = самото тяло (по-голямо от човек)
  const outer = new THREE.Group();
  const root = new THREE.Group();
  root.scale.setScalar(MONSTER_SCALE);
  outer.add(root);

  // капки кръв, които висят (тънки)
  function drip(parent, x, y, z, len) {
    parent.add(box(0.015, len, 0.015, blood, x, y - len / 2, z));
  }

  // ---- краката ----
  function leg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.15, 1.1, 0);
    hip.add(box(0.17, 0.55, 0.18, uniform, 0, -0.275, 0));            // бедро (скъсан панталон)
    hip.add(box(0.12, 0.1, 0.14, bloodySkin, 0, -0.5, 0.02));          // коляното се показва
    const knee = new THREE.Group();
    knee.position.set(0, -0.55, 0);
    knee.add(box(0.11, 0.58, 0.12, side < 0 ? bloodySkin : skin, 0, -0.29, 0)); // подбедрица
    knee.add(box(0.13, 0.06, 0.32, skin, 0, -0.56, 0.09));             // ходило
    for (const x of [-0.045, 0, 0.045]) knee.add(box(0.025, 0.035, 0.1, clawMat, x, -0.575, 0.28));
    hip.add(knee);
    root.add(hip);
    return { hip, knee };
  }
  const legL = leg(-1);
  const legR = leg(1);

  // ---- тялото ----
  const torso = new THREE.Group();
  torso.position.set(0, 1.1, 0);
  root.add(torso);
  torso.add(box(0.36, 0.2, 0.22, uniform, 0, 0.05, 0));             // таз
  torso.add(box(0.22, 0.38, 0.15, bloodySkin, 0, 0.31, 0));          // кръст (много тънък)
  torso.add(box(0.54, 0.48, 0.29, bloodySkin, 0, 0.68, 0));          // гърди
  // ребрата се виждат — кожата е разкъсана
  torso.add(box(0.2, 0.3, 0.02, darkBlood, 0.1, 0.62, 0.146));
  for (let i = 0; i < 5; i++) {
    torso.add(box(0.44, 0.025, 0.025, i % 2 ? boneMat : darkSkin, 0, 0.48 + i * 0.07, 0.152));
  }
  // кръв по гърдите — тече отгоре надолу
  for (const [x, len] of [[-0.18, 0.4], [-0.08, 0.55], [0.02, 0.3], [0.16, 0.45]]) {
    torso.add(box(0.035, len, 0.012, blood, x, 0.9 - len / 2, 0.152));
  }
  // остатък от ризата
  const shirt = box(0.56, 0.16, 0.31, uniform, 0, 0.47, 0);
  shirt.rotation.z = 0.12;
  torso.add(shirt);
  // шипове от кост по гръбнака
  for (let i = 0; i < 7; i++) {
    const sp = box(0.04, 0.04, 0.1 + (i % 3) * 0.04, boneMat, 0, 0.22 + i * 0.11, -0.15);
    sp.rotation.x = -0.5;
    torso.add(sp);
  }
  // израстъци на рамото и гърба
  for (const [x, y, z, r] of [
    [0.3, 0.88, -0.04, 0.15], [0.2, 0.74, -0.14, 0.11], [-0.1, 0.55, -0.15, 0.09],
    [0.34, 0.7, 0.03, 0.08], [-0.28, 0.9, -0.08, 0.07],
  ]) {
    const gr = new THREE.Mesh(new THREE.SphereGeometry(r, 7, 5), growthMat);
    gr.position.set(x, y, z);
    gr.scale.set(1, 0.8, 1.2);
    torso.add(gr);
  }

  // ---- врат и глава ----
  const neck = new THREE.Group();
  neck.position.set(0, 0.9, 0.02);
  torso.add(neck);
  neck.add(box(0.1, 0.22, 0.1, skin, 0, 0.1, 0));                   // дълъг тънък врат
  neck.add(box(0.03, 0.2, 0.02, blood, 0.02, 0.1, 0.052));
  const head = new THREE.Group();
  head.position.set(0, 0.22, 0.02);
  neck.add(head);
  head.add(box(0.22, 0.32, 0.27, skin, 0, 0.15, 0.02));             // черепът (продълговат)
  head.add(box(0.17, 0.16, 0.24, skin, 0, 0.34, -0.05));             // изпъкнало теме
  head.add(box(0.03, 0.06, 0.2, boneMat, 0, 0.42, -0.04));           // костен гребен
  // там, където трябва да са очите — зашита, хлътнала кожа
  head.add(box(0.17, 0.06, 0.02, darkSkin, 0, 0.21, 0.157));
  for (const x of [-0.05, 0.05]) {
    head.add(box(0.05, 0.006, 0.01, darkBlood, x, 0.21, 0.168));      // шевове
    drip(head, x, 0.19, 0.162, 0.1);                                  // "сълзи" от кръв
  }
  // дупки вместо уши (с тях чува)
  for (const x of [-0.112, 0.112]) {
    const ear = new THREE.Mesh(new THREE.CircleGeometry(0.05, 8), mouthMat);
    ear.position.set(x, 0.17, 0);
    ear.rotation.y = x > 0 ? Math.PI / 2 : -Math.PI / 2;
    head.add(ear);
  }
  // устата — разцепена до ушите, зъбите са големи и криви
  head.add(box(0.21, 0.06, 0.07, mouthMat, 0, 0.05, 0.12));
  for (let i = 0; i < 7; i++) {
    const t = box(0.02, 0.05 + (i % 2) * 0.025, 0.022, teethMat, -0.084 + i * 0.028, 0.035, 0.155);
    t.rotation.z = (Math.random() - 0.5) * 0.4;
    head.add(t);
  }
  // долната челюст (отваря се) — цялата в кръв
  const jaw = new THREE.Group();
  jaw.position.set(0, 0.045, -0.02);
  head.add(jaw);
  jaw.add(box(0.2, 0.05, 0.22, bloodySkin, 0, -0.045, 0.08));
  jaw.add(box(0.17, 0.03, 0.17, mouthMat, 0, -0.008, 0.09));
  for (let i = 0; i < 6; i++) {
    const t = box(0.02, 0.05, 0.022, teethMat, -0.07 + i * 0.028, 0.015, 0.18);
    t.rotation.z = (Math.random() - 0.5) * 0.4;
    jaw.add(t);
  }
  jaw.add(box(0.16, 0.02, 0.03, blood, 0, -0.07, 0.17));               // кръв по брадичката
  drip(jaw, -0.05, -0.07, 0.18, 0.18);
  drip(jaw, 0.03, -0.07, 0.185, 0.26);
  drip(jaw, 0.07, -0.07, 0.175, 0.12);

  // ---- ръцете (стигат до коленете) ----
  function arm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.32, 0.82, 0);
    torso.add(shoulder);
    shoulder.add(box(0.11, 0.66, 0.11, skin, 0, -0.33, 0));            // мишница
    if (side < 0) shoulder.add(box(0.14, 0.22, 0.14, uniform, 0, -0.09, 0)); // ръкав
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.66, 0);
    shoulder.add(elbow);
    elbow.add(box(0.09, 0.72, 0.09, bloodySkin, 0, -0.36, 0));        // предмишница — в кръв
    elbow.add(box(0.1, 0.3, 0.1, blood, 0, -0.6, 0));                  // ръцете са потопени в кръв
    elbow.add(box(0.12, 0.15, 0.05, blood, 0, -0.78, 0));              // длан
    // дълги пръсти с нокти
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Group();
      f.position.set(-0.05 + i * 0.033, -0.85, 0);
      f.rotation.x = 0.15 + i * 0.05;
      f.add(box(0.02, 0.3, 0.022, i % 2 ? blood : darkBlood, 0, -0.15, 0));
      f.add(box(0.016, 0.12, 0.018, clawMat, 0, -0.36, 0.015));
      elbow.add(f);
    }
    drip(elbow, 0.02, -0.86, 0.02, 0.2);
    return { shoulder, elbow };
  }
  const armL = arm(-1);
  const armR = arm(1);

  return bakeRig({ group: outer, body: root, scale: MONSTER_SCALE, torso, neck, head, jaw, armL, armR, legL, legR });
}

// =====================================================
//  ЕТАЖ 2 (МАЗЕТО)
// =====================================================
const steelMat = new THREE.MeshLambertMaterial({ color: 0x8a8e8c });
const darkSteel = new THREE.MeshLambertMaterial({ color: 0x3a3c3a });
const strapMat = new THREE.MeshLambertMaterial({ color: 0x2a2018 });
const sheetMat = new THREE.MeshLambertMaterial({ color: 0xc8c4b4 });
const bloodMat2 = new THREE.MeshLambertMaterial({ color: 0x4a0806 });
const yellowMat = new THREE.MeshLambertMaterial({ color: 0xc8a020 });

// Операционна маса (2 x 0.8) с ремъци. Главата към -Z.
export function makeOperatingTable(bloody = false) {
  const g = new THREE.Group();
  g.add(box(0.8, 0.06, 2.0, steelMat, 0, 0.9, 0));
  g.add(box(0.25, 0.85, 0.25, darkSteel, 0, 0.43, 0));
  g.add(box(0.7, 0.05, 0.9, darkSteel, 0, 0.03, 0));
  for (const z of [-0.6, 0, 0.6]) g.add(box(0.84, 0.03, 0.08, strapMat, 0, 0.945, z)); // ремъци
  if (bloody) {
    g.add(box(0.5, 0.01, 0.7, bloodMat2, 0.05, 0.935, 0.1));
    g.add(box(0.04, 0.4, 0.01, bloodMat2, 0.38, 0.72, 0.2)); // тече от ръба
  }
  return g;
}

// Хирургическа лампа, виси от тавана (y на тавана = top)
export function makeSurgicalLamp(top = 3) {
  const g = new THREE.Group();
  g.add(box(0.05, 0.9, 0.05, darkSteel, 0, top - 0.45, 0));
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.35, 0.15, 14), steelMat);
  disc.position.y = top - 0.95;
  g.add(disc);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.33, 14), new THREE.MeshBasicMaterial({ color: 0xd8e0e8 }));
  glass.rotation.x = Math.PI / 2;
  glass.position.y = top - 1.03;
  g.add(glass);
  return g;
}

// Стъклен резервоар с течност (и нещо вътре)
export function makeTank(liquid = 0x3a9a5a, specimen = true) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.65, 0.3, 16), darkSteel));
  g.children[0].position.y = 0.15;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.6, 0.25, 16), darkSteel);
  top.position.y = 2.25;
  g.add(top);
  g.add(box(0.08, 0.7, 0.08, darkSteel, 0.3, 2.65, 0)); // тръба нагоре
  // течността (полупрозрачна и леко свети)
  const liq = new THREE.Mesh(
    new THREE.CylinderGeometry(0.52, 0.52, 1.8, 16),
    new THREE.MeshBasicMaterial({ color: liquid, transparent: true, opacity: 0.45 })
  );
  liq.position.y = 1.2;
  g.add(liq);
  // стъклото
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.56, 1.9, 16, 1, true),
    new THREE.MeshLambertMaterial({ color: 0x9fc0b0, transparent: true, opacity: 0.18, side: THREE.DoubleSide })
  );
  glass.position.y = 1.2;
  g.add(glass);
  if (specimen) {
    // нещо свито вътре — тъмна, изкривена форма
    const flesh = new THREE.MeshLambertMaterial({ color: 0x5a4038 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), flesh);
    body.scale.set(1, 1.5, 0.9);
    body.position.set(0, 1.1, 0);
    g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), flesh);
    head.position.set(0.05, 1.55, 0.08);
    g.add(head);
    const arm = box(0.06, 0.45, 0.06, flesh, -0.22, 1.05, 0.1);
    arm.rotation.z = 0.6;
    g.add(arm);
  } else {
    // счупен — стъклото е пръснато, течността е изтекла
    liq.scale.y = 0.15;
    liq.position.y = 0.42;
    glass.scale.y = 0.4;
    glass.position.y = 0.68;
  }
  return g;
}

// Лабораторен плот (дълъг по X), с шишета и микроскоп. Отпред е +Z.
export function makeLabBench(len = 3) {
  const g = new THREE.Group();
  g.add(box(len, 0.85, 0.8, new THREE.MeshLambertMaterial({ color: 0xd8d4c4 }), 0, 0.425, 0));
  g.add(box(len + 0.04, 0.05, 0.84, darkSteel, 0, 0.875, 0));
  const glassMat = new THREE.MeshLambertMaterial({ color: 0xb0d0c8, transparent: true, opacity: 0.5 });
  const greenMat = new THREE.MeshBasicMaterial({ color: 0x40a060 });
  for (let i = 0; i < 6; i++) {
    const x = -len / 2 + 0.3 + Math.random() * (len - 0.6);
    const h = 0.12 + Math.random() * 0.15;
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, h, 8), glassMat);
    b.position.set(x, 0.9 + h / 2, (Math.random() - 0.5) * 0.4);
    g.add(b);
    if (Math.random() < 0.5) {
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, h * 0.5, 8), greenMat);
      l.position.set(x, 0.9 + h * 0.25, b.position.z);
      g.add(l);
    }
  }
  // микроскоп
  const mx = len / 2 - 0.4;
  g.add(box(0.2, 0.04, 0.25, darkSteel, mx, 0.92, -0.1));
  g.add(box(0.05, 0.3, 0.05, darkSteel, mx, 1.07, -0.18));
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 8), darkSteel);
  tube.position.set(mx, 1.2, -0.1);
  tube.rotation.x = 0.4;
  g.add(tube);
  return g;
}

// Количка (носилка на колелца). с тяло под чаршаф, ако body = true
export function makeGurney(body = false) {
  const g = new THREE.Group();
  g.add(box(0.7, 0.05, 1.9, steelMat, 0, 0.8, 0));
  for (const [x, z] of [[-0.3, -0.85], [0.3, -0.85], [-0.3, 0.85], [0.3, 0.85]]) {
    g.add(box(0.03, 0.75, 0.03, darkSteel, x, 0.4, z));
    g.add(box(0.06, 0.06, 0.06, strapMat, x, 0.03, z));
  }
  if (body) {
    g.add(box(0.5, 0.18, 1.7, sheetMat, 0, 0.92, 0));
    g.add(box(0.26, 0.16, 0.26, sheetMat, 0, 0.94, -0.75));
    g.add(box(0.3, 0.01, 0.4, bloodMat2, 0.05, 1.015, 0.1));
    const hand = box(0.08, 0.3, 0.06, new THREE.MeshLambertMaterial({ color: 0x8a7a6a }), 0.33, 0.7, 0.1);
    g.add(hand); // ръката виси отстрани
  } else {
    g.add(box(0.6, 0.04, 1.8, sheetMat, 0, 0.84, 0));
  }
  return g;
}

// Стойка за система (банка)
export function makeIVStand() {
  const g = new THREE.Group();
  g.add(box(0.4, 0.03, 0.4, darkSteel, 0, 0.02, 0));
  g.add(box(0.03, 1.9, 0.03, steelMat, 0, 0.95, 0));
  g.add(box(0.3, 0.02, 0.02, steelMat, 0, 1.88, 0));
  g.add(box(0.1, 0.18, 0.04, new THREE.MeshLambertMaterial({ color: 0x8a1a14, transparent: true, opacity: 0.8 }), 0.12, 1.75, 0));
  return g;
}

// Стена с хладилни чекмеджета (моргата). Гледа към +Z. Едно е отворено с чувал.
export function makeMorgueWall(cols = 3, openIndex = 4) {
  const g = new THREE.Group();
  const W = cols * 0.85;
  g.add(box(W, 2.6, 0.7, steelMat, 0, 1.3, -0.35));
  const handle = darkSteel;
  let i = 0;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < cols; c++, i++) {
      const x = -W / 2 + 0.425 + c * 0.85;
      const y = 0.45 + r * 0.82;
      if (i === openIndex) {
        // издърпано чекмедже с чувал за тяло
        g.add(box(0.75, 0.6, 0.02, blackMat, x, y + 0.05, 0.005));
        g.add(box(0.7, 0.05, 1.8, steelMat, x, y - 0.2, 0.9));
        g.add(box(0.5, 0.22, 1.6, new THREE.MeshLambertMaterial({ color: 0x2a2c2a }), x, y - 0.06, 0.9));
        continue;
      }
      g.add(box(0.78, 0.74, 0.03, new THREE.MeshLambertMaterial({ color: 0x9a9e9c }), x, y + 0.05, 0.015));
      g.add(box(0.2, 0.04, 0.05, handle, x, y + 0.12, 0.05));
    }
  }
  return g;
}

// Чувал за тяло на пода
export function makeBodyBag() {
  const g = new THREE.Group();
  const m = new THREE.MeshLambertMaterial({ color: 0x2a2c2a });
  g.add(box(0.5, 0.22, 1.7, m, 0, 0.11, 0));
  g.add(box(0.3, 0.2, 0.3, m, 0, 0.12, -0.75));
  g.add(box(0.02, 0.01, 1.6, metalMat, 0.08, 0.225, 0)); // ципът
  return g;
}

// =====================================================
//  ИНСИНЕРАТОРЪТ — голяма индустриална пещ (заема северната стена)
//  Началото (0, 0) е северозападният ъгъл на стаята, +X е на изток,
//  +Z е навътре в стаята. Размери: 15.5 м широка, 4.6 м дълбока.
//   - вляво: КАМЕРАТА (6 м x 4 м) — влиза се през отвор 3.2 x 2.6 м
//   - над отвора: тежка врата-гилотина (вдигната, скрита в кутията)
//   - отзад в камерата: решетката на вентилацията
//   - вдясно: горелката, вентилатора, тръбите, газовия кран, уредите
// =====================================================
function steelPlateTex() {
  return makeTexture(64, 64, (g, w, h) => {
    g.fillStyle = '#4e524f';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#3a3d3b';
    g.fillRect(0, 31, w, 2);                         // шевът между плочите
    g.fillRect(31, 0, 2, h);
    g.fillStyle = '#7a7e7a';
    for (let x = 4; x < w; x += 9) {                 // нитове
      g.fillRect(x, 3, 2, 2);
      g.fillRect(x, 27, 2, 2);
      g.fillRect(x, 35, 2, 2);
      g.fillRect(x, 59, 2, 2);
    }
    for (let i = 0; i < 10; i++) {                   // ръжда, която тече надолу
      g.fillStyle = 'rgba(110, 55, 25, 0.45)';
      const x = Math.random() * w;
      g.fillRect(x, Math.random() * h * 0.5, 1 + Math.random() * 2, 8 + Math.random() * 20);
    }
    for (let i = 0; i < 6; i++) {                    // сажди
      g.fillStyle = 'rgba(10, 10, 10, 0.35)';
      g.fillRect(Math.random() * w, Math.random() * h, 6 + Math.random() * 14, 4 + Math.random() * 10);
    }
    addNoise(g, w, h, 18);
  });
}
function fireBrickTex() {
  return makeTexture(64, 64, (g, w, h) => {
    g.fillStyle = '#8a8270';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#4a443a';
    for (let y = 0; y < h; y += 8) {
      g.fillRect(0, y, w, 1);
      for (let x = (y / 8) % 2 ? 0 : 8; x < w; x += 16) g.fillRect(x, y, 1, 8);
    }
    // черно от огъня — повече долу
    for (let i = 0; i < 40; i++) {
      const y = h * (0.3 + Math.random() * 0.7);
      g.fillStyle = `rgba(12, 10, 8, ${0.25 + Math.random() * 0.5})`;
      g.fillRect(Math.random() * w, y, 4 + Math.random() * 16, 3 + Math.random() * 10);
    }
    addNoise(g, w, h, 22);
  });
}
function hazardTex() {
  const t = makeTexture(32, 32, (g, w, h) => {
    g.fillStyle = '#d0a018';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#141414';
    for (let k = -2; k < 4; k++) {
      g.beginPath();
      g.moveTo(k * 16, 0);
      g.lineTo(k * 16 + 8, 0);
      g.lineTo(k * 16 + 8 + h, h);
      g.lineTo(k * 16 + h, h);
      g.fill();
    }
    addNoise(g, w, h, 30);
  });
  return t;
}

export function makeIncinerator() {
  const g = new THREE.Group();
  const plateT = steelPlateTex();
  plateT.repeat.set(2, 1);
  const plate = new THREE.MeshLambertMaterial({ map: plateT });
  const brick = new THREE.MeshLambertMaterial({ map: fireBrickTex() });
  const soot = new THREE.MeshLambertMaterial({ color: 0x141210 });
  const iron = new THREE.MeshLambertMaterial({ color: 0x2a2826 });
  const pipeMat = new THREE.MeshLambertMaterial({ color: 0x5a3a24 });
  const redMat = new THREE.MeshLambertMaterial({ color: 0x9a1a14 });
  const dialMat = new THREE.MeshLambertMaterial({ color: 0xe2dccb, emissive: 0x161410 });
  const hzT = hazardTex();
  hzT.repeat.set(6, 1);
  const hazard = new THREE.MeshLambertMaterial({ map: hzT });
  const emberMat = new THREE.MeshBasicMaterial({ color: 0xff5a14 });
  const H = 2.6; // височината на пещта (таванът е на 3 м)

  // ---- лявата страна (дебела стена) и камерата ----
  g.add(box(1.5, 2.95, 4.6, plate, 0.75, 1.475, 2.3));
  g.add(box(2.0, 2.95, 0.6, plate, 7.1, 1.475, 4.3));          // отпред вдясно от отвора
  g.add(box(1.4, 2.95, 0.6, plate, 2.2, 1.475, 4.3));          // отпред вляво
  g.add(box(3.2, 0.35, 0.6, plate, 4.5, 2.775, 4.3));          // над отвора
  g.add(box(0.6, 2.95, 4.0, plate, 7.8, 1.475, 2.0));          // стената между камерата и горелката
  // вътре: огнеупорни тухли, тавана е черен от саждите
  g.add(box(0.05, 2.8, 4.0, brick, 1.53, 1.4, 2.0));
  g.add(box(0.05, 2.8, 4.0, brick, 7.47, 1.4, 2.0));
  // задната стена — с дупка за вентилацията (1 x 1 м) по средата долу
  g.add(box(2.5, 2.8, 0.05, brick, 2.75, 1.4, 0.03));
  g.add(box(2.5, 2.8, 0.05, brick, 6.25, 1.4, 0.03));
  g.add(box(1.0, 1.8, 0.05, brick, 4.5, 1.9, 0.03));
  g.add(box(6.0, 0.12, 4.0, soot, 4.5, 2.86, 2.0));
  // подът на камерата: пепел, решетки и жар
  g.add(box(5.9, 0.04, 3.9, soot, 4.5, 0.02, 2.0));
  for (let i = 0; i < 9; i++) g.add(box(0.06, 0.06, 3.6, iron, 1.9 + i * 0.65, 0.07, 2.0));
  for (const [x, z, w, d] of [[2.6, 0.9, 1.1, 0.7], [4.0, 1.4, 0.8, 0.6], [5.9, 0.8, 1.3, 0.8], [6.6, 2.0, 0.6, 0.5], [3.0, 2.3, 0.5, 0.4]]) {
    g.add(box(w, 0.03, d, emberMat, x, 0.05, z));                // тлееща жар
  }
  // горелките — тръби с дюзи покрай двете стени на камерата
  for (const x of [1.7, 7.3]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.6, 8), pipeMat);
    p.rotation.x = Math.PI / 2;
    p.position.set(x, 0.35, 2.0);
    g.add(p);
    for (let k = 0; k < 6; k++) g.add(box(0.12, 0.05, 0.05, iron, x + (x < 4 ? 0.08 : -0.08), 0.35, 0.5 + k * 0.6));
  }
  // решетката на вентилацията в задната стена (засега заяла — болтовете са ръждясали)
  const grate = new THREE.Group();
  grate.userData.dynamic = true;
  grate.position.set(4.5, 0, 0.1);
  for (const [w, h, x, y] of [[1.1, 0.07, 0, 0.035], [1.1, 0.07, 0, 1.065], [0.07, 1.1, -0.515, 0.55], [0.07, 1.1, 0.515, 0.55]]) {
    grate.add(box(w, h, 0.06, iron, x, y, 0));                    // рамката
  }
  for (let k = 0; k < 6; k++) grate.add(box(0.035, 1.0, 0.04, iron, -0.375 + k * 0.15, 0.55, 0)); // пръчките
  const rust = new THREE.MeshLambertMaterial({ color: 0x7a3a18 });
  for (const [x, y] of [[-0.5, 0.04], [0.5, 0.04], [-0.5, 1.06], [0.5, 1.06]]) grate.add(box(0.08, 0.08, 0.08, rust, x, y, 0.03));
  g.add(grate);

  // ---- вратата-гилотина: вдигната горе в кутията (вижда се само долният ръб) ----
  g.add(box(4.2, 0.45, 0.55, plate, 4.5, 2.775, 4.88));          // кутията над отвора
  g.add(box(4.2, 0.08, 0.57, hazard, 4.5, 2.58, 4.88));
  for (const x of [2.68, 6.32]) {                                // релсите отстрани
    g.add(box(0.22, 2.55, 0.32, iron, x, 1.275, 4.76));
    g.add(box(0.06, 2.55, 0.1, soot, x + (x < 4 ? 0.1 : -0.1), 1.275, 4.76));
  }
  const door = new THREE.Group();
  door.userData.dynamic = true;
  const doorMat = new THREE.MeshLambertMaterial({ map: plateT, emissive: 0x000000 }); // ще се нажежи
  const doorPanel = box(3.5, 2.7, 0.2, doorMat, 0, 1.35, 0);
  door.add(doorPanel);
  door.add(box(3.52, 0.35, 0.22, hazard, 0, 0.175, 0));          // ивиците долу
  for (let k = 0; k < 4; k++) door.add(box(0.12, 2.6, 0.24, doorMat, -1.3 + k * 0.87, 1.4, 0)); // ребрата
  door.position.set(4.5, 2.3, 4.76);                             // вдигната
  g.add(door);
  // предупредителна рамка около отвора
  g.add(box(0.12, 2.55, 0.02, hazard, 2.4, 1.275, 4.61));
  g.add(box(0.12, 2.55, 0.02, hazard, 6.6, 1.275, 4.61));
  // прозорче за огъня (вдясно от отвора)
  const port = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 14), iron);
  port.rotation.x = Math.PI / 2;
  port.position.set(7.1, 1.55, 4.62);
  g.add(port);
  const portGlass = new THREE.Mesh(new THREE.CircleGeometry(0.12, 14), emberMat);
  portGlass.position.set(7.1, 1.55, 4.656);
  g.add(portGlass);

  // ---- горелката и машинарията вдясно ----
  g.add(box(7.4, H, 4.6, plate, 11.8, H / 2, 2.3));
  g.add(box(7.42, 0.1, 4.62, iron, 11.8, H - 0.05, 2.3));        // горният ръб
  // вентилаторът (кръгъл, отпред)
  const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.5, 18), iron);
  fan.rotation.x = Math.PI / 2;
  fan.position.set(13.6, 1.15, 4.85);
  g.add(fan);
  const fanFace = new THREE.Mesh(new THREE.CircleGeometry(0.6, 18), soot);
  fanFace.position.set(13.6, 1.15, 5.105);
  g.add(fanFace);
  for (let k = 0; k < 4; k++) {
    const bl = box(1.1, 0.08, 0.02, plate, 13.6, 1.15, 5.11);
    bl.rotation.z = (k * Math.PI) / 4;
    g.add(bl);
  }
  // горелката — легнал цилиндър, свързан с камерата
  const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 3.4, 14), plate);
  burner.rotation.z = Math.PI / 2;
  burner.position.set(10.2, 0.95, 4.95);
  g.add(burner);
  for (const x of [8.6, 11.8]) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.12, 14), iron);
    ring.rotation.z = Math.PI / 2;
    ring.position.set(x, 0.95, 4.95);
    g.add(ring);
  }
  g.add(box(0.5, 0.5, 0.3, iron, 10.2, 0.32, 4.95));             // стойката
  // газовите тръби отпред (хоризонтално и надолу към горелката)
  const gas1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 7.0, 8), pipeMat);
  gas1.rotation.z = Math.PI / 2;
  gas1.position.set(11.9, 2.2, 4.72);
  g.add(gas1);
  for (const x of [9.0, 11.4]) {
    const down = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.85, 8), pipeMat);
    down.position.set(x, 1.78, 4.72);
    g.add(down);
  }
  // ГАЗОВИЯТ КРАН (червено колело) — на тръбата в края
  const valve = new THREE.Group();
  valve.position.set(14.9, 1.7, 4.8);
  valve.add(box(0.2, 0.22, 0.2, pipeMat, 0, 0, -0.05));
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.25, 6), iron);
  stem.rotation.x = Math.PI / 2;
  stem.position.z = 0.1;
  valve.add(stem);
  const wheel = new THREE.Group();
  wheel.position.z = 0.22;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 6, 16), redMat);
  wheel.add(rim);
  for (let k = 0; k < 3; k++) {
    const sp = box(0.4, 0.03, 0.03, redMat, 0, 0, 0);
    sp.rotation.z = (k * Math.PI) / 3;
    wheel.add(sp);
  }
  valve.add(wheel);
  valve.userData.dynamic = true;
  g.add(valve);
  const vpipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.5, 8), pipeMat);
  vpipe.position.set(14.9, 1.95, 4.72);
  g.add(vpipe);
  // уредите (термометър и манометър)
  for (const [x, y, r] of [[9.75, 1.85, 0.22], [12.6, 1.95, 0.2]]) {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.05, 16), dialMat);
    d.rotation.x = Math.PI / 2;
    d.position.set(x, y, 4.63);
    g.add(d);
    const needle = box(0.02, r * 0.8, 0.01, redMat, x + r * 0.2, y + r * 0.2, 4.66);
    needle.rotation.z = -0.9;
    g.add(needle);
  }
  // кутия с кабели и табелка
  g.add(box(0.7, 0.6, 0.15, iron, 15.0, 0.8, 4.68));
  // комините (до тавана)
  for (const x of [9.6, 13.4]) {
    const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.42, 12), iron);
    ch.position.set(x, H + 0.21, 1.6);
    g.add(ch);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.08, 12), soot);
    collar.position.set(x, H + 0.04, 1.6);
    g.add(collar);
  }
  // сажди по пода пред отвора
  const sootFloor = box(3.4, 0.01, 1.6, soot, 4.5, 0.006, 5.4);
  g.add(sootFloor);
  // релсите за количките с пепел
  for (const x of [3.7, 5.3]) g.add(box(0.08, 0.05, 4.4, iron, x, 0.025, 7.0));

  // огънят (вижда се само когато пещта гори): светлината в процепа под вратата
  const fireMat = new THREE.MeshBasicMaterial({ color: 0xffa030 });
  const fireGap = box(3.2, 0.05, 0.05, fireMat, 4.5, 0.03, 4.62);
  fireGap.visible = false;
  fireGap.userData.dynamic = true;
  g.add(fireGap);
  return { group: g, emberMat, door, doorMat, grate, valveWheel: wheel, fireMat, fireGap, portGlass };
}

// Пултът на пещта: уреди, червена лампа, голям лост и кутия за предпазителя
// (кутията е отворена — предпазителят липсва). Предната страна е +Z.
export function makeIncineratorPanel() {
  const g = new THREE.Group();
  const body = new THREE.MeshLambertMaterial({ color: 0x4a5048 });
  const iron = new THREE.MeshLambertMaterial({ color: 0x2a2826 });
  const dialMat = new THREE.MeshLambertMaterial({ color: 0xe2dccb, emissive: 0x161410 });
  const redMat = new THREE.MeshLambertMaterial({ color: 0x9a1a14 });
  g.add(box(1.3, 0.95, 0.6, body, 0, 0.475, 0));
  const top = box(1.3, 0.08, 0.66, body, 0, 1.0, 0.02);
  top.rotation.x = 0.35;
  g.add(top);
  // уредите на наклонената част
  for (const x of [-0.4, -0.1, 0.2]) {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 14), dialMat);
    d.rotation.x = 0.35;
    d.position.set(x, 1.05, 0.04);
    g.add(d);
  }
  // червената лампа (не свети — няма ток)
  const lampMat = new THREE.MeshBasicMaterial({ color: 0x3a0a08 });
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), lampMat);
  lamp.position.set(0.45, 1.1, -0.02);
  g.add(lamp);
  // табелката
  const plateTex = makeTexture(128, 24, (c, w, h) => {
    c.fillStyle = '#1c1c1a';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#d8d0b0';
    c.font = 'bold 12px Arial';
    c.textAlign = 'center';
    c.fillText('INCINERATOR CONTROL', w / 2, 16);
  });
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.13), new THREE.MeshLambertMaterial({ map: plateTex, emissive: 0x111111 }));
  label.position.set(-0.15, 0.82, 0.302);
  g.add(label);
  // ЛОСТЪТ — вдигнат (изключено)
  const lever = new THREE.Group();
  lever.position.set(0.62, 0.75, 0.15);
  lever.add(box(0.08, 0.16, 0.16, iron, 0, 0, 0));
  const rod = box(0.04, 0.55, 0.04, iron, 0.06, 0.27, 0);
  lever.add(rod);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), redMat);
  knob.position.set(0.06, 0.56, 0);
  lever.add(knob);
  lever.rotation.x = -0.5;
  lever.userData.dynamic = true;
  g.add(lever);
  // две лампички: ГАЗ и ТОК (светват, когато са готови)
  const gasLampMat = new THREE.MeshBasicMaterial({ color: 0x2a1a08 });
  const powerLampMat = new THREE.MeshBasicMaterial({ color: 0x2a1a08 });
  for (const [x, m] of [[-0.45, gasLampMat], [-0.25, powerLampMat]]) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), m);
    l.position.set(x, 1.12, -0.06);
    g.add(l);
  }
  const lblTex = makeTexture(64, 16, (c, w, h) => {
    c.fillStyle = '#1c1c1a';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#d8d0b0';
    c.font = 'bold 10px Arial';
    c.fillText('GAS', 8, 12);
    c.fillText('PWR', 34, 12);
  });
  const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.08), new THREE.MeshLambertMaterial({ map: lblTex, emissive: 0x111111 }));
  lbl.position.set(-0.35, 1.13, 0.05);
  lbl.rotation.x = -1.2;
  g.add(lbl);
  return { group: g, lever, lampMat, gasLampMat, powerLampMat };
}

// Количка с пепел
export function makeAshCart() {
  const g = new THREE.Group();
  g.add(box(0.8, 0.5, 1.1, darkSteel, 0, 0.45, 0));
  g.add(box(0.7, 0.1, 1.0, new THREE.MeshLambertMaterial({ color: 0x5a5854 }), 0, 0.72, 0));
  g.add(box(0.04, 0.04, 0.6, darkSteel, 0, 0.8, 0.8));
  return g;
}

// Стойка за оръжия на стената (гледа към +Z). guns = колко пушки има още
export function makeGunRack(guns = 2) {
  const g = new THREE.Group();
  g.add(box(1.8, 1.6, 0.1, woodMat, 0, 1.1, -0.05));
  g.add(box(1.8, 0.08, 0.3, woodMat, 0, 0.35, 0.1));
  const gunMat = new THREE.MeshLambertMaterial({ color: 0x1e1c18 });
  const stock = new THREE.MeshLambertMaterial({ color: 0x5a3a1e });
  for (let i = 0; i < 6; i++) {
    const x = -0.75 + i * 0.3;
    g.add(box(0.04, 0.04, 0.12, darkSteel, x, 1.75, 0.05)); // кукичка
    if (i < guns) {
      g.add(box(0.05, 1.0, 0.04, gunMat, x, 1.0, 0.08));      // цевта
      g.add(box(0.07, 0.35, 0.08, stock, x, 0.55, 0.1));      // приклад
    }
  }
  return g;
}

// Сандъче с патрони
export function makeAmmoBox() {
  const g = new THREE.Group();
  g.add(box(0.4, 0.22, 0.2, new THREE.MeshLambertMaterial({ color: 0x4a5232 }), 0, 0.11, 0));
  g.add(box(0.1, 0.03, 0.05, darkSteel, 0, 0.235, 0));
  return g;
}

// Чували с пясък (дълги по X), на 3 реда
export function makeSandbags(len = 2) {
  const g = new THREE.Group();
  const m = new THREE.MeshLambertMaterial({ color: 0x8a7a58 });
  for (let r = 0; r < 3; r++) {
    for (let x = -len / 2 + 0.3; x < len / 2; x += 0.55) {
      const b = box(0.55, 0.22, 0.4, m, x + (r % 2) * 0.27, 0.11 + r * 0.22, 0);
      b.rotation.y = (Math.random() - 0.5) * 0.15;
      g.add(b);
    }
  }
  return g;
}

// Защитен костюм, закачен на стената (гледа към +Z)
export function makeHazmatSuit() {
  const g = new THREE.Group();
  g.add(box(0.05, 0.08, 0.15, darkSteel, 0, 2.05, -0.1));
  g.add(box(0.5, 0.75, 0.25, yellowMat, 0, 1.45, 0));       // тяло
  g.add(box(0.32, 0.35, 0.3, yellowMat, 0, 1.98, 0));       // качулка
  g.add(box(0.24, 0.16, 0.02, new THREE.MeshLambertMaterial({ color: 0x1a2a2a }), 0, 1.98, 0.16)); // стъклото
  for (const x of [-0.31, 0.31]) g.add(box(0.13, 0.7, 0.15, yellowMat, x, 1.4, 0));  // ръкави
  for (const x of [-0.13, 0.13]) g.add(box(0.2, 0.75, 0.2, yellowMat, x, 0.7, 0));   // крачоли
  return g;
}

// Стол с ремъци (за опитите). Гледа към +Z.
export function makeRestraintChair() {
  const g = new THREE.Group();
  g.add(box(0.65, 0.1, 0.6, darkSteel, 0, 0.5, 0));
  g.add(box(0.65, 1.0, 0.1, darkSteel, 0, 1.0, -0.28));
  for (const x of [-0.28, 0.28]) {
    g.add(box(0.08, 0.5, 0.08, darkSteel, x, 0.25, -0.22));
    g.add(box(0.08, 0.5, 0.08, darkSteel, x, 0.25, 0.22));
    g.add(box(0.1, 0.06, 0.5, darkSteel, x + Math.sign(x) * 0.05, 0.75, 0));      // подлакътници
    g.add(box(0.13, 0.05, 0.08, strapMat, x + Math.sign(x) * 0.05, 0.79, 0.12)); // ремъци за ръцете
  }
  g.add(box(0.5, 0.06, 0.06, strapMat, 0, 1.25, -0.22)); // през гърдите
  g.add(box(0.2, 0.1, 0.12, strapMat, 0, 1.55, -0.2));   // за главата
  return g;
}

// Пишеща машина
export function makeTypewriter() {
  const g = new THREE.Group();
  g.add(box(0.4, 0.12, 0.3, darkMat, 0, 0.06, 0));
  g.add(box(0.42, 0.06, 0.06, darkMat, 0, 0.15, -0.1));
  g.add(box(0.24, 0.12, 0.005, paperMat, 0, 0.2, -0.1));
  return g;
}

// Висок архивен стелаж с кашони
export function makeArchiveRack() {
  const g = new THREE.Group();
  for (const [x, z] of [[-0.9, -0.25], [0.9, -0.25], [-0.9, 0.25], [0.9, 0.25]]) {
    g.add(box(0.05, 2.6, 0.05, darkSteel, x, 1.3, z));
  }
  const cardboard = new THREE.MeshLambertMaterial({ color: 0x9a7a4a });
  for (const y of [0.05, 0.7, 1.35, 2.0]) {
    g.add(box(1.85, 0.03, 0.55, darkSteel, 0, y, 0));
    for (let x = -0.7; x <= 0.7; x += 0.47) {
      if (Math.random() < 0.85) g.add(box(0.42, 0.32, 0.45, cardboard, x + (Math.random() - 0.5) * 0.05, y + 0.18, 0));
    }
  }
  return g;
}

// Решетъчна врата на асансьора (гледа към +Z) + табло
export function makeElevatorGate(width = 3) {
  const g = new THREE.Group();
  g.add(box(width, 0.15, 0.15, darkSteel, 0, 2.6, 0));
  g.add(box(0.15, 2.7, 0.15, darkSteel, -width / 2, 1.35, 0));
  g.add(box(0.15, 2.7, 0.15, darkSteel, width / 2, 1.35, 0));
  // сгъваемата решетка (X-ове)
  for (let x = -width / 2 + 0.2; x < width / 2 - 0.1; x += 0.3) {
    const a = box(0.03, 2.6, 0.03, metalMat, x, 1.3, 0);
    a.rotation.z = 0.12;
    g.add(a);
    const b = box(0.03, 2.6, 0.03, metalMat, x, 1.3, 0.03);
    b.rotation.z = -0.12;
    g.add(b);
  }
  return g;
}

// Стълбите нагоре (на етаж 2). Качват се към -Z, широки width
export function makeStairsUp(width = 3.2, length = 6.5, height = 3) {
  const g = new THREE.Group();
  const steps = 12;
  const stepMat = new THREE.MeshLambertMaterial({ color: 0x5a5a56 });
  const edge = new THREE.MeshLambertMaterial({ color: 0xa08020 });
  for (let i = 0; i < steps; i++) {
    const h = ((i + 1) / steps) * height;
    const d = length / steps;
    // всяко стъпало е блок от пода до своята височина
    g.add(box(width, h, d, stepMat, 0, h / 2, length / 2 - d * (i + 0.5)));
    g.add(box(width, 0.03, 0.06, edge, 0, h + 0.01, length / 2 - d * i - 0.03));
  }
  // горе — тъмно (отворът към етаж 1)
  g.add(box(width + 0.2, 0.05, 1.6, blackMat, 0, height - 0.02, -length / 2 + 0.8));
  return g;
}

// Решетка в пода (канал)
export function makeDrain() {
  const g = new THREE.Group();
  g.add(box(0.5, 0.01, 0.5, blackMat, 0, 0.012, 0));
  for (let i = 0; i < 5; i++) g.add(box(0.5, 0.02, 0.04, darkSteel, 0, 0.02, -0.2 + i * 0.1));
  return g;
}

// Повърхност на вода (наводнения тунел)
export function makeWater(w, d) {
  const tex = makeTexture(32, 32, (c, ww, hh) => {
    c.fillStyle = '#1c3a3a';
    c.fillRect(0, 0, ww, hh);
    c.strokeStyle = 'rgba(160, 200, 200, 0.25)';
    for (let i = 0; i < 6; i++) {
      c.beginPath();
      const y = Math.random() * hh;
      c.moveTo(0, y);
      c.bezierCurveTo(ww * 0.3, y - 3, ww * 0.6, y + 3, ww, y);
      c.stroke();
    }
  });
  tex.repeat.set(w / 2, d / 2);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshLambertMaterial({ map: tex, transparent: true, opacity: 0.8 })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.14;
  return m;
}

// Полски телефон
export function makeFieldPhone() {
  const g = new THREE.Group();
  g.add(box(0.3, 0.15, 0.22, new THREE.MeshLambertMaterial({ color: 0x3a4230 }), 0, 0.075, 0));
  g.add(box(0.26, 0.05, 0.06, darkMat, 0, 0.18, -0.05));
  return g;
}

// =====================================================
//  ИНВЕНТАР: аптечка и пистолет
// =====================================================

// Аптечка — бяла чанта с червен кръст (0.36 x 0.12 x 0.24)
export function makeMedkit() {
  const g = new THREE.Group();
  const white = new THREE.MeshLambertMaterial({ color: 0xe8e4d8, emissive: 0x101010 });
  const red = new THREE.MeshBasicMaterial({ color: 0xc0201a });
  g.add(box(0.36, 0.12, 0.24, white, 0, 0.06, 0));
  g.add(box(0.12, 0.004, 0.035, red, 0, 0.122, 0));   // кръстът отгоре
  g.add(box(0.035, 0.004, 0.12, red, 0, 0.122, 0));
  g.add(box(0.1, 0.03, 0.005, red, 0, 0.06, 0.121));  // кръст отпред
  g.add(box(0.03, 0.1, 0.005, red, 0, 0.06, 0.121));
  g.add(box(0.14, 0.03, 0.03, darkMat, 0, 0.135, 0)); // дръжка
  return g;
}

// Пистолет (Макаров). Цевта е към -Z, ръкохватката — надолу.
export function makePistol() {
  const g = new THREE.Group();
  // леко "светят", за да се виждат на тъмното бюро
  const gunMetal = new THREE.MeshLambertMaterial({ color: 0x3a3a38, emissive: 0x161616 });
  const grip = new THREE.MeshLambertMaterial({ color: 0x5a3a26, emissive: 0x120a06 });
  g.add(box(0.034, 0.038, 0.17, gunMetal, 0, 0.02, -0.02));        // плъзгачът
  g.add(box(0.03, 0.022, 0.13, gunMetal, 0, -0.008, -0.01));       // рамката
  const handle = box(0.032, 0.1, 0.042, grip, 0, -0.055, 0.045);    // ръкохватката
  handle.rotation.x = 0.22;
  g.add(handle);
  g.add(box(0.006, 0.03, 0.04, gunMetal, 0, -0.03, 0.0));           // спусъкът
  g.add(box(0.03, 0.005, 0.05, gunMetal, 0, -0.045, -0.005));        // предпазителят
  const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.01, 8), blackMat);
  muzzle.rotation.x = Math.PI / 2;
  muzzle.position.set(0, 0.022, -0.106);
  g.add(muzzle);
  g.add(box(0.006, 0.008, 0.01, gunMetal, 0, 0.043, -0.095));        // мерник
  return g;
}

// Шкаф с лекарства (стъклени вратички). Гледа към +Z.
export function makeMedCabinet() {
  const g = new THREE.Group();
  const white = new THREE.MeshLambertMaterial({ color: 0xd8d4c8 });
  g.add(box(1.0, 1.9, 0.4, white, 0, 0.95, -0.2));
  for (const y of [0.9, 1.3, 1.7]) g.add(box(0.94, 0.02, 0.36, white, 0, y, -0.2));
  const colors = [0xd8c890, 0x8a5a3a, 0xe8e8e8, 0x5a7a9a];
  for (const y of [0.9, 1.3, 1.7]) {
    for (let x = -0.4; x < 0.4; x += 0.09 + Math.random() * 0.05) {
      if (Math.random() < 0.3) continue;
      const h = 0.08 + Math.random() * 0.1;
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, h, 6), new THREE.MeshLambertMaterial({ color: colors[Math.floor(Math.random() * 4)] }));
      b.position.set(x, y + 0.01 + h / 2, -0.2);
      g.add(b);
    }
  }
  g.add(box(0.96, 0.02, 0.02, white, 0, 0.75, 0.005));
  g.add(box(0.46, 1.1, 0.01, new THREE.MeshLambertMaterial({ color: 0xa8c8c8, transparent: true, opacity: 0.25 }), -0.24, 1.32, 0.01));
  g.add(box(0.94, 0.7, 0.02, white, 0, 0.38, 0.0)); // долните вратички
  return g;
}

// =====================================================
//  ПЪЗЕЛЪТ СЪС СЕЙФА, ВЕНТИЛАЦИЯТА, ПИСТОЛЕТЪТ В РЪКАТА
// =====================================================

// Малко ключе с табелка (лежи на рафт)
export function makeSmallKey(tagText = 'KEY', tagColor = '#2a4a8a') {
  const g = new THREE.Group();
  const brass = new THREE.MeshLambertMaterial({ color: 0xd8a83c, emissive: 0x2a1c04 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.007, 6, 12), brass);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, 0.006, 0.04);
  g.add(ring);
  g.add(box(0.016, 0.008, 0.11, brass, 0, 0.006, -0.03));
  g.add(box(0.03, 0.008, 0.016, brass, 0.012, 0.006, -0.075));
  const tag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.1, 0.05),
    new THREE.MeshLambertMaterial({
      emissive: 0x111111,
      map: makeTexture(64, 32, (c, w, h) => {
        c.fillStyle = tagColor;
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#f0e6c8';
        c.font = 'bold 13px Arial';
        c.textAlign = 'center';
        c.fillText(tagText, w / 2, 21);
      }),
    })
  );
  tag.rotation.x = -Math.PI / 2;
  tag.position.set(0.05, 0.004, 0.08);
  tag.rotation.z = 0.4;
  g.add(tag);
  return g;
}

// Цветно листче с число (лепи се на сейфа / лежи в бюрото)
export function makeStickyNote(color, text = '') {
  const tex = makeTexture(32, 32, (c, w, h) => {
    c.fillStyle = color;
    c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(0,0,0,0.12)';
    c.fillRect(0, 0, w, 5);
    if (text) {
      c.fillStyle = '#1a1a1a';
      c.font = 'bold 15px Arial';
      c.textAlign = 'center';
      c.fillText(text, w / 2, 23);
    }
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.075), new THREE.MeshLambertMaterial({ map: tex, emissive: 0x151515 }));
}

// Решетка на вентилационен отвор, свалена (лежи на пода)
export function makeVentGrate() {
  const g = new THREE.Group();
  const m = new THREE.MeshLambertMaterial({ color: 0x5a5c58 });
  g.add(box(0.95, 0.03, 0.04, m, 0, 0.02, -0.45));
  g.add(box(0.95, 0.03, 0.04, m, 0, 0.02, 0.45));
  g.add(box(0.04, 0.03, 0.94, m, -0.45, 0.02, 0));
  g.add(box(0.04, 0.03, 0.94, m, 0.45, 0.02, 0));
  for (let i = -3; i <= 3; i++) g.add(box(0.02, 0.025, 0.9, m, i * 0.12, 0.02, 0));
  return g;
}

// Пистолетът в ръцете (от първо лице): Макаров + двете ръце.
// Цевта е към -Z. Връща групата и плъзгача (за отката).
export function makeFPGun() {
  const g = new THREE.Group();
  const gunMetal = new THREE.MeshLambertMaterial({ color: 0x2c2c2a, emissive: 0x0a0a0a });
  const dark = new THREE.MeshLambertMaterial({ color: 0x161614, emissive: 0x050505 });
  const grip = new THREE.MeshLambertMaterial({ color: 0x3a2a1e, emissive: 0x080604 });
  const skin = new THREE.MeshLambertMaterial({ color: 0x9a7a62, emissive: 0x140e0a });
  const sleeve = new THREE.MeshLambertMaterial({ color: 0x434a2e, emissive: 0x0a0b06 });

  // ---- пистолетът ----
  const slide = new THREE.Group();
  slide.add(box(0.032, 0.034, 0.165, gunMetal, 0, 0.022, -0.025));          // плъзгачът
  for (let i = 0; i < 6; i++) slide.add(box(0.034, 0.026, 0.003, dark, 0, 0.022, 0.035 + i * 0.006)); // нарези
  slide.add(box(0.012, 0.004, 0.025, dark, 0.017, 0.03, -0.035));           // прозорчето за гилзите
  slide.add(box(0.006, 0.009, 0.008, dark, 0, 0.043, -0.1));                // мерник отпред
  slide.add(box(0.02, 0.008, 0.008, dark, 0, 0.043, 0.05));                  // мерник отзад
  g.add(slide);
  g.add(box(0.028, 0.02, 0.13, gunMetal, 0, -0.006, -0.015));                // рамката
  const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.01, 8), blackMat);
  muzzle.rotation.x = Math.PI / 2;
  muzzle.position.set(0, 0.024, -0.108);
  g.add(muzzle);
  g.add(box(0.012, 0.016, 0.012, dark, 0, 0.035, 0.062));                  // ударникът
  const handle = box(0.03, 0.105, 0.042, grip, 0, -0.058, 0.04);
  handle.rotation.x = 0.2;
  g.add(handle);
  g.add(box(0.032, 0.01, 0.046, dark, 0, -0.11, 0.052));                   // дъното на пълнителя
  g.add(box(0.004, 0.035, 0.045, gunMetal, 0, -0.028, -0.002));            // предпазителят
  g.add(box(0.005, 0.022, 0.006, dark, 0, -0.024, 0.004));                 // спусъкът

  // ---- дясната ръка (хваща ръкохватката) ----
  const rh = new THREE.Group();
  rh.add(box(0.05, 0.095, 0.07, skin, 0.004, -0.062, 0.05));                // дланта около ръкохватката
  for (let i = 0; i < 3; i++) {
    rh.add(box(0.046, 0.022, 0.026, skin, 0.002, -0.05 - i * 0.026, 0.01)); // пръстите отпред
  }
  rh.add(box(0.012, 0.013, 0.05, skin, 0.018, -0.026, -0.012));            // показалецът — до спусъка
  const thumb = box(0.014, 0.016, 0.055, skin, -0.022, -0.012, 0.03);       // палецът отляво
  thumb.rotation.y = 0.15;
  rh.add(thumb);
  rh.add(box(0.06, 0.055, 0.06, skin, 0.004, -0.115, 0.1));               // китката
  const arm = box(0.078, 0.078, 0.38, sleeve, 0.02, -0.17, 0.3);            // ръкавът
  arm.rotation.x = 0.32;
  arm.rotation.y = -0.15;
  rh.add(arm);
  g.add(rh);

  // ---- лявата ръка (подпира отдолу) ----
  const lh = new THREE.Group();
  lh.add(box(0.035, 0.05, 0.08, skin, -0.035, -0.085, 0.045));              // дланта отляво
  lh.add(box(0.06, 0.02, 0.07, skin, -0.012, -0.112, 0.045));               // пръстите отдолу
  const lthumb = box(0.014, 0.014, 0.05, skin, -0.022, -0.035, 0.035);
  lthumb.rotation.y = -0.1;
  lh.add(lthumb);
  const larm = box(0.078, 0.078, 0.4, sleeve, -0.12, -0.17, 0.27);
  larm.rotation.x = 0.3;
  larm.rotation.y = 0.55;
  lh.add(larm);
  g.add(lh);

  return { group: g, slide };
}

// =====================================================
//  ЧУДОВИЩЕТО (Обект 02) — от резервоар 3 в лабораторията
//  По-голямо и по-тежко от първото. ЧЕРНО, с червени пукнатини, които
//  леко светят, и червено разкъсано месо. Шевове и скоби от операциите.
//  ВИЖДА: шест червени очи, които светят в тъмното. Две малки изсъхнали ръчички на гърдите,
//  костни шипове по гърба и раменете, маркучи от резервоара.
//  Ставите са същите като на първото — за да ползва същите движения.
// =====================================================
export const MONSTER2_SCALE = 1.14; // (по-високо не може — тавана е на 3 м; затова е много по-широко)

// Черна кожа с червени пукнатини (пукнатините леко светят в тъмното)
function blackSkinTex(cracks) {
  return makeTexture(64, 64, (g, w, h) => {
    g.fillStyle = '#0d0a0a';
    g.fillRect(0, 0, w, h);
    // по-светли (сиви) петна — "мокър" блясък
    for (let i = 0; i < 14; i++) {
      g.fillStyle = 'rgba(70, 60, 60, 0.35)';
      g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 6, 1 + Math.random() * 3);
    }
    // червените пукнатини
    g.lineWidth = 1;
    for (let i = 0; i < cracks; i++) {
      g.strokeStyle = Math.random() < 0.5 ? '#c0160c' : '#7a0a06';
      g.beginPath();
      let x = Math.random() * w;
      let y = Math.random() * h;
      g.moveTo(x, y);
      for (let k = 0; k < 5; k++) {
        x += (Math.random() - 0.5) * 16;
        y += (Math.random() - 0.3) * 14;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    // червени мокри петна (кръв)
    for (let i = 0; i < 6; i++) {
      g.fillStyle = 'rgba(150, 10, 6, 0.85)';
      const x = Math.random() * w;
      const y = Math.random() * h;
      g.fillRect(x, y, 2 + Math.random() * 4, 2 + Math.random() * 3);
      g.fillRect(x + 1, y, 1, 5 + Math.random() * 12);
    }
    addNoise(g, w, h, 12);
  });
}

// Сурово червено месо (там, където кожата е разкъсана)
function fleshTex(dark) {
  return makeTexture(64, 64, (g, w, h) => {
    g.fillStyle = dark ? '#3e0c0a' : '#6a1a14';
    g.fillRect(0, 0, w, h);
    // мускулните влакна (надлъжни ивици)
    for (let i = 0; i < 26; i++) {
      g.fillStyle = Math.random() < 0.5 ? 'rgba(150, 46, 36, 0.55)' : 'rgba(90, 18, 14, 0.6)';
      const x = Math.random() * w;
      g.fillRect(x, 0, 1 + Math.random() * 2, h);
    }
    // бели сухожилия
    for (let i = 0; i < 5; i++) {
      g.fillStyle = 'rgba(210, 190, 170, 0.45)';
      g.fillRect(Math.random() * w, Math.random() * h, 1, 8 + Math.random() * 14);
    }
    // мокри черни петна кръв
    for (let i = 0; i < 12; i++) {
      g.fillStyle = 'rgba(20, 2, 2, 0.75)';
      g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 6, 2 + Math.random() * 8);
    }
    addNoise(g, w, h, 26);
  });
}

// Белези — бледа, опъната тъкан с шевове и метални скоби
function scarTex() {
  return makeTexture(64, 64, (g, w, h) => {
    g.fillStyle = '#161010';
    g.fillRect(0, 0, w, h);
    for (let k = 0; k < 3; k++) {
      const y = 10 + k * 20 + Math.random() * 6;
      g.fillStyle = '#b0140a';
      g.fillRect(0, y, w, 2);                        // разрезът (червен)
      for (let x = 2; x < w; x += 6) {
        g.fillStyle = '#b8b8b0';
        g.fillRect(x, y - 3, 2, 8);                  // скобите
      }
    }
    for (let i = 0; i < 10; i++) {
      g.fillStyle = 'rgba(90, 8, 6, 0.8)';
      const x = Math.random() * w;
      const y = Math.random() * h;
      g.fillRect(x, y, 2, 6 + Math.random() * 14);   // кръвта тече
    }
    addNoise(g, w, h, 24);
  });
}

export function makeMonster2() {
  // черна кожа: картинката е и "светещата" карта — само червените пукнатини светят
  const skinTex = blackSkinTex(9);
  const darkTex = blackSkinTex(4);
  const flesh = new THREE.MeshLambertMaterial({ map: skinTex, emissiveMap: skinTex, emissive: 0x8a1810 });
  const darkFlesh = new THREE.MeshLambertMaterial({ map: darkTex, emissiveMap: darkTex, emissive: 0x6a1008 });
  const raw = new THREE.MeshLambertMaterial({ map: fleshTex(false), emissive: 0x1a0202 }); // разкъсано месо
  const scarT = scarTex();
  const scar = new THREE.MeshLambertMaterial({ map: scarT, emissiveMap: scarT, emissive: 0x501008 });
  const blood = new THREE.MeshLambertMaterial({ color: 0x9a0a06, emissive: 0x240202 });
  const darkBlood = new THREE.MeshLambertMaterial({ color: 0x3a0202 });
  const boneMat = new THREE.MeshLambertMaterial({ color: 0x241c1c });   // черни шипове
  const bladeMat = new THREE.MeshLambertMaterial({ color: 0x2e2424 });  // черни остриета
  const teethMat = new THREE.MeshLambertMaterial({ color: 0xd8cca0 });
  const mouthMat = new THREE.MeshBasicMaterial({ color: 0x0a0101 });
  const steel = new THREE.MeshLambertMaterial({ color: 0x55585a });
  const tubeMat = new THREE.MeshLambertMaterial({ color: 0x1e1c1a });
  // очите светят сами (MeshBasic) — виждаш ги в пълна тъмнина
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2412 });

  const outer = new THREE.Group();
  const root = new THREE.Group();
  root.scale.setScalar(MONSTER2_SCALE);
  outer.add(root);

  function drip(parent, x, y, z, len) {
    parent.add(box(0.018, len, 0.018, blood, x, y - len / 2, z));
  }
  function spike(parent, x, y, z, len, rx, rz = 0, r = 0.05) {
    const s = new THREE.Mesh(new THREE.ConeGeometry(r, len, 5), boneMat);
    s.position.set(x, y, z);
    s.rotation.set(rx, 0, rz);
    parent.add(s);
    return s;
  }

  // ---- краката — дебели, с костен шип отзад на прасеца ----
  function leg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.2, 1.1, 0);
    hip.add(box(0.27, 0.56, 0.28, flesh, 0, -0.28, 0));
    hip.add(box(0.2, 0.12, 0.22, scar, 0, -0.5, 0.03));           // коляното
    const knee = new THREE.Group();
    knee.position.set(0, -0.55, 0);
    knee.add(box(0.2, 0.58, 0.21, side < 0 ? darkFlesh : flesh, 0, -0.29, 0));
    spike(knee, 0, -0.12, -0.16, 0.26, -2.3, 0, 0.04);              // шип назад
    knee.add(box(0.24, 0.08, 0.42, darkFlesh, 0, -0.56, 0.12));     // огромно ходило
    for (const x of [-0.07, 0, 0.07]) {
      const c = box(0.035, 0.04, 0.16, bladeMat, x, -0.58, 0.38);   // нокти
      c.rotation.x = 0.3;
      knee.add(c);
    }
    root.add(hip);
    hip.add(knee);
    return { hip, knee };
  }
  const legL = leg(-1);
  const legR = leg(1);

  // ---- тялото — широко, с гърбица ----
  const torso = new THREE.Group();
  torso.position.set(0, 1.1, 0);
  root.add(torso);
  torso.add(box(0.52, 0.26, 0.32, darkFlesh, 0, 0.05, 0));         // таз
  torso.add(box(0.42, 0.38, 0.28, scar, 0, 0.31, 0));               // корем — зашит
  torso.add(box(0.5, 0.3, 0.02, raw, 0, 0.62, 0.228));              // разкъсаното червено месо на гърдите
  torso.add(box(0.88, 0.6, 0.46, flesh, 0, 0.72, 0));               // гърди
  // разтворен гръден кош отпред — ребрата стърчат навън
  torso.add(box(0.34, 0.36, 0.02, mouthMat, 0, 0.7, 0.238));
  for (let i = 0; i < 5; i++) {
    for (const s of [-1, 1]) {
      const rib = box(0.2, 0.03, 0.03, darkBlood, s * 0.13, 0.56 + i * 0.075, 0.25);
      rib.rotation.y = s * 0.5;
      torso.add(rib);
    }
  }
  // кръв от гърдите надолу
  for (const [x, len] of [[-0.3, 0.5], [-0.12, 0.7], [0.1, 0.45], [0.28, 0.6]]) {
    torso.add(box(0.04, len, 0.014, blood, x, 0.98 - len / 2, 0.234));
  }
  // гърбицата
  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 6), darkFlesh);
  hump.position.set(0, 0.92, -0.2);
  hump.scale.set(1.2, 0.8, 0.9);
  torso.add(hump);
  // костни шипове по гръбнака — големи, извити назад
  for (let i = 0; i < 9; i++) {
    spike(torso, (i % 2 ? 0.05 : -0.05), 0.2 + i * 0.11, -0.25 - Math.sin(i / 3) * 0.08, 0.2 + (i % 3) * 0.1, -1.0 - i * 0.04);
  }
  // шипове на раменете
  for (const s of [-1, 1]) {
    spike(torso, s * 0.4, 1.06, -0.04, 0.34, -0.2, -s * 0.5, 0.06);
    spike(torso, s * 0.3, 1.04, -0.14, 0.24, -0.6, -s * 0.3, 0.05);
  }
  // маркучите от резервоара — още висят от гърба му
  for (const [x, len, z] of [[-0.22, 0.9, -0.3], [0.05, 1.2, -0.33], [0.24, 0.7, -0.28]]) {
    torso.add(box(0.035, len, 0.035, tubeMat, x, 0.85 - len / 2, z));
    torso.add(box(0.06, 0.08, 0.06, steel, x, 0.85 - len, z));     // скъсаният накрайник
    torso.add(box(0.07, 0.05, 0.07, steel, x, 0.86, z + 0.02));    // забит в месото
  }
  // скоби по корема
  for (let i = 0; i < 6; i++) torso.add(box(0.012, 0.05, 0.012, steel, -0.15 + i * 0.06, 0.3, 0.145));

  // две малки изсъхнали ръчички на гърдите (потрепват)
  const extra = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group();
    e.position.set(s * 0.18, 0.5, 0.22);
    e.add(box(0.05, 0.22, 0.05, raw, 0, -0.11, 0.02));
    const fore = new THREE.Group();
    fore.position.set(0, -0.22, 0.02);
    fore.rotation.x = -0.9;
    fore.add(box(0.04, 0.2, 0.04, raw, 0, -0.1, 0));
    for (let i = 0; i < 3; i++) fore.add(box(0.01, 0.07, 0.01, bladeMat, -0.012 + i * 0.012, -0.23, 0.01));
    e.add(fore);
    e.rotation.set(-0.4, 0, s * 0.2);
    torso.add(e);
    extra.push(e);
  }

  // ---- вратът и главата ----
  const neck = new THREE.Group();
  neck.position.set(0, 0.95, 0.04);
  torso.add(neck);
  neck.add(box(0.26, 0.24, 0.26, flesh, 0, 0.1, 0));
  neck.add(box(0.04, 0.22, 0.02, blood, 0.05, 0.1, 0.13));
  const head = new THREE.Group();
  head.position.set(0, 0.22, 0.04);
  neck.add(head);
  head.add(box(0.38, 0.3, 0.36, darkFlesh, 0, 0.14, 0.02));         // черепът — широк
  head.add(box(0.3, 0.12, 0.3, boneMat, 0, 0.32, -0.02));            // голата кост отгоре
  head.add(box(0.02, 0.13, 0.31, darkBlood, 0.04, 0.32, -0.02));     // пукнатина в костта
  head.add(box(0.32, 0.05, 0.05, scar, 0, 0.26, 0.18));              // вежди от белези
  // ШЕСТ ОЧИ — две големи, четири по-малки (несиметрично)
  for (const [x, y, s] of [
    [-0.08, 0.22, 0.05], [0.08, 0.22, 0.05],
    [-0.15, 0.27, 0.03], [0.15, 0.26, 0.032],
    [-0.11, 0.16, 0.025], [0.13, 0.15, 0.028],
  ]) {
    head.add(box(s + 0.03, s + 0.03, 0.02, mouthMat, x, y, 0.195));  // хлътнала очна ябълка
    head.add(box(s, s, 0.02, eyeMat, x, y, 0.205));
  }
  // горните зъби — дълги, криви
  head.add(box(0.32, 0.07, 0.1, mouthMat, 0, 0.03, 0.14));
  for (let i = 0; i < 9; i++) {
    const t = box(0.022, 0.07 + (i % 3) * 0.03, 0.024, teethMat, -0.13 + i * 0.0325, 0.0, 0.19);
    t.rotation.z = (Math.random() - 0.5) * 0.5;
    head.add(t);
  }
  // костни "щипки" отстрани на устата (като на паяк)
  for (const s of [-1, 1]) {
    const m = new THREE.Group();
    m.position.set(s * 0.19, 0.04, 0.12);
    m.rotation.set(0.5, 0, s * 0.35);
    m.add(box(0.03, 0.03, 0.18, boneMat, 0, 0, 0.08));
    const tip = box(0.025, 0.025, 0.12, bladeMat, -s * 0.03, -0.02, 0.2);
    tip.rotation.y = -s * 0.7;
    m.add(tip);
    head.add(m);
  }
  // долната челюст — огромна, отваря се широко
  const jaw = new THREE.Group();
  jaw.position.set(0, 0.03, -0.02);
  head.add(jaw);
  jaw.add(box(0.33, 0.07, 0.3, darkFlesh, 0, -0.06, 0.1));
  jaw.add(box(0.27, 0.04, 0.24, mouthMat, 0, -0.015, 0.11));
  for (let i = 0; i < 8; i++) {
    const t = box(0.022, 0.07, 0.024, teethMat, -0.115 + i * 0.033, 0.02, 0.23);
    t.rotation.z = (Math.random() - 0.5) * 0.5;
    jaw.add(t);
  }
  jaw.add(box(0.26, 0.025, 0.04, blood, 0, -0.1, 0.22));
  drip(jaw, -0.09, -0.1, 0.23, 0.3);
  drip(jaw, 0.02, -0.1, 0.235, 0.42);
  drip(jaw, 0.1, -0.1, 0.225, 0.22);

  // ---- ръцете — дълги и дебели, с костни остриета вместо пръсти ----
  function arm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.5, 0.84, 0);
    torso.add(shoulder);
    shoulder.add(box(0.22, 0.68, 0.22, flesh, 0, -0.34, 0));
    shoulder.add(box(0.24, 0.12, 0.24, scar, 0, -0.08, 0));
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.66, 0);
    shoulder.add(elbow);
    elbow.add(box(0.18, 0.72, 0.18, side < 0 ? darkFlesh : flesh, 0, -0.36, 0));
    elbow.add(box(0.2, 0.3, 0.2, blood, 0, -0.6, 0));                 // в кръв до лакътя
    if (side > 0) {
      // скъсан метален ремък от резервоара — с парче верига
      elbow.add(box(0.24, 0.1, 0.24, steel, 0, -0.5, 0));
      for (let i = 0; i < 3; i++) elbow.add(box(0.03, 0.07, 0.03, steel, 0.1, -0.6 - i * 0.07, 0.05));
    }
    elbow.add(box(0.22, 0.16, 0.08, darkFlesh, 0, -0.8, 0));          // дланта
    // три дълги костни остриета
    for (let i = 0; i < 3; i++) {
      const f = new THREE.Group();
      f.position.set(-0.07 + i * 0.07, -0.86, 0);
      f.rotation.x = 0.2 + i * 0.06;
      f.add(box(0.04, 0.2, 0.04, darkFlesh, 0, -0.1, 0));
      const b = box(0.03, 0.42, 0.025, bladeMat, 0, -0.38, 0.02);
      b.rotation.x = 0.12;
      f.add(b);
      f.add(box(0.032, 0.1, 0.027, blood, 0, -0.52, 0.04));            // окървавени върхове
      elbow.add(f);
    }
    drip(elbow, 0.04, -0.88, 0.04, 0.26);
    return { shoulder, elbow };
  }
  const armL = arm(-1);
  const armR = arm(1);

  return bakeRig({
    group: outer, body: root, scale: MONSTER2_SCALE, torso, neck, head, jaw, armL, armR, legL, legR,
    eyeMat, extra,
  });
}

// ---------- АНТИДОТЪТ (М-7) ----------
// Спринцовка (лежи по X), иглата е към +X. Течността свети.
function syringeMesh(liquidMat) {
  const g = new THREE.Group();
  const glass = new THREE.MeshLambertMaterial({ color: 0xd8e8e0, transparent: true, opacity: 0.35 });
  const steel = new THREE.MeshLambertMaterial({ color: 0xc0c4c4, emissive: 0x202020 });
  const black = new THREE.MeshLambertMaterial({ color: 0x1a1a1a });
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.11, 10), glass);
  tube.rotation.z = Math.PI / 2;
  g.add(tube);
  const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.085, 8), liquidMat);
  liq.rotation.z = Math.PI / 2;
  liq.position.x = 0.01;
  g.add(liq);
  g.add(box(0.006, 0.006, 0.006, black, -0.04, 0, 0));                 // буталото
  g.add(box(0.05, 0.004, 0.004, steel, -0.075, 0, 0));                 // прътът
  g.add(box(0.004, 0.03, 0.03, black, -0.1, 0, 0));                    // за палеца
  g.add(box(0.004, 0.012, 0.045, black, -0.052, 0, 0));                // "ушите"
  const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.06, 4), steel);
  needle.rotation.z = Math.PI / 2;
  needle.position.x = 0.085;
  g.add(needle);
  return g;
}
const antidoteLiquid = new THREE.MeshBasicMaterial({ color: 0x9cff38 });

// Спринцовката в метална табличка (на бюрото в лабораторията)
export function makeSyringe() {
  const g = new THREE.Group();
  const tray = new THREE.MeshLambertMaterial({ color: 0x8a8e8c });
  g.add(box(0.28, 0.015, 0.12, tray, 0, 0.0075, 0));
  g.add(box(0.28, 0.025, 0.01, tray, 0, 0.012, -0.055));
  g.add(box(0.28, 0.025, 0.01, tray, 0, 0.012, 0.055));
  const s = syringeMesh(antidoteLiquid);
  s.position.set(0.01, 0.028, 0);
  s.scale.setScalar(1.5);
  g.add(s);
  // етикетче "M-7"
  const tag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.07, 0.035),
    new THREE.MeshLambertMaterial({
      emissive: 0x151515,
      map: makeTexture(64, 32, (c, w, h) => {
        c.fillStyle = '#e8e0c8';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#a01818';
        c.font = 'bold 18px Arial';
        c.textAlign = 'center';
        c.fillText('M-7', w / 2, 23);
      }),
    })
  );
  tag.rotation.x = -Math.PI / 2;
  tag.position.set(-0.08, 0.017, 0.03);
  g.add(tag);
  return g;
}

// Само спринцовката (забита в чудовището след сцената)
export function makeSyringeSmall() {
  const s = syringeMesh(new THREE.MeshBasicMaterial({ color: 0x3a5a18 })); // вече е празна
  s.scale.setScalar(1.6);
  return s;
}

// Спринцовката в ръката (от първо лице): иглата е напред (-Z), хваната като нож
export function makeFPSyringe() {
  const g = new THREE.Group();
  const skin = new THREE.MeshLambertMaterial({ color: 0x9a7a62, emissive: 0x140e0a });
  const sleeve = new THREE.MeshLambertMaterial({ color: 0x434a2e, emissive: 0x0a0b06 });
  const s = syringeMesh(antidoteLiquid);
  s.rotation.y = Math.PI / 2;        // иглата сочи към -Z
  s.scale.setScalar(1.5);
  g.add(s);
  // юмрукът около стъклото
  g.add(box(0.05, 0.06, 0.07, skin, 0.004, -0.012, 0.04));
  for (let i = 0; i < 4; i++) g.add(box(0.012, 0.03, 0.06, skin, -0.022 + i * 0.014, -0.032, 0.03));
  g.add(box(0.016, 0.018, 0.05, skin, -0.026, 0.012, 0.06));           // палецът — на буталото
  g.add(box(0.06, 0.055, 0.06, skin, 0.006, -0.03, 0.1));              // китката
  const arm = box(0.078, 0.078, 0.36, sleeve, 0.03, -0.07, 0.28);
  arm.rotation.x = 0.25;
  arm.rotation.y = -0.2;
  g.add(arm);
  return g;
}

// Кутийка с патрони 9x18 (за Макаров)
export function makeAmmoPack() {
  const g = new THREE.Group();
  const cardboard = new THREE.MeshLambertMaterial({
    emissive: 0x0c0c08,
    map: makeTexture(32, 16, (c, w, h) => {
      c.fillStyle = '#6a6a3a';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#e0d8b0';
      c.font = 'bold 8px Arial';
      c.fillText('9x18', 4, 11);
      addNoise(c, w, h, 20);
    }),
  });
  const brass = new THREE.MeshLambertMaterial({ color: 0xc8a040, emissive: 0x2a1e06 });
  g.add(box(0.16, 0.055, 0.1, cardboard, 0, 0.0275, 0));
  // няколко патрона са паднали навън
  for (const [x, z, r] of [[0.11, 0.03, 0.4], [0.13, -0.02, 1.3], [-0.12, 0.05, 2.2]]) {
    const b = box(0.012, 0.012, 0.03, brass, x, 0.006, z);
    b.rotation.y = r;
    g.add(b);
  }
  return g;
}


// =====================================================
//  ЕТАП 21: частите за бомбата, поддръжката, количката
// =====================================================

// Будилник (две звънчета отгоре). Гледа към +Z.
export function makeAlarmClock() {
  const g = new THREE.Group();
  const metal = new THREE.MeshLambertMaterial({ color: 0x9a2a20, emissive: 0x1a0604 });
  const chrome = new THREE.MeshLambertMaterial({ color: 0xb8b8b0, emissive: 0x1a1a1a });
  const face = new THREE.MeshLambertMaterial({
    emissive: 0x181818,
    map: makeTexture(32, 32, (c, w, h) => {
      c.fillStyle = '#efe8d0';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#1a1a1a';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        c.fillRect(16 + Math.sin(a) * 12, 16 - Math.cos(a) * 12, 2, 2);
      }
      c.fillRect(15, 7, 2, 10);   // стрелките
      c.fillRect(16, 15, 8, 2);
    }),
  });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.045, 16), metal);
  body.rotation.x = Math.PI / 2;
  body.position.y = 0.085;
  g.add(body);
  const f = new THREE.Mesh(new THREE.CircleGeometry(0.052, 16), face);
  f.position.set(0, 0.085, 0.0231);
  g.add(f);
  for (const s of [-1, 1]) {
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), chrome);
    bell.position.set(s * 0.04, 0.145, 0);
    bell.rotation.z = -s * 0.5;
    g.add(bell);
    g.add(box(0.008, 0.03, 0.008, chrome, s * 0.04, 0.012, 0));  // крачета
  }
  g.add(box(0.06, 0.006, 0.006, chrome, 0, 0.16, 0));
  return g;
}

// Метална кутия на стената "EXPLOSIVES" (вратичката се отваря). Гледа към +Z.
export function makeExplosivesBox() {
  const g = new THREE.Group();
  const red = new THREE.MeshLambertMaterial({ color: 0x8a1a14 });
  const dark = new THREE.MeshLambertMaterial({ color: 0x1a1816 });
  g.add(box(0.6, 0.7, 0.26, red, 0, 0, 0));
  g.add(box(0.54, 0.64, 0.02, dark, 0, 0, 0.12));
  // вътре: детонаторът (сив цилиндър с жици)
  const det = new THREE.Group();
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 8), new THREE.MeshLambertMaterial({ color: 0xa8a8a0, emissive: 0x161616 }));
  tube.rotation.z = Math.PI / 2;
  det.add(tube);
  det.add(box(0.12, 0.006, 0.006, new THREE.MeshLambertMaterial({ color: 0xc02020 }), 0.1, 0.01, 0));
  det.add(box(0.12, 0.006, 0.006, new THREE.MeshLambertMaterial({ color: 0x2040c0 }), 0.1, -0.01, 0));
  det.position.set(0, -0.12, 0.05);
  det.userData.dynamic = true;
  g.add(det);
  g.add(box(0.5, 0.02, 0.2, dark, 0, -0.15, 0.02));               // рафтче
  // вратичката (панта отляво)
  const door = new THREE.Group();
  door.position.set(-0.3, 0, 0.14);
  const dp = box(0.6, 0.7, 0.03, red, 0.3, 0, 0);
  door.add(dp);
  const label = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.13),
    new THREE.MeshLambertMaterial({
      emissive: 0x141414,
      map: makeTexture(128, 36, (c, w, h) => {
        c.fillStyle = '#e8d070';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#1a1a1a';
        c.font = 'bold 20px Arial';
        c.textAlign = 'center';
        c.fillText('EXPLOSIVES', w / 2, 25);
      }),
    })
  );
  label.position.set(0.3, 0.18, 0.017);
  door.add(label);
  door.add(box(0.04, 0.08, 0.04, dark, 0.52, -0.05, 0.03));        // дръжката
  door.userData.dynamic = true;
  g.add(door);
  return { group: g, door, detonator: det };
}

// Чантата на сапьора с тротилов блок (лежи на пода)
export function makeSapperBag() {
  const g = new THREE.Group();
  const canvas = new THREE.MeshLambertMaterial({ color: 0x4a5232 });
  g.add(box(0.42, 0.18, 0.28, canvas, 0, 0.09, 0));
  const lid = box(0.42, 0.04, 0.3, canvas, 0, 0.22, -0.16);         // отворен капак
  lid.rotation.x = -0.9;
  g.add(lid);
  const tnt = new THREE.Group();
  const block = box(0.2, 0.06, 0.1, new THREE.MeshLambertMaterial({
    emissive: 0x141006,
    map: makeTexture(32, 16, (c, w, h) => {
      c.fillStyle = '#b89a50';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#2a2010';
      c.font = 'bold 8px Arial';
      c.fillText('TNT', 9, 11);
    }),
  }), 0, 0, 0);
  tnt.add(block);
  tnt.position.set(0.05, 0.21, 0.05);
  tnt.rotation.set(-0.3, 0.3, 0);
  tnt.userData.dynamic = true;
  g.add(tnt);
  return { group: g, tnt };
}

// Сглобената бомба (тротил + будилник + детонатор, с тиксо). Мига червено.
export function makeBomb() {
  const g = new THREE.Group();
  g.add(box(0.24, 0.08, 0.12, new THREE.MeshLambertMaterial({ color: 0xb89a50 }), 0, 0.04, 0));
  g.add(box(0.25, 0.085, 0.02, new THREE.MeshLambertMaterial({ color: 0x8a8a80 }), 0, 0.045, 0.03)); // тиксото
  const clock = makeAlarmClock();
  clock.scale.setScalar(0.8);
  clock.position.set(0.0, 0.08, -0.02);
  g.add(clock);
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xff2010 });
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 4), ledMat);
  led.position.set(0.09, 0.09, 0.04);
  g.add(led);
  g.add(box(0.2, 0.005, 0.005, new THREE.MeshLambertMaterial({ color: 0xc02020 }), 0.02, 0.085, 0.06));
  return { group: g, ledMat };
}

// Голям котел (поддръжката). Цилиндър, изправен.
export function makeBoiler() {
  const g = new THREE.Group();
  const body = new THREE.MeshLambertMaterial({ color: 0x5a5e5a });
  const dark = new THREE.MeshLambertMaterial({ color: 0x2a2826 });
  const c = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 2.5, 16), body);
  c.position.y = 1.3;
  g.add(c);
  for (const y of [0.3, 1.3, 2.4]) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.14, 1.14, 0.08, 16), dark);
    ring.position.y = y;
    g.add(ring);
  }
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 12), new THREE.MeshLambertMaterial({ color: 0xe2dccb, emissive: 0x141210 }));
  dial.rotation.x = Math.PI / 2;
  dial.position.set(0, 1.7, 1.12);
  g.add(dial);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.5, 10), dark);
  pipe.position.y = 2.75;
  g.add(pipe);
  return g;
}

// Главният газов кран — табло на стената с голямо колело и уред (гледа към +Z)
export function makeGasMain() {
  const g = new THREE.Group();
  const pipeMat = new THREE.MeshLambertMaterial({ color: 0xa08020 });     // жълти газови тръби
  const iron = new THREE.MeshLambertMaterial({ color: 0x2a2826 });
  const red = new THREE.MeshLambertMaterial({ color: 0x9a1a14 });
  g.add(box(1.6, 1.4, 0.1, iron, 0, 1.4, 0.05));
  for (const y of [0.9, 1.9]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.4, 10), pipeMat);
    p.rotation.z = Math.PI / 2;
    p.position.set(0, y, 0.22);
    g.add(p);
  }
  const vert = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.0, 10), pipeMat);
  vert.position.set(0, 1.4, 0.22);
  g.add(vert);
  g.add(box(0.3, 0.3, 0.3, pipeMat, 0, 1.4, 0.22));
  const wheel = new THREE.Group();
  wheel.position.set(0, 1.4, 0.52);
  wheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 6, 20), red));
  for (let k = 0; k < 3; k++) {
    const sp = box(0.6, 0.04, 0.04, red, 0, 0, 0);
    sp.rotation.z = (k * Math.PI) / 3;
    wheel.add(sp);
  }
  wheel.userData.dynamic = true;
  g.add(wheel);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 6), iron);
  stem.rotation.x = Math.PI / 2;
  stem.position.set(0, 1.4, 0.38);
  g.add(stem);
  // уредът (стрелката ще се вдигне)
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 14), new THREE.MeshLambertMaterial({ color: 0xe2dccb, emissive: 0x161410 }));
  dial.rotation.x = Math.PI / 2;
  dial.position.set(0.55, 1.75, 0.12);
  g.add(dial);
  const needle = new THREE.Group();
  needle.position.set(0.55, 1.75, 0.15);
  needle.add(box(0.015, 0.12, 0.01, red, 0, 0.05, 0));
  needle.rotation.z = 1.3;
  needle.userData.dynamic = true;
  g.add(needle);
  const label = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.2),
    new THREE.MeshLambertMaterial({
      emissive: 0x141414,
      map: makeTexture(160, 36, (c, w, h) => {
        c.fillStyle = '#e8d070';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#1a1a1a';
        c.font = 'bold 14px Arial';
        c.textAlign = 'center';
        c.fillText('GAS MAIN', w / 2, 15);
        c.font = 'bold 11px Arial';
        c.fillText('INCINERATOR No.2', w / 2, 30);
      }),
    })
  );
  label.position.set(-0.3, 2.3, 0.11);
  g.add(label);
  return { group: g, wheel, needle };
}

// Работна маса с инструменти (дълга по X)
export function makeWorkbench() {
  const g = new THREE.Group();
  const wood = new THREE.MeshLambertMaterial({ color: 0x5a4028 });
  const iron = new THREE.MeshLambertMaterial({ color: 0x2a2826 });
  g.add(box(2.4, 0.08, 0.8, wood, 0, 0.9, 0));
  for (const [x, z] of [[-1.1, -0.32], [1.1, -0.32], [-1.1, 0.32], [1.1, 0.32]]) g.add(box(0.07, 0.88, 0.07, iron, x, 0.44, z));
  g.add(box(2.3, 0.04, 0.7, wood, 0, 0.25, 0));
  g.add(box(0.18, 0.14, 0.2, iron, -0.9, 1.01, 0.1));                   // менгеме
  g.add(box(0.3, 0.03, 0.05, new THREE.MeshLambertMaterial({ color: 0x8a8a84 }), 0.2, 0.955, 0.1)); // гаечен ключ
  g.add(box(0.12, 0.1, 0.25, new THREE.MeshLambertMaterial({ color: 0x9a2a20 }), 0.7, 0.99, -0.1)); // кутия
  return g;
}

// Парчета бетон (след взрива) — малки, разпилени
export function makeDebris(n = 10) {
  const g = new THREE.Group();
  const m = new THREE.MeshLambertMaterial({ color: 0x6a6660 });
  for (let i = 0; i < n; i++) {
    const s = 0.12 + Math.random() * 0.35;
    const b = box(s, s * 0.6, s * 0.9, m, (Math.random() - 0.5) * 4, s * 0.3, (Math.random() - 0.5) * 4);
    b.rotation.set(Math.random(), Math.random() * 3, Math.random());
    g.add(b);
  }
  return g;
}

// =====================================================
//  КРАЯТ: навън — входът на базата, сняг, планини, хеликоптери, войници
// =====================================================

// Войник (спасител): каска, униформа. pose: 'stand' или 'lean' (наведен над теб).
// Гледа към +Z. Връща { group, legL, legR, armL, armR, torso } за анимация.
export function makeSoldier(pose = 'stand') {
  const g = new THREE.Group();
  const olive = new THREE.MeshLambertMaterial({ color: 0x4e5634 });
  const dark = new THREE.MeshLambertMaterial({ color: 0x2a2c22 });
  const skin = new THREE.MeshLambertMaterial({ color: 0xc09070 });
  const helmetMat = new THREE.MeshLambertMaterial({ color: 0x3e4a2c });
  const boots = new THREE.MeshLambertMaterial({ color: 0x141412 });
  function leg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.1, 0.9, 0);
    hip.add(box(0.15, 0.48, 0.17, olive, 0, -0.24, 0));
    const knee = new THREE.Group();
    knee.position.y = -0.46;
    knee.add(box(0.14, 0.44, 0.15, olive, 0, -0.22, 0));
    knee.add(box(0.15, 0.1, 0.28, boots, 0, -0.42, 0.05));
    hip.add(knee);
    g.add(hip);
    return { hip, knee };
  }
  const legL = leg(-1);
  const legR = leg(1);
  const torso = new THREE.Group();
  torso.position.y = 0.9;
  g.add(torso);
  torso.add(box(0.42, 0.58, 0.24, olive, 0, 0.3, 0));
  torso.add(box(0.44, 0.08, 0.26, dark, 0, 0.04, 0));              // колан
  torso.add(box(0.3, 0.3, 0.06, dark, 0, 0.38, 0.14));               // жилетка с джобове
  const head = new THREE.Group();
  head.position.y = 0.66;
  torso.add(head);
  head.add(box(0.2, 0.24, 0.22, skin, 0, 0.12, 0));
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), helmetMat);
  helmet.position.y = 0.2;
  helmet.scale.set(1, 0.85, 1.05);
  head.add(helmet);
  head.add(box(0.34, 0.03, 0.36, helmetMat, 0, 0.2, 0));             // периферията
  head.add(box(0.05, 0.03, 0.02, dark, -0.05, 0.14, 0.111));          // очи
  head.add(box(0.05, 0.03, 0.02, dark, 0.05, 0.14, 0.111));
  function arm(side) {
    const sh = new THREE.Group();
    sh.position.set(side * 0.27, 0.54, 0);
    sh.add(box(0.12, 0.34, 0.13, olive, 0, -0.17, 0));
    const el = new THREE.Group();
    el.position.y = -0.33;
    el.add(box(0.11, 0.3, 0.12, olive, 0, -0.15, 0));
    el.add(box(0.1, 0.1, 0.1, skin, 0, -0.33, 0));
    sh.add(el);
    torso.add(sh);
    return { sh, el };
  }
  const armL = arm(-1);
  const armR = arm(1);
  if (pose === 'lean') {
    // на колене, наведен напред (над теб)
    g.position.y = 0;
    for (const l of [legL, legR]) {
      l.hip.rotation.x = -1.4;
      l.knee.rotation.x = 1.9;
    }
    torso.position.y = 0.55;
    torso.rotation.x = 0.75;
    head.rotation.x = 0.35;
    armL.sh.rotation.x = -0.9;
    armR.sh.rotation.x = -1.2;
    armR.el.rotation.x = -0.6;
  }
  return { group: g, legL, legR, armL, armR, torso, head };
}

// Хеликоптер (тежък транспортен, маслинен). Гледа към -X. Витлата се въртят отвън.
export function makeHelicopter() {
  const g = new THREE.Group();
  const olive = new THREE.MeshLambertMaterial({ color: 0x4a5236 });
  const dark = new THREE.MeshLambertMaterial({ color: 0x222420 });
  const glass = new THREE.MeshLambertMaterial({ color: 0x1a2a30, emissive: 0x0a1014 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.35, 7.5, 12), olive);
  body.rotation.z = Math.PI / 2;
  body.position.set(0, 1.9, 0);
  g.add(body);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1.25, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), glass);
  nose.rotation.z = Math.PI / 2;
  nose.position.set(-3.75, 1.9, 0);
  nose.scale.set(1, 0.9, 1);
  g.add(nose);
  g.add(box(3.2, 0.9, 1.8, olive, 0.2, 3.35, 0));                     // двигателите отгоре
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.55, 7, 8), olive);
  boom.rotation.z = Math.PI / 2;
  boom.position.set(7.0, 2.4, 0);
  g.add(boom);
  const fin = box(1.2, 1.8, 0.15, olive, 10.4, 3.2, 0);
  fin.rotation.z = -0.35;
  g.add(fin);
  g.add(box(1.6, 0.6, 0.06, dark, 0.6, 1.9, 1.33));                   // вратата отстрани
  // номерът (бял)
  const num = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.5),
    new THREE.MeshLambertMaterial({
      transparent: true,
      map: makeTexture(64, 36, (c, w, h) => {
        c.clearRect(0, 0, w, h);
        c.fillStyle = '#e8e8e0';
        c.font = 'bold 28px Arial';
        c.fillText('07', 12, 29);
      }),
    })
  );
  num.position.set(-1.6, 1.9, 1.36);
  g.add(num);
  // колесата
  for (const [x, z] of [[-2.6, 0.9], [-2.6, -0.9], [1.6, 1.4], [1.6, -1.4]]) {
    g.add(box(0.08, 0.6, 0.08, dark, x, 0.55, z));
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 10), dark);
    w.rotation.x = Math.PI / 2;
    w.position.set(x, 0.3, z);
    g.add(w);
  }
  bakeStatic(g); // тялото — едно парче на материал
  // главното витло
  const rotor = new THREE.Group();
  rotor.position.set(0.2, 4.05, 0);
  rotor.add(box(0.3, 0.3, 0.3, dark, 0, 0, 0));
  for (let k = 0; k < 5; k++) {
    const blade = box(10.5, 0.05, 0.4, dark, 5.25, 0, 0);
    const holder = new THREE.Group();
    holder.rotation.y = (k / 5) * Math.PI * 2;
    holder.add(blade);
    rotor.add(holder);
  }
  bakeStatic(rotor);
  g.add(rotor);
  // опашното витло
  const tail = new THREE.Group();
  tail.position.set(10.6, 3.5, 0.2);
  for (let k = 0; k < 3; k++) {
    const b = box(0.06, 1.6, 0.15, dark, 0, 0.8, 0);
    const h = new THREE.Group();
    h.rotation.z = (k / 3) * Math.PI * 2;
    h.add(b);
    tail.add(h);
  }
  bakeStatic(tail);
  g.add(tail);
  return { group: g, rotor, tail };
}

// Целият външен свят. Началото (0, 0) е устието на тунела.
// Тунелът е към +X (вътре в планината), навън е към -X.
export function makeOutdoorSet() {
  const g = new THREE.Group();
  // сняг
  const snowTex = makeTexture(128, 128, (c, w, h) => {
    c.fillStyle = '#dfe4e8';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 300; i++) {
      c.fillStyle = Math.random() < 0.5 ? 'rgba(190,198,208,0.5)' : 'rgba(255,255,255,0.6)';
      c.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 6, 1 + Math.random() * 3);
    }
    addNoise(c, w, h, 10);
  });
  snowTex.repeat.set(60, 60);
  const snow = new THREE.MeshLambertMaterial({ map: snowTex });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), snow);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(-150, 0, 0);
  g.add(ground);
  // хълмове (сняг)
  for (const [x, z, r, h] of [[-60, -40, 26, 7], [-90, 45, 34, 10], [-30, 60, 22, 6], [-140, -10, 40, 12]]) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), snow);
    hill.scale.y = h / r;
    hill.position.set(x, 0, z);
    g.add(hill);
  }
  // планините на хоризонта
  const rock = new THREE.MeshLambertMaterial({ color: 0x6a7480 });
  const cap = new THREE.MeshLambertMaterial({ color: 0xf2f4f6 });
  for (const [x, z, r, h] of [[-260, -120, 80, 70], [-300, 0, 95, 90], [-250, 110, 75, 65], [-210, 190, 60, 50], [-220, -200, 70, 55]]) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), rock);
    m.position.set(x, h / 2 - 2, z);
    g.add(m);
    const c = new THREE.Mesh(new THREE.ConeGeometry(r * 0.38, h * 0.38, 9), cap);
    c.position.set(x, h - h * 0.19 - 2.2, z);
    g.add(c);
  }
  // скалата, в която е базата (зад теб)
  // (на три парчета — отляво, отдясно и над тунела, за да не го запушва)
  g.add(box(30, 26, 57.4, rock, 15.5, 13, -31.3));
  g.add(box(30, 26, 57.4, rock, 15.5, 13, 31.3));
  g.add(box(30, 22.3, 5.2, rock, 15.5, 14.85, 0));
  g.add(box(31, 2, 121, cap, 15.5, 26.5, 0));

  // ---- тунелът (тъмен — материалите не светят от слънцето) ----
  const tunWall = new THREE.MeshBasicMaterial({ color: 0x1c1c1a });
  const tunFloor = new THREE.MeshBasicMaterial({ color: 0x121210 });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xc8b070 });
  g.add(box(28, 0.05, 5, tunFloor, 14, 0.01, 0));
  g.add(box(28, 0.1, 5, tunWall, 14, 3.65, 0));
  g.add(box(28, 3.6, 0.1, tunWall, 14, 1.8, -2.5));
  g.add(box(28, 3.6, 0.1, tunWall, 14, 1.8, 2.5));
  g.add(box(0.1, 3.6, 5, tunWall, 28, 1.8, 0));
  for (let x = 4; x < 27; x += 6) g.add(box(0.5, 0.08, 0.2, lampMat, x, 3.58, 0));
  const pillarMat = new THREE.MeshBasicMaterial({ color: 0x141412 });
  for (let x = 2; x < 27; x += 3) g.add(box(0.2, 3.6, 0.12, pillarMat, x, 1.8, -2.44));

  // ---- фасадата на входа (бетон) ----
  const concrete = new THREE.MeshLambertMaterial({
    map: makeTexture(64, 64, (c, w, h) => {
      c.fillStyle = '#8a8a84';
      c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(60,60,56,0.5)';
      for (let y = 0; y < h; y += 16) c.fillRect(0, y, w, 1);
      for (let i = 0; i < 12; i++) {
        c.fillStyle = 'rgba(70,50,40,0.3)';
        c.fillRect(Math.random() * w, Math.random() * h * 0.5, 2, 10 + Math.random() * 20);
      }
      addNoise(c, w, h, 16);
    }),
  });
  g.add(box(1.2, 8, 8, concrete, -0.4, 4, -6.5));
  g.add(box(1.2, 8, 8, concrete, -0.4, 4, 6.5));
  g.add(box(1.2, 4.4, 5, concrete, -0.4, 5.8, 0));
  // табелата
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 0.9),
    new THREE.MeshLambertMaterial({
      map: makeTexture(256, 50, (c, w, h) => {
        c.fillStyle = '#1e2a1e';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#e8e0c0';
        c.font = 'bold 26px Arial';
        c.textAlign = 'center';
        c.fillText('OBJECT 0', w / 2, 24);
        c.font = 'bold 13px Arial';
        c.fillText('RESTRICTED MILITARY ZONE', w / 2, 43);
      }),
    })
  );
  sign.rotation.y = -Math.PI / 2;
  sign.position.set(-1.02, 6.6, 0);
  g.add(sign);
  // отворените бронирани врати
  const steel = new THREE.MeshLambertMaterial({ color: 0x4e524e });
  for (const s of [-1, 1]) {
    const d = box(0.35, 3.6, 2.6, steel, -1.6, 1.8, s * 3.6);
    d.rotation.y = s * 0.9;
    g.add(d);
  }
  // чували с пясък, прожектори, ограда
  const sand = new THREE.MeshLambertMaterial({ color: 0x8a7a5a });
  for (let i = 0; i < 6; i++) {
    g.add(box(0.8, 0.35, 0.45, sand, -4, 0.18 + (i % 2) * 0.35, -6 - Math.floor(i / 2) * 0.8));
    g.add(box(0.8, 0.35, 0.45, sand, -4, 0.18 + (i % 2) * 0.35, 6 + Math.floor(i / 2) * 0.8));
  }
  const floodMat = new THREE.MeshBasicMaterial({ color: 0xfff6d8 });
  for (const z of [-9, 9]) {
    g.add(box(0.15, 4, 0.15, steel, -3, 2, z));
    const head = box(0.6, 0.4, 0.4, steel, -3.2, 4, z);
    head.rotation.z = 0.3;
    g.add(head);
    g.add(box(0.05, 0.3, 0.32, floodMat, -3.5, 3.92, z));
  }
  for (let z = -60; z <= 60; z += 4) {
    if (Math.abs(z) < 12) continue;
    g.add(box(0.12, 2.2, 0.12, steel, -8, 1.1, z));
  }
  g.add(box(0.03, 0.03, 120, steel, -8, 1.9, 0));
  g.add(box(0.03, 0.03, 120, steel, -8, 1.3, 0));
  bakeStatic(g); // ~90 парчета -> ~12 (по едно на материал)

  // ---- борове (InstancedMesh — бързо) ----
  const N = 60;
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.3, 2, 6), new THREE.MeshLambertMaterial({ color: 0x3a2a1a }), N);
  const crowns = new THREE.InstancedMesh(new THREE.ConeGeometry(2.2, 7, 7), new THREE.MeshLambertMaterial({ color: 0x24382a }), N);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < N; i++) {
    let x;
    let z;
    do {
      x = -20 - Math.random() * 150;
      z = (Math.random() - 0.5) * 200;
    } while (Math.abs(z) < 25 && x > -70); // поляната пред входа е празна
    const s = 0.7 + Math.random() * 0.8;
    m4.makeScale(s, s, s).setPosition(x, 1 * s, z);
    trunks.setMatrixAt(i, m4);
    m4.makeScale(s, s, s).setPosition(x, 5 * s, z);
    crowns.setMatrixAt(i, m4);
  }
  g.add(trunks);
  g.add(crowns);

  // ---- хеликоптерите ----
  const heli1 = makeHelicopter();                  // кацнал на поляната
  heli1.group.position.set(-34, 0, 8);
  heli1.group.rotation.y = 0.5;
  g.add(heli1.group);
  const heli2 = makeHelicopter();                  // виси във въздуха
  heli2.group.position.set(-46, 16, -16);
  heli2.group.rotation.y = -0.6;
  g.add(heli2.group);

  // ---- войниците: трима тичат към входа; двама ще са над теб ----
  const runners = [];
  for (const [x, z] of [[-28, 4], [-30, 6.5], [-31, 2]]) {
    const s = makeSoldier('stand');
    s.group.position.set(x, 0, z);
    s.group.rotation.y = Math.PI / 2 + 0.2;          // гледат към входа (+X)
    s.start = { x, z };
    g.add(s.group);
    runners.push(s);
  }
  const zhekov = makeSoldier('lean');
  const goryanov = makeSoldier('lean');
  zhekov.group.visible = false;
  goryanov.group.visible = false;
  g.add(zhekov.group);
  g.add(goryanov.group);

  // ---- снеговалеж ----
  const snowN = 600;
  const pos = new Float32Array(snowN * 3);
  for (let i = 0; i < snowN; i++) {
    pos[i * 3] = -40 + Math.random() * 46;
    pos[i * 3 + 1] = Math.random() * 18;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 40;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const flakes = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.08 }));
  g.add(flakes);

  return { group: g, heli1, heli2, runners, zhekov, goryanov, flakes };
}

// =====================================================
//  JUMPSCARE-ИТЕ (мебели, които "оживяват", когато минеш покрай тях)
//  Всички гледат към +Z (гърбът им е към стената).
// =====================================================
const wardrobeMat = lambert(makeTexture(32, 32, (c, w, h) => {
  c.fillStyle = '#4a3624';
  c.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 3) {
    c.fillStyle = `rgba(30,18,8,${0.15 + Math.random() * 0.2})`;
    c.fillRect(0, y, w, 1);
  }
  addNoise(c, w, h, 22);
}));

// Гардероб 1.1 x 1.95 x 0.55. pivot е при долния ПРЕДЕН ръб — завърташ pivot.rotation.x и пада напред.
export function makeScareWardrobe() {
  const g = new THREE.Group();
  const pivot = new THREE.Group();
  pivot.position.set(0, 0, 0.275);
  g.add(pivot);
  const body = new THREE.Group();
  body.position.set(0, 0, -0.275);
  pivot.add(body);
  const stat = new THREE.Group(); // неподвижните части — слети (по-бързо)
  stat.add(box(1.1, 1.95, 0.05, wardrobeMat, 0, 0.975, -0.25));     // гръб
  stat.add(box(0.05, 1.95, 0.55, wardrobeMat, -0.525, 0.975, 0));   // страни
  stat.add(box(0.05, 1.95, 0.55, wardrobeMat, 0.525, 0.975, 0));
  stat.add(box(1.1, 0.05, 0.55, wardrobeMat, 0, 1.925, 0));         // таван
  stat.add(box(1.1, 0.08, 0.55, wardrobeMat, 0, 0.04, 0));          // дъно
  // вратите — на панти отстрани (при падането се отварят)
  const doors = [];
  for (const s of [-1, 1]) {
    const hinge = new THREE.Group();
    hinge.position.set(s * 0.55, 0, 0.27);
    const d = box(0.54, 1.86, 0.03, wardrobeMat, -s * 0.27, 0.99, 0);
    hinge.add(d);
    hinge.add(box(0.025, 0.16, 0.03, metalMat, -s * 0.48, 1.0, 0.03));
    body.add(hinge);
    doors.push({ hinge, s });
  }
  // дрехи вътре (виждат се, когато вратите се отворят)
  const cloth = new THREE.MeshLambertMaterial({ color: 0x3c4232 });
  for (let i = 0; i < 4; i++) stat.add(box(0.12, 0.9, 0.42, cloth, -0.35 + i * 0.22, 1.35, 0));
  body.add(bakeStatic(stat));
  return { group: g, pivot, doors };
}

// Шкаф с 3 чекмеджета (0.5 x 1.3 x 0.6). drawers[i].position.z расте = излиза навън
export function makeScareCabinet() {
  const g = new THREE.Group();
  const grey = new THREE.MeshLambertMaterial({ color: 0x5a5e5a });
  const dark = new THREE.MeshLambertMaterial({ color: 0x1a1a1a });
  const stat = new THREE.Group();
  stat.add(box(0.5, 1.3, 0.04, grey, 0, 0.65, -0.28));
  stat.add(box(0.04, 1.3, 0.6, grey, -0.23, 0.65, 0));
  stat.add(box(0.04, 1.3, 0.6, grey, 0.23, 0.65, 0));
  stat.add(box(0.5, 0.04, 0.6, grey, 0, 1.28, 0));
  stat.add(box(0.42, 1.2, 0.02, dark, 0, 0.65, -0.25)); // тъмно вътре
  g.add(bakeStatic(stat));
  const drawers = [];
  const paper = new THREE.MeshLambertMaterial({ color: 0xd8d2bc });
  for (let i = 0; i < 3; i++) {
    const d = new THREE.Group();
    d.position.set(0, 0.24 + i * 0.4, 0);
    d.add(box(0.42, 0.36, 0.03, grey, 0, 0, 0.285));            // лицето
    d.add(box(0.16, 0.03, 0.03, metalMat, 0, 0.08, 0.31));      // дръжката
    d.add(box(0.4, 0.02, 0.5, grey, 0, -0.16, 0.03));           // дъното
    d.add(box(0.36, 0.22, 0.42, paper, 0, -0.04, 0.03));        // папките
    g.add(d);
    drawers.push(d);
  }
  return { group: g, drawers };
}

// Шкафче, чиято вратичка изхвърча (панта вляво). junk — каска, която изпада
export function makeScareLocker() {
  const g = new THREE.Group();
  const dark = new THREE.MeshLambertMaterial({ color: 0x0a0a0a });
  const stat = new THREE.Group();
  stat.add(box(0.8, 2.0, 0.04, lockerMat, 0, 1.0, -0.23));
  stat.add(box(0.04, 2.0, 0.5, lockerMat, -0.38, 1.0, 0));
  stat.add(box(0.04, 2.0, 0.5, lockerMat, 0.38, 1.0, 0));
  stat.add(box(0.8, 0.04, 0.5, lockerMat, 0, 1.98, 0));
  stat.add(box(0.8, 0.04, 0.5, lockerMat, 0, 0.02, 0));
  stat.add(box(0.72, 1.92, 0.02, dark, 0, 1.0, -0.2));
  stat.add(box(0.72, 0.03, 0.42, lockerMat, 0, 1.4, 0)); // рафтче
  g.add(bakeStatic(stat));
  const door = new THREE.Group();
  door.position.set(-0.4, 0, 0.25);
  door.add(box(0.8, 1.96, 0.03, lockerMat, 0.4, 1.0, 0));
  door.add(box(0.03, 0.14, 0.03, metalMat, 0.7, 1.05, 0.02));
  const slit = new THREE.MeshBasicMaterial({ color: 0x050505 });
  for (let i = 0; i < 5; i++) door.add(box(0.42, 0.025, 0.01, slit, 0.4, 1.55 + i * 0.06, 0.016));
  g.add(door);
  // каската вътре
  const junk = new THREE.Group();
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: 0x3e4630 }));
  junk.add(helmet);
  junk.position.set(0.05, 1.42, 0);
  g.add(junk);
  return { group: g, door, junk };
}

// Лампа на тавана (на пружина). pivot е на тавана: rotation.x/z = люлеене; drop = колко е паднала
export function makeScareLamp() {
  const g = new THREE.Group();
  const pivot = new THREE.Group();
  g.add(pivot);
  const cable = box(0.015, 1, 0.015, new THREE.MeshLambertMaterial({ color: 0x111111 }), 0, -0.5, 0);
  cable.scale.y = 0.05;
  cable.position.y = -0.025;
  pivot.add(cable);
  const lamp = new THREE.Group();
  lamp.position.y = -0.1;
  const glowMat = new THREE.MeshBasicMaterial({ color: 0x2a2a26 });
  lamp.add(box(1.2, 0.08, 0.3, new THREE.MeshLambertMaterial({ color: 0x6a6c66 }), 0, 0, 0));
  lamp.add(box(1.1, 0.04, 0.18, glowMat, 0, -0.05, 0));
  pivot.add(lamp);
  return { group: g, pivot, cable, lamp, glowMat };
}

// Рафт на стената с кутии (рафтът се откача от едната страна и кутиите падат)
export function makeScareShelf() {
  const g = new THREE.Group();
  for (const x of [-0.5, 0.5]) g.add(box(0.04, 0.25, 0.3, metalMat, x, 1.42, -0.12)); // скобите
  const hinge = new THREE.Group();                 // рафтът виси на дясната скоба
  hinge.position.set(0.55, 1.55, 0);
  const board = box(1.25, 0.04, 0.34, woodMat, -0.62, 0, -0.08);
  hinge.add(board);
  g.add(hinge);
  const boxes = [];
  for (let i = 0; i < 3; i++) {
    const s = 0.22 + Math.random() * 0.1;
    const b = box(s, s * 0.8, s, boxMat, 0, 0, 0);
    b.position.set(-0.35 + i * 0.35, 1.57 + s * 0.4, -0.06);
    b.rotation.y = (Math.random() - 0.5) * 0.4;
    g.add(b);
    boxes.push({ mesh: b, home: b.position.clone(), rot: b.rotation.y, size: s });
  }
  return { group: g, hinge, boxes };
}