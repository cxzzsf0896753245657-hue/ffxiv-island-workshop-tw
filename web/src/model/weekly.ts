import HistoryPattern from "@/data/pattern.json";
import { FromShareCode } from "./share";

/**
 * 無人島週次：以 2022-08-23 16:00 (GMT+8) 的每週重置為第 0 週。
 * 遊戲的需求趨勢每 100 週循環一次，內建表依週次取用。
 */
const WEEK_ZERO = 1661241600000;
const WEEK_MS = 7 * 24 * 3600 * 1000;

export function weekOf(time: number = Date.now()): number {
  return Math.floor((time - WEEK_ZERO) / WEEK_MS);
}

/** 下一次每週重置的時間（毫秒） */
export function nextResetTime(time: number = Date.now()): number {
  return WEEK_ZERO + (weekOf(time) + 1) * WEEK_MS;
}

/** 指定週次的內建分享碼 */
export function shareCodeOfWeek(week: number): string {
  const n = HistoryPattern.length;
  return HistoryPattern[((week % n) + n) % n];
}

/** 解析分享碼：[受歡迎度模式, 各物品需求趨勢] */
export function parseShareCode(code: string): [number, number[]] {
  const binary = FromShareCode(code);
  const patterns: number[] = [];
  for (let i = 1; i < binary.length; i++) {
    patterns[(i - 1) * 2] = binary[i] & 0x0F;
    patterns[(i - 1) * 2 + 1] = (binary[i] & 0xF0) >> 4;
  }
  return [binary[0], patterns];
}
