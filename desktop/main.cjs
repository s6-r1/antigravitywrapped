const { app, BrowserWindow, Menu, dialog, ipcMain, session } = require('electron');
const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const zlib = require('node:zlib');
const QRCode = require('qrcode');

const MAX_PNG_BYTES = 15 * 1024 * 1024;
const PHONE_SHARE_TTL_MS = 10 * 60 * 1000; // 10 minutes
let selectedDataDir = null;

// Ephemeral in-memory LAN server for 10-minute phone QR transfer
let phoneServer = null;
let phoneTimer = null;
let phonePayloadHtml = null;
let phoneToken = null;
let phoneFontCache = null;

function stopPhoneShareServer() {
  if (phoneTimer) {
    clearTimeout(phoneTimer);
    phoneTimer = null;
  }
  if (phoneServer) {
    try { phoneServer.closeAllConnections?.(); } catch {}
    try { phoneServer.close(); } catch {}
    phoneServer = null;
  }
  phonePayloadHtml = null;
  phoneToken = null;
  phoneFontCache = null;
}

function getLanIpAddress() {
  const nets = os.networkInterfaces();
  const candidates = [];
  for (const list of Object.values(nets)) {
    for (const net of list || []) {
      if (net.family !== 'IPv4' || net.internal) continue;
      if (net.address.startsWith('192.168.') || net.address.startsWith('10.') || /^172\.(1[6-9]|2\d|3[01])\./.test(net.address)) {
        return net.address;
      }
      candidates.push(net.address);
    }
  }
  return candidates[0] || '127.0.0.1';
}

function buildHashLink(stats, redactProjects) {
  const compact = {
    schemaVersion: stats.schemaVersion,
    year: stats.year,
    timeZone: stats.timeZone,
    redactedProjects: Boolean(redactProjects),
    totals: stats.totals,
    topProjects: (stats.topProjects || []).slice(0, 5).map((p, idx) => ({
      name: redactProjects ? `Project ${String.fromCharCode(65 + (idx % 26))}` : p.name,
      sessions: p.sessions,
      tokens: p.tokens,
    })),
    topTools: (stats.topTools || []).slice(0, 4),
    toolCategories: (stats.toolCategories || []).slice(0, 4),
    activity: {
      activeDays: stats.activity.activeDays,
      longestStreak: stats.activity.longestStreak,
      peakHour: stats.activity.peakHour,
      peakWeekday: stats.activity.peakWeekday,
      busiestDay: stats.activity.busiestDay,
      hourlyPrompts: stats.activity.hourlyPrompts,
      weekdayPrompts: stats.activity.weekdayPrompts || [],
      monthly: stats.activity.monthly || [],
    },
    marathon: stats.marathon,
    aura: stats.aura,
  };
  const deflated = zlib.deflateRawSync(Buffer.from(JSON.stringify(compact), 'utf8'));
  const b64url = deflated.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const baseUrl = process.env.WRAPPED_PUBLIC_URL || 'https://antigravitywrapped.pages.dev/demo.html';
  return `${baseUrl}#d=${b64url}`;
}

function createMainWindow() {
  const iconFile = process.platform === 'win32' ? 'icon.ico' : 'icon.png';
  const iconPath = path.join(__dirname, 'assets', iconFile);
  const win = new BrowserWindow({
    width: 1120,
    height: 860,
    minWidth: 680,
    minHeight: 640,
    backgroundColor: '#080a0f',
    title: 'Antigravity Wrapped',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    autoHideMenuBar: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      spellcheck: false,
    },
  });

  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://')) {
      event.preventDefault();
    }
  });

  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  return win;
}

async function loadCoreEngine() {
  const bundledCore = path.join(__dirname, 'core-bundle', 'index.mjs');
  const devCore = path.resolve(__dirname, '..', 'src', 'core', 'index.mjs');
  const corePath = fs.existsSync(bundledCore) ? bundledCore : devCore;
  return import(pathToFileURL(corePath).href);
}

async function loadUiTemplate() {
  const bundledUi = path.join(__dirname, 'ui-bundle', 'deck-template.mjs');
  const devUi = path.resolve(__dirname, '..', 'src', 'ui', 'deck-template.mjs');
  const uiPath = fs.existsSync(bundledUi) ? bundledUi : devUi;
  return import(pathToFileURL(uiPath).href);
}

