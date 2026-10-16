<script setup lang="ts">
import { ref, computed, onMounted } from "vue"
import type { QuestionIn, QuestionModerationOut, QuestionPayload } from "@/features/quiz/types.ts"
import FlPenSparkle from '@iconify-vue/solar/pen-linear'
import McDelete2Line from '@iconify-vue/solar/trash-bin-minimalistic-linear'
import CollapseIcon from '@iconify-vue/solar/alt-arrow-up-linear'
import CheckIcon from '@iconify-vue/solar/check-read-linear'
import ArrowIcon from '@iconify-vue/solar/arrow-right-linear'
import ShuffleIcon from '@iconify-vue/solar/shuffle-linear'
import PendingIcon from '@iconify-vue/solar/clock-circle-linear'
import RejectIcon from '@iconify-vue/solar/close-circle-linear'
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

    <div class="qp__header">
      <div class="qp__meta">
        <span class="qp__index">{{ index }}</span>
        <span class="ui-chip">{{ TYPE_LABELS[question.type] }}</span>
        <StatusBadge :status="question.status ?? 'draft'" />
      </div>
      <div class="qp__actions">
        <button class="qp__btn" type="button" @click="emit('edit')" title="Редактировать"><FlPenSparkle /></button>
        <button class="qp__btn qp__btn--danger" type="button" @click="emit('delete')" title="Удалить"><McDelete2Line /></button>
        <button class="qp__btn" type="button" @click="emit('close')" title="Свернуть"><CollapseIcon /></button>
      </div>
    </div>

    <!-- Изменения на модерации -->
    <div v-if="moderationInfo && moderationInfo.status === 'pending'" class="qp__moderation">
      <div class="qp__mod-badge">
        <PendingIcon class="qp__mod-icon" />
        <span class="qp__mod-title" v-if="moderationInfo.action === 'update'">Изменения на проверке</span>
        <span class="qp__mod-title" v-else-if="moderationInfo.action === 'create'">Ожидает публикации</span>
        <span class="qp__mod-title" v-else-if="moderationInfo.action === 'delete'">Запрос на удаление</span>
      </div>

      <div v-if="hasPendingChanges && moderationInfo!.proposed_text && moderationInfo!.proposed_text !== question.text" class="qp__mod-diff">
        <p class="qp__mod-label">Новый текст вопроса</p>
        <p class="qp__mod-text">{{ moderationInfo!.proposed_text }}</p>
      </div>

      <div v-if="hasPendingChanges && proposedPayload?.single_choice" class="qp__mod-diff">
        <p class="qp__mod-label">Новые варианты ответа</p>
        <ul class="qp__mod-options">
          <li
            v-for="opt in proposedPayload.single_choice.options"
            :key="opt.id"
            class="qp__mod-option"
            :class="{ correct: opt.id === proposedPayload.single_choice!.correct }"
          >
            <CheckIcon v-if="opt.id === proposedPayload.single_choice!.correct" class="qp__mod-check" />
            <span>{{ opt.text }}</span>
          </li>
        </ul>
      </div>

      <div v-if="hasPendingChanges && proposedPayload?.multiple_choice" class="qp__mod-diff">
        <p class="qp__mod-label">Новые варианты ответа</p>
        <ul class="qp__mod-options">
          <li
            v-for="opt in proposedPayload.multiple_choice.options"
            :key="opt.id"
            class="qp__mod-option"
            :class="{ correct: proposedPayload.multiple_choice!.correct.includes(opt.id) }"
          >
            <CheckIcon v-if="proposedPayload.multiple_choice!.correct.includes(opt.id)" class="qp__mod-check" />
            <span>{{ opt.text }}</span>
          </li>
        </ul>
      </div>

      <div v-if="hasPendingChanges && proposedPayload?.matching" class="qp__mod-diff">
        <p class="qp__mod-label">Новые соответствия</p>
        <div class="qp__matching">
          <div v-for="item in proposedPayload.matching.left" :key="item.id" class="qp__match-row qp__match-row--sm">
            <span class="qp__match-cell">{{ item.text }}</span>
            <ArrowIcon class="qp__match-arrow" />
            <span class="qp__match-cell qp__match-cell--right">
              {{ proposedPayload.matching!.right.find(r => r.id === proposedPayload?.matching!.pairs[item.id])?.text ?? '—' }}
            </span>
          </div>
        </div>
      </div>

      <div v-if="hasPendingChanges && proposedPayload?.input" class="qp__mod-diff">
        <p class="qp__mod-label">Новые правильные ответы</p>
        <div class="qp__chips">
          <span v-for="(ans, i) in proposedPayload.input.answers" :key="i" class="ui-chip ui-chip--teal">{{ ans.value }}</span>
        </div>
      </div>
    </div>

    <!-- Отклонено -->
    <div v-if="moderationInfo && moderationInfo.status === 'rejected'" class="qp__moderation qp__moderation--rejected">
      <div class="qp__mod-badge">
        <RejectIcon class="qp__mod-icon" />
        <span class="qp__mod-title">Отклонено</span>
      </div>
      <p v-if="moderationInfo.reason" class="qp__mod-reason">Причина: {{ moderationInfo.reason }}</p>
      <p v-if="moderationInfo.comment" class="qp__mod-comment">{{ moderationInfo.comment }}</p>
    </div>

    <p class="qp__text">{{ question.text }}</p>

    <div v-if="question.image_url" class="qp__image-wrap">
      <img :src="question.image_url" alt="Изображение к вопросу" class="qp__image" />
    </div>

    <!-- ── Один ответ ── -->
    <div v-if="question.type === 'single_choice' && sc" class="qp__body">
      <ul class="qp__options">
        <li
            v-for="(opt, i) in sc.options"
            :key="opt.id"
            class="qp__option"
            :class="{ correct: opt.id === sc.correct }"
        >
          <span class="qp__mark">
            <CheckIcon v-if="opt.id === sc.correct" />
            <template v-else>{{ String.fromCharCode(65 + i) }}</template>
          </span>
          <span class="qp__option-body">
            <span class="qp__option-text">{{ opt.text }}</span>
            <span v-if="opt.explanation" class="qp__explanation">{{ opt.explanation }}</span>
          </span>
        </li>
      </ul>
      <div class="qp__chips">
        <span v-if="sc.shuffle" class="ui-chip"><ShuffleIcon /> Варианты перемешиваются</span>
      </div>
    </div>

    <!-- ── Несколько ответов ── -->
    <div v-else-if="question.type === 'multiple_choice' && mc" class="qp__body">
      <ul class="qp__options">
        <li
            v-for="(opt, i) in mc.options"
            :key="opt.id"
            class="qp__option"
            :class="{ correct: mc.correct.includes(opt.id) }"
        >
          <span class="qp__mark qp__mark--box">
            <CheckIcon v-if="mc.correct.includes(opt.id)" />
            <template v-else>{{ String.fromCharCode(65 + i) }}</template>
          </span>
          <span class="qp__option-body">
            <span class="qp__option-text">{{ opt.text }}</span>
            <span v-if="opt.explanation" class="qp__explanation">{{ opt.explanation }}</span>
          </span>
        </li>
      </ul>
      <div class="qp__chips">
        <span class="ui-chip">Выбрать от {{ mc.min_choices }} до {{ mc.max_choices }}</span>
        <span v-if="mc.partial_scoring" class="ui-chip ui-chip--teal">Частичный балл</span>
        <span v-if="mc.shuffle" class="ui-chip"><ShuffleIcon /> Перемешиваются</span>
      </div>
    </div>

    <!-- ── Соответствие ── -->
    <div v-else-if="question.type === 'matching' && mt" class="qp__body">
      <div class="qp__matching">
        <div v-for="leftItem in mt.left" :key="leftItem.id" class="qp__match-row">
          <span class="qp__match-cell">{{ leftItem.text }}</span>
          <ArrowIcon class="qp__match-arrow" />
          <span class="qp__match-cell qp__match-cell--right">
            {{ mt!.right.find(r => r.id === mt!.pairs[leftItem.id])?.text ?? '—' }}
          </span>
        </div>
      </div>
      <div class="qp__chips">
        <span v-if="mt.shuffle_left" class="ui-chip"><ShuffleIcon /> Левые</span>
        <span v-if="mt.shuffle_right" class="ui-chip"><ShuffleIcon /> Правые</span>
      </div>
    </div>

    <!-- ── Ввод ── -->
    <div v-else-if="question.type === 'input' && inp" class="qp__body">
      <ul class="qp__options">
        <li v-for="(ans, i) in inp.answers" :key="i" class="qp__option correct">
          <span class="qp__mark"><CheckIcon /></span>
          <span class="qp__option-body">
            <span class="qp__option-text">{{ ans.value }}</span>
            <span v-if="ans.aliases.length" class="qp__explanation">Синонимы: {{ ans.aliases.join(', ') }}</span>
          </span>
        </li>
      </ul>
      <div class="qp__chips">
        <span v-if="inp.case_sensitive" class="ui-chip">Регистр важен</span>
        <span v-if="inp.trim" class="ui-chip">Без пробелов по краям</span>
        <span v-if="inp.normalize_space" class="ui-chip">Нормализация пробелов</span>
        <span v-if="inp.numeric" class="ui-chip ui-chip--teal">Число · ±{{ inp.tolerance }}</span>
      </div>
    </div>

  </div>
