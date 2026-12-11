const wrapper = document.getElementById('board-wrapper');
const interactionLayer = document.getElementById('interaction-layer');
const layersListEl = document.getElementById('layers-list');
const stage = document.getElementById('stage');

const WIDTH = 800;
const HEIGHT = 600;

let layers = [];       // { id, name, canvas, ctx, visible, opacity }
let activeLayerId = null;
let layerCounter = 1;

let currentTool = 'brush'; // 'brush', 'eraser', 'fill', 'eyedropper'
let isDrawing = false;
let lastX = 0, lastY = 0;
let lastTime = 0;
let currentDynamicWidth = 8;


// История отмен (храним снимок активного слоя)
let history = [];

let zoom = 1;
let panX = (stage.clientWidth - WIDTH) / 2;
let panY = (stage.clientHeight - HEIGHT) / 2;
let isPanning = false, panStartX = 0, panStartY = 0;

function updateCamera() {
  wrapper.style.transform = `translate(${panX}px, ${panY}px) scale(${zoom})`;
  stage.style.backgroundPosition = `${panX}px ${panY}px`;
  stage.style.backgroundSize = `${20 * zoom}px ${20 * zoom}px`;
  document.getElementById('reset-zoom').textContent = Math.round(zoom * 100) + '%';
}
updateCamera();

stage.onwheel = (e) => {
  e.preventDefault();

  const rect = stage.getBoundingClientRect();
  const cursorX = e.clientX - rect.left;
  const cursorY = e.clientY - rect.top;

  const zoomFactor = e.deltaY < 0 ? 1.12 : 0.88;
  const newZoom = Math.min(Math.max(0.25, zoom * zoomFactor), 5);
  const ratio = newZoom / zoom;

  panX = cursorX - (cursorX - panX) * ratio;
  panY = cursorY - (cursorY - panY) * ratio;
  zoom = newZoom;

  updateCamera();
};



stage.onmousedown = (e) => {
  // Двигаем камеру, если нажали по фону вокруг холста (ЛКМ) или любой кнопкой по самой сцене (ПКМ / СКМ)
  const clickedOutsideBoard = !e.target.closest('#board-wrapper') && !e.target.closest('.brush-bar');
  if ((e.button === 0 && clickedOutsideBoard) || e.button === 1 || e.button === 2) {
    isPanning = true;
    stage.style.cursor = 'grabbing';
    panStartX = e.clientX - panX;
    panStartY = e.clientY - panY;
  }
};

stage.oncontextmenu = (e) => e.preventDefault();

window.addEventListener('mousemove', (e) => {
  if (!isPanning) return;
  panX = e.clientX - panStartX;
  panY = e.clientY - panStartY;
  updateCamera();
});

window.addEventListener('mouseup', () => {
  isPanning = false;
  isDrawing = false;
  stage.style.cursor = 'grab';
});

document.getElementById('reset-zoom').onclick = () => {
  zoom = 1;
panX = (stage.clientWidth - WIDTH) / 2; panY = (stage.clientHeight - HEIGHT) / 2
  updateCamera();
};

// --- УПРАВЛЕНИЕ СЛОЯМИ ---
function getActiveLayer() {
  return layers.find(l => l.id === activeLayerId);
}

function createLayer(fillWhite = false) {
  const c = document.createElement('canvas');
  c.width = WIDTH;
  c.height = HEIGHT;
  c.className = 'layer-canvas';
  const ctx = c.getContext('2d', { willReadFrequently: true });

  if (fillWhite) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  const layer = {
    id: 'layer_' + Date.now() + '_' + Math.random(),
    name: `Слой ${layerCounter++}`,
    canvas: c,
    ctx,
    visible: true,
    opacity: 1
  };

  layers.push(layer);
  wrapper.insertBefore(c, interactionLayer);
  activeLayerId = layer.id;
  syncLayersDOM();
}

function syncLayersDOM() {
  layersListEl.innerHTML = '';
  // Отрисовываем слои сверху вниз (как в ibisPaint / Photoshop)
  [...layers].reverse().forEach((layer, revIdx) => {
    const realIndex = layers.length - 1 - revIdx;
    layer.canvas.style.zIndex = realIndex + 1;
    layer.canvas.style.display = layer.visible ? 'block' : 'none';
    layer.canvas.style.opacity = layer.opacity;

    const item = document.createElement('div');
    item.className = `layer-item ${layer.id === activeLayerId ? 'active' : ''}`;
    item.innerHTML = `
      <button class="layer-eye ${layer.visible ? 'visible' : ''}" title="Видимость">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
      </button>
      <span style="flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${layer.name}</span>
    `;

    item.onclick = () => {
      activeLayerId = layer.id;
      document.getElementById('layer-opacity').value = Math.round(layer.opacity * 100);
      syncLayersDOM();
    };

    item.querySelector('.layer-eye').onclick = (e) => {
      e.stopPropagation();
      layer.visible = !layer.visible;
      syncLayersDOM();
    };

    layersListEl.appendChild(item);
  });
}

