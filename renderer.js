const workspace = document.getElementById('main-workspace');
const initialHomeHTML = workspace ? workspace.innerHTML : '';

// Официальный API для аддонов
const packageOpenListeners = [];
window.RedHub = {
  version: '0.1.0',
  addMenuButton: (label, onClick) => {
    const menu = document.querySelector('.menu-items');
    if (!menu) return;
    const btn = document.createElement('span');
    btn.textContent = label;
    btn.style.color = 'var(--accent)';
    btn.onclick = onClick;
    menu.appendChild(btn);
  },
  onPackageOpen: (callback) => packageOpenListeners.push(callback)
};

// Кнопки управления окном
const btnMin = document.getElementById('btn-min');
const btnMax = document.getElementById('btn-max');
const btnClose = document.getElementById('btn-close');
const btnHome = document.getElementById('btn-home');

if (btnMin) btnMin.onclick = () => window.hubAPI.windowAction('minimize');
if (btnMax) btnMax.onclick = () => window.hubAPI.windowAction('maximize');
if (btnClose) btnClose.onclick = () => window.hubAPI.windowAction('close');

if (btnHome) {
  btnHome.onclick = () => {
    workspace.style.padding = '24px';
    workspace.innerHTML = initialHomeHTML;
    loadLiveNews();
  };
}

// Загрузка новостей или экран офлайн-ошибки на весь экран
async function loadLiveNews() {
  const feed = document.getElementById('news-feed');
  if (!feed) return;

  try {

    const apiUrl = 'https://dev.to' + '/api/articles?per_page=5&tag=opensource';
    const response = await fetch(apiUrl);


    if (!response.ok) throw new Error('Network error');
    const articles = await response.json();

    feed.innerHTML = articles.map(post => `
      <div style="background: var(--bg-panel); border: 1px solid var(--border-color); border-radius: 12px; padding: 14px; margin-bottom: 12px;">
        <div style="font-weight: 600; color: var(--text-main); margin-bottom: 4px;">${post.title}</div>
        <div style="font-size: 12px; color: var(--text-muted); margin-bottom: 8px;">Автор: ${post.user.name}</div>
        <a href="${post.url}" target="_blank" style="color: var(--accent); font-size: 13px; text-decoration: none;">Читать в браузере →</a>
      </div>
    `).join('');
  } catch (err) {
    feed.innerHTML = `
      <div style="flex: 1; width: 100%; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; padding: 24px; border: 1px dashed var(--border-color); border-radius: 16px;">
        <div style="font-size: 48px; margin-bottom: 12px;">💤🖥️💨</div>
        <h2 style="color: var(--text-main); margin-bottom: 6px;">Something's off!</h2>
        <p style="color: var(--text-muted); margin-bottom: 20px;">can't reach the news server... (offline)</p>
        <button onclick="loadLiveNews()" style="padding: 8px 20px; border-radius: 999px; border: 1px solid var(--accent); background: var(--bg-pill); color: var(--text-main); cursor: pointer;">
          ↻ Повторить
        </button>
      </div>
    `;
  }
}

