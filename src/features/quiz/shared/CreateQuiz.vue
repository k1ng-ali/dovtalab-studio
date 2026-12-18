<script setup lang="ts">
// Создание теста: название, описание, язык, лимит времени. Вопросы добавляются уже на странице теста.
import { reactive, ref } from "vue"
import { useQuiz } from "@/features/quiz/store.ts"
import type { QuizOut } from "@/features/quiz/types.ts"
import { useRouter } from "vue-router"
import BackIcon from "@iconify-vue/solar/alt-arrow-left-linear"
import TimerIcon from "@iconify-vue/solar/stopwatch-linear"
import AddIcon from "@iconify-vue/solar/add-circle-linear"
import LangIcon from "@iconify-vue/solar/global-linear"
import { QUIZ_LANGUAGES } from "@/features/quiz/languages.ts"
import {useMessage} from "@/shared/alerts/useMessage.ts";
const messageStore = useMessage();

const quizStore = useQuiz()
const router = useRouter()
const loading = ref(false)
const error = ref("")

const form = reactive<QuizOut>({
  title:       "",
  description: "",
  time_limit:  0,
  language:    null,
})

const isValid = () => form.title.trim() && form.description.trim() && form.language

async function submit() {
  if (!isValid() || loading.value) return
  error.value = ""
  loading.value = true
  const ms = messageStore.loading("Создание...")
  try {
    const quiz = await quizStore.uploadQuiz(form)
    if (quiz) {
      await router.push({ name: "quiz-info", params: { quiz_id: quiz.id } })
      ms.then(() => messageStore.success("Создано успешно", 3))
    }
  } catch (e: any) {
    error.value = e?.response?.data?.detail ?? e?.message ?? "Ошибка при создании"
    ms.then(() => messageStore.error("Неизвестная ошибка", 3))
  } finally {
    loading.value = false
  }
}

// Форматирование лимита времени для отображения
function formatTime(seconds: number): string {
  if (!seconds) return ""
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  if (m && s) return `${m} мин ${s} сек`
  if (m) return `${m} мин`
  return `${s} сек`
}

// Быстрые пресеты времени
const presets = [
  { label: "5 мин",  value: 300  },
  { label: "15 мин", value: 900  },
  { label: "30 мин", value: 1800 },
  { label: "1 час",  value: 3600 },
]
</script>

<template>
  <div class="cq">

    <div class="cq__head">
      <button class="ui-icon-btn" type="button" title="Назад" @click="router.back()"><BackIcon /></button>
      <div>
        <h1 class="cq__title">Новый тест</h1>
        <p class="cq__sub">Название и описание увидят ученики. Вопросы добавите на следующем шаге.</p>
      </div>
    </div>

    <form class="ui-card cq__form" @submit.prevent="submit">

      <label class="cq__field">
        <span class="cq__label">Название <span class="cq__req">*</span></span>
        <input
            class="ui-input cq__input"
            v-model="form.title"
            type="text"
            placeholder="Например: История России XIX века"
            :disabled="loading"
            maxlength="120"
        />
        <span class="cq__counter">{{ form.title.length }}/120</span>
      </label>

      <label class="cq__field">
        <span class="cq__label">Описание <span class="cq__req">*</span></span>
        <textarea
            class="ui-input cq__textarea"
            v-model="form.description"
            rows="4"
            placeholder="Кратко опишите тему и цель теста"
            :disabled="loading"
            maxlength="500"
        />
        <span class="cq__counter">{{ form.description.length }}/500</span>
      </label>

      <div class="cq__field">
        <span class="cq__label"><LangIcon /> Язык вопросов <span class="cq__req">*</span></span>
        <div class="cq__presets">
          <button
              v-for="l in QUIZ_LANGUAGES" :key="l.value"
              type="button"
              class="cq__preset"
              :class="{ active: form.language === l.value }"
              :disabled="loading"
              @click="form.language = l.value"
          >{{ l.label }}</button>
        </div>
      </div>

      <div class="cq__field">
        <span class="cq__label"><TimerIcon /> Лимит времени <span class="cq__optional">необязательно</span></span>

        <div class="cq__presets">
          <button
              v-for="preset in presets"
              :key="preset.value"
              type="button"
              class="cq__preset"
              :class="{ active: form.time_limit === preset.value }"
              :disabled="loading"
              @click="form.time_limit = form.time_limit === preset.value ? 0 : preset.value"
          >
            {{ preset.label }}
          </button>
        </div>

        <div class="cq__time-row">
          <input
              class="ui-input cq__time"
              v-model.number="form.time_limit"
              type="number"
              min="0"
              step="60"
              placeholder="0"
              :disabled="loading"
          />
          <span class="cq__muted">сек</span>
          <span class="cq__hint" v-if="form.time_limit > 0">= {{ formatTime(form.time_limit) }}</span>
          <span class="cq__muted" v-else>без ограничений</span>
        </div>
      </div>

      <p class="cq__error" v-if="error">{{ error }}</p>

      <button class="ui-btn ui-btn--primary ui-btn--block" type="submit" :disabled="!isValid() || loading">
        <span v-if="loading" class="cq__spinner" />
        <AddIcon v-else />
        <span>{{ loading ? "Создание…" : "Создать тест" }}</span>
      </button>

    </form>
  </div>
