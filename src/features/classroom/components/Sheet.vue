<script setup lang="ts">
// Bottom-sheet на мобильном / модалка на десктопе (как QuestionEditorModal)
defineProps<{
  show: boolean
  title: string
  wide?: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()
</script>

<template>
  <Teleport to="body">
    <Transition name="sheet-backdrop">
      <div v-if="show" class="sheet__overlay" @click.self="emit('close')">
        <Transition name="sheet-panel" appear>
          <div v-if="show" class="sheet__panel" :class="{ 'sheet__panel--wide': wide }" role="dialog" aria-modal="true">
            <div class="sheet__handle" aria-hidden="true" />
            <div class="sheet__head">
              <h3 class="sheet__title">{{ title }}</h3>
              <button class="sheet__close" type="button" aria-label="Закрыть" @click="emit('close')">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M1 1L13 13M13 1L1 13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                </svg>
              </button>
            </div>
            <div class="sheet__body">
              <slot />
            </div>
            <div v-if="$slots.footer" class="sheet__footer">
              <slot name="footer" />
            </div>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped lang="scss">
@use "@/shared/styles/tokens" as *;

.sheet__overlay {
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

.sheet__panel {
  position: relative;
  width: 100%;
  display: flex;
  flex-direction: column;
  background: rgba(250, 252, 253, 0.96);
  -webkit-backdrop-filter: var(--glass-blur);
  backdrop-filter: var(--glass-blur);
  border: var(--glass-border);
  box-shadow: var(--shadow-pop);
  max-height: 90dvh;
  border-radius: var(--r-xl);
  padding-top: 12px;

  @media (min-width: 641px) {
    max-width: 520px;
    max-height: 88vh;
    border-radius: var(--r-xl);
    padding-top: 18px;
  }

  &--wide {
    @media (min-width: 641px) { max-width: 760px; }
  }
}

.sheet__handle {
  width: 36px;
  height: 4px;
  border-radius: 2px;
  background: rgba(23, 46, 74, 0.18);
  margin: 0 auto 10px;

  @media (min-width: 641px) { display: none; }
}

.sheet__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 20px 12px;
}

.sheet__title {
  margin: 0;
  font-size: 19px;
  font-weight: 800;
  color: var(--c-navy-900);
}

.sheet__close {
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  border-radius: 50%;
  border: none;
  background: rgba(35, 73, 112, 0.08);
  color: var(--c-navy-900);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.15s;

  &:hover { background: rgba(35, 73, 112, 0.14); }
}

.sheet__body {
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 4px 20px 20px;
  flex: 1;
}

.sheet__footer {
  display: flex;
  gap: 10px;
  padding: 12px 20px 16px;
  border-top: 1px solid $border;
}

// ── Transitions ──────────────────────────────────────────────────────────────
.sheet-backdrop-enter-active, .sheet-backdrop-leave-active { transition: opacity 0.2s ease; }
.sheet-backdrop-enter-from, .sheet-backdrop-leave-to { opacity: 0; }

.sheet-panel-enter-active, .sheet-panel-leave-active { transition: transform 0.25s ease, opacity 0.25s ease; }
.sheet-panel-enter-from, .sheet-panel-leave-to { transform: translateY(40px); opacity: 0; }
</style>
