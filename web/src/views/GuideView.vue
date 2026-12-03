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
    <template v-if="tab === 'start'">
      <header class="sec-head">
        <h2>怎麼前往無人島</h2>
        <p>三個步驟就能開始開拓，不需要任何生產或採集職業等級。</p>
      </header>
      <ol class="step-cards">
        <li class="card step-card">
          <span class="step-no">1</span>
          <h3>接任務</h3>
          <p>完成 6.0 主線劇情後，在<strong>舊薩雷安</strong>接受任務<strong>「出發！前往無人島！」</strong>。</p>
        </li>
        <li class="card step-card">
          <span class="step-no">2</span>
          <h3>找擺渡員</h3>
          <p>到<strong>拉諾西亞低地・莫拉比造船廠</strong>找<strong>無人島擺渡員 巴爾丁</strong>，之後隨時可以找他上島。</p>
        </li>
        <li class="card step-card">
          <span class="step-no">3</span>
          <h3>升開拓等級</h3>
          <p>所有進度都看<strong>開拓等級</strong>，和能工巧匠、大地使者的職業等級無關。</p>
        </li>
      </ol>

      <header class="sec-head">
        <h2>島上可以做什麼</h2>
        <p>每一項的詳細資料可以在其他頁面查看。</p>
      </header>
      <div class="tips-grid">
        <div v-for="t in tips" :key="t.title" class="card tip">
          <div class="tip-head">
            <span class="tip-icon"><component :is="t.icon" :size="20" /></span>
            <h3>{{ t.title }}</h3>
          </div>
          <p>{{ t.text }}</p>
        </div>
      </div>
    </template>

    <!-- 開拓等級 -->
    <template v-else-if="tab === 'rank'">
      <header class="sec-head">
        <h2>開拓等級</h2>
        <p>從 1 級升到 {{ maxRank }} 級共需 <strong>{{ fmt(totalExp) }}</strong> 經驗值。點建築名稱可以直接看它的材料。</p>
        <p class="legend"><span class="badge">建築</span><span class="badge tool">開拓工具</span><span class="badge accent">其他解鎖</span></p>
      </header>
      <section class="card table-card">
        <div class="table-wrap">
          <table class="guide-table rank-table">
            <thead>
              <tr><th>等級</th><th class="num">升到下一級</th><th class="num">累計</th><th>解鎖</th></tr>
            </thead>
            <tbody>
              <tr v-for="r in rankRows" :key="r.rank" :class="{ milestone: r.unlocks.length || r.notes.length }">
                <td><span class="rank-num">{{ r.rank }}</span></td>
                <td class="num">{{ r.exp ? fmt(r.exp) : '最高等級' }}</td>
                <td class="num muted">{{ fmt(r.total) }}</td>
                <td>
                  <button v-for="b in r.unlocks" :key="b" type="button" class="badge build-link" :title="'查看' + b + '的材料'" @click="goBuilding(b)">{{ b }}<ArrowRight :size="13" /></button>
                  <span v-for="n in r.tools" :key="n" class="badge tool">{{ n }}</span>
                  <span v-for="n in r.notes" :key="n" class="badge accent">{{ n }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>

    <!-- 建築 -->
    <template v-else-if="tab === 'build'">
      <header class="sec-head">
        <h2>建築材料</h2>
        <p>每棟建築由 I 改建到 V，每一階都要先達到需要的開拓等級。</p>
      </header>
      <section v-for="g in buildingGroups" :key="g.name" class="card mat-table-card">
        <h3 class="mat-table-title">{{ g.name }}</h3>
        <div class="mat-table">
          <div class="mt-row mt-head">
            <span>階段</span><span>開拓等級</span><span class="mt-mats-head">需要的材料</span>
          </div>
          <div v-for="b in g.items" :id="'b-' + b.key" :key="b.key" class="mt-row" :class="{ flash: flashKey === b.key }">
            <span class="mt-name">{{ stage(b.name) }}</span>
            <span class="mt-rank"><span class="rank-num">{{ b.rank }}</span></span>
            <div class="mt-mats">
              <span v-for="m in b.mats" :key="m.pouch" class="mat-cell" :title="m.name">
                <icon class="item" :class="'item-' + m.icon" />
                <span class="mc-name">{{ shortName(m.name) }}</span>
                <b>{{ m.count }}</b>
              </span>
            </div>
          </div>
        </div>
      </section>
    </template>

    <!-- 地標 -->
    <template v-else-if="tab === 'landmark'">
      <header class="sec-head">
        <h2>地標</h2>
        <p>地標能讓開拓據點各設施裡工作的魔法人偶能力上升。</p>
      </header>
      <section class="card mat-table-card">
        <div class="mat-table no-rank">
          <div class="mt-row mt-head">
            <span>地標</span><span class="mt-mats-head">需要的材料</span>
          </div>
          <div v-for="b in landmarks" :key="b.key" class="mt-row">
            <span class="mt-name">{{ b.name }}</span>
            <div class="mt-mats">
              <span v-for="m in b.mats" :key="m.pouch" class="mat-cell" :title="m.name">
                <icon class="item" :class="'item-' + m.icon" />
                <span class="mc-name">{{ shortName(m.name) }}</span>
                <b>{{ m.count }}</b>
              </span>
            </div>
          </div>
        </div>
      </section>
    </template>

    <!-- 遠征探索 -->
    <template v-else-if="tab === 'expedition'">
      <header class="sec-head">
        <h2>遠征探索</h2>
        <p>從囤貨倉庫派魔法人偶到各區域探索。每個區域的<strong>稀有素材</strong>固定會帶回，其他素材隨機。</p>
      </header>
      <div class="exp-grid">
        <section v-for="e in expeditions" :key="e.area" class="card exp-card">
          <div class="exp-head">
            <h3>{{ e.area }}</h3>
          </div>
          <div class="exp-rare" :title="e.rare.name">
            <icon class="item" :class="'item-' + e.rare.icon" />
            <div>
              <small>稀有素材・固定帶回</small>
              <strong>{{ e.rare.name }}</strong>
            </div>
          </div>
          <div class="exp-label">可能帶回</div>
          <div class="exp-mats">
            <span v-for="m in e.mats" :key="m.pouch" class="mat-cell" :title="m.name">
              <icon class="item" :class="'item-' + m.icon" />
              <span class="mc-name">{{ shortName(m.name) }}</span>
            </span>
          </div>
        </section>
      </div>
    </template>

    <p class="source-note muted">
      等級經驗值、建築與地標材料、遠征素材取自繁中服遊戲資料；章節整理參考 <a href="https://wrd.ffsusu.com/#/guide" target="_blank" rel="noopener">wrd.ffsusu.com</a>；工具、捕獸道具與山洞的開放等級參考 FFXIV Console Games Wiki 等玩家資料。
    </p>
  </div>
</template>

<script lang="ts">
import { Component, Vue } from "vue-facing-decorator";
import { Compass, TrendingUp, Home, Landmark, Ship, Backpack, Sprout, PawPrint, Factory, Users, Package, ArrowRight } from "lucide-vue-next";
import "@/assets/items.css";
import { Island, ToolRanks, type Building } from "@/model/island";

@Component({
  components: { Compass, TrendingUp, Home, Landmark, Ship, Backpack, Sprout, PawPrint, Factory, Users, Package, ArrowRight },
})
export default class GuideView extends Vue {
  tab = "start";
  flashKey = "";

  goBuilding(name: string) {
    const b = Island.buildings.find(x => x.name === name);
    if (!b) return;
    this.tab = "build";
    this.flashKey = b.key;
    this.$nextTick(() => {
      document.getElementById("b-" + b.key)?.scrollIntoView({ behavior: "smooth", block: "center" });
      window.setTimeout(() => { if (this.flashKey === b.key) this.flashKey = ""; }, 2200);
    });
  }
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

  stage(n: string) {
    const m = n.match(/([IVX]+)$/);
    return m ? "第 " + m[1] + " 階" : n;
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
      15: ["山洞擴建"],
    };
    const tools: Record<number, string[]> = {};
    for (const name of Object.keys(ToolRanks)) {
      const rank = ToolRanks[name];
      if (name === "空手") continue;
      (tools[rank] = tools[rank] ?? []).push(name.replace("開拓用", ""));
    }
    let total = 0;
    return Island.ranks.map(r => {
      const row = {
        rank: r.rank,
        exp: r.exp,
        total,
        unlocks: Island.buildings.filter(b => b.rank === r.rank).map(b => b.name),
        tools: tools[r.rank] ?? [],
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
  h2, h3 {
    margin: 0;
  }
}

.guide-tabs {
  margin-bottom: 8px;

  button {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 40px;
    padding: 0 16px;
    font-size: var(--fs-md);
  }
}

/* 章節標題：大 */
.sec-head {
  margin: 28px 0 14px;

  h2 {
    font-size: 24px;
    font-weight: 800;
    line-height: 1.3;
  }

  p {
    margin: 4px 0 0;
    color: var(--text-2);
    font-size: var(--fs-md);
  }
}

/* 開始之前：步驟 */
.step-cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.step-card {
  position: relative;
  padding: 22px 22px 20px !important;

  .step-no {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 38px;
    height: 38px;
    border-radius: 50%;
    background: var(--accent);
    color: #fff;
    font-size: 19px;
    font-weight: 800;
  }

  h3 {
    margin-top: 12px;
    font-size: 19px;
  }

  p {
    margin: 6px 0 0;
    color: var(--text-2);
    line-height: 1.75;
  }
}

/* 開始之前：小知識（中） */
.tips-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.tip {
  padding: 18px 20px !important;

  .tip-head {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .tip-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    border-radius: 9px;
    background: var(--accent-soft);
    color: var(--accent-soft-text);
    flex: none;
  }

  h3 {
    font-size: 17px;
  }

  p {
    margin: 10px 0 0;
    color: var(--text-2);
    line-height: 1.7;
    font-size: var(--fs-sm);
  }
}

/* 開拓等級 */
.table-card {
  padding: 6px 18px 10px !important;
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
    padding: 12px 10px 8px;
    border-bottom: 2px solid var(--border);
    white-space: nowrap;
  }

  td {
    padding: 7px 10px;
    border-bottom: 1px solid var(--border);
    vertical-align: middle;
  }

  tr:last-child td {
    border-bottom: 0;
  }

  tr.milestone td {
    background: color-mix(in srgb, var(--accent-soft) 35%, transparent);
  }

  .num {
    text-align: right;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  td .badge {
    margin: 2px 4px 2px 0;
  }
}

.rank-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 30px;
  height: 30px;
  padding: 0 6px;
  border-radius: 8px;
  background: var(--surface-3);
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

.sec-head .legend {
  display: flex;
  gap: 6px;
  margin-top: 8px;
}

.badge.tool {
  background: var(--warn-bg);
  color: var(--warn-text);
  border-color: transparent;
}

.badge.build-link {
  cursor: pointer;
  font-family: inherit;
  transition: border-color var(--dur) var(--ease), color var(--dur) var(--ease);

  svg {
    opacity: 0.55;
  }

  &:hover {
    border-color: var(--accent);
    color: var(--accent-text);

    svg {
      opacity: 1;
    }
  }
}

.mt-row.flash {
  border-radius: 10px;
  animation: row-flash 2.2s var(--ease);
}

@keyframes row-flash {
  0%, 60% { background: var(--accent-soft); box-shadow: 0 0 0 6px var(--accent-soft); }
  100% { background: transparent; box-shadow: 0 0 0 6px transparent; }
}

/* 建築／地標：材料表 */
.mat-table-card {
  padding: 18px 20px !important;
  margin-bottom: 14px;
}

.mat-table-title {
  font-size: 19px;
  font-weight: 800;
  padding-bottom: 12px;
  margin-bottom: 4px !important;
  border-bottom: 2px solid var(--border);
}

.mat-table {
  display: flex;
  flex-direction: column;
}

.mt-row {
  display: grid;
  grid-template-columns: 110px 90px minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid var(--border);

  &:last-child {
    border-bottom: 0;
  }
}

.mat-table.no-rank .mt-row {
  grid-template-columns: 150px minmax(0, 1fr);
}

.mt-head {
  padding: 8px 0 6px;
  font-size: var(--fs-xs);
  font-weight: 700;
  color: var(--text-3);
}

.mt-name {
  font-weight: 700;
  font-size: var(--fs-md);
}

.mt-mats {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 8px;
}

.mat-cell {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  height: 44px;
  padding: 0 12px 0 4px;
  border-radius: 9px;
  background: var(--surface-2);
  border: 1px solid var(--border);
  font-size: var(--fs-sm);

  icon.item {
    --scale: 0.85;
    flex: none;
    border-radius: 6px;
  }

  .mc-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  b {
    font-size: var(--fs-md);
    font-variant-numeric: tabular-nums;
  }
}

/* 遠征探索 */
.exp-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.exp-card {
  padding: 18px 20px !important;
  display: flex;
  flex-direction: column;
  gap: 12px;

  h3 {
    font-size: 19px;
    font-weight: 800;
  }
}

.exp-rare {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px 8px 8px;
  border-radius: 10px;
  background: var(--warn-bg);
  color: var(--warn-text);

  icon.item {
    border-radius: 8px;
    flex: none;
  }

  > div {
    display: flex;
    flex-direction: column;
  }

  small {
    font-size: var(--fs-xs);
    font-weight: 600;
    opacity: 0.85;
  }

  strong {
    font-size: var(--fs-md);
  }
}

.exp-label {
  font-size: var(--fs-xs);
  font-weight: 700;
  color: var(--text-3);
  margin-bottom: -4px;
}

.exp-mats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;

  .mat-cell {
    height: 40px;
  }

  icon.item {
    --scale: 0.75;
  }
}

.guide-page .source-note {
  margin-top: 28px;
}

@media (max-width: 1200px) {
  .tips-grid,
  .exp-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .mt-mats {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 767px) {
  .step-cards,
  .tips-grid,
  .exp-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .sec-head h2 {
    font-size: 21px;
  }
  .mt-row,
  .mat-table.no-rank .mt-row {
    grid-template-columns: 1fr auto;
    gap: 8px;
  }
  .mt-head {
    display: none;
  }
  .mt-rank::before {
    content: "開拓等級";
    margin-right: 6px;
    font-size: var(--fs-xs);
    color: var(--text-3);
  }
  .mt-mats {
    grid-column: 1 / -1;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .guide-tabs button {
    font-size: var(--fs-sm);
    padding: 0 10px;
  }
}
</style>
