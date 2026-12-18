// TIDEBOUND LEDGER — card catalogue: 8 suits x 12 ranks x 8 tide-modifiers = 768 unique cards.
'use strict';
const TL = window.TL = window.TL || {};

TL.SUITS = [
  { name: 'Lanterns', glyph: '✦', color: '#f2b544', dark: '#7a5210', motto: 'Light the flooded road' },
  { name: 'Anchors',  glyph: '⚓', color: '#7fd4c1', dark: '#14524a', motto: 'Hold when the sea pulls' },
  { name: 'Compasses',glyph: '✧', color: '#8fc7ff', dark: '#1d4e7a', motto: 'Every drain points somewhere' },
  { name: 'Bells',    glyph: '♪', color: '#ffb3c8', dark: '#7a2440', motto: 'Ring before the wave lands' },
  { name: 'Keys',     glyph: '◆', color: '#d8b4fe', dark: '#4c2a72', motto: 'Lock one lane, open another' },
  { name: 'Sails',    glyph: '▲', color: '#a7e8a0', dark: '#2c5a24', motto: 'Ride the flood you made' },
  { name: 'Coins',    glyph: '●', color: '#ffd97a', dark: '#7a5c10', motto: 'The ledger always collects' },
  { name: 'Waves',    glyph: '≈', color: '#6ee7e0', dark: '#0f5a5e', motto: 'The tide is a weapon' },
];

TL.RANKS = ['Deckhands', 'Lookouts', 'Ferrymen', 'Charters', 'Harbour Guards', 'Tidecallers',
  'Ledger Keepers', 'Storm Pilots', 'Wreck Divers', 'Admiralty', 'Drowned Queens', 'The First Tide'];

TL.MODIFIERS = [
  { name: 'Surge',  cost: 0, text: 'Flood: +2 power if this lane is flooded for you.', tag: '+2 FLOODED' },
  { name: 'Anchor', cost: 0, text: 'Drained: +3 power if this lane is drained against you.', tag: '+3 DRAINED' },
  { name: 'Drain',  cost: 1, text: 'Siphon: strongest enemy card here loses 3 power.', tag: 'ENEMY -3' },
  { name: 'Mend',   cost: 0, text: 'Restore 3 life to your captain.', tag: 'HEAL 3' },
  { name: 'Ledger', cost: 0, text: 'Draw a card. The books balance.', tag: 'DRAW 1' },
  { name: 'Splash', cost: 1, text: '+1 power to your cards in both other lanes.', tag: 'SPLASH +1' },
  { name: 'Leech',  cost: 1, text: 'Deal 2 damage and restore 2 life.', tag: 'DRAIN 2' },
  { name: 'Storm',  cost: 1, text: 'Swing this lane\'s tide 2 further your way.', tag: 'TIDE +2' },
];

// Every one of the 768 cards: id = ((modifier * 12) + rank) * 8 + suit.
TL.cardDef = function cardDef(id) {
  const suit = id % 8, rank = Math.floor(id / 8) % 12, mod = Math.floor(id / 96) % 8;
  const S = TL.SUITS[suit], M = TL.MODIFIERS[mod];
  const cost = Math.max(1, Math.min(9, Math.ceil((rank + 1) / 2) + M.cost + (rank >= 10 ? 1 : 0)));
  const power = rank + 2 + (mod === 3 || mod === 4 ? -1 : 0);
  return {
    id, suit, rank, mod, cost, power,
    name: M.name + ' ' + TL.RANKS[rank],
    suitName: S.name, glyph: S.glyph, color: S.color, dark: S.dark,
    modName: M.name, text: M.text, tag: M.tag,
    rarity: rank >= 10 ? 'LEGEND' : rank >= 8 ? 'RARE' : rank >= 5 ? 'UNCOMMON' : 'COMMON',
  };
};
TL.ALL_CARDS = Array.from({ length: 768 }, (_, i) => TL.cardDef(i));

// Deterministic RNG so decks, drafts and screenshots are reproducible from a seed.
TL.rng = function rng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
TL.shuffled = function shuffled(list, rand) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

