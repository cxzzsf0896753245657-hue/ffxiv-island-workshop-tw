<template>
  <div class="page animal-page">
    <div class="page-header">
      <div>
        <h1>動物時鐘</h1>
        <p class="subtitle">稀有動物只在特定的艾歐澤亞時間或天氣出現，這裡依下一次出現的時間排序。</p>
      </div>
      <div class="actions">
        <RouterLink :to="{ path: '/map', query: { layer: 'animal', animals: 'all' } }" class="btn btn-primary map-cta" title="在採集地圖上一次看所有動物的位置">
          <MapIcon :size="18" />全部動物位置地圖
        </RouterLink>
        <button type="button" class="btn notify-btn notify-xs" :class="{ on: pref.notify }" :aria-pressed="pref.notify" @click="toggleNotify">
          <component :is="pref.notify ? BellRing : BellOff" :size="16" />{{ pref.notify ? '提醒開' : '提醒關' }}
        </button>
      </div>
    </div>

    <!-- 時間與天氣：一張橫條卡 -->
    <section class="card clock-bar">
      <div class="cb-clock">
        <span class="clock-label">艾歐澤亞時間</span>
        <span class="clock-et">{{ etText }}</span>
        <span class="clock-real muted">現實 {{ realText }}</span>
      </div>
      <div class="cb-weather">
        <img v-if="current" :src="weatherIcon(current.weather)" alt="">
        <div>
          <span class="clock-label">現在天氣</span>
          <strong>{{ weatherName(current?.weather) }}</strong>
          <span class="muted">{{ current ? formatDuration(current.end - now) + '後改變' : '' }}</span>
        </div>
      </div>
      <div class="cb-forecast">
        <span class="clock-label">天氣預報<span class="muted">（每 23 分 20 秒變一次）</span></span>
        <ol class="forecast">
          <li v-for="(w, i) in forecast.slice(1)" :key="w.start" :title="'ET ' + etOfStart(w.start)">
            <span class="fc-time">{{ formatClock(w.start) }}</span>
            <img :src="weatherIcon(w.weather)" :alt="weatherName(w.weather)">
            <span class="fc-name">{{ weatherName(w.weather) }}</span>
          </li>
        </ol>
      </div>
    </section>

    <!-- 工具列：檢視、篩選、提醒排成一行 -->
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
      <template v-if="view !== 'pasture'">
        <div class="segmented size-seg" role="group" aria-label="體型" title="小型用捕獸網、中型用捕獸繩、大型用睡眠球（開拓等級 2／6／8 解鎖）">
          <button v-for="s in sizeOptions" :key="s.id" type="button" :class="{ active: sizeFilter === s.id }" @click="sizeFilter = s.id">{{ s.name }}</button>
        </div>
        <label class="check">
          <input v-model="onlySoon" type="checkbox">
          <span class="hide-xs">只看 1 小時內出現</span><span class="show-xs">1 小時內</span>
        </label>
      </template>
      <button type="button" class="btn btn-sm notify-btn notify-main" :class="{ on: pref.notify }" :aria-pressed="pref.notify" @click="toggleNotify">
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
      <template v-else>
      <section class="card feed-card">
        <div class="pc-head">
          <h2 class="h-with-tip">飼料庫存<InfoTip label="飼料庫存說明">每隻動物每天吃一份飼料，種類在下方「牧場現有動物」逐隻設定。開啟自動扣除後，每天 16:00 換日時扣除；網站沒開著時不會扣，下次打開會把錯過的天數一起補扣。</InfoTip></h2>
          <div class="feed-switches">
            <label class="switch-row">
              <input type="checkbox" :checked="pref.autoDeduct" @change="onAutoDeduct(($event.target as HTMLInputElement).checked)">
              <span>每天 16:00 換日時自動扣除</span>
            </label>
            <label class="switch-row">
              <input v-model="pref.caretaker" type="checkbox">
              <span>委託飼養中</span>
            </label>
          </div>
        </div>
        <p v-if="pref.autoDeduct" class="muted pc-desc feed-desc">
          下次扣除 <b>{{ nextResetText }}</b>（{{ formatDuration(nextResetMs - now) }} 後）
        </p>

        <div v-if="feedAlerts.length" class="feed-alerts">
          <p v-for="(a, i) in feedAlerts" :key="i" class="feed-alert" :class="a.level"><AlertTriangle :size="16" /><span>{{ a.text }}</span></p>
        </div>

        <div class="feed-grid">
          <div v-for="f in feeds" :key="f.key" class="feed-item" :class="{ low: need[f.key] > 0 && daysLeft(f.key) < 1, warn: need[f.key] > 0 && daysLeft(f.key) >= 1 && daysLeft(f.key) < 3 }">
            <img class="fi-icon" :src="feedIcon(f.key)" alt="" :title="f.name + '：' + f.effect">
            <div class="fi-text">
              <strong :title="f.name + '：' + f.effect">{{ f.name.replace('無人島', '') }}</strong>
              <span class="fi-meta">
                每天 <b>{{ need[f.key] }}</b>
                <template v-if="need[f.key] > 0">・夠 <b>{{ daysLeft(f.key) }}</b> 天</template>
              </span>
            </div>
            <div class="fi-stock">
              <div class="stock-input">
                <button type="button" aria-label="減少 10" @click="addStock(f.key, -10)">−10</button>
                <input type="number" min="0" max="9999" :value="pref.stock[f.key]" :aria-label="f.name + ' 庫存'" @change="setStock(f.key, ($event.target as HTMLInputElement).value)">
                <button type="button" aria-label="增加 10" @click="addStock(f.key, 10)">+10</button>
              </div>
            </div>
          </div>
        </div>

        <div class="feed-foot">
          <span v-if="pref.caretaker" class="muted">委託飼養費用：每天 {{ ownedTotal * CARETAKER_FEE }} 青船幣（每隻 {{ CARETAKER_FEE }}）</span>
          <details v-if="pref.log.length" class="feed-log">
            <summary>扣除紀錄（{{ pref.log.length }}）</summary>
            <ul>
              <li v-for="l in pref.log" :key="l.time">
                <span class="fl-time">{{ formatDate(l.time) }}</span>
                <span>{{ logText(l) }}</span>
              </li>
            </ul>
          </details>
        </div>
      </section>

      <div class="pasture-layout">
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
              <label class="feed-select" :title="'選擇' + o.a.name + '吃的飼料'">
                <img v-if="feedOf(o.a.id) !== 'none'" :src="feedIcon(feedOf(o.a.id))" alt="">
                <select :value="feedOf(o.a.id)" :aria-label="o.a.name + ' 的飼料'" @change="setFeed(o.a.id, ($event.target as HTMLSelectElement).value)">
                  <option v-for="op in feedOptions" :key="op.key" :value="op.key">{{ op.name }}</option>
                </select>
              </label>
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
            <h2 class="h-with-tip">每天可以收集的素材<InfoTip label="收集素材說明">每隻動物每天可以收集一次畜產素材：一般素材一定會有，稀有素材是額外機率掉落。動物心情越好，收集到的數量越多。</InfoTip></h2>
          </div>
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
    </template>

    <template v-else>

      <div v-if="view === 'tracked' && trackedCount === 0" class="card empty-pasture">
        <Star :size="28" />
        <div>
          <strong>追蹤清單是空的</strong>
          <p class="muted">在「全部動物」按動物卡片上的「追蹤」，想抓的動物就會集中在這裡，也能收到出現提醒。</p>
        </div>
        <button type="button" class="btn btn-primary" @click="view = 'all'">去挑選</button>
      </div>

      <template v-else>
        <h2 class="section-title">會在特定時間或天氣出現 <span class="muted">{{ rareRows.length }} 種</span><span class="muted tool-hint">小型用捕獸網・中型用捕獸繩・大型用睡眠球</span></h2>
        <div class="animal-list">
          <animal-card v-for="row in rareRows" :key="row.a.id" :animal="row.a" :win="row.win" :now="now" :lock-rank="lockOf(row.a)" @map="showOnMap" />
          <p v-if="rareRows.length === 0" class="muted empty-note">沒有符合條件的動物。</p>
        </div>

        <h2 v-if="commonRows.length" class="section-title">隨時都會出現 <span class="muted">{{ commonRows.length }} 種</span></h2>
        <div v-if="commonRows.length" class="animal-list">
          <animal-card v-for="a in commonRows" :key="a.id" :animal="a" :now="now" :lock-rank="lockOf(a)" @map="showOnMap" />
        </div>
      </template>
    </template>

    <p class="source-note">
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
import { Component, Prop, Vue } from "vue-facing-decorator";
import { Clock3, MapPin, Map as MapIcon, Star, Home, PawPrint, Minus, Plus, BellRing, BellOff, AlertTriangle } from "lucide-vue-next";
import AnimalCard from "@/components/AnimalCard.vue";
import InfoTip from "@/components/InfoTip.vue";
import { userRank, animalRank } from "@/model/rankLock";
import { animalPref, setOwned, ownedTotal, isTracked, PASTURE_MAX, type FeedKey, type FeedLog } from "@/model/animalPref";
import { Feeds, FeedOptions, feedIcon, feedOf, dailyNeed, daysLeft, setAutoDeduct, processFeed, notifyShortage, nextReset, CARETAKER_FEE } from "@/model/pasture";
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
  components: { Clock3, MapPin, MapIcon, Star, Home, PawPrint, Minus, Plus, BellRing, BellOff, AlertTriangle, AnimalCard, Popup: Dialog, IslandMap, InfoTip },
})
export default class AnimalView extends Vue {
  @Prop({ default: null })
  solver!: any;

