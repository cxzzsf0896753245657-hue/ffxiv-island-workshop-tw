/**
 * 牧場飼料：每隻動物每天吃一份飼料，在每天的換日時間（台灣時間 16:00，UTC 08:00）扣除庫存。
 * 這個頁面沒開著的時候不會扣，下次打開時會把錯過的天數一次補扣。
 */
import { animalPref, type FeedKey, type FeedLog } from "./animalPref";
import { islandIcon } from "./island";

export const DAY_MS = 24 * 3600 * 1000;
/** 換日時間：UTC 08:00 */
const RESET_OFFSET = 8 * 3600 * 1000;

export const CARETAKER_FEE = 10;

export interface FeedDef {
  key: FeedKey;
  name: string;
  icon: number;
  effect: string;
}

export const Feeds: FeedDef[] = [
  { key: "sweet", name: "無人島果實飼料", icon: 23710, effect: "心情 +1 階，最多到「普通」" },
  { key: "green", name: "無人島蔬菜飼料", icon: 27555, effect: "心情 +2 階，最多到「良好」" },
  { key: "premium", name: "無人島高級蔬菜飼料", icon: 23711, effect: "心情 +2 階，最多到「極佳」" },
];

export const FeedOptions: { key: FeedKey; name: string }[] = [
  { key: "none", name: "不餵" },
  { key: "premium", name: "高級蔬菜飼料" },
  { key: "green", name: "蔬菜飼料" },
  { key: "sweet", name: "果實飼料" },
];

export function feedIcon(key: FeedKey) {
  const f = Feeds.find(x => x.key === key);
  return f ? islandIcon(f.icon) : "";
}

export function feedName(key: FeedKey) {
  return Feeds.find(x => x.key === key)?.name ?? "不餵";
}

/** 某個時間點之前（含）最近一次換日 */
export function lastReset(ms: number) {
  return Math.floor((ms - RESET_OFFSET) / DAY_MS) * DAY_MS + RESET_OFFSET;
}

export function nextReset(ms: number) {
  return lastReset(ms) + DAY_MS;
}

export function feedOf(id: number | string): FeedKey {
  // 預設不使用飼料，使用者自己選了才算
  return animalPref.feed[String(id)] ?? "none";
}

/** 每天需要的飼料量 */
export function dailyNeed(): Record<FeedKey, number> {
  const need: Record<FeedKey, number> = { sweet: 0, green: 0, premium: 0, none: 0 };
  for (const k of Object.keys(animalPref.owned)) {
    need[feedOf(k)] += animalPref.owned[k] ?? 0;
  }
  return need;
}

/** 庫存還夠扣幾次（每天一次）；不需要的飼料回傳 Infinity */
export function daysLeft(key: FeedKey) {
  const need = dailyNeed()[key];
  if (!need) return Infinity;
  return Math.floor((animalPref.stock[key] ?? 0) / need);
}

export function setAutoDeduct(on: boolean, now = Date.now()) {
  animalPref.autoDeduct = on;
  if (on) animalPref.lastDeduct = lastReset(now);
}

/**
 * 補扣錯過的換日。回傳這次新增的扣除紀錄（有不足的才需要提醒）。
 */
export function processFeed(now = Date.now()): FeedLog[] {
  if (!animalPref.autoDeduct) return [];
  if (!animalPref.lastDeduct) {
    animalPref.lastDeduct = lastReset(now);
    return [];
  }
  const added: FeedLog[] = [];
  let r = animalPref.lastDeduct + DAY_MS;
  let guard = 0;
  while (r <= now && guard++ < 90) {
    const need = dailyNeed();
    const log: FeedLog = { time: r, used: {}, short: {} };
    for (const f of Feeds) {
      const n = need[f.key];
      if (!n) continue;
      const have = animalPref.stock[f.key] ?? 0;
      const use = Math.min(have, n);
      animalPref.stock[f.key] = have - use;
      log.used[f.key] = use;
      if (n > have) log.short[f.key] = n - have;
    }
    if (Object.keys(log.used).length) {
      animalPref.log.unshift(log);
      added.push(log);
    }
    animalPref.lastDeduct = r;
    r += DAY_MS;
  }
  if (animalPref.log.length > 14) animalPref.log.splice(14);
  return added;
}

/** 有不足的紀錄發瀏覽器通知 */
export function notifyShortage(logs: FeedLog[]) {
  const bad = logs.filter(l => Object.keys(l.short).length);
  if (!bad.length || typeof Notification === "undefined" || Notification.permission !== "granted") return;
  const last = bad[0];
  const parts = Feeds.filter(f => last.short[f.key]).map(f => `${f.name} 少 ${last.short[f.key]} 個`);
  try {
    new Notification("牧場飼料不夠了", { body: parts.join("、") + "，有些動物今天沒吃到。", tag: "mji-feed-" + last.time });
  } catch (e) { /* ignore */ }
}

/** 預警：下一次換日就不夠扣的飼料 */
export function lowFeeds(): FeedDef[] {
  return Feeds.filter(f => daysLeft(f.key) < 1);
}
