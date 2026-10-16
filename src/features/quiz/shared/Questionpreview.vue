<script setup lang="ts">
import { ref, computed, onMounted } from "vue"
import type { QuestionIn, QuestionModerationOut, QuestionPayload } from "@/features/quiz/types.ts"
import FlPenSparkle from '@iconify-vue/solar/pen-linear'
import McDelete2Line from '@iconify-vue/solar/trash-bin-minimalistic-linear'
import StatusBadge from "@/features/quiz/shared/StatusBadge.vue"
import { useQuiz } from "@/features/quiz/store.ts"

const props = defineProps<{
  question: QuestionIn
  index: number
}>()

const emit = defineEmits<{
  edit: []
  delete: []
  close: []
}>()

const quizStore = useQuiz()
const moderationInfo = ref<QuestionModerationOut | null>(null)
const loadingModeration = ref(false)

// Proposed payload parsed — backend stores it in flat format (without wrapper key)
// We need to wrap it based on question type
const proposedPayload = computed<QuestionPayload | null>(() => {
  if (!moderationInfo.value?.proposed_payload) return null
  const raw = moderationInfo.value.proposed_payload
  
  // If already wrapped (has type key), use directly
  if (raw.single_choice || raw.multiple_choice || raw.matching || raw.input) {
    return raw as unknown as QuestionPayload
  }
  
  // Otherwise it's flat format — wrap based on question type
  switch (props.question.type) {
    case 'single_choice':
      return { single_choice: raw } as unknown as QuestionPayload
    case 'multiple_choice':
      return { multiple_choice: raw } as unknown as QuestionPayload
    case 'matching':
      return { matching: raw } as unknown as QuestionPayload
    case 'input':
      return { input: raw } as unknown as QuestionPayload
    default:
      return null
  }
})

const hasPendingChanges = computed(() =>
  moderationInfo.value?.status === 'pending' && moderationInfo.value?.action === 'update'
)

onMounted(async () => {
  // Для published вопросов — проверяем pending изменения
  if (props.question.status === 'published' || props.question.status === 'moderating') {
    loadingModeration.value = true
    try {
      moderationInfo.value = await quizStore.getQuestionModerationStatus(props.question.id)
    } catch { /* ignore */ }
    finally { loadingModeration.value = false }
  }
})

const TYPE_LABELS: Record<string, string> = {
  single_choice:   "Один ответ",
  multiple_choice: "Несколько ответов",
  matching:        "Соответствие",
  input:           "Ввод текста",
}

const p = props.question.payload
const sc = p.single_choice
const mc = p.multiple_choice
const mt = p.matching
const inp = p.input
</script>

