<template>
  <div>
    <popup
      v-if="shareCode"
      :no-close="true"
    >
      <DemandShare
        class="demand-share"
        :solver="solver"
        :share-code="shareCode"
        @on-apply="onShareApply"
      />
    </popup>
    <popup
      v-else-if="showCurrentPopup"
      @close="hideCurrentPopup = true"
    >
      <div class="mji-wooden-plate">
        <div class="mji-title mji-text-brown">提示</div>
        <div class="mji-text-brown">
          今天是無人島第 {{ currentWeek + 1 }} 周<br>要使用內建的需求趨勢嗎？
        </div>
        <div
          class="mji-footer"
          style="text-align: right;"
        >
          <button 
            class="mji mji-text-brown"
            @click="useCurrent"
          >
            使用
          </button>
          <button
            class="mji mji-text-brown"
            @click="hideCurrentPopup = true"
          >
            取消
          </button>
        </div>
      </div>
    </popup>
    <!-- 一行工具列：週次狀態在左，受歡迎度模式與操作在右 -->
    <div class="pattern-bar">
      <span class="weekly-week">第 {{ currentWeek + 1 }} 週</span>
      <span v-if="solver.isCurrentWeekPattern" class="badge accent" :title="solver.config.autoWeeklyPattern ? '每週二 16:00（台北時間）自動更新' : '自動更新已關閉（可在設定中開啟）'"><CircleCheck :size="14" />本週內建趨勢</span>
      <template v-else>
        <span class="badge warn"><CircleAlert :size="14" />不是本週趨勢</span>
        <button class="btn btn-sm btn-soft" type="button" @click="applyThisWeek">套用本週趨勢</button>
      </template>
      <span class="pb-spacer" />
      <label class="pb-pop" for="pop-pattern" title="受歡迎度模式（1–100），每週二 16:00 更新">
        <span class="hide-xs">受歡迎度模式</span><span class="show-xs">人氣模式</span>
        <input
          id="pop-pattern"
          v-model.number="popPattern"
          type="number"
          min="1"
          max="100"
          inputmode="numeric"
        >
      </label>
      <button class="btn btn-sm" type="button" title="用遊戲內資料推算需求趨勢" @click="$emit('view-predict')">
        <FileSearch :size="15" /><span class="hide-xs">用資料推算</span><span class="show-xs">推算</span>
      </button>
      <button class="btn btn-sm btn-ghost" type="button" title="清除所有趨勢設定" @click="reset">
        <RotateCcw :size="15" />清除
      </button>
      <router-link class="btn btn-sm btn-ghost" :to="'/pat/' + nextShareCode" title="預覽下週的需求趨勢">
        下週<ArrowRight :size="15" />
      </router-link>
    </div>

    <div class="recipes table-wrap">
      <div class="recipe-grid">
        <div class="recipe-header">
          <span class="recipe-name sticky-col">
            <sort-label :active="sortMethod === 1" :active-up="sortDir" @click="sort(1, $event)">產品</sort-label>
          </span>
          <span class="recipe-theme">
            <span>分類</span>
            <button v-if="themeFilter > 0" type="button" class="theme-clear" :title="'取消篩選「' + themeName(themeFilter) + '」'" @click="themeFilter = 0">
              {{ themeName(themeFilter) }}<X :size="13" />
            </button>
          </span>
          <span class="recipe-pop">
            <sort-label :active="sortMethod === 2" :active-up="sortDir" @click="sort(2, $event)"><span class="lbl-long">受歡迎度</span><span class="lbl-short">人氣</span></sort-label>
          </span>
          <span class="recipe-value">
            <sort-label :active="sortMethod === 3" :active-up="sortDir" @click="sort(3, $event)">基礎時薪</sort-label>
          </span>
          <span class="recipe-pattern">
            <sort-label :active="sortMethod === 4" :active-up="sortDir" @click="sort(4, $event)">需求趨勢</sort-label>
          </span>
          <span v-for="(id) in 7" :key="id" class="recipe-demand">
            <sort-label :active="sortMethod === id + 4" :active-up="sortDir" @click="sort(id + 4, $event)">第{{ id }}天</sort-label>
          </span>
        </div>
        <div
          v-for="(item, index) in objects"
          :key="index"
          class="recipe-item"
        >
          <span
            class="recipe-name sticky-col"
            @mouseenter="(evt) => onMouseIn(item.Id, evt)"
            @mouseleave="onMouseOut(item.Id)"
          >
            <icon class="item" :class="'item-'+item.Icon" />
            <span class="name-text">{{ trimName(item.Name) }}</span>
          </span>
          <span class="recipe-theme">
            <button
              v-for="th in themesOf(item)"
              :key="th"
              type="button"
              class="theme-tag"
              :class="{ on: themeFilter === th }"
              :title="'只看「' + themeName(th) + '」'"
              @click="themeFilter = themeFilter === th ? 0 : th"
            >{{ themeName(th) }}</button>
          </span>
          <span class="recipe-pop">
            <icon class="mji" :class="popularity(item.Id)" />
          </span>
          <span class="recipe-value num">{{ getBasicPriceStr(item) }}</span>
          <span class="recipe-pattern">
            <select v-model="demandPattern[item.Id]" :aria-label="trimName(item.Name) + ' 需求趨勢'">
              <option
                v-for="(value, id) in patternNames"
                :key="id"
                :value="id"
              >{{ value }}</option>
            </select>
          </span>
          <span v-for="(day) in 7" :key="day" class="recipe-demand">
            <MjiBox class="demand" :count="getDemandIcons(item.Id, day)" />
            <span class="demand-num">{{ getDemand(item.Id, day) }}</span>
          </span>
        </div>
      </div>
    </div>
  </div>