document.getElementById('add-layer-btn').onclick = () => createLayer(false);
document.getElementById('del-layer-btn').onclick = () => {
  if (layers.length <= 1) return;
  const idx = layers.findIndex(l => l.id === activeLayerId);
  if (idx === -1) return;
  layers[idx].canvas.remove();
  layers.splice(idx, 1);
  activeLayerId = layers[layers.length - 1].id;
  syncLayersDOM();
};

document.getElementById('layer-opacity').oninput = (e) => {
  const layer = getActiveLayer();
  if (!layer) return;
  layer.opacity = e.target.value / 100;
  layer.canvas.style.opacity = layer.opacity;
};

// --- ИСТОРИЯ (CTRL+Z) ---
function saveHistory() {
  const layer = getActiveLayer();
  if (!layer) return;
  history.push({
    layerId: layer.id,
    imageData: layer.ctx.getImageData(0, 0, WIDTH, HEIGHT)
  });
  if (history.length > 25) history.shift();
}

function undo() {
  if (!history.length) return;
  const last = history.pop();
  const layer = layers.find(l => l.id === last.layerId);
  if (layer) layer.ctx.putImageData(last.imageData, 0, 0);
}

document.getElementById('undo-btn').onclick = undo;
window.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); undo(); }
});

// --- РИСОВАНИЕ, ЗАЛИВКА И ПИПЕТКА ---
function getCanvasCoords(e) {
  const rect = interactionLayer.getBoundingClientRect();
  return {
    x: Math.floor((e.clientX - rect.left) * (WIDTH / rect.width)),
    y: Math.floor((e.clientY - rect.top) * (HEIGHT / rect.height))
  };
}

function hexToRgba(hex, alpha = 255) {
  const num = parseInt(hex.replace('#', ''), 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255, alpha];
}

