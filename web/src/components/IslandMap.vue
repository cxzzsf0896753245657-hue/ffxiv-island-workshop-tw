<template>
  <div class="island-map" :class="{ dim: dimBase }">
    <img :src="mapImage" alt="無人島地圖" class="island-map-img" draggable="false">
    <div
      v-for="(a, i) in areas"
      :key="'a' + i"
      class="im-area"
      :class="{ focus: a.focus === true, faded: a.focus === false }"
      :style="areaStyle(a)"
      :title="'X ' + a.x + '  Y ' + a.y"
    />
    <div
      v-for="(p, i) in pins"
      :key="'p' + i"
      class="im-pin"
      :class="[p.kind ?? 'default', { active: p.active }]"
      :style="pinStyle(p)"
      :title="p.label + '（X ' + p.x + '  Y ' + p.y + '）'"
      @click="$emit('pin-click', p)"
    >
      <img v-if="p.icon" :src="p.icon" alt="">
      <span v-else class="dot" />
      <span v-if="p.showLabel" class="im-label">{{ p.label }}</span>
    </div>
  </div>
</template>

<script lang="ts">
import { Component, Prop, Vue } from "vue-facing-decorator";
import { MapImage, coordToPercent, AREA_DIAMETER } from "@/model/island";

export interface MapPin {
  x: number;
  y: number;
  label: string;
  icon?: string;
  kind?: string;
  active?: boolean;
  showLabel?: boolean;
  id?: number;
}

@Component({
  emits: ["pin-click"],
})
export default class IslandMap extends Vue {
  @Prop({ default: () => [] })
  areas!: { x: number; y: number; focus?: boolean }[];

  @Prop({ default: () => [] })
  pins!: MapPin[];

  @Prop({ default: false })
  dimBase!: boolean;

  mapImage = MapImage;

  areaStyle(a: { x: number; y: number }) {
    const p = coordToPercent(a.x, a.y);
    return {
      left: p.left + "%",
      top: p.top + "%",
      width: AREA_DIAMETER + "%",
    };
  }

  pinStyle(p: MapPin) {
    const c = coordToPercent(p.x, p.y);
    return { left: c.left + "%", top: c.top + "%" };
  }
}
</script>

<style lang="scss">
.island-map {
  position: relative;
  width: 100%;
  aspect-ratio: 1 / 1;
  border-radius: var(--radius);
  overflow: hidden;
  background: #d8cba0;
  user-select: none;
  container-type: inline-size;

  &.dim .island-map-img {
    filter: saturate(0.75) brightness(0.97);
  }
}

.island-map-img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.im-area {
  position: absolute;
  aspect-ratio: 1 / 1;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  background: color-mix(in srgb, #12855a 45%, transparent);
  border: 2px dashed color-mix(in srgb, #0b5e3e 90%, transparent);
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.35) inset;
  animation: im-pop 260ms var(--ease) both;
}

.im-area.focus {
  background: color-mix(in srgb, #e07a1f 45%, transparent);
  border: 3px solid #b85a0c;
  z-index: 1;
}

.im-area.faded {
  background: color-mix(in srgb, #12855a 18%, transparent);
  border-color: color-mix(in srgb, #0b5e3e 45%, transparent);
}

@keyframes im-pop {
  from { opacity: 0; transform: translate(-50%, -50%) scale(0.6); }
  to { opacity: 1; transform: translate(-50%, -50%) scale(1); }
}

.im-pin {
  position: absolute;
  transform: translate(-50%, -50%);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;

  img {
    width: clamp(20px, 4.6cqw, 32px);
    height: clamp(20px, 4.6cqw, 32px);
    border-radius: 50%;
    border: 2px solid #fff;
    background: #fff;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);
  }

  .dot {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: #e05a2b;
    border: 2px solid #fff;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.4);
  }

  &.cave .dot {
    background: #6b4bd6;
    width: 16px;
    height: 16px;
  }

  &.active {
    z-index: 3;

    img {
      width: clamp(28px, 6cqw, 42px);
      height: clamp(28px, 6cqw, 42px);
      border-color: var(--accent);
      box-shadow: 0 0 0 4px color-mix(in srgb, var(--accent) 40%, transparent), 0 2px 8px rgba(0, 0, 0, 0.4);
    }
  }

  &.faded {
    opacity: 0.55;
  }

  .im-label {
    position: absolute;
    left: 50%;
    top: calc(100% + 2px);
    transform: translateX(-50%);
    white-space: nowrap;
    padding: 1px 6px;
    border-radius: 6px;
    background: rgba(30, 24, 12, 0.78);
    color: #fff;
    font-size: 12px;
    font-weight: 600;
  }
}

</style>