</template>
<script lang="ts">
import type { SolverProxy } from "@/model/solver";
import { Component, Prop, Vue, Watch } from "vue-facing-decorator";
import { DemandUtils, PatternNames } from "@/model/data";
import { CraftworkData, CraftworkObject } from "@/data/data";
import HistoryPattern from "@/data/pattern.json";
import { CircleCheck, CircleAlert, ArrowRight, Copy, Check, FileSearch, RotateCcw, X } from "lucide-vue-next";
import SortLabel from "./SortLabel.vue";
import Dialog from "./Dialog.vue";
import DemandShare from "./DemandShare.vue";
import MjiBox from "./MjiBox.vue";
import { FromShareCode } from "@/model/share";

@Component({
  emits: [
    "view-predict"
  ],
  components: {
    CircleCheck, CircleAlert, ArrowRight, Copy, Check, FileSearch, RotateCcw, X,
    SortLabel: SortLabel,
    Popup: Dialog,
    DemandShare: DemandShare,
    MjiBox: MjiBox
  }
})
export default class DemandPattern extends Vue {
  @Prop()
  solver!: SolverProxy;

  /**
   * 輸入的分享程式碼
   */
  @Prop()
  inputShareCode?: string;

  hideCurrentPopup = false;
  
  get showCurrentPopup() {
    return !this.solver.config.autoWeeklyPattern && !this.hideCurrentPopup && this.solver.popPattern !== this.currentPopPattern;
  }

  get config() {
    return this.solver.config;
  }

  get patternNames() {
    return PatternNames;
  }

  get demandPattern() {
    return this.config.demandPatterns;
  }

  get popPattern() {
    return this.solver.popPattern;
  }

  set popPattern(val: number) {
    if (val <= 0 || val > 100) return;
    this.solver.popPattern = val;
  }

  currentCode = "";
  get shareCode() {
    return this.inputShareCode || this.currentCode;
  }
  
  get currentWeek() {
    return this.solver.week;
  }

  get currentShareCode() {
    const index = this.currentWeek % HistoryPattern.length;
    return HistoryPattern[index];
  }

  get currentPopPattern() {
    return FromShareCode(this.currentShareCode)[0];
  }

  copied = false;

  copyShareLink() {
    navigator.clipboard.writeText(this.shareLink).then(() => {
      this.copied = true;
      setTimeout(() => this.copied = false, 1800);
    }).catch((e) => console.warn(e));
  }

  get nextShareCode() {
    const n = HistoryPattern.length;
    return HistoryPattern[(this.currentWeek + 1) % n];
  }

  async applyThisWeek() {
    await this.solver.applyWeeklyPattern(true);
    this.$router.push("/pred");
  }

  useCurrent() {
    this.currentCode = this.currentShareCode;
    this.hideCurrentPopup = true;
  }

  get shareLink() {
    return document.location.protocol + "//" + document.location.host + "/#/pat/" + this.solver.shareLink;
  }

  set shareLink(val: string) {
    let pat = /#\/pat\/(.+)/;
    let result = pat.exec(val);
    console.log(result);
    if (result && result.length > 0) {
      this.$router.push("/pat/" + result[1])
    }
  }

