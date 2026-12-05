import { createRouter, createWebHashHistory } from 'vue-router'
// 排班表以外的頁面點進去才載入，縮小首次載入的主程式
const AdvancedSolver = () => import('../views/AdvancedSolver.vue');
const HelpView = () => import('../views/HelpView.vue');
const PredView = () => import('../views/DemandPredition.vue');
const Setting = () => import('../views/SettingView.vue');
import PlanView from '../views/PlanView.vue';
const AnimalView = () => import('../views/AnimalView.vue');
const IslandMapView = () => import('../views/IslandMapView.vue');
const GuideView = () => import('../views/GuideView.vue');

const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  // 換頁回到最上方；按上一頁則回到原本的位置
  scrollBehavior(to, from, saved) {
    // 保留的分頁要等畫面放回去之後再捲，不然會被拉回最上方
    if (saved) return new Promise(res => setTimeout(() => res(saved), 60));
    if (to.path !== from.path) return { top: 0 };
    return undefined;
  },
  routes: [
    {
      path: '/',
      redirect: '/plan'
    },
    {
      path: '/solver',
      name: 'solver',
      component: AdvancedSolver
    },
    {
      path: '/help',
      name: 'help',
      component: HelpView
    },
    {
      path: '/pat/:share',
      name: 'pattern_share',
      component: PredView
    },
    {
      path: '/pred/:data',
      name: 'predition_data',
      component: PredView
    },
    {
      path: '/pred',
      name: 'predition',
      component: PredView
    },
    {
      path: '/plan',
      name: 'plan',
      component: PlanView
    },
    {
      path: '/plan/:share',
      name: 'plan_share',
      component: PlanView
    },
    {
      path: '/animals',
      name: 'animals',
      component: AnimalView
    },
    {
      path: '/map',
      name: 'map',
      component: IslandMapView
    },
    {
      path: '/guide',
      name: 'guide',
      component: GuideView
    },
    {
      path: '/setting',
      name: 'setting',
      component: Setting
    }
  ]
})

// 首頁載入完成後，趁瀏覽器空閒時先下載其他分頁，第一次點進去就不用等
const prefetch: Array<() => Promise<unknown>> = [AdvancedSolver, HelpView, PredView, Setting, AnimalView, IslandMapView, GuideView];
const idle = (cb: () => void) =>
  ("requestIdleCallback" in window ? (window as any).requestIdleCallback(cb, { timeout: 4000 }) : setTimeout(cb, 2500));
window.addEventListener("load", () => {
  idle(() => {
    prefetch.reduce((p, f) => p.then(() => f()).catch(() => undefined), Promise.resolve() as Promise<unknown>);
  });
});

export default router
