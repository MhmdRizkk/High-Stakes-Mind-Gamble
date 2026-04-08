const PROFILES = {
  aggressive: {
    name: "aggressive",
    risk: 0.86,
    bluff: 0.26,
    logicalMoveChance: 0.65,
    hesitation: [220, 520],
    lines: ["Let's raise the stakes.", "Pressure is a weapon.", "I'll break your rhythm."]
  },
  defensive: {
    name: "defensive",
    risk: 0.36,
    bluff: 0.14,
    logicalMoveChance: 0.8,
    hesitation: [420, 840],
    lines: ["Patience wins wars.", "Interesting move...", "I can wait."]
  },
  trickster: {
    name: "trickster",
    risk: 0.62,
    bluff: 0.48,
    logicalMoveChance: 0.58,
    hesitation: [380, 970],
    lines: ["Are you sure about that?", "Truth is negotiable.", "Let's play with uncertainty."]
  },
  balanced: {
    name: "balanced",
    risk: 0.58,
    bluff: 0.25,
    logicalMoveChance: 0.7,
    hesitation: [250, 700],
    lines: ["Let's keep this sharp.", "One move changes everything.", "Your call."]
  }
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function weightedPick(weights) {
  const total = weights.reduce((sum, item) => sum + item.weight, 0);
  let roll = Math.random() * total;
  for (const item of weights) {
    roll -= item.weight;
    if (roll <= 0) {
      return item.key;
    }
  }
  return weights[weights.length - 1].key;
}

export function prepareAiRound(state) {
  const playerModel = getPlayerModel(state);
  const profileName = chooseProfileFromModel(playerModel);
  const profile = PROFILES[profileName];
  const blend = profileName === "balanced" ? weightedPick([
    { key: "aggressive", weight: 1 },
    { key: "defensive", weight: 1 },
    { key: "trickster", weight: 1 }
  ]) : null;

  state.aiMind.currentProfile = profileName;
  state.aiMind.profileBlend = blend;
  state.aiMind.personalityLine = randomLine(profile);
}

export function chooseAiBet(state) {
  const ai = state.players.ai;
  const playerModel = getPlayerModel(state);
  const profile = getActiveProfile(state);
  const handPower = estimateHandThreat(ai.hand);
  const normalizedPower = clamp(handPower / 10, 0.08, 1);
  const recentTilt = getAiRecentTilt(ai.memory.recentOutcomes);
  const baseRisk = clamp(profile.risk + recentTilt * 0.15, 0.2, 0.9);
  const logicalBetPct = clamp(0.06 + baseRisk * 0.22 + normalizedPower * 0.16, 0.05, 0.44);

  const doesBluff = Math.random() < dynamicBluffChance(profile, ai.memory, playerModel);
  const logicalMove = Math.random() < profile.logicalMoveChance;

  let target = ai.points * logicalBetPct;
  if (!logicalMove || doesBluff) {
    const highBluff = ai.points * clamp(0.3 + Math.random() * 0.22, 0.22, 0.52);
    const deceptiveLow = ai.points * clamp(0.05 + Math.random() * 0.09, 0.03, 0.14);
    target = doesBluff && Math.random() > 0.35 ? highBluff : deceptiveLow;
  }

  if (playerModel.passive > 0.58 && profile.name !== "defensive") {
    target += ai.points * 0.08;
  }
  if (playerModel.aggressive > 0.58 && profile.name === "defensive") {
    target -= ai.points * 0.06;
  }

  const bet = clamp(Math.round(target), 1, ai.points);
  const hesitationMs = rand(profile.hesitation[0], profile.hesitation[1]) + (doesBluff ? rand(120, 360) : 0);

  state.aiMind.lastDecision.betBluff = doesBluff;
  return {
    bet,
    isBluff: doesBluff,
    hesitationMs,
    line: doesBluff ? "Let's see if you bite." : randomLine(profile)
  };
}

export function chooseAiCard(state) {
  const ai = state.players.ai;
  const profile = getActiveProfile(state);
  const scored = ai.hand.map((card) => ({
    card,
    score: scoreCard(card, state, profile)
  })).sort((a, b) => b.score - a.score);

  const top = scored[0];
  const bottom = scored[scored.length - 1];
  const mid = scored[Math.floor(scored.length / 2)];
  const playerModel = getPlayerModel(state);
  const bluffChance = dynamicBluffChance(profile, ai.memory, playerModel);
  const logicalMove = Math.random() < profile.logicalMoveChance;
  const bluffMove = Math.random() < bluffChance;

  let pick = top;
  if (!logicalMove && scored.length > 1) {
    pick = Math.random() > 0.5 ? mid : bottom;
  }
  if (bluffMove && scored.length > 1) {
    pick = profile.name === "trickster" && Math.random() > 0.4 ? bottom : mid;
  }

  const hesitationMs = rand(profile.hesitation[0], profile.hesitation[1]) + (bluffMove ? rand(170, 420) : 0);
  state.aiMind.lastDecision.cardBluff = bluffMove;
  return {
    cardId: pick.card.id,
    isBluff: bluffMove,
    hesitationMs,
    line: bluffMove ? "You expected that card?" : randomLine(profile)
  };
}

export function updateAiMemory(state, resolution) {
  const ai = state.players.ai;
  const memory = ai.memory;
  memory.recentPlayerBets.unshift(state.bets.human);
  memory.recentPlayerCards.unshift(state.players.human.playedCard?.label ?? "Unknown");
  memory.recentPlayerBets.splice(5);
  memory.recentPlayerCards.splice(5);
  memory.recentOutcomes.unshift(resolution.winner === "ai" ? "win" : resolution.winner === "human" ? "loss" : "tie");
  memory.recentOutcomes.splice(5);

  const playerModel = getPlayerModel(state);
  if (resolution.winner === "ai") {
    memory.bluffBias = clamp(memory.bluffBias + 0.02 + playerModel.passive * 0.02, 0.08, 0.6);
  } else if (resolution.winner === "human") {
    memory.bluffBias = clamp(memory.bluffBias - 0.02 + playerModel.aggressive * 0.01, 0.08, 0.6);
  }
}

export function getAiMoodState(state) {
  const profile = state.aiMind.currentProfile;
  const intensity = clamp(0.45 + state.pressure.level * 0.45 + (state.aiMind.lastDecision.betBluff ? 0.08 : 0), 0.3, 1);
  return { profile, intensity };
}

function getActiveProfile(state) {
  const primary = PROFILES[state.aiMind.currentProfile] ?? PROFILES.balanced;
  const blend = state.aiMind.profileBlend ? PROFILES[state.aiMind.profileBlend] : null;
  if (!blend) {
    return primary;
  }
  return {
    ...primary,
    risk: (primary.risk + blend.risk) / 2,
    bluff: (primary.bluff + blend.bluff) / 2,
    logicalMoveChance: (primary.logicalMoveChance + blend.logicalMoveChance) / 2,
    hesitation: [
      Math.round((primary.hesitation[0] + blend.hesitation[0]) / 2),
      Math.round((primary.hesitation[1] + blend.hesitation[1]) / 2)
    ]
  };
}

function chooseProfileFromModel(playerModel) {
  const weights = [
    { key: "aggressive", weight: 1.2 + playerModel.passive * 2.2 },
    { key: "defensive", weight: 1.2 + playerModel.aggressive * 2.4 + playerModel.tilt * 0.9 },
    { key: "trickster", weight: 1 + Math.max(playerModel.aggressive, playerModel.passive) * 1.6 + playerModel.tilt * 1.4 },
    { key: "balanced", weight: 1.8 }
  ];
  return weightedPick(weights);
}

function getPlayerModel(state) {
  const recentBets = state.players.ai.memory.recentPlayerBets;
  const avgBet = recentBets.length === 0 ? 6 : recentBets.reduce((sum, bet) => sum + bet, 0) / recentBets.length;
  const passiveRate = recentBets.length === 0
    ? 0.3
    : recentBets.filter((bet) => bet <= 3).length / recentBets.length;
  const highRate = recentBets.length === 0
    ? 0.35
    : recentBets.filter((bet) => bet >= 10).length / recentBets.length;
  const aggressive = clamp(avgBet / 16 + highRate * 0.45, 0.05, 1);
  const passive = clamp(passiveRate * 0.75 + (avgBet < 5 ? 0.2 : 0), 0.05, 1);
  const tilt = clamp(Math.max(0, -state.players.human.streak) / 4, 0, 1);
  return { aggressive, passive, tilt };
}

function getAiRecentTilt(recentOutcomes) {
  if (!recentOutcomes || recentOutcomes.length === 0) {
    return 0;
  }
  const score = recentOutcomes.reduce((sum, outcome) => {
    if (outcome === "win") {
      return sum + 1;
    }
    if (outcome === "loss") {
      return sum - 1;
    }
    return sum;
  }, 0);
  return clamp(score / Math.max(1, recentOutcomes.length), -1, 1);
}

function dynamicBluffChance(profile, memory, playerModel) {
  const trend = getAiRecentTilt(memory.recentOutcomes);
  return clamp(
    profile.bluff + memory.bluffBias * 0.28 + playerModel.aggressive * 0.08 - trend * 0.05,
    0.08,
    0.68
  );
}

function estimateHandThreat(hand) {
  if (hand.length === 0) {
    return 0;
  }
  const total = hand.reduce((sum, card) => sum + card.power, 0);
  return total / hand.length;
}

function scoreCard(card, state, profile) {
  let score = card.power + Math.random() * 1.2;
  const potPressure = (state.bets.human + state.bets.ai) / Math.max(1, state.players.ai.points);

  if (card.type === "ability") {
    if (card.ability === "Double Bet") {
      score += profile.risk * 3.8 + potPressure * 2;
    }
    if (card.ability === "Reverse Outcome") {
      score += 2.4 + (profile.name === "trickster" ? 1.8 : 0.3);
    }
    if (card.ability === "Swap") {
      score += state.bets.human > state.bets.ai ? 2.3 : 0.8;
    }
    if (card.ability === "Peek") {
      score += 1.6 + profile.logicalMoveChance;
    }
    if (card.ability === "Block") {
      score += state.bets.human >= 10 ? 3.4 : 1.7;
    }
  }

  if (profile.name === "defensive" && card.power <= 3) {
    score -= 0.8;
  }
  if (profile.name === "aggressive" && card.power >= 7) {
    score += 1.2;
  }
  return score;
}

function randomLine(profile) {
  const list = profile.lines;
  return list[Math.floor(Math.random() * list.length)];
}
