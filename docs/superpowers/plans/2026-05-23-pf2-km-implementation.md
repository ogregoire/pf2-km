# pf2-km Kingdom Site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a static, plain-HTML/JS website that renders a Pathfinder 2 Kingmaker campaign — clickable Stolen Lands hex map, kingdom "character" sheet, and per-settlement detail page.

**Architecture:** Four standalone HTML pages (`index.html`, `map.html`, `kingdom.html`, `settlement.html`) sharing CSS and ES-module JS. JSON files in `data/` are the single source of truth. No build step. Pure functions live in their own modules and are unit-tested via `test.html`. DOM rendering is verified manually in the browser.

**Tech Stack:** HTML5 + CSS3 + ES2020 modules. No frameworks, no bundler, no TypeScript. Vanilla `fetch()` for data, raw DOM events for pan/zoom. Google Fonts (Cinzel + EB Garamond) loaded via `<link>`.

**Reference:** `docs/superpowers/specs/2026-05-23-pf2-km-design.md` (the approved spec).

---

## File Map

Created across the tasks:

```
index.html                 # Landing page
map.html                   # Map screen
kingdom.html               # Kingdom sheet screen
settlement.html            # Settlement detail screen
test.html                  # In-browser unit-test runner
assets/
  map/.gitkeep             # Placeholder until user supplies an image
  icons/
    settlement.svg
    farmland.svg
    work-site.svg
css/
  site.css                 # Site-wide styles + parchment theme
data/
  map-config.json
  hexes.json
  settlements.json
  structures.json
  kingdom.json
js/
  data.js                  # JSON loader + in-memory cache + error banner
  hex-grid.js              # Pure: offset↔pixel, neighbors, label↔coord
  kingdom-math.js          # Pure: ability mod, proficiency bonus, skill bonus
  map.js                   # Hex SVG renderer, pan/zoom, click handling
  hex-panel.js             # Bottom panel renderer for map page
  kingdom-sheet.js         # Kingdom page renderer
  settlement.js            # Settlement page renderer
  header.js                # Site header injection (shared across pages)
  test-runner.js           # Tiny assertion library used by test.html
```

Each file has one responsibility. Pure logic (`hex-grid`, `kingdom-math`) is separated from DOM code (`map`, `hex-panel`, etc.) so the pure parts can be unit-tested without a DOM.

---

## Conventions

- All JS files are ES modules: each has `<script type="module" src="js/x.js"></script>` in the HTML that loads it.
- Modules use named exports. No default exports.
- No `var`. Use `const` by default, `let` when reassignment is needed.
- Two-space indentation. Single quotes for strings. Semicolons required.
- Each task ends with `git add <changed files>` and `git commit -m "<conventional message>"`.

---

## Task 1: Project scaffolding

**Files:**
- Create: `index.html`
- Create: `css/site.css`
- Create: `assets/map/.gitkeep` (empty file)
- Create: `assets/icons/.gitkeep` (empty file)
- Create: `js/.gitkeep` (empty file)
- Create: `data/.gitkeep` (empty file)

- [ ] **Step 1: Create the placeholder directories with `.gitkeep` files**

```bash
mkdir -p assets/map assets/icons js data
touch assets/map/.gitkeep assets/icons/.gitkeep js/.gitkeep data/.gitkeep
```

- [ ] **Step 2: Create `css/site.css` with a minimal reset**

```bash
mkdir -p css
```

`css/site.css`:

```css
*, *::before, *::after { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body {
  font-family: system-ui, sans-serif;
  background: #f6efe1;
  color: #2a1f12;
  line-height: 1.5;
}
a { color: #6b3a13; }
.error-banner {
  display: none;
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  background: #8a1c1c;
  color: #fff;
  padding: 8px 16px;
  text-align: center;
  z-index: 1000;
}
.error-banner.visible { display: block; }
```

- [ ] **Step 3: Create `index.html` with a hardcoded landing page**

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Kingmaker — Kingdom Dashboard</title>
  <link rel="stylesheet" href="css/site.css">
</head>
<body>
  <main style="max-width: 720px; margin: 80px auto; padding: 24px;">
    <h1 id="kingdom-name">Kingdom Dashboard</h1>
    <p>Welcome to the kingdom dashboard.</p>
    <ul>
      <li><a href="map.html">Stolen Lands map</a></li>
      <li><a href="kingdom.html">Kingdom sheet</a></li>
    </ul>
  </main>
</body>
</html>
```

- [ ] **Step 4: Verify in browser**

Open `index.html` in a browser. Expected: heading "Kingdom Dashboard" and two links (the links 404 — that's fine for now).

- [ ] **Step 5: Commit**

```bash
git add index.html css/site.css assets/ js/ data/
git commit -m "feat: add project scaffold with placeholder index page"
```

---

## Task 2: Sample data files

**Files:**
- Create: `data/kingdom.json`
- Create: `data/hexes.json`
- Create: `data/settlements.json`
- Create: `data/structures.json`
- Create: `data/map-config.json`

The data follows the schemas defined in the spec. Small but realistic samples — enough to render every UI state.

- [ ] **Step 1: Create `data/kingdom.json`**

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
    "fame": 3,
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
    { "role": "ruler",     "name": "Ana the Bold",  "pc": true,  "invested": true,  "vacancy": false },
    { "role": "counselor", "name": "Jhod Kavken",   "pc": false, "invested": true,  "vacancy": false },
    { "role": "general",   "name": null,            "pc": false, "invested": false, "vacancy": true  },
    { "role": "emissary",  "name": null,            "pc": false, "invested": false, "vacancy": true  },
    { "role": "magister",  "name": null,            "pc": false, "invested": false, "vacancy": true  },
    { "role": "marshal",   "name": null,            "pc": false, "invested": false, "vacancy": true  },
    { "role": "treasurer", "name": null,            "pc": false, "invested": false, "vacancy": true  },
    { "role": "viceroy",   "name": null,            "pc": false, "invested": false, "vacancy": true  },
    { "role": "warden",    "name": null,            "pc": false, "invested": false, "vacancy": true  }
  ],
  "feats": [
    { "id": "crush-dissent",  "name": "Crush Dissent",  "level": 1, "type": "kingdom" },
    { "id": "civic-planning", "name": "Civic Planning", "level": 3, "type": "government" }
  ],
  "settlements": ["tuskdale"],
  "notes": "Year 3 of the reclamation."
}
```

- [ ] **Step 2: Create `data/settlements.json`**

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
      { "category": "alchemical", "bonus": 1 }
    ],
    "itemLevelMax": 2,
    "skillBonuses": [
      { "skill": "agriculture", "bonus": 1 }
    ],
    "structures": [
      { "id": "town-hall",      "block": 1, "lot": 2 },
      { "id": "tavern-popular", "block": 2, "lot": 3 }
    ],
    "notableNpcs": [
      { "name": "Oleg Leveton",    "role": "Quartermaster" },
      { "name": "Svetlana Leveton","role": "Stockmaster" }
    ],
    "description": "First settlement of the kingdom, founded at the site of the old trading post.",
    "notes": "Built atop the original Stag Lord camp."
  }
}
```

- [ ] **Step 3: Create `data/structures.json`**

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
  },
  "tavern-popular": {
    "id": "tavern-popular",
    "name": "Tavern (Popular)",
    "level": 3,
    "lots": 1,
    "cost": { "rp": 16, "lumber": 2 },
    "effects": [
      { "kind": "item-bonus", "category": "consumables", "bonus": 1 }
    ]
  }
}
```

- [ ] **Step 4: Create `data/map-config.json` with placeholder values**

```json
{
  "image": {
    "src": "assets/map/stolen-lands.jpg",
    "width": 1200,
    "height": 800
  },
  "grid": {
    "orientation": "pointy-top",
    "hexSize": 30,
    "origin": { "x": 40, "y": 40 },
    "rows": 12,
    "cols": 16
  }
}
```

(Small placeholder grid until the real image arrives — 12 × 16 = 192 hexes is enough to verify rendering without overwhelming the page.)

- [ ] **Step 5: Create `data/hexes.json` with a small but representative sample**

```json
[
  { "id": "A-1", "coord": { "row": 0, "col": 1 }, "terrain": "plains",   "status": "none" },
  { "id": "B-2", "coord": { "row": 1, "col": 2 }, "terrain": "forest",   "status": "reconnoitered" },
  { "id": "C-3", "coord": { "row": 2, "col": 3 }, "terrain": "hills",    "status": "mapped" },
  { "id": "D-4", "coord": { "row": 3, "col": 4 }, "terrain": "plains",   "status": "claimed",
    "improvement": { "type": "farmland" },
    "resources": [{ "type": "food", "amount": 1 }] },
  { "id": "E-5", "coord": { "row": 4, "col": 5 }, "terrain": "hills",    "status": "claimed",
    "improvement": { "type": "work-site", "subtype": "quarry" },
    "resources": [{ "type": "stone", "amount": 1 }] },
  { "id": "F-21","coord": { "row": 5, "col": 9 }, "terrain": "forest",   "status": "claimed",
    "improvement": { "type": "settlement", "settlementId": "tuskdale" },
    "resources": [{ "type": "lumber", "amount": 1 }],
    "name": "Old Sycamore",
    "notes": "Site of the kobold–mite war" },
  { "id": "G-7", "coord": { "row": 6, "col": 7 }, "terrain": "forest",   "status": "cleared",
    "resources": [{ "type": "lumber", "amount": 1 }] }
]
```

