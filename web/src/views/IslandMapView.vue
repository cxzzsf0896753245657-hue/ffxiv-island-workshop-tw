<template>
  <div class="page map-page">
    <div class="page-header">
      <div>
        <h1>採集地圖</h1>
        <p class="subtitle">點選素材，地圖會標出主要的採集範圍和需要的開拓工具。</p>
      </div>
      <div class="segmented" role="group" aria-label="地圖圖層">
        <button type="button" :class="{ active: layer === 'gather' }" @click="layer = 'gather'"><Pickaxe :size="15" />採集素材</button>
        <button type="button" :class="{ active: layer === 'animal' }" @click="layer = 'animal'"><PawPrint :size="15" />動物位置</button>
      </div>
    </div>

    <div class="map-layout">
      <section class="card map-side">
        <template v-if="layer === 'gather'">
          <div class="map-search">
            <Search :size="16" />
            <input v-model="keyword" type="search" placeholder="搜尋素材名稱" aria-label="搜尋素材名稱">
          </div>
          <div v-for="g in groups" :key="g.tool" class="tool-group">
            <div class="tool-name"><span>{{ g.tool }}</span><span class="tool-rank">開拓等級 {{ toolRank(g.tool) }} 開放</span></div>
            <div class="mat-grid">
              <button
                v-for="it in g.items"
                :key="it.item"
                type="button"
                class="mat-btn"
                :class="{ active: selected?.item === it.item }"
                :title="it.name"
                @click="selected = it"
              >
                <icon class="item" :class="'item-' + it.icon" />
                <span>{{ it.name }}</span>
              </button>
            </div>
          </div>
          <p v-if="groups.length === 0" class="muted">找不到符合的素材。</p>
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
              :class="{ active: selectedAnimal?.id === a.id }"
              @click="selectedAnimal = selectedAnimal?.id === a.id ? null : a"
            >
              <img :src="islandIcon(a.icon)" alt="">
              <span>{{ a.name }}</span>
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
              <span class="muted">開拓工具：{{ selected.tool }}・開拓等級 {{ toolRank(selected.tool) }} 開放</span>
            </div>
            <span v-if="selected.cave" class="badge warn">在{{ caveName }}擴建後的深處（開拓等級 15）</span>
            <span v-else class="badge accent">{{ selected.areas.length }} 個主要範圍</span>
          </template>
          <span v-else class="muted">從左邊選一樣素材。</span>
        </div>
        <div v-if="layer === 'gather' && selected && route" class="route-tip">
          <div class="rt-head">
            <strong>採集路線</strong>
            <span class="badge">推薦度 {{ route.rating }}</span>
            <span class="badge" :class="route.loop ? 'accent' : 'warn'">{{ route.loop ? '可以繞圈' : '要進出副本刷新' }}</span>
            <span class="badge">巨集：{{ route.macro }}</span>
          </div>
          <p>{{ route.text }}</p>
        </div>
        <div v-else class="map-info">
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
          資料參考 <a href="https://wrd.ffsusu.com/#/map" target="_blank" rel="noopener">wrd.ffsusu.com</a>，工具開放等級參考 FFXIV Console Games Wiki，地圖與名稱為遊戲資料。
        </p>
      </section>
    </div>

    <section v-if="layer === 'gather'" class="card gather-tips">
      <h2>採集小技巧</h2>
      <div class="gt-grid">
        <div v-for="tip in tips" :key="tip.title" class="gt-item">
          <strong>{{ tip.title }}</strong>
          <p>{{ tip.text }}</p>
        </div>
      </div>
      <p class="muted map-note">整理自巴哈姆特 FF14 板 Leeslet〈<a :href="tipsSource" target="_blank" rel="noopener">無人島材料採集攻略</a>〉；選素材時顯示的路線也來自這篇。</p>
    </section>
  </div>
</template>

<script lang="ts">
import { GatherTips, GatherRoutes, GatherTipsSource } from "@/model/gatherTips";
import { Component, Vue } from "vue-facing-decorator";
import { Pickaxe, PawPrint, Search } from "lucide-vue-next";
import "@/assets/items.css";
import IslandMap, { type MapPin } from "@/components/IslandMap.vue";
import { Island, islandIcon, isRare, SizeNames, ToolRanks, type GatherItem, type Animal } from "@/model/island";

const TOOL_ORDER = ["空手", "開拓用石斧", "開拓用石錘", "開拓用銅鏟", "開拓用銅鐮", "開拓用青銅魚叉", "開拓用十字鎬", "開拓用鐵斧", "開拓用鋼錘", "開拓用秘銀十字鎬", "開拓用鑿子"];

@Component({
  components: { Pickaxe, PawPrint, Search, IslandMap },
})
export default class IslandMapView extends Vue {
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
    const q = this.$route.query.item;
    if (q) this.selected = Island.gathering.find(g => String(g.item) === String(q)) ?? null;
    if (!this.selected) this.selected = Island.gathering[0];
  }

  toolRank(tool: string) {
    return ToolRanks[tool] ?? 1;
  }

  shortName(n: string) {
    return n.replace(/^無人島/, "").replace(/^海島/, "");
  }

  get groups() {
    const kw = this.keyword.trim();
    const list = Island.gathering.filter(g => !kw || g.name.includes(kw));
    const tools = Array.from(new Set(list.map(g => g.tool)))
      .sort((a, b) => (this.toolRank(a) - this.toolRank(b)) || (TOOL_ORDER.indexOf(a) - TOOL_ORDER.indexOf(b)));
    return tools.map(t => ({ tool: t, items: list.filter(g => g.tool === t) }));
  }

  get animalList() {
    return Island.animals.filter(a => a.x != null && (this.animalFilter === "all" || (this.animalFilter === "rare") === isRare(a)));
  }

  get mapAreas() {
    if (this.layer !== "gather" || !this.selected) return [];
    return this.selected.areas;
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

  p {
    margin: 6px 0 0;
    line-height: 1.6;
    font-size: 14px;
  }
}

.gather-tips {
  margin-top: 16px;

  h2 {
    margin: 0 0 12px;
    font-size: 18px;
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
  grid-template-columns: minmax(320px, 1fr) minmax(0, 780px);
  gap: 16px;
  align-items: start;
}

.map-side {
  padding: 16px !important;
  display: flex;
  flex-direction: column;
  gap: 14px;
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
    height: 38px;
    border: 0 !important;
    background: transparent !important;
    box-shadow: none !important;
    padding: 0 !important;
    font: inherit;
    color: var(--text);
    outline: none;
  }
}

.tool-group {
  .tool-name {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
    font-size: var(--fs-sm);
    font-weight: 700;
    color: var(--text-2);
    margin-bottom: 6px;
  }

  .tool-rank {
    font-size: var(--fs-xs);
    font-weight: 600;
    color: var(--accent-text);
    background: var(--accent-soft);
    padding: 2px 8px;
    border-radius: 99px;
  }
}

.mat-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(124px, 1fr));
  gap: 6px;
}

.mat-btn,
.animal-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 40px;
  padding: 3px 8px 3px 3px;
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
    --scale: 0.8;
    flex: none;
    border-radius: 6px;
  }

  img {
    width: 32px;
    height: 32px;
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
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 6px;
}

.map-main {
  padding: 16px !important;
  display: flex;
  flex-direction: column;
  gap: 12px;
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
  }
  .map-side {
    position: static;
    max-height: none;
  }
}
</style>
