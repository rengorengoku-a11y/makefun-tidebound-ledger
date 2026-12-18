// TIDEBOUND LEDGER — canvas renderer: one brass-and-deepwater ledger theme, readable at thumbnail size.
'use strict';

TL.UI = { buttons: [], mouse: { x: -99, y: -99 } };
TL.LANE_NAMES = ['PORT', 'MID', 'STARBOARD'];
const INK = '#f4ead2', GOLD = '#f2b544', TEAL = '#7fd4c1', RED = '#ff8fa3', DIM = '#9db8b4';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function txt(ctx, s, x, y, size, color, align, weight) {
  ctx.fillStyle = color || INK; ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
  ctx.font = (weight || '600') + ' ' + size + 'px Georgia, "Times New Roman", serif';
  ctx.fillText(String(s), x, y);
}
function wrap(ctx, s, x, y, maxW, size, color, lineH, align) {
  ctx.font = '600 ' + size + 'px Georgia, serif';
  const words = String(s).split(' '); let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + ' ' + word).width > maxW && line) { txt(ctx, line, x, yy, size, color, align); line = word; yy += lineH; }
    else line = line ? line + ' ' + word : word;
  }
  if (line) txt(ctx, line, x, yy, size, color, align);
  return yy;
}
function panel(ctx, x, y, w, h, fill) {
  rr(ctx, x, y, w, h, 14); ctx.fillStyle = fill || 'rgba(8,38,44,0.88)'; ctx.fill();
  ctx.strokeStyle = 'rgba(242,181,68,0.55)'; ctx.lineWidth = 2; ctx.stroke();
}
function button(ctx, x, y, w, h, label, action, opts) {
  const o = opts || {}, hover = TL.UI.mouse.x >= x && TL.UI.mouse.x <= x + w && TL.UI.mouse.y >= y && TL.UI.mouse.y <= y + h;
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = o.disabled ? 'rgba(40,60,62,0.8)' : hover ? '#c98a1e' : (o.fill || '#14524a'); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = hover ? 3 : 2; ctx.stroke();
  txt(ctx, label, x + w / 2, y + h / 2, o.size || 20, o.disabled ? DIM : '#fff7e0', 'center', '800');
  if (!o.disabled) TL.UI.buttons.push({ x, y, w, h, action });
  return hover;
}