// Переключатель тем и туториал без эмодзи
const btnThemes = document.getElementById('btn-themes');
if (btnThemes) {
  btnThemes.onclick = async () => {
    const themes = await window.hubAPI.getThemes();
    const currentTheme = localStorage.getItem('redhub-theme') || 'default.css';

    workspace.style.padding = '24px';
    workspace.innerHTML = `
      <h1 class="news-title">&gt;Themes Studio</h1>
      <p style="color: var(--text-muted); margin-bottom: 16px;">Выбери тему оформления или создай свой .css файл в папке themes/:</p>
      <div id="themes-grid" style="display: flex; gap: 12px; flex-wrap: wrap; margin-bottom: 20px;"></div>
      <button id="open-themes-dir" style="padding: 8px 16px; background: var(--bg-pill); color: var(--text-main); border: 1px solid var(--border-color); border-radius: 8px; cursor: pointer; align-self: flex-start;">
        Открыть папку themes/
      </button>

      <div class="theme-tutorial" style="margin-top: 24px; line-height: 1.6; color: var(--text-muted); max-width: 720px;">
        <h2 style="color: var(--text-main); margin-bottom: 12px;">Руководство по созданию и редактированию тем</h2>
        <p style="margin-bottom: 16px;">
          Внешний вид RedHub полностью управляется через стандартные CSS-файлы. Вы можете изменить палитру цветов, скругления углов, шрифты и поведение любых элементов интерфейса.
        </p>
        <h3 style="color: var(--text-main); margin: 16px 0 8px;">1. Как создать свою тему</h3>
        <ol style="padding-left: 20px; margin-bottom: 16px;">
          <li>Нажмите кнопку «Открыть папку themes/» выше.</li>
          <li>Скопируйте существующий файл <code>default.css</code> и переименуйте копию (например, в <code>my-theme.css</code>).</li>
          <li>Откройте новый файл в любом текстовом редакторе или редакторе кода.</li>
          <li>Вернитесь в RedHub и заново откройте раздел Themes — ваша тема автоматически появится в списке.</li>
        </ol>
        <h3 style="color: var(--text-main); margin: 16px 0 8px;">2. Основные CSS-переменные</h3>
        <ul style="padding-left: 20px; margin-bottom: 16px;">
          <li><code>--bg-main</code> — основной фон рабочей области.</li>
          <li><code>--bg-panel</code> — фон левой боковой панели и верхней шапки окна.</li>
          <li><code>--bg-pill</code> — фон капсул пакетов, аддонов и кнопок.</li>
          <li><code>--bg-pill-hover</code> — цвет капсул и кнопок при наведении курсора.</li>
          <li><code>--text-main</code> — основной цвет заголовков и активного текста.</li>
          <li><code>--text-muted</code> — второстепенный цвет описаний, версий и подписей.</li>
          <li><code>--accent</code> — акцентный цвет активных элементов, индикаторов и кнопок запуска.</li>
          <li><code>--border-color</code> — цвет разделительных линий и рамок.</li>
        </ul>
      </div>
    `;

    const grid = document.getElementById('themes-grid');
    themes.forEach(file => {
      const btn = document.createElement('button');
      btn.textContent = file === currentTheme ? `✓ ${file}` : file;
      btn.style.cssText = 'padding: 10px 18px; border-radius: 999px; border: 1px solid var(--accent); background: var(--bg-panel); color: var(--text-main); cursor: pointer;';
      btn.onclick = () => {
        applyTheme(file);
        localStorage.setItem('redhub-theme', file);
        btnThemes.click();
      };

      grid.appendChild(btn);
    });

    document.getElementById('open-themes-dir').onclick = () => window.hubAPI.openThemesFolder();
  };
}

async function applyTheme(fileName) {
  const themesDir = await window.hubAPI.getThemesDir();
  const themeLink = document.getElementById('custom-theme');
  if (themeLink) {
    const cleanPath = themesDir.replace(/\\/g, '/');
    themeLink.href = `file:///${cleanPath}/${fileName}`;
  }
}

const savedTheme = localStorage.getItem('redhub-theme') || 'default.css';
applyTheme(savedTheme);


