// TIDEBOUND LEDGER — duel engine: lanes, tide, energy, rival AI, and all six modes.
'use strict';

TL.newSide = function newSide(life, deck) {
  return { life, maxLife: life, energy: 0, maxEnergy: 0, hand: [], deck: deck.slice(), discard: [],
    board: [[], [], []], fatigue: 0 };
};

TL.G = {
  screen: 'title', mode: 'quick', seed: 7, turn: 1, phase: 'play',
  player: null, enemy: null, rival: TL.RIVALS[0], tide: [0, 0, 0],
  selected: -1, log: [], floaters: [], result: null, stats: null,
  suitPair: [0, 7], collectionSuit: 0, collectionPage: 0, rivalPage: 0,
  unlocked: 1, campaignNode: 0, wave: 1, score: 0, puzzle: 0,
  draft: null, message: '', time: 0, shot: null, muted: false,
};
try { TL.G.unlocked = Math.max(1, Math.min(36, parseInt(localStorage.getItem('tidebound-unlocked') || '1', 10) || 1)); } catch (e) { /* private mode */ }

TL.log = function log(text) { TL.G.log.unshift(text); TL.G.log = TL.G.log.slice(0, 7); };
TL.floater = function floater(x, y, text, color) { TL.G.floaters.push({ x, y, text, color, born: TL.G.time }); };

TL.drawCards = function drawCards(side, n, who) {
  for (let i = 0; i < n; i++) {
    if (side.hand.length >= 8) { TL.log(who + ' hand is full — card drowns.'); continue; }
    if (!side.deck.length) {
      side.fatigue++; side.life -= side.fatigue;
      TL.log(who + ' deck is empty! Fatigue ' + side.fatigue + '.');
      continue;
    }
    side.hand.push(side.deck.pop());
  }
};

// Lane totals include tide: positive tide floods for the player, negative drains against them.
TL.lanePower = function lanePower(side, lane) {
  return side.board[lane].reduce((sum, inst) => sum + inst.power, 0);
};
TL.laneScore = function laneScore(lane) {
  const G = TL.G, tide = G.tide[lane];
  return {
    you: TL.lanePower(G.player, lane) + Math.max(0, tide),
    foe: TL.lanePower(G.enemy, lane) + Math.max(0, -tide),
  };
};

TL.startDuel = function startDuel(opts) {
  const G = TL.G;
  G.mode = opts.mode; G.rival = opts.rival; G.seed = opts.seed || (1000 + Math.floor(Math.random() * 900000));
  const rand = TL.rng(G.seed);
  const playerDeck = opts.playerDeck || TL.buildDeck(G.suitPair, G.seed);
  const enemyDeck = TL.buildDeck(opts.rival.suits, G.seed * 31 + 17);
  G.player = TL.newSide(opts.playerLife || 30, playerDeck);
  G.enemy = TL.newSide(opts.rival.life + (opts.lifeBonus || 0), enemyDeck);
  G.tide = opts.rival.trait.name === 'Floodcaller' ? [-1, -1, -1] : [0, 0, 0];
  if (opts.rival.trait.name === 'Iron Anchor') { G.enemy.life += 6; G.enemy.maxLife += 6; }
  G.turn = 1; G.phase = 'play'; G.selected = -1; G.result = null; G.log = []; G.floaters = [];
  G.stats = { played: 0, damage: 0, taken: 0, lanesWon: 0, biggest: 0 };
  TL.drawCards(G.player, 5, 'Your');
  TL.drawCards(G.enemy, 5, 'Rival');
  TL.beginTurn();
  G.screen = 'duel';
  TL.log(opts.rival.name + ' — "' + opts.rival.taunt + '"');
  TL.log('Play cards into lanes. Each play floods that lane and drains the next.');
  void rand;
};

TL.beginTurn = function beginTurn() {
  const G = TL.G;
  G.player.maxEnergy = Math.min(10, 5 + G.turn);
  G.player.energy = G.player.maxEnergy;
  G.enemy.maxEnergy = Math.min(10, G.rival.energy + G.turn - 1 + (G.rival.trait.name === 'Coin Counter' ? 1 : 0));
  G.enemy.energy = G.enemy.maxEnergy;
  G.phase = 'play'; G.selected = -1;
};

