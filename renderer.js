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

    // Считываем текущие цвета из активной темы для инициализации палитр
    const compStyles = getComputedStyle(document.documentElement);
    const getVar = (name, fallback) => {
      const val = compStyles.getPropertyValue(name).trim();
      return /^#[0-9A-Fa-f]{6}$/.test(val) ? val : fallback;
    };

    const varsConfig = [
      { key: '--bg-main', label: 'Основной фон', def: getVar('--bg-main', '#232a31') },
      { key: '--bg-panel', label: 'Боковая панель и шапка', def: getVar('--bg-panel', '#2b343d') },
      { key: '--bg-pill', label: 'Фон плашек и кнопок', def: getVar('--bg-pill', '#343f4a') },
      { key: '--bg-pill-hover', label: 'Наведение на плашки', def: getVar('--bg-pill-hover', '#3f4c59') },
      { key: '--text-main', label: 'Основной текст', def: getVar('--text-main', '#e2e8f0') },
      { key: '--text-muted', label: 'Второстепенный текст', def: getVar('--text-muted', '#94a3b8') },
      { key: '--accent', label: 'Акцентный цвет', def: getVar('--accent', '#38bdf8') },
      { key: '--border-color', label: 'Цвет рамок и линий', def: getVar('--border-color', '#3d4854') }
    ];

    workspace.style.padding = '24px';
    workspace.innerHTML = `
      <h1 class="news-title">&gt;Themes Studio</h1>
      <p style="color: var(--text-muted); margin-bottom: 14px;">Установленные темы оформления:</p>
      <div id="themes-grid" style="display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 24px;"></div>

      <!-- ВИЗУАЛЬНЫЙ КОНСТРУКТОР ТЕМ -->
      <div style="background: var(--bg-panel); border: 1px solid var(--border-color); border-radius: 16px; padding: 22px; max-width: 760px; margin-bottom: 24px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; flex-wrap: wrap; gap: 10px;">
          <h2 style="color: var(--text-main); font-size: 20px;">Визуальный конструктор темы</h2>
          <button id="open-themes-dir" style="padding: 6px 14px; background: var(--bg-pill); color: var(--text-main); border: 1px solid var(--border-color); border-radius: 8px; cursor: pointer; font-size: 12px;">
            Открыть папку themes/
          </button>
        </div>

        <p style="color: var(--text-muted); font-size: 13px; margin-bottom: 16px;">
          Меняй цвета на палитрах — интерфейс перекрашивается в реальном времени. Когда результат понравится, сохрани его в новый файл.
        </p>

        <div id="color-pickers-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px; margin-bottom: 20px;"></div>

        <div style="display: flex; gap: 12px; align-items: center; flex-wrap: wrap; padding-top: 14px; border-top: 1px solid var(--border-color);">
          <input type="text" id="new-theme-name" placeholder="Название темы (например: ocean-dark)" style="flex: 1; min-width: 200px; background: var(--bg-main); border: 1px solid var(--border-color); border-radius: 999px; padding: 9px 16px; color: var(--text-main); outline: none;">
          <button id="save-theme-btn" style="padding: 10px 22px; border-radius: 999px; border: none; background: var(--accent); color: #0f172a; font-weight: 800; cursor: pointer;">
            Сохранить как .css
          </button>
        </div>
      </div>

      <div class="theme-tutorial" style="line-height: 1.6; color: var(--text-muted); max-width: 760px;">
        <h3 style="color: var(--text-main); margin-bottom: 8px;">Ручное редактирование CSS</h3>
        <p style="font-size: 13px;">
          Любой созданный файл сохраняется в папку <code>themes/</code>. Вы можете открыть его в редакторе кода и дописать поверх переменных свои правила для скруглений, шрифтов и расположения блоков.
        </p>
      </div>
    `;

    // Отрисовка кнопок существующих тем
    const grid = document.getElementById('themes-grid');
    themes.forEach(file => {
      const btn = document.createElement('button');
      btn.textContent = file === currentTheme ? `✓ ${file}` : file;
      btn.style.cssText = 'padding: 9px 16px; border-radius: 999px; border: 1px solid var(--accent); background: var(--bg-panel); color: var(--text-main); cursor: pointer;';
      btn.onclick = () => {
        // Сбрасываем временные инлайн-переменные конструктора
        varsConfig.forEach(v => document.documentElement.style.removeProperty(v.key));
        applyTheme(file);
        localStorage.setItem('redhub-theme', file);
        btnThemes.click();
      };
      grid.appendChild(btn);
    });

    // Отрисовка палитр конструктора с предпросмотром в реальном времени
    const pickersGrid = document.getElementById('color-pickers-grid');
    const currentValues = {};

    varsConfig.forEach(item => {
      currentValues[item.key] = item.def;
      const row = document.createElement('label');
      row.style.cssText = 'display: flex; align-items: center; gap: 10px; background: var(--bg-main); border: 1px solid var(--border-color); padding: 8px 12px; border-radius: 10px; cursor: pointer; font-size: 13px; color: var(--text-main);';
      row.innerHTML = `
        <input type="color" value="${item.def}" style="width: 28px; height: 28px; border: none; background: transparent; cursor: pointer;">
        <span style="flex: 1;">${item.label}</span>
      `;
      row.querySelector('input').oninput = (e) => {
        currentValues[item.key] = e.target.value;
        document.documentElement.style.setProperty(item.key, e.target.value);
      };
      pickersGrid.appendChild(row);
    });

    // Сохранение новой темы на диск
    document.getElementById('save-theme-btn').onclick = async () => {
      const rawName = document.getElementById('new-theme-name').value.trim();
      if (!rawName) {
        alert('Введи название новой темы!');
        return;
      }
      const cssLines = varsConfig.map(v => `  ${v.key}: ${currentValues[v.key]};`).join('\n');
      const finalCSS = `:root {\n${cssLines}\n}\n`;

      const res = await window.hubAPI.saveCustomTheme(rawName, finalCSS);
      if (res.success) {
        varsConfig.forEach(v => document.documentElement.style.removeProperty(v.key));
        await applyTheme(res.fileName);
        localStorage.setItem('redhub-theme', res.fileName);
        btnThemes.click();
      }
    };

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

