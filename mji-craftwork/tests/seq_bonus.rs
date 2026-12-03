use mji_craftwork::{
    data::CraftworkInfo,
    predition::{get_demands, DemandPattern},
    solver::{BFSolver, SimplifySolver, SolveLimit, SolverCtx, SolverSingle},
};
use rand::{prelude::*, rngs::StdRng};
use std::time::Instant;
use test_data::new_repo;

/// 剪枝版「連擊加分」最佳解必須與完整列舉一致，並比較原本 Simplify 啟發式的落差
#[test]
fn seq_bonus_equivalence() {
    let (mut t_full, mut t_pruned, mut t_simple) = (0f64, 0f64, 0f64);
    let (mut worse, mut total_loss) = (0, 0u32);
    let n = 80u64;
    for seed in 0..n {
        let mut rng = StdRng::seed_from_u64(9000 + seed);
        let mut repo = new_repo(1);
        repo.set_popular_pattern(rng.gen_range(1..100));
        let mut pat_raw = vec![0u8; 81];
        for i in 1..pat_raw.len() { pat_raw[i] = rng.gen_range(1..13); }
        let pat = DemandPattern::from_u8(&pat_raw);
        let level = *[20u8, 20, 15, 10].choose(&mut rng).unwrap();
        let with_cost = rng.gen_bool(0.1);
        let limit = SolveLimit::new(level, &[], 24, with_cost);
        let workers = rng.gen_range(1..=4);
        let info = CraftworkInfo::new(rng.gen_range(0..45), 45, rng.gen_range(0..=4), workers);
        let ctx = SolverCtx::new(&repo, info, limit);
        let mut d = get_demands(&pat, rng.gen_range(1..7));
        for x in d.iter_mut() { *x -= rng.gen_range(0..8); }
        let mut bonus = [0u16; 6];
        if rng.gen_bool(0.7) {
            for j in 0..6 { bonus[j] = rng.gen_range(0..200) * (j as u16 + 1) / 3; }
        }
        let f = |v: u16, b: &mji_craftwork::simulator::Batch| v + bonus[b.seq as usize - 1];

        let t = Instant::now();
        let full = SolverSingle::solve_best_fn(&mut BFSolver::new(), &ctx, &d, 0, f);
        t_full += t.elapsed().as_secs_f64();
        let t = Instant::now();
        let pruned = BFSolver::new().solve_best_seq_bonus(&ctx, &d, 0, &bonus);
        t_pruned += t.elapsed().as_secs_f64();
        let t = Instant::now();
        let simple = SolverSingle::solve_best_fn(&mut SimplifySolver::new(), &ctx, &d, 0, f);
        t_simple += t.elapsed().as_secs_f64();

        let score = |b: &mji_craftwork::simulator::Batch| {
            let v = if with_cost { b.value.saturating_sub(b.cost) } else { b.value };
            v as u32 + if b.seq > 0 { bonus[b.seq as usize - 1] as u32 } else { 0 }
        };
        assert_eq!(full.steps, pruned.steps, "seed {}", seed);
        if score(&simple) < score(&full) {
            worse += 1;
            total_loss += score(&full) - score(&simple);
        }
    }
    println!(
        "full {:.3}s pruned {:.3}s simplify {:.3}s; simplify 較差 {}/{} 次，共少 {}",
        t_full, t_pruned, t_simple, worse, n, total_loss
    );
}
