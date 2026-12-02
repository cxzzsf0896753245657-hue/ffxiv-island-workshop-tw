<template>
  <div>
    <div
      v-for="(value, key) in ingredients"
      :key="key"
      class="ingridient"
      :class="getCategory(value[0])"
    >
      <span class="ingridient-name">{{ getName(value[0]) }}</span><span class="ingridient-count"><span class="cross">&times;</span>{{ value[1] * factor }}</span>
    </div>
  </div>
</template>
<script lang="ts">
import { CraftworkData } from "@/data/data";
import type { SolverProxy } from "@/model/solver";
import { Component, Vue, Prop } from "vue-facing-decorator";

@Component({})
export default class ingredients extends Vue {
  @Prop()
  solver!: SolverProxy;

  @Prop()
  steps!: number[];

  @Prop()
  workers?: number;

  get factor() {
    return this.workers ?? 1;
  }

  get ingredients() {
    let stMap = new Map<number, number>();
    for (let i = 0; i < this.steps.length; i++) {
      let id = this.steps[i];
      stMap.set(id, (stMap.get(id) ?? 0) + 1);
    }

    let resMap = new Map<number, number>();    
    stMap.forEach((value, key) => {
      let recipe = this.solver.Recipes[key];
      recipe.Ingredients.forEach(ing => {
        if (ing.Count === 0)
          return;

        let id = ing.Id;
        let cnt = ing.Count * value;
        resMap.set(id, (resMap.get(id) ?? 0) + cnt);
      });
    });
    
    return [...resMap.entries()].sort((a, b) => {
      let delta = this.solver.data.GetItem(b[0]).Category - this.solver.data.GetItem(a[0]).Category;
      return delta ? delta : a[0] - b[0];
    });
  }

  getName(id: number) {
    return CraftworkData.DisplayName(this.solver.data.GetItem(id).Name);
  }
  getIconPath(id: number) {
    return "item-" + this.solver.data.GetItem(id).Icon;
  }
  getCategory(id: number) {
    return "category-" + this.solver.data.GetItem(id).Category;
  }
}
</script>

<style lang="scss" scoped>
.ingridient {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 28px;
  padding: 2px 2px;
  font-size: var(--fs-sm);
  border-bottom: 1px solid var(--border);

  &:last-child {
    border-bottom: 0;
  }

  &::before {
    content: "";
    flex: none;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--border-strong);
  }

  .ingridient-name {
    flex: 1;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .ingridient-count {
    flex: none;
    font-variant-numeric: tabular-nums;
    color: var(--text-2);
    .cross {
      font-size: 12px;
      margin-right: 1px;
    }
  }
  &.category-2::before {
    background: #3a9be0;
  }
  &.category-4::before {
    background: #3fae5a;
  }
  &.category-5::before {
    background: #e19a2c;
  }
}
</style>
