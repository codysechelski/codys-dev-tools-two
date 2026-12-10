import { ref } from 'vue';

// When to ask for a Microsoft Store rating (that build only: gate callers on ASKS_FOR_RATING in
// src/edition.ts). Opening the app isn't enough: someone has to have used tools on several
// different days, over at least a week. The note only appears at launch, so it never interrupts
// work, and it stops for good once it's answered or has been ignored a few times. The counts stay
// in this copy's local storage, apart from settings.json, so resetting or syncing settings doesn't
// bring the note back.
export const RATING_MIN_DAYS_USED = 5;
export const RATING_MIN_DAYS_SINCE_FIRST_USE = 7;
export const RATING_MAX_TIMES_SHOWN = 3;

// The native Help menu item's id (electron/main.ts), which opens the store's review page.
export const RATE_APP_MENU_ID = 'menu-rate-app';

export interface RatingState {
  firstUsedOn: string | null;
  lastUsedOn: string | null;
  daysUsed: number;
  timesShown: number;
  answered: boolean;
}

const LOCAL_STORAGE_KEY = 'codys-dev-tools:rating';
const DAY_MS = 24 * 60 * 60 * 1000;

export const ratingNoteVisible = ref(false);

// The user's calendar day as YYYY-MM-DD, so days change at their midnight rather than UTC's.
function localDay(now: Date): string {
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
}

function toDay(value: unknown): string | null {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value)) ? value : null;
}

function toCount(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

export function loadRatingState(): RatingState {
  let raw: Partial<Record<keyof RatingState, unknown>> = {};
  try {
    raw = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY) ?? '{}') ?? {};
  } catch {
    // Unreadable: start counting again.
  }
  return {
    firstUsedOn: toDay(raw.firstUsedOn),
    lastUsedOn: toDay(raw.lastUsedOn),
    daysUsed: toCount(raw.daysUsed),
    timesShown: toCount(raw.timesShown),
    answered: raw.answered === true,
  };
}

// Returns whether the state was saved.
function saveRatingState(state: RatingState): boolean {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function shouldAskForRating(state: RatingState, now = new Date()): boolean {
  if (state.answered || state.timesShown >= RATING_MAX_TIMES_SHOWN) return false;
  if (state.daysUsed < RATING_MIN_DAYS_USED || !state.firstUsedOn) return false;

  const daysSinceFirstUse = (Date.parse(localDay(now)) - Date.parse(state.firstUsedOn)) / DAY_MS;
  return daysSinceFirstUse >= RATING_MIN_DAYS_SINCE_FIRST_USE;
}

// Counts today as a day of use, once.
export function recordToolUse(now = new Date()): void {
  const state = loadRatingState();
  const today = localDay(now);
  if (state.lastUsedOn === today) return;

  saveRatingState({ ...state, firstUsedOn: state.firstUsedOn ?? today, lastUsedOn: today, daysUsed: state.daysUsed + 1 });
}

// Call once at launch.
export function askForRatingIfDue(now = new Date()): void {
  const state = loadRatingState();
  if (!shouldAskForRating(state, now)) return;

  // If it can't be remembered, don't ask: the note would come back at every launch.
  ratingNoteVisible.value = saveRatingState({ ...state, timesShown: state.timesShown + 1 });
}

// Rated or dismissed: either way, never ask again.
export function answerRating(): void {
  ratingNoteVisible.value = false;
  saveRatingState({ ...loadRatingState(), answered: true });
}
