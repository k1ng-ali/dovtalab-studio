<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue"
import SearchIcon from "@iconify-vue/solar/magnifer-linear"
import GridIcon from "@iconify-vue/solar/widget-linear"
import BackIcon from "@iconify-vue/solar/alt-arrow-left-linear"
import CalendarIcon from "@iconify-vue/solar/calendar-linear"
import BookIcon from "@iconify-vue/solar/notebook-linear"
import ListIcon from "@iconify-vue/solar/checklist-minimalistic-linear"
import TimerIcon from "@iconify-vue/solar/stopwatch-linear"
import RepeatIcon from "@iconify-vue/solar/restart-linear"
import EyeIcon from "@iconify-vue/solar/eye-linear"
import BellIcon from "@iconify-vue/solar/bell-linear"
import SettingsIcon from "@iconify-vue/solar/settings-linear"
import DownloadIcon from "@iconify-vue/solar/download-minimalistic-linear"
import LockIcon from "@iconify-vue/solar/lock-keyhole-linear"
import UnlockIcon from "@iconify-vue/solar/lock-keyhole-unlocked-linear"
import TrashIcon from "@iconify-vue/solar/trash-bin-minimalistic-linear"
import LessonIcon from "@iconify-vue/solar/presentation-graph-linear"
import RemedialIcon from "@iconify-vue/solar/refresh-circle-linear"
import ArrowRight from "@iconify-vue/solar/alt-arrow-right-linear"
import { useRouter } from "vue-router"
import * as api from "@/features/classroom/api"
import MatrixHeatmap from "@/features/classroom/components/MatrixHeatmap.vue"
import AttemptReviewModal from "@/features/classroom/components/AttemptReviewModal.vue"
import RemedialModal from "@/features/classroom/components/RemedialModal.vue"
import RemedialProgressCard from "@/features/classroom/components/RemedialProgress.vue"
import AssignmentSettingsModal from "@/features/classroom/components/AssignmentSettingsModal.vue"
import {
  apiError, dueLabel, formatDateTime, formatDuration, formatScore, fullName, gradientFor, initials,
  MODE_LABELS, SHOW_ANSWERS_LABELS, STUDENT_STATUS_LABELS,
} from "@/features/classroom/format"
import { useMessage } from "@/shared/alerts/useMessage"
import type {
  Assignment, AssignmentMatrix, AssignmentResults, AssignmentUpdate, AttemptReview, RemedialProgress, StudentStatus,
} from "@/features/classroom/types"

const props = defineProps<{ assignment_id: number }>()

const router = useRouter()
const msg = useMessage()

const results = ref<AssignmentResults | null>(null)
const matrix = ref<AssignmentMatrix | null>(null)
const progress = ref<RemedialProgress | null>(null)
const showRemedial = ref(false)
const isLoading = ref(true)
const notFound = ref(false)
const tab = ref<'students' | 'questions'>('students')
const filter = ref<StudentStatus | 'all'>('all')

const review = ref<AttemptReview | null>(null)
const showReview = ref(false)
const isReviewLoading = ref(false)
const showSettings = ref(false)
const settingsModal = ref<InstanceType<typeof AssignmentSettingsModal> | null>(null)

const assignment = computed(() => results.value?.assignment ?? null)
const summary = computed(() => results.value?.summary ?? null)
const maxBucket = computed(() => Math.max(1, ...(results.value?.distribution.map(b => b.count) ?? [1])))

const filters = computed(() => {
  const s = summary.value
  if (!s) return []
  return [
    { key: 'all' as const, label: 'Все', count: s.assigned },
    { key: 'completed' as const, label: 'Сдали', count: s.completed - s.late },
    { key: 'late' as const, label: 'Опоздали', count: s.late },
    { key: 'in_progress' as const, label: 'В процессе', count: s.in_progress },
    { key: 'not_started' as const, label: 'Не начали', count: s.not_started },
    { key: 'missed' as const, label: 'Пропустили', count: s.missed },
  ].filter(f => f.key === 'all' || f.count > 0)
})

const students = computed(() =>
  (results.value?.students ?? []).filter(s => filter.value === 'all' || s.status === filter.value)
)

