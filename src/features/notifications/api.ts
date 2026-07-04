import { http } from "@/shared/api/http"
import type { NotificationList, NotificationItem } from "./types"

export const getNotifications = (skip = 0, limit = 50, unread_only = false) =>
    http.get<NotificationList>('/notifications/', { params: { skip, limit, unread_only } })

export const getUnreadCount = () =>
    http.get<number>('/notifications/unread-count')

export const markRead = (id: number) =>
    http.post(`/notifications/${id}/read`)

export const markAllRead = () =>
    http.post<{ read_count: number }>('/notifications/read-all')
