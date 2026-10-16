<script setup lang="ts">
import { onMounted, ref } from "vue"
import { useAnalytics } from "@/features/analytics/store"
import { storeToRefs } from "pinia"
//import type { WeakQuestion } from "@/features/analytics/types"

const store = useAnalytics()
const { summary, loading, weakQuestions, weakLoading } = storeToRefs(store)

const expandedQuiz = ref<number | null>(null)

onMounted(() => {
  store.fetchSummary()
})

function toggleWeakQuestions(quiz_id: number) {
  if (expandedQuiz.value === quiz_id) {
    expandedQuiz.value = null
    return
  }
  expandedQuiz.value = quiz_id
  if (!weakQuestions.value[quiz_id]) {
    store.fetchWeakQuestions(quiz_id)
  }
}

function formatDuration(sec: number | null | undefined): string {
  if (!sec) return '—'
  const m = Math.floor(sec / 60)
  const s = Math.round(sec % 60)
  if (m > 0) return `${m}м ${s}с`
  return `${s}с`
}

function formatScore(score: number | null | undefined): string {
  if (score == null) return '—'
  return `${score}%`
}
</script>

<template>
  <div class="analytics">

    <!-- Header -->
    <div class="analytics__header">
      <h1 class="analytics__title">📊 Аналитика</h1>
      <p class="analytics__subtitle">Статистика ваших квизов</p>
    </div>

    <!-- Loading -->
    <template v-if="loading">
      <div class="analytics__skeleton" v-for="i in 3" :key="i" />
    </template>

    <template v-else-if="summary">

      <!-- Summary cards -->
      <div class="summary-grid">
        <div class="summary-card">
          <span class="summary-card__icon">📚</span>
          <span class="summary-card__value">{{ summary.total_published_quizzes }}</span>
          <span class="summary-card__label">Опубликовано</span>
        </div>
        <div class="summary-card">
          <span class="summary-card__icon">👥</span>
          <span class="summary-card__value">{{ summary.total_unique_users }}</span>
          <span class="summary-card__label">Пользователей</span>
        </div>
        <div class="summary-card">
          <span class="summary-card__icon">📝</span>
          <span class="summary-card__value">{{ summary.total_attempts }}</span>
          <span class="summary-card__label">Прохождений</span>
        </div>
        <div class="summary-card">
          <span class="summary-card__icon">🎯</span>
          <span class="summary-card__value">{{ formatScore(summary.avg_score) }}</span>
          <span class="summary-card__label">Средний балл</span>
        </div>
      </div>

      <!-- Quiz list -->
      <div class="quiz-stats-section">
        <h3 class="quiz-stats-section__title">Мои квизы</h3>

        <div v-if="summary.quizzes.length === 0" class="quiz-stats-empty">
          Нет опубликованных квизов
        </div>

        <div
          v-for="quiz in summary.quizzes"
          :key="quiz.quiz_id"
          class="quiz-stat-card"
        >
          <div class="quiz-stat-card__main">
            <h4 class="quiz-stat-card__title">{{ quiz.quiz_title }}</h4>
            <div class="quiz-stat-card__metrics">
              <span class="metric">
                <span class="metric__icon">👥</span>
                <span class="metric__value">{{ quiz.unique_users }}</span>
              </span>
              <span class="metric">
                <span class="metric__icon">📝</span>
                <span class="metric__value">{{ quiz.total_attempts }}</span>
              </span>
              <span class="metric" v-if="quiz.avg_score != null">
                <span class="metric__icon">🎯</span>
                <span class="metric__value">{{ formatScore(quiz.avg_score) }}</span>
              </span>
              <span class="metric" v-if="quiz.avg_duration_sec">
                <span class="metric__icon">⏱</span>
                <span class="metric__value">{{ formatDuration(quiz.avg_duration_sec) }}</span>
              </span>
            </div>
          </div>

          <!-- Weak questions toggle -->
          <button
            v-if="quiz.total_attempts > 0"
            class="quiz-stat-card__weak-btn"
            @click="toggleWeakQuestions(quiz.quiz_id)"
            :class="{ expanded: expandedQuiz === quiz.quiz_id }"
          >
            {{ expandedQuiz === quiz.quiz_id ? '▲ Скрыть' : '▼ Слабые вопросы' }}
          </button>

          <!-- Weak questions content -->
          <Transition name="slide">
            <div
              v-if="expandedQuiz === quiz.quiz_id"
              class="weak-section"
            >
              <div v-if="weakLoading[quiz.quiz_id]" class="weak-section__loading">
                Загрузка...
              </div>
              <template v-else-if="weakQuestions[quiz.quiz_id]?.length">
                <div
                  v-for="wq in weakQuestions[quiz.quiz_id]"
                  :key="wq.question_id"
                  class="weak-item"
                >
                  <div class="weak-item__text">{{ wq.question_text }}</div>
                  <div class="weak-item__stats">
                    <span class="weak-item__error-rate">{{ wq.error_rate }}% ошибок</span>
                    <span class="weak-item__attempts">{{ wq.error_count }}/{{ wq.total_attempts }}</span>
                  </div>
                  <div class="weak-item__bar">
                    <div class="weak-item__bar-fill" :style="{ width: wq.error_rate + '%' }" />
                  </div>
                </div>
              </template>
              <div v-else class="weak-section__empty">
                Нет данных о слабых вопросах
              </div>
            </div>
          </Transition>
        </div>
      </div>

    </template>

    <!-- Empty state -->
    <div v-else class="analytics__empty">
      <p class="analytics__empty-icon">📊</p>
      <p class="analytics__empty-text">Нет данных для отображения</p>
    </div>

  </div>