async function load() {
  isLoading.value = true
  notFound.value = false
  try {
    const { data } = await api.assignmentResults(props.assignment_id)
    results.value = data
    if (data.assignment.kind === 'remedial') loadProgress()
    else progress.value = null
    if (tab.value === 'questions') await loadMatrix()
  } catch {
    notFound.value = true
  } finally {
    isLoading.value = false
  }
}

async function loadProgress() {
  const id = props.assignment_id
  try {
    const { data } = await api.remedialProgress(id)
    if (id === props.assignment_id) progress.value = data
  } catch (e) {
    msg.error(apiError(e, "Не удалось загрузить итог отработки"))
  }
}

async function loadMatrix() {
  const { data } = await api.assignmentMatrix(props.assignment_id)
  matrix.value = data
}

onMounted(load)
// Переход между отработкой и исходным заданием — та же страница, прошлые данные убираем
watch(() => props.assignment_id, () => {
  results.value = matrix.value = progress.value = null
  tab.value = 'students'
  filter.value = 'all'
  load()
})
watch(tab, (t) => { if (t === 'questions' && !matrix.value) loadMatrix() })

// ── Действия ─────────────────────────────────────────────────────────────────
async function openStudent(userId: number) {
  showReview.value = true
  isReviewLoading.value = true
  review.value = null
  try {
    const { data } = await api.studentAttempt(props.assignment_id, userId)
    review.value = data
  } catch (e) {
    showReview.value = false
    msg.error(apiError(e, "Ученик ещё не начинал задание"))
  } finally {
    isReviewLoading.value = false
  }
}

async function remind() {
  try {
    const { data } = await api.remindStudents(props.assignment_id)
    msg.success(data.sent ? `Напоминание отправлено: ${data.sent} уч.` : "Все уже сдали")
  } catch (e) {
    msg.error(apiError(e))
  }
}

function onRemedialCreated(created: Assignment) {
  showRemedial.value = false
  msg.success(`Отработка отправлена: ${created.assigned_count} уч.`)
  router.push({ name: "assignment", params: { assignment_id: created.id } })
}

async function toggleStatus() {
  if (!assignment.value) return
  const closing = assignment.value.status === 'active'
  if (closing && !confirm("Закрыть задание? Ученики больше не смогут его начать.")) return
  await save({ status: closing ? 'closed' : 'active' })
}

async function save(payload: AssignmentUpdate) {
  try {
    await api.updateAssignment(props.assignment_id, payload)
    showSettings.value = false
    msg.success("Сохранено")
    await load()
  } catch (e) {
    if (showSettings.value) settingsModal.value?.setError(apiError(e))
    else msg.error(apiError(e))
  }
}

async function exportCsv() {
  try {
    const { data } = await api.exportCsv(props.assignment_id)
    const url = URL.createObjectURL(data)
    const a = document.createElement("a")
    a.href = url
    a.download = `${assignment.value?.title ?? 'assignment'}.csv`
    a.click()
    URL.revokeObjectURL(url)
  } catch (e) {
    msg.error(apiError(e))
  }
}

async function remove() {
  if (!confirm("Удалить задание и все результаты учеников по нему?")) return
  const classroomId = assignment.value?.classroom_id
  await api.deleteAssignment(props.assignment_id)
  msg.success("Задание удалено")
  if (classroomId) await router.replace({ name: "classroom", params: { classroom_id: classroomId } })
}

function back() {
  if (assignment.value) router.push({ name: "classroom", params: { classroom_id: assignment.value.classroom_id } })
  else router.push({ name: "classrooms" })
}
</script>

