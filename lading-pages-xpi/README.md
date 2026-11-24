# Hub de times · XP Inc. no D2L

**Hub Admin** do organograma de cursos: atalho do perfil admin direto para a **home de cada time** no D2L Brightspace (o aluno não vê o hub). Cada time é um card que leva para a home dele. Um time pode ter **ramificações** (Onboarding, Liderança…): no card, elas aparecem como etiquetas; abaixo dos cards, o time ganha uma seção em **acordeão**. Cada ramificação abre com os **caminhos de aprendizagem (trilhas)** e os **cursos** de cada trilha, com link para a home de cada curso. Uma **barra de busca** acha times, ramificações, trilhas e cursos.

```
https://xp-educacao.github.io/xpe-landing-pages/lading-pages-xpi/
```

> **Regra principal: crie o curso uma vez, reaproveite em várias trilhas.** Em cada ramificação, os cursos são cadastrados uma vez só (nome e link), e as trilhas apenas citam os nomes deles. Trocar o link de um curso atualiza todas as trilhas em que ele aparece, e o curso usado em mais de uma trilha ganha sozinho a marca **"Reaproveitado"** (ícone e texto em verde-água). Contagens ("3 cursos") são calculadas pelo hub; escritas à mão ("2 Cursos"), o `npm run check` recusa, porque ficariam desatualizadas. O check também avisa acima de 8 ramificações por time, 8 trilhas por ramificação e 12 cursos por trilha.

## O dia a dia: só um arquivo

Tudo o que muda com frequência está em **`times.config.mjs`**: os times, os textos da página e o endereço do D2L. Você não precisa mexer em HTML, CSS ou JavaScript.

### Adicionar um time

1. Abra a home do time no D2L e copie o número que aparece no fim do endereço:
   `https://suaempresa.brightspace.com/d2l/home/`**`12345`**
2. Em `times.config.mjs`, copie um bloco da lista `times` e troque os dados:

   ```js
   {
     nome: 'Academy',
     home: 12345,
     descricao: 'Uma frase opcional sobre o time.',
     logo: 'logo-academy.svg',
   },
   ```

3. Confira e publique (veja abaixo).

| Campo | Obrigatório | O que é |
|---|---|---|
| `nome` | sim | Nome do time, como as pessoas o reconhecem (até 60 caracteres). |
| `home` | não | Número da home no D2L (`12345`) **ou** o endereço completo (`'https://…'`). Vazio (`''`) mostra o card como “Em breve”, sem link. |
| `descricao` | não | Uma frase sobre o time (até 120 caracteres). **Não cite cursos.** |
| `logo` | não | Nome do arquivo do logo na pasta `imagens/`, exatamente igual (versão para **fundo claro**, porque o card é branco). Vazio mostra a sigla. |
| `sigla` | não | Até 3 letras, exibidas quando não há logo. Sem ela, sai das iniciais do nome. |
| `palavrasChave` | não | Outros nomes que as pessoas digitam na busca (não aparecem na tela). |
| `ramificacoes` | não | O que está disponível no time (veja abaixo). |

A ordem dos cards é a da lista (`ordem: 'manual'`). Para ordenar pelo nome automaticamente, use `ordem: 'alfabetica'`.

### Ramificações: o que está disponível em cada time

Cada time pode ter uma lista `ramificacoes`. Ela aparece em dois lugares:

- **no card:** como etiquetas clicáveis em "Disponível neste time". O clique leva à seção do time, já com aquela ramificação aberta;
- **abaixo dos cards:** numa seção escura em acordeão, em que cada ramificação é uma linha que abre e fecha. A primeira já vem aberta, e só uma fica aberta por vez.

Para **criar**, copie um bloco; para **excluir**, apague o bloco; para **reordenar**, mude a posição na lista. Só o `nome` é obrigatório:

