<script setup lang="ts">
import type { ContentStatus } from "@/features/quiz/types"

defineProps<{
  status?: ContentStatus
}>()

const statusLabel: Record<ContentStatus, string> = {
  draft:      "Черновик",
  moderating: "На модерации",
  published:  "Опубликован",
  archived:   "В архиве",
}
</script>

<template>
  <span v-if="status" class="status-badge" :class="`status-badge--${status}`">
    <i class="status-badge__dot" />{{ statusLabel[status] }}
  </span>
</template>

<style scoped lang="scss">
.status-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: var(--r-pill);
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;

  &__dot { width: 7px; height: 7px; border-radius: 50%; background: currentColor; }

  &--draft      { background: rgba(35, 73, 112, 0.08); color: var(--c-ink-2); }
  &--moderating { background: var(--c-warning-tint); color: var(--c-warning-text); }
  &--published  { background: var(--c-success-tint); color: var(--c-success); }
  &--archived   { background: rgba(35, 73, 112, 0.05); color: var(--c-muted-2); }
}
</style>
