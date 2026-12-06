<template>
  <div class="dd-root">
    <Transition name="dd-fade">
      <div v-if="open" class="dd-backdrop" @click="$emit('close')" />
    </Transition>
    <aside class="dd-drawer" :class="{ open }" :aria-hidden="!open" aria-label="開發日記">
      <div class="dd-head">
        <div>
          <h2><NotebookPen :size="18" />開發日記</h2>
          <p>版本更新紀錄</p>
        </div>
        <button type="button" class="dd-close" aria-label="關閉" @click="$emit('close')"><X :size="16" /></button>
      </div>
      <section v-for="e in entries" :key="e.version" class="dd-entry">
        <div class="dd-title">
          <CalendarDays :size="16" />
          <span>{{ e.date }}</span>
          <span class="dd-ver">{{ e.version }}</span>
        </div>
        <ul>
          <li v-for="(it, i) in e.items" :key="i">{{ it }}</li>
        </ul>
      </section>
    </aside>
  </div>
</template>

<script lang="ts">
import { Component, Prop, Vue } from "vue-facing-decorator";
import { NotebookPen, CalendarDays, X } from "lucide-vue-next";
import { DevDiary } from "@/model/devDiary";

/** 開發日記：從左側選單旁滑出的面板 */
@Component({
  components: { NotebookPen, CalendarDays, X },
  emits: ["close"],
})
export default class DevDiaryPanel extends Vue {
  @Prop({ default: false })
  open!: boolean;

  entries = DevDiary;

  onKey(e: KeyboardEvent) {
    if (e.key === "Escape" && this.open) this.$emit("close");
  }

  mounted() {
    window.addEventListener("keydown", this.onKey);
  }

  unmounted() {
    window.removeEventListener("keydown", this.onKey);
  }
}
</script>

<style lang="scss" scoped>
.dd-backdrop {
  position: fixed;
  inset: 0;
  z-index: 36;
  background: rgba(0, 0, 0, 0.3);
}

.dd-drawer {
  position: fixed;
  top: 0;
  bottom: 0;
  left: var(--sidebar-w);
  z-index: 38; /* 在左側選單（40）下面，從選單後方滑出 */
  width: min(440px, calc(100vw - var(--sidebar-w) - 20px));
  overflow-y: auto;
  padding: 0 20px 24px;
  background: var(--bg, var(--surface));
  border-right: 1px solid var(--border);
  box-shadow: 10px 0 32px rgba(0, 0, 0, 0.25);
  transform: translateX(-105%);
  visibility: hidden;
  /* 跟潛水艇網站一樣：關 350ms、開 400ms，緩出曲線 */
  transition: transform 350ms cubic-bezier(0.22, 1, 0.36, 1), visibility 350ms;

  &.open {
    transform: none;
    visibility: visible;
    transition-duration: 400ms;
  }
}

.dd-head {
  position: sticky;
  top: 0;
  z-index: 2;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin: 0 -20px 16px;
  padding: 18px 20px 14px;
  background: inherit;
  border-bottom: 1px solid var(--border);

  h2 {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    font-size: 17px;
    font-weight: 800;

    svg { color: var(--accent-text); }
  }

  p {
    margin: 3px 0 0;
    font-size: var(--fs-sm);
    color: var(--text-3);
  }
}

.dd-close {
  display: grid;
  place-items: center;
  flex: none;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: transparent;
  color: var(--text);
  cursor: pointer;

  &:hover { background: var(--accent-soft); }
}

.dd-entry + .dd-entry {
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px dashed var(--border);
}

.dd-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
  color: var(--accent-text);

  .dd-ver {
    padding: 1px 8px;
    border-radius: 99px;
    background: var(--accent-soft);
    font-size: var(--fs-sm);
  }
}

ul {
  margin: 8px 0 0;
  padding-left: 1.3em;
  color: var(--text-2);
  line-height: 1.7;
  font-size: var(--fs-md);
}

.dd-fade-enter-active { transition: opacity 400ms cubic-bezier(0.22, 1, 0.36, 1); }
.dd-fade-leave-active { transition: opacity 350ms cubic-bezier(0.22, 1, 0.36, 1); }
.dd-fade-enter-from,
.dd-fade-leave-to { opacity: 0; }

/* 手機：沒有左側選單，從畫面左邊滑出 */
@media (max-width: 767px) {
  .dd-backdrop { z-index: 60; }
  .dd-drawer {
    z-index: 61;
    left: 0;
    width: min(420px, 92vw);
  }
}
</style>