```js
ramificacoes: [
  {
    nome: 'Liderança',
    // 1) Cada curso UMA vez, com o link da home dele:
    cursos: [
      { nome: 'Curso A', home: 'https://xpetest.brightspace.com/d2l/home/6838' },
      { nome: 'Curso B', home: 'https://xpetest.brightspace.com/d2l/home/6840' },
      { nome: 'Curso F', home: '' },   // sem link ainda = "Em breve"
    ],
    // 2) Cada trilha (caminho de aprendizagem) só cita os NOMES dos cursos:
    trilhas: [
      { nome: 'Trilhas de Liderança ABC', cursos: ['Curso A', 'Curso B'] },
      { nome: 'Trilhas de Liderança Combinação', cursos: ['Curso B', 'Curso F'] },   // Curso B reaproveitado
    ],
  },
  { nome: 'Banco de Atacado' },   // só o nome: aparece na lista, e ao abrir mostra "Em breve"
],
```

| Campo da ramificação | O que é |
|---|---|
| `nome` | Título da linha do acordeão e da etiqueta no card. Até 60 caracteres. |
| `descricao` | Texto que aparece ao abrir. Até 300 caracteres. |
| `home` | Link do botão "Acessar …" da ramificação. Vazio = sem botão. |
| `etiquetas` | Pílulas curtas, até 4 (ex.: "Obrigatório"). **Sem contagens** como "2 Cursos". |
| `cursos` | Lista de cursos, **cada um uma vez só**: `nome` (obrigatório) e `home` (vazio = "Em breve"). Opcionais: `categoria`, `duracao`, `nivel`, `palavrasChave`. |
| `trilhas` | Caminhos de aprendizagem: `nome` (obrigatório) e `cursos` (lista com os **nomes** dos cursos acima, na ordem em que aparecem). Opcionais: `descricao` e `home` (link do caminho de aprendizagem no D2L, se existir). |
| `palavrasChave` | Outros nomes para a busca. |

- **Como a trilha acha o curso:** pelo nome, sem diferenciar maiúsculas e acentos ("curso b" acha "Curso B"). Se a trilha citar um curso que não está na lista `cursos`, o `check` dá erro e mostra os nomes disponíveis.
- **Reaproveitar:** para usar o mesmo curso em outra trilha, só escreva o nome dele na trilha. Não cadastre o curso de novo (o `check` recusa curso repetido).
- **Curso fora de trilhas:** se estiver em `cursos` e em nenhuma trilha, aparece num grupo "Cursos fora de trilhas".
- O `home` aceita o endereço completo ou só o número; o número só funciona com o `d2l.endereco` preenchido.
- No card, o cabeçalho (logo e nome) continua levando à home do time.

### Remover ou renomear um time

Apague o bloco do time ou troque o `nome`. Para tirar o link sem tirar o card, deixe `home: ''`. Ao renomear, coloque o nome antigo em `palavrasChave` para quem ainda procurar por ele (como `Institucional`, que antes era Gente e Cultura).

### Primeira configuração (uma vez só)

Em `times.config.mjs`, bloco `d2l`:

- **`endereco`**: o começo do endereço do D2L, sem barra no final (ex.: `'https://suaempresa.brightspace.com'`). Enquanto estiver vazio, todos os times aparecem como “Em breve”.
- **`abrirEm`**: onde a home abre quando a pessoa clica:
  - `'_top'` (padrão): na janela inteira, no lugar do D2L. É o certo quando o hub está num iframe do D2L.
  - `'_blank'`: numa nova aba.
  - `'_self'`: dentro do próprio quadro. Evite no iframe, porque aparece um D2L dentro do D2L.

> Hoje: Institucional (home 6802), Academy (6803) e Atendimento (6850). Em Institucional, **Onboarding e Cultura XP** tem os cursos 1 a 6 e as trilhas Área X, Y e Z, e **Liderança** tem os cursos A a F e as trilhas ABC, DEF e Combinação. O **Curso F** ainda está sem link. Banco de Atacado, B2B, Tecnologia, Xtags e Jovem Aprendiz ainda estão vazias. No organograma, Xtags e Jovem Aprendiz ficam em "Outros"; aqui são duas ramificações separadas, e a busca por "outros" acha as duas.

## Conferir e ver antes de publicar

Dentro da pasta `lading-pages-xpi`:

```powershell
cd lading-pages-xpi
npm run check
```

O `check` diz **onde** está cada problema, **o que** houve e **como corrigir**:

