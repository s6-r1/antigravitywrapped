import { buildCanvasExportScript } from './canvas-renderer.mjs';
import { buildDeckStyles } from './styles.mjs';

/**
 * Safely serializes JSON for embedding inside an inline HTML <script> block.
 * @param {unknown} value
 * @returns {string}
 */
export function safeJsonForScript(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/**
 * Generates the complete self-contained HTML for the Antigravity Wrapped 7-card story deck.
 * Mirrors the WebGL2 shader, 35mm grain, hairline typography, and glyph-by-glyph PNG Share
 * architecture of claude-wrapped (MIT, Rald Helbiro / potakaaa) in Antigravity / Google colors,
 * plus URL-fragment `#d=` hydration for zero-server mobile sharing and Desktop QR transfer.
 *
 * @param {object | null} initialStats
 * @param {{
 *   mode?: 'standalone' | 'desktop' | 'demo',
 *   allowGoogleFonts?: boolean,
 *   localFonts?: boolean,
 *   fontDataUris?: { googleSansFlex?: string, robotoFlex?: string, googleSans?: string },
 *   title?: string
 * }} [options]
 * @returns {string}
 */
export function renderWrappedHtml(initialStats, options = {}) {
  const mode = options.mode ?? 'standalone';
  const allowGoogleFonts = Boolean(options.allowGoogleFonts);
  const localFonts = Boolean(options.localFonts);
  const fontDataUris = options.fontDataUris || null;
  const title = options.title ?? 'Antigravity Wrapped';

  let csp = "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' data: blob:;";
  if (allowGoogleFonts) {
    csp = "default-src 'none'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; script-src 'unsafe-inline'; img-src 'self' data: blob:;";
  } else if (localFonts || fontDataUris) {
    csp = "default-src 'none'; style-src 'unsafe-inline'; font-src 'self' data:; script-src 'unsafe-inline'; img-src 'self' data: blob:;";
  }

  const googleFontsLinks = allowGoogleFonts
    ? `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Google+Sans+Flex:opsz,wdth,wght@8..144,75..135,200..800&family=Google+Sans:wght@400;500;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">`
    : '';

  const embeddedData = initialStats ? safeJsonForScript(initialStats) : 'null';

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<title>${title}</title>
${allowGoogleFonts ? `<meta name="description" content="Interactive 9:16 Antigravity Wrapped 2026 demo — tap through eight WebGL2 story cards or hydrate locally from a private #d= link.">
<meta name="robots" content="index,follow">
<link rel="canonical" href="https://agywrapped.yassinr.me/demo.html">
<link rel="icon" href="./favicon.svg" type="image/svg+xml">` : ''}
${googleFontsLinks}
<style>${buildDeckStyles({ allowGoogleFonts, localFonts, fontDataUris })}</style>
</head>
<body>
<canvas id="bg-silk" aria-hidden="true"></canvas>
<main id="stage" aria-label="Antigravity Wrapped story" ${mode === 'desktop' ? 'hidden' : ''}>
  <canvas id="gl" aria-hidden="true"></canvas>
  <div id="deck"></div>
  <div class="grain" aria-hidden="true"></div>
  <div id="bars" aria-hidden="true"></div>
  <div class="frame" aria-hidden="true"><span id="mark"></span><span id="folio"></span></div>
  <p class="credit site" id="site"><b>agywrapped.yassinr.me</b></p>
  <button class="nav prev" type="button" aria-label="Previous card"></button>
  <button class="nav next" type="button" aria-label="Next card"></button>
</main>

${mode === 'demo' ? '<a class="back-pill" href="./index.html" aria-label="Back to main page"><svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3L5 8l5 5"/></svg><span>Back</span></a>' : ''}

<div class="loading-wrap" id="loading-wrap" role="status" aria-live="polite" ${mode === 'desktop' ? '' : 'hidden'}>
  <div class="loading-box">
    <div class="loading-logo">
      <svg width="24" height="24" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true"><path d="M50 7C61 7 68 25 76 54C81 71 88 83 94 89C97 92 93 96 89 93C74 82 66 64 50 64C34 64 26 82 11 93C7 96 3 92 6 89C12 83 19 71 24 54C32 25 39 7 50 7Z"/></svg>
      <span>Antigravity Wrapped</span>
    </div>
    <h1 id="loading-title">Scanning your Antigravity year…</h1>
    <p id="loading-desc">Reading timestamps, token counts, and workspace basenames from <code>~/.gemini/antigravity</code>. Prompts and code stay untouched.</p>
    <div class="loading-bar" aria-hidden="true"></div>
    <label class="setup-check"><input type="checkbox" id="chk-loading-redact"><span>Anonymize project names (<code>Project A</code>, <code>Project B</code>…) before scanning &amp; exporting</span></label>
    <div class="setup-actions">
      <button id="btn-loading-folder" class="btn-secondary" type="button">Choose folder…</button>
      <button id="btn-loading-demo" class="btn-secondary" type="button">Preview sample</button>
    </div>
    <div class="loading-foot"><span>by <b>yassinr.me</b> · inspired by <b>potakaaa</b> (MIT)</span>${mode === 'desktop' ? '<button type="button" class="btn-update-link" data-check-update>Check for updates</button>' : ''}</div>
  </div>
</div>

<div class="empty-wrap" id="empty-wrap" hidden>
  <div class="empty-box">
    <div class="loading-logo">
      <svg width="24" height="24" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true"><path d="M50 7C61 7 68 25 76 54C81 71 88 83 94 89C97 92 93 96 89 93C74 82 66 64 50 64C34 64 26 82 11 93C7 96 3 92 6 89C12 83 19 71 24 54C32 25 39 7 50 7Z"/></svg>
      <span>Setup</span>
    </div>
    <h1 id="empty-title">No Antigravity activity found</h1>
    <p id="empty-desc">Checked <code>~/.gemini/antigravity</code> for local session history. Pick your Antigravity data folder or preview with sample metrics.</p>
    <label class="setup-check"><input type="checkbox" id="chk-empty-redact"><span>Anonymize project names (<code>Project A</code>, <code>Project B</code>…)</span></label>
    ${mode === 'desktop' ? `<div class="setup-actions">
      <button id="btn-empty-folder" class="btn-primary" type="button">Choose Antigravity folder</button>
      <button id="btn-empty-demo" class="btn-secondary" type="button">Preview with sample data</button>
    </div>` : ''}
    <div class="loading-foot"><span>by <b>yassinr.me</b> · inspired by <b>potakaaa</b> (MIT)</span>${mode === 'desktop' ? '<button type="button" class="btn-update-link" data-check-update>Check for updates</button>' : ''}</div>
  </div>
</div>

<div class="toast" id="toast" role="status" aria-live="polite"></div>

<div class="rec-pill" id="rec-pill" hidden role="status" aria-live="polite">
  <span class="rec-dot" aria-hidden="true"></span>
  <span id="rec-status">Preparing video…</span>
  <button id="btn-rec-cancel" class="share-like" type="button"><span>Cancel</span></button>
</div>

<div class="bottom-actions">
  <button id="btn-prev" class="dock-icon-btn" type="button" title="Previous card (Left arrow)" aria-label="Previous card"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3L5 8l5 5"/></svg></button>
  <button id="btn-pause" class="dock-icon-btn" type="button" title="Pause / Resume auto-advance (Space)" aria-label="Pause or resume" aria-pressed="false"><svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor"><rect x="3.5" y="3" width="3" height="10" rx="0.8"/><rect x="9.5" y="3" width="3" height="10" rx="0.8"/></svg></button>
  <button id="btn-next" class="dock-icon-btn" type="button" title="Next card (Right arrow)" aria-label="Next card"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3l5 5-5 5"/></svg></button>
  <span class="dock-sep" aria-hidden="true"></span>
  <button id="btn-sound" class="dock-icon-btn" type="button" title="Toggle ambient soundtrack (A)" aria-label="Toggle ambient soundtrack" aria-pressed="false"><svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3.2L4.6 6H2.2v4h2.4L8 12.8V3.2z"/><path d="M11.2 5.6l3.2 4.8M14.4 5.6l-3.2 4.8"/></svg></button>
  <button id="btn-redact" class="share-like" type="button" title="Hide real project folder names (Ctrl/Cmd + H)" aria-pressed="false"><span>Hide names</span></button>
  <button id="btn-view" class="share-like desktop-only-toggle" type="button" title="Toggle 9:16 mobile story view (M)" aria-pressed="false"><span>Mobile view</span></button>
  ${mode === 'desktop' ? `<button id="btn-folder" class="share-like" type="button" title="Choose a different Antigravity data folder"><span>Folder</span></button>
  <button id="btn-phone" class="share-like" type="button" title="Send story cards to your phone via private QR code"><span>Send to phone</span></button>` : ''}
  <span class="dock-sep" aria-hidden="true"></span>
  <button id="btn-video" class="share-like" type="button" title="Save full recap as video"><span>Save video</span></button>
  <button id="share" type="button" title="Save or share this card as 1080x1920 PNG"><span>Share</span><svg width="22" height="12" viewBox="0 0 26 12" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M0 6h25M20 1l5 5-5 5"/></svg></button>
</div>

${mode === 'desktop' ? `
<dialog id="qr-dialog" class="qr-modal" aria-labelledby="qr-title">
  <div class="qr-head">
    <h2 id="qr-title">Send to your phone</h2>
    <button id="btn-qr-close" class="share-like" type="button"><span>Close</span></button>
  </div>
  <div class="qr-box" id="qr-box" aria-label="One-time Wi-Fi QR code">
    <div id="qr-svg-wrap" style="width:100%;height:100%"></div>
    <div class="qr-used-badge" id="qr-used-badge" hidden><b>Opened on device</b><span>This one-time code is now disabled</span></div>
  </div>
  <p class="qr-meta" id="qr-countdown">One-time Wi-Fi QR · expires in <b>10:00</b></p>
  <div class="qr-url" id="qr-url"></div>
  <div class="qr-actions">
    <button id="btn-qr-refresh" class="share-like" type="button"><span>Generate new QR</span></button>
  </div>
</dialog>
` : `
<dialog id="img-dialog" class="img-modal" aria-labelledby="img-save-title">
  <div class="qr-head">
    <h2 id="img-save-title">Card screenshot</h2>
    <button id="btn-img-close" class="share-like" type="button"><span>Close</span></button>
  </div>
  <div class="img-preview-frame"><img id="img-save-el" alt="Antigravity Wrapped 1080x1920 PNG screenshot"></div>
  <p class="qr-meta">Press &amp; hold the image above to <b>Save to Photos</b></p>
  <div class="qr-actions">
    <a id="img-save-dl" class="img-save-link" download="antigravity-wrapped.png" href="#">Download PNG</a>
  </div>
</dialog>
`}

<script>
const APP_MODE = ${JSON.stringify(mode)};
let DATA = ${embeddedData};
const html = document.documentElement;
const SHOT = /[?&]shot/.test(location.search);
const RM = SHOT || matchMedia('(prefers-reduced-motion: reduce)').matches;
html.classList.toggle('rm', RM);
html.classList.toggle('shot', SHOT);

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf = n => Math.round(Number(n || 0)).toLocaleString('en-US');
const UNITS = [[1e12,'T','trillion'],[1e9,'B','billion'],[1e6,'M','million'],[1e3,'K','thousand']];
const unit = n => UNITS.find(u => n >= u[0]) || [1,'',''];
const bigN = n => { const v = unit(n)[0], x = n / v; if (v === 1) return Math.round(n); const p = x >= 100 ? 1 : 10; return Math.floor(x * p) / p; };
const bigU = (n, long) => unit(n)[long ? 2 : 1];
const big = n => (unit(n)[0] === 1 ? nf(n) : bigN(n)) + bigU(n);
const F = { nf, big, bigN: n => String(bigN(n)) };
const N = (v, f = 'nf') => '<span class="cnt" data-v="' + (+v) + '" data-f="' + f + '">' + F[f](v) + '</span>';
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const hr = h => ((h % 12) || 12) + (h < 12 ? ' AM' : ' PM');
const dayFmt = s => s ? new Date(String(s).slice(0, 10) + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—';
const pl = (n, one, many) => +n === 1 ? one : (many || one + 's');
const pad = n => String(n).padStart(2, '0');
const spark = (s = 22) => '<svg width="' + s + '" height="' + s + '" viewBox="0 0 100 100" fill="currentColor" stroke="none" aria-hidden="true"><path d="M50 7C61 7 68 25 76 54C81 71 88 83 94 89C97 92 93 96 89 93C74 82 66 64 50 64C34 64 26 82 11 93C7 96 3 92 6 89C12 83 19 71 24 54C32 25 39 7 50 7Z"/></svg>';
const arrow = (w = 250) => '<svg width="' + w + '" height="14" viewBox="0 0 ' + w + ' 14" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M0 7h' + (w - 1) + 'M' + (w - 7) + ' 1l6 6-6 6"/></svg>';

let redactNames = Boolean(DATA && DATA.redactedProjects);
const _themeParam = new URLSearchParams(location.search).get('theme');
let summaryTheme = _themeParam !== null ? Math.max(0, Math.min(3, parseInt(_themeParam, 10) || 0)) : 0;
let quizRevealed = false;
let quizVerdictText = '';
function projLabel(name, idx) {
  if (!redactNames) return name;
  let n = idx, out = '';
  while (n >= 0) { out = String.fromCharCode(65 + (n % 26)) + out; n = Math.floor(n / 26) - 1; }
  return 'Project ' + out;
}

function buildAuraEmblem(auraId) {
  const rings = '<circle cx="270" cy="270" r="210" stroke="rgba(94,194,255,0.45)" stroke-width="1.6"/>'
    + '<circle cx="270" cy="270" r="146" stroke="rgba(247,173,42,0.58)" stroke-width="1.6" stroke-dasharray="8 10"/>'
    + '<circle cx="270" cy="270" r="82" stroke="rgba(245,248,253,0.78)" stroke-width="1.8"/>';
  let core;
  if (auraId === 'swarm-conductor') {
    core = '<circle cx="270" cy="60" r="12" fill="#f7ad2a"/>'
      + '<circle cx="480" cy="270" r="11" fill="#ec5848"/>'
      + '<circle cx="270" cy="480" r="11" fill="#3387fe"/>'
      + '<circle cx="60" cy="270" r="11" fill="#8bce5a"/>'
      + '<circle cx="373" cy="167" r="8" fill="#b8679a"/>'
      + '<circle cx="167" cy="373" r="8" fill="#4fac98"/>';
  } else if (auraId === 'midnight-compiler') {
    core = '<circle cx="298" cy="242" r="78" fill="#121317" stroke="#f7ad2a" stroke-width="2.5"/>'
      + '<circle cx="270" cy="60" r="10" fill="#f7ad2a"/>'
      + '<circle cx="416" cy="270" r="9" fill="#ec5848"/>'
      + '<circle cx="124" cy="270" r="9" fill="#3387fe"/>'
      + '<circle cx="270" cy="416" r="9" fill="#797ccd"/>';
  } else if (auraId === 'context-whisperer') {
    core = '<circle cx="270" cy="270" r="112" stroke="#4fac98" stroke-width="1.6"/>'
      + '<circle cx="270" cy="270" r="46" stroke="#ec5848" stroke-width="2"/>'
      + '<circle cx="270" cy="270" r="14" fill="#f7ad2a"/>'
      + '<circle cx="270" cy="124" r="9" fill="#8bce5a"/>'
      + '<circle cx="270" cy="416" r="9" fill="#3387fe"/>';
  } else if (auraId === 'terminal-tactician') {
    core = '<path d="M210 225L278 270L210 315" stroke="#f7ad2a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'
      + '<line x1="286" y1="315" x2="346" y2="315" stroke="#4fac98" stroke-width="5" stroke-linecap="round"/>'
      + '<circle cx="270" cy="60" r="10" fill="#8bce5a"/>'
      + '<circle cx="480" cy="270" r="10" fill="#ec5848"/>'
      + '<circle cx="270" cy="480" r="10" fill="#3387fe"/>';
  } else {
    core = '<path d="M270 144L296 244L396 270L296 296L270 396L244 296L144 270L244 244Z" stroke="#f7ad2a" stroke-width="2.4" fill="rgba(51,135,254,0.18)"/>'
      + '<circle cx="270" cy="144" r="9" fill="#f7ad2a"/>'
      + '<circle cx="396" cy="270" r="9" fill="#ec5848"/>'
      + '<circle cx="270" cy="396" r="9" fill="#3387fe"/>'
      + '<circle cx="144" cy="270" r="9" fill="#8bce5a"/>';
  }
  return '<svg class="aura-emblem aura-spin" viewBox="0 0 540 540" fill="none" aria-hidden="true">' + rings + core + '</svg>';
}

// Hydrate stats from URL hash #d=<deflated-base64url> so template page works on any phone with zero server storage
async function decodeHashPayload() {
  const m = location.hash.match(/d=([A-Za-z0-9_-]+)/);
  if (!m || typeof DecompressionStream === 'undefined') return null;
  try {
    const b64 = m[1].replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (b64.length % 4)) % 4;
    const bin = atob(b64 + '='.repeat(padLen));
    const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
    const ds = new DecompressionStream('deflate-raw');
    const stream = new Blob([bytes]).stream().pipeThrough(ds);
    const text = await new Response(stream).text();
    const parsed = JSON.parse(text);
    if (parsed && parsed.totals && parsed.activity && parsed.aura) {
      if (Array.isArray(parsed.activity.dailyHeatmap)) {
        parsed.activity.dailyHeatmap = parsed.activity.dailyHeatmap.map(d => Array.isArray(d) ? { date: d[0], prompts: d[1] } : d);
      }
      return { ...parsed, sourceStatus: { dataFound: true } };
    }
  } catch {
    return null;
  }
  return null;
}

const DIAL = { x: 650, y: 660, r: 300 };
const DIAL_WIDE = { x: 500, y: 500, r: 220 };

function renderDialSvg(act, ph, hMax, wide) {
  const d = wide ? DIAL_WIDE : DIAL;
  const rBase = wide ? d.r : d.r + 34;
  const maxBar = wide ? 165 : 200;
  const lblR = wide ? d.r - 36 : d.r - 6;
  const pkPad = wide ? 26 : 34;
  const cls = wide ? 'dial dial-wide' : 'dial dial-portrait';
  const vb = wide ? '0 0 1000 1000' : '0 0 1080 1920';
  return '<svg class="' + cls + '" viewBox="' + vb + '" role="img" aria-label="Prompts by hour of day, peak at ' + esc(hr(ph)) + '">'
    + '<circle cx="' + d.x + '" cy="' + d.y + '" r="' + rBase + '"/>'
    + act.hourlyPrompts.map((v, h) => {
        const a = h / 24 * Math.PI * 2 - Math.PI / 2, c = Math.cos(a), s = Math.sin(a), r0 = rBase, r1 = r0 + 10 + maxBar * v / hMax;
        return '<line class="' + (h === ph ? 'pk' : '') + '" style="--h:' + h + '" x1="' + (d.x + c * r0).toFixed(1) + '" y1="' + (d.y + s * r0).toFixed(1) + '" x2="' + (d.x + c * r1).toFixed(1) + '" y2="' + (d.y + s * r1).toFixed(1) + '"/>'
          + (h === ph ? '<text class="pk" x="' + (d.x + c * (r1 + pkPad)).toFixed(1) + '" y="' + (d.y + s * (r1 + pkPad)).toFixed(1) + '" style="text-anchor:' + (c < -.3 ? 'end' : c > .3 ? 'start' : 'middle') + '">' + esc(hr(ph)) + '</text>' : '');
      }).join('')
    + [[0, '00'], [6, '06'], [12, '12'], [18, '18']].map(([h, l]) => {
        const a = h / 24 * Math.PI * 2 - Math.PI / 2;
        return '<text x="' + (d.x + Math.cos(a) * lblR).toFixed(1) + '" y="' + (d.y + Math.sin(a) * lblR).toFixed(1) + '">' + l + '</text>';
      }).join('')
    + '</svg>';
}

function renderHeatmapSvg(yearVal, heatmap, peakMonth) {
  const rows = Array.isArray(heatmap) ? heatmap : [];
  const counts = {};
  let maxYear = Number(yearVal);
  for (const d of rows) {
    if (!d || !d.date) continue;
    const key = String(d.date).slice(0, 10);
    counts[key] = (counts[key] || 0) + Number(d.prompts || 0);
    if (!Number.isFinite(maxYear)) {
      const y = parseInt(key.slice(0, 4), 10);
      if (y > (maxYear || 0)) maxYear = y;
    }
  }
  const yr = Number.isFinite(maxYear) && maxYear > 2000 ? maxYear : 2026;
  const nonZero = Object.values(counts).filter(v => v > 0).sort((a, b) => a - b);
  if (!nonZero.length) return '';
  const q1 = nonZero[Math.floor(nonZero.length * 0.25)] || 1;
  const q2 = nonZero[Math.floor(nonZero.length * 0.50)] || q1 + 1;
  const q3 = nonZero[Math.floor(nonZero.length * 0.80)] || q2 + 1;
  const pitch = 16.5, size = 12.2, padX = 11, padY = 4;
  const jan1 = new Date(yr, 0, 1);
  const jan1Dow = jan1.getDay();
  let rects = '';
  for (let doy = 0; doy < 366; doy++) {
    const dt = new Date(yr, 0, 1 + doy);
    if (dt.getFullYear() !== yr) break;
    const col = Math.floor((doy + jan1Dow) / 7);
    if (col >= 52) break;
    const row = dt.getDay();
    const iso = yr + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate());
    const v = counts[iso] || 0;
    const lvl = !v ? 0 : v >= q3 ? 4 : v >= q2 ? 3 : v >= q1 ? 2 : 1;
    rects += '<rect class="hm-' + lvl + '" x="' + (padX + col * pitch).toFixed(1) + '" y="' + (padY + row * pitch).toFixed(1) + '" width="' + size + '" height="' + size + '" rx="2.8"/>';
  }
  const mLabels = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].map((mn, mIdx) => {
    const mid = new Date(yr, mIdx, 15);
    const doy = Math.floor((mid - jan1) / 86400000);
    const col = Math.min(51, Math.floor((doy + jan1Dow) / 7));
    const x = (padX + col * pitch + size / 2).toFixed(1);
    const isPk = peakMonth && String(peakMonth.month || '').toLowerCase().startsWith(mn.toLowerCase());
    return '<text class="' + (isPk ? 'pk' : '') + '" x="' + x + '" y="164">' + mn.slice(0, 1) + '</text>';
  }).join('');
  return '<svg class="hmap" viewBox="0 0 880 182" role="img" aria-label="12-month daily prompt heatmap">' + rects + mLabels + '</svg>';
}

