# Pathfinder 2 Kingmaker — Kingdom Site Design

**Date:** 2026-05-23
**Status:** Spec for review

## Goal

A static, online "kingdom dashboard" for a Pathfinder 2 Kingmaker campaign that players can browse. Two primary screens — a clickable Stolen Lands hex map and the kingdom's character sheet — plus a per-settlement detail page reached by drilling in from the map.

Reference for the kingdom rules: <https://2e.aonprd.com/Rules.aspx?ID=1739>.

## Audience and update model

- **Audience:** the GM's players. Read-only.
- **Update model:** GM hand-edits JSON files in the repo, commits, and deploys. No live editing in the browser.
- **Hosting:** any static host (GitHub Pages, Netlify, Cloudflare Pages, plain `file://`).

## Tech stack

- **Plain HTML/CSS/JS, no build step.** ES modules loaded via `<script type="module">`. JSON loaded via `fetch()`.
- **No framework, no bundler, no TypeScript.**
- One HTML file per route. Browser back/forward and bookmarkable URLs work natively.

## Site map

| URL | Purpose |
| --- | --- |
| `/index.html` | Landing — kingdom name, links to map and sheet |
| `/map.html` | Stolen Lands map with clickable hexes + hex info panel |
| `/kingdom.html` | Full kingdom "character" sheet |
| `/settlement.html?id=<settlement-id>` | Per-settlement detail page |

## Directory layout

```
pf2-km/
├── index.html
├── map.html
├── kingdom.html
├── settlement.html
├── assets/
│   ├── map/stolen-lands.jpg            # background image (user-provided, dropped in later)
│   └── icons/                          # settlement / farmland / work-site / resource SVGs
├── data/
│   ├── map-config.json                 # image dimensions + hex-grid geometry
│   ├── hexes.json                      # all hexes (one entry per hex)
│   ├── settlements.json                # campaign settlements, keyed by id
│   ├── structures.json                 # PF2 structures reference table
│   └── kingdom.json                    # the single kingdom record
├── js/
│   ├── data.js                         # fetch + cache JSON
│   ├── hex-grid.js                     # pure hex math (offset/axial, neighbors, pixel position)
│   ├── map.js                          # SVG hex layer, pan/zoom, click handling
│   ├── hex-panel.js                    # bottom panel renderer for the map screen
│   ├── kingdom-sheet.js                # kingdom page renderer
│   └── settlement.js                   # settlement page renderer
├── css/
│   └── site.css
├── test.html                           # in-browser unit tests for pure functions
└── docs/superpowers/specs/             # design docs
```

## Data model

### `data/map-config.json` — image and grid geometry

```json
{
  "image": {
    "src": "assets/map/stolen-lands.jpg",
    "width": 4500,
    "height": 3000
  },
  "grid": {
    "orientation": "pointy-top",
    "hexSize": 45,
    "origin": { "x": 120, "y": 80 },
    "rows": 60,
    "cols": 84
  }
}
```

- `image.width` / `image.height` — natural pixel dimensions of the map image.
- `grid.orientation` — `"pointy-top"` or `"flat-top"`.
- `grid.hexSize` — center-to-corner radius in pixels.
- `grid.origin` — pixel offset of hex `(row 0, col 0)` on the image.
- `grid.rows` / `grid.cols` — grid dimensions; combined with `hexSize` they define every hex's position.

Values are placeholders until the user calibrates against a real image. Calibration happens with a separate one-off tool delivered on request; the user pastes the four resulting values back into this file.

### `data/hexes.json` — every hex on the map

Flat array; one entry per hex. Every hex in the grid has an entry — no implicit defaults. A one-off generator script (delivered when grid dimensions are known) emits the initial stubs with `status: "none"` and the user fills in the rest.

```json
[
  {
    "id": "F-21",
    "coord": { "row": 6, "col": 21 },
    "terrain": "forest",
    "status": "claimed",
    "improvement": {
      "type": "settlement",
      "settlementId": "tuskdale"
    },
    "resources": [
      { "type": "lumber", "amount": 1 }
    ],
    "name": "Old Sycamore",
    "notes": "Site of the kobold–mite war"
  }
]
```

