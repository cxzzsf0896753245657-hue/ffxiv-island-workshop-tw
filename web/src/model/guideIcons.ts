/** 開拓攻略用的遊戲圖示（取自遊戲資料的圖示編號，圖檔來源 xivapi） */
const files = import.meta.glob(["@/assets/guide/*.png", "@/assets/landmark/*.png"], { eager: true, import: "default" }) as Record<string, string>;

export function guideIcon(id?: number): string {
  if (!id) return "";
  const name = ("000000" + id).slice(-6) + ".png";
  const key = Object.keys(files).find(k => k.endsWith("/" + name));
  return key ? files[key] : "";
}

/** 模式圖示（MJIHudMode） */
export const ModeIcons: Record<string, number> = {
  "自由": 82041, "收穫": 82042, "播種": 82043, "澆水": 82044, "剷除": 82045,
  "餵食": 82046, "寵愛": 82047, "招呼": 82048, "捕獸": 82049,
};

/** 建築圖示（MJIBuilding／MJILandmark），用名稱前綴比對 */
const BuildingIcons: Record<string, number> = {
  "小島木屋 I": 53919, "小島木屋 II": 53920, "小島木屋 III": 53921, "小島木屋 IV": 53928, "小島木屋 V": 53936,
  "開拓工坊 I": 53916, "開拓工坊 II": 53917, "開拓工坊 III": 53918, "開拓工坊 IV": 53929, "開拓工坊 V": 53937,
  "囤貨倉庫 I": 53922, "囤貨倉庫 II": 53923, "囤貨倉庫 III": 53924, "囤貨倉庫 IV": 53930, "囤貨倉庫 V": 53938,
  "風車": 53914, "樹屋": 53911, "溫泉小屋": 53910, "燈塔": 53913, "獺獺噴泉": 53912, "小島庭園": 53927,
  "船景跳跳樂": 53931, "小島發條鐘樓": 53932, "小島魔法樹": 53943, "小島聖堂": 53942,
  "空地": 53915, "牧場": 53925, "耕地": 53926,
};

export function buildingIcon(name: string): number | undefined {
  return BuildingIcons[name];
}

/** 開拓工具與捕獸道具 */
const ToolIcons: Record<string, number> = {
  "石斧": 23713, "石錘": 23712, "銅鏟": 23716, "銅鐮": 38151, "青銅魚叉": 23718, "十字鎬": 38001,
  "鐵斧": 38121, "鋼錘": 23734, "秘銀十字鎬": 38027, "鑿子": 23739,
  "捕獸網": 23717, "捕獸繩": 23720, "捕獸用睡眠球": 23721,
  "高級捕獸網": 23742, "高級捕獸繩": 23737, "高級捕獸用睡眠球": 23736,
};

export function toolIcon(name: string): number | undefined {
  const n = name.replace(/^開拓用/, "").replace(/（.*$/, "");
  return ToolIcons[n];
}

export const ItemIcons = {
  fruitFeed: 23710, vegFeed: 27555, premiumFeed: 23711,
  pumpkinSeed: 23702, cabbageSeed: 23703,
  blue: 65096, green: 65097, device: 23722, farmDevice: 23724, pastureDevice: 23723, permit: 26189,
};
