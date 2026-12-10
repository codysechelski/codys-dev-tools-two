<script setup lang="ts">
import AppButton from '@/components/AppButton.vue';
import AppNotice from '@/components/AppNotice.vue';

defineProps<{
  notice: UpdateNotice;
}>();

const emit = defineEmits<{
  dismiss: [];
}>();

function installUpdate(): void {
  window.codyDevTools?.quitAndInstallUpdate?.();
}
</script>

<template>
  <AppNotice
    :title="notice.action === 'install' ? 'Update ready' : 'Update available'"
    icon="syncAlt"
    dismiss-label="Dismiss update notification"
    @dismiss="emit('dismiss')"
  >
    <template v-if="notice.action === 'install'">Version {{ notice.version }} has been downloaded.</template>
    <template v-else>Version {{ notice.version }} is available — download it and reinstall to update.</template>

    <template #actions>
      <AppButton v-if="notice.action === 'install'" variant="primary" size="sm" @click="installUpdate">Restart &amp; Update</AppButton>
      <a v-else class="app-button app-button--primary app-button--size-sm" :href="notice.releasesUrl" target="_blank" rel="noopener noreferrer">
        View Release
      </a>
    </template>
  </AppNotice>
</template>
