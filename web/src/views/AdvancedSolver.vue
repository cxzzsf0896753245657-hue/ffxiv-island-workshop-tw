<template>
  <div class="page solver-page">
    <div class="page-header">
      <div>
        <h1>單日求解</h1>
        <p class="subtitle">設定某一天的條件，列出收益最高的工坊佇列組合。</p>
      </div>
      <div class="page-actions">
        <button class="btn btn-primary" type="button" @click="solve">
          <Calculator :size="18" />計算最佳組合
        </button>
      </div>
    </div>

    <div class="solver-layout">
      <div class="solver-side">
        <section class="card cond-card">
          <h2 class="card-title">條件</h2>
          <div class="cond-fields">
            <label for="tension">
              <span>目前工坊氣勢</span>
              <input id="tension" v-model="tension" type="number" min="0" max="35" inputmode="numeric">
            </label>
            <label for="maxTime">
              <span>可用時間（小時）</span>
              <input id="maxTime" v-model="maxTime" type="number" min="4" max="24" inputmode="numeric">
            </label>
            <label for="currentWorker">
              <span>工坊數</span>
              <input id="currentWorker" v-model="currentWorker" type="number" min="1" :max="maxWorker" inputmode="numeric">
            </label>
          </div>
          <div class="cond-date">
            <span class="field-label">需求以哪一天計算</span>
            <date-bar v-model="date" />
          </div>
        </section>

        <details class="card objects-card" :open="!isNarrow">
          <summary>
            <span class="card-title">產品需求與停用</span>
            <span class="muted mji-text-small">點箱子圖示可切換需求</span>
            <ChevronDown :size="18" class="chev" />
          </summary>
          <div class="objects">
            <div class="objects-header">
              <span>產品</span>
              <span>受歡迎度</span>
              <span>需求</span>
              <span>停用</span>
            </div>
            <div
              v-for="(item, index) in objects"
              :key="index"
              class="object-item"
              :class="{ banned: banList[item.Id] }"
            >
              <span
                class="item-name"
                @mouseenter="(evt) => onMouseIn(item.Id, evt)"
                @mouseleave="onMouseOut(item.Id)"
              >{{ trimName(item.Name) }}</span>
              <span class="item-pop">
                <icon class="mji" :class="popularity(item.Id)" />
              </span>
              <span class="item-demand-cell">
                <MjiBox
                  class="item-demand-box"
                  :count="getDemandBox(demands[item.Id])"
                  role="button"
                  title="切換需求"
                  @click="changeDemandBox(item.Id)"
                />
                <input
                  v-if="customDemand"
                  v-model.number="demands[item.Id]"
                  class="item-demand"
                  type="number"
                  aria-label="需求值"
                >
              </span>
              <span class="item-disable">
                <input v-model="banList[item.Id]" type="checkbox" :aria-label="'停用' + trimName(item.Name)">
              </span>
            </div>
          </div>
        </details>
      </div>

      <div class="solver-main">
        <section v-if="setValues.length > 0" class="card picked-card">
          <div class="picked-head">
            <h2 class="card-title">已選的佇列</h2>
            <span class="picked-total">
              <icon class="blue-coin" />{{ sumVal }}
              <span class="muted mji-text-small">成本 {{ sumCost }}<template v-if="solver.config.showNetValue">・淨 {{ netVal }}</template></span>
            </span>
          </div>
          <div class="set-workers">
            <div
              v-for="(worker, index) in setValues"
              :key="index + 1000"
              class="set-worker"
            >
              <batch-view :solver="solver" :batch="worker">
                <button
                  class="icon-btn sm danger"
                  type="button"
                  title="移除這條佇列"
                  aria-label="移除這條佇列"
                  @click="removeSet(index)"
                >
                  <Minus :size="16" />
                </button>
                <div class="set-worker-num">
                  <input
                    type="number"
                    min="0"
                    :max="maxWorker"
                    :value="setSteps[index].worker"
                    @input="setWorkerNum(index, $event)"
                  >
                  <span class="cross">&times;</span>
                </div>
              </batch-view>
            </div>
          </div>
        </section>

        <section class="card results-card">
          <div class="results-head">
            <h2 class="card-title">推薦組合</h2>
            <span v-if="batches.length > 0" class="muted mji-text-small">點一列加入「已選的佇列」</span>
          </div>
          <div v-if="batches.length == 0" class="empty compact">
            <span class="empty-icon"><Calculator :size="26" /></span>
            <p>設定左側條件後，按「計算最佳組合」。</p>
            <button class="btn btn-primary" type="button" @click="solve">
              <Calculator :size="18" />計算最佳組合
            </button>
          </div>
          <div v-else class="batches">
            <div
              v-for="(batch, key1) in batches"
              :key="key1"
              class="mji-info-box batches-item"
              @click="add(key1)"
            >
              <div class="batches-left hide-xs">
                <span class="bench-value">
                  <icon class="blue-coin" />{{ batch.value }}
                </span>
                <span class="bench-cost mji-text-small">成本 {{ batch.cost }}</span>
              </div>
              <div class="batches-right">
                <batch-view
                  v-for="(steps, key2) in batch.batches"
                  :key="key1 * 1000 + key2"
                  :solver="solver"
                  :batch="steps"
                  :delta-val="steps.workerVal"
                >
                  <div class="batch-worker-num">
                    {{ steps.workers }}<span class="cross">&times;</span>
                  </div>
                </batch-view>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>
