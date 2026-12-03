/**
 * 各開拓等級的耕地與牧場建議。
 *
 * 依「這個等級已經能做的海島產品」需要哪些作物、畜產素材來計算：
 * 每樣素材的權重 = Σ（產品需要的數量 × 產品基礎價值 ÷ 製作時數），越常用在高價產品的素材越值得多種、多養。
 * 種子與捕獸道具的開放等級參考 FFXIV Console Games Wiki；產品、材料、動物掉落取自繁中服遊戲資料。
 */
import CraftObjects from "@/data/cn/MJICraftworksObject.json";
import Pouch from "@/data/cn/MJIItemPouch.json";
import { Island, isRare, type Animal } from "./island";

interface Obj { Id: number; Name: string; Level: number; Time: number; Price: number; Ingredients: { Id: number; Count: number }[] }
interface PouchItem { Id: number; Name: string; Icon: number; Category: number }

const objs = (CraftObjects as Obj[]).filter(o => o.Name);
const pouch = Pouch as PouchItem[];

/** 種子開放等級：作物名稱 → 等級 */
export const SeedRanks: Record<string, number> = {
  "海島甘藍": 2, "海島南瓜": 2,
  "海島新薯": 5, "海島高山蘿蔔": 5,
  "海島莓果": 7, "海島洋蔥": 7, "海島番茄": 7, "海島小麥": 7, "海島玉米": 7, "海島小蘿蔔": 7,
  "海島紅彩椒": 11, "海島韭蔥": 11,
  "海島花豆": 14, "海島紅菜": 14, "海島茄子": 14, "海島櫛瓜": 14,
  "海島西瓜": 18, "海島甜新薯": 18, "海島花椰菜": 18, "海島水牛豆": 18,
};

/** 種子怎麼來 */
export function seedSource(rank: number) {
  return rank <= 5 ? "島上採集" : "向耕種小員購買";
}

/** 需要飛行才抓得到的動物（開拓等級 10 開放飛行） */
const FLY_ONLY = new Set<number>([27]);

export const Milestones = [2, 4, 5, 6, 7, 8, 10, 11, 14, 18];

export function capacity(rank: number) {
  return rank >= 7 ? 20 : rank >= 4 ? 10 : 5;
}

export function canCatch(a: Animal, rank: number) {
  const need = a.size === 1 ? 2 : a.size === 2 ? 6 : 8;
  if (rank < need) return false;
  if (FLY_ONLY.has(a.id) && rank < 10) return false;
  return true;
}

export interface MatUse {
  id: number;
  name: string;
  icon: number;
  weight: number;
  products: string[];
}

/** 這個等級能做的產品，對作物（4）或畜產素材（5）的需求 */
export function materialUse(rank: number, category: 4 | 5): MatUse[] {
  const map = new Map<number, MatUse>();
  for (const o of objs) {
    if (o.Level > rank) continue;
    for (const ing of o.Ingredients) {
      if (!ing.Count) continue;
      const p = pouch.find(x => x.Id === ing.Id);
      if (!p || p.Category !== category) continue;
      let m = map.get(p.Id);
      if (!m) map.set(p.Id, m = { id: p.Id, name: p.Name, icon: p.Icon, weight: 0, products: [] });
      m.weight += ing.Count * o.Price / o.Time;
      m.products.push(o.Name);
    }
  }
  return Array.from(map.values()).sort((a, b) => b.weight - a.weight);
}

/** 依權重分配名額：權重越高分到越多，前幾名至少 1 個 */
function allocate<T extends { weight: number }>(list: T[], slots: number): { item: T; n: number }[] {
  const pos = list.filter(x => x.weight > 0);
  if (!pos.length || slots <= 0) return [];
  const take = pos.slice(0, Math.min(pos.length, slots));
  const total = take.reduce((s, x) => s + x.weight, 0);
  const base = take.map(x => Math.max(1, Math.floor(x.weight / total * slots)));
  let used = base.reduce((s, n) => s + n, 0);
  // 超過就從權重低的扣，不足就從權重高的補
  for (let i = take.length - 1; used > slots && i >= 0; i--) {
    while (base[i] > 1 && used > slots) { base[i]--; used--; }
  }
  const rema = take.map((x, i) => ({ i, r: x.weight / total * slots - base[i] })).sort((a, b) => b.r - a.r);
  for (let k = 0; used < slots; k = (k + 1) % rema.length) { base[rema[k].i]++; used++; }
  return take.map((item, i) => ({ item, n: base[i] })).filter(x => x.n > 0);
}

export interface CropAdvice {
  crop: MatUse;
  plots: number;
  seedRank: number;
}

export function cropAdvice(rank: number) {
  const plots = capacity(rank);
  const avail = materialUse(rank, 4).filter(m => (SeedRanks[m.name] ?? 99) <= rank);
  const alloc = allocate(avail, plots);
  const newSeeds = Object.keys(SeedRanks).filter(n => SeedRanks[n] === rank);
  return {
    plots,
    items: alloc.map(a => ({ crop: a.item, plots: a.n, seedRank: SeedRanks[a.item.name] ?? 0 })) as CropAdvice[],
    newSeeds,
  };
}

export interface AnimalAdvice {
  animal: Animal;
  count: number;
  /** 一般掉落對應的素材 */
  leaving: MatUse;
  bonus?: MatUse;
}

/**
 * 牧場建議：依素材需求分配名額，每種素材挑「一般掉落是它、稀有掉落也有用」的動物；
 * 同分時優先選隨時都會出現、比較好抓的。
 */
export function animalAdvice(rank: number) {
  const slots = capacity(rank);
  const uses = materialUse(rank, 5);
  const useOf = (pouchId: number) => uses.find(u => u.id === itemToPouch(pouchId));
  const catchable = Island.animals.filter(a => canCatch(a, rank));

  const options = uses.map(u => {
    const cands = catchable
      .filter(a => itemToPouch(a.rewards[0].item) === u.id)
      .map(a => {
        const bonus = useOf(a.rewards[1].item);
        // 要等時間或天氣的動物比較難抓：稀有掉落要明顯比較有用才選它
        const score = (bonus?.weight ?? 0) * (isRare(a) ? 0.8 : 1) + (isRare(a) ? 0 : 0.01);
        return { a, bonus, score };
      })
      .sort((x, y) => y.score - x.score);
    return { use: u, best: cands[0], alts: cands.slice(1, 3) };
  }).filter(o => o.best);

  const alloc = allocate(options.map(o => ({ ...o, weight: o.use.weight })), slots);
  return {
    slots,
    items: alloc.map(x => ({
      animal: x.item.best!.a,
      count: x.n,
      leaving: x.item.use,
      bonus: x.item.best!.bonus,
      alts: x.item.alts.map(c => c.a),
    })),
  };
}

const pouchByItemName = new Map(pouch.map(p => [p.Name, p.Id]));
const itemNameById = new Map<number, string>();
for (const a of Island.animals) for (const r of a.rewards) itemNameById.set(r.item, r.name);

/** 遊戲物品 ID → 開拓包 ID（以名稱對應） */
function itemToPouch(itemId: number) {
  const name = itemNameById.get(itemId);
  return name ? pouchByItemName.get(name) ?? -1 : -1;
}
