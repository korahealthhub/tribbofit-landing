# Fidelidade do V4 (anúncio de caneta) ao Monju e ao Monjamy, tela a tela (02/12/2026)

**Caminho mapeado:** anúncio de caneta (`utm_campaign` com "caneta"), quem **já aplica**, frequência **semanal**, **com data especial**. São 48 telas até o preço.

**Fontes:**
- nosso V4: `quiz2/caneta.js` (`TF.passosV4` para a ordem, `T4` para os textos), com as telas reaproveitadas de `quiz2/app.js`, `quiz2/v3.js` e `quiz2/perguntas.js`;
- decisões: `docs/caneta/v4-caneta.md`, `docs/caneta/RELATORIO_MANHA_0312.md` e os pedidos em `docs/caneta/prompts/` (Ajustes 1, Ajustes 2, Adendo Monjamy, Adendo 2);
- concorrentes: `pesquisa/2026-12-01_quiz-monju.md` (23 telas), `pesquisa/2026-12-02_quiz-monjamy.md` (32 telas) e `pesquisa/2026-12-02_monju_x_monjamy_funil.md` (o molde comum).

**Como ler a classificação:**
- **igual**: mesma pergunta, mesmas opções (ou equivalentes óbvias) e mesma posição relativa. Muda só o visual, o nome da marca ou uma palavra do subtítulo.
- **adaptada**: o que mudou e o motivo. Quando o motivo não está nos docs, aparece "sem motivo registrado".
- **nossa**: a transição e o plano, que não existem nos concorrentes.

**Duas variações do caminho:**
- No bloco C, a ordem abaixo vale para "Treinar" ou "Os dois" na tela 24. Com "Me alimentar", as 7 perguntas de comida (35 a 41) vêm antes das 9 de treino (26 a 34), e o total continua 48.
- A tela 7 muda com a resposta da 6. A tabela descreve as 4 versões.

## 1. Tabela tela a tela

Os números do Monju e do Monjamy são os da pesquisa.

### Bloco A, a caneta (22)

