<template>
  <div class="page animal-page">
    <div class="page-header">
      <div>
        <h1>動物時鐘</h1>
        <p class="subtitle">稀有動物只在特定的艾歐澤亞時間或天氣出現。這裡依現在的時間排序，倒數到下一次出現。</p>
      </div>
    </div>

    <div class="clock-row">
      <section class="card clock-card">
        <div class="clock-main">
          <span class="clock-label">艾歐澤亞時間</span>
          <span class="clock-et">{{ etText }}</span>
          <span class="clock-real muted">現實時間 {{ realText }}</span>
        </div>
        <div class="clock-weather">
          <img v-if="current" :src="weatherIcon(current.weather)" alt="">
          <div>
            <span class="clock-label">無人島現在的天氣</span>
            <strong>{{ weatherName(current?.weather) }}</strong>
            <span class="muted">{{ current ? formatDuration(current.end - now) + '後改變' : '' }}</span>
          </div>
        </div>
      </section>

      <section class="card forecast-card">
        <div class="forecast-head">
          <span class="clock-label">天氣預報</span>
          <span class="muted mji-text-small">每 23 分 20 秒變化一次</span>
        </div>
        <ol class="forecast">
          <li v-for="(w, i) in forecast" :key="w.start" :class="{ now: i === 0 }">
            <span class="fc-time">{{ i === 0 ? '現在' : formatClock(w.start) }}</span>
            <img :src="weatherIcon(w.weather)" :alt="weatherName(w.weather)">
            <span class="fc-name">{{ weatherName(w.weather) }}</span>
            <span class="fc-et muted">ET {{ etOfStart(w.start) }}</span>
          </li>
        </ol>
      </section>
    </div>

    <div class="animal-toolbar">
      <div class="segmented" role="group" aria-label="體型">
        <button v-for="s in sizeOptions" :key="s.id" type="button" :class="{ active: sizeFilter === s.id }" @click="sizeFilter = s.id">{{ s.name }}</button>
      </div>
      <label class="check">
        <input v-model="onlySoon" type="checkbox">
        <span>只看 1 小時內出現</span>
      </label>
      <span class="muted mji-text-small tool-hint">小型用捕獸網、中型用捕獸繩、大型用睡眠球（開拓等級 2／6／8 解鎖）</span>
    </div>

    <h2 class="section-title">稀有動物 <span class="muted">{{ rareRows.length }} 種</span></h2>
    <div class="animal-list">
      <article
        v-for="row in rareRows"
        :key="row.a.id"
        class="animal-card"
        :class="{ live: row.live, soon: !row.live && row.wait < 15 * 60000 }"
      >
        <img class="animal-icon" :src="islandIcon(row.a.icon)" alt="">
        <div class="animal-body">
          <div class="animal-name">
            <strong>{{ row.a.name }}</strong>
            <span class="badge">{{ SizeNames[row.a.size] }}</span>
          </div>
          <div class="animal-cond">
            <span v-if="row.a.spawn != null" class="cond"><Clock3 :size="15" />ET {{ etRange(row.a) }}</span>
            <span v-if="row.a.weather != null" class="cond"><img :src="weatherIcon(row.a.weather)" alt="">{{ weatherName(row.a.weather) }}</span>
            <button type="button" class="cond coord" title="在地圖上顯示" @click="showOnMap(row.a)"><MapPin :size="15" />X {{ row.a.x }} Y {{ row.a.y }}</button>
          </div>
          <div class="animal-rewards">
            <span v-for="(r, i) in row.a.rewards" :key="i" class="reward">
              <icon class="item" :class="'item-' + r.icon" />
              <span><small>{{ i === 0 ? '一般' : '稀有' }}</small>{{ shortReward(r.name) }}</span>
            </span>
          </div>
        </div>
        <div class="animal-status">
          <template v-if="row.win">
            <span v-if="row.live" class="status live">出現中</span>
            <span v-else class="status">{{ formatDuration(row.wait) }}</span>
            <span class="muted status-sub">
              {{ row.live ? '剩 ' + formatDuration(row.win.end - now) : formatClock(row.win.start) + ' 出現' }}
            </span>
          </template>
          <span v-else class="muted">30 天內不會出現</span>
        </div>
      </article>
      <p v-if="rareRows.length === 0" class="muted empty-note">沒有符合條件的動物。</p>
    </div>

    <h2 class="section-title">常駐動物 <span class="muted">{{ commonRows.length }} 種・隨時都會出現</span></h2>
    <div class="common-grid">
      <div v-for="a in commonRows" :key="a.id" class="common-item">
        <img :src="islandIcon(a.icon)" alt="">
        <div>
          <strong>{{ a.name }}</strong>
          <span class="muted">{{ SizeNames[a.size] }}・<button type="button" class="link-btn" @click="showOnMap(a)">X {{ a.x }} Y {{ a.y }}</button></span>
          <span class="common-rewards">
            <icon v-for="(r, i) in a.rewards" :key="i" class="item" :class="'item-' + r.icon" :title="(i === 0 ? '一般：' : '稀有：') + r.name" />
          </span>
        </div>
      </div>
    </div>

    <p class="source-note muted">
      稀有動物的出現時間、天氣與位置為玩家整理的資料，參考 <a href="https://wrd.ffsusu.com/#/bell" target="_blank" rel="noopener">wrd.ffsusu.com</a>；
      名稱、體型與掉落物依繁中服遊戲資料。天氣預報依遊戲的天氣公式計算。
    </p>

    <popup v-if="mapAnimal" @close="mapAnimal = null">
      <div class="mji-wooden-plate map-dialog">
        <div class="mji-title">
          <img class="title-icon" :src="islandIcon(mapAnimal.icon)" alt="">{{ mapAnimal.name }}
          <span class="muted mji-text-small">X {{ mapAnimal.x }} Y {{ mapAnimal.y }}</span>
        </div>
        <island-map :pins="mapPins" />
      </div>
    </popup>
  </div>
