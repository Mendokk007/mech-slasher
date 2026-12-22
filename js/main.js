import { SAVE_KEY, PULL_COST, MECH_POOL, RARITIES, MAX_LEVEL, TUNING, ROGUELITE_UPGRADES } from "./config.js";
import { GameState } from "./state.js";
import { AudioEngine } from "./audio.js";
import { drawDorsalMech } from "./renderer.js";
import { CombatEngine } from "./combat.js";

// Single preview loop handle: every renderHangar() re-render and every exit
// from #screen-upgrade cancels it before a new one is started.
let hangarRafId = 0;
let gachaRevealTimer = 0;

function cancelHangarPreview() {
  if (hangarRafId) {
    cancelAnimationFrame(hangarRafId);
    hangarRafId = 0;
  }
}

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove("show"), 2000);
}

function updateTopCurrencies() {
  document.getElementById("coinDisplay").textContent = GameState.data.coins;
  document.getElementById("matDisplay").textContent = GameState.data.materials;
}

function updateGachaUI() {
  const shortfall = Math.max(0, PULL_COST - GameState.data.coins);
  const btn = document.getElementById("pullBtn");
  btn.disabled = shortfall > 0;
  document.getElementById("gachaShortfall").textContent = shortfall > 0
    ? `NEED ${shortfall} MORE CREDITS TO FABRICATE`
    : "";
}

function switchScreen(screenId) {
  if (screenId !== "upgrade") cancelHangarPreview();
  if (CombatEngine.running && screenId !== "battle") {
    CombatEngine.abortToHangar();
  }

  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
  document.getElementById(`screen-${screenId}`)?.classList.add("active");
  document.querySelector(`.nav-btn[data-nav="${screenId}"]`)?.classList.add("active");

  if (screenId === "upgrade") renderHangar();
  if (screenId === "collection") renderCollection();
  if (screenId === "battle") {
    updateBattleHud(true);
    CombatEngine.handleResize();
    CombatEngine.render();
  }
}

function renderHangar() {
  cancelHangarPreview();
  const selId = GameState.data.selectedMech;
  const info = GameState.getEffectiveStats(selId);
  if (!info) return;

  const { def, st, scoreMult, maxHp, bladeReach } = info;
  const container = document.getElementById("hangarLayout");

  const upgradeRows = [
    { key: "mult",  label: "SCORE MULTIPLIER", val: `${scoreMult}x`,     lvl: st.multLevel },
    { key: "hp",    label: "HULL INTEGRITY",   val: `${maxHp} HP`,       lvl: st.hpLevel },
    { key: "reach", label: "BLADE REACH",      val: `${bladeReach} PX`,  lvl: st.reachLevel }
  ].map(u => {
    const maxed = u.lvl >= MAX_LEVEL;
    const cost = GameState.upgradeCost(u.lvl);
    const shortfall = Math.max(0, cost - GameState.data.materials);
    const canAfford = !maxed && shortfall === 0;
    return `
      <div class="upgrade-slot">
        <div class="slot-top">
          <span>${u.label}</span>
          <span style="color:var(--blade-cyan)">LV ${u.lvl}/${MAX_LEVEL}</span>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;">
          <span class="slot-val">CURRENT: <b>${u.val}</b></span>
          <button class="btn small primary" data-upg="${u.key}" ${canAfford ? "" : "disabled"}>
            ${maxed ? "MAXED" : `UPGRADE (${cost} ALLOY)`}
          </button>
        </div>
        ${!maxed && shortfall > 0
          ? `<div style="color:var(--danger);font-family:'Share Tech Mono',monospace;font-size:11px;margin-top:4px;">NEED ${shortfall} MORE ALLOY</div>`
          : ""}
      </div>
    `;
  }).join("");

  const hasUpgrades = (st.multLevel + st.hpLevel + st.reachLevel) > 0;

  container.innerHTML = `
    <div class="tactical-box">
      <div class="box-header">ACTIVE INTERCEPTOR</div>
      <div style="font-size:24px;font-weight:700;letter-spacing:1px;">${def.name}</div>
      <div class="rar-${def.rarity}" style="font-family:'Share Tech Mono',monospace;font-size:12px;margin-bottom:14px;">
        CLASS // ${RARITIES[def.rarity].name}
      </div>
      <table class="spec-table">
        <tr><td>SCORE MULT</td><td>${scoreMult}x</td></tr>
        <tr><td>HULL HP</td><td>${maxHp}</td></tr>
        <tr><td>BLADE REACH</td><td>${bladeReach} PX</td></tr>
        <tr><td>HIGHEST SCORE</td><td>${GameState.data.bestScore}</td></tr>
      </table>
      <div style="margin-top:18px;">
        <button class="btn primary" style="width:100%;" id="hangarSortieBtn">LAUNCH SORTIE</button>
      </div>
    </div>

    <div class="hangar-center">
      <canvas id="hangarPreview" width="380" height="380"></canvas>
      <div style="position:absolute;bottom:14px;font-family:'Share Tech Mono',monospace;font-size:11px;color:var(--dim);">
        TWIN-BLADE INTERCEPTOR // SYSTEM READY
      </div>
    </div>

    <div class="tactical-box">
      <div class="box-header">
        <span>CHASSIS TUNING</span>
        <button class="btn danger small" id="resetUpgradesBtn" ${hasUpgrades ? "" : "disabled"}>RESET ALLOY</button>
      </div>
      <div class="box-sub">EXPEND ALLOY TO ENHANCE COMBAT PARAMETERS</div>
      ${upgradeRows}
    </div>
  `;

  container.querySelectorAll("[data-upg]").forEach(btn => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-upg");
      if (GameState.doUpgrade(selId, key)) {
        AudioEngine.playBurstChord();
        updateTopCurrencies();
        renderHangar();
        showToast("CHASSIS PARAMETER UPGRADED");
      }
    });
  });

  document.getElementById("resetUpgradesBtn")?.addEventListener("click", () => {
    const refunded = GameState.resetUpgrades(selId);
    if (refunded > 0) {
      AudioEngine.playBurstChord();
      updateTopCurrencies();
      renderHangar();
      showToast(`REFUNDED +${refunded} ALLOY`);
    }
  });

  document.getElementById("hangarSortieBtn")?.addEventListener("click", () => {
    switchScreen("battle");
    startSortie();
  });

  const prevCanvas = document.getElementById("hangarPreview");
  if (prevCanvas) {
    const pctx = prevCanvas.getContext("2d");
    const drawLoop = () => {
      if (!document.getElementById("hangarPreview")) {
        hangarRafId = 0;
        return;
      }
      pctx.clearRect(0, 0, 380, 380);
      pctx.save();
      pctx.translate(190, 200);
      drawDorsalMech(pctx, { def, size: 175, swing: 0, bank: 0, thrust: 0.4, ultActive: true }, performance.now() / 1000);
      pctx.restore();
      hangarRafId = requestAnimationFrame(drawLoop);
    };
    drawLoop();
  }
}