<template>
  <div class="qp">

    <!-- Header -->
    <div class="qp__header">
      <div class="qp__meta">
        <span class="qp__index">{{ index }}</span>
        <span class="qp__type-badge">{{ TYPE_LABELS[question.type] }}</span>
        <StatusBadge :status="question.status ?? 'draft'" />
      </div>
      <div class="qp__actions">
        <button class="qp__btn qp__btn--edit" type="button" @click="emit('edit')" title="Редактировать">
          <FlPenSparkle />
        </button>
        <button class="qp__btn qp__btn--delete" type="button" @click="emit('delete')" title="Удалить">
          <McDelete2Line />
        </button>
        <button class="qp__btn qp__btn--close" type="button" @click="emit('close')" title="Закрыть">✕</button>
      </div>
    </div>

    <!-- Moderation info block -->
    <div v-if="moderationInfo && moderationInfo.status === 'pending'" class="qp__moderation">
      <div class="qp__mod-badge">
        <span class="qp__mod-icon">…</span>
        <span class="qp__mod-title" v-if="moderationInfo.action === 'update'">Изменения на проверке</span>
        <span class="qp__mod-title" v-else-if="moderationInfo.action === 'create'">Ожидает публикации</span>
        <span class="qp__mod-title" v-else-if="moderationInfo.action === 'delete'">Запрос на удаление</span>
      </div>

      <!-- Proposed text diff -->
      <div v-if="hasPendingChanges && moderationInfo!.proposed_text && moderationInfo!.proposed_text !== question.text" class="qp__mod-diff">
        <p class="qp__mod-diff-label">Новый текст вопроса:</p>
        <p class="qp__mod-diff-text">{{ moderationInfo!.proposed_text }}</p>
      </div>

      <!-- Proposed payload: single_choice -->
      <div v-if="hasPendingChanges && proposedPayload?.single_choice" class="qp__mod-diff">
        <p class="qp__mod-diff-label">Новые варианты ответа:</p>
        <ul class="qp__mod-options">
          <li
            v-for="opt in proposedPayload.single_choice.options"
            :key="opt.id"
            class="qp__mod-option"
            :class="{ 'qp__mod-option--correct': opt.id === proposedPayload.single_choice!.correct }"
          >
            <span class="qp__mod-option-mark">{{ opt.id === proposedPayload.single_choice!.correct ? '✓' : '○' }}</span>
            <span>{{ opt.text }}</span>
          </li>
        </ul>
      </div>

      <!-- Proposed payload: multiple_choice -->
      <div v-if="hasPendingChanges && proposedPayload?.multiple_choice" class="qp__mod-diff">
        <p class="qp__mod-diff-label">Новые варианты ответа:</p>
        <ul class="qp__mod-options">
          <li
            v-for="opt in proposedPayload.multiple_choice.options"
            :key="opt.id"
            class="qp__mod-option"
            :class="{ 'qp__mod-option--correct': proposedPayload.multiple_choice!.correct.includes(opt.id) }"
          >
            <span class="qp__mod-option-mark">{{ proposedPayload.multiple_choice!.correct.includes(opt.id) ? '✓' : '□' }}</span>
            <span>{{ opt.text }}</span>
          </li>
        </ul>
      </div>

      <!-- Proposed payload: matching -->
      <div v-if="hasPendingChanges && proposedPayload?.matching" class="qp__mod-diff">
        <p class="qp__mod-diff-label">Новые соответствия:</p>
        <div class="qp__mod-matching">
          <div v-for="item in proposedPayload.matching.left" :key="item.id" class="qp__mod-match-row">
            <span class="qp__mod-match-left">{{ item.text }}</span>
            <span class="qp__mod-match-arrow">→</span>
            <span class="qp__mod-match-right">
              {{ proposedPayload.matching!.right.find(r => r.id === proposedPayload?.matching!.pairs[item.id])?.text ?? '—' }}
            </span>
          </div>
        </div>
      </div>

      <!-- Proposed payload: input -->
      <div v-if="hasPendingChanges && proposedPayload?.input" class="qp__mod-diff">
        <p class="qp__mod-diff-label">Новые правильные ответы:</p>
        <div class="qp__mod-input-answers">
          <span v-for="(ans, i) in proposedPayload.input.answers" :key="i" class="qp__mod-input-value">
            {{ ans.value }}
          </span>
        </div>
      </div>
    </div>

    <!-- Rejected info -->
    <div v-if="moderationInfo && moderationInfo.status === 'rejected'" class="qp__moderation qp__moderation--rejected">
      <div class="qp__mod-badge">
        <span class="qp__mod-icon">×</span>
        <span class="qp__mod-title">Отклонено</span>
      </div>
      <p v-if="moderationInfo.reason" class="qp__mod-reason">Причина: {{ moderationInfo.reason }}</p>
      <p v-if="moderationInfo.comment" class="qp__mod-comment">{{ moderationInfo.comment }}</p>
    </div>

    <!-- Question text -->
    <p class="qp__text">{{ question.text }}</p>

    <!-- Image -->
    <div v-if="question.image_url" class="qp__image-wrap">
      <img :src="question.image_url" alt="Изображение к вопросу" class="qp__image" />
    </div>

    <div class="qp__divider" />

    <!-- ── Single choice ── -->
    <div v-if="question.type === 'single_choice' && sc" class="qp__body">
      <p class="qp__section-label">Варианты ответа</p>
      <ul class="qp__options">
        <li
            v-for="opt in sc.options"
            :key="opt.id"
            class="qp__option"
            :class="{ 'qp__option--correct': opt.id === sc.correct }"
        >
          <span class="qp__option-mark">
            <span class="qp__radio" :class="{ 'qp__radio--checked': opt.id === sc.correct }"></span>
          </span>
          <span class="qp__option-text">{{ opt.text }}</span>
          <span v-if="opt.id === sc.correct" class="qp__correct-tag">✓ Правильный</span>
          <span v-if="opt.explanation" class="qp__explanation">{{ opt.explanation }}</span>
        </li>
      </ul>
      <p v-if="sc.shuffle" class="qp__hint">↺ Варианты перемешиваются</p>
    </div>

    <!-- ── Multiple choice ── -->
    <div v-else-if="question.type === 'multiple_choice' && mc" class="qp__body">
      <p class="qp__section-label">Варианты ответа</p>
      <ul class="qp__options">
        <li
            v-for="opt in mc.options"
            :key="opt.id"
            class="qp__option"
            :class="{ 'qp__option--correct': mc.correct.includes(opt.id) }"
        >
          <span class="qp__option-mark">
            <span class="qp__checkbox" :class="{ 'qp__checkbox--checked': mc.correct.includes(opt.id) }"></span>
          </span>
          <span class="qp__option-text">{{ opt.text }}</span>
          <span v-if="mc.correct.includes(opt.id)" class="qp__correct-tag">✓</span>
          <span v-if="opt.explanation" class="qp__explanation">{{ opt.explanation }}</span>
        </li>
      </ul>
      <div class="qp__mc-meta">
        <span class="qp__pill">Мин: {{ mc.min_choices }}</span>
        <span class="qp__pill">Макс: {{ mc.max_choices }}</span>
        <span v-if="mc.partial_scoring" class="qp__pill qp__pill--accent">Частичный балл</span>
        <span v-if="mc.shuffle" class="qp__pill">↺ Перемешивать</span>
      </div>
    </div>

    <!-- ── Matching ── -->
    <div v-else-if="question.type === 'matching' && mt" class="qp__body">
      <p class="qp__section-label">Соответствия</p>
      <div class="qp__matching">
        <div
            v-for="leftItem in mt.left"
            :key="leftItem.id"
            class="qp__match-row"
        >
          <span class="qp__match-cell qp__match-cell--left">{{ leftItem.text }}</span>
          <span class="qp__match-arrow">→</span>
          <span class="qp__match-cell qp__match-cell--right">
            {{ mt!.right.find(r => r.id === mt!.pairs[leftItem.id])?.text ?? '—' }}
          </span>
        </div>
      </div>
      <div class="qp__mc-meta">
        <span v-if="mt.shuffle_left" class="qp__pill">↺ Левые</span>
        <span v-if="mt.shuffle_right" class="qp__pill">↺ Правые</span>
      </div>
    </div>

    <!-- ── Input ── -->
    <div v-else-if="question.type === 'input' && inp" class="qp__body">
      <p class="qp__section-label">Правильные ответы</p>
      <ul class="qp__input-answers">
        <li v-for="(ans, i) in inp.answers" :key="i" class="qp__input-answer">
          <span class="qp__input-value">{{ ans.value }}</span>
          <template v-if="ans.aliases.length">
            <span class="qp__alias-label">Псевдонимы:</span>
            <div class="qp__aliases">
              <span v-for="(alias, j) in ans.aliases" :key="j" class="qp__alias">{{ alias }}</span>
            </div>
          </template>
        </li>
      </ul>
      <div class="qp__mc-meta">
        <span v-if="inp.case_sensitive" class="qp__pill">Aa Регистр важен</span>
        <span v-if="inp.trim" class="qp__pill">⇥ Trim</span>
        <span v-if="inp.normalize_space" class="qp__pill">Нормализация пробелов</span>
        <span v-if="inp.numeric" class="qp__pill qp__pill--accent">Числовой · ±{{ inp.tolerance }}</span>
      </div>
    </div>

  </div>
