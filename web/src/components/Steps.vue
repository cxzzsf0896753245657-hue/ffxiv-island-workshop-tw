<template>
  <div class="steps">
    <step
      v-for="(val, index) in steps"
      :key="index"
      :solver="solver"
      :class="getClassName(val)"
      :step="getStep(val)"
      :value="values[index]"
      :demand="getDemand(index)"
      :pattern="getPattern(val)"
      :pop="getPopularity(index)"
      :favor="isFavor(index)"
      :removeable="removeable"
      @remove="onRemove(index)"
    />
  </div>
</template>

<script lang="ts">
import { Component, Prop, Vue } from "vue-facing-decorator";
import Step from "./Step.vue";
import type { CraftworkObject } from "@/data/data";
import type { SolverProxy } from "@/model/solver";

@Component({
  components: {
    Step: Step
  },
  emits: ["remove"]
})
export default class Steps extends Vue {
  @Prop()
  solver!: SolverProxy;

  @Prop()
  steps!: number[];

  @Prop()
  values!: number[];

  @Prop()
  demands?: number[];

  @Prop()
  patterns?: number[];

  @Prop()
  pops?: number[]

  @Prop()
  removeable?: boolean;

  @Prop()
  favors?: number[];

  getStep(id: number): CraftworkObject {
    return this.solver.data.GetRecipe(id);
  }

  getClassName(id: number) {
    return "step-" + this.getStep(id).Time;
  }

  getDemand(index: number) {
    if (!this.demands || this.demands.length <= index) return undefined;
    return this.demands[index];
  }

  getPattern(id: number) {
    if (!this.patterns || this.patterns.length <= id) return undefined;
    return this.patterns[id];
  }

  getPopularity(index: number) {
    if (!this.pops || this.pops.length <= index) return undefined;
    return this.pops[index];
  }

  onRemove(index: number) {
    this.$emit("remove", index);
  }

  isFavor(index: number) {
    if (!this.favors) return false;
    return this.favors.find(x => x == this.steps[index]) !== undefined;
  }
}
</script>

<style lang="scss">
.steps {
  display: flex;
  flex-flow: nowrap !important;
  flex: 1;
  gap: 4px;
  min-width: 0;
}

.step-4 {
  width: calc(100% / 6 - 3px);
}

.step-6 {
  width: calc(100% / 4 - 3px);
}

.step-8 {
  width: calc(100% / 3 - 3px);
}

[step-style=monospace] {
  .step-6,
  .step-8 {
    width: calc(100% / 6 - 3px);
  }
}

@media (max-width: 767px) {
  .steps .step-item {
    flex: 1 1 0;
    width: auto;
    min-width: 0;
    min-height: 60px;
    padding: 1px;
  }
  .steps .step-6 { flex-grow: 1.5; }
  .steps .step-8 { flex-grow: 2; }
}
</style>