// A 30-card deck drawn from two chosen suits (192 candidate cards per suit pair).
TL.buildDeck = function buildDeck(suitPair, seed) {
  const rand = TL.rng(seed);
  const pool = TL.ALL_CARDS.filter(c => suitPair.includes(c.suit) && c.cost <= 8).map(c => c.id);
  const cheap = pool.filter(id => TL.cardDef(id).cost <= 3);
  const deck = TL.shuffled(cheap, rand).slice(0, 12).concat(TL.shuffled(pool, rand).slice(0, 18));
  return TL.shuffled(deck, rand);
};

// 48 named rival captains: 12 given names x 4 epithets, each with suits, life and a trait.
TL.RIVAL_FIRST = ['Mara', 'Ivo', 'Selka', 'Bram', 'Odessa', 'Kaito', 'Vesna', 'Rurik', 'Alma', 'Tomas', 'Ines', 'Corin'];
TL.RIVAL_EPITHET = ['the Drowned', 'of the Ninth Bell', 'the Ledger-Thief', 'of Salt & Ink'];
TL.TRAITS = [
  { name: 'Floodcaller', text: 'Starts each duel with every lane flooded 1 against you.' },
  { name: 'Iron Anchor', text: '+6 life. Never hurries, never sinks.' },
  { name: 'Card Sharp', text: 'Draws an extra card each round.' },
  { name: 'Stormhand', text: 'Their Storm cards swing tide twice as hard.' },
  { name: 'Coin Counter', text: '+1 energy each round. Rich and ruthless.' },
  { name: 'Bell Ringer', text: 'Heals 1 life at the end of every round.' },
];
TL.RIVALS = Array.from({ length: 48 }, (_, i) => {
  const tier = Math.floor(i / 8); // 6 harbours of rising difficulty
  return {
    index: i,
    name: TL.RIVAL_FIRST[i % 12] + ' ' + TL.RIVAL_EPITHET[Math.floor(i / 12)],
    harbour: Math.floor(i / 8),
    suits: [i % 8, (i + 3 + tier) % 8],
    life: 24 + tier * 4 + (i % 3) * 2,
    energy: 4 + Math.min(3, tier),
    trait: TL.TRAITS[i % 6],
    skill: 0.45 + tier * 0.1, // AI greediness / mistake rate
    taunt: ['The ledger remembers every debt.', 'Flood your own deck, why not?', 'I have drowned better captains.',
      'Count your cards. Then count mine.', 'The tide pays me first.', 'Win a lane, lose a harbour.'][i % 6],
  };
});

// 6 harbours x 6 duels = the 36-duel campaign.
TL.HARBOURS = [
  { name: 'Emberwick', sub: 'Lantern smoke & shallow debts', color: '#f2b544' },
  { name: 'Saltmere', sub: 'Anchor yards of the low tide', color: '#7fd4c1' },
  { name: 'Bellhaven', sub: 'Nine bells, none of them kind', color: '#ffb3c8' },
  { name: 'Keyfall', sub: 'Locks below the waterline', color: '#d8b4fe' },
  { name: 'Sailgrave', sub: 'Where flooded lanes go to rest', color: '#a7e8a0' },
  { name: 'The First Tide', sub: 'The ledger\'s final page', color: '#6ee7e0' },
];

// 12 one-turn puzzles: preset boards, a fixed hand, win this round or lose.
TL.PUZZLES = Array.from({ length: 12 }, (_, i) => ({
  index: i,
  name: ['Shallow Debt', 'Two Floods', 'The Drained Lane', 'Bell Tolls Twice', 'Anchor Math', 'Splash Damage',
    'Leech\'s Bargain', 'Storm Ledger', 'Win Ugly', 'Three Doors', 'The Drowning Hand', 'First Tide'][i],
  hint: ['Flood the lane you are already winning.', 'A drained lane can still bite with Anchor cards.',
    'Drain their strongest card before you count.', 'Healing is not winning. Count damage.',
    'Splash helps two lanes at once.', 'Leech damage ignores the lanes entirely.',
    'Storm turns a tie into a rout.', 'Winning all three lanes is greed. Win two, big.',
    'Tide is damage: every point counts.', 'Sacrifice the left lane completely.',
    'Your hand is drowning — play it all.', 'Everything you learned, in one round.'][i],
  enemyLife: 7 + i,
  energy: 6 + Math.floor(i / 3),
}));
