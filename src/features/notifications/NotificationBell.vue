<script setup lang="ts">
import { ref, onMounted, onUnmounted } from "vue"
import { onClickOutside } from "@vueuse/core"
import { useNotifications } from "./store"
import { storeToRefs } from "pinia"
import { useRouter } from "vue-router"
import type { NotificationItem } from "./types"

const store = useNotifications()
const { items, unreadCount, hasUnread } = storeToRefs(store)
const router = useRouter()

const showDropdown = ref(false)
const wrapRef = ref<HTMLElement | null>(null)
let pollInterval: number | null = null

onClickOutside(wrapRef, () => { showDropdown.value = false })

onMounted(async () => {
  await store.fetchNotifications()
  // Polling каждые 30 секунд (будет заменён на WebSocket)
  pollInterval = window.setInterval(() => store.poll(), 30_000)
})

onUnmounted(() => {
  if (pollInterval) clearInterval(pollInterval)
})

function toggle() {
  showDropdown.value = !showDropdown.value
  if (showDropdown.value && !store.loaded) {
    store.fetchNotifications()
  }
}

function close() {
  showDropdown.value = false
}

async function onMarkAllRead() {
  await store.markAllRead()
}

async function onClickNotification(item: NotificationItem) {
  if (!item.is_read) {
    await store.markRead(item.id)
  }
  // Навигация по payload
  if (item.payload?.quiz_id) {
    router.push({ name: 'quiz-info', params: { quiz_id: item.payload.quiz_id as number } })
    close()
  }
}

function formatTime(iso: string) {
  const d = new Date(iso)
  const now = new Date()
  const diff = now.getTime() - d.getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'только что'
  if (mins < 60) return `${mins} мин назад`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}ч назад`
  return d.toLocaleDateString('ru-RU', { day: '2-digit', month: 'short' })
}
</script>

<template>
  <div class="bell-wrap" ref="wrapRef">
    <!-- Bell button -->
    <button class="bell-btn" @click="toggle" :class="{ active: showDropdown }">
      <span class="bell-icon">🔔</span>
      <span v-if="hasUnread" class="bell-badge">{{ unreadCount > 9 ? '9+' : unreadCount }}</span>
    </button>

    <!-- Dropdown -->
    <Transition name="dropdown">
      <div v-if="showDropdown" class="dropdown">
        <div class="dropdown__header">
          <span class="dropdown__title">Уведомления</span>
          <button v-if="hasUnread" class="dropdown__mark-all" @click="onMarkAllRead">
            Прочитать все
          </button>
        </div>

        <div class="dropdown__list" v-if="items.length > 0">
          <div
            v-for="item in items"
            :key="item.id"
            class="notif"
            :class="{ 'notif--unread': !item.is_read }"
            @click="onClickNotification(item)"
          >
            <span class="notif__icon">
              {{ item.type === 'moderation_approved' ? '✅' : item.type === 'moderation_rejected' ? '❌' : '📢' }}
            </span>
            <div class="notif__body">
              <p class="notif__title">{{ item.title }}</p>
              <p v-if="item.message" class="notif__message">{{ item.message }}</p>
              <span class="notif__time">{{ formatTime(item.created_at) }}</span>
            </div>
            <span v-if="!item.is_read" class="notif__dot" />
          </div>
        </div>

        <div v-else class="dropdown__empty">
          Нет уведомлений
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped lang="scss">
.bell-wrap {
  position: relative;
}

.bell-btn {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  border: 1.5px solid rgba(0, 0, 0, 0.08);
  background: #fff;
  cursor: pointer;
  transition: all 0.15s;

  &:hover, &.active {
    background: rgba(78, 190, 194, 0.08);
    border-color: rgba(78, 190, 194, 0.3);
  }
}

.bell-icon {
  font-size: 18px;
}

.bell-badge {
  position: absolute;
  top: -2px;
  right: -2px;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 10px;
  background: #ef4444;
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2px solid #fff;
}

// ── Dropdown ──
.dropdown {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  width: 340px;
  max-height: 440px;
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.15);
  border: 1px solid rgba(0, 0, 0, 0.06);
  z-index: 100;
  display: flex;
  flex-direction: column;
  overflow: hidden;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 14px 16px 10px;
    border-bottom: 1px solid rgba(0, 0, 0, 0.05);
  }

  &__title {
    font-size: 15px;
    font-weight: 700;
    color: #222;
  }

  &__mark-all {
    background: none;
    border: none;
    font-size: 12px;
    color: #4EBEC2;
    font-weight: 600;
    cursor: pointer;
    font-family: inherit;

    &:hover { text-decoration: underline; }
  }

  &__list {
    overflow-y: auto;
    max-height: 360px;
  }

  &__empty {
    padding: 40px 16px;
    text-align: center;
    color: #9CA3AF;
    font-size: 13px;
  }
}

// ── Notification item ──
.notif {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 16px;
  cursor: pointer;
  transition: background 0.15s;
  border-bottom: 1px solid rgba(0, 0, 0, 0.03);

  &:hover { background: rgba(78, 190, 194, 0.04); }
  &:last-child { border-bottom: none; }

  &--unread {
    background: rgba(78, 190, 194, 0.03);
  }

  &__icon {
    font-size: 18px;
    flex-shrink: 0;
    margin-top: 1px;
  }

  &__body {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  &__title {
    font-size: 13px;
    font-weight: 600;
    color: #222;
    margin: 0;
    line-height: 1.3;
  }

  &__message {
    font-size: 12px;
    color: #6B7280;
    margin: 0;
    line-height: 1.4;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  &__time {
    font-size: 11px;
    color: #9CA3AF;
  }

  &__dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #4EBEC2;
    flex-shrink: 0;
    margin-top: 4px;
  }
}

// ── Transition ──
.dropdown-enter-active, .dropdown-leave-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
}
.dropdown-enter-from, .dropdown-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
