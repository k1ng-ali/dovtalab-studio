import { defineStore } from "pinia";
import * as api from "./api";
import type {
    QuizIn, QuizOut, QuizUpdateOut,
    QuestionOut, QuestionIn,
    ContextIn, ContextCreateOut, ContextUpdateOut,
    QuizModerationOut, ContextModerationOut, QuestionModerationOut,
    QuizStats, WeakQuestion,
} from "@/features/quiz/types";

export const useQuiz = defineStore("quiz", {
    state: () => ({
        quizzes:  [] as QuizIn[],
        questions: [] as QuestionIn[],
        contexts:  [] as ContextIn[],
    }),

    getters: {
        all_quizzes: (state): QuizIn[] => state.quizzes,

        quiz: (state) => (id: number): QuizIn | null =>
            state.quizzes.find(q => q.id === id) ?? null,

        questionsByQuiz: (state) => (quiz_id: number): QuestionIn[] =>
            state.questions.filter(q => (q as any).quiz_id === quiz_id),

        contextsByQuiz: (state) => (quiz_id: number): ContextIn[] =>
            state.contexts.filter(c => (c as any).quiz_id === quiz_id),
    },

    actions: {
        // ─── Quiz ────────────────────────────────────────────────────────────
        async fetchQuizzes() {
            const { data } = await api.myQuizzes();
            this.quizzes = data;
        },

        async fetchQuiz(quiz_id: number) {
            const { data } = await api.getQuiz(quiz_id);
            return data;
        },

        async uploadQuiz(quiz_out: QuizOut) {
            const { data } = await api.createQuiz(quiz_out);
            return data;
        },

        async updateQuiz(quiz_out: QuizUpdateOut) {
            const { data } = await api.updateQuiz(quiz_out);
            return data;
        },

        async deleteQuiz(quiz_id: number) {
            const data = await api.deleteQuiz(quiz_id);
            return data.status
        },

        // ─── Contexts ────────────────────────────────────────────────────────
        async fetchContexts(quiz_id: number): Promise<ContextIn[]> {
            const { data } = await api.getContexts(quiz_id);
            this.contexts = data;
            return data;
        },

        async createContext(context_out: ContextCreateOut): Promise<ContextIn> {
            const { data } = await api.createContext(context_out);
            return data;
        },

        async updateContext(context_out: ContextUpdateOut): Promise<ContextIn> {
            const { data } = await api.updateContext(context_out);
            return data;
        },

        async deleteContext(context_id: number): Promise<void> {
            await api.deleteContext(context_id);
            this.contexts = this.contexts.filter(c => c.id !== context_id);
        },

        // ─── Questions ───────────────────────────────────────────────────────
        async fetchQuestions(quiz_id: number): Promise<QuestionIn[]> {
            const { data } = await api.getQuestions(quiz_id);
            this.questions = data;
            return data;
        },

        async createQuestion(question_out: QuestionOut): Promise<QuestionIn> {
            const { data } = await api.createQuestion(question_out);
            return data;
        },

        async updateQuestion(question_id: number, question_out: Partial<QuestionOut>): Promise<QuestionIn> {
            const { data } = await api.updateQuestion(question_id, question_out);
            return data;
        },

        async deleteQuestion(question_id: number): Promise<void> {
            await api.deleteQuestion(question_id);
            this.questions = this.questions.filter(q => q.id !== question_id);
        },

        async uploadImage(file: FormData, question_id: number) {
            const { data } = await api.uploadImage(file, question_id);
            return data.image_url;
        },

        // ─── Moderation ──────────────────────────────────────────────────────
        async submitQuizForModeration(quiz_id: number): Promise<QuizModerationOut> {
            const { data } = await api.submitQuizForModeration(quiz_id);
            // Обновляем статус в локальном массиве
            const idx = this.quizzes.findIndex(q => q.id === quiz_id);
            if (idx !== -1 && this.quizzes[idx]) this.quizzes[idx].status = 'moderating';
            return data;
        },

        async getQuizModerationStatus(quiz_id: number): Promise<QuizModerationOut | null> {
            const { data } = await api.getQuizModerationStatus(quiz_id);
            return data;
        },

        async submitContextForModeration(context_id: number): Promise<ContextModerationOut> {
            const { data } = await api.submitContextForModeration(context_id);
            const idx = this.contexts.findIndex(c => c.id === context_id);
            if (idx !== -1 && this.contexts[idx]) this.contexts[idx].status = 'moderating';
            return data;
        },

        async getContextModerationStatus(context_id: number): Promise<ContextModerationOut | null> {
            const { data } = await api.getContextModerationStatus(context_id);
            return data;
        },

        // ─── Question Moderation ─────────────────────────────────────────────
        async submitQuestionForModeration(question_id: number): Promise<QuestionModerationOut> {
            const { data } = await api.submitQuestionForModeration(question_id);
            const idx = this.questions.findIndex(q => q.id === question_id);
            if (idx !== -1 && this.questions[idx]) this.questions[idx].status = 'moderating';
            return data;
        },

        async getQuestionModerationStatus(question_id: number): Promise<QuestionModerationOut | null> {
            const { data } = await api.getQuestionModerationStatus(question_id);
            return data;
        },

        // ─── Stats ───────────────────────────────────────────────────────────
        async getQuizStats(quiz_id: number): Promise<QuizStats> {
            const { data } = await api.getQuizStats(quiz_id);
            return data;
        },

        async getWeakQuestions(quiz_id: number, limit = 10): Promise<WeakQuestion[]> {
            const { data } = await api.getWeakQuestions(quiz_id, limit);
            return data;
        },
    },
});
