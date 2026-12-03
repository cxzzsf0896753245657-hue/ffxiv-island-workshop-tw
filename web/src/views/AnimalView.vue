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

    <div class="animal-tabs-row">
      <div class="segmented view-tabs" role="tablist" aria-label="顯示">
        <button type="button" role="tab" :aria-selected="view === 'all'" :class="{ active: view === 'all' }" @click="view = 'all'">
          <PawPrint :size="16" />全部動物
        </button>
        <button type="button" role="tab" :aria-selected="view === 'tracked'" :class="{ active: view === 'tracked' }" @click="view = 'tracked'">
          <Star :size="16" />追蹤清單<span class="count">{{ trackedCount }}</span>
        </button>
        <button type="button" role="tab" :aria-selected="view === 'pasture'" :class="{ active: view === 'pasture' }" @click="view = 'pasture'">
          <Home :size="16" />我的牧場<span class="count" :class="{ over: ownedTotal > PASTURE_MAX }">{{ ownedTotal }}/{{ PASTURE_MAX }}</span>
        </button>
      </div>
      <button type="button" class="btn btn-sm notify-btn" :class="{ on: pref.notify }" :aria-pressed="pref.notify" @click="toggleNotify">
        <component :is="pref.notify ? BellRing : BellOff" :size="16" />{{ pref.notify ? '出現提醒：開' : '出現提醒：關' }}
      </button>
    </div>
    <p v-if="notifyMsg" class="notify-msg muted">{{ notifyMsg }}</p>

    <!-- 我的牧場 -->
    <template v-if="view === 'pasture'">
      <div v-if="ownedTotal === 0" class="card empty-pasture">
        <Home :size="28" />
        <div>
          <strong>還沒有登記牧場裡的動物</strong>
          <p class="muted">到「全部動物」或「追蹤清單」，在動物卡片的「牧場」按 ＋ 登記隻數；同一種動物可以養很多隻。</p>
        </div>
        <button type="button" class="btn btn-primary" @click="view = 'all'">去登記</button>
      </div>
      <div v-else class="pasture-layout">
        <section class="card pasture-card">
          <div class="pc-head">
            <h2>牧場現有動物</h2>
            <span class="pc-total" :class="{ over: ownedTotal > PASTURE_MAX }">{{ ownedTotal }} / {{ PASTURE_MAX }} 隻</span>
          </div>
          <div class="pasture-bar"><span :style="{ width: Math.min(100, ownedTotal / PASTURE_MAX * 100) + '%' }" /></div>
          <ul class="owned-list">
            <li v-for="o in ownedRows" :key="o.a.id">
              <img :src="islandIcon(o.a.icon)" alt="">
              <div class="ol-name">
                <strong>{{ o.a.name }}</strong>
                <span class="muted">{{ SizeNames[o.a.size] }}・一般：{{ o.a.rewards[0].name }}・稀有：{{ o.a.rewards[1].name }}</span>
              </div>
              <div class="owned-stepper has" role="group" :aria-label="o.a.name + ' 隻數'">
                <button type="button" aria-label="減少一隻" @click="setOwned(o.a.id, o.n - 1)"><Minus :size="15" /></button>
                <span class="os-num">{{ o.n }}</span>
                <button type="button" :disabled="ownedTotal >= PASTURE_MAX" aria-label="增加一隻" @click="setOwned(o.a.id, o.n + 1)"><Plus :size="15" /></button>
                <span class="os-label">隻</span>
              </div>
            </li>
          </ul>
          <button type="button" class="link-btn clear-owned" @click="clearOwned">全部清除</button>
        </section>

        <section class="card pasture-card">
          <div class="pc-head">
            <h2>每天可以收集的素材</h2>
          </div>
          <p class="muted pc-desc">每隻動物每天可以收集一次畜產素材：一般素材一定會有，稀有素材是額外機率掉落。動物心情越好，收集到的數量越多。</p>
          <ul class="produce-list">
            <li v-for="m in produceRows" :key="m.item">
              <icon class="item" :class="'item-' + m.icon" />
              <div class="pl-name">
                <strong>{{ m.name }}</strong>
                <span class="muted">
                  <template v-if="m.normal.length">一般：{{ m.normal.map(x => x.name + (x.n > 1 ? ' ×' + x.n : '')).join('、') }}</template>
                  <template v-if="m.normal.length && m.rare.length">；</template>
                  <template v-if="m.rare.length">稀有：{{ m.rare.map(x => x.name + (x.n > 1 ? ' ×' + x.n : '')).join('、') }}</template>
                </span>
              </div>
              <div class="pl-count">
                <b>{{ m.normalCount }}</b><small>隻一般</small>
                <template v-if="m.rareCount"><b class="rare">{{ m.rareCount }}</b><small>隻稀有</small></template>
              </div>
            </li>
          </ul>
        </section>
      </div>
    </template>

    <template v-else>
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

      <div v-if="view === 'tracked' && trackedCount === 0" class="card empty-pasture">
        <Star :size="28" />
        <div>
          <strong>追蹤清單是空的</strong>
          <p class="muted">在「全部動物」按動物卡片上的「追蹤」，想抓的動物就會集中在這裡，也能收到出現提醒。</p>
        </div>
        <button type="button" class="btn btn-primary" @click="view = 'all'">去挑選</button>
      </div>

      <template v-else>
        <h2 class="section-title">會在特定時間或天氣出現 <span class="muted">{{ rareRows.length }} 種</span></h2>
        <div class="animal-list">
          <animal-card v-for="row in rareRows" :key="row.a.id" :animal="row.a" :win="row.win" :now="now" @map="showOnMap" />
          <p v-if="rareRows.length === 0" class="muted empty-note">沒有符合條件的動物。</p>
        </div>

        <h2 v-if="commonRows.length" class="section-title">隨時都會出現 <span class="muted">{{ commonRows.length }} 種</span></h2>
        <div v-if="commonRows.length" class="animal-list">
          <animal-card v-for="a in commonRows" :key="a.id" :animal="a" :now="now" @map="showOnMap" />
        </div>
      </template>
    </template>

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
import { Clock3, MapPin, Star, Home, PawPrint, Minus, Plus, BellRing, BellOff } from "lucide-vue-next";
import AnimalCard from "@/components/AnimalCard.vue";
import { animalPref, setOwned, ownedTotal, isTracked, PASTURE_MAX } from "@/model/animalPref";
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
  components: { Clock3, MapPin, Star, Home, PawPrint, Minus, Plus, BellRing, BellOff, AnimalCard, Popup: Dialog, IslandMap },
})
export default class AnimalView extends Vue {
  now = Date.now();
  timer = 0;
  windows: Record<number, SpawnWindow | null> = {};
  sizeFilter = 0;
  onlySoon = false;
  mapAnimal: Animal | null = null;
  view: "all" | "tracked" | "pasture" = "all";
  pref = animalPref;
  PASTURE_MAX = PASTURE_MAX;
  BellRing = BellRing;
  BellOff = BellOff;
  setOwned = setOwned;
  notifyMsg = "";
  notified = new Set<string>();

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
      this.checkNotify();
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

