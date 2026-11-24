/**
 * HTML do hub. Recebe os dados já validados (tools/lib/config.mjs) e devolve a página inteira.
 *
 * Decisões:
 *   - O topo é só a faixa preta. O logo da XP Inc. é opcional e, se houver, fica dentro dela.
 *   - Cada card é um <article> com o nome do time num <h3>. O link fica no nome e um ::after
 *     estica a área clicável: para o card todo (time sem ramificações) ou só para o cabeçalho.
 *   - Ramificações: no card, viram etiquetas clicáveis ("o que tem neste time"); abaixo dos
 *     cards, cada time com ramificações ganha uma seção em acordeão (<details>), com descrição,
 *     etiquetas, os caminhos de aprendizagem (trilhas) com os cards dos cursos e o botão
 *     "Acessar". O acordeão funciona sem JavaScript.
 *   - O logo do time é decorativo (alt vazio): o nome já está no título do card.
 *   - CSS embutido e liberado pelo hash na Content-Security-Policy: a página não carrega nada
 *     de fora e nenhum texto da config consegue injetar script ou estilo.
 *   - A busca (times, ramificações, trilhas e cursos) é montada pelo src/hub.js a partir do próprio
 *     HTML; sem JavaScript a caixa fica escondida e o resto da página funciona igual.
 */
import { escapeAttr as attr, escapeHtml as html, slugify } from './text.mjs';

/* VLibras (opcional): o único recurso de fora que o hub aceita, e só com acessibilidade.vlibras. */
export const VLIBRAS_PLUGIN = 'https://vlibras.gov.br/app/vlibras-plugin.js';

/**
 * Content-Security-Policy da página.
 * Sem VLibras: só o próprio hub (CSS liberado pelo hash, scripts só do mesmo endereço).
 * Com VLibras: libera os servidores do gov.br para scripts, estilos, imagens, fontes, a tradução
 * e o iframe do avatar. O avatar 3D roda DENTRO desse iframe, com as regras do gov.br, então a
 * página do hub não precisa liberar eval, WebAssembly nem workers (conferido em teste no navegador).
 */
function buildCsp({ cssHash, script, vlibras }) {
  const base = ["default-src 'none'", "base-uri 'none'", "form-action 'none'"];
  if (!vlibras) {
    return [
      ...base,
      `style-src '${cssHash}'`,
      script ? "script-src 'self'" : "script-src 'none'",
      "img-src 'self' data:",
    ];
  }
  /* vlibras.gov.br redireciona o plugin para o repositório oficial do governo no jsDelivr;
     só esse caminho do CDN é liberado, não o jsDelivr inteiro. */
  const gov = 'https://vlibras.gov.br https://*.vlibras.gov.br https://cdn.jsdelivr.net/gh/spbgovbr-vlibras/';
  return [
    ...base,
    /* Com um hash na lista, o navegador ignora 'unsafe-inline'; o VLibras injeta estilos próprios. */
    `style-src 'unsafe-inline' ${gov}`,
    `script-src 'self' ${gov}`,
    `img-src 'self' data: ${gov}`,
    `font-src ${gov}`,
    `connect-src ${gov}`,
    'frame-src https://vlibras.gov.br https://*.vlibras.gov.br',
  ];
}

/** Bloco oficial do VLibras (o plugin monta o botão e o avatar dentro dele). */
const VLIBRAS_MARKUP = `
    <div vw class="enabled">
      <div vw-access-button class="active"></div>
      <div vw-plugin-wrapper>
        <div class="vw-plugin-top-wrapper"></div>
      </div>
    </div>`;

const SVG = (path, className = '') =>
  `<svg${className ? ` class="${className}"` : ''} viewBox="0 0 24 24" aria-hidden="true" focusable="false">${path}</svg>`;
