import { SAVE_KEY, PULL_COST, MAX_LEVEL, RARITIES, MECH_POOL } from "./config.js";

const clampLevel = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(0, Math.min(MAX_LEVEL, Math.floor(n))) : 0;
};

const clampCurrency = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
};

const readFinite = (v, fallback = NaN) => {
  if (typeof v !== "number" && typeof v !== "string") return fallback;
  if (typeof v === "string" && v.trim() === "") return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

const readBool = (v, fallback) => (typeof v === "boolean" ? v : fallback);

function sanitizeSettings(raw, defaults) {
  const src = raw && typeof raw === "object" ? raw : {};
  return {
    reducedMotion: readBool(src.reducedMotion, defaults.reducedMotion),
    scanlines: readBool(src.scanlines, defaults.scanlines),
    sound: readBool(src.sound, defaults.sound),
    volume: Math.max(0, Math.min(100, Math.round(readFinite(src.volume, defaults.volume))))
  };
}

export const GameState = {
  data: null,
  storageAvailable: true,
  storageWarned: false,
  onStorageWarning: null,

  defaultData() {
    return {
      coins: 400,
      materials: 20,
      owned: {
        seraph: { multLevel: 0, hpLevel: 0, reachLevel: 0 }
      },
      selectedMech: "seraph",
      bestScore: 0,
      settings: {
        reducedMotion: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || false,
        scanlines: true,
        sound: true,
        volume: 60
      }
    };
  },

  warnStorageUnavailable() {
    if (this.storageWarned) return;
    this.storageWarned = true;
    if (typeof this.onStorageWarning === "function") this.onStorageWarning();
  },

  load() {
    const defaults = this.defaultData();
    let parsed = null;
    if (this.storageAvailable !== false) {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (raw) {
          try {
            parsed = JSON.parse(raw) || {};
          } catch {
            // Corrupt save payload: ignore and fall back to defaults.
            parsed = null;
          }
        }
      } catch {
        // Storage blocked/unavailable: keep save data in memory only.
        this.storageAvailable = false;
        this.warnStorageUnavailable();
        parsed = null;
      }
    }

    if (parsed && typeof parsed === "object") {
      const rawCoins = readFinite(parsed.coins, readFinite(parsed.Credits ?? parsed.credits, defaults.coins));
      const rawMaterials = readFinite(parsed.materials, readFinite(parsed.Alloy ?? parsed.alloy, defaults.materials));
      const rawOwned = parsed.owned && typeof parsed.owned === "object" ? parsed.owned : {};
      const owned = {};
      for (const def of MECH_POOL) {
        const src = rawOwned[def.id] ?? (def.id === "seraph" ? rawOwned.m1 : undefined);
        if (!src || typeof src !== "object") continue;
        owned[def.id] = {
          multLevel: clampLevel(src.multLevel),
          hpLevel: clampLevel(src.hpLevel),
          reachLevel: clampLevel(src.reachLevel)
        };
      }
      this.data = {
        ...defaults,
        ...parsed,
        coins: clampCurrency(rawCoins),
        materials: clampCurrency(rawMaterials),
        bestScore: Number.isFinite(parsed.bestScore) ? Math.max(0, parsed.bestScore) : 0,
        owned,
        settings: sanitizeSettings(parsed.settings, defaults.settings)
      };
    } else {
      this.data = defaults;
    }

    if (!this.data.owned || Object.keys(this.data.owned).length === 0) {
      this.data.owned = defaults.owned;
    }
    const validSelected = MECH_POOL.some(m => m.id === this.data.selectedMech)
      && !!this.data.owned[this.data.selectedMech];
    if (!validSelected) {
      this.data.selectedMech = this.data.owned.seraph
        ? "seraph"
        : (MECH_POOL.find(m => !!this.data.owned[m.id])?.id || "seraph");
    }
  },

  save() {
    if (this.storageAvailable === false) return;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
    } catch {
      this.storageAvailable = false;
      this.warnStorageUnavailable();
    }
  },

  getMechDef(id) {
    return MECH_POOL.find(m => m.id === id) || MECH_POOL[0];
  },

  getEffectiveStats(id) {
    const def = this.getMechDef(id);
    const st = this.data.owned[id];
    if (!def || !st) return null;
    return {
      def,
      st,
      scoreMult: +(def.baseMult + st.multLevel * 0.25).toFixed(2),
      maxHp: def.baseHp + st.hpLevel * 20,
      bladeReach: (def.baseReach || 64) + st.reachLevel * 12,
      tier: Math.max(st.multLevel, st.hpLevel, st.reachLevel)
    };
  },

  upgradeCost(level) {
    return 10 + level * 15;
  },

  doUpgrade(id, statKey) {
    const st = this.data.owned[id];
    if (!st) return false;
    const cur = st[statKey + "Level"];
    if (cur >= MAX_LEVEL) return false;
    const cost = this.upgradeCost(cur);
    if (this.data.materials < cost) return false;

    this.data.materials -= cost;
    st[statKey + "Level"]++;
    this.save();
    return true;
  },

  /* Refunds all spent Alloy on the selected Mech and resets levels to 0 */
  resetUpgrades(id) {
    const st = this.data.owned[id];
    if (!st) return 0;

    let refunded = 0;
    for (const key of ["multLevel", "hpLevel", "reachLevel"]) {
      const lvl = st[key] || 0;
      for (let i = 0; i < lvl; i++) {
        refunded += this.upgradeCost(i);
      }
      st[key] = 0;
    }

    if (refunded > 0) {
      this.data.materials += refunded;
      this.save();
    }
    return refunded;
  },

  pullGacha() {
    if (this.data.coins < PULL_COST) return { error: "INSUFFICIENT CREDITS" };
    this.data.coins -= PULL_COST;

    const total = Object.values(RARITIES).reduce((s, r) => s + r.weight, 0);
    let roll = Math.random() * total;
    let rarity = "common";
    for (const [k, r] of Object.entries(RARITIES)) {
      roll -= r.weight;
      if (roll <= 0) { rarity = k; break; }
    }

    const pool = MECH_POOL.filter(m => m.rarity === rarity);
    const def = pool[Math.floor(Math.random() * pool.length)];
    const isNew = !this.data.owned[def.id];
    let materialsGained = 0;

    if (isNew) {
      // Register in Armory only; keep selectedMech untouched so the player equips it deliberately.
      this.data.owned[def.id] = { multLevel: 0, hpLevel: 0, reachLevel: 0 };
    } else {
      materialsGained = RARITIES[rarity].dupMat ?? 15;
      this.data.materials += materialsGained;
    }

    this.save();
    return { def, rarity, isNew, materialsGained };
  }
};