| Nº | Step | O que pergunta ou mostra | Monju | Monjamy | Classificação |
|---|---|---|---|---|---|
| 1 | `caneta_momento` | "Em que momento do tratamento você está?" Opções: Já estou aplicando · Ainda não comecei | 1. "Em que momento do tratamento você está?" | 2. "{Nome}, em que momento do tratamento você está?" | **igual**. O subtítulo diz "A gente ajusta o seu plano pra essa fase" no lugar de "A gente personaliza o app pra essa fase". O Monjamy põe o nome antes; nós não pedimos o nome aqui (seção 2). |
| 2 | `caneta_remedio` | "Qual medicação você usa?" | 2. "Qual medicação você usa?" (16 opções) | 3. "Qual medicação você usa?" (21 opções) | **adaptada**. Mesmo título, mas 10 opções: Mounjaro, Ozempic, Wegovy, Rybelsus, Trulicity, Saxenda, Victoza, Olire, Manipulado, Outro. **Saem** Zepbound (sem registro no Brasil), Retatrutida, TG e LipoLass (proibidos pela ANVISA, RE 214/2026 e RE 690/2026). As 3 "Compostas" viram "Manipulado". Motivo registrado: `PROMPT_SITE_V4_CANETA.md`, decisão 1 ("só o que tem registro na ANVISA, mais Manipulado e Outro"), e `v4-caneta.md`, "Remédios". As 5 marcas a mais do Monjamy (Ozivy, Poviztra, Extensior, Semavy, Tirzec) estão **pendentes**: `v4-caneta.md` diz "decidir se entram". |
| 3 | `caneta_dose` | "Qual é a sua dose atual?" Doses do remédio, "Dose personalizada" (campo em mg) e "Ainda não sei" | 3. "Qual é a sua dose atual?" | 4. "Qual é a sua dose atual?" | **igual**. Mesmas opções, com vírgula como no Monjamy. Acrescenta o subtítulo "Só pra anotar no seu app. Quem define a dose é o seu médico.", pela regra "dose é só registro" (`v4-caneta.md`). |
| 4 | `caneta_frequencia` | "Com que frequência você aplica?" Diariamente · Semanalmente · A cada duas semanas · Mensalmente · Outro (abre "A cada quantos dias?") · Ainda não sei | 4. "Com que frequência você aplica?" | 5. "Com que frequência você aplica?" | **igual**. As 6 opções são as mesmas, e o "Outro" abre o campo de dias como no Monju. O subtítulo "Para lembrarmos você no dia certo." foi pedido no Ajustes 1, item 2. |
| 5 | `caneta_dia` | "Em que dia da semana você aplica?" Domingo a Sábado; "Vamos te lembrar na véspera e no dia." | não tem | 6. "Em que dia da semana você aplica?" | **igual (ao Monjamy)**: o mesmo texto e a mesma posição, logo depois da frequência. Só o Monjamy tem esta tela; entrou pelo Adendo Monjamy, item 1. |
| 6 | `caneta_dificuldade` | "Qual sua maior dificuldade hoje?" Alimentação e dieta · Registro e aplicação de doses · Visualizar meu progresso · Efeitos colaterais e sintomas | 5. "Qual sua maior dificuldade hoje?" | 8. "Qual a sua maior dificuldade hoje?" | **igual**. O texto de apoio é o do Monju, com "Tribbo" no lugar de "Monju". O Adendo 2 pedia "com o treino como opção", e o Ajustes 1 (item 3) pediu "idêntica"; o código seguiu o Ajustes 1, e o treino foi para a tela 24. |
| 7 | `caneta_solucao` | A solução da resposta: título, vídeo do app no celular e 3 pontos | 6. challenge-benefit (4 versões) | 9. info-dif (as mesmas 4) | **adaptada**. Os 4 títulos são os do molde; mudam o subtítulo, os pontos e a imagem (detalhe logo abaixo). |
| 8 | `birth_date` | "Qual é a sua data de nascimento?" | 7. "Qual sua data de nascimento?" | 12. "Qual a sua data de nascimento?" | **igual**. Campo dd/mm/aaaa (nosso componente) no lugar dos 3 seletores. O subtítulo é o do v3: "A idade muda o quanto seu corpo gasta de energia." |
| 9 | `gender` | "Como você se identifica?" Feminino · Masculino · Prefiro não informar | 8. "Como você se identifica?" (Feminino · Masculino · Outro) | 13. idem | **igual**, com "Prefiro não informar" no lugar de "Outro"; nos três, a 3ª opção usa uma média na conta. O subtítulo é o do v3 ("Usamos isso para calcular quanta energia seu corpo precisa."), não o do molde ("Isso nos ajuda a montar as recomendações nutricionais para você"). Sem motivo registrado para a troca do subtítulo. |
| 10 | `height` | "Qual é a sua altura?" | 9. "Qual sua altura?" | 14. "Qual a sua altura?" | **igual** (régua nossa) |
| 11 | `weight` | "Qual é o seu peso atual?" com o cartão do IMC ao vivo | 10. "Qual seu peso atual?" + cartão IMC com etiqueta da faixa e régua | 15. "Qual o seu peso atual?" + cartão IMC com etiqueta e régua | **adaptada**. O cartão mostra "Seu IMC é de X" e a régua colorida, mas **sem a etiqueta da faixa** ("sobrepeso", "obesidade grau I"...). No lugar dela vem a frase acolhedora do v3 ("Cada passo conta..."). Ligar o IMC ao vivo no V4 foi pedido no Ajustes 1, item 4; **sem motivo registrado** para tirar a etiqueta. |
| 12 | `caneta_inicio` | "Quando você começou o tratamento?" | 11. "Quando você começou seu tratamento?" | 16. "Quando você começou o tratamento?" | **igual**. Acrescenta o link "Não lembro a data", que segue sem data (sem motivo registrado). O subtítulo "Você pode mudar isso depois no app." equivale ao "Você pode alterar essa informação depois". |
| 13 | `caneta_peso_inicio` | "Qual era o seu peso quando começou?" | 12. "Qual o peso de quando você começou?" | 17. "Qual era o seu peso quando começou?" | **igual**. Começa no peso atual, como nos dois. O subtítulo é "Assim o app mostra quanto você já mudou desde o início." |
| 14 | `target_weight` | "Qual peso você quer alcançar?" | 13. "Qual é a sua meta?" | 18. "Qual é a sua meta?" | **igual na pergunta**. O título é o do v3. O cartão mostra "Você vai perder X% do seu peso" e o IMC na meta, no lugar de "−X kg para perder". Sem motivo registrado para manter o título e o cartão do v3. |
| 15 | `pace` | "Em que ritmo você quer chegar lá?" Tranquilo · Moderado (Recomendado) · Acelerado · Escolher minha data, cada um com kg por semana e data | 14. "Quão rápido você quer atingir a sua meta?", régua de 0,1 a 2,0 kg/semana com Devagar, Moderado e Rápido | 19. idem (régua) | **adaptada**. São 3 cartões com data e "escolher minha data" no lugar da régua até 2,0 kg/semana. No V4, **sem motivo registrado**. O código do v3 trava ritmo acima de 1% do peso por semana (Helms e colegas, 2014), o que explicaria não usar a régua até 2 kg. |
| 16 | `caneta_evento` | "Tem alguma data especial chegando?" Não tenho · Casamento · Viagem · Aniversário · Verão · Outra data | não tem | 21. "Tem alguma data especial chegando?" | **igual (ao Monjamy)**: mesmo texto, subtítulo e opções. Vem depois do ritmo e antes da projeção, como no Monjamy; o "motivo" (20), que no Monjamy vem antes dela, não entrou. Pedida no Ajustes 2, item 6. |
| 17 | `caneta_evento_data` | "Quando é o casamento?" (ou a viagem, o aniversário...) | não tem | 22. "Quando é o casamento?" | **igual (ao Monjamy)**. Campo dd/mm/aaaa, até 3 anos, com a saída "Ainda não sei a data", pedida no teste no celular (`RELATORIO_MANHA_0312.md`, 05:50, item 3). |
| 18 | `caneta_projecao` | "Perder {X} kg é totalmente possível" | 15. mesmo título, com as barras "Só a caneta 33%" x "Com o Monju 3×" | 23. mesmo título, curva até a data, "cerca de N semanas", cartão do evento, 2 pontos e nota | **adaptada**. Título igual. Os detalhes estão logo abaixo da tabela. |
| 19 | `activity` | "Quanto você se movimenta no dia a dia?" Pouco · Um pouco · Bastante · Muito | 16. "Qual seu nível de atividade física?" (5 opções, de Sedentário a Muito ativo) | 28. idem (5 opções) | **adaptada**. São a pergunta e as 4 opções do v3, no lugar das 5 do molde. A posição segue o Monju, logo depois da projeção. **Sem motivo registrado.** Os valores (`sedentary`, `light`, `moderate`, `very_active`) são os que o app e o cálculo das calorias leem. |
| 20 | `caneta_preocupacoes` | "O que mais te preocupa daqui pra frente?" (várias) | não tem | 26. mesmo título e as mesmas 5 opções | **adaptada**. A opção "Recuperar o peso quando parar" virou "Efeito sanfona: recuperar o peso quando parar" (pedido no Ajustes 2, item 5). Vem **depois** da atividade; no Monjamy vem antes (26 contra 28). Sem motivo registrado para essa troca: é o que acontece quando a atividade segue a ordem do Monju. |
| 21 | `caneta_preocupacoes_info` | "Seu plano cuida disso": um cartão por preocupação, com a solução em negrito, uma linha e o recorte do app | não tem | 27. "Preocupações válidas, e o que fazer" (só texto) | **adaptada**. Cada cartão ganhou um recorte do app (Ajustes 1, item 5: "Vamos fazer melhor"; Ajustes 2, item 5). O título mudou no teste no celular (`RELATORIO_MANHA_0312.md`, 05:50, item 2; no código, "pedido do Roberto"). As respostas puxam para o treino (massa magra, efeito sanfona), que é o nosso diferencial (Adendo Monjamy, item 2). |
| 22 | `caneta_antes_depois` | "A diferença de usar a caneta com um plano": Só a caneta x Caneta + Tribbo, com o corpo pelo sexo | o comparativo "Só a caneta x Com o Monju" fica **dentro** da 15 | o antes e depois (capivara) fica **dentro** da oferta (32) | **adaptada**. É o comparativo do Monju virando uma tela só dele, sem "33%" e "3×", com "Resultados variam" e fontes médicas. Pedida no Ajustes 1, item 6 ("o comparativo de duas colunas ficou fraco"). |

