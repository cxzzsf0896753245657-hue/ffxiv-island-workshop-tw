/** 依開拓等級判斷內容是否已開放 */
import { Island } from "./island";

/** 捕捉動物需要的道具開放等級：小型 捕獸網 2、中型 捕獸繩 6、大型 睡眠球 8 */
export const CaptureRanks: Record<number, number> = { 1: 2, 2: 6, 3: 8 };

export function animalRank(size: number) {
  return CaptureRanks[size] ?? 1;
}

export const MaxRank = Island.ranks[Island.ranks.length - 1].rank;

/** 從 RouterView 傳進來的 solver 取得使用者設定的開拓等級 */
export function userRank(solver: any): number {
  const v = solver?.config?.level;
  return typeof v === "number" && v > 0 ? v : MaxRank;
}
