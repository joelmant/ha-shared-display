# Shared display design standard

What a shared display built with this strategy should look like and how it should behave. A shared display is a wall tablet, a small Raspberry Pi screen or a smart display that several people use, often from across the room.

- Describes **v0.10.1** ("Now") and what later releases must reach ("Standard").
- Rules have IDs (`T-1`, `L-3`). Quote the ID in commits and reviews.
- `vh` is 1% of the screen height. Pixels are CSS pixels.
- Example sizes in pixels are for the reference sizes in L-1: `tablet` 1340 × 800, `small` 788 × 394.
- The [gap list](#8-gap-list) maps each unmet rule to a release.

**Where "Now" statements come from**

| Mark | Meaning |
|---|---|
| No mark | Read from the v0.10.1 strategy code |
| **[Card]** | What a third-party card does by itself. Checked in Bubble Card 3.4.3 and Navbar Card 1.8.0. Can change when the card is updated |
| **[Trial]** | Seen on one 1340 × 800 tablet with a glass-style theme, December 2026. **Not in the strategy code, and not proof of how it behaves elsewhere.** Check again before relying on it |

Numbers in the "Standard" column and in the rules are design targets. The `tablet` layout has been checked on a real 1340 × 800 tablet, but not for reading distance on a wall. `small` has only been checked in a browser.

## 1. Design tokens

### Where values come from now

| Kind | Now (v0.10.1) | Source in `dist/shared-display-strategy.js` |
|---|---|---|
| Colours | Five, from the chosen colour scheme or picked from the background picture. The user can change each one in the wizard | `SCHEMES`, `resolvePalette()`, `paletteFromClusters()`, `applyPaletteOverride()` |
| Panel colours | Worked out from those five, and darkened (dark set) or lightened (light set) until text is readable | `panelBg()`, `solidBg()`, `darkenFor()`, `lightenFor()` |
| Navbar and page text colours | The palette's `text` | `inkVars()` |
| Font sizes | One set per form factor, in `vh`. Without timer helpers, the running timer view still has some of its own | `FORMS` |
| Corner radius | `3vh` on every card, `999px` on buttons and bars inside a card | `BLOCK_RADIUS`, `PILL` |
| Spacing | `edge`, `gap`, `pad` and `inner` | `SPACING`, `pagePadding()` |
| Surfaces | Set by the strategy on every card, so a theme can't restyle them | `surfaceCss()` |
| Light and dark | Two sets from the same five colours. `color_mode` is `dark` (default), `light` or `auto` | `paletteFor()`, `lightGradient()` |
| Background | The scheme's gradient, a picture or none, chosen apart from the colours | `backgroundFor()` |

Most of this CSS reaches the cards through card-mod or Bubble Card's `styles` option.

### Rules

- **T-1 One token set.** All colours, font sizes, radii, spacing and touch sizes come from one token object in the strategy, with values per form factor. Card CSS refers to tokens and holds no values of its own.
- **T-2 Colours.** Keep the five colours below. Any other colour is worked out from them, apart from the heating and cooling tints.

  | Token | Used for |
  |---|---|
  | `accent` | Selected navbar item, sliders, main buttons |
  | `accent2` | Weather block, secondary buttons |
  | `track` | Panel behind blocks, slider and progress tracks |
  | `ink` | Text on `accent` |
  | `text` | Text and icons on panels |

  The colour scheme and the background are separate choices. A scheme's colours can be used over any picture, or the colours can come from the picture.

- **T-3 Contrast.** Text is at least 4.5:1 against its panel. Large shapes such as slider fills are at least 3:1.

  Weather and Calendar have no panel, so over a picture their contrast depends on the picture and its brightness setting. Look at both pages on the display after changing either.
- **T-4 Radius.** Every card has the same corner radius, `3vh`, set by the strategy and not by the theme (24px on `tablet`, 12px on `small`). Inside a card, buttons and bars may use the `pill` radius (`999px`). No other radii.
- **T-5 Spacing.** Four values, used everywhere:

  | Token | Value | `tablet` | `small` | Used for |
  |---|---|---|---|---|
  | `edge` | 6vh | 48px | 24px | Screen edge to the nearest visible surface |
  | `gap` | 3vh | 24px | 12px | Between cards, and between cards and the navbar |
  | `pad` | 3vh | 24px | 12px | Inside every tile, all four sides |
  | `inner` | 2vh | 16px | 8px | Between items inside a tile, such as buttons |
- **T-6 Text sizes.** `glance` and `read`, per form factor. See section 3.
- **T-7 Light and dark.** Light and dark are two sets of colour values behind the same token names. A display uses one set, or follows the Home Assistant theme's mode. Layout never changes between them.

  | | Dark set | Light set |
  |---|---|---|
  | Panel | `track`, darkened as now, 80% opaque | `accent` mixed 85% towards white, 80% opaque |
  | Text on panels | `text` | `ink`, or near-black when `ink` is too light |
  | Contrast | T-3 | T-3 |

  **Now:** as above. In the light set, `accent` is darkened to 3:1 where it marks something on a panel, and gradients are lightened. A picture fades towards the page colour of the set in use, even when the Home Assistant theme is in the other mode. `auto` is read when the page loads (gap 32).

- **T-8 Theme independence.** The strategy sets every surface it needs (background, border, shadow, radius, glass layer) on the cards it generates. A page must look right on the default theme and on a glass-style theme.

## 2. Components

All components follow these rules:

- **C-1 States.** State is never shown by colour alone. Every component that can be in one of these states shows it like this:

  | State | Look |
  |---|---|
  | On | Panel in `accent`, text and icon in `ink`, and the state in words |
  | Off | Normal panel, text and icon in `text`, and the state in words |
  | Pressed | A layer of the text colour at 12% over the whole tile or button, cut to its corners. Appears within 100 ms of the touch, stays at least 150 ms, and fades within 300 ms of letting go. Nothing moves or changes size |
  | Unavailable | Icon at 40% opacity, "Unavailable" in words at full contrast. Tap does nothing; hold still opens details |

  Sliders show "on" with their fill instead of a full `accent` panel.

  "On" includes open, opening, closing, unlocked, unlocking, cleaning, mowing and active. Scenes, scripts and buttons have no on or off, so they only say when they are unavailable.

  **Now:** as above, with these exceptions:

  - An unavailable graph ignores hold as well as tap.
  - The weather card on Home is Home Assistant's own, and still opens details on a tap.
  - Tiles that open a Kiosk Satellite view have no entity, so they are never unavailable.
- **C-2 Proportions.** Text and icons are never stretched or squashed. Their width-to-height ratio is within 5% of the same text or icon in a plain card on the same screen.
- **C-3 Touch.** Hold opens the entity's details. Tap does the most useful thing for that kind of entity.

### Clock header

| | Now (v0.10.1) | Standard |
|---|---|---|
| Card | Advanced Digital Clock | Same |
| Size | Beside blocks: time 19vh, date 5vh (`small`: 26vh and 9vh, with a short date). Clock only: time 29vh, date 7vh (`small`: 32vh and 9vh) | Time at least `glance`, date at least `read` |
| Padding | Beside blocks: 0, centred in its quadrant. Clock only: 22vh from the top (`small`: 14.7vh) | Beside blocks: same. Clock only: centred, at least `edge` on every side |
| Surface | None, on any theme | No visible box |
| Radius | `3vh`, with nothing visible to round | T-4, if a surface is ever shown |
| States | None. 12-hour time has no am/pm | Same |

### Room and control tile

| | Now (v0.10.1) | Standard |
|---|---|---|
| Card | Bubble Card, `button` type | Same |
| Size | One quadrant (4 rows, 42.5vh with the navbar), or half a quadrant | Same grid |
| Padding | `pad` (3vh) on all sides | `pad` (3vh) on all sides |
| Text | Full tile: name and state 4.6vh. Half tile: 4.3vh. Icon 6.5vh. `small`: 9vh text, 11vh icon | Name at least `read` |
| Radius | `3vh` | T-4 |
| States | As C-1, for every kind of entity | C-1 |
| Tap | Toggles, runs, or opens details, by entity type. Scenes, scripts and buttons run from a tap anywhere on the tile. Covers without a position only move from a tap on the icon. Valves and locks show their state, and only open details | Same. Whether tap operates valves and locks is an option |

On a full tile the name is in the top right corner and the state in the bottom right. On a half tile both are at the bottom left.

### Sensor tile

| | Now (v0.10.1) | Standard |
|---|---|---|
| Card | Mini Graph Card for a graph, Bubble Card for a value | Same |
| Size | Graph: a full quadrant. Value: full or half | Same |
| Padding | `pad` (3vh) on all sides for text and icon. The graph line runs to the tile's edges | `pad` (3vh) on all sides for text and icon. The graph line may still run to the edges |
| Text | Value on a full tile: `glance` (13vh), smaller when the text is too long for the tile, but never below `read`. Half tile: 4.6vh. Graph: `read` | Same |
| Radius | `3vh` | T-4 |
| States | As C-1. A graph hides its line. **Not tried on a live graph yet** | C-1. Never shows an old value as if it were current |

### Media tile (Music Assistant and other players)

| | Now (v0.10.1) | Standard |
|---|---|---|
| Card | Bubble Card, `media-player` type | Same, or Home Assistant's own media control card |
| Size | Full quadrant, or half with play/pause only | Same |
| Padding | `pad` (3vh) on all sides, `inner` (2vh) between buttons | `pad` (3vh) on all sides, `inner` (2vh) between buttons |
| Text | Full tile: name 4.6vh, state 4.3vh. Half tile: both 4.3vh. A full tile also shows the track's title and artist, at `read`. On `small` it has room for two lines: the title and the state | Title and artist shown on a full tile while playing |
| Buttons | 8vh high, 13vh on `small` | 8vh on `tablet` (64px), 13vh on `small` (51px) |
| Radius | `3vh`; buttons `999px` | T-4 |
| States | Cover art behind a full tile while playing, weakened until the text reads (T-3). Holding the tile opens the details. Pressed and unavailable as C-1 | Playing, paused and idle each shown in words and by the play/pause icon. Unavailable as C-1 |

Cards that load code, fonts or CSS from outside the Home Assistant server are not used.

### Navbar

| | Now (v0.10.1) | Standard |
|---|---|---|
| Card | Navbar Card, floating, right side | Same |
| Size | `tablet`: 68px buttons, 36px icons, up to 7 buttons. `small`: 56px buttons, 28px icons, up to 5. 8px gap | `tablet`: 68px buttons, up to 7. `small`: 56px buttons, up to 5. Extra pages go into "More" |
| Padding | Not set by the strategy. 12px top and bottom, 8px at the sides **[Card]** | 12px top and bottom, 8px at the sides, 8px between buttons |
| Labels | None. An old `show_labels` setting is kept and ignored | None |
| Radius | `3vh` | T-4 |
| States | Current page: icon in `accent`, on a 30% `accent` background. Light button: a filled bulb in `accent` when on, an outline in `text` when off, and a bulb with an alert mark when unavailable. Pressed as C-1 | Same |
| Light button | Toggles one light, or opens the Lights page (`navbar.light_action`) | Same |
| Visibility | Each button can have conditions, see below | Same |

The highlight changes with the colour scheme. With colours from the picture, `accent` is picked from it. A light blue highlight on a photo with a pale sky is correct.

**Button conditions.** `visibility` is a list of Home Assistant dashboard conditions, and all of them must be true. It can be set on a page (`pages.<page>.visibility`), a home screen (`pages.home.screens[n].visibility`), a shortcut (`navbar.shortcuts[n].visibility`) and the light button (`navbar.light_visibility`).

- **Supported:** `state`, `numeric_state`, `user`, `screen`, `time`, `and`, `or` and `not`. They follow Home Assistant's rules: a missing entity counts as `unknown`, and `not` is true unless all its conditions are met.
- **Not supported:** `template`, `sun`, `zone`, `device`, `location`, `view_columns` and `for`. The wizard refuses them. In hand-written config the button stays visible, and the browser console says why.
- A condition hides the button, not the page. The page still opens from its address, and by swiping when the navbar is hidden.
- If a condition can't be checked, the button shows.
- A button hidden by user conditions alone takes no space. Other hidden buttons keep their place when the strategy works out whether "More" is needed. "More" hides when everything in it is hidden.
- `time` and `screen` are checked again at the next state change in Home Assistant, usually within seconds.

### Lights page

| | Now (v0.10.1) | Standard |
|---|---|---|
| Card | The room and control tile | Same |
| Opened by | The navbar light button, when `light_action` is `page`. It can also be a start page. There is no Lights page while the navbar is hidden | Same |
| Number | Up to 6 lights on `tablet`, 4 on `small`, from `pages.lights.entities` | Same |
| Layout | 1 or 2 lights: full-height tiles. 3 or 4: two by two. 5 or 6: three columns by two rows, laid out like half tiles | Same. No scrolling |
| States | As C-1 | C-1 |

### Timer page

| | Now (v0.10.1) | Standard |
|---|---|---|
| Card | With timer helpers: the strategy's own card. Without: Simple Timer Card, whose running view has its own sizes (gap 31) | Timer helpers |
| Number | Up to 3 timers on `tablet`, 2 on `small`, from `pages.timer.entities` | Same |
| Nothing running | A grid of quick-start buttons, with Custom at the bottom | Same |
| Running | A row of quick-start buttons, then one panel per timer with its name, length, countdown, progress bar and buttons. The row goes when every timer is in use, so a running timer is never replaced | Same. No scrolling |
| Countdown | `tablet`: 30vh, 20vh or 13vh with 1, 2 or 3 timers. `small`: 36vh or 26vh. With two timers, a time of an hour or more is smaller | Never below `glance` |
| Other text and buttons | At least `read` and `touch` | T-6, L-5 |
| Radius | `3vh`; buttons `999px` | T-4 |
| States | Running, Paused and Unavailable in words. "Time's up" for 60 seconds, on a display that saw the timer running. The buttons don't work while the timer is unavailable or the connection is down | C-1 |
| Stop | On "Time's up". Stop, or a tap anywhere on the panel, clears the message on that display and stops the alert player, if one is set. Taps in the first second are ignored. If the player can't be stopped, the message comes back | C-1, L-5 |
| Quick-start row on `small` | Also hidden while two timers show and one says "Time's up", because both don't fit | No scrolling |
| End sound | None from the page. A Home Assistant automation makes it | Same |

The rows after "Card" describe the page with timer helpers. The countdown uses the display's own clock, so a wrong clock shows a wrong time.

### Music page

| | Now (v0.10.1) | Standard |
|---|---|---|
| Card | The strategy's own card. Favourites, Search, Speakers, Modify and, on `small`, Queue are Bubble Card pop-ups that hold the same card | Same |
| Player | One Music Assistant player, from `pages.music.entity`. Another speaker can be chosen under Speakers; the page goes back to its own player when it is opened again | Same |
| Layout | More than one song in the queue: on `tablet`, what is playing on the left and the queue on the right; on `small`, what is playing, with a Queue button. A radio station or a single song fills the page. When repeat leaves one song of a longer queue, the queue stays until another song plays; when turning Autoplay off leaves one, it closes | Same. No scrolling by hand |
| Title and artist | One line each. Beside the queue they are to the right of the cover, which is about a third of the screen's height; the player's name and state are below it. A text that doesn't fit holds for 5 seconds, moves left to its end at 7vh a second, holds for 5 seconds and goes round. It stands still, ending in "…", when the device asks for less motion, and starts again from the beginning when the screen comes back on. Names in lists don't move | Same. One or two moving lines at a time |
| Queue | From the current song on, in pages. A tap jumps to a song. 30 seconds after the last tap on its arrows it goes back to the current song. It is read again 3 and 15 seconds after a change (a song, shuffle, repeat or Autoplay), and every 30 seconds while music plays or is paused | Same |
| Favourites | In pages, one kind at a time. A line under the list says what a tap does; the three dots offer the other choices. While a record plays, a tap opens those choices. The pop-up closes once the music has started | Same |
| Search | Off unless `pages.music.search` is on. Searches only when asked to, each kind when it is first shown, up to 20 results. A tap does what it does for a favourite: it replaces the queue (`replace_queue`, on by default); while a record plays it opens the choices. A radio station always plays. `tablet`: tabs, 3 results a page. `small`: one button steps through the kinds, 2 results a page | Same |
| On-screen keyboard | If it makes the page lower, the search pop-up keeps its sizes and shows only the text box and Search | Same, for any text box on a page |
| Shuffle and repeat | Beside previous, play and next. Icons only: each state has its own icon, on is also `accent`, and a screen reader hears it in words. A tap on repeat goes from off to all to one. Disabled for radio and other live sources, and when there is no Music Assistant queue | C-1 |
| Progress bar | Time played, bar and song length. Only dragging seeks, after 10px sideways; a tap does nothing. While paused or idle it shows the place and can't be dragged. None for live sources or when the length is unknown | Same. At least 48px high to touch (L-5). **Exception:** `tablet` only, as `small` has no room for it |
| Autoplay | A button in the top bar, `accent` while it is on. It is Music Assistant's own switch for the player. **Exception to C-1:** on a display only the colour says so, to leave room for Clear queue; a screen reader hears it in words. Disabled while repeat is on and wherever shuffle is | Same. **Exception:** `tablet` only, as the top bar on `small` is full |
| Clear queue | Last in the top bar. One tap stops the music and empties the queue, without asking first. Disabled when there is no queue | Same. **Exception:** `tablet` only, as the top bar on `small` is full |
| Speakers | Name, state and volume for each. Modify adds and removes speakers, and a button that also turns a speaker on says so | Same |
| Text and buttons | At least `read` and `touch` | T-6, L-5 |
| Radius | `3vh`; buttons `999px` | T-4 |
| States | Playing, Starting, Paused, Idle, Off and Unavailable in words. A favourite, a jump or a speaker change that fails says so for 10 seconds where it was tapped. Play says "It didn't start. Try again" if no music starts in 15 seconds. Home Assistant shows its own message when it refuses another button. A record is not recognised yet (gap 42) | C-1 |
| Covers | What is playing: through Home Assistant. Lists: from Music Assistant at `pages.music.music_address`, then only from the addresses in `pages.music.picture_hosts`. Both are empty by default. Otherwise an icon | Same |

### Climate pop-up

| | Now (v0.10.1) | Standard |
|---|---|---|
| Card | `tablet`: Home Assistant's thermostat card in a Bubble Card pop-up. `small`: Bubble Card, `climate` type | Same |
| Colours | The panel and text of the set in use, with no see-through. Heating and cooling have their own tints | T-2, T-3, T-7 |
| Text and buttons | At least `read` and `touch`. The opened mode and fan lists on `small` are smaller (gap 39) | T-6, L-5 |
| Radius | `3vh`; buttons `999px` | T-4 |

## 3. Layouts by form factor

- **L-1 Form factors, not devices.** Layout depends on screen size. A device profile only picks a form factor and adjusts for that device's quirks.

  | Form factor | Screens | Reference size | Device profiles |
  |---|---|---|---|
  | `small` | About 5" (Pi display, Echo Show 5) | 788 × 394 | Echo Show 5 |
  | `tablet` | 8–11", landscape | 1340 × 800 | Tablet, Echo Show 8 |

- **L-2 Grid.** Home is two columns by two rows. The clock takes one quadrant. The others hold one full tile or two half tiles each. `tablet` shows up to 5 tiles. `small` shows up to 3, all full size: use fewer tiles rather than smaller text.
- **L-3 Safe margins.** Nothing sits closer than 6vh to the top, bottom or left edge, or closer than 3vh to the navbar or another card. This applies to **visible surfaces**, not only to text.
- **L-4 Full use of the screen.** Measured on Weather, Calendar and Timer, at the reference size and inside the margins:
  - **Height:** no empty band taller than **20vh** (160px on `tablet`, 79px on `small`). A band is empty if it runs the full width with no text, icon, button or visible card edge in it.
  - **Width:** content spans at least **80%** of the space between the left margin and the navbar gap.
  - Calendar is measured with enough events to fill it.

  **Now:** Weather (tallest empty band 17vh) and the Timer meet this. With timer helpers, the Timer's tallest empty band is 18vh, measured with nothing running and with 1, 2 and 3 timers. Not measured yet: Calendar with enough events to fill it.
- **L-5 Touch targets.** At least 48 × 48px on every form factor. Aim for 64px on `tablet`.
- **L-6 Readable text.** Two sizes, based on capital letters being at least 1/250 of the viewing distance.

  | Token | Read from | `tablet` (10") | `small` (5") | Used for |
  |---|---|---|---|---|
  | `glance` | 3 m | 13vh | 26vh | Time, running countdown, main temperature, full-tile values |
  | `read` | 1 m | 4.3vh | 9vh | Names, states, dates, events |

  An 8" tablet needs about a quarter more. These numbers are calculated, not yet checked on a wall. A value too long for its tile may be smaller than `glance`, but never smaller than `read`.

- **L-7 No scrolling** on Home, Lights, Weather or Timer.

### Kiosk screenshots can be wrong

Tile text once looked squashed and the clock's digits narrow in screenshots taken by a tablet's kiosk browser **[Trial]**. The real screen was right: the fault was in the screenshot. The same screenshots can draw the navbar as a thin strip.

- Don't judge shapes, corners or alignment from a kiosk screenshot. Look at the real screen, or measure the page in a desktop browser at the reference size.
- Test on both the default theme and a glass-style theme.

## 4. Naming

| Object | Pattern | Example |
|---|---|---|
| Dashboard URL | `dashboard-shared-<formfactor>` | `dashboard-shared-tablet` |
| Dashboard title | `Shared <Form factor>` | Shared Tablet |
| Test dashboard | `dashboard-shared-<formfactor>-test` | `dashboard-shared-tablet-test` |
| View path | The page's name | `home`, `home-2`, `lights`, `weather`, `calendar`, `timer` |
| Config template | `shared-<formfactor>-<purpose>` | `shared-tablet-kitchen` |
| Entity | `<domain>.<area>_<device>[_<function>]` | `light.example_room_lamp` |

- **N-1** Dashboards are named for their form factor, never for a room, device or product.
- **N-2** Several displays of one form factor share one dashboard. Differences between them come from section 5.
- **N-3** Entity IDs are area + device + entity. The strategy never invents or renames entities.
- **N-4** View paths don't change between releases, because Start URLs and automations use them. Two paths don't match their page name (`baby-monitor`, and `zones` for Climate) and are kept for that reason.

## 5. Per-device identity

- **D-1 Identity is the Home Assistant user.** Each display signs in as its own non-admin user. The strategy looks that user up to find the display's settings:

  | Setting | Example |
  |---|---|
  | Form factor | `tablet` |
  | Background | An image reference |
  | Start page | `home` |

- **D-2 Fallback.** A user with no entry gets the dashboard's default settings. So does any setting left blank in an entry.

  **Now:** D-1 and D-2 as above, in `displays`, set on the wizard's **Displays** step:

  ```yaml
  displays:
    - user: <user ID, or display name>
      name: Example Display User # a label only
      device: tablet
      custom_background: media-source://media_source/local/example.jpg
      start_page: weather
  ```

  The wizard stores the user's ID, so renaming the user doesn't break the entry.
- **D-3 `{device}` is not an identity.** `{device}` in a background URL becomes the profile name (such as `echo_show_8`). Two tablets on the same profile get the same picture, so it can't tell displays apart. Use an entry in `displays` for that.
- **D-4 Start URL.** It only opens the first page, and carries no settings, because URL parameters are lost when the navbar changes page. If it has no page name (`/dashboard-example`), it opens the user's `start_page`, or the first page without one. If it names a page (`/dashboard-example/home`), that page always opens.
- **D-5 Hiding the header.** Kiosk Mode hides it by user, in a block beside `strategy:`. Saving the wizard must keep that block, and any other top-level setting.

  ```yaml
  kiosk_mode:
    user_settings:
      - users: ["Example Display User"]
        kiosk: true
  ```

  **Now:** as above. The wizard's header setting has three values:

  | Value | What the strategy generates | Header |
  |---|---|---|
  | `managed` (default) | Nothing | The dashboard's own block decides. Without one, it is shown |
  | `hidden` | A `kiosk_mode` block | Hidden at every width, except for the users in `header_users` |
  | `shown` | A `kiosk_mode` block | Always shown |

  A generated block replaces the dashboard's own while it is chosen, so shared displays use `managed`.

- **D-6 Private pictures.** Files under `/local/` can be opened without signing in. Backgrounds that shouldn't be public use a media-source reference to Home Assistant's own media folder (**My media**). Pictures under **Image upload** are served without sign-in too, although the media picker lists them, so the wizard offers no upload.

## 6. Bubble Card modules

- **M-1** Don't install a module from the Bubble Card Module Store without a review. Modules can run JavaScript with the viewer's rights.
- **M-2** A review reads the module's whole YAML, including its CSS and every JavaScript template. Look for network calls, outside links, access to sign-in tokens, and service calls.
- **M-3** Approve one exact version. A changed module is a new review.
- **M-4** Record approved modules here.

  | Module | Version | Reviewed on | Reviewer | Used for |
  |---|---|---|---|---|
  | None approved | | | | |

The strategy itself needs no modules.

## 7. Updates

- **U-1** Every card stays on its reviewed version, with auto-update off. This includes this strategy.
- **U-2** Each update is reviewed against the component register **before** it is installed.
- **U-3** The register is updated in the same change as the install: version, tag commit and file hash.
- **U-4** After installing, check that the file's hash matches the register.
- **U-5** Before accepting a new version of a card this strategy styles, check Home, Weather, Calendar and Timer on a test dashboard.
- **U-6** Themes count as components. They can restyle every card.
- **U-7** After each Music Assistant update, and before each release of this strategy, open the queue, Favourites and Search and check that covers load. Music Assistant doesn't document how it names pictures (see `coverAddresses` in the code). To check the rule itself, play a song and compare the name worked out for its cover with the one in the player's `entity_picture`; they must be the same.

## 8. Gap list

Where v0.10.1 doesn't meet the standard. Numbers are never reused.

| # | Gap in v0.10.1 | Rules | Release |
|---|---|---|---|
| 20 | Home cards can't be shown or hidden by Home Assistant | N-2 | J-6/J-7 |
| 21 | No supported way for Home Assistant to choose a display's page | D-4 | J-6/J-7 |
| 31 | Cameras, Baby monitor and, without timer helpers, the running timer view still have some sizes of their own. That view's countdown is 7vh, below `glance` | T-1, L-6 | Not planned |
| 32 | `auto` is read when the page loads. A change of light or dark mode shows after a reload | T-7 | Not planned: following it live needs a hook Home Assistant has deprecated |
| 33 | One image brightness for both sets, so a brighter picture in light mode is also brighter in dark mode with `auto` | T-3, T-7 | Not planned |
| 39 | On `small`, the text in the Climate pop-up's opened mode and fan lists is smaller than `read` | L-6 | To decide |
| 42 | While a record or another live source plays, the Music page may have no title, and buttons that do nothing | Music page | v0.11.0 |

### Closed in v0.9.0 (J-3)

| # | Gap in v0.8.1 | How it was closed |
|---|---|---|
| 19 | Media tile hid title and artist. No music page | A full tile shows both. There is a Music page for a Music Assistant player |
| 41 | On a 4:3 `tablet` screen, "Time's up" with one timer was wider than its panel and was cut off | The text is also limited by the width of the page |

### Closed in v0.8.1

| # | Gap in v0.8.0 | How it was closed |
|---|---|---|
| 40 | "Time's up" couldn't be dismissed, and the alert couldn't be stopped from the screen | Stop on the panel, with an alert player chosen in the wizard |

### Closed in v0.8.0 (F-3)

| # | Gap in v0.7.0 | How it was closed |
|---|---|---|
| 17 | The running countdown was 7vh, about half of `glance` | With timer helpers, it is at least `glance`. See Timer page |
| 18 | Timers lived in the browser unless a timer entity was set, and the end alert depended on the browser (little or no sound **[Trial]**) | Timer helpers run in Home Assistant, and an automation makes the sound |
| 31 | The running timer view had some sizes of its own (the rest of gap 31 is still open) | With timer helpers, its sizes come from the form factor |
| 37 | On a number tile, a tap outside the icon did nothing useful | It opens details |

### Closed in v0.7.0 (J-4/J-5)

| # | Gap in v0.6.0 | How it was closed |
|---|---|---|
| 15 | The navbar light button could only toggle one light | It can open a Lights page instead |
| 16 | Navbar items couldn't be shown or hidden by condition | Each button can have Home Assistant conditions. See Navbar |
| 26 | The navbar light button showed its state by colour alone, in a fixed yellow (dark amber in the light set) | A different icon for on, off and unavailable, in the palette's colours |
| 28 | The wizard's "Show text labels under navbar icons" option had no effect | The option is removed |
| 29 | Tapping an unavailable tile still did its normal action | An invisible cover takes the taps while the entity is unavailable. What is left is listed under C-1 |
| 31 | The Climate pop-up had some sizes of its own (the rest of gap 31 is still open) | Its sizes come from the form factor |
| 34 | The text on the Timer's secondary buttons, such as Custom, was under 4.5:1 in the dark set on Ocean (2.7), Dusk (2.9) and Forest (2.2) | The text colour is chosen for the button's own colour |
| 35 | The Climate pop-up was always dark | It uses the set in use |
| 36 | Scenes, scripts and buttons only ran from a tap on the icon | A tap anywhere on the tile runs them |
| 38 | The name box of the custom timer picker used the palette's raw `track`, so its text could be light on light with a picture (1.9:1 in one case) | It uses the panel colour |

### Closed in v0.6.0 (J-2)

| # | Gap in v0.5.0 | How it was closed |
|---|---|---|
| 12 | Choosing a custom background replaced the colour scheme | Colour scheme and background are separate settings. Old settings are converted, and look the same when Home Assistant is in dark mode |
| 13 | Backgrounds had to be a fixed URL | Media-source references work, and Home Assistant fetches a fresh signed link on each load. See D-6 |
| 14 | Background couldn't differ between displays on one dashboard | An entry per user in `displays`. See D-1 |
| 23 | No light and dark colour sets | Two sets behind the same names. See T-7 |
| 24 | Form factor and start page couldn't be set per user | As gap 14. See D-1 and D-4 |
| 30 | Shopping rows and Calendar had no pressed look of their own | As C-1, in place of the cards' own ripple |

### Closed in v0.5.0 (J-1/F-5)

| # | Gap in v0.4.0 | How it was closed |
|---|---|---|
| 10 | The header option only worked up to 1000px wide, and overrode other Kiosk Mode settings. With Kiosk Mode 16.1.0 it didn't work at any width | A header setting with three values. The default leaves Kiosk Mode alone. See D-5 |
| 11 | Saving the wizard wrote only the `strategy:` part, so the Kiosk Mode block was lost | Saving replaces only `strategy:` and keeps every other top-level setting |

### Closed in v0.4.0 (F-1/F-2)

| # | Gap in v0.3.0 | How it was closed |
|---|---|---|
| 1 | Layouts tied to two Echo devices, with large empty areas | Form factors, a Tablet profile, and larger Weather and Timer pages |
| 2 | Tile text and clock digits distorted **[Trial]** | Not a layout fault. See "Kiosk screenshots can be wrong" |
| 3 | Weather, Calendar and Timer surfaces touched the top edge and navbar **[Trial]** | The strategy removes the theme's layer and uses `edge` and `gap` |
| 4 | Card corners varied between page loads **[Trial]** | The strategy sets the corners of every card, whatever the load order |
| 5 | A glass-style theme drew a box around the clock **[Trial]** | The strategy removes it |
| 6 | Sizes, radii and spacing spread through the CSS | One set per form factor. What is left is gap 31 |
| 7 | Some text below `read` | Nothing is smaller than `read` |
| 8 | Some buttons under 48px on `small` | Every button is at least `touch` (8vh on `tablet`, 13vh on `small`) |
| 9 | Full-tile values and the small clock below `glance` | Both use `glance`. Long values may be smaller, see L-6 |
| 22 | Valve, lock and similar tiles showed no state | Every tile says its state in words |
| 25 | No defined look for unavailable or pressed | As C-1. What is left is gaps 29 and 30 |
| 27 | Code comments described layouts by device model | Reworded |
