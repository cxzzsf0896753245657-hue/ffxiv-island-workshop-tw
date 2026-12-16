<template>
  <div class="plan-view page">
    <div class="page-header">
      <div class="title-inline">
        <h1>排班表</h1>
        <RouterLink to="/pred" class="trend-chip" title="檢查這週的需求趨勢">
          <TrendingUp :size="15" />使用第 {{ solver.week + 1 }} 週需求趨勢<span class="tc-go">檢查</span>
        </RouterLink>
      </div>
    </div>
    <div class="plan-toolbar">
      <button class="btn btn-primary" type="button" @click="createPlanFromSolve(1)">
        <Sparkles :size="18" />一鍵排班
      </button>
      <button class="btn btn-ghost" type="button" title="本週與下週各排一份" @click="createPlanFromSolve(2)">
        <CalendarRange :size="18" />兩週一起排
      </button>
      <span class="tb-sep" />
      <button class="btn btn-ghost" type="button" title="依貓耳小員的請求排班" @click="isSolveFavor = true">
        <Cat :size="18" /><span class="hide-xs">貓耳小員的請求</span><span class="show-xs">貓耳請求</span>
      </button>
      <button class="btn btn-ghost" type="button" title="建立空白排班表自己排" @click="createPlan">
        <Plus :size="18" />空白排班表
      </button>
    </div>
    <popup
      v-show="solverDialog"
      @close="close"
    >
      <simple-solver
        ref="ssolver"
        class="solver"
        :solver="editSolver || solver"
        @apply="applyWorkerSteps"
      />
    </popup>
    <popup v-show="isSolveFavor" @close="isSolveFavor = false">
      <div class="mji-wooden-plate">
        <div class="mji-title mji-text-brown">
          依貓耳小員的請求排班
          <span class="badge">不保證是最佳方案</span>
        </div>
        <p class="muted favor-hint">選擇貓耳小員請求的 3 樣產品，會優先排入這些產品。下週的請求也填好，就能兩週一起排。</p>
        <div class="favor-mode segmented" role="group" aria-label="輸入方式">
          <button type="button" :class="{ active: favorMode === 'scan' }" @click="favorMode = 'scan'">
            <ImageUp :size="16" />從截圖讀取
          </button>
          <button type="button" :class="{ active: favorMode === 'manual' }" @click="favorMode = 'manual'">
            <ListChecks :size="16" />手動選擇
          </button>
        </div>
        <favor-scan
          v-if="favorMode === 'scan'"
          :solver="solver"
          :active="isSolveFavor && favorMode === 'scan'"
          @apply="(ids: number[], group: number) => applyScannedFavors(-1, ids, group)"
          @apply-both="applyScannedBoth"
        >
          <label class="favor-uniform">
            <input v-model="favorUniform" type="checkbox">
            <span>
              <strong>所有工坊排同一套班表</strong>
              <small class="muted">在遊戲裡設好一間後存成預設，其他工坊直接套用；收益可能比分開排略低一點。</small>
            </span>
          </label>
        </favor-scan>
        <div v-if="favorMode === 'manual'" class="favor-weeks">
          <div v-for="(list, w) in [solveFavors, solveFavorsNext]" :key="w" class="favor-col">
            <div class="favor-col-head">
              <strong>{{ w === 0 ? "本週" : "下週" }}</strong>
              <small v-if="w === 1" class="muted">選填</small>
              <span class="fw-count" :class="{ full: list.length === 3 }">{{ list.length }}/3</span>
            </div>
            <div class="solve-favor-body">
              <div class="solve-favor-item mji-step-box" v-for="(item, index) in list" :key="index" @click="editFavorWeek(w, index)">
                <icon class="item" :class="getFavorIcon(item.id)" />
                <div class="favor-item-body">
                  <span>{{getFavorName(item.id)}}</span>
                </div>
                <span class="favor-hours">{{ solver.Recipes[item.id].Time }}h<span v-if="getFavorThemes(item.id)" class="favor-theme">{{ getFavorThemes(item.id) }}</span></span>
              </div>
              <div class="solve-favor-item favor-empty" v-if="list.length < 3" @click="editFavorWeek(w, list.length)">
                <button class="plan-add" type="button">
                  <Plus :size="16" />{{ [4, 6, 8][list.length] }} 小時
                </button>
              </div>
            </div>
          </div>
        </div>
        <template v-if="favorMode === 'manual'">
          <label class="favor-uniform">
            <input v-model="favorUniform" type="checkbox">
            <span>
              <strong>所有工坊排同一套班表</strong>
              <small class="muted">在遊戲裡設好一間後存成預設，其他工坊直接套用；收益可能比分開排略低一點。</small>
            </span>
          </label>
        </template>
        <div
          v-if="favorMode === 'manual'"
          class="mji-footer"
          style="text-align: right;"
        >
          <span class="mji mji-text-orange mji-text-small" v-if="favorList[2]?.id === 77" style="margin-right: 1em;">水晶像需要手動調整</span>
          <button
            v-if="favorMode === 'manual'"
            class="btn btn-primary"
            type="button"
            @click="createPlanFromFavor"
            :disabled="favorWeeksReady.length === 0"
          >
            <Sparkles :size="17" />{{ favorWeeksReady.length === 2 ? "依請求排兩週" : favorWeeksReady[0] === 1 ? "依請求排下週" : "依請求排班" }}
          </button>
        </div>
      </div>    
    </popup>
    <popup
      v-show="isLoading"
      :no-close="true"
    >
      <div class="card solve-progress">
        <div class="progress-head">
          <Loader :size="22" class="spin" />
          <div>
            <h2>正在計算{{ progressWeekLabel }}的最佳排班…</h2>
            <p class="muted">已比較 {{ progress }} / {{ totalProgress }} 種排法</p>
          </div>
        </div>
        <div class="progress-track" role="progressbar" :aria-valuenow="progress" :aria-valuemax="totalProgress">
          <div class="progress-fill" :style="{ width: progressText + '%' }" />
        </div>
        <div class="progress-label">
          <span>{{ progressText }}%</span>
          <span>已經過 {{ timeElapse }}・預計 {{ timeEstimate }}</span>
        </div>
      </div>
    </popup>
    <popup v-if="scanPlan >= 0" @close="scanPlan = -1">
      <div class="mji-wooden-plate">
        <div class="mji-title mji-text-brown">從截圖讀取貓耳小員的請求</div>
        <favor-scan
          :solver="solverOf(workerPlans[scanPlan]) || solver"
          :active="scanPlan >= 0"
          @apply="(ids: number[]) => applyScannedFavors(scanPlan, ids)"
        />
      </div>
    </popup>
    <popup v-show="recipePicker" @close="recipePicker = false">
      <item-selection :solver="solver" @on-select="applyFavor" :filter-override="currentFavor + 1"/>
    </popup>
    <popup
      v-if="shareCode"
      :no-close="true"
    >
      <div class="plan-share-view">
        <plan
          v-if="shareCode"
          :solver="solver"
          :worker-steps="shareSteps"
          :hide-share="true"
          :hide-btn="true"
          :favors="[]"
        >
          <template #header>
            <div class="mji-title">
              <span class="mji-text-brown">別人分享的排班表</span>
              <span class="muted mji-text-small">收益依你目前的需求趨勢計算，可能與分享者看到的不同</span>
            </div>
          </template>
          <template #footer>
            <div
              class="mji-footer"
              style="text-align: right;"
            >
              <button
                class="btn"
                type="button"
                @click="$router.push('/plan')"
              >
                取消
              </button>
              <button
                class="btn btn-primary"
                type="button"
                @click="importPlan"
              >
                <Download :size="18" />加入我的排班表
              </button>
            </div>
          </template>
        </plan>
      </div>
    </popup>
    <div class="plan-list">
      <template v-for="(plan, key) in workerPlans" :key="key">
      <div v-if="!solverOf(plan)" class="card plan-loading">
        <Loader :size="20" class="spin" />正在準備第 {{ (plan.week ?? 0) + 1 }} 週的資料…
      </div>
      <plan
        v-else
        :solver="solverOf(plan)"
        :worker-steps="plan.steps"
        :removeable="true"
        :favors="plan.favors"
        :index="key"
        :week-label="weekLabel(plan)"
        @remove="removePlan(key)"
        @edit-steps="(day: number) => editStep(key, day)"
        @del-steps="(day: number) => delStep(key, day)"
        @edit-favor="(index: number) => editFavor(key, index)"
        @scan-favor="scanPlan = key"
      />
      </template>
      <div v-if="workerPlans.length === 0" class="card empty">
        <span class="empty-icon"><CalendarDays :size="28" /></span>
        <h2>還沒有排班表</h2>
        <p>按「一鍵排班」，幾秒內就會算出這週收益最高的排法。<br>想同時排下週、依貓耳小員的請求排，或自己排，可以用上方的按鈕。</p>
        <div class="actions">
          <button class="btn btn-primary btn-lg" type="button" @click="createPlanFromSolve(1)">
            <Sparkles :size="18" />一鍵排班
          </button>
        </div>
        <p class="mji-text-small">排班表會存在這個瀏覽器，下次打開還在。</p>
      </div>
    </div>
  </div>
