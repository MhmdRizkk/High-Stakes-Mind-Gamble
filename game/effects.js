function oneShotClass(element, className, duration = 450) {
  element.classList.remove(className);
  void element.offsetWidth;
  element.classList.add(className);
  window.setTimeout(() => element.classList.remove(className), duration);
}

export function createEffects() {
  const app = document.getElementById("app");
  const aiChip = document.getElementById("aiChip");
  const playerChip = document.getElementById("playerChip");
  const center = document.getElementById("phaseBanner");
  const opponentZone = document.getElementById("opponentZone");

  return {
    flashReveal() {
      oneShotClass(center, "reveal-pause", 850);
    },
    pulse() {
      oneShotClass(app, "pulse", 320);
    },
    shake() {
      oneShotClass(app, "shake", 280);
    },
    chipsMove() {
      oneShotClass(aiChip, "chip-move", 520);
      oneShotClass(playerChip, "chip-move", 520);
    },
    applyPressure(pressure) {
      app.classList.remove("pressure-negative", "pressure-positive", "pressure-neutral");
      app.style.setProperty("--pressure", pressure.level.toFixed(2));
      app.style.setProperty("--win-glow", pressure.level.toFixed(2));
      if (pressure.direction === "negative") {
        app.classList.add("pressure-negative");
      } else if (pressure.direction === "positive") {
        app.classList.add("pressure-positive");
      } else {
        app.classList.add("pressure-neutral");
      }
    },
    applyAiMood(profile, intensity = 0.6) {
      app.classList.remove("ai-aggressive", "ai-defensive", "ai-trickster", "ai-balanced");
      opponentZone.classList.remove("ai-aggressive", "ai-defensive", "ai-trickster", "ai-balanced");
      app.classList.add(`ai-${profile}`);
      opponentZone.classList.add(`ai-${profile}`);
      app.style.setProperty("--ai-intensity", intensity.toFixed(2));
    }
  };
}
