/**
 * Painel de polos (sanfona "Consultar os polos disponíveis e endereços"): título, introdução e
 * os cartões dos polos da página (catálogo ou seleção em page.config.mjs).
 * Usado na seção de polos, com id="polosDisponiveis", e dentro das respostas do FAQ marcadas
 * com showPolos: true, sem id (um id não pode se repetir na página; os links #polosDisponiveis
 * continuam levando ao painel da seção). Abre e fecha animado pelo src/scripts/page.js.
 */
export default function polosPanel(c, { id } = {}) {
  const t = c.cfg.poloSection;
  const polos = c.cfg.polos.map(
    (polo) =>
      `<div class="polo-item"><strong>${c.plain(polo.city)} · ${c.plain(polo.state)}</strong><address>${c.plain(polo.address)}</address></div>`,
  );
  return [
    `<details class="polos-panel"${id ? ` id="${id}"` : ''}><summary><span>${c.text(t.panelTitle)}</span></summary>`,
    `<p class="polos-intro">${c.text(t.panelIntro)}</p>`,
    `<div class="polo-list">${polos.join('')}</div></details>`,
  ].join('');
}