</template>
<script lang="ts">
import Close from "@/components/Close.vue";
import SimpleSolver from "@/components/SimpleSolver.vue";
import { FromShareCode, parsePlanV1, parsePlanV2 } from "@/model/share";
import { WorkerSteps, type SolverProxy, FavorItem } from "@/model/solver";
import { Component, Prop, Vue, Watch } from "vue-facing-decorator";
import Plan from "../components/Plan.vue"
import Dialog from "@/components/Dialog.vue";
import LoadingSpinner from "@/components/LoadingSpinner.vue";
import ItemSelection from "@/components/ItemSelection.vue";
import { CraftworkData } from "@/data/data";
import { Plus, Sparkles, Cat, CalendarDays, CalendarRange, Loader, Download, ImageUp, ListChecks, TrendingUp } from "lucide-vue-next";
import FavorScan from "@/components/FavorScan.vue";
import { favorNum } from "@/model/favorScan";
@Component({
  components: {
    Plan: Plan,
    SimpleSolver: SimpleSolver,
    Close: Close,
    Popup: Dialog,
    Loading: LoadingSpinner,
    ItemSelection: ItemSelection,
    Plus, Sparkles, Cat, CalendarDays, CalendarRange, Loader, Download, ImageUp, ListChecks, TrendingUp,
    FavorScan,
  }
})
export default class PlanView extends Vue {
  @Prop()
  solver!: SolverProxy;

