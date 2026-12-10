import { mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS } from '@/settings';

// Every other test runs as the directly distributed consumer edition (no build-time define); this
// file swaps in each store distribution to cover what it removes.
const edition = vi.hoisted(() => ({
  APP_EDITION: 'consumer',
  IS_ENTERPRISE: false,
  APP_DISTRIBUTION: 'mas',
  IS_STORE_BUILD: true,
  CHECKS_FOR_UPDATES: false,
  SHOWS_DONATION_LINK: true,
  ASKS_FOR_RATING: false,
}));
vi.mock('@/edition', () => edition);

async function mountHomePanel() {
  const { default: HomePanel } = await import('@/components/HomePanel.vue');
  return mount(HomePanel, { props: { theme: 'dark', version: '1.2.3' } });
}

async function mountSettings() {
  const { default: Settings } = await import('@/tools/Settings.vue');
  return mount(Settings, {
    props: {
      themeMode: 'system',
      isElectron: true,
      settingsPath: '/tmp/settings.json',
      isCustomSettingsLocation: false,
      settingsLocationWarning: '',
      rememberToolInput: 'never',
      hasSavedToolData: false,
      settings: { ...DEFAULT_SETTINGS },
    },
  });
}

async function openHelpMenu() {
  const { default: CustomTitleBar } = await import('@/components/CustomTitleBar.vue');
  const wrapper = mount(CustomTitleBar, { props: { themeMode: 'dark', theme: 'dark' } });
  await wrapper.findAll('.app-titlebar__menu-button').find((button) => button.text() === 'Help')?.trigger('click');
  return wrapper.find('.app-titlebar__dropdown');
}

const RATING_KEY = 'codys-dev-tools:rating';
const usedForAWhile = { firstUsedOn: '2020-01-01', lastUsedOn: '2020-01-09', daysUsed: 5, timesShown: 0, answered: false };

describe.each([
  { distribution: 'mas', showsDonationLink: false, asksForRating: false },
  { distribution: 'msstore', showsDonationLink: true, asksForRating: true },
])('$distribution store build', ({ distribution, showsDonationLink, asksForRating }) => {
  beforeEach(() => {
    vi.resetModules();
    edition.APP_DISTRIBUTION = distribution;
    edition.SHOWS_DONATION_LINK = showsDonationLink;
    edition.ASKS_FOR_RATING = asksForRating;
    localStorage.clear();
  });

  afterEach(() => {
    delete (window as { codyDevTools?: unknown }).codyDevTools;
    localStorage.clear();
  });

  it(`${showsDonationLink ? 'keeps' : 'leaves off'} the Buy Me a Coffee link without an edition label`, async () => {
    const wrapper = await mountHomePanel();

    expect(wrapper.find('a[href*="ko-fi.com"]').exists()).toBe(showsDonationLink);
    expect(wrapper.text()).toContain('View on GitHub');
    expect(wrapper.find('.home-panel__version').text()).toBe('v1.2.3');
  });

  it('hides the Updates section in Settings', async () => {
    const wrapper = await mountSettings();

    expect(wrapper.text()).not.toContain('Automatically check for updates');
    expect(wrapper.text()).toContain('Settings File');
  });

  it('leaves Check for Updates out of the Windows Help menu', async () => {
    const dropdown = await openHelpMenu();

    expect(dropdown.text()).toContain('About');
    expect(dropdown.text()).not.toContain('Check for Updates');
  });

  it(`${asksForRating ? 'offers' : 'leaves off'} rating from the Windows Help menu`, async () => {
    const dropdown = await openHelpMenu();

    expect(dropdown.text().includes('Rate in the Microsoft Store')).toBe(asksForRating);
  });

  it(`${asksForRating ? 'asks' : 'never asks'} for a rating at launch after real use`, async () => {
    localStorage.setItem(RATING_KEY, JSON.stringify(usedForAWhile));
    const { default: App } = await import('@/App.vue');
    const wrapper = mount(App);
    await wrapper.vm.$nextTick();

    expect(wrapper.find('.app-notice').exists()).toBe(asksForRating);
  });

  it(`${asksForRating ? 'counts' : "doesn't count"} days of tool use`, async () => {
    const { default: App } = await import('@/App.vue');
    const wrapper = mount(App);
    await wrapper.find('.sidebar__settings-button').trigger('click');
    expect(localStorage.getItem(RATING_KEY)).toBeNull();

    await wrapper.find('.tool-nav__item-button').trigger('click');
    expect(JSON.parse(localStorage.getItem(RATING_KEY) ?? '{}').daysUsed).toBe(asksForRating ? 1 : undefined);
  });
});

describe('Microsoft Store rating', () => {
  beforeEach(() => {
    vi.resetModules();
    edition.APP_DISTRIBUTION = 'msstore';
    edition.ASKS_FOR_RATING = true;
    localStorage.setItem(RATING_KEY, JSON.stringify(usedForAWhile));
  });

  afterEach(() => {
    delete (window as { codyDevTools?: unknown }).codyDevTools;
    localStorage.clear();
  });

  async function mountAppWithNote(platform = 'linux') {
    const triggerMenuAction = vi.fn();
    const { default: App } = await import('@/App.vue');
    const wrapper = mount(App);
    // Added after mounting: only the menu bridge matters here, not settings loading.
    window.codyDevTools = { platform, triggerMenuAction } as unknown as NonNullable<Window['codyDevTools']>;
    await wrapper.vm.$nextTick();
    return { wrapper, triggerMenuAction };
  }

  const isAnswered = () => JSON.parse(localStorage.getItem(RATING_KEY) ?? '{}').answered;

  it('opens the review page and stops asking once rated', async () => {
    const { wrapper, triggerMenuAction } = await mountAppWithNote();
    await wrapper.find('.app-notice .app-button--primary').trigger('click');

    expect(triggerMenuAction).toHaveBeenCalledWith('menu-rate-app');
    expect(wrapper.find('.app-notice').exists()).toBe(false);
    expect(isAnswered()).toBe(true);
  });

  it('stops asking once dismissed, without opening anything', async () => {
    const { wrapper, triggerMenuAction } = await mountAppWithNote();
    await wrapper.find('.app-notice [aria-label^="Dismiss"]').trigger('click');

    expect(triggerMenuAction).not.toHaveBeenCalled();
    expect(wrapper.find('.app-notice').exists()).toBe(false);
    expect(isAnswered()).toBe(true);
  });

  it('counts rating from the Help menu as an answer', async () => {
    const triggerMenuAction = vi.fn();
    window.codyDevTools = { triggerMenuAction } as unknown as NonNullable<Window['codyDevTools']>;
    const dropdown = await openHelpMenu();
    await dropdown.findAll('button').find((button) => button.text().includes('Rate in'))?.trigger('click');

    expect(triggerMenuAction).toHaveBeenCalledWith('menu-rate-app');
    expect(isAnswered()).toBe(true);
  });
});
