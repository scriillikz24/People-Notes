# People Notes — Orbit notebook

A private relationship tracker for iPhone. The orbit shows who you have not
talked to in a while; each person has a notebook page with what you talked
about and what to ask next time. Everything stays on your phone: no account,
no server, no tracking, works offline.

## Put it on your iPhone (about 10 minutes, free)

The app has to be served over HTTPS once, so Safari can install it. GitHub
Pages does that for free.

1. Create a free account at github.com, then a new **public** repository,
   for example `people-notes`.
2. On the repository page choose **Add file → Upload files**, drag in
   everything from this folder (keep the `src`, `fonts` and `icons` folders),
   and press **Commit changes**.
3. Go to **Settings → Pages**. Under *Branch* pick `main` and `/ (root)`,
   then **Save**. After a minute the page shows your address, like
   `https://<your-name>.github.io/people-notes/`.
4. Open that address in **Safari** on the iPhone, tap **Share → Add to Home
   Screen**, then **Add**.
5. Open the app from the Home Screen icon (not from Safari). From now on it
   works offline.

Your notes are not uploaded anywhere: GitHub only serves the app's code.
The data lives in the phone's storage for this app.

## The solar system

You are the sun; each person is a planet (Earth, Mars, Jupiter, Saturn,
Neptune, Uranus, Venus or Mercury: picked from their id, or chosen in
Edit). A planet tells the story of the relationship: a glow for how often you
talked in the last 3 months, and moons for the open questions in "Next time, ask" (gold when a
follow-up's day has come). Opening a page, the planet flies from its orbit
into the page header with the card, and back when it closes. The longer since you talked, the farther out it orbits and the
less sunlight it gets. Planets circle you, the close ones faster, as in a
real solar system; the lit side always faces you. After you log a talk, the
planet spirals in to its new orbit. You can grab any planet and drag it
around its own orbit (its distance stays, since it means something); fling
it and it keeps spinning, then slows back to its own pace, pushing any
neighbour on the same orbit along. A tap still opens the page. The motion pauses while a page or form is
open or the app is in the background, and stops with Reduce Motion
(`src/planets.js` draws, `src/sky.js` moves).

## Moving around the orbit

The orbit works like a map: pinch to zoom (up to 3×, about the point between
your fingers), drag empty sky to pan (it glides on and springs back at the
edges), double-tap to zoom in on a spot or back out. Names stay the same size
and orbit lines stay thin; the stars move less than the planets. Dragging a
planet around its orbit and tapping it still work at any zoom.
What passes under the headline goes behind Liquid Glass: it blurs more and
more towards the top (three frosted layers) and dims a little, like the
scroll edge under bars in iOS 26.
See `src/camera.js`.

## Keeping it smooth

Measured in WebKit (Safari's engine), nearly all the cost of a frame is
blending layers, not the app's code. So:

- **Motion is handed over.** When the sheet or a form glides by itself,
  `sheet.js` works out the whole spring up front and gives it to the browser as
  keyframes (Web Animations; transforms and opacities only). The graphics
  system plays it, and busy app code can't make it stutter. Following a finger
  still sets positions directly. New content is drawn before the motion starts
  (a short delay, never a paused animation). `pose(y)` says how everything looks with the
  card at y; both ways use it.
- **Few, small layers.** Each planet, moon and spark is a small layer the GPU
  moves. The stars are one still drawing; the eight that twinkle are dots of
  their own (big see-through star layers used to cost over half of a frame).
- **Blur only where it shows.** Only the band under the page's title and the
  edge over a zoomed orbit blur. Everything else has the glass look without it.
- **What can't be seen stands still.** Behind an open page the orbit's
  animations pause; untouched, planets move 30 times a second.
- No SVG element uses `opacity` (use `fill-opacity`, `visibility`), and clipped
  boxes have equal corners (Safari masks unequal ones the slow way).

## The drawer

When the app opens, the drawer at the bottom shows who to talk to next. Once
you open somebody's page, it stays with them, so pulling it up brings the same
page back. "Later", half an hour away or a fresh start return it to whoever is
due.

## A person's page

Your words on plain paper; only the name is handwritten. Under the name, one line says when you last
talked; its dot is the colour of how that compares to your rhythm. Then only
the sections that have something in them (Next time, ask; Things I know;
Pages), with small grey titles and no boxes. One quiet line in the middle adds
a question or a fact, and Edit shows the delete buttons. Birthday and years
known are at the very end. At the bottom: "We talked", and a small button for
just a note. Scrolled past the name, it shows small between the top buttons.

Tap a talk, a note or a fact to correct it. A form you close before saving
keeps what you wrote for 30 days: open it again and the text is back, with
"Start over" beside it. Drafts stay on the phone and are not part of a backup.

## Welcome

The first time the app opens, a welcome sheet introduces it the way Apple's
own apps do: five features with icons and a Continue button. It shows once;
Settings → How it works shows it again.

## Look

Apple-style throughout: glossy planets in the spirit of Apple's emoji
(smooth gradients, a highlight facing the sun), Liquid Glass controls
(round glass buttons, ✕ and ✓ on forms, a floating glass bar on pages),
and a drawer that floats like an iOS 26 sheet and grows to full width as it
opens.

The sky behind the orbit follows the time of day: dawn 5–8, a brighter
blue with a stronger sun by day, dusk 17–21, deep night otherwise. With the
iPhone in dark mode it is black, with only a faint glow low down. The
notebook is ruled paper with a red margin line, a faint grain and washi
tape on the sticky notes; at night it turns to dark paper with light ink,
following the iPhone's dark mode (or choose Light/Dark under Settings →
Notebook paper).

## Gestures

The drawer on the orbit and a person's page are one card, like the sheet in
Apple Maps. Swipe the drawer down to tuck it away so only the orbit shows
(it stays that way next time; tap or swipe up the bar to bring it back).
Drag it up to open the page, drag the page down from the top to
close it; it follows your finger, a quick flick is enough, and you can catch
it mid-way. The orbit shrinks back and dims behind the open page. Forms
(a talk, a note, settings) open as cards from the bottom with Cancel and
Save at the top; drag one down to dismiss it. Tapping still works for all of
it: the drawer's button, a dot on the orbit, the chevron, or the grabber
(`src/sheet.js`).

## Follow-ups and Things I know

**Next time, ask** holds questions for your next chat. Give one a date (the
day of their interview, exam or trip) and it becomes a follow-up: from the
day after, their dot sparks on the orbit and they come first in the drawer,
even if they are not due, for two weeks.

When you log a talk, tick the questions you asked. Type what they said and
the answer goes to **Things I know** on their page, with the question it
answers. You can also add facts yourself, or tick "Also add it to Things I
know" on a note. Facts fade as they age; after a year the app asks "Still
true?": **Yes** marks it true today, **Changed** lets you rewrite it.

## Language

English and Russian. The app follows the phone's language; to choose one
yourself, tap the download icon and pick it under **Language**. All the
words live in `src/i18n.js` (Russian plurals and date cases included), so
another language is one more dictionary there.

## Backups

Your notebook exists only on this phone. Use the download icon on the home
screen → **Save a backup file** and keep it in Files or iCloud Drive.
**Restore from a backup file** adds the file's people and pages; it never
deletes anything already on the phone. The app reminds you after 14 days.

## Updating the app

Upload the changed files to the same repository and raise `VERSION` in
`sw.js` and `APP_VERSION` in `src/app.js` (for example `1.1.2`). The next
time the app opens it downloads the update in the background and reloads
itself a moment later. If it doesn't, close it fully (swipe it away in the
app switcher) and open it again. The backup screen shows which version is
running. Your notes are kept.

