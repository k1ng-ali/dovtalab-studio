<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from "vue"
import { useRoute, useRouter } from "vue-router"
import { storeToRefs } from "pinia"
import { useClassroomStore } from "@/features/classroom/store"
import AssignmentsTab from "@/features/classroom/components/AssignmentsTab.vue"
import StudentsTab from "@/features/classroom/components/StudentsTab.vue"
import AnalyticsTab from "@/features/classroom/components/AnalyticsTab.vue"
import AssignModal from "@/features/classroom/components/AssignModal.vue"
import InviteModal from "@/features/classroom/components/InviteModal.vue"
import ClassroomFormModal from "@/features/classroom/components/ClassroomFormModal.vue"
import { apiError, fullName, gradientFor, initials } from "@/features/classroom/format"
import { useMessage } from "@/shared/alerts/useMessage"
import type { AssignmentCreate, ClassroomCreate, ClassroomMember } from "@/features/classroom/types"

const props = defineProps<{ classroom_id: number }>()

type Tab = 'assignments' | 'students' | 'analytics'

const store = useClassroomStore()
const {
  current, members, analytics, activeAssignments, closedAssignments,
  isMembersLoading, isAssignmentsLoading, isAnalyticsLoading, isSubmitting,
} = storeToRefs(store)
const route = useRoute()
const router = useRouter()
const msg = useMessage()

const tab = ref<Tab>((route.query.tab as Tab) || 'assignments')
const showInvite = ref(false)
const showAssign = ref(false)
const showEdit = ref(false)
const showMenu = ref(false)
const presetStudents = ref<number[]>([])
const assignModal = ref<InstanceType<typeof AssignModal> | null>(null)
const notFound = ref(false)

