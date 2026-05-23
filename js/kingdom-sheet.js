import { loadJson } from './data.js';
import { abilityModifier, skillBonus, skillAbility } from './kingdom-math.js';

const SKILLS = [
  'agriculture', 'arts', 'boating', 'defense', 'engineering', 'exploration',
  'folklore', 'industry', 'intrigue', 'magic', 'politics', 'scholarship',
  'statecraft', 'trade', 'warfare', 'wilderness',
];
const ABILITIES = ['culture', 'economy', 'loyalty', 'stability'];
const ABILITY_SHORT = { culture: 'Cul', economy: 'Eco', loyalty: 'Loy', stability: 'Sta' };
const RUIN_TRACKS = ['corruption', 'crime', 'decay', 'strife'];
const COMMODITIES = ['food', 'lumber', 'stone', 'ore', 'luxuries'];
const LEADERSHIP_ROLES = [
  'ruler', 'counselor', 'general', 'emissary', 'magister',
  'marshal', 'treasurer', 'viceroy', 'warden',
];
const PROF_RANKS = ['untrained', 'trained', 'expert', 'master', 'legendary'];
const WORK_SITE_TYPES = [
  { key: 'farmland',    label: 'Farmlands' },
  { key: 'lumber-camp', label: 'Lumber camps' },
  { key: 'mine',        label: 'Mines' },
  { key: 'quarry',      label: 'Quarries' },
  { key: 'fishery',     label: 'Fisheries' },
];

const [kingdom, settlements, hexes] = await Promise.all([
  loadJson('data/kingdom.json'),
  loadJson('data/settlements.json'),
  loadJson('data/hexes.json'),
]);

document.title = `${kingdom.name} — Kingdom Sheet`;

const workSiteCounts = countWorkSites(hexes);

const sheet = document.getElementById('sheet');
sheet.innerHTML = `
  ${renderIdentity(kingdom)}
  <div class="sheet-row">
    ${renderAbilities(kingdom)}
    ${renderRuin(kingdom)}
    ${renderLeadership(kingdom)}
  </div>
  <div class="sheet-row">
    ${renderSkills(kingdom, settlements)}
    ${renderFeats(kingdom)}
  </div>
  <div class="sheet-row">
    ${renderTreasury(kingdom)}
    ${renderWorkSites(workSiteCounts)}
    ${renderSettlements(kingdom, settlements)}
  </div>
  ${renderNotes(kingdom)}
`;

function fmt(n) { return n >= 0 ? `+${n}` : `${n}`; }
function cap(s) { return s[0].toUpperCase() + s.slice(1); }

function countWorkSites(hexes) {
  const counts = Object.fromEntries(WORK_SITE_TYPES.map((t) => [t.key, 0]));
  for (const h of hexes) {
    if (!h.improvement) continue;
    if (h.improvement.type === 'farmland') {
      counts.farmland += 1;
    } else if (h.improvement.type === 'work-site' && counts[h.improvement.subtype] !== undefined) {
      counts[h.improvement.subtype] += 1;
    }
  }
  return counts;
}

function skillItemBonus(skill) {
  let total = 0;
  for (const id of kingdom.settlements) {
    const s = settlements[id];
    if (!s) continue;
    for (const b of (s.skillBonuses || [])) {
      if (b.skill === skill) total += b.bonus;
    }
  }
  return total;
}

function renderIdentity(k) {
  const xpPct = Math.min(100, Math.round(100 * k.xp / k.xpToNext));
  return `
    <section class="identity">
      <div class="identity-main">
        <h1>${escapeHtml(k.name)}</h1>
        <dl class="identity-meta">
          <dt>Charter</dt><dd>${escapeHtml(k.charter)}</dd>
          <dt>Heartland</dt><dd>${escapeHtml(k.heartland)}</dd>
          <dt>Government</dt><dd>${escapeHtml(k.government)}</dd>
          <dt>Founded</dt><dd>${escapeHtml(k.founded)}</dd>
        </dl>
      </div>
      <div class="identity-stats">
        <div class="stat-box"><div class="stat-label">Size</div><div class="stat-value">${k.size}</div></div>
        <div class="stat-box"><div class="stat-label">Level</div><div class="stat-value">${k.level}</div></div>
        <div class="stat-box stat-xp">
          <div class="stat-label">XP</div>
          <div class="stat-value">${k.xp}<span class="stat-of"> / ${k.xpToNext}</span></div>
          <div class="bar"><span style="width: ${xpPct}%"></span></div>
        </div>
        <div class="stat-box"><div class="stat-label">Unrest</div><div class="stat-value">${k.status.unrest}</div></div>
        <div class="stat-box"><div class="stat-label">Fame</div><div class="stat-value">${k.status.fame}</div></div>
        <div class="stat-box"><div class="stat-label">Infamy</div><div class="stat-value">${k.status.infamy}</div></div>
      </div>
    </section>
  `;
}

function renderAbilities(k) {
  const rows = ABILITIES.map((a) => {
    const score = k.abilities[a].score;
    const mod = abilityModifier(score);
    const partial = k.abilities[a].partial
      ? ` <span class="partial">(+${k.abilities[a].partial})</span>`
      : '';
    return `
      <tr>
        <th>${cap(a)}</th>
        <td class="ability-mod">${fmt(mod)}</td>
        <td class="ability-score">${score}${partial}</td>
      </tr>
    `;
  }).join('');
  return `
    <section class="col-equal">
      <h2>Abilities</h2>
      <table class="t-ability">
        <thead><tr><th></th><th>Modifier</th><th>Score</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </section>
  `;
}

