<script setup lang="ts">
// Мои тесты: шапка с действием, поиск и фильтр по статусу, сетка карточек.
import { useMyQuiz} from "@/features/quiz/myQuiz/store.ts";
import { storeToRefs } from "pinia"
import { computed, onMounted, ref } from "vue"
import { useRouter } from "vue-router"
import AddIcon from "@iconify-vue/solar/add-circle-linear"
import SearchIcon from "@iconify-vue/solar/magnifer-linear"
import ArrowRight from "@iconify-vue/solar/alt-arrow-right-linear"
import EmptyIcon from "@iconify-vue/solar/notebook-linear"
import StatusBadge from "@/features/quiz/shared/StatusBadge.vue"
import { subjectInitials, subjectTint } from "@/shared/lib/subjectTint.ts"
import type { ContentStatus } from "@/features/quiz/types"
import { QUIZ_LANGUAGES } from "@/features/quiz/languages.ts"

const quizStore = useMyQuiz()
const { quizzes } = storeToRefs(quizStore)
const router = useRouter()
const loading = ref(true)

const search = ref("")
const statusFilter = ref<ContentStatus | "all">("all")

const STATUS_TABS: { value: ContentStatus | "all"; label: string }[] = [
  { value: "all",        label: "Все" },
  { value: "published",  label: "Опубликованы" },
  { value: "moderating", label: "На модерации" },
  { value: "draft",      label: "Черновики" },
]

const counts = computed(() => {
  const c: Record<string, number> = { all: quizzes.value.length }
  for (const q of quizzes.value) c[q.status ?? "draft"] = (c[q.status ?? "draft"] ?? 0) + 1
  return c
})

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  return quizzes.value.filter(quiz =>
    (statusFilter.value === "all" || quiz.status === statusFilter.value) &&
    (!q || quiz.title.toLowerCase().includes(q) || quiz.hash_code.toLowerCase().includes(q))
  )
})

onMounted(async () => {
  try {
    await quizStore.fetchQuizzes()
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
})

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("ru-RU", {
    day: "2-digit", month: "short", year: "numeric",
  })
}

function goToQuiz(id: number) {
  router.push({ name: "quiz-info", params: { quiz_id: id } })
}
</script>

