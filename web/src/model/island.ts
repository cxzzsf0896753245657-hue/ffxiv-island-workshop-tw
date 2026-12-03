/**
 * 無人島資料：採集素材、動物、建築、遠征探索。
 * 名稱、圖示、材料與開拓等級取自繁中服遊戲資料；
 * 採集範圍與稀有動物的出現條件為玩家整理的資料（參考 wrd.ffsusu.com）。
 */
import raw from "@/data/island.json";
import mapUrl from "@/assets/island/map.jpg";
import { pad } from "./eorzea";

export interface IconItem {
  name: string;
  icon: number;
}

export interface GatherItem extends IconItem {
  item: number;
  tool: string;
  sort: number;
  areas: { x: number; y: number }[];
  cave: boolean;
  /** 可以採集的開拓等級（工具、山洞等條件都滿足的最低等級） */
  rank: number;
  /** 除了工具以外的額外條件 */
  need?: string;
}

export interface Animal {
  id: number;
  name: string;
  /** 1 小、2 中、3 大 */
  size: number;
  rewards: (IconItem & { item: number })[];
  icon: number;
  /** 遊戲資料的稀有度：1 一般、2 條件出現、3 稀有 */
  rarity: number;
  sort: number;
  x: number | null;
  y: number | null;
  spawn: number | null;
  duration: number | null;
  weather: number | null;
}

export interface MatCount extends IconItem {
  pouch: number;
  count: number;
}

export interface Building {
  key: string;
  rank?: number;
  /** 地標的取得方式：build 直接建造、exchange 兌換許可證書、quest 任務獎勵的許可證書 */
  how?: string;
  name: string;
  mats: MatCount[];
}

export interface Expedition {
  area: string;
  rare: IconItem & { pouch: number };
  mats: (IconItem & { pouch: number })[];
}

export const Island = raw as unknown as {
  ranks: { rank: number; exp: number }[];
  buildings: Building[];
  landmarks: Building[];
  expeditions: Expedition[];
  gathering: GatherItem[];
  animals: Animal[];
  weather: Record<string, { name: string; icon: number }>;
  caveEntrance: { x: number; y: number };
  caveName: string;
};

export const MapImage = mapUrl;

/** 地圖圖片涵蓋的遊戲座標範圍（官方地圖 2048px 中裁切 280–1800） */
const CROP_FROM = 280;
const CROP_SIZE = 1520;

/** 遊戲座標 → 地圖圖片上的百分比位置 */
export function coordToPercent(x: number, y: number) {
  const px = (x - 1) / 41 * 2048;
  const py = (y - 1) / 41 * 2048;
  return {
    left: (px - CROP_FROM) / CROP_SIZE * 100,
    top: (py - CROP_FROM) / CROP_SIZE * 100,
  };
}

/** 採集範圍圓圈的直徑（佔地圖寬度百分比） */
export const AREA_DIAMETER = 58 * (1486 / 584) / CROP_SIZE * 100;

const icons = import.meta.glob("@/assets/island/0*.png", { eager: true, import: "default" }) as Record<string, string>;

/** 動物、天氣圖示的網址 */
export function islandIcon(id: number): string {
  const name = pad(id, 6) + ".png";
  const key = Object.keys(icons).find(k => k.endsWith("/" + name));
  return key ? icons[key] : "";
}

/** 開拓工具的開放等級（玩家整理的資料，參考 FFXIV Console Games Wiki） */
export const ToolRanks: Record<string, number> = {
  "空手": 1,
  "開拓用石斧": 1,
  "開拓用石錘": 3,
  "開拓用銅鏟": 5,
  "開拓用銅鐮": 6,
  "開拓用青銅魚叉": 7,
  "開拓用十字鎬": 8,
  "開拓用鐵斧": 9,
  "開拓用鋼錘": 13,
  "開拓用秘銀十字鎬": 17,
  "開拓用鑿子": 17,
};

export const SizeNames = ["", "小型", "中型", "大型"];
export const SizeTools = ["", "捕獸網", "捕獸繩", "睡眠球"];

export function weatherName(id: number | null | undefined) {
  if (id == null) return "";
  return Island.weather[String(id)]?.name ?? "";
}

export function weatherIcon(id: number | null | undefined) {
  if (id == null) return "";
  const w = Island.weather[String(id)];
  return w ? islandIcon(w.icon) : "";
}

/** 稀有動物：有出現時間或天氣條件 */
export function isRare(a: Animal) {
  return a.spawn != null || a.weather != null;
}
