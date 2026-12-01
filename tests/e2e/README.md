# Robô de teste do /quiz2/

Percorre o quiz de verdade, num navegador, da primeira tela até o preço, nas duas versões (v3 e control). **Rode antes de todo push que mexe no quiz e só faça o push se tudo passar.**

Roda numa prévia local do site. PostHog, Supabase e Cakto ficam presos dentro do teste: nenhum evento, lead ou checkout sai para fora.

## Instalar (uma vez)

```sh
cd tests/e2e
npm run instalar
```

Isso instala o Playwright e os navegadores Chromium (Android) e WebKit (iPhone).

## Rodar

```sh
cd tests/e2e
npm test           # os 48 percursos ponta a ponta (~10 min)
npm run building   # as 48 checagens da tela "montando o plano" (~5 min)
npm run tudo       # os dois: é o que rodar antes do push
```

Cada linha mostra `OK` ou `FALHA` com o motivo. No fim aparece `Tudo passou: pode fazer o push.` ou `NAO FACA O PUSH`. O comando também termina com código 1 quando algo falha. Os detalhes de cada percurso ficam em `saida/` (fora do git).

## O que os 48 percursos cobrem

- **Base (24):** 12 perfis × v3 e control:
  - sexo: mulher, homem e "prefiro não informar";
  - os 4 objetivos;
  - os 4 locais de treino;
  - com e sem dor ou condição de saúde;
  - cardápio pronto, montar sozinho e nutricionista;
  - com e sem foco de treino;
  - com e sem alergia ou alimento que não come.

  Os navegadores se revezam (Safari, Instagram e Facebook no iPhone; Chrome, Instagram e Facebook no Android), assim como as larguras (320, 360, 390 e 414) e a rede (normal, 3G e imagens com 6 s de atraso).
- **Falhas (12):**
  - quadro de animação chegando 4 ms antes do início (o defeito que travava a building em 0%);
  - erro no 1º temporizador de cada tela;
  - imagens que não carregam.
- **Navegação (8):** voltar 3 telas e responder de novo; recarregar no meio do quiz.
- **Retomada (4):** link `?retomar=`, que abre direto no preço. As respostas de teste ficam em `fixtures/`.

## Critérios, em todos os percursos

1. Chega ao preço sem travar e sem erro no console.
2. Nenhum texto com "undefined", "NaN", "null" ou `{chave}` sem preencher.
3. Todo evento de tela vista sai com o `quiz_variant` certo.
4. O lead é montado com os campos de hoje (envio simulado com sucesso), sem `metaShape`.
5. No preço, cada plano leva à oferta certa: anual `3apmxus`, mensal `6fxjnt9`, trimestral `358bsew`. O botão de compra aparece sem rolar.
6. Nenhuma tela sem botão demora mais de 15 s para avançar sozinha.

Quando mudar um preço ou uma oferta, atualize `ESPERADO` em `quiz.mjs`. Quando a ordem ou o texto de uma opção mudar, ajuste `escolhas()` e `PERFIS` em `quiz.mjs`.

## Arquivos

- `rodar.mjs`: o comando único. Sobe a prévia local, roda tudo em paralelo e diz se pode fazer o push.
- `quiz.mjs`: um percurso ponta a ponta.
- `building.mjs`: uma checagem da tela "montando o plano".
- `servidor.mjs`: a prévia local do site (a raiz do repositório, só em 127.0.0.1).

O site é publicado pelo GitHub Pages a partir do repositório inteiro. Esta pasta também fica acessível no site, mas não tem nenhum segredo, só o código do teste e respostas fictícias.
