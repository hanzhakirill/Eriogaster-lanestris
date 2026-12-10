const viewport = document.getElementById('viewport');
const world = document.getElementById('world');
const svg = document.getElementById('connections-svg');
const placeholder = document.getElementById('placeholder');
const canvas = document.getElementById('draw-canvas');
const ctx = canvas.getContext('2d');

let scale = 1, panX = window.innerWidth / 2, panY = window.innerHeight / 2;
let isPanning = false, startX, startY, isDrawing = false, drawMode = false;
let nodesData = [], connections = [], historyStack = [], linkingFromId = null;

// --- ИСТОРИЯ (CTRL + Z) ---
function saveHistory() {
  historyStack.push(JSON.stringify({ nodes: nodesData, connections, drawing: canvas.toDataURL() }));
  if (historyStack.length > 30) historyStack.shift();
}

function undo() {
  if (!historyStack.length) return;
  const prev = JSON.parse(historyStack.pop());
  nodesData = prev.nodes;
  connections = prev.connections;
  const img = new Image();
  img.onload = () => { ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.drawImage(img, 0, 0); };
  img.src = prev.drawing;
  renderBoard();
}

window.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ' && document.activeElement.className !== 'node-content') {
    e.preventDefault();
    undo();
  }
});
document.getElementById('undo-btn').onclick = undo;

// --- КАМЕРА И ЗУМ ---
function updateTransform() {
  world.style.transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
  viewport.style.backgroundPosition = `${panX}px ${panY}px`;
  viewport.style.backgroundSize = `${24 * scale}px ${24 * scale}px`;
}
updateTransform();

viewport.onmousedown = (e) => {
  if (drawMode || e.target.closest('.node-card') || e.target.tagName === 'path') return;
  linkingFromId = null;
  renderBoard();
  isPanning = true;
  startX = e.clientX - panX;
  startY = e.clientY - panY;
};
window.addEventListener('mousemove', (e) => {
  if (!isPanning) return;
  panX = e.clientX - startX;
  panY = e.clientY - startY;
  updateTransform();
});
window.addEventListener('mouseup', () => { isPanning = false; isDrawing = false; });

viewport.onwheel = (e) => {
  e.preventDefault();
  scale = Math.min(Math.max(0.3, scale * (e.deltaY < 0 ? 1.1 : 0.9)), 3);
  updateTransform();
};

// --- КАРТОЧКИ, УДАЛЕНИЕ И СВЯЗИ ---
function renderBoard() {
  document.querySelectorAll('.node-card').forEach(el => el.remove());
  placeholder.style.opacity = nodesData.length > 0 ? '0' : '1';

  nodesData.forEach(node => {
    const card = document.createElement('div');
    card.className = 'node-card';
    card.dataset.id = node.id;
    card.style.left = node.x + 'px';
    card.style.top = node.y + 'px';
    const portColor = linkingFromId === node.id ? '#f43f5e' : '#38bdf8';

    card.innerHTML = `
      <button class="delete-node-btn" style="position:absolute; top:-8px; right:-8px; width:20px; height:20px; border-radius:50%; background:#f43f5e; color:#fff; border:none; font-size:11px; cursor:pointer; padding:0;">✕</button>
      <div class="port left" style="position:absolute; left:-6px; top:50%; transform:translateY(-50%); width:12px; height:12px; border-radius:50%; background:${portColor}; cursor:crosshair;"></div>
      <div class="node-content" contenteditable="true">${node.text}</div>
      <div class="port right" style="position:absolute; right:-6px; top:50%; transform:translateY(-50%); width:12px; height:12px; border-radius:50%; background:${portColor}; cursor:crosshair;"></div>
    `;

    card.querySelector('.delete-node-btn').onclick = (e) => {
      e.stopPropagation();
      saveHistory();
      nodesData = nodesData.filter(n => n.id !== node.id);
      connections = connections.filter(c => c.fromId !== node.id && c.toId !== node.id);
      renderBoard();
    };

    const content = card.querySelector('.node-content');
    content.onfocus = () => saveHistory();
    content.oninput = () => { node.text = content.innerHTML; };

    card.querySelectorAll('.port').forEach(port => {
      port.onclick = (e) => {
        e.stopPropagation();
        if (!linkingFromId) {
          linkingFromId = node.id;
          renderBoard();
        } else if (linkingFromId !== node.id) {
          saveHistory();
          connections.push({ fromId: linkingFromId, toId: node.id });
          linkingFromId = null;
          renderBoard();
        }
      };
    });

    let dragging = false, offsetX, offsetY, moved = false;
    card.onmousedown = (e) => {
      if (e.target.classList.contains('node-content') || e.target.classList.contains('port') || e.target.classList.contains('delete-node-btn')) return;
      dragging = true; moved = false;
      offsetX = e.clientX / scale - node.x;
      offsetY = e.clientY / scale - node.y;
    };
    window.addEventListener('mousemove', (e) => {
      if (!dragging) return;
      if (!moved) { saveHistory(); moved = true; }
      node.x = e.clientX / scale - offsetX;
      node.y = e.clientY / scale - offsetY;
      card.style.left = node.x + 'px';
      card.style.top = node.y + 'px';
      renderConnections();
    });
    window.addEventListener('mouseup', () => dragging = false);

    world.appendChild(card);
  });

  renderConnections();
}

