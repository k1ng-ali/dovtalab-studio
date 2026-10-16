<script setup lang="ts">
import { ref, computed, onMounted, watch } from "vue"
import { useRouter } from "vue-router"
import { useQuiz } from "@/features/quiz/store.ts"
import type { QuestionIn, ContextIn } from "@/features/quiz/types.ts"
import QuestionEditorModal from "@/features/quiz/shared/QuestionEditorModal.vue"
import QuestionPreview     from "@/features/quiz/shared/Questionpreview.vue"
import ContextEditor       from "@/features/quiz/shared/ContextEditor.vue"
import StatusBadge         from "@/features/quiz/shared/StatusBadge.vue"
import McDelete2Line from '@iconify-vue/solar/trash-bin-minimalistic-linear'
import FlPenSparkle from '@iconify-vue/solar/pen-linear'
import ImportIcon from '@iconify-vue/solar/import-linear'
import AddIcon from '@iconify-vue/solar/add-circle-linear'
import ContextIcon from '@iconify-vue/solar/document-add-linear'
import SearchIcon from '@iconify-vue/solar/magnifer-linear'
import ImageIcon from '@iconify-vue/solar/gallery-linear'
import PendingIcon from '@iconify-vue/solar/clock-circle-linear'
import EmptyIcon from '@iconify-vue/solar/notebook-linear'
import PrevIcon from '@iconify-vue/solar/alt-arrow-left-linear'
import NextIcon from '@iconify-vue/solar/alt-arrow-right-linear'
//import {useMessage} from "@/shared/alerts/useMessage.ts";

//const messageStore = useMessage();

const props = defineProps<{ quiz_id: number }>()

const quizStore = useQuiz()
const router = useRouter()
const questions  = ref<QuestionIn[]>([])
const contexts   = ref<ContextIn[]>([])
const loading    = ref(true)

const newEditorFor       = ref<{ contextId: number | null } | null>(null)
const editingQuestion    = ref<QuestionIn | null>(null)
const previewQuestion    = ref<QuestionIn | null>(null)
const contextEditorState = ref<"new" | number | null>(null)

const TYPE_LABELS: Record<string, string> = {
  single_choice:   "Один",
  multiple_choice: "Несколько",
  matching:        "Соответствие",
  input:           "Ввод",
}

const TYPE_COLORS: Record<string, string> = {
  single_choice:   "#0B6B70",
  multiple_choice: "#1E3F63",
  matching:        "#E8833A",
  input:           "#4EBEC2",
}

onMounted(async () => {
  try {
    const [q, c] = await Promise.all([
      quizStore.fetchQuestions(props.quiz_id),
      quizStore.fetchContexts(props.quiz_id),
    ])
    questions.value = q
    contexts.value  = c
  } finally {
    loading.value = false
  }
})

const freeQuestions = computed(() => questions.value.filter(q => !q.context_id))

// ── Поиск, фильтры, пагинация ──
// Без фильтров — группировка по контекстам; с фильтром — плоский список с номерами страниц.
const PAGE_SIZE = 20
const search       = ref("")
const typeFilter   = ref<string>("all")
const statusFilter = ref<string>("all")
const page         = ref(1)

const isFiltering = computed(() =>
    !!search.value.trim() || typeFilter.value !== "all" || statusFilter.value !== "all"
)

const filteredQuestions = computed(() => {
  const s = search.value.trim().toLowerCase()
  return questions.value.filter(q =>
      (typeFilter.value === "all" || q.type === typeFilter.value) &&
      (statusFilter.value === "all" || (q.status ?? "draft") === statusFilter.value) &&
      (!s || q.text.toLowerCase().includes(s))
  )
})

// Плоский список (фильтр) или вопросы без контекста — постранично
const pagedSource = computed(() => isFiltering.value ? filteredQuestions.value : freeQuestions.value)
const pageCount   = computed(() => Math.max(1, Math.ceil(pagedSource.value.length / PAGE_SIZE)))
const pageItems   = computed(() => pagedSource.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE))
const pageOffset  = computed(() => (page.value - 1) * PAGE_SIZE)

watch([search, typeFilter, statusFilter], () => { page.value = 1 })
watch(pageCount, (n) => { if (page.value > n) page.value = n })

