/**
 * Perguntas frequentes (sanfonas <details>). Um item com showPolos: true mostra, abaixo da
 * resposta, uma cópia do painel de polos (o mesmo da seção de polos, ver polos-panel.mjs).
 */
import polosPanel from './polos-panel.mjs';

export default function faq(c) {
  const t = c.cfg.faq;
  const items = t.items.map(
    (item) =>
      `<details><summary>${c.text(item.question)}</summary><p>${c.text(item.answer)}</p>${item.showPolos ? polosPanel(c) : ''}</details>`,
  );
  return `<section class="section" id="faq"><h2>${c.text(t.title)}</h2>${items.join('')}</section>\n`;
}
