import { http } from "@/shared/api/http"
import type { CreatorSummary, QuizStats, WeakQuestion } from "./types"

export const getCreatorSummary = () =>
    http.get<CreatorSummary>('/studio/stats/summary')

export const getQuizStats = (quiz_id: number) =>
    http.get<QuizStats>(`/studio/quizzes/${quiz_id}/stats`)

export const getWeakQuestions = (quiz_id: number, limit = 10) =>
    http.get<WeakQuestion[]>(`/studio/quizzes/${quiz_id}/weak-questions`, { params: { limit } })
