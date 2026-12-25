<script setup lang="ts">
import { computed } from "vue"
import ChartIcon from "@iconify-vue/solar/pie-chart-2-linear"
import WarnIcon from "@iconify-vue/solar/danger-triangle-linear"
import { formatDate, formatScore, gradientFor, initials, RISK_LABELS } from "../format"
import type { ClassroomAnalytics, StudentAnalyticsRow, WeakTopic } from "../types"

const props = defineProps<{
  data: ClassroomAnalytics | null
  loading: boolean
}>()

const emit = defineEmits<{
  (e: 'open-assignment', id: number): void
  (e: 'remedial', topic: WeakTopic): void
}>()

const atRisk = computed(() => props.data?.students.filter(s => s.at_risk) ?? [])
const timeline = computed(() => props.data?.timeline.slice(-12) ?? [])

// Спарклайн баллов ученика: только сданные задания, 0–100 → высота 24px
function sparkline(s: StudentAnalyticsRow) {
  const pts = s.scores.filter((v): v is number => v != null)
  if (pts.length < 2) return ""
  const w = 72, h = 24
  return pts.map((v, i) => `${(i / (pts.length - 1)) * w},${h - (v / 100) * h}`).join(" ")
}

function trendIcon(trend: number | null) {
  if (trend == null) return ""
  if (trend >= 5) return "↗"
  if (trend <= -5) return "↘"
  return "→"
}
</script>

