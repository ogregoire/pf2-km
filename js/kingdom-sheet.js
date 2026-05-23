import { loadJson } from './data.js';
import { abilityModifier, skillBonus, skillAbility } from './kingdom-math.js';

// French labels matching the official Paizo French Kingmaker sheet.
const SKILLS = [
  'agriculture', 'warfare', 'arts', 'trade', 'defense', 'statecraft',
  'scholarship', 'exploration', 'folklore', 'industry', 'engineering',
  'intrigue', 'magic', 'wilderness', 'boating', 'politics',
];
const SKILL_FR = {
  agriculture: 'Agriculture',
  warfare:     'Art de la guerre',
  arts:        'Arts',
  trade:       'Commerce',
  defense:     'Défense',
  statecraft:  'Diplomatie',
  scholarship: 'Érudition',
  exploration: 'Exploration',
  folklore:    'Folklore',
  industry:    'Industrie',
  engineering: 'Ingénierie',
  intrigue:    'Intrigue',
  magic:       'Magie',
  wilderness:  'Nature sauvage',
  boating:     'Navigation',
  politics:    'Politique',
};

const ABILITIES = ['culture', 'economy', 'loyalty', 'stability'];
const ABILITY_FR = { culture: 'Culture', economy: 'Économie', loyalty: 'Loyauté', stability: 'Stabilité' };
const ABILITY_SHORT_FR = { culture: 'Cul', economy: 'Éco', loyalty: 'Loy', stability: 'Sta' };

// Order matches the abilities so each ruin lines up with its paired ability:
//   Culture↔Corruption · Économie↔Crime · Loyauté↔Discorde · Stabilité↔Décadence
const RUIN_TRACKS = ['corruption', 'crime', 'strife', 'decay'];
const RUIN_FR = { corruption: 'Corruption', crime: 'Crime', decay: 'Décadence', strife: 'Discorde' };

const COMMODITIES = ['food', 'lumber', 'luxuries', 'ore', 'stone'];
const COMMODITY_FR = { food: 'Nourriture', lumber: 'Bois', luxuries: 'Produits de luxe', ore: 'Minerai', stone: 'Pierre' };

const LEADERSHIP_ROLES = [
  'ruler', 'counselor', 'general', 'emissary',
  'magister', 'treasurer', 'viceroy', 'warden',
];
const ROLE_FR = {
  ruler: 'Souverain', counselor: 'Conseiller', general: 'Général', emissary: 'Émissaire',
  magister: 'Magister', treasurer: 'Trésorier', viceroy: 'Vice-Roi', warden: 'Gardien',
};

const PROF_RANKS = ['untrained', 'trained', 'expert', 'master', 'legendary'];

const WORK_SITE_TYPES = [
  { key: 'farmland',    label: 'Terres agricoles' },
  { key: 'lumber-camp', label: 'Camps de bûcherons' },
  { key: 'mine',        label: 'Mines' },
  { key: 'quarry',      label: 'Carrières' },
];

const FEAT_TYPE_FR = { kingdom: 'Royaume', government: 'Gouvernement', charter: 'Charte', heartland: 'Cœur du royaume' };

const CHARTER_FR = {
  conquest:    'Conquête',
  expansion:   'Expansion',
  exploration: 'Exploration',
  open:        'Ouverte',
  grant:       'Subvention',
};

const HEARTLAND_FR = {
  forest:   'Forêt',
  swamp:    'Marais',
  hill:     'Colline',
  plain:    'Plaine',
  lake:     'Lac',
  river:    "Cours d'eau",
  mountain: 'Montagnes',
  ruins:    'Ruines',
};

const GOVERNMENT_FR = {
  yeomanry:    'Communauté de propriétaires terriens',
  feudalism:   'Féodalité',
  oligarchy:   'Oligarchie',
  republic:    'République',
  thaumocracy: 'Thaumocratie',
  despotism:   'Tyrannie',
};

function tr(map, id) {
  if (!id) return '—';
  return map[id] || (id[0].toUpperCase() + id.slice(1));
}

// PF2 Kingmaker Control DC = Base DC (Kingdom Advancement table) + size-category modifier.
// AoN: https://2e.aonprd.com/Rules.aspx?ID=1739
const BASE_CONTROL_DC = [
  null,                       // level 0 unused
  14, 15, 16, 18, 20,         // 1-5
  22, 23, 24, 26, 27,         // 6-10
  28, 30, 31, 32, 34,         // 11-15
  35, 36, 38, 39, 40,         // 16-20
];

