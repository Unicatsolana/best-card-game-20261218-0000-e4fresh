// render.js — draws the whole table from state: fighters, intent,
// combo meter, played row, energy pips, and the two-faced hand.
// Card faces are big and colour+shape coded so they read at thumbnail size.

import { SUITS, cardById } from "./cards.js";
import { intentFor } from "./opponents.js";
import { FLIP_COST } from "./combat.js";

const $ = (id) => document.getElementById(id);

export function cardFaceHtml(card, flipped, keyHint) {
  const suit = SUITS[card.suit];
  const value = flipped ? card.shield : card.sword;
  const mode = flipped ? "🛡 SHIELD" : "⚔ SWORD";
  const text = flipped ? card.shieldText : card.swordText;
  const other = flipped
    ? `⇅ flip: ⚔ ${card.sword} sword`
    : `⇅ flip: 🛡 ${card.shield} shield`;
  return `
    <div class="cost">${card.cost}</div>
    ${keyHint ? `<div class="key">${keyHint}</div>` : ""}
    <div class="suitline" style="color:${suit.color}">
      <span class="glyph">${suit.glyph}</span><span>${suit.label}</span></div>
    <div class="cname">${card.name}</div>
    <div class="bigval" style="color:${suit.color}">${value}</div>
    <div class="modeline">${mode}</div>
    <div class="effect">${text}</div>
    <div class="otherface">${other}</div>`;
}

export function makeCardElement(card, flipped, opts = {}) {
  const el = document.createElement("div");
  el.className = `card suit-${card.suit}` + (flipped ? " flipped-face" : "") +
    (opts.unaffordable ? " unaffordable" : "");
  el.innerHTML = cardFaceHtml(card, flipped, opts.keyHint);
  el.title = `${card.name} — click to play the ${flipped ? "shield" : "sword"} face`;
  if (opts.onClick) el.addEventListener("click", opts.onClick);
  return el;
}

function renderLadder(state, ladder) {
  $("ladder").innerHTML = ladder.map((d, i) => {
    const cls = i < state.duelIndex ? "done" : i === state.duelIndex ? "now" : "";
    const face = i < state.duelIndex ? "✓" : d.portrait;
    return `<div class="rung ${cls}" title="${d.name}">${face}</div>`;
  }).join("");
}

function renderFighters(state, duelist) {
  $("enemy-portrait").textContent = duelist.portrait;
  $("enemy-name").textContent = duelist.name;
  $("enemy-role").textContent = duelist.role +
    (state.enemyPoison ? ` · ☠ poison ${state.enemyPoison}` : "") +
    (state.enemyBurn ? ` · 🔥 burn ${state.enemyBurn}` : "");
  $("enemy-hpfill").style.width = `${(state.enemyHp / state.enemyMaxHp) * 100}%`;
  $("enemy-hptext").textContent = `❤ ${state.enemyHp} / ${state.enemyMaxHp}`;
  $("enemy-shield").textContent = `🛡 ${state.enemyShield}`;
  const backs = ["▲", "●", "◆", "★", "▲"];
  $("enemy-hand").innerHTML = backs
    .map((g) => `<div class="card-back">${g}</div>`).join("");
  const intent = intentFor(duelist, state.turn);
  $("intent-big").textContent = intent.label;
  $("intent-lbl").textContent = "⚠ NEXT MOVE — PLAN YOUR FLIP";

  $("player-role").textContent =
    `Duel ${state.duelIndex + 1} of 5 · Turn ${state.turn}` +
    (state.playerPoison ? ` · ☠ poison ${state.playerPoison}` : "") +
    (state.flipped ? " · hand is SHIELDS 🛡" : " · hand is SWORDS ⚔");
  $("player-hpfill").style.width = `${(state.playerHp / state.playerMaxHp) * 100}%`;
  $("player-hptext").textContent = `❤ ${state.playerHp} / ${state.playerMaxHp}`;
  $("player-shield").textContent = `🛡 ${state.playerShield}`;
  $("relics").textContent = `✦ ${state.relics}`;
}

