import { useCallback, useState } from 'react';

import type { Clock } from '@/services/clock.ts';
import type { ProgressRepository } from '@/services/progress/ProgressRepository.ts';

/**
 * Whether the learner already clicked the discount link of the reward card ("acessou o
 * desconto"). Saved in the browser through the progress repository, so it survives reloads.
 */
export function useRewardAccess(repository: ProgressRepository, journeyId: string, clock: Clock) {
  const [accessedAt, setAccessedAt] = useState<string | null>(() =>
    repository.loadRewardAccess(journeyId),
  );

  const markAccessed = useCallback(() => {
    if (accessedAt !== null) return; // keep the first access
    const now = clock.now().toISOString();
    repository.saveRewardAccess(journeyId, now);
    setAccessedAt(now);
  }, [accessedAt, clock, journeyId, repository]);

  return { hasAccessed: accessedAt !== null, markAccessed };
}
