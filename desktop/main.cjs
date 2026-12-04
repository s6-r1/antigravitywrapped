const { app, BrowserWindow, Menu, dialog, ipcMain, session, shell } = require('electron');
const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const https = require('node:https');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const zlib = require('node:zlib');
const QRCode = require('qrcode');

const MAX_PNG_BYTES = 15 * 1024 * 1024;
const PHONE_SHARE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const GITHUB_RELEASES_URL = 'https://github.com/yvs1n/antigravitywrapped/releases/latest';
const GITHUB_LATEST_API = 'https://api.github.com/repos/yvs1n/antigravitywrapped/releases/latest';
const ALLOWED_UPDATE_HOSTS = new Set([
  'api.github.com',
  'github.com',
  'objects.githubusercontent.com',
  'release-assets.githubusercontent.com',
]);
let updateCheckBusy = false;

function compareSemver(a, b) {
  const pa = String(a || '').replace(/^v/i, '').split('-')[0].split('.').map((n) => Number.parseInt(n, 10) || 0);
  const pb = String(b || '').replace(/^v/i, '').split('-')[0].split('.').map((n) => Number.parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  }
  return 0;
}

function assertAllowedUpdateUrl(rawUrl) {
  const u = new URL(rawUrl);
  if (u.protocol !== 'https:' || !ALLOWED_UPDATE_HOSTS.has(u.hostname)) {
    throw new Error(`Blocked unexpected update host: ${u.hostname}`);
  }
  return u;
}

function fetchHttpsBuffer(rawUrl, acceptHeader = 'application/octet-stream', redirectsLeft = 5) {
  return new Promise((resolve, reject) => {
    let parsed;
    try {
      parsed = assertAllowedUpdateUrl(rawUrl);
    } catch (err) {
      reject(err);
      return;
    }
    const req = https.get(
      parsed,
      {
        headers: {
          'User-Agent': `Antigravity-Wrapped/${app.getVersion()}`,
          Accept: acceptHeader,
        },
        timeout: 20000,
      },
      (res) => {
        const status = res.statusCode || 0;
        if (status >= 300 && status < 400 && res.headers.location) {
          res.resume();
          if (redirectsLeft <= 0) {
            reject(new Error('Too many redirects while checking for updates'));
            return;
          }
          const nextUrl = new URL(res.headers.location, parsed).toString();
          resolve(fetchHttpsBuffer(nextUrl, acceptHeader, redirectsLeft - 1));
          return;
        }
        if (status < 200 || status >= 300) {
          res.resume();
          reject(new Error(`GitHub returned HTTP ${status}`));
          return;
        }
        const chunks = [];
        let total = 0;
        res.on('data', (chunk) => {
          total += chunk.length;
          if (total > 200 * 1024 * 1024) {
            req.destroy(new Error('Update download exceeded 200 MB limit'));
            return;
          }
          chunks.push(chunk);
        });
        res.on('end', () => resolve(Buffer.concat(chunks)));
      }
    );
    req.on('timeout', () => req.destroy(new Error('Update request timed out')));
    req.on('error', reject);
  });
}

function pickUpdateAsset(assets = []) {
  const list = Array.isArray(assets) ? assets : [];
  if (process.platform === 'win32') {
    return (
      list.find((a) => /setup.*\.exe$/i.test(a.name || '')) ||
      list.find((a) => /\.exe$/i.test(a.name || '')) ||
      null
    );
  }
  if (process.platform === 'darwin') {
    const archTag = process.arch === 'arm64' ? /arm64.*\.dmg$/i : /(x64|intel).*\.dmg$/i;
    return (
      list.find((a) => archTag.test(a.name || '')) ||
      list.find((a) => /\.dmg$/i.test(a.name || '')) ||
      list.find((a) => /\.zip$/i.test(a.name || '')) ||
      null
    );
  }
  if (process.platform === 'linux') {
    return (
      list.find((a) => /\.AppImage$/i.test(a.name || '')) ||
      list.find((a) => /\.deb$/i.test(a.name || '')) ||
      null
    );
  }
  return null;
}

