import { reactive, watch } from "vue";

/** 動物時鐘的個人設定：追蹤清單、牧場現有動物、出現提醒 */
const KEY = "MJIAnimalPref";

interface AnimalPref {
  /** 追蹤中的動物 ID */
  tracked: number[];
  /** 牧場現有動物：ID → 隻數 */
  owned: Record<string, number>;
  /** 追蹤的動物出現時發出通知 */
  notify: boolean;
}

function load(): AnimalPref {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const o = JSON.parse(raw);
      return {
        tracked: Array.isArray(o.tracked) ? o.tracked.filter((x: unknown) => typeof x === "number") : [],
        owned: o.owned && typeof o.owned === "object" ? o.owned : {},
        notify: !!o.notify,
      };
    }
  } catch (e) { /* ignore */ }
  return { tracked: [], owned: {}, notify: false };
}

export const animalPref = reactive(load());

watch(animalPref, (v) => {
  try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* ignore */ }
}, { deep: true });

export const PASTURE_MAX = 20;

export function isTracked(id: number) {
  return animalPref.tracked.indexOf(id) >= 0;
}

export function toggleTracked(id: number) {
  const i = animalPref.tracked.indexOf(id);
  if (i >= 0) animalPref.tracked.splice(i, 1);
  else animalPref.tracked.push(id);
}

export function ownedCount(id: number) {
  return animalPref.owned[String(id)] ?? 0;
}

export function setOwned(id: number, n: number) {
  const v = Math.max(0, Math.min(PASTURE_MAX, Math.round(n)));
  if (v === 0) delete animalPref.owned[String(id)];
  else animalPref.owned[String(id)] = v;
}

export function ownedTotal() {
  return Object.keys(animalPref.owned).reduce((s, k) => s + (animalPref.owned[k] ?? 0), 0);
}
