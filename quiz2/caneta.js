/*
 * Quiz V4 (01/12/2026, so em teste): o v3 de hoje mais o ramo da caneta para emagrecer. So baixa com ?quiz_v4=1
 * (quiz2/retomar.js poe window.TF_V4); o app.js carrega este arquivo depois do v3.js (carregaV3) e registra as telas daqui
 * por cima das do v3 (TF.telasV4). Proposta aprovada por Roberto Rosa em 01/12/2026 (docs/caneta/v4-caneta.md).
 *
 * Regras que nao mudam:
 * - Nunca sugerir dose, calcular seringa, estimar "nivel do remedio no corpo" nem mandar usar, parar ou trocar o remedio.
 *   A dose e so registro (o que a pessoa ja usa ou o que o medico indicou).
 * - Caneta (momento, remedio, dose, frequencia, data e peso do inicio) vai SO no lead (web_leads.answers, com o aceite de
 *   dados de saude). No PostHog, so o ramo (sem_caneta, caneta_quiz, caneta_anuncio) e os step_name das telas novas.
 *   Nada daqui vai para a Meta: o quiz nao tem pixel (CSP do index.html) e o Lead da API de conversoes nao leva respostas.
 * - Quem nao usa caneta ve as mesmas telas do v3; so a explicativa da dificuldade (no lugar do espelho 4B) e a pergunta
 *   da tela 40A (categoria) mudam.
 */
