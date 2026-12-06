<template>
  <div class="app-shell">
    <!-- 桌機 / 平板：側邊導覽 -->
    <aside class="sidebar" aria-label="主要導覽">
      <RouterLink to="/plan" class="brand" title="FFXIV 無人島工坊求解器（繁體中文版）">
        <span class="brand-mark"><Hammer :size="18" /></span>
        <span class="brand-text">
          <strong>無人島工坊</strong>
          <small>繁中版</small>
        </span>
      </RouterLink>
      <nav class="side-nav">
        <RouterLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          :title="item.label"
          class="side-link"
          :class="{ active: isActive(item), sep: item.sep }"
          :aria-current="isActive(item) ? 'page' : undefined"
        >
          <component :is="item.icon" :size="24" :stroke-width="isActive(item) ? 2.25 : 1.75" />
          <span>{{ item.side }}</span>
        </RouterLink>
        <button type="button" class="side-link" :class="{ active: diaryOpen }" title="開發日記：版本更新紀錄" @click="diaryOpen = !diaryOpen">
          <NotebookPen :size="24" :stroke-width="diaryOpen ? 2.25 : 1.75" />
          <span>開發</span>
        </button>
      </nav>
      <div class="side-bottom">
        <RouterLink v-if="inited" to="/pred" class="week-card">
          <span class="week-num">第 {{ solver.week + 1 }} 週</span>
          <span v-if="solver.isCurrentWeekPattern" class="week-state ok" title="排班正在使用本週內建的需求趨勢"><CircleCheck :size="13" />本週趨勢</span>
          <span v-else class="week-state custom" title="目前使用自訂的需求趨勢"><CircleAlert :size="13" />自訂趨勢</span>
        </RouterLink>
        <button class="theme-toggle" type="button" :title="'外觀：' + modeName + '（點一下切換）'" @click="theme.cycleMode()">
          <component :is="modeIcon" :size="18" />
          <span>外觀</span>
          <small>{{ modeShort }}</small>
        </button>
        <span class="app-version" title="網站版本">{{ version }}</span>
        <span class="app-author" title="作者">阿緋@鳳凰</span>
      </div>
    </aside>

    <!-- 手機：頂部列 -->
    <header class="topbar">
      <RouterLink to="/plan" class="brand compact">
        <span class="brand-mark"><Hammer :size="16" /></span>
        <strong>{{ currentTitle }}</strong>
      </RouterLink>
      <div class="topbar-actions">
        <RouterLink v-if="inited" to="/pred" class="badge" :class="solver.isCurrentWeekPattern ? 'accent' : 'warn'">
          第 {{ solver.week + 1 }} 週
        </RouterLink>
        <SiteLinks :compact="true" />
        <button class="icon-btn" type="button" :aria-label="'外觀：' + modeName" @click="theme.cycleMode()">
          <component :is="modeIcon" :size="20" />
        </button>
      </div>
    </header>

    <main class="main" :step-style="style">
      <div class="top-links hide-xs">
        <SiteLinks />
      </div>
      <!-- 切換過的分頁保留在記憶體，再回來不用重新產生畫面 -->
      <RouterView v-if="inited" v-slot="{ Component }">
        <KeepAlive :max="10">
          <component :is="Component" :solver="solver" class="body" :step-style="style" />
        </KeepAlive>
      </RouterView>
      <div v-else class="body-loading">
        <Loading />
        <template v-if="errMessage">
          <h2>求解器載入失敗</h2>
          <p class="muted">{{ errMessage }}</p>
          <button class="btn" type="button" @click="reload">重新整理</button>
        </template>
        <template v-else>
          <h2>正在載入求解器…</h2>
          <p class="muted">第一次開啟需要幾秒鐘。若一直沒有反應，請重新整理頁面。</p>
        </template>
      </div>

      <footer class="site-footer">
        <p>
          原作：<a href="https://github.com/ffxiv-cyou/ffxiv-island-sanctuary-craftwork" target="_blank" rel="noopener">ffxiv-cyou / 無人島工坊求解器</a>
          ・產品、材料名稱與遊戲用語依繁中服遊戲資料
        </p>
        <p>聯絡信箱：<a :href="'mailto:' + contactMail">{{ contactMail }}</a><span class="footer-version">・版本 {{ version }}</span></p>
        <p>FINAL FANTASY XIV © SQUARE ENIX CO., LTD. All Rights Reserved. 本站為玩家自製工具，與 SQUARE ENIX 無關；遊戲圖片與資料版權屬於 SQUARE ENIX。</p>
      </footer>
    </main>

    <!-- 手機：底部分頁 -->
    <nav class="tabbar" aria-label="主要導覽">
      <RouterLink
        v-for="item in tabItems"
        :key="item.to"
        :to="item.to"
        class="tab"
        :class="{ active: isActive(item) }"
        :aria-current="isActive(item) ? 'page' : undefined"
      >
        <component :is="item.icon" :size="22" :stroke-width="isActive(item) ? 2.25 : 1.75" />
        <span>{{ item.short }}</span>
      </RouterLink>
      <button type="button" class="tab" :class="{ active: moreActive || moreOpen }" :aria-expanded="moreOpen" @click="moreOpen = !moreOpen">
        <Ellipsis :size="22" :stroke-width="moreActive ? 2.25 : 1.75" />
        <span>更多</span>
      </button>
    </nav>
    <div v-if="moreOpen" class="more-sheet-backdrop" @click="moreOpen = false">
      <div class="more-sheet" role="menu" @click.stop>
        <RouterLink
          v-for="item in moreItems"
          :key="item.to"
          :to="item.to"
          class="more-item"
          :class="{ active: isActive(item) }"
          role="menuitem"
          @click="moreOpen = false"
        >
          <component :is="item.icon" :size="22" />
          <span>{{ item.label }}</span>
        </RouterLink>
        <button type="button" class="more-item" role="menuitem" @click="moreOpen = false; diaryOpen = true">
          <NotebookPen :size="22" />
          <span>開發日記</span>
        </button>
      </div>
    </div>
    <DevDiary :open="diaryOpen" @close="diaryOpen = false" />

    <Onboarding v-if="inited && showOnboarding" :solver="solver" @close="closeOnboarding" />

    <ItemDetail
      v-if="solver.config.showItemPopup"
      :id="hoverID"
      ref="detail"
      :solver="solver"
      :style="{ 'top': top + 'px', 'left': left + 'px' }"
    />

    <PageScrollbar />
  </div>