<template>
  <div class="page">

    <!-- ── Шапка ── -->
    <header class="page__header">
      <div>
        <h1 class="page__title">Мои тесты</h1>
        <p class="page__subtitle">Все тесты, созданные вами · {{ quizzes.length }}</p>
      </div>
      <router-link :to="{ name: 'quiz-create' }" class="ui-btn ui-btn--primary page__create">
        <AddIcon />Создать тест
      </router-link>
    </header>

    <!-- ── Поиск и фильтр ── -->
    <div v-if="quizzes.length" class="toolbar">
      <label class="search">
        <SearchIcon class="search__icon" />
        <input v-model="search" class="ui-input search__input" type="search" placeholder="Поиск по названию или хеш-коду" />
      </label>
      <div class="ui-segmented toolbar__seg">
        <button
            v-for="tab in STATUS_TABS"
            :key="tab.value"
            type="button"
            class="ui-segmented__item"
            :class="{ active: statusFilter === tab.value }"
            @click="statusFilter = tab.value"
        >
          {{ tab.label }}<span class="toolbar__count">{{ counts[tab.value] ?? 0 }}</span>
        </button>
      </div>
    </div>

    <!-- ── Скелетон ── -->
    <div v-if="loading" class="grid">
      <div class="ui-skeleton skeleton" v-for="i in 6" :key="i" />
    </div>

    <!-- ── Список ── -->
    <div v-else-if="filtered.length > 0" class="grid">
      <button
          v-for="quiz in filtered"
          :key="quiz.id"
          class="quiz-card ui-card"
          type="button"
          @click="goToQuiz(quiz.id)"
      >
        <div class="quiz-card__top">
          <span class="quiz-card__tile" :style="{ background: subjectTint(quiz.id).bg, color: subjectTint(quiz.id).color }">
            {{ subjectInitials(quiz.title) }}
          </span>
          <StatusBadge :status="quiz.status" />
        </div>
        <h3 class="quiz-card__title">{{ quiz.title }}</h3>
        <p class="quiz-card__desc" v-if="quiz.description">{{ quiz.description }}</p>
        <div class="quiz-card__foot">
          <span class="quiz-card__hash">#{{ quiz.hash_code }}</span>
          <span v-if="quiz.language" class="quiz-card__lang">{{ QUIZ_LANGUAGES.find(l => l.value === quiz.language)?.short }}</span>
          <span class="quiz-card__date">{{ formatDate(quiz.created_at) }}</span>
          <ArrowRight class="quiz-card__arrow" />
        </div>
      </button>
    </div>

    <!-- ── Ничего не найдено ── -->
    <div v-else-if="quizzes.length" class="ui-empty ui-card">
      <SearchIcon class="ui-empty__icon" />
      <p class="ui-empty__title">Ничего не найдено</p>
      <p class="ui-empty__text">Измените запрос или фильтр</p>
    </div>

    <!-- ── Пусто ── -->
    <div v-else class="ui-empty ui-card">
      <EmptyIcon class="ui-empty__icon" />
      <p class="ui-empty__title">Тестов пока нет</p>
      <p class="ui-empty__text">Создайте первый тест — его увидят ученики после модерации</p>
      <router-link :to="{ name: 'quiz-create' }" class="ui-btn ui-btn--primary">Создать первый тест</router-link>
    </div>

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

    @media (min-width: 1024px) { padding-right: 70px; }
  }

  &__title {
    margin: 0;
    font-size: var(--fs-display, 28px);
    font-weight: 800;
    line-height: 1.15;
    color: var(--c-navy-900);
  }

  &__subtitle { margin: 4px 0 0; font-size: 14px; color: var(--c-muted); }

  &__create :deep(svg) { font-size: 20px; }
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;

  &__seg { overflow-x: auto; max-width: 100%; }
  &__seg .ui-segmented__item { flex: 0 0 auto; }

  &__count {
    margin-left: 6px;
    padding: 1px 7px;
    border-radius: var(--r-pill);
    background: rgba(35, 73, 112, 0.08);
    font-size: 11px;
    font-weight: 700;
  }
}

.search {
  position: relative;
  flex: 1 1 280px;
  max-width: 420px;

  &__icon {
    position: absolute;
    left: 16px;
    top: 50%;
    transform: translateY(-50%);
    font-size: 18px;
    color: var(--c-muted);
    pointer-events: none;
  }

  &__input { padding-left: 44px; }
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 14px;
}

.skeleton { height: 188px; }

.quiz-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  min-height: 188px;
  box-sizing: border-box;
  padding: 16px 18px;
  font-family: inherit;
  text-align: left;
  cursor: pointer;
  transition: transform 0.18s ease, box-shadow 0.18s ease;

  &:hover { box-shadow: 0 14px 34px rgba(23, 46, 74, 0.12); }
  &:active { transform: scale(0.99); }

  &__top { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 4px; }

  &__tile {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 46px;
    height: 46px;
    border-radius: 14px;
    font-size: 16px;
    font-weight: 800;
  }

  &__title {
    margin: 0;
    font-size: 16px;
    font-weight: 700;
    line-height: 1.3;
    color: var(--c-navy-900);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  &__desc {
    margin: 0;
    font-size: 13px;
    line-height: 1.45;
    color: var(--c-muted);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  &__foot {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: auto;
    padding-top: 10px;
    border-top: 1px solid var(--c-line);
    font-size: 12px;
    color: var(--c-muted);
  }

  &__hash { font-family: ui-monospace, monospace; font-weight: 600; color: var(--c-teal-600); }
  &__lang { padding: 2px 7px; border-radius: var(--r-pill); background: rgba(23, 46, 74, 0.06); font-size: 11px; font-weight: 700; color: var(--c-ink-2); }
  &__date { margin-left: auto; }
  &__arrow { font-size: 18px; }
}
</style>