// Per-settlement consumption (added when computing kingdom Consumption).
const SETTLEMENT_CONSUMPTION = { village: 1, town: 2, city: 4, metropolis: 6 };

const [rawKingdom, settlements, hexes, options] = await Promise.all([
  loadJson('data/kingdom.json'),
  loadJson('data/settlements.json'),
  loadJson('data/hexes.json'),
  loadJson('data/kingdom-options.json'),
]);
const kingdom = applyDerivations(rawKingdom, options);

document.title = `${kingdom.name} — Feuille de royaume`;

const workSiteCounts = countWorkSites(hexes);
const controlDC = computeControlDC(kingdom);
const sizeMod = sizeCategoryModifier(kingdom.size);
const unrestPenalty = computeUnrestPenalty(kingdom.status.unrest);
const consumption = computeConsumption(kingdom, settlements, hexes);

const sheet = document.getElementById('sheet');
sheet.innerHTML = `
  ${renderIdentity(kingdom)}
  <div class="sheet-row">
    ${renderAbilities(kingdom)}
    ${renderRuin(kingdom)}
    ${renderLeadership(kingdom)}
  </div>
  <div class="sheet-row">
    ${renderSkills(kingdom)}
    <div class="col-narrow narrow-stack">
      ${renderFeats(kingdom)}
      ${renderSpecialAbilities(kingdom)}
    </div>
  </div>
  <div class="sheet-row">
    ${renderCommodities(kingdom)}
    ${renderWorkSites(workSiteCounts)}
    ${renderOther(kingdom)}
  </div>
  <div class="sheet-row">
    ${renderCommunities(kingdom, settlements)}
    ${renderRelations(kingdom)}
    ${renderOngoingEvents(kingdom)}
  </div>
  ${renderNotes(kingdom)}
`;

function fmt(n) { return n >= 0 ? `+${n}` : `${n}`; }
function fmtCap(n) { return n > 0 ? `+${n}` : `${n}`; }

// Derive the full kingdom state (abilities, skills, feats) from the kingdom's
// creation choices + options table + recorded advances. Pure function.
function applyDerivations(k, opts) {
  const charter    = opts.charters[k.charter]    || {};
  const heartland  = opts.heartlands[k.heartland] || {};
  const government = opts.governments[k.government] || {};

  // Abilities: base 10, apply all boosts/flaws as ±2.
  const abilities = {};
  for (const a of ABILITIES) {
    abilities[a] = { score: 10, partial: k.abilityPartials?.[a] || 0 };
  }
  const boosts = [
    ...(charter.abilityBoosts    || []),
    ...(heartland.abilityBoosts  || []),
    ...(government.abilityBoosts || []),
    ...(k.creation?.freeBoosts   || []),
    ...(k.abilityAdvances || [])
      .filter((adv) => adv.level <= k.level)
      .flatMap((adv) => adv.abilities || []),
  ];
  for (const a of boosts) {
    if (abilities[a]) abilities[a].score += 2;
  }
  for (const a of (charter.abilityFlaws || [])) {
    if (abilities[a]) abilities[a].score -= 2;
  }

  // Skills: start untrained, government grants its starting skills, then apply
  // skillAdvances (each entry { level, skill, rank }).
  const skills = {};
  for (const s of SKILLS) skills[s] = { proficiency: 'untrained' };
  for (const s of (government.skills || [])) {
    if (skills[s]) skills[s].proficiency = 'trained';
  }
  for (const adv of (k.skillAdvances || [])) {
    if (adv.level <= k.level && skills[adv.skill]) {
      skills[adv.skill].proficiency = adv.rank;
    }
  }

  // Feats: government bonus feat (charters don't grant feats in PF2 Kingmaker),
  // plus any player-chosen kingdom feats.
  const feats = [];
  if (government.bonusFeat) {
    feats.push({ ...government.bonusFeat, level: 1, type: 'government' });
  }
  feats.push(...(k.feats || []));

  return { ...k, abilities, skills, feats };
}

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

function baseControlDC(level) { return BASE_CONTROL_DC[level] ?? null; }
function computeControlDC(k) { return baseControlDC(k.level) + sizeCategoryModifier(k.size); }
function sizeCategoryModifier(size) {
  if (size <= 9)   return 0;
  if (size <= 24)  return 1;
  if (size <= 49)  return 2;
  if (size <= 99)  return 3;
  return 4;
}

