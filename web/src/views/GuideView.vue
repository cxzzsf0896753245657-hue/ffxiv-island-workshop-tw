<template>
  <div class="page guide-page">
    <div class="page-header">
      <div>
        <h1>開拓攻略</h1>
        <p class="subtitle">開拓等級、建築材料與遠征探索的整理，材料數量取自繁中服遊戲資料。</p>
      </div>
    </div>

    <nav class="guide-tabs segmented" aria-label="攻略章節">
      <button v-for="t in tabs" :key="t.id" type="button" :class="{ active: tab === t.id }" @click="tab = t.id">
        <component :is="t.icon" :size="16" />{{ t.name }}
      </button>
    </nav>

    <!-- 開始之前 -->
    <section v-if="tab === 'start'" class="guide-start">
      <div class="card start-card">
        <h2>怎麼前往無人島</h2>
        <ol class="start-steps">
          <li>完成 6.0 主線劇情後，在<strong>舊薩雷安</strong>接受任務<strong>「出發！前往無人島！」</strong>。</li>
          <li>到<strong>拉諾西亞低地的莫拉比造船廠</strong>找<strong>無人島擺渡員 巴爾丁</strong>，之後隨時可以跟他對話前往自己的島。</li>
          <li>開拓不需要能工巧匠或大地使者的職業等級，所有進度都看<strong>開拓等級</strong>。</li>
        </ol>
      </div>

      <div class="tips-grid">
        <div v-for="t in tips" :key="t.title" class="card tip">
          <span class="tip-icon"><component :is="t.icon" :size="20" /></span>
          <h3>{{ t.title }}</h3>
          <p>{{ t.text }}</p>
        </div>
      </div>
    </section>

    <!-- 開拓等級 -->
    <section v-else-if="tab === 'rank'" class="card table-card">
      <div class="table-head">
        <h2>開拓等級與解鎖的建築</h2>
        <span class="muted mji-text-small">共 {{ fmt(totalExp) }} 經驗值升到 {{ maxRank }} 級</span>
      </div>
      <div class="table-wrap">
        <table class="guide-table rank-table">
          <thead>
            <tr><th>等級</th><th class="num">升到下一級</th><th class="num">累計</th><th>可以建造／改建</th></tr>
          </thead>
          <tbody>
            <tr v-for="r in rankRows" :key="r.rank">
              <td><span class="rank-num">{{ r.rank }}</span></td>
              <td class="num">{{ r.exp ? fmt(r.exp) : '—' }}</td>
              <td class="num muted">{{ fmt(r.total) }}</td>
              <td>
                <span v-for="b in r.unlocks" :key="b" class="badge">{{ b }}</span>
                <span v-for="n in r.notes" :key="n" class="badge accent">{{ n }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 建築 -->
    <section v-else-if="tab === 'build'" class="build-grid">
      <div v-for="g in buildingGroups" :key="g.name" class="card build-card">
        <h2>{{ g.name }}</h2>
        <div v-for="b in g.items" :key="b.key" class="build-row">
          <div class="build-name">
            <strong>{{ b.name }}</strong>
            <span v-if="b.rank" class="muted">開拓等級 {{ b.rank }}</span>
          </div>
          <div class="mat-chips">
            <span v-for="m in b.mats" :key="m.pouch" class="mat-chip-sm" :title="m.name">
              <icon class="item" :class="'item-' + m.icon" />{{ shortName(m.name) }}<b>×{{ m.count }}</b>
            </span>
          </div>
        </div>
      </div>
    </section>

    <!-- 地標 -->
    <section v-else-if="tab === 'landmark'" class="card table-card">
      <div class="table-head">
        <h2>地標</h2>
        <span class="muted mji-text-small">地標能讓開拓據點各設施的魔法人偶能力上升</span>
      </div>
      <div class="build-list">
        <div v-for="b in landmarks" :key="b.key" class="build-row">
          <div class="build-name"><strong>{{ b.name }}</strong></div>
          <div class="mat-chips">
            <span v-for="m in b.mats" :key="m.pouch" class="mat-chip-sm" :title="m.name">
              <icon class="item" :class="'item-' + m.icon" />{{ shortName(m.name) }}<b>×{{ m.count }}</b>
            </span>
          </div>
        </div>
      </div>
    </section>

    <!-- 遠征探索 -->
    <section v-else-if="tab === 'expedition'" class="exp-grid">
      <p class="muted exp-intro">囤貨倉庫可以派魔法人偶到各區域探索。每個區域有一樣<strong>稀有素材</strong>（固定會帶回），其餘素材隨機。</p>
      <div v-for="e in expeditions" :key="e.area" class="card exp-card">
        <div class="exp-head">
          <h2>{{ e.area }}</h2>
          <span class="exp-rare" :title="e.rare.name">
            <icon class="item" :class="'item-' + e.rare.icon" />
            <span><small>稀有</small>{{ shortName(e.rare.name) }}</span>
          </span>
        </div>
        <div class="mat-chips">
          <span v-for="m in e.mats" :key="m.pouch" class="mat-chip-sm" :title="m.name">
            <icon class="item" :class="'item-' + m.icon" />{{ shortName(m.name) }}
          </span>
        </div>
      </div>
    </section>

    <p class="source-note muted">
      等級經驗值、建築與地標材料、遠征素材取自繁中服遊戲資料；章節整理參考 <a href="https://wrd.ffsusu.com/#/guide" target="_blank" rel="noopener">wrd.ffsusu.com</a>。
    </p>
  </div>
</template>

<script lang="ts">
import { Component, Vue } from "vue-facing-decorator";
import { Compass, TrendingUp, Home, Landmark, Ship, Backpack, Sprout, PawPrint, Factory, Users, Package } from "lucide-vue-next";
import "@/assets/items.css";
import { Island, type Building } from "@/model/island";

@Component({
  components: { Compass, TrendingUp, Home, Landmark, Ship, Backpack, Sprout, PawPrint, Factory, Users, Package },
})
export default class GuideView extends Vue {
  tab = "start";
  tabs = [
    { id: "start", name: "開始之前", icon: Compass },
    { id: "rank", name: "開拓等級", icon: TrendingUp },
    { id: "build", name: "建築材料", icon: Home },
    { id: "landmark", name: "地標", icon: Landmark },
    { id: "expedition", name: "遠征探索", icon: Ship },
  ];

  tips = [
    { icon: Backpack, title: "開拓包", text: "島上採集的素材放在獨立的開拓包，每種最多 999 個。把模式切到「收穫」就能直接採集。" },
    { icon: Package, title: "工具與設備", text: "開拓工具要先升開拓等級才做得出來；新工具能採到新的素材，擴張開拓據點則需要對應的開拓設備。" },
    { icon: Factory, title: "開拓工坊", text: "魔法人偶會自動製作海島產品並出口換成青船幣。排班就交給「排班表」頁面。" },
    { icon: Sprout, title: "耕地", text: "切到「播種」種下種子並澆水，作物會經過發芽、幼苗、開花後可以收成。" },
    { icon: PawPrint, title: "牧場", text: "用捕獸網、捕獸繩、睡眠球抓小、中、大型動物，帶回牧場飼養，每天可以收集畜產素材。稀有動物看「動物時鐘」。" },
    { icon: Users, title: "邀請朋友", text: "在開拓管理視窗的設定裡開放入島許可，小隊、部隊成員或好友就能來你的島玩。" },
  ];

  fmt(n: number) {
    return (n ?? 0).toLocaleString("en-US");
  }

  shortName(n: string) {
    return n.replace(/^無人島/, "").replace(/^海島/, "");
  }

  get maxRank() {
    return Island.ranks[Island.ranks.length - 1].rank;
  }

  get totalExp() {
    return Island.ranks.reduce((s, r) => s + r.exp, 0);
  }

  get rankRows() {
    const notes: Record<number, string[]> = {
      2: ["捕獸網（小型動物）"],
      6: ["捕獸繩（中型動物）"],
      8: ["睡眠球（大型動物）"],
      12: ["尖尖山洞"],
    };
    let total = 0;
    return Island.ranks.map(r => {
      const row = {
        rank: r.rank,
        exp: r.exp,
        total,
        unlocks: Island.buildings.filter(b => b.rank === r.rank).map(b => b.name),
        notes: notes[r.rank] ?? [],
      };
      total += r.exp;
      return row;
    });
  }

  get buildingGroups() {
    const groups: { name: string; items: Building[] }[] = [];
    for (const b of Island.buildings) {
      const base = b.name.replace(/\s+[IVX]+$/, "");
      let g = groups.find(x => x.name === base);
      if (!g) groups.push(g = { name: base, items: [] });
      g.items.push(b);
    }
    return groups;
  }

  get landmarks() {
    return Island.landmarks;
  }

  get expeditions() {
    return Island.expeditions;
  }
}
</script>

<style lang="scss">
.guide-page {
  h2 {
    margin: 0;
    font-size: var(--fs-lg);
  }
}

.guide-tabs {
  margin-bottom: 18px;

  button {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 38px;
    padding: 0 14px;
    font-size: var(--fs-md);
  }
}

.start-card {
  h2 {
    margin-bottom: 12px;
  }
}

.start-steps {
  margin: 0;
  padding-left: 22px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  line-height: 1.7;
  font-size: var(--fs-md);
}

.tips-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
  margin-top: 14px;
}

