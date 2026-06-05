<script setup lang="ts">
import { useUser} from "@/features/user/store.ts";
import {onMounted} from "vue";

const userStore = useUser();

onMounted(() => {
  try {
    userStore.count()
    userStore.activeCount()
  } catch (e) {
    console.error(e);
  }
})
</script>

<template>
<div class="users-stat">
  <h3 class="users-stat__title">Пользователи</h3>

  <div class="content">
    <div class="all-users">
      <h3 class="all-users__title">{{userStore.counts}} Пользователей</h3>
      <p class="all-users__subtitle">Зарегистрированы</p>
    </div>

    <div class="all-users">
      <h3 class="all-users__title">{{userStore.actives}} Пользователей</h3>
      <p class="all-users__subtitle">Активных за месяц</p>
    </div>

    <button class="btn">Управление</button>
  </div>
</div>
</template>

<style scoped lang="scss">
@use '@/shared/styles/_tokens' as *;

.users-stat {
  display: flex;
  flex-direction: column;

  &__title {
    margin-bottom: 0;
    margin-top: 30px;
    width: 100%;
  }

  .content {
    display: grid;
    grid-template-columns: auto auto;
    gap: 20px;
    margin-top: 10px;
  }

  .all-users {
    display: flex;
    flex-direction: column;
    border-radius: $r-md;
    background: $card;
    box-shadow: $shadow-md;
    padding: 20px;
    box-sizing: border-box;

    &__title {
      margin: 0;
    }

    &__subtitle {
      margin: 0;
      font-size: 12px;
      color: $muted;
    }
  }

  .btn {
    background: linear-gradient(to right, #66A1F3, #22C9A6);
    color: white;
    border: 0;
    font-size: 16px;
    padding: 10px;
    border-radius: $r-md;
    font-weight: 500;
    box-shadow: $shadow-md;
    grid-column: 1/-1;
    cursor: pointer;
    user-select: none;
  }
}
</style>