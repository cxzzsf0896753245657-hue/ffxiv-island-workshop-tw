<template>
  <div class="page help-page">
    <div class="page-header">
      <div>
        <h1>使用說明</h1>
        <p class="subtitle">每個功能都只要幾個步驟。</p>
      </div>
    </div>

    <section class="card quick">
      <h2 class="quick-title">三步驟開始使用</h2>
      <ol class="quick-steps">
        <li>
          <span class="q-num">1</span>
          <div>
            <h3>確認工坊設定</h3>
            <p>到<RouterLink to="/setting">設定</RouterLink>確認開拓等級、工坊等級與工坊數量。預設為全部滿級。等級設錯會排到做不出來的產品，或算錯收益。</p>
          </div>
        </li>
        <li>
          <span class="q-num">2</span>
          <div>
            <h3>需求趨勢會自動套用</h3>
            <p>每週二 16:00（台北時間）重置後，<RouterLink to="/pred">需求與趨勢</RouterLink>會自動換成本週的內建趨勢。也可以貼上別人分享的趨勢連結。</p>
          </div>
        </li>
        <li>
          <span class="q-num">3</span>
          <div>
            <h3>一鍵排班</h3>
            <p>到<RouterLink to="/plan">排班表</RouterLink>按「一鍵排班」，幾秒內排好整週；按「兩週一起排」會用下週的內建趨勢再排一份下週的。點任何一天可以看其他推薦組合並手動調整。</p>
          </div>
        </li>
      </ol>
      <p class="quick-note muted">排班表與設定只存在這個瀏覽器；換電腦或清除瀏覽資料會不見，可用「分享連結」備份。</p>
    </section>

    <div class="feature-grid">
      <RouterLink to="/plan" class="card feature">
        <CalendarDays :size="20" />
        <strong>排班表</strong>
        <span>一鍵排班、手動調整每天的工坊</span>
      </RouterLink>
      <RouterLink to="/pred" class="card feature">
        <TrendingUp :size="20" />
        <strong>需求與趨勢</strong>
        <span>每週自動更新，也能貼上分享連結</span>
      </RouterLink>
      <RouterLink to="/solver" class="card feature">
        <Calculator :size="20" />
        <strong>單日排班</strong>
        <span>自訂工坊氣勢、需求，查看最佳組合</span>
      </RouterLink>
      <RouterLink to="/animals" class="card feature">
        <PawPrint :size="20" />
        <strong>動物時鐘</strong>
        <span>艾歐澤亞時間、天氣預報與稀有動物倒數</span>
      </RouterLink>
      <RouterLink to="/map" class="card feature">
        <MapIcon :size="20" />
        <strong>採集地圖</strong>
        <span>素材的採集範圍、工具與動物位置</span>
      </RouterLink>
      <RouterLink to="/guide" class="card feature">
        <Compass :size="20" />
        <strong>開拓攻略</strong>
        <span>開拓等級、建築材料與遠征探索</span>
      </RouterLink>
      <button type="button" class="card feature" @click="$router.push('/plan')">
        <Cat :size="20" />
        <strong>貓耳小員的請求</strong>
        <span>貼上遊戲截圖自動辨識請求產品</span>
      </button>
      <RouterLink to="/setting" class="card feature">
        <SettingsIcon :size="20" />
        <strong>設定</strong>
        <span>開拓等級、工坊數量、外觀與排班計算方式</span>
      </RouterLink>
    </div>

  </div>
</template>

<script lang="ts">
import { CalendarDays, TrendingUp, Calculator, Cat, PawPrint, Map as MapIcon, Compass, Settings as SettingsIcon } from "lucide-vue-next";
import Close from "@/components/Close.vue";
import Step from "@/components/Step.vue";
import Steps from "@/components/Steps.vue";
import CraftObjectsCN from "@/data/cn/MJICraftworksObject.json";
import type { SolverProxy } from "@/model/solver";
import { Component, Prop, Vue } from "vue-facing-decorator";
@Component({
  components: {
    StepsComp: Steps,
    Step: Step,
    Close: Close,
    CalendarDays, TrendingUp, Calculator, Cat, PawPrint, MapIcon, Compass, SettingsIcon,
  }
})
export default class TemplateView extends Vue {
  @Prop()
  solver!: SolverProxy;

  get year() {
    return new Date().getFullYear();
  }
  get demoStep() {
    return CraftObjectsCN[13];
  }
  get build() {
    return new Date(BUILD_TIMESTAMP).toLocaleString();
  }
}
</script>

<style lang="scss" scoped>
.help-page {
  display: flex;
  flex-direction: column;
  gap: 16px;

  .page-header {
    margin-bottom: 4px;
  }
}

.quick-title {
  font-size: 18px;
}

.quick-steps {
  list-style: none;
  margin: 16px 0 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;

  li {
    display: flex;
    gap: 12px;
  }

  h3 {
    font-size: 15px;
  }

  p {
    margin: 4px 0 0;
    font-size: var(--fs-sm);
    color: var(--text-2);
  }
}

.q-num {
  display: grid;
  place-items: center;
  flex: none;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--accent);
  color: var(--on-accent);
  font-weight: 700;
  font-size: var(--fs-sm);
}

.quick-note {
  margin: 18px 0 0;
  padding-top: 14px;
  border-top: 1px solid var(--border);
  font-size: var(--fs-sm);
}

.feature-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.feature {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  padding: 16px !important;
  color: var(--text);
  text-decoration: none;
  text-align: left;
  font: inherit;
  cursor: pointer;
  transition: border-color var(--dur) var(--ease);

  &:hover {
    border-color: var(--accent);
  }

  svg {
    color: var(--accent-text);
  }

  span {
    font-size: var(--fs-sm);
    color: var(--text-3);
  }
}

.guide {
  line-height: 1.75;

  :deep(h1) {
    font-size: 20px;
    margin: 28px 0 8px;
    padding-top: 20px;
    border-top: 1px solid var(--border);
  }
  :deep(h1:first-of-type) {
    margin-top: 12px;
  }
  :deep(h2) {
    font-size: 17px;
    margin: 22px 0 6px;
  }
  :deep(h3) {
    font-size: 15px;
    margin: 16px 0 4px;
    color: var(--text-2);
  }
  :deep(p),
  :deep(ul),
  :deep(ol) {
    margin: 0.4em 0;
    max-width: 72ch;
    color: var(--text-2);
  }
  :deep(li) {
    margin: 2px 0;
  }
}

icon.mji {
  --scale: 0.5 !important;
}

button.sched {
  --scale: 0.4 !important;
}

@media (max-width: 900px) {
  .quick-steps {
    grid-template-columns: minmax(0, 1fr);
  }
  .feature-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
