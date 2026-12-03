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
<main id="stage" aria-label="Antigravity Wrapped story">
  <canvas id="gl" aria-hidden="true"></canvas>
  <div id="deck"></div>
  <div class="grain" aria-hidden="true"></div>
  <div id="bars" aria-hidden="true"></div>
  <div class="frame" aria-hidden="true"><span id="mark"></span><span id="folio"></span></div>
  <p class="credit site" id="site"><b>antigravitywrapped.pages.dev</b><i></i></p>
  <p class="credit" id="credit"><i></i><span><b>yassinr.me</b> · inspired by <b>potakaaa</b></span></p>
  <button class="nav prev" type="button" aria-label="Previous card"></button>
  <button class="nav next" type="button" aria-label="Next card"></button>
</main>

<div class="loading-wrap" id="loading-wrap" role="status" aria-live="polite" ${mode === 'desktop' ? '' : 'hidden'}>
  <div class="loading-box">
    <div class="loading-logo">
      <svg width="28" height="28" viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="ldagm"><path d="M50 7C61 7 68 25 76 54C81 71 88 83 94 89C97 92 93 96 89 93C74 82 66 64 50 64C34 64 26 82 11 93C7 96 3 92 6 89C12 83 19 71 24 54C32 25 39 7 50 7Z"/></clipPath><radialGradient id="ldagb" cx="50%" cy="88%" r="85%"><stop offset="0%" stop-color="#2b8cff"/><stop offset="100%" stop-color="#1a6dff"/></radialGradient><radialGradient id="ldagg" cx="26%" cy="40%" r="46%"><stop offset="0%" stop-color="#34c759" stop-opacity=".95"/><stop offset="100%" stop-color="#34c759" stop-opacity="0"/></radialGradient><radialGradient id="ldagy" cx="48%" cy="14%" r="36%"><stop offset="0%" stop-color="#fbbc04"/><stop offset="100%" stop-color="#fbbc04" stop-opacity="0"/></radialGradient><radialGradient id="ldagr" cx="70%" cy="32%" r="42%"><stop offset="0%" stop-color="#ea4335" stop-opacity=".95"/><stop offset="100%" stop-color="#ea4335" stop-opacity="0"/></radialGradient></defs><g clip-path="url(#ldagm)"><rect width="100" height="100" fill="url(#ldagb)"/><rect width="100" height="100" fill="url(#ldagg)"/><rect width="100" height="100" fill="url(#ldagr)"/><rect width="100" height="100" fill="url(#ldagy)"/></g></svg>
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
  </div>
</div>

<div class="empty-wrap" id="empty-wrap" hidden>
  <div class="empty-box">
    <div class="loading-logo">
      <svg width="26" height="26" viewBox="0 0 100 100" aria-hidden="true"><g clip-path="url(#ldagm)"><rect width="100" height="100" fill="url(#ldagb)"/><rect width="100" height="100" fill="url(#ldagg)"/><rect width="100" height="100" fill="url(#ldagr)"/><rect width="100" height="100" fill="url(#ldagy)"/></g></svg>
      <span>Setup</span>
    </div>
    <h1 id="empty-title">No Antigravity activity found</h1>
    <p id="empty-desc">Checked <code>~/.gemini/antigravity</code> for local session history. Pick your Antigravity data folder or preview with sample metrics.</p>
    <label class="setup-check"><input type="checkbox" id="chk-empty-redact"><span>Anonymize project names (<code>Project A</code>, <code>Project B</code>…)</span></label>
    ${mode === 'desktop' ? `<div class="setup-actions">
      <button id="btn-empty-folder" class="btn-primary" type="button">Choose Antigravity folder</button>
      <button id="btn-empty-demo" class="btn-secondary" type="button">Preview with sample data</button>
    </div>` : ''}
  </div>
</div>

<div class="toast" id="toast" role="status" aria-live="polite"></div>