function resetFilters() {
  search.value = ""
  typeFilter.value = "all"
  statusFilter.value = "all"
}

function contextTitle(id: number | null | undefined) {
  return id ? contexts.value.find(c => c.id === id)?.title ?? null : null
}

function questionsForContext(ctxId: number) {
  return questions.value.filter(q => q.context_id === ctxId)
}

const somethingOpen = computed(() =>
    !!previewQuestion.value || contextEditorState.value !== null
)

// ── Modal state ──
const modalOpen = computed(() => !!newEditorFor.value || !!editingQuestion.value)

const modalQuestion = computed(() => editingQuestion.value ?? undefined)

const modalOrder = computed(() => {
  if (editingQuestion.value) return editingQuestion.value.order
  const ctxId = newEditorFor.value?.contextId
  if (ctxId !== null && ctxId !== undefined) return questionsForContext(ctxId).length
  return freeQuestions.value.length
})

const modalContextId = computed<number | null>(():any => {
  if (editingQuestion.value) return editingQuestion.value.context_id
  return newEditorFor.value?.contextId ?? null
})

function closeAll() {
  newEditorFor.value       = null
  editingQuestion.value    = null
  previewQuestion.value    = null
  contextEditorState.value = null
}

function openNewQuestion(contextId: number | null) { closeAll(); newEditorFor.value = { contextId } }
function openEditQuestion(q: QuestionIn)           { closeAll(); editingQuestion.value = q }

function openPreview(q: QuestionIn) {
  if (previewQuestion.value?.id === q.id) { previewQuestion.value = null; return }
  previewQuestion.value = q
  editingQuestion.value = null
  newEditorFor.value    = null
}

function openNewContext()           {
  //messageStore.warning("Временно недоступно")
  closeAll();
  contextEditorState.value = "new"
}

function openEditContext(id: number){ closeAll(); contextEditorState.value = id }

function onQuestionCreated(q: QuestionIn) {
  questions.value.push(q)
  newEditorFor.value = null
}

function onQuestionUpdated(updated: QuestionIn) {
  const idx = questions.value.findIndex(q => q.id === updated.id)
  if (idx !== -1) questions.value[idx] = updated
  if (previewQuestion.value?.id === updated.id) previewQuestion.value = updated
  editingQuestion.value = null
}

async function deleteQuestion(id: number) {
  if (!confirm("Удалить вопрос?")) return
  await quizStore.deleteQuestion(id)
  questions.value = questions.value.filter(q => q.id !== id)
  if (editingQuestion.value?.id === id) editingQuestion.value = null
  if (previewQuestion.value?.id === id) previewQuestion.value = null
}

function onContextSaved(ctx: ContextIn) {
  if (contextEditorState.value === "new") {
    contexts.value.push(ctx)
  } else {
    const idx = contexts.value.findIndex(c => c.id === ctx.id)
    if (idx !== -1) contexts.value[idx] = ctx
  }
  contextEditorState.value = null
}

async function deleteContext(id: number) {
  if (!confirm("Удалить контекст? Вопросы останутся без привязки.")) return
  await quizStore.deleteContext(id)
  contexts.value  = contexts.value.filter(c => c.id !== id)
  questions.value = questions.value.map(q =>
      q.context_id === id ? { ...q, context_id: null } : q
  )
}
</script>

