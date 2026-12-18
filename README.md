# TIDEBOUND LEDGER — every card you play floods one lane and drains another, so winning a lane can drown your own hand: 768 unique cards, 48 rival captains, 36 campaign duels, 6 modes

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/rengorengoku-a11y/makefun-tidebound-ledger/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/rengorengoku-a11y/makefun-tidebound-ledger/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A complete browser card game in one brass-and-deepwater ledger theme. No build step, no
network, no external dependencies — open `game/index.html` in desktop Chrome and play.

## The mechanic

Three lanes (Port, Mid, Starboard), each with a tide meter from −6 to +6. Playing a card
**floods its lane** (+1 tide for you) and **drains the next lane** (−1). Tide counts as
power, so every play helps one lane and hurts another. End your turn and the rival captain
plays (their hand is face up — the ledger is open), then every lane pays its margin in
damage to the losing captain (capped at 9 per lane), boards wash away, and tide ebbs by 1.
First captain to 0 life drowns. Energy refills and grows each round; you draw 2.

## True counts (all verified in code)

- **768 unique cards** = 8 suits (Lanterns, Anchors, Compasses, Bells, Keys, Sails, Coins,
  Waves) × 12 ranks × 8 tide-modifiers (Surge, Anchor, Drain, Mend, Ledger, Splash, Leech,
  Storm), each generated with its own cost, power, suit, rarity and rules text
  (`game/src/cards.js`, `TL.ALL_CARDS`).
- **48 named rival captains**, each with two suits, a life total, a trait (Floodcaller,
  Iron Anchor, Card Sharp, Stormhand, Coin Counter, Bell Ringer) and a taunt.
- **36 campaign duels** across **6 harbours**, unlocked node by node (progress saved).
- **6 modes**: Campaign, Quick Duel, Draft (pick 10, each enters your deck 3× = 30 cards),
  Endless Tide (escalating waves + score), Puzzle Duels (**12** one-turn puzzles), and
  Collection/Deckbuilder (browse all 768, pick your 2 deck suits, cost curve, rival roster).
- 3 lanes with tide meters, both hands visible, life totals, energy pips, deck/discard
  counts, a ledger log, title → duel → win/loss → rematch/next loop.

## How to play

- Mouse: click a hand card, then click a lane. **END TURN** when done.
- Keyboard: `1`–`8` select a card, `Q`/`W`/`E` play it to Port/Mid/Starboard,
  `Enter` ends the turn, `Esc` returns to title. On the title screen: `C` campaign,
  `Q` quick duel, `D` draft, `E` endless, `P` puzzles, `L` collection.

## Run / hand in

```sh
node serve.ts                      # serves game/ at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # copies game/ + screenshots/, writes dossier.json
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to
`$MAKEFUN_OUTPUT_DIR` (default `/output`) and writes `dossier.json` with the kit's
`buildDossier` from `vendor/makefun-game.ts` (kit copy, unchanged). Deterministic:
two runs produce byte-identical output. Screenshots are real renders of the game's own
code at 1280×720 via `?shot=title|duel|collection|win` (see `shots.json`); the loss
screen renders the same way with `?shot=loss`.

## Requirement map

| Requirement | Where |
|---|---|
| Title screen with counts + campaign | `game/src/render.js` `renderTitle` |
| Table: both hands, readable values/suits/costs, life totals | `renderDuel`, `renderLane`, `drawCard` |
| Win and loss screens | `renderEnd(ctx, won)`, reachable via `finishDuel` |
| Keyboard + mouse, complete loop | `game/src/main.js` input handlers |
| 768 cards / 48 rivals / 36 duels / 12 puzzles | `game/src/cards.js` |
| Lanes, tide, energy, AI, all 6 modes | `game/src/engine.js` |
| No network references | only relative `src/*.js` in `game/index.html` |
| Hand-in + dossier | `main.ts` + `vendor/makefun-game.ts` |

## Verification

- Headless engine tests: 768 unique cards, 48 rivals, full campaign duel to a win/loss
  screen, puzzle/draft/endless/quick launches, flood+drain tide assertion, and a greedy-bot
  balance probe (4/7 wins across campaign tiers).
- Screenshots rendered headlessly from the real game at 1280×720 and visually checked for
  density/readability; each ≤ 256 KiB.
- `main.ts` run twice to clean directories: byte-identical outputs, dossier ≤ 1.5 MiB.

MIT licensed — see `LICENSE`.
