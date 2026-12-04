<template>
  <div class="site-links" :class="{ compact }">
    <a
      class="sl-btn"
      :href="reportHref"
      target="_blank"
      rel="noopener"
      title="回報問題或建議"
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
        <button type="button" class="sl-item sl-jko" :aria-expanded="showQr" @click="showQr = !showQr">
          <span class="sl-jko-ico" aria-hidden="true">街</span>街口支付<ChevronDown :size="15" class="sl-end sl-caret" />
        </button>
        <div v-if="showQr" class="sl-qr">
          <div class="sl-qr-t">街口支付</div>
          <img :src="qr" width="208" height="208" alt="街口支付 QR Code">
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { Component, Prop, Vue } from "vue-facing-decorator";
import { Megaphone, Fish, ChevronDown } from "lucide-vue-next";
import JkoQr from "@/assets/jkopay-qr.png";

export const ContactMail = "cxzzsf0896753245657@gmail.com";

@Component({
  components: { Megaphone, Fish, ChevronDown },
})
export default class SiteLinks extends Vue {
  @Prop({ default: false })
  compact!: boolean;

  open = false;
  showQr = false;
  qr = JkoQr;
  ganknow = "https://ganknow.com/cxz089675/tip";

  get reportHref() {
    const subject = encodeURIComponent("【無人島工坊】問題回報");
    const body = encodeURIComponent("發生的頁面：\n問題描述：\n\n（可以附上截圖）\n");
    return `mailto:${ContactMail}?subject=${subject}&body=${body}`;
  }

  toggle(force?: boolean) {
    this.open = force ?? !this.open;
    if (!this.open) this.showQr = false;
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

.sl-jko {
  &:hover,
  &[aria-expanded="true"] {
    border-color: #c8102e;
    color: inherit;
  }

  &[aria-expanded="true"] .sl-caret {
    transform: rotate(180deg);
  }
}

.sl-jko-ico {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border-radius: 4px;
  background: #c8102e;
  color: #fff;
  font-size: 11px;
  font-weight: 800;
}

.sl-qr {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 10px 10px 12px;
  border-radius: 10px;
  background: #fff;

  img {
    display: block;
    width: 208px;
    height: 208px;
    image-rendering: pixelated;
  }
}

.sl-qr-t {
  font-size: 15px;
  font-weight: 800;
  color: #c8102e;
  letter-spacing: 1px;
}
</style>
