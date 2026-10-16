<script setup lang="ts">
import { onMounted, computed, ref } from 'vue'
import { useUser } from '@/features/user/store.ts'
import { useHeaderStore } from '@/shared/stores/useHeaderStore.ts'
import { useNavStore } from '@/shared/stores/useNavStore.ts'
import LogoutIcon from '@iconify-vue/solar/logout-2-linear'
import TimerIcon from '@iconify-vue/solar/stopwatch-linear'
import GlobeIcon from '@iconify-vue/solar/globus-linear'
import router from "@/app/router.ts";

const userStore   = useUser()
const headerStore = useHeaderStore()
const navStore    = useNavStore()

onMounted(async () => {
  headerStore.setTitle('Профиль')
  headerStore.setLeftAction(null)
  headerStore.setRightAction(null)
  navStore.showTabs()

  await Promise.all([
    userStore.fetchProfile()
  ])
})

const user   = computed(() => userStore.user)
const config = computed(() => userStore.config)
const is_creator = computed(() => userStore.isCreator)
const is_pro = computed(() => userStore.is_pro)

// Инициалы для фоллбэка аватара
const initials = computed(() => {
  if (!user.value) return '?'
  const f = user.value.first_name?.[0] ?? ''
  const l = user.value.last_name?.[0]  ?? ''
  return (f + l).toUpperCase() || user.value.username?.[0]?.toUpperCase() || '?'
})

// Дата регистрации
const joinedLabel = computed(() => {
  if (!config.value?.joined_at) return '—'
  return new Date(config.value.joined_at).toLocaleDateString('ru-RU', {
    year: 'numeric', month: 'long', day: 'numeric'
  })
})

// Настройки
const timerLoading = ref(false)

const toggleTimer = async () => {
  if (!config.value) return
  timerLoading.value = true
  try {
    console.log("toggle time")
    // TODO: Дописать логики таймера
  } finally {
    timerLoading.value = false
  }
}

const languages = [
  { code: 'ru', label: 'Русский' },
  { code: 'tg', label: 'Тоҷикӣ' },
  { code: 'en', label: 'English' },
]

const langLoading = ref(false)

const setLanguage = async (code: string) => {
  if (!config.value || config.value.language === code) return
  langLoading.value = true
  try {
    console.log("language", code)
    // TODO: Дописать логику смена Языка
  } finally {
    langLoading.value = false
  }
}

const logOut = async() =>{
  await userStore.logout()
  router.push('/')
}

const avatarError = ref(false)
</script>

<template>
  <div class="profile">

    <header class="profile__header">
      <h1 class="profile__title">Профиль</h1>
    </header>

    <!-- ── Скелетон ── -->
    <template v-if="!user">
      <div class="ui-skeleton profile__skeleton-hero" />
      <div class="ui-skeleton profile__skeleton-card" />
    </template>

    <template v-else>
      <!-- ── Карточка пользователя ── -->
      <section class="me ui-card">
        <img
            v-if="user.avatar_url && !avatarError"
            :src="user.avatar_url"
            class="me__avatar"
            alt=""
            @error="avatarError = true"
        />
        <span v-else class="me__avatar me__avatar--fallback">{{ initials }}</span>

        <div class="me__info">
          <h2 class="me__name">{{ user.first_name }} {{ user.last_name }}</h2>
          <p class="me__username" v-if="user.username">@{{ user.username }}</p>
          <div class="me__chips">
            <span v-if="is_pro" class="ui-chip me__pro">PRO</span>
            <span v-if="is_creator" class="ui-chip ui-chip--teal">Creator</span>
            <span class="me__joined">С нами с {{ joinedLabel }}</span>
          </div>
        </div>
      </section>

      <!-- ── Настройки ── -->
      <div class="ui-section-head">
        <h3 class="ui-section-head__title">Настройки</h3>
      </div>
      <div class="ui-card ui-card--list">
        <button
            type="button"
            class="ui-row link"
            :disabled="timerLoading"
            role="switch"
            :aria-checked="!!config?.timer"
            @click="toggleTimer"
        >
          <span class="ui-tile-icon link__icon"><TimerIcon /></span>
          <span class="link__text">
            <b>Таймер в тестах</b>
            <span>Показывать обратный отсчёт</span>
          </span>
          <span class="ui-switch" :class="{ on: config?.timer }" />
        </button>

        <div class="ui-row lang">
          <div class="lang__head">
            <span class="ui-tile-icon link__icon"><GlobeIcon /></span>
            <span class="link__text">
              <b>Язык интерфейса</b>
              <span>Выберите язык</span>
            </span>
          </div>
          <div class="ui-segmented lang__seg" :class="{ loading: langLoading }">
            <button
                v-for="lang in languages"
                :key="lang.code"
                type="button"
                class="ui-segmented__item"
                :class="{ active: config?.language === lang.code }"
                @click="setLanguage(lang.code)"
            >
              {{ lang.label }}
            </button>
          </div>
        </div>

        <button type="button" class="ui-row link link--danger" @click="logOut">
          <span class="ui-tile-icon link__icon"><LogoutIcon /></span>
          <span class="link__text"><b>Выйти из аккаунта</b></span>
        </button>
      </div>
    </template>

  </div>
