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
