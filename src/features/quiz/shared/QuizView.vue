<script setup lang="ts">
import { onMounted, ref, computed } from "vue"
import { useQuiz } from "@/features/quiz/store.ts"
import { useRouter } from "vue-router"
import type { QuizIn, QuizModerationOut } from "@/features/quiz/types.ts"
import IoOutlineCopy from '@iconify-vue/solar/copy-linear'
import McDelete2Line from '@iconify-vue/solar/trash-bin-minimalistic-linear'
import ByEdit from '@iconify-vue/solar/pen-new-square-linear'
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

const isPublished = computed(() => quiz.value?.status === 'published')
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
  <div class="qv" v-if="quiz">

    <!-- ── Режим просмотра ── -->
    <template v-if="!isEditing">

      <!-- Шапка: название + действия -->
      <div class="qv__top">
        <div class="qv__left">
          <button class="qv__back" type="button" @click="router.back()">‹</button>
          <h2 class="qv__title">{{ quiz.title }}</h2>
        </div>
        <div class="qv__actions">
          <button class="qv__action-btn" type="button" @click="isEditing = true" title="Редактировать">
            <ByEdit class="qv__action-ico" />
          </button>
          <button
              class="qv__action-btn qv__action-btn--danger"
              type="button"
              @click="onDelete"
              :disabled="deleting"
              title="Удалить"
          >
            <McDelete2Line class="qv__action-ico" />
          </button>
        </div>
      </div>

      <!-- Описание -->
      <p class="qv__desc" v-if="quiz.description">{{ quiz.description }}</p>

      <!-- Мета -->
      <div class="qv__meta">
        <!-- Hash -->
        <button class="qv__hash" type="button" @click="copyHash" title="Скопировать код">
          <IoOutlineCopy class="qv__hash-icon" />
          <span class="qv__hash-code">{{ quiz.hash_code }}</span>
          <transition name="fade">
            <span v-if="copyHint" class="qv__copy-hint">Скопировано!</span>
          </transition>
        </button>

        <span class="qv__meta-dot" />

        <!-- Статус -->
        <StatusBadge :status="quiz.status" />

        <span class="qv__meta-dot" />

        <!-- Дата -->
        <span class="qv__meta-item">
          📅 {{ formatDate(quiz.created_at) }}
        </span>

        <span class="qv__meta-dot" />

        <!-- Время -->
        <span class="qv__meta-item" :class="{ 'qv__meta-item--teal': quiz.time_limit > 0 }">
          ⏱ {{ formatTime(quiz.time_limit) }}
        </span>
      </div>

      <!-- ── Блок модерации ── -->
      <div class="qv__moderation">
        <!-- Кнопка отправки на модерацию -->
        <button
            v-if="canSubmitForModeration"
            class="qv__mod-btn"
            :disabled="submitting"
            @click="submitForModeration"
        >
          {{ submitting ? 'Отправка...' : '📤 Отправить на модерацию' }}
        </button>

        <!-- Инфо: на модерации -->
        <div v-if="isModerating" class="qv__mod-info qv__mod-info--pending">
          <span class="qv__mod-info-icon">⏳</span>
          <div class="qv__mod-info-text">
            <span class="qv__mod-info-title">Ожидает проверки</span>
            <span v-if="moderationInfo?.created_at" class="qv__mod-info-date">
              Отправлено {{ formatDate(moderationInfo.created_at) }}
            </span>
          </div>
        </div>

        <!-- Инфо: опубликован -->
        <div v-if="isPublished" class="qv__mod-info qv__mod-info--published">
          <span class="qv__mod-info-icon">✅</span>
          <div class="qv__mod-info-text">
            <span class="qv__mod-info-title">Опубликовано</span>
            <span class="qv__mod-info-date">Викторина доступна пользователям</span>
          </div>
        </div>

        <!-- Инфо: отклонён (вернулся в draft после reject) -->
        <div
            v-if="canSubmitForModeration && moderationInfo?.status === 'rejected'"
            class="qv__mod-info qv__mod-info--rejected"
        >
          <span class="qv__mod-info-icon">❌</span>
          <div class="qv__mod-info-text">
            <span class="qv__mod-info-title">Отклонено модератором</span>
            <span v-if="moderationInfo.reason" class="qv__mod-info-reason">
              Причина: {{ moderationInfo.reason }}
            </span>
            <span v-if="moderationInfo.comment" class="qv__mod-info-date">
              {{ moderationInfo.comment }}
            </span>
          </div>
        </div>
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
$bg:          rgba(23, 46, 74, 0.04);
$card:        var(--glass-bg-strong);
$text:        var(--c-ink);
$muted:       var(--c-muted);
$border:      var(--c-line);
$accent:      var(--c-navy-900);
$teal:        var(--c-teal-600);
$teal-soft:   rgba(78, 190, 194, 0.14);
$teal-border: var(--c-teal-tint-border);
$red:         var(--c-danger);
$r-lg:        16px;
$r-sm:        8px;

