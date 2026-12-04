<template>
  <popup @close="$emit('close')">
    <div class="card onboarding">
      <div class="ob-head">
        <span class="ob-icon"><Sparkles :size="22" /></span>
        <div>
          <h2>歡迎使用無人島工坊求解器</h2>
          <p class="muted">FFXIV 無人島開拓的輔助工具：自動排出開拓工坊這週收益最高的排班，也整理了動物時鐘、採集地圖和開拓攻略。</p>
        </div>
      </div>

      <ol class="ob-steps">
        <li>
          <span class="ob-num">1</span>
          <div class="ob-body">
            <h3>確認你的工坊</h3>
            <p class="muted">這些數值會影響可做的產品與售價，之後也能在「設定」修改。</p>
            <div class="ob-fields">
              <label>
                <span>開拓等級</span>
                <input v-model.number="level" type="number" min="1" max="20" inputmode="numeric">
              </label>
              <label>
                <span>工坊等級</span>
                <input v-model.number="craftLevel" type="number" min="1" max="5" inputmode="numeric">
              </label>
              <label>
                <span>工坊數量</span>
                <input v-model.number="workers" type="number" min="1" max="4" inputmode="numeric">
              </label>
            </div>
          </div>
        </li>
        <li>
          <span class="ob-num">2</span>
          <div class="ob-body">
            <h3>本週需求趨勢已自動套用</h3>
            <p class="muted">
              目前是無人島第 {{ solver.week + 1 }} 週。每週二 16:00（台北時間）重置後會自動換成新一週的趨勢，不用再手動匯入。
            </p>
          </div>
        </li>
        <li>
          <span class="ob-num">3</span>
          <div class="ob-body">
            <h3>按下面的按鈕，馬上排好這週</h3>
            <p class="muted">幾秒內就會算好整週。排好後點任何一天都能手動調整，之後在排班表頁按「一鍵排班」可以重新排。</p>
          </div>
        </li>
      </ol>

      <p class="ob-more muted">
        第一次玩無人島？
        <RouterLink to="/help" @click="$emit('close')">使用說明</RouterLink>
        依新手、進階、開拓輔助三個階段，一步步介紹每個功能。
      </p>

      <div class="ob-foot">
        <button class="btn btn-ghost" type="button" @click="$emit('close')">之後再說</button>
        <button class="btn btn-primary btn-lg" type="button" @click="start">
          幫我排好這週
          <ArrowRight :size="18" />
        </button>
      </div>
    </div>
  </popup>
</template>

<script lang="ts">
import { Component, Prop, Vue } from "vue-facing-decorator";
import type { SolverProxy } from "@/model/solver";
import Dialog from "./Dialog.vue";
import { Sparkles, ArrowRight } from "lucide-vue-next";

@Component({
  components: { Popup: Dialog, Sparkles, ArrowRight },
  emits: ["close"],
})
export default class Onboarding extends Vue {
  @Prop()
  solver!: SolverProxy;

  clamp(v: number, lo: number, hi: number) {
    if (!Number.isFinite(v)) return lo;
    return Math.min(hi, Math.max(lo, Math.round(v)));
  }

  get level() { return this.solver.config.level; }
  set level(v: number) { this.solver.config.level = this.clamp(v, 1, 20); }

  get craftLevel() { return this.solver.config.craftLevel + 1; }
  set craftLevel(v: number) { this.solver.config.craftLevel = this.clamp(v, 1, 5) - 1; }

  get workers() { return this.solver.config.workers; }
  set workers(v: number) { this.solver.config.workers = this.clamp(v, 1, 4); }

  start() {
    this.$emit("close");
    this.$router.push({ path: "/plan", query: { autosolve: "1" } });
  }
}
</script>

<style lang="scss">
.onboarding {
  width: min(560px, 100vw);
  padding: 28px;

  .ob-head {
    display: flex;
    gap: 14px;
    align-items: flex-start;
    padding-right: 32px;

    h2 {
      font-size: 22px;
    }
    p {
      margin: 4px 0 0;
    }
  }

  .ob-icon {
    display: grid;
    place-items: center;
    flex: none;
    width: 44px;
    height: 44px;
    border-radius: 12px;
    background: var(--accent-soft);
    color: var(--accent-soft-text);
  }

  .ob-steps {
    list-style: none;
    margin: 22px 0 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 18px;

    li {
      display: flex;
      gap: 14px;
    }

    h3 {
      font-size: 16px;
    }

    p {
      margin: 4px 0 0;
      font-size: var(--fs-sm);
    }
  }

  .ob-num {
    display: grid;
    place-items: center;
    flex: none;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    border: 1.5px solid var(--accent);
    color: var(--accent-text);
    font-weight: 700;
    font-size: var(--fs-sm);
  }

  .ob-body {
    flex: 1;
    min-width: 0;
  }

  .ob-fields {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
    margin-top: 10px;

    label {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: var(--fs-xs);
      color: var(--text-2);
      font-weight: 500;
    }

    input {
      width: 100%;
    }
  }

  .ob-more {
    margin: 16px 0 0;
    font-size: var(--fs-sm);
    a { color: var(--accent-text); font-weight: 600; }
  }

  .ob-foot {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 26px;
  }
}

@media (max-width: 767px) {
  .onboarding {
    width: 100%;

    .ob-foot .btn-primary {
      flex: 1;
    }
  }
}
</style>
