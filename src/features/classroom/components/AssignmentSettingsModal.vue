<script setup lang="ts">
import { ref, watch } from "vue"
import Sheet from "./Sheet.vue"
import { fromLocalInput, SHOW_ANSWERS_LABELS, toLocalInput } from "../format"
import type { Assignment, AssignmentUpdate, ShowAnswers } from "../types"

const props = defineProps<{
  show: boolean
  assignment: Assignment | null
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'submit', payload: AssignmentUpdate): void
}>()

const title = ref("")
const description = ref("")
const dueAt = ref("")
const startsAt = ref("")
const allowLate = ref(false)
const showAnswers = ref<ShowAnswers>("after_finish")
const timeLimit = ref<number | null>(null)
const attempts = ref<number | null>(1)
const error = ref("")

watch(() => props.show, (open) => {
  const a = props.assignment
  if (!open || !a) return
  title.value = a.title
  description.value = a.description ?? ""
  dueAt.value = toLocalInput(a.due_at)
  startsAt.value = toLocalInput(a.starts_at)
  allowLate.value = a.allow_late
  showAnswers.value = a.show_answers
  timeLimit.value = a.time_limit_min
  attempts.value = a.max_attempts
  error.value = ""
})

const answerOptions = Object.entries(SHOW_ANSWERS_LABELS) as [ShowAnswers, string][]

function submit() {
  if (showAnswers.value === "after_due" && !dueAt.value) {
    error.value = "Для показа после дедлайна укажите дедлайн"
    return
  }
  emit('submit', {
    title: title.value.trim() || undefined,
    description: description.value.trim() || null,
    due_at: fromLocalInput(dueAt.value),
    starts_at: fromLocalInput(startsAt.value),
    allow_late: allowLate.value,
    show_answers: showAnswers.value,
    time_limit_min: timeLimit.value || null,
    max_attempts: attempts.value,
  })
}

defineExpose({ setError: (text: string) => { error.value = text } })
</script>

<template>
  <Sheet :show="show" title="Настройки задания" @close="emit('close')">
    <form id="assignment-settings" @submit.prevent="submit">
      <label class="field">
        <span class="field__label">Название</span>
        <input v-model="title" class="input" maxlength="200" />
      </label>
      <label class="field">
        <span class="field__label">Инструкция</span>
        <textarea v-model="description" class="input" maxlength="2000" />
      </label>
      <div class="field__row">
        <label class="field">
          <span class="field__label">Открыть с</span>
          <input v-model="startsAt" class="input" type="datetime-local" />
        </label>
        <label class="field">
          <span class="field__label">Дедлайн</span>
          <input v-model="dueAt" class="input" type="datetime-local" />
        </label>
      </div>
      <div class="field">
        <label class="switch">
          <span>Принимать после дедлайна</span>
          <input v-model="allowLate" type="checkbox" />
        </label>
      </div>
      <div class="field__row">
        <label class="field">
          <span class="field__label">Таймер, мин</span>
          <input v-model.number="timeLimit" class="input" type="number" min="1" max="600" placeholder="без таймера" />
        </label>
        <label class="field">
          <span class="field__label">Попыток</span>
          <select v-model="attempts" class="input">
            <option :value="1">1</option>
            <option :value="2">2</option>
            <option :value="3">3</option>
            <option :value="null">без ограничения</option>
          </select>
        </label>
      </div>
      <label class="field">
        <span class="field__label">Результаты ученику</span>
        <select v-model="showAnswers" class="input">
          <option v-for="[key, label] in answerOptions" :key="key" :value="key">{{ label }}</option>
        </select>
      </label>
      <p v-if="error" class="error">{{ error }}</p>
    </form>

    <template #footer>
      <button class="btn btn--ghost" type="button" @click="emit('close')">Отмена</button>
      <button class="btn btn--primary" type="submit" form="assignment-settings">Сохранить</button>
    </template>
  </Sheet>
</template>

<style scoped lang="scss">
@use "@/shared/styles/tokens" as *;
@use "./form" as *;

.error {
  margin: 0;
  padding: 10px 14px;
  border-radius: $r-md;
  background: $red-soft;
  color: $red;
  font-size: 13px;
}
</style>
