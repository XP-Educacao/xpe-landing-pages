/* GERADO por tools/build — não editar; edite src/scripts/ */
/* Comportamento da página no navegador: formulário e suporte (iguais ao HTML original) e
   links internos que abrem painéis (acréscimo; ver o fim do arquivo).
   Os valores de cada página chegam pelos atributos data-* que o build escreve no HTML.
   Os dois marcadores __…_PATTERN__ abaixo são trocados pelo build pelas expressões de
   src/scripts/rules.mjs. Nada de acessar a janela de cima (top/parent): a página roda em
   iframe no D2L. */
(() => {
  const FORM_EMBED_URL_PATTERN = /^https:\/\/docs\.google\.com\/forms\//i;
  const SUPPORT_URL_PATTERN = /^https:\/\//i;

  const suporteLink = document.getElementById('suporteLink');
  if (suporteLink) {
    const supportUrl = suporteLink.getAttribute('data-support-url') || '';
    if (SUPPORT_URL_PATTERN.test(supportUrl)) {
      suporteLink.href = supportUrl;
      suporteLink.removeAttribute('aria-disabled');
      suporteLink.removeAttribute('title');
    } else {
      suporteLink.addEventListener('click', (e) => e.preventDefault());
      suporteLink.style.opacity = '.65';
      suporteLink.style.cursor = 'not-allowed';
    }
  }

  const container = document.getElementById('googleFormContainer');
  if (container) {
    const formUrl = container.getAttribute('data-form-embed-url') || '';
    if (FORM_EMBED_URL_PATTERN.test(formUrl)) {
      const iframe = document.createElement('iframe');
      iframe.className = 'google-form-frame';
      iframe.title = container.getAttribute('data-form-title') || '';
      iframe.src = formUrl;
      iframe.loading = 'lazy';
      iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
      container.replaceChildren(iframe);
    }
  }

  // Link para um ponto da página ([texto](#id) nos textos): se o destino é um painel
  // <details> (ex.: #polosDisponiveis), abre o painel; a rolagem até ele é a do próprio link.
  document.addEventListener('click', (event) => {
    const link = event.target && event.target.closest ? event.target.closest('a[href^="#"]') : null;
    const target = link ? document.getElementById(link.getAttribute('href').slice(1)) : null;
    if (target && target.tagName === 'DETAILS') target.open = true;
  });
})();
