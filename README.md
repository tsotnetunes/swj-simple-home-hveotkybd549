# One-question homepage (preview)

A test version of the [systemswithjudgment.com](https://systemswithjudgment.com) homepage
that asks visitors one question, "Where does your week go?", and answers it with the
system we would build. Glass controls by [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass),
light and dark.

**Preview:** https://tsotnetunes.github.io/swj-simple-home-hveotkybd549/

It is a preview, not the live site: it asks search engines not to index it (`noindex` in
`index.html`, `Disallow: /` in `public/robots.txt`) and sends no analytics.

## Change the words

Every word on the page is in [`content/home.md`](content/home.md), in the same format as
`index.md` in johnvon23/ai-services: a `<!-- copy:key -->` marker, then the text, then a
blank line. Edit the file on GitHub and commit: the page rebuilds and republishes in about
a minute. The checks stop a publish that breaks the live site's copy rules (no em dashes,
no retired phrases, every booking button reads "Free 30-minute session").

## Run it locally

Needs Node.js 20.19 or newer.

```sh
npm ci            # the exact versions in package-lock.json
npm run dev       # http://localhost:5173
npm run build     # the finished page in dist/
npm run check     # the copy, structure, kit and build checks (after a build)
```

## What is where

| Path | What it holds |
|---|---|
| `content/home.md` | All the words |
| `src/App.jsx` | The page: header, question, answer card, steps, proof, questions, calendar |
| `src/styles.css` | Colours for light and dark, layout, the light behind the glass |
| `src/Booking.jsx` | Cal.com's inline calendar, as in `_booking.html` of the live site |
| `src/analytics.js` | The live site's events (`book_session_click`, `calendar_viewed`, …), off until `posthogKey` is set |
| `public/site-config.js` | The live site's `site-config.js` keys, plus `siteUrl` |
| `src/components/liquid-glass/` | Liquid Glass UI at commit 476bd84, copied unchanged (MIT, its LICENSE inside) |
| `scripts/check.mjs` | The checks; `scripts/liquid-glass.sha256` proves the kit's files are unchanged |
| `public/licenses/liquid-glass-ui.txt` | The kit's MIT licence, published with the site's files |
| `.github/workflows/pages.yml` | Build, check and publish on every push to `main` |

## How it publishes

GitHub Pages, from GitHub Actions (Settings → Pages → Source: GitHub Actions). Every push to
`main` runs `npm ci`, `npm run build` and `npm run check`, then publishes `dist/`. The build
uses relative paths, so the same files work at this address, in a folder of the live site,
or at its root.

## Move it into johnvon23/ai-services

The page was built to move without rewriting: the copy format, the `site-config.js` keys,
the Cal.com embed, the booking button label and the analytics events are the live site's.
The page's own script and stylesheet build into `app/`, apart from the shared `assets/`.

1. Copy this repository into `ai-services/simple-home/`, without `node_modules/`, `dist/`
   and `.github/`.
2. In `simple-home/public/site-config.js`, set `siteUrl` to `""` so links to the full site
   become relative.
3. In `simple-home/index.html`, delete the `noindex` line, and delete
   `simple-home/public/robots.txt` (the live site's own `robots.txt` stays in charge).
4. In `ai-services/.github/workflows/build-pages.yml`, after "Build all pages from Markdown",
   add a step that builds the page into a folder of the site, for example `/simple`:

   ```yaml
         - name: Build the one-question page
           working-directory: simple-home
           run: |
             npm ci
             npm run build
             npm run check
             rm -rf ../simple && cp -R dist ../simple
   ```

   and add `simple` to the `git add` line of the commit step. The page then answers at
   systemswithjudgment.com/simple/, beside the current homepage, for a side-by-side test.
5. To make it the homepage later, copy `dist/index.html` to the root `index.html` and
   `dist/app/` to the root `app/` instead, and stop `_assemble.py` writing `index.html`
   (keep the current homepage at another address if it is still wanted). The homepage
   checks in `scripts/check-site.mjs` then move with the old page.

## Take the preview down

Settings → Pages → Unpublish site, or delete the repository (Settings → Danger zone).

## Credits

Glass components: Liquid Glass UI by Bilal Abdullah Gürşen, MIT licence, copied unchanged
from https://github.com/bilalgursen/liquid-glass at commit 476bd84 (December 9, 2026). The page
itself shows no credit; the licence text ships with the site's files at `licenses/liquid-glass-ui.txt`,
which is what the MIT licence asks of a copy. Keep that file when the page moves.
Built with React 19, Tailwind CSS 4 and Vite.
