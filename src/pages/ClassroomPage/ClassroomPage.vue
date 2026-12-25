<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from "vue"
import { useRoute, useRouter } from "vue-router"
import { storeToRefs } from "pinia"
import { useClassroomStore } from "@/features/classroom/store"
import AssignmentsTab from "@/features/classroom/components/AssignmentsTab.vue"
import StudentsTab from "@/features/classroom/components/StudentsTab.vue"
import AnalyticsTab from "@/features/classroom/components/AnalyticsTab.vue"
import ForecastTab from "@/features/classroom/components/ForecastTab.vue"
import AssignModal from "@/features/classroom/components/AssignModal.vue"
import RemedialModal from "@/features/classroom/components/RemedialModal.vue"
import InviteModal from "@/features/classroom/components/InviteModal.vue"
import ClassroomFormModal from "@/features/classroom/components/ClassroomFormModal.vue"
import { apiError, fullName, initials } from "@/features/classroom/format"
import { subjectTint } from "@/shared/lib/subjectTint.ts"
import BackIcon from "@iconify-vue/solar/alt-arrow-left-linear"
import SearchIcon from "@iconify-vue/solar/magnifer-linear"
import UsersIcon from "@iconify-vue/solar/users-group-rounded-linear"
import LinkIcon from "@iconify-vue/solar/link-linear"
import AddIcon from "@iconify-vue/solar/add-circle-linear"
import MoreIcon from "@iconify-vue/solar/menu-dots-linear"
import EditIcon from "@iconify-vue/solar/pen-new-square-linear"
import ArchiveIcon from "@iconify-vue/solar/archive-linear"
import TrashIcon from "@iconify-vue/solar/trash-bin-minimalistic-linear"
import { useMessage } from "@/shared/alerts/useMessage"
import type { Assignment, AssignmentCreate, ClassroomCreate, ClassroomMember, RemedialSource, WeakTopic } from "@/features/classroom/types"

const props = defineProps<{ classroom_id: number }>()

type Tab = 'assignments' | 'students' | 'analytics' | 'forecast'

const store = useClassroomStore()
const {
  current, members, analytics, forecast, activeAssignments, closedAssignments,
  isMembersLoading, isAssignmentsLoading, isAnalyticsLoading, isForecastLoading, isSubmitting,
} = storeToRefs(store)
const route = useRoute()
const router = useRouter()
const msg = useMessage()

const tab = ref<Tab>((route.query.tab as Tab) || 'assignments')
const showInvite = ref(false)
const showAssign = ref(false)
const showEdit = ref(false)
const showMenu = ref(false)
const showRemedial = ref(false)
const remedialSource = ref<RemedialSource | null>(null)
const presetStudents = ref<number[]>([])
const assignModal = ref<InstanceType<typeof AssignModal> | null>(null)
const notFound = ref(false)

const tabs = computed(() => [
  { key: 'assignments' as Tab, label: 'Задания', count: activeAssignments.value.length },
  { key: 'students' as Tab, label: 'Ученики', count: current.value?.students_count ?? members.value.length },
  { key: 'analytics' as Tab, label: 'Аналитика', count: null },
  { key: 'forecast' as Tab, label: 'ММТ', count: null },
])

async function load() {
  store.resetCurrent()
  notFound.value = false
  try {
    await store.fetchClassroom(props.classroom_id)
  } catch {
    notFound.value = true
    return
  }
  await Promise.all([store.fetchAssignments(props.classroom_id), store.fetchMembers(props.classroom_id)])
  if (tab.value === 'analytics') await store.fetchAnalytics(props.classroom_id)
  if (tab.value === 'forecast') await loadForecast()
  if (route.query.invite) showInvite.value = true
}

async function loadForecast() {
  if (current.value?.is_archived) return
  try {
    await store.fetchForecast(props.classroom_id)
  } catch (e) {
    msg.error(apiError(e, "Не удалось загрузить прогноз"))
  }
}

onMounted(load)
onUnmounted(() => store.resetCurrent())
watch(() => props.classroom_id, load)

watch(tab, (t) => {
  router.replace({ query: { ...route.query, tab: t, invite: undefined } })
  if (t === 'analytics') store.fetchAnalytics(props.classroom_id)
  if (t === 'forecast') loadForecast()
})

// ── Действия ─────────────────────────────────────────────────────────────────
function openAssign(studentId?: number) {
  presetStudents.value = studentId ? [studentId] : []
  showAssign.value = true
}

async function assign(payload: AssignmentCreate) {
  try {
    const a = await store.createAssignment(props.classroom_id, payload)
    showAssign.value = false
    msg.success(`Задание назначено: ${a.assigned_count} уч.`)
    tab.value = 'assignments'
    store.fetchMembers(props.classroom_id)
  } catch (e) {
    assignModal.value?.setError(apiError(e))
  }
}

