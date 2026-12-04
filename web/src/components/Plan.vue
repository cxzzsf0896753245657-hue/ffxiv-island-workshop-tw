<template>
  <div class="plan mji-wooden-plate" :class="{ 'layout-week': isWeek }">
    <slot name="header" />
    <div class="plan-header">
      <div class="plan-total">
        <div class="plan-name">
          <strong v-if="index !== undefined">排班表 {{ index + 1 }}</strong>
          <span v-if="weekLabel" class="week-tag" :class="{ next: weekLabel.includes('下週'), past: weekLabel.includes('已過') }">{{ weekLabel }}</span>
        </div>
        <div class="plan-stats">
          <div class="ps-stat ps-main">
            <span class="stat-label">總收益</span>
            <span class="total-value"><icon class="blue-coin" />{{ fmt(sumVal) }}</span>
          </div>
          <div class="ps-stat">
            <span class="stat-label">材料成本</span>
            <span class="stat-value">{{ fmt(sumCost) }}</span>
          </div>
          <div v-if="solver.config.showNetValue" class="ps-stat">
            <span class="stat-label">淨收益</span>
            <span class="stat-value">{{ fmt(netVal) }}</span>
          </div>
        </div>
      </div>
      <div class="plan-actions">
        <div class="layout-switch segmented" role="group" aria-label="顯示方式">
          <button type="button" :class="{ active: isWeek }" title="7 天並排" @click="setLayout('week')">
            <Columns3 :size="16" /><span class="hide-xs">7 天並排</span>
          </button>
          <button type="button" :class="{ active: !isWeek }" title="一天一列" @click="setLayout('list')">
            <Rows3 :size="16" /><span class="hide-xs">一天一列</span>
          </button>
        </div>
        <button class="btn btn-sm btn-ghost" type="button" title="複製成文字" @click="copyToClipboard">
          <component :is="copied ? 'Check' : 'Copy'" :size="17" />
          <span class="hide-xs">{{ copied ? '已複製' : '複製文字' }}</span>
        </button>
        <button
          v-if="removeable"
          class="icon-btn danger"
          type="button"
          title="刪除這份排班表"
          aria-label="刪除這份排班表"
          @click="onClose"
        >
          <Trash2 :size="19" />
        </button>
      </div>
    </div>

    <div class="plan-batches">
      <div
        v-for="(val, index) in batchValues"
        :key="index"
        :ref="'day' + index"
        class="plan-batch mji-info-box"
        :class="{ 'is-rest': isRest(index) && (isMax || hideBtn) }"
      >
        <!--左側資訊欄-->
        <div class="plan-batch-info">
          <span class="day-label">第 {{ index + 1 }} 天</span>
          <template v-if="!isRest(index)">
            <span class="value">
              <icon class="blue-coin" />{{ fmt(getDayValue(index)) }}
            </span>
            <button
              v-if="!hideBtn"
              class="icon-btn sm danger day-remove"
              type="button"
              :aria-label="'清除第 ' + (index + 1) + ' 天'"
              title="清除這天"
              @click="del(index)"
            >
              <Eraser :size="16" />
            </button>
          </template>
        </div>
        <!--排班欄-->
        <div class="plan-content">
          <template v-if="workerSteps[index].length == 0">
            <button
              v-if="!isMax && !hideBtn"
              class="plan-add"
              type="button"
              @click="edit(index)"
            >
              <Plus :size="18" />
              <span>安排這天</span>
            </button>
            <div
              v-else
              class="plan-rest"
            >
              <Moon :size="17" /><span>休息日</span>
            </div>
          </template>
          <div
            v-else
            class="plan-workers"
          >
            <div
              v-for="(worker, subindex) in val"
              :key="index * 100 + subindex"
              class="plan-worker"
            >
              <span class="worker-badge" :title="workerSteps[index][subindex].worker + ' 間工坊做這條佇列'">
                {{ workerSteps[index][subindex].worker }}<small>間</small>
              </span>
              <steps-comp
                :solver="solver"
                :values="worker.stepValues"
                :steps="worker.steps"
                :favors="favors.map(x => x.id)"
                class="plan-steps"
                @click="edit(index)"
              />
            </div>
          </div>
        </div>
      </div>
      <!--貓耳小員的請求-->
      <div class="plan-favors plan-batch mji-info-box" v-if="favors && !hideBtn">
        <div class="plan-batch-info">
          <span class="day-label">請求</span>
        </div>
        <div class="plan-content">
          <div v-for="(item, index) in favors" class="plan-favor-item mji-step-box" :key="index" @click="editFavor(index)" @mouseenter="evt => onMouseIn(item.id, evt)" @mouseleave="onMouseOut(item.id)">
            <icon class="item" :class="getFavorIcon(item.id)" />
            <div class="favor-item-body">
              <span>{{getFavorName(item.id)}}</span>
            </div>
            <span class="favor-item-state">
              <icon class="mji mji-true" v-if="getFavorFinished(item.id) >= item.num"></icon>
              <span v-else>{{ getFavorFinished(item.id) }}/{{ item.num }}</span>
            </span>
          </div>
          <div class="plan-favor-item" v-if="favors.length < 3" @click="editFavor(favors.length)">
            <button class="plan-add" type="button">
              <Plus :size="17" /><span>加入貓耳小員的請求</span>
            </button>
          </div>
          <button class="btn btn-sm favor-scan-btn" type="button" title="從截圖讀取請求" @click="$emit('scan-favor')">
            <ImageUp :size="17" /><span class="hide-xs">截圖讀取</span>
          </button>
        </div>
      </div>
    </div>

    <details
      v-if="!solver.config.hideIngredients"
      class="plan-ingredients"
    >
      <summary>
        <Package :size="18" />
        <span>這週需要的材料</span>
        <span class="muted">{{ ingredientCount }} 種</span>
        <ChevronDown :size="18" class="chev" />
      </summary>
      <ingrid-comp
        class="ingredients-grid"
        :solver="solver"
        :steps="flatSteps"
      />
    </details>
    <slot name="footer" />
  </div>
