<template>
  <div class="favor-scan">
    <!-- 選圖 -->
    <div
      v-if="stage === 'idle' || stage === 'error'"
      class="scan-drop"
      :class="{ over: dragOver }"
      @dragover.prevent="dragOver = true"
      @dragleave="dragOver = false"
      @drop.prevent="onDrop"
    >
      <p class="drop-title"><ImageUp :size="20" />上傳「貓耳小員的請求」視窗截圖</p>
      <p class="muted">拖曳圖片到這裡，或按 <kbd>Ctrl</kbd> + <kbd>V</kbd> 貼上；截整個畫面也可以，圖片不會上傳。</p>
      <div class="drop-actions">
        <label class="btn btn-primary">
          <Upload :size="17" />選擇圖片
          <input type="file" accept="image/*" hidden @change="onFile">
        </label>
        <button v-if="canCapture" class="btn" type="button" @click="capture">
          <MonitorUp :size="17" />擷取遊戲畫面
        </button>
      </div>
      <p v-if="stage === 'error'" class="scan-error">
        <CircleAlert :size="16" />{{ error }}
      </p>
    </div>

    <!-- 辨識中 -->
    <div v-else-if="stage === 'busy'" class="scan-busy">
      <img v-if="preview" :src="preview" alt="截圖預覽" class="scan-preview">
      <div class="busy-text">
        <Loader :size="20" class="spin" />
        <span>{{ progressStage }}…</span>
      </div>
      <div class="progress-track"><div class="progress-fill" :style="{ width: Math.round(progress * 100) + '%' }" /></div>
    </div>

    <!-- 結果 -->
    <div v-else class="scan-result">
      <pre v-if="showRaw && result?.text" class="raw-pop" @click="showRaw = false">{{ result.text }}</pre>
      <!-- 跟「手動選擇」同一個版面：本週、下週左右並排 -->
      <div class="picked-cols" :class="{ two: twoWeeks }">
        <div v-for="(grp, gi) in shownGroups" :key="gi" class="picked">
          <div class="picked-head">
            <strong>{{ weekName(gi) }}</strong>
            <small v-if="twoWeeks && gi === 1" class="muted">選填</small>
            <span class="fw-count" :class="{ full: grp.every(s => s.id > 0) }">{{ grp.filter(s => s.id > 0).length }}/3</span>
          </div>
          <label
            v-for="(slot, i) in grp"
            :key="i"
            class="picked-row mji-step-box"
            :class="{ warn: slot.id > 0 && slot.score > 0 && slot.score < 0.85, empty: slot.id <= 0 }"
            :title="slot.id > 0 && slot.score > 0 && slot.score < 0.85 ? '辨識信心較低，請確認' : ''"
          >
            <icon v-if="slot.id > 0" class="item" :class="'item-' + recipes[slot.id].Icon" />
            <span v-else class="empty-icon-box"><CircleHelp :size="18" /></span>
            <select v-model.number="slot.id" :aria-label="weekName(gi) + '第 ' + (i + 1) + ' 樣產品'">
              <option :value="0" disabled>選擇 {{ slot.time }} 小時的產品</option>
              <option v-for="r in optionsFor(slot.time)" :key="r.Id" :value="r.Id">{{ name(r.Name) }}</option>
            </select>
            <span class="picked-hours">{{ slot.time }}h</span>
          </label>
        </div>
      </div>

    </div>

    <!-- 勾選項目放在按鈕上面，跟手動選擇同順序 -->
    <slot />

    <div class="mji-footer scan-footer">
      <span v-if="stage === 'done'" class="scan-meta">
        <img v-if="preview" :src="preview" alt="截圖預覽" class="scan-thumb">
        <span>辨識到 {{ result?.candidates.length ?? 0 }} 樣產品</span>
        <button v-if="result?.text" class="link-btn" type="button" @click="showRaw = !showRaw">原始文字</button>
        <button class="link-btn" type="button" @click="reset">重新上傳</button>
      </span>
      <template v-if="stage === 'done' && twoWeeks && bothReady">
        <button class="btn btn-ghost" type="button" @click="apply">只排本週</button>
        <button class="btn btn-primary" type="button" @click="applyBoth">
          <Sparkles :size="17" />依請求排兩週
        </button>
      </template>
      <button v-else class="btn btn-primary" type="button" :disabled="stage !== 'done' || !ready" @click="apply">
        <Sparkles :size="17" />依請求排班
      </button>
    </div>
  </div>
