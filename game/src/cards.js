// cards.js — the four suits and every two-faced card in Flipfall Duels.
// Each card has a SWORD face (upright) and a SHIELD face (flipped).
// Suits are told apart by colour AND shape: Ember triangle, Tide circle,
// Thorn diamond, Star star.

export const SUITS = {
  ember: { glyph: "▲", label: "EMBER", color: "#ff5a3c" },
  tide:  { glyph: "●", label: "TIDE",  color: "#2fb9ff" },
  thorn: { glyph: "◆", label: "THORN", color: "#43e08a" },
  star:  { glyph: "★", label: "STAR",  color: "#ffc93c" },
};

// sword: damage dealt upright. shield: block gained flipped.
// bonus names the extra trick each face performs (see combat.js).
export const CARD_LIBRARY = [
  { id: "cinder",  name: "Cinder Jab",    suit: "ember", cost: 1, sword: 5,  shield: 3,
    swordBonus: "burn1",  shieldBonus: "none",
    swordText: "Deal 5. Burn 1 (takes 1 at turn start, grows).",
    shieldText: "Gain 3 shield." },
  { id: "magma",   name: "Magma Slam",    suit: "ember", cost: 2, sword: 9,  shield: 5,
    swordBonus: "burn2",  shieldBonus: "thorns2",
    swordText: "Deal 9. Burn 2.",
    shieldText: "Gain 5 shield. Attacker takes 2." },
  { id: "phoenix", name: "Phoenix Fall",  suit: "ember", cost: 3, sword: 14, shield: 7,
    swordBonus: "burn3",  shieldBonus: "heal4",
    swordText: "Deal 14. Burn 3.",
    shieldText: "Gain 7 shield. Heal 4." },
  { id: "ripple",  name: "Ripple Cut",    suit: "tide",  cost: 1, sword: 4,  shield: 5,
    swordBonus: "draw1",  shieldBonus: "none",
    swordText: "Deal 4. Draw 1 card.",
    shieldText: "Gain 5 shield." },
  { id: "undertow",name: "Undertow",      suit: "tide",  cost: 2, sword: 7,  shield: 9,
    swordBonus: "draw1",  shieldBonus: "draw1",
    swordText: "Deal 7. Draw 1 card.",
    shieldText: "Gain 9 shield. Draw 1 card." },
  { id: "tsunami", name: "Tsunami Wall",  suit: "tide",  cost: 3, sword: 11, shield: 14,
    swordBonus: "draw2",  shieldBonus: "cleanse",
    swordText: "Deal 11. Draw 2 cards.",
    shieldText: "Gain 14 shield. Wash off poison & burn." },
  { id: "nettle",  name: "Nettle Sting",  suit: "thorn", cost: 1, sword: 3,  shield: 4,
    swordBonus: "poison2", shieldBonus: "heal2",
    swordText: "Deal 3. Poison 2 (2 damage each turn).",
    shieldText: "Gain 4 shield. Heal 2." },
  { id: "briar",   name: "Briar Lash",    suit: "thorn", cost: 2, sword: 6,  shield: 7,
    swordBonus: "poison3", shieldBonus: "thorns3",
    swordText: "Deal 6. Poison 3.",
    shieldText: "Gain 7 shield. Attacker takes 3." },
  { id: "elder",   name: "Elder Root",    suit: "thorn", cost: 3, sword: 10, shield: 10,
    swordBonus: "poison5", shieldBonus: "heal7",
    swordText: "Deal 10. Poison 5.",
    shieldText: "Gain 10 shield. Heal 7." },
  { id: "spark",   name: "Spark Trick",   suit: "star",  cost: 1, sword: 4,  shield: 3,
    swordBonus: "energy1", shieldBonus: "energy1",
    swordText: "Deal 4. Gain 1 energy.",
    shieldText: "Gain 3 shield. Gain 1 energy." },
  { id: "comet",   name: "Comet Dive",    suit: "star",  cost: 2, sword: 8,  shield: 6,
    swordBonus: "energy1", shieldBonus: "draw1",
    swordText: "Deal 8. Gain 1 energy.",
    shieldText: "Gain 6 shield. Draw 1 card." },
  { id: "supernova", name: "Supernova",   suit: "star",  cost: 3, sword: 16, shield: 9,
    swordBonus: "self2",  shieldBonus: "energy2",
    swordText: "Deal 16. You take 2 recoil.",
    shieldText: "Gain 9 shield. Gain 2 energy." },
];

export function cardById(id) {
  return CARD_LIBRARY.find((c) => c.id === id);
}

// The 14-card starter deck: two cheap, two mid, one finisher per suit pair,
// so chains and 1-2-3 ladders both show up in the first duel.
export function starterDeckIds() {
  return [
    "cinder", "cinder", "magma", "ripple", "ripple", "undertow",
    "nettle", "nettle", "briar", "spark", "spark", "comet",
    "phoenix", "elder",
  ];
}

// Draft pool offered after each won duel (stronger, swingier faces).
export function draftPoolIds() {
  return ["phoenix", "tsunami", "elder", "supernova", "magma", "undertow", "briar", "comet"];
}
