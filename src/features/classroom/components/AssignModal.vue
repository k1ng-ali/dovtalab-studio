<script setup lang="ts">
import { computed, ref, watch } from "vue"
import SearchIcon from "@iconify-vue/solar/magnifer-linear"
import ExamIcon from "@iconify-vue/solar/document-text-linear"
import RepeatIcon from "@iconify-vue/solar/restart-linear"
import UsersIcon from "@iconify-vue/solar/users-group-rounded-linear"
import TargetIcon from "@iconify-vue/solar/target-linear"
import Sheet from "./Sheet.vue"
import * as api from "../api"
import { fromLocalInput, fullName, MODE_LABELS, SHOW_ANSWERS_LABELS, toLocalInput } from "../format"
import type {
  AssignmentAudience, AssignmentCreate, AssignmentMode, ClassroomMember, QuizOption, ShowAnswers,
} from "../types"

const props = defineProps<{
  show: boolean
  members: ClassroomMember[]
  submitting?: boolean
  presetStudentIds?: number[]     // «назначить» из карточки ученика
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'submit', payload: AssignmentCreate): void
}>()

// ── Шаг 1: выбор квиза ───────────────────────────────────────────────────────
const step = ref<'quiz' | 'settings'>('quiz')
const query = ref("")
const options = ref<QuizOption[]>([])
const isOptionsLoading = ref(false)
const quiz = ref<QuizOption | null>(null)

let searchTimer: ReturnType<typeof setTimeout> | null = null

async function loadOptions() {
  isOptionsLoading.value = true
  try {
    const { data } = await api.quizOptions(query.value.trim())
    options.value = data
  } finally {
    isOptionsLoading.value = false
  }
}

watch(query, () => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(loadOptions, 300)
})

const ownOptions = computed(() => options.value.filter(o => o.is_own))
const publicOptions = computed(() => options.value.filter(o => !o.is_own))

// ── Шаг 2: настройки ─────────────────────────────────────────────────────────
const title = ref("")
const description = ref("")
const contextId = ref<number | null>(null)
const mode = ref<AssignmentMode>("exam")
const limitEnabled = ref(false)
const questionLimit = ref(10)
const timeEnabled = ref(false)
const timeLimit = ref(20)
const attempts = ref<number | null>(1)
const startsAt = ref("")
const dueAt = ref("")
const allowLate = ref(false)
const audience = ref<AssignmentAudience>("all")
const studentIds = ref<number[]>([])
const showAnswers = ref<ShowAnswers>("after_finish")
const error = ref("")

function defaultDue() {
  const d = new Date()
  d.setDate(d.getDate() + 7)
  d.setHours(23, 59, 0, 0)
  return toLocalInput(d.toISOString())
}

function reset() {
  step.value = 'quiz'
  query.value = ""
  quiz.value = null
  title.value = ""
  description.value = ""
  contextId.value = null
  mode.value = "exam"
  limitEnabled.value = false
  questionLimit.value = 10
  timeEnabled.value = false
  timeLimit.value = 20
  attempts.value = 1
  startsAt.value = ""
  dueAt.value = defaultDue()
  allowLate.value = false
  audience.value = props.presetStudentIds?.length ? "selected" : "all"
  studentIds.value = [...(props.presetStudentIds ?? [])]
  showAnswers.value = "after_finish"
  error.value = ""
}

watch(() => props.show, (open) => {
  if (!open) return
  reset()
  loadOptions()
})

function pickQuiz(option: QuizOption) {
  quiz.value = option
  title.value = option.title ?? ""
  step.value = 'settings'
}

const availableQuestions = computed(() => {
  if (!quiz.value) return 0
  if (contextId.value == null) return quiz.value.questions_count
  return quiz.value.contexts.find(c => c.id === contextId.value)?.questions_count ?? 0
})

const effectiveCount = computed(() =>
  limitEnabled.value ? Math.min(questionLimit.value || 0, availableQuestions.value) : availableQuestions.value
)

function toggleStudent(id: number) {
  const idx = studentIds.value.indexOf(id)
  if (idx === -1) studentIds.value.push(id)
  else studentIds.value.splice(idx, 1)
}

const allSelected = computed(() => props.members.length > 0 && studentIds.value.length === props.members.length)

function toggleAll() {
  studentIds.value = allSelected.value ? [] : props.members.map(m => m.user_id)
}

const answerOptions = Object.entries(SHOW_ANSWERS_LABELS) as [ShowAnswers, string][]

