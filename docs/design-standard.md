# Shared display design standard

What a shared display built with this strategy should look like and how it should behave. A shared display is a wall tablet, a small Raspberry Pi screen or a smart display that several people use, often from across the room.

- Describes **v0.3.0** ("Now") and what later releases must reach ("Standard").
- Rules have IDs (`T-1`, `L-3`). Quote the ID in commits and reviews.
- `vh` is 1% of the screen height. Pixels are CSS pixels.
- The [gap list](#8-gap-list) maps each unmet rule to a release.

## 1. Design tokens

### Where values come from now

| Kind | Now (v0.3.0) | Source in `dist/shared-display-strategy.js` |
|---|---|---|
| Colours | Five, picked from the background image or gradient. The user can change each one in the wizard | `resolvePalette()`, `paletteFromClusters()`, `applyPaletteOverride()` |
| Panel colours | Worked out from those five and darkened until text is readable | `panelBg()`, `solidBg()`, `darkenFor()` |
| Navbar and page text colours | Mostly the Home Assistant theme's | Not set by the strategy |
| Font sizes | Written into each card's CSS, mostly in `vh` | `tileStyles()`, `weatherBlockCss()`, `weatherCss()`, `TIMER_CARD_CSS_TEMPLATE` and others |
| Corner radius | `3vh` on blocks and the navbar. Other values on inner parts: 1.2, 4, 4.5 and 5.5vh, 31px, 999px. Some cards have none set | `BLOCK_RADIUS` plus values in the CSS |
| Spacing | Constants for Home. Values in the CSS for other pages, scaled by the device profile | `BLOCK_GAP_NAV`, `BLOCK_EDGE_NAV`, `scalePagePadding()` |
| Light and dark | Not handled. The same colours are used in both | None |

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

- **T-3 Contrast.** Text is at least 4.5:1 against its panel. Large shapes such as slider fills are at least 3:1.
- **T-4 Radius.** Every card has the same corner radius, `3vh`, set by the strategy and not by the theme. Inside a card, buttons and bars may use the `pill` radius (`999px`). No other radii.
- **T-5 Spacing.** `edge` = 6vh, `gap` = 3vh. See section 3.
- **T-6 Text sizes.** `glance` and `read`, per form factor. See section 3.
- **T-7 Light and dark.** Light and dark are two sets of colour values behind the same token names. A display uses one set, or follows the Home Assistant theme's mode. Layout never changes between them.
- **T-8 Theme independence.** The strategy sets every surface it needs (background, border, shadow, radius, glass layer) on the cards it generates. A page must look right on the default theme and on a glass-style theme.

## 2. Components

All components follow these rules:

- **C-1 States.** Each one has a defined look for on, off, unavailable and pressed. State is never shown by colour alone.
- **C-2 Proportions.** Text and icons are never stretched or squashed.
- **C-3 Touch.** Hold opens the entity's details. Tap does the most useful thing for that kind of entity.

### Clock header

| | Now (v0.3.0) | Standard |
|---|---|---|
| Card | Advanced Digital Clock | Same |
| Size | Beside blocks: time 19vh, date 5vh. Clock only: set per device | Time at least `glance`, date at least `read` |
| Padding | 0, centred in its quadrant | Same |
| Surface | Set to transparent, but a glass-style theme still draws a box | No visible box |
| Radius | Not set | T-4, if a surface is ever shown |
| States | None. 12-hour time has no am/pm | Same |

### Room and control tile

| | Now (v0.3.0) | Standard |
|---|---|---|
| Card | Bubble Card, `button` type | Same |
| Size | One quadrant (4 rows, 42.5vh with the navbar), or half a quadrant | Same grid |
| Padding | Icon 3vh from the top and 3.5vh from the left; name 3.4vh from the top and 3.5vh from the right | One padding token for all tiles |
| Text | Name 4.6vh, or 3.6vh on a half tile. Icon 6.5vh | Name at least `read` |
| Radius | `3vh`, but a theme can override it | T-4 |
| States | Lights and other sliders show a fill. Switches change background, which a glass-style theme can hide. State text is hidden, except on thermostats | State always visible, as text or a clear on/off look |
| Tap | Toggles, runs, or opens details, by entity type. Valves only open details | Valves and similar on/off entities show their state. Whether tap operates them is an option |

The body of a full-size tile is empty by design in v0.3.0. The standard uses that space for the state.

### Sensor tile

| | Now (v0.3.0) | Standard |
|---|---|---|
| Card | Mini Graph Card for a graph, Bubble Card for a value | Same |
| Size | Graph: a full quadrant. Value: full or half | Same |
| Text | Value tile: 11vh, or 4.8vh on a half tile. Graph: value 3.6vh, unit 2.8vh | Value at least `glance` on a full tile, `read` on a half tile or graph |
| Radius | `3vh` | T-4 |
| States | No special look when unavailable | "Unavailable" shown in words, never an old value |

### Media tile (Music Assistant and other players)

| | Now (v0.3.0) | Standard |
|---|---|---|
| Card | Bubble Card, `media-player` type | Same, or Home Assistant's own media control card |
| Size | Full quadrant, or half with play/pause only | Same |
| Text | Name 4.6vh, state 3.6vh. Track title and artist are hidden on purpose | Title and artist shown on a full tile while playing |
| Buttons | 8vh high, or 7vh on a half tile | L-5 |
| Radius | `3vh`; buttons `999px` | T-4 |
| States | Cover art behind the tile while playing. A details arrow when idle | Playing, paused, idle and unavailable all look different |

Cards that load code, fonts or CSS from outside the Home Assistant server are not used.

### Navbar

| | Now (v0.3.0) | Standard |
|---|---|---|
| Card | Navbar Card, floating, right side | Same |
| Size | Echo Show 8 profile: 68px buttons, 36px icons, 8px gap, up to 7 buttons. Echo Show 5 profile: card defaults, up to 5 | L-5. Extra pages go into "More" |
| Radius | `3vh` | T-4 |
| States | Current page highlighted in `accent`. Light button turns yellow when on | Same, with a changed icon as well as the colour (C-1) |

## 3. Layouts by form factor

- **L-1 Form factors, not devices.** Layout depends on screen size. A device profile only picks a form factor and adjusts for that device's quirks.

  | Form factor | Screens | Reference size | v0.3.0 profile to start from |
  |---|---|---|---|
  | `small` | About 5" (Pi display, Echo Show 5) | 788 × 394 | Echo Show 5 |
  | `tablet` | 8–11", landscape | 1340 × 800 | Echo Show 8 |

- **L-2 Grid.** Home is two columns by two rows. The clock takes one quadrant. The others hold one full tile or two half tiles each. On `small`, use fewer tiles rather than smaller text.
- **L-3 Safe margins.** Nothing sits closer than 6vh to the top, bottom or left edge, or closer than 3vh to the navbar or another card. This applies to **visible surfaces**, not only to text.
- **L-4 Full use of the screen.** Weather, Calendar and Timer fill the area inside the margins. No large empty bands.
- **L-5 Touch targets.** At least 48 × 48px on every form factor. Aim for 64px on `tablet`.
- **L-6 Readable text.** Two sizes, based on capital letters being at least 1/250 of the viewing distance.

  | Token | Read from | `tablet` (10") | `small` (5") | Used for |
  |---|---|---|---|---|
  | `glance` | 3 m | 13vh | 26vh | Time, running countdown, main temperature, full-tile values |
  | `read` | 1 m | 4.3vh | 9vh | Names, states, dates, events |

  An 8" tablet needs about a quarter more. These numbers are calculated, not yet checked on a wall.

- **L-7 No scrolling** on Home, Weather or Timer.

### Rules the F-1/F-2 fix must meet

These come from problems seen on a 1340 × 800 tablet.

| Problem | What is known | The fix must show |
|---|---|---|
| **Squashed tiles** | Tile boxes are the right height (about 340px). The text and icons inside are flattened, and the clock's digits are narrowed. The weather block and navbar are not affected. **Cause not known** | The cause, found before any sizes are changed. Then C-2 on every tile and the clock |
| **Edge spacing** | Home's margins are right. Weather, Calendar and Timer use an invisible full-screen card with the margin inside it. **Likely cause:** a glass-style theme draws a visible layer on that card, so its edge touches the top of the screen and the navbar | L-3 for visible surfaces on every page, with a glass-style theme on |
| **Card corners** | Corners are sometimes square, sometimes rounded. **Likely cause:** a glass-style theme and the strategy both set Bubble Card's corners with `!important`, so load order can decide. The clock gets no radius from the strategy | T-4 on every card, in at least five page loads in a row |

Test each one on the real screen, on both the default theme and a glass-style theme.

## 4. Naming

| Object | Pattern | Example |
|---|---|---|
| Dashboard URL | `dashboard-shared-<formfactor>` | `dashboard-shared-tablet` |
| Dashboard title | `Shared <Form factor>` | Shared Tablet |
| Test dashboard | `dashboard-shared-<formfactor>-test` | `dashboard-shared-tablet-test` |
| View path | The page's name | `home`, `home-2`, `weather`, `calendar`, `timer` |
| Config template | `shared-<formfactor>-<purpose>` | `shared-tablet-kitchen` |
| Entity | `<domain>.<area>_<device>[_<function>]` | `light.example_room_lamp` |

- **N-1** Dashboards are named for their form factor, never for a room, device or product.
- **N-2** Several displays of one form factor share one dashboard. Differences between them come from section 5.
- **N-3** Entity IDs are area + device + entity. The strategy never invents or renames entities.
- **N-4** View paths don't change between releases, because Start URLs and automations use them. Two v0.3.0 paths don't match their page name (`baby-monitor`, and `zones` for Climate) and are kept for that reason.

## 5. Per-device identity

- **D-1 Identity is the Home Assistant user.** Each display signs in as its own non-admin user. The strategy looks that user up to find the display's settings:

  | Setting | Example |
  |---|---|
  | Form factor | `tablet` |
  | Background | An image reference |
  | Start page | `home` |

- **D-2 Fallback.** A user with no entry gets the dashboard's default settings.
- **D-3 `{device}` is not an identity.** In v0.3.0, `{device}` in a background URL becomes the profile name (such as `echo_show_8`). Two tablets on the same profile get the same picture, so it can't tell displays apart.
- **D-4 Start URL.** It only opens the first page. It carries no settings, because URL parameters are lost when the navbar changes page.
- **D-5 Hiding the header.** Kiosk Mode hides it by user, in a block beside `strategy:`. Saving the wizard must keep that block, and any other top-level setting.

  ```yaml
  kiosk_mode:
    user_settings:
      - users: ["Example Display User"]
        kiosk: true
  ```

- **D-6 Private pictures.** Files under `/local/` can be opened without signing in. Backgrounds that shouldn't be public use a media-source reference once the strategy supports it.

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

## 8. Gap list

Where v0.3.0 doesn't meet the standard.

| # | Gap in v0.3.0 | Rules | Release |
|---|---|---|---|
| 1 | Layouts are tied to two Echo devices. No tablet or Pi layout | L-1, L-4 | F-1/F-2 |
| 2 | Tile text and clock digits are distorted on the tablet | C-2 | F-1/F-2 |
| 3 | Weather, Calendar and Timer surfaces touch the top edge and navbar | L-3, T-8 | F-1/F-2 |
| 4 | Card corners vary between page loads. The clock has no radius set | T-4, T-8 | F-1/F-2 |
| 5 | A glass-style theme draws a box around the clock | T-8 | F-1/F-2 |
| 6 | Sizes, radii and spacing are spread through the CSS | T-1, T-4, T-5 | F-1/F-2 |
| 7 | Some text is below `read`. Tablet: states and graph values (3.6vh). Small: tile names (about 5.8vh) | T-6, L-6 | F-1/F-2 |
| 8 | On `small`, some buttons are under 48px: media buttons (about 32px), shopping rows and running-timer presets (about 35px) | L-5 | F-1/F-2 |
| 9 | Full-tile values (11vh) and the small clock beside tiles (19vh) are below `glance` | L-6 | F-1/F-2 |
| 10 | The header option only works up to 1000px wide, and overrides other Kiosk Mode settings | D-5 | J-1 + F-5 |
| 11 | Saving the wizard writes only the `strategy:` part, so the Kiosk Mode block is lost | D-5 | J-1 + F-5 |
| 12 | Choosing a custom background replaces the colour scheme | T-2 | J-2 |
| 13 | Backgrounds must be a fixed URL. No media-source support | D-6 | J-2 |
| 14 | Background can't differ between displays on one dashboard | D-1, D-2, D-3 | J-2 |
| 15 | The navbar light button can only toggle one light | C-3 | J-4/J-5 |
| 16 | Navbar items can't be shown or hidden by condition | N-2 | J-4/J-5 |
| 17 | Running countdown is 7vh, about half of `glance` | L-6 | F-3 |
| 18 | Timers live in the browser unless a timer entity is set, and the end alert depends on the browser | C-1 | F-3 |
| 19 | Media tile hides title and artist. No music page | Media tile | J-3 |
| 20 | Home cards can't be shown or hidden by Home Assistant | N-2 | J-6/J-7 |
| 21 | No supported way for Home Assistant to choose a display's page | D-4 | J-6/J-7 |
| 22 | Valve, lock and similar tiles show no state | C-1, C-3 | **New item** |
| 23 | No light and dark colour sets | T-7 | **New item** (fits with J-2) |
| 24 | Form factor and start page can't be set per user | D-1 | **New item** (fits with J-2) |
| 25 | No defined look for unavailable entities | C-1 | **New item** |
| 26 | The navbar light button shows its state by colour alone | C-1 | **New item** (fits with J-4) |
| 27 | Code comments still describe layouts by Echo or Nest Hub model | L-1 | **New item** (small; fits with F-1) |
