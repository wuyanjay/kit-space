import { createRouter, createWebHistory } from 'vue-router'

import AppLayout from '@/components/AppLayout'
import HomePage from '@/pages/Home'
import { useAccountStore } from '@/stores/AccountStore'

declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean
    guestOnly?: boolean
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      component: AppLayout,
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          redirect: '/home',
        },
        {
          path: 'home',
          name: 'home',
          component: HomePage,
        },
        {
          path: 'ranking',
          name: 'ranking',
          component: () => import('@/pages/Ranking'),
        },
        {
          path: 'works/:userId?',
          name: 'works',
          component: () => import('@/pages/Works'),
        },
        {
          path: 'post/:postId?',
          name: 'post',
          component: () => import('@/pages/Post'),
        },
        {
          path: 'previewPost/:postId?',
          alias: 'preview-post/:postId?',
          name: 'previewPost',
          component: () => import('@/pages/PreviewPost'),
        },
        {
          path: 'messages',
          name: 'messages',
          component: () => import('@/pages/Messages'),
        },
        {
          path: 'setting',
          name: 'setting',
          component: () => import('@/pages/Setting'),
        },
      ],
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/pages/Login'),
      props: { mode: 'login' },
      meta: { guestOnly: true },
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('@/pages/Login'),
      props: { mode: 'register' },
      meta: { guestOnly: true },
    },
    {
      path: '/forgot-password',
      name: 'forgotPassword',
      component: () => import('@/pages/Login'),
      props: { mode: 'forgot-password' },
      meta: { guestOnly: true },
    },
    {
      path: '/reset-password',
      name: 'resetPassword',
      component: () => import('@/pages/Login'),
      props: { mode: 'reset-password' },
    },
    {
      path: '/verifyEmail',
      alias: '/verify-email',
      name: 'verifyEmail',
      component: () => import('@/pages/VerifyEmail'),
    },
  ],
  scrollBehavior: () => ({ top: 0 }),
})

router.beforeEach(async (to) => {
  const requiresAuth = to.matched.some((record) => record.meta.requiresAuth)
  const isGuestOnly = to.matched.some((record) => record.meta.guestOnly)

  if (!requiresAuth && !isGuestOnly) {
    return true
  }

  const accountStore = useAccountStore()
  await accountStore.initializeAuthenticationAction()

  if (requiresAuth && !accountStore.isAuthenticated) {
    return {
      name: 'login',
      query: { redirect: to.fullPath },
    }
  }

  if (isGuestOnly && accountStore.isAuthenticated) {
    return { name: 'home' }
  }

  return true
})

export default router
