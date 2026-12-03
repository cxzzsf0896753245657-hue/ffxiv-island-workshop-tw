/**
 * 攻略文字的關鍵字粗體：道具、工具、建築、地標、NPC、貨幣、任務名稱、開拓等級。
 * 回傳已跳脫的 HTML，只會加上 <strong class="kw">。
 */
import Island from "@/data/island.json";

const extra = [
  // 工具與捕獸道具
  "開拓用石斧", "開拓用石錘", "開拓用銅鏟", "開拓用銅鐮", "開拓用青銅魚叉", "開拓用十字鎬", "開拓用鐵斧",
  "開拓用鋼錘", "開拓用秘銀十字鎬", "開拓用鑿子", "捕獸網", "捕獸繩", "捕獸用睡眠球", "高級捕獸網", "高級捕獸繩", "高級捕獸用睡眠球",
  // 建築與設施
  "小島木屋", "開拓工坊", "囤貨倉庫", "耕地", "牧場", "空地", "尖尖山洞", "地標",
  // NPC
  "貓耳小員", "收購小員", "貿易小員", "聯絡小員", "監工小員", "管理小員", "魔法人偶", "無人島擺渡員 巴爾丁", "擺渡員",
  // 貨幣與系統
  "青船幣", "綠島幣", "工坊氣勢", "開拓經驗值", "開拓製作", "建造許可證書", "秘笈第十卷",
  "無人島果實飼料", "無人島蔬菜飼料", "無人島高級蔬菜飼料",
];

const names = new Set<string>(extra);
for (const g of (Island as any).gathering) names.add(g.name);
for (const l of (Island as any).landmarks) names.add(l.name);
for (const b of (Island as any).buildings) for (const m of b.mats) names.add(m.name);
for (const l of (Island as any).landmarks) for (const m of l.mats) names.add(m.name);

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

const sorted = Array.from(names).filter(n => n.length >= 2).sort((a, b) => b.length - a.length);
const kwRe = new RegExp(
  [
    "「[^」]{1,24}」",                      // 「任務名稱」「模式」
    "開拓等級\\s?\\d+(?:[～\\-–]\\d+)?",     // 開拓等級 5、開拓等級 12～15
    "Lv\\s?\\d+",
    "\\d+\\s?級",
    ...sorted.map(n => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
  ].join("|"),
  "g",
);

const cache = new Map<string, string>();

export function hl(text?: string | null): string {
  if (!text) return "";
  const hit = cache.get(text);
  if (hit != null) return hit;
  let out = "";
  let last = 0;
  kwRe.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = kwRe.exec(text)) !== null) {
    const i = m.index;
    out += esc(text.slice(last, i)) + '<strong class="kw">' + esc(m[0]) + "</strong>";
    last = i + m[0].length;
  }
  out += esc(text.slice(last));
  cache.set(text, out);
  return out;
}