  /**
   * 分享的排班表
   */
  shareSteps: WorkerSteps[][] = [];

  /**
   * 排班表儲存
   */
  workerPlans: WorkerPlan[] = [];

  /**
   * 求解器當前排班表ID
   */
  currentPlan: number = 0;

  /**
   * 求解器當前日期
   */
  currentDay: number = 0;

  /**
   * 求解器當前索引ID
   */
  currentFavor: number = 0;

  get shareCode() {
    return this.$route.params["share"];
  }

  get workerNum() {
    return this.solver.config.workers;
  }

  get seqNum() {
    return this.solver.config.differentWorkers;
  }

  /**
   * 求解器視窗狀態
   */
  solverDialog = false;

  /**
   * 求解整週的狀態
   */
  isLoading = false;

  /**
   * 貓票選擇狀態
   */
  isSolveFavor = false;

  /**
   * 配方選擇器狀態
   */
  recipePicker = false;

  /**
   * 當前時間
   */
  now = 0;

  /**
   * 當前求解進度
   */
  progress = 0;

  /**
   * 總進度
   */
  totalProgress = 1;

  get progressText() {
    return Math.round(this.progress / this.totalProgress * 100);
  }

  /**
   * 開始求解時間
   */
  beginTime = 0;

  /**
   * 上次求解進度更新時間
   */
  lastProgressTime = 0;

  /**
   * 已經過時間
   */
  get timeElapse() {
    if (this.now === 0) return "0:00";
    let sec = (this.now - this.beginTime) / 1000;
    return Math.floor(sec / 60) + ":" + this.getText(Math.floor(sec % 60));
  }
  /**
   * 預計求解時間
   */
  get timeEstimate() {
    if (this.lastProgressTime === 0 || this.progress === 0) {
      let sec = (this.now - this.beginTime) / 1000;
      if (sec < 0) return "N/A";
      sec *= this.totalProgress;
      let min = Math.ceil(sec / 300) * 5;
      return min + "分鐘以內";
    };
    let full = (this.lastProgressTime - this.beginTime) / 1000 / (this.progress / this.totalProgress);
    return Math.floor(full / 60) + "分鐘";
  }