## How it works

| File | What it does |
|---|---|
| `src/core.js` | People, talks, notes, asks and follow-ups, facts, the warmth status, birthdays, backup. Pure functions, no browser needed. |
| `src/i18n.js` | Every word the app shows, in English and Russian; plurals, dates, durations. |
| `src/sheet.js` | The card: drawer and page are one spring-driven sheet; forms open as cards over it. |
| `src/planets.js`, `src/sky.js`, `src/hero.js` | The planets and the sun (SVG), their motion and moons, and the planet's flight into a page. |
| `src/orbit.js` | Turns "days since you talked ÷ their rhythm" into a place on the orbit; keeps dots and names apart. |
| `src/store.js` | Saves to `localStorage` (`peopleNotes.v2`); re-reads before every write so two tabs never overwrite each other. If the saved data can't be read, it writes nothing and the app shows a screen to save the raw data instead. |
| `src/app.js` | The screens: orbit home, person page, write a page, add/edit, backup. |
| `src/app.css`, `src/fonts.css`, `fonts/` | The look. Names are in handwriting (Caveat, bundled with Cyrillic, SIL Open Font License, see `fonts/LICENSE-caveat.txt`); everything else, your notes included, is in the system font. |
| `sw.js`, `manifest.webmanifest` | Offline cache and Home Screen install. |

A **talk** ("We talked") resets someone's clock and pulls them back to the
close ring. A **note** ("Just a note") is only something to remember.

Rings: *close* = under half their rhythm, *ok* = under their rhythm,
*due* = past it, dashed = more than 1.5 times past it (drifting).

## Data versions

Version 1.1 stores schema 2 under a new key, `peopleNotes.v2`. On first
start it reads the old `peopleNotes.v1` data and upgrades it (old "ask"
lines become open questions); the old key is left untouched as a safety
copy. Backups from 1.0 can still be restored.

Every load goes through `parseBackup` in `core.js`, which copies only the
fields it knows. A new field must be added there too, or it is dropped on
the next save.

## Tests

```
node tests/core.test.mjs
node tests/asks.test.mjs
node tests/store.test.mjs
node tests/i18n.test.mjs
node tests/planets.test.mjs
node tests/orbit.test.mjs
```