- **ERRO** (ex.: vírgula faltando, endereço inválido, campo de cursos): o deploy não acontece e a versão anterior continua no ar.
- **AVISO** (ex.: time ainda sem home): o hub publica, mas vale resolver.

Antes de divulgar o link, rode o modo estrito, que falha também com avisos:

```powershell
npm run check:strict
```

Para ver no navegador:

```powershell
npm run preview
```

Abra o endereço que aparecer no terminal. Também dá para ver o hub **dentro de um iframe, como no D2L**, em `http://localhost:4180/__d2l/`, inclusive em outros tamanhos (`?largura=800&altura=640`). A página é gerada de novo a cada **F5**: edite a config e atualize o navegador. Pare com **Ctrl+C**.

Para ver o visual com links ativos e logos de exemplo antes de ter os dados reais:

```powershell
npm run preview -- --config tools/fixtures/demo.config.mjs
```

## Publicar

Igual às outras páginas do repositório (veja o `README.md` da raiz):

```powershell
git add lading-pages-xpi/times.config.mjs
git commit -m "chore(lading-pages-xpi): adicionar time de tecnologia"
git push
```

O GitHub roda `npm ci`, `npm run check` e `npm run build` e publica a pasta `dist/` em alguns minutos. Se algo der errado, recarregue com **Ctrl+F5**.

## Colocar no D2L

**Como link:** use o endereço do topo deste arquivo.

**Embutido numa página do D2L** (HTML do widget ou do tópico):

```html
<iframe
  src="https://xp-educacao.github.io/xpe-landing-pages/lading-pages-xpi/"
  title="Times da XP Inc. no D2L"
  style="display:block;width:100%;height:85vh;min-height:640px;border:0"
></iframe>
```

O hub ocupa toda a largura do quadro e pelo menos a altura dele. O topo e a grade de cards se ajustam a qualquer tamanho, de celular a tela cheia. Se o clique no card **não fizer nada** dentro do D2L, o quadro está bloqueando a navegação da janela: troque `abrirEm` para `'_blank'`.

## Logos

Coloque os arquivos na pasta **`imagens/`** e escreva só o nome deles na config. Tamanhos e formatos estão em `imagens/LEIA-ME.md`.

| Onde aparece | Campo | Versão do logo |
|---|---|---|
| Faixa preta do topo (opcional) | `marca.logo` | **branca** (fundo escuro) |
| Card de cada time | `logo` do time | para **fundo claro** (o card é branco) |

Sem `marca.logo`, o topo fica só com o texto (hoje está assim, porque o logo da XP Inc. disponível é o preto). Sem `logo` no time, o card mostra a sigla. O `check` avisa se o arquivo não existir ou tiver mais de 300 KB.

## Libras (VLibras)

O hub pode mostrar o **VLibras**, o tradutor de português para Libras do governo federal. Ele aparece como um botão azul na lateral direita; ao abrir, um avatar 3D traduz o texto em que a pessoa clicar.

Para ligar ou desligar, use o bloco `acessibilidade` em `times.config.mjs`:

```js
acessibilidade: {
  vlibras: true, // false = desligado
},
```

Como funciona e o que muda:

- O código é o oficial do gov.br. Só a linha `new window.VLibras.Widget(...)` fica num arquivo do hub (`src/vlibras.js`), porque a segurança da página não deixa rodar script escrito direto no HTML.
- **Ligado, a página passa a carregar coisas de fora:** o plugin e o avatar vêm de `vlibras.gov.br` e do repositório oficial do governo no jsDelivr (`cdn.jsdelivr.net/gh/spbgovbr-vlibras/`). A Content-Security-Policy libera só esses endereços. O `check` aceita esse script, e só ele.
- **Privacidade:** o texto em que a pessoa clica é enviado ao servidor de tradução do governo (`traducao2.vlibras.gov.br`). O hub só tem textos públicos (nomes de times), então nada pessoal sai daqui.
- **Com o VLibras aberto, clicar num card traduz o texto em vez de abrir a home do time.** Esse é o comportamento padrão do VLibras. Para entrar no time, feche o VLibras (o **X** no canto) e clique de novo.
- Dentro do D2L, o botão e o avatar ficam dentro do quadro do hub. Num quadro baixo (menos de ~450 px de altura) o avatar fica apertado; prefira o iframe com `height: 85vh` do exemplo acima.
- Se o gov.br estiver fora do ar ou bloqueado na rede, o botão simplesmente não aparece. O resto do hub funciona normalmente.

