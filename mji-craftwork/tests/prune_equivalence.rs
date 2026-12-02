use mji_craftwork::{
    data::CraftworkInfo,
    predition::{get_demands, DemandPattern},
    solver::{AdvancedSimplifySolver, BFSolver, Batches, SolveLimit, SolverCtx, SolverDual},
};
use rand::{prelude::*, rngs::StdRng};
use std::collections::BinaryHeap;
use std::time::Instant;
use test_data::new_repo;
/// 剪枝版求解（整週單日最佳、推薦清單）必須與完整列舉結果一致
#[test]
fn prune_equivalence() {
    let n: u64 = 60;
    let (mut t_ref, mut t_tab, mut t_topref, mut t_top) = (0f64, 0f64, 0f64, 0f64);
    let (mut bad_best, mut bad_top, mut cost_cases) = (0, 0, 0);
    for seed in 0..n {
        let mut rng = StdRng::seed_from_u64(5000 + seed);
        let mut repo = new_repo(1);
        repo.set_popular_pattern(rng.gen_range(1..100));
        let mut pat_raw = vec![0u8; 81];
        for i in 1..pat_raw.len() { pat_raw[i] = rng.gen_range(1..13); }
        let pat = DemandPattern::from_u8(&pat_raw);
        let level = *[20u8, 20, 15, 10].choose(&mut rng).unwrap();
        let ban: Vec<u8> = (0..rng.gen_range(0..6)).map(|_| rng.gen_range(1..81)).collect();
        let with_cost = rng.gen_bool(0.1);
        let limit = SolveLimit::new(level, &ban, 24, with_cost);
        let workers = rng.gen_range(2..=4);
        let info = CraftworkInfo::new(rng.gen_range(0..50), 45, rng.gen_range(0..=4), workers);
        let ctx = SolverCtx::new(&repo, info, limit);
        let mut d = get_demands(&pat, rng.gen_range(1..7));
        for x in d.iter_mut() { *x -= rng.gen_range(0..8); }
        let mut s = AdvancedSimplifySolver::new(BFSolver::new());

        // (a) 剪枝版 solve_best_bonus == 完整列舉
        for _ in 0..4 {
            let mut bonus = [0u16; 6];
            let base: u16 = rng.gen_range(0..3000);
            for i in 0..6 { bonus[i] = base + i as u16 * rng.gen_range(0..80); }
            if rng.gen_bool(0.2) { bonus = [0; 6]; }
            let t = Instant::now();
            let w = ctx.info.workers;
            let a = s.solve_best_fn(&ctx, &d, workers, |v, b| v + bonus[(b.tension_add() / w) as usize]);
            t_ref += t.elapsed().as_secs_f64();
            let t = Instant::now();
            let b = s.solve_best_bonus(&ctx, &d, workers, &bonus);
            t_tab += t.elapsed().as_secs_f64();
            if format!("{:?}", a.batches) != format!("{:?}", b.batches) { bad_best += 1; println!("best mismatch seed {seed}"); }
        }
        // (b) 前 N 名：剪枝版與完整列舉的數值序列一致
        let t = Instant::now();
        let mut heap = BinaryHeap::new();
        s.solve_fn(&ctx, &d, workers, |b| {
            let mut item = *b;
            item.cmp_value = if with_cost { item.value.saturating_sub(item.cost) } else { item.value };
            heap.push(item);
            if heap.len() > ctx.limit.max_result { heap.pop(); }
        });
        let reference: Vec<u16> = heap.into_sorted_vec().iter().map(|b: &Batches| b.cmp_value).collect();
        t_topref += t.elapsed().as_secs_f64();
        let t = Instant::now();
        let got: Vec<u16> = s.solve(&ctx, &d, workers).iter().map(|b| b.cmp_value).collect();
        t_top += t.elapsed().as_secs_f64();
        if reference != got { bad_top += 1; println!("top mismatch seed {seed}"); }
        if with_cost { cost_cases += 1; }
    }
    println!("cases {n} (含成本 {cost_cases}) | best 不一致 {bad_best} | 前N 不一致 {bad_top}");
    println!("整週單日：完整 {:.2}s vs 剪枝 {:.2}s ({:.1}x)", t_ref, t_tab, t_ref / t_tab);
    assert_eq!(bad_best, 0);
    assert_eq!(bad_top, 0);
    println!("推薦清單：完整 {:.2}s vs 剪枝 {:.2}s ({:.1}x)", t_topref, t_top, t_topref / t_top);
}