</template>

<style scoped lang="scss">
$bg: rgba(23, 46, 74, 0.04);
$card: var(--glass-bg-strong);
$text: var(--c-ink);
$muted: var(--c-muted);
$accent: var(--c-navy-900);
$teal: var(--c-teal-600);
$teal-soft: rgba(78, 190, 194, 0.14);
$red: var(--c-danger);
$radius: 16px;
$radius-sm: 10px;

.analytics {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
  max-width: 600px;
  margin: 0 auto;
  padding: 20px 0 100px;
  box-sizing: border-box;

  &__header {
    padding: 16px 20px;
    background: $card;
    border-radius: $radius;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
  }

  &__title {
    font-size: 20px;
    font-weight: 700;
    color: $text;
    margin: 0;
  }

  &__subtitle {
    font-size: 12px;
    color: $muted;
    margin: 4px 0 0;
  }

  &__skeleton {
    height: 80px;
    border-radius: $radius;
    background: linear-gradient(90deg, rgba(0,0,0,0.04) 25%, rgba(0,0,0,0.07) 50%, rgba(0,0,0,0.04) 75%);
    background-size: 200% 100%;
    animation: shimmer 1.4s infinite;
  }

  &__empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    padding: 60px 20px;
    text-align: center;

    &-icon { font-size: 48px; margin: 0; }
    &-text { font-size: 15px; color: $muted; margin: 0; }
  }
}

// Summary cards
.summary-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.summary-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 16px 12px;
  background: $card;
  border-radius: $radius;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
  gap: 4px;

  &__icon { font-size: 22px; }

  &__value {
    font-size: 24px;
    font-weight: 800;
    color: $accent;
    line-height: 1;
  }

  &__label {
    font-size: 11px;
    color: $muted;
    text-align: center;
  }
}

// Quiz stats section
.quiz-stats-section {
  display: flex;
  flex-direction: column;
  gap: 10px;

  &__title {
    font-size: 13px;
    font-weight: 700;
    color: $muted;
    text-transform: uppercase;
    letter-spacing: 0.8px;
    margin: 0;
    padding: 0 4px;
  }
}

.quiz-stats-empty {
  text-align: center;
  padding: 24px;
  color: $muted;
  font-size: 13px;
}

.quiz-stat-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  background: $card;
  border-radius: $radius;
  padding: 14px 16px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);

  &__main {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  &__title {
    font-size: 15px;
    font-weight: 600;
    color: $text;
    margin: 0;
  }

  &__metrics {
    display: flex;
    gap: 14px;
    flex-wrap: wrap;
  }

  &__weak-btn {
    align-self: flex-start;
    background: none;
    border: 1.5px solid rgba(0, 0, 0, 0.08);
    border-radius: 20px;
    padding: 5px 14px;
    font-size: 12px;
    font-weight: 500;
    color: $muted;
    cursor: pointer;
    font-family: inherit;
    transition: all 0.15s;

    &:hover { border-color: $teal; color: $accent; }
    &.expanded { border-color: $teal; color: $accent; background: $teal-soft; }
  }
}

.metric {
  display: flex;
  align-items: center;
  gap: 4px;

  &__icon { font-size: 14px; }
  &__value {
    font-size: 14px;
    font-weight: 600;
    color: $text;
  }
}

// Weak questions section
.weak-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 0 0;
  border-top: 1px solid rgba(0, 0, 0, 0.05);

  &__loading, &__empty {
    font-size: 12px;
    color: $muted;
    padding: 8px 0;
  }
}

.weak-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 8px 10px;
  background: rgba(239, 68, 68, 0.03);
  border-radius: $radius-sm;
  border-left: 3px solid rgba(239, 68, 68, 0.3);

  &__text {
    font-size: 13px;
    color: $text;
    line-height: 1.4;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  &__stats {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  &__error-rate {
    font-size: 12px;
    font-weight: 600;
    color: $red;
  }

  &__attempts {
    font-size: 11px;
    color: $muted;
  }

  &__bar {
    height: 4px;
    background: rgba(0, 0, 0, 0.06);
    border-radius: 2px;
    overflow: hidden;
  }

  &__bar-fill {
    height: 100%;
    background: linear-gradient(90deg, #f87171, var(--c-danger));
    border-radius: 2px;
    transition: width 0.3s ease;
  }
}

// Transitions
.slide-enter-active, .slide-leave-active {
  transition: all 0.25s ease;
  overflow: hidden;
}
.slide-enter-from, .slide-leave-to {
  opacity: 0;
  max-height: 0;
}
.slide-enter-to, .slide-leave-from {
  opacity: 1;
  max-height: 500px;
}

@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}
</style>
