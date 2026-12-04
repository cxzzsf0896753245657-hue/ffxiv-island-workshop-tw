<template>
  <span ref="wrap" class="info-tip">
    <button
      type="button"
      class="it-btn"
      :aria-expanded="open"
      :aria-label="label"
      :title="label"
      @click="toggle"
    >
      <Info :size="16" />
    </button>
    <span v-if="open" ref="pop" class="it-pop" role="note" :style="{ left: shift + 'px' }"><slot /></span>
  </span>
</template>

<script lang="ts">
import { Component, Prop, Vue } from "vue-facing-decorator";
import { Info } from "lucide-vue-next";

/** 說明文字收進 ⓘ 按鈕，點了才顯示；點外面或按 Esc 關閉 */
@Component({ components: { Info } })
export default class InfoTip extends Vue {
  @Prop({ default: "說明" })
  label!: string;

  open = false;
  shift = -8;

  /** 打開時把泡泡推回視窗內，避免手機上超出右邊 */
  toggle() {
    this.open = !this.open;
    if (!this.open) return;
    this.shift = -8;
    this.$nextTick(() => {
      const pop = this.$refs.pop as HTMLElement | undefined;
      if (!pop) return;
      const r = pop.getBoundingClientRect();
      const over = r.right - (window.innerWidth - 12);
      if (over > 0) this.shift = -8 - over;
      const r2 = r.left - over;
      if (r2 < 12) this.shift += 12 - r2;
    });
  }

  onDoc(e: Event) {
    const w = this.$refs.wrap as HTMLElement | undefined;
    if (this.open && w && !w.contains(e.target as Node)) this.open = false;
  }

  onKey(e: KeyboardEvent) {
    if (e.key === "Escape") this.open = false;
  }

  mounted() {
    document.addEventListener("click", this.onDoc);
    document.addEventListener("keydown", this.onKey);
  }

  unmounted() {
    document.removeEventListener("click", this.onDoc);
    document.removeEventListener("keydown", this.onKey);
  }
}
</script>

<style>
.info-tip {
  position: relative;
  display: inline-flex;
  vertical-align: middle;
}

.info-tip .it-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--text-3);
  cursor: pointer;
}

.info-tip .it-btn:hover,
.info-tip .it-btn[aria-expanded="true"] {
  background: var(--surface-2);
  color: var(--accent-text);
}

.info-tip .it-pop {
  position: absolute;
  top: calc(100% + 6px);
  z-index: 40;
  width: max-content;
  max-width: min(320px, 80vw);
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--surface);
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.18);
  color: var(--text-2);
  font-size: 13px;
  font-weight: 400;
  line-height: 1.6;
  white-space: normal;
}
</style>