function renderConnections() {
  svg.innerHTML = '';
  connections.forEach((conn, idx) => {
    const elA = document.querySelector(`.node-card[data-id="${conn.fromId}"]`);
    const elB = document.querySelector(`.node-card[data-id="${conn.toId}"]`);
    if (!elA || !elB) return;

    const x1 = parseFloat(elA.style.left) + elA.offsetWidth / 2 + 2000;
    const y1 = parseFloat(elA.style.top) + elA.offsetHeight / 2 + 2000;
    const x2 = parseFloat(elB.style.left) + elB.offsetWidth / 2 + 2000;
    const y2 = parseFloat(elB.style.top) + elB.offsetHeight / 2 + 2000;

    const path = document.createElementNS('http://w3.org', 'path');
    const dx = Math.abs(x2 - x1) * 0.5;
    path.setAttribute('d', `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`);
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', '#38bdf8');
    path.setAttribute('stroke-width', '2.5');
    path.style.pointerEvents = 'stroke';
    path.style.cursor = 'pointer';
    path.onclick = () => { saveHistory(); connections.splice(idx, 1); renderConnections(); };
    svg.appendChild(path);
  });
}

// --- КАРТИНКИ (Кнопка, Drag&Drop, Ctrl+V) ---
function addImageNode(src) {
  saveHistory();
  const offset = (Math.random() - 0.5) * 120;
  const imgHTML = `<img src="${src}" style="max-width: 240px; max-height: 240px; border-radius: 8px; display: block; pointer-events: none;">`;
  nodesData.push({ id: 'node_' + Date.now(), x: -110 + offset, y: -80 + offset, text: imgHTML });
  renderBoard();
}

function handleImageFile(file) {
  if (!file || !file.type.startsWith('image/')) return;
  const reader = new FileReader();
  reader.onload = (e) => addImageNode(e.target.result);
  reader.readAsDataURL(file);
}

const imgInput = document.getElementById('img-input');
document.getElementById('add-img-btn').onclick = () => imgInput.click();
imgInput.onchange = (e) => handleImageFile(e.target.files[0]);

viewport.ondragover = (e) => e.preventDefault();
viewport.ondrop = (e) => {
  e.preventDefault();
  if (e.dataTransfer.files.length > 0) handleImageFile(e.dataTransfer.files[0]);
};

window.addEventListener('paste', (e) => {
  const items = e.clipboardData?.items;
  if (!items) return;
  for (let item of items) {
    if (item.type.startsWith('image/')) { handleImageFile(item.getAsFile()); break; }
  }
});

// --- ОСТАЛЬНЫЕ ИНСТРУМЕНТЫ ---
document.getElementById('add-card-btn').onclick = () => {
  saveHistory();
  const offset = (Math.random() - 0.5) * 140;
  nodesData.push({ id: 'node_' + Date.now(), x: -90 + offset, y: -40 + offset, text: 'Новая идея...' });
  renderBoard();
};

const drawBtn = document.getElementById('draw-btn');
drawBtn.onclick = () => {
  drawMode = !drawMode;
  document.body.classList.toggle('draw-mode', drawMode);
  drawBtn.classList.toggle('active', drawMode);
};

canvas.onmousedown = (e) => {
  if (!drawMode) return;
  saveHistory();
  placeholder.style.opacity = '0';
  isDrawing = true;
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(e.offsetX, e.offsetY);
};
canvas.onmousemove = (e) => { if (isDrawing) { ctx.lineTo(e.offsetX, e.offsetY); ctx.stroke(); } };

document.getElementById('center-btn').onclick = () => {
  scale = 1; panX = window.innerWidth / 2; panY = window.innerHeight / 2;
  updateTransform();
};

const rocketBtn = document.getElementById('rocket-btn');
let rocketTimer = null;
rocketBtn.onmousedown = () => {
  rocketBtn.classList.add('charging');
  rocketTimer = setTimeout(() => {
    saveHistory();
    nodesData = [];
    connections = [];
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    renderBoard();
    rocketBtn.classList.remove('charging');
  }, 1000);
};
rocketBtn.onmouseup = rocketBtn.onmouseleave = () => { clearTimeout(rocketTimer); rocketBtn.classList.remove('charging'); };

document.getElementById('save-json').onclick = () => {
  const blob = new Blob([JSON.stringify({ nodes: nodesData, connections }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'workspace.json';
  a.click();
};

const fileInput = document.getElementById('file-input');
document.getElementById('load-json').onclick = () => fileInput.click();
fileInput.onchange = (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    saveHistory();
    const data = JSON.parse(ev.target.result);
    nodesData = data.nodes || [];
    connections = data.connections || [];
    renderBoard();
  };
  reader.readAsText(file);
};
