<script setup lang="ts">
import { reactive, ref, computed, watch, onMounted, useTemplateRef } from "vue"
import { useQuiz } from "@/features/quiz/store.ts"
import type {
  QuestionIn,
  QuestionOut,
  QuestionType,
  QuestionOption,
  MatchItem,
  InputAnswer,
} from "@/features/quiz/types.ts"
import { useDropZone } from "@vueuse/core"
import AddIcon from "@iconify-vue/solar/add-circle-linear"
import CloseIcon from "@iconify-vue/solar/close-circle-linear"
import TrashIcon from "@iconify-vue/solar/trash-bin-minimalistic-linear"
import CheckIcon from "@iconify-vue/solar/check-read-linear"
import ImageIcon from "@iconify-vue/solar/gallery-add-linear"
import ArrowIcon from "@iconify-vue/solar/arrow-right-linear"

const TYPE_LABELS: Record<QuestionType, string> = {
  single_choice: "Один ответ",
  multiple_choice: "Несколько",
  matching: "Соответствие",
  input: "Ввод",
}

// ─── Image upload ─────────────────────────────────────────────────────────────

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"]
const MAX_SIZE_MB = 5

const imageDropRef = useTemplateRef("imageDropRef")
const fileInputRef = useTemplateRef<HTMLInputElement>("fileInputRef")

const selectedFile = ref<File | null>(null)
const imagePreview = ref<string>("")   // base64 или существующий URL при редактировании
const imageUploadError = ref("")

const { isOverDropZone } = useDropZone(imageDropRef, {
  onDrop: (files) => handleFiles(files),
  dataTypes: ACCEPTED_TYPES,
  multiple: false,
  preventDefaultForUnhandled: false,
})

function handleFiles(files: File[] | null) {
  imageUploadError.value = ""
  const file = files?.[0]
  if (!file) return

  if (!ACCEPTED_TYPES.includes(file.type)) {
    imageUploadError.value = "Формат не поддерживается. Используйте JPG, PNG, WebP или GIF."
    return
  }
  if (file.size > MAX_SIZE_MB * 1024 * 1024) {
    imageUploadError.value = `Файл слишком большой. Максимум ${MAX_SIZE_MB} МБ.`
    return
  }

  selectedFile.value = file

  const reader = new FileReader()
  reader.onload = (e) => { imagePreview.value = e.target?.result as string }
  reader.readAsDataURL(file)
}

function onFileInputChange(e: Event) {
  const input = e.target as HTMLInputElement
  handleFiles(input.files ? Array.from(input.files) : null)
  input.value = "" // сброс, чтобы можно было выбрать тот же файл повторно
}

function removeImage() {
  selectedFile.value = null
  imagePreview.value = ""
  imageUploadError.value = ""
}

// ─── Props & emits ────────────────────────────────────────────────────────────

const props = defineProps<{
  quiz_id: number
  order?: number
  context_id?: number | null
  question?: QuestionIn
  localOnly?: boolean
}>()

const emit = defineEmits<{
  saved: [question: QuestionIn]
  cancelled: []
}>()

// ─── Mode ─────────────────────────────────────────────────────────────────────

const isEditMode = computed(() => !!props.question)

// ─── Store ────────────────────────────────────────────────────────────────────

const quizStore = useQuiz()

// ─── Реактивное состояние ─────────────────────────────────────────────────────

const questionType = ref<QuestionType>("single_choice")
const questionText = ref("")
const loading = ref(false)
const error = ref("")

// Single / Multiple choice
const choiceOptions = reactive<QuestionOption[]>([
  { id: 1, text: "", explanation: "" },
  { id: 2, text: "", explanation: "" },
])
const singleCorrect = ref<number>(1)
const multipleCorrect = ref<number[]>([])
const shuffleChoice = ref(true)
const partialScoring = ref(false)
const minChoices = ref(1)
const maxChoices = ref(2)

