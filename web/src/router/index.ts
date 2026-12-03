import { createRouter, createWebHashHistory } from 'vue-router'
import AdvancedSolver from '../views/AdvancedSolver.vue';
import HelpView from '../views/HelpView.vue';
import PredView from '../views/DemandPredition.vue';
import Setting from '../views/SettingView.vue';
import PlanView from '../views/PlanView.vue';
import AnimalView from '../views/AnimalView.vue';
import IslandMapView from '../views/IslandMapView.vue';
import GuideView from '../views/GuideView.vue';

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
