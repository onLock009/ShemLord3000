repo: onLock009/ShemLord3000
branch: main

## Last sync

date: 2026-08-13T14:37:10Z

### Updated in this project

- Engine now loads as a classic script (`slot-engine.js`, exposes `window.SlotEngine`) instead of dynamic ES imports, so the page works both served and as a single inlined file.
- Character artwork is a real file (`assets/character.png`) wired directly into the template — the old drag-and-drop placeholder and its local-only state file are gone.
- Cascade refill flags newly dropped cells as `fresh`, so refilled symbols get the drop-in animation.
- `index.html` is a fully self-contained bundle (~2.9 MB, all art/audio inlined).

### Repo is behind on

- `index.html` — missing in the repo; without it GitHub Pages has no working entry point.
- `assets/bgm.mp3`, `assets/loud-sound.mp3` — never uploaded.
- `image-slot.js`, `assets/character.webp` — deleted locally, still present in the repo.

## Screen map

| Project screen | Repo files |
| --- | --- |
| Slot Machine.dc.html (main slot UI) | Slot Machine.dc.html |
| Math + RNG engine (browser) | slot-engine.js |
| Math + RNG engine (ES modules, simulation/tests) | engine.js, gameMath.js |
| Symbol art | assets/symbols/*.png |
| Character / logo / background | assets/character.png, assets/shemlord-logo.png, assets/background.jpg |
| DC runtime | support.js |
| GitHub Pages entrypoint | index.html |