  getText(num: number) {
    let text = String(num);
    if (text.length < 2)
      return "0" + text;
    return text;
  }

  updateNow() {
    this.now = new Date().getTime();
  }

  /**
   * 編輯指定排班表的指定天數的排班
   * @param id 排班表Index
   * @param day 天數
   */
  async editStep(id: number, day: number) {
    this.currentPlan = id;
    this.currentDay = day;
    const s = this.solverOf(this.workerPlans[id]) ?? this.solver;
    this.editSolver = s;
    await this.$nextTick();

    let origDemands = s.predictDemands[day];
    let demands = [];
    for (let i = 0; i < origDemands.length; i++) {
      demands.push(origDemands[i]);
    }
    let tension = 0;
    let plan = this.workerPlans[id].steps;

    // 計算工坊氣勢疊加
    for (let i = 0; i < day; i++) {
      let dayPlan = plan[i];
      for (let j = 0; j < dayPlan.length; j++) {
        const workers = dayPlan[j];
        if (workers.steps.length > 0)
          tension += (workers.steps.length - 1) * workers.worker;
      }
    }

    // 計算需求變動
    for (let i = 0; i < (s.config.totalDemand ? plan.length : day); i++) {
      let dayPlan = plan[i];
      if (i === day) continue;
      for (let j = 0; j < dayPlan.length; j++) {
        const workers = dayPlan[j];
        for (let k = 0; k < workers.steps.length; k++) {
          const step = workers.steps[k];
          demands[step] -= ((k == 0) ? 1 : 2) * workers.worker;
        }
      }
    }

    // 計算已經做完的貓耳小員的請求
    let favors: FavorItem[] = []; 
    this.workerPlans[id].favors.forEach(item => {
      favors.push(item.clone());
    });

    plan.forEach((steps, d) => {
      if (d != day)
        steps.forEach(step => favors.forEach(favor => favor.apply(step)));
    });
    favors.forEach(item => item.num = Math.max(item.num, 0));

    // 獲取已有sets
    let setWorker = [...plan[day]];

    this.solverDialog = true;
    (this.$refs["ssolver"] as SimpleSolver).solveBatch(demands, setWorker, tension, favors);
  }

  /**
   * 應用排班表
   * @param steps 步驟
   */
  applyWorkerSteps(steps: WorkerSteps[]) {
    this.close();
    this.workerPlans[this.currentPlan].steps[this.currentDay] = steps;
    this.onStepChange();
  }

  /**
   * 關閉求解器彈窗
   */
  close() {
    this.solverDialog = false;
  }

  /**
   * 為排班表刪除某天的內容
   * @param id 排班表Index
   * @param day 天數
   */
  delStep(id: number, day: number) {
    this.workerPlans[id].steps[day] = [];
    this.onStepChange();
  }

  /**
   * 編輯指定的請求專案
   */
  editFavor(id: number, index: number) {
    this.currentPlan = id;
    this.currentFavor = index;
    this.recipePicker = true;
  }

  solveFavors: FavorItem[] = [];

  /** 請求對話框目前的輸入方式 */
  favorMode: "scan" | "manual" = "scan";

  /** 下週的請求（選填） */
  solveFavorsNext: FavorItem[] = [];

  /** 手動選擇時正在編輯哪一週：0 = 本週、1 = 下週 */
  favorWeek: 0 | 1 = 0;

  get favorList(): FavorItem[] {
    return this.favorWeek === 1 ? this.solveFavorsNext : this.solveFavors;
  }

  editFavorWeek(week: number, index: number) {
    this.favorWeek = week === 1 ? 1 : 0;
    this.editFavor(-1, index);
  }

  /** 已經選滿 3 樣的週次（0 = 本週、1 = 下週） */
  get favorWeeksReady(): number[] {
    return [this.solveFavors, this.solveFavorsNext].map((f, i) => (f.length === 3 ? i : -1)).filter(i => i >= 0);
  }

  /** 截圖同時有本週期、下週期，兩組一起套用 */
  applyScannedBoth(groups: number[][]) {
    const toItems = (ids: number[]) => ids.map(id => new FavorItem(id, favorNum(this.solver.Recipes[id].Time)));
    this.solveFavors = toItems(groups[0]);
    this.solveFavorsNext = toItems(groups[1]);
    this.favorWeek = 0;
    this.favorMode = "manual";
  }

