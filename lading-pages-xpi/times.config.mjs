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
    /* Selo dos times, cursos e ramificações vazias que ainda não têm home cadastrada. */
    emBreve: 'Em breve',
    /* Título pequeno acima das ramificações (no card e na seção do time). Vazio = não exibe. */
    ramificacoes: 'Disponível neste time',
    /* Linha no fim da página. Vazio = não exibe. */
    rodape: 'Não encontrou o seu time? Procure a pessoa responsável pelos treinamentos da sua área.',
  },

  busca: {
    /* A caixa de busca procura times, ramificações, trilhas e cursos, e aparece quando o hub tem
       pelo menos este número de times. 1 = sempre; 0 = nunca. */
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
   *                      Não escreva contagens ("12 cursos"): o hub calcula sozinho.
   *       cursos         CADASTRE CADA CURSO UMA VEZ, com o link dele:
   *                        { nome: 'Curso A', home: 'https://…/d2l/home/6838' },
   *                      Opcionais: categoria, duracao (ex. '2 horas'), nivel (ex. 'Introdutório').
   *                      home vazio ('') = o curso aparece como "Em breve".
   *       trilhas        Caminhos de aprendizagem. Cada trilha só CITA OS NOMES dos cursos acima:
   *                        { nome: 'Trilhas de Liderança ABC', cursos: ['Curso A', 'Curso B'] },
   *                      O mesmo curso pode estar em várias trilhas ("crie uma vez, reaproveite"):
   *                      ele ganha a marca "Reaproveitado". Trocar o link de um curso em
   *                      cursos atualiza todas as trilhas. Opcionais: descricao e home (link do
   *                      caminho de aprendizagem no D2L, se existir).
   *       palavrasChave  Outros nomes para a busca.
   *
   *     Até 8 ramificações por time, 8 trilhas por ramificação e 12 cursos por trilha
   *     (acima disso, o check avisa).
   */
  times: [
    {
      nome: 'Institucional',
      home: 'https://xpetest.brightspace.com/d2l/home/6802',
      descricao: '',
      logo: 'xp-inc-gente-e-cultura.png',
      /* Quem ainda procurar pelo nome antigo encontra o time. */
      palavrasChave: ['Gente e Cultura'],
      ramificacoes: [
        {
          nome: 'Onboarding e Cultura XP',
          home: '',
          cursos: [
            { nome: 'Curso 1', home: 'https://xpetest.brightspace.com/d2l/home/6816' },
            { nome: 'Curso 2', home: 'https://xpetest.brightspace.com/d2l/home/6818' },
            { nome: 'Curso 3', home: 'https://xpetest.brightspace.com/d2l/home/6820' },
            { nome: 'Curso 4', home: 'https://xpetest.brightspace.com/d2l/home/6822' },
            { nome: 'Curso 5', home: 'https://xpetest.brightspace.com/d2l/home/6824' },
            { nome: 'Curso 6', home: 'https://xpetest.brightspace.com/d2l/home/6826' },
          ],
          trilhas: [
            { nome: 'Trilhas Área X', cursos: ['Curso 1', 'Curso 2', 'Curso 3'] },
            { nome: 'Trilhas Área Y', cursos: ['Curso 4', 'Curso 5', 'Curso 6'] },
            { nome: 'Trilhas Área Z', cursos: ['Curso 2', 'Curso 4', 'Curso 6'] },
          ],
        },
        {
          nome: 'Liderança',
          home: '',
          cursos: [
            { nome: 'Curso A', home: 'https://xpetest.brightspace.com/d2l/home/6838' },
            { nome: 'Curso B', home: 'https://xpetest.brightspace.com/d2l/home/6840' },
            { nome: 'Curso C', home: 'https://xpetest.brightspace.com/d2l/home/6842' },
            { nome: 'Curso D', home: 'https://xpetest.brightspace.com/d2l/home/6844' },
            { nome: 'Curso E', home: 'https://xpetest.brightspace.com/d2l/home/6846' },
            /* Link do Curso F ainda não informado: aparece como "Em breve" nas trilhas. */
            { nome: 'Curso F', home: '' },
          ],
          trilhas: [
            { nome: 'Trilhas de Liderança ABC', cursos: ['Curso A', 'Curso B', 'Curso C'] },
            { nome: 'Trilhas de Liderança DEF', cursos: ['Curso D', 'Curso E', 'Curso F'] },
            { nome: 'Trilhas de Liderança Combinação', cursos: ['Curso B', 'Curso C', 'Curso F'] },
          ],
        },
        { nome: 'Banco de Atacado', home: '' },
        { nome: 'B2B', home: '' },
        { nome: 'Tecnologia', home: '' },
        /* No organograma, Xtags e Jovem Aprendiz ficam em "Outros": a palavra-chave mantém a busca por "outros". */
        { nome: 'Xtags', home: '', palavrasChave: ['Outros'] },
        { nome: 'Jovem Aprendiz', home: '', palavrasChave: ['Outros'] },
      ],
    },
    {
      nome: 'Academy',
      home: 'https://xpetest.brightspace.com/d2l/home/6803',
      descricao: '',
      logo: 'logo-academy.png',
    },
    {
      nome: 'Atendimento',
      home: 'https://xpetest.brightspace.com/d2l/home/6850',
      descricao: '',
      logo: 'xp-inc-atendimento.png',
    },
  ],
};
