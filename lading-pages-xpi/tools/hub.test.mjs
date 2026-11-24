/**
 * npm test — testes das regras do hub (rodam também dentro do npm run check).
 * Usam configs montadas aqui e a demo em tools/fixtures/, nunca a config real.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { loadConfig, validateConfig } from './lib/config.mjs';
import { PROJECT_DIR } from './lib/project.mjs';
import { renderPage } from './lib/render.mjs';
import { generateSite } from './lib/site.mjs';
import { courseCountIn, makeInitials } from './lib/text.mjs';

const imagesDir = join(PROJECT_DIR, 'imagens');
const DEMO = join(PROJECT_DIR, 'tools', 'fixtures', 'demo.config.mjs');

function baseConfig(overrides = {}) {
  return {
    d2l: { endereco: 'https://exemplo.brightspace.com', abrirEm: '_top' },
    marca: { nome: 'XP Inc.', logo: '' },
    textos: {
      tituloAba: 'Hub',
      rotulo: '',
      titulo: 'Escolha o seu time',
      subtitulo: '',
      botao: 'Acessar home',
      emBreve: 'Em breve',
      rodape: '',
    },
    busca: { aPartirDe: 3, placeholder: 'Buscar time' },
    ordem: 'alfabetica',
    times: [
      { nome: 'Tecnologia', home: 101 },
      { nome: 'Ética e Conduta', home: '/d2l/home/202' },
      { nome: 'Atendimento', home: '' },
    ],
    ...overrides,
  };
}

const validate = (config) => validateConfig(config, { imagesDir });
const errorsOf = (result) => result.issues.filter((issue) => issue.level === 'erro');
const warningsOf = (result) => result.issues.filter((issue) => issue.level === 'aviso');

test('monta o link da home a partir do número ou do caminho /d2l/', () => {
  const { data } = validate(baseConfig());
  const urls = Object.fromEntries(data.times.map((team) => [team.nome, team.url]));
  assert.equal(urls.Tecnologia, 'https://exemplo.brightspace.com/d2l/home/101');
  assert.equal(urls['Ética e Conduta'], 'https://exemplo.brightspace.com/d2l/home/202');
  assert.equal(urls.Atendimento, null);
});

test('ordena em ordem alfabética do português (acento não joga o time para o fim)', () => {
  const { data } = validate(baseConfig());
  assert.deepEqual(
    data.times.map((team) => team.nome),
    ['Atendimento', 'Ética e Conduta', 'Tecnologia'],
  );
});

test('ordem manual mantém a ordem da lista', () => {
  const { data } = validate(baseConfig({ ordem: 'manual' }));
  assert.deepEqual(
    data.times.map((team) => team.nome),
    ['Tecnologia', 'Ética e Conduta', 'Atendimento'],
  );
});

test('time sem home vira "Em breve" com aviso, sem erro', () => {
  const result = validate(baseConfig());
  assert.equal(errorsOf(result).length, 0);
  assert.match(warningsOf(result)[0].message, /Atendimento/);
});

test('sem endereço do D2L, times com número ficam "Em breve" e o aviso aponta o campo', () => {
  const result = validate(baseConfig({ d2l: { endereco: '', abrirEm: '_top' } }));
  assert.equal(errorsOf(result).length, 0);
  assert.ok(result.data.times.every((team) => team.url === null));
  assert.ok(warningsOf(result).some((issue) => issue.field === 'd2l → endereco'));
});

test('cursos e trilhas fora de uma ramificação são recusados, com a indicação de onde ficam', () => {
  for (const field of ['cursos', 'totalDeCursos', 'trilhas', 'catálogo']) {
    const config = baseConfig();
    config.times[0] = { nome: 'Tecnologia', home: 101, [field]: ['Python'] };
    const errors = errorsOf(validate(config));
    assert.equal(errors.length, 1, field);
    assert.match(errors[0].message, /ficam dentro de uma ramificação/, field);
  }
});

test('recusa textos que contam cursos', () => {
  const config = baseConfig();
  config.times[0] = { nome: 'Tecnologia', home: 101, descricao: 'Mais de 120 cursos de engenharia.' };
  config.textos.subtitulo = 'São +300 trilhas no total.';
  const errors = errorsOf(validate(config));
  assert.equal(errors.length, 2);
  assert.ok(errors.every((issue) => /quantidade de cursos/.test(issue.message)));
  assert.equal(courseCountIn('Formação contínua para o relacionamento com clientes.'), null);
  assert.equal(courseCountIn('1.200 conteúdos'), '1.200 conteúdos');
});

test('recusa http://, endereço com caminho e campos com erro de digitação', () => {
  const config = baseConfig({ d2l: { endereco: 'https://exemplo.brightspace.com/d2l/home', abrirEm: '_top' } });
  config.times[0] = { nome: 'Tecnologia', home: 'http://exemplo.brightspace.com/d2l/home/1', descricão: 'x' };
  const messages = errorsOf(validate(config)).map((issue) => `${issue.field}: ${issue.message}`);
  assert.equal(messages.length, 3, messages.join('\n'));
  assert.ok(messages.some((m) => m.startsWith('d2l → endereco')));
  assert.ok(messages.some((m) => /home: .*https:\/\//.test(m)));
  assert.ok(messages.some((m) => /descricão: Este campo não existe/.test(m)));
});

test('endereço do D2L inválido dá só o erro (sem o aviso de campo vazio)', () => {
  const result = validate(baseConfig({ d2l: { endereco: 'http://exemplo.brightspace.com', abrirEm: '_top' } }));
  const onBase = result.issues.filter((issue) => issue.field === 'd2l → endereco');
  assert.deepEqual(onBase.map((issue) => issue.level), ['erro']);
});

test('erro de digitação na config informa a linha', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'hub-times-'));
  try {
    const file = join(dir, 'quebrada.config.mjs');
    writeFileSync(file, "export default {\n  times: [\n    { nome: 'A' }\n    { nome: 'B' },\n  ],\n};\n");
    const loaded = await loadConfig(file);
    assert.equal(loaded.ok, false);
    assert.equal(loaded.issue.field, 'linha 4');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('recusa nomes repetidos, ignorando acento e maiúsculas', () => {
  const config = baseConfig();
  config.times.push({ nome: 'ETICA E CONDUTA', home: 303 });
  const errors = errorsOf(validate(config));
  assert.equal(errors.length, 1);
  assert.match(errors[0].message, /Repete o nome/);
});

test('recusa HTML nos textos', () => {
  const config = baseConfig();
  config.times[0] = { nome: 'Tecnologia <b>nova</b>', home: 101 };
  assert.match(errorsOf(validate(config))[0].message, /HTML/);
});

test('gera siglas legíveis e respeita a sigla informada', () => {
  assert.equal(makeInitials('Assessoria de Investimentos'), 'AI');
  assert.equal(makeInitials('Dados e Analytics'), 'DA');
  assert.equal(makeInitials('Liderança'), 'LI');
  assert.equal(makeInitials('Ética'), 'ÉT');
  const config = baseConfig();
  config.times[0] = { nome: 'Tecnologia', home: 101, sigla: 'ti' };
  const team = validate(config).data.times.find((t) => t.nome === 'Tecnologia');
  assert.equal(team.sigla, 'TI');
});

test('busca ignora acentos e aceita palavras-chave', () => {
  const config = baseConfig();
  config.times[0] = { nome: 'Tecnologia', home: 101, palavrasChave: ['TI', 'Segurança'] };
  const team = validate(config).data.times.find((t) => t.nome === 'Tecnologia');
  assert.match(team.busca, /\bseguranca\b/);
  assert.match(team.busca, /\bti\b/);
});

test('a busca só aparece a partir do número configurado', () => {
  assert.equal(validate(baseConfig()).data.busca.ativa, true);
  assert.equal(validate(baseConfig({ busca: { aPartirDe: 4, placeholder: 'Buscar' } })).data.busca.ativa, false);
  assert.equal(validate(baseConfig({ busca: { aPartirDe: 0, placeholder: 'Buscar' } })).data.busca.ativa, false);
});

test('escapa caracteres especiais dos textos no HTML', () => {
  const config = baseConfig();
  config.times[0] = { nome: 'P&D "Labs"', home: 101 };
  const { data } = validate(config);
  const html = renderPage({ data, css: '', cssHash: 'sha256-x', script: '' });
  assert.match(html, /P&amp;D &quot;Labs&quot;|P&amp;D "Labs"/);
  assert.doesNotMatch(html, /P&D/);
});

test('links em nova aba levam rel="noopener noreferrer" e aviso para leitor de tela', () => {
  const { data } = validate(baseConfig({ d2l: { endereco: 'https://exemplo.brightspace.com', abrirEm: '_blank' } }));
  const html = renderPage({ data, css: '', cssHash: 'sha256-x', script: '' });
  assert.match(html, /target="_blank" rel="noopener noreferrer"/);
  assert.match(html, /abre em nova aba/);
});

test('logo de time: arquivo precisa existir em imagens/ e não pode ter pasta no nome', () => {
  const dir = mkdtempSync(join(tmpdir(), 'hub-imagens-'));
  try {
    writeFileSync(join(dir, 'logo-academy.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');
    const config = baseConfig();
    config.times = [
      { nome: 'Academy', home: 1, logo: 'logo-academy.svg' },
      { nome: 'Atendimento', home: 2, logo: 'nao-existe.png' },
      { nome: 'Gente e Cultura', home: 3, logo: '../segredo.svg' },
    ];
    const result = validateConfig(config, { imagesDir: dir });
    const errors = errorsOf(result).map((issue) => `${issue.field}: ${issue.message}`);
    assert.equal(errors.length, 2, errors.join('\n'));
    assert.ok(errors.some((m) => /Atendimento.*logo: O arquivo imagens\/nao-existe\.png não existe/.test(m)));
    assert.ok(errors.some((m) => /Gente e Cultura.*logo: Precisa ser só o nome/.test(m)));
    assert.equal(result.data.times.find((t) => t.nome === 'Academy').logo, 'logo-academy.svg');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('sem logo da marca, o topo não mostra nada no lugar dele', () => {
  const { data } = validate(baseConfig());
  const html = renderPage({ data, css: '', cssHash: 'sha256-x', script: '' });
  assert.doesNotMatch(html, /class="marca/);
  assert.doesNotMatch(html, /class="topo/);
});

test('com logo, o card mostra a imagem (decorativa); sem logo, mostra a sigla', () => {
  const { data } = validate(baseConfig());
  data.times[0].logoSrc = 'assets/img/logo.svg?v=abc';
  const html = renderPage({ data, css: '', cssHash: 'sha256-x', script: '' });
  assert.match(html, /<img class="time__logo-img" src="assets\/img\/logo\.svg\?v=abc" alt="" /);
  assert.equal((html.match(/class="time__sigla"/g) ?? []).length, data.times.length - 1);
});

test('muitos times ligam a busca (e o script); poucos times esticam a grade', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'hub-muitos-'));
  try {
    const config = baseConfig({ busca: { aPartirDe: 8, placeholder: 'Buscar time' } });
    config.times = Array.from({ length: 8 }, (_, i) => ({ nome: `Time ${String.fromCharCode(65 + i)}`, home: 100 + i }));
    const file = join(dir, 'muitos.config.mjs');
    writeFileSync(file, `export default ${JSON.stringify(config)};\n`);
    const site = await generateSite({ configFile: file });
    assert.equal(site.ok, true, JSON.stringify(site.issues, null, 2));
    assert.match(site.html, /<script src="assets\/hub\.js\?v=[0-9a-f]{10}" defer><\/script>/);
    assert.ok(site.files.has('assets/hub.js'));
    assert.match(site.html, /class="times__grade" id="lista-times"/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('ramificações: links montados como os do time, na ordem da config, com busca própria', () => {
  const config = baseConfig();
  config.times[0] = {
    nome: 'Institucional',
    home: 101,
    ramificacoes: [
      { nome: 'Onboarding e Cultura XP', home: 201 },
      { nome: 'Liderança', home: '' },
      { nome: 'Outros: Xtags', home: '/d2l/home/203', palavrasChave: ['Jovem Aprendiz'] },
    ],
  };
  const result = validate(config);
  assert.equal(errorsOf(result).length, 0);
  const team = result.data.times.find((t) => t.nome === 'Institucional');
  assert.deepEqual(
    team.ramos.map((r) => [r.nome, r.url]),
    [
      ['Onboarding e Cultura XP', 'https://exemplo.brightspace.com/d2l/home/201'],
      ['Liderança', null],
      ['Outros: Xtags', 'https://exemplo.brightspace.com/d2l/home/203'],
    ],
  );
  assert.match(team.ramos[2].busca, /\bjovem aprendiz\b/);
  assert.ok(warningsOf(result).some((w) => w.field === 'ramificacoes' && /Institucional → Liderança/.test(w.message)));
});

test('ramificações: recusa campo errado, nome repetido e curso fora do formato; avisa acima de 8', () => {
  const config = baseConfig();
  config.times[0] = {
    nome: 'Institucional',
    home: 101,
    ramificacoes: [
      { nome: 'Liderança', home: 1, cursos: ['Gestão 1'] },
      { nome: 'liderança', home: 2 },
      { nome: 'B2B', link: 3 },
    ],
  };
  const messages = errorsOf(validate(config)).map((issue) => `${issue.field}: ${issue.message}`);
  assert.equal(messages.length, 3, messages.join('\n'));
  assert.ok(messages.some((m) => /cursos nº 1: Não é um bloco/.test(m)));
  assert.ok(messages.some((m) => /Repete a ramificação nº 1/.test(m)));
  assert.ok(messages.some((m) => /→ link: Este campo não existe/.test(m)));

  const many = baseConfig();
  many.times[0] = { nome: 'Institucional', home: 101, ramificacoes: Array.from({ length: 9 }, (_, i) => ({ nome: `Tema ${i + 1}`, home: 300 + i })) };
  assert.ok(warningsOf(validate(many)).some((w) => /9 ramificações; o recomendado é até 8/.test(w.message)));
});

function branchesConfig() {
  const config = baseConfig();
  config.times = [
    {
      nome: 'Institucional',
      home: 101,
      ramificacoes: [
        {
          nome: 'Liderança',
          descricao: 'Desenvolvimento de líderes.',
          home: 201,
          etiquetas: ['Gestores'],
          cursos: [
            { nome: 'Curso A', home: 301, duracao: '2 horas', nivel: 'Introdutório' },
            { nome: 'Curso B', home: 302 },
            { nome: 'Curso C', home: 303 },
            { nome: 'Curso F', home: '' },
            { nome: 'Curso Avulso', home: 304 },
          ],
          trilhas: [
            { nome: 'Trilhas de Liderança ABC', cursos: ['Curso A', 'curso b', 'Curso C'] },
            { nome: 'Trilhas de Liderança Combinação', cursos: ['Curso B', 'Curso C', 'Curso F'], home: 401 },
          ],
        },
        { nome: 'Banco de Atacado' },
      ],
    },
    { nome: 'Academy', home: 102 },
  ];
  return config;
}

const institucional = (data) => data.times.find((t) => t.nome === 'Institucional');

test('trilhas citam os cursos pelo nome (sem diferenciar maiúsculas); curso em 2+ trilhas é reaproveitado', () => {
  const result = validate(branchesConfig());
  assert.equal(errorsOf(result).length, 0, JSON.stringify(result.issues, null, 2));
  const [lideranca, banco] = institucional(result.data).ramos;
  assert.equal(lideranca.id, 'ramo-institucional-lideranca');
  assert.deepEqual(
    lideranca.trilhas.map((t) => [t.nome, t.cursos.map((c) => c.nome)]),
    [
      ['Trilhas de Liderança ABC', ['Curso A', 'Curso B', 'Curso C']],
      ['Trilhas de Liderança Combinação', ['Curso B', 'Curso C', 'Curso F']],
    ],
  );
  const byName = Object.fromEntries(lideranca.cursos.map((c) => [c.nome, c]));
  assert.equal(byName['Curso A'].url, 'https://exemplo.brightspace.com/d2l/home/301');
  assert.deepEqual(byName['Curso B'].trilhas, ['Trilhas de Liderança ABC', 'Trilhas de Liderança Combinação']);
  assert.equal(byName['Curso F'].url, null);
  assert.deepEqual(lideranca.avulsos.map((c) => c.nome), ['Curso Avulso']);
  assert.equal(lideranca.trilhas[1].url, 'https://exemplo.brightspace.com/d2l/home/401');
  assert.ok(warningsOf(result).some((w) => w.field === 'cursos' && /Curso F/.test(w.message)));
  assert.ok(warningsOf(result).some((w) => w.field === 'ramificacoes' && /Banco de Atacado/.test(w.message)));
  assert.ok(!warningsOf(result).some((w) => /Liderança»?\.?$/.test(w.message) && w.field === 'ramificacoes'), 'ramificação com trilhas não é "vazia"');
  assert.equal(banco.trilhas.length, 0);
});

test('trilha que cita curso não cadastrado dá erro com os nomes disponíveis; curso repetido também', () => {
  const config = branchesConfig();
  const branch = config.times[0].ramificacoes[0];
  branch.trilhas[0].cursos.push('Curso X');
  branch.cursos.push({ nome: 'curso a', home: 999 });
  const errors = errorsOf(validate(config));
  assert.equal(errors.length, 2, errors.map((e) => e.message).join('\n'));
  const missing = errors.find((e) => /Curso X/.test(e.message));
  assert.match(missing.field, /trilhas nº 1 \(«Trilhas de Liderança ABC»\) → cursos nº 4/);
  assert.match(missing.fix, /«Curso A», «Curso B»/);
  assert.ok(errors.some((e) => /Repete o curso «Curso A»/.test(e.message)));
});

test('trilha sem cursos é erro; contagem escrita à mão continua recusada; limites só avisam', () => {
  const config = branchesConfig();
  const branch = config.times[0].ramificacoes[0];
  branch.trilhas.push({ nome: 'Vazia', cursos: [] });
  branch.etiquetas = ['2 Cursos'];
  const messages = errorsOf(validate(config)).map((issue) => `${issue.field}: ${issue.message}`);
  assert.equal(messages.length, 2, messages.join('\n'));
  assert.ok(messages.some((m) => /«Vazia»\) → cursos: A trilha precisa de uma lista/.test(m)));
  assert.ok(messages.some((m) => /etiquetas nº 1: Cita uma quantidade de cursos/.test(m)));

  const many = branchesConfig();
  const manyBranch = many.times[0].ramificacoes[0];
  manyBranch.cursos = Array.from({ length: 13 }, (_, i) => ({ nome: `Curso ${i + 1}`, home: 500 + i }));
  manyBranch.trilhas = [{ nome: 'Grande', cursos: manyBranch.cursos.map((c) => c.nome) }];
  assert.ok(warningsOf(validate(many)).some((w) => /13 cursos; o recomendado é até 12/.test(w.message)));
});

test('card: ramificações viram etiquetas (sem números) que levam ao acordeão; link do time só no cabeçalho', () => {
  const { data } = validate(branchesConfig());
  const html = renderPage({ data, css: '', cssHash: 'sha256-x', script: 'assets/hub.js?v=1' });
  assert.match(html, /<article class="time time--link time--com-ramos">\s*<div class="time__cabeca">/);
  assert.match(html, /<li><a class="chip" href="#ramo-institucional-lideranca">Liderança<\/a><\/li>/);
  assert.match(html, /<article class="time time--link">/, 'time sem ramificações continua com o card todo clicável');
  assert.doesNotMatch(html, /ramo__num|<ol|times__grade--arvore|destaque/, 'sem numeração, linhas de organograma nem destaques');
});

test('seção do time: trilhas com contagem calculada, cards de curso, selo de reaproveitado e cursos fora de trilhas', () => {
  const { data } = validate(branchesConfig());
  const html = renderPage({ data, css: '', cssHash: 'sha256-x', script: 'assets/hub.js?v=1' });
  assert.match(html, /<details class="ramo" id="ramo-institucional-lideranca" name="explorar-institucional" open data-ramo/);
  assert.match(html, /Caminhos de aprendizagem · 2 trilhas · 5 cursos/);
  assert.match(html, /<section class="trilha" id="trilha-institucional-lideranca-trilhas-de-lideranca-abc" tabindex="-1"/);
  assert.match(html, /Caminho de aprendizagem · 3 cursos<\/p>\s*<h3 class="trilha__nome"[^>]*>Trilhas de Liderança ABC<\/h3>/);
  assert.match(html, /<a class="trilha__acessar" href="https:\/\/exemplo\.brightspace\.com\/d2l\/home\/401" target="_top">Acessar trilha/);

  /* Curso B está nas duas trilhas: aparece duas vezes, sempre com o mesmo link e o selo. */
  const cursoB = [...html.matchAll(/<li class="cursos__item cursos__item--reuso" data-curso data-id="curso-institucional-lideranca-curso-b"[^>]*><a class="curso" href="([^"]+)"/g)];
  assert.equal(cursoB.length, 2);
  assert.ok(cursoB.every((m) => m[1] === 'https://exemplo.brightspace.com/d2l/home/302'));
  assert.match(html, /<span class="curso__reuso" title="Também em: Trilhas de Liderança ABC, Trilhas de Liderança Combinação"><svg[^>]*>.*?<\/svg>Reaproveitado<\/span>/);
  assert.match(html, /data-id="curso-institucional-lideranca-curso-a"[^>]*><a class="curso"[^>]*><span class="curso__topo"><span class="curso__tipo">Curso<\/span><\/span><span class="curso__meta">/, 'Curso A (uma trilha só) sem selo');
  assert.match(html, /<div class="curso curso--em-breve">.*Curso F.*<span class="curso__selo">Em breve<\/span>/);
  assert.match(html, /<p class="ramo__secao">Cursos fora de trilhas<\/p>[\s\S]*Curso Avulso/);
  assert.match(html, /<a class="ramo__acessar" href="https:\/\/exemplo\.brightspace\.com\/d2l\/home\/201" target="_top">Acessar Liderança/);
  assert.match(html, /<p class="ramo__descricao ramo__descricao--vazia">Em breve<\/p>/, 'ramificação vazia mostra "Em breve"');
  assert.equal((html.match(/<section class="explorar"/g) ?? []).length, 1, 'só times com ramificações ganham seção');
});