const STROKE = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
const ICON_SEARCH = SVG(`<circle cx="11" cy="11" r="6.5" ${STROKE}/><path d="m20 20-4.2-4.2" ${STROKE}/>`, 'busca__icone');
const ICON_ARROW = SVG(`<path d="M5 12h14m-5.5-5.5L19 12l-5.5 5.5" ${STROKE}/>`);
const ICON_NEW_TAB = SVG(`<path d="M14 4h6v6m0-6-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" ${STROKE}/>`);
const ICON_CHEVRON = SVG(`<path d="m6 9 6 6 6-6" ${STROKE}/>`);
const ICON_CLOCK = SVG(`<circle cx="12" cy="12" r="8" ${STROKE}/><path d="M12 8v4l2.5 2" ${STROKE}/>`);
const ICON_LEVEL = SVG(`<path d="M6 18v-4m6 4V10m6 8V6" ${STROKE}/>`);
const ICON_REUSE = SVG(`<path d="m17 2 4 4-4 4M3 11V9a4 4 0 0 1 4-4h14M7 22l-4-4 4-4m14-5v2a4 4 0 0 1-4 4H3" ${STROKE}/>`);

function linkAttributes(target) {
  if (target === '_blank') return ' target="_blank" rel="noopener noreferrer"';
  if (target === '_top') return ' target="_top"';
  return '';
}

/** Ícone e aviso para leitor de tela quando o link abre em nova aba. */
function linkExtras(d2l) {
  const newTab = d2l.abrirEm === '_blank';
  return {
    icon: newTab ? ICON_NEW_TAB : ICON_ARROW,
    srNewTab: newTab ? '<span class="sr-only"> (abre em nova aba)</span>' : '',
  };
}

/** Área do logo do time: a imagem, ou a sigla quando não há logo. */
function renderTeamVisual(team) {
  if (team.logoSrc) {
    return `<span class="time__logo"><img class="time__logo-img" src="${attr(team.logoSrc)}" alt="" decoding="async" /></span>`;
  }
  return `<span class="time__logo" aria-hidden="true"><span class="time__sigla">${html(team.sigla)}</span></span>`;
}

/** No card: as ramificações como etiquetas que levam à seção do time, já com a ramificação aberta. */
function renderBranchChips(team, { textos }) {
  if (team.ramos.length === 0) return '';
  const title = textos.ramificacoes ? `\n                <p class="time__ramos-titulo">${html(textos.ramificacoes)}</p>` : '';
  const chips = team.ramos
    .map((ramo) => `                  <li><a class="chip" href="#${attr(ramo.id)}">${html(ramo.nome)}</a></li>`)
    .join('\n');
  return `
              <div class="time__ramos">${title}
                <ul class="chips" role="list" aria-label="${attr(`O que tem em ${team.nome}`)}">
${chips}
                </ul>
              </div>`;
}

function renderTeam(team, context) {
  const { textos, d2l } = context;
  const visual = renderTeamVisual(team);
  const description = team.descricao ? `\n                  <p class="time__descricao">${html(team.descricao)}</p>` : '';
  const chips = renderBranchChips(team, context);
  const withBranches = chips ? ' time--com-ramos' : '';
  const itemData = `data-busca="${attr(team.busca)}" data-nome="${attr(team.nome)}"`;

  if (!team.url) {
    return `          <li class="times__item" ${itemData}>
            <article class="time time--em-breve${withBranches}">
              <div class="time__cabeca">
                ${visual}
                <div class="time__texto">
                  <h3 class="time__nome">${html(team.nome)}</h3>${description}
                </div>
                <p class="time__acao"><span class="time__selo">${html(textos.emBreve)}</span></p>
              </div>${chips}
            </article>
          </li>`;
  }

  const { icon, srNewTab } = linkExtras(d2l);
  return `          <li class="times__item" ${itemData}>
            <article class="time time--link${withBranches}">
              <div class="time__cabeca">
                ${visual}
                <div class="time__texto">
                  <h3 class="time__nome"><a class="time__link" href="${attr(team.url)}"${linkAttributes(d2l.abrirEm)}>${html(team.nome)}${srNewTab}</a></h3>${description}
                </div>
                <p class="time__acao" aria-hidden="true"><span class="time__acao-texto">${html(textos.botao)}</span><span class="time__seta">${icon}</span></p>
              </div>${chips}
            </article>
          </li>`;
}

