# Shared Display for Home Assistant

A Home Assistant dashboard strategy for shared displays: wall tablets, small Raspberry Pi screens and smart displays, in any room. It generates the whole dashboard from a built-in setup wizard, and needs no integration.

## Pages

Turn on the ones you want:

- **Home:** large clock and date, alone or with 2, 3 or 4 cards. Cards control devices or show sensor values and graphs. You can have several home screens, each with its own cards.
- **Weather:** current conditions and a daily forecast.
- **Calendar:** this week's events as a list.
- **Timer:** quick-start buttons, custom times and a countdown you can read from across the room. With timer helpers, up to 3 timers run at once, or 2 on small screens, and every display shows the same ones.
- **Music:** what is playing, the queue, favourites, search and speakers of a Music Assistant player.
- **Shopping list:** a to-do list sized for touch.
- **Climate:** a thermostat pop-up opened from the navbar.
- **Lights:** up to 6 lights, or 4 on small screens, opened from the navbar's light button.
- **Cameras:** swipe between several cameras.
- **Baby monitor:** one full-screen live camera.

The navbar shows up to 7 buttons, or 5 on small screens; extra pages move into a "More" pop-up. You can also hide the navbar and swipe between pages.

## Navbar buttons

**Light button.** It can switch one light, or open the Lights page. Choose which on the wizard's **Navigation** step. With the Lights page, the button shows as on when any light on the page is on.

**When a button shows.** Each button can have conditions: when an entity has a state, only for some users, or your own in YAML. Set them in the wizard where you choose the pages, or on the **Navigation** step for the light button. They follow Home Assistant's dashboard conditions, and all of them must be true. For example, this part of the `strategy:` block shows the Calendar button only while guest mode is off:

```yaml
pages:
  calendar:
    visibility:
      - condition: state
        entity: input_boolean.example_guest_mode
        state: "off"
```

You can use `state`, `numeric_state`, `user`, `screen`, `time`, `and`, `or` and `not`. A condition only hides the button: the page still opens from its address, so don't use it to keep a page private.

## Timers

**With timer helpers (recommended).** Home Assistant runs the timers, so they keep going when a page is reloaded or closed.

1. In Home Assistant, create up to 3 **Timer** helpers, and turn on **Restore** for each so they survive a restart.
2. Add them on the wizard's **Timer** step.

A quick-start button starts the first free timer. When all of them are in use, the quick-start buttons disappear until one is free.

**The end sound comes from Home Assistant, not from the page.** Make an automation for it, with your own entities:

```yaml
triggers:
  - trigger: event
    event_type: timer.finished
    event_data:
      entity_id: timer.example_timer_1
actions:
  - action: media_player.play_media
    target:
      entity_id: media_player.example_display
    data:
      media_content_id: media-source://media_source/local/example_sound.mp3
      media_content_type: music
```

**To stop the sound from the display,** choose the same player as **Alert player** on the wizard's Timer step. **Stop** on "Time's up", or a tap anywhere on that panel, then clears the message and stops that player, whatever it is playing. Without an alert player, Stop only clears the message on that display.

"Time's up" and Stop show for a minute, and only on a display whose Timer page was opened while the timer ran.

If a timer ends while Home Assistant is restarting, this automation doesn't run. After a power cut, a timer started in the last 15 minutes can be lost.

**Without helpers,** the page uses the Simple Timer Card. Timers then live in that one browser. Voice timers only show this way, not on a page with helpers.

## Music

The page controls one Music Assistant player through Home Assistant, so you need the **Music Assistant** integration. Choose the player on the wizard's **Music** step: one speaker, or a group player.

**What is playing.** Cover, title, artist, play and pause, previous and next, shuffle, repeat, and volume. A tablet shows the queue beside it; a small screen opens it with a button. A radio station or a single song fills the page. A title or name too long for its line scrolls, unless the device is set to reduce motion. Previous, next, shuffle and repeat are off for radio.

