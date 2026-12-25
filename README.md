# Life Dial

Live app: **https://peterkuo.github.io/life-dial/**

**Life Dial** (`生活神算`) is a zero-ad, offline-ready blind estimation party game built like a calm tactile precision instrument. Up to 8 players or teams take turns dialing in real-world specifications, weights, distances, and timeless trivia on a mechanical ratchet dial — then reveal the red answer line and player flags all at once.

> Current status: **v001 · Beta**

## Features

- **3-second setup**: Choose 2–8 players or teams (tap any chip to rename), pick a topic pack, and choose 3 / 5 / 7 / 10 / All rounds.
- **Tactile ratchet dial**: Smooth high-DPI canvas dial with knurled rim ticks, quick range scrubber, hold-to-repeat `±` nudge buttons, keyboard arrows (`Shift+Arrow` for 10× steps), optional haptic tick, and synthesized WebAudio mechanical escapement clicks (zero external audio files).
- **Pass-and-play privacy**: Keep **Hide others’ guesses** enabled to mask locked values between players, or turn it off for stage/TV projection.
- **Clear reveal scale**: Drops a vermilion answer line on a calibrated ruler alongside staggered player flags, error percentages, closest-call awards, and a +30 Bullseye bonus for guesses within 2%.
- **88 timeless, inflation-proof specs**: Covers Taiwan everyday measurements, food net weights & volumes, sports regulations, science constants, and world engineering — no volatile prices that go stale.
- **Custom question importer**: Inside Help (`?`), paste your own list (`Question | Answer | Unit | Min | Max | Optional Note`) for company parties or family trivia.
- **100% offline static app**: Zero external runtime CDNs, service worker caching, downloadable standalone `offline.html` (`Ctrl+S` / `⌘S`), and 18-language shell with complete English and Traditional Chinese gameplay UI.

## Platforms & Install

Works in modern mobile and desktop browsers (phone portrait, landscape, tablet, and projector).

- **iPhone / iPad (Safari)**: Tap **Share → Add to Home Screen → Add**.
- **Android (Chrome)**: Tap **⋮ → Install** or **Add to Home screen**.

Browser visits automatically check for updates when online. Installed Home Screen copies update only when you tap **Check for updates and install** inside Help (`?`). Standalone `offline.html` files never auto-update.

## Privacy

Player names, settings, and custom questions stay strictly in your browser’s `localStorage` and are never uploaded. On the official GitHub Pages origin (`https://peterkuo.github.io/life-dial/`), one anonymous online page view is sent to GoatCounter (`taione.goatcounter.com`) with no URL query parameters, inputs, or personal data. Local previews, offline files, and embedded frames never send analytics.

## Development & Verification

```bash
# Run static & offline checks
node --test tools/verify.mjs

# Rebuild standalone offline.html / prepare preview version
node tools/prepare-preview.mjs

# Run local preview server (add --lan for mobile LAN check)
node tools/preview.mjs 4173

# Run static stability lint (from sibling webapp-kit)
node ../webapp-kit/tools/stability-lint.mjs life-dial
```

## Author & License

I write under the pen name **TaiOne**, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

Licensed under the [MIT License](LICENSE).
