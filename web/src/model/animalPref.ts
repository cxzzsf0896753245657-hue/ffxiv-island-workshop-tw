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
  /** 每種動物吃的飼料：ID → 飼料種類 */
  feed: Record<string, FeedKey>;
  /** 飼料庫存 */
  stock: Record<FeedKey, number>;
  /** 每天換日時自動扣除飼料 */
  autoDeduct: boolean;
  /** 最後一次扣除對應的換日時間（毫秒） */
  lastDeduct: number;
  /** 委託飼養中（每隻每天 10 青船幣） */
  caretaker: boolean;
  /** 最近的扣除紀錄（新的在前） */
  log: FeedLog[];
}

export type FeedKey = "sweet" | "green" | "premium" | "none";

export interface FeedLog {
  time: number;
  used: Partial<Record<FeedKey, number>>;
  short: Partial<Record<FeedKey, number>>;
}

function num(v: unknown) {
  const n = Number(v);
  return isFinite(n) && n > 0 ? Math.floor(n) : 0;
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
        feed: o.feed && typeof o.feed === "object" ? o.feed : {},
        stock: { sweet: num(o.stock?.sweet), green: num(o.stock?.green), premium: num(o.stock?.premium), none: 0 },
        autoDeduct: !!o.autoDeduct,
        lastDeduct: num(o.lastDeduct),
        caretaker: !!o.caretaker,
        log: Array.isArray(o.log) ? o.log.slice(0, 14) : [],
      };
    }
  } catch (e) { /* ignore */ }
  return { tracked: [], owned: {}, notify: false, feed: {}, stock: { sweet: 0, green: 0, premium: 0, none: 0 }, autoDeduct: false, lastDeduct: 0, caretaker: false, log: [] };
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
