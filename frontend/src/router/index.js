import { createRouter, createWebHistory } from 'vue-router'
import { useTaskStore } from '../stores/taskStore'
import DashboardView from '../views/DashboardView.vue'
import LoginView from '../views/LoginView.vue'
import RegisterView from '../views/RegisterView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'dashboard',
      component: DashboardView,
      meta: { requiresAuth: true } // solo logueados entran acá
    },
    {
      path: '/login',
      name: 'login',
      component: LoginView
    },
    {
      path: '/register',
      name: 'register',
      component: RegisterView
    }
  ]
})

// controlamos que si la ruta pide autenticacion y no tiene token, mande al login
router.beforeEach((to) => {
  const store = useTaskStore()
  if (to.meta.requiresAuth && !store.isAuthenticated) {
    return { name: 'login' }
  }
  return true
})

export default router
