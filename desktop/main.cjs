const { app, BrowserWindow, Menu, dialog, ipcMain, session, shell } = require('electron');
const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const https = require('node:https');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const QRCode = require('qrcode');

const MAX_PNG_BYTES = 15 * 1024 * 1024;
const MAX_VIDEO_BYTES = 150 * 1024 * 1024;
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

// Ephemeral single-use in-memory LAN server for phone QR transfer
let phoneServer = null;
let phoneTimer = null;
let phonePayloadHtml = null;
let phoneToken = null;
let phoneRedeemed = false;
let phoneShareOwnerWin = null;
let embeddedFontCache = null;

function getEmbeddedFontUris() {
  if (embeddedFontCache) return embeddedFontCache;
  const fontsDir = path.join(__dirname, 'renderer', 'fonts');
  const readUri = (fileName) => {
    const fullPath = path.join(fontsDir, fileName);
    if (!fs.existsSync(fullPath)) return '';
    return `data:font/woff2;base64,${fs.readFileSync(fullPath).toString('base64')}`;
  };
  const uris = {
    googleSansFlex: readUri('google-sans-flex-latin.woff2'),
    robotoFlex: readUri('roboto-flex-latin.woff2'),
    googleSans: readUri('google-sans-latin.woff2'),
  };
  if (uris.googleSansFlex || uris.robotoFlex || uris.googleSans) {
    embeddedFontCache = uris;
  }
  return uris;
}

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
  phoneRedeemed = false;
  phoneShareOwnerWin = null;
}

function getLanIpAddress() {
  const nets = os.networkInterfaces();
  const virtualRe = /vethernet|wsl|hyper-v|docker|vmware|virtualbox|vboxnet|tailscale|zerotier|tun\d|tap\d|utun|loopback|bridge/i;
  const physicalWiFiRe = /wi-fi|wifi|wlan|en0|en1|eth\d|ethernet/i;
  const ranked = [];

  for (const [ifaceName, list] of Object.entries(nets)) {
    for (const net of list || []) {
      if (net.family !== 'IPv4' || net.internal) continue;
      const addr = net.address;
      const isPrivate =
        addr.startsWith('192.168.') ||
        addr.startsWith('10.') ||
        /^172\.(1[6-9]|2\d|3[01])\./.test(addr);
      if (!isPrivate) continue;
      let score = 0;
      if (!virtualRe.test(ifaceName)) score += 100;
      if (physicalWiFiRe.test(ifaceName)) score += 50;
      if (addr.startsWith('192.168.')) score += 30;
      else if (addr.startsWith('10.')) score += 20;
      else score += 5;
      ranked.push({ addr, score });
    }
  }
  ranked.sort((a, b) => b.score - a.score);
  return ranked[0]?.addr || '127.0.0.1';
}

