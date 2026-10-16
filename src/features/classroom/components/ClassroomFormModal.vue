<script setup lang="ts">
import { ref, watch } from "vue"
import Sheet from "./Sheet.vue"
import type { Classroom, ClassroomCreate } from "../types"

const props = defineProps<{
  show: boolean
  classroom?: Classroom | null   // передан — режим редактирования
  submitting?: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'submit', payload: ClassroomCreate): void
}>()

const title = ref("")
const description = ref("")

watch(() => props.show, (open) => {
  if (!open) return
  title.value = props.classroom?.title ?? ""
  description.value = props.classroom?.description ?? ""
})

function submit() {
  if (!title.value.trim()) return
  emit('submit', { title: title.value.trim(), description: description.value.trim() || null })
}
</script>

<template>
  <Sheet :show="show" :title="classroom ? 'Редактировать класс' : 'Новый класс'" @close="emit('close')">
    <form id="classroom-form" @submit.prevent="submit">
      <label class="field">
        <span class="field__label">Название</span>
        <input v-model="title" class="input" maxlength="120" placeholder="Например, 9 «А» — алгебра" autofocus />
      </label>
      <label class="field">
        <span class="field__label">Описание</span>
        <textarea v-model="description" class="input" maxlength="2000" placeholder="Необязательно: предмет, расписание, правила" />
      </label>
    </form>

    <template #footer>
      <button class="btn btn--ghost" type="button" @click="emit('close')">Отмена</button>
      <button class="btn btn--primary" type="submit" form="classroom-form" :disabled="!title.trim() || submitting">
        {{ classroom ? 'Сохранить' : 'Создать класс' }}
      </button>
    </template>
  </Sheet>
</template>

<style scoped lang="scss">
@use "./form" as *;
</style>