.tip {
  padding: 18px !important;

  .tip-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border-radius: 10px;
    background: var(--accent-soft);
    color: var(--accent-soft-text);
  }

  h3 {
    margin: 10px 0 4px;
    font-size: var(--fs-md);
  }

  p {
    margin: 0;
    color: var(--text-2);
    line-height: 1.7;
    font-size: var(--fs-sm);
  }
}

.table-card {
  padding: 18px !important;
}

.table-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.guide-table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--fs-md);

  th {
    text-align: left;
    font-size: var(--fs-xs);
    color: var(--text-3);
    font-weight: 700;
    padding: 8px 10px;
    border-bottom: 1px solid var(--border);
    white-space: nowrap;
  }

  td {
    padding: 8px 10px;
    border-bottom: 1px solid var(--border);
    vertical-align: middle;
  }

  .num {
    text-align: right;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  td .badge {
    margin: 2px 4px 2px 0;
  }

  .rank-num {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    border-radius: 8px;
    background: var(--surface-2);
    font-weight: 800;
  }
}

.build-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(460px, 1fr));
  gap: 14px;
}

.build-card {
  padding: 18px !important;

  h2 {
    margin-bottom: 6px;
  }
}

.build-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 0;
  border-top: 1px solid var(--border);

  &:first-of-type {
    border-top: 0;
  }
}

