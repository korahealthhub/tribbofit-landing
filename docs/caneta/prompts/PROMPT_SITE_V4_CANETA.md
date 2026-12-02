# Prompt para o Claude Code do site: construir o V4 (ramo da caneta) sem subir nada (01/12/2026)

Copie a partir da linha abaixo e cole no Claude Code que trabalha no site, na mesma conversa da proposta.

---

Li a sua proposta e ela está aprovada, com os ajustes abaixo. Pode começar a construir, **mas nada vai para produção**. Este quiz só entra no ar quando o app estiver com o controle da caneta pronto e aprovado nas lojas, o que deve levar semanas.

**Como construir**
- Construa como uma **versão nova, o V4**: o v3 de hoje mais o ramo da caneta, em branch própria. Se o controle ganhar a leitura de 02/12, me avise o que muda.
- Não mexa na flag `quiz_v3` nem no teste de amanhã. Não publique a função `web-lead` em produção. Não faça deploy no site. Para testar, use o ambiente local ou de preview, com o V4 aberto só por um parâmetro de teste na URL.
- Mantenha o robô de teste passando nos 48 percursos de hoje e acrescente os percursos do ramo.
- Construa as telas que dependem do app (lembrete da aplicação, efeitos colaterais) e deixe-as desligadas por uma chave, para ligarmos quando o app tiver a função.

**Decisões**
1. **Lista de remédios: só o que tem registro na ANVISA**, conferido no Bulário Eletrônico antes de fechar, mais "Manipulado" e "Outro". Saem Retatrutida, TG e LipoLass. Confira também se Zepbound é vendido no Brasil; se não for, sai. Mantenha a tabela de doses de cada um. Para "Manipulado" e "Outro": "Dose personalizada" e "Ainda não sei".
2. **Entrada pelo anúncio de caneta:** faça como você propôs, com "caneta" no `utm_campaign` ou `publico=caneta` na URL, e o ramo abrindo no começo. Deixe isso numa chave, ligada por padrão, para eu poder testar também a versão em que a caneta só aparece na tela de medicamentos.
3. **PostHog:** aprovado só o `ramo` (sem_caneta, caneta_quiz, caneta_anuncio) e os `step_name` das telas novas. Momento, remédio, dose e pesos ficam só no lead. **Nenhuma informação de caneta vai para o pixel nem para a API de conversões do Meta**: confira e me mostre onde isso está garantido no código.
4. **Explicativas da dificuldade:** entram no V4 no lugar do espelho 4B, como você propôs. Para quem não usa caneta, o V4 só difere do v3 nessa tela, e assim a leitura fica limpa.
5. **Comparativo (43R):** troque o título por "A caneta ajuda a perder peso. O plano ajuda a manter o músculo enquanto você emagrece." Não prometa "perder gordura, não músculo".
6. **Fontes médicas:** abra e confira cada link antes de pôr na tela. Na revisão sobre treino de força e proteína, escolha uma fonte e me mostre qual.
7. **Código de indicação:** construa o `?ref=` e o campo discreto no preço. A parte de como a Cakto aplica o cupom da afiliada eu confiro no painel.
8. **Âncora de preço:** construa o texto sem número, numa chave desligada, para o teste futuro.

**O que eu quero de volta**
- O link do preview do V4 e a lista de percursos testados.
- Prints de cada tela nova, para a banca criticar o funil antes de qualquer subida.
- O que você faria diferente depois de construir: telas que ficaram melhor juntas do que separadas, e a ordem.
- A lista de campos novos do lead (`glp1*`, `medicationCategories`, `entryPath`, `refCode`), para o Claude do app ler e pré-preencher o controle da caneta.
