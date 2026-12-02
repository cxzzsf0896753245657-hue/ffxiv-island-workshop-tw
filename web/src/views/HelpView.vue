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
        <strong>單日求解</strong>
        <span>自訂工坊氣勢、需求，查看最佳組合</span>
      </RouterLink>
      <button type="button" class="card feature" @click="$router.push('/plan')">
        <Cat :size="20" />
        <strong>貓耳小員的請求</strong>
        <span>依貓耳小員的請求優先排入產品</span>
      </button>
    </div>

    <article class="card guide">
    <p>
      想了解受歡迎度、需求值、需求趨勢如何影響收益，可以先閱讀<a
        href="https://nga.178.com/read.php?tid=33443333"
        target="_blank"
        rel="noopener"
      >蠟筆筒的《淺析無人島工坊售價影響因素與衝分路線安排》</a>。
    </p>
    <h1>詳細說明</h1>
    <h2>設定頁面</h2>
    <p>可以設定無人島的基礎引數，或是調整求解器的選項。</p>
    <h2>需求與趨勢</h2>
    <p>分為需求趨勢設定與趨勢預測兩個部分。在求解前務必正確設定本週的需求和趨勢，否則會得出錯誤的結果。</p>
    <h3>需求趨勢設定</h3>
    <ul>
      <li>受歡迎度模式：本週的受歡迎度型別，每一種型別對應著固定的各個物品的受歡迎度。你可以手動遍歷，或使用自動解析功能得到這一模式資料。</li>
      <li>分享連結：將本頁面的需求趨勢設定分享給他人的連結。點選連結頁面上的應用後，會覆蓋本地的設定。</li>
      <li>
        <button class="sched sched-delete" />：重置當前設定。
      </li>
      <li>
        <button class="sched sched-demand" />：開啟需求變動與趨勢預測頁面。
      </li>
      <li>點選需求表的表頭可以對下面的資料排序。</li>
      <li>產品名：產品名稱。</li>
      <li>
        受歡迎度
        <span>
          <icon class="mji mji-popular-1" />
          <icon class="mji mji-popular-2" />
          <icon class="mji mji-popular-3" />
          <icon class="mji mji-popular-4" />
        </span>
        ：此產品本週的受歡迎度。
      </li>
      <li>基礎時薪: 根據此產品的受歡迎度計算得到的基礎時薪，基礎時薪 = 產品價格 * 受歡迎度係數 / 製作時間。</li>
      <li>
        需求趨勢：此產品本週需求的走勢。請參考上面的攻略詳細瞭解需求趨勢。
      </li>
      <li>
        第x天：基於需求趨勢預測的當前產品在第x天的需求。
        <span>
          <icon class="mji mji-box" />
        </span>[10] 表示當天為1箱，實際需求值為10。
      </li>
    </ul>
    <h3>需求變動與趨勢預測</h3>
    <p>趨勢預測模組能夠根據本週第1-4天的資料包估計本週的需求趨勢。</p>
    <p>
      你需要在第1-4天的框內填入資料包資料，填入後會自動預測物品的變動趨勢。
      點選“覆蓋趨勢”按鈕，可以將這一預測趨勢應用到求解器的需求趨勢設定中。
      “覆蓋趨勢”會修改所有趨勢，而“更新趨勢”則不會修改已確定的趨勢。
    </p>
    <p>
      此模組在資訊有限（如只有第一天的資料）的情況下可能無法得到較好的結果。
      在這些情況下，模組可能會預測錯誤，請務必在使用後檢查需求趨勢是否正確。
    </p>
    <p>
      你可以使用ACT外掛搭配懸浮窗自動填入每日引數資料（參見後面章節），也可以使用FFXIVMon等抓包軟體自行抓包得到資料。
    </p>
    <h2>排班表</h2>
    <p>排班表用於計算並規劃本週的排班。</p>
    <ul>
      <li>空白排班表：新建一個空白排班表</li>
      <li>一鍵排班：讓求解器自動推薦本週的排班表。注意自動推薦的方案很可能不是最優的，請自行調整最佳化。在工坊配方型別數量大於1時，其計算時間會顯著變長，請耐心等待。</li>
      <li>收益：本週預計總收益</li>
      <li>分享連結：將本排班表分享給他人的連結。注意排班表分享連結不帶有需求趨勢設定，若要使他人復現結果，請在分享時一併分享趨勢設定。</li>
      <li>匯入：將他人分享的排班表匯入本地。</li>
      <li>
        第x天，
        <icon class="blue-coin" />1234: 表示當前排班方案的日期與單間工坊的預計收益。
      </li>
      <li>
        <button class="sched sched-add" />: 為當前日期新增排班方案。點選後會彈出推薦佇列選擇。
      </li>
      <li>刪除：位於第x天下方，可以刪除當前日期的排班方案。</li>
      <li>3&times;：此方案的工坊數量</li>
      <li>
        <step
          :value="52"
          :step="demoStep"
        />:
        <span>表示每一步的產品、耗時和預測收入。</span>
      </li>
      <li>
        <icon class="mji mji-nekomimi" />: 設定貓耳小員的請求物品。
      </li>
    </ul>
    <h3>編輯工坊佇列</h3>
    <p>在編輯工坊佇列中，可以根據需求與趨勢表自動生成推薦方案。</p>
    <ul>
      <li>
        點選對應佇列可將此佇列新增至當日的排班方案中。
      </li>
      <li>
        求解演算法：要使用的求解演算法型別
        <li>
          <ul>單佇列：使用一種佇列型別填充所有工坊。速度較快，且保證區域性最優；</ul>
          <ul>多佇列：使用多種佇列的排列組合填充工坊。速度較慢，不一定區域性最優；</ul>
          <ul>貓耳小員的請求：根據當前排班表已經設定的請求型別，推薦用於完成請求的佇列。</ul>
        </li>
      </li>
      <li>
        應用：儲存當前編輯的佇列到排班表。
      </li>
      <li>
        已設定佇列 <icon class="blue-coin" />1234 (<icon class="blue-coin" />-123)：當前已設定的方案計算得到的總收益和成本。
      </li>
      <li>
        收益：<icon class="blue-coin" />1234: 根據當日排班方案計算得出的當日每間工坊的收益。
      </li>
      <li>
        (-123, +45):
        <ul>
          <li>-123: 當前排班方案材料成本（即單獨賣出材料的收益）</li>
          <li>+45: 應用當前方案後，已設定的方案收益的變動情況</li>
        </ul>
      </li>
      <li>總收益：此方案的總收益</li>
      <li>
        <step
          :value="52"
          :step="demoStep"
          :pop="2"
          :demand="10"
          :pattern="1"
          :removeable="true"
        />
        <ul>
          <li>
            <icon class="mji mji-popular-2" />: 物品的受歡迎度。
          </li>
          <li>
            <icon class="mji mji-box" />: 物品結算時的需求。
          </li>
          <li>2強: 物品的需求趨勢。</li>
          <li>
            <close />: 停用該物品，停用後該物品不參與推薦計算。
          </li>
        </ul>
      </li>
    </ul>
    <h2>求解器</h2>
    <p>求解器用於在知道物品需求、受歡迎度和當前工坊氣勢的情況下手動求解。</p>
    <ul>
      <li>當前工坊氣勢：當前的工坊氣勢，影響當日工坊收益，若沒有正確設定將會導致當日收益計算出現誤差。</li>
      <li>工序時間：限制工序時長，用於在當日做不滿24小時情況下求解佇列。</li>
      <li>日期：設定需要求解的日期，系統會根據需求趨勢表自動設定需求值。若設定為"-"，則為自定義求解模式，此時可以手動調整需求。</li>
      <li>需求：僅在自定義求解模式下可用。左邊的圖示代表箱數，點選可以快速切換；右邊為實際的需求值。</li>
      <li>停用：停用該物品，停用後該物品不參與推薦計算。</li>
    </ul>
    <p>在正確設定以上引數後，點選“解最優”按鈕，即可計算當日排班方案最佳收益，方案按收益從高到低排序。</p>
    <h2>ACT外掛與懸浮窗</h2>
    <p>ACT外掛搭配懸浮窗可以自動填入每日的引數資料。</p>
    <ol>
      <li>
        訪問<a
          href="https://github.com/ffxiv-cyou/island-craftwork-act-plugin/releases/latest/"
          target="_blank"
        >Github</a>下載ACT外掛；
      </li>
      <li>使用ACT載入外掛，然後重新載入懸浮窗（OverlayPlugin或NGLD）外掛；</li>
      <li>在懸浮窗外掛設定中，點選左下角的新建按鈕，預設選擇無人島工坊助手，點選確定按鈕新增懸浮窗；</li>
      <li>進入無人島，在工坊頁面點選調查需求。然後點選懸浮窗的“解析”字樣即可開啟解析頁面。</li>
    </ol>
    <h1>關於</h1>
    <p>構建時間：{{ build }} | 資料：繁中服遊戲資料（產品、材料名稱與用語） / 國際服 6.5</p>
    <p>
      &copy; 2022-{{ year }}
      <a
        href="https://ffxiv.cyou"
        target="_blank"
      >狒狒西柚</a> |
      <a
        href="https://github.com/ffxiv-cyou/ffxiv-island-sanctuary-craftwork"
        target="_blank"
      >Github</a> |
      <a
        href="https://nga.178.com/read.php?tid=34882091"
        target="_blank"
      >問題反饋</a> |
      ALL FINAL FANTASY XIV CONTENT IS PROPERTY OF SQUARE ENIX CO., LTD
    </p>
    </article>
  </div>
</template>

<script lang="ts">
import { CalendarDays, TrendingUp, Calculator, Cat } from "lucide-vue-next";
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
    CalendarDays, TrendingUp, Calculator, Cat,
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
  max-width: 960px;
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