// --- ГЕНЕРАТОР ПЛЕЙСХОЛДЕРОВ ДЛЯ БАННЕРОВ И ИКОНОК ---
function getModuleMediaURLs(mod) {
  const cleanFolder = mod.folderPath.replace(/\\/g, '/');

  // Если в manifest.json указаны свои файлы (или лежат стандартные icon.png / banner.png)
  const customBanner = mod.banner ? `file:///${cleanFolder}/${mod.banner}?t=${Date.now()}` : null;
  const customIcon = mod.icon ? `file:///${cleanFolder}/${mod.icon}?t=${Date.now()}` : null;

  // Подбираем уникальный узор и цвета плейсхолдера по ID модуля
  const palettes = [
    ['#0ea5e9', '#3b82f6'], // Синий (Workspace / Canvas)
    ['#ec4899', '#8b5cf6'], // Розово-фиолетовый (Art / Pixel)
    ['#10b981', '#059669'], // Изумрудный (3D / Voxel)
    ['#f59e0b', '#ef4444']  // Оранжево-красный (SDK / Tools)
  ];
  const hash = (mod.id || 'mod').split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const [c1, c2] = palettes[hash % palettes.length];
  const initials = (mod.name || 'MD').slice(0, 2).toUpperCase();

  // Встроенный SVG-баннер с геометрической сеткой
  const fallbackBanner = `data:image/svg+xml;utf8,${encodeURIComponent(`
    <svg xmlns="http://w3.org" width="900" height="240" viewBox="0 0 900 240">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${c1}" stop-opacity="0.35"/>
          <stop offset="100%" stop-color="${c2}" stop-opacity="0.15"/>
        </linearGradient>
        <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
          <path d="M 32 0 L 0 0 0 32" fill="none" stroke="white" stroke-opacity="0.06" stroke-width="1"/>
        </pattern>
      </defs>
      <rect width="900" height="240" fill="#182026"/>
      <rect width="900" height="240" fill="url(#g)"/>
      <rect width="900" height="240" fill="url(#grid)"/>
      <circle cx="780" cy="60" r="110" fill="${c1}" fill-opacity="0.15"/>
      <circle cx="830" cy="190" r="80" fill="${c2}" fill-opacity="0.2"/>
    </svg>
  `)}`;

  // Встроенная SVG-иконка с инициалами
  const fallbackIcon = `data:image/svg+xml;utf8,${encodeURIComponent(`
    <svg xmlns="http://w3.org" width="128" height="128" viewBox="0 0 128 128">
      <defs>
        <linearGradient id="ig" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${c1}"/>
          <stop offset="100%" stop-color="${c2}"/>
        </linearGradient>
      </defs>
      <rect width="128" height="128" rx="24" fill="url(#ig)"/>
      <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#0f172a" font-family="sans-serif" font-weight="800" font-size="48">${initials}</text>
    </svg>
  `)}`;

  return {
    bannerUrl: customBanner || fallbackBanner,
    iconUrl: customIcon || fallbackIcon
  };
}

