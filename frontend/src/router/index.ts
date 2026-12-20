import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import { useAuthStore } from '@/stores/authStore';

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView
    },
    {
      path: '/historico',
      name: 'historico',
      component: () => import('../views/HistoricoView.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/historico/:id',
      name: 'detalhe-analise',
      component: () => import('../views/DetalheAnaliseView.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/LoginView.vue')
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('../views/RegisterView.vue')
    },
    {
      path: '/analise',
      name: 'analise',
      component: () => import('../views/AnaliseView.vue'),
      meta: { requiresAuth: true }
    }
  ]
});

router.beforeEach((to, _from, next) => {
  const authStore = useAuthStore();
  const isTokenValid = authStore.isTokenValid();

  const authRoutes = ['login', 'register'];

  if (to.meta.requiresAuth) {
    if (!isTokenValid) {
      authStore.clearAuth();
      next({ name: 'login' });
    } else {
      next();
    }
  } else if (authRoutes.includes(to.name as string) && isTokenValid) {
    next({ name: 'home' });
  } else {
    next();
  }
});

export default router;
