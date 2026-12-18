// The Keeper's brain: readable, counterable choices rather than random play.
// It mends when hurt, guards when you are ahead on board, pierces big shields,
// and otherwise spends its energy on the hardest hits it can afford. Because
// its intent is telegraphed (engine.readIntent), you can plan around it.

import { applyCard, checkEnd } from "./engine.js";

function scoreCard(state, card) {
  const k = state.keeper, you = state.you;
  switch (card.kind) {
    case "mend": return k.hp <= 12 ? 90 + card.value : k.hp >= 28 ? -50 : 20;
    case "guard": return you.shield >= 10 ? 5 : 30 + card.value;
    case "oil": return 55; // always worth the tempo
    case "pierce": return you.shield >= 6 ? 80 + card.value : 35 + card.value;
    case "surge": return 30 + card.value + Math.floor(k.shield / 2);
    case "drain": return 45 + card.value;
    default: return 40 + card.value * 4 - card.cost * 3;
  }
}

let keeperBegan = false;

/** Play ONE Keeper card (for visible animation). Returns its log line, or
 *  null when the Keeper is done and the round can pass back to the player. */
export function keeperStep(state) {
  const k = state.keeper;
  if (!keeperBegan) {
    keeperBegan = true;
    k.shield = Math.floor(k.shield / 2);
    k.maxEnergy = Math.min(6, k.maxEnergy + 1);
    k.energy = k.maxEnergy;
    // Refill toward five cards so the Keeper never runs dry mid-duel.
    while (k.hand.length < 5 && k.deck.length) k.hand.push(k.deck.pop());
  }
  const playable = k.hand
    .map((card, index) => ({ card, index, score: scoreCard(state, card) }))
    .filter((p) => p.card.cost <= k.energy && p.score > 0)
    .sort((a, b) => b.score - a.score);
  if (!playable.length || state.phase !== "keeper") {
    keeperBegan = false;
    return null;
  }
  const { card, index } = playable[0];
  k.hand.splice(index, 1);
  k.discard.push(card);
  const note = applyCard(state, k, state.you, card);
  checkEnd(state);
  if (state.phase !== "keeper") keeperBegan = false;
  return note;
}
