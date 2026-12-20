<template>
  <div class="site-links" :class="{ compact }">
    <a
      class="sl-btn"
      :href="reportHref"
      target="_blank"
      rel="noopener"
      title="到巴哈姆特文章留言回報問題或建議"
      aria-label="回報問題或建議"
    >
      <Megaphone :size="compact ? 20 : 15" /><span v-if="!compact">回報</span>
    </a>
    <div ref="wrap" class="sl-sponsor">
      <button
        type="button"
        class="sl-btn"
        :aria-expanded="open"
        aria-haspopup="dialog"
        title="贊助貓罐頭"
        aria-label="贊助貓罐頭"
        @click="toggle()"
      >
        <Fish :size="compact ? 20 : 15" /><span v-if="!compact">贊助貓罐頭</span>
      </button>
      <div v-if="open" class="sl-pop" role="dialog" aria-label="贊助貓罐頭">
        <a class="sl-item" :href="ganknow" target="_blank" rel="noopener">
          <Fish :size="16" />用 Ganknow 贊助<span class="sl-end" aria-hidden="true">↗</span>
        </a>
        <a class="sl-item" :href="portaly" target="_blank" rel="noopener">
          <Link :size="16" />用 Portaly 傳送門贊助<span class="sl-end" aria-hidden="true">↗</span>
        </a>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { Component, Prop, Vue } from "vue-facing-decorator";
import { Megaphone, Fish, Link } from "lucide-vue-next";

export const ContactMail = "cxzzsf0896753245657@gmail.com";

@Component({
  components: { Megaphone, Fish, Link },
})
export default class SiteLinks extends Vue {
  @Prop({ default: false })
  compact!: boolean;

  open = false;
  ganknow = "https://ganknow.com/cxz089675/tip";
  portaly = "https://portaly.cc/cxz089675";

  get reportHref() {
    return "https://forum.gamer.com.tw/C.php?bsn=17608&snA=31907&tnum=1";
  }

  toggle(force?: boolean) {
    this.open = force ?? !this.open;
  }

  onDoc(e: Event) {
    if (!this.open) return;
    const wrap = this.$refs.wrap as HTMLElement | undefined;
    if (wrap && !wrap.contains(e.target as Node)) this.toggle(false);
  }

  onKey(e: KeyboardEvent) {
    if (e.key === "Escape") this.toggle(false);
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

<style lang="scss">
.site-links {
  display: flex;
  align-items: center;
  gap: 8px;
}

.sl-sponsor {
  position: relative;
}

.sl-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 13px;
  border: 1px solid var(--border);
  border-radius: 99px;
  background: var(--surface);
  color: var(--text-2);
  font: 600 13px / 1 var(--font);
  text-decoration: none;
  cursor: pointer;
  transition: border-color var(--dur) var(--ease), color var(--dur) var(--ease);

  &:hover,
  &[aria-expanded="true"] {
    border-color: #f0954a;
    color: #e07a1f;
  }
}

.site-links.compact {
  gap: 2px;

  .sl-btn {
    width: 40px;
    height: 40px;
    padding: 0;
    justify-content: center;
    border: 0;
    background: transparent;
    color: var(--text-2);
  }
}

.sl-pop {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  z-index: 60;
  width: 252px;
  padding: 12px;
  border-radius: 14px;
  background: var(--surface);
  border: 1px solid var(--border);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.22);
  display: flex;
  flex-direction: column;
  gap: 8px;
  animation: sl-in 0.16s var(--ease);
  transform-origin: top right;
}

@keyframes sl-in {
  from { opacity: 0; transform: translateY(-4px) scale(0.97); }
  to { opacity: 1; transform: none; }
}

.sl-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 40px;
  padding: 0 12px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: transparent;
  color: var(--text);
  font: 700 14px / 1 var(--font);
  text-decoration: none;
  text-align: left;
  cursor: pointer;

  &:hover {
    border-color: #f0954a;
    color: #e07a1f;
  }

  .sl-end {
    margin-left: auto;
    opacity: 0.6;
  }
}

.sl-pending {
  cursor: default;
  color: var(--text-3);
  border-style: dashed;

  &:hover {
    border-color: var(--border);
    color: var(--text-3);
  }
}
</style>