</template>

<script lang="ts">
import { Component, Prop, Vue } from "vue-facing-decorator";
import type { SolverProxy } from "@/model/solver";
import { CraftworkData, Region } from "@/data/data";
import { scanFavors, favorNum, type FavorScanResult } from "@/model/favorScan";
import { ImageUp, Upload, MonitorUp, Loader, Sparkles, CircleAlert, CircleHelp } from "lucide-vue-next";

interface Slot { id: number; time: number; score: number }

@Component({
  components: { ImageUp, Upload, MonitorUp, Loader, Sparkles, CircleAlert, CircleHelp },
  emits: ["apply", "apply-both"],
})
export default class FavorScan extends Vue {
  @Prop()
  solver!: SolverProxy;

  @Prop()
  active?: boolean;

  stage: "idle" | "busy" | "done" | "error" = "idle";
  showRaw = false;
  error = "";
  progress = 0;
  progressStage = "準備辨識";
  preview = "";
  dragOver = false;
  result: FavorScanResult | null = null;
  groupIndex = 0;
  /** 每一組（本週期／下週期）各自的三樣產品 */
  pickedGroups: Slot[][] = [];

  /** 有兩組時左右並排顯示 */
  get shownGroups(): Slot[][] {
    return this.twoWeeks ? this.pickedGroups.slice(0, 2) : [this.picked];
  }

  get picked(): Slot[] {
    return this.pickedGroups[this.groupIndex] ?? [];
  }

  /** 截圖裡同時有本週期和下週期 */
  get twoWeeks() {
    return (this.result?.groups.length ?? 0) > 1;
  }

  get bothReady() {
    return this.pickedGroups.length > 1 && this.pickedGroups.slice(0, 2).every(g => g.length === 3 && g.every(p => p.id > 0));
  }

  /** 欄位標題，跟手動選擇一樣用「本週／下週」 */
  weekName(i: number) {
    if (!this.twoWeeks) return "請求";
    if (this.result?.periods) return i === 0 ? "本週" : "下週";
    return i === 0 ? "本週（第一組）" : "下週（第二組）";
  }

  groupLabel(i: number) {
    if (this.result?.periods) return i === 0 ? "本週期" : "下週期";
    return i === 0 ? "第一組（通常是本週）" : "第二組（通常是下週）";
  }

  favorNum = favorNum;

  get recipes() {
    return this.solver.Recipes;
  }

  get canCapture() {
    return typeof navigator !== "undefined" && !!navigator.mediaDevices?.getDisplayMedia;
  }

  get ready() {
    return this.picked.length === 3 && this.picked.every(p => p.id > 0);
  }

  name(n: string) {
    return CraftworkData.DisplayName(n);
  }

  optionsFor(time: number) {
    return this.recipes.filter(r => r.Time === time && r.Name);
  }

  onPaste(e: ClipboardEvent) {
    if (!this.active || this.stage === "busy") return;
    const file = [...(e.clipboardData?.items ?? [])].find(i => i.type.startsWith("image/"))?.getAsFile();
    if (file) {
      e.preventDefault();
      this.run(file);
    }
  }

  onDrop(e: DragEvent) {
    this.dragOver = false;
    const file = [...(e.dataTransfer?.files ?? [])].find(f => f.type.startsWith("image/"));
    if (file) this.run(file);
  }

  onFile(e: Event) {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = "";
    if (file) this.run(file);
  }

