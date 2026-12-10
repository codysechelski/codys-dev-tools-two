<script setup lang="ts">
import AppButton from '@/components/AppButton.vue';
import AppIcon from '@/components/AppIcon.vue';
import type { IconName } from '@/icons';

// A small notice in the window's bottom corner that doesn't block the app.
defineProps<{
  title: string;
  icon: IconName;
  dismissLabel: string;
}>();

const emit = defineEmits<{
  dismiss: [];
}>();
</script>

<template>
  <div class="app-notice" role="status">
    <AppIcon :name="icon" class="app-notice__icon" />
    <div class="app-notice__text">
      <strong>{{ title }}</strong>
      <span><slot /></span>
    </div>
    <div class="app-notice__actions">
      <slot name="actions" />
      <AppButton variant="ghost" size="sm" icon="times" icon-only :aria-label="dismissLabel" @click="emit('dismiss')" />
    </div>
  </div>
</template>
