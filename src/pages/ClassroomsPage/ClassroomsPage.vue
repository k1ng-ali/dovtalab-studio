<script setup lang="ts">
import { onMounted, ref } from "vue"
import { useRouter } from "vue-router"
import { storeToRefs } from "pinia"
import AddIcon from "@iconify-vue/solar/add-circle-linear"
import UsersIcon from "@iconify-vue/solar/users-group-rounded-linear"
import TaskIcon from "@iconify-vue/solar/document-text-linear"
import ArrowRight from "@iconify-vue/solar/alt-arrow-right-linear"
import ArrowDown from "@iconify-vue/solar/alt-arrow-down-linear"
import CapIcon from "@iconify-vue/solar/square-academic-cap-linear"
import { useClassroomStore } from "@/features/classroom/store"
import ClassroomFormModal from "@/features/classroom/components/ClassroomFormModal.vue"
import { apiError, initials } from "@/features/classroom/format"
import { subjectTint } from "@/shared/lib/subjectTint.ts"
import { useMessage } from "@/shared/alerts/useMessage"
import type { ClassroomCreate } from "@/features/classroom/types"

const store = useClassroomStore()
const { activeClassrooms, archivedClassrooms, isLoading, isSubmitting } = storeToRefs(store)
const router = useRouter()
const msg = useMessage()

const showCreate = ref(false)
const showArchived = ref(false)

onMounted(() => {
  store.fetchClassrooms().catch(() => msg.error("Не удалось загрузить классы"))
})

async function create(payload: ClassroomCreate) {
  try {
    const classroom = await store.createClassroom(payload)
    showCreate.value = false
    await router.push({ name: "classroom", params: { classroom_id: classroom.id }, query: { invite: "1" } })
  } catch (e) {
    msg.error(apiError(e))
  }
}

function open(id: number) {
  router.push({ name: "classroom", params: { classroom_id: id } })
}
</script>

<template>
  <div class="page">

    <!-- ── Шапка ── -->
    <header class="page__header">
      <div>
        <h1 class="page__title">Мои классы</h1>
        <p class="page__subtitle">Группы учеников, задания и результаты</p>
      </div>
      <button class="ui-btn ui-btn--primary page__create" type="button" @click="showCreate = true">
        <AddIcon />Новый класс
      </button>
    </header>

    <!-- ── Скелетон ── -->
    <div v-if="isLoading && !activeClassrooms.length" class="grid">
      <div class="ui-skeleton card-skeleton" v-for="i in 3" :key="i" />
    </div>

    <!-- ── Список ── -->
    <div v-else-if="activeClassrooms.length" class="grid">
      <button v-for="c in activeClassrooms" :key="c.id" class="class-card ui-card" type="button" @click="open(c.id)">
        <span class="class-card__tile" :style="{ background: subjectTint(c.id).bg, color: subjectTint(c.id).color }">{{ initials(c.title) }}</span>
        <span class="class-card__body">
          <b class="class-card__title">{{ c.title }}</b>
          <span class="class-card__meta">
            <span><UsersIcon />{{ c.students_count }}</span>
            <span><TaskIcon />{{ c.active_assignments_count }} активн.</span>
          </span>
        </span>
        <span class="class-card__code">#{{ c.join_code }}</span>
        <ArrowRight class="class-card__arrow" />
      </button>
    </div>

    <!-- ── Пусто: как это работает ── -->
    <div v-else class="onboarding ui-card">
      <span class="onboarding__icon"><CapIcon /></span>
      <h2 class="onboarding__title">Кабинет преподавателя</h2>
      <ol class="onboarding__steps">
        <li><b>Создайте класс</b> — получите код и ссылку-приглашение</li>
        <li><b>Ученики вступают</b> по ссылке в Telegram или по коду</li>
        <li><b>Назначайте тесты</b> всему классу или отдельным ученикам, со сроками и таймером</li>
        <li><b>Смотрите результаты</b>: кто сдал, слабые вопросы и темы, динамика</li>
      </ol>
      <button class="ui-btn ui-btn--primary" type="button" @click="showCreate = true">Создать первый класс</button>
    </div>

    <!-- ── Архив ── -->
    <template v-if="archivedClassrooms.length">
      <button class="ui-section-head archive-toggle" type="button" :aria-expanded="showArchived" @click="showArchived = !showArchived">
        <span class="ui-section-head__title">Архив · {{ archivedClassrooms.length }}</span>
        <ArrowDown class="archive-toggle__chevron" :class="{ open: showArchived }" />
      </button>
      <div v-if="showArchived" class="grid">
        <button v-for="c in archivedClassrooms" :key="c.id" class="class-card class-card--archived ui-card" type="button"
                @click="open(c.id)">
          <span class="class-card__tile">{{ initials(c.title) }}</span>
          <span class="class-card__body">
            <b class="class-card__title">{{ c.title }}</b>
            <span class="class-card__meta"><span><UsersIcon />{{ c.students_count }}</span></span>
          </span>
          <ArrowRight class="class-card__arrow" />
        </button>
      </div>
    </template>

    <ClassroomFormModal :show="showCreate" :submitting="isSubmitting" @close="showCreate = false" @submit="create" />
  </div>
