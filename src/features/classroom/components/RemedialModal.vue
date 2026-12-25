<script setup lang="ts">
// Отработка ошибок: у каждого ученика свой набор. Источник — задание или слабая тема класса.
import { computed, ref, watch } from "vue"
import Sheet from "./Sheet.vue"
import * as api from "../api"
import { apiError, fromLocalInput, SHOW_ANSWERS_LABELS } from "../format"
import type { Assignment, RemedialPreview, RemedialSource, ShowAnswers } from "../types"

const props = defineProps<{
  show: boolean
  source: RemedialSource
  hideNames?: boolean      // на разборе экран видит весь класс
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'created', assignment: Assignment): void
}>()

const COUNTS = [5, 10, 15, 20]

// ── State ────────────────────────────────────────────────────────────────────
const count = ref(10)
const preview = ref<RemedialPreview | null>(null)
const excluded = ref(new Set<number>())
const openId = ref<number | null>(null)
const title = ref("")
const dueAt = ref("")
const showAnswers = ref<ShowAnswers>("immediately")
const isLoading = ref(false)
const isSubmitting = ref(false)
const error = ref("")

const answerOptions = Object.entries(SHOW_ANSWERS_LABELS) as [ShowAnswers, string][]

const eligible = computed(() => preview.value?.students.filter(s => !s.skip_reason) ?? [])
const chosen = computed(() => eligible.value.filter(s => !excluded.value.has(s.user_id)))
const noMistakes = computed(() => preview.value?.students.filter(s => s.skip_reason === "no_mistakes") ?? [])
const notSubmitted = computed(() => preview.value?.students.filter(s => s.skip_reason === "not_submitted") ?? [])

const mistakesIn = (s: { questions: { reason: string }[] }) => s.questions.filter(q => q.reason === "mistake").length

/** «Али, Вера» или «2 уч.», если имена на экране показывать нельзя. */
const namesOf = (list: { name: string }[]) =>
  props.hideNames ? `${list.length} уч.` : list.map(s => s.name).join(", ")

// ── Подборка ─────────────────────────────────────────────────────────────────
let request = 0

async function loadPreview() {
  const current = ++request
  isLoading.value = true
  error.value = ""
  try {
    const { data } = await api.previewRemedial(props.source, { question_count: count.value })
    if (current !== request) return
    preview.value = data
    if (!title.value) title.value = data.title
  } catch (e) {
    if (current === request) error.value = apiError(e, "Не удалось подобрать вопросы")
  } finally {
    if (current === request) isLoading.value = false
  }
}

watch(() => props.show, (open) => {
  if (!open) return
  preview.value = null
  excluded.value = new Set()
  openId.value = null
  title.value = ""
  dueAt.value = ""
  showAnswers.value = "immediately"
  if (count.value === 10) loadPreview()
  else count.value = 10
}, { immediate: true })

watch(count, loadPreview)

function toggle(id: number) {
  if (!excluded.value.delete(id)) excluded.value.add(id)
}

