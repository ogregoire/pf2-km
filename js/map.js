import { loadJson } from './data.js';
import { centerOf, cornersOf } from './hex-grid.js';
import { renderEmpty, renderHex } from './hex-panel.js';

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

// === pan/zoom ===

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
