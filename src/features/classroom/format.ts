// ─── Хелперы отображения кабинета преподавателя ───────────────────────────────
import type { AssignmentMode, RiskReason, ShowAnswers, StudentStatus } from "./types"

// Ссылки приглашения: Telegram Mini App и веб-версия платформы
export const TELEGRAM_APP_LINK = "https://t.me/Dovtalabbot/dovtalab_app"
export const WEB_APP_LINK = "https://dovtalab.app"

export const telegramInviteLink = (code: string) => `${TELEGRAM_APP_LINK}?startapp=class_${code}`
export const webInviteLink = (code: string) => `${WEB_APP_LINK}/join/${code}`

export const STUDENT_STATUS_LABELS: Record<StudentStatus, string> = {
    completed:   "Сдано",
    late:        "С опозданием",
    in_progress: "В процессе",
    not_started: "Не начато",
    missed:      "Пропущено",
}

export const SHOW_ANSWERS_LABELS: Record<ShowAnswers, string> = {
    immediately:  "Сразу после каждого вопроса",
    after_finish: "После сдачи работы",
    after_due:    "После дедлайна",
    never:        "Только оценка, без ответов",
}

export const MODE_LABELS: Record<AssignmentMode, string> = {
    exam:     "Контрольная",
    practice: "Тренировка",
}

export const RISK_LABELS: Record<RiskReason, string> = {
    missed_deadlines: "пропускает сроки",
    low_score:        "низкий балл",
    declining:        "баллы падают",
}

const GRADIENTS = [
    "linear-gradient(135deg, #0F7A80, #1E3F63)",
    "linear-gradient(135deg, #2F5D8A, #1E3F63)",
    "linear-gradient(135deg, #6A55A3, #3F3473)",
    "linear-gradient(135deg, #1F8A5B, #13603F)",
    "linear-gradient(135deg, #C66A2B, #8E4515)",
    "linear-gradient(135deg, #3E7F9E, #24536B)",
]

export const gradientFor = (id: number) => GRADIENTS[id % GRADIENTS.length]

export function fullName(p: { first_name?: string | null; last_name?: string | null; username?: string | null }) {
    return [p.first_name, p.last_name].filter(Boolean).join(" ") || (p.username ? `@${p.username}` : "Ученик")
}

export function initials(name: string) {
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map(s => s[0]?.toUpperCase()).join("") || "?"
}

export function formatDate(iso: string | null | undefined) {
    if (!iso) return "—"
    return new Date(iso).toLocaleDateString("ru-RU", { day: "2-digit", month: "short" })
}

export function formatDateTime(iso: string | null | undefined) {
    if (!iso) return "—"
    return new Date(iso).toLocaleString("ru-RU", {
        day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",
    })
}

export function formatDuration(sec: number | null | undefined) {
    if (!sec) return "—"
    const m = Math.floor(sec / 60)
    const s = Math.round(sec % 60)
    return m > 0 ? `${m}м ${s}с` : `${s}с`
}

export function formatScore(score: number | null | undefined) {
    return score == null ? "—" : `${Math.round(score)}%`
}

export function scoreColor(score: number | null | undefined) {
    if (score == null) return "#6B7A8C"
    if (score >= 80) return "#0B6B70"
    if (score >= 50) return "#B45309"
    return "#E8833A"
}

/** Сколько осталось до дедлайна: «2 д», «5 ч», «просрочено». */
export function dueLabel(iso: string | null | undefined) {
    if (!iso) return "без срока"
    const diff = new Date(iso).getTime() - Date.now()
    if (diff < 0) return "срок истёк"
    const h = Math.floor(diff / 3_600_000)
    if (h >= 24) return `ещё ${Math.floor(h / 24)} д`
    if (h >= 1) return `ещё ${h} ч`
    return `ещё ${Math.max(1, Math.floor(diff / 60_000))} мин`
}

/** ISO → значение для <input type="datetime-local"> в локальном времени. */
export function toLocalInput(iso: string | null | undefined) {
    if (!iso) return ""
    const d = new Date(iso)
    const pad = (n: number) => String(n).padStart(2, "0")
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** Значение <input type="datetime-local"> → ISO с таймзоной. */
export function fromLocalInput(value: string) {
    return value ? new Date(value).toISOString() : null
}

/** Текст ошибки из ответа API. */
export function apiError(e: unknown, fallback = "Что-то пошло не так") {
    const detail = (e as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail
    if (typeof detail === "string") return API_ERRORS[detail] ?? detail
    if (Array.isArray(detail) && detail[0]?.msg) return String(detail[0].msg).replace(/^Value error, /, "")
    return fallback
}

const API_ERRORS: Record<string, string> = {
    "Quiz has no questions": "В квизе нет вопросов",
    "due_at must be in the future": "Дедлайн должен быть в будущем",
    "Selected students are not in this classroom": "Выбранные ученики не состоят в классе",
    "Classroom is archived": "Класс в архиве",
    "No mistakes to practice": "У выбранных учеников нет ошибок для отработки",
    "Remedial question sets are fixed": "В отработке у каждого свой набор вопросов, изменить его нельзя",
    "Topic not found": "Тема не найдена: возможно, темы квиза пересчитали",
    "Classroom limit reached": "Достигнут лимит классов",
    "Quiz is not available for assignment": "Этот квиз нельзя назначить",
}
