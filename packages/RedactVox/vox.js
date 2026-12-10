const canvas = document.getElementById('vox-canvas');
const ctx = canvas.getContext('2d');

let width, height;
function resize() {
  width = canvas.width = window.innerWidth;
  height = canvas.height = window.innerHeight;
  render();
}
window.addEventListener('resize', resize);

// Настройки камеры и сцены
let yaw = Math.PI / 4;      // Поворот вокруг вертикальной оси
let pitch = 0.55;           // Наклон камеры
let scale = 34;             // Размер одного куба
const gridRadius = 5;       // Сетка 11x11 (-5..5)

// Хранилище вокселей: ключ "x,y,z" -> цвет hex
let voxels = new Map();
let history = [];
let mode = 'build';         // 'build' или 'erase'
let isOrbiting = false, lastMouseX = 0, lastMouseY = 0, moved = false;
let hoverTarget = null;     // { pos: [x,y,z], normal: [nx,ny,nz], isFloor: bool }

// Стартовый блок по центру для ориентира
voxels.set('0,0,0', '#38bdf8');

function saveHistory() {
  history.push(new Map(voxels));
  if (history.length > 30) history.shift();
}

document.getElementById('vox-undo').onclick = () => {
  if (!history.length) return;
  voxels = history.pop();
  render();
};

// Проекция 3D точки (x, y, z) в 2D координаты экрана
function project(x, y, z) {
  const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
  const cosP = Math.cos(pitch), sinP = Math.sin(pitch);

  const rx = x * cosY - z * sinY;
  const rz = x * sinY + z * cosY;
  const ry = y * cosP - rz * sinP;
  const depth = y * sinP + rz * cosP;

  return {
    sx: width / 2 + rx * scale,
    sy: height / 2 - ry * scale,
    depth
  };
}

// Затемнение/осветление hex-цвета для разных граней куба
function shadeColor(hex, percent) {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, Math.max(0, (num >> 16) + percent));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00FF) + percent));
  const b = Math.min(255, Math.max(0, (num & 0x0000FF) + percent));
  return `rgb(${r},${g},${b})`;
}

// Описание 6 граней куба
const N_TOP   = new Array(0, 1, 0);
const N_BOT   = new Array(0, -1, 0);
const N_RIGHT = new Array(1, 0, 0);
const N_LEFT  = new Array(-1, 0, 0);
const N_FRONT = new Array(0, 0, 1);
const N_BACK  = new Array(0, 0, -1);

const FACES = [
  { normal: N_TOP,   shade: 20,  verts: [[0,1,0], [1,1,0], [1,1,1], [0,1,1]] },
  { normal: N_BOT,   shade: -40, verts: [[0,0,0], [0,0,1], [1,0,1], [1,0,0]] },
  { normal: N_RIGHT, shade: -10, verts: [[1,0,0], [1,1,0], [1,1,1], [1,0,1]] },
  { normal: N_LEFT,  shade: -20, verts: [[0,0,0], [0,0,1], [0,1,1], [0,1,0]] },
  { normal: N_FRONT, shade: 0,   verts: [[0,0,1], [1,0,1], [1,1,1], [0,1,1]] },
  { normal: N_BACK,  shade: -30, verts: [[0,0,0], [0,1,0], [1,1,0], [1,0,0]] }
];


// Проверка попадания курсора внутрь 2D многоугольника
function pointInPoly(px, py, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i].sx, yi = pts[i].sy;
    const xj = pts[j].sx, yj = pts[j].sy;
    if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

let renderedPolys = [];