  /** 尚未開放捕捉時回傳需要的開拓等級，否則 0 */
  lockOf(a: Animal) {
    const r = animalRank(a.size);
    return r > userRank(this.solver) ? r : 0;
  }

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
  feeds = Feeds;
  feedOptions = FeedOptions;
  feedIcon = feedIcon;
  feedOf = feedOf;
  daysLeft = daysLeft;
  CARETAKER_FEE = CARETAKER_FEE;

  get need() {
    return dailyNeed();
  }

  get nextResetMs() {
    return nextReset(this.now);
  }

  get nextResetText() {
    return this.formatDate(this.nextResetMs);
  }

  formatDate(ms: number) {
    const d = new Date(ms);
    return (d.getMonth() + 1) + "/" + d.getDate() + " " + formatClock(ms);
  }

  setFeed(id: number, v: string) {
    this.pref.feed[String(id)] = v as FeedKey;
  }

  setStock(key: FeedKey, v: string | number) {
    const n = Math.max(0, Math.min(9999, Math.floor(Number(v) || 0)));
    this.pref.stock[key] = n;
  }

  addStock(key: FeedKey, d: number) {
    this.setStock(key, (this.pref.stock[key] ?? 0) + d);
  }

  onAutoDeduct(on: boolean) {
    setAutoDeduct(on);
  }

