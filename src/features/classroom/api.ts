import { http } from "@/shared/api/http"
import type {
    Assignment, AssignmentCreate, AssignmentLesson, AssignmentMatrix, AssignmentResults, AssignmentUpdate, AttemptReview,
    Classroom, ClassroomAnalytics, ClassroomCreate, ClassroomMember, ClassroomUpdate, QuizOption,
    RemedialCreate, RemedialPlan, RemedialPreview, RemedialProgress, RemedialSource,
    ClassroomForecast,
} from "./types"

// ── Классы ────────────────────────────────────────────────────────────────────
export const listClassrooms = (include_archived = false) =>
    http.get<Classroom[]>('/studio/classrooms/', { params: { include_archived } })

export const createClassroom = (payload: ClassroomCreate) =>
    http.post<Classroom>('/studio/classrooms/', payload)

export const getClassroom = (id: number) =>
    http.get<Classroom>(`/studio/classrooms/${id}`)

export const updateClassroom = (id: number, payload: ClassroomUpdate) =>
    http.patch<Classroom>(`/studio/classrooms/${id}`, payload)

export const deleteClassroom = (id: number) =>
    http.delete(`/studio/classrooms/${id}`)

export const regenerateCode = (id: number) =>
    http.post<Classroom>(`/studio/classrooms/${id}/regenerate-code`)

// ── Ученики ───────────────────────────────────────────────────────────────────
export const listMembers = (id: number) =>
    http.get<ClassroomMember[]>(`/studio/classrooms/${id}/members`)

export const removeMember = (id: number, user_id: number) =>
    http.delete(`/studio/classrooms/${id}/members/${user_id}`)

// ── Задания ───────────────────────────────────────────────────────────────────
export const listAssignments = (classroom_id: number) =>
    http.get<Assignment[]>(`/studio/classrooms/${classroom_id}/assignments`)

export const createAssignment = (classroom_id: number, payload: AssignmentCreate) =>
    http.post<Assignment>(`/studio/classrooms/${classroom_id}/assignments`, payload)

export const quizOptions = (q?: string) =>
    http.get<QuizOption[]>('/studio/assignments/quiz-options', { params: { q: q || undefined, limit: 50 } })

export const getAssignment = (id: number) =>
    http.get<Assignment>(`/studio/assignments/${id}`)

export const updateAssignment = (id: number, payload: AssignmentUpdate) =>
    http.patch<Assignment>(`/studio/assignments/${id}`, payload)

export const deleteAssignment = (id: number) =>
    http.delete(`/studio/assignments/${id}`)

export const remindStudents = (id: number) =>
    http.post<{ sent: number }>(`/studio/assignments/${id}/remind`)

// ── Результаты и аналитика ────────────────────────────────────────────────────
export const assignmentResults = (id: number) =>
    http.get<AssignmentResults>(`/studio/assignments/${id}/results`)

export const assignmentMatrix = (id: number) =>
    http.get<AssignmentMatrix>(`/studio/assignments/${id}/matrix`)

export const assignmentLesson = (id: number) =>
    http.get<AssignmentLesson>(`/studio/assignments/${id}/lesson`)

// ── Отработка ошибок ─────────────────────────────────────────────────────────

const remedialUrl = (source: RemedialSource) =>
    "assignment_id" in source
        ? `/studio/assignments/${source.assignment_id}/remedial`
        : `/studio/classrooms/${source.classroom_id}/topics/${source.quiz_id}/${source.cluster_id}/remedial`

export const previewRemedial = (source: RemedialSource, payload: RemedialPlan) =>
    http.post<RemedialPreview>(`${remedialUrl(source)}/preview`, payload)

export const createRemedial = (source: RemedialSource, payload: RemedialCreate) =>
    http.post<Assignment>(remedialUrl(source), payload)

export const remedialProgress = (id: number) =>
    http.get<RemedialProgress>(`/studio/assignments/${id}/remedial/progress`)

export const studentAttempt = (id: number, user_id: number, attempt_id?: number) =>
    http.get<AttemptReview>(`/studio/assignments/${id}/students/${user_id}`, { params: { attempt_id } })

export const exportCsv = (id: number) =>
    http.get<Blob>(`/studio/assignments/${id}/export.csv`, { responseType: 'blob' })

export const classroomAnalytics = (id: number) =>
    http.get<ClassroomAnalytics>(`/studio/classrooms/${id}/analytics`)

export const classroomForecast = (id: number) =>
    http.get<ClassroomForecast>(`/studio/classrooms/${id}/exam-forecast`)