function render() {
  ctx.clearRect(0, 0, width, height);
  renderedPolys = [];

  // 1. Рисуем базовую сетку пола (y = 0)
  for (let gx = -gridRadius; gx <= gridRadius; gx++) {
    for (let gz = -gridRadius; gz <= gridRadius; gz++) {
      const pts = [
        project(gx - 0.5, 0, gz - 0.5),
        project(gx + 0.5, 0, gz - 0.5),
        project(gx + 0.5, 0, gz + 0.5),
        project(gx - 0.5, 0, gz + 0.5)
      ];
      const avgDepth = (pts[0].depth + pts[1].depth + pts[2].depth + pts[3].depth) / 4;
      renderedPolys.push({
        pts, depth: avgDepth - 100, // Пол всегда под кубами
        fill: 'rgba(255,255,255,0.02)',
        stroke: 'rgba(148,163,184,0.18)',
        meta: { pos: [gx, -1, gz], normal: N_TOP, isFloor: true }
      });
    }
  }

  // 2. Собираем все видимые грани всех вокселей
  voxels.forEach((color, key) => {
    const [vx, vy, vz] = key.split(',').map(Number);
    FACES.forEach(face => {
      const nx = vx + face.normal[0], ny = vy + face.normal[1], nz = vz + face.normal[2];
      if (voxels.has(`${nx},${ny},${nz}`)) return; // Скрываем внутренние грани

      const pts = face.verts.map(v => project(vx + v[0] - 0.5, vy + v[1], vz + v[2] - 0.5));
      const avgDepth = (pts[0].depth + pts[1].depth + pts[2].depth + pts[3].depth) / 4;

      renderedPolys.push({
        pts, depth: avgDepth,
        fill: shadeColor(color, face.shade),
        stroke: 'rgba(15, 23, 42, 0.35)',
        meta: { pos: [vx, vy, vz], normal: face.normal, isFloor: false }
      });
    });
  });

  // Сортируем от дальних к ближним (алгоритм художника)
  renderedPolys.sort((a, b) => a.depth - b.depth);

  // Отрисовка
  renderedPolys.forEach(poly => {
    ctx.beginPath();
    ctx.moveTo(poly.pts[0].sx, poly.pts[0].sy);
    for (let i = 1; i < 4; i++) ctx.lineTo(poly.pts[i].sx, poly.pts[i].sy);
    ctx.closePath();
    ctx.fillStyle = poly.fill;
    ctx.fill();
    ctx.strokeStyle = poly.stroke;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Подсветка грани при наведении мыши
    if (hoverTarget && poly.meta === hoverTarget) {
      ctx.fillStyle = mode === 'build' ? 'rgba(56, 189, 248, 0.35)' : 'rgba(244, 63, 94, 0.45)';
      ctx.fill();
    }
  });
}

// Управление мышью
canvas.oncontextmenu = (e) => e.preventDefault();

canvas.onmousedown = (e) => {
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
  moved = false;
  if (e.button === 2 || e.button === 1) isOrbiting = true;
};

window.onmousemove = (e) => {
  if (isOrbiting) {
    const dx = e.clientX - lastMouseX;
    const dy = e.clientY - lastMouseY;
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) moved = true;
    yaw += dx * 0.01;
    pitch = Math.min(Math.max(0.1, pitch + dy * 0.01), 1.45);
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    render();
    return;
  }

  // Поиск грани под курсором (от ближних к дальним)
  hoverTarget = null;
  for (let i = renderedPolys.length - 1; i >= 0; i--) {
    if (pointInPoly(e.offsetX, e.offsetY, renderedPolys[i].pts)) {
      hoverTarget = renderedPolys[i].meta;
      break;
    }
  }
  render();
};

window.onmouseup = (e) => {
  if (isOrbiting) { isOrbiting = false; return; }
  if (e.button !== 0 || moved || !hoverTarget) return;

  saveHistory();
  if (mode === 'build') {
    const nx = hoverTarget.pos[0] + hoverTarget.normal[0];
    const ny = hoverTarget.pos[1] + hoverTarget.normal[1];
    const nz = hoverTarget.pos[2] + hoverTarget.normal[2];
    if (ny >= 0) voxels.set(`${nx},${ny},${nz}`, document.getElementById('vox-color').value);
  } else if (mode === 'erase' && !hoverTarget.isFloor) {
    voxels.delete(hoverTarget.pos.join(','));
  }
  render();
};

canvas.onwheel = (e) => {
  e.preventDefault();
  scale = Math.min(Math.max(14, scale * (e.deltaY < 0 ? 1.1 : 0.9)), 80);
  render();
};

// Кнопки панели инструментов
const btnBuild = document.getElementById('mode-build');
const btnErase = document.getElementById('mode-erase');
btnBuild.onclick = () => { mode = 'build'; btnBuild.classList.add('active'); btnErase.classList.remove('active'); };
btnErase.onclick = () => { mode = 'erase'; btnErase.classList.add('active'); btnBuild.classList.remove('active'); };

document.getElementById('vox-clear').onclick = () => { saveHistory(); voxels.clear(); render(); };
document.getElementById('vox-export').onclick = () => {
  const arr = Array.from(voxels.entries()).map(([k, color]) => {
    const [x, y, z] = k.split(',').map(Number);
    return { x, y, z, color };
  });
  const blob = new Blob([JSON.stringify({ voxels: arr }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'model.vox.json';
  a.click();
};

resize();
