# Yatzy — за одним столом

Live: https://yatzy.aleksenko.pro

Mobile scorecard for physical dice, in Russian. Classic Scandinavian Yatzy: 15 categories, 50-point upper bonus at 63, 50-point Yatzy, 15/20 straights, sum-based full house.

## Modes

- **Один за всех**: one person records every player's scores. The current game persists in this browser's localStorage. No network calls for game state.
- **Каждый за себя**: share a room link; each player claims their pre-created name, then edits only their column. All viewers see updates within approximately two seconds while the tab is visible. D1 persists shared games.

**House rule:** a combination scored on the first roll earns double points in any category (including 100 for Yatzy). Enable the ×2 switch before choosing a score; displayed options are already doubled. Doubled upper scores count toward 63; the +50 upper bonus itself is not doubled. Existing scores retain their original values until explicitly edited.

2–8 players. Tap a cell to choose a valid category score, cross it out with zero, or clear a previous entry. Upper bonus and totals are automatic. Filling every cell ends the game and displays the ranking. Fireworks run on the winner's device (or the single shared device in local mode); tied winners are supported. The host can reopen completed games for corrections. Reduced-motion preferences are respected.

## Run and verify

Node.js >=22.13; no npm dependencies.

```sh
npm test
npm run dev
npm run build
```

Local development uses SQLite in memory with the same Worker API handlers as production. Production uses Cloudflare Workers + D1. Build emits the Worker modules and bundled text assets in `dist/`. `src/rules.mjs` is shared between browser, server and tests.

## Production

- Worker: `yatzy`
- Cloudflare account: `1dfa4e88f611025349bde0a55113f9f6`
- D1 binding: `DB`, database `yatzy-games` (`114cc313-886e-4850-9d21-407b7eced8d3`)
- Custom domain: `yatzy.aleksenko.pro`
- D1 schema: `schema.sql`

Deployment is performed through the Cloudflare API. Build, then upload all four `dist/*.mjs` modules as multipart form data, with `worker.mjs` as `main_module`, compatibility date `2026-11-01`, and the D1 binding above. Attach the custom Worker domain. `scripts/deploy.mjs` implements the same process for subsequent deployments with an existing scoped `CLOUDFLARE_API_TOKEN` passed through the environment. No credentials are in the repository.

## Shared-game access and consistency

Room URLs are unlisted 16-hex identifiers. Anyone with the link can view scores and claim an unclaimed name; share links only with your group. This is a casual scorekeeper without accounts. Claimed identities are bound to random bearer keys stored on the player's browser. Only SHA-256 key digests are kept server-side; neither keys nor their digests appear in game responses. Clearing browser storage loses that device's player access. There is no identity recovery in this first version.

Every write checks the player's key and category's valid score values. Compare-and-swap on the room revision prevents lost updates between different players. Expected cell values reject stale edits to the same cell. Names are escaped before rendering. POST requests reject foreign origins. No personal identifiers beyond player-chosen names are needed.

The main font loads from Google Fonts, with a system-font fallback. No analytics or third-party scripts.

## Install on iPhone

Open https://yatzy.aleksenko.pro in Safari, choose Share, then Add to Home Screen. Enable Open as Web App if offered, and tap Add. A standalone Yatzy icon appears on that device. The in-app “На экран” button shows the steps; browsers supporting beforeinstallprompt can show their native installation flow.

The manifest uses a stable `/` app identity and launch URL, standalone display, opaque 192/512px PNG icons, and a dedicated 180px Apple touch icon. `src/icons.mjs` contains their base64 bytes; the build embeds them, and the Worker serves actual PNG bytes. Safe-area insets are respected.

After the first successful online load, the service worker caches only the application shell. One-device games still use localStorage and can run offline. Shared-game API traffic is never cached or replayed: shared scoring requires a live connection. A new service worker waits for open windows to close before taking over; increment the cache version when changing the shell.
