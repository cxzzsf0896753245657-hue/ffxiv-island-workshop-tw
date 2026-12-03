<template>
  <article
    class="animal-card"
    :class="{ live: live, soon: soon, tracked: tracked, owned: count > 0 }"
  >
    <img class="animal-icon" :src="islandIcon(animal.icon)" alt="">
    <div class="ac-main">
      <div class="ac-head">
        <strong class="ac-name">{{ animal.name }}</strong>
        <span class="badge">{{ SizeNames[animal.size] }}</span>
        <span v-if="animal.rarity === 3" class="badge warn" title="遊戲資料的稀有度最高">稀有</span>
        <span v-if="hasCondition" class="ac-status" :class="{ live }">
          <template v-if="win">
            <b>{{ live ? '出現中' : formatDuration(win.start - now) }}</b>
            <small>{{ live ? '剩 ' + formatDuration(win.end - now) : formatClock(win.start) + ' 出現' }}</small>
          </template>
          <small v-else>30 天內不會出現</small>
        </span>
      </div>
      <div class="ac-cond">
        <span v-if="animal.spawn != null" class="cond"><Clock3 :size="13" />ET {{ etRange }}</span>
        <span v-if="animal.weather != null" class="cond"><img :src="weatherIcon(animal.weather)" alt="">{{ weatherName(animal.weather) }}</span>
        <span v-if="animal.spawn == null && animal.weather == null" class="cond">隨時出現</span>
        <button type="button" class="cond coord" title="在地圖上顯示位置" @click="$emit('map', animal)"><MapPin :size="13" />X {{ animal.x }} Y {{ animal.y }}</button>
      </div>
      <div class="ac-actions">
        <span class="ac-rewards">
          <span v-for="(r, i) in animal.rewards" :key="i" class="reward" :title="(i === 0 ? '一般掉落：' : '稀有掉落：') + r.name">
            <icon class="item" :class="'item-' + r.icon" />{{ r.name.replace('牧場動物的', '') }}<small v-if="i > 0">稀有</small>
          </span>
        </span>
        <span class="ac-spacer" />
        <button
          type="button"
          class="track-btn"
          :class="{ on: tracked }"
          :aria-pressed="tracked"
          :title="tracked ? '取消追蹤' : '加入追蹤清單'"
          @click="toggleTracked(animal.id)"
        >
          <Star :size="14" :fill="tracked ? 'currentColor' : 'none'" /><span class="tb-text">{{ tracked ? '追蹤中' : '追蹤' }}</span>
        </button>
        <div class="owned-stepper" :class="{ has: count > 0 }" role="group" :aria-label="animal.name + ' 牧場隻數'">
          <span class="os-label"><Home :size="13" class="os-ic" /><span class="os-text">牧場</span></span>
          <button type="button" :disabled="count === 0" aria-label="減少一隻" @click="setOwned(animal.id, count - 1)"><Minus :size="13" /></button>
          <span class="os-num">{{ count }}</span>
          <button type="button" :disabled="full" aria-label="增加一隻" :title="full ? '牧場最多 20 隻' : ''" @click="setOwned(animal.id, count + 1)"><Plus :size="13" /></button>
        </div>
      </div>
    </div>
  </article>
</template>

<script lang="ts">
import { Component, Prop, Vue } from "vue-facing-decorator";
import { Clock3, MapPin, Star, Minus, Plus, Home } from "lucide-vue-next";
import { islandIcon, weatherIcon, weatherName, SizeNames, type Animal } from "@/model/island";
import { formatDuration, formatClock, formatEt, type SpawnWindow } from "@/model/eorzea";
import { isTracked, toggleTracked, ownedCount, setOwned, ownedTotal, PASTURE_MAX } from "@/model/animalPref";

@Component({
  components: { Clock3, MapPin, Star, Minus, Plus, Home },
  emits: ["map"],
})
export default class AnimalCard extends Vue {
  @Prop({ required: true })
  animal!: Animal;

  @Prop({ default: null })
  win!: SpawnWindow | null;

  @Prop({ default: 0 })
  now!: number;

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
.animal-card {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px;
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

.ac-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

/* 第一行：名稱、體型、右側倒數 */
.ac-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 6px;
  min-height: 24px;

  .badge {
    font-size: 11px;
    padding: 1px 6px;
  }
}

.ac-name {
  font-size: 16px;
  line-height: 1.25;
}

.ac-status {
  margin-left: auto;
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  font-variant-numeric: tabular-nums;

  b {
    font-size: 16px;
    font-weight: 800;
  }

  small {
    font-size: 12px;
    color: var(--text-3);
  }

  &.live b {
    color: var(--positive);
  }
}

/* 第二行：條件、座標、掉落物 */
.ac-cond {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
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

  .coord {
    cursor: pointer;

    &:hover {
      border-color: var(--accent);
      color: var(--accent-text);
    }
  }
}

.ac-spacer {
  flex: 1;
}

.ac-rewards {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 2px 10px;

  .reward {
    display: inline-flex;
    align-items: center;
    gap: 4px;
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

/* 第三行：追蹤、牧場數量 */
.ac-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.track-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 28px;
  padding: 0 10px;
  border-radius: 99px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text-2);
  font: 600 13px / 1 var(--font);
  cursor: pointer;

  &:hover {
    border-color: var(--warn-text);
  }

  &.on {
    background: var(--warn-bg);
    color: var(--warn-text);
    border-color: transparent;
  }
}

.owned-stepper {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 28px;
  padding: 0 3px 0 10px;
  border-radius: 99px;
  border: 1px solid var(--border);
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
    margin-right: 2px;
  }

  .os-ic {
    display: none;
  }

  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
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
    min-width: 16px;
    text-align: center;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
  }
}

@media (max-width: 600px) {
  .animal-card {
    padding: 10px;
    gap: 8px;

    .animal-icon {
      width: 34px;
      height: 34px;
    }
  }
  .ac-rewards {
    gap: 2px 6px;
  }
  .ac-head .ac-status {
    width: 100%;
    margin-left: 0;
  }
  .track-btn {
    width: 28px;
    padding: 0;
    justify-content: center;

    .tb-text {
      display: none;
    }
  }
  .owned-stepper {
    padding-left: 8px;

    .os-ic {
      display: inline;
    }
    .os-text {
      display: none;
    }
  }
  .ac-actions {
    gap: 4px;
  }
}
</style>