// Matching
const matchLeft = reactive<MatchItem[]>([
  { id: 1, text: "" },
  { id: 2, text: "" },
])
const matchRight = reactive<MatchItem[]>([
  { id: 1, text: "" },
  { id: 2, text: "" },
])
const pairs = reactive<Record<string, number>>({})
const shuffleLeft = ref(false)
const shuffleRight = ref(true)

// Input
const inputAnswers = reactive<InputAnswer[]>([{ value: "", aliases: [] }])
const caseSensitive = ref(false)
const trimSpaces = ref(true)
const normalizeSpace = ref(true)
const numeric = ref(false)
const tolerance = ref(0)

// ─── Счётчики ID ─────────────────────────────────────────────────────────────

let nextOptionId = 3
let nextMatchId = 3

// ─── Гидрация из пропса при редактировании ───────────────────────────────────

function hydrateFromQuestion(q: QuestionIn) {
  questionType.value = q.type
  questionText.value = q.text

  // При редактировании показываем существующее изображение как превью
  if (q.image_url) imagePreview.value = q.image_url

  const p = q.payload

  if (q.type === "single_choice" && p.single_choice) {
    const sc = p.single_choice
    choiceOptions.splice(0, choiceOptions.length, ...sc.options.map(o => ({ ...o })))
    singleCorrect.value = sc.correct
    shuffleChoice.value = sc.shuffle
    nextOptionId = Math.max(...sc.options.map(o => o.id)) + 1
  }

  if (q.type === "multiple_choice" && p.multiple_choice) {
    const mc = p.multiple_choice
    choiceOptions.splice(0, choiceOptions.length, ...mc.options.map(o => ({ ...o })))
    multipleCorrect.value = [...mc.correct]
    shuffleChoice.value = mc.shuffle
    minChoices.value = mc.min_choices
    maxChoices.value = mc.max_choices
    partialScoring.value = mc.partial_scoring
    nextOptionId = Math.max(...mc.options.map(o => o.id)) + 1
  }

  if (q.type === "matching" && p.matching) {
    const m = p.matching
    matchLeft.splice(0, matchLeft.length, ...m.left.map(l => ({ ...l })))
    matchRight.splice(0, matchRight.length, ...m.right.map(r => ({ ...r })))
    Object.keys(pairs).forEach(k => delete pairs[k])
    Object.assign(pairs, m.pairs)
    shuffleLeft.value = m.shuffle_left
    shuffleRight.value = m.shuffle_right
    nextMatchId = Math.max(...m.left.map(l => l.id), ...m.right.map(r => r.id)) + 1
  }

  if (q.type === "input" && p.input) {
    const inp = p.input
    inputAnswers.splice(
        0, inputAnswers.length,
        ...inp.answers.map(a => ({ value: a.value, aliases: [...a.aliases] }))
    )
    caseSensitive.value = inp.case_sensitive
    trimSpaces.value = inp.trim
    normalizeSpace.value = inp.normalize_space
    numeric.value = inp.numeric
    tolerance.value = inp.tolerance
  }
}

onMounted(() => {
  if (props.question) hydrateFromQuestion(props.question)
})

watch(questionType, () => { error.value = "" })

// ─── Helpers: варианты ────────────────────────────────────────────────────────

function addOption() {
  choiceOptions.push({ id: nextOptionId++, text: "", explanation: "" })
}
function toggleCorrect(id: number) {
  if (questionType.value === "single_choice") {
    singleCorrect.value = id
    return
  }
  multipleCorrect.value = multipleCorrect.value.includes(id)
      ? multipleCorrect.value.filter(x => x !== id)
      : [...multipleCorrect.value, id]
}
function isCorrect(id: number) {
  return questionType.value === "single_choice" ? singleCorrect.value === id : multipleCorrect.value.includes(id)
}
function removeOption(idx: number) {
  if (choiceOptions.length <= 2) return
  const removed = choiceOptions.splice(idx, 1)[0]
  if (!removed ) return;
  multipleCorrect.value = multipleCorrect.value.filter(id => id !== removed.id)
  if (choiceOptions[0] === undefined) return;
  if (singleCorrect.value === removed.id) singleCorrect.value = choiceOptions[0].id
}

