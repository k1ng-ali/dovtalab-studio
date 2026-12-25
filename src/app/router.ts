import { createRouter, createWebHistory } from "vue-router"
import { useAuthStore } from "@/features/auth/store.ts"
import { useUser } from "@/features/user/store.ts"

import Auth        from "@/features/auth/Auth.vue"
import MyQuiz      from "@/features/quiz/myQuiz/MyQuiz.vue"
import CreateQuiz  from "@/features/quiz/shared/CreateQuiz.vue"
import QuizInfo    from "@/features/quiz/shared/QuizInfo.vue"
import ProfilePage from "@/pages/ProfilePage/ProfilePage.vue"
import AnalyticsPage from "@/pages/AnalyticsPage/AnalyticsPage.vue"

const ImportQstPage = () => import("@/pages/ImportQstPage/ImportQstPage.vue")
const CreatorRequiredPage = () => import("@/pages/CreatorRequiredPage/CreatorRequiredPage.vue")
const ClassroomsPage = () => import("@/pages/ClassroomsPage/ClassroomsPage.vue")
const ClassroomPage = () => import("@/pages/ClassroomPage/ClassroomPage.vue")
const AssignmentPage = () => import("@/pages/AssignmentPage/AssignmentPage.vue")
const LessonPage = () => import("@/pages/LessonPage/LessonPage.vue")

const router = createRouter({
    history: createWebHistory(),
    routes: [
        // ── Public ──────────────────────────────────────────────────────────────
        {
            path: "/auth",
            name: "auth",
            component: Auth,
            meta: { public: true },
        },

        // ── Redirect root ────────────────────────────────────────────────────────
        {
            path: "/",
            redirect: "/my-quizzes",
        },

        // ── Creator routes ───────────────────────────────────────────────────────
        {
            path: "/my-quizzes",
            name: "my-quizzes",
            component: MyQuiz,
            meta: { requiresAuth: true, requiresCreator: true },
        },
        {
            path: "/quiz/create",
            name: "quiz-create",
            component: CreateQuiz,
            meta: { requiresAuth: true, requiresCreator: true },
        },
        {
            path: "/quiz/:quiz_id",
            name: "quiz-info",
            component: QuizInfo,
            props: route => ({ quiz_id: Number(route.params.quiz_id) }),
            meta: { requiresAuth: true, requiresCreator: true },
        },
        {
            path: "/quiz/:quiz_id/import",
            name: "quiz-import",
            component: ImportQstPage,
            props: route => ({ quiz_id: Number(route.params.quiz_id) }),
            meta: { requiresAuth: true, requiresCreator: true },
        },

        // ── Кабинет преподавателя ──────────────────────────────────────────────
        {
            path: "/classrooms",
            name: "classrooms",
            component: ClassroomsPage,
            meta: { requiresAuth: true, requiresCreator: true },
        },
        {
            path: "/classrooms/:classroom_id",
            name: "classroom",
            component: ClassroomPage,
            props: route => ({ classroom_id: Number(route.params.classroom_id) }),
            meta: { requiresAuth: true, requiresCreator: true },
        },
        {
            path: "/assignments/:assignment_id",
            name: "assignment",
            component: AssignmentPage,
            props: route => ({ assignment_id: Number(route.params.assignment_id) }),
            meta: { requiresAuth: true, requiresCreator: true },
        },

        {
            path: "/assignments/:assignment_id/lesson",
            name: "assignment-lesson",
            component: LessonPage,
            props: route => ({ assignment_id: Number(route.params.assignment_id) }),
            meta: { requiresAuth: true, requiresCreator: true },
        },

        // ── Profile ──────────────────────────────────────────────────────────────
        {
            path: "/profile",
            name: "profile",
            component: ProfilePage,
            meta: { requiresAuth: true },
        },

        // ── Analytics ────────────────────────────────────────────────────────────
        {
            path: "/analytics",
            name: "analytics",
            component: AnalyticsPage,
            meta: { requiresAuth: true, requiresCreator: true },
        },

        // ── Fallback ─────────────────────────────────────────────────────────────
        {
            path: "/creator-required",
            name: "creator-required",
            component: CreatorRequiredPage,
            meta: { requiresAuth: true },
        },

        {
            path: "/:pathMatch(.*)*",
            redirect: "/my-quizzes",
        },
    ],
})

// ── Navigation guard ─────────────────────────────────────────────────────────
router.beforeEach((to) => {
    const auth = useAuthStore()
    const user = useUser()

    // Публичные маршруты — пропускаем
    if (to.meta.public) return true

    // Не авторизован — на /auth
    if (to.meta.requiresAuth && !auth.isAuthenticated) {
        return { name: "auth" }
    }

    // Нужна роль creator — если нет, показываем страницу подписки
    if (to.meta.requiresCreator && !user.isCreator) {
        return { name: "creator-required" }
    }

    return true
})

export default router