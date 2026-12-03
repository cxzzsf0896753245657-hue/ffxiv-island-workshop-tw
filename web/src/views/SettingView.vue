<template>
  <div class="page setting-page">
    <div class="page-header">
      <div>
        <h1>設定</h1>
        <p class="subtitle">修改後會立即生效並自動儲存在這個瀏覽器。</p>
      </div>
    </div>

    <section class="card set-card">
      <h2 class="set-title"><Palette :size="18" />外觀</h2>
      <div class="set-row">
        <div class="set-text">
          <span class="set-label">深淺色</span>
          <p>「跟隨系統」會依你的裝置設定自動切換。</p>
        </div>
        <div class="segmented" role="group" aria-label="深淺色">
          <button
            v-for="m in modeOptions"
            :key="m.id"
            type="button"
            :class="{ active: theme.mode === m.id }"
            :aria-pressed="theme.mode === m.id"
            @click="theme.setMode(m.id)"
          >{{ m.name }}</button>
        </div>
      </div>
      <div class="set-row">
        <div class="set-text">
          <span class="set-label">主題色</span>
          <p>按鈕、選取狀態等強調元素使用的顏色。</p>
        </div>
        <div class="swatches" role="radiogroup" aria-label="主題色">
          <button
            v-for="a in accentOptions"
            :key="a.id"
            type="button"
            role="radio"
            class="swatch"
            :class="{ active: theme.accent === a.id }"
            :aria-checked="theme.accent === a.id"
            :title="a.name"
            @click="theme.setAccent(a.id)"
          >
            <span class="dot" :style="{ background: a.swatch }"><Check v-if="theme.accent === a.id" :size="14" /></span>
            <span class="swatch-name">{{ a.name }}</span>
          </button>
        </div>
      </div>
    </section>

    <section class="card set-card">
      <h2 class="set-title"><Hammer :size="18" />我的工坊</h2>
      <div class="num-grid">
        <label class="num-field" for="level">
          <span class="set-label">開拓等級</span>
          <input id="level" v-model="level" type="number" min="1" max="20" inputmode="numeric">
          <small>1–20，超過等級的產品不會排入</small>
        </label>
        <label class="num-field" for="craft-level">
          <span class="set-label">工坊等級</span>
          <input id="craft-level" v-model="craft_level" type="number" min="1" max="5" inputmode="numeric">
          <small>1–5，影響產品售價</small>
        </label>
        <label class="num-field" for="workers">
          <span class="set-label">工坊數量</span>
          <input id="workers" v-model="workers" type="number" min="1" max="4" inputmode="numeric">
          <small>1–4，可同時使用的工坊</small>
        </label>
        <label class="num-field" for="max-tension">
          <span class="set-label">工坊氣勢上限</span>
          <input id="max-tension" v-model="max_tension" type="number" min="0" max="45" inputmode="numeric">
          <small>0–45，通常不需要修改</small>
        </label>
      </div>
    </section>


    <section class="card set-card">
      <h2 class="set-title"><LayoutGrid :size="18" />顯示</h2>
      <div class="set-row">
        <div class="set-text">
          <label class="set-label" for="show-net-value">顯示淨收益</label>
          <p>在排班表顯示扣除材料成本後的收益。</p>
        </div>
        <label class="switch"><input id="show-net-value" v-model="config.showNetValue" type="checkbox"><span class="track" /></label>
      </div>
      <div class="set-row">
        <div class="set-text">
          <label class="set-label" for="hide-ingredients">隱藏材料用量</label>
          <p>排班表旁不顯示這份排班需要的材料。</p>
        </div>
        <label class="switch"><input id="hide-ingredients" v-model="config.hideIngredients" type="checkbox"><span class="track" /></label>
      </div>
      <div class="set-row">
        <div class="set-text">
          <label class="set-label" for="step-monospace">產品格子等寬</label>
          <p>每格寬度固定，不依製作時間長短變化。</p>
        </div>
        <label class="switch"><input id="step-monospace" v-model="stepMonospace" type="checkbox"><span class="track" /></label>
      </div>
      <div class="set-row">
        <div class="set-text">
          <label class="set-label" for="show-item-popup">滑過時顯示產品詳情</label>
          <p>滑鼠移到產品上時，顯示分類、材料等資訊。</p>
        </div>
        <label class="switch"><input id="show-item-popup" v-model="config.showItemPopup" type="checkbox"><span class="track" /></label>
      </div>
    </section>

    <section class="card set-card">
      <h2 class="set-title"><Globe :size="18" />資料</h2>
      <div class="set-row">
        <div class="set-text">
          <label class="set-label" for="region">使用國際服資料</label>
          <p>改用國際服的配方與英文產品名稱。</p>
        </div>
        <label class="switch"><input id="region" v-model="region" type="checkbox"><span class="track" /></label>
      </div>
    </section>

    <section class="card set-card">
      <h2 class="set-title"><CalendarDays :size="18" />排班計算</h2>
      <div class="set-row">
        <div class="set-text">
          <label class="set-label" for="auto-weekly">自動套用每週需求趨勢</label>
          <p>開啟網頁時與每週二 16:00（台北時間）重置後，自動套用內建的本週趨勢。當週手動改過的趨勢會保留到下次重置。</p>
        </div>
        <label class="switch"><input id="auto-weekly" v-model="autoWeeklyPattern" type="checkbox"><span class="track" /></label>
      </div>
      <div class="set-row">
        <div class="set-text">
          <label class="set-label" for="differentWorkers">每天最多幾種佇列</label>
          <p>一鍵排班時，每天可以同時跑幾種不同的佇列。2 以上收益通常較高，但計算較慢。</p>
        </div>
        <input id="differentWorkers" v-model="differentWorkers" class="set-num" type="number" min="1" :max="workers" inputmode="numeric">
      </div>
      <div class="set-row">
        <div class="set-text">
          <label class="set-label" for="with-cost">按淨收益排序</label>
          <p>以「工坊收益 − 材料單獨賣出的收益」排序，而不是只看工坊收益。</p>
        </div>
        <label class="switch"><input id="with-cost" v-model="withCost" type="checkbox"><span class="track" /></label>
      </div>
      <div class="set-row">
        <div class="set-text">
          <label class="set-label" for="total-demand">按整週產量計算需求</label>
          <p>用整週的產量計算需求變動，而不是只算當天以前。不照日期順序排班時可能得到更好的結果，但排班表上顯示的需求與收益會和實際不一致。</p>
        </div>
        <label class="switch"><input id="total-demand" v-model="totalDemand" type="checkbox"><span class="track" /></label>
      </div>
      <div class="set-row column">
        <div class="set-text">
          <span class="set-label">預設停用的產品</span>
          <p>這些產品不會出現在排班與推薦結果中。</p>
        </div>
        <div class="ban-list">
          <div
            v-for="(val, key) in config.defaultBanList"
            :key="key"
            class="ban-item mji-step-box"
          >
            <icon class="item" :class="iconPath(val)" />
            <span>{{ itemName(val) }}</span>
            <close @close="removeBan(key)" />
          </div>
          <button class="btn btn-sm" type="button" @click="showItemSelection">
            <Plus :size="16" />新增產品
          </button>
        </div>
      </div>
      <div class="set-row column">
        <div class="set-text">
          <span class="set-label">材料限制</span>
          <p>手上缺某些材料，或只想用某些材料時使用。一鍵排班、兩週一起排、依請求排班和每天的推薦都會套用。</p>
        </div>
        <div class="segmented mat-mode" role="group" aria-label="材料限制方式">
          <button v-for="m in materialModes" :key="m.id" type="button" :class="{ active: materialMode === m.id }" @click="materialMode = m.id">{{ m.name }}</button>
        </div>
        <template v-if="materialMode !== 0">
          <p class="mat-summary" :class="{ warn: materialBannedCount >= recipeCount }">
            <template v-if="selectedMaterials.length === 0">點下面的材料來選取。</template>
            <template v-else>已選 {{ selectedMaterials.length }} 種材料，有 <strong>{{ materialBannedCount }}</strong> 樣產品不會被排入（共 {{ recipeCount }} 樣）。</template>
            <button v-if="selectedMaterials.length" type="button" class="link-btn" @click="clearMaterials">全部取消</button>
          </p>
          <div v-for="g in materialGroups" :key="g.name" class="mat-group">
            <div class="mat-group-title">{{ g.name }}</div>
            <div class="mat-list">
              <button
                v-for="m in g.items"
                :key="m.id"
                type="button"
                class="mat-chip"
                :class="{ on: isMaterialSelected(m.id), exclude: materialMode === 1 }"
                :aria-pressed="isMaterialSelected(m.id)"
                @click="toggleMaterial(m.id)"
              >
                <icon class="item" :class="'item-' + m.icon" />
                <span>{{ m.name }}</span>
              </button>
            </div>
          </div>
        </template>
      </div>
    </section>

    <popup v-show="banPicker" @close="banPicker = false">
      <item-selection :solver="solver" @on-select="addBan"/>
    </popup>
  </div>
