# Quiz web do Monjamy, tela a tela, com o texto exato (02/12/2026)

Fonte: https://monjamy.com/quiz.html (arquivo servido com data de 19/11/2026), a home https://monjamy.com, os dois links de checkout da Cakto que o quiz abre e o app web em https://app.monjamy.com. Molde de formato: `2026-12-01_quiz-monju.md`.

**De onde vem cada texto:** o quiz é uma página única, sem nenhum .js externo. Tudo está num script dentro do próprio HTML. Copiei de lá:
- a ordem das telas (lista `STEPS`) e as regras de pulo (campo `show` de cada tela);
- as listas de remédio, dose e meia-vida (`MEDS`, `DOSES`, `halfLife`);
- os textos de resposta por opção (`ACOMP`, `ABANDONO`, `PREOC`, `DIF_SCREENS`);
- as contas (funções `plan`, `bodyFat`, `weeks`, `goalDate`);
- preços, links de checkout e o pop-up de desconto (`PRICES`, `BLACK`, `CHECKOUT_URL`, `POPUP`).

Na Cakto, li só o texto e os dados que a página traz prontos (sem tocar em campo nenhum). No app web, li só o código da tela de entrada. Nada foi preenchido, enviado ou pago. Não abri o quiz no navegador: como é tudo um arquivo só, o texto acima é exatamente o que a pessoa vê.

## Índice

