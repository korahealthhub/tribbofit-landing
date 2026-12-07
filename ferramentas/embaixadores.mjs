// Gera, a partir de /embaixadores.json (07/12/2026):
//  - /js/embaixadores.js: a lista que o quiz le (window.TF_EMBAIXADORES). A CSP do quiz nao deixa buscar o .json.
//  - /c/APELIDO/index.html: o link curto de cada embaixador, com a previa da pagina da caneta no WhatsApp (c/ir.js leva ao quiz).
// Apaga as pastas c/APELIDO/ de quem saiu da lista (so as geradas aqui, com a marca GERADO_EMBAIXADORES).
// Uso: node ferramentas/embaixadores.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MARCA = 'GERADO_EMBAIXADORES';
const dados = JSON.parse(fs.readFileSync(path.join(RAIZ, 'embaixadores.json'), 'utf8'));
const lista = dados.embaixadores;
if (!Array.isArray(lista)) throw new Error('embaixadores.json sem a lista "embaixadores"');

const APELIDO = /^[a-z0-9][a-z0-9-]{1,29}$/;
const CODIGO = /^[A-Za-z0-9_-]{1,64}$/;
const mapa = {};
const codigos = new Set();
for (const e of lista) {
  if (!APELIDO.test(e.apelido || '')) throw new Error(`apelido invalido: "${e.apelido}" (minusculas, numeros e hifen, 2 a 30)`);
  if (e.apelido === 'ir') throw new Error('apelido "ir" e reservado (c/ir.js)');
  if (mapa[e.apelido]) throw new Error(`apelido repetido: ${e.apelido}`);
  for (const k of ['mensal', 'anual']) {
    if (!CODIGO.test(e[k] || '')) throw new Error(`${e.apelido}: codigo do ${k} invalido: "${e[k]}"`);
    if (codigos.has(e[k])) throw new Error(`${e.apelido}: codigo repetido na lista: ${e[k]}`);
    codigos.add(e[k]);
  }
  if (Object.keys(e).some((k) => !['apelido', 'mensal', 'anual'].includes(k))) throw new Error(`${e.apelido}: so apelido, mensal e anual (o .json e publico no site)`);
  mapa[e.apelido] = { mensal: e.mensal, anual: e.anual };
}

fs.writeFileSync(path.join(RAIZ, 'js', 'embaixadores.js'),
  `// ${MARCA}: nao edite. Sai de /embaixadores.json (node ferramentas/embaixadores.mjs).\n` +
  `// Apelido -> codigos do ?affiliate= da Cakto por produto (mensal 6fxjnt9, anual 4ygww7e). Lido pelo quiz (quiz2/app.js).\n` +
  `window.TF_EMBAIXADORES = ${JSON.stringify(mapa, null, 2)};\n`);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const TITULO = 'Tribbo Fit: o app que te ajuda a emagrecer melhor com a caneta, sem perder músculo';
const DESCR = 'Doses, peso, efeitos colaterais, treino e dieta num app só. Funciona com semaglutida, tirzepatida e manipuladas.';
const ALT = 'Tribbo Fit, o app que te ajuda a emagrecer melhor com a caneta, sem perder músculo: a tela inicial com o card Sua caneta e o Tribu dizendo que lembra da aplicação e monta o treino e o cardápio';
const IMG = 'https://tribbofit.com.br/caneta/og-2.jpg';
const pagina = (ap) => `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<!-- ${MARCA}: nao edite. Sai de /embaixadores.json (node ferramentas/embaixadores.mjs). -->
<!-- /c/${ap}/: link do embaixador "${ap}" -> quiz da caneta (/quiz2/?publico=caneta&emb=${ap}), pelo /c/ir.js. -->
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${esc(TITULO)}</title>
<meta name="description" content="${esc(DESCR)}">
<link rel="icon" href="/plano/assets/icones/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/plano/assets/icones/apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Tribbo Fit">
<meta property="og:locale" content="pt_BR">
<meta property="og:url" content="https://tribbofit.com.br/c/${ap}/">
<meta property="og:title" content="${esc(TITULO)}">
<meta property="og:description" content="${esc(DESCR)}">
<meta property="og:image" content="${IMG}">
<meta property="og:image:secure_url" content="${IMG}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(ALT)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(TITULO)}">
<meta name="twitter:description" content="${esc(DESCR)}">
<meta name="twitter:image" content="${IMG}">
<style>body{background:#F8F5F4}</style>
<script src="/c/ir.js" data-emb="${ap}"></script>
</head>
<body>
<noscript><a href="/quiz2/?publico=caneta&amp;emb=${ap}" style="font-family:sans-serif">Criar meu plano grátis</a></noscript>
</body>
</html>
`;

const dirC = path.join(RAIZ, 'c');
fs.mkdirSync(dirC, { recursive: true });
for (const ap of Object.keys(mapa)) {
  fs.mkdirSync(path.join(dirC, ap), { recursive: true });
  fs.writeFileSync(path.join(dirC, ap, 'index.html'), pagina(ap));
}
for (const d of fs.readdirSync(dirC, { withFileTypes: true })) {
  if (!d.isDirectory() || mapa[d.name]) continue;
  const arq = path.join(dirC, d.name, 'index.html');
  if (fs.existsSync(arq) && fs.readFileSync(arq, 'utf8').includes(MARCA)) { fs.rmSync(path.join(dirC, d.name), { recursive: true }); console.log('saiu: c/' + d.name + '/'); }
}
console.log(`ok: ${Object.keys(mapa).length} embaixador(es): ${Object.keys(mapa).map((a) => 'c/' + a + '/').join(' ')}`);
