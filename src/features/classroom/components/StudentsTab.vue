<script setup lang="ts">
import { computed, ref } from "vue"
import WaveIcon from "@iconify-vue/solar/user-plus-linear"
import TaskIcon from "@iconify-vue/solar/document-text-linear"
import RemoveIcon from "@iconify-vue/solar/user-minus-linear"
import { formatDate, formatScore, fullName, gradientFor, initials, scoreColor } from "../format"
import type { ClassroomMember } from "../types"

const props = defineProps<{
  members: ClassroomMember[]
  loading: boolean
}>()

const emit = defineEmits<{
  (e: 'invite'): void
  (e: 'assign', userId: number): void
  (e: 'remove', member: ClassroomMember): void
}>()

const query = ref("")
const sort = ref<'name' | 'score' | 'progress'>('name')

const list = computed(() => {
  const q = query.value.trim().toLowerCase()
  const items = props.members.filter(m =>
    !q || fullName(m).toLowerCase().includes(q) || (m.username ?? "").toLowerCase().includes(q)
  )
  return [...items].sort((a, b) => {
    if (sort.value === 'score') return (b.avg_score ?? -1) - (a.avg_score ?? -1)
    if (sort.value === 'progress') return (a.completed_count - a.assigned_count) - (b.completed_count - b.assigned_count)
    return fullName(a).localeCompare(fullName(b), "ru")
  })
})
</script>

<template>
  <div class="tab">
    <template v-if="loading && !members.length">
      <div class="skeleton" v-for="i in 4" :key="i" />
    </template>

    <div v-else-if="!members.length" class="empty">
      <p class="empty__icon"><WaveIcon /></p>
      <p class="empty__title">В классе пока никого</p>
      <p class="empty__text">Отправьте ученикам ссылку-приглашение или код класса.</p>
      <button class="btn btn--primary" type="button" @click="emit('invite')">Пригласить</button>
    </div>

    <template v-else>
      <div class="toolbar">
        <input v-model="query" class="input" placeholder="Поиск ученика" />
        <div class="segmented">
          <button type="button" class="segmented__item" :class="{ active: sort === 'name' }" @click="sort = 'name'">А–Я</button>
          <button type="button" class="segmented__item" :class="{ active: sort === 'score' }" @click="sort = 'score'">Балл</button>
          <button type="button" class="segmented__item" :class="{ active: sort === 'progress' }" @click="sort = 'progress'">Долги</button>
        </div>
      </div>

      <div v-for="m in list" :key="m.user_id" class="student">
        <div class="avatar" :style="{ background: gradientFor(m.user_id) }">
          <img v-if="m.avatar_url" :src="m.avatar_url" alt="" />
          <template v-else>{{ initials(fullName(m)) }}</template>
        </div>
        <div class="student__body">
          <span class="student__name">{{ fullName(m) }}</span>
          <span class="student__meta">
            <template v-if="m.username">@{{ m.username }} · </template>
            в классе с {{ formatDate(m.joined_at) }}
          </span>
        </div>
        <div class="student__stats">
          <span class="student__score" :style="{ color: scoreColor(m.avg_score) }">{{ formatScore(m.avg_score) }}</span>
          <span class="student__done" :class="{ 'student__done--debt': m.completed_count < m.assigned_count }">
            {{ m.completed_count }}/{{ m.assigned_count }}
          </span>
        </div>
        <div class="student__actions">
          <button class="icon-btn" type="button" title="Назначить тест лично" @click="emit('assign', m.user_id)"><TaskIcon /></button>
          <button class="icon-btn icon-btn--danger" type="button" title="Исключить из класса" @click="emit('remove', m)"><RemoveIcon /></button>
        </div>
      </div>
      <p v-if="!list.length" class="hint">Никого не найдено.</p>
    </template>
  </div>
</template>

<style scoped lang="scss">
@use "@/shared/styles/tokens" as *;
@use "./form" as *;

.tab { display: flex; flex-direction: column; gap: 8px; }

.toolbar {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 4px;

  .input { flex: 1 1 200px; }
  .segmented { flex: 0 0 auto; }
}

.student {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  background: var(--glass-bg);
  -webkit-backdrop-filter: var(--glass-blur);
  backdrop-filter: var(--glass-blur);
  border: var(--glass-border);
  border-radius: var(--r-lg);
  box-shadow: var(--shadow-card);

  &__body { display: flex; flex-direction: column; flex: 1; min-width: 0; }
  &__name { font-size: 14px; font-weight: 600; color: $text; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  &__meta { font-size: 11px; color: $muted; }

  &__stats { display: flex; flex-direction: column; align-items: flex-end; }
  &__score { font-size: 14px; font-weight: 800; }
  &__done { font-size: 11px; color: $muted; }
  &__done--debt { color: #b45309; font-weight: 600; }

  &__actions { display: flex; gap: 4px; }
}

.icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  border: none;
  background: transparent;
  cursor: pointer;
  font-size: 18px;
  color: $muted;
  transition: all 0.15s;

  &:hover { background: rgba(35, 73, 112, 0.08); color: var(--c-navy-900); }
  &--danger:hover { color: var(--c-danger); background: var(--c-danger-tint); }
}

.hint { margin: 0; font-size: 13px; color: $muted; text-align: center; }
.empty .btn { flex: none; margin-top: 8px; }

.empty__icon svg { font-size: 40px; }
</style>