</template>
<script lang="ts">
import { planToShare } from "@/model/share";
import type { SolverProxy, BatchValues, WorkerSteps, FavorItem } from "@/model/solver";
import { Component, Prop, Vue, Watch } from "vue-facing-decorator";
import Close from "./Close.vue";
import ingredients from "./Ingredients.vue";
import Steps from "./Steps.vue";
import { Utils } from "@/model/data";
import { CraftworkData } from "@/data/data";
import { Copy, Check, Trash2, Eraser, Plus, Moon, Package, ChevronDown, ImageUp, Columns3, Rows3 } from "lucide-vue-next";
import { viewPref, type PlanLayout } from "@/model/viewPref";
@Component({
  components: {
    StepsComp: Steps,
    IngridComp: ingredients,
    Close: Close,
    Copy, Check, Trash2, Eraser, Plus, Moon, Package, ChevronDown, ImageUp, Columns3, Rows3,
  },
  emits: ["addSteps", "delSteps", "remove", "scan-favor"]
})
export default class PlanView extends Vue {
  @Prop()
  solver!: SolverProxy;

  @Prop()
  workerSteps!: WorkerSteps[][];

  @Prop()
  favors!: FavorItem[];

  @Prop()
  removeable?: boolean;

  @Prop()
  hideShare?: boolean;

  @Prop()
  hideBtn?: boolean;

  @Prop()
  index?: number;

  @Prop()
  weekLabel?: string;

  copied = false;

  get isWeek() {
    return viewPref.planLayout === "week";
  }

  setLayout(v: PlanLayout) {
    viewPref.planLayout = v;
  }

  fmt(n: number) {
    return (n ?? 0).toLocaleString("en-US");
  }

  isRest(d: number) {
    const w = this.workerSteps[d];
    return !w || w.every(v => v.steps.length === 0);
  }

