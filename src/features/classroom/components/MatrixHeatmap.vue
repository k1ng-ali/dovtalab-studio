<script setup lang="ts">
import { computed } from "vue"
import { formatScore } from "../format"
import type { AssignmentMatrix } from "../types"

const props = defineProps<{ matrix: AssignmentMatrix }>()

const emit = defineEmits<{
  (e: 'open-student', userId: number): void
}>()

// Колонки — вопросы в порядке теста, номер = позиция
const questions = computed(() => props.matrix.questions)

function cellClass(v: boolean | null | undefined) {
  if (v === true) return "cell--ok"
  if (v === false) return "cell--bad"
  return "cell--none"
}

function cellSymbol(v: boolean | null | undefined) {
  if (v === true) return "✓"
  if (v === false) return "✗"
  return ""
}

function rateClass(rate: number | null) {
  if (rate == null) return ""
  if (rate < 0.4) return "rate--low"
  if (rate < 0.7) return "rate--mid"
  return "rate--high"
}
</script>

<template>
  <div class="heatmap">
    <div class="legend">
      <span><i class="cell cell--ok">✓</i> верно</span>
      <span><i class="cell cell--bad">✗</i> неверно</span>
      <span><i class="cell cell--none" /> не отвечал / не выпал</span>
    </div>

    <div class="scroll">
      <table class="grid">
        <thead>
          <tr>
            <th class="grid__sticky">Ученик</th>
            <th class="grid__score">Балл</th>
            <th v-for="(q, i) in questions" :key="q.question_id" :title="q.text">{{ i + 1 }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in matrix.rows" :key="row.user_id">
            <th class="grid__sticky grid__name" @click="emit('open-student', row.user_id)">{{ row.name }}</th>
            <td class="grid__score">{{ formatScore(row.score) }}</td>
            <td v-for="q in questions" :key="q.question_id">
              <span class="cell" :class="cellClass(row.cells[q.question_id])"
                    :title="`${row.name} — вопрос: ${q.text}`">{{ cellSymbol(row.cells[q.question_id]) }}</span>
            </td>
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <th class="grid__sticky">% верных</th>
            <td />
            <td v-for="q in questions" :key="q.question_id" class="rate" :class="rateClass(q.correct_rate)"
                :title="`${q.correct}/${q.answered} верно`">
              {{ q.correct_rate != null ? Math.round(q.correct_rate * 100) : '—' }}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>

    <!-- Список вопросов: от сложных к простым -->
    <div class="questions">
      <h4 class="questions__title">Вопросы — от сложных к простым</h4>
      <div v-for="q in [...questions].filter(q => q.answered).sort((a, b) => (a.correct_rate ?? 1) - (b.correct_rate ?? 1))"
           :key="q.question_id" class="q">
        <span class="q__num">{{ questions.indexOf(q) + 1 }}</span>
        <span class="q__text">{{ q.text }}</span>
        <span class="q__rate" :class="rateClass(q.correct_rate)">{{ Math.round((q.correct_rate ?? 0) * 100) }}%</span>
        <span class="q__count">{{ q.correct }}/{{ q.answered }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use "@/shared/styles/tokens" as *;

.heatmap { display: flex; flex-direction: column; gap: 12px; }

.legend {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  font-size: 12px;
  color: $muted;

  span { display: inline-flex; align-items: center; gap: 6px; }
}

.scroll {
  overflow-x: auto;
  background: rgba(255, 255, 255, 0.85);
  border-radius: $r-lg;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
}

.grid {
  border-collapse: separate;
  border-spacing: 2px;
  font-size: 12px;
  padding: 6px;

  th, td { text-align: center; padding: 0; }

  thead th { font-size: 11px; color: $muted; font-weight: 600; padding: 4px 0; cursor: help; }

  &__sticky {
    position: sticky;
    left: 0;
    z-index: 1;
    background: #fff;
    text-align: left !important;
    padding: 0 10px 0 4px !important;
    min-width: 120px;
    max-width: 180px;
    font-weight: 600;
    color: $text;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  &__name { cursor: pointer; &:hover { color: $teal; } }
  &__score { font-weight: 700; color: $text-2; padding: 0 8px !important; white-space: nowrap; }
}

.cell {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 4px;
  font-style: normal;
  font-size: 12px;
  font-weight: 700;

  &--ok { background: rgba(16, 185, 129, 0.75); color: #fff; }
  &--bad { background: rgba(239, 68, 68, 0.75); color: #fff; }
  &--none { background: rgba(0, 0, 0, 0.05); }
}

.legend .cell { width: 18px; height: 18px; font-size: 10px; }

.rate {
  font-size: 11px;
  font-weight: 700;
  padding-top: 4px !important;

  &--low { color: $red; }
  &--mid { color: #b45309; }
  &--high { color: #059669; }
}

.questions {
  padding: 14px 16px;
  background: rgba(255, 255, 255, 0.85);
  border-radius: $r-lg;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);

  &__title { margin: 0 0 8px; font-size: 14px; color: $accent; }
}

.q {
  display: grid;
  grid-template-columns: 28px 1fr auto auto;
  align-items: center;
  gap: 10px;
  padding: 8px 0;
  border-top: 1px solid $border;
  font-size: 13px;

  &:first-of-type { border-top: none; }
  &__num { font-weight: 700; color: $muted; }
  &__text { color: $text; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
  &__rate { font-weight: 800; }
  &__count { font-size: 11px; color: $muted; }
}
</style>
