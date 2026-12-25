import { defineStore } from "pinia"
import { computed, ref } from "vue"
import * as api from "./api"
import type {
    Assignment, AssignmentCreate, AssignmentUpdate, Classroom, ClassroomAnalytics, ClassroomCreate,
    ClassroomForecast, ClassroomMember, ClassroomUpdate,
} from "./types"

export const useClassroomStore = defineStore("classroom", () => {
    // ── State ─────────────────────────────────────────────────────────────────
    const classrooms   = ref<Classroom[]>([])
    const current      = ref<Classroom | null>(null)
    const members      = ref<ClassroomMember[]>([])
    const assignments  = ref<Assignment[]>([])
    const analytics    = ref<ClassroomAnalytics | null>(null)
    const forecast     = ref<ClassroomForecast | null>(null)

    const isLoading          = ref(false)
    const isMembersLoading   = ref(false)
    const isAssignmentsLoading = ref(false)
    const isAnalyticsLoading = ref(false)
    const isForecastLoading  = ref(false)
    const isSubmitting       = ref(false)

    // ── Getters ───────────────────────────────────────────────────────────────
    const activeClassrooms   = computed(() => classrooms.value.filter(c => !c.is_archived))
    const archivedClassrooms = computed(() => classrooms.value.filter(c => c.is_archived))
    const activeAssignments  = computed(() => assignments.value.filter(a => a.status === 'active'))
    const closedAssignments  = computed(() => assignments.value.filter(a => a.status === 'closed'))

    // ── Actions: классы ───────────────────────────────────────────────────────
    async function fetchClassrooms(includeArchived = true) {
        isLoading.value = true
        try {
            const { data } = await api.listClassrooms(includeArchived)
            classrooms.value = data
        } finally {
            isLoading.value = false
        }
    }

    async function createClassroom(payload: ClassroomCreate) {
        isSubmitting.value = true
        try {
            const { data } = await api.createClassroom(payload)
            classrooms.value = [data, ...classrooms.value]
            return data
        } finally {
            isSubmitting.value = false
        }
    }

    async function fetchClassroom(id: number) {
        const { data } = await api.getClassroom(id)
        current.value = data
        return data
    }

    async function updateClassroom(id: number, payload: ClassroomUpdate) {
        const { data } = await api.updateClassroom(id, payload)
        replaceClassroom(data)
        return data
    }

    async function regenerateCode(id: number) {
        const { data } = await api.regenerateCode(id)
        replaceClassroom(data)
        return data
    }

    async function deleteClassroom(id: number) {
        await api.deleteClassroom(id)
        classrooms.value = classrooms.value.filter(c => c.id !== id)
        if (current.value?.id === id) current.value = null
    }

    function replaceClassroom(data: Classroom) {
        const idx = classrooms.value.findIndex(c => c.id === data.id)
        if (idx !== -1) classrooms.value[idx] = data
        if (current.value?.id === data.id) current.value = data
    }

    // ── Actions: ученики ──────────────────────────────────────────────────────
    async function fetchMembers(id: number) {
        isMembersLoading.value = true
        try {
            const { data } = await api.listMembers(id)
            members.value = data
        } finally {
            isMembersLoading.value = false
        }
    }

    async function removeMember(id: number, userId: number) {
        await api.removeMember(id, userId)
        members.value = members.value.filter(m => m.user_id !== userId)
        if (current.value) current.value.students_count = members.value.length
    }

    // ── Actions: задания ──────────────────────────────────────────────────────
    async function fetchAssignments(classroomId: number) {
        isAssignmentsLoading.value = true
        try {
            const { data } = await api.listAssignments(classroomId)
            assignments.value = data
        } finally {
            isAssignmentsLoading.value = false
        }
    }

    async function createAssignment(classroomId: number, payload: AssignmentCreate) {
        isSubmitting.value = true
        try {
            const { data } = await api.createAssignment(classroomId, payload)
            assignments.value = [data, ...assignments.value]
            if (current.value) current.value.active_assignments_count += 1
            return data
        } finally {
            isSubmitting.value = false
        }
    }

    async function updateAssignment(id: number, payload: AssignmentUpdate) {
        const { data } = await api.updateAssignment(id, payload)
        const idx = assignments.value.findIndex(a => a.id === id)
        if (idx !== -1) assignments.value[idx] = data
        return data
    }

    async function deleteAssignment(id: number) {
        await api.deleteAssignment(id)
        assignments.value = assignments.value.filter(a => a.id !== id)
    }

    // ── Actions: аналитика ────────────────────────────────────────────────────
    async function fetchAnalytics(classroomId: number) {
        isAnalyticsLoading.value = true
        try {
            const { data } = await api.classroomAnalytics(classroomId)
            analytics.value = data
        } finally {
            isAnalyticsLoading.value = false
        }
    }

    async function fetchForecast(classroomId: number) {
        isForecastLoading.value = true
        try {
            const { data } = await api.classroomForecast(classroomId)
            // Пока шёл запрос, могли открыть другой класс
            if (current.value?.id === classroomId) forecast.value = data
        } finally {
            isForecastLoading.value = false
        }
    }

    function resetCurrent() {
        current.value = null
        members.value = []
        assignments.value = []
        analytics.value = null
        forecast.value = null
    }

    return {
        classrooms, current, members, assignments, analytics, forecast,
        isLoading, isMembersLoading, isAssignmentsLoading, isAnalyticsLoading, isForecastLoading, isSubmitting,
        activeClassrooms, archivedClassrooms, activeAssignments, closedAssignments,
        fetchClassrooms, createClassroom, fetchClassroom, updateClassroom, regenerateCode, deleteClassroom,
        fetchMembers, removeMember,
        fetchAssignments, createAssignment, updateAssignment, deleteAssignment,
        fetchAnalytics, fetchForecast, resetCurrent,
    }
})