function renderCollection() {
  const ownedCount = Object.keys(GameState.data.owned).length;
  document.getElementById("collectionCount").textContent = `[${ownedCount}/${MECH_POOL.length}]`;
  const grid = document.getElementById("collectionGrid");
  grid.innerHTML = "";

  MECH_POOL.forEach(def => {
    const st = GameState.data.owned[def.id];
    const unlocked = !!st;
    const selected = GameState.data.selectedMech === def.id;

    const card = document.createElement("div");
    card.className = `mech-card ${unlocked ? "" : "locked"} ${selected ? "selected" : ""}`;

    const c = document.createElement("canvas");
    c.width = 110;
    c.height = 110;
    const ctx = c.getContext("2d");
    ctx.save();
    ctx.translate(55, 62);
    if (!unlocked) ctx.filter = "brightness(0.18) grayscale(1)";
    drawDorsalMech(ctx, { def, size: 58, swing: 0, bank: 0, thrust: 0 }, 0);
    ctx.restore();

    card.appendChild(c);
    const meta = document.createElement("div");
    const lvlSum = unlocked ? (st.multLevel + st.hpLevel + st.reachLevel) : 0;
    meta.innerHTML = `
      <div class="mname">${unlocked ? def.name : "ENCRYPTED CHASSIS"}</div>
      <div class="mrarity rar-${def.rarity}">${RARITIES[def.rarity].name}</div>
      <div class="mlevel">${unlocked ? (selected ? "DEPLOYED" : `TUNING +${lvlSum}`) : "LOCKED"}</div>
    `;
    card.appendChild(meta);

    if (unlocked) {
      card.addEventListener("click", () => {
        GameState.data.selectedMech = def.id;
        GameState.save();
        renderCollection();
        showToast(`${def.name} SELECTED FOR SORTIE`);
      });
    }
    grid.appendChild(card);
  });
}

