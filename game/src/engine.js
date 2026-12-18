// Lantern Harbor duel engine: pure state transitions, no DOM.
// You and the Keeper each start at 30 HP. Energy refills each round and the
// cap grows by 1 every round (3, 4, 5, 6...), so big cards arrive late.
// Shield absorbs damage and halves at the start of its owner's turn, which
// makes "guard now, Storm Sigil next" a real line of play. Playing 3 cards
// in one turn lights the Full Lantern: +4 bonus damage, once per turn.

import { buildDeck, makeRng } from "./cards.js";

export const MAX_HP = 30;
export const HAND_SIZE = 5;

export function newDuel(seed = 7) {
  const rng = makeRng(seed);
  const mk = (name) => ({
    name, hp: MAX_HP, shield: 0, energy: 3, maxEnergy: 3,
    deck: buildDeck(rng), hand: [], discard: [],
  });
  const state = {
    rng, round: 1, phase: "title", // title | player | keeper | won | lost
    you: mk("You"), keeper: mk("The Keeper"),
    playedThisTurn: 0, lanternLit: false, score: 0, damageDealt: 0,
    log: "Light every lantern. Bring the Keeper to 0 HP.",
    intent: null, lastPlayed: null, floaters: [],
  };
  draw(state.you, HAND_SIZE);
  draw(state.keeper, HAND_SIZE);
  state.keeper.shield = 6; // the Keeper starts behind harbour mist: first hits glance off
  state.intent = readIntent(state);
  return state;
}

export function draw(side, n) {
  for (let i = 0; i < n; i++) {
    if (side.deck.length === 0) {
      side.deck = side.discard.splice(0);
      // Reshuffle with a fixed stride: deterministic, no rng state surprises.
      side.deck.sort((a, b) => (a.uid * 31) % 17 - (b.uid * 31) % 17);
    }
    if (side.deck.length && side.hand.length < 8) side.hand.push(side.deck.pop());
  }
}

function dealDamage(state, target, amount, pierce = false) {
  let left = amount;
  if (!pierce && target.shield > 0) {
    const absorbed = Math.min(target.shield, left);
    target.shield -= absorbed;
    left -= absorbed;
  }
  target.hp = Math.max(0, target.hp - left);
  return left;
}

/** Apply one card for `side` against `foe`. Returns a log line. */
export function applyCard(state, side, foe, card) {
  side.energy -= card.cost;
  let note = "";
  if (card.kind === "hit" || card.kind === "pierce") {
    const dealt = dealDamage(state, foe, card.value, card.kind === "pierce");
    if (side === state.you) { state.damageDealt += dealt; state.score += dealt * 10; }
    note = `${card.name} hits for ${dealt}${card.kind === "pierce" ? " through shield" : ""}.`;
  } else if (card.kind === "guard") {
    side.shield += card.value;
    note = `${card.name}: +${card.value} shield.`;
  } else if (card.kind === "mend") {
    const healed = Math.min(MAX_HP - side.hp, card.value);
    side.hp += healed;
    note = `${card.name}: heal ${healed} HP.`;
  } else if (card.kind === "oil") {
    side.energy += card.value;
    note = `${card.name}: +${card.value} energy.`;
  } else if (card.kind === "surge") {
    const total = card.value + Math.floor(side.shield / 2);
    const dealt = dealDamage(state, foe, total);
    if (side === state.you) { state.damageDealt += dealt; state.score += dealt * 10; }
    note = `${card.name} surges for ${dealt} (shield-fed).`;
  } else if (card.kind === "drain") {
    const dealt = dealDamage(state, foe, card.value);
    const healed = Math.min(MAX_HP - side.hp, 3);
    side.hp += healed;
    if (side === state.you) { state.damageDealt += dealt; state.score += dealt * 10; }
    note = `${card.name}: ${dealt} damage, heal ${healed}.`;
  }
  if (card.draw) draw(side, card.draw);
  state.lastPlayed = { card, by: side.name };
  checkEnd(state);
  return note;
}

export function checkEnd(state) {
  if (state.keeper.hp <= 0) { state.phase = "won"; state.score += 500 + state.you.hp * 15; }
  else if (state.you.hp <= 0) { state.phase = "lost"; }
}

/** Player plays hand[index]. Returns true when the play was legal. */
export function playFromHand(state, index) {
  if (state.phase !== "player") return false;
  const card = state.you.hand[index];
  if (!card || card.cost > state.you.energy) return false;
  state.you.hand.splice(index, 1);
  state.you.discard.push(card);
  state.playedThisTurn++;
  state.log = applyCard(state, state.you, state.keeper, card);
  if (state.phase === "player" && state.playedThisTurn === 3 && !state.lanternLit) {
    state.lanternLit = true;
    const dealt = dealDamage(state, state.keeper, 4);
    state.damageDealt += dealt;
    state.score += 120;
    state.log += ` Full Lantern! +${dealt} bonus damage.`;
    checkEnd(state);
  }
  return true;
}

export function startTurn(side) {
  side.shield = Math.floor(side.shield / 2);
  side.maxEnergy = Math.min(6, side.maxEnergy + 1);
  side.energy = side.maxEnergy;
  // Refill toward a full hand, but always draw at least one fresh card so a
  // hoarded hand still cycles and the duel never stalls.
  draw(side, Math.max(1, HAND_SIZE - side.hand.length));
}

/** What the Keeper threatens next, shown to the player as a readable intent. */
export function readIntent(state) {
  const k = state.keeper;
  const affordable = k.hand.filter((c) => c.cost <= k.maxEnergy + 1);
  const hits = affordable.filter((c) => ["hit", "pierce", "surge", "drain"].includes(c.kind));
  const biggest = hits.sort((a, b) => b.value - a.value)[0];
  if (k.hp <= 10 && affordable.some((c) => c.kind === "mend"))
    return { icon: "leaf", text: "Keeper will MEND", detail: "Finish it now, or it heals." };
  if (biggest && biggest.value >= 7)
    return { icon: "flame", text: `Keeper strikes for ~${biggest.value}`, detail: "Shield up, or race it down." };
  if (state.you.shield >= 8)
    return { icon: "bolt", text: "Keeper eyes your shield", detail: "A piercing lance may come." };
  return { icon: "wave", text: "Keeper gathers strength", detail: "A quiet turn — spend freely." };
}