// --- КАРТОЧКА ИНФОРМАЦИИ О ПАКЕТЕ ИЛИ АДДОНЕ (кнопка i) ---
// 2. Чистая функция openModuleInfo (с рабочей кнопкой Удалить и без дубля кнопки запуска):
function openModuleInfo(mod, isAddon = false) {
  const existingLib = document.querySelector('.library-modal-overlay');
  if (existingLib) existingLib.remove();

  workspace.style.padding = '24px';

  const tagsHTML = (mod.tags || ['General', 'Lanestris']).map(t =>
    `<span style="background: var(--bg-main); border: 1px solid var(--border-color); padding: 4px 12px; border-radius: 999px; font-size: 12px; color: var(--accent);">#${t}</span>`
  ).join(' ');

  const permsList = (mod.permissions && mod.permissions.length > 0)
    ? mod.permissions.map(p => `<div style="padding: 4px 0; color: var(--text-main);">• <code>${p}</code></div>`).join('')
    : '<div style="color: var(--text-muted);">Не требует специальных разрешений</div>';

  const featuresList = (mod.features && mod.features.length > 0)
    ? mod.features.map(f => `<li style="margin-bottom: 6px;">${f}</li>`).join('')
    : `
      <li style="margin-bottom: 6px;">Полная интеграция с рабочим пространством Lanestris</li>
      <li style="margin-bottom: 6px;">Работает локально без обязательного подключения к сети</li>
      <li style="margin-bottom: 6px;">Поддержка кастомных тем оформления ядра</li>
    `;

  const securityBadge = mod.has_binaries
    ? '<span style="background: rgba(244, 63, 94, 0.15); border: 1px solid #f43f5e; color: #f43f5e; padding: 6px 14px; border-radius: 999px; font-size: 12px;">⚠ Содержит бинарные файлы</span>'
    : '<span style="background: rgba(74, 222, 128, 0.15); border: 1px solid #4ade80; color: #4ade80; padding: 6px 14px; border-radius: 999px; font-size: 12px;">✓✓ Открытый исходный код</span>';
  const { bannerUrl, iconUrl } = getModuleMediaURLs(mod);

  workspace.innerHTML = `
         <!-- Верхний баннер с картинкой и иконкой -->
      <div class="steam-detail-page"> <div class="steam-hero" style="position: relative; overflow: hidden; min-height: 190px; align-items: flex-end; background-image: linear-gradient(to top, rgba(15, 23, 42, 0.92), rgba(15, 23, 42, 0.3)), url('${bannerUrl}'); background-size: cover; background-position: center;">
        
        <!-- Кнопки загрузки своих картинок (правый верхний угол баннера) -->
        <div style="position: absolute; top: 16px; right: 16px; display: flex; gap: 8px; align-items: center;">
          ${securityBadge}
          <button id="change-banner-btn" style="background: rgba(15, 23, 42, 0.75); border: 1px solid var(--border-color); color: #e2e8f0; padding: 6px 12px; border-radius: 999px; font-size: 12px; cursor: pointer; backdrop-filter: blur(4px);">
            Сменить баннер
          </button>
        </div>

        <div style="display: flex; align-items: center; gap: 20px; z-index: 2;">
          <!-- Кликабельная иконка (можно нажать, чтобы загрузить свою) -->
          <div id="change-icon-btn" title="Нажми, чтобы сменить иконку" style="width: 82px; height: 82px; border-radius: 18px; border: 2px solid var(--accent); overflow: hidden; flex-shrink: 0; cursor: pointer; position: relative; box-shadow: 0 8px 20px rgba(0,0,0,0.4);">
            <img src="${iconUrl}" style="width: 100%; height: 100%; object-fit: cover; display: block;">
          </div>
          <div>
            <div style="font-size: 12px; text-transform: uppercase; color: var(--accent); letter-spacing: 1px; margin-bottom: 4px;">
              ${isAddon ? 'Фоновый аддон (Addon)' : 'Инструмент (Package)'}
            </div>
            <h1 style="font-size: 32px; color: #ffffff; line-height: 1.1; text-shadow: 0 2px 10px rgba(0,0,0,0.5);">${mod.name}</h1>
            <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px;">${tagsHTML}</div>
          </div>
        </div>
      </div>


      <!-- Полоса действий (как кнопка "Играть" в Steam) -->
      <div class="steam-action-strip">
        <div style="display: flex; align-items: center; gap: 16px;">
          ${!isAddon
            ? `<button id="info-launch-btn" style="padding: 12px 32px; border-radius: 10px; border: none; background: var(--accent); color: #0f172a; font-size: 15px; font-weight: 800; cursor: pointer;">▷ ЗАПУСТИТЬ ИНСТРУМЕНТ</button>`
            : `<span style="color: var(--text-main); font-size: 14px;">Статус работы управляется тумблером в левой панели</span>`
          }
          <span style="font-size: 13px; color: var(--text-muted);">Версия: <strong style="color: var(--text-main);">${mod.version || '1.0.0'}</strong></span>
        </div>
        <button id="info-delete-btn" style="padding: 10px 18px; border-radius: 10px; border: 1px solid #f43f5e; background: transparent; color: #f43f5e; font-size: 13px; cursor: pointer;">
          Удалить с диска
        </button>
      </div>

      <!-- Двухколоночный контент: Описание слева + Детали справа -->
      <div class="steam-detail-columns">
        <div class="steam-box">
          <h2 style="font-size: 18px; color: var(--text-main); margin-bottom: 12px; border-bottom: 1px solid var(--border-color); padding-bottom: 8px;">
            Об этом ${isAddon ? 'аддоне' : 'пакете'}
          </h2>
          <p style="color: var(--text-muted); line-height: 1.7; font-size: 14px; margin-bottom: 20px;">
            ${mod.description || 'Этот модуль разработан для экосистемы Lanestris. Он расширяет возможности вашей рабочей среды и взаимодействует с локальными файлами проекта.'}
          </p>

          <h3 style="font-size: 15px; color: var(--text-main); margin-bottom: 10px;">Ключевые возможности:</h3>
          <ul style="padding-left: 20px; color: var(--text-muted); font-size: 14px; line-height: 1.6;">
            ${featuresList}
          </ul>
        </div>

        <div style="display: flex; flex-direction: column; gap: 16px;">
          <div class="steam-box">
            <h3 style="font-size: 15px; color: var(--text-main); margin-bottom: 10px;">Информация</h3>
            <div class="steam-meta-row">
              <span style="color: var(--text-muted);">Разработчик</span>
              <span style="color: var(--accent);">@${mod.author || 'CoolDude'}</span>
            </div>
            <div class="steam-meta-row">
              <span style="color: var(--text-muted);">Идентификатор</span>
              <code style="color: var(--text-main);">${mod.id}</code>
            </div>
            <div class="steam-meta-row">
              <span style="color: var(--text-muted);">Тип модуля</span>
              <span style="color: var(--text-main);">${isAddon ? 'Addon' : 'Package'}</span>
            </div>
            <div class="steam-meta-row">
              <span style="color: var(--text-muted);">Исходный код</span>
              <span style="color: var(--text-main);">${mod.has_binaries ? 'Бинарный' : 'Открытый'}</span>
            </div>
          </div>

          <div class="steam-box">
            <h3 style="font-size: 15px; color: var(--text-main); margin-bottom: 8px;">Права доступа</h3>
            <div style="font-size: 13px;">${permsList}</div>
            <div style="margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--border-color); font-size: 11px; color: var(--text-muted); word-break: break-all;">
              Путь: ${mod.folderPath}
            </div>
          </div>
        </div>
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
    document.getElementById('change-banner-btn').onclick = async () => {
    const res = await window.hubAPI.setModuleMedia(mod.folderPath, 'banner');
    if (res.success) {
      mod.banner = res.fileName;
      openModuleInfo(mod, isAddon);
      loadPackages();
    }
  };

  document.getElementById('change-icon-btn').onclick = async () => {
    const res = await window.hubAPI.setModuleMedia(mod.folderPath, 'icon');
    if (res.success) {
      mod.icon = res.fileName;
      openModuleInfo(mod, isAddon);
      loadPackages();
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
    item.style.cursor = 'pointer';
    item.style.gridTemplateColumns = '1fr auto auto';
    item.title = 'Нажми, чтобы открыть страницу пакета';
    item.innerHTML = `
      <span>${pkg.name}</span>
      <span class="pkg-version">${pkg.version}</span>
      <button class="launch-btn" title="Быстрый запуск">▷</button>
    `;

    // Клик по самой плашке открывает витрину пакета
    item.onclick = () => openModuleInfo(pkg, false);

    // Клик по кнопке ▷ запускает пакет сразу, не открывая карточку
    item.querySelector('.launch-btn').onclick = (e) => {
      e.stopPropagation();
      openPackage(pkg);
    };

    listContainer.appendChild(item);
  });
}

// Синхронизация активной темы с открытым пакетом внутри iframe
function syncThemeToIframe() {
  const iframe = workspace.querySelector('iframe');
  const mainThemeLink = document.getElementById('custom-theme');
  if (!iframe || !iframe.contentDocument || !mainThemeLink) return;

  let pkgThemeLink = iframe.contentDocument.getElementById('hub-inherited-theme');
  if (!pkgThemeLink) {
    pkgThemeLink = iframe.contentDocument.createElement('link');
    pkgThemeLink.id = 'hub-inherited-theme';
    pkgThemeLink.rel = 'stylesheet';
    iframe.contentDocument.head.prepend(pkgThemeLink);
  }
  pkgThemeLink.href = mainThemeLink.href;

  // Копируем временные цвета из визуального конструктора тем, если он открыт
  const rootStyle = document.documentElement.style;
  for (let i = 0; i < rootStyle.length; i++) {
    const prop = rootStyle[i];
    if (prop.startsWith('--')) {
      iframe.contentDocument.documentElement.style.setProperty(prop, rootStyle.getPropertyValue(prop));
    }
  }
}

function openPackage(pkg) {
  workspace.style.padding = '0';
  workspace.innerHTML = `
    <iframe src="file://${pkg.folderPath}/index.html" style="width:100%; height:100%; border:none;"></iframe>
  `;
  const iframe = workspace.querySelector('iframe');
  iframe.onload = () => syncThemeToIframe();
  packageOpenListeners.forEach(fn => fn(pkg));
}

// --- ЗАГРУЗКА АДДОНОВ (с тумблером и кнопкой i) ---
async function loadAddons() {
  const addons = await window.hubAPI.getAddons();
  const addonsContainer = document.getElementById('addons-list');
  if (!addonsContainer) return;

  const disabledAddons = JSON.parse(localStorage.getItem('redhub-disabled-addons') || '[]');
  addonsContainer.innerHTML = '';

  addons.forEach(addon => {
    const isEnabled = !disabledAddons.includes(addon.id);

    const item = document.createElement('div');
    item.className = `package-pill ${isEnabled ? '' : 'disabled'}`;
    item.style.cursor = 'pointer';
    item.style.gridTemplateColumns = '1fr auto';
    item.title = 'Нажми, чтобы открыть страницу аддона';
    item.innerHTML = `
      <span>${addon.name}</span>
      <label class="addon-toggle" title="${isEnabled ? 'Выключить аддон' : 'Включить аддон'}">
        <input type="checkbox" ${isEnabled ? 'checked' : ''}>
        <span class="toggle-slider"></span>
      </label>
    `;

    // Клик по плашке открывает страницу аддона
    item.onclick = () => openModuleInfo(addon, true);

    // Останавливаем всплытие клика на тумблере, чтобы при переключении не открывалась страница
    const toggleLabel = item.querySelector('.addon-toggle');
    toggleLabel.onclick = (e) => e.stopPropagation();

    item.querySelector('input').onchange = (e) => {
      let currentDisabled = JSON.parse(localStorage.getItem('redhub-disabled-addons') || '[]');
      if (e.target.checked) {
        currentDisabled = currentDisabled.filter(id => id !== addon.id);
      } else {
        if (!currentDisabled.includes(addon.id)) currentDisabled.push(addon.id);
      }
      localStorage.setItem('redhub-disabled-addons', JSON.stringify(currentDisabled));
      location.reload();
    };

    addonsContainer.appendChild(item);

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
  const existing = document.querySelector('.library-modal-overlay');
  if (existing) {
    existing.remove();
    return;
  }

  const packages = await window.hubAPI.getPackages();
  const overlay = document.createElement('div');
  overlay.className = 'library-modal-overlay';

  overlay.innerHTML = `
    <div class="library-modal-window">
      <div class="library-header">
        <h1 class="news-title" style="margin:0;">&gt;Your Library (${packages.length})</h1>
        <div style="display:flex; gap:10px; align-items:center;">
          <input type="text" id="lib-search" class="library-search" placeholder="Поиск по названию или #тегу...">
          <button id="lib-install-btn" style="padding: 8px 16px; border-radius: 999px; border: 1px solid var(--accent); background: var(--bg-pill); color: var(--text-main); cursor: pointer;">+ Установить</button>
          <button id="lib-close-btn" style="width: 34px; height: 34px; border-radius: 50%; border: 1px solid var(--border-color); background: var(--bg-pill); color: var(--text-main); cursor: pointer; font-weight: bold;" title="Закрыть">✕</button>
        </div>
      </div>
      <div id="library-grid" class="library-grid"></div>
    </div>
  `;

  overlay.onclick = (e) => {
    if (e.target === overlay) overlay.remove();
  };
  overlay.querySelector('#lib-close-btn').onclick = () => overlay.remove();

  document.body.appendChild(overlay);
  const grid = overlay.querySelector('#library-grid');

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
      card.style.cursor = 'pointer';
      const statusBadge = pkg.has_binaries
        ? '<span class="steam-status" style="color:#f43f5e;">⚠ BIN</span>'
        : '<span class="steam-status" style="color:#4ade80;">✓✓ OSS</span>';
      const tags = (pkg.tags || ['Tool']).map(t => `#${t}`).join(' ');
      const { bannerUrl } = getModuleMediaURLs(pkg);

      card.innerHTML = `
        <div class="steam-banner" style="background-image: url('${bannerUrl}'); background-size: cover; background-position: center;">
          ${statusBadge}
        </div>
        <div class="steam-body">
          <div>
            <div style="font-size: 16px; font-weight: 700; color: var(--text-main);">${pkg.name}</div>
            <div style="font-size: 12px; color: var(--text-muted);">v${pkg.version} • @${pkg.author || 'CoolDude'}</div>
          </div>
          <div style="font-size: 12px; color: var(--accent);">${tags}</div>
          <div class="steam-actions">
            <button class="steam-play-btn">▷ ЗАПУСТИТЬ</button>
          </div>
        </div>
      `;

      card.onclick = () => openModuleInfo(pkg, false);
      card.querySelector('.steam-play-btn').onclick = (e) => {
        e.stopPropagation();
        overlay.remove();
        openPackage(pkg);
      };
      grid.appendChild(card);
    });
  }

  renderCards();
  overlay.querySelector('#lib-search').oninput = (e) => renderCards(e.target.value);
  overlay.querySelector('#lib-install-btn').onclick = async () => {
    const res = await window.hubAPI.installModule('packages');
    if (res.success) {
      overlay.remove();
      loadPackages();
      refreshDiagnostics();
      openLibrary();
    }
  };
}