  async capture() {
    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      const video = document.createElement("video");
      video.srcObject = stream;
      video.muted = true;
      await video.play();
      await new Promise(r => setTimeout(r, 300));
      const c = document.createElement("canvas");
      c.width = video.videoWidth;
      c.height = video.videoHeight;
      c.getContext("2d")!.drawImage(video, 0, 0);
      stream.getTracks().forEach(t => t.stop());
      stream = null;
      await this.run(c);
    } catch (e: any) {
      stream?.getTracks().forEach(t => t.stop());
      if (e?.name !== "NotAllowedError") {
        this.stage = "error";
        this.error = "無法擷取畫面：" + (e?.message ?? e);
      }
    }
  }

  async run(src: Blob | HTMLCanvasElement) {
    this.stage = "busy";
    this.progress = 0;
    this.progressStage = "讀取圖片";
    if (this.preview) URL.revokeObjectURL(this.preview);
    this.preview = src instanceof Blob ? URL.createObjectURL(src) : src.toDataURL("image/jpeg", 0.7);
    try {
      const english = this.solver.config.region === Region.Global;
      this.result = await scanFavors(src, this.recipes, english, (stage, ratio) => {
        this.progressStage = stage;
        this.progress = ratio;
      });
      if (this.result.candidates.length === 0) {
        this.stage = "error";
        this.error = "沒有在圖片中找到產品名稱。請確認截圖包含貓耳小員的請求視窗，文字清楚、沒有被遮住。";
        return;
      }
      this.pickedGroups = this.result.groups.map(g => [4, 6, 8].map(t => {
        const c = g.find(x => x.time === t);
        return { id: c?.id ?? 0, time: t, score: c?.score ?? 0 };
      }));
      this.groupIndex = 0;
      this.stage = "done";
    } catch (e: any) {
      console.error(e);
      this.stage = "error";
      this.error = "辨識失敗：" + (e?.message ?? e) + "。請檢查網路連線後再試一次。";
    }
  }

  selectGroup(i: number) {
    this.groupIndex = i;
  }

  apply() {
    if (!this.ready) return;
    this.$emit("apply", this.picked.map(p => p.id), this.groupIndex);
    this.reset();
  }

  /** 本週期、下週期兩組一起套用 */
  applyBoth() {
    if (!this.bothReady) return;
    this.$emit("apply-both", this.pickedGroups.slice(0, 2).map(g => g.map(p => p.id)));
    this.reset();
  }

  reset() {
    this.stage = "idle";
    this.result = null;
    this.pickedGroups = [];
    this.error = "";
    this.showRaw = false;
  }

  mounted() {
    window.addEventListener("paste", this.onPaste);
  }

  unmounted() {
    window.removeEventListener("paste", this.onPaste);
    if (this.preview) URL.revokeObjectURL(this.preview);
  }
}
</script>

<style lang="scss">
.favor-scan {
  width: min(680px, calc(100vw - 64px));
}

/* 截圖、手動兩種模式內容區同高，切換時視窗不跳 */
.favor-scan > .scan-drop,
.favor-scan > .scan-busy,
.favor-scan > .scan-result {
  height: var(--favor-body-h, 194px);
  box-sizing: border-box;
}

.scan-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}

.scan-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-right: auto;
  font-size: var(--fs-sm);
  color: var(--text-2);

  .scan-thumb { width: 44px; height: 30px; }
}

.link-btn {
  padding: 0;
  border: 0;
  background: none;
  color: var(--accent-text);
  font: inherit;
  cursor: pointer;

  &:hover { text-decoration: underline; }
}

.raw-pop {
  position: absolute;
  inset: 0;
  z-index: 2;
  margin: 0;
  overflow: auto;
  white-space: pre-wrap;
  padding: 10px;
  border-radius: var(--radius-sm);
  background: var(--surface-2);
  border: 1px solid var(--border);
  font-size: 12px;
  cursor: pointer;
}

