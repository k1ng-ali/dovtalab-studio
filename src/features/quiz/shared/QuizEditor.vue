<script setup lang="ts">
import { ref, reactive } from "vue"
import { useQuiz } from "@/features/quiz/store.ts"
import type { QuizIn } from "@/features/quiz/types.ts"
import TimerIcon from "@iconify-vue/solar/stopwatch-linear"
import LangIcon from "@iconify-vue/solar/global-linear"
import { QUIZ_LANGUAGES } from "@/features/quiz/languages.ts"

const props = defineProps<{ quiz: QuizIn }>()

const emit = defineEmits<{
  saved:     [quiz: QuizIn]
  cancelled: []
}>()

const quizStore = useQuiz()
const loading   = ref(false)
const error     = ref("")

const form = reactive({
  title:       props.quiz.title,
  description: props.quiz.description,
  time_limit:  props.quiz.time_limit,
  language:    props.quiz.language ?? null,
})

const presets = [
  { label: "5 мин",  value: 300  },
  { label: "15 мин", value: 900  },
  { label: "30 мин", value: 1800 },
  { label: "1 час",  value: 3600 },
]

function formatTime(s: number) {
  if (!s) return ""
  const m = Math.floor(s / 60), sec = s % 60
  if (m && sec) return `${m} мин ${sec} сек`
  if (m)        return `${m} мин`
  return `${sec} сек`
}

async function submit() {
  if (!form.title.trim()) { error.value = "Название не может быть пустым"; return }
  error.value = ""
  loading.value = true
  try {
    const updated = await quizStore.updateQuiz({
      id:          props.quiz.id,
      title:       form.title.trim(),
      description: form.description.trim(),
      time_limit:  form.time_limit,
      ...(form.language ? { language: form.language } : {}),
    })
    emit("saved", updated)
  } catch (e: any) {
    error.value = e?.response?.data?.detail ?? e?.message ?? "Ошибка при сохранении"
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <form class="qed" @submit.prevent="submit">

    <p class="qed__heading">Редактирование теста</p>

    <label class="qed__field">
      <span class="qed__label">Название</span>
      <input
          class="ui-input qed__input"
          v-model="form.title"
          type="text"
          placeholder="Название теста"
          :disabled="loading"
          maxlength="120"
      />
    </label>

    <label class="qed__field">
      <span class="qed__label">Описание</span>
      <textarea
          class="ui-input qed__textarea"
          v-model="form.description"
          rows="3"
          placeholder="Описание"
          :disabled="loading"
          maxlength="500"
      />
    </label>

    <div class="qed__field">
      <span class="qed__label"><LangIcon /> Язык вопросов</span>
      <div class="qed__presets">
        <button
            v-for="l in QUIZ_LANGUAGES" :key="l.value"
            type="button"
            class="qed__preset"
            :class="{ active: form.language === l.value }"
            :disabled="loading"
            @click="form.language = l.value"
        >{{ l.label }}</button>
      </div>
    </div>

    <div class="qed__field">
      <span class="qed__label"><TimerIcon /> Лимит времени <span class="qed__optional">необязательно</span></span>
      <div class="qed__presets">
        <button
            v-for="p in presets" :key="p.value"
            type="button"
            class="qed__preset"
            :class="{ active: form.time_limit === p.value }"
            :disabled="loading"
            @click="form.time_limit = form.time_limit === p.value ? 0 : p.value"
        >{{ p.label }}</button>
      </div>
      <div class="qed__time-row">
        <input
            class="ui-input qed__input qed__input--short"
            v-model.number="form.time_limit"
            type="number" min="0" step="60"
            :disabled="loading"
        />
        <span class="qed__muted">сек</span>
        <span class="qed__hint" v-if="form.time_limit > 0">= {{ formatTime(form.time_limit) }}</span>
        <span class="qed__muted" v-else>без ограничений</span>
      </div>
    </div>

    <p class="qed__error" v-if="error">{{ error }}</p>

    <div class="qed__actions">
      <button class="ui-btn ui-btn--secondary ui-btn--sm" type="button" @click="emit('cancelled')" :disabled="loading">
        Отмена
      </button>
      <button class="ui-btn ui-btn--primary ui-btn--sm" type="submit" :disabled="loading || !form.title.trim()">
        <span v-if="loading" class="qed__spinner" />
        {{ loading ? "Сохранение…" : "Сохранить" }}
      </button>
    </div>

  </form>
</template>

<style scoped lang="scss">
.qed {
  display: flex;
  flex-direction: column;
  gap: 14px;
  animation: qed-in 0.18s ease;

  @keyframes qed-in {
    from { opacity: 0; transform: translateY(4px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  &__heading { margin: 0; font-size: 17px; font-weight: 800; color: var(--c-navy-900); }

  &__field { display: flex; flex-direction: column; gap: 8px; }

  &__label {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    font-weight: 700;
    color: var(--c-navy-900);

    svg { font-size: 16px; color: var(--c-teal-600); }
  }
  &__optional { font-size: 12px; font-weight: 500; color: var(--c-muted); }

  &__input { min-height: 42px; border-radius: var(--r-xs); padding: 0 14px; font-size: 14px; }
  &__input--short { width: 100px; }
  &__textarea {
    min-height: 90px;
    padding: 12px 14px;
    border-radius: var(--r-sm);
    font-size: 14px;
    line-height: 1.5;
    resize: vertical;
  }
  &__input:disabled, &__textarea:disabled { opacity: 0.55; cursor: not-allowed; }

  &__presets { display: flex; flex-wrap: wrap; gap: 6px; }
  &__preset {
    padding: 7px 14px;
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
    &:disabled { opacity: 0.45; cursor: not-allowed; }
  }

  &__time-row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
  &__muted { font-size: 13px; color: var(--c-muted); }
  &__hint { font-size: 13px; font-weight: 700; color: var(--c-teal-600); }

  &__error {
    margin: 0;
    padding: 10px 14px;
    border-radius: var(--r-xs);
    background: var(--c-danger-tint);
    color: var(--c-danger);
    font-size: 13px;
    font-weight: 600;
  }

  &__actions { display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 8px; }

  &__spinner {
    width: 14px;
    height: 14px;
    border: 2px solid rgba(255, 255, 255, 0.35);
    border-top-color: #FFFFFF;
    border-radius: 50%;
    animation: qed-spin 0.7s linear infinite;
  }
}

@keyframes qed-spin { to { transform: rotate(360deg); } }
</style>