const btnLibrary = document.getElementById('btn-library');
if (btnLibrary) btnLibrary.onclick = openLibrary;

// --- ПРАВЫЙ ДОК И ИНТЕРАКТИВНЫЙ ТУТОРИАЛ ---
function startEducation() {
  if (document.querySelector('.edu-overlay')) return;

  const overlay = document.createElement('div');
  overlay.className = 'edu-overlay';
  overlay.innerHTML = `
    <svg class="edu-arrows">
      <defs>
        <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
          <polygon points="0 0, 10 3.5, 0 7" fill="var(--accent)" />
        </marker>
      </defs>
      <path d="M 420 300 Q 340 160 285 95" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-dasharray="6,4" marker-end="url(#arrowhead)" />
      <path d="M 420 360 Q 340 310 285 260" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-dasharray="6,4" marker-end="url(#arrowhead)" />
      <path d="M 680 420 Q 820 550 930 620" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-dasharray="6,4" marker-end="url(#arrowhead)" />
    </svg>

    <div class="edu-hint" style="top: 75px; left: 300px;">Ваши инструменты: нажми на карточку для инфо или ▷ для запуска</div>
    <div class="edu-hint" style="top: 240px; left: 300px;">Фоновые аддоны: включай и выключай тумблерами</div>
    <div class="edu-hint" style="bottom: 110px; right: 90px;">Системный док: диагностика кода, профиль и обучение</div>

    <div class="edu-center">
      <h1>Get started!</h1>
      <p style="color: #94a3b8; font-size: 15px;">Кликни в любом месте экрана, чтобы закрыть подсказки</p>
    </div>
  `;

  overlay.onclick = () => {
    overlay.remove();
    localStorage.setItem('lanestris-edu-seen', 'true');
  };
  document.body.appendChild(overlay);
}

