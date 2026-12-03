<template>
  <div
    v-show="visible"
    class="page-scrollbar"
    :class="{ active: active || dragging, dragging }"
    @mousedown.self="onTrack"
  >
    <div
      class="ps-thumb"
      :style="{ height: thumbH + 'px', transform: 'translateY(' + thumbY + 'px)' }"
      @mousedown.prevent="onDown"
    />
  </div>
</template>

<script lang="ts">
import { Component, Vue } from "vue-facing-decorator";

const PAD = 4;
const MIN = 36;

@Component
export default class PageScrollbar extends Vue {
  visible = false;
  active = false;
  dragging = false;
  thumbH = 0;
  thumbY = 0;
  private startY = 0;
  private startScroll = 0;
  private timer = 0;
  private ro: ResizeObserver | null = null;

  mounted() {
    window.addEventListener("scroll", this.onScroll, { passive: true });
    window.addEventListener("resize", this.update);
    if (typeof ResizeObserver !== "undefined") {
      this.ro = new ResizeObserver(() => this.update());
      this.ro.observe(document.body);
    }
    this.update();
  }

  unmounted() {
    window.removeEventListener("scroll", this.onScroll);
    window.removeEventListener("resize", this.update);
    this.ro?.disconnect();
    this.offDrag();
  }

  get track() {
    return window.innerHeight - PAD * 2;
  }

  update() {
    const doc = document.documentElement;
    const view = window.innerHeight;
    const total = doc.scrollHeight;
    this.visible = total > view + 1;
    if (!this.visible) return;
    const track = this.track;
    this.thumbH = Math.max(MIN, (view / total) * track);
    const max = total - view;
    this.thumbY = max > 0 ? (window.scrollY / max) * (track - this.thumbH) : 0;
  }

  onScroll() {
    this.update();
    this.active = true;
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => (this.active = false), 900);
  }

  onDown(e: MouseEvent) {
    this.dragging = true;
    this.startY = e.clientY;
    this.startScroll = window.scrollY;
    window.addEventListener("mousemove", this.onMove);
    window.addEventListener("mouseup", this.offDrag);
  }

  onMove(e: MouseEvent) {
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    const room = this.track - this.thumbH;
    if (room <= 0) return;
    window.scrollTo(0, this.startScroll + ((e.clientY - this.startY) / room) * max);
  }

  offDrag() {
    this.dragging = false;
    window.removeEventListener("mousemove", this.onMove);
    window.removeEventListener("mouseup", this.offDrag);
  }

  onTrack(e: MouseEvent) {
    const y = e.clientY - PAD;
    const dir = y < this.thumbY ? -1 : y > this.thumbY + this.thumbH ? 1 : 0;
    if (dir) window.scrollBy({ top: dir * window.innerHeight * 0.85, behavior: "smooth" });
  }
}
</script>

<style lang="scss">
html {
  scrollbar-width: none;
}

html::-webkit-scrollbar {
  display: none;
}

.page-scrollbar {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  width: 14px;
  padding: 4px 3px;
  z-index: 900;
  opacity: 0.45;
  transition: opacity 0.2s, width 0.15s;

  &:hover,
  &.active {
    opacity: 1;
  }

  &:hover,
  &.dragging {
    .ps-thumb {
      width: 8px;
      background: var(--text-3);
    }
  }

  .ps-thumb {
    width: 6px;
    margin-left: auto;
    border-radius: 99px;
    background: var(--border-strong);
    cursor: grab;
    transition: width 0.15s, background 0.15s;
  }

  &.dragging .ps-thumb {
    cursor: grabbing;
  }
}

@media (hover: none) {
  .page-scrollbar {
    pointer-events: none;
    opacity: 0;

    &.active {
      opacity: 0.8;
    }
  }
}

@media print {
  .page-scrollbar {
    display: none;
  }
}
</style>