</template>

<script lang="ts">
import { Component, Vue } from "vue-facing-decorator";
import { Clock3, MapPin } from "lucide-vue-next";
import "@/assets/items.css";
import Dialog from "@/components/Dialog.vue";
import IslandMap, { type MapPin as Pin } from "@/components/IslandMap.vue";
import { Island, islandIcon, weatherIcon, weatherName, isRare, SizeNames, type Animal } from "@/model/island";
import {
  eorzeaTime, islandForecast, nextSpawn, formatDuration, formatClock, formatEt,
  type SpawnWindow, type WeatherSlot, ET_HOUR_MS, pad,
} from "@/model/eorzea";

interface Row {
  a: Animal;
  win: SpawnWindow | null;
  live: boolean;
  wait: number;
}

@Component({
  components: { Clock3, MapPin, Popup: Dialog, IslandMap },
})
export default class AnimalView extends Vue {
  now = Date.now();
  timer = 0;
  windows: Record<number, SpawnWindow | null> = {};
  sizeFilter = 0;
  onlySoon = false;
  mapAnimal: Animal | null = null;

  SizeNames = SizeNames;
  sizeOptions = [
    { id: 0, name: "全部" },
    { id: 1, name: "小型" },
    { id: 2, name: "中型" },
    { id: 3, name: "大型" },
  ];

  islandIcon = islandIcon;
  weatherIcon = weatherIcon;
  weatherName = weatherName;
  formatDuration = formatDuration;
  formatClock = formatClock;

  mounted() {
    this.refreshWindows();
    this.timer = window.setInterval(() => {
      this.now = Date.now();
      // 已結束的時段重新計算下一次
      for (const a of Island.animals) {
        const w = this.windows[a.id];
        if (w && w.end <= this.now) this.windows[a.id] = nextSpawn(a, this.now);
      }
    }, 1000);
  }

  unmounted() {
    clearInterval(this.timer);
  }

