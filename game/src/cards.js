// Lantern Harbor card catalogue. Every card belongs to a suit told apart by
// colour AND shape: Ember (red flame), Tide (blue wave), Bloom (green leaf),
// Storm (purple bolt) and Oil (amber drop). Costs and values are the big
// numbers printed on the card face.

export const SUITS = {
  ember: { label: "Ember", colour: "#c93a2e", dark: "#7e1f16", shape: "flame" },
  tide:  { label: "Tide",  colour: "#1d6fb8", dark: "#0f426e", shape: "wave" },
  bloom: { label: "Bloom", colour: "#2e8b57", dark: "#175433", shape: "leaf" },
  storm: { label: "Storm", colour: "#7a4fb0", dark: "#472a6e", shape: "bolt" },
  oil:   { label: "Oil",   colour: "#d98a16", dark: "#8a5408", shape: "drop" },
};

// kind: hit (damage, shield absorbs), pierce (damage ignores shield),
// guard (gain shield), mend (heal), oil (gain energy + draw),
// surge (damage grows with your shield), drain (damage + heal half).
export const CARD_TYPES = [
  { id: "ember-dart",    name: "Ember Dart",    suit: "ember", cost: 1, value: 4,  kind: "hit",    text: "Deal 4 damage" },
  { id: "flame-arc",     name: "Flame Arc",     suit: "ember", cost: 2, value: 7,  kind: "hit",    text: "Deal 7 damage" },
  { id: "harbor-cannon", name: "Harbor Cannon", suit: "ember", cost: 3, value: 11, kind: "hit",    text: "Deal 11 damage" },
  { id: "beacon-lance",  name: "Beacon Lance",  suit: "ember", cost: 3, value: 8,  kind: "pierce", text: "8 damage, ignores shield" },
  { id: "tide-wall",     name: "Tide Wall",     suit: "tide",  cost: 1, value: 6,  kind: "guard",  text: "Gain 6 shield" },
  { id: "deep-reef",     name: "Deep Reef",     suit: "tide",  cost: 2, value: 11, kind: "guard",  text: "Gain 11 shield" },
  { id: "mirror-sail",   name: "Mirror Sail",   suit: "tide",  cost: 2, value: 5,  kind: "guard",  text: "Gain 5 shield, draw 1", draw: 1 },
  { id: "lantern-mend",  name: "Lantern Mend",  suit: "bloom", cost: 2, value: 8,  kind: "mend",   text: "Heal 8 HP" },
  { id: "kelp-tonic",    name: "Kelp Tonic",    suit: "bloom", cost: 1, value: 4,  kind: "mend",   text: "Heal 4 HP, draw 1", draw: 1 },
  { id: "storm-sigil",   name: "Storm Sigil",   suit: "storm", cost: 2, value: 3,  kind: "surge",  text: "3 damage + half your shield" },
  { id: "gale-harvest",  name: "Gale Harvest",  suit: "storm", cost: 2, value: 6,  kind: "drain",  text: "6 damage, heal 3" },
  { id: "oil-flask",     name: "Oil Flask",     suit: "oil",   cost: 0, value: 2,  kind: "oil",    text: "+2 energy, draw 1", draw: 1 },
];

const DECK_RECIPE = [
  ["ember-dart", 4], ["flame-arc", 3], ["harbor-cannon", 2], ["beacon-lance", 2],
  ["tide-wall", 4], ["deep-reef", 2], ["mirror-sail", 2],
  ["lantern-mend", 2], ["kelp-tonic", 2],
  ["storm-sigil", 2], ["gale-harvest", 2], ["oil-flask", 2],
];

let uid = 0;

/** Deterministic RNG so a seed always deals the same duel (screenshots, tests). */
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildDeck(rng) {
  const deck = [];
  for (const [id, copies] of DECK_RECIPE) {
    const type = CARD_TYPES.find((c) => c.id === id);
    for (let i = 0; i < copies; i++) deck.push({ ...type, uid: ++uid });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function cardById(id) {
  const type = CARD_TYPES.find((c) => c.id === id);
  return { ...type, uid: ++uid };
}
