import { chooseAiBet, chooseAiCard, prepareAiRound } from "./ai.js";
import { lockBet, resolveRound } from "./betting.js";
import { createValueCard, createAbilityCard } from "./cards.js";
import { createInitialState } from "./state.js";

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function testBetValidation() {
  const state = createInitialState();
  assert(lockBet(state, "human", 10), "Bet of 10 should lock.");
  assert(!lockBet(state, "human", 999), "Bet above points should fail.");
}

function testReverseOutcome() {
  const state = createInitialState();
  state.bets.human = 10;
  state.bets.ai = 10;
  state.players.human.playedCard = createAbilityCard("Reverse Outcome");
  state.players.ai.playedCard = createValueCard(8);
  const result = resolveRound(state);
  assert(result.winner === "human", "Reverse should flip losing state to winning.");
}

function testAiBetBounds() {
  const state = createInitialState();
  let passes = 0;
  const uniqueBets = new Set();
  for (let i = 0; i < 100; i += 1) {
    prepareAiRound(state);
    const decision = chooseAiBet(state);
    uniqueBets.add(decision.bet);
    if (decision.bet >= 1 && decision.bet <= state.players.ai.points) {
      passes += 1;
    }
  }
  assert(passes === 100, "AI bets should always stay inside valid bounds.");
  assert(uniqueBets.size >= 8, "AI bets should vary and avoid obvious repetition.");
}

function testAiProfileVariation() {
  const state = createInitialState();
  const profiles = new Set();
  for (let i = 0; i < 60; i += 1) {
    prepareAiRound(state);
    profiles.add(state.aiMind.currentProfile);
  }
  assert(profiles.size >= 3, "AI should shift across multiple profiles.");
}

function testAiCardSurprise() {
  const state = createInitialState();
  const picked = new Set();
  for (let i = 0; i < 40; i += 1) {
    state.players.ai.hand = [
      createValueCard(9),
      createAbilityCard("Reverse Outcome"),
      createValueCard(2)
    ];
    prepareAiRound(state);
    const decision = chooseAiCard(state);
    picked.add(decision.cardId);
  }
  assert(picked.size >= 2, "AI should not always pick the same card.");
}

export function runTests() {
  testBetValidation();
  testReverseOutcome();
  testAiBetBounds();
  testAiProfileVariation();
  testAiCardSurprise();
  return "All tests passed.";
}