// --- КАРТОЧКА ИНФОРМАЦИИ О ПАКЕТЕ ИЛИ АДДОНЕ (кнопка i) ---
// 2. Чистая функция openModuleInfo (с рабочей кнопкой Удалить и без дубля кнопки запуска):
function openModuleInfo(mod, isAddon = false) {
  workspace.style.padding = '24px';
  const tagsHTML = (mod.tags || ['General']).map(t =>
    `<span style="background: var(--bg-pill); border: 1px solid var(--border-color); padding: 4px 12px; border-radius: 999px; font-size: 12px; color: var(--accent);">#${t}</span>`
  ).join(' ');

  const permsHTML = (mod.permissions || ['none']).map(p => `<code>${p}</code>`).join(', ');
  const securityBadge = mod.has_binaries
    ? '<span style="color: #f43f5e; font-weight: 600;">⚠ Содержит бинарные файлы</span>'
    : '<span style="color: #4ade80; font-weight: 600;">✓✓ Открытый исходный код</span>';

  workspace.innerHTML = `
    <div style="max-width: 640px; background: var(--bg-panel); border: 1px solid var(--border-color); border-radius: 16px; padding: 24px;">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px;">
        <div>
          <span style="font-size: 12px; text-transform: uppercase; color: var(--accent); letter-spacing: 1px;">
            ${isAddon ? 'Addon' : 'Package'} • v${mod.version || '1.0.0'}
          </span>
          <h1 style="font-size: 28px; color: var(--text-main); margin-top: 4px;">${mod.name}</h1>
          <div style="font-size: 13px; color: var(--text-muted); margin-top: 4px;">Автор: @${mod.author || 'Unknown'}</div>
        </div>
        <div>${securityBadge}</div>
      </div>

      <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 16px;">${tagsHTML}</div>

      <p style="color: var(--text-muted); line-height: 1.6; margin-bottom: 16px;">
        ${mod.description || 'Модуль экосистемы RedHub. Установлен в локальную директорию и готов к работе.'}
      </p>

      <div style="background: var(--bg-main); border: 1px solid var(--border-color); border-radius: 10px; padding: 12px; font-size: 13px; color: var(--text-muted); margin-bottom: 20px;">
        <div><strong>ID модуля:</strong> <code>${mod.id}</code></div>
        <div style="margin-top: 4px;"><strong>Запрашиваемые права:</strong> ${permsHTML}</div>
        <div style="margin-top: 4px;"><strong>Путь:</strong> <code>${mod.folderPath}</code></div>
      </div>

      <div style="display: flex; gap: 12px;">
        ${!isAddon ? `<button id="info-launch-btn" style="padding: 10px 24px; border-radius: 999px; border: none; background: var(--accent); color: #0f172a; font-weight: 600; cursor: pointer;">▷ Запустить пакет</button>` : ''}
        <button id="info-delete-btn" style="padding: 10px 20px; border-radius: 999px; border: 1px solid #f43f5e; background: transparent; color: #f43f5e; font-weight: 600; cursor: pointer;">Удалить</button>
      </div>
    </div>
  `;

  const launchBtn = document.getElementById('info-launch-btn');
  if (launchBtn) launchBtn.onclick = () => openPackage(mod);

  document.getElementById('info-delete-btn').onclick = async () => {
    if (confirm(`Точно удалить "${mod.name}" с диска?`)) {
      const res = await window.hubAPI.deleteModule(mod.folderPath);
      if (res.success) location.reload();
    }
  };
}

// --- ЗАГРУЗКА ПАКЕТОВ (с кнопкой i) ---
async function loadPackages() {
  const packages = await window.hubAPI.getPackages();
  const listContainer = document.getElementById('packages-list');
  if (!listContainer) return;

  listContainer.innerHTML = '';
  packages.forEach(pkg => {
    const item = document.createElement('div');
    item.className = 'package-pill';
    item.style.gridTemplateColumns = '1fr auto auto auto';
    item.innerHTML = `
      <span>${pkg.name}</span>
      <span class="pkg-version">${pkg.version}</span>
      <button class="info-btn" title="О пакете">i</button>
      <button class="launch-btn" title="Запустить">▷</button>
    `;
    item.querySelector('.info-btn').onclick = () => openModuleInfo(pkg, false);
    item.querySelector('.launch-btn').onclick = () => openPackage(pkg);
    listContainer.appendChild(item);
  });
}

function openPackage(pkg) {
  workspace.style.padding = '0';
  workspace.innerHTML = `
    <iframe src="file://${pkg.folderPath}/index.html" style="width:100%; height:100%; border:none;"></iframe>
  `;
  packageOpenListeners.forEach(fn => fn(pkg));
}

// --- ЗАГРУЗКА АДДОНОВ (с тумблером и кнопкой i) ---
async function loadAddons() {
  const addons = await window.hubAPI.getAddons();
  const addonsContainer = document.getElementById('addons-list');
  if (!addonsContainer) return;

  // Храним список выключенных аддонов в localStorage
  const disabledAddons = JSON.parse(localStorage.getItem('redhub-disabled-addons') || '[]');
  addonsContainer.innerHTML = '';

  addons.forEach(addon => {
    const isEnabled = !disabledAddons.includes(addon.id);

    const item = document.createElement('div');
    item.className = `package-pill ${isEnabled ? '' : 'disabled'}`;
    item.style.gridTemplateColumns = '1fr auto auto';
    item.innerHTML = `
      <span title="${addon.name}">${addon.name}</span>
      <button class="info-btn" title="Об аддоне">i</button>
      <label class="addon-toggle" title="${isEnabled ? 'Выключить аддон' : 'Включить аддон'}">
        <input type="checkbox" ${isEnabled ? 'checked' : ''}>
        <span class="toggle-slider"></span>
      </label>
    `;

    item.querySelector('.info-btn').onclick = () => openModuleInfo(addon, true);

    // Переключение тумблера
    item.querySelector('input').onchange = (e) => {
      let currentDisabled = JSON.parse(localStorage.getItem('redhub-disabled-addons') || '[]');
      if (e.target.checked) {
        currentDisabled = currentDisabled.filter(id => id !== addon.id);
      } else {
        if (!currentDisabled.includes(addon.id)) currentDisabled.push(addon.id);
      }
      localStorage.setItem('redhub-disabled-addons', JSON.stringify(currentDisabled));
      // Перезагружаем окно, чтобы корректно очистить или запустить фоновые скрипты аддона
      location.reload();
    };

    addonsContainer.appendChild(item);

    // Запускаем скрипт аддона только если тумблер включен
    if (isEnabled) {
      const script = document.createElement('script');
      script.src = `file://${addon.folderPath}/${addon.entry || 'script.js'}`;
      document.body.appendChild(script);
    }
  });
}