  refreshWindows() {
    const map: Record<number, SpawnWindow | null> = {};
    for (const a of Island.animals) {
      if (isRare(a)) map[a.id] = nextSpawn(a, this.now);
    }
    this.windows = map;
  }

  get etText() {
    const t = eorzeaTime(this.now);
    return formatEt(t.hour, t.minute);
  }

  get realText() {
    const d = new Date(this.now);
    return formatClock(this.now) + ":" + pad(d.getSeconds());
  }

  get forecast(): WeatherSlot[] {
    // 只在區段改變時重新計算
    const slot = Math.floor(this.now / (ET_HOUR_MS * 8));
    return slot >= 0 ? islandForecast(this.now, 8) : [];
  }

  get current() {
    return this.forecast[0];
  }

  etOfStart(ms: number) {
    const t = eorzeaTime(ms);
    return formatEt(t.hour, 0);
  }

  etRange(a: Animal) {
    const s = a.spawn ?? 0;
    const e = (s + (a.duration ?? 3)) % 24;
    return formatEt(s) + "–" + formatEt(e);
  }

  shortReward(name: string) {
    return name.replace("牧場動物的", "");
  }

  get rareRows(): Row[] {
    const rows = Island.animals
      .filter(a => isRare(a) && (this.sizeFilter === 0 || a.size === this.sizeFilter))
      .map(a => {
        const win = this.windows[a.id] ?? null;
        const live = !!win && win.start <= this.now && win.end > this.now;
        const wait = win ? Math.max(0, win.start - this.now) : Infinity;
        return { a, win, live, wait };
      })
      .filter(r => !this.onlySoon || r.live || r.wait <= 3600 * 1000);
    rows.sort((x, y) => (x.live === y.live ? x.wait - y.wait : x.live ? -1 : 1));
    return rows;
  }

  get commonRows(): Animal[] {
    return Island.animals.filter(a => !isRare(a) && (this.sizeFilter === 0 || a.size === this.sizeFilter));
  }

  showOnMap(a: Animal) {
    this.mapAnimal = a;
  }

  get mapPins(): Pin[] {
    const a = this.mapAnimal;
    if (!a || a.x == null || a.y == null) return [];
    return [{ x: a.x, y: a.y, label: a.name, icon: islandIcon(a.icon), active: true, showLabel: true }];
  }
}
</script>

<style lang="scss">
.animal-page {
  .section-title {
    display: flex;
    align-items: baseline;
    gap: 10px;
    margin: 26px 0 12px;
    font-size: var(--fs-lg);

    .muted {
      font-size: var(--fs-sm);
      font-weight: 500;
    }
  }
}

.clock-row {
  display: grid;
  grid-template-columns: minmax(300px, 420px) minmax(0, 1fr);
  gap: 14px;
}

.clock-card {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 18px 22px !important;
}

.clock-label {
  display: block;
  font-size: var(--fs-xs);
  font-weight: 700;
  color: var(--text-3);
  letter-spacing: 0.02em;
}

.clock-main {
  display: flex;
  flex-direction: column;
}

.clock-et {
  font-size: 52px;
  font-weight: 800;
  line-height: 1.05;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.01em;
}

.clock-real {
  font-size: var(--fs-sm);
  font-variant-numeric: tabular-nums;
}

.clock-weather {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-top: 14px;
  border-top: 1px solid var(--border);

  img {
    width: 44px;
    height: 44px;
  }

  > div {
    display: flex;
    flex-direction: column;
  }

  strong {
    font-size: var(--fs-lg);
  }

  .muted {
    font-size: var(--fs-sm);
  }
}

.forecast-card {
  padding: 18px 22px !important;
  min-width: 0;
}

.forecast-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
}