const dockHelp = document.getElementById('dock-help');
if (dockHelp) {
  dockHelp.onclick = () => {
    const existingLib = document.querySelector('.library-modal-overlay');
    if (existingLib) existingLib.remove();

    workspace.style.padding = '24px';
    workspace.innerHTML = `
      <div class="steam-detail-page" style="max-width: 780px;">
        <div class="steam-box" style="padding: 32px; line-height: 1.7; color: var(--text-muted);">
          <div style="font-size: 12px; text-transform: uppercase; color: var(--accent); letter-spacing: 1px; margin-bottom: 6px;">
            Документация
          </div>
          <h1 class="news-title" style="margin-bottom: 16px; color: var(--text-main);">
            Руководство пользователя Lanestris
          </h1>
          <p style="margin-bottom: 24px; font-size: 15px;">
            Lanestris — это модульная рабочая среда, в которой вы сами собираете набор нужных инструментов, фоновых расширений и визуальных тем без лишних системных нагрузок.
          </p>

          <h2 style="color: var(--text-main); font-size: 18px; margin: 24px 0 10px; border-bottom: 1px solid var(--border-color); padding-bottom: 6px;">
            1. Пакеты (Packages) и Библиотека
          </h2>
          <p style="margin-bottom: 10px;">
            Пакеты — это самостоятельные мини-программы для работы с графикой, 3D, схемами и кодом.
          </p>
          <ul style="padding-left: 20px; margin-bottom: 18px; font-size: 14px;">
            <li style="margin-bottom: 6px;"><strong>Просмотр витрины:</strong> нажмите на название любого пакета в левой панели, чтобы открыть его карточку с описанием, правами доступа и настройкой обложки.</li>
            <li style="margin-bottom: 6px;"><strong>Быстрый запуск:</strong> нажмите на значок треугольника справа от названия пакета, чтобы сразу открыть инструмент в центральной области.</li>
            <li style="margin-bottom: 6px;"><strong>Общая библиотека:</strong> нажмите на пункт «Packages» в верхней шапке окна, чтобы открыть сетку всех установленных инструментов с поиском по названию и тегам.</li>
            <li style="margin-bottom: 6px;"><strong>Установка новых модулей:</strong> нажмите на знак «+» рядом с заголовком «Packages» и выберите папку с файлом <code>manifest.json</code> на вашем компьютере.</li>
          </ul>

          <h2 style="color: var(--text-main); font-size: 18px; margin: 24px 0 10px; border-bottom: 1px solid var(--border-color); padding-bottom: 6px;">
            2. Фоновые аддоны (Addons)
          </h2>
          <p style="margin-bottom: 10px;">
            Аддоны — это лёгкие скрипты, которые расширяют интерфейс самого хаба или добавляют функции поверх открытых инструментов.
          </p>
          <ul style="padding-left: 20px; margin-bottom: 18px; font-size: 14px;">
            <li style="margin-bottom: 6px;"><strong>Управление активностью:</strong> используйте переключатель справа от названия аддона, чтобы мгновенно включить или отключить его работу без удаления файлов.</li>
            <li style="margin-bottom: 6px;"><strong>Интеграция:</strong> активные аддоны могут добавлять свои кнопки в верхнее меню и отслеживать запуск пакетов.</li>
          </ul>

          <h2 style="color: var(--text-main); font-size: 18px; margin: 24px 0 10px; border-bottom: 1px solid var(--border-color); padding-bottom: 6px;">
            3. Темы оформления и кастомизация
          </h2>
          <ul style="padding-left: 20px; margin-bottom: 18px; font-size: 14px;">
            <li style="margin-bottom: 6px;"><strong>Переключение стилей:</strong> откройте раздел «Themes» в верхнем меню, чтобы выбрать одну из готовых тем или создать собственную цветовую схему через визуальный конструктор.</li>
            <li style="margin-bottom: 6px;"><strong>Синхронизация:</strong> выбранная цветовая палитра автоматически применяется ко всем встроенным пакетам.</li>
            <li style="margin-bottom: 6px;"><strong>Оформление карточек:</strong> на странице любого пакета или аддона можно нажать на его иконку или кнопку смены баннера, чтобы установить собственные изображения.</li>
          </ul>

          <h2 style="color: var(--text-main); font-size: 18px; margin: 24px 0 10px; border-bottom: 1px solid var(--border-color); padding-bottom: 6px;">
            4. Системное меню и безопасность
          </h2>
          <ul style="padding-left: 20px; margin-bottom: 24px; font-size: 14px;">
            <li style="margin-bottom: 6px;"><strong>Проверка кода (значок восклицательного знака):</strong> при запуске программа проверяет целостность манифестов, наличие стартовых файлов и предупреждает, если модуль содержит скомпилированные исполняемые файлы.</li>
            <li style="margin-bottom: 6px;"><strong>Интерактивные подсказки:</strong> если нужно снова подсветить элементы управления стрелками, нажмите «Restart education» в верхней панели.</li>
          </ul>

          <div style="padding-top: 16px; border-top: 1px solid var(--border-color); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
            <span style="font-size: 13px;">Хотите увидеть визуальные стрелки поверх интерфейса?</span>
            <button id="guide-start-edu-btn" style="padding: 8px 18px; border-radius: 999px; border: 1px solid var(--accent); background: var(--bg-pill); color: var(--text-main); cursor: pointer;">
              Запустить визуальные подсказки
            </button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('guide-start-edu-btn').onclick = startEducation;
  };
}

// Обновление иконки профиля в правом доке (показывает аватарку GitHub, если аккаунт привязан)
function updateDockAvatar() {
  const savedGH = JSON.parse(localStorage.getItem('lanestris-github-user') || 'null');
  const dockBtn = document.getElementById('dock-profile');
  if (!dockBtn) return;

  if (savedGH && savedGH.avatar_url) {
    dockBtn.innerHTML = `<img src="${savedGH.avatar_url}" style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover;">`;
    dockBtn.title = `Профиль: ${savedGH.name || savedGH.login}`;
  }
}
updateDockAvatar();

