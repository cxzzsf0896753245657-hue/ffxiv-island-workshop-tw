<template>
  <div class="page map-page">
    <div class="page-header">
      <div>
        <h1>採集地圖</h1>
        <p class="subtitle">點選素材，地圖會標出主要的採集範圍和需要的開拓工具；切到「動物位置」可以看所有動物在哪裡。</p>
      </div>
    </div>

    <!-- 手機：地圖在最上面，切換鈕放在地圖上方 -->
    <div class="segmented layer-tabs layer-tabs-xs" role="tablist" aria-label="地圖圖層">
        <button type="button" role="tab" :aria-selected="layer === 'gather'" :class="{ active: layer === 'gather' }" @click="layer = 'gather'"><Pickaxe :size="16" />採集素材</button>
        <button type="button" role="tab" :aria-selected="layer === 'animal'" :class="{ active: layer === 'animal' }" @click="layer = 'animal'"><PawPrint :size="16" />動物位置</button>
      </div>

    <div class="map-layout">
      <section class="card map-side">
        <div class="segmented layer-tabs" role="tablist" aria-label="地圖圖層">
          <button type="button" role="tab" :aria-selected="layer === 'gather'" :class="{ active: layer === 'gather' }" @click="layer = 'gather'"><Pickaxe :size="16" />採集素材</button>
          <button type="button" role="tab" :aria-selected="layer === 'animal'" :class="{ active: layer === 'animal' }" @click="layer = 'animal'"><PawPrint :size="16" />動物位置</button>
        </div>
        <template v-if="layer === 'gather'">
          <div class="list-tools">
            <div class="map-search">
              <Search :size="15" />
              <input v-model="keyword" type="search" placeholder="搜尋素材" aria-label="搜尋素材名稱">
            </div>
            <div class="segmented seg-sm" role="group" aria-label="素材分組方式">
              <button type="button" :class="{ active: groupBy === 'rank' }" @click="setGroupBy('rank')">開放等級</button>
              <button type="button" :class="{ active: groupBy === 'tool' }" @click="setGroupBy('tool')">採集工具</button>
            </div>
          </div>
          <div v-for="g in groups" :key="g.key" class="mat-group">
            <div class="mg-head">
              <span v-if="groupBy === 'rank'" class="mg-rank" :class="{ 'mg-locked': g.rank > myRank }" :title="'開拓等級 ' + g.rank + ' 開放・' + g.items.length + ' 種'">
                <small>Lv</small>
                <b>{{ g.rank }}</b>
              </span>
              <span v-else class="mg-tool">
                <img v-if="toolIconUrl(g.tool)" :src="toolIconUrl(g.tool)" alt="">
                <b>{{ g.tool }}</b>
                <small>Lv {{ toolRank(g.tool) }} 起</small>
              </span>
              <span v-if="groupBy !== 'rank'" class="mg-count">{{ g.items.length }} 種</span>
            </div>
            <div class="mat-grid">
              <button
                v-for="it in g.items"
                :key="it.item"
                type="button"
                class="mat-btn"
                :class="{ active: selected?.item === it.item, locked: it.rank > myRank }"
                :title="it.name + '（' + it.tool + '・開拓等級 ' + it.rank + '）'"
                @click="selected = it"
              >
                <icon class="item" :class="'item-' + it.icon" />
                <span class="mb-name">{{ it.name }}<span v-if="it.need" class="mb-flag" :title="it.need">＊</span></span>
                <span v-if="it.rank > myRank" class="lock-tag"><Lock :size="11" />{{ it.rank }}</span>
                <span v-else class="mb-sub">
                  <img v-if="groupBy === 'rank' && toolIconUrl(it.tool)" :src="toolIconUrl(it.tool)" :alt="it.tool">
                  <template v-else-if="groupBy !== 'rank'">{{ it.rank }}</template>
                </span>
              </button>
            </div>
          </div>
          <p v-if="groups.length === 0" class="muted">找不到符合的素材。</p>
          <p v-else class="muted list-note"><span class="mb-flag">＊</span> 除了工具還有其他條件（飛行、尖尖山洞），點選素材可以看到。</p>
        </template>
        <template v-else>
          <div class="segmented animal-filter" role="group" aria-label="動物種類">
            <button type="button" :class="{ active: animalFilter === 'rare' }" @click="animalFilter = 'rare'">稀有</button>
            <button type="button" :class="{ active: animalFilter === 'common' }" @click="animalFilter = 'common'">常駐</button>
            <button type="button" :class="{ active: animalFilter === 'all' }" @click="animalFilter = 'all'">全部</button>
          </div>
          <div class="animal-pick">
            <button
              v-for="a in animalList"
              :key="a.id"
              type="button"
              class="animal-btn"
              :class="{ active: selectedAnimal?.id === a.id, locked: animalRank(a.size) > myRank }"
              :title="animalRank(a.size) > myRank ? '開拓等級 ' + animalRank(a.size) + ' 才能捕捉' : a.name"
              @click="selectedAnimal = selectedAnimal?.id === a.id ? null : a"
            >
              <img :src="islandIcon(a.icon)" alt="">
              <span>{{ a.name }}</span>
              <span v-if="animalRank(a.size) > myRank" class="lock-tag"><Lock :size="11" />{{ animalRank(a.size) }}</span>
            </button>
          </div>
          <RouterLink to="/animals" class="subtle-link mji-text-small">到動物時鐘看出現倒數 →</RouterLink>
        </template>
      </section>

      <section class="card map-main">
        <div v-if="layer === 'gather'" class="map-info">
          <template v-if="selected">
            <icon class="item" :class="'item-' + selected.icon" />
            <div>
              <strong>{{ selected.name }}</strong>
              <span class="muted">開拓等級 {{ selected.rank }} 開放・需要{{ selected.tool === '空手' ? '空手即可' : selected.tool }}</span>
            </div>
            <span v-if="selected.rank > myRank" class="badge"><Lock :size="12" />尚未開放（目前開拓等級 {{ myRank }}）</span>
            <span v-if="selected.need" class="badge warn">{{ selected.need }}</span>
            <span v-if="!selected.cave" class="badge accent">{{ selected.areas.length }} 個主要範圍</span>
          </template>
          <span v-else class="muted">從左邊選一樣素材。</span>
        </div>
        <div v-if="layer === 'gather' && selected && route" class="route-tip">
          <div class="rt-head">
            <strong>採集路線</strong>
            <span class="badge">推薦度 {{ route.rating }}</span>
            <span class="badge" :class="route.loop ? 'accent' : 'warn'">{{ route.loop ? '可以繞圈' : '要進出副本刷新' }}</span>
            <span class="badge" :class="route.macro ? 'accent' : ''">巨集：{{ route.macro ? '建議' : '不建議' }}<template v-if="route.macroNote">（{{ route.macroNote }}）</template></span>
          </div>
          <ol class="rt-steps">
            <li v-for="(s, i) in route.steps" :key="i">{{ s }}</li>
          </ol>
          <p v-if="route.focusLabel" class="rt-focus"><span class="rt-swatch" />地圖上橘色圈是路線所在的區域：{{ route.focusLabel }}</p>
        </div>
        <div v-if="layer === 'animal'" class="map-info">
          <template v-if="selectedAnimal">
            <img class="info-icon" :src="islandIcon(selectedAnimal.icon)" alt="">
            <div>
              <strong>{{ selectedAnimal.name }}</strong>
              <span class="muted">{{ SizeNames[selectedAnimal.size] }}・X {{ selectedAnimal.x }} Y {{ selectedAnimal.y }}</span>
            </div>
          </template>
          <span v-else class="muted">地圖上是{{ animalFilter === 'common' ? '常駐' : animalFilter === 'rare' ? '稀有' : '所有' }}動物的位置，點圖示或名稱查看。</span>
        </div>
        <island-map :areas="mapAreas" :pins="mapPins" :dim-base="layer === 'animal'" @pin-click="onPin" />
        <p class="muted map-note">
          <template v-if="layer === 'gather'">圓圈是素材較集中的範圍，不是所有採集點；部分素材分布較零散。</template>
          <template v-else>位置為動物常出沒的地點，實際會在附近移動。</template>
        </p>
        <p class="source-note compact">
          位置：<a href="https://wrd.ffsusu.com/#/map" target="_blank" rel="noopener">wrd.ffsusu.com</a>；開放等級：FFXIV Console Games Wiki；地圖與名稱：遊戲資料。
        </p>
      </section>
    </div>

    <section v-if="layer === 'gather'" class="card gather-tips">
      <h2>採集小技巧</h2>
      <div class="gt-grid">
        <div v-for="tip in tips" :key="tip.title" class="gt-item">
          <strong>{{ tip.title }}</strong>
          <p>{{ tip.text }}</p>
          <div v-if="tip.macro" class="gt-macro">
            <pre>{{ tip.macro }}</pre>
            <button type="button" class="btn btn-sm" :class="{ 'btn-primary': copied !== tip.title }" @click="copyMacro(tip)">
              <Check v-if="copied === tip.title" :size="15" /><Copy v-else :size="15" />{{ copied === tip.title ? '已複製' : '複製巨集' }}
            </button>
          </div>
        </div>
      </div>
      <p class="source-note compact">巴哈姆特 FF14 板 Leeslet〈<a :href="tipsSource" target="_blank" rel="noopener">無人島材料採集攻略</a>〉，選素材時顯示的採集路線也來自這篇。</p>
    </section>
  </div>
