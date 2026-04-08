# High Stakes: Mind Gamble

A browser-based 1v1 psychological card duel focused on risk, bluffing, and tension.

## Tech Stack

- HTML
- CSS
- JavaScript (modular, no framework)

## Game Highlights

- Bet-before-reveal core loop
- Value + ability cards
- Adaptive AI with behavior profiles:
  - Aggressive
  - Defensive
  - Trickster
  - Balanced
- Psychological pressure visuals that react to momentum
- Cinematic reveal/tension effects

## Project Structure

```text
/game
  gameLoop.js
  state.js
  player.js
  ai.js
  cards.js
  deck.js
  betting.js
  effects.js
  render.js
  ui.js
```

## Run Locally

1. Open terminal in this folder.
2. Run a local static server:
   - `python -m http.server 8080`
   - or `npx serve .`
3. Open:
   - Game: `http://localhost:8080/index.html`
   - Tests: `http://localhost:8080/tests.html`

## Controls

- Mouse / Tap:
  - Set bet slider and click `Lock Bet`
  - Click a card to play it
  - Use `Start Duel`, `Next Round`, `Restart`
- Keyboard:
  - `Enter` for primary visible action
  - `1`, `2`, `3` to play card by position

## Manual Verification Checklist

- Cards deal correctly each round (3 each side)
- Betting locks before action phase
- AI bets vary and stay in valid range
- AI profiles shift dynamically
- AI occasionally bluffs and surprises
- Reveal tension animation triggers correctly
- Ability effects resolve correctly
- Win/loss updates stakes and pressure visuals