app.whenReady().then(() => {
  // Block all outbound requests from the renderer window
  session.defaultSession.webRequest.onBeforeRequest((details, callback) => {
    const allowed = details.url.startsWith('file://') || details.url.startsWith('devtools://');
    callback({ cancel: !allowed });
  });

  ipcMain.handle('wrapped:getStats', async (_event, options = {}) => {
    const core = await loadCoreEngine();
    const safeOpts = {
      year: options.year === 'all' ? 'all' : Number.isFinite(Number(options.year)) ? Number(options.year) : undefined,
      redactProjects: Boolean(options.redactProjects),
      dataDir: typeof options.dataDir === 'string' && options.dataDir ? options.dataDir : selectedDataDir || undefined,
    };
    return core.generateWrappedStats(safeOpts);
  });

  ipcMain.handle('wrapped:selectDataDir', async (event) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    const result = await dialog.showOpenDialog(win, {
      title: 'Select Antigravity Data Directory (e.g. ~/.gemini/antigravity)',
      properties: ['openDirectory'],
    });
    if (result.canceled || !result.filePaths[0]) return null;
    selectedDataDir = result.filePaths[0];
    return selectedDataDir;
  });

  ipcMain.handle('wrapped:savePng', async (event, payload = {}) => {
    const { dataUrl, defaultFileName } = payload;
    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/png;base64,')) {
      throw new Error('Invalid PNG payload');
    }
    const base64 = dataUrl.slice('data:image/png;base64,'.length);
    const buffer = Buffer.from(base64, 'base64');
    if (buffer.byteLength === 0 || buffer.byteLength > MAX_PNG_BYTES) {
      throw new Error('PNG size out of bounds');
    }

    const safeName = String(defaultFileName || 'antigravity-wrapped.png').replace(/[^a-zA-Z0-9._-]/g, '_');
    const win = BrowserWindow.fromWebContents(event.sender);
    const result = await dialog.showSaveDialog(win, {
      title: 'Export Antigravity Wrapped Card',
      defaultPath: safeName,
      filters: [{ name: 'PNG Image', extensions: ['png'] }],
    });
    if (result.canceled || !result.filePath) return { saved: false };

    fs.writeFileSync(result.filePath, buffer);
    return { saved: true };
  });

  ipcMain.handle('wrapped:startPhoneShare', async (_event, payload = {}) => {
    stopPhoneShareServer();
    const core = await loadCoreEngine();
    const ui = await loadUiTemplate();

    const stats = payload.stats;
    if (!stats || typeof stats !== 'object') {
      throw new Error('Missing stats payload');
    }
    core.assertNoSensitiveFields(stats);

    const redact = Boolean(payload.redactProjects);
    const sanitizedForPhone = {
      ...stats,
      redactedProjects: redact,
      topProjects: redact
        ? (stats.topProjects || []).map((p, idx) => ({
            ...p,
            name: `Project ${String.fromCharCode(65 + (idx % 26))}`,
          }))
        : stats.topProjects,
    };

    const fontsDir = path.join(__dirname, 'renderer', 'fonts');
    phoneFontCache = new Map();
    for (const fileName of ['google-sans-flex-latin.woff2', 'roboto-flex-latin.woff2', 'google-sans-latin.woff2']) {
      const fullPath = path.join(fontsDir, fileName);
      if (fs.existsSync(fullPath)) {
        phoneFontCache.set(`/w/fonts/${fileName}`, fs.readFileSync(fullPath));
      }
    }

    phonePayloadHtml = ui.renderWrappedHtml(sanitizedForPhone, {
      mode: 'standalone',
      allowGoogleFonts: false,
      localFonts: phoneFontCache.size > 0,
      title: `Antigravity Wrapped · ${sanitizedForPhone.year}`,
    });
    phoneToken = crypto.randomBytes(16).toString('hex');

    await new Promise((resolve, reject) => {
      phoneServer = http.createServer((req, res) => {
        const reqPath = req.url ? req.url.split('?')[0] : '';
        const expectedPath = `/w/${phoneToken}`;
        if (req.method === 'GET' && reqPath === expectedPath && phonePayloadHtml) {
          res.writeHead(200, {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store, max-age=0',
          });
          res.end(phonePayloadHtml);
        } else if (req.method === 'GET' && phoneFontCache && phoneFontCache.has(reqPath)) {
          res.writeHead(200, {
            'Content-Type': 'font/woff2',
            'Cache-Control': 'no-store, max-age=0',
          });
          res.end(phoneFontCache.get(reqPath));
        } else {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Not found or expired');
        }
      });
      phoneServer.on('error', reject);
      phoneServer.listen(0, '0.0.0.0', resolve);
    });

    const address = phoneServer.address();
    const port = typeof address === 'object' && address ? address.port : 0;
    const lanIp = getLanIpAddress();
    const lanUrl = `http://${lanIp}:${port}/w/${phoneToken}`;
    const hashLink = buildHashLink(stats, redact);
    const qrOpts = {
      type: 'svg',
      margin: 1,
      color: { dark: '#f4f7fc', light: '#0e1118' },
    };
    const [qrSvg, lanQrSvg] = await Promise.all([
      QRCode.toString(hashLink, qrOpts),
      QRCode.toString(lanUrl, qrOpts),
    ]);
    const expiresAtMs = Date.now() + PHONE_SHARE_TTL_MS;
    phoneTimer = setTimeout(stopPhoneShareServer, PHONE_SHARE_TTL_MS);

    return {
      url: hashLink,
      qrSvg,
      lanUrl,
      lanQrSvg,
      expiresAtMs,
      hashLink,
    };
  });

  ipcMain.handle('wrapped:stopPhoneShare', () => {
    stopPhoneShareServer();
    return { stopped: true };
  });

  const sendAction = (win, action) => {
    if (win && !win.isDestroyed()) {
      win.webContents.send('wrapped:menu-action', action);
    }
  };

  const menu = Menu.buildFromTemplate([
    {
      label: 'File',
      submenu: [
        {
          label: 'Choose Antigravity Folder…',
          accelerator: 'CmdOrCtrl+O',
          click: async (_item, win) => {
            const targetWin = win || BrowserWindow.getFocusedWindow();
            const result = await dialog.showOpenDialog(targetWin, {
              title: 'Select Antigravity Data Directory (e.g. ~/.gemini/antigravity)',
              properties: ['openDirectory'],
            });
            if (!result.canceled && result.filePaths[0]) {
              selectedDataDir = result.filePaths[0];
              sendAction(targetWin, { type: 'set-folder', dataDir: selectedDataDir });
            }
          },
        },
        {
          label: 'Send to Phone (10-min QR)…',
          accelerator: 'CmdOrCtrl+P',
          click: (_item, win) => sendAction(win || BrowserWindow.getFocusedWindow(), { type: 'phone-share' }),
        },
        {
          label: 'Export Card PNG…',
          accelerator: 'CmdOrCtrl+S',
          click: (_item, win) => sendAction(win || BrowserWindow.getFocusedWindow(), { type: 'share' }),
        },
        { type: 'separator' },
        { role: 'quit' },
      ],
    },
    {
      label: 'View',
      submenu: [
        {
          label: 'Hide Project Names',
          type: 'checkbox',
          accelerator: 'CmdOrCtrl+H',
          click: (_item, win) => sendAction(win || BrowserWindow.getFocusedWindow(), { type: 'toggle-redact' }),
        },
        {
          label: 'Play / Pause Story',
          click: (_item, win) => sendAction(win || BrowserWindow.getFocusedWindow(), { type: 'toggle-pause' }),
        },
        { type: 'separator' },
        {
          label: 'Year 2026',
          click: (_item, win) => sendAction(win || BrowserWindow.getFocusedWindow(), { type: 'set-year', year: 2026 }),
        },
        {
          label: 'Year 2025',
          click: (_item, win) => sendAction(win || BrowserWindow.getFocusedWindow(), { type: 'set-year', year: 2025 }),
        },
        {
          label: 'All Years',
          click: (_item, win) => sendAction(win || BrowserWindow.getFocusedWindow(), { type: 'set-year', year: 'all' }),
        },
      ],
    },
    {
      label: 'Privacy & Credits',
      submenu: [
        {
          label: 'About Antigravity Wrapped',
          click: (_item, win) => {
            dialog.showMessageBox(win || BrowserWindow.getFocusedWindow(), {
              type: 'info',
              title: 'Privacy & Credits',
              message: 'Antigravity Wrapped',
              detail:
                '100% local & metadata-only: reads only timestamps, token counts, tool names, and folder basenames. Outbound network access is blocked.\n\nMade by Yassin Ragab (yassinr.me)\nInspired by Claude Wrapped by Rald Helbiro (potakaaa), MIT License.',
            });
          },
        },
      ],
    },
  ]);
  Menu.setApplicationMenu(menu);

  const isSmokeTest = process.argv.includes('--smoke-test');
  const win = createMainWindow();

  if (isSmokeTest) {
    win.hide();
    win.webContents.once('did-finish-load', async () => {
      try {
        const core = await loadCoreEngine();
        const emptyStats = await core.generateWrappedStats({ dataDir: path.join(__dirname, '__nonexistent__') });
        if (!emptyStats || emptyStats.schemaVersion !== 1) {
          throw new Error('Smoke test core returned invalid payload');
        }
        console.log('Electron smoke test passed');
        app.exit(0);
      } catch (err) {
        console.error('Electron smoke test failed:', err);
        app.exit(1);
      }
    });
  }
});

app.on('window-all-closed', () => {
  stopPhoneShareServer();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
