/*
 * Shared Display - a configurable Home Assistant dashboard strategy for shared displays.
 * Usage (dashboard raw config):
 *   strategy:
 *     type: custom:shared-display
 * Opening the dashboard with no config shows a setup screen. The same editor is
 * reachable at /<dashboard>/setup afterwards.
 */

const VERSION = "0.10.0";
const STRATEGY_TYPE = "custom:shared-display";

/* ------------------------------------------------------------------ */
/* Form factors - every size and limit that depends on the screen size  */
/* ------------------------------------------------------------------ */

// All sizes are in vh (1% of the screen height) unless they say px. Spacing: `edge` is from the screen edge to the nearest card, `gap`
// between cards and to the navbar, `pad` inside a card on all four sides, `inner` between the items in a card. Text: `glance` is read
// from across the room, `read` from about a metre away; nothing is smaller than `read`. `touch` is the smallest button.
const SPACING = { edge: 6, gap: 3, pad: 3, inner: 2 };
const FORMS = {
  // 8 to 11 inch, landscape (reference size 1340 x 800)
  tablet: {
    ...SPACING,
    glance: 13,
    read: 4.3,
    touch: 8,
    maxButtons: 7, // icons that fit in the side navbar
    navbar: { icon: 36, button: 68, gap: 8 }, // px
    maxBlocks: 5, // cards on the Home with quick controls, the weather card included
    maxLights: 6, // tiles on the Lights page
    cardWidth: 59, // inside the padding of a full card, at the narrowest screen shape
    name: 4.6, // the name on a card
    icon: 6.5, // the icon on a card
    mediaIcon: 4.8,
    clock: { time: 19, date: 5, dateFormat: "cccc d LLLL" }, // beside the cards
    clockOnly: { time: 29, date: 7, top: 22 }, // top centres the clock and the weather chip vertically
    chip: 8.6, // the weather chip under the clock; its text is half as high
    weatherCard: { condition: true, icon: 12 }, // the weather card on Home
    graph: 0.84, // share of a graph card's height the line may use
    weather: { days: 5, condition: 13.5, temp: 28, icon: 18, high: 7, low: 5 }, // the Weather page
    calendar: { event: 5, day: 8 },
    timer: 8, // text on the quick-start buttons
    timers: { count: [30, 20, 13], buttons: 8 }, // running timers: the height of the countdown with 1, 2 and 3 on the page (so at most 3); buttons: how many fit in the row above them
    climate: { width: 62, dial: 48, temp: 10 }, // the Climate pop-up
    music: { art: 60, title: 7, button: 13, rows: 3, items: 4, popup: 100, results: 3, search: 120 }, // the Music page: the cover, the track's title, play/pause, the speakers and favourites shown at a time, and how wide their pop-ups are; the same for search
  },
  // about 5 inch (reference size 788 x 394)
  small: {
    ...SPACING,
    glance: 26,
    read: 9,
    touch: 13,
    maxButtons: 5,
    navbar: { icon: 28, button: 56, gap: 8 },
    maxBlocks: 3,
    maxLights: 4,
    cardWidth: 75,
    name: 9,
    icon: 11,
    mediaIcon: 8,
    clock: { time: 26, date: 9, dateFormat: "ccc d LLL" }, // the full date is too wide beside the cards
    clockOnly: { time: 32, date: 9, top: 14.7 },
    chip: 18,
    weatherCard: { condition: false, icon: 12 }, // no room for the condition in words
    graph: 0.45, // the line stays under the name and the value
    weather: { days: 4, condition: 13.5, temp: 28, icon: 12, high: 9, low: 9 },
    calendar: { event: 9, day: 13 },
    timer: 9,
    timers: { count: [36, 26], buttons: 4 },
    climate: { width: 150 },
    music: { art: 42, title: 9, button: 15, rows: 2, items: 2, popup: 176, results: 2, search: 176 },
  },
};

/* ------------------------------------------------------------------ */
/* Device profiles - a profile picks a form factor and gives the screen */
/* ------------------------------------------------------------------ */

const DEVICES = {
  echo_show_5: {
    label: "Echo Show 5 Gen 1 or 2 (788 x 394 viewport)",
    form: "small",
    viewH: 394, // viewport height in px, for the sizes that must be in px (the graph)
    aspect: "2:1", // screen shape, so camera video can fill it
  },
  echo_show_8: {
    label: "Echo Show 8 Gen 1 (1280 x 800, 962 x 602 viewport)",
    form: "tablet",
    viewH: 602,
    aspect: "16:10",
  },
  tablet: {
    label: "Tablet (8 to 11 inch, 1340 x 800 viewport)",
    form: "tablet",
    viewH: 800,
    aspect: "1340:800",
  },
};
const formOf = (device) => FORMS[DEVICES[device]?.form] || FORMS.tablet;
const isSmall = (device) => formOf(device) === FORMS.small;

const scaleN = (n) => Math.round(n * 1000) / 1000;
const vh = (n) => Math.round(n * 1000) / 1000 + "vh";
// The padding of a full page: `edge` from the screen edges and `gap` to the navbar (its bar starts a few px outside the space it keeps
// free). Pages stop 8px above the bottom of the screen, so the bottom padding is 8px less.
const pagePadding = (f, noNavbar) => `${vh(f.edge)} ${noNavbar ? vh(f.edge) : `calc(${vh(f.gap)} + 4px)`} calc(${vh(f.edge)} - 8px) ${vh(f.edge)}`;

/* Colour schemes: five colours picked from a gradient, which is also the scheme's own background. "picture" picks them from the background picture. */
const SCHEMES = {
  earth: { label: "Earth tones", css: "linear-gradient(135deg, #d9c5a3 0%, #b08968 55%, #7f5539 100%)" },
  ocean: { label: "Ocean", css: "linear-gradient(135deg, #a8dadc 0%, #457b9d 55%, #1d3557 100%)" },
  dusk: { label: "Dusk", css: "linear-gradient(135deg, #cdb4db 0%, #7b6fa8 55%, #2b2d57 100%)" },
  forest: { label: "Forest", css: "linear-gradient(135deg, #b7d3a8 0%, #588157 55%, #2d4a3a 100%)" },
  sunrise: { label: "Sunrise", css: "linear-gradient(135deg, #ffd6a5 0%, #f08a5d 55%, #b83b5e 100%)" },
  graphite: { label: "Graphite", css: "linear-gradient(135deg, #6c757d 0%, #343a40 55%, #111418 100%)" },
  picture: { label: "From picture", css: "" },
};
export const COLOR_MODES = { dark: "Dark", light: "Light", auto: "Same as Home Assistant" };
const BACKGROUND_KINDS = { scheme: "The scheme's gradient", custom: "Picture", none: "None" };

const DEFAULT_CONFIG = {
  configured: false,
  device: "echo_show_5",
  color_scheme: "earth", // where the colours come from: a built-in scheme, or "picture" (picked from the background picture)
  color_mode: "dark", // the colour set: "dark" (light text on dark panels), "light" or "auto" (the Home Assistant user's own mode, read when the page loads)
  background: "scheme", // what is behind the cards: "scheme" (its gradient), "custom" (custom_background) or "none"
  custom_background: "", // a media-source:// ID (needs sign-in to open) or an image URL
  background_opacity: 0, // 0 = automatic (dimmed more for light images); otherwise the image opacity in % (lower = darker)
  palette_override: {}, // colours the user changed from the automatically picked palette: { accent, accent2, track, ink, text } (#RRGGBB)
  time_format: "auto", // the clock: "auto" (follows the Home Assistant user's profile), "12" or "24"
  page_order: [], // the order of the pages in the navbar, the wizard and when swiping; pages missing from it follow in the default order
  dashboard_path: "",
  displays: [], // settings of single displays, by who is signed in: { user (id or display name), name, device, custom_background, start_page (view path), music (entity, players_from, area, players) }; an empty one uses the dashboard's
  kiosk_satellite: { enabled: false, device: "", entity: "" }, // Kiosk Satellite app: Calendar, Cameras and Timer can use its built-in views (device: its device id; entity: an entity of it, from older setups)
  header: "managed", // the Home Assistant header: "managed" (the dashboard's own kiosk_mode block decides), "hidden" or "shown"
  header_users: "", // with header "hidden": display names of the users who still see it, comma separated
  // `visibility` (each page, home screen and shortcut) and navbar.light_visibility: a list of Home Assistant conditions for showing the button, see conditionsMet
  navbar: { light_entity: "", light_action: "toggle", hide: false, shortcuts: [] }, // light_action: the light button switches light_entity ("toggle") or opens the Lights page ("page"); hide: no navbar, swipe between pages instead (needs hass-swipe-navigation); shortcuts: buttons that open a Kiosk Satellite view, { view, shortcut_view, icon }
  pages: {
    home: { enabled: true, weather: "", layout: "clock", quick_buttons: [], screens: [] }, // screens: the home screens, each { layout, quick_buttons }; the first is "Home" (layout and quick_buttons mirror it)
    baby: { enabled: false, camera: "" },
    cameras: { enabled: false, cameras: [], source: "dashboard", ks_entity: "", layout: "swipe" }, // layout: "swipe" | "grid" (grid: all cameras in 2 columns, tablet screens only) // source: "dashboard" | "kiosk_satellite" (ks_entity: its "Show <view>" button)
    climate: { enabled: false, entity: "" },
    weather: { enabled: false, entity: "" },
    calendar: { enabled: false, entities: [], source: "dashboard", ks_entity: "", ks_view: "Week" }, // ks_entity: its "Calendar view" select; ks_view: Day, Week, Month or Schedule
    // entities: the timer helpers, each { entity, name }; entity: the first of them, which is the only one v0.7.0 and older know;
    // alert_player: the media player that Stop on "Time's up" also stops
    timer: { enabled: false, source: "dashboard", entity: "", entities: [], alert_player: "", presets: [1, 5, 10, 15], auto_discover_google: true, auto_voice_pe: true },
    // entity: the Music Assistant player (or group player) the page controls. players_from: which others it offers: list (players: { entity,
    // name }), area (the Music Assistant players in that area) or all.
    // favorites: the kinds shown, in this order; replace_queue: what is tapped there or in search starts at once in place of the queue, or is added to its end;
    // search: whether the page has a search. music_address: Music Assistant's own address, which the covers in lists are loaded from; picture_hosts: other
    // addresses they may be loaded from. Any other cover is an icon.
    music: { enabled: false, entity: "", players_from: "list", area: "", players: [], favorites: ["playlist", "track", "radio", "album"], replace_queue: true, search: false, music_address: "", picture_hosts: [] },
    shopping: { enabled: false, entity: "", hide_completed: true },
    lights: { entities: [] }, // the Lights page, opened by the navbar's light button (light_action: "page"): each { entity, name, icon }
  },
};

// The Home layouts with cards, and how many cards each has (the weather block comes on top of them).
const CARD_COUNTS = { controls: 2, controls3: 3, controls4: 4 };

const PAGE_META = {
  home: { path: "home", label: "Home", icon: "mdi:home" },
  baby: { path: "baby-monitor", label: "Baby", icon: "mdi:baby-carriage" },
  cameras: { path: "cameras", label: "Cameras", icon: "mdi:cctv" },
  climate: { path: "zones", label: "Climate", icon: "mdi:fan" },
  weather: { path: "weather", label: "Weather", icon: "mdi:weather-partly-cloudy" },
  calendar: { path: "calendar", label: "Calendar", icon: "mdi:calendar" },
  timer: { path: "timer", label: "Timer", icon: "mdi:timer-outline" },
  music: { path: "music", label: "Music", icon: "mdi:music" },
  shopping: { path: "shopping", label: "Shopping", icon: "mdi:cart-outline" },
};

const LIGHTS_PATH = "lights"; // not in PAGE_META: it belongs to the navbar's light button, so it has no place in the page order

// The pages in the order the user chose (page_order), with any page not in it following in the default order.
export function pageOrder(cfg) {
  const known = Object.keys(PAGE_META);
  const saved = (Array.isArray(cfg?.page_order) ? cfg.page_order : []).filter((k, i, a) => known.includes(k) && a.indexOf(k) === i);
  return [...saved, ...known.filter((k) => !saved.includes(k))];
}

// `repo` is the card's Marketplace (HACS) repository, used for the install links in the missing-cards notice.
// `check` tells apart cards that register the same element: the original Digital Clock (wassy92x) is also
// `digital-clock`, but it ignores the font size, padding and background options the clock relies on.
const DEPENDENCIES = [
  { element: "digital-clock", name: "Advanced Digital Clock", repo: "sierramike/lovelace-advanced-digital-clock", pages: ["home"],
    check: (el) => typeof el.getStubConfig === "function", wrong: "the original Digital Clock card is installed instead; remove it" },
  { element: "mushroom-empty-card", name: "Mushroom", repo: "piitaya/lovelace-mushroom", pages: ["home"] },
  { element: "mushroom-chips-card", name: "Mushroom", repo: "piitaya/lovelace-mushroom", pages: ["home"] },
  { element: "navbar-card", name: "Navbar Card", repo: "joseluis9595/lovelace-navbar-card", pages: ["home", "baby", "cameras", "climate", "weather", "calendar", "timer", "timers", "music", "shopping", "lights"] },
  { element: "simple-timer-card", name: "Simple Timer Card", repo: "eyalgal/simple-timer-card", pages: ["timer"] },
  { element: "bubble-card", name: "Bubble Card", repo: "Clooos/Bubble-Card", pages: ["home4", "climate", "music", "lights"] },
  { element: "mini-graph-card", name: "Mini Graph Card", repo: "kalkih/mini-graph-card", pages: ["homegraph"] },
  // ("timer" is the Timer page without timer helpers; with them it is "timers", drawn by this file's own card)
  { element: "card-mod", name: "card-mod", repo: "thomasloven/lovelace-card-mod", pages: ["home", "climate", "weather", "calendar", "timer", "music", "shopping", "lights"] },
  { element: "calendar-card-pro", name: "Calendar Card Pro", repo: "alexpfau/calendar-card-pro", pages: ["calendar"] },
  { element: "advanced-camera-card", name: "Advanced Camera Card", repo: "dermotduffy/advanced-camera-card", pages: ["baby", "cameras"] },
];

// A My Home Assistant link that opens the card's page in the user's own Marketplace (HACS), ready to download.
export const marketplaceLink = (repo) => {
  const [owner, repository] = repo.split("/");
  return `https://my.home-assistant.io/redirect/hacs_repository/?owner=${owner}&repository=${repository}&category=plugin`;
};

// Installed and usable: registered, and (when a card shares its element with a look-alike) the right card.
const installed = (d, registry) => {
  const el = registry.get(d.element);
  return !!el && (!d.check || d.check(el));
};

/* ------------------------------------------------------------------ */
/* Helpers                                                              */
/* ------------------------------------------------------------------ */

// A sensor or a number can be shown as a graph or as its current value (display: "graph" | "value").
// Sensors default to a graph (a plain sensor has nothing to adjust); numbers default to their value slider.
const GRAPHABLE = ["sensor", "number", "input_number"];
// On a small screen only a sensor can be a graph: a number is always shown as its value.
// With four cards there is no room for a graph (it needs a quadrant of its own, like the weather block), so every card shows its value.
export const canChooseDisplay = (b, device, layout) => {
  const domain = String((b && b.entity) || "").split(".")[0];
  return GRAPHABLE.includes(domain) && !(isSmall(device) && domain !== "sensor") && layout !== "controls4";
};
export const displayOf = (b, device, layout) => {
  const domain = String((b && b.entity) || "").split(".")[0];
  if (!GRAPHABLE.includes(domain)) return "";
  if (!canChooseDisplay(b, device, layout)) return "value";
  return b.display === "graph" || b.display === "value" ? b.display : domain === "sensor" ? "graph" : "value";
};
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);

function merge(base, over) {
  const out = Array.isArray(base) ? [...base] : { ...base };
  if (!isObj(over)) return out;
  for (const [k, v] of Object.entries(over)) {
    out[k] = isObj(v) && isObj(base[k]) ? merge(base[k], v) : v;
  }
  return out;
}

export const TIME_FORMATS = [
  ["auto", "Automatic (from your Home Assistant profile)"],
  ["12", "12-hour (9:05)"],
  ["24", "24-hour (21:05)"]
];

export function uses12Hour(cfg, hass) {
  if (cfg.time_format === "12") return true;
  if (cfg.time_format === "24") return false;
  const loc = hass && hass.locale;
  if (loc && loc.time_format === "12") return true;
  if (loc && loc.time_format === "24") return false;
  try {
    const lang = loc && loc.time_format === "language" ? loc.language : undefined;
    return !!new Intl.DateTimeFormat(lang, { hour: "numeric" }).resolvedOptions().hour12;
  } catch (e) {
    return false;
  }
}

// Up to v0.5.0 `background` chose the colours too: a gradient's name, "custom" or "none". Colours came from a custom picture, so that
// becomes the "picture" scheme; so does "none", which has the same default colours.
function migrateBackground(cfg, raw) {
  const old = raw && raw.background;
  if (raw && raw.color_scheme === undefined && old !== undefined && old !== "scheme") {
    const plain = old === "custom" || old === "none";
    cfg.color_scheme = plain ? "picture" : old;
    cfg.background = plain ? old : "scheme";
  }
  if (!Object.hasOwn(SCHEMES, cfg.color_scheme)) cfg.color_scheme = "earth";
  if (!Object.hasOwn(BACKGROUND_KINDS, cfg.background)) cfg.background = "scheme";
  if (!Object.hasOwn(COLOR_MODES, cfg.color_mode)) cfg.color_mode = "dark";
  cfg.custom_background = String(cfg.custom_background || "").trim();
}

export const HEADER_MODES = ["managed", "hidden", "shown"];

// Up to v0.4.0 the header was set by kiosk: { hide_header, header_users }. hide_header: false meant "leave it alone", so it becomes "managed".
function migrateHeader(cfg, raw) {
  const old = raw && raw.kiosk;
  if (isObj(old)) {
    if (raw.header === undefined) cfg.header = old.hide_header === false ? "managed" : "hidden";
    if (raw.header_users === undefined) cfg.header_users = old.header_users;
  }
  delete cfg.kiosk;
  if (!HEADER_MODES.includes(cfg.header)) cfg.header = "managed";
  cfg.header_users = String(cfg.header_users || "");
}

// The kiosk_mode to generate, or undefined for "managed". Home Assistant puts generated keys over the dashboard's own, so even an empty
// kiosk_mode would replace the user's block. Every user_settings entry needs `users`: Kiosk Mode stops with an error without it.
function headerKioskMode(cfg) {
  if (cfg.header === "shown") return { hide_header: false };
  if (cfg.header !== "hidden") return undefined;
  const users = cfg.header_users.split(",").map((s) => s.trim()).filter(Boolean);
  return { hide_header: true, ...(users.length ? { user_settings: [{ users, hide_header: false }] } : {}) };
}

export const HOME_LAYOUTS = ["clock", "controls", "controls3", "controls4"]; // the kinds of home screen

export function normaliseConfig(raw) {
  // fresh copies of the defaults and of the given config, so editing the result never changes either (Home Assistant compares the
  // config it holds with the one the editor sends back to know whether Save is needed)
  const cfg = merge(JSON.parse(JSON.stringify(DEFAULT_CONFIG)), JSON.parse(JSON.stringify(raw || {})));
  if (!DEVICES[cfg.device]) cfg.device = "echo_show_5";
  migrateBackground(cfg, raw);
  if (!TIME_FORMATS.some(([v]) => v === String(cfg.time_format))) cfg.time_format = "auto";
  cfg.time_format = String(cfg.time_format);
  migrateHeader(cfg, raw);
  cfg.displays = (Array.isArray(cfg.displays) ? cfg.displays : []).filter(isObj);
  // the home screens: older configs have one (layout + quick_buttons). Each layout appears once; layout and quick_buttons mirror the first screen.
  const h = cfg.pages.home;
  const seen = new Set();
  let screens = (Array.isArray(h.screens) && h.screens.length ? h.screens : [{ layout: h.layout, quick_buttons: h.quick_buttons }])
    .filter((s) => isObj(s))
    .map((s) => ({ ...s, layout: HOME_LAYOUTS.includes(s.layout) ? s.layout : "clock", quick_buttons: Array.isArray(s.quick_buttons) ? s.quick_buttons : [] }))
    .filter((s) => !seen.has(s.layout) && seen.add(s.layout));
  if (!screens.length) screens = [{ layout: "clock", quick_buttons: [] }];
  if (h.visibility !== undefined && screens[0].visibility === undefined) screens[0].visibility = h.visibility; // written on the page itself, as for the other pages
  delete h.visibility;
  h.screens = screens;
  h.layout = screens[0].layout;
  h.quick_buttons = screens[0].quick_buttons;
  if (cfg.navbar.light_action !== "page") cfg.navbar.light_action = "toggle";
  const lights = isObj(cfg.pages.lights) ? cfg.pages.lights : {};
  cfg.pages.lights = { ...lights, entities: (Array.isArray(lights.entities) ? lights.entities : []).map((x) => (typeof x === "string" ? { entity: x } : x)).filter(isObj) };
  // up to v0.7.0 the Timer page had one helper (entity)
  const t = cfg.pages.timer;
  const listed = raw?.pages?.timer?.entities;
  t.entities = (Array.isArray(listed) ? listed : t.entity ? [t.entity] : []).map((x) => (typeof x === "string" ? { entity: x } : { ...x })).filter((x) => "entity" in x);
  mirrorTimer(t);
  const music = cfg.pages.music, texts = (list) => [...new Set((Array.isArray(list) ? list : []).filter((x) => typeof x === "string").map((x) => x.trim()))].filter(Boolean);
  cleanMusic(music, "list");
  music.favorites = texts(music.favorites).filter((x) => Object.hasOwn(FAVORITES, x));
  music.picture_hosts = texts(music.picture_hosts);
  music.search = music.search === true;
  music.music_address = typeof music.music_address === "string" ? music.music_address.trim() : "";
  for (const d of cfg.displays) if (d.music !== undefined) cleanMusic((d.music = isObj(d.music) ? d.music : {}), "");
  return cfg;
}

const FAVORITES = { playlist: ["Playlists", "mdi:playlist-music"], radio: ["Radio", "mdi:radio"], album: ["Albums", "mdi:album"], artist: ["Artists", "mdi:account-music"], track: ["Songs", "mdi:music-note"] };
const PLAYERS_FROM = { list: "Players I choose", area: "All players in an area", all: "All Music Assistant players" };
function cleanMusic(m, from) {
  if (!Object.hasOwn(PLAYERS_FROM, m.players_from)) m.players_from = from;
  m.players = (Array.isArray(m.players) ? m.players : []).map((x) => (typeof x === "string" ? { entity: x } : x)).filter(isObj);
}

// Keeps `entity` the first timer helper, so going back to v0.7.0 still finds it. An entity of another kind is left alone: it was written by
// hand for the Simple Timer Card, which still shows it.
function mirrorTimer(t) {
  const first = t.entities.find((x) => x.entity);
  if (first || isTimer(t.entity)) t.entity = first ? first.entity : "";
}
const isTimer = (id) => /^timer\./.test(String(id || ""));
const isPlayer = (id) => /^media_player\./.test(String(id || ""));
// The timer helpers on the Timer page, as many as fit on the screen. None: the page uses the Simple Timer Card.
export const pageTimers = (cfg) =>
  cfg.pages.timer.entities.filter((x, i, all) => isTimer(x.entity) && all.findIndex((y) => y.entity === x.entity) === i).slice(0, formOf(cfg.device).timers.count.length);

// The lights on the Lights page, as many as fit on the screen. None when the light button doesn't open the page, or there is no navbar to open it from.
export const pageLights = (cfg) =>
  cfg.navbar.light_action === "page" && !cfg.navbar.hide ? cfg.pages.lights.entities.filter((x) => x.entity).slice(0, formOf(cfg.device).maxLights) : [];

// The settings for the display that is asking: the entry of the signed-in user (by id, else by display name) laid over the dashboard's own.
// A user without an entry gets the dashboard's settings.
export function forDisplay(cfg, hass) {
  const user = hass?.user;
  const by = (key) => user?.[key] && cfg.displays.find((d) => String(d.user || "").trim() === user[key]);
  const own = by("id") || by("name");
  if (!own) return cfg;
  const out = { ...cfg, _startPage: String(own.start_page || "") };
  if (Object.hasOwn(DEVICES, own.device)) out.device = own.device;
  const picture = String(own.custom_background || "").trim();
  if (picture) Object.assign(out, { background: "custom", custom_background: picture });
  const m = own.music;
  if (m) {
    const { players_from, area, players } = m.players_from ? m : cfg.pages.music;
    out.pages = { ...cfg.pages, music: { ...cfg.pages.music, entity: m.entity || cfg.pages.music.entity, players_from, area, players } };
  }
  return out;
}

/* ---- Kiosk Satellite: its built-in Calendar, Cameras and Timers views ---- */

const KS_PAGES = ["cameras", "calendar", "timer"];
// The page was set to use Kiosk Satellite's own view (and Kiosk Satellite is turned on).
export const ksChosen = (cfg, key) => !!(cfg.kiosk_satellite && cfg.kiosk_satellite.enabled && KS_PAGES.includes(key) && cfg.pages[key].enabled && cfg.pages[key].source === "kiosk_satellite");
// ...and it has what it needs to run (the timer view needs no entity).
export const ksActive = (cfg, key) => ksChosen(cfg, key) && (key === "timer" || !!cfg.pages[key].ks_entity);

// A saved Kiosk Satellite entity can go stale (the device was renamed or re-added, so its entities got new ids and the old ones
// are unavailable). The saved entity is kept while it works; otherwise the one found on the Kiosk Satellite device is used.
export const ksPick = (hass, saved, found) => {
  const states = hass && hass.states;
  if (!states) return saved || found || "";
  const live = (id) => !!id && states[id] && states[id].state !== "unavailable";
  return live(saved) ? saved : live(found) ? found : saved || found || "";
};

// What the navbar button of a built-in page does.
export function ksAction(cfg, key) {
  const p = cfg.pages[key];
  if (key === "cameras") return { action: "perform-action", perform_action: "button.press", target: { entity_id: p.ks_entity } };
  if (key === "calendar") return { action: "perform-action", perform_action: "select.select_option", target: { entity_id: p.ks_entity }, data: { option: p.ks_view || "Week" } };
  return { action: "url", url_path: "ks://timers" }; // the timers view has no entity; Kiosk Satellite opens it from a ks:// link
}

// Finds the Kiosk Satellite entities of a device (its id, or any entity of it): its "Calendar view" and "Camera view" selects and the
// "Show <view>" buttons. Uses the entity registry when Home Assistant provides it, else the entity names (`select.<device>_calendar_view`).
export const ksRef = (k) => (k && (k.device || k.entity)) || ""; // the device (or an entity of it) the user chose
export function kioskEntities(hass, ref) {
  const out = { calendar: "", camera: "", buttons: [] };
  const id = String(ref || "");
  if (!id) return out;
  const reg = hass && hass.entities;
  const isEntity = id.includes(".");
  const dev = isEntity ? reg && reg[id] && reg[id].device_id : id; // a device id, or the device of the entity
  let ids = dev && reg ? Object.values(reg).filter((e) => e.device_id === dev).map((e) => e.entity_id) : [];
  if (!ids.length && isEntity) {
    const base = id.split(".")[1].replace(/_(calendar_view|camera_view|close_camera_view|active_camera_view|show_[a-z0-9_]+)$/, "");
    ids = Object.keys((hass && hass.states) || {}).filter((e) => e.split(".")[1].startsWith(base + "_"));
  }
  out.calendar = ids.find((e) => /^select\..*_calendar_view$/.test(e)) || "";
  out.camera = ids.find((e) => /^select\..*_camera_view$/.test(e)) || "";
  out.buttons = ids.filter((e) => /^button\..*_show_/.test(e) && !/_show_music_(assistant|library)$/.test(e));
  return out;
}

// The card is set to open a Kiosk Satellite view (and Kiosk Satellite is on), so it is a button.
export const hasShortcut = (cfg, b) => !!(cfg.kiosk_satellite && cfg.kiosk_satellite.enabled && b && b.shortcut && b.shortcut !== "none");

// A Home card can be a button that opens a Kiosk Satellite view (card.shortcut) instead of showing an entity. The views and, where there is no entity for it, the ks:// link.
export const KS_SHORTCUTS = { calendar: "Calendar", cameras: "Camera view", timers: "Timers", alarms: "Alarms", now_playing: "Now playing", music_library: "Music library", apps: "App launcher" };
const KS_LINKS = { timers: "ks://timers", alarms: "ks://alarms", now_playing: "ks://now-playing", music_library: "ks://music-library", apps: "ks://apps" };
export function ksShortcutAction(cfg, hass, b) {
  const k = cfg.kiosk_satellite;
  if (!k || !k.enabled || !b || !b.shortcut || b.shortcut === "none") return null;
  const found = kioskEntities(hass, ksRef(k));
  if (b.shortcut === "calendar") {
    const e = ksPick(hass, cfg.pages.calendar.ks_entity, found.calendar);
    return e ? { action: "perform-action", perform_action: "select.select_option", target: { entity_id: e }, data: { option: cfg.pages.calendar.ks_view || "Week" } } : { action: "url", url_path: "ks://calendar" };
  }
  if (b.shortcut === "cameras") {
    const foundCam = found.buttons.find((x) => /camera/.test(x)) || found.buttons[0];
    const e = ksPick(hass, b.shortcut_view || cfg.pages.cameras.ks_entity, foundCam);
    return e ? { action: "perform-action", perform_action: "button.press", target: { entity_id: e } } : null;
  }
  return KS_LINKS[b.shortcut] ? { action: "url", url_path: KS_LINKS[b.shortcut] } : null;
}

export function missingDependencies(cfg, registry = customElements) {
  const enabled = Object.keys(cfg.pages).filter((p) => cfg.pages[p].enabled && !ksChosen(cfg, p)).map((p) => (p === "timer" && pageTimers(cfg).length ? "timers" : p));
  const screens = cfg.pages.home.screens || [{ layout: cfg.pages.home.layout, quick_buttons: cfg.pages.home.quick_buttons }];
  if (cfg.pages.home.enabled && screens.some((s) => s.layout in CARD_COUNTS)) enabled.push("home4");
  if (pageLights(cfg).length) enabled.push("lights");
  // a sensor or number shown as a graph among the controls of the block layouts needs the Mini Graph Card
  if (cfg.pages.home.enabled && screens.some((s) => s.layout in CARD_COUNTS && (s.quick_buttons || []).some((b) => displayOf(b, cfg.device, s.layout) === "graph" && !hasShortcut(cfg, b)))) enabled.push("homegraph");
  return DEPENDENCIES.filter((d) => d.pages.some((p) => enabled.includes(p)) && !installed(d, registry) && !(d.element === "navbar-card" && cfg.navbar && cfg.navbar.hide));
}

function dashboardBase(cfg) {
  if (cfg.dashboard_path) return cfg.dashboard_path.replace(/^\/|\/$/g, "");
  const seg = (typeof location !== "undefined" ? location.pathname : "").split("/")[1];
  return seg || "lovelace";
}

/* ------------------------------------------------------------------ */
/* Shared navbar                                                        */
/* ------------------------------------------------------------------ */

/* ---- When a navbar button shows: `visibility`, a list of Home Assistant's own conditions that must all be true ---- */

// Home Assistant's rules (frontend 20261125.7): a missing entity or attribute is "unknown", `not` is true unless all its conditions are met,
// and a value may name an entity to compare with. This function is also written into the navbar's templates, so it can only use its arguments.
export function conditionsMet(conditions, hass) {
  const list = (v) => (v === undefined || v === null ? [] : Array.isArray(v) ? v : [v]);
  const read = (c, id) => {
    const s = hass.states?.[id];
    return s && (c.attribute ? s.attributes?.[c.attribute] : s.state);
  };
  const other = (v) => (typeof v === "string" && hass.states?.[v] ? hass.states[v].state : v);
  const clock = (c) => {
    const timeZone = hass.locale?.time_zone === "server" ? hass.config?.time_zone : undefined;
    const now = {};
    for (const p of new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", weekday: "short", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(new Date())) now[p.type] = p.value;
    const seconds = (time) => String(time).split(":").reduce((sum, x, i) => sum + Number(x) * [3600, 60, 1][i], 0);
    const days = list(c.weekdays);
    if (days.length && !days.includes(now.weekday.toLowerCase())) return false;
    const at = seconds(`${now.hour}:${now.minute}:${now.second}`);
    const after = c.after ? at >= seconds(c.after) : true, before = c.before ? at <= seconds(c.before) : true;
    return c.after && c.before && seconds(c.before) < seconds(c.after) ? after || before : after && before; // the first: past midnight
  };
  const met = (c) => {
    const type = c.condition || "state", ids = list(c.entity_id || c.entity);
    if (type === "and") return all(c.conditions);
    if (type === "or") return list(c.conditions).filter(on).some(met);
    if (type === "not") return !all(c.conditions);
    if (type === "user") return list(c.users).includes(hass.user?.id);
    if (type === "screen") return !!c.media_query && matchMedia(c.media_query).matches;
    if (type === "time") return clock(c);
    if (type === "numeric_state") {
      const above = parseFloat(other(c.above)), below = parseFloat(other(c.below));
      return ids.length > 0 && ids.every((id) => {
        const v = read(c, id), n = v === null || String(v).trim() === "" ? NaN : Number(v);
        return !isNaN(n) && !(n <= above) && !(n >= below);
      });
    }
    const wanted = list(c.state ?? c.state_not).flatMap((v) => [String(v), String(other(v))]);
    return ids.length > 0 && wanted.length > 0 && ids.every((id) => wanted.includes(String(read(c, id) ?? "unknown")) === ((c.state ?? null) !== null));
  };
  const on = (c) => c.enabled !== false;
  const all = (v) => list(v).filter(on).every(met);
  return all(conditions);
}

const asList = (v) => (v === undefined || v === null || v === "" ? [] : Array.isArray(v) ? v : [v]);
const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

// What is wrong with a list of conditions, in words for the wizard and the console, or "".
export function conditionProblem(conditions) {
  const given = (v) => v !== undefined && v !== null && v !== "";
  const time = (v) => !given(v) || /^([01]?\d|2[0-3])(:[0-5]?\d){1,2}$/.test(String(v));
  for (const c of asList(conditions)) {
    if (!isObj(c)) return "Each condition needs a type, such as condition: state.";
    if (c.enabled === false) continue;
    const type = c.condition || "state";
    const extra = ["for", "match", "value_template"].find((k) => given(c[k]));
    if (extra) return `"${extra}" can't be used in a navbar condition.`;
    if (["and", "or", "not"].includes(type)) {
      if (!asList(c.conditions).length) return `The "${type}" condition needs a list of conditions.`;
      const inner = conditionProblem(c.conditions);
      if (inner) return inner;
    } else if (type === "state" || type === "numeric_state") {
      if (!asList(c.entity_id || c.entity).length) return "Choose an entity for the condition.";
      if (type === "state" && !asList(c.state ?? c.state_not).length) return "Choose a state for the condition.";
      if (type === "numeric_state" && !given(c.above) && !given(c.below)) return 'The "numeric_state" condition needs above or below.';
    } else if (type === "user") {
      if (!asList(c.users).length) return "Choose at least one user.";
    } else if (type === "screen") {
      if (!given(c.media_query)) return 'The "screen" condition needs a media_query.';
    } else if (type === "time") {
      if (!given(c.after) && !given(c.before) && !asList(c.weekdays).length) return 'The "time" condition needs after, before or weekdays.';
      if (!time(c.after) || !time(c.before)) return 'Times in a condition are written in quotes, as "07:30".';
      if (!asList(c.weekdays).every((d) => WEEKDAYS.includes(d))) return "Weekdays are written as mon, tue, wed, thu, fri, sat or sun.";
    } else return `The "${type}" condition can't be used for a navbar button.`;
  }
  return "";
}

// When a button shows, as far as it is known while the page loads: true (always), false (never for this user) or the conditions that are left.
// Who is signed in doesn't change, so a button hidden from a user takes no place in the navbar. Conditions we can't check leave it shown.
function settleVisibility(conditions, hass, what) {
  const problem = conditionProblem(conditions);
  if (problem) {
    console.warn(`shared-display: the visibility of the ${what} button is ignored, so it always shows. ${problem}`);
    return true;
  }
  const aboutUser = (c) => c.condition === "user" || (["and", "or", "not"].includes(c.condition) && asList(c.conditions).every(aboutUser));
  const list = asList(conditions).filter((c) => c.enabled !== false);
  const settled = hass?.user ? list.filter(aboutUser) : [];
  if (!conditionsMet(settled, hass || {})) return false;
  const left = list.filter((c) => !settled.includes(c));
  return left.length ? left : true;
}

// Navbar Card's `hidden` template. It hides a button whose template fails, so an error has to leave the button shown. The conditions go in as JSON.
const hiddenTemplate = (conditions) => `[[[\n  try {\n    const met = ${conditionsMet.toString()};\n    return !met(${JSON.stringify(conditions)}, hass);\n  } catch (e) { return false; }\n]]]`;
// The routes as Navbar Card wants them: our `show` (see settleVisibility) becomes `hidden`.
const withHidden = (routes) => routes.map(({ show, ...route }) => ({
  ...route,
  ...(route.popup ? { popup: withHidden(route.popup) } : {}),
  ...(Array.isArray(show) ? { hidden: hiddenTemplate(show) } : {}),
}));

const MAX_NAVBAR_BUTTONS = 5; // default limit for the side menu

// Lays out navbar routes: pages first, light toggle always top level. If everything
// does not fit in MAX_NAVBAR_BUTTONS, the overflow pages move into a "More" popup
// that takes the slot just before the light.
// `tail` routes (the climate fan) sit at the very bottom, between the "More" popup and the light.
export function layoutNavbarRoutes(pages, lightRoute, max = MAX_NAVBAR_BUTTONS, tail = []) {
  const slots = max - (lightRoute ? 1 : 0) - tail.length;
  let routes;
  if (pages.length <= slots) {
    routes = [...pages];
  } else {
    routes = pages.slice(0, slots - 1);
    const more = pages.slice(slots - 1);
    routes.push({
      icon: "mdi:dots-horizontal",
      popup: more,
      tap_action: { action: "open-popup" },
      // nothing to open while every page in it is hidden
      ...(more.every((r) => Array.isArray(r.show)) ? { show: [{ condition: "or", conditions: more.map((r) => ({ condition: "and", conditions: r.show })) }] } : {}),
    });
  }
  routes.push(...tail);
  if (lightRoute) routes.push(lightRoute);
  return routes;
}

// The light button, always the last one: it switches one light, or opens the Lights page and then stands for all the lights on it.
// The icon's shape tells on, off and unavailable apart; the colour only adds to it. Navbar Card runs the templates, and the entity IDs
// go into them as JSON, so they can only ever be text.
function lightButton(cfg, base, pal) {
  const lights = pageLights(cfg);
  const light = cfg.navbar.light_entity;
  const show = cfg._visible?.light;
  if ((!lights.length && !light) || show === false) return null;
  const template = (on, off, unavailable) => [
    "[[[",
    `  const s = ${JSON.stringify(lights.length ? lights.map((x) => x.entity) : [light])}.map((e) => hass.states[e]?.state);`,
    `  if (s.includes("on")) return ${JSON.stringify(on)};`,
    `  return s.every((v) => v === undefined || v === "unavailable") ? ${JSON.stringify(unavailable)} : ${JSON.stringify(off)};`,
    "]]]",
  ].join("\n");
  const idle = lights.length ? "var(--light-off-color, var(--primary-text-color))" : "var(--primary-text-color)";
  return {
    icon: template("mdi:lightbulb", "mdi:lightbulb-outline", "mdi:lightbulb-alert-outline"),
    ...(lights.length
      ? { url: `/${base}/${LIGHTS_PATH}` }
      : { url: "", tap_action: { action: "toggle", entity: light }, hold_action: { action: "more-info", entity: light } }),
    icon_color: template(pal.mark || pal.accent, idle, idle),
    show,
  };
}

function buildNavbar(cfg, base, { autoPadding = true } = {}) {
  const pages = [];
  const tail = []; // the climate fan goes below the "More" popup, above the light
  const visible = cfg._visible || { pages: {}, screens: [] };
  const add = (list, route, show) => { if (show !== false) list.push({ ...route, show }); };
  for (const key of pageOrder(cfg)) {
    const meta = PAGE_META[key];
    if (!cfg.pages[key].enabled) continue;
    if (KS_PAGES.includes(key) && ksChosen(cfg, key)) {
      // Kiosk Satellite's own view: the button runs an action instead of going to a page of this dashboard
      if (ksActive(cfg, key)) add(pages, { icon: meta.icon, url: "", tap_action: ksAction(cfg, key) }, visible.pages[key]);
      continue;
    }
    const route = { icon: key === "home" && cfg.pages.home.screens?.[0]?.icon ? cfg.pages.home.screens[0].icon : meta.icon, url: `/${base}/${meta.path}` };
    // Climate is a pop-up on the current page, not a page of its own
    if (key === "climate") { route.url = CLIMATE_HASH; add(tail, route, visible.pages[key]); continue; }
    add(pages, route, key === "home" ? visible.screens[0] : visible.pages[key]);
    // more home screens each get a button after Home
    if (key === "home") for (let i = 1; i < (cfg.pages.home.screens || []).length; i++) add(pages, { icon: cfg.pages.home.screens[i].icon || "mdi:home-outline", url: `/${base}/home-${i + 1}` }, visible.screens[i]);
  }
  // Kiosk Satellite shortcuts follow the pages (and move into the "More" pop-up with them when the bar is full)
  for (const sc of cfg._navShortcuts || []) add(pages, { icon: sc.icon, url: "", tap_action: sc.tap_action }, sc.show);
  const pal = cfg.palette || DEFAULT_PALETTE;
  const lightRoute = lightButton(cfg, base, pal);
  const routes = withHidden(layoutNavbarRoutes(pages, lightRoute, formOf(cfg.device).maxButtons, tail));
  if (!routes.length) routes.push({ icon: "mdi:home", url: `/${base}/${PAGE_META.home.path}`, hidden: true }); // Navbar Card needs a button, also when this user sees none
  const card = {
    type: "custom:navbar-card",
    routes,
    mobile: { mode: "floating" },
  };
  card.desktop = { position: "right", mode: "floating" };
  const nb = formOf(cfg.device).navbar;
  {
    card.styles = [
      `:host { --navbar-background-color: ${panelBg(pal)} !important; ${inkVars(pal)} }`,
      `.navbar { --navbar-primary-color: ${pal.mark || pal.accent}; } /* the selected page uses the background's accent colour */`,
      ...(pal.light ? [`.route { --icon-primary-color: ${mixHex(pal.text, pal.track, 0.3)}; }`] : []), // the theme's grey for the other pages is too faint on a light panel
      surfaceCss(panelBg(pal), BLOCK_RADIUS, ".navbar-card"), // the same panel and corners as the blocks
      `.popup-item.active .button${OWN} { background: color-mix(in srgb, ${pal.accent} 30%, ${solidBg(pal, pal.track)}) !important; }`,
      `.navbar.desktop { --navbar-route-icon-size: ${nb.icon}px; }`,
      `.navbar-card.desktop { gap: ${nb.gap}px !important; }`,
      `.button { max-width: ${nb.button}px !important; height: ${nb.button}px !important; position: relative !important; }`,
      ...pressedCss(".button", pal.text),
      ...(pageLights(cfg).length ? [`.button.active { --light-off-color: ${pal.mark || pal.accent}; } /* on the Lights page its button is the selected one, also while the lights are off */`] : []),
      "",
    ].join("\n");
  }
  // Full-screen content (live video) should run behind the floating navbar, not stop short of it.
  if (!autoPadding) card.layout = { auto_padding: { enabled: false } };
  return card;
}

/* ------------------------------------------------------------------ */
/* Pages                                                                */
/* ------------------------------------------------------------------ */

/* ---- Colours taken from the chosen background ---- */

// Buttons, bars and dialogs use colours picked from the background: a tan/mid tone for buttons, a darker tone for
// secondary buttons, a dark brown for tracks, and a near-black ink for text on them.
const DEFAULT_PALETTE = { accent: "#BD9D89", accent2: "#806F62", track: "#533F36", ink: "#002327", text: "#F3E9E2" };

const rgbHex = (c) => "#" + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("").toUpperCase();
const rgbaOf = (hex, a) => `rgba(${(hexRgb(hex) || [0, 0, 0]).join(", ")}, ${a})`;
const hexRgb = (h) => { const m = /^#?([0-9a-f]{6})$/i.exec(h); return m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) : null; };
const luminance = ([r, g, b]) => { const f = (c) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4); return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const contrastRatio = (a, b) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

// Picks the palette from a list of colour clusters [{ rgb, w }] (w = share of the picture).
export function paletteFromClusters(clusters) {
  const cl = clusters.filter((c) => c.w > 0);
  if (!cl.length) return { ...DEFAULT_PALETTE };
  const mids = cl.filter((c) => luminance(c.rgb) > 0.12 && luminance(c.rgb) < 0.85);
  const accent = [...(mids.length ? mids : cl)].sort((a, b) => b.w - a.w)[0];
  const la = luminance(accent.rgb);
  const darker = cl.filter((c) => c !== accent && luminance(c.rgb) < la).sort((a, b) => luminance(b.rgb) - luminance(a.rgb));
  const accent2 = darker[0] ? darker[0].rgb : accent.rgb.map((v) => v * 0.7);
  const track = darker[1] ? darker[1].rgb : accent.rgb.map((v) => v * 0.45);
  const darkest = [...cl].sort((a, b) => luminance(a.rgb) - luminance(b.rgb))[0].rgb;
  // text on the accent: the darkest colour of the picture if readable, else near-black, else near-white
  const cands = [darkest, [10, 10, 10], [245, 245, 245]];
  const ink = cands.find((c) => contrastRatio(c, accent.rgb) >= 4.5) || [...cands].sort((a, b) => contrastRatio(b, accent.rgb) - contrastRatio(a, accent.rgb))[0];
  return {
    accent: rgbHex(accent.rgb),
    accent2: rgbHex(accent2),
    track: rgbHex(track),
    ink: rgbHex(ink),
    text: rgbHex(accent.rgb.map((v) => v + (255 - v) * 0.85)),
  };
}

// k-means over pixels [[r,g,b], ...] -> palette
export function paletteFromPixels(px, K = 7) {
  if (!px.length) return { ...DEFAULT_PALETTE };
  // farthest-point start so small but distinct colours get their own cluster
  const step = Math.max(1, Math.floor(px.length / 1500)), sample = px.filter((_, i) => i % step === 0);
  const cen = [sample[0]];
  while (cen.length < K) {
    let best = null, bd = -1;
    for (const p of sample) { const d = Math.min(...cen.map((q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2)); if (d > bd) { bd = d; best = p; } }
    if (bd <= 0) break;
    cen.push(best);
  }
  let asg = new Array(px.length).fill(0);
  for (let it = 0; it < 15; it++) {
    for (let i = 0; i < px.length; i++) {
      let b = 0, bd = Infinity;
      for (let j = 0; j < cen.length; j++) { const q = cen[j], d = (px[i][0] - q[0]) ** 2 + (px[i][1] - q[1]) ** 2 + (px[i][2] - q[2]) ** 2; if (d < bd) { bd = d; b = j; } }
      asg[i] = b;
    }
    for (let j = 0; j < cen.length; j++) { const q = cen[j]; let n = 0, sr = 0, sg = 0, sb = 0; for (let i = 0; i < px.length; i++) if (asg[i] === j) { n++; sr += px[i][0]; sg += px[i][1]; sb += px[i][2]; } cen[j] = n ? [sr / n, sg / n, sb / n] : q; }
  }
  const w = new Array(cen.length).fill(0); asg.forEach((a) => w[a]++);
  return paletteFromClusters(cen.map((rgb, j) => ({ rgb, w: w[j] / px.length })));
}

// Built-in gradient backgrounds: use their colour stops directly.
export function paletteFromGradient(css) {
  const stops = (String(css).match(/#[0-9a-f]{6}/gi) || []).map(hexRgb).filter(Boolean);
  return stops.length ? paletteFromClusters(stops.map((rgb) => ({ rgb, w: 1 / stops.length }))) : { ...DEFAULT_PALETTE };
}

// The colours of a built-in scheme, which need no picture. The "picture" scheme is read by resolvePalette.
export function palettePreset(cfg) {
  const css = SCHEMES[cfg.color_scheme]?.css;
  return css ? paletteFromGradient(css) : { ...DEFAULT_PALETTE };
}

const PALETTE_KEYS = ["accent", "accent2", "track", "ink", "text"];
// The picked palette with any colours the user chose themselves laid over it (invalid values are ignored).
export function applyPaletteOverride(pal, over) {
  const out = { ...pal };
  for (const k of PALETTE_KEYS) { const rgb = over && hexRgb(over[k]); if (rgb) out[k] = rgbHex(rgb); }
  return out;
}

// Samples a picture (same-origin or CORS-enabled URL) in the browser.
export async function paletteFromImageUrl(url) {
  const img = new Image();
  img.crossOrigin = "anonymous";
  await new Promise((ok, fail) => { img.onload = ok; img.onerror = fail; img.src = url; });
  const w = 120, h = Math.max(1, Math.round((120 * img.naturalHeight) / img.naturalWidth));
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const x = c.getContext("2d"); x.drawImage(img, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data, px = [];
  for (let i = 0; i < d.length; i += 4) px.push([d[i], d[i + 1], d[i + 2]]);
  return paletteFromPixels(px);
}

// An image URL can contain {device}, which becomes the screen name (echo_show_5 / echo_show_8), so each device loads a copy cut
// to its own screen size (e.g. /local/bg/Greenery.{device}.webp). A plain URL is used as it is.
const imageUrl = (cfg) => String(cfg.custom_background || "").replace(/\{device\}/g, cfg.device || "echo_show_5");

// The picture behind the cards; "" for a gradient or none.
const backgroundImage = (cfg) => (cfg.background === "custom" ? imageUrl(cfg) : "");

const isMediaSource = (id) => id.startsWith("media-source://");

// The colours of the background picture. A media-source:// ID is turned into a signed link by Home Assistant. The link is different each
// time, so colours are remembered by ID. A picture that can't be read gives the default colours and is tried again next time.
const paletteCache = new Map();
async function picturePalette(cfg, hass) {
  const id = backgroundImage(cfg);
  if (!paletteCache.has(id)) {
    try {
      const url = isMediaSource(id) ? (await hass.callWS({ type: "media_source/resolve_media", media_content_id: id })).url : id;
      paletteCache.set(id, await paletteFromImageUrl(url));
    } catch (e) {
      return { ...DEFAULT_PALETTE };
    }
  }
  return paletteCache.get(id);
}

export async function resolvePalette(cfg, hass) {
  return cfg.color_scheme === "picture" && backgroundImage(cfg) ? picturePalette(cfg, hass) : palettePreset(cfg);
}

// With a scheme's colours over a picture, automatic brightness still depends on the picture, so its colours are needed as well.
const brightnessPalette = async (cfg, hass) =>
  cfg.color_scheme !== "picture" && backgroundImage(cfg) && !(Number(cfg.background_opacity) > 0) ? picturePalette(cfg, hass) : undefined;

// The page colours a picture fades into: Home Assistant's own, one for each mode.
const PAGE_COLORS = { dark: "#111111", light: "#FAFAFA" };

function backgroundFor(cfg) {
  const light = !!cfg.palette?.light;
  // set when the display's mode is not the theme's, so the theme's page colour can't be used behind the text
  const page = cfg._ownPage ? PAGE_COLORS[light ? "light" : "dark"] : "";
  if (backgroundImage(cfg)) {
    // A light image would wash the page out against the light text, so the lighter the picture, the more it is dimmed. With dark text it is the darker ones.
    const pal = cfg._picture || cfg.palette;
    const m = pal ? (luminance(hexRgb(pal.accent) || [0, 0, 0]) + luminance(hexRgb(pal.accent2) || [0, 0, 0]) + luminance(hexRgb(pal.track) || [0, 0, 0])) / 3 : 0;
    const auto = light ? (m > 0.55 ? 50 : m > 0.4 ? 42 : m > 0.25 ? 36 : 30) : (m < 0.25 ? 50 : m < 0.4 ? 42 : m < 0.55 ? 36 : 30);
    const opacity = Number(cfg.background_opacity) > 0 ? Math.min(100, Number(cfg.background_opacity)) : auto;
    const veil = page && rgbaOf(page, scaleN(1 - opacity / 100));
    return {
      opacity: page ? 100 : opacity,
      // Home Assistant writes the alignment straight into the CSS background, so a layer of the page colour can go in front of the picture.
      // This isn't documented: check it when Home Assistant is updated.
      alignment: page ? `linear-gradient(${veil}, ${veil}), center right` : "center right",
      size: "cover",
      repeat: "no-repeat",
      attachment: "fixed",
      image: backgroundImage(cfg),
    };
  }
  const css = cfg.background === "scheme" ? SCHEMES[cfg.color_scheme]?.css : "";
  return (css && light ? lightGradient(css, cfg.palette.text) : css) || page || undefined;
}


// The clock, with the weather chip under it when there is no weather card. `beside`: next to the cards, centred by the grid.
function homeClockStack(cfg, hass, { beside = false } = {}) {
  const f = formOf(cfg.device);
  const c = beside ? f.clock : f.clockOnly;
  const pal = cfg.palette || DEFAULT_PALETTE;
  const clockStack = [
    {
      type: "custom:digital-clock",
      card_mod: { style: clearCardCss(pal) },
      padding: beside ? "0" : `${vh(c.top)} 0 0`,
      background: "transparent",
      additionalCSS: "border:none;box-shadow:none",
      firstLineFormat: uses12Hour(cfg, hass) ? "h:mm" : "H:mm", // no AM/PM: it would make the big clock too wide
      secondLineFormat: c.dateFormat || "cccc d LLLL",
      firstLineLayout: { textAlign: "center", lineHeight: "1em", fontSize: vh(c.time), fontWeight: "normal" },
      secondLineLayout: { textAlign: "center", lineHeight: "1.5em", fontSize: vh(c.date), fontWeight: "normal" },
    },
  ];
  if (cfg.pages.home.weather) {
    clockStack.push({
      type: "custom:mushroom-chips-card",
      chips: [
        {
          type: "weather",
          entity: cfg.pages.home.weather,
          show_conditions: true,
          show_temperature: true,
          tap_action: { action: "more-info" },
        },
      ],
      alignment: "center",
      card_mod: {
        style:
          "ha-card {\n" +
          `  --chip-height: ${vh(f.chip)} !important;\n` +
          "  --chip-font-size: .5em !important;\n" + // em: the height of the chip
          "  --chip-icon-size: .75em !important;\n" +
          "  --chip-padding: 0.625em !important;\n" +
          `  --chip-border-radius: ${PILL} !important;\n` +
          "  --chip-background: transparent !important;\n" +
          "  --chip-box-shadow: none !important;\n" +
          "  --chip-border-width: 0 !important;\n" +
          `  --primary-text-color: ${pal.text} !important;\n` +
          "}\n",
      },
    });
  }
  return clockStack;
}

/* ---- Home with quick controls: clock on the left, large rectangular buttons on the right ---- */

const TILE_OPACITY = 0.6;
// The panel behind a block: the palette's track colour darkened and mostly opaque, so its outline shows on any background.
const mixHex = (a, b, t) => { const x = hexRgb(a), y = hexRgb(b); return x && y ? rgbHex(x.map((v, i) => v + (y[i] - v) * t)) : a; };
// The slider fill of a thermostat follows its mode: orange when heating, blue when cooling, in tones that match the palette.
// Bubble Card evaluates the ${...} template in its styles each time the state changes.
const climateTints = (pal) => ({ heat: mixHex(pal.accent, "#E8782A", 0.5), cool: mixHex(pal.accent2, "#3F86C4", 0.5) });
const climateFillStyle = (pal) => {
  const fit = (hex) => (pal.light ? solidBg(pal, hex, 3) : hex);
  const heat = fit(climateTints(pal).heat);
  const cool = fit(climateTints(pal).cool);
  return `.bubble-range-fill { background-color: \${state === "heat" ? "${heat}" : state === "cool" ? "${cool}" : state === "fan_only" || state === "dry" ? "${pal.accent2}" : "${fit(pal.accent)}"} !important; }
`;
};
// Darkens a colour (towards black) until the palette's text colour reads on it (contrast >= 4.5).
const darkenFor = (hex, textHex, k0 = 1, min = 4.5) => {
  const c = hexRgb(hex), t = hexRgb(textHex);
  if (!c || !t) return c || [0, 0, 0];
  let k = k0;
  while (k > 0.2 && contrastRatio(c.map((v) => v * k), t) < min) k -= 0.05;
  return c.map((v) => Math.round(v * k));
};
// Lightens a colour (towards white) until dark text reads on it, from a share of white of k0.
const lightenFor = (hex, textHex, k0 = 0, min = 4.5) => {
  const c = hexRgb(hex) || [255, 255, 255], t = hexRgb(textHex) || [0, 0, 0];
  let k = k0;
  while (k < 1 && contrastRatio(c.map((v) => v + (255 - v) * k), t) < min) k += 0.05;
  return c.map((v) => Math.round(v + (255 - v) * Math.min(1, k)));
};
// The panel behind a block, mostly opaque. Dark: the palette's track colour darkened (at least to 65%, more if the text needs it).
const panelBg = (pal) => `rgba(${(pal.light ? lightenFor(pal.track, pal.text) : darkenFor(pal.track, pal.text, 0.65)).join(", ")}, 0.8)`;
const solidBg = (pal, hex, min = 4.5) => rgbHex(pal.light ? lightenFor(hex, pal.text, 0, min) : darkenFor(hex, pal.text, 1, min));
// A scheme's gradient behind dark text: every colour stop lightened by the same share.
const lightGradient = (css, textHex) => {
  const stops = css.match(/#[0-9a-f]{6}/gi);
  let k = 0.5;
  while (k < 0.95 && stops.some((h) => contrastRatio(hexRgb(mixHex(h, "#FFFFFF", k)), hexRgb(textHex)) < 4.5)) k += 0.05;
  return css.replace(/#[0-9a-f]{6}/gi, (h) => mixHex(h, "#FFFFFF", k));
};

/* ---- Light and dark: two sets of values for the same names (T-7). Everything above and below only uses the names. ---- */
// The dark set is the palette itself. `mark` is the accent where it is drawn on a panel (the selected navbar icon, lines and progress bars), and
// `ink2` the text on accent2. In the light set the panels are nearly white, the text is the dark ink, and `mark` is dark enough to see (3:1).
export function paletteFor(pal, light) {
  if (!light) return { ...pal, mark: pal.accent, ink2: inkOn(pal, pal.accent2) };
  const track = mixHex(pal.accent, "#FFFFFF", 0.85);
  const reads = hexRgb(pal.ink) && contrastRatio(hexRgb(pal.ink), hexRgb(track)) >= 4.5;
  const text = reads ? pal.ink : "#0A0A0A";
  const under = hexRgb(mixHex(track, pal.accent, 0.3)); // the selected navbar button
  let mark = hexRgb(pal.accent);
  for (let k = 1; k > 0 && contrastRatio(mark, under) < 3; k -= 0.05) mark = hexRgb(pal.accent).map((v) => v * k);
  const accent2 = rgbHex(lightenFor(pal.accent2, text));
  return { light: true, accent: pal.accent, accent2, track, ink: inkOn(pal), text, mark: rgbHex(mark), ink2: text };
}
// The only two corner radii: every card, and round buttons and bars inside a card.
const BLOCK_RADIUS = "3vh";
const PILL = "999px";

/* ---- Surfaces: a theme can restyle every card, often with !important and its own ::before layer, so load order used to decide
   what a card looked like. OWN adds the weight of an id to a selector (no element has this id), so these rules always win. ---- */
const OWN = ":not(#sd)";
// One card surface: background, corners, and no border, shadow or glass layer from the theme.
const surfaceCss = (background, radius, sel = "ha-card") => [
  `${sel}${OWN} { background: ${background} !important; border: none !important; border-radius: ${radius} !important; box-shadow: none !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }`,
  `${sel}${OWN}::before { content: none !important; }`,
].join("\n");
// Text and card colours for everything inside a card, whatever the theme's are.
const inkVars = (pal) =>
  `color: ${pal.text} !important; --primary-text-color: ${pal.text} !important; --secondary-text-color: ${pal.text} !important; --card-background-color: ${solidBg(pal, pal.track)} !important; --ha-card-background: ${solidBg(pal, pal.track)} !important;`;
// An invisible card (the clock and the full-screen pages): the background shows through, with no edge anywhere.
const clearCardCss = (pal) => [surfaceCss("transparent", BLOCK_RADIUS), `ha-card${OWN} { ${inkVars(pal)} }`, ""].join("\n");
// The icon and the name of a card, the same on every card: the icon in the top left corner, `pad` from the edges. Its touch area is
// larger than the icon, so the margin is less than `pad`.
const tileIconCss = (f, pal, box = ".bubble-icon-container", icon = ".bubble-icon") => {
  const size = Math.max(f.icon, f.touch), m = vh(f.pad - (size - f.icon) / 2);
  return [
    `${box} { margin: ${m} 0 0 ${m} !important; width: ${vh(size)} !important; height: ${vh(size)} !important; min-width: ${vh(size)} !important; background: transparent !important; box-shadow: none !important; }`,
    `${icon} { --mdc-icon-size: ${vh(f.icon)} !important; color: ${pal.text} !important; opacity: 1 !important; }`,
  ];
};
const tileText = (size, pal) => `font-size: ${vh(size)} !important; font-weight: 400 !important; line-height: 1.2 !important; color: ${pal.text} !important;`;
/* ---- States: on, off, unavailable and pressed look the same on every card, and a state is always written in words too ---- */
// What counts as "on" for a tile without a slider. Our own list: Bubble Card counts both `locked` and `unlocked` as on.
const ON_STATES = ["on", "open", "opening", "closing", "unlocked", "unlocking", "cleaning", "mowing", "active"];
// Text on the accent colour (or another one): the palette's ink, or black or white if the ink does not read on it.
const inkOn = (pal, on = pal.accent) => {
  const a = hexRgb(on), ink = hexRgb(pal.ink);
  if (!a || (ink && contrastRatio(ink, a) >= 4.5)) return pal.ink;
  return contrastRatio([0, 0, 0], a) >= 4.5 ? "#000000" : "#FFFFFF";
};
// Pressed: a layer of the text colour over the whole tile or button, instead of Home Assistant's ripple. It appears at once, and after the
// finger lifts it stays 150 ms and fades in another 150 ms, so a quick tap is seen too.
const pressedCss = (sel, color, active = `${sel}:active`) => [
  `${sel}::after { content: '' !important; display: block !important; position: absolute !important; inset: 0 !important; width: auto !important; height: auto !important; border-radius: inherit !important; background: ${color} !important; opacity: 0 !important; transition: opacity 150ms linear 150ms !important; pointer-events: none !important; }`,
  `${active}::after { opacity: 0.12 !important; transition: none !important; }`,
  "ha-ripple { display: none !important; }",
];
// Unavailable: only the icon is faded (Bubble Card fades the whole card), so the name and "Unavailable" stay readable.
const unavailableCss = `ha-card.is-unavailable${OWN} { opacity: 1 !important; }\n.is-unavailable .bubble-icon { opacity: 0.4 !important; }\n` +
  // the cover (see unavailableCover) lies over the whole tile and takes no space; it only takes touches itself, so without it the tile works as usual
  `.bubble-sub-button-container { position: absolute !important; inset: 0 !important; width: 100% !important; height: 100% !important; align-self: stretch !important; margin: 0 !important; z-index: 3; pointer-events: none !important; }\n` +
  `.bubble-sub-button-container .bubble-sub-button-group { position: static !important; }\n` +
  `.bubble-sub-button.unavailable-cover { position: absolute !important; inset: 0 !important; width: 100% !important; height: 100% !important; min-width: 0 !important; padding: 0 !important; opacity: 0 !important; pointer-events: auto !important; }`;
// While a tile's entity is unavailable, an invisible sub-button covers the tile: tap does nothing, hold opens the details. Bubble Card
// remembers a tile's own actions after the first press, so they can't follow the state themselves.
const unavailableCover = (entity) => ({
  name: "Unavailable",
  css_class: "unavailable-cover",
  sub_button_type: "default", // or Bubble Card makes a select entity's sub-button a dropdown
  show_icon: false,
  show_background: false,
  visibility: [{ condition: "state", entity, state: "unavailable" }],
  tap_action: { action: "none" },
  hold_action: { action: "more-info" },
});
// On: the accent panel with ink text. Bubble Card evaluates the template each time the state changes (no double quotes inside the CSS).
const onCss = (pal) => {
  const ink = inkOn(pal);
  return `\${${JSON.stringify(ON_STATES)}.includes(state) ? "` +
    `.bubble-button-container${OWN} { background: ${pal.accent} !important; } .bubble-icon, .bubble-name, .bubble-state { color: ${ink} !important; } .bubble-button-container::after { background: ${ink} !important; }` +
    `" : ""}\n`;
};
// Scenes, scripts and buttons have no on or off: their state is only shown when they are unavailable.
const runCss = `.bubble-state { display: \${state === "unavailable" ? "block" : "none"} !important; }\n`;
// The lowest opacity, from `from` up, at which dimmed text still reads on its panel (4.5:1).
const dimOpacity = (pal, panel, from = 0.75) => {
  const t = hexRgb(pal.text), b = hexRgb(panel);
  if (!t || !b) return 1;
  const round = pal.light ? Math.ceil : Math.floor; // towards the panel
  for (let o = from; o < 1; o += 0.05) if (contrastRatio(t.map((v, i) => round(v * o + b[i] * (1 - o))), b) >= 4.5) return scaleN(o);
  return 1;
};
const tileStyles = (pal, f, narrow) => [
  surfaceCss("none", BLOCK_RADIUS),
  surfaceCss(panelBg(pal), BLOCK_RADIUS, ".bubble-button-container"),
  `.bubble-background${OWN} { background-color: transparent !important; } /* not Bubble's own colour for a switch that is on, see onCss */`,
  ...pressedCss(".bubble-button-container", pal.text),
  unavailableCss,
  `.bubble-range-fill { background-color: ${solidBg(pal, pal.accent, 3)} !important; opacity: ${TILE_OPACITY} !important; filter: brightness(0.9); }`,
  `ha-card, .bubble-button-container, .bubble-background, .bubble-range-slider { border-radius: ${BLOCK_RADIUS} !important; overflow: hidden; }`,
  ".bubble-range-value { display: none !important; }",
  ...tileIconCss(f, pal),
  ...(narrow
    ? [
        // two cards share a quadrant: the name at the bottom left on up to two lines
        ".bubble-wrapper { flex-direction: column !important; align-items: flex-start !important; justify-content: space-between !important; }",
        `.bubble-name-container { display: block !important; flex: none !important; margin: 0 ${vh(f.pad)} ${vh(f.pad)} !important; width: calc(100% - ${vh(2 * f.pad)}) !important; min-width: 0 !important; text-align: left !important; }`,
        `.bubble-state { display: block !important; margin: 0 !important; ${tileText(f.read, pal)} text-align: left !important; opacity: 1 !important; }`,
        `.bubble-name { display: -webkit-box !important; -webkit-box-orient: vertical !important; -webkit-line-clamp: 2 !important; white-space: normal !important; overflow: hidden !important; text-overflow: clip !important; ${tileText(f.read, pal)} text-align: left !important; opacity: 1 !important; }`,
      ]
    : [
        // the name in the top right corner, the state in the bottom right corner
        `.bubble-state { display: block !important; margin: 0 !important; ${tileText(f.name, pal)} text-align: right !important; opacity: 1 !important; }`,
        ".bubble-wrapper { align-items: flex-start !important; justify-content: flex-start !important; }",
        ".bubble-content-container { width: 100% !important; box-sizing: border-box !important; align-items: flex-start !important; justify-content: space-between !important; padding: 0 !important; }",
        `.bubble-name-container { display: flex !important; flex-direction: column !important; justify-content: space-between !important; align-self: stretch !important; flex: 1 !important; margin: ${vh(f.pad)} ${vh(f.pad)} ${vh(f.pad)} ${vh(f.inner)} !important; min-width: 0 !important; text-align: right !important; }`,
        `.bubble-name { display: block !important; ${tileText(f.name, pal)} text-align: right !important; opacity: 1 !important; }`,
      ]),
  "",
].join("\n");

// A sensor's current value as a tile: the value large at the bottom right, under the icon and name. A long value is made smaller so it
// fits on the card (Bubble Card evaluates the template each time the state changes; a character is about 0.55 of the font size wide).
const valueTileCss = (f, narrow) => narrow
  ? `.bubble-state { font-size: ${vh(f.name)} !important; line-height: 1.1 !important; opacity: 1 !important; }\n`
  : [
      `.bubble-state { font-size: \${Math.max(${f.read}, Math.min(${f.glance}, ${Math.round(f.cardWidth / 0.55)} / String(hass.formatEntityState ? hass.formatEntityState(hass.states[entity]) : state).length)).toFixed(2)}vh !important; line-height: 0.9 !important; opacity: 1 !important; }`,
      "",
    ].join("\n");

// ---- dynamic tiles: the card type follows the kind of entity ----
const TOGGLE_DOMAINS = ["switch", "input_boolean", "automation", "humidifier", "siren", "remote", "group"];

// A light is shown as a slider (tap toggles, drag dims) unless Home Assistant says it cannot dim.
function isDimmable(entity, hass) {
  if (!entity.startsWith("light.")) return false;
  const modes = hass?.states?.[entity]?.attributes?.supported_color_modes;
  return !(Array.isArray(modes) && modes.length === 1 && modes[0] === "onoff");
}

// Chooses how an entity is shown and operated:
//   dimmable light, fan with speeds, cover with position, input_number/number -> slider
//   on/off light, switch, input_boolean, automation ...                      -> toggle tile
//   media player                                                             -> play / pause and power buttons
//   climate (thermostat, electric blanket)                                   -> temperature slider, tap = on/off, icon = details
//   scene, script, button                                                    -> tile that runs it, tap anywhere
//   anything else (sensor, lock, vacuum, weather ...)                        -> status tile, tap shows details
// Hold always opens the entity's details. While the entity is unavailable a tap does nothing (see unavailableCover).
// Unknown entities fall back to a plain toggle/details tile.
// A weather card for Home: condition at the top left, the icon on the left opposite the temperature on the right,
// a thin line, then today's weekday on the left and the high and low on the right. It is Home Assistant's weather card
// restyled (its daily forecast supplies the bottom row), as tall as `rows` Bubble rows, on a solid palette colour (the soft grey accent2).
// Home Assistant's weather card puts a wide space before the temperature's unit and lets the unit float outside its own box.
const unitCss = (size) => `position: static !important; margin-left: ${vh(-0.25 * size)} !important;`;
const weatherBlockCss = (rows, pal, f) => [
  surfaceCss(solidBg(pal, pal.accent2), BLOCK_RADIUS),
  "ha-card { position: relative !important; }",
  ...pressedCss(`ha-card${OWN}`, pal.text),
  "ha-card {",
  `  color: ${pal.text} !important;`,
  "  box-sizing: border-box !important;",
  `  height: calc(${rows} * var(--row-height) + ${rows - 1} * var(--row-gap)) !important;`,
  "  display: flex !important;",
  "  flex-direction: column !important;",
  "  justify-content: space-between !important;",
  `  padding: ${vh(f.pad)} !important;`,
  "  overflow: hidden !important;",
  "}",
  `ha-card div.content { display: grid !important; grid-template-columns: auto 1fr !important; grid-template-rows: auto 1fr !important; align-items: center !important; column-gap: ${vh(f.inner)} !important; padding: 0 !important; flex: 1 !important; width: 100% !important; box-sizing: border-box !important; }`,
  "ha-card div.info { display: contents !important; }",
  "ha-card div.name-state { grid-column: 1 / -1; grid-row: 1; justify-self: start; }",
  ...(f.weatherCard.condition ? [] : ["ha-card div.name-state { display: none !important; }"]),
  `ha-card div.name-state div.state { font-size: ${vh(f.read)} !important; line-height: 1.2 !important; }`,
  "ha-card div.name-state div.name { display: none !important; }",
  "ha-card div.icon-image { grid-column: 1; grid-row: 2; justify-self: start; display: block !important; }",
  `ha-card div.icon-image img, ha-card div.icon-image ha-icon, ha-card div.icon-image svg { width: ${vh(f.weatherCard.icon)} !important; height: ${vh(f.weatherCard.icon)} !important; --mdc-icon-size: ${vh(f.weatherCard.icon)}; }`,
  "ha-card div.temp-attribute { grid-column: 2; grid-row: 2; justify-self: end; padding: 0 !important; text-align: right !important; }",
  `ha-card div.temp-attribute .temp { font-size: ${vh(f.glance)} !important; line-height: 0.9 !important; padding: 0 !important; margin: 0 !important; }`,
  `ha-card div.temp-attribute .temp span { font-size: ${vh(f.read)} !important; line-height: 1.2 !important; vertical-align: top !important; ${unitCss(f.glance)} }`,
  "ha-card div.temp-attribute .attribute { display: none !important; }",
  `  ha-card div.forecast { display: flex !important; flex: none !important; padding: ${vh(f.inner)} 0 0 !important; margin: 0 !important; border-top: 0.3vh solid ${pal.text} !important; width: 100% !important; mask-image: none !important; -webkit-mask-image: none !important; overflow: visible !important; }`,
  `ha-card div.forecast-item { display: flex !important; flex-direction: row !important; align-items: baseline !important; width: 100% !important; min-width: 0 !important; box-sizing: border-box !important; padding: 0 !important; margin: 0 !important; gap: ${vh(f.inner)} !important; overflow: visible !important; }`,
  "ha-card div.forecast-item:nth-child(n+2) { display: none !important; }",
  `ha-card div.forecast-item div.forecast-item-label { order: 1; flex: 1; text-align: left !important; font-size: ${vh(f.read)} !important; opacity: 1 !important; color: ${pal.text} !important; }`,
  `ha-card div.forecast-item div.temp { order: 2; flex: none !important; font-size: ${vh(f.read)} !important; }`,
  `ha-card div.forecast-item div.templow { order: 3; flex: none !important; font-size: ${vh(f.read)} !important; opacity: ${dimOpacity(pal, solidBg(pal, pal.accent2))} !important; color: ${pal.text} !important; }`,
  "ha-card div.forecast-item div.forecast-image-icon { display: none !important; }",
  "",
].join("\n");

// A sensor in the block layouts: a Mini Graph Card (icon, name, value and a line graph of the last day) on the same panel as
// the other blocks. Like the weather block it is double wide, in a quadrant of its own.
const graphBlockCss = (rows, pal, f, entity) => [
  surfaceCss(panelBg(pal), BLOCK_RADIUS),
  "ha-card { position: relative !important; }",
  ...pressedCss(`ha-card${OWN}`, pal.text),
  `:host { display: block !important; height: calc(${rows} * var(--row-height) + ${rows - 1} * var(--row-gap)) !important; }`,
  "ha-card {",
  `  color: ${pal.text} !important;`,
  "  box-sizing: border-box !important;",
  "  height: 100% !important;",
  "  padding: 0 !important;",
  "  display: flex !important;",
  "  flex-direction: column !important;",
  "  justify-content: flex-end !important;",
  "  overflow: hidden !important;",
  "}",
  // the same arrangement as the other blocks: icon in the top left corner, name top right with the value under it
  "ha-card .header { position: absolute !important; top: 0; left: 0; right: 0; height: 0; padding: 0 !important; }",
  `ha-card .icon { position: absolute !important; top: ${vh(f.pad)}; left: ${vh(f.pad)}; padding: 0 !important; color: ${pal.text} !important; }`,
  `ha-card .icon ha-icon { --mdc-icon-size: ${vh(f.icon)}; color: ${pal.text} !important; }`,
  `ha-card .name { position: absolute !important; top: ${vh(f.pad)}; right: ${vh(f.pad)}; width: auto !important; max-width: 60% !important; font-size: ${vh(f.name)} !important; font-weight: 400 !important; line-height: 1.2 !important; opacity: 1 !important; color: ${pal.text} !important; }`,
  `ha-card .name span, ha-card .name .ellipsis { font-weight: 400 !important; opacity: 1 !important; color: ${pal.text} !important; }`,
  `ha-card .states { position: absolute !important; top: ${vh(f.pad + 1.2 * f.name)}; right: ${vh(f.pad)}; padding: 0 !important; justify-content: flex-end !important; }`, // under the name
  `ha-card .state__value, ha-card .state__uom { font-size: ${vh(f.read)} !important; font-weight: 400 !important; opacity: 1 !important; color: ${pal.text} !important; }`,
  // the unit sits on the baseline of the digits (the card puts it at the bottom of the line, which makes a wide unit such as % look low)
  "ha-card .state { align-items: baseline !important; }",
  "ha-card .state__uom { align-self: baseline !important; vertical-align: baseline !important; margin-left: 0.5vh !important; }",
  "ha-card .graph { padding: 0 !important; }",
  // unavailable: a faded icon and the word, no line of old values, and no touches (card-mod evaluates the template)
  `{% if is_state('${entity}', 'unavailable') %}`,
  "ha-card { pointer-events: none !important; }",
  "ha-card .icon { opacity: 0.4 !important; }",
  "ha-card .graph { visibility: hidden !important; }",
  "ha-card .state__uom { display: none !important; }",
  "ha-card .state__value { font-size: 0 !important; }",
  `ha-card .state__value::after { content: 'Unavailable'; font-size: ${vh(f.read)}; }`,
  "{% endif %}",
  "",
].join("\n");

// The graph line: the palette's dark ink colour lightened, a cool tone that stands apart from the warm accents and text.
const graphLineColor = (pal) => {
  if (pal.light) return pal.mark;
  const ink = hexRgb(pal.ink) || [1, 35, 39];
  return rgbHex(ink.map((v) => v + (255 - v) * 0.6));
};

function graphBlock(entity, name, rows, pal, icon, device) {
  const f = formOf(device);
  const card = {
    type: "custom:mini-graph-card",
    entities: [{ entity }],
    hours_to_show: 24,
    points_per_hour: 2,
    height: Math.round(((rows * rowHeight(f) + (rows - 1) * f.gap) / 100) * (DEVICES[device]?.viewH || 602) * f.graph), // px: a share of the card
    line_width: 3,
    line_color: graphLineColor(pal),
    smoothing: true,
    animate: false,
    show: { icon: true, name: true, state: true, graph: "line", fill: "fade", points: false, legend: false, labels: false, extrema: false },
    card_mod: { style: graphBlockCss(rows, pal, f, entity) },
  };
  if (name) card.name = name;
  if (icon) card.icon = icon;
  return card;
}

// A media player in the block layout. In a double wide slot (a quadrant of its own) it is Bubble Card's full media player (cover art as the
// background, the track's title and artist, play/pause and power buttons along the bottom); where it shares a quadrant it only shows the name
// and play/pause. Holding it opens the player's details.
const WIDE_BLOCKS = new WeakSet(); // blocks that fill a quadrant of their own (like the weather block and graphs)
// The cover art behind the tile's text. In a dark scheme it is darkened; in both it is only as strong (at most half, as Bubble Card has it)
// as the text can take on a white or a black cover (4.5:1).
export const coverArt = (pal) => {
  const top = pal.light ? 255 : 128, panel = panelBg(pal).match(/\d+/g).slice(0, 3).map(Number), text = hexRgb(pal.text);
  const reads = (a) => [0, top].every((c) => contrastRatio(panel.map((v) => v + (c - v) * a), text) >= 4.5);
  let opacity = 0.5;
  while (opacity > 0.05 && !reads(opacity)) opacity = Math.round((opacity - 0.05) * 100) / 100;
  return { opacity, brightness: pal.light ? 1 : 0.5 };
};
const mediaTitleCss = (pal, f) => {
  const small = f === FORMS.small, art = coverArt(pal), playing = '.bubble-name-container[style*="none"]'; // Bubble hides the name while it shows a title
  return [
    // beside the icon: the name and state, and under them the title and artist while there are any. A small tile has room for two lines: the title and the state
    ".bubble-content-container { display: grid !important; grid-template-columns: auto minmax(0, 1fr) !important; }",
    ".bubble-main-icon-container { grid-area: 1 / 1 / 3 / 2; }",
    `.bubble-media-info-container { grid-column: 2; margin: 0 ${vh(f.pad)} 0 ${vh(f.inner)} !important; gap: 0 !important; justify-content: flex-start !important; text-align: right !important; }`,
    `.bubble-title, .bubble-artist { width: 100%; margin: 0 !important; justify-content: flex-end !important; ${tileText(f.read, pal)} }`,
    ".bubble-title { font-weight: 600 !important; }",
    ...(small ? [".bubble-artist { display: none !important; }", `${playing} .bubble-name { display: none !important; }`, `${playing} { grid-row: 2; margin-top: 0 !important; }`, `.bubble-media-info-container { grid-row: 1; margin-top: ${vh(f.pad)} !important; }`] : []),
    `.bubble-cover-background { opacity: ${art.opacity} !important; filter: blur(50px) brightness(${art.brightness}) !important; }`,
  ];
};
const mediaStyles = (pal, f, wide) => [
  `ha-card { --bubble-border-radius: ${BLOCK_RADIUS}; --bubble-media-player-border-radius: ${BLOCK_RADIUS}; --bubble-icon-color: ${pal.text}; --bubble-media-player-buttons-border-radius: ${PILL}; --bubble-main-buttons-background-color: transparent; --bubble-media-player-play-pause-icon-color: ${pal.text}; }`,
  `ha-card, .bubble-container, .bubble-media-player-container, .bubble-background { border-radius: ${BLOCK_RADIUS} !important; overflow: hidden; }`,
  // the panel, like the other blocks (the container carries the colour; the blurred cover art, when there is one, is drawn by the background layer on top of it)
  surfaceCss("none", BLOCK_RADIUS),
  surfaceCss(panelBg(pal), BLOCK_RADIUS, ".bubble-media-player-container"),
  `.bubble-background { background-color: transparent !important; }`,
  // the icon in the top left corner without its circle, the name and state in the top right, like the other blocks
  ".bubble-media-player.bubble-wrapper { align-items: flex-start !important; }",
  ".bubble-content-container { align-items: flex-start !important; margin: 0 !important; }", // Bubble centres the icon on the name and state
  ...tileIconCss(f, pal, ".bubble-main-icon-container", ".bubble-main-icon"),
  `.bubble-name-container { flex: 1 !important; min-width: 0 !important; margin: ${vh(f.pad)} ${vh(f.pad)} 0 ${vh(f.inner)} !important; text-align: right !important; display: block !important; }`,
  `.bubble-name { display: block !important; ${tileText(wide ? f.name : f.read, pal)} }`,
  `.bubble-state { display: block !important; ${tileText(f.read, pal)} }`,
  // the block always shows its name and state (Bubble swaps them for the track's title and artist). Only a wide one has room for those too
  ...(wide ? [] : [".bubble-media-info-container, .bubble-title, .bubble-artist { display: none !important; }"]),
  ".bubble-name-container, .bubble-name, .bubble-state { display: block !important; visibility: visible !important; opacity: 1 !important; }",
  ...(wide ? mediaTitleCss(pal, f) : []),
  // the buttons along the bottom: round, with the palette's accent colour on play / pause
  `.bubble-buttons-container { padding: 0 ${vh(f.pad)} ${vh(f.pad)} !important; gap: ${vh(f.inner)} !important; }`,
  `.bubble-media-button { height: ${vh(f.touch)} !important; border-radius: ${PILL} !important; background: ${rgbaOf(pal.accent, 0.3)} !important; }`,
  `.bubble-play-pause-button { background: ${solidBg(pal, pal.accent, 3)} !important; }`,
  `.bubble-media-button-icon { --mdc-icon-size: ${vh(f.mediaIcon)} !important; color: ${pal.text} !important; }`,
  // a pressed button lights up on its own, not the whole tile
  ...pressedCss(".bubble-media-player-container", pal.text, ".bubble-media-player-container:active:not(:has(.bubble-media-button:active))"),
  ".bubble-media-button { overflow: hidden !important; }", // Bubble positions them itself (the mute button floats over the icon)
  ...pressedCss(".bubble-media-button", pal.text),
  unavailableCss,
  "",
].join("\n");
function mediaBlock(b, rows, pal, f, wide) {
  const e = b.entity;
  const card = {
    type: "custom:bubble-card",
    card_type: "media-player",
    entity: e,
    rows,
    cover_background: wide,
    main_buttons_position: "bottom",
    main_buttons_full_width: true,
    // wide: play/pause and power; compact: play/pause only
    hide: wide
      ? { next_button: true, previous_button: true, power_button: false, play_pause_button: false }
      : { next_button: true, previous_button: true, power_button: true, play_pause_button: false, volume_button: true },
    state_content: "state",
    grid_options: { columns: 12 },
    hold_action: { action: "more-info" },
    sub_button: { main: [unavailableCover(e)] },
    styles: mediaStyles(pal, f, wide),
  };
  if (b.name) card.name = b.name;
  if (b.icon) card.icon = b.icon;
  if (wide) WIDE_BLOCKS.add(card);
  return card;
}

function weatherBlock(entity, rows, pal, f) {
  return { type: "weather-forecast", entity, forecast_type: "daily", card_mod: { style: weatherBlockCss(rows, pal, f) } };
}

const ksCameraName = (hass, id) => (/\bShow (.+)$/i.exec(hass?.states?.[id]?.attributes?.friendly_name || "") || [])[1] || "";
const KS_ICONS = { calendar: "mdi:calendar", cameras: "mdi:cctv", timers: "mdi:timer-outline", alarms: "mdi:alarm", now_playing: "mdi:music", music_library: "mdi:music-box-multiple", apps: "mdi:apps" };

// A card set to a Kiosk Satellite view is a button for that view: it has no entity, so no slider or toggle, and a tap anywhere opens the view.
// (A card with an entity keeps the card type its entity decides, see tileFor.)
function viewButton(b, hass, pal, { rows = QUADRANT_ROWS, narrow = false, device = "" } = {}) {
  const tap = b.tap_override;
  const viewName = ksCameraName(hass, b.shortcut_view);
  return {
    type: "custom:bubble-card",
    card_type: "button",
    button_type: "name",
    card_layout: "large",
    rows,
    name: b.name || (b.shortcut === "cameras" && viewName) || KS_SHORTCUTS[b.shortcut] || "",
    icon: b.icon || KS_ICONS[b.shortcut] || "mdi:gesture-tap",
    show_name: true,
    tap_action: tap,
    button_action: { tap_action: tap },
    hold_action: { action: "none" },
    styles: tileStyles(pal, formOf(device), narrow),
  };
}

export function quickTileFor(b, hass, pal = DEFAULT_PALETTE, opts = {}) {
  return b.tap_override ? viewButton(b, hass, pal, opts) : tileFor(b, hass, pal, opts);
}

function tileFor(b, hass, pal = DEFAULT_PALETTE, { rows = QUADRANT_ROWS, narrow = false, device = "", layout = "" } = {}) {
  const f = formOf(device);
  const e = b.entity;
  const domain = e.split(".")[0];
  const attrs = hass?.states?.[e]?.attributes || {};
  const feat = Number(attrs.supported_features) || 0;
  const more = { action: "more-info" };
  const tile = { type: "custom:bubble-card", entity: e, card_layout: "large", rows, hold_action: more, sub_button: { main: [unavailableCover(e)] }, styles: tileStyles(pal, f, narrow) };
  if (b.name) tile.name = b.name;
  if (b.icon) tile.icon = b.icon;
  // every tile says its state in words; without a slider to show it, "on" also fills the panel
  const button = (button_type, tap, extra) => ({ ...tile, card_type: "button", button_type, show_name: true, show_state: true, tap_action: tap, ...(button_type === "slider" ? {} : { styles: tile.styles + onCss(pal) }), ...extra });
  const toggle = { action: "toggle" };
  const run = (service) => ({ action: "perform-action", perform_action: service, target: { entity_id: e } });

  // a tap anywhere on the tile runs it, not only on the icon
  const runTile = (service) => button("state", run(service), { button_action: { tap_action: run(service), hold_action: more }, styles: tile.styles + runCss });

  if (domain === "weather") return weatherBlock(e, rows, pal, f);
  if (displayOf(b, device, layout) === "graph") return graphBlock(e, b.name, rows, pal, b.icon, device);
  // a dimmable light: drag to dim, and a tap anywhere on the card (not only the icon) switches it on and off
  if (domain === "light") return isDimmable(e, hass) ? button("slider", toggle, { button_action: { tap_action: toggle } }) : button("switch", toggle);
  if (domain === "fan") return button(attrs.percentage !== undefined || feat & 1 ? "slider" : "switch", toggle);
  if (domain === "cover") return button(feat & 4 ? "slider" : "state", toggle);
  if (domain === "input_number" || domain === "number") return button("slider", more, { button_action: { tap_action: more } });
  // the full player in a quadrant of its own (b.media "wide", the default) or play/pause only (b.media "compact", or a narrow card)
  if (domain === "media_player") return mediaBlock(b, rows, pal, f, !narrow && b.media !== "compact");
  // thermostat (electric blanket, heater ...): drag to set the temperature, tap the card to switch it on and off, tap the icon
  // (or hold) for the full dialog
  if (domain === "climate") return button("slider", more, { button_action: { tap_action: toggle }, styles: tile.styles + climateFillStyle(pal), show_attribute: true, attribute: "temperature" });
  if (domain === "scene") return runTile("scene.turn_on");
  if (domain === "script") return runTile("script.turn_on");
  if (domain === "button") return runTile("button.press");
  if (domain === "input_button") return runTile("input_button.press");
  if (TOGGLE_DOMAINS.includes(domain)) return button("switch", toggle);
  // a sensor shown as its current value: the value large on the tile
  if (domain === "sensor") return button("state", more, { styles: tile.styles + valueTileCss(f, narrow) });
  return button("state", more);
}

// The cards to show: the configured ones that are filled in, at most `count`, each with its view action when it opens a Kiosk Satellite view.
function quickButtons(cfg, count, hass) {
  const list = (cfg.pages.home.quick_buttons || []).map((b) => ({ ...b }));
  // the first button is the lights; it defaults to the navbar light entity
  if (list.length === 0 || (!list[0].entity && !hasShortcut(cfg, list[0]))) {
    const light = cfg.navbar.light_entity;
    if (light) list[0] = { entity: light, name: (list[0] && list[0].name) || "Lights", icon: (list[0] && list[0].icon) || "" };
  }
  return list
    .map((b) => ({ ...b, tap_override: ksShortcutAction(cfg, hass, b) })) // a view card: its button action (an entity set on it is ignored)
    .filter((b) => b.entity || b.tap_override)
    .slice(0, count);
}

function quickButtonList(cfg, hass, buttons, tileOpts) {
  return buttons.map((b) => quickTileFor(b, hass, cfg.palette, tileOpts));
}

function homePanel(cfg, base, missing, grid, { path = PAGE_META.home.path, title = "Home" } = {}) {
  const stack = [grid, buildNavbar(cfg, base)];
  if (missing.length) stack.unshift(missingCard(missing));
  const view = { type: "panel", path, title, cards: [{ type: "vertical-stack", cards: stack }] };
  const bg = backgroundFor(cfg);
  if (bg) view.background = bg;
  return view;
}

/* ---- Home with cards: a grid of four quadrants (2 columns x 2 rows) ----
     top left:  the time and date, centred in the quadrant
     the other quadrants hold one or two cards each (reading order: top right, bottom left, bottom right;
     with four cards the bottom right holds two)
     with only one or two cards they all go in the right column and the time and date are centred vertically
     in the left column.
   Bubble Card tiles are `rows` x --row-height tall (plus the row gaps), so every height is set through rows:
   a quadrant is 4 rows, and 8 rows with their 7 gaps fill the screen between the top and bottom edge. */
const QUADRANT_ROWS = 4;
const rowHeight = (f) => scaleN((100 - 2 * f.edge - 7 * f.gap) / 8); // vh
const gapsCss = (f) => `  --grid-card-gap: ${vh(f.gap)};\n  --stack-card-gap: ${vh(f.gap)};`;
// Grid cards have no ha-card, so spacing goes on :host.
const homeGridCss = (f, noNavbar) => [
  ":host {",
  "  display: block;",
  "  box-sizing: border-box;",
  "  height: calc(100vh - 8px) !important;",
  "  min-height: calc(100vh - 8px) !important;",
  `  --row-height: ${vh(rowHeight(f))};`,
  `  --row-gap: ${vh(f.gap)};`,
  gapsCss(f),
  `  padding: ${pagePadding(f, noNavbar)} !important;`,
  "}",
  "#root { align-items: center !important; } /* centre the clock against the cards */",
  "",
].join("\n");

function homeBlocksView(cfg, base, missing, hass, count) {
  const f = formOf(cfg.device);
  const gap = { style: `:host {\n${gapsCss(f)}\n}\n` };
  // The weather block always comes with the quick controls: it is the second block (after the first control), unless the
  // user already added a weather entity as a control. It replaces the weather chip under the time.
  // (no weather entity chosen: the first one Home Assistant has)
  const weatherEntity = cfg.pages.home.weather || Object.keys(hass?.states || {}).find((e) => e.startsWith("weather.")) || "";
  // the screen only has room for f.maxBlocks cards in all, the weather card included
  const limit = Math.min(count, Math.max(1, f.maxBlocks - (weatherEntity ? 1 : 0)));
  const asked = quickButtons(cfg, limit, hass);
  const isWeatherCard = (b) => !b.tap_override && (b.entity || "").startsWith("weather.");
  const addWeather = !!weatherEntity && !(cfg.pages.home.quick_buttons || []).some((b) => (b.entity || "").startsWith("weather."));
  // There are three quadrants besides the time. The weather block and a graph each need one of their own; other cards share one
  // quadrant two at a time. When that cannot hold every card, the last graphs are shown as their value instead, so no card is dropped.
  const isGraph = (b) => !b.tap_override && displayOf(b, cfg.device, cfg.pages.home.layout) === "graph" && !isWeatherCard(b);
  const isMedia = (b) => !b.tap_override && (b.entity || "").startsWith("media_player.");
  const isWideKind = (b) => isGraph(b) || isMedia(b); // these want a quadrant of their own
  const wideCards = (addWeather ? 1 : 0) + asked.filter(isWeatherCard).length;
  const others = asked.length - asked.filter(isWeatherCard).length;
  let graphRoom = asked.filter(isWideKind).length;
  while (graphRoom > 0 && wideCards + graphRoom + Math.ceil((others - graphRoom) / 2) > 3) graphRoom--;
  let graphsSeen = 0;
  // the ones that do not fit: a graph is shown as its value, a media player as play/pause only
  const buttons = asked.map((b) => (isWideKind(b) && ++graphsSeen > graphRoom ? (isMedia(b) ? { ...b, media: "compact" } : { ...b, display: "value" }) : b));
  const n = buttons.length + (addWeather ? 1 : 0);
  const rows = QUADRANT_ROWS;
  const tiles = quickButtonList(cfg, hass, buttons, { rows, device: cfg.device, layout: cfg.pages.home.layout });
  // two blocks sharing a quadrant are narrow: the name goes to the bottom left, on up to two lines
  const narrowTiles = quickButtonList(cfg, hass, buttons, { rows, narrow: true, device: cfg.device, layout: cfg.pages.home.layout });
  const narrowOf = new Map(tiles.map((t, i) => [t, narrowTiles[i]]));
  const blocks = addWeather ? [...tiles.slice(0, 1), weatherBlock(weatherEntity, rows, cfg.palette, f), ...tiles.slice(1)] : tiles;
  const hasWeather = blocks.some((t) => t.type === "weather-forecast");
  const clockCfg = hasWeather ? { ...cfg, pages: { ...cfg.pages, home: { ...cfg.pages.home, weather: "" } } } : cfg;
  const clockCards = homeClockStack(clockCfg, hass, { beside: true });
  const clock = { type: "vertical-stack", cards: clockCards, card_mod: { style: ":host { --stack-card-gap: 8px; }\n" } };
  const pair = (list) => (list.length > 1 ? { type: "grid", columns: 2, square: false, cards: list.map((t) => narrowOf.get(t) || t), card_mod: gap } : list[0]);

  // The outer grid centres every cell vertically (#root align-items), so the clock is centred in its quadrant, or
  // against the whole right column when that holds one or two tall buttons.
  let cells;
  if (n <= 2) {
    cells = [clock, { type: "vertical-stack", cards: blocks, card_mod: gap }];
  } else {
    // reading order: top right, bottom left, bottom right; one or two blocks in each quadrant
    // Weather and graph blocks are double wide, so each has a quadrant to itself: the weather block at the bottom left (under
    // the time), graphs at the top right and then the bottom right. The controls share the quadrants that are left.
    const isWide = (t) => t.type === "weather-forecast" || t.type === "custom:mini-graph-card" || WIDE_BLOCKS.has(t);
    const wide = [...blocks.filter((t) => t.type === "weather-forecast"), ...blocks.filter((t) => t.type === "custom:mini-graph-card"), ...blocks.filter((t) => WIDE_BLOCKS.has(t))].slice(0, 3);
    if (wide.length) {
      const others = blocks.filter((t) => !isWide(t));
      const quad = [null, null, null]; // top right, bottom left, bottom right
      [1, 0, 2].slice(0, wide.length).forEach((slot, k) => { quad[slot] = wide[k]; });
      const free = [0, 1, 2].filter((slot) => !quad[slot]);
      let at = 0;
      free.forEach((slot, k) => {
        const size = Math.min(2, Math.floor(others.length / free.length) + (k >= free.length - (others.length % free.length) ? 1 : 0));
        quad[slot] = size ? pair(others.slice(at, at + size)) : { type: "custom:mushroom-empty-card" };
        at += size;
      });
      cells = [clock, ...quad];
    } else {
      const plan = { 3: [1, 1, 1], 4: [1, 1, 2], 5: [1, 2, 2] }[n] || [2, 2, 2];
      const quad = [];
      let at = 0;
      for (const k of plan) {
        quad.push(pair(blocks.slice(at, at + k)));
        at += k;
      }
      cells = [clock, ...quad];
    }
  }
  const grid = { type: "grid", columns: 2, square: false, cards: cells, card_mod: { style: homeGridCss(f, cfg.navbar.hide) } };
  return homePanel(cfg, base, missing, grid);
}

// The Lights page: the same tiles and grid as Home. One or two lights fill the height, three or four take a quadrant each, and five or six
// (a tablet only) go three to a row as narrow tiles.
function lightsView(cfg, base, hass) {
  const lights = pageLights(cfg);
  const n = lights.length;
  const opts = { rows: n <= 2 ? 2 * QUADRANT_ROWS : QUADRANT_ROWS, narrow: n > 4, device: cfg.device };
  const grid = {
    type: "grid",
    columns: n > 4 ? 3 : Math.min(n, 2),
    square: false,
    cards: lights.map((b) => tileFor(b, hass, cfg.palette, opts)),
    card_mod: { style: homeGridCss(formOf(cfg.device), cfg.navbar.hide) },
  };
  return homePanel(cfg, base, [], grid, { path: LIGHTS_PATH, title: "Lights" });
}

function homeView(cfg, base, missing, hass) {
  if (CARD_COUNTS[cfg.pages.home.layout]) return homeBlocksView(cfg, base, missing, hass, CARD_COUNTS[cfg.pages.home.layout]);
  const clockStack = homeClockStack(cfg, hass);
  const firstGrid = [{ type: "vertical-stack", cards: clockStack }];
  if (missing.length) firstGrid.unshift(missingCard(missing));

  const view = {
    type: "sections",
    path: PAGE_META.home.path,
    title: "Home",
    max_columns: 1,
    dense_section_placement: true,
    top_margin: false,
    cards: [],
    badges: [],
    sections: [
      { type: "grid", cards: firstGrid },
      { type: "grid", cards: [buildNavbar(cfg, base)] },
    ],
  };
  const bg = backgroundFor(cfg);
  if (bg) view.background = bg;
  return view;
}

function missingCard(missing) {
  const seen = new Set();
  const lines = missing.filter((m) => !seen.has(m.name) && seen.add(m.name)).map((m) => {
    const wrong = m.wrong && typeof customElements !== "undefined" && customElements.get(m.element) ? ` (${m.wrong})` : "";
    return `- [${m.name}](${marketplaceLink(m.repo)})${wrong}`;
  });
  return {
    type: "markdown",
    content:
      "**Shared display is missing required cards.** Open each one in your Marketplace (HACS), download it, then reload:\n\n" +
      lines.join("\n"),
  };
}

function babyView(cfg, base) {
  return {
    type: "panel",
    path: PAGE_META.baby.path,
    title: "Baby-Monitor",
    cards: [
      {
        type: "vertical-stack",
        cards: [
          {
            type: "custom:advanced-camera-card",
            card_mod: { style: ":host { margin-bottom: -8px; }\n" }, // cancels the 8px stack gap, which would otherwise make the page scroll
            cameras: [{ camera_entity: cfg.pages.baby.camera, live_provider: "auto", dimensions: { layout: { fit: "cover", zoom: 1 } } }],
            profiles: ["casting"],
            view: { default: "live" },
            live: {
              preload: true,
              draggable: true,
              zoomable: true,
              lazy_load: false,
              auto_play: ["visible", "selected"],
              auto_unmute: ["selected", "visible"],
              transition_effect: "none",
              show_image_during_load: false,
              auto_pause: ["hidden"],
            },
            status_bar: { style: "none" },
            dimensions: { aspect_ratio_mode: "static", aspect_ratio: DEVICES[cfg.device].aspect }, // match the screen, so the video fills it
            menu: {
              buttons: {
                mute: { alignment: "opposing", permanent: true },
                recordings: { enabled: false },
                image: { enabled: false },
                expand: { enabled: false },
                play: { enabled: false },
                ptz_home: { enabled: false },
                ptz_controls: { enabled: false },
                screenshot: { enabled: false },
                iris: { enabled: false, permanent: false, priority: 0 },
                cameras: { priority: 0, permanent: false, enabled: false },
                substreams: { priority: 0 },
                camera_ui: { priority: 0 },
              },
              style: "hidden",
              position: "bottom",
              alignment: "left",
            },
          },
          buildNavbar(cfg, base, { autoPadding: false }),
        ],
      },
    ],
  };
}

const camerasGrid = (cfg) => !isSmall(cfg.device) && cfg.pages.cameras.layout === "grid";

function camerasView(cfg, base) {
  const off = { enabled: false };
  const grid = camerasGrid(cfg);
  return {
    type: "panel",
    path: PAGE_META.cameras.path,
    title: "Cameras",
    cards: [
      {
        type: "vertical-stack",
        cards: [
          {
            type: "custom:advanced-camera-card",
            card_mod: { style: ":host { margin-bottom: -8px; }\n" }, // cancels the 8px stack gap, which would otherwise make the page scroll
            cameras: cfg.pages.cameras.cameras
              .filter((c) => c.entity)
              .map((c) => ({ camera_entity: c.entity, ...(c.title ? { title: c.title } : {}), dimensions: { layout: { fit: "cover" } } })),
            view: { default: "live" },
            dimensions: { aspect_ratio_mode: "static", aspect_ratio: DEVICES[cfg.device].aspect },
            menu: {
              style: "overlay",
              buttons: {
                iris: off,
                cameras: { enabled: !grid },
                substreams: off,
                live: off,
                clips: off,
                snapshots: off,
                folders: off,
                download: off,
                camera_ui: off,
                fullscreen: off,
                timeline: off,
                media_player: off,
                display_mode: off,
              },
            },
            status_bar: {
              items: { resolution: off, technology: off, engine: off, title: { priority: 19 } },
              style: "none",
            },
            live: {
              zoomable: true,
              auto_play: ["visible", "selected"],
              auto_mute: ["hidden"],
              auto_unmute: ["visible"],
              transition_effect: "slide",
              ...(grid ? { display: { mode: "grid", grid_columns: 2 } } : {}),
            },
            media_viewer: { auto_play: [] },
          },
          buildNavbar(cfg, base, { autoPadding: false }),
        ],
      },
    ],
  };
}

/* ---- Climate: a pop-up opened from the navbar ---- */

// Bubble Card pop-up (#climate) with the temperature, mode and fan controls. It is added to every page, so the
// navbar's Climate button opens it on top of whatever page you are on.
const CLIMATE_HASH = "#climate";

const CLIMATE_MODES = ["heat_cool", "heat", "cool", "fan_only", "off"];

// The pop-up's own colours: an opaque panel (it lies over the whole page), and the buttons and tints on it, all readable with the text colour.
// `seen` is for what is drawn in a colour (the dial, the selected mode): moved towards the text colour until it stands out (3:1).
export function climateColors(pal) {
  const panel = rgbHex(pal.light ? lightenFor(pal.track, pal.text) : darkenFor(pal.track, pal.text, 0.65));
  const seen = (hex) => {
    let k = 0;
    while (k < 1 && contrastRatio(hexRgb(mixHex(hex, pal.text, k)), hexRgb(panel)) < 3) k += 0.05;
    return mixHex(hex, pal.text, Math.min(1, k));
  };
  const { heat, cool } = climateTints(pal);
  return {
    panel,
    button: solidBg(pal, pal.light ? mixHex(pal.track, pal.accent, 0.25) : pal.track),
    fill: { heat: solidBg(pal, heat), cool: solidBg(pal, cool) },
    draw: { heat: seen(heat), cool: seen(cool), other: seen(pal.accent2), on: seen(pal.accent) },
  };
}

const POPUP_TOP = 3; // vh above a pop-up
const POPUP_FREE = 56, POPUP_GAP = 8; // px that Bubble Card itself keeps free above a pop-up, and below its header

// An on-screen keyboard can make the page lower, and every size in vh with it. Sizes written like this keep to the height the page had before,
// for as long as the Music card says so (see _keyboard).
const lockable = (css) => css.replace(/(-?\d*\.?\d+)vh\b/g, "calc($1 * var(--shared-display-vh, 1vh))");

// A pop-up: panel, header and close button around the cards. Bubble Card keeps these styles away from the cards inside the pop-up,
// but the variables reach them.
function popupCard(f, pal, c, { hash, entity, name, icon, width, top = vh(POPUP_TOP), cards, size = (css) => css }) {
  const touch = vh(f.touch), pad = vh(f.pad);
  const styles = [
    `.bubble-pop-up { ${inkVars(pal)} --bubble-pop-up-border-radius: ${BLOCK_RADIUS}; --bubble-pop-up-main-background-color: ${c.panel}; --bubble-pop-up-header-overlap: 0px; --bubble-pop-up-bottom-padding: 0px !important; box-shadow: none !important; }`,
    `.bubble-pop-up-background${OWN} { background: ${c.panel} !important; border: none !important; }`,
    `.bubble-header-container { padding: ${pad} !important; min-height: 0 !important; align-items: center !important; }`,
    `.bubble-header { margin: 0 ${vh(f.inner)} 0 0 !important; }`,
    `.bubble-header .bubble-button-container${OWN} { height: ${touch} !important; background: ${c.button} !important; border: none !important; border-radius: ${PILL} !important; box-shadow: none !important; }`,
    `.bubble-header .bubble-background { background: transparent !important; }`,
    `.bubble-header .bubble-icon-container { margin: 0 !important; width: ${touch} !important; height: ${touch} !important; min-width: ${touch} !important; background: transparent !important; }`,
    `.bubble-header .bubble-icon { --mdc-icon-size: ${vh(f.mediaIcon)} !important; color: ${pal.text} !important; opacity: 1 !important; }`,
    `.bubble-header .bubble-name { ${tileText(f.read, pal)} }`,
    `.bubble-header-action-button${OWN} { width: ${touch} !important; height: ${touch} !important; background: ${c.button} !important; border: none !important; border-radius: ${PILL} !important; }`,
    `.bubble-header-action-icon svg { width: ${vh(f.mediaIcon)} !important; height: ${vh(f.mediaIcon)} !important; }`,
    `.bubble-header-action-icon { color: ${pal.text} !important; }`,
    ...pressedCss(".bubble-header-action-button", pal.text),
    `.bubble-pop-up-container { padding: 0 ${pad} ${pad} !important; }`,
    "",
  ].join("\n");
  // a standalone Bubble Card pop-up (Bubble Card 3.2+): its cards live inside it, no vertical-stack needed
  return { type: "custom:bubble-card", card_type: "pop-up", hash, ...(entity ? { entity } : { button_type: "name" }), name, icon, close_by_clicking_outside: true, popup_mode: "fit-content", bg_color: c.panel, bg_opacity: 100, bg_blur: 0, width_desktop: size(vh(width)), margin_top_desktop: size(top), styles: size(styles), cards };
}

function climatePopup(cfg, hass) {
  const f = formOf(cfg.device), pal = cfg.palette || DEFAULT_PALETTE, c = climateColors(pal);
  const entity = cfg.pages.climate.entity;
  const attrs = hass?.states?.[entity]?.attributes || {};
  const card = isSmall(cfg.device) ? climateCardSmall(f, pal, c, entity, attrs) : climateCardLarge(f, pal, c, entity, attrs);
  return popupCard(f, pal, c, { hash: CLIMATE_HASH, entity, name: attrs.friendly_name || "Climate", icon: "mdi:fan", width: f.climate.width, cards: [card] });
}

// Tablet: Home Assistant's own thermostat card (temperature dial, fan dropdown and mode buttons).
function climateCardLarge(f, pal, c, entity, attrs) {
  const modes = CLIMATE_MODES.filter((m) => !attrs.hvac_modes || attrs.hvac_modes.includes(m));
  const features = [];
  features.push({ type: "climate-fan-modes", style: "dropdown", ...(attrs.fan_modes ? { fan_modes: attrs.fan_modes } : {}) });
  features.push({ type: "climate-hvac-modes", style: "icons", hvac_modes: modes });
  const touch = vh(f.touch), icon = vh(f.mediaIcon);
  const { heat, cool, other, on } = c.draw;
  // Home Assistant picks the colour of the dial and of the selected mode from these variables
  const states = { heat, cool, fan_only: other, dry: other, auto: on, heat_cool: on, active: on, off: pal.text, inactive: pal.text };
  const vars = [
    ...Object.entries(states).map(([s, color]) => `--state-climate-${s}-color: ${color}`),
    `--state-inactive-color: ${pal.text}`, `--state-unavailable-color: ${pal.text}`, `--disabled-color: ${pal.text}`, `--clear-background-color: ${c.panel}`,
    ...["s", "m", "l"].map((size) => `--ha-font-size-${size}: ${vh(f.read)}`),
    `--primary-color: ${pal.text}`, `--ha-color-fill-primary-quiet-resting: ${c.button}`, `--ha-color-fill-primary-quiet-hover: ${c.button}`,
  ];
  return {
    type: "thermostat", entity, features, name: { type: "device" },
    grid_options: { columns: 12, rows: "auto" }, // as high as its content, not a number of 56px rows
    card_mod: {
      style: {
        ".": [
          surfaceCss("transparent", BLOCK_RADIUS),
          `ha-card${OWN} { ${inkVars(pal)} ${vars.map((v) => `${v} !important;`).join(" ")} }`,
          "ha-card p.title, ha-card > ha-icon-button { display: none !important; } /* no title or menu: the pop-up header already names it */",
          `ha-card div.container { width: ${vh(f.climate.dial)} !important; flex: none !important; margin: 0 auto !important; }`,
          "ha-card div.container > * { width: 100% !important; box-sizing: border-box !important; }",
          `hui-card-features { padding: 0 !important; --ha-card-feature-gap: ${vh(f.inner)} !important; --feature-height: ${touch} !important; --feature-border-radius: ${PILL} !important; }`,
          "",
        ].join("\n"),
        // the card hides the +/- buttons when the dial is small; keep them
        "ha-state-control-climate-temperature$": [
          ".buttons { display: flex !important; }",
          `.buttons ha-outlined-icon-button { --ha-icon-button-size: ${touch} !important; --mdc-icon-size: ${icon} !important; color: ${pal.text} !important; }`,
          `.label { color: ${pal.text} !important; }`,
          `.info { --mdc-icon-size: ${vh(f.read)} !important; line-height: 1.2 !important; gap: 0.5vh !important; }`,
          `.info ha-big-number { font-size: ${vh(f.climate.temp)} !important; }`,
          "",
        ].join("\n"),
        "hui-card-features$ hui-card-feature$": {
          "hui-climate-fan-modes-card-feature$": { ".": `ha-control-select-menu { --mdc-icon-size: ${icon} !important; }\n`, "ha-control-select-menu$": `ha-dropdown-item { min-height: ${touch} !important; }\n` },
          // the selected mode: a tint of its colour behind the icon, like the selected navbar button
          "hui-climate-hvac-modes-card-feature$": { ".": `ha-control-select { --mdc-icon-size: ${icon} !important; --control-select-selected-opacity: 0.3 !important; --control-select-background-opacity: 0.1 !important; }\n`, "ha-control-select$": `.option.selected { color: ${pal.text} !important; }\n` },
        },
      },
    },
  };
}

// Small screen: a Bubble Card climate card with four rows, each as high as a button: the name and the state, the temperature with - and +,
// and the mode and fan dropdowns.
function climateCardSmall(f, pal, c, entity, attrs) {
  const select = (name, attribute) => ({ sub_button_type: "select", show_arrow: true, hide_when_parent_unavailable: true, show_background: true, show_icon: false, show_name: false, ...(attribute === "fan_modes" ? { show_state: false, show_attribute: true, attribute: "fan_mode" } : { show_state: true }), name, select_attribute: attribute });
  const group = [select("Mode", "hvac_modes"), ...(attrs.fan_modes ? [select("Fan", "fan_modes")] : [])];
  const touch = vh(f.touch), icon = vh(f.mediaIcon), row = (n) => vh(n * (f.touch + f.inner));
  const button = `height: ${touch} !important; border: none !important; border-radius: ${PILL} !important; box-shadow: none !important; color: ${pal.text} !important;`;
  return {
    type: "custom:bubble-card",
    card_type: "climate",
    entity,
    show_state: true,
    main_buttons_position: "bottom",
    main_buttons_full_width: true,
    // the mode and fan dropdowns: one under the other, each full width, inside this card
    sub_button: { bottom: group.map((b) => ({ name: b.name, buttons_layout: "inline", fill_width: true, group: [b] })) },
    grid_options: { rows: "auto", columns: 12 },
    // Bubble puts the dropdown row above the temperature buttons and side by side; here the temperature buttons come first and
    // the dropdowns follow one under the other
    styles: [
      surfaceCss("transparent", BLOCK_RADIUS),
      `.bubble-climate-container${OWN} { ${inkVars(pal)} --ha-font-size-m: ${vh(f.read)}; --bubble-select-list-width: 60vh; --bubble-select-list-border-radius: ${BLOCK_RADIUS}; --bubble-select-list-background-color: ${c.panel}; --bubble-select-list-item-accent-color: ${c.button}; height: ${vh((group.length + 2) * f.touch + (group.length + 1) * f.inner)} !important; background: transparent !important; border: none !important; border-radius: ${BLOCK_RADIUS} !important; box-shadow: none !important; }`,
      `.bubble-climate { height: 100% !important; }`,
      // unavailable: only the icon is faded, as on the tiles
      `.is-unavailable${OWN} { opacity: 1 !important; }`,
      `.bubble-background { background: transparent !important; }`,
      `.bubble-content-container { height: ${touch} !important; min-height: 0 !important; margin: 0 !important; }`,
      `.bubble-main-icon-container { margin: 0 !important; width: ${touch} !important; height: ${touch} !important; min-width: ${touch} !important; background: transparent !important; }`,
      `.bubble-main-icon { --mdc-icon-size: ${icon} !important; color: ${pal.text} !important; opacity: 1 !important; }`,
      `.is-unavailable .bubble-main-icon { opacity: 0.4 !important; }`,
      `.bubble-name-container { flex-direction: row !important; align-items: center !important; justify-content: space-between !important; gap: ${vh(f.inner)} !important; margin: 0 ${vh(f.inner)} 0 0 !important; line-height: 1.2 !important; }`,
      `.bubble-name, .bubble-state { ${tileText(f.read, pal)} opacity: 1 !important; }`,
      `.bubble-buttons-container { top: ${row(1)} !important; bottom: auto !important; height: ${touch} !important; margin: 0 !important; padding: 0 !important; }`,
      `.bubble-climate-minus-button, .bubble-climate-plus-button, .bubble-climate-temp-display { ${button} background: ${c.button} !important; }`,
      `.bubble-climate-temp-display { font-size: ${vh(f.read)} !important; background: \${state === "heat" ? "${c.fill.heat}" : state === "cool" ? "${c.fill.cool}" : "${c.button}"} !important; }`,
      `.bubble-climate-minus-button-icon, .bubble-climate-plus-button-icon { --mdc-icon-size: ${icon} !important; }`,
      `.bubble-sub-button-bottom-container { top: ${row(2)} !important; bottom: auto !important; height: auto !important; width: 100% !important; margin: 0 !important; }`,
      `.bubble-sub-button-alignment-lane { flex-direction: column !important; align-items: stretch !important; gap: ${vh(f.inner)} !important; }`,
      `.bubble-sub-button-group { width: 100% !important; }`,
      `.bubble-sub-button${OWN} { ${button} background: ${c.button} !important; font-size: ${vh(f.read)} !important; }`,
      `.bubble-dropdown-container { height: ${touch} !important; width: ${icon} !important; }`,
      `.bubble-dropdown-select { height: ${touch} !important; }`,
      `.bubble-dropdown-arrow { width: ${icon} !important; height: ${icon} !important; --mdc-icon-size: ${icon} !important; }`,
      `ha-dropdown-item${OWN} { min-height: ${touch} !important; }`,
      ...pressedCss(".bubble-climate-minus-button", pal.text),
      ...pressedCss(".bubble-climate-plus-button", pal.text),
      "",
    ].join("\n"),
  };
}

// Puts the pop-up next to the navbar card, wherever that is in the view.
// Pop-ups share the navbar's place on the page, without taking any height.
const withPopups = (navbar, popups) => ({ type: "vertical-stack", cards: [navbar, ...popups], card_mod: { style: ":host { --stack-card-gap: 0px; display: block; height: 0; }\n" } });

function attachClimatePopup(node, popup) {
  if (Array.isArray(node)) {
    const i = node.findIndex((c) => c && c.type === "custom:navbar-card");
    if (i >= 0) {
      node[i] = withPopups(node[i], [popup]);
      return true;
    }
    return node.some((n) => attachClimatePopup(n, popup));
  }
  if (node && typeof node === "object") return Object.values(node).some((v) => attachClimatePopup(v, popup));
  return false;
}

/* ---- Weather ---- */

// Based on View Assist's weather view: one full-screen weather-forecast card with a huge
// condition + temperature and a large daily forecast row, all sized in vh/vw. Like the Home page
// the card itself is invisible: the chosen background shows through with just text and icons on
// top. View Assist's own plumbing (satellite entity, status icons, hold actions) is left out so
// it works with or without View Assist.
//
// The selectors target the current Home Assistant forecast card (ha-card.regular.short with
// div.content / div.info / div.forecast / div.forecast-item).
// Layout rules need !important because the card's own ha-card.short rules are more specific.
// Layout (like a smart display's weather screen): condition and place top left, a huge temperature top right, and
// a forecast row along the bottom where each day shows its temperatures above its icon and name.
// The condition ("Partly cloudy") is large, so it shrinks when it gets too long for the room next to the temperature. The size is worked out
// live (card-mod template) from the length of the condition's name, which changes as the weather does. `room` is the width available in vh.
const CONDITION_LENGTHS = { "clear-night": 12, cloudy: 6, exceptional: 11, fog: 3, hail: 4, lightning: 9, "lightning-rainy": 16, partlycloudy: 13, pouring: 7, rainy: 5, snowy: 5, "snowy-rainy": 12, sunny: 5, windy: 5, "windy-variant": 13 };
const conditionFontRule = (entity, room, f) => {
  if (!entity) return "";
  const k = Math.round(room / 0.55); // vh x characters: a character is about 0.55 of the font size wide
  const table = "{" + Object.entries(CONDITION_LENGTHS).map(([c, n]) => `'${c}': ${n}`).join(", ") + "}";
  return `{% set n = ${table}.get(states('${entity}'), 10) %}\nha-card div.info div.state { font-size: {{ [[${f.weather.condition}, ${k} / n] | min, ${f.read}] | max | round(2) }}vh !important; }`;
};
const weatherCss = (f, pal = DEFAULT_PALETTE, { entity = "", room = 0, noNavbar = false } = {}) => [
  clearCardCss(pal),
  "ha-card {",
  "  height: calc(100vh - 8px) !important;",
  "  box-sizing: border-box !important;",
  `  padding: ${pagePadding(f, noNavbar)} !important;`,
  "  display: flex !important;",
  "  flex-direction: column !important;",
  "  justify-content: space-between !important;",
  "}",
  "ha-card div.content { display: block !important; padding: 0 !important; box-sizing: border-box !important; }",
  "ha-card div.icon-image { display: none !important; }",
  "ha-card div.info { display: flex !important; justify-content: space-between !important; align-items: flex-start !important; overflow: visible !important; width: 100% !important; box-sizing: border-box !important; padding: 0 !important; }",
  `ha-card div.info div.state { font-size: ${vh(f.weather.condition)} !important; line-height: 1.25 !important; }`,
  `ha-card div.info div.name { display: block !important; font-size: ${vh(f.name)} !important; opacity: ${pal.light ? 1 : 0.8}; }`,
  "ha-card div.temp-attribute { text-align: left !important; padding: 0 !important; /* the high / low line starts under the first digit */ }",
  `ha-card div.temp-attribute .temp { font-size: ${vh(f.weather.temp)} !important; line-height: 1 !important; padding-bottom: 0 !important; margin-right: 0 !important; }`,
  `ha-card div.temp-attribute .temp span { font-size: ${vh(Math.max(6, f.read))} !important; vertical-align: top !important; line-height: 1.6 !important; ${unitCss(f.weather.temp)} }`,
  `ha-card div.temp-attribute .attribute { font-size: ${vh(f.name)} !important; color: ${pal.text} !important; opacity: ${pal.light ? 1 : 0.75}; }`,
  "ha-card div.forecast { justify-content: space-between !important; padding: 0 !important; align-items: flex-end !important; }",
  "ha-card div.forecast-item { display: flex !important; flex-direction: column !important; align-items: center !important; justify-content: flex-end !important; gap: 0.5vh !important; width: auto !important; }",
  `ha-card div.forecast-item div.temp { order: 1; font-size: ${vh(f.weather.high)} !important; line-height: 1.1 !important; }`,
  `ha-card div.forecast-item div.templow { order: 2; font-size: ${vh(f.weather.low)} !important; opacity: ${pal.light ? 1 : 0.75}; line-height: 1.1 !important; color: ${pal.text} !important; }`,
  "ha-card div.forecast-item div.forecast-image-icon { order: 3; }",
  `ha-card div.forecast-item div.forecast-image-icon svg { width: ${vh(f.weather.icon)} !important; height: ${vh(f.weather.icon)} !important; }`,
  `ha-card div.forecast-item div.forecast-item-label { order: 4; font-size: ${vh(f.name)} !important; line-height: 1.1 !important; }`,
  `ha-card div.forecast-item:nth-child(n+${f.weather.days + 1}) { display: none !important; }`,
  ...(room ? [conditionFontRule(entity, room, f)] : []),
  "",
].join("\n");

// The width (in vh) the condition can use beside the temperature: the screen width less the space the navbar keeps free (100px), the page
// padding, the temperature (up to four digits, a decimal point and the unit: about 2.6 times its font size) and a gap.
function weatherRoom(cfg, dev, f) {
  const [w, h] = String(dev.aspect).split(":").map(Number);
  const side = f.edge + (cfg.navbar.hide ? f.edge : f.gap + 100 * (100 / dev.viewH));
  return Math.max(40, Math.round(100 * (w / h) - side - 2.6 * f.weather.temp - f.gap));
}

function weatherView(cfg, base) {
  const f = formOf(cfg.device);
  const w = cfg.pages.weather;
  const entity = w.entity || cfg.pages.home.weather;

  const card = {
    type: "weather-forecast",
    entity,
    forecast_type: w.forecast === "hourly" ? "hourly" : "daily",
    card_mod: { style: weatherCss(f, cfg.palette, { entity, room: weatherRoom(cfg, DEVICES[cfg.device], f), noNavbar: cfg.navbar.hide }) },
  };

  const view = {
    type: "panel",
    path: PAGE_META.weather.path,
    title: "Weather",
    cards: [{ type: "vertical-stack", cards: [card, buildNavbar(cfg, base)] }],
  };
  const bg = backgroundFor(cfg);
  if (bg) view.background = bg;
  return view;
}

/* ---- Calendar, Timer, Shopping list (all built-in cards) ---- */

// Shared look: an invisible full-screen card so the chosen background shows through (like Home).
// Home Assistant's own rules on ha-card are more specific, hence the !important.
const fullScreenCss = (f, noNavbar) => [
  "ha-card {",
  "  height: calc(100vh - 8px) !important;",
  "  box-sizing: border-box !important;",
  `  padding: ${pagePadding(f, noNavbar)} !important;`,
  "}",
].join("\n");

function fullScreenView(cfg, base, { path, title, card }) {
  const view = {
    type: "panel",
    path,
    title,
    cards: [{ type: "vertical-stack", cards: [card, buildNavbar(cfg, base)] }],
  };
  const bg = backgroundFor(cfg);
  if (bg) view.background = bg;
  return view;
}

// Calendar Card Pro: a list of the next few days with a countdown and progress bar for the current event. The
// card is drawn on an invisible, padded full-screen panel (like the other pages) using the card's own CSS variables.
function calendarView(cfg, base) {
  const c = cfg.pages.calendar;
  const f = formOf(cfg.device);
  const entities = c.entities
    .map((e) => (typeof e === "string" ? { entity: e } : e))
    .filter((e) => e.entity)
    .map((e) => (e.label ? { entity: e.entity, label: e.label } : { entity: e.entity }));
  const card = {
    type: "custom:calendar-card-pro",
    config_version: 5,
    days_to_show: c.days || 14, // as many as fit: the CSS below clips whole days that do not fit the screen
    filter_duplicates: true,
    show_empty_today: true,
    show_countdown: "once_per_day",
    show_progress_bar: true,
    show_location: false,
    show_end_time: false,
    scroll_long_titles: true,
    event_gap: "4px",
    // sizes in vh so the list fills the screen the same way on every display
    background_color: "transparent",
    accent_color: cfg.palette.mark,
    today_indicator_color: cfg.palette.mark,
    progress_bar_color: cfg.palette.mark,
    now_color: cfg.palette.mark,
    event_font_size: vh(f.calendar.event),
    time_font_size: vh(f.read),
    time_icon_size: vh(f.read),
    weekday_font_size: vh(f.read),
    day_font_size: vh(f.calendar.day),
    month_font_size: vh(f.read),
    location_font_size: vh(f.read),
    description_font_size: vh(f.read),
    day_spacing: vh(f.gap),
    event_spacing: "1.2vh",
    vertical_line_width: "3px",
    tap_action: { action: "expand" },
    event_hold_action: { action: "details" },
    entities,
    list: { compact_events_to_show: 4 },
    card_mod: {
      style: [
        clearCardCss(cfg.palette),
        fullScreenCss(f, cfg.navbar.hide),
        "ha-card {",
        "  overflow: hidden !important; /* nothing scrolls */",
        "  justify-content: center !important;",
        "}",
        // The days sit in one column that is exactly as tall as the screen allows and is centred in it. Days that do not
        // fit wrap into a second column to the right, which is clipped, so only whole days that fit are shown.
        "ha-card div.content-container { display: flex !important; flex-flow: column wrap !important; align-content: flex-start !important; justify-content: center !important; height: 100% !important; overflow: hidden !important; }",
        "ha-card div.content-container table.day-table { width: 100% !important; flex: none !important; }",
        // a pressed event lights up on its own. The card's own wash would add a second colour
        "ha-card .event-interactive { position: relative !important; --calendar-card-wash-pressed: transparent !important; }",
        ...pressedCss("ha-card .event-interactive", cfg.palette.text),
        // anywhere else on the page is one touch area too
        `ha-card${OWN} { position: relative !important; }`,
        ...pressedCss(`ha-card${OWN}`, cfg.palette.text, `ha-card${OWN}:active:not(:has(.event-interactive:active))`),
        "",
      ].join("\n"),
    },
  };
  return fullScreenView(cfg, base, { path: PAGE_META.calendar.path, title: "Calendar", card });
}

// Shopping list styled like the tiles: a large pill-shaped add box and rounded rows on translucent palette panels,
// no "Active" heading. Selectors checked against the HA todo-list card (ha-input exposes its parts).
const shoppingCss = (pal, f) => {
  const panel = panelBg(pal);
  return [
    "",
    "ha-card { justify-content: flex-start; }",
    "ha-card .header { display: none !important; /* no \"Active\" heading */ }",
    `ha-card .addRow { margin-bottom: ${vh(f.inner)} !important; padding: 0 !important; }`,
    `ha-card ha-input::part(wa-base) { background: ${panel} !important; border: none !important; border-radius: ${BLOCK_RADIUS} !important; min-height: ${vh(Math.max(11, f.touch))} !important; padding: 0 ${vh(f.pad)} !important; }`,
    "ha-card ha-input::part(wa-base)::after { display: none !important; }",
    `ha-card ha-input::part(wa-base):focus-within { outline: none !important; box-shadow: 0 0 0 0.4vh ${pal.mark} !important; }`,
    `ha-card ha-input::part(wa-input) { font-size: ${vh(f.name)} !important; color: ${pal.text} !important; }`,
    `ha-card .addButton { --mdc-icon-button-size: ${vh(f.touch)}; --mdc-icon-size: ${vh(f.icon)}; color: ${pal.mark} !important; position: relative !important; border-radius: ${PILL} !important; }`,
    // ha-list-item-option is the row in current Home Assistant, ha-check-list-item in older versions
    `ha-card :is(ha-list-item-option, ha-check-list-item) { --ha-row-item-min-height: ${vh(Math.max(9, f.touch))}; --ha-row-item-padding-block: 0; --ha-row-item-padding-inline: ${vh(f.pad)}; --ha-row-item-gap: ${vh(f.pad)}; --ha-checkbox-size: ${vh(f.read)}; --ha-checkbox-border-color: ${pal.text}; background: ${panel} !important; border-radius: ${BLOCK_RADIUS} !important; margin: 0 0 ${vh(f.inner)} !important; font-size: ${vh(f.name)} !important; color: ${pal.text} !important; min-height: ${vh(Math.max(9, f.touch))} !important; overflow: hidden !important; }`,
    ...pressedCss("ha-card .addButton", pal.text),
    // the row's own ripple is a part inside the row, so the rule in pressedCss doesn't reach it
    "ha-card :is(ha-list-item-option, ha-check-list-item) { position: relative !important; }",
    "ha-card ha-list-item-option::part(ripple) { display: none !important; }",
    ...pressedCss("ha-card :is(ha-list-item-option, ha-check-list-item)", pal.text),
    "ha-card .editRow .summary { display: block !important; overflow: hidden !important; text-overflow: ellipsis !important; white-space: nowrap !important; }",
    `ha-card .editRow .column > :not(.summary) { font-size: ${vh(f.read)} !important; color: ${pal.text} !important; /* due date and notes */ }`,
    `ha-card .editRow .due ha-svg-icon { --mdc-icon-size: ${vh(f.read)} !important; }`,
    `ha-card .empty { font-size: ${vh(f.read)} !important; line-height: 1.3 !important; color: ${pal.text} !important; padding: 0 ${vh(f.pad)} !important; }`,
    "",
  ].join("\n");
};

function shoppingView(cfg, base) {
  const f = formOf(cfg.device);
  const card = {
    type: "todo-list",
    entity: cfg.pages.shopping.entity,
    hide_completed: cfg.pages.shopping.hide_completed !== false,
    card_mod: {
      style:
        clearCardCss(cfg.palette) +
        fullScreenCss(f, cfg.navbar.hide) +
        `\nha-card { --primary-color: ${cfg.palette.mark}; --mdc-theme-primary: ${cfg.palette.mark}; }\n` +
        shoppingCss(cfg.palette, f),
    },
  };
  return fullScreenView(cfg, base, { path: PAGE_META.shopping.path, title: "Shopping", card });
}

// Without timer helpers the Timer page uses the Simple Timer Card (Marketplace), which shows timers from Google/Alexa-style voice
// assistants and optional timer helpers, with quick-start buttons. It is shown as a list (one row per
// timer: icon, name, time, progress bar) and restyled like the other pages: invisible card on the
// chosen background. While no timer runs, the quick-start buttons fill the screen.
const timerCss = (palette, f, noNavbar) => {
  const pal = { ...DEFAULT_PALETTE, ...palette };
  const ink2 = pal.ink2 || pal.ink; // text on the secondary buttons
  const text = (n) => `font-size: ${vh(Math.max(n, f.read))} !important;`; // never smaller than `read`
  const height = (n) => `height: ${vh(Math.max(n, f.touch))} !important; min-height: ${vh(Math.max(n, f.touch))} !important;`; // never smaller than `touch`
  const gap = vh(f.gap), inner = vh(f.inner), r = `border-radius: ${BLOCK_RADIUS} !important;`, pill = `border-radius: ${PILL} !important;`;
  // the custom timer picker (hidden by the card until it is opened): time controls on the left, name field and Cancel / Start on the right so
  // Start is always on screen. The card has one for when no timer runs and one for when timers do.
  const picker = (sel) => [
    `${sel} { display: grid !important; grid-template-columns: 1fr 1fr !important; column-gap: ${vh(f.edge)} !important; row-gap: ${gap} !important; align-items: center !important; margin-top: ${inner} !important; }`,
    `${sel} .duration-entry { grid-column: 1 !important; grid-row: 1 / span 2 !important; }`,
    `${sel} input.text-input { grid-column: 2 !important; grid-row: 1 !important; align-self: end !important; width: 100% !important; box-sizing: border-box !important; ${text(4)} height: ${vh(Math.max(11, f.touch))} !important; background: ${panelBg(pal)} !important; color: ${pal.text} !important; border: none !important; }`,
    `${sel} .picker-actions { grid-column: 2 !important; grid-row: 2 !important; align-self: start !important; display: flex !important; gap: ${inner} !important; margin: 0 !important; }`,
    `${sel} .btn { background: ${pal.accent} !important; color: ${pal.ink} !important; border: none !important; }`,
    `${sel} .btn.btn-ghost { background: ${pal.accent2} !important;${pal.light || ink2 !== pal.ink ? ` color: ${ink2} !important;` : ""} }`,
    `${sel} .picker-actions .btn { flex: 1 !important; ${height(14)} ${text(4.5)} ${r} }`,
    `${sel} .buttons-grid .btn { ${height(11)} ${text(4)} }`,
    `${sel} .display { ${text(13)} }`,
  ];
  return clearCardCss(pal) + fullScreenCss(f, noNavbar) + "\n" + [
    "ha-card { display: flex !important; align-items: center !important; }",
    "ha-card div.grid { width: 100% !important; }",
    "ha-card div.card { background: transparent !important; border: none !important; box-shadow: none !important; padding: 0 !important; }",
    // no timer is running, which is most of the time (.nt-h): the quick-start buttons are a grid of two columns, with Custom double wide at the
    // bottom, and the rows share the whole height. They make way for the custom timer picker while it is open (Cancel brings them back).
    "/* no \"No Timers / Click to start\" header: just the quick-start tiles */",
    "ha-card .nt-h .card-content { display: none !important; }",
    "ha-card .nt-h .row { flex-direction: column !important; align-items: stretch !important; height: auto !important; }",
    "ha-card .nt-h.expanded .row { display: none !important; }",
    `ha-card .nt-h .row > div:last-child { display: grid !important; grid-template-columns: repeat(2, 1fr) !important; grid-auto-rows: 1fr !important; gap: ${gap} !important; width: 100% !important; height: ${vh(100 - 2 * f.edge)} !important; margin: 0 !important; }`,
    `ha-card .nt-h .btn { ${text(f.timer)} font-weight: 600 !important; height: auto !important; min-height: ${vh(f.touch)} !important; padding: 0 !important; ${r} justify-content: center !important; }`,
    "ha-card .nt-h .btn.btn-ghost { grid-column: span 2 !important; }",
    `ha-card .nt-h .btn.btn-preset, ha-card .header-actions .btn.btn-preset { background: ${pal.accent} !important; color: ${pal.ink} !important; border: none !important; }`,
    `ha-card .nt-h .btn.btn-ghost, ha-card .header-actions .btn.btn-ghost { background: ${pal.accent2} !important; color: ${ink2} !important; border: none !important; }`,
    // timers are running: a row of smaller quick-start buttons above the list, without the "Active Timers" heading
    `ha-card .active-head { flex-direction: column !important; align-items: stretch !important; gap: ${inner} !important; height: auto !important; padding: 0 !important; }`,
    "ha-card .active-head h4 { display: none !important; }",
    `ha-card .header-actions { display: grid !important; grid-template-columns: repeat(5, 1fr) !important; gap: ${inner} !important; width: 100% !important; }`,
    `ha-card .header-actions .btn { ${text(4)} font-weight: 600 !important; ${height(9)} padding: 0 !important; ${r} justify-content: center !important; }`,
    `ha-card ul.list { margin-top: ${gap} !important; }`,
    // a running timer: large name, time and progress bar, with big pause / cancel buttons
    `ha-card li.item.bar .row { align-items: center !important; gap: ${inner} !important; height: auto !important; min-height: 16vh !important; }`,
    "ha-card li.item.bar .icon-wrap { display: none !important; }",
    `ha-card li.item.bar .title { ${text(6)} font-weight: 500 !important; line-height: 1.2 !important; height: auto !important; overflow: visible !important; }`,
    `ha-card li.item.bar .status { ${text(7)} font-weight: 600 !important; line-height: 1.2 !important; height: auto !important; color: var(--primary-text-color) !important; opacity: 1 !important; }`,
    "ha-card li.item.bar .top { align-items: baseline !important; height: auto !important; }",
    `ha-card li.item.bar .track { height: 2.4vh !important; ${pill} margin-top: ${inner} !important; background: ${pal.track} !important; }`,
    `ha-card li.item.bar .fill { height: 100% !important; ${pill} background: ${pal.mark || pal.accent} !important; }`,
    `ha-card li.item.bar .actions { gap: ${inner} !important; }`,
    `ha-card li.item.bar .action-btn { width: ${vh(Math.max(11, f.touch))} !important; height: ${vh(Math.max(11, f.touch))} !important; }`,
    "ha-card li.item.bar .action-btn ha-icon { --mdc-icon-size: 7vh; width: 7vh; height: 7vh; }",
    // a finished timer (Time's up!) is a different row: the name stacked over the message, with large Snooze / Dismiss
    "ha-card li.card.item.bar { background: transparent !important; border: none !important; box-shadow: none !important; padding: 0 !important; }",
    "ha-card li.item.bar .info { height: auto !important; display: flex !important; flex-direction: column !important; gap: 0.5vh !important; flex: 1 !important; }",
    `ha-card li.item.bar .status.up { ${text(5)} font-weight: 600 !important; opacity: 1 !important; }`,
    `ha-card li.item.bar .chips { display: flex !important; gap: ${inner} !important; }`,
    `ha-card li.item.bar .chip { ${text(4.2)} min-height: ${vh(Math.max(11, f.touch))} !important; padding: 0 ${gap} !important; ${pill} background: ${pal.light ? pal.track : "rgba(0, 0, 0, 0.3)"} !important; }`,
    "ha-card .btn { position: relative !important; overflow: hidden !important; }",
    ...pressedCss("ha-card .btn", pal.ink),
    ...(ink2 === pal.ink ? [] : [`ha-card .btn.btn-ghost::after { background: ${ink2} !important; }`]),
    ...picker("ha-card .card.expanded .picker"),
    ...picker("ha-card .card-show .active-picker"),
    "",
  ].join("\n");
};

function timerView(cfg, base, pal) {
  const t = cfg.pages.timer;
  const timers = pageTimers(cfg);
  if (timers.length) {
    const own = { type: "custom:shared-display-timer-card", entities: timers.map((x) => ({ entity: x.entity, ...(x.name ? { name: x.name } : {}) })), presets: t.presets, device: cfg.device, palette: pal, no_navbar: !!cfg.navbar.hide };
    if (isPlayer(t.alert_player)) own.alert_player = t.alert_player;
    return fullScreenView(cfg, base, { path: PAGE_META.timer.path, title: "Timer", card: own });
  }
  const card = {
    type: "custom:simple-timer-card",
    auto_discover_google: t.auto_discover_google !== false,
    auto_voice_pe: t.auto_voice_pe !== false,
    layout: "horizontal",
    style: "bar_horizontal",
    timer_presets: t.presets && t.presets.length ? t.presets : [1, 5, 10, 15],
    card_mod: { style: timerCss(pal, formOf(cfg.device), cfg.navbar.hide) },
  };
  if (t.entity) card.entities = [t.entity];
  return fullScreenView(cfg, base, { path: PAGE_META.timer.path, title: "Timer", card });
}

/* ---- The Timer page with timer helpers: our own card. Home Assistant runs the timers; this only draws, starts, pauses and cancels them, and can stop the alert ---- */

// A length as Home Assistant writes it ("0:05:00"), in seconds.
const hmsSeconds = (text) => {
  const m = /^(\d+):(\d+):(\d+)/.exec(String(text || ""));
  return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : 0;
};
// Whole seconds left. Home Assistant gives the end of a running timer, and the time left of a paused one.
export function timerLeft(state, now = Date.now()) {
  const a = state?.attributes || {};
  if (state?.state === "paused") return hmsSeconds(a.remaining);
  const end = state?.state === "active" ? Date.parse(a.finishes_at) : NaN;
  if (Number.isNaN(end)) return 0;
  return Math.min(Math.max(0, Math.ceil((end - now) / 1000)), hmsSeconds(a.duration) || Infinity);
}
// 59 -> "0:59", 3600 -> "1:00:00"
export function timerText(seconds) {
  const two = (n) => String(n).padStart(2, "0");
  const h = Math.floor(seconds / 3600), m = Math.floor((seconds % 3600) / 60), s = seconds % 60;
  return h ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
}
// 90 -> "1 min 30 s"
export const lengthText = (seconds) =>
  [[Math.floor(seconds / 3600), "h"], [Math.floor((seconds % 3600) / 60), "min"], [seconds % 60, "s"]].filter(([n]) => n).map(([n, unit]) => `${n} ${unit}`).join(" ") || "0 min";
// The quick-start lengths in seconds: a number is minutes, and "30s", "5m" and "1h" work too, as in the Simple Timer Card.
export const presetSeconds = (presets) => {
  const out = (Array.isArray(presets) ? presets : []).map((p) => {
    const m = /^(\d+(?:\.\d+)?)\s*(s|m|min|h)?$/i.exec(String(p).trim());
    return m ? Math.round(m[1] * { s: 1, h: 3600 }[(m[2] || "m").toLowerCase()] || m[1] * 60) : 0;
  }).filter((n) => n > 0 && n <= MAX_TIMER);
  return out.length ? [...new Set(out)] : [60, 300, 600, 900];
};
const MAX_TIMER = 24 * 3600;
const DONE_MS = 60000; // how long "Time's up" stays
const GUARD_MS = 1000; // taps on "Time's up" ignored at first: they were meant for Pause or Cancel, and the alert may not have started yet
const WAIT_MS = 2000; // how long the quick-start buttons wait for Home Assistant to confirm a start

// What a timer is doing: "running", "paused", "done" (it ended while this page watched), "idle" or "unavailable".
export const timerKind = (state, done) =>
  state?.state === "active" ? "running" : state?.state === "paused" ? "paused" : state?.state === "idle" ? (done ? "done" : "idle") : "unavailable";
// The timer a quick-start button starts: the first idle one, before one that still says "Time's up". Never one in use.
export const freeTimer = (rows) => (rows.find((r) => r.kind === "idle") || rows.find((r) => r.kind === "done"))?.entity;

const size = (n) => `font-size: ${vh(n)};`;
const fill = (hex, ink) => `background: ${hex}; color: ${ink};`;
// The page and the buttons of the cards this file draws itself (Timer and Music).
const pageCardCss = (pal, f, noNavbar) => {
  const gap = vh(f.gap), ink = inkOn(pal), ink2 = pal.ink2 || inkOn(pal, pal.accent2);
  return [
    `:host { display: block; height: calc(100vh - 8px); box-sizing: border-box; padding: ${pagePadding(f, noNavbar)}; color: ${pal.text}; font-family: var(--ha-font-family-body, Roboto, Noto, sans-serif); -webkit-user-select: none; user-select: none; }`,
    `.page { height: 100%; display: flex; flex-direction: column; gap: ${gap}; }`,
    `button { all: unset; position: relative; overflow: hidden; box-sizing: border-box; min-width: 0; min-height: ${vh(f.touch)}; display: flex; align-items: center; justify-content: center; text-align: center; white-space: nowrap; cursor: pointer; border-radius: ${BLOCK_RADIUS}; font-weight: 600; ${size(f.read)} ${fill(pal.accent, ink)} touch-action: manipulation; -webkit-tap-highlight-color: transparent; }`,
    `button.second { ${fill(pal.accent2, ink2)} }`,
    "button:focus-visible { outline: 3px solid currentColor; outline-offset: -6px; }",
    "button:disabled { cursor: default; }",
    "button:disabled span { opacity: 0.6; }",
    ...pressedCss("button", ink, "button:active:enabled"),
    `button.second::after { background: ${ink2} !important; }`,
  ];
};

const timerCardCss = (pal, f, noNavbar) => {
  const gap = vh(f.gap), inner = vh(f.inner), pad = vh(f.pad);
  const ink = inkOn(pal), ink2 = pal.ink2 || inkOn(pal, pal.accent2), small = f === FORMS.small;
  return [
    ...pageCardCss(pal, f, noNavbar),
    // nothing running: the quick-start buttons fill the page
    `.idle { flex: 1; display: grid; grid-auto-rows: 1fr; gap: ${gap}; }`,
    `.idle button { ${size(f.timer)} }`,
    ".idle button.second { grid-column: 1 / -1; }",
    `.bar { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: ${inner}; }`,
    // the timers share what is left of the height
    `.timers { flex: 1; min-height: 0; display: grid; grid-auto-rows: 1fr; gap: ${gap}; }`,
    `.timer { position: relative; overflow: hidden; box-sizing: border-box; min-width: 0; min-height: 0; padding: ${pad}; border-radius: ${BLOCK_RADIUS}; background: ${panelBg(pal)}; display: grid; grid-template-columns: 1fr auto auto; align-items: center; column-gap: ${vh(f.gap)}; }`,
    `.info { min-width: 0; ${size(f.read)} line-height: ${small ? 1.05 : 1.25}; }`,
    ".info div { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }",
    ".info .name { font-weight: 600; }",
    ".count { font-weight: 500; line-height: 1; white-space: nowrap; font-variant-numeric: tabular-nums; text-align: right; }",
    `.actions { display: flex; flex-direction: ${small ? "column" : "row"}; gap: ${inner}; }`,
    `.actions button { padding: 0 ${vh(f.gap)}; min-width: ${vh(f.read * 4.6)}; ${small ? "" : `height: ${vh(Math.max(11, f.touch))};`} }`,
    `.track { position: absolute; left: 0; right: 0; bottom: 0; height: ${vh(1.5)}; background: ${pal.track}; }`,
    `.fill { height: 100%; background: ${pal.mark || pal.accent}; }`,
    // small screen, an hour or more or "Time's up": the name, length and state on one line above the countdown, which needs the width
    ...(small ? [
      ".timers:not(.one) .long { grid-template-columns: 1fr auto; row-gap: 0; align-content: center; }",
      ".timers:not(.one) .long .info { display: flex; gap: 0.35em; }",
      ".timers:not(.one) .long .state { flex: none; }",
      ".timers:not(.one) .long .count { grid-area: 2 / 1; }",
      ".timers:not(.one) .long .actions { grid-area: 1 / 2 / 3 / 3; }",
    ] : []),
    // a timer alone on the page: one under the other, with the largest countdown
    ".one .timer { grid-template-columns: 1fr; justify-items: stretch; align-content: space-between; }",
    ".one .info { display: flex; gap: 1em; line-height: 1.2; }",
    ".one .info .state { margin-left: auto; }",
    ".one .count { text-align: center; }",
    ".one .done { align-content: space-evenly; }",
    ".one .done .info { justify-content: center; }",
    ".one .done .state { display: none; }",
    `.one .actions { flex-direction: row; }`,
    ".one .actions button { flex: 1; }",
    `.timer.done { ${fill(pal.accent, ink)} cursor: pointer; touch-action: manipulation; -webkit-tap-highlight-color: transparent; }`,
    ...pressedCss(".timer.done", ink, ".timer.done.ready:active"),
    `.timer.done button { ${fill(ink, pal.accent)} ${small ? "" : `${size(f.timer * 0.75)} min-width: ${vh(28)}; height: ${vh(15)};`} }`,
    ...(small ? [] : [`.one .done button { ${size(f.timer)} height: ${vh(18)}; }`]),
    `.timer.done button::after { background: ${pal.accent} !important; }`,
    ".timer.unavailable .count { opacity: 0.4; }",
    // a length of your own
    `.pick { flex: 1; display: grid; grid-template-rows: auto 1fr 1fr; gap: ${gap}; }`,
    `.pick .total { ${size(f.glance)} font-weight: 500; line-height: 1.1; text-align: center; font-variant-numeric: tabular-nums; }`,
    `.pick .line { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: ${gap}; }`,
    `.pick button { ${size(Math.max(f.read, f.timer * 0.75))} }`,
  ].join("\n");
};

// What the cards this file draws itself have in common. Names and titles only ever go into the page as text.
class SharedDisplayCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
  }

  getCardSize() { return 12; }

  // Home Assistant shows its own message when an action fails.
  async _call(domain, service, entity_id, data = {}) {
    try {
      await this._hass.callService(domain, service, data, { entity_id });
      return true;
    } catch (e) {
      console.warn(`Shared Display: ${domain}.${service} failed`, e);
      return false;
    }
  }

  _el(tag, cls, text, parent) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    parent.append(n);
    return n;
  }

  _button(parent, label, cls, enabled, run) {
    const b = this._el("button", cls, "", parent);
    b.type = "button";
    b.disabled = !enabled;
    this._el("span", "", label, b);
    b.addEventListener("click", run);
    return b;
  }

  _icon(parent, icon) {
    const n = this._el("ha-icon", "", "", parent);
    n.setAttribute("icon", icon);
    return n;
  }

  _iconButton(parent, icon, label, cls, enabled, run) {
    const b = this._button(parent, "", cls, enabled, run);
    b.setAttribute("aria-label", label);
    this._icon(b.firstChild, icon);
    return b;
  }
}

class SharedDisplayTimerCard extends SharedDisplayCard {
  constructor() {
    super();
    this._ends = {}; // the last known end of each timer seen running, so its end can be told from an old one (Home Assistant reports that again after a restart)
    this._done = {}; // when each timer ended, for "Time's up"
    this._picked = null; // the length being put together with Custom, in seconds
  }

  setConfig(config) {
    if (!Array.isArray(config?.entities) || !config.entities.length) throw new Error("No timer helpers are set");
    this._config = config;
    this._form = formOf(config.device);
    const pal = { ...DEFAULT_PALETTE, ...config.palette };
    this.shadowRoot.textContent = "";
    this._el("style", "", timerCardCss(pal, this._form, config.no_navbar), this.shadowRoot);
    this._page = this._el("div", "page", "", this.shadowRoot);
    this._drawn = "";
    this._update();
  }

  set hass(hass) {
    const before = this._hass;
    this._hass = hass;
    if (!this._config) return;
    if (before && before.connected === hass.connected && this._config.entities.every((x) => before.states[x.entity] === hass.states[x.entity])) return;
    this._watch();
    this._update();
  }

  connectedCallback() { this._update(); }
  disconnectedCallback() { clearTimeout(this._tick); clearTimeout(this._idle); this._picked = null; }

  // Notices a timer that ends while it is being watched, and forgets one that was cancelled.
  _watch() {
    for (const { entity } of this._config.entities) {
      const s = this._hass.states[entity], a = s?.attributes || {};
      if (this._starting === entity && s?.state === "active") this._starting = "";
      if (s?.state === "active") { this._ends[entity] = a.finishes_at; delete this._done[entity]; }
      else if (s?.state === "paused") delete this._done[entity];
      else if (s?.state === "idle") {
        if (this._ends[entity] && a.last_transition === "finished") this._done[entity] = Date.now();
        delete this._ends[entity];
      }
    }
  }

  _rows(now) {
    return this._config.entities.map(({ entity, name }) => {
      const s = this._hass.states[entity];
      if (this._done[entity] && now - this._done[entity] >= DONE_MS) delete this._done[entity];
      return { entity, state: s, name: name || s?.attributes?.friendly_name || entity, kind: timerKind(s, this._done[entity]) };
    });
  }

  // Draws the page again when something other than the time changed, and then once a second only writes the time.
  _update() {
    clearTimeout(this._tick);
    if (!this._hass || !this._config || !this.isConnected) return;
    const now = Date.now(), rows = this._rows(now), shown = rows.filter((r) => r.kind !== "idle");
    // two panels fill a small screen, so there the quick-start buttons wait until Stop has cleared one
    const free = !!freeTimer(rows) && !(this._form === FORMS.small && shown.length >= this._form.timers.count.length);
    const online = this._hass.connected !== false;
    if (!free) this._picked = null;
    const drawn = JSON.stringify([online, free, this._picked, shown.map((r) => [r.entity, r.name, r.kind, r.state?.attributes?.duration])]);
    if (drawn !== this._drawn) {
      this._drawn = drawn;
      this._live = [];
      this._page.textContent = "";
      if (this._picked !== null) this._drawPicker(online);
      else {
        if (free) this._drawStart(online, shown.length);
        if (shown.length) this._drawTimers(shown, online);
      }
    }
    for (const write of this._live) write(now);
    if (shown.some((r) => r.kind === "running" || r.kind === "done")) this._tick = setTimeout(() => this._update(), 1005 - (now % 1000));
  }

  _drawStart(online, busy) {
    const f = this._form, all = presetSeconds(this._config.presets);
    const lengths = busy ? all.slice(0, f.timers.buttons - 1) : all;
    const box = this._el("div", busy ? "bar" : "idle", "", this._page);
    if (!busy) box.style.gridTemplateColumns = `repeat(${lengths.length > 6 ? 3 : 2}, 1fr)`;
    for (const n of lengths) this._button(box, lengthText(n), "", online, () => this._start(n));
    this._button(box, "Custom", "second", online, () => this._pick(0));
  }

  _drawTimers(shown, online) {
    const sizes = this._form.timers.count, count = sizes[Math.min(shown.length, sizes.length) - 1];
    const box = this._el("div", "timers" + (shown.length === 1 ? " one" : ""), "", this._page);
    for (const r of shown) {
      const row = this._el("div", "timer " + r.kind, "", box);
      const info = this._el("div", "info", "", row);
      this._el("div", "name", r.name, info);
      const length = hmsSeconds(r.state?.attributes?.duration), ticking = r.kind === "running" || r.kind === "paused";
      if (ticking) this._el("div", "length", lengthText(length), info);
      this._el("div", "state", { running: "Running", paused: "Paused", unavailable: "Unavailable", done: "" }[r.kind], info);
      const time = this._el("div", "count", r.kind === "done" ? "Time's up" : "-:--", row);
      // beside the name and the buttons, words and lengths of an hour or more need smaller characters, but never below `glance`
      const long = r.kind === "done" ? 0.75 : { 7: 0.83, 8: 0.72 }[timerText(length).length] || 1;
      time.style.fontSize = vh(shown.length === 1 ? count : Math.max(this._form.glance, count * long));
      // alone, "Time's up" is as wide as the page: on a narrower screen (4:3) the width decides. 20vh and 4.66 leave room for the navbar and padding
      if (shown.length === 1 && r.kind === "done") time.style.fontSize = `min(${vh(count)}, (100vw - 20vh) / 4.66)`;
      if ((ticking && length >= 3600) || r.kind === "done") row.classList.add("long");
      if (r.kind === "unavailable") continue;
      const actions = this._el("div", "actions", "", row);
      if (r.kind === "done") {
        // the whole panel stops the alert; a tap on the button reaches the panel too
        const ready = online || !this._config.alert_player;
        this._button(actions, "Stop", "", ready, () => {}).setAttribute("aria-label", `Stop ${r.name}`);
        if (ready) { row.classList.add("ready"); row.addEventListener("click", () => this._stop(r.entity)); }
        continue;
      }
      const act = (label, service, cls) => this._button(actions, label, cls, online, () => this._call("timer", service, r.entity)).setAttribute("aria-label", `${label} ${r.name}`);
      if (r.kind === "running") act("Pause", "pause", "");
      else act("Resume", "start", "");
      act("Cancel", "cancel", "second");
      const fill = this._el("div", "fill", "", this._el("div", "track", "", row));
      this._live.push((now) => {
        const left = timerLeft(this._hass.states[r.entity], now);
        time.textContent = timerText(left);
        fill.style.width = `${length ? (100 * left) / length : 0}%`;
      });
    }
  }

  _drawPicker(online) {
    const box = this._el("div", "pick", "", this._page), total = this._picked;
    this._el("div", "total", timerText(total), box);
    const add = this._el("div", "line", "", box);
    for (const n of [60, 300, 600, 3600]) this._button(add, "+" + lengthText(n), "", total + n <= MAX_TIMER, () => this._pick(total + n));
    const line = this._el("div", "line", "", box);
    this._button(line, "Reset", "second", total > 0, () => this._pick(0));
    this._button(line, "Cancel", "second", true, () => this._pick(null));
    this._button(line, "Start", "", online && total > 0, () => { this._start(total); this._pick(null); });
  }

  // Left open, the picker would hide the running timers, so it closes by itself after a minute.
  _pick(seconds) {
    clearTimeout(this._idle);
    this._picked = seconds;
    if (seconds !== null) this._idle = setTimeout(() => this._pick(null), 60000);
    this._update();
  }

  // A second tap before Home Assistant has confirmed the first would start a second timer, so it is ignored.
  _start(seconds) {
    const now = Date.now();
    if (this._starting && now < this._startingUntil) return;
    const entity = freeTimer(this._rows(now));
    if (!entity) return;
    this._starting = entity;
    this._startingUntil = now + WAIT_MS;
    this._call("timer", "start", entity, { duration: seconds });
  }

  // Clears "Time's up" on this display and stops the alert player. The player is always asked: its state can be half a minute old. If that
  // fails the message comes back for the rest of its time, so the tap can be repeated.
  async _stop(entity) {
    const ended = this._done[entity];
    if (!ended || Date.now() - ended < GUARD_MS) return;
    delete this._done[entity];
    this._update();
    const player = this._config.alert_player;
    if (!player || (await this._call("media_player", "media_stop", player))) return;
    if (this._hass.states[entity]?.state === "idle" && !this._done[entity]) { this._done[entity] = ended; this._update(); }
  }

  async _call(domain, ...rest) {
    const done = await super._call(domain, ...rest);
    if (!done && domain === "timer") this._starting = "";
    return done;
  }
}
customElements.define("shared-display-timer-card", SharedDisplayTimerCard);

/* ---- The Music page: our own card for a Music Assistant player. Everything goes through Home Assistant, the cover included ---- */

// The pop-ups opened from the buttons at the top of the page. Each has its own address, so it can also be opened by one.
const MUSIC_PANELS = { favorites: { hash: "#music-favourites", name: "Favourites", icon: "mdi:heart" }, search: { hash: "#music-search", name: "Search", icon: "mdi:magnify" }, queue: { hash: "#music-queue", name: "Queue", icon: "mdi:playlist-music" }, speakers: { hash: "#music-speakers", name: "Speakers", icon: "mdi:speaker-multiple" }, modify: { hash: "#music-modify", name: "Modify speakers", icon: "mdi:speaker-multiple" } };

function musicView(cfg, base) {
  const { entity, players_from, area, players, favorites, replace_queue, picture_hosts, music_address, search } = cfg.pages.music, f = formOf(cfg.device), pal = cfg.palette || DEFAULT_PALETTE;
  const card = { type: "custom:shared-display-music-card", entity, players_from, area, players, favorites, replace_queue, picture_hosts, ...(music_address ? { music_address } : {}), ...(search ? { search } : {}), device: cfg.device, palette: cfg.palette, no_navbar: !!cfg.navbar.hide };
  const view = fullScreenView(cfg, base, { path: PAGE_META.music.path, title: PAGE_META.music.label, card });
  // a tablet has room for the queue on the page itself
  const panels = [favorites.length && "favorites", search && "search", isSmall(cfg.device) && "queue", ...(players_from !== "list" || players.length ? ["speakers", "modify"] : [])].filter(Boolean);
  const top = isSmall(cfg.device) ? `calc(${vh(POPUP_TOP)} - ${POPUP_FREE}px)` : undefined; // a small screen can't spare it
  const popups = panels.map((panel) => popupCard(f, pal, climateColors(pal), { ...MUSIC_PANELS[panel], ...(panel === "search" ? { width: f.music.search, size: lockable } : { width: f.music.popup }), top, cards: [{ ...card, panel }] }));
  const stack = view.cards[0].cards;
  if (popups.length) stack.push(withPopups(stack.pop(), popups));
  return view;
}

// The player chosen under Speakers. The page and its pop-ups are separate cards, so they share it here; "" is the display's own player.
const music = { picked: "", cards: new Set() };
// What was found out about covers, for as long as the page is loaded: the providers seen in Music Assistant's addresses, where a picture was
// loaded from, those that couldn't be (with the number of providers known then), and how many were.
const covers = { providers: new Set(), found: new Map(), failed: new Map(), loaded: 0, warned: false };

const MUSIC_WAIT_MS = 15000; // how long a player may take to start or to join: a speaker that was off needs about 6 seconds
const SAID_MS = 10000; // how long "Couldn't add" stays
const VOLUME_MS = 2500; // how long the volume, shuffle or repeat just chosen is shown before the player's own counts again
const HOLD_MS = 500;
const PLAY_MS = 30000; // how long the music may take to start after a jump
// What can be done with a favourite: the words in its menu, the icon, and what a tap is said to do.
const ENQUEUE = {
  play: ["Play now", "mdi:play"],
  next: ["Play next", "mdi:playlist-play"],
  add: ["Add to the queue", "mdi:playlist-plus", "Tap: add to queue"],
  replace: ["Replace the queue", "mdi:playlist-remove", "Tap: replace the queue"],
};
const SEARCH = { track: "tracks", artist: "artists", album: "albums", playlist: "playlists", radio: "radio" }; // the kinds to search for, and where Home Assistant puts what was found
const SEARCH_MAX = 20; // how many to ask for: Spotify gives no more, and there is no way to ask for the next ones
const KEYBOARD_MS = 1000; // how long the keyboard may take to go away
const QUEUE_MS = 30000; // how often the queue is read again, for songs added elsewhere
const SETTLE_MS = [3000, 15000]; // and how long after a change: a new song can be reported before the queue has moved on, and Autoplay takes about 12 seconds to add its songs
const SEEK_MS = 5000; // how long the place a song was dragged to is shown before the player's own counts again
const SOUGHT_MS = 2000; // how long that place is counted on from once the player has answered: Music Assistant reports a wrong one for a moment right after it
const SCROLL_HOLD_MS = 5000; // how long a title that doesn't fit stands still, at its start and at its end
const SCROLL_SPEED = 7; // how fast it moves in between, in vh a second
const DRAG_PX = 10; // how far a finger must move sideways before it drags the progress bar; a tap does nothing, as it can be meant for the buttons below
const LAND_MS = 1000; // how long after a jump Music Assistant starts the song
const AHEAD_MS = 30000; // how long after the last tap the queue goes back to the current song
const NOT_DONE = ["Couldn't add", "Couldn't remove"];
const REPEAT = { off: ["mdi:repeat-off", "all"], all: ["mdi:repeat", "one"], one: ["mdi:repeat-once", "off"] }; // the icon, and what a tap changes it to
const RECORD = /:\/\/(audio_source|plugin_source)\//; // the same without stations
const LIVE = /:\/\/(radio|audio_source|plugin_source)\//; // in the address of something without an end: a station, or a source such as a record player
const MUSIC_WORDS = { playing: "Playing", starting: "Starting…", paused: "Paused", idle: "Idle", off: "Off", unavailable: "Unavailable" };

// What a player is doing: a key of MUSIC_WORDS.
export const musicKind = (state) =>
  ({ playing: "playing", buffering: "starting", paused: "paused", idle: "idle", standby: "idle", on: "idle", off: "off" })[state?.state] || "unavailable";
// The cover, only through Home Assistant's own address: a display may not be allowed to reach Music Assistant.
export const musicArt = (state) => {
  const a = state?.attributes || {};
  return [a.entity_picture_local, a.entity_picture].find((url) => typeof url === "string" && url.startsWith("/api/")) || "";
};
// What the page shows: "queue" with more than one song to go through (or just one left of them, see _loadQueue), "radio" for a station on its own, or "single" for everything else.
export const musicMode = (state, queue) => {
  const a = state?.attributes || {};
  if (a.active_queue && (queue?.total > 1 || queue?.kept)) return "queue";
  return /:\/\/radio\//.test(a.media_content_id) ? "radio" : "single"; // Home Assistant calls a station "music" too, so only its address tells
};
const webOrigin = (url) => {
  try {
    const u = new URL(url);
    return /^https?:$/.test(u.protocol) ? u.origin : "";
  } catch { return ""; }
};
// A cover that isn't loaded from Music Assistant. It doesn't come through Home Assistant, so only the addresses chosen in the wizard are contacted.
export const favoriteArt = (url, hosts) => {
  if (typeof url !== "string") return "";
  if (url.startsWith("/api/")) return url;
  const origin = webOrigin(url);
  return origin && (hosts || []).some((h) => webOrigin(h) === origin) ? url : "";
};
// The provider in Music Assistant's address of a song, an album and so on. "library" says nothing about where its picture comes from.
const providerOf = (uri) => {
  const p = /^([\w.-]+):\/\//.exec(uri)?.[1] || "";
  return /^(library|https?)$/.test(p) ? "" : p;
};
// What is needed to find the cover of something from Music Assistant. Without Music Assistant's address that is just the address of the picture.
const coverOf = (x, config) => {
  const url = x?.image || x?.album?.image, near = [x, x?.album, ...(Array.isArray(x?.artists) ? x.artists : [])].map((y) => providerOf(y?.uri)).filter(Boolean);
  for (const p of near) covers.providers.add(p);
  if (!webOrigin(config.music_address) || typeof url !== "string" || !webOrigin(url)) return favoriteArt(url, config.picture_hosts);
  return { url, from: [...new Set(near)] };
};
// Where Music Assistant may offer a picture. It names a picture by a hash of its provider and its own address. Home Assistant doesn't pass that
// name on, so it is worked out here, for each provider it can be: first as it is, then without the part after "--". This isn't documented by
// Music Assistant, so an update can end it: see U-7 in docs/design-standard.md. A browser only makes the hash on a page opened over https.
export const coverAddresses = async (url, providers, address) => {
  const at = (id) => `${webOrigin(address)}/imageproxy/${id}?size=256&fmt=jpg`, own = /^https?:\/\/[^?#]+\/imageproxy\/([0-9a-f]{64})\/?(?:[?#]|$)/.exec(url);
  if (own) return [at(own[1])];
  if (!globalThis.crypto?.subtle) return [];
  const hash = async (text) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)))].map((n) => n.toString(16).padStart(2, "0")).join("");
  return Promise.all([...new Set([...providers, ...providers.map((p) => p.split("--")[0])])].map(async (p) => at(await hash(`${p}/${url}`))));
};
const loads = (src) => new Promise((done) => {
  const img = new Image();
  img.referrerPolicy = "no-referrer";
  img.onload = () => done(true);
  img.onerror = () => done(false);
  img.src = src;
});
// One step (5%) up or down, to the next multiple of 5%.
export const volumeStep = (level, up) => {
  const n = level * 20;
  return Math.min(20, Math.max(0, up ? Math.floor(n + 1e-6) + 1 : Math.ceil(n - 1e-6) - 1)) / 20;
};

const CAN = { pause: 1, seek: 2, volume: 4, previous: 16, next: 32, clear: 8192, play: 16384, shuffle: 32768, repeat: 262144, group: 524288 }; // what a player says it can do

// The players to choose from, as { entity, name }. An area or "all" is read from Home Assistant each time, with unavailable players last.
export const musicPlayers = (music, hass) => {
  const named = (entity, name) => ({ entity, name: name || hass?.states?.[entity]?.attributes?.friendly_name || entity });
  if (!["area", "all"].includes(music.players_from))
    return (music.players || []).filter((x, i, all) => isPlayer(x.entity) && all.findIndex((y) => y.entity === x.entity) === i).map((x) => named(x.entity, x.name));
  if (music.players_from === "area" && !music.area) return [];
  const gone = (x) => musicKind(hass.states[x.entity]) === "unavailable";
  return Object.entries(hass?.entities || {})
    .filter(([id, e]) => e.platform === "music_assistant" && isPlayer(id) && !e.hidden && hass.states?.[id])
    .filter(([, e]) => music.players_from === "all" || (e.area_id || hass.devices?.[e.device_id]?.area_id) === music.area)
    .map(([id]) => named(id))
    .filter((x) => (hass.states[x.entity].attributes.supported_features ?? CAN.play) & CAN.play)
    .sort((a, b) => gone(a) - gone(b) || a.name.localeCompare(b.name));
};

// Autoplay ("Don't stop the music") is a switch on the player's own device. It is found by its kind, because its name can be changed.
export const autoplaySwitch = (hass, player) => {
  const all = hass?.entities || {}, device = all[player]?.device_id;
  return (device && Object.keys(all).find((id) => id.startsWith("switch.") && all[id].device_id === device && all[id].platform === "music_assistant" && all[id].translation_key === "queue_autoplay")) || "";
};

const musicCardCss = (pal, f, noNavbar, panel) => (panel === "search" ? lockable : String)(musicCss(pal, f, noNavbar, panel));
const musicCss = (pal, f, noNavbar, panel) => {
  const m = f.music, inner = vh(f.inner), line = "overflow: hidden; text-overflow: ellipsis; white-space: nowrap;";
  return [
    ...pageCardCss(pal, f, noNavbar),
    // in a pop-up: what its header and edges leave of the screen's height
    panel ? `:host { height: calc(100vh - ${(f === FORMS.small ? 0 : POPUP_FREE) + POPUP_GAP}px - ${vh(POPUP_TOP + f.touch + 3 * f.pad)}); padding: 0; }` : "",
    `.now { flex: 1; min-height: 0; box-sizing: border-box; padding: ${vh(f.pad)}; border-radius: ${BLOCK_RADIUS}; background: ${panelBg(pal)}; display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: ${vh(f.gap)}; touch-action: manipulation; }`,
    `.art { width: ${vh(m.art)}; height: ${vh(m.art)}; border-radius: ${BLOCK_RADIUS}; overflow: hidden; background: ${solidBg(pal, pal.track)}; display: flex; align-items: center; justify-content: center; --mdc-icon-size: ${vh(m.art * 0.4)}; pointer-events: none; }`,
    ".art img { width: 100%; height: 100%; object-fit: cover; }",
    `.info { min-width: 0; display: flex; flex-direction: column; gap: ${inner}; ${size(f.read)} line-height: 1.2; }`,
    `.name, .title, .artist { ${line} }`,
    ".who { display: flex; white-space: pre; }", // a long name is cut, the state never is
    `.title { ${size(m.title)} font-weight: 600; line-height: 1.15; }`,
    ".title .artist { font-weight: 400; }", // beside a queue: on the title's line
    ".heard { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }", // only for a screen reader
    ".moves { text-overflow: clip; }", // see _scroll
    ".moves .run { display: inline-block; }",
    `.copy { padding-left: ${vh(3 * f.gap)}; }`,
    `.controls { display: grid; grid-template-columns: 1fr 1fr 1.3fr 1fr 1fr; gap: ${inner}; --mdc-icon-size: ${vh(Math.min(m.button * 0.6, f.touch * 0.85))}; }`,
    `.controls button { height: ${vh(m.button)}; }`,
    // the progress bar: thin, in a row high enough to touch
    `.seek { height: max(48px, 6vh); display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: ${inner}; font-variant-numeric: tabular-nums; white-space: nowrap; }`,
    ".seek .length { text-align: right; }",
    ".track { position: relative; height: 100%; display: flex; align-items: center; outline: none; }",
    ".track.able { cursor: pointer; touch-action: none; }",
    `.track:focus-visible { outline: 3px solid ${pal.text}; border-radius: 1vh; }`,
    `.line { flex: 1; height: 1.2vh; border-radius: ${PILL}; overflow: hidden; background: ${solidBg(pal, pal.track)}; }`,
    `.played { height: 100%; width: 0; background: ${pal.mark || pal.accent}; }`,
    `.knob { position: absolute; left: 0; width: 3.4vh; height: 3.4vh; margin-left: -1.7vh; border-radius: 50%; background: ${pal.mark || pal.accent}; pointer-events: none; }`,
    ".track:not(.able) .knob { display: none; }", // it can't be dragged now
    `.volume { display: grid; grid-template-columns: minmax(0, 1fr) ${vh(f.read * 6.5)} minmax(0, 1fr); align-items: center; gap: ${inner}; text-align: center; white-space: nowrap; --mdc-icon-size: ${vh(f.mediaIcon)}; }`,
    "button span { display: flex; }",
    ".state { flex: none; }",
    ".unavailable .art { opacity: 0.4; }",
    // with a queue on a tablet: what is playing on the left, the queue on the right
    `.main { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 1fr); gap: ${vh(f.gap)}; }`,
    ".main.split { grid-template-columns: repeat(2, minmax(0, 1fr)); }",
    `.split .now { display: flex; flex-direction: column; align-items: stretch; gap: ${inner}; }`,
    ".split .art { flex: 1; min-height: 0; width: auto; aspect-ratio: 1; align-self: center; }",
    `.split .title { ${size(m.title * 0.7)} }`,
    ".split .controls { gap: 1.2vh; }", // all five beside each other
    `.split .controls button { height: ${vh(m.button * 0.85)}; }`, // leaves the cover more room
    `.small .now { padding: ${inner}; }`,
    ".bar[hidden], .side[hidden] { display: none; }",
    `.bar { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: ${inner}; }`,
    `.side { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: ${inner}; ${size(f.read)} line-height: 1.2; }`,
    `.rows { flex: 1; min-height: 0; display: grid; gap: ${inner}; }`,
    `.row { min-height: 0; box-sizing: border-box; padding: 1.2vh; border-radius: ${BLOCK_RADIUS}; background: ${panelBg(pal)}; display: grid; align-content: center; align-items: center; gap: 1.2vh ${inner}; grid-template-columns: minmax(0, 1fr) auto; }`,
    `.small .row { grid-template-columns: minmax(0, 1fr) auto auto; }`,
    `.pick { grid-column: 1 / -1; background: none; color: ${pal.text}; padding: 0 1vh; justify-content: flex-start; text-align: left; --mdc-icon-size: ${vh(f.mediaIcon)}; }`,
    ".small .pick { grid-column: auto; }",
    `.pick::after { background: ${pal.text} !important; }`,
    `.pick > span { width: 100%; align-items: center; gap: ${inner}; }`,
    `.pick .words { flex: 1; min-width: 0; display: flex; justify-content: space-between; gap: ${inner}; }`,
    ".small .pick .words { flex-direction: column; gap: 0; }",
    ".pick .name, .pick .what { display: block; }",
    ".pick .what { flex: none; font-weight: 400; }",
    `.join { ${f === FORMS.small ? "min-width: 44vh;" : "width: 100%;"} padding: 0 1.5vh; }`,
    `.level3 { display: grid; grid-template-columns: ${vh(f.touch * 1.2)} ${vh(f.read * 2.7)} ${vh(f.touch * 1.2)}; gap: ${inner}; align-items: center; text-align: center; white-space: nowrap; --mdc-icon-size: ${vh(f.mediaIcon)}; }`,
    // in Modify the name and state are beside one button, as wide as its longest words
    `.row.member { grid-template-columns: minmax(0, 1fr) ${vh(f.read * 8.5)}; padding-left: ${vh(f.pad)}; }`,
    ".member .join { min-width: 0; width: 100%; }",
    ".member .words { min-width: 0; }",
    `.member .name { font-weight: 600; ${f === FORMS.small ? line : "overflow: hidden; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; white-space: normal; overflow-wrap: anywhere;"} }`, // a small screen has room for one line
    `.pager { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: ${inner}; }`,
    // favourites
    `.pager.kinds { grid-template-columns: ${vh(f.touch * 1.6)} minmax(0, 1fr) ${vh(f.touch * 1.6)}; text-align: center; --mdc-icon-size: ${vh(f.mediaIcon)}; }`,
    `.kinds > div { align-self: stretch; display: grid; place-items: center; white-space: nowrap; border-radius: ${BLOCK_RADIUS}; background: ${panelBg(pal)}; }`,
    `.kinds span { align-items: center; gap: ${inner}; }`,
    `.item { height: 100%; min-height: 0; padding: 1.2vh; background: ${panelBg(pal)}; color: ${pal.text}; justify-content: flex-start; text-align: left; }`,
    `.item::after { background: ${pal.text} !important; }`,
    `.item > span { width: 100%; height: 100%; align-items: center; gap: ${inner}; }`,
    `.item .cover { flex: none; height: 100%; aspect-ratio: 1; border-radius: 2vh; overflow: hidden; background: ${solidBg(pal, pal.track)}; align-items: center; justify-content: center; --mdc-icon-size: ${vh(f.icon)}; }`,
    ".cover img { width: 100%; height: 100%; object-fit: cover; }",
    ".item .lines { flex: 1; min-width: 0; flex-direction: column; }",
    `.item .name, .item .sub { display: block; ${line} }`,
    ".item .sub { font-weight: 400; }",
    ".item .name:only-child { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; white-space: normal; overflow-wrap: anywhere; }",
    `.entry { box-sizing: border-box; min-width: 0; display: flex; align-items: center; border-radius: ${BLOCK_RADIUS}; overflow: hidden; font-weight: 600; }`, // a song in the queue; the current one isn't a button
    ".entry span:not(.name, .sub) { display: flex; }",
    `.entry.current { box-shadow: inset 1vh 0 ${pal.accent}; }`,
    // its menu, and what a tap does
    `.choice { min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) ${vh(f.touch * 1.3)}; gap: ${inner}; }`,
    `.choice .more { height: 100%; --mdc-icon-size: ${vh(f.mediaIcon)}; }`,
    ".hint { text-align: center; white-space: nowrap; }",
    ".small .list { gap: 1.5vh; line-height: 1.1; }", // a small screen has just enough room for the hint under two favourites
    ".small .list .rows { gap: 1.5vh; }",
    `.about { ${line} font-weight: 600; text-align: center; }`,
    `.options { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); grid-auto-rows: minmax(0, 1fr); gap: ${inner}; --mdc-icon-size: ${vh(f.icon)}; }`,
    ".options button { height: 100%; white-space: normal; }",
    ".options button:only-child { grid-column: 1 / -1; }",
    `.options span { flex-direction: column; align-items: center; gap: ${inner}; }`,
    // one that can't be tapped is dimmed, but not the words that say why
    ":is(.item, .pick):disabled span { opacity: 1; }",
    ":is(.item, .pick):disabled :is(.name, .cover, ha-icon) { opacity: 0.6; }",
    // search: the text box, the kinds, and on a small screen a magnifier that goes back to the text box
    `.find { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: ${inner}; }`,
    `.find button { padding: 0 ${vh(f.pad)}; }`,
    `.find input { all: unset; box-sizing: border-box; min-width: 0; height: ${vh(f.touch)}; min-height: 48px; padding: 0 ${vh(f.pad)}; border-radius: ${BLOCK_RADIUS}; background: ${solidBg(pal, pal.track)}; color: ${pal.text}; ${size(f.read)} -webkit-user-select: text; user-select: text; }`,
    `.find input:focus { outline: 0.5vh solid ${pal.text}; outline-offset: -0.5vh; }`,
    `.find input::placeholder { color: ${pal.text}; opacity: 0.8; }`,
    ".small.found .find { display: none; }",
    `.tabs { display: grid; grid-auto-flow: column; grid-auto-columns: auto; gap: 1.2vh; }`,
    ".tabs button { padding: 0 1.5vh; }",
    ".tabs .on, .tabs .on span { text-decoration: underline; text-decoration-thickness: 0.6vh; text-underline-offset: 1vh; }",
    `.pager.kinds.four { grid-template-columns: ${vh(f.touch * 1.6)} minmax(0, 1fr) ${vh(f.touch * 1.3)} ${vh(f.touch * 1.6)}; }`,
    `.pager.turn { grid-template-columns: ${vh(f.touch * 2)} minmax(0, 1fr) ${vh(f.touch * 2)}; --mdc-icon-size: ${vh(f.mediaIcon)}; }`,
    ".bar.full { grid-auto-columns: auto; }", // as wide as their words need
    `.bar .magnify { --mdc-icon-size: ${vh(f.mediaIcon)}; }`,
    // the keyboard is open: only the text box, just above it
    ":host([typing]) { height: auto; }",
    ":host([typing]) .side { display: none; }",
    `.empty { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: ${vh(f.gap)}; text-align: center; }`,
    `.empty button { padding: 0 ${vh(f.pad)}; }`,
  ].join("\n");
};

class SharedDisplayMusicCard extends SharedDisplayCard {
  setConfig(config) {
    if (!isPlayer(config?.entity)) throw new Error("No music player is set");
    this._config = config;
    this._form = formOf(config.device);
    this.shadowRoot.textContent = "";
    this._el("style", "", musicCardCss({ ...DEFAULT_PALETTE, ...config.palette }, this._form, config.no_navbar, config.panel), this.shadowRoot);
    const page = this._el("div", "page", "", this.shadowRoot);
    if (this._small) page.classList.add("small");
    this._input = null;
    if (config.panel === "search") this._drawFind(page);
    if (config.panel) this._side = this._el("div", "side", "", page);
    else {
      this._bar = this._el("div", "bar", "", page);
      this._main = this._el("div", "main", "", page);
      this._now = this._el("div", "now", "", this._main);
      if (!this._small) this._side = this._el("div", "side", "", this._main);
    }
    this._holdFor(page);
    this._reset();
    this._update();
  }

  get _small() { return this._form === FORMS.small; }

  // The player controlled at the moment.
  get _entity() { return music.picked || this._config?.entity; }

  _reset() {
    clearTimeout(this._tick);
    clearTimeout(this._beat);
    clearTimeout(this._hold);
    this._stopScroll();
    this._shown = ""; // the player drawn last
    this._first = 0; // the first speaker shown
    this._kind = 0; // which of the chosen kinds of favourites is shown, and from which one on
    this._from = 0;
    this._library = new Map(); // "kind from": { items, more } or { failed }, read again each time the page opens
    this._queue = { entity: "", data: null }; // see _readQueue; its jump: the song just tapped, see _jump
    this._ahead = 0; // how many songs after the current one the part of the queue shown starts
    this._back = 0; // when it goes back to the current song
    this._menu = null; // the favourite whose menu is open
    this._tapped = null; // { uri, words, busy, until }, what happened to the favourite just tapped
    this._until = 0;
    this._failed = false;
    this._volumes = new Map(); // entity: { level, until }, the volume just chosen
    this._modes = new Map(); // "player shuffle", "player repeat" or the Autoplay switch: { value, until }, what was just chosen
    this._drag = null; // { song, id, x, y, at }, a finger on the progress bar; at: the second it is dragged to, once it has moved
    this._sought = null; // { song, at, was, until, from }, where the song was just dragged to; from: when the player answered
    this._changes = new Map(); // entity: { add, until, failed }, a speaker being added or removed
    this._drawn = {};
    this._learned = null; // see _learn
    this._asked = null; // { words, pages }, what was searched for; pages: what was found of each kind, { items } or { failed }, or null while it is searched for
    if (this._input) this._input.value = "";
    this._unlock();
  }

  set hass(hass) {
    const before = this._hass;
    this._hass = hass;
    if (!this._config) return;
    const same = (key) => before[key] === hass[key];
    if (before && same("connected") && same("entities") && same("devices") && this._watched().every((id) => before.states[id] === hass.states[id])) return;
    this._update();
  }

  connectedCallback() {
    music.cards.add(this);
    document.addEventListener("visibilitychange", this._seen);
    document.fonts.addEventListener("loadingdone", this._refit); // another font is another width
    this._open = false;
    if (this._config?.panel) for (const type of ["location-changed", "hashchange", "popstate"]) window.addEventListener(type, this._follow);
    this._follow();
  }
  // The page always opens on the display's own player.
  disconnectedCallback() {
    music.cards.delete(this);
    document.removeEventListener("visibilitychange", this._seen);
    document.fonts.removeEventListener("loadingdone", this._refit);
    for (const type of ["location-changed", "hashchange", "popstate"]) window.removeEventListener(type, this._follow);
    if (!this._config?.panel) music.picked = "";
    this._reset();
  }

  // A pop-up's card stays on the page while it is closed. It then does nothing, and starts afresh each time it opens.
  _follow = () => {
    const panel = this._config?.panel, open = !panel || location.hash === MUSIC_PANELS[panel]?.hash;
    if (open === this._open) return;
    this._open = open;
    if (panel) this._reset();
    if (open) covers.failed.clear();
    this._update();
  };

  _stateOf(entity) { return this._hass?.states[entity]; }
  get _state() { return this._stateOf(this._entity); }
  _can(entity, what) { return !!((this._stateOf(entity)?.attributes.supported_features || 0) & CAN[what]); }

  // The display's own player first, then the others it offers. Without others there is no list.
  _players() {
    const own = this._config.entity, all = musicPlayers(this._config, this._hass), others = all.filter((x) => x.entity !== own);
    return others.length ? [all.find((x) => x.entity === own) || { entity: own, name: this._stateOf(own)?.attributes.friendly_name || own }, ...others] : [];
  }
  // With "all" or an area, any player can become available, so every one of them counts.
  _watched() {
    const c = this._config, ids = c.players_from === "area" || c.players_from === "all" ? Object.keys(this._hass.entities || {}).filter((id) => this._hass.entities[id].platform === "music_assistant") : (c.players || []).map((x) => x.entity);
    return [c.entity, this._entity, this._autoplay, ...ids];
  }

  // The Autoplay switch of the queue that is playing: a speaker that plays in the display's own group uses the group's.
  get _autoplay() {
    const own = this._config.entity, queue = (id) => this._stateOf(id)?.attributes.active_queue, player = queue(this._entity) && queue(this._entity) === queue(own) ? own : this._entity, entities = this._hass.entities;
    if (!this._found || this._found.entities !== entities || this._found.player !== player) this._found = { entities, player, id: autoplaySwitch(this._hass, player) };
    return this._found.id;
  }

  // Holding anything but a button opens the details of the speaker under the finger, or of the player the page controls.
  _holdFor(box) {
    const stop = () => clearTimeout(this._hold);
    box.addEventListener("pointerdown", (ev) => {
      stop();
      if (ev.target.closest("button:enabled:not(.pick), input")) { this._held = false; return; }
      const entityId = ev.target.closest(".row")?.dataset.entity || this._entity;
      this._held = false;
      this._hold = setTimeout(() => { this._held = true; this.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId } })); }, HOLD_MS);
    });
    for (const type of ["pointerup", "pointercancel", "pointerleave"]) box.addEventListener(type, stop);
    box.addEventListener("contextmenu", (ev) => { if (!ev.target.closest("input")) ev.preventDefault(); });
  }

  // Draws a part of the page again when something other than a volume changed in it; volumes are only written.
  _update() {
    clearTimeout(this._tick);
    if (!this._hass || !this._config || !this.isConnected || !this._open) return;
    const now = Date.now(), players = this._players(), ids = [this._config.entity, ...players.map((x) => x.entity)];
    if (!ids.includes(this._entity)) music.picked = ""; // no longer offered
    if (this._shown !== this._entity) { this._shown = this._entity; this._until = 0; this._failed = false; }
    const real = musicKind(this._state);
    if (real === "playing" || real === "unavailable") { this._until = 0; this._failed = false; }
    else if (this._until && now >= this._until) { this._until = 0; this._failed = true; }
    for (const chosen of [this._volumes, this._modes]) for (const [id, v] of chosen) if (now >= v.until) chosen.delete(id);
    for (const [id, c] of this._changes) {
      if (this._members().includes(id) === c.add || (c.failed && now >= c.until)) this._changes.delete(id);
      else if (now >= c.until) Object.assign(c, { failed: true, until: now + SAID_MS });
    }
    if (this._tapped && !this._tapped.busy && now >= this._tapped.until) this._tapped = null;
    if (this._back && now >= this._back) this._back = this._ahead = 0;
    if (this._landed(now, real)) return this._goTo(""); // a small screen: back to what is playing
    const online = this._hass.connected !== false, panel = this._config.panel;
    if (panel === "speakers") this._part("side", this._side, this._speakers(players, online), (v) => this._drawSpeakers(v));
    if (panel === "modify") this._part("side", this._side, this._modify(players, online), (v) => this._drawModify(v));
    if (panel === "favorites" && this._config.favorites?.length) this._part("side", this._side, this._favorites(online && real !== "unavailable" && !this._empty(this._entity)), (v) => this._drawFavorites(v));
    if (panel === "search") this._part("side", this._side, this._results(online && real !== "unavailable" && !this._empty(this._entity)), (v) => this._drawSearch(v));
    const again = panel && panel !== "queue" ? 0 : this._readQueue(real, online);
    if (panel === "queue") this._part("side", this._side, this._songs(real, online), (v) => this._drawQueue(v));
    if (!panel) this._updatePage(players, online, real);
    this._writeVolumes();
    const next = [again, this._until, this._back, this._tapped?.until, this._queue.jump?.until, ...[...this._volumes.values(), ...this._modes.values(), ...this._changes.values()].map((x) => x.until)].filter(Boolean);
    if (next.length) this._tick = setTimeout(() => this._update(), Math.max(50, Math.min(...next) - now + 20));
  }

  _updatePage(players, online, real) {
    const s = this._state, a = s?.attributes || {}, mode = musicMode(s, this._queue.data), split = mode === "queue" && !this._small;
    this._main.classList.toggle("split", split);
    if (this._side) this._side.hidden = !split;
    if (split) this._part("side", this._side, this._songs(real, online), (v) => this._drawQueue(v));
    const panels = [this._config.favorites?.length && "favorites", this._config.search && "search", mode === "queue" && this._small && "queue", players.length && "speakers"].filter(Boolean), auto = this._stateOf(this._autoplay), order = this._order();
    this._part("bar", this._bar, { panels, auto: auto && !this._small && { on: (this._modes.get(this._autoplay)?.value ?? auto.state) === "on", ready: online && ["on", "off"].includes(auto.state) && !["unavailable", "off"].includes(real) && !this._empty(this._entity) && order.queued && order.repeat === "off" }, clear: !this._small && this._can(this._entity, "clear") && { ready: online && real !== "unavailable" && !!this._queue.data?.total && !this._queue.jump?.busy } }, (v) => this._drawBar(v)); // a small screen has no room for these two
    const kind = this._until ? "starting" : real;
    // Music Assistant ends a pause after about 30 seconds and then says "idle", but keeps the track: Play goes on with it
    const empty = this._empty(this._entity), current = ["playing", "paused", "starting"].includes(real) || (real === "idle" && !empty && !this._failed) || (this._until && a.media_title);
    const jump = this._queue.jump?.busy ? { kind: "starting", title: this._queue.jump.name, artist: this._queue.jump.by, art: this._queue.jump.art, jumping: true } : {}; // not every song it passes
    const seek = !this._small && current && !empty && !jump.jumping && this._length(); // a small screen has no room for it
    if (this._drag && (!seek || !online || real !== "playing" || this._drag.song !== this._song)) this._drag = null;
    if (!this._drag) this._part("now", this._now, { // not under the finger
      kind, length: seek || 0, mode, online, failed: this._failed, empty, whole: this._wholeGroup(),
      name: players.find((x) => x.entity === this._entity)?.name || a.friendly_name || this._entity,
      title: current ? a.media_title || "" : "", artist: current ? a.media_artist || "" : "", art: current ? musicArt(s) : "",
      can: a.supported_features || 0, volume: typeof a.volume_level === "number", ...order, ...jump,
    }, (v) => this._drawNow(v));
    this._writeSeek();
  }

  _part(key, box, view, draw) {
    const drawn = JSON.stringify(view);
    if (drawn === this._drawn[key]) return;
    this._drawn[key] = drawn;
    box.textContent = "";
    draw(view);
  }

  // Opens a pop-up by its address; "" closes the one that is open.
  _goTo(hash) {
    history.pushState(null, "", location.pathname + location.search + hash);
    window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } })); // how Home Assistant says so itself
  }

  _drawBar({ panels, auto, clear }) {
    this._bar.hidden = !panels.length && !auto && !clear;
    this._bar.classList.toggle("full", panels.includes("search") || !!clear);
    for (const panel of panels) {
      const { name, icon, hash } = MUSIC_PANELS[panel], open = () => this._goTo(hash);
      if (panel === "search" && this._small) this._iconButton(this._bar, icon, name, "second magnify", true, open); // no room for the word
      else this._button(this._bar, name, "second", true, open);
    }
    // Music Assistant doesn't take it while repeat is on
    if (auto) this._button(this._bar, "Autoplay", auto.on ? "" : "second", auto.ready, () => this._choose(this._autoplay, auto.on ? "off" : "on", "switch", auto.on ? "turn_off" : "turn_on", this._autoplay)).setAttribute("aria-pressed", auto.on);
    if (clear) this._button(this._bar, "Clear queue", "second", clear.ready, () => this._clear());
  }

  // Music Assistant also stops the music, and turns shuffle off.
  async _clear() {
    if (this._held) return;
    this._ahead = this._back = 0;
    if (await this._call("media_player", "clear_playlist", this._entity)) for (const card of music.cards) { card._queue.due = true; card._update(); }
  }

  _drawNow(v) {
    const box = this._now, art = this._el("div", "art", "", box), info = this._el("div", "info", "", box);
    box.className = `now ${v.kind}`;
    this._cover(art, v.art, v.mode === "radio" ? "mdi:radio" : "mdi:music");
    const who = this._el("div", "who", "", info);
    this._el("span", "name", v.name, who);
    this._el("span", "state", ` · ${MUSIC_WORDS[v.kind]}`, who);
    if (v.kind !== "unavailable") {
      const title = this._line("title", v.empty ? "No speakers. Add one to play" : v.title || (v.kind === "starting" ? "Starting…" : v.failed ? "It didn't start. Try again" : v.kind === "playing" ? "Playing" : "Nothing playing"), info);
      if (v.artist && v.mode === "queue" && !this._small) { // one line, which leaves the cover more room
        this._el("span", "heard", ", ", title);
        const by = this._el("span", "artist", "", title);
        this._el("span", "", " | ", by).setAttribute("aria-hidden", true);
        by.append(v.artist);
      } else if (v.artist && !(v.whole && this._small)) this._line("artist", v.artist, info);
      if (v.whole) this._el("div", "whole", "Controls the whole group", info);
    }
    const entity = this._entity, can = (what) => !!(v.can & CAN[what]), run = (service) => () => this._call("media_player", service, entity);
    const ready = v.online && v.kind !== "unavailable", on = ready && v.kind !== "off" && !v.empty && !v.jumping && v.mode !== "radio"; // a station has nothing to skip to
    if (v.length) this._drawSeek(info, v.length, ready && v.kind === "playing" && can("seek"));
    const controls = this._el("div", "controls", "", info), ordered = on && v.queued;
    this._modeButton(controls, v.shuffle ? "mdi:shuffle" : "mdi:shuffle-disabled", `Shuffle ${v.shuffle ? "on" : "off"}`, v.shuffle, ordered && can("shuffle"), () => this._setMode("shuffle", (x) => !x.shuffle));
    this._iconButton(controls, "mdi:skip-previous", "Previous", "second", on && can("previous"), run("media_previous_track"));
    if (v.kind === "playing") {
      const stops = !can("pause");
      this._iconButton(controls, stops ? "mdi:stop" : "mdi:pause", stops ? "Stop" : "Pause", "", ready, run(stops ? "media_stop" : "media_pause"));
    } else this._iconButton(controls, "mdi:play", "Play", "", ready && !v.empty && v.kind !== "starting" && can("play"), () => this._play());
    this._iconButton(controls, "mdi:skip-next", "Next", "second", on && can("next"), run("media_next_track"));
    this._modeButton(controls, REPEAT[v.repeat][0], `Repeat ${v.repeat}`, v.repeat !== "off", ordered && can("repeat"), () => this._setMode("repeat", (x) => REPEAT[x.repeat][1]));
    if (v.volume && can("volume")) this._volumeButtons(this._el("div", "volume", "", info), entity, ready, "Volume ");
  }

  // A line that scrolls when its text doesn't fit. Returns the element for the text.
  _line(cls, text, parent) {
    const line = this._el("div", cls, "", parent), words = this._el("span", "", text, this._el("span", "run", "", line));
    this._fits ||= new ResizeObserver((all) => { for (const { target } of all) { if (target.isConnected) this._scroll(target); else this._fits?.unobserve(target); } });
    this._fits.observe(line);
    return words;
  }

  // Its start stands still, it moves left up to its end, stands still again, and moves on while its start comes in from the right.
  _scroll(line) {
    const run = line.firstChild, words = run.firstChild, room = line.clientWidth, key = line.classList[0], was = this._scrolls.get(key);
    const width = words.getBoundingClientRect().width, text = words.textContent;
    if (was?.line === line && was.width === width && was.room === room) return;
    was?.move.cancel();
    this._scrolls.delete(key);
    words.nextSibling?.remove();
    line.classList.remove("moves");
    if (!room || width <= room + 1 || document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) return; // it then ends in "…"
    line.classList.add("moves");
    const copy = this._el("span", "copy", "", run);
    copy.setAttribute("aria-hidden", true);
    copy.append(words.cloneNode(true));
    const all = copy.getBoundingClientRect().width, end = width - room, speed = (innerHeight * SCROLL_SPEED) / 100000; // pixels a millisecond
    const there = SCROLL_HOLD_MS + end / speed, on = there + SCROLL_HOLD_MS, time = on + (all - end) / speed, at = (x) => `translateX(${-x}px)`;
    const move = run.animate([{ transform: at(0) }, { transform: at(0), offset: SCROLL_HOLD_MS / time }, { transform: at(end), offset: there / time }, { transform: at(end), offset: on / time }, { transform: at(all) }], { duration: time, iterations: Infinity });
    // drawn again with the same text: it goes on where it was
    const start = was?.text === text && was.width === width && was.room === room ? was.start : document.timeline.currentTime;
    move.startTime = start;
    this._scrolls.set(key, { line, text, width, room, start, move });
  }

  _stopScroll() {
    this._fits?.disconnect();
    this._fits = null;
    for (const x of this._scrolls?.values() || []) x.move.cancel();
    this._scrolls = new Map(); // "title" or "artist": the text that moves, see _scroll
  }

  // Nothing moves while the screen is off. Seen again, a text begins at its start.
  _seen = () => {
    for (const x of this._scrolls.values()) { x.move.cancel(); x.line = null; x.text = null; }
    this._refit();
  };
  _refit = () => { for (const run of this.shadowRoot.querySelectorAll(".run")) this._scroll(run.parentNode); };

  get _song() { const a = this._state?.attributes || {}; return `${this._entity} ${a.active_queue} ${a.media_content_id} ${a.media_title}`; }

  // The song's length in seconds, or 0 when there is nothing to show a place in: a station, or a source that doesn't say.
  _length() {
    const a = this._state?.attributes || {};
    return !LIVE.test(a.media_content_id) && a.media_duration > 0 && Number.isFinite(a.media_position) ? Math.floor(a.media_duration) : 0;
  }

  // Where the song is, in seconds. Home Assistant says where it was at a certain time; while it plays, the rest is counted here.
  _place() {
    const a = this._state?.attributes || {}, now = Date.now(), s = this._sought;
    if (this._drag?.at !== undefined) return this._drag.at;
    const playing = musicKind(this._state) === "playing";
    if (s && !s.from && s.was !== a.media_position_updated_at) { s.from = now; s.until = now + SOUGHT_MS; }
    if (s && (now >= s.until || s.song !== this._song || (s.from && !playing))) this._sought = null;
    if (this._sought) return Math.min(this._length(), s.at + (s.from ? (now - s.from) / 1000 : 0));
    const since = playing ? (now - Date.parse(a.media_position_updated_at)) / 1000 || 0 : 0;
    return Math.min(this._length(), Math.max(0, a.media_position + since));
  }

  // Only by dragging: seeking while paused would start the music, so that isn't offered.
  _drawSeek(box, length, able) {
    const row = this._el("div", "seek", "", box), total = timerText(length);
    const at = this._el("div", "at", "", row), track = this._el("div", able ? "track able" : "track", "", row);
    this._el("div", "played", "", this._el("div", "line", "", track));
    this._el("div", "knob", "", track);
    this._el("div", "length", total, row);
    at.style.minWidth = `${total.length}ch`; // the bar doesn't move while the time changes
    for (const [k, v] of Object.entries({ role: "slider", "aria-label": "Place in the song", "aria-valuemin": 0, "aria-valuemax": length, "aria-disabled": !able })) track.setAttribute(k, v);
    if (!able) return;
    track.tabIndex = 0;
    const drop = () => { this._drag = null; this._update(); };
    track.addEventListener("pointerdown", (ev) => {
      ev.stopPropagation(); // holding it doesn't open the details
      if (this._drag || ev.button) return;
      this._held = false;
      this._drag = { song: this._song, id: ev.pointerId, x: ev.clientX, y: ev.clientY };
      try { track.setPointerCapture(ev.pointerId); } catch {} // gone already
    });
    track.addEventListener("pointermove", (ev) => {
      const d = this._drag;
      if (d?.id !== ev.pointerId) return;
      const x = Math.abs(ev.clientX - d.x), y = Math.abs(ev.clientY - d.y);
      if (d.at === undefined && y > DRAG_PX && y >= x) return drop(); // up or down
      if (d.at === undefined && x <= DRAG_PX) return;
      const r = track.getBoundingClientRect();
      d.at = Math.round(Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)) * (length - 1)); // not its very end: Music Assistant may be a second ahead
      this._writeSeek();
    });
    track.addEventListener("pointerup", (ev) => {
      if (this._drag?.id !== ev.pointerId) return;
      const { at: to } = this._drag;
      drop();
      if (to !== undefined) this._seek(to);
    });
    track.addEventListener("pointercancel", (ev) => { if (this._drag?.id === ev.pointerId) drop(); });
    for (const type of ["touchstart", "mousedown"]) track.addEventListener(type, (ev) => ev.stopPropagation(), { passive: true }); // not a swipe to another page
    track.addEventListener("keydown", (ev) => {
      const by = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 }[ev.key];
      if (!by) return;
      ev.preventDefault();
      this._seek(Math.round(Math.min(length - 1, Math.max(0, this._place() + by))));
    });
  }

  async _seek(at) {
    const sought = (this._sought = { song: this._song, at, was: this._state?.attributes.media_position_updated_at, until: Date.now() + SEEK_MS });
    this._writeSeek();
    if (!(await this._call("media_player", "media_seek", this._entity, { seek_position: at })) && this._sought === sought) { this._sought = null; this._writeSeek(); }
  }

  // Writes the time and moves the bar, each second while the song plays. Nothing is drawn again or asked for that.
  _writeSeek() {
    clearTimeout(this._beat);
    const row = this.isConnected && this._open && this._now?.querySelector(".seek");
    if (!row) return;
    const place = this._place(), length = this._length(), part = `${length ? Math.min(100, (100 * place) / length) : 0}%`, said = timerText(Math.floor(place)), track = row.querySelector(".track");
    row.querySelector(".at").textContent = said;
    row.querySelector(".played").style.width = row.querySelector(".knob").style.left = part;
    track.setAttribute("aria-valuenow", Math.floor(place));
    track.setAttribute("aria-valuetext", `${said} of ${timerText(length)}`);
    if (musicKind(this._state) === "playing") this._beat = setTimeout(() => this._writeSeek(), 1000 - ((place * 1000) % 1000) + 10);
  }

  // Shuffle and repeat belong to Music Assistant's queue, so other sources don't have them, and something live has no use for them.
  _order() {
    const a = this._state?.attributes || {}, get = (key) => this._modes.get(`${this._entity} ${key}`)?.value ?? a[key], repeat = get("repeat");
    return { shuffle: get("shuffle") === true, repeat: Object.hasOwn(REPEAT, repeat) ? repeat : "off", queued: !!a.active_queue && !LIVE.test(a.media_content_id) };
  }

  // Each state has its own icon, so the colour isn't all that tells them apart.
  _modeButton(parent, icon, label, on, enabled, run) { return this._iconButton(parent, icon, label, on ? "mode" : "mode second", enabled, run); }

  // Quick taps follow on from each other, as with the volume.
  _setMode(key, next) {
    const value = next(this._order());
    this._choose(`${this._entity} ${key}`, value, "media_player", `${key}_set`, this._entity, { [key]: value });
  }

  async _choose(id, value, ...action) {
    const chosen = { value, until: Date.now() + VOLUME_MS };
    this._modes.set(id, chosen);
    this._update();
    if (!(await this._call(...action)) && this._modes.get(id) === chosen) { this._modes.delete(id); this._update(); }
  }

  // A cover, or the icon when there is none or it can't be loaded.
  _cover(box, art, icon) {
    const noArt = () => { box.textContent = ""; this._icon(box, icon); };
    const show = (src) => {
      box.textContent = "";
      const img = this._el("img", "", "", box);
      img.alt = "";
      img.referrerPolicy = "no-referrer";
      img.addEventListener("error", noArt);
      img.src = src;
    };
    const found = art?.url ? covers.found.get(art.url) : art;
    if (found) return show(found);
    noArt();
    if (art?.url) this._findCover(art).then((src) => { if (src && box.isConnected) show(src); });
  }

  // Looks for a cover at Music Assistant, and then at its own address if that is allowed. What was found or not is remembered, because the
  // queue is drawn again and again.
  async _findCover({ url, from }) {
    const { music_address: address, picture_hosts: hosts } = this._config, tried = new Set();
    const look = async () => {
      for (const id of this._watched()) { const p = providerOf(this._stateOf(id)?.attributes.media_content_id); if (p) covers.providers.add(p); }
      for (const src of await coverAddresses(url, [...new Set([...from, ...covers.providers])], address)) {
        if (tried.has(src)) continue;
        tried.add(src);
        if (await loads(src)) { covers.loaded++; return src; }
      }
      return "";
    };
    if (covers.failed.get(url) === covers.providers.size) return "";
    let src = await look();
    if (!src && (await this._learn())) src = await look();
    if (!src) {
      const allowed = favoriteArt(url, hosts);
      if (allowed && (await loads(allowed))) src = allowed;
      covers.failed.set(url, covers.providers.size);
      if (!covers.loaded && !covers.warned && covers.failed.size > 2) {
        covers.warned = true;
        console.warn("Shared Display: no cover could be loaded through Music Assistant. Check its address in the setup, and whether it was updated");
      }
    }
    if (src) covers.found.set(url, src);
    return src;
  }

  // A favourite's address often only says "library". If no provider seen so far has its cover, one small search shows which there are. Only while
  // Favourites or Search is open, and once each time (or for each search). True when it found another.
  _learn() {
    if (!this._open || !["favorites", "search"].includes(this._config.panel)) return false;
    return (this._learned ||= (async () => {
      const before = covers.providers.size, name = this._asked?.words || [...this._library.values()].flatMap((x) => x.items || [])[0]?.name;
      if (!name || !globalThis.crypto?.subtle) return false;
      try {
        const { response } = await this._hass.callService("music_assistant", "search", { config_entry_id: await this._server(), name, media_type: ["track"], limit: 5 }, undefined, false, true);
        for (const x of response.tracks || []) coverOf(x, this._config);
      } catch (e) {
        console.warn("Shared Display: the providers could not be read", e);
      }
      return covers.providers.size > before;
    })());
  }

  // A favourite or a song in the queue: its cover, its name and a line under it.
  _lines(box, { name, art }, icon, sub) {
    this._cover(this._el("span", "cover", "", box), art, icon);
    const lines = this._el("span", "lines", "", box);
    this._el("span", "name", name, lines);
    if (sub) this._el("span", "sub", sub, lines);
  }

  _volumeButtons(box, entity, ready, word) {
    this._iconButton(box, "mdi:volume-minus", "Volume down", "second", ready, () => this._setVolume(entity, false));
    const level = this._el("div", "level", "", box);
    level.dataset.volume = entity;
    level.dataset.word = word;
    this._iconButton(box, "mdi:volume-plus", "Volume up", "second", ready, () => this._setVolume(entity, true));
  }

  _writeVolumes() {
    for (const box of this.shadowRoot.querySelectorAll("[data-volume]")) {
      const id = box.dataset.volume, a = this._stateOf(id)?.attributes || {}, chosen = this._volumes.get(id);
      box.textContent = a.is_volume_muted && !chosen ? "Muted" : `${box.dataset.word}${Math.round(100 * (chosen?.level ?? a.volume_level ?? 0))}%`;
    }
  }

  // Music Assistant can take several seconds to start, so the page says so and ignores more taps until then.
  async _play() {
    if (this._until) return;
    const entity = this._entity, until = (this._until = Date.now() + MUSIC_WAIT_MS);
    this._failed = false;
    this._update();
    if (!(await this._call("media_player", "media_play", entity)) && this._until === until) { this._until = 0; this._update(); }
  }

  // Quick taps add up: each one counts from the volume just chosen, not from the one the player last reported.
  async _setVolume(entity, up) {
    const a = this._stateOf(entity)?.attributes || {};
    const chosen = { level: volumeStep(this._volumes.get(entity)?.level ?? a.volume_level, up), until: Date.now() + VOLUME_MS };
    this._volumes.set(entity, chosen);
    this._update();
    if (up && a.is_volume_muted) this._call("media_player", "volume_mute", entity, { is_volume_muted: false });
    if (!(await this._call("media_player", "volume_set", entity, { volume_level: chosen.level })) && this._volumes.get(entity) === chosen) { this._volumes.delete(entity); this._update(); }
  }

  /* -- Speakers. They are added to and removed from the display's own player, whichever player the page controls at the moment. -- */

  _members() {
    const list = this._stateOf(this._config.entity)?.attributes.group_members;
    return Array.isArray(list) ? list.filter((id) => id !== this._config.entity) : [];
  }
  _isGroup(entity) { return this._stateOf(entity)?.attributes.mass_player_type === "group"; }
  _empty(entity) {
    return this._isGroup(entity) && this._stateOf(entity).attributes.group_members?.length === 0 && musicKind(this._stateOf(entity)) !== "unavailable";
  }
  // While a group plays, play, pause and skip on one of its members act on all of it. Only then does a member list the others.
  _wholeGroup() { return !this._isGroup(this._entity) && (this._state?.attributes.group_members?.length || 0) > 1; }

  _control(entity) {
    music.picked = entity === this._config.entity ? "" : entity;
    for (const card of music.cards) card._update();
  }

  // What both lists show of a speaker. `joins`: it can be added or removed.
  _speaker({ entity, name }, members) {
    const own = this._config.entity, kind = musicKind(this._stateOf(entity)), inGroup = members.includes(entity);
    return { entity, name, kind, inGroup, joins: entity !== own && !this._isGroup(entity) && this._can(own, "group") && (inGroup || kind !== "unavailable") };
  }
  // The part of a list that fits.
  _paged(items, online) {
    const size = this._form.music.rows, last = Math.max(0, Math.floor((items.length - 1) / size) * size);
    this._first = Math.min(this._first, last);
    return { online, size, first: this._first, last, items: items.slice(this._first, this._first + size) };
  }
  _rows(v) {
    const rows = this._el("div", "rows", "", this._side);
    rows.style.gridTemplateRows = `repeat(${v.size}, minmax(0, 1fr))`;
    return rows;
  }
  _turn = (by) => () => { this._first += by; this._update(); };

  // Speakers: which one the page controls, and how loud each is.
  _speakers(players, online) {
    const own = this._config.entity, members = this._members(), list = players.map((x) => this._speaker(x, members)), change = list.some((x) => x.joins);
    return this._paged(list.map(({ entity, name, kind }) => ({
      entity, name, kind, picked: entity === this._entity, change: change && entity === own,
      volume: typeof this._stateOf(entity)?.attributes.volume_level === "number" && this._can(entity, "volume") && kind !== "unavailable",
    })), online);
  }

  _drawSpeakers(v) {
    const rows = this._rows(v);
    for (const x of v.items) {
      const row = this._el("div", "row", "", rows), ready = v.online && x.kind !== "unavailable";
      row.dataset.entity = x.entity;
      const pick = this._button(row, "", "pick", ready, () => { if (!this._held) this._control(x.entity); });
      pick.setAttribute("aria-label", `Control ${x.name}`);
      pick.setAttribute("aria-pressed", x.picked);
      this._icon(pick.firstChild, x.picked ? "mdi:radiobox-marked" : "mdi:radiobox-blank");
      const words = this._el("span", "words", "", pick.firstChild);
      this._el("span", "name", x.name, words);
      this._el("span", "what", MUSIC_WORDS[x.kind], words);
      if (x.change) this._button(row, "Modify", "join second", v.online, () => this._goTo(MUSIC_PANELS.modify.hash)).style.gridColumn = this._small ? 2 : 1;
      if (x.volume) { const box = this._el("div", "level3", "", row); box.style.gridColumn = this._small ? 3 : 2; this._volumeButtons(box, x.entity, ready, ""); }
    }
    if (!v.last) return;
    const pager = this._el("div", "pager", "", this._side);
    this._button(pager, "Back", "second", v.first > 0, this._turn(-v.size));
    this._el("div", "", `${v.first / v.size + 1} of ${v.last / v.size + 1}`, pager);
    this._button(pager, "Next", "second", v.first < v.last, this._turn(v.size));
  }

  // Modify: the speakers that can be added to or removed from the display's own player.
  _modify(players, online) {
    const members = this._members();
    return this._paged(players.map((x) => this._speaker(x, members)).filter((x) => x.joins).map(({ entity, name, kind, inGroup }) => {
      const change = this._changes.get(entity);
      return { entity, name, kind, inGroup, busy: !!change && !change.failed, add: change?.add, failed: !!change?.failed };
    }), online);
  }

  _drawModify(v) {
    if (v.items.length) {
      const rows = this._rows(v);
      for (const x of v.items) {
        const row = this._el("div", "row member", "", rows), words = this._el("div", "words", "", row);
        row.dataset.entity = x.entity;
        this._el("div", "name", x.name, words);
        this._el("div", "what", x.failed ? NOT_DONE[x.add ? 0 : 1] : MUSIC_WORDS[x.kind], words);
        const word = x.busy ? (x.add ? "Adding…" : "Removing…") : x.inGroup ? "Remove" : x.kind === "off" ? "Add & Turn On" : "Add";
        this._button(row, word, x.inGroup ? "join second" : "join", v.online && !x.busy, () => this._join(x.entity, !x.inGroup));
      }
    } else this._el("div", "", "No speakers to add or remove", this._el("div", "empty", "", this._side));
    const bottom = v.last ? this._el("div", "pager kinds", "", this._side) : this._side;
    if (v.last) this._iconButton(bottom, "mdi:chevron-left", "Previous speakers", "second", v.first > 0, this._turn(-v.size));
    this._button(bottom, "Back", "second", true, () => this._goTo(MUSIC_PANELS.speakers.hash));
    if (v.last) this._iconButton(bottom, "mdi:chevron-right", "More speakers", "second", v.first < v.last, this._turn(v.size));
  }

  // Music Assistant says "done" even when it skipped a speaker, so only the group's own list tells (see _update). A speaker is removed by
  // asking the speaker itself: the same request to the group would end the music for everyone.
  async _join(entity, add) {
    if (entity === this._config.entity || (this._changes.has(entity) && !this._changes.get(entity).failed)) return;
    const change = { add, until: Date.now() + MUSIC_WAIT_MS, failed: false };
    this._changes.set(entity, change);
    this._update();
    const done = add ? await this._call("media_player", "join", this._config.entity, { group_members: [entity] }) : await this._call("media_player", "unjoin", entity);
    if (!done && this._changes.get(entity) === change) { Object.assign(change, { failed: true, until: Date.now() + SAID_MS }); this._update(); }
  }

  /* -- The queue: to look at and jump ahead in; Home Assistant can't move or remove a song in it -- */

  // Reads the queue once when the page or pop-up opens, when another player is chosen and when something was added here; then when the song changes,
  // and when shuffle, repeat or Autoplay does, as that changes the order or what is in it. After a change it is read again once things have settled
  // (SETTLE_MS). While music plays or is paused also every 30 seconds; otherwise what was read last stays, or it is tried again if that failed.
  // Gives the time of the next read.
  _readQueue(real, online) {
    const entity = this._entity, a = this._state?.attributes || {}, now = Date.now(), is = `${a.active_queue} ${a.media_content_id} ${a.media_title} ${a.shuffle} ${a.repeat} ${this._stateOf(this._autoplay)?.state}`;
    if (this._queue.entity !== entity) { this._queue = { entity, data: null, due: true }; this._ahead = 0; }
    const q = this._queue, turned = q.data && this._ahead !== q.data.ahead, live = real === "playing" || real === "starting" || (real === "paused" && q.data?.total > 1);
    if (!a.active_queue) { Object.assign(q, { data: null, due: true }); return 0; } // unavailable, nothing, or something that doesn't come from Music Assistant's queue
    if (q.is !== is) Object.assign(q, { is, due: true, settle: q.is || live ? SETTLE_MS.map((ms) => now + ms) : [] }); // not when the page opens on a player that doesn't play
    if (now >= q.settle[0]) Object.assign(q, { due: true, settle: q.settle.filter((at) => at > now) });
    if (online && !q.busy && !q.jump?.busy && (q.due || turned || ((live || !q.data) && now >= q.next))) {
      Object.assign(q, { busy: true, due: false });
      this._loadQueue(q, entity);
    }
    if (q.busy || q.jump?.busy || !online) return 0;
    return live || !q.data ? Math.min(q.next, ...q.settle) : q.settle[0] || 0;
  }

  async _loadQueue(q, entity) {
    const limit = this._side ? this._form.music.items : 0, ahead = this._ahead, hass = this._hass; // a small screen's page only needs to know how long it is
    const read = async (offset) => (await hass.callService("music_assistant", "get_queue", { limit, offset }, { entity_id: entity }, false, true)).response[entity];
    try {
      let at = q.data?.index || 0, x = await read(at + ahead);
      if (limit && (x.current_index || 0) !== at) x = await read((at = x.current_index || 0) + ahead);
      const songs = (x.queue_items || []).map(({ name, media_item: m, queue_item_id: id }) => ({ id, name: String(m?.name || name || ""), by: (Array.isArray(m?.artists) ? m.artists : []).map((y) => y?.name).filter(Boolean).join(", "), art: coverOf(m, this._config) }));
      // Repeat takes the songs that Autoplay added out of the queue. If only the current one is left, its list stays until another song plays.
      // Not when Autoplay itself was turned off. Its switch also says off while repeat is on, so both are looked at
      const ended = this._stateOf(this._autoplay)?.state === "off" && this._state?.attributes.repeat === "off";
      const last = q.data, id = x.current_item?.queue_item_id, kept = !ended && x.items === 1 && !!id && last?.id === id && (last.total > 1 || last.kept);
      q.data = { total: x.items || 0, index: x.current_index || 0, ahead, songs, id, kept };
      if (limit && ahead && !songs.length) this._ahead = 0; // it became shorter
    } catch (e) {
      console.warn("Shared Display: the queue could not be read", e);
      if (this._queue === q) this._ahead = q.data?.ahead || 0;
    }
    if (this._queue !== q) return; // the page was closed or another player chosen meanwhile
    Object.assign(q, { busy: false, next: Date.now() + QUEUE_MS });
    this._update();
  }

  _songs(real, online) {
    const d = this._queue.data, size = this._form.music.items;
    return d && (d.total > 1 || d.kept) ? { ...d, size, online, real, jump: this._queue.jump && { id: this._queue.jump.id, words: this._queue.jump.words }, ready: online && !this._queue.jump?.busy && !this._empty(this._entity) && this._can(this._entity, "next"), more: d.index + d.ahead + size < d.total } : { none: true, loading: !!this._queue.busy };
  }

  _drawQueue(v) {
    if (v.none) { this._el("div", "", v.loading ? "Loading…" : "No queue", this._el("div", "empty", "", this._side)); return; }
    const top = this._el("div", "pager kinds", "", this._side), go = (by) => () => { this._ahead = Math.max(0, this._ahead + by); this._back = this._ahead ? Date.now() + AHEAD_MS : 0; this._update(); };
    this._iconButton(top, "mdi:chevron-left", "Back", "second", v.online && v.ahead > 0, go(-v.size));
    this._el("div", "", `Song ${v.index + 1} of ${v.total}`, top);
    this._iconButton(top, "mdi:chevron-right", "Next", "second", v.online && v.more, go(v.size));
    const rows = this._el("div", "rows", "", this._side);
    rows.style.gridTemplateRows = `repeat(${v.size}, minmax(0, 1fr))`;
    v.songs.forEach((x, i) => {
      const current = !v.ahead && !i, state = v.real === "playing" ? "Playing now" : MUSIC_WORDS[v.real];
      const box = current ? this._el("span", "", "", this._el("div", "item entry current", "", rows)) : this._button(rows, "", "item entry", v.ready && !!x.id, () => this._jump(x, v.index + v.ahead + i)).firstChild;
      this._lines(box, x, "mdi:music", current ? [state, x.by].filter(Boolean).join(" · ") : v.jump?.id === x.id && x.id ? v.jump.words : x.by);
    });
  }

  // Jumps to a song further on. Home Assistant has no action for that, but Music Assistant makes one jump of quick presses of Next: each
  // moves on at once, and only the last song is played, a second later. The song is looked up again first: the queue may have moved on.
  async _jump(song, at) {
    const q = this._queue, entity = this._entity, hass = this._hass;
    if (this._held || q.jump?.busy) return;
    const jump = (q.jump = { ...song, busy: true, words: "Starting…" }), read = async (limit, offset) => (await hass.callService("music_assistant", "get_queue", { limit, offset }, { entity_id: entity }, false, true)).response[entity];
    this._back = 0;
    this._update();
    let steps = 0, there = false;
    try {
      const x = await read(1, at);
      steps = x.queue_items?.[0]?.queue_item_id === song.id ? at - (x.current_index || 0) : 0;
      for (let i = 0; i < steps; i++) if (!(await this._call("media_player", "media_next_track", entity))) break;
      there = steps > 0 && (await read(0, 0)).current_item?.queue_item_id === song.id;
    } catch (e) {
      console.warn("Shared Display: could not jump in the queue", e);
      steps = 1;
    }
    if (this._queue !== q) return; // the page was closed or another player chosen meanwhile
    if (there) Object.assign(jump, { landed: Date.now(), until: Date.now() + LAND_MS });
    else this._endJump(steps > 0);
    this._update();
  }

  // After a jump it waits for the music: a player that was paused needs a few seconds. True when a pop-up is to close.
  _landed(now, real) {
    const jump = this._queue.jump;
    if (!jump?.until || now < jump.until) return false;
    if (!jump.busy) { this._queue.jump = null; return false; }
    if (real !== "playing" && now < jump.landed + PLAY_MS) { jump.until = Math.min(now + LAND_MS, jump.landed + PLAY_MS); return false; }
    this._endJump(real !== "playing");
    return real === "playing" && this._config.panel === "queue";
  }

  // The queue is read again from the current song; after a failure the part shown stays, with the message on the song.
  _endJump(failed) {
    const q = this._queue;
    q.jump = failed ? { id: q.jump.id, words: "Couldn't play", until: Date.now() + SAID_MS } : null;
    q.due = true;
    if (!failed) this._ahead = 0;
    this._back = this._ahead ? Date.now() + AHEAD_MS : 0;
  }

  /* -- Favourites: those of the Music Assistant account Home Assistant uses -- */

  _favorites(ready) {
    const kinds = this._config.favorites, kind = kinds[this._kind % kinds.length], from = this._from, page = this._library.get(`${kind} ${from}`);
    if (!page && this._hass.connected !== false) this._load(kind, from);
    return { kind, kinds: kinds.length, from, ready: ready && !this._tapped?.busy, alone: this._wholeGroup(), menu: this._menu, tap: this._tap(kind), tapped: this._tapped && { uri: this._tapped.uri, words: this._tapped.words }, page: page || null };
  }

  // Which Music Assistant to ask: the one the player belongs to.
  async _server() { return (this._entry ||= (await this._hass.callWS({ type: "config/entity_registry/get", entity_id: this._config.entity })).config_entry_id); }
  _items(list) {
    return (list || []).map((x) => ({ uri: String(x.uri || ""), name: String(x.name || ""), by: (Array.isArray(x.artists) ? x.artists : []).map((a) => a?.name).filter(Boolean).join(", "), art: coverOf(x, this._config) })).filter((x) => x.uri);
  }

  // Asks for one more than fits, to know whether there is a next page: Music Assistant doesn't give a total.
  async _load(kind, from) {
    const library = this._library, key = `${kind} ${from}`, size = this._form.music.items, hass = this._hass;
    if (this._loading === library && this._loadingKey === key) return;
    this._loading = library;
    this._loadingKey = key;
    let page;
    try {
      const { response } = await hass.callService("music_assistant", "get_library", { config_entry_id: await this._server(), media_type: kind, favorite: true, limit: size + 1, offset: from }, undefined, false, true);
      const items = this._items(response.items);
      page = { items: items.slice(0, size), more: response.items.length > size };
    } catch (e) {
      console.warn("Shared Display: the favourites could not be read", e);
      page = { failed: true };
    }
    if (this._library !== library) return; // the page was closed meanwhile
    library.set(key, page);
    if (this._loadingKey === key) this._loading = null;
    this._update();
  }

  // What a tap does; "choose" opens the menu, so that a stray tap doesn't cut a record off. A station plays on its own: nothing in a queue would
  // ever follow it.
  _tap(kind) {
    const s = this._state, on = ["playing", "starting"].includes(musicKind(s)), id = s?.attributes.media_content_id;
    if (on && RECORD.test(id)) return "choose";
    if (kind === "radio") return "replace";
    return this._config.replace_queue !== false ? "replace" : "add";
  }

  _drawMenu(x, kind, ready) {
    const close = () => { this._menu = null; this._update(); };
    this._el("div", "about", x.name, this._side);
    const options = this._el("div", "options", "", this._side);
    for (const option of kind === "radio" ? ["play"] : Object.keys(ENQUEUE)) {
      const [label, icon] = ENQUEUE[option], b = this._button(options, "", option === "play" ? "" : "second", ready, () => { this._menu = null; this._enqueue(x.uri, kind, option); });
      if (!this._small) this._icon(b.firstChild, icon);
      this._el("div", "", label, b.firstChild);
    }
    this._button(this._side, "Back", "second", true, close);
  }

  _drawFavorites(v) {
    this._side.classList.toggle("list", !v.menu);
    if (v.menu) return this._drawMenu(v.menu, v.kind, v.ready);
    const [label, icon] = FAVORITES[v.kind], size = this._form.music.items, page = v.page, go = (run) => () => { run(); this._update(); };
    const top = this._el("div", "pager kinds", "", this._side);
    this._iconButton(top, "mdi:chevron-left", "Back", "second", v.from > 0, go(() => (this._from -= size)));
    if (v.kinds > 1) {
      const next = this._button(top, label, "second", true, go(() => { this._kind = (this._kind + 1) % v.kinds; this._from = 0; }));
      next.setAttribute("aria-label", `${label}. Show another kind`);
      this._icon(next.firstChild, "mdi:swap-horizontal");
    } else this._el("div", "", label, top);
    this._iconButton(top, "mdi:chevron-right", "Next", "second", !!page?.more, go(() => (this._from += size)));
    if (!page?.items?.length) {
      const box = this._el("div", "empty", "", this._side);
      this._el("div", "", !page ? "Loading…" : page.failed ? "Couldn't load the favourites" : v.from ? "No more favourites" : `No favourite ${label.toLowerCase()} in Music Assistant`, box);
      if (page?.failed) this._button(box, "Try again", "", true, go(() => this._library.delete(`${v.kind} ${v.from}`)));
      return;
    }
    this._drawItems(v, size, icon);
    this._el("div", "hint", this._hint(v), this._side);
  }

  // What was read, one under the other, each with its menu.
  _drawItems(v, size, icon) {
    const rows = this._el("div", "rows", "", this._side);
    rows.style.gridTemplateRows = `repeat(${size}, minmax(0, 1fr))`;
    for (const x of v.page.items) {
      const choose = () => { if (this._held) return; this._menu = x; this._update(); };
      const box = this._el("div", "choice", "", rows), item = this._button(box, "", "item", v.ready, v.tap === "choose" ? choose : () => this._enqueue(x.uri, v.kind, v.tap));
      this._lines(item.firstChild, x, icon, v.tapped?.uri === x.uri ? v.tapped.words : v.alone ? "Plays here alone" : x.by);
      this._iconButton(box, "mdi:dots-horizontal", `More for ${x.name}`, "second more", v.ready, () => { this._menu = x; this._update(); });
    }
  }
  _hint(v) { return v.tap === "choose" ? "Tap: choose" : v.kind === "radio" ? "Tap: play" : ENQUEUE[v.tap][2]; }

  /* -- Search. Only when asked to, and each kind when it is first shown. -- */

  // The text box isn't drawn again with the rest, so nothing typed is lost when the music changes.
  _drawFind(page) {
    const form = this._el("form", "find", "", page), input = (this._input = this._el("input", "", "", form));
    Object.assign(input, { type: "text", maxLength: 100, placeholder: this._small ? "Song, artist or station" : "Enter song, artist, playlist or radio station", autocomplete: "off", enterKeyHint: "search" });
    input.setAttribute("aria-label", "Search for");
    for (const type of ["focus", "blur"]) input.addEventListener(type, () => this._keyboard());
    const button = this._button(form, "Search", "", true, () => this._search());
    button.addEventListener("mousedown", (ev) => ev.preventDefault()); // the keyboard stays until the tap has counted
    form.addEventListener("submit", (ev) => { ev.preventDefault(); this._search(); }); // the keyboard's own search key
  }

  _search() {
    const words = this._input.value.trim();
    if (!words) return;
    Object.assign(this, { _asked: { words, pages: new Map() }, _from: 0, _menu: null, _learned: null });
    this._input.blur();
    this._update();
  }

  // While the keyboard makes the page lower, this pop-up keeps its sizes (see lockable) and only shows the text box.
  _keyboard = () => {
    const input = this._input, focused = !!input && this.shadowRoot.activeElement === input;
    if (focused && !this._tall) {
      Object.assign(this, { _tall: innerHeight, _wide: innerWidth, _up: false });
      document.documentElement.style.setProperty("--shared-display-vh", `${innerHeight / 100}px`);
      window.addEventListener("resize", this._keyboard);
    }
    if (!this._tall) return;
    const up = innerHeight < this._tall * 0.85 && innerWidth === this._wide;
    if (up) this._up = true;
    else if (this._up && focused) return input.blur(); // put away with the display's own button; this runs again
    this.toggleAttribute("typing", up);
    clearTimeout(this._late);
    if (!focused && !up) this._unlock();
    else if (!focused) this._late = setTimeout(() => this._unlock(), KEYBOARD_MS);
  };
  _unlock() {
    if (!this._tall) return;
    clearTimeout(this._late);
    this._tall = 0;
    window.removeEventListener("resize", this._keyboard);
    document.documentElement.style.removeProperty("--shared-display-vh");
    this.removeAttribute("typing");
    this._input?.blur();
  }

  _results(ready) {
    const asked = this._asked;
    if (!asked) return { none: true };
    const kinds = Object.keys(SEARCH), kind = kinds[this._kind % kinds.length], from = this._from, size = this._form.music.results;
    if (!asked.pages.has(kind) && this._hass.connected !== false) this._loadSearch(asked, kind);
    const all = asked.pages.get(kind), page = all && (all.failed ? all : { items: all.items.slice(from, from + size), more: all.items.length > from + size });
    return { words: asked.words, kind, from, ready: ready && !this._tapped?.busy, alone: this._wholeGroup(), menu: this._menu, tap: this._tap(kind), tapped: this._tapped && { uri: this._tapped.uri, words: this._tapped.words }, page: page || null };
  }

  async _loadSearch(asked, kind) {
    asked.pages.set(kind, null);
    let page;
    try {
      const { response } = await this._hass.callService("music_assistant", "search", { config_entry_id: await this._server(), name: asked.words, media_type: [kind], limit: SEARCH_MAX }, undefined, false, true);
      page = { items: this._items(response[SEARCH[kind]]) };
    } catch (e) {
      console.warn("Shared Display: the search failed", e);
      page = { failed: true };
    }
    if (this._asked !== asked) return; // searched for something else, or closed, meanwhile
    asked.pages.set(kind, page);
    this._update();
  }

  _drawSearch(v) {
    this._side.parentNode.classList.toggle("found", !v.none);
    this._side.classList.toggle("list", !v.menu);
    if (v.none) return;
    if (v.menu) return this._drawMenu(v.menu, v.kind, v.ready);
    const [label, icon] = FAVORITES[v.kind], size = this._form.music.results, page = v.page, kinds = Object.keys(SEARCH);
    const go = (run) => () => { run(); this._update(); }, show = (n) => go(() => { this._kind = n; this._from = 0; }), at = kinds.indexOf(v.kind);
    const back = (box) => this._iconButton(box, "mdi:chevron-left", "Back", "second", v.from > 0, go(() => (this._from -= size))), next = (box) => this._iconButton(box, "mdi:chevron-right", "Next", "second", !!page?.more, go(() => (this._from += size)));
    if (this._small) {
      const top = this._el("div", "pager kinds four", "", this._side);
      back(top);
      const turn = this._button(top, label, "second", true, show((at + 1) % kinds.length));
      turn.setAttribute("aria-label", `${label}. Show another kind`);
      this._icon(turn.firstChild, "mdi:swap-horizontal");
      this._iconButton(top, "mdi:magnify", "Search again", "second", true, go(() => (this._asked = null)));
      next(top);
    } else {
      const tabs = this._el("div", "tabs", "", this._side);
      kinds.forEach((kind, n) => this._button(tabs, FAVORITES[kind][0], n === at ? "on" : "second", true, show(n)).setAttribute("aria-pressed", n === at));
    }
    const found = page?.items?.length;
    if (found) this._drawItems(v, size, icon);
    else {
      const box = this._el("div", "empty", "", this._side);
      this._el("div", "", !page ? "Searching…" : page.failed ? "Couldn't search" : `No ${v.kind === "radio" ? "stations" : label.toLowerCase()} found`, box);
      if (page?.failed) this._button(box, "Try again", "", true, go(() => this._asked.pages.delete(v.kind)));
    }
    if (this._small) { if (found) this._el("div", "hint", this._hint(v), this._side); return; }
    const turn = this._el("div", "pager turn", "", this._side);
    back(turn);
    this._el("div", "hint", found ? this._hint(v) : "", turn);
    next(turn);
  }

  // Until Music Assistant has answered, more taps do nothing. A playlist of 600 songs needs about 11 seconds.
  async _enqueue(uri, kind, option) {
    if (this._held || this._tapped?.busy) return;
    const entity = this._entity, starts = option === "play" || option === "replace", library = this._library;
    const tapped = (this._tapped = { uri, busy: true, words: starts ? "Starting…" : "Adding…" });
    this._update();
    const done = await this._call("music_assistant", "play_media", entity, { media_id: uri, media_type: kind, enqueue: option });
    if (done) for (const card of music.cards) { card._queue.due = true; card._update(); }
    if (this._library !== library || this._tapped !== tapped) return;
    if (done && starts) return this._goTo(""); // the music is on: back to what is playing
    const added = musicKind(this._stateOf(entity)) !== "playing" ? "Added. Press Play" : option === "next" ? "Plays next" : "Added to the queue";
    const words = done ? added : starts ? "Couldn't play" : "Couldn't add";
    this._tapped = { uri, words, until: Date.now() + SAID_MS };
    this._update();
  }
}
customElements.define("shared-display-music-card", SharedDisplayMusicCard);

function setupView() {
  return {
    type: "panel",
    path: "setup",
    title: "Setup",
    subview: true,
    icon: "mdi:cog",
    cards: [{ type: "custom:shared-display-setup-card" }],
  };
}

/* ------------------------------------------------------------------ */
/* Strategy                                                             */
/* ------------------------------------------------------------------ */

// Some cards (e.g. Advanced Camera Card) define their element lazily, after the dashboard is generated.
async function settleMissing(cfg, timeoutMs = 4000) {
  const missing = missingDependencies(cfg);
  if (!missing.length) return missing;
  const timeout = new Promise((r) => setTimeout(r, timeoutMs));
  await Promise.all(missing.map((d) => Promise.race([customElements.whenDefined(d.element), timeout])));
  return missingDependencies(cfg);
}

// Removes every navbar card (and the sections that held only that) from a view.
function stripNavbar(node) {
  if (Array.isArray(node)) {
    return node.filter((c) => !(c && c.type === "custom:navbar-card")).map(stripNavbar);
  }
  if (node && typeof node === "object") {
    const out = {};
    for (const [k, v] of Object.entries(node)) out[k] = stripNavbar(v);
    if (Array.isArray(out.sections)) out.sections = out.sections.filter((x) => !(x && x.type === "grid" && Array.isArray(x.cards) && x.cards.length === 0));
    return out;
  }
  return node;
}

export function generateDashboard(rawConfig, hass, missingOverride, palette, picture) {
  const cfg = normaliseConfig(rawConfig);
  const result = { title: "Shared display", views: [] };

  if (!cfg.configured) {
    result.views.push({ ...setupView(), subview: false, title: "Shared display setup" });
    return result;
  }

  cfg.palette = applyPaletteOverride(palette || palettePreset(cfg), cfg.palette_override); // the scheme's colours (or the user's own), used by every page
  const themeDark = hass?.themes?.darkMode;
  const light = cfg.color_mode === "light" || (cfg.color_mode === "auto" && themeDark === false);
  cfg.palette = paletteFor(cfg.palette, light);
  cfg._ownPage = typeof themeDark === "boolean" && themeDark === light;
  cfg._picture = picture; // the picture's own colours, when they are not the scheme's
  // a built-in Kiosk Satellite page without its entity picked: look it up on the Kiosk Satellite device
  if (cfg.kiosk_satellite.enabled && ksRef(cfg.kiosk_satellite)) {
    const found = kioskEntities(hass, ksRef(cfg.kiosk_satellite));
    if (ksChosen(cfg, "calendar")) cfg.pages.calendar.ks_entity = ksPick(hass, cfg.pages.calendar.ks_entity, found.calendar);
    if (ksChosen(cfg, "cameras")) cfg.pages.cameras.ks_entity = ksPick(hass, cfg.pages.cameras.ks_entity, found.buttons.find((b) => /camera/.test(b)) || found.buttons[0] || "");
  }
  // the navbar's Kiosk Satellite shortcuts, each with the action its button runs
  if (!cfg.navbar.hide) {
    cfg._visible = {
      pages: Object.fromEntries(Object.keys(PAGE_META).filter((k) => k !== "home" && cfg.pages[k].enabled).map((k) => [k, settleVisibility(cfg.pages[k].visibility, hass, PAGE_META[k].label)])),
      screens: cfg.pages.home.screens.map((s, i) => settleVisibility(s.visibility, hass, i ? `Home ${i + 1}` : "Home")),
      light: settleVisibility(cfg.navbar.light_visibility, hass, "light"),
    };
  }
  cfg._navShortcuts = cfg.kiosk_satellite.enabled && !cfg.navbar.hide
    ? (cfg.navbar.shortcuts || [])
        .map((sc) => {
          const tap_action = ksShortcutAction(cfg, hass, { shortcut: sc.view, shortcut_view: sc.shortcut_view });
          if (!tap_action) return null;
          return { tap_action, show: settleVisibility(sc.visibility, hass, `"${sc.name || KS_SHORTCUTS[sc.view] || sc.view}" shortcut`), icon: sc.icon || KS_ICONS[sc.view] || "mdi:gesture-tap" };
        })
        .filter(Boolean)
    : [];
  const base = dashboardBase(cfg);
  const missing = missingOverride || missingDependencies(cfg);
  const p = cfg.pages;

  if (p.home.enabled) {
    // one view per home screen: the first is "Home", the others "Home 2", "Home 3"...
    (p.home.screens || [{ layout: p.home.layout, quick_buttons: p.home.quick_buttons }]).forEach((s, i) => {
      const screenCfg = { ...cfg, pages: { ...cfg.pages, home: { ...p.home, layout: s.layout, quick_buttons: s.quick_buttons } } };
      const view = homeView(screenCfg, base, missing, hass);
      if (i > 0) { view.path = `${PAGE_META.home.path}-${i + 1}`; view.title = `Home ${i + 1}`; }
      result.views.push(view);
    });
  }
  // Camera pages are full-screen live video, so they get no background.
  if (p.baby.enabled && p.baby.camera) result.views.push(babyView(cfg, base));
  if (p.cameras.enabled && !ksChosen(cfg, "cameras") && p.cameras.cameras.some((c) => c.entity)) result.views.push(camerasView(cfg, base));
  if (p.weather.enabled && (p.weather.entity || p.home.weather)) result.views.push(weatherView(cfg, base, hass));
  if (p.calendar.enabled && !ksChosen(cfg, "calendar") && p.calendar.entities.some((e) => (typeof e === "string" ? e : e.entity))) result.views.push(calendarView(cfg, base));
  if (p.timer.enabled && !ksChosen(cfg, "timer")) result.views.push(timerView(cfg, base, cfg.palette));
  if (p.music.enabled && isPlayer(p.music.entity)) result.views.push(musicView(cfg, base));
  if (p.shopping.enabled && p.shopping.entity) result.views.push(shoppingView(cfg, base));
  // the views follow the chosen page order (this is also the order of swiping between them)
  const viewRank = (v) => {
    const extra = /^home-(\d+)$/.exec(v.path); // the other home screens follow Home
    return pageOrder(cfg).findIndex((k) => PAGE_META[k].path === (extra ? PAGE_META.home.path : v.path)) + (extra ? parseInt(extra[1], 10) / 100 : 0);
  };
  result.views.sort((a, b) => viewRank(a) - viewRank(b));
  if (pageLights(cfg).length) result.views.push(lightsView(cfg, base, hass)); // last, like its button in the navbar
  // Home Assistant opens the first view when the address names no page. The pages before the start page move to the end, so swiping goes
  // through them in the same order.
  const start = result.views.findIndex((v) => v.path === cfg._startPage);
  if (start > 0) result.views.push(...result.views.splice(0, start));
  result.views.push(setupView());

  const noNavbar = !!cfg.navbar.hide;
  // The climate pop-up is opened from the navbar, so without a navbar it is not added (add the thermostat as a Home control).
  if (p.climate.enabled && p.climate.entity && !noNavbar) {
    for (const v of result.views) if (v.path !== "setup") attachClimatePopup(v, climatePopup(cfg, hass));
  }
  if (noNavbar) {
    result.views = result.views.map(stripNavbar);
    // swipe left/right moves between the pages (hass-swipe-navigation reads this from the dashboard config)
    result.swipe_nav = { enable: true, animate: "swipe", animate_duration: 200, wrap: true, skip_tabs: "" };
  }

  const kioskMode = headerKioskMode(cfg);
  if (kioskMode) result.kiosk_mode = kioskMode;
  return result;
}

class SharedDisplayStrategy extends HTMLElement {
  static async generate(config, hass) {
    const cfg = forDisplay(normaliseConfig(config), hass);
    if (!cfg.configured) return generateDashboard(cfg, hass, []);
    return generateDashboard(cfg, hass, await settleMissing(cfg), await resolvePalette(cfg, hass), await brightnessPalette(cfg, hass));
  }
  static async getConfigElement() {
    return document.createElement("shared-display-editor");
  }
}
customElements.define("ll-strategy-dashboard-shared-display", SharedDisplayStrategy);

/* ------------------------------------------------------------------ */
/* Editor (used as strategy editor and as the setup card)               */
/* ------------------------------------------------------------------ */

const LABELS = {
  display: "Show as",
  picture: "Picture from Home Assistant's media",
  user: "Signed-in user",
  device: "Screen (blank: the dashboard's)",
  start_page: "Start page (blank: the first page)",
  custom_background: "Or type a media-source:// ID or an image URL",
  background_opacity: "Image brightness % (0 = automatic; lower fades the picture more)",
  dashboard_path: "Dashboard URL path (leave blank to auto-detect)",
  header_users: "Users who still see the header (display names, comma separated)",
  light_action: "Light button",
  show_when: "Show this button",
  cond_entity: "Entity",
  cond_is: "Condition",
  cond_state: "State",
  cond_users: "Users",
  cond_yaml: "Conditions (YAML)",
  light_entity: "Light (optional)",
  hide: "Hide the navbar and swipe left or right between pages instead",
  weather: "Weather entity (optional)",
  time_format: "Clock",
  camera: "Nursery camera",
  entity: "Entity",
  title: "Title (optional)",
  name: "Name (shown on the button; leave blank to use the entity's own name)",
  icon: "Icon (optional)",
};

// Small pictures of the Home page with and without the navbar, shown on the Navigation step (embedded: the Marketplace installs a single file).
const NAVBAR_SHOTS = {"tablet": {"on": "data:image/jpeg;base64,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", "off": "data:image/jpeg;base64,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"}, "small": {"on": "data:image/jpeg;base64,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", "off": "data:image/jpeg;base64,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"}};

const PAGE_ORDER = ["home", "baby", "cameras", "climate", "weather", "calendar", "timer", "music", "shopping"];
const PAGE_INFO = {
  home: { title: "Home", icon: "mdi:home", desc: "Clock and date, optionally with cards for your lights, sensors and more." },
  baby: { title: "Baby monitor", icon: "mdi:baby-carriage", desc: "Full-screen live view of one camera." },
  cameras: { title: "Cameras", icon: "mdi:cctv", desc: "Swipe between several cameras." },
  climate: { title: "Climate", icon: "mdi:fan", desc: "Pop-up with temperature, mode and fan controls, opened from the fan icon in the navbar." },
  weather: { title: "Weather", icon: "mdi:weather-partly-cloudy", desc: "Full-screen forecast." },
  calendar: { title: "Calendar", icon: "mdi:calendar", desc: "The next few days of events, with a countdown to the current one." },
  timer: { title: "Timer", icon: "mdi:timer-outline", desc: "Kitchen timers, including quick start timers" },
  music: { title: "Music", icon: "mdi:music", desc: "Playback and volume for a Music Assistant player." },
  shopping: { title: "Shopping list", icon: "mdi:cart-outline", desc: "Your to-do / shopping list." },
};

const STEP_INFO = {
  deps: ["Before you start", "These cards need to be installed (via the Marketplace) for the pages you plan to use."],
  device: ["Which device are you using?", "This helps scale everything correctly."],
  satellite: ["Are you using Kiosk Satellite?", "Kiosk Satellite is an Android app for kiosks. If you use it, the Calendar, Cameras and Timer pages can use its built-in views instead of Home Assistant dashboard pages."],
  background: ["Colours and background", "Choose a colour scheme, and what goes behind the cards."],
  pages: ["Which pages do you want?", "Turn on the pages you need. You can change this later."],
  home: ["Home page", "Choose the layout of the clock screen."],
  baby: ["Baby monitor page", "Choose the camera to show."],
  cameras: ["Cameras page", "Add the cameras you want to swipe between."],
  climate: ["Climate pop-up", "Pick the climate entity. The fan icon in the navbar opens a pop-up with temperature, mode and fan controls."],
  weather: ["Weather page", "Pick the weather entity to show."],
  calendar: ["Calendar page", "Choose the calendars to show."],
  timer: ["Timer page", "Voice timers and quick-start buttons."],
  music: ["Music page", "Choose the Music Assistant player to control."],
  shopping: ["Shopping list page", "Choose the list to show."],
  navbar: ["Navigation", "Choose how people move between pages."],
  displays: ["Displays", "Several displays can share this dashboard. Give one its own settings here, by the user it signs in as."],
  kiosk: ["Visual settings", "Choose what happens to the Home Assistant header."],
  review: ["All set", "Review your choices and finish."],
};

const EDITOR_CSS = `
  .sd { box-sizing: border-box; width: 100%; max-width: 640px; margin: 0 auto; padding: 24px 16px 48px; color: var(--primary-text-color); }
  .sd * { box-sizing: border-box; }
  .sd h2 { margin: 0 0 4px; font-size: 22px; font-weight: 500; }
  .sd .sub { margin: 0 0 20px; color: var(--secondary-text-color); }
  .sd h3 { margin: 0 0 12px; font-size: 17px; font-weight: 500; }
  .sd .cardbox { margin-top: 16px; padding: 16px; border: 1px solid var(--divider-color); border-radius: 12px; }
  .sd .cardbox ha-form { display: block; }
  .sd button.fix { display: block; margin: 0 0 8px; border-color: var(--error-color, #db4437); color: var(--error-color, #db4437); text-align: left; }
  .sd .kstoggle { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 0 0 12px; cursor: pointer; }
  .sd .kswitch { position: relative; flex: none; width: 52px; height: 32px; padding: 0; border: 2px solid var(--secondary-text-color); border-radius: 16px; background: transparent; cursor: pointer; }
  .sd .kswitch::after { content: ""; position: absolute; top: 4px; left: 4px; width: 20px; height: 20px; border-radius: 50%; background: var(--secondary-text-color); transition: transform 0.15s; }
  .sd .kswitch.on { border-color: var(--primary-color); background: color-mix(in srgb, var(--primary-color) 30%, transparent); }
  .sd .kswitch.on::after { transform: translateX(20px); background: var(--primary-color); }
  .sd .progress { display: flex; gap: 6px; margin-bottom: 20px; flex-wrap: wrap; }
  .sd .dot { width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 13px; border: 1px solid var(--divider-color); color: var(--secondary-text-color); background: transparent; padding: 0; cursor: default; }
  .sd .dot.done { background: var(--primary-color); color: var(--text-primary-color, #fff); border-color: transparent; cursor: pointer; }
  .sd .dot.current { border: 2px solid var(--primary-color); color: var(--primary-text-color); }
  .sd .dot.visited { cursor: pointer; }
  .sd .body { background: var(--card-background-color); border-radius: 12px; padding: 16px; border: 1px solid var(--divider-color); }
  .sd .footer { display: flex; justify-content: space-between; gap: 8px; margin-top: 16px; align-items: center; }
  .sd button.btn { padding: 10px 20px; border-radius: 20px; border: 1px solid var(--divider-color); background: transparent; color: var(--primary-text-color); cursor: pointer; font-size: 14px; }
  .sd button.btn.primary { background: var(--primary-color); color: var(--text-primary-color, #fff); border-color: transparent; }
  .sd button.btn.small { padding: 6px 14px; }
  .sd button.btn:disabled { opacity: 0.35; cursor: default; }
  .sd .tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 12px; }
  .sd .tiles.cols4 { grid-template-columns: repeat(4, 1fr); }
  .sd .tiles.cols2 { grid-template-columns: repeat(2, 1fr); }
  .sd .orow { display: flex; align-items: center; gap: 12px; margin: 6px 0; }
  .sd .orow .n { flex: 1; font-weight: 500; }
  .sd .tile img.shot { display: block; width: 100%; height: auto; margin-bottom: 8px; border-radius: 8px; border: 1px solid var(--divider-color); }
  @media (max-width: 520px) { .sd .tiles.cols4 { grid-template-columns: repeat(2, 1fr); } .sd .tiles.cols2 { grid-template-columns: 1fr; } }
  .sd .tile { border: 2px solid var(--divider-color); border-radius: 12px; padding: 12px; cursor: pointer; background: transparent; color: inherit; text-align: left; font: inherit; display: block; width: 100%; }
  .sd .tile.sel { border-color: var(--primary-color); background: color-mix(in srgb, var(--primary-color) 12%, transparent); }
  .sd .tile .t { font-weight: 500; margin: 4px 0 2px; }
  .sd .tile .d { font-size: 12px; color: var(--secondary-text-color); }
  .sd .swatch { height: 64px; border-radius: 8px; margin-bottom: 8px; border: 1px solid var(--divider-color); display: flex; align-items: center; justify-content: center; color: var(--secondary-text-color); }
  .sd .palette { margin-top: 16px; }
  .sd .pal { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 8px 16px; }
  .sd .palrow { display: flex; align-items: center; gap: 12px; cursor: pointer; }
  .sd .palrow input[type=color] { width: 44px; height: 44px; padding: 0; border: 1px solid var(--divider-color); border-radius: 8px; background: transparent; cursor: pointer; flex: none; }
  .sd .palrow .n { display: block; font-weight: 500; } .sd .palrow .d { display: block; font-size: 12px; color: var(--secondary-text-color); }
  .sd .dep { display: flex; justify-content: space-between; align-items: center; padding: 10px 0; border-bottom: 1px solid var(--divider-color); gap: 12px; }
  .sd .dep:last-child { border-bottom: none; }
  .sd .dep .n { font-weight: 500; } .sd .dep .d { font-size: 12px; color: var(--secondary-text-color); }
  .sd .dep .status { display: flex; align-items: center; gap: 8px; flex: none; }
  .sd .chip.get { display: inline-flex; align-items: center; gap: 4px; text-decoration: none; background: color-mix(in srgb, var(--info-color, #039be5) 20%, transparent); color: var(--info-color, #039be5); }
  .sd .chip.get:hover { background: color-mix(in srgb, var(--info-color, #039be5) 32%, transparent); }
  .sd .chip.get svg { width: 14px; height: 14px; }
  .sd .chip { font-size: 12px; padding: 4px 10px; border-radius: 12px; white-space: nowrap; }
  .sd .chip.ok { background: color-mix(in srgb, var(--success-color, #43a047) 20%, transparent); color: var(--success-color, #43a047); }
  .sd .chip.bad { background: color-mix(in srgb, var(--error-color, #db4437) 20%, transparent); color: var(--error-color, #db4437); }
  .sd .chip.na { background: var(--secondary-background-color); color: var(--secondary-text-color); }
  .sd .row { display: flex; gap: 8px; align-items: center; margin-bottom: 8px; }
  .sd .row ha-form { flex: 1; }
  .sd .err { color: var(--error-color, #db4437); margin: 12px 0 0; }
  .sd .note { color: var(--secondary-text-color); font-size: 13px; margin: 8px 0; }
  .sd .sum { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid var(--divider-color); gap: 12px; }
  .sd .sum span:first-child { color: var(--secondary-text-color); }
  .sd details { margin-top: 16px; } .sd summary { cursor: pointer; color: var(--secondary-text-color); }
`;

const HEADER_INFO = {
  managed: ["Managed by Kiosk Mode", "The dashboard's own kiosk_mode block decides. Without one, the header is shown."],
  hidden: ["Hidden", "Hidden on every screen size, except for the users you list."],
  shown: ["Shown", "Always shown on this dashboard."],
};

const PALETTE_INFO = {
  accent: ["Main colour", "Selected navbar icon, sliders and buttons"],
  accent2: ["Second colour", "The weather block and secondary buttons"],
  track: ["Block colour", "Behind the control blocks (darkened for readability)"],
  ink: ["Button text", "Text and icons drawn on the main colour"],
  text: ["Text", "Text and icons on the blocks"],
};

// A config as text for comparing two of them: the same whatever order the keys are in.
const configSignature = (cfg) => {
  const sort = (v) => (Array.isArray(v) ? v.map(sort) : isObj(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sort(v[k])])) : v);
  return JSON.stringify(sort(JSON.parse(JSON.stringify(cfg))));
};

class SharedDisplayEditor extends HTMLElement {
  constructor() {
    super();
    this._config = normaliseConfig({});
    this._standalone = false;
    this._status = "";
    this._step = 0;
    this._maxStep = 0;
    this._error = "";
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    this.querySelectorAll("ha-form").forEach((f) => (f.hass = hass));
    if (first) this._render();
    if (first && this._helpersReady) this._loadSaved(); // Home Assistant arrived after the card was put on the page
  }

  setConfig(config) {
    // Called with the card config when used as a card, or the strategy config when used as the editor.
    if (config && config.type === "custom:shared-display-setup-card") {
      this._standalone = true;
      this._config = normaliseConfig(this._saved || {});
    } else {
      const next = normaliseConfig(config);
      // The dashboard editor hands back the config we just sent it. Drawing the page again for that would drop the cursor from the
      // box being typed in, so an echo of exactly what we last sent is ignored.
      if (this._rendered && this._lastSent && configSignature(next) === this._lastSent) return;
      this._config = next;
    }
    this._render();
  }

  getCardSize() {
    return 12;
  }

  async connectedCallback() {
    await this._loadHelpers();
    this._helpersReady = true;
    await this._loadSaved();
  }

  async _loadSaved() {
    if (this._standalone && !this._saved && this._hass) await this._fetchSaved();
    this._render();
  }

  async _loadHelpers() {
    try {
      const helpers = await window.loadCardHelpers?.();
      if (helpers && !customElements.get("ha-entity-picker")) {
        const c = await helpers.createCardElement({ type: "entities", entities: [] });
        await c.constructor.getConfigElement();
      }
      await customElements.whenDefined("ha-form");
    } catch (e) {
      /* ha-form may already be present */
    }
  }

  // The whole saved dashboard config: { strategy, ...any other top-level keys, such as kiosk_mode }. Empty when nothing is saved yet.
  // Any other failure is thrown, so it is never mistaken for an empty dashboard and saved over.
  async _readDashboard(force) {
    let cfg;
    try {
      cfg = await this._hass.callWS({ type: "lovelace/config", url_path: this._urlPath(), force });
    } catch (e) {
      if (e?.code === "config_not_found") return {};
      throw e;
    }
    if (!isObj(cfg)) throw new Error("Home Assistant returned no dashboard configuration");
    return cfg;
  }

  async _fetchSaved() {
    this._loadError = "";
    try {
      const dashboard = await this._readDashboard(false);
      this._hasKioskBlock = !!dashboard.kiosk_mode;
      const saved = { ...dashboard.strategy };
      delete saved.type;
      this._saved = saved;
      this._config = normaliseConfig(saved);
    } catch (e) {
      this._loadError = String(e?.message || e?.code || e);
    }
  }

  _urlPath() {
    const seg = location.pathname.split("/")[1];
    return !seg || seg === "lovelace" ? null : seg;
  }

  _emit() {
    // a copy of its own, so later edits here never change a config Home Assistant already has
    const config = JSON.parse(JSON.stringify({ type: STRATEGY_TYPE, ...this._config, configured: true }));
    this._lastSent = configSignature(normaliseConfig(config)); // so an echo of it from the editor can be recognised
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
  }

  _change(mutator, rerender = false) {
    mutator(this._config);
    const h = this._config.pages.home;
    if (h.screens && h.screens.length) { h.layout = h.screens[0].layout; h.quick_buttons = h.screens[0].quick_buttons; } // layout and quick_buttons mirror the first home screen
    mirrorTimer(this._config.pages.timer);
    this._emit();
    if (rerender) this._render();
  }

  /* ---- wizard plumbing ---- */

  _steps() {
    const p = this._config.pages;
    return [
      "deps",
      "device",
      "satellite",
      "navbar",
      "background",
      "pages",
      ...pageOrder(this._config).filter((k) => p[k].enabled),
      "displays",
      "kiosk",
      "review",
    ];
  }

  _validate(id) {
    const c = this._config;
    if (id === "background" && c.background === "custom" && !c.custom_background) return "Choose a picture, or another background.";
    if (id === "displays") {
      const users = c.displays.map((d) => String(d.user || "").trim());
      if (users.includes("")) return "Choose a user for each display, or remove it.";
      if (new Set(users).size < users.length) return "Each user can only be listed once.";
    }
    if (id === "pages" && !PAGE_ORDER.some((k) => c.pages[k].enabled)) return "Turn on at least one page.";
    if (id === "navbar" && c.navbar.light_action === "page" && !c.navbar.hide && !pageLights(c).length) return "Add at least one light, or let the light button switch one light.";
    for (const [, name, holder, field] of id === "pages" || id === "navbar" ? this._conditional(id) : []) {
      const problem = conditionProblem(holder[field]);
      if (problem) return `${name}: ${problem}`;
    }
    if (id === "satellite" && c.kiosk_satellite.enabled && !ksRef(c.kiosk_satellite)) return "Choose your Kiosk Satellite device.";
    if (id === "cameras" && ksChosen(c, "cameras")) return c.pages.cameras.ks_entity ? "" : "Choose the Kiosk Satellite button that shows your camera view.";
    if (id === "calendar" && ksChosen(c, "calendar")) return c.pages.calendar.ks_entity ? "" : "Choose the Kiosk Satellite Calendar view entity.";
    if (id === "baby" && !c.pages.baby.camera) return "Choose a camera.";
    if (id === "cameras" && !c.pages.cameras.cameras.some((x) => x.entity)) return "Add at least one camera.";
    if (id === "climate" && !c.pages.climate.entity) return "Choose your climate entity.";
    if (id === "weather" && !(c.pages.weather.entity || c.pages.home.weather)) return "Choose a weather entity.";
    if (id === "calendar" && !c.pages.calendar.entities.some((x) => (typeof x === "string" ? x : x.entity))) return "Add at least one calendar.";
    if (id === "timer" && !ksChosen(c, "timer")) {
      const ids = c.pages.timer.entities.map((x) => x.entity);
      if (ids.some((x) => !x)) return "Choose a timer helper for each row, or remove it.";
      if (new Set(ids).size < ids.length) return "Each timer helper can only be listed once.";
    }
    if (id === "music" && !isPlayer(c.pages.music.entity)) return "Choose a player.";
    if (id === "music" && c.pages.music.music_address && !webOrigin(c.pages.music.music_address)) return "Write Music Assistant's address in full, such as https://music.example.";
    if (id === "music" && c.pages.music.picture_hosts.some((x) => !webOrigin(x))) return "Write each picture address in full, such as https://covers.example/.";
    for (const m of id === "music" ? [c.pages.music] : id === "displays" && c.pages.music.enabled ? c.displays.map((d) => d.music || {}) : []) {
      if (m.players_from === "area" && !m.area) return "Choose the area with the players.";
      if (m.players_from === "list" && m.players.some((x) => !isPlayer(x.entity))) return "Choose a player in each row, or remove it.";
    }
    if (id === "shopping" && !c.pages.shopping.entity) return "Choose a list.";
    return "";
  }

  // The first time through the steps go in order; once the dashboard has been set up, any step can be opened to change a setting.
  _canJump(i) {
    return i <= this._maxStep || !!this._config.configured;
  }

  _go(delta) {
    if (delta > 0) {
      const err = this._validate(this._steps()[this._step]);
      if (err) {
        this._error = err;
        this._render();
        return;
      }
    }
    this._error = "";
    this._step = Math.max(0, Math.min(this._steps().length - 1, this._step + delta));
    this._maxStep = Math.max(this._maxStep, this._step);
    this._render();
  }

  _el(tag, cls, text, parent) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }

  _button(parent, text, onClick, cls = "btn") {
    const b = this._el("button", cls, text, parent);
    b.type = "button";
    b.addEventListener("click", onClick);
    return b;
  }

  _form(parent, schema, data, onChange) {
    const f = document.createElement("ha-form");
    f.hass = this._hass;
    f.schema = schema;
    f.data = data;
    f.computeLabel = (s) => s.label || LABELS[s.name] || s.name;
    f.addEventListener("value-changed", (ev) => {
      ev.stopPropagation();
      onChange(ev.detail.value);
    });
    parent.appendChild(f);
    return f;
  }

  _tile(parent, selected, onClick, build) {
    const t = this._el("button", "tile" + (selected ? " sel" : ""), undefined, parent);
    t.type = "button";
    build(t);
    t.addEventListener("click", onClick);
    return t;
  }

  _list(parent, items, schema, addText, emptyItem, max = Infinity) {
    items.forEach((item, i) => {
      const row = this._el("div", "row", undefined, parent);
      this._form(row, schema, item, (v) => this._change(() => (items[i] = v)));
      this._button(row, "Remove", () => this._change(() => items.splice(i, 1), true), "btn small");
    });
    if (items.length < max) this._button(parent, addText, () => this._change(() => items.push({ ...emptyItem }), true), "btn small");
  }

  _render() {
    if (!this._hass && !this.isConnected) return;
    const steps = this._steps();
    if (this._step >= steps.length) this._step = steps.length - 1;
    const id = steps[this._step];

    this.innerHTML = "";
    this._rendered = true;
    const root = this._el("div", "sd", undefined, this);
    this._el("style", "", EDITOR_CSS, root);

    // the steps would show the defaults, and saving those would overwrite the real settings
    if (this._loadError) {
      this._el("h2", "", "Couldn't read this dashboard's saved settings", root);
      this._el("p", "err", this._loadError, root);
      this._el("p", "note", "Nothing has been changed.", root);
      this._button(root, "Try again", () => this._loadSaved(), "btn primary");
      return;
    }

    // progress
    const prog = this._el("div", "progress", undefined, root);
    steps.forEach((s, i) => {
      const cls = "dot" + (i === this._step ? " current" : i < this._step ? " done" : "") + (this._canJump(i) ? " visited" : "");
      const d = this._el("button", cls, i < this._step ? "✓" : String(i + 1), prog);
      d.type = "button";
      d.title = STEP_INFO[s][0];
      d.addEventListener("click", () => {
        if (this._canJump(i)) {
          this._error = "";
          this._step = i;
          this._render();
        }
      });
    });

    this._el("h2", "", STEP_INFO[id][0], root);
    this._el("p", "sub", STEP_INFO[id][1], root);

    const body = this._el("div", "body", undefined, root);
    this["_step_" + id](body);
    if (this._error) this._el("p", "err", this._error, body);

    // footer
    const foot = this._el("div", "footer", undefined, root);
    if (this._step > 0) this._button(foot, "Back", () => this._go(-1));
    else this._el("span", "", "", foot);
    if (id !== "review") {
      this._button(foot, "Next", () => this._go(1), "btn primary");
    } else if (this._standalone) {
      const right = this._el("div", "", undefined, foot);
      if (this._status) this._el("span", "note", this._status + " ", right);
      this._button(right, "Save and reload", () => this._save(), "btn primary");
    }
  }

  /* ---- steps ---- */

  _step_deps(body) {
    const groups = new Map();
    for (const d of DEPENDENCIES) {
      const g = groups.get(d.name) || { name: d.name, repo: d.repo, deps: [], pages: new Set() };
      g.deps.push(d);
      d.pages.forEach((p) => g.pages.add(p));
      groups.set(d.name, g);
    }
    let missing = 0;
    for (const g of groups.values()) {
      const ok = g.deps.every((d) => installed(d, customElements));
      const wrong = g.deps.find((d) => d.wrong && customElements.get(d.element) && !installed(d, customElements));
      if (!ok) missing++;
      const row = this._el("div", "dep", undefined, body);
      const left = this._el("div", "", undefined, row);
      this._el("div", "n", g.name, left);
      this._el("div", "d", "Used by: " + [...g.pages].filter((p) => p !== "timers").map((p) => (p === "timer" && !g.pages.has("timers") ? "Timer (without timer helpers)" : PAGE_INFO[p] ? PAGE_INFO[p].title : p === "lights" ? "Lights page" : "Home tiles")).join(", "), left);
      if (wrong) this._el("div", "d", wrong.wrong.charAt(0).toUpperCase() + wrong.wrong.slice(1) + ".", left);
      const right = this._el("div", "status", undefined, row);
      if (!ok && g.repo) {
        const a = this._el("a", "chip get", "Marketplace", right);
        a.href = marketplaceLink(g.repo);
        a.target = "_blank";
        a.rel = "noreferrer";
        a.title = "Open " + g.name + " in the Marketplace";
        // mdi:open-in-new, inline so it shows without waiting for ha-icon
        a.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M14,3V5H17.59L7.76,14.83L9.17,16.24L19,6.41V10H21V3M19,19H5V5H12V3H5C3.89,3 3,3.9 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V12H19V19Z"/></svg>');
      }
      this._el("span", "chip " + (ok ? "ok" : "bad"), ok ? "Installed" : wrong ? "Wrong card" : "Not installed", right);
    }

    const kiosk = this._el("div", "dep", undefined, body);
    const kl = this._el("div", "", undefined, kiosk);
    this._el("div", "n", "kiosk-mode (optional)", kl);
    this._el("div", "d", "Only needed to hide the header. Can't be detected automatically.", kl);
    this._el("span", "chip na", "Unknown", kiosk);

    this._el(
      "p",
      "note",
      missing
        ? `${missing} missing. Open each one in the Marketplace and download it, then reload this page. You can continue and install later.`
        : "Everything you need is installed.",
      body
    );
    this._button(body, "Re-check", () => this._render(), "btn small");
  }

  _step_device(body) {
    const grid = this._el("div", "tiles", undefined, body);
    for (const [key, d] of Object.entries(DEVICES)) {
      this._tile(grid, this._config.device === key, () => this._change((c) => (c.device = key), true), (t) => {
        this._el("div", "t", d.label.replace(/ \(.*/, ""), t);
        this._el("div", "d", (d.label.match(/\((.*)\)/) || [])[1] || "", t);
      });
    }
  }

  _step_background(body) {
    const c = this._config;
    // own colours belong to the colours they replaced, so they are cleared when those change
    const pick = (key, value) => this._change((cfg) => {
      if (key === "color_scheme" && cfg[key] !== value) cfg.palette_override = {};
      cfg[key] = value;
    }, true);
    this._el("h3", "", "Colour scheme", body);
    const schemes = this._el("div", "tiles cols4", undefined, body);
    for (const [key, b] of Object.entries(SCHEMES)) {
      this._tile(schemes, c.color_scheme === key, () => pick("color_scheme", key), (t) => {
        const sw = this._el("div", "swatch", b.css ? "" : "Picture", t);
        if (b.css) sw.style.background = b.css;
        this._el("div", "t", b.label, t);
      });
    }
    if (c.color_scheme === "picture" && c.background !== "custom") this._el("p", "note", "There is no picture to take colours from, so a neutral brown set is used.", body);
    const modeTitle = this._el("h3", "", "Light or dark", body);
    modeTitle.style.marginTop = "20px";
    const modes = this._el("div", "tiles", undefined, body);
    for (const [key, label] of Object.entries(COLOR_MODES)) {
      this._tile(modes, c.color_mode === key, () => pick("color_mode", key), (t) => this._el("div", "t", label, t));
    }
    if (c.color_mode === "auto") this._el("p", "note", "Follows the light or dark mode of whoever is signed in. If that changes while the page is open, reload the page.", body);
    const title = this._el("h3", "", "Background", body);
    title.style.marginTop = "20px";
    const kinds = this._el("div", "tiles", undefined, body);
    for (const [key, label] of Object.entries(BACKGROUND_KINDS)) {
      this._tile(kinds, c.background === key, () => pick("background", key), (t) => this._el("div", "t", label, t));
    }
    if (c.background === "custom") {
      const wrap = this._el("div", "", undefined, body);
      wrap.style.marginTop = "16px";
      const setPicture = (cfg, id) => {
        if (cfg.custom_background === id) return;
        if (cfg.color_scheme === "picture") cfg.palette_override = {};
        cfg.custom_background = id;
      };
      this._picturePicker(wrap, c.custom_background, (id) => this._change((cfg) => setPicture(cfg, id), true));
      this._form(wrap, [{ name: "custom_background", selector: { text: {} } }, { name: "background_opacity", selector: { number: { min: 0, max: 100, step: 5, mode: "slider" } } }], c, (v) =>
        this._change((cfg) => {
          const id = String(v.custom_background || "").trim();
          if (cfg.custom_background !== id) { clearTimeout(this._palTimer); this._palTimer = setTimeout(() => this._refreshPalette(), 700); }
          setPicture(cfg, id);
          cfg.background_opacity = Number(v.background_opacity) || 0;
        })
      );
      this._el("p", "note", "Pictures under My media can only be opened by someone signed in. Pictures under Image upload, or in config/www (/local/...), can be opened by anyone who can reach Home Assistant and has the address. In a My media or /local/ address, {device} becomes the screen profile's name, for a copy per screen size.", wrap);
    }
    this._paletteSection(body);
  }

  // Home Assistant's media picker. No upload in it: Home Assistant serves uploaded images without sign-in.
  _picturePicker(parent, id, onPick) {
    this._form(parent, [{ name: "picture", selector: { media: { accept: ["image/*"], image_upload: false, hide_content_type: true } } }],
      { picture: isMediaSource(String(id || "")) ? { media_content_id: id, media_content_type: "image/jpeg" } : undefined },
      (v) => onPick(v.picture?.media_content_id || ""));
  }

  // The people and displays that can sign in. Home Assistant only gives this list to an administrator, and only they can save.
  async _loadUsers() {
    let users;
    try { users = await this._hass.callWS({ type: "config/auth/list" }); } catch (e) { /* not an administrator */ }
    this._users = Array.isArray(users) ? users.filter((u) => u.is_active && !u.system_generated).map((u) => ({ value: u.id, label: u.name || u.username || u.id })) : [];
    if (["displays", "pages", "navbar"].includes(this._steps()[this._step])) this._render();
  }

  // The buttons that can have conditions on a step: [key, name, the object that holds them, the setting's name].
  _conditional(step) {
    const c = this._config;
    if (c.navbar.hide) return [];
    if (step === "pages") return pageOrder(c).filter((k) => c.pages[k].enabled).flatMap((k) =>
      k === "home" ? c.pages.home.screens.map((s, i) => [`home-${i}`, i ? `Home ${i + 1}` : "Home", s, "visibility"]) : [[k, PAGE_INFO[k].title, c.pages[k], "visibility"]]);
    return [
      ...(c.navbar.light_action === "page" || c.navbar.light_entity ? [["light", "Light button", c.navbar, "light_visibility"]] : []),
      ...(c.kiosk_satellite.enabled ? (c.navbar.shortcuts || []).map((s, i) => [`shortcut-${i}`, `Shortcut ${i + 1}`, s, "visibility"]) : []),
    ];
  }

  // When a button shows: always, by one entity's state, by user, or any conditions as YAML. Conditions the simple fields can't show open as YAML.
  _visibility(parent, step, key) {
    const entry = () => this._conditional(step).find((x) => x[0] === key); // looked up each time: a form replaces a shortcut when it changes
    if (!entry()) return;
    const [, , holder, field] = entry();
    const list = asList(holder[field]), one = list.length === 1 && isObj(list[0]) ? list[0] : null;
    const only = (...keys) => Object.keys(one).every((k) => keys.includes(k));
    const simple = !list.length ? "always"
      : one && one.condition === "state" && only("condition", "entity", "entity_id", "state", "state_not") && !(one.state !== undefined && one.state_not !== undefined) && [one.entity_id || one.entity, one.state ?? one.state_not].every((v) => typeof v === "string") ? "state"
      : one && one.condition === "user" && only("condition", "users") && Array.isArray(one.users) ? "users" : "custom";
    const modes = this._visMode || (this._visMode = {});
    const mode = modes[key] === "custom" ? "custom" : simple;
    const set = (value, rerender) => this._change(() => { const [, , h] = entry(); if (value === undefined) delete h[field]; else h[field] = value; }, rerender);
    this._form(parent, [{ name: "show_when", required: true, selector: { select: { mode: "dropdown", options: [{ value: "always", label: "Always" }, { value: "state", label: "When an entity has a state" }, { value: "users", label: "Only for some users" }, { value: "custom", label: "Custom (YAML)" }] } } }], { show_when: mode }, (v) => {
      if (!v.show_when || v.show_when === mode) return;
      modes[key] = v.show_when;
      set({ always: undefined, state: [{ condition: "state", entity: "", state: "" }], users: [{ condition: "user", users: [] }], custom: list }[v.show_when], true);
    });
    if (mode === "state") {
      const id = one.entity_id || one.entity, not = one.state_not !== undefined;
      this._form(parent, [
        { name: "cond_entity", required: true, selector: { entity: {} } },
        { name: "cond_is", required: true, selector: { select: { mode: "dropdown", options: [{ value: "is", label: "is" }, { value: "not", label: "is not" }] } } },
        { name: "cond_state", required: true, selector: id ? { state: { entity_id: id } } : { text: {} } },
      ], { cond_entity: id, cond_is: not ? "not" : "is", cond_state: one.state ?? one.state_not }, (v) => {
        const entity = v.cond_entity || "", changed = entity !== id;
        set([{ condition: "state", [one.entity_id ? "entity_id" : "entity"]: entity, [v.cond_is === "not" ? "state_not" : "state"]: changed ? "" : v.cond_state || "" }], true);
      });
    }
    if (mode === "users") {
      if (!this._users && !this._usersAsked && this._hass) { this._usersAsked = true; this._loadUsers(); }
      const known = this._users || [];
      const options = [...known, ...one.users.filter((u) => !known.some((k) => k.value === u)).map((u) => ({ value: u, label: u }))];
      this._form(parent, [{ name: "cond_users", selector: { select: { multiple: true, options } } }], { cond_users: one.users }, (v) => set([{ condition: "user", users: v.cond_users || [] }], true));
      if (this._users && !known.length) this._el("p", "note", "The list of users is only shown to administrators.", parent);
    }
    if (mode === "custom") {
      this._form(parent, [{ name: "cond_yaml", selector: { object: {} } }], { cond_yaml: list }, (v) => {
        set(asList(v.cond_yaml).length ? v.cond_yaml : undefined, false); // no re-render: the editor would lose the cursor
        problem.textContent = conditionProblem(v.cond_yaml);
      });
      const problem = this._el("p", "err", conditionProblem(list), parent);
      this._el("p", "note", "All conditions must be true. Supported: state, numeric_state, user, screen, time, and, or, not.", parent);
    }
  }

  _step_displays(body) {
    const c = this._config;
    if (!this._users && !this._usersAsked && this._hass) { this._usersAsked = true; this._loadUsers(); }
    const users = this._users || [];
    const select = (name, options, more = {}) => ({ name, selector: { select: { mode: "dropdown", options, ...more } } });
    const pages = pageOrder(c).filter((k) => k !== "climate" && c.pages[k].enabled && !ksChosen(c, k)).flatMap((k) =>
      k === "home" ? c.pages.home.screens.map((_, i) => ({ value: i ? `home-${i + 1}` : "home", label: i ? `Home ${i + 1}` : "Home" })) : [{ value: PAGE_META[k].path, label: PAGE_INFO[k].title }]);
    if (pageLights(c).length) pages.push({ value: LIGHTS_PATH, label: "Lights" });
    c.displays.forEach((d, i) => {
      const box = this._el("div", "cardbox", undefined, body);
      const known = users.some((u) => u.value === d.user) || !d.user ? users : [...users, { value: d.user, label: d.name || d.user }];
      this._form(box, [
        { ...select("user", known, { custom_value: true }), required: true },
        select("device", Object.entries(DEVICES).map(([value, x]) => ({ value, label: x.label }))),
        select("start_page", pages),
      ], { user: d.user || undefined, device: d.device || undefined, start_page: d.start_page || undefined }, (v) =>
        this._change(() => {
          const user = String(v.user || "").trim();
          if (user !== d.user) d.name = users.find((u) => u.value === user)?.label || "";
          Object.assign(d, { user, device: v.device || "", start_page: v.start_page || "" });
        }));
      this._picturePicker(box, d.custom_background, (id) => this._change(() => (d.custom_background = id), true));
      this._form(box, [{ name: "custom_background", selector: { text: {} } }], { custom_background: d.custom_background || "" }, (v) => this._change(() => (d.custom_background = String(v.custom_background || "").trim())));
      if (c.pages.music.enabled) this._musicFields(box, d.music || { entity: "", players_from: "", area: "", players: [] }, d);
      this._button(box, "Remove", () => this._change((cfg) => cfg.displays.splice(i, 1), true), "btn small");
    });
    this._button(body, "Add a display", () => this._change((cfg) => cfg.displays.push({ user: "", name: "", device: "", custom_background: "", start_page: "" }), true), "btn small");
    if (this._users && !users.length) this._el("p", "note", "The list of users is only shown to administrators. You can type a user's display name instead.", body);
    this._el("p", "note", "Anything left blank uses the dashboard's own setting, and so does everyone not listed. The start page is used when the display opens the dashboard's address without a page name, such as /dashboard-example. An address that ends in a page name always opens that page.", body);
  }

  // The scheme's colours (read from the picture, or taken from the gradient), each with a colour picker to change it.
  _paletteSection(body) {
    const c = this._config;
    this._palBox = null;
    if (c.color_scheme === "picture" && !backgroundImage(c)) return;
    const wrap = this._el("div", "palette", undefined, body);
    this._el("div", "t", "Colours", wrap);
    this._el("p", "note", "Picked automatically from the colour scheme and used for the buttons, blocks and text. Change any of them if you prefer." + (c.color_mode === "dark" ? "" : " In light mode the blocks are a pale main colour, and their text is the button text colour."), wrap);
    this._palBox = this._el("div", "pal", "Reading colours...", wrap);
    this._refreshPalette();
  }

  async _refreshPalette() {
    const box = this._palBox;
    if (!box || !box.isConnected) return;
    const c = this._config;
    const auto = await resolvePalette(c, this._hass);
    if (!box.isConnected || box !== this._palBox) return;
    box.textContent = "";
    for (const k of PALETTE_KEYS) {
      const [title, hint] = PALETTE_INFO[k];
      const row = this._el("label", "palrow", undefined, box);
      const input = document.createElement("input");
      input.type = "color";
      input.value = applyPaletteOverride(auto, c.palette_override)[k].toLowerCase();
      input.addEventListener("input", () => this._change((cfg) => { cfg.palette_override = { ...cfg.palette_override, [k]: input.value.toUpperCase() }; }));
      row.appendChild(input);
      const txt = this._el("span", "", undefined, row);
      this._el("span", "n", title, txt);
      this._el("span", "d", hint, txt);
    }
    if (Object.keys(c.palette_override || {}).length) this._button(box, "Reset to automatic colours", () => this._change((cfg) => (cfg.palette_override = {}), true), "btn small");
  }

  _step_pages(body) {
    const grid = this._el("div", "tiles", undefined, body);
    for (const k of PAGE_ORDER) {
      const info = PAGE_INFO[k];
      const on = this._config.pages[k].enabled;
      this._tile(grid, on, () => this._change((c) => (c.pages[k].enabled = !on), true), (t) => {
        const ic = document.createElement("ha-icon");
        ic.setAttribute("icon", info.icon);
        t.appendChild(ic);
        this._el("div", "t", info.title + (on ? "  ✓" : ""), t);
        this._el("div", "d", info.desc, t);
      });
    }
    // the order of the chosen pages: in the navbar, in the wizard and when swiping
    const chosen = pageOrder(this._config).filter((k) => this._config.pages[k].enabled);
    if (chosen.length > 1) this._pageOrder(body, chosen);
    const buttons = this._conditional("pages");
    if (!buttons.length) return;
    this._el("h3", "", "When each button shows", body).style.marginTop = "24px";
    this._el("p", "note", "A condition only hides the button in the navbar. The page itself still opens from its address.", body);
    for (const [key, name] of buttons) {
      const row = this._el("div", "cardbox", undefined, body);
      this._el("h3", "", name, row);
      this._visibility(row, "pages", key);
    }
  }

  _pageOrder(body, chosen) {
    const head = this._el("h3", "", "Order", body);
    head.style.marginTop = "24px";
    this._el("p", "note", "The order of the pages in the navbar and when swiping between them. The first page is the one the dashboard opens on.", body);
    chosen.forEach((k, i) => {
      const row = this._el("div", "orow", undefined, body);
      const ic = document.createElement("ha-icon");
      ic.setAttribute("icon", PAGE_INFO[k].icon);
      row.appendChild(ic);
      this._el("div", "n", `${i + 1}. ${PAGE_INFO[k].title}`, row);
      const move = (dir) => this._change((c) => {
        const full = pageOrder(c);
        const other = chosen[i + dir];
        const a = full.indexOf(k), b = full.indexOf(other);
        [full[a], full[b]] = [full[b], full[a]];
        c.page_order = full;
      }, true);
      const up = this._button(row, "↑", () => move(-1), "btn small");
      const down = this._button(row, "↓", () => move(1), "btn small");
      up.setAttribute("aria-label", "Move " + PAGE_INFO[k].title + " up");
      down.setAttribute("aria-label", "Move " + PAGE_INFO[k].title + " down");
      if (i === 0) up.disabled = true;
      if (i === chosen.length - 1) down.disabled = true;
    });
  }

  _step_home(body) {
    const h = this._config.pages.home;
    // layout and quick_buttons mirror the first home screen; if something set them directly (an older config), the first screen follows
    if (h.screens[0].layout !== h.layout || h.screens[0].quick_buttons !== h.quick_buttons) {
      h.screens[0].layout = HOME_LAYOUTS.includes(h.layout) ? h.layout : "clock";
      h.screens[0].quick_buttons = h.quick_buttons;
    }
    const LAYOUT_TILES = [
      ["clock", "Clock", "Time and weather, nothing else."],
      ["controls", "Clock + 2 Cards", "Time and weather, plus two cards that control devices or show data."],
      ["controls3", "Clock + 3 Cards", "Time and weather, plus three cards that control devices or show data."],
      ["controls4", "Clock + 4 Cards", "Time and weather, plus four cards that control devices or show data."],
    ]
      // only the layouts the screen has room for (the weather card takes one place); one that is already in use can still be turned off
      .filter(([key]) => !(CARD_COUNTS[key] > formOf(this._config.device).maxBlocks - 1) || h.screens.some((x) => x.layout === key));
    const screens = h.screens;
    const grid = this._el("div", "tiles", undefined, body);
    LAYOUT_TILES.forEach(([key, title, desc]) => {
      const at = screens.findIndex((x) => x.layout === key);
      this._tile(
        grid,
        at >= 0,
        () => this._change((c) => {
          const list = c.pages.home.screens;
          const k = list.findIndex((x) => x.layout === key);
          if (k >= 0) { if (list.length > 1) list.splice(k, 1); } // at least one home screen stays
          else list.push({ layout: key, quick_buttons: [] });
        }, true),
        (t) => {
          this._el("div", "t", title + (at >= 0 && screens.length > 1 ? `  ✓ ${at + 1}` : ""), t);
          this._el("div", "d", desc, t);
        }
      );
    });
    this._el("p", "note", "Choose one or more home screens. Each one is a page of its own: the first is Home, the others are Home 2, Home 3 and so on, in the order you chose them.", body);
    const w = this._el("div", "", undefined, body);
    w.style.marginTop = "16px";
    const clockBox = this._el("div", "", undefined, w);
    clockBox.style.marginBottom = "16px";
    this._form(clockBox, [{ name: "time_format", selector: { select: { mode: "dropdown", options: TIME_FORMATS.map(([value, label]) => ({ value, label })) } } }], this._config, (v) =>
      this._change((c) => (c.time_format = v.time_format || "auto"))
    );
    this._form(w, [{ name: "weather", selector: { entity: { domain: "weather" } } }], h, (v) =>
      this._change((c) => (c.pages.home.weather = v.weather || ""))
    );
    this._el("p", "note", screens.some((x) => x.layout in CARD_COUNTS) ? "With cards a weather card is always shown; leave this blank to use the first weather entity Home Assistant has." : "Weather is optional. Leave blank for a clock only.", body);
    screens.forEach((screen, n) => {
      // every home screen has its own section: the icon of its navbar button, and its cards
      const head = this._el("h3", "", screens.length > 1 ? `${n ? "Home " + (n + 1) : "Home"}: ${LAYOUT_TILES.find((x) => x[0] === screen.layout)?.[1] || screen.layout}` : "Navbar icon", body);
      head.style.marginTop = "24px";
      this._form(body, [{ name: "icon", label: n ? "Navbar icon (default mdi:home-outline)" : "Navbar icon (default mdi:home)", selector: { icon: {} } }], screen, (v) => this._change((c) => { c.pages.home.screens[n].icon = v.icon || ""; }));
      if (!(screen.layout in CARD_COUNTS)) return;
    const list = screen.quick_buttons;
    // exactly the number of cards the layout name says (the weather card is added on top), fewer if the screen cannot fit them
    const slots = Math.min(CARD_COUNTS[screen.layout], formOf(this._config.device).maxBlocks - 1);
    while (list.length < slots) list.push({ entity: "", name: "", icon: "" });
    list.slice(0, slots).forEach((item, i) => {
      const row = this._el("div", "cardbox", undefined, body);
      this._el("h3", "", `Card ${i + 1}`, row);
      const ks = this._config.kiosk_satellite;
      const sc = item.shortcut || "none";
      const on = ks.enabled && sc !== "none"; // this card is a button for a Kiosk Satellite view
      const device = this._config.device;
      const lay = screen.layout;
      const how = on || !canChooseDisplay(item, device, lay) ? "" : displayOf(item, device, lay); // no graph to choose for a view button, a number on a small screen, or with four cards
      const camViews = [...new Set([...kioskEntities(this._hass, ksRef(ks)).buttons, item.shortcut_view].filter(Boolean))];
      const camName = (id) => { const m = /\bShow (.+)$/i.exec(this._hass?.states?.[id]?.attributes?.friendly_name || ""); return m ? m[1] : id; };
      // changes to this card; wantOn is whether it opens a Kiosk Satellite view (the switch above the fields)
      const apply = (v, wantOn) => {
        const prev = list[i] || item;
        const kindChanged = (v.entity || "").split(".")[0] !== (prev.entity || "").split(".")[0];
        if (kindChanged) delete v.display;
        if (!wantOn) {
          delete v.shortcut;
          delete v.shortcut_view;
        } else {
          if (!v.shortcut || v.shortcut === "none") v.shortcut = "calendar";
          if (v.shortcut === "cameras" && !v.shortcut_view) v.shortcut_view = kioskEntities(this._hass, ksRef(ks)).buttons[0] || "";
          if (v.shortcut !== "cameras") delete v.shortcut_view;
        }
        this._change(() => (list[i] = v), (kindChanged && (canChooseDisplay(v, device, lay) || !!how)) || wantOn !== on || (wantOn && (v.shortcut === "cameras") !== (sc === "cameras")));
      };
      if (ks.enabled) {
        // a switch of our own (a button), so it does not depend on how Home Assistant's switch fires its events
        const t = this._el("div", "kstoggle", undefined, row);
        this._el("span", "", "Open a Kiosk Satellite view", t);
        const sw = this._el("button", "kswitch" + (on ? " on" : ""), undefined, t);
        sw.type = "button";
        sw.setAttribute("role", "switch");
        sw.setAttribute("aria-checked", String(on));
        sw.setAttribute("aria-label", "Open a Kiosk Satellite view");
        t.addEventListener("click", () => apply({ ...(list[i] || item) }, !on));
      }
      this._form(
        row,
        [
          ...(on ? [{ name: "shortcut", label: "View", selector: { select: { mode: "dropdown", options: Object.entries(KS_SHORTCUTS).map(([value, label]) => ({ value, label })) } } }] : []),
          ...(on && sc === "cameras" ? [{ name: "shortcut_view", label: "Camera view to open", selector: camViews.length ? { select: { mode: "dropdown", options: camViews.map((id) => ({ value: id, label: camName(id) })) } } : { entity: { domain: "button" } } }] : []),
          // off: the Home Assistant entity (the card type follows the entity)
          ...(!on ? [{ name: "entity", selector: { entity: {} } }] : []),
          { name: "name", ...(on ? { label: "Name (leave blank to use the name of the view)" } : {}), selector: { text: {} } },
          { name: "icon", selector: { icon: {} } },
          ...(how ? [{ name: "display", selector: { select: { mode: "dropdown", options: [{ value: "graph", label: "Graph" }, { value: "value", label: "Current value" }] } } }] : []),
        ],
        { ...item, ...(how ? { display: how } : {}), ...(ks.enabled ? { shortcut: on ? sc : undefined } : {}) },
        (v) => apply(v, on)
      );
    });
    });
  }

  _step_baby(body) {
    this._form(body, [{ name: "camera", selector: { entity: { domain: "camera" } } }], this._config.pages.baby, (v) =>
      this._change((c) => (c.pages.baby.camera = v.camera || ""))
    );
  }

  _step_satellite(body) {
    const k = this._config.kiosk_satellite;
    const grid = this._el("div", "tiles", undefined, body);
    [[false, "No", "Use Home Assistant dashboard pages."], [true, "Yes, I use Kiosk Satellite", "Choose its built-in views for Calendar, Cameras and Timer."]].forEach(([on, title, desc]) =>
      this._tile(grid, !!k.enabled === on, () => this._change((c) => (c.kiosk_satellite.enabled = on), true), (t) => {
        this._el("div", "t", title, t);
        this._el("div", "d", desc, t);
      })
    );
    if (!k.enabled) return;
    const w = this._el("div", "", undefined, body);
    w.style.marginTop = "16px";
    this._form(w, [{ name: "device", label: "Kiosk Satellite device", selector: { device: { integration: "esphome" } } }], k, (v) =>
      this._change((c) => {
        const changed = (v.device || "") !== (c.kiosk_satellite.device || "");
        c.kiosk_satellite.device = v.device || "";
        c.kiosk_satellite.entity = "";
        if (!changed) return;
        // another device has other entities: forget the ones found on the old device and look them up again on the new one
        const f = kioskEntities(this._hass, ksRef(c.kiosk_satellite));
        c.pages.calendar.ks_entity = ksChosen(c, "calendar") ? f.calendar : "";
        c.pages.cameras.ks_entity = ksChosen(c, "cameras") ? f.buttons.find((b) => /camera/.test(b)) || f.buttons[0] || "" : "";
        for (const b of (c.pages.home.screens || []).flatMap((x) => x.quick_buttons || [])) if (b.shortcut === "cameras") b.shortcut_view = f.buttons.find((x) => /camera/.test(x)) || f.buttons[0] || "";
        for (const sc of c.navbar.shortcuts || []) if (sc.view === "cameras") sc.shortcut_view = f.buttons.find((x) => /camera/.test(x)) || f.buttons[0] || "";
      }, true)
    );
    this._el("p", "note", "Choose your Kiosk Satellite device. Its Calendar view and camera view entities are found from it. They only exist when Expose kiosk entities is on in the Kiosk Satellite app.", body);
    if (ksRef(k)) {
      const f = kioskEntities(this._hass, ksRef(k));
      this._el("p", "note", f.calendar || f.camera || f.buttons.length
        ? "Found: " + [f.calendar && "Calendar view (" + f.calendar + ")", f.camera && "Camera view (" + f.camera + ")", f.buttons.length && f.buttons.length + " camera view button" + (f.buttons.length > 1 ? "s" : "")].filter(Boolean).join(", ") + "."
        : "No Calendar view or Camera view entity was found on that device. Check that Expose kiosk entities is on in the Kiosk Satellite app and that you chose the right device.", body);
    }
  }

  // "Home Assistant Dashboard" or "Built-in Kiosk Satellite" for the Calendar, Cameras and Timer pages. Returns true when Kiosk Satellite is chosen.
  _ksChoice(body, key) {
    const c = this._config;
    if (!c.kiosk_satellite.enabled) return false;
    const on = c.pages[key].source === "kiosk_satellite";
    const grid = this._el("div", "tiles", undefined, body);
    grid.style.marginBottom = "16px";
    [["dashboard", "Home Assistant Dashboard", "A page of this dashboard."], ["kiosk_satellite", "Built-in Kiosk Satellite", "Opens Kiosk Satellite's own view."]].forEach(([src, title, desc]) =>
      this._tile(grid, (src === "kiosk_satellite") === on, () => this._change((cfg) => {
        cfg.pages[key].source = src;
        const f = kioskEntities(this._hass, ksRef(cfg.kiosk_satellite));
        if (src === "kiosk_satellite" && key === "calendar" && !cfg.pages.calendar.ks_entity) cfg.pages.calendar.ks_entity = f.calendar;
        if (src === "kiosk_satellite" && key === "cameras" && !cfg.pages.cameras.ks_entity) cfg.pages.cameras.ks_entity = f.buttons.find((b) => /camera/.test(b)) || f.buttons[0] || "";
      }, true), (t) => {
        this._el("div", "t", title, t);
        this._el("div", "d", desc, t);
      })
    );
    return on;
  }

  _step_cameras(body) {
    if (this._ksChoice(body, "cameras")) {
      // the camera views found on the Kiosk Satellite device (each has a "Show <view>" button), named as in the app
      const cur = this._config.pages.cameras.ks_entity;
      const ids = [...new Set([...kioskEntities(this._hass, ksRef(this._config.kiosk_satellite)).buttons, cur].filter(Boolean))];
      const viewName = (id) => { const m = /\bShow (.+)$/i.exec(this._hass?.states?.[id]?.attributes?.friendly_name || ""); return m ? m[1] : id; };
      this._form(
        body,
        [{ name: "ks_entity", label: "Camera view to open", selector: ids.length ? { select: { mode: "dropdown", options: ids.map((id) => ({ value: id, label: viewName(id) })) } } : { entity: { domain: "button" } } }],
        this._config.pages.cameras,
        (v) => this._change((c) => (c.pages.cameras.ks_entity = v.ks_entity || ""))
      );
      this._el("p", "note", "The navbar button shows this camera view. Camera views are the ones you set up in the Kiosk Satellite app, each with its own Show button. After adding a view, restart the app or toggle ESPHome off and on so it appears here. The button needs the navbar, so it is not available if you hide the navbar.", body);
      return;
    }
    const list = this._config.pages.cameras.cameras;
    if (!list.length) list.push({ entity: "", title: "" });
    if (!isSmall(this._config.device)) {
      this._form(
        body,
        [{ name: "layout", label: "Layout", selector: { select: { mode: "dropdown", options: [{ value: "swipe", label: "One camera at a time (swipe)" }, { value: "grid", label: "All cameras in a 2 column grid" }] } } }],
        this._config.pages.cameras,
        (v) => this._change((c) => (c.pages.cameras.layout = v.layout || "swipe"))
      );
    }
    this._list(
      body,
      list,
      [
        { name: "entity", selector: { entity: { domain: "camera" } } },
        { name: "title", selector: { text: {} } },
      ],
      "Add camera",
      { entity: "", title: "" }
    );
  }

  _step_climate(body) {
    this._form(
      body,
      [{ name: "entity", label: "Climate entity (air conditioner / thermostat)", selector: { entity: { domain: "climate" } } }],
      this._config.pages.climate,
      (v) => this._change((c) => (c.pages.climate.entity = v.entity || ""))
    );
    this._el("p", "note", "Shows Home Assistant's thermostat card with a fan-mode dropdown and mode buttons.", body);
    this._el("p", "note", "The pop-up is opened from the navbar, so it only works with the navbar shown. It is not available if you hide the navbar.", body);
  }

  _step_weather(body) {
    const w = this._config.pages.weather;
    this._form(
      body,
      [{ name: "entity", label: "Weather entity", selector: { entity: { domain: "weather" } } }],
      { entity: w.entity || this._config.pages.home.weather || "" },
      (v) => this._change((c) => (c.pages.weather.entity = v.entity || ""))
    );
    this._el("p", "note", "A full-screen forecast: current conditions and the coming days.", body);
  }

  _step_calendar(body) {
    if (this._ksChoice(body, "calendar")) {
      this._form(
        body,
        [
          { name: "ks_entity", label: "Kiosk Satellite Calendar view entity", selector: { entity: { domain: "select" } } },
          { name: "ks_view", label: "Open the calendar on", selector: { select: { mode: "dropdown", options: ["Day", "Week", "Month", "Schedule"] } } },
        ],
        this._config.pages.calendar,
        (v) => this._change((c) => { c.pages.calendar.ks_entity = v.ks_entity || ""; c.pages.calendar.ks_view = v.ks_view || "Week"; })
      );
      this._el("p", "note", "The navbar button opens Kiosk Satellite's own calendar. It shows the calendars you set up in the Kiosk Satellite app. It needs the navbar, so it is not available if you hide the navbar.", body);
      return;
    }
    const list = this._config.pages.calendar.entities;
    if (!list.length) list.push({ entity: "" });
    this._list(body, list, [{ name: "entity", label: "Calendar", selector: { entity: { domain: "calendar" } } }, { name: "label", label: "Label (optional: text, or a person entity)", selector: { text: {} } }], "Add calendar", { entity: "", label: "" });
  }

  _step_timer(body) {
    if (this._ksChoice(body, "timer")) {
      this._el("p", "note", "The navbar button opens the Timers view built into Kiosk Satellite (a ks://timers link). Voice timers appear there. It needs the navbar, so it is not available if you hide the navbar.", body);
      return;
    }
    const t = this._config.pages.timer, max = Math.max(...Object.values(FORMS).map((f) => f.timers.count.length));
    this._el("p", "note", `Add timer helpers, one for each timer that can run at the same time. The timers then run in Home Assistant: every display shows the same ones, and they keep going when a page is reloaded. A tablet shows up to ${FORMS.tablet.timers.count.length}, a small screen the first ${FORMS.small.timers.count.length}.`, body);
    this._el("p", "note", "Create them under Settings > Devices & services > Helpers, with Restore turned on so they survive a restart of Home Assistant.", body);
    this._list(body, t.entities, [{ name: "entity", label: "Timer helper", selector: { entity: { domain: "timer" } } }, { name: "name", label: "Name on the display (optional)", selector: { text: {} } }], "Add timer helper", { entity: "", name: "" }, max);
    this._el("p", "note", "This page makes no sound. For an alert, create an automation in Home Assistant that runs when a timer finishes.", body);
    if (t.entities.length) {
      // 4096: the players that can be stopped
      this._form(
        body,
        [{ name: "alert_player", label: "Alert player (optional)", selector: { entity: { filter: { domain: "media_player", supported_features: [4096] } } } }],
        t,
        (v) => this._change((c) => (c.pages.timer.alert_player = v.alert_player || ""))
      );
      this._el("p", "note", "The player your automation uses for the alert. Stop on \"Time's up\" then also stops whatever it is playing. Without one, Stop only clears the message on that display.", body);
    }
    this._el("p", "note", "Without helpers, the page uses the Simple Timer Card: timers stay in this browser, and voice timers (Google, Voice PE) appear by themselves. With helpers, voice timers are not shown.", body);
  }

  _step_music(body) {
    const m = this._config.pages.music;
    this._musicFields(body, m);
    this._el("p", "note", "The player is one speaker, or a group player from Music Assistant. The page always opens on it. Any other players you offer are listed beside it, to control them instead or, if Music Assistant allows it, to add them to the player and remove them.", body);
    this._el("p", "note", "Added or removed speakers last until Music Assistant restarts or the group's settings are saved. Adding a speaker that is off turns it on, and perhaps the TV it belongs to. For a group player, turn on \"Enable dynamic members\" in Music Assistant.", body);
    this._form(
      body,
      [
        { name: "favorites", label: "Favourites to show", selector: { select: { multiple: true, mode: "list", options: Object.entries(FAVORITES).map(([value, [label]]) => ({ value, label })) } } },
        { name: "replace_queue", label: "A tap replaces the queue", selector: { boolean: {} } },
        { name: "search", label: "Search", selector: { boolean: {} } },
        { name: "music_address", label: "Music Assistant address (optional)", selector: { text: {} } },
        { name: "picture_hosts", label: "Picture addresses (optional)", selector: { text: { multiple: true } } },
      ],
      m,
      (v) => this._change(() => Object.assign(m, { favorites: v.favorites || [], replace_queue: v.replace_queue !== false, search: v.search === true, music_address: String(v.music_address || "").trim(), picture_hosts: (v.picture_hosts || []).map((x) => String(x || "").trim()).filter(Boolean) }))
    );
    this._el("p", "note", "With \"A tap replaces the queue\" off, a favourite or search result is added to the end of the queue instead, so songs already waiting stay. With no favourites chosen, they are not shown.", body);
    this._el("p", "note", "Search adds a button that finds songs, artists, albums, playlists and radio in Music Assistant. It needs a screen with a keyboard.", body);
    this._el("p", "note", "The covers of favourites, of songs in the queue and of what you search for don't come through Home Assistant. With Music Assistant's address filled in, such as https://music.example, this display loads them from there. It must be an address this display can open, and Home Assistant itself must be opened over https.", body);
    this._el("p", "note", "Picture addresses are for covers Music Assistant can't give, such as https://covers.example/. The display then loads them straight from that service, which sees the display's internet address. Nothing else is contacted. A cover from anywhere else is an icon.", body);
  }

  // The player and the others to offer, for the dashboard or for one display (where a blank one means the dashboard's).
  _musicFields(body, m, display) {
    const blank = !!display;
    const player = { entity: { filter: { integration: "music_assistant", domain: "media_player" } } }, text = blank ? " on this display" : "";
    this._form(
      body,
      [
        { name: "entity", label: blank ? "Music player on this display" : "Player", selector: player },
        { name: "players_from", label: `Other players to offer${text}`, selector: { select: { mode: "dropdown", options: Object.entries(PLAYERS_FROM).map(([value, label]) => ({ value, label })) } } },
        ...(m.players_from === "area" ? [{ name: "area", label: "Area", required: true, selector: { area: { entity: player.entity.filter } } }] : []),
      ],
      { entity: m.entity || undefined, players_from: m.players_from || undefined, area: m.area || undefined },
      (v) => {
        const from = v.players_from || (blank ? "" : "list");
        if (display) display.music = m; // only written once something is chosen
        this._change(() => Object.assign(m, { entity: v.entity || "", players_from: from, area: (v.players_from === "area" ? v.area : m.area) || "" }), from !== m.players_from || (v.area || "") !== (m.area || ""));
      }
    );
    if (m.players_from === "list") this._list(body, m.players, [{ name: "entity", label: "Player", selector: player }, { name: "name", label: "Name on the display (optional)", selector: { text: {} } }], "Add a player", { entity: "", name: "" });
    else if (m.players_from && this._hass) {
      const names = (from) => musicPlayers({ ...m, players_from: from }, this._hass), now = names(m.players_from);
      this._el("p", "note", now.length ? `Now: ${now.map((x) => x.name).join(", ")}.` : "No players found.", body);
      const areaOf = (id) => { const e = this._hass.entities[id]; return e.area_id || this._hass.devices?.[e.device_id]?.area_id; };
      const none = m.players_from === "area" ? names("all").filter((x) => !areaOf(x.entity)) : [];
      if (none.length) this._el("p", "note", `Not in any area: ${none.map((x) => x.name).join(", ")}.`, body);
    }
  }

  _step_shopping(body) {
    this._form(
      body,
      [{ name: "entity", label: "List", selector: { entity: { domain: "todo" } } }],
      this._config.pages.shopping,
      (v) => this._change((c) => (c.pages.shopping.entity = v.entity || ""))
    );
  }

  // How people move between pages: the navbar (with a picture of it) or swiping; the light shortcut and, with Kiosk Satellite, buttons for its views.
  _step_navbar(body) {
    const n = this._config.navbar;
    const ks = this._config.kiosk_satellite;
    const shots = NAVBAR_SHOTS[isSmall(this._config.device) ? "small" : "tablet"];
    const grid = this._el("div", "tiles cols2", undefined, body);
    [
      [false, "Navbar", "A bar of buttons at the side to switch pages.", shots.on],
      [true, "No navbar", "Swipe left or right between pages instead.", shots.off],
    ].forEach(([hide, title, desc, src]) =>
      this._tile(grid, !!n.hide === hide, () => this._change((c) => (c.navbar.hide = hide), true), (t) => {
        const img = this._el("img", "shot", undefined, t);
        img.src = src;
        img.alt = title + " preview";
        this._el("div", "t", title, t);
        this._el("div", "d", desc, t);
      })
    );
    if (n.hide) {
      this._el("p", "note", "Swiping between pages needs the hass-swipe-navigation card from the Marketplace. If you use Kiosk Satellite on this display, you can enable swipe navigation there instead. The climate pop-up, the light button with its Lights page and Kiosk Satellite shortcuts live in the navbar, so add the thermostat and light as Home cards instead.", body);
      return;
    }
    const light = this._el("div", "", undefined, body);
    light.style.marginTop = "16px";
    const entity = { entity: { domain: "light" } };
    const toPage = n.light_action === "page";
    const lights = this._config.pages.lights.entities;
    this._form(light, [{ name: "light_action", selector: { select: { mode: "dropdown", options: [{ value: "toggle", label: "Switches one light on and off" }, { value: "page", label: "Opens a page with your lights" }] } } }], n, (v) =>
      this._change((c) => {
        c.navbar.light_action = v.light_action || "toggle";
        if (c.navbar.light_action === "page" && !lights.length) lights.push({ entity: n.light_entity || "", name: "", icon: "" }); // start from the light it switched
      }, true));
    if (toPage) {
      const max = Math.max(...Object.values(FORMS).map((f) => f.maxLights));
      this._list(light, lights, [{ name: "entity", label: "Light", selector: entity }, { name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }], "Add light", { entity: "", name: "", icon: "" }, max);
      this._el("p", "note", `The light button at the bottom of the navbar opens this page. It shows as on while any of these lights is on. A tablet has room for ${FORMS.tablet.maxLights} lights and a small screen for the first ${FORMS.small.maxLights}.`, body);
    } else {
      this._form(light, [{ name: "light_entity", selector: entity }], n, (v) => this._change((c) => (c.navbar.light_entity = v.light_entity || ""), !v.light_entity !== !n.light_entity)); // the button's conditions come and go with it
      this._el("p", "note", "Adds a light button to the bottom of the navbar that switches this light on and off.", body);
    }
    this._visibility(this._el("div", "", undefined, body), "navbar", "light");
    if (!ks.enabled) return;

    // Kiosk Satellite shortcuts: buttons that open one of its views
    const head = this._el("h3", "", "Kiosk Satellite shortcuts", body);
    head.style.marginTop = "24px";
    this._el("p", "note", "Add buttons to the navbar that open one of Kiosk Satellite's own views.", body);
    const list = n.shortcuts || (n.shortcuts = []);
    const camViews = (extra) => [...new Set([...kioskEntities(this._hass, ksRef(ks)).buttons, extra].filter(Boolean))];
    const camName = (id) => ksCameraName(this._hass, id) || id;
    list.forEach((sc, i) => {
      const row = this._el("div", "cardbox", undefined, body);
      this._el("h3", "", `Shortcut ${i + 1}`, row);
      this._form(
        row,
        [
          { name: "view", label: "View", selector: { select: { mode: "dropdown", options: Object.entries(KS_SHORTCUTS).map(([value, label]) => ({ value, label })) } } },
          ...(sc.view === "cameras"
            ? [{ name: "shortcut_view", label: "Camera view to open", selector: camViews(sc.shortcut_view).length ? { select: { mode: "dropdown", options: camViews(sc.shortcut_view).map((id) => ({ value: id, label: camName(id) })) } } : { entity: { domain: "button" } } }]
            : []),
          { name: "icon", selector: { icon: {} } },
        ],
        sc,
        (v) => {
          if (v.view === "cameras" && !v.shortcut_view) v.shortcut_view = kioskEntities(this._hass, ksRef(ks)).buttons[0] || "";
          if (v.view !== "cameras") delete v.shortcut_view;
          this._change(() => (list[i] = v), (v.view === "cameras") !== (sc.view === "cameras"));
        }
      );
      this._visibility(row, "navbar", `shortcut-${i}`);
      this._button(row, "Remove", () => this._change(() => { list.splice(i, 1); this._visMode = {}; }, true), "btn small"); // the others move up
    });
    this._button(body, "Add shortcut", () => this._change(() => list.push({ view: "calendar", icon: "" }), true), "btn small");
  }

  _step_kiosk(body) {
    const c = this._config;
    const grid = this._el("div", "tiles", undefined, body);
    HEADER_MODES.forEach((mode) =>
      this._tile(grid, c.header === mode, () => this._change((cfg) => (cfg.header = mode), true), (t) => {
        this._el("div", "t", HEADER_INFO[mode][0], t);
        this._el("div", "d", HEADER_INFO[mode][1], t);
      })
    );
    if (c.header === "hidden") {
      const w = this._el("div", "", undefined, body);
      w.style.marginTop = "16px";
      this._form(w, [{ name: "header_users", selector: { text: {} } }], { header_users: c.header_users }, (v) =>
        this._change((cfg) => (cfg.header_users = v.header_users || ""))
      );
      this._el("p", "note", "If you list nobody, the header is hidden for everyone, you included. To see it again, add ?disable_km to the dashboard's address.", body);
    }
    if (c.header !== "managed" && this._hasKioskBlock) {
      this._el("p", "err", "This dashboard has its own kiosk_mode block. This choice is used instead of it. The block stays saved, and works again when you choose Managed by Kiosk Mode.", body);
    }
    this._el("p", "note", "Hiding the header needs the kiosk-mode card from the Marketplace. To hide the sidebar too, or to choose by user, use Managed by Kiosk Mode with your own kiosk_mode block. If you use Kiosk Satellite on this display, you can hide the header there instead.", body);
  }

  _step_review(body) {
    const c = this._config;
    const row = (a, b) => {
      const r = this._el("div", "sum", undefined, body);
      this._el("span", "", a, r);
      this._el("span", "", b, r);
    };
    row("Device", DEVICES[c.device].label);
    row("Colour scheme", SCHEMES[c.color_scheme].label);
    row("Light or dark", COLOR_MODES[c.color_mode]);
    row("Background", BACKGROUND_KINDS[c.background]);
    row("Kiosk Satellite", c.kiosk_satellite.enabled ? "Yes" + (KS_PAGES.filter((k) => ksChosen(c, k)).length ? " (built-in: " + KS_PAGES.filter((k) => ksChosen(c, k)).map((k) => PAGE_INFO[k].title).join(", ") + ")" : "") : "No");
    row("Pages", pageOrder(c).filter((k) => c.pages[k].enabled).map((k) => PAGE_INFO[k].title).join(", "));
    row("Displays with their own settings", c.displays.length ? c.displays.map((d) => d.name || d.user).filter(Boolean).join(", ") : "None");
    row("Header", HEADER_INFO[c.header][0]);
    row("Navbar", c.navbar.hide ? "Hidden (swipe between pages)" : [pageLights(c).length ? `Lights page (${pageLights(c).length})` : c.navbar.light_entity && "Light shortcut", c.kiosk_satellite.enabled && (c.navbar.shortcuts || []).length && `${c.navbar.shortcuts.length} Kiosk Satellite shortcut${c.navbar.shortcuts.length > 1 ? "s" : ""}`].filter(Boolean).join(", ") || "Shown");
    // steps left incomplete (possible now that steps can be visited in any order), each one a button that goes to it
    const steps = this._steps();
    steps.forEach((id, idx) => {
      const problem = id === "review" ? "" : this._validate(id);
      if (problem) this._button(body, `${STEP_INFO[id][0]}: ${problem}`, () => { this._error = ""; this._step = idx; this._render(); }, "btn small fix");
    });
    const missing = missingDependencies(c);
    if (missing.length) {
      this._el("p", "err", "Still missing: " + [...new Set(missing.map((m) => m.name))].join(", ") + ".", body);
    }
    const det = this._el("details", "", undefined, body);
    this._el("summary", "", "Advanced", det);
    this._form(det, [{ name: "dashboard_path", selector: { text: {} } }], c, (v) =>
      this._change((cfg) => (cfg.dashboard_path = v.dashboard_path || ""))
    );
    if (!this._standalone) {
      this._el("p", "note", "Use Save in the dashboard editor to apply these changes.", body);
    }
  }

  async _save() {
    try {
      if (!this._saved) throw new Error("this dashboard's settings haven't loaded yet");
      const strategy = { type: STRATEGY_TYPE, ...this._config, configured: true };
      // saving replaces the whole dashboard config, so read it again and keep everything outside strategy (such as kiosk_mode)
      const current = await this._readDashboard(true);
      await this._hass.callWS({
        type: "lovelace/config/save",
        url_path: this._urlPath(),
        config: { ...current, strategy },
      });
      this._status = "Saved - reloading...";
      this._render();
      setTimeout(() => location.reload(), 600);
    } catch (e) {
      this._status = "Save failed: " + (e?.message || e);
      this._render();
    }
  }
}
customElements.define("shared-display-editor", SharedDisplayEditor);

// The setup card is the same element with a different tag so HA can place it in a view.
class SharedDisplaySetupCard extends SharedDisplayEditor {}
customElements.define("shared-display-setup-card", SharedDisplaySetupCard);
window.customCards = window.customCards || [];
window.customCards.push({
  type: "shared-display-setup-card",
  name: "Shared display setup",
  description: "Configuration UI for the Shared display strategy.",
});

console.info(`%c SHARED-DISPLAY %c v${VERSION} `, "background:#7f5539;color:#fff", "background:#ddd;color:#000");