async function removeStudent(m: ClassroomMember) {
  if (!confirm(`Исключить ${fullName(m)} из класса? Результаты сохранятся.`)) return
  try {
    await store.removeMember(props.classroom_id, m.user_id)
    msg.success("Ученик исключён")
  } catch (e) {
    msg.error(apiError(e))
  }
}

async function regenerate() {
  if (!confirm("Сменить код? Старая ссылка-приглашение перестанет работать.")) return
  await store.regenerateCode(props.classroom_id)
  msg.success("Новый код создан")
}

async function toggleJoin(enabled: boolean) {
  await store.updateClassroom(props.classroom_id, { join_enabled: enabled })
}

async function saveClassroom(payload: ClassroomCreate) {
  try {
    await store.updateClassroom(props.classroom_id, payload)
    showEdit.value = false
  } catch (e) {
    msg.error(apiError(e))
  }
}

async function toggleArchive() {
  showMenu.value = false
  if (!current.value) return
  await store.updateClassroom(props.classroom_id, { is_archived: !current.value.is_archived })
  msg.success(current.value.is_archived ? "Класс в архиве" : "Класс восстановлен")
  if (tab.value === 'forecast') loadForecast()
}

async function removeClassroom() {
  showMenu.value = false
  if (!confirm("Удалить класс со всеми заданиями? Это действие необратимо.")) return
  await store.deleteClassroom(props.classroom_id)
  await router.replace({ name: "classrooms" })
}

function openRemedial(topic: WeakTopic) {
  remedialSource.value = { classroom_id: props.classroom_id, quiz_id: topic.quiz_id, cluster_id: topic.cluster_id }
  showRemedial.value = true
}

function onRemedialCreated(created: Assignment) {
  showRemedial.value = false
  msg.success(`Отработка отправлена: ${created.assigned_count} уч.`)
  openAssignment(created.id)
}

function openAssignment(id: number) {
  router.push({ name: "assignment", params: { assignment_id: id } })
}
</script>

<template>
  <div class="page">

    <div v-if="notFound" class="ui-empty ui-card">
      <SearchIcon class="ui-empty__icon" />
      <p class="ui-empty__title">Класс не найден</p>
      <router-link :to="{ name: 'classrooms' }" class="ui-btn ui-btn--secondary">К списку классов</router-link>
    </div>

    <template v-else>
      <!-- ── Шапка класса ── -->
      <section class="hero ui-card">
        <button class="ui-icon-btn hero__back" type="button" title="К классам" @click="router.push({ name: 'classrooms' })"><BackIcon /></button>
        <span class="hero__tile" :style="{ background: subjectTint(classroom_id).bg, color: subjectTint(classroom_id).color }">
          {{ current ? initials(current.title) : '' }}
        </span>
        <div class="hero__body">
          <h1 class="hero__title">{{ current?.title ?? '…' }}</h1>
          <p class="hero__sub">
            <span v-if="current?.is_archived" class="chip chip--closed">архив</span>
            <template v-if="current">
              <span class="hero__meta"><UsersIcon />{{ current.students_count }}</span>
              <span class="hero__code">#{{ current.join_code }}</span>
              <span v-if="!current.join_enabled" class="chip chip--closed">вход закрыт</span>
            </template>
          </p>
        </div>
        <div class="hero__actions">
          <button class="ui-btn ui-btn--secondary ui-btn--sm hero__invite" type="button" @click="showInvite = true"><LinkIcon />Пригласить</button>
          <button class="ui-btn ui-btn--primary ui-btn--sm" type="button" :disabled="current?.is_archived" @click="openAssign()">
            <AddIcon />Назначить тест
          </button>
          <div class="hero__menu">
            <button class="ui-icon-btn hero__more" type="button" aria-label="Меню класса" @click="showMenu = !showMenu"><MoreIcon /></button>
            <div v-if="showMenu" class="menu" @mouseleave="showMenu = false">
              <button type="button" @click="showEdit = true; showMenu = false"><EditIcon />Редактировать</button>
              <button type="button" @click="toggleArchive"><ArchiveIcon />{{ current?.is_archived ? 'Вернуть из архива' : 'В архив' }}</button>
              <button type="button" class="menu__danger" @click="removeClassroom"><TrashIcon />Удалить</button>
            </div>
          </div>
        </div>
      </section>

      <p v-if="current?.description" class="description">{{ current.description }}</p>

      <!-- ── Вкладки ── -->
      <div class="ui-segmented tabs" role="tablist">
        <button v-for="t in tabs" :key="t.key" type="button" role="tab" class="ui-segmented__item tabs__item"
                :class="{ active: tab === t.key }" :aria-selected="tab === t.key" @click="tab = t.key">
          {{ t.label }}<span v-if="t.count" class="tabs__count">{{ t.count }}</span>
        </button>
      </div>

      <Transition name="fade" mode="out-in">
        <!-- 1. Задания -->
        <AssignmentsTab v-if="tab === 'assignments'" key="a" :active="activeAssignments" :closed="closedAssignments"
                        :loading="isAssignmentsLoading" @open="openAssignment" @assign="openAssign()" />
        <!-- 2. Ученики -->
        <StudentsTab v-else-if="tab === 'students'" key="s" :members="members" :loading="isMembersLoading"
                     @invite="showInvite = true" @assign="openAssign" @remove="removeStudent" />
        <!-- 3. Аналитика -->
        <AnalyticsTab v-else-if="tab === 'analytics'" key="an" :data="analytics" :loading="isAnalyticsLoading"
                      @open-assignment="openAssignment" @remedial="openRemedial" />
        <!-- 4. Прогноз ММТ -->
        <ForecastTab v-else key="f" :data="forecast" :loading="isForecastLoading" :archived="!!current?.is_archived" />
      </Transition>
    </template>

    <InviteModal :show="showInvite" :classroom="current" @close="showInvite = false"
                 @regenerate="regenerate" @toggle-join="toggleJoin" />
    <AssignModal ref="assignModal" :show="showAssign" :members="members" :submitting="isSubmitting"
                 :preset-student-ids="presetStudents" @close="showAssign = false" @submit="assign" />
    <RemedialModal v-if="remedialSource" :show="showRemedial" :source="remedialSource"
                   @close="showRemedial = false" @created="onRemedialCreated" />
    <ClassroomFormModal :show="showEdit" :classroom="current" @close="showEdit = false" @submit="saveClassroom" />
  </div>
