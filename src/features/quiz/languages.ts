// Язык квиза — на нём написаны вопросы. Хранится в quizzes.language (у старых квизов null).

export type QuizLanguage = "tg" | "ru" | "en"

export const QUIZ_LANGUAGES: { value: QuizLanguage; label: string; short: string }[] = [
    { value: "tg", label: "Тоҷикӣ",  short: "TJ" },
    { value: "ru", label: "Русский", short: "RU" },
    { value: "en", label: "English", short: "EN" },
]

export function quizLanguageLabel(lang?: string | null): string {
    return QUIZ_LANGUAGES.find(l => l.value === lang)?.label ?? "Язык не указан"
}