Fields:
- `id` — display label, letter-row + number-col, matching the published Kingmaker convention (e.g., `F-21`).
- `coord.row` / `coord.col` — numeric form used for hex math. Letter `A` = row 0.
- `terrain` — one of `plains`, `forest`, `hills`, `mountains`, `swamp`, `lake`, `desert`, `aquatic`. Used for fallback tinting.
- `status` — one of `none`, `reconnoitered`, `mapped`, `claimed`, `cleared`. Drives the hex's visual style on the map.
- `improvement` — optional. `type` is one of `settlement`, `farmland`, `work-site`.
  - For `settlement`: also `settlementId` referencing `settlements.json`.
  - For `work-site`: also `subtype`, one of `mine`, `quarry`, `lumber-camp`, `fishery`.
- `resources` — optional array. Entries are `{ "type": ..., "amount": ... }` where type is one of `food`, `lumber`, `stone`, `ore`, `luxuries`. Amount is per kingdom turn.
- `name` — optional. Landmark name shown in the bottom panel.
- `notes` — optional. Player-visible prose. Rendered as plain text.

### `data/settlements.json` — campaign settlements

Object keyed by id, referenced from `hexes.json`. Mirrors the PF2 settlement stat block.

```json
{
  "tuskdale": {
    "id": "tuskdale",
    "name": "Tuskdale",
    "hexId": "F-21",
    "founded": "Kuthona 4711 AR",
    "level": 3,
    "type": "Village",
    "population": 412,
    "government": "Council",
    "alignment": "NG",
    "blocks": { "occupied": 5, "total": 9 },
    "wallType": "wooden",
    "overlandTravel": 1,
    "influence": 1,
    "resourceDice": "1d4",
    "resourceBonus": 0,
    "itemBonuses": [
      { "category": "alchemical", "bonus": 1 },
      { "category": "primal magic", "bonus": 1 }
    ],
    "itemLevelMax": 2,
    "skillBonuses": [
      { "skill": "agriculture", "bonus": 1 }
    ],
    "structures": [
      { "id": "town-hall", "block": 1, "lot": 2 },
      { "id": "tavern-popular", "block": 2, "lot": 3 },
      { "id": "shrine", "block": 3, "lot": 1 }
    ],
    "notableNpcs": [
      { "name": "Oleg Leveton", "role": "Quartermaster" }
    ],
    "description": "First settlement of the kingdom, founded at the site of the old trading post.",
    "notes": "Built atop the original Stag Lord camp."
  }
}
```

Each `structures[].id` references `data/structures.json` for cost, level, and effects. Block/lot positions on the settlement plot are stored per settlement but not rendered as a map (settlement maps are out of scope for now).

### `data/structures.json` — PF2 structure reference

Static reference table of PF2 Kingmaker structures.

```json
{
  "town-hall": {
    "id": "town-hall",
    "name": "Town Hall",
    "level": 2,
    "lots": 1,
    "cost": { "rp": 12, "lumber": 1, "stone": 1 },
    "effects": [
      { "kind": "skill-bonus", "skill": "politics", "bonus": 1 }
    ]
  }
}
```

Filled in over time. The list is finite (the Kingmaker rulebook defines them all); the file grows as the GM uses new structures.

### `data/kingdom.json` — the kingdom

