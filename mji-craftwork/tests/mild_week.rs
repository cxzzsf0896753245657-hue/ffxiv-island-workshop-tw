use mji_craftwork::{
    data::CraftworkInfo,
    gsolver::{GSolver, MildSolver},
    predition::DemandPattern,
    solver::{SolveLimit, SolverCtx},
};
use rand::{prelude::*, rngs::StdRng};
use std::time::Instant;
use test_data::new_repo;

/// 整週 Mild 排班：印出 40 組隨機需求的總價值與耗時（比較用）
#[test]
#[ignore = "效能比較用，手動執行：cargo test --release --test mild_week -- --ignored --nocapture"]
fn mild_week_bench() {
    let mut total: u64 = 0;
    let mut vals = vec![];
    let t = Instant::now();
    for seed in 0..40u64 {
        let mut rng = StdRng::seed_from_u64(777 + seed);
        let mut repo = new_repo(1);
        repo.set_popular_pattern(rng.gen_range(1..100));
        let mut raw = vec![0u8; 82];
        for i in 1..raw.len() { raw[i] = rng.gen_range(1..13); }
        let pat = DemandPattern::from_u8(&raw);
        let limit = SolveLimit::new(20, &[], 24, false);
        let info = CraftworkInfo::new(0, 45, 4, 4);
        let ctx = SolverCtx::new(&repo, info, limit);
        let r = MildSolver::new().solve(&ctx, &pat);
        let v: u64 = r.iter().map(|b| b.map(|b| b.value as u64).unwrap_or(0)).sum();
        vals.push(v);
        total += v;
    }
    println!("MILD total {} time {:.2}s vals {:?}", total, t.elapsed().as_secs_f64(), vals);
}
