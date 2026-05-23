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