const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

/**
 * Um curso: card com o nome e o link para a home dele. "Reaproveitado" (ícone + texto discreto em
 * verde-água) quando o mesmo curso está em mais de uma trilha da ramificação.
 * O mesmo curso aparece em cada trilha em que está; data-id permite à busca listar uma vez só.
 */
function renderCourse(curso, ramo, team, { textos, d2l }) {
  const reused = curso.trilhas.length > 1;
  const meta = [
    curso.duracao ? `<span class="curso__info">${ICON_CLOCK}${html(curso.duracao)}</span>` : '',
    curso.nivel ? `<span class="curso__info">${ICON_LEVEL}${html(curso.nivel)}</span>` : '',
  ].join('');
  const reuseTitle = reused ? ` title="${attr(`Também em: ${curso.trilhas.join(', ')}`)}"` : '';
  const inner = [
    `<span class="curso__topo"><span class="curso__tipo">Curso</span>${reused ? `<span class="curso__reuso"${reuseTitle}>${ICON_REUSE}Reaproveitado</span>` : ''}</span>`,
    meta ? `<span class="curso__meta">${meta}</span>` : '',
    curso.categoria ? `<span class="curso__categoria">${html(curso.categoria)}</span>` : '',
    `<span class="curso__nome">${html(curso.nome)}</span>`,
  ].join('');
  const data = `data-curso data-id="${attr(curso.id)}" data-nome="${attr(curso.nome)}" data-busca="${attr(curso.busca)}" data-contexto="${attr(`Curso em ${ramo.nome} · ${team.nome}`)}"`;
  const item = `cursos__item${reused ? ' cursos__item--reuso' : ''}`;

  if (!curso.url) {
    return `                      <li class="${item}" ${data}><div class="curso curso--em-breve">${inner}<span class="curso__rodape"><span class="curso__selo">${html(textos.emBreve)}</span></span></div></li>`;
  }
  const { icon, srNewTab } = linkExtras(d2l);
  return `                      <li class="${item}" ${data}><a class="curso" href="${attr(curso.url)}"${linkAttributes(d2l.abrirEm)}>${inner}${srNewTab}<span class="curso__rodape" aria-hidden="true">${icon}</span></a></li>`;
}

function renderCourseList(cursos, ramo, team, context) {
  return `<ul class="cursos" role="list">
${cursos.map((curso) => renderCourse(curso, ramo, team, context)).join('\n')}
                    </ul>`;
}

/** Uma trilha (caminho de aprendizagem): nome, quantos cursos (calculado) e os cards dos cursos. */
function renderTrail(trilha, ramo, team, context) {
  const { d2l } = context;
  let access = '';
  if (trilha.url) {
    const { icon, srNewTab } = linkExtras(d2l);
    access = `<a class="trilha__acessar" href="${attr(trilha.url)}"${linkAttributes(d2l.abrirEm)}>Acessar trilha${srNewTab}${icon}</a>`;
  }
  const description = trilha.descricao ? `\n                    <p class="trilha__descricao">${html(trilha.descricao)}</p>` : '';
  return `                <section class="trilha" id="${attr(trilha.id)}" tabindex="-1" aria-labelledby="${attr(`${trilha.id}-nome`)}" data-trilha data-nome="${attr(trilha.nome)}" data-busca="${attr(trilha.busca)}" data-contexto="${attr(`Caminho de aprendizagem em ${ramo.nome} · ${team.nome}`)}">
                  <div class="trilha__topo">
                    <p class="trilha__rotulo">Caminho de aprendizagem · ${plural(trilha.cursos.length, 'curso', 'cursos')}</p>
                    <h3 class="trilha__nome" id="${attr(`${trilha.id}-nome`)}">${html(trilha.nome)}</h3>${access}${description}
                  </div>
                  ${renderCourseList(trilha.cursos, ramo, team, context)}
                </section>`;
}

