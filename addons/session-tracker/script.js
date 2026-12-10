(function () {
  let activePackage = 'Hub';
  let seconds = 0;

  // 1. Создаем виджет таймера в верхней панели Хаба
  const menu = document.querySelector('.menu-items');
  if (!menu) return;

  const trackerBtn = document.createElement('span');
  trackerBtn.style.cssText = 'color: var(--accent); font-weight: 600; margin-left: auto; padding-right: 12px;';
  trackerBtn.title = 'Нажми, чтобы открыть быстрые заметки и статистику';
  menu.appendChild(trackerBtn);

  function formatTime(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function updateDisplay() {
    trackerBtn.textContent = `[${activePackage} • ${formatTime(seconds)}]`;
  }

  // Запускаем фоновый таймер
  updateDisplay();
  setInterval(() => {
    seconds++;
    updateDisplay();
  }, 1000);

  // 2. Подписываемся на открытие пакетов через официальный API RedHub
  if (window.RedHub && window.RedHub.onPackageOpen) {
    window.RedHub.onPackageOpen((pkg) => {
      activePackage = pkg.name;
      seconds = 0; // Сбрасываем таймер при переходе в новый инструмент
      updateDisplay();
    });
  }

  // Возврат на Home
  const homeBtn = document.getElementById('btn-home');
  if (homeBtn) {
    homeBtn.addEventListener('click', () => {
      activePackage = 'Hub';
      seconds = 0;
      updateDisplay();
    });
  }

  // 3. Плавающее окно быстрых заметок поверх любого пакета
  const notePopup = document.createElement('div');
  notePopup.style.cssText = `
    position: fixed; top: 44px; right: 16px; width: 280px;
    background: var(--bg-panel); border: 1px solid var(--accent);
    border-radius: 12px; padding: 14px; z-index: 9999;
    box-shadow: 0 10px 25px rgba(0,0,0,0.4); display: none;
  `;
  notePopup.innerHTML = `
    <div style="display:flex; justify-content:space-between; margin-bottom:8px; font-size:13px; color:var(--text-main); font-weight:600;">
      <span>Быстрая заметка (Addon)</span>
      <span id="close-note-popup" style="cursor:pointer; color:var(--text-muted);">✕</span>
    </div>
    <textarea id="addon-scratchpad" placeholder="Запиши идею или чек-лист задачи..." style="
      width: 100%; height: 110px; background: var(--bg-main); color: var(--text-main);
      border: 1px solid var(--border-color); border-radius: 8px; padding: 8px;
      resize: none; font-size: 13px; outline: none;
    "></textarea>
  `;
  document.body.appendChild(notePopup);

  const textarea = document.getElementById('addon-scratchpad');
  textarea.value = localStorage.getItem('redhub-addon-notes') || '';
  textarea.oninput = () => localStorage.setItem('redhub-addon-notes', textarea.value);

  trackerBtn.onclick = () => {
    notePopup.style.display = notePopup.style.display === 'none' ? 'block' : 'none';
  };
  document.getElementById('close-note-popup').onclick = () => {
    notePopup.style.display = 'none';
  };
})();