function buildCardsMeta(D) {
  const t = D.totals, act = D.activity, ph = act.peakHour;
  const perDay = Math.round(t.userPrompts / Math.max(1, act.activeDays));
  const wp = Math.max(1, Math.round(t.totalTokens / 750000));
  const hMax = Math.max(1, ...act.hourlyPrompts);
  const T0 = D.topTools[0] || { name: '—', count: 0 };
  const T1 = D.topTools[1] || null;
  const toolPct = pct(T0.count, t.totalToolCalls);
  const owl = ph >= 21 || ph < 4 ? 'Night owl' : ph < 10 ? 'Early bird' : ph < 17 ? 'Daylight coder' : 'Golden-hour coder';
  const OWL = {
    'Night owl': 'Your best work starts when everyone else logs off.',
    'Early bird': 'Shipping clean code before the stand-up starts.',
    'Daylight coder': 'Steady daytime rhythm. A rare and grounded cadence.',
    'Golden-hour coder': 'You hit your stride as the evening settles in.'
  };
  const archParts = String(D.aura.name || 'Deep Explorer').split(' ');
  const archTail = archParts.pop();
  const archHead = archParts.join(' ');
  const projs = (D.topProjects || []).slice(0, 5);
  const tools = (D.topTools || []).slice(0, 4);
  const cats = (D.toolCategories || []).slice(0, 3);
  const topCat = cats[0] || null;
  const tokPerSession = Math.round(t.totalTokens / Math.max(1, t.sessions));
  const tokPerPrompt = Math.round(t.totalTokens / Math.max(1, t.userPrompts));
  const months = (act.monthly || []).slice(0, 12);
  const peakMonth = months.reduce((best, m) => (!best || (m.prompts || 0) > (best.prompts || 0)) ? m : best, null);
  const mMax = Math.max(1, ...months.map(m => m.prompts || 0));
  const weekendPrompts = (act.weekdayPrompts || [])
    .filter(w => w && (w.day === 'Sat' || w.day === 'Sun'))
    .reduce((acc, w) => acc + (w.prompts || 0), 0);
  const weekendPct = pct(weekendPrompts, Math.max(1, t.userPrompts));
  const toolsPerPrompt = t.userPrompts ? Math.max(1, Math.round((t.totalToolCalls || 0) / t.userPrompts)) : 0;
  const topProjPct = projs[0] ? pct(projs[0].sessions || 0, Math.max(1, t.sessions)) : 0;
  const marMin = D.marathon && D.marathon.durationMinutes ? Math.round(D.marathon.durationMinutes) : 0;
  const marDur = marMin >= 60 ? (Math.floor(marMin / 60) + 'h ' + (marMin % 60) + 'm') : (marMin > 0 ? marMin + 'm' : '');
  const heatmapSvg = renderHeatmapSvg(D.year, act.dailyHeatmap, peakMonth);
  const monthSvg = !heatmapSvg && months.length
    ? '<svg class="mchart" viewBox="0 0 600 120" role="img" aria-label="Monthly prompt cadence">'
      + months.map((m, idx) => {
          const x = 18 + idx * 48;
          const h = Math.max(8, Math.round(((m.prompts || 0) / mMax) * 44));
          const isPk = peakMonth && m.month === peakMonth.month;
          return '<line class="' + (isPk ? 'pk' : '') + '" x1="' + x + '" y1="' + (54 - h) + '" x2="' + x + '" y2="54"/>'
            + '<text class="' + (isPk ? 'pk' : '') + '" x="' + x + '" y="102">' + esc(String(m.month || '').slice(0, 1)) + '</text>';
        }).join('')
      + '</svg>'
    : '';
  const hasSwarm = (t.subagentSessions || 0) > 0;
  const peakBucket = ph >= 5 && ph < 12 ? 'morning' : ph >= 12 && ph < 17 ? 'afternoon' : ph >= 17 && ph < 21 ? 'evening' : 'night';

  return [
    {
      cls: 'card-1',
      fb: 'conic-gradient(from 200deg at 72% 30%, #0d246b, #2b7fff 18%, #34a853 32%, #fbbc04 48%, #ea4335 60%, #8b6eff 76%, #080a0f 90%, #0d246b)',
      fs: 'linear-gradient(200deg, transparent 45%, rgba(8,10,15,.85) 80%)',
      html: '<div class="blk c1-main">'
        + '<p class="m in">' + esc(D.year) + ' · ' + esc(D.timeZone) + ' · a year of Antigravity</p>'
        + '<h1 class="t in c1-title" style="--d:1"><span class="fit">Your year,</span><span class="fit">wrapped.</span></h1>'
        + '<p class="p in c1-p" style="--d:3">' + nf(t.userPrompts) + ' ' + pl(t.userPrompts, 'prompt') + ' and ' + nf(t.totalToolCalls) + ' tool actions across ' + nf(act.activeDays) + ' active ' + pl(act.activeDays, 'day') + '.</p>'
        + '<div class="arrow m in" style="--d:5"><span>01</span>' + arrow(260) + '<span>Tap to begin</span></div>'
        + '</div>'
    },
    {
      cls: 'card-2',
      fb: 'linear-gradient(20deg, #080a0f 34%, #063b2b 54%, #34a853 74%, #4fac98 92%)',
      html: '<div class="blk c2-main">'
        + '<div class="c2-left">'
        +   '<h2 class="t fit in c2-title">You showed up relentlessly.</h2>'
        +   '<div class="n fit in c2-num" style="--d:1">' + N(t.userPrompts) + '</div>'
        +   '<p class="p in c2-p" style="--d:2"><b>' + nf(perDay) + ' ' + pl(perDay, 'prompt') + ' a day</b> across ' + nf(act.activeDays) + ' ' + pl(act.activeDays, 'day') + (peakMonth ? ' — peaking in <b>' + esc(peakMonth.month) + '</b>.' : '.') + '</p>'
        +   (heatmapSvg ? '<div class="in hmap-wrap" style="--d:3">' + heatmapSvg + '</div>' : (monthSvg ? '<div class="in mchart-wrap" style="--d:3">' + monthSvg + '</div>' : ''))
        + '</div>'
        + '<div class="rows m in" style="--d:3">'
        +   '<div><span>Sessions shipped</span><b>' + N(t.sessions) + '</b></div>'
        +   (peakMonth ? '<div><span>Peak month · ' + esc(peakMonth.month) + '</span><b>' + nf(peakMonth.prompts) + ' prompts</b></div>' : '<div><span>Model responses</span><b>' + N(t.modelResponses) + '</b></div>')
        +   (weekendPrompts > 0 ? '<div><span>Weekend coding</span><b>' + weekendPct + '%</b></div>' : '')
        +   '<div><span>Longest marathon</span><b>' + (D.marathon ? N(D.marathon.steps) + ' steps' + (marDur ? ' · ' + marDur : '') : '—') + '</b></div>'
        + '</div>'
        + '</div>'
    },
    {
      cls: 'card-3',
      lt: true,
      fb: 'radial-gradient(circle at 66% 54%, #2b7fff 0 16%, #34a853 22%, #fbbc04 28%, #ea4335 34%, #f5f8fd 46%, #e4ecfb 68%, #080a0f)',
      html: '<div class="blk ink c3-top">'
        + '<div style="display:flex;align-items:baseline;gap:20px"><span class="n c3-num">' + N(t.totalTokens, 'bigN') + '</span><span class="t in c3-unit" style="--d:1">' + esc(bigU(t.totalTokens, true)) + '</span></div>'
        + '<h2 class="t in c3-sub" style="--d:1">tokens processed.</h2>'
        + '<p class="p in c3-wp" style="--d:2">Roughly <i>War and Peace</i> <b>' + nf(wp) + ' ' + pl(wp, 'time') + '</b> over.</p>'
        + '</div>'
        + '<div class="blk c3-bot">'
        +   '<p class="p in" style="--d:3">' + (t.cacheHitRate >= 50 ? '<b>' + esc(t.cacheHitRate) + '%</b> recalled straight from instant cache — huge codebase context without cold starts.' : 'Fresh context streamed at <b>' + big(tokPerPrompt) + ' tokens</b> per prompt.') + '</p>'
        +   '<div class="rows m in" style="--d:4">'
        +     '<div><span>Input context</span><b>' + big(t.inputTokens) + '</b></div>'
        +     '<div><span>Cached reads</span><b>' + big(t.cacheReadTokens) + '</b></div>'
        +     '<div><span>Generated output</span><b>' + big(t.outputTokens) + '</b></div>'
        +     '<div><span>Average per session</span><b>' + big(tokPerSession) + '</b></div>'
        +   '</div>'
        + '</div>'
    },
    {
      cls: 'card-4' + (SHOT || quizRevealed ? '' : ' quiz-locked'),
      fb: 'radial-gradient(circle at 60% 34%, #080a0f 0 15%, #f5f8fd 16%, #fbbc04 22%, #ff7b24 30%, #ea4335 42%, #080a0f 60%)',
      html: renderDialSvg(act, ph, hMax, false)
        + renderDialSvg(act, ph, hMax, true)
        + '<div class="blk c4-main">'
        +   '<div class="quiz-wrap" data-answer="' + peakBucket + '">'
        +     '<p class="m">Quick guess before the reveal</p>'
        +     '<h2 class="quiz-title">When do you ship your best code?</h2>'
        +     '<div class="quiz-btns">'
        +       '<button class="quiz-btn" type="button" data-guess="morning">Dawn Shift<span>5 AM – 11 AM</span></button>'
        +       '<button class="quiz-btn" type="button" data-guess="afternoon">Daylight Flow<span>12 PM – 4 PM</span></button>'
        +       '<button class="quiz-btn" type="button" data-guess="evening">Golden Hour<span>5 PM – 8 PM</span></button>'
        +       '<button class="quiz-btn" type="button" data-guess="night">Night Owl<span>9 PM – 4 AM</span></button>'
        +     '</div>'
        +   '</div>'
        +   '<div class="c4-reveal">'
        +     '<div class="quiz-verdict" id="quiz-verdict"' + (quizVerdictText ? '' : ' hidden') + '>' + esc(quizVerdictText) + '</div>'
        +     '<p class="m in">Peak hour · ' + nf(act.hourlyPrompts[ph] || 0) + ' ' + pl(act.hourlyPrompts[ph] || 0, 'prompt') + '</p>'
        +     '<div class="in c4-num-wrap" style="--d:1"><span class="n" style="display:inline">' + esc(hr(ph).split(' ')[0]) + '</span><span class="t" style="font-size:.36em;margin-left:.2em">' + esc(hr(ph).split(' ')[1]) + '</span></div>'
        +     '<p class="p in c4-p" style="--d:2"><b>' + esc(owl) + '.</b> ' + esc(OWL[owl]) + '</p>'
        +     '<div class="spec m in" style="--d:3">'
        +       '<span>Longest streak</span><b>' + nf(act.longestStreak) + ' ' + pl(act.longestStreak, 'day') + '</b>'
        +       '<span>Busiest weekday</span><b>' + esc(act.peakWeekday) + '</b>'
        +       '<span>Record day</span><b>' + (act.busiestDay ? esc(dayFmt(act.busiestDay.date)) + ' · ' + nf(act.busiestDay.prompts) + ' ' + pl(act.busiestDay.prompts, 'prompt') : '—') + '</b>'
        +     '</div>'
        +   '</div>'
        + '</div>'
    },
    {
      cls: 'card-5b',
      fb: 'linear-gradient(145deg, #080a0f 18%, #3b0d19 46%, #ea4335 72%, #ff6b4a 92%)',
      html: '<div class="blk c2-main">'
        + '<div class="c2-left">'
        +   '<h2 class="t fit in c2-title">' + (hasSwarm ? 'Your agent swarm scaled up.' : 'Every prompt set tools in motion.') + '</h2>'
        +   '<div class="n fit in c2-num" style="--d:1">' + N(hasSwarm ? t.subagentSessions : t.totalToolCalls) + '</div>'
        +   '<p class="p in c2-p" style="--d:2">' + (hasSwarm ? '<b>subagent swarms</b> up to depth <b>' + nf(t.maxNestingDepth) + '</b> — roughly <b>' + nf(toolsPerPrompt) + ' tool actions</b> per prompt.' : '<b>tool calls executed</b> — roughly <b>' + nf(toolsPerPrompt) + ' actions</b> per prompt.') + '</p>'
        + '</div>'
        + '<div class="rows m in" style="--d:3">'
        +   '<div><span>Total tool calls</span><b>' + N(t.totalToolCalls) + '</b></div>'
        +   '<div><span>Model responses</span><b>' + N(t.modelResponses) + '</b></div>'
        +   (cats[0] ? '<div><span>Top focus · ' + esc(cats[0].category) + '</span><b>' + esc(cats[0].percentage) + '%</b></div>' : '')
        +   (cats[1] ? '<div><span>Second focus · ' + esc(cats[1].category) + '</span><b>' + esc(cats[1].percentage) + '%</b></div>' : '')
        + '</div>'
        + '</div>'
    },
    {
      cls: 'card-5',
      fb: 'linear-gradient(125deg, #080a0f 24%, #0a1a4e 52%, #2b7fff 78%, #56b4ff)',
      fs: 'linear-gradient(90deg, rgba(8,10,15,.88) 30%, rgba(8,10,15,.48))',
      html: '<div class="blk c5-top">'
        + '<p class="m in">' + (topProjPct ? 'Top workspace pulled <b>' + topProjPct + '%</b> of your sessions' : 'Where the year went · by sessions') + '</p>'
        + '<ol class="pl">'
        + (projs.length ? projs.map((p, k) => '<li class="in" style="--d:' + (k + 1) + '"><span class="m">' + pad(k + 1) + ' · ' + nf(p.sessions) + ' ' + pl(p.sessions, 'session') + '</span><span class="t fit pl-' + k + '">' + esc(projLabel(p.name, k)) + '</span></li>').join('') : '<li class="in"><span class="t" style="font-size:56px">Local sessions</span></li>')
        + '</ol>'
        + '</div>'
        + '<div class="blk c5-bot">'
        +   '<p class="m in" style="--d:6">Lead instrument</p>'
        +   '<div class="n fit in c5-tool" style="--d:7">' + esc(T0.name) + '</div>'
        +   '<p class="p in c5-p" style="--d:8">called <b>' + nf(T0.count) + '</b> times — <b>' + toolPct + '%</b> of all tool calls.</p>'
        +   (T1 ? '<p class="m fit in c5-more" style="--d:9">With ' + tools.slice(1).map(x => '<b>' + esc(x.name) + '</b> ' + nf(x.count)).join(' · ') + '</p>' : '')
        + '</div>'
    },
    {
      cls: 'card-6',
      fb: 'radial-gradient(circle at 50% 36%, #8b6eff, #c471ed 32%, #1e0d4d 60%, #080a0f)',
      fs: 'linear-gradient(180deg, transparent 40%, rgba(8,10,15,.92) 64%)',
      html: buildAuraEmblem(D.aura.id)
        + '<div class="blk c6-main">'
        +   '<p class="m in" style="--d:1">Your coding aura</p>'
        +   '<h2 class="in" style="--d:1;margin-top:20px">' + (archHead ? '<span class="t c6-head">' + esc(archHead) + '</span>' : '') + '<span class="n fit c6-tail">' + esc(archTail) + '</span></h2>'
        +   '<p class="p in c6-p" style="--d:2">' + esc(D.aura.subtitle) + '</p>'
        +   '<div class="rows m in" style="--d:3">'
        +     '<div><span>Subagent swarms</span><b>' + N(t.subagentSessions) + ' · depth ' + nf(t.maxNestingDepth) + '</b></div>'
        +     '<div><span>Total tool calls</span><b>' + N(t.totalToolCalls) + '</b></div>'
        +     (topCat ? '<div><span>Primary focus</span><b>' + esc(topCat.category) + ' · ' + esc(topCat.percentage) + '%</b></div>' : '<div><span>Daily cadence</span><b>' + nf(perDay) + ' / day</b></div>')
        +   '</div>'
        + '</div>'
    },
    {
      cls: 'card-7',
      fb: 'conic-gradient(from 250deg at 40% 20%, #2b7fff, #4fac98, #34a853, #fbbc04, #ea4335, #8b6eff, #080a0f, #2b7fff)',
      fs: 'linear-gradient(180deg, transparent 30%, #080a0f 42%)',
      html: '<div class="blk c7-top">'
        + '<p class="m in" style="color:var(--ice)">My year in Antigravity</p>'
        + '<div class="n fit in c7-year" style="--d:1">' + esc(D.year) + '</div>'
        + '</div>'
        + '<div class="blk c7-bot">'
        +   '<div class="c7-head">'
        +     '<h2 class="t fit in c7-aura" style="--d:2">' + esc(D.aura.name) + '</h2>'
        +     '<p class="p in c7-sub" style="--d:2">' + esc(D.aura.subtitle) + '</p>'
        +   '</div>'
        +   '<p class="sum-p in" style="--d:3"><b>' + nf(t.userPrompts) + '</b> ' + pl(t.userPrompts, 'prompt') + '. <b>' + big(t.totalTokens) + '</b> tokens. <b>' + esc(t.cacheHitRate) + '%</b> cache hit. <b>' + nf(act.activeDays) + '</b> active ' + pl(act.activeDays, 'day') + (peakMonth ? '. Peaked in <b>' + esc(peakMonth.month) + '</b>' : '') + ' at <b>' + esc(hr(ph)) + '</b>.</p>'
        +   '<div class="cols m in" style="--d:4">'
        +     '<div><p>Top workspaces</p><ol>' + (projs.length ? projs.map((p, k) => '<li>' + pad(k + 1) + ' ' + esc(projLabel(p.name, k)) + '</li>').join('') : '<li>—</li>') + '</ol></div>'
        +     '<dl><dt>Top Tool</dt><dd>' + esc(T0.name) + '</dd><dt>Swarms</dt><dd>' + nf(t.subagentSessions) + ' runs</dd><dt>Streak</dt><dd>' + nf(act.longestStreak) + ' days</dd></dl>'
        +   '</div>'
        +   '<div class="theme-bar in" style="--d:4" role="group" aria-label="Summary card palette">'
        +     '<button class="theme-btn' + (summaryTheme === 0 ? ' on' : '') + '" type="button" data-theme="0"><i style="background:linear-gradient(135deg,#2b7fff,#34a853,#fbbc04,#ea4335)"></i><span>Antigravity</span></button>'
        +     '<button class="theme-btn' + (summaryTheme === 1 ? ' on' : '') + '" type="button" data-theme="1"><i style="background:#5a7599"></i><span>Obsidian</span></button>'
        +     '<button class="theme-btn' + (summaryTheme === 2 ? ' on' : '') + '" type="button" data-theme="2"><i style="background:#fbbc04"></i><span>Solar</span></button>'
        +     '<button class="theme-btn' + (summaryTheme === 3 ? ' on' : '') + '" type="button" data-theme="3"><i style="background:#8b6eff"></i><span>Violet</span></button>'
        +   '</div>'
        + '</div>'
    }
  ];
}

