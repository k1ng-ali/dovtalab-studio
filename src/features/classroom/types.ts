// ─── Кабинет преподавателя — зеркало app/schemas/classroom.py ──────────────────

export type AssignmentMode = 'exam' | 'practice'
export type AssignmentAudience = 'all' | 'selected'
export type ShowAnswers = 'immediately' | 'after_finish' | 'after_due' | 'never'
export type AssignmentStatus = 'active' | 'closed'
export type StudentStatus = 'not_started' | 'in_progress' | 'completed' | 'late' | 'missed'

// ── Classroom ─────────────────────────────────────────────────────────────────

export interface Classroom {
    id: number
    owner_id: number
    title: string
    description: string | null
    join_code: string
    join_enabled: boolean
    is_archived: boolean
    created_at: string
    students_count: number
    active_assignments_count: number
}

export interface ClassroomCreate {
    title: string
    description?: string | null
}

export interface ClassroomUpdate {
    title?: string
    description?: string | null
    join_enabled?: boolean
    is_archived?: boolean
}

export interface ClassroomMember {
    user_id: number
    first_name: string | null
    last_name: string | null
    username: string | null
    avatar_url: string | null
    joined_at: string
    completed_count: number
    assigned_count: number
    avg_score: number | null
}

// ── Assignment ────────────────────────────────────────────────────────────────

export interface AssignmentCreate {
    quiz_id: number
    context_id?: number | null
    title?: string | null
    description?: string | null
    mode: AssignmentMode
    question_limit?: number | null
    time_limit_min?: number | null
    max_attempts?: number | null
    starts_at?: string | null
    due_at?: string | null
    allow_late: boolean
    audience: AssignmentAudience
    student_ids: number[]
    show_answers: ShowAnswers
}

export interface AssignmentUpdate {
    title?: string
    description?: string | null
    question_limit?: number | null
    time_limit_min?: number | null
    max_attempts?: number | null
    starts_at?: string | null
    due_at?: string | null
    allow_late?: boolean
    show_answers?: ShowAnswers
    status?: AssignmentStatus
    student_ids?: number[]
}

export type AssignmentKind = "regular" | "remedial"

export interface Assignment {
    id: number
    kind: AssignmentKind
    source_assignment_id: number | null     // из какого задания взяты ошибки
    classroom_id: number
    classroom_title: string | null
    quiz_id: number
    quiz_title: string | null
    context_id: number | null
    context_title: string | null
    title: string
    description: string | null
    mode: AssignmentMode
    question_limit: number | null
    time_limit_min: number | null
    max_attempts: number | null
    starts_at: string | null
    due_at: string | null
    allow_late: boolean
    audience: AssignmentAudience
    show_answers: ShowAnswers
    status: AssignmentStatus
    created_at: string
    total_questions: number
    assigned_count: number
    completed_count: number
    avg_score: number | null
    student_ids: number[]
}

export interface QuizOptionContext {
    id: number
    title: string | null
    questions_count: number
}

export interface QuizOption {
    id: number
    title: string | null
    description: string | null
    status: string | null
    is_own: boolean
    creator_name: string | null
    questions_count: number
    contexts: QuizOptionContext[]
}

// ── Results ───────────────────────────────────────────────────────────────────

export interface StudentResultRow {
    user_id: number
    first_name: string | null
    last_name: string | null
    username: string | null
    avatar_url: string | null
    status: StudentStatus
    attempts_count: number
    best_score: number | null
    correct_count: number | null
    total_count: number | null
    duration_sec: number | null
    started_at: string | null
    finished_at: string | null
    best_attempt_id: number | null
}

export interface ScoreBucket {
    label: string
    min: number
    max: number
    count: number
}

export interface AssignmentSummary {
    assigned: number
    completed: number
    in_progress: number
    not_started: number
    late: number
    missed: number
    completion_rate: number
    avg_score: number | null
    median_score: number | null
    min_score: number | null
    max_score: number | null
    avg_duration_sec: number | null
}

export interface AssignmentResults {
    assignment: Assignment
    summary: AssignmentSummary
    distribution: ScoreBucket[]
    students: StudentResultRow[]
}

export interface QuestionStat {
    question_id: number
    order: number | null
    text: string
    type: string
    answered: number
    correct: number
    correct_rate: number | null
}

export interface MatrixRow {
    user_id: number
    name: string
    score: number | null
    cells: Record<string, boolean | null>
}

export interface AssignmentMatrix {
    questions: QuestionStat[]
    rows: MatrixRow[]
}

// Ответы — тот же union, что в AnswersPayload бэкенда
export type AnswerPayload =
    | { type: 'single_choice'; selected_option_id: number }
    | { type: 'multiple_choice'; selected_option_ids: number[] }
    | { type: 'matching'; pairs: Record<string, number> }
    | { type: 'input'; answer_text: string }

export interface ChoiceOption {
    id: number
    text: string
}

export interface QuestionPayloadOut {
    single_choice?: { options: ChoiceOption[] } | null
    multiple_choice?: { options: ChoiceOption[] } | null
    matching?: { left: ChoiceOption[]; right: ChoiceOption[] } | null
    input?: Record<string, unknown> | null
}

