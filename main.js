import { createInitialState } from "./game/state.js";
import { createGameLoop } from "./game/gameLoop.js";
import { createUI } from "./game/ui.js";
import { createRenderer } from "./game/render.js";
import { createEffects } from "./game/effects.js";

const state = createInitialState();
const ui = createUI();
const effects = createEffects();
const renderer = createRenderer({ ui, effects });

const game = createGameLoop({ state, ui, renderer, effects });
game.bootstrap();