On a tablet, drag the progress bar to go forwards or back in the song. A tap on it does nothing. While the music is paused it only shows where you are.

**Queue.** Tap a song to jump to it. The songs in between are skipped, but stay in the queue. Songs can't be moved or removed here.

**Autoplay.** On a tablet, the **Autoplay** button keeps the music going with more songs when the queue ends. It is highlighted while it is on. New songs can take about 15 seconds to show.

- It is Music Assistant's own setting for that player. Turning it off on a display turns it off everywhere, until it is turned on again.
- Repeat and Autoplay exclude each other. While repeat is on, the button can't be used and the songs Autoplay added are removed, so the queue can shrink to the song that is playing. The list then stays until another song plays. Turn repeat off, and Autoplay goes back to how it was.
- It does nothing for radio. Which songs it adds is set in Music Assistant.

**Clear queue.** On a tablet, this button stops the music and empties the queue at once. That can't be undone. Music Assistant also turns shuffle off.

**Favourites.** Playlists, songs, radio, albums and artists that are favourites in Music Assistant. A tap replaces the queue, or adds to its end if you turn **A tap replaces the queue** off. A radio station always plays at once. The three dots offer **Play now**, **Play next**, **Add to the queue** and **Replace the queue**.

**Search.** Turn on **Search** on the wizard's Music step for a button that finds songs, artists, albums, playlists and radio. It is off to start with, and needs a screen with a keyboard, on-screen or real.

- It searches when you press **Search**, not while you type. Up to 20 results of each kind are shown.
- A tap does the same as for favourites: it replaces the queue, or adds to its end if you turn **A tap replaces the queue** off. A radio station always plays at once. The three dots offer the same choices.
- While a record plays, a tap opens those choices instead, for favourites too.

**Speakers.** Offer the players you choose, those in an area, or all of them. Each has its own volume, and can be controlled on its own. If Music Assistant allows it, **Modify** adds speakers to the player or removes them:

- For a group player, turn on **Enable dynamic members** in Music Assistant.
- Changes last until Music Assistant restarts or the group's settings are saved.
- Adding a speaker that is off turns it on, and perhaps the TV it belongs to. Removing one doesn't turn it off.

**Cover pictures.** The cover of what is playing comes through Home Assistant. Covers of favourites, songs in the queue and search results don't. They show an icon until you fill in one or both of these:

- **Music Assistant address,** such as `https://music.example`. The display then loads covers from your own Music Assistant. It must be able to open that address, and you must open Home Assistant over `https`.
- **Picture addresses,** such as `https://covers.example/`, for covers Music Assistant can't give. The display loads those straight from the music service, which then sees the display's internet address.

Music Assistant doesn't document how it names its pictures, so one of its updates can stop these covers. You would see icons in the lists while the cover of what is playing still shows.

## Device profiles

- **Tablet:** 8 to 11 inch landscape screens, designed at 1340 x 800.
- **Echo Show 8:** the same layout as Tablet, for its smaller viewport.
- **Echo Show 5:** screens of about 5 inches, designed at 788 x 394. Larger text and buttons, and up to three cards on Home, the weather card included. Also the closest profile for a 5-inch Raspberry Pi screen.

## Install

1. In Home Assistant, open **Settings > Marketplace** and add this repo as a custom repository, category **Dashboard**.
2. Download it, then check that the resource `/local/community/ha-shared-display/shared-display-strategy.js` exists with type **module**.
3. Create a dashboard, open its **Raw configuration editor** and paste:

   ```yaml
   strategy:
     type: custom:shared-display
   ```

4. Reload the page. In the setup wizard, choose your display, background and pages, then select **Save and reload**.

To change the settings later, open `/<your-dashboard>/setup`.

### Updating

After an update, reload the page on each display. If a display still shows the old version, clear the browser cache in its kiosk app or browser, then reload.

## Required cards

Install these from the Marketplace. You only need the ones for the pages you turn on, and the wizard's first step shows what is missing.