</template>

<script lang="ts">
import { Component, Vue } from "vue-facing-decorator";
import { SolverProxy } from "./model/solver";
import { themeState, ModeOptions } from "./model/theme";
import "purecss";
import "@/assets/icons.css";
import "@/assets/mji.css";
import "@/assets/theme.css";
import LoadingSpinner from "./components/LoadingSpinner.vue";
import ItemDetailComponent from "./components/ItemDetail.vue";
import Onboarding from "./components/Onboarding.vue";
import SiteLinks, { ContactMail } from "./components/SiteLinks.vue";
import PageScrollbar from "./components/PageScrollbar.vue";
import DevDiary from "./components/DevDiary.vue";
import { AppVersion } from "./model/devDiary";
import { processFeed, notifyShortage } from "./model/pasture";
import {
  CalendarDays, TrendingUp, Calculator, Settings, BookOpen, Hammer,
  Sun, Moon, Monitor, CircleCheck, CircleAlert, PawPrint, Map as MapIcon, Compass, Ellipsis, NotebookPen,
} from "lucide-vue-next";

const ONBOARD_KEY = "MJICraftworksOnboarded";

interface NavItem { to: string; label: string; side: string; short: string; icon: any; match: string[]; tab?: boolean; sep?: boolean }

@Component({
  components: {
    Loading: LoadingSpinner,
    ItemDetail: ItemDetailComponent,
    Onboarding,
    SiteLinks,
    PageScrollbar,
    DevDiary,
    Hammer, CircleCheck, CircleAlert, Ellipsis, NotebookPen,
  }
})
export default class App extends Vue {
  /** 網站版本號（顯示在左下角） */
  version = AppVersion;
  diaryOpen = false;

