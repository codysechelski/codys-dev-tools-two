import { beforeEach, describe, expect, it } from 'vitest';
import { answerRating, askForRatingIfDue, loadRatingState, ratingNoteVisible, recordToolUse, shouldAskForRating, type RatingState } from './rating';

const KEY = 'codys-dev-tools:rating';
const day = (date: number, hour = 12) => new Date(2026, 0, date, hour);
const used: RatingState = { firstUsedOn: '2026-01-01', lastUsedOn: '2026-01-08', daysUsed: 5, timesShown: 0, answered: false };

beforeEach(() => {
  localStorage.clear();
  ratingNoteVisible.value = false;
});

describe('recordToolUse', () => {
  it('counts each calendar day once', () => {
    recordToolUse(day(1, 0));
    recordToolUse(day(1, 23));
    recordToolUse(day(2, 0));

    expect(loadRatingState()).toMatchObject({ firstUsedOn: '2026-01-01', lastUsedOn: '2026-01-02', daysUsed: 2 });
  });
});

describe('shouldAskForRating', () => {
  it('asks after 5 days of use, at least 7 days after the first', () => {
    expect(shouldAskForRating(used, day(8, 0))).toBe(true);
  });

  it('waits for both', () => {
    expect(shouldAskForRating({ ...used, daysUsed: 4 }, day(20))).toBe(false);
    expect(shouldAskForRating(used, day(7, 23))).toBe(false);
  });

  it('never asks again once answered or ignored three times', () => {
    expect(shouldAskForRating({ ...used, answered: true }, day(20))).toBe(false);
    expect(shouldAskForRating({ ...used, timesShown: 3 }, day(20))).toBe(false);
  });
});

describe('askForRatingIfDue', () => {
  it('shows the note and counts the showing', () => {
    localStorage.setItem(KEY, JSON.stringify(used));
    askForRatingIfDue(day(9));

    expect(ratingNoteVisible.value).toBe(true);
    expect(loadRatingState().timesShown).toBe(1);

    answerRating();
    expect(ratingNoteVisible.value).toBe(false);
    askForRatingIfDue(day(10));
    expect(ratingNoteVisible.value).toBe(false);
  });

  it.each(['not json', 'null', '{"daysUsed":"5","firstUsedOn":"nope"}'])('starts over from unreadable data: %s', (raw) => {
    localStorage.setItem(KEY, raw);
    askForRatingIfDue(day(20));

    expect(ratingNoteVisible.value).toBe(false);
    expect(loadRatingState().daysUsed).toBe(0);
  });
});
