<script setup lang="ts">
import { onMounted, ref } from "vue"
import { useAnalytics } from "@/features/analytics/store"
import { storeToRefs } from "pinia"
import BookIcon from '@iconify-vue/solar/notebook-linear'
import UsersIcon from '@iconify-vue/solar/users-group-rounded-linear'
import ListIcon from '@iconify-vue/solar/checklist-minimalistic-linear'
import TargetIcon from '@iconify-vue/solar/target-linear'
import TimerIcon from '@iconify-vue/solar/stopwatch-linear'
import ChartIcon from '@iconify-vue/solar/pie-chart-2-linear'
import ArrowDown from '@iconify-vue/solar/alt-arrow-down-linear'
import { subjectInitials, subjectTint } from '@/shared/lib/subjectTint.ts'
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

    <!-- Шапка -->
    <header class="analytics__header">
      <h1 class="analytics__title">Аналитика</h1>
      <p class="analytics__subtitle">Статистика ваших тестов</p>
    </header>

    <!-- Загрузка -->
    <template v-if="loading">
      <div class="summary">
        <div class="ui-skeleton analytics__skeleton-stat" v-for="i in 4" :key="i" />
      </div>
      <div class="ui-skeleton analytics__skeleton" v-for="i in 3" :key="'r' + i" />
    </template>

    <template v-else-if="summary">

      <!-- Сводка -->
      <div class="summary">
        <div class="ui-stat">
          <span class="ui-stat__label"><BookIcon />Опубликовано</span>
          <b class="ui-stat__value">{{ summary.total_published_quizzes }}</b>
        </div>
        <div class="ui-stat">
          <span class="ui-stat__label"><UsersIcon />Пользователей</span>
          <b class="ui-stat__value">{{ summary.total_unique_users }}</b>
        </div>
        <div class="ui-stat">
          <span class="ui-stat__label"><ListIcon />Прохождений</span>
          <b class="ui-stat__value">{{ summary.total_attempts }}</b>
        </div>
        <div class="ui-stat">
          <span class="ui-stat__label"><TargetIcon />Средний балл</span>
          <b class="ui-stat__value">{{ formatScore(summary.avg_score) }}</b>
        </div>
      </div>

      <!-- Тесты -->
      <div class="ui-section-head">
        <h3 class="ui-section-head__title">Мои тесты</h3>
      </div>

      <div v-if="summary.quizzes.length === 0" class="ui-empty ui-card">
        <BookIcon class="ui-empty__icon" />
        <p class="ui-empty__title">Нет опубликованных тестов</p>
      </div>

      <div v-else class="table ui-card ui-card--list">
        <div class="table__head">
          <span>Тест</span>
          <span><UsersIcon />Ученики</span>
          <span><ListIcon />Попытки</span>
          <span><TargetIcon />Балл</span>
          <span><TimerIcon />Время</span>
          <span />
        </div>

        <div v-for="quiz in summary.quizzes" :key="quiz.quiz_id" class="table__group">
          <div class="table__row">
            <span class="table__title">
              <span class="table__tile" :style="{ background: subjectTint(quiz.quiz_id).bg, color: subjectTint(quiz.quiz_id).color }">
                {{ subjectInitials(quiz.quiz_title) }}
              </span>
              <b>{{ quiz.quiz_title }}</b>
            </span>
            <span class="table__cell" data-label="Ученики">{{ quiz.unique_users }}</span>
            <span class="table__cell" data-label="Попытки">{{ quiz.total_attempts }}</span>
            <span class="table__cell table__cell--strong" data-label="Балл">{{ quiz.avg_score != null ? formatScore(quiz.avg_score) : '—' }}</span>
            <span class="table__cell" data-label="Время">{{ quiz.avg_duration_sec ? formatDuration(quiz.avg_duration_sec) : '—' }}</span>
            <span class="table__action">
              <button
                v-if="quiz.total_attempts > 0"
                type="button"
                class="ui-btn ui-btn--ghost ui-btn--sm"
                :aria-expanded="expandedQuiz === quiz.quiz_id"
                @click="toggleWeakQuestions(quiz.quiz_id)"
              >
                Слабые вопросы
                <ArrowDown class="chevron" :class="{ open: expandedQuiz === quiz.quiz_id }" />
              </button>
            </span>
          </div>

          <!-- Слабые вопросы -->
          <Transition name="slide">
            <div v-if="expandedQuiz === quiz.quiz_id" class="weak">
              <div v-if="weakLoading[quiz.quiz_id]" class="weak__state">Загрузка...</div>
              <template v-else-if="weakQuestions[quiz.quiz_id]?.length">
                <div v-for="wq in weakQuestions[quiz.quiz_id]" :key="wq.question_id" class="weak__item">
                  <span class="weak__text">{{ wq.question_text }}</span>
                  <span class="weak__bar"><span :style="{ width: wq.error_rate + '%' }" /></span>
                  <span class="weak__rate">{{ wq.error_rate }}% ошибок</span>
                  <span class="weak__count">{{ wq.error_count }}/{{ wq.total_attempts }}</span>
                </div>
              </template>
              <div v-else class="weak__state">Нет данных о слабых вопросах</div>
            </div>
          </Transition>
        </div>
      </div>

    </template>

    <!-- Пусто -->
    <div v-else class="ui-empty ui-card">
      <ChartIcon class="ui-empty__icon" />
      <p class="ui-empty__title">Нет данных для отображения</p>
      <p class="ui-empty__text">Статистика появится, когда ученики пройдут ваши тесты</p>
    </div>

  </div>