  logText(l: FeedLog) {
    const parts = Feeds.filter(f => l.used[f.key] != null).map(f => {
      const s = l.short[f.key];
      return f.name.replace("無人島", "") + " " + l.used[f.key] + " 個" + (s ? `（少 ${s} 個）` : "");
    });
    return "扣除 " + parts.join("、");
  }

  get feedAlerts(): { level: string; text: string }[] {
    const out: { level: string; text: string }[] = [];
    const last = this.pref.log[0];
    if (last && Object.keys(last.short).length && this.now - last.time < 24 * 3600 * 1000) {
      const parts = Feeds.filter(f => last.short[f.key]).map(f => `${f.name} 少了 ${last.short[f.key]} 個`);
      out.push({ level: "bad", text: `${this.formatDate(last.time)} 扣除時不夠：${parts.join("、")}，有些動物沒吃到。` });
    }
    for (const f of Feeds) {
      const n = this.need[f.key];
      if (!n) continue;
      const d = daysLeft(f.key);
      if (d < 1) out.push({ level: "bad", text: `${f.name}只剩 ${this.pref.stock[f.key]} 個，不夠下次扣除（需要 ${n} 個），請補貨。` });
      else if (d < 3) out.push({ level: "warn", text: `${f.name}只夠 ${d} 天，記得補貨。` });
    }
    return out;
  }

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
    this.startTimer();
  }

  // 分頁保留在背景時暫停計時，回來再重新計算
  activated() {
    if (!this.timer) {
      this.now = Date.now();
      this.startTimer();
    }
  }

  deactivated() {
    clearInterval(this.timer);
    this.timer = 0;
  }

  startTimer() {
    this.refreshWindows();
    this.timer = window.setInterval(() => {
      this.now = Date.now();
      this.checkNotify();
      if (this.now % 60000 < 1000) notifyShortage(processFeed(this.now));
      // 已結束的時段重新計算下一次
      for (const a of Island.animals) {
        const w = this.windows[a.id];
        if (w && w.end <= this.now) this.windows[a.id] = nextSpawn(a, this.now);
      }
    }, 1000);
  }

  unmounted() {
    clearInterval(this.timer);
    this.timer = 0;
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

.clock-bar {
  display: grid;
  grid-template-columns: auto auto minmax(0, 1fr);
  align-items: center;
  gap: 0;
  padding: 14px 20px !important;

  > div {
    min-width: 0;
  }

  > div + div {
    padding-left: 20px;
    margin-left: 20px;
    border-left: 1px solid var(--border);
  }
}

.clock-label {
  display: block;
  font-size: var(--fs-xs);
  font-weight: 700;
  color: var(--text-3);
  letter-spacing: 0.02em;

  .muted {
    font-weight: 500;
  }
}

.cb-clock {
  display: flex;
  flex-direction: column;
}

.clock-et {
  font-size: 40px;
  font-weight: 800;
  line-height: 1.05;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.01em;
}

.clock-real {
  font-size: var(--fs-sm);
  font-variant-numeric: tabular-nums;
}

.cb-weather {
  display: flex;
  align-items: center;
  gap: 10px;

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
    line-height: 1.3;
  }

  .muted {
    font-size: var(--fs-sm);
    font-variant-numeric: tabular-nums;
  }
}