  get ownedTotal() {
    return ownedTotal();
  }

  get trackedCount() {
    return this.pref.tracked.length;
  }

  passFilter(a: Animal) {
    if (this.sizeFilter !== 0 && a.size !== this.sizeFilter) return false;
    if (this.view === "tracked" && !isTracked(a.id)) return false;
    return true;
  }

  get ownedRows() {
    return Island.animals
      .map(a => ({ a, n: this.pref.owned[String(a.id)] ?? 0 }))
      .filter(o => o.n > 0);
  }

  get produceRows() {
    const map = new Map<number, { item: number; name: string; icon: number; normal: { name: string; n: number }[]; rare: { name: string; n: number }[]; normalCount: number; rareCount: number }>();
    for (const o of this.ownedRows) {
      o.a.rewards.forEach((r, i) => {
        let m = map.get(r.item);
        if (!m) map.set(r.item, m = { item: r.item, name: r.name, icon: r.icon, normal: [], rare: [], normalCount: 0, rareCount: 0 });
        if (i === 0) { m.normal.push({ name: o.a.name, n: o.n }); m.normalCount += o.n; }
        else { m.rare.push({ name: o.a.name, n: o.n }); m.rareCount += o.n; }
      });
    }
    return Array.from(map.values()).sort((x, y) => y.normalCount - x.normalCount || y.rareCount - x.rareCount || x.item - y.item);
  }

  clearOwned() {
    if (!window.confirm("要清除牧場裡登記的所有動物嗎？")) return;
    for (const k of Object.keys(this.pref.owned)) delete this.pref.owned[k];
  }

  async toggleNotify() {
    if (this.pref.notify) {
      this.pref.notify = false;
      this.notifyMsg = "";
      return;
    }
    if (!("Notification" in window)) {
      this.notifyMsg = "這個瀏覽器不支援通知。";
      return;
    }
    let perm = Notification.permission;
    if (perm === "default") perm = await Notification.requestPermission();
    if (perm !== "granted") {
      this.notifyMsg = "瀏覽器沒有允許通知，請到網址列左邊的網站設定開啟。";
      return;
    }
    this.pref.notify = true;
    this.notifyMsg = "追蹤清單裡的動物出現前 1 分鐘會通知你（這個分頁要保持開著）。";
  }

