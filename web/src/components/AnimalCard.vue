<template>
  <article
    class="animal-card"
    :class="{ live: live && !locked, soon: soon, tracked: tracked, owned: count > 0, 'card-locked': locked }"
  >
    <!-- 上：圖示、名稱、體型 -->
    <div class="ac-head">
      <img class="animal-icon" :src="islandIcon(animal.icon)" alt="">
      <div class="ac-title">
        <strong class="ac-name">{{ animal.name }}</strong>
        <span class="ac-tags">
          <span class="badge">{{ SizeNames[animal.size] }}</span>
          <span v-if="locked" class="badge" :title="'開拓等級 ' + lockRank + ' 開放捕捉道具後才能捕捉'"><Lock :size="11" />Lv {{ lockRank }}</span>
          <span v-if="animal.rarity === 3" class="badge warn" title="遊戲資料的稀有度最高">稀有</span>
        </span>
      </div>
      <button
        type="button"
        class="track-btn"
        :class="{ on: tracked }"
        :aria-pressed="tracked"
        :title="tracked ? '取消追蹤' : '加入追蹤清單'"
        @click="toggleTracked(animal.id)"
      >
        <Star :size="15" :fill="tracked ? 'currentColor' : 'none'" />
      </button>
    </div>

    <!-- 倒數 -->
    <div v-if="hasCondition" class="ac-status" :class="{ live }">
      <template v-if="win">
        <b>{{ live ? '出現中' : formatDuration(win.start - now) }}</b>
        <small>{{ live ? '剩 ' + formatDuration(win.end - now) : formatClock(win.start) + ' 出現' }}</small>
      </template>
      <small v-else>30 天內不會出現</small>
    </div>

    <!-- 條件 -->
    <div class="ac-cond">
      <span v-if="animal.spawn != null" class="cond"><Clock3 :size="13" />ET {{ etRange }}</span>
      <span v-if="animal.weather != null" class="cond"><img :src="weatherIcon(animal.weather)" alt="">{{ weatherName(animal.weather) }}</span>
      <span v-if="animal.spawn == null && animal.weather == null" class="cond">隨時出現</span>
      <button type="button" class="cond coord" title="在地圖上顯示位置" @click="$emit('map', animal)"><MapPin :size="13" />X {{ animal.x }} Y {{ animal.y }}</button>
    </div>

    <!-- 掉落物 -->
    <div class="ac-rewards">
      <span v-for="(r, i) in animal.rewards" :key="i" class="reward" :title="(i === 0 ? '一般掉落：' : '稀有掉落：') + r.name">
        <icon class="item" :class="'item-' + r.icon" />{{ r.name.replace('牧場動物的', '') }}<small v-if="i > 0">稀有</small>
      </span>
    </div>

    <!-- 下：牧場隻數 -->
    <div class="owned-stepper" :class="{ has: count > 0 }" role="group" :aria-label="animal.name + ' 牧場隻數'">
      <span class="os-label"><Home :size="13" />牧場</span>
      <button type="button" :disabled="count === 0" aria-label="減少一隻" @click="setOwned(animal.id, count - 1)"><Minus :size="13" /></button>
      <span class="os-num">{{ count }}</span>
      <button type="button" :disabled="full" aria-label="增加一隻" :title="full ? '牧場最多 20 隻' : ''" @click="setOwned(animal.id, count + 1)"><Plus :size="13" /></button>
    </div>
  </article>
</template>

<script lang="ts">
import { Component, Prop, Vue } from "vue-facing-decorator";
import { Clock3, MapPin, Star, Minus, Plus, Home, Lock } from "lucide-vue-next";
import { islandIcon, weatherIcon, weatherName, SizeNames, type Animal } from "@/model/island";
import { formatDuration, formatClock, formatEt, type SpawnWindow } from "@/model/eorzea";
import { isTracked, toggleTracked, ownedCount, setOwned, ownedTotal, PASTURE_MAX } from "@/model/animalPref";

@Component({
  components: { Clock3, MapPin, Star, Minus, Plus, Home, Lock },
  emits: ["map"],
})
export default class AnimalCard extends Vue {
  @Prop({ required: true })
  animal!: Animal;

  @Prop({ default: null })
  win!: SpawnWindow | null;

  @Prop({ default: 0 })
  now!: number;

  @Prop({ default: 0 })
  lockRank!: number;

  get locked() {
    return this.lockRank > 0;
  }

  SizeNames = SizeNames;
  islandIcon = islandIcon;
  weatherIcon = weatherIcon;
  weatherName = weatherName;
  formatDuration = formatDuration;
  formatClock = formatClock;
  toggleTracked = toggleTracked;
  setOwned = setOwned;