.forecast {
  display: grid;
  grid-template-columns: repeat(7, minmax(56px, 1fr));
  gap: 6px;
  margin: 6px 0 0;
  padding: 0;
  list-style: none;

  /* 時間在上，天氣圖示與名稱同一排 */
  li {
    display: grid;
    grid-template-columns: auto auto;
    justify-content: center;
    align-items: center;
    gap: 2px 4px;
    padding: 6px 4px;
    border-radius: 8px;
    background: var(--surface-2);
    text-align: center;
    min-width: 0;
  }

  img {
    width: 24px;
    height: 24px;
  }

  .fc-time {
    grid-column: 1 / -1;
    font-size: 12px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  .fc-name {
    font-size: 12px;
    font-weight: 600;
  }
}

.animal-page .section-title .tool-hint {
  margin-left: auto;
  font-size: var(--fs-xs) !important;
}

.map-cta {
  white-space: nowrap;
}

.notify-xs {
  display: none !important;
}

.animal-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(196px, 1fr));
  gap: 10px;
}

.tabs-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.animal-tabs-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 14px;
  margin-top: 16px;

  .check {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: var(--fs-sm);
    cursor: pointer;
  }

  .notify-btn {
    margin-left: auto;
  }

  .size-seg button {
    min-height: 40px;
  }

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

.feed-card {
  margin-top: 18px;
  padding: 14px 18px !important;

  .pc-head {
    flex-wrap: wrap;
  }

  h2 {
    white-space: nowrap;
    margin: 0;
    font-size: 19px;
  }
}

.feed-switches {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 18px;
}

.switch-row {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: var(--fs-sm);
  font-weight: 600;
  cursor: pointer;
}

.feed-alerts {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 10px 0 4px;
}

