# ha-shared-display — CLAUDE.md

A Home Assistant **dashboard strategy** for shared displays (wall tablets, small Pi screens, Echo-sized screens) in any room. It is a maintained fork of `TheStockPot/bedside-clock` v0.2.2 (MIT), renamed and extended for our own use.

**Read before any work:** the design rules in `docs/design-standard.md`, and the private notes in `context/` (git-ignored, never committed): `context/DD-002.md` (the decision and the change list), `context/dsh-06-household.md` (the household side of the standard, and what is still to settle), `context/dsh-10-results.md` (the v0.3.0 release record and lessons), `context/DSH-10.md` (setup steps, historical), `context/trial-findings.md` (what the trial on the tablet showed). If `context/` is missing, stop and ask Joel for it.

---

## 1. Rules (always)

1. **Plan first.** Every change starts in plan mode: list the files, functions and lines you'll touch and how you'll test it. Wait for Joel's approval before editing.
2. **One change per branch.** Branch from `main` (`feat/<short-name>` or `fix/<short-name>`). Small commits with clear messages: `<area>: <what changed>`.
3. **Never pull, merge or cherry-pick from upstream** (`TheStockPot/bedside-clock`). Upstream is *watched, not merged*: if a fix there is worth having, describe it and re-make it here by hand.
4. **Single file, no build step, no npm dependencies.** The strategy ships as one hand-written ES module in `dist/`. Don't add a bundler, package manager or third-party library without a decision from Joel.
5. **No new outside network calls.** No `fetch`/XHR/WebSocket to hosts other than the Home Assistant instance, no CDN loads, no `eval` or `new Function`, no `localStorage`/cookies. Text goes into the DOM with `textContent`, not `innerHTML`, unless the content is a fixed literal. **Exception (Joel, 1 and 2 Jan 2027):** the Music page may load the covers of favourites, queued songs and search results from Music Assistant's address and the picture addresses set in the wizard, and only those. Both are empty by default, and no address ships in this repo.
6. **Joel reviews every diff before a tag.** Show `git diff main...<branch>` summarised by file, and point out anything that changes generated dashboard config.
7. **Keep the licence and credit.** `LICENSE` keeps the original copyright line; the README credits upstream.
8. **This repo only.** Never edit Joel's Home Assistant config repo from here. Home Assistant changes (test dashboards, resources) go through ha-mcp, and only with Joel's go-ahead.
9. **Nothing private in commits.** No hostnames, IP addresses, entity IDs, device IDs, user names, addresses or photos from Joel's home. Examples in docs use placeholders (`light.example_lamp`). Household details live only in `context/`.

## 2. Testing

- **Never test on the dashboard a tablet is using** (the live one is named in `context/`). Use a separate test dashboard, not in the sidebar.
- **Dev loop:** copy `dist/*.js` to the HA host under `/config/www/dev/`, register it as a dashboard resource (module) with a version query, and bump it on every change: `/local/dev/shared-display-strategy.js?v=<n>`. `/local/` is cached for 31 days, so an unchanged URL serves the old file.
- **Never load the dev copy and the Marketplace copy together.** They register the same element names. Remove one before adding the other.
- **Claude never touches the Home Assistant filesystem.** Joel copies and removes files there, including the dev copy.
- **The tablet's page sensor can lag by about 30 seconds.** After sending the tablet back, wait for the sensor to show the normal page before calling the test finished.
- **Check on the real screen:** with ha-mcp, open the test page on the tablet with `fully_kiosk.load_url`, wait a few seconds, read the screenshot image entity, then load the tablet's normal page again and confirm with another screenshot. Never change a tablet's Start URL for a test. Details in `context/`.
- **Check the browser console** for errors from the strategy and from the cards it generates config for.
- ha-mcp is in **Read Only Mode** by default. Ask Joel to switch it off for a test session and back on afterwards. Delete test dashboards and test helpers when done.

## 3. Releases

1. Branch merged to `main` after Joel's review.
2. Tag `vX.Y.Z` (semver: patch = fix, minor = new option or page, major = breaking config change) and create a GitHub release.
3. Record for Joel: tag, tag commit, and `sha256` of each shipped file in `dist/`. He adds them to his component register.
4. Joel installs through the Home Assistant Marketplace (custom repository, Dashboard). The installed file's hash must match.
5. Keep the previous tag for rollback. Never move or delete a published tag.

## 4. Compatibility

The strategy generates config for: Bubble Card, Navbar Card, Mushroom, card-mod, Advanced Digital Clock, Calendar Card Pro, Simple Timer Card and Home Assistant's own cards. When changing generated config, check the target card's current documented options; a breaking change in one of those cards is ours to fix here. Note which card versions a change was tested with in the commit message.

## 5. Naming

- Strategy type: `custom:shared-display` (element `ll-strategy-dashboard-shared-display`; verify the exact registration pattern in the code).
- No "bedside clock", "bedside" or Echo-only wording in names, labels, wizard text, file names or identifiers. Echo Show 5 and Echo Show 8 remain as *device profiles* among others (Tablet, Pi 5").
- Upstream is mentioned only in `LICENSE`, the README credit and this file.
