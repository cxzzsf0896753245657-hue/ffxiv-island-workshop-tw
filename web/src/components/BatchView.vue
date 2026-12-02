<template>
  <div
    v-if="batch"
    class="batch"
  >
    <slot />
    <div class="batch-value">
      <span class="bench-value">
        <icon class="blue-coin" />{{ batch.value }}
      </span>
      <span class="bench-cost mji-text-small">
        (-{{ batch.cost }}<span v-if="deltaVal">, {{ deltaVal > 0 ? "+" : "" }}{{ deltaVal }}</span>)
      </span>
    </div>
    <steps
      :solver="solver"
      :steps="batch.steps"
      :values="batch.stepValues"
      :removeable="removeable"
      :demands="demands"
      :patterns="patterns"
      :pops="pops"
      :favors="favors"
      @remove="onRemove"
    />
  </div>
</template>

<script lang="ts">
import type { BatchValues, SolverProxy } from "@/model/solver";
import { Component, Prop, Vue } from "vue-facing-decorator";
import Steps from "./Steps.vue";

@Component({
  components: {
    Steps: Steps
  },
  emits: ["remove"]
})
export default class BatchView extends Vue {
  @Prop()
  solver!: SolverProxy;

  @Prop()
  batch!: BatchValues;

  @Prop()
  deltaVal?: number;

  @Prop()
  removeable?: boolean;

  @Prop()
  demands?: number[];

  @Prop()
  patterns?: number[];

  @Prop()
  pops?: number[];

  @Prop()
  favors?: number[];

  onRemove(index: number) {
    this.$emit("remove", index);
  }
}
</script>

<style lang="scss">
.batch {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.batch-value {
  flex: none;
  width: 72px;
  text-align: left;
  font-size: var(--fs-sm);
}

.bench-value,
.bench-cost {
  display: block;
  font-variant-numeric: tabular-nums;
}

.bench-cost {
  color: var(--text-3);
  font-size: 12px;
}

.batch-worker-num {
  flex: none;
  width: 28px;
  text-align: center;
  color: var(--text-2);
  font-size: var(--fs-sm);
  font-weight: 600;
}

@media (max-width: 567px) {
  .batch-value {
    width: 54px;
  }
}
</style>
