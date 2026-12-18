// state.js — one mutable game state plus the seeded shuffle.
// A ?seed= in the URL makes the deal deterministic (used for screenshots);
// without it the seed comes from the clock so every run differs.

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function nextRandom() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function shuffled(ids, rng) {
  const pile = ids.slice();
  for (let i = pile.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pile[i], pile[j]] = [pile[j], pile[i]];
  }
  return pile;
}

export function freshState(seed) {
  return {
    rng: makeRng(seed),
    duelIndex: 0,          // which rung of the ladder
    turn: 1,
    flipped: false,        // false = sword faces up, true = shield faces up
    energy: 3,
    maxEnergy: 3,
    playerHp: 56,
    playerMaxHp: 56,
    playerShield: 0,
    playerPoison: 0,
    playerBurn: 0,
    thorns: 0,             // reflected damage waiting for the enemy strike
    enemyHp: 1,
    enemyMaxHp: 1,
    enemyShield: 0,
    enemyPoison: 0,
    enemyBurn: 0,
    deck: [],              // card ids, top = end of array
    hand: [],              // card ids
    discard: [],
    playedThisTurn: [],    // {id, flipped} for the arena row
    chainSuit: null,       // suit of the current same-suit chain
    chainLength: 0,
    costsPlayed: [],       // for the 1-2-3 ladder combo
    ladderDone: false,
    relics: 0,
    totalDamage: 0,
    totalFlips: 0,
    bestChain: 0,
    busy: false,           // true while the enemy turn animates
    over: false,
    logLines: [],
  };
}

export function drawCards(state, count) {
  const drawn = [];
  for (let n = 0; n < count; n++) {
    if (state.deck.length === 0) {
      if (state.discard.length === 0) break;
      state.deck = shuffled(state.discard, state.rng);
      state.discard = [];
    }
    const id = state.deck.pop();
    state.hand.push(id);
    drawn.push(id);
  }
  return drawn;
}