| Used for | Cards |
|---|---|
| All pages | [Navbar Card](https://github.com/joseluis9595/lovelace-navbar-card) |
| Most pages | [card-mod](https://github.com/thomasloven/lovelace-card-mod) |
| Home | [Mushroom](https://github.com/piitaya/lovelace-mushroom), [Advanced Digital Clock](https://github.com/sierramike/lovelace-advanced-digital-clock) |
| Home with cards | [Bubble Card](https://github.com/Clooos/Bubble-Card), [Mini Graph Card](https://github.com/kalkih/mini-graph-card) |
| Climate, Lights, Music | [Bubble Card](https://github.com/Clooos/Bubble-Card) |
| Calendar | [Calendar Card Pro](https://github.com/alexpfau/calendar-card-pro) |
| Timer without timer helpers | [Simple Timer Card](https://github.com/eyalgal/simple-timer-card) |
| Cameras, Baby monitor | [Advanced Camera Card](https://github.com/dermotduffy/advanced-camera-card) |

Use Advanced Digital Clock, not the original Digital Clock card. They share a name, but the original ignores the size and styling settings.

Optional: kiosk-mode hides the Home Assistant header, and hass-swipe-navigation lets you swipe between pages.

## Colours and background

The colour scheme and the background are separate choices:

- **Colour scheme:** Earth tones, Ocean, Dusk, Forest, Sunrise or Graphite, or colours picked from your picture. You can change any of the colours.
- **Light or dark:** dark by default. **Same as Home Assistant** follows the signed-in user's mode, and changes when the page is reloaded.
- **Background:** the scheme's gradient, a picture, or none.

Choose a picture from Home Assistant's media, or type an address such as `/local/background.jpg`. `{device}` in the address is replaced with the device profile's name, for example `/local/background.{device}.jpg`.

**Private photos:** use pictures from **My media**, which can only be opened by someone signed in. Files under `/local/`, and pictures under **Image upload**, can be opened without signing in.

Weather and Calendar show their text straight on the picture. If it is hard to read, lower the image brightness.

## Several displays on one dashboard

Give each display its own Home Assistant user, then add it on the wizard's **Displays** step. Each entry can have its own screen type, picture and start page. Anything left blank uses the dashboard's setting, and so does everyone who isn't listed.

The start page is used when the display opens the dashboard's address without a page name, such as `/dashboard-example`. An address that ends in a page name always opens that page.

## Hiding the header

This needs the kiosk-mode card. The wizard's **Visual settings** step has three choices:

- **Managed by Kiosk Mode** (default): the dashboard's own `kiosk_mode` block decides. Without one, the header is shown.
- **Hidden:** hidden on every screen size, except for the users you list. Use their display names. To see the header again, add `?disable_km` to the dashboard's address.
- **Shown:** always shown, even if the dashboard has its own `kiosk_mode` block.

To choose by user, or to hide the sidebar too, keep **Managed by Kiosk Mode** and add a block at the top level of the dashboard configuration, beside `strategy:`. Saving the wizard keeps it.

```yaml
kiosk_mode:
  user_settings:
    - users: ["Example Display User"]
      kiosk: true
```

## Kiosk Satellite

If a display runs the Kiosk Satellite app, the Calendar, Cameras and Timer pages can open the app's own views instead. Turn on **Expose kiosk entities** in the app, then choose the device in the wizard.

## Development

There is no build step. See [DEVELOPMENT.md](DEVELOPMENT.md).

## Credits

This is a fork of [The Stock Pot's Echo Dashboard](https://github.com/TheStockPot/bedside-clock) by TheStockPot, starting from v0.2.2. The original design, pages and setup wizard are their work. This fork is maintained separately, so please report problems with it here, not to the original project.

This fork is developed with the help of AI (Claude Code). The original author also disclosed using AI.

## Licence

MIT, see [LICENSE](LICENSE).
