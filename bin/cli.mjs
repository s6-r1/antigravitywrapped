#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import path from 'node:path';
import { generateWrappedStats } from '../src/core/index.mjs';
import { renderWrappedHtml } from '../src/ui/deck-template.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));

function printHelp() {
  console.log(`Antigravity Wrapped v${pkg.version}
Local-first, metadata-only stats engine for Antigravity.

Usage:
  antigravity-wrapped [options]

Options:
  --year <YYYY|all>    Filter stats to a calendar year or "all" (default: current year)
  --data-dir <path>    Override Antigravity data directory (default: auto-discover)
  --tz <IANA>          Override time zone (default: system time zone)
  --redact             Anonymize project folder names (Project A, Project B, ...)
  --html               Write a standalone offline HTML story file
  --out <path>         Output file path for --html (default: ~/antigravity-wrapped-<year>.html)
  --open               Open generated HTML file in default browser
  --json               Output machine-readable JSON
  -h, --help           Show help
  -v, --version        Show version
`);
}

function parseArgs(argv) {
  const opts = {
    year: undefined,
    dataDir: undefined,
    timeZone: undefined,
    redactProjects: false,
    html: false,
    out: undefined,
    open: false,
    json: false,
    help: false,
    version: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') opts.help = true;
    else if (arg === '-v' || arg === '--version') opts.version = true;
    else if (arg === '--redact') opts.redactProjects = true;
    else if (arg === '--html') opts.html = true;
    else if (arg === '--open') {
      opts.open = true;
      opts.html = true;
    } else if (arg === '--json') opts.json = true;
    else if (arg === '--out' && argv[i + 1]) opts.out = argv[++i];
    else if (arg === '--year' && argv[i + 1]) {
      const val = argv[++i];
      opts.year = val === 'all' ? 'all' : Number(val);
    } else if (arg === '--data-dir' && argv[i + 1]) {
      opts.dataDir = argv[++i];
    } else if (arg === '--tz' && argv[i + 1]) {
      opts.timeZone = argv[++i];
    } else {
      throw new Error(`Unknown or incomplete option: ${arg}`);
    }
  }
  return opts;
}

function openInBrowser(filePath) {
  if (process.platform === 'win32') {
    execFile('cmd.exe', ['/c', 'start', '', filePath]);
  } else if (process.platform === 'darwin') {
    execFile('open', [filePath]);
  } else {
    execFile('xdg-open', [filePath]);
  }
}

function formatNumber(n) {
  return Number(n || 0).toLocaleString('en-US');
}

function printSummary(stats) {
  if (!stats.sourceStatus.dataFound) {
    console.log('No Antigravity data directory found on this machine.');
    console.log('Checked standard locations (~/.gemini/antigravity) or pass --data-dir <path>.');
    return;
  }

  console.log(`\n✨ Antigravity Wrapped (${stats.year}) — ${stats.timeZone}`);
  console.log(`Aura: ${stats.aura.name} — ${stats.aura.subtitle}`);
  console.log(`Reason: ${stats.aura.reason}\n`);

  console.log(`Sessions:          ${formatNumber(stats.totals.sessions)}`);
  console.log(`Prompts sent:      ${formatNumber(stats.totals.userPrompts)}`);
  console.log(`Total tokens:      ${formatNumber(stats.totals.totalTokens)} (${stats.totals.cacheHitRate}% cache hit)`);
  console.log(`Tool calls:        ${formatNumber(stats.totals.totalToolCalls)}`);
  console.log(`Subagent runs:     ${formatNumber(stats.totals.subagentSessions)} (max depth ${stats.totals.maxNestingDepth})`);
  console.log(`Active days:       ${stats.activity.activeDays} | Longest streak: ${stats.activity.longestStreak}d`);
  console.log(`Peak hour:         ${String(stats.activity.peakHour).padStart(2, '0')}:00 | Peak day: ${stats.activity.peakWeekday}`);

  if (stats.topProjects.length > 0) {
    console.log('\nTop Projects:');
    for (const p of stats.topProjects.slice(0, 5)) {
      console.log(`  - ${p.name}: ${p.sessions} sessions, ${formatNumber(p.tokens)} tokens`);
    }
  }

  if (stats.topTools.length > 0) {
    console.log('\nTop Tools:');
    for (const t of stats.topTools.slice(0, 5)) {
      console.log(`  - ${t.name} (${t.category}): ${formatNumber(t.count)}`);
    }
  }
  console.log('');
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }
  if (opts.version) {
    console.log(pkg.version);
    return;
  }

  const stats = await generateWrappedStats({
    year: opts.year,
    dataDir: opts.dataDir,
    timeZone: opts.timeZone,
    redactProjects: opts.redactProjects,
  });

  if (opts.json) {
    console.log(JSON.stringify(stats, null, 2));
  } else if (opts.html) {
    const outPath = path.resolve(
      opts.out || path.join(os.homedir(), `antigravity-wrapped-${stats.year}.html`),
    );
    const html = renderWrappedHtml(stats, {
      mode: 'standalone',
      allowGoogleFonts: false,
      title: `Antigravity Wrapped · ${stats.year}`,
    });
    writeFileSync(outPath, html, 'utf8');
    console.log(`Generated offline Antigravity Wrapped: ${outPath}`);
    if (opts.open) openInBrowser(outPath);
  } else {
    printSummary(stats);
  }
}

main().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exitCode = 1;
});
