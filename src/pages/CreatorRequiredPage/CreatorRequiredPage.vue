<script setup lang="ts">
import { useUser } from '@/features/user/store'
import { useRouter } from 'vue-router'
import { ref } from 'vue'

const userStore = useUser()
const router = useRouter()
const activating = ref(false)
const error = ref('')
const success = ref(false)

const APP_URL = 'https://dovtalab.app'

const goToApp = () => {
  window.open(APP_URL, '_blank')
}

// Recheck roles after user activates subscription on the platform
const recheck = async () => {
  activating.value = true
  error.value = ''
  try {
    await userStore.fetchProfile()
    if (userStore.isCreator) {
      success.value = true
      setTimeout(() => router.push('/my-quizzes'), 800)
    } else {
      error.value = 'Подписка ещё не активна. Оформите её на dovtalab.app'
    }
  } catch {
    error.value = 'Не удалось проверить статус'
  } finally {
    activating.value = false
  }
}
</script>

<template>
  <div class="page">
    <div class="card">
      <span class="icon">🎨</span>
      <h1 class="title">Dovtalab Studio</h1>
      <p class="desc">
        Для создания квизов нужна подписка <strong>Creator</strong>.
      </p>

      <div class="promo">
        <span class="promo-badge">🎉 Бесплатно</span>
        <p class="promo-text">
          Сейчас подписка Creator доступна со скидкой <strong>100%</strong> — оформите бесплатно на платформе.
        </p>
      </div>

      <div class="actions">
        <button class="btn-primary" @click="goToApp">
          Оформить на dovtalab.app
        </button>
        <button class="btn-secondary" :disabled="activating" @click="recheck">
          {{ activating ? '⏳ Проверяю...' : '🔄 Проверить подписку' }}
        </button>
      </div>

      <p v-if="error" class="error">{{ error }}</p>
      <p v-if="success" class="success">✅ Подписка активна! Перенаправляем...</p>
    </div>
  </div>
</template>

<style scoped lang="scss">
.page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: transparent;
}

.card {
  max-width: 420px;
  width: 100%;
  background: white;
  border-radius: 24px;
  padding: 40px 32px;
  text-align: center;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.08);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.icon {
  font-size: 48px;
}

.title {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
  color: var(--c-navy-900);
}

.desc {
  margin: 0;
  color: var(--c-muted);
  font-size: 15px;
  line-height: 1.5;
}

.promo {
  width: 100%;
  padding: 16px;
  background: rgba(78, 190, 194, 0.08);
  border: 1.5px solid rgba(78, 190, 194, 0.3);
  border-radius: 16px;
  text-align: left;
}

.promo-badge {
  font-size: 13px;
  font-weight: 700;
  color: #059669;
  background: rgba(16, 185, 129, 0.12);
  padding: 3px 10px;
  border-radius: 8px;
}

.promo-text {
  margin: 8px 0 0;
  font-size: 13px;
  color: #4B5563;
  line-height: 1.5;
}

.actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
  margin-top: 8px;
}

.btn-primary {
  width: 100%;
  padding: 14px;
  background: var(--grad-primary);
  color: white;
  border: none;
  border-radius: 14px;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
  font-family: inherit;
  transition: opacity 0.2s;

  &:active { opacity: 0.85; }
}

.btn-secondary {
  width: 100%;
  padding: 12px;
  background: transparent;
  color: var(--c-navy-900);
  border: 1.5px solid rgba(35, 73, 112, 0.2);
  border-radius: 14px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  font-family: inherit;

  &:disabled { opacity: 0.5; cursor: wait; }
}

.error {
  margin: 0;
  font-size: 13px;
  color: var(--c-danger);
}

.success {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: #059669;
}
</style>