</template>

<style scoped lang="scss">
@use "@/shared/styles/tokens" as *;

.qp {
  display: flex;
  flex-direction: column;
  gap: 16px;
  animation: qp-in 0.2s ease;

  @keyframes qp-in {
    from { opacity: 0; transform: translateY(6px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  &__meta {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  &__index {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: rgba(35, 73, 112, 0.37);
    color: #4F4F4F;
    font-size: 13px;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  &__type-badge {
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.07em;
    color: var(--c-navy-900);
    background: rgba(35, 73, 112, 0.3);
    padding: 3px 10px;
    border-radius: 20px;
  }

  &__actions {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  &__btn {
    background: none;
    border: none;
    cursor: pointer;
    width: 32px;
    height: 32px;
    border-radius: $r-sm;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 18px;
    transition: background 0.15s, color 0.15s;
    color: #4F4F4F;

    &:hover { background: rgba(255,255,255,0.3); }

    &--edit:hover  { color: var(--c-navy-900); }
    &--delete:hover { color: #ff6b6b; }
    &--close {
      font-size: 13px;
      &:hover { color: #4F4F4F; }
    }
  }

  &__text {
    font-size: 16px;
    font-weight: 600;
    line-height: 1.55;
    margin: 0;
  }

  &__image-wrap {
    border-radius: $r-md;
    overflow: hidden;
    border: 1.5px solid rgba(255,255,255,0.08);
    max-width: 400px;
  }

  &__image {
    display: block;
    width: 100%;
    max-height: 240px;
    object-fit: cover;
  }

  &__divider {
    height: 1px;
    background: rgba(255,255,255,0.06);
    margin: 0;
  }

  // ── Moderation info ──
  &__moderation {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px 14px;
    border-radius: $r-md;
    background: rgba(245, 158, 11, 0.06);
    border: 1px solid rgba(245, 158, 11, 0.2);

    &--rejected {
      background: rgba(239, 68, 68, 0.05);
      border-color: rgba(239, 68, 68, 0.2);
    }
  }

  &__mod-badge {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  &__mod-icon {
    font-size: 16px;
    flex-shrink: 0;
  }

  &__mod-title {
    font-size: 13px;
    font-weight: 600;
    color: var(--c-ink);
  }

  &__mod-diff {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding-left: 24px;
  }

  &__mod-diff-label {
    font-size: 11px;
    color: var(--c-muted);
    margin: 0;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  &__mod-diff-text {
    font-size: 14px;
    color: var(--c-navy-900);
    margin: 0;
    padding: 8px 12px;
    background: rgba(78, 190, 194, 0.08);
    border-radius: 8px;
    border-left: 3px solid var(--c-teal-600);
  }

  &__mod-reason {
    font-size: 12px;
    color: var(--c-danger);
    font-weight: 500;
    margin: 0;
    padding-left: 24px;
  }

  &__mod-comment {
    font-size: 12px;
    color: var(--c-muted);
    margin: 0;
    padding-left: 24px;
  }

  &__mod-options {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding-left: 24px;
  }

  &__mod-option {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 10px;
    border-radius: 6px;
    font-size: 13px;
    background: rgba(78, 190, 194, 0.05);
    border: 1px solid rgba(78, 190, 194, 0.15);
    color: var(--c-ink);

    &--correct {
      background: rgba(16, 185, 129, 0.08);
      border-color: rgba(16, 185, 129, 0.25);
    }
  }

  &__mod-option-mark {
    font-size: 12px;
    font-weight: 700;
    flex-shrink: 0;
    width: 16px;
    text-align: center;
  }

  &__mod-matching {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding-left: 24px;
  }

  &__mod-match-row {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
  }

  &__mod-match-left {
    padding: 4px 10px;
    background: rgba(78, 190, 194, 0.08);
    border-radius: 6px;
    color: var(--c-navy-900);
  }

  &__mod-match-arrow {
    color: var(--c-muted);
    font-size: 12px;
  }

  &__mod-match-right {
    padding: 4px 10px;
    background: rgba(16, 185, 129, 0.08);
    border-radius: 6px;
    color: #065F46;
  }

  &__mod-input-answers {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding-left: 24px;
  }

  &__mod-input-value {
    font-size: 13px;
    padding: 4px 12px;
    background: rgba(16, 185, 129, 0.08);
    border: 1px solid rgba(16, 185, 129, 0.2);
    border-radius: 6px;
    color: #065F46;
    font-weight: 500;
  }

  &__body {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  &__section-label {
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.07em;
    color: #4F4F4F;
    margin: 0;
  }

  &__options {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  &__option {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    background: $bg-subtle;
    border-radius: $r-sm;
    padding: 10px 12px;
    border: $border-md 1px solid;
    flex-wrap: wrap;
    transition: border-color 0.15s, background 0.15s;

    &--correct {
      background: $green-soft;
      border-color: rgba(52, 211, 153, 0.25);
    }
  }

  &__option-mark {
    padding-top: 2px;
    flex-shrink: 0;
  }

  &__radio,
  &__checkbox {
    display: block;
    width: 16px;
    height: 16px;
    border: 2px solid var(--c-muted);
    background: transparent;
    transition: border-color 0.15s;

    &--checked {
      border-color: $green;
      background: $green;
      position: relative;

      &::after {
        content: '';
        position: absolute;
        inset: 2px;
        background: var(--c-navy-900);
      }
    }
  }

  &__radio {
    border-radius: 50%;
    &--checked::after { border-radius: 50%; }
  }

  &__checkbox {
    border-radius: 3px;
    &--checked::after {
      border-radius: 1px;
      background: transparent;
      inset: 1px 2px;
      border-left: 2px solid #fff;
      border-bottom: 2px solid #fff;
      transform: rotate(-45deg) translateY(-2px);
    }
  }

  &__option-text {
    flex: 1;
    font-size: 14px;
    color: var(--c-ink);
    min-width: 0;
  }

  &__correct-tag {
    font-size: 11px;
    font-weight: 600;
    color: $green;
    flex-shrink: 0;
  }

  &__explanation {
    width: 100%;
    font-size: 12px;
    color: $muted;
    padding-left: 26px;
    font-style: italic;
  }

  &__hint {
    font-size: 12px;
    color: $muted;
    margin: 0;
  }

  &__mc-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  &__pill {
    font-size: 11px;
    color: $muted;
    background: $bg;
    border-radius: 20px;
    padding: 3px 10px;
    border: 1px solid rgba(255,255,255,0.07);

    &--accent {
      color: $accent;
      background: $accent-soft;
      border-color: rgba(255,192,45,0.2);
    }
  }

  // ── Matching ──
  &__matching {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  &__match-row {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  &__match-cell {
    flex: 1;
    font-size: 14px;
    color: $text;
    background: $bg;
    border-radius: $r-sm;
    padding: 8px 12px;
    min-width: 0;

    &--right {
      color: $green;
      background: $green-soft;
    }
  }

  &__match-arrow {
    color: $accent;
    font-size: 16px;
    flex-shrink: 0;
  }

  // ── Input ──
  &__input-answers {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  &__input-answer {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  &__input-value {
    font-size: 14px;
    font-weight: 600;
    color: $green;
    background: $green-soft;
    border-radius: $r-sm;
    padding: 8px 12px;
    border: 1px solid rgba(52,211,153,0.2);
  }

  &__alias-label {
    font-size: 11px;
    color: $muted;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  &__aliases {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  &__alias {
    font-size: 13px;
    color: $muted;
    background: $bg;
    border-radius: $r-sm;
    padding: 4px 10px;
    border: 1px solid rgba(255,255,255,0.07);
  }
}
</style>