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

export default router
