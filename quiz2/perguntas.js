// Perguntas, opcoes e textos do quiz, num arquivo so, copiados do onboarding do app (repositorio Kora).
// Cada bloco diz de qual arquivo do app veio, para manter os dois iguais: mudou la, muda aqui.
// O layout fica em app.js; os calculos, em calculos.js.
// Dados de saude: nada deste arquivo nem das respostas sai da memoria da pagina.
window.TF = window.TF || {};

(function () {
  // ==== src/onboarding/steps.ts: secoes da barra de progresso ====
  TF.SECTIONS = [
    { id: 'voce', label: 'Você' },
    { id: 'corpo', label: 'Corpo' },
    { id: 'rotina', label: 'Rotina' },
    { id: 'treino', label: 'Treino' },
    { id: 'alimentacao', label: 'Alimentação' },
    { id: 'plano', label: 'Seu plano' },
  ];

  // Jogo do preco (tela 49, 'value': os 3 apps e a regua do palpite). Desligado em 23/11/2026 para teste: do resumo
  // (48) vai direto para o preco (49B), sem palpite. true = religa. Vai nos eventos como price_game: 'on' ou 'off' (app.js).
  TF.MOSTRAR_JOGO_PRECO = false;

  // ==== src/onboarding/steps.ts: ordem das telas e quando cada uma e pulada ====
  // Fora do quiz, de proposito: so o que existe apenas no app: 3 (aceites; na web eles ficam no cadastro final),
  // 45 (pedido de notificacao), 48A (avaliacao na loja) e 49A (rastreamento da Apple).
  // Final na web: 48 (resultado), 48L (cadastro, so com pagamento), 49 (jogo do preco), 49B (preco revelado, no lugar da paywall; com pagamento, vai para a Cakto) e 50B (lojas, sem pagamento).
  TF.STEPS = [
    { id: 'welcome', code: '1', section: 'voce' },
    { id: 'name', code: '2', section: 'voce' },
    // /quiz2/: o mascote se apresenta logo depois da 1a pergunta (aqui, depois do nome; na entrada do anuncio, depois do objetivo).
    { id: 'tribu_oi', code: '2T', section: 'voce' },
    { id: 'goal', code: '4', section: 'corpo' },
    { id: 'tried_before', code: '5', section: 'corpo' },
    { id: 'motivation', code: '5A', section: 'corpo' },
    { id: 'gender', code: '6', section: 'corpo' },
    { id: 'birth_date', code: '7', section: 'corpo' },
    { id: 'pausa_medidas', code: '7P', section: 'corpo' },
    { id: 'height', code: '8', section: 'corpo' },
    { id: 'weight', code: '9', section: 'corpo' },
    { id: 'target_weight', code: '10', section: 'corpo', skip: (a) => a.goal === 'maintain_weight' || TF.isNoDeficitPhase(a) },
    { id: 'pace', code: '11', section: 'corpo', skip: (a) => !TF.hasWeightChange(a) },
    { id: 'yo_yo', code: '11A', section: 'corpo', skip: (a) => a.goal !== 'lose_weight' || TF.isNoDeficitPhase(a) },
    { id: 'projection', code: '12', section: 'corpo' },
    { id: 'score', code: '13', section: 'corpo' },
    { id: 'reviews', code: '14', section: 'corpo' },
    { id: 'acquisition', code: '14A', section: 'corpo' },
    { id: 'before_after', code: '14B', section: 'corpo' },
    { id: 'activity', code: '15', section: 'rotina' },
    { id: 'sleep', code: '16', section: 'rotina' },
    { id: 'level', code: '17', section: 'treino' },
    { id: 'pausa_nivel', code: '17P', section: 'treino' },
    { id: 'experience', code: '18', section: 'treino' },
    { id: 'equipment', code: '19', section: 'treino' },
    { id: 'bodyweight', code: '20', section: 'treino' },
    { id: 'pausa_exercicios', code: '20P', section: 'treino' },
    { id: 'days', code: '21', section: 'treino' },
    { id: 'duration', code: '22', section: 'treino' },
    { id: 'did_you_know_training', code: '23', section: 'treino' },
    { id: 'cardio', code: '24', section: 'treino' },
    { id: 'pain', code: '25', section: 'treino' },
    { id: 'health', code: '26', section: 'treino' },
    { id: 'focus', code: '27', section: 'treino' },
    { id: 'plan_setup', code: '28', section: 'treino' },
    { id: 'training_summary', code: '29', section: 'treino' },
    { id: 'meals', code: '30', section: 'alimentacao' },
    { id: 'diet', code: '31', section: 'alimentacao' },
    { id: 'allergies', code: '32', section: 'alimentacao' },
    { id: 'dislikes', code: '33', section: 'alimentacao' },
    { id: 'pausa_alimentos', code: '33P', section: 'alimentacao' },
    { id: 'meal_places', code: '34', section: 'alimentacao' },
    { id: 'cooking', code: '35', section: 'alimentacao', skip: (a) => TF.soComeFora(a) },
    { id: 'did_you_know_food', code: '36', section: 'alimentacao' },
    { id: 'kitchen', code: '37', section: 'alimentacao', skip: (a) => TF.comPadroes(a).cookingTime === 'none' },
    { id: 'household', code: '38', section: 'alimentacao', skip: (a) => TF.comPadroes(a).cookingTime === 'none' },
    { id: 'budget', code: '39', section: 'alimentacao' },
    { id: 'nutritionist', code: '40', section: 'alimentacao' },
    { id: 'supplements', code: '40A', section: 'alimentacao' },
    { id: 'energy', code: '41', section: 'alimentacao' },
    { id: 'energy_reveal', code: '41B', section: 'alimentacao' },
    { id: 'food_summary', code: '42', section: 'alimentacao' },
    { id: 'how_it_works', code: '43', section: 'plano' },
    { id: 'obstacle', code: '44', section: 'plano' },
    { id: 'commitment', code: '46', section: 'plano' },
    { id: 'building', code: '47', section: 'plano' },
    // /quiz2/: o contato vem antes do resumo final (o resumo completo e a recompensa depois do contato).
    { id: 'lead_form', code: '48L', section: 'plano', skip: () => !TF.PAGAMENTO_ATIVO },
    { id: 'plan_summary', code: '48', section: 'plano' },
    // Com TF.PAGAMENTO_ATIVO (preco.js): cadastro logo depois do resultado e antes do preco; da revelacao vai direto para a Cakto.
    // Com ele falso: sem cadastro, e depois do preco entra a tela das lojas.
    { id: 'value', code: '49', section: 'plano', skip: () => !TF.MOSTRAR_JOGO_PRECO },
    { id: 'price_reveal', code: '49B', section: 'plano' },
    { id: 'download', code: '50B', section: 'plano', skip: () => !!TF.PAGAMENTO_ATIVO },
  ];

  // Perguntas puladas por nao se aplicarem (so na web, 15/11/2026):
  // - "Tempo para cozinhar" (35): quem come so em restaurante/por quilo e/ou lanchonete/delivery;
  // - "Para quantas pessoas voce cozinha?" (38) e a cozinha (37, como no app): quem nao cozinha.
  // Valor padrao de quem pulou (so se a pessoa nao respondeu antes): cookingTime 'none' ("Nao cozinho") e
  // householdSize 1 ("So para mim"). Sao valores validos no web-lead e no perfil do app, e assim o app nao pede essas
  // respostas de novo no "complete seu perfil". Nenhum gerador (cardapio do site, app, e-mail de resumo) usa os dois.
  // comPadroes devolve uma copia; as respostas na memoria nao mudam.
  TF.soComeFora = (a) => a.mealLocations.length > 0 && a.mealLocations.every((c) => c === 'restaurant' || c === 'delivery');
  TF.comPadroes = (a) => {
    const r = { ...a };
    if (r.cookingTime == null && TF.soComeFora(r)) r.cookingTime = 'none';
    if (r.householdSize == null && r.cookingTime === 'none') r.householdSize = 1;
    return r;
  };

  // Entrada pelo anuncio (?entrada=objetivo, so na web): sem a tela de boas-vindas, o objetivo e a primeira tela e o
  // nome vem logo depois da "projection", na secao "Corpo" (a barra de progresso nao volta). Cada tela mantem o seu
  // code (step_number). O resto da ordem nao muda.
  TF.ordemEntradaObjetivo = (steps) => {
    const nome = { ...steps.find((s) => s.id === 'name'), section: 'corpo' };
    const oi = steps.find((s) => s.id === 'tribu_oi');
    const lista = steps.filter((s) => s.id !== 'welcome' && s.id !== 'name' && s.id !== 'tribu_oi');
    lista.splice(lista.findIndex((s) => s.id === 'projection') + 1, 0, nome);
    if (oi) lista.splice(lista.findIndex((s) => s.id === 'goal') + 1, 0, { ...oi, section: 'corpo' });
    return lista;
  };

  // ==== Só no /quiz2/ (15/11/2026): mascote, pausas, blocos da barra e preço novo ====
  // Nome provisório do mascote: troque só aqui.
  TF.MASCOTE_NOME = 'Tribu';
  TF.V2 = {
    // Apresentação depois da 1a pergunta: 3 falas; depois da última letra, 5 s para ler (botão Continuar que enche).
    oi: [`Oi, eu sou o ${TF.MASCOTE_NOME}.`, 'Em poucos minutos eu monto o seu treino e o seu cardápio, do seu jeito.', 'E tudo fica no app Tribbo Fit, no seu celular.'],
    pausaMedidas: 'Anotado. Agora as medidas, sem julgamento.',
    pausaNivel: {
      beginner: 'Seu treino começa leve e sobe junto com você.',
      intermediate: 'Seu treino já começa no seu ritmo e evolui junto com você.',
      advanced: 'Seu treino já começa puxado, do jeito que você está acostumado.',
    },
    pausaExercicios: 'Ótimo, já sei por onde começar.',
    // {itens}: os alimentos marcados na lista (o "Outro" digitado não entra: o cardápio só tira os da lista).
    pausaAlimentos: { com: 'Combinado: sem {itens} no seu cardápio.', nenhum: 'Combinado: nada fica de fora.', soOutro: 'Combinado: anotei o que você não come.' },
    continuar: 'Continuar',
    // Barra em 4 blocos (as seções do app agrupadas).
    blocos: [
      { nome: 'Você', secoes: ['voce', 'corpo', 'rotina'] },
      { nome: 'Treino', secoes: ['treino'] },
      { nome: 'Alimentação', secoes: ['alimentacao'] },
      { nome: 'Seu plano', secoes: ['plano'] },
    ],
    tudoPronto: 'Tudo pronto, {nome}!', tudoProntoSemNome: 'Tudo pronto!',
    preco: {
      // Cartoes: a esquerda o nome e, embaixo, o total cobrado; a direita o valor por dia (calculado no app.js). Nada de parcelas na tela.
      trimestral: 'Trimestral', mensalTotal: '{valor} por mês', trimestralTotal: '{valor} a cada 3 meses', anualTotal: '{valor} por ano',
      // Primeira tela do preco (sem rolar): titulo curto, previsao numa linha, planos, botao, confianca e prova.
      titulo: 'Seu plano está pronto', previsao: '{alvo} kg até {mes}',
      nota: '4,9', notaTxt: 'avaliações', notaAlt: 'Nota 4,9 de 5 nas avaliações', // App Store 4,86 (conferido em 25/11/2026)
      provaTitulo: 'Junte-se a mais de {n} pessoas', // {n}: o mesmo da tela de avaliações (reviews.peopleLabel)
      depoimentos: ['Carol B.', 'Lais M.', 'Caio T.'], // os 3 de reviewList que aparecem no preço (registro em docs/depoimentos.md)
      nuncaTitulo: 'Nunca mais', feitoTitulo: 'Personalizado pra você',
      recomendado: 'Recomendado para seu objetivo · economize {valor} por ano',
      garantia: '7 dias de garantia', seguro: 'Pagamento seguro pela Cakto', formas: 'Pix ou cartão',
      passosTitulo: 'Como funciona',
      passos: [['Efetue o pagamento', 'Pix ou cartão'], ['Receba o código', 'Por e-mail e WhatsApp'], ['Comece a usar o app', null]],
      // Black Friday do anual (BLACK em app.js): R$ 99,90 na oferta propria da Cakto (37fuap8) (sem cupom) ate 30/11 23:59.
      // Anual novo (ANUAL_NOVO em app.js, a partir de 01/12/2026 00:00): o selo no lugar do da Black, no mesmo estilo.
      economizeAnual: 'Economize {valor}',
      black: { faixa: 'Black Friday · termina 30/11 às 23h59', etiqueta: 'Black Friday · economize {valor}',
        dias: 'dias', dia: 'dia', horas: 'horas', min: 'min', seg: 'seg' },
      confiaLinha: 'Pix ou cartão\u00a0· Pagamento seguro\u00a0· 7 dias para pedir o reembolso',
      fundador: 'Fale com o fundador no WhatsApp',
    },
  };

  // Tela 1 do v3 (capa) e o objetivo do v3. Os mesmos valores do objetivo de hoje.
  // Repetido no #pre-obj do index.html (.t1b-*): mudou aqui, muda la.
  TF.TELA1B = {
    // Capa (tela 1 do v3, 30/11/2026): ja pergunta o sexo. Repetida no #pre-capa do index.html: mudou aqui, muda la.
    capa: {
      title: 'Seu plano pra chegar no corpo que você quer.',
      subtitle: 'Em poucos minutos, seu treino e seu cardápio prontos no app, feitos pro seu objetivo.', // 01/12/2026 (sem prometer data)
      itens: ['Mais disposição', 'Mais autoestima', 'Mais saúde'],
      // Beneficios de saude na capa, cada um com uma nota (1, 2, 3); as fontes ficam no rodape da pagina, em letra pequena
      // (regra do v3: nada de saude sem fonte na tela).
      fonte: '¹ Puetz e colegas, 2006. ² Spence e colegas, 2005. ³ Organização Mundial da Saúde, 2020. Estudos sobre os efeitos da atividade física.',
      opcoes: [{ value: 'female', label: 'Mulher', foto: 'assets/shape/shape_mulher_definida_capa.webp' }, { value: 'male', label: 'Homem', foto: 'assets/shape/shape_homem_definido_capa.webp' }],
      prefiro: { value: 'prefer_not_to_say', label: 'Prefiro não informar' },
    },
    pergunta: 'Qual é o seu objetivo?',
    // Emojis nos cartoes do objetivo (no lugar do icone de linha), como nas perguntas do v3.
    emojis: { lose_weight: '🔥', gain_muscle: '💪', maintain_weight: '✨', improve_health: '❤️' },
    // Foto do sexo escolhido na capa, da cintura para cima, a direita de cada cartao do objetivo (sem foto com "Prefiro nao informar").
    fotos: {
      female: { lose_weight: 'shape_mulher_magra', gain_muscle: 'shape_mulher_forte', maintain_weight: 'shape_mulher_definida', improve_health: 'base_mulher' },
      male: { lose_weight: 'shape_homem_seco', gain_muscle: 'shape_homem_grande', maintain_weight: 'shape_homem_definido', improve_health: 'base_homem' },
    },
    // Selo das lojas (rodape da capa e prova social). Notas em store_stats (Supabase) em 29/11/2026: App Store 4,87 (78
    // avaliacoes), Google Play 5,00 (32 avaliacoes, confirmada pelo Roberto). As duas a partir de 4,9: um texto so.
    selo: { nota: '4,9', notaTxt: 'App Store e Google Play', notaAlt: 'Nota 4,9 de 5 na App Store e no Google Play' },
    // So o texto muda; os valores gravados continuam lose_weight e maintain_weight (nenhum calculo novo).
    rotulos: { lose_weight: 'Emagrecer', maintain_weight: 'Definir o corpo' },
    descricoes: { maintain_weight: 'Perder gordura e ganhar massa' },
    // Nas telas seguintes do v3 (titulo do "ja tentou", previsao, resumo, preco e combinado).
    objetivoTxt: { lose_weight: 'emagrecer', maintain_weight: 'definir o corpo' },
    previsaoDefinir: 'Seu foco: definir o corpo com mais energia e disposição',
    tituloDefinir: '{nome}, seu plano para definir o corpo está pronto',
  };

  // Quiz v3, fase 1 (29/11/2026): textos, ordem das telas e telas novas em quiz2/v3.js, que so baixa para quem cai no v3.

  // ==== src/onboarding/answers.ts: emptyAnswers ====
  TF.emptyAnswers = () => ({
    fullName: '', displayName: '', termsAcceptedAt: null, educationalConsentAt: null, healthDataConsentAt: null,
    goal: null, triedBefore: null, mainMotivation: null, acquisitionSource: null, gender: null, birthDate: '',
    heightCm: null, weightKg: null, targetWeightKg: null, pace: null, targetDate: null, activityLevel: null,
    sleepGoalHours: 8, sleepMode: 'same', sleepSchedules: [], fitnessLevel: null, trainingExperience: null,
    equipment: null, bodyweightMoves: [], workoutDays: null, workoutDuration: null, doesCardio: null, cardioTypes: [],
    hasPain: null, injuries: [], injuryNote: '', conditions: [], healthClearanceAckAt: null, muscleFocus: [],
    planSetupChoice: null, mealCount: null, dietType: null, foodRestrictions: [], foodDislikes: [], foodDislikesNote: '',
    mealLocations: [], cookingTime: null, kitchenEquipment: [], householdSize: null, foodBudget: null, hasNutritionist: null,
    mealSetupChoice: null, supplementsUsage: null, calorieKnowledge: null, mainObstacle: null, commitmentSignedAt: null,
    targets: null,
    // Quiz v3: "o que e mais dificil" (training, food, both, consistency). So medicao no lead; no quiz atual fica null.
    mainDifficulty: null,
    // Quiz v3: "Qual e a sua meta de shape?". So nos eventos (meta_shape); nunca vai para o lead nem para o perfil.
    metaShape: null,
  });
  // src/onboarding/answers.ts: limites do nome
  TF.NAME_MIN = 2;
  TF.FULL_NAME_MAX = 60;
  TF.DISPLAY_NAME_MAX = 30;

  // ==== src/constants/profileOptions.ts: opcoes (mesmos codigos e mesmos textos) ====
  TF.GENDERS = [
    { value: 'female', label: 'Feminino' },
    { value: 'male', label: 'Masculino' },
    { value: 'prefer_not_to_say', label: 'Prefiro não informar' },
  ];
  TF.FITNESS_LEVELS = [
    { value: 'beginner', label: 'Iniciante', desc: 'Estou começando ou voltando depois de muito tempo' },
    { value: 'intermediate', label: 'Intermediário', desc: 'Treino com frequência e conheço os exercícios' },
    { value: 'advanced', label: 'Avançado', desc: 'Treino há anos e sigo uma rotina estruturada' },
  ];
  TF.EXPERIENCE_OPTIONS = [
    { value: 'never', label: 'Nunca treinei' },
    { value: 'less_6m', label: 'Menos de 6 meses' },
    { value: '6m_2y', label: 'De 6 meses a 2 anos' },
    { value: 'over_2y', label: 'Mais de 2 anos' },
  ];
  TF.EQUIPMENT_OPTIONS = [
    { value: 'full_gym', label: 'Academia completa', desc: 'Máquinas, halteres e barras' },
    { value: 'small_gym', label: 'Academia pequena ou de condomínio', desc: 'Alguns aparelhos e halteres' },
    { value: 'home', label: 'Em casa, com halteres ou elásticos', desc: 'Ou caneleiras e acessórios' },
    { value: 'bodyweight', label: 'Sem equipamento, só com o peso do corpo', desc: 'Em casa, no parque ou onde estiver' },
  ];
  TF.DAYS_OPTIONS = [
    { value: 2, label: '2 dias', desc: 'Ideal para começar' },
    { value: 3, label: '3 dias', desc: 'Frequência regular' },
    { value: 4, label: '4 dias', desc: 'Treino dedicado' },
    { value: 5, label: '5 dias', desc: 'Alta frequência' },
    { value: 6, label: '6 dias', desc: 'Máximo volume semanal' },
  ];
  TF.RESTRICTION_OPTIONS = [
    { value: 'none', label: 'Nenhuma' },
    { value: 'knee', label: 'Joelho' },
    { value: 'lower_back', label: 'Coluna lombar' },
    { value: 'shoulder', label: 'Ombro' },
    { value: 'hip', label: 'Quadril' },
    { value: 'surgery', label: 'Cirurgia nos últimos 6 meses' },
    { value: 'pregnant', label: 'Gestação' },
    { value: 'breastfeeding', label: 'Amamentação' },
    { value: 'heart_disease', label: 'Doença do coração' },
    { value: 'uncontrolled_hypertension', label: 'Pressão alta sem controle' },
    { value: 'acute_pain', label: 'Dor forte no momento' },
    { value: 'other', label: 'Outra' },
  ];
  TF.INJURY_CODES = ['knee', 'lower_back', 'shoulder', 'hip', 'other'];
  TF.HEALTH_CONDITION_CODES = ['surgery', 'heart_disease', 'uncontrolled_hypertension', 'acute_pain', 'pregnant', 'breastfeeding'];
  TF.restrictionLabel = (code) => TF.RESTRICTION_OPTIONS.find((o) => o.value === code)?.label ?? code;
  TF.FOCUS_OPTIONS = [
    { value: 'glutes_legs', label: 'Glúteos e pernas' },
    { value: 'core', label: 'Abdômen' },
    { value: 'back_biceps', label: 'Costas e bíceps' },
    { value: 'chest_triceps', label: 'Peito e tríceps' },
    { value: 'shoulders_arms', label: 'Ombros e braços' },
    { value: 'none', label: 'Corpo todo por igual' },
  ];
  TF.ACTIVITY_LEVEL_OPTIONS = [
    { value: 'sedentary', label: 'Pouco', desc: 'Passo a maior parte do dia sem me movimentar' },
    { value: 'light', label: 'Um pouco', desc: 'Caminho ou me exercito 1 a 2 vezes por semana' },
    { value: 'moderate', label: 'Bastante', desc: 'Me exercito de 3 a 5 vezes por semana' },
    { value: 'very_active', label: 'Muito', desc: 'Trabalho em pé ou me exercito quase todo dia' },
  ];
  TF.TRIED_BEFORE_OPTIONS = [
    { value: 'first', label: 'É a minha primeira vez', reaction: 'Ótimo começo. Com um plano feito para a sua rotina, fica muito mais fácil criar o hábito desde o início.' },
    { value: 'once_twice', label: 'Já tentei 1 ou 2 vezes', reaction: 'Isso é mais comum do que parece. Quase sempre o que faltou foi um plano que coubesse na sua rotina. Vamos montar o seu.' },
    { value: 'many', label: 'Já tentei várias vezes', reaction: 'Isso acontece com muita gente. Dietas e treinos genéricos raramente funcionam por muito tempo. Desta vez, o plano vai ser feito para você.' },
  ];
  TF.MOTIVATION_OPTIONS = [
    { value: 'energy', label: 'Ter mais disposição no dia a dia' },
    { value: 'body_confidence', label: 'Me sentir bem com o meu corpo' },
    { value: 'health', label: 'Cuidar da minha saúde' },
    { value: 'clothes', label: 'Usar as roupas que eu quero' },
    { value: 'self_confidence', label: 'Ter mais autoconfiança' },
    { value: 'special_occasion', label: 'Uma ocasião especial' },
  ];
  TF.PACE_OPTIONS = [
    { value: 'slow', label: 'Tranquilo', desc: 'Mais fácil de manter' },
    { value: 'recommended', label: 'Moderado', desc: 'Equilíbrio entre resultado e conforto' },
    { value: 'fast', label: 'Acelerado', desc: 'Exige mais disciplina' },
  ];
  TF.DOES_CARDIO_OPTIONS = [
    { value: 'no', label: 'Não faço' },
    { value: 'sometimes', label: 'Às vezes' },
    { value: 'regular', label: 'Regularmente' },
  ];
  TF.CARDIO_TYPE_OPTIONS = [
    { value: 'walk', label: 'Caminhada' },
    { value: 'run', label: 'Corrida' },
    { value: 'bike', label: 'Bike' },
    { value: 'dance', label: 'Dança ou aulas' },
    { value: 'swim', label: 'Natação' },
    { value: 'sports', label: 'Esportes' },
    { value: 'other', label: 'Outro' },
  ];
  TF.PLAN_SETUP_OPTIONS = [
    { value: 'ai', label: 'Monte para mim', desc: 'A IA cria um plano completo para o seu nível, sua rotina e seu objetivo' },
    { value: 'manual', label: 'Quero montar do meu jeito', desc: 'Escolha os exercícios na nossa biblioteca' },
    { value: 'pdf', label: 'Já tenho o treino do meu personal', desc: 'Você poderá importar o plano no app' },
  ];
  TF.MEAL_SETUP_OPTIONS = [
    { value: 'auto', label: 'Monte meu cardápio para mim', desc: 'Refeições prontas para o seu objetivo, com a comida do dia a dia' },
    { value: 'self', label: 'Eu mesmo monto', desc: 'Você escolhe o que come, e o app calcula a meta de cada refeição' },
    { value: 'nutritionist', label: 'Tenho o plano do meu nutricionista', desc: 'Envie o PDF ou a foto e acompanhe tudo no app' },
  ];
  TF.MEAL_COUNT_OPTIONS = [2, 3, 4, 5, 6, 7];
  TF.DIET_TYPE_OPTIONS = [
    { value: 'omnivore', label: 'Como de tudo' },
    { value: 'vegetarian', label: 'Vegetariana', desc: 'Sem carnes e peixes, com ovos e laticínios' },
    { value: 'vegan', label: 'Vegana', desc: 'Nenhum alimento de origem animal' },
    { value: 'pescatarian', label: 'Pescetariana', desc: 'Sem carnes, com peixes e frutos do mar' },
  ];
  TF.FOOD_RESTRICTION_OPTIONS = [
    { value: 'lactose', label: 'Lactose' },
    { value: 'gluten', label: 'Glúten' },
    { value: 'egg', label: 'Ovo' },
    { value: 'seafood', label: 'Frutos do mar' },
    { value: 'nuts', label: 'Amendoim e castanhas' },
    { value: 'none', label: 'Não tenho alergia' }, // 01/12/2026: era "Nenhuma" (mesmo valor)
  ];
  TF.FOOD_DISLIKE_OPTIONS = [
    { value: 'fish', label: 'Peixe' },
    { value: 'pork', label: 'Carne de porco' },
    { value: 'offal', label: 'Fígado e miúdos' },
    { value: 'okra', label: 'Quiabo' },
    { value: 'jilo', label: 'Jiló' },
    { value: 'eggplant', label: 'Berinjela' },
    { value: 'cilantro', label: 'Coentro' },
    { value: 'beet', label: 'Beterraba' },
    { value: 'other', label: 'Outro' },
    { value: 'none', label: 'Como de tudo' }, // 01/12/2026: era "Nenhum" (mesmo valor)
  ];
  TF.MEAL_LOCATION_OPTIONS = [
    { value: 'home', label: 'Em casa' },
    { value: 'packed', label: 'Levo marmita' },
    { value: 'restaurant', label: 'Restaurante ou por quilo' },
    { value: 'delivery', label: 'Lanchonete ou delivery' },
  ];
  TF.COOKING_TIME_OPTIONS = [
    { value: 'none', label: 'Não cozinho' },
    { value: '15', label: 'Até 15 minutos' },
    { value: '30', label: 'Até 30 minutos' },
    { value: 'no_rush', label: 'Gosto de cozinhar sem pressa' },
  ];
  TF.KITCHEN_OPTIONS = [
    { value: 'stove', label: 'Fogão' },
    { value: 'oven', label: 'Forno' },
    { value: 'air_fryer', label: 'Air fryer' },
    { value: 'microwave', label: 'Micro-ondas' },
    { value: 'blender', label: 'Liquidificador' },
  ];
  TF.HOUSEHOLD_OPTIONS = [
    { value: 1, label: 'Só para mim' },
    { value: 2, label: '2 pessoas' },
    { value: 3, label: '3 a 4 pessoas' },
    { value: 5, label: '5 ou mais' },
  ];
  TF.BUDGET_OPTIONS = [
    { value: 'economic', label: 'Econômico', desc: 'Prefiro opções mais baratas' },
    { value: 'moderate', label: 'Moderado' },
    { value: 'no_limit', label: 'Sem restrição' },
  ];
  TF.OBSTACLE_OPTIONS = [
    { value: 'time', label: 'Falta de tempo', reply: 'Seus treinos cabem no tempo que você tem, e o check-in leva 1 minuto.' },
    { value: 'motivation', label: 'Falta de motivação', reply: 'O Tribbo Score e os lembretes te ajudam a manter o ritmo, um dia de cada vez.' },
    { value: 'dont_know', label: 'Não saber o que fazer', reply: 'Seu plano mostra exatamente o que fazer em cada dia, com vídeo de cada exercício.' },
    { value: 'quit_before', label: 'Já desisti antes', reply: 'Desta vez o plano foi feito para a sua rotina, e o Coach te acompanha quando bater a vontade de parar.' },
    { value: 'money', label: 'Gastar muito', reply: 'Tudo o que você precisa em um só app, por menos de {daily} por dia.' },
    { value: 'forget', label: 'Esquecer ou deixar a rotina de lado', reply: 'Os lembretes te avisam na hora certa, e o check-in de 1 minuto mantém sua rotina no radar.' },
  ];
  TF.CALORIE_KNOWLEDGE_OPTIONS = [
    { value: 'yes', label: 'Sim' },
    { value: 'roughly', label: 'Mais ou menos' },
    { value: 'no_idea', label: 'Não faço ideia' },
  ];
  TF.optionLabel = (list, value) => list.find((o) => o.value === value)?.label ?? '';

  // ==== src/utils/goal.ts: GOAL_OPTIONS ====
  // (repetido em calculos.js, no bloco de goal.ts; este e o que a tela usa)
  TF.GOAL_CHOICES = [
    { value: 'lose_weight', label: 'Perder peso' },
    { value: 'gain_muscle', label: 'Ganhar massa muscular' },
    { value: 'maintain_weight', label: 'Manter meu peso' },
    { value: 'improve_health', label: 'Melhorar minha saúde e disposição' },
  ];

  // ==== src/onboarding/stepViewsExtra.tsx: ACQUISITION_OPTIONS (tela 14A) ====
  TF.ACQUISITION_OPTIONS = [
    { value: 'instagram', label: 'Instagram', icon: 'logo-instagram' },
    { value: 'tiktok', label: 'TikTok', icon: 'logo-tiktok' },
    { value: 'friend', label: 'Indicação de amigo ou familiar', icon: 'people-outline' },
    { value: 'ad', label: 'Anúncio', icon: 'megaphone-outline' },
    { value: 'store_search', label: 'Busca na App Store ou Google Play', icon: 'search-outline' },
    { value: 'youtube', label: 'YouTube', icon: 'logo-youtube' },
    { value: 'other', label: 'Outro', icon: 'ellipsis-horizontal-circle-outline' },
  ];

  // ==== Icones das opcoes ====
  TF.OPTION_ICONS = {
    // src/components/profileQuestions/questions.tsx
    goal: { lose_weight: 'trending-down-outline', gain_muscle: 'barbell-outline', maintain_weight: 'scale-outline', improve_health: 'heart-outline' },
    tried: { first: 'sparkles-outline', once_twice: 'repeat-outline', many: 'time-outline' },
    triedReaction: { first: 'flag-outline', once_twice: 'map-outline', many: 'shield-checkmark-outline' },
    motivation: { energy: 'flash-outline', body_confidence: 'body-outline', health: 'heart-outline', clothes: 'shirt-outline', self_confidence: 'sparkles-outline', special_occasion: 'gift-outline' },
    // src/components/profileQuestions/treinoQuestions.tsx
    level: { beginner: 'leaf-outline', intermediate: 'barbell-outline', advanced: 'trophy-outline' },
    equipment: { full_gym: 'barbell-outline', small_gym: 'business-outline', home: 'home-outline', bodyweight: 'body-outline' },
    cardio: { walk: 'mci:walk', run: 'mci:run', bike: 'mci:bike', dance: 'mci:music-note', swim: 'mci:swim', sports: 'mci:soccer', other: 'mci:dots-horizontal' },
    injury: { knee: 'mci:bone', lower_back: 'mci:human', shoulder: 'mci:arm-flex', hip: 'mci:human-handsdown', other: 'mci:dots-horizontal' },
    setup: { ai: 'sparkles-outline', manual: 'create-outline', pdf: 'document-text-outline' },
    // src/components/profileQuestions/alimentacaoQuestions.tsx
    diet: { omnivore: 'restaurant-outline', vegetarian: 'leaf-outline', vegan: 'flower-outline', pescatarian: 'fish-outline' },
    place: { home: 'home-outline', packed: 'bag-handle-outline', restaurant: 'storefront-outline', delivery: 'bicycle-outline' },
    cooking: { none: 'close-circle-outline', 15: 'timer-outline', 30: 'time-outline', no_rush: 'flame-outline' },
    kitchen: { stove: 'mci:stove', oven: 'mci:toaster-oven', air_fryer: 'mci:french-fries', microwave: 'mci:microwave', blender: 'mci:blender' },
    budget: { economic: 'wallet-outline', moderate: 'card-outline', no_limit: 'diamond-outline' },
    mealSetup: { auto: 'restaurant-outline', self: 'create-outline', nutritionist: 'document-text-outline' },
    // src/onboarding/stepViewsPlano.tsx
    obstacle: { time: 'time-outline', motivation: 'battery-half-outline', dont_know: 'help-circle-outline', quit_before: 'refresh-outline', money: 'wallet-outline', forget: 'notifications-off-outline' },
    obstacleReaction: { time: 'timer-outline', motivation: 'trending-up-outline', dont_know: 'list-outline', quit_before: 'chatbubbles-outline', money: 'pricetag-outline', forget: 'alarm-outline' },
  };

  // ==== Textos por tela ====
  TF.T = {
    // src/onboarding/stepViews.tsx
    welcome: { title: 'Queremos criar uma experiência personalizada para você!', subtitle: 'Responda as próximas perguntas para nos ajudar a criar seu plano.', button: 'Criar meu plano', cover: 'assets/foto_capa.webp' },
    consents: {
      title: 'Antes de começar', subtitle: 'O Tribbo Fit é um app de bem-estar. Para seguir, confirme:', button: 'Concordo e quero continuar', markAll: 'Marcar todos',
      terms: ['Li e aceito os', 'Termos de Uso', 'e a', 'Política de Privacidade'],
      educational: 'Entendo que o conteúdo é educativo e não substitui médico, nutricionista ou profissional de educação física. Sou responsável pelo uso que faço dele.',
      health: 'Autorizo o uso dos meus dados de saúde, como peso, sono e restrições, para personalizar meu plano.',
    },
    tried: { button: 'Vamos nessa', title: ['Você já tentou', 'antes?'] },
    yoYo: {
      title: 'Dietas restritivas costumam\ntrazer o peso de volta', subtitleMany: 'Por isso as outras tentativas não duraram. Desta vez é diferente.', button: 'Quero fazer diferente',
      legendRoutine: 'Com rotina', legendDiet: 'Dieta restritiva', body: 'Cortar demais funciona por pouco tempo. Mudanças graduais na rotina são as que ficam.',
      source: 'A variação frequente de peso foi associada a mais problemas no coração (Bangalore e colegas, New England Journal of Medicine, 2017).',
    },
    projection: {
      button: 'Quero ver meu plano', canReach: 'você pode chegar a', until: 'até', health: 'seu foco é mais saúde e disposição', maintain: ['Seu foco: manter', 'kg com mais energia e disposição'],
      banner1: 'Seu objetivo está ao seu alcance. Uma mudança gradual preserva a musculatura e melhora energia e humor.',
      banner2: 'Estimativa com base nas suas respostas. O resultado depende da sua rotina.',
    },
    score: {
      title: 'Você pode alcançar seus objetivos', button: 'Eu consigo', with: 'Com o Tribbo Fit', without: 'Sem rotina',
      item1: 'Desbloqueie suas conquistas', item2: 'Ative as notificações para lembrarmos você do que fazer', caption: 'Gráfico ilustrativo.', y: 'EVOLUÇÃO', x: 'SEMANAS',
    },
    reviews: { titleA: 'Mais de', titleB: 'pessoas', peopleLabel: '6 mil', subtitle: 'já começaram com o Tribbo Fit', button: 'Quero começar também' },
    // Reservas de src/onboarding/peopleCount.ts: PEOPLE_COUNT_FALLBACK. O app busca o numero no servidor; o quiz usa a reserva.
    peopleCount: 4000,
    // Os 4 depoimentos (Carol B., Lais M., Caio T. e Andre C.) foram validados por Roberto Rosa em 25/11/2026: clientes reais, com autorização (docs/depoimentos.md).
    reviewList: [
      { name: 'Carol B.', photo: 'assets/reviews/carol_b.webp', text: 'Agora consigo acompanhar minha evolução na academia e não fico mais com dúvida do movimento dos exercícios.' },
      { name: 'Lais M.', photo: 'assets/reviews/lais_m.webp', text: 'Muito bom para treinar e fazer dieta.' },
      { name: 'Caio T.', photo: 'assets/reviews/caio_t.webp', text: 'Aplicativo excelente, consigo manter minha rotina com mais facilidade.' },
      { name: 'Andre C.', photo: 'assets/reviews/andre_c.webp', text: 'Excelente app! O melhor que usei até agora!' },
    ],
    // src/onboarding/stepViewsExtra.tsx e src/onboarding/beforeAfter.ts
    acquisition: { title: 'Como você conheceu o Tribbo?' },
    beforeAfter: {
      title: 'Olha o antes e depois com o Tribbo Fit', disclaimer: 'Com autorização. Resultados individuais variam.',
      people: [
        { id: 'antonio', name: 'Antonio Roberto', city: 'São Paulo', uf: 'SP' },
        { id: 'daniel', name: 'Daniel Silva', city: 'Curitiba', uf: 'PR' },
        { id: 'jessica', name: 'Jessica Pires', city: 'Salvador', uf: 'BA' },
      ],
    },
    // src/components/profileQuestions/questions.tsx
    name: { title: 'Qual é o seu nome?', label: 'Nome e sobrenome', reloaded: 'A página recarregou. Confirme seu nome para continuar de onde parou.' },
    // subtitle: so enquanto a pessoa ainda nao disse o nome (app.js, Goal). Repetido no #pre-obj do index.html: mudou aqui, muda la.
    goal: { title: 'qual é o seu principal objetivo?', subtitle: 'Responda e receba seu plano de treino e alimentação. Leva poucos minutos.' },
    triedTitle: { lose_weight: 'perder peso', gain_muscle: 'ganhar massa', maintain_weight: 'manter o peso', improve_health: 'cuidar da saúde' },
    motivation: { title: 'Qual é o seu principal motivo?' },
    gender: { title: 'Como você se identifica?', subtitle: 'Usamos isso para calcular quanta energia seu corpo precisa.', note: 'Vamos usar uma média nos cálculos.' },
    birth: { title: 'Qual é a sua data de nascimento?', subtitle: 'A idade muda o quanto seu corpo gasta de energia.', underage: 'Por enquanto, o Tribbo Fit é para pessoas a partir de 18 anos.' },
    height: { title: 'Qual é a sua altura?' },
    weight: { title: 'Qual é o seu peso atual?', subtitle: 'Sem julgamentos. É só o ponto de partida.', bmiTitle: 'Seu IMC é de',
      // So na web: trava de dados impossiveis (IMC fora de 13 a 70)
      impossible: 'Confira seu peso e sua altura. Esse peso não é possível para a sua altura.' },
    bmiMessage: {
      below: 'Seu plano vai priorizar força e energia, no ritmo certo para você.',
      healthy: 'Você está numa faixa saudável. Agora é cuidar da rotina para ganhar ainda mais disposição.',
      above: 'Pequenas mudanças na rotina já fazem diferença. Vamos juntos, um passo de cada vez.',
      well_above: 'Cada passo conta. Seu plano começa no seu ritmo, sem pressa e sem cobrança.',
    },
    target: {
      title: 'Qual peso você quer alcançar?', keep: 'Quero manter meu peso atual', loseA: 'Você vai perder', loseB: 'do seu peso', gainA: 'Você vai ganhar', bmi: 'Seu IMC na meta:',
      gainMsg: 'Com treino e alimentação certos, esse ganho vem em músculo.', bigMsg: 'Uma meta ambiciosa. Vamos chegar lá em etapas.', okMsg: 'Uma meta realista, que já traz benefícios para a saúde.',
      belowA: 'Esse peso fica abaixo da faixa saudável para a sua altura. Escolha um valor a partir de', wrongLose: 'Para perder peso, a meta precisa ser menor que o peso atual.', wrongGain: 'Para ganhar massa, a meta precisa ser maior que o peso atual.',
      // So na web: trava de dados impossiveis (IMC da meta fora de 13 a 70)
      impossible: 'Confira sua meta. Esse peso não é possível para a sua altura.',
    },
    pace: {
      title: 'Em que ritmo você quer chegar lá?', custom: 'Escolher minha data', badge: 'Recomendado', perWeek: 'kg por semana', inDays: 'em', days: 'dias',
      unsafeA: 'Essa data exige mais de 1% do seu peso por semana. A data segura mais próxima é', use: 'Usar', reference: 'Referência: Helms e colegas, 2014.',
      // So na web: data escolhida a mao com mais de 3 anos
      tooFar: 'Confira a data. Escolha uma data em até 3 anos.',
    },
    activity: { title: 'Quanto você se movimenta no dia a dia?' },
    sleep: {
      title: 'Como é o seu sono?', goal: 'Quantas horas você quer dormir?', goalNote: 'A maioria dos adultos precisa de 7 a 9 horas.', weekdays: 'Segunda a sexta', weekend: 'Sábado e domingo', switch: 'Fim de semana diferente', custom: 'Personalizar por dia',
      tip: 'Dica: acordar em horários parecidos todos os dias ajuda seu corpo a descansar melhor.', tap: 'Toque em um dia para ajustar.', same: 'Usar o mesmo horário todos os dias',
      // src/components/profileQuestions/SleepWeekEditor.tsx
      bedtime: 'Dormir', waketime: 'Acordar', ofSleep: 'de sono', vs: { below: 'abaixo da meta', on_goal: 'na meta', above: 'acima da meta' }, uncovered: 'Sem horário:', add: 'Adicionar horário para esses dias',
      dayNames: ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'],
    },
    // src/components/profileQuestions/treinoQuestions.tsx
    level: { title: 'Como você descreve seu nível na musculação?', subtitle: 'Treino com pesos, aparelhos ou com o peso do corpo.' },
    experience: { title: 'Há quanto tempo você treina musculação?', reaction: 'Perfeito. Seu plano começa do básico, com exercícios simples e um vídeo de cada movimento.' },
    equipment: { title: 'Onde você vai treinar?' },
    bodyweight: {
      title: 'Quais destes exercícios você já consegue fazer?', subtitle: 'Pode marcar mais de um.', reaction: 'Sem problema. Vamos usar versões adaptadas, e você evolui no seu ritmo.',
      moves: [{ value: 'squat', label: 'Agachamento' }, { value: 'push_up', label: 'Flexão de braço', desc: 'Vale com os joelhos no chão' }, { value: 'pull_up', label: 'Barra fixa' }, { value: 'none', label: 'Nenhum ainda' }],
    },
    days: { title: 'Quantos dias por semana você consegue treinar?', subtitle: 'Pense na sua rotina real. Constância vale mais do que intensidade.', warning: 'Para quem está começando, 3 a 4 dias de musculação trazem o melhor resultado. Nos outros dias, incluímos cardio para acelerar seu progresso.' },
    duration: { title: 'Quanto tempo você tem para cada treino?', sub: ['Para o nível', 'recomendamos'], badge: 'Recomendado para você', desc: 'Ideal para o seu nível', options: [30, 45, 60, 90], levels: { beginner: 'iniciante', intermediate: 'intermediário', advanced: 'avançado' } },
    cardio: { title: 'Você faz algum exercício aeróbico?', subtitle: 'Como caminhada, corrida ou bike.', which: 'Qual?' },
    pain: {
      title: 'Você sente alguma dor ou tem alguma lesão?', no: 'Não', yes: 'Sim', where: 'Onde?', placeholder: 'Conte em poucas palavras',
      reaction: 'Vamos adaptar seu treino, não parar. Exercícios bem escolhidos ajudam na recuperação.', front: 'Frente', back: 'Costas',
    },
    health: {
      title: 'Alguma dessas situações se aplica a você hoje?', subtitle: 'Pode marcar mais de uma.',
      breastfeeding: 'Durante a amamentação, suas metas de alimentação não terão déficit de calorias. Converse com seu médico sobre o treino.',
      breastfeedingLose: 'Durante a amamentação, sua meta de calorias vai ficar igual ao que o seu corpo gasta, sem redução para perder peso. Quando essa fase passar, é só atualizar no Perfil. Converse com seu médico sobre o treino.',
      pregnantLose: 'Durante a gestação, sua meta de calorias vai ficar igual ao que o seu corpo gasta, sem redução para perder peso. Quando essa fase passar, é só atualizar no Perfil.',
    },
    focus: { title: 'Quer dar atenção especial a alguma parte do corpo?', subtitle: 'Pode marcar mais de uma.' },
    setup: { title: 'Como você quer montar seu treino?', locked: 'Indisponível para o seu quadro de saúde', badge: 'Recomendado' },
    // src/components/HealthClearanceSheets.tsx
    sheets: {
      ackTitle: 'Por segurança, fale com seu médico',
      ackBody: 'Com essa condição, o ideal é treinar com orientação de um médico ou profissional de educação física. Por isso, o plano de treino com IA fica indisponível para você. Você ainda pode montar seu treino ou importar o plano do seu profissional, e usar todo o restante do app.',
      ackButton: 'Entendi',
      lockedTitle: 'Plano com IA indisponível',
      lockedBody: 'Pelas suas respostas sobre saúde, o recomendado é treinar com orientação profissional. Você pode montar seu treino ou importar o plano do seu profissional. Se sua situação mudou, atualize suas respostas no Perfil.',
      lockedManual: 'Montar manualmente', lockedImport: 'Importar plano do profissional', lockedUpdate: 'Atualizar minhas respostas',
    },
    // src/onboarding/stepViews.tsx: confirmThen
    confirm: { fix: 'Corrigir', ok: 'Confirmar' },
    // src/onboarding/educational.ts
    edu: {
      button: 'Faz sentido',
      lose: { title: 'Musculação também emagrece', text: 'Músculo gasta energia até em repouso. Treinar força ajuda a perder gordura sem perder firmeza.', source: 'Fontes: Westcott, 2012; Colégio Americano de Medicina do Esporte (ACSM), 2026.', image: 'assets/edu/edu_perder_peso.webp', ratio: 1029 / 1372 },
      gain: { title: 'Não precisa treinar todo dia para crescer', text: 'Trabalhar cada músculo 2 vezes por semana já traz resultado. O descanso também faz o músculo crescer.', source: 'Fontes: Schoenfeld e colegas, 2016; Colégio Americano de Medicina do Esporte (ACSM), 2026.', image: 'assets/edu/edu_ganhar_massa.webp', ratio: 1029 / 1372 },
      health: { title: 'Poucos minutos já fazem diferença', text: 'Treinos curtos, feitos com constância, já melhoram força, disposição e saúde.', source: 'Fontes: Organização Mundial da Saúde, 2020; Colégio Americano de Medicina do Esporte (ACSM), 2026.', image: 'assets/edu/edu_saude.webp', ratio: 1029 / 1372 },
      muscle: { title: 'Comer pouco demais faz você perder músculo', text: 'A partir dos 30 anos, o corpo perde de 3% a 8% de músculo por década. Dietas muito restritivas aceleram essa perda e aumentam a flacidez. Para ganhar firmeza e definição, o corpo precisa de proteína ao longo do dia, sono de qualidade e treino. Uma única noite mal dormida já reduz em 18% a construção de músculo. É a rotina inteira que constrói o resultado.', source: 'Fontes: Volpi e colegas, 2004 · Morton e colegas, 2018 · Lamon e colegas, 2021 · ACSM, 2026.', image: 'assets/edu/edu_musculo.webp', ratio: 1029 / 823 },
    },
    // src/onboarding/stepViewsTreino.tsx
    trainingSummary: {
      title: 'Entendi seu treino', button: 'Esse é o meu treino', buttonManual: 'Continuar', perWeek: 'treinos por semana', locked: 'Ficha completa no seu plano', lockedManual: 'Exemplo de treino para o seu perfil',
      sets: 'séries', reps: 'repetições', protect: 'Adaptado para proteger seu', care: 'Cuidado com', noneInjury: 'Nenhuma', wholeBody: 'Corpo todo por igual', otherRegion: 'a região informada',
      rows: { level: 'Nível', place: 'Onde você treina', days: 'Dias por semana', duration: 'Duração do treino', focus: 'Foco', pain: 'Dores ou lesões' }, unanswered: 'Não respondido',
    },
    // src/onboarding/AdjustAnswers.tsx
    adjust: { button: 'Ajustar minhas respostas', title: 'Suas respostas' },
    // src/components/profileQuestions/alimentacaoQuestions.tsx
    meals: { title: 'Quantas refeições você costuma fazer por dia?', subtitle: 'Contando café da manhã, almoço, jantar e lanches.', unit: 'refeições' },
    diet: { title: 'Como é a sua alimentação?' },
    allergies: { title: 'Você tem alguma alergia ou intolerância alimentar?', subtitle: 'Pode marcar mais de uma.', note: 'Vamos evitar esses alimentos nas suas sugestões. Confira sempre o rótulo dos produtos.' },
    dislikes: { title: 'Tem algum alimento que você\nnão come de jeito nenhum?', subtitle: 'Pode marcar mais de um.', placeholder: 'Qual alimento?', skip: 'Pular' },
    places: { title: 'Onde você costuma fazer suas refeições?', subtitle: 'Pode marcar mais de um.' },
    cooking: { title: 'Quanto tempo você tem para cozinhar?' },
    kitchen: { title: 'O que você tem na sua cozinha?', subtitle: 'Pode marcar mais de um.', all: 'Tenho todos' },
    household: { title: 'Para quantas pessoas você cozinha?', subtitle: 'Ajuda a montar sua lista de compras.' },
    budget: { title: 'Como é o seu orçamento com comida?', reaction: 'Comer bem não precisa ser caro: arroz, feijão, ovo, frango, legumes e frutas da estação estão entre os alimentos mais completos e acessíveis.', source: 'Fonte: Guia Alimentar para a População Brasileira.' },
    mealSetup: { title: 'Como você quer montar suas refeições?', badge: 'Recomendado' },
    supplements: {
      title: 'Você toma algum suplemento ou\nmedicamento todos os dias?', reaction: 'Você poderá cadastrar e receber lembretes nos horários certos.',
      options: [{ value: 'supplements', label: 'Sim, suplementos', icon: 'flask-outline' }, { value: 'medications', label: 'Sim, medicamentos', icon: 'medkit-outline' }, { value: 'both', label: 'Os dois', icon: 'layers-outline' }, { value: 'none', label: 'Não', icon: 'close-circle-outline' }],
      short: { none: 'Não tomo', supplements: 'Suplementos', medications: 'Medicamentos', both: 'Suplementos e medicamentos' },
    },
    // src/onboarding/stepViewsAlimentacao.tsx
    energy: {
      title: 'Você sabe quantas calorias\nseu corpo gasta por dia?', button: 'Quero ver o meu', cardTitle: 'Seu corpo gasta energia o tempo todo', about: 'cerca de', caption: 'Médias para adultos.',
      parts: [
        { label: 'Em repouso', share: 0.7, note: 'respirar, pensar, o coração bater', color: '#8FD9AE' },
        { label: 'Digestão', share: 0.1, color: '#A78BFA' },
        { label: 'Movimento e treino', share: 0.2, color: '#3B82F6' },
      ],
      closing: {
        lose_weight: 'Comendo um pouco menos do que gasta, seu corpo usa a gordura guardada.',
        gain_muscle: 'Comendo um pouco mais, junto com o treino, a energia vira músculo.',
        maintain_weight: 'Comendo perto do que gasta, seu peso e sua energia ficam estáveis.',
        improve_health: 'Comendo perto do que gasta, seu peso e sua energia ficam estáveis.',
      },
      closingPregnant: 'Durante a gestação, comer o que seu corpo gasta mantém sua energia em dia.',
      closingBreastfeeding: 'Durante a amamentação, comer o que seu corpo gasta mantém sua energia em dia.',
    },
    reveal: {
      title: 'Suas metas de alimentação estão prontas', button: 'Quero essas metas', spend: 'Seu corpo gasta cerca de', basis: 'Com base no seu corpo e na sua rotina', goalPrefix: 'Sua meta:', water: 'Água', litersDay: 'L por dia',
      cups: 'copos de 250 ml', every: ['1 a cada', 'das', 'às'], how: 'Como calculamos', reach: 'Para chegar a', keep: 'Para manter', health: 'Para cuidar da sua saúde', pregnant: 'Durante a gestação', breast: 'Durante a amamentação',
      same: 'Igual ao seu gasto', samePhaseLose: 'Igual ao seu gasto. Nesta fase, não reduzimos calorias para perder peso.', samePhase: 'Igual ao seu gasto. Nessa fase, suas metas não terão redução de calorias.',
      lessA: 'kcal a menos que o seu gasto', moreA: 'kcal a mais que o seu gasto', below: 'abaixo', above: 'acima', protein: 'Proteína', carbs: 'Carboidratos', fat: 'Gorduras',
      howTitle: 'Como calculamos', howClose: 'Entendi',
      howItems: [
        ['flame-outline', 'Gasto do dia: fórmula de Mifflin-St Jeor, com o seu peso, altura, idade e sexo, multiplicada pelo seu nível de atividade. Numa revisão da Academy of Nutrition and Dietetics, foi a fórmula mais precisa para estimar o gasto em repouso (Frankenfield e colegas, 2005).'],
        ['locate-outline', 'Meta: parte do gasto e segue o ritmo que você escolheu. Nunca fica abaixo do que o seu corpo gasta em repouso.'],
        ['nutrition-outline', 'Macros: proteína de 1,6 g por kg (2,0 g para ganhar massa), gorduras em 25% das calorias e carboidratos no restante.'],
        ['water-outline', 'Água: 35 ml por kg, com mínimo de 2 L para mulheres e 2,5 L para homens (Autoridade Europeia de Segurança Alimentar, 2010), mais a reposição do treino recomendada pelo Colégio Americano de Medicina do Esporte (2007).'],
      ],
    },
    foodSummary: {
      button: 'Esse é o meu dia', titleAuto: 'Seu cardápio está pronto', subtitleAuto: 'Montado para o seu objetivo, com a comida que você já come', titleOther: 'Montamos o seu dia de alimentação',
      drink: ['Beber', 'L de água', 'por dia'], consume: ['Consumir', 'kcal', 'por dia'], yourMeals: 'Suas refeições', mealsNote: 'Horários sugeridos pela sua rotina de sono', plateTitle: 'Como montar seu prato', nutritionist: 'Você vai importar o plano do seu nutricionista.',
      lockedNote: 'Os outros dias ficam disponíveis quando você começar seu plano.', kcalProtein: ['kcal ·', 'g de proteína'],
      plateNames: ['Legumes e\nverduras', 'Carboidrato', 'Proteína'],
      placeShort: { home: 'em casa', packed: 'marmita', restaurant: 'restaurante ou por quilo', delivery: 'lanchonete ou delivery' },
      rows: { setup: 'Como montar as refeições', meals: 'Refeições por dia', diet: 'Tipo de alimentação', allergies: 'Alergias e intolerâncias', dislikes: 'Alimentos que não come', places: 'Onde come', cooking: 'Tempo para cozinhar', budget: 'Orçamento' },
      none: 'Nenhuma', noneM: 'Nenhum',
    },
    // Desenho e rotulos do prato: src/onboarding/stepViewsAlimentacao.tsx (PLATES); textos em calculos.js (plates.ts).
    plates: {
      standard: {
        meat: { src: 'assets/pratos/prato_padrao.webp', lines: [[53, 8, 42, 92], [47.8, 50, 93, 53]], labels: [{ left: '12%', top: '42%' }, { right: '9%', top: '28%' }, { right: '13%', top: '66%' }] },
        veg: { src: 'assets/pratos/prato_padrao_veg.webp', lines: [[51, 6, 48, 94], [49.5, 51, 94, 52]], labels: [{ left: '12%', top: '42%' }, { right: '9%', top: '26%' }, { right: '12%', top: '66%' }] },
      },
      athlete: {
        meat: { src: 'assets/pratos/prato_massa.webp', lines: [[48, 57, 51, 6], [48, 57, 8, 72], [48, 57, 94, 62]], labels: [{ left: '14%', top: '30%' }, { right: '12%', top: '28%' }, { left: '38%', top: '72%' }] },
        veg: { src: 'assets/pratos/prato_massa_veg.webp', lines: [[50, 52, 51, 6], [50, 52, 35, 92], [50, 52, 94, 55]], labels: [{ left: '10%', top: '45%' }, { right: '10%', top: '25%' }, { right: '14%', top: '68%' }] },
      },
    },
    // src/onboarding/stepViewsPlano.tsx
    howItWorks: {
      title: 'Como o Tribbo Fit funciona no seu dia', subtitle: 'Treino, alimentação, sono e hidratação, tudo junto', button: 'Vamos começar',
      moments: [
        { when: 'Manhã', text: 'Check-in do dia em 1 minuto', icon: 'sunny-outline' },
        { when: 'Nas refeições', text: 'Registre o que comeu com uma foto', image: 'assets/registro_cal.webp' },
        { when: 'No treino', text: 'Vídeo de cada exercício, no seu nível', icon: 'barbell-outline', gif: 'Agachamento livre (peso do corpo)' },
        { when: 'À noite', text: 'Veja seu Tribbo Score e sua evolução', rise: true },
        { when: 'Lembretes inteligentes', text: 'Te avisamos na hora certa', icon: 'notifications-outline', reminders: true },
      ],
      reminders: [['checkmark-done-outline', 'Check-in'], ['water-outline', 'Água'], ['restaurant-outline', 'Refeições'], ['barbell-outline', 'Treino'], ['medkit-outline', 'Remédios']],
    },
    obstacle: { title: 'O que mais pode te atrapalhar desta vez?' },
    notifications: {
      titleForget: 'Vamos te lembrar na hora certa', title: 'Quer lembretes na hora certa?', subtitle: 'Constância é o que traz resultado, e os lembretes ajudam a manter sua rotina. Você escolhe o que recebe e muda quando quiser no Perfil.',
      activate: 'Ativar lembretes', later: 'Agora não', app: 'Tribbo Fit', now: 'agora', push: ['Hora da água: um copo agora e você fica mais perto da sua meta de', 'L'],
    },
    commitment: {
      title: 'Topa fazer o que for preciso pelo seu objetivo?', body: ['Eu', 'assumo um compromisso comigo: cuidar da minha rotina, um dia de cada vez, e fazer o que for preciso para chegar ao meu objetivo.'],
      hint: 'Toque e segure o logo do Tribbo Fit para assumir seu compromisso', hold: 'Segure firme', almost: 'Quase lá', done: 'Compromisso assumido',
    },
    building: {
      calc: 'Calculando suas metas de calorias', workoutSerious: 'Preparando seu treino', workout: 'Escolhendo exercícios para o seu nível', adapt: 'Adaptando ao cuidado com', meals: 'Preparando sugestões de refeições', day: 'Organizando o seu dia', ready: 'Tudo pronto!',
    },
    summary: {
      button: 'Quero meu plano', ready: 'seu plano está pronto', readyNoName: 'Seu plano está pronto', noPlan: 'tudo pronto para começar', noPlanNoName: 'Tudo pronto para começar',
      yourTraining: 'Seu treino', manual: 'Você vai montar seu treino na biblioteca de exercícios', other: 'Monte seu treino ou importe o do seu profissional', perWeek: 'x por semana', food: 'Alimentação', kcalDay: 'kcal por dia', todayMenu: 'Hoje no seu cardápio',
      waterLabel: 'de água por dia', sleepLabel: ['de sono, dormindo às'], benefits: 'Benefícios do seu plano', basis: 'Baseado nas diretrizes do ACSM (2026) e no Guia Alimentar para a População Brasileira.',
      wholeBody: 'Corpo inteiro', goalRow: 'Objetivo', goalReach: ['Chegar a', 'kg até'], goalHealth: 'Cuidar da saúde e da disposição', goalKeep: ['Manter', 'kg com mais energia'],
      rows: { weight: 'Peso atual', days: 'Dias por semana', duration: 'Duração do treino', focus: 'Foco', meals: 'Refeições por dia', supplements: 'Suplementos e remédios', sleep: 'Sono' },
    },
    // So na web: fim do funil (48 "plano pronto" e 49B preco). Vende o resultado e a solucao da dor; funcoes do app
    // so como prova, embaixo de cada beneficio. {kg}, {min} e {nome} sao trocados no app.js.
    fim: {
      // Fim do funil na web (prototipo aprovado em 12/11/2026: Main, Preco e PrecoOferta). Passo 1 = plano pronto, 2 = preco.
      step: 'Passo {n} de 2',
      // 48: plano pronto. Titulo por objetivo; sem nome, comeca em "Seu plano".
      badge: 'Feito com as suas respostas',
      title: {
        lose: '{nome}, seu plano de emagrecimento está pronto',
        gain: '{nome}, seu plano para ganhar massa está pronto',
        keep: '{nome}, seu plano para manter seu peso está pronto',
        health: '{nome}, seu plano para ter mais saúde está pronto',
      },
      // 48: subtitulo com o desejo da pessoa (mainMotivation)
      desire: {
        energy: 'Para você acordar com disposição e chegar ao fim do dia com energia.',
        body_confidence: 'Para você se olhar no espelho e gostar do que vê.',
        health: 'Para você cuidar da sua saúde com uma rotina que dura.',
        clothes: 'Para você usar as roupas que quer e se sentir bem nelas.',
        clothesLose: 'Para você voltar a caber nas suas roupas.',
        self_confidence: 'Para você ganhar confiança, um passo de cada vez.',
        special_occasion: 'Para você chegar bem no seu grande dia.',
      },
      forecast: { title: 'Sua previsão', now: 'Hoje', reachA: 'Seguindo o plano, você pode chegar aos', reachB: 'por volta de', estimate: 'Estimativa. O resultado depende da sua rotina.' },
      food: {
        title: 'Sua alimentação', emoji: '🍽️',
        stats: { kcal: 'por dia', protein: 'de proteína', carbs: 'de carboidrato', fat: 'de gordura', water: 'de água', meals: 'refeições', mealsSub: 'por dia' },
        parts: { veg: 'Legumes', carb: 'Carboidratos', protein: 'Proteína' },
        plateTitle: 'Um prato do seu plano', photoNote: 'Foto ilustrativa',
        macros: { kcal: 'kcal', protein: 'proteína', carbs: 'carboidrato', fat: 'gordura' },
        swap: 'Não curtiu algum alimento? Troque ou gere um novo cardápio no app.',
        weekTitle: 'Sua semana', weekLocked: 'Os outros {n} dias da semana estão guardados no app',
        self: 'Você monta suas refeições no app, com as metas de calorias e proteína de cada uma.',
        nutritionist: 'Você importa o plano do seu nutricionista no app e acompanha cada refeição.',
      },
      training: { title: 'Seu treino', emoji: '🏋️', name: 'Treino', kcal: '🔥 gasto estimado de {kcal} kcal', locked: 'Guardado no app', own: 'Você monta o seu treino no app ou importa o do seu profissional.' },
      adjust: 'Ajustar minhas respostas',
      button: 'Quero meu plano',
      // 49B: preco
      price: {
        title: {
          lose: 'Seu plano para perder {kg} kg está pronto',
          gain: 'Seu plano para ganhar {kg} kg está pronto',
          keep: 'Seu plano para manter seu peso está pronto',
          health: 'Seu plano para ter mais saúde está pronto',
          ready: 'Seu plano está pronto', // perder ou ganhar menos de 1 kg
        },
        subtitle: 'Tudo no app Tribbo Fit, pra você seguir dia\u00a0a\u00a0dia.', // \u00a0: "dia a dia" nunca quebra
        phoneAlt: 'O app Tribbo Fit no celular: refeição registrada, treino montado e treino guiado',
        // Faixa preta da oferta: o titulo aparece em maiusculas pelo CSS. day/days: "Termina em 1 dia", "Termina em 2 dias".
        band: { title: 'Oferta especial', off: '{pct}% OFF', line: '1º mês por {preco}', ends: 'Termina em', day: 'dia', days: 'dias', hours: 'horas', min: 'min', sec: 'seg' },
        choose: 'Escolha seu plano', annual: 'Anual', monthly: 'Mensal', perYear: 'por ano', perMonth: 'por mês', perMonthShort: '/mês',
        noCommitment: 'Sem fidelidade', offerTag: '{pct}% OFF no 1º mês', firstMonth: 'no 1º mês', then: 'depois',
        // Cartoes com o preco por dia em destaque (prototipo 5, PrecoRevisado, 13/11/2026). Valores de quiz/preco.js.
        cheaperCash: '{pct}% mais barato à vista', perDay: 'por dia', annualCash: '{anual} à vista', annualCard: 'ou {n}x de {parcela} no cartão',
        monthlyPrice: '{mensal} por mês', monthlyHow: 'Sem fidelidade · Pix Automático ou cartão',
        // Selo de compra segura (desenho nosso, sem certificadora) e o aviso do CPF, embaixo do botao.
        // Linha logo acima do botao: o e-mail que vai para a Cakto (o codigo de login chega nele) e o "corrigir".
        access: 'Seu acesso vai para:', accessWhats: 'WhatsApp:', fix: 'corrigir', save: 'Salvar', saving: 'Salvando...', accessLabel: 'E-mail para receber o seu acesso',
        secure: 'Compra segura', secureSub: 'Pix ou cartão pela Cakto · 7 dias de garantia', cpf: 'A Cakto vai pedir seu CPF.',
        buttonOffer: 'Começar por {preco}',
        // Linha embaixo do botao, pelo plano marcado: a renovacao, numa linha so (renova pelo preco da compra: conferido na Cakto em 24/11/2026).
        todayAnnual: 'Renova a cada 12 meses pelo mesmo valor. Cancele quando quiser.',
        todayMonthly: 'Renova todo mês. Cancele quando quiser.',
        todayQuarterly: 'Renova a cada 3 meses. Cancele quando quiser.',
        todayOffer: '{oferta} no 1º mês, depois {mensal} · cancele quando quiser',
        get: {
          title: 'O que você recebe no app',
          items: [
            ['🥗', 'Cardápio do dia', 'Com as porções certas pra sua meta.'],
            ['🏋️', 'Treinos da semana prontos', 'Demonstração de cada exercício e controle de carga.'],
            ['🤖', 'Um assistente com IA', 'Te acompanha, responde dúvidas e manda lembretes.'],
            ['📸', 'Registre suas refeições em segundos', 'Por foto, voz, texto ou código de barras, e veja as calorias na hora.'],
            ['💧', 'Controle de hidratação', 'Sua meta de água do dia e lembrete pra beber água.'],
            ['📈', 'Acompanhe sua evolução', 'Progressão de carga, seus resultados do dia a dia e onde dá pra melhorar.'],
            ['🔄', 'Troca de alimentos', 'Não gostou? Troca mantendo as calorias.'],
            // Daqui para baixo não aparece: a tela mostra os 7 primeiros.
            ['💊', 'Lembrete dos seus suplementos', 'Avisa a hora de tomar e você marca que tomou.'],
            ['🎯', 'Gere novos planos quando quiser', 'Mudou o objetivo? Crie uma nova ficha de treino e um novo plano alimentar no app.'],
            ['👥', 'Comunidade com o fundador', 'Contato direto com quem faz o app.'],
          ],
        },
        never: {
          title: 'Nunca mais',
          items: ['Chegar na academia sem saber o que treinar', 'Comer sem saber quanto está comendo', 'Treinar sem saber se está evoluindo', 'Largar tudo na segunda semana'],
        },
        // Bloco escuro: 3 linhas com as respostas da pessoa (triedBefore, mainObstacle, mainMotivation + meta).
        told: {
          title: 'Personalizado para você',
          tried: {
            again: ['Você já tentou outras vezes', 'Agora o assistente te acompanha e te lembra todo dia.'],
            first: ['Você está começando agora', 'O app te diz o que fazer em cada treino e refeição.'],
          },
          obstacle: {
            money: ['Você se preocupa com o preço', 'No anual, sai por menos de {dia} por dia.'],
            moneyOffer: ['Você se preocupa com o preço', 'Seu 1º mês sai por {oferta}.'],
            time: ['Você tem pouco tempo', 'Treinos de {min} minutos nos seus dias.'],
            motivation: ['Sua motivação some', 'Lembretes e acompanhamento pra você não parar.'],
            dont_know: ['Você não sabe por onde começar', 'Tudo pronto: é só abrir e seguir.'],
            forget: ['Você esquece da rotina', 'Lembretes na hora certa do treino, da água e das refeições.'],
          },
          motivation: {
            energy: 'Você quer mais disposição',
            body_confidence: 'Você quer gostar do que vê no espelho',
            health: 'Você quer cuidar da sua saúde',
            clothes: 'Você quer caber nas suas roupas',
            self_confidence: 'Você quer ganhar confiança',
            special_occasion: 'Você quer chegar bem no seu grande dia',
          },
          goal: 'Seu plano tem meta e prazo: {kg} kg em {mes}.',
          noGoal: 'Seu plano já tem cardápio, treino e metas do dia.',
        },
        guarantee: { emoji: '🛡️', title: '7 dias de garantia', txt: 'Não gostou? Devolvemos o valor integral.' },
        faq: [
          ['É um aplicativo?', 'Sim. Você baixa o Tribbo Fit no iPhone ou no Android e encontra seu plano pronto lá dentro.'],
          ['Como eu entro depois de pagar?', 'Na hora você recebe um código de login nesta página e no seu e-mail. Abra o app, toque em Já sou assinante (se aparecer Tenho um código de acesso, toque nele) e cole o código de login. Não precisa assinar de novo no app.'],
          ['Posso cancelar quando quiser?', 'Sim. E nos primeiros 7 dias devolvemos 100% do valor.'],
          ['E se meu objetivo mudar?', 'Você cria um novo plano no app quando quiser.'],
        ],
        proof: '⭐ 4,9 na App Store · mais de 6 mil pessoas · Pix ou cartão', // nao aparece na tela hoje; o selo do preco usa TF.V2.preco.nota
      },
      buttonPay: 'Começar meu plano',
    },
    // So na web: cadastro (tela 48L, com TF.PAGAMENTO_ATIVO), depois do resultado e antes do preco. Envia para o web-lead.
    leadForm: {
      title: 'Seu plano está pronto. Para quem é?', subtitle: 'Deixe seu contato para ver o seu plano completo.', name: 'Nome', email: 'E-mail', whatsapp: 'WhatsApp',
      whatsappPh: '(11) 99999-9999', suggest: 'Você quis dizer',
      button: 'Continuar', sending: 'Um instante...', saved: 'Prazer, {nome}!',
      // /quiz2/, control e v3 (30/11/2026): o cadastro e o "salvar o plano no app". Campos, aceites e o lead nao mudam.
      salvar: {
        title: '{nome}, seu plano está pronto', titleSemNome: 'Seu plano está pronto', destaque: 'Agora é só salvar no app',
        intro: 'Preencha abaixo para criar sua conta no Tribbo Fit. É com esse e-mail que você entra no app e encontra seu plano.',
        whatsDica: 'Para te mandar o acesso e te ajudar. Quem fala com você sou eu, Roberto, fundador do Tribbo Fit.', button: 'Salvar meu plano no app',
      },
      privacy: 'Usamos seus dados para criar sua conta e montar o seu plano no app.',
      // Aceites (no app ficam na tela 3; na web, aqui, obrigatorios para o botao ligar). A de ofertas e opcional.
      terms: ['Li e aceito os', 'Termos de Uso', 'e a', 'Política de Privacidade'],
      health: 'Autorizo o uso das minhas informações de saúde para montar o meu plano.',
      marketing: 'Quero receber descontos exclusivos, benefícios e dicas por e-mail e WhatsApp pelos próximos 12 meses. Posso cancelar quando quiser.',
      backToSite: 'Voltar para o site',
      wellbeing: 'O Tribbo Fit é um app de bem-estar e não substitui orientação médica ou nutricional.',
      errors: {
        consents: 'Marque os dois aceites acima para continuar.',
        name: 'Digite o seu nome.', email: 'Confira o seu e-mail.', whatsapp: 'Digite o WhatsApp com DDD.', whatsappDdd: 'Esse DDD não existe. Confira o número.', whatsappNove: 'O celular começa com 9 depois do DDD.',
        limit: 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.',
        network: 'Sem conexão no momento. Confira a internet e tente de novo.',
        generic: 'Não conseguimos continuar agora. Tente de novo em instantes ou escreva para suporte@tribbofit.com.br.',
      },
    },
    // So na web, enquanto o pagamento nao existe: fim do quiz com os botoes das lojas.
    download: {
      title: 'Baixe o app e comece agora', subtitle: 'Baixe o app e crie seu plano em poucos minutos.',
      appStore: 'https://apps.apple.com/br/app/id6769632514', googlePlay: 'https://play.google.com/store/apps/details?id=com.usekoraapp.health',
      appStoreAlt: 'Baixar na App Store', googlePlayAlt: 'Disponível no Google Play', yourPhone: 'Para o seu celular',
    },
    // So na web: sair do quiz pelo topo.
    exit: { link: 'Voltar ao site', title: 'Quer sair? Suas respostas não serão salvas.', leave: 'Sair', stay: 'Continuar o quiz', home: '/plano/' },
    // ==== src/onboarding/stepViewsPlano.tsx (ValueStep, tela 49) e src/onboarding/planValue.ts ====
    value: {
      title: 'Quanto custam 3 apps separados?', perMonth: '/mês', totalA: '= cerca de', totalB: 'por mês',
      caption: 'Preço médio por mês dos planos anuais de apps populares de treino, dieta e sono',
      apps: [{ name: 'Treino', yearly: 160, icon: 'barbell-outline', color: '#0A0A0A' }, { name: 'Alimentação', yearly: 163, icon: 'restaurant-outline', color: '#3B82F6' }, { name: 'Sono', yearly: 197, icon: 'moon-outline', color: '#A78BFA' }],
      question: 'Quanto você acha que custa o Tribbo Fit por mês?', ruler: { min: 0, max: 150, step: 5, initial: 75 }, maxSuffix: 'ou mais', unit: 'por mês',
      rulerLabel: 'Seu palpite em reais por mês', button: 'Ver meu preço', stepMs: 2300,
    },
    // So na web: a revelacao do preco (no app o preco aparece na paywall). Cards com os textos de src/utils/planDisplay.ts.
    priceReveal: {
      guess: 'Seu palpite:', titleA: 'Seu plano sai por', titleB: 'por mês', choose: 'Escolha seu plano', annual: 'Anual', monthly: 'Mensal', best: 'Melhor opção', noCommitment: 'Sem compromisso',
      perMonth: '/mês', perYear: '/ano', renewal: 'Renova automaticamente; cancele quando quiser.', button: 'Continuar',
      // Com o pagamento ligado (TF.PAGAMENTO_ATIVO):
      buttonPay: 'Assinar e receber meu plano', mostChosen: 'Mais escolhido', renewalPay: 'Renovação automática ao fim de cada período.',
      guaranteeA: 'Garantia de 7 dias:', guaranteeB: 'não gostou, devolvemos o valor', cancelAnytime: 'Cancele quando quiser',
      rating: '4,9', ratingTail: 'na App Store · mais de 6 mil pessoas', card: 'Cartão', secure: 'Pagamento seguro pela Cakto',
      vsApps: 'contra cerca de R$43 por mês em 3 apps separados',
    },
    // Termos e privacidade: mesmos enderecos de src/utils/legalLinks.ts, no proprio site.
    links: { terms: '/termos/', privacy: '/privacidade/' },
  };

  // ==== Graficos (src/onboarding/charts.tsx): curvas ilustrativas ====
  TF.CHART = {
    yoyoDiet: [100, 90, 102, 90.5, 105, 91, 108], yoyoBottoms: [1, 3, 5], yoyoPeaks: [2, 4, 6],
    yoyoRoutine: [100, 98, 96.4, 95.2, 94.4, 94, 93.8], yoyoRoutineDots: [0, 2, 4, 6], yoyoDomain: [85, 110],
    scoreWith: [30, 34, 33, 41, 49, 47, 55, 58, 67, 64, 76, 90], scoreWithout: [42, 41, 39, 36, 32, 27, 22, 17, 12, 7, 3, 0],
  };

  // ==== Boneco (src/components/profileQuestions/BodyMap.tsx) ====
  TF.INJURY_BODY_MAP = { knee: ['knees'], lower_back: ['lower-back'], shoulder: ['deltoids'], hip: ['gluteal', 'adductors'] };
  TF.FOCUS_BODY_MAP = {
    glutes_legs: ['gluteal', 'quadriceps', 'hamstring', 'calves', 'adductors'], core: ['abs', 'obliques'], back_biceps: ['upper-back', 'trapezius', 'biceps'],
    chest_triceps: ['chest', 'triceps'], shoulders_arms: ['deltoids', 'biceps', 'triceps', 'forearm'],
  };
  TF.FOCUS_TAP_OWNER = { biceps: 'back_biceps', triceps: 'chest_triceps', forearm: 'shoulders_arms', deltoids: 'shoulders_arms' };

  // ==== Tema (src/theme/colors.ts) usado nos desenhos em SVG; o resto esta em style.css ====
  TF.C = {
    // Visual claro da /plano/ (11/2026): "teal" virou o violeta dos detalhes; o lima ficou so no botao principal (style.css).
    bg: '#F8F5F4', teal: '#7B3FF2', tealLt: '#EDFB6B', tealPale: '#D9CCFF', tealGrad: '#B5C904', onAccent: '#FFFFFF', t1: '#0E1A1D', t2: '#5F6B69', t3: '#85908D',
    icon: 'rgba(14,26,29,0.80)', amber: '#B45309', bodyInjury: '#E35D5D', bodyFocus: '#2FA36B', macroProtein: '#7B3FF2', macroCarbs: '#C9DA00', macroFat: '#E5A50A', water: '#3B82F6',
    pastelGreen: '#2FA36B', line: 'rgba(14,26,29,', lima: '#E2F408', gold: '#F5B301', verified: '#1877F2', bmi: ['#4C8DF6', '#34C77B', '#F5C542', '#EF5350'], barGreen: '#34C77B', barBlue: '#4C8DF6', barYellow: '#F5C542',
  };
})();
