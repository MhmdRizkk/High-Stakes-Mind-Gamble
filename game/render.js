import { getAiMoodState } from "./ai.js";

function cardTemplate(card, selected = false) {
  const isAbility = card.type === "ability";
  return `
    <div class="card ${selected ? "selected" : ""}" data-card-id="${card.id}">
      <div class="card-face card-front">
        <div class="card-type">${isAbility ? "Ability" : "Value"}</div>
        <div class="card-value ${isAbility ? "ability" : ""}">${isAbility ? card.ability : card.value}</div>
        <div class="card-desc">${isAbility ? card.description : "Raw power."}</div>
      </div>
      <div class="card-face card-back"></div>
    </div>
  `;
}

function revealCardTemplate(card, hidden = false) {
  if (!card || hidden) {
    return "";
  }
  return `
    <div class="card face-up">
      <div class="card-face card-front">
        <div class="card-type">${card.type === "ability" ? "Ability" : "Value"}</div>
        <div class="card-value ${card.type === "ability" ? "ability" : ""}">${card.type === "ability" ? card.ability : card.value}</div>
        <div class="card-desc">${card.type === "ability" ? card.description : "Force card."}</div>
      </div>
      <div class="card-face card-back"></div>
    </div>
  `;
}

export function createRenderer({ ui, effects }) {
  return {
    draw(state) {
      const { dom } = ui;
      const aiConcealed = state.phase !== "reveal" && state.phase !== "resolve" && state.phase !== "gameover";
      dom.roundPill.textContent = `Round ${state.round}/${state.maxRounds}`;
      dom.phaseBanner.textContent = state.ui.message;
      dom.hint.textContent = state.ui.hint;
      dom.aiMood.textContent = `${state.aiMind.currentProfile.toUpperCase()}${state.aiMind.profileBlend ? `/${state.aiMind.profileBlend.toUpperCase()}` : ""}`;
      dom.playerScore.textContent = String(state.players.human.points);
      dom.aiScore.textContent = String(state.players.ai.points);
      dom.pot.textContent = `Pot: ${state.bets.pot}`;
      dom.playerChip.textContent = String(state.bets.human);
      dom.aiChip.textContent = String(state.bets.ai);
      dom.log.innerHTML = state.log.map((line) => `<div>${line}</div>`).join("");

      dom.playerHand.innerHTML = state.players.human.hand
        .map((card) => cardTemplate(card, state.selected.human === card.id))
        .join("");

      dom.playerSlot.innerHTML = revealCardTemplate(state.players.human.playedCard);
      dom.aiSlot.innerHTML = revealCardTemplate(state.players.ai.playedCard, aiConcealed);
      dom.aiSlot.classList.toggle("hidden-card", aiConcealed);

      dom.startBtn.classList.toggle("hidden", !state.ui.awaitingStart);
      dom.betControls.classList.toggle("hidden", !state.ui.awaitingBet);
      dom.nextBtn.classList.toggle("hidden", !state.ui.awaitingNextRound);
      dom.restartBtn.classList.toggle("hidden", !state.gameOver);

      effects.applyPressure(state.pressure);
      const mood = getAiMoodState(state);
      effects.applyAiMood(mood.profile, mood.intensity);
    },
    cardRevealPulse() {
      effects.flashReveal();
    },
    pulseLoss() {
      effects.shake();
    },
    pulseWin() {
      effects.pulse();
    },
    chipsMove() {
      effects.chipsMove();
    }
  };
}
