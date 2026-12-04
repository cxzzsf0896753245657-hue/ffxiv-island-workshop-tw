/**
 * 玩家攻略整理的牧場配置方案（動物 ID 對應繁中服動物名稱）。
 * 來源：FFXIVGuild「Island Sanctuary BEST Animal & Pasture Setups」、Icy Veins「Island Sanctuary Pasture Guide」。
 */
export interface PasturePreset {
  key: string;
  name: string;
  desc: string;
  slots: number;
  source: { name: string; url: string };
  /** [動物 ID, 隻數] */
  animals: [number, number][];
  /** 自由欄位數（攻略留給玩家自己選） */
  free?: number;
}

const Guild = { name: "FFXIVGuild", url: "https://ffxivguild.com/?p=13076" };
const Icy = { name: "Icy Veins", url: "https://www.icy-veins.com/ffxiv/island-sanctuary-pasture-guide" };

export const PasturePresets: PasturePreset[] = [
  {
    key: "icy-common",
    name: "只養一般動物（素材平均）",
    desc: "依工坊產品用到各種畜產素材的頻率分配，全部是一般動物，最容易湊齊。",
    slots: 20,
    source: Icy,
    animals: [[5, 2], [19, 1], [15, 2], [9, 2], [17, 3], [13, 1], [21, 1], [1, 2], [3, 3], [35, 2], [11, 1]],
  },
  {
    key: "guild-balance",
    name: "素材平均＋少量稀有",
    desc: "九種畜產素材都有穩定產量，搭配黑陸行鳥、樂園渡渡鳥、島嶼公山羊三種稀有動物，留 1 格自由選。",
    slots: 20,
    source: Guild,
    animals: [[5, 2], [19, 2], [9, 3], [17, 2], [7, 2], [13, 2], [11, 2], [16, 1], [12, 1], [22, 2]],
    free: 1,
  },
  {
    key: "icy-unique",
    name: "全部稀有動物（收藏向）",
    desc: "以收集稀有動物為主，每種一隻；不足的牛奶由原牛補上。素材產量比較不平均，建議平常多存一些牛奶和毛皮。",
    slots: 20,
    source: Icy,
    animals: [[39, 1], [28, 1], [26, 1], [38, 1], [29, 1], [30, 1], [32, 1], [27, 1], [31, 1], [25, 1], [37, 1], [36, 1], [41, 1], [43, 1], [42, 1], [40, 1], [2, 1], [19, 1], [6, 1], [13, 1]],
  },
  {
    key: "guild-10",
    name: "10 格：素材平均＋少量稀有",
    desc: "牧場還只有 10 格時，先每種一隻，盡量讓各種畜產素材都有；攻略列了 8 隻，剩下 2 格自由選。",
    slots: 10,
    source: Guild,
    animals: [[9, 1], [1, 1], [3, 1], [17, 1], [11, 1], [2, 1], [12, 1], [14, 1]],
    free: 2,
  },
];
