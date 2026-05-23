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