<div class="bottom-actions">
  ${mode === 'desktop' ? `<button id="btn-prev" class="dock-icon-btn" type="button" title="Previous card (Left arrow)" aria-label="Previous card"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3L5 8l5 5"/></svg></button>
  <button id="btn-pause" class="dock-icon-btn" type="button" title="Pause / Resume auto-advance (Space)" aria-label="Pause or resume" aria-pressed="false"><svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor"><rect x="3.5" y="3" width="3" height="10" rx="0.8"/><rect x="9.5" y="3" width="3" height="10" rx="0.8"/></svg></button>
  <button id="btn-next" class="dock-icon-btn" type="button" title="Next card (Right arrow)" aria-label="Next card"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3l5 5-5 5"/></svg></button>
  <span class="dock-sep" aria-hidden="true"></span>
  <button id="btn-redact" class="share-like" type="button" title="Hide real project folder names (Ctrl/Cmd + H)" aria-pressed="false"><span>Hide names</span></button>
  <button id="btn-folder" class="share-like" type="button" title="Choose a different Antigravity data folder"><span>Folder</span></button>
  <button id="btn-phone" class="share-like" type="button" title="Send story cards to your phone via 10-minute private QR code"><span>Send to phone</span></button>
  <span class="dock-sep" aria-hidden="true"></span>` : ''}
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
const spark = (s = 26) => '<svg data-ag-logo width="' + s + '" height="' + s + '" viewBox="0 0 100 100" fill="none" aria-hidden="true">'
  + '<defs><clipPath id="mkagm"><path d="M50 7C61 7 68 25 76 54C81 71 88 83 94 89C97 92 93 96 89 93C74 82 66 64 50 64C34 64 26 82 11 93C7 96 3 92 6 89C12 83 19 71 24 54C32 25 39 7 50 7Z"/></clipPath>'
  + '<radialGradient id="mkagb" cx="50%" cy="88%" r="85%"><stop offset="0%" stop-color="#2b8cff"/><stop offset="100%" stop-color="#1a6dff"/></radialGradient>'
  + '<radialGradient id="mkagg" cx="26%" cy="40%" r="46%"><stop offset="0%" stop-color="#34c759" stop-opacity=".95"/><stop offset="100%" stop-color="#34c759" stop-opacity="0"/></radialGradient>'
  + '<radialGradient id="mkagy" cx="48%" cy="14%" r="36%"><stop offset="0%" stop-color="#fbbc04"/><stop offset="100%" stop-color="#fbbc04" stop-opacity="0"/></radialGradient>'
  + '<radialGradient id="mkagr" cx="70%" cy="32%" r="42%"><stop offset="0%" stop-color="#ea4335" stop-opacity=".95"/><stop offset="100%" stop-color="#ea4335" stop-opacity="0"/></radialGradient></defs>'
  + '<g clip-path="url(#mkagm)"><rect width="100" height="100" fill="url(#mkagb)"/><rect width="100" height="100" fill="url(#mkagg)"/><rect width="100" height="100" fill="url(#mkagr)"/><rect width="100" height="100" fill="url(#mkagy)"/></g></svg>';
const arrow = (w = 250) => '<svg width="' + w + '" height="14" viewBox="0 0 ' + w + ' 14" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M0 7h' + (w - 1) + 'M' + (w - 7) + ' 1l6 6-6 6"/></svg>';

let redactNames = Boolean(DATA && DATA.redactedProjects);
function projLabel(name, idx) {
  if (!redactNames) return name;
  let n = idx, out = '';
  while (n >= 0) { out = String.fromCharCode(65 + (n % 26)) + out; n = Math.floor(n / 26) - 1; }
  return 'Project ' + out;
}

