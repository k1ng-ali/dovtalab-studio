export interface QuizStats {
    quiz_id: number
    quiz_title: string
    total_attempts: number
    unique_users: number
    avg_score?: number | null
    avg_duration_sec?: number | null
}

export interface CreatorSummary {
    total_published_quizzes: number
    total_attempts: number
    total_unique_users: number
    avg_score?: number | null
    quizzes: QuizStats[]
}

export interface WeakQuestion {
    question_id: number
    question_text: string
    total_attempts: number
    error_count: number
    error_rate: number
}
