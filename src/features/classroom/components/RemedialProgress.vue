<script setup lang="ts">
// «Было → стало» по отработке. Новые вопросы отдельно: они показывают, понял ли ученик тему.
import { computed } from "vue"
import { formatScore } from "../format"
import type { RemedialProgress } from "../types"

const props = defineProps<{ data: RemedialProgress }>()

const newRate = computed(() =>
  props.data.new_total ? Math.round((props.data.new_correct / props.data.new_total) * 100) : null
)
</script>

<template>
  <section class="card">
    <h3 class="card__title">Было → стало</h3>

    <p v-if="!data.done" class="card__hint">Итог появится, когда отработку сдаст первый ученик.</p>
    <template v-else>
      <div class="totals">
        <div class="totals__item">
          <b>{{ data.mistakes_fixed }} из {{ data.mistakes_total }}</b>
          <span>ошибок исправлено</span>
        </div>
        <div v-if="newRate != null" class="totals__item">
          <b>{{ newRate }}%</b>
          <span>верно в новых вопросах по теме<template v-if="data.source_avg_score != null">,
            в исходном задании было {{ formatScore(data.source_avg_score) }}</template></span>
        </div>
      </div>

      <div class="scroll">
        <table class="rows">
          <thead>
            <tr><th>Ученик</th><th>Было</th><th>Исправил</th><th>Новые</th></tr>
          </thead>
          <tbody>
            <tr v-for="r in data.rows" :key="r.user_id" :class="{ 'rows__pending': !r.done }">
              <th>{{ r.name }}</th>
              <td>{{ formatScore(r.source_score) }}</td>
              <template v-if="r.done">
                <td>{{ r.mistakes_fixed }} из {{ r.mistakes_total }}</td>
                <td>{{ r.new_total ? `${r.new_correct} из ${r.new_total}` : '—' }}</td>
              </template>
              <td v-else colspan="2">ещё не сдал</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </section>
</template>

<style scoped lang="scss">
@use "@/shared/styles/tokens" as *;

.card {
  padding: 16px;
  background: var(--glass-bg);
  border: var(--glass-border);
  border-radius: var(--r-xl);
  box-shadow: var(--shadow-card);

  &__title { margin: 0 0 10px; font-size: 15px; font-weight: 700; color: $accent; }
  &__hint { margin: 0; font-size: 13px; color: $muted; }
}

.totals {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 32px;
  margin-bottom: 14px;

  &__item { display: flex; flex-direction: column; gap: 2px; max-width: 300px; }
  b { font-size: 22px; font-weight: 800; color: $accent; line-height: 1.1; }
  span { font-size: 12px; color: $muted; }
}

.scroll { overflow-x: auto; }

.rows {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
  color: $text;

  th, td { padding: 8px 10px 8px 0; text-align: left; border-top: 1px solid var(--c-line); white-space: nowrap; }
  thead th { border-top: none; font-size: 11px; font-weight: 600; color: $muted; }
  tbody th { font-weight: 600; }
  &__pending td { color: $muted; }
}
</style>