function submit() {
  error.value = ""
  if (!quiz.value) return
  if (audience.value === "selected" && studentIds.value.length === 0) {
    error.value = "Выберите хотя бы одного ученика"
    return
  }
  if (showAnswers.value === "after_due" && !dueAt.value) {
    error.value = "Для показа результатов после дедлайна укажите дедлайн"
    return
  }
  const due = fromLocalInput(dueAt.value)
  const starts = fromLocalInput(startsAt.value)
  if (due && new Date(due) <= new Date()) {
    error.value = "Дедлайн должен быть в будущем"
    return
  }
  if (due && starts && new Date(due) <= new Date(starts)) {
    error.value = "Дедлайн должен быть позже начала"
    return
  }

  emit('submit', {
    quiz_id: quiz.value.id,
    context_id: contextId.value,
    title: title.value.trim() || null,
    description: description.value.trim() || null,
    mode: mode.value,
    question_limit: limitEnabled.value ? questionLimit.value : null,
    time_limit_min: timeEnabled.value ? timeLimit.value : null,
    max_attempts: attempts.value,
    starts_at: starts,
    due_at: due,
    allow_late: allowLate.value,
    audience: audience.value,
    student_ids: audience.value === "selected" ? studentIds.value : [],
    show_answers: showAnswers.value,
  })
}

defineExpose({ setError: (text: string) => { error.value = text } })
</script>

<template>
  <Sheet :show="show" :title="step === 'quiz' ? 'Выберите тест' : 'Настройки задания'" wide @close="emit('close')">

    <!-- 1. Выбор квиза -->
    <div v-if="step === 'quiz'" class="picker">
      <input v-model="query" class="input" placeholder="Поиск по названию или #коду" />

      <template v-if="isOptionsLoading && !options.length">
        <div class="skeleton" v-for="i in 3" :key="i" />
      </template>

      <template v-else>
        <p v-if="ownOptions.length" class="picker__group">Мои тесты</p>
        <button v-for="o in ownOptions" :key="o.id" class="option" type="button" @click="pickQuiz(o)">
          <div class="option__body">
            <span class="option__title">{{ o.title }}</span>
            <span class="option__meta">
              {{ o.questions_count }} вопр.
              <template v-if="o.contexts.length"> · {{ o.contexts.length }} текст(ов)</template>
            </span>
          </div>
          <span v-if="o.status !== 'published'" class="chip chip--draft" title="Виден ученикам только через задание">
            личный
          </span>
          <span class="option__arrow">›</span>
        </button>

        <p v-if="publicOptions.length" class="picker__group">Библиотека Dovtalab</p>
        <button v-for="o in publicOptions" :key="o.id" class="option" type="button" @click="pickQuiz(o)">
          <div class="option__body">
            <span class="option__title">{{ o.title }}</span>
            <span class="option__meta">{{ o.questions_count }} вопр. · {{ o.creator_name ?? 'автор' }}</span>
          </div>
          <span class="option__arrow">›</span>
        </button>

        <div v-if="!options.length" class="empty">
          <p class="empty__icon"><SearchIcon /></p>
          <p class="empty__text">Ничего не найдено. Создайте свой тест во вкладке «Мои тесты».</p>
        </div>
      </template>
    </div>

    <!-- 2. Настройки -->
    <form v-else-if="quiz" id="assign-form" @submit.prevent="submit">
      <button class="selected-quiz" type="button" @click="step = 'quiz'">
        <span class="selected-quiz__label">Тест</span>
        <span class="selected-quiz__title">{{ quiz.title }}</span>
        <span class="selected-quiz__change">изменить</span>
      </button>

      <label class="field">
        <span class="field__label">Название задания</span>
        <input v-model="title" class="input" maxlength="200" />
      </label>

      <label class="field">
        <span class="field__label">Инструкция для учеников</span>
        <textarea v-model="description" class="input" maxlength="2000" placeholder="Необязательно" />
      </label>

      <div v-if="quiz.contexts.length" class="field">
        <span class="field__label">Часть теста</span>
        <div class="segmented">
          <button type="button" class="segmented__item" :class="{ active: contextId === null }" @click="contextId = null">
            Весь тест
          </button>
          <button v-for="c in quiz.contexts" :key="c.id" type="button" class="segmented__item"
                  :class="{ active: contextId === c.id }" @click="contextId = c.id">
            {{ c.title || `Текст #${c.id}` }} · {{ c.questions_count }}
          </button>
        </div>
      </div>

      <div class="field">
        <span class="field__label">Режим</span>
        <div class="segmented">
          <button v-for="(label, key) in MODE_LABELS" :key="key" type="button" class="segmented__item"
                  :class="{ active: mode === key }" @click="mode = key">
            <ExamIcon v-if="key === 'exam'" /><RepeatIcon v-else /> {{ label }}
          </button>
        </div>
        <p class="field__hint">
          {{ mode === 'exam' ? 'Вопросы в случайном порядке.' : 'Вопросы по порядку, как в тесте.' }}
          Каждый вопрос — один ответ. Сейчас: {{ effectiveCount }} из {{ availableQuestions }} вопросов.
        </p>
      </div>

      <div class="field__row">
        <div class="field">
          <label class="switch">
            <span>Лимит вопросов</span>
            <input v-model="limitEnabled" type="checkbox" />
          </label>
          <input v-if="limitEnabled" v-model.number="questionLimit" class="input" type="number" min="1"
                 :max="availableQuestions" />
        </div>
        <div class="field">
          <label class="switch">
            <span>Таймер, мин</span>
            <input v-model="timeEnabled" type="checkbox" />
          </label>
          <input v-if="timeEnabled" v-model.number="timeLimit" class="input" type="number" min="1" max="600" />
        </div>
      </div>

      <div class="field">
        <span class="field__label">Попыток</span>
        <div class="segmented">
          <button v-for="n in [1, 2, 3]" :key="n" type="button" class="segmented__item"
                  :class="{ active: attempts === n }" @click="attempts = n">{{ n }}</button>
          <button type="button" class="segmented__item" :class="{ active: attempts === null }" @click="attempts = null">
            ∞
          </button>
        </div>
      </div>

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
      <div v-if="dueAt" class="field">
        <label class="switch">
          <span>Принимать после дедлайна (с отметкой «опоздание»)</span>
          <input v-model="allowLate" type="checkbox" />
        </label>
      </div>

      <div class="field">
        <span class="field__label">Кому</span>
        <div class="segmented">
          <button type="button" class="segmented__item" :class="{ active: audience === 'all' }" @click="audience = 'all'">
            <UsersIcon /> Всему классу ({{ members.length }})
          </button>
          <button type="button" class="segmented__item" :class="{ active: audience === 'selected' }"
                  @click="audience = 'selected'">
            <TargetIcon /> Выбранным
          </button>
        </div>
        <div v-if="audience === 'selected'" class="students">
          <button type="button" class="students__all" @click="toggleAll">
            {{ allSelected ? 'Снять всех' : 'Выбрать всех' }} · выбрано {{ studentIds.length }}
          </button>
          <label v-for="m in members" :key="m.user_id" class="students__item">
            <input type="checkbox" :checked="studentIds.includes(m.user_id)" @change="toggleStudent(m.user_id)" />
            <span>{{ fullName(m) }}</span>
          </label>
          <p v-if="!members.length" class="field__hint">В классе пока нет учеников.</p>
        </div>
      </div>

      <div class="field">
        <span class="field__label">Когда ученик увидит результат и ответы</span>
        <div class="radio-list">
          <label v-for="[key, label] in answerOptions" :key="key" class="radio" :class="{ active: showAnswers === key }">
            <input v-model="showAnswers" type="radio" :value="key" />
            <span>{{ label }}</span>
          </label>
        </div>
      </div>

      <p v-if="error" class="error">{{ error }}</p>
    </form>

    <template v-if="step === 'settings'" #footer>
      <button class="btn btn--ghost" type="button" @click="step = 'quiz'">Назад</button>
      <button class="btn btn--primary" type="submit" form="assign-form" :disabled="submitting || !availableQuestions">
        Назначить
      </button>
    </template>
  </Sheet>