function buildAuraEmblem(auraId) {
  const rings = '<circle cx="270" cy="270" r="210" stroke="currentColor" stroke-opacity=".28" stroke-width="1.5"/>'
    + '<circle cx="270" cy="270" r="146" stroke="currentColor" stroke-opacity=".48" stroke-width="1.5" stroke-dasharray="8 10"/>'
    + '<circle cx="270" cy="270" r="82" stroke="currentColor" stroke-opacity=".75" stroke-width="1.8"/>';
  const core = auraId === 'swarm-conductor'
    ? '<circle cx="270" cy="60" r="11" fill="#4285f4"/><circle cx="416" cy="270" r="10" fill="#34a853"/><circle cx="270" cy="416" r="10" fill="#fbbc04"/><circle cx="124" cy="270" r="10" fill="#ea4335"/>'
    : '<path d="M270 150L295 245L390 270L295 295L270 390L245 295L150 270L245 245Z" stroke="currentColor" stroke-width="2" fill="rgba(242,247,255,0.12)"/>';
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
  const topCat = (D.toolCategories || [])[0] || null;
  const tokPerSession = Math.round(t.totalTokens / Math.max(1, t.sessions));
  const tokPerPrompt = Math.round(t.totalTokens / Math.max(1, t.userPrompts));

  return [
    {
      fb: 'conic-gradient(from 200deg at 72% 30%, #051752, #1a6dff 24%, #7fb0ff 36%, #8b6eff 54%, #0c101a 72%, #051752)',
      fs: 'linear-gradient(200deg, transparent 45%, rgba(6,9,17,.82) 80%)',
      html: '<div class="blk" style="bottom:250px">'
        + '<p class="m in">' + esc(D.year) + ' · ' + esc(D.timeZone) + ' · a year of Antigravity</p>'
        + '<h1 class="t in" style="--d:1;font-size:138px;margin-top:34px"><span class="fit">Your year,</span><span class="fit">wrapped.</span></h1>'
        + '<p class="p in" style="--d:3;margin-top:44px;max-width:780px">' + nf(t.userPrompts) + ' ' + pl(t.userPrompts, 'prompt') + ' across ' + nf(t.sessions) + ' ' + pl(t.sessions, 'session') + ' and ' + nf(act.activeDays) + ' active ' + pl(act.activeDays, 'day') + ' — one very busy agent swarm.</p>'
        + '<div class="arrow m in" style="--d:5"><span>01</span>' + arrow(260) + '<span>Tap to begin</span></div>'
        + '</div>'
    },
    {
      fb: 'linear-gradient(20deg, #060911 38%, #7fb0ff 54%, #1a6dff 68%, #4285f4 82%, #8b6eff)',
      html: '<div class="blk" style="bottom:236px">'
        + '<h2 class="t fit in" style="font-size:62px">You had a lot to say.</h2>'
        + '<div class="n fit in" style="--d:1;font-size:250px;margin-top:34px">' + N(t.userPrompts) + '</div>'
        + '<p class="p in" style="--d:2;margin-top:26px"><b>' + nf(perDay) + ' ' + pl(perDay, 'prompt') + ' a day</b> across ' + nf(act.activeDays) + ' active ' + pl(act.activeDays, 'day') + '.</p>'
        + '<div class="rows m in" style="--d:3">'
        +   '<div><span>Sessions completed</span><b>' + N(t.sessions) + '</b></div>'
        +   '<div><span>Model responses</span><b>' + N(t.modelResponses) + '</b></div>'
        +   '<div><span>Longest marathon</span><b>' + (D.marathon ? N(D.marathon.steps) + ' steps' : '—') + '</b></div>'
        + '</div>'
        + '</div>'
    },
    {
      lt: true,
      fb: 'radial-gradient(circle at 60% 62%, #1a6dff 0 20%, #8b6eff 28%, #f2f7ff 46%, #dbe9ff 72%, #060911)',
      html: '<div class="blk ink" style="top:236px">'
        + '<div style="display:flex;align-items:baseline;gap:20px"><span class="n" style="font-size:228px">' + N(t.totalTokens, 'bigN') + '</span><span class="t in" style="--d:1;font-size:84px">' + esc(bigU(t.totalTokens, true)) + '</span></div>'
        + '<h2 class="t in" style="--d:1;font-size:56px;margin-top:16px">tokens processed.</h2>'
        + '<p class="p in" style="--d:2;margin-top:24px;max-width:760px">Roughly <i>War and Peace</i> <b>' + nf(wp) + ' ' + pl(wp, 'time') + '</b> over.</p>'
        + '</div>'
        + '<div class="blk" style="bottom:236px">'
        +   '<p class="p in" style="--d:3">' + (t.cacheHitRate >= 50 ? '<b>' + esc(t.cacheHitRate) + '%</b> served straight from cache, keeping huge codebase reads effortless.' : 'Fresh context streamed at <b>' + big(tokPerPrompt) + ' tokens</b> per prompt.') + '</p>'
        +   '<div class="rows m in" style="--d:4">'
        +     '<div><span>Input context</span><b>' + big(t.inputTokens) + '</b></div>'
        +     '<div><span>Cached reads</span><b>' + big(t.cacheReadTokens) + '</b></div>'
        +     '<div><span>Generated output</span><b>' + big(t.outputTokens) + '</b></div>'
        +     '<div><span>Average per session</span><b>' + big(tokPerSession) + '</b></div>'
        +   '</div>'
        + '</div>'
    },
    {
      fb: 'radial-gradient(circle at 60% 34%, #060911 0 15%, #f2f7ff 16%, #7fb0ff 21%, #1a6dff 32%, #0a1438 48%, #060911)',
      html: '<svg class="dial" viewBox="0 0 1080 1920" role="img" aria-label="Prompts by hour of day, peak at ' + esc(hr(ph)) + '">'
        + '<circle cx="' + DIAL.x + '" cy="' + DIAL.y + '" r="' + (DIAL.r + 34) + '"/>'
        + act.hourlyPrompts.map((v, h) => {
            const a = h / 24 * Math.PI * 2 - Math.PI / 2, c = Math.cos(a), s = Math.sin(a), r0 = DIAL.r + 34, r1 = r0 + 10 + 200 * v / hMax;
            return '<line class="' + (h === ph ? 'pk' : '') + '" style="--h:' + h + '" x1="' + (DIAL.x + c * r0).toFixed(1) + '" y1="' + (DIAL.y + s * r0).toFixed(1) + '" x2="' + (DIAL.x + c * r1).toFixed(1) + '" y2="' + (DIAL.y + s * r1).toFixed(1) + '"/>'
              + (h === ph ? '<text class="pk" x="' + (DIAL.x + c * (r1 + 34)).toFixed(1) + '" y="' + (DIAL.y + s * (r1 + 34)).toFixed(1) + '" style="text-anchor:' + (c < -.3 ? 'end' : c > .3 ? 'start' : 'middle') + '">' + esc(hr(ph)) + '</text>' : '');
          }).join('')
        + [[0, '00'], [6, '06'], [12, '12'], [18, '18']].map(([h, l]) => {
            const a = h / 24 * Math.PI * 2 - Math.PI / 2;
            return '<text x="' + (DIAL.x + Math.cos(a) * (DIAL.r - 6)).toFixed(1) + '" y="' + (DIAL.y + Math.sin(a) * (DIAL.r - 6)).toFixed(1) + '">' + l + '</text>';
          }).join('')
        + '</svg>'
        + '<div class="blk" style="bottom:236px">'
        +   '<p class="m in">Peak hour · ' + nf(act.hourlyPrompts[ph] || 0) + ' ' + pl(act.hourlyPrompts[ph] || 0, 'prompt') + '</p>'
        +   '<div class="in" style="--d:1;font-size:300px;margin:14px 0 0 -18px;white-space:nowrap;line-height:.9"><span class="n" style="display:inline">' + esc(hr(ph).split(' ')[0]) + '</span><span class="t" style="font-size:.36em;margin-left:.2em">' + esc(hr(ph).split(' ')[1]) + '</span></div>'
        +   '<p class="p in" style="--d:2;margin-top:34px"><b>' + esc(owl) + '.</b> ' + esc(OWL[owl]) + '</p>'
        +   '<div class="spec m in" style="--d:3">'
        +     '<span>Longest streak</span><b>' + nf(act.longestStreak) + ' ' + pl(act.longestStreak, 'day') + '</b>'
        +     '<span>Busiest weekday</span><b>' + esc(act.peakWeekday) + '</b>'
        +     '<span>Record day</span><b>' + (act.busiestDay ? esc(dayFmt(act.busiestDay.date)) + ' · ' + nf(act.busiestDay.prompts) + ' ' + pl(act.busiestDay.prompts, 'prompt') : '—') + '</b>'
        +   '</div>'
        + '</div>'
    },
    {
      fb: 'repeating-linear-gradient(96deg, #060911 0 7%, #072f8f 11%, #1a6dff 13.5%, #0c101a 16% 21%)',
      fs: 'linear-gradient(90deg, rgba(6,9,17,.88) 30%, rgba(6,9,17,.45))',
      html: '<div class="blk" style="top:236px">'
        + '<p class="m in">Where the year went · by sessions</p>'
        + '<ol class="pl" style="margin-top:34px">'
        + (projs.length ? projs.map((p, k) => '<li class="in" style="--d:' + (k + 1) + '"><span class="m">' + pad(k + 1) + ' · ' + nf(p.sessions) + ' ' + pl(p.sessions, 'session') + '</span><span class="t fit" style="font-size:' + ([118, 64, 58, 52, 46][k] || 44) + 'px">' + esc(projLabel(p.name, k)) + '</span></li>').join('') : '<li class="in"><span class="t" style="font-size:56px">Local sessions</span></li>')
        + '</ol>'
        + '</div>'
        + '<div class="blk" style="bottom:236px">'
        +   '<p class="m in" style="--d:6">Lead instrument</p>'
        +   '<div class="n fit in" style="--d:7;font-size:112px;margin-top:16px">' + esc(T0.name) + '</div>'
        +   '<p class="p in" style="--d:8;margin-top:22px">called <b>' + nf(T0.count) + '</b> times — <b>' + toolPct + '%</b> of all tool calls.</p>'
        +   (T1 ? '<p class="m fit in" style="--d:9;margin-top:26px">With ' + tools.slice(1).map(x => '<b>' + esc(x.name) + '</b> ' + nf(x.count)).join(' · ') + '</p>' : '')
        + '</div>'
    },
    {
      fb: 'conic-gradient(from 40deg at 50% 36%, #7fb0ff, #1a6dff, #4285f4, #8b6eff, #060911, #34a853, #1a6dff, #7fb0ff)',
      fs: 'linear-gradient(180deg, transparent 40%, rgba(6,9,17,.92) 64%)',
      html: buildAuraEmblem(D.aura.id)
        + '<div class="blk" style="bottom:236px">'
        +   '<p class="m in" style="--d:1">Your aura</p>'
        +   '<h2 class="in" style="--d:1;margin-top:20px">' + (archHead ? '<span class="t" style="display:block;font-size:80px">' + esc(archHead) + '</span>' : '') + '<span class="n fit" style="font-size:140px;margin-top:6px;line-height:1">' + esc(archTail) + '</span></h2>'
        +   '<p class="p in" style="--d:2;margin-top:24px;max-width:800px">' + esc(D.aura.subtitle) + '</p>'
        +   '<div class="rows m in" style="--d:3">'
        +     '<div><span>Subagent swarms</span><b>' + N(t.subagentSessions) + ' · depth ' + nf(t.maxNestingDepth) + '</b></div>'
        +     '<div><span>Total tool calls</span><b>' + N(t.totalToolCalls) + '</b></div>'
        +     (topCat ? '<div><span>Primary focus</span><b>' + esc(topCat.category) + ' · ' + esc(topCat.percentage) + '%</b></div>' : '<div><span>Daily cadence</span><b>' + nf(perDay) + ' / day</b></div>')
        +   '</div>'
        + '</div>'
    },
    {
      fb: 'conic-gradient(from 250deg at 40% 20%, #1a6dff, #4285f4, #8b6eff, #051752, #1a6dff)',
      fs: 'linear-gradient(180deg, transparent 30%, #060911 42%)',
      html: '<div class="blk" style="top:226px">'
        + '<p class="m in" style="color:var(--ice)">My year in Antigravity</p>'
        + '<div class="n fit in" style="--d:1;font-size:320px;margin:20px 0 0 -18px">' + esc(D.year) + '</div>'
        + '</div>'
        + '<div class="blk" style="top:776px">'
        +   '<h2 class="t fit in" style="--d:2;font-size:84px">' + esc(D.aura.name) + '</h2>'
        +   '<p class="p in" style="--d:2;margin-top:18px;font-size:29px">' + esc(D.aura.subtitle) + '</p>'
        +   '<p class="sum-p in" style="--d:3;margin-top:44px;padding-top:40px;border-top:1px solid var(--line)"><b>' + nf(t.userPrompts) + '</b> ' + pl(t.userPrompts, 'prompt') + '. <b>' + big(t.totalTokens) + '</b> tokens. <b>' + esc(t.cacheHitRate) + '%</b> cache hit. <b>' + nf(act.activeDays) + '</b> active ' + pl(act.activeDays, 'day') + '. A <b>' + nf(act.longestStreak) + '-day</b> streak. Peaks at <b>' + esc(hr(ph)) + '</b>.</p>'
        +   '<div class="cols m in" style="--d:4;margin-top:44px;padding-top:30px;border-top:1px solid var(--line)">'
        +     '<div><p>Top workspaces</p><ol>' + (projs.length ? projs.map((p, k) => '<li>' + pad(k + 1) + ' ' + esc(projLabel(p.name, k)) + '</li>').join('') : '<li>—</li>') + '</ol></div>'
        +     '<dl><dt>Top Tool</dt><dd>' + esc(T0.name) + '</dd><dt>Subagents</dt><dd>' + nf(t.subagentSessions) + ' runs</dd><dt>Peak Day</dt><dd>' + esc(act.peakWeekday) + '</dd></dl>'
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
const vec3 OBS=vec3(.031,.039,.059), NAVY=vec3(.051,.141,.420), AZUR=vec3(.169,.498,1.000);
const vec3 CYAN=vec3(.498,.725,1.000), GRN=vec3(.204,.698,.384), AMB=vec3(.984,.737,.055);
const vec3 COR=vec3(.918,.282,.224), VIO=vec3(.565,.388,.969), ICE=vec3(.957,.969,.988);
float h1(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+1.), f.x), f.y); }
vec2 flow(vec2 p, float t, float a, float k){
  for (int i = 1; i < 6; i++){ float f = float(i);
    p.x += a/f * sin(f*k*p.y + t + f*1.7);
    p.y += a/f * cos(f*k*p.x + t*.8 + f*2.3); }
  return p; }