- [O que muda a nossa leitura](#o-que-muda-a-nossa-leitura)
- [1. Caminho principal, tela a tela](#1-caminho-principal-tela-a-tela)
  - [Tabela de doses e meia-vida](#tabela-de-doses-e-meia-vida-telas-3-4-e-7)
  - [Telas 1 a 32](#telas-1-a-32)
- [2. Ramificações e variações de texto](#2-ramificações-e-variações-de-texto)
- [3. Contas das metas e projeção](#3-contas-das-metas-e-projeção)
- [4. Final do funil: oferta, pop-up, checkout e acesso](#4-final-do-funil-oferta-pop-up-checkout-e-acesso)
- [5. Monjamy contra Monju](#5-monjamy-contra-monju)
- [6. O que levar para o Tribbo](#6-o-que-levar-para-o-tribbo)

## O que muda a nossa leitura

1. **O Monjamy é uma cópia do Monju com camadas a mais.** Várias telas têm o texto praticamente igual ao do Monju ("Em que momento do tratamento você está?", "Qual a sua maior dificuldade hoje?" e as 4 telas explicativas, "Como você se identifica?" com o mesmo subtítulo). Por cima disso ele põe: nome no começo, meia-vida do remédio, telas de "a gente entende" depois de cada dor, data especial (casamento, viagem), **WhatsApp antes do preço**, capivara "antes e depois" e pop-up de desconto.
2. **Pede contato dentro do quiz: WhatsApp, na tela 30, logo antes do preço.**
   - Título: "{Nome}, para onde enviamos o seu plano?"; promessa: "Mandamos o seu plano e o passo a passo para instalar o app no seu WhatsApp."
   - Para avançar por ali, precisa número com DDD **e** marcar o aceite. Mas há uma saída em texto: "Prefiro ver o plano só aqui na tela".
   - O lead vai para uma planilha do Google (Apps Script) com nome, WhatsApp, aceite, remédio, fase, plano de interesse, motivo e UTMs, e dispara o evento `Lead` no Pixel.
   - E-mail não é pedido no quiz; só no checkout.
3. **Cobra pela Cakto, assinatura com renovação automática.** O botão abre o checkout da Cakto numa aba nova.
   - Formas: cartão (até 12x **com juros**), **Pix Automático** e Pix.
   - Mensal: R$ 29,00 + "Taxa de serviço R$ 0,99" = **R$ 29,99/mês**, "Renovação mensal".
   - Anual: R$ 99,00 + R$ 0,99 = **R$ 99,99/ano**, "Renovação anual". O "R$ 10,23 por mês" do quiz é a parcela de 12x com juros (12 × 10,23 = R$ 122,76).
   - Sem tempo grátis (`trial_days: 0`), sem cupom, sem order bump, sem upsell.
   - A oferta anual na Cakto se chama, por dentro, **"Oferta recuperação"**.
4. **"Desconto de Black" é âncora fixa.** Riscado "de R$ 49,99" (mensal) e "de R$ 179,90" (anual). O pop-up "Você ganhou um desconto!" aparece depois de 60 segundos na oferta, mas leva **ao mesmo link e ao mesmo preço**.
5. **Garantia de 7 dias só no quiz e na home**, com selo: "devolvemos 100% do seu dinheiro. Sem perguntas." O checkout da Cakto não fala de garantia.
6. **Não tem plano grátis.** A home vende "Fazer meu plano grátis" e "Quiz de 3 minutos · sem cartão", mas o quiz grátis só mostra o resumo; as metas de macros aparecem com cadeado.
7. **Não é app de loja.** O app é um site instalável (PWA feito em Expo, em app.monjamy.com), sem App Store e sem Play Store. Depois de pagar, a pessoa entra com o e-mail da compra e recebe um código de 6 dígitos. O app confere se aquele e-mail tem compra ativa.
8. **Sinais fracos de confiança:**
   - o CNPJ não aparece no rodapé (o número no código tem 12 dígitos e a página só mostra com 14);
   - suporte.monjamy.com não abriu no teste;
   - /termos e /privacidade dão erro 404.

## 1. Caminho principal, tela a tela

São até **32 telas** (30 perguntas e telas de resposta, mais a tela de carregamento e a oferta). Esse é o caminho de quem já aplica um remédio semanal e tem uma data especial.

**Elementos de todas as telas:**
- No topo: botão de voltar (seta), logo "monjamy" e barra de progresso.
- A barra conta só as telas visíveis para aquela pessoa e some no carregamento e na oferta.
- Botão fixo embaixo: **"Continuar"**.
- Nas telas de escolha única, a resposta avança sozinha em 0,26 s.
- Voltar a partir da oferta pula o carregamento.
- As respostas ficam salvas no navegador (`monjamy-quiz-v2`): quem volta continua de onde parou.

**Rodapé de todas as telas:**
- "© 2026 monjamy. Todos os direitos reservados."
- "Suporte: suporte.monjamy.com · Instagram: @monjamy.app"
- "O monjamy não vende nem prescreve medicamentos e não substitui acompanhamento médico. Os nomes de medicamentos são marcas de seus respectivos titulares."

`{Nome}` = primeiro nome digitado na tela 1, com a primeira letra em maiúscula. Se a pessoa não digitar, o título começa direto pela frase, com letra maiúscula.

### Tabela de doses e meia-vida (telas 3, 4 e 7)

Remédios na ordem da tela 3, em 2 colunas. As doses aparecem com vírgula ("2,5 mg"). Toda lista termina com **"Dose personalizada"** e **"Ainda não sei"**.

| Opção da tela 3 (rótulo exato) | Doses da tela 4 | Meia-vida da tela 7 |
|---|---|---|
| Mounjaro® | 2,5 · 5 · 7,5 · 10 · 12,5 · 15 mg | tirzepatida, "cerca de 5 dias" |
| Ozempic® | 0,25 · 0,5 · 1 · 2 mg | semaglutida, "cerca de 7 dias" |
| Zepbound® | 2,5 a 15 mg (igual ao Mounjaro) | tirzepatida |
| Retatrutida | nenhuma (só "Dose personalizada" e "Ainda não sei") | sem tela 7 |
| Wegovy® | 0,25 · 0,5 · 1 · 1,7 · 2,4 · 7,2 mg | semaglutida |
| TG (Tirzepatida Genérica) | 2,5 a 15 mg | tirzepatida |
| Rybelsus® | 3 · 7 · 14 mg | semaglutida |
| LipoLass® | 2,5 a 15 mg | tirzepatida |
| Trulicity® | 0,75 · 1,5 · 3 · 4,5 mg | dulaglutida, "cerca de 5 dias" |
| Saxenda® | 0,6 · 1,2 · 1,8 · 2,4 · 3 mg | liraglutida, "cerca de 13 horas" |
| Victoza® | 0,6 · 1,2 · 1,8 mg | liraglutida |
| Olire® | 0,6 a 3 mg | liraglutida |
| Ozivy® | 0,25 · 0,5 · 1 · 2 mg | semaglutida |
| Poviztra® | 0,25 · 0,5 · 1 · 1,7 · 2,4 mg | semaglutida |
| Extensior® | 0,25 · 0,5 · 1 · 1,7 · 2,4 mg | semaglutida |
| Semavy® | 0,25 · 0,5 · 1 · 2 mg | semaglutida |
| Tirzec® | 2,5 a 15 mg | tirzepatida |
| Semaglutida Composta | 0,25 · 0,5 · 1 · 1,7 · 2 · 2,4 mg | semaglutida |
| Tirzepatida Composta | 2,5 a 15 mg | tirzepatida |
| Liraglutida Composta | 0,6 a 3 mg | liraglutida |
| Outro | nenhuma | sem tela 7 |
| Ainda não decidi (só para quem não começou) | pula as telas 4 a 7 | sem tela 7 |

São 21 remédios (22 opções com "Ainda não decidi"), contra 16 do Monju. A mais: Ozivy, Poviztra, Extensior, Semavy e Tirzec (marcas novas de semaglutida e tirzepatida). Trocar de remédio apaga a dose escolhida.

### Telas 1 a 32

**Tela 1. nome (campo de texto)**
- Título: **Como podemos te chamar?**
- Subtítulo: "Vamos personalizar o seu plano."
- Campo: "Seu primeiro nome". Não é obrigatório: dá para seguir em branco.

**Tela 2. fase (escolha única, cartões grandes)**
- Título: **{Nome}, em que momento do tratamento você está?**
- Subtítulo: "A gente personaliza o app para essa fase."
- Opções: "Já estou aplicando o medicamento" (ícone de caneta) · "Ainda não comecei" (ícone de alvo)
- O clique dispara o evento `InicioQuiz` no Pixel.

**Tela 3. med (escolha única, 2 colunas)**
- Título: **Qual medicação você usa?** (quem não começou: "Qual medicação você vai usar?")
- Opções: as da tabela. "Ainda não decidi" só aparece para quem não começou.

**Tela 4. dose (só se escolheu um remédio)**
- Título: **Qual é a sua dose atual?** (quem não começou: "Qual dose você vai começar?")
- Subtítulo: "Use a dose que está na sua prescrição."
- Opções: botões das doses do remédio, mais "Dose personalizada" e "Ainda não sei".
- "Dose personalizada" abre na própria tela o campo "Dose [ ] mg" (de 0,05 a 50, passo 0,05).
- Não avança sozinha: precisa de "Continuar".

**Tela 5. freq (só se escolheu um remédio)**
- Título: **Com que frequência você aplica?** (igual para quem não começou)
- Subtítulo: "Para enviarmos lembretes no dia certo."
- Opções (2 colunas): "Diariamente" · "Semanalmente" · "A cada duas semanas" · "Mensalmente" · "Outro" · "Ainda não sei"
- "Outro" não abre campo de dias (no Monju abria).

**Tela 6. dia (só para "Semanalmente" ou "A cada duas semanas")**
- Título: **Em que dia da semana você aplica?**
- Subtítulo: "Vamos te lembrar na véspera e no dia."
- Opções: Domingo · Segunda-feira · Terça-feira · Quarta-feira · Quinta-feira · Sexta-feira · Sábado

**Tela 7. meiavida (explicativa; só se o remédio tem meia-vida na tabela)**
- Ícone de tendência. Título: **Você sabia?**
- Subtítulo: "{Nome}, entender isso ajuda a lidar melhor com a fome entre uma dose e outra."
- Cartão central:
  - "MEIA-VIDA DA TIRZEPATIDA" (ou semaglutida, liraglutida, dulaglutida);
  - em destaque: "cerca de 5 dias";
  - "É o tempo para a quantidade do remédio no corpo cair pela metade, segundo a bula."
- 2 pontos:
  1. **Por isso a fome pode voltar**: "Nos dias antes da próxima aplicação o nível do remédio está mais baixo, e o apetite costuma aparecer mais."
  2. **O app mostra seu nível estimado**: "Você acompanha o nível do medicamento e planeja as refeições desses dias com antecedência."
- Nota: "Informação educativa. Não altere a dose sem orientação médica."

**Tela 8. dificuldade (escolha única, cartões grandes)**
- Título: **Qual a sua maior dificuldade hoje?**
- Opções: "Alimentação e dieta" · "Registro e aplicação de doses" · "Visualizar meu progresso" · "Efeitos colaterais e sintomas"

**Tela 9. info-dif (explicativa, muda conforme a tela 8)**: texto completo na seção 2.

**Tela 10. acomp (escolha única)**
- Título: **Como você acompanha o seu tratamento hoje?**
- Opções: "Só na memória" · "Anoto no papel" · "Planilha ou agenda" · "Uso outro aplicativo" · "Não acompanho"

**Tela 11. acomp-info (explicativa, muda conforme a tela 10)**
- Ícone de brilho. Título: **{Nome}, a gente entende** (sem nome: "A gente entende").
- Um cartão com a resposta da opção: texto na seção 2.

**Tela 12. nasc (data)**
- Título: **Qual a sua data de nascimento?**
- Três seletores: "Dia", "Mês" (por extenso), "Ano" (de 1930 até o ano atual menos 16).
- Já vem 01/janeiro/1990. Só avança com 16 anos ou mais.

**Tela 13. sexo (escolha única)**
- Título: **Como você se identifica?**
- Subtítulo: "Isso nos ajuda a montar as recomendações nutricionais para você."
- Opções: "Feminino" · "Masculino" · "Outro"

**Tela 14. altura (número grande com − e +)**
- Título: **Qual a sua altura?**
- Começa em 165 cm (de 120 a 220, passo 1). Dica: "Toque para editar".

**Tela 15. peso**
- Título: **Qual o seu peso atual?**
- Começa em 80 kg (de 35 a 300, passo 0,5).
- Cartão ao vivo: "IMC {valor}" com etiqueta "Abaixo do peso" · "Peso normal" · "Sobrepeso" · "Obesidade grau I" · "Obesidade grau II" · "Obesidade grau III", e régua com marcador.

**Tela 16. inicio (só para quem já aplica)**
- Título: **Quando você começou o tratamento?**
- Seletores de data (últimos 4 anos), já com a data de hoje.
- Nota: "Você pode alterar essa informação depois."

**Tela 17. pesoInicial (só para quem já aplica)**
- Título: **Qual era o seu peso quando começou?**
- Subtítulo: "Isso vai ajudar a personalizar o seu acompanhamento dentro do app."
- Começa igual ao peso atual.
- **Atenção:** as telas 16 e 17 não são usadas em conta nenhuma nem aparecem na oferta. O Monju usava as duas para o "já perdeu X kg" e para a próxima aplicação.

**Tela 18. meta**
- Título: **Qual é a sua meta?**
- Subtítulo: "Você poderá alterar depois, se quiser."
- Começa em peso atual menos 7 kg. Ao vivo, em vermelho: "−7 kg" e "para perder" (ou "0 kg", "manter o peso").
- Erros:
  - "Essa meta deixaria seu IMC em {x}, abaixo do saudável. Escolha um peso maior."
  - "A meta não pode ser maior que o seu peso atual ({peso} kg)."

**Tela 19. ritmo (régua deslizante; some se a meta for igual ao peso)**
- Título: **Quão rápido você quer atingir a sua meta?**
- Subtítulo: "Não se preocupe, vamos te ajudar a se manter saudável em qualquer velocidade."
- Régua de "0,1 kg/semana" a "2,0 kg/semana"; começa em 0,5.
- Rótulo e frase ao vivo:
  - até 0,6: **Devagar** (ícone andando): "O ritmo lento é gentil e sustentável para a sua jornada."
  - de 0,7 a 1,3: **Moderado** (bicicleta): "Este ritmo é o ideal para sucesso no longo prazo."
  - acima de 1,3: **Rápido** (raio): "O ritmo rápido precisa de um acompanhamento mais próximo. Vamos te ajudar com isso! Converse também com seu médico."

**Tela 20. motivo (escolha única)**
- Título: **O que está te levando a buscar essa meta?**
- Subtítulo: "Vamos lembrar disso nos dias difíceis."
- Opções:
  - "Voltar a usar as roupas que eu gosto"
  - "Me sentir confiante de novo"
  - "Melhorar meus exames"
  - "Ter mais energia e disposição"
  - "Ser exemplo para quem eu amo"
  - "Chegar bem a um evento especial"
- O código tem a versão em 2ª pessoa de cada motivo ("voltar a usar as roupas que você gosta"), mas nenhuma tela a usa. O motivo só vai para a planilha de leads, pronto para a mensagem de WhatsApp.

**Tela 21. evento (escolha única, 2 colunas)**
- Título: **Tem alguma data especial chegando?**
- Subtítulo: "Assim calculamos onde você pode estar até lá."
- Opções: "Não tenho" · "Casamento" · "Viagem" · "Aniversário" · "Verão" · "Outra data"

**Tela 22. eventoData (só se tem evento)**
- Título: **Quando é o casamento?** (ou "a viagem", "o aniversário", "o verão"; "Outra data" vira "a sua data especial")
- Seletores de data (este ano e os 2 próximos), já com hoje mais 3 meses. Precisa ser depois de hoje.

**Tela 23. info-meta (projeção)**
- Ícone de tendência. Título: **Perder {X} kg é totalmente possível** (os kg em verde).
- Subtítulo: "E com o monjamy junto da sua caneta, o caminho fica muito mais claro."
- Gráfico em curva: "{peso} kg" em "Hoje" até "{meta} kg" na data da meta (ex.: "10 de mar. de 2027").
- Frase: "No ritmo de {0,5} kg por semana, a estimativa é chegar à meta em cerca de **{N} semanas**."
- Cartão do evento, se houver:
  - meta antes da data: "Você chega à meta **antes de o casamento**, previsto para {dia de mês}." (o texto sai assim, "antes de o");
  - meta depois da data: "Até o casamento, em {dia de mês}, a estimativa é você estar perto de **{peso} kg**."
- 2 pontos:
  1. **Proteína e água todos os dias**: "Ajudam a proteger a massa magra e reduzir fraqueza e queda de cabelo."
  2. **Doses no dia certo**: "A constância na aplicação faz parte do resultado."
- Nota: "Estimativa baseada nas suas respostas. O ritmo real varia de pessoa para pessoa e depende do acompanhamento médico."
- Sem perda (meta igual ao peso): título "Vamos manter seu peso com saúde", subtítulo "O foco do seu plano vai ser proteína, hidratação e constância nas doses."

**Tela 24. abandono (escolha única)**
- Título: **Quando você tenta mudar a rotina, o que costuma acontecer depois das primeiras semanas?**
- Opções: "Perco a motivação" · "Esqueço de registrar" · "Não vejo resultado e desisto" · "A rotina atrapalha" · "É minha primeira vez"

**Tela 25. abandono-info (explicativa)**
- Ícone de alvo. Título: **Desta vez vai ser diferente**
- Um cartão com a resposta da opção (seção 2).

**Tela 26. preoc (múltipla escolha)**
- Título: **O que mais te preocupa daqui pra frente?**
- Subtítulo: "Pode escolher mais de uma opção."
- Opções: "Perder massa magra" · "Recuperar o peso quando parar" · "Efeitos colaterais" · "Esquecer ou errar doses" · "Gastar com o remédio sem resultado"

**Tela 27. preoc-info (explicativa)**
- Ícone de escudo. Título: **Preocupações válidas, e o que fazer**
- Um cartão para cada opção marcada, com o nome da preocupação e a resposta (seção 2).

**Tela 28. atividade (escolha única)**
- Título: **Qual o seu nível de atividade física?**
- Opções:
  - "Sedentário": "Pouco ou nenhum exercício"
  - "Levemente ativo": "Exercício 1 a 3 dias por semana"
  - "Moderadamente ativo": "Exercício 3 a 4 dias por semana"
  - "Ativo": "Exercício 5 a 6 dias por semana"
  - "Muito ativo": "Exercício intenso todos os dias"

**Tela 29. recursos (vitrine, sem escolha)**
- Título: **{Nome}, vamos te ajudar a chegar lá**
- Subtítulo: "Conheça os recursos do monjamy que vão te acompanhar até a sua meta."
- 8 cartões:
  - "Acompanhamento de doses": "Lembretes e histórico das doses."
  - "Registro de refeições": "Calorias e macros na hora."
  - "Lembretes de água": "Avisos para bater a sua meta."
  - "Acompanhamento de progresso": "Peso e fotos da sua evolução."
  - "IA para tirar dúvidas": "Respostas a qualquer hora."
  - "Registro de sintomas": "Monitore os efeitos colaterais."
  - "Estoque da caneta": "Saiba quantas aplicações faltam e quando repor."
  - "Suplementos e remédios": "Checklist do dia com lembrete no horário."

**Tela 30. contato (WhatsApp)**
- Título: **{Nome}, para onde enviamos o seu plano?**
- Subtítulo: "Mandamos o seu plano e o passo a passo para instalar o app no seu WhatsApp."
- Campo "WhatsApp" com "+55" fixo e exemplo "(11) 99999-9999". A máscara se aplica sozinha.
- Caixa de aceite: "Aceito receber meu plano e mensagens do monjamy no WhatsApp. Posso cancelar quando quiser."
- Nota: "Seus dados ficam protegidos e não são vendidos."
- Link em texto: **"Prefiro ver o plano só aqui na tela"** (pula sem mandar nada).
- Botão: **Receber meu plano**. Só libera com 10 ou 11 dígitos e o aceite marcado.
- Ao confirmar: manda o lead para a planilha e dispara `Lead` no Pixel.

**Tela 31. loading (sem voltar, sem barra, sem botão)**
- Logo. Título: **{Nome}, estamos criando o seu plano** (sem nome: "Criando seu plano personalizado")
- Subtítulo: "Estamos configurando tudo para você."
- 5 linhas que se marcam uma a uma, a cada 0,5 s (cerca de 3 s no total):
  1. "Configurando seu perfil": "Feminino, 36 anos" (ou "Masculino"; "Outro" vira "Perfil")
  2. "Personalizando para Mounjaro®": "Aplicação semanal". Sem remédio: "Preparando o início do tratamento". Frequência: "Aplicação diária", "Aplicação a cada duas semanas", "Aplicação mensal" ou "Frequência a definir".
  3. "Configurando metas e objetivos": "Calorias, proteína e ritmo de perda"
  4. "Preparando lembretes": "quarta-feira às 09:00" (diária: "todos os dias às 09:00"; sem dia: "água e refeições")
  5. "Tudo pronto!": "Seu app está configurado"

**Tela 32. oferta**: texto completo na seção 4.

## 2. Ramificações e variações de texto

**Regras de pulo (todas):**

| Tela | Aparece quando |
|---|---|
| 4 dose, 5 freq | escolheu um remédio (não "Ainda não decidi") |
| 6 dia | escolheu remédio e frequência semanal ou a cada duas semanas |
| 7 meiavida | escolheu remédio que tem meia-vida na tabela (Retatrutida e Outro não têm) |
| 16 inicio, 17 pesoInicial | marcou "Já estou aplicando o medicamento" |
| 19 ritmo | a meta é menor que o peso |
| 22 eventoData | marcou um evento (não "Não tenho") |

**Tamanho do quiz:**
- máximo: 32 telas (já aplica, remédio semanal, com evento);
- típico: 31 (sem evento);
- mínimo: 25 telas ("Ainda não comecei", "Ainda não decidi", sem evento).

**Textos que mudam para "Ainda não comecei":**

| Tela | Já aplica | Ainda não começou |
|---|---|---|
| 3 | Qual medicação você usa? | Qual medicação você vai usar? (com "Ainda não decidi" na lista) |
| 4 | Qual é a sua dose atual? | Qual dose você vai começar? |
| 5 | Com que frequência você aplica? | igual (não muda) |
| 31, linha 2 | Personalizando para {remédio} | igual; com "Ainda não decidi": "Preparando o início do tratamento" |
| 32, parágrafo | "...e usa {remédio}" | "...e usa {remédio}" se escolheu um; com "Ainda não decidi": "vai começar o tratamento" |
| 23 | "junto da sua caneta" | também "caneta" (o "rotina" do código nunca aparece, porque o remédio sempre fica preenchido) |

**Sexo:**
- nenhuma pergunta muda de texto;
- muda a conta das calorias, o piso de calorias (1.200 mulher, 1.500 homem), a fibra (25 g ou 30 g) e a gordura corporal estimada;
- muda a linha 1 do carregamento e o "que é **mulher**" / "**homem**" no parágrafo da oferta ("Outro" some da frase);
- a capivara do "antes e depois" é sempre a feminina, com laço rosa.

**Tela 9, a explicativa de cada dificuldade (texto exato).** Sem resposta, mostra a de doses.

**"Alimentação e dieta":**
- Título: **Alimentação inteligente**
- Subtítulo: "Escaneie, fale ou digite suas refeições e receba sugestões de dieta, macronutrientes e calorias para o seu objetivo."
- Vídeo num celular, em loop e sem som: o app escaneando um prato.
- 3 pontos:
  1. **Escaneie a refeição**: "Tire uma foto e o app estima os macros automaticamente."
  2. **Macros completos**: "Acompanhe proteína, carboidrato, gordura e fibra."
  3. **Metas personalizadas**: "Calorias e nutrientes calculados sob medida para você."

**"Registro e aplicação de doses":**
- Título: **Aplique com confiança e tenha controle das suas doses**
- Subtítulo: "Contagem regressiva, lembretes, relatórios e respostas para suas dúvidas sobre o tratamento."
- Cartão com o nome do remédio e a etiqueta "Faltam {n} dias" ("É hoje"; diária: "Dose diária"). Anel com "{n}d" ou "Hoje" e "até a dose". Usa o dia escolhido na tela 6; sem dia, mostra 3.
- 3 pontos:
  1. **Lembretes inteligentes**: "Avisos antes de cada aplicação para você nunca esquecer."
  2. **Nível de medicação**: "Veja como sua dose evolui ao longo do tempo."
  3. **Tire dúvidas sobre o tratamento**: "Pergunte qualquer coisa sobre doses e aplicações, a qualquer hora."

**"Visualizar meu progresso":**
- Título: **Visualize seu progresso**
- Subtítulo: "Veja a evolução do seu peso e acompanhe sua transformação em fotos."
- Cartão "Peso" com gráfico de 120 a 80 kg nas últimas 6 semanas.
- Cartão "Progresso em fotos" com 2 fotos: "Início" e "3 meses depois".
- Nota: "Imagens ilustrativas."

**"Efeitos colaterais e sintomas":**
- Título: **Acompanhe seus sintomas**
- Subtítulo: "Registre a intensidade de cada efeito colateral e veja como ele evolui semana a semana."
- Cartão "Efeitos colaterais", "média 4,7/10", barras "Náusea 4/10", "Dor de cabeça 7/10", "Tontura 3/10".
- 3 pontos:
  1. **Intensidade de 0 a 10**: "Avalie cada sintoma e acompanhe a evolução."
  2. **Sugestões para cada sintoma**: "Receba dicas e tire dúvidas sobre efeitos colaterais, a qualquer hora."
  3. **Entenda padrões e compartilhe com o médico**: "Veja a evolução de cada sintoma e gere relatórios completos para a consulta."

**Tela 11, "A gente entende" (resposta para cada forma de acompanhar):**

| Resposta | Texto do cartão |
|---|---|
| Só na memória | "É assim que muita gente começa, e é aí que as doses se perdem. O monjamy avisa no dia e na hora da aplicação." |
| Anoto no papel | "Anotar já mostra cuidado. No app, cada registro vira gráfico e relatório para o médico, sem você somar nada." |
| Planilha ou agenda | "Você já é uma pessoa organizada. O monjamy faz as contas da planilha sozinho: proteína, peso, doses e IMC." |
| Uso outro aplicativo | "A diferença é que o monjamy foi feito para quem usa canetinha: doses, estoque da caneta, sintomas e nível do remédio." |
| Não acompanho | "Tudo bem. Dá para começar só com o essencial: dose, peso e proteína. Leva menos de 1 minuto por dia." |

**Tela 25, "Desta vez vai ser diferente":**

| Resposta | Texto do cartão |
|---|---|
| Perco a motivação | "Ver o progresso ajuda: o gráfico do peso junto com as doses mostra o quanto você já avançou, mesmo nas semanas em que a balança para." |
| Esqueço de registrar | "Os lembretes de dose, água e refeições fazem o trabalho de lembrar por você." |
| Não vejo resultado e desisto | "Com GLP-1 o resultado aparece em semanas, não em dias. O app mostra a tendência do peso, não só o número de hoje." |
| A rotina atrapalha | "Registrar uma refeição leva segundos: é só tirar uma foto do prato." |
| É minha primeira vez | "Ótimo momento para começar com tudo organizado desde o primeiro dia." |

**Tela 27, "Preocupações válidas, e o que fazer" (um cartão por opção marcada):**

| Preocupação | Texto do cartão |
|---|---|
| Perder massa magra | "Proteína é a principal proteção dos músculos. Seu plano traz uma meta diária de proteína calculada pelo seu peso." |
| Recuperar o peso quando parar | "Manter proteína, atividade e acompanhamento ajuda a sustentar o resultado. O app continua com você depois da meta, e a redução da dose você combina com seu médico." |
| Efeitos colaterais | "Registre a intensidade de cada sintoma e veja como ele evolui. Se for forte ou persistente, o relatório ajuda na conversa com o médico." |
| Esquecer ou errar doses | "Lembretes no dia e na hora da aplicação, histórico de onde você aplicou e o estoque da caneta." |
| Gastar com o remédio sem resultado | "Constância na dose, na proteína e na rotina é o que faz o investimento no remédio render. O app cuida dessa parte." |

**Quem não usa caneta:** não há saída. A tela 2 só tem "já aplicando" ou "ainda não comecei". O quiz inteiro fala de caneta, dose e médico.

**Coisas no código que nenhuma tela usa:**
- lista de objetivos ("Perder peso", "Reduzir compulsão", "Controlar diabetes"...);
- forma de pagamento (cartão ou Pix) escolhida no quiz;
- data de início e peso inicial (perguntados nas telas 16 e 17, sem uso);
- motivo em 2ª pessoa.

**Eventos do Pixel (o mesmo Pixel do checkout):**
- `PageView` ao abrir;
- `InicioQuiz` ao responder a tela 2;
- `Lead` ao mandar o WhatsApp;
- `FimQuiz` ao chegar na oferta;
- `InitiateCheckout` ao clicar em pagar, com plano e valor.

Comentário no código: "Não enviar aqui dados de saúde (remédio, dose, peso)".

## 3. Contas das metas e projeção

| Meta | Conta (do código) | Onde aparece |
|---|---|---|
| Calorias | Mifflin-St Jeor: 10 × peso + 6,25 × altura − 5 × idade, + 5 (homem), − 161 (mulher), − 78 ("Outro"). Vezes o fator de atividade: 1,2 · 1,375 · 1,55 · 1,725 · 1,9. Menos o déficit: ritmo × 7.700 ÷ 7, com teto de 1.000 kcal. Piso de 1.200 (mulher) e 1.500 (homem). Arredonda de 50 em 50 | oferta, "Meta de calorias" |
| Déficit mostrado | gasto do dia arredondado de 10 em 10, menos a meta de calorias | oferta, "Déficit calórico" |
| Proteína | meta de peso × 1,4 g, teto de 160 g | calculada, **não mostrada** (cadeado) |
| Gordura | 28% das calorias ÷ 9 | calculada, não mostrada |
| Carboidrato | o resto ÷ 4, mínimo 50 g | calculado, não mostrado |
| Fibra | fixa: 25 g (mulher) ou 30 g (homem) | calculada, não mostrada |
| Água | peso × 35 ml, em litros com 1 casa | calculada, **nunca aparece** |
| Gordura corporal | Deurenberg: 1,2 × IMC + 0,23 × idade − 10,8 (homem) − 5,4, entre 8% e 55%. Na meta: supõe a massa magra igual e só a gordura caindo | oferta, "Agora" e "Objetivo" |
| Massa magra | 100 − gordura, desenhada em 5 barrinhas (cada barra = 10 pontos acima de 45%) | oferta |
| Semanas até a meta | (peso − meta) ÷ ritmo, arredondado para cima | tela 23 |
| Data da meta | hoje + semanas × 7, "{dia} de {mês abreviado}. de {ano}" | tela 23 |
| Peso no evento | peso − semanas até o evento × ritmo, sem passar da meta | tela 23 |
| Próxima aplicação | o dia da semana escolhido na tela 6, sempre às 09:00 | telas 9 e 31 |

**Exemplo** (mulher, 36 anos, 165 cm, 80 kg, meta 73 kg, 0,5 kg por semana, sedentária, hoje 02/12/2026):
- gasto do dia: cerca de 1.790 kcal;
- meta de calorias: **1.250 kcal/dia**; déficit mostrado: **540 kcal/dia**;
- gordura corporal: **± 38%** agora e **± 32%** no objetivo;
- **14 semanas**, meta em **10 de mar. de 2027**;
- por trás, sem mostrar: proteína 102 g, gordura 39 g, carboidrato 123 g, fibra 25 g, água 2,8 L.

A curva da tela 23 é desenhada mais íngreme no começo (perde mais rápido nas primeiras semanas), mas a data é linear.

## 4. Final do funil: oferta, pop-up, checkout e acesso

### Tela 32. oferta (página longa, sem barra e sem botão fixo; os botões ficam no meio do texto)

**Topo**
- Título: **"{Nome}, seu plano personalizado para emagrecer até {X} kg está pronto."**: nome, "emagrecer" e os kg em destaque. Sem perda: sem o "até X kg".
- Subtítulo: "Agora você só precisa ativar para começar."
- "Clique para escolher seu plano"

**Cartões de plano** (aparecem 2 vezes na página; anual vem selecionado):

| Plano | Selo | Riscado | Etiqueta | Preço grande | Abaixo |
|---|---|---|---|---|---|
| Plano Mensal | nenhum | R$ 49,99 | "Desconto de Black" | **R$ 29,99** | "por mês" |
| Plano Anual | "Melhor custo-benefício" | R$ 179,90 | "Desconto de Black" (e "R$ 99,00" em negrito) | **R$ 10,23** | "em 12x" |

- Botão: **Ativar meu plano agora**
- Caixa em destaque:
  - "PLANO ANUAL"
  - "R$ 10,23 por mês"
  - "Desconto de Black · em 12x no cartão ou R$ 99,00 à vista"

**"Antes e depois" com capivara**
- Colunas "Agora" e "Objetivo": capivara gordinha e capivara fitness, com faixa de academia.
- "Gordura corporal": "± 38%" e "± 32%".
- "Massa magra (% do corpo)": barrinhas.
- "Suas metas":
  - "Meta de calorias": "1.250 kcal/dia";
  - "Déficit calórico": "540 kcal/dia".
- Cartão "Meta de macros": Proteína, Carbo, Gordura e Fibra, **com cadeado**.
- Nota: "Estimativas a partir das suas respostas. O plano completo libera todos os valores."

**Mascote e segundo bloco**
- Foto do rosto da capivara mascote.
- Título: **"Ative o monjamy e acesse seu plano completo agora."**
- Texto: "{Nome}, criamos o plano perfeito para você, que é **mulher**, tem **36 anos** e usa **Mounjaro®**. Ative o monjamy e deixe ele cuidar da sua rotina."
- "Clique para escolher seu plano", os cartões de novo e **Ativar meu plano agora**.
- "⚡ Acesso imediato após o pagamento"
- Selos de pagamento: Pix · Visa · Mastercard · Elo · American Express · Hipercard

**Garantia**
- Selo "GARANTIA 7 DIAS".
- "Se nos primeiros 7 dias você sentir que o monjamy não é pra você, é só pedir e devolvemos 100% do seu dinheiro. Sem perguntas."

**O que recebe**
- Título: **"O que você recebe no seu plano para emagrecer"**
- Subtítulo: "Tudo que você precisa para chegar aos {meta} kg em um único lugar."
- 6 itens:
  - **Lembretes de dose no dia certo**: "Contagem regressiva, histórico e rodízio dos locais de aplicação da sua {remédio}."
  - **Registro de refeições pela foto**: "Calorias e macros do prato em segundos, com metas de proteína e água."
  - **monjamy IA 24 horas**: "Tire dúvidas sobre enjoo, alimentação e rotina a qualquer hora."
  - **Evolução completa**: "Peso, IMC, medidas e fotos de antes e depois em um só lugar."
  - **Controle dos efeitos colaterais**: "Registre sintomas e saiba o que fazer para amenizar."
  - **Estoque da caneta e suplementos**: "Saiba quantas aplicações faltam e não esqueça seus suplementos."

**FAQ**
- Título: **"Ainda tem dúvidas?"**. Subtítulo: "A gente separou as 6 perguntas mais frequentes." Cada pergunta abre e fecha.
  1. "Como o monjamy vai me ajudar a emagrecer?": "Ele organiza o que faz o tratamento render: dose no dia certo, meta de proteína e água, registro das refeições e dos sintomas. O emagrecimento vem do tratamento indicado pelo seu médico; o app ajuda você a ter constância."
  2. "Preciso baixar algum aplicativo?": "Depois do pagamento você recebe o acesso e o passo a passo para usar o monjamy no celular."
  3. "Como funciona o registro de refeições na prática?": "Tire uma foto do prato e o app estima calorias, proteína, carboidrato, gordura e fibra. Você confere as quantidades e salva. Também dá para escrever ou falar o que comeu."
  4. "O plano é realmente personalizado ou é genérico?": "É personalizado. Calorias, proteína e água são calculadas com seu peso, altura, idade, sexo, nível de atividade e ritmo escolhido, e os lembretes seguem a sua caneta e a sua dose."
  5. "E se eu não tiver tempo de registrar tudo?": "Registrar uma dose leva um toque e uma refeição leva segundos com a foto. Você pode começar só com dose e peso e ir acrescentando o resto."
  6. "Como acesso meu plano depois que ativar?": "Logo após a confirmação do pagamento você recebe o acesso no e-mail usado na compra. Se tiver qualquer dificuldade, fale com a gente em suporte.monjamy.com."

**Aviso final:** "⚠️ O monjamy é uma ferramenta de apoio ao tratamento e não substitui o acompanhamento de médicos, nutricionistas ou outros profissionais de saúde. Os resultados podem variar de pessoa para pessoa."

**Ao clicar em "Ativar meu plano agora":**
- dispara `InitiateCheckout` (mensal com valor 29,99; anual com 99,00);
- abre o checkout da Cakto do plano escolhido **numa aba nova**; o quiz fica aberto atrás;
- se o link não existisse, a página mostraria "O link de pagamento deste plano ainda não foi configurado."

### Pop-up de desconto (60 segundos na oferta, uma vez por sessão)

- Etiqueta: "Desconto de Black"
- Título: **"Você ganhou um desconto!"**
- Texto: "Aproveite agora esse desconto de Black no monjamy."
- Opções:
  - **Plano Anual**, "apenas R$ 10,23 por mês", ~~R$ 179,90~~ **R$ 99,00** (vem marcado);
  - **Plano Mensal**, "por mês", ~~R$ 49,99~~ **R$ 29,99**.
- Botões: **"Aproveitar desconto agora"** · "Agora não". Fecha também com Esc ou com clique fora.
- **É o mesmo preço e o mesmo link da página.** Só muda o nome do evento no Pixel ("monjamy anual desconto"). Não há contador nem prazo.

### Checkout da Cakto (texto lido sem preencher)

**Campos, na ordem:** "Nome completo" · "Email" · "Celular" (+55) · "CPF/CNPJ".

**"Forma de Pagamento":** "Cartão de Crédito" (vem marcado) · "PIX Automático" · "PIX".
- Cartão: "Número do cartão", "Nome no cartão", "Vencimento", "CVV" e a escolha de parcelas, que a Cakto chama de "Assinatura".

**Parcelas do anual (todas com juros):** 12x R$ 10,23 · 11x R$ 11,03 · 10x R$ 12,00 · 9x R$ 13,17 · 8x R$ 14,63 · 7x R$ 16,51 · 6x R$ 19,14 · 5x R$ 22,77 · 4x R$ 27,97 · 3x R$ 36,63 · 2x R$ 53,96 · 1x R$ 99,00, todas "/ ano". O mensal só tem "1x de R$ 29,00 / mês".

**"Resumo do pedido":**

| | Mensal | Anual |
|---|---|---|
| Produto | MonjaMy | MonjaMy |
| Linha | "Renovação mensal", R$ 29,00 / mês | "Renovação anual", R$ 99,00 / ano |
| Taxa de serviço | R$ 0,99 | R$ 0,99 |
| Total | **R$ 29,99** | **R$ 99,99** |
| Nome interno da oferta | "Mensal" | **"Oferta recuperação"** |

- Botão: **Pagar agora**. Depois: "Compra segura", "Ao prosseguir, você concorda com os Termos de uso, além dos Termos e Políticas da Cakto." e "Processado por Cakto".
- Descrição do produto: "Dose, peso, proteína, água e sintomas em um só app. Funciona com Mounjaro, Ozempic, Wegovy, tirzepatida (TG) e manipuladas."

**Configuração (dados da própria página):**
- assinatura sem fim (renova a cada 30 ou 365 dias);
- 0 dia grátis;
- 3 tentativas de cobrança, 1 dia entre elas;
- Pix vale 1 hora;
- sem cupom, sem order bump, sem upsell;
- pop-up de saída, chat de WhatsApp e avisos de "fulano comprou" existem na Cakto, mas estão **desligados**.

O Pixel da Cakto é o mesmo do quiz e manda a compra pela API: Pix conta quando pago; PicPay e Nubank, quando gerados.

O checkout não fala de garantia nem de cancelamento.

### Depois de pagar: como acessa o app

- **Não existe app nas lojas.** Busquei "monjamy" na App Store do Brasil: zero resultados. O app é um site instalável (PWA, feito em Expo) em **app.monjamy.com** (também em monjamy.com/app), com login pelo Supabase.
- O acesso chega no **e-mail usado na compra**. Pela home, quem deu o WhatsApp no quiz também recebe "a mensagem de boas-vindas com o link".

**Tela de entrada do app:**
- Título: **"Entre com o e-mail da sua compra"**
- Texto: "Use o mesmo e-mail que você usou para comprar o monjamy. Vamos enviar um código de acesso para ele."
- Campo "E-mail" ("seuemail@exemplo.com") e botão **Receber código**.
- Depois:
  - título "Digite o código";
  - texto: "Se {e-mail} tiver uma compra ativa, enviamos um código agora (confira também o spam). Não chegou em alguns minutos? Confira se é o mesmo e-mail da compra ou fale com o suporte.";
  - campo "Código" ("000000") e botão **Entrar**.
- O app consulta uma tabela de compras pelo e-mail: compra ativa entra, reembolso ou cancelamento bloqueia.

**Mensagens de erro do app:**
- "Não encontramos uma compra com este e-mail. Use exatamente o mesmo e-mail que você digitou na compra (confira se não há erro de digitação). Se pagou por Pix ou boleto, a liberação pode levar alguns minutos depois da aprovação. Ainda com dúvida? Fale com o suporte pelo WhatsApp."
- Tela **"Acesso encerrado"**: "A compra ligada a {e-mail} não está mais ativa (reembolso, cancelamento ou chargeback). Se isso for um engano, fale com o suporte." Botão "Entrar com outro e-mail".
- Outras: "Aguarde 1 minuto antes de pedir outro código.", "Código incorreto ou vencido. Confira o e-mail ou peça outro código."

**Instalar na tela inicial (o app ensina):**
- iPhone:
  - "Toque no botão Compartilhar (quadrado com a seta para cima) na barra do Safari, embaixo. No iOS 26, toque antes em "⋯"."
  - "Role a lista para baixo e toque em "Adicionar à Tela de Início"."
  - "Toque em "Adicionar". Pronto: o ícone do monjamy aparece na sua tela inicial."
  - "Abra o monjamy sempre pelo ícone e entre com o e-mail da compra. Assim você recebe os lembretes."
- Android: menu ⋮ do Chrome, "Instalar app" ou "Adicionar à tela inicial".

**Suporte dentro do app:** "Fale com o suporte", por WhatsApp.

**Telas do app (nomes dos arquivos):** doses, nutrição, refeição por foto, IA, comunidade, peso, medidas, fotos, sintomas, evacuação, suplementos, platô, sequência, estatísticas.

### Home (monjamy.com), o que puxa para o quiz

- Título: "Sua jornada com a canetinha começa aqui."
- Subtítulo: "Dose, peso, proteína, água e sintomas em um só app, com plano feito para o seu perfil. Funciona com Mounjaro, Ozempic, Wegovy, tirzepatida (TG) e manipuladas."
- Botão: **"Fazer meu plano grátis"**, com "Quiz de 3 minutos · sem cartão".
- Seções: "Manter o tratamento é mais difícil do que parece", "Do quiz ao acompanhamento em 3 passos", "O que você encontra dentro do app" (IA, receitas, refeição por foto, nutrição, comunidade, fotos, peso e medidas) e FAQ.
- No FAQ: "O quiz é grátis? Sim. Você responde o quiz e vê um resumo do seu plano. Para ativar e acessar o plano completo no app, você escolhe um plano."

## 5. Monjamy contra Monju

| Ponto | Monju | Monjamy |
|---|---|---|
| Tamanho do quiz | 23 telas (21 para quem não começou) | até 32 telas (25 no mínimo) |
| Abertura | direto na fase do tratamento | **pede o nome primeiro** e usa em 8 títulos |
| Remédios | 16, com doses em "2.5 mg" | 21 (5 marcas novas) mais "Ainda não decidi"; doses com vírgula |
| Dose personalizada | janela com campo | campo na própria tela; Retatrutida e Outro só têm essa opção |
| Frequência "Outro" | pergunta a cada quantos dias | não pergunta |
| Dia da aplicação | conta a partir da data de início | **pergunta o dia da semana** |
| Meia-vida do remédio | não tem | **tela "Você sabia?"**, explica a fome antes da dose |
| Dificuldade e tela explicativa | 4 opções e 4 telas | **mesmo texto, quase palavra por palavra** |
| Telas de empatia | não tem | 3 pares pergunta e resposta: como acompanha, o que faz desistir, preocupações (múltipla) |
| Motivo e data especial | não tem | motivo (6) e evento com data; a projeção diz onde a pessoa estará no casamento ou na viagem |
| Data de início e peso inicial | perguntados e usados ("já perdeu X kg") | perguntados e **não usados** |
| Contato no quiz | nenhum | **WhatsApp com aceite antes do preço**, com "Prefiro ver o plano só aqui na tela" |
| Metas mostradas | calorias, proteína, gordura, carbo, fibra, água, todas abertas | só calorias, déficit e gordura corporal; **macros com cadeado** e água escondida |
| Proteína | peso × 1,6 g, teto 160 | meta × 1,4 g, teto 160 |
| Antes e depois | não tem | capivara gordinha e fitness, com gordura corporal e massa magra |
| Paywall | âncora "Quanto você já investe no tratamento?" (R$ 100 a 3.500/mês contra R$ 12,49/mês), 4 benefícios, sem FAQ | âncora riscada de "Black", 6 itens, garantia com selo, **FAQ de 6 perguntas**, aviso de saúde |
| Preço mensal | R$ 59,90 | **R$ 29,99** (R$ 29 + R$ 0,99 de taxa) |
| Preço anual | R$ 149,90 (de R$ 309,90), ou 12x R$ 12,49 sem juros; existe um anual especial de R$ 99,90 | **R$ 99,99** (R$ 99 + taxa), de R$ 179,90; "R$ 10,23 por mês" é 12x **com juros** |
| Urgência | texto fixo "Condição especial por concluir sua avaliação" | **pop-up "Você ganhou um desconto!" depois de 60 s**, com o mesmo preço |
| Pagamento | página própria (Pagar.me): cartão, Pix, Pix parcelado da Pagaleve; Stripe fora do Brasil | **Cakto** em aba nova: cartão, Pix Automático, Pix |
| Pix renova? | não: "vale 12 meses e não gera cobrança automática" | assinatura com Pix Automático (renova) ou Pix |
| E-mail e CPF | só no pagamento | só no pagamento (WhatsApp já veio no quiz) |
| Garantia | 7 dias, na página de pagamento | 7 dias, na oferta e na home; **não aparece no checkout** |
| Extras | order bumps (Bíblia da Canetinha R$ 17,90, WhatsApp R$ 9,00) nos funis de parceiro | nenhum |
| Parceiros e indicação | VSL de parceiros com comissão, `?ref=` | nenhum |
| Depois de pagar | app nativo nas lojas; login Google; Pro liberado pela RevenueCat | **site instalável (PWA)**; entra com o e-mail da compra e um código de 6 dígitos |
| Plano grátis | não | não (a home vende "plano grátis", mas é só o quiz) |
| Confiança | empresa e termos visíveis | CNPJ não aparece, suporte fora do ar, termos com erro 404 |

**Resumo:** o Monjamy pegou o esqueleto e a copy do Monju e foi mais fundo em três frentes:
- **mais personalização emocional**: nome, motivo, data especial, empatia por resposta;
- **captura do WhatsApp antes do preço**, para recuperar quem não compra;
- **preço mais baixo com âncora e pop-up**.

Em troca, abriu mão de app de loja, de Pix sem renovação, de parcelado sem juros e de sinais de empresa.

## 6. O que levar para o Tribbo

Só ideias para a mesa de conversão testar. Nada aqui muda preço ou recurso sem o "pode" do Roberto.

1. **WhatsApp antes do preço, com saída visível.** É o que o Monjamy faz a mais e o que mais mexe no lucro: cada lead de WhatsApp é uma segunda chance de venda pela recuperação. O link "Prefiro ver o plano só aqui na tela" evita perder quem não quer dar o número.
   - Impacto esperado: mais vendas recuperadas sobre o mesmo gasto em anúncio.
   - Risco: um pouco de saída na tela. Medir no PostHog.
2. **Data especial na projeção.** "Até a viagem, você estará perto de X kg" é barato de fazer e vale para treino e dieta, sem caneta.
3. **Tela de resposta depois de cada dor** ("A gente entende", "Desta vez vai ser diferente"). Liga a resposta a um recurso do app.
   - Combina com a regra do nosso mecanismo do problema e da solução.
4. **Macros com cadeado na oferta.** Mostrar calorias e esconder o resto cria curiosidade para pagar. Testar contra mostrar tudo.
5. **Riscos do jeito deles, em uma linha cada (quem decide é o Roberto):**
   - Pop-up de "desconto" com o mesmo preço: o "de" riscado só é legítimo se o preço já foi praticado. Sem isso, é oferta enganosa pelo Código de Defesa do Consumidor. A versão segura é um pop-up com desconto de verdade, ou um preço "de" que já foi cobrado.
   - "12x" sem dizer que tem juros: gera reclamação e pedido de reembolso depois.
   - Sem CNPJ e sem termos: derruba a confiança na hora de pagar, e o Meta pode cobrar isso na revisão da página.