// PF2 Kingmaker Consumption = sum(settlement consumption by type) - farmland hexes
// (ideally only farmlands within a settlement's influence; we approximate with the
// global count) + manual adjustment (covers army upkeep + event modifiers).
// SETTLEMENT_CONSUMPTION is hoisted to the top of the module (with the other
// lookup tables) so the top-level computeConsumption(...) call can find it.
function computeConsumption(k, settlementsById, allHexes) {
  let total = 0;
  for (const id of (k.settlements || [])) {
    const s = settlementsById[id];
    if (!s || !s.type) continue;
    total += SETTLEMENT_CONSUMPTION[s.type.toLowerCase()] || 0;
  }
  let farmlands = 0;
  for (const h of allHexes) {
    if (h.improvement?.type === 'farmland') farmlands += 1;
  }
  total -= farmlands;
  total += k.consumptionAdjustment || 0;
  return Math.max(0, total);
}

// Resource die face size from the Kingdom Size table (same brackets as Control DC).
function resourceDieSize(size) {
  if (size <= 9)   return 4;
  if (size <= 24)  return 6;
  if (size <= 49)  return 8;
  if (size <= 99)  return 10;
  return 12;
}
// Resource Dice = kingdom level + 4 base dice, at the die size from Size.
// Bonus dice are tracked separately and shown in their own cell.
function computeResourceDice(k) {
  return `${k.level + 4}d${resourceDieSize(k.size)}`;
}

// PF2 Kingmaker unrest penalties on kingdom checks.
function computeUnrestPenalty(unrest) {
  if (unrest >= 15) return -4;
  if (unrest >= 10) return -3;
  if (unrest >= 5)  return -2;
  if (unrest >= 1)  return -1;
  return 0;
}

// PF2 Kingmaker event check DC = 16 base, reduced by 5 for each turn since the
// last event (so it gets easier the longer events have been quiet); resets to 16
// when an event fires. Floored at 1.
function computeEventCheckDC(k) {
  const turns = k.turnsSinceLastEvent ?? 0;
  return Math.max(1, 16 - 5 * turns);
}

function renderIdentity(k) {
  const xpPct = Math.min(100, Math.round(100 * k.xp / k.xpToNext));
  const capital = k.capital && settlements[k.capital] ? settlements[k.capital].name : (k.capital || '—');
  const rdBonusStr = k.resourceDieBonus ? `${fmtCap(k.resourceDieBonus)}` : '0';
  const rdStr = computeResourceDice(k);
  return `
    <section class="identity">
      <div class="identity-main">
        <div class="identity-label">Nom du royaume</div>
        <h1>${escapeHtml(k.name)}</h1>
        <dl class="identity-meta">
          <dt>Charte</dt><dd>${escapeHtml(tr(CHARTER_FR, k.charter))}</dd>
          <dt>Cœur du royaume</dt><dd>${escapeHtml(tr(HEARTLAND_FR, k.heartland))}</dd>
          <dt>Gouvernement</dt><dd>${escapeHtml(tr(GOVERNMENT_FR, k.government))}</dd>
          <dt>Capitale</dt><dd>${escapeHtml(capital)}</dd>
        </dl>
      </div>
      <div class="identity-stats">
        <div class="stat-row">
          <div class="stat-box"><div class="stat-label">Taille</div><div class="stat-value">${k.size}</div></div>
          <div class="stat-box"><div class="stat-label">PRes</div><div class="stat-value">${k.treasury.rp}</div></div>
          <div class="stat-box"><div class="stat-label">PX</div><div class="stat-value">${k.xp}</div></div>
          <div class="stat-box">
            <div class="stat-label">Niveau</div>
            <div class="stat-value">${k.level}</div>
            <div class="stat-cap">max ${k.levelMax ?? '—'}</div>
          </div>
          <div class="stat-box stat-stack">
            <div class="stat-sub"><div class="stat-label">Gloire</div><div class="stat-value">${k.status.fame}</div></div>
            <div class="stat-sub"><div class="stat-label">Infamie</div><div class="stat-value">${k.status.infamy}</div></div>
          </div>
        </div>
        <div class="stat-row">
          <div class="stat-box stat-xp">
            <div class="stat-label">PX</div>
            <div class="bar"><span style="width: ${xpPct}%"></span></div>
            <div class="stat-of">${k.xp} / ${k.xpToNext}</div>
          </div>
        </div>
        <div class="stat-row dice-row">
          <div class="stat-box dice-box">
            <div class="stat-label">Dés de ressources</div>
            <div class="stat-value dice">${rdStr}</div>
          </div>
          <div class="stat-box dice-box">
            <div class="stat-label">Dés bonus</div>
            <div class="stat-value dice">${rdBonusStr}</div>
          </div>
        </div>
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
        <th>${ABILITY_FR[a]}</th>
        <td class="ability-mod">${fmt(mod)}</td>
        <td class="ability-score">${score}${partial}</td>
      </tr>
    `;
  }).join('');
  const baseDC = controlDC - sizeMod;
  return `
    <section class="col-equal">
      <h2>Caractéristiques</h2>
      <table class="t-ability">
        <thead><tr><th></th><th>Modificateur</th><th>Valeur</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="control-dc">
        <div class="cdc-title">DD de contrôle</div>
        <div class="cdc-formula">
          <span class="cdc-cell"><div class="cdc-label">Base</div><div class="cdc-value">${baseDC}</div></span>
          <span class="cdc-op">+</span>
          <span class="cdc-cell"><div class="cdc-label">Taille</div><div class="cdc-value">${fmtCap(sizeMod)}</div></span>
          <span class="cdc-op">=</span>
          <span class="cdc-cell cdc-total"><div class="cdc-label">DD</div><div class="cdc-value">${controlDC}</div></span>
        </div>
      </div>
    </section>
  `;
}