<template>
  <div class="tab">
    <template v-if="loading && !data">
      <div class="skeleton" v-for="i in 3" :key="i" />
    </template>

    <div v-else-if="!data || !data.summary.assignments" class="empty">
      <p class="empty__icon"><ChartIcon /></p>
      <p class="empty__title">Пока нечего анализировать</p>
      <p class="empty__text">Аналитика появится после первого задания и первых сданных работ.</p>
    </div>

    <template v-else>
      <!-- ── KPI ── -->
      <div class="kpis">
        <div class="kpi">
          <span class="kpi__value">{{ formatScore(data.summary.avg_score) }}</span>
          <span class="kpi__label">Средний балл</span>
        </div>
        <div class="kpi">
          <span class="kpi__value">
            {{ data.summary.completion_rate != null ? Math.round(data.summary.completion_rate * 100) + '%' : '—' }}
          </span>
          <span class="kpi__label">Работ сдано</span>
        </div>
        <div class="kpi">
          <span class="kpi__value">{{ data.summary.students }}</span>
          <span class="kpi__label">Учеников</span>
        </div>
        <div class="kpi">
          <span class="kpi__value">{{ data.summary.assignments }}</span>
          <span class="kpi__label">Заданий ({{ data.summary.active_assignments }} активн.)</span>
        </div>
      </div>

      <!-- ── Средний балл по заданиям ── -->
      <section class="card">
        <h3 class="card__title">Средний балл по заданиям</h3>
        <div class="chart" role="img" aria-label="Средний балл класса по заданиям">
          <div class="chart__grid">
            <span v-for="g in [100, 50, 0]" :key="g" class="chart__gridline" :style="{ bottom: g + '%' }">
              <i>{{ g }}</i>
            </span>
          </div>
          <button v-for="p in timeline" :key="p.assignment_id" class="chart__col" type="button"
                  :title="`${p.title}\nСредний балл: ${formatScore(p.avg_score)}\nСдали: ${p.completed}/${p.assigned}`"
                  @click="emit('open-assignment', p.assignment_id)">
            <span class="chart__value">{{ p.avg_score != null ? Math.round(p.avg_score) : '' }}</span>
            <span class="chart__bar" :style="{ height: (p.avg_score ?? 0) + '%' }" />
            <span class="chart__label">{{ formatDate(p.created_at) }}</span>
            <span class="chart__sub">{{ p.completed }}/{{ p.assigned }}</span>
          </button>
        </div>
      </section>

      <!-- ── Зона риска ── -->
      <section v-if="atRisk.length" class="card card--risk">
        <h3 class="card__title card__title--warn"><WarnIcon />Требуют внимания ({{ atRisk.length }})</h3>
        <div v-for="s in atRisk" :key="s.user_id" class="risk">
          <div class="avatar" :style="{ background: gradientFor(s.user_id) }">
            <img v-if="s.avatar_url" :src="s.avatar_url" alt="" />
            <template v-else>{{ initials(s.name) }}</template>
          </div>
          <div class="risk__body">
            <span class="risk__name">{{ s.name }}</span>
            <span class="risk__reasons">
              {{ s.risk_reasons.map(r => RISK_LABELS[r]).join(' · ') }}
              <template v-if="s.missed"> · пропущено {{ s.missed }}</template>
            </span>
          </div>
          <span class="risk__score">{{ formatScore(s.avg_score) }}</span>
        </div>
      </section>

      <!-- ── Слабые темы ── -->
      <section v-if="data.weak_topics.length" class="card">
        <h3 class="card__title">Слабые темы класса</h3>
        <p class="card__hint">Темы определены автоматически по вопросам. Доля верных ответов класса.</p>
        <div v-for="t in data.weak_topics" :key="`${t.quiz_id}-${t.cluster_id}`" class="hbar"
             :title="`${t.name}: ${Math.round(t.accuracy * 100)}% верных из ${t.answers} ответов`">
          <div class="hbar__head">
            <span class="hbar__name">{{ t.name }}</span>
            <span class="hbar__value">{{ Math.round(t.accuracy * 100) }}%</span>
          </div>
          <div class="hbar__track"><div class="hbar__fill" :style="{ width: t.accuracy * 100 + '%' }" /></div>
          <div class="hbar__foot">
            <span class="hbar__sub">{{ t.quiz_title }} · {{ t.answers }} ответов</span>
            <button v-if="t.accuracy < 1" type="button" class="hbar__action" @click="emit('remedial', t)">Дать отработку</button>
          </div>
        </div>
      </section>

      <!-- ── Сложные вопросы ── -->
      <section v-if="data.hardest_questions.length" class="card">
        <h3 class="card__title">Самые сложные вопросы</h3>
        <div v-for="q in data.hardest_questions" :key="q.question_id" class="hbar"
             :title="`${q.correct} верных из ${q.answered}`">
          <div class="hbar__head">
            <span class="hbar__name hbar__name--clamp">{{ q.text }}</span>
            <span class="hbar__value">{{ Math.round((q.correct_rate ?? 0) * 100) }}%</span>
          </div>
          <div class="hbar__track"><div class="hbar__fill" :style="{ width: (q.correct_rate ?? 0) * 100 + '%' }" /></div>
        </div>
      </section>

      <!-- ── Ученики ── -->
      <section class="card">
        <h3 class="card__title">Ученики</h3>
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr><th>Ученик</th><th>Сдано</th><th>Средний</th><th>Динамика</th></tr>
            </thead>
            <tbody>
              <tr v-for="s in data.students" :key="s.user_id">
                <td class="table__name">{{ s.name }}</td>
                <td>{{ s.completed }}/{{ s.assigned }}</td>
                <td class="table__strong">{{ formatScore(s.avg_score) }}</td>
                <td>
                  <span class="trend">
                    <svg v-if="sparkline(s)" width="72" height="24" viewBox="-2 -2 76 28" class="spark">
                      <polyline :points="sparkline(s)" fill="none" stroke="#0B6B70" stroke-width="2"
                                stroke-linejoin="round" stroke-linecap="round" />
                    </svg>
                    <span v-if="s.trend != null" :title="`Изменение среднего: ${s.trend > 0 ? '+' : ''}${s.trend}`">
                      {{ trendIcon(s.trend) }} {{ s.trend > 0 ? '+' : '' }}{{ Math.round(s.trend) }}
                    </span>
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped lang="scss">
@use "@/shared/styles/tokens" as *;
@use "./form" as *;

.tab { display: flex; flex-direction: column; gap: 12px; }

.kpis {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;

  @media (min-width: 640px) { grid-template-columns: repeat(4, 1fr); }
}

.kpi {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 14px 10px;
  background: var(--glass-bg);
  -webkit-backdrop-filter: var(--glass-blur);
  backdrop-filter: var(--glass-blur);
  border: var(--glass-border);
  border-radius: var(--r-lg);
  box-shadow: var(--shadow-card);

  &__value { font-size: 24px; font-weight: 800; color: $accent; line-height: 1.1; }
  &__label { font-size: 11px; color: $muted; text-align: center; }
}