</template>

<style scoped lang="scss">
.page {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
  max-width: var(--content-max);
  margin: 0 auto;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
    padding: 8px 70px 0 6px;
  }

  &__title { margin: 0; font-size: var(--fs-display); font-weight: 800; line-height: 1.15; color: var(--c-navy-900); }
  &__subtitle { margin: 4px 0 0; font-size: 14px; color: var(--c-muted); }
  &__create :deep(svg) { font-size: 20px; }
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 12px;
}

.card-skeleton { height: 84px; }

.class-card {
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
  padding: 16px 18px;
  font-family: inherit;
  text-align: left;
  cursor: pointer;
  transition: transform 0.18s ease, box-shadow 0.18s ease;

  &:hover { box-shadow: 0 14px 34px rgba(23, 46, 74, 0.12); }
  &:active { transform: scale(0.99); }

  &--archived { opacity: 0.7; }

  &__tile {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 48px;
    height: 48px;
    flex-shrink: 0;
    border-radius: 15px;
    background: rgba(35, 73, 112, 0.08);
    color: var(--c-ink-2);
    font-size: 16px;
    font-weight: 800;
  }

  &__body { display: flex; flex-direction: column; gap: 4px; flex: 1; min-width: 0; }

  &__title {
    font-size: 16px;
    font-weight: 700;
    color: var(--c-navy-900);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__meta {
    display: flex;
    gap: 14px;
    font-size: 13px;
    color: var(--c-muted);

    span { display: inline-flex; align-items: center; gap: 5px; }
    svg { font-size: 15px; }
  }

  &__code {
    padding: 3px 10px;
    border-radius: var(--r-pill);
    background: var(--c-teal-tint);
    color: var(--c-teal-600);
    font-family: ui-monospace, monospace;
    font-size: 12px;
    font-weight: 700;
  }

  &__arrow { font-size: 20px; color: var(--c-muted); }
}

.onboarding {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  max-width: 560px;
  margin: 12px auto 0;
  padding: 32px 28px;
  text-align: center;

  &__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 72px;
    height: 72px;
    border-radius: 24px;
    background: var(--grad-primary);
    color: #FFFFFF;
    font-size: 36px;
    box-shadow: var(--shadow-hero);
  }

  &__title { margin: 4px 0 0; font-size: var(--fs-h1); font-weight: 800; color: var(--c-navy-900); }

  &__steps {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin: 6px 0 10px;
    padding-left: 20px;
    text-align: left;
    font-size: 14px;
    line-height: 1.5;
    color: var(--c-ink-2);

    b { color: var(--c-navy-900); }
    li::marker { color: var(--c-teal-600); font-weight: 800; }
  }
}

.archive-toggle {
  align-items: center;
  width: 100%;
  border: none;
  background: none;
  font-family: inherit;
  cursor: pointer;

  &__chevron { font-size: 18px; color: var(--c-muted); transition: transform 0.2s ease; &.open { transform: rotate(180deg); } }
}
</style>