**Tela 7, as 4 versões:**

| Resposta | Título | O que mudou no subtítulo e nos pontos | Imagem | Motivo |
|---|---|---|---|---|
| Alimentação e dieta | "Alimentação inteligente" (igual) | Subtítulo: "Você recebe o seu cardápio do dia pronto..." Pontos: Cardápio do dia pronto · Registro por foto · Metas do seu objetivo, no lugar de Escaneie · Macros completos · Metas personalizadas | vídeo do registro por foto | Ajustes 2, item 1: "está falando demais de registre, parece que ela não recebe plano" |
| Registro e aplicação de doses | "Aplique com confiança e tenha controle das suas doses" (igual) | Subtítulo encurtado. Pontos: Lembrete no dia certo · Histórico das doses e do local · Rotina no mesmo app, no lugar de Lembretes inteligentes · **Nível de medicação** · **Tire dúvidas**. Acrescenta a notificação da véspera "Amanhã é dia de {remédio}" | vídeo do app no lugar do anel "Faltam 3 dias" | Ajustes 1, item 3 (fora "nível de medicação" e "tire dúvidas") e Ajustes 2, item 2 |
| Visualizar meu progresso | "Visualize o seu progresso" (igual) | Subtítulo quase igual, sem "em fotos". Acrescenta 3 pontos que o molde não tem (gráfico do peso, medidas, "−X kg desde o início") | vídeo do gráfico do peso, sem as fotos de antes e depois | Ajustes 2, item 3 |
| Efeitos colaterais e sintomas | "Acompanhe seus sintomas" (igual) | Subtítulo igual. "Sugestões para cada sintoma" virou "Semana a semana". Acrescenta o rodapé "O Tribbo não substitui o seu médico..." | vídeo "Como você está" | Ajustes 1, item 3 (fora "sugestões para cada sintoma") |

