/*
 * Comportamentos do hub (melhoria progressiva: sem JavaScript, a página funciona e o acordeão
 * abre e fecha normalmente; só a busca fica escondida).
 *
 * 1. Ramificações: um link para #ramo-… (etiqueta do card ou resultado da busca) abre o
 *    acordeão daquela ramificação e rola até ele.
 * 2. Busca: o índice é montado a partir do próprio HTML (times, ramificações e destaques).
 *    Compara o COMEÇO de cada palavra, sem acentos: "lider" acha Liderança; "ti" acha a
 *    sigla TI, mas não "investimentos". Os resultados aparecem logo abaixo da caixa.
 *    Teclado: "/" foca a busca · setas percorrem os resultados · Esc limpa · Enter abre o
 *    resultado quando sobra só um (com mais de um, leva ao primeiro da lista).
 *
 * O script não acessa a página do D2L (window.top/parent), não insere HTML cru e não chama
 * nenhum endereço externo.
 */
(() => {
  'use strict';

  /* ── 1. Abrir a ramificação pelo endereço (#ramo-…) ─────────────────────── */
  function openBranch(id) {
    const target = id ? document.getElementById(id) : null;
    if (!(target instanceof HTMLDetailsElement)) return false;
    target.open = true;
    target.scrollIntoView({ block: 'start' });
    target.querySelector('summary')?.focus({ preventScroll: true });
    return true;
  }

  const idFromHash = (hash) => {
    try {
      return decodeURIComponent((hash || '').replace(/^#/, ''));
    } catch {
      return '';
    }
  };

  /* Clique numa etiqueta ou resultado: abre mesmo quando o endereço já era esse (sem hashchange). */
  document.addEventListener('click', (event) => {
    const link = event.target instanceof Element ? event.target.closest('a[href^="#ramo-"]') : null;
    if (link) openBranch(idFromHash(link.getAttribute('href')));
  });
  window.addEventListener('hashchange', () => openBranch(idFromHash(location.hash)));
  if (location.hash) openBranch(idFromHash(location.hash));

  /* ── 2. Busca ────────────────────────────────────────────────────────────── */
  const MAX_RESULTS = 12;
  const area = document.querySelector('[data-busca-area]');
  const input = document.getElementById('busca-times');
  const panel = document.querySelector('[data-busca-painel]');
  const list = document.querySelector('[data-busca-lista]');
  const empty = document.querySelector('[data-busca-vazio]');
  const emptyTerm = document.querySelector('[data-busca-termo]');
  const status = document.getElementById('busca-status');
  if (!area || !input || !panel || !list) return;

  /* Mesma regra de normalizeSearch() em tools/lib/text.mjs. */
  const normalize = (text) =>
    text
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLocaleLowerCase('pt-BR')
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();

  const linkInfo = (anchor) => (anchor ? { href: anchor.href, target: anchor.target, rel: anchor.rel } : null);

  /* Índice, na ordem da página: times, depois ramificações e destaques de cada seção. */
  const entries = [];
  for (const team of document.querySelectorAll('#lista-times > li[data-busca]')) {
    entries.push({
      name: team.dataset.nome || '',
      context: 'Time',
      link: linkInfo(team.querySelector('a.time__link')),
      words: ` ${team.dataset.busca || ''}`,
    });
  }
  for (const branch of document.querySelectorAll('details[data-ramo]')) {
    entries.push({
      name: branch.dataset.nome || '',
      context: branch.dataset.contexto || '',
      link: { href: `#${branch.id}`, target: '', rel: '' },
      words: ` ${branch.dataset.busca || ''}`,
    });
  }
  for (const highlight of document.querySelectorAll('[data-destaque]')) {
    entries.push({
      name: highlight.dataset.nome || '',
      context: highlight.dataset.contexto || '',
      link: linkInfo(highlight.querySelector('a.destaque')),
      words: ` ${highlight.dataset.busca || ''}`,
    });
  }
  const emBreve = document.querySelector('.time__selo, .destaque__selo')?.textContent || 'Em breve';

  function arrowIcon() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', 'M5 12h14m-5.5-5.5L19 12l-5.5 5.5');
    for (const [key, value] of Object.entries({ fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })) {
      path.setAttribute(key, value);
    }
    svg.append(path);
    return svg;
  }

  function span(className, text) {
    const element = document.createElement('span');
    element.className = className;
    element.textContent = text;
    return element;
  }

  /** Um resultado: link (mesmo destino e mesma forma de abrir da página) ou "em breve". */
  function renderResult(entry) {
    const item = document.createElement('li');
    let row;
    if (entry.link) {
      row = document.createElement('a');
      row.href = entry.link.href;
      if (entry.link.target) row.target = entry.link.target;
      if (entry.link.rel) row.rel = entry.link.rel;
      row.className = 'resultado';
      row.append(span('resultado__nome', entry.name), span('resultado__contexto', entry.context));
      const arrow = span('resultado__seta', '');
      arrow.append(arrowIcon());
      row.append(arrow);
    } else {
      row = document.createElement('div');
      row.className = 'resultado resultado--em-breve';
      row.append(span('resultado__nome', entry.name), span('resultado__contexto', entry.context), span('resultado__selo', emBreve));
    }
    item.append(row);
    return item;
  }

  let announceTimer = 0;
  function announce(text) {
    window.clearTimeout(announceTimer);
    announceTimer = window.setTimeout(() => {
      if (status) status.textContent = text;
    }, 450);
  }

  function search() {
    const query = normalize(input.value);
    const terms = query.split(' ').filter(Boolean);
    list.replaceChildren();
    if (terms.length === 0) {
      panel.hidden = true;
      announce('');
      return;
    }
    /* Quem começa com o termo digitado vem antes; depois, a ordem da página. */
    const found = entries
      .filter((entry) => terms.every((term) => entry.words.includes(` ${term}`)))
      .map((entry, order) => ({ entry, order, rank: normalize(entry.name).startsWith(query) ? 0 : 1 }))
      .sort((a, b) => a.rank - b.rank || a.order - b.order)
      .map(({ entry }) => entry);

    for (const entry of found.slice(0, MAX_RESULTS)) list.append(renderResult(entry));
    panel.hidden = false;
    list.hidden = found.length === 0;
    if (empty) empty.hidden = found.length > 0;
    if (emptyTerm) emptyTerm.textContent = input.value.trim();

    const total = found.length;
    announce(total === 0 ? 'Nenhum resultado.' : total === 1 ? '1 resultado.' : `${total} resultados.`);
  }

  function clear() {
    input.value = '';
    search();
    input.focus();
  }

  const resultLinks = () => Array.from(list.querySelectorAll('a.resultado'));

  input.addEventListener('input', search);
  input.addEventListener('search', search);
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && input.value) {
      event.preventDefault();
      clear();
    } else if (event.key === 'ArrowDown') {
      const first = resultLinks()[0];
      if (first) {
        event.preventDefault();
        first.focus();
      }
    } else if (event.key === 'Enter' && input.value.trim()) {
      const links = resultLinks();
      if (links.length === 1) {
        event.preventDefault();
        links[0].click();
      } else if (links.length > 1) {
        event.preventDefault();
        links[0].focus();
      }
    }
  });

  /* Setas e Esc dentro da lista de resultados. */
  list.addEventListener('keydown', (event) => {
    const links = resultLinks();
    const index = links.indexOf(document.activeElement);
    if (index === -1) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      links[Math.min(index + 1, links.length - 1)].focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (index === 0) input.focus();
      else links[index - 1].focus();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      clear();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target;
    if (target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) {
      return;
    }
    event.preventDefault();
    input.focus();
  });

  area.hidden = false;
  /* Ao voltar para a página, o navegador pode restaurar o texto digitado antes. */
  if (input.value) search();
})();
