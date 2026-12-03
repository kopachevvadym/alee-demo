# Alee — white-label demo casino with Robo Delivery

A demo casino lobby plus an original lane-crossing multiplier game, **Robo Delivery**,
built as a technical assessment. Everything runs on **virtual demo credits**: there is no
registration, no deposits, no payments and no personal data anywhere in the code.

- **Live demo:** https://demo-game.kopachev.life
- **Lobby:** `/` · **Game:** `/game.html` · **Second brand:** `/?brand=volt`

## Preview

![Lobby](docs/screenshots/lobby-desktop.webp)

| Robo Delivery | Simulated bonus |
| --- | --- |
| ![Game](docs/screenshots/game-desktop.webp) | ![Bonus pop-up](docs/screenshots/bonus-desktop.webp) |

| Second brand (`?brand=volt`) | Mobile lobby | Mobile game |
| --- | --- | --- |
| ![Volt brand](docs/screenshots/lobby-volt.webp) | <img src="docs/screenshots/lobby-mobile.webp" alt="Mobile lobby" width="260"> | <img src="docs/screenshots/game-mobile.webp" alt="Mobile game" width="260"> |

## Stack

| Layer | Choice | Why |
| --- | --- | --- |
| Build | Vite 6 + TypeScript (strict) | Fast dev server, multi-page static build, no framework lock-in |
| Game rendering | PixiJS 8 (WebGL / WebGPU / Canvas fallback) | Smooth 60 fps sprites and particles on mobile |
| Game logic | Framework-free TypeScript in `src/core` | Fully unit-testable, reusable with any renderer |
| UI | Plain HTML + CSS custom properties | Lobby and controls are simple; theming is pure CSS variables |
| Sound | Web Audio API, synthesised | No audio files to license or load |
| Tests | Vitest (unit), Playwright (e2e, desktop + mobile) | |

## Run

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # unit tests (game engine)
npx playwright install chromium   # once
npm run test:e2e     # builds, serves and runs e2e tests on desktop + Pixel 7
npm run build        # static site in dist/
npm run deploy       # build and publish dist/ to the gh-pages branch (GitHub Pages)
```

## Deployment

GitHub Pages serves the `gh-pages` branch at **demo-game.kopachev.life** (`public/CNAME`).
`.github/workflows/deploy.yml` rebuilds and publishes on every push to `main`;
`npm run deploy` does the same from a local machine.

## How to review

1. Open the lobby. Search, switch categories, open the mobile menu (narrow the window).
2. Open **Robo Delivery**. Pick a stake and difficulty, press **Play**, then **Go** lane by lane
   (or `Space`), and **Cash out** (or `Enter`).
3. After two finished rounds the **simulated bonus** pop-up appears once; **Claim Bonus** adds
   virtual credits.
4. Open `/?brand=volt` to see the same code under another brand.

## Project structure

```
brands/              one JSON per brand: name, logo, colours, font, game settings
src/core/            game engine (no DOM): difficulty tables, outcomes, session state machine
src/game/            game page: controller (main.ts), PixiJS scene, sound, styles
src/art/             shared original SVG cover and promotional illustrations
src/lobby/           lobby page: catalogue, carousel, filters, SVG artwork
src/brand/           brand loading, CSS theming, demo wallet (localStorage)
src/styles/          shared base styles
tests/               Vitest unit tests
tests/e2e/           Playwright end-to-end tests
```

## Visual assets

The arcade-style art is original and rendered locally: 12 illustrated game covers,
three promotional illustrations (robot, bonus chest, theme kit), plus layered
PixiJS artwork for the street, vehicles, checkpoints, robot and destination.
The robot artwork follows each brand's palette and the same chest is reused in
the bonus dialog. No external game artwork, image CDNs or raster texture packs
are required.

See the [asset preview](docs/asset-preview.png) for the shared illustration library.

## Adding a brand

Copy `brands/alee.json` to `brands/<id>.json`, change the values and open `/?brand=<id>`.
For a single-brand deployment set `VITE_BRAND=<id>` at build time. No code changes are
needed: colours, logo, font, game title, quick stakes, limits, starting balance, RTP and the
bonus all come from the file. Street colours can be overridden with the optional `scene` key.

## Game rules and maths

| Level | Lanes | Hit chance per lane | Top multiplier |
| --- | --- | --- | --- |
| Easy | 24 | 4% | 2.58× |
| Medium | 20 | 10% | 7.97× |
| Hard | 16 | 18% | 23.21× |
| Extreme | 12 | 30% | 70.08× |

The multiplier on lane *k* is `rtp / (1 − risk)^k`, rounded down to two decimals, so the
expected return of cashing out at any lane equals the configured RTP (97%). The unit tests
check this, and a 40,000-round simulation confirms the long-run return.

Outcomes come from a seeded PRNG (`src/core/rng.ts`). A brand can also define a
`demoScript` (the lane where the robot gets hit in each round) for scripted demonstrations;
it is off by default.

## Demo-only guarantees

- No sign-up, login, deposit, withdrawal or payment flow exists; e2e tests assert there are no
  forms or payment fields.
- A "Demo mode — virtual credits" strip is always visible; every result toast is labelled
  "Demo result"; the bonus is labelled "Simulated bonus · demonstration only".
- The balance lives only in the browser's localStorage and can be reset at any time.

## Differences from the reference

The brief asked for an exact replica of a third-party casino site and game. Reproducing
another company's brand, characters and artwork requires the rights holders' written
authorisation, which was not provided, so this build is an **original equivalent**:

- **Brand:** original "Alee" and "Volt" brands instead of the reference brand.
- **Game:** "Robo Delivery" — a delivery robot crossing a street — instead of the
  reference game's character, name and art. All graphics are drawn in code.
- **Mechanics** follow the same genre (lanes, rising multiplier, cash out, four difficulty
  levels), with our own lane counts, risk values and multiplier formula.
- **Lobby** follows a common casino-lobby layout (sidebar, hero carousel, category tabs,
  game rows) with original styling, copy and placeholder titles.
- **Money:** virtual credits only; "Refill demo" replaces the deposit button.

## Technical limitations

- Only Robo Delivery is playable; other lobby games are labelled placeholders.
- The RNG is a fast non-cryptographic PRNG, fine for a demo, not for real-money play.
- The demo balance is per browser and per brand (localStorage); there is no backend.
- Brand fonts load from Google Fonts; offline, the system font is used.
- Sound starts after the first tap, as browsers require; it can be muted in the game header.
