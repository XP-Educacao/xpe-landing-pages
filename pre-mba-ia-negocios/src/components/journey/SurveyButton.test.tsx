// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Survey } from '@/domain/types.ts';

import { SurveyButton } from './SurveyButton.tsx';

afterEach(cleanup);

/**
 * jsdom has no AnimationEvent, so React listens to the prefixed "webkitAnimationEnd" there.
 * Dispatch both forms (React handles exactly one), carrying the animation name like browsers do.
 */
function fireAnimationEnd(element: Element, animationName: string) {
  for (const type of ['animationend', 'webkitAnimationEnd']) {
    const event = new Event(type, { bubbles: true });
    Object.defineProperty(event, 'animationName', { value: animationName });
    fireEvent(element, event);
  }
}

const survey: Survey = {
  enabled: true,
  eyebrow: 'Aulas concluídas',
  label: 'Responder pesquisa e gerar certificado',
  title: 'Você concluiu as aulas!',
  description: 'Conclua com uma pesquisa e gere o seu certificado.',
  url: 'https://exemplo.com/pesquisa',
  pendingLabel: 'Pesquisa em breve',
  announce: 'Último passo liberado.',
};

describe('<SurveyButton />', () => {
  it('opens the survey in a new tab, described by the hover details', () => {
    render(<SurveyButton survey={survey} isRevealing={false} onRevealEnd={() => {}} />);
    const link = screen.getByRole('link', { name: /Responder pesquisa e gerar certificado/ });
    expect(link.getAttribute('href')).toBe('https://exemplo.com/pesquisa');
    expect(link.getAttribute('target')).toBe('_blank');
    const details = document.getElementById(link.getAttribute('aria-describedby') ?? '');
    expect(details?.textContent).toContain('Você concluiu as aulas!');
    expect(details?.textContent).toContain('gere o seu certificado');
  });

  it('shows the pending label, not clickable, while the survey link is empty', () => {
    render(
      <SurveyButton survey={{ ...survey, url: null }} isRevealing={false} onRevealEnd={() => {}} />,
    );
    expect(screen.queryByRole('link')).toBeNull();
    const button = screen.getByRole('button', { name: /Pesquisa em breve/ });
    expect(button.getAttribute('aria-disabled')).toBe('true');
  });

  it('runs the entrance once and reports when it ends', () => {
    const onRevealEnd = vi.fn();
    const { container } = render(
      <SurveyButton survey={survey} isRevealing onRevealEnd={onRevealEnd} />,
    );
    const wrapper = container.querySelector('[data-survey]');
    expect(wrapper?.classList.contains('survey-reveal')).toBe(true);
    fireAnimationEnd(wrapper!, 'survey-in');
    expect(onRevealEnd).not.toHaveBeenCalled();
    fireAnimationEnd(wrapper!, 'survey-sheen');
    expect(onRevealEnd).toHaveBeenCalledTimes(1);
  });
});