</template>

<style scoped lang="scss">
@use "@/shared/styles/tokens" as *;
@use "./form" as *;

.picker {
  display: flex;
  flex-direction: column;
  gap: 8px;

  &__group {
    margin: 10px 0 0;
    font-size: 12px;
    font-weight: 700;
    color: $muted;
    text-transform: uppercase;
    letter-spacing: 0.6px;
  }
}

.option {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 12px 14px;
  background: $card;
  border: 1.5px solid $border;
  border-radius: $r-lg;
  font-family: inherit;
  text-align: left;
  cursor: pointer;
  transition: all 0.15s;

  &:hover { border-color: $teal-border; }
  &:active { transform: scale(0.99); }

  &__body { display: flex; flex-direction: column; gap: 2px; flex: 1; min-width: 0; }
  &__title { font-size: 14px; font-weight: 600; color: $text; }
  &__meta { font-size: 12px; color: $muted; }
  &__arrow { font-size: 20px; color: $muted-light; }
}

.selected-quiz {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 12px 14px;
  margin-bottom: 14px;
  border-radius: $r-lg;
  border: 1.5px solid $teal-border;
  background: $teal-soft;
  font-family: inherit;
  cursor: pointer;
  text-align: left;

  &__label { font-size: 11px; font-weight: 700; color: $muted; text-transform: uppercase; }
  &__title { font-size: 14px; font-weight: 700; color: $accent; }
  &__change { font-size: 12px; color: $teal; }
}

.students {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 6px;
  margin-top: 8px;
  max-height: 220px;
  overflow-y: auto;
  padding: 8px;
  background: $card;
  border-radius: $r-md;
  border: 1.5px solid $border;

  &__all {
    grid-column: 1 / -1;
    justify-self: start;
    background: none;
    border: none;
    color: $teal;
    font-family: inherit;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
  }

  &__item {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    color: $text;
    cursor: pointer;

    input { accent-color: $teal; }
  }
}

.radio-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.radio {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  background: $card;
  border: 1.5px solid $border;
  border-radius: $r-md;
  font-size: 14px;
  color: $text;
  cursor: pointer;
  transition: all 0.15s;

  input { accent-color: $teal; }
  &.active { border-color: $teal-border; background: $teal-soft; }
}

.error {
  margin: 0;
  padding: 10px 14px;
  border-radius: $r-md;
  background: $red-soft;
  color: $red;
  font-size: 13px;
}
</style>
