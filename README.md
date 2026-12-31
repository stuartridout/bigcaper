# bigcapergames.com

The website for Big Caper Games. One page, and one for addresses that aren't there. It's plain HTML, CSS and JavaScript. There's no build step and nothing to install.

## See it

```sh
npx serve site
```

## What's where

| File | What it is |
| --- | --- |
| `site/index.html` | The page, words and all. The logo's drawn in it, finished, so it's right with no script |
| `site/styles.css` | How it looks. The colours are at the top |
| `site/caper.js` | The logo's movement: the arm, the taps, and the B looking round |
| `site/line.js` | The line down the page. It works itself out from where things are, so moving a section moves the line |
| `site/404.html` | "There's nobody here" |
| `site/staticwebapp.config.json` | Security headers, caching and the 404, for Azure Static Web Apps |
| `site/assets`, `site/fonts` | Pictures and fonts. Nothing's fetched from anywhere else |

## Rules

- British English. Short sentences. No em dashes.
- Red is the R and its arm, and nothing else. Yellow is the glove, and whatever it wants you to press.
- The line's decoration. It stays behind the words, and the page has to make sense without it.
- Anybody who's asked for less motion gets the finished logo, and the line already drawn.
- `goat-or-bust-logo.webp` is as supplied in the `goatorbust` repo. Never edit or re-encode it.
- The Flummox logo and the two screens come from `flummoxv2`'s own code. If the characters change there, take new ones.
- No cookies, no analytics and nothing from another site. The foot of the page says so, so change that line if it stops being true.
- No prices. Each game says its own.

## Facts that live somewhere else

If one of these changes, change it here too: 2 to 12 players and about ten minutes (GOAT or BUST's front page), up to 2,000 players and eight kinds of round (Flummox's front page), and the company's name, number and registered office (`packages/shared/src/company.ts` in both games).