const dockProfile = document.getElementById('dock-profile');
if (dockProfile) {
  dockProfile.onclick = async () => {
    const pkgs = await window.hubAPI.getPackages();
    const addons = await window.hubAPI.getAddons();
    const ghUser = JSON.parse(localStorage.getItem('lanestris-github-user') || 'null');

    workspace.style.padding = '0';

    if (ghUser) {
      // ЭКРАН ПРИВЯЗАННОГО GITHUB АККАУНТА
      workspace.innerHTML = `
        <div class="center-view">
          <div style="width: 100%; max-width: 520px; background: var(--bg-panel); border: 1px solid var(--accent); border-radius: 18px; padding: 28px; box-shadow: 0 12px 32px rgba(0,0,0,0.3);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
              <span style="font-size: 12px; text-transform: uppercase; color: #4ade80; letter-spacing: 1px;">✓ GitHub Connected</span>
              <button id="gh-logout-btn" style="background: transparent; border: 1px solid #f43f5e; color: #f43f5e; padding: 4px 12px; border-radius: 999px; font-size: 12px; cursor: pointer;">Отвязать</button>
            </div>

            <div style="display: flex; align-items: center; gap: 18px; margin-bottom: 18px;">
              <img src="${ghUser.avatar_url}" style="width: 72px; height: 72px; border-radius: 50%; border: 2px solid var(--accent); object-fit: cover;">
              <div>
                <h2 style="color: var(--text-main); font-size: 24px;">${ghUser.name || ghUser.login}</h2>
                <a href="${ghUser.html_url}" target="_blank" style="font-size: 14px; color: var(--accent); text-decoration: none;">@${ghUser.login} ↗</a>
              </div>
            </div>

            <p style="color: var(--text-muted); font-size: 14px; line-height: 1.5; margin-bottom: 18px;">
              ${ghUser.bio || 'Разработчик экосистемы Lanestris.'}
            </p>

            <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; padding: 14px; background: var(--bg-main); border-radius: 12px; text-align: center; font-size: 13px;">
              <div><div style="font-size: 18px; color: var(--text-main); font-weight: 800;">${pkgs.length}</div><div style="color: var(--text-muted);">Packages</div></div>
              <div><div style="font-size: 18px; color: var(--text-main); font-weight: 800;">${addons.length}</div><div style="color: var(--text-muted);">Addons</div></div>
              <div><div style="font-size: 18px; color: var(--text-main); font-weight: 800;">${ghUser.public_repos}</div><div style="color: var(--text-muted);">GitHub Repos</div></div>
            </div>
          </div>
        </div>
      `;

      document.getElementById('gh-logout-btn').onclick = () => {
        localStorage.removeItem('lanestris-github-user');
        location.reload();
      };
    } else {
      // ЭКРАН ПРИВЯЗКИ АККАУНТА GITHUB
      workspace.innerHTML = `
        <div class="center-view">
          <div style="width: 100%; max-width: 480px; background: var(--bg-panel); border: 1px solid var(--border-color); border-radius: 18px; padding: 28px; box-shadow: 0 12px 32px rgba(0,0,0,0.25);">
            <div style="font-size: 12px; text-transform: uppercase; color: var(--accent); letter-spacing: 1px; margin-bottom: 10px;">Author Profile</div>
            <h2 style="color: var(--text-main); font-size: 24px; margin-bottom: 8px;">Привязка аккаунта GitHub</h2>
            <p style="color: var(--text-muted); font-size: 14px; line-height: 1.5; margin-bottom: 18px;">
              Введи свой никнейм на GitHub, чтобы синхронизировать аватарку, профиль разработчика и статистику репозиториев.
            </p>

            <div style="display: flex; gap: 10px; margin-bottom: 12px;">
              <input type="text" id="gh-username-input" placeholder="Например: octocat" style="flex: 1; background: var(--bg-main); border: 1px solid var(--border-color); border-radius: 999px; padding: 10px 16px; color: var(--text-main); outline: none;">
              <button id="gh-connect-btn" style="padding: 10px 20px; border-radius: 999px; border: none; background: var(--accent); color: #0f172a; font-weight: 800; cursor: pointer;">
                Связать
              </button>
            </div>
            <div id="gh-status-msg" style="font-size: 13px; color: #f43f5e;"></div>
          </div>
        </div>
      `;

      document.getElementById('gh-connect-btn').onclick = async () => {
        const username = document.getElementById('gh-username-input').value.trim();
        const statusMsg = document.getElementById('gh-status-msg');
        if (!username) return;

        statusMsg.style.color = 'var(--accent)';
        statusMsg.textContent = 'Загрузка профиля из GitHub...';

        try {
          const ghApiUrl = 'https://api.' + 'https://github.com' + encodeURIComponent(username);
          const res = await fetch(ghApiUrl, {
        headers: {
        'Accept': 'application/vnd.github.v3+json',
      'User-Agent': 'Lanestris-Desktop'
      }
      });

          if (!res.ok) throw new Error('Пользователь не найден');
          const data = await res.json();

          localStorage.setItem('lanestris-github-user', JSON.stringify(data));
          updateDockAvatar();
          dockProfile.click();
        } catch (err) {
          statusMsg.style.color = '#f43f5e';
          statusMsg.textContent = 'Ошибка: пользователь GitHub не найден или нет интернета.';
        }
      };
    }
  };
}

