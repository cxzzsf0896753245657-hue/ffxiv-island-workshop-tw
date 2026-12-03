/**
 * 艾歐澤亞時間（ET）與無人島天氣預報。
 * 1 個 ET 小時 = 175 秒現實時間；天氣每 8 個 ET 小時（23 分 20 秒）變化一次。
 */

/** 補零 */
export function pad(n: number | string, len = 2) {
  let s = String(n);
  while (s.length < len) s = "0" + s;
  return s;
}

export const ET_HOUR_MS = 175 * 1000;
export const ET_DAY_MS = ET_HOUR_MS * 24;
export const WEATHER_PERIOD_MS = ET_HOUR_MS * 8;

/** 無人島的天氣機率（WeatherRate 148）：[天氣 ID, 機率] */
const ISLAND_RATES: [number, number][] = [
  [1, 25], // 碧空
  [2, 45], // 晴朗
  [3, 10], // 陰雲
  [7, 10], // 小雨
  [4, 5],  // 薄霧
  [8, 5],  // 暴雨
];

/** 現實時間 → ET 時與分 */
export function eorzeaTime(ms: number = Date.now()) {
  const etMs = ms * (3600 / 175);
  const totalMin = Math.floor(etMs / 60000);
  return { hour: Math.floor(totalMin / 60) % 24, minute: totalMin % 60 };
}

/** 指定 ET 小時（0–23.99）在現實時間的毫秒數，從 ms 所在的 ET 日起算 */
export function etDayStart(ms: number) {
  return Math.floor(ms / ET_DAY_MS) * ET_DAY_MS;
}

function weatherTarget(ms: number) {
  const unix = Math.floor(ms / 1000);
  const bell = Math.floor(unix / 175);
  const increment = (bell + 8 - (bell % 8)) % 24;
  const totalDays = Math.floor(unix / 4200);
  const base = (totalDays * 100 + increment) >>> 0;
  const step1 = ((base << 11) ^ base) >>> 0;
  const step2 = ((step1 >>> 8) ^ step1) >>> 0;
  return step2 % 100;
}

/** 某個時間點的無人島天氣 ID */
export function islandWeather(ms: number): number {
  const t = weatherTarget(ms);
  let acc = 0;
  for (const [id, rate] of ISLAND_RATES) {
    acc += rate;
    if (t < acc) return id;
  }
  return ISLAND_RATES[ISLAND_RATES.length - 1][0];
}

/** 天氣區段的開始時間 */
export function weatherPeriodStart(ms: number) {
  return Math.floor(ms / WEATHER_PERIOD_MS) * WEATHER_PERIOD_MS;
}

export interface WeatherSlot {
  start: number;
  end: number;
  weather: number;
}

/** 從 ms 所在區段起，往後 count 個天氣區段 */
export function islandForecast(ms: number, count: number): WeatherSlot[] {
  const out: WeatherSlot[] = [];
  let s = weatherPeriodStart(ms);
  for (let i = 0; i < count; i++) {
    out.push({ start: s, end: s + WEATHER_PERIOD_MS, weather: islandWeather(s) });
    s += WEATHER_PERIOD_MS;
  }
  return out;
}

export interface SpawnRule {
  /** 出現的 ET 小時（含），未設定表示不限時間 */
  spawn?: number | null;
  /** 持續的 ET 小時數 */
  duration?: number | null;
  /** 需要的天氣 ID，未設定表示不限天氣 */
  weather?: number | null;
}

export interface SpawnWindow {
  start: number;
  end: number;
}

/**
 * 找出從 from 起的下一個（或目前的）出現時段。
 * 時間與天氣兩個條件都有時，取兩者重疊的部分。
 */
export function nextSpawn(rule: SpawnRule, from: number = Date.now(), searchHours = 24 * 30): SpawnWindow | null {
  const hasTime = rule.spawn != null;
  const hasWeather = rule.weather != null;
  if (!hasTime && !hasWeather) return null;
  const dur = (rule.duration ?? 3) * ET_HOUR_MS;
  const limit = from + searchHours * 3600 * 1000;

  // 逐個候選區間檢查：時間條件以 ET 日為週期，天氣條件以 8 ET 小時為週期
  if (hasTime) {
    let day = etDayStart(from) - ET_DAY_MS;
    while (day < limit) {
      const s = day + (rule.spawn as number) * ET_HOUR_MS;
      const e = s + dur;
      if (e > from) {
        if (!hasWeather) return { start: s, end: e };
        // 在時段內找出符合天氣的部分
        let p = weatherPeriodStart(s);
        let ws = -1;
        let we = -1;
        while (p < e) {
          if (islandWeather(p) === rule.weather) {
            const a = Math.max(p, s);
            const b = Math.min(p + WEATHER_PERIOD_MS, e);
            if (ws < 0) ws = a;
            we = b;
          } else if (ws >= 0) {
            break;
          }
          p += WEATHER_PERIOD_MS;
        }
        if (ws >= 0 && we > from) return { start: ws, end: we };
      }
      day += ET_DAY_MS;
    }
    return null;
  }

  // 只有天氣條件：找連續的同天氣區段
  let p = weatherPeriodStart(from);
  while (p < limit) {
    if (islandWeather(p) === rule.weather) {
      let e = p + WEATHER_PERIOD_MS;
      while (islandWeather(e) === rule.weather) e += WEATHER_PERIOD_MS;
      return { start: p, end: e };
    }
    p += WEATHER_PERIOD_MS;
  }
  return null;
}

/** 毫秒 → 「1 小時 5 分」「12 分 30 秒」 */
export function formatDuration(ms: number) {
  if (ms < 0) ms = 0;
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h} 小時 ${m} 分`;
  if (m > 0) return `${m} 分 ${pad(sec)} 秒`;
  return `${sec} 秒`;
}

/** 現實時間 → 「14:05」 */
export function formatClock(ms: number) {
  const d = new Date(ms);
  return pad(d.getHours()) + ":" + pad(d.getMinutes());
}

export function formatEt(hour: number, minute = 0) {
  return pad(hour) + ":" + pad(minute);
}
