<template>
  <div class="page help-page">
    <div class="page-header">
      <div class="title-inline">
        <h1>使用說明</h1>
        <p class="subtitle">照順序看：先排好第一週，再學怎麼調整，最後是開拓輔助工具。</p>
      </div>
    </div>

    <nav class="lv-tabs" aria-label="學習階段">
      <button
        v-for="(lv, li) in levels"
        :key="lv.key"
        type="button"
        class="lv-tab"
        :class="{ active: cur === li, done: li < cur }"
        @click="go(li)"
      >
        <span class="lv-num">{{ li + 1 }}</span>
        <span class="lv-text">
          <strong>{{ lv.name }}</strong>
          <small>{{ lv.hint }}</small>
        </span>
      </button>
    </nav>

    <section class="card hp-card">
      <p class="lv-intro">{{ level.intro }}</p>
      <ol class="lv-steps">
        <li v-for="(s, si) in level.steps" :key="si">
          <span class="q-num">{{ si + 1 }}</span>
          <div class="hp-body">
            <h3>{{ s.title }}</h3>
            <p v-for="(tx, ti) in s.text" :key="ti">{{ tx }}</p>

            <ul v-if="s.legend" class="hp-legend">
              <li v-for="(lg, gi) in s.legend" :key="gi">
                <span class="lg-key">
                  <icon v-if="lg.pop" :class="'mji mji-popular-' + lg.pop" class="lg-ic" />
                  <MjiBox v-else-if="lg.box !== undefined" :count="lg.box" class="lg-box" />
                  <template v-else>{{ lg.key }}</template>
                </span>
                <span>{{ lg.text }}</span>
              </li>
            </ul>

            <RouterLink v-if="s.to" :to="s.to" class="go-link">
              {{ s.toLabel }}<ArrowRight :size="15" />
            </RouterLink>
          </div>
        </li>
      </ol>

      <details v-if="level.terms" class="terms">
        <summary>看不懂的名詞</summary>
        <dl>
          <template v-for="tm in level.terms" :key="tm[0]">
            <dt>{{ tm[0] }}</dt>
            <dd>{{ tm[1] }}</dd>
          </template>
        </dl>
      </details>

      <div class="lv-foot">
        <button v-if="cur > 0" class="btn btn-ghost" type="button" @click="go(cur - 1)">
          <ArrowLeft :size="16" />上一階：{{ levels[cur - 1].name }}
        </button>
        <span class="spacer" />
        <button v-if="cur < levels.length - 1" class="btn btn-primary" type="button" @click="go(cur + 1)">
          下一階：{{ levels[cur + 1].name }}<ArrowRight :size="16" />
        </button>
      </div>
    </section>

    <h2 class="all-title">所有功能</h2>
    <div class="feature-grid">
      <RouterLink to="/plan" class="card feature">
        <CalendarDays :size="20" />
        <strong>排班表</strong>
        <span>一鍵排班、手動調整每天的工坊</span>
      </RouterLink>
      <RouterLink to="/pred" class="card feature">
        <TrendingUp :size="20" />
        <strong>需求與趨勢</strong>
        <span>每週自動更新，查看每樣產品 7 天的需求變化</span>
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
        <span>素材的採集範圍、工具與採集路線</span>
      </RouterLink>
      <RouterLink to="/guide" class="card feature">
        <Compass :size="20" />
        <strong>開拓攻略</strong>
        <span>開拓等級、建築、牧場方案與遠征探索</span>
      </RouterLink>
      <RouterLink to="/setting" class="card feature">
        <SettingsIcon :size="20" />
        <strong>設定</strong>
        <span>開拓等級、工坊數量、外觀與排班計算方式</span>
      </RouterLink>
    </div>
    <p class="quick-note muted">排班表與設定只存在這個瀏覽器；換電腦或清除瀏覽資料就會不見。</p>
  </div>
</template>

<script lang="ts">
import { CalendarDays, TrendingUp, Calculator, Cat, PawPrint, Map as MapIcon, Compass, Settings as SettingsIcon, ArrowRight, ArrowLeft } from "lucide-vue-next";
import MjiBox from "@/components/MjiBox.vue";
import { HelpLevels } from "@/model/helpContent";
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
    CalendarDays, TrendingUp, Calculator, Cat, PawPrint, MapIcon, Compass, SettingsIcon, ArrowRight, ArrowLeft, MjiBox,
  }
})
export default class TemplateView extends Vue {
  @Prop()
  solver!: SolverProxy;

