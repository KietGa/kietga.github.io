# Kiga Games

The Kiga Studio game store: https://kietga.github.io

Plain HTML, CSS and JavaScript. There is nothing to build. Open `index.html` to see it.

## Pages

| File | What it is |
|---|---|
| `index.html`, `browse.html`, `game.html`, `about.html` | Drawn by `js/store.js`. The About text is in its `about` function |
| `fun.html` | Four small games, in `js/fun.js` |
| `js/mascot.js` | Kiko, the mascot on every page. Its name and lines are at the top |
| `img/logo.svg` | The logo. `logo-1024.png` (see-through) and `logo-1024-dark.png` are for other sites |
| `img/banner.webp`, `img/banner-small.webp` | The banner on Home, for computers and phones |
| `img/pattern.svg` | The background pattern on every page |
| `img/kiga-avatar.jpg` | The About photo. Replace it with another square picture to change it |

## Add a game

1. Put the screenshots in a folder, for example `img/mygame/`. Landscape (16:9) looks best. The first one is the cover.
2. Copy this block into `data/games.js`, inside the list, and change the values:

   ```js
   {
     id: "my-game", title: "My Game",
     desc: "One or two sentences about the game.",
     genres: ["Puzzle"], modes: ["Singleplayer"], platforms: ["PC", "Android"],
     version: "1.0", released: "2026-12-31", updated: "2026-12-31",
     badge: "", featured: false,
     images: ["img/mygame/cover.png", "img/mygame/play.png"],
     links: {
       download: "https://...",
       apk: "download/My Game.apk",
     },
   },
   ```

3. Make the small cover image:

   ```powershell
   powershell -ExecutionPolicy Bypass -File tools\make-thumbs.ps1
   ```

4. Check for mistakes:

   ```powershell
   node tools/check-games.mjs
   ```

The game now appears in New releases, Browse, search and its genre, and has its own page at `game.html?id=my-game`.

## What the values mean

| Value | Meaning |
|---|---|
| `id` | Used in the address. Lowercase letters, numbers and dashes. Don't change it later |
| `genres` | The first one is shown on the card. Reuse existing names so the genre list stays short |
| `modes` | `Singleplayer`, `Multiplayer`, `Online`, `Co-op`. `Multiplayer` puts it in Play with friends |
| `platforms` | `PC`, `Browser`, `Android` |
| `released`, `updated` | Year-month-day |
| `badge` | `"hot"`, `"updated"`, `"online"` or `""` |
| `featured` | A number shows it in the big slideshow on Home, in that order: `1` comes first. `false` leaves it out. About 6 looks best |
| `links` | Any of `play`, `download`, `googlePlay`, `apk`, and `extra: [{ label: "Mod Store", url: "https://..." }]` |
| `note` | Optional small text under "Free" |
| `publisher` | Optional. Kiga Studio if left out |
| `listed` | `false` hides the game from the store. Its page still opens |
| `oldPage` | Only for games from the old site, whose page now forwards to the new one |

To test that every download link still opens, run `node tools/check-games.mjs --links`.

If you replace a cover, run the cover script again with `-Force` at the end.

## Themes

There are two: Christmas (1 to 30 December) and New Year (31 December to 6 January). Each turns itself on between its dates, and the button in the header switches it off and on again. For the rest of the year the button offers Christmas. The dates are at the top of `js/theme.js`, the colours are in `css/themes.css`, and the pictures are in `img/christmas/` and `img/newyear/`. The year on the New Year banner is text, so it is always the right one.