<template>
  <div class="page">

    <div v-if="notFound" class="empty">
      <p class="empty__icon"><SearchIcon /></p>
      <p class="empty__title">Задание не найдено</p>
      <button class="btn btn--ghost" type="button" @click="router.push({ name: 'classrooms' })">К классам</button>
    </div>

    <template v-else-if="isLoading && !results">
      <div class="skeleton" v-for="i in 4" :key="i" />
    </template>

    <template v-else-if="assignment && summary && results">
      <!-- ── Шапка задания ── -->
      <div class="hero">
        <button class="ui-icon-btn hero__back" type="button" title="Назад" @click="back"><BackIcon /></button>
        <div class="hero__body">
          <p class="hero__class">{{ assignment.classroom_title }}</p>
          <h1 class="hero__title">{{ assignment.title }}</h1>
          <div class="hero__chips">
            <span class="chip" :class="`chip--${assignment.status}`">
              {{ assignment.status === 'active' ? 'активно' : 'закрыто' }}
            </span>
            <span class="chip">{{ assignment.kind === 'remedial' ? 'Отработка' : MODE_LABELS[assignment.mode] }}</span>
            <span class="chip"><CalendarIcon />{{ assignment.due_at ? formatDateTime(assignment.due_at) : 'без срока' }}</span>
            <span v-if="assignment.status === 'active' && assignment.due_at" class="chip chip--not_started">
              {{ dueLabel(assignment.due_at) }}
            </span>
          </div>
        </div>
      </div>

      <div class="info">
        <span><BookIcon />{{ assignment.quiz_title }}<template v-if="assignment.context_title"> · {{ assignment.context_title }}</template></span>
        <span><ListIcon /><template v-if="assignment.kind === 'remedial'">до </template>{{ assignment.total_questions }} вопр.</span>
        <span v-if="assignment.time_limit_min"><TimerIcon />{{ assignment.time_limit_min }} мин</span>
        <span><RepeatIcon />{{ assignment.max_attempts ?? '∞' }} попыт.</span>
        <span><EyeIcon />{{ SHOW_ANSWERS_LABELS[assignment.show_answers] }}</span>
        <router-link v-if="assignment.source_assignment_id" class="info__link"
                     :to="{ name: 'assignment', params: { assignment_id: assignment.source_assignment_id } }">Исходное задание</router-link>
      </div>
      <p v-if="assignment.description" class="description">{{ assignment.description }}</p>

      <div class="toolbar">
        <button v-if="summary.completed || summary.in_progress" class="btn btn--primary btn--sm toolbar__lesson" type="button"
                @click="router.push({ name: 'assignment-lesson', params: { assignment_id } })"><LessonIcon />Разобрать на уроке</button>
        <button v-if="summary.completed" class="btn btn--ghost btn--sm" type="button"
                @click="showRemedial = true"><RemedialIcon />Дать отработку</button>
        <button class="btn btn--ghost btn--sm" type="button" @click="remind"><BellIcon />Напомнить</button>
        <button class="btn btn--ghost btn--sm" type="button" @click="showSettings = true"><SettingsIcon />Настройки</button>
        <button class="btn btn--ghost btn--sm" type="button" @click="exportCsv"><DownloadIcon />CSV</button>
        <button class="btn btn--ghost btn--sm" type="button" @click="toggleStatus">
          <LockIcon v-if="assignment.status === 'active'" /><UnlockIcon v-else />{{ assignment.status === 'active' ? 'Закрыть' : 'Открыть' }}
        </button>
        <button class="btn btn--danger btn--sm" type="button" @click="remove" title="Удалить"><TrashIcon /></button>
      </div>

      <!-- ── Сводка ── -->
      <div class="kpis">
        <div class="kpi">
          <span class="kpi__value">{{ summary.completed }}/{{ summary.assigned }}</span>
          <span class="kpi__label">сдали</span>
          <div class="kpi__bar"><div :style="{ width: summary.completion_rate * 100 + '%' }" /></div>
        </div>
        <div class="kpi">
          <span class="kpi__value">{{ formatScore(summary.avg_score) }}</span>
          <span class="kpi__label">средний · медиана {{ formatScore(summary.median_score) }}</span>
        </div>
        <div class="kpi">
          <span class="kpi__value">{{ summary.min_score ?? '—' }}–{{ summary.max_score ?? '—' }}</span>
          <span class="kpi__label">разброс баллов</span>
        </div>
        <div class="kpi">
          <span class="kpi__value">{{ formatDuration(summary.avg_duration_sec) }}</span>
          <span class="kpi__label">среднее время</span>
        </div>
      </div>

      <RemedialProgressCard v-if="progress" :data="progress" />

      <!-- ── Распределение баллов ── -->
      <section v-if="summary.completed" class="card">
        <h3 class="card__title">Распределение баллов</h3>
        <div class="dist" role="img" aria-label="Распределение баллов учеников">
          <div v-for="b in results.distribution" :key="b.label" class="dist__col"
               :title="`${b.label}%: ${b.count} уч.`">
            <span class="dist__count">{{ b.count || '' }}</span>
            <span class="dist__bar" :style="{ height: (b.count / maxBucket) * 100 + '%' }" />
            <span class="dist__label">{{ b.label }}</span>
          </div>
        </div>
      </section>

      <!-- ── Вкладки ── -->
      <div class="ui-segmented tabs" role="tablist">
        <button type="button" class="ui-segmented__item tabs__item" :class="{ active: tab === 'students' }" @click="tab = 'students'">
          Ученики
        </button>
        <button type="button" class="ui-segmented__item tabs__item" :class="{ active: tab === 'questions' }" @click="tab = 'questions'">
          Вопросы и карта ответов
        </button>
      </div>

      <!-- 1. Ученики -->
      <template v-if="tab === 'students'">
        <div class="segmented">
          <button v-for="f in filters" :key="f.key" type="button" class="segmented__item"
                  :class="{ active: filter === f.key }" @click="filter = f.key">
            {{ f.label }} · {{ f.count }}
          </button>
        </div>

        <div v-if="!students.length" class="empty">
          <p class="empty__text">Здесь пока никого.</p>
        </div>

        <button v-for="s in students" :key="s.user_id" class="row" type="button"
                :disabled="s.status === 'not_started' || s.status === 'missed'" @click="openStudent(s.user_id)">
          <div class="avatar" :style="{ background: gradientFor(s.user_id) }">
            <img v-if="s.avatar_url" :src="s.avatar_url" alt="" />
            <template v-else>{{ initials(fullName(s)) }}</template>
          </div>
          <div class="row__body">
            <span class="row__name">{{ fullName(s) }}</span>
            <span class="row__meta">
              <span class="chip" :class="`chip--${s.status}`">{{ STUDENT_STATUS_LABELS[s.status] }}</span>
              <template v-if="s.finished_at">{{ formatDateTime(s.finished_at) }}</template>
              <template v-if="s.duration_sec"> · {{ formatDuration(s.duration_sec) }}</template>
              <template v-if="s.attempts_count > 1"> · попыток {{ s.attempts_count }}</template>
            </span>
          </div>
          <div class="row__score">
            <b>{{ formatScore(s.best_score) }}</b>
            <span v-if="s.total_count != null">{{ s.correct_count ?? 0 }}/{{ s.total_count }}</span>
          </div>
          <ArrowRight class="row__arrow" />
        </button>
      </template>

      <!-- 2. Вопросы -->
      <template v-else>
        <div v-if="!matrix" class="skeleton" />
        <div v-else-if="!matrix.rows.some(r => Object.values(r.cells).some(v => v !== null))" class="empty">
          <p class="empty__icon"><GridIcon /></p>
          <p class="empty__text">Карта ответов появится, когда ученики начнут отвечать.</p>
        </div>
        <MatrixHeatmap v-else :matrix="matrix" @open-student="openStudent" />
      </template>
    </template>

    <AttemptReviewModal :show="showReview" :review="review" :loading="isReviewLoading" @close="showReview = false" />
    <RemedialModal :show="showRemedial" :source="{ assignment_id }" @close="showRemedial = false" @created="onRemedialCreated" />
    <AssignmentSettingsModal ref="settingsModal" :show="showSettings" :assignment="assignment"
                             @close="showSettings = false" @submit="save" />
  </div>
