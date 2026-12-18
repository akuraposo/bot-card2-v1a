// Lantern Harbor rendering: one DOM tree per screen (title, table, win, loss).
// Cards are drawn big on purpose — cost gem, suit shape and value must stay
// readable when the cover screenshot is shrunk to thumbnail size.

import { SUITS } from "./cards.js";
import { MAX_HP } from "./engine.js";

const SHAPES = {
  flame: '<path d="M25 2 C27 10 36 15 37 26 a13 15 0 1 1 -26 0 C11 19 16 14 19 8 C20 13 22 15 24 16 C23 11 23 6 25 2 Z"/>',
  wave: '<path d="M4 18 q10 -12 20 0 q10 12 20 0 v10 q-10 12 -20 0 q-10 -12 -20 0 Z"/>',
  leaf: '<path d="M40 6 C22 8 10 18 9 38 C28 36 40 26 40 6 Z M12 40 C18 28 28 18 38 10" fill-rule="evenodd"/>',
  bolt: '<path d="M27 3 L10 28 h11 L18 45 L38 19 H26 Z"/>',
  drop: '<path d="M24 4 C24 4 10 22 10 31 a14 14 0 0 0 28 0 C38 22 24 4 24 4 Z"/>',
};

export function suitIcon(shape, colour, size = 44) {
  const path = SHAPES[shape].replace("<path", `<path fill="${colour}"`);
  return `<svg class="suit-icon" width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true">${path}</svg>`;
}

export function cardFace(card, { playable = true, index = -1, small = false } = {}) {
  const suit = SUITS[card.suit];
  const key = index >= 0 ? `<span class="card-key">${index + 1}</span>` : "";
  return `
  <button class="card ${small ? "card-small" : ""} ${playable ? "playable" : "unplayable"}"
    data-action="play" data-index="${index}" style="--suit:${suit.colour};--suit-dark:${suit.dark}"
    aria-label="${card.name}, cost ${card.cost}, ${card.text}" ${playable ? "" : "disabled"}>
    <span class="card-cost" title="Energy cost">${card.cost}</span>${key}
    <span class="card-art">${suitIcon(suit.shape, suit.colour, small ? 30 : 44)}</span>
    <span class="card-value">${card.value}</span>
    <span class="card-name">${card.name}</span>
    <span class="card-text">${card.text}</span>
    <span class="card-suit">${suit.label}</span>
  </button>`;
}

export function cardBack() {
  return `<div class="card-back" aria-hidden="true"><span class="back-lantern">${suitIcon("flame", "#ffb84d", 34)}</span></div>`;
}

function hpBar(side, label) {
  const pct = Math.round((side.hp / MAX_HP) * 100);
  const shield = side.shield > 0 ? `<span class="shield-chip">Shield ${side.shield}</span>` : "";
  return `
  <div class="hp-block">
    <div class="hp-line"><span class="hp-name">${label}</span>
      <span class="hp-num">HP ${side.hp}/${MAX_HP}</span>${shield}</div>
    <div class="hp-track"><div class="hp-fill ${pct <= 30 ? "low" : ""}" style="width:${pct}%"></div></div>
  </div>`;
}

function energyPips(side) {
  let pips = "";
  for (let i = 0; i < side.maxEnergy; i++)
    pips += `<span class="pip ${i < side.energy ? "on" : ""}"></span>`;
  return `<div class="energy" title="Energy"><span class="energy-label">⚡ ${side.energy}/${side.maxEnergy}</span>${pips}</div>`;
}

function lanternMeter(state) {
  const lit = state.lanternLit ? 3 : Math.min(3, state.playedThisTurn);
  let lamps = "";
  for (let i = 0; i < 3; i++) lamps += `<span class="lamp ${i < lit ? "lit" : ""}">${suitIcon("flame", i < lit ? "#ffb84d" : "#3d5a73", 26)}</span>`;
  return `<div class="lantern-meter" title="Play 3 cards in a turn for +4 bonus damage">${lamps}<span>Full Lantern = +4 dmg</span></div>`;
}

export function renderTitle(state, sampleHand) {
  return `
  <section class="screen title-screen">
    <div class="title-lanterns">${suitIcon("flame", "#ffb84d", 54)}${suitIcon("flame", "#ff8a3d", 74)}${suitIcon("flame", "#ffb84d", 54)}</div>
    <h1 class="game-title">LANTERN HARBOR</h1>
    <p class="tagline">A tactical card duel against the Keeper of the dark water.</p>
    <div class="title-cards">${sampleHand.map((c) => cardFace(c, { playable: false, small: true })).join("")}</div>
    <p class="howto">Both duelists start at <b>HP 30</b>. Spend ⚡ energy on cards: hit, shield, heal.
      Play <b>3 cards in a turn</b> to light the Full Lantern for <b>+4 bonus damage</b>.
      The Keeper telegraphs its intent — read it, counter it.</p>
    <button class="big-button" data-action="start">▶ &nbsp;Start the duel</button>
    <p class="controls">Mouse: click a card &nbsp;·&nbsp; Keys <b>1–5</b> play &nbsp;·&nbsp; <b>Space</b> end turn &nbsp;·&nbsp; <b>R</b> restart &nbsp;·&nbsp; <b>M</b> mute</p>
  </section>`;
}

