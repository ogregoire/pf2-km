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