  solver: SolverProxy = new SolverProxy();
  theme = themeState;

  inited = false;
  contactMail = ContactMail;
  errMessage = "";
  showOnboarding = false;

  navItems: NavItem[] = [
    { to: "/help", label: "使用說明", side: "說明", short: "說明", icon: BookOpen, match: ["/help"] },
    { to: "/plan", label: "排班表", side: "排班表", short: "排班", icon: CalendarDays, match: ["/plan"], tab: true, sep: true },
    { to: "/pred", label: "需求與趨勢", side: "需求與趨勢", short: "趨勢", icon: TrendingUp, match: ["/pred", "/pat"], tab: true },
    { to: "/solver", label: "單日排班", side: "單日排班", short: "單日", icon: Calculator, match: ["/solver"] },
    { to: "/animals", label: "動物時鐘", side: "動物時鐘", short: "動物", icon: PawPrint, match: ["/animals"], tab: true, sep: true },
    { to: "/map", label: "採集地圖", side: "採集地圖", short: "地圖", icon: MapIcon, match: ["/map"], tab: true },
    { to: "/guide", label: "開拓攻略", side: "開拓攻略", short: "攻略", icon: Compass, match: ["/guide"] },
    { to: "/setting", label: "設定", side: "設定", short: "設定", icon: Settings, match: ["/setting"], sep: true },
  ];

  moreOpen = false;

  get tabItems() {
    return this.navItems.filter(i => i.tab);
  }

  get moreItems() {
    return this.navItems.filter(i => !i.tab);
  }

  get moreActive() {
    return this.moreItems.some(i => this.isActive(i));
  }

  feedTimer = 0;

  /** 牧場飼料：換日時自動扣除，不夠時通知（任何頁面開著都會檢查） */
  checkFeed() {
    notifyShortage(processFeed());
  }

  mounted() {
    this.checkFeed();
    this.feedTimer = window.setInterval(() => this.checkFeed(), 60000);
    this.solver.init().then(() => {
      this.inited = true;
      try {
        this.showOnboarding = !localStorage.getItem(ONBOARD_KEY);
      } catch (e) {
        this.showOnboarding = false;
      }
    }).catch((err: ErrorEvent) => {
      this.errMessage = err.message;
    });
  }

  isActive(item: NavItem) {
    const path = this.$route.path;
    return item.match.some(m => path === m || path.startsWith(m + "/"));
  }

  get currentTitle() {
    const item = this.navItems.find(i => this.isActive(i));
    return item ? item.label : "無人島工坊求解器";
  }

  get modeName() {
    return ModeOptions.find(m => m.id === this.theme.mode)?.name ?? "";
  }

  get modeShort() {
    return this.theme.mode === "system" ? "自動" : this.modeName;
  }

  get modeIcon() {
    return this.theme.mode === "system" ? Monitor : (this.theme.mode === "dark" ? Moon : Sun);
  }

  closeOnboarding() {
    this.showOnboarding = false;
    try { localStorage.setItem(ONBOARD_KEY, "1"); } catch (e) { /* ignore */ }
  }

  reload() {
    location.reload();
  }

  get style() {
    return this.solver.config.styleStepWidth ? "monospace" : "";
  }

  get top() {
    let y = this.solver.event.HoverPosY;
    let h = ((this.$refs['detail'] as ItemDetailComponent)?.$el as HTMLElement)?.offsetHeight ?? 0;
    let maxY = document.documentElement.clientHeight - 30;
    if (y + h > maxY) {
      y = maxY - h;
    }
    return y;
  }

