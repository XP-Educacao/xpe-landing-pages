/**
 * Escolha do polo: painel de polos (#polosDisponiveis, montado em polos-panel.mjs) e área do
 * Google Forms (#formulario).
 * form.show: false esconde a área do formulário inteira (título, texto e formulário/espaço reservado).
 * poloSection.note vazio ('') esconde a observação do fim da seção.
 */
import polosPanel from './polos-panel.mjs';

export default function poloSection(c) {
  const t = c.cfg.poloSection;
  const form = c.cfg.form;
  const formArea =
    form.show === false
      ? []
      : [
          '<div class="embed-frame" id="formulario">',
          `<div class="embed-heading"><h3>${c.text(t.formTitle)}</h3><p class="muted">${c.text(t.formText)}</p></div>\n`,
          `<div id="googleFormContainer" data-form-embed-url="${c.url(form.embedUrl)}" data-form-title="${c.attr(form.iframeTitle)}">`,
          '<div class="embed-placeholder">',
          c.svg('formulario', 'viewBox="0 0 24 24" aria-hidden="true"'),
          `<strong>${c.text(form.placeholderTitle)}</strong>`,
          `<p>${c.text(form.placeholderText)}</p>`,
          `<code>${c.text(form.placeholderCode)}</code>`,
          '</div></div></div>\n',
        ];
  return [
    '<section class="section" id="polo">',
    `<span class="tag">${c.text(t.tag)}</span>`,
    `<h2 style="margin-top:12px">${c.text(t.title)}</h2>`,
    `<p class="muted">${c.text(t.text)}</p>\n`,
    `${polosPanel(c, { id: 'polosDisponiveis' })}\n`,
    ...formArea,
    t.note ? `<p class="hint" style="margin-top:12px">${c.text(t.note)}</p>` : '',
    '</section>\n',
  ].join('');
}
