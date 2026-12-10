<script setup lang="ts">
import AppButton from '@/components/AppButton.vue';
import AppNotice from '@/components/AppNotice.vue';
import { RATE_APP_MENU_ID, answerRating } from '@/rating';

function rate(): void {
  answerRating();
  window.codyDevTools?.triggerMenuAction?.(RATE_APP_MENU_ID);
}
</script>

<template>
  <AppNotice title="Finding Cody's Dev Tools useful?" icon="star" dismiss-label="Dismiss and don't ask again" @dismiss="answerRating">
    A quick rating in the Microsoft Store helps other developers find it.
    <template #actions>
      <AppButton variant="primary" size="sm" @click="rate">Rate It</AppButton>
    </template>
  </AppNotice>
</template>
