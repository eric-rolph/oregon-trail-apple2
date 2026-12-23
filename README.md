# The Oregon Trail (v1.4) - Apple II Emulator

Play **The Oregon Trail** (v1.4, MECC, 1985) in the browser using an embedded Apple IIe emulator.

To play it from this repository, [run it on your own computer](#local-development). You need [Node.js](https://nodejs.org).

## Features

- **Auto-booting disk image:** Loads `public/disks/oregon_trail.dsk` straight into the Apple IIe emulator with no manual disk insertion.
- **CRT display & speed controls:** Prairie dusk UI with a scanline CRT bezel, display modes (Color, Green Phosphor, Amber Phosphor, White), CPU speed presets (1 MHz, 2x, 4x, Unlimited), reset, and fullscreen.
- **Save and load states:** Export machine snapshots as `.a2ts` files (RAM, CPU registers, and disk changes) and reload them later.
- **Keyboard controls:** `0-9` for menu selections, `Enter`/`Space` to confirm, `Y`/`N` for yes/no prompts, and `Ctrl+Shift+R` to reset the Apple IIe.

## Stack

- **Emulator core:** [Apple2TS](https://github.com/chris-torrence/apple2ts) (TypeScript Apple II emulator)
- **Frontend:** TypeScript, HTML, CSS, Vite
- **Hosting:** [Cloudflare Workers](https://workers.cloudflare.com) static assets

## How It Works

- **Static edge delivery:** Vite builds the frontend and copies `public/` (the pre-built Apple2TS bundle and `.dsk` image) into `dist/`. A thin Cloudflare Worker (`worker/index.ts`) serves files from the `ASSETS` binding and adds CORS and immutable cache headers for `.dsk` requests.
- **Emulator & disk mounting:** `src/main.ts` embeds `public/emulator/index.html` in an `<iframe>` configured for an enhanced Apple IIe (`machine=apple2ee`, `appmode=embed`) and passes the disk URL in the hash fragment (`#https://<host>/disks/oregon_trail.dsk`).
- **Save/load messaging:** The page uses `window.postMessage` (`saveState` and `loadState`) to download and restore `.a2ts` snapshots across the iframe boundary.

## Local Development

```bash
npm install
npm run dev          # Start the game and open http://localhost:3000
npm run build        # Build static assets to dist/
npm run dev:worker   # Local Cloudflare Worker via Wrangler (build first)
npm run preview      # Preview the production build
npm run deploy       # Build and deploy with wrangler.toml
```

## Credits

- Emulated with [Apple2TS](https://github.com/chris-torrence/apple2ts).
- Disk preservation by the [Internet Archive](https://archive.org).
- Original game developed by Don Rawitsch, Bill Heinemann, and Paul Dillenberger in 1971, and produced by MECC in 1985.