<script lang="ts">
import { Minus, Calculator, ChevronDown } from "lucide-vue-next";
import { Component, Prop, Vue, Watch } from "vue-facing-decorator";
import { type SolverProxy, type BatchesValues, type BatchValues, WorkerSteps } from "@/model/solver"
import { DemandUtils } from "@/model/data";
import { CraftworkData } from "@/data/data";
import BatchView from "@/components/BatchView.vue";
import DateBar from "@/components/DateBar.vue";
import MjiBox from "@/components/MjiBox.vue";

@Component({
  components: {
    Minus, Calculator, ChevronDown,
    BatchView: BatchView,
    DateBar: DateBar,
    MjiBox: MjiBox
  }
})
export default class AdvancedSolver extends Vue {
  @Prop()
  solver!: SolverProxy;

  batches: BatchesValues[] = [];

  tension: number = 0;
  maxTime: number = 24;
  demands: number[] = [];
  banList: boolean[] = [];
  /**
   * 求解時已有的工坊列表
   */
  setSteps: WorkerSteps[] = [];
  /**
   * 求解得到的取值
   */
  setValues: BatchValues[] = [];

  get banArr() {
    const banArr = [];
    for (let i = 0; i < this.banList.length; i++) {
      if (this.banList[i]) {
        banArr.push(i);
      }
    }
    return banArr;
  }

  currentWorker = 3;

  async solve() {
    let batches = await this.solver.solveMultiDay(this.demands, this.setSteps, this.banArr, this.tension, this.currentWorker, this.maxTime);
    batches.forEach(b => b.batches.forEach(c => { if (c.workerVal != 0) c.workerVal -= this.sumVal; }));
    this.batches = batches.slice(0, 100);
  }

  get pop_pattern() {
    return this.solver.popPattern;
  }

  get objects() {
    return this.solver.Recipes.filter((v) => v.Name);
  }

  get maxWorker() {
    return this.solver.config.workers;
  }
  get sumVal() {
    let val = 0;
    for (let i = 0; i < this.setValues.length; i++) {
      val += this.setValues[i].value * this.setSteps[i].worker;
    }
    return val;
  }

  get sumCost() {
    let cost = 0;
    for (let i = 0; i < this.setValues.length; i++) {
      cost += this.setValues[i].cost * this.setSteps[i].worker;
    }
    return cost;
  }
  get netVal() {
    return this.sumVal - this.sumCost;
  }
  date: number = 0;
  /** 窄螢幕時預設收合產品清單 */
  isNarrow = typeof window !== "undefined" && window.innerWidth < 768;

  get customDemand() {
    return this.date === 0;
  }

  @Watch("date")
  updateDemands() {
    if (this.date === 0) return;
    this.demands = new Array(...this.solver.getPredictDemands(this.date - 1));
  }

  mounted() {
    while (this.demands.length < this.solver.Recipes.length)
      this.demands.push(9);
    while (this.banList.length < this.solver.Recipes.length)
      this.banList.push(false);
  }

  trimName(name: string) {
    return CraftworkData.DisplayName(name);
  }

  popularity(id: number): string {
    if (this.pop_pattern >= this.solver.Popularity.length)
      return "mji-popular-3";
    return "mji-popular-" + this.solver.Popularity[this.pop_pattern][id].toString()
  }

  getDemandBox(val: number) {
    return DemandUtils.GetDemand(val);
  }

  changeDemandBox(id: number) {
    if (!this.customDemand) return;

    let current = DemandUtils.GetDemand(this.demands[id]);
    let next = (current + 1) % 5;
    this.demands[id] = DemandUtils.FromDemand(next);

    this.simulateSet();
    this.solve();
  }

  add(index: number) {
    let batch = this.batches[index];
    batch.batches.forEach(b => {
      this.setSteps.push(new WorkerSteps(b.workers, b.steps));
      this.setValues.push(b);
    });
    this.simulateSet();
    this.solve();
  }

  removeSet(index: number) {
    this.setSteps.splice(index, 1);
    this.setValues.splice(index, 1);
    this.simulateSet();
    this.solve();
  }