.scan-drop {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 18px;
  border: 2px dashed var(--border-strong);
  border-radius: var(--radius);
  background: var(--surface-2);
  color: var(--text-2);
  transition: border-color var(--dur) var(--ease), background var(--dur) var(--ease);

  &.over {
    border-color: var(--accent);
    background: var(--accent-soft);
  }

  svg {
    color: var(--accent-text);
  }

  p {
    margin: 0;
  }

  .drop-title {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--text);
    font-weight: 700;
    font-size: 16px;
  }

  .drop-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px;
    margin: 6px 0 2px;
  }

  .tip {
    font-size: var(--fs-sm);
    max-width: 44ch;
  }
}

.scan-error {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin-top: 6px !important;
  padding: 8px 12px;
  border-radius: var(--radius-sm);
  background: var(--warn-bg);
  color: var(--warn-text) !important;
  font-size: var(--fs-sm);
  text-align: left;

  svg {
    flex: none;
    margin-top: 2px;
    color: inherit !important;
  }
}

.scan-busy {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 12px;

  .busy-text {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 600;

    svg {
      color: var(--accent);
    }
  }

  .progress-track {
    height: 8px;
    border-radius: 99px;
    background: var(--surface-3);
    overflow: hidden;
  }

  .progress-fill {
    height: 100%;
    border-radius: inherit;
    background: var(--accent);
    transition: width 200ms var(--ease);
  }
}

.scan-preview {
  width: 100%;
  max-height: 100px;
  object-fit: contain;
  border-radius: var(--radius-sm);
  background: var(--surface-3);
}

.scan-result {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 12px;

  .result-head {
    display: flex;
    align-items: center;
    gap: 12px;

    p {
      margin: 0;
    }
  }

  .result-title {
    font-weight: 700;
    font-size: 17px;
  }

  .group-switch {
    width: 100%;

    button {
      flex: 1;
    }
  }
}

.scan-thumb {
  flex: none;
  width: 96px;
  height: 64px;
  object-fit: cover;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
}

.picked-cols {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.picked-head {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-bottom: 2px;

  strong { font-size: 15px; }

  .fw-count {
    margin-left: auto;
    padding: 1px 7px;
    border-radius: 99px;
    background: var(--surface-2, rgba(127, 127, 127, .12));
    font-size: var(--fs-xs);
    font-weight: 700;
    color: var(--text-3);

    &.full {
      background: var(--accent-soft);
      color: var(--accent-text);
    }
  }
}

.picked {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

/* 跟手動選擇的產品列同規格：高 40、圖示 32、右邊時數 */
.picked-row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 40px;
  padding: 3px 10px 3px 3px;
  cursor: pointer;

  &:hover { border-color: var(--accent); }
  &.warn { border-color: var(--warn, #d9a23a); }
  &.empty { border-style: dashed; }

  icon.item {
    flex: none;
    width: 32px !important;
    height: 32px !important;
    background-size: cover !important;
    border-radius: 6px;
  }

  .empty-icon-box {
    display: grid;
    place-items: center;
    flex: none;
    width: 32px;
    height: 32px;
    border-radius: 6px;
    background: var(--surface-3, var(--surface-2));
    color: var(--text-3);
  }

  select {
    flex: 1;
    min-width: 0;
    height: 32px;
    padding: 0 4px;
    border: 0;
    background: transparent;
    color: var(--text);
    font: inherit;
    font-size: var(--fs-md);
    cursor: pointer;
    text-overflow: ellipsis;

    &:focus-visible { outline: 2px solid var(--accent); border-radius: 6px; }
  }

  .picked-hours {
    flex: none;
    font-size: var(--fs-sm);
    font-weight: 600;
    color: var(--text-3);
  }
}

@media (max-width: 767px) {
  .picked-cols { grid-template-columns: minmax(0, 1fr); }

  .favor-scan {
    width: 100%;
  }

  .favor-scan > .scan-result { height: auto; }
  .scan-footer { flex-wrap: wrap; }
}
</style>
