<script setup lang="ts">
import { onMounted, ref, computed } from "vue"
import { useQuiz } from "@/features/quiz/store.ts"
import { useRouter } from "vue-router"
import type { QuizIn, QuizModerationOut } from "@/features/quiz/types.ts"
import IoOutlineCopy from '@iconify-vue/solar/copy-linear'
import McDelete2Line from '@iconify-vue/solar/trash-bin-minimalistic-linear'
import ByEdit from '@iconify-vue/solar/pen-new-square-linear'
import BackIcon from '@iconify-vue/solar/alt-arrow-left-linear'
import CalendarIcon from '@iconify-vue/solar/calendar-linear'
import TimerIcon from '@iconify-vue/solar/stopwatch-linear'
import LangIcon from '@iconify-vue/solar/global-linear'
import { quizLanguageLabel } from '@/features/quiz/languages.ts'
import PendingIcon from '@iconify-vue/solar/clock-circle-linear'
import RejectedIcon from '@iconify-vue/solar/close-circle-linear'
import SendIcon from '@iconify-vue/solar/plain-linear'
import { subjectInitials, subjectTint } from '@/shared/lib/subjectTint.ts'
import QuizEditor from "@/features/quiz/shared/QuizEditor.vue"
import StatusBadge from "@/features/quiz/shared/StatusBadge.vue"

const props = defineProps<{ quiz_id: number }>()

const quizStore = useQuiz()
const router    = useRouter()

const quiz      = ref<QuizIn | null>(null)
const isEditing = ref(false)
const copyHint  = ref(false)
const deleting  = ref(false)
const submitting = ref(false)
const moderationInfo = ref<QuizModerationOut | null>(null)

const canSubmitForModeration = computed(() => {
  if (!quiz.value) return false
  return quiz.value.status === 'draft' || quiz.value.status === undefined
})

const isModerating = computed(() => quiz.value?.status === 'moderating')

onMounted(async () => {
  quiz.value = await quizStore.fetchQuiz(props.quiz_id)

  // Подгружаем статус модерации если на модерации
  if (quiz.value?.status === 'moderating') {
    try {
      moderationInfo.value = await quizStore.getQuizModerationStatus(props.quiz_id)
    } catch { /* может быть null */ }
  }
})

function onSaved(updated: QuizIn) {
  quiz.value  = updated
  isEditing.value = false
}

async function copyHash() {
  if (!quiz.value) return
  await navigator.clipboard.writeText(quiz.value.hash_code)
  copyHint.value = true
  setTimeout(() => (copyHint.value = false), 1800)
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("ru-RU", {
    day: "2-digit", month: "short", year: "numeric",
  })
}

function formatTime(seconds: number) {
  if (!seconds) return "без ограничений"
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  if (m && s) return `${m} мин ${s} сек`
  if (m)      return `${m} мин`
  return `${s} сек`
}

async function onDelete() {
  if (!confirm("Удалить викторину? Это действие необратимо.")) return
  deleting.value = true
  try {
    await quizStore.deleteQuiz(props.quiz_id)
    router.push({ name: "my-quizzes" })
  } finally {
    deleting.value = false
  }
}

