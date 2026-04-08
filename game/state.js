import { buildDeck } from "./deck.js";
import { createPlayer } from "./player.js";

export function createInitialState() {
  return {
    phase: "start",
    round: 1,
    maxRounds: 10,
    deck: buildDeck(),
    discard: [],
    players: {
      human: createPlayer("Mind Gambler", false),
      ai: createPlayer("Dealer Zero", true)
    },
    bets: {
      human: 5,
      ai: 5,
      pot: 0
    },
    selected: {
      human: null,
      ai: null
    },
    reveal: {
      pending: false,
      summary: null
    },
    ui: {
      message: "Press Start",
      hint: "Bet first, then play your card.",
      awaitingStart: true,
      awaitingBet: false,
      awaitingCard: false,
      awaitingNextRound: false
    },
    log: [],
    pressure: {
      level: 0,
      direction: "neutral"
    },
    aiMind: {
      currentProfile: "balanced",
      profileBlend: null,
      personalityLine: "Let's see your nerve.",
      lastDecision: {
        betBluff: false,
        cardBluff: false
      }
    },
    gameOver: false,
    winner: null
  };
}

export function pushLog(state, message) {
  state.log.unshift(message);
  if (state.log.length > 10) {
    state.log.length = 10;
  }
}

export function resetForNextRound(state) {
  state.round += 1;
  state.phase = "deal";
  state.bets.human = Math.min(8, Math.max(1, Math.floor(state.players.human.points * 0.2)));
  state.bets.ai = 0;
  state.bets.pot = 0;
  state.selected.human = null;
  state.selected.ai = null;
  state.players.human.playedCard = null;
  state.players.ai.playedCard = null;
  state.reveal.pending = false;
  state.reveal.summary = null;
  state.aiMind.lastDecision.betBluff = false;
  state.aiMind.lastDecision.cardBluff = false;
  state.ui.awaitingBet = false;
  state.ui.awaitingCard = false;
  state.ui.awaitingNextRound = false;
  state.ui.message = "New round. Place your bet.";
}

export function ensureDeck(state) {
  if (state.deck.length < 8) {
    state.deck = buildDeck();
    pushLog(state, "Fresh deck shuffled. New chaos begins.");
  }
}

export function updatePressure(state) {
  const player = state.players.human;
  const ai = state.players.ai;
  const pointDiff = (player.points - ai.points) / 100;
  const streakFactor = player.streak / 4;
  const raw = Math.max(-1, Math.min(1, pointDiff + streakFactor));

  state.pressure.level = Math.abs(raw);
  if (raw < -0.05) {
    state.pressure.direction = "negative";
  } else if (raw > 0.05) {
    state.pressure.direction = "positive";
  } else {
    state.pressure.direction = "neutral";
  }
}
