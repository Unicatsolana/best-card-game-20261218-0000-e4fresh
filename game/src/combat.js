// combat.js — the rules of Flipfall: playing a face, chaining suits,
// the 1-2-3 ladder, status ticks, and the enemy's telegraphed intent.
// Pure state changes only; render.js draws, main.js wires the buttons.

import { cardById } from "./cards.js";
import { intentFor } from "./opponents.js";
import { drawCards } from "./state.js";

export const FLIP_COST = 1;
export const HAND_SIZE = 5;

export function log(state, line) {
  state.logLines.unshift(line);
  state.logLines = state.logLines.slice(0, 5);
}

function damageEnemy(state, amount, events) {
  const blocked = Math.min(state.enemyShield, amount);
  state.enemyShield -= blocked;
  const through = amount - blocked;
  state.enemyHp = Math.max(0, state.enemyHp - through);
  state.totalDamage += through;
  events.push({ type: "enemyHit", amount, blocked, through });
  return through;
}

function damagePlayer(state, amount, events) {
  const blocked = Math.min(state.playerShield, amount);
  state.playerShield -= blocked;
  const through = amount - blocked;
  state.playerHp = Math.max(0, state.playerHp - through);
  events.push({ type: "playerHit", amount, blocked, through });
  return through;
}

function applyBonus(state, bonus, events) {
  const num = (prefix) => Number(bonus.slice(prefix.length)) || 0;
  if (bonus.startsWith("burn")) state.enemyBurn += num("burn");
  else if (bonus.startsWith("poison")) state.enemyPoison += num("poison");
  else if (bonus.startsWith("thorns")) state.thorns += num("thorns");
  else if (bonus.startsWith("draw")) drawCards(state, num("draw"));
  else if (bonus.startsWith("energy")) state.energy += num("energy");
  else if (bonus.startsWith("heal")) {
    state.playerHp = Math.min(state.playerMaxHp, state.playerHp + num("heal"));
    events.push({ type: "heal", amount: num("heal") });
  } else if (bonus === "cleanse") {
    state.playerPoison = 0;
    state.playerBurn = 0;
  } else if (bonus.startsWith("self")) {
    damagePlayer(state, num("self"), events);
  }
}

// Play hand[index] on whichever face the hand currently shows.
// Returns an events list for sound/animation, or null if unaffordable.
export function playCard(state, index) {
  if (state.busy || state.over) return null;
  const id = state.hand[index];
  if (!id) return null;
  const card = cardById(id);
  if (card.cost > state.energy) return null;
  const events = [];
  state.energy -= card.cost;
  state.hand.splice(index, 1);
  state.discard.push(id);
  state.playedThisTurn.push({ id, flipped: state.flipped });

  // Same-suit chain: every extra link adds +2 to this card's face value.
  if (state.chainSuit === card.suit) state.chainLength += 1;
  else { state.chainSuit = card.suit; state.chainLength = 1; }
  state.bestChain = Math.max(state.bestChain, state.chainLength);
  const chainBonus = (state.chainLength - 1) * 2;
  if (state.chainLength >= 2) {
    events.push({ type: "chain", length: state.chainLength, suit: card.suit });
  }

  // 1-2-3 ladder: three ascending costs in one turn refund and draw.
  state.costsPlayed.push(card.cost);
  const c = state.costsPlayed;
  if (!state.ladderDone && c.length >= 3 &&
      c[c.length - 3] === 1 && c[c.length - 2] === 2 && c[c.length - 1] === 3) {
    state.ladderDone = true;
    state.energy += 1;
    drawCards(state, 1);
    events.push({ type: "ladder" });
    log(state, "🪜 <b>LADDER!</b> 1→2→3: +1 ⚡, draw 1.");
  }

  if (!state.flipped) {
    const dmg = card.sword + chainBonus;
    damageEnemy(state, dmg, events);
    applyBonus(state, card.swordBonus, events);
    log(state, `⚔ <b>${card.name}</b> hits for <b>${dmg}</b>` +
      (chainBonus ? ` (chain +${chainBonus})` : "") + ".");
  } else {
    const block = card.shield + chainBonus;
    state.playerShield += block;
    applyBonus(state, card.shieldBonus, events);
    events.push({ type: "shieldUp", amount: block });
    log(state, `🛡 <b>${card.name}</b> flipped: +<b>${block}</b> shield` +
      (chainBonus ? ` (chain +${chainBonus})` : "") + ".");
  }
  return events;
}