function renderRuin(k) {
  const rows = RUIN_TRACKS.map((t) => {
    const r = k.status.ruin[t];
    const malus = r.penalty ? `−${r.penalty}` : '—';
    return `
      <tr>
        <th>${RUIN_FR[t]}</th>
        <td class="num">${r.value}</td>
        <td class="num malus">${malus}</td>
        <td class="num">${r.threshold}</td>
      </tr>
    `;
  }).join('');
  const malusStr = unrestPenalty ? unrestPenalty : '—';
  return `
    <section class="col-equal">
      <h2>Ruines</h2>
      <table class="t-ruin">
        <thead><tr><th>Type</th><th>Valeur</th><th>Malus</th><th>Seuil</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="ruin-footer">
        <div class="rf-row">
          <span class="rf-label">Agitation</span>
          <span class="rf-value">${k.status.unrest}</span>
          <span class="rf-sep">·</span>
          <span class="rf-label">Malus</span>
          <span class="rf-value malus">${malusStr}</span>
        </div>
        <div class="rf-row">
          <span class="rf-label">Consommation</span>
          <span class="rf-value">${consumption}</span>
        </div>
      </div>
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
          <th>${ROLE_FR[role]}</th>
          <td class="vacancy">Vacant</td>
        </tr>
      `;
    }
    return `
      <tr>
        <td class="check">${entry.invested ? '☑' : '☐'}</td>
        <th>${ROLE_FR[role]}</th>
        <td>${escapeHtml(entry.name)}${entry.pc ? ' <span class="pc-tag">PJ</span>' : ''}</td>
      </tr>
    `;
  }).join('');
  return `
    <section class="col-equal">
      <h2>Dirigeants</h2>
      <table class="t-leadership">
        <thead><tr><th>Inv.</th><th>Rôle</th><th>Nom du personnage</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </section>
  `;
}

