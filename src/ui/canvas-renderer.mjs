/**
 * Returns a pure Canvas 2D script string that renders any of the 8 Wrapped cards
 * at 1080x1920 resolution and triggers a PNG download (or passes PNG bytes to Electron).
 * Uses standard cross-browser HTMLCanvasElement 2D APIs (no volatile APIs).
 *
 * @returns {string}
 */
export function buildCanvasExportScript() {
  return `
function drawWrappedCardToCanvas(stats, cardIndex, redactEnabled) {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if ('fontStretch' in ctx) ctx.fontStretch = 'expanded';

  // Background per card theme
  ctx.fillStyle = '#080a0f';
  ctx.fillRect(0, 0, W, H);

  if (cardIndex === 6) {
    // Spectrum aura glow matching Antigravity logo
    const blobs = [
      [240, 440, 520, 'rgba(43,127,255,0.42)'],
      [420, 320, 440, 'rgba(52,168,83,0.34)'],
      [620, 260, 400, 'rgba(251,188,4,0.28)'],
      [820, 420, 480, 'rgba(234,67,53,0.34)']
    ];
    for (const [x, y, r, color] of blobs) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(8,10,15,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
  } else {
    const lin = ctx.createLinearGradient(0, 0, 0, H * 0.78);
    lin.addColorStop(0, '#0b1426');
    lin.addColorStop(1, '#080a0f');
    ctx.fillStyle = lin;
    ctx.fillRect(0, 0, W, H);

    const orb = ctx.createRadialGradient(820, 440, 0, 820, 440, 720);
    orb.addColorStop(0, 'rgba(43, 127, 255, 0.46)');
    orb.addColorStop(0.35, 'rgba(52, 168, 83, 0.24)');
    orb.addColorStop(0.65, 'rgba(234, 67, 53, 0.14)');
    orb.addColorStop(1, 'rgba(8, 10, 15, 0)');
    ctx.fillStyle = orb;
    ctx.fillRect(0, 0, W, H);
  }

  // Subtle film grain on canvas
  const grainSize = 2;
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let i = 0; i < 4200; i++) {
    const gx = (i * 7919) % W;
    const gy = (i * 104729) % H;
    ctx.fillRect(gx, gy, grainSize, grainSize);
  }

  // Helpers
  const dispFont = getComputedStyle(document.documentElement).getPropertyValue('--font-display') || 'sans-serif';
  const bodyFont = getComputedStyle(document.documentElement).getPropertyValue('--font-body') || 'sans-serif';

  function roundRect(x, y, w, h, r, fill, stroke) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
  }

  function wrapText(text, x, y, maxW, lineH, font, color) {
    ctx.font = font;
    ctx.fillStyle = color;
    const words = String(text).split(' ');
    let line = '';
    let curY = y;
    for (const word of words) {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, curY);
        line = word;
        curY += lineH;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, curY);
    return curY + lineH;
  }

  const fmtN = (n) => Math.round(Number(n || 0)).toLocaleString('en-US');
  const fmtBig = (n) => {
    const num = Number(n || 0);
    if (num >= 1e9) return (Math.floor((num / 1e9) * 10) / 10) + 'B';
    if (num >= 1e6) return (Math.floor((num / 1e6) * 10) / 10) + 'M';
    if (num >= 1e3) return (Math.floor((num / 1e3) * 10) / 10) + 'K';
    return fmtN(num);
  };
  const projectLabel = (name, idx) => redactEnabled ? 'Project ' + String.fromCharCode(65 + (idx % 26)) : name;

  // Frame Header & Footer
  ctx.font = '600 24px ' + dispFont;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('ANTIGRAVITY WRAPPED · ' + String(stats.year).toUpperCase(), 80, 112);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  const folio = String(cardIndex + 1).padStart(2, '0') + ' / 08';
  ctx.fillText(folio, W - 80 - ctx.measureText(folio).width, 112);

  // Progress bar indicator
  const totalCards = 8;
  const barGap = 10;
  const barW = (W - 160 - barGap * (totalCards - 1)) / totalCards;
  for (let i = 0; i < totalCards; i++) {
    ctx.fillStyle = i <= cardIndex ? '#f2f7ff' : 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.roundRect(80 + i * (barW + barGap), 52, barW, 4, 2);
    ctx.fill();
  }

  // Footer
  ctx.font = '400 21px ' + bodyFont;
  ctx.fillStyle = 'rgba(255,255,255,0.52)';
  ctx.fillText('100% local · zero uploads', 80, H - 72);
  const creditText = 'Inspired by Claude Wrapped (potakaaa)';
  ctx.fillText(creditText, W - 80 - ctx.measureText(creditText).width, H - 72);

  // Card content
  const t = stats.totals;
  const act = stats.activity;

  if (cardIndex === 0) {
    // Intro orbit rings
    ctx.save();
    ctx.translate(760, 460);
    for (let r = 120; r <= 360; r += 80) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(127, 176, 255, ' + (0.45 - r / 1100) + ')';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();

    ctx.font = '600 24px ' + dispFont;
    ctx.fillStyle = '#7fb0ff';
    ctx.fillText(String(stats.year).toUpperCase() + ' YEAR IN REVIEW', 80, 960);

    let y = wrapText('Your year, in orbit.', 80, 1085, 920, 120, '800 112px ' + dispFont, '#ffffff');
    wrapText(
      fmtN(t.userPrompts) + ' prompts across ' + fmtN(t.sessions) + ' sessions and ' + fmtN(act.activeDays) + ' active days.',
      80, y + 36, 860, 48, '400 34px ' + bodyFont, 'rgba(255,255,255,0.78)'
    );
  } else if (cardIndex === 1) {
    ctx.font = '600 24px ' + dispFont;
    ctx.fillStyle = '#7fb0ff';
    ctx.fillText('CADENCE & MOMENTUM', 80, 260);
    ctx.font = '800 160px ' + dispFont;
    ctx.fillStyle = '#f2f7ff';
    ctx.fillText(fmtN(t.userPrompts), 80, 440);
    ctx.font = '700 44px ' + dispFont;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('prompts launched', 80, 510);

    roundRect(80, 640, 920, 560, 28, 'rgba(12,12,12,0.85)', 'rgba(255,255,255,0.14)');
    const rows = [
      ['Sessions completed', fmtN(t.sessions)],
      ['Active coding days', fmtN(act.activeDays)],
      ['Longest daily streak', act.longestStreak + ' days'],
      ['Busiest day', act.busiestDay ? act.busiestDay.date + ' (' + act.busiestDay.prompts + ')' : '—'],
    ];
    rows.forEach(([k, v], i) => {
      const ry = 740 + i * 118;
      if (i > 0) {
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.beginPath(); ctx.moveTo(116, ry - 56); ctx.lineTo(964, ry - 56); ctx.stroke();
      }
      ctx.font = '400 28px ' + bodyFont;
      ctx.fillStyle = 'rgba(255,255,255,0.74)';
      ctx.fillText(k, 116, ry);
      ctx.font = '700 36px ' + dispFont;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(v, 964 - ctx.measureText(v).width, ry);
    });
  } else if (cardIndex === 2) {
    ctx.font = '600 24px ' + dispFont;
    ctx.fillStyle = '#7fb0ff';
    ctx.fillText('TOKEN UNIVERSE', 80, 260);
    ctx.font = '800 164px ' + dispFont;
    ctx.fillStyle = '#f2f7ff';
    ctx.fillText(fmtBig(t.totalTokens), 80, 445);
    ctx.font = '700 44px ' + dispFont;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('tokens processed', 80, 515);

    roundRect(80, 620, 920, 460, 28, 'rgba(12,12,12,0.85)', 'rgba(255,255,255,0.14)');
    ctx.font = '700 38px ' + dispFont;
    ctx.fillStyle = '#b6d2ff';
    ctx.fillText(t.cacheHitRate + '% context cache hit rate', 116, 700);
    const rows = [
      ['Input tokens', fmtBig(t.inputTokens)],
      ['Cache read tokens', fmtBig(t.cacheReadTokens)],
      ['Output tokens', fmtBig(t.outputTokens)],
    ];
    rows.forEach(([k, v], i) => {
      const ry = 805 + i * 96;
      ctx.font = '400 28px ' + bodyFont;
      ctx.fillStyle = 'rgba(255,255,255,0.74)';
      ctx.fillText(k, 116, ry);
      ctx.font = '700 34px ' + dispFont;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(v, 964 - ctx.measureText(v).width, ry);
    });
  } else if (cardIndex === 3) {
    ctx.font = '600 24px ' + dispFont;
    ctx.fillStyle = '#7fb0ff';
    ctx.fillText('PEAK ORBIT', 80, 260);
    const cx = 540, cy = 760, rIn = 180, rOut = 320;
    const hMax = Math.max(1, ...act.hourlyPrompts);
    for (let h = 0; h < 24; h++) {
      const angle = (h / 24) * Math.PI * 2 - Math.PI / 2;
      const ratio = act.hourlyPrompts[h] / hMax;
      const rEnd = rIn + 24 + ratio * (rOut - rIn);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * rIn, cy + Math.sin(angle) * rIn);
      ctx.lineTo(cx + Math.cos(angle) * rEnd, cy + Math.sin(angle) * rEnd);
      ctx.strokeStyle = h === act.peakHour ? '#f2f7ff' : 'rgba(127,176,255,0.55)';
      ctx.lineWidth = h === act.peakHour ? 8 : 4;
      ctx.stroke();
    }
    const peakStr = ((act.peakHour % 12) || 12) + (act.peakHour < 12 ? ' AM' : ' PM');
    ctx.font = '800 96px ' + dispFont;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(peakStr, 80, 1280);
    wrapText('Peak activity hour · Favorite day: ' + act.peakWeekday, 80, 1365, 920, 48, '400 34px ' + bodyFont, 'rgba(255,255,255,0.78)');
  } else if (cardIndex === 4) {
    ctx.font = '600 24px ' + dispFont;
    ctx.fillStyle = '#7fb0ff';
    ctx.fillText('TOP WORKSPACES', 80, 260);
    ctx.font = '700 72px ' + dispFont;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Where you built most', 80, 360);

    const list = (stats.topProjects || []).slice(0, 5);
    list.forEach((p, idx) => {
      const y = 470 + idx * 170;
      roundRect(80, y, 920, 136, 24, idx === 0 ? 'rgba(26,109,255,0.22)' : 'rgba(20,20,20,0.88)', idx === 0 ? 'rgba(127,176,255,0.45)' : 'rgba(255,255,255,0.12)');
      ctx.font = '700 38px ' + dispFont;
      ctx.fillStyle = '#ffffff';
      ctx.fillText((idx + 1) + '. ' + projectLabel(p.name, idx), 116, y + 82);
      const meta = p.sessions + ' sessions · ' + fmtBig(p.tokens);
      ctx.font = '400 26px ' + bodyFont;
      ctx.fillStyle = 'rgba(255,255,255,0.74)';
      ctx.fillText(meta, 964 - ctx.measureText(meta).width, y + 80);
    });
  } else if (cardIndex === 5) {
    ctx.font = '600 24px ' + dispFont;
    ctx.fillStyle = '#7fb0ff';
    ctx.fillText('TOOLBELT & SWARMS', 80, 260);
    ctx.font = '800 144px ' + dispFont;
    ctx.fillStyle = '#f2f7ff';
    ctx.fillText(fmtBig(t.totalToolCalls), 80, 425);
    ctx.font = '700 40px ' + dispFont;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('tool invocations · ' + fmtN(t.subagentSessions) + ' subagent runs', 80, 495);

    (stats.topTools || []).slice(0, 5).forEach((tool, idx) => {
      const y = 600 + idx * 146;
      roundRect(80, y, 920, 118, 22, 'rgba(20,20,20,0.88)', 'rgba(255,255,255,0.12)');
      ctx.font = '700 34px ' + dispFont;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(tool.name, 116, y + 70);
      const cnt = fmtN(tool.count);
      ctx.fillStyle = '#b6d2ff';
      ctx.fillText(cnt, 964 - ctx.measureText(cnt).width, y + 70);
    });
  } else if (cardIndex === 6) {
    // Google 4-color dots motif
    const dots = [
      [120, 480, '#4285f4'],
      [190, 480, '#ea4335'],
      [260, 480, '#fbbc04'],
      [330, 480, '#34a853'],
    ];
    for (const [dx, dy, col] of dots) {
      ctx.beginPath(); ctx.arc(dx, dy, 18, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
    }
    ctx.font = '600 24px ' + dispFont;
    ctx.fillStyle = '#7fb0ff';
    ctx.fillText('YOUR CODING AURA', 80, 380);
    let y = wrapText(stats.aura.name, 80, 670, 920, 114, '800 104px ' + dispFont, '#ffffff');
    y = wrapText(stats.aura.subtitle, 80, y + 32, 880, 52, '400 38px ' + bodyFont, 'rgba(255,255,255,0.85)');
    wrapText(stats.aura.reason, 80, y + 36, 860, 44, '400 28px ' + bodyFont, '#b6d2ff');
  } else {
    ctx.font = '600 24px ' + dispFont;
    ctx.fillStyle = '#7fb0ff';
    ctx.fillText('SUMMARY POSTER', 80, 260);
    ctx.font = '800 76px ' + dispFont;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(stats.aura.name, 80, 360);

    const cells = [
      ['PROMPTS', fmtN(t.userPrompts)],
      ['TOKENS', fmtBig(t.totalTokens)],
      ['STREAK', act.longestStreak + 'd'],
      ['CACHE HIT', t.cacheHitRate + '%'],
    ];
    cells.forEach(([k, v], i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const x = 80 + col * 470, y = 440 + row * 210;
      roundRect(x, y, 450, 184, 22, 'rgba(20,20,20,0.9)', 'rgba(255,255,255,0.14)');
      ctx.font = '600 22px ' + dispFont;
      ctx.fillStyle = 'rgba(255,255,255,0.52)';
      ctx.fillText(k, x + 28, y + 54);
      ctx.font = '800 56px ' + dispFont;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(v, x + 28, y + 136);
    });

    roundRect(80, 900, 920, 480, 26, 'rgba(12,12,12,0.88)', 'rgba(255,255,255,0.14)');
    ctx.font = '700 30px ' + dispFont;
    ctx.fillStyle = '#7fb0ff';
    ctx.fillText('TOP PROJECTS & TOOLS', 116, 970);
    const projs = (stats.topProjects || []).slice(0, 3).map((p, idx) => projectLabel(p.name, idx));
    const tools = (stats.topTools || []).slice(0, 3).map((tl) => tl.name);
    wrapText('Projects: ' + (projs.join(', ') || '—'), 116, 1055, 840, 48, '400 30px ' + bodyFont, '#ffffff');
    wrapText('Tools: ' + (tools.join(', ') || '—'), 116, 1185, 840, 48, '400 30px ' + bodyFont, 'rgba(255,255,255,0.80)');
    wrapText('Subagents: ' + fmtN(t.subagentSessions) + ' · Peak: ' + act.peakWeekday + ' ' + ((act.peakHour % 12) || 12) + (act.peakHour < 12 ? ' AM' : ' PM'), 116, 1300, 840, 44, '400 28px ' + bodyFont, '#b6d2ff');
  }

  return canvas;
}
`;
}
