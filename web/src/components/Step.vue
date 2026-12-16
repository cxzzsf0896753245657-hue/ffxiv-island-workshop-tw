<template>
  <div
    class="step-item mji-step-box"
    @mouseenter="onMouseIn"
    @mouseleave="onMouseOut"
  >
    <div class="step-inner">
    <div class="item-img">
      <icon
        class="item"
        :class="iconPath"
      />
      <icon class="mji mji-nekomimi icon-sub" v-if="favor"/>
    </div>
    <div class="item-text">
      <div class="item-primary">
        <close
          v-if="removeable"
          class="item-remove"
          @close="onClose"
        />
        <span class="item-name">{{ name }}</span>
      </div>
      <div class="item-desc">
        <span class="step-value text">
          <icon class="blue-coin" />{{ value }}
        </span>
        <span class="step-time text">{{ time }}h</span>
        <span
          v-if="themes"
          class="step-theme text"
        >{{ themes }}</span>
        <span
          v-if="pattern"
          class="step-pattern text"
        >{{ patternName }}</span>
        <span
          v-if="pop !== undefined"
          class="step-pop"
        >
          <icon
            class="mji"
            :class="popularity"
          />
        </span>
        <MjiBox
          v-if="demand !== undefined"
          class="step-demand"
          :count="demandBox"
        />
      </div>
    </div>
  </div>
  </div>
</template>
  
<script lang="ts">
import { Component, Prop, Vue } from "vue-facing-decorator";
import { DemandUtils, PatternNames } from "@/model/data";
import "@/assets/items.css";
import Close from "./Close.vue";
import { CraftworkData, type CraftworkObject } from "@/data/data";
import MjiBox from "./MjiBox.vue";
import type { SolverProxy } from "@/model/solver";

@Component({
  components: {
    Close: Close,
    MjiBox: MjiBox
  },
  emits: ["remove"]
})
export default class Step extends Vue {
  @Prop()
  solver?: SolverProxy;

  @Prop()
  step!: CraftworkObject;

  @Prop()
  value!: number;

  @Prop()
  pop?: number;

  @Prop()
  demand?: number;

  @Prop()
  removeable?: boolean;

  @Prop()
  pattern?: number;

  @Prop()
  favor?: boolean;

  get name() {
    return CraftworkData.DisplayName(this.step.Name);
  }
  get time() {
    return this.step.Time;
  }
  /** 產品分類（最多兩種），例如「調味料、藥品」 */
  get themes(): string {
    const data = this.solver?.data;
    if (!data) return "";
    return [this.step.Theme0, this.step.Theme1]
      .filter(t => t > 0)
      .map(t => data.GetTheme(t))
      .filter(Boolean)
      .join("、");
  }
  get iconPath() {
    return "item-" + this.step.Icon;
  }
  get popularity(): string {
    if (this.pop === undefined) return "mji-popular-2"
    return "mji-popular-" + this.pop.toString()
  }
  get demandBox(): number {
    if (this.demand === undefined) return 2;
    return DemandUtils.GetDemand(this.demand);
  }
  get patternName(): string {
    if (this.pattern === undefined) return PatternNames[0];
    return PatternNames[this.pattern];
  }
  onClose() {
    this.$emit("remove");
  }

  onMouseIn(evt: MouseEvent) {
    if (this.solver)
      this.solver.event.onHoverEnter(this.step.Id, evt.clientX, evt.clientY);
  }
  onMouseOut() {
    if (this.solver)
      this.solver.event.onHoverExit(this.step.Id);
  }

  unmounted() {
    this.onMouseOut();
  }
}
</script>
  
<style lang="scss">
.step-item {
  container-type: inline-size;
  height: 54px;
  display: inline-flex !important;
  align-items: center;
  position: relative;
  gap: 6px;
  padding: 2px;
  overflow: hidden;
  transition: border-color var(--dur) var(--ease);

  .item-img {
    position: relative;
    flex: none;
    height: 40px;

    icon.item {
      border-radius: 6px;
    }

    .icon-sub {
      --scale: 0.5;
      left: -2px;
      bottom: -2px;
      position: absolute;
    }
  }

  .item-text {
    flex: 1;
    min-width: 0;
    padding-right: 4px;

    .item-primary {
      display: flex;
      align-items: center;
      gap: 2px;
      line-height: 1.35;

      .item-remove {
        order: 2;
        flex: none;
        width: 20px;
        height: 20px;
        margin-left: auto;
      }
    }

    .item-desc {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    /* 名稱一律完整顯示，太長就換行 */
    .item-name {
      display: block;
      min-width: 0;
      white-space: normal;
      overflow-wrap: anywhere;
      line-height: 1.3;
      font-size: 15px;
      font-weight: 700;
      color: var(--text);
    }

    .item-desc {
      color: var(--text-2);
      font-size: 13px;
      font-variant-numeric: tabular-nums;

      icon.mji,
      icon.blue-coin {
        --scale: 0.36;
      }


      span.text+span.text::before {
        content: "・";
      }
    }
  }
}

.step-item {
  height: auto !important;
  min-height: 54px;
}

.step-inner {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-width: 0;
}

@container (max-width: 118px) {
  .step-inner {
    flex-direction: column;
    justify-content: center;
    gap: 2px;
    padding: 2px 0;
  }
  .step-inner .item-img {
    height: 34px;

    icon.item {
      width: 34px;
      height: 34px;
      background-size: 34px 34px;
    }
  }
  .step-inner .item-text {
    display: block !important;
    width: 100%;
    padding: 0 2px;
    text-align: center;

    /* 窄格子只留製作時間 */
    .item-desc {
      display: block;
      font-size: 11px;
      line-height: 1.2;
      > :not(.step-time):not(.step-theme) { display: none !important; }
      .step-theme { display: block; white-space: normal; margin-left: 0 !important; }
    }

    .item-remove {
      position: absolute;
      top: 1px;
      right: 1px;
      width: 20px;
      height: 20px;
      background: var(--surface);
    }

    .item-primary {
      justify-content: center;
    }

    .item-name {
      font-size: 12px;
      font-weight: 600;
      line-height: 1.3;
    }
  }
}
</style>
