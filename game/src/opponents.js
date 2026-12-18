// opponents.js — the five duelists of the Flipfall ladder.
// Each has a readable intent cycle the player can plan a flip around:
// a heavy strike begs for shield faces, a heal begs for a burst,
// a shield-up begs for poison and burn that tick through it.

export const LADDER = [
  {
    name: "Pip the Cardsharp", portrait: "🦊", role: "Duel 1 · teaches the flip",
    maxHp: 30,
    intents: [
      { kind: "strike", amount: 6,  label: "⚔ Strikes for 6" },
      { kind: "strike", amount: 8,  label: "⚔ Strikes for 8" },
      { kind: "shield", amount: 7,  label: "🛡 Shields +7" },
    ],
  },
  {
    name: "Madame Undertow", portrait: "🦉", role: "Duel 2 · heals if you turtle",
    maxHp: 40,
    intents: [
      { kind: "strike", amount: 9,  label: "⚔ Strikes for 9" },
      { kind: "heal",   amount: 8,  label: "✚ Heals 8 — burst her!" },
      { kind: "strike", amount: 11, label: "⚔ Heavy strike 11" },
      { kind: "shield", amount: 9,  label: "🛡 Shields +9" },
    ],
  },
  {
    name: "Briar Knight", portrait: "🦔", role: "Duel 3 · thorns punish small hits",
    maxHp: 50,
    intents: [
      { kind: "shield", amount: 10, label: "🛡 Shields +10, thorns" },
      { kind: "strike", amount: 12, label: "⚔ Strikes for 12" },
      { kind: "poison", amount: 3,  label: "☠ Poisons you 3" },
      { kind: "strike", amount: 10, label: "⚔ Strikes for 10" },
    ],
  },
  {
    name: "The Star Collector", portrait: "🦚", role: "Duel 4 · steals your energy",
    maxHp: 60,
    intents: [
      { kind: "strike", amount: 13, label: "⚔ Strikes for 13" },
      { kind: "drain",  amount: 1,  label: "★ Drains 1 energy" },
      { kind: "heal",   amount: 12, label: "✚ Heals 12 — burst him!" },
      { kind: "strike", amount: 15, label: "⚔ Heavy strike 15" },
    ],
  },
  {
    name: "THE MIRROR KING", portrait: "👑", role: "Final duel · flips with you",
    maxHp: 68,
    intents: [
      { kind: "strike", amount: 14, label: "⚔ Royal strike 14" },
      { kind: "shield", amount: 14, label: "🛡 Mirror shield +14" },
      { kind: "strike", amount: 12, label: "⚔ Strikes for 12" },
      { kind: "poison", amount: 4,  label: "☠ Poisons you 4" },
      { kind: "heal",   amount: 14, label: "✚ Heals 14 — burst him!" },
    ],
  },
];

export function intentFor(duelist, turn) {
  return duelist.intents[(turn - 1) % duelist.intents.length];
}