float streak(float x, float e){ return pow(.5 + .5*sin(x), e); }

vec3 s0(vec2 q, float t){
  vec2 w = flow(q*vec2(1.25,1.0) + vec2(.35,.15), t*.22, .52, 1.7);
  float f = sin(w.x*1.7 + w.y*1.15), g = sin(w.y*2.4 - w.x*.8 + f*1.6);
  // ~60% Antigravity Blue majority, ~12% Coral Red + ~12% Amber Gold, ~8% Emerald + ~8% Violet
  vec3 c = mix(NAVY*.85, AZUR*.95, .45 + .55*g);
  c = mix(c, VIO*.72, smoothstep(.62, .96, q.x) * .42);
  c = mix(c, GRN*.78, smoothstep(.78, .28, q.x) * smoothstep(.18, .65, q.y) * .28);
  vec3 rc = mix(NAVY, AZUR, .55 + .45*g);
  rc = mix(rc, COR*.95, smoothstep(.58, .92, q.x) * smoothstep(.25, .85, f) * .52);
  rc = mix(rc, AMB*.95, smoothstep(.72, .98, f) * smoothstep(.42, .88, 1. - q.y*.6) * .45);
  rc = mix(rc, CYAN, smoothstep(.58, 1., f) * .68);
  c = mix(c, rc, smoothstep(.0, .56, f));
  c += mix(COR, AMB, smoothstep(.35, .75, q.x)) * pow(max(0., 1. - abs(f + .24)*3.4), 3.0) * .42;
  c += ICE * streak(w.x*4.2 + w.y*3.1 + g*2.2, 16.) * .28;
  float sh = smoothstep(1.62, .78, q.y + (1.-q.x)*.42);
  return mix(OBS, c, sh); }