async function runUpdateCheck(win) {
  if (updateCheckBusy) return { ok: false, status: 'busy' };
  updateCheckBusy = true;
  const targetWin = win && !win.isDestroyed() ? win : null;
  try {
    const raw = await fetchHttpsBuffer(GITHUB_LATEST_API, 'application/vnd.github+json');
    const release = JSON.parse(raw.toString('utf8'));
    const latestVersion = String(release.tag_name || '').replace(/^v/i, '');
    const currentVersion = app.getVersion();

    if (!latestVersion || compareSemver(latestVersion, currentVersion) <= 0) {
      await dialog.showMessageBox(targetWin, {
        type: 'info',
        title: 'Antigravity Wrapped Updates',
        message: `You're up to date (v${currentVersion}).`,
        detail: 'No newer release is available on GitHub.',
      });
      return { ok: true, status: 'up-to-date', currentVersion, latestVersion: latestVersion || currentVersion };
    }

    const asset = pickUpdateAsset(release.assets);
    const releaseUrl =
      typeof release.html_url === 'string' && release.html_url.startsWith('https://github.com/yvs1n/antigravitywrapped/')
        ? release.html_url
        : GITHUB_RELEASES_URL;

    const promptRes = await dialog.showMessageBox(targetWin, {
      type: 'info',
      title: 'Update Available',
      message: `Antigravity Wrapped v${latestVersion} is available (you have v${currentVersion}).`,
      detail: asset
        ? `Ready to download ${asset.name} (${(asset.size / (1024 * 1024)).toFixed(1)} MB) and verify its SHA-256 checksum from GitHub Releases.`
        : 'Open the GitHub release page to download the latest installer for your system.',
      buttons: asset ? ['Download & Install', 'View Release Notes', 'Later'] : ['Open Release Page', 'Later'],
      defaultId: 0,
      cancelId: asset ? 2 : 1,
    });

    if (promptRes.response === 1 && asset) {
      await shell.openExternal(releaseUrl);
      return { ok: true, status: 'opened-notes', currentVersion, latestVersion };
    }
    if ((asset && promptRes.response !== 0) || (!asset && promptRes.response !== 0)) {
      if (!asset && promptRes.response === 0) await shell.openExternal(releaseUrl);
      return { ok: true, status: 'later', currentVersion, latestVersion };
    }
    if (!asset) {
      await shell.openExternal(releaseUrl);
      return { ok: true, status: 'opened-release', currentVersion, latestVersion };
    }

    const safeName = path.basename(String(asset.name || 'installer')).replace(/[^\w.-]/g, '_');
    const stageDir = fs.mkdtempSync(path.join(app.getPath('temp'), 'agy-wrapped-update-'));
    const destPath = path.join(stageDir, safeName);
    const installerBuf = await fetchHttpsBuffer(asset.browser_download_url);

    const sumsAsset = (release.assets || []).find((a) => String(a.name || '').toUpperCase() === 'SHA256SUMS.TXT');
    if (sumsAsset) {
      const sumsText = (await fetchHttpsBuffer(sumsAsset.browser_download_url, 'text/plain')).toString('utf8');
      const line = sumsText
        .split(/\r?\n/)
        .find((l) => l.trim().endsWith(` ${asset.name}`) || l.trim().endsWith(` *${asset.name}`));
      if (line) {
        const expected = line.trim().split(/\s+/)[0].toLowerCase();
        const actual = crypto.createHash('sha256').update(installerBuf).digest('hex').toLowerCase();
        if (/^[a-f0-9]{64}$/.test(expected) && actual !== expected) {
          throw new Error(`SHA-256 checksum mismatch for ${safeName}. Download aborted for safety.`);
        }
      }
    }

    fs.writeFileSync(destPath, installerBuf);
    if (process.platform === 'linux' && safeName.endsWith('.AppImage')) {
      fs.chmodSync(destPath, 0o755);
    }

    const openErr = await shell.openPath(destPath);
    if (openErr) {
      throw new Error(openErr);
    }

    if (process.platform === 'win32') {
      const closePrompt = await dialog.showMessageBox(targetWin, {
        type: 'info',
        title: 'Installer Launched',
        message: `v${latestVersion} installer has started.`,
        detail: 'Close Antigravity Wrapped now so the Windows installer can update the app cleanly?',
        buttons: ['Quit & Finish Update', 'Keep Open'],
        defaultId: 0,
        cancelId: 1,
      });
      if (closePrompt.response === 0) {
        app.quit();
      }
    }
    return { ok: true, status: 'launched', currentVersion, latestVersion, path: destPath };
  } catch (err) {
    const errRes = await dialog.showMessageBox(targetWin, {
      type: 'warning',
      title: 'Update Check Failed',
      message: 'Could not complete the update check.',
      detail: `${err.message || String(err)}\n\nYou can also check github.com/yvs1n/antigravitywrapped/releases manually.`,
      buttons: ['Open Releases', 'Close'],
      defaultId: 1,
      cancelId: 1,
    });
    if (errRes.response === 0) {
      await shell.openExternal(GITHUB_RELEASES_URL);
    }
    return { ok: false, status: 'error', error: err.message || String(err) };
  } finally {
    updateCheckBusy = false;
  }
}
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
      dailyHeatmap: (stats.activity.dailyHeatmap || []).map(d => [d.date, d.prompts]),
    },
    marathon: stats.marathon,
    aura: stats.aura,
  };
  const deflated = zlib.deflateRawSync(Buffer.from(JSON.stringify(compact), 'utf8'));
  const b64url = deflated.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const baseUrl = process.env.WRAPPED_PUBLIC_URL || 'https://agywrapped.yassinr.me/demo.html';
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

  ipcMain.handle('wrapped:checkForUpdates', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender) || BrowserWindow.getFocusedWindow();
    return runUpdateCheck(win);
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
          label: 'Check for Updates…',
          click: (_item, win) => runUpdateCheck(win || BrowserWindow.getFocusedWindow()),
        },
        { type: 'separator' },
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
