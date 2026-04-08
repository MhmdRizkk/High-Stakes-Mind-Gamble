import { createAbilityCard, createValueCard } from "./cards.js";

export function buildDeck() {
  const deck = [];

  for (let value = 1; value <= 10; value += 1) {
    deck.push(createValueCard(value));
    deck.push(createValueCard(value));
  }

  const abilities = ["Peek", "Swap", "Double Bet", "Block", "Reverse Outcome"];
  abilities.forEach((ability) => {
    for (let i = 0; i < 3; i += 1) {
      deck.push(createAbilityCard(ability));
    }
  });

  return shuffle(deck);
}

export function shuffle(cards) {
  const deck = [...cards];
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function drawCards(stateDeck, count) {
  const drawn = [];
  for (let i = 0; i < count; i += 1) {
    if (stateDeck.length === 0) {
      break;
    }
    drawn.push(stateDeck.pop());
  }
  return drawn;
}