</template>

<style scoped lang="scss">
.qp {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 12px;
  border-radius: var(--r-sm);
  background: rgba(255, 255, 255, 0.55);
  box-shadow: inset 0 0 0 1.5px var(--c-teal-tint-border);
  animation: qp-in 0.2s ease;

  @keyframes qp-in {
    from { opacity: 0; transform: translateY(6px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  &__header { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  &__meta { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; min-width: 0; }

  &__index {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    flex-shrink: 0;
    border-radius: 50%;
    background: var(--grad-primary);
    color: #FFFFFF;
    font-size: 13px;
    font-weight: 800;
  }

  &__actions { display: flex; align-items: center; gap: 2px; flex-shrink: 0; }

  &__btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border: none;
    border-radius: 50%;
    background: transparent;
    color: var(--c-ink-2);
    font-size: 19px;
    cursor: pointer;
    transition: background 0.15s, color 0.15s;

    &:hover { background: rgba(35, 73, 112, 0.08); color: var(--c-navy-900); }
    &--danger:hover { background: var(--c-danger-tint); color: var(--c-danger); }
  }

  &__text { margin: 0; font-size: 16px; font-weight: 700; line-height: 1.5; color: var(--c-ink); }

  &__image-wrap { max-width: 400px; overflow: hidden; border-radius: var(--r-sm); box-shadow: var(--shadow-card); }
  &__image { display: block; width: 100%; max-height: 240px; object-fit: cover; }

  // ── Модерация ──
  &__moderation {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 12px 14px;
    border-radius: var(--r-sm);
    background: var(--c-warning-tint);

    &--rejected { background: var(--c-danger-tint); }
  }

  &__mod-badge { display: flex; align-items: center; gap: 8px; }
  &__mod-icon { font-size: 18px; color: var(--c-warning-text); flex-shrink: 0; }
  &__moderation--rejected &__mod-icon { color: var(--c-danger); }
  &__mod-title { font-size: 14px; font-weight: 700; color: var(--c-ink); }

  &__mod-diff { display: flex; flex-direction: column; gap: 6px; }
  &__mod-label { margin: 0; font-size: 12px; font-weight: 700; color: var(--c-muted); }
  &__mod-text {
    margin: 0;
    padding: 8px 12px;
    border-radius: var(--r-xs);
    background: rgba(255, 255, 255, 0.75);
    font-size: 14px;
    color: var(--c-navy-900);
  }
  &__mod-reason { margin: 0; font-size: 13px; font-weight: 600; color: var(--c-danger); }
  &__mod-comment { margin: 0; font-size: 13px; color: var(--c-ink-2); }

  &__mod-options { display: flex; flex-direction: column; gap: 4px; margin: 0; padding: 0; list-style: none; }
  &__mod-option {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 12px;
    border-radius: var(--r-xs);
    background: rgba(255, 255, 255, 0.75);
    font-size: 13px;
    color: var(--c-ink);

    &.correct { box-shadow: inset 0 0 0 1.5px var(--c-correct); font-weight: 600; }
  }
  &__mod-check { font-size: 16px; color: var(--c-correct); flex-shrink: 0; }

  // ── Варианты ──
  &__body { display: flex; flex-direction: column; gap: 10px; }

  &__options { display: flex; flex-direction: column; gap: 6px; margin: 0; padding: 0; list-style: none; }

  &__option {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 8px 12px 8px 8px;
    border-radius: var(--r-sm);
    background: rgba(255, 255, 255, 0.8);
    box-shadow: inset 0 0 0 1px var(--c-line);

    &.correct { background: rgba(225, 241, 241, 0.92); box-shadow: inset 0 0 0 2px var(--c-correct); }
  }

  &__mark {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    flex-shrink: 0;
    border-radius: 50%;
    background: rgba(35, 73, 112, 0.08);
    color: var(--c-navy-900);
    font-size: 12px;
    font-weight: 800;

    &--box { border-radius: 9px; }
    .correct & { background: var(--c-correct); color: #FFFFFF; font-size: 16px; }
  }

  &__option-body { display: flex; flex-direction: column; gap: 2px; flex: 1; min-width: 0; padding-top: 4px; }
  &__option-text { font-size: 14px; line-height: 1.4; color: var(--c-ink); }
  &__explanation { font-size: 12px; line-height: 1.4; color: var(--c-muted); }

  &__chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;

    &:empty { display: none; }
    :deep(svg), svg { font-size: 14px; }
  }

  // ── Соответствие ──
  &__matching { display: flex; flex-direction: column; gap: 6px; }

  &__match-row {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 8px;

    &--sm .qp__match-cell { padding: 6px 10px; font-size: 13px; }
  }

  &__match-cell {
    min-width: 0;
    padding: 8px 12px;
    border-radius: var(--r-xs);
    background: rgba(255, 255, 255, 0.85);
    box-shadow: inset 0 0 0 1px var(--c-line);
    font-size: 14px;
    color: var(--c-ink);
    overflow-wrap: anywhere;

    &--right { background: rgba(225, 241, 241, 0.92); box-shadow: inset 0 0 0 1px var(--c-teal-tint-border); color: var(--c-teal-600); font-weight: 600; }
  }

  &__match-arrow { font-size: 18px; color: var(--c-teal-600); }
}
</style>
