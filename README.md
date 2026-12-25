# TodoTile

A minimal daily habit tracker in English and Persian. Tick a habit and a Persian tile star fills in petal by petal, until the day is complete.

It is plain HTML, CSS and JavaScript: no account, no server, no build step.

![TodoTile in light and dark mode, drawn with sample habits](preview.png)

## Features

- Add, rename, reorder and delete habits, with undo
- Weekly goals from 1 to 7 days, where days off don't count against you
- Streaks, a month at a glance, and a percent for each habit
- Several short notes a day
- English, and Persian with its own calendar and right-to-left layout
- Light and dark mode

## Run it

Download the files and open `index.html` in a browser.

To host it on GitHub Pages, open **Settings > Pages**, set **Source** to **Deploy from a branch**, choose `main` and `/ (root)`, and select **Save**.

## Your data

Everything you enter is saved in your browser's `localStorage`, on that device only.

- Each browser keeps its own list, and there is no backup. Clearing the site's data deletes everything.
- Safari deletes it once you have used Safari for 7 days without a tap on this page, unless TodoTile is on your Home Screen (**Share > Add to Home Screen**). The Home Screen version keeps its own list, so add it before you start.
- It is not encrypted, and other pages under the same `github.io` address can read it. Don't put anything secret in a note.
- The fonts load from Google Fonts, so Google sees a visitor's IP address.

## Change it

| File | What it holds |
| --- | --- |
| `words.js` | The app's name and all text, in both languages |
| `style.css` | The look, with the colours at the top |
| `store.js` | Saving and loading. Replace this one file to use a database |
| `app.js` | Everything the page does |
| `manifest.webmanifest` | The name and icons used on a phone's Home Screen |

The brand has three colours: lapis `#3E5CF0` for what is done or chosen, ink `#10131F` and paper `#FFFFFF`. Dark mode swaps ink and paper. English is set in Figtree and Persian in Vazirmatn.
