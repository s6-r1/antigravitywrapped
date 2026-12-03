/**
 * Returns the complete CSS for the Antigravity Wrapped story deck.
 * Mirrors the minimal poster aesthetic of claude-wrapped (MIT, Rald Helbiro / potakaaa)
 * with Antigravity / Google OKLCH colors and Google Fonts (Roboto Flex & Google Sans).
 *
 * @param {{ allowGoogleFonts?: boolean, localFonts?: boolean }} [options]
 * @returns {string}
 */
export function buildDeckStyles(options = {}) {
  const localFontFaces = options.localFonts
    ? `
@font-face {
  font-family: 'Google Sans Flex';
  font-style: normal;
  font-weight: 200 800;
  font-stretch: 75% 135%;
  font-display: swap;
  src: url('./fonts/google-sans-flex-latin.woff2') format('woff2');
}
@font-face {
  font-family: 'Roboto Flex';
  font-style: normal;
  font-weight: 200 900;
  font-stretch: 64% 150%;
  font-display: swap;
  src: url('./fonts/roboto-flex-latin.woff2') format('woff2');
}
@font-face {
  font-family: 'Google Sans';
  font-style: normal;
  font-weight: 400 700;
  font-display: swap;
  src: url('./fonts/google-sans-latin.woff2') format('woff2');
}
`
    : '';

  const fontStack =
    options.allowGoogleFonts || options.localFonts
      ? "'Google Sans Flex', 'Google Sans', 'Roboto Flex', system-ui, -apple-system, sans-serif"
      : "'Google Sans Flex', 'Google Sans', 'Roboto Flex', 'Segoe UI Variable Display', 'SF Pro Display', system-ui, -apple-system, sans-serif";

  return `
${localFontFaces}
:root {
  --page: #080a0f;
  --card: #0e1118;
  --ice: #f4f7fc;
  --ink: #0a0f18;
  --azure: #2b7fff;
  --cyan: #7fb0ff;
  --green: #34a853;
  --amber: #fbbc04;
  --coral: #ea4335;
  --violet: #8b6eff;
  --muted: rgba(244, 247, 252, 0.76);
  --line: rgba(244, 247, 252, 0.24);
  --font-ui: ${fontStack};
  --font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  color-scheme: dark;
}

@supports (color: oklch(0.5 0.1 255)) {
  :root {
    --page: oklch(0.13 0.01 255);
    --card: oklch(0.17 0.012 255);
    --ice: oklch(0.97 0.008 255);
    --ink: oklch(0.14 0.02 258);
    --azure: oklch(0.60 0.21 258);
    --cyan: oklch(0.76 0.12 254);
    --green: oklch(0.66 0.17 148);
    --amber: oklch(0.82 0.17 82);
    --coral: oklch(0.63 0.21 28);
    --violet: oklch(0.62 0.20 282);
  }
}

*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

[hidden] {
  display: none !important;
}

html, body {
  height: 100dvh;
  overflow: hidden;
  background: var(--page);
  -webkit-tap-highlight-color: transparent;
}

html.phone body {
  background: var(--card);
}

body {
  font-family: var(--font-ui);
  font-stretch: expanded;
  font-variation-settings: 'wdth' 125;
  color: var(--ice);
  -webkit-font-smoothing: antialiased;
}

/* 1080x1920 master poster stage */
#stage {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 1080px;
  height: 1920px;
  transform-origin: 50% 50%;
  overflow: hidden;
  background: var(--card);
  box-shadow: 0 50px 140px rgba(0, 0, 0, 0.65);
}

.phone #stage, .shot #stage {
  box-shadow: none;
}

#gl {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}

.nogl #gl {
  display: none;
}

#deck {
  position: absolute;
  inset: 0;
}

.card {
  position: absolute;
  inset: 0;
  overflow: hidden;
  visibility: hidden;
  opacity: 0;
  transition: opacity 0.24s ease, visibility 0s 0.24s;
}

.card.on {
  visibility: visible;
  opacity: 1;
  transition: opacity 0.28s cubic-bezier(0.2, 0.8, 0.2, 1) 0.04s;
}

.card:not(.on) * {
  animation-play-state: paused !important;
}

/* 35mm film grain sits above type so typography looks printed into the gradient */
.grain {
  position: absolute;
  inset: 0;
  z-index: 8;
  pointer-events: none;
  background-size: 600px 600px;
}

#bars {
  position: absolute;
  z-index: 7;
  top: 44px;
  left: 84px;
  right: 84px;
  display: flex;
  gap: 8px;
}

#bars i {
  flex: 1;
  height: 3px;
  background: rgba(242, 247, 255, 0.28);
  overflow: hidden;
  transition: background 0.5s;
}

#bars b {
  display: block;
  height: 100%;
  background: var(--ice);
  transform: scaleX(0);
  transform-origin: left;
  transition: background 0.5s;
}

.frame {
  position: absolute;
  z-index: 4;
  top: 78px;
  left: 84px;
  right: 84px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 24px;
  font-weight: 400;
  line-height: 1;
  letter-spacing: 0;
  color: var(--ice);
  transition: color 0.5s;
}

.frame span {
  display: flex;
  align-items: center;
  gap: 14px;
}

.credit {
  position: absolute;
  z-index: 4;
  right: 84px;
  bottom: 96px;
  display: flex;
  align-items: center;
  gap: 18px;
  font-size: 20px;
  font-weight: 300;
  line-height: 1;
  letter-spacing: 0.01em;
  color: rgba(242, 247, 255, 0.7);
}

.credit i {
  width: 54px;
  border-top: 1px solid rgba(242, 247, 255, 0.48);
}

.credit b {
  font-weight: 400;
  color: var(--ice);
}

.credit.site {
  right: auto;
  left: 84px;
}

.lt .frame { color: var(--ink); }
.lt #bars i { background: rgba(10, 15, 28, 0.24); }
.lt #bars b { background: var(--ink); }

.nav {
  position: absolute;
  z-index: 6;
  top: 0;
  bottom: 0;
  background: none;
  border: 0;
  cursor: pointer;
  -webkit-user-select: none;
  user-select: none;
}

.nav.prev { left: 0; width: 30%; }
.nav.next { right: 0; width: 70%; }

.nav:focus-visible {
  outline: 4px solid var(--cyan);
  outline-offset: -16px;
}

/* Floating bottom dock below 1080x1920 stage */
.bottom-actions {
  position: fixed;
  z-index: 10;
  left: 50%;
  bottom: max(12px, env(safe-area-inset-bottom));
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: calc(100vw - 24px);
  overflow-x: auto;
  scrollbar-width: none;
  padding: 4px 12px;
  border-radius: 999px;
  background: rgb(14 17 24 / 0.82);
  border: 1px solid rgb(255 255 255 / 0.14);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
}

#share, .share-like {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 38px;
  padding: 0 10px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--ice);
  font-family: var(--font-ui);
  font-size: 13px;
  font-weight: 400;
  line-height: 1;
  letter-spacing: 0.01em;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 0.2s, color 0.2s;
}

#share:hover, .share-like:hover {
  background: rgb(255 255 255 / 0.1);
}

.share-like[aria-pressed="true"] {
  background: rgb(43 127 255 / 0.24);
  color: #fff;
}

#share span, .share-like span {
  padding-bottom: 2px;
  border-bottom: 1px solid rgb(244 247 252 / 0.35);
}

.bottom-actions .dock-sep {
  width: 1px;
  height: 18px;
  background: rgb(255 255 255 / 0.16);
}

.dock-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--ice);
  cursor: pointer;
  transition: background-color 0.2s;
}

.dock-icon-btn:hover {
  background: rgb(255 255 255 / 0.12);
}

.shot .bottom-actions, .shot .back-pill {
  display: none;
}

.back-pill {
  position: fixed;
  z-index: 15;
  top: max(14px, env(safe-area-inset-top));
  left: max(16px, env(safe-area-inset-left));
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 38px;
  padding: 0 14px 0 11px;
  border-radius: 999px;
  background: rgb(14 17 24 / 0.82);
  border: 1px solid rgb(255 255 255 / 0.14);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  color: var(--ice);
  font-family: var(--font-ui);
  font-size: 13px;
  font-weight: 400;
  text-decoration: none;
  transition: background-color 0.2s, border-color 0.2s;
}
.back-pill:hover {
  background: rgb(255 255 255 / 0.12);
  border-color: rgb(255 255 255 / 0.26);
}

:where(button, a):focus-visible {
  outline: 2px solid var(--cyan);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: no-preference) {
  .on .in {
    animation: rise 1s cubic-bezier(0.2, 0.8, 0.2, 1) both;
    animation-delay: calc(var(--d, 0) * 120ms + 250ms);
  }
  .on .dial line {
    animation: draw 0.6s both;
    animation-delay: calc(var(--h) * 40ms + 300ms);
  }
  .on .aura-spin {
    animation: spinSlow 42s linear infinite;
  }
}

@keyframes rise {
  from { opacity: 0; transform: translateY(28px); }
}

@keyframes draw {
  from { opacity: 0; }
}

@keyframes spinSlow {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.fit { display: block; white-space: nowrap; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.rm *, .rm *::before, .rm *::after { animation: none !important; transition: none !important; }

/* Sculptural editorial typography directly on the gradient */
.blk { position: absolute; left: 84px; right: 84px; }
.m { font-size: 26px; font-weight: 400; line-height: 1.55; letter-spacing: -0.005em; color: rgba(242, 247, 255, 0.84); }
.m b { font-weight: 400; color: var(--ice); }
.t { font-weight: 300; letter-spacing: -0.045em; line-height: 0.98; }
.n { display: block; font-weight: 300; letter-spacing: -0.065em; line-height: 0.9; white-space: nowrap; font-variant-numeric: tabular-nums; }
.p { font-weight: 300; font-size: 31px; line-height: 1.52; letter-spacing: -0.015em; color: var(--muted); }
.p b, .p i { font-weight: 400; color: var(--ice); }
.ink, .ink .m { color: var(--ink); }
.ink .p { color: rgba(10, 15, 28, 0.74); }
.ink b, .ink i, .ink .p b, .ink .p i { color: var(--ink); font-weight: 500; }
.arrow { display: flex; align-items: center; gap: 22px; margin-top: 54px; }
.arrow svg { flex: none; }

/* 2 prompts */
.rows { margin-top: 44px; }
.rows div { display: flex; justify-content: space-between; align-items: baseline; padding: 17px 0; border-top: 1px solid var(--line); }
.rows b { font-weight: 300; font-size: 40px; letter-spacing: -0.045em; font-variant-numeric: tabular-nums; }

/* 4 dial */
.dial { position: absolute; inset: 0; width: 1080px; height: 1920px; }
.dial line { stroke: rgba(242, 247, 255, 0.85); stroke-width: 2; }
.dial line.pk { stroke: var(--ice); stroke-width: 4; }
.dial circle { fill: none; stroke: rgba(242, 247, 255, 0.5); stroke-width: 1.5; }
.dial text { fill: var(--muted); font-size: 23px; font-weight: 400; text-anchor: middle; dominant-baseline: middle; }
.dial text.pk { fill: var(--ice); font-size: 27px; }
.spec { display: grid; grid-template-columns: auto 1fr; gap: 2px 44px; margin-top: 30px; }

/* 5 projects */
.pl { list-style: none; }
.pl li { margin-top: 26px; }
.pl li:first-child { margin-top: 0; padding-bottom: 30px; border-bottom: 1px solid var(--line); }
.pl .t { line-height: 1.14; padding-bottom: 0.04em; }

/* 6 aura emblem centered cleanly on shader scene 5 vortex (540, 626) */
.aura-emblem {
  position: absolute;
  left: 270px;
  top: 356px;
  width: 540px;
  height: 540px;
  color: var(--ice);
}

/* 7 summary */
.sum-p { font-weight: 300; font-size: 52px; line-height: 1.24; letter-spacing: -0.045em; color: rgba(242, 247, 255, 0.62); }
.sum-p b { font-weight: 400; color: var(--ice); }
.cols { display: grid; grid-template-columns: 1.25fr 1fr; gap: 0 60px; }
.cols ol { list-style: none; }
.cols li, .cols dd { color: var(--ice); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cols dd { margin-bottom: 10px; }

/* CSS fallback when WebGL2 is missing */
.nogl .card::before { content: ''; position: absolute; inset: -12%; background: var(--fb); filter: blur(60px); }
.nogl .card::after { content: ''; position: absolute; inset: 0; background: var(--fs, none); }
.nogl .card > * { z-index: 1; }

/* Native <dialog> for QR phone transfer */
dialog.qr-modal {
  margin: auto;
  max-width: 440px;
  width: calc(100% - 32px);
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--card);
  color: var(--ice);
  padding: 26px;
  font-size: 14px;
  line-height: 1.55;
}
dialog.qr-modal::backdrop { background: rgba(6, 9, 17, 0.84); }
.qr-head { display: flex; justify-content: space-between; align-items: center; }
.qr-head h2 { font-size: 20px; font-weight: 300; letter-spacing: -0.03em; }
.qr-box {
  margin: 18px auto;
  width: 220px;
  height: 220px;
  padding: 12px;
  border-radius: 12px;
  border: 1px solid var(--line);
  background: #0c101a;
  display: flex;
  align-items: center;
  justify-content: center;
}
.qr-box svg { width: 100%; height: 100%; display: block; }
.qr-meta { color: var(--muted); font-size: 13px; text-align: center; }
.qr-meta b { color: var(--ice); font-weight: 400; }
.qr-url {
  margin-top: 10px;
  padding: 8px 10px;
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
  font-family: var(--font-mono);
  font-size: 11.5px;
  color: var(--cyan);
  word-break: break-all;
  text-align: center;
}
.qr-actions { display: flex; justify-content: space-between; align-items: center; margin-top: 14px; }

/* Loading & empty setup overlays */
.loading-wrap, .empty-wrap {
  position: fixed;
  inset: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: radial-gradient(circle at 65% 24%, rgb(43 127 255 / 0.18), transparent 52%), var(--page);
}
.loading-box, .empty-box {
  width: 100%;
  max-width: 500px;
  padding: 36px 32px;
  border-radius: 20px;
  background: rgb(14 17 24 / 0.92);
  border: 1px solid rgb(255 255 255 / 0.12);
  box-shadow: 0 32px 80px rgb(0 0 0 / 0.6);
}
.loading-logo {
  display: inline-flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 22px;
  font-size: 14px;
  letter-spacing: 0.02em;
  color: var(--muted);
}
.loading-logo svg {
  animation: agPulse 2.2s ease-in-out infinite;
}
@keyframes agPulse {
  0%, 100% { transform: scale(1); opacity: 0.95; }
  50% { transform: scale(1.06); opacity: 1; }
}
.loading-box h1, .empty-box h1 { font-size: 32px; font-weight: 400; letter-spacing: -0.03em; line-height: 1.15; }
.loading-box p, .empty-box p { margin-top: 12px; color: var(--muted); font-size: 14.5px; line-height: 1.6; }
.loading-bar {
  margin-top: 24px;
  height: 3px;
  width: 100%;
  border-radius: 999px;
  background: rgb(255 255 255 / 0.1);
  overflow: hidden;
  position: relative;
}
.loading-bar::after {
  content: '';
  position: absolute;
  inset: 0;
  width: 45%;
  border-radius: 999px;
  background: linear-gradient(90deg in oklch, #2b7fff, #ea4335, #fbbc04, #34a853, #2b7fff);
  animation: agSlide 1.35s ease-in-out infinite;
}
@keyframes agSlide {
  0% { transform: translateX(-110%); }
  100% { transform: translateX(240%); }
}
.setup-check {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin-top: 18px;
  font-size: 13.5px;
  color: var(--ice);
  cursor: pointer;
  user-select: none;
}
.setup-check input {
  width: 16px;
  height: 16px;
  accent-color: #2b7fff;
  cursor: pointer;
}
.setup-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-top: 22px;
}
.btn-primary {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 42px;
  padding: 0 18px;
  border: 0;
  border-radius: 999px;
  background: #2b7fff;
  color: #fff;
  font-family: var(--font-ui);
  font-size: 13.5px;
  font-weight: 500;
  cursor: pointer;
}
.btn-primary:hover { background: #418dff; }
.btn-secondary {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 42px;
  padding: 0 16px;
  border-radius: 999px;
  background: rgb(255 255 255 / 0.08);
  border: 1px solid rgb(255 255 255 / 0.14);
  color: var(--ice);
  font-family: var(--font-ui);
  font-size: 13.5px;
  cursor: pointer;
}
.btn-secondary:hover { background: rgb(255 255 255 / 0.14); }
.toast {
  position: fixed;
  z-index: 30;
  top: 20px;
  left: 50%;
  transform: translate(-50%, -8px);
  padding: 9px 16px;
  border-radius: 999px;
  background: rgb(14 17 24 / 0.94);
  border: 1px solid rgb(255 255 255 / 0.16);
  color: var(--ice);
  font-size: 13px;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.2s, transform 0.2s;
}
.toast.show {
  opacity: 1;
  transform: translate(-50%, 0);
}

@media (forced-colors: active) {
  #stage, dialog.qr-modal, .loading-box, .empty-box { border: 1px solid CanvasText; }
  #share, .share-like, .btn-primary, .btn-secondary { color: ButtonText; }
}
`;
}
