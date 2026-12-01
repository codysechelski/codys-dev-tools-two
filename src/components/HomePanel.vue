<script setup lang="ts">
import { computed } from 'vue';
import AppIcon from '@/components/AppIcon.vue';
import { IS_ENTERPRISE, SHOWS_DONATION_LINK } from '@/edition';
import logoForDarkBg from '@/assets/images/logo-dark-bg.svg';
import logoForLightBg from '@/assets/images/logo-light-bg.svg';
import type { ResolvedTheme } from '@/theme';

const GITHUB_URL = 'https://github.com/codysechelski/codys-dev-tools-two';
// Left out of the enterprise edition, which IT departments deploy to managed machines, and the Mac
// App Store build, where tips must go through In-App Purchase (see src/edition.ts). Kept out of the
// template so those builds drop the link and its text entirely.
const donationLink = SHOWS_DONATION_LINK ? { url: 'https://ko-fi.com/X2B128UDFL', label: 'Buy Me a Coffee' } : null;

const props = defineProps<{
  theme: ResolvedTheme;
  version: string;
}>();

// Set here rather than with v-if so builds other than the enterprise edition drop the label.
const editionLabel = IS_ENTERPRISE ? ' Enterprise' : '';
const logoSrc = computed(() => (props.theme === 'dark' ? logoForDarkBg : logoForLightBg));
</script>

<template>
  <div class="home-panel">
    <img :src="logoSrc" alt="Cody's Dev Tools" class="home-panel__logo" />
    <p class="home-panel__version">v{{ version }}{{ editionLabel }}</p>
    <p class="home-panel__blurb">
      A collection of developer tools that runs locally and never tracks or reads what you enter. Always open source, always ad-free.
    </p>
    <div class="home-panel__links">
      <a :href="GITHUB_URL" target="_blank" rel="noopener noreferrer" class="app-button app-button--secondary home-panel__link">
        <AppIcon name="github" />
        View on GitHub
      </a>
      <a v-if="donationLink" :href="donationLink.url" target="_blank" rel="noopener noreferrer" class="app-button app-button--secondary home-panel__link">
        <AppIcon name="mugHot" />
        {{ donationLink.label }}
      </a>
    </div>
    <p class="home-panel__hint">Select a tool from the sidebar to get started.</p>
  </div>
</template>
