<script setup lang="ts">
// Прогноз ММТ: только ученики, которые сами разрешили его показывать.
import { computed, ref } from "vue"
import CapIcon from "@iconify-vue/solar/square-academic-cap-linear"
import ArrowDown from "@iconify-vue/solar/alt-arrow-down-linear"
import { fullName, gradientFor, initials } from "../format"
import type { ClassroomForecast, ForecastDirection, ForecastStatus, ForecastStudent } from "../types"

const props = defineProps<{
  data: ClassroomForecast | null
  loading: boolean
  archived: boolean
}>()

const sort = ref<'name' | 'score'>('name')
const openId = ref<number | null>(null)

const share = (s: ForecastStudent) => {
  const main = mainDirection(s)
  return main ? main.score! / main.max_score : 0
}

// Главное — первое выбранное направление; если по нему балла ещё нет, первое с баллом
const mainDirection = (s: ForecastStudent) => s.directions.find(d => d.score != null)

const ready = computed(() => {
  const list = props.data?.students.filter(s => s.status === 'ready') ?? []
  return [...list].sort((a, b) =>
    sort.value === 'score' ? share(a) - share(b) : fullName(a).localeCompare(fullName(b), "ru"))
})

const GROUPS = computed<{ status: ForecastStatus; title: string; hint: string }[]>(() => [
  { status: 'no_access', title: "Не дали доступ",
    hint: "Ученик включает его сам в приложении: «Классы», переключатель «Показывать учителю мой прогноз ММТ»." },
  { status: 'not_configured', title: "Не настроили подготовку",
    hint: "Нужно выбрать кластер и направления на главной странице приложения." },
  { status: 'few_answers', title: "Мало ответов",
    hint: `Балл появится после ${props.data?.min_answers ?? 20} новых вопросов по одному из предметов.` },
  { status: 'no_subjects', title: "Предметы ещё не добавлены",
    hint: "Для выбранного кластера в Dovtalab пока нет предметов." },
])

const waiting = computed(() => GROUPS.value
  .map(g => ({ ...g, students: props.data?.students.filter(s => s.status === g.status) ?? [] }))
  .filter(g => g.students.length))

const weakest = (s: ForecastStudent) => s.subjects.find(x => x.subject_id === s.weakest_subject_id)
const percent = (v: number | null) => v == null ? "мало ответов" : `${Math.round(v * 100)}%`

function note(d: ForecastDirection) {
  const parts = []
  if (d.score != null && d.max_score < d.full_score) parts.push(`учтены не все предметы, полный максимум ${d.full_score}`)
  if (d.full_score < 500) parts.push("без отдельного экзамена, творческого или спортивного")
  return parts.join("; ")
}
</script>

