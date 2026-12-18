// Lantern Harbor entry point: input (mouse + keyboard), turn flow with the
// Keeper playing one visible card at a time, ambient sea sparkle, and the
// seeded screenshot states (?shot=cover|title|win|loss) used for the cover.

import { cardById } from "./cards.js";
import { newDuel, playFromHand, readIntent, startTurn } from "./engine.js";
import { keeperStep } from "./ai.js";
import { render } from "./render.js";
import { sfx, toggleMute } from "./audio.js";

const app = document.getElementById("app");
const status = document.getElementById("status");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 7);

let state = newDuel(seed);
const sampleHand = [cardById("harbor-cannon"), cardById("storm-sigil"), cardById("deep-reef")];

function paint() {
  app.innerHTML = render(state, sampleHand);
  status.textContent = state.log;
}

function startDuel() {
  state = newDuel(seed + Math.floor(Math.random() * 1000));
  state.phase = "player";
  state.log = "Your move. The Keeper watches from the dark water.";
  paint();
}

function soundFor(card) {
  if (["hit", "pierce", "surge", "drain"].includes(card.kind)) sfx.hit();
  else if (card.kind === "guard") sfx.guard();
  else if (card.kind === "mend") sfx.mend();
  else sfx.play();
}

function playCard(index) {
  const card = state.you.hand[index];
  if (!card) return;
  if (!playFromHand(state, index)) { sfx.denied(); return; }
  soundFor(card);
  if (state.lanternLit && state.playedThisTurn === 3) sfx.lantern();
  if (state.phase === "won") sfx.win();
  paint();
}

function endTurn() {
  if (state.phase !== "player") return;
  state.phase = "keeper";
  state.log = "The Keeper rows closer…";
  paint();
  const step = () => {
    const note = keeperStep(state);
    if (note) {
      state.log = note;
      if (state.lastPlayed) soundFor(state.lastPlayed.card);
      paint();
      if (state.phase === "lost") { sfx.lose(); paint(); return; }
      setTimeout(step, 700);
      return;
    }
    state.round++;
    state.playedThisTurn = 0;
    state.lanternLit = false;
    startTurn(state.you);
    state.intent = readIntent(state);
    state.phase = "player";
    state.log = `Round ${state.round}. Energy refilled — your move.`;
    paint();
  };
  setTimeout(step, 550);
}

app.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button || button.disabled) return;
  const action = button.dataset.action;
  if (action === "start" || action === "restart") startDuel();
  else if (action === "play") playCard(Number(button.dataset.index));
  else if (action === "end") endTurn();
  else if (action === "mute") { button.textContent = toggleMute() ? "✕" : "♪"; }
});

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (key >= "1" && key <= "8") playCard(Number(key) - 1);
  else if (key === " " || key === "enter") {
    event.preventDefault();
    if (state.phase === "player") endTurn();
    else if (state.phase !== "keeper") startDuel();
  } else if (key === "r" && state.phase !== "keeper") startDuel();
  else if (key === "m") toggleMute();
});

// Ambient harbour: drifting lantern glints on dark water behind the table.
function paintSea() {
  const canvas = document.getElementById("sea");
  const ctx = canvas.getContext("2d");
  const resize = () => { canvas.width = innerWidth; canvas.height = innerHeight; };
  resize();
  addEventListener("resize", resize);
  const glints = Array.from({ length: 90 }, (_, i) => ({
    x: (i * 137.5) % 1, y: (i * 89.3) % 1, r: 1 + (i % 3), p: i * 0.7,
  }));
  const frame = (t) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const g of glints) {
      const twinkle = 0.25 + 0.55 * Math.abs(Math.sin(t / 900 + g.p));
      ctx.fillStyle = `rgba(255, 184, 77, ${twinkle})`;
      ctx.beginPath();
      ctx.ellipse(g.x * canvas.width, g.y * canvas.height, g.r * 3.2, g.r, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// Seeded states for screenshots: real renders of the game's own screens.
function shotState(kind) {
  state = newDuel(seed);
  if (kind === "cover" || kind === "table") {
    state.phase = "player";
    state.round = 3;
    state.score = 340;
    state.damageDealt = 22;
    state.playedThisTurn = 2;
    state.you.hp = 24; state.you.shield = 6; state.you.energy = 4; state.you.maxEnergy = 5;
    state.keeper.hp = 19; state.keeper.shield = 4;
    state.you.hand = ["harbor-cannon", "tide-wall", "lantern-mend", "storm-sigil", "oil-flask"].map(cardById);
    state.lastPlayed = { card: cardById("flame-arc"), by: "You" };
    state.intent = { icon: "flame", text: "Keeper strikes for ~7", detail: "Shield up, or race it down." };
    state.log = "Flame Arc hits for 7. One more card lights the Full Lantern!";
  } else if (kind === "win") {
    state.phase = "won"; state.round = 6; state.score = 1245; state.damageDealt = 41;
    state.you.hp = 17; state.keeper.hp = 0;
  } else if (kind === "loss") {
    state.phase = "lost"; state.round = 7; state.score = 620; state.damageDealt = 26;
    state.you.hp = 0; state.keeper.hp = 9;
  }
  paint();
}

const shot = params.get("shot");
if (shot) { document.body.classList.add("shot"); shotState(shot); } else paint();
paintSea();

// Small handle for automated playtests; not used by the game itself.
window.__lantern = { get state() { return state; }, playCard, endTurn, startDuel };