</template>

<script lang="ts">
import { GatherTips, GatherRoutes, GatherTipsSource } from "@/model/gatherTips";
import { Component, Prop, Vue } from "vue-facing-decorator";
import { userRank, animalRank } from "@/model/rankLock";
import { Pickaxe, PawPrint, Search, Lock, Copy, Check } from "lucide-vue-next";
import "@/assets/items.css";
import IslandMap, { type MapPin } from "@/components/IslandMap.vue";
import { guideIcon, toolIcon } from "@/model/guideIcons";
import { Island, islandIcon, isRare, SizeNames, ToolRanks, type GatherItem, type Animal } from "@/model/island";

const GROUP_KEY = "MJIMapGroupBy";
function loadGroupBy(): "rank" | "tool" {
  try { return localStorage.getItem(GROUP_KEY) === "tool" ? "tool" : "rank"; } catch (e) { return "rank"; }
}

const TOOL_ORDER = ["空手", "開拓用石斧", "開拓用石錘", "開拓用銅鏟", "開拓用銅鐮", "開拓用青銅魚叉", "開拓用十字鎬", "開拓用鐵斧", "開拓用鋼錘", "開拓用秘銀十字鎬", "開拓用鑿子"];

@Component({
  components: { Pickaxe, PawPrint, Search, Lock, Copy, Check, IslandMap },
})
export default class IslandMapView extends Vue {
  @Prop({ default: null })
  solver!: any;

