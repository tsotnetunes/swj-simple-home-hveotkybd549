# The homepage, the digital twin page, and the pages tested beside them (preview)

The source of [systemswithjudgment.com](https://systemswithjudgment.com)'s homepage and of its
`/digital-twin/` page, and the test versions they were chosen from. Each page asks visitors
one question and answers it with the system we would build. The homepage speaks to the owner
of any small business; the control, before it, to any small team. The ten product versions
each sell one product; the ten industry pages each speak to one kind of company and offer it
four of those products; the four digital twin pages sell a twin of the business. Glass controls
by [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass), light and dark.

| Page | Address |
|---|---|
| All pages, side by side | https://tsotnetunes.github.io/swj-simple-home-hveotkybd549/versions/ |
| **The homepage** (live at `/`) | https://tsotnetunes.github.io/swj-simple-home-hveotkybd549/h/small-business/ |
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

| Industry page | Address |
|---|---|
| 1. Music production schools | https://tsotnetunes.github.io/swj-simple-home-hveotkybd549/i/production-schools/ |
| 2. DJ schools | https://tsotnetunes.github.io/swj-simple-home-hveotkybd549/i/dj-schools/ |
| 3. Online course creators | https://tsotnetunes.github.io/swj-simple-home-hveotkybd549/i/course-creators/ |
| 4. Music colleges | https://tsotnetunes.github.io/swj-simple-home-hveotkybd549/i/music-colleges/ |
| 5. Lesson studios | https://tsotnetunes.github.io/swj-simple-home-hveotkybd549/i/lesson-studios/ |
| 6. Plugin makers | https://tsotnetunes.github.io/swj-simple-home-hveotkybd549/i/plugin-makers/ |
| 7. Sample pack makers | https://tsotnetunes.github.io/swj-simple-home-hveotkybd549/i/sample-packs/ |
| 8. Hardware makers | https://tsotnetunes.github.io/swj-simple-home-hveotkybd549/i/hardware-makers/ |
| 9. Music apps and AI startups | https://tsotnetunes.github.io/swj-simple-home-hveotkybd549/i/music-apps/ |
| 10. Communities and member groups | https://tsotnetunes.github.io/swj-simple-home-hveotkybd549/i/communities/ |

| Digital twin page | Its 3D model | Address |
|---|---|---|
| 1. The model: "Create a digital twin of your music business." | Three stacked plates | https://tsotnetunes.github.io/swj-simple-home-hveotkybd549/t/twin-model/ |
| 2. Ask it: "A digital twin you can ask anything." | A core and four linked groups | https://tsotnetunes.github.io/swj-simple-home-hveotkybd549/t/twin-ask/ |
| 3. It works: "A digital twin that does the busywork." | The business and its outline twin | https://tsotnetunes.github.io/swj-simple-home-hveotkybd549/t/twin-works/ |
| 4. All three: twin 1's first screen, then "ask it" and "let it work", then one real day, what is inside and the limits (live at `/digital-twin/`) | The stack with named layers, then two more models of the same four things, then a day as a clock face | https://tsotnetunes.github.io/swj-simple-home-hveotkybd549/t/twin-all/ |

They are previews, not the live site: every page asks search engines not to index it
(`noindex` in `index.html`, `Disallow: /` in `public/robots.txt`) and sends no analytics.

## Change the words

Every word is in [`content/`](content), in the same format as `index.md` in
johnvon23/ai-services: a `<!-- copy:key -->` marker, then the text, then a blank line.

- [`content/home.md`](content/home.md) is the control, and holds the words every version
  shares (the steps, two of the questions, the footer).
- [`content/versions/`](content/versions) has one file per product version. A file repeats
  only the keys it changes: its headline, its question and four answers, its free offer, its proof.
- [`content/industries/`](content/industries) has one file per industry page, in the same
  form, plus `hero.tools`: the line about the tools that industry works in.
- [`content/homepage/`](content/homepage) has the homepage: its words, its model, its four
  examples.
- [`content/twins/`](content/twins) has one file per digital twin page.
- [`content/proof.md`](content/proof.md) is the list of results a page may show, each
  taken from the live site. A version names the ones it shows by id.

Edit a file on GitHub and commit: the pages rebuild and republish in about a minute. The
checks stop a publish that breaks a rule:

- the live site's copy rules (no em dashes, no retired phrases, every booking button reads
  "Free 30-minute session");