The remaining 185 hexes are unrepresented — they will render as `none` (invisible) when the renderer treats missing entries as default. Wait — the spec says every hex must have an entry. Add the missing ones inline as default-status entries:

```bash
# Confirm the file currently has 7 entries
node -e "console.log(require('./data/hexes.json').length)"
```

The 7 sample entries are sufficient for this task — Task 6 introduces a generator script that emits the full 192-entry file. Leave it at 7 here and trust the renderer to handle "fewer than rows × cols" gracefully.

- [ ] **Step 6: Commit**

```bash
git add data/
git commit -m "feat: add sample JSON data for kingdom, hexes, settlements, structures, map config"
```

---

## Task 3: In-browser test runner

**Files:**
- Create: `js/test-runner.js`
- Create: `test.html`

Tiny assertion module that lets later tasks run TDD-style without a build step.

- [ ] **Step 1: Create `js/test-runner.js`**

```js
const suites = [];

export function suite(name, fn) {
  const tests = [];
  fn({
    test(label, body) { tests.push({ label, body }); },
  });
  suites.push({ name, tests });
}

export function assertEqual(actual, expected, msg) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) {
    throw new Error(`${msg || 'assertEqual'}: expected ${e}, got ${a}`);
  }
}

export function assertClose(actual, expected, epsilon = 1e-6, msg) {
  if (Math.abs(actual - expected) > epsilon) {
    throw new Error(`${msg || 'assertClose'}: expected ${expected} ± ${epsilon}, got ${actual}`);
  }
}

export function assertThrows(fn, msg) {
  let threw = false;
  try { fn(); } catch (_) { threw = true; }
  if (!threw) throw new Error(`${msg || 'assertThrows'}: expected throw`);
}

export async function run(rootEl) {
  let passed = 0;
  let failed = 0;
  const lines = [];
  for (const s of suites) {
    lines.push(`<h2>${s.name}</h2><ul>`);
    for (const t of s.tests) {
      try {
        await t.body();
        passed++;
        lines.push(`<li style="color: #2a6a2a;">✓ ${t.label}</li>`);
      } catch (err) {
        failed++;
        lines.push(`<li style="color: #8a1c1c;">✗ ${t.label} — ${err.message}</li>`);
      }
    }
    lines.push('</ul>');
  }
  rootEl.innerHTML = `
    <h1>Tests: ${passed} passed, ${failed} failed</h1>
    ${lines.join('')}
  `;
  return { passed, failed };
}
```

- [ ] **Step 2: Create `test.html`**

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>pf2-km tests</title>
  <link rel="stylesheet" href="css/site.css">
  <style>
    body { padding: 24px; font-family: system-ui, monospace; }
    ul { list-style: none; padding-left: 0; }
    li { padding: 2px 0; }
  </style>
</head>
<body>
  <div id="results">Running…</div>
  <script type="module">
    import { suite, assertEqual, run } from './js/test-runner.js';

    suite('test-runner sanity', ({ test }) => {
      test('assertEqual passes on equal values', () => {
        assertEqual(1 + 1, 2);
      });
    });

    run(document.getElementById('results'));
  </script>
</body>
</html>
```

- [ ] **Step 3: Verify in browser**

Open `test.html`. Expected: heading "Tests: 1 passed, 0 failed" with one green checkmark.

- [ ] **Step 4: Commit**

```bash
git add js/test-runner.js test.html
git commit -m "feat: add in-browser test runner"
```

---

## Task 4: Data loader

**Files:**
- Create: `js/data.js`
- Modify: `test.html` to import a data-loader test

`js/data.js` provides `loadJson(path)` with memoization and a visible error banner on failure.

- [ ] **Step 1: Create `js/data.js`**

```js
const cache = new Map();

export async function loadJson(path) {
  if (cache.has(path)) return cache.get(path);
  const promise = fetch(path).then((res) => {
    if (!res.ok) throw new Error(`Failed to load ${path}: HTTP ${res.status}`);
    return res.json();
  });
  cache.set(path, promise);
  try {
    return await promise;
  } catch (err) {
    cache.delete(path);
    showError(`Could not load ${path}. See browser console.`);
    console.error(err);
    throw err;
  }
}

function showError(message) {
  let banner = document.querySelector('.error-banner');
  if (!banner) {
    banner = document.createElement('div');
    banner.className = 'error-banner';
    document.body.prepend(banner);
  }
  banner.textContent = message;
  banner.classList.add('visible');
}

export function clearCacheForTests() {
  cache.clear();
}
```

- [ ] **Step 2: Open `index.html` in a browser, then check the dev console**

Open the dev console and run:

```js
const { loadJson } = await import('./js/data.js');
console.log(await loadJson('data/kingdom.json'));
```

Expected: the kingdom object logs. If serving over `file://` returns a CORS error, serve the directory:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/`. (Note this dependency in your local notes — every subsequent browser verification step assumes the dev server.)

- [ ] **Step 3: Verify the error banner appears for a missing path**

In the console:

```js
const { loadJson } = await import('./js/data.js');
try { await loadJson('data/does-not-exist.json'); } catch {}
```

Expected: red banner at top reading "Could not load data/does-not-exist.json. See browser console."

- [ ] **Step 4: Update `index.html` to use the loader**

Replace the placeholder `<h1>Kingdom Dashboard</h1>` block with a kingdom-name fetch. Change `index.html` body to:

```html
<body>
  <main style="max-width: 720px; margin: 80px auto; padding: 24px;">
    <h1 id="kingdom-name">…</h1>
    <p>Welcome to the kingdom dashboard.</p>
    <ul>
      <li><a href="map.html">Stolen Lands map</a></li>
      <li><a href="kingdom.html">Kingdom sheet</a></li>
    </ul>
  </main>
  <script type="module">
    import { loadJson } from './js/data.js';
    const kingdom = await loadJson('data/kingdom.json');
    document.getElementById('kingdom-name').textContent = kingdom.name;
    document.title = `${kingdom.name} — Kingdom Dashboard`;
  </script>
</body>
```

- [ ] **Step 5: Verify the kingdom name renders**

Reload `index.html` (via the dev server). Expected: heading reads "Tuskland", browser tab title reads "Tuskland — Kingdom Dashboard".

- [ ] **Step 6: Commit**

```bash
git add js/data.js index.html
git commit -m "feat: add JSON loader with error banner and wire kingdom name into index"
```

---

## Task 5: Hex grid math (TDD)

**Files:**
- Create: `js/hex-grid.js`
- Modify: `test.html` to load the hex-grid tests

Pure functions for pointy-top "odd-r" offset hex math. No DOM access. All TDD.

The math (pointy-top, odd-r offset, hex of `size` = distance center to corner):
- Hex width (flat edge to flat edge) = `√3 · size`
- Hex height (corner to corner) = `2 · size`
- Horizontal column spacing = `√3 · size`
- Vertical row spacing = `1.5 · size`
- Odd rows are offset by `+½ · √3 · size` to the right.

Six polygon corners for a pointy-top hex centered at `(cx, cy)` start at angle 30° and step 60°:
```
corner_i = (cx + size · cos((30 + 60i)°), cy + size · sin((30 + 60i)°))
```

- [ ] **Step 1: Write failing test for `centerOf`**

Append to `test.html` (before the `run(...)` call):

```js
import { centerOf, cornersOf, labelFromCoord, coordFromLabel, neighbors } from './js/hex-grid.js';

suite('hex-grid centerOf', ({ test }) => {
  const cfg = { orientation: 'pointy-top', hexSize: 30, origin: { x: 40, y: 40 } };

  test('row 0, col 0 → origin offset by half-width and size', () => {
    const c = centerOf({ row: 0, col: 0 }, cfg);
    assertClose(c.x, 40 + Math.sqrt(3) * 30 / 2);
    assertClose(c.y, 40 + 30);
  });

  test('row 1 (odd) offsets by another half-width', () => {
    const c = centerOf({ row: 1, col: 0 }, cfg);
    assertClose(c.x, 40 + Math.sqrt(3) * 30); // half + half (odd offset)
    assertClose(c.y, 40 + 30 + 1.5 * 30);
  });
});
```

Also import `assertClose`:

```js
import { suite, assertEqual, assertClose, run } from './js/test-runner.js';
```

- [ ] **Step 2: Run tests, see the import fail**

Reload `test.html`. Expected: a script error reporting the missing module — the suite never registers.

- [ ] **Step 3: Implement `centerOf` in `js/hex-grid.js`**

```js
export function centerOf(coord, gridCfg) {
  if (gridCfg.orientation !== 'pointy-top') {
    throw new Error(`Unsupported orientation: ${gridCfg.orientation}`);
  }
  const size = gridCfg.hexSize;
  const width = Math.sqrt(3) * size;
  const xOffset = (coord.row & 1) ? width / 2 : 0;
  return {
    x: gridCfg.origin.x + coord.col * width + width / 2 + xOffset,
    y: gridCfg.origin.y + coord.row * 1.5 * size + size,
  };
}
```