</template>
<script lang="ts">
import { themeState, AccentOptions, ModeOptions } from "@/model/theme";
import { Palette, Hammer, CalendarDays, LayoutGrid, Globe, Plus, Check } from "lucide-vue-next";
import Close from "@/components/Close.vue";
import Dialog from "@/components/Dialog.vue";
import ItemSelection from "@/components/ItemSelection.vue";
import { CraftworkData, Region } from "@/data/data";
import type { SolverProxy } from "@/model/solver";
import { Component, Prop, Vue } from "vue-facing-decorator";
@Component({
  components: {
    Popup: Dialog,
    ItemSelection: ItemSelection,
    Close: Close,
    Palette, Hammer, CalendarDays, LayoutGrid, Globe, Plus, Check,
  }
})
export default class SettingView extends Vue {
  @Prop()
  solver!: SolverProxy;

  theme = themeState;

  materialModes = [
    { id: 0, name: "不限制" },
    { id: 1, name: "排除選取的材料" },
    { id: 2, name: "只用選取的材料" },
  ];

  get materialMode() {
    return this.config.materialMode;
  }
  set materialMode(v: number) {
    this.config.materialMode = v;
  }

  get selectedMaterials(): number[] {
    return this.config.materials ?? [];
  }

  isMaterialSelected(id: number) {
    return this.selectedMaterials.indexOf(id) >= 0;
  }