// ─── Helpers: matching ────────────────────────────────────────────────────────

function addMatchRow() {
  const id = nextMatchId++
  matchLeft.push({ id, text: "" })
  matchRight.push({ id, text: "" })
}
function removeMatchRow(idx: number) {
  if (matchLeft.length <= 2) return
  const lId = matchLeft[idx]?.id
  if (lId ===undefined) return;
  matchLeft.splice(idx, 1)
  matchRight.splice(idx, 1)
  delete pairs[lId]
}

// ─── Helpers: input ───────────────────────────────────────────────────────────

function addAlias(answerIdx: number) {
  inputAnswers[answerIdx]?.aliases.push("")
}
function removeAlias(answerIdx: number, aliasIdx: number) {
  inputAnswers[answerIdx]?.aliases.splice(aliasIdx, 1)
}
function addAnswer() {
  inputAnswers.push({ value: "", aliases: [] })
}
function removeAnswer(idx: number) {
  if (inputAnswers.length <= 1) return
  inputAnswers.splice(idx, 1)
}

// ─── Валидация ────────────────────────────────────────────────────────────────

const isValid = computed(() => {
  if (!questionText.value.trim()) return false

  if (questionType.value === "single_choice") {
    return (
        choiceOptions.every(o => o.text.trim()) &&
        choiceOptions.some(o => o.id === singleCorrect.value)
    )
  }
  if (questionType.value === "multiple_choice") {
    return (
        choiceOptions.every(o => o.text.trim()) &&
        multipleCorrect.value.length > 0
    )
  }
  if (questionType.value === "matching") {
    return (
        matchLeft.every(l => l.text.trim()) &&
        matchRight.every(r => r.text.trim()) &&
        matchLeft.every(l => pairs[l.id] !== undefined)
    )
  }
  if (questionType.value === "input") {
    return inputAnswers.every(a => a.value.trim())
  }
  return false
})

// ─── Сборка payload ───────────────────────────────────────────────────────────

function buildPayload(): QuestionOut["payload"] {
  if (questionType.value === "single_choice") {
    return {
      single_choice: {
        options: choiceOptions.map(o => ({ ...o })),
        correct: singleCorrect.value,
        shuffle: shuffleChoice.value,
      },
    }
  }
  if (questionType.value === "multiple_choice") {
    return {
      multiple_choice: {
        options: choiceOptions.map(o => ({ ...o })),
        correct: [...multipleCorrect.value],
        min_choices: minChoices.value,
        max_choices: maxChoices.value,
        shuffle: shuffleChoice.value,
        partial_scoring: partialScoring.value,
      },
    }
  }
  if (questionType.value === "matching") {
    return {
      matching: {
        left: matchLeft.map(l => ({ ...l })),
        right: matchRight.map(r => ({ ...r })),
        pairs: { ...pairs },
        shuffle_left: shuffleLeft.value,
        shuffle_right: shuffleRight.value,
      },
    }
  }
  return {
    input: {
      answers: inputAnswers.map(a => ({ value: a.value, aliases: [...a.aliases] })),
      case_sensitive: caseSensitive.value,
      trim: trimSpaces.value,
      normalize_space: normalizeSpace.value,
      numeric: numeric.value,
      tolerance: tolerance.value,
    },
  }
}

// ─── Отправка ─────────────────────────────────────────────────────────────────