vec3 s1(vec2 q, float t){
  vec2 w = flow(q + vec2(2.,.5), t*.2, .2, 1.25);
  float u = 1. - (w.y - .3*w.x + .24) / 1.6;
  vec3 c = OBS;
  c = mix(c, NAVY*.95, smoothstep(.45, .60, u));
  c = mix(c, AZUR, smoothstep(.55, .80, u));
  c = mix(c, mix(GRN*.85, VIO*.85, .5 + .5*sin(w.x*2.4)), smoothstep(.78, .90, u) * .45);
  c = mix(c, COR*.95, smoothstep(.86, 1.02, u) * smoothstep(.2, .85, q.x) * .78);
  c = mix(c, AMB*.95, smoothstep(.93, 1.12, u) * (1. - smoothstep(.35, .85, q.x)*.45));
  c += ICE * .22 * exp(-length(q - vec2(.92, .48))*3.);
  return c; }
vec3 s2(vec2 q, float t){
  vec2 w = flow(q, t*.2, .035, 2.2);
  float v = w.y*.62 + w.x*.3;
  vec3 c = mix(ICE, mix(ICE, CYAN, .25), smoothstep(.2, .55, v));
  c = mix(c, OBS, smoothstep(.42, .74, v));
  vec2 ce = vec2(.65 + .02*sin(t*.3), .68 + .02*cos(t*.24)), d = w - ce;
  float r = length(d);
  vec3 oc = mix(NAVY, AZUR, smoothstep(.3, -.3, d.y));
  oc = mix(oc, VIO*.85, smoothstep(.05, .36, d.x) * .42);
  oc = mix(oc, GRN*.85, smoothstep(.1, -.32, d.x) * .35);
  oc = mix(oc, COR*.95, smoothstep(.08, -.28, d.y) * smoothstep(-.05, .28, d.x) * .72);
  oc = mix(oc, AMB*.95, smoothstep(.15, -.34, d.y) * (1. - smoothstep(-.1, .2, d.x)*.5) * .62);
  oc *= mix(1., .16, smoothstep(-.02, .36, d.y - d.x*.15));
  c = mix(c, oc, smoothstep(.43, .2, r));
  c += ICE * .15 * smoothstep(.12, .0, length(d + vec2(.12, .14)));
  return c; }