  toggleMaterial(id: number) {
    const list = this.selectedMaterials.slice();
    const i = list.indexOf(id);
    if (i >= 0) list.splice(i, 1); else list.push(id);
    this.config.materials = list;
  }

  clearMaterials() {
    this.config.materials = [];
  }

  get recipeCount() {
    return this.solver.data.Recipes.filter(r => r && r.Id > 0).length;
  }

  get materialBannedCount() {
    return this.solver.materialBannedRecipes(this.materialMode, this.selectedMaterials).length;
  }

  /** 配方會用到的材料，依分類分組 */
  get materialGroups() {
    const data = this.solver.data;
    const used = new Set<number>();
    data.Recipes.forEach(r => r?.Ingredients?.forEach(x => { if (x.Count > 0) used.add(x.Id); }));
    const groups: { cat: number[]; name: string }[] = [
      { cat: [1], name: "採集" },
      { cat: [2], name: "稀有素材" },
      { cat: [4], name: "農田" },
      { cat: [5], name: "牧場" },
      { cat: [0, 3, 6, 7], name: "其他" },
    ];
    return groups.map(g => ({
      name: g.name,
      items: Array.from(used)
        .map(id => data.GetItem(id))
        .filter(it => it && g.cat.indexOf(it.Category) >= 0)
        .sort((a, b) => a.Id - b.Id)
        .map(it => ({ id: it.Id, icon: it.Icon, name: CraftworkData.DisplayName(it.Name) })),
    })).filter(g => g.items.length > 0);
  }
  accentOptions = AccentOptions;
  modeOptions = ModeOptions;

  get config() {
    return this.solver.config;
  }

  get level() {
    return this.config.level;
  }
  set level(val: number) {
    this.config.level = val;
  }

  get craft_level() {
    return this.config.craftLevel + 1;
  }
  set craft_level(val: number) {
    this.config.craftLevel = val - 1;
  }

  get max_tension() {
    return this.config.maxTension;
  }
  set max_tension(val: number) {
    this.config.maxTension = val;
  }

  get workers() {
    return this.config.workers;
  }
  set workers(val: number) {
    this.config.workers = val;
  }

  get autoWeeklyPattern() {
    return this.config.autoWeeklyPattern;
  }
  set autoWeeklyPattern(val: boolean) {
    this.config.autoWeeklyPattern = val;
    if (val)
      this.solver.applyWeeklyPattern();
  }

  get withCost() {
    return this.config.withCost;
  }
  set withCost(val: boolean) {
    this.config.withCost = val;
  }

  get region() {
    return this.solver.region === 0;
  }

  set region(val: boolean) {
    this.solver.region = val ? Region.Global : Region.CN;
  }

  get stepMonospace() {
    return this.config.styleStepWidth;
  }
  
  set stepMonospace(val: boolean) {
    this.config.styleStepWidth = val;
  }

  get totalDemand() {
    return this.config.totalDemand;
  }
  
  set totalDemand(val: boolean) {
    this.config.totalDemand = val;
  }

  get differentWorkers() {
    return this.config.differentWorkers;
  }
  
  set differentWorkers(val: number) {
    this.config.differentWorkers = val;
  }
  
  iconPath(id: number) {
    return "item-" + this.solver.data.GetRecipe(id).Icon;
  }
  itemName(id: number) {
    return CraftworkData.DisplayName(this.solver.data.GetRecipe(id).Name);
  }
  
