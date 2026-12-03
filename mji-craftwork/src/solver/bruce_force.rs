use crate::{
    data::{CraftworkInfo, IDataRepo, RecipeState},
    simulator::{simulate, simulate_multi_batch},
};

use super::{Batch, BatchWithBatch, SolverCtx, SolverSingle, SolverWithBatch};

/// Bruce Force 暴力搜索
///
/// 此方法通过对解空间做暴力遍历，得到所有情况的收益值。故其解一定正确。
pub struct BFSolver {}

impl SolverSingle for BFSolver {
    fn solve_fn<'a, T>(
        &mut self,
        ctx: &SolverCtx<'a, T>,
        demands: &[i8],
        workers: u8,
        mut cb: impl FnMut(&Batch),
    ) where
        T: IDataRepo,
    {
        let mut info = ctx.info.clone();
        if workers != 0 {
            info.workers = workers;
        }

        self.solve_sub(ctx, demands, Batch::new(), info, &mut cb);
    }

    fn best_fast<'a, T>(&mut self, ctx: &SolverCtx<'a, T>, demands: &[i8], workers: u8) -> Batch
    where
        T: IDataRepo,
    {
        self.solve_best_pruned(ctx, demands, workers)
    }

    fn enum_threshold<'a, T>(
        &mut self,
        ctx: &SolverCtx<'a, T>,
        demands: &[i8],
        workers: u8,
        threshold: u16,
        max_factor: f32,
        mut cb: impl FnMut(&Batch),
    ) where
        T: IDataRepo,
    {
        self.solve_fn_threshold(ctx, demands, workers, threshold, max_factor, &mut cb)
    }
}

impl BFSolver {
    /// 新建一个暴力搜索
    pub fn new() -> Self {
        Self {}
    }

    fn solve_sub<'a, T>(
        &mut self,
        ctx: &SolverCtx<'a, T>,
        demands: &[i8],
        current: Batch,
        mut info: CraftworkInfo,
        cb: &mut impl FnMut(&Batch),
    ) where
        T: IDataRepo,
    {
        let last = current.last();
        let first_batch = last == 0;
        let last = ctx.repo.recipe(last as usize);
        let remain = ctx.limit.time - current.get_time();

        // 连击开始后即增加干劲
        if !first_batch {
            info = info.next()
        }

        ctx.repo.foreach(|r| {
            if r.craft_time == 0 || remain < r.craft_time {
                return;
            }
            if !ctx.limit.check(r) || last.id == r.id {
                return;
            }
            // 连击过滤
            let batch_check = first_batch
                || (last.theme1 != 0 && (last.theme1 == r.theme1 || last.theme1 == r.theme2))
                || (last.theme2 != 0 && (last.theme2 == r.theme1 || last.theme2 == r.theme2))
                || (last.theme1 == 0 && last.theme2 == 0);
            if !batch_check {
                return;
            }

            let id = r.id as usize;
            let s = ctx.repo.state(id, demands[id]);
            let demand_sub = current.get_produce(s.id()) * info.workers;
            let val = simulate(&info, &s, demand_sub);
            let current = current.push(r.id, val, r.cost, r.craft_time);

            if current.get_time() > ctx.limit.time - 4 {
                // 当前工序结束
                cb(&current);
            } else {
                self.solve_sub(ctx, demands, current, info, cb)
            }
        });
    }
}