/** Uma ramificação: item do acordeão. A primeira do time já vem aberta. */
function renderBranch(ramo, ramoIndex, team, context) {
  const { textos, d2l } = context;
  const group = `explorar-${slugify(team.nome)}`;
  const tags = ramo.etiquetas.length
    ? `\n                <ul class="ramo__etiquetas" role="list">${ramo.etiquetas.map((tag) => `<li>${html(tag)}</li>`).join('')}</ul>`
    : '';
  const description = ramo.descricao ? `\n                <p class="ramo__descricao">${html(ramo.descricao)}</p>` : '';
  /* Caminhos de aprendizagem e, depois, os cursos cadastrados que não estão em nenhuma trilha. */
  const trails = ramo.trilhas.length
    ? `\n                <p class="ramo__secao">Caminhos de aprendizagem · ${plural(ramo.trilhas.length, 'trilha', 'trilhas')} · ${plural(ramo.cursos.length, 'curso', 'cursos')}</p>
                <div class="trilhas">
${ramo.trilhas.map((trilha) => renderTrail(trilha, ramo, team, context)).join('\n')}
                </div>`
    : '';
  const loose = ramo.avulsos.length
    ? `\n                <p class="ramo__secao">${ramo.trilhas.length ? 'Cursos fora de trilhas' : 'Cursos'}</p>
                ${renderCourseList(ramo.avulsos, ramo, team, context)}`
    : '';
  let access = '';
  if (ramo.url) {
    const { icon, srNewTab } = linkExtras(d2l);
    access = `\n                <a class="ramo__acessar" href="${attr(ramo.url)}"${linkAttributes(d2l.abrirEm)}>Acessar ${html(ramo.nome)}${srNewTab}${icon}</a>`;
  }
  const body = tags || description || trails || loose || access
    ? `${tags}${description}${trails}${loose}${access}`
    : `\n                <p class="ramo__descricao ramo__descricao--vazia">${html(textos.emBreve)}</p>`;

  return `            <details class="ramo" id="${attr(ramo.id)}" name="${attr(group)}"${ramoIndex === 0 ? ' open' : ''} data-ramo data-nome="${attr(ramo.nome)}" data-busca="${attr(ramo.busca)}" data-contexto="${attr(`Ramificação de ${team.nome}`)}">
              <summary class="ramo__resumo"><span class="ramo__titulo">${html(ramo.nome)}</span><span class="ramo__chevron">${ICON_CHEVRON}</span></summary>
              <div class="ramo__corpo">${body}
              </div>
            </details>`;
}

/** Seção larga de um time, abaixo dos cards: as ramificações em acordeão. */
function renderExplore(team, context) {
  const { textos, d2l } = context;
  const id = `explorar-${slugify(team.nome)}`;
  const label = textos.ramificacoes ? `\n          <p class="explorar__rotulo">${html(textos.ramificacoes)}</p>` : '';
  let home = '';
  if (team.url) {
    const { icon, srNewTab } = linkExtras(d2l);
    home = `\n          <a class="explorar__home" href="${attr(team.url)}"${linkAttributes(d2l.abrirEm)}>${html(textos.botao)}${srNewTab}${icon}</a>`;
  }
  return `
      <section class="explorar" id="${attr(id)}" aria-labelledby="${attr(`${id}-titulo`)}">
        <div class="explorar__topo">${label}
          <h2 class="explorar__titulo" id="${attr(`${id}-titulo`)}">${html(team.nome)}</h2>${home}
        </div>
        <div class="explorar__ramos">
${team.ramos.map((ramo, index) => renderBranch(ramo, index, team, context)).join('\n')}
        </div>
      </section>`;
}

/** Logo da XP Inc. dentro da faixa preta (versão para fundo escuro). Sem logo, nada é exibido. */
function renderBrand({ nome, logoSrc }) {
  if (!logoSrc) return '';
  return `\n            <p class="marca"><img class="marca__logo" src="${attr(logoSrc)}" alt="${attr(nome)}" /></p>`;
}