  /** 正在從截圖讀取請求的排班表（-1 = 無） */
  scanPlan = -1;

  /**
   * 套用截圖辨識出的三樣請求產品
   * @param plan -1 = 「依請求排班」對話框；否則為排班表索引
   */
  applyScannedFavors(plan: number, ids: number[], group = 0) {
    const items = ids.map(id => new FavorItem(id, favorNum(this.solver.Recipes[id].Time)));
    if (plan < 0) {
      if (group === 1) this.solveFavorsNext = items;
      else this.solveFavors = items;
      this.favorWeek = group === 1 ? 1 : 0;
      this.favorMode = "manual";
    } else {
      this.workerPlans[plan].favors = items;
      this.scanPlan = -1;
    }
  }

  applyFavor(id: number) {
    let num = 6;
    switch(this.solver.Recipes[id].Time) {
      case 4:
      case 8:
        num = 8;
        break;
      case 6:
        num = 6;
        break;
    }
    if (this.currentPlan < 0) {
      this.favorList[this.currentFavor] = new FavorItem(id, num);
    } else {
      this.workerPlans[this.currentPlan].favors[this.currentFavor] = new FavorItem(id, num);
    }
    this.recipePicker = false;
  }
  
  getFavorIcon(id: number) {
    return "item-" +  this.solver.Recipes[id].Icon;
  }

  /** 產品分類（最多兩種），接在製作時間後面 */
  getFavorThemes(id: number) {
    const r = this.solver.Recipes[id];
    if (!r) return "";
    return [r.Theme0, r.Theme1].filter(t => t > 0).map(t => this.solver.data.GetTheme(t)).filter(Boolean).join("、");
  }

  getFavorName(id: number) {
    return CraftworkData.DisplayName(this.solver.Recipes[id].Name);
  }

  /**
   * 從儲存中載入歷史排班表
   */
  load() {
    let arr = [];
  
    // v4: 帶貓票
    let planWithFavorStr = localStorage.getItem("MJIPlanWithFavors");
    if (planWithFavorStr) {
      let obj = JSON.parse(planWithFavorStr);
      for (let i = 0; i < obj.length; i++) { // index
        let plan = new WorkerPlan([]);
        let steps = obj[i].steps;
        for (let j = 0; j < steps.length; j++) { // day
          let day = [];
          for (let k = 0; k < steps[j].length; k++) { // seq
            day.push(new WorkerSteps(steps[j][k].worker, steps[j][k].steps));
          }
          plan.steps.push(day);
        }
        let favors = obj[i].favors;
        for (let j = 0; j < favors.length; j++) {
          plan.favors.push(new FavorItem(favors[j].id, favors[j].num));
        }
        if (typeof obj[i].week === "number")
          plan.week = obj[i].week;
        arr.push(plan);
      }
    }

    // v3: 多排班表多工坊
    let workerPlanStr = localStorage.getItem("MJIWorkerPlans");
    if (workerPlanStr) {
      let obj = JSON.parse(workerPlanStr);
      localStorage.removeItem("MJIWorkerPlans");
      for (let i = 0; i < obj.length; i++) { // index
        let plan = [];
        for (let j = 0; j < obj[i].length; j++) { // day
          let day = [];
          for (let k = 0; k < obj[i][j].length; k++) { // seq
            day.push(new WorkerSteps(obj[i][j][k].worker, obj[i][j][k].steps));
          }
          plan.push(day);
        }
        arr.push(new WorkerPlan(plan));
      }
    }

    // 老舊資料遷移
    // v2: 多排班表版本
    let planStr = localStorage.getItem("MJIPlans");
    if (planStr) {
      let plans = JSON.parse(planStr);
      localStorage.removeItem("MJIPlans");
      for (let i = 0; i < plans.length; i++) {
        arr.push(new WorkerPlan(this.planMigrate(plans[i])));
      }
    }

    // v1: 單排班表版本
    let str = localStorage.getItem("MJIPlanItem");
    if (str) {
      arr.push(new WorkerPlan(this.planMigrate(JSON.parse(str))));
      localStorage.removeItem("MJIPlanItem");
    }

    this.workerPlans = arr;
    this.resizePlan();
    this.save();
  }

