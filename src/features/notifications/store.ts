import { defineStore } from "pinia"
import * as api from "./api"
import type { NotificationItem } from "./types"

export const useNotifications = defineStore("notifications", {
    state: () => ({
        items: [] as NotificationItem[],
        unreadCount: 0,
        loaded: false,
    }),

    getters: {
        hasUnread: (state) => state.unreadCount > 0,
        unreadItems: (state) => state.items.filter(n => !n.is_read),
    },

    actions: {
        async fetchNotifications(unreadOnly = false) {
            try {
                const { data } = await api.getNotifications(0, 50, unreadOnly)
                this.items = data.items
                this.unreadCount = data.unread_count
                this.loaded = true
            } catch (e) {
                console.error('[Notifications]', e)
            }
        },

        async fetchUnreadCount() {
            try {
                const { data } = await api.getUnreadCount()
                this.unreadCount = data
            } catch (e) {
                console.error('[Notifications]', e)
            }
        },

        async markRead(id: number) {
            await api.markRead(id)
            const item = this.items.find(n => n.id === id)
            if (item && !item.is_read) {
                item.is_read = true
                this.unreadCount = Math.max(0, this.unreadCount - 1)
            }
        },

        async markAllRead() {
            const { data } = await api.markAllRead()
            this.items.forEach(n => { n.is_read = true })
            this.unreadCount = 0
            return data.read_count
        },

        // Polling — вызывается из App.vue с интервалом
        async poll() {
            await this.fetchUnreadCount()
        },
    },
})
