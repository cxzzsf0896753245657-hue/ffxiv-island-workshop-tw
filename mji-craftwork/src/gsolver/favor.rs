use crate::{
    data::{Favor, Favors, IDataRepo},
    predition::get_demands,
    simulator::simulate_multi_batch,
    solver::{Batches, SolverWithBatch},
};

use super::{GFavorSolver, GSolver};

pub struct FavorSolver<G, S>
where
    G: GSolver,
    S: SolverWithBatch,
{
    gsolver: G,
    solver: S,
}

impl<G, S> FavorSolver<G, S>
where
    G: GSolver,
    S: SolverWithBatch,
{
    pub fn new(gsolver: G, solver: S) -> Self {
        Self { gsolver, solver }
    }

    /// 所有工坊排同一套班表，同時盡量完成貓耳小員的請求。
    ///
    /// 先照一般方式排出全週（所有工坊相同），再依不同的日期順序，
    /// 逐日把當天換成「所有工坊一起做、優先完成請求」的最佳排程，
    /// 直到請求數量都滿足；比較每種順序的整週結果，取請求完成度最高、收益最高的一種。
    pub fn solve_uniform<'b, T>(
        &mut self,
        ctx: &mut crate::solver::SolverCtx<'b, T>,
        pat: &[crate::predition::DemandPattern],
        favors: &[crate::data::Favor],
    ) -> [Option<crate::solver::Batches>; 6]
    where
        T: IDataRepo,
    {
        use crate::simulator::Batch;
        let workers = ctx.info.workers;
        let base: [Option<Batch>; 6] = self.gsolver.solve(ctx, pat);

        let work_days: Vec<usize> = (0..6).filter(|&i| base[i].is_some()).collect();

        // 評估一週：回傳 (請求完成度, 比較用收益, 結果)
        let evaluate = |ctx: &crate::solver::SolverCtx<'b, T>, days: &[Option<Batch>; 6]| {
            let mut result = [None; 6];
            let mut value = 0u16;
            let mut cost = 0u16;
            let mut demand_sub = vec![0i8; pat.len()];
            let mut info = ctx.info.clone();
            let mut fav = Favors::<3>::new(favors);
            for i in 0..6 {
                if let Some(batch) = days[i] {
                    let demand = get_demands(pat, i as u8 + 1);
                    let mut recipe = [None; 6];
                    for k in 0..batch.seq as usize {
                        let id = batch.steps[k] as usize;
                        recipe[k] = Some(ctx.repo.state(id, demand[id] - demand_sub[id]));
                    }
                    let batches;
                    (batches, info) = simulate_multi_batch(&info, &[(workers, recipe)]);
                    for (w, b) in &batches {
                        b.demand_sub(&mut demand_sub, *w as i8);
                        fav.add_seq(b, *w);
                    }
                    let batches = Batches::from_single_batch(batches[0].1, workers);
                    value = value.saturating_add(batches.value);
                    cost = cost.saturating_add(batches.cost);
                    result[i] = Some(batches);
                }
            }
            let cmp = match ctx.limit.with_cost {
                true => value.saturating_sub(cost),
                false => value,
            };
            (fav.value(), cmp, result)
        };

        let (bf, bv, br) = evaluate(ctx, &base);
        let mut best_fav = bf;
        let mut best_val = bv;
        let mut best_result = br;

        // 請求已經全部完成就不用調整
        {
            let mut fav = Favors::<3>::new(favors);
            for d in &work_days {
                if let Some(b) = base[*d] {
                    fav.add_seq(&b, workers);
                }
            }
            if fav.to_favors().iter().all(|f| f.num == 0) {
                return best_result;
            }
        }

        // 把每樣請求分配到某一天：同一天分到的請求，用「所有工坊一起做、必須包含這些產品」的最佳排程取代原本那天。
        // 列舉所有分配方式（最多 5^3 種），整週重新模擬，取請求完成度最高、收益最高的一種。
        let items: Vec<usize> = (0..favors.len().min(3)).filter(|&i| favors[i].num > 0).collect();
        let k = items.len();
        let n = work_days.len();
        if k == 0 || n == 0 {
            return best_result;
        }

        // 各天原始需求（前幾天的生產以原始排班計算）
        let mut base_demands: Vec<Vec<i8>> = vec![];
        {
            let mut sub = vec![0i8; pat.len()];
            for d in 0..6 {
                let mut demands = get_demands(pat, d as u8 + 1);
                for x in 0..demands.len() {
                    demands[x] += sub[x];
                }
                base_demands.push(demands);
                if let Some(b) = base[d] {
                    b.demand_sub(&mut sub, workers as i8);
                }
            }
        }

        // (天, 請求子集) → 排程；None 表示這天放不下這些請求
        let mut memo: std::collections::HashMap<(usize, u8), Option<Batch>> =
            std::collections::HashMap::new();

        // 每樣請求可以放在任一個工作日，或不特別安排（例如等級不夠做不出來）
        let total = (n + 1).pow(k as u32);
        for code in 1..total {
            // 解碼：第 j 樣請求放在 work_days[x]，x == n 表示不安排
            let mut masks = vec![0u8; 6];
            let mut c = code;
            for j in 0..k {
                let x = c % (n + 1);
                c /= n + 1;
                if x < n {
                    masks[work_days[x]] |= 1 << items[j];
                }
            }

            let mut days = base;
            let mut ok = true;
            for d in 0..6 {
                let mask = masks[d];
                if mask == 0 {
                    continue;
                }
                let key = (d, mask);
                let found = match memo.get(&key) {
                    Some(v) => *v,
                    None => {
                        let mut want = [Favor::new(0, 0); 3];
                        for i in 0..favors.len().min(3) {
                            if mask & (1 << i) != 0 {
                                want[i] = favors[i];
                            }
                        }
                        let best = self
                            .solver
                            .solve_favor_best(ctx, &[], &base_demands[d], workers, &want);
                        // 必須把這些請求全部做滿
                        let mut fc = Favors::<3>::new(&want);
                        fc.add_seq(&best.batch, workers);
                        let full = best.batch.seq > 0 && fc.to_favors().iter().all(|f| f.num == 0);
                        let v = match full {
                            true => Some(best.batch),
                            false => None,
                        };
                        memo.insert(key, v);
                        v
                    }
                };
                match found {
                    Some(b) => days[d] = Some(b),
                    None => {
                        ok = false;
                        break;
                    }
                }
            }
            if !ok {
                continue;
            }

            let (f, v, r) = evaluate(ctx, &days);
            if f > best_fav || (f == best_fav && v > best_val) {
                best_fav = f;
                best_val = v;
                best_result = r;
            }
        }

        best_result
    }

    fn solve_complex<'b, T>(
        &mut self,
        ctx: &mut crate::solver::SolverCtx<'b, T>,
        pat: &[crate::predition::DemandPattern],
        favors: &[crate::data::Favor],
    ) -> [Option<crate::solver::Batches>; 6]
    where
        T: IDataRepo,
    {
        ctx.info.workers -= 1;
        let result = self.gsolver.solve(ctx, pat);

        // 预先计算当前需求变动值
        let mut demands_pre_sub = vec![0i8; pat.len()];
        for batch in result {
            match batch {
                None => (),
                Some(batch) => batch.demand_sub(&mut demands_pre_sub, ctx.info.workers as i8),
            }
        }

        let mut base_result = [None; 6];
        for i in 0..6 {
            base_result[i] = match result[i] {
                None => None,
                Some(batch) => Some(Batches::from_single_batch(batch, ctx.info.workers)),
            }
        }

        let mut skip_day = 0;
        for i in 0..6 {
            match result[i] {
                None => skip_day = i,
                Some(_) => (),
            }
        }

        let mut favors = Favors::<3>::new(favors);
        for item in result {
            if let Some(batch) = item {
                favors.add_seq(&batch, ctx.info.workers);
            }
        }
        let favors = favors.to_favors();

        ctx.info.workers += 1;

        let mut best_result = [None; 6];
        let mut best_val = 0;

        let mut last_day_arr = [5; 5];
        for index in 0..((1..=5).product()) {
            // 计算日序列
            let mut day_arr = [0; 5];
            for j in 0..day_arr.len() {
                let factor_mod: i32 = 5 - j as i32;
                let factor: i32 = (1..factor_mod).product();
                let mut seq = ((index as i32 / factor) % factor_mod) as usize;

                let mut arr = [5; 5];
                for k in 0..j {
                    arr[k] = day_arr[k];
                }
                arr.sort();

                for k in 0..j {
                    if seq >= arr[k] {
                        seq += 1;
                    }
                }
                day_arr[j] = seq;
            }
            // 根据缓存数据计算起始位置
            let mut recalc_index = 5;
            for j in 0..5 {
                if day_arr[j] != last_day_arr[j] {
                    recalc_index = j;
                    break;
                }
            }
            last_day_arr = day_arr;

            // 排猫票的班
            let mut demand_sub = vec![0i8; pat.len()];
            let mut favors = Favors::<3>::new(&favors);

            for j in 0..5 {
                let day = day_arr[j];
                let day = match day >= skip_day {
                    true => day + 1,
                    false => day,
                };

                if let Some(base) = &mut base_result[day] {
                    if j >= recalc_index {
                        // 当日需求
                        let mut demands = get_demands(pat, day as u8 + 1);
                        for k in 0..demands.len() {
                            demands[k] += demands_pre_sub[k];
                            demands[k] += demand_sub[k];
                        }

                        let set = (base.batches[0].0, base.batches[0].1.steps);
                        let best = self.solver.solve_favor_best(
                            ctx,
                            &[set],
                            &demands,
                            1,
                            &favors.to_favors(),
                        );
                        base.set_second_result(best.batch, 1);
                    }

                    // 更新需求变动表
                    base.batches[1].1.demand_sub(&mut demand_sub, 1);
                    // 更新猫票表
                    favors.add_seq(&base.batches[1].1, base.batches[1].0)
                }
            }

            // 计算排班表收益
            let mut result = [None; 6];
            let mut value = 0;
            let mut cost = 0;
            let mut demand_sub = vec![0i8; pat.len()];
            let mut info = ctx.info.clone();
            for i in 0..base_result.len() {
                result[i] = match base_result[i] {
                    None => None,
                    Some(batch) => {
                        let demand = get_demands(pat, i as u8 + 1);
                        let mut recipes = vec![];
                        for (worker, batch) in &batch.batches {
                            let mut recipe = [None; 6];
                            for i in 0..batch.seq as usize {
                                let id = batch.steps[i] as usize;
                                recipe[i] = Some(ctx.repo.state(id, demand[id] - demand_sub[id]));
                            }
                            recipes.push((*worker, recipe));
                        }

                        let batches;
                        (batches, info) = simulate_multi_batch(&info, &recipes);
                        // 更新需求变动表
                        for (worker, b) in &batches {
                            b.demand_sub(&mut demand_sub, *worker as i8);
                        }

                        let batches = Batches::from_batch(&batches);
                        value += batches.value;
                        cost += batches.cost;
                        Some(batches)
                    }
                }
            }

            // 选择最佳
            let cmp_value = match ctx.limit.with_cost {
                true => value.saturating_sub(cost),
                false => value,
            };
            if cmp_value > best_val {
                best_val = cmp_value;
                best_result = result;
            }

            println!("day: {:?}, val: {}", day_arr, cmp_value);
        }

        best_result
    }
}