**Tela 18, o que mudou na projeção:**
- Subtítulo: "E com o seu plano junto da caneta, você sabe o que fazer todo dia."
- No lugar das barras do Monju e da curva do Monjamy, um cartão "Hoje → Meta · {mês}" com "Previsão: {meta} kg em {mês}".
- Ficou o cartão do evento do Monjamy ("Até o casamento, em {data}, a estimativa é você estar perto de {X} kg").
- Os 2 pontos viraram "Treino de força" e "Proteína todo dia", no lugar de "Proteína e água" e "Doses no dia certo".
- A nota final é a do Monjamy, palavra por palavra.

Motivos registrados:
- "33%" e "3×" ficaram de fora porque não têm fonte (molde comum, seção 4; Adendo 2).
- "Previsão" e não prazo: regra de persuasão do v3, nos comentários de `v3.js`.

Sem motivo registrado: trocar a curva do Monjamy pelo cartão de duas linhas e trocar os 2 pontos.

### Bloco B, a transição (1)

| Nº | Step | O que mostra | Monju | Monjamy | Classificação |
|---|---|---|---|---|---|
| 23 | `caneta_transicao` | "Agora vamos montar o seu treino e a sua alimentação", 3 pontos e "Faltam poucas perguntas." | não tem | não tem | **nossa** (Ajustes 1, bloco B) |

### Bloco C, o plano dela (19)

