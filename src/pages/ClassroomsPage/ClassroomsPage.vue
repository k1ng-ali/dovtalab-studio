<script setup lang="ts">
import { onMounted, ref } from "vue"
import { useRouter } from "vue-router"
import { storeToRefs } from "pinia"
import { useClassroomStore } from "@/features/classroom/store"
import ClassroomFormModal from "@/features/classroom/components/ClassroomFormModal.vue"
import { apiError, gradientFor, initials } from "@/features/classroom/format"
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
    <div class="page__header">
      <div>
        <h1 class="page__title">Мои классы</h1>
        <p class="page__subtitle">группы учеников, задания и результаты</p>
      </div>
      <button class="page__create-btn" type="button" @click="showCreate = true">+ Класс</button>
    </div>

    <!-- ── Скелетон ── -->
    <template v-if="isLoading && !activeClassrooms.length">
      <div class="skeleton" v-for="i in 3" :key="i" />
    </template>

    <!-- ── Список ── -->
    <template v-else-if="activeClassrooms.length">
      <button v-for="c in activeClassrooms" :key="c.id" class="class-card" type="button" @click="open(c.id)">
        <div class="class-card__icon" :style="{ background: gradientFor(c.id) }">{{ initials(c.title) }}</div>
        <div class="class-card__body">
          <h3 class="class-card__title">{{ c.title }}</h3>
          <div class="class-card__meta">
            <span>👥 {{ c.students_count }}</span>
            <span>📝 {{ c.active_assignments_count }} активн.</span>
            <span class="class-card__code">#{{ c.join_code }}</span>
          </div>
        </div>
        <span class="class-card__arrow">›</span>
      </button>
    </template>

    <!-- ── Пусто: как это работает ── -->
    <div v-else class="onboarding">
      <p class="onboarding__icon">🎓</p>
      <h2 class="onboarding__title">Кабинет преподавателя</h2>
      <ol class="onboarding__steps">
        <li><b>Создайте класс</b> — получите код и ссылку-приглашение</li>
        <li><b>Ученики вступают</b> по ссылке в Telegram или по коду</li>
        <li><b>Назначайте тесты</b> всему классу или отдельным ученикам, со сроками и таймером</li>
        <li><b>Смотрите результаты</b>: кто сдал, слабые вопросы и темы, динамика</li>
      </ol>
      <button class="btn btn--primary" type="button" @click="showCreate = true">Создать первый класс</button>
    </div>

    <!-- ── Архив ── -->
    <template v-if="archivedClassrooms.length">
      <button class="archive-toggle" type="button" @click="showArchived = !showArchived">
        {{ showArchived ? '▲' : '▼' }} Архив ({{ archivedClassrooms.length }})
      </button>
      <template v-if="showArchived">
        <button v-for="c in archivedClassrooms" :key="c.id" class="class-card class-card--archived" type="button"
                @click="open(c.id)">
          <div class="class-card__icon">{{ initials(c.title) }}</div>
          <div class="class-card__body">
            <h3 class="class-card__title">{{ c.title }}</h3>
            <div class="class-card__meta"><span>👥 {{ c.students_count }}</span></div>
          </div>
          <span class="class-card__arrow">›</span>
        </button>
      </template>
    </template>

    <ClassroomFormModal :show="showCreate" :submitting="isSubmitting" @close="showCreate = false" @submit="create" />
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
  max-width: 640px;
  margin: 0 auto;
  padding: 20px 0 110px;
  box-sizing: border-box;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 16px 20px;
    background: rgba(255, 255, 255, 0.85);
    backdrop-filter: blur(10px);
    border-radius: $r-lg;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
    position: sticky;
    top: 16px;
    z-index: 10;
  }

  &__title { margin: 0; font-size: 20px; font-weight: 700; color: $accent; }
  &__subtitle { margin: 2px 0 0; font-size: 12px; color: $muted; }

  &__create-btn {
    padding: 9px 18px;
    border-radius: 30px;
    border: none;
    background: linear-gradient(135deg, #4EBEC2, #234970);
    color: #fff;
    font-family: inherit;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    box-shadow: 0 4px 16px rgba(78, 190, 194, 0.35);
    white-space: nowrap;

    &:active { transform: scale(0.97); }
  }
}

.class-card {
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
  padding: 14px 16px;
  background: rgba(255, 255, 255, 0.85);
  border: 1px solid rgba(255, 255, 255, 0.9);
  border-radius: $r-xl;
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.06);
  font-family: inherit;
  text-align: left;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover { box-shadow: 0 8px 28px rgba(35, 73, 112, 0.12); }
  &:active { transform: scale(0.98); }

  &--archived { opacity: 0.6; }

  &__icon {
    width: 48px;
    height: 48px;
    flex-shrink: 0;
    border-radius: 14px;
    background: #cbd5e1;
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 800;
    font-size: 16px;
  }

  &__body { flex: 1; min-width: 0; }
  &__title {
    margin: 0 0 4px;
    font-size: 16px;
    font-weight: 700;
    color: $text;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__meta {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    font-size: 12px;
    color: $muted;
  }

  &__code { font-family: ui-monospace, Menlo, monospace; color: $teal; }
  &__arrow { font-size: 22px; color: $muted-light; }
}

.onboarding {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 28px 22px;
  background: rgba(255, 255, 255, 0.85);
  border-radius: $r-xl;
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.06);
  text-align: center;

  &__icon { font-size: 48px; margin: 0; }
  &__title { margin: 0; font-size: 18px; color: $accent; }

  &__steps {
    margin: 4px 0 8px;
    padding-left: 22px;
    text-align: left;
    font-size: 14px;
    color: $text-2;
    display: flex;
    flex-direction: column;
    gap: 6px;

    b { color: $accent; }
  }

  .btn { flex: none; }
}

.archive-toggle {
  align-self: flex-start;
  background: none;
  border: none;
  color: $muted;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  padding: 8px 4px 0;
}
</style>