impl<G, S> GFavorSolver for FavorSolver<G, S>
where
    G: GSolver,
    S: SolverWithBatch,
{
    fn solve<'b, T>(
        &mut self,
        ctx: &mut crate::solver::SolverCtx<'b, T>,
        pat: &[crate::predition::DemandPattern],
        favors: &[crate::data::Favor],
    ) -> [Option<crate::solver::Batches>; 6]
    where
        T: crate::data::IDataRepo,
    {
        ctx.info.workers -= 1;
        let result = self.gsolver.solve(ctx, pat);

        // 预先计算当前需求变动值
        let mut demands_sub = vec![0i8; pat.len()];
        for batch in result {
            match batch {
                None => (),
                Some(batch) => batch.demand_sub(&mut demands_sub, ctx.info.workers as i8),
            }
        }

        let mut base_result = [None; 6];
        for i in 0..6 {
            base_result[i] = match result[i] {
                None => None,
                Some(batch) => Some(Batches::from_single_batch(batch, ctx.info.workers)),
            }
        }

        let mut favors = Favors::<3>::new(favors);
        for item in result {
            if let Some(batch) = item {
                favors.add_seq(&batch, ctx.info.workers);
            }
        }

        for i in 0..6 {
            if let Some(item) = &mut base_result[i] {
                // 当日需求
                let mut demands = get_demands(pat, i as u8 + 1);
                for k in 0..demands.len() {
                    demands[k] += demands_sub[k];
                }

                let set = (item.batches[0].0, item.batches[0].1.steps);
                let best =
                    self.solver
                        .solve_favor_best(ctx, &[set], &demands, 1, &favors.to_favors());
                item.set_second_result(best.batch, 1);
                // 更新需求变动表
                item.batches[1].1.demand_sub(&mut demands_sub, 1);
                // 更新猫票表
                favors.add_seq(&item.batches[1].1, item.batches[1].0)
            }
        }

        return base_result;
    }
}
