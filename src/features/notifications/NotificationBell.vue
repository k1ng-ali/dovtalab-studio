<script setup lang="ts">
import BellIcon from '@iconify-vue/solar/bell-linear'
import OkIcon from '@iconify-vue/solar/check-circle-linear'
import BadIcon from '@iconify-vue/solar/close-circle-linear'
import InfoIcon from '@iconify-vue/solar/info-circle-linear'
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
      <BellIcon />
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
            <span class="notif__icon" :class="{ 'notif__icon--ok': item.type === 'moderation_approved', 'notif__icon--bad': item.type === 'moderation_rejected' }">
              <OkIcon v-if="item.type === 'moderation_approved'" />
              <BadIcon v-else-if="item.type === 'moderation_rejected'" />
              <InfoIcon v-else />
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
  width: 46px;
  height: 46px;
  border-radius: 50%;
  border: var(--glass-border-bar);
  background: rgba(255, 255, 255, 0.7);
  -webkit-backdrop-filter: var(--glass-blur);
  backdrop-filter: var(--glass-blur);
  box-shadow: var(--shadow-bar);
  color: var(--c-navy-900);
  font-size: 22px;
  cursor: pointer;
  transition: transform 0.15s ease, background 0.15s ease;

  &:active { transform: scale(0.94); }
  &:hover, &.active { background: #FFFFFF; }
}

.bell-badge {
  position: absolute;
  top: -2px;
  right: -2px;
  min-width: 18px;
  height: 18px;
  padding: 0 4px;
  box-sizing: border-box;
  border-radius: var(--r-pill);
  background: var(--c-wrong);
  color: #FFFFFF;
  font-size: 10px;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2px solid #FFFFFF;
}

// ── Dropdown ──
.dropdown {
  position: absolute;
  top: calc(100% + 10px);
  right: 0;
  width: min(360px, calc(100vw - 28px));
  max-height: 460px;
  background: rgba(250, 252, 253, 0.96);
  -webkit-backdrop-filter: var(--glass-blur);
  backdrop-filter: var(--glass-blur);
  border: var(--glass-border);
  border-radius: var(--r-lg);
  box-shadow: var(--shadow-pop);
  z-index: 100;
  display: flex;
  flex-direction: column;
  overflow: hidden;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16px 18px 12px;
    border-bottom: 1px solid var(--c-line);
  }

  &__title {
    font-size: 16px;
    font-weight: 800;
    color: var(--c-navy-900);
  }

  &__mark-all {
    background: none;
    border: none;
    font-size: 13px;
    color: var(--c-teal-600);
    font-weight: 700;
    cursor: pointer;
    font-family: inherit;

    &:hover { text-decoration: underline; }
  }

  &__list {
    overflow-y: auto;
    max-height: 380px;
  }

  &__empty {
    padding: 40px 16px;
    text-align: center;
    color: var(--c-muted);
    font-size: 13px;
  }
}

// ── Notification item ──
.notif {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 18px;
  cursor: pointer;
  transition: background 0.15s;
  border-bottom: 1px solid var(--c-line);

  &:hover { background: rgba(23, 46, 74, 0.03); }
  &:last-child { border-bottom: none; }

  &--unread { background: rgba(231, 245, 246, 0.6); }

  &__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    flex-shrink: 0;
    border-radius: 11px;
    background: var(--c-teal-tint);
    color: var(--c-teal-600);
    font-size: 18px;

    &--ok { background: var(--c-success-tint); color: var(--c-success); }
    &--bad { background: var(--c-danger-tint); color: var(--c-danger); }
  }

  &__body {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  &__title {
    font-size: 14px;
    font-weight: 700;
    color: var(--c-navy-900);
    margin: 0;
    line-height: 1.3;
  }

  &__message {
    font-size: 12px;
    color: var(--c-muted);
    margin: 0;
    line-height: 1.4;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  &__time {
    font-size: 11px;
    color: var(--c-muted-2);
  }

  &__dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--c-teal-600);
    flex-shrink: 0;
    margin-top: 6px;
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