let detectedProblems = [];

async function refreshDiagnostics() {
  if (!window.hubAPI.checkProblems) return;
  detectedProblems = await window.hubAPI.checkProblems();
  const badge = document.getElementById('dock-badge');
  if (!badge) return;

  if (detectedProblems.length > 0) {
    badge.style.display = 'flex';
    badge.textContent = detectedProblems.length > 9 ? '9+' : detectedProblems.length;
  } else {
    badge.style.display = 'none';
  }
}

const dockNotify = document.getElementById('dock-notify');
if (dockNotify) {
  dockNotify.onclick = async () => {
    await refreshDiagnostics();
    workspace.style.padding = '24px';

    if (detectedProblems.length === 0) {
      workspace.innerHTML = `
        <div class="center-view">
          <div style="width: 100%; max-width: 560px; background: var(--bg-panel); border: 1px solid #4ade80; border-radius: 16px; padding: 28px; text-align: center;">
            <h2 style="color: #46a96aff; margin-bottom: 8px;">Проблем не обнаружено</h2>
            <p style="color: var(--text-muted);">Все пакеты, аддоны и манифесты прошли проверку целостности.</p>
          </div>
        </div>
      `;
      return;
    }

    const listHTML = detectedProblems.map(p => {
      const color = p.level === 'error' ? '#ff3b30' : '#f59e0b';
      const label = p.level === 'error' ? 'ОШИБКА КОДА' : 'ПРЕДУПРЕЖДЕНИЕ';
      return `
        <div style="background: var(--bg-panel); border-left: 4px solid ${color}; border: 1px solid var(--border-color); border-radius: 10px; padding: 14px; margin-bottom: 12px;">
          <div style="font-size: 11px; color: ${color}; font-weight: 800;">${label}</div>
          <div style="font-size: 16px; color: var(--text-main); margin: 4px 0;">${p.title}</div>
          <div style="font-size: 13px; color: var(--text-muted);">${p.desc}</div>
        </div>
      `;
    }).join('');

    workspace.innerHTML = `
      <div style="max-width: 680px; margin: 0 auto; width: 100%;">
        <h1 class="news-title">&gt;Problems (${detectedProblems.length})</h1>
        <div>${listHTML}</div>
      </div>
    `;
  };
}

