<script setup lang="ts">
import { ref, computed, onUnmounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { parseQstText, parseQstFile, importQst } from '@/features/quiz/api'
import type { ParsedQuestion } from '@/features/quiz/api'
import type { QuestionIn } from '@/features/quiz/types'
import QuestionEditorModal from '@/features/quiz/shared/QuestionEditorModal.vue'
import { useNavStore } from '@/shared/stores/useNavStore'
import BackIcon from '@iconify-vue/solar/alt-arrow-left-linear'
import FileIcon from '@iconify-vue/solar/upload-minimalistic-linear'
import EditIcon from '@iconify-vue/solar/pen-linear'
import TrashIcon from '@iconify-vue/solar/trash-bin-minimalistic-linear'
import ScanIcon from '@iconify-vue/solar/magic-stick-3-linear'
import CheckIcon from '@iconify-vue/solar/check-read-linear'
import ImportIcon from '@iconify-vue/solar/import-linear'
import WarnIcon from '@iconify-vue/solar/danger-triangle-linear'

const props = defineProps<{ quiz_id: number }>()
const router = useRouter()
const navStore = useNavStore()

// State
const step = ref<'input' | 'preview'>('input')
const rawText = ref('')
const questions = ref<ParsedQuestion[]>([])
const loading = ref(false)
const importing = ref(false)
const error = ref('')
const successMsg = ref('')

// Editor modal
const editModalOpen = ref(false)
const editingQuestionData = ref<QuestionIn | null>(null)
const editingIndex = ref<number | null>(null)

// Stats
const validCount = computed(() => questions.value.filter(q => !q.error).length)
const totalCount = computed(() => questions.value.length)

// ─── Navigator actions ───────────────────────────────────────────────────────

const updateNav = () => {
  if (step.value === 'input') {
    navStore.showActions([
      { label: 'Назад', icon: BackIcon, variant: 'default', onClick: () => router.push(`/quiz/${props.quiz_id}`) },
    ])
  } else {
    navStore.showActions([
      { label: 'Назад', icon: BackIcon, variant: 'default', onClick: () => { step.value = 'input' } },
      {
        label: `Добавить ${validCount.value} вопросов`,
        icon: ImportIcon,
        variant: 'primary',
        disabled: !validCount.value || importing.value,
        onClick: handleImport,
      },
    ])
  }
}

watch([step, validCount, importing], updateNav, { immediate: true })

onUnmounted(() => navStore.showTabs())

// ─── Parse ───────────────────────────────────────────────────────────────────

const handleParseText = async () => {
  if (!rawText.value.trim()) return
  loading.value = true
  error.value = ''
  try {
    const { data } = await parseQstText(rawText.value)
    questions.value = data.questions
    step.value = 'preview'
  } catch (e: any) {
    error.value = e.response?.data?.detail || 'Ошибка парсинга'
  } finally {
    loading.value = false
  }
}

const fileInput = ref<HTMLInputElement | null>(null)
const handleFileUpload = async (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (!file) return
  loading.value = true
  error.value = ''
  try {
    const { data } = await parseQstFile(file)
    questions.value = data.questions
    step.value = 'preview'
  } catch (e: any) {
    error.value = e.response?.data?.detail || 'Ошибка парсинга файла'
  } finally {
    loading.value = false
    if (fileInput.value) fileInput.value.value = ''
  }
}

// ─── Edit question via QuestionEditorModal ───────────────────────────────────

const openEditor = (index: number) => {
  const q = questions.value[index]
  editingIndex.value = index
  if (!q) {return}

  // Convert ParsedQuestion → QuestionIn for the editor
  const correctIndices = q.options.filter(o => o.is_correct).map(o => o.id)
  const options = q.options.map(o => ({ id: o.id, text: o.text }))

  let payload: any = {}
  if (q.type === 'single_choice') {
    payload = {
      single_choice: {
        options,
        correct: correctIndices[0] ?? 0,
        shuffle: true,
      }
    }
  } else {
    payload = {
      multiple_choice: {
        options,
        correct: correctIndices,
        min_choices: 1,
        max_choices: correctIndices.length,
        shuffle: true,
        partial_scoring: false,
      }
    }
  }

  editingQuestionData.value = {
    id: -1, // fake ID — not yet saved
    text: q.text,
    type: q.type as any,
    payload,
    order: index,
  }

  editModalOpen.value = true
}

const onEditorSaved = (updated: QuestionIn) => {
  // Convert back from QuestionIn → ParsedQuestion format
  if (editingIndex.value === null) return

  const q = questions.value[editingIndex.value]
  if (!q) {return}
  q.text = updated.text

  // Extract options from payload
  const p = updated.payload
  if (p.single_choice) {
    q.type = 'single_choice'
    q.options = p.single_choice.options.map((o: any) => ({
      id: o.id,
      text: o.text,
      is_correct: o.id === p.single_choice!.correct,
    }))
    q.error = null
  } else if (p.multiple_choice) {
    q.type = 'multiple_choice'
    const correctSet = new Set(p.multiple_choice.correct)
    q.options = p.multiple_choice.options.map((o: any) => ({
      id: o.id,
      text: o.text,
      is_correct: correctSet.has(o.id),
    }))
    q.error = null
  }

  editModalOpen.value = false
  editingIndex.value = null
  editingQuestionData.value = null
}

const onEditorCancelled = () => {
  editModalOpen.value = false
  editingIndex.value = null
  editingQuestionData.value = null
}

// ─── Remove ──────────────────────────────────────────────────────────────────

const removeQuestion = (index: number) => {
  questions.value = questions.value.filter((_, i) => i !== index)
}

// ─── Import ──────────────────────────────────────────────────────────────────

const handleImport = async () => {
  const valid = questions.value.filter(q => !q.error)
  if (!valid.length) return
  importing.value = true
  error.value = ''
  try {
    const { data } = await importQst({
      quiz_id: props.quiz_id,
      questions: valid.map(q => ({
        text: q.text,
        type: q.type,
        options: q.options,
      })),
    })
    successMsg.value = `Импортировано ${data.imported} вопросов (статус: ${data.status})`
    navStore.showTabs()
    setTimeout(() => router.push(`/quiz/${props.quiz_id}`), 1200)
  } catch (e: any) {
    error.value = e.response?.data?.detail || 'Ошибка импорта'
  } finally {
    importing.value = false
  }
}
</script>

<template>
  <div class="imp">
    <div class="imp__head">
      <button class="ui-icon-btn" type="button" title="Назад" @click="step === 'preview' ? (step = 'input') : router.push(`/quiz/${quiz_id}`)"><BackIcon /></button>
      <div class="imp__head-text">
        <h1 class="imp__title">Импорт вопросов</h1>
        <p class="imp__sub">{{ step === 'input' ? 'Шаг 1 из 2 · текст или файл' : 'Шаг 2 из 2 · проверьте вопросы перед добавлением' }}</p>
      </div>
    </div>

    <!-- Шаг 1: ввод -->
    <div v-if="step === 'input'" class="imp__step">
      <div class="ui-card imp__card">
        <p class="imp__label">Формат QST</p>
        <div class="imp__format">
          <span class="imp__fmt"><b>?</b> Текст вопроса</span>
          <span class="imp__fmt imp__fmt--ok"><b>+</b> Правильный ответ</span>
          <span class="imp__fmt"><b>−</b> Неправильный ответ</span>
        </div>

        <textarea
          v-model="rawText"
          class="ui-input imp__textarea"
          rows="14"
          placeholder="? Вопрос 1&#10;+ Правильный ответ&#10;- Неправильный ответ&#10;&#10;? Вопрос 2&#10;+ Правильный&#10;- Неправильный"
        />

        <div class="imp__actions">
          <button class="ui-btn ui-btn--primary" type="button" :disabled="!rawText.trim() || loading" @click="handleParseText">
            <ScanIcon />{{ loading ? 'Распознаём…' : 'Распознать вопросы' }}
          </button>
          <input ref="fileInput" type="file" accept=".txt,.qst,.docx,.pdf" hidden @change="handleFileUpload" />
          <button class="ui-btn ui-btn--secondary" type="button" :disabled="loading" @click="fileInput?.click()">
            <FileIcon />Загрузить файл
          </button>
        </div>
        <p class="imp__note">Поддерживаются .txt, .qst, .docx и .pdf</p>

        <p v-if="error" class="imp__alert imp__alert--error">{{ error }}</p>
      </div>
    </div>

    <!-- Шаг 2: проверка -->
    <div v-if="step === 'preview'" class="imp__step">
      <div class="imp__stats">
        <div class="ui-stat">
          <span class="ui-stat__label">Всего</span>
          <span class="ui-stat__value">{{ totalCount }}</span>
        </div>
        <div class="ui-stat">
          <span class="ui-stat__label">Корректных</span>
          <span class="ui-stat__value imp__ok">{{ validCount }}</span>
        </div>
        <div class="ui-stat">
          <span class="ui-stat__label">С ошибками</span>
          <span class="ui-stat__value" :class="{ imp__bad: totalCount - validCount > 0 }">{{ totalCount - validCount }}</span>
        </div>
      </div>

      <p v-if="error" class="imp__alert imp__alert--error">{{ error }}</p>
      <p v-if="successMsg" class="imp__alert imp__alert--ok"><CheckIcon />{{ successMsg }}</p>

      <div class="imp__list">
        <div
          v-for="(q, i) in questions"
          :key="i"
          class="ui-card imp__q"
          :class="{ 'imp__q--error': q.error }"
        >
          <div class="imp__q-head">
            <span class="imp__q-num">{{ i + 1 }}</span>
            <span class="ui-chip">{{ q.type === 'single_choice' ? 'Один ответ' : 'Несколько' }}</span>
            <div class="imp__q-actions">
              <button class="imp__q-btn" type="button" @click="openEditor(i)" title="Редактировать"><EditIcon /></button>
              <button class="imp__q-btn imp__q-btn--del" type="button" @click="removeQuestion(i)" title="Удалить"><TrashIcon /></button>
            </div>
          </div>

          <p class="imp__q-text">{{ q.text }}</p>
          <div class="imp__opts">
            <div
              v-for="opt in q.options"
              :key="opt.id"
              class="imp__opt"
              :class="{ correct: opt.is_correct }"
            >
              <span class="imp__opt-mark"><CheckIcon v-if="opt.is_correct" /></span>
              <span>{{ opt.text }}</span>
            </div>
          </div>

          <p v-if="q.error" class="imp__q-error"><WarnIcon />{{ q.error }}</p>
        </div>
      </div>

      <div v-if="!questions.length" class="ui-empty ui-card">
        <WarnIcon class="ui-empty__icon" />
        <p class="ui-empty__title">Вопросы не найдены</p>
        <p class="ui-empty__text">Проверьте формат текста и попробуйте снова</p>
      </div>
    </div>

    <QuestionEditorModal
      :show="editModalOpen"
      :quiz_id="quiz_id"
      :order="editingIndex ?? 0"
      :question="editingQuestionData ?? undefined"
      :local-only="true"
      @saved="onEditorSaved"
      @cancelled="onEditorCancelled"
    />
  </div>
</template>

<style scoped lang="scss">
.imp {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
  max-width: 760px;
  margin: 0 auto;
  box-sizing: border-box;

  &__head { display: flex; align-items: flex-start; gap: 12px; }
  &__head-text { min-width: 0; }
  &__title { margin: 2px 0 4px; font-size: var(--fs-h1); font-weight: 800; color: var(--c-navy-900); }
  &__sub { margin: 0; font-size: 14px; color: var(--c-muted); }

  &__step { display: flex; flex-direction: column; gap: 14px; }

  &__card { display: flex; flex-direction: column; gap: 14px; padding: 18px; }

  &__label { margin: 0; font-size: 13px; font-weight: 700; color: var(--c-navy-900); }

  &__format { display: flex; flex-wrap: wrap; gap: 6px; margin-top: -6px; }
  &__fmt {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 12px;
    border-radius: var(--r-pill);
    background: rgba(35, 73, 112, 0.06);
    font-size: 13px;
    color: var(--c-ink-2);

    b { font-family: ui-monospace, 'SF Mono', Consolas, monospace; font-size: 14px; color: var(--c-navy-900); }
    &--ok { background: var(--c-teal-tint); color: var(--c-teal-600); b { color: var(--c-teal-600); } }
  }

  &__textarea {
    min-height: 260px;
    padding: 14px 16px;
    border-radius: var(--r-sm);
    font-family: ui-monospace, 'SF Mono', Consolas, monospace;
    font-size: 14px;
    line-height: 1.6;
    resize: vertical;
  }

  &__actions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;

    .ui-btn { flex: 1 1 200px; }
    svg { font-size: 18px; }
  }

  &__note { margin: -4px 0 0; font-size: 12px; color: var(--c-muted); }

  &__alert {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    padding: 10px 14px;
    border-radius: var(--r-sm);
    font-size: 14px;
    font-weight: 600;

    svg { font-size: 18px; flex-shrink: 0; }
    &--error { background: var(--c-danger-tint); color: var(--c-danger); }
    &--ok { background: var(--c-success-tint); color: var(--c-success); }
  }

  &__stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
  &__ok { color: var(--c-teal-600); }
  &__bad { color: var(--c-danger); }

  &__list { display: flex; flex-direction: column; gap: 10px; }

  &__q {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 14px 16px;

    &--error { box-shadow: inset 0 0 0 2px rgba(185, 28, 28, 0.35), var(--shadow-card); }
  }

  &__q-head { display: flex; align-items: center; gap: 8px; }
  &__q-num {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    flex-shrink: 0;
    border-radius: 50%;
    background: var(--grad-primary);
    color: #FFFFFF;
    font-size: 12px;
    font-weight: 800;
  }
  &__q-actions { display: flex; gap: 2px; margin-left: auto; }
  &__q-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border: none;
    border-radius: 50%;
    background: transparent;
    color: var(--c-ink-2);
    font-size: 18px;
    cursor: pointer;
    transition: background 0.15s, color 0.15s;

    &:hover { background: rgba(35, 73, 112, 0.08); color: var(--c-navy-900); }
    &--del:hover { background: var(--c-danger-tint); color: var(--c-danger); }
  }

  &__q-text { margin: 0; font-size: 15px; font-weight: 700; line-height: 1.45; color: var(--c-ink); }

  &__opts { display: flex; flex-direction: column; gap: 4px; }
  &__opt {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 6px 10px 6px 6px;
    border-radius: var(--r-xs);
    font-size: 14px;
    color: var(--c-ink-2);

    &.correct { background: rgba(225, 241, 241, 0.92); color: var(--c-teal-600); font-weight: 600; }
  }
  &__opt-mark {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    flex-shrink: 0;
    border-radius: 50%;
    box-shadow: inset 0 0 0 1.5px var(--c-line-2);
    font-size: 14px;

    .correct & { background: var(--c-correct); color: #FFFFFF; box-shadow: none; }
  }

  &__q-error {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 0;
    font-size: 13px;
    font-weight: 600;
    color: var(--c-danger);

    svg { font-size: 16px; flex-shrink: 0; }
  }
}

@media (max-width: 480px) {
  .imp__stats { gap: 6px; }
}
</style>