.qv {
  display: flex;
  flex-direction: column;
  gap: 10px;
  background: $card;
  border-radius: $r-lg;
  padding: 18px 16px;
  box-shadow: 0 2px 12px rgba(0,0,0,0.06);

  &__top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }

  &__left {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    flex: 1;
  }

  &__back {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    border: 1.5px solid $border;
    background: $bg;
    color: $text;
    font-size: 20px;
    cursor: pointer;
    flex-shrink: 0;
    transition: all 0.15s;
    line-height: 1;
    padding: 0 0 2px 0;

    &:hover { border-color: $teal; background: $teal-soft; }
  }

  &__title {
    font-size: 18px;
    font-weight: 700;
    color: $text;
    margin: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
  }

  &__actions {
    display: flex;
    gap: 6px;
    flex-shrink: 0;
  }

  &__action-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border-radius: $r-sm;
    border: 1.5px solid $border;
    background: $bg;
    cursor: pointer;
    transition: all 0.15s;
    color: $muted;

    &:hover {
      border-color: $teal-border;
      background: $teal-soft;
      color: $accent;
    }

    &--danger {
      &:hover {
        border-color: rgba(239,68,68,0.35);
        background: rgba(239,68,68,0.06);
        color: $red;
      }
    }

    &:disabled { opacity: 0.4; cursor: not-allowed; }
  }

  &__action-ico { font-size: 18px; }

  &__desc {
    font-size: 14px;
    color: $muted;
    margin: 0;
    line-height: 1.6;
  }

  // ── Мета-строка ──
  &__meta {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    padding-top: 4px;
    border-top: 1px solid rgba(0,0,0,0.05);
  }

  &__hash {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    background: none;
    border: none;
    cursor: pointer;
    padding: 0;
    color: $teal;
    font-size: 12px;
    transition: opacity 0.15s;

    &:hover { opacity: 0.75; }
  }

  &__hash-icon { font-size: 13px; flex-shrink: 0; }

  &__hash-code {
    font-family: monospace;
    letter-spacing: 0.03em;
    font-size: 12px;
  }

  &__copy-hint {
    font-size: 11px;
    color: $accent;
    font-weight: 600;
  }

  &__meta-dot {
    width: 3px;
    height: 3px;
    border-radius: 50%;
    background: rgba(0,0,0,0.15);
    flex-shrink: 0;
  }

  &__meta-item {
    font-size: 12px;
    color: $muted;

    &--teal { color: $teal; font-weight: 500; }
  }

  // ── Модерация ──
  &__moderation {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 6px;
  }

  &__mod-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    width: 100%;
    padding: 12px 16px;
    border-radius: 12px;
    border: 1.5px solid $teal-border;
    background: $teal-soft;
    color: $accent;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s;
    font-family: inherit;

    &:hover {
      background: rgba(78, 190, 194, 0.2);
      box-shadow: 0 2px 10px rgba(78, 190, 194, 0.2);
    }

    &:active {
      transform: scale(0.98);
    }

    &:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
  }

  &__mod-info {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 12px 14px;
    border-radius: 12px;
    border: 1px solid;

    &--pending {
      background: rgba(245, 158, 11, 0.06);
      border-color: rgba(245, 158, 11, 0.25);
    }

    &--published {
      background: rgba(16, 185, 129, 0.06);
      border-color: rgba(16, 185, 129, 0.25);
    }

    &--rejected {
      background: rgba(239, 68, 68, 0.05);
      border-color: rgba(239, 68, 68, 0.2);
    }
  }

  &__mod-info-icon {
    font-size: 18px;
    flex-shrink: 0;
    line-height: 1.2;
  }

  &__mod-info-text {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  &__mod-info-title {
    font-size: 13px;
    font-weight: 600;
    color: $text;
  }

  &__mod-info-date {
    font-size: 12px;
    color: $muted;
  }

  &__mod-info-reason {
    font-size: 12px;
    color: $red;
    font-weight: 500;
  }
}

// Transition
.fade-enter-active, .fade-leave-active { transition: opacity 0.3s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
