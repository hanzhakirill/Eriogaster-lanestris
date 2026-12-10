const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');

// Если запущен собранный .exe — храним папки рядом с .exe, иначе в папке проекта
const baseDir = app.isPackaged
  ? (process.env.PORTABLE_EXECUTABLE_DIR || path.dirname(app.getPath('exe')))
  : __dirname;


function ensureDir(dirName) {
  const fullPath = path.join(baseDir, dirName);
  if (!fs.existsSync(fullPath)) fs.mkdirSync(fullPath, { recursive: true });
  return fullPath;
}

// Рекурсивный поиск опасных/бинарных файлов внутри папки модуля
function scanForBinaries(dirPath) {
  const riskyExts = ['.exe', '.dll', '.so', '.dylib', '.bat', '.cmd', '.sh', '.msi'];
  const items = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const item of items) {
    const full = path.join(dirPath, item.name);
    if (item.isDirectory()) {
      if (scanForBinaries(full)) return true;
    } else if (riskyExts.includes(path.extname(item.name).toLowerCase())) {
      return true;
    }
  }
  return false;
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 750,
    frame: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      webviewTag: true
    }
  });

  win.loadFile('index.html');

  ipcMain.on('window-control', (event, action) => {
    if (action === 'minimize') win.minimize();
    if (action === 'maximize') win.isMaximized() ? win.unmaximize() : win.maximize();
    if (action === 'close') win.close();
  });

  function readModules(folderName) {
    const dir = ensureDir(folderName);
    return fs.readdirSync(dir).map(folder => {
      const modPath = path.join(dir, folder);
      const manifestPath = path.join(modPath, 'manifest.json');
      if (fs.existsSync(manifestPath)) {
        const data = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
        const detectedBinaries = data.has_binaries || scanForBinaries(modPath);
        return { ...data, has_binaries: detectedBinaries, folderPath: modPath };
      }
      return null;
    }).filter(Boolean);
  }

  ipcMain.handle('get-packages', () => readModules('packages'));
  ipcMain.handle('get-addons', () => readModules('addons'));

  // Установка с проверкой на бинарные файлы
  ipcMain.handle('install-module', async (event, targetType) => {
    const result = await dialog.showOpenDialog(win, {
      title: `Выберите папку для установки в ${targetType}`,
      properties: ['openDirectory']
    });
    if (result.canceled || result.filePaths.length === 0) return { success: false };

    const sourceDir = result.filePaths[0];
    const manifestPath = path.join(sourceDir, 'manifest.json');
    if (!fs.existsSync(manifestPath)) {
      return { success: false, error: 'В выбранной папке нет manifest.json!' };
    }

    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
    const hasBins = manifest.has_binaries || scanForBinaries(sourceDir);

    if (hasBins) {
      const choice = dialog.showMessageBoxSync(win, {
        type: 'warning',
        buttons: ['Отмена', 'Всё равно установить'],
        defaultId: 0,
        title: 'Предупреждение безопасности',
        message: `Модуль "${manifest.name}" содержит закрытые исполняемые файлы (.exe/.dll).`,
        detail: 'Устанавливайте его только если полностью доверяете автору.'
      });
      if (choice === 0) return { success: false };
    }

    const destDir = path.join(ensureDir(targetType), path.basename(sourceDir));
    fs.cpSync(sourceDir, destDir, { recursive: true });
    return { success: true };
  });

  // Удаление пакета или аддона
  ipcMain.handle('delete-module', (event, folderPath) => {
    if (fs.existsSync(folderPath)) {
      fs.rmSync(folderPath, { recursive: true, force: true });
      return { success: true };
    }
    return { success: false };
  });

  // Работа с темами
  ipcMain.handle('get-themes', () => {
    const themesDir = ensureDir('themes');
    return fs.readdirSync(themesDir).filter(file => file.endsWith('.css'));
  });

  ipcMain.handle('get-themes-dir', () => ensureDir('themes'));
  ipcMain.on('open-themes-folder', () => shell.openPath(ensureDir('themes')));
}

app.whenReady().then(createWindow);
