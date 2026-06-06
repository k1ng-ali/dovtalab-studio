import { http } from "@/shared/api/http";
import type {Config} from "./types.ts"

export const getMe = () => http.get(`/users/me`);

export const profile = () =>
    http.get('/users/profile')

export const config = () =>
    http.get('/users/config')

export const updateConfig = (data: Config) =>
    http.patch('/users/config', data)

export const logout = () =>
    http.post('/auth/logout')

export const users_count = () =>
    http.get('/users/counts')

export const actives_count = () =>
    http.get('/users/active-counts')

export const activity_stats = () =>
    http.get('/users/activity-stats')
