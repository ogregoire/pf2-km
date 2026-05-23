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
