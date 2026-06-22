import { createRouter, createWebHashHistory } from 'vue-router'
import { auth } from '../lib/apiClient'
import HolidayManage from '../pages/HolidayManage.vue'
import Login from '../pages/Login.vue'
import Register from '../pages/Register.vue'
import ShiftMarket from '../pages/ShiftMarket.vue'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: Login,
    meta: { requiresAuth: false }
  },
  {
    path: '/register',
    name: 'Register',
    component: Register,
    meta: { requiresAuth: false }
  },
  {
    path: '/',
    component: () => import('../layouts/MainLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        name: 'Dashboard',
        component: () => import('../pages/Dashboard.vue')
      },
      {
        path: 'roster',
        name: 'RosterGrid',
        component: () => import('../pages/RosterGrid.vue')
      },
      {
        path: 'staff',
        name: 'StaffManage',
        component: () => import('../pages/StaffManage.vue')
      },
      {
        path: 'positions',
        name: 'PositionManage',
        component: () => import('../pages/PositionManage.vue')
      },
      {
        path: 'holidays',
        name: 'HolidayManage',
        component: HolidayManage
      },
      {
        path: 'shifts',
        name: 'ShiftManage',
        component: () => import('../pages/ShiftManage.vue')
      },
      {
        path: 'report',
        name: 'SummaryReport',
        component: () => import('../pages/SummaryReport.vue')
      },
      {
        path: 'summary',
        name: 'SummaryReportAlias',
        component: () => import('../pages/SummaryReport.vue')
      },
      {
        path: 'market',
        name: 'ShiftMarket',
        component: ShiftMarket
      },
      {
        path: 'logs',
        name: 'ActivityLogs',
        component: () => import('../pages/ActivityLogs.vue'),
        meta: { requiresAdmin: true }
      },
      {
        path: 'myschedule',
        name: 'MySchedule',
        component: () => import('../pages/MySchedule.vue')
      }
    ]
  }
]

const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes
})

// Navigation Guard
router.beforeEach(async (to, from, next) => {
  const session = auth.getSession()
  
  const requiresAuth = to.matched.some(record => record.meta.requiresAuth)

  if (requiresAuth && !session) {
    next('/login')
  } else if (to.path === '/login' && session) {
    next('/')
  } else {
    next()
  }
})

export default router