const addPkgBtn = document.getElementById('add-package-btn');
if (addPkgBtn) addPkgBtn.onclick = async () => {
  const res = await window.hubAPI.installModule('packages');
  if (res.success) loadPackages();
};

const addAddonBtn = document.getElementById('add-addon-btn');
if (addAddonBtn) addAddonBtn.onclick = async () => {
  const res = await window.hubAPI.installModule('addons');
  if (res.success) loadAddons();
};

loadLiveNews();
loadPackages();
loadAddons();

// --- БИБЛИОТЕКА КАК В STEAM (по клику на Packages в верхнем меню) ---
// 3. Чистая функция openLibrary (без лишнего кода удаления внутри):
async function openLibrary() {
  const packages = await window.hubAPI.getPackages();
  workspace.style.padding = '24px';

  workspace.innerHTML = `
    <div class="library-header">
      <h1 class="news-title" style="margin:0;">&gt;Your Library (${packages.length})</h1>
      <div style="display:flex; gap:10px;">
        <input type="text" id="lib-search" class="library-search" placeholder="Поиск по названию или #тегу...">
        <button id="lib-install-btn" style="padding: 8px 16px; border-radius: 999px; border: 1px solid var(--accent); background: var(--bg-pill); color: var(--text-main); cursor: pointer;">+ Установить</button>
      </div>
    </div>
    <div id="library-grid" class="library-grid"></div>
  `;

  const grid = document.getElementById('library-grid');

  function renderCards(filterText = '') {
    const query = filterText.toLowerCase().trim();
    const filtered = packages.filter(p =>
      p.name.toLowerCase().includes(query) ||
      (p.tags || []).some(t => ('#' + t.toLowerCase()).includes(query))
    );

    grid.innerHTML = '';
    filtered.forEach(pkg => {
      const card = document.createElement('div');
      card.className = 'steam-card';
      const statusBadge = pkg.has_binaries
        ? '<span class="steam-status" style="color:#f43f5e;">⚠ BIN</span>'
        : '<span class="steam-status" style="color:#4ade80;">✓✓ OSS</span>';
      const tags = (pkg.tags || ['Tool']).map(t => `#${t}`).join(' ');

      card.innerHTML = `
        <div class="steam-banner">
          ${pkg.name.slice(0, 2).toUpperCase()}
          ${statusBadge}
        </div>
        <div class="steam-body">
          <div>
            <div style="font-size: 16px; font-weight: 700; color: var(--text-main);">${pkg.name}</div>
            <div style="font-size: 12px; color: var(--text-muted);">v${pkg.version} • @${pkg.author || 'CoolDude'}</div>
          </div>
          <div style="font-size: 12px; color: var(--accent);">${tags}</div>
          <div class="steam-actions">
            <button class="steam-play-btn">▷ ИГРАТЬ / ЗАПУСК</button>
            <button class="info-btn" style="border-radius: 8px; width: 34px; height: 34px;" title="Инфо и удаление">i</button>
          </div>
        </div>
      `;

      card.querySelector('.steam-play-btn').onclick = () => openPackage(pkg);
      card.querySelector('.info-btn').onclick = () => openModuleInfo(pkg, false);
      grid.appendChild(card);
    });
  }

  renderCards();
  document.getElementById('lib-search').oninput = (e) => renderCards(e.target.value);
  document.getElementById('lib-install-btn').onclick = async () => {
    const res = await window.hubAPI.installModule('packages');
    if (res.success) { loadPackages(); openLibrary(); }
  };
}
const btnLibrary = document.getElementById('btn-library');
if (btnLibrary) btnLibrary.onclick = openLibrary;
