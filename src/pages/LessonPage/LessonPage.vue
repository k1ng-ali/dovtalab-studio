<script setup lang="ts">
// Разбор задания на уроке: во весь экран, управление с клавиатуры или пульта презентаций.
import { computed, onBeforeUnmount, onMounted, ref } from "vue"
import { useRouter } from "vue-router"
import CloseIcon from "@iconify-vue/solar/close-circle-linear"
import FullscreenIcon from "@iconify-vue/solar/full-screen-linear"
import BackIcon from "@iconify-vue/solar/alt-arrow-left-linear"
import NextIcon from "@iconify-vue/solar/alt-arrow-right-linear"
import WarningIcon from "@iconify-vue/solar/danger-triangle-linear"
import * as api from "@/features/classroom/api"
import LessonQuestion from "@/features/classroom/components/LessonQuestion.vue"
import RemedialModal from "@/features/classroom/components/RemedialModal.vue"
import { apiError } from "@/features/classroom/format"
import { useMessage } from "@/shared/alerts/useMessage"
import type { Assignment, AssignmentLesson } from "@/features/classroom/types"

const props = defineProps<{ assignment_id: number }>()

const router = useRouter()
const msg = useMessage()

// ── State ─────────────────────────────────────────────────────────────────────
const lesson = ref<AssignmentLesson | null>(null)
const errorMessage = ref("")
const started = ref(false)
const index = ref(0)
const revealedIds = ref(new Set<number>())
const main = ref<HTMLElement | null>(null)
const showRemedial = ref(false)

const questions = computed(() => lesson.value?.questions ?? [])
const question = computed(() => questions.value[index.value] ?? null)
const revealed = computed(() => !!question.value && revealedIds.value.has(question.value.question_id))
const isLast = computed(() => index.value === questions.value.length - 1)

onMounted(async () => {
  window.addEventListener("keydown", onKey)
  try {
    const { data } = await api.assignmentLesson(props.assignment_id)
    lesson.value = data
    // Предупреждать не о чем — сразу к вопросам
    started.value = data.pending === 0
  } catch (e) {
    errorMessage.value = apiError(e, "Не удалось загрузить разбор")
  }
})

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKey)
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
})

// ── Действия ──────────────────────────────────────────────────────────────────
function go(step: number) {
  const target = index.value + step
  if (target < 0 || target >= questions.value.length) return
  index.value = target
  main.value?.scrollTo({ top: 0 })
}

function toggleAnswer() {
  if (!question.value) return
  const id = question.value.question_id
  if (!revealedIds.value.delete(id)) revealedIds.value.add(id)
}

function close() {
  router.replace({ name: "assignment", params: { assignment_id: props.assignment_id } })
}

function onRemedialCreated(created: Assignment) {
  showRemedial.value = false
  msg.success(`Отработка отправлена: ${created.assigned_count} уч.`)
}

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
  else document.documentElement.requestFullscreen?.().catch(() => {})
}

// После клика мышью фокус остаётся на кнопке, и пробел нажал бы её ещё раз
function dropFocus(e: MouseEvent) {
  if (e.detail > 0) (document.activeElement as HTMLElement | null)?.blur()
}

function onKey(e: KeyboardEvent) {
  if (e.ctrlKey || e.altKey || e.metaKey) return
  if (showRemedial.value) {
    if (e.key === "Escape") showRemedial.value = false
    return
  }
  if (e.key === "Escape") return close()
  if (!started.value || !question.value) return
  const onControl = (e.target as HTMLElement).closest?.("button, summary")
  switch (e.key) {
    case "ArrowRight": case "PageDown": go(1); break
    case "ArrowLeft": case "PageUp": go(-1); break
    case " ": case "Enter":
      if (onControl) return
      toggleAnswer()
      break
    default: return
  }
  e.preventDefault()
}
</script>