function renderArena(state) {
  const chain = $("chain-line");
  if (state.chainLength >= 2) {
    const suit = SUITS[state.chainSuit];
    chain.textContent = `${suit.glyph} CHAIN x${state.chainLength} · +${(state.chainLength - 1) * 2}`;
    chain.style.color = suit.color;
  } else if (state.chainLength === 1) {
    const suit = SUITS[state.chainSuit];
    chain.textContent = `${suit.glyph} chain started…`;
    chain.style.color = suit.color;
  } else {
    chain.textContent = state.flipped ? "🛡 SHIELD HAND" : "⚔ SWORD HAND";
    chain.style.color = "#ffc93c";
  }
  const row = $("played-row");
  if (state.playedThisTurn.length === 0) {
    row.innerHTML = `<div class="empty">Cards you play land here.<br>
      Strike upright ⚔ — or FLIP the hand and shield 🛡.</div>`;
  } else {
    row.innerHTML = "";
    for (const played of state.playedThisTurn) {
      const card = cardById(played.id);
      const suit = SUITS[card.suit];
      const mini = document.createElement("div");
      mini.className = "mini-card";
      mini.style.borderColor = suit.color;
      mini.style.background = `linear-gradient(165deg, ${suit.color}33, #140b22)`;
      mini.innerHTML = `<div class="glyph" style="color:${suit.color}">${suit.glyph}</div>
        <div class="val">${played.flipped ? card.shield : card.sword}</div>
        <div class="mode">${played.flipped ? "🛡 SHIELD" : "⚔ SWORD"}</div>`;
      row.appendChild(mini);
    }
  }
  $("log").innerHTML = state.logLines.join("<br>");
}

function renderControls(state) {
  const pips = [];
  for (let i = 0; i < Math.max(state.energy, state.maxEnergy); i++) {
    pips.push(`<span class="pip ${i < state.energy ? "on" : ""}">⚡</span>`);
  }
  $("pips").innerHTML = pips.join("");
  $("deck-count").textContent = state.deck.length;
  $("discard-count").textContent = state.discard.length;
  const flipBtn = $("flip-btn");
  flipBtn.disabled = state.busy || state.over || state.energy < FLIP_COST;
  flipBtn.firstChild.textContent = state.flipped
    ? "⇅ FLIP BACK TO SWORDS ⚔ "
    : "⇅ FLIP THE WHOLE HAND TO SHIELDS 🛡 ";
  $("flip-sub").textContent =
    `every card swaps sword ⇄ shield · costs ${FLIP_COST} ⚡ · breaks your chain`;
  $("end-btn").disabled = state.busy || state.over;
}

export function renderAll(state, ladder, onPlayCard) {
  const duelist = ladder[state.duelIndex];
  renderLadder(state, ladder);
  renderFighters(state, duelist);
  renderArena(state);
  renderControls(state);
  const hand = $("hand");
  hand.innerHTML = "";
  state.hand.forEach((id, i) => {
    const card = cardById(id);
    hand.appendChild(makeCardElement(card, state.flipped, {
      keyHint: String(i + 1),
      unaffordable: card.cost > state.energy || state.busy || state.over,
      onClick: () => onPlayCard(i),
    }));
  });
}

// Floating combat numbers and ember bursts over a panel.
export function floatNumber(panelId, text, color) {
  const panel = $(panelId);
  const table = $("table");
  const r = panel.getBoundingClientRect();
  const t = table.getBoundingClientRect();
  const el = document.createElement("div");
  el.className = "float-num";
  el.textContent = text;
  el.style.color = color;
  el.style.left = `${r.left - t.left + r.width / 2 - 30 + (Math.random() * 70 - 35)}px`;
  el.style.top = `${r.top - t.top + 6}px`;
  table.appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

export function emberBurst(panelId, color) {
  const panel = $(panelId);
  const table = $("table");
  const r = panel.getBoundingClientRect();
  const t = table.getBoundingClientRect();
  for (let i = 0; i < 16; i++) {
    const bit = document.createElement("div");
    bit.className = "ember-bit";
    bit.style.background = color;
    bit.style.left = `${r.left - t.left + r.width / 2}px`;
    bit.style.top = `${r.top - t.top + r.height / 2}px`;
    bit.style.setProperty("--dx", `${Math.random() * 260 - 130}px`);
    bit.style.setProperty("--dy", `${Math.random() * -170 - 20}px`);
    table.appendChild(bit);
    setTimeout(() => bit.remove(), 850);
  }
}

export function showBanner(text) {
  const banner = $("banner");
  banner.textContent = text;
  banner.classList.remove("pop");
  void banner.offsetWidth; // restart the animation
  banner.classList.add("pop");
}

export function shakePanel(panelId) {
  const panel = $(panelId);
  panel.classList.remove("shake");
  void panel.offsetWidth;
  panel.classList.add("shake");
}