vec3 s3(vec2 q, float t){
  vec2 ce = vec2(0.6019, 0.6111), d = flow(q, t*.2, .012, 4.) - ce;
  float r = length(d), a = atan(d.y, d.x), R0 = 0.2778;
  float n = .5 + .5*sin(a*3. + t*.25 + 1.3*sin(a*5. - t*.2)), m = .5 + .5*sin(a - 2.2 + .5*sin(t*.1));
  float I = r > R0 ? exp(-(r - R0) * (3.2 + 7.*n)) : exp(-(R0 - r) * 46.);
  I *= .35 + .65*m;
  float ang = .5 + .5*sin(a + t*.12);
  vec3 c = mix(OBS, mix(NAVY, VIO*.35, ang), smoothstep(.2, 1.7, q.y)*.48);
  c = mix(c, mix(COR*.78, VIO*.72, smoothstep(.2, .8, sin(a + .6)*.5 + .5)), smoothstep(.02, .28, I));
  c = mix(c, AZUR, smoothstep(.20, .58, I));
  c = mix(c, mix(AZUR, GRN*.85, .22), smoothstep(.46, .70, I));
  c = mix(c, mix(AMB, COR, .5 + .5*cos(a)), smoothstep(.60, .82, I) * .55);
  c = mix(c, CYAN, smoothstep(.74, .92, I));
  c = mix(c, ICE, smoothstep(.88, 1., I));
  return c; }
vec3 s4(vec2 q, float t){
  vec2 w = flow(mat2(.94, .34, -.34, .94) * q * vec2(1., .5) + vec2(.2, 0.), t*.2, .3, 1.5);
  float x = w.x*5.5 + 1.7*sin(w.y*1.9) - 2.1, f = .5 + .5*sin(x), g = .5 + .5*sin(w.y*1.5 + x*.35);
  float lit = smoothstep(-.3, .75, q.x + .12*sin(q.y*1.7 + 1.)) * (.6 + .4*smoothstep(1.78, .3, q.y));
  vec3 fold = mix(NAVY*.95, VIO*.65, f * .55);
  fold = mix(fold, AZUR, smoothstep(.30, .88, f) * .9);
  fold = mix(fold, GRN*.72, smoothstep(.25, .85, g) * smoothstep(.5, .95, 1. - q.y*.5) * .28);
  fold = mix(fold, mix(COR*.9, AMB*.9, g), pow(f, 6.5) * .68);
  fold = mix(fold, CYAN, pow(f, 10.) * .75);
  fold += ICE * pow(.5 + .5*sin(x + 2.5), 18.) * .36 + ICE * streak(x*2. + w.y*3., 22.) * .14;
  return mix(OBS, fold, lit); }