  get left() {
    return this.solver.event.HoverPosX;
  }

  get hoverID() {
    return this.solver.event.HoverRecipeID;
  }
}
</script>

<style lang="scss">
.app-shell {
  min-height: 100vh;
}

/* ---------- 側邊欄（窄欄：圖示在上、文字在下） ---------- */
.sidebar {
  position: fixed;
  inset: 0 auto 0 0;
  width: var(--sidebar-w);
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 6px;
  padding: 14px 8px;
  background: var(--surface);
  border-right: 1px solid var(--border);
  z-index: 40;
}

.brand {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 2px 0 12px;
  color: var(--text);
  text-decoration: none;

  .brand-mark {
    display: grid;
    place-items: center;
    flex: none;
    width: 40px;
    height: 40px;
    border-radius: 12px;
    background: var(--accent);
    color: var(--on-accent);
  }

  .brand-text {
    display: none;
  }

  &:not(.compact) {
    flex-direction: column;
    gap: 6px;

    .brand-text {
      display: flex;
      flex-direction: column;
      align-items: center;
      line-height: 1.2;

      strong {
        font-size: 12px;
        font-weight: 800;
        letter-spacing: .02em;
      }

      small {
        font-size: 11px;
        color: var(--text-2);
      }
    }
  }

  &.compact {
    justify-content: flex-start;
    padding: 0;
    gap: 8px;

    .brand-mark {
      width: 30px;
      height: 30px;
      border-radius: 9px;
    }
    strong {
      font-size: 18px;
    }
  }
}

.side-nav {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.side-link.sep {
  margin-top: 10px;
  position: relative;

  &::before {
    content: "";
    position: absolute;
    top: -8px;
    left: 18px;
    right: 18px;
    border-top: 1px solid var(--border);
  }
}

button.side-link {
  width: 100%;
  border: 0;
  background: transparent;
  font-family: inherit;
  cursor: pointer;
}

.side-link {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-height: 58px;
  padding: 8px 2px;
  border-radius: 12px;
  color: var(--text-2);
  text-decoration: none;
  font-size: 13px;
  font-weight: 500;
  line-height: 1.2;
  text-align: center;
  transition: background var(--dur) var(--ease), color var(--dur) var(--ease);

  &:hover {
    background: var(--surface-2);
    color: var(--text);
  }

  &.active {
    background: var(--accent-soft);
    color: var(--accent-soft-text);
    font-weight: 700;
  }
}

.side-bottom {
  margin-top: auto;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 6px;
}

.week-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 10px 4px;
  border-radius: 12px;
  background: var(--surface-2);
  border: 1px solid var(--border);
  color: var(--text);
  text-decoration: none;
  text-align: center;

  &:hover {
    border-color: var(--border-strong);
  }

  .week-num {
    font-weight: 700;
    font-size: 12px;
    line-height: 1.3;
  }

  .week-state {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    font-size: 11px;
    font-weight: 600;

    &.ok {
      color: var(--positive);
    }
    &.custom {
      color: var(--warn-text);
    }
  }
}

.footer-version { display: none; }

@media (max-width: 767px) {
  .footer-version { display: inline; }
}

.app-version {
  display: block;
  margin-top: 2px;
  text-align: center;
  font: 600 11px / 1.2 var(--font);
  color: var(--text-3, var(--text-2));
  letter-spacing: 0.02em;
  font-variant-numeric: tabular-nums;
}

.app-author {
  display: block;
  margin-top: 1px;
  text-align: center;
  font: 500 10px / 1.2 var(--font);
  color: var(--text-3, var(--text-2));
  white-space: nowrap;
}

.theme-toggle {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-height: 52px;
  padding: 4px 2px;
  border: 1px solid transparent;
  border-radius: 12px;
  background: transparent;
  color: var(--text-2);
  font: 500 12px / 1.2 var(--font);
  cursor: pointer;

  small {
    font-size: 11px;
    color: var(--text-3, var(--text-2));
  }

  &:hover {
    background: var(--surface-2);
    color: var(--text);
  }
}