  /**
   * 移除一個停用物品
   * @param index 當前停用物品的Index
   */
  removeBan(index: number) {
    this.config.defaultBanList.splice(index, 1);
    this.config.save();
  }

  addBan(item: number) {
    this.banPicker = false;
    this.config.defaultBanList.push(item);
    this.config.save();
  }

  banPicker = false
  showItemSelection() {
    this.banPicker = true;
  }
}
</script>
<style lang="scss">
.setting-page {
  display: flex;
  flex-direction: column;
  gap: 16px;

  .page-header {
    margin-bottom: 4px;
  }
}

/* 寬螢幕：設定卡片分兩欄排，不留大片空白 */
@media (min-width: 1200px) {
  .setting-page {
    display: block;
    columns: 2;
    column-gap: 16px;

    .page-header {
      column-span: all;
      margin-bottom: 20px;
    }

    .set-card {
      break-inside: avoid;
      margin: 0 0 16px;
      display: inline-block;
      width: 100%;
    }
  }
}

.set-card {
  padding: 6px 20px !important;
}

.set-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  padding: 14px 0 10px;
  color: var(--text);

  svg {
    color: var(--accent-text);
  }
}

.set-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px 24px;
  padding: 14px 0;
  border-top: 1px solid var(--border);

  &.column {
    flex-direction: column;
    align-items: stretch;
  }
}

.set-text {
  flex: 1;
  min-width: 0;

  p {
    margin: 3px 0 0;
    color: var(--text-3);
    font-size: var(--fs-sm);
    max-width: 60ch;
  }
}

.set-label {
  font-weight: 600;
  color: var(--text);
  cursor: default;
}

label.set-label {
  cursor: pointer;
}

.set-num {
  width: 84px;
  text-align: center;
}

.mat-mode {
  align-self: flex-start;
  flex-wrap: wrap;

  button {
    padding: 0 14px;
  }
}

.mat-summary {
  margin: 0;
  font-size: var(--fs-sm);
  color: var(--text-2);

  &.warn strong {
    color: var(--danger, #d0453a);
  }

  .link-btn {
    margin-left: 8px;
    border: 0;
    background: none;
    padding: 0;
    color: var(--accent-text);
    font: inherit;
    text-decoration: underline;
    cursor: pointer;
  }
}

.mat-group-title {
  font-size: var(--fs-xs);
  font-weight: 700;
  color: var(--text-3);
  margin-bottom: 6px;
}

.mat-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.mat-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 2px 10px 2px 3px;
  border: 1px solid var(--border);
  border-radius: 99px;
  background: var(--surface);
  color: var(--text-2);
  font: 500 var(--fs-sm) / 1.2 var(--font);
  cursor: pointer;
  transition: border-color var(--dur) var(--ease), background var(--dur) var(--ease);

  icon.item {
    --scale: 0.55;
    border-radius: 99px;
  }

  &:hover {
    border-color: var(--accent);
  }

  &.on {
    border-color: var(--accent);
    background: var(--accent-soft);
    color: var(--accent-soft-text);
    font-weight: 700;
  }

  &.on.exclude {
    border-color: var(--danger, #d0453a);
    background: color-mix(in srgb, var(--danger, #d0453a) 12%, transparent);
    color: var(--text);
    text-decoration: line-through;
  }
}

.num-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  padding: 14px 0 18px;
  border-top: 1px solid var(--border);
}

.num-field {
  display: flex;
  flex-direction: column;
  gap: 6px;

  input {
    width: 100%;
  }

  small {
    color: var(--text-3);
    font-size: var(--fs-xs);
    line-height: 1.4;
  }
}

.swatches {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.swatch {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 0 10px 0 6px;
  border-radius: 99px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text-2);
  font: 500 var(--fs-sm) / 1 var(--font);
  cursor: pointer;

  &:hover {
    border-color: var(--border-strong);
  }

  &.active {
    border-color: var(--accent);
    color: var(--text);
    box-shadow: 0 0 0 1px var(--accent);
  }

  .dot {
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    color: #fff;
  }
}

.setting-page .ban-list {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.setting-page .ban-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 38px;
  padding: 0 2px 0 3px;
  font-size: var(--fs-sm);

  icon.item {
    width: 30px;
    height: 30px;
    background-size: 30px 30px;
    border-radius: 4px;
  }
}

@media (max-width: 767px) {
  .set-card {
    padding: 4px 16px !important;
  }
  .num-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .set-row:has(.segmented),
  .set-row:has(.swatches) {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