```json
{
  "name": "Tuskland",
  "size": 12,
  "level": 4,
  "xp": 850,
  "xpToNext": 1000,
  "charter": "Conquest",
  "heartland": "Forest",
  "government": "Republic",
  "founded": "Kuthona 4710 AR",
  "abilities": {
    "culture":   { "score": 14, "partial": 0 },
    "economy":   { "score": 16, "partial": 0 },
    "loyalty":   { "score": 12, "partial": 0 },
    "stability": { "score": 14, "partial": 0 }
  },
  "skills": {
    "agriculture": { "proficiency": "trained" },
    "arts":        { "proficiency": "untrained" },
    "boating":     { "proficiency": "untrained" },
    "defense":     { "proficiency": "trained" },
    "engineering": { "proficiency": "untrained" },
    "exploration": { "proficiency": "expert" },
    "folklore":    { "proficiency": "trained" },
    "industry":    { "proficiency": "untrained" },
    "intrigue":    { "proficiency": "untrained" },
    "magic":       { "proficiency": "trained" },
    "politics":    { "proficiency": "trained" },
    "scholarship": { "proficiency": "untrained" },
    "statecraft":  { "proficiency": "untrained" },
    "trade":       { "proficiency": "trained" },
    "warfare":     { "proficiency": "trained" },
    "wilderness":  { "proficiency": "expert" }
  },
  "status": {
    "unrest": 2,
    "fame":   3,
    "infamy": 0,
    "ruin": {
      "corruption": { "value": 0, "threshold": 10 },
      "crime":      { "value": 2, "threshold": 10 },
      "decay":      { "value": 0, "threshold": 10 },
      "strife":     { "value": 1, "threshold": 10 }
    }
  },
  "treasury": {
    "rp": 24,
    "commodities": {
      "food":     { "stored": 8, "capacity": 12 },
      "lumber":   { "stored": 4, "capacity": 12 },
      "stone":    { "stored": 2, "capacity": 12 },
      "ore":      { "stored": 1, "capacity": 12 },
      "luxuries": { "stored": 0, "capacity": 12 }
    }
  },
  "leadership": [
    { "role": "ruler",     "name": "Ana the Bold", "pc": true,  "invested": true,  "vacancy": false }
  ],
  "feats": [
    { "id": "crush-dissent", "name": "Crush Dissent", "level": 1, "type": "kingdom" }
  ],
  "settlements": ["tuskdale"],
  "notes": "Year 3 of the reclamation."
}
```

- `abilities.*.partial` — tracks the partial increments PF2 grants between full +1 ability boosts.
- `skills.*.proficiency` — PF2 ladder: `untrained` / `trained` / `expert` / `master` / `legendary`.
- `ruin.*.threshold` — defaults to 10 per the rules; per-track in case events modify it.
- `leadership[].role` — one of `ruler`, `counselor`, `general`, `emissary`, `magister`, `marshal`, `treasurer`, `viceroy`, `warden`. Unfilled roles get `vacancy: true`.
- `feats[].type` — `kingdom`, `government`, `charter`, or `heartland` so the sheet can group them.
- All derived values (ability modifiers, skill bonuses, settlement counts, hex counts) are computed at render time from the raw values in this file. The JSON never stores derived data.

## Screen behavior

### Landing — `index.html`

Plain page with the kingdom name, banner copy, and two large links: **Map** and **Kingdom Sheet**.

### Map — `map.html`

- Container is the full viewport minus the bottom panel.
- Background: the map image (`assets/map/stolen-lands.jpg`) sized to its natural pixel dimensions; a wrapping `<div>` provides pan/zoom transforms.
- An absolutely-positioned SVG layer of the same dimensions overlays the image. SVG contains one polygon per hex, positioned via `js/hex-grid.js` using `map-config.json`.
- Each hex polygon's stroke/fill style is driven by its `status`:
  - `none` — invisible (no fill, no stroke). Click target is still present.
  - `reconnoitered` — thin dashed stroke.
  - `mapped` — thin solid stroke.
  - `claimed` — solid stroke, translucent fill.
  - `cleared` — solid stroke, brighter translucent fill.
- If a hex has an `improvement`, a small icon is centered on the hex (settlement, farmland, or work-site icon).
- Clicking a hex updates the URL hash (`#hex=F-21`) and renders the bottom panel with that hex's details. Reloading or sharing the URL returns to the same view.
- Pan: mouse drag. Zoom: mouse wheel and `+` / `-` keys. Both clamped to image bounds. Implemented in `js/map.js` with raw DOM events — no library.