| Nº | Step | O que pergunta ou mostra | Monju | Monjamy | Classificação |
|---|---|---|---|---|---|
| 24 | `caneta_alem` | "Além da caneta, o que é mais difícil pra você hoje?" Treinar · Me alimentar · Os dois | não tem | não tem | **nossa** |
| 25 | `caneta_resolvido` | "Resolvido: vamos montar o seu treino, e depois o seu plano alimentar" (ou a de comida, ou a dos dois) + vídeo + 3 pontos | não tem | não tem | **nossa** |
| 26 | `level` | "Qual é o seu nível de treino?" + "Há quanto tempo você treina?" (uma tela só) | não tem | não tem | **nossa** |
| 27 | `equipment` | "Onde você vai treinar?" | não tem | não tem | **nossa** |
| 28 | `bodyweight` | "Quais destes exercícios você já consegue fazer?" | não tem | não tem | **nossa** |
| 29 | `days` | "Quantos dias por semana você consegue treinar?" | não tem | não tem | **nossa** |
| 30 | `duration` | "Quanto tempo você tem para cada treino?" | não tem | não tem | **nossa** |
| 31 | `cardio` | "Você faz algum exercício aeróbico?" | não tem | não tem | **nossa** |
| 32 | `pain` | "Tem dor, lesão ou condição de saúde?" | não tem | não tem | **nossa** |
| 33 | `focus` | "Quer dar atenção especial a alguma parte do corpo?" | não tem | não tem | **nossa** |
| 34 | `training_summary` | "Seu treino está pronto" | não tem | não tem | **nossa** |
| 35 | `meals` | "Quantas refeições você costuma fazer por dia?" | não tem | não tem | **nossa** |
| 36 | `diet` | "Como é a sua alimentação?" | não tem | não tem | **nossa** |
| 37 | `allergies` | "Você tem alguma alergia ou intolerância alimentar?" | não tem | não tem | **nossa** |
| 38 | `dislikes` | "Tem algum alimento que você não come de jeito nenhum?" | não tem | não tem | **nossa** |
| 39 | `budget` | "Como é o seu orçamento com comida?" | não tem | não tem | **nossa** |
| 40 | `nutritionist` | "Como você quer montar suas refeições?" | não tem | não tem | **nossa** |
| 41 | `sleep` | "E o seu sono, como anda?" (dá os horários das refeições) | não tem | não tem | **nossa** |
| 42 | `food_summary` | "Suas metas e seu cardápio estão prontos" | não tem | não tem | **nossa** |

O bloco C foi pedido no Ajustes 1 (itens 8, 9 e 11). Só tem perguntas que os geradores de treino e de cardápio leem (`v4-caneta.md`, "O que os geradores usam").

### Bloco D, o fechamento (6)

