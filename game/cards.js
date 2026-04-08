let cardUid = 1;

const ABILITIES = [
  {
    name: "Peek",
    description: "Read opponent intent. Gains +2 power.",
    power: 4,
    rarity: 1
  },
  {
    name: "Swap",
    description: "Swap effective power with opponent.",
    power: 3,
    rarity: 1
  },
  {
    name: "Double Bet",
    description: "Double your locked bet this round.",
    power: 2,
    rarity: 1
  },
  {
    name: "Block",
    description: "Cancel opponent ability effect.",
    power: 5,
    rarity: 1
  },
  {
    name: "Reverse Outcome",
    description: "Flip winner and loser after reveal.",
    power: 1,
    rarity: 1
  }
];

export function createValueCard(value) {
  return {
    id: `c${cardUid++}`,
    type: "value",
    label: `Value ${value}`,
    value,
    power: value
  };
}

export function createAbilityCard(name) {
  const ability = ABILITIES.find((item) => item.name === name);
  if (!ability) {
    throw new Error(`Unknown ability: ${name}`);
  }

  return {
    id: `c${cardUid++}`,
    type: "ability",
    label: ability.name,
    ability: ability.name,
    description: ability.description,
    power: ability.power
  };
}

export function getAbilityDefinitions() {
  return ABILITIES.map((ability) => ({ ...ability }));
}

export function cloneCard(card) {
  return { ...card };
}
