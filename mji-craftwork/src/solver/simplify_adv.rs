use std::collections::BinaryHeap;

use crate::{
    data::IDataRepo,
    simulator::{simulate, simulate_batch, simulate_dual_batch},
    RecipeState,
};

use super::{
    solver_multi::{Batches, SolverDual},
    Batch, SolverCtx, SolverSingle,
};

pub struct AdvancedSimplifySolver<U>
where
    U: SolverSingle,
{
    solver: U,
}

type Candidate = [Option<RecipeState>; 6];

/// 候選序列與其上界
struct Prepared {
    candidates: Vec<Candidate>,
    /// ub[i][k]：第 i 個候選由 k 間工坊執行時，每間工坊收益的嚴格上界
    ub: Vec<[u32; 8]>,
    /// 第 i 個候選的步驟數
    seq: Vec<u8>,
}

impl<U> AdvancedSimplifySolver<U>
where
    U: SolverSingle,
{
    pub fn new(solver: U) -> Self {
        Self { solver }
    }

    /// 剪枝只在「不計成本、2~7 間工坊」時使用；其他情況走原始流程
    fn can_prune<'b, T: IDataRepo>(ctx: &SolverCtx<'b, T>, workers: u8) -> bool {
        !ctx.limit.with_cost && workers >= 2 && workers <= 7
    }

    /// 求出候選序列（與原始實作完全相同的集合與順序）
    fn prepare<'b, T: IDataRepo>(
        &mut self,
        ctx: &SolverCtx<'b, T>,
        demands: &[i8],
        workers: u8,
        with_ub: bool,
    ) -> Prepared {
        // 使用最大 worker 計算在最壞疊箱發生時（即各佇列在各種組合下的理論最小值）的最大值
        let max_batch = self.solver.best_fast(ctx, demands, workers);
        let max_batch_val = match ctx.limit.with_cost {
            true => max_batch.value.saturating_sub(max_batch.cost),
            false => max_batch.value,
        };

        // 補償多個 worker 的干勁加成
        let factor_of = |seq: u8| (100 + (seq - 1) * workers) as f32 / (100 + seq - 1) as f32;
        let max_factor = factor_of(6);

        let start = ctx.info.tension;
        let cap = ctx.info.max_tension.max(start);
        let mut min_time = u8::MAX;
        ctx.repo.foreach(|r| {
            if r.craft_time > 0 && ctx.limit.check(r) {
                min_time = min_time.min(r.craft_time);
            }
        });
        let min_time = min_time.max(1) as u32;
        let kmax = (workers as usize).min(7);

        let mut out = Prepared {
            candidates: vec![],
            ub: vec![],
            seq: vec![],
        };
        // 計算非疊箱時的最大值（即各種組合中的理論最大值）
        self.solver
            .enum_threshold(ctx, demands, 1, max_batch_val, max_factor, |b| {
                let value = (b.value as f32 * factor_of(b.seq)) as u16;
                let value = match ctx.limit.with_cost {
                    true => value.saturating_sub(b.cost),
                    false => value,
                };
                if value < max_batch_val {
                    return;
                }
                let mut recipe: Candidate = [None; 6];
                let mut ub = [0u32; 8];
                let mut end = 0u8;
                for i in 0..b.seq as usize {
                    let id = b.steps[i] as usize;
                    let s = ctx.repo.state(id, demands[id]);
                    recipe[i] = Some(s);
                    if with_ub {
                        // 干勁取該步結束時可能達到的最大值；需求扣減只計自身疊箱
                        end += s.craft_time();
                        let mut ti = ctx.info;
                        let add = workers as u32 * ((end as u32).saturating_sub(1) / min_time);
                        ti.tension = (start as u32 + add).min(cap as u32) as u8;
                        let own = b.get_produce_before(i, s.id());
                        for k in 1..=kmax {
                            let v = simulate(&ti, &s, own * k as u8) as u32;
                            ub[k] += if i == 0 { v } else { v * 2 };
                        }
                    }
                }
                out.candidates.push(recipe);
                out.ub.push(ub);
                out.seq.push(b.seq);
            });
        out
    }

    /// 兩條佇列的最佳分配（與原始實作相同的比較規則）
    fn eval_pair<'b, T: IDataRepo>(
        ctx: &SolverCtx<'b, T>,
        workers: u8,
        p: &Prepared,
        i: usize,
        j: usize,
    ) -> Batches {
        let mut k = workers.saturating_sub(1);
        let mut max_batches = Batches::new();
        let mut max_val = 0;
        while k > 0 {
            let recipes = match k > (workers - k) {
                true => [(k, p.candidates[i]), (workers - k, p.candidates[j])],
                false => [(workers - k, p.candidates[j]), (k, p.candidates[i])],
            };
            let batch = Batches::from_batch(&simulate_dual_batch(&ctx.info, &recipes));
            let value = match ctx.limit.with_cost {
                true => batch.value.saturating_sub(batch.cost),
                false => batch.value,
            };
            if value > max_val {
                max_val = value;
                max_batches = batch;
            }
            k -= 1;
        }
        max_batches
    }

    /// 全部工坊執行同一佇列
    fn eval_single<'b, T: IDataRepo>(
        ctx: &SolverCtx<'b, T>,
        workers: u8,
        cand: &Candidate,
    ) -> Batches {
        let mut info = ctx.info.clone();
        info.workers = workers;
        let mut recipe: [RecipeState; 6] = [RecipeState::empty(); 6];
        let mut len = 0;
        for j in 0..cand.len() {
            if let Some(r) = cand[j] {
                recipe[j] = r;
                len += 1;
            }
        }
        let batch = simulate_batch(&info, &recipe[0..len]);
        Batches::from_batch(&[(workers, batch), (0, Batch::new())])
    }

    /// 組合 (i, j) 在任一分配下的收益上界
    #[inline]
    fn pair_bound(p: &Prepared, workers: u8, i: usize, j: usize) -> u32 {
        let w = workers as u32;
        let mut m = 0;
        for k in 1..workers as usize {
            m = m.max(k as u32 * p.ub[i][k] + (w - k as u32) * p.ub[j][workers as usize - k]);
        }
        m
    }

    #[inline]
    fn single_bound(p: &Prepared, workers: u8, i: usize) -> u32 {
        workers as u32 * p.ub[i][workers as usize]
    }
}