  barWidth(d: number) {
    let max = 0;
    for (let i = 0; i < this.batchValues.length; i++) {
      if (!this.isRest(i)) max = Math.max(max, this.getDayValue(i));
    }
    if (max <= 0 || this.isRest(d)) return 0;
    return Math.max(8, Math.round(this.getDayValue(d) / max * 100));
  }

  scrollToDay(d: number) {
    const ref = this.$refs['day' + d];
    const el = (Array.isArray(ref) ? ref[0] : ref) as HTMLElement | undefined;
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
    el?.classList.add("flash");
    setTimeout(() => el?.classList.remove("flash"), 900);
  }

  get ingredientCount() {
    const ids = new Set<number>();
    for (const id of this.flatSteps ?? []) {
      const r = this.solver.data.GetRecipe(id);
      for (const ing of r?.Ingredients ?? []) {
        if (ing.Count > 0) ids.add(ing.Id);
      }
    }
    return ids.size;
  }

  batchValues: BatchValues[][] = [];

  getDayValue(day: number) {
    let vals = this.batchValues[day];
    let steps = this.workerSteps[day];
    let sum = 0;
    for (let i = 0; i < vals.length; i++) {
      const workers = steps[i].worker;
      const value = vals[i].value;
      sum += workers * value;
    }
    return sum;
  }

  get sumVal() {
    let sum = 0;
    for (let i = 0; i < this.batchValues.length; i++) {
      for (let j = 0; j < this.batchValues[i].length; j++) {
        sum += this.batchValues[i][j].value * this.workerSteps[i][j]?.worker ?? 0;
      }
    }
    return sum;
  }

  get sumCost() {
    let sum = 0;
    for (let i = 0; i < this.batchValues.length; i++) {
      for (let j = 0; j < this.batchValues[i].length; j++) {
        sum += this.batchValues[i][j].cost * this.workerSteps[i][j]?.worker ?? 0;
      }
    }
    return sum;
  }

  get netVal() {
    return this.sumVal - this.sumCost;
  }

  get flatSteps() {
    let arr: number[] = [];
    for (let i = 0; i < this.workerSteps.length; i++) {
      for (let j = 0; j < this.workerSteps[i].length; j++) {
        let worker = this.workerSteps[i][j];
        for (let k = 0; k < worker.worker; k++) {
          arr.push(...worker.steps);
        }
      }
    }
    return arr;
  }

  @Watch("workerSteps", { deep: true })
  async recalculateValue() {
    await this.solver.init();

    // console.log("steps", this.workerSteps);
    this.batchValues = await this.solver.simulateMultiWeek(this.workerSteps);
    // console.log("values", this.batchValues);
  }

  mounted() {
    this.recalculateValue();
  }

  onClose() {
    this.$emit("remove");
  }

  edit(day: number) {
    this.$emit("editSteps", day);
  }

  del(day: number) {
    this.$emit("delSteps", day);
  }

  get maxWorker() {
    return this.solver.config.workers;
  }

  setWorkerNum(day: number, index: number, evt: Event) {
    let val = Number((evt.target as HTMLInputElement).value);
    let workers = [];
    for (let i = 0; i < this.workerSteps[day].length; i++) {
      workers.push(this.workerSteps[day][i].worker);
    }
    Utils.ChangeArrayVal(workers, index, val, this.maxWorker);
    for (let i = 0; i < this.workerSteps[day].length; i++) {
      this.workerSteps[day][i].worker = workers[i];
    }
  }

  get isMax() {
    let sum = 0;
    for (let i = 0; i < this.workerSteps.length; i++) {
      let steps = this.workerSteps[i];
      for (let j = 0; j < steps.length; j++) {
        if (steps[j].steps.length > 0) {
          sum++;
          break;
        }
      }
    }
    return sum >= 5;
  }

  getShareCode() {
    return planToShare(this.workerSteps);
  }

