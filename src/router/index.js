// src/router/index.js
import { createRouter, createWebHistory } from 'vue-router'
import Login from '@/pages/Login.vue'
import Home from '@/pages/Home.vue'
/* import Home from '@/pages/Home.vue'
import Usuarios from '@/pages/Usuarios.vue'
import Telas from '@/pages/Telas.vue' */
import { useAuthStore } from '@/stores/auth'
import Register from '@/pages/Register.vue'

const routes = [
  { path: '/', component: Home, meta: { requiresAuth: true } },
  { path: '/login', component: Login },
  { path: '/register', component: Register },
  { path: '/:pathMatch(.*)*', redirect: '/' }
/*   { path: '/', component: Home, meta: { requiresAuth: true } },
  { path: '/usuarios', component: Usuarios, meta: { requiresAuth: true } },
  { path: '/telas', component: Telas, meta: { requiresAuth: true } } */
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  const auth = useAuthStore()
  if (to.meta.requiresAuth && !auth.isAuthenticated) return next('/login')

  if (to.meta.screenKey) {
    const action = to.meta.action || 'Ler'
    const hasAccess = action === 'Ler'
      ? auth.hasScreenAccess(to.meta.screenKey)
      : auth.hasActionPermission(to.meta.screenKey, action)

    if (!hasAccess) return next('/')
  }

  next()
})

export default router
