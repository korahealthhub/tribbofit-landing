/*
 * Quiz V4 (so em teste, ?quiz_v4=1): o funil de quem vem do anuncio de caneta para emagrecer (utm_campaign com "caneta"
 * ou ?publico=caneta). Quem vem de outro anuncio ve o v3 de hoje, sem nenhuma mudanca. O app.js carrega este arquivo depois
 * do v3.js (carregaV3) e registra as telas daqui (TF.telasV4). Documento: docs/caneta/v4-caneta.md.
 *
 * Ordem (02/12/2026, pedido do Roberto: copiar o molde comum do Monju e do Monjamy, docs/caneta/pesquisa/, e so depois
 * encaixar o que e nosso, com uma transicao clara; o visual e o do Tribbo):
 *   A. a caneta: fase, remedio, dose, frequencia, dia; maior dificuldade do tratamento e a solucao; nascimento, sexo,
 *      altura, peso com IMC, inicio e peso do inicio, meta, ritmo, projecao, atividade; preocupacoes e "o que fazer";
 *      antes e depois "So a caneta" x "Caneta + Tribbo".
 *   B. transicao: "Agora vamos montar o seu treino e a sua alimentacao".
 *   C. o plano dela: "Alem da caneta, o que e mais dificil?" e o "resolvido"; as perguntas que os geradores de treino e
 *      de cardapio usam (o bloco mais dificil primeiro); sono; "Suas metas e seu cardapio estao prontos".
 *   D. vitrine, montando (com o remedio e o lembrete), contato, resumo e preco com a oferta da caneta.
 *
 * Regras que nao mudam:
 * - Nunca sugerir dose, calcular seringa, estimar "nivel do remedio no corpo" nem mandar usar, parar ou trocar o remedio.
 *   A dose e so registro (o que a pessoa ja usa ou o que o medico indicou).
 * - Caneta (momento, remedio, dose, frequencia, dia, dificuldade do tratamento, preocupacoes, data e peso do inicio) vai SO
 *   no lead (web_leads.answers, com o aceite de dados de saude). No PostHog, so o ramo e os step_name das telas.
 *   Nada daqui vai para a Meta: o quiz nao tem pixel (CSP do index.html) e o Lead da API de conversoes nao leva respostas.
 */