async function submit() {
  if (showAnswers.value === "after_due" && !dueAt.value) {
    error.value = "Для показа после дедлайна укажите дедлайн"
    return
  }
  isSubmitting.value = true
  error.value = ""
  try {
    const { data } = await api.createRemedial(props.source, {
      question_count: count.value,
      student_ids: chosen.value.map(s => s.user_id),
      title: title.value.trim() || null,
      due_at: fromLocalInput(dueAt.value),
      show_answers: showAnswers.value,
    })
    emit('created', data)
  } catch (e) {
    error.value = apiError(e)
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <Sheet :show="show" title="Дать отработку" wide @close="emit('close')">
    <p class="lead">Каждый получит свои ошибки и новые вопросы на ту же тему.</p>

    <div class="field">
      <span class="field__label">Вопросов каждому</span>
      <div class="segmented">
        <button v-for="n in COUNTS" :key="n" type="button" class="segmented__item" :class="{ active: count === n }"
                @click="count = n">{{ n }}</button>
      </div>
    </div>

    <div v-if="!preview && isLoading" class="skeleton" />

    <template v-else-if="preview">
      <p v-if="preview.pending" class="warning">
        Исходное задание ещё могут проходить: {{ preview.pending }} уч. В отработке видны правильные ответы.
      </p>

      <p v-if="!eligible.length" class="lead">Отрабатывать нечего: ошибок в сданных работах нет.</p>

      <template v-else>
        <!-- ── Кому ── -->
        <div class="field" :class="{ busy: isLoading }">
          <span class="field__label">Получат {{ chosen.length }} уч.</span>
          <ul v-if="!hideNames" class="students">
            <li v-for="s in eligible" :key="s.user_id" class="student">
              <div class="student__row">
                <label class="student__pick">
                  <input type="checkbox" :checked="!excluded.has(s.user_id)" @change="toggle(s.user_id)" />
                  <span>{{ s.name }}</span>
                </label>
                <button type="button" class="student__more" :aria-expanded="openId === s.user_id"
                        @click="openId = openId === s.user_id ? null : s.user_id">
                  ошибок {{ mistakesIn(s) }}, новых {{ s.questions.length - mistakesIn(s) }}
                </button>
              </div>
              <ol v-if="openId === s.user_id" class="set">
                <li v-for="q in s.questions" :key="q.question_id">
                  <span class="chip" :class="q.reason === 'mistake' ? 'chip--missed' : 'chip--in_progress'">
                    {{ q.reason === 'mistake' ? 'ошибка' : 'новый' }}
                  </span>
                  <span class="set__text">{{ q.text }}</span>
                </li>
              </ol>
            </li>
          </ul>
        </div>

        <!-- ── Настройки ── -->
        <label class="field">
          <span class="field__label">Название</span>
          <input v-model="title" class="input" maxlength="200" />
        </label>
        <div class="field__row">
          <label class="field">
            <span class="field__label">Дедлайн</span>
            <input v-model="dueAt" class="input" type="datetime-local" />
          </label>
          <label class="field">
            <span class="field__label">Ответы ученику</span>
            <select v-model="showAnswers" class="input">
              <option v-for="[key, label] in answerOptions" :key="key" :value="key">{{ label }}</option>
            </select>
          </label>
        </div>
      </template>

      <p v-if="noMistakes.length" class="field__hint">Без ошибок: {{ namesOf(noMistakes) }}</p>
      <p v-if="notSubmitted.length" class="field__hint">Ещё не сдали: {{ namesOf(notSubmitted) }}</p>
    </template>

    <p v-if="error" class="error">{{ error }}</p>

    <template #footer>
      <button class="btn btn--ghost" type="button" @click="emit('close')">Отмена</button>
      <button class="btn btn--primary" type="button" :disabled="!chosen.length || isLoading || isSubmitting" @click="submit">
        Отправить: {{ chosen.length }} уч.
      </button>
    </template>
  </Sheet>
</template>

<style scoped lang="scss">
@use "@/shared/styles/tokens" as *;
@use "./form" as *;

.lead { margin: 0 0 14px; font-size: 14px; color: $text-2; }
.busy { opacity: 0.55; }

.students { display: flex; flex-direction: column; gap: 6px; margin: 0; padding: 0; list-style: none; }

.student {
  padding: 4px 6px 4px 14px;
  border-radius: $r-md;
  background: $card;
  box-shadow: inset 0 0 0 1px var(--c-line);

  &__row { display: flex; align-items: center; gap: 10px; }

  &__pick {
    display: flex;
    align-items: center;
    gap: 10px;
    flex: 1;
    min-width: 0;
    min-height: 40px;
    font-size: 14px;
    font-weight: 600;
    color: $text;
    cursor: pointer;

    input { width: 18px; height: 18px; flex-shrink: 0; accent-color: $teal; }
  }

  &__more {
    min-height: 40px;
    padding: 0 10px;
    border: none;
    background: none;
    font-family: inherit;
    font-size: 13px;
    color: var(--c-teal-600);
    cursor: pointer;
  }
}

.set {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 4px 0 10px;
  padding: 0;
  list-style: none;

  li { display: flex; align-items: flex-start; gap: 8px; }
  .chip { flex-shrink: 0; min-width: 78px; justify-content: center; box-sizing: border-box; }
  &__text { padding-top: 5px; font-size: 13px; line-height: 1.45; color: $text-2; }
}

.warning, .error {
  margin: 0 0 14px;
  padding: 10px 14px;
  border-radius: $r-md;
  font-size: 13px;
}
.warning { background: var(--c-warning-tint); color: var(--c-warning-text); }
.error { margin: 14px 0 0; background: $red-soft; color: $red; }
.field__hint + .field__hint { margin-top: 4px; }

@media (max-width: 480px) {
  .field__row { grid-template-columns: 1fr; gap: 0; }
}
</style>
