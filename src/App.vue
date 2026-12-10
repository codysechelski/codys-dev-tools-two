<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch, watchEffect } from 'vue';
import { APP_VERSION } from '@/appInfo';
import AppIcon from '@/components/AppIcon.vue';
import AppSidebar from '@/components/AppSidebar.vue';
import CustomTitleBar from '@/components/CustomTitleBar.vue';
import { resolveTheme } from '@/theme';
import { DEFAULT_SETTINGS, loadSettingsFromLocalStorage, saveSettingsToLocalStorage, type AppSettings, type RememberToolInput } from '@/settings';
import { clearAllToolState, hasStoredToolState, initToolState, setRememberToolInputMode, toolStateMode } from '@/toolState';
import { applyFormatterDefaults } from '@/formatterDefaults';
import HomePanel from '@/components/HomePanel.vue';
import RatingNote from '@/components/RatingNote.vue';
import UpdateBanner from '@/components/UpdateBanner.vue';
import { ASKS_FOR_RATING, CHECKS_FOR_UPDATES } from '@/edition';
import { askForRatingIfDue, ratingNoteVisible, recordToolUse } from '@/rating';
import { allTools, attributionsTool, settingsTool, tools } from '@/tools/registry';

const selectedToolId = ref<string | null>(null);
const selectedTool = computed(() => allTools.find((tool) => tool.id === selectedToolId.value) ?? null);
const platform = window.codyDevTools?.platform ?? 'web';
const isElectron = Boolean(window.codyDevTools?.isElectron);
// shallowRef, not ref: every update below fully reassigns settings.value (never mutates a
// nested property in place), and a deep ref would wrap pinnedToolIds in a reactive Proxy that
// ipcRenderer.invoke's structured-clone step can't serialize — persistSettings would throw
// "An object could not be cloned" every time, silently, since it's called via `void` from a
// watcher (see the themeMode watch below).
const settings = shallowRef<AppSettings>({ ...DEFAULT_SETTINGS });
const settingsPath = ref('');
const isCustomSettingsLocation = ref(false);
const settingsLocationWarning = ref('');
const themeMode = computed(() => settings.value.themeMode);
const rememberToolInput = computed(() => settings.value.rememberToolInput);
const hasSavedToolData = computed(() => hasStoredToolState());
const systemPrefersDark = ref(true);
const updateNotice = ref<UpdateNotice | null>(null);
// The enterprise edition and store builds have no updater, so they leave the banner out entirely
// (see src/edition.ts). Chosen here rather than with v-if so the bundler can drop the component.
const updateBanner = CHECKS_FOR_UPDATES ? UpdateBanner : null;
// Microsoft Store build only, left out of the others the same way.
const ratingNote = ASKS_FOR_RATING ? { component: RatingNote, visible: ratingNoteVisible } : null;
const showsRatingNote = computed(() => ratingNote?.visible.value ?? false);
const activeTheme = computed(() => resolveTheme(themeMode.value, systemPrefersDark.value));
let mediaQuery: MediaQueryList | null = null;
let isLoadingSettings = false;

watchEffect(() => {
  document.body.dataset.theme = activeTheme.value;
});

watch(themeMode, (mode) => {
  window.codyDevTools?.notifyThemeChanged?.(mode);
  if (isLoadingSettings) return;

  void persistSettings();
});

watch(settings, applyFormatterDefaults, { immediate: true, deep: true });

onMounted(async () => {
  if (ASKS_FOR_RATING) askForRatingIfDue();

  window.codyDevTools?.onSetTheme?.((mode) => {
    settings.value = { ...settings.value, themeMode: mode };
  });

  window.codyDevTools?.onNavigateHome?.(() => selectTool(null));
  window.codyDevTools?.onNavigateSettings?.(() => selectTool(settingsTool.id));
  if (CHECKS_FOR_UPDATES) {
    window.codyDevTools?.onUpdateNotice?.((notice) => {
      updateNotice.value = notice;
    });
  }

  mediaQuery = window.matchMedia?.('(prefers-color-scheme: dark)') ?? null;
  if (mediaQuery) {
    systemPrefersDark.value = mediaQuery.matches;
    mediaQuery.addEventListener('change', updateSystemTheme);
  }

  void initToolState(isElectron);

  isLoadingSettings = true;
  if (isElectron) {
    const result = await window.codyDevTools!.loadSettings();
    settings.value = result.settings;
    settingsPath.value = result.settingsPath;
    isCustomSettingsLocation.value = result.isCustomLocation;
    settingsLocationWarning.value = result.warning ?? '';
  } else {
    settings.value = loadSettingsFromLocalStorage();
  }
  toolStateMode.value = settings.value.rememberToolInput;
  isLoadingSettings = false;
});

