import { describe, expect, it } from 'vitest';

import { isSurveyUnlocked, type SurveyUnlockInput } from './survey.ts';
import type { LessonStatus } from './types.ts';

const ALL_WATCHED: LessonStatus[] = ['completed', 'completed', 'completed'];
const ACCESSED: SurveyUnlockInput = {
  enabled: true,
  requiresRewardAccess: true,
  rewardAccessed: true,
};

describe('isSurveyUnlocked', () => {
  it('unlocks once every lesson is watched and the discount was accessed', () => {
    expect(isSurveyUnlocked(ALL_WATCHED, ACCESSED)).toBe(true);
  });

  it('waits for every lesson to be watched (open or in progress is not enough)', () => {
    expect(isSurveyUnlocked(['completed', 'in_progress', 'completed'], ACCESSED)).toBe(false);
    expect(isSurveyUnlocked(['completed', 'available', 'completed'], ACCESSED)).toBe(false);
    expect(isSurveyUnlocked(['completed', 'locked', 'completed'], ACCESSED)).toBe(false);
  });

  it('waits for the discount click when the reward link exists', () => {
    expect(isSurveyUnlocked(ALL_WATCHED, { ...ACCESSED, rewardAccessed: false })).toBe(false);
  });

  it('does not require the click when there is no discount link to click', () => {
    expect(
      isSurveyUnlocked(ALL_WATCHED, {
        ...ACCESSED,
        requiresRewardAccess: false,
        rewardAccessed: false,
      }),
    ).toBe(true);
  });

  it('stays hidden when disabled or while the journey is loading (no lessons yet)', () => {
    expect(isSurveyUnlocked(ALL_WATCHED, { ...ACCESSED, enabled: false })).toBe(false);
    expect(isSurveyUnlocked([], ACCESSED)).toBe(false);
  });
});
