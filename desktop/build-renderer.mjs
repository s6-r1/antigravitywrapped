import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderWrappedHtml } from '../src/ui/deck-template.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(__dirname, 'renderer');
fs.mkdirSync(outDir, { recursive: true });

const html = renderWrappedHtml(null, {
  mode: 'desktop',
  allowGoogleFonts: false,
  localFonts: true,
  title: 'Antigravity Wrapped',
});

fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');

// Copy src/core and src/ui into desktop/ for self-contained electron-builder ASAR packaging
const srcCoreDir = path.resolve(__dirname, '..', 'src', 'core');
const destCoreDir = path.join(__dirname, 'core-bundle');
fs.rmSync(destCoreDir, { recursive: true, force: true });
fs.cpSync(srcCoreDir, destCoreDir, { recursive: true });

const srcUiDir = path.resolve(__dirname, '..', 'src', 'ui');
const destUiDir = path.join(__dirname, 'ui-bundle');
fs.rmSync(destUiDir, { recursive: true, force: true });
fs.cpSync(srcUiDir, destUiDir, { recursive: true });

console.log('Built desktop renderer, core-bundle, and ui-bundle:', outDir);