onBeforeUnmount(() => {
  mediaQuery?.removeEventListener('change', updateSystemTheme);
  delete document.body.dataset.theme;
});

function selectTool(toolId: string | null): void {
  selectedToolId.value = toolId;
  if (ASKS_FOR_RATING && tools.some((tool) => tool.id === toolId)) recordToolUse();
}

function updateSystemTheme(event: MediaQueryListEvent): void {
  systemPrefersDark.value = event.matches;
}

function setThemeMode(mode: AppSettings['themeMode']): void {
  settings.value = { ...settings.value, themeMode: mode };
}

async function setRememberToolInput(mode: RememberToolInput): Promise<void> {
  await setRememberToolInputMode(mode, isElectron);
  settings.value = { ...settings.value, rememberToolInput: mode };
  await persistSettings();
}

async function clearSavedToolData(): Promise<void> {
  await clearAllToolState(isElectron);
}

async function updateSetting(patch: Partial<AppSettings>): Promise<void> {
  settings.value = { ...settings.value, ...patch };
  await persistSettings();
}

async function togglePin(toolId: string): Promise<void> {
  const pinnedToolIds = settings.value.pinnedToolIds.includes(toolId)
    ? settings.value.pinnedToolIds.filter((id) => id !== toolId)
    : [...settings.value.pinnedToolIds, toolId];
  settings.value = { ...settings.value, pinnedToolIds };
  await persistSettings();
}

async function resetSettings(): Promise<void> {
  settings.value = { ...DEFAULT_SETTINGS };
  await persistSettings();
}

async function persistSettings(): Promise<void> {
  if (isElectron) {
    // The spread isn't strictly needed now that settings is a shallowRef (settings.value is
    // already a plain object), but it's a cheap guard against this becoming unsendable again.
    const result = await window.codyDevTools!.saveSettings({ ...settings.value });
    settingsPath.value = result.settingsPath;
  } else {
    saveSettingsToLocalStorage(settings.value);
  }
}

async function chooseSettingsLocation(): Promise<void> {
  const result = await window.codyDevTools?.chooseSettingsDirectory?.();
  if (!result) return;

  settingsPath.value = result.settingsPath;
  isCustomSettingsLocation.value = result.isCustomLocation;
  settingsLocationWarning.value = result.warning ?? '';
  await persistSettings();
}

async function resetSettingsLocation(): Promise<void> {
  const result = await window.codyDevTools?.resetSettingsDirectory?.();
  if (!result) return;

  settingsPath.value = result.settingsPath;
  isCustomSettingsLocation.value = result.isCustomLocation;
  settingsLocationWarning.value = result.warning ?? '';
  await persistSettings();
}

function dismissUpdateBanner(): void {
  updateNotice.value = null;
}
</script>

<template>
  <CustomTitleBar v-if="platform === 'win32'" :theme-mode="themeMode" :theme="activeTheme" />
  <main class="app-shell" :data-platform="platform" :data-theme="activeTheme">
    <div class="window-drag-region" aria-hidden="true" />

    <AppSidebar
      :tools="tools"
      :selected-tool-id="selectedToolId"
      :version="APP_VERSION"
      :attributions-tool-id="attributionsTool.id"
      :settings-tool-id="settingsTool.id"
      :pinned-tool-ids="settings.pinnedToolIds"
      :density="settings.sidebarDensity"
      @select-tool="selectTool"
      @toggle-pin="togglePin"
    />

    <section class="workspace">
      <header v-if="selectedTool" class="tool-screen-header">
        <div>
          <h1><AppIcon class="tool-screen-header__icon" :name="selectedTool.icon" />{{ selectedTool.name }}</h1>
          <p>{{ selectedTool.instructions ?? selectedTool.description }}</p>
        </div>
      </header>

      <component
        :is="selectedTool.component"
        v-if="selectedTool"
        :theme-mode="themeMode"
        :is-electron="isElectron"
        :settings-path="settingsPath"
        :is-custom-settings-location="isCustomSettingsLocation"
        :settings-location-warning="settingsLocationWarning"
        :remember-tool-input="rememberToolInput"
        :has-saved-tool-data="hasSavedToolData"
        :settings="settings"
        @set-theme="setThemeMode"
        @choose-settings-location="chooseSettingsLocation"
        @reset-settings-location="resetSettingsLocation"
        @set-remember-tool-input="setRememberToolInput"
        @clear-saved-tool-data="clearSavedToolData"
        @update-setting="updateSetting"
        @reset-settings="resetSettings"
      />
      <HomePanel v-else :theme="activeTheme" :version="APP_VERSION" />
    </section>

    <component :is="updateBanner" v-if="updateBanner && updateNotice" :notice="updateNotice" @dismiss="dismissUpdateBanner" />
    <component :is="ratingNote.component" v-if="ratingNote && showsRatingNote" />
  </main>
</template>