</template>

<style scoped lang="scss">
.analytics {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
  max-width: var(--content-max);
  margin: 0 auto;

  &__header { padding: 8px 70px 0 6px; }

  &__title {
    margin: 0;
    font-size: var(--fs-display);
    font-weight: 800;
    line-height: 1.15;
    color: var(--c-navy-900);
  }

  &__subtitle { margin: 4px 0 0; font-size: 14px; color: var(--c-muted); }

  &__skeleton-stat { height: 88px; border-radius: var(--r-md); }
  &__skeleton { height: 64px; }
}

.summary {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;

  @media (min-width: 900px) { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }

  .ui-stat__label { display: inline-flex; align-items: center; gap: 6px; svg { font-size: 16px; color: var(--c-teal-600); } }
  .ui-stat__value { font-size: 26px; }
}

/* ── Таблица тестов ── */
.table {
  &__head, &__row {
    display: grid;
    grid-template-columns: minmax(0, 2.4fr) repeat(4, minmax(70px, 1fr)) 170px;
    align-items: center;
    gap: 12px;
    padding: 12px 18px;
  }

  &__head {
    border-bottom: 1px solid var(--c-line);
    font-size: 12px;
    font-weight: 700;
    color: var(--c-muted);
    text-transform: uppercase;
    letter-spacing: 0.04em;

    span { display: inline-flex; align-items: center; gap: 5px; }
    svg { font-size: 14px; }
  }

  &__group { border-bottom: 1px solid var(--c-line); &:last-child { border-bottom: none; } }

  &__title {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;

    b {
      font-size: 15px;
      font-weight: 700;
      color: var(--c-navy-900);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  &__tile {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    flex-shrink: 0;
    border-radius: 12px;
    font-size: 14px;
    font-weight: 800;
  }

  &__cell { font-size: 15px; font-weight: 600; color: var(--c-ink); font-variant-numeric: tabular-nums; }
  &__cell--strong { font-weight: 800; color: var(--c-navy-900); }
  &__action { display: flex; justify-content: flex-end; }

  @media (max-width: 899px) {
    &__head { display: none; }

    &__row {
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 10px 8px;
    }

    &__title, &__action { grid-column: 1 / -1; }
    &__action { justify-content: flex-start; }

    &__cell {
      display: flex;
      flex-direction: column;
      gap: 2px;

      &::before {
        content: attr(data-label);
        font-size: 11px;
        font-weight: 600;
        color: var(--c-muted);
      }
    }
  }
}

.chevron { font-size: 16px; transition: transform 0.2s ease; &.open { transform: rotate(180deg); } }

/* ── Слабые вопросы ── */
.weak {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: 0 12px 12px;
  padding: 6px;
  border-radius: var(--r-md);
  background: rgba(23, 46, 74, 0.04);

  &__state { padding: 14px; text-align: center; font-size: 13px; color: var(--c-muted); }

  &__item {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 140px 110px 60px;
    align-items: center;
    gap: 12px;
    padding: 10px 12px;
    border-radius: 12px;

    &:hover { background: rgba(255, 255, 255, 0.6); }

    @media (max-width: 899px) {
      grid-template-columns: minmax(0, 1fr) auto;
      .weak__bar { grid-column: 1 / -1; grid-row: 2; }
      .weak__count { display: none; }
    }
  }

  &__text { font-size: 14px; color: var(--c-ink); line-height: 1.4; }

  &__bar {
    height: 6px;
    border-radius: 3px;
    background: rgba(23, 46, 74, 0.08);
    overflow: hidden;

    span { display: block; height: 100%; border-radius: 3px; background: var(--c-wrong); }
  }

  &__rate { font-size: 13px; font-weight: 700; color: var(--c-warning-text); white-space: nowrap; }
  &__count { font-size: 12px; color: var(--c-muted); text-align: right; }
}

.slide-enter-active, .slide-leave-active { transition: opacity 0.2s ease, transform 0.2s ease; }
.slide-enter-from, .slide-leave-to { opacity: 0; transform: translateY(-6px); }
</style>
