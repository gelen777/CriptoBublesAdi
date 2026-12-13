// Крипто Бабл Ади для Windows: та же страница index.html, что и на телефоне, в окне Electron.
// Обновления интерфейса — как на телефоне: при запуске скачивается свежий index.html с GitHub.
const { app, BrowserWindow, ipcMain, shell, Menu, net, clipboard, dialog } = require('electron');
const path = require('path'), fs = require('fs');
const UPD = 'https://raw.githubusercontent.com/gelen777/CriptoBublesAdi/main/app/src/main/assets/index.html';
let win, cacheFile, stateFile;

function pageFile() {
  try { if (fs.existsSync(cacheFile) && fs.statSync(cacheFile).size > 50000) return cacheFile; } catch (e) {}
  return path.join(__dirname, 'index.html');
}
const js = code => { try { if (win && !win.isDestroyed()) win.webContents.executeJavaScript(code).catch(() => {}); } catch (e) {} };

async function checkUpdate(manual) {
  try {
    const r = await net.fetch(UPD, { headers: { 'Cache-Control': 'no-cache' } });
    const txt = await r.text();
    const ok = r.ok && txt.length > 50000 && txt.includes('cbBack');
    const curTxt = fs.readFileSync(pageFile(), 'utf8');
    if (ok && txt !== curTxt) { fs.writeFileSync(cacheFile, txt); js('window.cbUpd&&cbUpd(1)'); }
    else if (manual) js('window.cbUpd&&cbUpd(0)');
  } catch (e) { if (manual) { js('window.cbUpd&&cbUpd(-1)'); logErr('Проверка обновления не удалась', String(e)); } }
}

/* журнал ошибок: ошибки ПК-оболочки передаются в интерфейс (window.cbLogErr); если окна ещё нет — после загрузки */
const pend = [];
function logErr(m, s) { pend.push([String(m), String(s || '')]); flushErr(); }
function flushErr() {
  if (!win || win.isDestroyed() || win.webContents.isLoading()) return;
  while (pend.length) { const [m, s] = pend.shift(); js('window.cbLogErr&&cbLogErr(' + JSON.stringify(m) + ',' + JSON.stringify(s) + ')'); }
}
process.on('uncaughtException', e => logErr('Ошибка программы (ПК): ' + e, e && e.stack));
process.on('unhandledRejection', e => logErr('Ошибка программы (ПК, Promise): ' + e, e && e.stack));

function loadState() { try { return JSON.parse(fs.readFileSync(stateFile, 'utf8')); } catch (e) { return {}; } }
function saveState() {
  try { if (!win || win.isDestroyed()) return; const b = win.getNormalBounds(); fs.writeFileSync(stateFile, JSON.stringify({ ...b, max: win.isMaximized() })); } catch (e) {}
}

function createWindow() {
  const st = loadState();
  win = new BrowserWindow({
    x: st.x, y: st.y, width: st.width || 1280, height: st.height || 860, minWidth: 380, minHeight: 600,
    backgroundColor: '#0B0E14', title: 'CryptoBallAnalyze', icon: path.join(__dirname, 'icon.png'), autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, webSecurity: false, backgroundThrottling: false }
  });
  if (st.max) win.maximize();
  win.loadFile(pageFile());
  // внешние ссылки (Binance, TradingView, новости) — в обычном браузере
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); } });
  // Esc = кнопка «Назад» на телефоне (закрывает верхнее окно), F5 — перезагрузка, F11 — полный экран, F12 — консоль
  win.webContents.on('before-input-event', (e, i) => {
    if (i.type !== 'keyDown') return;
    if (i.key === 'Escape') { js('window.cbBack&&cbBack()'); }
    else if (i.key === 'F5') { win.loadFile(pageFile()); e.preventDefault(); }
    else if (i.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    else if (i.key === 'F12') { win.webContents.toggleDevTools(); e.preventDefault(); }
  });
  win.webContents.on('did-finish-load', flushErr);
  win.webContents.on('render-process-gone', (e, d) => { logErr('Движок страницы упал — интерфейс перезапущен', d ? 'причина: ' + d.reason + ', код ' + d.exitCode : ''); setTimeout(() => { if (win && !win.isDestroyed()) win.loadFile(pageFile()); }, 500); });
  win.on('close', saveState);
  win.webContents.once('did-finish-load', () => setTimeout(() => checkUpdate(false), 3000));
}

ipcMain.on('nget', async (e, id, url, ms) => {
  let code = 0, txt = '';
  try {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), (ms || 4000) * 2);
    const r = await net.fetch(url, { headers: { 'Accept': 'application/json', 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0) CryptoBubbles' }, signal: ctl.signal });
    clearTimeout(t); code = r.status; txt = await r.text();
  } catch (err) { code = 0; txt = String(err); }
  js('window.__nr&&__nr(' + id + ',' + code + ',' + JSON.stringify(txt) + ')');
});
ipcMain.on('npost', async (e, id, url, body, ms) => {
  let code = 0, txt = '';
  try {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), (ms || 4000) * 2);
    const r = await net.fetch(url, { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, signal: ctl.signal });
    clearTimeout(t); code = r.status; txt = await r.text();
  } catch (err) { code = 0; txt = String(err); }
  js('window.__nr&&__nr(' + id + ',' + code + ',' + JSON.stringify(txt) + ')');
});
ipcMain.on('reload', () => { if (win) win.loadFile(pageFile()); });
ipcMain.on('check', () => checkUpdate(true));
ipcMain.on('copy', (e, t) => { try { clipboard.writeText(String(t)); } catch (err) {} });
// журнал ошибок файлом: окно «Сохранить как» (по умолчанию «Загрузки»), потом показываем файл в папке
ipcMain.on('savefile', async (e, n, t) => {
  try {
    const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('downloads'), String(n)), filters: [{ name: 'Текст', extensions: ['txt'] }] });
    if (r.canceled || !r.filePath) return;
    fs.writeFileSync(r.filePath, String(t), 'utf8'); shell.showItemInFolder(r.filePath);
    js('window.toast&&toast(' + JSON.stringify('💾 Сохранено: ' + r.filePath) + ')');
  } catch (err) { logErr('Не удалось сохранить файл журнала', String(err)); }
});
ipcMain.on('open', (e, url) => { if (/^https?:/.test(url)) shell.openExternal(url); });

// папка настроек остаётся прежней, чтобы после переименования не потерялись избранное, рисунки и настройки
app.setPath('userData', path.join(app.getPath('appData'), 'Крипто Бабл Ади'));
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    cacheFile = path.join(app.getPath('userData'), 'index.html');
    stateFile = path.join(app.getPath('userData'), 'window.json');
    Menu.setApplicationMenu(null);
    createWindow();
  });
  app.on('window-all-closed', () => app.quit());
}
