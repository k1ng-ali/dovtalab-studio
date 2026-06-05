<script setup lang="ts">
import UsersStat from "@/features/admin/users/UsersStat.vue";

</script>

<template>
  <div class="page">

    <!-- ── Шапка ── -->
    <div class="page__header">
      <div class="page__header-text">
        <h1 class="page__title">Админ панель</h1>
        <p class="page__subtitle">Администрирование</p>
      </div>
    </div>

    <UsersStat class="page__stats">

    </UsersStat>

  </div>
</template>

<style scoped lang="scss">
@use '@/shared/styles/_tokens' as *;

.page {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 600px;
  margin: 0 auto;
  padding: 20px 0 100px;
  box-sizing: border-box;


  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 16px 20px;
    background: linear-gradient(
            to top,
            rgba(255, 255, 255, 0.95) 1%,
            rgba(255, 255, 255, 0.7) 30%,
            rgba(255, 255, 255, 0) 50%
    );
    backdrop-filter: blur(10px);
    border-radius: $r-lg;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.16);
    position: sticky;
    top: 16px;
    z-index: 10;
  }

  &__header-text {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  &__title {
    font-size: 20px;
    font-weight: 700;
    color: $text;
    margin: 0;
    line-height: 1.2;
  }

  &__subtitle {
    font-size: 12px;
    color: $muted;
    margin: 0;
  }
}
</style>