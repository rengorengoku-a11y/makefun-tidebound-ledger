// TIDEBOUND LEDGER — boot, mouse/keyboard input, and deterministic screenshot states (?shot=…&seed=…).
'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return { x: (event.clientX - rect.left) * 1280 / rect.width, y: (event.clientY - rect.top) * 720 / rect.height };
}
canvas.addEventListener('mousemove', event => { TL.UI.mouse = canvasPoint(event); });
canvas.addEventListener('click', event => {
  const p = canvasPoint(event);
  // Later-registered buttons sit on top (hand cards over lanes, nodes over panels).
  for (let i = TL.UI.buttons.length - 1; i >= 0; i--) {
    const b = TL.UI.buttons[i];
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { b.action(); return; }
  }
});
window.addEventListener('keydown', event => {
  const G = TL.G, key = event.key.toLowerCase();
  if (key === 'escape') { G.screen = 'title'; return; }
  if (G.screen === 'win' || G.screen === 'loss') {
    if (key === 'enter' || key === ' ') TL.rematch();
    return;
  }
  if (G.screen !== 'duel') {
    if (key === 'c') G.screen = 'campaign';
    if (key === 'q') TL.startQuick();
    if (key === 'd') TL.startDraft();
    if (key === 'e') TL.startEndless(0);
    if (key === 'p') G.screen = 'puzzles';
    if (key === 'l') G.screen = 'collection';
    return;
  }
  if (/^[1-8]$/.test(key)) {
    const index = Number(key) - 1;
    if (index < G.player.hand.length) G.selected = G.selected === index ? -1 : index;
  }
  if (key === 'q') TL.tryPlaySelected(0);
  if (key === 'w') TL.tryPlaySelected(1);
  if (key === 'e') TL.tryPlaySelected(2);
  if (key === 'enter' || key === ' ') { event.preventDefault(); TL.endPlayerTurn(); }
});

// A rich, fixed mid-duel table used by the cover screenshots: real engine state, real renders.
function stageDuelShot() {
  const G = TL.G;
  G.suitPair = [0, 7]; G.unlocked = Math.max(G.unlocked, 21);
  TL.startDuel({ mode: 'campaign', rival: TL.RIVALS[20], seed: 20261218 });
  G.campaignNode = 20; G.turn = 4;
  // Fixed readable hands (id = modifier*96 + rank*8 + suit), committed through the
  // real playCard path so tide, modifiers and the log all behave as in a live duel.
  const id = (mod, rank, suit) => mod * 96 + rank * 8 + suit;
  G.enemy.hand = [id(0, 5, 4), id(5, 4, 1), id(2, 6, 4), id(7, 3, 1), id(1, 7, 4), id(4, 2, 1), id(6, 5, 4)];
  G.player.hand = [id(0, 6, 0), id(5, 3, 7), id(1, 5, 0), id(7, 4, 7), id(4, 7, 0), id(2, 2, 7), id(6, 3, 0), id(3, 8, 7)];
  G.player.energy = G.enemy.energy = 24; // staging only; display energy is reset below
  TL.playCard(G.enemy, 0, 0, false); TL.playCard(G.enemy, 0, 1, false);
  TL.playCard(G.enemy, 0, 2, false); TL.playCard(G.enemy, 0, 1, false);
  TL.playCard(G.player, 0, 0, true); TL.playCard(G.player, 0, 1, true);
  TL.playCard(G.player, 0, 2, true); TL.playCard(G.player, 0, 0, true);
  TL.playCard(G.player, 0, 2, true);
  TL.drawCards(G.player, 4, 'Your'); TL.drawCards(G.enemy, 3, 'Rival');
  G.tide = [2, -1, 1]; // a reachable mid-round state: port flooded, mid drained
  G.player.life = 24; G.enemy.life = 19;
  G.player.maxEnergy = 7; G.player.energy = 4;
  G.enemy.maxEnergy = 8; G.enemy.energy = 3;
  G.selected = 1;
  G.log = ['Careful: playing STARBOARD drains PORT against you.',
    'PORT is flooded +2 — tide itself is dealing damage there.',
    'You play Ledger Harbour Guards (9) → STARBOARD. It floods, PORT drains.',
    'Alma plays Storm Ferrymen (5) → MID. MID floods for her, STARBOARD drains.',
    '— Round 4: energy refills, draw 2. —',
    'Alma of the Ninth Bell — "I have drowned better captains."'];
}
function applyShot(name) {
  const G = TL.G;
  G.shot = name; G.time = 4200; // fixed lantern/wave phase for stable screenshots
  if (name === 'title') { G.unlocked = Math.max(G.unlocked, 21); G.screen = 'title'; }
  if (name === 'duel') stageDuelShot();
  if (name === 'collection') { G.screen = 'collection'; G.collectionSuit = 7; G.collectionPage = 1; G.rivalPage = 2; }
  if (name === 'win' || name === 'loss') {
    stageDuelShot();
    G.stats = { played: 17, damage: 31, taken: 12, lanesWon: 9, biggest: 11 };
    if (name === 'win') { G.enemy.life = 0; G.player.life = 18; }
    else { G.player.life = 0; G.enemy.life = 9; }
    TL.finishDuel(name === 'win');
  }
  if (name === 'draft') { TL.startDraft(); }
  if (name === 'campaign') { G.unlocked = Math.max(G.unlocked, 21); G.screen = 'campaign'; }
}

const params = new URLSearchParams(location.search);
if (params.get('shot')) applyShot(params.get('shot'));

function frame(now) {
  if (!TL.G.shot) TL.G.time = now;
  TL.render(ctx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Headless self-test hook: the full catalogue and engine, assertable without a browser UI.
window.__TL = TL;