<template>
  <section class="ql">

    <!-- ── Заголовок секции ── -->
    <div class="ql__header">
      <div class="ql__header-left">
        <h2 class="ql__title">Вопросы</h2>
        <span class="ql__count">{{ questions.length }}</span>
      </div>
      <div class="ql__header-actions" v-if="!somethingOpen && !loading">
        <button class="ui-btn ui-btn--secondary ui-btn--sm" type="button" @click="router.push(`/quiz/${quiz_id}/import`)">
          <ImportIcon />Импорт
        </button>
        <button class="ui-btn ui-btn--secondary ui-btn--sm" type="button" @click="openNewContext">
          <ContextIcon />Контекст
        </button>
        <button class="ui-btn ui-btn--primary ui-btn--sm" type="button" @click="openNewQuestion(null)">
          <AddIcon />Вопрос
        </button>
      </div>
    </div>

    <!-- ── Поиск и фильтры ── -->
    <div v-if="!loading && questions.length" class="ql__toolbar">
      <label class="ql__search">
        <SearchIcon class="ql__search-icon" />
        <input v-model="search" class="ui-input ql__search-input" type="search" placeholder="Поиск по тексту вопроса" />
      </label>
      <select v-model="typeFilter" class="ui-input ql__select" aria-label="Тип вопроса">
        <option value="all">Все типы</option>
        <option v-for="(label, key) in TYPE_LABELS" :key="key" :value="key">{{ label }}</option>
      </select>
      <select v-model="statusFilter" class="ui-input ql__select" aria-label="Статус">
        <option value="all">Все статусы</option>
        <option value="published">Опубликованы</option>
        <option value="moderating">На модерации</option>
        <option value="draft">Черновики</option>
      </select>
      <button v-if="isFiltering" type="button" class="ui-btn ui-btn--ghost ui-btn--sm" @click="resetFilters">Сбросить</button>
    </div>

    <!-- ── Загрузка ── -->
    <template v-if="loading">
      <div class="ui-skeleton ql__skeleton" v-for="i in 3" :key="i" />
    </template>

    <!-- ══ ПЛОСКИЙ СПИСОК ПО ФИЛЬТРУ ══════════════════════════════════ -->
    <template v-else-if="isFiltering">
      <p class="ql__found">Найдено: {{ filteredQuestions.length }}</p>
      <div v-if="pageItems.length" class="ql__table ui-card ui-card--list">
        <template v-for="(q, idx) in pageItems" :key="q.id">
          <div v-if="previewQuestion?.id === q.id" class="ql__panel">
            <QuestionPreview
                :question="previewQuestion" :index="pageOffset + idx + 1"
                @edit="openEditQuestion(q)" @delete="deleteQuestion(q.id)" @close="closeAll"
            />
          </div>
          <div v-else class="qrow" :class="{ 'qrow--dimmed': somethingOpen }" @click="!somethingOpen && openPreview(q)">
            <span class="qrow__num">{{ pageOffset + idx + 1 }}</span>
            <span class="qrow__main">
              <span class="qrow__text">{{ q.text }}</span>
              <span v-if="contextTitle(q.context_id)" class="qrow__ctx">{{ contextTitle(q.context_id) }}</span>
            </span>
            <span class="qrow__type" :style="{ color: TYPE_COLORS[q.type], background: TYPE_COLORS[q.type] + '1A' }">{{ TYPE_LABELS[q.type] }}</span>
            <span class="qrow__state">
              <StatusBadge v-if="q.status && q.status !== 'published'" :status="q.status" />
              <span v-if="q.has_pending_moderation" class="ui-chip ui-chip--warning" title="Есть правки на модерации"><PendingIcon />Правки</span>
              <ImageIcon v-if="q.image_url" class="qrow__img" title="С картинкой" />
            </span>
            <span class="qrow__btns" v-if="!somethingOpen">
              <button class="qrow__btn" type="button" title="Редактировать" @click.stop="openEditQuestion(q)"><FlPenSparkle /></button>
              <button class="qrow__btn qrow__btn--danger" type="button" title="Удалить" @click.stop="deleteQuestion(q.id)"><McDelete2Line /></button>
            </span>
          </div>
        </template>
      </div>
      <div v-else class="ui-empty ui-card">
        <SearchIcon class="ui-empty__icon" />
        <p class="ui-empty__title">Ничего не найдено</p>
        <button type="button" class="ui-btn ui-btn--secondary ui-btn--sm" @click="resetFilters">Сбросить фильтры</button>
      </div>
    </template>

    <template v-else>

      <!-- ══ КОНТЕКСТЫ ══════════════════════════════════════════════ -->
      <div v-for="ctx in contexts" :key="ctx.id" class="ql__context ui-card">

        <!-- Редактор контекста инлайн -->
        <div v-if="contextEditorState === ctx.id" class="ql__panel">
          <ContextEditor
              :quiz_id="quiz_id" :order="ctx.order" :context="ctx"
              @saved="onContextSaved" @cancelled="closeAll"
          />
        </div>

        <template v-else>
          <div class="ql__ctx-header">
            <div class="ql__ctx-meta">
              <span class="ui-chip ui-chip--teal">Контекст</span>
              <span class="ql__ctx-title">{{ ctx.title }}</span>
              <StatusBadge v-if="ctx.status && ctx.status !== 'published'" :status="ctx.status" />
            </div>
            <div class="qrow__btns" v-if="!somethingOpen">
              <button class="qrow__btn" type="button" title="Редактировать" @click="openEditContext(ctx.id)"><FlPenSparkle /></button>
              <button class="qrow__btn qrow__btn--danger" type="button" title="Удалить" @click="deleteContext(ctx.id)"><McDelete2Line /></button>
            </div>
          </div>

          <div class="ql__ctx-body">
            <p class="ql__ctx-text">{{ ctx.text }}</p>
            <p v-if="ctx.rule" class="ql__ctx-rule"><b>Правило:</b> {{ ctx.rule }}</p>
          </div>
        </template>

        <!-- Вопросы контекста -->
        <div class="ql__ctx-questions" v-if="questionsForContext(ctx.id).length > 0">
          <template v-for="(q, idx) in questionsForContext(ctx.id)" :key="q.id">
            <div v-if="previewQuestion?.id === q.id" class="ql__panel">
              <QuestionPreview
                  :question="previewQuestion" :index="idx + 1"
                  @edit="openEditQuestion(q)" @delete="deleteQuestion(q.id)" @close="closeAll"
              />
            </div>
            <div v-else class="qrow" :class="{ 'qrow--dimmed': somethingOpen }" @click="!somethingOpen && openPreview(q)">
              <span class="qrow__num">{{ idx + 1 }}</span>
              <span class="qrow__main"><span class="qrow__text">{{ q.text }}</span></span>
              <span class="qrow__type" :style="{ color: TYPE_COLORS[q.type], background: TYPE_COLORS[q.type] + '1A' }">{{ TYPE_LABELS[q.type] }}</span>
              <span class="qrow__state">
                <StatusBadge v-if="q.status && q.status !== 'published'" :status="q.status" />
                <span v-if="q.has_pending_moderation" class="ui-chip ui-chip--warning" title="Есть правки на модерации"><PendingIcon />Правки</span>
                <ImageIcon v-if="q.image_url" class="qrow__img" title="С картинкой" />
              </span>
              <span class="qrow__btns" v-if="!somethingOpen">
                <button class="qrow__btn" type="button" title="Редактировать" @click.stop="openEditQuestion(q)"><FlPenSparkle /></button>
                <button class="qrow__btn qrow__btn--danger" type="button" title="Удалить" @click.stop="deleteQuestion(q.id)"><McDelete2Line /></button>
              </span>
            </div>
          </template>
        </div>

        <button v-if="!somethingOpen" class="ql__btn-add-q" type="button" @click="openNewQuestion(ctx.id)">
          <AddIcon />Вопрос в контекст
        </button>
      </div>
      <!-- ══ /КОНТЕКСТЫ ════════════════════════════════════════════ -->

      <!-- Редактор нового контекста -->
      <div v-if="contextEditorState === 'new'" class="ql__panel ui-card">
        <ContextEditor
            :quiz_id="quiz_id" :order="contexts.length"
            @saved="onContextSaved" @cancelled="closeAll"
        />
      </div>

      <!-- ══ БЕЗ КОНТЕКСТА ══════════════════════════════════════════ -->
      <template v-if="freeQuestions.length > 0">
        <div v-if="contexts.length" class="ql__free-header">
          <span class="ql__free-label">Без контекста</span>
          <span class="ql__count">{{ freeQuestions.length }}</span>
        </div>

        <div class="ql__table ui-card ui-card--list">
          <template v-for="(q, idx) in pageItems" :key="q.id">
            <div v-if="previewQuestion?.id === q.id" class="ql__panel">
              <QuestionPreview
                  :question="previewQuestion" :index="pageOffset + idx + 1"
                  @edit="openEditQuestion(q)" @delete="deleteQuestion(q.id)" @close="closeAll"
              />
            </div>
            <div v-else class="qrow" :class="{ 'qrow--dimmed': somethingOpen }" @click="!somethingOpen && openPreview(q)">
              <span class="qrow__num">{{ pageOffset + idx + 1 }}</span>
              <span class="qrow__main"><span class="qrow__text">{{ q.text }}</span></span>
              <span class="qrow__type" :style="{ color: TYPE_COLORS[q.type], background: TYPE_COLORS[q.type] + '1A' }">{{ TYPE_LABELS[q.type] }}</span>
              <span class="qrow__state">
                <StatusBadge v-if="q.status && q.status !== 'published'" :status="q.status" />
                <span v-if="q.has_pending_moderation" class="ui-chip ui-chip--warning" title="Есть правки на модерации"><PendingIcon />Правки</span>
                <ImageIcon v-if="q.image_url" class="qrow__img" title="С картинкой" />
              </span>
              <span class="qrow__btns" v-if="!somethingOpen">
                <button class="qrow__btn" type="button" title="Редактировать" @click.stop="openEditQuestion(q)"><FlPenSparkle /></button>
                <button class="qrow__btn qrow__btn--danger" type="button" title="Удалить" @click.stop="deleteQuestion(q.id)"><McDelete2Line /></button>
              </span>
            </div>
          </template>
        </div>
      </template>

      <!-- Заглушка пустого состояния -->
      <div
          v-if="!somethingOpen && !modalOpen && contexts.length === 0 && questions.length === 0"
          class="ui-empty ui-card"
      >
        <EmptyIcon class="ui-empty__icon" />
        <p class="ui-empty__title">Вопросов пока нет</p>
        <p class="ui-empty__text">Добавьте вопрос вручную или импортируйте из файла</p>
      </div>
    </template>

    <!-- ── Пагинация ── -->
    <nav v-if="!loading && pageCount > 1" class="ql__pager" aria-label="Страницы">
      <button type="button" class="ui-icon-btn ql__pager-btn" :disabled="page === 1" @click="page--"><PrevIcon /></button>
      <button
          v-for="n in pageCount"
          :key="n"
          type="button"
          class="ql__pager-num"
          :class="{ active: n === page }"
          @click="page = n"
      >{{ n }}</button>
      <button type="button" class="ui-icon-btn ql__pager-btn" :disabled="page === pageCount" @click="page++"><NextIcon /></button>
    </nav>
  </section>

  <!-- ══ МОДАЛЬНЫЙ РЕДАКТОР ВОПРОСА ══════════════════════════════════════════ -->
  <QuestionEditorModal
      :show="modalOpen"
      :quiz_id="quiz_id"
      :order="modalOrder"
      :context_id="modalContextId"
      :question="modalQuestion"
      @saved="editingQuestion ? onQuestionUpdated($event) : onQuestionCreated($event)"
      @cancelled="closeAll"
  />
