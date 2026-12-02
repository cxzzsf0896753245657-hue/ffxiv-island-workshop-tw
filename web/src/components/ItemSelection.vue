<template>
  <div class="item-selection mji-wooden-plate">
    <div class="mji-title mji-text-brown">選擇產品
      <span v-if="filterOverride">({{ filterList[filter] }})</span>
    </div>
    <div class="item-body">
      <div class="item-body-left mji-info-box" v-if="!filterOverride">
        <div class="filter-item" :class="{ 'selected': index == filter }" v-for="(name, index) in filterList"
          :value="index" @click="setFilter(index)">{{ name }}</div>
      </div>
      <div class="item-body-right mji-info-box">
        <div class="recipe-item mji-step-box" v-for="(item, index) in filterItems" :value="index"
          @click="onItemClick(item.Id)">
          <icon class="item item-icon" :class="getIcon(item.Icon)" />
          <div class="item-name">
            <span>{{ trimName(item.Name) }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { CraftworkData } from "@/data/data";
import type { SolverProxy } from "@/model/solver";
import { Component, Prop, Vue } from "vue-facing-decorator";
@Component({})
export default class ItemSelection extends Vue {
  @Prop()
  solver!: SolverProxy;

  @Prop()
  filterOverride?: number;

  filterUser: number = 0;

  get filterList() {
    return ["所有配方", "4小時", "6小時", "8小時"].concat(this.themes);
  }

  setFilter(id: number) {
    this.filterUser = id;
  }

  get filter() {
    return this.filterOverride ?? this.filterUser;
  }

  get themes() {
    return this.solver.data.Themes.slice(1);
  }

  get items() {
    return this.solver.Recipes.filter(x => x.Time > 0);
  }

  get filterItems() {
    if (this.filter === 0)
      return this.items;
    if (this.filter < 4) {
      let time = (this.filter - 1) * 2 + 4;
      return this.items.filter(x => x.Time == time);
    } else {
      let theme = (this.filter - 4) + 1;
      return this.items.filter(x => x.Theme0 == theme || x.Theme1 == theme);
    }
  }

  getIcon(id: number) {
    return "item-" + id;
  }

  trimName(name: string) {
    return CraftworkData.DisplayName(name);
  }

  onItemClick(id: number) {
    this.$emit("on-select", id);
  }
}
</script>

<style lang="scss" scoped>
.item-selection {
  width: min(560px, calc(100vw - 32px));
  height: min(560px, 80vh);
  display: flex;
  flex-direction: column;
}

.item-body {
  display: flex;
  flex: 1;
  min-height: 0;
  gap: 10px;
  user-select: none;

  .item-body-left,
  .item-body-right {
    overflow-y: auto;
    max-height: 100%;
    padding: 4px;
  }

  .item-body-left {
    flex: 0 0 150px;
  }

  .item-body-right {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
}

.filter-item {
  padding: 8px 10px;
  border-radius: var(--radius-sm);
  cursor: pointer;
  font-size: var(--fs-sm);
  color: var(--text-2);
}

.filter-item:hover {
  background: var(--surface-3);
  color: var(--text);
}

.filter-item.selected {
  background: var(--accent-soft);
  color: var(--accent-soft-text);
  font-weight: 600;
}

.recipe-item {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 46px;
  padding: 2px;
  cursor: pointer;
  font-size: var(--fs-sm);

  icon.item {
    border-radius: 6px;
  }

  .item-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
}

.recipe-item:hover {
  border-color: var(--accent);
  background: var(--accent-soft);
}

@media (max-width: 567px) {
  .item-selection {
    width: 100%;
    height: 80vh;
  }
  .item-body .item-body-left {
    flex-basis: 108px;
  }
}
</style>
