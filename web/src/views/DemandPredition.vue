<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h1>需求與趨勢</h1>
        <p class="subtitle">每樣產品這週的需求變化。排班會依這些趨勢計算收益。</p>
      </div>
    </div>
    <Pattern
      class="demand-pattern"
      :solver="solver"
      :input-share-code="shareCode"
      @view-predict="changeVisible = true"
    />
    <popup
      v-if="changeVisible"
      @close="changeVisible = false"
    >
      <demand-change
        :solver="solver"
        :input-data="packetData"
        class="demand-view"
        @on-apply="onApply"
      />
    </popup>
  </div>
</template>
<script lang="ts">
import DemandChange from "@/components/DemandChange.vue";
import DemandPattern from "@/components/DemandPattern.vue";
import Dialog from "@/components/Dialog.vue";
import type { SolverProxy } from "@/model/solver";
import { Component, Vue, Prop, Watch } from "vue-facing-decorator";
@Component({
  components: {
    DemandChange: DemandChange,
    Popup: Dialog,
    Pattern: DemandPattern
  }
})
export default class PreditionView extends Vue {
  @Prop()
  solver!: SolverProxy;

  changeVisible = false;

  get shareCode() {
    return this.$route.params['share'];
  }

  get packetData() {
    return this.$route.params['data'];
  }

  @Watch("packetData")
  onPacketDataChange(val: string) {
    if (val)
      this.changeVisible = true;
  }

  onApply() {
    this.changeVisible = false;
  }

  mounted() {
    this.onPacketDataChange(this.packetData as string);
  }
}
</script>
<style>
.demand-view {
  width: min(1100px, calc(100vw - 48px));
  height: 85vh;
}
@media (max-width: 767px) {
  .demand-view {
    width: 100%;
  }
}
</style>
