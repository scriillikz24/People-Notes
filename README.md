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

Each planet is a small drawing of its own (an `<a>` with an inline SVG and an
HTML name, in `.planets` over the orbit's centre), moved with a CSS transform,
so orbiting redraws nothing: the GPU slides the layers. The sun is three
layers too: the halo and corona are soft glows drawn once and only scaled by
the GPU (the corona breathes by a CSS animation of its layer), the disc is
drawn sharp. The rings are the one big drawing, and it stays still. While a pinch or zoom animation runs, the planets' drawings are only
scaled; when it ends, each is resized and drawn again sharp. Planet gradients come from the `<defs>` in the orbit's SVG.

Beyond that, the orbit is kept cheap to draw: the stars
are a separate layer (merged into a few paths, moved by the compositor when
panning, twinkling by layer opacity), no SVG element uses `opacity` (it costs
a compositing node per element; `fill-opacity` and `visibility` don't), the
corona and sparks are animated in the same loop as the planets, the planets
are drawn 30 times a second unless a finger or the view is moving, and the
glass under the headline exists only while the orbit is zoomed or moved.

Opening and closing a page changes only transforms and opacities, which the
phone's GPU handles without redrawing anything: the two panes (drawer and
page) and the dimming are layers of their own, and the floating sheet's inset
and round bottom corners come from a frame that is scaled in while the card
inside is scaled back out (an animated `clip-path` made Safari repaint the
whole page every frame).

## A person's page

Laid out like an Apple app on paper. The top buttons stay pinned; scrolled
past the big name, it shows small between them over a band of glass (like a
large title collapsing in iOS). Under the name: chips (birthday, years known,
recent talks), then a panel with how long since you talked, a badge
(close / ok / due / drifting) and a meter against the rhythm. Then sections
with bold titles and round glass "+" buttons: Next time, ask (a warm panel),
Things I know (rows with chevrons), and Pages, each a panel with a coloured
icon tile for its kind (call, text, met, talked, note), handwriting on its own
ruled lines; deleting is behind Edit. At the bottom, a Liquid Glass bar.

Glass where it floats over moving words (top band, its buttons, the bottom
bar) really blurs; panels and chips sit on plain paper, so they get the glass
look (fill, rim, light on the top edge) without a blur, which would look the
same there and cost a lot while scrolling. The page's planet is drawn once;
its moons are small layers that sky.js moves.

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
blue with a stronger sun by day, dusk 17–21, deep night otherwise. The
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
| `src/app.css`, `src/fonts.css`, `fonts/` | The look. Fonts are bundled with Cyrillic, except Space Grotesk, which has none, so Russian falls back to the system font there (SIL Open Font License, see `fonts/LICENSE-*`). |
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
