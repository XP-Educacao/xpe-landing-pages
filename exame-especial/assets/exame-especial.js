/* GERADO por tools/build — não editar; edite src/scripts/ */
/* Comportamento da página no navegador: formulário e suporte (iguais ao HTML original);
   links internos e abertura animada do painel de polos (acréscimos; ver o fim do arquivo).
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

  // Links para um ponto da página (botão do topo e [texto](#id) nos textos). O salto continua
  // sendo do navegador (endereço #id, botão Voltar, foco); o script só escolhe onde ele para,
  // com scroll-margin-top: destino que cabe na tela fica no meio dela; destino mais alto que a
  // tela para no topo, com um respiro, para o título não ficar cortado. Se o destino é um
  // painel <details> (ex.: #polosDisponiveis), abre o painel antes de medir.
  const SCROLL_GAP = 24;
  const panelAnimations = new WeakMap(); // painel → animação em andamento (ver abaixo)
  document.addEventListener('click', (event) => {
    const link = event.target && event.target.closest ? event.target.closest('a[href^="#"]') : null;
    const target = link ? document.getElementById(link.getAttribute('href').slice(1)) : null;
    if (!target) return;
    if (target.tagName === 'DETAILS') {
      const running = panelAnimations.get(target);
      if (running) running.animation.cancel();
      panelAnimations.delete(target);
      target.open = true;
    }
    const view = window.innerHeight;
    const height = target.getBoundingClientRect().height;
    // Iframe esticado ao tamanho da página (D2L): a janela é mais alta que a tela e a página
    // quase não rola dentro dela, então o meio da janela não é o meio da tela. Só a altura não
    // basta: com o zoom do navegador abaixo de 100%, a janela também fica mais alta que a tela,
    // mas a página continua rolando dentro dela, e aí centraliza.
    const screenHeight = window.screen.height;
    const stretched = view > screenHeight && document.documentElement.scrollHeight < view + screenHeight;
    const fits = !stretched && height + 2 * SCROLL_GAP <= view;
    target.style.scrollMarginTop = `${fits ? Math.floor((view - height) / 2) : SCROLL_GAP}px`;
  });

  // Painel de polos (<details class="polos-panel">): abre e fecha deslizando, com os polos
  // aparecendo aos poucos, em vez de pular. Sem JavaScript, ou com "reduzir movimento" ligado
  // no sistema, abre e fecha na hora, como no original. O painel já tem overflow: hidden, então
  // basta animar a altura dele. Clicar no meio da animação inverte o sentido.
  const PANEL_MS = 300;
  document.addEventListener('click', (event) => {
    const summary = event.target && event.target.closest ? event.target.closest('summary') : null;
    const panel = summary ? summary.parentElement : null;
    if (!panel || !panel.matches || !panel.matches('details.polos-panel') || !panel.animate) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    event.preventDefault();

    const running = panelAnimations.get(panel);
    const opening = running ? running.closing : !panel.open;
    const from = panel.offsetHeight; // altura de agora, mesmo no meio de uma animação
    if (running) running.animation.cancel();
    panel.open = false;
    const closed = panel.offsetHeight;
    panel.open = true;
    const to = opening ? panel.offsetHeight : closed;

    const animation = panel.animate({ height: [`${from}px`, `${to}px`] }, { duration: PANEL_MS, easing: 'cubic-bezier(.4, 0, .2, 1)' });
    if (opening && !running) {
      for (const child of Array.from(panel.children)) {
        if (child !== summary) child.animate({ opacity: [0, 1] }, { duration: PANEL_MS, easing: 'ease-out' });
      }
    }
    panelAnimations.set(panel, { animation, closing: !opening });
    animation.onfinish = () => {
      panelAnimations.delete(panel);
      if (!opening) panel.open = false;
    };
  });
})();
