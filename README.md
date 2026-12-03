# Antigravity Wrapped

**Your Antigravity year in review, as 1080×1920 story cards you can export and share.**

100% local-first, zero-telemetry desktop app (Windows, macOS, Linux) and zero-dependency CLI. Inspired by [Claude Wrapped](https://github.com/potakaaa/claude-wrapped) by **Rald Helbiro (`potakaaa`)**, re-engineered for Antigravity with a Google/Antigravity OKLCH visual system.

---

## Features

- **8 Story Cards:** Intro, Cadence & Momentum, Token Universe & Cache Efficiency, 24-Hour Peak Orbit Dial, Top Workspaces, Toolbelt & Subagent Swarms, Coding Aura, and Summary Poster.
- **100% Local & Metadata-Only:** Reads only timestamps, token counts, tool names, and folder basenames from `~/.gemini/antigravity`. Prompt text, thinking traces, tool arguments, and source code are never read.
- **Privacy Toggle (`Hide Names` / `--redact`):** Anonymize project folder names into `Project A`, `Project B`, … before exporting `1080×1920` PNG cards.
- **Cross-Platform Desktop App + Offline HTML Export:** Sandboxed Electron app with outbound network blocked, plus a standalone single-file HTML export mode.

---

## Quick Start (CLI / Offline HTML)

Requires Node.js 20+ (Node 22+ enables read-only SQLite workspace & subagent stats):

```bash
# Run directly from GitHub and open your offline Wrapped in the browser
npx -y github:yvs1n/antigravitywrapped --html --open

# Anonymize project names before sharing
npx -y github:yvs1n/antigravitywrapped --html --redact --open

# Terminal summary or JSON
npx -y github:yvs1n/antigravitywrapped --year 2026
npx -y github:yvs1n/antigravitywrapped --json
```

---

## Desktop App (Windows, macOS, Linux)

```bash
# 1. Build the desktop renderer
node ./desktop/build-renderer.mjs

# 2. Install Electron dev dependencies and run locally
cd desktop
npm install
npm start

# 3. Package installers for your platform
npm run dist:win    # Windows (.exe NSIS + portable)
npm run dist:mac    # macOS (.dmg + .zip)
npm run dist:linux  # Linux (.AppImage + .deb)
```

---

## Public Website & Live Demo

- Live site: `https://yvs1n.github.io/antigravitywrapped/`
- `site/index.html` — Landing page & download guide (Google Fonts `Roboto Flex` + `Google Sans`)
- `site/demo.html` — Interactive story-card demo powered by synthetic sample data (and `#d=` private URL hydration)
- Rebuild `site/demo.html` anytime with: `node ./scripts/build-site.mjs`

---

## Credits & License

- Created by **Yassin Ragab** ([yassinr.me](https://yassinr.me)) · **MIT License** — see [LICENSE](LICENSE).
- Story-card concept, liquid-silk shader design, and Wrapped UX inspired by [**potakaaa/claude-wrapped**](https://github.com/potakaaa/claude-wrapped) by **Rald Helbiro (`potakaaa`)**, under the MIT License.
