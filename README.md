# GameHub

A collection of original browser games — no installs, no accounts, everything runs client-side.

**Live site:** GitHub Pages (see repo Settings → Pages)

## Games

| Game | Category | Notes |
|---|---|---|
| Pixel Brawl | Multiplayer | 4-player platform fighter — local or online (PeerJS) |
| 2D Battle Royale Online | Multiplayer | Up to 10 players, room codes |
| 2D Battle Royale | Arcade | Loot, bots, shrinking storm |
| Snake | Arcade | The declassified forbidden game |
| Meteor Dodge | Arcade | Survive the meteors |
| Soulbound: Pixel Quest | Adventure | Pixel RPG with boss battle + chiptune |
| HULKTALE | Adventure | Undertale parody (separate page) |
| Deltatale | Adventure | The GameHub archives |
| Neon Showdown | Rhythm | 4-lane rhythm battle |
| Neon Chart Editor | Rhythm | Chart songs, export WAV click tracks |
| Memory Match | Puzzle | Find all pairs |
| Tic-Tac-Toe | Puzzle | vs minimax CPU or 2 players |
| Mini Pong | Classics | First to 7 |
| Reaction Rush | Classics | Test your reflexes |
| Clicker Simulator | Classics | Idle clicker empire |
| Nebula Search | Tools | Web search + HTML viewer (needs API backend) |

## Features

- **Search & categories** — filter by name/description or browse by category; press `/` to search, `Esc` to clear
- **Records** — best scores persist in `localStorage` and show as badges on game cards
- **Surprise me** — jump to a random game
- **Touch controls** — Snake supports swipe + on-screen d-pad
- **Keyboard-safe** — game controls only capture keys while that game is open

## Project structure

```
index.html          markup for the hub + all game screens
css/style.css       design system
js/app.js           catalog, navigation, search, filters, stats API
js/games/*.js       one module per game
hulktale.html       HULKTALE (self-contained page)
api/                optional serverless endpoints (Vercel) for Nebula Search
.github/workflows/  GitHub Pages deploy
```

## Nebula Search backend (optional)

`/api/search` and `/api/browse` are Vercel serverless functions and do **not** run on GitHub Pages.
To enable them, deploy the repo (or just the `api/` folder) to Vercel and set `BRAVE_SEARCH_API_KEY`.