### Hex panel (bottom of `map.html`)

- Always present, ~30 % of viewport height.
- When no hex is selected: short hint text ("Click a hex to see details").
- When a hex is selected:
  - Title: `id` + landmark `name` if present (e.g., "F-21 — Old Sycamore").
  - Terrain, status, improvement (with subtype if applicable), resources produced.
  - If improvement is a settlement: a "View settlement →" button that navigates to `settlement.html?id=...`.
  - Notes block below.

### Kingdom sheet — `kingdom.html`

Long single-column page styled like a character sheet. Sections in order:

1. **Identity** — name, charter, heartland, government, founded, size, level, XP bar.
2. **Abilities** — four cards (Culture / Economy / Loyalty / Stability) showing score, derived modifier, partial-boost indicator.
3. **Status** — Unrest, Fame, Infamy, plus the four Ruin tracks with progress bars toward their threshold.
4. **Treasury** — RP plus five commodity gauges (stored / capacity).
5. **Skills** — all 16 PF2 kingdom skills with proficiency badge and derived total bonus.
6. **Leadership** — table of the 11 roles, names, PC/NPC tag, invested state, vacancy flag.
7. **Settlements** — list of cards, each linking to the settlement page.
8. **Feats** — grouped by `type` (kingdom / government / charter / heartland).
9. **Notes** — free prose.

### Settlement detail — `settlement.html`

Reads `?id=...` from URL. If id is missing or unknown, shows a "Settlement not found" message with a link back to the kingdom sheet.

Sections:
1. PF2 stat block (level, type, alignment, government, population, blocks, wall type, overland travel, influence, resource dice + bonus, item bonuses, item level max, skill bonuses).
2. Structures list, joined against `structures.json` for each structure's level / cost / effects.
3. Notable NPCs.
4. Description and notes.

A "Back to map" link returns to `map.html#hex=<settlement.hexId>`.

## Cross-cutting concerns

### Navigation

Site-wide header on every page: kingdom name (links to landing) plus three links — Map, Sheet, Settlements (jumps to the settlements section of the sheet). No client-side router.

### Visual style

Recommendation: **fantasy parchment theme**. Warm off-white background, dark ink text, serif headings (Google Fonts: Cinzel or EB Garamond), subtle hex-grid pattern as section dividers. Map hexes use translucent fills so the underlying image remains visible. The character sheet evokes a printed PF2 character sheet without imitating it pixel-for-pixel.

This is open to revision — if the user prefers a modern dashboard look, the same data and HTML structure support either style by swapping `css/site.css`.

### Data loading

`js/data.js` exports `loadJson(path)` returning a promise. Results are cached in-memory per page load. Errors are surfaced to the user as a visible banner ("Could not load kingdom data — see browser console").

### Testing

- **Pure functions:** `js/hex-grid.js` (offset-to-pixel, pixel-to-hex, neighbor lookup, axial conversion) tested in `test.html`. The test page imports each module, runs a small inline assertion runner, and renders pass/fail counts to the DOM. Run by opening `test.html` in a browser.
- **UI:** manual smoke-tested on each release — load each page, click a few hexes, drill into a settlement, follow links back.
- **Schema correctness:** the browser surfaces JSON parse errors via the error banner. A stricter schema validator is out of scope.

## Out of scope

- Live editing or admin UI in the browser.
- Authentication, user accounts, multi-tenant hosting.
- Build step, TypeScript, framework.
- Multi-kingdom support (data model leaves room; URLs and code do not).
- Internationalization.
- Settlement maps with block layout.
- Kingdom turn log / history.
- Map calibration UI (separate one-off tool delivered later on request).

## Deferred until later

- **Map image** — user-sourced; arrives later.
- **Hex grid dimensions** — depend on the map image; set when image arrives.
- **Initial 700-hex stub generator** — delivered when grid dimensions are known.
- **Standalone calibration page** — delivered when the user is ready to align the grid to an image.