  get myRank() {
    return userRank(this.solver);
  }

  animalRank = animalRank;
  copied = "";

  /** 複製巨集到剪貼簿；不支援 Clipboard API 時改用選取文字複製 */
  async copyMacro(tip: { title: string; macro?: string }) {
    const text = tip.macro ?? "";
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch { /* 無法複製時至少保留畫面上的文字 */ }
      ta.remove();
    }
    this.copied = tip.title;
    window.setTimeout(() => { if (this.copied === tip.title) this.copied = ""; }, 2000);
  }

  layer: "gather" | "animal" = "gather";
  keyword = "";
  selected: GatherItem | null = null;
  tips = GatherTips;
  tipsSource = GatherTipsSource;

  get route() {
    return this.selected ? GatherRoutes[this.selected.name] : undefined;
  }
  animalFilter: "rare" | "common" | "all" = "rare";
  selectedAnimal: Animal | null = null;

  caveName = Island.caveName;
  SizeNames = SizeNames;
  islandIcon = islandIcon;

  mounted() {
    this.applyQuery();
    if (!this.selected) this.selected = Island.gathering[0];
  }

  // 從其他頁面帶參數連過來時（例如動物時鐘的「全部動物位置地圖」），重新套用
  activated() {
    if (Object.keys(this.$route.query).length) this.applyQuery();
  }

  applyQuery() {
    if (this.$route.query.layer === "animal") this.layer = "animal";
    else if (this.$route.query.layer === "gather") this.layer = "gather";
    const af = this.$route.query.animals;
    if (af === "all" || af === "common" || af === "rare") this.animalFilter = af;
    const q = this.$route.query.item;
    if (q) this.selected = Island.gathering.find(g => String(g.item) === String(q)) ?? this.selected;
  }

  toolRank(tool: string) {
    return ToolRanks[tool] ?? 1;
  }

  shortName(n: string) {
    return n.replace(/^無人島/, "").replace(/^海島/, "");
  }

  groupBy: "rank" | "tool" = loadGroupBy();

  setGroupBy(v: "rank" | "tool") {
    this.groupBy = v;
    try { localStorage.setItem(GROUP_KEY, v); } catch (e) { /* ignore */ }
  }

  toolIconUrl(tool: string) {
    return guideIcon(toolIcon(tool));
  }

  toolShort(tool: string) {
    return tool.replace(/^開拓用/, "");
  }

  get groups() {
    const kw = this.keyword.trim();
    const list = Island.gathering.filter(g => !kw || g.name.includes(kw));
    const byTool = (a: GatherItem, b: GatherItem) =>
      (TOOL_ORDER.indexOf(a.tool) - TOOL_ORDER.indexOf(b.tool)) || (a.sort - b.sort);
    if (this.groupBy === "rank") {
      const ranks = Array.from(new Set(list.map(g => g.rank))).sort((a, b) => a - b);
      return ranks.map(r => ({ key: "r" + r, rank: r, tool: "", items: list.filter(g => g.rank === r).sort(byTool) }));
    }
    const tools = Array.from(new Set(list.map(g => g.tool)))
      .sort((a, b) => (this.toolRank(a) - this.toolRank(b)) || (TOOL_ORDER.indexOf(a) - TOOL_ORDER.indexOf(b)));
    return tools.map(t => ({
      key: "t" + t, rank: this.toolRank(t), tool: t,
      items: list.filter(g => g.tool === t).sort((a, b) => (a.rank - b.rank) || (a.sort - b.sort)),
    }));
  }

  get animalList() {
    return Island.animals.filter(a => a.x != null && (this.animalFilter === "all" || (this.animalFilter === "rare") === isRare(a)));
  }

  get mapAreas() {
    if (this.layer !== "gather" || !this.selected) return [];
    const focus = this.route?.focus;
    if (!focus) return this.selected.areas;
    return this.selected.areas.map((a: { x: number; y: number }, i: number) => ({ ...a, focus: focus.indexOf(i) >= 0 }));
  }

  get mapPins(): MapPin[] {
    if (this.layer === "gather") {
      if (this.selected?.cave) {
        const c = Island.caveEntrance;
        return [{ x: c.x, y: c.y, label: this.caveName + "入口", kind: "cave", showLabel: true }];
      }
      return [];
    }
    return this.animalList.map(a => ({
      x: a.x as number,
      y: a.y as number,
      label: a.name,
      icon: islandIcon(a.icon),
      id: a.id,
      active: this.selectedAnimal?.id === a.id,
      showLabel: this.selectedAnimal?.id === a.id,
      kind: this.selectedAnimal && this.selectedAnimal.id !== a.id ? "faded" : "default",
    }));
  }

  onPin(p: MapPin) {
    if (p.id == null) return;
    const a = Island.animals.find(x => x.id === p.id) ?? null;
    this.selectedAnimal = this.selectedAnimal?.id === a?.id ? null : a;
  }
}
</script>

