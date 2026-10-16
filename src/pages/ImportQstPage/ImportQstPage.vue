<script setup lang="ts">
import { ref, computed, onUnmounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { parseQstText, parseQstFile, importQst } from '@/features/quiz/api'
import type { ParsedQuestion } from '@/features/quiz/api'
import type { QuestionIn } from '@/features/quiz/types'
import QuestionEditorModal from '@/features/quiz/shared/QuestionEditorModal.vue'
import { useNavStore } from '@/shared/stores/useNavStore'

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
      { label: '← Назад', variant: 'default', onClick: () => router.push(`/quiz/${props.quiz_id}`) },
    ])
  } else {
    navStore.showActions([
      { label: '← Назад', variant: 'default', onClick: () => { step.value = 'input' } },
      {
        label: `Добавить ${validCount.value} вопросов`,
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
  <div class="import-page">
    <h1 class="title">Импорт вопросов (QST)</h1>

    <!-- Step 1: Input -->
    <div v-if="step === 'input'" class="input-step">
      <p class="hint">
        Вставьте текст в формате QST или загрузите файл (.txt, .qst, .docx, .pdf)
      </p>

      <div class="format-hint">
        <code>? Текст вопроса</code><br>
        <code>+ Правильный ответ</code><br>
        <code>- Неправильный ответ</code>
      </div>

      <textarea
        v-model="rawText"
        class="textarea"
        rows="14"
        placeholder="? Вопрос 1&#10;+ Правильный ответ&#10;- Неправильный ответ&#10;&#10;? Вопрос 2&#10;+ Правильный&#10;- Неправильный"
      />

      <div class="actions-row">
        <button class="btn-parse" :disabled="!rawText.trim() || loading" @click="handleParseText">
          {{ loading ? 'Распознаём...' : 'Распознать вопросы' }}
        </button>

        <div class="file-upload">
          <input ref="fileInput" type="file" accept=".txt,.qst,.docx,.pdf" hidden @change="handleFileUpload" />
          <button class="btn-file" :disabled="loading" @click="fileInput?.click()">
            <FileIcon />Загрузить файл
          </button>
        </div>
      </div>

      <p v-if="error" class="error">{{ error }}</p>
    </div>

    <!-- Step 2: Preview -->
    <div v-if="step === 'preview'" class="preview-step">
      <div class="stats-bar">
        <span class="stat">Всего: {{ totalCount }}</span>
        <span class="stat stat--ok">Корректных: {{ validCount }}</span>
        <span v-if="totalCount - validCount > 0" class="stat stat--err">
          С ошибками: {{ totalCount - validCount }}
        </span>
      </div>

      <p v-if="error" class="error">{{ error }}</p>
      <p v-if="successMsg" class="success">{{ successMsg }}</p>

      <div class="questions-list">
        <div
          v-for="(q, i) in questions"
          :key="i"
          class="q-card"
          :class="{ 'q-card--error': q.error }"
        >
          <div class="q-header">
            <span class="q-number">#{{ i + 1 }}</span>
            <span class="q-type">{{ q.type === 'single_choice' ? 'Один ответ' : 'Несколько' }}</span>
            <div class="q-actions">
              <button class="q-btn" @click="openEditor(i)" title="Редактировать"><EditIcon /></button>
              <button class="q-btn q-btn--del" @click="removeQuestion(i)" title="Удалить"><TrashIcon /></button>
            </div>
          </div>

          <p class="q-text">{{ q.text }}</p>
          <div class="q-options">
            <div
              v-for="opt in q.options"
              :key="opt.id"
              class="q-opt"
              :class="{ 'q-opt--correct': opt.is_correct }"
            >
              <span class="q-opt-marker">{{ opt.is_correct ? '+' : '−' }}</span>
              <span>{{ opt.text }}</span>
            </div>
          </div>

          <p v-if="q.error" class="q-error">{{ q.error }}</p>
        </div>
      </div>
    </div>

    <!-- Question Editor Modal (for editing individual parsed questions) -->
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
@use '@/shared/styles/_tokens' as *;

.import-page {
  max-width: 700px;
  margin: 0 auto;
  padding: 0 4px;
  padding-bottom: 120px;
  width: 100%;
}

.title {
  margin: 0 0 16px;
  font-size: 20px;
  font-weight: 700;
  color: $text;
}

/* ── Input Step ── */
.input-step {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.hint {
  margin: 0;
  color: $muted;
  font-size: 14px;
}

.format-hint {
  padding: 12px 16px;
  background: $accent-soft;
  border-radius: $r-md;
  font-size: 13px;
  color: $accent;

  code {
    font-family: 'SF Mono', 'Fira Code', monospace;
    font-size: 12px;
  }
}

.textarea {
  width: 100%;
  padding: 14px 16px;
  border: 1.5px solid $border-md;
  border-radius: $r-md;
  font-size: 14px;
  font-family: 'SF Mono', 'Fira Code', monospace;
  color: $text;
  background: $card;
  resize: vertical;
  outline: none;
  transition: border-color 0.2s;
  box-sizing: border-box;

  &:focus { border-color: $teal; }
}

.actions-row {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.btn-parse, .btn-file {
  padding: 12px 24px;
  border: none;
  border-radius: $r-md;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  font-family: inherit;
  transition: opacity 0.2s;

  &:disabled { opacity: 0.5; cursor: not-allowed; }
}

.btn-parse {
  background: $teal;
  color: white;
}

.btn-file {
  background: $accent-soft;
  color: $accent;
  border: 1.5px dashed $accent;
}

/* ── Preview Step ── */
.preview-step {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.stats-bar {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  padding: 12px 16px;
  background: $card;
  border-radius: $r-md;
  border: 1px solid $border;
  box-shadow: $shadow-sm;
}

.stat {
  font-size: 13px;
  font-weight: 600;
  color: $muted;

  &--ok { color: $green; }
  &--err { color: $red; }
}

.questions-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.q-card {
  padding: 16px;
  background: $card;
  border-radius: $r-lg;
  border: 1px solid $border;
  box-shadow: $shadow-sm;

  &--error {
    border-color: rgba(239, 68, 68, 0.3);
    background: $red-soft;
  }
}

.q-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.q-number {
  font-size: 12px;
  font-weight: 700;
  color: $teal;
  background: $teal-soft;
  padding: 2px 8px;
  border-radius: 6px;
}

.q-type {
  font-size: 11px;
  color: $muted;
  background: rgba(0,0,0,0.04);
  padding: 2px 8px;
  border-radius: 6px;
}

.q-actions {
  margin-left: auto;
  display: flex;
  gap: 4px;
}

.q-btn {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 14px;
  padding: 4px;
  border-radius: 6px;
  transition: background 0.15s;

  &:hover { background: rgba(0,0,0,0.05); }
  &--del:hover { background: $red-soft; }
}

.q-text {
  margin: 0 0 8px;
  font-size: 14px;
  font-weight: 500;
  color: $text;
  line-height: 1.5;
}

.q-options {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.q-opt {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 13px;
  color: $text-2;
  padding: 4px 8px;
  border-radius: 6px;

  &--correct {
    background: $green-soft;
    color: $green;
    font-weight: 500;
  }
}

.q-opt-marker {
  font-weight: 700;
  flex-shrink: 0;
  width: 14px;
}

.q-error {
  margin: 8px 0 0;
  font-size: 12px;
  color: $red;
  font-weight: 500;
}

.error {
  color: $red;
  font-size: 13px;
  margin: 0;
}

.success {
  color: $green;
  font-size: 14px;
  font-weight: 600;
  margin: 0;
}
</style>