vec3 s5(vec2 q, float t){
  vec2 d = q - vec2(.50, .58); float r = length(d), a = atan(d.y, d.x) + 1.5/(r*3. + .4) - t*.12;
  vec2 w = flow(vec2(cos(a), sin(a)) * r * 2.4, t*.2, .34, 1.9);
  float f = .5 + .5*sin(w.x*2.6 + w.y*1.9), g = .5 + .5*sin(w.y*3.1 - w.x*1.3 + f*2.);
  float qang = atan(d.y, d.x);
  vec3 c = mix(NAVY*.9, AZUR, .45 + .55*f);
  c = mix(c, COR*.92, smoothstep(.35, .95, sin(qang + 0.5)*.5 + .5) * .52);
  c = mix(c, AMB*.92, smoothstep(.40, .95, cos(qang - 0.9)*.5 + .5) * .48);
  c = mix(c, GRN*.82, smoothstep(.55, .98, sin(qang + 2.4)*.5 + .5) * .32);
  c = mix(c, VIO*.82, smoothstep(.55, .98, cos(qang + 2.1)*.5 + .5) * .30);
  c += ICE * streak(w.x*5. + w.y*3. + g*3., 14.) * .26;
  c = mix(c, mix(CYAN, ICE, .55), exp(-r*13.) * .84);
  c += ICE * streak(w.x*7. - w.y*4. + f*4., 20.) * .18;
  float fall = smoothstep(.72, .2, r) * smoothstep(1.2, .78, q.y);
  return mix(OBS, c, fall); }
vec3 s6(vec2 q, float t){
  vec2 w = flow(mat2(.8, -.6, .6, .8) * q * 1.15 + vec2(1.7,.4), t*.2, .5, 1.6);
  float f = .5 + .5*sin(w.x*1.6 + w.y*1.2), g = .5 + .5*sin(w.y*2.2 - w.x + f*3.);
  vec3 c = mix(NAVY*.95, AZUR, .4 + .6*g);
  c = mix(c, VIO*.75, smoothstep(.5, .95, q.x) * .36);
  c = mix(c, GRN*.78, smoothstep(.6, .15, q.x) * smoothstep(.2, .65, f) * .30);
  c = mix(c, mix(COR*.92, AMB*.92, smoothstep(.1, .85, q.x)), smoothstep(.42, .88, f) * .56);
  c += CYAN * pow(max(0., 1. - abs(f - .3)*4.), 3.) * .34;
  c += ICE * streak(w.x*4. + w.y*3. + g*2., 18.) * .28;
  float m = smoothstep(.74, .56, q.y + .05*sin(w.x*2.));
  return mix(OBS, c, m); }
vec3 scene(int i, vec2 q, float t){
  if (i == 0) return s0(q, t); if (i == 1) return s1(q, t); if (i == 2) return s2(q, t); if (i == 3) return s3(q, t);
  if (i == 4) return s4(q, t); if (i == 5) return s5(q, t); return s6(q, t); }
