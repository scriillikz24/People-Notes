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

## Backups

Your notebook exists only on this phone. Use the download icon on the home
screen → **Save a backup file** and keep it in Files or iCloud Drive.
**Restore from a backup file** adds the file's people and pages; it never
deletes anything already on the phone. The app reminds you after 14 days.

## Updating the app

Upload the changed files to the same repository and raise `VERSION` in
`sw.js` (for example `people-notes-1.0.1`). Open the app twice: the first
start fetches the update, the second uses it. Your notes are kept.

## How it works

| File | What it does |
|---|---|
| `src/core.js` | People, talks, notes, the warmth status, birthdays, backup. Pure functions, no browser needed. |
| `src/orbit.js` | Turns "days since you talked ÷ their rhythm" into a place on the orbit; keeps dots and names apart. |
| `src/store.js` | Saves to `localStorage` (`peopleNotes.v1`); re-reads before every write so two tabs never overwrite each other. |
| `src/app.js` | The screens: orbit home, person page, write a page, add/edit, backup. |
| `src/app.css`, `src/fonts.css`, `fonts/` | The look. Fonts are bundled (SIL Open Font License, see `fonts/LICENSE-*`). |
| `sw.js`, `manifest.webmanifest` | Offline cache and Home Screen install. |

A **talk** ("We talked") resets someone's clock and pulls them back to the
close ring. A **note** ("Just a note") is only something to remember.

Rings: *close* = under half their rhythm, *ok* = under their rhythm,
*due* = past it, dashed = more than 1.5 times past it (drifting).

## Tests

```
node tests/core.test.mjs
node tests/orbit.test.mjs
```