export interface AnswerReviewItem {
    question_id: number
    order: number | null
    text: string
    type: string
    image_url: string | null
    payload: QuestionPayloadOut
    answer: AnswerPayload | null
    is_correct: boolean | null
    correct_answer: AnswerPayload | null
    answered_at: string | null
}

export interface AttemptReview {
    assignment_id: number
    quiz_attempt_id: number
    user_id: number
    student_name: string | null
    score: number | null
    correct_count: number | null
    total_count: number | null
    total_questions: number
    duration_sec: number | null
    started_at: string | null
    finished_at: string | null
    is_late: boolean
    items: AnswerReviewItem[]
}

// ── Разбор на уроке ───────────────────────────────────────────────────────────

export interface LessonOption {
    id: number
    text: string
    image_url: string | null
    count: number
    is_correct: boolean
}

export interface LessonPair {
    left: string
    right: string
    correct: number
}

export interface LessonTextAnswer {
    text: string
    count: number
    is_correct: boolean
}

export interface LessonQuestion {
    question_id: number
    number: number                  // номер в карте ответов
    text: string
    type: string
    image_url: string | null
    context: { id: number; title: string; text: string; rule?: string | null } | null
    answered: number
    correct: number
    correct_rate: number | null
    // Заполнены поля по типу вопроса
    options: LessonOption[]
    pairs: LessonPair[]
    right_items: string[]           // вся правая колонка, вместе с лишними вариантами
    text_answers: LessonTextAnswer[]
    correct_text: string | null
}

export interface AssignmentLesson {
    assignment_id: number
    title: string
    classroom_title: string | null
    assigned: number
    completed: number
    pending: number                 // не сдали, но ещё могут
    questions: LessonQuestion[]     // от сложных к простым
}

// ── Отработка ошибок ──────────────────────────────────────────────────────────

/** Откуда брать ошибки: задание или слабая тема класса. */
export type RemedialSource =
    | { assignment_id: number }
    | { classroom_id: number; quiz_id: number; cluster_id: number }

export interface RemedialPlan {
    question_count: number
    student_ids?: number[] | null       // не указано — все, у кого есть ошибки
}

export interface RemedialCreate extends RemedialPlan {
    title: string | null
    due_at: string | null
    show_answers: ShowAnswers
}

export interface RemedialStudent {
    user_id: number
    name: string
    mistakes_count: number
    skip_reason: "not_submitted" | "no_mistakes" | null
    questions: { question_id: number; text: string; reason: "mistake" | "similar" }[]
}

export interface RemedialPreview {
    title: string
    pending: number                     // ещё могут проходить исходное задание
    students: RemedialStudent[]
}

export interface RemedialProgress {
    source_assignment_id: number | null
    done: number
    assigned: number
    source_avg_score: number | null
    mistakes_total: number
    mistakes_fixed: number
    new_total: number
    new_correct: number
    rows: {
        user_id: number
        name: string
        done: boolean
        source_score: number | null
        mistakes_total: number
        mistakes_fixed: number
        new_total: number
        new_correct: number
    }[]
}

// ── Прогноз ММТ ───────────────────────────────────────────────────────────────

/** no_access — ученик не разрешил показывать прогноз, остальное о нём неизвестно. */
export type ForecastStatus = "ready" | "few_answers" | "no_subjects" | "not_configured" | "no_access"

export interface ForecastDirection {
    direction_id: number
    name_tg: string
    name_ru: string
    score: number | null
    max_score: number                   // по учтённым предметам
    full_score: number                  // по всем предметам направления
}

export interface ForecastStudent {
    user_id: number
    first_name: string | null
    last_name: string | null
    username: string | null
    avatar_url: string | null
    status: ForecastStatus
    directions: ForecastDirection[]
    subjects: { subject_id: number; name_tg: string; name_ru: string; accuracy: number | null }[]
    weakest_subject_id: number | null
}

export interface ClassroomForecast {
    min_answers: number
    students: ForecastStudent[]
}

// ── Classroom analytics ───────────────────────────────────────────────────────

export interface ClassroomSummary {
    students: number
    assignments: number
    active_assignments: number
    avg_score: number | null
    completion_rate: number | null
}

export interface AssignmentTimelinePoint {
    assignment_id: number
    title: string
    created_at: string
    due_at: string | null
    assigned: number
    completed: number
    completion_rate: number
    avg_score: number | null
}

export type RiskReason = 'missed_deadlines' | 'low_score' | 'declining'

export interface StudentAnalyticsRow {
    user_id: number
    name: string
    username: string | null
    avatar_url: string | null
    assigned: number
    completed: number
    missed: number
    avg_score: number | null
    last_score: number | null
    trend: number | null
    scores: (number | null)[]
    at_risk: boolean
    risk_reasons: RiskReason[]
}

export interface WeakTopic {
    quiz_id: number
    quiz_title: string | null
    cluster_id: number
    name: string
    answers: number
    accuracy: number
}

export interface ClassroomAnalytics {
    summary: ClassroomSummary
    timeline: AssignmentTimelinePoint[]
    students: StudentAnalyticsRow[]
    weak_topics: WeakTopic[]
    hardest_questions: QuestionStat[]
}