export function renderTable(state) {
  const yourTurn = state.phase === "player";
  const hand = state.you.hand
    .map((c, i) => cardFace(c, { playable: yourTurn && c.cost <= state.you.energy, index: i }))
    .join("");
  const keeperHand = state.keeper.hand.map(() => cardBack()).join("");
  const lastCard = state.lastPlayed?.card;
  const last = lastCard
    ? `<div class="last-wrap"><span>${state.lastPlayed.by} played</span>
       <div class="last-chip" style="border-color:${SUITS[lastCard.suit].colour}">
       ${suitIcon(SUITS[lastCard.suit].shape, SUITS[lastCard.suit].colour, 36)}
       ${lastCard.name} <b>${lastCard.value}</b></div></div>`
    : `<div class="last-wrap"><span>Last card</span><div class="last-chip">— none yet —</div></div>`;
  return `
  <section class="screen table-screen">
    <header class="topbar">
      <span class="brand">${suitIcon("flame", "#ffb84d", 30)} LANTERN HARBOR</span>
      <span class="round-chip">Round ${state.round}</span>
      <span class="score-chip">Score ${state.score}</span>
      <button class="mini-button" data-action="mute" title="Mute (M)">♪</button>
      <button class="mini-button" data-action="restart" title="Restart (R)">↻</button>
    </header>

    <div class="keeper-row">
      <div class="keeper-panel">
        <div class="keeper-face" aria-hidden="true">🧙</div>
        ${hpBar(state.keeper, "THE KEEPER")}
        <div class="intent"><b>Intent:</b> ${state.intent.text}<small>${state.intent.detail}</small></div>
      </div>
      <div class="keeper-hand" aria-label="Keeper hand, ${state.keeper.hand.length} cards">${keeperHand}</div>
    </div>

    <div class="middle-row">
      ${last}
      <div class="log-box"><p class="log">${state.log}</p>${lanternMeter(state)}</div>
      <button class="end-turn" data-action="end" ${yourTurn ? "" : "disabled"}>
        ${yourTurn ? "END TURN ⏭" : "KEEPER PLAYS…"}</button>
    </div>

    <div class="player-row">
      <div class="player-panel">
        ${hpBar(state.you, "YOU")}
        ${energyPips(state.you)}
        <div class="deck-count">Deck ${state.you.deck.length} · Discard ${state.you.discard.length}</div>
      </div>
      <div class="hand" aria-label="Your hand">${hand}</div>
    </div>
    <footer class="hint">Click a card or press 1–5 · Space ends turn · 3 cards = Full Lantern +4 dmg</footer>
  </section>`;
}

export function renderEnd(state) {
  const won = state.phase === "won";
  return `
  <section class="screen end-screen ${won ? "won" : "lost"}">
    <div class="end-lanterns">${suitIcon("flame", won ? "#ffb84d" : "#5a6b7d", 84)}</div>
    <h1 class="end-title">${won ? "🏆 YOU WIN!" : "🌑 YOU LOSE"}</h1>
    <p class="end-line">${won
      ? "Every lantern in the harbor burns bright. The Keeper bows and rows away."
      : "The last lantern gutters out. The Keeper keeps the dark water… this time."}</p>
    <div class="end-stats">
      <div><b>${state.score}</b><span>Score</span></div>
      <div><b>${state.round}</b><span>Rounds</span></div>
      <div><b>${state.you.hp}/${MAX_HP}</b><span>Your HP</span></div>
      <div><b>${state.keeper.hp}/${MAX_HP}</b><span>Keeper HP</span></div>
      <div><b>${state.damageDealt}</b><span>Damage dealt</span></div>
    </div>
    <button class="big-button" data-action="restart">↻ &nbsp;Play again</button>
    <p class="controls">Press <b>R</b> or <b>Enter</b> to duel again</p>
  </section>`;
}

export function render(state, sampleHand) {
  if (state.phase === "title") return renderTitle(state, sampleHand);
  if (state.phase === "won" || state.phase === "lost") return renderEnd(state);
  return renderTable(state);
}
