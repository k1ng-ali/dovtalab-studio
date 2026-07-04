import { defineStore } from "pinia"
import * as api from "./api"
import type { CreatorSummary, WeakQuestion } from "./types"

export const useAnalytics = defineStore("analytics", {
    state: () => ({
        summary: null as CreatorSummary | null,
        weakQuestions: {} as Record<number, WeakQuestion[]>, // quiz_id → weak questions
        loading: false,
        weakLoading: {} as Record<number, boolean>,
    }),

    actions: {
        async fetchSummary() {
            this.loading = true
            try {
                const { data } = await api.getCreatorSummary()
                this.summary = data
            } finally {
                this.loading = false
            }
        },

        async fetchWeakQuestions(quiz_id: number) {
            this.weakLoading[quiz_id] = true
            try {
                const { data } = await api.getWeakQuestions(quiz_id)
                this.weakQuestions[quiz_id] = data
            } finally {
                this.weakLoading[quiz_id] = false
            }
        },
    },
})