function renderSkills(k) {
  const rows = SKILLS.map((s) => {
    const prof = k.skills[s]?.proficiency || 'untrained';
    const ability = skillAbility(s);
    const abilityMod = abilityModifier(k.abilities[ability].score);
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
        <th>${SKILL_FR[s]}</th>
        <td class="carac-cell">
          <div class="carac-name">${ABILITY_SHORT_FR[ability]}</div>
          <div class="carac-mod">${fmt(abilityMod)}</div>
        </td>
        <td class="dots">${dots}</td>
        <td class="num">—</td>
        <td class="num">—</td>
        <td class="num">${item ? `+${item}` : '—'}</td>
        <td class="num">—</td>
        <td class="num total">${fmt(total)}</td>
      </tr>
    `;
  }).join('');
  return `
    <section class="col-wide">
      <h2>Compétences</h2>
      <table class="t-skills">
        <thead>
          <tr>
            <th>Compétence</th>
            <th title="Caractéristique">Carac.</th>
            <th title="Maîtrise">Maît.</th>
            <th>Statut</th>
            <th title="Circonstance">Circ.</th>
            <th>Objet</th>
            <th>Autre</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </section>
  `;
}

function renderFeats(k) {
  if (!k.feats.length) {
    return '<section><h2>Dons</h2><p>Aucun.</p></section>';
  }
  const groups = {};
  for (const f of k.feats) (groups[f.type] ||= []).push(f);
  const html = Object.entries(groups).map(([type, list]) => {
    const items = list.map((f) =>
      `<li><strong>${escapeHtml(f.name)}</strong> <small>N${f.level}</small></li>`,
    ).join('');
    return `<div class="group-label">${FEAT_TYPE_FR[type] || type}</div><ul class="feats">${items}</ul>`;
  }).join('');
  return `<section><h2>Dons</h2>${html}</section>`;
}

function renderSpecialAbilities(k) {
  const list = k.specialAbilities || [];
  if (!list.length) return '<section><h2>Caractéristiques</h2><p>Aucune.</p></section>';
  const items = list.map((a) => `
    <li>
      <strong>${escapeHtml(a.name)}</strong>
      ${a.source ? `<small class="src">(${escapeHtml(a.source)})</small>` : ''}
      ${a.description ? `<div class="sa-desc">${escapeHtml(a.description)}</div>` : ''}
    </li>
  `).join('');
  return `
    <section>
      <h2>Caractéristiques</h2>
      <ul class="special-abilities">${items}</ul>
    </section>
  `;
}

function renderCommodities(k) {
  const cells = COMMODITIES.map((c) => {
    const co = k.treasury.commodities[c];
    const pct = Math.min(100, Math.round(100 * co.stored / co.capacity));
    return `
      <div class="commodity-cell">
        <div class="commodity-label">${COMMODITY_FR[c]}</div>
        <div class="commodity-value">${co.stored}<span class="of">/${co.capacity}</span></div>
        <div class="bar"><span style="width: ${pct}%"></span></div>
      </div>
    `;
  }).join('');
  return `
    <section class="col-equal">
      <h2>Marchandises</h2>
      <div class="commodity-grid">${cells}</div>
    </section>
  `;
}

function renderWorkSites(counts) {
  const cells = WORK_SITE_TYPES.map((t) => `
    <div class="ws-cell">
      <div class="ws-label">${t.label}</div>
      <div class="ws-value">${counts[t.key] || 0}</div>
    </div>
  `).join('');
  return `
    <section class="col-equal">
      <h2>Sites d'exploitation</h2>
      <div class="ws-grid">${cells}</div>
    </section>
  `;
}

function renderOther(k) {
  const items = [
    { label: 'Accords commerciaux',   value: (k.tradeAgreements || []).length },
    { label: "DD test d'événement",   value: computeEventCheckDC(k) },
  ];
  const cells = items.map((it) => `
    <div class="ws-cell">
      <div class="ws-label">${it.label}</div>
      <div class="ws-value">${it.value}</div>
    </div>
  `).join('');
  return `
    <section class="col-equal">
      <h2>Autres</h2>
      <div class="ws-grid">${cells}</div>
    </section>
  `;
}

function renderCommunities(k, settlements) {
  const settlementItems = k.settlements.map((id) => {
    const s = settlements[id];
    if (!s) return `<li><em>Inconnue : ${escapeHtml(id)}</em></li>`;
    return `
      <li>
        <a href="settlement.html?id=${encodeURIComponent(id)}">
          <strong>${escapeHtml(s.name)}</strong>
          <small>${escapeHtml(s.type)} · N${s.level} · pop. ${s.population}</small>
        </a>
      </li>
    `;
  }).join('');
  const settlementsHtml = k.settlements.length
    ? `<ul class="settlement-list">${settlementItems}</ul>`
    : '';
  const notesHtml = k.communities
    ? `<div class="freeform">${escapeHtml(k.communities)}</div>`
    : '';
  return `
    <section class="col-equal">
      <h2>Communautés</h2>
      ${settlementsHtml}
      ${notesHtml}
    </section>
  `;
}

function renderRelations(k) {
  const body = k.relations
    ? `<div class="freeform">${escapeHtml(k.relations)}</div>`
    : '<p class="muted">—</p>';
  return `<section class="col-equal"><h2>Relations</h2>${body}</section>`;
}

function renderOngoingEvents(k) {
  const body = k.ongoingEvents
    ? `<div class="freeform">${escapeHtml(k.ongoingEvents)}</div>`
    : '<p class="muted">Aucun.</p>';
  return `<section class="col-equal"><h2>Événements en cours</h2>${body}</section>`;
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