| Nº | Step | O que mostra | Monju | Monjamy | Classificação |
|---|---|---|---|---|---|
| 43 | `caneta_vitrine` | "Vamos te ajudar a chegar lá", com 7 itens | 18. "Vamos te ajudar a chegar lá" (6 cartões) | 29. "{Nome}, vamos te ajudar a chegar lá" (8 cartões) | **adaptada**. Título igual; o subtítulo é "O que o Tribbo faz por você, junto com a caneta." Itens: Treino de força pronto · Cardápio pronto · Meta de proteína e água · Tribbo Score · Sua evolução · Lembrete da aplicação · Registro de sintomas. Ficam iguais em ideia: doses, refeições, água, progresso e sintomas. **Sai** "IA para tirar dúvidas" e **entram** treino e Score. Sem motivo registrado para a lista; a seção 3 do molde comum lista o que o Tribbo entrega. |
| 44 | `prova_social` | "Mais de 6 mil pessoas já começaram com o Tribbo Fit": nota 4,9, antes e depois autorizado e depoimentos | 19. "Quem usa, recomenda" (3 depoimentos com quilos em prazo) | não tem | **adaptada**: a mesma posição do Monju (logo depois da vitrine), com a tela de prova social de hoje. Motivos: Ajustes 2, item 12, e a regra "sem depoimento com quilos em prazo" (molde comum, seção 4). |
| 45 | `building` | "Seu plano está sendo montado no app": celular com telas do app e os passos "Personalizando para Mounjaro®: aplicação semanal...", "Preparando lembretes: toda {dia}...", "Montando seu treino...", "Montando seu cardápio...", "Calculando sua data prevista...", e no fim "Seu plano vai direto pro app no seu celular" | 21. "Criando seu plano personalizado" (5 passos: perfil, remédio, metas, lembretes, "Tudo pronto!") | 31. "{Nome}, estamos criando o seu plano" (os mesmos 5) | **adaptada**. Ficaram os passos do remédio e dos lembretes, sem o horário "às 09:00" porque o quiz não pergunta a hora. Entraram treino, cardápio e data. **Saem** "Configurando seu perfil: Feminino, 38 anos" e "Configurando metas e objetivos"; para isso, **sem motivo registrado**. Pedidos: "sem tela nova" (Adendo Monjamy, item 3) e "ligue já" (Ajustes 1, item 12). |
| 46 | `lead_form` | "{nome}, seu plano está pronto. Agora é só salvar no app": nome, e-mail, WhatsApp e aceites | não tem (o e-mail só no pagamento) | 30. "{Nome}, para onde enviamos o seu plano?" (só WhatsApp, aceite e a saída "Prefiro ver o plano só aqui na tela") | **adaptada**. Pede e-mail e aceites porque o cadastro cria a conta do app (`perguntas.js`, `leadForm.salvar`). **Não tem a saída** "Prefiro ver o plano só aqui na tela", que ficou para um teste separado (Adendo Monjamy, "Só anotar"). Vem **depois** do "montando"; no Monjamy, antes (seção 3). |
| 47 | `plan_summary` | "Seu plano para usar junto com a caneta está pronto": "Desde o início do tratamento: −X kg", gráfico da previsão, card "Sua caneta" (remédio e dose, semanal com o dia, próxima aplicação, lembrete ligado), alimentação e treino | 22. "Seu plano para perder {X} kg utilizando {remédio} está pronto!" (metas do dia, linha do tempo, próxima aplicação, IMC atual → meta, fontes médicas) | não tem (fica dentro da oferta) | **adaptada**. Título pedido no Ajustes 2 (item 9) e no prompt da caneta (item 5). Não tem o bloco "IMC atual → IMC meta"; as fontes médicas ficam no preço e no antes e depois. Sem motivo registrado para não ter o IMC. |
| 48 | `price_reveal` | "{Nome}, seu plano para perder {X} kg junto com a caneta está pronto". Âncora "Uma fração do que você já investe no tratamento.", código de indicação discreto, 5 benefícios na ordem dos medos, "O que você recebe no app" com "Controle da caneta" em 1º, planos de hoje, garantia de 7 dias com selo, FAQ de 4 perguntas, fontes e aviso | 23. paywall: "Seu plano pra perder {X} kg com {remédio} está pronto", âncora em reais, 4 benefícios, planos, sem FAQ | 32. oferta: "{Nome}, seu plano personalizado para emagrecer até {X} kg está pronto.", "de" riscado, capivara, garantia, 6 itens, FAQ de 6, pop-up de 60 s | **adaptada**. Os motivos estão no Adendo 2, item 3, e na seção 3 do molde comum: âncora sem valor em reais (sem fonte pública), sem "de" que nunca foi cobrado, sem pop-up, preço e checkout sem mudança. "Controle da caneta" veio do Ajustes 2, item 10. Por baixo ficam os blocos do preço do v3 (caso autorizado, "Seus primeiros 7 dias"). |

**Depois do preço:** nenhuma tela do quiz.
- O botão abre o checkout da Cakto, porque `TF.PAGAMENTO_ATIVO = true` em `quiz2/preco.js`.
- O jogo do preço (`value`, 49) está desligado (`TF.MOSTRAR_JOGO_PRECO = false`) e ficaria antes do preço.
- A tela das lojas (`download`, 50B) só aparece sem pagamento.
- Nos concorrentes: o Monju vai para `/pagamento` e depois para `/sucesso`; o Monjamy abre a Cakto numa aba nova.

## 2. Telas deles que nós não temos