</template>

<style scoped lang="scss">
.ql {
  display: flex;
  flex-direction: column;
  gap: 12px;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 10px;
    padding: 6px 6px 0;
  }

  &__header-left { display: flex; align-items: center; gap: 8px; }
  &__title { margin: 0; font-size: 20px; font-weight: 800; color: var(--c-navy-900); }

  &__count {
    padding: 2px 9px;
    border-radius: var(--r-pill);
    background: rgba(35, 73, 112, 0.08);
    font-size: 12px;
    font-weight: 700;
    color: var(--c-ink-2);
  }

  &__header-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;

    :deep(svg) { font-size: 17px; }
  }

  &__toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }

  &__search { position: relative; flex: 1 1 260px; }

  &__search-icon {
    position: absolute;
    left: 16px;
    top: 50%;
    transform: translateY(-50%);
    font-size: 18px;
    color: var(--c-muted);
    pointer-events: none;
  }

  &__search-input { padding-left: 44px; min-height: 42px; }

  &__select {
    width: auto;
    min-height: 42px;
    padding: 0 36px 0 16px;
    cursor: pointer;
    appearance: none;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23556274' stroke-width='2' stroke-linecap='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right 14px center;
  }

  &__found { margin: 0; padding: 0 6px; font-size: 13px; font-weight: 600; color: var(--c-muted); }

  &__skeleton { height: 64px; }

  &__panel { padding: 4px; }

  /* ── Контекст ── */
  &__context { overflow: hidden; }

  &__ctx-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 14px 16px 6px;
  }

  &__ctx-meta { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; min-width: 0; }
  &__ctx-title { font-size: 15px; font-weight: 700; color: var(--c-navy-900); }

  &__ctx-body { padding: 0 16px 12px; }

  &__ctx-text {
    margin: 0;
    font-size: 14px;
    line-height: 1.55;
    color: var(--c-ink-2);
    white-space: pre-line;
    display: -webkit-box;
    -webkit-line-clamp: 4;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  &__ctx-rule {
    margin: 8px 0 0;
    padding: 8px 12px;
    border-radius: 12px;
    background: var(--c-teal-tint);
    font-size: 13px;
    color: var(--c-ink);
  }

  &__ctx-questions { border-top: 1px solid var(--c-line); }

  &__btn-add-q {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    width: 100%;
    padding: 12px;
    border: none;
    border-top: 1px solid var(--c-line);
    background: transparent;
    font-family: inherit;
    font-size: 13px;
    font-weight: 700;
    color: var(--c-teal-600);
    cursor: pointer;

    &:hover { background: rgba(231, 245, 246, 0.6); }
    svg { font-size: 17px; }
  }

  &__free-header { display: flex; align-items: center; gap: 8px; padding: 6px 6px 0; }
  &__free-label { font-size: 14px; font-weight: 700; color: var(--c-navy-900); }

  /* ── Пагинация ── */
  &__pager {
    display: flex;
    justify-content: center;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px;
    padding-top: 4px;
  }

  &__pager-btn { width: 36px; height: 36px; font-size: 18px; &:disabled { opacity: 0.35; cursor: default; } }

  &__pager-num {
    min-width: 36px;
    height: 36px;
    padding: 0 8px;
    border: none;
    border-radius: var(--r-pill);
    background: transparent;
    font-family: inherit;
    font-size: 14px;
    font-weight: 600;
    color: var(--c-ink-2);
    cursor: pointer;

    &:hover { background: rgba(255, 255, 255, 0.7); }
    &.active { background: var(--c-navy-900); color: #FFFFFF; }
  }
}

/* ── Строка вопроса (таблица) ── */
.qrow {
  display: grid;
  grid-template-columns: 34px minmax(0, 1fr) auto;
  grid-template-areas:
    "num main btns"
    "num meta meta";
  align-items: center;
  gap: 4px 12px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--c-line);
  cursor: pointer;
  transition: background 0.15s ease;

  &:last-child { border-bottom: none; }
  &:hover { background: rgba(255, 255, 255, 0.55); }
  &--dimmed { opacity: 0.45; cursor: default; }

  &__num {
    grid-area: num;
    align-self: start;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: rgba(35, 73, 112, 0.07);
    font-size: 12px;
    font-weight: 800;
    color: var(--c-ink-2);
  }

  &__main { grid-area: main; display: flex; flex-direction: column; gap: 2px; min-width: 0; }

  &__text {
    font-size: 14px;
    font-weight: 500;
    line-height: 1.4;
    color: var(--c-ink);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  &__ctx { font-size: 12px; font-weight: 600; color: var(--c-teal-600); }

  &__type {
    grid-area: meta;
    justify-self: start;
    padding: 3px 10px;
    border-radius: var(--r-pill);
    font-size: 12px;
    font-weight: 700;
    white-space: nowrap;
  }

  &__state {
    grid-area: meta;
    justify-self: start;
    display: flex;
    align-items: center;
    gap: 6px;
    margin-left: 110px;

    :deep(.ui-chip svg) { font-size: 14px; }
  }

  &__img { font-size: 17px; color: var(--c-muted); }

  &__btns { grid-area: btns; display: flex; gap: 4px; }

  &__btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    border: none;
    border-radius: 50%;
    background: transparent;
    color: var(--c-ink-2);
    font-size: 18px;
    cursor: pointer;
    transition: background 0.15s ease;

    &:hover { background: rgba(35, 73, 112, 0.08); }
    &--danger:hover { background: var(--c-danger-tint); color: var(--c-danger); }
  }

  @media (min-width: 900px) {
    grid-template-columns: 34px minmax(0, 1fr) 130px 190px 76px;
    grid-template-areas: "num main type state btns";

    &__type { grid-area: type; }
    &__state { grid-area: state; margin-left: 0; }
    &__num { align-self: center; }
  }
}
</style>
