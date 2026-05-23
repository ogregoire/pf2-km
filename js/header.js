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
