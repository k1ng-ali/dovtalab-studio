<script setup lang="ts">
// Один вопрос разбора на экране проектора. До показа ответа: вопрос и сколько учеников что выбрали.
import { computed, ref, watch } from "vue"
import CheckIcon from "@iconify-vue/solar/check-circle-linear"
import type { LessonQuestion } from "../types"

const props = defineProps<{
  question: LessonQuestion
  revealed: boolean
}>()

// Ученики могли написать что угодно — ответы текстом показываем только по кнопке учителя
const showTextAnswers = ref(false)
watch(() => props.question.question_id, () => { showTextAnswers.value = false })

const LETTERS = "ABCDEFGHIJKLMNOP"

const percent = (count: number) =>
  props.question.answered ? Math.round((count / props.question.answered) * 100) : 0

// До показа ответа правая колонка — по алфавиту, чтобы не выдать пары
const shuffledRight = computed(() =>
  [...props.question.right_items].sort((a, b) => a.localeCompare(b, "ru"))
)
</script>

<template>
  <article class="question">
    <details v-if="question.context" class="context">
      <summary>{{ question.context.title || "Текст к вопросу" }}</summary>
      <p v-if="question.context.rule" class="context__rule">{{ question.context.rule }}</p>
      <p class="context__text">{{ question.context.text }}</p>
    </details>

    <h1 class="question__text">{{ question.text }}</h1>
    <img v-if="question.image_url" :src="question.image_url" alt="" class="question__img" />

    <!-- 1. Варианты ответа -->
    <ul v-if="question.options.length" class="options">
      <li v-for="(o, i) in question.options" :key="o.id" class="option"
          :class="{ 'option--correct': revealed && o.is_correct, 'option--dim': revealed && !o.is_correct }">
        <span class="option__fill" :style="{ width: percent(o.count) + '%' }" />
        <span class="option__letter">
          <CheckIcon v-if="revealed && o.is_correct" /><template v-else>{{ LETTERS[i] }}</template>
        </span>
        <span class="option__body">
          <img v-if="o.image_url" :src="o.image_url" alt="" class="option__img" />
          <span>{{ o.text }}</span>
        </span>
        <span class="option__count"><b>{{ percent(o.count) }}%</b>{{ o.count }} уч.</span>
      </li>
    </ul>

    <!-- 2. Сопоставление -->
    <template v-else-if="question.pairs.length">
      <ul v-if="revealed" class="options">
        <li v-for="p in question.pairs" :key="p.left" class="option option--correct">
          <span class="option__fill" :style="{ width: percent(p.correct) + '%' }" />
          <span class="option__body">{{ p.left }} → {{ p.right }}</span>
          <span class="option__count"><b>{{ percent(p.correct) }}%</b>верно</span>
        </li>
      </ul>
      <div v-else class="columns">
        <ul><li v-for="p in question.pairs" :key="p.left">{{ p.left }}</li></ul>
        <ul><li v-for="(text, i) in shuffledRight" :key="i">{{ text }}</li></ul>
      </div>
    </template>

    <!-- 3. Ответ текстом -->
    <template v-else>
      <p v-if="revealed && question.correct_text" class="answer"><CheckIcon />{{ question.correct_text }}</p>
      <button v-if="question.text_answers.length" type="button" class="ui-btn ui-btn--ghost answers-toggle"
              @click="showTextAnswers = !showTextAnswers">
        {{ showTextAnswers ? "Скрыть ответы учеников" : "Показать ответы учеников" }}
      </button>
      <ul v-if="showTextAnswers" class="options">
        <li v-for="a in question.text_answers" :key="a.text" class="option"
            :class="{ 'option--correct': revealed && a.is_correct, 'option--dim': revealed && !a.is_correct }">
          <span class="option__fill" :style="{ width: percent(a.count) + '%' }" />
          <span class="option__body">{{ a.text }}</span>
          <span class="option__count"><b>{{ percent(a.count) }}%</b>{{ a.count }} уч.</span>
        </li>
      </ul>
    </template>
  </article>
