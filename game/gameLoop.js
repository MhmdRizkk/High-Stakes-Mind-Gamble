import { chooseAiBet, chooseAiCard, prepareAiRound, updateAiMemory } from "./ai.js";
import { lockBet, buildPot, resolveRound } from "./betting.js";
import { drawCards } from "./deck.js";
import { ensureDeck, pushLog, resetForNextRound, updatePressure } from "./state.js";

const ROUND_HAND_SIZE = 3;

function wait(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export function createGameLoop({ state, ui, renderer }) {
  let resolveStart = null;
  let resolveBet = null;
  let resolveCard = null;
  let resolveNextRound = null;

  ui.bind({
    start: () => resolveStart?.(),
    bet: (bet) => resolveBet?.(bet),
    card: (cardId) => resolveCard?.(cardId),
    next: () => resolveNextRound?.(),
    restart: () => window.location.reload()
  });

  async function bootstrap() {
    renderer.draw(state);
    await waitForStart();
    await beginMatch();
  }

  async function waitForStart() {
    state.ui.awaitingStart = true;
    state.ui.message = "Press Start";
    renderer.draw(state);
    await new Promise((resolve) => {
      resolveStart = resolve;
    });
    resolveStart = null;
    state.ui.awaitingStart = false;
  }

  async function beginMatch() {
    pushLog(state, "The duel begins.");
    state.phase = "deal";

    while (!state.gameOver) {
      await playRound();
      if (state.gameOver) {
        break;
      }
      state.ui.awaitingNextRound = true;
      state.ui.message = "Round over. Press Next Round.";
      renderer.draw(state);
      await new Promise((resolve) => {
        resolveNextRound = resolve;
      });
      resolveNextRound = null;
      state.ui.awaitingNextRound = false;
      resetForNextRound(state);
    }

    renderer.draw(state);
  }

  async function playRound() {
    ensureDeck(state);
    dealPhase();
    renderer.draw(state);
    await wait(300);

    await bettingPhase();
    if (state.gameOver) {
      return;
    }

    await actionPhase();
    await revealPhase();
    resolvePhase();
    checkEndConditions();
    renderer.draw(state);
  }

  function dealPhase() {
    state.phase = "deal";
    state.ui.message = "Cards dealt";
    state.ui.hint = "Analyze your hand and set a risk.";
    state.players.human.hand = drawCards(state.deck, ROUND_HAND_SIZE);
    state.players.ai.hand = drawCards(state.deck, ROUND_HAND_SIZE);
    state.players.human.playedCard = null;
    state.players.ai.playedCard = null;
    state.selected.human = null;
    state.selected.ai = null;
    prepareAiRound(state);
    pushLog(state, `Dealer shifts style: ${state.aiMind.currentProfile.toUpperCase()}.`);
  }

  async function bettingPhase() {
    state.phase = "bet";
    state.ui.awaitingBet = true;
    state.ui.message = "Betting Phase";
    state.ui.hint = "Lock your chips before you know the truth.";

    const maxBet = Math.max(1, state.players.human.points);
    const defaultBet = Math.min(state.bets.human, maxBet);
    ui.setBetRange(1, maxBet, defaultBet);
    renderer.draw(state);

    const bet = await new Promise((resolve) => {
      resolveBet = resolve;
    });
    resolveBet = null;

    if (!lockBet(state, "human", bet)) {
      pushLog(state, "Invalid bet. You default to minimum stake.");
      lockBet(state, "human", 1);
    }

    state.ui.message = "Dealer is thinking...";
    state.ui.hint = state.aiMind.personalityLine;
    renderer.draw(state);
    const aiBetDecision = chooseAiBet(state);
    await wait(aiBetDecision.hesitationMs);
    lockBet(state, "ai", aiBetDecision.bet);
    pushLog(state, `Dealer: "${aiBetDecision.line}"`);
    if (aiBetDecision.isBluff) {
      pushLog(state, "Dealer's bet feels suspiciously theatrical.");
    }

    buildPot(state);
    state.ui.awaitingBet = false;
    renderer.chipsMove();
    pushLog(state, `Bets locked. You ${state.bets.human} vs Dealer ${state.bets.ai}.`);
    renderer.draw(state);
    await wait(350);
  }

  async function actionPhase() {
    state.phase = "action";
    state.ui.awaitingCard = true;
    state.ui.message = "Action Phase";
    state.ui.hint = "Play one card. Bluff hard.";
    renderer.draw(state);

    const cardId = await new Promise((resolve) => {
      resolveCard = resolve;
    });
    resolveCard = null;

    const humanCard = removeCardById(state.players.human.hand, cardId);
    if (!humanCard) {
      state.players.human.playedCard = state.players.human.hand.shift() ?? null;
    } else {
      state.players.human.playedCard = humanCard;
    }

    state.ui.message = "Dealer reading your move...";
    state.ui.hint = state.aiMind.personalityLine;
    renderer.draw(state);
    const aiCardDecision = chooseAiCard(state);
    await wait(aiCardDecision.hesitationMs);
    const aiCard = removeCardById(state.players.ai.hand, aiCardDecision.cardId);
    state.players.ai.playedCard = aiCard ?? state.players.ai.hand.shift() ?? null;
    pushLog(state, `Dealer: "${aiCardDecision.line}"`);
    if (aiCardDecision.isBluff) {
      pushLog(state, "Dealer masks intent behind a delayed play.");
    }

    state.ui.awaitingCard = false;
    state.selected.human = state.players.human.playedCard?.id ?? null;
    state.selected.ai = state.players.ai.playedCard?.id ?? null;
    renderer.draw(state);
    await wait(260);
  }

  async function revealPhase() {
    state.phase = "reveal";
    state.ui.message = "Reveal Phase";
    state.ui.hint = "No turning back.";
    state.reveal.pending = true;
    renderer.draw(state);
    renderer.cardRevealPulse();

    pushLog(state, "Tension rising...");
    renderer.draw(state);
    await wait(950);
    pushLog(state, "Cards exposed.");
    renderer.draw(state);
    await wait(400);
  }

  function resolvePhase() {
    state.phase = "resolve";
    state.ui.message = "Resolution";
    const resolution = resolveRound(state);
    updateAiMemory(state, resolution);
    updatePressure(state);
    state.reveal.summary = resolution;

    if (resolution.winner === "human") {
      renderer.pulseWin();
    } else if (resolution.winner === "ai") {
      renderer.pulseLoss();
    }

    if (state.players.human.playedCard) {
      state.discard.push(state.players.human.playedCard);
    }
    if (state.players.ai.playedCard) {
      state.discard.push(state.players.ai.playedCard);
    }
  }

  function checkEndConditions() {
    if (state.players.human.points <= 0 || state.players.ai.points <= 0 || state.round >= state.maxRounds) {
      state.gameOver = true;
      state.phase = "gameover";
      if (state.players.human.points > state.players.ai.points) {
        state.winner = "human";
        state.ui.message = "You dominate the mind table.";
      } else if (state.players.human.points < state.players.ai.points) {
        state.winner = "ai";
        state.ui.message = "Dealer Zero breaks your nerve.";
      } else {
        state.winner = "tie";
        state.ui.message = "Deadlock. Both minds scarred.";
      }
      state.ui.hint = "Press Restart to duel again.";
      pushLog(state, state.ui.message);
    }
  }

  return {
    bootstrap
  };
}

function removeCardById(hand, cardId) {
  const index = hand.findIndex((card) => card.id === cardId);
  if (index === -1) {
    return null;
  }
  return hand.splice(index, 1)[0];
}