/* ---------- 主內容 ---------- */
.main {
  position: relative;
  margin-left: var(--sidebar-w);
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.body {
  flex: 1;
  width: 100%;
  padding: 28px clamp(16px, 2vw, 32px) 24px;
}

/* 右上角：回報、贊助 */
/* 跟頁面大標題同一排 */
.top-links {
  position: absolute;
  top: 32px;
  right: clamp(16px, 2vw, 32px);
  z-index: 50;
  display: flex;
  justify-content: flex-end;
}

/* 標題那一排留空間給右上角按鈕 */
@media (min-width: 569px) {
  .body .page-header > :first-child {
    padding-right: 230px;
  }
}

.body-loading {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  text-align: center;
  padding: 40px 20px;

  h2 {
    font-size: 18px;
  }
  p {
    margin: 0;
  }
  .lds-spinner div::after {
    background: var(--accent);
  }
}

.site-footer {
  padding: 20px clamp(16px, 2vw, 32px) 28px;
  border-top: 1px solid var(--border);
  color: var(--text-3);
  font-size: var(--fs-xs);
  line-height: 1.7;

  p {
    margin: 0;
  }
  a {
    color: var(--text-2);
  }
}

/* ---------- 手機頂部列 / 底部分頁 ---------- */
.topbar,
.tabbar {
  display: none;
}

.topbar {
  position: sticky;
  top: 0;
  z-index: 40;
  height: var(--topbar-h);
  align-items: center;
  justify-content: space-between;
  padding: 0 12px 0 16px;
  background: color-mix(in srgb, var(--surface) 92%, transparent);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid var(--border);

  .topbar-actions {
    display: flex;
    align-items: center;
    gap: 6px;

    .badge {
      text-decoration: none;
    }
  }
}

.tabbar {
  position: fixed;
  inset: auto 0 0 0;
  z-index: 40;
  height: calc(var(--tabbar-h) + env(safe-area-inset-bottom));
  padding-bottom: env(safe-area-inset-bottom);
  background: color-mix(in srgb, var(--surface) 94%, transparent);
  backdrop-filter: blur(10px);
  border-top: 1px solid var(--border);

  .tab {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    color: var(--text-3);
    text-decoration: none;
    font-size: 11px;
    font-weight: 500;

    &.active {
      color: var(--accent-text);
      font-weight: 700;
    }
  }
}

.tabbar button.tab {
  border: 0;
  background: transparent;
  font-family: inherit;
  cursor: pointer;
}

.more-sheet-backdrop {
  position: fixed;
  inset: 0;
  z-index: 39;
  background: var(--overlay);
}

.more-sheet {
  position: fixed;
  left: 10px;
  right: 10px;
  bottom: calc(var(--tabbar-h) + env(safe-area-inset-bottom) + 10px);
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  padding: 12px;
  border-radius: var(--radius-lg);
  background: var(--surface);
  border: 1px solid var(--border);
  box-shadow: var(--shadow-lg);
}

.more-item {
  border: 0;
  font: inherit;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 52px;
  padding: 0 14px;
  border-radius: var(--radius);
  background: var(--surface-2);
  color: var(--text);
  text-decoration: none;
  font-weight: 600;

  &.active {
    background: var(--accent-soft);
    color: var(--accent-soft-text);
  }
}

@media (max-width: 767px) {
  .sidebar {
    display: none;
  }
  .topbar,
  .tabbar {
    display: flex;
  }
  .main {
    margin-left: 0;
    min-height: calc(100vh - var(--topbar-h));
    padding-bottom: calc(var(--tabbar-h) + env(safe-area-inset-bottom));
  }
  .body {
    padding: 16px 14px 20px;
  }
  .page-header {
    margin-bottom: 14px;

    h1 {
      display: none;
    }
  }
}
</style>
