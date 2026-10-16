<script setup lang="ts">
import Sheet from "./Sheet.vue"
import { formatDateTime, formatDuration, formatScore } from "../format"
import type { AnswerPayload, AnswerReviewItem, AttemptReview, ChoiceOption } from "../types"

defineProps<{
  show: boolean
  review: AttemptReview | null
  loading: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

function options(item: AnswerReviewItem): ChoiceOption[] {
  return item.payload.single_choice?.options ?? item.payload.multiple_choice?.options ?? []
}

function optionText(item: AnswerReviewItem, id: number) {
  return options(item).find(o => o.id === id)?.text ?? `#${id}`
}

/** Ответ → читаемая строка для любого типа вопроса. */
function answerText(item: AnswerReviewItem, a: AnswerPayload | null) {
  if (!a) return "—"
  switch (a.type) {
    case "single_choice": return optionText(item, a.selected_option_id)
    case "multiple_choice": return a.selected_option_ids.map(id => optionText(item, id)).join(", ")
    case "input": return a.answer_text
    case "matching": {
      const left = item.payload.matching?.left ?? []
      const right = item.payload.matching?.right ?? []
      return Object.entries(a.pairs).map(([l, r]) => {
        const lt = left.find(x => String(x.id) === l)?.text ?? l
        const rt = right.find(x => x.id === r)?.text ?? r
        return `${lt} → ${rt}`
      }).join("; ")
    }
  }
}
</script>

<template>
  <Sheet :show="show" :title="review?.student_name ?? 'Разбор попытки'" wide @close="emit('close')">
    <div v-if="loading" class="skeleton" />

    <template v-else-if="review">
      <div class="summary">
        <div class="summary__item"><b>{{ formatScore(review.score) }}</b><span>балл</span></div>
        <div class="summary__item">
          <b>{{ review.correct_count ?? 0 }}/{{ review.total_questions }}</b><span>верно</span>
        </div>
        <div class="summary__item"><b>{{ formatDuration(review.duration_sec) }}</b><span>время</span></div>
        <div class="summary__item">
          <b>{{ formatDateTime(review.finished_at) }}</b>
          <span>{{ review.finished_at ? (review.is_late ? 'сдано с опозданием' : 'сдано') : 'в процессе' }}</span>
        </div>
      </div>

      <div v-for="(item, i) in review.items" :key="item.question_id" class="item"
           :class="item.is_correct === true ? 'item--ok' : item.is_correct === false ? 'item--bad' : 'item--none'">
        <div class="item__head">
          <span class="item__num">{{ i + 1 }}</span>
          <span class="item__mark">{{ item.is_correct === true ? '✓' : item.is_correct === false ? '✗' : '—' }}</span>
        </div>
        <p class="item__text">{{ item.text }}</p>
        <img v-if="item.image_url" :src="item.image_url" alt="" class="item__img" />
        <p class="item__line"><span>Ответ ученика:</span> {{ answerText(item, item.answer) }}</p>
        <p v-if="item.is_correct !== true && item.correct_answer" class="item__line item__line--correct">
          <span>Правильно:</span> {{ answerText(item, item.correct_answer) }}
        </p>
      </div>
    </template>
  </Sheet>
</template>

<style scoped lang="scss">
@use "@/shared/styles/tokens" as *;
@use "./form" as *;

.summary {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  margin-bottom: 14px;

  @media (max-width: 520px) { grid-template-columns: repeat(2, 1fr); }

  &__item {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 10px 6px;
    background: $card;
    border-radius: $r-md;
    text-align: center;

    b { font-size: 15px; color: $accent; }
    span { font-size: 11px; color: $muted; }
  }
}

.item {
  padding: 12px 14px;
  margin-bottom: 8px;
  background: $card;
  border-radius: $r-md;
  border-left: 4px solid transparent;

  &--ok { border-left-color: var(--c-correct); }
  &--bad { border-left-color: var(--c-wrong); }
  &--none { border-left-color: rgba(0, 0, 0, 0.1); }

  &__head { display: flex; justify-content: space-between; }
  &__num { font-size: 12px; font-weight: 700; color: $muted; }
  &__mark { font-weight: 800; color: $text-2; }
  &__text { margin: 4px 0 8px; font-size: 14px; color: $text; font-weight: 600; }
  &__img { max-width: 100%; max-height: 180px; border-radius: $r-sm; margin-bottom: 8px; }

  &__line {
    margin: 2px 0;
    font-size: 13px;
    color: $text-2;

    span { color: $muted; }
    &--correct { color: var(--c-correct); }
  }
}
</style>