async function submit() {
  if (!isValid.value || loading.value) return
  error.value = ""
  loading.value = true

  try {
    let payload: QuestionOut = {
      id: props.question?.id,
      text: questionText.value.trim(),
      type: questionType.value,
      payload: buildPayload(),
      order: props.question?.order ?? props.order ?? 0,
      quiz_id: props.quiz_id,
      context_id: props.question?.context_id ?? props.context_id ?? null,
    }

    // Local-only mode: просто emit без API-запроса
    if (props.localOnly) {
      const localResult: QuestionIn = {
        id: props.question?.id ?? -1,
        text: payload.text,
        type: payload.type,
        payload: payload.payload,
        order: payload.order,
        context_id: payload.context_id,
      }
      emit("saved", localResult)
      return
    }

    // selectedFile.value — новый файл или null (файл не менялся / удалён)
    // Стор сам упакует всё в FormData и передаёт бэкенду одним запросом
    let result: QuestionIn
    if (isEditMode.value && props.question ) {
      result = await quizStore.updateQuestion(props.question.id, payload)
    } else {
      result = await quizStore.createQuestion(payload)
    }

    if (selectedFile.value) {
      try {
        const formData = new FormData()
        formData.append("image", selectedFile.value)

        const image_key = await quizStore.uploadImage(formData, result.id)
        if (image_key) {
          payload.image_key = image_key
        }
      } catch (e) {
        console.error(e)
      }
    }

    emit("saved", result)
  } catch (e: any) {
    error.value = e?.response?.data?.detail ?? e?.message ?? "Ошибка при сохранении вопроса"
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="qe">

    <!-- Тип — в режиме редактирования заблокирован -->
    <div class="qe__types">
      <button
          v-for="t in (['single_choice', 'multiple_choice', 'matching', 'input'] as QuestionType[])"
          :key="t"
          class="qe__type"
          :class="{ active: questionType === t }"
          :disabled="isEditMode && questionType !== t"
          @click="!isEditMode && (questionType = t)"
          type="button"
          :title="isEditMode && questionType !== t ? 'Нельзя изменить тип вопроса' : ''"
      >
        {{ TYPE_LABELS[t] }}
      </button>
    </div>

    <!-- Текст -->
    <label class="qe__field">
      <span class="qe__label">Текст вопроса</span>
      <textarea class="ui-input qe__textarea" v-model="questionText" rows="3" placeholder="Введите вопрос" />
    </label>

    <!-- ─── ИЗОБРАЖЕНИЕ ─── -->
    <div class="qe__field">
      <span class="qe__label">Изображение <span class="qe__optional">необязательно</span></span>

      <div v-if="imagePreview" class="qe__img-preview">
        <img :src="imagePreview" alt="Превью" />
        <button class="qe__img-remove" type="button" @click="removeImage" title="Удалить изображение"><TrashIcon /></button>
        <span class="qe__img-name" v-if="selectedFile">{{ selectedFile.name }}</span>
      </div>

      <div
          v-else
          ref="imageDropRef"
          class="qe__dropzone"
          :class="{ 'qe__dropzone--over': isOverDropZone }"
          @click="fileInputRef?.click()"
      >
        <span class="qe__dropzone-icon"><ImageIcon /></span>
        <p class="qe__dropzone-text">
          Перетащите изображение или <span>выберите файл</span>
        </p>
        <p class="qe__dropzone-hint">JPG, PNG, WebP, GIF · до {{ MAX_SIZE_MB }} МБ</p>
      </div>

      <input
          ref="fileInputRef"
          type="file"
          :accept="ACCEPTED_TYPES.join(',')"
          style="display: none"
          @change="onFileInputChange"
      />

      <p class="qe__error" v-if="imageUploadError">{{ imageUploadError }}</p>
    </div>

    <!-- ─── SINGLE / MULTIPLE CHOICE ─── -->
    <template v-if="questionType === 'single_choice' || questionType === 'multiple_choice'">
      <div class="qe__section">
        <span class="qe__label">Варианты ответов</span>
        <span class="qe__hint">Отметьте {{ questionType === 'single_choice' ? 'правильный вариант' : 'все правильные варианты' }}</span>
      </div>

      <div class="qe__options">
        <div
            v-for="(option, idx) in choiceOptions"
            :key="option.id"
            class="qe__option"
            :class="{ correct: isCorrect(option.id) }"
        >
          <button
              class="qe__mark"
              :class="{ 'qe__mark--box': questionType === 'multiple_choice' }"
              type="button"
              :title="isCorrect(option.id) ? 'Правильный ответ' : 'Отметить как правильный'"
              :aria-pressed="isCorrect(option.id)"
              @click="toggleCorrect(option.id)"
          >
            <CheckIcon v-if="isCorrect(option.id)" />
            <span v-else>{{ String.fromCharCode(65 + idx) }}</span>
          </button>
          <div class="qe__option-fields">
            <input class="ui-input qe__input" type="text" v-model="option.text" :placeholder="`Вариант ${idx + 1}`" />
            <input class="ui-input qe__input qe__input--sm" type="text" v-model="option.explanation" placeholder="Пояснение (необязательно)" />
          </div>
          <button
              class="qe__remove"
              type="button"
              title="Удалить вариант"
              :disabled="choiceOptions.length <= 2"
              @click="removeOption(idx)"
          ><TrashIcon /></button>
        </div>
      </div>

      <button class="qe__add" type="button" @click="addOption"><AddIcon /> Добавить вариант</button>

      <div class="qe__settings">
        <label class="qe__toggle">
          <input type="checkbox" v-model="shuffleChoice" />
          <span>Перемешивать варианты</span>
          <span class="ui-switch" :class="{ on: shuffleChoice }" />
        </label>
        <template v-if="questionType === 'multiple_choice'">
          <label class="qe__toggle">
            <input type="checkbox" v-model="partialScoring" />
            <span>Частичный балл</span>
            <span class="ui-switch" :class="{ on: partialScoring }" />
          </label>
          <div class="qe__nums">
            <label class="qe__num">
              <span>Мин. выборов</span>
              <input class="ui-input qe__input--num" type="number" v-model.number="minChoices" min="1" />
            </label>
            <label class="qe__num">
              <span>Макс. выборов</span>
              <input class="ui-input qe__input--num" type="number" v-model.number="maxChoices" min="1" />
            </label>
          </div>
        </template>
      </div>
    </template>

    <!-- ─── MATCHING ─── -->
    <template v-if="questionType === 'matching'">
      <div class="qe__section">
        <span class="qe__label">Соответствия</span>
        <span class="qe__hint">Для каждого левого элемента выберите правильную пару справа</span>
      </div>

      <div v-for="(left, idx) in matchLeft" :key="left.id" class="qe__match">
        <div class="qe__match-pair">
          <input class="ui-input qe__input" type="text" v-model="left.text" :placeholder="`Левый ${idx + 1}`" />
          <ArrowIcon class="qe__match-arrow" />
          <input class="ui-input qe__input" type="text" v-model="matchRight[idx]!.text" :placeholder="`Правый ${idx + 1}`" />
        </div>
        <div class="qe__match-foot">
          <span class="qe__match-caption">Пара</span>
          <select
              class="ui-input qe__select"
              :value="pairs[left.id]"
              @change="(e) => { pairs[left.id] = Number((e.target as HTMLSelectElement).value) }"
          >
            <option value="" disabled :selected="pairs[left.id] === undefined">Выбрать…</option>
            <option v-for="right in matchRight" :key="right.id" :value="right.id">
              {{ right.text || `Правый ${matchRight.indexOf(right) + 1}` }}
            </option>
          </select>
          <button
              class="qe__remove"
              type="button"
              title="Удалить пару"
              :disabled="matchLeft.length <= 2"
              @click="removeMatchRow(idx)"
          ><TrashIcon /></button>
        </div>
      </div>

      <button class="qe__add" type="button" @click="addMatchRow"><AddIcon /> Добавить пару</button>

      <div class="qe__settings">
        <label class="qe__toggle">
          <input type="checkbox" v-model="shuffleLeft" />
          <span>Перемешивать левые</span>
          <span class="ui-switch" :class="{ on: shuffleLeft }" />
        </label>
        <label class="qe__toggle">
          <input type="checkbox" v-model="shuffleRight" />
          <span>Перемешивать правые</span>
          <span class="ui-switch" :class="{ on: shuffleRight }" />
        </label>
      </div>
    </template>

    <!-- ─── INPUT ─── -->
    <template v-if="questionType === 'input'">
      <div class="qe__section">
        <span class="qe__label">Правильные ответы</span>
        <span class="qe__hint">Синонимы тоже засчитываются как верные</span>
      </div>

      <div v-for="(answer, aIdx) in inputAnswers" :key="aIdx" class="qe__answer">
        <div class="qe__answer-row">
          <input class="ui-input qe__input" type="text" v-model="answer.value" placeholder="Правильный ответ" />
          <button class="qe__remove" type="button" title="Удалить ответ" @click="removeAnswer(aIdx)" v-if="inputAnswers.length > 1"><TrashIcon /></button>
        </div>
        <div class="qe__aliases">
          <div v-for="(_, aliasIdx) in answer.aliases" :key="aliasIdx" class="qe__answer-row">
            <input class="ui-input qe__input qe__input--sm" type="text" v-model="answer.aliases[aliasIdx]" placeholder="Синоним" />
            <button class="qe__remove" type="button" title="Удалить синоним" @click="removeAlias(aIdx, aliasIdx)"><CloseIcon /></button>
          </div>
          <button class="ui-btn ui-btn--ghost ui-btn--sm qe__alias-add" type="button" @click="addAlias(aIdx)"><AddIcon /> Синоним</button>
        </div>
      </div>

      <button class="qe__add" type="button" @click="addAnswer"><AddIcon /> Добавить ответ</button>

      <div class="qe__settings">
        <label class="qe__toggle">
          <input type="checkbox" v-model="caseSensitive" />
          <span>Учитывать регистр</span>
          <span class="ui-switch" :class="{ on: caseSensitive }" />
        </label>
        <label class="qe__toggle">
          <input type="checkbox" v-model="trimSpaces" />
          <span>Убирать пробелы по краям</span>
          <span class="ui-switch" :class="{ on: trimSpaces }" />
        </label>
        <label class="qe__toggle">
          <input type="checkbox" v-model="normalizeSpace" />
          <span>Нормализовать пробелы</span>
          <span class="ui-switch" :class="{ on: normalizeSpace }" />
        </label>
        <label class="qe__toggle">
          <input type="checkbox" v-model="numeric" />
          <span>Числовой ответ</span>
          <span class="ui-switch" :class="{ on: numeric }" />
        </label>
        <div v-if="numeric" class="qe__nums">
          <label class="qe__num">
            <span>Погрешность</span>
            <input class="ui-input qe__input--num" type="number" v-model.number="tolerance" min="0" step="0.01" />
          </label>
        </div>
      </div>
    </template>

    <p class="qe__error qe__error--box" v-if="error">{{ error }}</p>

    <div class="qe__actions">
      <button class="ui-btn ui-btn--secondary" type="button" @click="emit('cancelled')">Отмена</button>
      <button
          class="ui-btn ui-btn--primary qe__save"
          :disabled="!isValid || loading"
          type="button"
          @click="submit"
      >
        {{ loading ? 'Сохранение…' : isEditMode ? 'Сохранить' : 'Создать вопрос' }}
      </button>
    </div>
  </div>
</template>

<style scoped lang="scss">
.qe {
  display: flex;
  width: 100%;
  flex-direction: column;
  gap: 16px;
  color: var(--c-ink);

  // ── Тип вопроса ──
  &__types {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 4px;
    padding: 4px;
    border-radius: var(--r-pill);
    background: rgba(23, 46, 74, 0.06);

    @media (max-width: 520px) {
      grid-template-columns: 1fr 1fr;
      border-radius: var(--r-sm);
    }
  }

  &__type {
    min-height: 36px;
    padding: 0 10px;
    border: none;
    border-radius: var(--r-pill);
    background: transparent;
    color: var(--c-ink-2);
    font-family: inherit;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
    transition: background 0.18s, box-shadow 0.18s, color 0.18s;

    &.active {
      background: #FFFFFF;
      color: var(--c-navy-900);
      font-weight: 700;
      box-shadow: 0 4px 12px rgba(23, 46, 74, 0.1);
    }

    &:disabled { opacity: 0.35; cursor: not-allowed; }
  }

  // ── Поля ──
  &__field { display: flex; flex-direction: column; gap: 8px; }
  &__section { display: flex; flex-direction: column; gap: 2px; margin-top: 4px; }

  &__label { font-size: 13px; font-weight: 700; color: var(--c-navy-900); }
  &__optional { margin-left: 4px; font-size: 12px; font-weight: 500; color: var(--c-muted); }
  &__hint { font-size: 12px; color: var(--c-muted); }

  &__textarea {
    min-height: 92px;
    padding: 12px 16px;
    border-radius: var(--r-sm);
    line-height: 1.5;
    resize: vertical;
  }

  &__input {
    min-height: 42px;
    border-radius: var(--r-xs);
    padding: 0 14px;
    font-size: 14px;

    &--sm { min-height: 36px; font-size: 13px; background: rgba(255, 255, 255, 0.6); }
    &--num { width: 90px; min-height: 38px; padding: 0 12px; border-radius: var(--r-xs); font-size: 14px; }
  }

  &__select {
    flex: 1;
    min-width: 0;
    min-height: 38px;
    padding: 0 12px;
    border-radius: var(--r-xs);
    font-size: 14px;
    cursor: pointer;
  }

  // ── Изображение ──
  &__dropzone {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: 22px 16px;
    border-radius: var(--r-sm);
    border: 1.5px dashed var(--c-line-2);
    background: rgba(255, 255, 255, 0.5);
    text-align: center;
    cursor: pointer;
    transition: border-color 0.2s, background 0.2s;

    &:hover, &--over { border-color: var(--c-teal-600); background: rgba(231, 245, 246, 0.7); }
    &--over { border-style: solid; }
  }

  &__dropzone-icon { display: flex; font-size: 30px; color: var(--c-teal-600); }
  &__dropzone-text {
    margin: 0;
    font-size: 14px;
    color: var(--c-ink-2);

    span { color: var(--c-teal-600); font-weight: 700; }
  }
  &__dropzone-hint { margin: 0; font-size: 12px; color: var(--c-muted); }

  &__img-preview {
    position: relative;
    width: 100%;
    max-width: 320px;
    overflow: hidden;
    border-radius: var(--r-sm);
    box-shadow: var(--shadow-card);

    img { display: block; width: 100%; max-height: 200px; object-fit: cover; }
  }

  &__img-remove {
    position: absolute;
    top: 8px;
    right: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    border: none;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.92);
    color: var(--c-danger);
    font-size: 18px;
    cursor: pointer;
    box-shadow: 0 4px 12px rgba(15, 27, 45, 0.2);
  }

  &__img-name {
    display: block;
    padding: 6px 12px;
    overflow: hidden;
    font-size: 12px;
    color: var(--c-ink-2);
    background: rgba(255, 255, 255, 0.9);
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  // ── Варианты ──
  &__options { display: flex; flex-direction: column; gap: 8px; }

  &__option {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 10px;
    border-radius: var(--r-sm);
    background: rgba(255, 255, 255, 0.7);
    box-shadow: inset 0 0 0 1px var(--c-line);
    transition: background 0.18s, box-shadow 0.18s;

    &.correct {
      background: rgba(231, 245, 246, 0.9);
      box-shadow: inset 0 0 0 2px var(--c-teal-600);
    }
  }

  &__mark {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    margin-top: 4px;
    flex-shrink: 0;
    border: none;
    border-radius: 50%;
    background: rgba(35, 73, 112, 0.08);
    color: var(--c-navy-900);
    font-family: inherit;
    font-size: 13px;
    font-weight: 800;
    cursor: pointer;
    transition: background 0.18s, color 0.18s, transform 0.18s;

    &--box { border-radius: 10px; }
    &:active { transform: scale(0.92); }

    .correct & { background: var(--c-teal-600); color: #FFFFFF; font-size: 18px; }
  }

  &__option-fields { flex: 1; display: flex; flex-direction: column; gap: 6px; min-width: 0; }

  &__remove {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    flex-shrink: 0;
    border: none;
    border-radius: 50%;
    background: transparent;
    color: var(--c-muted);
    font-size: 18px;
    cursor: pointer;
    transition: background 0.15s, color 0.15s;

    &:hover:not(:disabled) { background: var(--c-danger-tint); color: var(--c-danger); }
    &:disabled { opacity: 0.3; cursor: not-allowed; }
  }

  .qe__option > &__remove { margin-top: 4px; }

  &__add {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 44px;
    border: 1.5px dashed var(--c-teal-tint-border);
    border-radius: var(--r-sm);
    background: rgba(255, 255, 255, 0.4);
    color: var(--c-teal-600);
    font-family: inherit;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
    transition: background 0.15s, border-color 0.15s;

    svg { font-size: 18px; }
    &:hover { background: rgba(231, 245, 246, 0.8); border-color: var(--c-teal-600); }
  }

  // ── Настройки ──
  &__settings {
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border-radius: var(--r-sm);
    background: rgba(255, 255, 255, 0.7);
    box-shadow: inset 0 0 0 1px var(--c-line);
  }

  &__toggle {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 14px;
    border-bottom: 1px solid var(--c-line);
    font-size: 14px;
    color: var(--c-ink);
    cursor: pointer;
    user-select: none;

    &:last-child { border-bottom: none; }

    input { position: absolute; opacity: 0; pointer-events: none; }
    input:focus-visible ~ .ui-switch { box-shadow: 0 0 0 3px var(--c-teal-tint); }
  }

  &__nums { display: flex; flex-wrap: wrap; gap: 8px 20px; padding: 10px 14px; }
  &__num {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 14px;
    color: var(--c-ink-2);
  }

  // ── Соответствия ──
  &__match {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px;
    border-radius: var(--r-sm);
    background: rgba(255, 255, 255, 0.7);
    box-shadow: inset 0 0 0 1px var(--c-line);
  }

  &__match-pair {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 8px;
  }

  &__match-arrow { font-size: 18px; color: var(--c-teal-600); }

  &__match-foot { display: flex; align-items: center; gap: 8px; }
  &__match-caption { font-size: 12px; font-weight: 700; color: var(--c-muted); }

  // ── Ввод ──
  &__answer {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px;
    border-radius: var(--r-sm);
    background: rgba(255, 255, 255, 0.7);
    box-shadow: inset 0 0 0 1px var(--c-line);
  }

  &__answer-row { display: flex; align-items: center; gap: 6px; }

  &__aliases {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding-left: 12px;
    border-left: 2px solid var(--c-teal-tint-border);
  }

  &__alias-add { align-self: flex-start; padding: 0 8px; svg { font-size: 16px; } }

  // ── Ошибки и действия ──
  &__error { margin: 0; font-size: 13px; font-weight: 600; color: var(--c-danger); }
  &__error--box { padding: 10px 14px; border-radius: var(--r-xs); background: var(--c-danger-tint); }

  &__actions {
    position: sticky;
    bottom: 0;
    z-index: 1;
    display: flex;
    gap: 10px;
    margin: 4px -20px 0;
    padding: 12px 20px 4px;
    background: linear-gradient(to bottom, rgba(250, 252, 253, 0), rgba(250, 252, 253, 0.96) 30%);
  }

  &__save { flex: 1; }
}
</style>
