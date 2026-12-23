const { app, BrowserWindow, ipcMain, shell, dialog } = require('electron');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { PublicClientApplication } = require('@azure/msal-node');
const { interactiveRequest, microsoftFailure, resultPage } = require('./microsoft-auth.cjs');
const smokeProfile = process.env.LISVELA_SMOKE_PROFILE;
if (smokeProfile) app.setPath('userData', smokeProfile);
let origin = 'http://localhost:52741';
const dist = path.join(__dirname, '..', 'dist');
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8', '.json':'application/json', '.webmanifest':'application/manifest+json',
  '.svg':'image/svg+xml', '.png':'image/png', '.ico':'image/x-icon' };
let server, window, microsoft, pending, pendingOAuth;
function config() { return JSON.parse(fs.readFileSync(path.join(dist, 'desktop-config.json'), 'utf8')); }
function trustedSender(event) {
  return event.sender === window?.webContents && event.senderFrame === window.webContents.mainFrame &&
    trustedPage(event.senderFrame.url) && new URL(event.senderFrame.url).pathname === '/app.html';
}
function startServer() {
  return new Promise((resolve, reject) => {
    server = http.createServer((req, res) => {
      if (req.headers.host !== new URL(origin).host || !['GET','HEAD'].includes(req.method)) {
        res.writeHead(403).end(); return;
      }
      let pathname, requestUrl;
      try { requestUrl = new URL(req.url, origin); pathname = decodeURIComponent(requestUrl.pathname); }
      catch { res.writeHead(400).end(); return; }
      if (pathname === '/oauth-callback') {
        if (!pendingOAuth) { res.writeHead(404).end(); return; }
        const current = pendingOAuth; pendingOAuth = null; clearTimeout(current.timer);
        const code = requestUrl.searchParams.get('code');
        res.writeHead(200, { 'Content-Type':'text/html; charset=utf-8', 'Cache-Control':'no-store',
          'Referrer-Policy':'no-referrer' }).end(resultPage(Boolean(code), true));
        if (code) current.resolve(code); else current.reject(new Error('Giriş tamamlanamadı.'));
        return;
      }
      const file = path.resolve(dist, '.' + (pathname === '/' ? '/index.html' : pathname));
      if (!file.startsWith(dist + path.sep)) { res.writeHead(403).end(); return; }
      fs.stat(file, (error, stat) => {
        if (error || !stat.isFile()) { res.writeHead(404).end(); return; }
        res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream',
          'X-Content-Type-Options':'nosniff', 'Cache-Control':'no-cache' });
        if (req.method === 'HEAD') res.end();
        else fs.createReadStream(file).pipe(res);
      });
    });
    server.once('error', reject);
    server.listen(smokeProfile ? 0 : 52741, '127.0.0.1', () => {
      if (smokeProfile) origin = 'http://localhost:' + server.address().port;
      resolve();
    });
  });
}
function trustedPage(raw) {
  try { const u = new URL(raw); return u.origin === origin && ['/app.html','/','/index.html','/privacy.html'].includes(u.pathname); }
  catch { return false; }
}
async function microsoftToken() {
  if (!microsoft) {
    const config = JSON.parse(fs.readFileSync(path.join(dist, 'desktop-config.json'), 'utf8'));
    if (!config.microsoftClientId) throw new Error('Microsoft uygulama kimliği yapılandırılmamış.');
    microsoft = new PublicClientApplication({ auth: { clientId: config.microsoftClientId,
      authority:'https://login.microsoftonline.com/consumers' } });
  }
  const scopes = ['Tasks.Read'];
  const accounts = await microsoft.getTokenCache().getAllAccounts();
  let result;
  if (accounts[0]) {
    try { result = await microsoft.acquireTokenSilent({ scopes, account:accounts[0] }); }
    catch { /* Retry interactively in the system browser. */ }
  }
  if (!result) result = await microsoft.acquireTokenInteractive(interactiveRequest(async url => {
      const target = new URL(url);
      if (target.protocol !== 'https:' || target.hostname !== 'login.microsoftonline.com') throw new Error('Geçersiz giriş adresi.');
      await shell.openExternal(target.href);
  }));
  if (!result?.account || !result.accessToken) throw new Error('Microsoft girişi tamamlanamadı.');
  return { accessToken:result.accessToken, homeAccountId:result.account.homeAccountId };
}
ipcMain.handle('lisvela:microsoft-token', async event => {
  if (!trustedSender(event)) throw new Error('Yetkisiz istek.');
  if (!pending) pending = microsoftToken().then(result => ({ ok: true, ...result }))
    .catch(error => ({ ok: false, message: microsoftFailure(error) })).finally(() => { pending = null; });
  return pending;
});
ipcMain.handle('lisvela:oauth', async (event, raw) => {
  if (!trustedSender(event) || pendingOAuth) throw new Error('Giriş isteği başlatılamadı.');
  const target = new URL(raw), expected = new URL(config().supabaseUrl);
  if (target.protocol !== 'https:' || target.origin !== expected.origin ||
      target.pathname !== '/auth/v1/authorize' ||
      !['google','azure','apple'].includes(target.searchParams.get('provider')) ||
      target.searchParams.get('redirect_to') !== origin + '/oauth-callback') {
    throw new Error('Geçersiz giriş adresi.');
  }
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { pendingOAuth = null; reject(new Error('Giriş zaman aşımına uğradı.')); }, 300000);
    pendingOAuth = { resolve, reject, timer };
    shell.openExternal(target.href).catch(error => {
      clearTimeout(timer); pendingOAuth = null; reject(error);
    });
  });
});
function createWindow() {
  window = new BrowserWindow({ width:1200, height:820, minWidth:360, minHeight:500, show:!smokeProfile,
    title:'Lisvela', icon:path.join(dist,'brand','icon-512.png'),
    webPreferences:{ preload:path.join(__dirname,'preload.cjs'), contextIsolation:true,
      nodeIntegration:false, sandbox:true } });
  window.webContents.setWindowOpenHandler(() => ({ action:'deny' }));
  window.webContents.on('will-navigate', (event, url) => { if (!trustedPage(url)) event.preventDefault(); });
  void window.loadURL(origin + '/app.html');
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (window) { if (window.isMinimized()) window.restore(); window.focus(); } });
  app.whenReady().then(async () => {
    try { await startServer(); createWindow(); }
    catch (error) { dialog.showErrorBox('Lisvela başlatılamadı', '52741 bağlantı noktasını kontrol et.\n' + error.message); app.quit(); }
  });
  app.on('window-all-closed', () => app.quit());
  app.on('will-quit', () => server?.close());
}