const tabs = computed(() => [
  { key: 'assignments' as Tab, label: 'Задания', count: activeAssignments.value.length },
  { key: 'students' as Tab, label: 'Ученики', count: current.value?.students_count ?? members.value.length },
  { key: 'analytics' as Tab, label: 'Аналитика', count: null },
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
  if (route.query.invite) showInvite.value = true
}

onMounted(load)
onUnmounted(() => store.resetCurrent())
watch(() => props.classroom_id, load)

watch(tab, (t) => {
  router.replace({ query: { ...route.query, tab: t, invite: undefined } })
  if (t === 'analytics') store.fetchAnalytics(props.classroom_id)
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
}

async function removeClassroom() {
  showMenu.value = false
  if (!confirm("Удалить класс со всеми заданиями? Это действие необратимо.")) return
  await store.deleteClassroom(props.classroom_id)
  await router.replace({ name: "classrooms" })
}

function openAssignment(id: number) {
  router.push({ name: "assignment", params: { assignment_id: id } })
}
</script>

<template>
  <div class="page">

    <div v-if="notFound" class="empty">
      <p class="empty__icon">🔍</p>
      <p class="empty__title">Класс не найден</p>
      <router-link :to="{ name: 'classrooms' }" class="btn btn--ghost">К списку классов</router-link>
    </div>

    <template v-else>
      <!-- ── Шапка класса ── -->
      <div class="hero">
        <button class="hero__back" type="button" @click="router.push({ name: 'classrooms' })">‹</button>
        <div class="hero__icon" :style="{ background: gradientFor(classroom_id) }">
          {{ current ? initials(current.title) : '' }}
        </div>
        <div class="hero__body">
          <h1 class="hero__title">{{ current?.title ?? '…' }}</h1>
          <p class="hero__sub">
            <span v-if="current?.is_archived" class="chip chip--closed">архив</span>
            <template v-if="current">
              👥 {{ current.students_count }} · код <b>{{ current.join_code }}</b>
              <template v-if="!current.join_enabled"> (закрыт)</template>
            </template>
          </p>
        </div>
        <div class="hero__menu">
          <button class="icon-btn" type="button" aria-label="Меню класса" @click="showMenu = !showMenu">⋯</button>
          <div v-if="showMenu" class="menu" @mouseleave="showMenu = false">
            <button type="button" @click="showEdit = true; showMenu = false">✏️ Редактировать</button>
            <button type="button" @click="toggleArchive">{{ current?.is_archived ? '♻️ Из архива' : '🗄 В архив' }}</button>
            <button type="button" class="menu__danger" @click="removeClassroom">🗑 Удалить</button>
          </div>
        </div>
      </div>

      <p v-if="current?.description" class="description">{{ current.description }}</p>

      <div class="actions">
        <button class="btn btn--primary" type="button" :disabled="current?.is_archived" @click="openAssign()">
          + Назначить тест
        </button>
        <button class="btn btn--ghost" type="button" @click="showInvite = true">🔗 Пригласить</button>
      </div>

      <!-- ── Вкладки ── -->
      <div class="tabs" role="tablist">
        <button v-for="t in tabs" :key="t.key" type="button" role="tab" class="tabs__item"
                :class="{ active: tab === t.key }" @click="tab = t.key">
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
        <AnalyticsTab v-else key="an" :data="analytics" :loading="isAnalyticsLoading"
                      @open-assignment="openAssignment" />
      </Transition>
    </template>

    <InviteModal :show="showInvite" :classroom="current" @close="showInvite = false"
                 @regenerate="regenerate" @toggle-join="toggleJoin" />
    <AssignModal ref="assignModal" :show="showAssign" :members="members" :submitting="isSubmitting"
                 :preset-student-ids="presetStudents" @close="showAssign = false" @submit="assign" />
    <ClassroomFormModal :show="showEdit" :classroom="current" @close="showEdit = false" @submit="saveClassroom" />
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
  max-width: 760px;
  margin: 0 auto;
  padding: 20px 0 110px;
  box-sizing: border-box;
}

.hero {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(10px);
  border-radius: $r-xl;
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.07);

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

  &__icon {
    width: 46px;
    height: 46px;
    flex-shrink: 0;
    border-radius: 14px;
    color: #fff;
    font-weight: 800;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  &__body { flex: 1; min-width: 0; }
  &__title {
    margin: 0;
    font-size: 19px;
    font-weight: 800;
    color: $accent;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &__sub {
    margin: 2px 0 0;
    font-size: 12px;
    color: $muted;
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;

    b { font-family: ui-monospace, Menlo, monospace; color: $teal; }
  }

  &__menu { position: relative; }
}

.icon-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1.5px solid $border;
  background: $card;
  cursor: pointer;
  font-size: 18px;
  color: $accent;
}

.menu {
  position: absolute;
  right: 0;
  top: 42px;
  z-index: 20;
  display: flex;
  flex-direction: column;
  min-width: 180px;
  padding: 6px;
  background: $card;
  border-radius: $r-md;
  box-shadow: $shadow-lg;

  button {
    padding: 10px 12px;
    border: none;
    background: none;
    border-radius: $r-sm;
    text-align: left;
    font-family: inherit;
    font-size: 14px;
    color: $text;
    cursor: pointer;

    &:hover { background: $bg-subtle; }
  }

  &__danger { color: $red !important; }
}

.description {
  margin: 0;
  padding: 0 6px;
  font-size: 13px;
  color: $text-2;
  white-space: pre-line;
}

.actions {
  display: flex;
  gap: 10px;

  .btn--ghost { flex: 0 0 auto; }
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
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 9px 10px;
    border: none;
    border-radius: 30px;
    background: transparent;
    font-family: inherit;
    font-size: 14px;
    font-weight: 600;
    color: $muted;
    cursor: pointer;
    transition: all 0.2s;

    &.active {
      background: $card;
      color: $accent;
      box-shadow: $shadow-sm;
    }
  }

  &__count {
    min-width: 18px;
    padding: 1px 6px;
    border-radius: 10px;
    background: $teal-soft;
    color: $accent;
    font-size: 11px;
  }
}

.empty .btn { flex: none; margin-top: 8px; }

.fade-enter-active, .fade-leave-active { transition: opacity 0.15s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