void main(){
  vec2 uv = gl_FragCoord.xy / R; uv.y = 1. - uv.y;
  vec2 q = vec2(uv.x, uv.y * R.y / R.x);
  vec3 c = K >= 1. ? scene(B, q, T) : K <= 0. ? scene(A, q, T) : mix(scene(A, q, T), scene(B, q, T), K);
  vec2 gp = gl_FragCoord.xy / max(1., R.x / 1080. * 1.7) + G * vec2(37.1, 17.3);
  float g = .62*vn(gp) + .38*h1(gl_FragCoord.xy + G*7.7);
  vec3 gc = vec3(g) + .35*(vec3(h1(gp + 3.1), h1(gp + 5.7), h1(gp + 9.2)) - .5);
  float l = dot(c, vec3(.3, .59, .11));
  c += (gc - .5) * (.03 + .05*l*(1. - l)*4.);
  o = vec4(clamp(c, 0., 1.), 1.); }\`;

${buildCanvasExportScript()}

const cv = document.getElementById('gl');
let gl = null, U = {}, sA = 0, sB = 0, mixT0 = -1e9, dirty = true, lastDraw = 0;
try {
  gl = /[?&]nogl/.test(location.search) ? null : cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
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
  if (!dirty && (RM || now - lastDraw < 32)) return;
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
const emptyWrap = document.getElementById('empty-wrap');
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
    e.style.fontSize = e.dataset.fs ??= e.style.fontSize;
    let fs = parseFloat(getComputedStyle(e).fontSize);
    while (e.scrollWidth > e.clientWidth + 2 && fs > 20) { fs *= .96; e.style.fontSize = fs + 'px'; }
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
    '<section class="card" style="--fb:' + c.fb + ';--fs:' + (c.fs || 'none') + '" aria-roledescription="slide" aria-label="' + (k + 1) + ' of ' + META.length + '" aria-hidden="true">' + c.html + '</section>'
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

function fit() {
  const phone = innerWidth < 700;
  html.classList.toggle('phone', phone);
  const gap = phone || SHOT ? 0 : 56;
  const s = Math.min(innerWidth / 1080, (innerHeight - gap * 2) / 1920);
  stage.style.transform = 'translate(-50%,-50%) scale(' + Math.max(0.15, s) + ')';
  const w = Math.max(2, Math.min(1080, Math.round(1080 * s * Math.min(devicePixelRatio || 1, 1.5))));
  if (cv.width !== w) { cv.width = w; cv.height = Math.round(w * 16 / 9); dirty = true; }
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
  drawGl(now);
  requestAnimationFrame(tick);
}

async function renderCardPngCanvas() {
  if (document.fonts && document.fonts.ready) {
    try { await document.fonts.ready; } catch {}
  }
  if (!gl) return drawWrappedCardToCanvas(DATA, cur, redactNames);
  const card = cards[cur], o = stage.getBoundingClientRect(), s = o.width / 1080;
  const X = r => (r.left - o.left) / s, Yy = r => (r.top - o.top) / s;
  card.getAnimations({ subtree: true }).forEach(a => a.finish());
  card.querySelectorAll('.cnt').forEach(c => { c.textContent = F[c.dataset.f](+c.dataset.v); });
  const out = document.createElement('canvas'); out.width = 1080; out.height = 1920;
  const x = out.getContext('2d'), w0 = cv.width;
  cv.width = 1080; cv.height = 1920; sA = sB = cur; paint(performance.now(), 1); x.drawImage(cv, 0, 0);
  cv.width = w0; cv.height = Math.round(w0 * 16 / 9); dirty = true;
  const font = cs => cs.fontStyle + ' ' + cs.fontWeight + ' expanded ' + cs.fontSize + ' ' + cs.fontFamily;
  const applyCanvasFont = (cs) => {
    x.font = font(cs);
    if ('fontStretch' in x) x.fontStretch = 'expanded';
  };
  const rg = document.createRange();
  for (const root of [document.getElementById('mark'), document.getElementById('site'), document.getElementById('credit'), card]) {
    if (!root) continue;
    for (const e of root.querySelectorAll('*')) {
      if (e.closest('svg')) continue;
      const cs = getComputedStyle(e), r = e.getBoundingClientRect();
      for (const [side, y] of [['Top', Yy(r)], ['Bottom', (r.bottom - o.top) / s - 1]]) {
        const bw = parseFloat(cs['border' + side + 'Width']);
        if (bw) { x.fillStyle = cs['border' + side + 'Color']; x.fillRect(X(r), y, r.width / s, bw); }
      }
    }
    for (const svg of root.querySelectorAll('svg')) {
      const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, k = r.width / s / vb.width;
      x.save(); x.translate(X(r), Yy(r)); x.scale(k, k); x.translate(-vb.x, -vb.y);
      if (svg.hasAttribute('data-ag-logo')) {
        const agPath = new Path2D('M50 7C61 7 68 25 76 54C81 71 88 83 94 89C97 92 93 96 89 93C74 82 66 64 50 64C34 64 26 82 11 93C7 96 3 92 6 89C12 83 19 71 24 54C32 25 39 7 50 7Z');
        x.save();
        x.clip(agPath);
        const gb = x.createRadialGradient(50, 88, 0, 50, 88, 85); gb.addColorStop(0, '#2b8cff'); gb.addColorStop(1, '#1a6dff'); x.fillStyle = gb; x.fillRect(0, 0, 100, 100);
        const gg = x.createRadialGradient(26, 40, 0, 26, 40, 46); gg.addColorStop(0, 'rgba(52,199,89,0.95)'); gg.addColorStop(1, 'rgba(52,199,89,0)'); x.fillStyle = gg; x.fillRect(0, 0, 100, 100);
        const gr = x.createRadialGradient(70, 32, 0, 70, 32, 42); gr.addColorStop(0, 'rgba(234,67,53,0.95)'); gr.addColorStop(1, 'rgba(234,67,53,0)'); x.fillStyle = gr; x.fillRect(0, 0, 100, 100);
        const gy = x.createRadialGradient(48, 14, 0, 48, 14, 36); gy.addColorStop(0, '#fbbc04'); gy.addColorStop(1, 'rgba(251,188,4,0)'); x.fillStyle = gy; x.fillRect(0, 0, 100, 100);
        x.restore();
        x.restore();
        continue;
      }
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
      const p = n.parentElement; if (p.closest('svg,.sr')) continue;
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
  if (APP_MODE === 'desktop' || !DATA || !cards.length) return;
  if (prewarmTimer) clearTimeout(prewarmTimer);
  const targetIdx = cur;
  const targetRedact = redactNames;
  prewarmTimer = setTimeout(async () => {
    if (cur !== targetIdx || redactNames !== targetRedact || !DATA) return;
    try {
      const canvas = await renderCardPngCanvas();
      if (cur !== targetIdx || redactNames !== targetRedact) return;
      const fileName = 'antigravity-wrapped-' + DATA.year + '-' + pad(targetIdx + 1) + '.png';
      prewarmedShare = { key: targetIdx + ':' + targetRedact, file: canvasToPngFile(canvas, fileName) };
    } catch {}
  }, 550);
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

const loadingWrap = document.getElementById('loading-wrap');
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
  toolCategories: [{ category: 'Reading & Search', count: 19200, percentage: 39.2 }],
  activity: { activeDays: 164, longestStreak: 38, currentStreak: 12, peakHour: 22, peakWeekday: 'Thu', busiestDay: { date: '2026-10-14', prompts: 94 }, hourlyPrompts: [110,64,28,12,8,14,42,95,140,190,215,185,170,205,224,198,182,165,154,178,240,310,386,270] },
  marathon: { steps: 248 },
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
