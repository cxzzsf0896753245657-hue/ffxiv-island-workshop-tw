<template>
  <article
    class="animal-card"
    :class="{ live: live, soon: soon, tracked: tracked, owned: count > 0 }"
  >
    <img class="animal-icon" :src="islandIcon(animal.icon)" alt="">
    <div class="animal-body">
      <div class="animal-name">
        <strong>{{ animal.name }}</strong>
        <span class="badge">{{ SizeNames[animal.size] }}</span>
        <span v-if="animal.rarity === 3" class="badge warn" title="遊戲資料的稀有度最高">稀有</span>
      </div>
      <div class="animal-cond">
        <span v-if="animal.spawn != null" class="cond"><Clock3 :size="15" />ET {{ etRange }}</span>
        <span v-if="animal.weather != null" class="cond"><img :src="weatherIcon(animal.weather)" alt="">{{ weatherName(animal.weather) }}</span>
        <span v-if="animal.spawn == null && animal.weather == null" class="cond">隨時出現</span>
        <button type="button" class="cond coord" title="在地圖上顯示" @click="$emit('map', animal)"><MapPin :size="15" />X {{ animal.x }} Y {{ animal.y }}</button>
      </div>
      <div class="animal-rewards">
        <span v-for="(r, i) in animal.rewards" :key="i" class="reward">
          <icon class="item" :class="'item-' + r.icon" />
          <span><small>{{ i === 0 ? '一般' : '稀有' }}</small>{{ r.name }}</span>
        </span>
      </div>
      <div class="animal-actions">
        <button
          type="button"
          class="track-btn"
          :class="{ on: tracked }"
          :aria-pressed="tracked"
          @click="toggleTracked(animal.id)"
        >
          <Star :size="16" :fill="tracked ? 'currentColor' : 'none'" />{{ tracked ? '追蹤中' : '追蹤' }}
        </button>
        <div class="owned-stepper" :class="{ has: count > 0 }" role="group" :aria-label="animal.name + ' 牧場隻數'">
          <span class="os-label">牧場</span>
          <button type="button" :disabled="count === 0" aria-label="減少一隻" @click="setOwned(animal.id, count - 1)"><Minus :size="15" /></button>
          <span class="os-num">{{ count }}</span>
          <button type="button" :disabled="full" aria-label="增加一隻" :title="full ? '牧場最多 20 隻' : ''" @click="setOwned(animal.id, count + 1)"><Plus :size="15" /></button>
          <span class="os-label">隻</span>
        </div>
      </div>
    </div>
    <div v-if="hasCondition" class="animal-status">
      <template v-if="win">
        <span v-if="live" class="status live">出現中</span>
        <span v-else class="status">{{ formatDuration(win.start - now) }}</span>
        <span class="muted status-sub">
          {{ live ? '剩 ' + formatDuration(win.end - now) : formatClock(win.start) + ' 出現' }}
        </span>
      </template>
      <span v-else class="muted">30 天內不會出現</span>
    </div>
  </article>
</template>

<script lang="ts">
import { Component, Prop, Vue } from "vue-facing-decorator";
import { Clock3, MapPin, Star, Minus, Plus } from "lucide-vue-next";
import { islandIcon, weatherIcon, weatherName, SizeNames, type Animal } from "@/model/island";
import { formatDuration, formatClock, formatEt, type SpawnWindow } from "@/model/eorzea";
import { isTracked, toggleTracked, ownedCount, setOwned, ownedTotal, PASTURE_MAX } from "@/model/animalPref";

@Component({
  components: { Clock3, MapPin, Star, Minus, Plus },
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

  &.tracked:not(.live):not(.soon) {
    border-color: color-mix(in srgb, var(--warn-text) 45%, var(--border));
  }

  .animal-icon {
    width: 48px;
    height: 48px;
    flex: none;
    border-radius: 10px;
  }
}

.animal-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.animal-name {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 8px;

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
  gap: 4px 14px;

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
      margin-right: 4px;
      color: var(--text-3);
      font-size: var(--fs-xs);
    }
  }
}

.animal-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 2px;
}

.track-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 30px;
  padding: 0 11px;
  border-radius: 99px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text-2);
  font: 600 var(--fs-sm) / 1 var(--font);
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
  gap: 4px;
  height: 30px;
  padding: 0 4px 0 10px;
  border-radius: 99px;
  border: 1px solid var(--border);
  font-size: var(--fs-sm);
  color: var(--text-2);

  &.has {
    border-color: var(--accent);
    background: var(--accent-soft);
    color: var(--accent-soft-text);
  }

  .os-label:last-child {
    margin-right: 6px;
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

@media (max-width: 767px) {
  .animal-card {
    flex-wrap: wrap;
  }
  .animal-status {
    width: 100%;
    flex-direction: row;
    justify-content: space-between;
    align-items: baseline;
    min-width: 0;
  }
}
</style>