const VS = '#version 300 es\\nlayout(location=0) in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }';
const FS = \`#version 300 es
precision highp float;
uniform vec2 R; uniform float T, K, G; uniform int A, B, C;
out vec4 o;
const vec3 OBS=vec3(.031,.039,.059), NAVY=vec3(.051,.141,.440), AZUR=vec3(.169,.498,1.000);
const vec3 CYAN=vec3(.498,.725,1.000), TEAL=vec3(.235,.710,.635), GRN=vec3(.204,.698,.384);
const vec3 AMB=vec3(.984,.737,.055), COR=vec3(.918,.282,.224), ROSE=vec3(.722,.404,.604);
const vec3 VIO=vec3(.565,.388,.969), ICE=vec3(.957,.969,.988);
float h1(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+1.), f.x), f.y); }
vec2 flow(vec2 p, float t, float a, float k){
  for (int i = 1; i < 6; i++){ float f = float(i);
    p.x += a/f * sin(f*k*p.y + t + f*1.7);
    p.y += a/f * cos(f*k*p.x + t*.8 + f*2.3); }
  return p; }
float streak(float x, float e){ return pow(.5 + .5*sin(x), e); }

vec2 orgMove(float t, vec2 seed){
  return vec2(
    .09*sin(t*.71 + seed.x) + .05*cos(t*1.17 + seed.y*1.7) + .03*sin(t*1.83 + seed.x*2.3),
    .08*cos(t*.63 + seed.y) + .05*sin(t*1.09 - seed.x*1.5) + .03*cos(t*1.67 + seed.y*2.1)
  );
}
vec2 orgWarp(vec2 uv, float t){
  return uv + .052*vec2(
    sin(t*.85 + uv.y*2.6) + .5*cos(t*1.25 - uv.x*2.0),
    cos(t*.74 + uv.x*2.4) + .5*sin(t*1.15 + uv.y*2.1)
  );
}
// Signature Antigravity palette helper: ~60% Cobalt Blue body with luminous Green -> Amber -> Coral crown & Violet flank
vec3 agAura(vec2 p, vec2 anchor, vec2 scale, float t){
  vec2 sc = 1.0 / max(vec2(.08), scale);
  vec2 cB1 = anchor + scale * vec2(.00, .18) + orgMove(t, vec2(1.1, 2.3)) * .65;
  vec2 cB2 = anchor + scale * vec2(-.30, .10) + orgMove(t, vec2(3.7, 0.9)) * .55;
  vec2 cB3 = anchor + scale * vec2(.28, .12) + orgMove(t, vec2(5.2, 4.1)) * .55;
  vec2 cG  = anchor + scale * vec2(-.20, -.20) + orgMove(t, vec2(2.4, 5.7)) * .70;
  vec2 cY  = anchor + scale * vec2(.02, -.26) + orgMove(t, vec2(4.6, 1.8)) * .70;
  vec2 cR  = anchor + scale * vec2(.22, -.16) + orgMove(t, vec2(6.1, 3.2)) * .70;
  vec2 cV  = anchor + scale * vec2(.32, .08) + orgMove(t, vec2(0.8, 4.9)) * .55;
  float wB = max(exp(-dot((p-cB1)*sc*1.1,(p-cB1)*sc*1.1)), max(exp(-dot((p-cB2)*sc*1.4,(p-cB2)*sc*1.4)), exp(-dot((p-cB3)*sc*1.4,(p-cB3)*sc*1.4))));
  float wG = exp(-dot((p-cG)*sc*2.5,(p-cG)*sc*2.5));
  float wY = exp(-dot((p-cY)*sc*2.8,(p-cY)*sc*2.8));
  float wR = exp(-dot((p-cR)*sc*2.5,(p-cR)*sc*2.5));
  float wV = exp(-dot((p-cV)*sc*2.4,(p-cV)*sc*2.4));
  vec3 c = mix(NAVY*.92, AZUR, clamp(wB * 1.15, 0., .96));
  c = mix(c, VIO*.88, clamp(wV * .42, 0., .40));
  c = mix(c, mix(TEAL, GRN, .68), clamp(wG * .86, 0., .82));
  c = mix(c, AMB, clamp(wY * .90, 0., .86));
  c = mix(c, COR, clamp(wR * .86, 0., .82));
  return c;
}
// Focused single-hue liquid-silk aurora using organic motion for distinct per-card Antigravity spectrum chapters
vec3 monoAura(vec2 p, vec2 anchor, vec2 scale, float t, vec3 deepC, vec3 midC, vec3 hiC, vec3 rimC){
  vec2 sc = 1.0 / max(vec2(.08), scale);
  vec2 c1 = anchor + scale * vec2(.00, .12) + orgMove(t, vec2(1.4, 2.9)) * .68;
  vec2 c2 = anchor + scale * vec2(-.28, -.08) + orgMove(t, vec2(4.2, 1.3)) * .64;
  vec2 c3 = anchor + scale * vec2(.24, -.16) + orgMove(t, vec2(2.7, 5.1)) * .66;
  vec2 c4 = anchor + scale * vec2(.02, -.24) + orgMove(t, vec2(5.8, 3.6)) * .70;
  float w1 = max(exp(-dot((p-c1)*sc*1.1,(p-c1)*sc*1.1)), exp(-dot((p-c2)*sc*1.35,(p-c2)*sc*1.35)));
  float w2 = exp(-dot((p-c3)*sc*1.85,(p-c3)*sc*1.85));
  float w3 = exp(-dot((p-c4)*sc*2.65,(p-c4)*sc*2.65));
  vec3 c = mix(deepC, midC, clamp(w1 * 1.12, 0., .96));
  c = mix(c, hiC, clamp(w2 * .86, 0., .84));
  c = mix(c, rimC, clamp(w3 * .72, 0., .68));
  return c;
}

vec3 s0(vec2 q, vec2 uv, float t){
  bool wide = R.x > R.y;
  float asp = R.x / R.y, tm = t * .68;
  vec2 p = orgWarp(uv, tm);
  vec2 anc = wide ? vec2(.66, .34) : vec2(.50, .30);
  vec2 scl = wide ? vec2(.54 / max(.8, asp * .62), .48) : vec2(.78, .38);
  vec3 c = agAura(p, anc, scl, tm);
  float mask = wide ? smoothstep(.98, .32, uv.y*.86 + (1. - uv.x)*.66) : smoothstep(1.62, .78, q.y + (1. - q.x)*.42);
  return mix(OBS, c, mask); }
vec3 s1(vec2 q, vec2 uv, float t){
  bool wide = R.x > R.y;
  float asp = R.x / R.y, tm = t * .64;
  vec2 p = orgWarp(uv, tm + 7.2);
  vec2 anc = wide ? vec2(.68, .36) : vec2(.52, .26);
  vec2 scl = wide ? vec2(.52 / max(.8, asp * .62), .46) : vec2(.76, .34);
  vec3 c = monoAura(p, anc, scl, tm + 7.2, vec3(.024,.231,.169), GRN, TEAL*1.12, vec3(.66,.88,.39));
  float mask = wide ? smoothstep(.96, .30, uv.y*.88 + (1. - uv.x)*.60) : smoothstep(.80, .20, uv.y + (1. - uv.x)*.22);
  return mix(OBS, c, mask); }
vec3 s2(vec2 q, vec2 uv, float t){
  bool wide = R.x > R.y;
  float tm = t * .52;
  vec2 w = flow(wide ? uv * vec2(R.x / R.y, 1.) : q, tm*.55, .045, 2.0);
  float v = wide ? (uv.y + .04*sin(w.x*2.2 + w.y*1.6 + tm*.4)) : (w.y*.62 + w.x*.3);
  vec3 c = mix(ICE, mix(ICE, CYAN, .20), smoothstep(.18, .50, v));
  c = mix(c, OBS, wide ? smoothstep(.40, .58, v) : smoothstep(.42, .74, v));
  vec2 ce = wide ? vec2((.74 + .045*sin(tm*.75)) * R.x, (.48 + .04*cos(tm*.6)) * R.y) : vec2(.65 + .035*sin(tm*.75), .68 + .035*cos(tm*.6));
  float S = wide ? min(.46 * R.y, .28 * R.x) : 1.0;
  vec2 d = wide ? ((uv * R - ce) / S + .04*sin(w*3.)) : (w - ce);
  float ca = cos(tm*.28), sa = sin(tm*.28);
  vec2 dr = vec2(d.x*ca - d.y*sa, d.x*sa + d.y*ca);
  float r = length(d);
  vec3 oc = mix(NAVY, AZUR, smoothstep(.45, -.45, dr.y));
  oc = mix(oc, GRN*.95, smoothstep(-.02, -.38, dr.x) * smoothstep(.04, -.34, dr.y) * .80);
  oc = mix(oc, AMB, smoothstep(.14, -.38, dr.y) * (1. - smoothstep(-.05, .28, dr.x)*.45) * .84);
  oc = mix(oc, COR*.98, smoothstep(.10, -.32, dr.y) * smoothstep(.00, .35, dr.x) * .84);
  oc = mix(oc, VIO*.90, smoothstep(.08, .42, dr.x) * smoothstep(-.1, .35, dr.y) * .52);
  oc *= mix(1., .22, smoothstep(-.02, .42, d.y - d.x*.15));
  c = mix(c, oc, wide ? smoothstep(.88, .44, r) : smoothstep(.43, .2, r));
  c += ICE * .14 * smoothstep(wide ? .24 : .12, .0, length(d + vec2(wide ? .22 : .12, wide ? .24 : .14)));
  return c; }
vec3 s3(vec2 q, vec2 uv, float t){
  bool wide = R.x > R.y;
  float S = wide ? min(.82 * R.y, .46 * R.x) : 1.0;
  vec2 ce = wide ? vec2(.70 * R.x, .50 * R.y) : vec2(0.6019, 0.6111);
  vec2 d = wide ? (flow((uv * R - ce) / S, t*.48, .018, 3.6)) : (flow(q, t*.48, .016, 3.8) - ce);
  float r = length(d), a = atan(d.y, d.x), R0 = wide ? 0.22 : 0.2778;
  float n = .5 + .5*sin(a*3. + t*.65 + 1.3*sin(a*5. - t*.48)), m = .5 + .5*sin(a - 2.2 + t*.38);
  float I = r > R0 ? exp(-(r - R0) * ((wide ? 3.8 : 3.2) + 7.*n)) : exp(-(R0 - r) * 46.);
  I *= .35 + .65*m;
  vec3 c = mix(OBS, vec3(.22,.07,.04), smoothstep(.15, 1.5, wide ? uv.y : q.y)*.42);
  c = mix(c, vec3(.78,.24,.09), smoothstep(.05, .42, I));
  c = mix(c, COR, smoothstep(.24, .56, I) * .82);
  c = mix(c, vec3(1.0,.48,.14), smoothstep(.42, .72, I) * .86);
  c = mix(c, AMB, smoothstep(.60, .86, I));
  c = mix(c, ICE, smoothstep(.88, 1., I));
  return c; }
vec3 s4(vec2 q, vec2 uv, float t){
  bool wide = R.x > R.y;
  float asp = R.x / R.y, tm = t * .66;
  vec2 p = orgWarp(uv, tm + 14.5);
  vec2 anc = wide ? vec2(.72, .46) : vec2(.50, .30);
  vec2 scl = wide ? vec2(.52 / max(.8, asp * .62), .48) : vec2(.78, .38);
  vec3 c = monoAura(p, anc, scl, tm + 14.5, vec3(.23,.05,.10), COR*.95, vec3(1.0,.42,.29), ROSE*1.08);
  float lit = wide ? smoothstep(.06, .78, p.x) : smoothstep(.86, .20, uv.y);
  return mix(OBS, c, lit * .94); }
vec3 s5(vec2 q, vec2 uv, float t){
  bool wide = R.x > R.y;
  float asp = R.x / R.y, tm = t * .68;
  float S = wide ? min(.84 * R.y, .46 * R.x) : 1.0;
  vec2 orb = vec2(.03*sin(tm*.65), .03*cos(tm*.55));
  vec2 ce = wide ? vec2((.70 + orb.x) * R.x, (.50 + orb.y) * R.y) : vec2(.50 + orb.x, .58 + orb.y);
  vec2 d = wide ? ((uv * R - ce) / S) : (q - ce);
  float r = length(d);
  vec2 p = orgWarp(uv, tm + 21.3);
  vec2 anc = wide ? vec2(.70, .50) : vec2(.50, .33);
  vec2 scl = wide ? vec2(.44 / max(.8, asp * .62), .44) : vec2(.70, .32);
  vec3 c = monoAura(p, anc, scl, tm + 21.3, vec3(.12,.05,.30), VIO, vec3(.77,.44,.93), vec3(.65,.78,1.0));
  c = mix(c, mix(VIO, ICE, .48), exp(-r*(wide ? 11. : 13.)) * .68);
  float fall = wide ? smoothstep(.82, .18, r) : (smoothstep(.74, .2, r) * smoothstep(1.2, .78, q.y));
  return mix(OBS, c, fall); }
vec3 s6(vec2 q, vec2 uv, float t){
  bool wide = R.x > R.y;
  float asp = R.x / R.y, tm = t * .66;
  vec2 p = orgWarp(uv, tm + 3.8);
  vec2 anc = wide ? vec2(.54, .24) : vec2(.50, .21);
  vec2 scl = wide ? vec2(.62 / max(.8, asp * .62), .34) : vec2(.80, .30);
  vec3 c = C == 1 ? monoAura(p, anc, scl, tm + 3.8, vec3(.08,.11,.17), vec3(.19,.26,.40), CYAN*.82, ICE*.75)
       : C == 2 ? monoAura(p, anc, scl, tm + 3.8, vec3(.32,.11,.03), COR*.94, AMB, vec3(1.,.86,.45))
       : C == 3 ? monoAura(p, anc, scl, tm + 3.8, vec3(.12,.05,.30), VIO, ROSE*1.08, CYAN*.90)
       : agAura(p, anc, scl, tm + 3.8);
  float m = wide ? smoothstep(.46, .16, uv.y + .035*sin(p.x*3.0 + tm)) : smoothstep(.72, .42, q.y + .03*sin(p.x*3.0 + tm));
  return mix(OBS, c, m); }
vec3 s7(vec2 q, vec2 uv, float t){
  bool wide = R.x > R.y;
  float asp = R.x / R.y, tm = t * .64;
  vec2 p = orgWarp(uv, tm + 11.1);
  vec2 anc = wide ? vec2(.72, .48) : vec2(.52, .32);
  vec2 scl = wide ? vec2(.54 / max(.8, asp * .62), .48) : vec2(.78, .38);
  vec3 c = monoAura(p, anc, scl, tm + 11.1, NAVY, AZUR, CYAN, ICE*.82);
  float lit = wide ? smoothstep(.04, .75, p.x) : (.55 + .45*smoothstep(.95, .20, uv.y));
  return mix(OBS, c, lit * .90); }
vec3 scene(int i, vec2 q, vec2 uv, float t){
  if (i == 0) return s0(q, uv, t); if (i == 1) return s1(q, uv, t); if (i == 2) return s2(q, uv, t); if (i == 3) return s3(q, uv, t);
  if (i == 4) return s4(q, uv, t); if (i == 5) return s7(q, uv, t); if (i == 6) return s5(q, uv, t); return s6(q, uv, t); }
void main(){
  vec2 uv = gl_FragCoord.xy / R; uv.y = 1. - uv.y;
  vec2 q = vec2(uv.x, uv.y * R.y / R.x);
  vec3 c = K >= 1. ? scene(B, q, uv, T) : K <= 0. ? scene(A, q, uv, T) : mix(scene(A, q, uv, T), scene(B, q, uv, T), K);
  vec2 gp = gl_FragCoord.xy / max(1., R.x / 1080. * 1.7) + G * vec2(37.1, 17.3);
  float g = .62*vn(gp) + .38*h1(gl_FragCoord.xy + G*7.7);
  vec3 gc = vec3(g) + .35*(vec3(h1(gp + 3.1), h1(gp + 5.7), h1(gp + 9.2)) - .5);
  float l = dot(c, vec3(.3, .59, .11));
  c += (gc - .5) * (.03 + .05*l*(1. - l)*4.);
  o = vec4(clamp(c, 0., 1.), 1.); }\`;

${buildCanvasExportScript()}

// Ambient liquid-silk background shader (same fluid motion as landing page in cool charcoal-slate tones)
const bgCv = document.getElementById('bg-silk');
let bgGl = null, bgU = {}, bgLastDraw = 0;
try {
  bgGl = (bgCv && !SHOT && !/[?&]nogl/.test(location.search))
    ? bgCv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'default' })
    : null;
  if (bgGl) {
    const BG_FS = \`#version 300 es
precision highp float;
uniform vec2 R; uniform float T;
out vec4 o;
const vec3 OBS=vec3(.031,.039,.059), DEEP=vec3(.048,.082,.180), STEEL=vec3(.098,.168,.320);
const vec3 MIST=vec3(.190,.305,.520), SILVER=vec3(.620,.720,.880);
vec2 flow(vec2 p, float t, float a, float k){
  for (int i = 1; i < 6; i++){ float f = float(i);
    p.x += a/f * sin(f*k*p.y + t + f*1.7);
    p.y += a/f * cos(f*k*p.x + t*.8 + f*2.3); }
  return p; }
void main(){
  vec2 uv = gl_FragCoord.xy / R; uv.y = 1. - uv.y;
  float asp = R.x / R.y, tm = T * .24;
  vec2 p = uv + vec2(.04*sin(tm*.8 + uv.y*2.1), .035*cos(tm*.65 + uv.x*1.9));
  vec2 c1 = vec2(.70 + .08*sin(tm*.55), .32 + .06*cos(tm*.48));
  vec2 c2 = vec2(.30 + .07*cos(tm*.49), .72 + .06*sin(tm*.58));
  float w1 = exp(-dot((p - c1) * vec2(asp*1.6, 1.8), (p - c1) * vec2(asp*1.6, 1.8)));
  float w2 = exp(-dot((p - c2) * vec2(asp*1.8, 2.0), (p - c2) * vec2(asp*1.8, 2.0)));
  vec3 c = OBS;
  c = mix(c, DEEP, clamp(w1*.9 + w2*.7, 0., 1.));
  c = mix(c, STEEL, clamp(w1 * .72, 0., .72));
  c = mix(c, MIST, clamp(w1 * w1 * .48, 0., .45));
  c += SILVER * .08 * exp(-length(p - c1) * 2.8);
  o = vec4(c, 1.); }\`;
    const bsh = (type, src) => { const s = bgGl.createShader(type); bgGl.shaderSource(s, src); bgGl.compileShader(s);
      if (!bgGl.getShaderParameter(s, bgGl.COMPILE_STATUS)) throw new Error(bgGl.getShaderInfoLog(s)); return s; };
    const bpr = bgGl.createProgram(); bgGl.attachShader(bpr, bsh(bgGl.VERTEX_SHADER, VS)); bgGl.attachShader(bpr, bsh(bgGl.FRAGMENT_SHADER, BG_FS)); bgGl.linkProgram(bpr);
    if (!bgGl.getProgramParameter(bpr, bgGl.LINK_STATUS)) throw new Error(bgGl.getProgramInfoLog(bpr));
    bgGl.useProgram(bpr); bgGl.bindBuffer(bgGl.ARRAY_BUFFER, bgGl.createBuffer());
    bgGl.bufferData(bgGl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), bgGl.STATIC_DRAW);
    bgGl.enableVertexAttribArray(0); bgGl.vertexAttribPointer(0, 2, bgGl.FLOAT, false, 0, 0);
    bgU.R = bgGl.getUniformLocation(bpr, 'R'); bgU.T = bgGl.getUniformLocation(bpr, 'T');
  }
} catch { bgGl = null; }

const loadingWrap = document.getElementById('loading-wrap');
const emptyWrap = document.getElementById('empty-wrap');

function sizeBgSilk() {
  if (!bgGl || !bgCv) return;
  const w = Math.max(2, Math.min(540, Math.round(innerWidth * 0.45)));
  const h = Math.max(2, Math.round(w * innerHeight / Math.max(1, innerWidth)));
  if (bgCv.width !== w || bgCv.height !== h) { bgCv.width = w; bgCv.height = h; }
}

function drawBgSilk(now) {
  if (!bgGl || document.hidden || RM) return;
  const showingOverlay = (loadingWrap && !loadingWrap.hidden) || (emptyWrap && !emptyWrap.hidden);
  if (!showingOverlay && html.classList.contains('desktop-wide')) return;
  if (now - bgLastDraw < 15) return;
  bgLastDraw = now;
  bgGl.viewport(0, 0, bgCv.width, bgCv.height);
  bgGl.uniform2f(bgU.R, bgCv.width, bgCv.height);
  bgGl.uniform1f(bgU.T, 40 + now / 1000);
  bgGl.drawArrays(bgGl.TRIANGLES, 0, 3);
}
sizeBgSilk();
drawBgSilk(performance.now());

const cv = document.getElementById('gl');
let gl = null, U = {}, sA = 0, sB = 0, mixT0 = -1e9, dirty = true, lastDraw = 0;
try {
  gl = /[?&]nogl/.test(location.search) ? null : cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'default' });
  if (gl) {
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['R', 'T', 'K', 'G', 'A', 'B', 'C']) U[n] = gl.getUniformLocation(pr, n);
    cv.addEventListener('webglcontextlost', () => { gl = null; html.classList.add('nogl'); });
  }
} catch (e) { gl = null; }
html.classList.toggle('nogl', !gl);

function drawGl(now) {
  if (!gl || document.hidden) return;
  if (!dirty && (RM || now - lastDraw < 15)) return;
  lastDraw = now; dirty = false;
  paint(now, RM ? 1 : Math.min(1, (now - mixT0) / 1100));
}

function paint(now, k) {
  gl.viewport(0, 0, cv.width, cv.height);
  gl.uniform2f(U.R, cv.width, cv.height);
  gl.uniform1f(U.T, RM ? 40 : 40 + now / 1000);
  gl.uniform1f(U.G, 7);
  gl.uniform1i(U.A, sA); gl.uniform1i(U.B, sB); gl.uniform1i(U.C, summaryTheme); gl.uniform1f(U.K, k * k * (3 - 2 * k));
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

const grainTile = (() => {
  const n = 400, c = document.createElement('canvas'); c.width = c.height = n;
  const x = c.getContext('2d'), im = x.createImageData(n, n), d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    const w = Math.random() < .45;
    d[i] = d[i + 1] = d[i + 2] = w ? 255 : 0;
    d[i + 3] = Math.pow(Math.random(), 1.4) * (w ? 25 : 44);
  }
  x.putImageData(im, 0, 0);
  const grainEl = document.querySelector('.grain');
  if (grainEl) grainEl.style.backgroundImage = 'url(' + c.toDataURL() + ')';
  return c;
})();

const stage = document.getElementById('stage');
const deck = document.getElementById('deck');
const barsEl = document.getElementById('bars');
const folio = document.getElementById('folio');

let META = [], cards = [], fills = [];
const DUR = 7000;
let cur = -1, elapsed = 0, last = performance.now(), held = false, paused = RM, downAt = 0;
let recordingVideo = false;

function countUp(card) {
  if (RM || !card) return;
  card.querySelectorAll('.cnt').forEach(el => {
    const v = +el.dataset.v, f = el.dataset.f, isBig = f.startsWith('big') && unit(v)[0] > 1;
    const end = isBig ? bigN(v) : v, dp = isBig && end % 1 ? 1 : 0, suf = f === 'big' ? bigU(v) : '', t0 = performance.now();
    const step = now => {
      let p = Math.min(1, Math.max(0, (now - t0 - 250) / 1600)); p = 1 - Math.pow(1 - p, 4);
      if (p < 1 && card.classList.contains('on')) { el.textContent = isBig ? (end * p).toFixed(dp) + suf : nf(v * p); requestAnimationFrame(step); }
      else el.textContent = F[f](v);
    };
    requestAnimationFrame(step);
  });
}

function fitText() {
  document.querySelectorAll('.cnt').forEach(c => { c.textContent = F[c.dataset.f](+c.dataset.v); });
  document.querySelectorAll('.fit').forEach(e => {
    e.style.fontSize = '';
    let fs = parseFloat(getComputedStyle(e).fontSize);
    while (e.scrollWidth > e.clientWidth + 2 && fs > 18) { fs *= .96; e.style.fontSize = fs + 'px'; }
  });
}

function go(n) {
  if (!cards.length) return;
  n = Math.max(0, Math.min(cards.length - 1, n));
  if (n === cur) return;
  if (cur >= 0) { cards[cur].classList.remove('on'); cards[cur].setAttribute('aria-hidden', 'true'); }
  sA = cur < 0 ? n : cur; sB = n; mixT0 = cur < 0 ? -1e9 : performance.now(); dirty = true;
  cur = n; elapsed = 0;
  cards[cur].classList.add('on'); cards[cur].removeAttribute('aria-hidden');
  stage.classList.toggle('lt', !!META[cur].lt);
  folio.textContent = pad(cur + 1) + ' / ' + pad(cards.length);
  countUp(cards[cur]);
  updateSoundChord(cur);
  schedulePrewarm();
  if (APP_MODE !== 'desktop' && !location.hash.includes('d=')) {
    history.replaceState(null, '', location.pathname + location.search + '#' + (n + 1));
  }
}

function renderStory() {
  if (!DATA || !DATA.sourceStatus || !DATA.sourceStatus.dataFound) {
    stage.hidden = true;
    emptyWrap.hidden = false;
    document.getElementById('empty-title').textContent = 'No Antigravity activity found';
    document.getElementById('empty-desc').textContent = 'Checked ~/.gemini/antigravity. Choose your Antigravity data folder to generate your Wrapped.';
    return;
  }

  emptyWrap.hidden = true;
  stage.hidden = false;
  document.getElementById('mark').innerHTML = spark(26) + 'antigravity wrapped · ' + esc(DATA.year);

  META = buildCardsMeta(DATA);
  deck.innerHTML = META.map((c, k) =>
    '<section class="card ' + (c.cls || '') + '" style="--fb:' + c.fb + ';--fs:' + (c.fs || 'none') + '" aria-roledescription="slide" aria-label="' + (k + 1) + ' of ' + META.length + '" aria-hidden="true">' + c.html + '</section>'
  ).join('');
  cards = [...deck.children];
  barsEl.innerHTML = cards.map(() => '<i><b></b></i>').join('');
  fills = [...barsEl.querySelectorAll('b')];
  const hashNum = /^#([1-9])$/.test(location.hash) ? parseInt(location.hash.slice(1), 10) : 1;
  const targetIdx = cur >= 0 ? Math.min(cur, cards.length - 1) : (hashNum - 1);
  cur = -1;
  fit();
  fitText();
  go(targetIdx);
}

let forceMobileView = false;
function updateViewButton() {
  const bv = document.getElementById('btn-view');
  if (!bv) return;
  bv.setAttribute('aria-pressed', String(forceMobileView));
  const label = bv.querySelector('span');
  if (label) label.textContent = forceMobileView ? 'Full view' : 'Mobile view';
}

function fit() {
  sizeBgSilk();
  const isPortraitOrSmall = innerWidth < 768 || innerHeight > innerWidth * 1.15;
  const isDesktopWide = !isPortraitOrSmall && !SHOT && !forceMobileView;
  const phone = innerWidth < 700;
  const wasWide = html.classList.contains('desktop-wide');
  html.classList.toggle('phone', phone);
  html.classList.toggle('desktop-wide', isDesktopWide);
  updateViewButton();

  if (isDesktopWide) {
    stage.style.top = '';
    stage.style.transform = '';
    const w = Math.max(2, Math.min(760, Math.round(innerWidth * 0.65)));
    const h = Math.max(2, Math.round(w * innerHeight / Math.max(1, innerWidth)));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; dirty = true; }
    fitText();
    return;
  }

  if (SHOT) {
    const s = Math.min(innerWidth / 1080, innerHeight / 1920);
    stage.style.top = '';
    stage.style.transform = 'translate(-50%,-50%) scale(' + Math.max(0.15, s) + ')';
    const w = Math.max(2, Math.min(560, Math.round(1080 * s * Math.min(devicePixelRatio || 1, 1.2))));
    if (cv.width !== w || cv.height !== Math.round(w * 16 / 9)) { cv.width = w; cv.height = Math.round(w * 16 / 9); dirty = true; }
    if (wasWide !== isDesktopWide) fitText();
    return;
  }

  // Reserve clear top/bottom margins for < Back pill and floating dock in mobile & 9:16 preview views
  const topGap = APP_MODE === 'demo' ? (phone ? 58 : 64) : (phone ? 18 : 28);
  const botGap = phone ? 70 : 82;
  const sideGap = phone ? 14 : 48;
  const availW = Math.max(220, innerWidth - sideGap * 2);
  const availH = Math.max(320, innerHeight - topGap - botGap);
  const s = Math.min(availW / 1080, availH / 1920);
  stage.style.top = Math.round(topGap + availH / 2) + 'px';
  stage.style.transform = 'translate(-50%,-50%) scale(' + Math.max(0.15, s) + ')';
  const w = Math.max(2, Math.min(560, Math.round(1080 * s * Math.min(devicePixelRatio || 1, 1.2))));
  if (cv.width !== w || cv.height !== Math.round(w * 16 / 9)) { cv.width = w; cv.height = Math.round(w * 16 / 9); dirty = true; }
  if (wasWide !== isDesktopWide) fitText();
}

function tick(now) {
  const dt = Math.min(100, now - last); last = now;
  const quizBlocking = cards[cur] && cards[cur].classList.contains('quiz-locked');
  if (!recordingVideo && !paused && !held && !quizBlocking && !document.hidden && cards.length) {
    elapsed += dt;
    if (elapsed >= DUR) {
      if (cur < cards.length - 1) go(cur + 1);
      else elapsed = DUR;
    }
  }
  fills.forEach((f, k) => { f.style.transform = 'scaleX(' + (k < cur ? 1 : k > cur ? 0 : Math.min(1, elapsed / DUR)) + ')'; });
  drawBgSilk(now);
  drawGl(now);
  requestAnimationFrame(tick);
}

async function renderCardPngCanvas() {
  if (document.fonts && document.fonts.ready) {
    try { await document.fonts.ready; } catch {}
  }
  if (!gl) return drawWrappedCardToCanvas(DATA, cur, redactNames);
  const wasDesktopWide = html.classList.contains('desktop-wide');
  const card = cards[cur];
  const wasQuizLocked = card && card.classList.contains('quiz-locked');
  if (wasQuizLocked) card.classList.remove('quiz-locked');
  stage.classList.add('exporting-png');
  let freeze = null;
  if (wasDesktopWide) {
    // Freeze the current visual shader canvas over the viewport so temporarily collapsing to 1080x1920 doesn't visibly snap
    freeze = document.createElement('canvas');
    freeze.width = cv.width; freeze.height = cv.height;
    freeze.style.cssText = 'position:fixed;inset:0;width:100vw;height:100dvh;z-index:25;pointer-events:none;background:#080a0f;';
    try { freeze.getContext('2d').drawImage(cv, 0, 0); } catch {}
    document.body.appendChild(freeze);
    html.classList.remove('desktop-wide');
    stage.style.transform = 'translate(-50%,-50%) scale(1)';
    fitText();
  }
  try {
    const o = stage.getBoundingClientRect(), s = o.width / 1080;
    const X = r => (r.left - o.left) / s, Yy = r => (r.top - o.top) / s;
    card.getAnimations({ subtree: true }).forEach(a => a.finish());
    card.querySelectorAll('.cnt').forEach(c => { c.textContent = F[c.dataset.f](+c.dataset.v); });
    const out = document.createElement('canvas'); out.width = 1080; out.height = 1920;
    const x = out.getContext('2d'), w0 = cv.width, h0 = cv.height;
    cv.width = 1080; cv.height = 1920; sA = sB = cur; paint(performance.now(), 1); x.drawImage(cv, 0, 0);
    cv.width = w0; cv.height = h0; dirty = true;
    const font = cs => cs.fontStyle + ' ' + cs.fontWeight + ' expanded ' + cs.fontSize + ' ' + cs.fontFamily;
    const applyCanvasFont = (cs) => {
      x.font = font(cs);
      if ('fontStretch' in x) x.fontStretch = 'expanded';
    };
    const rg = document.createRange();
    for (const root of [document.getElementById('mark'), document.getElementById('site'), card]) {
      if (!root) continue;
      for (const e of root.querySelectorAll('*')) {
        if (e.closest('svg,.quiz-wrap,.theme-bar') || getComputedStyle(e).display === 'none') continue;
        const cs = getComputedStyle(e), r = e.getBoundingClientRect();
        for (const [side, y] of [['Top', Yy(r)], ['Bottom', (r.bottom - o.top) / s - 1]]) {
          const bw = parseFloat(cs['border' + side + 'Width']);
          if (bw) { x.fillStyle = cs['border' + side + 'Color']; x.fillRect(X(r), y, r.width / s, bw); }
        }
      }
      for (const svg of root.querySelectorAll('svg')) {
        if (svg.closest('.quiz-wrap,.theme-bar') || getComputedStyle(svg).display === 'none') continue;
        const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, k = r.width / s / vb.width;
        x.save(); x.translate(X(r), Yy(r)); x.scale(k, k); x.translate(-vb.x, -vb.y);
        for (const e of svg.querySelectorAll('rect,line,circle,path,text')) {
          const cs = getComputedStyle(e), a = n => +e.getAttribute(n);
          x.strokeStyle = /current/i.test(cs.stroke) ? cs.color : cs.stroke;
          x.lineWidth = parseFloat(cs.strokeWidth); x.lineCap = cs.strokeLinecap;
          if (e.tagName === 'text') {
            applyCanvasFont(cs); x.fillStyle = cs.fill; x.textBaseline = 'middle';
            x.textAlign = { start: 'left', middle: 'center', end: 'right' }[cs.textAnchor] || 'left';
            x.fillText(e.textContent, a('x'), a('y'));
          } else if (e.tagName === 'rect') {
            const rw = a('width'), rh = a('height'), rx = Math.min(a('rx') || 0, rw / 2, rh / 2);
            x.beginPath();
            if (typeof x.roundRect === 'function') x.roundRect(a('x'), a('y'), rw, rh, rx);
            else x.rect(a('x'), a('y'), rw, rh);
            if (cs.fill && cs.fill !== 'none') { x.fillStyle = /current/i.test(cs.fill) ? cs.color : cs.fill; x.fill(); }
            if (x.lineWidth && cs.stroke && cs.stroke !== 'none') x.stroke();
          } else if (e.tagName === 'path') {
            if (cs.fill && cs.fill !== 'none') { x.fillStyle = /current/i.test(cs.fill) ? cs.color : cs.fill; x.fill(new Path2D(e.getAttribute('d'))); }
            if (x.lineWidth && cs.stroke && cs.stroke !== 'none') x.stroke(new Path2D(e.getAttribute('d')));
          } else {
            x.beginPath();
            e.tagName === 'line' ? (x.moveTo(a('x1'), a('y1')), x.lineTo(a('x2'), a('y2'))) : x.arc(a('cx'), a('cy'), a('r'), 0, Math.PI * 2);
            if (cs.fill && cs.fill !== 'none') { x.fillStyle = /current/i.test(cs.fill) ? cs.color : cs.fill; x.fill(); }
            if (x.lineWidth && cs.stroke && cs.stroke !== 'none') x.stroke();
          }
        }
        x.restore();
      }
      x.textAlign = 'left'; x.textBaseline = 'alphabetic';
      const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n; (n = tw.nextNode());) {
        const p = n.parentElement; if (p.closest('svg,.sr,.quiz-wrap,.theme-bar') || getComputedStyle(p).display === 'none' || p.closest('.dial-wide')) continue;
        const cs = getComputedStyle(p); applyCanvasFont(cs); x.fillStyle = cs.color;
        const asc = x.measureText('H').fontBoundingBoxAscent, t = n.data;
        for (let i = 0; i < t.length; i++) {
          if (!t[i].trim()) continue;
          rg.setStart(n, i); rg.setEnd(n, i + 1);
          const r = rg.getBoundingClientRect();
          if (r.width) x.fillText(t[i], X(r), Yy(r) + asc);
        }
      }
    }
    x.scale(1.5, 1.5); x.fillStyle = x.createPattern(grainTile, 'repeat'); x.fillRect(0, 0, 720, 1280);
    return out;
  } finally {
    stage.classList.remove('exporting-png');
    if (wasQuizLocked && card) card.classList.add('quiz-locked');
    if (wasDesktopWide) {
      fit();
    }
    if (freeze && freeze.parentNode) freeze.remove();
  }
}

function canvasToPngFile(canvas, fileName) {
  const dataUrl = canvas.toDataURL('image/png');
  const b64 = dataUrl.slice('data:image/png;base64,'.length);
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new File([bytes], fileName, { type: 'image/png' });
}

let prewarmedShare = null;
let prewarmTimer = null;
function schedulePrewarm() {
  // Only pre-warm Share File on browsers with Web Share API, and wait until after card entrance animations settle cleanly
  if (APP_MODE === 'desktop' || !DATA || !cards.length || typeof navigator.share !== 'function') return;
  if (prewarmTimer) clearTimeout(prewarmTimer);
  const targetIdx = cur;
  const targetRedact = redactNames;
  prewarmTimer = setTimeout(() => {
    const run = async () => {
      if (cur !== targetIdx || redactNames !== targetRedact || !DATA || elapsed < 2200) return;
      try {
        const canvas = await renderCardPngCanvas();
        if (cur !== targetIdx || redactNames !== targetRedact) return;
        const fileName = 'antigravity-wrapped-' + DATA.year + '-' + pad(targetIdx + 1) + '.png';
        prewarmedShare = { key: targetIdx + ':' + targetRedact, file: canvasToPngFile(canvas, fileName) };
      } catch {}
    };
    if (typeof requestIdleCallback === 'function') requestIdleCallback(run, { timeout: 1200 });
    else run();
  }, 2400);
}

document.querySelector('.nav.prev')?.addEventListener('pointerdown', () => { if (recordingVideo) return; downAt = performance.now(); held = true; });
document.querySelector('.nav.next')?.addEventListener('pointerdown', () => { if (recordingVideo) return; downAt = performance.now(); held = true; });
addEventListener('pointerup', () => { held = false; });
document.querySelector('.nav.prev')?.addEventListener('click', () => { if (!recordingVideo && performance.now() - downAt < 450) go(cur - 1); });
document.querySelector('.nav.next')?.addEventListener('click', () => { if (!recordingVideo && performance.now() - downAt < 450) go(cur + 1); });

function pickVideoMimeType() {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'video/mp4;codecs=avc1.42E01E',
    'video/mp4;codecs=h264',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  for (const m of candidates) {
    try { if (MediaRecorder.isTypeSupported(m)) return m; } catch {}
  }
  return '';
}

function drawSvgElementToCtx(x, svg, X, Yy, s, applyCanvasFont, skipLines) {
  const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal;
  if (!r.width || !vb || !vb.width) return;
  const k = r.width / s / vb.width;
  x.save(); x.translate(X(r), Yy(r)); x.scale(k, k); x.translate(-vb.x, -vb.y);
  for (const e of svg.querySelectorAll('rect,line,circle,path,text')) {
    if (skipLines && e.tagName === 'line') continue;
    const cs = getComputedStyle(e), a = n => +e.getAttribute(n);
    x.strokeStyle = /current/i.test(cs.stroke) ? cs.color : cs.stroke;
    x.lineWidth = parseFloat(cs.strokeWidth); x.lineCap = cs.strokeLinecap;
    if (e.tagName === 'text') {
      applyCanvasFont(x, cs); x.fillStyle = cs.fill; x.textBaseline = 'middle';
      x.textAlign = { start: 'left', middle: 'center', end: 'right' }[cs.textAnchor] || 'left';
      x.fillText(e.textContent, a('x'), a('y'));
    } else if (e.tagName === 'rect') {
      const rw = a('width'), rh = a('height'), rx = Math.min(a('rx') || 0, rw / 2, rh / 2);
      x.beginPath();
      if (typeof x.roundRect === 'function') x.roundRect(a('x'), a('y'), rw, rh, rx);
      else x.rect(a('x'), a('y'), rw, rh);
      if (cs.fill && cs.fill !== 'none') { x.fillStyle = /current/i.test(cs.fill) ? cs.color : cs.fill; x.fill(); }
      if (x.lineWidth && cs.stroke && cs.stroke !== 'none') x.stroke();
    } else if (e.tagName === 'path') {
      if (cs.fill && cs.fill !== 'none') { x.fillStyle = /current/i.test(cs.fill) ? cs.color : cs.fill; x.fill(new Path2D(e.getAttribute('d'))); }
      if (x.lineWidth && cs.stroke && cs.stroke !== 'none') x.stroke(new Path2D(e.getAttribute('d')));
    } else {
      x.beginPath();
      e.tagName === 'line' ? (x.moveTo(a('x1'), a('y1')), x.lineTo(a('x2'), a('y2'))) : x.arc(a('cx'), a('cy'), a('r'), 0, Math.PI * 2);
      if (cs.fill && cs.fill !== 'none') { x.fillStyle = /current/i.test(cs.fill) ? cs.color : cs.fill; x.fill(); }
      if (x.lineWidth && cs.stroke && cs.stroke !== 'none') x.stroke();
    }
  }
  x.restore();
}

function captureAllCardLayers() {
  const wasDesktopWide = html.classList.contains('desktop-wide');
  const prevTop = stage.style.top;
  const prevTransform = stage.style.transform;
  const prevLt = stage.classList.contains('lt');
  const prevFolio = folio.textContent;
  const lockedCards = cards.filter(c => c.classList.contains('quiz-locked'));
  lockedCards.forEach(c => c.classList.remove('quiz-locked'));
  stage.classList.add('exporting-png');
  let freeze = null;

  if (wasDesktopWide) {
    freeze = document.createElement('canvas');
    freeze.width = cv.width; freeze.height = cv.height;
    freeze.style.cssText = 'position:fixed;inset:0;width:100vw;height:100dvh;z-index:25;pointer-events:none;background:#080a0f;';
    try { freeze.getContext('2d').drawImage(cv, 0, 0); } catch {}
    document.body.appendChild(freeze);
    html.classList.remove('desktop-wide');
  }
  stage.style.top = '';
  stage.style.transform = 'translate(-50%,-50%) scale(1)';
  fitText();

  const fontStr = cs => cs.fontStyle + ' ' + cs.fontWeight + ' expanded ' + cs.fontSize + ' ' + cs.fontFamily;
  const applyCanvasFont = (ctx, cs) => {
    ctx.font = fontStr(cs);
    if ('fontStretch' in ctx) ctx.fontStretch = 'expanded';
  };
  const makeLayer = () => {
    const c = document.createElement('canvas');
    c.width = 1080; c.height = 1920;
    return { canvas: c, ctx: c.getContext('2d') };
  };

  try {
    const o = stage.getBoundingClientRect(), s = o.width / 1080;
    const X = r => (r.left - o.left) / s, Yy = r => (r.top - o.top) / s;
    const rg = document.createRange();
    const layers = [];

    for (let k = 0; k < cards.length; k++) {
      const card = cards[k];
      const lt = !!META[k].lt;
      stage.classList.toggle('lt', lt);
      folio.textContent = pad(k + 1) + ' / ' + pad(cards.length);
      card.getAnimations({ subtree: true }).forEach(a => a.finish());
      card.querySelectorAll('.cnt').forEach(c => { c.textContent = F[c.dataset.f](+c.dataset.v); });

      const chrome = makeLayer();
      for (const root of [document.getElementById('mark'), document.getElementById('folio'), document.getElementById('site')]) {
        if (!root) continue;
        for (const svg of root.querySelectorAll('svg')) {
          if (getComputedStyle(svg).display === 'none') continue;
          drawSvgElementToCtx(chrome.ctx, svg, X, Yy, s, applyCanvasFont, false);
        }
        chrome.ctx.textAlign = 'left'; chrome.ctx.textBaseline = 'alphabetic';
        const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        for (let n; (n = tw.nextNode());) {
          const p = n.parentElement; if (!p || p.closest('svg,.sr')) continue;
          const cs = getComputedStyle(p); applyCanvasFont(chrome.ctx, cs); chrome.ctx.fillStyle = cs.color;
          const asc = chrome.ctx.measureText('H').fontBoundingBoxAscent, txt = n.data;
          for (let i = 0; i < txt.length; i++) {
            if (!txt[i].trim()) continue;
            rg.setStart(n, i); rg.setEnd(n, i + 1);
            const r = rg.getBoundingClientRect();
            if (r.width) chrome.ctx.fillText(txt[i], X(r), Yy(r) + asc);
          }
        }
      }

      const groupMap = new Map();
      const getGroup = (el) => {
        const inEl = el.closest('.in');
        const rise = Boolean(inEl);
        const d = inEl ? (parseFloat(inEl.style.getPropertyValue('--d')) || 0) : 0;
        const key = rise ? 'in:' + d : 'static';
        if (!groupMap.has(key)) {
          const l = makeLayer();
          groupMap.set(key, { rise, delayMs: rise ? d * 120 + 250 : 0, canvas: l.canvas, ctx: l.ctx });
        }
        return groupMap.get(key);
      };

      for (const e of card.querySelectorAll('*')) {
        if (e.closest('svg,.quiz-wrap,.theme-bar') || getComputedStyle(e).display === 'none') continue;
        const cs = getComputedStyle(e), r = e.getBoundingClientRect();
        const grp = getGroup(e);
        for (const [side, y] of [['Top', Yy(r)], ['Bottom', (r.bottom - o.top) / s - 1]]) {
          const bw = parseFloat(cs['border' + side + 'Width']);
          if (bw) { grp.ctx.fillStyle = cs['border' + side + 'Color']; grp.ctx.fillRect(X(r), y, r.width / s, bw); }
        }
      }

      let dial = null;
      let aura = null;
      for (const svg of card.querySelectorAll('svg')) {
        if (svg.closest('.quiz-wrap,.theme-bar') || getComputedStyle(svg).display === 'none' || svg.classList.contains('dial-wide')) continue;
        if (svg.classList.contains('dial-portrait')) {
          const dialLayer = makeLayer();
          drawSvgElementToCtx(dialLayer.ctx, svg, X, Yy, s, applyCanvasFont, true);
          const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, ks = r.width / s / vb.width;
          const ox = X(r), oy = Yy(r);
          const lines = [];
          for (const ln of svg.querySelectorAll('line')) {
            const cs = getComputedStyle(ln);
            const hIdx = parseFloat(ln.style.getPropertyValue('--h')) || 0;
            lines.push({
              x1: ox + (+ln.getAttribute('x1') - vb.x) * ks,
              y1: oy + (+ln.getAttribute('y1') - vb.y) * ks,
              x2: ox + (+ln.getAttribute('x2') - vb.x) * ks,
              y2: oy + (+ln.getAttribute('y2') - vb.y) * ks,
              stroke: /current/i.test(cs.stroke) ? cs.color : cs.stroke,
              lineWidth: parseFloat(cs.strokeWidth) * ks,
              delayMs: hIdx * 40 + 300,
            });
          }
          dial = { staticCanvas: dialLayer.canvas, lines };
        } else if (svg.classList.contains('aura-emblem')) {
          const ac = document.createElement('canvas');
          ac.width = 540; ac.height = 540;
          const ax = ac.getContext('2d');
          const r = svg.getBoundingClientRect();
          const cx = X(r) + r.width / s / 2, cy = Yy(r) + r.height / s / 2;
          const vb = svg.viewBox.baseVal;
          const ks = 540 / vb.width;
          ax.save(); ax.scale(ks, ks); ax.translate(-vb.x, -vb.y);
          for (const e of svg.querySelectorAll('line,circle,path,text')) {
            const cs = getComputedStyle(e), a = n => +e.getAttribute(n);
            ax.strokeStyle = /current/i.test(cs.stroke) ? cs.color : cs.stroke;
            ax.lineWidth = parseFloat(cs.strokeWidth); ax.lineCap = cs.strokeLinecap;
            if (e.tagName === 'path') {
              if (cs.fill && cs.fill !== 'none') { ax.fillStyle = /current/i.test(cs.fill) ? cs.color : cs.fill; ax.fill(new Path2D(e.getAttribute('d'))); }
              if (ax.lineWidth && cs.stroke && cs.stroke !== 'none') ax.stroke(new Path2D(e.getAttribute('d')));
            } else {
              ax.beginPath();
              e.tagName === 'line' ? (ax.moveTo(a('x1'), a('y1')), ax.lineTo(a('x2'), a('y2'))) : ax.arc(a('cx'), a('cy'), a('r'), 0, Math.PI * 2);
              if (cs.fill && cs.fill !== 'none') { ax.fillStyle = /current/i.test(cs.fill) ? cs.color : cs.fill; ax.fill(); }
              if (ax.lineWidth && cs.stroke && cs.stroke !== 'none') ax.stroke();
            }
          }
          ax.restore();
          aura = { canvas: ac, cx, cy };
        } else {
          const grp = getGroup(svg);
          drawSvgElementToCtx(grp.ctx, svg, X, Yy, s, applyCanvasFont, false);
        }
      }

      const counters = [];
      for (const el of card.querySelectorAll('.cnt')) {
        if (el.closest('.quiz-wrap,.theme-bar') || getComputedStyle(el).display === 'none') continue;
        const cs = getComputedStyle(el), r = el.getBoundingClientRect();
        const grp = getGroup(el);
        const tmpCtx = grp.ctx;
        applyCanvasFont(tmpCtx, cs);
        const asc = tmpCtx.measureText('H').fontBoundingBoxAscent;
        const alignRight = Boolean(el.closest('.rows b') && el.parentElement && el.parentElement.childNodes.length === 1);
        counters.push({
          x: alignRight ? X(r) + r.width / s : X(r),
          y: Yy(r) + asc,
          alignRight,
          font: fontStr(cs),
          color: cs.color,
          v: +el.dataset.v,
          f: el.dataset.f,
          rise: grp.rise,
          delayMs: grp.delayMs,
        });
      }

      const tw = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
      for (let n; (n = tw.nextNode());) {
        const p = n.parentElement;
        if (!p || p.closest('svg,.sr,.cnt,.dial-wide,.quiz-wrap,.theme-bar') || getComputedStyle(p).display === 'none') continue;
        const grp = getGroup(p);
        const cs = getComputedStyle(p);
        grp.ctx.textAlign = 'left'; grp.ctx.textBaseline = 'alphabetic';
        applyCanvasFont(grp.ctx, cs); grp.ctx.fillStyle = cs.color;
        const asc = grp.ctx.measureText('H').fontBoundingBoxAscent, txt = n.data;
        for (let i = 0; i < txt.length; i++) {
          if (!txt[i].trim()) continue;
          rg.setStart(n, i); rg.setEnd(n, i + 1);
          const r = rg.getBoundingClientRect();
          if (r.width) grp.ctx.fillText(txt[i], X(r), Yy(r) + asc);
        }
      }

      layers.push({
        lt,
        chrome: chrome.canvas,
        groups: [...groupMap.values()].map(g => ({ rise: g.rise, delayMs: g.delayMs, canvas: g.canvas })),
        counters,
        dial,
        aura,
      });
    }
    return layers;
  } finally {
    stage.classList.remove('exporting-png');
    lockedCards.forEach(c => c.classList.add('quiz-locked'));
    stage.classList.toggle('lt', prevLt);
    folio.textContent = prevFolio;
    stage.style.top = prevTop;
    stage.style.transform = prevTransform;
    if (wasDesktopWide) {
      html.classList.add('desktop-wide');
    }
    fit();
    if (freeze && freeze.parentNode) freeze.remove();
  }
}

let cancelRecFn = null;
document.getElementById('btn-rec-cancel')?.addEventListener('click', () => {
  if (cancelRecFn) cancelRecFn();
});

function buildMp4FromAvcChunks(chunks, width, height, fps, avcCBytes) {
  const timescale = fps * 1000;
  const sampleDelta = 1000;
  const totalDuration = chunks.length * sampleDelta;
  const u32 = n => new Uint8Array([(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]);
  const u16 = n => new Uint8Array([(n >>> 8) & 255, n & 255]);
  const str = s => Uint8Array.from(s, c => c.charCodeAt(0));
  const concat = (...arrs) => {
    let len = 0;
    for (const a of arrs) len += a.byteLength;
    const out = new Uint8Array(len);
    let off = 0;
    for (const a of arrs) { out.set(a, off); off += a.byteLength; }
    return out;
  };
  const box = (type, ...parts) => {
    const body = concat(...parts);
    return concat(u32(body.byteLength + 8), str(type), body);
  };
  const fullBox = (type, ver, flags, ...parts) =>
    box(type, new Uint8Array([ver, (flags >>> 16) & 255, (flags >>> 8) & 255, flags & 255]), ...parts);

  const ftyp = box('ftyp', str('isom'), u32(512), str('isom'), str('iso2'), str('avc1'), str('mp41'));

  let mdatSize = 0;
  const keyIndices = [];
  const sampleSizes = new Uint8Array(chunks.length * 4);
  const sdv = new DataView(sampleSizes.buffer);
  for (let i = 0; i < chunks.length; i++) {
    const sz = chunks[i].data.byteLength;
    mdatSize += sz;
    sdv.setUint32(i * 4, sz, false);
    if (chunks[i].isKey) keyIndices.push(i + 1);
  }

  const mdatPayload = new Uint8Array(mdatSize);
  let mOff = 0;
  for (let i = 0; i < chunks.length; i++) {
    mdatPayload.set(chunks[i].data, mOff);
    mOff += chunks[i].data.byteLength;
  }
  const mdat = concat(u32(mdatSize + 8), str('mdat'), mdatPayload);

  const matrix = concat(
    u32(0x00010000), u32(0), u32(0),
    u32(0), u32(0x00010000), u32(0),
    u32(0), u32(0), u32(0x40000000)
  );
  const mvhd = fullBox('mvhd', 0, 0,
    u32(0), u32(0), u32(timescale), u32(totalDuration),
    u32(0x00010000), u16(0x0100), new Uint8Array(10),
    matrix, new Uint8Array(24), u32(2)
  );
  const tkhd = fullBox('tkhd', 0, 3,
    u32(0), u32(0), u32(1), u32(0), u32(totalDuration),
    new Uint8Array(8), u16(0), u16(0), u16(0), u16(0),
    matrix, u32(width << 16), u32(height << 16)
  );
  const mdhd = fullBox('mdhd', 0, 0,
    u32(0), u32(0), u32(timescale), u32(totalDuration), u16(0x55c4), u16(0)
  );
  const hdlr = fullBox('hdlr', 0, 0, u32(0), str('vide'), new Uint8Array(12), str('VideoHandler\0'));
  const vmhd = fullBox('vmhd', 0, 1, new Uint8Array(8));
  const dref = fullBox('dref', 0, 0, u32(1), fullBox('url ', 0, 1));
  const dinf = box('dinf', dref);

  const avcC = box('avcC', avcCBytes);
  const avc1 = box('avc1',
    new Uint8Array(6), u16(1), new Uint8Array(16),
    u16(width), u16(height),
    u32(0x00480000), u32(0x00480000), u32(0), u16(1),
    new Uint8Array(32), u16(0x0018), u16(0xffff),
    avcC
  );
  const stsd = fullBox('stsd', 0, 0, u32(1), avc1);
  const stts = fullBox('stts', 0, 0, u32(1), u32(chunks.length), u32(sampleDelta));
  const stssEntries = new Uint8Array(keyIndices.length * 4);
  const kdv = new DataView(stssEntries.buffer);
  for (let i = 0; i < keyIndices.length; i++) kdv.setUint32(i * 4, keyIndices[i], false);
  const stss = fullBox('stss', 0, 0, u32(keyIndices.length), stssEntries);
  const stsc = fullBox('stsc', 0, 0, u32(1), u32(1), u32(chunks.length), u32(1));
  const stsz = fullBox('stsz', 0, 0, u32(0), u32(chunks.length), sampleSizes);
  const stco = fullBox('stco', 0, 0, u32(1), u32(ftyp.byteLength + 8));

  const stbl = box('stbl', stsd, stts, stss, stsc, stsz, stco);
  const minf = box('minf', vmhd, dinf, stbl);
  const mdia = box('mdia', mdhd, hdlr, minf);
  const trak = box('trak', tkhd, mdia);
  const moov = box('moov', mvhd, trak);

  return new Blob([ftyp, mdat, moov], { type: 'video/mp4' });
}

function buildWebmFromChunks(chunks, width, height, durationMs, codecId) {
  const vint = (val) => {
    if (val < 0x7f) return new Uint8Array([0x80 | val]);
    if (val < 0x3fff) return new Uint8Array([0x40 | (val >> 8), val & 255]);
    if (val < 0x1fffff) return new Uint8Array([0x20 | (val >> 16), (val >> 8) & 255, val & 255]);
    return new Uint8Array([0x10 | ((val >>> 24) & 0x0f), (val >>> 16) & 255, (val >>> 8) & 255, val & 255]);
  };
  const uintBytes = (n) => {
    if (n === 0) return new Uint8Array([0]);
    const b = [];
    let v = n;
    while (v > 0) { b.unshift(v & 255); v = Math.floor(v / 256); }
    return new Uint8Array(b);
  };
  const float64 = (n) => {
    const b = new Uint8Array(8);
    new DataView(b.buffer).setFloat64(0, n, false);
    return b;
  };
  const concat = (...arrs) => {
    let len = 0;
    for (const a of arrs) len += a.byteLength;
    const out = new Uint8Array(len);
    let off = 0;
    for (const a of arrs) { out.set(a, off); off += a.byteLength; }
    return out;
  };
  const el = (idBytes, payload) => concat(new Uint8Array(idBytes), vint(payload.byteLength), payload);
  const str = s => Uint8Array.from(s, c => c.charCodeAt(0));

  const ebml = el([0x1a, 0x45, 0xdf, 0xa3], concat(
    el([0x42, 0x86], uintBytes(1)),
    el([0x42, 0xf7], uintBytes(1)),
    el([0x42, 0xf2], uintBytes(4)),
    el([0x42, 0xf3], uintBytes(8)),
    el([0x42, 0x82], str('webm')),
    el([0x42, 0x87], uintBytes(4)),
    el([0x42, 0x85], uintBytes(2))
  ));
  const info = el([0x15, 0x49, 0xa9, 0x66], concat(
    el([0x2a, 0xd7, 0xb1], uintBytes(1000000)),
    el([0x44, 0x89], float64(durationMs)),
    el([0x4d, 0x80], str('AntigravityWrapped')),
    el([0x57, 0x41], str('AntigravityWrapped'))
  ));
  const videoEl = el([0xe0], concat(
    el([0xb0], uintBytes(width)),
    el([0xba], uintBytes(height))
  ));
  const trackEntry = el([0xae], concat(
    el([0xd7], uintBytes(1)),
    el([0x73, 0xc5], uintBytes(1)),
    el([0x83], uintBytes(1)),
    el([0x86], str(codecId)),
    videoEl
  ));
  const tracks = el([0x16, 0x54, 0xae, 0x6b], trackEntry);

  const clusters = [];
  let clusterTime = 0;
  let blocks = [];
  const flushCluster = () => {
    if (!blocks.length) return;
    clusters.push(el([0x1f, 0x43, 0xb6, 0x75], concat(el([0xe7], uintBytes(clusterTime)), ...blocks)));
    blocks = [];
  };
  for (const ch of chunks) {
    const tMs = Math.round(ch.timestamp / 1000);
    if ((ch.isKey && blocks.length) || tMs - clusterTime > 30000) {
      flushCluster();
      clusterTime = tMs;
    }
    if (!blocks.length) clusterTime = tMs;
    const rel = tMs - clusterTime;
    const hdr = new Uint8Array([0x81, (rel >> 8) & 255, rel & 255, ch.isKey ? 0x80 : 0x00]);
    blocks.push(el([0xa3], concat(hdr, ch.data)));
  }
  flushCluster();

  const segBody = concat(info, tracks, ...clusters);
  const seg = concat(new Uint8Array([0x18, 0x53, 0x80, 0x67]), new Uint8Array([0x01, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff]), segBody);
  return new Blob([ebml, seg], { type: 'video/webm' });
}

function createOffscreenGlRenderer() {
  try {
    const oc = document.createElement('canvas');
    oc.width = 1080; oc.height = 1920;
    const ogl = oc.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!ogl) return null;
    const sh = (type, src) => {
      const s = ogl.createShader(type); ogl.shaderSource(s, src); ogl.compileShader(s);
      if (!ogl.getShaderParameter(s, ogl.COMPILE_STATUS)) throw new Error(ogl.getShaderInfoLog(s));
      return s;
    };
    const pr = ogl.createProgram();
    ogl.attachShader(pr, sh(ogl.VERTEX_SHADER, VS));
    ogl.attachShader(pr, sh(ogl.FRAGMENT_SHADER, FS));
    ogl.linkProgram(pr);
    if (!ogl.getProgramParameter(pr, ogl.LINK_STATUS)) throw new Error(ogl.getProgramInfoLog(pr));
    ogl.useProgram(pr);
    ogl.bindBuffer(ogl.ARRAY_BUFFER, ogl.createBuffer());
    ogl.bufferData(ogl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), ogl.STATIC_DRAW);
    ogl.enableVertexAttribArray(0);
    ogl.vertexAttribPointer(0, 2, ogl.FLOAT, false, 0, 0);
    const u = {};
    for (const n of ['R', 'T', 'K', 'G', 'A', 'B', 'C']) u[n] = ogl.getUniformLocation(pr, n);
    return {
      canvas: oc,
      paint(simMs, a, b, k) {
        ogl.viewport(0, 0, 1080, 1920);
        ogl.uniform2f(u.R, 1080, 1920);
        ogl.uniform1f(u.T, 40 + simMs / 1000);
        ogl.uniform1f(u.G, 7);
        ogl.uniform1i(u.A, a);
        ogl.uniform1i(u.B, b);
        if (u.C) ogl.uniform1i(u.C, summaryTheme);
        ogl.uniform1f(u.K, k * k * (3 - 2 * k));
        ogl.drawArrays(ogl.TRIANGLES, 0, 3);
      },
      destroy() {
        try { ogl.getExtension('WEBGL_lose_context')?.loseContext(); } catch {}
      },
    };
  } catch {
    return null;
  }
}

async function pickWebCodecsConfig(width, height, fps) {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') return null;
  const tries = [
    { container: 'mp4', codecId: 'avc1', config: { codec: 'avc1.42E02a', width, height, bitrate: 8_000_000, framerate: fps, avc: { format: 'avc' } } },
    { container: 'mp4', codecId: 'avc1', config: { codec: 'avc1.42002a', width, height, bitrate: 8_000_000, framerate: fps, avc: { format: 'avc' } } },
    { container: 'mp4', codecId: 'avc1', config: { codec: 'avc1.4d002a', width, height, bitrate: 8_000_000, framerate: fps, avc: { format: 'avc' } } },
    { container: 'webm', codecId: 'V_VP9', config: { codec: 'vp09.00.41.08', width, height, bitrate: 8_000_000, framerate: fps } },
    { container: 'webm', codecId: 'V_VP8', config: { codec: 'vp8', width, height, bitrate: 8_000_000, framerate: fps } },
  ];
  for (const t of tries) {
    try {
      const res = await VideoEncoder.isConfigSupported(t.config);
      if (res && res.supported) return t;
    } catch {}
  }
  return null;
}

async function exportRecapVideo() {
  if (!DATA || !cards.length || recordingVideo) return;

  const recPill = document.getElementById('rec-pill');
  const recStatus = document.getElementById('rec-status');
  const fps = 30;
  const wcChoice = await pickWebCodecsConfig(1080, 1920, fps);
  const fallbackMime = wcChoice ? '' : pickVideoMimeType();

  if (!wcChoice && (!fallbackMime || typeof HTMLCanvasElement.prototype.captureStream !== 'function')) {
    showToast('Video export is not supported in this browser');
    return;
  }

  recordingVideo = true;
  html.classList.add('recording');
  if (recPill) recPill.hidden = false;
  if (recStatus) recStatus.textContent = 'Preparing video…';

  let cancelled = false;
  let offGl = null;
  let encoder = null;
  let stream = null;
  let recorder = null;

  try {
    if (document.fonts && document.fonts.ready) {
      try { await document.fonts.ready; } catch {}
    }

    const layers = captureAllCardLayers();
    offGl = gl ? createOffscreenGlRenderer() : null;
    const recCanvas = document.createElement('canvas');
    recCanvas.width = 1080;
    recCanvas.height = 1920;
    const rx = recCanvas.getContext('2d');
    const grainPat = rx.createPattern(grainTile, 'repeat');

    const totalCards = layers.length;
    const totalDur = totalCards * DUR;

    const drawCardOverlay = (layer, cardElapsed, alpha, totalSec, settled) => {
      if (alpha <= 0.001) return;
      if (layer.dial) {
        rx.save();
        rx.globalAlpha = alpha;
        rx.drawImage(layer.dial.staticCanvas, 0, 0);
        for (const ln of layer.dial.lines) {
          const lp = settled ? 1 : Math.min(1, Math.max(0, (cardElapsed - ln.delayMs) / 600));
          if (lp <= 0) continue;
          rx.globalAlpha = alpha * lp;
          rx.strokeStyle = ln.stroke;
          rx.lineWidth = ln.lineWidth;
          rx.beginPath();
          rx.moveTo(ln.x1, ln.y1);
          rx.lineTo(ln.x2, ln.y2);
          rx.stroke();
        }
        rx.restore();
      }
      if (layer.aura) {
        rx.save();
        rx.globalAlpha = alpha;
        rx.translate(layer.aura.cx, layer.aura.cy);
        rx.rotate((totalSec / 42) * Math.PI * 2);
        rx.drawImage(layer.aura.canvas, -270, -270);
        rx.restore();
      }
      for (const g of layer.groups) {
        let ga = alpha, dy = 0;
        if (g.rise && !settled) {
          const p = Math.min(1, Math.max(0, (cardElapsed - g.delayMs) / 1000));
          const e = 1 - Math.pow(1 - p, 3);
          ga = alpha * e;
          dy = 28 * (1 - e);
        }
        if (ga <= 0.001) continue;
        rx.save();
        rx.globalAlpha = ga;
        rx.drawImage(g.canvas, 0, dy);
        rx.restore();
      }
      for (const cn of layer.counters) {
        let ca = alpha, dy = 0;
        if (cn.rise && !settled) {
          const p = Math.min(1, Math.max(0, (cardElapsed - cn.delayMs) / 1000));
          const e = 1 - Math.pow(1 - p, 3);
          ca = alpha * e;
          dy = 28 * (1 - e);
        }
        if (ca <= 0.001) continue;
        let text;
        if (settled) {
          text = F[cn.f](cn.v);
        } else {
          const isBig = cn.f.startsWith('big') && unit(cn.v)[0] > 1;
          const end = isBig ? bigN(cn.v) : cn.v, dp = isBig && end % 1 ? 1 : 0, suf = cn.f === 'big' ? bigU(cn.v) : '';
          const cp = Math.min(1, Math.max(0, (cardElapsed - 250) / 1600));
          const ce = 1 - Math.pow(1 - cp, 4);
          text = cp < 1 ? (isBig ? (end * ce).toFixed(dp) + suf : nf(cn.v * ce)) : F[cn.f](cn.v);
        }
        rx.save();
        rx.globalAlpha = ca;
        rx.font = cn.font;
        if ('fontStretch' in rx) rx.fontStretch = 'expanded';
        rx.fillStyle = cn.color;
        rx.textAlign = cn.alignRight ? 'right' : 'left';
        rx.textBaseline = 'alphabetic';
        rx.fillText(text, cn.x, cn.y + dy);
        rx.restore();
      }
    };

    const drawFrame = (elapsedTotal) => {
      const clamped = Math.min(totalDur - 1, Math.max(0, elapsedTotal));
      const idx = Math.min(totalCards - 1, Math.floor(clamped / DUR));
      const cardElapsed = clamped - idx * DUR;
      const prevIdx = idx > 0 ? idx - 1 : 0;
      const totalSec = clamped / 1000;

      if (offGl) {
        const k = idx === 0 ? 1 : Math.min(1, cardElapsed / 1100);
        offGl.paint(clamped, prevIdx, idx, k);
        rx.drawImage(offGl.canvas, 0, 0);
      } else {
        rx.drawImage(drawWrappedCardToCanvas(DATA, idx, redactNames), 0, 0);
      }

      if (idx > 0 && cardElapsed < 240) {
        drawCardOverlay(layers[prevIdx], DUR, 1 - cardElapsed / 240, totalSec, true);
      }
      const cardAlpha = idx === 0 ? 1 : Math.min(1, Math.max(0, (cardElapsed - 40) / 280));
      drawCardOverlay(layers[idx], cardElapsed, cardAlpha, totalSec, false);

      const lt = layers[idx].lt;
      const barGap = 8;
      const barW = (1080 - 168 - barGap * (totalCards - 1)) / totalCards;
      for (let i = 0; i < totalCards; i++) {
        const bx = 84 + i * (barW + barGap);
        rx.fillStyle = lt ? 'rgba(10, 15, 28, 0.24)' : 'rgba(242, 247, 255, 0.28)';
        rx.fillRect(bx, 44, barW, 3);
        const frac = i < idx ? 1 : i > idx ? 0 : Math.min(1, cardElapsed / DUR);
        if (frac > 0) {
          rx.fillStyle = lt ? '#0f121a' : '#f5f8fd';
          rx.fillRect(bx, 44, barW * frac, 3);
        }
      }

      rx.drawImage(layers[idx].chrome, 0, 0);

      rx.save();
      rx.scale(1.5, 1.5);
      rx.fillStyle = grainPat;
      rx.fillRect(0, 0, 720, 1280);
      rx.restore();

      return idx;
    };

    let blob = null;
    let outMime = '';

    if (wcChoice) {
      const totalFrames = Math.round((totalDur / 1000) * fps);
      const frameDurUs = Math.round(1_000_000 / fps);
      const encodedChunks = [];
      let avcCBytes = null;
      let encodeErr = null;

      encoder = new VideoEncoder({
        output: (chunk, meta) => {
          if (meta && meta.decoderConfig && meta.decoderConfig.description && !avcCBytes) {
            const desc = meta.decoderConfig.description;
            avcCBytes = desc instanceof ArrayBuffer ? new Uint8Array(desc) : new Uint8Array(desc.buffer, desc.byteOffset, desc.byteLength);
          }
          const data = new Uint8Array(chunk.byteLength);
          chunk.copyTo(data);
          encodedChunks.push({ data, isKey: chunk.type === 'key', timestamp: chunk.timestamp });
        },
        error: (e) => { encodeErr = e; },
      });
      encoder.configure(wcChoice.config);

      cancelRecFn = () => {
        cancelled = true;
      };

      for (let f = 0; f < totalFrames; f++) {
        if (cancelled || encodeErr) break;
        const simMs = (f / fps) * 1000;
        const idx = drawFrame(simMs);
        const vf = new VideoFrame(recCanvas, { timestamp: f * frameDurUs, duration: frameDurUs });
        encoder.encode(vf, { keyFrame: f % (fps * 2) === 0 });
        vf.close();

        if (f % 4 === 0) {
          if (recStatus) {
            const pctDone = Math.min(99, Math.round((f / totalFrames) * 100));
            recStatus.textContent = 'Rendering video · Card ' + (idx + 1) + '/' + totalCards + ' · ' + pctDone + '%';
          }
          while (encoder.encodeQueueSize > 8 && !cancelled && !encodeErr) {
            await new Promise(r => setTimeout(r, 4));
          }
          await new Promise(r => setTimeout(r, 0));
        }
      }

      if (cancelled) {
        try { encoder.close(); } catch {}
        showToast('Video render cancelled');
        return;
      }
      if (encodeErr) throw encodeErr;

      if (recStatus) recStatus.textContent = 'Finalizing video…';
      await encoder.flush();
      encoder.close();
      encoder = null;

      if (wcChoice.container === 'mp4' && avcCBytes) {
        blob = buildMp4FromAvcChunks(encodedChunks, 1080, 1920, fps, avcCBytes);
        outMime = 'video/mp4';
      } else {
        blob = buildWebmFromChunks(encodedChunks, 1080, 1920, totalDur, wcChoice.codecId);
        outMime = 'video/webm';
      }
    } else {
      drawFrame(0);
      stream = recCanvas.captureStream(fps);
      const chunks = [];
      recorder = new MediaRecorder(stream, { mimeType: fallbackMime, videoBitsPerSecond: 8_000_000 });
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };
      const stoppedPromise = new Promise((resolve) => { recorder.onstop = resolve; });
      cancelRecFn = () => {
        cancelled = true;
        try { if (recorder && recorder.state !== 'inactive') recorder.stop(); } catch {}
      };
      recorder.start(250);
      const recStart = performance.now();
      let lastFrameAt = -1e9;
      await new Promise((resolve) => {
        const step = (now) => {
          if (cancelled) { resolve(); return; }
          const elapsedTotal = now - recStart;
          if (elapsedTotal >= totalDur) { drawFrame(totalDur - 1); resolve(); return; }
          if (now - lastFrameAt >= 30) {
            lastFrameAt = now;
            const idx = drawFrame(elapsedTotal);
            if (recStatus) {
              const pctDone = Math.min(99, Math.round((elapsedTotal / totalDur) * 100));
              recStatus.textContent = 'Rendering video · Card ' + (idx + 1) + '/' + totalCards + ' · ' + pctDone + '%';
            }
          }
          requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
      if (recorder.state !== 'inactive') recorder.stop();
      await stoppedPromise;
      if (cancelled) {
        showToast('Video render cancelled');
        return;
      }
      blob = new Blob(chunks, { type: fallbackMime });
      outMime = fallbackMime;
    }

    if (!blob || !blob.size) {
      showToast('Video export produced no data');
      return;
    }

    const ext = outMime.includes('mp4') ? 'mp4' : 'webm';
    const fileName = 'antigravity-wrapped-' + DATA.year + '-recap.' + ext;

    if (APP_MODE === 'desktop' && window.antigravityWrapped?.saveVideo) {
      if (recStatus) recStatus.textContent = 'Saving video…';
      const bytes = new Uint8Array(await blob.arrayBuffer());
      const res = await window.antigravityWrapped.saveVideo({ bytes, defaultFileName: fileName, mimeType: outMime });
      if (res && res.saved) showToast('Saved ' + fileName);
      return;
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    showToast('Saved ' + fileName);
  } catch (err) {
    console.error('Video export failed:', err);
    showToast('Video export failed');
  } finally {
    cancelRecFn = null;
    if (encoder) { try { encoder.close(); } catch {} }
    if (offGl) { offGl.destroy(); }
    if (stream) { try { stream.getTracks().forEach(t => t.stop()); } catch {} }
    recordingVideo = false;
    html.classList.remove('recording');
    if (recPill) recPill.hidden = true;
    fit();
  }
}

document.getElementById('btn-video')?.addEventListener('click', exportRecapVideo);

document.getElementById('share')?.addEventListener('click', async () => {
  if (!DATA) return;
  const key = cur + ':' + redactNames + ':' + summaryTheme;
  const fileName = 'antigravity-wrapped-' + DATA.year + '-' + pad(cur + 1) + '.png';

  // Use pre-warmed PNG File immediately inside click handler so HTTPS OS share preserves user gesture
  if (APP_MODE !== 'desktop' && window.isSecureContext && prewarmedShare && prewarmedShare.key === key && navigator.share) {
    const f = prewarmedShare.file;
    try {
      if (!navigator.canShare || navigator.canShare({ files: [f] })) {
        await navigator.share({ files: [f], title: 'Antigravity Wrapped ' + DATA.year });
        return;
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }

  const out = await renderCardPngCanvas();
  const dataUrl = out.toDataURL('image/png');
  if (APP_MODE === 'desktop' && window.antigravityWrapped?.savePng) {
    const res = await window.antigravityWrapped.savePng({ dataUrl, defaultFileName: fileName });
    if (res && res.saved) showToast('Saved ' + fileName);
    return;
  }

  const f = canvasToPngFile(out, fileName);
  prewarmedShare = { key, file: f };
  try {
    if (window.isSecureContext && navigator.share && (!navigator.canShare || navigator.canShare({ files: [f] }))) {
      await navigator.share({ files: [f], title: 'Antigravity Wrapped ' + DATA.year });
      return;
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
  }

  // Open an in-page image modal so mobile browsers never try to save the webpage instead of the PNG screenshot
  const imgDlg = document.getElementById('img-dialog');
  const imgEl = document.getElementById('img-save-el');
  const dlEl = document.getElementById('img-save-dl');
  if (imgDlg && imgEl && dlEl) {
    imgEl.src = dataUrl;
    dlEl.href = dataUrl;
    dlEl.download = fileName;
    paused = true;
    imgDlg.showModal();
    return;
  }

  const a = document.createElement('a'); a.href = dataUrl; a.download = f.name; a.click();
  showToast('Saved ' + fileName);
});

document.getElementById('btn-img-close')?.addEventListener('click', () => {
  document.getElementById('img-dialog')?.close();
});

let qrTimer = null;
function markQrUsed(reason) {
  if (qrTimer) { clearInterval(qrTimer); qrTimer = null; }
  const box = document.getElementById('qr-box');
  const badge = document.getElementById('qr-used-badge');
  const cd = document.getElementById('qr-countdown');
  if (box) box.classList.add('used');
  if (badge) {
    badge.hidden = false;
    const b = badge.querySelector('b');
    const sp = badge.querySelector('span');
    if (b) b.textContent = reason === 'expired' ? 'QR Code Expired' : 'Opened on Device';
    if (sp) sp.textContent = 'This one-time code is now useless. Click Generate new QR for another.';
  }
  if (cd) {
    cd.textContent = reason === 'expired'
      ? 'Timed out after 10:00 — generate a fresh QR code.'
      : 'Opened on one device · code permanently disabled.';
  }
}

async function renderFreshPhoneQr() {
  if (!DATA || !window.antigravityWrapped?.startPhoneShare) return null;
  const res = await window.antigravityWrapped.startPhoneShare({ stats: DATA, redactProjects: redactNames });
  const box = document.getElementById('qr-box');
  const badge = document.getElementById('qr-used-badge');
  if (box) box.classList.remove('used');
  if (badge) badge.hidden = true;
  document.getElementById('qr-svg-wrap').innerHTML = res.qrSvg;
  document.getElementById('qr-url').textContent = res.url;

  if (qrTimer) clearInterval(qrTimer);
  const updateCountdown = () => {
    const leftSec = Math.max(0, Math.ceil((res.expiresAtMs - Date.now()) / 1000));
    const mm = String(Math.floor(leftSec / 60)).padStart(2, '0');
    const ss = String(leftSec % 60).padStart(2, '0');
    const cd = document.getElementById('qr-countdown');
    if (cd) {
      cd.innerHTML = leftSec > 0
        ? 'One-time Wi-Fi QR · valid for <b>' + mm + ':' + ss + '</b> until scanned'
        : 'Session expired &amp; wiped.';
    }
    if (leftSec === 0) markQrUsed('expired');
  };
  updateCountdown();
  qrTimer = setInterval(updateCountdown, 1000);
  return res;
}

async function openPhoneShareModal() {
  const res = await renderFreshPhoneQr();
  if (!res) return;
  const dlg = document.getElementById('qr-dialog');
  document.getElementById('btn-qr-refresh').onclick = () => renderFreshPhoneQr();
  if (dlg && !dlg.open) dlg.showModal();
}

window.antigravityWrapped?.onPhoneShareEvent?.((info) => {
  if (!info) return;
  if (info.status === 'opened' || info.status === 'expired') {
    markQrUsed(info.status);
  }
});

document.getElementById('btn-phone')?.addEventListener('click', openPhoneShareModal);
document.getElementById('btn-qr-close')?.addEventListener('click', () => {
  document.getElementById('qr-dialog')?.close();
});
document.getElementById('qr-dialog')?.addEventListener('close', async () => {
  if (qrTimer) { clearInterval(qrTimer); qrTimer = null; }
  await window.antigravityWrapped?.stopPhoneShare?.();
});

const toastEl = document.getElementById('toast');
let toastTimer = null;
function showToast(msg) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

const SAMPLE_PREVIEW_STATS = {
  schemaVersion: 1, year: 2026, availableYears: [2026, 2025], timeZone: 'America/Los_Angeles', redactedProjects: false,
  totals: { sessions: 412, userPrompts: 3180, modelResponses: 4920, inputTokens: 142500000, cacheReadTokens: 4850000000, outputTokens: 68400000, totalTokens: 5060900000, cacheHitRate: 97.1, totalToolCalls: 48920, subagentSessions: 146, maxNestingDepth: 3 },
  topProjects: [{ name: 'orbital-studio', sessions: 124 }, { name: 'nebula-api', sessions: 88 }, { name: 'launch-deck', sessions: 64 }, { name: 'design-tokens', sessions: 41 }, { name: 'cli-toolkit', sessions: 29 }],
  topTools: [{ name: 'run_command', count: 14820 }, { name: 'view_file', count: 10940 }, { name: 'edit_file', count: 8410 }, { name: 'grep_search', count: 6120 }],
  toolCategories: [{ category: 'Reading & Search', count: 19200, percentage: 39.2 }, { category: 'Terminal', count: 14820, percentage: 30.3 }, { category: 'Editing', count: 10940, percentage: 22.4 }],
  activity: {
    activeDays: 164, longestStreak: 38, currentStreak: 12, peakHour: 22, peakWeekday: 'Thu',
    busiestDay: { date: '2026-10-14', prompts: 94 },
    hourlyPrompts: [110,64,28,12,8,14,42,95,140,190,215,185,170,205,224,198,182,165,154,178,240,310,386,270],
    weekdayPrompts: [{ day: 'Sun', prompts: 390 }, { day: 'Mon', prompts: 440 }, { day: 'Tue', prompts: 470 }, { day: 'Wed', prompts: 455 }, { day: 'Thu', prompts: 610 }, { day: 'Fri', prompts: 430 }, { day: 'Sat', prompts: 385 }],
    monthly: [
      { month: 'Jan', prompts: 145 }, { month: 'Feb', prompts: 190 }, { month: 'Mar', prompts: 235 },
      { month: 'Apr', prompts: 210 }, { month: 'May', prompts: 265 }, { month: 'Jun', prompts: 280 },
      { month: 'Jul', prompts: 245 }, { month: 'Aug', prompts: 295 }, { month: 'Sep', prompts: 335 },
      { month: 'Oct', prompts: 425 }, { month: 'Nov', prompts: 315 }, { month: 'Dec', prompts: 240 }
    ],
    dailyHeatmap: (() => {
      const rows = [];
      const counts = [8, 10, 12, 11, 14, 15, 13, 15, 17, 21, 15, 13];
      for (let m = 0; m < 12; m++) {
        const n = counts[m];
        const dim = new Date(2026, m + 1, 0).getDate();
        for (let i = 0; i < n; i++) {
          const day = Math.min(dim, Math.max(1, Math.round(((i + 0.5) * dim) / n)));
          const date = '2026-' + pad(m + 1) + '-' + pad(day);
          const wave = ((i * 7 + m * 11) % 9) + 1;
          const boost = m === 9 ? 16 : m >= 7 ? 7 : 0;
          rows.push({ date, prompts: 8 + wave * 3 + boost });
        }
      }
      return rows;
    })()
  },
  marathon: { steps: 248, durationMinutes: 194 },
  aura: { id: 'swarm-conductor', name: 'The Swarm Conductor', subtitle: 'Orchestrating parallel agents like a symphony' },
  sourceStatus: { dataFound: true }
};

function setPausedState(nextPaused) {
  paused = Boolean(nextPaused);
  const bp = document.getElementById('btn-pause');
  if (bp) {
    bp.setAttribute('aria-pressed', String(paused));
    bp.innerHTML = paused
      ? '<svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor"><path d="M4 3l9 5-9 5z"/></svg>'
      : '<svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor"><rect x="3.5" y="3" width="3" height="10" rx="0.8"/><rect x="9.5" y="3" width="3" height="10" rx="0.8"/></svg>';
  }
}

function setRedactState(nextRedact) {
  redactNames = Boolean(nextRedact);
  const br = document.getElementById('btn-redact');
  if (br) br.setAttribute('aria-pressed', String(redactNames));
  const c1 = document.getElementById('chk-loading-redact');
  const c2 = document.getElementById('chk-empty-redact');
  if (c1) c1.checked = redactNames;
  if (c2) c2.checked = redactNames;
}

document.getElementById('chk-loading-redact')?.addEventListener('change', (e) => setRedactState(e.target.checked));
document.getElementById('chk-empty-redact')?.addEventListener('change', (e) => setRedactState(e.target.checked));

async function loadDesktopStats(options) {
  if (!window.antigravityWrapped) return;
  if (loadingWrap) loadingWrap.hidden = false;
  if (emptyWrap) emptyWrap.hidden = true;
  try {
    DATA = await window.antigravityWrapped.getStats(options || {});
  } finally {
    if (loadingWrap) loadingWrap.hidden = true;
  }
  cur = -1;
  renderStory();
}

function openSamplePreview() {
  if (loadingWrap) loadingWrap.hidden = true;
  if (emptyWrap) emptyWrap.hidden = true;
  DATA = SAMPLE_PREVIEW_STATS;
  cur = -1;
  renderStory();
  showToast('Showing sample preview');
}

// Procedural offline Web Audio ambient felt-piano + stereo echo + soft breathing pad (zero external requests, CSP-safe)
const AMBIENT_MODES = [
  { pad: [130.81, 196.00], notes: [261.63, 293.66, 329.63, 392.00, 493.88, 523.25, 659.25] }, // Cmaj9
  { pad: [146.83, 220.00], notes: [293.66, 349.23, 440.00, 523.25, 587.33, 659.25] },         // Dm9
  { pad: [164.81, 246.94], notes: [329.63, 392.00, 493.88, 587.33, 659.25, 783.99] },         // Em7
  { pad: [174.61, 261.63], notes: [261.63, 349.23, 440.00, 523.25, 659.25, 698.46] },         // Fmaj7
  { pad: [196.00, 293.66], notes: [293.66, 392.00, 493.88, 587.33, 659.25, 783.99] },         // G6
  { pad: [130.81, 196.00], notes: [261.63, 329.63, 392.00, 440.00, 523.25, 659.25] },         // Cmaj6
  { pad: [146.83, 220.00], notes: [293.66, 329.63, 440.00, 493.88, 587.33, 659.25] },         // Bm7/D
  { pad: [130.81, 196.00], notes: [261.63, 329.63, 392.00, 493.88, 523.25, 659.25, 783.99] }, // Cmaj9 finale
];
let audioCtx = null, masterGain = null, echoBus = null, padOscs = [], padLfo = null, arpTimer = null, soundOn = false, stepIdx = 0;

function playFeltNote(freq, peak = 0.085, dur = 2.6) {
  if (!soundOn || !audioCtx || !masterGain) return;
  const now = audioCtx.currentTime;
  const o1 = audioCtx.createOscillator(), o2 = audioCtx.createOscillator();
  const vca = audioCtx.createGain(), harmGain = audioCtx.createGain();
  o1.type = 'sine'; o1.frequency.setValueAtTime(freq, now);
  o2.type = 'sine'; o2.frequency.setValueAtTime(freq * 2, now);
  harmGain.gain.value = 0.09; // faint octave warmth, never harsh

  vca.gain.setValueAtTime(0.0001, now);
  vca.gain.linearRampToValueAtTime(peak, now + 0.075);
  vca.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  o1.connect(vca);
  o2.connect(harmGain); harmGain.connect(vca);
  vca.connect(masterGain);
  if (echoBus) vca.connect(echoBus);

  o1.start(now); o2.start(now);
  o1.stop(now + dur + 0.08); o2.stop(now + dur + 0.08);
}

function scheduleNextNote() {
  if (!soundOn) return;
  const mode = AMBIENT_MODES[Math.max(0, cur) % AMBIENT_MODES.length];
  const note = mode.notes[(stepIdx * 3 + (stepIdx % 2)) % mode.notes.length];
  stepIdx += 1;
  playFeltNote(note, 0.068, 2.5);
  arpTimer = setTimeout(scheduleNextNote, 1350 + Math.round(Math.random() * 850));
}

function updateSoundChord(idx) {
  if (!soundOn || !audioCtx || !padOscs.length) return;
  const mode = AMBIENT_MODES[Math.max(0, idx) % AMBIENT_MODES.length];
  const now = audioCtx.currentTime;
  padOscs.forEach((o, i) => {
    try { o.frequency.exponentialRampToValueAtTime(mode.pad[i % mode.pad.length], now + 1.6); } catch {}
  });
  playFeltNote(mode.notes[mode.notes.length - 2], 0.06, 2.1);
}

function playChimeFreq(freq = 523.25) {
  playFeltNote(freq, 0.085, 2.0);
}

function toggleAmbientSound() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) { showToast('Web Audio unavailable'); return; }
  soundOn = !soundOn;
  if (soundOn) {
    if (!audioCtx) {
      audioCtx = new Ctx();
      const comp = audioCtx.createDynamicsCompressor();
      comp.threshold.value = -20;
      comp.ratio.value = 3;
      comp.connect(audioCtx.destination);

      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.0001;
      masterGain.connect(comp);

      // Warm damped dual-delay ambient space
      const d1 = audioCtx.createDelay(1.0), d2 = audioCtx.createDelay(1.0);
      d1.delayTime.value = 0.31; d2.delayTime.value = 0.47;
      const fb1 = audioCtx.createGain(), fb2 = audioCtx.createGain();
      fb1.gain.value = 0.28; fb2.gain.value = 0.24;
      const lp1 = audioCtx.createBiquadFilter(), lp2 = audioCtx.createBiquadFilter();
      lp1.type = 'lowpass'; lp1.frequency.value = 880;
      lp2.type = 'lowpass'; lp2.frequency.value = 820;
      const wet = audioCtx.createGain(); wet.gain.value = 0.32;

      echoBus = audioCtx.createGain(); echoBus.gain.value = 0.55;
      echoBus.connect(d1); echoBus.connect(d2);
      d1.connect(lp1); lp1.connect(wet); lp1.connect(fb1); fb1.connect(d2);
      d2.connect(lp2); lp2.connect(wet); lp2.connect(fb2); fb2.connect(d1);
      wet.connect(masterGain);

      // Gentle breathing pure-sine sub pad (never triangle/saw buzz)
      const padGain = audioCtx.createGain();
      padGain.gain.value = 0.042;
      padLfo = audioCtx.createOscillator();
      const lfoDepth = audioCtx.createGain();
      padLfo.frequency.value = 0.11;
      lfoDepth.gain.value = 0.018;
      padLfo.connect(lfoDepth); lfoDepth.connect(padGain.gain);
      padLfo.start();
      padGain.connect(masterGain);

      const mode = AMBIENT_MODES[Math.max(0, cur) % AMBIENT_MODES.length];
      padOscs = mode.pad.map((freq) => {
        const o = audioCtx.createOscillator();
        o.type = 'sine';
        o.frequency.value = freq;
        o.connect(padGain);
        o.start();
        return o;
      });
    }
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
    masterGain.gain.setTargetAtTime(0.45, audioCtx.currentTime, 0.45);
    updateSoundChord(cur);
    if (arpTimer) clearTimeout(arpTimer);
    arpTimer = setTimeout(scheduleNextNote, 550);
  } else {
    if (arpTimer) { clearTimeout(arpTimer); arpTimer = null; }
    if (audioCtx && masterGain) {
      masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
      masterGain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.22);
    }
  }
  const bs = document.getElementById('btn-sound');
  if (bs) {
    bs.setAttribute('aria-pressed', String(soundOn));
    bs.innerHTML = soundOn
      ? '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3.2L4.6 6H2.2v4h2.4L8 12.8V3.2z"/><path d="M11 5.4a3.6 3.6 0 010 5.2M13.2 3.5a6.4 6.4 0 010 9"/></svg>'
      : '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3.2L4.6 6H2.2v4h2.4L8 12.8V3.2z"/><path d="M11.2 5.6l3.2 4.8M14.4 5.6l-3.2 4.8"/></svg>';
  }
  showToast(soundOn ? 'Ambient sound on' : 'Sound muted');
}
document.getElementById('btn-sound')?.addEventListener('click', toggleAmbientSound);

const SUMMARY_FBS = [
  'conic-gradient(from 250deg at 40% 20%, #2b7fff, #4fac98, #34a853, #fbbc04, #ea4335, #8b6eff, #080a0f, #2b7fff)',
  'radial-gradient(circle at 45% 20%, #5a7599, #1c283d 42%, #080a0f 76%)',
  'radial-gradient(circle at 45% 20%, #fbbc04, #ea4335 42%, #080a0f 76%)',
  'radial-gradient(circle at 45% 20%, #8b6eff, #b8679a 42%, #080a0f 76%)'
];
deck?.addEventListener('click', (e) => {
  const qBtn = e.target.closest('.quiz-btn');
  if (qBtn) {
    const wrap = qBtn.closest('.quiz-wrap');
    const card = qBtn.closest('.card-4');
    if (wrap && card && card.classList.contains('quiz-locked')) {
      const answer = wrap.dataset.answer;
      const guess = qBtn.dataset.guess;
      const ph = DATA?.activity?.peakHour ?? 22;
      quizRevealed = true;
      quizVerdictText = guess === answer
        ? 'Spot on — ' + hr(ph) + ' is your peak hour'
        : 'Close — you actually peaked at ' + hr(ph);
      const verdictEl = card.querySelector('#quiz-verdict');
      if (verdictEl) {
        verdictEl.textContent = quizVerdictText;
        verdictEl.hidden = false;
      }
      qBtn.classList.add('hit');
      card.classList.remove('quiz-locked');
      elapsed = 0;
      countUp(card);
      playChimeFreq(guess === answer ? 783.99 : 587.33);
    }
    return;
  }
  const tBtn = e.target.closest('.theme-btn');
  if (tBtn) {
    const idx = parseInt(tBtn.dataset.theme || '0', 10) || 0;
    summaryTheme = idx;
    dirty = true;
    tBtn.closest('.theme-bar')?.querySelectorAll('.theme-btn').forEach((b) => {
      b.classList.toggle('on', parseInt(b.dataset.theme || '0', 10) === idx);
    });
    const sumCard = tBtn.closest('.card-7');
    if (sumCard) sumCard.style.setProperty('--fb', SUMMARY_FBS[idx] || SUMMARY_FBS[0]);
    playChimeFreq(523.25 + idx * 65);
  }
});

document.querySelectorAll('[data-check-update]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    await window.antigravityWrapped?.checkForUpdates?.();
  });
});

document.getElementById('btn-prev')?.addEventListener('click', () => go(cur - 1));
document.getElementById('btn-next')?.addEventListener('click', () => go(cur + 1));
document.getElementById('btn-pause')?.addEventListener('click', () => { setPausedState(!paused); showToast(paused ? 'Paused' : 'Playing'); });
document.getElementById('btn-redact')?.addEventListener('click', () => {
  setRedactState(!redactNames);
  renderStory();
  showToast(redactNames ? 'Project names hidden' : 'Project names visible');
});
function toggleMobileView() {
  forceMobileView = !forceMobileView;
  fit();
  dirty = true;
  showToast(forceMobileView ? '9:16 mobile preview' : 'Full widescreen view');
}
document.getElementById('btn-view')?.addEventListener('click', toggleMobileView);
const pickDesktopFolder = async () => {
  const picked = await window.antigravityWrapped?.selectDataDir();
  if (picked) await loadDesktopStats({ dataDir: picked, redactProjects: redactNames });
};
document.getElementById('btn-folder')?.addEventListener('click', pickDesktopFolder);
document.getElementById('btn-empty-folder')?.addEventListener('click', pickDesktopFolder);
document.getElementById('btn-loading-folder')?.addEventListener('click', pickDesktopFolder);
document.getElementById('btn-empty-demo')?.addEventListener('click', openSamplePreview);
document.getElementById('btn-loading-demo')?.addEventListener('click', openSamplePreview);

if (window.antigravityWrapped?.onMenuAction) {
  window.antigravityWrapped.onMenuAction(async (action) => {
    if (!action) return;
    if (action.type === 'toggle-redact') {
      setRedactState(!redactNames);
      renderStory();
      showToast(redactNames ? 'Project names hidden' : 'Project names visible');
    } else if (action.type === 'toggle-pause') {
      setPausedState(!paused);
      showToast(paused ? 'Paused' : 'Playing');
    } else if (action.type === 'set-year') {
      await loadDesktopStats({ year: action.year, redactProjects: redactNames });
    } else if (action.type === 'set-folder') {
      await loadDesktopStats({ dataDir: action.dataDir, redactProjects: redactNames });
    } else if (action.type === 'share') {
      document.getElementById('share')?.click();
    } else if (action.type === 'save-video') {
      await exportRecapVideo();
    } else if (action.type === 'phone-share') {
      await openPhoneShareModal();
    }
  });
}

addEventListener('keydown', e => {
  const qrOpen = document.getElementById('qr-dialog')?.open || document.getElementById('img-dialog')?.open;
  if (qrOpen || recordingVideo) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
  else if (e.key === ' ') { e.preventDefault(); setPausedState(!paused); }
  else if (e.key === 'm' || e.key === 'M') { e.preventDefault(); toggleMobileView(); }
  else if (e.key === 'a' || e.key === 'A') { e.preventDefault(); toggleAmbientSound(); }
});

addEventListener('hashchange', async () => {
  if (APP_MODE === 'desktop') return;
  const fromHash = await decodeHashPayload();
  if (fromHash) { DATA = fromHash; redactNames = Boolean(DATA.redactedProjects); cur = -1; renderStory(); }
  else if (/^#([1-9])$/.test(location.hash)) go(parseInt(location.hash.slice(1), 10) - 1);
});
addEventListener('resize', fit);
document.addEventListener('visibilitychange', () => { dirty = true; });

(async () => {
  if (APP_MODE === 'desktop') {
    await loadDesktopStats({ redactProjects: redactNames });
  } else {
    const hashStats = await decodeHashPayload();
    if (hashStats) {
      DATA = hashStats;
      redactNames = Boolean(DATA.redactedProjects);
    }
    renderStory();
    document.fonts?.ready.then(() => { fitText(); countUp(cards[cur]); });
  }
  requestAnimationFrame(tick);
})();
</script>
</body>
</html>`;
}