<template>
  <div class="lesson" @click="dropFocus">
    <header class="lesson__head">
      <div class="lesson__title">
        <b>{{ lesson?.title }}</b>
        <span v-if="lesson">{{ lesson.classroom_title }} · сдали {{ lesson.completed }} из {{ lesson.assigned }}</span>
      </div>
      <span v-if="started && question" class="lesson__counter">{{ index + 1 }} / {{ questions.length }}</span>
      <button type="button" class="ui-icon-btn" title="Во весь экран" aria-label="Во весь экран" @click="toggleFullscreen">
        <FullscreenIcon />
      </button>
      <button type="button" class="ui-icon-btn" title="Закрыть (Esc)" aria-label="Закрыть" @click="close"><CloseIcon /></button>
    </header>

    <main ref="main" class="lesson__main">
      <!-- 1. Загрузка / ошибка -->
      <p v-if="errorMessage" class="note">{{ errorMessage }}</p>
      <div v-else-if="!lesson" class="ui-skeleton lesson__skeleton" />

      <!-- 2. Ещё никто не ответил -->
      <p v-else-if="!questions.length" class="note">Разбирать пока нечего: ученики ещё не ответили ни на один вопрос.</p>

      <!-- 3. Сдали не все -->
      <div v-else-if="!started" class="note">
        <WarningIcon class="note__icon" />
        <b>Задание ещё могут сдать: {{ lesson.pending }} уч.</b>
        <span>На разборе они увидят правильные ответы. Можно сначала закрыть задание или дождаться срока.</span>
        <div class="note__actions">
          <button type="button" class="ui-btn ui-btn--ghost" @click="close">Вернуться</button>
          <button type="button" class="ui-btn ui-btn--primary" @click="started = true">Всё равно начать</button>
        </div>
      </div>

      <!-- 4. Вопрос -->
      <LessonQuestion v-else-if="question" :key="question.question_id" :question="question" :revealed="revealed" />
    </main>

    <footer v-if="started && question" class="lesson__foot">
      <button type="button" class="ui-btn ui-btn--ghost" :disabled="index === 0" @click="go(-1)"><BackIcon />Назад</button>
      <span class="lesson__stat">
        № {{ question.number }} в тесте · верно {{ question.correct }} из {{ question.answered }}
      </span>
      <button type="button" class="ui-btn ui-btn--primary" @click="toggleAnswer">
        {{ revealed ? "Скрыть ответ" : "Показать ответ" }}
      </button>
      <button v-if="isLast && lesson?.completed" type="button" class="ui-btn ui-btn--ghost" @click="showRemedial = true">Дать отработку</button>
      <button v-else type="button" class="ui-btn ui-btn--ghost" :disabled="isLast" @click="go(1)">Дальше<NextIcon /></button>
    </footer>

    <RemedialModal :show="showRemedial" :source="{ assignment_id }" hide-names
                   @close="showRemedial = false" @created="onRemedialCreated" />
  </div>
</template>

<style scoped lang="scss">
.lesson {
  position: fixed;
  inset: 0;
  z-index: 900;   /* поверх сайдбара и колокольчика */
  display: flex;
  flex-direction: column;
  background-color: var(--c-ground);
  background-image: var(--grad-ground);

  &__head, &__foot {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 14px clamp(14px, 2.4vw, 40px);
  }

  &__title {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    b { font-size: 17px; color: var(--c-navy-900); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    span { font-size: 13px; color: var(--c-muted); }
  }

  &__counter { font-size: 18px; font-weight: 800; color: var(--c-navy-900); white-space: nowrap; }

  &__main {
    flex: 1;
    min-height: 0;
    display: flex;
    overflow-y: auto;
    padding: 12px clamp(14px, 4vw, 72px);
  }

  &__skeleton { width: 100%; height: 60%; margin: auto; border-radius: var(--r-xl); }
  &__stat { flex: 1; text-align: center; font-size: 15px; color: var(--c-ink-2); }

  @media (max-width: 720px) {
    &__foot { flex-wrap: wrap; justify-content: space-between; }
    &__stat { flex: 1 0 100%; order: -2; }
    &__foot .ui-btn--primary { flex: 1 0 100%; order: -1; }
  }
}

.note {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  max-width: 520px;
  margin: auto;
  font-size: 17px;
  line-height: 1.5;
  text-align: center;
  color: var(--c-ink-2);

  b { font-size: 22px; color: var(--c-navy-900); }
  &__icon { font-size: 48px; color: var(--c-warning); }
  &__actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin-top: 8px; }
}
</style>