- [ ] **Step 4: Run tests, see them pass**

Reload `test.html`. Expected: "centerOf row 0 col 0" and "row 1 odd offsets" both green.

- [ ] **Step 5: Write failing tests for `cornersOf`**

Append to `test.html`:

```js
suite('hex-grid cornersOf', ({ test }) => {
  const cfg = { orientation: 'pointy-top', hexSize: 30, origin: { x: 0, y: 0 } };

  test('returns 6 corner points', () => {
    const corners = cornersOf({ row: 0, col: 0 }, cfg);
    assertEqual(corners.length, 6);
  });

  test('first corner is at angle 30° from center', () => {
    const corners = cornersOf({ row: 0, col: 0 }, cfg);
    const center = centerOf({ row: 0, col: 0 }, cfg);
    const dx = corners[0].x - center.x;
    const dy = corners[0].y - center.y;
    assertClose(dx, 30 * Math.cos(Math.PI / 6));
    assertClose(dy, 30 * Math.sin(Math.PI / 6));
  });
});
```

- [ ] **Step 6: Run tests, see them fail**

Reload. Expected: "returns 6 corner points" fails with `cornersOf is not a function`.

- [ ] **Step 7: Implement `cornersOf`**

Append to `js/hex-grid.js`:

```js
export function cornersOf(coord, gridCfg) {
  const center = centerOf(coord, gridCfg);
  const size = gridCfg.hexSize;
  const corners = [];
  for (let i = 0; i < 6; i++) {
    const angle = Math.PI / 180 * (30 + 60 * i);
    corners.push({
      x: center.x + size * Math.cos(angle),
      y: center.y + size * Math.sin(angle),
    });
  }
  return corners;
}
```

- [ ] **Step 8: Run tests, see them pass**

Reload. Expected: all four hex-grid tests green.

- [ ] **Step 9: Write failing tests for label↔coord conversion**

Append to `test.html`:

```js
suite('hex-grid label conversion', ({ test }) => {
  test('labelFromCoord A-1 to coord', () => {
    assertEqual(labelFromCoord({ row: 0, col: 1 }), 'A-1');
  });

  test('labelFromCoord F-21', () => {
    assertEqual(labelFromCoord({ row: 5, col: 21 }), 'F-21');
  });

  test('coordFromLabel A-1', () => {
    assertEqual(coordFromLabel('A-1'), { row: 0, col: 1 });
  });

  test('coordFromLabel F-21', () => {
    assertEqual(coordFromLabel('F-21'), { row: 5, col: 21 });
  });

  test('coordFromLabel rejects invalid format', () => {
    assertThrows(() => coordFromLabel('foo'));
  });
});
```

Also import `assertThrows`:

```js
import { suite, assertEqual, assertClose, assertThrows, run } from './js/test-runner.js';
```

- [ ] **Step 10: Run tests, see them fail**

Reload. Expected: all label-conversion tests fail.

- [ ] **Step 11: Implement label conversion**

Append to `js/hex-grid.js`:

```js
const LABEL_RE = /^([A-Z]+)-(\d+)$/;

export function labelFromCoord({ row, col }) {
  return `${rowLetters(row)}-${col}`;
}

export function coordFromLabel(label) {
  const m = LABEL_RE.exec(label);
  if (!m) throw new Error(`Invalid hex label: ${label}`);
  return { row: lettersToRow(m[1]), col: Number(m[2]) };
}

function rowLetters(row) {
  let n = row;
  let s = '';
  while (true) {
    s = String.fromCharCode(65 + (n % 26)) + s;
    n = Math.floor(n / 26) - 1;
    if (n < 0) break;
  }
  return s;
}

function lettersToRow(letters) {
  let n = 0;
  for (const c of letters) {
    n = n * 26 + (c.charCodeAt(0) - 64);
  }
  return n - 1;
}
```

(The helpers support multi-letter rows AA, AB, ... so the renderer works on full Stolen-Lands grids.)

- [ ] **Step 12: Run tests, see them pass**

Reload. Expected: all label tests green.

- [ ] **Step 13: Write failing tests for `neighbors`**

Append to `test.html`:

```js
suite('hex-grid neighbors', ({ test }) => {
  test('row 0 (even) col 1 has 6 neighbors', () => {
    const result = neighbors({ row: 0, col: 1 });
    assertEqual(result.length, 6);
  });

  test('row 0 col 1 east neighbor', () => {
    const result = neighbors({ row: 0, col: 1 });
    assertEqual(result[0], { row: 0, col: 2 });
  });

  test('row 1 (odd) col 1 NW neighbor', () => {
    const result = neighbors({ row: 1, col: 1 });
    // For odd rows, NW is (row-1, col), not (row-1, col-1)
    const nw = result.find((n) => n.row === 0 && n.col === 1);
    assertEqual(nw, { row: 0, col: 1 });
  });
});
```

- [ ] **Step 14: Run tests, see them fail**

Expected: `neighbors is not a function`.

- [ ] **Step 15: Implement `neighbors`**

Append to `js/hex-grid.js`:

```js
const EVEN_ROW_DIRS = [
  [0,  1], [1,  0], [1, -1], [0, -1], [-1, -1], [-1,  0],
];
const ODD_ROW_DIRS = [
  [0,  1], [1,  1], [1,  0], [0, -1], [-1,  0], [-1,  1],
];

export function neighbors(coord) {
  const dirs = (coord.row & 1) ? ODD_ROW_DIRS : EVEN_ROW_DIRS;
  return dirs.map(([dr, dc]) => ({ row: coord.row + dr, col: coord.col + dc }));
}
```

- [ ] **Step 16: Run tests, see them pass**

Reload. Expected: all hex-grid tests green (11 total).

- [ ] **Step 17: Commit**

```bash
git add js/hex-grid.js test.html
git commit -m "feat: add hex-grid pure functions (centerOf, cornersOf, label conversion, neighbors) with tests"
```

---

## Task 6: Hex stub generator

**Files:**
- Create: `scripts/generate-hex-stubs.mjs` (small Node script, run from CLI)
- Modify: `data/hexes.json` (regenerated to include all rows × cols)

The user wants every hex in the file (~700 once the real map is in). For the placeholder 12×16 grid that's 192 entries.

- [ ] **Step 1: Create the generator script**

```js
// scripts/generate-hex-stubs.mjs
// Usage: node scripts/generate-hex-stubs.mjs > data/hexes.json
// Reads grid dimensions from data/map-config.json and emits a full hex list.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const cfg = JSON.parse(readFileSync(join(root, 'data/map-config.json'), 'utf8'));
const existing = JSON.parse(readFileSync(join(root, 'data/hexes.json'), 'utf8'));
const byId = new Map(existing.map((h) => [h.id, h]));

function rowLetters(row) {
  let n = row;
  let s = '';
  while (true) {
    s = String.fromCharCode(65 + (n % 26)) + s;
    n = Math.floor(n / 26) - 1;
    if (n < 0) break;
  }
  return s;
}

const out = [];
for (let row = 0; row < cfg.grid.rows; row++) {
  for (let col = 0; col < cfg.grid.cols; col++) {
    const id = `${rowLetters(row)}-${col}`;
    if (byId.has(id)) {
      out.push(byId.get(id));
    } else {
      out.push({ id, coord: { row, col }, terrain: 'plains', status: 'none' });
    }
  }
}

process.stdout.write(JSON.stringify(out, null, 2) + '\n');
```

- [ ] **Step 2: Run the generator**

```bash
mkdir -p scripts
# (after writing the file above)
node scripts/generate-hex-stubs.mjs > data/hexes.json.new
mv data/hexes.json.new data/hexes.json
```

- [ ] **Step 3: Verify**

```bash
node -e "console.log(require('./data/hexes.json').length)"
```

Expected: `192` (12 rows × 16 cols).

```bash
node -e "const h = require('./data/hexes.json'); console.log(h.find((x) => x.id === 'F-21'));"
```

Expected: the populated F-21 entry from Task 2 is preserved (still has settlement and notes).

- [ ] **Step 4: Commit**

```bash
git add scripts/generate-hex-stubs.mjs data/hexes.json
git commit -m "feat: add hex stub generator and populate all 192 placeholder hexes"
```

---

## Task 7: Map screen — render the hex grid

**Files:**
- Create: `map.html`
- Create: `js/map.js`
- Modify: `css/site.css`

Renders an SVG hex grid over the (missing) map image. Until an image exists, the SVG is the entire visible map.

- [ ] **Step 1: Add map-page styles to `css/site.css`**

Append to `css/site.css`:

```css
.map-page {
  height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.map-viewport {
  flex: 1;
  overflow: hidden;
  position: relative;
  background: #2a2a2a;
}
.map-canvas {
  position: absolute;
  top: 0; left: 0;
  transform-origin: 0 0;
}
.map-canvas img {
  display: block;
  user-select: none;
  pointer-events: none;
}
.map-canvas svg {
  position: absolute;
  top: 0; left: 0;
}
.hex {
  fill: transparent;
  stroke: transparent;
  cursor: pointer;
  pointer-events: all;
}
.hex:hover { fill: rgba(255, 235, 150, 0.2); }
.hex.status-reconnoitered { stroke: rgba(255, 235, 150, 0.5); stroke-width: 1; stroke-dasharray: 4 3; }
.hex.status-mapped        { stroke: rgba(255, 235, 150, 0.7); stroke-width: 1; }
.hex.status-claimed       { stroke: rgba(255, 235, 150, 0.9); stroke-width: 1.5; fill: rgba(255, 235, 150, 0.1); }
.hex.status-cleared       { stroke: rgba(212, 165, 116, 1);   stroke-width: 2;   fill: rgba(212, 165, 116, 0.15); }
.hex.selected             { stroke: #fff; stroke-width: 3; }
```

- [ ] **Step 2: Create `map.html`**

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Stolen Lands — Map</title>
  <link rel="stylesheet" href="css/site.css">
</head>
<body class="map-page">
  <div class="map-viewport" id="viewport">
    <div class="map-canvas" id="canvas">
      <img id="map-image" alt="">
      <svg id="hex-layer" xmlns="http://www.w3.org/2000/svg"></svg>
    </div>
  </div>
  <div id="hex-panel" style="height: 30vh; background: #f6efe1; border-top: 2px solid #6b3a13; padding: 12px 24px;">
    <p style="color: #6b3a13;">Click a hex to see details.</p>
  </div>
  <script type="module" src="js/map.js"></script>
</body>
</html>
```

- [ ] **Step 3: Create `js/map.js` — image + hex polygons only (no pan/zoom, no click)**

```js
import { loadJson } from './data.js';
import { centerOf, cornersOf } from './hex-grid.js';

const canvas = document.getElementById('canvas');
const img = document.getElementById('map-image');
const svg = document.getElementById('hex-layer');

const [config, hexes] = await Promise.all([
  loadJson('data/map-config.json'),
  loadJson('data/hexes.json'),
]);

img.src = config.image.src;
img.width = config.image.width;
img.height = config.image.height;
img.onerror = () => {
  // Fall back to a solid background if the map image is missing.
  img.style.display = 'none';
  canvas.style.background = '#2a4a3a';
  canvas.style.width = `${config.image.width}px`;
  canvas.style.height = `${config.image.height}px`;
};

svg.setAttribute('width', config.image.width);
svg.setAttribute('height', config.image.height);
svg.setAttribute('viewBox', `0 0 ${config.image.width} ${config.image.height}`);

for (const hex of hexes) {
  const corners = cornersOf(hex.coord, config.grid);
  const points = corners.map((c) => `${c.x},${c.y}`).join(' ');
  const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
  poly.setAttribute('points', points);
  poly.setAttribute('class', `hex status-${hex.status}`);
  poly.dataset.hexId = hex.id;
  svg.appendChild(poly);
}
```

- [ ] **Step 4: Verify in browser**

Open `map.html` via the dev server. Expected:
- A green-tinted background (the image fallback fired because `assets/map/stolen-lands.jpg` doesn't exist).
- A grid of hexes visible: the seven sample hexes show colored borders by status; the rest are invisible (status `none`) but hoverable, showing a yellow tint.
- Hovering reveals the click target for every hex.

- [ ] **Step 5: Commit**

```bash
git add map.html js/map.js css/site.css
git commit -m "feat: render the Stolen Lands hex grid as an SVG overlay"
```

---

## Task 8: Improvement icons on hexes

**Files:**
- Create: `assets/icons/settlement.svg`
- Create: `assets/icons/farmland.svg`
- Create: `assets/icons/work-site.svg`
- Modify: `js/map.js`
- Modify: `css/site.css`

- [ ] **Step 1: Create the three icons**

`assets/icons/settlement.svg`:

```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">
  <polygon points="12,3 21,11 19,11 19,21 5,21 5,11 3,11" fill="#6b3a13" stroke="#2a1f12" stroke-width="1"/>
  <rect x="10" y="13" width="4" height="6" fill="#f6efe1"/>
</svg>
```

`assets/icons/farmland.svg`:

```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">
  <rect x="2" y="6" width="20" height="12" fill="#a07a3a" stroke="#2a1f12" stroke-width="1"/>
  <line x1="2"  y1="10" x2="22" y2="10" stroke="#2a1f12" stroke-width="0.6"/>
  <line x1="2"  y1="14" x2="22" y2="14" stroke="#2a1f12" stroke-width="0.6"/>
</svg>
```

`assets/icons/work-site.svg`:

```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">
  <polygon points="5,20 12,5 19,20" fill="#5a5a5a" stroke="#2a1f12" stroke-width="1"/>
  <polygon points="10,14 14,14 12,10" fill="#f6efe1"/>
</svg>
```

- [ ] **Step 2: Add icon CSS**

Append to `css/site.css`:

```css
.hex-icon {
  pointer-events: none;
  width: 20px;
  height: 20px;
}
```

- [ ] **Step 3: Modify `js/map.js` to add an icon per improvement**

After the existing polygon-appending loop in `js/map.js`, add:

```js
const ICON_FOR_IMPROVEMENT = {
  settlement: 'assets/icons/settlement.svg',
  farmland: 'assets/icons/farmland.svg',
  'work-site': 'assets/icons/work-site.svg',
};

for (const hex of hexes) {
  if (!hex.improvement) continue;
  const center = centerOf(hex.coord, config.grid);
  const href = ICON_FOR_IMPROVEMENT[hex.improvement.type];
  if (!href) continue;
  const image = document.createElementNS('http://www.w3.org/2000/svg', 'image');
  image.setAttribute('href', href);
  image.setAttribute('x', center.x - 10);
  image.setAttribute('y', center.y - 10);
  image.setAttribute('width', 20);
  image.setAttribute('height', 20);
  image.setAttribute('class', 'hex-icon');
  svg.appendChild(image);
}
```

- [ ] **Step 4: Verify in browser**

Reload `map.html`. Expected: small house icon on the settlement hex, farm icon on the farmland hex, mountain icon on the work-site hex.

- [ ] **Step 5: Commit**

```bash
git add assets/icons/ js/map.js css/site.css
git commit -m "feat: add improvement icons (settlement/farmland/work-site) to map hexes"
```

---

## Task 9: Hex click → bottom panel + URL hash

**Files:**
- Create: `js/hex-panel.js`
- Modify: `js/map.js`
- Modify: `map.html`
- Modify: `css/site.css`

- [ ] **Step 1: Style the panel**

Append to `css/site.css`:

```css
.hex-panel {
  height: 30vh;
  background: #f6efe1;
  border-top: 2px solid #6b3a13;
  padding: 16px 24px;
  overflow: auto;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
}
.hex-panel .title { color: #6b3a13; font-weight: 700; }
.hex-panel dl { margin: 4px 0; }
.hex-panel dt { font-weight: 700; display: inline; }
.hex-panel dd { display: inline; margin: 0; }
.hex-panel .row { display: flex; gap: 12px; align-items: baseline; }
.hex-panel a.button {
  display: inline-block;
  padding: 6px 12px;
  background: #6b3a13;
  color: #f6efe1;
  text-decoration: none;
  border-radius: 4px;
  margin-top: 8px;
}
```

- [ ] **Step 2: Update `map.html` to give the panel an ID and remove the placeholder text**

Replace the existing `#hex-panel` div with:

```html
<div class="hex-panel" id="hex-panel">
  <p class="title">Click a hex to see details.</p>
</div>
```

- [ ] **Step 3: Create `js/hex-panel.js`**

```js
const TERRAIN_LABELS = {
  plains: 'Plains', forest: 'Forest', hills: 'Hills', mountains: 'Mountains',
  swamp: 'Swamp', lake: 'Lake', desert: 'Desert', aquatic: 'Aquatic',
};
const STATUS_LABELS = {
  none: 'Unknown', reconnoitered: 'Reconnoitered', mapped: 'Mapped',
  claimed: 'Claimed', cleared: 'Cleared',
};
const IMPROVEMENT_LABELS = {
  settlement: 'Settlement', farmland: 'Farmland', 'work-site': 'Work site',
};
const RESOURCE_LABELS = {
  food: 'Food', lumber: 'Lumber', stone: 'Stone', ore: 'Ore', luxuries: 'Luxuries',
};

export function renderEmpty(panel) {
  panel.innerHTML = '<p class="title">Click a hex to see details.</p>';
}

export function renderHex(panel, hex, settlement) {
  const titleSuffix = hex.name ? ` — ${escapeHtml(hex.name)}` : '';
  const resourceRows = (hex.resources || []).map((r) =>
    `<dl><dt>${RESOURCE_LABELS[r.type] || r.type}:</dt> <dd>+${r.amount}</dd></dl>`,
  ).join('');

  let improvementText = 'None';
  if (hex.improvement) {
    improvementText = IMPROVEMENT_LABELS[hex.improvement.type] || hex.improvement.type;
    if (hex.improvement.subtype) improvementText += ` (${hex.improvement.subtype})`;
  }

  const settlementBlock = settlement
    ? `
      <div>
        <div class="title">${escapeHtml(settlement.name)}</div>
        <div>Level ${settlement.level} ${escapeHtml(settlement.type)}, pop. ${settlement.population}</div>
        <a class="button" href="settlement.html?id=${encodeURIComponent(settlement.id)}">View settlement →</a>
      </div>`
    : '';

  panel.innerHTML = `
    <div>
      <div class="title">${escapeHtml(hex.id)}${titleSuffix}</div>
      <dl><dt>Terrain:</dt> <dd>${TERRAIN_LABELS[hex.terrain] || hex.terrain}</dd></dl>
      <dl><dt>Status:</dt> <dd>${STATUS_LABELS[hex.status] || hex.status}</dd></dl>
      <dl><dt>Improvement:</dt> <dd>${improvementText}</dd></dl>
      ${resourceRows}
      ${hex.notes ? `<p>${escapeHtml(hex.notes)}</p>` : ''}
    </div>
    ${settlementBlock}
  `;
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
```

- [ ] **Step 4: Wire click handling and URL-hash sync in `js/map.js`**

After the existing setup code, add:

```js
import { renderEmpty, renderHex } from './hex-panel.js';

const settlements = await loadJson('data/settlements.json');
const panel = document.getElementById('hex-panel');
const hexById = new Map(hexes.map((h) => [h.id, h]));

function selectHex(id) {
  document.querySelectorAll('.hex.selected').forEach((el) => el.classList.remove('selected'));
  if (!id) {
    renderEmpty(panel);
    history.replaceState(null, '', location.pathname);
    return;
  }
  const hex = hexById.get(id);
  if (!hex) { renderEmpty(panel); return; }
  const poly = svg.querySelector(`polygon[data-hex-id="${CSS.escape(id)}"]`);
  if (poly) poly.classList.add('selected');
  const settlement = hex.improvement?.type === 'settlement'
    ? settlements[hex.improvement.settlementId]
    : null;
  renderHex(panel, hex, settlement);
  history.replaceState(null, '', `#hex=${encodeURIComponent(id)}`);
}