  /**
   * 儲存當前排班表
   */
  @Watch("workerPlans", { deep: true })
  save() {
    localStorage.setItem("MJIPlanWithFavors", JSON.stringify(this.workerPlans));
  }

  /**
   * 新建一個排班表
   */
  createPlan() {
    this.workerPlans.push(WorkerPlan.Empty());
    this.onStepChange();
  }

  /**
   * 刪除排班表
   * @param id 排班表Index
   */
  removePlan(id: number) {
    this.workerPlans.splice(id, 1);
    this.onStepChange();
  }

  /**
   * 匯入排班表
   */
  importPlan() {
    this.workerPlans.push(new WorkerPlan(this.shareSteps));
    this.resizePlan();
    this.save();
    this.closePlan();
  }

  closePlan() {
    this.$router.push('/plan');
  }

  /**
   * 排班表變動後儲存
   */
  onStepChange() {
    if (!this.shareCode) {
      // this.save();
    }
  }

  /**
   * 分享程式碼變動後更新
   */
  @Watch("shareCode")
  onShareCodeChange() {
    if (!this.shareCode)
      return;

    let binary = FromShareCode(this.shareCode as string);
    if (binary[0] < 0x80) {
      this.shareSteps = this.planMigrate(parsePlanV1(binary));
    } else {
      this.shareSteps = parsePlanV2(binary);
    }
  }

  /**
   * 新建一個排班表
   */
  /**
   * 各週的獨立計算環境（下週以後）
   */
  weekViews: Record<number, SolverProxy> = {};

  /**
   * 目前「編輯這天」使用的計算環境
   */
  editSolver: SolverProxy | null = null;

  progressWeekLabel = "本週";

  /**
   * 排班表使用的計算環境：下週以後的排班表用該週的趨勢，其餘用目前設定
   */
  solverOf(plan: WorkerPlan): SolverProxy | undefined {
    if (plan.week !== undefined && plan.week > this.solver.week)
      return this.weekViews[plan.week];
    return this.solver;
  }

  weekLabel(plan: WorkerPlan): string | undefined {
    if (plan.week === undefined) return undefined;
    const cur = this.solver.week;
    const tag = plan.week === cur ? "本週" : plan.week === cur + 1 ? "下週" : plan.week < cur ? "已過" : "之後";
    return `第 ${plan.week + 1} 週（${tag}）`;
  }

  async ensureWeekViews() {
    for (const plan of this.workerPlans) {
      const w = plan.week;
      if (w !== undefined && w > this.solver.week && !this.weekViews[w]) {
        const view = await this.solver.forWeek(w);
        this.weekViews[w] = view;
      }
    }
  }

  /**
   * 一鍵排班
   * @param weeks 1 = 本週；2 = 本週與下週各一份
   */
  async createPlanFromSolve(weeks: number = 1) {
    this.isLoading = true;
    this.progress = 0;
    this.beginTime = new Date().getTime();
    this.lastProgressTime = 0;
    this.updateNow();
    let handler = setInterval(this.updateNow, 1000);

    try {
      const cur = this.solver.week;
      const multi = this.solver.config.differentWorkers > 1;
      const per = multi ? 30 : 1;
      this.totalProgress = per * weeks;

      for (let k = 0; k < weeks; k++) {
        const week = cur + k;
        this.progressWeekLabel = weeks > 1 ? `第 ${week + 1} 週（${k === 0 ? "本週" : "下週"}）` : "本週";
        const s = await this.solver.forWeek(week);
        if (week > cur) this.weekViews[week] = s;

        let maxSteps: WorkerSteps[][] = [];
        if (multi) {
          const [, steps] = await s.solveWeekParallel(s.effectiveBanList, (done) => {
            this.progress = k * per + done;
            this.lastProgressTime = new Date().getTime();
          });
          maxSteps = steps;
        } else {
          maxSteps = await s.solveWeek(s.effectiveBanList);
          this.progress = (k + 1) * per;
          this.lastProgressTime = new Date().getTime();
        }

        let empty: WorkerSteps[][] = [[]];
        const plan = new WorkerPlan(empty.concat(maxSteps));
        plan.week = week;
        this.workerPlans.push(plan);
      }
      this.onStepChange();
    } finally {
      this.isLoading = false;
      clearInterval(handler);
    }
  }