let lastHudSyncMs = 0;
function updateBattleHud(force = false) {
  const now = performance.now();
  if (!force && now - lastHudSyncMs < 100) return;
  lastHudSyncMs = now;

  // HULL bar always reflects true player HP across all phases (boss countdown is rendered on canvas)
  const state = CombatEngine.state;
  const curHp = Math.max(0, Math.ceil(state.hp));
  const maxHp = Math.max(1, Math.ceil(state.maxHp));
  const hpPct = Math.max(0, Math.min(100, (state.hp / maxHp) * 100));
  document.getElementById("hpFill").style.width = `${hpPct.toFixed(1)}%`;
  document.getElementById("hpText").textContent = `${curHp}/${maxHp}`;

  const ultPct = CombatEngine.ultActiveTimer > 0
    ? (CombatEngine.ultActiveTimer / TUNING.ULT_DURATION_SEC) * 100
    : CombatEngine.ultCharge * 100;
  document.getElementById("ultFill").style.width = `${Math.min(100, ultPct)}%`;
  document.getElementById("ultText").textContent = CombatEngine.ultActiveTimer > 0
    ? `${CombatEngine.ultActiveTimer.toFixed(1)}S`
    : `${Math.floor(ultPct)}%`;

  const phaseOrder = ["SCOUT", "SWARM", "BOSS", "BREATHER"];
  const pKey = phaseOrder[CombatEngine.phaseIndex] || "SCOUT";
  const phaseNames = {
    SCOUT: "VANGUARD SYMPHONY",
    SWARM: "CRESCENDO SWARM",
    BOSS: "FLAGSHIP SHOWDOWN",
    BREATHER: "STARLIGHT NOCTURNE"
  };
  document.getElementById("phaseText").textContent = phaseNames[pKey];
  document.getElementById("buffText").textContent = `MODS: +${Math.round((CombatEngine.runMods.scoreMult - 1) * 100)}% SCORE`;
  document.getElementById("diffText").textContent = `TEMPO: ${CombatEngine.tempo.toFixed(2)}x`;
}

function applyDraftUpgrade(up) {
  const state = CombatEngine.state;
  const m = state.runMods;
  switch (up.id) {
    case "reach":
      m.reachMult *= 1.22;
      break;
    case "salvo":
      m.bonusMissiles += 6;
      m.missileCdReduction += 1.5;
      break;
    case "score":
      m.scoreMult *= 1.35;
      break;
    case "repair":
      m.bonusBossTime += 10;
      state.hp = Math.min(state.maxHp, state.hp + 30);
      break;
    case "capacitor":
      state.ultCharge = Math.min(1, state.ultCharge + 0.35);
      m.ultGainMult = +(m.ultGainMult * 1.5).toFixed(3);
      break;
  }
  state.onHudUpdate?.();
  document.getElementById("draftModal")?.classList.remove("active");
  CombatEngine.setDraftPause(false);
}

function openDraftModal() {
  const pool = ROGUELITE_UPGRADES.slice();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const picks = pool.slice(0, 3);
  const grid = document.getElementById("draftChoices");
  if (!grid) return;
  grid.innerHTML = picks.map((u, i) => `
    <button class="draft-choice" data-draft="${i}" style="border-color:${u.color}">
      <span class="draft-title" style="color:${u.color}">${u.title}</span>
      <span class="draft-desc">${u.desc}</span>
    </button>
  `).join("");
  grid.querySelectorAll("[data-draft]").forEach(btn => {
    btn.addEventListener("click", () => {
      applyDraftUpgrade(picks[Number(btn.getAttribute("data-draft"))]);
    });
  });
  document.getElementById("draftModal")?.classList.add("active");
  CombatEngine.setDraftPause(true);
}

function startSortie() {
  AudioEngine.ensure();
  CombatEngine.start(updateBattleHud, (summary) => {
    updateTopCurrencies();
    document.getElementById("resultReward").textContent = `+${summary.alloy} ALLOY · +${summary.credits} CREDITS`;
    document.getElementById("resultStats").innerHTML = `
      FINAL SCORE: <b>${summary.score.toLocaleString()}</b><br/>
      TARGETS CLEARED: <b>${summary.cleared}</b><br/>
      MAX COMBO: <b>${summary.maxCombo}x</b>
    `;
    document.getElementById("resultModal").classList.add("active");
  });
}

function syncSettingsUI() {
  const s = GameState.data.settings;
  document.getElementById("toggleMotion").classList.toggle("on", s.reducedMotion);
  document.getElementById("toggleScanlines").classList.toggle("on", s.scanlines);
  document.getElementById("toggleSound").classList.toggle("on", s.sound);
  document.getElementById("volumeSlider").value = s.volume;
}