impl SolverWithBatch for BFSolver {
    fn solve_fn<'a, T>(
        &mut self,
        ctx: &SolverCtx<'a, T>,
        set: &[(u8, [u8; 6])],
        demands: &[i8],
        workers: u8,
        filter: impl Fn(&[Option<RecipeState>; 6]) -> bool,
        mut cb: impl FnMut(&BatchWithBatch),
    ) where
        T: IDataRepo,
    {
        // 准备计算状态
        let mut recipes = vec![];
        for (num, seq) in set {
            let mut arr = [None; 6];
            for i in 0..seq.len() {
                let id = seq[i] as usize;
                arr[i] = match id {
                    0 => None,
                    _ => Some(ctx.repo.state(id, demands[id])),
                }
            }
            recipes.push((num.clone(), arr));
        }
        recipes.push((workers, [None; 6]));

        let mut pos = 0;
        let mut sum_time = 0;
        loop {
            // 需要改的recipe
            let recipe = &mut recipes[set.len()].1;
            {
                let mut curr_id = match recipe[pos] {
                    None => 0,
                    Some(r) => r.id() as usize,
                };

                sum_time -= ctx.repo.recipe(curr_id).craft_time;

                while curr_id < ctx.repo.recipe_len() {
                    curr_id += 1;
                    if curr_id >= ctx.repo.recipe_len() {
                        break;
                    }

                    let r = ctx.repo.recipe(curr_id);
                    // println!("recp: {}", r.id);

                    let last = match pos {
                        0 => 0,
                        _ => match recipe[pos - 1] {
                            None => 0,
                            Some(r) => r.id() as usize,
                        },
                    };
                    let last = ctx.repo.recipe(last);

                    // 时间过滤
                    if r.craft_time == 0 || sum_time + r.craft_time > ctx.limit.time as u8 {
                        continue;
                    }
                    if !ctx.limit.check(r) || last.id == r.id {
                        continue;
                    }
                    // 连击过滤
                    let batch_check = pos == 0
                        || (last.theme1 != 0
                            && (last.theme1 == r.theme1 || last.theme1 == r.theme2))
                        || (last.theme2 != 0
                            && (last.theme2 == r.theme1 || last.theme2 == r.theme2))
                        || (last.theme1 == 0 && last.theme2 == 0);
                    if !batch_check {
                        continue;
                    }

                    sum_time += r.craft_time;
                    recipe[pos] = Some(ctx.repo.state(curr_id, demands[curr_id]));
                    break;
                }

                // 当前如果在末尾，说明本循环结束，返回上一级
                if curr_id >= ctx.repo.recipe_len() {
                    if pos == 0 {
                        break; // 完全结束了
                    }
                    recipe[pos] = None;
                    pos -= 1;
                    continue;
                }
            }

            // if 当前时间结束了 -> calc
            // else 进入下一个地方
            // 快速判断是否还能插入新的步骤
            if sum_time + 4 <= ctx.limit.time as u8 && pos < 6 - 1 {
                // 还可以，继续插入！
                pos += 1;
                continue;
            }

            if !filter(recipe) {
                continue;
            }

            // 不行了，直接计算当前值
            let (result, _) = simulate_multi_batch(&ctx.info, &recipes);
            let mut b2b = BatchWithBatch::from_batch(result[result.len() - 1].1);
            for i in 0..result.len() - 1 {
                let (workers, batch) = result[i];
                b2b.value += batch.value * workers as u16;
                b2b.cost += batch.cost * workers as u16;
            }

            // println!("batch: {:?}", b2b.batch);
            cb(&b2b);
        }
    }
}

// ---------------------------------------------------------------------------
// 剪枝加速（結果與原始暴力搜尋完全一致）
//
// 對任一部分序列，用「剩餘時數 × 最高可能單價」的背包上界估計其子樹最大收益；
// 若上界不可能勝過目前最佳（或達不到候選門檻），整棵子樹略過。
// 上界忽略連擊主題與重複限制、並假設需求未被自身產量扣減，因此必定 >= 真實值。
// ---------------------------------------------------------------------------

/// ub[t][rem]: 干勁 t 開始、剩餘 rem 小時時，後續（皆為連擊×2）步驟收益上界
pub(crate) fn upper_bound_table<'a, T: IDataRepo>(
    ctx: &SolverCtx<'a, T>,
    demands: &[i8],
    workers: u8,
) -> Vec<[u32; 25]> {
    let cap = ctx.info.max_tension as usize;
    let mut ub = vec![[0u32; 25]; cap + 1];
    let max_time = (ctx.limit.time as usize).min(24);
    // 預先算出各配方在各干勁下的單步價值（需求扣減=0 為上界）
    let mut items: Vec<(usize, Vec<u32>)> = vec![];
    ctx.repo.foreach(|r| {
        if r.craft_time == 0 || !ctx.limit.check(r) {
            return;
        }
        let s = ctx.repo.state(r.id as usize, demands[r.id as usize]);
        let mut vals = Vec::with_capacity(cap + 1);
        for t in 0..=cap {
            let mut info = ctx.info;
            info.tension = t as u8;
            vals.push(simulate(&info, &s, 0) as u32 * 2);
        }
        items.push((r.craft_time as usize, vals));
    });
    for rem in 1..=max_time {
        for t in 0..=cap {
            let nt = (t + workers as usize).min(cap);
            let mut best = 0;
            for (time, vals) in &items {
                if *time <= rem {
                    best = best.max(vals[t] + ub[nt][rem - time]);
                }
            }
            ub[t][rem] = best;
        }
    }
    ub
}