window.TF = window.TF || {};
(function () {
  const Q = (() => { try { return new URLSearchParams(location.search); } catch (e) { return new URLSearchParams(); } })();

  // ==== Chaves (parametros so de teste, lidos so no V4) ====
  const CHAVES = {
    // Telas que dependem de funcoes do app (lembrete da aplicacao, registro de sintomas). 02/12/2026: ligada (o quiz so vai
    // ao ar com o app pronto). &v4_app=0 desliga.
    telasApp: Q.get('v4_app') !== '0',
    // "Uma fracao do que voce ja investe no tratamento" no preco. &v4_ancora=0 desliga, para o teste A/B.
    ancora: Q.get('v4_ancora') !== '0',
    // Codigo de indicacao vai para a Cakto como cupom, neste parametro (a conferir no painel da Cakto).
    refParamCakto: 'coupon',
  };

  // ==== Remedios: so os com registro na ANVISA (01/12/2026, pela ANVISA/gov.br e pelas bulas; o Bulario bloqueia acesso
  // automatico), mais Manipulado e Outro. Fora: Zepbound (sem registro no Brasil; a tirzepatida da Lilly e vendida como
  // Mounjaro), Retatrutida, TG e Lipoless (proibidos pela ANVISA, RE 214/2026 e RE 690/2026). ====
  // Doses da tabela do Monju (docs/caneta/v4-caneta.md), so para registro. freq: a frequencia que ja vem marcada na C4.
  const REMEDIOS = [
    { value: 'mounjaro', label: 'Mounjaro®', doses: [2.5, 5, 7.5, 10, 12.5, 15], freq: 'weekly' },
    { value: 'ozempic', label: 'Ozempic®', doses: [0.25, 0.5, 1, 2], freq: 'weekly' },
    { value: 'wegovy', label: 'Wegovy®', doses: [0.25, 0.5, 1, 1.7, 2.4], freq: 'weekly' },
    { value: 'rybelsus', label: 'Rybelsus®', doses: [3, 7, 14], freq: 'daily', comprimido: true },
    { value: 'trulicity', label: 'Trulicity®', doses: [0.75, 1.5, 3, 4.5], freq: 'weekly' },
    { value: 'saxenda', label: 'Saxenda®', doses: [0.6, 1.2, 1.8, 2.4, 3], freq: 'daily' },
    { value: 'victoza', label: 'Victoza®', doses: [0.6, 1.2, 1.8], freq: 'daily' },
    { value: 'olire', label: 'Olire®', doses: [0.6, 1.2, 1.8, 2.4, 3], freq: 'daily' },
    { value: 'manipulado', label: 'Manipulado', doses: [], freq: 'unknown' },
    { value: 'outro', label: 'Outro', doses: [], freq: 'unknown' },
  ];
  const FREQS = [
    { value: 'daily', label: 'Diariamente' }, { value: 'weekly', label: 'Semanalmente' }, { value: 'biweekly', label: 'A cada duas semanas' },
    { value: 'monthly', label: 'Mensalmente' }, { value: 'custom', label: 'Outro' }, { value: 'unknown', label: 'Ainda não sei' },
  ];
  // Dia da semana da aplicacao (C4D): glp1Weekday no lead, 0 = domingo a 6 = sabado (como Date.getDay).
  const DIAS = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
  const comDia = (a) => a.glp1Frequency === 'weekly' || a.glp1Frequency === 'biweekly';

  // Videos curtos da tela da solucao (mp4 em loop, sem som), um por resposta da dificuldade do tratamento. Enquanto nao
  // houver o arquivo, a tela usa o print do app (ou o cartao de exemplo). Para ligar: o caminho aqui, ex.
  // 'assets/caneta/solucao_alimentacao.mp4' (o arquivo em quiz2/assets/caneta/).
  const VIDEOS = { food: null, doses: null, progress: null, side_effects: null };

  // Fontes medicas (conferidas em 01/12/2026: titulo, autores, revista e ano pela API oficial do PubMed; o Bulario e as
  // paginas do PubMed bloqueiam acesso automatico e precisam de um clique de conferencia no navegador).
  const FONTES = [
    { t: 'Bulário Eletrônico: bulas oficiais dos medicamentos', de: 'ANVISA', url: 'https://consultas.anvisa.gov.br/#/bulario/' },
    { t: 'Semaglutida semanal em adultos com sobrepeso ou obesidade (estudo STEP 1)', de: 'Wilding e colegas, New England Journal of Medicine, 2021', url: 'https://pubmed.ncbi.nlm.nih.gov/33567185/' },
    { t: 'Tirzepatida semanal no tratamento da obesidade (estudo SURMOUNT-1)', de: 'Jastreboff e colegas, New England Journal of Medicine, 2022', url: 'https://pubmed.ncbi.nlm.nih.gov/35658024/' },
    { t: 'Prioridades de nutrição para quem usa GLP-1, incluindo treino de força para preservar músculo', de: 'Mozaffarian e colegas, American Journal of Clinical Nutrition, 2025 (4 sociedades médicas)', url: 'https://pubmed.ncbi.nlm.nih.gov/40450457/' },
  ];

  // ==== Textos ====
  const T4 = {
    momento: { title: 'Em que momento do tratamento você está?', sub: 'A gente ajusta o seu plano pra essa fase.',
      options: [{ value: 'using', label: 'Já estou aplicando', emo: '💉' }, { value: 'planning', label: 'Ainda não comecei', emo: '⏳' }] },
    remedio: { using: 'Qual medicação você usa?', planning: 'Qual medicação você quer usar?' },
    dose: {
      using: 'Qual é a sua dose atual?', planning: 'Qual dose você pretende começar?',
      sub: 'Só pra anotar no seu app. Quem define a dose é o seu médico.',
      personalizada: 'Dose personalizada', naoSei: 'Ainda não sei',
      campoTitulo: 'Qual é a sua dose?', campoTxt: 'Digite a dose em mg', campoPh: 'Ex.: 0,75', erro: 'Digite um número entre 0,01 e 100.',
    },
    freq: {
      using: 'Com que frequência você aplica?', planning: 'Com qual frequência você vai aplicar?',
      usingComp: 'Com que frequência você toma?', planningComp: 'Com qual frequência você vai tomar?',
      sub: 'Para lembrarmos você no dia certo.', subSemApp: 'Para o seu plano no app.',
      dias: 'A cada quantos dias?', diasPh: 'Ex.: 10', diasLabel: 'A cada {n} dias', erro: 'Digite um número de 1 a 90.',
    },
    dia: { title: 'Em que dia da semana você aplica?', titlePlanning: 'Em que dia da semana você vai aplicar?', sub: 'Vamos te lembrar na véspera e no dia.', subSemApp: 'Para o seu plano no app.' },
    // C5. Maior dificuldade DO TRATAMENTO (igual no Monju e no Monjamy, palavra por palavra). glp1Challenge no lead.
    dificuldade: {
      title: 'Qual sua maior dificuldade hoje?', sub: 'Vamos personalizar o Tribbo para te ajudar exatamente nisso.',
      options: [
        { value: 'food', label: 'Alimentação e dieta', emo: '🥗' }, { value: 'doses', label: 'Registro e aplicação de doses', emo: '💉' },
        { value: 'progress', label: 'Visualizar meu progresso', emo: '📈' }, { value: 'side_effects', label: 'Efeitos colaterais e sintomas', emo: '🩺' },
      ],
    },
    // C5B. A solucao de cada resposta, na estrutura deles: titulo, video ou print do app no celular, 3 pontos.
    // Fora (regra): "nivel de medicacao", "sugestoes para cada sintoma" e "tire duvidas sobre doses".
    solucao: {
      food: { t: 'Alimentação inteligente', s: 'Registre suas refeições por foto e tenha metas de calorias e proteína pro seu objetivo.', img: 'nutricao',
        p: [['📸', 'Registre pela foto', 'Tire uma foto do prato e registre a refeição.'], ['🍗', 'Proteína do dia', 'Uma meta calculada pelo seu peso.'],
          ['🎯', 'Metas personalizadas', 'Calorias e nutrientes calculados sob medida pra você.']] },
      doses: { t: 'Aplique com confiança e tenha controle das suas doses', s: 'Lembrete no dia certo e o histórico de cada aplicação.', mock: 'lembrete',
        p: [['⏰', 'Lembretes no dia certo', 'Aviso na véspera e no dia da aplicação, pra você não esquecer.'], ['🗂️', 'Histórico das doses', 'Cada aplicação anotada, com a dose que o seu médico indicou.'],
          ['💧', 'Rotina junto', 'Água, refeições e treino no mesmo app.']] },
      progress: { t: 'Visualize seu progresso', s: 'Veja a evolução do seu peso e acompanhe a sua transformação.', img: 'progresso', p: [] },
      side_effects: { t: 'Acompanhe seus sintomas', s: 'Registre a intensidade de cada efeito colateral e veja como ele evolui semana a semana.', mock: 'sintomas',
        p: [['📊', 'Intensidade de 0 a 10', 'Avalie cada sintoma e acompanhe a evolução.'], ['📅', 'Semana a semana', 'Veja como cada sintoma muda no mesmo lugar.'],
          ['🩺', 'Compartilhe com o médico', 'O histórico pronto pra mostrar na consulta.']],
        rodape: 'O Tribbo não substitui o seu médico. Sintoma forte ou que preocupa, fale com quem te acompanha.' },
    },
    inicio: { title: 'Quando você começou o tratamento?', sub: 'Você pode mudar isso depois no app.', naoLembro: 'Não lembro a data', erro: 'Confira a data: de 2018 até hoje.' },
    pesoInicio: { title: 'Qual era o seu peso quando começou?', sub: 'Assim o app mostra quanto você já mudou desde o início.' },
    // 12C. Projecao, sem numero inventado e com "resultados variam".
    projecao: {
      perder: 'Perder {kg} kg é totalmente possível', manter: 'O caminho está traçado',
      sub: 'E com o seu plano junto da caneta, você sabe o que fazer todo dia.',
      previsao: 'Previsão: {meta} kg em {mes}, no ritmo que você escolheu.', semData: 'No ritmo que você escolheu, sem pressa e sem perder músculo.',
      hoje: 'Hoje', meta: 'Meta',
      pontos: [['🏋️', 'Treino de força', 'Pra emagrecer sem perder músculo.'], ['🍗', 'Proteína todo dia', 'Uma meta pelo seu peso, no seu cardápio.']],
      nota: 'Estimativa a partir das suas respostas. O ritmo real varia de pessoa para pessoa e depende do acompanhamento médico.',
    },
    // C7 e C7B: preocupacoes (varias, como o Monjamy) e "o que fazer", com um cartao rico por resposta.
    preocupacoes: {
      title: 'O que mais te preocupa daqui pra frente?', sub: 'Pode escolher mais de uma.',
      options: [
        { value: 'lean_mass', label: 'Perder massa magra', emo: '💪' }, { value: 'regain', label: 'Recuperar o peso quando parar', emo: '🔁' },
        { value: 'side_effects', label: 'Efeitos colaterais', emo: '🤢' }, { value: 'dose_errors', label: 'Esquecer ou errar doses', emo: '💉' },
        { value: 'cost', label: 'Gastar com o remédio sem resultado', emo: '💸' },
      ],
      infoTitle: 'Preocupações válidas, e o que fazer', infoSub: 'O que o seu plano faz por cada uma.',
      // [titulo, texto, imagem do app que resolve: print (img) ou cartao de exemplo (mock)]. Sem prometer resultado.
      cartoes: {
        lean_mass: ['Perder massa magra', 'Seu treino de força vem pronto pro seu nível, e você tem uma meta de proteína por dia. Treino de força e proteína ajudam a manter o músculo enquanto você emagrece.', { img: 'treino' }],
        regain: ['Recuperar o peso quando parar', 'O treino e o jeito de comer que você monta agora continuam no app depois da caneta, com o Tribbo Score do dia. Quando e como parar o remédio, você combina com o seu médico.', { img: 'cardapio' }],
        side_effects: ['Efeitos colaterais', 'Anote como você se sente e veja como muda semana a semana. Se for forte ou não passar, leve o histórico do app para quem te acompanha.', { mock: 'sintomas' }],
        dose_errors: ['Esquecer ou errar doses', 'O app te lembra na véspera e no dia da aplicação e guarda o histórico. A dose é sempre a que o seu médico indicou.', { mock: 'lembrete' }],
        cost: ['Gastar com o remédio sem resultado', 'O remédio faz a parte dele. O seu plano cuida do resto, e a sua evolução fica à vista, semana a semana.', { img: 'progresso' }],
        geral: ['Anotado', 'Converse sobre isso com quem te acompanha no tratamento. O seu plano cuida do treino e da comida.', { img: 'inicio' }],
      },
      soApp: ['side_effects', 'dose_errors'],
      rodape: 'O Tribbo não substitui o seu médico.',
    },
    // C8. Antes e depois (a tela "A diferenca de ter um plano" do v3, com o corpo pelo sexo), adaptada para a caneta.
    antesDepois: {
      title: 'A diferença de usar a caneta com um plano', so: 'Só a caneta', com: 'Caneta + Tribbo',
      soItens: ['Parte do peso que sai é músculo', 'Mais chance de voltar ao peso quando parar', 'Não sabe o que comer nos dias de enjoo', 'Sem rotina de treino'],
      comItens: ['Perde gordura protegendo o músculo', 'O hábito de treino e de comida fica depois da caneta', 'Sabe o que comer e treinar todo dia', 'Rotina organizada no app'],
      rodape: 'Resultados variam de pessoa para pessoa. Converse com o seu médico sobre o seu tratamento.', button: 'Continuar',
    },
    // C9. Transicao: a parte da caneta acabou; agora e o plano dela.
    transicao: {
      title: 'Agora vamos montar o seu treino e a sua alimentação',
      pontos: [['🏋️', 'Treino de força pro seu nível', 'Em casa ou na academia.'], ['🍽️', 'Cardápio com o que você gosta', 'Refeições do dia a dia.'], ['🍗', 'Meta de proteína', 'Calculada pelo seu peso.']],
      falta: 'Faltam poucas perguntas.', button: 'Vamos lá',
    },
    // C10. "Alem da caneta": decide a ordem do bloco do plano. Grava em mainDifficulty (training, food, both), como o v3.
    alem: {
      title: 'Além da caneta, o que é mais difícil pra você hoje?',
      options: [{ value: 'training', label: 'Treinar', emo: '🏋️' }, { value: 'food', label: 'Me alimentar', emo: '🥗' }, { value: 'both', label: 'Os dois', emo: '⚖️' }],
    },
    // C10B. "Resolvido", com a tela da solucao do v4 (o print do app e os 3 pontos).
    resolvido: {
      training: 'Resolvido: vamos montar o seu treino, e depois o seu plano alimentar',
      food: 'Resolvido: vamos montar o seu plano alimentar para te ajudar no processo',
      both: 'Resolvido: vamos montar o seu treino e o seu plano alimentar',
    },
    explica: {
      training: { t: 'Chega de adivinhar no treino', img: 'treino',
        p: [['🤔', 'Não sabe o que treinar?', 'A ficha do dia já vem montada, com séries e repetições.'],
          ['🎯', 'Não sabe se está fazendo certo?', 'Cada exercício tem o vídeo do movimento e a carga da última vez.'],
          ['📅', 'Não consegue manter?', 'Treino que cabe nos seus dias, e o app te chama na hora certa.']] },
      food: { t: 'Chega de pensar no que comer', img: 'cardapio',
        p: [['🍽️', 'Cardápio pronto', 'Refeições do dia a dia, no seu orçamento.'], ['📸', 'Registro por foto', 'Tire uma foto do prato e pronto.'],
          ['🎯', 'Metas do seu objetivo', 'Calorias e proteína calculadas pra você.']] },
      both: { t: 'Treino e alimentação no mesmo plano', img: 'inicio',
        p: [['🏋️', 'Ficha pronta', 'O que treinar hoje, já definido.'], ['🍽️', 'Cardápio pronto', 'O que comer hoje, com o que você gosta.'],
          ['⭐', 'Um número só', 'O Tribbo Score do dia mostra como você foi nos dois.']] },
    },
    // "Montando o plano" (v3.js): passos da caneta, como no Monjamy, sem tela nova.
    montando: {
      remedio: 'Personalizando para {r}{f}...', suaCaneta: 'a sua caneta',
      freq: { daily: ': aplicação diária', dailyComp: ': uso diário', weekly: ': aplicação semanal', biweekly: ': aplicação a cada duas semanas', monthly: ': aplicação mensal', custom: ': aplicação a cada {n} dias' },
      lembreteDia: 'Preparando lembretes: {dia}...', lembreteDiario: 'Preparando lembretes: todos os dias...',
    },
    // C11. Vitrine (molde comum).
    vitrine: {
      title: 'Vamos te ajudar a chegar lá', sub: 'O que o Tribbo faz por você, junto com a caneta.',
      itens: [['🏋️', 'Treino de força pronto', 'Em casa ou na academia, com a demonstração de cada exercício.'], ['🍽️', 'Cardápio pronto', 'Com o que você gosta, e registro da refeição por foto.'],
        ['🍗', 'Meta de proteína e água', 'Calculadas pelo seu peso.'], ['⭐', 'Tribbo Score', 'Uma nota de 0 a 100 que mostra como foi o seu dia.'], ['📈', 'Sua evolução', 'Peso e progresso, semana a semana.']],
      itensApp: [['💉', 'Lembrete da aplicação', 'No dia certo, com o histórico das doses.'], ['📝', 'Registro de sintomas', 'Pra acompanhar e levar à consulta.']],
    },
    resumo: { titulo: '{nome}, seu plano para usar junto com a caneta está pronto', tituloSemNome: 'Seu plano para usar junto com a caneta está pronto',
      desde: 'Desde o início do tratamento: −{kg} kg' },
    preco: {
      titulo: '{nome}, seu plano para perder {kg} kg junto com a caneta está pronto', tituloSemNome: 'Seu plano para perder {kg} kg junto com a caneta está pronto',
      tituloUsar: '{nome}, seu plano para usar junto com a caneta está pronto', tituloUsarSemNome: 'Seu plano para usar junto com a caneta está pronto',
      // Beneficios na ordem dos medos (02/12/2026). app: so com a chave telasApp.
      beneficios: [
        { t: 'Emagreça sem perder músculo', d: 'Treino de força pronto, em casa ou na academia, com vídeo de cada exercício, e meta de proteína do dia.' },
        { t: 'Não volte ao peso de antes', d: 'O hábito de treino e de comida fica com você quando a caneta acabar.' },
        { t: 'Nunca mais erre uma dose', d: 'Lembrete no dia certo e histórico das aplicações.', app: true },
        { t: 'Passe pelos efeitos colaterais', d: 'Registre como você se sente e leve o histórico para a consulta.', app: true },
        { t: 'Saiba se o seu dia está em dia', d: 'O Tribbo Score de 0 a 100 mostra o seu dia.' },
      ],
      beneficiosTitulo: 'O que o seu plano faz',
      ancora: 'Uma fração do que você já investe no tratamento.',
      faq: [
        ['Substitui meu médico?', 'Não. O Tribbo cuida do treino, da comida e da rotina. Ele não indica, não ajusta e não muda a dose do seu remédio: isso é sempre com o seu médico.'],
        ['Funciona com qual caneta?', 'Com a que o seu médico indicou. O treino e o cardápio são montados para você, seja qual for a caneta.'],
        ['E se eu não gostar?', 'Você tem 7 dias de garantia. Se não gostar, é só pedir e devolvemos o seu dinheiro.'],
        ['Como acesso o app?', 'Depois do pagamento, o código para entrar chega no seu e-mail e no WhatsApp. É só baixar o Tribbo Fit na App Store ou no Google Play e entrar.'],
      ],
      aviso: 'O Tribbo não substitui o acompanhamento de médicos ou nutricionistas. Os resultados variam de pessoa para pessoa.',
      fontes: 'Fontes médicas',
      ref: 'Tem um código de indicação?', refCampo: 'Digite o código', refAplicar: 'Aplicar', refOk: 'Código {c} aplicado.', refErro: 'Use só letras e números.',
    },
    continuar: 'Continuar',
  };

  // ==== Regras ====
  const campanha = Q.get('utm_campaign') || '';
  // So o anuncio de caneta muda alguma coisa. Fora dele, o V4 e o v3 de hoje.
  TF.entradaCanetaV4 = () => !Q.has('retomar') && (/caneta/i.test(campanha) || Q.get('publico') === 'caneta');
  TF.usaCanetaV4 = (a) => TF.entradaCanetaV4() || (!!a && Array.isArray(a.medicationCategories) && a.medicationCategories.includes('glp1'));
  TF.ramoV4 = () => (TF.entradaCanetaV4() ? 'caneta_anuncio' : 'sem_caneta');
  const jaAplica = (a) => TF.usaCanetaV4(a) && a.glp1Status === 'using';
  const remedioDe = (a) => REMEDIOS.find((r) => r.value === a.glp1Medication) || null;
  const mg = (n) => `${String(n).replace('.', ',')} mg`;
  // Codigo de indicacao: o do link (?ref=) vale sobre o digitado. So letras, numeros, _ e -, em maiusculas, ate 40.
  const limpaRef = (x) => { const c = String(x || '').trim().toUpperCase(); return /^[A-Z0-9_-]{1,40}$/.test(c) ? c : null; };
  const refDoLink = limpaRef(Q.get('ref'));
  const refAtual = (a) => refDoLink || limpaRef(a.refCode);

  // Campos novos nas respostas (tambem no progresso guardado da aba: TF.emptyAnswers e usado ao recarregar).
  const CAMPOS = () => ({
    medicationCategories: [], glp1Status: null, glp1Medication: null, glp1DoseMg: null, glp1DoseChoice: null,
    glp1Frequency: null, glp1FrequencyDays: null, glp1Weekday: null, glp1Challenge: null, glp1StartDate: null, glp1StartWeightKg: null,
    glp1Concerns: [], refCode: null,
  });
  const vazioV3 = TF.emptyAnswers;
  TF.emptyAnswers = () => ({ ...vazioV3(), ...CAMPOS() });

  // Ordem do anuncio de caneta. Fora dele: a ordem do v3, sem mudanca nenhuma.
  TF.passosV4 = (a) => {
    const base = TF.passosV3(a);
    if (!TF.entradaCanetaV4()) return base;
    const s = (id, code, section, skip) => ({ id, code, section, skip });
    const de = (id, sec) => { const p = base.find((x) => x.id === id); return p ? [{ ...p, section: sec }] : []; };
    const naoAplica = (x) => !jaAplica(x);
    // A. a caneta (copia do molde comum do Monju e do Monjamy).
    const caneta = [
      s('caneta_momento', 'C1', 'objetivo', null), s('caneta_remedio', 'C2', 'objetivo', null), s('caneta_dose', 'C3', 'objetivo', null),
      s('caneta_frequencia', 'C4', 'objetivo', null), s('caneta_dia', 'C4D', 'objetivo', (x) => !comDia(x)),
      s('caneta_dificuldade', 'C5', 'objetivo', null), s('caneta_solucao', 'C5B', 'objetivo', null),
      ...de('birth_date', 'corpo'), s('gender', '6', 'corpo', null), ...de('height', 'corpo'), ...de('weight', 'corpo'),
      s('caneta_inicio', 'C6', 'corpo', naoAplica), s('caneta_peso_inicio', 'C6B', 'corpo', naoAplica),
      ...de('target_weight', 'corpo'), ...de('pace', 'corpo'), s('caneta_projecao', '12C', 'corpo', null), ...de('activity', 'corpo'),
      s('caneta_preocupacoes', 'C7', 'corpo', null), s('caneta_preocupacoes_info', 'C7B', 'corpo', null), s('caneta_antes_depois', 'C8', 'corpo', null),
    ];
    // B. transicao, e C. o plano dela: "alem da caneta", o resolvido e as perguntas dos geradores (o mais dificil primeiro).
    const treino = [
      ...de('level', 'treino'), ...de('equipment', 'treino'), ...de('bodyweight', 'treino'), ...de('days', 'treino'), ...de('duration', 'treino'),
      ...de('did_you_know_training', 'treino'), ...de('cardio', 'treino'), ...de('pain', 'treino'), ...de('focus', 'treino'), ...de('training_summary', 'treino'),
    ];
    const comida = [
      // So o que o cardapio e as metas usam (app: src/nutrition/suggestedMenu.ts, menuEngine.ts, nutritionTargets.ts). Onde come,
      // se cozinha, a cozinha e para quantas pessoas nao sao lidos por nenhum gerador: ficam de fora. O sono da os horarios.
      ...de('meals', 'alimentacao'), ...de('diet', 'alimentacao'), ...de('allergies', 'alimentacao'), ...de('dislikes', 'alimentacao'),
      s('did_you_know_food', '36', 'alimentacao', null), ...de('budget', 'alimentacao'), ...de('nutritionist', 'alimentacao'), ...de('sleep', 'alimentacao'),
    ];
    const plano = [
      s('caneta_transicao', 'C9', 'treino', null), s('caneta_alem', 'C10', 'treino', null), s('caneta_resolvido', 'C10B', 'treino', null),
      ...(a && a.mainDifficulty === 'food' ? [...comida, ...treino] : [...treino, ...comida]),
      ...de('food_summary', 'alimentacao'),
    ];
    // D. o fechamento.
    const fim = [s('caneta_vitrine', 'C11', 'plano', null), ...['building', 'lead_form', 'plan_summary', 'value', 'price_reveal', 'download'].flatMap((id) => de(id, 'plano'))];
    return [...caneta, ...plano, ...fim];
  };

  // Padroes do anuncio de caneta: so o que o funil nao pergunta e nao e entrada de gerador. Objetivo emagrecer (o molde nao
  // pergunta objetivo; a meta de peso vem na tela da meta); o treino montado pelo app; tomando remedio (a caneta).
  TF.padroesV4 = (a) => {
    if (!TF.entradaCanetaV4()) return;
    if (a.goal == null) a.goal = 'lose_weight';
    if (a.planSetupChoice == null) a.planSetupChoice = 'ai';
    if (!a.medicationCategories.length) a.medicationCategories = ['glp1'];
    if (a.supplementsUsage == null) a.supplementsUsage = 'medications';
  };

  // Campos que vao para o lead alem das respostas (app.js, enviar). Fora do anuncio de caneta: sem nada da caneta.
  TF.leadV4 = (a) => {
    if (!TF.usaCanetaV4(a)) {
      const out = { entryPath: 'sem_caneta', glp1Status: 'none', glp1Concerns: [], medicationCategories: [] };
      for (const k of ['glp1Medication', 'glp1DoseMg', 'glp1DoseChoice', 'glp1Frequency', 'glp1FrequencyDays', 'glp1Weekday', 'glp1Challenge', 'glp1StartDate', 'glp1StartWeightKg', 'refCode']) out[k] = null;
      return out;
    }
    const out = { entryPath: TF.ramoV4(), refCode: refAtual(a) };
    if (a.glp1Status !== 'using') { out.glp1StartDate = null; out.glp1StartWeightKg = null; }
    if (!comDia(a)) out.glp1Weekday = null;
    return out;
  };
  // Passos da caneta no "montando o plano" (v3.js): o remedio com a frequencia e os lembretes. Sem horario (o quiz nao
  // pergunta a hora da aplicacao).
  TF.montandoCanetaV4 = (a, I) => {
    if (!TF.usaCanetaV4(a)) return [];
    const M = T4.montando, r = remedioDe(a);
    const nome = r && r.value !== 'outro' && r.value !== 'manipulado' ? r.label : M.suaCaneta;
    const f = a.glp1Frequency === 'daily' && r && r.comprimido ? M.freq.dailyComp
      : a.glp1Frequency === 'custom' && a.glp1FrequencyDays ? M.freq.custom.replace('{n}', String(a.glp1FrequencyDays)) : (M.freq[a.glp1Frequency] || '');
    const passos = [[M.remedio.replace('{r}', nome).replace('{f}', f), I.inicio]];
    if (CHAVES.telasApp && comDia(a) && a.glp1Weekday != null) passos.push([M.lembreteDia.replace('{dia}', `${a.glp1Weekday === 0 || a.glp1Weekday === 6 ? 'todo' : 'toda'} ${DIAS[a.glp1Weekday].toLowerCase()}`), I.inicio]); // todo domingo, toda quarta-feira
    else if (CHAVES.telasApp && a.glp1Frequency === 'daily') passos.push([M.lembreteDiario, I.inicio]);
    return passos;
  };
  TF.refCaktoV4 = (a) => { if (!TF.usaCanetaV4(a)) return null; const c = refAtual(a); return c ? { param: CHAVES.refParamCakto, codigo: c } : null; };
  TF.V4 = { CHAVES, REMEDIOS, FREQS, FONTES, T4, VIDEOS };
  // maior_dificuldade no PostHog: so os valores do v3 (training, food, both, consistency).
  TF.dificuldadePostHogV4 = (v) => (['training', 'food', 'both', 'consistency'].includes(v) ? v : null);

  // ==== Telas ====
  TF.telasV4 = (ui) => {
    const { h, svg, icon, paint, header, opts, optionCard, autoNext, primary, caption, next, emojiBubble, ruler, imgMascote } = ui;
    const a0 = ui.a();
    for (const [k, v] of Object.entries(CAMPOS())) if (a0[k] === undefined) a0[k] = v;
    TF.padroesV4(a0);

    const pontosEl = (lista) => h('ul', { class: 'k4-pontos' }, lista.map(([emo, tit, txt]) => h('li', null, emojiBubble(emo, 38), h('div', null, h('b', null, tit), h('span', null, txt)))));
    const imgApp = (nome, a) => { const I = TF.V3.montando.imgs; return nome === 'treino' ? (a.gender === 'male' ? I.treinoHomem : I.treino) : I[nome]; };
    const celular = (src) => h('div', { class: 'k4-cel', 'aria-hidden': 'true' }, h('img', { src, alt: '', decoding: 'async' }));
    // Video curto em loop, sem som, no celular (VIDEOS); sem video, o print.
    const celularVideo = (video, poster) => h('div', { class: 'k4-cel', 'aria-hidden': 'true' },
      h('video', { src: video, poster, autoplay: true, muted: true, loop: true, playsinline: true, preload: 'metadata' }));
    const nomeRemedio = (a) => { const r = remedioDe(a); return r && r.value !== 'outro' && r.value !== 'manipulado' ? r.label : null; };
    // Cartoes de exemplo das funcoes da caneta no app (lembrete e sintomas), ate haver o print ou o video.
    const mock = (tipo, a, mini) => {
      if (tipo === 'lembrete') {
        const nome = nomeRemedio(a) || 'Sua caneta';
        return h('div', { class: `k4-mock${mini ? ' mini' : ''}`, 'aria-hidden': 'true' },
          h('div', { class: 'k4-mock-l' }, h('span', { class: 'k4-mock-emo' }, '💉'), h('div', null, h('b', null, `Hoje é dia de ${nome}`), h('span', null, 'Toque para registrar a aplicação'))),
          !mini && h('div', { class: 'k4-mock-l' }, h('span', { class: 'k4-mock-emo' }, '💧'), h('div', null, h('b', null, 'Já bebeu água hoje?'), h('span', null, 'Toque pra registrar um copo'))));
      }
      const barra = (nome, n) => h('div', { class: 'k4-bar' }, h('span', null, nome), h('i', null, h('em', { style: { width: `${n * 10}%` } })), h('b', null, `${n}/10`));
      return h('div', { class: `k4-mock${mini ? ' mini' : ''}`, 'aria-hidden': 'true' }, h('b', { class: 'k4-mock-tit' }, 'Como você se sente hoje'), barra('Enjoo', 3), barra('Cansaço', 2), !mini && barra('Prisão de ventre', 1));
    };
    // Titulo longo fora do balao do mascote (o balao corta em 3 linhas a 360 px), como a prova social do v3.
    const titulo = (txt) => h('h1', { class: 'v3-prova-tit k4-tit', tabindex: '-1' }, txt);
    const continuar = (rot) => [primary(rot || T4.continuar, () => next())];

    // C1. Fase do tratamento: um toque e segue. E a 1a tela do anuncio de caneta, como no Monju.
    function Momento() {
      const a = ui.a();
      const X = T4.momento;
      const draw = () => paint({
        body: [header(X.title, X.sub), opts(X.options.map((o) => optionCard({ label: o.label, media: emojiBubble(o.emo), selected: a.glp1Status === o.value,
          onPress: () => { a.glp1Status = o.value; draw(); autoNext(); } })))],
      });
      draw();
    }
    // C2. Qual remedio: a lista rola; um toque e segue. Trocar de remedio apaga a dose e marca a frequencia do remedio.
    function Remedio() {
      const a = ui.a();
      const draw = () => paint({
        body: [header(T4.remedio[a.glp1Status === 'planning' ? 'planning' : 'using']), opts(REMEDIOS.map((r) => optionCard({ label: r.label, selected: a.glp1Medication === r.value,
          onPress: () => {
            if (a.glp1Medication !== r.value) { a.glp1DoseMg = null; a.glp1DoseChoice = null; a.glp1Frequency = r.freq; a.glp1FrequencyDays = null; a.glp1Weekday = null; }
            a.glp1Medication = r.value; draw(); autoNext();
          } })))],
      });
      draw();
    }
    // C3. Dose: so registro. As doses do remedio, "Dose personalizada" (campo em mg) e "Ainda nao sei". Nada vem marcado.
    function Dose() {
      const a = ui.a();
      const X = T4.dose;
      const r = remedioDe(a);
      let aberto = a.glp1DoseChoice === 'personalizada';
      const campo = h('input', { class: 'input form k4-num', id: 'k4-dose', type: 'text', inputmode: 'decimal', placeholder: X.campoPh, maxlength: 6, 'aria-describedby': 'k4-dose-erro',
        value: aberto && a.glp1DoseMg != null ? String(a.glp1DoseMg).replace('.', ',') : '' });
      const erro = h('p', { class: 'field-erro', id: 'k4-dose-erro', 'aria-live': 'polite' });
      const valor = () => { const n = Number(String(campo.value).replace(',', '.')); return Number.isFinite(n) && n >= 0.01 && n <= 100 ? Math.round(n * 100) / 100 : null; };
      const draw = () => {
        const lista = [
          ...(r ? r.doses : []).map((d) => optionCard({ label: mg(d), selected: a.glp1DoseChoice === 'lista' && a.glp1DoseMg === d,
            onPress: () => { a.glp1DoseChoice = 'lista'; a.glp1DoseMg = d; aberto = false; draw(); autoNext(); } })),
          optionCard({ label: X.personalizada, selected: aberto, onPress: () => { aberto = true; a.glp1DoseChoice = 'personalizada'; a.glp1DoseMg = valor(); draw(); setTimeout(() => campo.focus(), 50); } }),
          optionCard({ label: X.naoSei, selected: a.glp1DoseChoice === 'nao_sei', onPress: () => { a.glp1DoseChoice = 'nao_sei'; a.glp1DoseMg = null; aberto = false; draw(); autoNext(); } }),
        ];
        paint({
          body: [header(X[a.glp1Status === 'planning' ? 'planning' : 'using'], X.sub), opts(lista),
            aberto && h('div', { class: 'card k4-campo' }, h('label', { class: 'field-label', for: 'k4-dose' }, X.campoTitulo), h('p', { class: 'k4-campo-txt' }, X.campoTxt),
              h('div', { class: 'k4-campo-linha' }, campo, h('span', null, 'mg')), erro)],
          footer: aberto ? [primary(T4.continuar, () => { const v = valor(); if (v == null) { erro.textContent = X.erro; return; } a.glp1DoseMg = v; next(); })] : [],
        });
      };
      campo.addEventListener('input', () => { erro.textContent = ''; a.glp1DoseMg = valor(); });
      draw();
    }
    // C4. Frequencia: ja vem marcada pelo remedio (C2). "Outro" abre o campo de dias.
    function Frequencia() {
      const a = ui.a();
      const X = T4.freq;
      const r = remedioDe(a);
      const comp = !!(r && r.comprimido);
      if (a.glp1Frequency == null && r) a.glp1Frequency = r.freq;
      const campo = h('input', { class: 'input form k4-num', id: 'k4-dias', type: 'text', inputmode: 'numeric', placeholder: X.diasPh, maxlength: 2, 'aria-describedby': 'k4-dias-erro',
        value: a.glp1FrequencyDays != null ? String(a.glp1FrequencyDays) : '' });
      const erro = h('p', { class: 'field-erro', id: 'k4-dias-erro', 'aria-live': 'polite' });
      const dias = () => { const n = Number(campo.value); return Number.isInteger(n) && n >= 1 && n <= 90 ? n : null; };
      const tit = a.glp1Status === 'planning' ? (comp ? X.planningComp : X.planning) : (comp ? X.usingComp : X.using);
      const draw = () => paint({
        body: [header(tit, CHAVES.telasApp ? X.sub : X.subSemApp), opts(FREQS.map((f) => optionCard({
          label: f.value === 'custom' && a.glp1Frequency === 'custom' && a.glp1FrequencyDays ? X.diasLabel.replace('{n}', String(a.glp1FrequencyDays)) : f.label,
          selected: a.glp1Frequency === f.value,
          onPress: () => { a.glp1Frequency = f.value; if (f.value !== 'custom') a.glp1FrequencyDays = null; if (!comDia(a)) a.glp1Weekday = null; draw(); if (f.value === 'custom') setTimeout(() => campo.focus(), 50); } }))),
        a.glp1Frequency === 'custom' && h('div', { class: 'card k4-campo' }, h('label', { class: 'field-label', for: 'k4-dias' }, X.dias), h('div', { class: 'k4-campo-linha' }, campo, h('span', null, 'dias')), erro)],
        footer: [primary(T4.continuar, () => {
          if (a.glp1Frequency === 'custom') { const n = dias(); if (n == null) { erro.textContent = X.erro; return; } a.glp1FrequencyDays = n; }
          next();
        }, a.glp1Frequency == null)],
      });
      campo.addEventListener('input', () => { erro.textContent = ''; });
      draw();
    }
    // C4D. Dia da semana da aplicacao (so semanal ou a cada duas semanas): um toque e segue.
    function Dia() {
      const a = ui.a();
      const X = T4.dia;
      const draw = () => paint({
        body: [header(a.glp1Status === 'planning' ? X.titlePlanning : X.title, CHAVES.telasApp ? X.sub : X.subSemApp), opts(DIAS.map((d, i) => optionCard({ label: d, selected: a.glp1Weekday === i,
          onPress: () => { a.glp1Weekday = i; draw(); autoNext(); } })))],
      });
      draw();
    }
    // C5. Maior dificuldade do tratamento (a do Monju e do Monjamy): um toque e segue.
    function DificuldadeTratamento() {
      const a = ui.a();
      const X = T4.dificuldade;
      const draw = () => paint({
        body: [header(X.title, X.sub), opts(X.options.map((o) => optionCard({ label: o.label, media: emojiBubble(o.emo), selected: a.glp1Challenge === o.value,
          onPress: () => { a.glp1Challenge = o.value; draw(); autoNext(); } })))],
      });
      draw();
    }
    // C5B. A solucao da resposta: titulo, video (ou print, ou o cartao de exemplo) no celular e 3 pontos.
    function Solucao() {
      const a = ui.a();
      const k = T4.solucao[a.glp1Challenge] ? a.glp1Challenge : 'food';
      const cfg = T4.solucao[k];
      const poster = cfg.img ? imgApp(cfg.img, a) : undefined;
      const midia = VIDEOS[k] ? celularVideo(VIDEOS[k], poster) : cfg.mock ? mock(cfg.mock, a) : celular(poster);
      if (!cfg.p.length) midia.classList.add('grande'); // so a imagem (como o Monju no progresso): o celular maior
      paint({
        body: [titulo(cfg.t), h('p', { class: 'k4-sub' }, cfg.s), midia, cfg.p.length > 0 && pontosEl(cfg.p), cfg.rodape && caption(cfg.rodape, 'k4-rodape')],
        footer: continuar(),
      });
    }
    // C6. Data do inicio (so quem ja aplica): dd/mm/aaaa, de 2018 ate hoje. "Nao lembro a data" segue sem data.
    function Inicio() {
      const a = ui.a();
      const X = T4.inicio;
      const paraTela = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '');
      const input = h('input', { class: 'input date', type: 'text', inputmode: 'numeric', value: paraTela(a.glp1StartDate), maxlength: 10, placeholder: 'dd/mm/aaaa',
        'aria-label': 'Data do início do tratamento, dia, mês e ano', enterkeyhint: 'done' });
      const erro = h('p', { class: 'error', 'aria-live': 'polite', hidden: true });
      const iso = () => {
        const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(input.value);
        if (!m) return null;
        const d = new Date(Date.UTC(+m[3], +m[2] - 1, +m[1]));
        if (d.getUTCDate() !== +m[1] || d.getUTCMonth() !== +m[2] - 1 || +m[3] < 2018 || d.getTime() > Date.now()) return null;
        return `${m[3]}-${m[2]}-${m[1]}`;
      };
      const btn = primary(T4.continuar, () => { const v = iso(); if (!v) { erro.hidden = false; erro.textContent = X.erro; return; } a.glp1StartDate = v; next(); }, !iso());
      input.addEventListener('input', (e) => { e.target.value = TF.formatBirthDate(e.target.value); erro.hidden = true; btn.disabled = !iso(); });
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && iso()) { a.glp1StartDate = iso(); next(); } });
      paint({ body: [header(X.title, X.sub), input, erro, h('button', { type: 'button', class: 'link k4-link', onclick: () => { a.glp1StartDate = null; next(); } }, X.naoLembro)], footer: [btn] });
    }
    // C6B. Peso do inicio (so quem ja aplica): a regua do peso, comecando no peso atual.
    function PesoInicio() {
      const a = ui.a();
      const X = T4.pesoInicio;
      if (a.glp1StartWeightKg == null) a.glp1StartWeightKg = a.weightKg ?? 75;
      paint({
        fill: true,
        body: [header(X.title, X.sub), h('div', { class: 'middle' }, ruler({ min: TF.MIN_WEIGHT_KG, max: TF.MAX_WEIGHT_KG, step: 0.1, majorEvery: 10, value: a.glp1StartWeightKg, unit: 'kg',
          label: 'Peso no início do tratamento em quilos', onChange: (v) => { a.glp1StartWeightKg = v; } }))],
        footer: continuar(),
      });
    }

    // Quilos a perder (meta abaixo do peso, 1 kg ou mais) e o nome, para a projecao e o preco.
    const kgPerder = (a) => (a.weightKg != null && a.targetWeightKg != null && a.weightKg - a.targetWeightKg >= 1 ? TF.formatKg(Math.round((a.weightKg - a.targetWeightKg) * 10) / 10) : null);
    const nomeDe = (a) => (a.displayName || '').trim() || ui.firstNameFrom(a.fullName || '') || '';
    // Fontes (lista com link).
    const fontesEl = (cls) => h('details', { class: `k4-fontes ${cls || ''}` }, h('summary', null, T4.preco.fontes),
      h('ol', null, FONTES.map((f) => h('li', null, h('a', { href: f.url, target: '_blank', rel: 'noopener noreferrer' }, f.t), f.de && h('span', null, ` · ${f.de}`)))));

    // 12C. Projecao: "Perder X kg e totalmente possivel", hoje e meta com a data, 2 pontos e a nota.
    function Projecao() {
      const a = ui.a();
      const X = T4.projecao;
      const kg = kgPerder(a);
      const mes = a.targetDate ? new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(TF.fromIsoDate(a.targetDate)) : null;
      const meta = a.targetWeightKg != null ? TF.formatKg(a.targetWeightKg) : null;
      const linha = (rot, val, forte) => h('div', { class: `k4-proj-l${forte ? ' forte' : ''}` }, h('span', null, rot), h('b', null, val));
      paint({
        body: [header(kg ? X.perder.replace('{kg}', kg) : X.manter, X.sub),
          h('div', { class: 'card k4-proj' }, linha(X.hoje, `${TF.formatKg(a.weightKg ?? 0)} kg`), h('div', { class: 'k4-proj-seta', 'aria-hidden': 'true' }, '↓'),
            linha(mes ? `${X.meta} · ${mes}` : X.meta, meta ? `${meta} kg` : '—', true),
            h('p', { class: 'k4-proj-txt' }, mes && meta ? X.previsao.replace('{meta}', meta).replace('{mes}', mes) : X.semData)),
          pontosEl(X.pontos), caption(X.nota, 'k4-rodape')],
        footer: continuar(),
      });
    }
    // C7. Preocupacoes (varias).
    function Preocupacoes() {
      const a = ui.a();
      const X = T4.preocupacoes;
      const marca = (v) => { a.glp1Concerns = a.glp1Concerns.includes(v) ? a.glp1Concerns.filter((x) => x !== v) : [...a.glp1Concerns, v]; draw(); };
      const draw = () => paint({
        body: [header(X.title, X.sub), opts(X.options.map((o) => optionCard({ label: o.label, media: emojiBubble(o.emo), selected: a.glp1Concerns.includes(o.value), multi: true, onPress: () => marca(o.value) })))],
        footer: [primary(T4.continuar, () => next(), !a.glp1Concerns.length)],
      });
      draw();
    }
    // C7B. "Preocupacoes validas, e o que fazer": ilustracao no topo e um cartao por resposta, com a tela do app que resolve.
    function PreocupacoesInfo() {
      const a = ui.a();
      const X = T4.preocupacoes;
      const marcadas = X.options.map((o) => o.value).filter((v) => a.glp1Concerns.includes(v) && (CHAVES.telasApp || !X.soApp.includes(v)));
      const lista = marcadas.length ? marcadas : ['geral'];
      const thumb = (m) => h('div', { class: 'k4-thumb', 'aria-hidden': 'true' }, m.mock ? mock(m.mock, a, true) : h('img', { src: imgApp(m.img, a), alt: '', decoding: 'async' }));
      paint({
        body: [h('div', { class: 'k4-preoc-topo' }, imgMascote('comemora-media', 'k4-preoc-masc', true), titulo(X.infoTitle)), h('p', { class: 'k4-sub' }, X.infoSub),
          h('div', { class: 'k4-cartoes' }, lista.map((v) => { const [tit, txt, m] = X.cartoes[v]; return h('div', { class: 'card k4-cartao' }, thumb(m), h('div', { class: 'k4-cartao-txt' }, h('b', null, tit), h('p', null, txt))); })),
          caption(X.rodape, 'k4-rodape')],
        footer: continuar(),
      });
    }
    // C8. Antes e depois: a tela "A diferenca de ter um plano" do v3 (rota), com o corpo pelo sexo, adaptada para a caneta.
    function AntesDepois() {
      const a = ui.a();
      const X = T4.antesDepois;
      const sexo = a.gender === 'male' ? 'homem' : 'mulher';
      const img = (estado) => h('img', { class: 'rota-img', src: `assets/plano/${estado}_plano_${sexo}.webp`, alt: '', decoding: 'async' });
      const xis = () => svg('svg', { width: 16, height: 16, viewBox: '0 0 16 16', 'aria-hidden': 'true', style: 'flex:none' }, svg('circle', { cx: 8, cy: 8, r: 8, fill: '#F7B9A8' }), svg('path', { d: 'M5.4 5.4l5.2 5.2M10.6 5.4l-5.2 5.2', stroke: '#C2452D', 'stroke-width': 1.8, 'stroke-linecap': 'round' }));
      const ok = () => svg('svg', { width: 16, height: 16, viewBox: '0 0 16 16', 'aria-hidden': 'true', style: 'flex:none' }, svg('circle', { cx: 8, cy: 8, r: 8, fill: '#2FA36B' }), svg('path', { d: 'M4.5 8.2l2.2 2.2 4.8-4.8', fill: 'none', stroke: '#FFFFFF', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      const coluna = (lado, rot, itens, marca) => h('div', { class: `rota-col ${lado}`, role: 'group', 'aria-label': rot },
        img(lado), h('b', { class: 'rota-rot' }, rot), h('ul', { class: 'rota-lista' }, itens.map((t) => h('li', null, marca(), h('span', null, t)))));
      const seta = svg('svg', { class: 'rota-seta', width: 26, height: 26, viewBox: '0 0 24 24', 'aria-hidden': 'true' },
        svg('path', { d: 'M5 12h13M13 6l6 6-6 6', fill: 'none', stroke: ui.C.teal, 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      paint({
        body: [titulo(X.title), h('div', { class: 'rota-cols com-pessoa' }, coluna('sem', X.so, X.soItens, xis), h('div', { class: 'rota-meio', 'aria-hidden': 'true' }, seta), coluna('com', X.com, X.comItens, ok)),
          caption(X.rodape, 'k4-rodape'), fontesEl()],
        footer: continuar(X.button),
      });
    }
    // C9. Transicao: o mascote, o que vem agora e "Faltam poucas perguntas".
    function Transicao() {
      const X = T4.transicao;
      paint({
        body: [h('div', { class: 'k4-trans' }, imgMascote('comemora-grande', 'k4-trans-masc', true), titulo(X.title)), pontosEl(X.pontos), h('p', { class: 'k4-falta' }, X.falta)],
        footer: continuar(X.button),
      });
    }
    // C10. "Alem da caneta, o que e mais dificil?": grava mainDifficulty (training, food, both) e decide a ordem do bloco.
    function Alem() {
      const a = ui.a();
      const X = T4.alem;
      const draw = () => paint({
        body: [header(X.title), opts(X.options.map((o) => optionCard({ label: o.label, media: emojiBubble(o.emo), selected: a.mainDifficulty === o.value,
          onPress: () => { a.mainDifficulty = o.value; TF.STEPS = TF.passosV4(a); draw(); autoNext(); } })))],
      });
      draw();
    }
    // C10B. "Resolvido": a frase pela resposta e a tela da solucao do treino, da comida ou dos dois.
    function Resolvido() {
      const a = ui.a();
      const k = T4.explica[a.mainDifficulty] ? a.mainDifficulty : 'both';
      const cfg = T4.explica[k];
      paint({ body: [titulo(T4.resolvido[k]), h('p', { class: 'k4-sub k4-sub-forte' }, cfg.t), celular(imgApp(cfg.img, a)), pontosEl(cfg.p)], footer: continuar() });
    }
    // C11. Vitrine: o que o app faz, junto com a caneta.
    function Vitrine() {
      const X = T4.vitrine;
      paint({ body: [header(X.title, X.sub), pontosEl([...X.itens, ...(CHAVES.telasApp ? X.itensApp : [])])], footer: continuar() });
    }

    // Resumo (48): titulo da caneta e a linha "Desde o inicio do tratamento" (so quem ja aplica e perdeu peso).
    TF.resumoV4 = (a, nome) => {
      if (!TF.usaCanetaV4(a)) return null;
      const X = T4.resumo;
      const dif = jaAplica(a) && a.glp1StartWeightKg != null && a.weightKg != null ? Math.round((a.glp1StartWeightKg - a.weightKg) * 10) / 10 : 0;
      return { titulo: nome ? X.titulo.replace('{nome}', nome) : X.tituloSemNome, linha: dif >= 0.5 ? X.desde.replace('{kg}', TF.formatKg(dif)) : null };
    };
    // Preco (49B) do anuncio de caneta: titulo, beneficios, ancora, FAQ, codigo de indicacao, fontes e aviso. Fora: nada.
    TF.precoV4 = (a) => {
      if (!TF.usaCanetaV4(a)) return null;
      const X = T4.preco;
      const nome = nomeDe(a), kg = kgPerder(a);
      const tit = (kg ? (nome ? X.titulo : X.tituloSemNome) : (nome ? X.tituloUsar : X.tituloUsarSemNome)).replace('{nome}', nome).replace('{kg}', kg || '');
      const porque = h('div', { class: 'fx-card fx-gap12 k4-benef' }, h('h2', { class: 'fx-h2b' }, X.beneficiosTitulo),
        X.beneficios.filter((b) => !b.app || CHAVES.telasApp).map((b) => h('div', { class: 'k4-benef-l' }, icon('checkmark-circle', 22, ui.C.teal), h('div', null, h('b', null, b.t), h('span', null, b.d)))));
      const ancora = CHAVES.ancora && h('p', { class: 'k4-ancora' }, X.ancora);
      const aviso = h('p', { class: 'k4-aviso' }, X.aviso);
      // Codigo de indicacao: com ?ref= no link, nada aparece (ja vai para a Cakto). Sem ele, um link discreto abre o campo.
      let ref = null;
      if (!refDoLink) {
        ref = h('div', { class: 'k4-ref' });
        const desenha = (aberto, msg) => {
          if (!aberto) { ref.replaceChildren(h('button', { type: 'button', class: 'link k4-ref-link', onclick: () => desenha(true) }, a.refCode ? X.refOk.replace('{c}', a.refCode) : X.ref)); return; }
          const input = h('input', { class: 'input form k4-ref-input', type: 'text', autocapitalize: 'characters', autocomplete: 'off', spellcheck: 'false', maxlength: 40,
            placeholder: X.refCampo, 'aria-label': X.refCampo, value: a.refCode || '' });
          input.addEventListener('input', () => { input.value = input.value.toUpperCase(); });
          const aplica = () => { const c = limpaRef(input.value); if (input.value.trim() && !c) { desenha(true, X.refErro); return; } a.refCode = c; desenha(false); };
          // replaceChildren (do navegador) escreve "undefined" se receber undefined: so os elementos que existem.
          ref.replaceChildren(...[h('div', { class: 'k4-ref-linha' }, input, h('button', { type: 'button', class: 'k4-ref-btn', onclick: aplica }, X.refAplicar)),
            msg ? h('p', { class: 'field-erro' }, msg) : null].filter(Boolean));
          setTimeout(() => input.focus(), 50);
        };
        desenha(false);
      }
      return { titulo: tit, porque, ancora, ref, faq: X.faq, aviso, fontes: fontesEl('k4-fontes-preco') };
    };

    // Fora do anuncio de caneta nenhuma tela do v3 e trocada: as daqui so tem ids novos.
    return {
      caneta_momento: Momento, caneta_remedio: Remedio, caneta_dose: Dose, caneta_frequencia: Frequencia, caneta_dia: Dia,
      caneta_dificuldade: DificuldadeTratamento, caneta_solucao: Solucao, caneta_inicio: Inicio, caneta_peso_inicio: PesoInicio,
      caneta_projecao: Projecao, caneta_preocupacoes: Preocupacoes, caneta_preocupacoes_info: PreocupacoesInfo, caneta_antes_depois: AntesDepois,
      caneta_transicao: Transicao, caneta_alem: Alem, caneta_resolvido: Resolvido, caneta_vitrine: Vitrine,
    };
  };
})();