| Tela | Onde | Motivo |
|---|---|---|
| "Como podemos te chamar?" (nome no começo, usado em 8 títulos) | Monjamy 1 | Só o Monjamy tem. A regra do Ajustes 1 é copiar o que os dois têm, mas essa frase aparece citada só para o "Como você acompanha". Nosso nome vem no contato (46), então os títulos antes dele saem sem nome. |
| "Você sabia?" com a meia-vida | Monjamy 7 | **Registrado**: leva ao "nível do remédio no corpo" (Adendo Monjamy, Adendo 2, Ajustes 1, `v4-caneta.md`). |
| "Como você acompanha o seu tratamento hoje?" + "A gente entende" | Monjamy 10 e 11 | **Registrado**: só o Monjamy tem (Ajustes 1, "O que não entra"). |
| "O que está te levando a buscar essa meta?" (motivo) | Monjamy 20 | Sem motivo explícito para a tela. `v4-caneta.md` diz que nenhum gerador lê "motivação" e que o app aceita o lead sem ela. |
| "Quando você tenta mudar a rotina, o que costuma acontecer...?" + "Desta vez vai ser diferente" | Monjamy 24 e 25 | **Sem motivo registrado.** Não aparece em nenhuma lista de "fica de fora"; cai, por dedução, na regra do Ajustes 1 (só o Monjamy tem). |
| "O que você quer conquistar?" (objetivos, várias escolhas) | Monju 17 | Só o Monju tem (fora do molde comum). `v4-caneta.md` diz "o molde não pergunta objetivo" e grava `goal = lose_weight` por padrão. **Ambíguo**: a frase vale para o molde comum, mas o Monju pergunta objetivos (é outra pergunta, de "dicas", não o objetivo principal). |
| "Tem um código de indicação?" (tela própria) | Monju 20 | **Registrado**: virou `?ref=` no link e um campo discreto no preço (`PROMPT_SITE_V4_CANETA.md`, item 7). |
| Saída "Prefiro ver o plano só aqui na tela" no contato | Monjamy 30 | **Registrado**: fica para um teste separado (Adendo Monjamy). |
| Pop-up "Você ganhou um desconto!" | Monjamy, na oferta | **Registrado**: é o mesmo preço (Adendo Monjamy, Adendo 2). |
| Capivara antes e depois, com gordura corporal e macros com cadeado | Monjamy 32 | Macros com cadeado: **registrado**, fica para um teste separado (Adendo Monjamy). O antes e depois virou a tela 22 (Ajustes 1, item 6). |
| Bloco "IMC atual → IMC meta" no resumo | Monju 22 | Sem motivo registrado. |
| Passo "Configurando seu perfil: Feminino, 38 anos" no "criando" | Monju 21, Monjamy 31 | Sem motivo registrado. |

## 3. Diferenças de ordem em relação ao molde comum

O molde comum: caneta (fase, remédio, dose, frequência) → dificuldade e solução → corpo com IMC → início e peso do início → meta e ritmo → projeção → atividade → vitrine → "criando seu plano" → oferta.

1. **O dia da semana (5) entra depois da frequência.** É a posição do Monjamy; o Monju não tem a tela.
2. **A data especial (16 e 17) entra entre o ritmo e a projeção.** É a posição do Monjamy, sem o "motivo" que lá vem antes.
3. **As preocupações (20 e 21) vêm depois da atividade.** No Monjamy vêm antes (26 e 27, com a atividade em 28). Sem motivo registrado; a atividade ficou onde o Monju a põe.
4. **O comparativo "Só a caneta x Caneta + Tribbo" (22) virou uma tela própria**, depois das preocupações. No Monju ele fica dentro da projeção (15). Motivo registrado: Ajustes 1, item 6.
5. **Entram 20 telas nossas (23 a 42) entre a atividade e as preocupações, de um lado, e a vitrine, do outro.** No molde, a vitrine vem logo depois da atividade. Motivo registrado: Ajustes 1 ("copie o funil que já vende... e só depois encaixe o que é nosso, com uma transição clara").
6. **A prova social (44) vem depois da vitrine**, na posição do Monju (19). Motivo registrado: Ajustes 2, item 12.
7. **O contato (46) vem depois do "montando" (45).** No Monjamy, o contato (30) vem antes do "criando" (31); o Monju não tem contato. Motivo registrado: o Adendo 2 manda essa ordem ("criando seu plano; contato; resumo; preço").
8. **O resumo é uma tela própria (47) antes do preço**, como no Monju (22). No Monjamy ele fica dentro da oferta.
9. **O código de indicação** sai da posição 20 do Monju (antes do "criando") e vai para dentro do preço.

## 4. Quanto do bloco A é igual

| Classificação | Telas do bloco A | Quantas |
|---|---|---|
| igual | 1, 3, 4, 5, 6, 8, 9, 10, 12, 13, 14, 16, 17 | 13 |
| adaptada | 2, 7, 11, 15, 18, 19, 20, 21, 22 | 9 |
| nossa | nenhuma | 0 |

- **Só "igual": 13 / 22 = 59,1%.**
- **"Igual" mais "adaptada": (13 + 9) / 22 = 22 / 22 = 100%.** Toda tela do bloco A tem um par no Monju ou no Monjamy.
- Contando só as telas que estão no **molde comum** (1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 18, 19 = 16 telas), são iguais 1, 3, 4, 6, 8, 9, 10, 12, 13 e 14: **10 / 16 = 62,5%**.
- Três das 13 iguais (5, 16 e 17) são iguais só ao Monjamy.