  copyToClipboard(evt: MouseEvent) {
    // todo: generate text
    let text = "總收益: " + this.sumVal + " (成本: " + this.sumCost + ")\n";
    for (let i = 0; i < 7; i++) {
      const element = this.workerSteps[i];
      text += "第" + (i+1).toString() + "天: ";
      if (element.length === 0) {
        text += "休息\n";
        continue;
      } else {
        text += this.getDayValue(i) + "\n";
      }
      for (let j = 0; j < element.length; j++) {
        const ws = element[j];
        text += "    " + ws.worker.toString() + "× ";
        for (let k = 0; k < ws.steps.length; k++) {
          const step = ws.steps[k];
          text += CraftworkData.DisplayName(this.solver.data.GetRecipe(step).Name);
          if (k < ws.steps.length - 1) {
            text += ", ";
          }
        }
        text += "\n";
      }
    }
    if (this.favors.length > 0) {
      text += "貓耳小員的請求: ";
      for (let i = 0; i < this.favors.length; i++) {
        const fav = this.favors[i];
        text += CraftworkData.DisplayName(this.solver.data.GetRecipe(fav.id).Name);
        const finished = this.getFavorFinished(fav.id);
        text += "(" + finished + "/" + fav.num + ")"
        if (i < this.favors.length - 1) {
          text += ", ";
        }
      }
    }
    navigator.clipboard.writeText(text).then(() => {
      this.copied = true;
      setTimeout(() => this.copied = false, 1800);
    }).catch((e) => console.warn(e));
    evt.preventDefault();
  }

  getFavorIcon(id: number) {
    return "item-" +  this.solver.Recipes[id].Icon;
  }

  getFavorName(id: number) {
    return CraftworkData.DisplayName(this.solver.Recipes[id].Name);
  }

  getFavorFinished(id: number) {
    let count = 0;
    this.workerSteps.forEach(day => {
      day.forEach(steps => count += steps.getRecipeProduct(id));
    });
    return count;
  }

  editFavor(index: number) {
    this.$emit("edit-favor", index)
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
.plan.mji-wooden-plate {
  padding: 24px;
}

/* ---------- 標頭 ---------- */
.plan-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 18px;

  align-items: center;

  .plan-total {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 14px;
    min-width: 0;
  }

  .total-value {
    display: inline-flex;
    align-items: center;
  }

  .plan-cost {
    white-space: nowrap;
  }

  .plan-label {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
    font-size: var(--fs-sm);
    color: var(--text-2);
    font-weight: 600;
  }

  .week-tag {
    display: inline-flex;
    align-items: center;
    height: 24px;
    padding: 0 9px;
    border-radius: 99px;
    background: var(--accent-soft);
    color: var(--accent-soft-text);
    font-size: var(--fs-xs);
    font-weight: 700;

    &.next {
      background: var(--warn-bg);
      color: var(--warn-text);
    }

    &.past {
      background: var(--surface-3);
      color: var(--text-3);
    }
  }

  .total-value {
    font-size: 40px;
    font-weight: 800;
    line-height: 1.1;
    letter-spacing: -0.01em;
    color: var(--text);

    icon.blue-coin {
      --scale: 0.8;
      vertical-align: -6px;
      margin-right: 4px;
    }
  }

  .plan-cost {
    font-size: var(--fs-sm);
    color: var(--text-2);
    font-variant-numeric: tabular-nums;
  }

  .plan-actions {
    display: flex;
    align-items: center;
    gap: 2px;
    flex-wrap: wrap;
    justify-content: flex-end;

    .btn-sm {
      min-height: 38px;
      font-size: var(--fs-sm);
    }
  }
}

/* ---------- 一週總覽 ---------- */
.week-strip {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 8px;
  margin-bottom: 18px;
}

.week-day {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding: 10px 12px 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--text);
  font: inherit;
  text-align: left;
  cursor: pointer;
  min-width: 0;
  transition: border-color var(--dur) var(--ease), background var(--dur) var(--ease);

  &:hover {
    border-color: var(--accent);
  }

  .wd-label {
    font-size: var(--fs-sm);
    color: var(--text-2);
    font-weight: 600;
  }

  .wd-value {
    font-size: 21px;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
    line-height: 1.25;
    white-space: nowrap;
  }