<style lang="scss">
.route-tip {
  margin: 0 0 10px;
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--accent-soft, rgba(40, 160, 120, .08));

  .rt-head {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
  }

  .rt-steps {
    margin: 8px 0 0;
    padding-left: 1.5em;
    font-size: 14px;
    line-height: 1.6;

    li + li {
      margin-top: 2px;
    }

    li::marker {
      color: var(--accent-text);
      font-weight: 700;
    }
  }

  .rt-focus {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 8px 0 0;
    font-size: 13px;
    color: var(--text-2);
  }

  .rt-swatch {
    flex: none;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: color-mix(in srgb, #e07a1f 55%, transparent);
    border: 2px solid #b85a0c;
  }
}

.gather-tips {
  margin-top: 16px;

  h2 {
    margin: 0 0 12px;
    font-size: 18px;
  }
}

.gt-macro {
  display: flex;
  align-items: flex-end;
  gap: 10px;
  margin-top: 8px;

  pre {
    flex: 1;
    margin: 0;
    padding: 8px 10px;
    border-radius: 8px;
    background: var(--surface);
    border: 1px solid var(--border);
    font: 600 13px / 1.55 ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
    color: var(--text);
    white-space: pre;
    overflow-x: auto;
  }

  .btn {
    flex: none;
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }
}