  /**
   * 新建一個排班表
   */
   get favorUniform() {
    return this.solver.config.favorUniform;
  }

  set favorUniform(v: boolean) {
    this.solver.config.favorUniform = v;
  }

  async createPlanFromFavor() {
    this.isSolveFavor = false;
    this.isLoading = true;
    this.progress = 0;
    this.beginTime = new Date().getTime();
    this.lastProgressTime = 0;
    this.updateNow();
    let handler = setInterval(this.updateNow, 1000);

    const weeks = this.favorWeeksReady;
    this.totalProgress = weeks.length;
    try {
      const cur = this.solver.week;
      for (let k = 0; k < weeks.length; k++) {
        const week = cur + weeks[k];
        const favors = weeks[k] === 1 ? this.solveFavorsNext : this.solveFavors;
        this.progressWeekLabel = weeks[k] === 1 ? `第 ${week + 1} 週（下週）` : weeks.length > 1 ? `第 ${week + 1} 週（本週）` : "本週";
        const s = week === cur ? this.solver : await this.solver.forWeek(week);
        if (week > cur) this.weekViews[week] = s;
        const maxSteps = await s.solveWeekFavor(s.effectiveBanList, favors);
        this.progress = k + 1;
        this.lastProgressTime = new Date().getTime();

        let empty: WorkerSteps[][] = [[]];
        let plan = new WorkerPlan(empty.concat(maxSteps));
        plan.week = week;
        plan.favors = favors.map(f => f.clone());
        this.workerPlans.push(plan);
      }
      this.onStepChange();
    } finally {
      this.isLoading = false;
      clearInterval(handler);
    }
  }


  planMigrate(steps: number[][]): WorkerSteps[][] {
    let arr = [];
    for (let i = 0; i < steps.length; i++) {
      arr.push([new WorkerSteps(this.workerNum, steps[i])]);
    }
    return arr;
  }

  // @Watch("seqNum")
  resizePlan() {
    for (let i = 0; i < this.workerPlans.length; i++) {
      let plan = this.workerPlans[i].steps;
      for (let j = 0; j < plan.length; j++) {
        const day = plan[j];
        for (let k = 0; k < day.length; k++) {
          if (day[k].steps.length === 0) {
            day.splice(k, 1);
            k--;
          }
        }
      }
    }
    // console.log("resize plan", this.workerPlans);
  }

  mounted() {
    this.load();
    this.ensureWeekViews();
    this.onShareCodeChange();
    this.onAutoSolve();
  }

  /** 新手引導按「幫我排好這週」時帶 ?autosolve=1 過來，直接一鍵排班 */
  @Watch("$route.query.autosolve")
  onAutoSolve() {
    if (this.$route.query.autosolve !== "1") return;
    this.$router.replace({ path: this.$route.path, query: {} });
    if (!this.isLoading) this.createPlanFromSolve(1);
  }
}

class WorkerPlan {
  public steps: WorkerSteps[][] = [];
  public favors: FavorItem[] = [];
  /** 這份排班表對應的無人島週次；未設定表示使用目前設定 */
  public week?: number;

  constructor(steps: WorkerSteps[][]) {
    this.steps = steps;
  }

  static Empty(): WorkerPlan {
    let arr = [];
    for (let i = 0; i < 7; i++) {
      let subarr: WorkerSteps[] = [];
      arr.push(subarr);
    }
    return new WorkerPlan(arr);
  }
}
</script>
<style lang="scss">
.subtle-link {
  margin-left: 6px;
  font-size: var(--fs-sm);
}

.plan-loading {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--text-2);
}

.plan-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.plan-share-view,
.solver {
  width: min(1100px, calc(100vw - 48px));
}

.solver {
  height: 85vh;
}

.solve-progress {
  width: min(440px, calc(100vw - 32px));

  .progress-head {
    display: flex;
    align-items: center;
    gap: 14px;

    h2 {
      font-size: 17px;
    }
    p {
      margin: 2px 0 0;
      font-size: var(--fs-sm);
    }
    svg {
      color: var(--accent);
    }
  }

  .progress-track {
    margin-top: 18px;
    height: 8px;
    border-radius: 99px;
    background: var(--surface-3);
    overflow: hidden;
  }

  .progress-fill {
    height: 100%;
    border-radius: inherit;
    background: var(--accent);
    transition: width 300ms var(--ease);
  }

  .progress-label {
    display: flex;
    justify-content: space-between;
    margin-top: 8px;
    font-size: var(--fs-sm);
    color: var(--text-2);
    font-variant-numeric: tabular-nums;
  }
}

