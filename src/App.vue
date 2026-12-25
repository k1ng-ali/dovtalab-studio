<script setup lang="ts">
import Accessdenied from "@/pages/Accessdenied.vue";
import Navigator from "@/features/navigator/Navigator.vue";
import NotificationBell from "@/features/notifications/NotificationBell.vue";
import {useUser} from "@/features/user/store.ts"
import {computed, onMounted, ref, watch} from "vue"
import {useAuthStore} from "@/features/auth/store.ts";
import {useRouter} from "vue-router";
import {http} from "@/shared/api/http.ts"
import {useTelegramEnv} from "@/features/auth/composables/useTelegramEnv.ts";

const user = useUser();

const is_creator = computed(() => user.isCreator)
const { isTelegramEnv, getInitData } = useTelegramEnv()


const authStore = useAuthStore()
const router = useRouter()

// Адрес, с которым открыли студию: пока вход не восстановлен, гвард уводит с него на /auth.
// Без hash: в Telegram в нём лежат данные входа.
const start = router.resolve(router.options.history.location)
const startPath = ['auth', 'creator-required'].includes(String(start.name))
    ? '/'
    : { path: start.path, query: start.query }

// 'loading' | 'ok' | 'error'
const appState = ref<'loading' | 'ok' | 'error' | 'auth'>('loading')

// ── Debug log ──────────────────────────────────────────────────

// ───────────────────────────────────────────────────────────────

watch(() => authStore.isAuthenticated, (authenticated) => {
  if (authenticated) {
    appState.value = 'ok'
  }
})

onMounted(async () => {
  // 0. Dev bypass
  if (import.meta.env.VITE_DEV_MODE === 'true') {
    try {

      const { data } = await http.post('/auth/dev-login', {user_id: 3})
      authStore.accessToken = data.access_token
      authStore.status = 'authenticated'
      appState.value = 'ok'
      await user.fetchProfile()
      await router.replace(startPath)
    } catch {
      appState.value = 'auth'
    }
    return
  }

  // 0. Вернулись с мобильного редиректа Telegram OAuth
  const redirectCode = sessionStorage.getItem('tg_auth_code')
  const redirectState = sessionStorage.getItem('tg_auth_state_returned')
  const savedState = sessionStorage.getItem('tg_auth_state')

  if (redirectCode) {
    sessionStorage.removeItem('tg_auth_code')
    sessionStorage.removeItem('tg_auth_state_returned')
    sessionStorage.removeItem('tg_auth_state')

    if (redirectState !== savedState) {
      appState.value = 'auth'  // State mismatch — показать экран входа
    } else {
      const nonce = sessionStorage.getItem('tg_auth_nonce') ?? ''
      const codeVerifier = sessionStorage.getItem('tg_code_verifier') ?? ''
      sessionStorage.removeItem('tg_auth_nonce')
      sessionStorage.removeItem('tg_code_verifier')

      try {
        await authStore.loginWithTelegram({
          code: redirectCode,
          nonce,
          code_verifier: codeVerifier,
          redirect_uri: import.meta.env.VITE_TELEGRAM_REDIRECT_URI,
        })
        await user.fetchProfile()
        appState.value = 'ok'
        await router.push('/')
      } catch {
        appState.value = 'auth'
      }
    }
    return
  }

  // 1. Уже есть accessToken в памяти
  if (authStore.accessToken) {
    await user.fetchProfile()
    appState.value = 'ok'
    await router.replace(startPath)
    return
  }

  // 2. Telegram Mini App — initData есть, сразу логиним
  if (isTelegramEnv) {
    const initData = getInitData()!
    try {
      await authStore.login(initData)
      await user.fetchProfile()
      appState.value = 'ok'
      await router.replace(startPath)
    } catch {
      appState.value = 'error'
    }
    return
  }

  // 3. Обычный браузер — пробуем тихий рефреш (есть кука)
  try {
    await authStore.refresh()
    await user.fetchProfile()
    appState.value = 'ok'
    await router.replace(startPath)
    return
  } catch {
    appState.value = 'auth'  // показываем кнопку виджета
  }


  // 4. Обычный браузер → показываем Auth с кнопкой виджета
  appState.value = 'auth'
})
</script>

<template>
  <Accessdenied v-if="!is_creator && appState === 'ok'"
                class="accessdenied"
  />
  <NotificationBell v-if="appState === 'ok' && is_creator" class="notification-bell" />
  <Navigator />
  <div class="layout">
    <main class="content">
      <router-view />
    </main>
  </div>
</template>

<style scoped>
.layout {
  display: flex;
  min-height: 100vh;
  width: 100%;
}

.content {
  display: flex;
  width: 100%;
  box-sizing: border-box;
  padding: calc(var(--sat) + 16px) 14px calc(var(--sab) + 110px);
  overflow-x: hidden;
}

@media (min-width: 1024px) {
  .layout { padding-left: calc(var(--sidebar-w) + 18px); box-sizing: border-box; }
  .content { padding: 24px 28px 48px; }
}

.notification-bell {
  position: fixed;
  top: calc(var(--sat) + 14px);
  right: 14px;
  z-index: 120;
}

@media (min-width: 1024px) {
  .notification-bell { top: 22px; right: 26px; }
}
</style>