function initSettings() {
  const s = () => GameState.data.settings;
  const btnMotion = document.getElementById("toggleMotion");
  const btnScan = document.getElementById("toggleScanlines");
  const btnSound = document.getElementById("toggleSound");
  const slider = document.getElementById("volumeSlider");
  const resetBtn = document.getElementById("resetSaveBtn");
  let resetArmTimer = 0;

  syncSettingsUI();

  btnMotion.addEventListener("click", () => { s().reducedMotion = !s().reducedMotion; GameState.save(); syncSettingsUI(); });
  btnScan.addEventListener("click", () => { s().scanlines = !s().scanlines; GameState.save(); syncSettingsUI(); });
  btnSound.addEventListener("click", () => {
    s().sound = !s().sound;
    GameState.save();
    syncSettingsUI();
    AudioEngine.syncVolume();
  });
  slider.addEventListener("input", () => {
    s().volume = Number(slider.value);
    GameState.save();
    AudioEngine.syncVolume();
  });

  resetBtn.addEventListener("click", () => {
    if (resetBtn.dataset.armed !== "1") {
      resetBtn.dataset.armed = "1";
      resetBtn.textContent = "CONFIRM?";
      clearTimeout(resetArmTimer);
      resetArmTimer = setTimeout(() => {
        resetBtn.dataset.armed = "0";
        resetBtn.textContent = "RESET";
      }, 3000);
      return;
    }
    clearTimeout(resetArmTimer);
    resetBtn.dataset.armed = "0";
    resetBtn.textContent = "RESET";
    clearTimeout(gachaRevealTimer);
    document.getElementById("gachaOrb").classList.remove("spin");
    try {
      localStorage.removeItem(SAVE_KEY);
      GameState.storageAvailable = true;
    } catch {
      GameState.storageAvailable = false;
      GameState.warnStorageUnavailable();
    }
    GameState.load();
    updateTopCurrencies();
    syncSettingsUI();
    AudioEngine.syncVolume();
    renderHangar();
    renderCollection();
    updateGachaUI();
    showToast("SYSTEM DATA PURGED");
  });
}

window.addEventListener("DOMContentLoaded", () => {
  GameState.onStorageWarning = () => showToast("STORAGE UNAVAILABLE // SESSION ONLY");
  GameState.load();
  updateTopCurrencies();
  updateGachaUI();
  CombatEngine.init();
  CombatEngine.setStartHandler(startSortie);
  CombatEngine.state.onDraftStart = openDraftModal;
  initSettings();

  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.addEventListener("click", () => switchScreen(btn.getAttribute("data-nav")));
  });

  const pullBtn = document.getElementById("pullBtn");
  pullBtn.addEventListener("click", () => {
    if (pullBtn.disabled || gachaRevealTimer) return;
    AudioEngine.ensure();
    const res = GameState.pullGacha();
    if (res.error) { showToast(res.error); updateGachaUI(); return; }

    updateTopCurrencies();
    updateGachaUI();
    pullBtn.disabled = true;

    const orb = document.getElementById("gachaOrb");
    const resultEl = document.getElementById("pullResult");
    const raritySpin = { common: 450, rare: 750, legendary: 1100 }[res.rarity] || 450;
    const spinMs = res.isNew ? raritySpin + 400 : raritySpin;
    orb.style.animationDuration = `${spinMs}ms`;
    orb.classList.remove("spin");
    void orb.offsetWidth;
    orb.classList.add("spin");
    resultEl.innerHTML = `<div class="note">FABRICATING ${RARITIES[res.rarity].name} FRAME...</div>`;

    AudioEngine.playBurstChord();
    const def = res.def;
    const reveal = res.isNew
      ? `<div class="name rar-${res.rarity}">${def.name}</div>
         <div class="rarity rar-${res.rarity}">${RARITIES[res.rarity].name} · NEW CHASSIS</div>
         <div class="note">STAT PREVIEW: ${def.baseMult}x MULT · ${def.baseHp} HP · ${def.baseReach} PX REACH</div>
         <div class="note">EQUIP IN ARMORY</div>`
      : `<div class="name rar-${res.rarity}">${def.name}</div>
         <div class="rarity rar-${res.rarity}">${RARITIES[res.rarity].name} · DUPLICATE</div>
         <div class="note">+${res.materialsGained} ALLOY SALVAGE</div>`;

    clearTimeout(gachaRevealTimer);
    gachaRevealTimer = setTimeout(() => {
      orb.classList.remove("spin");
      orb.style.animationDuration = "";
      resultEl.innerHTML = reveal;
      gachaRevealTimer = 0;
      updateGachaUI();
      showToast(res.isNew ? `NEW CHASSIS: ${def.name}` : `+${res.materialsGained} ALLOY SALVAGE`);
    }, spinMs);
  });

  document.getElementById("startBattleBtn").addEventListener("click", startSortie);
  document.getElementById("pauseBattleBtn").addEventListener("click", () => CombatEngine.setPaused(true));
  document.getElementById("resumeBattleBtn").addEventListener("click", () => CombatEngine.setPaused(false));
  document.getElementById("abortBattleBtn").addEventListener("click", () => {
    CombatEngine.abortToHangar();
    switchScreen("upgrade");
  });

  document.getElementById("resultCloseBtn").addEventListener("click", () => {
    document.getElementById("resultModal").classList.remove("active");
    switchScreen("upgrade");
  });

  renderHangar();
  AudioEngine.setPhase("MENU");
});