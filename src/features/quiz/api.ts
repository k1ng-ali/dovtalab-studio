import type {QuestionIn, QuestionOut, QuizIn, QuizOut, QuizUpdateOut} from "@/features/quiz/types.ts";
import {http} from "@/shared/api/http.ts";
import type { ContextIn, ContextCreateOut, ContextUpdateOut } from "@/features/quiz/types"

// ─── Quiz CRUD ───────────────────────────────────────────────────────────────

export const myQuizzes = () => http.get<QuizIn[]>('/studio/quizzes/my')

export const getQuiz = (quiz_id: number) => http.get<QuizIn>(`/studio/quizzes/${quiz_id}`)

export const createQuiz = (quiz: QuizOut) => http.post<QuizIn>('/studio/quizzes/', quiz)

export const updateQuiz = (quiz: QuizUpdateOut) => http.patch(`/studio/quizzes/${quiz.id}`, quiz)

export const deleteQuiz = (quiz_id: number) => http.delete(`/studio/quizzes/${quiz_id}`)

// ─── Questions CRUD ──────────────────────────────────────────────────────────

export const getQuestions = (quiz_id: number) =>
    http.get<QuestionIn[]>(`/studio/quizzes/${quiz_id}/questions`);

export const createQuestion = (data: QuestionOut) =>
    http.post<QuestionIn>(`/studio/questions/`, data);

export const updateQuestion = (question_id: number, data: Partial<QuestionOut>) =>
    http.patch<QuestionIn>(`/studio/questions/${question_id}`, data);

export const deleteQuestion = (question_id: number) =>
    http.delete(`/studio/questions/${question_id}`);

export const uploadImage = (formData: FormData, question_id: number) =>
    http.post<QuestionIn>(`/studio/questions/upload-image/${question_id}`, formData)

// ─── Contexts CRUD ───────────────────────────────────────────────────────────

export const getContexts = (quiz_id: number) =>
    http.get<ContextIn[]>(`/studio/quizzes/${quiz_id}/contexts`)

export const createContext = (context: ContextCreateOut) =>
    http.post<ContextIn>(`/studio/quizzes/${context.quiz_id}/contexts`, context)

export const updateContext = (context: ContextUpdateOut) =>
    http.patch<ContextIn>(`/studio/contexts/${context.id}`, context)

export const deleteContext = (id: number) =>
    http.delete(`/studio/contexts/${id}`)

// ─── Moderation ──────────────────────────────────────────────────────────────

export const submitQuizForModeration = (quiz_id: number) =>
    http.post(`/studio/quizzes/${quiz_id}/submit-for-moderation`)

export const getQuizModerationStatus = (quiz_id: number) =>
    http.get(`/studio/quizzes/${quiz_id}/moderation-status`)

export const submitContextForModeration = (context_id: number) =>
    http.post(`/studio/contexts/${context_id}/submit-for-moderation`)

export const getContextModerationStatus = (context_id: number) =>
    http.get(`/studio/contexts/${context_id}/moderation-status`)

export const submitQuestionForModeration = (question_id: number) =>
    http.post(`/studio/questions/${question_id}/submit-for-moderation`)

export const getQuestionModerationStatus = (question_id: number) =>
    http.get(`/studio/questions/${question_id}/moderation-status`)

// ─── Stats ───────────────────────────────────────────────────────────────────

export const getQuizStats = (quiz_id: number) =>
    http.get(`/studio/quizzes/${quiz_id}/stats`)

export const getWeakQuestions = (quiz_id: number, limit = 10) =>
    http.get(`/studio/quizzes/${quiz_id}/weak-questions?limit=${limit}`)


// ─── QST Import ──────────────────────────────────────────────────────────────

export interface ParsedOption {
    id: number
    text: string
    is_correct: boolean
}

export interface ParsedQuestion {
    index: number
    text: string
    type: 'single_choice' | 'multiple_choice'
    options: ParsedOption[]
    error: string | null
}

export interface QstParseResult {
    questions: ParsedQuestion[]
    total: number
    valid: number
    errors: number
}

export interface ImportQstRequest {
    quiz_id: number
    questions: {
        text: string
        type: string
        options: { id: number; text: string; is_correct: boolean }[]
    }[]
}

export interface ImportQstResponse {
    imported: number
    status: string
}

export const parseQstText = (text: string) => {
    const formData = new FormData()
    formData.append('text', text)
    return http.post<QstParseResult>('/studio/questions/parse-qst', formData)
}

export const parseQstFile = (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return http.post<QstParseResult>('/studio/questions/parse-qst', formData)
}

export const importQst = (data: ImportQstRequest) =>
    http.post<ImportQstResponse>('/studio/questions/import-qst', data)
