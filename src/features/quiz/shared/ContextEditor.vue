<script setup lang="ts">
import { ref, reactive } from "vue"
import { useMyQuiz } from "@/features/quiz/myQuiz/store.ts";
import type { ContextIn } from "@/features/quiz/types.ts"
import DocIcon from "@iconify-vue/solar/document-text-linear"

const props = defineProps<{
  quiz_id: number
  order: number
  /** Если передан — режим редактирования */
  context?: ContextIn
}>()

const emit = defineEmits<{
  saved: [context: ContextIn]
  cancelled: []
}>()

const quizStore = useMyQuiz()
const loading = ref(false)
const error = ref("")
const isEdit = !!props.context

const form = reactive({
  title: props.context?.title ?? "",
  text:  props.context?.text  ?? "",
  rule:  props.context?.rule  ?? "",
})

async function submit() {
  if (!form.title.trim() || !form.text.trim()) {
    error.value = "Заполните название и текст контекста"
    return
  }
  error.value = ""
  loading.value = true
  try {
    let result: ContextIn
    if (isEdit && props.context) {
      result = await quizStore.updateContext({
        id:    props.context.id,
        title: form.title.trim(),
        text:  form.text.trim(),
        rule:  form.rule.trim() || undefined,
      })
    } else {
      result = await quizStore.createContext({
        quiz_id: props.quiz_id,
        title:   form.title.trim(),
        text:    form.text.trim(),
        rule:    form.rule.trim() || undefined,
        order:   props.order,
      })
    }
    emit("saved", result)
  } catch (e: any) {
    error.value = e?.response?.data?.detail ?? e?.message ?? "Ошибка при сохранении"
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <form class="ce" @submit.prevent="submit">
    <div class="ce__head">
      <span class="ui-tile-icon ce__icon"><DocIcon /></span>
      <div>
        <p class="ce__title">{{ isEdit ? "Редактировать контекст" : "Новый контекст" }}</p>
        <p class="ce__sub">Общий текст, который ученик видит перед группой вопросов</p>
      </div>
    </div>

    <label class="ce__field">
      <span class="ce__label">Название <span class="ce__req">*</span></span>
      <input
          class="ui-input ce__input"
          v-model="form.title"
          type="text"
          placeholder="Например: Прочитайте текст и ответьте на вопросы"
          :disabled="loading"
      />
    </label>

    <label class="ce__field">
      <span class="ce__label">Текст контекста <span class="ce__req">*</span></span>
      <textarea
          class="ui-input ce__textarea"
          v-model="form.text"
          rows="5"
          placeholder="Текст, который будет показан перед группой вопросов"
          :disabled="loading"
      />
    </label>

    <label class="ce__field">
      <span class="ce__label">Правило <span class="ce__optional">необязательно</span></span>
      <input
          class="ui-input ce__input"
          v-model="form.rule"
          type="text"
          placeholder="Например: Выберите один правильный ответ"
          :disabled="loading"
      />
    </label>

    <p v-if="error" class="ce__error">{{ error }}</p>

    <div class="ce__actions">
      <button
          class="ui-btn ui-btn--secondary ui-btn--sm"
          type="button"
          @click="emit('cancelled')"
          :disabled="loading"
      >Отмена</button>
      <button
          class="ui-btn ui-btn--primary ui-btn--sm"
          type="submit"
          :disabled="loading || !form.title.trim() || !form.text.trim()"
      >{{ loading ? "Сохранение…" : (isEdit ? "Сохранить" : "Создать контекст") }}</button>
    </div>
  </form>
</template>

<style scoped lang="scss">
.ce {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 14px 12px 12px;
  animation: ce-in 0.18s ease;

  @keyframes ce-in {
    from { opacity: 0; transform: translateY(4px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  &__head { display: flex; align-items: center; gap: 12px; }
  &__icon { width: 40px; height: 40px; font-size: 20px; background: var(--c-teal-tint); color: var(--c-teal-600); }
  &__title { margin: 0; font-size: 16px; font-weight: 800; color: var(--c-navy-900); }
  &__sub { margin: 2px 0 0; font-size: 13px; color: var(--c-muted); }

  &__field { display: flex; flex-direction: column; gap: 6px; }
  &__label { font-size: 13px; font-weight: 700; color: var(--c-navy-900); }
  &__req { color: var(--c-danger); }
  &__optional { margin-left: 4px; font-size: 12px; font-weight: 500; color: var(--c-muted); }

  &__input { min-height: 42px; border-radius: var(--r-xs); padding: 0 14px; font-size: 14px; }
  &__textarea {
    min-height: 120px;
    padding: 12px 14px;
    border-radius: var(--r-sm);
    font-size: 14px;
    line-height: 1.55;
    resize: vertical;
  }
  &__input:disabled, &__textarea:disabled { opacity: 0.55; cursor: not-allowed; }

  &__error {
    margin: 0;
    padding: 10px 14px;
    border-radius: var(--r-xs);
    background: var(--c-danger-tint);
    color: var(--c-danger);
    font-size: 13px;
    font-weight: 600;
  }

  &__actions { display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap; }
}
</style>
