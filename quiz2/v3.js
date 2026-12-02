/*
 * Quiz v3, fase 1 (29/11/2026): tudo o que so o v3 usa. So baixa para quem cai no v3 (flag quiz_v3 do PostHog,
 * ?quiz_v3=1 ou a versao guardada no aparelho), junto com v3.css: o quiz atual continua baixando o mesmo que antes.
 * O app.js carrega este arquivo (carregaV3) e, quando ele chega, troca a ordem das telas (TF.passosV3), a barra
 * (TF.blocosV3) e registra as telas novas (TF.telasV3), que usam os ajudantes do app.js (ui).
 */
window.TF = window.TF || {};
(function () {
  // ==== Quiz v3, fase 1 (29/11/2026): so com a flag quiz_v3 do PostHog (ou ?quiz_v3=1). Sem ela, nada daqui e usado. ====
  // Ordem, textos e variacoes aprovados por Roberto Rosa em 29/11/2026. Nenhum valor de resposta que o app usa muda:
  // muda o texto, a ordem e as telas entre as perguntas. Unico campo novo: mainDifficulty (so medicao no lead).
  // Saem do v3 (sem valor padrao no lead): onde come, tempo de cozinhar, cozinha e para quantas pessoas cozinha; e as telas
  // tribu_oi, yo_yo (o grafico foi para o espelho_tentativa), score (foi para a previsao), reviews e before_after (foram
  // para a prova_social), pausa_exercicios, did_you_know_food e how_it_works (virou a rota).
  TF.V3 = {
    // Barra em 5 blocos. Quem marcou "Manter a alimentacao" ve a alimentacao antes do treino (TF.blocosV3).
    blocos: { objetivo: 'Seu objetivo', corpo: 'Seu corpo', treino: 'Seu treino', alimentacao: 'Sua alimentação', plano: 'Seu plano' },
    dificuldade: {
      title: 'Hoje, o que é mais difícil pra você?',
      options: [
        { value: 'training', label: 'Treinar', icon: 'barbell-outline' },
        { value: 'food', label: 'Manter a alimentação', icon: 'restaurant-outline' },
        { value: 'both', label: 'Os dois', icon: 'layers-outline' },
        { value: 'consistency', label: 'Não desistir no meio', icon: 'refresh-outline' },
      ],
      espelho: {
        // [titulo no balao do Tribu (ate 2 linhas a 360 px), texto menor logo abaixo do balao] (29/11/2026)
        training: ['Chega de adivinhar na academia', 'Sua ficha vem pronta, com cada exercício e a carga da última vez.'],
        food: ['Chega de pensar no que comer', 'Seu cardápio vem pronto, com o que você gosta, e pra registrar é só tirar foto.'],
        both: ['Treino e alimentação juntos', 'Um ajustando o outro, no mesmo app.'],
        consistency: ['Saiu da rota? Tudo bem.', 'Você não perde o que já fez. Abre o app e segue dali.'],
      },
      // Linha do resumo do plano (48): "Onde vamos focar: ..."
      foco: { training: 'seu treino', food: 'sua alimentação', both: 'treino e alimentação juntos', consistency: 'não desistir no meio' },
      focoTxt: 'Onde vamos focar:',
    },
    obstaculo: {
      title: 'O que mais te atrapalha hoje?',
      espelho: {
        time: ['O dia te engole?', 'Seu treino cabe no seu tempo, e o cardápio já vem pronto.'],
        forget: ['Você não precisa lembrar de tudo', 'O app te chama na hora certa.'],
        dont_know: ['Você vai saber o que fazer', 'O que treinar e o que comer, todo dia, já definido.'],
        // Afirmacao de comportamento com fonte na tela (automonitoramento e retorno ajudam a manter a rotina).
        motivation: ['Motivação vem do resultado', 'Ver o resultado aparecendo e ter retorno todo dia é o que mais ajuda.', 'Fonte: Burke e colegas, 2011 (revisão sobre automonitoramento, Journal of the American Dietetic Association).'],
        // 30/11/2026: replicas proprias para "Ja desisti antes" (antes repetia a de "Nao desistir no meio") e "Gastar muito".
        quit_before: ['Dessa vez, um plano feito pra você', 'Treino e cardápio no seu ritmo. Se sair da rota, é só voltar no dia seguinte.'],
        money: ['Sem gastar com o que não precisa', 'Comida do dia a dia, suplemento não é obrigatório, e no plano anual sai por centavos por dia.'],
      },
    },
    // Ja tentou antes: os mesmos valores de hoje (first, once_twice, many), so os textos mudam.
    tentativa: {
      labels: { first: 'Nunca tentei de verdade', once_twice: 'Já tentei 1 ou 2 vezes', many: 'Já tentei várias vezes' },
      tentou: ['Não é culpa sua', 'Você tava tentando sem uma rota: sem um plano claro e sem saber se tava avançando.'],
      nunca: 'Começar com um plano certo já te coloca na frente.',
      // O grafico do efeito sanfona (tela 11A do quiz atual) so para many com objetivo de perder peso.
    },
    nome: 'Como podemos te chamar no seu plano?',
    // Prova social: notas reais das lojas (store_stats do Supabase em 29/11/2026: App Store 4,87 com 78 avaliacoes; Google
    // Play 5,00 com 32). Conferir de novo no dia do push; se alguma ficar abaixo de 4,9, mostrar cada loja com a sua nota.
    prova: {
      titulo: 'Resultados e avaliações',
      // Igual ao rodape da tela 1 nova (TF.TELA1B.selo): App Store 4,87 e Google Play 5,00 (store_stats, 29/11/2026), as duas a partir de 4,9.
      nota: '4,9', notaTxt: 'App Store e Google Play', notaAlt: 'Nota 4,9 de 5 na App Store e no Google Play',
      // 6.298 contas no Supabase em 29/11/2026.
      title: 'Mais de 6 mil pessoas já começaram com o Tribbo Fit', // 01/12/2026 (o mesmo texto da tela de avaliacoes do control)
      button: 'Quero começar também',
    },
    pausaMedidas: 'Anotado, {nome}. Agora suas medidas, sem julgamento.',
    // 30/11/2026: subtitulo da regua do peso (no lugar da pausa das medidas) e a regua abrindo no peso tipico.
    pesoSub: 'Sem julgamento: é só o ponto de partida. Não tem problema em estimar.',
    // Nivel e tempo de treino na mesma tela (os dois valores gravados como antes).
    nivelTempo: { title: 'Qual é o seu nível de treino?', experiencia: 'Há quanto tempo você treina?' },
    duracaoCurta: 'Para começar, recomendamos 30 min. Dá pra aumentar depois.',
    // Previsao sem meta de peso (definir, saude, gestacao/amamentacao): um resumo sem prazo no lugar do grafico.
    semPrazo: { definir: 'Você vai acompanhar sua carga, suas medidas e sua rotina toda semana.', outros: 'Você vai acompanhar seu treino, sua alimentação e sua rotina toda semana.' },
    // "Definir o corpo": nunca "manter" (calorias e resumo).
    definir: { metaCal: 'Para definir o corpo', explica: 'Para definir, você come na medida do seu gasto e o treino faz o trabalho.', resumo: 'Definir o corpo com mais disposição' },
    // Preco (cartoes com o total grande e o valor por dia pequeno embaixo; renovacao com o valor).
    // 01/12/2026: dor e condicoes de saude numa tela so; agua com a meta e a dica.
    saude: { title: 'Tem dor, lesão ou condição de saúde?', subtitle: 'Pode marcar mais de uma.', nenhuma: 'Nenhuma', dor: 'Sinto dor ou tenho lesão', condOpcao: 'Tenho alguma condição de saúde', qual: 'Qual?', condicoes: 'Alguma dessas situações se aplica a você hoje?' },
    agua: { meta: 'Sua meta: {l} L por dia', dica: 'Comece com o que você já bebe e aumente aos poucos até lá.' },
    // Parcela do anual de R$ 129,90 (checkout 3apmxus): 12x de R$ 13,32.
    preco: { parcelasNovo: 'ou 12x de R$ 13,32 no cartão (total R$ 159,84)', equivale: 'equivale a {valor} por dia', parcelas: 'ou em até 12x no cartão', porAno: 'por ano', porMes: 'por mês', porTri: 'a cada 3 meses',
      renova: { anual: 'Renova por {valor} por ano. Cancele quando quiser.', mensal: 'Renova por {valor} por mês. Cancele quando quiser.', trimestral: 'Renova por {valor} a cada 3 meses. Cancele quando quiser.' },
      codigo: 'Depois do pagamento, o código para entrar no app chega no seu e-mail e no WhatsApp.' },
    // Persuasao no preco e no "Tudo pronto" (01/12/2026, resultados/PERSUASAO.md). Sem escassez, sem resultado com prazo
    // (a data e sempre "Previsao"), sem prova inventada: so o plano da pessoa, o que ela faz no app e os casos autorizados.
    fim: {
      plano: '{nome}: treino de {min} min, {dias}x por semana {local}, e {comida}.', planoPrefixo: 'Seu plano', local: { academia: 'na academia', casa: 'em casa' },
      cardapio: 'cardápio com {itens}', semCardapio: 'a meta de cada refeição',
      previsao: 'Previsão: {kg} kg em {mes}, no ritmo que você escolheu.',
      porqueTitulo: 'Por que desta vez é diferente',
      // "Personalizado pra voce" (01/12/2026): a data como previsao, nunca como prazo.
      metaPrevisao: 'Seu plano tem meta e previsão: {kg} kg em {mes}, seguindo o plano no ritmo que você escolheu.',
      // Pela dificuldade da tela 4A (main_difficulty). {voce}: "Carla, você" ou "Você".
      porque: {
        consistency: '{voce} contou que o difícil é não desistir no meio. Por isso seu plano não exige perfeição: saiu da rota, abre o app e segue dali. Você não perde o que já fez, e o app te lembra todo dia.',
        training: '{voce} contou que o difícil é treinar. Seu treino já vem pronto, com cada exercício demonstrado e a carga da última vez. É só abrir e seguir.',
        food: '{voce} contou que o difícil é a alimentação. Seu cardápio já vem pronto, com {comida} do dia a dia, e se não gostar de algo, troca mantendo as calorias.',
        both: '{voce} contou que o difícil é treino e alimentação juntos. No seu plano um ajusta o outro, no mesmo app, com lembretes na hora certa.',
      },
      comidaBarata: 'comida barata', comidaComum: 'comida',
      casoTitulo: '{nome} começou assim.', casoNota: 'Com autorização. Resultados individuais variam.',
      // So o que a pessoa vai fazer no app (treino do dia com a demonstracao, cardapio, registro, lembretes e check-in).
      seteTitulo: 'Seus primeiros 7 dias',
      seteCodigo: 'Depois do pagamento, o código chega no seu e-mail e no WhatsApp, e seu plano já está no app.',
      seteDia1: 'Dia 1: você abre o Treino A, com a demonstração de cada exercício.', seteDia1Proprio: 'Dia 1: você monta ou importa o seu treino no app.',
      seteSemana: 'Na semana: {dias} treinos de {min} min {local} e {comida}.', seteComida: 'o seu cardápio, refeição por refeição', seteMetas: 'a meta de cada refeição',
      seteTodoDia: 'Todo dia: um check-in rápido, o registro das refeições e os lembretes na hora certa.',
      garantia: '7 dias de garantia: se não gostar, devolvemos seu dinheiro.', pagamento: 'Pix ou cartão · Pagamento seguro',
      whatsapp: 'Dúvida? Fale comigo no WhatsApp, Roberto, fundador',
      zap: 'Fale com o fundador', seloGarantia: 'Garantia de 7 dias', seloCompra: 'Compra segura',
    },
    // "Nunca mais" do preco para quem treina em casa ou sem equipamento.
    nuncaCasa: 'Abrir o treino sem saber o que fazer',
    sono: { title: 'E o seu sono, como anda?', subtitle: 'Dormir bem é parte do resultado.', fonte: 'Fonte: Lamon e colegas, 2021 (uma noite sem dormir reduziu a construção de músculo).' },
    pausaNivel: { beginner: 'Seu treino começa no seu nível e sobe com você.', outros: 'Ótimo, já sabemos por onde começar.' },
    // No lugar do "voce sabia" do treino, depois de "Dias".
    espelhoTreino: {
      lose_weight: ['Emagrecer sem treinar leva músculo junto', 'Seu plano junta treino e alimentação pra você perder gordura, não músculo.'],
      outros: ['Sem anotar a carga, você não sabe se evolui', 'O app anota por você e avisa a hora de subir.'],
      // Fontes na mesma tela (29/11/2026): as do "voce sabia" do treino do quiz atual (por objetivo) e as da tela "Comer
      // pouco demais faz voce perder musculo" (did_you_know_food), que sai do v3.
      fontes: {
        lose_weight: 'Fontes: Westcott, 2012; Volpi e colegas, 2004; Morton e colegas, 2018; Lamon e colegas, 2021; ACSM, 2026.',
        gain_muscle: 'Fontes: Schoenfeld e colegas, 2016; Volpi e colegas, 2004; Morton e colegas, 2018; Lamon e colegas, 2021; ACSM, 2026.',
        maintain_weight: 'Fontes: Organização Mundial da Saúde, 2020; Volpi e colegas, 2004; Morton e colegas, 2018; Lamon e colegas, 2021; ACSM, 2026.',
        improve_health: 'Fontes: Organização Mundial da Saúde, 2020; Volpi e colegas, 2004; Morton e colegas, 2018; Lamon e colegas, 2021; ACSM, 2026.',
      },
    },
    // Montando o plano (30/11/2026): um celular com telas reais do app (quiz2/assets/app/, copias leves de /plano/ e /guia/),
    // uma por etapa da barra; no fim, a tela de treino do app e a frase de que o plano vai para o app.
    montando: {
      // Titulo acima do celular (30/11/2026); sem nome, "Seu plano esta sendo montado no app".
      titulo: '{nome}, seu plano está sendo montado no app', tituloSemNome: 'Seu plano está sendo montado no app',
      sub: 'É aqui que você vai treinar e ver o que comer todo dia.',
      treino: 'Montando seu treino...', treinoProprio: 'Preparando seu treino no app...', adapta: 'Adaptando ao cuidado com {x}...',
      cardapio: 'Montando seu cardápio...', metas: 'Calculando suas metas de alimentação...',
      data: 'Calculando sua data prevista...', dia: 'Organizando o seu dia...',
      pronto: 'Seu plano vai direto pro app no seu celular',
      imgs: { treinoHomem: 'assets/app/treino_homem.webp', treino: 'assets/app/treino.webp', cardapio: 'assets/app/cardapio.webp', nutricao: 'assets/app/nutricao.webp', progresso: 'assets/app/progresso.webp', inicio: 'assets/app/inicio.webp' },
    },
    // Titulo da tela de preco, pelo objetivo ("{nome}, s..." vira "S..." sem nome).
    tituloPreco: {
      lose_weight: '{nome}, seu plano pra emagrecer está pronto no app',
      gain_muscle: '{nome}, seu plano pra ganhar massa está pronto no app',
      maintain_weight: '{nome}, seu plano pra definir o corpo está pronto no app',
      improve_health: '{nome}, seu plano pra cuidar da saúde está pronto no app',
    },
    // Emoji por opcao em cada tela do v3 (30/11/2026), pelo rotulo, sem repetir na mesma tela (o app.js usa em optionCard).
    // Sem emoji: lesao (pain), doencas (health, so o "Nenhuma"), partes do corpo (focus), numeros (meals, days, duration),
    // fotos (meta_shape) e GIFs dos exercicios (bodyweight, so o "Nenhum ainda"). Toda opcao "Nenhuma/Nenhum/Nao": 🚫.
    emojisTela: {
      // Nivel e tempo de treino na mesma tela (30/11/2026): emojis diferentes nas duas perguntas.
      level: { 'Iniciante': '🌱', 'Intermediário': '💪', 'Avançado': '🏆', 'Nunca treinei': '🐣', 'Menos de 6 meses': '🌿', 'De 6 meses a 2 anos': '📈', 'Mais de 2 anos': '🔥' },
      experience: { 'Nunca treinei': '🌱', 'Menos de 6 meses': '🌿', 'De 6 meses a 2 anos': '💪', 'Mais de 2 anos': '🏆' },
      equipment: { 'Academia completa': '🏋️', 'Academia pequena ou de condomínio': '🏢', 'Em casa, com halteres ou elásticos': '🏠', 'Sem equipamento, só com o peso do corpo': '🤸' },
      bodyweight: { 'Nenhum ainda': '🚫' },
      activity: { 'Pouco': '🛋️', 'Um pouco': '🚶', 'Bastante': '🏃', 'Muito': '⚡' },
      pace: { 'Tranquilo': '🐢', 'Moderado': '🚶', 'Acelerado': '🏃', 'Escolher minha data': '📅' },
      cardio: { 'Não faço': '🚫', 'Às vezes': '🚶', 'Regularmente': '🏃' },
      health: { 'Nenhuma': '🚫' },
      pain: { 'Nenhuma': '🚫' },
      plan_setup: { 'Monte para mim': '✨', 'Quero montar do meu jeito': '✍️', 'Já tenho o treino do meu personal': '📄' },
      diet: { 'Como de tudo': '🍽️', 'Vegetariana': '🥗', 'Vegana': '🌿', 'Pescetariana': '🐟' },
      allergies: { 'Não tenho alergia': '🚫', 'Lactose': '🥛', 'Glúten': '🌾', 'Ovo': '🥚', 'Frutos do mar': '🦐', 'Amendoim e castanhas': '🥜' },
      dislikes: { 'Como de tudo': '🍽️', 'Peixe': '🐟', 'Carne de porco': '🥓', 'Fígado e miúdos': '🍖', 'Quiabo': '🥒', 'Jiló': '🫑', 'Berinjela': '🍆', 'Coentro': '🌿', 'Beterraba': '🍠', 'Outro': '✏️' },
      budget: { 'Econômico': '🪙', 'Moderado': '💵', 'Sem restrição': '💎' },
      nutritionist: { 'Monte meu cardápio para mim': '🍽️', 'Eu mesmo monto': '✍️', 'Tenho o plano do meu nutricionista': '📄' },
      supplements: { 'Não': '🚫', 'Sim, suplementos': '🥤', 'Sim, medicamentos': '💊', 'Os dois': '➕' },
      energy: { 'Sim': '✅', 'Mais ou menos': '🤷', 'Não faço ideia': '❓' },
    },
    // Emojis nos cartoes (29/11/2026), so no v3, no lugar do icone de linha.
    emojis: {
      dificuldade: { training: '🏋️', food: '🥗', both: '⚖️', consistency: '🎯' },
      obstaculo: { time: '⏰', motivation: '🔋', dont_know: '🤔', quit_before: '🔁', money: '💸', forget: '📅' },
      motivacao: { energy: '⚡', body_confidence: '🪞', health: '❤️', clothes: '👕', self_confidence: '😎', special_occasion: '🎉' },
      tentativa: { first: '🌱', once_twice: '🔄', many: '🎢' },
    },
    // Meta de shape (29/11/2026): so nos eventos (meta_shape), nunca no lead nem no perfil. corpo: como entra em "Rumo ao
    // seu corpo ..." na tela da diferenca (no masculino, concordando com "corpo").
    shape: {
      title: 'Qual é a sua meta de shape?',
      f: [
        { value: 'mulher_magra', label: 'Mais magra', desc: 'Barriga lisa e roupa servindo', corpo: 'mais magro' },
        { value: 'mulher_definida', label: 'Definida', desc: 'Corpo firme, sem flacidez', corpo: 'definido' },
        { value: 'mulher_curvas', label: 'Com curvas', desc: 'Cintura fina e bumbum durinho', corpo: 'com curvas' },
        { value: 'mulher_forte', label: 'Forte', desc: 'Músculo aparecendo no corpo todo', corpo: 'forte' },
      ],
      m: [
        { value: 'homem_seco', label: 'Seco', desc: 'Magro com barriga reta', corpo: 'seco' },
        { value: 'homem_definido', label: 'Definido', desc: 'Músculo desenhado e cintura fina', corpo: 'definido' },
        { value: 'homem_forte', label: 'Forte', desc: 'Preencher a camisa e braço cheio', corpo: 'forte' },
        { value: 'homem_grande', label: 'Grande', desc: 'Mais massa no corpo todo', corpo: 'grande' },
      ],
    },
    // Entre o resumo do plano e o preco (29/11/2026). Sem prazo e sem quilos.
    oQueMuda: {
      title: 'O que muda seguindo o seu plano',
      // maintain_weight: "Definir o corpo" so para quem viu a tela 1 nova; na tela 1 de hoje e "Manter meu peso".
      primeiro: { lose_weight: 'Perder gordura sem perder músculo', gain_muscle: 'Ganhar massa com a carga certa', maintain_weight: 'Manter o peso com o corpo mais firme e mais disposição', definir: 'Perder gordura e ganhar massa', improve_health: 'Cuidar da saúde com uma rotina que cabe no seu dia' },
      itens: ['Mais disposição no dia a dia', 'Mais autoestima e confiança no espelho', 'Mais foco no trabalho e no resto da vida', 'Dormir melhor', 'Comer bem, sem dieta maluca', 'Nunca mais pensar no que treinar ou comer: o app te mostra'],
      // Fontes das afirmacoes de saude da tela (29/11/2026), por objetivo e comuns.
      fontesPrimeiro: { lose_weight: 'Westcott, 2012; Morton e colegas, 2018', gain_muscle: 'Schoenfeld e colegas, 2016; ACSM, 2026', maintain_weight: 'Westcott, 2012; Organização Mundial da Saúde, 2020', definir: 'Barakat e colegas, 2020', improve_health: 'Organização Mundial da Saúde, 2020' },
      fontes: 'Puetz e colegas, 2006 (disposição); Spence e colegas, 2005 (autoestima); Erickson e colegas, 2019 (foco); Kredlow e colegas, 2015 (sono); Guia Alimentar para a População Brasileira, 2014',
      fecho: 'Você não precisa de força de vontade o tempo todo. Só precisa abrir o app e seguir o dia.',
      button: 'Quero meu plano',
    },
    espelhoSaude: ['Anotado, {nome}.', 'Seu treino vai respeitar o que você contou.'],
    // So para quem marcou "Manter a alimentacao": entre o sono e as perguntas de comida (senao seriam 6 perguntas seguidas).
    ponteAlimentacao: ['Começamos pela sua alimentação', 'Depois a gente monta o seu treino, {nome}.'],
    energia: { alerta: 'Isso pode te atrapalhar sem você perceber.', fonte: 'Fonte: Lichtman e colegas, 1992 (pessoas subestimam o quanto comem, New England Journal of Medicine).' },
    // Titulos curtos das perguntas no v3 (ate 2 linhas a 360 px, aprovados em 29/11/2026).
    curtos: {
      dislikes: 'Algum alimento que você não come?', supplements: 'Toma suplemento ou remédio todo dia?', energy: 'Sabe quantas calorias você gasta?',
      projecao: ['Você pode chegar a', 'em'], manter: 'Seu foco: manter {kg} kg com mais disposição', definir: 'Seu foco: definir o corpo com mais disposição',
      // Previsao: a frase de hoje ("...melhora energia e humor") vira so a parte com fonte.
      banner1: 'Seu objetivo está ao seu alcance. Uma mudança gradual ajuda a preservar a musculatura. Fonte: Helms e colegas, 2014.',
    },
    resumoTreino: 'Seu treino está pronto',
    resumoComida: { auto: 'Suas metas e seu cardápio estão prontos', outros: 'Suas metas estão prontas' },
    // A diferenca de ter um plano (no lugar do "como o Tribbo funciona no seu dia").
    // A diferenca de ter um plano (30/11/2026): resultado, nao funcao. Cada linha fala da vida da pessoa, com as respostas dela;
    // nenhuma cita ficha, app, cardapio pronto ou registro. A data e sempre "prevista" e e a mesma da tela da previsao.
    rota: {
      title: 'A diferença de ter um plano', sem: 'Sem plano', com: 'Com o plano', button: 'Ver meu plano',
      rumo: { lose: 'Rumo aos {kg}\u00a0kg', definir: 'Rumo ao corpo definido', gain: 'Rumo a mais massa', health: 'Rumo a mais saúde' },
      quando: {
        sem: 'Sem ideia de quando vai chegar lá',
        kg: 'Data prevista pra chegar nos {kg}\u00a0kg: {mes}',
        gain: 'Data prevista pra chegar em mais massa: {mes}',
        definir: 'Data prevista pra chegar no corpo definido: {mes}',
        // Sem data na previsao (manter/definir, saude sem meta de peso, gestacao ou amamentacao).
        semDataDefinir: 'Um caminho claro pra chegar no corpo definido',
        semData: 'Um caminho claro, no ritmo certo pra você',
      },
      esforco: ['Treinar muito e não ver resultado', 'Treinos de {min}\u00a0min, {dias}x por semana, que cabem na sua rotina'],
      comida: ['Dieta que proíbe tudo e não dura', 'Saber o que comer em cada refeição, com comida do dia a dia'],
      comidaBarata: 'Saber o que comer em cada refeição, com comida barata do dia a dia',
      // Pela resposta "O que mais te atrapalha hoje?" (mainObstacle).
      obstaculo: {
        motivation: ['Perder a vontade na segunda semana', 'Ver seu progresso e não parar'],
        time: ['Achar que não tem tempo', 'Resultado com o tempo que você tem'],
        dont_know: ['Não saber por onde começar', 'Saber exatamente o que fazer todo dia'],
        quit_before: ['Desistir e recomeçar do zero', 'Retomar de onde parou, sem culpa'],
        money: ['Gastar com coisas que não funcionam', 'Treino e alimentação num plano só'],
        forget: ['Esquecer e deixar a rotina de lado', 'Lembrar do que fazer na hora certa'],
      },
    },
    // Combinado (no lugar do segurar o logo). Grava so commitmentSignedAt, como hoje.
    combinado: {
      title: 'Combinado, {nome}?', titleSemNome: 'Combinado?',
      linha: 'Eu te mostro o que comer e o que treinar todo dia, ',
      meta: { lose: 'pra você chegar nos seus {kg} kg.', gain: 'pra você ganhar massa.', keep: 'pra você manter seu peso com mais energia.', health: 'pra você cuidar da sua saúde.', definir: 'pra você definir o corpo.' },
      rotulo: 'Eu me comprometo a abrir o app todo dia para:', // 30/11/2026 (em maiusculas pelo CSS)
      itens: {
        treinar: 'Treinar {n} vezes por semana', comer: 'Seguir meu cardápio e registrar minhas refeições',
        // 30/11/2026: "voltar" na ordem que encaixa depois de "...abrir o app todo dia para:".
        voltar: 'Voltar no dia seguinte se sair da rota', agua: 'Beber meus {l} L de água',
      },
      assinatura: 'Assinatura', segure: 'Segure para assinar', segurando: 'Segure firme',
      botaoAria: 'Assinar o combinado. Toque e segure por 1 segundo e meio',
      feito: 'Combinado, {nome}. Seu plano está sendo montado.', feitoSemNome: 'Combinado. Seu plano está sendo montado.',
    },
  };

  // Telas do v3 na ordem. Os codes (step_number) das telas que ja existiam nao mudam; as novas tem code proprio.
  // Quem marcou "Manter a alimentacao" (mainDifficulty food): as perguntas de comida vem antes do treino, e as calorias,
  // as metas e o cardapio so depois do bloco do treino (a meta depende da gestacao e da amamentacao, perguntadas no
  // treino, e a agua depende dos dias e do tempo de treino).
  TF.passosV3 = (a) => {
    // 30/11/2026: o sexo e perguntado na capa (tela 1, app.js); a meta de shape vem logo depois do objetivo, so para Mulher
    // ou Homem (pula com "Prefiro nao informar"). A pergunta "Como voce se identifica?" nao aparece mais no meio do v3.
    // 30/11/2026: tambem pula para quem escolheu "Melhorar minha saude".
    const shape = { id: 'meta_shape', code: '4S', section: 'objetivo', skip: (x) => (x.gender !== 'female' && x.gender !== 'male') || x.goal === 'improve_health' };
    const comidaPrimeiro = !!a && a.mainDifficulty === 'food';
    const s = (id, code, section, skip) => (skip ? { id, code, section, skip } : { id, code, section });
    const objetivo = [
      s('capa', '1C', 'objetivo'), s('goal', '4', 'objetivo'), shape, s('main_difficulty', '4A', 'objetivo'), s('espelho_dificuldade', '4B', 'objetivo'),
      s('obstacle', '44', 'objetivo'), s('espelho_obstaculo', '44B', 'objetivo'),
      s('tried_before', '5', 'objetivo'), s('espelho_tentativa', '5B', 'objetivo'), s('motivation', '5A', 'objetivo'),
      s('name', '2', 'objetivo'), s('prova_social', '14S', 'objetivo'),
      // "Como conheceu" so para quem chegou sem utm_source.
      s('acquisition', '14A', 'objetivo', () => !!(TF.utm && TF.utm.utm_source)),
    ];
    const corpo = [
      // 30/11/2026: sem as telas de passagem (pausa_medidas, pausa_nivel, pausa_alimentos e espelho_saude); a frase de
      // cada uma vira o subtitulo da pergunta seguinte (app.js, notaV3). Nivel e tempo de treino numa tela so (level).
      s('birth_date', '7', 'corpo'),
      s('height', '8', 'corpo'), s('weight', '9', 'corpo'),
      s('target_weight', '10', 'corpo', (x) => x.goal === 'maintain_weight' || TF.isNoDeficitPhase(x)),
      s('pace', '11', 'corpo', (x) => !TF.hasWeightChange(x)),
      s('projection', '12', 'corpo'), s('activity', '15', 'corpo'), s('sleep', '16', 'corpo'),
    ];
    const treino = [
      s('level', '17', 'treino'), s('equipment', '19', 'treino'),
      s('bodyweight', '20', 'treino'), s('days', '21', 'treino'), s('did_you_know_training', '23', 'treino'), s('duration', '22', 'treino'),
      s('cardio', '24', 'treino'), s('pain', '25', 'treino'), // 01/12/2026: dor e saude na mesma tela (pain)
      s('focus', '27', 'treino'), s('plan_setup', '28', 'treino'), s('training_summary', '29', 'treino'),
    ];
    const ponte = s('ponte_alimentacao', '29P', 'alimentacao', (x) => x.mainDifficulty !== 'food');
    const perguntasComida = [s('meals', '30', 'alimentacao'), s('diet', '31', 'alimentacao'), s('allergies', '32', 'alimentacao'), s('dislikes', '33', 'alimentacao')];
    const resto = (sec) => [s('budget', '39', sec), s('nutritionist', '40', sec), s('supplements', '40A', sec)];
    const metas = (sec) => [s('energy', '41', sec), s('energy_reveal', '41B', sec)];
    const plano = [
      s('rota', '43R', 'plano'), s('commitment', '46', 'plano'), s('building', '47', 'plano'),
      s('lead_form', '48L', 'plano', () => !TF.PAGAMENTO_ATIVO), s('plan_summary', '48', 'plano'),
      s('value', '49', 'plano', () => !TF.MOSTRAR_JOGO_PRECO), s('price_reveal', '49B', 'plano'),
      s('download', '50B', 'plano', () => !!TF.PAGAMENTO_ATIVO),
    ];
    if (comidaPrimeiro) {
      return [...objetivo, ...corpo, ponte, ...perguntasComida, ...resto('alimentacao'), ...treino,
        ...metas('plano'), s('food_summary', '42', 'plano'), ...plano];
    }
    return [...objetivo, ...corpo, ...treino, ponte, ...perguntasComida, ...metas('alimentacao'), ...resto('alimentacao'),
      s('food_summary', '42', 'alimentacao'), ...plano];
  };
  // Blocos da barra do v3, na ordem em que a pessoa passa por eles.
  TF.blocosV3 = (a) => {
    const B = TF.V3.blocos;
    const ordem = a && a.mainDifficulty === 'food' ? ['objetivo', 'corpo', 'alimentacao', 'treino', 'plano'] : ['objetivo', 'corpo', 'treino', 'alimentacao', 'plano'];
    return ordem.map((id) => ({ nome: B[id], secoes: [id] }));
  };

  // Sexo para as imagens do v3 (meta de shape, antes e depois e ilustracao): so o sexo respondido (30/11/2026: sem a regra do
  // publico do anuncio). Com "Prefiro nao informar", null (antes e depois sorteado e ilustracao feminina).
  TF.sexoEfetivo = (a) => (a && a.gender === 'female' ? 'f' : a && a.gender === 'male' ? 'm' : null);
  // Antes e depois da prova social: mulher, Jessica; homem, Daniel (Antonio se o objetivo for ganhar massa); sem sexo, null
  // (o app.js sorteia, como hoje).
  // 30/11/2026: antes e depois pelo objetivo e pelo sexo (so fotos autorizadas, docs/depoimentos.md). Jessica: ja treinava
  // e ficou mais definida e com mais musculo; Daniel: emagreceu; Antonio: perdeu gordura e ganhou musculo. Sem exemplo que
  // combine (mulher que emagreceu; "Prefiro nao informar" com saude), null: a tela mostra so a nota e os depoimentos.
  // 30/11/2026: Julia (autorizada; docs/depoimentos.md). Emagrecer: antes e depois; definir: o depois e a foto definida.
  const JULIA = { id: 'julia', name: 'Julia' };
  const FOTOS = { julia_emagrecer: ['julia-antes', 'julia-depois'], julia_definir: ['julia-depois', 'julia-definir'] };
  const ANTES_DEPOIS = {
    f: { lose_weight: 'julia_emagrecer', gain_muscle: 'jessica', maintain_weight: 'julia_definir', improve_health: 'jessica' },
    m: { lose_weight: 'daniel', gain_muscle: 'antonio', maintain_weight: 'antonio', improve_health: 'daniel' },
    x: { lose_weight: 'daniel', gain_muscle: 'antonio', maintain_weight: 'jessica' },
  };
  TF.pessoaProva = (a) => {
    const id = (ANTES_DEPOIS[TF.sexoEfetivo(a) || 'x'] || {})[a && a.goal];
    if (!id) return null;
    const base = FOTOS[id] ? JULIA : TF.T.beforeAfter.people.find((x) => x.id === id);
    const [antes, depois] = FOTOS[id] || [`${id}-antes`, `${id}-depois`];
    return base && { ...base, antes: `assets/antes-depois/${antes}.webp`, depois: `assets/antes-depois/${depois}.webp`, julia: !!FOTOS[id] };
  };
  // Depoimentos (os 4 autorizados) na ordem que combina com o objetivo, e os do mesmo sexo primeiro. Preco: os 3 primeiros.
  const ORDEM_DEPOS = {
    lose_weight: ['Lais M.', 'Caio T.', 'Carol B.', 'Andre C.'], gain_muscle: ['Carol B.', 'Andre C.', 'Caio T.', 'Lais M.'],
    maintain_weight: ['Carol B.', 'Lais M.', 'Caio T.', 'Andre C.'], improve_health: ['Caio T.', 'Lais M.', 'Andre C.', 'Carol B.'],
  };
  const SEXO_DEPO = { 'Carol B.': 'f', 'Lais M.': 'f', 'Caio T.': 'm', 'Andre C.': 'm' };
  TF.ordemDepoimentos = (a) => {
    const ordem = ORDEM_DEPOS[a && a.goal] || ORDEM_DEPOS.improve_health;
    const sx = TF.sexoEfetivo(a);
    const lista = (sx ? [...ordem.filter((n) => SEXO_DEPO[n] === sx), ...ordem.filter((n) => SEXO_DEPO[n] !== sx)] : ordem);
    return lista.filter((n) => n !== 'Andre C.'); // 01/12/2026: sem o Andre
  };
  // Preco (01/12/2026): Caio primeiro (a frase sobre manter a rotina), Lais depois, Carol so para quem treina em academia;
  // Andre fora. Na prova social, a mesma regra de antes sem o Andre.
  TF.depoimentosV3 = (a) => ['Caio T.', 'Lais M.', ...(a && (a.equipment === 'full_gym' || a.equipment === 'small_gym') ? ['Carol B.'] : [])];
  // "Como conheceu" pela utm_source (so no v3, que nao pergunta a quem chega com utm_source). Valores de
  // TF.ACQUISITION_OPTIONS: o anuncio da Meta (FB) entra como instagram, o valor de Instagram/Facebook da lista. Nao ha
  // valor de WhatsApp na lista: whatsapp entra como other. Sem correspondencia, other.
  TF.origemPorUtm = (fonte) => {
    const f = String(fonte || '').trim().toLowerCase();
    if (!f) return null;
    if (/^(fb|facebook|ig|instagram|meta)$/.test(f) || /facebook|instagram/.test(f)) return 'instagram';
    if (/tiktok|^tt$/.test(f)) return 'tiktok';
    if (/youtube|^yt$/.test(f)) return 'youtube';
    if (/^(google|gads|adwords)$/.test(f)) return 'ad';
    return 'other';
  };
  TF.opcoesShape = (a) => (TF.V3.shape[TF.sexoEfetivo(a)] || []).map((o) => ({ ...o, img: `assets/shape/shape_${o.value}.webp` }));

  // Telas novas do v3. ui: ajudantes do app.js (desenho, navegacao e as respostas da pessoa em ui.a()).
  TF.telasV3 = (ui) => {
    const { h, svg, icon, paint, header, opts, optionCard, autoNext, primary, pausa, caption, legend, yoYoChart, seloNota, stars,
      beforeAfterPerson, metaFim, later, next, update, REDUCED, C, T } = ui;
  // "{nome}" com o primeiro nome; sem nome, a frase sai sem ele ("Anotado. Agora suas medidas...").
  const comNomeV3 = (txt) => (ui.a().displayName ? txt.replace('{nome}', ui.a().displayName) : txt.replace(', {nome}', '').replace(' {nome}', ''));
  // Tela 2: "Hoje, o que é mais difícil pra você?" (mainDifficulty). Um toque e avanca.
  function MainDifficulty() {
    const a = ui.a();
    const D = TF.V3.dificuldade;
    const draw = () => paint({
      body: [header(D.title), opts(D.options.map((o) => optionCard({
        label: o.label, media: ui.emojiBubble(TF.V3.emojis.dificuldade[o.value]), selected: a.mainDifficulty === o.value,
        onPress: () => { a.mainDifficulty = o.value; draw(); autoNext(); },
      })))],
    });
    draw();
  }
  // Espelho: [titulo, texto, fonte]. O titulo vai no balao; o texto menor e a fonte logo abaixo.
  const espelho = (x, pose) => pausa(comNomeV3(x[0]), pose, x[2], x[1] && comNomeV3(x[1]));
  const EspelhoDificuldade = () => espelho(TF.V3.dificuldade.espelho[ui.a().mainDifficulty] || TF.V3.dificuldade.espelho.both, 'comemora-pequena');
  const EspelhoObstaculo = () => espelho(TF.V3.obstaculo.espelho[ui.a().mainObstacle] || TF.V3.obstaculo.espelho.dont_know);
  // Ja tentou: o espelho por resposta; o grafico do efeito sanfona embaixo so para many com objetivo de perder peso.
  function EspelhoTentativa() {
    const a = ui.a();
    const X = TF.V3.tentativa;
    if (!a.triedBefore || a.triedBefore === 'first') { pausa(X.nunca, 'comemora-pequena'); return; }
    if (a.triedBefore === 'many' && a.goal === 'lose_weight') {
      paint({
        body: [
          header(X.tentou[0], X.tentou[1]),
          h('div', { class: 'card chart-card' }, yoYoChart('Com dieta restritiva o peso cai e volta acima do inicial três vezes, cada vez mais alto; com rotina cai aos poucos e se mantém'),
            legend([{ label: T.yoYo.legendRoutine, color: C.pastelGreen, line: 'solid' }, { label: T.yoYo.legendDiet, color: 'rgba(14,26,29,0.45)', line: 'solid' }])),
          caption(T.yoYo.source, 'gap12'),
        ],
        footer: [primary(TF.V2.continuar, () => next())],
      });
      return;
    }
    espelho(X.tentou);
  }
  // Prova social, nesta ordem (29/11/2026): titulo "Resultados e avaliacoes"; o Tribu com "Mais de 6 mil pessoas ja
  // criaram conta"; o antes e depois do Daniel; a nota real da App Store com os louros; os 4 depoimentos validados
  // (docs/depoimentos.md), com 5 estrelas e so o primeiro nome, e entre a nota e os depoimentos a fileira com as fotos
  // dos 4 autores. O antes e depois sai pelo sexo (TF.pessoaProva); sem sexo, o sorteio de hoje.
  function ProvaSocial() {
    const P = TF.V3.prova;
    const p = TF.pessoaProva(ui.a());
    const lista = TF.ordemDepoimentos(ui.a()).map((n) => T.reviewList.find((r) => r.name === n)).filter(Boolean);
    const primeiro = (n) => String(n || '').trim().split(/\s+/)[0];
    paint({
      body: [
        // 01/12/2026: o titulo novo ("Mais de 6 mil pessoas ja comecaram com o Tribbo Fit") daria 3 linhas no balao em 360;
        // fica como o titulo da tela, sem o balao.
        h('h1', { class: 'v3-prova-tit', tabindex: '-1' }, P.title),
        p && h('div', { class: 'card v3-ad' },
          h('div', { class: `photos${p.julia ? ' fotos-altas' : ''}` }, h('img', { src: p.antes, alt: `${primeiro(p.name)}, antes` }), h('i'), h('img', { src: p.depois, alt: `${primeiro(p.name)}, depois` })),
          h('div', { class: 'who' },
            h('div', { class: 'name-row' }, h('div', { class: 'name-group' }, h('b', null, primeiro(p.name)), icon('checkmark-circle', 18, C.verified)), p.city && h('span', null, `· ${p.city}, ${p.uf}`)),
            caption(T.beforeAfter.disclaimer, 'disclaimer'))),
        h('div', { class: 'v3-selo' }, seloNota(P)),
        // Fileira com as fotos dos autores dos depoimentos (autorizacao de imagem registrada em docs/depoimentos.md).
        h('div', { class: 'v3-fotos', 'aria-hidden': 'true' }, lista.map((r) => h('img', { src: r.photo, alt: '', width: 48, height: 48, decoding: 'async' }))),
        h('div', { class: 'reviews gap12' }, lista.map((r) => h('div', { class: 'card' },
          h('div', { class: 'rev-head' }, h('div', { class: 'rev-who' }, h('div', { class: 'rev-name' }, primeiro(r.name)), stars(13))),
          h('p', { class: 'rev-txt' }, `"${r.text}"`)))),
      ],
      footer: [primary(P.button, () => next())],
    });
  }
  const EspelhoSaude = () => espelho(TF.V3.espelhoSaude, 'comemora-pequena');
  const PonteAlimentacao = () => espelho(TF.V3.ponteAlimentacao);

  // "A diferenca de ter um plano": duas colunas (Sem plano e Com o Tribbo), com ilustracao propria (SVG desenhado
  // aqui), e 4 linhas com os numeros da pessoa.
  // Ilustracao propria da tela da diferenca (29/11/2026): a mesma pessoa nas duas colunas, mesmo corpo, so a expressao e a
  // postura mudam. Sem plano: duvida, mao no queixo e "?". Com o plano: sorrindo, com o celular e o plano na tela.
  // Traco simples nas cores do Tribbo; versao mulher e versao homem (TF.sexoEfetivo).
  function pessoaPlano(sexo, comPlano) {
    const PELE = '#F4C7A1', CABELO = '#3A2A31', ROXO = '#7B3FF2', ROXO2 = '#5B26D4', TINTA = '#2E2328';
    const tr = (d, w, cor) => svg('path', { d, fill: 'none', stroke: cor || TINTA, 'stroke-width': w || 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    const f = sexo === 'f';
    const partes = [];
    if (f) partes.push(svg('path', { d: 'M36 62C33 36 46 24 60 24c16 0 28 12 25 38l3 38c-8 4-16-2-16-10H48c0 8-8 14-16 10z', fill: CABELO }));
    partes.push(svg('path', { d: 'M18 132c0-24 16-36 42-36s42 12 42 36z', fill: ROXO }));
    partes.push(svg('path', { d: 'M52 80h16v17c0 5-16 5-16 0z', fill: PELE }));
    partes.push(svg('ellipse', { cx: 60, cy: 58, rx: 21, ry: 24, fill: PELE }));
    partes.push(svg('path', { d: f ? 'M39 57c1-18 12-26 23-26 12 0 20 9 19 26-7-10-19-14-31-10-5 2-9 5-11 10z' : 'M39 53c-1-16 11-24 22-24 12 0 22 8 20 24-4-7-13-11-23-10-9 1-15 5-19 10z', fill: CABELO }));
    if (!comPlano) {
      partes.push(tr('M47 49q5-5 10-1'), tr('M64 50l9 2'));
      partes.push(svg('circle', { cx: 52, cy: 59, r: 2.3, fill: TINTA }), svg('circle', { cx: 68, cy: 59, r: 2.3, fill: TINTA }));
      partes.push(tr('M53 72q3.5-2.5 7 0t7 0', 1.8));
      partes.push(tr('M26 132c2-16 10-28 22-36', 13, ROXO2));
      partes.push(svg('ellipse', { cx: 55, cy: 86, rx: 8, ry: 6.5, fill: PELE }));
      partes.push(tr('M50 83q5-3 10 0', 1.4, '#D9A27C'));
      partes.push(svg('circle', { cx: 100, cy: 30, r: 13, fill: '#FFFFFF', stroke: ROXO, 'stroke-width': 2 }));
      const q = svg('text', { x: 100, y: 37, 'text-anchor': 'middle', 'font-size': 19, 'font-weight': 800, 'font-family': 'Inter, sans-serif', fill: ROXO }); q.textContent = '?';
      partes.push(q);
    } else {
      partes.push(tr('M47 49q5-3 10 0'), tr('M63 49q5-3 10 0'));
      partes.push(tr('M49 59q3-3 6 0', 2.2), tr('M65 59q3-3 6 0', 2.2));
      partes.push(svg('path', { d: 'M51 67q9 10 18 0z', fill: '#FFFFFF', stroke: TINTA, 'stroke-width': 1.8, 'stroke-linejoin': 'round' }));
      partes.push(svg('circle', { cx: 46, cy: 66, r: 3.2, fill: '#F59E9E', opacity: 0.55 }), svg('circle', { cx: 74, cy: 66, r: 3.2, fill: '#F59E9E', opacity: 0.55 }));
      partes.push(tr('M96 132c1-12-4-20-12-22', 13, ROXO2));
      partes.push(svg('rect', { x: 70, y: 90, width: 23, height: 36, rx: 4, fill: '#0E1A1D' }));
      partes.push(svg('rect', { x: 72.5, y: 93, width: 18, height: 28, rx: 2, fill: '#E2F408' }));
      [99, 106, 113].forEach((y) => { partes.push(tr(`M75 ${y}l1.6 1.6 3-3.2`, 1.4, ROXO2)); partes.push(tr(`M81.5 ${y}h6`, 1.4, ROXO2)); });
      partes.push(svg('ellipse', { cx: 80, cy: 124, rx: 8, ry: 5.5, fill: PELE }));
      partes.push(tr('M100 20l2-6M106 26l5-3M97 16l-1-5', 1.8, '#F5B301'));
    }
    return svg('svg', { class: 'rota-pessoa', viewBox: '0 0 120 132', 'aria-hidden': 'true' }, partes);
  }
  const setaRota = () => svg('svg', { class: 'rota-seta', width: 26, height: 26, viewBox: '0 0 24 24', 'aria-hidden': 'true' },
    svg('path', { d: 'M5 12h13M13 6l6 6-6 6', fill: 'none', stroke: C.teal, 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  function Rota() {
    const a = ui.a();
    const R = TF.V3.rota;
    const sexo = TF.sexoEfetivo(a);
    // Mesma conta da tela da previsao: com meta de peso e data, "change"; o mes e o mesmo do titulo de la.
    const temData = TF.hasWeightChange(a) && a.targetWeightKg != null && !!a.targetDate;
    const mes = temData ? new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(TF.fromIsoDate(a.targetDate)) : null;
    const kg = a.targetWeightKg != null ? TF.formatKg(a.targetWeightKg) : null;
    const tipo = a.goal === 'gain_muscle' ? 'gain' : a.goal === 'maintain_weight' ? 'definir' : temData && a.targetWeightKg < a.weightKg ? 'lose' : 'health';
    const quando = tipo === 'gain' && mes ? R.quando.gain.replace('{mes}', mes)
      : tipo === 'definir' ? (mes ? R.quando.definir.replace('{mes}', mes) : R.quando.semDataDefinir)
        : mes && kg ? R.quando.kg.replace('{kg}', kg).replace('{mes}', mes) : R.quando.semData;
    const rumo = (tipo === 'lose' && kg ? R.rumo.lose.replace('{kg}', kg) : R.rumo[tipo === 'lose' ? 'health' : tipo]);
    const obst = R.obstaculo[a.mainObstacle] || R.obstaculo.dont_know;
    const linhas = [
      [R.quando.sem, quando],
      [R.esforco[0], R.esforco[1].replace('{min}', String(a.workoutDuration ?? 45)).replace('{dias}', String(a.workoutDays ?? 3))],
      [R.comida[0], a.foodBudget === 'economic' ? R.comidaBarata : R.comida[1]],
      obst,
    ];
    // Ilustracao pelo sexo da capa; "Prefiro nao informar" mantem o desenho de antes (versao feminina).
    const img = (estado) => (sexo
      ? h('img', { class: 'rota-img', src: `assets/plano/${estado}_plano_${sexo === 'f' ? 'mulher' : 'homem'}.webp`, alt: '', decoding: 'async' })
      : pessoaPlano('f', estado === 'com'));
    const coluna = (lado, rotulo, sub, textos, marca) => h('div', { class: `rota-col ${lado}`, role: 'group', 'aria-label': rotulo },
      img(lado), h('b', { class: 'rota-rot' }, rotulo), sub && h('span', { class: 'rota-rumo' }, sub),
      h('ul', { class: 'rota-lista' }, textos.map((t) => h('li', null, marca(), h('span', null, t)))));
    const xis = () => svg('svg', { width: 16, height: 16, viewBox: '0 0 16 16', 'aria-hidden': 'true', style: 'flex:none' }, svg('circle', { cx: 8, cy: 8, r: 8, fill: '#F7B9A8' }), svg('path', { d: 'M5.4 5.4l5.2 5.2M10.6 5.4l-5.2 5.2', stroke: '#C2452D', 'stroke-width': 1.8, 'stroke-linecap': 'round' }));
    const ok = () => svg('svg', { width: 16, height: 16, viewBox: '0 0 16 16', 'aria-hidden': 'true', style: 'flex:none' }, svg('circle', { cx: 8, cy: 8, r: 8, fill: '#2FA36B' }), svg('path', { d: 'M4.5 8.2l2.2 2.2 4.8-4.8', fill: 'none', stroke: '#FFFFFF', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
    paint({
      body: [
        header(R.title),
        h('div', { class: 'rota-cols com-pessoa' },
          coluna('sem', R.sem, null, linhas.map((l) => l[0]), xis),
          h('div', { class: 'rota-meio', 'aria-hidden': 'true' }, setaRota()),
          coluna('com', R.com, rumo, linhas.map((l) => l[1]), ok)),
      ],
      footer: [primary(R.button, () => next())],
    });
  }

  // Montando o plano (v3): a mesma duracao de antes (7 s de barra + 2,6 s do "pronto"), cada etapa com a tela do app
  // que corresponde a ela. As imagens ja vieram antes (app.js, imagesFor); se alguma faltar, a barra segue igual.
  function Montando() {
    const a = ui.a(); const M = TF.V3.montando; const I = M.imgs;
    const lesao = TF.injuryPhrase(a);
    const treinoAuto = !a.planSetupChoice || a.planSetupChoice === 'ai';
    const comidaAuto = ((TF.mealSetupOf && TF.mealSetupOf(a)) ?? 'auto') === 'auto';
    const temData = TF.hasWeightChange(a) && a.targetWeightKg != null && !!a.targetDate;
    const imgTreino = a.gender === 'male' ? I.treinoHomem : I.treino; // homem: sem o print de "Gluteos e pernas"
    const etapas = [
      // Quiz V4 (so com ?quiz_v4=1, quiz2/caneta.js): o remedio e os lembretes de quem usa caneta. Fora do V4, nada entra aqui.
      ...(TF.montandoCanetaV4 ? TF.montandoCanetaV4(a, I) : []),
      [treinoAuto ? M.treino : M.treinoProprio, imgTreino],
      ...(lesao ? [[M.adapta.replace('{x}', lesao), imgTreino]] : []),
      [comidaAuto ? M.cardapio : M.metas, comidaAuto ? I.cardapio : I.nutricao],
      [temData ? M.data : M.dia, I.progresso],
    ];
    const TOTAL = 7000;
    const fontes = [...new Set([...etapas.map((e) => e[1]), I.inicio])];
    const telas = {}; fontes.forEach((src) => { telas[src] = h('img', { class: 'app-tela', src, alt: '', decoding: 'async' }); });
    const mostra = (src) => fontes.forEach((s) => telas[s].classList.toggle('on', s === src));
    const tela = h('div', { class: 'app-tela-wrap' }, fontes.map((s) => telas[s]));
    const celular = h('div', { class: 'app-celular', 'aria-hidden': 'true' }, tela);
    const fill = h('span');
    const barra = h('div', { class: 'mont-barra', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': 0 }, fill);
    const pct = h('b', { class: 'mont-pct' }, '0%');
    let msg = h('p', { class: 'build-msg', 'aria-live': 'polite' }, etapas[0][0]);
    const nome = (a.displayName || '').trim();
    const titulo = h('h1', { class: 'mont-tit', tabindex: '-1' }, nome ? M.titulo.replace('{nome}', nome) : M.tituloSemNome);
    const caixa = h('div', { class: 'mont' }, h('div', { class: 'mont-topo' }, titulo, h('p', { class: 'mont-sub' }, M.sub)), celular, h('div', { class: 'mont-prog' }, barra, pct), msg);
    paint({ fill: true, body: [caixa] });
    mostra(etapas[0][1]);
    let mostrada = 0, raf = 0, acabou = false;
    const inicio = performance.now();
    // Fim da barra, uma vez so (01/12/2026): a tela inicial do app, o check, a frase e avanca em 2,6 s. motivo e err so
    // quando o fim veio de um erro ou do limite de tempo (vai o web_quiz_step_error).
    const termina = (motivo, err) => {
      if (acabou) return;
      acabou = true;
      cancelAnimationFrame(raf);
      if (motivo && ui.medirErro) ui.medirErro(motivo, err);
      try {
        fill.style.width = '100%'; pct.textContent = '100%'; barra.setAttribute('aria-valuenow', 100);
        mostra(I.inicio);
        celular.append(h('div', { class: 'mont-ok' }, icon('checkmark', 30, ui.C.onAccent)));
        const fim = h('p', { class: 'ready mont-pronto', role: 'status' }, M.pronto);
        msg.replaceWith(fim); barra.parentNode.classList.add('feito');
        ui.confetti(70, 0);
      } catch (e2) { /* o avanco abaixo sai mesmo assim */ }
      if (ui.avancaEm) ui.avancaEm(2600); else later(() => next(), 2600); // com reserva 4 s depois (app.js)
    };
    const tick = (t) => {
      try {
        // 01/12/2026: o 1o quadro pode chegar com horario um pouco anterior ao inicio (Chrome e Safari). Negativo, a etapa
        // virava -1, etapas[-1][1] dava erro e a tela parava em 0%. Nunca abaixo de 0.
        const e = Math.max(0, t - inicio);
        const p = Math.min(1, e / TOTAL) * 100;
        fill.style.width = `${p}%`; pct.textContent = `${Math.round(p)}%`; barra.setAttribute('aria-valuenow', Math.round(p));
        const cur = Math.max(0, Math.min(etapas.length - 1, Math.floor((e / TOTAL) * etapas.length)));
        if (cur !== mostrada) { mostrada = cur; mostra(etapas[cur][1]); const m = h('p', { class: 'build-msg', 'aria-live': 'polite' }, etapas[cur][0]); msg.replaceWith(m); msg = m; }
        if (e >= TOTAL) { termina(); return; }
        raf = requestAnimationFrame(tick);
      } catch (err) { termina('tick', err); }
    };
    raf = requestAnimationFrame(tick);
    // Limite de tempo (01/12/2026): avanca mesmo se a animacao parar (navegador sem quadros ou erro fora do tick), 3 s depois
    // do fim previsto da barra; com o "pronto", ate ~12,6 s. Com a aba escondida, o tipo e limite_oculta.
    later(() => termina(document.hidden ? 'limite_oculta' : 'limite'), TOTAL + 3000);
    ui.limpa(() => cancelAnimationFrame(raf));
  }

  // Meta de shape: grade 2x2 com a foto de corpo inteiro, o nome e a descricao. Um toque e avanca.
  function MetaShape() {
    const a = ui.a();
    const lista = TF.opcoesShape(a);
    const draw = () => paint({
      body: [header(TF.V3.shape.title), h('div', { class: 'shape-grade', role: 'radiogroup' }, lista.map((o) => h('button', {
        type: 'button', class: `shape-card${a.metaShape === o.value ? ' sel' : ''}`, role: 'radio', 'aria-checked': a.metaShape === o.value ? 'true' : 'false',
        onclick: () => { a.metaShape = o.value; draw(); autoNext(); },
      }, h('span', { class: 'shape-foto' }, h('img', { src: o.img, alt: '', decoding: 'async' })), h('b', null, o.label), h('span', { class: 'shape-desc' }, o.desc))))],
    });
    draw();
  }

  // O que muda quando voce segue o seu plano (entre o resumo e o preco): lista com check, sem prazo e sem quilos.
  function OQueMuda() {
    const a = ui.a();
    const Q = TF.V3.oQueMuda;
    ui.modoFim(1);
    const nome = (a.displayName || '').trim() || ui.firstNameFrom(a.fullName);
    const chave = a.goal === 'maintain_weight' && ui.TELA1 === 'b' ? 'definir' : a.goal || 'improve_health';
    const itens = [Q.primeiro[chave] || Q.primeiro.improve_health, ...Q.itens];
    paint({
      body: [
        h('div', { class: 'fx-topo muda-topo' }, h('h1', { class: 'fx-h1', tabindex: '-1' }, Q.title)),
        h('div', { class: 'fx-card muda-card' }, h('ul', { class: 'muda-lista' }, itens.map((x, i) => h('li', { class: 'fade-up', style: { animationDelay: `${120 + i * 90}ms` } }, icon('checkmark-circle', 22, C.teal), h('span', null, x))))),
        h('p', { class: 'muda-fecho' }, Q.fecho),
        caption(`Fontes: ${Q.fontesPrimeiro[chave] || Q.fontesPrimeiro.improve_health}; ${Q.fontes}.`, 'muda-fontes'),
      ],
      footer: [primary(Q.button, () => next())],
    });
  }

  // Combinado (no lugar do segurar o logo): cartao "Eu me comprometo a" com 3 habitos (nunca resultado), linha de
  // assinatura com a data do dia e o botao redondo com a impressao digital. Segurar 1,5 s: o botao pulsa e cresce, o anel
  // em volta enche e o celular vibra de leve (navigator.vibrate, onde existir). Soltou antes: volta ao normal. Completo:
  // o rabisco da assinatura aparece na linha, o check e a frase, e avanca sozinho em cerca de 1 s.
  // Grava so commitmentSignedAt, como o quiz atual.
  // Digital do botao de assinar: o SVG oficial do icone "fingerprint" do Tabler Icons (outline, v3.54.0,
  // https://tabler.io/icons, licenca MIT, Copyright (c) 2020-2024 Pawel Kuna), com stroke="currentColor" e a cor branca
  // no color do proprio svg; mesmo tamanho e centralizacao de antes.
  function digital() {
    const p = (d) => svg('path', { d });
    return svg('svg', { class: 'comb-digital', width: 46, height: 46, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', style: 'color:#FFFFFF', 'aria-hidden': 'true' },
      svg('path', { stroke: 'none', d: 'M0 0h24v24H0z', fill: 'none' }),
      p('M18.9 7a8 8 0 0 1 1.1 5v1a6 6 0 0 0 .8 3'),
      p('M8 11a4 4 0 0 1 8 0v1a10 10 0 0 0 2 6'),
      p('M12 11v2a14 14 0 0 0 2.5 8'),
      p('M8 15a18 18 0 0 0 1.8 6'),
      p('M4.9 19a22 22 0 0 1 -.9 -7v-1a8 8 0 0 1 12 -6.95'));
  }
  function CombinadoV3() {
    const a = ui.a();
    const M = TF.V3.combinado;
    const HOLD_MS = 1500, RAIO = 62, VOLTA = 2 * Math.PI * RAIO;
    const nome = (a.displayName || '').trim();
    const m = metaFim();
    const t = TF.targetsOf(a);
    const meta = m.kind === 'lose' && m.alvo ? M.meta.lose.replace('{kg}', m.alvo) : a.goal === 'gain_muscle' ? M.meta.gain : a.goal === 'maintain_weight' ? (ui.TELA1 === 'b' ? M.meta.definir : M.meta.keep) : M.meta.health;
    const voltar = a.mainDifficulty === 'consistency' || a.mainObstacle === 'quit_before';
    const itens = [M.itens.treinar.replace('{n}', String(a.workoutDays ?? 3)), M.itens.comer, voltar ? M.itens.voltar : M.itens.agua.replace('{l}', TF.formatLiters(t.waterMl))];
    const data = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date());
    const rabisco = svg('path', { d: 'M8 36c9-17 17-21 21-10s-4 17 4 8 11-21 17-11-6 15 4 9 13-15 21-7 4 9 11 3 15-9 25-5 19 2 29-3', fill: 'none', stroke: C.t1, 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0 });
    const anel = svg('circle', { cx: 70, cy: 70, r: RAIO, fill: 'none', stroke: C.teal, 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-dasharray': `${VOLTA} ${VOLTA}`, 'stroke-dashoffset': VOLTA, transform: 'rotate(-90 70 70)' });
    const botao = h('button', { type: 'button', class: 'comb-btn', 'aria-label': M.botaoAria }, digital());
    const roda = h('div', { class: 'comb-roda' },
      svg('svg', { class: 'comb-anel', width: 140, height: 140, viewBox: '0 0 140 140', 'aria-hidden': 'true' }, svg('circle', { cx: 70, cy: 70, r: RAIO, fill: 'none', stroke: 'rgba(123,63,242,0.14)', 'stroke-width': 5 }), anel),
      botao);
    const dica = h('p', { class: 'comb-dica', 'aria-live': 'polite' }, M.segure);
    let progress = 0, raf = 0, holding = false, done = false, lastT = 0, vibrouMeio = false;
    const vibra = (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* sem vibracao */ } };
    const desenha = () => {
      anel.setAttribute('stroke-dashoffset', String(VOLTA * (1 - progress)));
      roda.style.transform = `scale(${1 + progress * 0.14})`;
    };
    const completa = () => {
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      vibra(30);
      update({ commitmentSignedAt: new Date().toISOString() });
      roda.classList.remove('segurando'); roda.classList.add('feito');
      botao.replaceChildren(icon('checkmark', 44, C.onAccent));
      botao.disabled = true;
      dica.textContent = nome ? M.feito.replace('{nome}', nome) : M.feitoSemNome;
      dica.classList.add('ok');
      // O rabisco aparece na linha da assinatura.
      requestAnimationFrame(() => {
        const len = rabisco.getTotalLength ? rabisco.getTotalLength() + 2 : 400;
        rabisco.style.strokeDasharray = `${len} ${len}`;
        rabisco.style.strokeDashoffset = REDUCED ? '0' : String(len);
        rabisco.setAttribute('opacity', 1);
        if (!REDUCED) { rabisco.getBoundingClientRect(); rabisco.style.transition = 'stroke-dashoffset 650ms ease-out'; rabisco.style.strokeDashoffset = '0'; }
      });
      if (ui.avancaEm) ui.avancaEm(1300); else later(() => next(), 1300); // com reserva 4 s depois (app.js)
    };
    const tick = (tm) => {
      const dt = Math.max(0, tm - lastT); lastT = tm; // 01/12/2026: 1o quadro pode vir antes de lastT
      progress = holding ? Math.min(1, progress + dt / HOLD_MS) : Math.max(0, progress - dt / 250);
      if (holding && !vibrouMeio && progress >= 0.5) { vibrouMeio = true; vibra(12); }
      desenha();
      if (holding && progress >= 1) { completa(); return; }
      if (holding || progress > 0) raf = requestAnimationFrame(tick);
    };
    const press = () => {
      if (done || holding) return;
      holding = true; vibrouMeio = false; vibra(12);
      roda.classList.add('segurando'); dica.textContent = M.segurando;
      cancelAnimationFrame(raf); lastT = performance.now(); raf = requestAnimationFrame(tick);
    };
    const release = () => {
      if (done || !holding) return;
      holding = false;
      roda.classList.remove('segurando'); dica.textContent = M.segure;
      cancelAnimationFrame(raf); lastT = performance.now(); raf = requestAnimationFrame(tick);
    };
    botao.addEventListener('pointerdown', (e) => { e.preventDefault(); try { botao.setPointerCapture(e.pointerId); } catch (err) { /* sem captura */ } press(); });
    botao.addEventListener('pointerup', release);
    botao.addEventListener('pointercancel', release);
    botao.addEventListener('lostpointercapture', release);
    botao.addEventListener('contextmenu', (e) => e.preventDefault());
    botao.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); press(); } });
    botao.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') release(); });
    ui.limpa(() => cancelAnimationFrame(raf));
    paint({
      body: [
        header(nome ? M.title.replace('{nome}', nome) : M.titleSemNome, `${M.linha}${meta}`),
        h('div', { class: 'card comb-card' },
          h('p', { class: 'comb-rotulo' }, M.rotulo),
          h('ul', { class: 'comb-itens' }, itens.map((x) => h('li', null, icon('checkmark-circle', 20, C.teal), h('span', null, x)))),
          h('div', { class: 'comb-assina' },
            svg('svg', { class: 'comb-rabisco', viewBox: '0 0 200 48', preserveAspectRatio: 'xMinYMid meet', 'aria-hidden': 'true' }, rabisco),
            h('div', { class: 'comb-linha' }),
            h('div', { class: 'comb-rodape' }, h('span', null, nome || M.assinatura), h('span', null, data)))),
        h('div', { class: 'comb-hold' }, roda, dica),
      ],
    });
  }

    // Ja tentou: os mesmos valores de hoje com os textos novos, um toque e avanca.
    const Tentativa = () => {
      const a = ui.a(), L = TF.V3.tentativa.labels;
      ui.singleChoice({ title: `${T.tried.title[0]} ${ui.nomeObjetivo(a.goal)} ${T.tried.title[1]}`, list: TF.TRIED_BEFORE_OPTIONS.map((o) => ({ value: o.value, label: L[o.value] })), field: 'triedBefore', iconGroup: 'tried', emojis: TF.V3.emojis.tentativa });
    };
    // O grafico "Com o Tribbo Fit x Sem rotina" (tela score do quiz atual), dentro da tela da previsao.
    const scoreNaPrevisao = () => h('div', { class: 'card chart-card gap12' },
      h('p', { class: 'card-title' }, T.score.title),
      ui.lineChart({
        series: [{ values: TF.CHART.scoreWith, color: C.teal, glow: true, delay: 400 }, { values: TF.CHART.scoreWithout, color: C.t2, width: 2, opacity: 0.6, dashed: true }],
        height: 190, yDomain: [0, 100], endIcon: 'trophy', yTitle: T.score.y, xTitle: T.score.x, label: 'Com o Tribbo Fit a evolução sobe até o troféu; sem rotina cai até zero',
      }),
      legend([{ label: T.score.with, color: C.teal, line: 'solid' }, { label: T.score.without, color: C.t2, opacity: 0.6, line: 'dashed' }]),
      caption(T.score.caption, 'gap8'));
    return {
      tentativa: Tentativa, scoreNaPrevisao, meta_shape: MetaShape, o_que_muda: OQueMuda, montandoV3: Montando,
      main_difficulty: MainDifficulty, espelho_dificuldade: EspelhoDificuldade, espelho_obstaculo: EspelhoObstaculo, espelho_tentativa: EspelhoTentativa,
      prova_social: ProvaSocial, espelho_saude: EspelhoSaude, ponte_alimentacao: PonteAlimentacao, rota: Rota, combinado: CombinadoV3, comNomeV3,
    };
  };
})();
