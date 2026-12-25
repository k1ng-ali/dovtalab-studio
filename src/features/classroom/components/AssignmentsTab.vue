<script setup lang="ts">
import { ref } from "vue"
import TaskIcon from "@iconify-vue/solar/document-text-linear"
import TargetIcon from "@iconify-vue/solar/target-linear"
import { dueLabel, formatDateTime, formatScore, MODE_LABELS, scoreColor } from "../format"
import type { Assignment } from "../types"

defineProps<{
  active: Assignment[]
  closed: Assignment[]
  loading: boolean
}>()

const emit = defineEmits<{
  (e: 'open', id: number): void
  (e: 'assign'): void
}>()

const showClosed = ref(false)

const progress = (a: Assignment) => a.assigned_count ? Math.round(a.completed_count / a.assigned_count * 100) : 0
const isOverdue = (a: Assignment) => !!a.due_at && new Date(a.due_at).getTime() < Date.now()
const notStartedYet = (a: Assignment) => !!a.starts_at && new Date(a.starts_at).getTime() > Date.now()

</script>

<template>
  <div class="tab">
    <template v-if="loading && !active.length && !closed.length">
      <div class="skeleton" v-for="i in 3" :key="i" />
    </template>

    <div v-else-if="!active.length && !closed.length" class="empty">
      <p class="empty__icon"><TaskIcon /></p>
      <p class="empty__title">Заданий пока нет</p>
      <p class="empty__text">Назначьте тест — ученики получат уведомление и увидят задание в приложении.</p>
      <button class="btn btn--primary" type="button" @click="emit('assign')">Назначить тест</button>
    </div>

    <template v-else>
      <button v-for="a in active" :key="a.id" class="a-card" type="button" @click="emit('open', a.id)">
        <div class="a-card__top">
          <span class="chip">{{ a.kind === 'remedial' ? 'Отработка' : MODE_LABELS[a.mode] }}</span>
          <span v-if="a.audience === 'selected'" class="chip chip--in_progress"><TargetIcon />{{ a.assigned_count }} уч.</span>
          <span v-if="notStartedYet(a)" class="chip chip--not_started">с {{ formatDateTime(a.starts_at) }}</span>
          <span class="a-card__due" :class="{ 'a-card__due--over': isOverdue(a) }">⏰ {{ dueLabel(a.due_at) }}</span>
        </div>
        <h3 class="a-card__title">{{ a.title }}</h3>
        <p class="a-card__sub">
          {{ a.quiz_title }}<template v-if="a.context_title"> · {{ a.context_title }}</template>
          · {{ a.total_questions }} вопр.
          <template v-if="a.time_limit_min"> · {{ a.time_limit_min }} мин</template>
        </p>
        <div class="a-card__progress">
          <div class="bar"><div class="bar__fill" :style="{ width: progress(a) + '%' }" /></div>
          <span class="a-card__count">{{ a.completed_count }}/{{ a.assigned_count }}</span>
          <span class="a-card__score" :style="{ color: scoreColor(a.avg_score) }">{{ formatScore(a.avg_score) }}</span>
        </div>
      </button>

      <p v-if="!active.length" class="hint">Активных заданий нет.</p>

      <template v-if="closed.length">
        <button class="toggle" type="button" @click="showClosed = !showClosed">
          {{ showClosed ? '▲' : '▼' }} Завершённые ({{ closed.length }})
        </button>
        <template v-if="showClosed">
          <button v-for="a in closed" :key="a.id" class="a-card a-card--closed" type="button" @click="emit('open', a.id)">
            <div class="a-card__top">
              <span class="chip chip--closed">закрыто</span>
              <span class="a-card__due">{{ formatDateTime(a.due_at) }}</span>
            </div>
            <h3 class="a-card__title">{{ a.title }}</h3>
            <div class="a-card__progress">
              <div class="bar"><div class="bar__fill" :style="{ width: progress(a) + '%' }" /></div>
              <span class="a-card__count">{{ a.completed_count }}/{{ a.assigned_count }}</span>
              <span class="a-card__score" :style="{ color: scoreColor(a.avg_score) }">{{ formatScore(a.avg_score) }}</span>
            </div>
          </button>
        </template>
      </template>
    </template>
  </div>
</template>

<style scoped lang="scss">
@use "@/shared/styles/tokens" as *;
@use "./form" as *;

.tab { display: flex; flex-direction: column; gap: 10px; }

.a-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
  padding: 14px 16px;
  background: var(--glass-bg);
  -webkit-backdrop-filter: var(--glass-blur);
  backdrop-filter: var(--glass-blur);
  border: var(--glass-border);
  border: 1px solid rgba(255, 255, 255, 0.9);
  border-radius: var(--r-xl);
  box-shadow: var(--shadow-card);
  font-family: inherit;
  text-align: left;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover { box-shadow: 0 8px 28px rgba(35, 73, 112, 0.12); }
  &:active { transform: scale(0.99); }
  &--closed { opacity: 0.7; }

  &__top { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
  &__due { margin-left: auto; font-size: 12px; color: $muted; }
  &__due--over { color: $red; }
  &__title { margin: 0; font-size: 16px; font-weight: 700; color: $text; }
  &__sub { margin: 0; font-size: 12px; color: $muted; }

  &__progress { display: flex; align-items: center; gap: 10px; margin-top: 4px; }
  &__count { font-size: 12px; font-weight: 600; color: $text-2; white-space: nowrap; }
  &__score { font-size: 14px; font-weight: 800; min-width: 40px; text-align: right; }
}

.bar {
  flex: 1;
  height: 6px;
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.06);
  overflow: hidden;

  &__fill {
    height: 100%;
    border-radius: 3px;
    background: linear-gradient(90deg, var(--c-teal-600), var(--c-navy-900));
    transition: width 0.4s ease;
  }
}

.hint { margin: 0; font-size: 13px; color: $muted; text-align: center; }

.toggle {
  align-self: flex-start;
  background: none;
  border: none;
  color: $muted;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  padding: 6px 4px;
}

.empty .btn { flex: none; margin-top: 8px; }

.empty__icon svg { font-size: 40px; }
</style>