impl BFSolver {
    /// 與 solve_sub 相同的列舉順序，但在進入子樹前以 prune(上界) 判斷是否略過
    pub(crate) fn solve_sub_pruned<'a, T>(
        &self,
        ctx: &SolverCtx<'a, T>,
        demands: &[i8],
        current: Batch,
        mut info: CraftworkInfo,
        ub: &[[u32; 25]],
        prune: &mut impl FnMut(u32) -> bool,
        cb: &mut impl FnMut(&Batch),
    ) where
        T: IDataRepo,
    {
        let last = current.last();
        let first_batch = last == 0;
        let last = ctx.repo.recipe(last as usize);
        let remain = ctx.limit.time - current.get_time();
        if !first_batch {
            info = info.next()
        }
        let cap = ctx.info.max_tension as usize;
        let next_t = (info.next().tension as usize).min(cap);

        ctx.repo.foreach(|r| {
            if r.craft_time == 0 || remain < r.craft_time {
                return;
            }
            if !ctx.limit.check(r) || last.id == r.id {
                return;
            }
            let batch_check = first_batch
                || (last.theme1 != 0 && (last.theme1 == r.theme1 || last.theme1 == r.theme2))
                || (last.theme2 != 0 && (last.theme2 == r.theme1 || last.theme2 == r.theme2))
                || (last.theme1 == 0 && last.theme2 == 0);
            if !batch_check {
                return;
            }
            let id = r.id as usize;
            let s = ctx.repo.state(id, demands[id]);
            let demand_sub = current.get_produce(s.id()) * info.workers;
            let val = simulate(&info, &s, demand_sub);
            let current = current.push(r.id, val, r.cost, r.craft_time);

            if current.get_time() > ctx.limit.time - 4 {
                cb(&current);
            } else {
                let rem = (ctx.limit.time - current.get_time()) as usize;
                let bound = current.value as u32 + ub[next_t][rem.min(24)];
                if prune(bound) {
                    return;
                }
                self.solve_sub_pruned(ctx, demands, current, info, ub, prune, cb)
            }
        });
    }

    fn info_with<'a, T: IDataRepo>(ctx: &SolverCtx<'a, T>, workers: u8) -> CraftworkInfo {
        let mut info = ctx.info.clone();
        if workers != 0 {
            info.workers = workers;
        }
        info
    }

    /// 剪枝版 solve_best（不計成本時）。回傳與 SolverSingle::solve_best 完全相同的結果
    pub fn solve_best_pruned<'a, T: IDataRepo>(
        &mut self,
        ctx: &SolverCtx<'a, T>,
        demands: &[i8],
        workers: u8,
    ) -> Batch {
        if ctx.limit.with_cost {
            return SolverSingle::solve_best(self, ctx, demands, workers);
        }
        let info = Self::info_with(ctx, workers);
        let ub = upper_bound_table(ctx, demands, info.workers);
        let best = std::cell::Cell::new((0u16, Batch::new()));
        self.solve_sub_pruned(
            ctx,
            demands,
            Batch::new(),
            info,
            &ub,
            &mut |bound| bound <= best.get().0 as u32,
            &mut |item: &Batch| {
                if best.get().0 < item.value {
                    best.set((item.value, *item));
                }
            },
        );
        best.get().1
    }

    /// 剪枝版列舉：只略過「調整後價值」必定低於 threshold 的子樹
    pub fn solve_fn_threshold<'a, T: IDataRepo>(
        &mut self,
        ctx: &SolverCtx<'a, T>,
        demands: &[i8],
        workers: u8,
        threshold: u16,
        max_factor: f32,
        cb: &mut impl FnMut(&Batch),
    ) {
        let info = Self::info_with(ctx, workers);
        if ctx.limit.with_cost {
            return self.solve_sub(ctx, demands, Batch::new(), info, cb);
        }
        let ub = upper_bound_table(ctx, demands, info.workers);
        self.solve_sub_pruned(
            ctx,
            demands,
            Batch::new(),
            info,
            &ub,
            &mut |bound| (bound as f32 * max_factor) < threshold as f32 - 1.0,
            cb,
        );
    }
    /// 剪枝版「依連擊數加分」的最佳解：排序值 = 價值（計成本時扣成本）+ bonus[seq-1]。
    /// 回傳與 solve_best_fn(|v, b| v + bonus[b.seq-1]) 完全相同的結果（相同列舉順序、同分取先出現者）。
    pub fn solve_best_seq_bonus<'a, T: IDataRepo>(
        &mut self,
        ctx: &SolverCtx<'a, T>,
        demands: &[i8],
        workers: u8,
        bonus: &[u16; 6],
    ) -> Batch {
        let score = |item: &Batch| -> u16 {
            let v = match ctx.limit.with_cost {
                true => item.value.saturating_sub(item.cost),
                false => item.value,
            };
            let s = item.seq as usize;
            v + if s >= 1 && s <= 6 { bonus[s - 1] } else { 0 }
        };
        let info = Self::info_with(ctx, workers);
        let ub = upper_bound_table(ctx, demands, info.workers);
        let max_bonus = *bonus.iter().max().unwrap_or(&0) as u32;
        let best = std::cell::Cell::new((0u16, Batch::new()));
        // 上界：目前價值 + 剩餘時間最多能再賺的價值 + 最大連擊加分（成本只會讓分數更低，仍是上界）
        self.solve_sub_pruned(
            ctx,
            demands,
            Batch::new(),
            info,
            &ub,
            &mut |bound| bound + max_bonus <= best.get().0 as u32,
            &mut |item: &Batch| {
                let v = score(item);
                if best.get().0 < v {
                    best.set((v, *item));
                }
            },
        );
        best.get().1
    }

}
