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
  let pathsHTML = '';
  connections.forEach((conn, idx) => {
    const elA = document.querySelector(`.node-card[data-id="${conn.fromId}"]`);
    const elB = document.querySelector(`.node-card[data-id="${conn.toId}"]`);
    if (!elA || !elB) return;

    const leftA = parseFloat(elA.style.left);
    const leftB = parseFloat(elB.style.left);
    const centerA = leftA + elA.offsetWidth / 2;
    const centerB = leftB + elB.offsetWidth / 2;

    // Если карточка B правее A — берем правую точку A и левую точку B (и наоборот)
    const isBOnRight = centerB >= centerA;
    const x1 = (isBOnRight ? leftA + elA.offsetWidth : leftA) + 2000;
    const y1 = parseFloat(elA.style.top) + elA.offsetHeight / 2 + 2000;

    const x2 = (isBOnRight ? leftB : leftB + elB.offsetWidth) + 2000;
    const y2 = parseFloat(elB.style.top) + elB.offsetHeight / 2 + 2000;

    const dir = isBOnRight ? 1 : -1;
    const dx = Math.max(40, Math.abs(x2 - x1) * 0.5) * dir;
    const d = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;

    pathsHTML += `<path data-idx="${idx}" d="${d}" fill="none" stroke="var(--accent, #38bdf8)" stroke-width="3" style="pointer-events: stroke; cursor: pointer;"></path>`;
  });

  svg.innerHTML = pathsHTML;

  svg.querySelectorAll('path').forEach(path => {
    path.onclick = () => {
      saveHistory();
      connections.splice(Number(path.dataset.idx), 1);
      renderConnections();
    };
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

function launchRocketExplosion() {
  saveHistory();

  const rect = rocketBtn.getBoundingClientRect();
  const startX = rect.left + rect.width / 2;
  const startY = rect.top + rect.height / 2;
  const targetX = window.innerWidth / 2;
  const targetY = window.innerHeight / 2;

  const rocket = document.createElement('div');
  rocket.className = 'flying-rocket';
  rocket.style.transformOrigin = '50% 15%';
  rocket.innerHTML = `
    <svg width="38" height="38" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2.5c-3.5 3.5-5 8-5 12h10c0-4-1.5-8.5-5-12z"/>
      <path d="M7 14.5l-3 3v2.5l4.5-1.5M17 14.5l3 3v2.5l-4.5-1.5" opacity="0.8"/>
      <circle cx="12" cy="10" r="1.8" fill="#0f172a"/>
      <path d="M9.5 16.5L12 22l2.5-5.5z" fill="#fbbf24"/>
    </svg>
  `;
  document.body.appendChild(rocket);

  const duration = 680;
  const wobbleAmp = (Math.random() > 0.5 ? 1 : -1) * (55 + Math.random() * 45);
  const wobbleFreq = 2.5 + Math.random() * 1.5;
  const startTime = performance.now();

  let prevX = startX;
  let prevY = startY;

  function animateFlight(now) {
    const elapsed = now - startTime;
    const t = Math.min(elapsed / duration, 1);
    const ease = t * t;

    const baseX = startX + (targetX - startX) * ease;
    const baseY = startY + (targetY - startY) * ease;

    const dxLine = targetX - startX;
    const dyLine = targetY - startY;
    const len = Math.hypot(dxLine, dyLine) || 1;
    const perpX = -dyLine / len;
    const perpY = dxLine / len;

    const offset = Math.sin(t * Math.PI * wobbleFreq) * Math.sin(t * Math.PI) * wobbleAmp;
    const curX = baseX + perpX * offset;
    const curY = baseY + perpY * offset;

    const moveAngle = Math.atan2(curY - prevY, curX - prevX) * (180 / Math.PI) + 90;
    const currentScale = 1 + ease * 1.2;

    rocket.style.left = curX + 'px';
    rocket.style.top = curY + 'px';
    rocket.style.transform = `translate(-50%, -15%) rotate(${moveAngle}deg) scale(${currentScale})`;

    if (Math.random() > 0.45) {
      const trail = document.createElement('div');
      trail.style.cssText = `
        position: fixed; left: ${curX}px; top: ${curY}px; width: 6px; height: 6px;
        border-radius: 50%; background: #fbbf24; pointer-events: none; z-index: 9997;
        transition: opacity 0.35s, transform 0.35s;
      `;
      document.body.appendChild(trail);
      requestAnimationFrame(() => {
        trail.style.opacity = '0';
        trail.style.transform = 'scale(0.1)';
      });
      setTimeout(() => trail.remove(), 360);
    }

    prevX = curX;
    prevY = curY;

    if (t < 1) {
      requestAnimationFrame(animateFlight);
    } else {
      rocket.remove();

      document.body.classList.add('exploding');
      setTimeout(() => document.body.classList.remove('exploding'), 500);

      const wave = document.createElement('div');
      wave.className = 'shockwave';
      document.body.appendChild(wave);
      setTimeout(() => wave.remove(), 700);

      const colors = ['#f43f5e', '#38bdf8', '#fbbf24', '#a855f7', '#ffffff'];
      for (let i = 0; i < 32; i++) {
        const spark = document.createElement('div');
        spark.className = 'spark-particle';
        spark.style.background = colors[i % colors.length];
        document.body.appendChild(spark);

        const angle = (Math.PI * 2 * i) / 32 + (Math.random() - 0.5) * 0.3;
        const dist = 180 + Math.random() * 400;
        const sx = Math.cos(angle) * dist;
        const sy = Math.sin(angle) * dist;

        requestAnimationFrame(() => {
          spark.style.transform = `translate(${sx}px, ${sy}px) rotate(${Math.random() * 360}deg) scale(0.2)`;
          spark.style.opacity = '0';
        });
        setTimeout(() => spark.remove(), 650);
      }

      svg.innerHTML = '';
      const cards = document.querySelectorAll('.node-card');
      cards.forEach(card => {
        const cRect = card.getBoundingClientRect();
        const angle = Math.atan2(cRect.top - targetY, cRect.left - targetX);
        const flyX = Math.cos(angle) * 950;
        const flyY = Math.sin(angle) * 950;
        card.style.transition = 'transform 0.55s ease-in, opacity 0.55s ease-in';
        card.style.transform = `translate(${flyX}px, ${flyY}px) rotate(${(Math.random() - 0.5) * 180}deg) scale(0.4)`;
        card.style.opacity = '0';
      });

      setTimeout(() => {
        nodesData = [];
        connections = [];
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        renderBoard();
      }, 520);
    }
  }

  requestAnimationFrame(animateFlight);
}

rocketBtn.onmousedown = () => {
  rocketBtn.classList.add('charging');
  rocketTimer = setTimeout(() => {
    rocketBtn.classList.remove('charging');
    launchRocketExplosion();
  }, 1000);
};
rocketBtn.onmouseup = rocketBtn.onmouseleave = () => {
  clearTimeout(rocketTimer);
  rocketBtn.classList.remove('charging');
};


rocketBtn.onmousedown = () => {
  rocketBtn.classList.add('charging');
  rocketTimer = setTimeout(() => {
    rocketBtn.classList.remove('charging');
    launchRocketExplosion();
  }, 1000);
};
rocketBtn.onmouseup = rocketBtn.onmouseleave = () => {
  clearTimeout(rocketTimer);
  rocketBtn.classList.remove('charging');
};


rocketBtn.onmouseup = rocketBtn.onmouseleave = () => { clearTimeout(rocketTimer); rocketBtn.classList.remove('charging'); };

document.getElementById('save-json').onclick = () => {
  const payload = {
    nodes: nodesData,
    connections: connections,
    drawing: canvas.toDataURL('image/png')
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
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

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (data.drawing) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0);
      img.src = data.drawing;
    }
    renderBoard();
  };
  reader.readAsText(file);
};