.build-name {
  display: flex;
  align-items: baseline;
  gap: 10px;

  .muted {
    font-size: var(--fs-sm);
  }
}

.build-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(460px, 1fr));
  column-gap: 24px;

  .build-row:first-of-type {
    border-top: 1px solid var(--border);
  }
}

.mat-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.mat-chip-sm {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 32px;
  padding: 0 9px 0 3px;
  border-radius: 8px;
  background: var(--surface-2);
  border: 1px solid var(--border);
  font-size: var(--fs-sm);
  white-space: nowrap;

  icon.item {
    --scale: 0.65;
    border-radius: 5px;
  }

  b {
    margin-left: 2px;
    font-variant-numeric: tabular-nums;
  }
}

.exp-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(420px, 1fr));
  gap: 14px;
}

.exp-intro {
  grid-column: 1 / -1;
  margin: 0;
  font-size: var(--fs-md);
}

.exp-card {
  padding: 18px !important;
}

.exp-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 12px;
}

.exp-rare {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 4px 12px 4px 4px;
  border-radius: 10px;
  background: var(--warn-bg);
  color: var(--warn-text);
  font-weight: 700;

  icon.item {
    --scale: 0.8;
    border-radius: 6px;
  }

  small {
    margin-right: 4px;
    font-weight: 600;
    opacity: 0.8;
  }
}

@media (max-width: 767px) {
  .build-grid,
  .build-list,
  .exp-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .guide-tabs button {
    font-size: var(--fs-sm);
    padding: 0 10px;
  }
}
</style>
