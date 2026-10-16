<script setup lang="ts">
import { useAuthStore } from "@/features/auth/store.ts";
import { useUser } from "@/features/user/store.ts";
import { useRouter } from "vue-router";
import { ref } from "vue";
import PaletteIcon from "@iconify-vue/solar/pallete-2-linear"
import CheckIcon from "@iconify-vue/solar/check-circle-linear"
import { http } from "@/shared/api/http.ts";

const auth = useAuthStore();
const user = useUser();
const router = useRouter();
const activating = ref(false);
const error = ref('');
const success = ref(false);

const activateCreator = async () => {
  activating.value = true;
  error.value = '';
  try {
    await http.post('/subscription/activate', null, { params: { plan: 'creator' } });
    await user.fetchProfile();
    if (user.isCreator) {
      success.value = true;
      setTimeout(() => router.push('/my-quizzes'), 800);
    } else {
      error.value = 'Подписка активирована, но роль ещё не применилась. Попробуйте ещё раз.';
    }
  } catch (e: any) {
    error.value = e.response?.data?.detail || 'Не удалось оформить подписку';
  } finally {
    activating.value = false;
  }
};

const logout = () => {
  auth.logout();
  user.$reset();
  router.push("/auth");
};
</script>

<template>
  <div class="gate">
    <div class="gate__card">
      <span class="gate__icon"><PaletteIcon /></span>
      <h2 class="gate__title">Dovtalab Studio</h2>
      <p class="gate__desc">Для создания тестов нужна подписка <span class="ui-chip ui-chip--teal">Creator</span></p>

      <div class="gate__promo">
        <span class="ui-chip ui-chip--success">Бесплатно</span>
        <p>Подписка Creator сейчас доступна со скидкой <strong>100%</strong> — оформите бесплатно прямо сейчас.</p>
      </div>

      <div class="gate__actions">
        <button class="ui-btn ui-btn--primary ui-btn--block" type="button" :disabled="activating" @click="activateCreator">
          {{ activating ? 'Оформляем...' : 'Оформить бесплатно' }}
        </button>
        <button class="ui-btn ui-btn--ghost ui-btn--block" type="button" @click="logout">Выйти</button>
      </div>

      <p v-if="error" class="gate__error">{{ error }}</p>
      <p v-if="success" class="gate__success"><CheckIcon />Подписка активна! Перенаправляем...</p>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use "@/shared/styles/gate";
</style>