// Playing a card: pay energy, flood its lane (+1 tide your way), drain the next lane (-1).
TL.playCard = function playCard(side, handIndex, lane, isPlayer) {
  const G = TL.G, id = side.hand[handIndex], def = TL.cardDef(id);
  if (def.cost > side.energy) return false;
  side.energy -= def.cost;
  side.hand.splice(handIndex, 1);
  const inst = { id, power: def.power };
  side.board[lane].push(inst);
  const swing = isPlayer ? 1 : -1;
  G.tide[lane] = Math.max(-6, Math.min(6, G.tide[lane] + swing));
  const drained = (lane + 1) % 3;
  G.tide[drained] = Math.max(-6, Math.min(6, G.tide[drained] - swing));
  TL.applyModifier(side, def, lane, inst, isPlayer);
  if (isPlayer) { G.stats.played++; G.selected = -1; }
  TL.log((isPlayer ? 'You play ' : G.rival.name.split(' ')[0] + ' plays ') + def.name + ' (' + def.power + ') → lane ' + (lane + 1) +
    '. Lane ' + (lane + 1) + ' floods, lane ' + (drained + 1) + ' drains.');
  return true;
};

TL.applyModifier = function applyModifier(side, def, lane, inst, isPlayer) {
  const G = TL.G, foe = isPlayer ? G.enemy : G.player, swing = isPlayer ? 1 : -1;
  const flooded = swing * G.tide[lane] > 0, drained = swing * G.tide[lane] < 0;
  if (def.mod === 0 && flooded) inst.power += 2;                       // Surge
  if (def.mod === 1 && drained) inst.power += 3;                       // Anchor
  if (def.mod === 2 && foe.board[lane].length) {                       // Drain
    const target = foe.board[lane].reduce((a, b) => (b.power > a.power ? b : a));
    target.power = Math.max(0, target.power - 3);
  }
  if (def.mod === 3) side.life = Math.min(side.maxLife, side.life + 3); // Mend
  if (def.mod === 4) TL.drawCards(side, 1, isPlayer ? 'Your' : 'Rival'); // Ledger
  if (def.mod === 5) [0, 1, 2].filter(l => l !== lane)                 // Splash
    .forEach(l => side.board[l].forEach(c => { c.power += 1; }));
  if (def.mod === 6) {                                                 // Leech
    foe.life -= 2; side.life = Math.min(side.maxLife, side.life + 2);
    if (isPlayer) G.stats.damage += 2;
  }
  if (def.mod === 7) {                                                 // Storm
    const twice = !isPlayer && G.rival.trait.name === 'Stormhand' ? 2 : 1;
    G.tide[lane] = Math.max(-6, Math.min(6, G.tide[lane] + swing * 2 * twice));
  }
};

// Rival AI: greedily plays the card+lane with the best projected damage swing.
TL.aiTakeTurn = function aiTakeTurn() {
  const G = TL.G, rand = TL.rng(G.seed + G.turn * 7919);
  TL.drawCards(G.enemy, G.rival.trait.name === 'Card Sharp' ? 3 : 2, 'Rival');
  let guard = 0;
  while (guard++ < 8) {
    let best = null;
    G.enemy.hand.forEach((id, hi) => {
      const def = TL.cardDef(id);
      if (def.cost > G.enemy.energy) return;
      for (let lane = 0; lane < 3; lane++) {
        const s = TL.laneScore(lane);
        const swingValue = def.power + (s.foe <= s.you ? 3 : 0) + (G.tide[lane] > 0 ? 2 : 0) - def.cost * 0.4;
        if (!best || swingValue > best.value) best = { hi, lane, value: swingValue };
      }
    });
    if (!best) break;
    if (rand() > G.rival.skill && G.enemy.hand.length > 1) best.hi = Math.floor(rand() * G.enemy.hand.length);
    if (!TL.playCard(G.enemy, best.hi, best.lane, false)) break;
  }
};

// End of round: every lane pays its margin in damage, boards wash away, tide ebbs.
TL.resolveRound = function resolveRound() {
  const G = TL.G;
  for (let lane = 0; lane < 3; lane++) {
    const s = TL.laneScore(lane), margin = Math.max(-9, Math.min(9, s.you - s.foe)); // a lane pays at most 9
    if (margin > 0) {
      G.enemy.life -= margin; G.stats.damage += margin; G.stats.lanesWon++;
      G.stats.biggest = Math.max(G.stats.biggest, margin);
      TL.log('Lane ' + (lane + 1) + ': ' + s.you + ' vs ' + s.foe + ' — rival takes ' + margin + '.');
      TL.floater(300 + lane * 300, 250, '-' + margin, '#ffd97a');
    } else if (margin < 0) {
      G.player.life += margin; G.stats.taken -= margin;
      TL.log('Lane ' + (lane + 1) + ': ' + s.you + ' vs ' + s.foe + ' — you take ' + (-margin) + '.');
      TL.floater(300 + lane * 300, 430, String(margin), '#ff8fa3');
    } else TL.log('Lane ' + (lane + 1) + ' ties at ' + s.you + '. Nobody drowns.');
    G.player.discard.push(...G.player.board[lane].map(c => c.id));
    G.enemy.discard.push(...G.enemy.board[lane].map(c => c.id));
    G.player.board[lane] = []; G.enemy.board[lane] = [];
    G.tide[lane] -= Math.sign(G.tide[lane]); // tide ebbs toward calm
  }
  if (G.rival.trait.name === 'Bell Ringer') G.enemy.life = Math.min(G.enemy.maxLife, G.enemy.life + 1);
  TL.checkEnd();
};

