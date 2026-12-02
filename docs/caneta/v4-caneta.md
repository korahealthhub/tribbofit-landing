# Quiz V4: o v3 com o ramo da caneta

Aprovado por Roberto Rosa em 01/12/2026 (proposta: https://claude.ai/artifact/3TsHLrT9C8V4qiLbqjF4B4). Pedidos em [prompts/](prompts/); pesquisa dos concorrentes em [pesquisa/](pesquisa/): [quiz do Monju](pesquisa/2026-12-01_quiz-monju.md), [quiz do Monjamy](pesquisa/2026-12-02_quiz-monjamy.md) e [Monju x Monjamy](pesquisa/2026-12-02_monju_x_monjamy_funil.md). **Não vai ao ar** até o app ter o controle da caneta aprovado nas lojas. Fica no branch `v4-caneta`, sem deploy e sem mexer na flag `quiz_v3`.

## Como abrir (só teste)

- `/quiz2/?quiz_v4=1`: o V4 no tráfego comum. Fora do sorteio v3 x control: nada é gravado no aparelho e a flag não é pedida (quiz2/retomar.js).
- `&utm_campaign=..._caneta_...` ou `&publico=caneta`: entrada pelo anúncio de caneta (o ramo abre logo depois da capa).
- `&ref=CODIGO`: código de indicação pelo link (vai para a Cakto como `coupon`).
- Chaves (quiz2/caneta.js, `CHAVES`), com parâmetro de teste:
  - `entradaAnuncio`: ligada. `&v4_entrada=0` desliga (a caneta só aparece na tela de medicamentos).
  - `telasApp`: desligada. `&v4_app=1` liga as telas que dependem do app (lembrete da aplicação, efeitos colaterais).
  - `ancora`: ligada para quem usa caneta (02/12/2026). `&v4_ancora=0` desliga, para o teste A/B.
  - `caminhoCurto`: ligada. O anúncio de caneta segue o molde do Monju e do Monjamy (31 telas). `&v4_curto=0` volta ao caminho longo (o v3 inteiro com o ramo).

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
| `medicationCategories` | lista de `'medication'`, `'supplement'`, `'glp1'` (vazia = Nenhum) | Tela 40A |
| `supplementsUsage` | o de hoje (`none`, `supplements`, `medications`, `both`), calculado da lista acima; caneta conta como medicamento | Tela 40A |
| `glp1Status` | `'using'` (já aplica), `'planning'` (ainda não começou) ou `'none'` (não marcou caneta) | C1 |
| `glp1Medication` | `mounjaro`, `ozempic`, `wegovy`, `rybelsus`, `trulicity`, `saxenda`, `victoza`, `olire`, `manipulado`, `outro`; ou `null` | C2 |
| `glp1DoseChoice` | `'lista'` (dose da lista), `'personalizada'` (digitada), `'nao_sei'`; ou `null` | C3 |
| `glp1DoseMg` | número em mg (ex.: `2.5`, `0.75`), ou `null` com "Ainda não sei" | C3 |
| `glp1Frequency` | `daily`, `weekly`, `biweekly`, `monthly`, `custom`, `unknown`; ou `null` | C4 |
| `glp1FrequencyDays` | inteiro de 1 a 90, só com `custom`; senão `null` | C4 |
| `glp1Weekday` | inteiro de 0 (domingo) a 6 (sábado), só com `weekly` ou `biweekly`; senão `null` | C4D |
| `glp1Concerns` | lista de `lean_mass` (perder massa magra), `regain` (recuperar o peso), `side_effects`, `dose_errors`, `cost` (gastar sem resultado); vazia sem caneta | C7 |
| `glp1StartDate` | `'AAAA-MM-DD'`, só quem já aplica; `null` com "Não lembro a data" ou se ainda não começou | C5 |
| `glp1StartWeightKg` | número (kg, 1 casa), só quem já aplica; senão `null` | C6 |
| `mainDifficulty` | os 4 de hoje (`training`, `food`, `both`, `consistency`) e mais `side_effects` e `dose_routine` (só anúncio de caneta, com a chave `telasApp`) | 4A |
| `entryPath` | `'sem_caneta'`, `'caneta_quiz'` (marcou na 40A) ou `'caneta_anuncio'` (entrou pela campanha) | Calculado |
| `refCode` | texto em maiúsculas (letras, números, `_` e `-`, até 40), ou `null` | `?ref=` ou o campo do preço |

Regras para o app pré-preencher o controle da caneta:
- A dose é **só registro** do que a pessoa informou. O app nunca sugere dose, nunca calcula seringa e nunca estima o nível do remédio no corpo.
- `glp1Status = 'planning'`: as respostas estão no futuro ("qual quer usar", "qual dose pretende começar").
- `glp1Frequency` veio pré-marcada pelo remédio (semanal, ou diária no Rybelsus, Saxenda, Victoza e Olire); a pessoa pode ter trocado.

## Mudança proposta no web-lead (NÃO publicada)

Hoje o web-lead descarta toda chave que não conhece (_shared/webAnswers.ts, `sanitizeWebAnswers`). Sem esta mudança, o lead do V4 chega sem nada da caneta, e o `quizVersion` 'v4' e as 2 dificuldades novas também são descartados. Proposta (só medição: fica em web_leads.answers e não vai para o perfil do app, que lê uma lista fixa, nem para a Meta):

```ts
const MEASURE_ENUMS: Record<string, readonly string[]> = {
  quizVersion: ['v1', 'v2', 'v3', 'v4'],
  mainDifficulty: ['training', 'food', 'both', 'consistency', 'side_effects', 'dose_routine'],
  // 01/12/2026: quiz V4 (ramo da caneta). Dado de saúde: só no lead, com o aceite de dados de saúde.
  entryPath: ['sem_caneta', 'caneta_quiz', 'caneta_anuncio'],
  glp1Status: ['using', 'planning', 'none'],
  glp1Medication: ['mounjaro', 'ozempic', 'wegovy', 'rybelsus', 'trulicity', 'saxenda', 'victoza', 'olire', 'manipulado', 'outro'],
  glp1DoseChoice: ['lista', 'personalizada', 'nao_sei'],
  glp1Frequency: ['daily', 'weekly', 'biweekly', 'monthly', 'custom', 'unknown'],
};
// Junto das LISTS: glp1Concerns: ['lean_mass', 'regain', 'side_effects', 'dose_errors', 'cost'].
// Junto dos INTEGER_SETS: glp1Weekday: [0, 1, 2, 3, 4, 5, 6].
// Junto das LISTS: medicationCategories: ['medication', 'supplement', 'glp1'].
// Junto dos NUMBERS: glp1DoseMg: [0.01, 100], glp1FrequencyDays: [1, 90], glp1StartWeightKg: [30, 300].
// Junto dos TEXTS: glp1StartDate: 10 (conferir o formato AAAA-MM-DD), refCode: 40 (conferir /^[A-Z0-9_-]{1,40}$/).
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
- Doses: a tabela do Monju. Não conferidas na bula: Ozempic 2 mg, Trulicity e Olire. A bula do Wegovy permite 7,2 mg em casos específicos (entra como "Dose personalizada").

## Fontes na tela

1. ANVISA, Bulário Eletrônico: https://consultas.anvisa.gov.br/#/bulario/
2. Wilding e colegas, NEJM 2021 (STEP 1): https://pubmed.ncbi.nlm.nih.gov/33567185/
3. Jastreboff e colegas, NEJM 2022 (SURMOUNT-1): https://pubmed.ncbi.nlm.nih.gov/35658024/
4. Mozaffarian e colegas, American Journal of Clinical Nutrition 2025 (posicionamento de 4 sociedades sobre nutrição com GLP-1, inclui treino de força para preservar músculo): https://pubmed.ncbi.nlm.nih.gov/40450457/

Título, autores, revista e ano conferidos pela API oficial do PubMed. As páginas do PubMed e o Bulário bloqueiam robô: clicar em cada link no navegador antes de ir ao ar.

## Caminho curto do anúncio de caneta (02/12/2026)

Molde comum do Monju e do Monjamy, com as perguntas que a ficha de treino e o cardápio precisam. 31 telas para quem já aplica com frequência semanal; 29 para quem ainda não começou; 30 com frequência diária.

1. Capa (sexo)
2. Fase do tratamento (C1)
3. Remédio (C2)
4. Dose (C3)
5. Frequência (C4)
6. Dia da semana (C4D, só semanal ou a cada duas semanas)
7. Maior dificuldade (4A)
8. Tela da solução (4B)
9. Data de nascimento
10. Altura
11. Peso, com o IMC ao vivo
12. Início do tratamento (C5, só quem já aplica)
13. Peso do início (C6, só quem já aplica)
14. Meta de peso
15. Ritmo
16. Projeção "Perder {X} kg é totalmente possível" (12C)
17. Nível de atividade
18. Nível e tempo de treino
19. Onde treina
20. Exercícios com o peso do corpo
21. Dias de treino
22. Dor, lesão ou condição de saúde
23. Dieta
24. Alergias
25. Preocupações (C7)
26. "Preocupações válidas, e o que fazer" (C7B)
27. Vitrine "Vamos te ajudar a chegar lá" (C8)
28. Montando o plano, com o remédio e o dia do lembrete
29. Contato
30. Resumo
31. Preço

**Fica com padrão no lead (a pessoa ajusta no app):** objetivo `lose_weight`; `workoutDuration` 45; `doesCardio` 'no'; `muscleFocus` ['none']; `planSetupChoice` 'ai'; `mealCount` 4; `foodDislikes` ['none']; `foodBudget` 'moderate'; `mealSetupChoice` 'auto'; `hasNutritionist` false; `supplementsUsage` 'medications'; sono no padrão de 8 h. Não perguntados e vazios: nome (vem do contato), meta de shape, o que atrapalha, já tentou, motivação, como conheceu, alimentos que não come, cardio, foco, quanto sabe de calorias, compromisso.

**O que o app precisa para o caminho curto:**
- aceitar o lead sem `triedBefore`, `mainMotivation`, `mainObstacle`, `calorieKnowledge` e `commitmentSignedAt` (ficam vazios);
- deixar a pessoa ajustar no app o que foi para o padrão: duração do treino, cardio, foco, refeições por dia, alimentos que não come, orçamento;
- ler os campos `glp1*` e pré-preencher o controle da caneta (remédio, dose, frequência, dia da semana, início e peso do início);
- as funções que destravam a chave `telasApp`: lembrete da aplicação no dia certo (com o dia da semana) e o registro de sintomas com histórico para a consulta.
