import type { LessonStatus } from './types.ts';

export interface SurveyUnlockInput {
  /** `survey.enabled` in course.json. */
  readonly enabled: boolean;
  /**
   * The reward card has a clickable discount link: then the learner must also have clicked it
   * ("acessou o desconto"). Without a link there is nothing to click, so it is not required.
   */
  readonly requiresRewardAccess: boolean;
  /** The learner already clicked the discount link (saved in the browser). */
  readonly rewardAccessed: boolean;
}

/**
 * The final step (survey → certificate) is DERIVED, never stored: every lesson watched and,
 * when the reward link exists, the discount already accessed.
 */
export function isSurveyUnlocked(
  statuses: readonly LessonStatus[],
  { enabled, requiresRewardAccess, rewardAccessed }: SurveyUnlockInput,
): boolean {
  if (!enabled || statuses.length === 0) return false;
  if (!statuses.every((status) => status === 'completed')) return false;
  return !requiresRewardAccess || rewardAccessed;
}