impl<U> SolverDual for AdvancedSimplifySolver<U>
where
    U: SolverSingle,
{
    fn solve_fn<'b, T>(
        &mut self,
        ctx: &SolverCtx<'b, T>,
        demands: &[i8],
        workers: u8,
        mut cb: impl FnMut(&Batches),
    ) where
        T: IDataRepo,
    {
        let p = self.prepare(ctx, demands, workers, false);
        for i in 0..p.candidates.len() {
            for j in i + 1..p.candidates.len() {
                cb(&Self::eval_pair(ctx, workers, &p, i, j));
            }
            cb(&Self::eval_single(ctx, workers, &p.candidates[i]));
        }
    }

    /// 前 N 名（單日推薦清單）。只略過「必定擠不進目前前 N 名」的組合
    fn solve<'b, T>(&mut self, ctx: &SolverCtx<'b, T>, demands: &[i8], workers: u8) -> Vec<Batches>
    where
        T: IDataRepo,
    {
        let prune = Self::can_prune(ctx, workers);
        let p = self.prepare(ctx, demands, workers, prune);
        let max_result = ctx.limit.max_result;
        let with_cost = ctx.limit.with_cost;
        let mut heap: BinaryHeap<Batches> = BinaryHeap::new();
        let push = |heap: &mut BinaryHeap<Batches>, mut item: Batches| {
            item.cmp_value = match with_cost {
                true => item.value.saturating_sub(item.cost),
                false => item.value,
            };
            heap.push(item);
            if heap.len() > max_result {
                heap.pop();
            }
        };
        // heap 頂端是目前前 N 名中最低者
        let floor = |heap: &BinaryHeap<Batches>| -> u32 {
            if prune && heap.len() >= max_result {
                heap.peek().map(|b| b.cmp_value as u32).unwrap_or(0)
            } else {
                0
            }
        };
        for i in 0..p.candidates.len() {
            for j in i + 1..p.candidates.len() {
                if prune && Self::pair_bound(&p, workers, i, j) < floor(&heap) {
                    continue;
                }
                push(&mut heap, Self::eval_pair(ctx, workers, &p, i, j));
            }
            if prune && Self::single_bound(&p, workers, i) < floor(&heap) {
                continue;
            }
            push(&mut heap, Self::eval_single(ctx, workers, &p.candidates[i]));
        }
        heap.into_sorted_vec()
    }

    /// 整週求解用的單日最佳解（排序值 = 收益 + bonus[檔位]）。結果與預設實作完全一致
    fn solve_best_bonus<'b, T>(
        &mut self,
        ctx: &SolverCtx<'b, T>,
        demands: &[i8],
        workers: u8,
        bonus: &[u16; 6],
    ) -> Batches
    where
        T: IDataRepo,
    {
        let w = ctx.info.workers.max(1);
        if !Self::can_prune(ctx, workers) {
            return self.solve_best_fn(ctx, demands, workers, |v, b| {
                v + bonus[(b.tension_add() / w) as usize]
            });
        }

        let p = self.prepare(ctx, demands, workers, true);
        let n = p.candidates.len();
        let score = |b: &Batches| b.value + bonus[((b.tension_add() / w) as usize).min(5)];
        let bonus_max = *bonus.iter().max().unwrap() as u32;

        // 先用上界最高的幾個候選求得下界 L（實際可達）
        let mut lower = 0u32;
        let mut order: Vec<usize> = (0..n).collect();
        order.sort_by(|a, b| p.ub[*b][1].cmp(&p.ub[*a][1]));
        let top = n.min(8);
        for x in 0..top {
            lower = lower.max(score(&Self::eval_single(ctx, workers, &p.candidates[order[x]])) as u32);
            for y in x + 1..top {
                let (i, j) = (order[x].min(order[y]), order[x].max(order[y]));
                lower = lower.max(score(&Self::eval_pair(ctx, workers, &p, i, j)) as u32);
            }
        }

        // 依原始順序走訪，只略過上界嚴格低於目前最佳者（同分仍取最先出現者）
        let mut max_val = 0u16;
        let mut max_batch = Batches::new();
        for i in 0..n {
            for j in i + 1..n {
                if Self::pair_bound(&p, workers, i, j) + bonus_max < lower.max(max_val as u32) {
                    continue;
                }
                let b = Self::eval_pair(ctx, workers, &p, i, j);
                let v = score(&b);
                if max_val < v {
                    max_val = v;
                    max_batch = b;
                }
            }
            if Self::single_bound(&p, workers, i) + bonus_max >= lower.max(max_val as u32) {
                let b = Self::eval_single(ctx, workers, &p.candidates[i]);
                let v = score(&b);
                if max_val < v {
                    max_val = v;
                    max_batch = b;
                }
            }
        }
        max_batch
    }
}