.feed-alert {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin: 0;
  padding: 9px 12px;
  border-radius: 10px;
  font-size: var(--fs-sm);
  font-weight: 600;
  line-height: 1.55;

  svg {
    flex: none;
    margin-top: 2px;
  }

  &.bad {
    background: color-mix(in srgb, var(--danger, #d0453a) 14%, transparent);
    color: var(--danger, #d0453a);
  }

  &.warn {
    background: var(--warn-bg);
    color: var(--warn-text);
  }
}

.h-with-tip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.feed-desc {
  margin: 4px 0 0 !important;
  font-size: 13px !important;
}

.feed-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(270px, 1fr));
  gap: 8px;
  margin-top: 10px;
}

/* 一種飼料一行：圖示、名稱與用量、庫存 */
.feed-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: var(--surface-2);

  &.low {
    border-color: var(--danger, #d0453a);
    box-shadow: 0 0 0 1px var(--danger, #d0453a) inset;
  }

  &.warn {
    border-color: var(--warn-text);
  }
}

.fi-icon {
  width: 34px;
  height: 34px;
  flex: none;
}

.fi-text {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;

  strong {
    font-size: 14px;
    line-height: 1.3;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}

.fi-stock {
  flex: none;
}

.mini-label {
  font-size: var(--fs-xs);
  font-weight: 700;
  color: var(--text-3);
}

.stock-input {
  display: inline-flex;
  align-items: center;
  border: 1px solid var(--border);
  border-radius: 9px;
  overflow: hidden;
  background: var(--surface);

  button {
    height: 30px;
    padding: 0 8px;
    border: 0;
    background: var(--surface-2);
    color: var(--text);
    font: 700 var(--fs-sm) / 1 var(--font);
    cursor: pointer;
  }

  input {
    width: 52px;
    height: 30px;
    border: 0 !important;
    border-radius: 0 !important;
    box-shadow: none !important;
    text-align: center;
    font: 800 15px / 1 var(--font);
    font-variant-numeric: tabular-nums;
    background: transparent;
    color: var(--text);
    padding: 0 !important;
  }
}

.fi-meta {
  font-size: 12px;
  color: var(--text-3);
  white-space: nowrap;

  b {
    color: var(--text);
  }
}

.feed-item.low .fi-meta b:last-child {
  color: var(--danger, #d0453a);
}

.feed-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-top: 8px;
  font-size: var(--fs-sm);
}

.feed-log {
  margin-left: auto;

  summary {
    cursor: pointer;
    color: var(--accent-text);
    font-weight: 600;
  }

  ul {
    margin: 8px 0 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    gap: 10px;
    padding: 4px 0;
    color: var(--text-2);
  }

  .fl-time {
    font-variant-numeric: tabular-nums;
    color: var(--text-3);
    min-width: 92px;
  }
}

.feed-select {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex: none;

  img {
    width: 26px;
    height: 26px;
  }

  select {
    height: 32px;
    padding: 0 6px;
    border-radius: 8px;
    font-size: var(--fs-sm);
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
  .clock-bar {
    grid-template-columns: auto minmax(0, 1fr);
    row-gap: 12px;

    .cb-forecast {
      grid-column: 1 / -1;
      padding-left: 0 !important;
      margin-left: 0 !important;
      border-left: 0 !important;
    }
  }
}

@media (max-width: 1100px) {
  .pasture-layout {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 767px) {
  .animal-tabs-row {
    gap: 8px;

    .view-tabs {
      width: 100%;
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));

      button {
        justify-content: center;
        padding: 0 4px;
        font-size: var(--fs-sm);
        gap: 4px;

        svg {
          display: none;
        }
      }
    }

    .size-seg button {
      min-height: 36px;
      padding: 0 9px;
    }

    .check {
      font-size: 13px;
    }
  }
  .empty-pasture {
    flex-direction: column;
    align-items: flex-start;
  }
  .owned-list li {
    flex-wrap: wrap;
  }
  .owned-list .ol-name {
    flex-basis: calc(100% - 60px);
  }
  .forecast {
    grid-template-columns: repeat(7, 74px);
    overflow-x: auto;
    scrollbar-width: none;
  }
  .clock-bar {
    padding: 12px 14px !important;

    > div + div {
      padding-left: 14px;
      margin-left: 14px;
    }
  }
  .animal-page .section-title .tool-hint {
    display: none;
  }
  .animal-tabs-row .notify-main {
    display: none !important;
  }
  .notify-xs {
    display: inline-flex !important;
  }
  .animal-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
  .clock-et {
    font-size: 34px;
  }
}
</style>
