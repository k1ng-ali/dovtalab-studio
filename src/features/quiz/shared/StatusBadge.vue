<script setup lang="ts">
import type { ContentStatus } from "@/features/quiz/types"

defineProps<{
  status?: ContentStatus
}>()

const statusConfig: Record<ContentStatus, { label: string; icon: string }> = {
  draft:      { label: "Черновик",     icon: "📝" },
  moderating: { label: "На модерации", icon: "⏳" },
  published:  { label: "Опубликован",  icon: "✅" },
  archived:   { label: "В архиве",     icon: "📦" },
}
</script>

<template>
  <span v-if="status" class="status-badge" :class="`status-badge--${status}`">
    <span class="status-badge__icon">{{ statusConfig[status].icon }}</span>
    <span class="status-badge__label">{{ statusConfig[status].label }}</span>
  </span>
</template>

<style scoped lang="scss">
.status-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 10px;
  border-radius: 20px;
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;

  &__icon {
    font-size: 12px;
  }

  &--draft {
    background: rgba(107, 114, 128, 0.1);
    color: var(--c-muted);
    border: 1px solid rgba(107, 114, 128, 0.25);
  }

  &--moderating {
    background: rgba(245, 158, 11, 0.1);
    color: #92400E;
    border: 1px solid rgba(245, 158, 11, 0.3);
  }

  &--published {
    background: rgba(16, 185, 129, 0.1);
    color: #065F46;
    border: 1px solid rgba(16, 185, 129, 0.3);
  }

  &--archived {
    background: rgba(107, 114, 128, 0.08);
    color: var(--c-muted-2);
    border: 1px solid rgba(107, 114, 128, 0.2);
  }
}
</style>
