export interface NotificationItem {
    id: number
    type: string  // moderation_approved, moderation_rejected, system, etc.
    title: string
    message?: string | null
    payload?: Record<string, unknown> | null
    is_read: boolean
    channel: string
    created_at: string
}

export interface NotificationList {
    items: NotificationItem[]
    unread_count: number
}
