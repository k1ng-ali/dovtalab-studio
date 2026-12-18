import type { QuizLanguage } from "@/features/quiz/languages.ts"

// ─── Statuses ─────────────────────────────────────────────────────────────────

export type ContentStatus = "draft" | "moderating" | "published" | "archived"

export type ModerationStatus = "pending" | "approved" | "rejected"

// ─── Moderation ──────────────────────────────────────────────────────────────

export interface QuizModerationOut {
    id: number
    quiz_id: number
    moderator_id?: number | null
    status: ModerationStatus
    reason?: string | null
    comment?: string | null
    created_at: string
}

export interface ContextModerationOut {
    id: number
    context_id: number
    moderator_id?: number | null
    status: ModerationStatus
    reason?: string | null
    comment?: string | null
    created_at: string
}

export type QuestionModerationAction = "create" | "update" | "delete"

export interface QuestionModerationOut {
    id: number
    question_id: number
    moderator_id?: number | null
    status: ModerationStatus
    action: QuestionModerationAction
    reason?: string | null
    comment?: string | null
    proposed_text?: string | null
    proposed_payload?: Record<string, unknown> | null
    created_at: string
}

// ─── Quiz ────────────────────────────────────────────────────────────────────

export interface QuizOut {
    title: string
    description: string
    time_limit: number
    language?: QuizLanguage | null
}

export interface QuizUpdateOut extends QuizOut {
    id: number
}

export interface ContextIn {
    id: number
    title: string
    text: string
    rule?: string
    order: number
    status?: ContentStatus
    detail?: {
        questions: number
    }
}

// ─── Context request types ────────────────────────────────────────────────────

export interface ContextCreateOut {
    quiz_id: number
    title: string
    text: string
    rule?: string
    order: number
}

export interface ContextUpdateOut {
    id: number
    title?: string
    text?: string
    rule?: string
}

// ─── Quiz response ────────────────────────────────────────────────────────────

export interface QuizIn {
    id: number
    hash_code: string
    title: string
    description: string
    time_limit: number
    language?: QuizLanguage | null
    status?: ContentStatus
    contexts?: ContextIn[]
    created_at: string
    details?: {
        type: QuestionType
        total: number
        completed: number
    }
}

// ─── Question payload types ───────────────────────────────────────────────────

export interface QuestionOption {
    id: number
    text: string
    explanation?: string
    image_url?: string
}

export interface MatchItem {
    id: number
    text: string
}

export interface InputAnswer {
    value: string
    aliases: string[]
}

export interface SingleChoicePayload {
    options: QuestionOption[]
    correct: number
    shuffle: boolean
}

export interface MultipleChoicePayload {
    options: QuestionOption[]
    correct: number[]
    min_choices: number
    max_choices: number
    shuffle: boolean
    partial_scoring: boolean
}

export interface MatchingPayload {
    left: MatchItem[]
    right: MatchItem[]
    /** key = left.id, value = right.id */
    pairs: Record<string, number>
    shuffle_left: boolean
    shuffle_right: boolean
}

export interface InputPayload {
    answers: InputAnswer[]
    case_sensitive: boolean
    trim: boolean
    normalize_space: boolean
    numeric: boolean
    tolerance: number
}

export type QuestionType = "single_choice" | "multiple_choice" | "matching" | "input"

export interface QuestionPayload {
    single_choice?: SingleChoicePayload
    multiple_choice?: MultipleChoicePayload
    matching?: MatchingPayload
    input?: InputPayload
}

// ─── Question Out (request) ───────────────────────────────────────────────────

export interface QuestionOut {
    id?: number
    text: string
    type: QuestionType
    context_id?: number | null
    image_key?: string | null
    payload: QuestionPayload
    order: number
    quiz_id: number
}

// ─── Question In (response) ───────────────────────────────────────────────────

export interface QuestionIn {
    id: number
    text: string
    type: QuestionType
    context_id?: number | null
    image_url?: string
    payload: QuestionPayload
    order: number
    status?: ContentStatus
    has_pending_moderation?: boolean
}

// ─── Stats (creator) ─────────────────────────────────────────────────────────

export interface QuizStats {
    quiz_id: number
    quiz_title: string
    total_attempts: number
    unique_users: number
    avg_score?: number | null
    avg_duration_sec?: number | null
}

export interface WeakQuestion {
    question_id: number
    question_text: string
    total_attempts: number
    error_count: number
    error_rate: number
}