</template>

<style scoped lang="scss">
@use "@/shared/styles/tokens" as *;
@use "@/features/classroom/components/form" as *;

.page {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
  max-width: 1000px;
  margin: 0 auto;
  padding: 52px 0 24px;
  box-sizing: border-box;
}

.hero {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 16px;
  background: var(--glass-bg);
  -webkit-backdrop-filter: var(--glass-blur);
  backdrop-filter: var(--glass-blur);
  border: var(--glass-border);
  border-radius: var(--r-xl);
  box-shadow: var(--shadow-card);

  &__back {
    width: 32px;
    height: 32px;
    flex-shrink: 0;
    border: none;
    background: $bg-subtle;
    border-radius: 50%;
    font-size: 22px;
    line-height: 1;
    color: $accent;
    cursor: pointer;
  }

  &__body { flex: 1; min-width: 0; }
  &__class { margin: 0; font-size: 12px; color: $teal; font-weight: 600; }
  &__title { margin: 2px 0 8px; font-size: 19px; font-weight: 800; color: $accent; }
  &__chips { display: flex; flex-wrap: wrap; gap: 6px; }
}

.info {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 14px;
  padding: 0 6px;
  font-size: 12px;
  color: $text-2;

  &__link { font-weight: 600; color: var(--c-teal-600); }
}

