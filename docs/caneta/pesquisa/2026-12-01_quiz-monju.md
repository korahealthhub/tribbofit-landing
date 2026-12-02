# Quiz web do Monju, tela a tela, com o texto exato (01/12/2026)

Fonte: https://monju.app/quiz?lang=pt e https://monju.app/pagamento?p=annual&lang=pt. Pedido do Roberto (01/12), para mandar ao Claude Code do site.

**De onde vem cada texto:** o quiz roda inteiro num script da própria página. Copiei de lá:
- a copy em português (objeto `COPY.pt`);
- a ordem das telas (`FLOW`) e as regras de pulo (`shouldSkip`);
- as listas de remédio e de dose (`MEDICATIONS`, `DOSES`);
- as contas das metas (funções `calculate*`).

Conferi ao vivo as 2 primeiras telas e elas batem com o código. Nada foi preenchido nem enviado. Na página de pagamento, só li o texto, sem tocar em nenhum campo.

## Índice

- [O que muda a nossa leitura](#o-que-muda-a-nossa-leitura)
- [1. Caminho principal, tela a tela, com todo o texto](#1-caminho-principal-tela-a-tela-com-todo-o-texto)
  - [Tabela de doses por medicação](#tabela-de-doses-por-medicação-telas-2-e-3)
  - [Telas 1 a 23](#telas-1-a-23)
- [2. Ramificações e variações de texto](#2-ramificações-e-variações-de-texto)
- [3. Quem não usa caneta, homem, e como as metas são calculadas](#3-quem-não-usa-caneta-homem-e-como-as-metas-são-calculadas)
- [4. Final do funil: paywall, pagamento e telas fora do FLOW](#4-final-do-funil-paywall-pagamento-e-telas-fora-do-flow)
- [5. O que copiar para o Tribbo](#5-o-que-copiar-para-o-tribbo)

## O que muda a nossa leitura

1. **O Monju vende na web.** Os anúncios mandam instalar, mas o quiz web termina num paywall com preço.
   - No Brasil, o pagamento é numa página **própria** (`/pagamento`), com Pagar.me: cartão, Pix e Pix parcelado da Pagaleve.
   - Fora do Brasil, o pagamento é pelo Stripe.
2. **Não há tela de contato no quiz.** E-mail, nome e CPF só são pedidos **na página de pagamento**, ao lado do botão de pagar. O login (conta Google) vem **depois** do pagamento, na tela `/sucesso`, que libera o Pro no app sozinha (pela RevenueCat).
3. **O Pix não renova sozinho.** No Pix e no Pix parcelado a página diz "Esta compra vale 12 meses e não gera cobrança automática depois". Só o cartão é assinatura.
4. **Garantia de 7 dias e lista do que está incluso na hora de pagar**, mais extras opcionais (order bump):
   - "Bíblia da Canetinha", R$ 17,90;
   - "Comunidades no WhatsApp", R$ 9,00.
   - Os extras só aparecem nos funis de parceiro (VSL).
5. **Parceiros de VSL com comissão.** O código tem funis "vsl-prifaleiros" e "vsl-besimplis" (contrato de 03/11/2026) e um domínio do parceiro, monju.online. Toda venda que passa por lá é marcada com a origem do parceiro, para pagar a comissão e mandar a venda ao Meta dele.
6. **Cupom de influenciadora sem digitar:** o link com `?ref=CODIGO` carrega a indicação até a ficha da compra; o comprador não vê cupom. No quiz também há a tela "Tem um código de indicação?".
7. **Preços:**
   - mensal R$ 59,90;
   - anual R$ 149,90, com "de R$ 309,90" riscado;
   - existe ainda um "anual especial" de R$ 99,90 no código da página de pagamento.

## 1. Caminho principal, tela a tela, com todo o texto

São 23 telas para quem já usa a caneta. Barra de progresso no topo e botão "Voltar" em todas, exceto nas telas 15, 21, 22 e 23. Botão padrão: "Continuar". Enquanto espera: "Aguarde…". Erro no pagamento: "Não foi possível iniciar o pagamento. Tente novamente."

Não existe tela de boas-vindas no web: o clique em "Criar meu plano" da home já leva à 1ª pergunta. A copy de boas-vindas (do app) também está no código:
- título: "Seu objetivo mais perto a cada dose";
- subtítulo: "O acompanhamento completo do seu tratamento com GLP-1, em um só lugar";
- botões: "Vamos começar" e "Já tem uma conta? Entrar".

### Tabela de doses por medicação (telas 2 e 3)

Em todas, a lista termina com **"Dose personalizada"** e **"Ainda não sei"**.

"Dose personalizada" abre uma janela com:
- título "Qual é a sua dose?";
- texto "Digite a dose em mg";
- campo com o exemplo "Ex: 0.75", unidade "mg", aceita decimal.

| Opção da tela 2 (rótulo exato) | Doses da tela 3 | Frequência que o quiz assume |
|---|---|---|
| Mounjaro® | 2.5 mg, 5 mg, 7.5 mg, 10 mg, 12.5 mg, 15 mg | semanal (7 dias) |
| Ozempic® | 0.25 mg, 0.5 mg, 1 mg, 2 mg | semanal |
| Zepbound® | 2.5, 5, 7.5, 10, 12.5, 15 mg | semanal |
| Retatrutida | 1 mg, 4 mg, 8 mg, 12 mg | semanal |
| Wegovy® | 0.25, 0.5, 1, 1.7, 2.4 mg | semanal |
| TG (Tirzepatida Genérica) | 2.5, 5, 7.5, 10, 12.5, 15 mg | semanal |
| Rybelsus® | 3 mg, 7 mg, 14 mg | diária (comprimido) |
| LipoLass® | 2.5, 5, 7.5, 10, 12.5, 15 mg | semanal |
| Trulicity® | 0.75, 1.5, 3, 4.5 mg | semanal |
| Saxenda® | 0.6, 1.2, 1.8, 2.4, 3 mg | diária |
| Victoza® | 0.6, 1.2, 1.8 mg | diária |
| Olire® | 0.6, 1.2, 1.8, 2.4, 3 mg | diária |
| Semaglutida Composta | 0.25, 0.5, 1, 1.7, 2.4 mg | semanal |
| Tirzepatida Composta | 2.5, 5, 7.5, 10, 12.5, 15 mg | semanal |
| Liraglutida Composta | 0.6, 1.2, 1.8, 2.4, 3 mg | diária |
| Outro | a lista do Mounjaro (2.5 a 15 mg) | semanal |

As doses aparecem com ponto decimal ("2.5 mg"). Se a pessoa troca de remédio, a dose escolhida antes é apagada.

### Telas 1 a 23

**Tela 1. already-taking (escolha única)**
- Título: **Em que momento do tratamento você está?**
- Subtítulo: "A gente personaliza o app pra essa fase"
- Opções: "Já estou aplicando o medicamento" (ícone de seringa) · "Ainda não comecei" (ícone de relógio)

**Tela 2. medication-name (escolha única)**
- Título: **Qual medicação você usa?** (quem não começou: "Qual medicação você quer usar?")
- Opções: as 16 da tabela acima, nesta ordem.

**Tela 3. application (escolha única)**
- Título: **Qual é a sua dose atual?** (quem não começou: "Qual dose você pretende começar?")
- Opções: as doses do remédio escolhido, mais "Dose personalizada" e "Ainda não sei".

**Tela 4. frequency (escolha única)**
- Título: **Com que frequência você aplica?** (quem não começou: "Com qual frequência você vai aplicar?")
- Subtítulo: "Para enviarmos lembretes no dia certo"
- Opções: "Diariamente" · "Semanalmente" · "A cada duas semanas" · "Mensalmente" · "Outro" · "Ainda não sei"
- "Outro" abre uma janela:
  - título "A cada quantos dias?";
  - campo com o exemplo "Ex: 10", unidade "dias", só número inteiro.
  - Depois de confirmar, a opção passa a mostrar "A cada {n} dias".

**Tela 5. main-challenge (escolha única)**
- Título: **Qual sua maior dificuldade hoje?**
- Texto de apoio: "Vamos personalizar o Monju para te ajudar exatamente nisso."
- Opções: "Alimentação e dieta" · "Registro e aplicação de doses" · "Visualizar meu progresso" · "Efeitos colaterais e sintomas"

**Tela 6. challenge-benefit (explicativa, muda conforme a tela 5)**: texto completo na seção 2.

**Tela 7. birth-date (data)**
- Título: **Qual sua data de nascimento?**
- Três seletores (dia, mês, ano de 1920 até o ano atual).
- Já vem preenchido com 01/01/1995.

**Tela 8. gender (escolha única)**
- Título: **Como você se identifica?**
- Subtítulo: "Isso nos ajuda a montar as recomendações nutricionais para você"
- Opções: "Feminino" · "Masculino" · "Outro"

**Tela 9. height (número grande editável, "Toque para editar")**
- Título: **Qual sua altura?**
- Unidade: cm. De 130 a 220.
- Começa em 165 (175 se marcou Masculino).

**Tela 10. current-weight (número grande)**
- Título: **Qual seu peso atual?**
- Unidade: kg, aceita decimal. De 30 a 250. Começa em 75.
- Abaixo, um cartão "IMC" com o valor (1 casa), uma etiqueta colorida e uma régua com a bolinha na posição.
- Etiquetas por faixa:

| IMC | Etiqueta |
|---|---|
| abaixo de 18,5 | "abaixo do peso" |
| de 18,5 a 24,9 | "peso saudável" |
| de 25 a 29,9 | "sobrepeso" |
| de 30 a 34,9 | "obesidade grau 1" |
| de 35 a 39,9 | "obesidade grau 2" |
| 40 ou mais | "obesidade grau 3" |

**Tela 11. treatment-start (data; só para quem já aplica)**
- Título: **Quando você começou seu tratamento?**
- Três seletores, de 2010 até hoje. Começa na data de hoje.
- Texto abaixo: "Você pode alterar essa informação depois"

**Tela 12. start-weight (número; só para quem já aplica)**
- Título: **Qual o peso de quando você começou?**
- Subtítulo: "Isso vai ajudar a personalizarmos o seu acompanhamento dentro do app"
- Começa no peso atual.

**Tela 13. goal-weight (número)**
- Título: **Qual é a sua meta?**
- Subtítulo: "Você poderá alterar depois, se quiser."
- Começa em 90% do peso atual, arredondado.
- Cartão abaixo, conforme a meta:
  - "−X kg" e "para perder";
  - "+X kg" e "para ganhar";
  - "Manter" e "seu peso atual".

**Tela 14. pace (régua deslizante)**
- Título: **Quão rápido você quer atingir a sua meta?**
- Subtítulo: "Não se preocupe, vamos ajudar a manter você saudável não importa a velocidade que você escolher"
- Régua de 0,1 a 2,0 kg/semana, de 0,1 em 0,1. Começa em 0,5. Mostra o valor grande ("0,5 kg/semana") e as pontas "0,1 kg/semana" e "2,0 kg/semana".
- Faixas:

| Ritmo | kg/semana | Rótulo | Texto abaixo |
|---|---|---|---|
| Devagar | 0,1 a 0,4 | Devagar (ícone de caminhada) | "O ritmo lento é gentil e sustentável para a sua jornada" |
| Moderado | 0,5 a 1,0 | Moderado (bicicleta) | "Este ritmo é o ideal para sucesso no longo prazo" |
| Rápido | 1,1 a 2,0 | Rápido (raio) | "O ritmo rápido precisa de um acompanhamento mais próximo. Vamos te ajudar com isso!" |

**Tela 15. plan-ready (projeção, sem voltar)**
- Selo no topo: ícone de tendência para cima.
- Título: **"Perder {X} kg é totalmente possível"**, com o número destacado. Sem meta de perda, o título é "O caminho está traçado".
- Subtítulo: "E com o Monju junto da sua caneta, você chega lá bem mais rápido."
- Cartão de comparação, com duas barras que sobem animadas:
  - à esquerda, "Só a caneta", barra em 38% da altura, "33%" "Eficácia";
  - à direita, "⚡ Com o Monju", barra cheia, "3×" "mais resultados".
- Texto abaixo: "O acompanhamento do Monju, junto da sua caneta, potencializa os resultados do tratamento e ajuda você a manter a perda de peso de forma consistente."
- O código tem ainda o rodapé "Comparativo ilustrativo baseado em estudos com GLP-1 combinados a acompanhamento. Resultados variam.", mas a função da tela não o desenha.
- Botão: "Continuar".

**Tela 16. activity-level (escolha única)**
- Título: **Qual seu nível de atividade física?**
- Opções, com o rótulo e a linha de baixo:
  - "Sedentário": "Pouco ou nenhum exercício"
  - "Levemente ativo": "Exercício 1–3 dias/semana"
  - "Moderadamente ativo": "Exercício 3–4 dias/semana"
  - "Ativo": "Exercício 5–6 dias/semana"
  - "Muito ativo": "Exercício intenso diário"

**Tela 17. goals (múltipla escolha)**
- Título: **O que você quer conquistar?**
- Subtítulo: "Pode escolher mais de uma, vou usar pra te dar dicas certas." (no original, com travessão antes de "vou")
- Opções: "Perder peso" · "Reduzir compulsão" · "Ganhar saúde" · "Preservar massa magra" · "Ter mais energia" · "Dormir melhor" · "Controlar diabetes" · "Melhorar autoestima"

**Tela 18. daily-features (vitrine de recursos)**
- Título: **Vamos te ajudar a chegar lá**
- Subtítulo: "Conheça os recursos do Monju que vão te acompanhar até a sua meta."
- 6 cartões, com título e descrição:
  - "Acompanhamento de doses": "Lembretes e histórico das doses." (seringa, verde)
  - "Registro de refeições": "Calorias e macros na hora." (câmera, laranja)
  - "Lembretes de água": "Avisos pra bater sua meta." (gota, azul)
  - "Acompanhamento de progresso": "Peso e fotos da sua evolução." (gráfico, roxo)
  - "IA para tirar dúvidas": "Tire dúvidas a qualquer hora." (brilho, rosa)
  - "Registro de sintomas": "Monitore efeitos colaterais." (atividade, vermelho)

**Tela 19. benefits (prova social)**
- Título: **Quem usa, recomenda**
- Subtítulo: "Histórias reais de pessoas em tratamento com GLP-1."
- 3 cartões, cada um com foto, selo de verificado, 5 estrelas, frase e resultado:

| Nome | Linha de baixo | Frase | Resultado |
|---|---|---|---|
| Mariana, 38 | São Paulo · Mounjaro | "Com o Monju acompanhando cada passo, perdi muito mais peso do que nas tentativas que fiz sozinha." | -6 kg em 1 mês |
| Carlos, 45 | Rio de Janeiro · Ozempic | "O lembrete toca sempre na hora certa da aplicação. Nunca mais atrasei nem esqueci uma dose." | -12 kg em 2 meses |
| Juliana, 32 | Belo Horizonte · Wegovy | "As dicas da IA no dia a dia fazem diferença: alimentação, efeitos, tudo. É como ter um apoio sempre por perto." | -7 kg em 2 meses |

- Rodapé com escudo: "Depoimentos coletados de usuários reais. Resultados individuais variam."
- Botão: "Continuar".
- Detalhe: os arquivos das fotos se chamam testi-carla, testi-carlos e testi-fernanda, mas os nomes na tela são Mariana, Carlos e Juliana.

**Tela 20. referral-code (texto opcional)**
- Título: **Tem um código de indicação?**
- Subtítulo: "Deixe em branco se não tiver um código."
- Campo: "Digite o código (opcional)". O texto vira maiúsculo.
- Botão: "Pular" (vazio) ou "Aplicar" (com código).

**Tela 21. creating-plan (carregando, automático, sem voltar)**
- Título: **Criando seu plano personalizado**
- Subtítulo: "Estamos configurando tudo para você"
- 5 passos que acendem um a cada 0,7 segundo e viram "check". Depois de todos, a tela segue sozinha.

| Passo | Título | Linha de baixo |
|---|---|---|
| 1 | Configurando seu perfil | "Feminino, 38 anos" (sexo e idade da pessoa) |
| 2 | Personalizando para {remédio} (sem remédio: "Personalizando seu tratamento") | "Aplicação semanal", "Aplicação quinzenal", "Aplicação diária" ou "A cada {n} dias" |
| 3 | Configurando metas e objetivos | "Calorias, proteína e ritmo de perda" |
| 4 | Preparando lembretes | dia da próxima aplicação, como "quinta-feira às 09:00" (sem data: "Lembretes inteligentes") |
| 5 | Tudo pronto! | "Seu app está configurado" |

**Tela 22. plan-summary (resumo; sem barra de progresso)**
- Esta tela não tem bloco "Por que este plano funciona": os blocos são só os listados abaixo.
- O "Voltar" leva à tela 20.
- Título: **"Seu plano para perder {X} kg utilizando {remédio} está pronto!"** (sem meta de perda: "Seu plano está pronto!")
- Selos: "Baseado no seu perfil" (escudo) · "Evidência Científica" (brilho)
- Bloco 1, "Metas diárias de alimentação":
  - Calorias (X kcal, em destaque);
  - Proteína (g) e Carboidratos (g);
  - Gorduras (g) e Fibras (g);
  - Água (X litros).
- Bloco 2, "Linha do Tempo do seu Progresso":
  - três pontos, "Peso inicial", "Peso atual" e "Meta", com os kg;
  - abaixo: "Você deve alcançar a meta por volta de {mês} de {ano}".
- Bloco 3, "Próxima Aplicação" (só se escolheu remédio):
  - pílula com "{dia da semana}, {dia} de {mês}";
  - linha "{remédio} · {dose} mg · {Semanal/Diário/Quinzenal/Mensal/A cada n dias}".
- Bloco 4, "Índice de Massa Corporal":
  - "IMC atual", valor e etiqueta, seta, "IMC meta", valor e etiqueta;
  - etiquetas aqui: "Abaixo do peso", "Peso normal", "Sobrepeso", "Obesidade grau I", "Obesidade grau II", "Obesidade grau III".
- Bloco 5, "Fontes médicas usadas no app":
  1. "Bulário Eletrônico — bulas oficiais dos medicamentos" (ANVISA)
  2. "Obesidade e sobrepeso — classificação de IMC" (OMS)
  3. "Tirzepatida na obesidade — estudo SURMOUNT-1 (2022)" (NEJM)
  4. "Medicamentos para sobrepeso e obesidade — visão geral" (NIH / NIDDK)
  5. "Ozempic (semaglutida) — Prescribing Information" (FDA / DailyMed)
- Botão: **Começar minha jornada**

**Tela 23. paywall**: texto completo na seção 4.

## 2. Ramificações e variações de texto

**Única regra de pulo:** quem marca "Ainda não comecei" na tela 1 não vê as telas 11 ("Quando você começou seu tratamento?") e 12 ("Qual o peso de quando você começou?"). Total: **21 telas**.

**Textos que mudam para "Ainda não comecei":**

| Tela | Texto do "já aplico" | Texto do "ainda não comecei" |
|---|---|---|
| 2 | Qual medicação você usa? | Qual medicação você quer usar? |
| 3 | Qual é a sua dose atual? | Qual dose você pretende começar? |
| 4 | Com que frequência você aplica? | Com qual frequência você vai aplicar? |
| 22 | "Peso inicial" = peso do início do tratamento | "Peso inicial" = peso atual (as duas marcas mostram o mesmo número) |
| 22 e 21 | próxima aplicação conta a partir da data de início | conta a partir de hoje |

**Tela 6, a explicativa de cada dificuldade (texto exato, sem corte):**

**"Alimentação e dieta" abre:**
- Título: **Alimentação inteligente**
- Subtítulo: "Escaneie, fale ou digite suas refeições e receba sugestões de dieta, macronutrientes e calorias específicas pro seu objetivo."
- Imagem: foto de um prato com moldura de escaneamento e etiquetas "kcal 612", "Carboidratos 64g", "Proteína 32g", "Gordura 22g", "Fibra 9g".
- 3 pontos:
  1. **Escaneie a refeição**: "Tire uma foto e o app estima os macros automaticamente." (câmera)
  2. **Macros completos**: "Acompanhe proteína, carboidrato, gordura e fibra." (gráfico de pizza)
  3. **Metas personalizadas**: "Calorias e nutrientes calculados sob medida para você." (bandeira)

**"Registro e aplicação de doses" abre:**
- Título: **Aplique com confiança e tenha controle das suas doses**
- Subtítulo: "Contagem regressiva, lembretes, relatórios e tire dúvidas sobre o tratamento."
- Imagem: cartão com o nome do remédio, "Faltam 3 dias" e um anel de contagem "3d até a dose".
- 3 pontos:
  1. **Lembretes inteligentes**: "Avisos antes de cada aplicação para você nunca esquecer." (sino)
  2. **Nível de medicação**: "Veja como sua dose evolui ao longo do tempo." (tendência)
  3. **Tire dúvidas sobre o tratamento**: "Pergunte qualquer coisa sobre doses, aplicações, a qualquer hora." (balão)

**"Visualizar meu progresso" abre:**
- Título: **Visualize seu progresso**
- Subtítulo: "Veja a evolução do seu peso e acompanhe sua transformação em fotos."
- Imagem, sem lista de pontos:
  - cartão "Peso" com gráfico que se desenha (120, 112, 103, 95, 88, 80 kg, datas das últimas 6 semanas);
  - cartão "Progresso em fotos" com 3 fotos: "Início", "3 meses depois", "Hoje".

**"Efeitos colaterais e sintomas" abre:**
- Título: **Acompanhe seus sintomas**
- Subtítulo: "Registre a intensidade de cada efeito colateral e veja como ele evolui semana a semana."
- Imagem: cartão "Efeitos colaterais", média 4.7/10, com barras "Náusea 4/10", "Dor de cabeça 7/10", "Tontura 3/10".
- 3 pontos:
  1. **Intensidade 0 a 10**: "Avalie cada sintoma e acompanhe a evolução." (gráfico)
  2. **Sugestões para cada sintoma**: "Receba dicas e tire dúvidas sobre efeitos colaterais, a qualquer hora." (lâmpada)
  3. **Entenda padrões e compartilhe com o médico**: "Veja a evolução de cada sintoma e gere relatórios completos para a consulta." (relatório)

**Remédio (tela 2):**
- muda a lista de doses da tela 3 e a frequência que o quiz assume;
- muda o nome que aparece nas telas 6 (doses), 21, 22 e 23. "Outro" aparece como "Outro"; sem escolha, aparece "Medicamento".
- Internamente: Rybelsus é marcado como comprimido e "Outro" como "não sei"; os demais, como injeção.

## 3. Quem não usa caneta, homem, e como as metas são calculadas

**Quem não usa caneta:**
- Não há saída: a 1ª pergunta só tem "já aplicando" ou "ainda não comecei".
- Quem não começou faz o quiz no futuro.
- No paywall, se não houver remédio escolhido, o gancho vira "O seu tratamento faz o trabalho pesado. O Monju garante que cada real vire resultado."

**Homem:**
- nenhuma tela muda de texto;
- muda a altura sugerida (175 em vez de 165) e a conta das calorias;
- a tela 21 mostra "Masculino, {idade} anos".
- "Outro" na tela 8 usa uma constante do meio e não mostra sexo na tela 21.

**Contas da tela 22 (do código):**

| Meta | Conta |
|---|---|
| Calorias | Mifflin-St Jeor: 10 × peso + 6,25 × altura − 5 × idade, + 5 (homem), − 161 (mulher), − 78 ("Outro"). Vezes o fator de atividade: sedentário 1,2; levemente 1,375; moderado 1,55; ativo 1,725; muito ativo 1,9. Menos o déficit: ritmo semanal × 7.700 ÷ 7 (0,5 kg/semana dá 550 kcal; sem ritmo, 500). Mínimo de 1.200 kcal |
| Proteína | peso × 1,6 g. Se passar de 160 g, usa o peso ajustado (peso ideal de IMC 22 + 25% do excesso) × 1,6, com teto de 160 g |
| Gordura | 25% das calorias ÷ 9 |
| Carboidrato | o resto: (calorias − proteína × 4 − gordura × 9) ÷ 4 |
| Fibra | 14 g a cada 1.000 kcal |
| Água | peso × 35 ml (mostra em litros, 1 casa) |
| Data da meta | (peso atual − meta) ÷ ritmo semanal = semanas a partir de hoje; mostra "{mês} de {ano}" |
| Próxima aplicação | da data de início (ou de hoje) somando a frequência até passar de hoje; horário fixo 09:00 |

## 4. Final do funil: paywall, pagamento e telas fora do FLOW

### Tela 23. paywall (sem cabeçalho, com "X" no canto que volta para a tela 22)

**Vídeo, título e gancho**
- No topo: vídeo de demonstração do app em loop, sem som (o mesmo da home).
- Título: **"Seu plano pra perder {X} kg com {remédio} está pronto"**, com os kg destacados. Sem remédio, usa "seu tratamento". Sem meta de perda: "Seu plano está pronto".
- Gancho, logo abaixo: **"{Remédio} faz o trabalho pesado. O Monju garante que cada real do seu tratamento vire resultado."**
- O código também monta um subtítulo com data ("No ritmo que você escolheu, sua meta chega por volta de {data}." ou "Desbloqueie o Monju e comece hoje mesmo."), mas a tela desenha o gancho no lugar dele.

**Bloco de ancoragem**
- Título: **"Quanto você já investe no tratamento?"**
- Linha 1: "Mounjaro, TG, Lipolass, manipulados…" | "R$ 100 a 3.500/mês"
- Linha 2, em destaque: "App Monju" | "R$ 12,49/mês*"
- Nota: "*no plano anual"
- Rodapé: "Uma fração do que você já investe pra garantir que ele dê resultado."

**Benefícios** (4, com check):
- **Nunca mais erre uma dose**: "Lembretes e histórico pra aplicar sempre na hora certa."
- **Passe pelos efeitos colaterais**: "Registre sintomas e receba orientação pra não desistir no meio."
- **Emagreça sem perder músculo**: "Metas de proteína e refeições calculadas pro seu GLP-1."
- **Não recupere o peso depois**: "Acompanhe sua evolução e mantenha o resultado ao longo do tempo."

**Urgência:** faixa com brilho, "Condição especial por concluir sua avaliação". É texto fixo, sem contador nem prazo.

**Planos**
- **Anual**: selo "Economize 52%", "R$ 309,90" riscado, **R$ 149,90** "/ano". Vem selecionado.
- **Mensal**: **R$ 59,90** "/mês".
- O código também tem as frases "4,8", "+12 mil pessoas em tratamento com o Monju", "12x {v}", "ou {v} à vista" e "Sem compromisso", mas a função do paywall não as desenha.

**Selos, links e botão**
- Selos: "Pagamento seguro" (escudo) · "Cancele quando quiser" (check).
- Links: "Termos" · "Privacidade" (os dois levam para /privacidade).
- Não há FAQ.
- Botão: **Desbloquear meu plano** (vira "Aguarde…").
- Ao clicar:
  - Brasil: vai para `/pagamento?p=annual` (ou `monthly`), levando o código de indicação.
  - Fora do Brasil: Stripe.
- O quiz guarda o lugar: quem volta do pagamento cai direto no paywall (`?goto=paywall`).

### Depois do clique: página /pagamento (Brasil), texto lido sem preencher

**Resumo do plano:** "Monju", "Seu plano", "Monju Pro Anual", **R$ 149,90** "por ano", "ou 12x R$ 12,49 sem juros no cartão".
- Convite: "Prefere parcelar? Em até 12x sem juros no cartão", com o botão "Parcelar".
- O "Condição especial" só aparece no anual especial.

**O que está incluso:**
- "Nutrição por foto com IA e metas de proteína e água"
- "Lembrete de dose, sintomas, peso e medidas"
- "Receitas pro seu perfil e assistente com IA"
- "Relatório pro médico e comunidade no app"

**Garantia:** "**7 dias de garantia.** Não gostou? Devolvemos 100%."

**Pergunta e abas:** "Como você quer pagar?", com as abas **Cartão** · **Pix** · **Pix parcelado**.

**Campos por aba:**

| Aba | Campos, na ordem | Botão | Texto de renovação |
|---|---|---|---|
| Cartão | E-mail ("voce@email.com"; "Podemos te mandar e-mails sobre o Monju e a sua assinatura neste endereço. Dá pra sair quando quiser."), Nome completo ("Como está no documento"), Número do cartão, Validade (MM/AA), CVV, CPF, Parcelas | **Assinar agora** | "A renovação é automática, mas você pode cancelar a qualquer momento." |
| Pix | E-mail, Nome completo, CPF ("000.000.000-00") | **Gerar código Pix** | "Esta compra vale 12 meses e não gera cobrança automática depois." |
| Pix parcelado (Pagaleve) | E-mail, Nome completo, CPF, Celular com DDD (a Pagaleve manda código pelo WhatsApp) | **Continuar para o Pix parcelado** | "Sem cartão de crédito", "Você paga a primeira parcela agora, pelo Pix", "Quantas parcelas, os valores e as datas: a Pagaleve mostra tudo antes de você confirmar". Também sem cobrança automática |

**Depois de gerar o Pix:**
- "Abra o app do seu banco, escolha Pix › Pagar com QR Code e aponte a câmera. Ou copie o código:"
- botão "Copiar código Pix";
- "Aguardando o pagamento…".

**Rodapé:** "Pagamento seguro", "Ao finalizar a compra você aceita os Termos e a Política de Privacidade." e "Para suporte, clique aqui."

**Mensagens de erro:**
- "Informe um e-mail válido."
- "Informe seu nome completo."
- "CPF inválido."
- "Número de cartão inválido."
- "Validade inválida."
- "CVV inválido."
- "Informe o celular com DDD."

**Planos no código da página:**
- anual R$ 149,90, até 12x;
- anual especial R$ 99,90, até 12x;
- mensal R$ 59,90, só à vista (some a linha "12x").

**Extras (order bump):** aparecem só nos funis de parceiro, logo acima do botão. São cobrados à parte, à vista, no cartão, e entram no total do Pix.
- **Bíblia da Canetinha**, R$ 17,90:
  - etiqueta "Oferta só nesta página";
  - "Sim! Quero a Bíblia da Canetinha por só…";
  - descrição: "Tudo que você precisa saber pra emagrecer mais durante o processo e manter o peso pra sempre, mesmo quando o tratamento acabar. Sintomas mais comuns (quando vêm e como cuidar), as dúvidas que todo mundo tem e as receitinhas…"
- **Comunidades no WhatsApp**, R$ 9,00:
  - etiqueta "Bônus de comunidade";
  - "Sim! Quero entrar nas comunidades do WhatsApp por só…";
  - descrição: "Acesso a até 20 comunidades engajadas no WhatsApp: entre em quantas quiser. Gente do Brasil inteiro trocando experiências todos os dias. O app já tem a comunidade dentro dele; este é o bônus de participar também pelo WhatsApp…" (grupos de exemplo: "MounMoun com a Nay", "Troca de experiências", "Comunidade da Carla", "Vamos Magrelar").

**Depois de pagar:** `/sucesso` pede a conta Google e libera o Pro no app.

### Telas fora do FLOW

**notification-permission:** existe no código, mas não está na lista do web; é do app.
- Título: **"Ative as notificações, vamos te lembrar de tudo"**
- Subtítulo: "Quem ativa tem 3x mais chances de atingir o peso ideal mais rápido"
- Sino grande e 3 notificações de exemplo, todas com "Agora":
  - "Hoje é dia de tomar sua dose!": "Toque para registrar sua aplicação de {remédio}."
  - "Registrou sua refeição?": "Tire uma foto do prato e veja as calorias na hora."
  - "Já bebeu água hoje?": "Bora bater a meta de água? Toque pra registrar um copo."
- Botões: "Ativar notificações" · "Agora não, obrigado".

**Boas-vindas:** do app, ver a seção 1.

**O que não existe no código:**
- promoção ao sair do paywall;
- contador de oferta;
- pop-up de saída.

O "X" do paywall só volta para o resumo. A única "condição especial" é o texto fixo e o anual especial de R$ 99,90 da página de pagamento.

## 5. O que copiar para o Tribbo

O nosso quiz já tem objetivo, corpo, treino e alimentação. O ramo da caneta entra como desvio curto, **só para quem diz que usa**:

1. **Pergunta de entrada, junto da tela de medicamentos:** "Você usa caneta para emagrecer?"
   - Opções: "Sim, já uso" · "Vou começar" · "Não".
   - "Não" segue o quiz de hoje, sem mudar nada.
2. **Qual caneta?** A lista igual à deles, com "Outro" e "Prefiro não dizer". Serve para personalizar o resumo; no anúncio, o nome nunca aparece.
3. **Com que frequência você aplica?** "Para lembrarmos você no dia certo." Opções: Semanal, Diária, Outro, Ainda não sei.
   - **Sem pergunta de dose:** a dose é anotada pela pessoa dentro do app, nunca sugerida.
4. **Quando você começou?** e **Qual era o seu peso quando começou?** (só para quem já usa). Dão o "já perdeu X kg" no resumo, o gancho mais forte.
5. **Qual sua maior dificuldade hoje?** As 4 opções deles, trocando uma pela nossa:
   - Alimentação e proteína;
   - **Não perder músculo (treino)**;
   - Ver meu progresso;
   - Lembrar da rotina (aplicação, água, refeições).
6. **Tela explicativa da dificuldade**, uma por resposta, com 3 pontos, no molde deles. A nossa diferença entra na opção "Não perder músculo":
   - título "Emagreça sem perder músculo";
   - treino de força montado para quem usa caneta, proteína do prato por foto e o Tribbo Score do dia.
7. **Tela de projeção no molde do "Só a caneta contra Com o Monju"**, sem número inventado:
   - "Só a caneta" contra "Caneta + treino + comida", com o rodapé "Resultados variam" visível.
   - Não copiar o "33%" e o "3×": não têm fonte que a gente possa usar.
8. **No paywall de quem usa caneta:**
   - título "Seu plano para usar junto com a caneta está pronto";
   - benefício "Emagreça sem perder músculo";
   - testar a ancoragem "uma fração do que você já gasta no tratamento".

**Fica de fora:**
- dose sugerida e lista de doses;
- calculadora de seringa e "Nível de medicação";
- depoimento com quilos em prazo (a nossa regra proíbe promessa de corpo com prazo);
- o selo "Evidência Científica" sem fonte na mesma tela.

**Para a conversão, separado da caneta, a decidir pelo Roberto:**
- O Monju não tem tela de contato antes do preço.
- Cobra numa página própria, com garantia de 7 dias e a lista do incluso ao lado do botão.
- No Pix, não promete renovação automática.

Vale como hipótese para a nossa perda na Cakto: tela de contato depois do preço, ou pagamento com Pix na nossa própria página com a garantia e o incluso à vista.

**Nota do print do Roberto (01/12, dentro do app):** o bloco "Por que este plano funciona" (feito para o seu tratamento com Mounjaro®, adaptado à rotina, confiança, simples de seguir) e as "Fontes médicas usadas no app" aparecem no resumo do plano **dentro do app**, depois do onboarding, junto do IMC atual e meta e do botão "Começar minha jornada".