</template>

<style scoped lang="scss">
/* Размеры от ширины экрана: на проекторе текст должен читаться с последней парты */
.question {
  display: flex;
  flex-direction: column;
  gap: clamp(14px, 1.8vw, 28px);
  width: 100%;
  max-width: 1400px;
  margin: auto;

  &__text {
    margin: 0;
    font-size: clamp(20px, 2.7vw, 44px);
    font-weight: 800;
    line-height: 1.3;
    color: var(--c-navy-900);
    white-space: pre-line;
  }

  &__img { align-self: flex-start; max-width: 100%; max-height: 38vh; border-radius: var(--r-md); }
}

.context {
  padding: 12px 20px;
  border-radius: var(--r-md);
  background: var(--glass-bg);
  border: var(--glass-border);
  font-size: clamp(15px, 1.5vw, 24px);
  color: var(--c-ink);

  summary { font-weight: 700; color: var(--c-teal-600); cursor: pointer; }
  &__rule { margin: 12px 0 0; font-style: italic; color: var(--c-muted); }
  &__text { margin: 12px 0 4px; font-size: inherit; line-height: 1.55; white-space: pre-line; }
}

.options {
  display: flex;
  flex-direction: column;
  gap: clamp(8px, 1vw, 16px);
  margin: 0;
  padding: 0;
  list-style: none;
}

.option {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  gap: clamp(12px, 1.4vw, 24px);
  min-height: clamp(52px, 5vw, 84px);
  padding: 10px clamp(14px, 1.6vw, 28px);
  box-sizing: border-box;
  border-radius: var(--r-md);
  background: var(--glass-bg-strong);
  overflow: hidden;
  font-size: clamp(16px, 1.9vw, 32px);
  color: var(--c-ink);
  transition: opacity 0.25s ease, box-shadow 0.25s ease;

  &__fill {
    position: absolute;
    inset: 0 auto 0 0;
    z-index: -1;
    background: rgba(35, 73, 112, 0.12);
    transition: width 0.4s ease, background 0.25s ease;
  }

  &__letter {
    display: inline-flex;
    justify-content: center;
    width: 1.4em;
    flex-shrink: 0;
    font-weight: 800;
    color: var(--c-muted);
  }

  &__body { display: flex; align-items: center; gap: 16px; flex: 1; min-width: 0; line-height: 1.3; }
  &__img { max-height: 90px; border-radius: var(--r-xs); }

  &__count {
    flex-shrink: 0;
    display: flex;
    align-items: baseline;
    gap: 0.5em;
    font-size: 0.7em;
    color: var(--c-muted);

    b { font-size: 1.4em; font-weight: 800; color: var(--c-navy-900); }
  }

  &--correct {
    box-shadow: inset 0 0 0 3px var(--c-correct);
    .option__fill { background: var(--c-teal-tint); }
    .option__letter { color: var(--c-correct); }
  }

  &--dim { opacity: 0.6; }
}

.columns {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: clamp(12px, 2vw, 32px);

  ul { display: flex; flex-direction: column; gap: 10px; margin: 0; padding: 0; list-style: none; }

  li {
    padding: 14px 20px;
    border-radius: var(--r-md);
    background: var(--glass-bg-strong);
    font-size: clamp(16px, 1.9vw, 32px);
    color: var(--c-ink);
  }
}

.answer {
  display: flex;
  align-items: center;
  gap: 14px;
  margin: 0;
  padding: 16px 24px;
  border-radius: var(--r-md);
  background: var(--glass-bg-strong);
  box-shadow: inset 0 0 0 3px var(--c-correct);
  font-size: clamp(20px, 2.4vw, 40px);
  font-weight: 800;
  color: var(--c-correct);
}

.answers-toggle { align-self: flex-start; }
</style>