**No caminho inteiro (48):** igual 13 · adaptada 15 (as 9 do bloco A e as 6 do bloco D) · nossa 20 (as 19 do bloco C e a transição).

## 5. Diferenças sem motivo forte: para o dono decidir

| # | Tela | Diferença | Recomendação | Por quê |
|---|---|---|---|---|
| 1 | 11. Peso | O cartão do IMC não mostra a etiqueta da faixa ("sobrepeso", "obesidade grau I"...); no lugar dela vem a frase do v3 | **Voltar para o igual** | Os dois concorrentes mostram a etiqueta; dá para pôr a etiqueta e manter a frase embaixo. Muda só no caminho de caneta. |
| 2 | 14. Meta | O título é "Qual peso você quer alcançar?" e o cartão mostra "% do seu peso", no lugar de "Qual é a sua meta?" e "−X kg para perder" | **Voltar para o igual** | Custa só o texto no V4. O "−X kg" já prepara o "Perder X kg" da projeção. |
| 3 | 19. Atividade | 4 opções do v3 (Pouco, Um pouco, Bastante, Muito) e outro título, no lugar das 5 do molde | **Manter** | O app e a conta das calorias usam esses 4 valores; ir para 5 mexe no lead e no app. Dá para pôr o título do molde ("Qual o seu nível de atividade física?"), que não custa nada. |
| 4 | 15. Ritmo | Cartões com data, no lugar da régua de 0,1 a 2,0 kg por semana | **Manter** | A régua deixa escolher até 2 kg por semana, e o v3 trava acima de 1% do peso. Os cartões já mostram a data. |
| 5 | 18. Projeção | Cartão "Hoje → Meta" no lugar da curva do Monjamy; os pontos viraram "Treino de força" e "Proteína todo dia" | **Manter** | No molde comum só o título é igual, e esse é igual. Os pontos com o treino são a tese do doc (nenhum dos dois tem treino). |
| 6 | 20. Preocupações | Vêm depois da atividade; no Monjamy, antes | **Manter** | É uma troca de vizinhas. A atividade fica onde o Monju a põe, colada na projeção, que é a parte do molde comum. |
| 7 | 9. Sexo | Subtítulo do v3 e "Prefiro não informar" no lugar de "Outro" | **Manter** | As opções equivalem (a 3ª usa a média nos três). O app grava `prefer_not_to_say`. |
| 8 | 12. Início | O link "Não lembro a data" a mais | **Manter** | Ninguém trava por não lembrar, e o lead aceita sem data. |
| 9 | 43. Vitrine | Sem "IA para tirar dúvidas"; com treino e Score | **Manter** (se o app não tiver IA de dúvidas) | A vitrine só pode mostrar o que o app tem. Se tiver IA, voltar o card. |
| 10 | 45. Montando | Sem o passo "Configurando seu perfil: Feminino, 38 anos" (nem "metas e objetivos") | **Voltar para o igual** | É um passo de texto, sem tela nova, e os dois usam para mostrar que leram as respostas. |
| 11 | 47. Resumo | Sem o bloco "IMC atual → IMC meta" | **Manter** | É só do Monju, fora do molde comum, e o resumo já tem a previsão e o card da caneta. |
| 12 | Monjamy 24 e 25 (abandono e "Desta vez vai ser diferente") | Fora, sem motivo registrado | **Manter fora** | Só o Monjamy tem, e o caminho já tem 48 telas. Vale registrar o motivo no `v4-caneta.md`. |
| 13 | Monjamy 1 (nome no começo) | Fora, sem motivo registrado (o nome só vem no contato) | **Manter fora** | Só o Monjamy tem. Mas é a mesma régua que deixou entrar o dia, a data especial e as preocupações, que também são só dele: vale registrar o critério. |
| 14 | 2. Remédio | As 5 marcas novas do Monjamy (Ozivy, Poviztra, Extensior, Semavy, Tirzec) estão "a decidir" | **Decidir depois do Bulário** | Pendente em `v4-caneta.md`, sem decisão. Quem usa uma delas hoje marca "Outro". |