.spin {
  animation: spin 1s linear infinite;
}
@keyframes spin {
  to { transform: rotate(360deg); }
}

/* 本週、下週左右並排 */
.favor-weeks {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  width: min(680px, calc(100vw - 64px));
  height: var(--favor-body-h, 194px);
  align-content: start;

  .solve-favor-body { width: auto; }

  .favor-col-head {
    display: flex;
    align-items: baseline;
    gap: 8px;
    margin-bottom: 8px;

    strong { font-size: 15px; }
    .fw-count { margin-left: auto; }
  }

  .fw-count {
    padding: 1px 7px;
    border-radius: 99px;
    background: var(--surface-2, rgba(127, 127, 127, .12));
    font-size: var(--fs-xs);
    font-weight: 700;
    color: var(--text-3);

    &.full {
      background: var(--accent-soft);
      color: var(--accent-text);
    }
  }
}

.favor-mode {
  display: flex;
  margin-bottom: 12px;

  button {
    flex: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
  }
}

.favor-uniform {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin: 14px 0 4px;
  padding: 12px 14px;
  border-radius: 10px;
  background: var(--surface-2);
  border: 1px solid var(--border);
  cursor: pointer;

  input {
    margin-top: 4px;
    flex: none;
  }

  span {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  small {
    font-size: var(--fs-sm);
    line-height: 1.5;
  }
}

.favor-hint {
  margin: -4px 0 12px;
  font-size: var(--fs-sm);
}

.solve-favor-body {
  width: min(360px, calc(100vw - 64px));
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.solve-favor-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 3px 10px 3px 3px;
  user-select: none;
  cursor: pointer;
  min-height: 40px;

  icon.item {
    flex: none;
    width: 32px !important;
    height: 32px !important;
    background-size: cover !important;
    border-radius: 6px;
  }

  .favor-hours {
    flex: none;
    font-size: var(--fs-sm);
    font-weight: 600;
    color: var(--text-3);
    font-variant-numeric: tabular-nums;

    .favor-theme {
      margin-left: 6px;
      font-weight: 500;
    }
  }

  &:hover {
    border-color: var(--accent);
  }

  .favor-item-body {
    flex: 1;
    min-width: 0;
    span {
      display: block;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }

  /* 空格：虛線框跟產品列一樣寬、一樣高 */
  &.favor-empty {
    padding: 0;

    .plan-add {
      width: 100%;
      min-height: 40px;
      font-size: var(--fs-sm);
      color: var(--text-2);
    }
  }
}

.favor-weeks .solve-favor-body { gap: 6px; }

@media (max-width: 767px) {
  .favor-weeks { grid-template-columns: minmax(0, 1fr); height: auto; }

  .plan-share-view,
  .solver {
    width: 100%;
  }
  .solver {
    height: 88vh;
  }
  .plan-view .plan-toolbar {
    padding: 6px;
    gap: 4px;

    .btn-primary { flex: 1 1 100%; }
    .tb-sep { display: none; }
    .btn-ghost { flex: 1; }
  }
}

/* ---------- 頁面標題區 ---------- */
.plan-view .page-header {
  margin-bottom: 14px;
}

.plan-view .trend-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 4px 0 12px;
  border-radius: 99px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text-2);
  font-size: var(--fs-sm);
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
  transition: border-color var(--dur) var(--ease);

  svg { color: var(--accent-text); }

  .tc-go {
    margin-left: 2px;
    padding: 2px 9px;
    border-radius: 99px;
    background: var(--accent-soft);
    color: var(--accent-soft-text, var(--accent-text));
    font-size: var(--fs-xs);
  }

  &:hover { border-color: var(--accent); }
}

/* 操作列：主要按鈕放最前面 */
.plan-view .plan-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 16px;
  padding: 8px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--surface);

  .btn { display: inline-flex; align-items: center; gap: 6px; }
  .btn-primary { padding-left: 20px; padding-right: 22px; }

  .tb-sep {
    width: 1px;
    height: 24px;
    margin: 0 6px;
    background: var(--border);
  }
}
</style>
