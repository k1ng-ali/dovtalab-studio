<script setup lang="ts">
import { useAuthStore } from "@/features/auth/store.ts";
import { useUser } from "@/features/user/store.ts";
import { useRouter } from "vue-router";
import { ref } from "vue";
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
  <div class="container">
    <div class="wrapper">
      <div class="lock-icon">🎨</div>
      <h2 class="title">Dovtalab Studio</h2>
      <p class="message">
        Для создания квизов нужна подписка <span class="badge creator">✦ Creator</span>
      </p>

      <div class="promo">
        <span class="promo-badge">🎉 Бесплатно</span>
        <p class="promo-text">
          Подписка Creator сейчас доступна со скидкой <strong>100%</strong> — оформите бесплатно прямо сейчас.
        </p>
      </div>

      <div class="actions">
        <button class="btn-primary" :disabled="activating" @click="activateCreator">
          {{ activating ? '⏳ Оформляем...' : '✨ Оформить бесплатно' }}
        </button>
        <button class="btn-logout" @click="logout">Выйти</button>
      </div>

      <p v-if="error" class="error">{{ error }}</p>
      <p v-if="success" class="success">✅ Подписка активна! Перенаправляем...</p>
    </div>
  </div>
</template>

<style scoped lang="scss">
.container {
  display: flex;
  position: fixed;
  justify-content: center;
  align-items: center;
  width: calc(100% - 40px);
  padding: 20px;
  height: 100vh;
  background: transparent;
  z-index: 90;
}

.wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 40px 32px;
  background: white;
  color: var(--c-ink);
  border-radius: 24px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.08);
  text-align: center;
  max-width: 420px;
  width: 100%;
}

.lock-icon {
  font-size: 48px;
}

.title {
  color: var(--c-navy-900);
  font-size: 22px;
  font-weight: 700;
  margin: 0;
}

.message {
  color: var(--c-muted);
  font-size: 15px;
  margin: 0;
  line-height: 1.5;
}

.badge {
  display: inline-block;
  padding: 3px 10px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 700;

  &.creator {
    background: rgba(78, 190, 194, 0.18);
    color: var(--c-navy-900);
    border: 1px solid rgba(78, 190, 194, 0.4);
  }
}

.promo {
  width: 100%;
  padding: 16px;
  background: rgba(78, 190, 194, 0.06);
  border: 1.5px solid rgba(78, 190, 194, 0.25);
  border-radius: 16px;
  text-align: left;
}

.promo-badge {
  font-size: 12px;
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
  margin-top: 4px;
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
  &:disabled { opacity: 0.6; cursor: wait; }
}

.btn-logout {
  width: 100%;
  padding: 10px;
  background: transparent;
  color: var(--c-muted-2);
  border: none;
  font-size: 13px;
  cursor: pointer;
  font-family: inherit;

  &:hover { color: var(--c-muted); }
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