  .wd-bar {
    display: block;
    width: 100%;
    height: 6px;
    margin-top: 6px;
    border-radius: 99px;
    background: var(--surface-3);
    overflow: hidden;

    span {
      display: block;
      height: 100%;
      border-radius: inherit;
      background: var(--accent);
    }
  }

  &.rest {
    background: var(--surface-2);

    .wd-value {
      color: var(--text-3);
      font-weight: 600;
      font-size: 18px;
    }
  }
}

/* ---------- 每天 ---------- */
.plan-batches {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.plan-batch {
  display: flex;
  align-items: stretch;
  gap: 12px;
  padding: 10px;
  margin: 0;
  scroll-margin: 80px;
  transition: box-shadow 300ms var(--ease);

  &.flash {
    box-shadow: 0 0 0 3px var(--accent);
  }

  &.is-rest {
    padding-top: 6px;
    padding-bottom: 6px;
  }
}

.plan-batch-info {
  display: flex;
  flex: none;
  width: 96px;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 2px;
  padding-left: 6px;

  .day-label {
    font-weight: 700;
    font-size: 16px;
  }

  .value {
    font-size: 18px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;

    icon.blue-coin {
      --scale: 0.42;
    }
  }

  .day-remove {
    width: 28px;
    height: 28px;
    margin-left: -6px;
    opacity: 0.5;
  }
}

.plan-batch:hover .day-remove,
.day-remove:focus-visible {
  opacity: 1;
}

.plan-content {
  display: flex;
  flex: 1;
  min-width: 0;
}

.plan-workers {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.plan-worker {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 8px;
}

.worker-badge {
  display: inline-flex;
  align-items: baseline;
  justify-content: center;
  gap: 1px;
  flex: none;
  width: 46px;
  height: 36px;
  line-height: 36px;
  border-radius: 8px;
  background: var(--accent-soft);
  color: var(--accent-soft-text);
  font-size: 18px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;

  small {
    font-size: 12px;
    font-weight: 600;
  }
}

.plan-rest,
.plan-add {
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 52px;
  border-radius: var(--radius-sm);
  font: 600 var(--fs-md) / 1 var(--font);
}

.plan-rest {
  min-height: 36px;
  justify-content: flex-start;
  color: var(--text-3);
  background: transparent;
  font-weight: 500;
}

.plan-add {
  background: transparent;
  border: 1.5px dashed var(--border-strong);
  color: var(--text-2);
  cursor: pointer;
  transition: border-color var(--dur) var(--ease), color var(--dur) var(--ease), background var(--dur) var(--ease);

  &:hover {
    border-color: var(--accent);
    color: var(--accent-text);
    background: var(--accent-soft);
  }
}

.plan-favor-item,
.plan-steps {
  cursor: pointer;
}

/* 排班表格子只顯示名稱與製作時間，不顯示個別產品的青船幣 */
.plan-steps .step-value {
  display: none !important;
}

.plan-steps .item-desc span.text::before {
  content: none !important;
}

/* 7 天並排：名稱下面只顯示製作時間，避免文字被截斷 */
.plan.layout-week .plan-steps .item-desc > :not(.step-time) {
  display: none !important;
}

.plan-steps .step-time {
  font-weight: 600;
  color: var(--text-2);
}

.plan.layout-week .plan-steps .item-name {
  font-size: 14px !important;
  line-height: 1.25 !important;
}

.plan-steps:hover .step-item,
.plan-favor-item.mji-step-box:hover {
  border-color: var(--accent);
}

/* ---------- 請求 ---------- */
.plan-favors {
  .plan-content {
    gap: 8px;
  }

  .plan-favor-item {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    user-select: none;
    flex: 1;
    min-width: 0;
    min-height: 52px;
    padding: 2px 10px 2px 3px;

    icon.item {
      border-radius: 6px;
    }

    .favor-item-body {
      flex: 1;
      min-width: 0;
      span {
        display: block;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        font-size: var(--fs-md);
        font-weight: 600;
      }
    }
    .favor-item-state {
      font-size: var(--fs-sm);
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      icon {
        --scale: 0.6;
      }
    }
  }
}

.favor-scan-btn {
  flex: none;
  align-self: center;
  min-height: 52px !important;
}

/* ---------- 材料 ---------- */
.plan-ingredients {
  margin-top: 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface-2);

  summary {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 52px;
    padding: 0 16px;
    cursor: pointer;
    list-style: none;
    font-weight: 700;

    &::-webkit-details-marker {
      display: none;
    }

    .muted {
      font-weight: 500;
      font-size: var(--fs-sm);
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

  .ingredients-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
    column-gap: 24px;
    padding: 4px 16px 14px;
  }
}

/* ---------- 一天一列：精簡高度，讓 7 天放進一個畫面 ---------- */
.plan:not(.layout-week) {
  .plan-header {
    margin-bottom: 10px;

    .plan-total {
      gap: 4px 10px;
    }

    .total-value {
      font-size: 20px;
      font-weight: 700;

      icon.blue-coin {
        --scale: 0.45;
      }
    }

    .plan-cost {
      font-size: var(--fs-xs);
    }
  }

  .plan-batches {
    gap: 5px;
  }

  .plan-batch {
    padding: 5px 8px;
    gap: 10px;

    &.is-rest {
      padding-top: 3px;
      padding-bottom: 3px;
    }
  }

  .plan-workers {
    gap: 4px;
  }

  .plan-steps .step-item {
    min-height: 46px;
  }

  .worker-badge {
    height: 32px;
    line-height: 32px;
  }

  .plan-rest {
    min-height: 30px;
  }

  .plan-add {
    min-height: 46px;
  }

  .plan-favors .plan-favor-item,
  .favor-scan-btn {
    min-height: 46px !important;
  }

  .plan-ingredients {
    margin-top: 10px;

    summary {
      min-height: 44px;
    }
  }
}

.plan.layout-week .plan-header {
  margin-bottom: 10px;

  .plan-total {
    gap: 4px 10px;
  }

  .total-value {
    font-size: 20px;
    font-weight: 700;

    icon.blue-coin {
      --scale: 0.45;
    }
  }

  .plan-cost {
    font-size: var(--fs-xs);
  }
}

/* ---------- 顯示方式切換 ---------- */
.layout-switch {
  margin-right: 6px;

  button {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 34px;
    padding: 0 10px;
    font-size: var(--fs-sm);
  }
}

/* ---------- 7 天並排 ---------- */
.plan.layout-week {
  .plan-batches {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 8px;
    align-items: stretch;
  }

  .plan-batch {
    flex-direction: column;
    gap: 8px;
    padding: 8px;
    min-width: 0;
    align-items: stretch;

    &.is-rest {
      padding: 8px;
    }
  }

  .plan-batch-info {
    width: auto;
    flex-direction: row;
    align-items: center;
    justify-content: flex-start;
    flex-wrap: nowrap;
    gap: 6px;
    position: relative;
    min-height: 26px;
    padding: 0 26px 6px 2px;
    border-bottom: 1px solid var(--border);
    white-space: nowrap;

    .day-label {
      font-size: var(--fs-sm);
      color: var(--text-2);
    }

    .value {
      font-size: var(--fs-sm);
      color: var(--text-2);
      font-weight: 600;
    }

    .day-remove {
      position: absolute;
      right: -4px;
      top: -3px;
      margin: 0;
    }
  }

  .plan-content {
    flex-direction: column;
  }

  .plan-workers {
    gap: 8px;
  }

  .plan-worker {
    flex-direction: column;
    align-items: stretch;
    gap: 4px;
  }

  .worker-badge {
    width: auto;
    height: 26px;
    line-height: 26px;
    font-size: 15px;
    justify-content: flex-start;
    padding: 0 8px;
  }

  .plan-steps.steps {
    flex-direction: column;
    flex-flow: column nowrap !important;
    gap: 3px;

    .step-item {
      width: 100% !important;
      flex: none !important;
      min-width: 0;
    }

    /* 高度依製作時間：4h : 6h : 8h = 2 : 3 : 4 */
    .step-item {
      min-height: 0;
    }

    .step-4 { height: 52px !important; }
    .step-6 { height: 78px !important; }
    .step-8 { height: 104px !important; }

    [step-style=monospace] & .step-item {
      height: 52px !important;
    }
  }

  .plan-add,
  .plan-rest {
    min-height: 100%;
    flex-direction: column;
    justify-content: center;
  }

  .plan-rest {
    align-items: center;
  }

  .plan-favors {
    grid-column: 1 / -1;
    flex-direction: row;

    .plan-batch-info {
      width: 64px;
      border-bottom: 0;
      padding: 0 0 0 6px;
    }

    .plan-content {
      flex-direction: row;
    }
  }
}

@media (max-width: 1100px) {
  .plan.layout-week .plan-batches {
    grid-template-columns: repeat(7, minmax(150px, 1fr));
    overflow-x: auto;
    padding-bottom: 6px;
    scroll-snap-type: x proximity;

    .plan-batch {
      scroll-snap-align: start;
    }

    .plan-favors {
      position: sticky;
      left: 0;
      justify-self: start;
      width: min(100%, calc(100vw - 150px));
    }
  }
}

@media (max-width: 767px) {
  .plan.layout-week .plan-batches .plan-favors {
    width: min(100%, calc(100vw - 48px));
  }
}

/* ---------- 響應式 ---------- */
@media (max-width: 1100px) {
  .week-strip {
    gap: 6px;
  }
  .week-day {
    padding: 8px 8px 10px;

    .wd-value {
      font-size: 17px;
    }
  }
}

@media (max-width: 767px) {
  .plan.mji-wooden-plate {
    padding: 16px 12px;
  }
  .plan-header .total-value {
    font-size: 32px;
  }
  .week-strip {
    grid-template-columns: repeat(7, minmax(84px, 1fr));
    overflow-x: auto;
    margin: 0 -12px 16px;
    padding: 0 12px 4px;
    scroll-snap-type: x proximity;
  }
  .week-day {
    scroll-snap-align: start;
  }
  .plan-batch {
    flex-direction: column;
    gap: 8px;
    padding: 8px;
  }
  .plan-batch-info {
    width: auto;
    flex-direction: row;
    align-items: center;
    gap: 12px;
    padding: 2px 4px 0;

    .day-remove {
      margin-left: auto;
      opacity: 1;
    }
  }
  .plan-batch.is-rest {
    flex-direction: row;
    align-items: center;

    .plan-rest {
      justify-content: flex-end;
      padding-right: 6px;
    }
  }
  .worker-badge {
    width: 40px;
    font-size: 16px;
  }
  .plan-favors {
    .plan-batch-info {
      display: none;
    }
    .plan-content {
      flex-direction: column;
    }
  }
}

/* ---------- 標題列：名稱＋數據 ---------- */
.plan .plan-header {
  align-items: center;
  padding-bottom: 12px;
  margin-bottom: 12px !important;
  border-bottom: 1px solid var(--border);

  .plan-total {
    gap: 6px 22px !important;
  }

  .plan-name {
    display: flex;
    align-items: center;
    gap: 8px;

    strong {
      font-size: 17px;
      font-weight: 800;
      color: var(--text);
    }
  }

  .plan-stats {
    display: flex;
    align-items: stretch;
    flex-wrap: wrap;
  }

  .ps-stat {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 1px;
    padding: 0 18px;
    border-left: 1px solid var(--border);

    &:first-child { padding-left: 0; border-left: 0; }
  }

  .stat-label {
    font-size: var(--fs-xs);
    font-weight: 600;
    color: var(--text-3);
  }

  .stat-value {
    font-size: 16px;
    font-weight: 700;
    color: var(--text-2);
    font-variant-numeric: tabular-nums;
    line-height: 1.25;
  }

  .total-value {
    font-size: 22px !important;
    font-weight: 800 !important;
    line-height: 1.15 !important;
    font-variant-numeric: tabular-nums;

    icon.blue-coin {
      --scale: 0.5 !important;
      vertical-align: -3px !important;
      margin-right: 4px;
    }
  }
}
</style>
