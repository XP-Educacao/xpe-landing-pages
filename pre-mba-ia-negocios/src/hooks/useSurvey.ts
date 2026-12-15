import { useCallback, useState } from 'react';

export interface SurveyView {
  /** The final-step button is in the DOM. */
  readonly isVisible: boolean;
  /** Entrance animation: only when it unlocks DURING the visit, never on page load. */
  readonly isRevealing: boolean;
  /** Unlocked during this visit (drives the one-off screen-reader announcement). */
  readonly wasRevealed: boolean;
  readonly endReveal: () => void;
}

/**
 * Final-step button state, derived from `isUnlocked` (nothing is stored here). The first value
 * seen once the journey is ready is the baseline: opening the page with the step already
 * unlocked shows the button ready, without animation.
 */
export function useSurvey(isUnlocked: boolean, isReady: boolean): SurveyView {
  const [baseline, setBaseline] = useState<boolean | null>(isReady ? isUnlocked : null);
  const [isRevealing, setIsRevealing] = useState(false);
  const [wasRevealed, setWasRevealed] = useState(false);

  // Transition detected during render (React's pattern for state derived from new props).
  if (isReady && baseline === null) {
    setBaseline(isUnlocked);
  } else if (isReady && baseline !== isUnlocked) {
    setBaseline(isUnlocked);
    setIsRevealing(isUnlocked);
    setWasRevealed(isUnlocked);
  }

  const endReveal = useCallback(() => {
    setIsRevealing(false);
  }, []);

  return { isVisible: isReady && isUnlocked, isRevealing, wasRevealed, endReveal };
}
