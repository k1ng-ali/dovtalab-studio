<script setup lang="ts">
import { useUser } from '@/features/user/store'
import { useRouter } from 'vue-router'
import { ref } from 'vue'
import PaletteIcon from "@iconify-vue/solar/pallete-2-linear"
import CheckIcon from "@iconify-vue/solar/check-circle-linear"
import RefreshIcon from "@iconify-vue/solar/refresh-linear"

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
  <div class="gate">
    <div class="gate__card">
      <span class="gate__icon"><PaletteIcon /></span>
      <h1 class="gate__title">Dovtalab Studio</h1>
      <p class="gate__desc">Для создания тестов нужна подписка <strong>Creator</strong>.</p>

      <div class="gate__promo">
        <span class="ui-chip ui-chip--success">Бесплатно</span>
        <p>Сейчас подписка Creator доступна со скидкой <strong>100%</strong> — оформите бесплатно на платформе.</p>
      </div>

      <div class="gate__actions">
        <button class="ui-btn ui-btn--primary ui-btn--block" type="button" @click="goToApp">
          Оформить на dovtalab.app
        </button>
        <button class="ui-btn ui-btn--secondary ui-btn--block" type="button" :disabled="activating" @click="recheck">
          <RefreshIcon />{{ activating ? 'Проверяю...' : 'Проверить подписку' }}
        </button>
      </div>

      <p v-if="error" class="gate__error">{{ error }}</p>
      <p v-if="success" class="gate__success"><CheckIcon />Подписка активна! Перенаправляем...</p>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use "@/shared/styles/gate";
</style>