  @Watch("demands", { deep: true })
  @Watch("tension")
  async simulateSet() {
    this.setValues = await this.solver.simulateMulti(this.setSteps, this.demands, this.tension);
  }

  setWorkerNum(index: number, evt: Event) {
    let val = Number((evt.target as HTMLInputElement).value);
    this.setSteps[index].worker = val;
    this.simulateSet();
    this.solve();
  }
  onMouseIn(id: number, evt: MouseEvent) {
    this.solver.event.onHoverEnter(id, evt.clientX, evt.clientY);
  }
  onMouseOut(id: number) {
    this.solver.event.onHoverExit(id);
  }
}
</script>
<style lang="scss">
.card-title {
  font-size: 16px;
  font-weight: 700;
  margin: 0;
}

.field-label {
  display: block;
  font-size: var(--fs-xs);
  font-weight: 500;
  color: var(--text-2);
  margin-bottom: 6px;
}

.solver-layout {
  display: grid;
  grid-template-columns: minmax(300px, 380px) minmax(0, 1fr);
  gap: 20px;
  align-items: start;
}

.solver-side,
.solver-main {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.solver-page .card {
  padding: 18px;
}

.cond-fields {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin: 14px 0;

  label {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: var(--fs-xs);
    font-weight: 500;
    color: var(--text-2);
  }

  input {
    width: 100%;
  }
}

.objects-card {
  padding: 0 !important;
  overflow: hidden;

  summary {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px 10px;
    padding: 16px 18px;
    cursor: pointer;
    list-style: none;

    &::-webkit-details-marker {
      display: none;
    }

    .chev {
      margin-left: auto;
      color: var(--text-3);
      transition: transform var(--dur) var(--ease);
    }
  }

  &[open] summary .chev {
    transform: rotate(180deg);
  }
}

.objects {
  max-height: 60vh;
  overflow-y: auto;
  border-top: 1px solid var(--border);
}

.objects-header,
.object-item {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 52px 104px 40px;
  align-items: center;
  gap: 4px;
  padding: 0 14px 0 18px;
}

.objects-header {
  position: sticky;
  top: 0;
  z-index: 1;
  height: 34px;
  background: var(--surface-2);
  border-bottom: 1px solid var(--border);
  font-size: var(--fs-xs);
  font-weight: 600;
  color: var(--text-3);

  span:not(:first-child) {
    text-align: center;
  }
}

.object-item {
  min-height: 40px;
  border-bottom: 1px solid var(--border);
  font-size: var(--fs-sm);

  &:last-child {
    border-bottom: 0;
  }

  &.banned .item-name {
    color: var(--text-3);
    text-decoration: line-through;
  }

  .item-name {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .item-pop,
  .item-disable {
    display: flex;
    justify-content: center;
    align-items: center;
  }

  .item-disable input {
    margin: 0;
  }

  .item-pop icon {
    --scale: 0.6;
  }

  .item-demand-cell {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
  }

  .item-demand-box {
    cursor: pointer;
    white-space: nowrap;

    icon {
      --scale: 0.55;
    }
    .mji-box + .mji-box {
      margin-left: -12px !important;
    }
  }

  input.item-demand {
    width: 48px;
    min-height: 30px !important;
    padding: 2px 4px !important;
    text-align: center;
  }
}

.picked-head,
.results-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 12px;
  margin-bottom: 12px;
}

.picked-total {
  font-size: 20px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;

  .muted {
    font-weight: 400;
    margin-left: 6px;
  }
}

.solver-page .set-workers {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.solver-page .set-worker-num {
  display: flex;
  align-items: center;
  gap: 2px;
  flex: none;
  color: var(--text-2);

  input {
    width: 44px;
    min-height: 32px !important;
    padding: 2px 4px !important;
    text-align: center;
  }
}

.solver-page .batches {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.solver-page .batches-item {
  display: grid;
  grid-template-columns: 76px minmax(0, 1fr);
  gap: 6px;
  padding: 6px;
  cursor: pointer;
  transition: border-color var(--dur) var(--ease), background var(--dur) var(--ease);

  &:hover {
    border-color: var(--accent);
    background: var(--accent-soft);
  }

  .batches-left {
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding-left: 6px;
  }

  .batches-right {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }
}

.empty.compact {
  padding: 28px 12px;
}

@media (max-width: 1100px) {
  .solver-layout {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 567px) {
  .cond-fields {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .solver-page .batches-item {
    grid-template-columns: minmax(0, 1fr);
  }
  .objects-header,
  .object-item {
    grid-template-columns: minmax(0, 1fr) 40px 92px 36px;
    padding: 0 10px 0 14px;
  }
}
</style>