.description { margin: 0; padding: 0 6px; font-size: 13px; color: $text-2; white-space: pre-line; }

.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;

  .toolbar__lesson { flex: none; }
}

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

  &__value { font-size: 22px; font-weight: 800; color: $accent; line-height: 1.1; }
  &__label { font-size: 11px; color: $muted; text-align: center; }

  &__bar {
    width: 80%;
    height: 4px;
    margin-top: 6px;
    border-radius: 2px;
    background: rgba(0, 0, 0, 0.06);
    overflow: hidden;

    div { height: 100%; background: linear-gradient(90deg, var(--c-teal-600), var(--c-navy-900)); }
  }
}

.card {
  padding: 16px;
  background: var(--glass-bg);
  -webkit-backdrop-filter: var(--glass-blur);
  backdrop-filter: var(--glass-blur);
  border: var(--glass-border);
  border-radius: var(--r-xl);
  box-shadow: var(--shadow-card);

  &__title { margin: 0 0 10px; font-size: 15px; font-weight: 700; color: $accent; }
}

.dist {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  height: 140px;
  padding-bottom: 20px;

  &__col {
    position: relative;
    flex: 1;
    height: 100%;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: center;

    &:hover .dist__bar { background: var(--c-navy-900); }
  }

  &__bar {
    width: 70%;
    min-height: 2px;
    border-radius: 4px 4px 0 0;
    background: var(--c-teal-600);
    transition: background 0.15s, height 0.4s ease;
  }

  &__count { font-size: 12px; font-weight: 700; color: $text-2; margin-bottom: 2px; }
  &__label { position: absolute; bottom: -18px; font-size: 11px; color: $muted; }
}

.tabs {
  display: flex;
  gap: 4px;
  padding: 4px;
  background: rgba(255, 255, 255, 0.7);
  border-radius: 30px;
  box-shadow: inset 0 0 0 1px $border;

  &__item {
    flex: 1;
    padding: 9px 10px;
    border: none;
    border-radius: 30px;
    background: transparent;
    font-family: inherit;
    font-size: 14px;
    font-weight: 600;
    color: $muted;
    cursor: pointer;

    &.active { background: $card; color: $accent; box-shadow: $shadow-sm; }
  }
}

.row {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 10px 12px;
  background: var(--glass-bg);
  -webkit-backdrop-filter: var(--glass-blur);
  backdrop-filter: var(--glass-blur);
  border: var(--glass-border);
  border: none;
  border-radius: var(--r-lg);
  box-shadow: var(--shadow-card);
  font-family: inherit;
  text-align: left;
  cursor: pointer;
  transition: all 0.15s;

  &:hover:not(:disabled) { box-shadow: 0 4px 16px rgba(35, 73, 112, 0.1); }
  &:disabled { cursor: default; }
  &:disabled .row__arrow { visibility: hidden; }

  &__body { display: flex; flex-direction: column; gap: 3px; flex: 1; min-width: 0; }
  &__name { font-size: 14px; font-weight: 600; color: $text; }
  &__meta { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; font-size: 11px; color: $muted; }

  &__score {
    display: flex;
    flex-direction: column;
    align-items: flex-end;

    b { font-size: 16px; color: $text; }
    span { font-size: 11px; color: $muted; }
  }

  &__arrow { font-size: 20px; color: $muted-light; }
}

.empty .btn { flex: none; margin-top: 8px; }

.info span, .chip { svg { font-size: 15px; } }
.info span { display: inline-flex; align-items: center; gap: 5px; }
.toolbar :deep(svg), .toolbar svg { font-size: 16px; }
.hero__back { width: 38px; height: 38px; flex-shrink: 0; }
.tabs { align-self: flex-start; max-width: 100%; overflow-x: auto; }
.tabs__item { flex: 0 0 auto; }
.row__arrow { font-size: 18px; color: var(--c-muted); }
.empty__icon svg { font-size: 40px; }
</style>