function renderRuin(k) {
  const rows = RUIN_TRACKS.map((t) => {
    const r = k.status.ruin[t];
    const pct = Math.min(100, Math.round(100 * r.value / r.threshold));
    return `
      <tr>
        <th>${cap(t)}</th>
        <td class="num">${r.value}</td>
        <td class="num">${r.threshold}</td>
        <td><div class="bar"><span style="width: ${pct}%"></span></div></td>
      </tr>
    `;
  }).join('');
  return `
    <section class="col-equal">
      <h2>Ruin</h2>
      <table class="t-ruin">
        <thead><tr><th>Track</th><th>Val</th><th>Thr</th><th></th></tr></thead>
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
      return `
        <tr>
          <td class="check">☐</td>
          <th>${cap(role)}</th>
          <td class="vacancy">Vacant</td>
        </tr>
      `;
    }
    return `
      <tr>
        <td class="check">${entry.invested ? '☑' : '☐'}</td>
        <th>${cap(role)}</th>
        <td>${escapeHtml(entry.name)}${entry.pc ? ' <span class="pc-tag">PC</span>' : ''}</td>
      </tr>
    `;
  }).join('');
  return `
    <section class="col-equal">
      <h2>Leadership</h2>
      <table class="t-leadership">
        <thead><tr><th>Inv.</th><th>Role</th><th>Name</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </section>
  `;
}

function renderSkills(k) {
  const rows = SKILLS.map((s) => {
    const prof = k.skills[s]?.proficiency || 'untrained';
    const ability = skillAbility(s);
    const item = skillItemBonus(s);
    const base = skillBonus(s, k);
    const total = base + item;
    const profIdx = PROF_RANKS.indexOf(prof);
    const dots = PROF_RANKS.slice(1).map((rank, i) => {
      const on = profIdx >= i + 1;
      return `<span class="dot${on ? ' on' : ''}" title="${rank}"></span>`;
    }).join('');
    return `
      <tr>
        <th>${cap(s)}</th>
        <td class="abr">${ABILITY_SHORT[ability]}</td>
        <td class="dots">${dots}</td>
        <td class="num">${fmt(base)}</td>
        <td class="num">${item ? `+${item}` : '—'}</td>
        <td class="num total">${fmt(total)}</td>
      </tr>
    `;
  }).join('');
  return `
    <section class="col-wide">
      <h2>Skills</h2>
      <table class="t-skills">
        <thead>
          <tr>
            <th>Skill</th><th>Ab.</th><th>Prof.</th>
            <th>Base</th><th>Item</th><th>Total</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </section>
  `;
}

function renderFeats(k) {
  if (!k.feats.length) {
    return '<section class="col-narrow"><h2>Feats</h2><p>None.</p></section>';
  }
  const groups = {};
  for (const f of k.feats) (groups[f.type] ||= []).push(f);
  const html = Object.entries(groups).map(([type, list]) => {
    const items = list.map((f) =>
      `<li><strong>${escapeHtml(f.name)}</strong> <small>L${f.level}</small></li>`,
    ).join('');
    return `<div class="group-label">${cap(type)}</div><ul class="feats">${items}</ul>`;
  }).join('');
  return `<section class="col-narrow"><h2>Feats</h2>${html}</section>`;
}

function renderTreasury(k) {
  const rows = COMMODITIES.map((c) => {
    const co = k.treasury.commodities[c];
    const pct = Math.min(100, Math.round(100 * co.stored / co.capacity));
    return `
      <tr>
        <th>${cap(c)}</th>
        <td class="num">${co.stored} / ${co.capacity}</td>
        <td><div class="bar"><span style="width: ${pct}%"></span></div></td>
      </tr>
    `;
  }).join('');
  return `
    <section class="col-equal">
      <h2>Treasury</h2>
      <div class="rp-box">
        <div class="rp-label">Resource Points</div>
        <div class="rp-value">${k.treasury.rp}</div>
      </div>
      <table class="t-commodities">
        <tbody>${rows}</tbody>
      </table>
    </section>
  `;
}

function renderWorkSites(counts) {
  const rows = WORK_SITE_TYPES.map((t) => `
    <tr>
      <th>${t.label}</th>
      <td class="num big">${counts[t.key] || 0}</td>
    </tr>
  `).join('');
  return `
    <section class="col-equal">
      <h2>Work sites</h2>
      <table class="t-worksites">
        <tbody>${rows}</tbody>
      </table>
    </section>
  `;
}

function renderSettlements(k, settlements) {
  if (!k.settlements.length) {
    return '<section class="col-equal"><h2>Settlements</h2><p>None.</p></section>';
  }
  const items = k.settlements.map((id) => {
    const s = settlements[id];
    if (!s) return `<li><em>Unknown: ${escapeHtml(id)}</em></li>`;
    return `
      <li>
        <a href="settlement.html?id=${encodeURIComponent(id)}">
          <strong>${escapeHtml(s.name)}</strong>
          <small>${escapeHtml(s.type)} · L${s.level} · pop. ${s.population}</small>
        </a>
      </li>
    `;
  }).join('');
  return `
    <section class="col-equal">
      <h2>Settlements</h2>
      <ul class="settlement-list">${items}</ul>
    </section>
  `;
}

function renderNotes(k) {
  if (!k.notes) return '';
  return `<section class="full"><h2>Notes</h2><p>${escapeHtml(k.notes)}</p></section>`;
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
