export function createUI() {
  const dom = {
    app: document.getElementById("app"),
    roundPill: document.getElementById("roundPill"),
    phaseBanner: document.getElementById("phaseBanner"),
    log: document.getElementById("log"),
    hint: document.getElementById("hint"),
    aiMood: document.getElementById("aiMood"),
    playerScore: document.getElementById("playerScore"),
    aiScore: document.getElementById("aiScore"),
    playerHand: document.getElementById("playerHand"),
    playerSlot: document.getElementById("playerSlot"),
    aiSlot: document.getElementById("aiSlot"),
    playerChip: document.getElementById("playerChip"),
    aiChip: document.getElementById("aiChip"),
    pot: document.getElementById("pot"),
    startBtn: document.getElementById("startBtn"),
    betControls: document.getElementById("betControls"),
    betRange: document.getElementById("betRange"),
    betValue: document.getElementById("betValue"),
    betBtn: document.getElementById("betBtn"),
    nextBtn: document.getElementById("nextBtn"),
    restartBtn: document.getElementById("restartBtn")
  };

  const handlers = {
    start: null,
    bet: null,
    card: null,
    next: null,
    restart: null
  };

  dom.startBtn.addEventListener("click", () => handlers.start?.());
  dom.betBtn.addEventListener("click", () => handlers.bet?.(Number(dom.betRange.value)));
  dom.nextBtn.addEventListener("click", () => handlers.next?.());
  dom.restartBtn.addEventListener("click", () => handlers.restart?.());
  dom.betRange.addEventListener("input", () => {
    dom.betValue.textContent = dom.betRange.value;
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      if (!dom.startBtn.classList.contains("hidden")) {
        handlers.start?.();
      } else if (!dom.betControls.classList.contains("hidden")) {
        handlers.bet?.(Number(dom.betRange.value));
      } else if (!dom.nextBtn.classList.contains("hidden")) {
        handlers.next?.();
      } else if (!dom.restartBtn.classList.contains("hidden")) {
        handlers.restart?.();
      }
    }

    if (["1", "2", "3"].includes(event.key)) {
      const index = Number(event.key) - 1;
      const card = dom.playerHand.querySelectorAll("[data-card-id]")[index];
      if (card) {
        handlers.card?.(card.dataset.cardId);
      }
    }
  });

  dom.playerHand.addEventListener("click", (event) => {
    const card = event.target.closest("[data-card-id]");
    if (!card) {
      return;
    }
    handlers.card?.(card.dataset.cardId);
  });

  return {
    dom,
    bind(handlersPatch) {
      Object.assign(handlers, handlersPatch);
    },
    setBetRange(min, max, value) {
      dom.betRange.min = String(min);
      dom.betRange.max = String(max);
      dom.betRange.value = String(value);
      dom.betValue.textContent = String(value);
    }
  };
}
