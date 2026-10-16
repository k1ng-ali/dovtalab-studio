<script setup lang="ts">
import TelegramLoginButton from "@/features/auth/TelegramLoginButton.vue";
import { useRouter } from 'vue-router'
import PhoneIcon from '@iconify-vue/solar/smartphone-linear'

const router = useRouter()

async function onSuccess() {
  await router.push('/')
}

const redirect = (url:string) => {
  window.open(url, '_blank')
}

</script>

<template>
  <div class="auth">
    <div class="auth__body">
      <div class="hero">
        <span class="hero__mark" aria-hidden="true" />
        <p class="hero__welcome">Добро пожаловать в</p>
        <h1 class="hero__brand">Dovtalab <span>Studio</span></h1>
        <p class="hero__subtitle">Создавайте тесты, ведите классы и смотрите результаты учеников</p>
      </div>

      <div class="card">
        <h2 class="card__title">Войдите в аккаунт</h2>
        <p class="card__desc">Используйте Telegram для быстрой и безопасной авторизации</p>
        <TelegramLoginButton class="auth__tg" @success="onSuccess" />
        <div class="divider"><span>или</span></div>
        <button class="ui-btn ui-btn--secondary ui-btn--block" type="button"
                @click="redirect('https://t.me/Dovtalabbot/studio')">
          <PhoneIcon />Открыть в Telegram Mini App
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.auth {
  position: fixed;
  inset: 0;
  z-index: 300;
  display: flex;
  overflow-y: auto;
  padding: calc(var(--sat) + 16px) 16px calc(var(--sab) + 16px);
  box-sizing: border-box;
  background-color: var(--c-ground);
  background-image: var(--grad-ground);

  &__body {
    width: 100%;
    max-width: 420px;
    margin: auto;
    display: flex;
    flex-direction: column;
    gap: 24px;
  }

  .auth__tg {
    width: 100%;
    height: 52px;
    border-radius: var(--r-pill);
    font-size: 16px;
    font-weight: 600;
  }
}

.hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;

  &__mark {
    width: 72px;
    height: 72px;
    margin-bottom: 16px;
    border-radius: 24px;
    background: var(--grad-brand-mark);
    box-shadow: var(--shadow-hero);
  }

  &__welcome { margin: 0; font-size: 15px; font-weight: 500; color: var(--c-muted); }

  &__brand {
    margin: 2px 0 0;
    font-size: 34px;
    font-weight: 800;
    letter-spacing: -0.5px;
    line-height: 1.15;
    color: var(--c-navy-900);

    span { color: var(--c-teal-600); }
  }

  &__subtitle { max-width: 320px; margin: 8px 0 0; font-size: 14px; line-height: 1.55; color: var(--c-muted); }
}

.card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 24px 22px;
  background: var(--glass-bg);
  -webkit-backdrop-filter: var(--glass-blur);
  backdrop-filter: var(--glass-blur);
  border: var(--glass-border);
  border-radius: var(--r-xl);
  box-shadow: var(--shadow-card);

  &__title { margin: 0; font-size: 19px; font-weight: 800; color: var(--c-navy-900); text-align: center; }
  &__desc { margin: 0 0 4px; font-size: 14px; line-height: 1.5; color: var(--c-muted); text-align: center; }

  :deep(.ui-btn svg) { font-size: 20px; }
}

.divider {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 12px;
  color: var(--c-muted-2);
  text-transform: uppercase;
  letter-spacing: 1px;

  &::before,
  &::after {
    content: '';
    flex: 1;
    height: 1px;
    background: var(--c-line-2);
  }
}
</style>