function sanitizeStatsForExport(stats, redact) {
  return {
    ...stats,
    redactedProjects: redact,
    topProjects: redact
      ? (stats.topProjects || []).map((p, idx) => ({
          ...p,
          name: `Project ${String.fromCharCode(65 + (idx % 26))}`,
        }))
      : stats.topProjects,
  };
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

  ipcMain.handle('wrapped:saveVideo', async (event, payload = {}) => {
    const { bytes, defaultFileName, mimeType } = payload;
    let buffer;
    if (bytes instanceof Uint8Array) {
      buffer = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    } else if (bytes instanceof ArrayBuffer) {
      buffer = Buffer.from(bytes);
    } else {
      throw new Error('Invalid video payload');
    }
    if (buffer.byteLength === 0 || buffer.byteLength > MAX_VIDEO_BYTES) {
      throw new Error('Video size out of bounds');
    }

    const isMp4 = typeof mimeType === 'string' && mimeType.includes('mp4');
    const ext = isMp4 ? 'mp4' : 'webm';
    const safeName = String(defaultFileName || `antigravity-wrapped-recap.${ext}`).replace(/[^a-zA-Z0-9._-]/g, '_');
    const win = BrowserWindow.fromWebContents(event.sender);
    const result = await dialog.showSaveDialog(win, {
      title: 'Export Antigravity Wrapped Video',
      defaultPath: safeName,
      filters: isMp4
        ? [{ name: 'MP4 Video', extensions: ['mp4'] }]
        : [{ name: 'WebM Video', extensions: ['webm'] }],
    });
    if (result.canceled || !result.filePath) return { saved: false };

    fs.writeFileSync(result.filePath, buffer);
    return { saved: true };
  });

  ipcMain.handle('wrapped:startPhoneShare', async (event, payload = {}) => {
    stopPhoneShareServer();
    const core = await loadCoreEngine();
    const ui = await loadUiTemplate();

    const stats = payload.stats;
    if (!stats || typeof stats !== 'object') {
      throw new Error('Missing stats payload');
    }
    core.assertNoSensitiveFields(stats);

    const redact = Boolean(payload.redactProjects);
    const sanitizedForPhone = sanitizeStatsForExport(stats, redact);
    const fontDataUris = getEmbeddedFontUris();

    phonePayloadHtml = ui.renderWrappedHtml(sanitizedForPhone, {
      mode: 'standalone',
      allowGoogleFonts: false,
      fontDataUris,
      title: `Antigravity Wrapped · ${sanitizedForPhone.year}`,
    });
    phoneToken = crypto.randomBytes(8).toString('hex');
    phoneRedeemed = false;
    phoneShareOwnerWin = BrowserWindow.fromWebContents(event.sender) || null;

    const expiredHtml = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>QR Code Expired</title><style>body{margin:0;min-height:100dvh;display:grid;place-items:center;padding:24px;background:#080a0f;color:#f5f8fd;font-family:system-ui,-apple-system,sans-serif;text-align:center}div{max-width:360px;padding:28px;border-radius:18px;background:#0e1118;border:1px solid rgba(255,255,255,.16)}h1{font-size:20px;margin:0 0 10px;font-weight:500}p{font-size:14px;line-height:1.5;color:rgba(245,248,253,.72);margin:0}</style></head><body><div><h1>One-time link expired</h1><p>This QR code was already opened or closed on the desktop app. Generate a fresh QR code in Antigravity Wrapped to open on another device.</p></div></body></html>`;

    await new Promise((resolve, reject) => {
      phoneServer = http.createServer((req, res) => {
        const reqPath = req.url ? req.url.split('?')[0] : '';
        const expectedPath = `/s/${phoneToken}`;

        if (req.method === 'HEAD' && reqPath === expectedPath) {
          res.writeHead(!phoneRedeemed && phonePayloadHtml ? 204 : 410, {
            'Cache-Control': 'no-store, max-age=0',
          });
          res.end();
          return;
        }

        if (req.method === 'GET' && reqPath === expectedPath && !phoneRedeemed && phonePayloadHtml) {
          const htmlToServe = phonePayloadHtml;
          phoneRedeemed = true;
          phonePayloadHtml = null;

          res.writeHead(200, {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
            Pragma: 'no-cache',
          });
          res.end(htmlToServe);

          if (phoneShareOwnerWin && !phoneShareOwnerWin.isDestroyed()) {
            phoneShareOwnerWin.webContents.send('wrapped:phoneShareEvent', {
              status: 'opened',
              openedAtMs: Date.now(),
            });
          }
          return;
        }

        if (reqPath === expectedPath) {
          res.writeHead(410, {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store, max-age=0',
          });
          res.end(expiredHtml);
          return;
        }

        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not found or expired');
      });
      phoneServer.on('error', reject);
      phoneServer.listen(0, '0.0.0.0', resolve);
    });

    const address = phoneServer.address();
    const port = typeof address === 'object' && address ? address.port : 0;
    const lanIp = getLanIpAddress();
    const lanUrl = `http://${lanIp}:${port}/s/${phoneToken}`;
    const qrSvg = await QRCode.toString(lanUrl, {
      type: 'svg',
      margin: 3,
      color: { dark: '#080a0f', light: '#ffffff' },
    });
    const expiresAtMs = Date.now() + PHONE_SHARE_TTL_MS;
    phoneTimer = setTimeout(() => {
      const owner = phoneShareOwnerWin;
      stopPhoneShareServer();
      if (owner && !owner.isDestroyed()) {
        owner.webContents.send('wrapped:phoneShareEvent', { status: 'expired' });
      }
    }, PHONE_SHARE_TTL_MS);

    return {
      url: lanUrl,
      qrSvg,
      expiresAtMs,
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
        {
          label: 'Export Recap Video…',
          accelerator: 'CmdOrCtrl+Shift+S',
          click: (_item, win) => sendAction(win || BrowserWindow.getFocusedWindow(), { type: 'save-video' }),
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