async function submitForModeration() {
  if (!quiz.value || submitting.value) return
  submitting.value = true
  try {
    moderationInfo.value = await quizStore.submitQuizForModeration(props.quiz_id)
    quiz.value.status = 'moderating'
  } catch (e: any) {
    alert(e?.response?.data?.detail ?? 'Ошибка при отправке на модерацию')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="qv ui-card" v-if="quiz">

    <!-- ── Режим просмотра ── -->
    <template v-if="!isEditing">

      <!-- Шапка: назад, плашка, название, действия -->
      <div class="qv__top">
        <button class="ui-icon-btn qv__back" type="button" title="Назад" @click="router.back()"><BackIcon /></button>
        <span class="qv__tile" :style="{ background: subjectTint(quiz.id).bg, color: subjectTint(quiz.id).color }">
          {{ subjectInitials(quiz.title) }}
        </span>
        <div class="qv__heading">
          <h1 class="qv__title">{{ quiz.title }}</h1>
          <p class="qv__desc" v-if="quiz.description">{{ quiz.description }}</p>
        </div>
        <div class="qv__actions">
          <button class="ui-btn ui-btn--secondary ui-btn--sm" type="button" @click="isEditing = true">
            <ByEdit />Изменить
          </button>
          <button
              class="ui-icon-btn qv__delete"
              type="button"
              @click="onDelete"
              :disabled="deleting"
              title="Удалить"
          >
            <McDelete2Line />
          </button>
        </div>
      </div>

      <!-- Мета -->
      <div class="qv__meta">
        <button class="qv__hash" type="button" @click="copyHash" title="Скопировать код">
          <IoOutlineCopy />
          <span>{{ quiz.hash_code }}</span>
          <transition name="fade">
            <span v-if="copyHint" class="qv__copy-hint">Скопировано!</span>
          </transition>
        </button>
        <StatusBadge :status="quiz.status" />
        <span class="ui-chip"><CalendarIcon />{{ formatDate(quiz.created_at) }}</span>
        <span class="ui-chip" :class="{ 'ui-chip--teal': quiz.time_limit > 0 }"><TimerIcon />{{ formatTime(quiz.time_limit) }}</span>
        <span class="ui-chip" :class="{ 'ui-chip--teal': quiz.language }"><LangIcon />{{ quizLanguageLabel(quiz.language) }}</span>
      </div>

      <!-- ── Модерация (статус «опубликован» уже показан чипом) ── -->
      <div v-if="canSubmitForModeration || isModerating" class="qv__moderation">
        <div v-if="isModerating" class="qv__mod-info qv__mod-info--pending">
          <PendingIcon class="qv__mod-icon" />
          <div class="qv__mod-text">
            <b>Ожидает проверки</b>
            <span v-if="moderationInfo?.created_at">Отправлено {{ formatDate(moderationInfo.created_at) }}</span>
          </div>
        </div>

        <div
            v-if="canSubmitForModeration && moderationInfo?.status === 'rejected'"
            class="qv__mod-info qv__mod-info--rejected"
        >
          <RejectedIcon class="qv__mod-icon" />
          <div class="qv__mod-text">
            <b>Отклонено модератором</b>
            <span v-if="moderationInfo.reason">Причина: {{ moderationInfo.reason }}</span>
            <span v-if="moderationInfo.comment">{{ moderationInfo.comment }}</span>
          </div>
        </div>

        <button
            v-if="canSubmitForModeration"
            class="ui-btn ui-btn--primary qv__mod-btn"
            type="button"
            :disabled="submitting"
            @click="submitForModeration"
        >
          <SendIcon />{{ submitting ? 'Отправка...' : 'Отправить на модерацию' }}
        </button>
      </div>

    </template>

    <!-- ── Режим редактирования ── -->
    <template v-else>
      <QuizEditor
          :quiz="quiz"
          @saved="onSaved"
          @cancelled="isEditing = false"
      />
    </template>

  </div>
</template>

<style scoped lang="scss">
.qv {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 18px 20px;

  &__top {
    display: flex;
    align-items: flex-start;
    gap: 14px;
  }

  &__back { width: 40px; height: 40px; flex-shrink: 0; }

  &__tile {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 52px;
    height: 52px;
    flex-shrink: 0;
    border-radius: 16px;
    font-size: 18px;
    font-weight: 800;
  }

  &__heading { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }

  &__title {
    margin: 0;
    font-size: var(--fs-h1);
    font-weight: 800;
    line-height: 1.2;
    color: var(--c-navy-900);
  }

  &__desc { margin: 0; font-size: 14px; line-height: 1.5; color: var(--c-muted); }

  &__actions {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
    :deep(svg) { font-size: 17px; }
  }

  &__delete {
    width: 36px;
    height: 36px;
    font-size: 18px;
    background: transparent;
    color: var(--c-muted);
    &:hover { background: var(--c-danger-tint); color: var(--c-danger); }
  }

  &__meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    padding-top: 12px;
    border-top: 1px solid var(--c-line);

    :deep(.ui-chip svg) { font-size: 14px; }
  }

  &__hash {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 12px;
    border: none;
    border-radius: var(--r-pill);
    background: var(--c-teal-tint);
    color: var(--c-teal-600);
    font-family: ui-monospace, monospace;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;

    svg { font-size: 14px; }
  }

  &__copy-hint {
    position: absolute;
    top: -30px;
    left: 50%;
    transform: translateX(-50%);
    padding: 4px 10px;
    border-radius: var(--r-pill);
    background: var(--c-navy-900);
    color: #FFFFFF;
    font-family: var(--font-ui);
    font-size: 11px;
    white-space: nowrap;
  }

  &__moderation { display: flex; flex-direction: column; gap: 10px; }

  &__mod-btn { align-self: flex-start; :deep(svg) { font-size: 18px; } }

  &__mod-info {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 12px 14px;
    border-radius: var(--r-md);

    &--pending { background: var(--c-warning-tint); color: var(--c-warning-text); }
    &--rejected { background: var(--c-danger-tint); color: var(--c-danger); }
  }

  &__mod-icon { font-size: 22px; flex-shrink: 0; }

  &__mod-text {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 13px;
    color: var(--c-ink-2);

    b { font-size: 14px; color: var(--c-navy-900); }
  }

  @media (max-width: 640px) {
    &__top { flex-wrap: wrap; }
    &__tile { display: none; }
    &__heading { order: 3; flex-basis: 100%; }
    &__actions { margin-left: auto; }
  }
}

.fade-enter-active, .fade-leave-active { transition: opacity 0.3s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
