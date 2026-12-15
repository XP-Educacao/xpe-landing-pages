import { ArrowUpRight, GraduationCap } from 'lucide-react';
import { useId } from 'react';

import { uiText } from '@/content/ui-text.ts';
import type { Survey } from '@/domain/types.ts';
import { cn } from '@/lib/cn.ts';

/** Last animation of the entrance (the sheen), or the fade that replaces it on reduced motion. */
const REVEAL_END_ANIMATIONS = new Set(['survey-sheen', 'reward-fade']);

const BUTTON_CLASS =
  'survey-button flex w-full items-center gap-3 rounded-full py-2 pr-5 pl-2 text-left text-ink-950 sm:w-auto';

interface SurveyButtonProps {
  readonly survey: Survey;
  readonly isRevealing: boolean;
  readonly onRevealEnd: () => void;
}

/**
 * Final step of the journey, under the card carousel: shown once every lesson is watched and the
 * discount was accessed. Short call to action inside the pill; the details appear in a frosted
 * card on hover/keyboard focus (desktop) or right under the button (touch screens).
 * Styles and animations: `.survey*` in index.css.
 */
export function SurveyButton({ survey, isRevealing, onRevealEnd }: SurveyButtonProps) {
  const infoId = useId();
  const hasLink = survey.url !== null;

  const content = (
    <>
      <span className="survey-icon grid size-10 shrink-0 place-items-center rounded-full">
        <GraduationCap aria-hidden="true" className="size-5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        {survey.eyebrow && (
          <span className="text-[11px] leading-tight font-semibold tracking-[0.06em] text-brand-700 uppercase">
            {survey.eyebrow}
          </span>
        )}
        <span
          className={cn(
            'text-[15px] leading-snug font-semibold tracking-[-0.01em]',
            !hasLink && 'text-neutral-600',
          )}
        >
          {hasLink ? survey.label : survey.pendingLabel}
        </span>
      </span>
      {hasLink && <ArrowUpRight aria-hidden="true" className="survey-arrow size-4 shrink-0" />}
    </>
  );

  return (
    <div
      data-survey=""
      onAnimationEnd={(event) => {
        if (REVEAL_END_ANIMATIONS.has(event.animationName)) onRevealEnd();
      }}
      className={cn(
        'survey relative flex w-full flex-col items-start gap-2 sm:w-fit',
        isRevealing && 'survey-reveal',
      )}
    >
      {survey.url !== null ? (
        <a
          href={survey.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-describedby={infoId}
          className={BUTTON_CLASS}
        >
          {content}
          <span className="sr-only">{uiText.materials.opensInNewTab}</span>
        </a>
      ) : (
        <button
          type="button"
          aria-disabled="true"
          aria-describedby={infoId}
          className={BUTTON_CLASS}
        >
          {content}
        </button>
      )}
      {/* Read by screen readers through aria-describedby (so it is not read twice). */}
      <div
        id={infoId}
        aria-hidden="true"
        className="survey-info max-w-md text-sm leading-relaxed text-neutral-600"
      >
        <p className="font-semibold text-ink-950">{survey.title}</p>
        <p className="mt-1">{survey.description}</p>
      </div>
    </div>
  );
}