</template>

<style scoped lang="scss">
@use "@/features/classroom/components/form" as *;

.page {
  display: flex;
  flex-direction: column;
  gap: 14px;
  width: 100%;
  max-width: 1040px;
  margin: 0 auto;
  padding-top: 52px;

  @media (min-width: 1024px) { padding-top: 56px; }
}

.hero {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px;
  padding: 16px 18px;

  &__back { width: 40px; height: 40px; }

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

  &__body { flex: 1; min-width: 180px; }

  &__title {
    margin: 0;
    font-size: var(--fs-h1);
    font-weight: 800;
    color: var(--c-navy-900);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__sub {
    margin: 4px 0 0;
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    font-size: 13px;
    color: var(--c-muted);
  }

  &__meta { display: inline-flex; align-items: center; gap: 5px; svg { font-size: 15px; } }

  &__code {
    padding: 2px 10px;
    border-radius: var(--r-pill);
    background: var(--c-teal-tint);
    color: var(--c-teal-600);
    font-family: ui-monospace, Menlo, monospace;
    font-size: 12px;
    font-weight: 700;
  }

  &__actions { display: flex; align-items: center; gap: 8px; }
  &__menu { position: relative; }
  &__more { width: 38px; height: 38px; font-size: 20px; }

  @media (max-width: 640px) {
    &__actions { width: 100%; }
    &__actions .ui-btn--primary { flex: 1; }
  }
}

.menu {
  position: absolute;
  right: 0;
  top: 46px;
  z-index: 20;
  display: flex;
  flex-direction: column;
  min-width: 210px;
  padding: 6px;
  background: rgba(250, 252, 253, 0.97);
  -webkit-backdrop-filter: var(--glass-blur);
  backdrop-filter: var(--glass-blur);
  border: var(--glass-border);
  border-radius: var(--r-md);
  box-shadow: var(--shadow-pop);

  button {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 12px;
    border: none;
    background: none;
    border-radius: 12px;
    text-align: left;
    font-family: inherit;
    font-size: 14px;
    color: var(--c-ink);
    cursor: pointer;

    svg { font-size: 18px; color: var(--c-muted); }
    &:hover { background: rgba(23, 46, 74, 0.05); }
  }

  &__danger { color: var(--c-danger) !important; svg { color: var(--c-danger) !important; } }
}

.description {
  margin: 0;
  padding: 0 6px;
  font-size: 14px;
  color: var(--c-ink-2);
  white-space: pre-line;
}

.tabs {
  align-self: flex-start;
  max-width: 100%;
  overflow-x: auto;

  &__item { display: inline-flex; align-items: center; gap: 6px; flex: 0 0 auto; }

  &__count {
    min-width: 18px;
    padding: 1px 7px;
    border-radius: var(--r-pill);
    background: rgba(35, 73, 112, 0.08);
    font-size: 11px;
    font-weight: 700;
  }
}

.fade-enter-active, .fade-leave-active { transition: opacity 0.15s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
