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
 *   title?: string
 * }} [options]
 * @returns {string}
 */
export function renderWrappedHtml(initialStats, options = {}) {
  const mode = options.mode ?? 'standalone';
  const allowGoogleFonts = Boolean(options.allowGoogleFonts);
  const localFonts = Boolean(options.localFonts);
  const title = options.title ?? 'Antigravity Wrapped';

  let csp = "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' data: blob:;";
  if (allowGoogleFonts) {
    csp = "default-src 'none'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; script-src 'unsafe-inline'; img-src 'self' data: blob:;";
  } else if (localFonts) {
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
${allowGoogleFonts ? `<meta name="description" content="Interactive 9:16 Antigravity Wrapped 2026 demo — tap through seven WebGL2 story cards or hydrate locally from a private #d= link.">
<meta name="robots" content="index,follow">
<link rel="canonical" href="https://antigravitywrapped.pages.dev/demo.html">
<link rel="icon" href="./favicon.svg" type="image/svg+xml">` : ''}
${googleFontsLinks}
<style>${buildDeckStyles({ allowGoogleFonts, localFonts })}</style>
</head>
<body>
<canvas id="bg-silk" aria-hidden="true"></canvas>
<main id="stage" aria-label="Antigravity Wrapped story" ${mode === 'desktop' ? 'hidden' : ''}>
  <canvas id="gl" aria-hidden="true"></canvas>
  <div id="deck"></div>
  <div class="grain" aria-hidden="true"></div>
  <div id="bars" aria-hidden="true"></div>
  <div class="frame" aria-hidden="true"><span id="mark"></span><span id="folio"></span></div>
  <p class="credit site" id="site"><b>antigravitywrapped.pages.dev</b></p>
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
    <p class="loading-foot">by <b>yassinr.me</b> · inspired by <b>potakaaa</b> (MIT)</p>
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
    <p class="loading-foot">by <b>yassinr.me</b> · inspired by <b>potakaaa</b> (MIT)</p>
  </div>
</div>

<div class="toast" id="toast" role="status" aria-live="polite"></div>

<div class="bottom-actions">
  <button id="btn-prev" class="dock-icon-btn" type="button" title="Previous card (Left arrow)" aria-label="Previous card"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3L5 8l5 5"/></svg></button>
  <button id="btn-pause" class="dock-icon-btn" type="button" title="Pause / Resume auto-advance (Space)" aria-label="Pause or resume" aria-pressed="false"><svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor"><rect x="3.5" y="3" width="3" height="10" rx="0.8"/><rect x="9.5" y="3" width="3" height="10" rx="0.8"/></svg></button>
  <button id="btn-next" class="dock-icon-btn" type="button" title="Next card (Right arrow)" aria-label="Next card"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3l5 5-5 5"/></svg></button>
  <span class="dock-sep" aria-hidden="true"></span>
  <button id="btn-redact" class="share-like" type="button" title="Hide real project folder names (Ctrl/Cmd + H)" aria-pressed="false"><span>Hide names</span></button>
  <button id="btn-view" class="share-like desktop-only-toggle" type="button" title="Toggle 9:16 mobile story view (M)" aria-pressed="false"><span>Mobile view</span></button>
  ${mode === 'desktop' ? `<button id="btn-folder" class="share-like" type="button" title="Choose a different Antigravity data folder"><span>Folder</span></button>
  <button id="btn-phone" class="share-like" type="button" title="Send story cards to your phone via private QR code"><span>Send to phone</span></button>` : ''}
  <span class="dock-sep" aria-hidden="true"></span>
  <button id="share" type="button" title="Save or share this card as 1080x1920 PNG"><span>Share</span><svg width="22" height="12" viewBox="0 0 26 12" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M0 6h25M20 1l5 5-5 5"/></svg></button>
</div>

${mode === 'desktop' ? `
<dialog id="qr-dialog" class="qr-modal" aria-labelledby="qr-title">
  <div class="qr-head">
    <h2 id="qr-title">Send to your phone</h2>
    <button id="btn-qr-close" class="share-like" type="button"><span>Stop &amp; close</span></button>
  </div>
  <div class="qr-box" id="qr-svg-wrap" aria-label="QR code to open your Wrapped on your phone"></div>
  <p class="qr-meta" id="qr-countdown">Scan on the same Wi-Fi · auto-deletes in <b>10:00</b></p>
  <div class="qr-url" id="qr-url" style="display:none"></div>
  <div class="qr-actions">
    <button id="btn-qr-copy-link" class="share-like" type="button"><span>Copy private #link</span></button>
    <button id="btn-qr-mode" class="share-like" type="button"><span>Use local Wi-Fi QR</span></button>
  </div>
  <p class="qr-meta" id="qr-copy-status" style="margin-top:8px"></p>
</dialog>
` : ''}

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
  const monthSvg = months.length
    ? '<svg class="mchart" viewBox="0 0 600 92" role="img" aria-label="Monthly prompt cadence">'
      + months.map((m, idx) => {
          const x = 18 + idx * 48;
          const h = Math.max(8, Math.round(((m.prompts || 0) / mMax) * 52));
          const isPk = peakMonth && m.month === peakMonth.month;
          return '<line class="' + (isPk ? 'pk' : '') + '" x1="' + x + '" y1="' + (64 - h) + '" x2="' + x + '" y2="64"/>'
            + '<text class="' + (isPk ? 'pk' : '') + '" x="' + x + '" y="82">' + esc(String(m.month || '').slice(0, 1)) + '</text>';
        }).join('')
      + '</svg>'
    : '';
  const hasSwarm = (t.subagentSessions || 0) > 0;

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
      fb: 'linear-gradient(20deg, #080a0f 34%, #2b7fff 52%, #4fac98 66%, #fbbc04 82%, #ea4335)',
      html: '<div class="blk c2-main">'
        + '<div class="c2-left">'
        +   '<h2 class="t fit in c2-title">You showed up relentlessly.</h2>'
        +   '<div class="n fit in c2-num" style="--d:1">' + N(t.userPrompts) + '</div>'
        +   '<p class="p in c2-p" style="--d:2"><b>' + nf(perDay) + ' ' + pl(perDay, 'prompt') + ' a day</b> across ' + nf(act.activeDays) + ' ' + pl(act.activeDays, 'day') + (peakMonth ? ' — peaking in <b>' + esc(peakMonth.month) + '</b>.' : '.') + '</p>'
        +   (monthSvg ? '<div class="in mchart-wrap" style="--d:3">' + monthSvg + '</div>' : '')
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
      cls: 'card-4',
      fb: 'radial-gradient(circle at 60% 34%, #080a0f 0 15%, #f5f8fd 16%, #fbbc04 20%, #ea4335 26%, #2b7fff 34%, #0d246b 48%, #080a0f)',
      html: renderDialSvg(act, ph, hMax, false)
        + renderDialSvg(act, ph, hMax, true)
        + '<div class="blk c4-main">'
        +   '<p class="m in">Peak hour · ' + nf(act.hourlyPrompts[ph] || 0) + ' ' + pl(act.hourlyPrompts[ph] || 0, 'prompt') + '</p>'
        +   '<div class="in c4-num-wrap" style="--d:1"><span class="n" style="display:inline">' + esc(hr(ph).split(' ')[0]) + '</span><span class="t" style="font-size:.36em;margin-left:.2em">' + esc(hr(ph).split(' ')[1]) + '</span></div>'
        +   '<p class="p in c4-p" style="--d:2"><b>' + esc(owl) + '.</b> ' + esc(OWL[owl]) + '</p>'
        +   '<div class="spec m in" style="--d:3">'
        +     '<span>Longest streak</span><b>' + nf(act.longestStreak) + ' ' + pl(act.longestStreak, 'day') + '</b>'
        +     '<span>Busiest weekday</span><b>' + esc(act.peakWeekday) + '</b>'
        +     '<span>Record day</span><b>' + (act.busiestDay ? esc(dayFmt(act.busiestDay.date)) + ' · ' + nf(act.busiestDay.prompts) + ' ' + pl(act.busiestDay.prompts, 'prompt') : '—') + '</b>'
        +   '</div>'
        + '</div>'
    },
    {
      cls: 'card-5b',
      fb: 'linear-gradient(145deg, #080a0f 18%, #0d246b 42%, #2b7fff 58%, #34a853 74%, #fbbc04 88%, #ea4335)',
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
      fb: 'repeating-linear-gradient(96deg, #080a0f 0 7%, #0d246b 10%, #2b7fff 13%, #4fac98 15%, #fbbc04 17%, #080a0f 21%)',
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
      fb: 'conic-gradient(from 40deg at 50% 36%, #2b7fff, #4fac98, #34a853, #fbbc04, #ea4335, #8b6eff, #080a0f, #2b7fff)',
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
        + '</div>'
    }
  ];
}

