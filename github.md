repo: onLock009/ShemLord3000
branch: main

## Last sync

date: 2026-08-13T14:19:00Z

### Updated in this project

- Local version is ahead of the repo: index.html is now a fully self-contained 2.5 MB bundle (all symbols, logo, background and audio inlined) instead of the 256-byte redirect stub in the repo.
- Audio assets `assets/bgm.mp3` and `assets/loud-sound.mp3` exist locally but are not yet in the repo.
- Cascade refill now flags newly dropped cells as `fresh` so refilled symbols get the drop-in animation.
- Slot Machine.dc.html carries `ext-resource-dependency` meta tags so the bundler picks up JS-referenced symbol art.

## Screen map

| Project screen | Repo files |
| --- | --- |
| Slot Machine.dc.html (main slot UI) | Slot Machine.dc.html |
| Math + RNG engine | engine.js, gameMath.js |
| Symbol art | assets/symbols/*.png |
| Logo / background | assets/shemlord-logo.png, assets/background.jpg |
| Image placeholder component | image-slot.js |
| DC runtime | support.js |
| GitHub Pages entrypoint | index.html |
