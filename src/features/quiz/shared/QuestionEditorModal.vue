<script setup lang="ts">
// Лист редактора вопроса: снизу на телефоне, диалог по центру на десктопе.
import { computed, onMounted, onUnmounted, watch } from "vue"
import type { QuestionIn } from "@/features/quiz/types.ts"
import CloseIcon from "@iconify-vue/solar/close-circle-linear"
import QuestionEditor from "./QuestionEditor.vue"

const props = defineProps<{
  show: boolean
  quiz_id: number
  order?: number
  context_id?: number | null
  question?: QuestionIn
  localOnly?: boolean
}>()

const emit = defineEmits<{
  saved: [question: QuestionIn]
  cancelled: []
}>()

// Ключ для ремаунта редактора при смене режима
const editorKey = computed(() =>
    props.question ? `edit-${props.question.id}` : `new-ctx-${props.context_id ?? "free"}`
)

const title = computed(() => props.question ? "Редактировать вопрос" : "Новый вопрос")

// Блокируем прокрутку body когда модалка открыта
watch(() => props.show, (open) => {
  document.body.style.overflow = open ? "hidden" : ""
})

function onKeydown(e: KeyboardEvent) {
  if (e.key === "Escape" && props.show) emit("cancelled")
}

onMounted(() => document.addEventListener("keydown", onKeydown))
onUnmounted(() => {
  document.removeEventListener("keydown", onKeydown)
  document.body.style.overflow = ""
})
</script>

<template>
  <Teleport to="body">
    <Transition name="qem-backdrop">
      <div v-if="show" class="qem__overlay" @click.self="emit('cancelled')">
        <Transition name="qem-panel" appear>
          <div v-if="show" class="qem__panel" role="dialog" aria-modal="true" :aria-label="title">
            <div class="qem__handle" aria-hidden="true" />
            <div class="qem__head">
              <h3 class="qem__title">{{ title }}</h3>
              <button class="ui-icon-btn qem__close" type="button" aria-label="Закрыть" @click="emit('cancelled')">
                <CloseIcon />
              </button>
            </div>

            <div class="qem__body">
              <QuestionEditor
                  :key="editorKey"
                  :quiz_id="quiz_id"
                  :order="order"
                  :context_id="context_id"
                  :question="question"
                  :local-only="localOnly"
                  @saved="emit('saved', $event)"
                  @cancelled="emit('cancelled')"
              />
            </div>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped lang="scss">
.qem__overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding: 0 8px calc(var(--sab) + 8px);
  box-sizing: border-box;
  background: rgba(15, 27, 45, 0.38);
  -webkit-backdrop-filter: blur(6px);
  backdrop-filter: blur(6px);

  @media (min-width: 641px) { align-items: center; padding: 24px; }
}

.qem__panel {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  max-height: 92dvh;
  padding-top: 8px;
  border-radius: var(--r-xl);
  background: rgba(250, 252, 253, 0.96);
  -webkit-backdrop-filter: var(--glass-blur);
  backdrop-filter: var(--glass-blur);
  border: var(--glass-border);
  box-shadow: var(--shadow-pop);
  overflow: hidden;

  @media (min-width: 641px) {
    max-width: 640px;
    max-height: 88vh;
    padding-top: 18px;
  }
}

.qem__handle {
  flex-shrink: 0;
  width: 40px;
  height: 4px;
  margin: 2px auto 10px;
  border-radius: 2px;
  background: rgba(23, 46, 74, 0.18);

  @media (min-width: 641px) { display: none; }
}

.qem__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 20px 12px;
}

.qem__title { margin: 0; font-size: 19px; font-weight: 800; color: var(--c-navy-900); }
.qem__close { width: 36px; height: 36px; font-size: 20px; }

.qem__body {
  flex: 1;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 4px 20px 16px;
  -webkit-overflow-scrolling: touch;

  &::-webkit-scrollbar { width: 4px; }
  &::-webkit-scrollbar-thumb { background: var(--c-line-2); border-radius: 2px; }
}

// ── Transitions ──────────────────────────────────────────────────────────────
.qem-backdrop-enter-active, .qem-backdrop-leave-active { transition: opacity 0.25s ease; }
.qem-backdrop-enter-from, .qem-backdrop-leave-to { opacity: 0; }

.qem-panel-enter-active { transition: transform 0.32s cubic-bezier(0.32, 0.72, 0, 1), opacity 0.2s ease; }
.qem-panel-leave-active { transition: transform 0.22s ease, opacity 0.18s ease; }
.qem-panel-enter-from, .qem-panel-leave-to { transform: translateY(48px); opacity: 0; }
</style>