window.TF = window.TF || {};
(function () {
  const Q = (() => { try { return new URLSearchParams(location.search); } catch (e) { return new URLSearchParams(); } })();

  // ==== Chaves (ligar e desligar sem mexer no resto) ====
  // Parametros so de teste, lidos so no V4: v4_entrada=0 (desliga a entrada pelo anuncio), v4_app=1 (liga as telas que
  // dependem do app), v4_ancora=1 (liga a ancora de preco).
  const CHAVES = {
    // Anuncio de caneta (utm_campaign com "caneta" ou ?publico=caneta): o ramo abre logo depois da capa.
    // Desligada: a caneta so aparece na tela de medicamentos (40A), para todo mundo.
    entradaAnuncio: Q.get('v4_entrada') !== '0',
    // Telas que dependem de funcoes que o app ainda nao tem (lembrete da aplicacao, registro de efeitos colaterais).
    // Ligar quando o app tiver as funcoes aprovadas nas lojas.
    telasApp: Q.get('v4_app') === '1',
    // "Uma fracao do que voce ja investe no tratamento" no preco, para o teste futuro. Sem numero.
    // 02/12/2026: a ancora faz parte da oferta de quem usa caneta (ligada; &v4_ancora=0 desliga para o teste A/B).
    ancora: Q.get('v4_ancora') !== '0',
    // Anuncio de caneta no molde comum do Monju e do Monjamy (02/12/2026): ~30 telas. &v4_curto=0 volta ao caminho longo
    // (o v3 inteiro com o ramo da caneta), para comparar.
    caminhoCurto: Q.get('v4_curto') !== '0',
    // Codigo de indicacao vai para a Cakto como cupom, neste parametro (a conferir no painel da Cakto).
    refParamCakto: 'coupon',
  };

  // ==== Remedios: so os com registro na ANVISA (01/12/2026, pela ANVISA/gov.br e pelas bulas; o Bulario bloqueia acesso
  // automatico), mais Manipulado e Outro. Fora: Zepbound (sem registro no Brasil; a tirzepatida da Lilly e vendida como
  // Mounjaro), Retatrutida, TG e Lipoless (proibidos pela ANVISA, RE 214/2026 e RE 690/2026). ====
  // Doses da tabela do Monju (docs/caneta/v4-caneta.md), so para registro. freq: a frequencia que ja vem marcada na tela C4.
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

  // Fontes medicas do preco e do comparativo (conferidas em 01/12/2026: titulo, autores, revista e ano pela API oficial do
  // PubMed; o Bulario e as paginas do PubMed bloqueiam acesso automatico e precisam de um clique de conferencia no navegador).
  const FONTES = [
    { t: 'Bulário Eletrônico: bulas oficiais dos medicamentos', de: 'ANVISA', url: 'https://consultas.anvisa.gov.br/#/bulario/' },
    { t: 'Semaglutida semanal em adultos com sobrepeso ou obesidade (estudo STEP 1)', de: 'Wilding e colegas, New England Journal of Medicine, 2021', url: 'https://pubmed.ncbi.nlm.nih.gov/33567185/' },
    { t: 'Tirzepatida semanal no tratamento da obesidade (estudo SURMOUNT-1)', de: 'Jastreboff e colegas, New England Journal of Medicine, 2022', url: 'https://pubmed.ncbi.nlm.nih.gov/35658024/' },
    { t: 'Prioridades de nutrição para quem usa GLP-1, incluindo treino de força para preservar músculo', de: 'Mozaffarian e colegas, American Journal of Clinical Nutrition, 2025 (4 sociedades médicas)', url: 'https://pubmed.ncbi.nlm.nih.gov/40450457/' },
  ];

  // ==== Textos ====
  const T4 = {
    categoria: {
      title: 'Você usa algum destes no dia a dia?', sub: 'Pode marcar mais de um. Você vai receber lembretes nos horários certos.',
      options: [
        { value: 'medication', label: 'Medicamento', emo: '💊' }, { value: 'supplement', label: 'Suplemento', emo: '🥤' },
        { value: 'glp1', label: 'Caneta para emagrecer', emo: '💉' }, { value: 'none', label: 'Nenhum', emo: '🚫' },
      ],
    },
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
    inicio: { title: 'Quando você começou o tratamento?', sub: 'Você pode mudar isso depois no app.', naoLembro: 'Não lembro a data', erro: 'Confira a data: de 2018 até hoje.' },
    pesoInicio: { title: 'Qual era o seu peso quando começou?', sub: 'Assim o app mostra quanto você já mudou desde o início.' },
    // C7 e C7B (02/12/2026, no lugar da explicativa da caneta): preocupacoes e "o que fazer". Cada cartao diz o que o
    // Tribbo faz, sem prometer resultado. Efeitos colaterais e doses so com a chave telasApp (funcoes que o app ainda vai ter).
    preocupacoes: {
      title: 'O que mais te preocupa daqui pra frente?', sub: 'Pode escolher mais de uma.',
      options: [
        { value: 'lean_mass', label: 'Perder massa magra', emo: '💪' }, { value: 'regain', label: 'Recuperar o peso quando parar', emo: '🔁' },
        { value: 'side_effects', label: 'Efeitos colaterais', emo: '🤢' }, { value: 'dose_errors', label: 'Esquecer ou errar doses', emo: '💉' },
        { value: 'cost', label: 'Gastar com o remédio sem resultado', emo: '💸' },
      ],
      infoTitle: 'Preocupações válidas, e o que fazer', infoSub: 'O que o seu plano faz por cada uma.',
      cartoes: {
        lean_mass: ['Perder massa magra', 'Seu treino de força vem pronto pro seu nível, e você tem uma meta de proteína por dia. Treino de força e proteína ajudam a manter o músculo enquanto você emagrece.'],
        regain: ['Recuperar o peso quando parar', 'O treino e o jeito de comer que você monta agora continuam no app depois da caneta. Quando e como parar o remédio, você combina com o seu médico.'],
        side_effects: ['Efeitos colaterais', 'Anote como você se sente e veja como muda semana a semana. Se for forte ou não passar, leve o resumo do app para quem te acompanha.'],
        dose_errors: ['Esquecer ou errar doses', 'O app te lembra na véspera e no dia da aplicação e guarda o histórico. A dose é sempre a que o seu médico indicou.'],
        cost: ['Gastar com o remédio sem resultado', 'O remédio faz a parte dele. O seu plano cuida do resto: treino, comida e a rotina do dia a dia, um dia de cada vez.'],
        // So quando a pessoa marcou apenas cartoes que estao desligados (chave telasApp).
        geral: ['Anotado', 'Converse sobre isso com quem te acompanha no tratamento. O seu plano cuida do treino e da comida.'],
      },
      soApp: ['side_effects', 'dose_errors'],
      rodape: 'O Tribbo não substitui o seu médico.',
    },
    // "Montando o plano" (v3.js): passos da caneta, como no Monjamy, sem tela nova.
    montando: {
      remedio: 'Personalizando para {r}{f}...', suaCaneta: 'a sua caneta',
      freq: { daily: ': aplicação diária', dailyComp: ': uso diário', weekly: ': aplicação semanal', biweekly: ': aplicação a cada duas semanas', monthly: ': aplicação mensal', custom: ': aplicação a cada {n} dias' },
      lembreteDia: 'Preparando lembretes: {dia}...', lembreteDiario: 'Preparando lembretes: todos os dias...',
    },
    // Explicativas da dificuldade (no lugar do espelho 4B do v3), uma por resposta da 4A.
    explica: {
      training: { t: 'Chega de adivinhar no treino', s: 'Seu treino vem pronto pro seu objetivo, o seu local e o seu tempo.', img: 'treino',
        p: [['🤔', 'Não sabe o que treinar?', 'A ficha do dia já vem montada, com séries e repetições.'],
          ['🎯', 'Não sabe se está fazendo certo?', 'Cada exercício tem o vídeo do movimento e a carga da última vez.'],
          ['📅', 'Não consegue manter?', 'Treino que cabe nos seus dias, e o app te chama na hora certa.']] },
      food: { t: 'Chega de pensar no que comer', s: 'Seu cardápio vem pronto, com o que você gosta.', img: 'cardapio',
        p: [['🍽️', 'Cardápio pronto', 'Refeições do dia a dia, no seu orçamento.'], ['📸', 'Registro por foto', 'Tire uma foto do prato e pronto.'],
          ['🎯', 'Metas do seu objetivo', 'Calorias e proteína calculadas pra você.']] },
      both: { t: 'Treino e alimentação no mesmo plano', s: 'Um ajustando o outro, no mesmo app.', img: 'inicio',
        p: [['🏋️', 'Ficha pronta', 'O que treinar hoje, já definido.'], ['🍽️', 'Cardápio pronto', 'O que comer hoje, com o que você gosta.'],
          ['⭐', 'Um número só', 'O Tribbo Score do dia mostra como você foi nos dois.']] },
      consistency: { t: 'Saiu da rota? Tudo bem.', s: 'Você não perde o que já fez. Abre o app e segue dali.', img: 'progresso',
        p: [['⏰', 'Lembretes na hora certa', 'Treino, refeições e água, sem você precisar lembrar.'], ['📈', 'Seu progresso à vista', 'Peso e evolução, semana a semana.'],
          ['🔁', 'Recomeçar é fácil', 'Perdeu um dia? O plano segue do ponto em que você parou.']] },
      // So com a chave telasApp (funcoes que o app ainda vai ter).
      side_effects: { t: 'Acompanhe como você se sente', s: 'Anote cada sintoma e veja como ele muda semana a semana.', mock: 'sintomas',
        p: [['📝', 'Anote de 0 a 10', 'Registre a intensidade de cada sintoma.'], ['📊', 'Veja a evolução', 'Semana a semana, no mesmo lugar.'],
          ['🩺', 'Leve para a consulta', 'Um resumo pra mostrar ao seu médico.']],
        rodape: 'O Tribbo não substitui o seu médico. Sintoma forte ou que preocupa, fale com quem te acompanha.' },
      dose_routine: { t: 'Nunca mais esqueça a aplicação', s: 'O app te lembra no dia certo e guarda o histórico.', mock: 'lembrete',
        p: [['⏰', 'Lembrete no dia certo', 'Pela frequência que você marcou.'], ['🗂️', 'Histórico das aplicações', 'Tudo anotado, pra você e pro seu médico.'],
          ['💧', 'Rotina junto', 'Água, refeições e treino no mesmo app.']] },
    },
    // Opcoes extras da 4A, so para quem veio do anuncio de caneta e com a chave telasApp.
    dificuldadeCaneta: [{ value: 'side_effects', label: 'Efeitos colaterais da caneta', emo: '🩺' }, { value: 'dose_routine', label: 'Lembrar da aplicação', emo: '💉' }],
    focoCaneta: { side_effects: 'como você se sente com a caneta', dose_routine: 'a rotina da caneta' },
    // Estas 2 respostas da 4A so existem para quem usa caneta: ficam so no lead, nunca no PostHog (app.js, medir).
    dificuldadesSoNoLead: ['side_effects', 'dose_routine'],
    comparativo: {
      title: 'A caneta ajuda a perder peso. O plano ajuda a manter o músculo enquanto você emagrece.',
      so: 'Só a caneta', com: 'Caneta + treino + comida',
      soItens: ['Menos fome', 'Sem plano de treino', 'Sem meta de proteína'],
      comItens: ['Menos fome', 'Treino de força pro seu nível', 'Proteína do dia no prato'],
      texto: 'Treino de força e proteína ajudam a manter o músculo enquanto você emagrece.',
      rodape: 'Resultados variam. Converse com o seu médico sobre o seu tratamento.', button: 'Ver meu plano',
    },
    resumo: { titulo: '{nome}, seu plano para usar junto com a caneta está pronto', tituloSemNome: 'Seu plano para usar junto com a caneta está pronto',
      desde: 'Desde o início do tratamento: −{kg} kg' },
    // Projecao do caminho curto (molde do Monju e do Monjamy), sem numero inventado e com "resultados variam".
    projecao: {
      perder: 'Perder {kg} kg é totalmente possível', manter: 'O caminho está traçado',
      sub: 'E com o seu plano junto da caneta, você sabe o que fazer todo dia.',
      previsao: 'Previsão: {meta} kg em {mes}, no ritmo que você escolheu.', semData: 'No ritmo que você escolheu, sem pressa e sem perder músculo.',
      hoje: 'Hoje', meta: 'Meta',
      pontos: [['🏋️', 'Treino de força', 'Pra emagrecer sem perder músculo.'], ['🍗', 'Proteína todo dia', 'Uma meta pelo seu peso, no seu cardápio.']],
      nota: 'Estimativa a partir das suas respostas. O ritmo real varia de pessoa para pessoa e depende do acompanhamento médico.',
    },
    // Vitrine (molde comum): so o que o app ja faz; os 2 da caneta so com a chave telasApp.
    vitrine: {
      title: 'Vamos te ajudar a chegar lá', sub: 'O que o Tribbo faz por você, junto com a caneta.',
      itens: [['🏋️', 'Treino de força pronto', 'Em casa ou na academia, com a demonstração de cada exercício.'], ['🍽️', 'Cardápio pronto', 'Com o que você gosta, e registro da refeição por foto.'],
        ['🍗', 'Meta de proteína e água', 'Calculadas pelo seu peso.'], ['⭐', 'Tribbo Score', 'Uma nota de 0 a 100 que mostra como foi o seu dia.'], ['📈', 'Sua evolução', 'Peso e progresso, semana a semana.']],
      itensApp: [['💉', 'Lembrete da aplicação', 'No dia certo, com o histórico das doses.'], ['📝', 'Registro de sintomas', 'Pra acompanhar e levar à consulta.']],
    },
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
  TF.entradaCanetaV4 = () => CHAVES.entradaAnuncio && (/caneta/i.test(campanha) || Q.get('publico') === 'caneta');
  TF.usaCanetaV4 = (a) => !!a && Array.isArray(a.medicationCategories) && a.medicationCategories.includes('glp1');
  TF.ramoV4 = (a) => (TF.entradaCanetaV4() ? 'caneta_anuncio' : TF.usaCanetaV4(a) ? 'caneta_quiz' : 'sem_caneta');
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
    glp1Frequency: null, glp1FrequencyDays: null, glp1Weekday: null, glp1StartDate: null, glp1StartWeightKg: null, glp1Concerns: [], refCode: null,
  });
  const vazioV3 = TF.emptyAnswers;
  TF.emptyAnswers = () => ({ ...vazioV3(), ...CAMPOS() });

  // Ordem: o v3 de hoje com o ramo. Anuncio de caneta: momento, remedio, dose e frequencia logo depois da capa, e data e
  // peso do inicio logo depois do peso. Trafego comum: o ramo inteiro logo depois da 40A, fechando com a explicativa.
  TF.passosV4 = (a) => {
    const out = TF.passosV3(a).slice();
    const s = (id, code, section, skip) => ({ id, code, section, skip });
    const nao = (x) => !TF.usaCanetaV4(x);
    const ramo = (sec) => [s('caneta_momento', 'C1', sec, nao), s('caneta_remedio', 'C2', sec, nao), s('caneta_dose', 'C3', sec, nao), s('caneta_frequencia', 'C4', sec, nao),
      s('caneta_dia', 'C4D', sec, (x) => nao(x) || !comDia(x))];
    // Preocupacoes e "o que fazer" (02/12/2026, no lugar da explicativa C7): logo depois da 40A, nos dois caminhos.
    const preoc = (sec) => [s('caneta_preocupacoes', 'C7', sec, nao), s('caneta_preocupacoes_info', 'C7B', sec, nao)];
    const inicio = (sec) => [s('caneta_inicio', 'C5', sec, (x) => !jaAplica(x)), s('caneta_peso_inicio', 'C6', sec, (x) => !jaAplica(x))];
    const depois = (id, lista) => { const i = out.findIndex((p) => p.id === id); if (i >= 0) out.splice(i + 1, 0, ...lista); };
    if (TF.entradaCanetaV4() && CHAVES.caminhoCurto) {
      // Anuncio de caneta, molde comum (02/12/2026): caneta, dificuldade com a solucao, corpo com IMC, inicio, meta, ritmo,
      // projecao, so as perguntas que a ficha e o cardapio precisam, preocupacoes, vitrine, montando, contato, resumo e preco.
      // O resto vai com padrao (TF.padroesCurtoV4) e a pessoa ajusta no app.
      const de = (id) => out.find((p) => p.id === id);
      const ids = (lista, sec) => lista.map((id) => de(id)).filter(Boolean).map((p) => ({ ...p, section: sec || p.section }));
      return [
        ...ids(['capa'], 'objetivo'), ...ramo('objetivo'), ...ids(['main_difficulty', 'espelho_dificuldade'], 'objetivo'),
        ...ids(['birth_date', 'height', 'weight'], 'corpo'), ...inicio('corpo'), ...ids(['target_weight', 'pace'], 'corpo'),
        s('caneta_projecao', '12C', 'corpo', null), ...ids(['activity'], 'corpo'),
        ...ids(['level', 'equipment', 'bodyweight', 'days', 'pain'], 'treino'),
        ...ids(['diet', 'allergies'], 'alimentacao'),
        ...preoc('plano'), s('caneta_vitrine', 'C8', 'plano', null),
        ...ids(['building', 'lead_form', 'plan_summary', 'value', 'price_reveal', 'download'], 'plano'),
      ];
    }
    if (TF.entradaCanetaV4()) { depois('capa', ramo('objetivo')); depois('weight', inicio('corpo')); depois('supplements', preoc('alimentacao')); }
    else depois('supplements', [...ramo('alimentacao'), ...inicio('alimentacao'), ...preoc('alimentacao')]);
    return out;
  };

  // Caminho curto do anuncio: o que nao e perguntado vai com padrao (o app deixa ajustar depois). So preenche o que esta vazio.
  // Objetivo emagrecer; 45 min de treino; sem cardio; corpo todo; plano montado pelo app; 4 refeicoes; como de tudo;
  // orcamento moderado; cardapio montado pelo app; sem nutricionista; tomando remedio (a caneta). Sono: o padrao de 8 h.
  TF.padroesCurtoV4 = (a) => {
    if (!(TF.entradaCanetaV4() && CHAVES.caminhoCurto)) return;
    const P = { goal: 'lose_weight', workoutDuration: 45, doesCardio: 'no', planSetupChoice: 'ai', mealCount: 4, foodBudget: 'moderate',
      mealSetupChoice: 'auto', hasNutritionist: false, supplementsUsage: 'medications' };
    for (const [k, v] of Object.entries(P)) if (a[k] == null) a[k] = v;
    if (!a.muscleFocus.length) a.muscleFocus = ['none'];
    if (!a.foodDislikes.length) a.foodDislikes = ['none'];
  };

  // Campos que vao para o lead alem das respostas (app.js, enviar): o caminho e o codigo de indicacao. Quem nao usa
  // caneta vai com glp1Status 'none' e sem os outros campos da caneta.
  TF.leadV4 = (a) => {
    const usa = TF.usaCanetaV4(a);
    const out = { entryPath: TF.ramoV4(a), refCode: refAtual(a) };
    if (!usa) {
      out.glp1Status = 'none';
      for (const k of ['glp1Medication', 'glp1DoseMg', 'glp1DoseChoice', 'glp1Frequency', 'glp1FrequencyDays', 'glp1Weekday', 'glp1StartDate', 'glp1StartWeightKg']) out[k] = null;
      out.glp1Concerns = [];
    } else {
      if (a.glp1Status !== 'using') { out.glp1StartDate = null; out.glp1StartWeightKg = null; }
      if (!comDia(a)) out.glp1Weekday = null;
    }
    return out;
  };
  // Passos da caneta no "montando o plano" (v3.js): o remedio com a frequencia e, com a chave telasApp, os lembretes.
  // Sem horario: o quiz nao pergunta a hora da aplicacao.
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
  TF.refCaktoV4 = (a) => { const c = refAtual(a); return c ? { param: CHAVES.refParamCakto, codigo: c } : null; };
  TF.V4 = { CHAVES, REMEDIOS, FREQS, FONTES, T4 };
  // maior_dificuldade no PostHog: as respostas da caneta (efeitos colaterais, lembrar da aplicacao) nao vao.
  TF.dificuldadePostHogV4 = (v) => (v && !T4.dificuldadesSoNoLead.includes(v) ? v : null);

  // ==== Telas ====
  TF.telasV4 = (ui, v3) => {
    const { h, svg, icon, paint, header, opts, optionCard, autoNext, primary, caption, next, emojiBubble, ruler, C } = ui;
    const a0 = ui.a();
    for (const [k, v] of Object.entries(CAMPOS())) if (a0[k] === undefined) a0[k] = v;
    // Anuncio de caneta: a 40A ja vem com a caneta marcada (sem perguntar de novo se usa).
    if (TF.entradaCanetaV4() && !a0.medicationCategories.length && a0.supplementsUsage == null) a0.medicationCategories = ['glp1'];
    TF.padroesCurtoV4(a0);
    if (TF.V3 && TF.V3.dificuldade) Object.assign(TF.V3.dificuldade.foco, T4.focoCaneta);

    const usoCategorias = (cats) => {
      const med = cats.includes('medication') || cats.includes('glp1'), sup = cats.includes('supplement');
      return med && sup ? 'both' : med ? 'medications' : sup ? 'supplements' : 'none';
    };
    const pontosEl = (lista) => h('ul', { class: 'k4-pontos' }, lista.map(([emo, tit, txt]) => h('li', null, emojiBubble(emo, 38), h('div', null, h('b', null, tit), h('span', null, txt)))));
    const celular = (src) => h('div', { class: 'k4-cel', 'aria-hidden': 'true' }, h('img', { src, alt: '', decoding: 'async' }));
    const nomeRemedio = (a) => { const r = remedioDe(a); return r && r.value !== 'outro' && r.value !== 'manipulado' ? r.label : null; };
    // Cartoes de exemplo das funcoes que o app ainda vai ter (so com a chave telasApp).
    const mock = (tipo, a) => {
      if (tipo === 'lembrete') {
        const nome = nomeRemedio(a) || 'Sua caneta';
        return h('div', { class: 'k4-mock', 'aria-hidden': 'true' },
          h('div', { class: 'k4-mock-l' }, h('span', { class: 'k4-mock-emo' }, '💉'), h('div', null, h('b', null, `Hoje é dia de ${nome}`), h('span', null, 'Toque para registrar a aplicação'))),
          h('div', { class: 'k4-mock-l' }, h('span', { class: 'k4-mock-emo' }, '💧'), h('div', null, h('b', null, 'Já bebeu água hoje?'), h('span', null, 'Toque pra registrar um copo'))));
      }
      const barra = (nome, n) => h('div', { class: 'k4-bar' }, h('span', null, nome), h('i', null, h('em', { style: { width: `${n * 10}%` } })), h('b', null, `${n}/10`));
      return h('div', { class: 'k4-mock', 'aria-hidden': 'true' }, h('b', { class: 'k4-mock-tit' }, 'Como você se sente hoje'), barra('Enjoo', 3), barra('Cansaço', 2), barra('Prisão de ventre', 1));
    };
    const imgApp = (nome, a) => {
      const I = TF.V3.montando.imgs;
      return nome === 'treino' ? (a.gender === 'male' ? I.treinoHomem : I.treino) : I[nome];
    };

    // 40A. Categoria (todo mundo no V4): Medicamento, Suplemento, Caneta para emagrecer, Nenhum. Varias; Nenhum desmarca as outras.
    function Categoria() {
      const a = ui.a();
      const X = T4.categoria;
      // Anuncio de caneta: a caneta ja vem marcada, entao o botao ja comeca ligado.
      if (a.supplementsUsage == null && a.medicationCategories.length) a.supplementsUsage = usoCategorias(a.medicationCategories);
      const sel = (v) => (v === 'none' ? a.supplementsUsage === 'none' : a.medicationCategories.includes(v));
      const marca = (v) => {
        if (v === 'none') { a.medicationCategories = []; a.supplementsUsage = 'none'; }
        else {
          a.medicationCategories = sel(v) ? a.medicationCategories.filter((x) => x !== v) : [...a.medicationCategories, v];
          a.supplementsUsage = a.medicationCategories.length ? usoCategorias(a.medicationCategories) : null;
        }
        draw();
      };
      const draw = () => paint({
        body: [header(X.title, X.sub), opts(X.options.map((o) => optionCard({ label: o.label, media: emojiBubble(o.emo), selected: sel(o.value), multi: true, onPress: () => marca(o.value) })))],
        footer: [primary(T4.continuar, () => next(), a.supplementsUsage == null)],
      });
      draw();
    }

    // C1. Momento do tratamento: um toque e segue.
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
      const titulo = a.glp1Status === 'planning' ? (comp ? X.planningComp : X.planning) : (comp ? X.usingComp : X.using);
      const draw = () => paint({
        body: [header(titulo, CHAVES.telasApp ? X.sub : X.subSemApp), opts(FREQS.map((f) => optionCard({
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

    // C5. Data do inicio (so quem ja aplica): dd/mm/aaaa, de 2018 ate hoje. "Nao lembro a data" segue sem data.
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
      paint({
        body: [header(X.title, X.sub), input, erro, h('button', { type: 'button', class: 'link k4-link', onclick: () => { a.glp1StartDate = null; next(); } }, X.naoLembro)],
        footer: [btn],
      });
    }

    // C6. Peso do inicio (so quem ja aplica): a regua do peso, comecando no peso atual.
    function PesoInicio() {
      const a = ui.a();
      const X = T4.pesoInicio;
      if (a.glp1StartWeightKg == null) a.glp1StartWeightKg = a.weightKg ?? 75;
      paint({
        fill: true,
        body: [header(X.title, X.sub), h('div', { class: 'middle' }, ruler({ min: TF.MIN_WEIGHT_KG, max: TF.MAX_WEIGHT_KG, step: 0.1, majorEvery: 10, value: a.glp1StartWeightKg, unit: 'kg',
          label: 'Peso no início do tratamento em quilos', onChange: (v) => { a.glp1StartWeightKg = v; } }))],
        footer: [primary(T4.continuar, () => next())],
      });
    }

    // Explicativa: titulo, subtitulo, print do app (ou o cartao de exemplo), 3 pontos e, se houver, o rodape.
    function explicativa(cfg, a) {
      paint({
        body: [header(cfg.t, cfg.s), cfg.mock ? mock(cfg.mock, a) : celular(imgApp(cfg.img, a)), pontosEl(cfg.p), cfg.rodape && caption(cfg.rodape, 'k4-rodape')],
        footer: [primary(T4.continuar, () => next())],
      });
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

    // C7. Preocupacoes (varias). Os 5 itens aparecem sempre; os cartoes de efeitos e doses so com a chave telasApp.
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
    // C7B. "Preocupacoes validas, e o que fazer": um cartao por preocupacao marcada (na ordem da lista).
    function PreocupacoesInfo() {
      const a = ui.a();
      const X = T4.preocupacoes;
      const marcadas = X.options.map((o) => o.value).filter((v) => a.glp1Concerns.includes(v) && (CHAVES.telasApp || !X.soApp.includes(v)));
      const cartoes = (marcadas.length ? marcadas.map((v) => X.cartoes[v]) : [X.cartoes.geral]);
      const emo = (v) => (X.options.find((o) => o.value === v) || {}).emo || '✅';
      paint({
        body: [header(X.infoTitle, X.infoSub), h('div', { class: 'k4-cartoes' }, cartoes.map(([tit, txt], i) => h('div', { class: 'card k4-cartao' },
          h('div', { class: 'k4-cartao-tit' }, emojiBubble(marcadas.length ? emo(marcadas[i]) : '📝', 34), h('b', null, tit)), h('p', null, txt)))),
        caption(X.rodape, 'k4-rodape')],
        footer: [primary(T4.continuar, () => next())],
      });
    }
    // 4B. No lugar do espelho do v3: a explicativa da dificuldade.
    function ExplicaDificuldade() {
      const a = ui.a();
      const cfg = T4.explica[a.mainDifficulty];
      explicativa(cfg && (!cfg.mock || CHAVES.telasApp) ? cfg : T4.explica.both, a);
    }
    // 4A. A mesma do v3; quem veio do anuncio de caneta ganha 2 opcoes (so com a chave telasApp).
    function Dificuldade() {
      const a = ui.a();
      const D = TF.V3.dificuldade;
      const extras = TF.entradaCanetaV4() && CHAVES.telasApp ? T4.dificuldadeCaneta : [];
      const emo = (o) => o.emo || TF.V3.emojis.dificuldade[o.value];
      const draw = () => paint({
        body: [header(D.title), opts([...D.options, ...extras].map((o) => optionCard({ label: o.label, media: emojiBubble(emo(o)), selected: a.mainDifficulty === o.value,
          onPress: () => { a.mainDifficulty = o.value; draw(); autoNext(); } })))],
      });
      draw();
    }

    // Quilos a perder (meta abaixo do peso, 1 kg ou mais) e o nome, para a projecao e o preco.
    const kgPerder = (a) => (a.weightKg != null && a.targetWeightKg != null && a.weightKg - a.targetWeightKg >= 1 ? TF.formatKg(Math.round((a.weightKg - a.targetWeightKg) * 10) / 10) : null);
    const nomeDe = (a) => (a.displayName || '').trim() || ui.firstNameFrom(a.fullName || '') || '';

    // 12C. Projecao do caminho curto: "Perder X kg e totalmente possivel", hoje e meta com a data, 2 pontos e a nota.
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
        footer: [primary(T4.continuar, () => next())],
      });
    }
    // C8. Vitrine: o que o app faz, junto com a caneta (so o que existe; os 2 da caneta com a chave telasApp).
    function Vitrine() {
      const X = T4.vitrine;
      paint({ body: [header(X.title, X.sub), pontosEl([...X.itens, ...(CHAVES.telasApp ? X.itensApp : [])])], footer: [primary(T4.continuar, () => next())] });
    }

    // Fontes (lista com link), no comparativo e no preco.
    const fontesEl = (cls) => FONTES.length > 0 && h('details', { class: `k4-fontes ${cls || ''}` }, h('summary', null, T4.preco.fontes),
      h('ol', null, FONTES.map((f) => h('li', null, h('a', { href: f.url, target: '_blank', rel: 'noopener noreferrer' }, f.t), f.de && h('span', null, ` · ${f.de}`)))));

    // 43R. Quem usa caneta: "So a caneta" contra "Caneta + treino + comida", sem numero. Quem nao usa: a rota do v3.
    function Comparativo() {
      const a = ui.a();
      if (!TF.usaCanetaV4(a)) { v3.rota(); return; }
      const X = T4.comparativo;
      const xis = () => svg('svg', { width: 16, height: 16, viewBox: '0 0 16 16', 'aria-hidden': 'true', style: 'flex:none' }, svg('circle', { cx: 8, cy: 8, r: 8, fill: '#F7B9A8' }), svg('path', { d: 'M5.4 5.4l5.2 5.2M10.6 5.4l-5.2 5.2', stroke: '#C2452D', 'stroke-width': 1.8, 'stroke-linecap': 'round' }));
      const ok = () => svg('svg', { width: 16, height: 16, viewBox: '0 0 16 16', 'aria-hidden': 'true', style: 'flex:none' }, svg('circle', { cx: 8, cy: 8, r: 8, fill: '#2FA36B' }), svg('path', { d: 'M4.5 8.2l2.2 2.2 4.8-4.8', fill: 'none', stroke: '#FFFFFF', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      // O 1o item ("Menos fome") e igual nas duas colunas: check nas duas.
      const coluna = (cls, rot, itens, marca) => h('div', { class: `k4-col ${cls}`, role: 'group', 'aria-label': rot }, h('b', { class: 'k4-col-rot' }, rot),
        h('ul', null, itens.map((t, i) => h('li', null, i === 0 ? ok() : marca(), h('span', null, t)))));
      paint({
        // Titulo longo (aprovado assim): fora do balao do mascote, que corta em 3 linhas a 360 px (como a prova social do v3).
        body: [h('h1', { class: 'v3-prova-tit k4-comp-tit', tabindex: '-1' }, X.title), h('div', { class: 'k4-comp' }, coluna('so', X.so, X.soItens, xis), coluna('com', X.com, X.comItens, ok)),
          h('p', { class: 'k4-comp-txt' }, X.texto), caption(X.rodape, 'k4-rodape'), fontesEl()],
        footer: [primary(X.button, () => next())],
      });
    }

    // Resumo (48) de quem usa caneta: titulo e a linha "Desde o inicio do tratamento" (so quem ja aplica e perdeu peso).
    TF.resumoV4 = (a, nome) => {
      if (!TF.usaCanetaV4(a)) return null;
      const X = T4.resumo;
      const dif = jaAplica(a) && a.glp1StartWeightKg != null && a.weightKg != null ? Math.round((a.glp1StartWeightKg - a.weightKg) * 10) / 10 : 0;
      return { titulo: nome ? X.titulo.replace('{nome}', nome) : X.tituloSemNome, linha: dif >= 0.5 ? X.desde.replace('{kg}', TF.formatKg(dif)) : null };
    };

    // Preco (49B): o cartao da caneta no lugar do "Por que desta vez e diferente", a ancora (chave), o codigo de
    // indicacao discreto e as fontes.
    TF.precoV4 = (a) => {
      const X = T4.preco;
      const usa = TF.usaCanetaV4(a);
      const nome = nomeDe(a), kg = kgPerder(a);
      const titulo = usa && (kg ? (nome ? X.titulo : X.tituloSemNome) : (nome ? X.tituloUsar : X.tituloUsarSemNome)).replace('{nome}', nome).replace('{kg}', kg || '');
      // Beneficios na ordem dos medos, no lugar de "Por que desta vez e diferente".
      const porque = usa && h('div', { class: 'fx-card fx-gap12 k4-benef' }, h('h2', { class: 'fx-h2b' }, X.beneficiosTitulo),
        X.beneficios.filter((b) => !b.app || CHAVES.telasApp).map((b) => h('div', { class: 'k4-benef-l' }, icon('checkmark-circle', 22, ui.C.teal), h('div', null, h('b', null, b.t), h('span', null, b.d)))));
      const ancora = usa && CHAVES.ancora && h('p', { class: 'k4-ancora' }, X.ancora);
      const faq = usa ? X.faq : null;
      const aviso = usa && h('p', { class: 'k4-aviso' }, X.aviso);
      // Codigo de indicacao: com ?ref= no link, nada aparece (ja vai para a Cakto). Sem ele, um link discreto abre o campo.
      let ref = null;
      if (!refDoLink) {
        ref = h('div', { class: 'k4-ref' });
        const desenha = (aberto, msg) => {
          if (!aberto) {
            ref.replaceChildren(h('button', { type: 'button', class: 'link k4-ref-link', onclick: () => desenha(true) }, a.refCode ? X.refOk.replace('{c}', a.refCode) : X.ref));
            return;
          }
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
      return { titulo, porque, ancora, ref, faq, aviso, fontes: usa && fontesEl('k4-fontes-preco') };
    };

    return {
      supplements: Categoria, caneta_momento: Momento, caneta_remedio: Remedio, caneta_dose: Dose, caneta_frequencia: Frequencia,
      caneta_projecao: Projecao, caneta_vitrine: Vitrine, caneta_dia: Dia, caneta_inicio: Inicio, caneta_peso_inicio: PesoInicio, caneta_preocupacoes: Preocupacoes, caneta_preocupacoes_info: PreocupacoesInfo,
      main_difficulty: Dificuldade, espelho_dificuldade: ExplicaDificuldade, rota: Comparativo,
    };
  };
})();