## Identidade visual

As cores seguem o site oficial da XP Inc. (xpinc.com): preto e branco, cinzas neutros e o verde-água do logo, com o degradê `#02C8BB → #146260` no paralelogramo do topo. A fonte é a Interstate, a da XP Inc.: quem a tiver instalada vê o hub nela, e os demais veem Roboto/Segoe UI, porque o hub não baixa fontes de fora. Os cantos são retos, como no site. Os cards são brancos sobre uma faixa cinza-clara porque os logos dos times são a versão para fundo claro (preto + verde-água). Se um dia vierem versões brancas dos logos, dá para voltar a usar cards pretos mudando os tokens.

Para ajustar, mexa só no topo de `src/estilos.css`, na seção “TOKENS” (`--cor-marca`, `--cor-tinta`, `--altura-logo`…). Todo o hub muda junto.

## Como funciona

```
lading-pages-xpi/
├── times.config.mjs         ← o único arquivo do dia a dia
├── imagens/                 ← logos da XP Inc. e dos times (veja LEIA-ME.md)
├── src/
│   ├── estilos.css          ← design tokens + componentes (vai embutido no HTML)
│   ├── hub.js               ← busca (times, ramificações, trilhas, cursos) e abrir o acordeão pelos links
│   └── vlibras.js           ← inicia o VLibras (só publicado com acessibilidade.vlibras: true)
├── tools/
│   ├── build.mjs            ← npm run build: gera dist/
│   ├── check.mjs            ← npm run check: valida config e página gerada
│   ├── preview.mjs          ← npm run preview: servidor local + simulação do D2L
│   ├── hub.test.mjs         ← testes das regras (rodam dentro do check)
│   ├── fixtures/            ← config de demonstração + logos de exemplo
│   └── lib/                 ← leitura da config, validação, template HTML
└── dist/                    ← gerada pelo build (não vai para o git)
```

- **Zero dependências:** só Node (veja `.nvmrc`). Nada para atualizar e nenhum `npm audit fix`.
- **Segura no iframe:** a página não carrega nada de fora (sem CDN, fontes externas ou rastreadores), com uma única exceção opcional, o VLibras (veja acima). Todo texto da config é escapado e uma Content-Security-Policy bloqueia scripts e estilos que não sejam os do próprio hub. O script não acessa a página do D2L.
- **Funciona sem JavaScript:** a lista é HTML pronto. O script só acrescenta a busca.
- **Busca:** procura times (nome, sigla, descrição e palavras-chave), ramificações (nome, etiquetas e palavras-chave), trilhas e cursos (cada curso aparece uma vez, mesmo estando em várias trilhas). Compara o começo das palavras, sem diferenciar acentos: "lider" acha Liderança. Os resultados aparecem logo abaixo da caixa: time e curso levam ao link; ramificação e trilha abrem o acordeão e rolam até ela. Atalhos: `/` foca a busca, as setas percorrem os resultados, `Esc` limpa e `Enter` abre o resultado quando sobra um só.
- **Acordeão:** feito com o elemento nativo do navegador (`<details>`), então abre e fecha mesmo sem JavaScript e funciona com teclado (Enter ou Espaço na linha).
- **Acessível:** navegação por teclado com foco visível, link para pular para a lista, anúncio do número de resultados para leitor de tela, contraste AA, respeito a “reduzir movimento” e, se ligado, tradução para Libras com o VLibras.
- **Não indexada:** `noindex` (é uma página de uso interno).

## Problemas comuns

- **`npm run check` aponta uma linha:** quase sempre falta vírgula no fim do bloco anterior, ou uma aspa não foi fechada.
- **“Este campo não existe”:** erro de digitação no nome do campo (ex.: `descriçao` em vez de `descricao`).
- **Todos os cards aparecem “Em breve”:** o `d2l.endereco` está vazio.
- **Porta em uso no preview:** feche o outro preview ou use outra porta: `$env:PORT=4181; npm run preview`.