  sortMethod: number = 0;
  sortDir: boolean = true;

  sort(method: number, dir: boolean) {
    this.sortMethod = method;
    this.sortDir = dir;
  }

  themeFilter = 0;

  themesOf(item: CraftworkObject): number[] {
    return [item.Theme0, item.Theme1].filter(x => x > 0);
  }

  themeName(id: number) {
    return this.solver.data.GetTheme(id);
  }

  get objects(): CraftworkObject[] {
    // 對列表排序
    const tf = this.themeFilter;
    return this.solver.Recipes.filter((v) => v.Name && (!tf || v.Theme0 === tf || v.Theme1 === tf)).sort((a, b) => {
      let delta = 0;
      switch (this.sortMethod) {
        case 1:
          delta = a.Id - b.Id;
          break;
        case 2:
          delta = this.solver.Popularity[this.popPattern][a.Id] - this.solver.Popularity[this.popPattern][b.Id];
          delta = -delta; // 受歡迎度是0最高，所以在這反過來
          break;
        case 3:
          delta = this.getBasicPriceNum(a) - this.getBasicPriceNum(b);
          break;
        case 4:
          delta = this.demandPattern[a.Id] - this.demandPattern[b.Id];
          break;
        case 5:
        case 6:
        case 7:
        case 8:
        case 9:
        case 10:
        case 11:
        case 12:
          let day = this.sortMethod - 4;
          delta = this.getDemand(a.Id, day) - this.getDemand(b.Id, day);
          break;
        default:
          delta = a.Id - b.Id;
          break;
      }
      return this.sortDir ? delta : -delta;
    });
  }

  trimName(name: string) {
    return CraftworkData.DisplayName(name);
  }

  getBasicPriceNum(item: CraftworkObject) {
    let pop = this.solver.Popularity[this.popPattern][item.Id];
    let rate = 1;
    switch (pop) {
      case 0:
        rate = 0;
        break;
      case 1:
        rate = 1.4;
        break;
      case 2:
        rate = 1.2;
        break;
      case 3:
        rate = 1.0;
        break;
      case 4:
        rate = 0.8;
        break;
    }
    return (item.Price * rate / item.Time);
  }

  getBasicPriceStr(item: CraftworkObject) {
    return this.getBasicPriceNum(item).toFixed(1);
  }

  get cachedDemands() {
    return this.solver.predictDemands;
  }
  getDemand(id: number, day: number) {
    if (this.cachedDemands.length < day) {
      return 9;
    }

    return this.cachedDemands[day - 1][id];
  }
  getDemandIcons(id: number, day: number) {
    return DemandUtils.GetDemand(this.getDemand(id, day));
  }

  popularity(id: number): string {
    if (this.popPattern >= this.solver.Popularity.length)
      return "mji-popular-3";
    return "mji-popular-" + this.solver.Popularity[this.popPattern][id].toString()
  }

  @Watch("config.demandPatterns", { deep: true })
  async onDemandChange() {
    this.config.save();
    this.solver.updatePredictDemands();
  }

  onShareApply() {
    this.currentCode = "";
    this.$router.push('/pred');
  }

  reset() {
    for (let i = 0; i < this.config.demandPatterns.length; i++) {
      this.config.demandPatterns[i] = 0;
    }
    this.solver.updatePredictDemands();
    this.config.save();
  }

  mounted() {
    try {
      this.solver.init().then(async() => {
        await this.solver.updatePredictDemands();
        // fix length
        while (this.config.demandPatterns.length < this.solver.data.Recipes.length)
          this.config.demandPatterns.push(0);
      });
    }
    catch { }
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
.pattern-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
  font-size: var(--fs-sm);

  .pb-spacer {
    flex: 1;
  }

  .pb-pop {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--text-2);
    font-weight: 500;

    input {
      width: 64px;
      height: 32px !important;
      min-height: 0;
      padding: 0 8px;
    }
  }
}
.weekly-week {
  font-weight: 700;
}
.weekly-next {
  margin-left: auto;
}
.demand-share {
  width: min(1100px, calc(100vw - 48px));
  height: 85vh;
}

