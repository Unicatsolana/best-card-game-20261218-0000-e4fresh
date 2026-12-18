// main.js — wires Flipfall Duels together: starts duels, routes clicks
// and keys into combat.js, plays the sounds/animations for each event,
// and handles the draft between duels plus the win/loss screens.
// URL params: ?seed=N fixes the shuffle; ?shot=title|play|win|loss
// stages a representative moment (used for the entry screenshots).

import { CARD_LIBRARY, cardById, starterDeckIds, draftPoolIds } from "./cards.js";
import { LADDER } from "./opponents.js";
import { freshState, shuffled, drawCards } from "./state.js";
import { playCard, flipHand, endTurn, log, HAND_SIZE } from "./combat.js";
import {
  renderAll, makeCardElement, floatNumber, emberBurst, showBanner, shakePanel,
} from "./render.js";
import { sfx, toggleMute } from "./audio.js";

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || (Date.now() % 1000000000);
let state = freshState(seed);
let deckIds = starterDeckIds();

const $ = (id) => document.getElementById(id);
const render = () => renderAll(state, LADDER, onPlayCard);

function startDuel(index) {
  const duelist = LADDER[index];
  state.duelIndex = index;
  state.turn = 1;
  state.flipped = false;
  state.energy = 3;
  state.maxEnergy = 3;
  state.playerShield = 0;
  state.playerPoison = 0;
  state.playerBurn = 0;
  state.thorns = 0;
  state.enemyHp = duelist.maxHp;
  state.enemyMaxHp = duelist.maxHp;
  state.enemyShield = 0;
  state.enemyPoison = 0;
  state.enemyBurn = 0;
  state.deck = shuffled(deckIds, state.rng);
  state.hand = [];
  state.discard = [];
  state.playedThisTurn = [];
  state.chainSuit = null;
  state.chainLength = 0;
  state.costsPlayed = [];
  state.ladderDone = false;
  state.busy = false;
  state.over = false;
  drawCards(state, HAND_SIZE);
  log(state, `🂡 <b>Duel ${index + 1}: ${duelist.name}</b>. Read the intent, then strike or flip.`);
  render();
  sfx.deal();
}

function reactToEvents(events) {
  for (const ev of events || []) {
    if (ev.type === "enemyHit") {
      floatNumber("enemy-panel", ev.blocked ? `🛡-${ev.blocked} -${ev.through}` : `-${ev.through}`, "#ff8a70");
      shakePanel("enemy-panel");
      emberBurst("enemy-panel", "#ff5a3c");
      sfx.hit();
    } else if (ev.type === "playerHit") {
      floatNumber("player-panel", ev.blocked ? `🛡-${ev.blocked} -${ev.through}` : `-${ev.through}`, "#ff5a7a");
      shakePanel("player-panel");
      sfx.hurt();
    } else if (ev.type === "shieldUp") {
      floatNumber("player-panel", `🛡 +${ev.amount}`, "#2fb9ff");
      sfx.shield();
    } else if (ev.type === "heal") {
      floatNumber("player-panel", `✚ +${ev.amount}`, "#43e08a");
      sfx.heal();
    } else if (ev.type === "enemyHeal") {
      floatNumber("enemy-panel", `✚ +${ev.amount}`, "#43e08a");
    } else if (ev.type === "chain") {
      showBanner(`🔥 CHAIN x${ev.length}!`);
      sfx.combo(ev.length);
    } else if (ev.type === "ladder") {
      showBanner("🪜 LADDER 1→2→3!");
      sfx.combo(4);
    } else if (ev.type === "flip") {
      sfx.flip();
    } else if (ev.type === "poisonTick" || ev.type === "burnTick") {
      floatNumber(ev.who === "enemy" ? "enemy-panel" : "player-panel",
        `${ev.type === "poisonTick" ? "☠" : "🔥"} -${ev.amount}`, "#c792ff");
    }
  }
}

function checkDuelEnd() {
  if (state.enemyHp <= 0) {
    state.over = true;
    render();
    if (state.duelIndex >= LADDER.length - 1) return showEnd(true);
    sfx.win();
    showBanner("🏆 DUEL WON!");
    setTimeout(showDraft, 900);
    return true;
  }
  if (state.playerHp <= 0) {
    state.over = true;
    render();
    showEnd(false);
    return true;
  }
  return false;
}

function onPlayCard(index) {
  const events = playCard(state, index);
  if (!events) return;
  sfx.play();
  render();
  reactToEvents(events);
  checkDuelEnd();
}

function onFlip() {
  const events = flipHand(state);
  if (!events) return;
  const hand = $("hand");
  hand.classList.add("flipping");
  setTimeout(() => hand.classList.remove("flipping"), 580);
  render();
  reactToEvents(events);
}

function onEndTurn() {
  if (state.busy || state.over) return;
  state.busy = true;
  render();
  setTimeout(() => {
    const events = endTurn(state, LADDER[state.duelIndex]);
    state.busy = false;
    render();
    reactToEvents(events);
    if (!checkDuelEnd()) sfx.deal();
  }, 420);
}