// Алгоритм заливки (Flood Fill)
function floodFill(ctx, startX, startY, fillColorHex) {
  const imgData = ctx.getImageData(0, 0, WIDTH, HEIGHT);
  const data = imgData.data;
  const startIdx = (startY * WIDTH + startX) * 4;
  const startR = data[startIdx], startG = data[startIdx + 1], startB = data[startIdx + 2], startA = data[startIdx + 3];
  const [fillR, fillG, fillB, fillA] = hexToRgba(fillColorHex, 255);

  if (startR === fillR && startG === fillG && startB === fillB && startA === fillA) return;

  const stack = [[startX, startY]];
  while (stack.length) {
    const [x, y] = stack.pop();
    if (x < 0 || x >= WIDTH || y < 0 || y >= HEIGHT) continue;
    const idx = (y * WIDTH + x) * 4;
    if (data[idx] === startR && data[idx + 1] === startG && data[idx + 2] === startB && data[idx + 3] === startA) {
      data[idx] = fillR; data[idx + 1] = fillG; data[idx + 2] = fillB; data[idx + 3] = fillA;
      stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
  }
  ctx.putImageData(imgData, 0, 0);
}

function getPencilPattern(hexColor) {
  const pCanvas = document.createElement('canvas');
  pCanvas.width = 32;
  pCanvas.height = 32;
  const pCtx = pCanvas.getContext('2d');

  const [r, g, b] = hexToRgba(hexColor, 255);
  const imgData = pCtx.createImageData(32, 32);
  for (let i = 0; i < imgData.data.length; i += 4) {
    const grain = Math.random() > 0.32 ? Math.floor(140 + Math.random() * 115) : 0;
    imgData.data[i] = r;
    imgData.data[i + 1] = g;
    imgData.data[i + 2] = b;
    imgData.data[i + 3] = grain;
  }
  pCtx.putImageData(imgData, 0, 0);
  return pCtx.createPattern(pCanvas, 'repeat');
}

interactionLayer.onmousedown = (e) => {
  if (e.button !== 0) return;
  const layer = getActiveLayer();
  if (!layer || !layer.visible) return;

  const { x, y } = getCanvasCoords(e);
  const color = document.getElementById('color-picker').value;

  if (currentTool === 'eyedropper') {
    const pixel = layer.ctx.getImageData(x, y, 1, 1).data;
    if (pixel[3] > 0) {
      const hex = '#' + [pixel[0], pixel[1], pixel[2]].map(v => v.toString(16).padStart(2, '0')).join('');
      document.getElementById('color-picker').value = hex;
    }
    return;
  }

  saveHistory();

  if (currentTool === 'fill') {
    floodFill(layer.ctx, x, y, color);
    return;
  }

  isDrawing = true;
  lastX = x;
  lastY = y;
  lastTime = performance.now();

  const baseSize = Number(document.getElementById('brush-size').value);
  currentDynamicWidth = Math.max(1, baseSize * 0.35);
  drawStroke(x, y, currentDynamicWidth);
};

interactionLayer.onmousemove = (e) => {
  if (!isDrawing) return;
  const raw = getCanvasCoords(e);

  // Стабилизатор: чем выше значение (0..90%), тем сильнее кисть сглаживает дрожание руки
  const stabPercent = Number(document.getElementById('brush-stabilizer')?.value || 0) / 100;
  const smoothFactor = 1 - stabPercent * 0.88; // От 1.0 (без сглаживания) до 0.12 (максимальная плавность)

  const x = lastX + (raw.x - lastX) * smoothFactor;
  const y = lastY + (raw.y - lastY) * smoothFactor;

  const now = performance.now();
  const dt = Math.max(1, now - lastTime);
  const dist = Math.hypot(x - lastX, y - lastY);
  const velocity = dist / dt;

  const baseSize = Number(document.getElementById('brush-size').value);
  const speedFactor = Math.min(Math.max(velocity / 1.5, 0.25), 1.0);
  const targetWidth = Math.max(1, baseSize * speedFactor);

  currentDynamicWidth += (targetWidth - currentDynamicWidth) * 0.28;
  drawStroke(x, y, currentDynamicWidth);

  lastX = x;
  lastY = y;
  lastTime = now;
};


function drawStroke(x, y, activeWidth) {
  const layer = getActiveLayer();
  if (!layer) return;
  const ctx = layer.ctx;
  const alpha = document.getElementById('brush-alpha').value / 100;
  const color = document.getElementById('color-picker').value;
  const texture = document.getElementById('brush-texture')?.value || 'smooth';

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = activeWidth;

  if (currentTool === 'eraser') {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.strokeStyle = `rgba(0,0,0,${alpha})`;
    ctx.beginPath();
    ctx.moveTo(lastX, lastY);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.restore();
    return;
  }

  ctx.globalCompositeOperation = 'source-over';

  if (texture === 'spray') {
    const dist = Math.hypot(x - lastX, y - lastY);
    const steps = Math.max(1, Math.floor(dist / 2));
    ctx.fillStyle = color;
    ctx.globalAlpha = alpha * 0.25;

    for (let s = 0; s <= steps; s++) {
      const cx = lastX + (x - lastX) * (s / steps);
      const cy = lastY + (y - lastY) * (s / steps);
      const density = Math.max(8, activeWidth * 1.5);

      for (let i = 0; i < density; i++) {
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.sqrt(Math.random()) * (activeWidth * 0.8);
        ctx.fillRect(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius, 1.5, 1.5);
      }
    }
  } else if (texture === 'pencil') {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = getPencilPattern(color);
    ctx.beginPath();
    ctx.moveTo(lastX, lastY);
    ctx.lineTo(x, y);
    ctx.stroke();
  } else if (texture === 'watercolor') {
    ctx.globalAlpha = alpha * 0.28;
    ctx.shadowColor = color;
    ctx.shadowBlur = Math.max(4, activeWidth * 0.45);
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(lastX, lastY);
    ctx.lineTo(x, y);
    ctx.stroke();
  } else {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(lastX, lastY);
    ctx.lineTo(x, y);
    ctx.stroke();
  }

  ctx.restore();
}

// Переключение инструментов и слайдеров
document.querySelectorAll('.tool-btn[data-tool]').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('.tool-btn[data-tool]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentTool = btn.dataset.tool;
  };
});

document.getElementById('brush-size').oninput = (e) => { document.getElementById('size-val').textContent = e.target.value + 'px'; };
document.getElementById('brush-alpha').oninput = (e) => { document.getElementById('alpha-val').textContent = e.target.value + '%'; };
document.getElementById('brush-stabilizer').oninput = (e) => { document.getElementById('stab-val').textContent = e.target.value + '%'; };


// Экспорт всех видимых слоев в один PNG
document.getElementById('export-btn').onclick = () => {
  const outCanvas = document.createElement('canvas');
  outCanvas.width = WIDTH;
  outCanvas.height = HEIGHT;
  const outCtx = outCanvas.getContext('2d');

  layers.forEach(l => {
    if (!l.visible) return;
    outCtx.save();
    outCtx.globalAlpha = l.opacity;
    outCtx.drawImage(l.canvas, 0, 0);
    outCtx.restore();
  });

  const a = document.createElement('a');
  a.download = 'lanestris-artwork.png';
  a.href = outCanvas.toDataURL('image/png');
  a.click();
};

// Создаем фоновый слой и первый прозрачный слой для рисования
createLayer(true);
createLayer(false);
