# One-question homepage: the control and ten focused versions (preview)

Test versions of the [systemswithjudgment.com](https://systemswithjudgment.com) homepage.
Each asks visitors one question and answers it with the system we would build. The control
speaks to any small team; the ten versions each sell one product to one buyer. Glass
controls by [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass), light and dark.

| Page | Address |
|---|---|
| All versions, side by side | https://tsotnetunes.github.io/swj-simple-home-hveotkybd549/versions/ |
| 0. Control | https://tsotnetunes.github.io/swj-simple-home-hveotkybd549/ |
| 1. Enrollment desk | https://tsotnetunes.github.io/swj-simple-home-hveotkybd549/v/enrollment-desk/ |
| 2. AI tutor | https://tsotnetunes.github.io/swj-simple-home-hveotkybd549/v/ai-tutor/ |
| 3. Retention warning | https://tsotnetunes.github.io/swj-simple-home-hveotkybd549/v/retention-warning/ |
| 4. Second brain | https://tsotnetunes.github.io/swj-simple-home-hveotkybd549/v/second-brain/ |
| 5. Monday page | https://tsotnetunes.github.io/swj-simple-home-hveotkybd549/v/monday-page/ |
| 6. Online program | https://tsotnetunes.github.io/swj-simple-home-hveotkybd549/v/online-program/ |
| 7. Content engine | https://tsotnetunes.github.io/swj-simple-home-hveotkybd549/v/content-engine/ |
| 8. Support desk | https://tsotnetunes.github.io/swj-simple-home-hveotkybd549/v/support-desk/ |
| 9. Product education | https://tsotnetunes.github.io/swj-simple-home-hveotkybd549/v/product-education/ |
| 10. Community | https://tsotnetunes.github.io/swj-simple-home-hveotkybd549/v/community/ |

They are previews, not the live site: every page asks search engines not to index it
(`noindex` in `index.html`, `Disallow: /` in `public/robots.txt`) and sends no analytics.

## Change the words

Every word is in [`content/`](content), in the same format as `index.md` in
johnvon23/ai-services: a `<!-- copy:key -->` marker, then the text, then a blank line.

- [`content/home.md`](content/home.md) is the control, and holds the words every version
  shares (the steps, two of the questions, the footer).
- [`content/versions/`](content/versions) has one file per version. A file repeats only
  the keys it changes: its headline, its question and four answers, its free offer, its proof.
- [`content/proof.md`](content/proof.md) is the list of results a page may show, each
  taken from the live site. A version names the ones it shows by id.

Edit a file on GitHub and commit: the pages rebuild and republish in about a minute. The
checks stop a publish that breaks a rule:

- the live site's copy rules (no em dashes, no retired phrases, every booking button reads
  "Free 30-minute session");
- a number on a version's page must already be in `proof.md` or `home.md`, so a new claim
  is approved there first;
- a version's four answer labels hold 24 letters in total at most, so they fit one row on
  a phone.

## Add, remove or reorder a version

A version is one file: `content/versions/11-your-name.md` becomes version 11 at
`/v/your-name/`. Copy an existing file, change its words, then run
`npm run build && npm run shots && npm run build` to make its picture for the compare page
(see `scripts/shots.cjs`; it needs Playwright) and commit. Delete a file to remove its
page. Every event a page sends carries its version's name, and the calendar passes a
link's `utm_campaign` on to Cal.com, so outreach links can name their version.

## Run it locally

Needs Node.js 20.19 or newer.

```sh
npm ci            # the exact versions in package-lock.json
npm run dev       # http://localhost:5173, a version at /?v=enrollment-desk, all at /?v=versions
npm run build     # the finished page in dist/
npm run check     # the copy, structure, kit and build checks (after a build)
```

## What is where

| Path | What it holds |
|---|---|
| `content/home.md` | The control's words, and the words every version shares |
| `content/versions/*.md` | One file per version: only the words it changes |
| `content/proof.md` | Every result a page may show, from the live site |
| `src/App.jsx` | A version's page: question, answer card, steps, proof, questions, calendar |
| `src/Versions.jsx` | The compare page, `/versions/` |
| `src/Header.jsx` | The header and the light and dark switch, on every page |
| `src/site.jsx` | Which version this address shows, and its words |
| `src/styles.css` | Colours for light and dark, layout, the light behind the glass |
| `src/Booking.jsx` | Cal.com's inline calendar, as in `_booking.html` of the live site |
| `src/analytics.js` | The live site's events (`book_session_click`, `calendar_viewed`, …) with the version's name, off until `posthogKey` is set |
| `public/site-config.js` | The live site's `site-config.js` keys, plus `siteUrl` |
| `public/shots/` | The compare page's pictures, made by `npm run shots` |
| `src/components/liquid-glass/` | Liquid Glass UI at commit 476bd84, copied unchanged (MIT, its LICENSE inside) |
| `scripts/check.mjs` | The checks; `scripts/liquid-glass.sha256` proves the kit's files are unchanged |
| `public/licenses/liquid-glass-ui.txt` | The kit's MIT licence, published with the site's files |
| `.github/workflows/pages.yml` | Build, check and publish on every push to `main` |
| `vite.config.js` | The build: one script and stylesheet, then a page per version |

## How it publishes

GitHub Pages, from GitHub Actions (Settings → Pages → Source: GitHub Actions). Every push to
`main` runs `npm ci`, `npm run build` and `npm run check`, then publishes `dist/`. The build
makes the control at `index.html`, each version at `v/<name>/index.html` and the compare
page at `versions/index.html`; all of them load the same script and stylesheet. The build
uses relative paths, so the same files work at this address, in a folder of the live site,
or at its root.

## Move the winner into johnvon23/ai-services

To move one version, make it the control first: copy its keys from
`content/versions/<file>.md` over the same keys in `content/home.md`. If the other versions
are no longer wanted, delete `content/versions/`; the compare page then shows the control
alone. The steps below then move the control, as before.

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