function showDraft() {
  const pool = shuffled(draftPoolIds(), state.rng).slice(0, 3);
  $("draft-title").textContent = `🏆 ${LADDER[state.duelIndex].name} defeated!`;
  $("draft-sub").innerHTML =
    `You heal 14 ❤. Draft <b>one card</b> into your deck for ` +
    `<b>Duel ${state.duelIndex + 2}: ${LADDER[state.duelIndex + 1].name}</b> ` +
    `${LADDER[state.duelIndex + 1].portrait}`;
  const row = $("draft-row");
  row.innerHTML = "";
  for (const id of pool) {
    row.appendChild(makeCardElement(cardById(id), false, {
      onClick: () => {
        deckIds.push(id);
        state.relics += 1;
        state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 14);
        $("draft-overlay").classList.remove("show");
        log(state, `✦ Drafted <b>${cardById(id).name}</b> into your deck.`);
        startDuel(state.duelIndex + 1);
      },
    }));
  }
  $("draft-overlay").classList.add("show");
}

function showEnd(won) {
  const duelist = LADDER[state.duelIndex];
  $("end-title").textContent = won
    ? "🏆 CHAMPION OF THE FLIPFALL"
    : `💀 FELLED BY ${duelist.name.toUpperCase()}`;
  $("end-sub").innerHTML = won
    ? "The Mirror King shatters. Every sword you flipped to a shield — and back — told the story."
    : `You reached <b>Duel ${state.duelIndex + 1} of 5</b>. Read the intent, flip earlier, chain harder.`;
  $("end-stats").innerHTML = `
    <div class="rulebox"><span class="ricon">⚔️</span><b>${state.totalDamage}</b><br>damage dealt</div>
    <div class="rulebox"><span class="ricon">⇅</span><b>${state.totalFlips}</b><br>whole-hand flips</div>
    <div class="rulebox"><span class="ricon">🔥</span><b>x${Math.max(state.bestChain, 1)}</b><br>best suit chain</div>
    <div class="rulebox"><span class="ricon">🂡</span><b>${deckIds.length}</b><br>cards in final deck</div>`;
  $("end-overlay").classList.add("show");
  if (won) { sfx.win(); emberBurst("enemy-panel", "#ffc93c"); } else sfx.lose();
}

function restartRun() {
  const keepSeed = seed;
  state = freshState(keepSeed + Math.floor(Math.random() * 99991));
  deckIds = starterDeckIds();
  $("end-overlay").classList.remove("show");
  $("title-overlay").classList.remove("show");
  startDuel(0);
}

// --- screenshot staging: real state, played through the real rules ---
function stageShot(kind) {
  if (kind === "title") {
    startDuel(0);
    $("title-overlay").classList.add("show");
  } else if (kind === "play") {
    // Mid-duel vs Madame Undertow: chain live, intent threatening 11.
    state.relics = 1;
    deckIds.push("supernova");
    startDuel(1);
    state.turn = 3;
    state.enemyHp = 31;
    state.enemyShield = 4;
    state.enemyBurn = 2;
    state.enemyPoison = 3;
    state.playerHp = 29;
    state.playerShield = 6;
    state.hand = ["magma", "cinder", "undertow", "comet", "elder"];
    state.deck = state.deck.slice(0, 7);
    state.discard = ["ripple", "nettle", "spark", "briar"];
    state.energy = 3;
    state.playedThisTurn = [
      { id: "cinder", flipped: false }, { id: "magma", flipped: false },
    ];
    state.chainSuit = "ember";
    state.chainLength = 2;
    state.costsPlayed = [1, 2];
    state.logLines = [
      "⚔ <b>Magma Slam</b> hits for <b>11</b> (chain +2).",
      "⚔ <b>Cinder Jab</b> hits for <b>5</b>. Burn grows…",
      "⚠ She strikes for <b>11</b> next — flip to shields, or finish the chain?",
    ];
    render();
  } else if (kind === "win") {
    state.relics = 4;
    state.totalDamage = 214;
    state.totalFlips = 17;
    state.bestChain = 4;
    deckIds.push("supernova", "tsunami", "phoenix", "elder");
    startDuel(4);
    state.enemyHp = 0;
    state.playerHp = 18;
    state.over = true;
    render();
    showEnd(true);
  } else if (kind === "loss") {
    state.relics = 2;
    state.totalDamage = 131;
    state.totalFlips = 11;
    state.bestChain = 3;
    deckIds.push("comet", "briar");
    startDuel(2);
    state.playerHp = 0;
    state.enemyHp = 23;
    state.over = true;
    render();
    showEnd(false);
  }
}

$("flip-btn").addEventListener("click", onFlip);
$("end-btn").addEventListener("click", onEndTurn);
$("help-btn").addEventListener("click", () => $("title-overlay").classList.add("show"));
$("start-btn").addEventListener("click", () => {
  $("title-overlay").classList.remove("show");
  sfx.deal();
});
$("again-btn").addEventListener("click", restartRun);
$("sound-btn").addEventListener("click", (e) => {
  e.target.textContent = toggleMute() ? "🔇" : "🔊";
});
document.addEventListener("keydown", (e) => {
  if ($("title-overlay").classList.contains("show")) {
    if (e.key === "Enter" || e.key === " ") $("start-btn").click();
    return;
  }
  if (e.key >= "1" && e.key <= "6") onPlayCard(Number(e.key) - 1);
  else if (e.key === "f" || e.key === "F") onFlip();
  else if (e.key === " ") { e.preventDefault(); onEndTurn(); }
});

// First screen is the duel itself, already dealt and playable.
const shot = params.get("shot");
if (shot) { document.body.classList.add("still"); stageShot(shot); }
else startDuel(0);

// Exposed for local play-testing in the console; harmless in play.
window.flipfall = { get state() { return state; }, CARD_LIBRARY, LADDER, startDuel };