const VS = '#version 300 es\\nlayout(location=0) in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }';
const FS = \`#version 300 es
precision highp float;
uniform vec2 R; uniform float T, K, G; uniform int A, B;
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

vec3 s0(vec2 q, vec2 uv, float t){
  bool wide = R.x > R.y;
  float asp = R.x / R.y;
  float tm = t * .42;
  vec2 drift = vec2(
    .060 * sin(tm*.85 + uv.y*2.4) + .035 * cos(tm*.55 - uv.x*1.8),
    .055 * cos(tm*.72 + uv.x*2.1) + .035 * sin(tm*.48 + uv.y*1.9)
  );
  vec2 p = uv + drift;
  float sx = wide ? asp : 1.0;
  vec2 cBlue = wide ? vec2(.66 + .09*sin(tm*.62), .48 + .08*cos(tm*.48)) : vec2(.52 + .08*sin(tm*.62), .42 + .07*cos(tm*.48));
  vec2 cGrn  = wide ? vec2(.44 + .08*cos(tm*.54), .24 + .07*sin(tm*.68)) : vec2(.24 + .07*cos(tm*.54), .20 + .06*sin(tm*.68));
  vec2 cAmb  = wide ? vec2(.62 + .08*sin(tm*.71 + 1.2), .14 + .07*cos(tm*.51)) : vec2(.50 + .07*sin(tm*.71 + 1.2), .11 + .06*cos(tm*.51));
  vec2 cCor  = wide ? vec2(.84 + .07*cos(tm*.63 + 2.1), .22 + .08*sin(tm*.47)) : vec2(.78 + .07*cos(tm*.63 + 2.1), .18 + .07*sin(tm*.47));
  vec2 cVio  = wide ? vec2(.88 + .07*sin(tm*.52 + 3.0), .58 + .08*cos(tm*.59)) : vec2(.84 + .06*sin(tm*.52 + 3.0), .42 + .07*cos(tm*.59));
  float wBlue = exp(-dot((p - cBlue) * vec2(sx*1.65, 2.0), (p - cBlue) * vec2(sx*1.65, 2.0)));
  float wGrn  = exp(-dot((p - cGrn)  * vec2(sx*2.35, 3.0), (p - cGrn)  * vec2(sx*2.35, 3.0)));
  float wAmb  = exp(-dot((p - cAmb)  * vec2(sx*2.55, 3.3), (p - cAmb)  * vec2(sx*2.55, 3.3)));
  float wCor  = exp(-dot((p - cCor)  * vec2(sx*2.25, 2.8), (p - cCor)  * vec2(sx*2.25, 2.8)));
  float wVio  = exp(-dot((p - cVio)  * vec2(sx*2.40, 2.6), (p - cVio)  * vec2(sx*2.40, 2.6)));
  vec3 c = mix(OBS, NAVY*.95, wide ? smoothstep(.98, .28, uv.y*.85 + (1. - uv.x)*.65) : smoothstep(.78, .26, uv.y));
  c = mix(c, AZUR, clamp(wBlue * 1.05, 0., .92));
  c = mix(c, mix(TEAL, GRN, .64), clamp(wGrn * .92, 0., .88));
  c = mix(c, AMB, clamp(wAmb * .94, 0., .90));
  c = mix(c, COR, clamp(wCor * .92, 0., .88));
  c = mix(c, VIO*.90, clamp(wVio * .56, 0., .52));
  float mask = wide ? smoothstep(.98, .32, uv.y*.86 + (1. - uv.x)*.66) : smoothstep(1.62, .78, q.y + (1. - q.x)*.42);
  return mix(OBS, c, mask); }
vec3 s1(vec2 q, vec2 uv, float t){
  bool wide = R.x > R.y;
  float asp = R.x / R.y, tm = t * .40;
  vec2 drift = vec2(.055*sin(tm*.8 + uv.y*2.2), .050*cos(tm*.68 + uv.x*2.0));
  vec2 p = uv + drift;
  float sx = wide ? asp : 1.0;
  vec2 cBlue = wide ? vec2(.68 + .08*sin(tm*.6), .46 + .07*cos(tm*.5)) : vec2(.55 + .07*sin(tm*.6), .38 + .06*cos(tm*.5));
  vec2 cTeal = wide ? vec2(.44 + .07*cos(tm*.5), .24 + .06*sin(tm*.6)) : vec2(.26 + .06*cos(tm*.5), .22 + .05*sin(tm*.6));
  vec2 cWarm = wide ? vec2(.78 + .07*sin(tm*.7), .18 + .07*cos(tm*.5)) : vec2(.72 + .06*sin(tm*.7), .14 + .05*cos(tm*.5));
  float wBlue = exp(-dot((p - cBlue) * vec2(sx*1.5, 2.0), (p - cBlue) * vec2(sx*1.5, 2.0)));
  float wTeal = exp(-dot((p - cTeal) * vec2(sx*2.3, 2.9), (p - cTeal) * vec2(sx*2.3, 2.9)));
  float wWarm = exp(-dot((p - cWarm) * vec2(sx*2.2, 2.8), (p - cWarm) * vec2(sx*2.2, 2.8)));
  vec3 c = mix(OBS, NAVY*.95, wide ? smoothstep(.94, .28, uv.y*.88 + (1. - uv.x)*.58) : smoothstep(.78, .25, uv.y));
  c = mix(c, AZUR, clamp(wBlue * 1.02, 0., .90));
  c = mix(c, mix(TEAL, GRN, .52), clamp(wTeal * .84, 0., .80));
  c = mix(c, mix(AMB, COR, smoothstep(.55, .88, p.x)), clamp(wWarm * .88, 0., .84));
  float mask = wide ? smoothstep(.96, .30, uv.y*.88 + (1. - uv.x)*.60) : smoothstep(.82, .22, uv.y + (1. - uv.x)*.25);
  return mix(OBS, c, mask); }
vec3 s2(vec2 q, vec2 uv, float t){
  bool wide = R.x > R.y;
  float tm = t * .38;
  vec2 w = flow(wide ? uv * vec2(R.x / R.y, 1.) : q, tm*.6, .045, 2.0);
  float v = wide ? (uv.y + .04*sin(w.x*2.2 + w.y*1.6 + tm*.4)) : (w.y*.62 + w.x*.3);
  vec3 c = mix(ICE, mix(ICE, CYAN, .20), smoothstep(.18, .50, v));
  c = mix(c, OBS, wide ? smoothstep(.40, .58, v) : smoothstep(.42, .74, v));
  vec2 ce = wide ? vec2((.74 + .035*sin(tm*.7)) * R.x, (.48 + .035*cos(tm*.55)) * R.y) : vec2(.65 + .03*sin(tm*.7), .68 + .03*cos(tm*.55));
  float S = wide ? min(.46 * R.y, .28 * R.x) : 1.0;
  vec2 d = wide ? ((uv * R - ce) / S + .04*sin(w*3.)) : (w - ce);
  float ca = cos(tm*.22), sa = sin(tm*.22);
  vec2 dr = vec2(d.x*ca - d.y*sa, d.x*sa + d.y*ca);
  float r = length(d);
  vec3 oc = mix(NAVY, AZUR, smoothstep(.4, -.4, dr.y));
  oc = mix(oc, TEAL*.96, smoothstep(.02, -.40, dr.x) * smoothstep(-.2, .25, dr.y) * .74);
  oc = mix(oc, GRN*.95, smoothstep(-.04, -.40, dr.x) * smoothstep(.08, -.34, dr.y) * .84);
  oc = mix(oc, ROSE*.92, smoothstep(.04, .40, dr.x) * smoothstep(-.2, .35, dr.y) * .68);
  oc = mix(oc, COR*.98, smoothstep(.10, -.32, dr.y) * smoothstep(-.02, .35, dr.x) * .88);
  oc = mix(oc, AMB, smoothstep(.14, -.38, dr.y) * (1. - smoothstep(-.05, .28, dr.x)*.45) * .86);
  oc *= mix(1., .22, smoothstep(-.02, .42, d.y - d.x*.15));
  c = mix(c, oc, wide ? smoothstep(.88, .44, r) : smoothstep(.43, .2, r));
  c += ICE * .14 * smoothstep(wide ? .24 : .12, .0, length(d + vec2(wide ? .22 : .12, wide ? .24 : .14)));
  return c; }
vec3 s3(vec2 q, vec2 uv, float t){
  bool wide = R.x > R.y;
  float S = wide ? min(.82 * R.y, .46 * R.x) : 1.0;
  vec2 ce = wide ? vec2(.70 * R.x, .50 * R.y) : vec2(0.6019, 0.6111);
  vec2 d = wide ? (flow((uv * R - ce) / S, t*.35, .018, 3.6)) : (flow(q, t*.35, .016, 3.8) - ce);
  float r = length(d), a = atan(d.y, d.x), R0 = wide ? 0.22 : 0.2778;
  float n = .5 + .5*sin(a*3. + t*.48 + 1.3*sin(a*5. - t*.38)), m = .5 + .5*sin(a - 2.2 + t*.28);
  float I = r > R0 ? exp(-(r - R0) * ((wide ? 3.8 : 3.2) + 7.*n)) : exp(-(R0 - r) * 46.);
  I *= .35 + .65*m;
  float ang = .5 + .5*sin(a + t*.32);
  vec3 c = mix(OBS, mix(NAVY, VIO*.45, ang), smoothstep(.15, 1.5, wide ? uv.y : q.y)*.42);
  c = mix(c, mix(COR*.86, ROSE*.82, smoothstep(.2, .8, sin(a + .6 + t*.25)*.5 + .5)), smoothstep(.02, .28, I));
  c = mix(c, AZUR, smoothstep(.20, .58, I));
  c = mix(c, mix(TEAL, GRN*.92, .5 + .5*sin(a - 1.2 - t*.2)), smoothstep(.42, .68, I) * .52);
  c = mix(c, mix(AMB, COR, .5 + .5*cos(a + t*.3)), smoothstep(.58, .82, I) * .68);
  c = mix(c, CYAN, smoothstep(.74, .92, I));
  c = mix(c, ICE, smoothstep(.88, 1., I));
  return c; }
vec3 s4(vec2 q, vec2 uv, float t){
  bool wide = R.x > R.y;
  float tm = t * .40;
  vec2 p = uv + vec2(.055*sin(tm*.75 + uv.y*2.1), .05*cos(tm*.6 + uv.x*1.8));
  float sx = wide ? (R.x / R.y) : 1.0;
  vec2 c1 = vec2(.62 + .09*sin(tm*.6), .46 + .08*cos(tm*.5));
  vec2 c2 = vec2(.38 + .08*cos(tm*.5), .28 + .07*sin(tm*.65));
  vec2 c3 = vec2(.80 + .08*sin(tm*.7 + 1.4), .24 + .07*cos(tm*.55));
  float w1 = exp(-dot((p - c1)*vec2(sx*1.3, 1.7), (p - c1)*vec2(sx*1.3, 1.7)));
  float w2 = exp(-dot((p - c2)*vec2(sx*1.8, 2.2), (p - c2)*vec2(sx*1.8, 2.2)));
  float w3 = exp(-dot((p - c3)*vec2(sx*1.9, 2.3), (p - c3)*vec2(sx*1.9, 2.3)));
  float lit = wide ? smoothstep(.05, .86, p.x) : smoothstep(.05, .85, p.x) * (.65 + .35*smoothstep(.95, .25, uv.y));
  vec3 c = mix(OBS, NAVY*.95, .4 + .6*w1);
  c = mix(c, AZUR, clamp(w1 * .92, 0., .88));
  c = mix(c, mix(TEAL, GRN, .55), clamp(w2 * .84, 0., .80));
  c = mix(c, mix(AMB, COR, smoothstep(.58, .88, p.x)), clamp(w3 * .86, 0., .82));
  c = mix(c, ROSE*.85, smoothstep(.74, .98, p.x) * .45);
  return mix(OBS, c, lit); }
vec3 s5(vec2 q, vec2 uv, float t){
  bool wide = R.x > R.y;
  float S = wide ? min(.84 * R.y, .46 * R.x) : 1.0, tm = t * .42;
  vec2 ce = wide ? vec2((.70 + .03*sin(tm*.6)) * R.x, (.50 + .03*cos(tm*.5)) * R.y) : vec2(.50 + .03*sin(tm*.6), .58 + .03*cos(tm*.5));
  vec2 d = wide ? ((uv * R - ce) / S) : (q - ce);
  float r = length(d), qang = atan(d.y, d.x) - tm*.5;
  vec3 c = mix(NAVY*.95, AZUR, .68 + .32*sin(qang + r*2.2));
  c = mix(c, COR*.96, smoothstep(.35, .95, sin(qang + 0.5)*.5 + .5) * .68);
  c = mix(c, AMB*.96, smoothstep(.40, .95, cos(qang - 0.9)*.5 + .5) * .64);
  c = mix(c, TEAL*.92, smoothstep(.48, .96, sin(qang + 1.8)*.5 + .5) * .50);
  c = mix(c, GRN*.90, smoothstep(.52, .98, sin(qang + 2.5)*.5 + .5) * .46);
  c = mix(c, ROSE*.88, smoothstep(.50, .96, cos(qang + 2.1)*.5 + .5) * .44);
  c = mix(c, mix(AZUR, ICE, .42), exp(-r*(wide ? 11. : 13.)) * .68);
  float fall = wide ? smoothstep(.82, .18, r) : (smoothstep(.74, .2, r) * smoothstep(1.2, .78, q.y));
  return mix(OBS, c, fall); }
vec3 s6(vec2 q, vec2 uv, float t){
  bool wide = R.x > R.y;
  float asp = R.x / R.y, tm = t * .42, sx = wide ? asp : 1.0;
  vec2 p = uv + vec2(.055*sin(tm*.8 + uv.y*2.2), .045*cos(tm*.65 + uv.x*2.0));
  vec2 cBlue = vec2(.45 + .09*sin(tm*.6), .20 + .06*cos(tm*.5));
  vec2 cGrn  = vec2(.24 + .08*cos(tm*.55), .18 + .05*sin(tm*.65));
  vec2 cWarm = vec2(.76 + .08*sin(tm*.7), .18 + .06*cos(tm*.55));
  float wBlue = exp(-dot((p - cBlue)*vec2(sx*1.4, 3.0), (p - cBlue)*vec2(sx*1.4, 3.0)));
  float wGrn  = exp(-dot((p - cGrn) *vec2(sx*2.0, 3.4), (p - cGrn) *vec2(sx*2.0, 3.4)));
  float wWarm = exp(-dot((p - cWarm)*vec2(sx*1.8, 3.2), (p - cWarm)*vec2(sx*1.8, 3.2)));
  vec3 c = mix(NAVY*.95, AZUR, clamp(wBlue * 1.05, 0., .92));
  c = mix(c, mix(TEAL, GRN, .56), clamp(wGrn * .85, 0., .80));
  c = mix(c, mix(AMB, COR, smoothstep(.62, .92, p.x)), clamp(wWarm * .90, 0., .86));
  c = mix(c, ROSE*.88, smoothstep(.78, .98, p.x) * .45);
  float m = wide ? smoothstep(.46, .16, uv.y + .035*sin(p.x*3.0 + tm)) : smoothstep(.74, .48, q.y + .04*sin(p.x*3.0 + tm));
  return mix(OBS, c, m); }
vec3 s7(vec2 q, vec2 uv, float t){
  bool wide = R.x > R.y;
  float asp = R.x / R.y, tm = t * .38, sx = wide ? asp : 1.0;
  vec2 p = uv + vec2(.05*sin(tm*.75 + uv.y*2.0), .045*cos(tm*.62 + uv.x*1.8));
  vec2 c1 = wide ? vec2(.72 + .07*sin(tm*.6), .42 + .06*cos(tm*.5)) : vec2(.55 + .06*sin(tm*.6), .46 + .05*cos(tm*.5));
  vec2 c2 = wide ? vec2(.45 + .06*cos(tm*.5), .24 + .05*sin(tm*.6)) : vec2(.24 + .05*cos(tm*.5), .25 + .04*sin(tm*.6));
  vec2 c3 = wide ? vec2(.84 + .06*sin(tm*.7), .72 + .06*cos(tm*.5)) : vec2(.76 + .05*sin(tm*.7), .78 + .05*cos(tm*.5));
  float w1 = exp(-dot((p - c1)*vec2(sx*1.3, 1.7), (p - c1)*vec2(sx*1.3, 1.7)));
  float w2 = exp(-dot((p - c2)*vec2(sx*1.9, 2.3), (p - c2)*vec2(sx*1.9, 2.3)));
  float w3 = exp(-dot((p - c3)*vec2(sx*2.0, 2.4), (p - c3)*vec2(sx*2.0, 2.4)));
  vec3 c = mix(OBS, NAVY*.95, .45 + .55*w1);
  c = mix(c, AZUR, clamp(w1 * .95, 0., .90));
  c = mix(c, mix(TEAL, GRN, .58), clamp(w2 * .82, 0., .78));
  c = mix(c, mix(COR, AMB, .5), clamp(w3 * .80, 0., .76));
  float lit = wide ? smoothstep(.04, .75, p.x) : (.55 + .45*smoothstep(.95, .20, uv.y));
  return mix(OBS, c, lit * .82); }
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
    for (const n of ['R', 'T', 'K', 'G', 'A', 'B']) U[n] = gl.getUniformLocation(pr, n);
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
  gl.uniform1i(U.A, sA); gl.uniform1i(U.B, sB); gl.uniform1f(U.K, k * k * (3 - 2 * k));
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
  if (!paused && !held && !document.hidden && cards.length) {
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
    const card = cards[cur], o = stage.getBoundingClientRect(), s = o.width / 1080;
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
        if (e.closest('svg') || getComputedStyle(e).display === 'none') continue;
        const cs = getComputedStyle(e), r = e.getBoundingClientRect();
        for (const [side, y] of [['Top', Yy(r)], ['Bottom', (r.bottom - o.top) / s - 1]]) {
          const bw = parseFloat(cs['border' + side + 'Width']);
          if (bw) { x.fillStyle = cs['border' + side + 'Color']; x.fillRect(X(r), y, r.width / s, bw); }
        }
      }
      for (const svg of root.querySelectorAll('svg')) {
        if (getComputedStyle(svg).display === 'none') continue;
        const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, k = r.width / s / vb.width;
        x.save(); x.translate(X(r), Yy(r)); x.scale(k, k); x.translate(-vb.x, -vb.y);
        for (const e of svg.querySelectorAll('line,circle,path,text')) {
          const cs = getComputedStyle(e), a = n => +e.getAttribute(n);
          x.strokeStyle = /current/i.test(cs.stroke) ? cs.color : cs.stroke;
          x.lineWidth = parseFloat(cs.strokeWidth); x.lineCap = cs.strokeLinecap;
          if (e.tagName === 'text') {
            applyCanvasFont(cs); x.fillStyle = cs.fill; x.textBaseline = 'middle';
            x.textAlign = { start: 'left', middle: 'center', end: 'right' }[cs.textAnchor] || 'left';
            x.fillText(e.textContent, a('x'), a('y'));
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
        const p = n.parentElement; if (p.closest('svg,.sr') || getComputedStyle(p).display === 'none' || p.closest('.dial-wide')) continue;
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

document.querySelector('.nav.prev')?.addEventListener('pointerdown', () => { downAt = performance.now(); held = true; });
document.querySelector('.nav.next')?.addEventListener('pointerdown', () => { downAt = performance.now(); held = true; });
addEventListener('pointerup', () => { held = false; });
document.querySelector('.nav.prev')?.addEventListener('click', () => { if (performance.now() - downAt < 450) go(cur - 1); });
document.querySelector('.nav.next')?.addEventListener('click', () => { if (performance.now() - downAt < 450) go(cur + 1); });

document.getElementById('share')?.addEventListener('click', async () => {
  if (!DATA) return;
  const key = cur + ':' + redactNames;
  const fileName = 'antigravity-wrapped-' + DATA.year + '-' + pad(cur + 1) + '.png';

  // Use pre-warmed PNG File immediately inside click handler so iOS Safari / Android Chrome preserve user gesture for navigator.share
  if (APP_MODE !== 'desktop' && prewarmedShare && prewarmedShare.key === key && navigator.share) {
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
  if (APP_MODE === 'desktop' && window.antigravityWrapped?.savePng) {
    const res = await window.antigravityWrapped.savePng({ dataUrl: out.toDataURL('image/png'), defaultFileName: fileName });
    if (res && res.saved) showToast('Saved ' + fileName);
    return;
  }

  const f = canvasToPngFile(out, fileName);
  prewarmedShare = { key, file: f };
  try {
    if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [f] }))) {
      await navigator.share({ files: [f], title: 'Antigravity Wrapped ' + DATA.year });
      return;
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  if (!window.isSecureContext) showToast('Saved PNG — open via HTTPS QR for native OS share');
  else showToast('Saved ' + fileName);
});

let qrTimer = null;
async function openPhoneShareModal() {
  if (!DATA || !window.antigravityWrapped?.startPhoneShare) return;
  const res = await window.antigravityWrapped.startPhoneShare({ stats: DATA, redactProjects: redactNames });
  const dlg = document.getElementById('qr-dialog');
  let useLan = false;
  const applyQrMode = () => {
    document.getElementById('qr-svg-wrap').innerHTML = useLan ? res.lanQrSvg : res.qrSvg;
    document.getElementById('qr-url').textContent = useLan ? res.lanUrl : res.hashLink;
    document.getElementById('qr-url').style.display = useLan ? 'block' : 'none';
    document.getElementById('btn-qr-mode').innerHTML = useLan ? '<span>Use HTTPS OS-share QR</span>' : '<span>Use local Wi-Fi QR</span>';
    document.getElementById('qr-countdown').innerHTML = useLan
      ? 'Scan on the same Wi-Fi · auto-deletes in <b>' + document.getElementById('qr-countdown').dataset.t + '</b>'
      : 'Zero-server HTTPS link · native OS Share Sheet ready';
  };
  document.getElementById('qr-copy-status').textContent = '';

  if (qrTimer) clearInterval(qrTimer);
  const updateCountdown = () => {
    const leftSec = Math.max(0, Math.ceil((res.expiresAtMs - Date.now()) / 1000));
    const mm = String(Math.floor(leftSec / 60)).padStart(2, '0');
    const ss = String(leftSec % 60).padStart(2, '0');
    document.getElementById('qr-countdown').dataset.t = mm + ':' + ss;
    if (useLan) {
      document.getElementById('qr-countdown').innerHTML = leftSec > 0
        ? 'Scan on the same Wi-Fi · auto-deletes in <b>' + mm + ':' + ss + '</b>'
        : 'Session expired &amp; wiped.';
    }
    if (leftSec === 0 && qrTimer) { clearInterval(qrTimer); qrTimer = null; }
  };
  updateCountdown();
  applyQrMode();
  qrTimer = setInterval(updateCountdown, 1000);

  document.getElementById('btn-qr-mode').onclick = () => { useLan = !useLan; applyQrMode(); };
  document.getElementById('btn-qr-copy-link').onclick = async () => {
    try {
      await navigator.clipboard.writeText(res.hashLink);
      document.getElementById('qr-copy-status').textContent = 'Copied private HTTPS #link';
    } catch {
      document.getElementById('qr-copy-status').textContent = 'Copy unavailable';
    }
  };
  dlg.showModal();
}

document.getElementById('btn-phone')?.addEventListener('click', openPhoneShareModal);
document.getElementById('btn-qr-close')?.addEventListener('click', async () => {
  if (qrTimer) { clearInterval(qrTimer); qrTimer = null; }
  await window.antigravityWrapped?.stopPhoneShare?.();
  document.getElementById('qr-dialog')?.close();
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
    ]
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
    } else if (action.type === 'phone-share') {
      await openPhoneShareModal();
    }
  });
}

addEventListener('keydown', e => {
  const qrOpen = document.getElementById('qr-dialog')?.open;
  if (qrOpen) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
  else if (e.key === ' ') { e.preventDefault(); setPausedState(!paused); }
  else if (e.key === 'm' || e.key === 'M') { e.preventDefault(); toggleMobileView(); }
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