  checkNotify() {
    if (!this.pref.notify || typeof Notification === "undefined" || Notification.permission !== "granted") return;
    for (const id of this.pref.tracked) {
      const w = this.windows[id];
      if (!w) continue;
      const key = id + ":" + w.start;
      if (this.notified.has(key)) continue;
      if (w.start - this.now <= 60000 && w.end > this.now) {
        this.notified.add(key);
        const a = Island.animals.find(x => x.id === id);
        if (!a) continue;
        const live = w.start <= this.now;
        try {
          new Notification(live ? a.name + " 出現了" : a.name + " 快出現了", {
            body: (live ? "現在到 " : formatClock(w.start) + " 出現，到 ") + formatClock(w.end) + " 為止・X " + a.x + " Y " + a.y,
            icon: islandIcon(a.icon),
            tag: key,
          });
        } catch (e) { /* ignore */ }
      }
    }
  }

  get rareRows(): Row[] {
    const rows = Island.animals
      .filter(a => isRare(a) && this.passFilter(a))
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
    if (this.onlySoon) return [];
    return Island.animals.filter(a => !isRare(a) && this.passFilter(a));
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
  grid-template-columns: repeat(auto-fill, minmax(440px, 1fr));
  gap: 10px;
}

.animal-tabs-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: 24px;

  .view-tabs button {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 40px;
    padding: 0 16px;
    font-size: var(--fs-md);
  }

  .count {
    min-width: 22px;
    padding: 1px 7px;
    border-radius: 99px;
    background: var(--surface-3);
    font-size: var(--fs-xs);
    font-weight: 800;
    font-variant-numeric: tabular-nums;

    &.over {
      background: var(--danger, #d0453a);
      color: #fff;
    }
  }
}

.notify-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;

  &.on {
    border-color: var(--warn-text);
    background: var(--warn-bg);
    color: var(--warn-text);
  }
}

.notify-msg {
  margin: 8px 0 0;
  font-size: var(--fs-sm);
}

.empty-pasture {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: 18px;
  padding: 22px !important;
  color: var(--text-2);

  > div {
    flex: 1;
  }

  strong {
    color: var(--text);
    font-size: var(--fs-lg);
  }

  p {
    margin: 4px 0 0;
  }
}

.pasture-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 14px;
  margin-top: 18px;
  align-items: start;
}

.pasture-card {
  padding: 18px 20px !important;

  h2 {
    margin: 0;
    font-size: 19px;
  }
}

.pc-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
}

.pc-total {
  font-size: var(--fs-lg);
  font-weight: 800;
  font-variant-numeric: tabular-nums;

  &.over {
    color: var(--danger, #d0453a);
  }
}

.pasture-bar {
  height: 8px;
  margin: 10px 0 6px;
  border-radius: 99px;
  background: var(--surface-3);
  overflow: hidden;

  span {
    display: block;
    height: 100%;
    background: var(--accent);
    border-radius: 99px;
  }
}

.pc-desc {
  margin: 6px 0 4px;
  font-size: var(--fs-sm);
  line-height: 1.6;
}

.owned-list,
.produce-list {
  margin: 0;
  padding: 0;
  list-style: none;

  li {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 0;
    border-bottom: 1px solid var(--border);

    &:last-child {
      border-bottom: 0;
    }
  }

  img {
    width: 40px;
    height: 40px;
    border-radius: 8px;
    flex: none;
  }

  icon.item {
    flex: none;
    border-radius: 8px;
  }
}

.ol-name,
.pl-name {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;

  .muted {
    font-size: var(--fs-sm);
    line-height: 1.5;
  }
}

.pl-count {
  display: grid;
  grid-template-columns: auto auto;
  align-items: baseline;
  column-gap: 4px;
  text-align: right;
  flex: none;

  b {
    font-size: 20px;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
    text-align: right;

    &.rare {
      font-size: 16px;
      color: var(--warn-text);
    }
  }

  small {
    color: var(--text-3);
    font-size: var(--fs-xs);
    text-align: left;
  }
}

.clear-owned {
  margin-top: 10px;
  font-size: var(--fs-sm);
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

@media (max-width: 1100px) {
  .pasture-layout {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 767px) {
  .animal-tabs-row .view-tabs button {
    padding: 0 10px;
    font-size: var(--fs-sm);
  }
  .empty-pasture {
    flex-direction: column;
    align-items: flex-start;
  }
  .forecast {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  .animal-list {
    grid-template-columns: minmax(0, 1fr);
  }
  .animal-toolbar .tool-hint {
    margin-left: 0;
  }
  .clock-et {
    font-size: 44px;
  }
}
</style>