- a number on a version's page must already be in `proof.md` or `home.md`, so a new claim
  is approved there first (a time of day is not a claim, and neither is a number in one of
  the homepage's four made-up examples, which the page labels "Example");
- a version's four answer labels hold 24 letters in total at most, so they fit one row on
  a phone (36 on the homepage, where each word stands under its drawing).

## The homepage

`content/homepage/01-small-business.md` becomes `/h/small-business/`, and `/` on the live
site. It is for an owner who has heard of AI and has no time for it: everyday words, the
apps they already have, and what stays theirs. The rules for its words are at the top of
the file. Its code is `src/HomePage.jsx` and `src/Taps.jsx`.

- **The model** (`src/twin/shop.js`) is a small shop with the four jobs that fill an owner's
  week: messages, bookings, invoices, marketing. The number on each label is what waits
  there, like the unread count on a phone. Three steps: work piles up; the AI takes it up
  and brings it back done, and the numbers go down; one finished piece comes to the owner,
  waits for the OK, and goes out through its own app. What moves is paper, never a dot. The
  model tells its story once by itself (`STORY` in `HomePage.jsx`) and rests on the last
  step; a tap takes over at once. With "reduce motion" on it stays on the first step.
- **An ordinary day** (`taps.*`, `src/Taps.jsx`) is four examples to try: what came in, what
  the AI wrote, and the one tap that sends it. "Change it" shows a second draft. The card
  holds every state at once (`Swap`), so it never changes height.
- **The apps** are named in words, not shown as logos.
- The logos of the companies the founders come from stand under the proof here, not under
  the first screen: an owner outside music does not know them.
- Near the end the page leads on to `/digital-twin/`.

## Digital twin pages

A file in `content/twins/` becomes a page at `/t/your-name/`. It is a version like any
other, with a first screen of its own: the twin as a small white 3D model beside the one
question. Picking an answer, on the tabs or on the model, turns that part of the model
coral. Under it, a section says what a twin is and what it is made of, in three parts.

- Under the first screen a twin page has one section of its own. Twins 1 to 3 say what a
  twin is made of, in three parts (`twin.part_1` to `twin.part_3`). Twin 4 shows what the
  twin does instead: two more models, "ask it" and "let it work" (the `ask.*` and `work.*`
  keys, with a line for each of the four answers). All three of its models show the same
  four things, and each has its own switch right under it (`src/ThingSwitch.jsx`): the
  four things in miniature, the one picked in the coral it has on the model. The coral is
  one pill that slides from the old choice to the new one and stays coral all the way: a
  second copy of the row, in coral with dark words, cut to the pill's shape, so a word is
  dark only where the coral covers it. (The kit's glass selector goes clear while it
  travels, which reads as black on a dark page, so these switches do not use it; the radio
  group, its one tab stop and its arrow keys are still the kit's.) A switch, or a label on a model, moves that model and its card only; the
  answer card on the first screen follows the first model's switch. On a phone the choices
  sit closer so the miniatures still fit; on a small phone the words stand alone.
- Every model has a tap mark in its top corner (`.twin-tap`): a dot in a ring, with a
  second ring that spreads from it until that model has been tapped once. It is the one
  corner no label comes near; the page test checks that at every step, pick and width.
- The second set of models is `layers` (the stack, with its layers named by `twin.layers`
  and a coral trace from a tool, past its records, to the thing in view), `answers` and
  `handoff`. Twins 1 to 3 keep the first set, unchanged.
- Twin 4 goes on after its models (`src/TwinWorks.jsx`; the `works.*`, `day.*`, `inside.*` and
  `limits.*` keys, all of them or none). It takes the place of the live site's second brain
  page, and says what that page says in the twin's own words: what a twin does that a chatbot
  does not, one real day of ours, what it reads, holds and hands back, the three lists it
  works from, how it behaves and what it cannot do. Every fact in it is on that page.
- Its day is a fourth model (`src/twin/day.js`): the 24 hours as a clock face, midnight at the
  top. The hand sweeps to the job in view; every job it has passed stands there as a sheet
  with a tick; a peg round the edge for each of the day's jobs (`day.total`, `day.early`)
  turns coral as it is done; the light and the shadows go round with the hand. The day runs
  by itself while it is on the screen, until the visitor picks a job or pauses it.
- `twin.scene` picks the model: `stack`, `graph` or `mirror`. `twin.layout` puts it beside
  the words (`split`), on the other side (`reverse`) or between the headline and the
  question (`center`).
- The models are drawn by three.js in `src/twin/scene.js`. That file loads only on a twin
  page, after the page's own script, so no other page pays for it.
- Until it has loaded, and in a browser that cannot draw 3D, the page shows a picture of
  each model from `public/twins/`. `npm run shots` makes those pictures too, so run it after
  a change to a scene (`npm run shots -- t` retakes the twin pages only).
- A model of the second set explains itself in three steps, and a click anywhere on it
  goes to the next. Each step is one idea, shown as a small story that repeats:
  - the stack is a closed block, with quiet dots coming over its edge and settling into
    each thing; then it opens, bottom layer first, into an exploded view, its layers and
    tools named, a trace drawing itself from tool to records to thing, and dots that leave
    the tool, light the records they pass and land on the thing; then it is seen from
    above, the things joined by arcs, with dots going round the way the links read;
  - "ask it" sends a question from the bubble into the core, which turns faster, reads
    from the thing in view and sends the answer to the card, whose lines are then written;
    then all four things stream into the core at once; then the card comes forward and
    its figures rise one by one;
  - "let it work" shows both plates (`work.sides` names them), with changes in every tool
    crossing the glass to its twin; then the twin alone, the tools drawn back, with one
    agent for each thing that leaves a piece of work at it; then, seen facing the glass,
    a draft that leaves the twin, waits at a gate, is approved and goes through to the
    tools behind it, with only the thing in view named.
  Each step has a sentence right under its model, as the model's caption, above the
  model's switch (`twin.step_1` to `twin.step_3`, and the same
  for `ask.` and `work.`) and may write a few words on the model itself
  (`twin.step_2.words`, a list; the check script knows how many each step needs). On a
  phone the stack names only the tool of the thing in view. The labels on the model still
  pick an answer.
- A twin page has no small titles over its headings (the lines in capitals with a coral
  dot were removed in December 2026). The words `twin.eyebrow` and `twin.label` stay in the
  content files: the share card still shows `twin.eyebrow`.
- **No dot may look like an insect.** The dots of the thing in view are coral with a glow and
  a short tail. Every other dot is a bead: small, round, pale coral, one plain colour,
  exactly on its line, all the same size (`Flow.dot` in `src/twin/motion.js`). Never a dark
  ball inside a red glow. The records are rows of small pale cards, not black dots.
- How it moves is in `src/twin/motion.js`: a dot is born at its source, gathers speed,
  slows and is taken in at its target, and never jumps back; the dots of one stream keep one
  pace and an even distance; paths are curves; what sends a dot gives a little and what takes one
  springs and ripples. A step change runs in sequence over 1.35 s: camera, shapes (a
  little too far and back), lines drawing on, words, then dots. The pointer turns the
  model with some weight. `leap()` on a scene reports the furthest a dot went in one
  frame, for tests; `run(seconds)` stops the loop and moves the model on by hand
  (`window.__twins['twin-all'].run(4)` in the console).
- A model never leaves its frame. The camera goes first into a step that needs more room
  and last into one that needs less, and each model names the points that must stay in
  sight (`reach`): if a move would carry one out, the camera stands back just enough
  (`stoodBack()` reports how much, for tests). At rest this changes nothing.
- With "reduce motion" on, the model does not turn or glide: it is redrawn once per change.
- A word between `*stars*` in a twin page's headline is set in coral.

## Nothing moves when a pick changes

Text that changes with a tab or a click (the answer under the question, a job card, the
sentence under a model) is drawn with `Swap` from `src/Swap.jsx`. It lays out every
version of the text in the same place and shows one, so the block is always as tall as
its longest version and the page never changes height. Use it for any new text of that
kind; do not show one version at a time or set a fixed height.

## What loads when

The first screen comes first; everything else waits for its turn. None of this changes
what a visitor sees.

- **Words.** A built page carries its own words in its HTML (`page-copy`, written by
  `vite.config.js`), so its script does not hold the other pages' words. Only the compare
  page, and a page named with `?v=<slug>`, load them all (`src/all-pages.js`).
- **3D.** A twin page asks for the 3D file as its script starts. A model's scene starts
  when the model is within about half a screen of the window; until then its picture
  stands in. The first model's picture loads first; the others load lazily.
- **Calendar.** Cal.com's embed starts at the first of: the calendar comes within two
  screens, a booking button is pointed at, touched or tabbed to, the address ends in
  `#book`, or the page has loaded and been quiet for a moment (`src/Booking.jsx`).
- **Pictures.** Logos and the founders' photos load lazily. The logos are lossless WebP.
  The photos are shown 56 px wide, so there is a 168 px file beside each 640 px one.
- **Glass.** The glass kit's drawing code is asked for from the HTML, beside the script.
- **Each frame.** A label's position is written only when it has changed, and the scene
  makes no new lists per frame.

## Add, remove or reorder a page

A page is one file: `content/versions/11-your-name.md` becomes version 11 at
`/v/your-name/`, `content/industries/11-your-name.md` becomes industry page 11 at
`/i/your-name/`, and `content/homepage/02-your-name.md` a second homepage at `/h/your-name/`. Every page needs its own name. Copy an existing file, change its words, then run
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
| `content/industries/*.md` | One file per industry page: only the words it changes |
| `content/twins/*.md` | One file per digital twin page: its words, its 3D scene and its layout |
| `content/homepage/*.md` | The homepage: its words, its 3D scene and its four examples |
| `content/proof.md` | Every result a page may show, from the live site |
| `src/App.jsx` | A version's page: the question and answer card, then the shared sections |
| `src/HomePage.jsx`, `src/Taps.jsx` | The homepage, and its ordinary day in four examples |
| `src/TwinPage.jsx`, `src/TwinWorks.jsx` | A digital twin page: the 3D model, the question, what a twin is made of; and its second half |
| `src/twin/` | The 3D models (`scene.js`, `shop.js`, `day.js`, three.js), the pieces they share (`parts.js`), how they move (`motion.js`) and the stage that shows them (`TwinStage.jsx`) |
| `src/marks.jsx`, `src/steps.jsx` | The small drawings; the sentence under a model for the step it is on |
| `src/Swap.jsx` | Text that changes with a pick or a step, without moving the page (see "Nothing moves" below) |
| `src/sections.jsx` | What every page shares: the logos under the first screen, steps, proof, questions, calendar, footer, the booking button |
| `src/Versions.jsx` | The compare page, `/versions/` |
| `src/Header.jsx` | The header and the light and dark switch, on every page |
| `src/site.jsx` | Which version this address shows, and its words |
| `src/shared-copy.js`, `src/all-pages.js` | The words every page shares; and every page's words at once, for the compare page only |
| `src/styles.css` | Colours for light and dark, layout, the light behind the glass |
| `src/Booking.jsx` | Cal.com's inline calendar, as in `_booking.html` of the live site |
| `src/analytics.js` | The live site's events (`book_session_click`, `calendar_viewed`, …) with the version's name, off until `posthogKey` is set |
| `public/site-config.js` | The live site's `site-config.js` keys, plus `siteUrl` |
| `public/shots/` | The compare page's pictures, made by `npm run shots` |
| `public/twins/` | Each 3D model as a picture, light and dark, made by `npm run shots` |
| `public/assets/og-home-2.png`, `og-home-1.png` | The share cards of the live homepage and of `/digital-twin/`, made by `npm run card` |
| `src/components/liquid-glass/` | Liquid Glass UI at commit 476bd84, copied unchanged (MIT, its LICENSE inside) |
| `scripts/check.mjs` | The checks; `scripts/liquid-glass.sha256` proves the kit's files are unchanged |
| `public/licenses/liquid-glass-ui.txt` | The kit's MIT licence, published with the site's files |
| `.github/workflows/pages.yml` | Build, check and publish on every push to `main` |
| `vite.config.js` | The build: one script and stylesheet, then a page per version |

## How it publishes

GitHub Pages, from GitHub Actions (Settings → Pages → Source: GitHub Actions). Every push to
`main` runs `npm ci`, `npm run build` and `npm run check`, then publishes `dist/`. The build
makes the control at `index.html`, each version at `v/<name>/index.html`, each industry page
at `i/<name>/index.html`, each twin page at `t/<name>/index.html`, the homepage at
`h/<name>/index.html` and the compare page at `versions/index.html`; all of them load the same script and stylesheet. The build
uses relative paths, so the same files work at this address, in a folder of the live site,
or at its root.

## Publish to the live site

Two addresses of systemswithjudgment.com are pages of this repository. `live.json` lists
them:

| Name | Address | Page |
|---|---|---|
| `home` | `/` | `homepage/01-small-business.md`, since December 22, 2026 |
| `digital-twin` | `/digital-twin/` | `twins/04-twin-all.md` (Twin 4), which was the homepage for two days before |

A copy of this repository sits in the live site's repository, johnvon23/ai-services, as
`_home/` (GitHub Pages does not serve a folder whose name starts with `_`), and the built
pages are committed there: the homepage at the site's root, `/digital-twin/` in its own
folder.

To change the live homepage, work in `ai-services/_home/`:

```
cd _home
npm ci
npm run build:live     # builds the live pages into dist-live/
npm run check:live     # each is the right page, search engines may keep it, no file is missing
npm run place:live     # the homepage: writes ../index.html, replaces ../app/ and ../twins/
cd ..
npm run check          # the live site's own checks
```

Then commit and push `main`: the live site is that branch as committed.

- **The two pages are placed apart.** `npm run place:live` places the homepage only.
  `/digital-twin/` stays exactly as it was committed until it is named:
  `npm run place:live -- digital-twin`. Its folder holds all it needs (its own `app/`,
  `twins/` and `assets/`), so building and placing the homepage never changes it. The two
  share their code: after a change to it, `/digital-twin/` keeps its look until someone
  places it again.
- `npm run build:live` is `vite build --mode live`. In that mode a page has no Preview
  label, its footer is the live site's (the founders), an address
  cannot ask for another page, and the other pages' words and the compare page are left
  out. Its `<head>` gets what the live site's pages have: the canonical address, the share
  card, the live site's icons, and the organisation, the founders and the page's questions
  as structured data (`livePage()` in `vite.config.js`; the fixed values are in `live.json`).
- `npm run place:live` never touches the live site's own `site-config.js`, `robots.txt`,
  icons or other pages, and replaces a folder only if it holds a page built here. The pages
  read the live site's `site-config.js`: it has no `siteUrl`, so their links to the rest of
  the site are relative.
- The share card (the picture a link to a page shows in a chat or a feed) is named in
  `live.json` as the page's `shareImage`, with its description (`shareImageAlt`):
  `public/assets/og-home-2.png` for the homepage, `og-home-1.png` for `/digital-twin/`.
  `npm run build && npm run card` draws the homepage's again from its own headline and
  model, `npm run card -- digital-twin` the other's (it needs Playwright, as `npm run shots`
  does). Platforms keep a card by its address, and `place:live` does not overwrite an image:
  to change a card, name a new file in `live.json` (`og-home-3.png`), run `npm run card`,
  then the commands above. The other pages of the live site keep their
  own card, `assets/og-image.png`.
- To make another page the homepage, change the `page` of `home` in `live.json` and run the
  commands. To add an address, add an entry (`name`, `page`, `path` ending in `/`), place it
  by its name, and add its address to the sitemap list in the live site's `_assemble.py`.
- The homepage before this one is still built by the live site's `_assemble.py`, from
  `index.md`, at `/classic`. To go back to it, see "The homepage" in the live site's README.

The pages under test stay here, at the preview address: `npm run build` and `npm run check`
build and check all of them as before, and say nothing about the live pages.

## Take the preview down

Settings → Pages → Unpublish site, or delete the repository (Settings → Danger zone).

## Credits

Glass components: Liquid Glass UI by Bilal Abdullah Gürşen, MIT licence, copied unchanged
from https://github.com/bilalgursen/liquid-glass at commit 476bd84 (December 9, 2026). The page
itself shows no credit; the licence text ships with the site's files at `licenses/liquid-glass-ui.txt`,
which is what the MIT licence asks of a copy. Keep that file when the page moves.
Built with React 19, Tailwind CSS 4 and Vite. The 3D models on the digital twin pages use
three.js 0.187.0 (MIT).
