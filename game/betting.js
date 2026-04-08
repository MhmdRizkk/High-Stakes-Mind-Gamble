import { applyPoints, canAfford, trackResult } from "./player.js";
import { pushLog } from "./state.js";

export function lockBet(state, actor, amount) {
  const player = state.players[actor];
  const cleanBet = Math.max(1, Math.floor(Number(amount) || 1));
  if (!canAfford(player, cleanBet)) {
    return false;
  }

  state.bets[actor] = cleanBet;
  return true;
}

export function buildPot(state) {
  state.bets.pot = state.bets.human + state.bets.ai;
}

export function resolveRound(state) {
  const humanCard = state.players.human.playedCard;
  const aiCard = state.players.ai.playedCard;
  const outcome = {
    winner: "tie",
    loser: "tie",
    playerPower: humanCard.power,
    aiPower: aiCard.power,
    finalHumanBet: state.bets.human,
    finalAiBet: state.bets.ai,
    messages: []
  };

  const humanBlocked = aiCard.ability === "Block" && humanCard.type === "ability";
  const aiBlocked = humanCard.ability === "Block" && aiCard.type === "ability";

  if (humanBlocked) {
    outcome.messages.push("Your ability was blocked.");
  }
  if (aiBlocked) {
    outcome.messages.push("You blocked the opponent's ability.");
  }

  applyAbilityEffects(state, outcome, humanCard, aiCard, humanBlocked, aiBlocked);
  comparePower(outcome);
  applyReverseIfNeeded(outcome, humanCard, aiCard, humanBlocked, aiBlocked);
  applyBetSettlement(state, outcome);
  summarizeLogs(state, outcome);

  return outcome;
}

function applyAbilityEffects(state, outcome, humanCard, aiCard, humanBlocked, aiBlocked) {
  if (!humanBlocked && humanCard.ability === "Peek") {
    outcome.playerPower += 2;
    outcome.messages.push(`Peek reveals ${aiCard.label}. You gain +2 power.`);
  }
  if (!aiBlocked && aiCard.ability === "Peek") {
    outcome.aiPower += 2;
    outcome.messages.push("Opponent reads your tells and gains +2 power.");
  }

  if (!humanBlocked && humanCard.ability === "Swap") {
    const temp = outcome.playerPower;
    outcome.playerPower = outcome.aiPower;
    outcome.aiPower = temp;
    outcome.messages.push("Swap triggered: powers exchanged.");
  } else if (!aiBlocked && aiCard.ability === "Swap") {
    const temp = outcome.playerPower;
    outcome.playerPower = outcome.aiPower;
    outcome.aiPower = temp;
    outcome.messages.push("Opponent swapped powers.");
  }

  if (!humanBlocked && humanCard.ability === "Double Bet") {
    outcome.finalHumanBet = Math.min(state.players.human.points, state.bets.human * 2);
    outcome.messages.push(`Your bet surges to ${outcome.finalHumanBet}.`);
  }
  if (!aiBlocked && aiCard.ability === "Double Bet") {
    outcome.finalAiBet = Math.min(state.players.ai.points, state.bets.ai * 2);
    outcome.messages.push(`Opponent doubles bet to ${outcome.finalAiBet}.`);
  }
}

function comparePower(outcome) {
  if (outcome.playerPower > outcome.aiPower) {
    outcome.winner = "human";
    outcome.loser = "ai";
  } else if (outcome.playerPower < outcome.aiPower) {
    outcome.winner = "ai";
    outcome.loser = "human";
  }
}

function applyReverseIfNeeded(outcome, humanCard, aiCard, humanBlocked, aiBlocked) {
  const reverseByHuman = !humanBlocked && humanCard.ability === "Reverse Outcome";
  const reverseByAi = !aiBlocked && aiCard.ability === "Reverse Outcome";
  if (!reverseByHuman && !reverseByAi) {
    return;
  }
  if (outcome.winner === "tie") {
    return;
  }
  const oldWinner = outcome.winner;
  outcome.winner = outcome.loser;
  outcome.loser = oldWinner;
  outcome.messages.push("Reality twists: outcome reversed.");
}

function applyBetSettlement(state, outcome) {
  const human = state.players.human;
  const ai = state.players.ai;
  const totalPot = outcome.finalHumanBet + outcome.finalAiBet;

  applyPoints(human, -outcome.finalHumanBet);
  applyPoints(ai, -outcome.finalAiBet);

  if (outcome.winner === "human") {
    applyPoints(human, totalPot);
    trackResult(human, true);
    trackResult(ai, false);
  } else if (outcome.winner === "ai") {
    applyPoints(ai, totalPot);
    trackResult(human, false);
    trackResult(ai, true);
  } else {
    applyPoints(human, Math.floor(outcome.finalHumanBet * 0.5));
    applyPoints(ai, Math.floor(outcome.finalAiBet * 0.5));
    human.streak = 0;
    ai.streak = 0;
  }

  state.bets.human = outcome.finalHumanBet;
  state.bets.ai = outcome.finalAiBet;
  state.bets.pot = totalPot;
}

function summarizeLogs(state, outcome) {
  const resultLabel = outcome.winner === "human" ? "You win the round." : outcome.winner === "ai" ? "Dealer Zero wins the round." : "Standoff. Both bleed chips.";
  pushLog(state, `Power ${outcome.playerPower} vs ${outcome.aiPower}. ${resultLabel}`);
  outcome.messages.forEach((message) => pushLog(state, message));
}