</template>

<style scoped lang="scss">
.profile {
  display: flex;
  flex-direction: column;
  gap: 14px;
  width: 100%;
  max-width: 640px;
  margin: 0 auto;

  &__header { padding: 8px 70px 0 6px; }

  &__title {
    margin: 0;
    font-size: var(--fs-display);
    font-weight: 800;
    line-height: 1.15;
    color: var(--c-navy-900);
  }

  &__skeleton-hero { height: 120px; }
  &__skeleton-card { height: 200px; }
}

/* ── Карточка пользователя ── */
.me {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 18px;

  &__avatar {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 76px;
    height: 76px;
    flex-shrink: 0;
    border-radius: 50%;
    object-fit: cover;
    box-shadow: 0 0 0 3px #FFFFFF, 0 6px 16px rgba(23, 46, 74, 0.15);

    &--fallback {
      background: var(--grad-primary);
      color: #FFFFFF;
      font-size: 26px;
      font-weight: 800;
    }
  }

  &__info { display: flex; flex-direction: column; gap: 4px; min-width: 0; }

  &__name {
    margin: 0;
    font-size: var(--fs-h2);
    font-weight: 800;
    line-height: 1.2;
    color: var(--c-navy-900);
    overflow-wrap: anywhere;
  }

  &__username { margin: 0; font-size: 14px; color: var(--c-muted); }
  &__chips { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; margin-top: 4px; }
  &__pro { background: var(--grad-primary); color: #FFFFFF; letter-spacing: 0.5px; }
  &__joined { font-size: 12px; color: var(--c-muted); }
}

/* ── Строки настроек ── */
.link {
  width: 100%;
  border-left: none;
  border-right: none;
  border-top: none;
  background: transparent;
  font-family: inherit;
  text-align: left;
  cursor: pointer;
  transition: background 0.15s ease;

  &:hover { background: rgba(23, 46, 74, 0.03); }
  &:disabled { cursor: wait; }

  &__icon { width: 40px; height: 40px; border-radius: 12px; font-size: 20px; }

  &__text {
    display: flex;
    flex-direction: column;
    gap: 2px;
    flex: 1;
    min-width: 0;

    b { font-size: 15px; font-weight: 700; color: var(--c-navy-900); }
    span { font-size: 12px; color: var(--c-muted); }
  }

  &--danger {
    .link__icon { background: var(--c-danger-tint); color: var(--c-danger); }
    .link__text b { color: var(--c-danger); }
  }
}

.lang {
  flex-direction: column;
  align-items: stretch;

  &__head { display: flex; align-items: center; gap: 12px; }
  &__seg { background: rgba(23, 46, 74, 0.05); &.loading { opacity: 0.6; pointer-events: none; } }
}
</style>
