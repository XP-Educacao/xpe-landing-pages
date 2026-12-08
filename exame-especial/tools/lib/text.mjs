/**
 * Textos vindos da config: escape de HTML, mini-markup **negrito** e [link](https://…), e
 * valores {calculados}. Nada da config entra cru no HTML: tudo passa por escapeHtml/escapeAttr.
 */

/** Valores que os textos podem usar entre chaves. Ver o topo de config/global.config.mjs. */
export const TOKEN_NAMES = [
  'dateShort',
  'dateLong',
  'weekday',
  'bootcamp',
  'scoreMax',
  'eligibleMin',
  'eligibleMax',
  'eligibleMinPct',
  'eligibleMaxPct',
  'approvalMin',
  'recordedIfApproved',
  'stepsCount',
  'polosCount',
];

const TOKEN_PATTERN = /\{([A-Za-z]+)\}/g;
const BOLD_PATTERN = /\*\*(.+?)\*\*/g;
const HTML_TAG_PATTERN = /<\/?[A-Za-z][^>]*>/;
/**
 * Link: [texto do link](destino). Vale em qualquer campo de texto com **negrito** (menos os
 * marcados noLinks no esquema); pode ficar em negrito: **[texto](destino)**. Destinos:
 *   https://…  outro site: abre em nova aba com rel="noopener noreferrer", como os outros
 *              links da página (ela roda em iframe no D2L);
 *   #id        um ponto desta mesma página, como o botão do topo (href="#polo"). Se o
 *              destino for um painel <details>, o script da página abre o painel.
 */
const LINK_PATTERN = /\[([^[\]\n]+)\]\(([^()\s]*)\)/g;
const LINK_URL_PATTERN = /^https:\/\/[^\s"<>*[\]]+$/i;
const LINK_ANCHOR_PATTERN = /^#[A-Za-z][\w-]*$/;

export function escapeHtml(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

export function escapeAttr(value) {
  return escapeHtml(value).replaceAll('"', '&quot;');
}

/** Lista os {valores} usados no texto que não existem. */
export function unknownTokens(text) {
  return [...text.matchAll(TOKEN_PATTERN)].map((m) => m[1]).filter((name) => !TOKEN_NAMES.includes(name));
}

export function hasTokens(text) {
  return [...text.matchAll(TOKEN_PATTERN)].length > 0;
}

/** O que há de errado no destino de um [link](…) (null = ok). */
function linkUrlProblem(url) {
  if (url === '') return 'está sem o destino entre ( ).';
  if (url.startsWith('#')) {
    return LINK_ANCHOR_PATTERN.test(url) ? null : `tem um destino nesta página inválido ("${url}"): depois do # vem o id, sem espaços nem acentos.`;
  }
  if (!/^https:\/\//i.test(url)) {
    return `precisa apontar para https://… (outro site) ou para #id (um ponto desta página); veio "${url}".`;
  }
  try {
    new URL(url);
  } catch {
    return `não tem um endereço válido ("${url}").`;
  }
  if (!LINK_URL_PATTERN.test(url)) return `tem no endereço caracteres que um link não aceita (aspas, < >, * ou [ ]): "${url}".`;
  return null;
}

/**
 * Problemas de marcação num texto (null = ok).
 * `allowBold` = campo aceita **negrito**; `allowLinks` = campo aceita [link](https://… ou #id).
 */
export function markupProblem(text, { allowBold, allowLinks = false }) {
  if (HTML_TAG_PATTERN.test(text)) {
    return {
      message: `tem HTML (${text.match(HTML_TAG_PATTERN)[0]}), que não é aceito e apareceria como texto na página.`,
      fix: allowBold ? 'Remova o HTML. Para negrito, use **assim**.' : 'Remova o HTML. Este campo é texto simples.',
    };
  }
  const markers = text.split('**').length - 1;
  if (!allowBold && markers > 0) {
    return { message: 'usa **negrito**, mas este campo é texto simples.', fix: 'Remova os asteriscos (**).' };
  }
  if (markers % 2 !== 0) {
    return {
      message: 'tem um ** de negrito sem par (abre e não fecha).',
      fix: 'Confira se cada trecho em negrito está entre dois pares de asteriscos: **assim**.',
    };
  }
  const links = [...text.matchAll(LINK_PATTERN)];
  if (links.length > 0 && !allowLinks) {
    return allowBold
      ? {
          message: `tem um link (${links[0][0]}), mas este campo não aceita link: ele já fica dentro de um botão ou de um item clicável.`,
          fix: 'Tire o link deste campo e coloque-o num texto de parágrafo (ex.: a resposta do FAQ).',
        }
      : { message: `tem um link (${links[0][0]}), mas este campo é texto simples.`, fix: 'Tire o link: escreva só o texto.' };
  }
  for (const [whole, , url] of links) {
    const problem = linkUrlProblem(url);
    if (problem) {
      return {
        message: `tem o link ${whole}, que ${problem}`,
        fix: 'Outro site: [texto](https://endereço completo). Nesta página: [texto](#id), ex.: #polosDisponiveis (lista no README, Convenções → Textos).',
      };
    }
  }
  if (/\]\s*\(/.test(text.replace(LINK_PATTERN, ''))) {
    return {
      message: 'tem um link mal escrito (confira os colchetes [ ] e os parênteses ( )).',
      fix: 'Escreva [texto do link](destino): o texto entre [ ] e, colado nele, o destino entre ( ), sem espaços (https://… ou #id).',
    };
  }
  return null;
}

function applyTokens(text, tokens) {
  return text.replace(TOKEN_PATTERN, (match, name) => (name in tokens ? String(tokens[name]) : match));
}

/**
 * Texto com **negrito** e [link](…) → HTML seguro. O link é montado sobre o texto já escapado;
 * destino fora das regras fica como texto (o check já acusa antes).
 */
function renderLink(match, label, url) {
  if (LINK_ANCHOR_PATTERN.test(url)) return `<a href="${url}">${label}</a>`;
  if (LINK_URL_PATTERN.test(url)) return `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  return match;
}

export function renderText(text, tokens) {
  return escapeHtml(applyTokens(text, tokens)).replace(LINK_PATTERN, renderLink).replace(BOLD_PATTERN, '<strong>$1</strong>');
}

/** Texto simples (conteúdo de elemento) → HTML seguro. */
export function renderPlain(text, tokens) {
  return escapeHtml(applyTokens(text, tokens));
}

/** Texto simples para atributo (title, aria-label…) → HTML seguro. */
export function renderAttr(text, tokens) {
  return escapeAttr(applyTokens(text, tokens));
}

/** Distância de edição, para sugerir "você quis dizer…?" em campos digitados errado. */
export function closest(word, options) {
  const distance = (a, b) => {
    const row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i += 1) {
      let previous = row[0];
      row[0] = i;
      for (let j = 1; j <= b.length; j += 1) {
        const current = row[j];
        row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1));
        previous = current;
      }
    }
    return row[b.length];
  };
  let best = null;
  for (const option of options) {
    const d = distance(word.toLowerCase(), option.toLowerCase());
    if (d <= Math.max(2, Math.floor(option.length / 3)) && (!best || d < best.d)) best = { option, d };
  }
  return best?.option ?? null;
}