/**
 * @param {object} options
 * @param {object} options.data     dados validados (validateConfig().data), com logoSrc já resolvido
 * @param {string} options.css      CSS final, exatamente como vai dentro de <style>
 * @param {string} options.cssHash  'sha256-…' do CSS, para a Content-Security-Policy
 * @param {string} options.script   caminho do hub.js com ?v= (vazio = sem busca e sem acordeão por link)
 * @param {string} options.vlibras  caminho do vlibras.js com ?v= (vazio = VLibras desligado)
 */
export function renderPage({ data, css, cssHash, script, vlibras = '' }) {
  const { textos, marca, busca, d2l, times } = data;
  const searchOn = Boolean(script) && busca.ativa;
  const context = { textos, d2l };
  const csp = buildCsp({ cssHash, script, vlibras }).join('; ');
  const scripts = [
    script ? `<script src="${attr(script)}" defer></script>` : '',
    vlibras ? `<script src="${VLIBRAS_PLUGIN}" defer></script>` : '',
    vlibras ? `<script src="${attr(vlibras)}" defer></script>` : '',
  ]
    .filter(Boolean)
    .map((tag) => `\n    ${tag}`)
    .join('');

  /* Caixa de busca + painel de resultados (preenchido pelo src/hub.js). */
  const searchBox = searchOn
    ? `
          <div class="busca" role="search" data-busca-area hidden>
            <label class="sr-only" for="busca-times">${html(busca.placeholder)}</label>
            <div class="busca__campo">
              ${ICON_SEARCH}
              <input class="busca__input" id="busca-times" type="search" placeholder="${attr(busca.placeholder)}" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="go" aria-controls="busca-resultados" aria-describedby="busca-dica" aria-keyshortcuts="/" />
              <kbd class="busca__atalho" aria-hidden="true">/</kbd>
            </div>
            <p class="sr-only" id="busca-dica">Os resultados aparecem logo abaixo, com times, ramificações, trilhas e cursos. Use as setas para percorrê-los.</p>
            <p class="sr-only" id="busca-status" role="status"></p>
            <div class="busca__painel" id="busca-resultados" data-busca-painel hidden>
              <ul class="busca__lista" data-busca-lista></ul>
              <p class="busca__vazio" data-busca-vazio hidden>Nenhum resultado para “<span data-busca-termo></span>”. Confira a grafia ou tente outra palavra.</p>
            </div>
          </div>`
    : '';

  const footer = textos.rodape
    ? `
      <footer class="rodape">
        <p class="rodape__conteudo">${html(textos.rodape)}</p>
      </footer>`
    : '';

  /* Até 4 times: cards mais estreitos, para caberem lado a lado. */
  const gridClass = times.length <= 4 ? 'times__grade times__grade--poucos' : 'times__grade';
  const explore = times.filter((team) => team.ramos.length > 0).map((team) => renderExplore(team, context)).join('');

  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta http-equiv="Content-Security-Policy" content="${csp}" />
    <meta name="robots" content="noindex, nofollow" />
    <title>${html(textos.tituloAba)}</title>
    <link rel="icon" href="data:," />
    <style>${css}</style>${scripts}
  </head>
  <body>
    <a class="pular" href="#times">Ir para a lista de times</a>
    <div class="hub">
      <header class="hero">
        <div class="hero__conteudo">${renderBrand(marca)}${textos.rotulo ? `\n            <p class="hero__rotulo">${html(textos.rotulo)}</p>` : ''}
          <h1 class="hero__titulo">${html(textos.titulo)}</h1>${textos.subtitulo ? `\n          <p class="hero__subtitulo">${html(textos.subtitulo)}</p>` : ''}${searchBox}
        </div>
      </header>

      <main class="principal" id="times" tabindex="-1">
        <div class="times">
          <h2 class="sr-only">Times</h2>
          <ul class="${gridClass}" id="lista-times" role="list">
${times.map((team) => renderTeam(team, context)).join('\n')}
          </ul>
        </div>${explore}
      </main>${footer}
    </div>${vlibras ? VLIBRAS_MARKUP : ''}
  </body>
</html>
`;
}
