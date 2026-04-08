export function createPlayer(name, isAI = false) {
  return {
    name,
    isAI,
    points: 100,
    hand: [],
    playedCard: null,
    streak: 0,
    memory: {
      recentPlayerBets: [],
      recentPlayerCards: [],
      recentOutcomes: [],
      bluffBias: Math.random() * 0.25 + 0.15
    }
  };
}

export function canAfford(player, bet) {
  return bet > 0 && bet <= player.points;
}

export function applyPoints(player, delta) {
  player.points = Math.max(0, player.points + delta);
}

export function trackResult(player, didWin) {
  if (didWin) {
    player.streak = Math.max(1, player.streak + 1);
  } else {
    player.streak = Math.min(-1, player.streak - 1);
  }
}
