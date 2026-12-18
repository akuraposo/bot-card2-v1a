# Lantern Harbor

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/akuraposo/bot-card2-v1a/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/akuraposo/bot-card2-v1a/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A tactical card duel on dark water, built for the
[make.fun best card game bounty](https://make.fun/bounty/best-card-game-20261218-0000).

You and the Keeper start at 30 HP with a hand of five cards. Spend energy on
Ember hits, Tide shields, Bloom heals, Storm combos and Oil tempo cards.
Energy grows each round, shield halves at the start of your turn, and playing
three cards in one turn lights the **Full Lantern** for +4 bonus damage. The
Keeper telegraphs its intent, so every turn is a decision: shield up, race it
down, or set up a shield-fed Storm Sigil.

## Play

Static files, no build step, no network:

```sh
cd game && python3 -m http.server 8080   # then open http://localhost:8080
```

Mouse: click a card, click END TURN. Keyboard: `1`–`5` play a card, `Space`
ends the turn, `R` restarts, `M` mutes the synth sound effects.

## Layout

- `game/index.html` — the page; everything it loads lives under `game/`
- `game/src/cards.js` — card catalogue, suits, seeded deck building
- `game/src/engine.js` — duel state and rules (energy, shield, Full Lantern)
- `game/src/ai.js` — the Keeper's readable, counterable choices
- `game/src/render.js` — title, table, win and loss screens; big readable cards
- `game/src/audio.js` — WebAudio synth effects, no audio files
- `game/src/main.js` — input, turn flow, ambient harbour
- `main.ts` — hands the game in: copies `game/` + `screenshots/` and writes the dossier
- `screenshots/` — real browser renders of the game (cover first)

MIT licensed.