.gt-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 10px;
}

.gt-item {
  border: 1px solid var(--border, rgba(127, 127, 127, .2));
  border-radius: 10px;
  padding: 10px 12px;

  p {
    margin: 4px 0 0;
    line-height: 1.6;
    font-size: 14px;
  }
}

.map-page .page-header .segmented button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0 14px;
  min-height: 36px;
}

.map-layout {
  display: grid;
  /* 地圖欄寬跟著視窗高度：整張地圖不用捲動就看得到 */
  grid-template-columns: minmax(280px, 1fr) min(920px, max(420px, calc(100vh - 190px)));
  gap: 16px;
  align-items: start;
}

.map-side {
  padding: 12px !important;
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-height: calc(100vh - 160px);
  overflow: auto;
  position: sticky;
  top: 16px;
}

.map-search {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface-2);
  color: var(--text-3);

  input {
    flex: 1;
    min-width: 0;
    height: 32px;
    border: 0 !important;
    background: transparent !important;
    box-shadow: none !important;
    padding: 0 !important;
    font: inherit;
    color: var(--text);
    outline: none;
  }
}

/* 左上：採集素材／動物位置切換 */
.layer-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  position: sticky;
  top: -12px;
  z-index: 2;
  /* 捲動時蓋住上方留白，素材不會從切換鈕上面露出來 */
  box-shadow: 0 -12px 0 0 var(--surface), 0 0 0 5px var(--surface);

  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 36px;
    font-size: var(--fs-md);
    font-weight: 700;
  }
}

.layer-tabs-xs {
  display: none !important;
}

/* 分組切換 */
.list-tools {
  display: flex;
  align-items: center;
  gap: 8px;

  .map-search {
    flex: 1;
    min-width: 0;
  }
}

.seg-sm button {
  min-height: 28px;
  padding: 0 10px;
  font-size: var(--fs-sm);
}

/* 大：每個等級／工具一個區塊，左邊是等級 */
.mat-group {
  display: grid;
  grid-template-columns: 38px minmax(0, 1fr);
  gap: 6px 8px;
  padding: 8px 0;
  border-top: 1px solid var(--border);

  &:first-of-type {
    border-top: 0;
  }
}

.mg-head {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  position: sticky;
  top: 40px;
  align-self: start;
}