  get hasCondition() {
    return this.animal.spawn != null || this.animal.weather != null;
  }

  get live() {
    return !!this.win && this.win.start <= this.now && this.win.end > this.now;
  }

  get soon() {
    return !!this.win && !this.live && this.win.start - this.now < 15 * 60000;
  }

  get tracked() {
    return isTracked(this.animal.id);
  }

  get count() {
    return ownedCount(this.animal.id);
  }

  get full() {
    return ownedTotal() >= PASTURE_MAX;
  }

  get etRange() {
    const s = this.animal.spawn ?? 0;
    const e = (s + (this.animal.duration ?? 3)) % 24;
    return formatEt(s) + "–" + formatEt(e);
  }
}
</script>

<style lang="scss">
/* 直式小卡 */
.animal-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  border-radius: var(--radius);
  background: var(--surface);
  border: 1px solid var(--border);
  min-width: 0;

  /* 出現中：淺綠底 */
  &.live {
    background: color-mix(in srgb, var(--positive) 10%, var(--surface));
    border-color: var(--positive);
  }

  &.soon {
    border-color: var(--accent);
  }

  &.tracked:not(.live):not(.soon) {
    border-color: color-mix(in srgb, var(--warn-text) 45%, var(--border));
  }

  .animal-icon {
    width: 40px;
    height: 40px;
    flex: none;
    border-radius: 9px;
  }
}

.ac-head {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.ac-title {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.ac-name {
  font-size: 15px;
  line-height: 1.25;
  overflow-wrap: anywhere;
}

.ac-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;

  .badge {
    font-size: 11px;
    padding: 1px 6px;
  }
}

.track-btn {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text-3);
  cursor: pointer;

  &:hover {
    border-color: var(--warn-text);
    color: var(--warn-text);
  }

  &.on {
    background: var(--warn-bg);
    color: var(--warn-text);
    border-color: transparent;
  }
}

.ac-status {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 2px 6px;
  font-variant-numeric: tabular-nums;

  b {
    font-size: 18px;
    font-weight: 800;
    line-height: 1.2;
  }

  small {
    font-size: 12px;
    color: var(--text-3);
  }

  &.live b {
    color: var(--positive);
  }
}

.ac-cond {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;

  .cond {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    height: 24px;
    padding: 0 7px;
    border-radius: 6px;
    background: var(--surface-2);
    border: 1px solid var(--border);
    font: 600 12px / 1 var(--font);
    color: var(--text-2);
    font-variant-numeric: tabular-nums;

    img {
      width: 18px;
      height: 18px;
    }
  }

  /* 座標可以點：用主色，看得出是按鈕 */
  .coord {
    cursor: pointer;
    background: var(--accent-soft);
    border-color: transparent;
    color: var(--accent-soft-text);

    &:hover {
      border-color: var(--accent);
    }
  }
}

.live .ac-cond .cond:not(.coord) {
  background: var(--surface);
}

.ac-rewards {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: auto;
  padding-top: 8px;
  border-top: 1px dashed var(--border);

  .reward {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;

    icon.item {
      width: 24px;
      height: 24px;
      background-size: 24px 24px;
      border-radius: 5px;
      flex: none;
    }

    small {
      margin-left: 2px;
      padding: 0 4px;
      border-radius: 4px;
      background: var(--warn-bg);
      color: var(--warn-text);
      font-size: 11px;
      font-weight: 600;
    }
  }
}

.owned-stepper {
  display: flex;
  align-items: center;
  gap: 3px;
  height: 30px;
  padding: 0 3px 0 10px;
  border-radius: 99px;
  border: 1px solid var(--border);
  background: var(--surface);
  font-size: 13px;
  color: var(--text-2);

  &.has {
    border-color: var(--accent);
    background: var(--accent-soft);
    color: var(--accent-soft-text);
  }

  .os-label {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    margin-right: auto;
  }

  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    border: 0;
    background: var(--surface-2);
    color: var(--text);
    cursor: pointer;

    &:disabled {
      opacity: 0.35;
      cursor: default;
    }
  }

  .os-num {
    min-width: 18px;
    text-align: center;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
  }
}

@media (max-width: 600px) {
  .animal-card {
    padding: 10px;
    gap: 6px;

    .animal-icon {
      width: 34px;
      height: 34px;
    }
  }
  .ac-name {
    font-size: 14px;
  }
  .ac-status b {
    font-size: 16px;
  }
}

.animal-card.card-locked {
  background: var(--surface-2);

  .animal-icon,
  .ac-rewards img {
    filter: grayscale(1);
    opacity: 0.55;
  }

  .ac-name {
    color: var(--text-3);
  }
}
</style>
