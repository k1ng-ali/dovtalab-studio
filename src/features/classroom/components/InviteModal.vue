<script setup lang="ts">
import { computed, ref, watch } from "vue"
import QRCode from "qrcode"
import Sheet from "./Sheet.vue"
import { telegramInviteLink, webInviteLink } from "../format"
import { useMessage } from "@/shared/alerts/useMessage"
import type { Classroom } from "../types"

const props = defineProps<{
  show: boolean
  classroom: Classroom | null
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'regenerate'): void
  (e: 'toggle-join', enabled: boolean): void
}>()

const msg = useMessage()
const qr = ref("")

const tgLink = computed(() => props.classroom ? telegramInviteLink(props.classroom.join_code) : "")
const webLink = computed(() => props.classroom ? webInviteLink(props.classroom.join_code) : "")

// QR генерируется локально — код класса никуда не отправляется
watch([() => props.show, tgLink], async ([open, link]) => {
  if (!open || !link) return
  qr.value = await QRCode.toDataURL(link, { width: 220, margin: 1, color: { dark: "#1E3F63", light: "#ffffff" } })
}, { immediate: true })

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    msg.success("Скопировано")
  } catch {
    msg.error("Не удалось скопировать")
  }
}

async function share() {
  if (!props.classroom) return
  const text = `Вступай в класс «${props.classroom.title}» на Dovtalab: ${tgLink.value}\nКод: ${props.classroom.join_code}`
  if (navigator.share) {
    try { await navigator.share({ text }) } catch { /* пользователь отменил */ }
  } else {
    await copy(text)
  }
}
</script>

<template>
  <Sheet :show="show" title="Пригласить учеников" @close="emit('close')">
    <template v-if="classroom">
      <div class="invite" :class="{ 'invite--disabled': !classroom.join_enabled }">
        <img v-if="qr" :src="qr" alt="QR-код приглашения" class="invite__qr" />

        <p class="invite__label">Код класса</p>
        <button class="invite__code" type="button" @click="copy(classroom.join_code)">
          {{ classroom.join_code }}
          <span class="invite__copy">копировать</span>
        </button>

        <p class="invite__hint">
          Ученик открывает ссылку или вводит код в приложении Dovtalab → «Мои классы».
        </p>
      </div>

      <div class="links">
        <div class="link">
          <span class="link__name">Telegram</span>
          <span class="link__url">{{ tgLink }}</span>
          <button class="btn btn--ghost btn--sm" type="button" @click="copy(tgLink)">Копировать</button>
        </div>
        <div class="link">
          <span class="link__name">Веб</span>
          <span class="link__url">{{ webLink }}</span>
          <button class="btn btn--ghost btn--sm" type="button" @click="copy(webLink)">Копировать</button>
        </div>
      </div>

      <label class="switch">
        <span>Вступление по коду открыто</span>
        <input type="checkbox" :checked="classroom.join_enabled"
               @change="emit('toggle-join', ($event.target as HTMLInputElement).checked)" />
      </label>

      <button class="regen" type="button" @click="emit('regenerate')">
        ↻ Сменить код (старая ссылка перестанет работать)
      </button>
    </template>

    <template #footer>
      <button class="btn btn--primary" type="button" @click="share">Поделиться</button>
    </template>
  </Sheet>
</template>

<style scoped lang="scss">
@use "@/shared/styles/tokens" as *;
@use "./form" as *;

.invite {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 18px;
  background: $card;
  border-radius: $r-xl;
  box-shadow: $shadow-sm;
  margin-bottom: 12px;
  transition: opacity 0.2s;

  &--disabled { opacity: 0.45; }

  &__qr {
    width: 180px;
    height: 180px;
    border-radius: $r-md;
  }

  &__label {
    margin: 8px 0 0;
    font-size: 12px;
    color: $muted;
    text-transform: uppercase;
    letter-spacing: 0.6px;
  }

  &__code {
    display: flex;
    flex-direction: column;
    align-items: center;
    border: none;
    background: none;
    cursor: pointer;
    font-family: ui-monospace, "SFMono-Regular", Menlo, monospace;
    font-size: 34px;
    font-weight: 800;
    letter-spacing: 6px;
    color: $accent;
  }

  &__copy {
    font-family: system-ui, sans-serif;
    font-size: 11px;
    letter-spacing: 0;
    font-weight: 500;
    color: $teal;
  }

  &__hint {
    margin: 4px 0 0;
    font-size: 12px;
    color: $muted;
    text-align: center;
  }
}

.links {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 12px;
}

.link {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 10px;
  padding: 8px 8px 8px 14px;
  background: $card;
  border-radius: $r-md;
  border: 1.5px solid $border;

  &__name { font-size: 12px; font-weight: 700; color: $accent; }
  &__url {
    font-size: 12px;
    color: $muted;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.regen {
  margin-top: 12px;
  width: 100%;
  background: none;
  border: none;
  color: $muted;
  font-family: inherit;
  font-size: 12px;
  cursor: pointer;

  &:hover { color: $red; }
}
</style>