</template>

<style scoped lang="scss">
.cq {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
  max-width: 600px;
  margin: 0 auto;
  box-sizing: border-box;

  &__head { display: flex; align-items: flex-start; gap: 12px; }
  &__title { margin: 2px 0 4px; font-size: var(--fs-h1); font-weight: 800; color: var(--c-navy-900); }
  &__sub { margin: 0; font-size: 14px; line-height: 1.45; color: var(--c-muted); }

  &__form { display: flex; flex-direction: column; gap: 18px; padding: 20px 18px; }

  &__field { position: relative; display: flex; flex-direction: column; gap: 8px; }

  &__label {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    font-weight: 700;
    color: var(--c-navy-900);

    svg { font-size: 16px; color: var(--c-teal-600); }
  }
  &__req { color: var(--c-danger); }
  &__optional { font-size: 12px; font-weight: 500; color: var(--c-muted); }

  &__input { padding-right: 64px; }
  &__textarea { min-height: 110px; resize: vertical; line-height: 1.5; padding-top: 12px; padding-bottom: 24px; }

  &__counter {
    position: absolute;
    right: 14px;
    bottom: 8px;
    font-size: 11px;
    color: var(--c-muted-2);
    pointer-events: none;
  }
  &__input + &__counter { bottom: 15px; }

  &__presets { display: flex; flex-wrap: wrap; gap: 8px; }
  &__preset {
    padding: 8px 16px;
    border: none;
    border-radius: var(--r-pill);
    background: rgba(23, 46, 74, 0.05);
    color: var(--c-ink-2);
    font-family: inherit;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s;

    &.active { background: var(--c-teal-tint); color: var(--c-teal-600); box-shadow: inset 0 0 0 1.5px var(--c-teal-600); }
    &:active:not(:disabled) { transform: scale(0.96); }
    &:disabled { opacity: 0.45; cursor: not-allowed; }
  }

  &__time-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  &__time { width: 110px; flex-shrink: 0; }
  &__muted { font-size: 13px; color: var(--c-muted); }
  &__hint { font-size: 13px; font-weight: 700; color: var(--c-teal-600); }

  &__error {
    margin: 0;
    padding: 10px 14px;
    border-radius: var(--r-md);
    background: var(--c-danger-tint);
    color: var(--c-danger);
    font-size: 13px;
    font-weight: 600;
  }

  &__spinner {
    width: 18px;
    height: 18px;
    border: 2px solid rgba(255, 255, 255, 0.35);
    border-top-color: #FFFFFF;
    border-radius: 50%;
    animation: cq-spin 0.7s linear infinite;
  }
}

@keyframes cq-spin { to { transform: rotate(360deg); } }
</style>