.card {
  padding: 16px;
  background: var(--glass-bg);
  -webkit-backdrop-filter: var(--glass-blur);
  backdrop-filter: var(--glass-blur);
  border: var(--glass-border);
  border-radius: var(--r-xl);
  box-shadow: var(--shadow-card);

  &--risk { border: 1.5px solid rgba(245, 158, 11, 0.35); }

  &__title { margin: 0 0 10px; font-size: 15px; font-weight: 700; color: $accent; }
  &__title--warn { display: flex; align-items: center; gap: 8px; svg { font-size: 18px; color: var(--c-warning-text); } }
  &__hint { margin: -6px 0 10px; font-size: 12px; color: $muted; }
}

// ── Столбики: средний балл по заданиям ──────────────────────────────────────
.chart {
  position: relative;
  display: flex;
  align-items: flex-end;
  gap: 6px;
  height: 194px;
  padding: 14px 0 36px 24px;
  overflow-x: auto;

  &__grid { position: absolute; inset: 14px 0 36px 24px; pointer-events: none; }
  &__gridline {
    position: absolute;
    left: 0;
    right: 0;
    border-top: 1px dashed rgba(0, 0, 0, 0.07);

    i {
      position: absolute;
      left: -24px;
      top: -7px;
      font-style: normal;
      font-size: 10px;
      color: $muted;
    }
  }

  &__col {
    position: relative;
    flex: 1 0 28px;
    max-width: 56px;
    height: 100%;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: center;
    border: none;
    background: none;
    padding: 0;
    cursor: pointer;
    font-family: inherit;

    &:hover .chart__bar { background: var(--c-navy-900); }
  }

  &__bar {
    width: 70%;
    max-width: 28px;
    min-height: 2px;
    border-radius: 4px 4px 0 0;
    background: var(--c-teal-600);
    transition: background 0.15s, height 0.4s ease;
  }

  &__value { font-size: 11px; font-weight: 700; color: $text-2; margin-bottom: 2px; }
  &__label { position: absolute; bottom: -18px; font-size: 10px; color: $muted; white-space: nowrap; }
  &__sub { position: absolute; bottom: -32px; font-size: 10px; color: $muted-light; }
}

// ── Зона риска ───────────────────────────────────────────────────────────────
.risk {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 0;
  border-top: 1px solid $border;

  &:first-of-type { border-top: none; }
  &__body { display: flex; flex-direction: column; flex: 1; min-width: 0; }
  &__name { font-size: 14px; font-weight: 600; color: $text; }
  &__reasons { font-size: 12px; color: #b45309; }
  &__score { font-size: 14px; font-weight: 800; color: $text-2; }
}

// ── Горизонтальные полосы ────────────────────────────────────────────────────
.hbar {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 6px 0;

  &__head { display: flex; justify-content: space-between; gap: 10px; }
  &__name { font-size: 13px; color: $text; }
  &__name--clamp {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  &__value { font-size: 13px; font-weight: 700; color: $text-2; }
  &__track { height: 6px; border-radius: 3px; background: rgba(0, 0, 0, 0.06); overflow: hidden; }
  &__fill { height: 100%; border-radius: 3px; background: var(--c-teal-600); }
  &__sub { font-size: 11px; color: $muted; }
  &__foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; }

  &__action {
    min-height: 32px;
    padding: 0 4px;
    border: none;
    background: none;
    font-family: inherit;
    font-size: 13px;
    font-weight: 600;
    color: var(--c-teal-600);
    white-space: nowrap;
    cursor: pointer;
  }
}

// ── Таблица ──────────────────────────────────────────────────────────────────
.table-wrap { overflow-x: auto; }

.table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;

  th {
    text-align: left;
    font-size: 11px;
    font-weight: 700;
    color: $muted;
    text-transform: uppercase;
    padding: 6px 8px;
    border-bottom: 1px solid $border;
  }

  td { padding: 8px; border-bottom: 1px solid $border; color: $text-2; white-space: nowrap; }
  tr:last-child td { border-bottom: none; }

  &__name { font-weight: 600; color: $text !important; white-space: normal !important; }
  &__strong { font-weight: 700; color: $text !important; }
}

.trend {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: $text-2;
}

.empty__icon svg { font-size: 40px; }
</style>