.mg-rank {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 32px;
  border-radius: 8px;
  background: var(--accent-soft);
  color: var(--accent-soft-text);

  small {
    font-size: 9px;
    font-weight: 600;
    line-height: 1;
  }

  b {
    font-size: 16px;
    font-weight: 800;
    line-height: 1.05;
  }
}

.mg-rank.mg-locked {
  background: var(--surface-2);
  color: var(--text-3);
}

.mg-tool {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  width: 38px;
  text-align: center;

  img {
    width: 30px;
    height: 30px;
    border-radius: 8px;
  }

  b {
    font-size: 10px;
    line-height: 1.25;
  }

  small {
    font-size: 10px;
    color: var(--accent-text);
    font-weight: 600;
    line-height: 1.2;
  }
}

.mg-count {
  font-size: 11px;
  color: var(--text-3);
}

/* 小：素材按鈕，一行：圖示、名稱、右側工具圖示（或等級） */
.mb-name {
  flex: 1;
  min-width: 0;
  font-weight: 600;
  line-height: 1.2;
}

.mb-sub {
  flex: none;
  display: inline-flex;
  align-items: center;
  font-size: 11px;
  font-weight: 600;
  color: var(--text-3);

  img {
    width: 18px !important;
    height: 18px !important;
    border-radius: 4px !important;
    opacity: 0.9;
  }
}

.list-note {
  margin: 0;
  font-size: 12px;
}

.mb-flag {
  color: var(--warn-text);
  font-weight: 700;
}

.mat-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(158px, 1fr));
  align-content: start;
  gap: 4px;
}

.mat-btn,
.animal-btn {
  display: flex;
  align-items: center;
  gap: 5px;
  min-height: 32px;
  padding: 2px 6px 2px 2px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
  color: var(--text);
  font: 500 var(--fs-sm) / 1.2 var(--font);
  text-align: left;
  cursor: pointer;
  min-width: 0;
  transition: border-color var(--dur) var(--ease), background var(--dur) var(--ease);

  icon.item {
    width: 28px;
    height: 28px;
    background-size: cover;
    flex: none;
    border-radius: 6px;
  }

  img {
    width: 28px;
    height: 28px;
    border-radius: 6px;
    flex: none;
  }

  span {
    overflow-wrap: anywhere;
    line-height: 1.25;
  }

  &:hover {
    border-color: var(--accent);
  }

  &.active {
    border-color: var(--accent);
    background: var(--accent-soft);
    color: var(--accent-soft-text);
    font-weight: 700;
  }
}

.animal-filter {
  align-self: flex-start;
}

.animal-pick {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(132px, 1fr));
  gap: 4px;
}

.map-main {
  padding: 16px !important;
  display: flex;
  flex-direction: column;
  gap: 12px;
  position: sticky;
  top: 16px;
}

.map-info {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  min-height: 48px;

  > div {
    display: flex;
    flex-direction: column;
    margin-right: auto;
  }

  strong {
    font-size: var(--fs-lg);
  }

  .muted {
    font-size: var(--fs-sm);
  }

  icon.item {
    border-radius: 8px;
  }

  .info-icon {
    width: 44px;
    height: 44px;
    border-radius: 8px;
  }
}

.map-note {
  margin: 0;
  font-size: var(--fs-sm);
  line-height: 1.6;
}

@media (max-width: 1000px) {
  .map-layout {
    grid-template-columns: minmax(0, 1fr);
  }
  .map-main {
    order: -1;
    position: static;
  }
  .map-side {
    position: static;
    max-height: none;
  }
  .mg-head {
    position: static;
  }
  .map-side .layer-tabs {
    display: none;
  }
  .layer-tabs-xs {
    display: grid !important;
    position: static;
    box-shadow: none;
    margin-bottom: 12px;
  }
}

@media (max-width: 600px) {
  .mat-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .mat-btn {
    font-size: 13px;
  }
}
</style>