TL.drawBackground = function drawBackground(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, '#06222e'); grad.addColorStop(0.55, '#0a3a42'); grad.addColorStop(1, '#04161d');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 1280, 720);
  // Ledger ruled lines + drifting tide curves.
  ctx.strokeStyle = 'rgba(244,234,210,0.05)'; ctx.lineWidth = 1;
  for (let y = 40; y < 720; y += 36) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1280, y); ctx.stroke(); }
  for (let band = 0; band < 5; band++) {
    ctx.beginPath(); ctx.strokeStyle = 'rgba(110,231,224,' + (0.10 + band * 0.03) + ')'; ctx.lineWidth = 3;
    for (let x = 0; x <= 1280; x += 16) {
      const y = 620 + band * 22 + Math.sin(x / 90 + band * 1.7 + TL.G.time / 900) * 9;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Lantern dots along the harbour edge.
  for (let i = 0; i < 26; i++) {
    const x = 30 + i * 49, y = 18 + ((i * 37) % 14);
    ctx.fillStyle = 'rgba(242,181,68,' + (0.35 + 0.3 * Math.sin(TL.G.time / 500 + i)) + ')';
    ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill();
  }
};

// One card face. Big hand cards show full text; board/mini cards keep cost, power, suit huge.
TL.drawCard = function drawCard(ctx, x, y, w, h, def, opts) {
  const o = opts || {};
  ctx.save();
  if (o.dim) ctx.globalAlpha = 0.45;
  if (o.lift) y -= o.lift;
  rr(ctx, x + 3, y + 5, w, h, 12); ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fill();
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#fdf3d8'); grad.addColorStop(1, '#e8d5a8');
  rr(ctx, x, y, w, h, 12); ctx.fillStyle = grad; ctx.fill();
  ctx.strokeStyle = o.selected ? '#ffdf6b' : def.dark; ctx.lineWidth = o.selected ? 5 : 3; ctx.stroke();
  rr(ctx, x + 4, y + 4, w - 8, h * 0.30, 9); ctx.fillStyle = def.color; ctx.fill();
  txt(ctx, def.glyph, x + w / 2, y + h * 0.46, h * 0.34, def.dark + '55', 'center', '800');
  // Cost orb + power blade.
  ctx.beginPath(); ctx.arc(x + w * 0.16, y + h * 0.15, w * 0.13, 0, 7);
  ctx.fillStyle = '#0a3a42'; ctx.fill(); ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
  txt(ctx, def.cost, x + w * 0.16, y + h * 0.155, w * 0.17, '#ffd97a', 'center', '900');
  ctx.beginPath(); ctx.arc(x + w * 0.84, y + h * 0.15, w * 0.13, 0, 7);
  ctx.fillStyle = '#7a1f2b'; ctx.fill(); ctx.strokeStyle = '#ffb3c8'; ctx.stroke();
  txt(ctx, o.power != null ? o.power : def.power, x + w * 0.84, y + h * 0.155, w * 0.17, '#ffe3ea', 'center', '900');
  if (w >= 100) {
    wrap(ctx, def.name, x + w / 2, y + h * 0.385, w - 14, Math.max(12, w * 0.098), '#21323a', w * 0.11, 'center');
    txt(ctx, def.glyph + ' ' + def.suitName.toUpperCase() + ' · ' + def.rarity, x + w / 2, y + h * 0.60, Math.max(10, w * 0.075), def.dark, 'center', '800');
    rr(ctx, x + 8, y + h * 0.66, w - 16, h * 0.11, 6); ctx.fillStyle = def.dark; ctx.fill();
    txt(ctx, def.tag, x + w / 2, y + h * 0.715, Math.max(11, w * 0.082), '#fff7e0', 'center', '900');
    wrap(ctx, def.text, x + w / 2, y + h * 0.83, w - 16, Math.max(10, w * 0.072), '#43565e', w * 0.09, 'center');
  } else {
    txt(ctx, def.glyph, x + w / 2, y + h * 0.52, w * 0.42, def.dark, 'center', '900');
    txt(ctx, def.modName.toUpperCase(), x + w / 2, y + h * 0.80, Math.max(9, w * 0.15), '#21323a', 'center', '900');
    txt(ctx, def.suitName.slice(0, 4).toUpperCase(), x + w / 2, y + h * 0.92, Math.max(8, w * 0.13), def.dark, 'center', '800');
  }
  ctx.restore();
};

TL.lifeBar = function lifeBar(ctx, x, y, w, life, max, color) {
  rr(ctx, x, y, w, 22, 8); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill();
  const frac = Math.max(0, Math.min(1, life / max));
  if (frac > 0) { rr(ctx, x + 2, y + 2, (w - 4) * frac, 18, 6); ctx.fillStyle = color; ctx.fill(); }
  txt(ctx, '♥ ' + life + ' / ' + max, x + w / 2, y + 11, 16, '#ffffff', 'center', '900');
};
TL.energyPips = function energyPips(ctx, x, y, energy, max) {
  for (let i = 0; i < max; i++) {
    ctx.beginPath(); ctx.arc(x + i * 24, y, 9, 0, 7);
    ctx.fillStyle = i < energy ? '#ffd97a' : 'rgba(255,255,255,0.15)'; ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5; ctx.stroke();
  }
  txt(ctx, 'ENERGY ' + energy + '/' + max, x + max * 24 + 8, y, 16, '#ffd97a', 'left', '900');
};

// ---- Title ----------------------------------------------------------------
TL.renderTitle = function renderTitle(ctx) {
  const G = TL.G;
  txt(ctx, '⚓  TIDEBOUND LEDGER  ⚓', 640, 58, 62, GOLD, 'center', '900');
  txt(ctx, 'Every card you play floods one lane and drains another — winning a lane can drown your own hand.', 640, 102, 21, INK, 'center', '700');
  const counts = ['768 UNIQUE CARDS', '8 SUITS', '48 RIVAL CAPTAINS', '36 CAMPAIGN DUELS', '6 HARBOURS', '6 MODES'];
  counts.forEach((c, i) => {
    const x = 40 + i * 202;
    panel(ctx, x, 122, 190, 40, 'rgba(20,82,74,0.92)');
    txt(ctx, c, x + 95, 142, 17, '#ffd97a', 'center', '900');
  });
  // Mode menu (left).
  const modes = [
    ['⚔  CAMPAIGN', '36 duels · 6 harbours', () => { G.screen = 'campaign'; }],
    ['✦  QUICK DUEL', 'Random rival captain', () => TL.startQuick()],
    ['✎  DRAFT', 'Pick 10, build a deck', () => TL.startDraft()],
    ['≈  ENDLESS TIDE', 'Waves until you sink', () => TL.startEndless(0)],
    ['♪  PUZZLE DUELS', '12 one-turn puzzles', () => { G.screen = 'puzzles'; }],
    ['●  COLLECTION', '768 cards · deckbuilder', () => { G.screen = 'collection'; }],
  ];
  modes.forEach((m, i) => {
    const y = 182 + i * 72;
    button(ctx, 40, y, 330, 60, '', m[2], { fill: i === 0 ? '#7a5210' : '#14524a' });
    txt(ctx, m[0], 62, y + 20, 24, '#fff7e0', 'left', '900');
    txt(ctx, m[1], 62, y + 44, 16, TEAL, 'left', '700');
  });
  // Campaign harbours (centre).
  panel(ctx, 396, 182, 470, 424);
  txt(ctx, 'CAMPAIGN — SIX HARBOURS', 631, 208, 22, GOLD, 'center', '900');
  TL.HARBOURS.forEach((harbour, hi) => {
    const y = 244 + hi * 58;
    txt(ctx, harbour.name, 420, y, 20, harbour.color, 'left', '900');
    txt(ctx, harbour.sub, 420, y + 20, 13, DIM, 'left', '600');
    for (let n = 0; n < 6; n++) {
      const node = hi * 6 + n, x = 640 + n * 36, unlocked = node < G.unlocked;
      ctx.beginPath(); ctx.arc(x, y + 4, 15, 0, 7);
      ctx.fillStyle = unlocked ? harbour.color : 'rgba(255,255,255,0.12)'; ctx.fill();
      ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
      txt(ctx, unlocked ? node + 1 : '🔒'.slice(0, 1) === '🔒' ? '×' : '×', x, y + 5, 15, unlocked ? '#21323a' : DIM, 'center', '900');
      if (unlocked) TL.UI.buttons.push({ x: x - 16, y: y - 12, w: 32, h: 32, action: () => TL.startCampaign(node) });
    }
  });
  txt(ctx, 'Progress: ' + Math.min(36, G.unlocked - 1) + ' / 36 duels cleared — click a numbered node to sail.', 631, 586, 15, TEAL, 'center', '700');
  // How to play + fanned sample cards (right).
  panel(ctx, 892, 182, 348, 250);
  txt(ctx, 'HOW THE TIDE WORKS', 1066, 208, 20, GOLD, 'center', '900');
  const rules = ['1. Play a card into a lane: that lane FLOODS (+1 tide for you).',
    '2. The next lane DRAINS (−1) — your own flood can sink you.',
    '3. End turn: rival plays, then each lane pays its margin in damage.',
    '4. Tide counts as power. Boards wash away; tide ebbs by 1.',
    'Keys 1–8 pick a card · Q/W/E choose lane · Enter ends turn.'];
  rules.forEach((r, i) => wrap(ctx, r, 912, 240 + i * 38, 308, 15, INK, 18));
  [TL.ALL_CARDS[700], TL.ALL_CARDS[311], TL.ALL_CARDS[95]].forEach((def, i) => {
    ctx.save(); ctx.translate(952 + i * 108, 522); ctx.rotate((i - 1) * 0.10);
    TL.drawCard(ctx, -52, -78, 104, 156, def, {}); ctx.restore();
  });
  // Suit legend strip.
  TL.SUITS.forEach((s, i) => {
    const x = 40 + i * 152;
    txt(ctx, s.glyph + ' ' + s.name.toUpperCase(), x + 70, 648, 16, s.color, 'center', '900');
    txt(ctx, s.motto, x + 70, 672, 11, DIM, 'center', '600');
  });
  txt(ctx, 'Your deck suits: ' + G.suitPair.map(s => TL.SUITS[s].name).join(' + ') + '  (change in Collection)', 640, 700, 15, TEAL, 'center', '700');
};

// ---- Campaign map ---------------------------------------------------------
TL.renderCampaign = function renderCampaign(ctx) {
  const G = TL.G;
  txt(ctx, 'CAMPAIGN — 36 DUELS, 6 HARBOURS, 48 CAPTAINS', 640, 48, 38, GOLD, 'center', '900');
  TL.HARBOURS.forEach((harbour, hi) => {
    const y = 92 + hi * 94;
    panel(ctx, 40, y, 1200, 84);
    txt(ctx, harbour.name.toUpperCase(), 64, y + 28, 24, harbour.color, 'left', '900');
    txt(ctx, harbour.sub, 64, y + 56, 15, DIM, 'left', '600');
    for (let n = 0; n < 6; n++) {
      const node = hi * 6 + n, rival = TL.RIVALS[node], x = 330 + n * 152, unlocked = node < G.unlocked;
      button(ctx, x, y + 10, 140, 64, '', () => TL.startCampaign(node),
        { disabled: !unlocked, fill: unlocked ? '#14524a' : undefined });
      txt(ctx, 'DUEL ' + (node + 1), x + 70, y + 26, 15, GOLD, 'center', '900');
      txt(ctx, unlocked ? rival.name.split(' ')[0] + ' ♥' + rival.life : 'LOCKED', x + 70, y + 48, 16, unlocked ? INK : DIM, 'center', '800');
      txt(ctx, unlocked ? rival.trait.name : 'win duel ' + node, x + 70, y + 66, 12, TEAL, 'center', '700');
    }
  });
  button(ctx, 40, 662, 200, 44, '← TITLE', () => { G.screen = 'title'; });
  txt(ctx, 'Every captain has two suits, a trait, and a grudge. Beat one to unlock the next node.', 640, 684, 17, TEAL, 'center', '700');
};

// ---- Duel table -----------------------------------------------------------
TL.renderDuel = function renderDuel(ctx) {
  const G = TL.G, P = G.player, E = G.enemy;
  // Rival bar.
  panel(ctx, 16, 12, 1248, 56);
  txt(ctx, '⚔ ' + G.rival.name.toUpperCase(), 36, 32, 24, RED, 'left', '900');
  txt(ctx, G.rival.trait.name + ' · ' + G.rival.trait.text, 36, 54, 13, DIM, 'left', '600');
  TL.lifeBar(ctx, 560, 22, 240, E.life, E.maxLife, '#c0394b');
  txt(ctx, 'DECK ' + E.deck.length + ' · DISCARD ' + E.discard.length, 824, 40, 16, DIM, 'left', '800');
  txt(ctx, G.mode.toUpperCase() + (G.mode === 'endless' ? ' WAVE ' + G.wave + ' · SCORE ' + G.score : '') +
    (G.mode === 'campaign' ? ' DUEL ' + (G.campaignNode + 1) + '/36' : '') + ' · ROUND ' + G.turn, 1130, 32, 17, GOLD, 'center', '900');
  button(ctx, 1160, 74, 104, 36, 'MENU', () => { G.screen = 'title'; }, { size: 16 });
  // Rival hand, face up: the ledger is open.
  txt(ctx, 'RIVAL HAND (face up)', 36, 86, 14, RED, 'left', '900');
  E.hand.forEach((id, i) => TL.drawCard(ctx, 36 + i * 92, 98, 84, 104, TL.cardDef(id), {}));
  if (!E.hand.length) txt(ctx, '— empty hand —', 36, 140, 16, DIM, 'left', '700');
  txt(ctx, '"' + G.rival.taunt + '"', 800, 130, 17, DIM, 'left', '700');
  txt(ctx, 'Suits: ' + G.rival.suits.map(s => TL.SUITS[s].glyph + ' ' + TL.SUITS[s].name).join('  '), 800, 156, 15, TEAL, 'left', '700');
  // Three lanes + log.
  for (let lane = 0; lane < 3; lane++) TL.renderLane(ctx, lane, 16 + lane * 308, 216, 296, 262);
  panel(ctx, 940, 216, 324, 262);
  txt(ctx, 'LEDGER LOG', 1102, 238, 18, GOLD, 'center', '900');
  G.log.forEach((line, i) => wrap(ctx, line, 956, 266 + i * 30, 292, 13, i === 0 ? INK : DIM, 15));
  // Player bar.
  panel(ctx, 16, 488, 1248, 52);
  txt(ctx, 'YOU — CAPTAIN OF THE LEDGER', 36, 514, 20, TEAL, 'left', '900');
  TL.lifeBar(ctx, 380, 502, 220, P.life, P.maxLife, '#1e9e7a');
  TL.energyPips(ctx, 640, 514, P.energy, P.maxEnergy);
  txt(ctx, 'DECK ' + P.deck.length + ' · DISCARD ' + P.discard.length, 940, 514, 15, DIM, 'left', '800');
  button(ctx, 1080, 494, 168, 40, G.phase === 'play' ? 'END TURN ⏎' : 'RESOLVING…',
    () => TL.endPlayerTurn(), { size: 19, fill: '#7a5210', disabled: G.phase !== 'play' });
  // Player hand.
  const n = P.hand.length, cardW = n > 6 ? 134 : 148, spacing = n > 1 ? Math.min(cardW + 10, 1080 / n) : cardW + 10, startX = 640 - (spacing * (n - 1) + cardW) / 2;
  P.hand.forEach((id, i) => {
    const def = TL.cardDef(id), x = startX + i * spacing, y = 558;
    TL.drawCard(ctx, x, y, cardW, 150, def, { selected: G.selected === i, dim: def.cost > P.energy, lift: G.selected === i ? 16 : 0 });
    ctx.beginPath(); ctx.arc(x + cardW / 2, y + 138 - (G.selected === i ? 16 : 0), 10, 0, 7); ctx.fillStyle = '#0a3a42'; ctx.fill();
    txt(ctx, String(i + 1), x + cardW / 2, y + 138 - (G.selected === i ? 16 : 0), 13, GOLD, 'center', '900');
    TL.UI.buttons.push({ x, y: y - 16, w: cardW, h: 166, action: () => { G.selected = G.selected === i ? -1 : i; } });
  });
  if (G.selected >= 0) txt(ctx, 'Click a lane (Q/W/E): floods it, drains the next.', 640, 546, 15, '#ffd97a', 'center', '800');
  G.floaters = G.floaters.filter(f => G.time - f.born < 1600);
  G.floaters.forEach(f => txt(ctx, f.text, f.x, f.y - (G.time - f.born) / 22, 40, f.color, 'center', '900'));
};

TL.renderLane = function renderLane(ctx, lane, x, y, w, h) {
  const G = TL.G, s = TL.laneScore(lane), tide = G.tide[lane];
  panel(ctx, x, y, w, h, lane === 1 ? 'rgba(10,52,66,0.94)' : 'rgba(8,38,44,0.88)');
  // Water level: flood rises toward the rival, drain sinks toward you.
  const waterH = h * (0.5 + tide * 0.055);
  ctx.save(); rr(ctx, x + 3, y + 3, w - 6, h - 6, 12); ctx.clip();
  const grad = ctx.createLinearGradient(0, y + h - waterH, 0, y + h);
  grad.addColorStop(0, 'rgba(110,231,224,0.40)'); grad.addColorStop(1, 'rgba(10,90,110,0.55)');
  ctx.fillStyle = grad; ctx.fillRect(x, y + h - waterH, w, waterH);
  ctx.restore();
  txt(ctx, TL.LANE_NAMES[lane], x + 14, y + 20, 17, GOLD, 'left', '900');
  txt(ctx, 'TIDE ' + (tide > 0 ? '+' + tide + ' FLOODED' : tide < 0 ? tide + ' DRAINED' : '0 CALM'),
    x + w - 14, y + 20, 15, tide > 0 ? TEAL : tide < 0 ? RED : DIM, 'right', '900');
  // Tide meter pips.
  for (let i = -6; i <= 6; i++) {
    ctx.beginPath(); ctx.arc(x + w / 2 + i * 17, y + 42, 6, 0, 7);
    ctx.fillStyle = i === 0 ? GOLD : (tide > 0 && i > 0 && i <= tide) ? TEAL : (tide < 0 && i < 0 && i >= tide) ? RED : 'rgba(255,255,255,0.14)';
    ctx.fill();
  }
  txt(ctx, 'FOE ' + s.foe, x + 14, y + 66, 22, RED, 'left', '900');
  txt(ctx, 'YOU ' + s.you, x + w - 14, y + h - 22, 24, TEAL, 'right', '900');
  const margin = s.you - s.foe;
  txt(ctx, margin > 0 ? '▲ dealing ' + margin : margin < 0 ? '▼ taking ' + (-margin) : '= tied',
    x + w / 2, y + h - 22, 17, margin > 0 ? '#ffd97a' : margin < 0 ? RED : DIM, 'center', '900');
  G.enemy.board[lane].forEach((inst, i) => TL.drawCard(ctx, x + 14 + i * 68, y + 76, 62, 68, TL.cardDef(inst.id), { power: inst.power }));
  G.player.board[lane].forEach((inst, i) => TL.drawCard(ctx, x + 14 + i * 68, y + h - 112, 62, 68, TL.cardDef(inst.id), { power: inst.power }));
  if (!G.enemy.board[lane].length) txt(ctx, '— rival shore empty —', x + w / 2, y + 110, 13, DIM, 'center', '600');
  if (!G.player.board[lane].length) txt(ctx, G.selected >= 0 ? '▶ PLAY HERE ◀' : '— your shore empty —', x + w / 2, y + h - 78, 15, G.selected >= 0 ? '#ffd97a' : DIM, 'center', '800');
  TL.UI.buttons.push({ x, y, w, h, action: () => TL.tryPlaySelected(lane) });
};

TL.tryPlaySelected = function tryPlaySelected(lane) {
  const G = TL.G;
  if (G.phase !== 'play' || G.selected < 0) return;
  const def = TL.cardDef(G.player.hand[G.selected]);
  if (def.cost > G.player.energy) { TL.log('Not enough energy for ' + def.name + ' (cost ' + def.cost + ').'); return; }
  TL.playCard(G.player, G.selected, lane, true);
};

// ---- Collection / deckbuilder / rivals ------------------------------------
TL.renderCollection = function renderCollection(ctx) {
  const G = TL.G;
  txt(ctx, 'COLLECTION — 768 UNIQUE CARDS · 8 SUITS × 12 RANKS × 8 TIDE-MODIFIERS', 640, 38, 30, GOLD, 'center', '900');
  TL.SUITS.forEach((s, i) => {
    const x = 24 + i * 108;
    button(ctx, x, 62, 100, 38, s.glyph + ' ' + s.name.slice(0, 5).toUpperCase(),
      () => { G.collectionSuit = i; G.collectionPage = 0; },
      { size: 15, fill: G.collectionSuit === i ? '#7a5210' : '#14524a' });
  });
  button(ctx, 900, 62, 170, 38, 'PAGE ' + (G.collectionPage + 1) + '/4 →',
    () => { G.collectionPage = (G.collectionPage + 1) % 4; }, { size: 16 });
  button(ctx, 1086, 62, 170, 38, '← TITLE', () => { G.screen = 'title'; }, { size: 16 });
  const suitCards = TL.ALL_CARDS.filter(c => c.suit === G.collectionSuit).sort((a, b) => a.rank - b.rank || a.mod - b.mod);
  const page = suitCards.slice(G.collectionPage * 24, G.collectionPage * 24 + 24);
  page.forEach((def, i) => {
    const x = 24 + (i % 6) * 132, y = 112 + Math.floor(i / 6) * 142;
    TL.drawCard(ctx, x, y, 124, 134, def, {});
  });
  txt(ctx, TL.SUITS[G.collectionSuit].name + ': 96 cards (12 ranks × 8 modifiers) — showing ' + page.length + ' of 96',
    420, 692, 16, TEAL, 'center', '800');
  // Deckbuilder + rivals panel.
  panel(ctx, 828, 112, 428, 568);
  txt(ctx, 'DECKBUILDER — PICK 2 SUITS', 1042, 136, 20, GOLD, 'center', '900');
  TL.SUITS.forEach((s, i) => {
    const x = 848 + (i % 4) * 102, y = 156 + Math.floor(i / 4) * 48, picked = G.suitPair.includes(i);
    button(ctx, x, y, 94, 40, s.glyph + ' ' + s.name.slice(0, 5), () => {
      if (picked && G.suitPair.length > 1) G.suitPair = G.suitPair.filter(v => v !== i);
      else if (!picked) G.suitPair = G.suitPair.length >= 2 ? [G.suitPair[1], i] : G.suitPair.concat(i);
    }, { size: 14, fill: picked ? '#7a5210' : '#14524a' });
  });
  const deck = TL.buildDeck(G.suitPair, 12345);
  const curve = [0, 0, 0, 0, 0, 0];
  deck.forEach(id => { curve[Math.min(5, TL.cardDef(id).cost - 1)]++; });
  txt(ctx, 'Deck: 30 cards from ' + G.suitPair.map(s => TL.SUITS[s].name).join(' + '), 1042, 268, 17, INK, 'center', '800');
  curve.forEach((n, i) => {
    const x = 880 + i * 58;
    ctx.fillStyle = TEAL; ctx.fillRect(x, 344 - n * 7, 34, n * 7);
    txt(ctx, n, x + 17, 334 - n * 7, 15, INK, 'center', '900');
    txt(ctx, '⚡' + (i + 1) + (i === 5 ? '+' : ''), x + 17, 356, 13, DIM, 'center', '800');
  });
  txt(ctx, 'COST CURVE', 1042, 380, 13, DIM, 'center', '800');
  txt(ctx, '48 RIVAL CAPTAINS', 1042, 408, 20, GOLD, 'center', '900');
  TL.RIVALS.slice(G.rivalPage * 8, G.rivalPage * 8 + 8).forEach((rival, i) => {
    const y = 434 + i * 27;
    txt(ctx, (rival.index + 1) + '. ' + rival.name, 852, y, 15, INK, 'left', '700');
    txt(ctx, '♥' + rival.life + ' ' + rival.trait.name, 1236, y, 14, TEAL, 'right', '700');
  });
  button(ctx, 920, 656, 244, 36, 'MORE CAPTAINS →', () => { G.rivalPage = (G.rivalPage + 1) % 6; }, { size: 15 });
};

// ---- Draft & puzzles --------------------------------------------------------
TL.renderDraft = function renderDraft(ctx) {
  const G = TL.G, draft = G.draft;
  txt(ctx, 'DRAFT — PICK ' + (draft.round + 1) + ' OF 10', 640, 60, 42, GOLD, 'center', '900');
  txt(ctx, 'Each pick enters your deck three times: 10 picks = a 30-card deck no rival has seen.', 640, 100, 19, INK, 'center', '700');
  draft.offer.forEach((id, i) => {
    const x = 220 + i * 300;
    TL.drawCard(ctx, x, 140, 240, 330, TL.cardDef(id), {});
    button(ctx, x + 30, 492, 180, 48, 'DRAFT THIS', () => TL.pickDraft(id), { fill: '#7a5210' });
  });
  txt(ctx, 'YOUR PICKS SO FAR:', 640, 578, 17, TEAL, 'center', '900');
  draft.picks.forEach((id, i) => TL.drawCard(ctx, 300 + i * 72, 600, 64, 84, TL.cardDef(id), {}));
  button(ctx, 40, 40, 170, 42, '← TITLE', () => { G.screen = 'title'; }, { size: 16 });
};
TL.renderPuzzles = function renderPuzzles(ctx) {
  const G = TL.G;
  txt(ctx, 'PUZZLE DUELS — 12 ONE-TURN KILLS', 640, 54, 40, GOLD, 'center', '900');
  txt(ctx, 'A preset board, a fixed hand, one round. Flood right or drown trying.', 640, 94, 19, INK, 'center', '700');
  TL.PUZZLES.forEach((puzzle, i) => {
    const x = 60 + (i % 4) * 300, y = 140 + Math.floor(i / 4) * 150;
    button(ctx, x, y, 280, 130, '', () => TL.startPuzzle(i), { fill: '#14524a' });
    txt(ctx, 'PUZZLE ' + (i + 1), x + 140, y + 28, 16, GOLD, 'center', '900');
    txt(ctx, puzzle.name, x + 140, y + 58, 23, INK, 'center', '900');
    txt(ctx, 'Deal ' + puzzle.enemyLife + ' in one round · ⚡' + puzzle.energy, x + 140, y + 92, 15, TEAL, 'center', '800');
  });
  button(ctx, 40, 640, 200, 46, '← TITLE', () => { G.screen = 'title'; });
  void G;
};

// ---- Win / loss -------------------------------------------------------------
TL.renderEnd = function renderEnd(ctx, won) {
  const G = TL.G, r = G.result || { rival: G.rival, stats: G.stats, turns: G.turn, mode: G.mode, wave: G.wave };
  txt(ctx, won ? '⚓  VICTORY  ⚓' : '≈  DEFEAT  ≈', 640, 92, 84, won ? GOLD : RED, 'center', '900');
  txt(ctx, won ? r.rival.name + ' goes under. The ledger adds a page in your favour.'
    : r.rival.name + ' collects. "' + r.rival.taunt + '"', 640, 152, 22, INK, 'center', '700');
  panel(ctx, 290, 190, 700, 250);
  const rows = [
    ['Mode', r.mode.toUpperCase() + (r.mode === 'campaign' ? ' duel ' + (G.campaignNode + 1) + ' / 36' : '') + (r.mode === 'endless' ? ' wave ' + r.wave + ' · score ' + G.score : '')],
    ['Rounds sailed', r.turns], ['Cards played', r.stats.played],
    ['Damage dealt', r.stats.damage], ['Damage taken', r.stats.taken],
    ['Lanes won', r.stats.lanesWon], ['Biggest flood (one lane)', r.stats.biggest],
    ['Your life left', Math.max(0, G.player.life) + ' / ' + G.player.maxLife],
  ];
  rows.forEach((row, i) => {
    const y = 222 + i * 28;
    txt(ctx, row[0], 340, y, 18, DIM, 'left', '700');
    txt(ctx, row[1], 940, y, 19, INK, 'right', '900');
  });
  if (won && r.mode === 'campaign' && G.campaignNode < 35)
    txt(ctx, '★ Duel ' + (G.campaignNode + 2) + ' unlocked in ' + TL.HARBOURS[Math.floor((G.campaignNode + 1) / 6)].name + ' ★', 640, 470, 21, TEAL, 'center', '900');
  if (won && r.mode === 'endless')
    txt(ctx, 'The tide rises: wave ' + (G.wave + 1) + ' brings a stronger captain.', 640, 470, 21, TEAL, 'center', '900');
  [TL.ALL_CARDS[767], TL.ALL_CARDS[383], TL.ALL_CARDS[127]].forEach((def, i) => {
    ctx.save(); ctx.translate(180 + i * 8, 330); ctx.rotate((i - 1) * 0.12);
    TL.drawCard(ctx, -58, -86, 116, 172, def, { dim: !won }); ctx.restore();
    ctx.save(); ctx.translate(1100 - i * 8, 330); ctx.rotate((1 - i) * 0.12);
    TL.drawCard(ctx, -58, -86, 116, 172, TL.ALL_CARDS[(def.id + 200) % 768], { dim: won }); ctx.restore();
  });
  const primary = won && r.mode === 'campaign' && G.campaignNode < 35 ? ['NEXT DUEL →', () => TL.startCampaign(G.campaignNode + 1)]
    : won && r.mode === 'endless' ? ['NEXT WAVE →', () => TL.startEndless(G.wave + 1)]
    : ['REMATCH', () => TL.rematch()];
  button(ctx, 390, 510, 240, 58, primary[0], primary[1], { size: 22, fill: '#7a5210' });
  button(ctx, 660, 510, 240, 58, 'TITLE MENU', () => { G.screen = 'title'; }, { size: 22 });
  panel(ctx, 290, 592, 700, 84);
  txt(ctx, 'CAMPAIGN PROGRESS  ' + Math.min(36, G.unlocked - 1) + ' / 36 DUELS  ·  768 CARDS  ·  48 CAPTAINS  ·  6 MODES', 640, 618, 17, GOLD, 'center', '900');
  txt(ctx, won ? 'Next page of the ledger is already wet. Sail on, captain.' : 'Rebuild in the Collection, draft a new deck, or rematch at once.', 640, 648, 16, TEAL, 'center', '700');
  txt(ctx, won ? 'Win screen — the loss screen is one bad flood away. Press Enter to continue.'
    : 'Loss screen — every captain drowns sometimes. Press Enter to retry.', 640, 620, 17, DIM, 'center', '700');
};
TL.rematch = function rematch() {
  const G = TL.G;
  if (G.mode === 'campaign') TL.startCampaign(G.campaignNode);
  else if (G.mode === 'puzzle') TL.startPuzzle(G.puzzle);
  else if (G.mode === 'endless') TL.startEndless(0);
  else TL.startQuick();
};

TL.render = function render(ctx) {
  const G = TL.G;
  TL.UI.buttons = [];
  TL.drawBackground(ctx);
  if (G.screen === 'title') TL.renderTitle(ctx);
  else if (G.screen === 'campaign') TL.renderCampaign(ctx);
  else if (G.screen === 'collection') TL.renderCollection(ctx);
  else if (G.screen === 'draft') TL.renderDraft(ctx);
  else if (G.screen === 'puzzles') TL.renderPuzzles(ctx);
  else if (G.screen === 'win') TL.renderEnd(ctx, true);
  else if (G.screen === 'loss') TL.renderEnd(ctx, false);
  else TL.renderDuel(ctx);
};
