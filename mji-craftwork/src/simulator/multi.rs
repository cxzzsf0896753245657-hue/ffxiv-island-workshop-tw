use super::{simulate, Batch};
use crate::data::{CraftworkInfo, RecipeState};

/// 模拟同时工作的多个工坊
///
/// - info: 工坊信息
/// - recipes: 工坊工作队列, (数量，队列)
///
/// 返回求解的值和新的状态
pub fn simulate_multi_batch(
    info: &CraftworkInfo,
    recipes: &[(u8, [Option<RecipeState>; 6])],
) -> (Vec<(u8, Batch)>, CraftworkInfo) {
    let mut batches = vec![];
    let mut states = vec![]; // index, begin_time, end_time
    let mut info = info.clone();

    let mut max_recipe = 0;
    let mut tension_adds = [0; 24];
    for i in 0..recipes.len() {
        batches.push((recipes[i].0, Batch::new()));
        let time = match &recipes[i].1[0] {
            Some(r) => r.craft_time(),
            None => 0,
        };
        states.push((0, 0, time));

        let recipe = &recipes[i];
        let mut time = 0;
        for j in 0..recipe.1.len() {
            let r = recipe.1[j];
            if let Some(r) = r {
                // 计算产量要的数组长度
                max_recipe = max_recipe.max(r.id());
                // 计算各个小时的干劲叠加表
                if j != 0 {
                    tension_adds[time as usize] += recipe.0;
                }
                time += r.craft_time()
            }
        }
    }

    // 产量，用于计算需求变动值
    let mut produces = vec![0; max_recipe as usize + 1];

    let mut current_time = 0;
    loop {
        // 查找最早结束的配方
        let mut first_end = 24;
        for i in 0..recipes.len() {
            let (_, beg, end) = states[i];
            // 长度为0，空配方
            if beg == end {
                continue;
            }
            // 计算首个结束的时间
            first_end = first_end.min(end)
        }
        // 如果当前时间已经过了，那么说明所有配方都结束了
        if first_end <= current_time {
            break;
        }

        // 结算前更新干劲
        for i in current_time..first_end {
            info = info.add_tension(tension_adds[i as usize]);
        }

        // 计算配方值
        for i in 0..recipes.len() {
            let (j, beg, end) = states[i];
            if end != first_end || beg == end {
                continue;
            }
            let recipe = &recipes[i].1[j];
            if let Some(r) = recipe {
                let val = simulate(&info, r, produces[r.id() as usize]);
                batches[i].1 = batches[i].1.push(r.id(), val, r.cost(), r.craft_time());
                // println!("{}({},{}): {} | tension {}", r.id(), i, j, val, info.tension);
            }
        }

        // 更新产量状态
        current_time = first_end;
        for i in 0..recipes.len() {
            let (j, beg, end) = states[i];
            if end != first_end || end == beg {
                continue;
            }
            // 计算产量，更新需求值
            if let Some(r) = &recipes[i].1[j] {
                let workers = recipes[i].0;
                produces[r.id() as usize] += match j {
                    0 => 1,
                    _ => 2,
                } * workers;
            }

            // 计算新状态
            let recipe = match j + 1 < recipes[i].1.len() {
                true => &recipes[i].1[j + 1],
                false => &None,
            };
            let craft_time = match recipe {
                Some(r) => r.craft_time(),
                None => 0,
            };
            states[i] = (j + 1, end, end + craft_time);
        }
    }

    (batches, info)
}

/// 與 simulate_multi_batch 相同的計算，但不做任何堆積配置（固定 2 條佇列）
#[inline]
pub fn simulate_dual_batch(
    info: &CraftworkInfo,
    recipes: &[(u8, [Option<RecipeState>; 6]); 2],
) -> [(u8, Batch); 2] {
    let mut batches = [(recipes[0].0, Batch::new()), (recipes[1].0, Batch::new())];
    let mut states = [(0usize, 0u8, 0u8); 2];
    let mut info = info.clone();
    let mut tension_adds = [0u8; 24];
    for i in 0..2 {
        let time = match &recipes[i].1[0] {
            Some(r) => r.craft_time(),
            None => 0,
        };
        states[i] = (0, 0, time);
        let mut time = 0u8;
        for j in 0..6 {
            if let Some(r) = recipes[i].1[j] {
                if j != 0 {
                    tension_adds[time as usize] += recipes[i].0;
                }
                time += r.craft_time()
            }
        }
    }
    let mut produces = [0u8; 256];
    let mut current_time = 0u8;
    loop {
        let mut first_end = 24;
        for i in 0..2 {
            let (_, beg, end) = states[i];
            if beg == end {
                continue;
            }
            first_end = first_end.min(end)
        }
        if first_end <= current_time {
            break;
        }
        for i in current_time..first_end {
            info = info.add_tension(tension_adds[i as usize]);
        }
        for i in 0..2 {
            let (j, beg, end) = states[i];
            if end != first_end || beg == end {
                continue;
            }
            if let Some(r) = &recipes[i].1[j] {
                let val = simulate(&info, r, produces[r.id() as usize]);
                batches[i].1 = batches[i].1.push(r.id(), val, r.cost(), r.craft_time());
            }
        }
        current_time = first_end;
        for i in 0..2 {
            let (j, beg, end) = states[i];
            if end != first_end || end == beg {
                continue;
            }
            if let Some(r) = &recipes[i].1[j] {
                produces[r.id() as usize] += match j {
                    0 => 1,
                    _ => 2,
                } * recipes[i].0;
            }
            let recipe = match j + 1 < 6 {
                true => &recipes[i].1[j + 1],
                false => &None,
            };
            let craft_time = match recipe {
                Some(r) => r.craft_time(),
                None => 0,
            };
            states[i] = (j + 1, end, end + craft_time);
        }
    }
    batches
}