  levels = HelpLevels;
  cur = 0;

  created() {
    this.readLevel();
  }

  activated() {
    this.readLevel();
  }

  readLevel() {
    const q = Number(this.$route.query.lv);
    if (q >= 1 && q <= HelpLevels.length) this.cur = q - 1;
  }

  get level() {
    return this.levels[this.cur];
  }

  go(i: number) {
    this.cur = i;
    this.$router.replace({ query: { lv: String(i + 1) } });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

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


.lv-tabs {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.lv-tab {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius, 12px);
  background: var(--surface);
  color: var(--text);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: border-color var(--dur) var(--ease), background var(--dur) var(--ease);

  &:hover { border-color: var(--accent); }

  .lv-num {
    display: grid;
    place-items: center;
    flex: none;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    border: 2px solid var(--border);
    font-weight: 700;
    font-size: var(--fs-sm);
    color: var(--text-3);
  }
  .lv-text { display: flex; flex-direction: column; min-width: 0; }
  strong { font-size: 15px; }
  small { font-size: var(--fs-sm); color: var(--text-3); }

  &.done .lv-num { border-color: var(--accent); color: var(--accent-text); }
  &.active {
    border-color: var(--accent);
    background: var(--accent-soft, var(--surface));
    .lv-num { background: var(--accent); border-color: var(--accent); color: var(--on-accent); }
  }
}

.hp-card { padding: 22px !important; }

.lv-intro {
  margin: 0 0 16px;
  color: var(--text-2);
}

.lv-steps {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0;

  > li {
    display: flex;
    gap: 14px;
    padding: 14px 0;
    border-top: 1px solid var(--border);
  }
  > li:first-child { border-top: none; padding-top: 0; }

  h3 { font-size: 16px; margin: 2px 0 4px; }
  p { margin: 2px 0; color: var(--text-2); line-height: 1.7; max-width: 78ch; }
}

.hp-body { flex: 1; min-width: 0; }

.hp-legend {
  list-style: none;
  margin: 8px 0 2px;
  padding: 10px 12px;
  display: grid;
  gap: 6px;
  border-radius: 10px;
  background: var(--surface-2, rgba(127,127,127,.08));
  font-size: var(--fs-sm);
  color: var(--text-2);

  li { display: flex; align-items: center; gap: 10px; }
}

.lg-key {
  flex: none;
  min-width: 92px;
  display: inline-flex;
  align-items: center;
  font-weight: 600;
  color: var(--text);
}

icon.lg-ic { --scale: .5 !important; }
.lg-box :deep(icon.mji) { --scale: .55; }

.go-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-top: 6px;
  font-size: var(--fs-sm);
  font-weight: 600;
  color: var(--accent-text);
  text-decoration: none;
  &:hover { text-decoration: underline; }
}

.terms {
  margin-top: 8px;
  padding: 10px 14px;
  border: 1px solid var(--border);
  border-radius: 10px;

  summary { cursor: pointer; font-weight: 600; }
  dl {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: 6px 16px;
    margin: 10px 0 2px;
    font-size: var(--fs-sm);
  }
  dt { font-weight: 600; }
  dd { margin: 0; color: var(--text-2); }
}

.lv-foot {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px solid var(--border);
  .spacer { flex: 1; }
  .btn { display: inline-flex; align-items: center; gap: 6px; }
}

.all-title { font-size: 17px; margin: 8px 0 0; }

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
  .lv-tabs { gap: 6px; }
  .lv-tab { padding: 8px; gap: 6px; flex-direction: column; text-align: center; }
  .lv-tab small { display: none; }
  .lv-tab strong { font-size: 14px; }
  .hp-legend li { flex-direction: column; align-items: flex-start; gap: 0; }
  .lg-key { min-width: 0; }
  .lv-steps > li { gap: 10px; }
  .hp-card { padding: 16px !important; }
  .terms dl { grid-template-columns: minmax(0, 1fr); gap: 2px; }
  .terms dd { margin-bottom: 6px; }
}
</style>