svg.addEventListener('click', (e) => {
  const id = e.target?.dataset?.hexId;
  if (id) selectHex(id);
});

const initialHash = new URLSearchParams(location.hash.replace(/^#/, '')).get('hex');
selectHex(initialHash);
```

- [ ] **Step 5: Verify in browser**

Reload `map.html`. Expected:
- Clicking any hex updates the bottom panel with its details.
- The URL hash updates to `#hex=...`.
- Reloading the page with the hash present reopens the same hex.
- Clicking on the settlement hex shows a "View settlement →" button. Clicking it navigates to `settlement.html?id=tuskdale` (404 for now — that's fixed in Task 13).

- [ ] **Step 6: Commit**

```bash
git add js/hex-panel.js js/map.js map.html css/site.css
git commit -m "feat: bottom panel renders hex details and syncs with URL hash"
```

---

## Task 10: Map pan and zoom

**Files:**
- Modify: `js/map.js`

Pan with mouse drag, zoom with wheel. Clamped so the image edges never pull inside the viewport.

- [ ] **Step 1: Add pan/zoom state and helpers**

At the top of `js/map.js` (after the imports), add:

```js
const viewport = document.getElementById('viewport');

const view = { scale: 1, tx: 0, ty: 0, minScale: 0.25, maxScale: 4 };

function applyTransform() {
  canvas.style.transform = `translate(${view.tx}px, ${view.ty}px) scale(${view.scale})`;
}

function clamp() {
  const vw = viewport.clientWidth;
  const vh = viewport.clientHeight;
  const w = config.image.width * view.scale;
  const h = config.image.height * view.scale;
  // Don't let the canvas leave the viewport on either side.
  view.tx = Math.min(0, Math.max(view.tx, vw - w));
  view.ty = Math.min(0, Math.max(view.ty, vh - h));
}
```

Note: the existing code declares `config` and `hexes` via `await Promise.all(...)`. Place this block *after* that block so `config` is defined.

- [ ] **Step 2: Add wheel-zoom handling**

Append to `js/map.js`:

```js
viewport.addEventListener('wheel', (e) => {
  e.preventDefault();
  const rect = viewport.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;
  const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
  const newScale = Math.min(view.maxScale, Math.max(view.minScale, view.scale * factor));
  // Zoom anchored at the mouse position.
  view.tx = mx - (mx - view.tx) * (newScale / view.scale);
  view.ty = my - (my - view.ty) * (newScale / view.scale);
  view.scale = newScale;
  clamp();
  applyTransform();
}, { passive: false });
```

- [ ] **Step 3: Add drag-pan handling**

Append to `js/map.js`:

```js
let dragging = null;
viewport.addEventListener('pointerdown', (e) => {
  // Only start a drag from the background, not from a hex click.
  if (e.target.tagName === 'polygon') return;
  dragging = { x: e.clientX, y: e.clientY, tx: view.tx, ty: view.ty };
  viewport.setPointerCapture(e.pointerId);
});
viewport.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  view.tx = dragging.tx + (e.clientX - dragging.x);
  view.ty = dragging.ty + (e.clientY - dragging.y);
  clamp();
  applyTransform();
});
viewport.addEventListener('pointerup', (e) => {
  dragging = null;
  viewport.releasePointerCapture(e.pointerId);
});

applyTransform();
```

- [ ] **Step 4: Initialize the view so the image fits**

After `applyTransform();`, add:

```js
function fitToViewport() {
  const vw = viewport.clientWidth;
  const vh = viewport.clientHeight;
  view.scale = Math.min(vw / config.image.width, vh / config.image.height);
  view.tx = 0;
  view.ty = 0;
  applyTransform();
}
fitToViewport();
window.addEventListener('resize', fitToViewport);
```

- [ ] **Step 5: Verify in browser**

Reload `map.html`. Expected:
- The grid initially fits inside the viewport.
- Wheel up zooms in, wheel down zooms out.
- Click-and-drag pans the map.
- Clicking a hex still selects it (drag only fires from the background).
- The image never leaves the viewport entirely.

- [ ] **Step 6: Commit**

```bash
git add js/map.js
git commit -m "feat: add pan and zoom to the map screen"
```

---

## Task 11: Kingdom math (TDD)

**Files:**
- Create: `js/kingdom-math.js`
- Modify: `test.html`

Pure functions for ability modifier, proficiency bonus, and skill bonus.

**PF2 ability modifier:** `floor((score - 10) / 2)`.

**PF2 proficiency bonus** (for a kingdom of `level`):
- `untrained`: 0 (no level added)
- `trained`: `level + 2`
- `expert`: `level + 4`
- `master`: `level + 6`
- `legendary`: `level + 8`

**Kingdom skill bonus** = ability modifier + proficiency bonus. The mapping from skill to ability is fixed by the rules:

```
agriculture, defense, exploration, industry, wilderness   → stability
arts, folklore, magic, scholarship                         → culture
boating, engineering, trade                                → economy
intrigue, politics, statecraft, warfare                    → loyalty
```

- [ ] **Step 1: Write failing tests**

Append to `test.html` (before `run(...)`):

```js
import { abilityModifier, proficiencyBonus, skillBonus, skillAbility } from './js/kingdom-math.js';

suite('kingdom-math abilityModifier', ({ test }) => {
  test('10 → 0', () => assertEqual(abilityModifier(10), 0));
  test('14 → 2', () => assertEqual(abilityModifier(14), 2));
  test('11 → 0', () => assertEqual(abilityModifier(11), 0));
  test('9 → -1',  () => assertEqual(abilityModifier(9), -1));
  test('7 → -2',  () => assertEqual(abilityModifier(7), -2));
});

suite('kingdom-math proficiencyBonus', ({ test }) => {
  test('untrained at any level → 0', () => assertEqual(proficiencyBonus('untrained', 4), 0));
  test('trained at level 4 → 6',     () => assertEqual(proficiencyBonus('trained', 4), 6));
  test('expert at level 4 → 8',      () => assertEqual(proficiencyBonus('expert', 4), 8));
  test('master at level 4 → 10',     () => assertEqual(proficiencyBonus('master', 4), 10));
  test('legendary at level 4 → 12',  () => assertEqual(proficiencyBonus('legendary', 4), 12));
});

suite('kingdom-math skillBonus', ({ test }) => {
  const kingdom = {
    level: 4,
    abilities: {
      culture:   { score: 14, partial: 0 },
      economy:   { score: 16, partial: 0 },
      loyalty:   { score: 12, partial: 0 },
      stability: { score: 14, partial: 0 },
    },
    skills: {
      agriculture: { proficiency: 'trained' },
      arts:        { proficiency: 'untrained' },
      trade:       { proficiency: 'expert' },
    },
  };
  test('agriculture (trained, stability 14) → 2 + 6 = 8',
    () => assertEqual(skillBonus('agriculture', kingdom), 8));
  test('arts (untrained, culture 14) → 2 + 0 = 2',
    () => assertEqual(skillBonus('arts', kingdom), 2));
  test('trade (expert, economy 16) → 3 + 8 = 11',
    () => assertEqual(skillBonus('trade', kingdom), 11));
});

suite('kingdom-math skillAbility', ({ test }) => {
  test('warfare → loyalty', () => assertEqual(skillAbility('warfare'), 'loyalty'));
  test('magic → culture',   () => assertEqual(skillAbility('magic'),   'culture'));
  test('trade → economy',   () => assertEqual(skillAbility('trade'),   'economy'));
  test('defense → stability', () => assertEqual(skillAbility('defense'), 'stability'));
});
```

- [ ] **Step 2: Run tests, see them fail**

Reload `test.html`. Expected: all kingdom-math suites fail (module not found / functions undefined).

- [ ] **Step 3: Implement `js/kingdom-math.js`**

```js
const SKILL_ABILITY = {
  agriculture: 'stability', arts: 'culture', boating: 'economy',
  defense: 'stability', engineering: 'economy', exploration: 'stability',
  folklore: 'culture', industry: 'stability', intrigue: 'loyalty',
  magic: 'culture', politics: 'loyalty', scholarship: 'culture',
  statecraft: 'loyalty', trade: 'economy', warfare: 'loyalty',
  wilderness: 'stability',
};

const PROFICIENCY_RANK = {
  untrained: null,
  trained: 2, expert: 4, master: 6, legendary: 8,
};

export function abilityModifier(score) {
  return Math.floor((score - 10) / 2);
}

export function proficiencyBonus(proficiency, level) {
  const rank = PROFICIENCY_RANK[proficiency];
  if (rank === null || rank === undefined) return 0;
  return level + rank;
}

export function skillAbility(skill) {
  const ability = SKILL_ABILITY[skill];
  if (!ability) throw new Error(`Unknown skill: ${skill}`);
  return ability;
}

export function skillBonus(skill, kingdom) {
  const ability = skillAbility(skill);
  const score = kingdom.abilities[ability].score;
  const mod = abilityModifier(score);
  const prof = proficiencyBonus(kingdom.skills[skill]?.proficiency || 'untrained', kingdom.level);
  return mod + prof;
}
```

- [ ] **Step 4: Run tests, see them pass**

Reload `test.html`. Expected: all kingdom-math tests green (16 total).

- [ ] **Step 5: Commit**

```bash
git add js/kingdom-math.js test.html
git commit -m "feat: add kingdom math pure functions (ability mod, proficiency, skill bonus) with tests"
```

---

## Task 12: Kingdom sheet renderer

**Files:**
- Create: `kingdom.html`
- Create: `js/kingdom-sheet.js`
- Modify: `css/site.css`

- [ ] **Step 1: Add sheet styles**

Append to `css/site.css`:

```css
.sheet { max-width: 960px; margin: 0 auto; padding: 24px; }
.sheet section { margin: 24px 0; padding: 16px; background: #fff8ea; border: 1px solid #d4b58c; border-radius: 6px; }
.sheet h2 { color: #6b3a13; border-bottom: 1px solid #d4b58c; margin: 0 0 12px; padding-bottom: 4px; }
.sheet .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.sheet .grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
.sheet .card { background: #f6efe1; padding: 12px; border-radius: 4px; text-align: center; }
.sheet .card .label { text-transform: uppercase; font-size: 0.8em; color: #6b3a13; }
.sheet .card .value { font-size: 2em; font-weight: 700; }
.sheet .card .small { font-size: 0.85em; color: #6b3a13; }
.sheet table { width: 100%; border-collapse: collapse; }
.sheet th, .sheet td { text-align: left; padding: 4px 8px; border-bottom: 1px solid #e5d6b5; }
.sheet .bar { background: #e5d6b5; border-radius: 4px; overflow: hidden; height: 12px; }
.sheet .bar > span { display: block; height: 100%; background: #6b3a13; }
.sheet .prof { display: inline-block; padding: 2px 6px; border-radius: 3px; font-size: 0.8em; }
.sheet .prof-untrained { background: #e5d6b5; color: #6b3a13; }
.sheet .prof-trained   { background: #c5a86c; color: #2a1f12; }
.sheet .prof-expert    { background: #a07a3a; color: #fff; }
.sheet .prof-master    { background: #6b3a13; color: #fff; }
.sheet .prof-legendary { background: #2a1f12; color: #fff; }
.sheet .vacancy { color: #8a1c1c; font-style: italic; }
.sheet ul.feats { list-style: none; padding: 0; }
.sheet ul.feats li { padding: 4px 0; }
.sheet .group-label { font-weight: 700; color: #6b3a13; margin-top: 8px; }
```

- [ ] **Step 2: Create `kingdom.html`**

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Kingdom Sheet</title>
  <link rel="stylesheet" href="css/site.css">
</head>
<body>
  <main class="sheet" id="sheet">Loading…</main>
  <script type="module" src="js/kingdom-sheet.js"></script>
</body>
</html>
```

- [ ] **Step 3: Create `js/kingdom-sheet.js`**

```js
import { loadJson } from './data.js';
import { abilityModifier, proficiencyBonus, skillBonus, skillAbility } from './kingdom-math.js';

const SKILLS = [
  'agriculture','arts','boating','defense','engineering','exploration',
  'folklore','industry','intrigue','magic','politics','scholarship',
  'statecraft','trade','warfare','wilderness',
];
const ABILITIES = ['culture', 'economy', 'loyalty', 'stability'];
const RUIN_TRACKS = ['corruption', 'crime', 'decay', 'strife'];
const COMMODITIES = ['food', 'lumber', 'stone', 'ore', 'luxuries'];
const LEADERSHIP_ROLES = [
  'ruler','counselor','general','emissary','magister',
  'marshal','treasurer','viceroy','warden',
];

const [kingdom, settlements] = await Promise.all([
  loadJson('data/kingdom.json'),
  loadJson('data/settlements.json'),
]);

document.title = `${kingdom.name} — Kingdom Sheet`;

const sheet = document.getElementById('sheet');
sheet.innerHTML = `
  ${renderIdentity(kingdom)}
  ${renderAbilities(kingdom)}
  ${renderStatus(kingdom)}
  ${renderTreasury(kingdom)}
  ${renderSkills(kingdom)}
  ${renderLeadership(kingdom)}
  ${renderSettlements(kingdom, settlements)}
  ${renderFeats(kingdom)}
  ${renderNotes(kingdom)}
`;

function fmt(n) { return n >= 0 ? `+${n}` : `${n}`; }
function cap(s) { return s[0].toUpperCase() + s.slice(1); }

function renderIdentity(k) {
  const xpPct = Math.min(100, Math.round(100 * k.xp / k.xpToNext));
  return `
    <section>
      <h2>${escapeHtml(k.name)}</h2>
      <div class="grid-2">
        <div>
          <div><strong>Charter:</strong> ${escapeHtml(k.charter)}</div>
          <div><strong>Heartland:</strong> ${escapeHtml(k.heartland)}</div>
          <div><strong>Government:</strong> ${escapeHtml(k.government)}</div>
          <div><strong>Founded:</strong> ${escapeHtml(k.founded)}</div>
        </div>
        <div>
          <div><strong>Size:</strong> ${k.size}</div>
          <div><strong>Level:</strong> ${k.level}</div>
          <div><strong>XP:</strong> ${k.xp} / ${k.xpToNext}</div>
          <div class="bar"><span style="width: ${xpPct}%;"></span></div>
        </div>
      </div>
    </section>
  `;
}

function renderAbilities(k) {
  const cards = ABILITIES.map((a) => {
    const score = k.abilities[a].score;
    const mod = abilityModifier(score);
    return `
      <div class="card">
        <div class="label">${cap(a)}</div>
        <div class="value">${fmt(mod)}</div>
        <div class="small">Score ${score}${k.abilities[a].partial ? ` (+${k.abilities[a].partial} partial)` : ''}</div>
      </div>
    `;
  }).join('');
  return `<section><h2>Abilities</h2><div class="grid-4">${cards}</div></section>`;
}

function renderStatus(k) {
  const ruinRows = RUIN_TRACKS.map((t) => {
    const r = k.status.ruin[t];
    const pct = Math.min(100, Math.round(100 * r.value / r.threshold));
    return `
      <tr>
        <td>${cap(t)}</td>
        <td>${r.value} / ${r.threshold}</td>
        <td><div class="bar"><span style="width: ${pct}%;"></span></div></td>
      </tr>
    `;
  }).join('');
  return `
    <section>
      <h2>Status</h2>
      <div class="grid-4">
        <div class="card"><div class="label">Unrest</div><div class="value">${k.status.unrest}</div></div>
        <div class="card"><div class="label">Fame</div><div class="value">${k.status.fame}</div></div>
        <div class="card"><div class="label">Infamy</div><div class="value">${k.status.infamy}</div></div>
        <div class="card"><div class="label">Ruin</div><div class="value">${RUIN_TRACKS.reduce((acc, t) => acc + k.status.ruin[t].value, 0)}</div></div>
      </div>
      <table style="margin-top: 12px;">${ruinRows}</table>
    </section>
  `;
}

function renderTreasury(k) {
  const cards = COMMODITIES.map((c) => {
    const co = k.treasury.commodities[c];
    const pct = Math.min(100, Math.round(100 * co.stored / co.capacity));
    return `
      <div class="card">
        <div class="label">${cap(c)}</div>
        <div class="value">${co.stored}</div>
        <div class="small">of ${co.capacity}</div>
        <div class="bar"><span style="width: ${pct}%;"></span></div>
      </div>
    `;
  }).join('');
  return `
    <section>
      <h2>Treasury</h2>
      <div class="card" style="margin-bottom: 12px;">
        <div class="label">Resource Points</div>
        <div class="value">${k.treasury.rp}</div>
      </div>
      <div class="grid-4" style="grid-template-columns: repeat(5, 1fr);">${cards}</div>
    </section>
  `;
}

function renderSkills(k) {
  const rows = SKILLS.map((s) => {
    const prof = k.skills[s]?.proficiency || 'untrained';
    const bonus = skillBonus(s, k);
    return `
      <tr>
        <td>${cap(s)}</td>
        <td><span class="prof prof-${prof}">${prof}</span></td>
        <td>${cap(skillAbility(s))}</td>
        <td>${fmt(bonus)}</td>
      </tr>
    `;
  }).join('');
  return `
    <section>
      <h2>Skills</h2>
      <table>
        <thead><tr><th>Skill</th><th>Proficiency</th><th>Ability</th><th>Bonus</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </section>
  `;
}

function renderLeadership(k) {
  const byRole = new Map(k.leadership.map((l) => [l.role, l]));
  const rows = LEADERSHIP_ROLES.map((role) => {
    const entry = byRole.get(role);
    if (!entry || entry.vacancy) {
      return `<tr><td>${cap(role)}</td><td colspan="3" class="vacancy">Vacant</td></tr>`;
    }
    return `
      <tr>
        <td>${cap(role)}</td>
        <td>${escapeHtml(entry.name)}</td>
        <td>${entry.pc ? 'PC' : 'NPC'}</td>
        <td>${entry.invested ? 'Invested' : 'Not invested'}</td>
      </tr>
    `;
  }).join('');
  return `
    <section>
      <h2>Leadership</h2>
      <table>
        <thead><tr><th>Role</th><th>Name</th><th>Type</th><th>Status</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </section>
  `;
}

function renderSettlements(k, settlements) {
  if (!k.settlements.length) return '<section><h2>Settlements</h2><p>None.</p></section>';
  const cards = k.settlements.map((id) => {
    const s = settlements[id];
    if (!s) return `<div class="card"><em>Unknown settlement: ${escapeHtml(id)}</em></div>`;
    return `
      <a class="card" style="text-decoration: none; color: inherit; display: block;"
         href="settlement.html?id=${encodeURIComponent(id)}">
        <div class="label">${escapeHtml(s.type)}</div>
        <div class="value" style="font-size: 1.2em;">${escapeHtml(s.name)}</div>
        <div class="small">Level ${s.level} · pop. ${s.population}</div>
      </a>
    `;
  }).join('');
  return `<section><h2>Settlements</h2><div class="grid-2">${cards}</div></section>`;
}

function renderFeats(k) {
  if (!k.feats.length) return '<section><h2>Feats &amp; abilities</h2><p>None.</p></section>';
  const groups = {};
  for (const f of k.feats) (groups[f.type] ||= []).push(f);
  const html = Object.entries(groups).map(([type, list]) => {
    const items = list.map((f) =>
      `<li><strong>${escapeHtml(f.name)}</strong> <small>(level ${f.level})</small></li>`).join('');
    return `<div class="group-label">${cap(type)}</div><ul class="feats">${items}</ul>`;
  }).join('');
  return `<section><h2>Feats &amp; abilities</h2>${html}</section>`;
}

function renderNotes(k) {
  if (!k.notes) return '';
  return `<section><h2>Notes</h2><p>${escapeHtml(k.notes)}</p></section>`;
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
```

- [ ] **Step 4: Verify in browser**

Open `kingdom.html`. Expected: nine sections render — Tuskland identity, four ability cards (Culture +2, Economy +3, Loyalty +1, Stability +2), status block, treasury, skills table (spot-check: Trade is `trained` so its bonus is Economy mod +3 + (level 4 + 2) = +9; Exploration is `expert` so it's Stability mod +2 + (level 4 + 4) = +10), leadership table with 8 vacancies, one Tuskdale settlement card, two feats grouped by type, and notes.

- [ ] **Step 5: Commit**

```bash
git add kingdom.html js/kingdom-sheet.js css/site.css
git commit -m "feat: render full kingdom sheet from kingdom.json"
```

---

## Task 13: Settlement detail page

**Files:**
- Create: `settlement.html`
- Create: `js/settlement.js`

- [ ] **Step 1: Create `settlement.html`**

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Settlement</title>
  <link rel="stylesheet" href="css/site.css">
</head>
<body>
  <main class="sheet" id="sheet">Loading…</main>
  <script type="module" src="js/settlement.js"></script>
</body>
</html>
```

- [ ] **Step 2: Create `js/settlement.js`**

```js
import { loadJson } from './data.js';

const params = new URLSearchParams(location.search);
const id = params.get('id');
const sheet = document.getElementById('sheet');

const [settlements, structures] = await Promise.all([
  loadJson('data/settlements.json'),
  loadJson('data/structures.json'),
]);

const settlement = id ? settlements[id] : null;
if (!settlement) {
  sheet.innerHTML = `
    <section>
      <h2>Settlement not found</h2>
      <p>No settlement with id "${escapeHtml(id || '')}" exists.</p>
      <p><a href="kingdom.html">← Back to kingdom sheet</a></p>
    </section>
  `;
} else {
  document.title = `${settlement.name} — Settlement`;
  sheet.innerHTML = `
    ${renderHeader(settlement)}
    ${renderStatBlock(settlement)}
    ${renderStructures(settlement, structures)}
    ${renderNpcs(settlement)}
    ${renderDescription(settlement)}
    ${renderFooter(settlement)}
  `;
}

function renderHeader(s) {
  return `
    <section>
      <h2>${escapeHtml(s.name)}</h2>
      <div>Level ${s.level} ${escapeHtml(s.type)} · ${escapeHtml(s.alignment)} · pop. ${s.population}</div>
      <div><strong>Hex:</strong> <a href="map.html#hex=${encodeURIComponent(s.hexId)}">${escapeHtml(s.hexId)}</a></div>
      ${s.founded ? `<div><strong>Founded:</strong> ${escapeHtml(s.founded)}</div>` : ''}
    </section>
  `;
}

function renderStatBlock(s) {
  const itemBonuses = (s.itemBonuses || [])
    .map((b) => `<li>+${b.bonus} to ${escapeHtml(b.category)}</li>`).join('');
  const skillBonuses = (s.skillBonuses || [])
    .map((b) => `<li>+${b.bonus} to ${escapeHtml(b.category || b.skill)}</li>`).join('');
  return `
    <section>
      <h2>Stat block</h2>
      <table>
        <tr><th>Government</th><td>${escapeHtml(s.government)}</td></tr>
        <tr><th>Blocks</th><td>${s.blocks.occupied} / ${s.blocks.total}</td></tr>
        <tr><th>Walls</th><td>${escapeHtml(s.wallType)}</td></tr>
        <tr><th>Overland travel</th><td>+${s.overlandTravel}</td></tr>
        <tr><th>Influence</th><td>+${s.influence}</td></tr>
        <tr><th>Resource dice</th><td>${escapeHtml(s.resourceDice)}${s.resourceBonus ? ` +${s.resourceBonus}` : ''}</td></tr>
        <tr><th>Item level max</th><td>${s.itemLevelMax}</td></tr>
      </table>
      ${itemBonuses ? `<div class="group-label">Item bonuses</div><ul>${itemBonuses}</ul>` : ''}
      ${skillBonuses ? `<div class="group-label">Skill bonuses</div><ul>${skillBonuses}</ul>` : ''}
    </section>
  `;
}

function renderStructures(s, structures) {
  if (!s.structures?.length) return '<section><h2>Structures</h2><p>None.</p></section>';
  const rows = s.structures.map((st) => {
    const ref = structures[st.id];
    if (!ref) {
      return `<tr><td>${escapeHtml(st.id)}</td><td colspan="4"><em>Unknown structure</em></td></tr>`;
    }
    const cost = Object.entries(ref.cost || {})
      .map(([k, v]) => `${v} ${k}`).join(', ');
    return `
      <tr>
        <td>${escapeHtml(ref.name)}</td>
        <td>${ref.level}</td>
        <td>${ref.lots}</td>
        <td>Block ${st.block}, lot ${st.lot}</td>
        <td>${escapeHtml(cost)}</td>
      </tr>
    `;
  }).join('');
  return `
    <section>
      <h2>Structures</h2>
      <table>
        <thead><tr><th>Name</th><th>Lv</th><th>Lots</th><th>Position</th><th>Cost</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </section>
  `;
}

function renderNpcs(s) {
  if (!s.notableNpcs?.length) return '';
  const rows = s.notableNpcs.map((n) =>
    `<tr><td>${escapeHtml(n.name)}</td><td>${escapeHtml(n.role)}</td></tr>`).join('');
  return `
    <section>
      <h2>Notable NPCs</h2>
      <table><thead><tr><th>Name</th><th>Role</th></tr></thead><tbody>${rows}</tbody></table>
    </section>
  `;
}

function renderDescription(s) {
  if (!s.description && !s.notes) return '';
  return `
    <section>
      <h2>About</h2>
      ${s.description ? `<p>${escapeHtml(s.description)}</p>` : ''}
      ${s.notes ? `<p><em>${escapeHtml(s.notes)}</em></p>` : ''}
    </section>
  `;
}

function renderFooter(s) {
  return `
    <section>
      <p><a href="map.html#hex=${encodeURIComponent(s.hexId)}">← Back to map (${escapeHtml(s.hexId)})</a></p>
      <p><a href="kingdom.html">Kingdom sheet</a></p>
    </section>
  `;
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
```

- [ ] **Step 3: Verify in browser**

Open `settlement.html?id=tuskdale`. Expected: header with "Tuskdale, Level 3 Village, NG, pop. 412", stat block with Government/Blocks/Walls/etc., structures table showing Town Hall and Tavern (Popular) with their levels and costs, NPCs table with Oleg + Svetlana, description paragraph, and footer links.

Also test `settlement.html?id=does-not-exist` — should show the "Settlement not found" message.

- [ ] **Step 4: Commit**

```bash
git add settlement.html js/settlement.js
git commit -m "feat: add settlement detail page"
```

---

## Task 14: Shared site header

**Files:**
- Create: `js/header.js`
- Modify: `index.html`
- Modify: `map.html`
- Modify: `kingdom.html`
- Modify: `settlement.html`
- Modify: `css/site.css`

A header bar present on every page, showing the kingdom name and nav links.

- [ ] **Step 1: Add header CSS**

Append to `css/site.css`:

```css
.site-header {
  background: #2a1f12;
  color: #f6efe1;
  padding: 12px 24px;
  display: flex;
  align-items: center;
  gap: 24px;
}
.site-header .brand {
  font-weight: 700;
  font-size: 1.2em;
  color: #f6efe1;
  text-decoration: none;
}
.site-header nav {
  display: flex;
  gap: 16px;
}
.site-header nav a {
  color: #f6efe1;
  text-decoration: none;
}
.site-header nav a:hover { text-decoration: underline; }
.map-page .site-header { flex-shrink: 0; }
```

- [ ] **Step 2: Create `js/header.js`**

```js
import { loadJson } from './data.js';

const kingdom = await loadJson('data/kingdom.json');
const header = document.createElement('header');
header.className = 'site-header';
header.innerHTML = `
  <a class="brand" href="index.html">${escapeHtml(kingdom.name)}</a>
  <nav>
    <a href="map.html">Map</a>
    <a href="kingdom.html">Sheet</a>
  </nav>
`;
document.body.prepend(header);

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
```

- [ ] **Step 3: Add `<script type="module" src="js/header.js"></script>` to each page**

Add the line at the end of `<body>` in `index.html`, `map.html`, `kingdom.html`, and `settlement.html`. For `index.html`, remove the now-redundant `<h1 id="kingdom-name">` block since the brand in the header replaces it; replace the `index.html` body with:

```html
<body>
  <main style="max-width: 720px; margin: 80px auto; padding: 24px;">
    <p>Welcome to the kingdom dashboard. Pick a screen:</p>
    <ul>
      <li><a href="map.html">Stolen Lands map</a></li>
      <li><a href="kingdom.html">Kingdom sheet</a></li>
    </ul>
  </main>
  <script type="module" src="js/header.js"></script>
</body>
```

(The inline `<script>` that previously fetched the kingdom name is removed; `header.js` handles it.)

- [ ] **Step 4: Verify in browser**

Visit `index.html`, `map.html`, `kingdom.html`, and `settlement.html?id=tuskdale`. Expected: a dark header bar with "Tuskland" as a clickable brand on the left and "Map" / "Sheet" links to the right, on every page.

- [ ] **Step 5: Commit**

```bash
git add js/header.js index.html map.html kingdom.html settlement.html css/site.css
git commit -m "feat: add site-wide header with brand and nav links"
```

---

## Task 15: Fantasy parchment styling pass

**Files:**
- Modify: `css/site.css`
- Modify: each HTML page (`<link rel="stylesheet">` for Google Fonts)

Polish the visual style: Cinzel for headings, EB Garamond for body, parchment background, hex-decorated section dividers.

- [ ] **Step 1: Add the Google Fonts link**

In every HTML file (`index.html`, `map.html`, `kingdom.html`, `settlement.html`, `test.html`), inside `<head>`, before the existing stylesheet link:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700&family=EB+Garamond:wght@400;500;700&display=swap">
```

- [ ] **Step 2: Update body fonts and theme**

Replace the existing `body` rule in `css/site.css` with:

```css
body {
  margin: 0;
  padding: 0;
  font-family: 'EB Garamond', Georgia, serif;
  font-size: 18px;
  background: #f1e3c5;
  background-image:
    radial-gradient(circle at 10% 20%, rgba(0,0,0,0.04), transparent 30%),
    radial-gradient(circle at 90% 80%, rgba(0,0,0,0.04), transparent 30%);
  color: #2a1f12;
  line-height: 1.55;
}
h1, h2, h3 {
  font-family: 'Cinzel', 'Times New Roman', serif;
  letter-spacing: 0.04em;
}
```

- [ ] **Step 3: Update section dividers**

Replace `.sheet section` and `.sheet h2` with:

```css
.sheet section {
  margin: 24px 0;
  padding: 20px 24px;
  background: #fbf3dc;
  border: 1px solid #c8a86c;
  border-radius: 4px;
  box-shadow: 0 1px 0 #d8b878 inset, 0 0 20px rgba(0,0,0,0.04);
  position: relative;
}
.sheet section::before {
  content: "";
  position: absolute;
  top: 50px;
  left: 12px;
  right: 12px;
  height: 1px;
  background: linear-gradient(to right, transparent, #c8a86c, transparent);
}
.sheet h2 {
  color: #6b3a13;
  margin: 0 0 24px;
  padding-bottom: 0;
  border: 0;
  font-size: 1.3em;
}
```

- [ ] **Step 4: Polish the header and links**

Append to `css/site.css`:

```css
.site-header .brand { font-family: 'Cinzel', serif; letter-spacing: 0.05em; }
.site-header nav a  { font-family: 'Cinzel', serif; letter-spacing: 0.05em; font-size: 0.9em; text-transform: uppercase; }
a { color: #6b3a13; text-decoration-thickness: 1px; text-underline-offset: 2px; }
a:hover { color: #2a1f12; }
.sheet .card { background: #f1e3c5; border: 1px solid #d8b878; }
.sheet .card .value { font-family: 'Cinzel', serif; }
```

- [ ] **Step 5: Verify in browser**

Visit each page. Expected: serif body text, Cinzel headings, warm parchment background, subtle dividers under section titles. The map screen retains its dark viewport — only the panel and header change. Test page still works (font shift only).

- [ ] **Step 6: Commit**

```bash
git add css/site.css index.html map.html kingdom.html settlement.html test.html
git commit -m "feat: apply fantasy parchment theme (Cinzel headings, EB Garamond body, warm palette)"
```

---

## Task 16: Walking-skeleton manual smoke test

**Files:** (none — verification only)

- [ ] **Step 1: Start the dev server**

```bash
python3 -m http.server 8000
```

- [ ] **Step 2: Run through each user journey**

In a browser at `http://localhost:8000/`:

1. Landing → Map link
2. Click the settlement hex (the one with the house icon).
3. Verify URL hash updates to `#hex=F-21`.
4. Click "View settlement →" in the bottom panel.
5. Verify the settlement page renders with all sections.
6. Click "Back to map (F-21)" — verify the map reopens with that hex selected (panel populated).
7. From the header, click "Sheet".
8. Verify the kingdom sheet renders all nine sections without console errors.
9. From the Settlements section, click the Tuskdale card — verify it navigates to the same settlement page.

Open the dev console on each page; expect zero errors.

- [ ] **Step 3: Run the test page**

Open `http://localhost:8000/test.html`. Expected: green pass count covering all suites (test-runner sanity + hex-grid centerOf + cornersOf + label conversion + neighbors + kingdom-math suites — at least 25 passing tests).

- [ ] **Step 4: No commit (verification only)**

If anything failed in steps 2 or 3, file the bug as a new task at the end of the plan and fix before declaring complete.

---

## Deferred / out of scope

These were called out in the spec as out of scope; they are not part of this plan:
- Live editing / admin UI in the browser
- Build step, TypeScript, frameworks
- Multi-kingdom support
- Internationalization
- Settlement maps with block layout
- Kingdom turn log / history
- Map calibration UI (separate one-off tool delivered on request)
- The actual map image (user-supplied later)
- Production hex grid dimensions and the 700-hex stub (delivered after the image)