// The signature move: one flip turns every card in hand sword<->shield.
export function flipHand(state) {
  if (state.busy || state.over || state.energy < FLIP_COST) return null;
  state.energy -= FLIP_COST;
  state.flipped = !state.flipped;
  state.totalFlips += 1;
  // Flipping breaks the suit chain: the hand you built is now upside down.
  state.chainSuit = null;
  state.chainLength = 0;
  log(state, state.flipped
    ? "⇅ <b>FLIP!</b> Whole hand is shields now."
    : "⇅ <b>FLIP!</b> Whole hand is swords again.");
  return [{ type: "flip", flipped: state.flipped }];
}

function tickStatuses(state, events) {
  if (state.enemyPoison > 0) {
    state.enemyHp = Math.max(0, state.enemyHp - state.enemyPoison);
    events.push({ type: "poisonTick", who: "enemy", amount: state.enemyPoison });
    log(state, `☠ Poison bites for <b>${state.enemyPoison}</b>.`);
  }
  if (state.enemyBurn > 0) {
    state.enemyHp = Math.max(0, state.enemyHp - state.enemyBurn);
    events.push({ type: "burnTick", who: "enemy", amount: state.enemyBurn });
    log(state, `🔥 Burn sears for <b>${state.enemyBurn}</b>, then grows.`);
    state.enemyBurn += 1;
  }
  if (state.playerPoison > 0) {
    state.playerHp = Math.max(0, state.playerHp - state.playerPoison);
    events.push({ type: "poisonTick", who: "player", amount: state.playerPoison });
    log(state, `☠ Your poison bites for <b>${state.playerPoison}</b>.`);
  }
  if (state.playerBurn > 0) {
    state.playerHp = Math.max(0, state.playerHp - state.playerBurn);
    state.playerBurn += 1;
  }
}

// End the player turn: statuses tick, the telegraphed intent fires,
// then a fresh hand is dealt sword-side up with full energy.
export function endTurn(state, duelist) {
  // No busy check here: main.js sets busy=true while the enemy animates,
  // and this is the function that animation is waiting to run.
  if (state.over) return null;
  const events = [];
  tickStatuses(state, events);
  if (state.enemyHp <= 0 || state.playerHp <= 0) return events;

  const intent = intentFor(duelist, state.turn);
  if (intent.kind === "strike") {
    damagePlayer(state, intent.amount, events);
    log(state, `💥 <b>${duelist.name}</b> strikes for <b>${intent.amount}</b>.`);
    if (state.thorns > 0 && state.enemyHp > 0) {
      damageEnemy(state, state.thorns, events);
      log(state, `◆ Thorns reflect <b>${state.thorns}</b> back.`);
    }
  } else if (intent.kind === "shield") {
    state.enemyShield += intent.amount;
    log(state, `🛡 <b>${duelist.name}</b> raises +${intent.amount} shield.`);
  } else if (intent.kind === "heal") {
    state.enemyHp = Math.min(state.enemyMaxHp, state.enemyHp + intent.amount);
    events.push({ type: "enemyHeal", amount: intent.amount });
    log(state, `✚ <b>${duelist.name}</b> heals ${intent.amount}.`);
  } else if (intent.kind === "poison") {
    state.playerPoison += intent.amount;
    log(state, `☠ <b>${duelist.name}</b> poisons you (+${intent.amount}).`);
  } else if (intent.kind === "drain") {
    state.maxEnergy = Math.max(2, state.maxEnergy - intent.amount);
    log(state, `★ <b>${duelist.name}</b> drains your energy next turn.`);
  }
  if (state.enemyHp <= 0 || state.playerHp <= 0) return events;

  // New turn: shield and thorns expire, hand refills, faces reset to swords.
  state.turn += 1;
  state.playerShield = 0;
  state.thorns = 0;
  state.flipped = false;
  state.energy = state.maxEnergy;
  state.maxEnergy = 3;
  state.chainSuit = null;
  state.chainLength = 0;
  state.costsPlayed = [];
  state.ladderDone = false;
  state.playedThisTurn = [];
  state.discard.push(...state.hand);
  state.hand = [];
  drawCards(state, HAND_SIZE);
  events.push({ type: "newTurn", turn: state.turn });
  return events;
}
