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
      ? "'Roboto Flex', 'Google Sans', system-ui, -apple-system, sans-serif"
      : "'Google Sans', 'Roboto Flex', 'Segoe UI Variable Display', 'SF Pro Display', system-ui, -apple-system, sans-serif";

  return `
${localFontFaces}
:root {
  --page: #060911;
  --card: #0c101a;
  --ice: #f2f7ff;
  --ink: #0a0f1c;
  --azure: #1a6dff;
  --cyan: #7fb0ff;
  --violet: #8b6eff;
  --muted: rgba(242, 247, 255, 0.74);
  --line: rgba(242, 247, 255, 0.28);
  --font-ui: ${fontStack};
  --font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  color-scheme: dark;
}

@supports (color: oklch(0.5 0.1 255)) {
  :root {
    --page: oklch(0.12 0.018 260);
    --card: oklch(0.15 0.022 260);
    --ice: oklch(0.97 0.015 255);
    --ink: oklch(0.14 0.028 262);
    --azure: oklch(0.56 0.225 260);
    --cyan: oklch(0.75 0.13 256);
    --violet: oklch(0.62 0.205 282);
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
  transition: opacity 0.5s ease, visibility 0s 0.5s;
}

.card.on {
  visibility: visible;
  opacity: 1;
  transition: opacity 0.5s ease 0.15s;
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

/* Minimal bottom action bar centered below the 1080x1920 stage */
.bottom-actions {
  position: fixed;
  z-index: 10;
  left: 50%;
  bottom: max(10px, env(safe-area-inset-bottom));
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 24px;
}

#share, .share-like {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  padding: 0 8px;
  border: 0;
  background: none;
  color: var(--ice);
  font: 400 13px/1 var(--font-ui);
  letter-spacing: 0.02em;
  cursor: pointer;
  white-space: nowrap;
}

#share span, .share-like span {
  padding-bottom: 5px;
  border-bottom: 1px solid rgba(242, 247, 255, 0.48);
}

#share:hover span, .share-like:hover span {
  border-color: var(--ice);
}

.shot .bottom-actions {
  display: none;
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

/* Empty state when no local Antigravity logs exist */
.empty-wrap {
  position: fixed;
  inset: 0;
  z-index: 9;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: var(--page);
}
.empty-box {
  max-width: 520px;
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
  padding: 32px 0;
}
.empty-box h1 { font-size: 38px; font-weight: 300; letter-spacing: -0.04em; }
.empty-box p { margin-top: 14px; color: var(--muted); font-size: 15px; line-height: 1.6; }

@media (forced-colors: active) {
  #stage, dialog.qr-modal { border: 1px solid CanvasText; }
  #share, .share-like { color: ButtonText; }
}
`;
}
