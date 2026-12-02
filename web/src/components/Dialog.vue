<template>
  <div class="dialog" role="dialog" aria-modal="true">
    <div
      class="dialog-background"
      @click="close"
    />
    <div class="dialog-content">
      <div class="dialog-panel" :class="{ 'is-bare': noClose }">
        <close
          v-if="!noClose"
          class="dialog-close"
          @close="close"
        />
        <slot />
      </div>
    </div>
  </div>
</template>
<script lang="ts">
import { Component, Prop, Vue } from "vue-facing-decorator";
import Close from "@/components/Close.vue";
@Component({
  components: {
    Close: Close
  },
  emits: [ "close" ]
})
export default class Dialog extends Vue {
  @Prop()
  noClose?: boolean;

  close() {
    this.$emit("close");
  }

  onKey(e: KeyboardEvent) {
    // v-show 隱藏時不處理
    if (e.key === "Escape" && !this.noClose && (this.$el as HTMLElement).offsetParent !== null) {
      this.close();
    }
  }

  mounted() {
    window.addEventListener("keydown", this.onKey);
  }

  unmounted() {
    window.removeEventListener("keydown", this.onKey);
  }
}
</script>
<style lang="scss">
.dialog {
  z-index: 99;
  position: fixed;
  inset: 0;
}

.dialog-background {
  position: absolute;
  inset: 0;
  background: var(--overlay);
  animation: dialog-fade 160ms var(--ease);
}

.dialog-content {
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
  padding: 24px;
  pointer-events: none;
}

.dialog-panel {
  position: relative;
  pointer-events: auto;
  max-width: 100%;
  max-height: calc(100vh - 48px);
  overflow: auto;
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  animation: dialog-in 200ms var(--ease);

  > .mji-wooden-plate,
  > .card {
    box-shadow: none;
    border: 1px solid var(--border);
  }

  &.is-bare {
    box-shadow: none;
    overflow: visible;
  }
}

.dialog-panel > * > .mji-title:first-child,
.dialog-panel > * > * > .mji-title:first-child,
.dialog-panel > * > legend.mji-title:first-child {
  padding-right: 40px;
}

.dialog-close {
  position: absolute !important;
  right: 12px;
  top: 12px;
  z-index: 2;
}

@keyframes dialog-fade {
  from { opacity: 0; }
}
@keyframes dialog-in {
  from { opacity: 0; transform: translateY(8px) scale(0.98); }
}

@media (max-width: 767px) {
  .dialog-content {
    align-items: flex-end;
    padding: 0;
  }
  .dialog-panel {
    width: 100%;
    max-width: 100%;
    max-height: 92vh;
    border-radius: var(--radius-lg) var(--radius-lg) 0 0;

    > .mji-wooden-plate,
    > .card {
      border-radius: var(--radius-lg) var(--radius-lg) 0 0;
      border-bottom: 0;
      padding: 18px 16px calc(18px + env(safe-area-inset-bottom));
    }

    &.is-bare {
      width: auto;
      margin: auto;
      align-self: center;
      border-radius: var(--radius-lg);
    }
  }
  .dialog-content:has(.is-bare) {
    align-items: center;
  }
}
</style>