.control-form {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 12px 16px;
  padding: 16px 18px !important;
  margin-bottom: 16px;

  label {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: var(--fs-xs);
    font-weight: 500;
    color: var(--text-2);
  }

  .ctl-pop input {
    width: 96px;
  }

  .ctl-share {
    flex: 1 1 320px;
    min-width: 0;
  }

  .share-row {
    display: flex;
    gap: 6px;

    input {
      flex: 1;
      min-width: 0;
      font-size: var(--fs-sm);
    }
  }

  .ctl-actions {
    display: flex;
    gap: 6px;
    margin-left: auto;
  }
}

.recipes {
  max-height: calc(100vh - 300px);
  min-height: 320px;
  overflow: auto;
}

.recipe-grid {
  min-width: 1170px;
}

.recipe-item,
.recipe-header {
  display: grid;
  grid-template-columns: 190px 170px 64px 76px 108px repeat(7, minmax(72px, 1fr));
  align-items: center;
}

.recipe-theme {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  padding: 0 8px;
  min-width: 0;
}

.theme-tag,
.theme-clear {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  height: 24px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: 99px;
  background: var(--surface-2);
  color: var(--text-2);
  font: 500 var(--fs-xs) / 1 var(--font);
  white-space: nowrap;
  cursor: pointer;

  &:hover,
  &.on {
    border-color: var(--accent);
    color: var(--accent-soft-text);
    background: var(--accent-soft);
  }
}

.theme-clear {
  border-color: var(--accent);
  color: var(--accent-soft-text);
  background: var(--accent-soft);
  font-weight: 700;
}

.recipe-header {
  position: sticky;
  top: 0;
  z-index: 2;
  height: 40px;
  background: var(--surface-2);
  border-bottom: 1px solid var(--border);
  font-size: var(--fs-xs);
  font-weight: 600;
  color: var(--text-2);

  > span {
    padding: 0 8px;
    white-space: nowrap;
  }
}

.recipe-item {
  min-height: 46px;
  border-bottom: 1px solid var(--border);
  font-size: var(--fs-md);

  &:hover {
    background: var(--surface-2);

    .sticky-col {
      background: var(--surface-2);
    }
  }

  > span {
    padding: 0 8px;
    white-space: nowrap;
  }
}

.sticky-col {
  position: sticky;
  left: 0;
  z-index: 1;
  background: var(--surface);
  border-right: 1px solid var(--border);
  align-self: stretch;
  display: flex;
  align-items: center;
}

.recipe-header .sticky-col {
  background: var(--surface-2);
  z-index: 3;
}

.recipe-name {
  gap: 8px;
  min-width: 0;

  icon.item {
    flex: none;
    width: 28px;
    height: 28px;
    background-size: 28px 28px;
    border-radius: 5px;
  }

  .name-text {
    min-width: 0;
    overflow-wrap: anywhere;
    line-height: 1.3;
    white-space: normal;
  }
}

.lbl-short {
  display: none;
}

.recipe-pop,
.recipe-value {
  text-align: center;
}

.recipe-pattern select {
  width: 100%;
  min-height: 32px !important;
  padding: 2px 26px 2px 8px !important;
  font-size: var(--fs-sm);
  background-position: right 4px center;
}

.recipe-demand {
  display: flex;
  align-items: center;
  gap: 2px;

  .demand-num {
    color: var(--text);
    font-size: 15px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
}

.recipes .mji-box + .mji-box {
  margin-left: -14px !important;
}

.recipe-item icon.mji {
  --scale: 0.55;
}

@media (max-width: 767px) {
  .recipes {
    max-height: 70vh;
  }
  /* 手機：產品名後面直接接 7 天需求，分類、時薪、趨勢移到最後，不用滑很遠才看得到需求 */
  .recipe-item,
  .recipe-header {
    grid-template-columns: 124px 44px repeat(7, 62px) 60px 100px 150px;
  }
  .recipe-pop { order: 1; padding: 0 4px !important; }
  .lbl-long { display: none; }
  .lbl-short { display: inline !important; }
  .recipe-demand { order: 2; }
  .recipe-value { order: 3; }
  .recipe-pattern { order: 4; }
  .recipe-theme {
    order: 5;
    flex-wrap: nowrap;
  }
  .recipe-name {
    font-size: 14px;
  }
  .recipe-grid {
    min-width: 0;
    width: max-content;
  }
  .pattern-bar {
    gap: 6px;

    .pb-spacer {
      flex-basis: 100%;
      height: 0;
    }

    .btn-sm {
      padding: 0 8px;
    }
  }
}
</style>