.forecast {
  display: grid;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;

  li {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: 10px 4px;
    border-radius: var(--radius);
    background: var(--surface-2);
    border: 1px solid var(--border);
    text-align: center;
    min-width: 0;

    &.now {
      border-color: var(--accent);
      background: var(--accent-soft);
    }
  }

  img {
    width: 38px;
    height: 38px;
  }

  .fc-time {
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  .fc-name {
    font-weight: 600;
    font-size: var(--fs-sm);
  }

  .fc-et {
    font-size: var(--fs-xs);
    font-variant-numeric: tabular-nums;
  }
}

.animal-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 18px;
  margin-top: 22px;

  .check {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: var(--fs-sm);
    cursor: pointer;
  }

  .tool-hint {
    margin-left: auto;
  }
}

.animal-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(420px, 1fr));
  gap: 10px;
}

.animal-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px 16px;
  border-radius: var(--radius);
  background: var(--surface);
  border: 1px solid var(--border);
  min-width: 0;

  &.live {
    border-color: var(--positive);
    box-shadow: 0 0 0 1px var(--positive) inset;
  }

  &.soon {
    border-color: var(--accent);
  }
}

.animal-icon {
  width: 48px;
  height: 48px;
  flex: none;
  border-radius: 10px;
}

.animal-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.animal-name {
  display: flex;
  align-items: center;
  gap: 8px;

  strong {
    font-size: 17px;
  }
}

.animal-cond {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;

  .cond {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 26px;
    padding: 0 8px;
    border-radius: 7px;
    background: var(--surface-2);
    border: 1px solid var(--border);
    font: 600 var(--fs-sm) / 1 var(--font);
    color: var(--text-2);
    font-variant-numeric: tabular-nums;

    img {
      width: 20px;
      height: 20px;
    }
  }

  .coord {
    cursor: pointer;

    &:hover {
      border-color: var(--accent);
      color: var(--accent-text);
    }
  }
}

.animal-rewards {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;

  .reward {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: var(--fs-sm);

    icon.item {
      --scale: 0.6;
      border-radius: 5px;
    }

    small {
      margin-right: 3px;
      color: var(--text-3);
      font-size: var(--fs-xs);
    }
  }
}

.animal-status {
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  text-align: right;
  min-width: 108px;

  .status {
    font-size: 18px;
    font-weight: 800;
    font-variant-numeric: tabular-nums;

    &.live {
      color: var(--positive);
    }
  }

  .status-sub {
    font-size: var(--fs-sm);
    font-variant-numeric: tabular-nums;
  }
}

.common-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 8px;
}

.common-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  border-radius: var(--radius);
  background: var(--surface);
  border: 1px solid var(--border);

  > img {
    width: 40px;
    height: 40px;
    border-radius: 8px;
  }

  > div {
    display: flex;
    flex-direction: column;
    min-width: 0;
    gap: 1px;
  }

  .muted {
    font-size: var(--fs-sm);
  }

  .common-rewards {
    display: flex;
    gap: 4px;

    icon.item {
      --scale: 0.5;
      border-radius: 4px;
    }
  }
}

.link-btn {
  border: 0;
  background: none;
  padding: 0;
  color: var(--accent-text);
  font: inherit;
  text-decoration: underline;
  cursor: pointer;
}

.source-note {
  margin-top: 26px;
  font-size: var(--fs-sm);
  line-height: 1.7;
}

.empty-note {
  padding: 16px 0;
}

.map-dialog {
  width: min(640px, 92vw);

  .title-icon {
    width: 28px;
    height: 28px;
    border-radius: 6px;
  }
}

@media (max-width: 1100px) {
  .clock-row {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 767px) {
  .forecast {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  .animal-list {
    grid-template-columns: minmax(0, 1fr);
  }
  .animal-card {
    align-items: flex-start;
    flex-wrap: wrap;
  }
  .animal-status {
    width: 100%;
    flex-direction: row;
    justify-content: space-between;
    align-items: baseline;
    min-width: 0;
  }
  .animal-toolbar .tool-hint {
    margin-left: 0;
  }
  .clock-et {
    font-size: 44px;
  }
}
</style>