TL.checkEnd = function checkEnd() {
  const G = TL.G;
  if (G.enemy.life <= 0 && G.player.life > 0) return TL.finishDuel(true);
  if (G.player.life <= 0) return TL.finishDuel(false);
  if (G.mode === 'puzzle') return TL.finishDuel(false); // one turn only
  G.turn++;
  TL.drawCards(G.player, 2, 'Your');
  TL.beginTurn();
  TL.log('— Round ' + G.turn + ': energy refills, draw 2. —');
};

TL.finishDuel = function finishDuel(won) {
  const G = TL.G;
  G.phase = 'over';
  G.result = { won, rival: G.rival, mode: G.mode, turns: G.turn, stats: G.stats, wave: G.wave };
  if (won && G.mode === 'campaign' && G.campaignNode + 1 >= G.unlocked && G.unlocked < 36) {
    G.unlocked = G.campaignNode + 2;
    try { localStorage.setItem('tidebound-unlocked', String(G.unlocked)); } catch (e) { /* ignore */ }
  }
  if (won && G.mode === 'endless') G.score += 100 * G.wave + G.player.life * 5;
  G.screen = won ? 'win' : 'loss';
};

TL.endPlayerTurn = function endPlayerTurn() {
  const G = TL.G;
  if (G.phase !== 'play') return;
  G.phase = 'ai'; G.selected = -1;
  if (G.mode !== 'puzzle') TL.aiTakeTurn();
  TL.resolveRound();
};

// ---- Mode launchers -------------------------------------------------------
TL.startCampaign = function startCampaign(node) {
  TL.G.campaignNode = node;
  TL.startDuel({ mode: 'campaign', rival: TL.RIVALS[node], seed: 5000 + node * 131 });
};
TL.startQuick = function startQuick() {
  const rival = TL.RIVALS[Math.floor(Math.random() * 48)];
  TL.startDuel({ mode: 'quick', rival });
};
TL.startEndless = function startEndless(wave) {
  const G = TL.G; G.wave = wave || 1; if (!wave) G.score = 0;
  const rival = TL.RIVALS[(G.wave * 7) % 48];
  TL.startDuel({ mode: 'endless', rival, lifeBonus: (G.wave - 1) * 6, seed: 9000 + G.wave * 57 });
};
TL.startPuzzle = function startPuzzle(index) {
  const G = TL.G, puzzle = TL.PUZZLES[index], rand = TL.rng(31337 + index * 101);
  G.puzzle = index;
  const rival = TL.RIVALS[(index * 4) % 48];
  TL.startDuel({ mode: 'puzzle', rival, seed: 31337 + index * 101, playerLife: 12 });
  G.enemy.life = G.enemy.maxLife = puzzle.enemyLife;
  G.player.energy = G.player.maxEnergy = puzzle.energy;
  G.player.hand = TL.shuffled(TL.ALL_CARDS.filter(c => c.cost >= 2 && c.cost <= 5).map(c => c.id), rand).slice(0, 6);
  // Preset enemy boards the player must out-flood this single round.
  for (let lane = 0; lane < 3; lane++) {
    const n = 1 + ((index + lane) % 2);
    for (let i = 0; i < n; i++) {
      const id = TL.ALL_CARDS[Math.floor(rand() * 768)].id;
      G.enemy.board[lane].push({ id, power: 3 + Math.floor(rand() * 4) + Math.floor(index / 4) });
    }
  }
  G.tide = [1, -1, 0];
  TL.log('PUZZLE: ' + puzzle.name + ' — deal ' + puzzle.enemyLife + ' damage THIS round.');
  TL.log('Hint: ' + puzzle.hint);
};
TL.startDraft = function startDraft() {
  const G = TL.G, rand = TL.rng(Date.now() % 100000);
  G.draft = { round: 0, picks: [], offer: [], rand };
  TL.nextDraftOffer();
  G.screen = 'draft';
};
TL.nextDraftOffer = function nextDraftOffer() {
  const G = TL.G;
  G.draft.offer = [0, 1, 2].map(() => Math.floor(G.draft.rand() * 768));
};
TL.pickDraft = function pickDraft(id) {
  const G = TL.G;
  G.draft.picks.push(id); G.draft.round++;
  if (G.draft.round >= 10) {
    const deck = TL.shuffled(G.draft.picks.flatMap(p => [p, p, p]), TL.rng(4242));
    TL.startDuel({ mode: 'draft', rival: TL.RIVALS[Math.floor(Math.random() * 48)], playerDeck: deck });
  } else TL.nextDraftOffer();
};