refreshDiagnostics();

if (!localStorage.getItem('lanestris-edu-seen')) {
  setTimeout(startEducation, 400);
}
const btnWhatsNew = document.getElementById('btn-whats-new');
if (btnWhatsNew) {
  btnWhatsNew.onclick = () => {
    const existingLib = document.querySelector('.library-modal-overlay');
    if (existingLib) existingLib.remove();

    workspace.style.padding = '24px';
    workspace.innerHTML = `
      <div class="steam-detail-page" style="max-width: 720px;">
        <div class="steam-box" style="padding: 32px; line-height: 1.7;">
          <div style="font-size: 12px; text-transform: uppercase; color: var(--accent); letter-spacing: 1px; margin-bottom: 6px;">
            Release Notes
          </div>
          <h1 class="news-title" style="margin-bottom: 16px;">Что нового в Lanestris v0.2.0</h1>

          <div style="margin-bottom: 20px;">
            <h3 style="color: var(--text-main); font-size: 16px; margin-bottom: 6px;">Новый пакет RedactArt</h3>
            <p style="color: var(--text-muted); font-size: 14px;">
              Добавлен растровый редактор в стиле ibisPaint со слоями, непрозрачностью, текстурными кистями, стабилизатором линий, заливкой, пипеткой и зумом в позицию курсора.
            </p>
          </div>

          <div style="margin-bottom: 20px;">
            <h3 style="color: var(--text-main); font-size: 16px; margin-bottom: 6px;">Визуальный конструктор тем и синхронизация</h3>
            <p style="color: var(--text-muted); font-size: 14px;">
              В разделе Themes появились палитры для создания своих цветовых схем в реальном времени. Активная тема теперь автоматически перекрашивает все открытые пакеты.
            </p>
          </div>

          <div style="margin-bottom: 20px;">
            <h3 style="color: var(--text-main); font-size: 16px; margin-bottom: 6px;">Обновление Workspace и витрин модулей</h3>
            <p style="color: var(--text-muted); font-size: 14px;">
              В Workspace добавлена хаотичная анимация ракеты со взрывом, вставка картинок и сохранение рисунка маркера в JSON. Страницы пакетов расширены в стиле витрины Steam с загрузкой своих баннеров и иконок.
            </p>
          </div>

          <div>
            <h3 style="color: var(--text-main); font-size: 16px; margin-bottom: 6px;">Диагностика и локальный шрифт</h3>
            <p style="color: var(--text-muted); font-size: 14px;">
              Добавлен индикатор проблем кода в правом доке, текстовое руководство по кнопке «?» и встроенный локальный шрифт Rubik для работы без интернета.
            </p>
          </div>
        </div>
      </div>
    `;
  };
}
