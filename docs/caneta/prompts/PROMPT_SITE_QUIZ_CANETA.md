# Prompt para o Claude Code do site: encaixar o controle da caneta no nosso quiz (01/12/2026, versão 2)

Versão 2: mais aberta, a pedido do Roberto. Em vez de ditar a ordem das telas, entrega a arquitetura do Monju e pede a proposta dele, com opções e recomendação.

Copie a partir da linha abaixo e cole no Claude Code que trabalha no site.

---

Preciso de uma ANÁLISE e de uma PROPOSTA, não de código. Não altere nada no site nem no quiz até eu aprovar.

**Contexto.** O Tribbo vai atender também quem usa caneta para emagrecer (Mounjaro, Ozempic, Wegovy e parecidas). O app Monju cresce rápido nesse nicho, mas não tem treino; o Tribbo vai ser treino + comida + controle da caneta no mesmo app. Mapeamos o quiz web do Monju tela por tela, com o texto exato, as regras de pulo e as variações. Leia inteiro:
`/Users/robertorosa/Documents/Projetos/app-kora/tribbofit-landing/docs/caneta/pesquisa/2026-12-01_quiz-monju.md`

**A arquitetura do Monju, em resumo (o detalhe está no arquivo):**
- Ele é só de caneta, então começa pela caneta: momento do tratamento (já aplico / ainda não comecei), qual remédio, dose, frequência.
- Depois, a maior dificuldade, e logo em seguida **uma tela explicativa que muda conforme a resposta**: mostra como o app resolve aquela dor (título, imagem do app e 3 pontos). Não abre um bloco de perguntas sobre aquela dor; mostra a solução e segue.
- Depois, os dados de corpo, as metas, a projeção, o resumo do plano e o paywall.
- As variações são poucas e simples: "ainda não comecei" pula 2 telas e muda o tempo verbal; o nome do remédio aparece nas telas finais; homem só muda o valor inicial da altura e a conta das calorias.

**Como o nosso é diferente.** O nosso quiz não é só de caneta. Hoje a maior dificuldade aparece cedo e os medicamentos e suplementos aparecem no fim, na parte de nutrição. O v3 já é adaptativo pelo objetivo e pela dificuldade. E nós temos o treino, que o Monju não tem.

**Quero a sua proposta para encaixar a arquitetura do Monju no nosso quiz.** Obrigatório:
1. Quem não usa caneta não pode ter o funil piorado: nenhuma tela a mais para essa pessoa, ou no máximo uma, se você justificar.
2. Perguntas de caneta para quem usa, iguais às do Monju:
   - momento do tratamento (já aplico / ainda não comecei);
   - qual remédio, com **a lista inteira do Monju, rolando para baixo**: Mounjaro, Ozempic, Zepbound, Retatrutida, Wegovy, TG (Tirzepatida Genérica), Rybelsus, LipoLass, Trulicity, Saxenda, Victoza, Olire, Semaglutida Composta, Tirzepatida Composta, Liraglutida Composta e Outro;
   - dose atual ou pretendida, com **as doses de cada remédio** (tabela no relatório), mais "Dose personalizada" e "Ainda não sei". Só registro, sem sugerir;
   - frequência ("para lembrarmos você no dia certo"), já marcada pelo remédio escolhido;
   - quando começou e o peso daquela época (só para quem já aplica).
   No futuro para quem ainda não começou, como o Monju faz.
3. Na nossa tela de medicamentos, a 1ª escolha é a categoria: medicamento, suplemento ou caneta para emagrecer. Quem marca caneta abre o ramo do item 2, com a lista inteira dos remédios.
4. Tela explicativa depois da maior dificuldade, para todo mundo: a resposta mostra o que o app faz e o quiz segue. Incluir uma opção de **treino** ("não sei o que treinar", "não sei se estou fazendo certo", "não consigo manter"), que é o nosso diferencial. Efeitos colaterais e aplicação só para quem usa caneta.
5. Final de quem usa caneta: projeção "Só a caneta" contra "Caneta + treino + comida" (sem os "33%" e "3×" do Monju, que não têm fonte, e com "Resultados variam"); resumo "Seu plano para usar junto com a caneta está pronto"; no paywall, "Emagreça sem perder músculo"; e um bloco de fontes médicas reais.
6. Campo de código de indicação, oculto ou discreto, para o cupom das afiliadas (o Monju também aceita `?ref=CODIGO` no link).

**Perguntas em aberto: me traga opções e a sua recomendação para cada uma.**
- **Onde entra a pergunta da caneta para o tráfego comum?** Na tela de medicamentos, no fim, como hoje? Ou numa tela curta mais cedo? Pese conversão contra telas a mais.
- **Quem vem de anúncio de caneta deve entrar direto nas perguntas da caneta?** Minha dúvida: ainda testamos muitos anúncios e não quero criar um link novo para cada um. Proponha o jeito mais simples. Por exemplo, um único parâmetro na campanha de caneta, que todo anúncio duplicado herda (`utm_campaign` com "caneta", ou o nome da campanha pelo parâmetro dinâmico do Meta). Diga como os UTMs estão montados hoje e o que precisaria mudar.
- **Como juntar a nossa maior dificuldade com a do Monju** numa pergunta só, sem repetir, no v3 e no controle.
- **Se a tela explicativa substitui alguma pergunta que temos hoje** (por exemplo: quem diz que a dor é alimentação vê a solução e não precisa responder tudo de nutrição agora).
- **A âncora de preço** "uma fração do que você já gasta com o tratamento": vale testar?

**Regras.**
- Nunca sugerir dose, calcular seringa, estimar "nível do remédio no corpo" nem mandar usar, parar ou trocar o remédio.
- Sem depoimento com quilos em prazo. Sem plano grátis.
- O nome do remédio pode aparecer na lista dentro do quiz; no anúncio, não.
- **O teste A/B do v3 contra o controle está no ar** (flag `quiz_v3` no PostHog, leitura com o dia 02/12 inteiro). Nada desta proposta mexe nele antes da leitura. Diga em qual versão o ramo entra e como não contaminar o teste.

**Entregue um documento com:**
a) O mapa do nosso funil hoje, tela a tela, nas duas versões (v3 e controle), com o que cada resposta muda.
b) A árvore nova, com a ordem e o porquê de cada escolha, e a contagem de telas de cada caminho: tráfego comum sem caneta, tráfego comum com caneta, e anúncio de caneta.
c) O texto exato de cada tela nova ou alterada, com as opções e a tela explicativa de cada dificuldade (o treino incluído).
d) Medição: eventos no PostHog e campos em `web_leads.answers` (usa caneta, qual, momento, frequência, dificuldade), para lermos a conversão do ramo separada.
e) O que fica igual, o esforço de cada parte e os riscos.
f) O que você copiaria do Monju que eu não pedi, e o que não copiaria.
