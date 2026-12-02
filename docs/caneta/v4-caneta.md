# Quiz V4: o v3 com o ramo da caneta

Aprovado por Roberto Rosa em 01/12/2026 (proposta: https://claude.ai/artifact/3TsHLrT9C8V4qiLbqjF4B4). Pedidos em [prompts/](prompts/); pesquisa dos concorrentes em [pesquisa/](pesquisa/): [quiz do Monju](pesquisa/2026-12-01_quiz-monju.md), [quiz do Monjamy](pesquisa/2026-12-02_quiz-monjamy.md) e [Monju x Monjamy](pesquisa/2026-12-02_monju_x_monjamy_funil.md). **Não vai ao ar** até o app ter o controle da caneta aprovado nas lojas. Fica no branch `v4-caneta`, sem deploy e sem mexer na flag `quiz_v3`.

## Como abrir (só teste)

- `/quiz2/?quiz_v4=1&utm_campaign=..._caneta_...` (ou `&publico=caneta`): o funil do anúncio de caneta. Abre direto na fase do tratamento, sem capa.
- `/quiz2/?quiz_v4=1` sem a campanha de caneta: o v3 de hoje, sem nenhuma mudança (02/12/2026: a caneta só existe para quem vem do anúncio de caneta).
- Fora do sorteio v3 x control: nada é gravado no aparelho e a flag não é pedida (quiz2/retomar.js).
- `&ref=CODIGO`: código de indicação pelo link (vai para a Cakto como `coupon`).
- Chaves (quiz2/caneta.js, `CHAVES`), com parâmetro de teste:
  - `telasApp`: ligada (o quiz só vai ao ar com o app pronto). `&v4_app=0` desliga o lembrete da aplicação e o registro de sintomas.
  - `ancora`: ligada. `&v4_ancora=0` desliga, para o teste A/B.
- Vídeos da tela da solução: `VIDEOS` em quiz2/caneta.js (mp4 em loop, sem som, em quiz2/assets/caneta/). Sem vídeo, a tela usa o print do app.

Eventos do V4 saem com `quiz_variant: 'v4'` e o lead com `quizVersion: 'v4'`: não entram na leitura v3 x control.

## Arquivos

| Arquivo | O que tem |
| --- | --- |
| quiz2/caneta.js | Chaves, remédios e doses, fontes, textos, ordem das telas (TF.passosV4) e as telas novas e alteradas |
| quiz2/caneta.css | Estilo das telas do V4 (só baixa no V4) |
| quiz2/app.js | Ganchos: carrega caneta.js no V4, quiz_variant e ramo nos eventos, campos no lead, resumo, preço e cupom da Cakto |
| quiz2/retomar.js | `?quiz_v4=1` abre o v3 com o V4, fora do sorteio |
| js/medida.js | `ramo` na lista PERMITIDAS (aprovado em 01/12/2026) |
| tests/e2e | 16 percursos do V4 (rodar.mjs) e o modo de prints (`SHOTS=<pasta> node quiz.mjs ...`) |

## Campos novos do lead (web_leads.answers), para o app ler

| Campo | Tipo e valores | De onde vem |
| --- | --- | --- |
| `quizVersion` | `'v4'` | Todo lead do V4 |
| `medicationCategories` | `['glp1']` no anúncio de caneta; vazia fora dele | Calculado |
| `supplementsUsage` | `'medications'` no anúncio de caneta (a 40A não aparece nele) | Calculado |
| `glp1Status` | `'using'` (já aplica), `'planning'` (ainda não começou) ou `'none'` (fora do anúncio de caneta) | C1 |
| `glp1Medication` | `mounjaro`, `ozempic`, `wegovy`, `rybelsus`, `trulicity`, `saxenda`, `victoza`, `olire`, `manipulado`, `outro`; ou `null` | C2 |
| `glp1DoseChoice` | `'lista'` (dose da lista), `'personalizada'` (digitada), `'nao_sei'`; ou `null` | C3 |
| `glp1DoseMg` | número em mg (ex.: `2.5`, `0.75`), ou `null` com "Ainda não sei" | C3 |
| `glp1Frequency` | `daily`, `weekly`, `biweekly`, `monthly`, `custom`, `unknown`; ou `null` | C4 |
| `glp1FrequencyDays` | inteiro de 1 a 90, só com `custom`; senão `null` | C4 |
| `glp1Challenge` | maior dificuldade do tratamento: `food` (alimentação e dieta), `doses` (registro e aplicação de doses), `progress` (visualizar o progresso), `side_effects` (efeitos colaterais e sintomas) | C5 |
| `glp1Weekday` | inteiro de 0 (domingo) a 6 (sábado), só com `weekly` ou `biweekly`; senão `null` | C4D |
| `glp1Concerns` | lista de `lean_mass` (perder massa magra), `regain` (recuperar o peso), `side_effects`, `dose_errors`, `cost` (gastar sem resultado); vazia sem caneta | C7 |
| `glp1StartDate` | `'AAAA-MM-DD'`, só quem já aplica; `null` com "Não lembro a data" ou se ainda não começou | C6 |
| `glp1StartWeightKg` | número (kg, 1 casa), só quem já aplica; senão `null` | C6B |
| `mainDifficulty` | no anúncio de caneta, "Além da caneta": `training`, `food` ou `both` (os mesmos valores do v3) | C10 |
| `entryPath` | `'sem_caneta'` ou `'caneta_anuncio'` | Calculado |
| `specialEvent` | `none`, `wedding`, `trip`, `birthday`, `summer`, `other` | C6E |
| `specialEventDate` | `'AAAA-MM-DD'`, só com data especial; senão `null` | C6F |
| `routineDropoff` | `motivation`, `forget`, `no_results`, `routine`, `first_time`; ou `null` | C7C |
| `refCode` | texto em maiúsculas (letras, números, `_` e `-`, até 40), ou `null` | `?ref=` ou o campo do preço |

Regras para o app pré-preencher o controle da caneta:
- A dose é **só registro** do que a pessoa informou. O app nunca sugere dose, nunca calcula seringa e nunca estima o nível do remédio no corpo.
- `glp1Status = 'planning'`: as respostas estão no futuro ("qual quer usar", "qual dose pretende começar").
- `glp1Frequency` veio pré-marcada pelo remédio (semanal, ou diária no Rybelsus, Saxenda, Victoza e Olire); a pessoa pode ter trocado.

## Mudança proposta no web-lead (NÃO publicada)

Hoje o web-lead descarta toda chave que não conhece (_shared/webAnswers.ts, `sanitizeWebAnswers`). Sem esta mudança, o lead do V4 chega sem nada da caneta, e o `quizVersion` 'v4' também é descartado. Proposta (só medição: fica em web_leads.answers e não vai para o perfil do app, que lê uma lista fixa, nem para a Meta):

```ts
const MEASURE_ENUMS: Record<string, readonly string[]> = {
  quizVersion: ['v1', 'v2', 'v3', 'v4'],
  mainDifficulty: ['training', 'food', 'both', 'consistency'],
  // 01/12/2026: quiz V4 (ramo da caneta). Dado de saúde: só no lead, com o aceite de dados de saúde.
  entryPath: ['sem_caneta', 'caneta_anuncio'],
  glp1Challenge: ['food', 'doses', 'progress', 'side_effects'],
  specialEvent: ['none', 'wedding', 'trip', 'birthday', 'summer', 'other'],
  // 02/12/2026: telas 24 e 25 do Monjamy (o que costuma acontecer depois das primeiras semanas). Nao e dado de saude.
  routineDropoff: ['motivation', 'forget', 'no_results', 'routine', 'first_time'],
  glp1Status: ['using', 'planning', 'none'],
  glp1Medication: ['mounjaro', 'ozempic', 'wegovy', 'rybelsus', 'trulicity', 'saxenda', 'victoza', 'olire', 'manipulado', 'outro'],
  glp1DoseChoice: ['lista', 'personalizada', 'nao_sei'],
  glp1Frequency: ['daily', 'weekly', 'biweekly', 'monthly', 'custom', 'unknown'],
};
// Junto das LISTS: glp1Concerns: ['lean_mass', 'regain', 'side_effects', 'dose_errors', 'cost'].
// Junto dos INTEGER_SETS: glp1Weekday: [0, 1, 2, 3, 4, 5, 6].
// Junto das LISTS: medicationCategories: ['medication', 'supplement', 'glp1'].
// Junto dos NUMBERS: glp1DoseMg: [0.01, 100], glp1FrequencyDays: [1, 90], glp1StartWeightKg: [30, 300].
// Junto dos TEXTS: glp1StartDate e specialEventDate: 10 (conferir o formato AAAA-MM-DD), refCode: 40 (conferir /^[A-Z0-9_-]{1,40}$/).
```

Depois de publicar a função, testar com um lead `utm_source=teste` e conferir que `dropped` (log) volta vazio.

## Nada da caneta vai para a Meta

- **Pixel no navegador:** o /quiz2/ não tem pixel. A CSP do quiz2/index.html só deixa conectar no PostHog e no Supabase (`connect-src https://us.i.posthog.com https://jllkcglzajmzqywyuswq.supabase.co`) e só roda scripts do próprio site (`script-src 'self'`). Nenhum `fbq` no código.
- **API de conversões (servidor):** o Lead sai do web-lead por `_shared/metaCapi.ts`, `buildLeadEvent`. O evento leva só `user_data` com e-mail, telefone, nome (todos em hash), país, id do lead (hash), fbc/fbp, IP e navegador. `LeadEventInput` nem recebe as respostas, e o evento não tem `custom_data`. O cakto-webhook também não manda respostas.
- **PostHog:** só `ramo` (aprovado) e os `step_name` das telas novas. js/medida.js barra o resto (PERMITIDAS). As 2 dificuldades da caneta (`side_effects`, `dose_routine`) não vão como `maior_dificuldade` (app.js, `medir`, e caneta.js, `TF.dificuldadePostHogV4`). O robô confere isso em todo percurso do V4.

## Remédios (01/12/2026)

Registro conferido pela ANVISA (gov.br) e pelas bulas dos fabricantes. O Bulário Eletrônico bloqueia acesso automático: **conferir no Bulário antes de fechar**.

- Na lista: Mounjaro, Ozempic, Wegovy, Rybelsus, Trulicity, Saxenda, Victoza, Olire (EMS), Manipulado, Outro.
- Fora: Zepbound (sem registro no Brasil; a tirzepatida da Lilly é vendida como Mounjaro); Retatrutida, TG e Lipoless (proibidos pela ANVISA, RE 214/2026 e RE 690/2026).
- Também registradas e fora da lista do Monju (decidir se entram): Ozivy, Lirux, Povitztra, Extensior, Owozy, Seemasun, Zempneo, Semavy, Orsema, Loryvia, Moduclick, Conlira.
- Marcas do Monjamy (conferido em 02/12/2026 por notícias, DOU e farmácias; a ANVISA bloqueia consulta automática). **Ozivy, Poviztra, Extensior e Semavy entram no quiz junto com a 1.2.10 do app (o Claude do app avisa); até lá, "Outro"** (decisão do Roberto, 02/12):
  - Ozivy: semaglutida sintética, EMS. Registrada (RE 2.122/2026), para diabetes tipo 2. À venda desde 06/2026.
  - Poviztra: semaglutida (a do Wegovy), Novo Nordisk, distribuída pela Eurofarma. Registrada, para obesidade. À venda desde 10/2025.
  - Extensior: semaglutida (a do Ozempic), Novo Nordisk, distribuída pela Eurofarma. Registrada, para diabetes tipo 2. À venda desde 10/2025.
  - Semavy: semaglutida, Hypera (Mantecorp). Registrada em 07/2026, para diabetes tipo 2. À venda; a ANVISA proibiu a propaganda ao público em 09/2026.
  - **Tirzec: tirzepatida irregular (Paraguai), sem registro e PROIBIDA pela ANVISA (RE 641/2026). Nunca entra.**
- Doses: a tabela do Monju. Não conferidas na bula: Ozempic 2 mg, Trulicity e Olire. A bula do Wegovy permite 7,2 mg em casos específicos (entra como "Dose personalizada").

## Fontes na tela

1. ANVISA, Bulário Eletrônico: https://consultas.anvisa.gov.br/#/bulario/
2. Wilding e colegas, NEJM 2021 (STEP 1): https://pubmed.ncbi.nlm.nih.gov/33567185/
3. Jastreboff e colegas, NEJM 2022 (SURMOUNT-1): https://pubmed.ncbi.nlm.nih.gov/35658024/
4. Mozaffarian e colegas, American Journal of Clinical Nutrition 2025 (posicionamento de 4 sociedades sobre nutrição com GLP-1, inclui treino de força para preservar músculo): https://pubmed.ncbi.nlm.nih.gov/40450457/

Título, autores, revista e ano conferidos pela API oficial do PubMed. As páginas do PubMed e o Bulário bloqueiam robô: clicar em cada link no navegador antes de ir ao ar.

## O funil do anúncio de caneta (03/12/2026, terceira versão)

Cópia do molde comum do Monju e do Monjamy (docs/caneta/pesquisa/2026-12-02_monju_x_monjamy_funil.md), tela por tela, com o visual do Tribbo; depois uma transição clara e o plano completo. Quem já aplica, com frequência semanal e data especial: 48 telas até o preço (22 da caneta, 1 de transição, 19 do plano, 6 de fechamento). Sem data especial: 47. Quem ainda não começou não vê C6 e C6B; com frequência diária, não vê C4D.

**A. A caneta (22)**
1. C1 Em que momento do tratamento você está?
2. C2 Qual medicação você usa?
3. C3 Qual é a sua dose atual?
4. C4 Com que frequência você aplica? ("Para lembrarmos você no dia certo.")
5. C4D Em que dia da semana você aplica?
6. C5 Qual sua maior dificuldade hoje? (alimentação e dieta, registro e aplicação de doses, visualizar meu progresso, efeitos colaterais e sintomas)
7. C5B A solução da resposta: título, vídeo do app no celular (VIDEOS em caneta.js; sem vídeo, o print ou o recorte) e 3 pontos; em doses, a notificação "💉 Hora da sua aplicação"
8. Data de nascimento
9. Como você se identifica? (sexo)
10. Altura
11. Peso, com o IMC ao vivo
12. C6 Quando você começou o tratamento? (só quem já aplica)
13. C6B Qual era o seu peso quando começou? (só quem já aplica)
14. Meta de peso
15. Ritmo
16. C6E Tem alguma data especial chegando? (do Monjamy)
17. C6F Quando é? (só com data especial)
18. 12C "Perder {X} kg é totalmente possível", com o cartão do evento ("Até o casamento, em {data}, a estimativa é você estar perto de {X} kg" ou "Você chega à meta antes do casamento") e "Resultados variam"
19. Nível de atividade
20. C7 O que mais te preocupa daqui pra frente? (com "Efeito sanfona: recuperar o peso quando parar")
21. C7B Preocupações válidas, e o que fazer: um cartão por resposta com o recorte do app que resolve
22. C8 Antes e depois: "Só a caneta" x "Caneta + Tribbo" (a tela "A diferença de ter um plano" do v3, com o corpo pelo sexo)

**B. A transição (1)**
23. C9 "Agora vamos montar o seu treino e a sua alimentação" ("Faltam poucas perguntas")

**C. O plano dela (19; o bloco que ela acha mais difícil vem primeiro)**
24. C10 Além da caneta, o que é mais difícil pra você hoje? (Treinar, Me alimentar, Os dois)
25. C10B "Resolvido: ..." com a tela da solução do treino, da comida ou dos dois
26. a 34. Treino: nível e tempo de treino, onde treina, exercícios com o peso do corpo, dias, duração, cardio, dor/lesão/condição de saúde, foco, "Seu treino está pronto"
35. a 41. Comida: refeições por dia, dieta, alergias, o que não come, orçamento, como quer montar o cardápio, sono (dá os horários das refeições)
42. "Suas metas e seu cardápio estão prontos"

Sem as telas educativas ("Você sabia?"): o molde não tem.

**D. O fechamento (6)**
43. C11 Vitrine "Vamos te ajudar a chegar lá"
44. Prova social (a tela de hoje, com as fotos autorizadas e os depoimentos), onde o Monju põe o "Quem usa, recomenda"
45. Montando o plano: o celular mostra o card da caneta na Home; "Personalizando para Mounjaro®: aplicação semanal...", "Preparando lembretes: toda segunda-feira..."
46. Contato
47. Resumo, com o card "Sua caneta" embaixo do gráfico (remédio e dose, frequência e dia, próxima aplicação, lembrete ligado)
48. Preço com a oferta da caneta e "Controle da caneta" em 1o em "O que você recebe no app"

**Fica de fora (só o Monjamy tem, ou a regra proíbe):** "Como você acompanha hoje" e "A gente entende", meia-vida, nível do remédio, depoimento com quilos em prazo, pop-up de desconto, telas "Você sabia?".

**Padrões (não são perguntados e não são entrada de gerador):** objetivo `lose_weight` (o molde não pergunta objetivo; a meta de peso vem na tela da meta) e `planSetupChoice` 'ai' (é o que liga a geração do treino).

**Materiais do app** (quiz2/assets/caneta/): solucao_alimentacao.mp4 (gravação T49, 29 a 37 s), solucao_doses.mp4 (gravação de 02/12, 3 a 11 s), e recortes dos prints de Kora/docs/caneta/prints/ (gráfico do peso, "Como você está", "Proteja seu músculo", card da caneta na Home).

## O que os geradores usam (conferido em 02/12/2026 no app, repositório Kora)

**Treino** (`supabase/functions/generate-workout-plan`; campos em `_shared/workoutProfile.ts:14-19`; regras em `_shared/workoutRules.ts`; prompt em `generate-workout-plan/prompt.ts`). Gera só com `planSetupChoice` 'ai' e sem condição grave.

| Resposta | De onde vem no funil | Como o gerador usa |
| --- | --- | --- |
| fitnessLevel, trainingExperience | Nível e tempo de treino | Séries, reps, descanso, divisão, dificuldade dos exercícios |
| equipment | Onde treina | Filtra os exercícios e o cardio (sem resposta = academia completa) |
| bodyweightMoves | Exercícios com o peso do corpo | Tira barra e paralelas de quem não faz |
| workoutDays | Dias | Divisão da semana e nº de fichas (sem resposta = 3) |
| workoutDuration | Duração | Exercícios por sessão e minutos de cardio (sem resposta = 60) |
| doesCardio, cardioTypes | Cardio | Minutos e modalidades de cardio |
| hasPain, injuries, conditions | Dor, lesão ou condição de saúde | Filtro de lesões; condição grave bloqueia a geração |
| muscleFocus | Foco | Mais volume nos grupos escolhidos |
| goal | Padrão `lose_weight` | Descanso, nº de exercícios, tipo de cardio |
| gender, weightKg, heightCm, targetWeightKg, activityLevel | Sexo, peso, altura, meta, atividade | Só no prompt da IA |

**Cardápio e metas** (no app, sem IA: `src/nutrition/suggestedMenu.ts`, `menuEngine.ts`, `src/onboarding/nutritionTargets.ts`, `nutritionCalc.ts`).

| Resposta | De onde vem no funil | Como o gerador usa |
| --- | --- | --- |
| gender, birthDate, heightCm, weightKg, activityLevel | Sexo, nascimento, altura, peso, atividade | Gasto basal e do dia |
| goal, targetWeightKg, pace (targetDate) | Padrão, meta, ritmo | Déficit ou superávit |
| conditions | Dor, lesão ou condição de saúde | Gestação/amamentação sem déficit |
| sleepSchedules | Sono | Horário das refeições (1ª 30 min depois de acordar, última 2 h antes de dormir) |
| mealCount | Refeições por dia | Quantas refeições e a divisão das calorias |
| dietType, foodRestrictions, foodDislikes | Dieta, alergias, o que não come | Filtram os alimentos |
| foodBudget | Orçamento | `economic`: só alimentos baratos |
| mealSetupChoice | Como quer montar o cardápio | `auto` monta o cardápio; `self` só metas; nutricionista não monta |

**Nenhum gerador lê** (por isso não estão no funil da caneta): onde come, se cozinha, a cozinha, para quantas pessoas cozinha, o nome da lesão (texto), já tentou, motivação, o que atrapalha, quanto sabe de calorias, compromisso, meta de sono em horas. O Tribbo Score usa o sono do check-in do app, não o do quiz.

**O que o app precisa para o funil da caneta:**
- aceitar o lead sem "já tentou", motivação, o que atrapalha, quanto sabe de calorias e compromisso (ficam vazios);
- ler os campos `glp1*` (inclusive `glp1Challenge` e `glp1Weekday`) e pré-preencher o controle da caneta;
- o lembrete da aplicação no dia da semana marcado e o registro de sintomas com histórico para a consulta (a chave `telasApp` já está ligada);
- vídeos curtos para a tela da solução de progresso (gráfico do peso) e de sintomas, em Kora/docs/caneta/videos/ (alimentação e doses já têm).

## No dia de publicar o V4 (só com o OK do Roberto, depois da aprovação do app nas lojas)

Atualizado em 02/12/2026. No ar, o V4 abre sozinho para quem chega com `utm_campaign` contendo "caneta" (ou `publico=caneta`), sem `quiz_v4=1`. Quem não vem desse anúncio continua no funil de hoje (sorteio v3 x control), sem baixar o caneta.js (o robô confere).

**Antes do push**
1. web-lead no PROD com os campos da caneta. O Claude do app publica (commit 6a3bfbc no Kora) e confirma.
2. Link do e-mail de retomada (Kora, `supabase/functions/web-lead-reminder/index.ts`, linha do `resumeUrl`). Para quem veio do anúncio de caneta, acrescentar `&publico=caneta`:
   ```ts
   const resumeUrl = `${resumeUrlBase()}${await resumeToken(secret, lead.id)}${lead.answers?.entryPath === 'caneta_anuncio' ? '&publico=caneta' : ''}`;
   ```
   Sem isso, quem volta pelo e-mail vê o preço comum (não quebra nada). A volta da Cakto já leva a campanha e o `publico=caneta` (quiz2/app.js).
3. Robô: `cd tests/e2e && npm run tudo`. Só segue se passar tudo.
4. Nome da campanha no Meta: o `utm_campaign` do anúncio de caneta precisa ter "caneta".

**O que sobe** (merge da `v4-caneta` na `main`; o push na `main` publica pelo GitHub Pages em cerca de 1 minuto):
- `js/funil.js` (chave `v4Caneta: true`) e `js/medida.js` (propriedades novas do PostHog).
- `quiz2/retomar.js`, `quiz2/app.js`, `quiz2/v3.js`: os ganchos do V4. Fora do anúncio de caneta não muda nada.
- `quiz2/caneta.js`, `quiz2/caneta.css` e `quiz2/assets/caneta/` (vídeos e recortes): só baixam no V4.
- Mais docs e o robô (não vão para a tela). O `.DS_Store` fica de fora.

**Testar no ar sem pagar** (cria lead de teste no PROD, com `utm_source=teste`):
1. Anúncio de caneta: `https://tribbofit.com.br/plano/?utm_source=teste&utm_campaign=teste_caneta_publicacao`. Ir até o preço e parar. Não tocar em "Começar meu plano".
2. Funil de hoje: `https://tribbofit.com.br/plano/?utm_source=teste&utm_campaign=teste_geral`. A 1ª tela é a capa de hoje, sem nada da caneta.
3. No PostHog: os eventos do teste 1 com `quiz_variant` v4 e `ramo` caneta_anuncio; os do teste 2 com v3 ou control.
4. No Supabase: o lead do teste 1 com `entryPath` caneta_anuncio e os campos glp1*.

**Desfazer em 1 minuto**
- Rápido: `v4Caneta: false` em `js/funil.js`, commit e push na `main`. Todo mundo volta ao funil de hoje; `?quiz_v4=1` continua abrindo o V4 para teste. O GitHub Pages guarda os arquivos até 10 minutos no celular de quem já abriu.
- Completo: `git revert -m 1 <commit do merge>` e push.