test('com ramificações, o hub.js entra mesmo com a busca desligada', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'hub-ramos-'));
  try {
    const config = branchesConfig();
    config.busca = { aPartirDe: 0, placeholder: 'Buscar' };
    const file = join(dir, 'ramos.config.mjs');
    writeFileSync(file, `export default ${JSON.stringify(config)};\n`);
    const site = await generateSite({ configFile: file });
    assert.equal(site.ok, true, JSON.stringify(site.issues, null, 2));
    assert.match(site.html, /<script src="assets\/hub\.js\?v=[0-9a-f]{10}" defer><\/script>/);
    assert.doesNotMatch(site.html, /data-busca-area/, 'sem caixa de busca');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('VLibras: desligado sem o bloco acessibilidade; valor inválido é recusado', () => {
  assert.equal(validate(baseConfig()).data.acessibilidade.vlibras, false);
  const result = validate(baseConfig({ acessibilidade: { vlibras: 'sim' } }));
  assert.match(errorsOf(result)[0].message, /true \(ligado\) ou false/);
});

test('VLibras ligado: plugin oficial + arquivo de início, bloco do widget e CSP só com o gov.br', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'hub-vlibras-'));
  try {
    const file = join(dir, 'vlibras.config.mjs');
    writeFileSync(file, `export default ${JSON.stringify(baseConfig({ acessibilidade: { vlibras: true } }))};\n`);
    const site = await generateSite({ configFile: file });
    assert.equal(site.ok, true, JSON.stringify(site.issues, null, 2));
    const { html } = site;

    const plugin = html.indexOf('<script src="https://vlibras.gov.br/app/vlibras-plugin.js" defer></script>');
    const init = html.search(/<script src="assets\/vlibras\.js\?v=[0-9a-f]{10}" defer><\/script>/);
    assert.ok(plugin > 0 && init > plugin, 'o plugin precisa vir antes do arquivo que o inicia');
    assert.ok(site.files.has('assets/vlibras.js'));
    assert.match(html, /<div vw class="enabled">\s*<div vw-access-button class="active"><\/div>/);

    const csp = html.match(/Content-Security-Policy" content="([^"]+)"/)[1];
    assert.match(csp, /frame-src https:\/\/vlibras\.gov\.br/);
    assert.match(csp, /https:\/\/cdn\.jsdelivr\.net\/gh\/spbgovbr-vlibras\//);
    assert.doesNotMatch(csp, /unsafe-eval|wasm|blob:|https:\/\/cdn\.jsdelivr\.net[ ;]/, 'nada além do necessário');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('VLibras desligado: nenhum script ou endereço do gov.br na página', () => {
  const { data } = validate(baseConfig());
  const html = renderPage({ data, css: '', cssHash: 'sha256-x', script: '' });
  assert.doesNotMatch(html, /vlibras|<div vw/i);
  assert.match(html, /style-src 'sha256-x'/);
});

test('a página da demo: hash do CSS confere com a CSP, logos publicados, links no _top e corpo sem cursos', async () => {
  const site = await generateSite({ configFile: DEMO });
  assert.equal(site.ok, true, JSON.stringify(site.issues, null, 2));

  const style = site.html.match(/<style>([\s\S]*?)<\/style>/)[1];
  const hash = createHash('sha256').update(style, 'utf8').digest('base64');
  assert.ok(site.html.includes(`style-src 'sha256-${hash}'`), 'o hash da CSP precisa bater com o <style>');

  assert.equal((site.html.match(/class="time__link"/g) ?? []).length, 3);
  assert.equal((site.html.match(/target="_top"/g) ?? []).length, 3);
  assert.equal((site.html.match(/class="time__logo-img"/g) ?? []).length, 2);
  assert.match(site.html, /<header class="hero">\s*<div class="hero__conteudo">\s*<p class="marca"><img class="marca__logo" src="assets\/img\/exemplo-logo-marca\.svg\?v=[0-9a-f]{10}" alt="XP Inc\." \/><\/p>/);
  assert.doesNotMatch(site.html, /class="topo/, 'sem barra branca no topo');
  assert.ok(site.files.has('assets/img/exemplo-logo-time.svg'));
  assert.ok(site.files.has('assets/img/exemplo-logo-marca.svg'));
  assert.match(site.html, /class="times__grade times__grade--poucos"/);
  assert.doesNotMatch(site.html, /<script/, '3 times: sem busca, sem script');
  assert.doesNotMatch(site.html.split('</head>')[1], /\bcursos?\b/i, 'a demo não tem ramificações, então o corpo não cita cursos');
});