<template>
  <div class="tab">
    <div v-if="archived" class="empty">
      <p class="empty__icon"><CapIcon /></p>
      <p class="empty__title">Класс в архиве</p>
      <p class="empty__text">Прогноз доступен только в действующем классе.</p>
    </div>

    <template v-else-if="loading && !data">
      <div class="skeleton" v-for="i in 4" :key="i" />
    </template>

    <div v-else-if="!data?.students.length" class="empty">
      <p class="empty__icon"><CapIcon /></p>
      <p class="empty__title">{{ data ? 'В классе пока никого' : 'Прогноз не загрузился' }}</p>
      <p class="empty__text">{{ data ? 'Прогноз появится, когда ученики вступят в класс и разрешат его показывать.' : 'Обновите страницу и попробуйте ещё раз.' }}</p>
    </div>

    <template v-else>
      <!-- ── С прогнозом ── -->
      <template v-if="ready.length">
        <div class="head">
          <p class="hint">Примерный балл сейчас, по ответам на новые вопросы в Dovtalab.</p>
          <div class="segmented">
            <button type="button" class="segmented__item" :class="{ active: sort === 'name' }" @click="sort = 'name'">А–Я</button>
            <button type="button" class="segmented__item" :class="{ active: sort === 'score' }" @click="sort = 'score'">Сначала слабые</button>
          </div>
        </div>

        <div v-for="s in ready" :key="s.user_id" class="student">
          <button type="button" class="student__row" :aria-expanded="openId === s.user_id"
                  @click="openId = openId === s.user_id ? null : s.user_id">
            <span class="avatar" :style="{ background: gradientFor(s.user_id) }">
              <img v-if="s.avatar_url" :src="s.avatar_url" alt="" />
              <template v-else>{{ initials(fullName(s)) }}</template>
            </span>
            <span class="student__body">
              <b class="student__name">{{ fullName(s) }}</b>
              <span class="student__meta">{{ mainDirection(s)!.name_ru }}</span>
              <span v-if="weakest(s)" class="student__weak">
                Слабее всего: {{ weakest(s)!.name_ru }}, {{ percent(weakest(s)!.accuracy) }}
              </span>
            </span>
            <span class="student__score">
              <b>≈ {{ mainDirection(s)!.score }}</b>
              <span>из {{ mainDirection(s)!.max_score }}</span>
            </span>
            <ArrowDown class="student__arrow" :class="{ open: openId === s.user_id }" />
          </button>

          <div v-if="openId === s.user_id" class="details">
            <div v-for="d in s.directions" :key="d.direction_id" class="line">
              <span class="line__name">{{ d.name_ru }}<i v-if="note(d)">{{ note(d) }}</i></span>
              <b>{{ d.score != null ? `≈ ${d.score} из ${d.max_score}` : 'мало ответов' }}</b>
            </div>
            <p class="details__title">Верных ответов по предметам</p>
            <div v-for="x in s.subjects" :key="x.subject_id" class="line">
              <span class="line__name">{{ x.name_ru }}</span>
              <b :class="{ line__muted: x.accuracy == null }">{{ percent(x.accuracy) }}</b>
            </div>
          </div>
        </div>
      </template>

      <!-- ── Пока без прогноза ── -->
      <section v-for="g in waiting" :key="g.status" class="group">
        <h3 class="group__title">{{ g.title }} · {{ g.students.length }}</h3>
        <p class="hint">{{ g.hint }}</p>
        <p class="group__names">{{ g.students.map(fullName).join(", ") }}</p>
      </section>
    </template>
  </div>
</template>

<style scoped lang="scss">
@use "@/shared/styles/tokens" as *;
@use "./form" as *;

.tab { display: flex; flex-direction: column; gap: 8px; }

.head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;

  .segmented { flex: 0 0 auto; }
}

.hint { margin: 0; font-size: 13px; color: $muted; }

.student, .group {
  background: var(--glass-bg);
  border: var(--glass-border);
  border-radius: var(--r-lg);
  box-shadow: var(--shadow-card);
}

.student {
  &__row {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    padding: 10px 12px;
    border: none;
    background: none;
    font-family: inherit;
    text-align: left;
    cursor: pointer;
  }

  &__body { display: flex; flex-direction: column; gap: 1px; flex: 1; min-width: 0; }
  &__name { font-size: 14px; font-weight: 600; color: $text; }
  &__meta { font-size: 12px; color: $text-2; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  &__weak { font-size: 12px; color: var(--c-warning-text); }

  &__score {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    white-space: nowrap;

    b { font-size: 17px; font-weight: 800; color: $accent; }
    span { font-size: 11px; color: $muted; }
  }

  &__arrow {
    flex-shrink: 0;
    font-size: 18px;
    color: $muted;
    transition: transform 0.2s ease;
    &.open { transform: rotate(180deg); }
  }
}

.details {
  padding: 4px 16px 14px;

  &__title { margin: 12px 0 2px; font-size: 12px; font-weight: 600; color: $muted; }
}

.line {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 7px 0;
  border-top: 1px solid var(--c-line);
  font-size: 13px;
  color: $text;

  &__name { min-width: 0; }
  &__name i { display: block; font-size: 12px; font-style: normal; color: $muted; }
  &__muted { font-weight: 500; color: $muted; }
  b { white-space: nowrap; }
}

.group {
  padding: 12px 16px;

  &__title { margin: 0 0 2px; font-size: 14px; font-weight: 700; color: $accent; }
  &__names { margin: 8px 0 0; font-size: 14px; color: $text; }
}

.empty__icon svg { font-size: 40px; }
</style>
