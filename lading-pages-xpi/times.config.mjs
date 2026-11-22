/**
 * HUB DE TIMES — o ÚNICO arquivo que você edita no dia a dia.
 *
 * O hub mostra só TIMES. Cada time é um card que leva para a home dele no D2L.
 * Nunca liste, conte ou cite cursos aqui: eles ficam na home de cada time, e qualquer
 * número ficaria desatualizado no dia seguinte. A página só cresce quando entra um time novo.
 *
 * Depois de editar:
 *   npm run check     → confere se está tudo certo (mostra onde está o erro e como corrigir)
 *   npm run preview   → mostra o hub no navegador, também dentro de um iframe como no D2L
 *
 * Regras de escrita:
 *   - Textos ficam entre aspas simples: 'assim'. Se tiver apóstrofo, use aspas duplas: "d'água".
 *   - Toda linha de item termina com vírgula.
 *   - Texto simples: HTML (<b>, <br>…) não é aceito.
 */
export default {
  d2l: {
    /* Endereço do D2L Brightspace, só o começo e sem barra no final.
       Exemplo: 'https://suaempresa.brightspace.com'.
       Com ele preenchido, cada time só precisa do número da home (campo `home` lá embaixo). */
    endereco: '',

    /* Onde a home do time abre quando a pessoa clica no card:
         '_top'   → na janela inteira, no lugar do D2L (recomendado quando o hub está num iframe do D2L)
         '_blank' → numa nova aba
         '_self'  → dentro do próprio quadro (evite no iframe: aparece um D2L dentro do D2L) */
    abrirEm: '_top',
  },

  marca: {
    /* Nome da marca (lido por leitores de tela no logo, se houver logo). */
    nome: 'XP Inc.',

    /* Logo OPCIONAL da XP Inc., dentro da faixa PRETA do topo: precisa ser a versão BRANCA
       (para fundo escuro). A versão preta (logo-xp-inc.png) some no preto, por isso está vazio.
       Coloque o arquivo na pasta imagens/ e escreva só o nome dele. Vazio = sem logo no topo. */
    logo: '',
  },

  textos: {
    /* Título da aba do navegador. */
    tituloAba: 'Times da XP Inc. no D2L',
    /* Linha pequena em verde-água acima do título. Vazio = não exibe. */
    rotulo: 'Hub de times · D2L Brightspace',
    /* Título principal. */
    titulo: 'Escolha o seu time',
    /* Frase abaixo do título. Vazio = não exibe. */
    subtitulo: 'Cada time da XP Inc. tem uma home própria no D2L. Selecione o seu para continuar.',
    /* Texto que leva à home do time, no card. */
    botao: 'Acessar home',
    /* Selo dos times e destaques que ainda não têm home cadastrada. */
    emBreve: 'Em breve',
    /* Título pequeno acima das ramificações (no card e na seção do time). Vazio = não exibe. */
    ramificacoes: 'Disponível neste time',
    /* Linha no fim da página. Vazio = não exibe. */
    rodape: 'Não encontrou o seu time? Procure a pessoa responsável pelos treinamentos da sua área.',
  },

  busca: {
    /* A caixa de busca procura times, ramificações e destaques, e aparece quando o hub tem pelo
       menos este número de times. 1 = sempre; 0 = nunca. */
    aPartirDe: 1,
    /* Texto dentro da caixa de busca. */
    placeholder: 'Buscar time ou tema',
  },

  acessibilidade: {
    /* VLibras: tradutor de português para Libras do governo federal (vlibras.gov.br).
         true  → mostra o botão de Libras na lateral da página
         false → desligado (o hub não carrega nada de fora)
       Ligado, a página carrega o VLibras dos servidores do gov.br, e o texto que a pessoa
       clicar é enviado a eles para a tradução (o hub só tem textos públicos). */
    vlibras: true,
  },

  /* Ordem dos cards:
       'alfabetica' → por nome, automaticamente (recomendado: time novo entra em qualquer lugar da lista)
       'manual'     → na ordem em que os times aparecem abaixo */
  ordem: 'manual',

  /*
   * TIMES — um bloco { … } por time. Para adicionar, copie um bloco; para remover, apague o bloco.
   *
   *   nome           (obrigatório) Nome do time, como as pessoas o reconhecem. Até 60 caracteres.
   *   home           Número da home do time no D2L: o número no fim de .../d2l/home/12345.
   *                  Também aceita o endereço completo, começando com https://.
   *                  Vazio ('') = o card aparece como "Em breve", sem link.
   *   descricao      (opcional) Uma frase sobre o time. Até 120 caracteres. Não cite cursos.
   *   logo           (opcional) Logo do time, no topo do card BRANCO: use a versão para fundo claro.
   *                  Coloque o arquivo em imagens/ e escreva só o nome, exatamente igual (com
   *                  maiúsculas). Ex.: 'logo-academy.png'. O espaço tem 80 px de altura e até
   *                  240 px de largura. Vazio = mostra a sigla.
   *   sigla          (opcional) Até 3 letras, exibidas quando não há logo. Sem ela, sai das iniciais.
   *   palavrasChave  (opcional) Outros nomes que as pessoas digitam na busca. Ex.: ['TI', 'tech'].
   *   ramificacoes   (opcional) O que está disponível no time. No card, viram etiquetas
   *                  clicáveis; abaixo dos cards, o time ganha uma seção em acordeão (uma
   *                  ramificação por linha, a primeira já aberta). Para criar, copie um bloco;
   *                  para excluir, apague; a ordem da lista é a ordem na página.
   *
   *     Campos de cada ramificação (só o nome é obrigatório):
   *       nome           Título da linha do acordeão. Até 60 caracteres.
   *       descricao      Texto que aparece ao abrir. Até 300 caracteres.
   *       home           Link do botão "Acessar" (endereço completo do D2L). Vazio = sem botão.
   *       etiquetas      Pílulas curtas, até 4. Ex.: ['Novos colaboradores', 'Obrigatório'].
   *                      Não use contagens ("12 cursos"): ficam desatualizadas e o check recusa.
   *       destaques      Alguns exemplos do que há dentro, em cards. Até 4 (é vitrine, não
   *                      catálogo). Cada um: { tipo, nome, categoria, duracao, nivel, home }
   *                        tipo: 'Curso', 'Trilha', 'Vídeo'… · nome: obrigatório
   *                        categoria: ex. 'Cultura' · duracao: ex. '2 horas' · nivel: ex. 'Introdutório'
   *                        home: link do card ('' = aparece como "Em breve")
   *       palavrasChave  Outros nomes para a busca.
   *
   *     São áreas e temas, não cursos: até 8 ramificações por time (acima disso, o check avisa).
   */
  times: [
    {
      nome: 'Institucional',
      home: 'https://xpetest.brightspace.com/d2l/home/6787',
      descricao: '',
      logo: 'xp-inc-gente-e-cultura.png',
      /* Quem ainda procurar pelo nome antigo encontra o time. */
      palavrasChave: ['Gente e Cultura'],
      ramificacoes: [
        {
          nome: 'Onboarding e Cultura XP',
          /* ⚠ EXEMPLO: descrição, etiqueta e destaques abaixo só mostram o formato.
             Troque pelos reais (ou apague) antes de divulgar. */
          descricao: 'Primeiros passos na XP: quem somos, como trabalhamos e o que esperar das primeiras semanas.',
          home: '',
          etiquetas: ['Novos colaboradores'],
          destaques: [
            { tipo: 'Curso', nome: 'Boas-vindas à XP Inc.', categoria: 'Onboarding', duracao: '1 hora', nivel: 'Introdutório', home: '' },
            { tipo: 'Trilha', nome: 'Cultura e valores XP', categoria: 'Cultura', nivel: 'Introdutório', home: '' },
          ],
        },
        { nome: 'Liderança', home: '' },
        { nome: 'Banco de Atacado', home: '' },
        { nome: 'B2B', home: '' },
        { nome: 'Tecnologia', home: '' },
        { nome: 'Outros: Xtags, Jovem Aprendiz', home: '' },
      ],
    },
    {
      nome: 'Academy',
      home: 'https://xpetest.brightspace.com/d2l/home/6786',
      descricao: '',
      logo: 'logo-academy.png',
    },
    {
      nome: 'Atendimento',
      home: 'https://xpetest.brightspace.com/d2l/home/6788',
      descricao: '',
      logo: 'xp-inc-atendimento.png',
    },
  ],
};
