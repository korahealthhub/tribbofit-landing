// Telas do quiz: desenho e comportamento copiados do onboarding do app, sem servidor.
// Textos e opcoes: perguntas.js. Calculos: calculos.js. Respostas: so na variavel "a", na memoria da pagina.
// Nao usa cookie nem localStorage; o progresso fica no sessionStorage da aba ate o cadastro (ver CHAVE_PROGRESSO). Rede: a medicao de uso (/js/medida.js, PostHog sem cookie),
// que recebe apenas o numero e o nome da tela, o palpite de preco e a loja; nunca as respostas.
// Com TF.PAGAMENTO_ATIVO, o cadastro (tela 48L) manda as respostas, o contato e os aceites para o
// Supabase (web-lead, js/funil.js), so quando a pessoa toca em "Continuar" (tela 48L); a revelacao do
// preco leva para a Cakto. ?retomar=<lead_id>.<assinatura> (ou o link curto do suporte, ?retomar=<token>&cupom=)
// le o lead de volta (web-lead-resume). Cada ida a Cakto e registrada no lead (web-lead-checkout).
(function () {
  'use strict';
  const { T, C } = TF;
  // /quiz2/: 360 ms (no /quiz/, 220) para a pessoa ver o cartao escolhido pulsar com o check antes de avancar.
  const AUTO_ADVANCE_MS = 360;
  const REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  const scrollEl = document.getElementById('scroll');
  const footEl = document.getElementById('foot');
  const topEl = document.getElementById('top');
  // Fim do funil (plano pronto e preco): "Passo n de 2" no topo e o nome ao lado do logo (so com body.fim, ver modoFim).
  const passoEl = document.createElement('span'); passoEl.id = 'passo'; topEl.append(passoEl);
  const marcaEl = document.createElement('span'); marcaEl.id = 'marca'; marcaEl.textContent = 'Tribbo Fit';
  { const lg = document.getElementById('logo'); if (lg) lg.after(marcaEl); }
  const backEl = document.getElementById('back');
  const barEl = document.getElementById('bar');

  // Parametros da URL vindos da /plano/ (utm_source, utm_medium, utm_campaign, utm_content e parecidos).
  // Ficam so na memoria da pagina (TF.utm) e voltam para a /plano/ se a pessoa sair pelo topo.
  const URL_PARAMS = new URLSearchParams(location.search);
  TF.utm = Object.fromEntries(URL_PARAMS);
  delete TF.utm.retomar; delete TF.utm.cupom; // link de volta (?retomar=, &cupom= do link curto): nao e UTM
  // Entrada pelo anuncio (?entrada=objetivo, vindo da /plano/, ver /plano/entrada.js): o quiz abre direto na pergunta do
  // objetivo (igual a qualquer pergunta do quiz), sem a tela de boas-vindas, e o nome vem depois da "projection".
  // Com ?retomar=, vale o link de volta (preco), como sempre. Chave em /js/funil.js (entradaObjetivo).
  // /quiz2/ (16/11/2026): SEMPRE comeca pela pergunta do objetivo (fluxo da entrada do anuncio), com ou sem ?entrada=objetivo;
  // o nome vem depois da "projection". Com ?retomar=, vale o link de volta. ENTRADA_URL: so quem chegou com ?entrada=objetivo
  // (a propriedade entrada=objetivo e o web_quiz_entry_viewed continuam com o mesmo significado).
  const ENTRADA_URL = URL_PARAMS.get('entrada') === 'objetivo' && !URL_PARAMS.has('retomar') && !!(window.TF_FUNIL && window.TF_FUNIL.entradaObjetivo);
  const ENTRADA = !URL_PARAMS.has('retomar');
  delete TF.utm.entrada;
  // Teste A/B da entrada da caneta (04/12/2026, caneta/ir.js): lp=direto ou lp=pagina vem na query. Vai em todos os eventos
  // (como o quiz_variant) e no lead (answers.lp); nao e UTM. Sem lp (ou outro valor): nada muda.
  const LP = ['direto', 'pagina'].includes(URL_PARAMS.get('lp')) ? URL_PARAMS.get('lp') : null;
  delete TF.utm.lp;
  // Embaixadores (07/12/2026, programa de afiliados da Cakto): link /quiz2/?publico=caneta&emb=APELIDO (ou /c/APELIDO/).
  // A lista (apelido -> codigo do ?affiliate= da Cakto no mensal e no anual, que sao produtos diferentes) e /js/embaixadores.js,
  // gerado de /embaixadores.json. Apelido fora da lista: ignorado. Valido: fica no navegador (localStorage tf_emb, com a hora)
  // por 30 dias; um apelido novo valido substitui o anterior (ultimo clique, como o cookie da Cakto), inclusive se a pessoa
  // voltar depois por um anuncio. No checkout: affiliate=codigo do mensal no 6fxjnt9 e affiliate=codigo do anual no anual,
  // em todos os quizzes (codigoAfiliado). Vai no lead como answers.emb; na retomada (?retomar=), vale o do navegador e, sem
  // ele, o answers.emb do lead (outro aparelho). ?affiliate= cru da Cakto: se o codigo e de alguem da lista, vira o
  // embaixador dele; se nao, fica guardado (tf_affiliate) e NAO vai para checkout nenhum (vale o cookie da propria Cakto).
  const EMBS = window.TF_EMBAIXADORES && typeof window.TF_EMBAIXADORES === 'object' ? window.TF_EMBAIXADORES : {};
  const EMB_VALIDADE_MS = 30 * 24 * 60 * 60 * 1000;
  const COD_AF = /^[A-Za-z0-9_-]{1,64}$/;
  const embDaLista = (ap) => (typeof ap === 'string' && Object.prototype.hasOwnProperty.call(EMBS, ap.toLowerCase()) ? ap.toLowerCase() : null);
  const embDoCodigo = (c) => { if (!COD_AF.test(c || '')) return null; for (const [ap, e] of Object.entries(EMBS)) if (e && (e.mensal === c || e.anual === c)) return ap; return null; };
  const embUrl = (() => {
    const apUrl = embDaLista(URL_PARAMS.get('emb')) || embDoCodigo(URL_PARAMS.get('affiliate'));
    try {
      if (apUrl) localStorage.setItem('tf_emb', JSON.stringify({ emb: apUrl, em: Date.now() }));
      const cru = URL_PARAMS.get('affiliate');
      if (cru && !apUrl && COD_AF.test(cru)) localStorage.setItem('tf_affiliate', JSON.stringify({ codigo: cru, em: Date.now() }));
    } catch (e) { /* sem armazenamento: vale so nesta pagina (embUrl) */ }
    return apUrl;
  })();
  // Apelido valendo agora: o desta abertura, o guardado (30 dias) ou o do lead retomado. null = sem embaixador.
  function embAtual() {
    if (embUrl) return embUrl;
    try {
      const g = JSON.parse(localStorage.getItem('tf_emb') || 'null');
      if (g && embDaLista(g.emb) && typeof g.em === 'number' && Date.now() - g.em < EMB_VALIDADE_MS) return embDaLista(g.emb);
    } catch (e) { /* segue */ }
    return lead && lead.emb ? lead.emb : null;
  }
  // Codigo do affiliate para o produto do plano ('mensal' ou 'anual'), ou null.
  function codigoAfiliado(plano) {
    const ap = embAtual();
    const c = ap && EMBS[ap] && EMBS[ap][plano];
    return COD_AF.test(c || '') ? c : null;
  }
  for (const k of ['emb', 'affiliate']) delete TF.utm[k]; // nao sao UTM
  if (ENTRADA) TF.STEPS = TF.ordemEntradaObjetivo(TF.STEPS);
  // Quiz v3 (30/11/2026): a tela 1 e a capa, que ja pergunta o sexo. Ela entra na lista ja aqui (o v3.js chega depois).
  // Quiz V4 (so com ?quiz_v4=1): quem vem do anuncio de caneta abre direto na fase do tratamento (quiz2/caneta.js).
  const V4_CANETA = ENTRADA && window.TF_VARIANTE === 'v3' && !!window.TF_V4 && (/caneta/i.test(URL_PARAMS.get('utm_campaign') || '') || URL_PARAMS.get('publico') === 'caneta');
  if (ENTRADA && window.TF_VARIANTE === 'v3') TF.STEPS = [{ id: V4_CANETA ? 'caneta_momento' : 'capa', code: V4_CANETA ? 'C1' : '1C', section: 'corpo' }, ...TF.STEPS];
  const PRIMEIRA = ENTRADA ? (V4_CANETA ? 'caneta_momento' : window.TF_VARIANTE === 'v3' ? 'capa' : 'goal') : 'welcome';
  // Logo e "Voltar ao site" levam a /plano/ com site=1, que desliga o redirecionamento do anuncio (sem volta infinita).
  const PARAMS_SITE = new URLSearchParams(URL_PARAMS); PARAMS_SITE.delete('retomar'); PARAMS_SITE.delete('cupom'); PARAMS_SITE.delete('entrada');
  PARAMS_SITE.delete('emb'); PARAMS_SITE.delete('affiliate'); // embaixador: ja guardado; a volta ao site nao conta como clique novo
  PARAMS_SITE.set('site', '1'); // sempre, inclusive no link ?retomar= (a /plano/ sem site=1 redireciona para o quiz)
  // Quiz da caneta (V4, 02/12/2026): o logo e o "Voltar ao site" levam a pagina da caneta (/caneta/?site=1), com os mesmos
  // parametros (utm, demo, ref). No funil geral nada muda (/plano/).
  const CANETA_SITE = !!window.TF_V4 && (/caneta/i.test(URL_PARAMS.get('utm_campaign') || '') || URL_PARAMS.get('publico') === 'caneta');
  const SITE = (CANETA_SITE ? '/caneta/' : T.exit.home) + (PARAMS_SITE.toString() ? `?${PARAMS_SITE}` : '');

  let a = TF.emptyAnswers();
  let current = PRIMEIRA;
  let nav = { returnTo: null, chain: [] };
  let timers = [];     // temporizadores da tela atual
  let cleanups = [];   // o que parar ao sair da tela
  let openSheetClose = null;
  let visit = 0;       // cada entrada numa tela
  let seen = new Set(); // animacoes que ja rodaram nesta visita

  // Quiz v3 (30/11/2026): a versao vem do sorteio 50/50 no aparelho, feito no <head> (quiz2/retomar.js, window.TF_VARIANTE):
  // 'control' (tela 1 de hoje + quiz atual) ou 'v3' (tela 1 nova + quiz v3). A flag quiz_v3 do PostHog e so o liga/desliga,
  // tambem no retomar.js. ?quiz_v3=1 ou 0 forca. Regras e telas do v3 em quiz2/v3.js (so baixa para o v3).
  delete TF.utm.quiz_v3; // nao e UTM
  delete TF.utm.tela1;
  let VARIANTE = window.TF_VARIANTE === 'v3' ? 'v3' : 'control';
  const V3 = () => VARIANTE === 'v3' && !!TF.passosV3;
  // Quiz V4 (01/12/2026, so em teste com ?quiz_v4=1, quiz2/retomar.js): o v3 mais o ramo da caneta (quiz2/caneta.js e
  // caneta.css, que so baixam no V4). Sem o parametro, nada do V4 roda. Eventos com quiz_variant 'v4' (fora da leitura v3 x control).
  const V4 = window.TF_VARIANTE === 'v3' && !!window.TF_V4;
  if (V4) for (const k of ['quiz_v4', 'publico', 'ref', 'v4_app', 'v4_ancora']) delete TF.utm[k]; // nao sao UTM
  const passosV = () => (V4 && TF.passosV4 ? TF.passosV4(a) : TF.passosV3(a));
  // Ramo das 1as telas, antes de o caneta.js chegar (a mesma regra de TF.entradaCanetaV4, com a chave ligada).
  const RAMO_INICIAL_V4 = V4_CANETA ? 'caneta_anuncio' : 'sem_caneta';
  // A tela 1 nova e a do v3 (html.tela1-b); quem a ve tem "Emagrecer" e "Definir o corpo" nas telas seguintes.
  const TELA1 = VARIANTE === 'v3' ? 'b' : 'a';
  const nomeObjetivo = (g) => (TELA1 === 'b' && TF.TELA1B.objetivoTxt[g]) || T.triedTitle[g ?? 'improve_health'];
  const titulosFim = () => (TELA1 === 'b' ? { ...T.fim.title, keep: TF.TELA1B.tituloDefinir } : T.fim.title);
  let esperaVariante = null, pedidoV3 = null;
  function carregaV3() {
    if (!pedidoV3) {
      const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'v3.css'; document.head.append(css);
      if (V4) { const css4 = document.createElement('link'); css4.rel = 'stylesheet'; css4.href = 'caneta.css'; document.head.append(css4); }
      pedidoV3 = loadScript('v3.js').then(() => (V4 ? loadScript('caneta.js') : null)).then(() => {
        const v3 = TF.telasV3(ui);
        Object.assign(VIEWS, v3);
        if (V4 && TF.telasV4) Object.assign(VIEWS, TF.telasV4(ui, v3)); // V4: as telas da caneta e as que mudam (caneta.js)
      });
    }
    return pedidoV3;
  }
  function aplicaVariante(v) {
    VARIANTE = v;
    if (V3()) TF.STEPS = passosV();
    ajustaBlocos();
  }
  // v3: o v3.js baixa logo depois de a tela 1 aparecer; se a pessoa responder o objetivo antes, o next() espera ele chegar.
  // Se ele nao chegar (sem rede), a pessoa segue no quiz atual.
  function iniciaVariante() {
    if (VARIANTE !== 'v3') return;
    esperaVariante = carregaV3().then(() => { esperaVariante = null; aplicaVariante('v3'); }, () => { esperaVariante = null; aplicaVariante('control'); });
  }

  // Medicao de uso (PostHog sem cookie). So o numero e o nome tecnico da tela, nunca respostas.
  // Na entrada nova, todos os eventos levam entrada=objetivo (/js/medida.js deixa passar so essa propriedade a mais).
  // Versao do quiz (15/11/2026): quiz_version em todos os eventos do quiz e quizVersion junto das respostas no cadastro.
  const QUIZ_VERSION = 'v2';
  // price_game (23/11/2026): 'off' com o jogo do preco desligado (TF.MOSTRAR_JOGO_PRECO, perguntas.js), 'on' com ele ligado.
  const PRICE_GAME = TF.MOSTRAR_JOGO_PRECO === false ? 'off' : 'on';
  // Quiz v3: quiz_variant, tela1 e maior_dificuldade em todos os eventos (excecao em /js/medida.js).
  const medir = (evento, extra) => { if (window.tribboMedida) window.tribboMedida(evento, { ...extra, quiz_version: QUIZ_VERSION, price_game: PRICE_GAME, quiz_variant: V4 ? 'v4' : VARIANTE, ...(V4 ? { ramo: TF.ramoV4 ? TF.ramoV4(a) : RAMO_INICIAL_V4 } : {}), ...(a && a.mainDifficulty && (!V4 || !TF.dificuldadePostHogV4 || TF.dificuldadePostHogV4(a.mainDifficulty)) ? { maior_dificuldade: a.mainDifficulty } : {}), ...(a && a.metaShape ? { meta_shape: a.metaShape } : {}), ...(ENTRADA_URL ? { entrada: 'objetivo' } : {}), ...(LP ? { lp: LP } : {}) }); };
  const telaInfo = (id) => { const s = TF.STEPS.find((x) => x.id === id); return { step_number: s ? s.code : '', step_name: id }; };
  let comecou = false;
  // Erro numa tela (01/12/2026, hoje so a building do v3): web_quiz_step_error com a tela, o tipo (montar, tick, limite ou
  // limite_oculta), a mensagem tecnica (ate 120 letras, sem dado pessoal) e, so neste evento, o aparelho e o navegador de
  // forma grosseira, tirados do user agent.
  function aparelhoNavegador() {
    const ua = String((navigator && navigator.userAgent) || '');
    const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    const aparelho = ios ? 'ios' : /Android/.test(ua) ? 'android' : 'outro';
    const navegador = /Instagram/.test(ua) ? 'instagram'
      : /FBAN|FBAV|FB_IAB|FBIOS|FB4A/.test(ua) ? 'facebook'
        : /EdgA?\/|EdgiOS|OPR\/|SamsungBrowser|FxiOS|Firefox\/|; wv\)/.test(ua) ? 'outro'
          : /CriOS|Chrome\//.test(ua) ? 'chrome'
            : ios && /Safari\//.test(ua) ? 'safari' : 'outro';
    return { aparelho, navegador };
  }
  function medirErro(tipo, err) {
    try {
      const msg = err ? String((err && err.message) || err).slice(0, 120) : null;
      medir('web_quiz_step_error', { ...telaInfo(current), erro: tipo, ...(msg ? { erro_msg: msg } : {}), ...aparelhoNavegador() });
    } catch (e) { /* a medicao nunca segura a tela */ }
  }

  // Progresso na aba (15/11/2026): se a pagina recarregar (o navegador do Instagram faz isso), o quiz reabre na mesma
  // tela com as respostas. sessionStorage: vale so enquanto a aba estiver aberta; nada de localStorage nem cookie.
  // Guarda so as respostas ate antes do cadastro (tela 48L), sem nome nem nada do contato (fullName e displayName ficam
  // fora; na volta, a tela do nome aparece antes e devolve a pessoa para onde estava). Depois do cadastro enviado, apaga
  // e para de guardar: recarregar dali em diante segue como sempre (sem lead nem Lead na Meta duplicados).
  // Com ?retomar= na URL, vale o link de volta e nada daqui e lido. Tudo com try/catch: sem sessionStorage, o quiz
  // funciona como antes. Reabrir manda web_quiz_restored (e nao repete o web_quiz_started).
  const CHAVE_PROGRESSO = 'tf_quiz2_progresso'; // propria do /quiz2/: nao mistura com o /quiz/ na mesma aba
  let guardaProgresso = true;
  let nomeAposRecarregar = false; // so enquanto desenha a tela do nome que aparece depois de recarregar
  const SEM_CONTATO = ['fullName', 'displayName', 'termsAcceptedAt', 'healthDataConsentAt', 'educationalConsentAt', 'ofertasAceitasEm', 'priceGuess'];
  const indice = (id) => TF.STEPS.findIndex((s) => s.id === id);
  function salvaProgresso(id) {
    if (!guardaProgresso || id === PRIMEIRA || indice(id) < 0 || indice(id) >= indice('lead_form')) return;
    try {
      const r = {};
      for (const k of Object.keys(TF.emptyAnswers())) if (!SEM_CONTATO.includes(k)) r[k] = a[k];
      // Corrigindo uma resposta pelo resumo (ou o nome na volta), guarda a tela para onde ela volta.
      sessionStorage.setItem(CHAVE_PROGRESSO, JSON.stringify({ v: 1, tela: nav.returnTo || id, a: r }));
    } catch (e) { /* sem sessionStorage: segue sem guardar */ }
  }
  function apagaProgresso() { guardaProgresso = false; try { sessionStorage.removeItem(CHAVE_PROGRESSO); } catch (e) { /* nada */ } }
  // Progresso guardado valido nesta aba, ou null.
  function progressoGuardado() {
    try {
      const d = JSON.parse(sessionStorage.getItem(CHAVE_PROGRESSO) || 'null');
      if (!d || d.v !== 1 || typeof d.tela !== 'string' || !d.a || typeof d.a !== 'object') return null;
      // v3 de 29/11 parado na pergunta do sexo (que agora e a capa): reabre na capa (sem sexo) ou na tela seguinte ao objetivo.
      if (d.tela === 'gender' && window.TF_VARIANTE === 'v3') d.tela = d.a && d.a.gender ? 'meta_shape' : 'capa';
      // 30/11/2026: telas que sairam do v3 reabrem na pergunta que veio no lugar (a tela antes de cada uma ja foi respondida).
      const SAIU_V3 = { health: 'pain', pausa_medidas: 'height', pausa_nivel: 'level', experience: 'level', espelho_saude: 'focus', pausa_alimentos: 'dislikes', o_que_muda: 'plan_summary' };
      if (window.TF_VARIANTE === 'v3' && SAIU_V3[d.tela]) d.tela = SAIU_V3[d.tela];
      if ((d.tela === PRIMEIRA && !(PRIMEIRA === 'capa' && d.a && d.a.goal)) || indice(d.tela) < 0 || indice(d.tela) >= indice('lead_form')) return null;
      return d;
    } catch (e) { return null; }
  }
  let planoWeb = 'mensal'; // plano escolhido na tela 49B (so com TF.PAGAMENTO_ATIVO); la, o Anual vem marcado

  // ─── Ajudantes ──────────────────────────────────────────────────────────────

  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    if (props) for (const k of Object.keys(props)) {
      const v = props[k];
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style') Object.assign(el.style, v);
      else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'value') el.value = v;
      else if (k === 'disabled') el.disabled = !!v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    add(el, kids);
    return el;
  }
  function add(el, kids) {
    for (const c of kids.flat(Infinity)) {
      if (c == null || c === false || c === '') continue;
      el.append(c.nodeType ? c : String(c));
    }
    return el;
  }
  function svg(tag, attrs, ...kids) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    if (attrs) for (const k of Object.keys(attrs)) if (attrs[k] != null) el.setAttribute(k, attrs[k]);
    kids.flat(Infinity).forEach((c) => c && el.append(c));
    return el;
  }
  function icon(name, size, color) {
    const d = TF.ICONS[name];
    const s = svg('svg', { width: size, height: size, viewBox: `0 0 ${d[1]} ${d[2]}`, 'aria-hidden': 'true', style: 'flex:none' },
      svg('path', { d: d[0], fill: color || C.icon }));
    return s;
  }
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  // Avanco automatico de tela sem botao (01/12/2026): o temporizador e mais uma reserva 4 s depois. Se o primeiro avancar,
  // a troca de tela (resetScreen) cancela a reserva; se ele falhar, a reserva avanca. A pessoa nunca fica sem saida.
  const avancaEm = (ms) => { later(() => next(), ms); later(() => next(), ms + 4000); };
  const once = (key) => { if (seen.has(key)) return false; seen.add(key); return true; };
  const joinPt = (items) => (items.length <= 1 ? items[0] ?? '' : `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}`);
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const iconOf = (group, v) => TF.OPTION_ICONS[group][v];

  // Reduz a fonte ate caber (adjustsFontSizeToFit do app). lines: linhas maximas.
  function fitText(el, lines, minScale) {
    requestAnimationFrame(() => {
      const base = parseFloat(getComputedStyle(el).fontSize);
      const min = base * minScale;
      let size = base;
      const fits = () => {
        const lh = parseFloat(getComputedStyle(el).lineHeight) || size * 1.25;
        return el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().height <= lh * lines + 2;
      };
      while (!fits() && size > min) { size -= 0.5; el.style.fontSize = `${size}px`; }
    });
  }

  // ─── Pecas (src/components/profileQuestions/ui.tsx) ─────────────────────────

  // ─── Mascote (so no /quiz2/) ────────────────────────────────────────────────
  // Pequeno no topo, a esquerda, com um balao onde ele faz a pergunta da tela. O texto aparece letra a letra (~30 ms
  // por letra); tocar no balao mostra tudo. As imagens (assets/mascote/<momento>.webp) so baixam depois da 1a pergunta.
  // Movimento: entra com um pulinho e "respira" devagar (sem nada disso com "reduzir movimento").
  const MASCOTE = (pose) => `assets/mascote/${pose}.webp`;
  const POSES = ['fala', 'surpresa', 'carregando', 'comemora-pequena', 'comemora-media', 'comemora-grande'];
  // Pose de cada tela (o resto usa 'fala').
  const POSE_TELA = { training_summary: 'comemora-media', energy_reveal: 'comemora-media', food_summary: 'comemora-media', score: 'surpresa', energy: 'carregando' };
  const PRIMEIRA_PERGUNTA = ENTRADA ? 'goal' : 'name';
  let mascoteLigado = false;
  function ligaMascote() {
    if (mascoteLigado) return;
    mascoteLigado = true;
    for (const p of POSES) { const img = new Image(); img.decoding = 'async'; img.src = MASCOTE(p); }
  }
  // Escreve o texto letra a letra no elemento; devolve uma funcao que mostra tudo de uma vez. fim: chamado ao terminar.
  // ms por letra: 18 no balao das perguntas (MS_PERGUNTA), 30 nas falas do mascote sozinho (apresentacao e pausas).
  // As opcoes de resposta aparecem e aceitam toque desde o primeiro instante: o texto nao segura nada.
  const MS_PERGUNTA = 18, MS_FALA = 30;
  function digita(el, texto, fim, ms = MS_FALA) {
    texto = String(texto ?? ''); // 01/12/2026: sem texto, nunca da erro no temporizador
    if (V3()) return digitaNoLugar(el, texto, fim);
    let i = 0, acabou = false;
    const termina = () => { if (acabou) return; acabou = true; el.textContent = texto; if (fim) fim(); };
    if (REDUCED) { termina(); return termina; }
    const passo = () => { if (acabou) return; i += 1; el.textContent = texto.slice(0, i); if (i >= texto.length) termina(); else later(passo, ms); };
    later(passo, ms);
    return termina;
  }
  // Quiz v3 (29/11/2026): o texto inteiro ja montado no tamanho final, com as quebras de linha definitivas e as letras
  // invisiveis, que aparecem no proprio lugar, da esquerda para a direita (34 ms por letra). Nada muda de posicao.
  // Tocar em qualquer lugar da tela mostra tudo; com "reduzir movimento", a frase aparece inteira (v3.css, .lt).
  const MS_V3 = 20; // 01/12/2026: era 34 ms
  function digitaNoLugar(el, texto, fim) {
    let i = 0, acabou = false;
    texto = String(texto ?? '');
    const letras = Array.from(texto, (c) => { const s = document.createElement('span'); s.className = 'lt'; s.textContent = c; return s; });
    el.replaceChildren(...letras);
    // 30/11/2026: o texto invisivel que da o tamanho ao balao tambem letra a letra. Inteiro, ele sai um pouco mais estreito
    // (o espaco entre as letras e ajustado so dentro de um mesmo trecho), e o texto visivel quebrava uma linha a mais e
    // saia do balao (mais no iPhone).
    const fantasma = el.parentNode && el.parentNode.querySelector('.balao-fantasma');
    if (fantasma) fantasma.replaceChildren(...Array.from(texto, (c) => { const s = document.createElement('span'); s.textContent = c; return s; }));
    const toque = () => termina();
    const termina = () => {
      if (acabou) return;
      acabou = true;
      letras.forEach((x) => x.classList.add('on'));
      document.removeEventListener('pointerdown', toque, true);
      if (fim) fim();
    };
    if (REDUCED || !letras.length) { termina(); return termina; } // 01/12/2026: texto vazio termina na hora
    document.addEventListener('pointerdown', toque, true);
    cleanups.push(() => document.removeEventListener('pointerdown', toque, true));
    const passo = () => { if (acabou) return; letras[i].classList.add('on'); i += 1; if (i >= letras.length) termina(); else later(passo, MS_V3); };
    later(passo, MS_V3);
    return termina;
  }
  // Cabecalho com o mascote: a imagem, e o titulo dentro do balao. O titulo inteiro fica reservado (invisivel) por baixo,
  // para a tela nao pular enquanto as letras aparecem; leitores de tela recebem o titulo inteiro (aria-label).
  function cabecalhoMascote(title, subtitle, pose, grande) {
    const p = pose || POSE_TELA[current] || 'fala';
    // Titulo com partes destacadas (ex.: "Voce pode chegar a 80 kg ate..."): sem letra a letra, o titulo aparece inteiro.
    if (typeof title !== 'string') {
      const img0 = h('img', { class: `masc-img${grande ? ' grande' : ''}${once('masc:no') ? ' entra' : ''}`, src: MASCOTE(p), alt: '', 'aria-hidden': 'true', decoding: 'async' });
      const t0 = h('h1', { class: `q-title balao-h1${grande ? ' grande' : ''}`, tabindex: '-1' }, title);
      return h('div', { class: `q-head masc-head${grande ? ' grande' : ''}` }, h('div', { class: 'masc-linha' }, img0, h('div', { class: 'balao' }, t0)), subtitle && h('p', { class: 'q-sub' }, subtitle));
    }
    const primeiraVez = once(`masc:${title}`);
    const img = h('img', { class: `masc-img${grande ? ' grande' : ''}${p !== 'fala' ? ` anim-${p}` : ''}${primeiraVez ? ' entra' : ''}`, src: MASCOTE(p), alt: '', 'aria-hidden': 'true', decoding: 'async' });
    const txt = h('span', { class: 'balao-txt', 'aria-hidden': 'true' }, primeiraVez ? '' : title);
    const t = h('h1', { class: `q-title balao-h1${grande ? ' grande' : ''}`, tabindex: '-1', 'aria-label': title }, h('span', { class: 'balao-fantasma', 'aria-hidden': 'true' }, title), txt);
    let mostraTudo = null;
    const balao = h('div', { class: 'balao', onclick: () => { if (mostraTudo) mostraTudo(); } }, t);
    if (primeiraVez) mostraTudo = digita(txt, title, null, MS_PERGUNTA);
    return h('div', { class: `q-head masc-head${grande ? ' grande' : ''}` }, h('div', { class: 'masc-linha' }, img, balao), subtitle && h('p', { class: 'q-sub' }, subtitle));
  }
  const comMascote = () => mascoteLigado && current !== 'welcome';
  // Imagem do mascote com o movimento do momento (CSS, anim-<pose>): fala balanca, carregando levanta o halter,
  // comemora-pequena da um pulinho, comemora-media pula girando, comemora-grande pula alto e amassa ao cair, surpresa
  // aparece com um "pop". Nas perguntas (mascote pequeno no canto) so a respiracao. Com "reduzir movimento", parado.
  const imgMascote = (pose, cls, animar) => h('img', { class: `masc-img ${cls || ''}${animar ? ` anim-${pose}` : ''}${once(`img:${pose}:${cls}`) ? ' entra' : ''}`,
    src: MASCOTE(pose), alt: '', 'aria-hidden': 'true', decoding: 'async' });
  // Tela cheia do mascote (pausas): grande no centro, o balao logo abaixo (letra a letra; tocar mostra tudo), botao embaixo.
  // sub (so no v3): texto menor logo abaixo do balao; fonte: a linha da fonte, embaixo de tudo.
  function telaMascote(texto, pose, fonte, sub) {
    const txt = h('span', { class: 'balao-txt', 'aria-hidden': 'true' });
    const t = h('h1', { class: 'q-title balao-h1', tabindex: '-1', 'aria-label': texto }, h('span', { class: 'balao-fantasma', 'aria-hidden': 'true' }, texto), txt);
    let mostra = null;
    const balao = h('div', { class: 'balao balao-oi', onclick: () => { if (mostra) mostra(); } }, t);
    paint({ fill: true, body: [h('div', { class: 'cheia' }, imgMascote(pose, 'cheia-img', true), balao, sub && h('p', { class: 'cheia-sub fade' }, sub), fonte && caption(fonte, 'cheia-fonte'))], footer: [primary(TF.V2.continuar, () => next())] });
    mostra = digita(txt, texto);
  }

  // Quiz v3 (30/11/2026): as telas de passagem sairam; a frase util de cada uma vira o subtitulo da pergunta seguinte.
  function notaV3() {
    if (!V3() || !current) return null;
    const ant = TF.prevStep(current, a);
    if (!ant) return null;
    if (ant.id === 'level' && current === 'equipment') return a.fitnessLevel === 'beginner' ? TF.V3.pausaNivel.beginner : TF.V3.pausaNivel.outros;
    // So para quem marcou alguma dor ou condicao de saude (01/12/2026). No v3, dor e saude sao a tela "pain".
    if ((ant.id === 'health' || ant.id === 'pain') && current === 'focus') {
      const marcou = (a.hasPain && a.injuries.length > 0) || a.conditions.some((c) => c !== 'none');
      return marcou ? comNomeV3(TF.V3.espelhoSaude.join(' ')) : null;
    }
    if (ant.id === 'dislikes') return textoPausaAlimentos();
    return null;
  }
  function header(title, subtitle, fixedLines) {
    const nota = notaV3();
    if (nota) subtitle = subtitle ? `${nota} ${subtitle}` : nota;
    if (comMascote()) return cabecalhoMascote(title, subtitle);
    const t = h('h1', { class: `q-title${fixedLines ? ' fixed' : ''}`, tabindex: '-1' }, title);
    if (fixedLines) fitText(t, fixedLines, 0.85);
    return h('div', { class: 'q-head' }, t, subtitle && h('p', { class: 'q-sub' }, subtitle));
  }
  function emojiBubble(ch, size = 42) {
    return h('span', { class: 'bubble emo-b', 'aria-hidden': 'true', style: { width: `${size}px`, height: `${size}px`, fontSize: `${Math.round(size * 0.5)}px` } }, ch);
  }
  // GIF do exercicio (exercicios.js), com fundo cinza claro enquanto carrega; sem GIF na lista, null.
  function gifThumb(nome, size) {
    const src = TF.gifDe && TF.gifDe(nome);
    if (!src) return null;
    return h('span', { class: 'ex-gif', style: { width: `${size}px`, height: `${size}px` } },
      h('img', { src, alt: '', loading: 'lazy', decoding: 'async', width: size, height: size }));
  }
  function bubble(name, size = 42) {
    return h('span', { class: 'bubble', style: { width: `${size}px`, height: `${size}px` } }, icon(name, Math.round(size * 0.5)));
  }
  // Comemoracao pequena (so no /quiz2/): o cartao tocado pulsa e mostra um check (~300 ms). A tela se redesenha logo
  // depois do toque, entao o pulso vai no cartao novo com o mesmo texto, desenhado ate 120 ms depois do toque.
  let pulso = { label: null, ate: 0 };
  function optionCard({ label, desc, ic, media, badge, highlight, selected, multi, locked, onPress, children }) {
    // Quiz v3: emoji da opcao (TF.V3.emojisTela[tela][rotulo], v3.js) no lugar do icone de linha, no mesmo tamanho.
    // Fotos e GIFs (media) ficam como estao; telas sem lista (ou com lesao, doenca e corpo) ficam sem emoji.
    if (!media && !locked && V3() && TF.V3.emojisTela && TF.V3.emojisTela[current] && TF.V3.emojisTela[current][label]) { media = emojiBubble(TF.V3.emojisTela[current][label]); ic = null; }
    const pulsa = selected && pulso.label === label && performance.now() < pulso.ate;
    return h('button', {
      type: 'button', class: `opt${selected ? ' sel' : ''}${highlight ? ' hi' : ''}${locked ? ' locked' : ''}${pulsa && !REDUCED ? ' pulso' : ''}`,
      role: multi ? 'checkbox' : 'radio', 'aria-checked': selected ? 'true' : 'false',
      onclick: (e) => { pulso = { label, ate: performance.now() + 120 }; if (onPress) onPress(e); },
    },
      badge && h('span', { class: 'tag' }, badge),
      media || (ic && bubble(ic)),
      h('span', { class: 'opt-txt' }, h('span', { class: 'opt-label' }, label), desc && h('span', { class: 'opt-desc' }, desc), children),
      h('span', { class: `radio${selected ? ' on' : ''}` }));
  }
  function opts(list) { return h('div', { class: 'opts' }, list); }
  function reactionCard(key, text, ic) {
    return h('div', { class: `reaction${once(`r:${key}`) ? ' fade-up' : ''}`, 'aria-live': 'polite' }, bubble(ic, 34), h('p', null, text));
  }
  function compact({ label, mci, selected, onPress }) {
    return h('button', { type: 'button', class: `compact${selected ? ' sel' : ''}`, role: 'checkbox', 'aria-checked': selected ? 'true' : 'false', onclick: onPress },
      mci && icon(mci, 16),
      h('span', { class: 'compact-txt' }, label),
      h('span', { class: `radio sm${selected ? ' on' : ''}` }));
  }
  function banner({ ic, title, text, children, key }) {
    const anim = key ? once(`b:${key}`) : true;
    return h('div', { class: `banner${anim ? ' fade' : ''}` }, bubble(ic, 36),
      h('div', { class: 'banner-body' }, title && h('div', { class: 'banner-title' }, title), text && h('div', { class: 'banner-txt' }, text), children));
  }
  function iconItem(ic, label) { return h('div', { class: 'icon-item' }, bubble(ic, 36), h('span', null, label)); }
  function primary(label, onPress, disabled) {
    const b = h('button', { type: 'button', class: 'btn', disabled: !!disabled, onclick: () => { if (!b.disabled) onPress(); } }, label);
    return b;
  }
  function textLink(label, onPress, opt = {}) {
    return h('button', { type: 'button', class: `link${opt.left ? ' left' : ''}${opt.soft ? ' soft' : ''}`, onclick: onPress }, label);
  }
  function checkbox(checked, onPress, kids) {
    const label = h('div', {
      class: 'cb', role: 'checkbox', tabindex: '0', 'aria-checked': checked ? 'true' : 'false',
      onclick: (e) => { if (e.target.tagName !== 'A') onPress(); },
      onkeydown: (e) => { if ((e.key === ' ' || e.key === 'Enter') && e.target.tagName !== 'A') { e.preventDefault(); onPress(); } },
    },
      h('span', { class: `cb-box${checked ? ' on' : ''}` }, checked && icon('checkmark', 16, C.onAccent)),
      h('div', { class: 'cb-txt' }, kids));
    return label;
  }
  function caption(text, cls) { return h('p', { class: `caption ${cls || ''}` }, text); }

  // ─── Folhas (src/components/HealthClearanceSheets.tsx e AdjustAnswers.tsx) ──

  function openSheet(build) {
    closeSheet();
    const wrap = h('div', { class: 'sheet-wrap', onclick: (e) => { if (e.target === wrap) close(); } });
    const close = () => { wrap.remove(); document.removeEventListener('keydown', esc); if (openSheetClose === close) openSheetClose = null; };
    const esc = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', esc);
    openSheetClose = close;
    wrap.append(h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true' }, build(close)));
    document.body.append(wrap);
    return close;
  }
  function closeSheet() { if (openSheetClose) openSheetClose(); }
  function shellSheet({ ic, title, body, actions }) {
    return openSheet((close) => [
      h('div', { class: 'sheet-handle' }),
      h('div', { class: 'sheet-scroll' }, h('div', { class: 'sheet-icon' }, icon(ic, 28)), h('h2', { class: 'sheet-title' }, title), body && h('p', { class: 'sheet-body' }, body)),
      h('div', { class: 'sheet-actions' }, actions(close)),
    ]);
  }
  // confirmThen (src/onboarding/stepViews.tsx): valores incomuns pedem confirmacao.
  function confirmThen(question, go) {
    if (!question) { go(); return; }
    openSheet((close) => [
      h('div', { class: 'sheet-handle' }),
      h('h2', { class: 'sheet-title' }, question),
      h('div', { class: 'sheet-actions' }, primary(T.confirm.ok, () => { close(); go(); }), h('button', { type: 'button', class: 'btn-2', onclick: close }, T.confirm.fix)),
    ]);
  }
  function adjustAnswers(rows) {
    return h('button', {
      type: 'button', class: 'adjust-btn',
      onclick: () => openSheet((close) => [
        h('div', { class: 'sheet-handle' }),
        h('h2', { class: 'sheet-title', style: { marginBottom: '6px' } }, T.adjust.title),
        h('div', { class: 'sheet-scroll' }, rows.map((r) => h('button', { type: 'button', class: 'a-row', onclick: () => { close(); r.go(); } },
          h('span', { class: 'a-txt' }, h('span', { class: 'a-topic' }, r.topic), h('span', { class: 'a-value' }, r.value)), icon('chevron-forward', 18)))),
      ]),
    }, icon('options-outline', 17), T.adjust.button);
  }

  // ─── Navegacao (src/onboarding/steps.ts) ────────────────────────────────────

  function update(patch) { Object.assign(a, patch); }
  function next(patch) {
    if (patch) update(patch);
    if (esperaVariante) { const v = visit; esperaVariante.then(() => { if (visit === v) next(); }); return; }
    if (V3()) { TF.STEPS = passosV(); ajustaBlocos(); }
    if (nav.chain.length) {
      const follow = nav.chain.find((id) => TF.applies(TF.stepById(id), a));
      if (follow) { nav.chain = nav.chain.slice(nav.chain.indexOf(follow) + 1); show(follow, true); return; }
    }
    if (nav.returnTo) { const r = nav.returnTo; nav = { returnTo: null, chain: [] }; show(r, true); return; }
    const n = TF.nextStep(current, a);
    if (n) show(n.id, true);
  }
  function goTo(id, opts = {}) {
    const chain = (opts.chain || []).filter((s) => s !== id);
    nav = { returnTo: opts.returnTo || null, chain };
    show(id, true);
  }
  // Na entrada nova, o objetivo e a primeira tela: sem seta de voltar.
  const podeVoltar = (id) => TF.canGoBack(id) && !(ENTRADA && id === PRIMEIRA);
  function goBack() {
    closeSheet();
    if (nav.returnTo) { const r = nav.returnTo; nav = { returnTo: null, chain: [] }; show(r, false); return; }
    if (!podeVoltar(current)) return;
    // /quiz2/: voltar pula a apresentacao do mascote e as pausas (vai direto para a pergunta de antes).
    let p = TF.prevStep(current, a);
    while (p && PULA_NA_VOLTA.has(p.id)) p = TF.prevStep(p.id, a);
    if (p) show(p.id, false);
  }
  const PULA_NA_VOLTA = new Set(['tribu_oi', 'pausa_medidas', 'pausa_nivel', 'pausa_exercicios', 'pausa_alimentos',
    'espelho_dificuldade', 'espelho_obstaculo', 'espelho_tentativa', 'espelho_saude', 'ponte_alimentacao', 'did_you_know_training']);
  // Voltar do navegador ou do celular faz o mesmo que a seta (so memoria da aba).
  let hist = 0;
  history.replaceState({ i: 0 }, '');
  window.addEventListener('popstate', (e) => {
    const i = e.state?.i ?? 0;
    const forward = i > hist;
    hist = i;
    if (forward) return;
    if (openSheetClose) { closeSheet(); pushHist(); return; }
    if (!podeVoltar(current) && !nav.returnTo) { pushHist(); return; }
    goBack();
  });
  function pushHist() { hist += 1; history.pushState({ i: hist }, ''); }
  backEl.append(icon('chevron-back', 26, C.t1));
  backEl.addEventListener('click', () => { history.back(); });

  // Sair do quiz pelo topo (icone ou "Voltar ao site"): sem nenhuma resposta vai direto; com alguma, pergunta antes.
  function leaveQuiz(e) {
    if (e) e.preventDefault();
    medir('web_quiz_exit_clicked', telaInfo(current));
    const go = () => { apagaProgresso(); location.href = SITE; };
    const answered = JSON.stringify(a) !== JSON.stringify(TF.emptyAnswers());
    if (!answered) { go(); return; }
    openSheet((close) => [
      h('div', { class: 'sheet-handle' }),
      h('h2', { class: 'sheet-title' }, T.exit.title),
      h('div', { class: 'sheet-actions' }, primary(T.exit.stay, close), h('button', { type: 'button', class: 'btn-2', onclick: go }, T.exit.leave)),
    ]);
  }
  for (const el of [document.getElementById('logo'), document.getElementById('exit')]) {
    if (!el) continue;
    el.href = SITE;
    el.addEventListener('click', leaveQuiz);
  }

  function resetScreen() {
    timers.forEach(clearTimeout); timers = [];
    cleanups.forEach((f) => f()); cleanups = [];
    closeSheet();
    seen = new Set();
    const c = document.getElementById('confetti');
    if (c) c.remove();
  }
  // Barra de progresso do /quiz2/: 4 blocos com nome (Voce, Treino, Alimentacao, Seu plano; TF.V2.blocos). Os blocos
  // antes do atual ficam cheios; o atual enche pela posicao da tela entre as telas com barra daquele bloco que valem
  // para estas respostas (as puladas nao contam). Indo para frente, o bloco atual nunca volta.
  // Quiz v3: 5 blocos (TF.blocosV3, v3.css).
  let BLOCOS = TF.V2.blocos;
  const blocoDe = (secao) => Math.max(0, BLOCOS.findIndex((b) => b.secoes.includes(secao)));
  let segEls = [...document.querySelectorAll('#bar .bloco')];
  function ajustaBlocos() {
    BLOCOS = V3() ? TF.blocosV3(a) : TF.V2.blocos;
    while (segEls.length < BLOCOS.length) {
      const el = h('div', { class: 'bloco' }, h('span', { class: 'bloco-trilho' }, h('i')), h('span', { class: 'bloco-nome' }));
      barEl.append(el); segEls.push(el);
    }
    barEl.classList.toggle('cinco', BLOCOS.length === 5);
    segEls.forEach((el, k) => { el.hidden = k >= BLOCOS.length; el.querySelector('.bloco-nome').textContent = BLOCOS[k] ? BLOCOS[k].nome : ''; });
  }
  ajustaBlocos();
  let ultimoBloco = { b: 0, f: 0 };
  function pintaBarra(id, forward) {
    const passo = TF.stepById(id);
    let b = blocoDe(passo.section);
    const lista = TF.STEPS.filter((s) => TF.showsProgress(s.id) && TF.applies(s, a) && blocoDe(s.section) === b);
    const i = lista.findIndex((s) => s.id === id);
    let f = i < 0 ? 0 : (i + 1) / lista.length;
    if (V3()) f = 1 - Math.pow(1 - f, 1.6); // v3: mais rapido no comeco
    // Para frente (inclusive ao corrigir uma resposta ou ao pedir o nome depois de recarregar), nao volta de bloco.
    if (forward && b < ultimoBloco.b) { b = ultimoBloco.b; f = ultimoBloco.f; }
    if (forward && ultimoBloco.b === b) f = Math.max(f, ultimoBloco.f);
    ultimoBloco = { b, f };
    segEls.forEach((el, k) => {
      el.classList.toggle('atual', k === b);
      el.classList.toggle('feito', k < b);
      el.querySelector('i').style.width = `${k < b ? 100 : k === b ? Math.round(f * 1000) / 10 : 0}%`;
    });
    barEl.setAttribute('aria-valuenow', Math.round(((b + f) / BLOCOS.length) * 100));
    barEl.setAttribute('aria-valuetext', `${BLOCOS[b].nome}, ${Math.round(f * 100)}%`);
  }
  function show(id, forward) {
    resetScreen();
    visit += 1;
    current = id;
    salvaProgresso(id);
    // web_quiz_started: sair da primeira tela (no quiz de sempre, tocar em "Criar meu plano"; na entrada nova, responder o objetivo).
    if (!comecou && id !== PRIMEIRA) { comecou = true; medir('web_quiz_started'); }
    medir('web_quiz_step_viewed', telaInfo(id));
    if (forward) pushHist();
    const progress = TF.showsProgress(id);
    const back = podeVoltar(id) || !!nav.returnTo;
    topEl.hidden = false;
    barEl.classList.toggle('off', !progress || id === 'capa'); // capa do v3: sem barra
    backEl.classList.toggle('off', !back);
    if (progress) pintaBarra(id, forward);
    // Mascote: liga (e baixa as imagens) depois da 1a pergunta.
    if (!mascoteLigado && TF.STEPS.findIndex((s) => s.id === id) > TF.STEPS.findIndex((s) => s.id === PRIMEIRA_PERGUNTA)) ligaMascote();
    scrollEl.scrollTop = 0;
    if (!isReady(id)) { waitFor(id); return; }
    render(id);
  }
  // Comemoracao media (so no /quiz2/): nas revelacoes do treino, das metas e do cardapio, confete leve por 1 s.
  const CELEBRA_MEDIA = new Set(['training_summary', 'energy_reveal', 'food_summary']);
  function render(id) {
    // 01/12/2026: se a tela der erro ao desenhar, a pessoa nunca fica presa na tela anterior (o botao dela ja aponta para
    // a tela nova): manda o web_quiz_step_error e mostra uma tela com saida (seguir ou tentar de novo; no preco, tentar de
    // novo ou falar com o fundador).
    try { VIEWS[id](); }
    catch (err) {
      medirErro('render', err);
      resetScreen();
      const zap = `https://wa.me/${(window.TF_FUNIL || {}).whatsapp || '5511949268402'}`;
      paint({
        body: [h('div', { class: 'q-head' }, h('h1', { class: 'q-title', tabindex: '-1' }, 'Algo deu errado'), h('p', { class: 'q-sub' }, id === 'price_reveal' ? 'Toque em tentar de novo.' : 'Toque para seguir.'))],
        footer: id === 'price_reveal'
          ? [primary('Tentar de novo', () => show(id, false)), h('a', { class: 'link', href: zap, target: '_blank', rel: 'noopener' }, 'Falar com o fundador no WhatsApp')]
          : [primary('Continuar', () => next()), textLink('Tentar de novo', () => show(id, false))],
      });
    }
    if (CELEBRA_MEDIA.has(id)) confetti(36, 150, 1000);
    const title = scrollEl.querySelector('h1');
    if (title) title.focus({ preventScroll: true });
    scrollEl.scrollTop = 0;
    lookAhead(id);
  }

  // ─── Carregamento sob demanda (so na web) ───────────────────────────────────
  // Os arquivos pesados so baixam perto da tela que usa, para a primeira tela abrir rapido.
  const LAZY = { pain: ['corpo.js'], focus: ['corpo.js'], food_summary: ['alimentos.js', 'cardapio.js'], plan_summary: ['alimentos.js', 'cardapio.js', 'exercicios.js'],
    bodyweight: ['exercicios.js'], training_summary: ['exercicios.js'], how_it_works: ['exercicios.js'],
    // 01/12/2026: o preco do v3 usa o cardapio ("Seus primeiros 7 dias", TF.mealSetupOf). Pelo link ?retomar= o preco abre
    // direto, sem passar pelo resumo: sem isto dava erro (TF.mealSetupOf is not a function).
    price_reveal: ['alimentos.js', 'cardapio.js', 'exercicios.js'] };
  const scripts = {};
  function loadScript(src) {
    if (!scripts[src]) {
      // 01/12/2026: limite de 15 s. Pedido pendurado no 4G (sem onload nem onerror) conta como falha: o v3 segue como control
      // e as telas que esperam o arquivo mostram "Sem conexao" com "Tentar de novo", nunca "Carregando..." para sempre.
      scripts[src] = new Promise((ok, fail) => {
        const el = document.createElement('script');
        const limite = setTimeout(() => { el.onload = el.onerror = null; delete scripts[src]; fail(new Error(`${src} limite`)); }, 15000);
        el.src = src;
        el.onload = () => { clearTimeout(limite); scripts[src].done = true; ok(); };
        el.onerror = () => { clearTimeout(limite); el.remove(); delete scripts[src]; fail(new Error(src)); };
        document.head.append(el);
      });
    }
    return scripts[src];
  }
  // Em ordem: cardapio.js usa a lista de alimentos.js.
  const loadAll = (list) => list.reduce((p, src) => p.then(() => loadScript(src)), Promise.resolve());
  const isReady = (id) => (LAZY[id] || []).every((src) => scripts[src] && scripts[src].done);
  function waitFor(id) {
    const v = visit;
    paint({ body: [h('p', { class: 'q-sub', role: 'status' }, 'Carregando...')] });
    loadAll(LAZY[id]).then(() => {
      if (visit !== v) return;
      enterVisit = -1;
      render(id);
    }, () => {
      if (visit !== v) return;
      paint({ body: [header('Sem conexão', 'Confira a internet e tente de novo.')], footer: [primary('Tentar de novo', () => show(id, false))] });
    });
  }
  // Imagens de cada tela, para baixar antes de a pessoa chegar nela.
  let baPerson = null;
  const beforeAfterPerson = () => baPerson || (baPerson = T.beforeAfter.people[Math.floor(Math.random() * T.beforeAfter.people.length)]);
  function imagesFor(id) {
    switch (id) {
      case 'reviews': return T.reviewList.map((r) => r.photo);
      case 'prova_social': { const p = TF.pessoaProva && TF.pessoaProva(a); return [...(p ? [p.antes, p.depois] : []), ...T.reviewList.map((r) => r.photo)]; }
      case 'meta_shape': return TF.opcoesShape ? TF.opcoesShape(a).map((o) => o.img) : [];
      case 'building': return V3() && TF.V3.montando ? Object.entries(TF.V3.montando.imgs).filter(([k]) => k !== (a.gender === 'male' ? 'treino' : 'treinoHomem')).map(([, v]) => v) : [];
      case 'rota': { const sx = TF.sexoEfetivo ? TF.sexoEfetivo(a) : null; const n = sx === 'f' ? 'mulher' : sx === 'm' ? 'homem' : null; return n ? [`assets/plano/sem_plano_${n}.webp`, `assets/plano/com_plano_${n}.webp`] : []; }
      case 'before_after': { const p = beforeAfterPerson(); return [`assets/antes-depois/${p.id}-antes.webp`, `assets/antes-depois/${p.id}-depois.webp`]; }
      case 'did_you_know_training': return [eduTraining().image];
      case 'did_you_know_food': return [T.edu.muscle.image];
      case 'energy': return ['assets/edu_calorias.webp'];
      case 'energy_reveal': return ['assets/copo_agua.webp'];
      case 'food_summary': { const k = TF.plateKind(a.goal, a.dietType); return [T.plates[k.model][k.veg ? 'veg' : 'meat'].src]; }
      case 'how_it_works': return T.howItWorks.moments.filter((m) => m.image).map((m) => m.image);
      default: return [];
    }
  }
  const fetched = new Set();
  function lookAhead(id) {
    let s = id;
    for (let i = 0; i < 3; i++) {
      let n = null;
      try { n = TF.nextStep(s, a); } catch (e) { n = null; }
      if (!n) return;
      s = n.id;
      loadAll(LAZY[s] || []).catch(() => { /* tenta de novo ao abrir a tela */ });
      let urls = [];
      try { urls = imagesFor(s); } catch (e) { urls = []; }
      urls.forEach((u) => { if (fetched.has(u)) return; fetched.add(u); const img = new Image(); img.decoding = 'async'; img.src = u; });
    }
  }
  let enterVisit = -1;
  // Desenha a tela; pode ser chamada de novo quando uma resposta muda.
  function paint({ body, footer, fill }) {
    const top = scrollEl.scrollTop;
    const first = enterVisit !== visit;
    enterVisit = visit;
    const content = h('div', { class: `content${fill ? ' fill' : ''}${first ? ' enter' : ''}` }, body);
    scrollEl.replaceChildren(content);
    footEl.replaceChildren(...(footer || []).flat().filter(Boolean));
    scrollEl.scrollTop = first ? 0 : top;
  }
  const scrollToEnd = () => later(() => scrollEl.scrollTo({ top: scrollEl.scrollHeight, behavior: REDUCED ? 'auto' : 'smooth' }), 250);
  function autoNext(patch) { later(() => next(patch), AUTO_ADVANCE_MS); }

  // ─── Graficos (src/onboarding/charts.tsx) ───────────────────────────────────

  const DRAW_MS = 1300;
  function smoothPath(pts) {
    if (!pts.length) return '';
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
      d += ` C ${p1.x + (p2.x - p0.x) / 6} ${p1.y + (p2.y - p0.y) / 6} ${p2.x - (p3.x - p1.x) / 6} ${p2.y - (p3.y - p1.y) / 6} ${p2.x} ${p2.y}`;
    }
    return d;
  }
  function drawLine(path, delay) {
    requestAnimationFrame(() => {
      const len = path.getTotalLength() + 2;
      path.style.strokeDasharray = `${len} ${len}`;
      path.style.strokeDashoffset = REDUCED ? 0 : len;
      if (REDUCED) return;
      path.getBoundingClientRect();
      path.style.transition = `stroke-dashoffset ${DRAW_MS}ms cubic-bezier(.33,1,.68,1) ${delay}ms`;
      path.style.strokeDashoffset = 0;
    });
  }
  function fadeIn(el, delay, to = 1) {
    el.style.opacity = REDUCED ? to : 0;
    if (REDUCED) return el;
    el.style.transition = `opacity 300ms ease-out ${delay}ms`;
    requestAnimationFrame(() => requestAnimationFrame(() => { el.style.opacity = to; }));
    return el;
  }
  function lineChart({ series, height = 200, yDomain, haloAt = [], startLabel, endBalloon, endIcon, yTitle, xTitle, label }) {
    const box = h('div', { class: 'chart', role: 'img', 'aria-label': label, style: { height: `${height}px` } });
    const wrap = h('div', null, box, xTitle && h('p', { class: 'axis x-title' }, xTitle));
    requestAnimationFrame(() => {
      const width = box.clientWidth;
      const hasAxes = !!(yTitle || xTitle);
      const pad = { l: hasAxes ? 26 : 16, r: 24, t: endBalloon || endIcon || startLabel ? 44 : 14, b: 16 };
      if (xTitle) wrap.lastChild.style.margin = `6px ${pad.r}px 0 ${pad.l}px`;
      const all = series.flatMap((s) => s.values);
      const [minY, maxY] = yDomain ?? [Math.min(...all), Math.max(...all)];
      const span = maxY - minY || 1;
      const innerW = Math.max(0, width - pad.l - pad.r);
      const innerH = height - pad.t - pad.b;
      const baseY = pad.t + innerH;
      const toPts = (values) => values.map((v, i) => ({ x: pad.l + (i / (values.length - 1)) * innerW, y: pad.t + (1 - (v - minY) / span) * innerH }));
      const s = svg('svg', { width, height });
      const defs = svg('defs');
      s.append(defs);
      [0.25, 0.5, 0.75].forEach((f) => s.append(svg('line', { x1: pad.l, x2: width - pad.r, y1: pad.t + innerH * f, y2: pad.t + innerH * f, stroke: 'rgba(14,26,29,0.06)' })));
      s.append(svg('line', { x1: pad.l, x2: width - pad.r, y1: baseY, y2: baseY, stroke: 'rgba(14,26,29,0.18)' }));
      if (hasAxes) s.append(svg('line', { x1: pad.l, x2: pad.l, y1: pad.t, y2: baseY, stroke: 'rgba(14,26,29,0.18)' }));
      series.forEach((sr, i) => {
        const pts = toPts(sr.values);
        const d = smoothPath(pts);
        const delay = sr.delay ?? 150;
        if (sr.fill) {
          const id = `area${i}`;
          defs.append(svg('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 },
            svg('stop', { offset: 0, 'stop-color': sr.fillColor ?? sr.color, 'stop-opacity': 0.26 }), svg('stop', { offset: 1, 'stop-color': sr.fillColor ?? sr.color, 'stop-opacity': 0.04 })));
          s.append(fadeIn(svg('path', { d: `${d} L ${pts[pts.length - 1].x} ${baseY} L ${pts[0].x} ${baseY} Z`, fill: `url(#${id})` }), delay));
        }
        if (sr.dashed) {
          const p = svg('path', { d, stroke: sr.color, 'stroke-width': sr.width ?? 3, 'stroke-linecap': 'round', fill: 'none', 'stroke-dasharray': '6 6' });
          s.append(fadeIn(p, delay, sr.opacity ?? 1));
        } else {
          if (sr.glow) [[14, 0.10], [8, 0.22]].forEach(([w, o]) => {
            const g = svg('path', { d, stroke: sr.color, 'stroke-opacity': o, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' });
            s.append(g); drawLine(g, delay);
          });
          const p = svg('path', { d, stroke: sr.color, 'stroke-opacity': sr.opacity ?? 1, 'stroke-width': sr.width ?? 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' });
          s.append(p); drawLine(p, delay);
        }
      });
      const main = toPts(series[0].values);
      const first = main[0], last = main[main.length - 1];
      const doneAt = (series[0].delay ?? 150) + DRAW_MS;
      haloAt.forEach((idx) => {
        const p = main[idx];
        if (!p) return;
        const when = (series[0].delay ?? 150) + DRAW_MS * (idx / Math.max(1, main.length - 1));
        s.append(fadeIn(svg('circle', { cx: p.x, cy: p.y, r: 11, fill: series[0].color }), when, 0.22));
        s.append(fadeIn(svg('circle', { cx: p.x, cy: p.y, r: 5, fill: series[0].color }), when));
      });
      if (yTitle) box.append(h('div', { class: 'y-title-box', style: { top: `${pad.t}px`, height: `${innerH}px` } }, h('span', { class: 'axis', style: { width: `${innerH}px` } }, yTitle)));
      box.append(s);
      if (startLabel) box.append(h('div', { class: 'start-label late', style: { left: `${first.x - 4}px`, top: `${first.y - 34}px`, animationDelay: '300ms' } }, startLabel));
      if (endBalloon) box.append(h('div', { class: 'balloon late', style: { left: `${Math.min(last.x - 34, width - 76)}px`, top: `${last.y - 42}px`, animationDelay: `${doneAt}ms` } }, endBalloon));
      if (endIcon) box.append(h('div', { class: 'end-icon late', style: { left: `${last.x - 18}px`, top: `${last.y - 40}px`, animationDelay: `${doneAt}ms` } }, icon(endIcon, 20, C.onAccent)));
    });
    return wrap;
  }
  function chartEnds(l, r) { return h('div', { class: 'chart-ends' }, h('span', null, l), h('span', null, r)); }
  function legend(items) {
    return h('div', { class: 'legend' }, items.map((it) => h('div', { class: 'legend-item' },
      svg('svg', { width: 22, height: 8 }, svg('line', { x1: 1, x2: 21, y1: 4, y2: 4, stroke: it.color, 'stroke-opacity': it.opacity ?? 1, 'stroke-width': it.line === 'solid' ? 3 : 2, 'stroke-linecap': 'round', 'stroke-dasharray': it.line === 'dashed' ? '4 4' : null })),
      h('span', null, it.label))));
  }
  function yoYoChart(label) {
    const height = 220;
    const pad = { l: 26, r: 18, t: 16, b: 30 };
    const routineColor = C.pastelGreen, dietColor = 'rgba(14,26,29,0.45)';
    const box = h('div', { class: 'chart', role: 'img', 'aria-label': label, style: { height: `${height}px` } });
    const xt = h('p', { class: 'axis x-title', style: { margin: `6px ${pad.r}px 0 ${pad.l}px` } }, 'TEMPO');
    requestAnimationFrame(() => {
      const width = box.clientWidth;
      const innerW = Math.max(0, width - pad.l - pad.r), innerH = height - pad.t - pad.b, baseY = pad.t + innerH;
      const [minY, maxY] = TF.CHART.yoyoDomain;
      const y = (v) => pad.t + (1 - (v - minY) / (maxY - minY)) * innerH;
      const toPts = (vals) => vals.map((v, i) => ({ x: pad.l + (i / (vals.length - 1)) * innerW, y: y(v) }));
      const diet = toPts(TF.CHART.yoyoDiet), routine = toPts(TF.CHART.yoyoRoutine);
      const startY = y(100);
      const dietPath = smoothPath(diet), routinePath = smoothPath(routine);
      const dietDelay = 150, routineDelay = 450;
      const at = (start, i, n) => start + DRAW_MS * (i / Math.max(1, n - 1));
      const s = svg('svg', { width, height },
        svg('defs', null, svg('clipPath', { id: 'aboveStart' }, svg('rect', { x: 0, y: 0, width, height: startY }))),
        svg('line', { x1: pad.l, x2: pad.l, y1: pad.t, y2: baseY, stroke: 'rgba(14,26,29,0.18)' }),
        svg('line', { x1: pad.l, x2: width - pad.r, y1: baseY, y2: baseY, stroke: 'rgba(14,26,29,0.18)' }),
        svg('line', { x1: pad.l, x2: width - pad.r, y1: startY, y2: startY, stroke: 'rgba(14,26,29,0.30)', 'stroke-dasharray': '5 5' }));
      s.append(fadeIn(svg('path', { d: `${dietPath} L ${diet[diet.length - 1].x} ${startY} L ${diet[0].x} ${startY} Z`, fill: 'rgba(232,140,140,0.18)', 'clip-path': 'url(#aboveStart)' }), dietDelay + DRAW_MS));
      const dp = svg('path', { d: dietPath, stroke: dietColor, 'stroke-width': 2.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' });
      s.append(dp); drawLine(dp, dietDelay);
      [...TF.CHART.yoyoBottoms, ...TF.CHART.yoyoPeaks].forEach((i) => s.append(fadeIn(svg('circle', { cx: diet[i].x, cy: diet[i].y, r: 3.5, fill: dietColor }), at(dietDelay, i, diet.length))));
      TF.CHART.yoyoBottoms.forEach((i, k) => {
        const tx = svg('text', { x: diet[i].x, y: diet[i].y + 18, 'font-size': 11, 'font-weight': 500, 'font-family': 'Inter', fill: dietColor, 'text-anchor': 'middle' });
        tx.textContent = `Dieta ${k + 1}`;
        s.append(fadeIn(tx, at(dietDelay, i, diet.length)));
      });
      const rp = svg('path', { d: routinePath, stroke: routineColor, 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' });
      s.append(rp); drawLine(rp, routineDelay);
      TF.CHART.yoyoRoutineDots.forEach((i) => {
        const w = at(routineDelay, i, routine.length);
        [[12, 0.12], [8, 0.22], [4.5, 1]].forEach(([r, o]) => s.append(fadeIn(svg('circle', { cx: routine[i].x, cy: routine[i].y, r, fill: routineColor }), w, o)));
      });
      box.append(h('div', { class: 'y-title-box', style: { top: `${pad.t}px`, height: `${innerH}px` } }, h('span', { class: 'axis', style: { width: `${innerH}px` } }, 'PESO')));
      box.append(s);
    });
    return h('div', null, box, xt);
  }
  // src/onboarding/ProjectionChart.tsx
  function projectionKind() {
    const changing = TF.hasWeightChange(a) && a.targetWeightKg != null && !!a.targetDate;
    if (changing) return 'change';
    return a.goal === 'improve_health' ? 'health' : 'maintain';
  }
  function projectionChart() {
    const today = new Date();
    const w = a.weightKg ?? 0;
    const kind = projectionKind();
    if (kind === 'change') {
      const target = a.targetWeightKg;
      const date = TF.fromIsoDate(a.targetDate);
      const points = TF.projectionPoints(w, target, 12).map((p) => p.kg);
      const dom = weightDomain(w, target);
      return [lineChart({
        series: [{ values: points, color: C.t1, fill: true, fillColor: C.teal }], yDomain: dom, haloAt: [0, 4, 8, points.length - 1],
        startLabel: `${TF.formatKg(w)} kg`, endBalloon: `${TF.formatKg(target)} kg`,
        label: `Projeção de ${TF.formatKg(w)} kg hoje para ${TF.formatKg(target)} kg em ${TF.formatDateLong(date, today)}`,
      }), chartEnds('Hoje', TF.formatDateLong(date, today))];
    }
    if (kind === 'health') {
      return [lineChart({ series: [{ values: TF.CHART.scoreWith, color: C.teal, glow: true }], yDomain: [0, 100], endIcon: 'trophy', label: 'Tribbo Score subindo ao longo de 8 semanas' }),
        chartEnds('Tribbo Score hoje', 'Em 8 semanas')];
    }
    const points = TF.projectionPoints(w, null, 20).map((p) => p.kg);
    return [lineChart({ series: [{ values: points, color: C.t1, fill: true, fillColor: C.teal }], yDomain: [w - 3, w + 3], haloAt: [0, points.length - 1], label: `Peso estável em torno de ${TF.formatKg(w)} kg` }),
      chartEnds('Hoje', 'Próximos meses')];
  }
  function weightDomain(cur, target) {
    const lo = Math.min(cur, target), hi = Math.max(cur, target);
    const margin = Math.max(1, (hi - lo) * 0.35);
    return [lo - margin, hi + margin];
  }

  // Confete (no app: react-native-confetti-cannon), mesmas cores.
  function confetti(count, delay, dur = 2700) {
    if (REDUCED) return;
    later(() => {
      const cv = h('canvas', { id: 'confetti' });
      document.body.append(cv);
      const ctx = cv.getContext('2d');
      if (!ctx) { cv.remove(); return; } // 01/12/2026: sem canvas, sem confete (nada mais depende dele)
      const W = cv.width = innerWidth, H = cv.height = innerHeight;
      const colors = [C.teal, C.t1, C.barGreen];
      const parts = Array.from({ length: count }, () => ({
        x: W / 2, y: -20, vx: (Math.random() - 0.5) * 9, vy: 2 + Math.random() * 7, g: 0.09 + Math.random() * 0.05, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, w: 5 + Math.random() * 5, h: 8 + Math.random() * 6, c: colors[Math.floor(Math.random() * 3)],
      }));
      const start = performance.now();
      let raf = 0;
      const tick = (t) => {
        const age = t - start;
        ctx.clearRect(0, 0, W, H);
        ctx.globalAlpha = Math.max(0, 1 - Math.max(0, age - dur * 0.66) / (dur * 0.34));
        parts.forEach((p) => { p.vy += p.g; p.x += p.vx; p.y += p.vy; p.r += p.vr; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore(); });
        if (age < dur) raf = requestAnimationFrame(tick); else cv.remove();
      };
      raf = requestAnimationFrame(tick);
      cleanups.push(() => { cancelAnimationFrame(raf); cv.remove(); });
    }, delay);
  }

  // ─── Regua (src/components/profileQuestions/RulerPicker.tsx) ────────────────

  const TICK = 10;
  function ruler({ min, max, step, majorEvery, value, onChange, unit, highlight, label }) {
    const decimals = String(step).includes('.') ? String(step).split('.')[1].length : 0;
    const totalTicks = Math.round((max - min) / step);
    const fmt = (v) => v.toFixed(decimals).replace('.', ',');
    const valueAt = (i) => Number((min + Math.max(0, Math.min(totalTicks, i)) * step).toFixed(decimals));
    const indexOf = (v) => Math.round((Math.min(max, Math.max(min, v)) - min) / step);
    let shown = value;
    const num = h('span', { class: 'ruler-num' }, fmt(value));
    const track = h('div', { class: 'ruler-track' });
    const spacerL = h('div', { style: { flex: 'none' } });
    const spacerR = h('div', { style: { flex: 'none' } });
    const inner = h('div', { style: { position: 'relative', display: 'flex' } });
    for (let i = 0; i < totalTicks; i += majorEvery) {
      const count = Math.min(majorEvery, totalTicks - i);
      const half = majorEvery % 2 === 0 && count >= majorEvery / 2;
      const seg = h('div', { class: `seg${half ? ' half' : ''}${i + majorEvery >= totalTicks ? ' last' : ''}`, style: { width: `${count * TICK}px` } },
        h('span', null, String(Number(valueAt(i).toFixed(decimals))).replace('.', ',')));
      if (half) seg.style.setProperty('--half', `${(majorEvery / 2) * TICK}px`);
      inner.append(seg);
    }
    let hlEl = null;
    if (highlight) { hlEl = h('div', { class: 'ruler-hl' }); inner.append(hlEl); }
    const paintHl = () => {
      if (!hlEl) return;
      const lo = Math.min(highlight(), shown), hi = Math.max(highlight(), shown);
      hlEl.style.left = `${indexOf(lo) * TICK}px`;
      hlEl.style.width = `${(indexOf(hi) - indexOf(lo)) * TICK}px`;
    };
    track.append(spacerL, inner, spacerR);
    const sc = h('div', {
      class: 'ruler-scroll', tabindex: '0', role: 'slider', 'aria-label': label, 'aria-valuemin': min, 'aria-valuemax': max, 'aria-valuenow': value, 'aria-valuetext': `${fmt(value)} ${unit}`,
    }, track);
    const place = (v, smooth) => sc.scrollTo({ left: indexOf(v) * TICK, behavior: smooth ? 'smooth' : 'auto' });
    let settleT = null;
    const emit = (v) => {
      if (v === shown) return;
      shown = v;
      num.textContent = fmt(v);
      sc.setAttribute('aria-valuenow', v);
      sc.setAttribute('aria-valuetext', `${fmt(v)} ${unit}`);
      paintHl();
      onChange(v);
    };
    sc.addEventListener('scroll', () => {
      emit(valueAt(Math.round(sc.scrollLeft / TICK)));
      clearTimeout(settleT);
      if (!dragging) settleT = setTimeout(() => place(shown, true), 110);
    }, { passive: true });
    sc.addEventListener('keydown', (e) => {
      const dir = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (!dir) return;
      e.preventDefault();
      const v = valueAt(indexOf(shown) + dir);
      place(v, false);
      emit(v);
    });
    // Arrastar com o mouse (no celular, a rolagem nativa ja faz isso).
    let dragging = false, sx = 0, sl = 0;
    sc.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; dragging = true; sx = e.clientX; sl = sc.scrollLeft; sc.classList.add('drag'); sc.setPointerCapture(e.pointerId); });
    sc.addEventListener('pointermove', (e) => { if (dragging) sc.scrollLeft = sl - (e.clientX - sx); });
    const up = () => { if (!dragging) return; dragging = false; sc.classList.remove('drag'); place(shown, true); };
    sc.addEventListener('pointerup', up);
    sc.addEventListener('pointercancel', up);
    requestAnimationFrame(() => {
      const w = sc.clientWidth;
      spacerL.style.width = `${w / 2}px`;
      spacerR.style.width = `${w / 2}px`;
      paintHl();
      place(shown, false);
    });
    return h('div', null,
      h('div', { class: 'ruler-value' }, num, h('span', { class: 'ruler-unit' }, unit)),
      h('div', { class: 'ruler-wrap' }, sc, h('div', { class: 'ruler-mark' })));
  }

  // ─── Telas 1 a 16 (src/onboarding/stepViews.tsx e questions.tsx) ────────────

  function Welcome() {
    const pre = document.getElementById('pre');
    if (pre) { // primeira visita: a tela ja veio pronta no index.html, so liga o botao
      pre.removeAttribute('id');
      enterVisit = visit;
      fitText(pre.querySelector('h1'), 2, 0.85);
      const b = document.getElementById('pre-btn');
      b.removeAttribute('id');
      b.disabled = false; // ?retomar= desliga o botao enquanto consulta; link vencido ou invalido cai aqui
      b.onclick = () => next();
      return;
    }
    paint({
      fill: true,
      body: [header(T.welcome.title, T.welcome.subtitle, 2), h('div', { class: 'cover fade-up', style: { animationDelay: '150ms' } }, h('img', { src: T.welcome.cover, alt: '' }))],
      footer: [primary(T.welcome.button, () => next())],
    });
  }

  const firstNameFrom = (n) => (n ?? '').trim().split(/\s+/)[0]?.slice(0, TF.DISPLAY_NAME_MAX) ?? '';
  const isValidFullName = (n) => n.trim().length <= TF.FULL_NAME_MAX && firstNameFrom(n).length >= TF.NAME_MIN;

  function Name() {
    const go = () => { if (!isValidFullName(a.fullName)) return; const fullName = a.fullName.trim(); next({ fullName, displayName: firstNameFrom(fullName) }); };
    const btn = primary('Continuar', go, !isValidFullName(a.fullName));
    const input = h('input', {
      class: 'input', id: 'nome', type: 'text', value: a.fullName, maxlength: TF.FULL_NAME_MAX, autocomplete: 'name', autocapitalize: 'words', enterkeyhint: 'done', 'aria-label': T.name.label,
      oninput: (e) => {
        const v = e.target.value.replace(/\s{2,}/g, ' ').slice(0, TF.FULL_NAME_MAX);
        if (v !== e.target.value) e.target.value = v;
        a.fullName = v; btn.disabled = !isValidFullName(v);
      },
      onkeydown: (e) => { if (e.key === 'Enter') go(); },
    });
    // Depois de recarregar (progresso da aba), so nesse caso: a linha explica por que o nome aparece de novo.
    paint({ body: [header(V3() ? TF.V3.nome : T.name.title, nomeAposRecarregar ? T.name.reloaded : null), h('label', { class: 'field-label', for: 'nome' }, T.name.label), input], footer: [btn] });
  }

  function Consents() {
    const accepted = !!a.termsAcceptedAt;
    const st = { terms: accepted, educational: accepted, health: accepted };
    const stop = (e) => e.stopPropagation();
    const draw = () => {
      const all = st.terms && st.educational && st.health;
      const [t1, t2, t3, t4] = T.consents.terms;
      paint({
        body: [
          header(T.consents.title, T.consents.subtitle),
          checkbox(st.terms, () => { st.terms = !st.terms; draw(); }, [`${t1} `, h('a', { href: T.links.terms, target: '_blank', rel: 'noopener noreferrer', onclick: stop }, t2), ` ${t3} `, h('a', { href: T.links.privacy, target: '_blank', rel: 'noopener noreferrer', onclick: stop }, t4)]),
          checkbox(st.educational, () => { st.educational = !st.educational; draw(); }, T.consents.educational),
          checkbox(st.health, () => { st.health = !st.health; draw(); }, T.consents.health),
          !all && textLink(T.consents.markAll, () => { st.terms = st.educational = st.health = true; draw(); }, { left: true }),
        ],
        footer: [primary(T.consents.button, () => { const now = new Date().toISOString(); next({ termsAcceptedAt: a.termsAcceptedAt ?? now, educationalConsentAt: a.educationalConsentAt ?? now, healthDataConsentAt: a.healthDataConsentAt ?? now }); }, !all)],
      });
    };
    draw();
  }

  let entradaVista = false;
  function Goal() {
    if (ENTRADA_URL && !entradaVista) { entradaVista = true; medir('web_quiz_entry_viewed'); }
    // Objetivo do v3 (depois da capa): emojis, "Emagrecer" e "Definir o corpo" (mesmos valores) e, a direita, a foto do sexo
    // escolhido na capa, da cintura para cima. Com "Prefiro nao informar", so os emojis.
    // 30/11/2026: no v3 vale sempre, inclusive voltando depois do nome (antes, com o nome, abria o objetivo do control).
    if (TELA1 === 'b' && (!a.displayName || V3())) {
      const B = TF.TELA1B;
      const fotos = B.fotos[a.gender];
      const drawB = () => paint({
        body: [
          header(B.pergunta),
          opts(TF.GOAL_CHOICES.map((g) => {
            const card = optionCard({
              label: B.rotulos[g.value] || g.label, desc: B.descricoes[g.value], media: emojiBubble(B.emojis[g.value]), selected: a.goal === g.value,
              onPress: () => { if (g.value !== a.goal) update({ goal: g.value, targetWeightKg: null, pace: null, targetDate: null }); drawB(); autoNext(); },
            });
            if (fotos) card.insertBefore(h('img', { class: 'obj-foto', src: `assets/shape/${fotos[g.value]}_busto.webp`, alt: '', decoding: 'async' }), card.lastChild);
            return card;
          })),
        ],
      });
      drawB();
      return;
    }
    const draw = () => paint({
      body: [header(a.displayName ? `${a.displayName}, ${T.goal.title}` : cap(T.goal.title), a.displayName ? null : T.goal.subtitle), opts(TF.GOAL_CHOICES.map((g) => optionCard({
        label: g.label, ic: iconOf('goal', g.value), selected: a.goal === g.value,
        onPress: () => { if (g.value !== a.goal) update({ goal: g.value, targetWeightKg: null, pace: null, targetDate: null }); draw(); autoNext(); },
      })))],
    });
    draw();
  }

  function TriedBefore() {
    if (V3()) { VIEWS.tentativa(); return; }
    const draw = () => {
      const r = TF.TRIED_BEFORE_OPTIONS.find((o) => o.value === a.triedBefore);
      paint({
        body: [
          header(`${T.tried.title[0]} ${nomeObjetivo(a.goal)} ${T.tried.title[1]}`),
          opts(TF.TRIED_BEFORE_OPTIONS.map((o) => optionCard({ label: o.label, ic: iconOf('tried', o.value), selected: a.triedBefore === o.value, onPress: () => { a.triedBefore = o.value; draw(); } }))),
          r && reactionCard(a.triedBefore, r.reaction, iconOf('triedReaction', a.triedBefore)),
        ],
        footer: [primary(T.tried.button, () => next(), !a.triedBefore)],
      });
    };
    draw();
  }

  // emojis (so no v3): emoji no lugar do icone de linha, no mesmo tamanho.
  function singleChoice({ title, subtitle, list, field, iconGroup, descs, emojis }) {
    const draw = () => paint({
      body: [header(title, subtitle), opts(list.map((o) => optionCard({
        label: o.label, desc: descs ? o.desc : undefined, ic: iconGroup && !emojis ? iconOf(iconGroup, o.value) : undefined, media: emojis && emojis[o.value] ? emojiBubble(emojis[o.value]) : undefined, selected: a[field] === o.value,
        onPress: () => { a[field] = o.value; draw(); autoNext(); },
      })))],
    });
    draw();
  }
  const Motivation = () => singleChoice({ title: T.motivation.title, list: TF.MOTIVATION_OPTIONS, field: 'mainMotivation', iconGroup: 'motivation', emojis: V3() ? TF.V3.emojis.motivacao : null });

  function Gender() {
    const draw = () => paint({
      body: [
        header(T.gender.title, T.gender.subtitle),
        opts(TF.GENDERS.map((g) => optionCard({ label: g.label, selected: a.gender === g.value, onPress: () => { a.gender = g.value; draw(); if (g.value !== 'prefer_not_to_say') autoNext(); } }))),
        a.gender === 'prefer_not_to_say' && h('p', { class: 'note fade' }, T.gender.note),
      ],
      footer: a.gender === 'prefer_not_to_say' ? [primary('Continuar', () => next())] : [],
    });
    draw();
  }

  // birthDateProblem (src/components/profileQuestions/questions.tsx)
  function birthDateProblem(input, today = new Date()) {
    if (input.length < 10) return null;
    const err = TF.birthDateError(input);
    if (err === TF.UNDER_AGE_ERROR) return T.birth.underage;
    if (err) return err;
    const iso = TF.birthDateToISO(input);
    if (iso && !TF.isAdult(iso, today)) return T.birth.underage;
    return null;
  }
  function BirthDate() {
    const valid = () => a.birthDate.length === 10 && !birthDateProblem(a.birthDate);
    const go = () => { if (valid()) next(); };
    const btn = primary('Continuar', go, !valid());
    const err = h('p', { class: 'error', 'aria-live': 'polite', hidden: true });
    const refresh = () => {
      const p = birthDateProblem(a.birthDate);
      err.hidden = !p; err.textContent = p || '';
      btn.disabled = !valid();
    };
    const input = h('input', {
      class: 'input date', type: 'text', inputmode: 'numeric', autocomplete: 'bday', value: a.birthDate, maxlength: 10, placeholder: 'dd/mm/aaaa', 'aria-label': 'Data de nascimento, dia, mês e ano', enterkeyhint: 'done',
      oninput: (e) => { a.birthDate = TF.formatBirthDate(e.target.value); e.target.value = a.birthDate; refresh(); },
      onkeydown: (e) => { if (e.key === 'Enter') go(); },
    });
    paint({ body: [header(T.birth.title, T.birth.subtitle), input, err], footer: [btn] });
    refresh();
  }

  const defaultHeightCm = (g) => (g === 'male' ? 175 : g === 'female' ? 162 : 168);
  const defaultWeightKg = (g) => (g === 'male' ? 80 : g === 'female' ? 66 : 72);

  function Height() {
    if (a.heightCm == null) a.heightCm = defaultHeightCm(a.gender);
    paint({
      fill: true,
      body: [header(T.height.title), h('div', { class: 'middle' }, ruler({ min: TF.MIN_HEIGHT_CM, max: TF.MAX_HEIGHT_CM, step: 1, majorEvery: 10, value: a.heightCm, unit: 'cm', label: 'Altura em centímetros', onChange: (v) => { a.heightCm = v; } }))],
      footer: [primary('Continuar', () => confirmThen(TF.bodyDataConfirmation({ height: a.heightCm }), () => next()))],
    });
  }

  function bmiBar(value) {
    const pos = Math.min(1, Math.max(0, (value - 15) / 25));
    const widths = [18.5 - 15, 25 - 18.5, 30 - 25, 40 - 30];
    return h('div', { class: 'bmi-scale', 'aria-hidden': 'true' },
      h('div', { class: 'bmi-bar' }, widths.map((w, i) => h('div', { style: { flex: `${w}`, background: C.bmi[i] } }))),
      h('div', { class: 'bmi-mark', style: { left: `${pos * 100}%` } }));
  }
  function bmiBanner(ic, title, value, lines) {
    return banner({ ic, title, key: 'bmi', children: [bmiBar(value), lines.map((l) => h('p', { class: 'banner-txt', style: { marginTop: '4px' } }, l))] });
  }
  // So na web: trava de dados impossiveis. IMC (peso atual ou meta) fora de 13 a 70 nao avanca.
  const IMC_MIN = 13, IMC_MAX = 70;
  const imcPossivel = (kg, cm) => { if (kg == null || cm == null) return true; const b = TF.bmi(kg, cm); return b >= IMC_MIN && b <= IMC_MAX; };
  // Quiz v3 (30/11/2026): a regua do peso abre perto do peso tipico para o sexo, a altura e a idade (IMC medio de adultos
  // no Brasil, ~25,5 nas mulheres e ~26,5 nos homens, subindo um pouco com a idade), arredondado no quilo.
  // Idade pela data de nascimento (gravada como dd/mm/aaaa), ou null.
  function idadeV3() {
    const iso = TF.birthDateToISO && a.birthDate && a.birthDate.length === 10 ? TF.birthDateToISO(a.birthDate) : null;
    return iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? TF.ageOn(iso, new Date()) : null;
  }
  function pesoTipico() {
    if (!a.heightCm) return defaultWeightKg(a.gender);
    const idade = idadeV3() ?? 35;
    const imc = (a.gender === 'male' ? 26.5 : a.gender === 'female' ? 25.5 : 26) + Math.max(-1, Math.min(1.5, (idade - 35) * 0.05));
    return Math.round(imc * (a.heightCm / 100) ** 2);
  }
  function Weight() {
    // v3: sem a faixa do IMC ate a pessoa mexer na regua (ou se ja tinha respondido).
    let mostraFaixa = !V3() || a.weightKg != null || (V4 && TF.usaCanetaV4 && TF.usaCanetaV4(a)); // V4: IMC ao vivo para quem usa caneta
    if (a.weightKg == null) a.weightKg = V3() ? pesoTipico() : defaultWeightKg(a.gender);
    const slot = h('div', { class: 'gap16' });
    const btn = primary('Continuar', () => { if (imcPossivel(a.weightKg, a.heightCm)) confirmThen(TF.bodyDataConfirmation({ weight: a.weightKg }), () => next()); });
    const drawSlot = () => {
      if (a.heightCm == null) return;
      const b = TF.bmi(a.weightKg, a.heightCm);
      const ok = imcPossivel(a.weightKg, a.heightCm);
      btn.disabled = !ok;
      if (ok && !mostraFaixa) { slot.replaceChildren(); return; }
      slot.replaceChildren(ok
        // V4, anuncio de caneta: a etiqueta da faixa (molde Monju x Monjamy) no lugar da frase.
        ? bmiBanner('body-outline', [`${T.weight.bmiTitle} `, h('span', { class: 'hl' }, TF.formatBmi(b))], b, [(TF.faixaImcV4 && TF.faixaImcV4(b, h)) || T.bmiMessage[TF.bmiBand(b)]])
        : h('p', { class: 'error', 'aria-live': 'polite' }, T.weight.impossible));
    };
    drawSlot();
    paint({
      fill: true,
      body: [header(T.weight.title, V3() ? TF.V3.pesoSub : T.weight.subtitle), h('div', { class: 'middle' },
        ruler({ min: TF.MIN_WEIGHT_KG, max: TF.MAX_WEIGHT_KG, step: 0.1, majorEvery: 10, value: a.weightKg, unit: 'kg', label: 'Peso atual em quilos', onChange: (v) => { if (v !== a.weightKg) mostraFaixa = true; a.weightKg = v; drawSlot(); } }), slot)],
      footer: [btn],
    });
  }

  // paceFor e suggestedTarget (src/onboarding/stepViews.tsx); targetWeightProblem (questions.tsx)
  function paceFor(targetKg, today = new Date()) {
    if (a.weightKg == null || targetKg == null || !a.pace) return { pace: null, targetDate: null };
    const dir = TF.weightDirection(a.weightKg, targetKg);
    if (dir === 'maintain') return { pace: null, targetDate: null };
    if (a.pace === 'custom') {
      return a.targetDate && TF.checkCustomDate(today, TF.fromIsoDate(a.targetDate), a.weightKg, targetKg).ok ? { pace: 'custom', targetDate: a.targetDate } : { pace: null, targetDate: null };
    }
    return { pace: a.pace, targetDate: TF.toIsoDate(TF.targetDateFor(today, a.weightKg, targetKg, TF.paceRate(dir, a.pace))) };
  }
  function suggestedTarget(goal, currentKg, heightCm) {
    const round1 = (n) => Math.round(n * 10) / 10;
    if (goal === 'lose_weight') return round1(Math.max(heightCm ? TF.minHealthyWeight(heightCm) : 0, currentKg * 0.92));
    if (goal === 'gain_muscle') return round1(currentKg * 1.05);
    return currentKg;
  }
  function targetWeightProblem(goal, currentKg, targetKg, heightCm) {
    if (targetKg == null || currentKg == null || heightCm == null || !goal) return null;
    if (!TF.isPlausibleWeight(targetKg)) return TF.WEIGHT_ERROR;
    if (!imcPossivel(targetKg, heightCm)) return T.target.impossible;
    const issue = TF.targetWeightIssue({ goal, currentKg, targetKg, heightCm });
    if (!issue) return null;
    if (issue.kind === 'below_healthy') return `${T.target.belowA} ${issue.minKg} kg.`;
    return issue.goal === 'lose_weight' ? T.target.wrongLose : T.target.wrongGain;
  }
  function targetBanner(currentKg, targetKg, heightCm) {
    const dir = TF.weightDirection(currentKg, targetKg);
    if (dir === 'maintain') return null;
    const big = dir === 'lose' && (currentKg - targetKg) / currentKg > TF.BIG_LOSS_FRACTION;
    const title = dir === 'lose'
      ? [`${T.target.loseA} `, h('span', { class: 'hl' }, `${TF.lossPercent(currentKg, targetKg)}%`), ` ${T.target.loseB}`]
      : [`${T.target.gainA} `, h('span', { class: 'hl' }, `${TF.formatKg(targetKg - currentKg)} kg`)];
    const message = dir === 'gain' ? T.target.gainMsg : big ? T.target.bigMsg : T.target.okMsg;
    const tb = TF.bmi(targetKg, heightCm);
    return bmiBanner('flag-outline', title, tb, [[`${T.target.bmi} `, h('span', { class: 'strong' }, TF.formatBmi(tb))], message]);
  }
  function TargetWeight() {
    const current = a.weightKg ?? defaultWeightKg(a.gender);
    const metaV4 = V4 && TF.metaV4 ? TF.metaV4() : null; // V4, anuncio de caneta: titulo do molde e o cartao -X kg
    if (a.targetWeightKg == null) a.targetWeightKg = suggestedTarget(a.goal, current, a.heightCm);
    const slot = h('div');
    const btn = primary('Continuar', () => confirmThen(TF.bodyDataConfirmation({ targetWeight: a.targetWeightKg }), () => next({ ...paceFor(a.targetWeightKg) })));
    const drawSlot = () => {
      const problem = targetWeightProblem(a.goal, current, a.targetWeightKg, a.heightCm);
      btn.disabled = !!problem;
      slot.replaceChildren(...[
        problem ? h('p', { class: 'error', 'aria-live': 'polite' }, problem)
          : metaV4 ? h('div', { class: 'gap16' }, TF.cartaoMetaV4(current, a.targetWeightKg, h))
          : a.heightCm != null ? (() => { const b = targetBanner(current, a.targetWeightKg, a.heightCm); return b && h('div', { class: 'gap16' }, b); })() : null,
      ].filter(Boolean));
    };
    drawSlot();
    paint({
      fill: true,
      body: [metaV4 ? header(metaV4.title, metaV4.sub) : header(T.target.title), h('div', { class: 'middle' },
        ruler({ min: TF.MIN_WEIGHT_KG, max: TF.MAX_WEIGHT_KG, step: 0.1, majorEvery: 10, value: a.targetWeightKg, unit: 'kg', highlight: () => current, label: 'Meta de peso em quilos', onChange: (v) => { a.targetWeightKg = v; drawSlot(); } }),
        slot,
        a.goal === 'improve_health' && h('div', { class: 'gap12' }, textLink(T.target.keep, () => next({ targetWeightKg: null, pace: null, targetDate: null }))))],
      footer: [btn],
    });
  }

  function paceLines(kgPerWeek, date, days, today) {
    return h('span', { class: 'pace-lines' },
      kgPerWeek != null && h('span', { class: 'pace-line' }, icon('locate-outline', 16, C.t2), `${TF.formatKg(kgPerWeek)} ${T.pace.perWeek}`),
      h('span', { class: 'pace-line' }, icon('calendar-outline', 16, C.t2), `${TF.formatDateLong(date, today)} · ${T.pace.inDays} ${days} ${T.pace.days}`));
  }
  function Pace() {
    const today = new Date();
    const currentKg = a.weightKg, targetKg = a.targetWeightKg;
    const dir = TF.weightDirection(currentKg, targetKg);
    const minDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7, 12);
    const maxDate = new Date(today.getFullYear() + 3, today.getMonth(), today.getDate(), 12); // so na web: ate 3 anos
    let picking = false, unsafe = null, tooFar = false;
    const pickDate = (picked) => {
      tooFar = picked.getTime() > maxDate.getTime();
      if (tooFar) { unsafe = null; draw(); scrollToEnd(); return; }
      const date = picked.getTime() < minDate.getTime() ? minDate : picked;
      const check = TF.checkCustomDate(today, date, currentKg, targetKg);
      if (check.ok) { unsafe = null; update({ pace: 'custom', targetDate: TF.toIsoDate(date) }); draw(); return; }
      unsafe = check.safeDate;
      draw();
      scrollToEnd();
    };
    const draw = () => {
      const customDate = a.pace === 'custom' && a.targetDate ? TF.fromIsoDate(a.targetDate) : null;
      const suggested = TF.targetDateFor(today, currentKg, targetKg, TF.paceRate(dir, 'recommended'));
      const pickerValue = new Date(Math.min(Math.max((customDate ?? suggested).getTime(), minDate.getTime()), maxDate.getTime()));
      paint({
        body: [
          header(T.pace.title),
          opts([
            ...TF.PACE_OPTIONS.map((o) => {
              const rate = TF.paceRate(dir, o.value);
              const date = TF.targetDateFor(today, currentKg, targetKg, rate);
              return optionCard({
                label: o.label, desc: o.desc, badge: o.value === 'recommended' ? T.pace.badge : null, selected: a.pace === o.value,
                onPress: () => { unsafe = null; tooFar = false; picking = false; update({ pace: o.value, targetDate: TF.toIsoDate(date) }); draw(); },
                children: paceLines(TF.weeklyKg(currentKg, rate), date, TF.daysUntil(today, date), today),
              });
            }),
            optionCard({ label: T.pace.custom, selected: a.pace === 'custom', onPress: () => { picking = true; draw(); const i = scrollEl.querySelector('.date-native'); if (i) { i.focus(); try { i.showPicker?.(); } catch (e) { /* sem seletor: segue o campo */ } } }, children: customDate ? paceLines(null, customDate, TF.daysUntil(today, customDate), today) : null }),
          ]),
          picking && h('input', {
            class: 'date-native', type: 'date', value: TF.toIsoDate(pickerValue), min: TF.toIsoDate(minDate), max: TF.toIsoDate(maxDate), 'aria-label': T.pace.custom,
            onchange: (e) => { if (e.target.value) pickDate(TF.fromIsoDate(e.target.value)); },
          }),
          tooFar && h('p', { class: 'error', 'aria-live': 'polite' }, T.pace.tooFar),
          unsafe && h('div', { class: 'gap16' }, banner({
            ic: 'information-circle-outline', key: 'unsafe',
            text: [`${T.pace.unsafeA} `, h('span', { class: 'strong' }, TF.formatDateLong(unsafe, today)), '.'],
            children: textLink(`${T.pace.use} ${TF.formatDateLong(unsafe, today)}`, () => { update({ pace: 'custom', targetDate: TF.toIsoDate(unsafe) }); unsafe = null; picking = false; draw(); }, { left: true }),
          })),
          caption(T.pace.reference, 'gap16'),
        ],
        footer: [primary('Continuar', () => next(), !a.pace || !a.targetDate)],
      });
    };
    draw();
  }

  function YoYo() {
    paint({
      body: [
        header(T.yoYo.title, a.triedBefore === 'many' ? T.yoYo.subtitleMany : null, 2),
        h('div', { class: 'card chart-card' }, yoYoChart('Com dieta restritiva o peso cai e volta acima do inicial três vezes, cada vez mais alto; com rotina cai aos poucos e se mantém'),
          legend([{ label: T.yoYo.legendRoutine, color: C.pastelGreen, line: 'solid' }, { label: T.yoYo.legendDiet, color: 'rgba(14,26,29,0.45)', line: 'solid' }])),
        h('p', { class: 'body gap18' }, T.yoYo.body),
        h('div', { class: 'banners' }, banner({ ic: 'document-text-outline', text: T.yoYo.source })),
      ],
      footer: [primary(T.yoYo.button, () => next())],
    });
  }

  // "Roberto, você pode chegar a..." ou, sem nome ainda (entrada nova: o nome vem depois), "Você pode chegar a...".
  const comNomeOuNao = (txt) => (a.displayName ? `${a.displayName}, ${txt}` : cap(txt));
  function Projection() {
    const today = new Date();
    const w = a.weightKg ?? 0;
    const kind = projectionKind();
    // Quiz v3: titulos curtos (ate 2 linhas a 360 px): "Voce pode chegar a 68 kg em maio de 2027" e "Seu foco: manter 78 kg com
    // mais disposicao". O banner de cima fica so com a parte que tem fonte.
    const C3 = V3() && TF.V3.curtos;
    const mesAno = (iso) => new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(TF.fromIsoDate(iso));
    const title = kind === 'change'
      ? (C3 ? [`${C3.projecao[0]} `, h('span', { class: 'hl' }, `${TF.formatKg(a.targetWeightKg)} kg`), ` ${C3.projecao[1]} `, h('span', { class: 'hl' }, mesAno(a.targetDate))]
        : [`${comNomeOuNao(T.projection.canReach)} `, h('span', { class: 'hl' }, `${TF.formatKg(a.targetWeightKg)} kg`), ` ${T.projection.until} `, h('span', { class: 'hl' }, TF.formatDateLong(TF.fromIsoDate(a.targetDate), today))])
      : kind === 'health' ? comNomeOuNao(T.projection.health)
        : TELA1 === 'b' && a.goal === 'maintain_weight' ? (C3 ? C3.definir : TF.TELA1B.previsaoDefinir)
          : C3 ? C3.manter.replace('{kg}', TF.formatKg(w)) : `${T.projection.maintain[0]} ${TF.formatKg(w)} ${T.projection.maintain[1]}`;
    paint({
      body: [
        header(title),
        // v3 (30/11/2026): sem meta de peso (definir, saude, gestacao/amamentacao), um resumo sem prazo no lugar do grafico.
        V3() && kind !== 'change'
          ? h('div', { class: 'card v3-semprazo' }, emojiBubble(a.goal === 'maintain_weight' ? '💪' : '❤️', 44), h('p', null, a.goal === 'maintain_weight' ? TF.V3.semPrazo.definir : TF.V3.semPrazo.outros))
          : h('div', { class: 'card chart-card' }, projectionChart()),
        V3() && kind === 'change' && VIEWS.scoreNaPrevisao(), // sem meta de peso: so o resumo (30/11/2026)
        h('div', { class: 'banners' }, banner({ ic: 'sparkles-outline', text: C3 ? C3.banner1 : T.projection.banner1 }), banner({ ic: 'information-circle-outline', text: T.projection.banner2 })),
      ],
      footer: [primary(T.projection.button, () => next())],
    });
    confetti(60, 1300);
  }

  function Score() {
    paint({
      body: [
        header(T.score.title),
        h('div', { class: 'card chart-card' },
          lineChart({
            series: [{ values: TF.CHART.scoreWith, color: C.teal, glow: true, delay: 400 }, { values: TF.CHART.scoreWithout, color: C.t2, width: 2, opacity: 0.6, dashed: true }],
            height: 220, yDomain: [0, 100], endIcon: 'trophy', yTitle: T.score.y, xTitle: T.score.x, label: 'Com o Tribbo Fit a evolução sobe até o troféu; sem rotina cai até zero',
          }),
          legend([{ label: T.score.with, color: C.teal, line: 'solid' }, { label: T.score.without, color: C.t2, opacity: 0.6, line: 'dashed' }])),
        h('div', { class: 'checks' }, iconItem('trophy-outline', T.score.item1), iconItem('notifications-outline', T.score.item2)),
        caption(T.score.caption, 'gap18'),
      ],
      footer: [primary(T.score.button, () => next())],
    });
  }

  function stars(size) {
    return h('div', { class: 'stars', 'aria-label': '5 estrelas' }, Array.from({ length: 5 }, () => icon('star', size, C.gold)));
  }
  // Um depoimento (foto, nome, 5 estrelas e texto): na tela de avaliacoes e na do preco.
  const depoimento = (r) => [
    h('div', { class: 'rev-head' }, h('img', { class: 'avatar', src: r.photo, alt: '' }), h('div', { class: 'rev-who' }, h('div', { class: 'rev-name' }, r.name), stars(13))),
    h('p', { class: 'rev-txt' }, `"${r.text}"`)];
  function Reviews() {
    paint({
      body: [
        header(`${T.reviews.titleA} ${T.reviews.peopleLabel} ${T.reviews.titleB}`, T.reviews.subtitle),
        h('div', { class: 'reviews' }, T.reviewList.map((r) => h('div', { class: 'card' }, depoimento(r)))),
      ],
      footer: [primary(T.reviews.button, () => next())],
    });
  }

  function Acquisition() {
    const draw = () => paint({
      body: [header(T.acquisition.title), opts(TF.ACQUISITION_OPTIONS.map((o) => optionCard({
        label: o.label, ic: o.icon, selected: a.acquisitionSource === o.value, onPress: () => { a.acquisitionSource = o.value; draw(); autoNext(); },
      })))],
    });
    draw();
  }

  function BeforeAfter() {
    const p = beforeAfterPerson();
    paint({
      body: [
        header(T.beforeAfter.title),
        h('div', { class: 'photos' }, h('img', { src: `assets/antes-depois/${p.id}-antes.webp`, alt: `${p.name}, antes` }), h('i'), h('img', { src: `assets/antes-depois/${p.id}-depois.webp`, alt: `${p.name}, depois` })),
        h('div', { class: 'who' },
          h('div', { class: 'name-row' }, h('div', { class: 'name-group' }, h('b', null, p.name), icon('checkmark-circle', 18, C.verified)), h('span', null, `· ${p.city}, ${p.uf}`)),
          caption(T.beforeAfter.disclaimer, 'disclaimer')),
      ],
      footer: [primary('Continuar', () => next())],
    });
  }

  const Activity = () => singleChoice({ title: T.activity.title, list: TF.ACTIVITY_LEVEL_OPTIONS, field: 'activityLevel', descs: true });

  // Sono: src/components/profileQuestions/questions.tsx, SleepWeekEditor.tsx e SleepGoalStepper.tsx
  const DAY_SHORT = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
  const DAY_DATA = [1, 2, 3, 4, 5, 6, 0];
  const WEEKDAYS = [1, 2, 3, 4, 5];
  const WEEKEND = [6, 0];
  const DEFAULT_TIMES = { bedtime: '23:00', waketime: '07:00' };
  const schedulesFor = (mode, week, weekend) => (mode === 'same'
    ? [{ id: 'all', days: [...DAY_DATA], ...week }]
    : [{ id: 'weekdays', days: WEEKDAYS, ...week }, { id: 'weekend', days: WEEKEND, ...(weekend ?? week) }]);
  const timesOf = (s) => (s ? { bedtime: s.bedtime, waketime: s.waketime } : DEFAULT_TIMES);
  const formatGoal = (v) => { const hi = Math.floor(v); const mi = Math.round((v - hi) * 60); return mi > 0 ? `${hi}h${String(mi).padStart(2, '0')}` : `${hi}h`; };
  const formatSleepHours = (v) => { const w = Math.floor(v); const m = Math.round((v - w) * 60); return m > 0 ? `${w} h ${String(m).padStart(2, '0')}` : `${w} h`; };
  const VS_GOAL = { below: { color: C.barYellow, ic: 'arrow-down-circle' }, on_goal: { color: C.barGreen, ic: 'checkmark-circle' }, above: { color: C.barBlue, ic: 'arrow-up-circle' } };

  function sleepDuration(bedtime, waketime, goal) {
    const hours = TF.sleepHours(bedtime, waketime);
    const vs = TF.sleepVsGoal(hours, goal);
    return h('div', { class: 'duration' }, icon(VS_GOAL[vs].ic, 18, VS_GOAL[vs].color),
      h('span', null, `${formatSleepHours(Math.round(hours * 4) / 4)} ${T.sleep.ofSleep} · `, h('span', { style: { color: VS_GOAL[vs].color } }, T.sleep.vs[vs])));
  }
  function timeRows(bedtime, waketime, onChange, refresh) {
    return h('div', { class: 'rows' }, [['bedtime', bedtime, 'moon-outline', T.sleep.bedtime], ['waketime', waketime, 'sunny-outline', T.sleep.waketime]].map(([kind, val, ic, lb]) => h('div', { class: 'row' },
      bubble(ic, 36), h('span', { class: 'row-label' }, lb),
      // O numero fica em texto, sempre em 24 h como no app; o campo nativo so abre o seletor do aparelho.
      h('label', { class: 'time-box' }, h('b', null, val), h('input', {
        class: 'time-input', type: 'time', value: val, 'aria-label': lb,
        oninput: (e) => { if (e.target.value) { e.target.previousSibling.textContent = e.target.value; onChange(kind, e.target.value); refresh(); } },
        onclick: (e) => { try { e.target.showPicker?.(); } catch (err) { /* segue o campo */ } },
      })))));
  }
  function Sleep() {
    if (a.sleepSchedules.length === 0) a.sleepSchedules = schedulesFor('same', DEFAULT_TIMES);
    const draw = () => {
      const schedules = a.sleepSchedules;
      const mode = a.sleepMode;
      const week = timesOf(schedules[0]);
      const weekend = timesOf(schedules.find((s) => s.id === 'weekend') ?? schedules[1]);
      const setMode = (m, list) => { a.sleepMode = m; a.sleepSchedules = list; draw(); };
      // Trocar um horario atualiza a duracao e a dica no lugar: redesenhar a tela ao sair do campo
      // engolia o toque seguinte no celular.
      const live = [];
      const refresh = () => live.forEach((f) => f());
      const durationSlot = (getTimes) => {
        const el = h('div');
        const up = () => { const t = getTimes(); el.replaceChildren(sleepDuration(t.bedtime, t.waketime, a.sleepGoalHours)); };
        up(); live.push(up);
        return el;
      };
      const setTime = (which, kind, t) => {
        const w2 = which === 'week' ? { ...week, [kind]: t } : week;
        const e2 = which === 'weekend' ? { ...weekend, [kind]: t } : weekend;
        a.sleepSchedules = schedulesFor(mode === 'weekend' ? 'weekend' : 'same', w2, e2);
        week.bedtime = w2.bedtime; week.waketime = w2.waketime; weekend.bedtime = e2.bedtime; weekend.waketime = e2.waketime;
      };
      const goalCard = h('div', { class: 'card' },
        h('p', { class: 'card-title' }, T.sleep.goal),
        h('div', { class: 'stepper' },
          h('button', { type: 'button', 'aria-label': 'Diminuir meta de sono', onclick: () => { a.sleepGoalHours = Math.max(4, Math.round((a.sleepGoalHours - 0.5) * 2) / 2); draw(); } }, icon('remove', 18, C.t1)),
          h('b', null, formatGoal(a.sleepGoalHours)),
          h('button', { type: 'button', 'aria-label': 'Aumentar meta de sono', onclick: () => { a.sleepGoalHours = Math.min(12, Math.round((a.sleepGoalHours + 0.5) * 2) / 2); draw(); } }, icon('add', 18, C.t1))),
        caption(T.sleep.goalNote, 'center-cap'));
      let rest;
      if (mode === 'custom') {
        const covered = new Set(schedules.flatMap((s) => s.days));
        const uncovered = DAY_DATA.filter((d) => !covered.has(d));
        const toggleDay = (id, day) => {
          const target = a.sleepSchedules.find((s) => s.id === id);
          if (!target) return;
          const has = target.days.includes(day);
          a.sleepSchedules = a.sleepSchedules
            .map((s) => (s.id === id ? { ...s, days: has ? s.days.filter((d) => d !== day) : [...s.days, day] } : has ? s : { ...s, days: s.days.filter((d) => d !== day) }))
            .filter((s) => s.days.length > 0);
          draw();
        };
        rest = h('div', { class: 'card gap12' },
          caption(T.sleep.tap),
          h('div', { style: { marginTop: '10px' } }, schedules.map((s) => h('div', { class: 'sw-card' },
            h('div', { class: 'sw-days' }, DAY_DATA.map((day, vi) => h('button', { type: 'button', class: `sw-day${s.days.includes(day) ? ' on' : ''}`, role: 'checkbox', 'aria-checked': s.days.includes(day) ? 'true' : 'false', 'aria-label': T.sleep.dayNames[vi], onclick: () => toggleDay(s.id, day) }, DAY_SHORT[vi]))),
            timeRows(s.bedtime, s.waketime, (k, t) => { a.sleepSchedules = a.sleepSchedules.map((x) => (x.id === s.id ? { ...x, [k]: t } : x)); }, refresh),
            durationSlot(() => a.sleepSchedules.find((x) => x.id === s.id) ?? s)))),
          uncovered.length > 0 && h('div', { class: 'sw-uncovered' },
            h('span', null, `${T.sleep.uncovered} ${uncovered.map((d) => T.sleep.dayNames[DAY_DATA.indexOf(d)]).join(', ')}`),
            h('button', { type: 'button', class: 'add-btn', onclick: () => { a.sleepSchedules = [...a.sleepSchedules, { id: `s${Date.now()}`, days: uncovered, bedtime: '23:00', waketime: '07:00' }]; draw(); } }, icon('add-circle-outline', 18, C.t1), T.sleep.add)),
          textLink(T.sleep.same, () => setMode('same', schedulesFor('same', timesOf(a.sleepSchedules[0])))));
      } else {
        const tipSlot = h('div');
        const upTip = () => tipSlot.replaceChildren(...(mode === 'weekend' && TF.wakeDiffMinutes(week.waketime, weekend.waketime) > TF.WAKE_REGULARITY_LIMIT_MIN ? [h('div', { class: 'gap12' }, banner({ ic: 'bulb-outline', text: T.sleep.tip, key: 'tip' }))] : []));
        upTip(); live.push(upTip);
        rest = [
          h('div', { class: 'card gap12' },
            mode === 'weekend' && h('p', { class: 'card-title' }, T.sleep.weekdays),
            timeRows(week.bedtime, week.waketime, (k, t) => setTime('week', k, t), refresh),
            durationSlot(() => week)),
          h('div', { class: 'card gap12 switch-row' }, h('span', null, T.sleep.switch),
            h('button', { type: 'button', class: 'switch', role: 'switch', 'aria-checked': mode === 'weekend' ? 'true' : 'false', 'aria-label': T.sleep.switch, onclick: () => { const on = mode !== 'weekend'; setMode(on ? 'weekend' : 'same', schedulesFor(on ? 'weekend' : 'same', week, week)); } })),
          mode === 'weekend' && h('div', { class: 'card gap12' },
            h('p', { class: 'card-title' }, T.sleep.weekend),
            timeRows(weekend.bedtime, weekend.waketime, (k, t) => setTime('weekend', k, t), refresh),
            durationSlot(() => weekend)),
          mode === 'weekend' && tipSlot,
          textLink(T.sleep.custom, () => setMode('custom', a.sleepSchedules)),
        ];
        // v3 (01/12/2026): so o horario de dormir e de acordar (sem "fim de semana diferente" e "personalizar por dia").
        if (V3()) rest = rest[0];
      }
      paint({ body: [V3() ? header(TF.V3.sono.title, TF.V3.sono.subtitle) : header(T.sleep.title), goalCard, rest, !V3() && null], footer: [primary('Continuar', () => next())] });
    };
    draw();
  }

  // ─── Telas 17 a 29 (stepViewsTreino.tsx e treinoQuestions.tsx) ──────────────

  // Quiz v3 (30/11/2026): nivel e tempo de treino na mesma tela; grava fitnessLevel e trainingExperience com os mesmos
  // valores de antes. Continuar quando as duas estiverem respondidas.
  function Level() {
    if (!V3()) { singleChoice({ title: T.level.title, subtitle: T.level.subtitle, list: TF.FITNESS_LEVELS, field: 'fitnessLevel', iconGroup: 'level', descs: true }); return; }
    const N = TF.V3.nivelTempo;
    let segunda = null;
    const draw = (rolar) => {
      segunda = h('h2', { class: 'v3-pergunta2' }, N.experiencia);
      paint({
        body: [
          header(N.title, T.level.subtitle),
          opts(TF.FITNESS_LEVELS.map((o) => optionCard({ label: o.label, desc: o.desc, selected: a.fitnessLevel === o.value, onPress: () => { const prim = !a.fitnessLevel; a.fitnessLevel = o.value; draw(prim && !a.trainingExperience); } }))),
          segunda,
          opts(TF.EXPERIENCE_OPTIONS.map((o) => optionCard({ label: o.label, selected: a.trainingExperience === o.value, onPress: () => { a.trainingExperience = o.value; draw(); } }))),
          a.trainingExperience === 'never' && reactionCard('never', T.experience.reaction, 'play-circle-outline'),
        ],
        footer: [primary('Continuar', () => next(), !a.fitnessLevel || !a.trainingExperience)],
      });
      if (rolar && !REDUCED) later(() => segunda.scrollIntoView({ behavior: 'smooth', block: 'start' }), 250);
    };
    draw();
  }
  function Experience() {
    const draw = () => paint({
      body: [
        header(T.experience.title),
        opts(TF.EXPERIENCE_OPTIONS.map((o) => optionCard({ label: o.label, selected: a.trainingExperience === o.value, onPress: () => { a.trainingExperience = o.value; draw(); if (o.value !== 'never') autoNext(); } }))),
        a.trainingExperience === 'never' && reactionCard('never', T.experience.reaction, 'play-circle-outline'),
      ],
      footer: a.trainingExperience === 'never' ? [primary('Continuar', () => next())] : [],
    });
    draw();
  }
  const Equipment = () => singleChoice({ title: T.equipment.title, list: TF.EQUIPMENT_OPTIONS, field: 'equipment', iconGroup: 'equipment', descs: true });
  function Bodyweight() {
    const MOVE_ICONS = { squat: 'body-outline', push_up: 'barbell-outline', pull_up: 'barbell-outline', none: 'remove-circle-outline' };
    const MOVE_GIFS = { squat: 'Agachamento livre (peso do corpo)', push_up: 'Flexão de braço', pull_up: 'Barra fixa' };
    const draw = () => paint({
      body: [
        header(T.bodyweight.title, T.bodyweight.subtitle),
        opts(nenhumaPrimeiro(T.bodyweight.moves).map((o) => optionCard({
          label: o.label, desc: o.desc, multi: true, selected: a.bodyweightMoves.includes(o.value), ic: o.value === 'none' ? MOVE_ICONS.none : undefined,
          media: o.value !== 'none' ? (gifThumb(MOVE_GIFS[o.value], 56) || bubble(MOVE_ICONS[o.value], 56)) : undefined,
          onPress: () => { a.bodyweightMoves = TF.toggleExclusive(a.bodyweightMoves, o.value); draw(); },
        }))),
        a.bodyweightMoves.includes('none') && reactionCard('none', T.bodyweight.reaction, 'trending-up-outline'),
      ],
      footer: [primary('Continuar', () => next(), a.bodyweightMoves.length === 0)],
    });
    draw();
  }
  function Days() {
    const draw = () => {
      const warn = TF.daysWarning(a.fitnessLevel, a.workoutDays);
      paint({
        body: [
          header(T.days.title, T.days.subtitle),
          opts(TF.DAYS_OPTIONS.map((o) => optionCard({ label: o.label, selected: a.workoutDays === o.value, onPress: () => { a.workoutDays = o.value; draw(); if (!TF.daysWarning(a.fitnessLevel, o.value)) autoNext(); } }))),
          warn && h('div', { class: 'gap16' }, banner({ ic: 'calendar-outline', text: T.days.warning, key: 'days' })),
        ],
        footer: warn ? [primary('Continuar', () => next())] : [],
      });
    };
    draw();
  }
  function Duration() {
    // v3 (30/11/2026): iniciante ou quem marcou falta de tempo recebe a recomendacao de 30 min (so a sugestao; os valores
    // aceitos continuam 30, 45, 60 e 90).
    const curta = V3() && (a.fitnessLevel === 'beginner' || a.mainObstacle === 'time');
    const rec = curta ? 30 : TF.recommendedDuration(a.fitnessLevel);
    const lv = T.duration.levels[a.fitnessLevel ?? ''];
    const draw = () => paint({
      body: [
        header(T.duration.title, curta ? TF.V3.duracaoCurta : lv ? `${T.duration.sub[0]} ${lv}, ${T.duration.sub[1]} ${rec} min.` : null),
        opts(T.duration.options.map((m) => optionCard({
          label: `${m} min`, ic: 'time-outline', badge: m === rec ? T.duration.badge : null, desc: m === rec ? T.duration.desc : undefined, highlight: m === rec, selected: a.workoutDuration === m,
          onPress: () => { a.workoutDuration = m; draw(); autoNext(); },
        }))),
      ],
    });
    draw();
  }
  function educational(content) {
    paint({
      body: [
        h('img', { class: 'edu-img', src: content.image, alt: content.title, style: { aspectRatio: `${content.ratio}` } }),
        h('h1', { class: 'body gap18', style: { fontWeight: 400, margin: '18px 0 0', fontSize: '16px' }, tabindex: '-1' }, content.text),
        caption(content.source, 'gap8'),
      ],
      footer: [primary(T.edu.button, () => next())],
    });
  }
  const eduTraining = () => (a.goal === 'lose_weight' ? T.edu.lose : a.goal === 'gain_muscle' ? T.edu.gain : T.edu.health);
  // v3: a fala do Tribu com as fontes (as do "voce sabia" do treino e as da tela "Comer pouco demais") numa linha embaixo.
  const DidYouKnowTraining = () => {
    if (!V3()) { educational(eduTraining()); return; }
    const x = a.goal === 'lose_weight' ? TF.V3.espelhoTreino.lose_weight : TF.V3.espelhoTreino.outros;
    pausa(x[0], 'carregando', TF.V3.espelhoTreino.fontes[a.goal] || TF.V3.espelhoTreino.fontes.improve_health, x[1]);
  };
  const DidYouKnowMuscle = () => educational(T.edu.muscle);

  function Cardio() {
    const draw = () => {
      const needs = a.doesCardio === 'sometimes' || a.doesCardio === 'regular';
      paint({
        body: [
          header(T.cardio.title, T.cardio.subtitle),
          opts(TF.DOES_CARDIO_OPTIONS.map((o) => optionCard({ label: o.label, selected: a.doesCardio === o.value, onPress: () => { a.doesCardio = o.value; draw(); if (o.value === 'no') autoNext({ cardioTypes: [] }); } }))),
          needs && h('div', { class: 'sub-q' }, h('p', { class: 'sub-title' }, T.cardio.which), h('div', { class: 'compact-grid' }, TF.CARDIO_TYPE_OPTIONS.map((o) => compact({
            label: o.label, mci: iconOf('cardio', o.value), selected: a.cardioTypes.includes(o.value),
            onPress: () => { a.cardioTypes = a.cardioTypes.includes(o.value) ? a.cardioTypes.filter((t) => t !== o.value) : [...a.cardioTypes, o.value]; draw(); },
          })))),
        ],
        footer: needs ? [primary('Continuar', () => next(), a.cardioTypes.length === 0)] : [],
      });
    };
    draw();
  }

  // Boneco: src/components/profileQuestions/BodyMap.tsx
  function bodyMap({ map, selected, onToggle, tapOwner, highlight, allOn }) {
    const colWidth = Math.min(scrollEl.clientWidth, 480);
    const scale = Math.min(0.9, (colWidth - 32 - 16) / 2 / 200);
    const on = new Set(allOn ? Object.values(map).flat() : selected.flatMap((c) => map[c] ?? []));
    const tappable = new Set(Object.values(map).flat());
    const owner = (slug) => tapOwner?.[slug] ?? Object.keys(map).find((c) => map[c].includes(slug)) ?? null;
    const gender = a.gender === 'female' ? 'female' : 'male';
    return h('div', { class: 'body-row' }, ['front', 'back'].map((side) => {
      const d = TF.BODY[gender][side];
      const s = svg('svg', { viewBox: d.box, width: 200 * scale, height: 400 * scale, role: 'img', 'aria-label': side === 'front' ? T.pain.front : T.pain.back });
      d.parts.forEach((p) => {
        const hit = tappable.has(p.s);
        const fill = hit ? (on.has(p.s) ? highlight : 'rgba(14,26,29,0.22)') : 'rgba(14,26,29,0.10)';
        p.d.forEach((path) => {
          const el = svg('path', { d: path, fill });
          if (hit) { el.style.cursor = 'pointer'; el.addEventListener('click', () => { const c = owner(p.s); if (c) onToggle(c); }); }
          s.append(el);
        });
      });
      return h('div', { class: 'body-col' }, s, h('span', null, side === 'front' ? T.pain.front : T.pain.back));
    }));
  }

  function Pain() {
    if (V3()) { SaudeV3(); return; }
    const toggleRegion = (c) => { a.injuries = a.injuries.includes(c) ? a.injuries.filter((r) => r !== c) : [...a.injuries, c]; };
    const draw = () => {
      const ok = a.hasPain === false || (a.hasPain === true && a.injuries.length > 0);
      paint({
        body: [
          header(T.pain.title),
          opts([
            // /quiz2/: "Nao" avanca sozinho (o "Sim" abre o boneco para marcar onde doi).
            optionCard({ label: T.pain.no, selected: a.hasPain === false, onPress: () => { a.hasPain = false; a.injuries = []; draw(); autoNext(); } }),
            optionCard({ label: T.pain.yes, selected: a.hasPain === true, onPress: () => { a.hasPain = true; draw(); } }),
          ]),
          a.hasPain === true && h('div', { class: 'sub-q' },
            h('p', { class: 'sub-title' }, T.pain.where),
            h('div', { class: 'compact-grid' }, TF.INJURY_CODES.map((c) => compact({
              label: TF.restrictionLabel(c), mci: iconOf('injury', c), selected: a.injuries.includes(c),
              onPress: () => { const adding = !a.injuries.includes(c); toggleRegion(c); draw(); if (adding && c === 'other') scrollToEnd(); },
            }))),
            bodyMap({ map: TF.INJURY_BODY_MAP, selected: a.injuries, highlight: C.bodyInjury, onToggle: (c) => { toggleRegion(c); draw(); } }),
            a.injuries.includes('other') && h('input', { class: 'input note-input', style: { marginTop: 0 }, type: 'text', maxlength: 80, value: a.injuryNote, placeholder: T.pain.placeholder, 'aria-label': 'Outra dor ou lesão, em poucas palavras', oninput: (e) => { a.injuryNote = e.target.value.slice(0, 80); } }),
            a.injuries.length > 0 && reactionCard('pain', T.pain.reaction, 'bandage-outline')),
        ],
        footer: [primary('Continuar', () => next(a.hasPain ? null : { injuries: [], injuryNote: '' }), !ok)],
      });
    };
    draw();
  }

  // Quiz v3 (01/12/2026): dor e condicoes de saude na mesma tela, com "Nenhuma" em cima. Grava como antes: hasPain (true
  // so com "Sinto dor ou tenho lesao"), injuries e injuryNote (as regioes, como na tela da dor) e conditions (as condicoes
  // marcadas; sem nenhuma marcada, ['none'], o mesmo valor do "Nenhuma" da tela de saude).
  function SaudeV3() {
    const S3 = TF.V3.saude;
    const idade = idadeV3();
    const semGestacao = a.gender === 'male' || (idade != null && idade > 50);
    const codigos = semGestacao ? TF.HEALTH_CONDITION_CODES.filter((c) => c !== 'pregnant' && c !== 'breastfeeding') : TF.HEALTH_CONDITION_CODES;
    if (semGestacao) a.conditions = a.conditions.filter((c) => c !== 'pregnant' && c !== 'breastfeeding');
    const toggleRegion = (c) => { a.injuries = a.injuries.includes(c) ? a.injuries.filter((r) => r !== c) : [...a.injuries, c]; };
    const nenhuma = () => a.hasPain === false && a.conditions.length === 1 && a.conditions[0] === 'none';
    // 01/12/2026: 3 opcoes; "Tenho alguma condicao de saude" abre a lista (aberta tambem ao voltar com condicao marcada).
    let condAberta = a.conditions.some((c) => c !== 'none');
    const draw = () => {
      const conds = a.conditions.filter((c) => c !== 'none');
      const dor = a.hasPain === true;
      // Libera com "Nenhuma", ou com cada opcao marcada completa (dor com regiao, condicao com ao menos uma).
      const ok = nenhuma() || ((dor || condAberta) && (!dor || a.injuries.length > 0) && (!condAberta || conds.length > 0));
      const note = conditionsNote(a.conditions, a.goal);
      paint({
        body: [
          header(S3.title, S3.subtitle),
          opts([
            optionCard({ label: S3.nenhuma, multi: true, selected: nenhuma(), onPress: () => { a.hasPain = false; a.injuries = []; a.injuryNote = ''; a.conditions = ['none']; condAberta = false; draw(); } }),
            optionCard({ label: S3.dor, multi: true, selected: a.hasPain === true, onPress: () => {
              if (a.hasPain === true) { a.hasPain = null; a.injuries = []; a.injuryNote = ''; } else { a.hasPain = true; }
              a.conditions = a.conditions.filter((c) => c !== 'none'); draw();
            } }),
            optionCard({ label: S3.condOpcao, multi: true, selected: condAberta, onPress: () => {
              if (condAberta) { condAberta = false; a.conditions = []; } else { condAberta = true; a.conditions = a.conditions.filter((c) => c !== 'none'); if (a.hasPain === false) a.hasPain = null; }
              draw();
            } }),
          ]),
          a.hasPain === true && h('div', { class: 'sub-q' },
            h('p', { class: 'sub-title' }, T.pain.where),
            h('div', { class: 'compact-grid' }, TF.INJURY_CODES.map((c) => compact({
              label: TF.restrictionLabel(c), mci: iconOf('injury', c), selected: a.injuries.includes(c),
              onPress: () => { const adding = !a.injuries.includes(c); toggleRegion(c); draw(); if (adding && c === 'other') scrollToEnd(); },
            }))),
            bodyMap({ map: TF.INJURY_BODY_MAP, selected: a.injuries, highlight: C.bodyInjury, onToggle: (c) => { toggleRegion(c); draw(); } }),
            a.injuries.includes('other') && h('input', { class: 'input note-input', style: { marginTop: 0 }, type: 'text', maxlength: 80, value: a.injuryNote, placeholder: T.pain.placeholder, 'aria-label': 'Outra dor ou lesão, em poucas palavras', oninput: (e) => { a.injuryNote = e.target.value.slice(0, 80); } }),
            a.injuries.length > 0 && reactionCard('pain', T.pain.reaction, 'bandage-outline')),
          condAberta && h('div', { class: 'sub-q' }, h('p', { class: 'sub-title' }, S3.qual), opts(codigos.map((c) => optionCard({
            label: TF.restrictionLabel(c), multi: true, selected: a.conditions.includes(c),
            onPress: () => {
              const nextList = TF.toggleExclusive(a.conditions.filter((x) => x !== 'none'), c);
              const newlySerious = nextList.some((x) => TF.isSeriousCondition(x) && !a.conditions.includes(x));
              a.conditions = nextList;
              draw();
              if (newlySerious) {
                shellSheet({ ic: 'medkit-outline', title: T.sheets.ackTitle, body: T.sheets.ackBody, actions: (close) => primary(T.sheets.ackButton, () => { close(); a.healthClearanceAckAt = new Date().toISOString(); }) });
              }
            },
          })))),
          note && h('div', { class: 'gap16' }, banner({ ic: 'nutrition-outline', text: note, key: 'note' })),
        ],
        footer: [primary('Continuar', () => {
          const conds2 = condAberta ? a.conditions.filter((c) => c !== 'none') : [];
          next({ hasPain: dor, injuries: dor ? a.injuries : [], injuryNote: dor ? a.injuryNote : '', conditions: conds2.length ? conds2 : ['none'] });
        }, !ok)],
      });
    };
    draw();
  }
  function conditionsNote(value, goal) {
    const lose = goal === 'lose_weight';
    if (lose && value.includes('pregnant')) return T.health.pregnantLose;
    if (value.includes('breastfeeding')) return lose ? T.health.breastfeedingLose : T.health.breastfeeding;
    return null;
  }
  function Health() {
    // v3 (30/11/2026): gestacao e amamentacao nao aparecem para homem nem para mulher acima de 50 anos (e saem das
    // respostas se tinham ficado de antes, por exemplo depois de trocar o sexo na capa).
    const idade = idadeV3();
    const semGestacao = V3() && (a.gender === 'male' || (idade != null && idade > 50));
    const codigos = semGestacao ? TF.HEALTH_CONDITION_CODES.filter((c) => c !== 'pregnant' && c !== 'breastfeeding') : TF.HEALTH_CONDITION_CODES;
    if (semGestacao) a.conditions = a.conditions.filter((c) => c !== 'pregnant' && c !== 'breastfeeding');
    const draw = () => {
      const note = conditionsNote(a.conditions, a.goal);
      paint({
        body: [
          header(T.health.title, T.health.subtitle),
          opts(nenhumaPrimeiro([...codigos, 'none'], (c) => c).map((c) => optionCard({
            label: TF.restrictionLabel(c), multi: true, selected: a.conditions.includes(c),
            onPress: () => {
              const nextList = TF.toggleExclusive(a.conditions, c);
              const newlySerious = nextList.some((x) => TF.isSeriousCondition(x) && !a.conditions.includes(x));
              a.conditions = nextList;
              draw();
              if (newlySerious) {
                shellSheet({ ic: 'medkit-outline', title: T.sheets.ackTitle, body: T.sheets.ackBody, actions: (close) => primary(T.sheets.ackButton, () => { close(); a.healthClearanceAckAt = new Date().toISOString(); }) });
              }
            },
          }))),
          note && h('div', { class: 'gap16' }, banner({ ic: 'nutrition-outline', text: note, key: 'note' })),
        ],
        footer: [primary('Continuar', () => next(), a.conditions.length === 0)],
      });
    };
    draw();
  }
  function Focus() {
    if (a.muscleFocus.length === 0) a.muscleFocus = ['none'];
    const set = (code) => { const n = TF.toggleExclusive(a.muscleFocus, code); a.muscleFocus = n.length === 0 ? ['none'] : n; draw(); };
    const draw = () => {
      const whole = a.muscleFocus.length === 0 || a.muscleFocus.includes('none');
      paint({
        body: [
          header(T.focus.title, T.focus.subtitle),
          opts((V3() && a.gender === 'male' ? ['chest_triceps', 'shoulders_arms', 'back_biceps', 'core', 'glutes_legs', 'none'].map((v) => TF.FOCUS_OPTIONS.find((o) => o.value === v)) : TF.FOCUS_OPTIONS).map((o) => optionCard({ label: o.label, multi: true, selected: o.value === 'none' ? whole : a.muscleFocus.includes(o.value), onPress: () => set(o.value) }))),
          h('div', { class: 'gap20' }, bodyMap({ map: TF.FOCUS_BODY_MAP, tapOwner: TF.FOCUS_TAP_OWNER, selected: a.muscleFocus, allOn: whole, highlight: C.bodyFocus, onToggle: set })),
        ],
        footer: [primary('Continuar', () => next(), a.muscleFocus.length === 0)],
      });
    };
    draw();
  }
  function PlanSetup() {
    const aiLocked = a.conditions.some(TF.isSeriousCondition);
    const draw = () => paint({
      body: [
        header(T.setup.title),
        opts(TF.PLAN_SETUP_OPTIONS.map((o) => {
          const locked = o.value === 'ai' && aiLocked;
          return optionCard({
            label: o.label, desc: locked ? T.setup.locked : o.desc, ic: locked ? 'lock-closed-outline' : iconOf('setup', o.value), badge: o.value === 'ai' && !locked ? T.setup.badge : null, locked, selected: a.planSetupChoice === o.value,
            onPress: () => {
              if (locked) {
                shellSheet({
                  ic: 'lock-closed-outline', title: T.sheets.lockedTitle, body: T.sheets.lockedBody,
                  actions: (close) => [
                    primary(T.sheets.lockedManual, () => { close(); next({ planSetupChoice: 'manual' }); }),
                    h('button', { type: 'button', class: 'btn-2', onclick: () => { close(); next({ planSetupChoice: 'pdf' }); } }, T.sheets.lockedImport),
                    h('button', { type: 'button', class: 'link-plain', onclick: () => { close(); goTo(V3() ? 'pain' : 'health'); } }, T.sheets.lockedUpdate),
                  ],
                });
                return;
              }
              a.planSetupChoice = o.value; draw(); autoNext();
            },
          });
        })),
      ],
    });
    draw();
  }

  function weekStrip(days) {
    return h('div', { class: 'week-row', 'aria-hidden': 'true' }, DAY_SHORT.map((d, i) => h('div', { class: 'week-day' },
      h('div', { class: `week-dot${days.includes(i) ? ' on' : ''}` }, days.includes(i) && icon('barbell-outline', 13, C.bg)), h('span', null, d))));
  }
  // withGif: so as linhas visiveis (as borradas ficam com o icone, para nao baixar GIF escondido).
  function exerciseRow(x, withGif) {
    return h('div', { class: 'ex-row' }, (withGif && gifThumb(x.name, 52)) || bubble('barbell-outline', 52),
      h('div', { class: 'ex-txt' }, h('div', { class: 'ex-name' }, x.name), h('div', { class: 'ex-meta' }, `${x.sets} ${T.trainingSummary.sets} · ${x.reps} ${T.trainingSummary.reps}`)));
  }
  function TrainingSummary() {
    const S = T.trainingSummary;
    const preview = TF.localPreview(a, { porLocal: V3(), foco: V3() }); // regra local: ver calculos.js (v3: local e foco marcados)
    const edit = (id) => goTo(id, { returnTo: 'training_summary' });
    const level = TF.optionLabel(TF.FITNESS_LEVELS, a.fitnessLevel);
    const place = TF.optionLabel(TF.EQUIPMENT_OPTIONS, a.equipment);
    const focus = a.muscleFocus.filter((f) => f !== 'none');
    const focusLabel = focus.length === 0 ? S.wholeBody : joinPt(focus.map((f) => TF.optionLabel(TF.FOCUS_OPTIONS, f) || f));
    const injuries = a.hasPain ? a.injuries.map((c) => (c === 'other' ? (a.injuryNote.trim() || S.otherRegion) : TF.restrictionLabel(c).toLowerCase())) : [];
    const count = preview.week.length;
    const minutes = a.workoutDuration ?? preview.session.minutes;
    const manual = a.planSetupChoice === 'manual';
    paint({
      body: [
        header(V3() ? TF.V3.resumoTreino : S.title),
        h('div', { class: 'card week-card' },
          h('p', { class: 'week-title' }, `${count} ${S.perWeek} · ${TF.weekFocusLabel(preview.week)} · ${minutes} min`),
          weekStrip(TF.trainingWeekDays(count))),
        h('div', { class: 'folder' },
          h('div', { class: 'folder-tab' }, icon('folder-open-outline', 15), `Treino ${preview.session.letter} · ${preview.session.label}`),
          h('div', { class: 'folder-body' },
            preview.exercises.slice(0, 3).map((x) => exerciseRow(x, true)),
            preview.exercises.length > 3 && h('div', { class: 'locked-wrap' },
              h('div', { class: 'locked-inner', 'aria-hidden': 'true' }, preview.exercises.slice(3).map((x) => exerciseRow(x, false))),
              h('div', { class: 'locked-over' }, icon('lock-closed-outline', 16), manual ? S.lockedManual : S.locked))),
          preview.week.filter((w) => w.letter !== preview.session.letter).map((w) => h('div', { class: 'closed-tab' }, icon('folder-outline', 15), `Treino ${w.letter} · ${w.label}`))),
        injuries.length > 0 && h('div', { class: 'gap18' }, iconItem('shield-checkmark-outline', `${S.protect} ${joinPt(injuries)}`)),
        adjustAnswers([
          { topic: S.rows.level, value: level || S.unanswered, go: () => edit('level') },
          { topic: S.rows.place, value: place || S.unanswered, go: () => edit('equipment') },
          { topic: S.rows.days, value: `${a.workoutDays ?? count} dias`, go: () => edit('days') },
          { topic: S.rows.duration, value: `${minutes} min`, go: () => edit('duration') },
          { topic: S.rows.focus, value: focusLabel, go: () => edit('focus') },
          { topic: S.rows.pain, value: injuries.length > 0 ? `${S.care} ${joinPt(injuries)}` : S.noneInjury, go: () => edit('pain') },
        ]),
      ],
      footer: [primary(manual ? S.buttonManual : S.button, () => next())],
    });
  }

  // ─── Telas 30 a 42 (stepViewsAlimentacao.tsx e alimentacaoQuestions.tsx) ────

  function MealCount() {
    const draw = () => paint({
      body: [header(T.meals.title, T.meals.subtitle), opts(TF.MEAL_COUNT_OPTIONS.map((n) => optionCard({ label: `${n} ${T.meals.unit}`, ic: 'restaurant-outline', selected: a.mealCount === n, onPress: () => { a.mealCount = n; draw(); autoNext(); } })))],
    });
    draw();
  }
  const DietType = () => singleChoice({ title: T.diet.title, list: TF.DIET_TYPE_OPTIONS, field: 'dietType', iconGroup: 'diet', descs: true });
  function Allergies() {
    const draw = () => paint({
      body: [
        header(T.allergies.title, T.allergies.subtitle),
        opts(nenhumaPrimeiro(TF.FOOD_RESTRICTION_OPTIONS).map((o) => optionCard({ label: o.label, multi: true, selected: a.foodRestrictions.includes(o.value), onPress: () => { a.foodRestrictions = TF.toggleExclusive(a.foodRestrictions, o.value); draw(); } }))),
        a.foodRestrictions.some((v) => v !== 'none') && h('div', { class: 'gap16' }, banner({ ic: 'pricetag-outline', text: T.allergies.note, key: 'allergy' })),
      ],
      footer: [primary('Continuar', () => next(), a.foodRestrictions.length === 0)],
    });
    draw();
  }
  function Dislikes() {
    const draw = () => paint({
      body: [
        V3() ? header(TF.V3.curtos.dislikes, T.dislikes.subtitle) : header(T.dislikes.title, T.dislikes.subtitle, 2),
        opts(nenhumaPrimeiro(TF.FOOD_DISLIKE_OPTIONS).map((o) => optionCard({ label: o.label, multi: true, selected: a.foodDislikes.includes(o.value), onPress: () => { a.foodDislikes = TF.toggleExclusive(a.foodDislikes, o.value); draw(); } }))),
        a.foodDislikes.includes('other') && h('input', { class: 'input note-input', type: 'text', maxlength: 80, value: a.foodDislikesNote, placeholder: T.dislikes.placeholder, 'aria-label': 'Outro alimento que você não come', oninput: (e) => { a.foodDislikesNote = e.target.value.slice(0, 80); } }),
      ],
      // 01/12/2026: sem "Pular"; o Continuar libera com "Como de tudo" ou ao menos um alimento.
      footer: [primary('Continuar', () => next(), a.foodDislikes.length === 0)],
    });
    draw();
  }
  const toggle = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  function MealLocations() {
    const draw = () => paint({
      body: [header(T.places.title, T.places.subtitle), opts(TF.MEAL_LOCATION_OPTIONS.map((o) => optionCard({ label: o.label, ic: iconOf('place', o.value), multi: true, selected: a.mealLocations.includes(o.value), onPress: () => { a.mealLocations = toggle(a.mealLocations, o.value); draw(); } })))],
      footer: [primary('Continuar', () => next(), a.mealLocations.length === 0)],
    });
    draw();
  }
  const CookingTime = () => singleChoice({ title: T.cooking.title, list: TF.COOKING_TIME_OPTIONS, field: 'cookingTime', iconGroup: 'cooking' });
  function Kitchen() {
    const draw = () => {
      const all = TF.KITCHEN_OPTIONS.every((o) => a.kitchenEquipment.includes(o.value));
      paint({
        body: [
          header(T.kitchen.title, T.kitchen.subtitle),
          opts([
            optionCard({ label: T.kitchen.all, multi: true, selected: all, media: bubble('mci:check-all'), onPress: () => { a.kitchenEquipment = all ? [] : TF.KITCHEN_OPTIONS.map((o) => o.value); draw(); } }),
            ...TF.KITCHEN_OPTIONS.map((o) => optionCard({ label: o.label, multi: true, selected: a.kitchenEquipment.includes(o.value), media: bubble(iconOf('kitchen', o.value)), onPress: () => { a.kitchenEquipment = toggle(a.kitchenEquipment, o.value); draw(); } })),
          ]),
        ],
        footer: [primary('Continuar', () => next(), a.kitchenEquipment.length === 0)],
      });
    };
    draw();
  }
  function Household() {
    const draw = () => paint({
      body: [header(T.household.title, T.household.subtitle), opts(TF.HOUSEHOLD_OPTIONS.map((o) => optionCard({ label: o.label, ic: o.value === 1 ? 'person-outline' : 'people-outline', selected: a.householdSize === o.value, onPress: () => { a.householdSize = o.value; draw(); autoNext(); } })))],
    });
    draw();
  }
  function Budget() {
    const draw = () => paint({
      body: [
        header(T.budget.title),
        opts(TF.BUDGET_OPTIONS.map((o) => optionCard({ label: o.label, desc: o.desc, ic: iconOf('budget', o.value), selected: a.foodBudget === o.value, onPress: () => { a.foodBudget = o.value; draw(); if (o.value !== 'economic') autoNext(); } }))),
        a.foodBudget === 'economic' && [reactionCard('economic', T.budget.reaction, 'basket-outline'), caption(T.budget.source, 'gap8')],
      ],
      footer: a.foodBudget === 'economic' ? [primary('Continuar', () => next())] : [],
    });
    draw();
  }
  function Nutritionist() {
    const draw = () => paint({
      body: [header(T.mealSetup.title), opts(TF.MEAL_SETUP_OPTIONS.map((o) => optionCard({
        label: o.label, desc: o.desc, ic: iconOf('mealSetup', o.value), badge: o.value === 'auto' ? T.mealSetup.badge : null, selected: a.mealSetupChoice === o.value,
        onPress: () => { update({ mealSetupChoice: o.value, hasNutritionist: o.value === 'nutritionist' }); draw(); autoNext(); },
      })))],
    });
    draw();
  }
  function Supplements() {
    const draw = () => paint({
      body: [
        V3() ? header(TF.V3.curtos.supplements) : header(T.supplements.title, null, 2),
        opts(nenhumaPrimeiro(T.supplements.options).map((o) => optionCard({ label: o.label, ic: o.icon, selected: a.supplementsUsage === o.value, onPress: () => { a.supplementsUsage = o.value; draw(); if (o.value === 'none') autoNext(); } }))),
        !!a.supplementsUsage && a.supplementsUsage !== 'none' && reactionCard('yes', T.supplements.reaction, 'alarm-outline'),
      ],
      footer: [primary('Continuar', () => next(), a.supplementsUsage == null)],
    });
    draw();
  }

  function energyClosing() {
    if (a.goal === 'lose_weight' && a.conditions.includes('pregnant')) return T.energy.closingPregnant;
    if (a.goal === 'lose_weight' && a.conditions.includes('breastfeeding')) return T.energy.closingBreastfeeding;
    return T.energy.closing[a.goal ?? 'improve_health'];
  }
  function Energy() {
    const draw = () => {
      const knows = a.calorieKnowledge;
      const explain = knows === 'roughly' || knows === 'no_idea';
      const animate = explain && once('energy-card');
      let start = 0;
      const segs = T.energy.parts.map((p) => {
        const seg = h('div', { class: 'energy-seg', style: { left: `${start * 100}%`, background: p.color, width: animate && !REDUCED ? '0' : `${p.share * 100}%` } });
        if (animate && !REDUCED) {
          const delay = 350 + start * 1400;
          requestAnimationFrame(() => requestAnimationFrame(() => { seg.style.transitionDuration = `${p.share * 1400}ms`; seg.style.transitionDelay = `${delay}ms`; seg.style.width = `${p.share * 100}%`; }));
        }
        start += p.share;
        return seg;
      });
      paint({
        body: [
          V3() ? header(TF.V3.curtos.energy) : header(T.energy.title, null, 2),
          opts(TF.CALORIE_KNOWLEDGE_OPTIONS.map((o) => optionCard({
            label: o.label, selected: knows === o.value,
            onPress: () => { a.calorieKnowledge = o.value; draw(); if (o.value === 'yes') autoNext(); else scrollToEnd(); },
          }))),
          explain && V3() && h('p', { class: 'v3-alerta fade' }, TF.V3.energia.alerta),
          explain && V3() && caption(TF.V3.energia.fonte, 'gap8'),
          explain && h('div', { class: `card edu-card${animate ? ' fade-up' : ''}`, 'aria-live': 'polite' },
            h('div', { class: 'edu-head' }, h('img', { src: 'assets/edu_calorias.webp', alt: '' }), h('b', null, T.energy.cardTitle)),
            h('div', { class: 'energy-track', 'aria-hidden': 'true' }, segs),
            h('div', { class: 'edu-legend' }, T.energy.parts.map((p) => h('div', { class: 'edu-row' }, h('span', { class: 'edu-dot', style: { background: p.color } }),
              h('span', { class: 'edu-txt' }, `${p.label} · ${T.energy.about} ${Math.round(p.share * 100)}%`, p.note && h('span', { class: 'edu-note' }, p.note))))),
            h('div', { class: 'divider' }),
            h('div', { class: 'edu-row' }, icon('locate-outline', 20), h('span', { class: 'edu-txt' }, energyClosing())),
            caption(T.energy.caption)),
        ],
        footer: explain ? [primary(T.energy.button, () => next())] : [],
      });
    };
    draw();
  }

  function countUp(el, value, format, delay = 0) {
    el.textContent = format(0);
    if (REDUCED) { el.textContent = format(value); return; }
    let raf = 0;
    const start = performance.now() + delay;
    const tick = (t) => {
      const k = Math.min(1, Math.max(0, (t - start) / 1100));
      el.textContent = format(value * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    cleanups.push(() => cancelAnimationFrame(raf));
  }
  const kcalDay = (n) => `${TF.formatKcal(Math.round(n / 10) * 10)} kcal/dia`;

  function macroBar(label, grams, share, color, delay) {
    const fill = h('div', { class: 'macro-fill', style: { background: color, boxShadow: `0 0 6px ${color}` } });
    requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.transitionDelay = `${delay}ms`; fill.style.width = `${Math.min(1, share) * 100}%`; }));
    return h('div', { class: 'macro' },
      h('div', { class: 'macro-head' }, h('span', { class: 'macro-name' }, h('span', { class: 'macro-dot', style: { background: color } }), label), h('span', null, `${grams} g`)),
      h('div', { class: 'macro-track' }, fill));
  }
  function macros(e, base) {
    return [
      macroBar(T.reveal.protein, e.proteinG, (e.proteinG * 4) / e.kcal, C.macroProtein, base),
      macroBar(T.reveal.carbs, e.carbsG, (e.carbsG * 4) / e.kcal, C.macroCarbs, base + 150),
      macroBar(T.reveal.fat, e.fatG, (e.fatG * 9) / e.kcal, C.macroFat, base + 300),
    ];
  }

  // Copo (src/onboarding/WaterCup.tsx): mesma foto e mesma agua desenhada por tras.
  function waterCup(level, height, delay) {
    const W = 974, H = 1478, AXIS = 473.5, TOP = 412, BOTTOM = 1372, X0 = 230, X1 = 718;
    const LEFT = [[236, TOP], [242, 700], [250, 955], [262, 990], [282, 1025], [294, 1050], [309, BOTTOM]];
    const inside = `M ${[...LEFT, ...[...LEFT].reverse().map(([x, y]) => [2 * AXIS - x, y])].map(([x, y]) => `${x} ${y}`).join(' L ')} Z`;
    const surface = (fill, tilt, phase, closed) => {
      const top = BOTTOM - fill * (BOTTOM - TOP);
      let d = '';
      for (let x = X0; x <= X1; x += 16) {
        const y = top + tilt * 0.22 * (x - AXIS) + Math.sin((x / W) * Math.PI * 5 + phase * Math.PI * 2) * 5;
        d += `${d ? ' L' : 'M'} ${x} ${y}`;
      }
      return closed ? `${d} L ${X1} ${H} L ${X0} ${H} Z` : d;
    };
    const uid = `c${visit}`;
    const water = svg('path', { fill: `url(#deep${uid})`, 'clip-path': `url(#inside${uid})` });
    const gleam = svg('path', { fill: `url(#gleam${uid})`, 'clip-path': `url(#inside${uid})` });
    const shine = svg('path', { fill: 'none', stroke: '#DDF1FF', 'stroke-opacity': 0.8, 'stroke-width': 9, 'clip-path': `url(#inside${uid})` });
    const stops = (list) => list.map(([o, c, op]) => svg('stop', { offset: o, 'stop-color': c, 'stop-opacity': op }));
    const s = svg('svg', { viewBox: `0 0 ${W} ${H}` },
      svg('defs', null,
        svg('clipPath', { id: `inside${uid}` }, svg('path', { d: inside })),
        svg('linearGradient', { id: `deep${uid}`, x1: 0, y1: TOP, x2: 0, y2: BOTTOM, gradientUnits: 'userSpaceOnUse' }, stops([[0, '#7CC4FF'], [0.45, '#3B8BF0'], [1, '#1E4FC2']])),
        svg('linearGradient', { id: `gleam${uid}`, x1: X0, y1: 0, x2: X1, y2: 0, gradientUnits: 'userSpaceOnUse' }, stops([[0.06, '#FFFFFF', 0], [0.16, '#FFFFFF', 0.28], [0.28, '#FFFFFF', 0], [0.8, '#000000', 0], [1, '#000000', 0.22]]))),
      water, gleam, shine);
    const target = Math.min(1, Math.max(0, level));
    let tilt = 1, vel = 0, last = performance.now(), raf = 0;
    const t0 = last + delay;
    const frame = (t) => {
      const dt = Math.min(0.05, Math.max(0, (t - last) / 1000)); last = t;
      const k = REDUCED ? 1 : Math.min(1, Math.max(0, (t - t0) / 1400));
      const fill = target * (1 - Math.pow(1 - k, 3));
      if (t >= t0 && !REDUCED) { const acc = -28 * tilt - 2.2 * vel; vel += acc * dt; tilt += vel * dt; }
      if (REDUCED) tilt = 0;
      const phase = REDUCED ? 0 : ((t % 2600) / 2600);
      const d = surface(fill, tilt, phase, true);
      water.setAttribute('d', d); gleam.setAttribute('d', d); shine.setAttribute('d', surface(fill, tilt, phase, false));
      if (!REDUCED) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    cleanups.push(() => cancelAnimationFrame(raf));
    return h('div', { class: 'cup', style: { width: `${height * (W / H)}px`, height: `${height}px` }, 'aria-hidden': 'true' }, s, h('img', { src: 'assets/copo_agua.webp', alt: '' }));
  }

  function EnergyReveal() {
    const R = T.reveal;
    const t = TF.targetsOf(a);
    const e = t.energy;
    a.targets = { kcal: e.kcal, proteinG: e.proteinG, carbsG: e.carbsG, fatG: e.fatG, waterMl: t.waterMl };
    const hasTarget = a.goal !== 'maintain_weight' && a.targetWeightKg != null && TF.weeklyRateOf(a) > 0;
    const phaseLose = t.noDeficit && a.goal === 'lose_weight';
    const heading = phaseLose
      ? [a.conditions.includes('pregnant') ? R.pregnant : R.breast, null]
      : hasTarget ? [`${R.reach} `, `${TF.formatKg(a.targetWeightKg)} kg`]
        : a.goal === 'improve_health' && !t.noDeficit ? [R.health, null]
          : V3() && a.goal === 'maintain_weight' ? [TF.V3.definir.metaCal, null] : [`${R.keep} `, `${TF.formatKg(a.weightKg ?? 0)} kg`];
    const diff = e.kcal - e.tdee;
    const pct = e.tdee > 0 ? Math.round((Math.abs(diff) / e.tdee) * 100) : 0;
    const diffLine = V3() && a.goal === 'maintain_weight' && !t.noDeficit && Math.abs(diff) < 10 ? TF.V3.definir.explica
      : Math.abs(diff) < 10
      ? (phaseLose ? R.samePhaseLose : t.noDeficit ? R.samePhase : R.same)
      : diff < 0 ? `${TF.formatKcal(-diff)} ${R.lessA} (${pct}% ${R.below})` : `${TF.formatKcal(diff)} ${R.moreA} (${pct}% ${R.above})`;
    const plan = t.plan;
    const CARD = 450;
    const n1 = h('p', { class: 'reveal-num' });
    const n2 = h('p', { class: 'reveal-num' });
    // v3 (01/12/2026): os valores finais direto, sem os numeros subindo.
    if (V3()) { n1.textContent = kcalDay(e.tdee); n2.textContent = `${R.goalPrefix} ${kcalDay(e.kcal)}`; }
    else { countUp(n1, e.tdee, kcalDay); countUp(n2, e.kcal, (n) => `${R.goalPrefix} ${kcalDay(n)}`, CARD); }
    const openHow = () => openSheet((close) => [
      h('div', { class: 'sheet-handle' }),
      h('div', { class: 'sheet-scroll' }, h('h2', { class: 'sheet-title' }, R.howTitle), h('div', { class: 'how-list' }, R.howItems.map(([ic, text]) => h('div', { class: 'how-item' }, bubble(ic, 36), h('span', null, text))))),
      h('div', { class: 'sheet-actions' }, primary(R.howClose, close)),
    ]);
    const card = (cls, delay, kids) => h('div', { class: `card ${cls} fade-up`, style: { animationDelay: `${delay}ms` } }, kids);
    paint({
      body: [
        header(R.title),
        // v3 (01/12/2026): em "Definir o corpo" a meta e o gasto sao o mesmo numero; so a meta aparece.
        !(V3() && a.goal === 'maintain_weight' && Math.abs(diff) < 10) && card('reveal', 0, [emojiBubble('🔥', 44), h('div', { class: 'reveal-body' }, h('p', { class: 'reveal-lead' }, R.spend), n1, h('p', { class: 'reveal-small' }, R.basis))]),
        card('reveal gap12', CARD, [V3() ? (() => { const e = emojiBubble('🎯', 44); e.classList.add('alvo-anim'); return e; })() : bubble('locate-outline', 44), h('div', { class: 'reveal-body' }, h('p', { class: 'reveal-lead white' }, heading[0], heading[1] && h('b', null, heading[1])), n2, h('p', { class: 'reveal-small' }, diffLine))]),
        card('macros gap12', CARD * 2, macros(e, CARD * 2 + 200)),
        card('reveal gap12', CARD * 3, [
          waterCup(t.waterMl / 4000, 112, CARD * 3 + 200),
          V3() ? h('div', { class: 'reveal-body' }, h('p', { class: 'reveal-lead' }, h('span', { class: 'emo-i', 'aria-hidden': 'true' }, '💧'), R.water),
            h('p', { class: 'reveal-num v3-agua' }, TF.V3.agua.meta.replace('{l}', TF.formatLiters(t.waterMl))), h('p', { class: 'reveal-small' }, TF.V3.agua.dica))
          : h('div', { class: 'reveal-body' }, h('p', { class: 'reveal-lead' }, h('span', { class: 'emo-i', 'aria-hidden': 'true' }, '💧'), R.water), h('p', { class: 'reveal-num' }, `${TF.formatLiters(t.waterMl)} ${R.litersDay}`),
            plan.cups > 1 && [h('p', { class: 'reveal-small' }, `${plan.cups} ${R.cups}`), h('p', { class: 'reveal-small' }, `${R.every[0]} ${TF.formatInterval(plan.intervalMin)}, ${R.every[1]} ${TF.formatClock(plan.firstMin)} ${R.every[2]} ${TF.formatClock(plan.lastMin)}`)]),
        ]),
        h('div', { class: 'gap8' }, textLink(R.how, openHow, { soft: true })),
      ],
      footer: [primary(R.button, () => next())],
    });
    // Linha unica: em tela estreita a fonte encolhe ate 78% (mesma regra do app).
    const longest = (el, text) => { el.textContent = text; fitWidth(el, 0.78); };
    requestAnimationFrame(() => { longest(n1, kcalDay(e.tdee)); longest(n2, `${R.goalPrefix} ${kcalDay(e.kcal)}`); });
  }
  function fitWidth(el, minScale) {
    const base = parseFloat(getComputedStyle(el).fontSize);
    let size = base;
    while (el.scrollWidth > el.clientWidth + 0.5 && size > base * minScale) { size -= 0.5; el.style.fontSize = `${size}px`; }
  }

  // Tela 42
  const menuSeed = 'tribbo-web'; // no app a semente e o id da conta; aqui nao ha conta
  const todayIso = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  // Quiz v3: "Nenhuma" (e as outras opcoes de valor none) como primeira opcao. So a ordem na tela; os valores nao mudam.
  const nenhumaPrimeiro = (list, valor = (o) => o.value) => (V3() ? [...list.filter((o) => valor(o) === 'none'), ...list.filter((o) => valor(o) !== 'none')] : list);
  function goalRow(ic, verb, value, rest) {
    const emo = V3() && { 'flame-outline': '🔥', 'water-outline': '💧' }[ic]; // quiz v3: emoji no lugar do icone
    return h('div', { class: 'card goal-row' }, emo ? emojiBubble(emo, 38) : bubble(ic, 38), h('p', { class: 'goal-txt' }, `${verb} `, h('b', null, value), ` ${rest}`));
  }
  function timelineRow({ time, name, kcal, proteinG, items, last }) {
    const F = T.foodSummary.kcalProtein;
    return h('div', { class: 'tl-row' },
      h('div', { class: 'tl-time' }, time),
      h('div', { class: 'tl-rail' }, h('div', { class: 'tl-dot' }), !last && [h('div', { class: 'tl-line' }), (() => { const i = icon('water', 13, C.water); i.classList.add('tl-drop'); return i; })(), h('div', { class: 'tl-line' })]),
      h('div', { class: `tl-body${last ? '' : ' pad'}` },
        h('div', { class: 'tl-name' }, name),
        h('div', { class: 'tl-meta' }, `${Math.round(kcal).toLocaleString('pt-BR')} ${F[0]} ${Math.round(proteinG)} ${F[1]}`),
        items?.length > 0 && h('div', { class: 'tl-items' }, items.map((it) => h('div', null, it.amount ? `${it.name} · ${it.amount}` : it.name)))));
  }
  function platePhoto(kind) {
    const def = T.plates[kind.model][kind.veg ? 'veg' : 'meat'];
    const parts = TF.PLATE_TEXT[kind.model].parts;
    const s = svg('svg', { viewBox: '0 0 100 100' }, def.lines.map(([x1, y1, x2, y2]) => svg('line', { x1, y1, x2, y2, stroke: '#FFFFFF', 'stroke-opacity': 0.85, 'stroke-width': 0.6 })));
    return h('div', { class: 'plate', role: 'img', 'aria-label': 'Prato dividido em legumes e verduras, carboidrato e proteína' },
      h('img', { src: def.src, alt: '' }), s,
      def.labels.map((pos, i) => h('div', { class: 'plate-label', style: pos }, h('b', null, parts[i]), h('span', null, T.foodSummary.plateNames[i]))));
  }
  function FoodSummary() {
    const F = T.foodSummary;
    const edit = (id) => goTo(id, { returnTo: 'food_summary' });
    const t = TF.targetsOf(a);
    const schedule = a.sleepSchedules.find((s) => s.days.includes(1)) ?? a.sleepSchedules[0];
    const meals = TF.mealPlan(t.energy.kcal, t.energy.proteinG, a.mealCount, schedule?.waketime ?? '07:00', schedule?.bedtime ?? '23:00');
    const setup = TF.mealSetupOf(a) ?? 'auto';
    const todayIndex = TF.menuDayOf(todayIso());
    const draft = setup === 'auto' ? TF.suggestedPlanOf(a, menuSeed) : null;
    const days = draft ? TF.weekFolderDays(draft.meals, todayIndex) : null;
    let note = null;
    const diet = TF.optionLabel(TF.DIET_TYPE_OPTIONS, a.dietType);
    const allergies = a.foodRestrictions.filter((c) => c !== 'none').map((c) => TF.optionLabel(TF.FOOD_RESTRICTION_OPTIONS, c).toLowerCase());
    const dislikes = a.foodDislikes.filter((c) => c !== 'none').map((c) => (c === 'other' ? a.foodDislikesNote.trim().toLowerCase() : TF.optionLabel(TF.FOOD_DISLIKE_OPTIONS, c).toLowerCase())).filter(Boolean);
    const places = a.mealLocations.map((c) => F.placeShort[c] ?? c);
    const plate = TF.plateKind(a.goal, a.dietType);
    const noQuiz = (id) => TF.STEPS.some((x) => x.id === id);
    const rows = adjustAnswers([
      { topic: F.rows.setup, value: TF.optionLabel(TF.MEAL_SETUP_OPTIONS, setup), go: () => edit('nutritionist'), id: 'nutritionist' },
      { topic: F.rows.meals, value: `${meals.length} ${T.meals.unit}`, go: () => edit('meals') },
      { topic: F.rows.diet, value: diet || T.trainingSummary.unanswered, go: () => edit('diet') },
      { topic: F.rows.allergies, value: allergies.length ? cap(joinPt(allergies)) : F.none, go: () => edit('allergies') },
      { topic: F.rows.dislikes, value: dislikes.length ? cap(joinPt(dislikes)) : F.noneM, go: () => edit('dislikes') },
      { topic: F.rows.places, value: places.length ? cap(joinPt(places)) : T.trainingSummary.unanswered, go: () => edit('meal_places'), id: 'meal_places' },
      { topic: F.rows.cooking, value: TF.optionLabel(TF.COOKING_TIME_OPTIONS, TF.comPadroes(a).cookingTime) || T.trainingSummary.unanswered, go: () => edit('cooking'), id: 'cooking' },
      { topic: F.rows.budget, value: TF.optionLabel(TF.BUDGET_OPTIONS, a.foodBudget) || T.trainingSummary.unanswered, go: () => edit('budget') },
    ].filter((r) => !r.id || noQuiz(r.id)));
    const draw = () => {
      const open = days && days.find((d) => d.index === todayIndex);
      paint({
        body: [
          V3() ? (setup === 'auto' ? header(TF.V3.resumoComida.auto, F.subtitleAuto) : header(TF.V3.resumoComida.outros))
            : setup === 'auto' ? header(F.titleAuto, F.subtitleAuto) : header(F.titleOther),
          h('div', { class: 'goal-rows' },
            goalRow('flame-outline', F.consume[0], `${TF.formatKcal(t.energy.kcal)} ${F.consume[1]}`, F.consume[2]),
            goalRow('water-outline', F.drink[0], `${TF.formatLiters(t.waterMl)} ${F.drink[1]}`, F.drink[2])),
          setup === 'auto' && days && h('div', { class: 'gap18' },
            h('div', { class: 'tabs', role: 'tablist' }, days.map((d) => {
              const active = d.index === todayIndex;
              return h('button', { type: 'button', role: 'tab', class: `tab${active ? ' on' : ''}`, 'aria-selected': active ? 'true' : 'false', 'aria-label': active ? d.title : `${d.title}, bloqueado`, onclick: () => { if (!active) { note = F.lockedNote; draw(); } } }, d.short, !active && icon('lock-closed', 10, C.t3));
            })),
            h('div', { class: 'week-body' }, open.meals.map((m, i) => timelineRow({ time: m.time, name: m.name, kcal: m.kcal, proteinG: m.proteinG, items: m.items, last: i === open.meals.length - 1 }))),
            note && h('p', { class: 'week-note' }, note)),
          setup === 'self' && h('div', { class: 'card gap12' },
            h('p', { class: 'card-title', style: { marginBottom: '14px' } }, F.yourMeals),
            meals.map((m, i) => timelineRow({ time: TF.formatClock(m.atMin), name: m.name, kcal: m.kcal, proteinG: m.proteinG, last: i === meals.length - 1 })),
            caption(F.mealsNote, 'gap12')),
          (setup === 'auto' || setup === 'self') && h('div', { class: 'card gap12 plate-card' },
            h('p', { class: 'card-title', style: { marginBottom: 0 } }, F.plateTitle),
            platePhoto(plate),
            h('p', { class: 'plate-txt' }, TF.PLATE_TEXT[plate.model].text),
            caption(TF.PLATE_TEXT[plate.model].source)),
          setup === 'nutritionist' && h('div', { class: 'card gap12 notice' }, bubble('document-text-outline', 38), h('span', null, F.nutritionist)),
          rows,
        ],
        footer: [primary(F.button, () => next())],
      });
    };
    draw();
  }

  // ─── Telas 43 a 48 (stepViewsPlano.tsx) ─────────────────────────────────────

  function miniRise() {
    return svg('svg', { width: 64, height: 48, viewBox: '0 0 64 48', 'aria-hidden': 'true' },
      svg('defs', null, svg('linearGradient', { id: 'rise', x1: 0, y1: 0, x2: 0, y2: 1 }, svg('stop', { offset: 0, 'stop-color': C.teal, 'stop-opacity': 0.35 }), svg('stop', { offset: 1, 'stop-color': C.teal, 'stop-opacity': 0 }))),
      svg('path', { d: 'M 4 40 L 18 34 L 30 36 L 42 22 L 60 8 L 60 46 L 4 46 Z', fill: 'url(#rise)' }),
      svg('path', { d: 'M 4 40 L 18 34 L 30 36 L 42 22 L 60 8', stroke: C.teal, 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
      svg('circle', { cx: 60, cy: 8, r: 4, fill: C.teal }));
  }
  function HowItWorks() {
    const H = T.howItWorks;
    paint({
      body: [
        header(H.title, H.subtitle),
        h('div', null, H.moments.map((m, i) => h('div', { class: 'day-row fade-up', style: { animationDelay: `${150 + i * 260}ms` } },
          h('div', { class: 'day-rail' }, h('div', { class: `day-dot${i === 0 ? ' first' : ''}` }), i < H.moments.length - 1 && h('div', { class: 'day-line' })),
          h('div', { class: `card day-card${i < H.moments.length - 1 ? ' mb' : ''}` },
            h('div', { class: `media${m.image ? ' tall' : ''}${m.reminders ? ' small' : ''}` }, m.image ? h('img', { src: m.image, alt: '' }) : m.gif && TF.gifDe && TF.gifDe(m.gif) ? gifThumb(m.gif, 64) : m.rise ? miniRise() : bubble(m.icon, m.reminders ? 44 : 56)),
            h('div', { style: { flex: 1, minWidth: 0 } },
              h('div', { class: 'day-when' }, m.when), h('div', { class: 'feature' }, m.text),
              m.reminders && h('div', { class: 'rem-row' }, H.reminders.map(([ic, label]) => h('div', { class: 'rem-item' }, icon(ic, 18), h('span', null, label))))))))),
      ],
      footer: [primary(H.button, () => next())],
    });
  }
  function Obstacle() {
    if (V3()) { singleChoice({ title: TF.V3.obstaculo.title, list: TF.OBSTACLE_OPTIONS, field: 'mainObstacle', iconGroup: 'obstacle', emojis: TF.V3.emojis.obstaculo }); return; }
    const draw = () => {
      // No app, {daily} vem do preco da loja; sem preco, a frase termina no "app" (objectionReply).
      const reply = TF.objectionReply(a.mainObstacle, null);
      paint({
        body: [
          header(T.obstacle.title),
          opts(TF.OBSTACLE_OPTIONS.map((o) => optionCard({ label: o.label, ic: iconOf('obstacle', o.value), selected: a.mainObstacle === o.value, onPress: () => { a.mainObstacle = o.value; draw(); scrollToEnd(); } }))),
          reply && reactionCard(a.mainObstacle, reply, iconOf('obstacleReaction', a.mainObstacle)),
        ],
        footer: [primary('Continuar', () => next(), !a.mainObstacle)],
      });
    };
    draw();
  }
  function Notifications() {
    const N = T.notifications;
    const waterL = TF.formatLiters(TF.targetsOf(a).waterMl);
    paint({
      body: [
        header(a.mainObstacle === 'forget' ? N.titleForget : N.title, N.subtitle),
        h('div', { class: 'push fade-up', style: { animationDelay: '200ms' } },
          h('div', { class: 'push-icon' }, h('img', { src: 'assets/logo-preto.png', alt: '' })),
          h('div', { class: 'push-body' }, h('div', { class: 'push-head' }, h('span', null, N.app), h('span', null, N.now)), h('p', { class: 'push-txt' }, `${N.push[0]} ${waterL} ${N.push[1]}`))),
      ],
      // Na web, nenhum dos botoes pede permissao de notificacao: os dois so seguem.
      footer: [primary(N.activate, () => next()), textLink(N.later, () => next())],
    });
  }

  function Commitment() {
    if (V3()) { VIEWS.combinado(); return; }
    const M = T.commitment;
    const HOLD_MS = 2500, CIRCLE = 132, SCALES = [1, 1.22, 1.45];
    const name = a.displayName.trim();
    let progress = 0, raf = 0, holding = false, done = false, stage = 0, lastT = 0;
    const ring = h('div', { class: 'hold-ring' });
    const hint = h('p', { class: 'hold-hint', 'aria-live': 'polite' }, M.hint);
    const logo = h('img', { src: 'assets/logo-escuro.png', alt: '', draggable: 'false' });
    const circle = h('div', { class: 'hold-circle', role: 'button', tabindex: '0', 'aria-label': 'Assumir compromisso. Toque e segure por 2 segundos e meio' }, logo);
    const render = () => {
      const s = progress <= 0.02 ? 0 : progress < 0.55 ? 1 : 2;
      if (s !== stage) {
        stage = s;
        if (!done) circle.style.transform = `scale(${SCALES[s]})`;
        hint.textContent = s === 0 ? M.hint : s === 1 ? M.hold : M.almost;
        hint.classList.toggle('big', s > 0);
      }
      ring.style.opacity = 0.25 + progress * 0.5;
      ring.style.transform = `scale(${1 + progress * 0.55})`;
    };
    const complete = () => {
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      update({ commitmentSignedAt: new Date().toISOString() });
      logo.remove(); hint.remove();
      circle.style.transition = 'transform 520ms ease-in';
      circle.style.transform = `scale(${(Math.hypot(innerWidth, innerHeight) / CIRCLE) * 1.1})`;
      const fill = h('div', { class: 'done-fill' }, icon('checkmark-circle', 56, C.onAccent), h('p', { 'aria-live': 'polite' }, name ? `${M.done}, ${name}!` : `${M.done}!`));
      document.body.append(fill);
      cleanups.push(() => fill.remove());
      avancaEm(1700);
    };
    const tick = (t) => {
      const dt = Math.max(0, t - lastT); lastT = t; // 01/12/2026: 1o quadro pode vir antes de lastT
      progress = holding ? Math.min(1, progress + dt / HOLD_MS) : Math.max(0, progress - dt / 250);
      render();
      if (holding && progress >= 1) { complete(); return; }
      if (holding || progress > 0) raf = requestAnimationFrame(tick);
    };
    const press = () => { if (done || holding) return; holding = true; cancelAnimationFrame(raf); lastT = performance.now(); raf = requestAnimationFrame(tick); };
    const release = () => { if (done || !holding) return; holding = false; cancelAnimationFrame(raf); lastT = performance.now(); raf = requestAnimationFrame(tick); };
    circle.addEventListener('pointerdown', (e) => { e.preventDefault(); try { circle.setPointerCapture(e.pointerId); } catch (err) { /* sem captura: segue */ } press(); });
    circle.addEventListener('pointerup', release);
    circle.addEventListener('pointercancel', release);
    circle.addEventListener('lostpointercapture', release);
    circle.addEventListener('contextmenu', (e) => e.preventDefault());
    circle.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); press(); } });
    circle.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') release(); });
    cleanups.push(() => cancelAnimationFrame(raf));
    paint({
      body: [
        header(M.title),
        h('div', { class: 'card' }, h('p', { class: 'body' }, `${M.body[0]}${name ? `, ${name},` : ''} ${M.body[1]}`)),
        h('div', { class: 'hold-area' }, ring, circle, hint),
      ],
    });
  }

  function progressRing(pct) {
    const RING = 176, STROKE = 10;
    const r = (RING - STROKE) / 2;
    const c = 2 * Math.PI * r;
    const fg = svg('circle', { cx: RING / 2, cy: RING / 2, r, stroke: 'url(#build)', 'stroke-width': STROKE, fill: 'none', 'stroke-linecap': 'round', 'stroke-dasharray': `${c} ${c}`, 'stroke-dashoffset': c * (1 - pct / 100), transform: `rotate(-90 ${RING / 2} ${RING / 2})` });
    const label = h('b', null, `${Math.round(pct)}%`);
    const el = h('div', { class: 'ring', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(pct) },
      svg('svg', { width: RING, height: RING },
        svg('defs', null, svg('linearGradient', { id: 'build', x1: 0, y1: 0, x2: 1, y2: 1 }, svg('stop', { offset: 0, 'stop-color': C.tealPale ?? '#F5FCB8' }), svg('stop', { offset: 1, 'stop-color': C.teal }))),
        svg('circle', { cx: RING / 2, cy: RING / 2, r, stroke: 'rgba(14,26,29,0.08)', 'stroke-width': STROKE, fill: 'none' }), fg),
      h('img', { src: 'assets/logo-escuro.png', alt: '' }), label);
    el.set = (p) => { fg.setAttribute('stroke-dashoffset', c * (1 - p / 100)); label.textContent = `${Math.round(p)}%`; el.setAttribute('aria-valuenow', Math.round(p)); };
    return el;
  }
  function Building() {
    // v3: o celular com as telas do app (v3.js). Se der erro ao montar (01/12/2026), manda o evento e segue com a animacao
    // de sempre, logo abaixo, que avanca sozinha.
    if (V3() && VIEWS.montandoV3) {
      try { VIEWS.montandoV3(); return; } catch (err) { medirErro('montar', err); resetScreen(); }
    }
    const B = T.building;
    const injury = TF.injuryPhrase(a);
    const items = [B.calc, TF.hasSerious(a) ? B.workoutSerious : B.workout, ...(injury ? [`${B.adapt} ${injury}`] : []), B.meals, B.day];
    const TOTAL = 7000;
    const ring = progressRing(0);
    const msg = h('p', { class: 'build-msg', 'aria-live': 'polite' }, items[0]);
    let shown = 0;
    let msg2 = msg;
    const start = performance.now();
    paint({ fill: true, body: [h('div', { class: 'center' }, imgMascote('carregando', 'construindo', true), ring, msg)] });
    let raf = 0, acabou = false;
    // 01/12/2026: o mesmo padrao da building do v3 (esta tambem e a reserva dela): tempo nunca negativo, erro no tick pula
    // para o "pronto", e um limite de tempo avanca mesmo se a animacao parar. Uma vez so.
    const fim = (motivo, err) => {
      if (acabou) return;
      acabou = true;
      cancelAnimationFrame(raf);
      if (motivo) medirErro(motivo, err);
      try {
        paint({ fill: true, body: [h('div', { class: 'center' }, h('div', { class: 'done-badge' }, icon('checkmark', 44, C.onAccent)), h('h1', { class: 'ready', tabindex: '-1' }, B.ready))] });
        confetti(70, 0);
      } catch (e2) { /* o avanco abaixo sai mesmo assim */ }
      avancaEm(2600);
    };
    const tick = (t) => {
      try {
        const e = Math.max(0, t - start);
        ring.set(Math.min(1, e / TOTAL) * 100);
        const cur = Math.max(0, Math.min(items.length - 1, Math.floor((e / TOTAL) * items.length)));
        if (cur !== shown) { shown = cur; const m = h('p', { class: 'build-msg', 'aria-live': 'polite' }, items[cur]); msg2.replaceWith(m); msg2 = m; }
        if (e >= TOTAL) { fim(); return; }
        raf = requestAnimationFrame(tick);
      } catch (err) { fim('tick', err); }
    };
    raf = requestAnimationFrame(tick);
    later(() => fim(document.hidden ? 'limite_oculta' : 'limite'), TOTAL + 3000);
    cleanups.push(() => cancelAnimationFrame(raf));
  }

  function bedtimeOf() {
    const s = a.sleepSchedules.find((x) => x.days.includes(1)) ?? a.sleepSchedules[0];
    const [hh, m] = (s?.bedtime ?? '23:00').split(':').map(Number);
    return TF.formatClock(hh * 60 + m);
  }
  // ─── Fim do funil na web (48 e 49B): fala do resultado que a pessoa quer, com o plano real dela ──
  // Meta para os titulos: 'lose' / 'gain' (com meta de peso e data), 'maintain' ou 'health'. kg = quanto falta.
  function metaFim() {
    let kind = projectionKind();
    if (kind === 'maintain' && !(a.weightKg > 0)) kind = 'health'; // sem peso nas respostas: nada de "manter 0 kg"
    if (kind === 'change') kind = a.targetWeightKg < a.weightKg ? 'lose' : 'gain';
    const diff = kind === 'lose' || kind === 'gain' ? Math.abs(a.weightKg - a.targetWeightKg) : 0;
    const nome = (a.displayName || '').trim() || (a.fullName || '').trim().split(/\s+/)[0] || '';
    const date = (kind === 'lose' || kind === 'gain') && a.targetDate ? TF.fromIsoDate(a.targetDate) : null;
    const mes = date ? new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(date) : null;
    return { kind, dif: diff, kg: TF.formatKg(Math.round(diff * 10) / 10), alvo: a.targetWeightKg != null ? TF.formatKg(a.targetWeightKg) : null, nome, mes };
  }
  // "Roberto, seu plano..." ou, sem nome, "Seu plano...".
  const comNome = (txt, nome) => (nome ? txt.replace('{nome}', nome) : txt.replace('{nome}, s', 'S'));
  // Meta a menos de 1 kg do peso (ex.: 88,1 → 88): sem o numero ("Seu plano está pronto"), nada de "perder 0,1 kg".
  const tituloMeta = (m, textos) => ((m.kind === 'lose' || m.kind === 'gain') && m.dif < 1 && textos.ready ? textos.ready
    : ({ lose: textos.lose, gain: textos.gain, maintain: textos.keep, health: textos.health })[m.kind].replace('{kg}', m.kg));

  // Cardapio real de hoje (o mesmo motor e a mesma semente que o app usa no primeiro dia): refeicoes e itens.
  // Refeicoes que podem ir no prato da foto (no mesmo dia, o almoco tem preferencia). O selo mostra a refeicao certa
  // ("Almoço · 12h30" ou "Jantar · 19h30"), e o cardapio abaixo traz as outras refeicoes do dia.
  const PRATO_REFEICOES = ['lunch', 'dinner'];
  // A refeicao combina com a foto do prato quando tem a proteina da foto (frango; nos pratos sem carne, grao-de-bico
  // ou tofu), arroz e feijao.
  function combinaComFoto(m, kind) {
    const tem = (re) => m.items.some((it) => re.test(it.name));
    const proteina = kind.veg ? tem(/gr[aã]o-de-bico|tofu/i) : m.items.some((it) => it.group === 'protein' && /frango/i.test(it.name));
    return proteina && tem(/^arroz/i) && tem(/^feij[aã]o/i);
  }
  // Proteinas comuns (as que podem aparecer abertas no plano pronto): frango, patinho, carne moida, file bovino, ovo
  // e peixe. Miudos, musculo, lombo etc. ficam so no app (assustam no primeiro contato).
  const PROTEINA_COMUM = /frango|patinho|carne mo[ií]da|fil[eé] (bovino|mignon)|^ovo|ovos|peixe|til[aá]pia|merluza|pescada|salm[aã]o|atum|sardinha/i;
  const proteinaComum = (m) => m.items.some((it) => it.group === 'protein' && PROTEINA_COMUM.test(it.name));
  // Cardapio de exemplo (o mesmo motor que o app usa). Prato: das refeicoes almoco e jantar dos 7 dias, a partir de
  // hoje, a primeira com proteina comum que combina com a foto (frango, arroz e feijao); senao a primeira com
  // proteina comum; senao a primeira que combina com a foto; senao o almoco de hoje.
  function cardapioDeHoje() {
    if ((TF.mealSetupOf(a) ?? 'auto') !== 'auto') return null;
    const draft = TF.suggestedPlanOf(a, menuSeed);
    const kind = TF.plateKind(a.goal, a.dietType);
    const clock = (m) => TF.formatClock(Number(m.scheduled_time.slice(0, 2)) * 60 + Number(m.scheduled_time.slice(3, 5)));
    const doDia = (di) => {
      const day = draft.week[di];
      const meals = draft.meals.map((m, i) => ({ name: m.name, time: clock(m), code: day[i]?.code, items: day[i]?.items ?? [], kcal: day[i]?.kcal ?? m.total_kcal, proteinG: day[i]?.proteinG ?? 0, carbsG: day[i]?.carbsG ?? 0, fatG: day[i]?.fatG ?? 0 }));
      return { meals };
    };
    const hoje = TF.menuDayOf(todayIso());
    const candidatas = [];
    for (let k = 0; k < 7; k++) {
      const di = (hoje + k) % 7;
      const d = doDia(di);
      for (const m of d.meals) if (PRATO_REFEICOES.includes(m.code)) candidatas.push({ d, m });
    }
    const achou = candidatas.find((c) => proteinaComum(c.m) && combinaComFoto(c.m, kind))
      ?? candidatas.find((c) => proteinaComum(c.m))
      ?? candidatas.find((c) => combinaComFoto(c.m, kind));
    if (achou) return { meals: achou.d.meals, lunch: achou.m, doDia, hoje };
    const d = doDia(hoje);
    return { meals: d.meals, lunch: d.meals.find((m) => m.code === 'lunch') ?? [...d.meals].sort((x, y) => y.kcal - x.kcal)[0], doDia, hoje };
  }

  const gramas = (it) => (it.grams ? `${Math.round(it.grams)} g` : it.amount);
  // Visual do fim do funil (prototipo aprovado): fundo, botao e "Passo n de 2" no topo no lugar da barra.
  // passo 1 = plano pronto (logo e nome), 2 = preco (seta de voltar), 0 = so o visual (contato). Sai ao trocar de tela.
  function modoFim(passo) {
    const b = document.body.classList;
    b.add('fim'); b.toggle('fim-1', passo === 1); b.toggle('fim-2', passo === 2);
    passoEl.textContent = passo ? T.fim.step.replace('{n}', passo) : '';
    cleanups.push(() => { b.remove('fim', 'fim-1', 'fim-2'); passoEl.textContent = ''; });
  }
  const fxCard = (cls, kids) => h('div', { class: `fx-card${cls ? ` ${cls}` : ''}` }, kids);
  const fxCap = (txt) => h('span', { class: 'fx-cap' }, txt);
  // "Um prato do seu plano": a foto do prato do modelo (ilustrativa), os numeros da refeicao real (almoco ou jantar)
  // e os alimentos com as gramas. O plano tem calorias, proteina, carboidrato e gordura (sem fibra).
  function pratoDoPlano(ref) {
    const F = T.fim.food;
    const kind = TF.plateKind(a.goal, a.dietType);
    const def = T.plates[kind.model][kind.veg ? 'veg' : 'meat'];
    const g = (n) => `${Math.round(n || 0)} g`;
    const num = (valor, rot) => h('div', { class: 'fx-num' }, h('b', null, valor), h('span', null, rot));
    return [
      h('div', { class: 'fx-linha' }, fxCap(F.plateTitle), h('span', { class: 'fx-chip' }, ref.name)),
      h('div', { class: 'fx-prato', role: 'img', 'aria-label': `${F.plateTitle}, ${ref.name}. ${F.photoNote}` },
        h('div', { class: 'fx-prato-foto' }, h('img', { src: def.src, alt: '', width: 600, height: 600, decoding: 'async' })),
        h('span', { class: 'fx-ilustra' }, F.photoNote)),
      h('div', { class: 'fx-nums' },
        num(TF.formatKcal(ref.kcal), F.macros.kcal), num(g(ref.proteinG), F.macros.protein),
        num(g(ref.carbsG), F.macros.carbs), num(g(ref.fatG), F.macros.fat)),
      h('ul', { class: 'fx-alimentos' }, ref.items.map((it) => h('li', null, h('span', null, it.name), h('b', null, gramas(it))))),
      h('p', { class: 'fx-troca' }, `🔄 ${F.swap}`),
    ];
  }
  // Cadeado discreto dos cards guardados no app.
  const cadeado = () => svg('svg', { class: 'fx-cadeado', width: 16, height: 16, viewBox: '0 0 24 24', 'aria-hidden': 'true' },
    svg('rect', { x: 5, y: 11, width: 14, height: 10, rx: 2.5, fill: 'currentColor' }),
    svg('path', { d: 'M8 11V8a4 4 0 0 1 8 0v3', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2, 'stroke-linecap': 'round' }));
  const DIAS_SEMANA = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  // "Sua semana": dos 7 dias a partir de hoje, abertos so os 3 primeiros que tem almoco ou jantar com proteina comum
  // (mostra essa refeicao); os outros 4 em cards desfocados com cadeado (o cardapio real, guardado no app).
  function semanaDoPlano(menu) {
    const F = T.fim.food;
    const resumo = (ref) => {
      const nomes = ref.items.filter((it) => ['carb', 'legume', 'bread', 'protein'].includes(it.group)).slice(0, 3).map((it) => it.name);
      return joinPt(nomes.map((n, i) => (i ? n.toLowerCase() : n)));
    };
    const dias = [0, 1, 2, 3, 4, 5, 6].map((k) => {
      const di = (menu.hoje + k) % 7;
      const { meals } = menu.doDia(di);
      const lunch = meals.find((x) => x.code === 'lunch'), dinner = meals.find((x) => x.code === 'dinner');
      const comum = [lunch, dinner].find((x) => x && proteinaComum(x));
      const ref = comum ?? lunch ?? [...meals].sort((x, y) => y.kcal - x.kcal)[0];
      return { dia: DIAS_SEMANA[di], txt: resumo(ref), comum: !!comum };
    });
    const abertos = dias.filter((x) => x.comum).slice(0, 3);
    const fechados = dias.filter((x) => !abertos.includes(x)).slice(0, 4);
    return [
      fxCap(F.weekTitle),
      abertos.map((x) => h('div', { class: 'fx-dia' }, h('span', null, x.dia), h('span', null, x.txt))),
      h('div', { class: 'fx-guardados', role: 'img', 'aria-label': F.weekLocked.replace('{n}', fechados.length) },
        fechados.map((x) => h('div', { class: 'fx-guardado', 'aria-hidden': 'true' },
          h('div', { class: 'fx-guardado-top' }, h('b', null, x.dia), cadeado()),
          h('span', { class: 'fx-borrado' }, x.txt)))),
    ];
  }
  // Dias de treino na semana (o app sugere estes; a pessoa muda no app).
  const DIAS_TREINO = { 1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6] };

  // ─── Tela 48: plano pronto (prototipo Main): previsao, alimentacao (metas, um prato do plano, semana) e treino ──
  // Previsao: o grafico do onboarding do app (linha branca, area amarela, balao da meta), em card escuro.
  // So com meta de peso e data. Mesmos pontos da tela de previsao do quiz (TF.projectionPoints). No /quiz2/ tambem
  // no topo do preco.
  function cartaoPrevisao(m) {
    const F = T.fim;
    const weight = a.weightKg ?? 0;
    if (!((m.kind === 'lose' || m.kind === 'gain') && m.mes && m.alvo)) return null;
    const P = F.forecast;
    const target = a.targetWeightKg;
    const data = TF.fromIsoDate(a.targetDate);
    const points = TF.projectionPoints(weight, target, 12).map((p) => p.kg);
    return fxCard('fx-escuro fx-graf fx-gap12', [
      h('span', { class: 'fx-cap' }, P.title),
      lineChart({
        series: [{ values: points, color: '#FFFFFF', fill: true, fillColor: '#E2F408' }], yDomain: weightDomain(weight, target), haloAt: [0, 4, 8, points.length - 1],
        startLabel: `${TF.formatKg(weight)} kg`, endBalloon: `${TF.formatKg(target)} kg`,
        label: `${P.now} ${TF.formatKg(weight)} kg, ${m.alvo} kg ${P.reachB} ${m.mes}`,
      }),
      chartEnds(P.now, TF.formatDateLong(data, new Date())),
      h('p', { class: 'fx-txt15' }, `${P.reachA} `, h('b', null, `${m.alvo} kg ${P.reachB} ${m.mes}`), '.'),
      h('span', { class: 'fx-pequeno' }, P.estimate),
    ]);
  }

  function PlanSummary() {
    const S = T.summary, F = T.fim;
    medir('web_quiz_plan_ready_viewed');
    modoFim(1);
    const t = TF.targetsOf(a);
    const e = t.energy;
    const m = metaFim();
    const serious = TF.hasSerious(a);
    const noAiPlan = !(a.planSetupChoice === 'ai' && !serious); // wantsGeneratedPlan (workoutGeneration.ts)
    const edit = (id, chain) => goTo(id, { returnTo: 'plan_summary', chain });
    const preview = noAiPlan ? null : TF.localPreview(a, { porLocal: V3(), foco: V3() });
    const weight = a.weightKg ?? 0;
    const change = TF.hasWeightChange(a);
    const goalValue = change && a.targetWeightKg != null && a.targetDate
      ? `${S.goalReach[0]} ${TF.formatKg(a.targetWeightKg)} ${S.goalReach[1]} ${TF.formatDateLong(TF.fromIsoDate(a.targetDate), new Date())}`
      : a.goal === 'improve_health' && !t.noDeficit ? S.goalHealth
        : V3() && a.goal === 'maintain_weight' ? TF.V3.definir.resumo : `${S.goalKeep[0]} ${TF.formatKg(weight)} ${S.goalKeep[1]}`;
    const focus = a.muscleFocus.filter((f) => f !== 'none');
    const focusLabel = focus.length === 0 ? S.wholeBody : joinPt(focus.map((f) => TF.optionLabel(TF.FOCUS_OPTIONS, f) || f));
    const minutes = preview?.session.minutes ?? a.workoutDuration ?? 45;
    const sleepGoal = String(a.sleepGoalHours).replace('.', ',');
    const desire = a.mainMotivation === 'clothes' && a.goal === 'lose_weight' ? F.desire.clothesLose : F.desire[a.mainMotivation] || null;
    const menu = cardapioDeHoje();
    const setup = TF.mealSetupOf(a) ?? 'auto';
    const up = (d, el) => { el.classList.add('fade-up'); el.style.animationDelay = `${d}ms`; return el; };

    const previsao = cartaoPrevisao(m) && up(60, cartaoPrevisao(m));

    const FD = F.food;
    const stat = (emo, valor, sub) => h('div', { class: 'fx-stat' }, h('div', { class: 'fx-emo' }, emo), h('b', null, valor), h('span', null, sub));
    const alimentacao = up(140, fxCard('fx-gap16', [
      h('h2', { class: 'fx-h2' }, `${FD.emoji} ${FD.title}`),
      // Metas do dia (TF.targetsOf, o mesmo calculo do app em nutritionCalc.ts): calorias em cima; proteina, carboidrato
      // e gordura numa linha; agua e refeicoes embaixo.
      h('div', { class: 'fx-stats' },
        h('div', { class: 'fx-stat fx-stat-largo' }, h('div', { class: 'fx-emo' }, '🔥'), h('b', null, `${TF.formatKcal(e.kcal)} kcal`), h('span', null, FD.stats.kcal)),
        h('div', { class: 'fx-stats3' },
          stat('🥩', `${Math.round(e.proteinG)} g`, FD.stats.protein),
          stat('🍚', `${Math.round(e.carbsG)} g`, FD.stats.carbs),
          stat('🥑', `${Math.round(e.fatG)} g`, FD.stats.fat)),
        stat('💧', `${TF.formatLiters(t.waterMl)} L`, FD.stats.water),
        stat('🍽️', `${a.mealCount ?? 3} ${FD.stats.meals}`, FD.stats.mealsSub)),
      menu && h('div', { class: 'fx-secao' }, pratoDoPlano(menu.lunch)),
      menu && h('div', { class: 'fx-secao fx-gap8' }, semanaDoPlano(menu)),
      !menu && h('p', { class: 'fx-secao fx-txt14' }, setup === 'nutritionist' ? FD.nutritionist : FD.self),
    ]));

    const FT = F.training;
    let treino;
    if (noAiPlan) {
      treino = up(220, fxCard('fx-gap14', [h('h2', { class: 'fx-h2' }, `${FT.emoji} ${FT.title}`), h('p', { class: 'fx-txt14' }, FT.own)]));
    } else {
      const dias = Math.min(7, Math.max(1, a.workoutDays ?? 3));
      const marcados = DIAS_TREINO[dias];
      const mostra = dias <= 5 ? 5 : dias;
      // Gasto estimado: a conta do app (utils/workoutKcal.ts, estimatedKcal): MET x peso x minutos / 60, de 10 em 10,
      // sem peso 70 kg. MET 5: o padrao do app quando o exercicio nao tem MET (o site nao tem o MET de cada um).
      const kg = a.weightKg > 0 ? a.weightKg : 70;
      const kcalTreino = Math.round((5 * kg * (minutes / 60)) / 10) * 10;
      // Outros treinos da semana (B, C...): nome real; os exercicios ficam guardados no app (barras desfocadas).
      const outros = [];
      for (const s of preview.week) if (s.letter && s.letter !== preview.session.letter && !outros.some((o) => o.letter === s.letter)) outros.push(s);
      const ex = preview.exercises.slice(0, 3);
      treino = up(220, fxCard('fx-gap14', [
        h('h2', { class: 'fx-h2' }, `${FT.emoji} ${FT.title}`),
        h('div', { class: 'fx-dias' }, DIAS_SEMANA.slice(0, mostra).map((d, i) => h('span', { class: marcados.includes(i) ? 'on' : null }, d))),
        h('div', { class: 'fx-txt15' }, h('b', null, `${FT.name} ${preview.session.letter}`), ` · ${preview.session.label}`),
        h('p', { class: 'fx-txt14 fx-gasto' }, `${minutes} min · ${FT.kcal.replace('{kcal}', TF.formatKcal(kcalTreino))}`),
        h('div', { class: 'fx-exs' }, ex.map((x) => {
          const src = TF.gifDe && TF.gifDe(x.name);
          return h('div', { class: 'fx-ex' },
            h('div', { class: 'fx-gif' }, src ? h('img', { src, alt: '', loading: 'lazy', decoding: 'async', width: 120, height: 120 }) : icon('barbell-outline', 28, '#6B6F76')),
            h('span', null, `${x.name} · ${x.sets}×${x.reps}`));
        })),
        outros.length > 0 && h('div', { class: 'fx-guardados' }, outros.map((o) => h('div', { class: 'fx-guardado', 'aria-label': `${FT.name} ${o.letter} · ${o.label}. ${FT.locked}` },
          h('div', { class: 'fx-guardado-top' }, h('b', null, `${FT.name} ${o.letter} · ${o.label}`), cadeado()),
          h('div', { class: 'fx-barras', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'))))),
      ]));
    }

    const ajustar = adjustAnswers([
      { topic: S.goalRow, value: goalValue, go: () => edit('goal', ['target_weight', 'pace']) },
      { topic: S.rows.weight, value: `${TF.formatKg(weight)} kg`, go: () => edit('weight') },
      ...(serious ? [] : [
        { topic: S.rows.days, value: `${a.workoutDays ?? 3} dias`, go: () => edit('days') },
        { topic: S.rows.duration, value: `${a.workoutDuration ?? 45} min`, go: () => edit('duration') },
        { topic: S.rows.focus, value: focusLabel, go: () => edit('focus') },
      ]),
      { topic: S.rows.meals, value: `${a.mealCount ?? 3} ${T.meals.unit}`, go: () => edit('meals') },
      ...(a.supplementsUsage ? [{ topic: S.rows.supplements, value: T.supplements.short[a.supplementsUsage], go: () => edit('supplements') }] : []),
      { topic: S.rows.sleep, value: `${sleepGoal} h, ${S.sleepLabel[0].replace('de sono, ', '')} ${bedtimeOf()}`, go: () => edit('sleep') },
    ]);
    ajustar.className = 'fx-link';
    ajustar.replaceChildren(F.adjust);

    // /quiz2/: o resumo vem depois do contato e e a recompensa: comemoracao grande ("Tudo pronto, [nome]!", mascote
    // pulando e confete). Sem "Ajustar minhas respostas": as respostas ja foram enviadas no contato.
    void ajustar;
    const resumoV4 = V4 && TF.resumoV4 ? TF.resumoV4(a, m.nome) : null; // V4, so quem usa caneta (caneta.js)
    paint({
      body: [
        h('div', { class: 'fx-topo fx-pronto' },
          imgMascote('comemora-grande', 'pronto', true),
          h('h1', { class: 'fx-h1', tabindex: '-1' }, resumoV4 ? resumoV4.titulo : m.nome ? TF.V2.tudoPronto.replace('{nome}', m.nome) : TF.V2.tudoProntoSemNome),
          h('p', { class: 'fx-sub fx-sub-forte' }, comNome(tituloMeta(m, titulosFim()), '')),
          resumoV4 && resumoV4.linha && h('p', { class: 'fx-sub' }, resumoV4.linha),
          desire && h('p', { class: 'fx-sub' }, desire),
          V3() && a.mainDifficulty && h('p', { class: 'fx-foco' }, `${TF.V3.dificuldade.focoTxt} `, h('b', null, TF.V3.dificuldade.foco[a.mainDifficulty]))),
        previsao,
        resumoV4 && resumoV4.card, // V4: o card da caneta embaixo do grafico
        alimentacao,
        treino,
      ],
      footer: [primary(F.button, () => next())],
    });
    confetti(70, 250);
  }

  // ─── Tela 49: jogo do preco (src/onboarding/stepViewsPlano.tsx, ValueStep) ──
  // 3 apps separados entram um por um, o total sobe, e depois o palpite na regua (comeca vazia).
  function Value() {
    const V = T.value;
    medir('web_quiz_price_game_viewed');
    const monthlyOf = (y) => Math.round(y / 12); // monthlyOfYearly (src/onboarding/planValue.ts)
    const total = V.apps.reduce((s, x) => s + monthlyOf(x.yearly), 0);
    let guess = a.priceGuess ?? V.ruler.initial;
    let moved = a.priceGuess != null;
    const btn = primary(V.button, () => { if (moved) { medir('web_quiz_price_guess_done', { guess }); next({ priceGuess: guess }); } }, !moved);
    const totalNum = h('span', { class: 'apps-total-num' });
    countUp(totalNum, total, (n) => `R$${Math.round(n)}`, 1100);
    const game = h('div', { class: 'game' });
    paint({
      body: [
        header(V.title),
        h('div', { class: 'card apps-card' },
          h('div', { class: 'apps-row' }, V.apps.map((x, i) => h('div', { class: 'app-col fade-up', style: { animationDelay: `${200 + i * 300}ms` } },
            h('span', { class: 'app-tile', style: { background: x.color } }, icon(x.icon, 26, '#FFFFFF')),
            h('span', { class: 'app-name' }, x.name),
            h('span', { class: 'app-price' }, `R$${monthlyOf(x.yearly)}${V.perMonth}`)))),
          h('p', { class: 'apps-total late', style: { animationDelay: '1000ms' } }, `${V.totalA} `, totalNum, ` ${V.totalB}`),
          h('p', { class: 'apps-caption' }, V.caption)),
        game,
      ],
      footer: [btn],
    });
    later(() => {
      const unitOf = (v) => (v >= V.ruler.max ? `${V.maxSuffix} ${V.unit}` : V.unit);
      const rl = ruler({
        min: V.ruler.min, max: V.ruler.max, step: V.ruler.step, majorEvery: 4, value: guess, unit: V.unit, label: V.rulerLabel,
        onChange: (v) => { guess = v; moved = true; btn.disabled = false; num.classList.remove('empty'); unitEl.textContent = unitOf(v); },
      });
      const num = rl.querySelector('.ruler-num');
      const unitEl = rl.querySelector('.ruler-unit');
      num.before(h('span', { class: 'ruler-unit pre' }, 'R$'));
      if (!moved) { num.textContent = '?'; num.classList.add('empty'); } else unitEl.textContent = unitOf(guess);
      game.append(h('div', { class: 'fade-up' },
        h('div', { class: 'tribbo-head' }, h('img', { class: 'tribbo-tile', src: '/plano/assets/icones/icone-192.png', alt: '', width: 52, height: 52 }), h('p', { class: 'game-q' }, V.question)),
        rl));
    }, REDUCED ? 0 : V.stepMs);
  }

  // Black Friday do anual (so no /quiz2/, LIGADA): Anual por R$ 99,90 ate 30/11/2026 23:59 (Brasilia), na oferta propria
  // da Cakto (OFERTA_BLACK_URL), SEM cupom, com os mesmos parametros do anual (nome, e-mail, telefone, callback, utm).
  // Na Cakto: oferta 37fuap8 ("Black Friday 57% OFF", produto Anual 99bccc80), R$ 98,91 + R$ 0,99 = R$ 99,90, a cada 365 dias
  // (conferido em 25/11). Ate 25/11 era a 32m7nk7, R$ 149,90. Dados preenchidos e sem sufixo: conferido em 16/11.
  // Na tela tudo sai de BLACK.preco: R$ 0,27 por dia no card, economia de R$ 130 sobre os R$ 229,90.
  // Renova a cada 365 dias pelo preco da compra (conferido na Cakto em 24/11). O texto da faixa (perguntas.js) traz a data.
  // Enquanto vale: faixa preta no topo com o contador e o Anual marcado. Depois do prazo, volta tudo ao normal sozinho
  // (link normal do anual). Nao vale junto do cupom do suporte.
  const OFERTA_BLACK_URL = 'https://pay.cakto.com.br/37fuap8';
  // 01/12/2026: Black desligada no codigo (nem com a data do celular errada aparece a faixa ou a 37fuap8).
  const BLACK = { ativa: false, fim: Date.parse('2026-12-01T00:00:00-03:00'), preco: 99.90, url: OFERTA_BLACK_URL };
  // Anual novo: em todos os quizzes do /quiz2/ (v2, v3 e V4 da caneta), com o R$ 229,90 riscado e o selo de economia no
  // lugar do selo da Black (mesmo estilo), sem faixa nem contador. Tudo na tela sai de ANUAL_NOVO.preco: economia, valor
  // por dia, "menos de R$ X por dia" e a renovacao.
  // 04/12/2026 (pedido do Roberto): volta a R$ 99,90 por ano na oferta 4ygww7e da Cakto (R$ 0,27 por dia, economize R$ 130,
  // 57% abaixo dos R$ 229,90). De 01/12 a 04/12 foi R$ 129,90 na 3apmxus.
  // Mensal (6fxjnt9) nao muda; o trimestral (358bsew) saiu das telas em 04/12. Nao vale junto do cupom do suporte (como a Black).
  const ANUAL_NOVO = { inicio: Date.parse('2026-12-01T00:00:00-03:00'), preco: 99.90, url: 'https://pay.cakto.com.br/4ygww7e' };
  // ?preco=novo (teste do anual novo antes de 01/12) nao e mais preciso: o anual novo vale sempre.
  delete TF.utm.preco; // nao e UTM
  function anualNovo() {
    if (!TF.PAGAMENTO_ATIVO || (lead && lead.cupom)) return false;
    // 01/12/2026: vale em qualquer data (com o relogio do celular atrasado, caia no anual antigo de R$ 229,90).
    return true;
  }
  // Fim da Black em ms, ou 0 se ela nao vale agora (nem com o anual novo, inclusive no teste ?preco=novo).
  function fimOfertaAnual() {
    if (!BLACK.ativa || !TF.PAGAMENTO_ATIVO || (lead && lead.cupom) || anualNovo()) return 0;
    return BLACK.fim > Date.now() ? BLACK.fim : 0;
  }

  // Cupom vencido: a tela volta ao preco normal, sem cupom (como o link vencido, em que o servidor nao manda cupom).
  function venceCupom() { if (lead) { lead.cupom = null; lead.cupomUrl = null; } }
  let repintaPreco = false; // redesenho do preco quando o contador chega a zero: sem medir de novo a revelacao

  // Celular com o video do topo do site (/plano/): mudo, em loop, sem controles. A capa fica por baixo
  // (sem video, com "reduzir movimento" ou enquanto carrega). O video para ao sair da tela.
  function celularApp() {
    const base = '/plano/assets/midia/topo';
    const tela = h('div', { class: 'cel-tela' }, h('img', { src: `${base}-capa.webp`, alt: '', width: 540, height: 1170, fetchpriority: 'high' }));
    if (!REDUCED) {
      const v = document.createElement('video');
      v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.autoplay = true; v.preload = 'auto';
      for (const at of ['muted', 'playsinline', 'autoplay', 'loop']) v.setAttribute(at, '');
      v.setAttribute('aria-hidden', 'true');
      for (const [ext, type] of [['webm', 'video/webm'], ['mp4', 'video/mp4']]) { const s = document.createElement('source'); s.src = `${base}.${ext}`; s.type = type; v.append(s); }
      v.addEventListener('playing', () => v.classList.add('on'));
      tela.append(v);
      const p = v.play(); if (p && p.catch) p.catch(() => {});
      cleanups.push(() => { try { v.pause(); v.removeAttribute('src'); } catch (e) { /* nada */ } });
    }
    return h('div', { class: 'fx-cel', role: 'img', 'aria-label': T.fim.price.phoneAlt }, tela);
  }
  // Escudo com check do selo "Compra segura": desenho nosso, nas cores do site (lima e grafite), sem imagem de fora.
  // Selo de "Compra segura" ao lado do texto: icone shield-check (preenchido) da biblioteca Phosphor (MIT), no roxo
  // do site, com 33 px (escolhido em 15/11/2026).
  const escudoSeguro = () => svg('svg', { class: 'fx-selo-ico', width: 33, height: 33, viewBox: '0 0 256 256', 'aria-hidden': 'true' },
    svg('path', { fill: '#5B34D6', d: 'M208,40H48A16,16,0,0,0,32,56v56c0,52.72,25.52,84.67,46.93,102.19,23.06,18.86,46,25.26,47,25.53a8,8,0,0,0,4.2,0c1-.27,23.91-6.67,47-25.53C198.48,196.67,224,164.72,224,112V56A16,16,0,0,0,208,40Zm-34.32,69.66-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35a8,8,0,0,1,11.32,11.32Z' }));
  // Selo da nota (25/11/2026): 5 estrelas, a nota e "avaliacoes" entre dois ramos de louro. Desenho nosso, sem imagem de fora.
  // O ramo e um arco com folhas dos dois lados; o da direita e o mesmo, espelhado no CSS.
  function ramoLouro(lado) {
    const n = (x) => x.toFixed(1), folhas = [];
    const ponto = (g) => { const t = (g * Math.PI) / 180; return [32 + 24 * Math.cos(t), 33 + 29 * Math.sin(t), (Math.atan2(29 * Math.cos(t), -24 * Math.sin(t)) * 180) / Math.PI]; };
    const folha = (x, y, giro, k) => folhas.push(svg('path', { d: 'M0 0C2.6-3.6 7.4-3.8 11 0C7.4 2.6 2.6 2.4 0 0Z', transform: `translate(${n(x)} ${n(y)}) rotate(${n(giro)}) scale(${k})` }));
    for (let i = 0; i < 6; i++) {
      const [x, y, dir] = ponto(112 + i * 22), k = 1.28 - i * 0.07;
      folha(x, y, dir - 40, k); folha(x, y, dir + 40, k * 0.85);
    }
    const [tx, ty, td] = ponto(238); folha(tx, ty, td, 0.75);
    const [x0, y0] = ponto(98);
    return svg('svg', { class: `fx-louro ${lado}`, width: 30, height: 60, viewBox: '-1 -2 34 68', fill: 'currentColor', 'aria-hidden': 'true' },
      svg('path', { d: `M${n(x0)} ${n(y0)}A24 29 0 0 1 ${n(tx)} ${n(ty)}`, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.3, 'stroke-linecap': 'round' }), folhas);
  }
  function seloNota(X2) {
    const estrela = () => svg('svg', { width: 12, height: 12, viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': 'true' },
      svg('path', { d: 'M12 1.6l3.2 6.6 7.2 1-5.2 5.1 1.2 7.2L12 18.1l-6.4 3.4 1.2-7.2L1.6 9.2l7.2-1z' }));
    return h('div', { class: 'fx-nota', role: 'img', 'aria-label': X2.notaAlt }, ramoLouro('esq'),
      h('div', { class: 'fx-nota-meio', 'aria-hidden': 'true' }, h('div', { class: 'fx-nota-est' }, [0, 1, 2, 3, 4].map(estrela)), h('b', null, X2.nota), h('span', null, X2.notaTxt)),
      ramoLouro('dir'));
  }
  // Valor em reais de um texto como "R$ 14,99" (preco do cupom vindo do servidor), ou null.
  const reaisDe = (s) => { const x = /(\d+)[,.](\d{2})/.exec(String(s || '')); return x ? Number(`${x[1]}.${x[2]}`) : null; };
  // "Feito pro que voce contou": ate 3 linhas com as respostas da pessoa (ja tentou, maior dificuldade, motivo + meta).
  function feitoPraVoce(m, oferta, porDia, min) {
    const X = T.fim.price.told;
    const linhas = [];
    if (a.triedBefore === 'many' || a.triedBefore === 'once_twice') linhas.push(X.tried.again);
    else if (a.triedBefore === 'first') linhas.push(X.tried.first);
    const ob = a.mainObstacle === 'quit_before' ? 'motivation' : a.mainObstacle === 'money' && oferta ? 'moneyOffer' : a.mainObstacle;
    if (X.obstacle[ob]) linhas.push(X.obstacle[ob].map((s) => s.replace('{dia}', porDia).replace('{oferta}', oferta || '').replace('{min}', String(min))));
    const mot = X.motivation[a.mainMotivation];
    if (mot) linhas.push([mot, m.mes && m.alvo && (m.kind === 'lose' || m.kind === 'gain') ? (V3() ? TF.V3.fim.metaPrevisao : X.goal).replace('{kg}', m.alvo).replace('{mes}', m.mes) : X.noGoal]);
    return linhas;
  }

  // Quiz v3 (01/12/2026): o plano da pessoa em palavras curtas, para o preco e o "Tudo pronto".
  const localV3 = () => (a.equipment === 'home' || a.equipment === 'bodyweight' ? TF.V3.fim.local.casa : TF.V3.fim.local.academia);
  // 2 ou 3 alimentos do almoco do cardapio dela (o mesmo da foto do prato), em palavras do dia a dia; sem cardapio, null.
  function alimentosV3(max = 3) {
    const menu = cardapioDeHoje();
    if (!menu || !menu.lunch) return null;
    const REGRAS = [[/^arroz/i, 'arroz'], [/^feij/i, 'feijão'], [/frango/i, 'frango'], [/gr[aã]o-de-bico/i, 'grão-de-bico'], [/tofu/i, 'tofu'], [/lentilha/i, 'lentilha'],
      [/^ovo|ovos/i, 'ovo'], [/peixe|til[aá]pia|merluza|pescada|salm[aã]o|sardinha|atum/i, 'peixe'], [/patinho|carne|bovin|alcatra/i, 'carne'], [/macarr/i, 'macarrão'], [/batata/i, 'batata'], [/mandioca|aipim/i, 'mandioca']];
    const out = [];
    for (const it of menu.lunch.items) { const r = REGRAS.find(([re]) => re.test(it.name)); if (r && !out.includes(r[1])) out.push(r[1]); if (out.length === max) break; }
    return out.length >= 2 ? joinPt(out) : null;
  }
  // "Seus primeiros 7 dias": so o que ela faz no app. completo: com a linha do codigo (no "Tudo pronto").
  function seteDiasV3(completo) {
    const FV = TF.V3.fim;
    const ia = a.planSetupChoice === 'ai' && !TF.hasSerious(a);
    const comida = (TF.mealSetupOf(a) ?? 'auto') === 'auto' ? FV.seteComida : FV.seteMetas;
    const itens = [completo && FV.seteCodigo, ia ? FV.seteDia1 : FV.seteDia1Proprio,
      FV.seteSemana.replace('{dias}', String(a.workoutDays ?? 3)).replace('{min}', String(a.workoutDuration ?? 45)).replace('{local}', localV3()).replace('{comida}', comida),
      FV.seteTodoDia].filter(Boolean);
    return h('div', { class: 'fx-card fx-gap8 fx-sete' }, h('h2', { class: 'fx-h2b' }, FV.seteTitulo), h('ul', { class: 'fx-sete-lista' }, itens.map((t) => h('li', null, t))));
  }

  // ─── Tela 49B, so na web: o preco (prototipos Preco e PrecoOferta). Um destaque por tela, Anual sempre em cima.
  // Sem oferta: Anual pre-selecionado (selo da Black ou "Recomendado"). Com oferta (so a confirmada pelo servidor no link curto,
  // lead.cupom): faixa com o prazo e o Mensal pre-selecionado com o 1o mes em destaque. Valores de preco.js (TF.PRECO).
  function PriceReveal() {
    const F = T.fim, X = F.price, R = T.priceReveal, P = TF.PRECO;
    if (lead && lead.cupom && lead.cupom.ate && Date.parse(lead.cupom.ate) <= Date.now()) venceCupom();
    const oferta = !!(TF.PAGAMENTO_ATIVO && lead && lead.cupom && lead.cupom.preco);
    if (!repintaPreco) medir('web_quiz_price_revealed', { offer: oferta });
    repintaPreco = false;
    modoFim(2);
    // \u00a0 (espaco que nao quebra) entre "R$" e o numero: em 360 px um preco nunca fica partido em duas linhas.
    const brl = (n) => `R$\u00a0${n.toFixed(2).replace('.', ',')}`;
    const m = metaFim();
    const escolhe = !!TF.PAGAMENTO_ATIVO;
    const min = a.workoutDuration ?? 45;
    const precoOferta = oferta ? lead.cupom.preco.replace(/R\$\s+/, 'R$\u00a0') : null; // texto do servidor ("R$ 14,99"), com o mesmo espaco
    const valorOferta = oferta ? reaisDe(precoOferta) : null;
    const pctOferta = valorOferta ? Math.floor((1 - valorOferta / P.mensal) * 100) : null;
    // Quanto o anual sai mais barato que 12 meses do mensal (229,90 contra 478,80: 51%).
    const doze = P.mensal * 12;
    const pctAnual = Math.floor((1 - P.anual / doze) * 100);
    // /quiz2/: o Anual vem marcado, na Black e depois dela; so com o cupom do suporte vem o Mensal.
    const fimAnual = oferta ? 0 : fimOfertaAnual();
    planoWeb = oferta ? 'mensal' : 'anual';
    const novoAnual = oferta ? false : anualNovo();
    const precoAnual = fimAnual ? BLACK.preco : novoAnual ? ANUAL_NOVO.preco : P.anual;
    // "Menos de R$ 0,65 por dia" (Feito pro que voce contou): o anual / 365, arredondado para cima nos 5 centavos.
    // Durante a Black Friday, o anual da Black / 365, arredondado para cima no centavo: "menos de R$ 0,28 por dia"
    // (99,90 / 365 = 0,2737; o card mostra R$ 0,27, arredondado no centavo).
    // Anual novo (99,90 desde 04/12): 99,90 / 365 = 0,2737, "menos de R$ 0,28 por dia" (o card mostra R$ 0,27).
    const porDia = brl(fimAnual || novoAnual ? Math.ceil((precoAnual / 365) * 100) / 100 : Math.ceil((P.anual / 365) * 20) / 20);
    const BF = TF.V2.preco.black;
    const X2 = TF.V2.preco;
    const inteiro = (n) => `R$\u00a0${Math.floor(n + 1e-6)}`; // economia sem centavos, arredondada para baixo

    // Faixa preta do topo (prototipo "Oferta A"), so com a oferta confirmada pelo servidor: "OFERTA ESPECIAL", o selo
    // "49% OFF" com o preco do 1o mes e o contador ate o coupon_until real do lead (vem do servidor, entao recarregar
    // nao reinicia). Mais de 24 h: os dias vao junto do "Termina em" ("Termina em 1 dia" + 08:34:12). Ao chegar a zero,
    // a tela se redesenha no preco normal, sem cupom. Sem prazo valido na resposta: faixa sem contador.
    if (oferta) {
      const B = X.band;
      const fim = Date.parse(lead.cupom.ate || '');
      let relogio = null;
      if (fim > Date.now()) {
        const caixa = (rot) => { const n = h('span', { class: 'fx-cd-n' }, '00'); return [n, h('span', { class: 'fx-cd-cx' }, n, h('span', null, rot))]; };
        const [nh, ch] = caixa(B.hours), [nm, cm] = caixa(B.min), [ns, cs] = caixa(B.sec);
        const sep = () => h('span', { class: 'fx-cd-sep', 'aria-hidden': 'true' }, ':');
        const dias = h('span', null);
        const rotulo = h('span', { class: 'fx-cd-rot' }, B.ends, dias);
        const dois = (x) => String(x).padStart(2, '0');
        const tique = () => {
          const resta = fim - Date.now();
          if (resta <= 0) {
            venceCupom();
            if (current === 'price_reveal') { resetScreen(); repintaPreco = true; render('price_reveal'); }
            return;
          }
          const t = Math.floor(resta / 1000), d = Math.floor(t / 86400);
          dias.textContent = d > 0 ? ` ${d} ${d === 1 ? B.day : B.days}` : '';
          nh.textContent = dois(Math.floor((t % 86400) / 3600)); nm.textContent = dois(Math.floor((t % 3600) / 60)); ns.textContent = dois(t % 60);
        };
        relogio = h('div', { class: 'fx-cd', role: 'timer' }, rotulo, h('div', { class: 'fx-cd-caixas' }, ch, sep(), cm, sep(), cs));
        tique();
        const id = setInterval(tique, 1000);
        cleanups.push(() => clearInterval(id));
      }
      const faixa = h('div', { class: 'fx-faixa', role: 'note' },
        h('div', { class: 'fx-faixa-esq' }, h('b', null, B.title),
          h('span', null, pctOferta && h('i', null, B.off.replace('{pct}', pctOferta)), B.line.replace('{preco}', precoOferta))),
        relogio);
      topEl.before(faixa);
      cleanups.push(() => faixa.remove());
    }

    // Escolha de plano (Anual em cima): aparece logo depois do titulo e de novo no fim, completa e com o botao.
    // As duas ficam sincronizadas: marcar em uma marca na outra (planoWeb e um so).
    // Campo do "corrigir" aberto com um e-mail valido e o toque direto no botao: vale o e-mail do campo (sem salvar, a correcao se perderia).
    const comprar = () => {
      if (!escolhe) { next(); return; }
      // So na pagina e na Cakto, sem esperar a funcao (a pessoa ja tocou para pagar).
      for (const o of acessos) { const e = o.pendente(); if (e && lead) lead.email = e; }
      irParaCakto();
    };
    const escolhas = [];
    function escolha() {
      // Cartao: a esquerda o nome e, embaixo, o total cobrado; a direita o valor por dia (anual / 365, mensal / 30).
      const plano = (key, badge, titulo, preco, total) => h(escolhe ? 'button' : 'div', {
        type: escolhe ? 'button' : null, role: escolhe ? 'radio' : null, class: 'fx-plano', 'data-plano': key,
        onclick: escolhe ? () => { if (planoWeb !== key) { planoWeb = key; medir('web_quiz_plan_selected', { plan: key }); atualiza(); } } : null,
      }, badge, escolhe && h('span', { class: 'fx-radio' }), h('span', { class: 'fx-plano-txt' }, h('b', null, titulo), h('span', { class: 'fx-total' }, total)),
      h('span', { class: 'fx-plano-preco' }, preco));
      const porDiaDe = (valor, dias) => [h('b', { class: 'fx-grande' }, brl(Math.round((valor / dias) * 100) / 100)), h('span', null, X.perDay)];
      // Quiz v3 (30/11/2026, fora da Black e sem cupom): o numero grande e o total ("R$ 129,90" / "por ano"), com o normal
      // riscado em cima no anual; a esquerda, embaixo do nome, "equivale a R$ 0,36 por dia" (e no anual "ou em ate 12x no cartao").
      const PV = TF.V3 && TF.V3.preco;
      const novoCard = V3() && PV && !oferta && !fimAnual;
      const totalGrande = (valor, periodo, riscado) => [riscado && h('s', { class: 'fx-risco' }, brl(riscado)), h('b', { class: 'fx-grande' }, brl(valor)), h('span', null, periodo)];
      const porDiaPequeno = (valor, dias, extra) => [PV.equivale.replace('{valor}', brl(Math.round((valor / dias) * 100) / 100)), extra && h('br'), extra];
      const cartaoMensal = novoCard
        ? plano('mensal', null, X.monthly, totalGrande(P.mensal, PV.porMes), porDiaPequeno(P.mensal, 30))
        : oferta
          ? plano('mensal', h('span', { class: 'fx-selo-off' }, pctOferta ? X.offerTag.replace('{pct}', pctOferta) : X.firstMonth),
            X.monthly, [h('s', null, brl(P.mensal)), h('b', { class: 'fx-grande' }, precoOferta), h('span', { class: 'fx-roxo-forte' }, X.firstMonth)],
            `${X.then} ${brl(P.mensal)}${X.perMonthShort}`)
          : plano('mensal', null, X.monthly, porDiaDe(P.mensal, 30), X2.mensalTotal.replace('{valor}', brl(P.mensal)));
      // 04/12/2026 (pedido do Roberto): sem o trimestral nas telas de preco (v2, v3 e caneta). A oferta 358bsew segue ativa
      // na Cakto para quem ja assina; o site nao leva mais a ela.
      // Anual: na Black, selo preto com a economia sobre o anual normal, e o normal riscado antes do total.
      // Depois dela, o selo com a economia contra 12 meses no Mensal (R$ 478,80 - R$ 229,90 = R$ 248,90), sem riscado.
      const totalAnual = X2.anualTotal.replace('{valor}', brl(precoAnual));
      // Anual novo: o mesmo cartao da Black (selo no mesmo lugar e estilo, normal riscado), com "Economize R$ 130" (229,90 - 99,90).
      const seloAnual = (fimAnual || novoAnual) && h('span', { class: 'fx-selo-black' }, (fimAnual ? BF.etiqueta : X2.economizeAnual).replace('{valor}', inteiro(P.anual - precoAnual)));
      const cartaoAnual = novoCard
        ? plano('anual', seloAnual || h('span', { class: 'fx-selo-eco' }, X2.recomendado.replace('{valor}', inteiro(P.mensal * 12 - precoAnual))),
          X.annual, totalGrande(precoAnual, PV.porAno, novoAnual ? P.anual : null), porDiaPequeno(precoAnual, 365))
        : fimAnual || novoAnual
        ? plano('anual', seloAnual,
          X.annual, porDiaDe(precoAnual, 365), [h('s', null, brl(P.anual)), ' ', totalAnual])
        : plano('anual', oferta ? null : h('span', { class: 'fx-selo-eco' }, X2.recomendado.replace('{valor}', inteiro(P.mensal * 12 - precoAnual))),
          X.annual, porDiaDe(precoAnual, 365), totalAnual);
      if (fimAnual || novoAnual) cartaoAnual.classList.add('fx-black');
      if (novoCard) for (const c of [cartaoAnual, cartaoMensal]) if (c) c.classList.add('fx-v3total');
      // 04/12/2026: mensal em cima e anual embaixo (o anual continua marcado, menos com o cupom do suporte).
      const cartoes = [cartaoMensal, cartaoAnual].filter(Boolean);
      const btn = primary(F.buttonPay, comprar);
      const hoje = h('p', { class: 'fx-hoje' });
      const acessoEl = escolhe && lead && lead.email ? acesso() : null;
      // Embaixo do botao: a renovacao do plano marcado (muda com a escolha), a confianca (com o
      // cadeado e os 7 dias do reembolso), o WhatsApp do fundador e o selo da nota.
      const linkWhats = `https://wa.me/${(window.TF_FUNIL || {}).whatsapp || '5511949268402'}`;
      const seguro = escolhe && [h('p', { class: 'fx-confia' }, icon('lock-closed', 13, '#5B34D6'), X2.confiaLinha),
        h('a', { class: 'fx-fundador', href: linkWhats, target: '_blank', rel: 'noopener' }, X2.fundador),
        seloNota(X2)];
      // v3 (01/12/2026): logo abaixo do botao, a garantia e o WhatsApp do fundador; depois a renovacao, o pagamento e a nota.
      const FV = V3() && TF.V3.fim;
      // v3 (01/12/2026, simples): embaixo do botao, uma linha com a nota, o selo da garantia e o de compra segura; o botao
      // pequeno do WhatsApp do fundador; e a renovacao.
      const selos = escolhe && FV && h('div', { class: 'fx-selos' }, h('div', { class: 'fx-selos-nota' }, seloNota(X2)),
        h('img', { class: 'fx-selo-img', src: 'assets/selos/garantia-7-dias.svg', alt: FV.seloGarantia, width: 64, height: 64, decoding: 'async' }),
        h('img', { class: 'fx-selo-img', src: 'assets/selos/compra-segura.webp', alt: FV.seloCompra, width: 64, height: 64, decoding: 'async' }));
      // V4, anuncio de caneta (02/12/2026): o WhatsApp do fundador sai de baixo do botao e vira um link no fim da pagina.
      const precoCaneta = V4 && TF.precoV4 && TF.usaCanetaV4 && TF.usaCanetaV4(a);
      const zap = escolhe && FV && !precoCaneta && h('a', { class: 'fx-zap', href: linkWhats, target: '_blank', rel: 'noopener' },
        svg('svg', { width: 18, height: 18, viewBox: '0 0 24 24', 'aria-hidden': 'true' }, svg('path', { fill: '#25D366', d: 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z' })), FV.zap);
      const e = { cartoes, btn, hoje, el: [h('div', { class: 'fx-planos', role: escolhe ? 'radiogroup' : null, 'aria-label': X.choose }, cartoes),
        FV ? h('div', { class: 'fx-cta' }, acessoEl, btn, selos, zap, escolhe && hoje) : h('div', { class: 'fx-cta' }, acessoEl, btn, escolhe && hoje, seguro)] };
      escolhas.push(e);
      return e.el;
    }
    function atualiza() {
      const ofertaNoMensal = oferta && planoWeb === 'mensal';
      const rotulo = !escolhe ? R.button : ofertaNoMensal ? X.buttonOffer.replace('{preco}', precoOferta) : F.buttonPay;
      const RV = V3() && !oferta && TF.V3 && TF.V3.preco && TF.V3.preco.renova; // v3: a renovacao com o valor
      const linha = !escolhe ? '' : RV ? RV[planoWeb].replace('{valor}', brl(planoWeb === 'anual' ? precoAnual : P.mensal))
        : planoWeb === 'anual' ? X.todayAnnual
          : ofertaNoMensal ? X.todayOffer.replace('{oferta}', precoOferta).replace('{mensal}', brl(P.mensal))
            : X.todayMonthly;
      for (const e of escolhas) {
        for (const c of e.cartoes) {
          const sel = escolhe && c.dataset.plano === planoWeb;
          c.classList.toggle('sel', sel);
          if (escolhe) c.setAttribute('aria-checked', sel ? 'true' : 'false');
        }
        e.btn.textContent = rotulo;
        e.hoje.textContent = linha;
      }
    }
    // "Seu acesso vai para: {email} · corrigir", logo acima do botao (nas duas escolhas, sempre iguais).
    // "corrigir" abre o campo ali mesmo, ja preenchido, com a mesma sugestao de dominio do cadastro (gmial.com → gmail.com)
    // e a mesma regra: a sugestao aparece no 1o "Salvar"; no 2o, salva como esta (nao bloqueia dominio real).
    // Salvar troca so o e-mail da pagina, que vai para a Cakto (trocaEmailDoLead); nada vai para o web-lead nem para o PostHog.
    const acessos = [];
    function acesso() {
      const L = T.leadForm, idx = acessos.length;
      const el = h('div', { class: 'fx-acesso' });
      let sugestaoVista = null, campo = null;
      const desenha = (aberto) => {
        campo = null;
        if (!aberto) {
          el.replaceChildren(h('p', { class: 'fx-acesso-l' }, `${X.access} `, h('b', null, lead.email), ' · ',
            h('button', { type: 'button', class: 'fx-acesso-corrigir', onclick: () => { for (const o of acessos) o.desenha(false); desenha(true); } }, X.fix)));
          return;
        }
        const id = `fx-acesso-${idx}`;
        const input = h('input', { class: 'input form fx-acesso-input', id, type: 'email', inputmode: 'email', autocomplete: 'email', autocapitalize: 'none',
          spellcheck: 'false', enterkeyhint: 'done', maxlength: 254, value: lead.email, 'aria-describedby': `${id}-erro` });
        campo = input;
        const erro = h('p', { class: 'field-erro', id: `${id}-erro`, 'aria-live': 'polite' });
        const dica = h('div', { class: 'email-dica', 'aria-live': 'polite' });
        const mostraErro = (msg) => { erro.textContent = msg || ''; input.setAttribute('aria-invalid', msg ? 'true' : 'false'); };
        let dicaAtual = null;
        const atualizaDica = () => {
          const s = sugestaoEmail(input.value);
          if (s === dicaAtual) return;
          dicaAtual = s;
          dica.replaceChildren(...(s ? [h('button', { type: 'button', class: 'dica-btn', onclick: () => { input.value = s; mostraErro(''); atualizaDica(); } },
            `${L.suggest} `, h('b', null, s), '?')] : []));
        };
        const salvar = () => {
          const e = input.value.trim().toLowerCase();
          if (!emailValido(e)) { mostraErro(L.errors.email); atualizaDica(); input.focus(); return; }
          const sug = sugestaoEmail(e);
          if (sug && sugestaoVista !== e) { sugestaoVista = e; mostraErro(L.errors.email); atualizaDica(); return; }
          if (salvando) return;
          salvando = true; botao.disabled = true; botao.textContent = X.saving;
          trocaEmailDoLead(e).then((r) => {
            salvando = false;
            if (r.erro) { botao.disabled = false; botao.textContent = X.save; mostraErro(r.erro); input.focus(); return; }
            for (const o of acessos) o.desenha(false);
          });
        };
        let salvando = false;
        const botao = h('button', { type: 'button', class: 'fx-acesso-salvar', onclick: () => salvar() }, X.save);
        input.addEventListener('input', () => { mostraErro(''); atualizaDica(); });
        input.addEventListener('blur', () => { const e = input.value.trim().toLowerCase(); if (e && !emailValido(e)) mostraErro(L.errors.email); atualizaDica(); });
        input.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); salvar(); } });
        // /quiz2/: o WhatsApp do cadastro aparece so com o campo aberto, para conferir.
        el.replaceChildren(h('label', { class: 'fx-acesso-rot', for: id }, X.accessLabel),
          h('div', { class: 'fx-acesso-linha' }, input, botao),
          erro, dica,
          lead.whatsapp && h('p', { class: 'fx-acesso-l fx-acesso-w' }, `${X.accessWhats} `, h('b', null, mascaraWhats(lead.whatsapp))));
        atualizaDica();
        input.focus();
      };
      const pendente = () => { const e = campo ? campo.value.trim().toLowerCase() : ''; return e && emailValido(e) ? e : null; };
      acessos.push({ desenha, pendente });
      desenha(false);
      return el;
    }
    const escolhaTopo = escolha();
    const escolhaFim = escolha();
    atualiza();

    const linhas = feitoPraVoce(m, precoOferta, porDia, min);
    // V4 (caneta.js), so quem usa caneta: titulo, beneficios, ancora, FAQ, codigo de indicacao, fontes e aviso.
    const precoV4 = V4 && TF.precoV4 ? TF.precoV4(a) : null;
    const faq = h('div', { class: 'fx-card fx-faq' }, ((precoV4 && precoV4.faq) || X.faq).map(([q, r], i) => {
      const resp = h('p', { class: 'fx-faq-r', id: `faq-${i}` }, r);
      const sinal = h('span', { 'aria-hidden': 'true' }, i === 0 ? '−' : '+');
      resp.hidden = i !== 0;
      const btn = h('button', { type: 'button', class: 'fx-faq-q', 'aria-expanded': i === 0 ? 'true' : 'false', 'aria-controls': `faq-${i}`,
        onclick: () => { const abre = resp.hidden; resp.hidden = !abre; sinal.textContent = abre ? '−' : '+'; btn.setAttribute('aria-expanded', abre ? 'true' : 'false'); } }, h('span', null, q), sinal);
      return h('div', { class: 'fx-faq-item' }, btn, resp);
    }));

    // /quiz2/ (preco limpo): a primeira tela, sem rolar, tem o titulo curto, a previsao numa linha, os planos,
    // o botao, a confianca e a prova social. Abaixo: os depoimentos, como funciona, o que voce recebe (7 itens), nunca mais e personalizado
    // num bloco so, a garantia, as perguntas e os planos de novo.
    const temPrevisao = (m.kind === 'lose' || m.kind === 'gain') && m.alvo && m.mes && m.dif >= 1;
    const previsaoLinha = temPrevisao
      ? h('p', { class: 'fx-prev-linha' }, icon(m.kind === 'gain' ? 'trending-up-outline' : 'trending-down-outline', 16, '#5B34D6'),
        V3() ? TF.V3.fim.previsao.replace('{kg}', m.alvo).replace('{mes}', m.mes) : X2.previsao.replace('{alvo}', m.alvo).replace('{mes}', m.mes)) : null;
    // v3 (01/12/2026): o plano dela em cima dos planos; embaixo do botao, por que desta vez e diferente, o mesmo caso de
    // antes e depois da prova social, os primeiros 7 dias e os depoimentos (Caio primeiro, Andre fora).
    const FV = V3() && TF.V3.fim;
    const porqueTxt = FV && FV.porque[a.mainDifficulty];
    const porque = porqueTxt && h('div', { class: 'fx-card fx-gap8' }, h('h2', { class: 'fx-h2b' }, FV.porqueTitulo),
      h('p', { class: 'fx-txt15' }, porqueTxt.replace('{voce}', m.nome ? `${m.nome}, você` : 'Você').replace('{comida}', a.foodBudget === 'economic' ? FV.comidaBarata : FV.comidaComum)));
    const caso = FV && TF.pessoaProva && TF.pessoaProva(a);
    const casoEl = caso && h('div', { class: 'fx-card fx-caso' }, h('p', { class: 'fx-txt15' }, h('b', null, FV.casoTitulo.replace('{nome}', String(caso.name).split(' ')[0]))),
      h('div', { class: `photos fx-caso-fotos${caso.julia ? ' fotos-altas' : ''}` }, h('img', { src: caso.antes, alt: 'antes', loading: 'lazy', decoding: 'async' }), h('i'), h('img', { src: caso.depois, alt: 'depois', loading: 'lazy', decoding: 'async' })),
      caption(FV.casoNota, 'fx-caso-nota'));
    const sete = FV && seteDiasV3(false);
    paint({
      body: [
        h('div', { class: 'fx-topo-preco' },
          h('h1', { class: `fx-h1 fx-h1-curto${precoV4 && precoV4.titulo ? ' k4-tit-preco' : ''}`, tabindex: '-1' }, precoV4 && precoV4.titulo ? precoV4.titulo : V3() ? comNome(TF.V3.tituloPreco[a.goal] || TF.V3.tituloPreco.improve_health, m.nome) : X2.titulo),
          previsaoLinha),
        escolhaTopo,
        precoV4 && precoV4.ancora, precoV4 && precoV4.ref,
        (precoV4 && precoV4.porque) || porque, casoEl, sete,
        // Prova social: 3 depoimentos da tela de avaliacoes (V2.preco.depoimentos), cada um no seu cartao.
        h('div', { class: 'fx-depos' }, h('h2', { class: 'fx-h2b' }, (X2.provaTitulo || '').replace('{n}', T.reviews.peopleLabel)),
          ((V3() && TF.depoimentosV3 ? TF.depoimentosV3(a) : X2.depoimentos) || []).map((nome) => T.reviewList.find((r) => r.name === nome)).filter(Boolean).map((r) => h('div', { class: 'fx-card' }, depoimento(r)))),
        h('div', { class: 'fx-card fx-gap12' }, h('h2', { class: 'fx-h2b' }, X2.passosTitulo),
          h('ol', { class: 'fx-passos' }, X2.passos.map(([t1, t2], i) => (V3() && i === 1 ? [t1, TF.V3.preco.codigo] : [t1, t2])).map(([t1, t2], i) => h('li', null, h('span', { class: 'fx-passo-n' }, String(i + 1)), h('div', null, h('b', null, t1), t2 && h('span', null, t2)))))),
        h('div', { class: 'fx-card fx-gap14' }, h('h2', { class: 'fx-h2b' }, X.get.title),
          [...(precoV4 && precoV4.recebe ? [precoV4.recebe] : []), ...X.get.items].slice(0, precoV4 && precoV4.recebe ? 8 : 7).map(([emo, t1, t2]) => h('div', { class: 'fx-item' }, h('span', { class: 'fx-item-emo', 'aria-hidden': 'true' }, emo), h('div', null, h('b', null, t1), h('span', null, t2))))),
        h('div', { class: 'fx-card fx-escuro fx-feito fx-gap14' },
          h('h2', { class: 'fx-h2b' }, X2.nuncaTitulo),
          X.never.items.map((t1, i) => (V3() && i === 0 && (a.equipment === 'home' || a.equipment === 'bodyweight') ? TF.V3.nuncaCasa : t1)).map((t1) => h('div', { class: 'fx-nunca fx-nunca-escuro' }, h('span', { 'aria-hidden': 'true' }, '✕'), t1)),
          linhas.length > 0 && h('h2', { class: 'fx-h2b fx-mt8' }, X2.feitoTitulo),
          linhas.map(([t1, t2]) => h('div', null, h('b', null, t1), h('span', null, t2)))),
        h('div', { class: 'fx-card fx-garantia' }, h('span', { class: 'fx-garantia-emo', 'aria-hidden': 'true' }, X.guarantee.emoji),
          h('div', null, h('b', null, X.guarantee.title), h('span', null, X.guarantee.txt))),
        faq,
        precoV4 && precoV4.fontes, precoV4 && precoV4.aviso,
        h('div', { class: 'fx-fim' }, escolhaFim),
        // V4, anuncio de caneta: o WhatsApp do fundador, discreto, no fim da pagina (com a medicao do toque).
        precoV4 && precoV4.fundador && h('p', { class: 'k4-fundador' }, h('a', { href: `https://wa.me/${(window.TF_FUNIL || {}).whatsapp || '5511949268402'}`, target: '_blank', rel: 'noopener',
          onclick: () => medir('web_quiz_founder_whatsapp_tap', { plan: planoWeb }) }, precoV4.fundador)),
      ],
      footer: [],
    });
    // Faixa da Black Friday (so com BLACK.ativa e dentro do prazo), fixa no topo: uma linha com o prazo (sem precos)
    // e o contador (dias, horas, minutos e segundos) ate 30/11 23:59. A zero, a tela volta ao preco normal sozinha.
    if (fimAnual) {
      const caixa = (rot) => { const n = h('b', null, '00'); return [n, h('span', { class: 'bf-cx' }, n, h('small', null, rot))]; };
      const [nd, cd] = caixa(BF.dias), [nh, ch] = caixa(BF.horas), [nm, cm] = caixa(BF.min), [ns, cs] = caixa(BF.seg);
      const dois = (x) => String(x).padStart(2, '0');
      const tique = () => {
        const resta = fimAnual - Date.now();
        if (resta <= 0) { if (current === 'price_reveal') { resetScreen(); repintaPreco = true; render('price_reveal'); } return; }
        const t = Math.floor(resta / 1000), d = Math.floor(t / 86400);
        nd.textContent = dois(d); nd.nextSibling.textContent = d === 1 ? BF.dia : BF.dias;
        nh.textContent = dois(Math.floor((t % 86400) / 3600)); nm.textContent = dois(Math.floor((t % 3600) / 60)); ns.textContent = dois(t % 60);
      };
      const faixa = h('div', { class: 'bf-faixa', role: 'timer' },
        h('b', { class: 'bf-tit' }, BF.faixa),
        h('div', { class: 'bf-cd' }, cd, ch, cm, cs));
      tique();
      const id = setInterval(tique, 1000);
      cleanups.push(() => clearInterval(id));
      topEl.before(faixa);
      cleanups.push(() => faixa.remove());
    }
  }

  // ─── So na web: cadastro (tela 48L) e ida para a Cakto ─────────────────────
  // E-mail valido: sem espacos, um @, parte antes do @ sem ponto no inicio ou no fim e sem dois pontos seguidos,
  // dominio com pelo menos um ponto e terminacao so de letras (.com, .com.br, .io). Qualquer dominio real passa.
  function emailValido(e) {
    if (!e || e.length > 254 || /\s/.test(e)) return false;
    const m = /^([^@]{1,64})@([^@]{1,253})$/.exec(e);
    if (!m) return false;
    const [, local, dom] = m;
    if (!/^[a-z0-9!#$%&'*+/=?^_`{|}~.-]+$/i.test(local) || local.startsWith('.') || local.endsWith('.') || local.includes('..')) return false;
    const partes = dom.split('.');
    if (partes.length < 2) return false;
    if (!partes.every((x) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(x))) return false;
    return /^[a-z]{2,24}$/i.test(partes[partes.length - 1]);
  }
  const DOMINIOS = ['gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com', 'yahoo.com.br', 'icloud.com', 'live.com', 'msn.com', 'me.com',
    'hotmail.com.br', 'outlook.com.br', 'uol.com.br', 'bol.com.br', 'terra.com.br', 'ig.com.br', 'globo.com', 'globomail.com'];
  // Erros que a distancia de letras nao pega bem (dominio de outro pais que nao existe para esses provedores).
  const DOMINIO_FIXO = { 'gmail.com.br': 'gmail.com', 'gmail.br': 'gmail.com', 'icloud.com.br': 'icloud.com', 'yahoo.br': 'yahoo.com.br' };
  // Terminacao errada em qualquer dominio: empresa.con → empresa.com. (.co fica: e terminacao real.)
  const FIM_ERRADO = { con: 'com', cmo: 'com', ocm: 'com', vom: 'com', xom: 'com', comm: 'com', coom: 'com', cpm: 'com', cim: 'com' };
  function distancia(x, y) {
    const d = Array.from({ length: x.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= y.length; j++) d[0][j] = j;
    for (let i = 1; i <= x.length; i++) for (let j = 1; j <= y.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && x[i - 1] === y[j - 2] && x[i - 2] === y[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[x.length][y.length];
  }
  // gmail.con → gmail.com, hotmial.com → hotmail.com. Sem sugestao quando o dominio ja e conhecido ou esta longe de todos.
  function sugestaoEmail(email) {
    const m = /^([^\s@]+)@([^\s@]+)$/.exec(email.trim().toLowerCase());
    if (!m) return null;
    let dom = m[2].replace(/^\.+|\.+$/g, '').replace(/\.{2,}/g, '.');
    if (DOMINIOS.includes(dom)) return dom === m[2] ? null : `${m[1]}@${dom}`;
    if (DOMINIO_FIXO[dom]) return `${m[1]}@${DOMINIO_FIXO[dom]}`;
    // Ate 2 letras de diferenca so em dominios longos; nos curtos (b.com, me.com) so 1, para nao sugerir errado.
    const limite = dom.length >= 8 ? 2 : 1;
    let melhor = null, menor = limite + 1;
    for (const d of DOMINIOS) { const n = distancia(dom, d); if (n < menor) { menor = n; melhor = d; } }
    if (!melhor && !dom.includes('.')) melhor = DOMINIOS.find((d) => d.split('.')[0] === dom) || null;
    if (!melhor) {
      // Terminacao errada num dominio qualquer (minhaempresa.con). Se o resto for um provedor conhecido com erro, ja sugere ele.
      const pts = dom.split('.'), fim = FIM_ERRADO[pts[pts.length - 1]];
      if (fim && pts.length > 1) { pts[pts.length - 1] = fim; const novo = pts.join('.'); melhor = sugestaoEmail(`${m[1]}@${novo}`)?.split('@')[1] || novo; }
    }
    return melhor ? `${m[1]}@${melhor}` : null;
  }
  const soDigitos = (v) => String(v || '').replace(/\D/g, '');
  // WhatsApp: celular do Brasil, so 11 digitos (DDD que existe + 9 + 8 digitos). Fixo de 10 digitos nao passa.
  // DDDs em uso (Anatel). 13/11/2026: um numero com DDD 52 (que nao existe) passou e o lead ficou sem contato.
  const DDDS = new Set([11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 24, 27, 28, 31, 32, 33, 34, 35, 37, 38, 41, 42, 43, 44, 45, 46,
    47, 48, 49, 51, 53, 54, 55, 61, 62, 63, 64, 65, 66, 67, 68, 69, 71, 73, 74, 75, 77, 79, 81, 82, 83, 84, 85, 86, 87, 88, 89,
    91, 92, 93, 94, 95, 96, 97, 98, 99]);
  // Qual erro mostrar (chave de T.leadForm.errors), ou null se o numero estiver certo. w: so digitos, sem o 55.
  function erroWhats(w) {
    if (w.length !== 11) return 'whatsapp';
    if (!DDDS.has(Number(w.slice(0, 2)))) return 'whatsappDdd';
    if (w[2] !== '9') return 'whatsappNove';
    return null;
  }
  function mascaraWhats(v) {
    const d = soDigitos(v).replace(/^55(?=\d{10,11}$)/, '').slice(0, 11);
    if (d.length <= 2) return d.length ? `(${d}` : '';
    if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  }

  // Lead ja enviado nesta pagina (ou recuperado pelo link ?retomar=). So na memoria.
  // { id, token, name, email, whatsapp }
  let lead = null;
  const utmDoQuiz = () => {
    const utm = {};
    for (const [k, val] of Object.entries(TF.utm || {})) if (/^utm_[a-z]+$/.test(k) || k === 'fbclid') utm[k] = String(val).slice(0, 500);
    return utm;
  };
  // Cookie _fbp da Meta (criado pelo pixel na pagina inicial ou na /plano/), so com o aceite de cookies
  // ('tribbo_consent' = 'accepted', a mesma chave do consent.js). Sem aceite, nao manda nada.
  const fbpComAceite = () => {
    try {
      if (localStorage.getItem('tribbo_consent') !== 'accepted') return null;
      const m = document.cookie.match(/(?:^|;\s*)_fbp=([^;]+)/);
      return m && /^fb\.\d\.\d+\.\d+$/.test(m[1]) ? m[1] : null;
    } catch (e) { return null; }
  };
  // "corrigir" da tela de preco. O e-mail da pagina (lead.email) e o que vai para a Cakto (email e confirmEmail), e a conta
  // e o codigo de login saem do e-mail digitado na Cakto (cakto-webhook). Com o callback assinado (o mesmo da Cakto e do
  // web-lead-checkout), corrige tambem o lead no banco pela web-lead-email (o lembrete passa a ir para o e-mail novo).
  // Respostas: 200 → troca; 400 invalid_email → mostra a message do servidor no campo e mantem o e-mail antigo;
  // sem callback, rede fora, 404, 429 ou 5xx → troca so na pagina e na Cakto, sem travar a pessoa.
  // Na tela fica o que a pessoa digitou (o servidor grava o Gmail sem os pontos, que e o mesmo endereco).
  // NUNCA chamar o web-lead de novo para corrigir: ele cria outro lead (2o Lead na Meta, lembrete no e-mail errado).
  // Devolve { erro } (texto para o campo) ou {}.
  async function trocaEmailDoLead(email) {
    if (!lead || !email || email === lead.email) return {};
    const F = window.TF_FUNIL;
    if (lead.id && lead.token && F.leadEmail) {
      try {
        const ctl = new AbortController();
        const limite = setTimeout(() => ctl.abort(), 8000);
        // text/plain: pedido simples, sem consulta previa de CORS (a funcao le o corpo como texto).
        const res = await fetch(F.leadEmail, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, credentials: 'omit', signal: ctl.signal,
          body: JSON.stringify({ callback: `${lead.id}.${lead.token}`, email }) });
        if (res.status === 400) {
          const d = await res.json().catch(() => ({}));
          clearTimeout(limite);
          if (d && d.error === 'invalid_email') return { erro: typeof d.message === 'string' && d.message ? d.message.slice(0, 200) : T.leadForm.errors.email };
        }
        clearTimeout(limite);
      } catch (e) { /* rede: segue so com a pagina e a Cakto */ }
    }
    lead.email = email;
    return {};
  }

  // Checkout da Cakto ja preenchido. callback = lead_id.assinatura (so letras, numeros, - e .; 69 caracteres).
  // Cupom (so do link curto, validado pelo servidor): vai so no Mensal, em &coupon=.
  function avisoDemo() {
    const velho = document.getElementById('tf-demo-aviso'); if (velho) velho.remove();
    const fecha = () => caixa.remove();
    const txt = h('p', null, 'Modo demonstração: aqui abriria o pagamento');
    const cartao = h('div', null, txt, primary('Ok', fecha));
    const caixa = h('div', { id: 'tf-demo-aviso', role: 'dialog', 'aria-modal': 'true', onclick: (e) => { if (e.target === caixa) fecha(); } }, cartao);
    caixa.style.cssText = 'position:fixed;inset:0;z-index:2147483646;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(0,0,0,.45);';
    cartao.style.cssText = 'max-width:320px;padding:20px;border-radius:18px;background:#fff;text-align:center;box-shadow:0 12px 40px rgba(0,0,0,.25);';
    txt.style.cssText = 'margin:0 0 14px;font-size:17px;line-height:23px;font-weight:700;color:#111;';
    document.body.append(caixa);
  }
  function irParaCakto() {
    const F = window.TF_FUNIL;
    if (!lead) { goTo('lead_form'); return; }
    // ?demo=1 (/js/funil.js): no lugar da Cakto, o aviso. Nada sai da pagina.
    if (window.TF_DEMO) { avisoDemo(); return; }
    const plano = F.cakto[planoWeb] ? planoWeb : 'anual';
    const cupom = plano === 'mensal' && lead.cupom ? lead.cupom.codigo : null;
    // Black Friday: o anual vai para a oferta propria da Cakto (sem cupom), com os mesmos parametros.
    // Anual novo: a oferta 4ygww7e (R$ 99,90, desde 04/12; de 01/12 a 04/12 era a 3apmxus, R$ 129,90).
    const destino = plano === 'anual' && fimOfertaAnual() ? BLACK.url : plano === 'anual' && anualNovo() ? ANUAL_NOVO.url : F.cakto[plano];
    medir('web_quiz_checkout_started', { plan: plano, offer: !!cupom });
    const callback = lead.id ? (lead.token ? `${lead.id}.${lead.token}` : lead.id) : null;
    // Registra a ida a Cakto no lead (web-lead-checkout), sem esperar a resposta. sendBeacon primeiro: o navegador
    // entrega o pedido mesmo depois de trocar de pagina (no Safari do iPhone, o fetch logo antes de sair pode se perder).
    // Sem sendBeacon ou se ele recusar: fetch com keepalive. Corpo em text/plain (sem consulta previa de CORS).
    // Falha aqui nunca trava a compra.
    if (lead.id && lead.token && F.leadCheckout) {
      const corpo = JSON.stringify({ callback, plan: plano, coupon: cupom });
      let foi = false;
      try { if (navigator.sendBeacon) foi = navigator.sendBeacon(F.leadCheckout, corpo); } catch (e) { foi = false; }
      if (!foi) {
        try {
          fetch(F.leadCheckout, { method: 'POST', keepalive: true, credentials: 'omit', headers: { 'Content-Type': 'text/plain' }, body: corpo }).catch(() => {});
        } catch (e) { /* segue para a Cakto */ }
      }
    }
    const q = new URLSearchParams({ name: lead.name, email: lead.email, confirmEmail: lead.email, phone: lead.whatsapp });
    // Sem lead gravado (servidor fora ou limite de IP), vai sem callback: o webhook cria a conta pelo e-mail.
    if (callback) q.set('callback', callback);
    for (const [k, val] of Object.entries(utmDoQuiz())) q.set(k, val);
    if (cupom) q.set('coupon', cupom);
    // V4: codigo de indicacao (?ref= ou o campo do preco) como cupom da Cakto, se nao houver o cupom do suporte (caneta.js).
    else if (V4 && TF.refCaktoV4) { const r = TF.refCaktoV4(a); if (r) q.set(r.param, r.codigo); }
    // Embaixador (07/12/2026): o codigo do affiliate do produto deste plano (mensal ou anual: codigos diferentes na Cakto).
    { const af = codigoAfiliado(plano); if (af) q.set('affiliate', af); }
    // Voltar da Cakto: se o navegador recarregar o quiz, ele abre direto na revelacao do preco (web-lead-resume).
    // So troca o endereco da pagina atual; nada fica guardado no navegador. Sem lead, fica como esta.
    // Link curto: volta pelo proprio token curto (e o cupom da URL, que o servidor confere de novo).
    const sig = lead.id && (lead.resumeSig || lead.token);
    if (lead.curto || sig) {
      try {
        const volta = new URLSearchParams(lead.curto ? { retomar: lead.curto } : { retomar: `${lead.id}.${sig}` });
        if (lead.curto && lead.cupomUrl) volta.set('cupom', lead.cupomUrl);
        for (const [k, val] of Object.entries(utmDoQuiz())) volta.set(k, val);
        // V4: quem veio do anuncio de caneta volta da Cakto no mesmo ramo (publico=caneta liga o V4 no retomar.js).
        if (V4 && TF.entradaCanetaV4 && TF.entradaCanetaV4()) volta.set('publico', 'caneta');
        history.replaceState(history.state, '', `${location.pathname}?${volta}`);
      } catch (e) { /* sem troca de endereco, segue normal */ }
    }
    location.href = `${destino}?${q}`;
  }

  // Tela 48L, so na web com TF.PAGAMENTO_ATIVO: logo depois do resultado do plano e antes do jogo do preco.
  // Nome, e-mail (com sugestao de dominio) e WhatsApp, os 2 aceites obrigatorios e a caixa opcional de ofertas.
  // Ao enviar: web-lead (Supabase, js/funil.js) com as respostas, o plano (o anual por padrao; a escolha final
  // vai para a Cakto), as UTMs, o fbclid e os aceites. Sem verificacao visivel: so o campo isca "tf_hp_campo",
  // escondido fora da tela. Se a pessoa voltar e nao mudar nada, segue sem mandar de novo.
  function LeadForm() {
    const L = T.leadForm, F = window.TF_FUNIL;
    modoFim(0);
    const st = { terms: !!a.termsAcceptedAt, health: !!a.healthDataConsentAt, ofertas: !!a.ofertasAceitasEm, enviando: false };
    const erroDe = {};
    const field = (id, label, attrs) => {
      const input = h('input', { class: 'input form', id, 'aria-describedby': `${id}-erro`, ...attrs });
      erroDe[id] = h('p', { class: 'field-erro', id: `${id}-erro`, 'aria-live': 'polite' });
      return { input, el: h('div', null, h('label', { class: 'field-label', for: id }, label), input, erroDe[id]) };
    };
    const nome = field('f-nome', L.name, { type: 'text', autocomplete: 'name', autocapitalize: 'words', enterkeyhint: 'next', maxlength: 120, value: lead ? lead.name : a.fullName });
    const email = field('f-email', L.email, { type: 'email', inputmode: 'email', autocomplete: 'email', autocapitalize: 'none', spellcheck: 'false', enterkeyhint: 'next', maxlength: 254, value: lead ? lead.email : '' });
    const whats = field('f-whats', L.whatsapp, { type: 'tel', inputmode: 'tel', autocomplete: 'tel-national', enterkeyhint: 'done', placeholder: L.whatsappPh, maxlength: 16, value: lead ? mascaraWhats(lead.whatsapp) : '' });
    const dica = h('div', { class: 'email-dica', 'aria-live': 'polite' });
    email.el.append(dica);
    const mostraErro = (f, msg) => { erroDe[f.input.id].textContent = msg || ''; f.input.setAttribute('aria-invalid', msg ? 'true' : 'false'); };

    // So recria o botao quando a sugestao muda: ao tocar nele o campo perde o foco, e recriar ali perderia o toque.
    let dicaAtual = null;
    function atualizaDica() {
      const s = sugestaoEmail(email.input.value);
      if (s === dicaAtual) return;
      dicaAtual = s;
      dica.replaceChildren(...(s ? [h('button', { type: 'button', class: 'dica-btn', onclick: () => { email.input.value = s; mostraErro(email, ''); atualizaDica(); } },
        `${L.suggest} `, h('b', null, s), '?')] : []));
    }
    // Sugestao ja mostrada no envio: no segundo toque segue com o e-mail como esta (nao bloqueia dominio real).
    let sugestaoVista = null;
    email.input.addEventListener('input', () => { mostraErro(email, ''); atualizaDica(); });
    email.input.addEventListener('blur', () => {
      const e = email.input.value.trim().toLowerCase();
      if (e && !emailValido(e)) mostraErro(email, L.errors.email);
      atualizaDica();
    });
    nome.input.addEventListener('input', () => mostraErro(nome, ''));
    whats.input.addEventListener('input', () => {
      const fim = whats.input.selectionStart === whats.input.value.length;
      whats.input.value = mascaraWhats(whats.input.value);
      if (fim) whats.input.setSelectionRange(whats.input.value.length, whats.input.value.length);
      mostraErro(whats, '');
    });
    // Ao sair do campo ja avisa (DDD que nao existe, sem o 9); campo vazio so no envio.
    whats.input.addEventListener('blur', () => {
      const w = soDigitos(whats.input.value).replace(/^55(?=\d{10,11}$)/, '');
      if (w) { const ew = erroWhats(w); if (ew) mostraErro(whats, L.errors[ew]); }
    });
    // Isca para robos: escondida por CSS fora da tela, fora do Tab e sem autocomplete. Gente nao preenche.
    const isca = h('div', { class: 'isca', 'aria-hidden': 'true' },
      h('label', { for: 'tf_hp_campo' }, 'Deixe em branco'),
      h('input', { type: 'text', id: 'tf_hp_campo', name: 'tf_hp_campo', tabindex: '-1', autocomplete: 'off', 'aria-hidden': 'true' }));
    const iscaInput = isca.querySelector('input');

    // /quiz2/ (control e v3, 30/11/2026): titulo, destaque, texto e botao do "salvar o plano no app" (T.leadForm.salvar).
    const S = L.salvar;
    whats.input.after(h('p', { class: 'field-dica' }, S.whatsDica));
    const btn = h('button', { type: 'button', class: 'btn', disabled: true, onclick: () => enviar().catch((err) => { // 01/12/2026: erro no envio nunca deixa o botao desligado
      medirErro('enviar', err); st.enviando = false; btn.textContent = S.button; refresh(); erroGeral.textContent = 'Não deu certo. Toque de novo.';
    }) }, S.button);
    const erroGeral = h('p', { class: 'error lead-erro', role: 'alert' });
    // O botao fica sempre ligado: em tela baixa os aceites ficam abaixo da dobra, e um botao apagado sem motivo visivel trava a pessoa.
    // Sem os dois aceites, o toque leva ate eles e mostra o aviso.
    const refresh = () => { btn.disabled = st.enviando; if (st.terms && st.health) erroAceites.textContent = ''; };
    const erroAceites = h('p', { class: 'field-erro', 'aria-live': 'polite' });
    const stop = (e) => e.stopPropagation();
    const check = (key, kids) => {
      const box = h('span', { class: 'cb-box' });
      const row = h('div', {
        class: 'cb lead-cb', role: 'checkbox', tabindex: '0',
        onclick: (e) => { if (e.target.tagName !== 'A') toggle(); },
        onkeydown: (e) => { if ((e.key === ' ' || e.key === 'Enter') && e.target.tagName !== 'A') { e.preventDefault(); toggle(); } },
      }, box, h('div', { class: 'cb-txt' }, kids));
      const draw = () => {
        row.setAttribute('aria-checked', st[key] ? 'true' : 'false');
        box.classList.toggle('on', st[key]);
        box.replaceChildren(...(st[key] ? [icon('checkmark', 14, C.onAccent)] : []));
      };
      function toggle() {
        if (st.enviando) return;
        st[key] = !st[key];
        const now = new Date().toISOString();
        if (key === 'terms') a.termsAcceptedAt = st.terms ? now : null;
        else if (key === 'health') a.healthDataConsentAt = st.health ? now : null;
        else a.ofertasAceitasEm = st.ofertas ? now : null;
        draw(); refresh();
      }
      draw();
      return row;
    };

    function valida() {
      let ok = true;
      const n = nome.input.value.trim().replace(/\s+/g, ' ');
      const e = email.input.value.trim().toLowerCase();
      const w = soDigitos(whats.input.value).replace(/^55(?=\d{10,11}$)/, '');
      if (n.length < 2) { mostraErro(nome, L.errors.name); ok = false; }
      const sug = sugestaoEmail(e);
      if (!emailValido(e)) { mostraErro(email, L.errors.email); atualizaDica(); ok = false; }
      else if (sug && sugestaoVista !== e) { sugestaoVista = e; mostraErro(email, L.errors.email); atualizaDica(); ok = false; }
      const ew = erroWhats(w);
      if (ew) { mostraErro(whats, L.errors[ew]); ok = false; }
      if (!ok) { const f = scrollEl.querySelector('[aria-invalid="true"]'); if (f) f.focus(); return null; }
      return { n, e, w };
    }

    async function enviar() {
      if (st.enviando) return;
      erroGeral.textContent = '';
      const v = valida();
      if (!v) return;
      if (!(st.terms && st.health)) {
        erroAceites.textContent = L.errors.consents;
        erroAceites.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'center' });
        return;
      }
      // Voltou do preco sem mudar nada: nao cria outro lead.
      if (lead && lead.name === v.n && lead.email === v.e && lead.whatsapp === v.w) { next({ fullName: v.n }); return; }
      st.enviando = true; refresh(); btn.textContent = L.sending;
      const falhou = (msg) => { st.enviando = false; btn.textContent = S.button; refresh(); erroGeral.textContent = msg; };

      // Respostas com as chaves do app; o palpite de preco (se ja houver) vai como priceExpectationValue.
      // Com os padroes das perguntas puladas (TF.comPadroes: cozinhar e quantas pessoas).
      // quizVersion: o web-lead ainda descarta chaves que nao conhece (_shared/webAnswers.ts); passa a gravar quando o app aceitar.
      // Quiz v3: quizVersion 'v3' e mainDifficulty (gravados quando o web-lead aceitar).
      const respostas = { ...TF.comPadroes(a), fullName: v.n, quizVersion: V4 ? 'v4' : V3() ? 'v3' : QUIZ_VERSION };
      // V4: caminho (entryPath) e codigo de indicacao (refCode) no lead; caneta so no lead, nunca no PostHog nem na Meta.
      if (V4 && TF.leadV4) Object.assign(respostas, TF.leadV4(a));
      if (LP) respostas.lp = LP; // teste A/B da entrada da caneta (web-lead: MEASURE_ENUMS lp)
      // 04/12/2026 (pedido do Roberto): ph_id, o distinct_id do PostHog desta pagina (js/medida.js, window.tribboMedidaId; o site
      // nao usa a posthog-js, entao nao ha posthog.get_distinct_id()). Liga o lead (e a venda) aos eventos do quiz. So medicao.
      if (typeof window.tribboMedidaId === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(window.tribboMedidaId)) respostas.ph_id = window.tribboMedidaId;
      // 07/12/2026: embaixador (apelido da lista) no lead. O web-lead descarta a chave ate o app aceitar answers.emb.
      { const ap = embAtual(); if (ap) respostas.emb = ap; }
      // Quiz v3: quem chega com utm_source nao ve "Como conheceu"; a resposta vem da utm (TF.origemPorUtm, v3.js).
      if (V3() && respostas.acquisitionSource == null && TF.utm && TF.utm.utm_source) respostas.acquisitionSource = TF.origemPorUtm(TF.utm.utm_source);
      if (a.priceGuess != null) respostas.priceExpectationValue = a.priceGuess;
      // metaShape (quiz v3): so nos eventos, nunca no lead.
      for (const k of ['priceGuess', 'termsAcceptedAt', 'healthDataConsentAt', 'educationalConsentAt', 'ofertasAceitasEm', 'metaShape']) delete respostas[k];
      if (respostas.mainDifficulty == null) delete respostas.mainDifficulty; // quiz atual: o lead sai igual ao de hoje
      const utm = utmDoQuiz();
      const corpo = {
        name: v.n, email: v.e, whatsapp: v.w, plan: planoWeb, answers: respostas, utm, fbclid: utm.fbclid || null, fbp: fbpComAceite(),
        consents: {
          terms_accepted_at: a.termsAcceptedAt, terms_version: F.termosVersao, health_data_consent_at: a.healthDataConsentAt,
          marketing_opt_in: st.ofertas, marketing_opt_in_at: st.ofertas ? a.ofertasAceitasEm : null,
        },
        // Isca: nome que o preenchimento automatico nao reconhece. O web-lead precisa conferir "tf_hp_campo".
        tf_hp_campo: iscaInput.value,
      };
      let res = null, dados = {};
      // Uma nova tentativa automatica se a rede falhar (comum no 4G).
      for (let tentativa = 0; tentativa < 2 && !res; tentativa++) {
        // 01/12/2026: limite de 12 s por tentativa (pedido pendurado no 4G deixava o botao em "Um instante..." sem fim).
        const ctl = typeof AbortController === 'function' ? new AbortController() : null;
        const limite = setTimeout(() => { if (ctl) ctl.abort(); }, 12000);
        try {
          res = await fetch(F.webLead, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo), credentials: 'omit', ...(ctl ? { signal: ctl.signal } : {}) });
          dados = await res.json().catch(() => ({}));
        } catch (err) { res = null; if (tentativa === 0) await new Promise((ok) => setTimeout(ok, 1200)); }
        finally { clearTimeout(limite); }
      }
      const erro = res && !res.ok ? (dados && dados.error) : null;
      if (erro === 'invalid_email') { falhou(''); mostraErro(email, L.errors.email); email.input.focus(); return; }
      if (erro === 'invalid_whatsapp') { falhou(''); mostraErro(whats, L.errors.whatsapp); whats.input.focus(); return; }
      if (res && res.ok && dados.lead_id) {
        const rt = typeof dados.resume_token === 'string' ? dados.resume_token.split('.').pop() : null;
        lead = { id: dados.lead_id, token: dados.handoff_token || null, resumeSig: rt && /^[0-9a-f]{16,64}$/i.test(rt) ? rt.toLowerCase() : null, name: v.n, email: v.e, whatsapp: v.w };
        medir('web_quiz_lead_sent');
        apagaProgresso();
      } else {
        // Servidor fora, limite de IP (muita gente divide o mesmo IP na rede da operadora) ou rede: a pessoa nao fica presa.
        // Segue para o preco e para a Cakto sem o lead; a conta e criada pelo e-mail da compra.
        lead = { id: null, token: null, name: v.n, email: v.e, whatsapp: v.w };
        medir('web_quiz_lead_fallback');
        apagaProgresso();
      }
      st.enviando = false;
      // /quiz2/: o nome do contato vale dali em diante (o "Tudo pronto, [nome]!" vem depois do contato).
      update({ fullName: v.n, displayName: firstNameFrom(v.n) });
      // /quiz2/: "Prazer, [nome]!" por 2 s com o mascote aplaudindo (com ou sem lead gravado); depois o resumo completo.
      const primeiro = v.n.split(' ')[0];
      paint({ fill: true, body: [h('div', { class: 'center lead-ok' },
        imgMascote('comemora-pequena', 'prazer', true),
        h('h1', { class: 'ready', tabindex: '-1' }, L.saved.replace('{nome}', primeiro)))], footer: [] });
      const t = scrollEl.querySelector('h1'); if (t) t.focus({ preventScroll: true });
      avancaEm(2000);
    }

    const [t1, t2, t3, t4] = L.terms;
    refresh();
    paint({
      body: [
        header(a.displayName ? S.title.replace('{nome}', a.displayName) : S.titleSemNome),
        h('p', { class: 'lead-destaque' }, S.destaque),
        h('p', { class: 'lead-intro' }, S.intro),
        h('div', { class: 'card lead-card form-fields' }, nome.el, email.el, whats.el, isca),
        h('div', { class: 'card lead-checks' },
          check('terms', [`${t1} `, h('a', { href: T.links.terms, target: '_blank', rel: 'noopener noreferrer', onclick: stop }, t2), ` ${t3} `, h('a', { href: T.links.privacy, target: '_blank', rel: 'noopener noreferrer', onclick: stop }, t4), '.']),
          check('health', L.health)),
        erroAceites,
        // Ofertas (opcional): sempre comeca desmarcada e fica num cartao separado dos dois aceites obrigatorios.
        h('div', { class: 'card lead-checks lead-ofertas' }, check('ofertas', L.marketing)),
        h('p', { class: 'lead-aviso gap8' }, L.wellbeing),
        caption(L.privacy, 'gap8'),
      ],
      footer: [erroGeral, btn],
    });
  }

  // Link de volta: /quiz/?retomar=<lead_id>.<assinatura> abre direto na revelacao do preco com as respostas
  // daquele lead (funcao web-lead-resume do Supabase). Link invalido, vencido ou sem resposta: quiz do comeco.
  // Contrato: POST { lead_id, token } → 200 { name, email, whatsapp, plan, answers, handoff_token? } | 404/410.
  // Link curto do suporte: ?retomar=<token de 12 letras, sem ponto>[&cupom=<codigo>] → POST { token, cupom? };
  // a resposta traz tambem lead_id, coupon, coupon_price e coupon_until. O cupom da tela vem SO da resposta.
  async function retomar() {
    const F = window.TF_FUNIL;
    const bruto = (URL_PARAMS.get('retomar') || '').trim();
    const curto = !bruto.includes('.') && /^[A-Za-z0-9_-]{12}$/.test(bruto) ? bruto : null;
    const m = curto ? null : /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.([0-9a-f]{16,64})$/i.exec(bruto);
    if ((!m && !curto) || !TF.PAGAMENTO_ATIVO || !F) return false;
    const cupomUrl = curto && F.cupomAtivo ? (URL_PARAMS.get('cupom') || '').trim().slice(0, 40) || null : null;
    const pedido = curto ? { token: curto, ...(cupomUrl ? { cupom: cupomUrl } : {}) } : { lead_id: m[1].toLowerCase(), token: m[2].toLowerCase() };
    try {
      // O retomar.js (no topo da pagina) ja fez este mesmo pedido enquanto o quiz baixava: usa a resposta dele.
      const cedo = window.TF_RETOMADA && window.TF_RETOMADA.bruto === bruto ? window.TF_RETOMADA.resposta : null;
      let res;
      if (cedo) res = await cedo;
      else {
        const ctl = new AbortController();
        const limite = setTimeout(() => ctl.abort(), 8000);
        res = await fetch(F.leadResume, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(pedido), credentials: 'omit', signal: ctl.signal });
        clearTimeout(limite);
      }
      if (!res || !res.ok) return false;
      // 01/12/2026: corpo da resposta com limite de 8 s (pendurado, vale como link invalido: quiz do comeco).
      let limiteJson = 0;
      const d = await Promise.race([res.json(), new Promise((_, f) => { limiteJson = setTimeout(() => f(new Error('json')), 8000); })])
        .finally(() => clearTimeout(limiteJson));
      if (!d || !d.answers || typeof d.answers !== 'object' || !d.email) return false;
      const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (curto && !(typeof d.lead_id === 'string' && UUID.test(d.lead_id))) return false;
      const base = TF.emptyAnswers();
      for (const k of Object.keys(base)) if (d.answers[k] !== undefined && d.answers[k] !== null) base[k] = d.answers[k];
      if (d.answers.priceExpectationValue != null) base.priceGuess = d.answers.priceExpectationValue;
      a = base;
      // V4: o ramo da caneta de quem volta pelo link do e-mail vem do lead (entryPath), lido pelo caneta.js.
      TF.RESPOSTAS_RETOMADA = d.answers;
      if (d.plan === 'mensal' || d.plan === 'anual') planoWeb = d.plan; // trimestral (fora desde 04/12): fica o anual
      // A assinatura do link do e-mail (resume) nao vale na /obrigado/: usa o handoff_token se o servidor mandar;
      // sem ele, o callback leva so o lead_id (a /obrigado/ entao avisa que o codigo chega por e-mail).
      lead = { id: curto ? d.lead_id.toLowerCase() : m[1].toLowerCase(), resumeSig: curto ? null : m[2].toLowerCase(),
        token: typeof d.handoff_token === 'string' && /^[0-9a-f]{16,64}$/i.test(d.handoff_token) ? d.handoff_token.toLowerCase() : null,
        name: d.name || a.fullName || '', email: d.email, whatsapp: soDigitos(d.whatsapp || ''), curto, cupomUrl,
        emb: embDaLista(d.answers && d.answers.emb) }; // embaixador do lead (outro aparelho), se o web-lead gravou
      // Cupom aceito pelo servidor: abre no Mensal. Sem cupom na resposta (mesmo com cupom na URL): preco normal, sem aviso.
      // Com cupomAtivo desligado (js/funil.js), o cupom e ignorado.
      if (F.cupomAtivo && curto && typeof d.coupon === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(d.coupon)) {
        lead.cupom = { codigo: d.coupon, preco: typeof d.coupon_price === 'string' ? d.coupon_price.slice(0, 20) : null, ate: typeof d.coupon_until === 'string' ? d.coupon_until : null };
        planoWeb = 'mensal';
      }
      if ((d.answers.quizVersion === 'v3' || d.answers.quizVersion === 'v4') && VARIANTE !== 'v3') VARIANTE = 'v3';
      medir('web_quiz_resumed');
      return true;
    } catch (e) { return false; }
  }

  // ─── So na web, enquanto TF.PAGAMENTO_ATIVO e falso: baixar o app ───────────
  // Os dois botoes aparecem; o da loja do aparelho da pessoa vem primeiro e em destaque.
  function Download() {
    const D = T.download;
    const ua = navigator.userAgent;
    const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    const android = /Android/.test(ua);
    const store = (kind) => {
      const apple = kind === 'apple';
      const mine = apple ? ios : android;
      return h('a', { class: `store-card${mine ? ' mine' : ''}`, href: apple ? D.appStore : D.googlePlay, target: '_blank', rel: 'noopener',
        onclick: () => medir('web_quiz_store_clicked', { store: apple ? 'app_store' : 'google_play' }) },
        mine && h('span', { class: 'tag' }, D.yourPhone),
        h('img', { src: apple ? '/plano/assets/app-store.svg' : '/plano/assets/google-play.webp', alt: apple ? D.appStoreAlt : D.googlePlayAlt, height: 52 }));
    };
    const order = android ? ['google', 'apple'] : ['apple', 'google'];
    paint({
      body: [
        h('div', { class: 'download-top fade-up' }, h('img', { class: 'download-icon', src: '/plano/assets/icones/icone-192.png', alt: '', width: 88, height: 88 })),
        header(D.title, D.subtitle),
        h('div', { class: 'stores' }, order.map(store)),
      ],
      footer: [h('a', { class: 'link-plain', href: SITE, onclick: leaveQuiz }, T.leadForm.backToSite)],
    });
  }

  // ─── Telas novas do /quiz2/: apresentacao do mascote e pausas curtas ───────
  // Apresentacao (depois da 1a pergunta): 3 falas letra a letra (30 ms). Tocar no balao mostra tudo de uma vez.
  // Depois da ultima letra, a pessoa tem 5 s para ler: o botao "Continuar" enche da esquerda para a direita (lima mais
  // escuro sobre o lima) e, cheio, avanca sozinho; tocar nele avanca na hora. Com "reduzir movimento": texto todo de uma
  // vez, sem avancar sozinho, so o botao.
  const LEITURA_MS = 5000;
  function TribuOi() {
    const falas = TF.V2.oi;
    const box = h('div', { class: 'oi-falas', 'aria-hidden': 'true' });
    let foi = false, pronto = false, atual = null;
    const segue = () => { if (foi) return; foi = true; next(); };
    const fill = h('span', { class: 'btn-enche-fill', 'aria-hidden': 'true' });
    const btn = h('button', { type: 'button', class: 'btn btn-enche', onclick: segue }, fill, h('span', { class: 'btn-enche-txt' }, TF.V2.continuar));
    // Comeca a contar os 5 s (so uma vez): o botao enche e, cheio, avanca.
    const contar = () => {
      if (REDUCED) return;
      requestAnimationFrame(() => { fill.style.transition = `width ${LEITURA_MS}ms linear`; fill.style.width = '100%'; });
      later(segue, LEITURA_MS + 60);
    };
    // As 3 falas ja ocupam o lugar delas (invisiveis): o balao nao cresce e a tela nao pula enquanto aparecem.
    const alvos = falas.map((f) => { const txt = h('span', { class: 'balao-txt' }); box.append(h('p', { class: 'oi-linha' }, h('span', { class: 'balao-fantasma' }, f), txt)); return txt; });
    // Tudo escrito (no fim das letras ou no toque no balao): mostra as 3 falas inteiras e comeca a contar.
    const completa = () => {
      if (pronto) return;
      pronto = true;
      if (atual) atual();
      alvos.forEach((el, k) => { el.textContent = falas[k]; });
      contar();
    };
    paint({
      fill: true,
      body: [h('div', { class: 'oi' },
        imgMascote('fala', 'oi-img', true),
        h('div', { class: 'balao balao-oi', onclick: completa }, h('h1', { class: 'q-title balao-h1', tabindex: '-1', 'aria-label': falas.join(' ') }, box)))],
      footer: [btn],
    });
    if (REDUCED) { completa(); return; }
    let i = 0;
    const proxima = () => {
      if (pronto) return;
      if (i >= falas.length) { completa(); return; }
      const k = i++;
      // Na ultima letra da ultima fala, ja comeca a contar; entre as falas, uma pausa curta.
      atual = digita(alvos[k], falas[k], () => { if (pronto) return; if (i >= falas.length) completa(); else later(proxima, 250); });
    };
    proxima();
  }
  // Pausa curta: o mascote fala uma frase e o botao "Continuar".
  function pausa(texto, pose, fonte, sub) { telaMascote(texto, pose || 'fala', fonte, sub); }
  const comNomeV3 = (txt) => (a.displayName ? txt.replace('{nome}', a.displayName) : txt.replace(', {nome}', '').replace(' {nome}', ''));
  const PausaMedidas = () => pausa(V3() ? comNomeV3(TF.V3.pausaMedidas) : TF.V2.pausaMedidas);
  const PausaNivel = () => pausa(V3() ? (a.fitnessLevel === 'beginner' ? TF.V3.pausaNivel.beginner : TF.V3.pausaNivel.outros)
    : TF.V2.pausaNivel[a.fitnessLevel] || TF.V2.pausaNivel.beginner, 'carregando');
  const PausaExercicios = () => pausa(TF.V2.pausaExercicios, 'comemora-pequena');
  // Alimentos que nao come: so os da lista (o cardapio tira esses; o "Outro" digitado nao entra na frase).
  function textoPausaAlimentos() {
    const P = TF.V2.pausaAlimentos;
    const itens = a.foodDislikes.filter((c) => c !== 'none' && c !== 'other').map((c) => TF.optionLabel(TF.FOOD_DISLIKE_OPTIONS, c).toLowerCase());
    return itens.length ? P.com.replace('{itens}', joinPt(itens)) : a.foodDislikes.includes('other') ? P.soOutro : P.nenhum;
  }
  function PausaAlimentos() { pausa(textoPausaAlimentos(), 'comemora-pequena'); }

  // Capa do v3 (tela 1): titulo, subtitulo, 3 itens com check, Mulher e Homem com foto, "Prefiro nao informar" e o selo.
  // Um toque grava gender (os mesmos valores de hoje, que o calculo usa) e avanca. Mesmo desenho do #pre-capa do index.html;
  // as fotos so entram aqui, quando o app.js desenha a capa.
  const checkVerde = () => svg('svg', { class: 'capa-check', width: 16, height: 16, viewBox: '0 0 16 16', 'aria-hidden': 'true', style: 'flex:none' },
    svg('circle', { cx: 8, cy: 8, r: 8, fill: '#2FA36B' }), svg('path', { d: 'M4.5 8.2l2.2 2.2 4.8-4.8', fill: 'none', stroke: '#FFFFFF', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  function Capa() {
    const K = TF.TELA1B.capa;
    // Trocou o sexo voltando: a meta de shape de antes (fotos do outro sexo) deixa de valer e e perguntada de novo.
    const escolhe = (v) => { if (a.gender !== v) a.metaShape = null; a.gender = v; draw(); if (v === K.prefiro.value) avancaEm(1500); else autoNext(); };
    const draw = () => paint({
      body: [h('div', { class: 'capa' },
        h('h1', { class: 'q-title capa-tit', tabindex: '-1' }, K.title),
        h('p', { class: 'capa-sub' }, K.subtitle),
        h('ul', { class: 'capa-itens' }, K.itens.map((t, i) => h('li', null, checkVerde(), h('span', null, t, h('sup', { class: 'capa-n' }, String(i + 1)))))),
        h('div', { class: 'capa-cartoes', role: 'radiogroup' }, K.opcoes.map((o) => h('button', {
          type: 'button', class: `capa-card${a.gender === o.value ? ' sel' : ''}`, role: 'radio', 'aria-checked': a.gender === o.value ? 'true' : 'false', onclick: () => escolhe(o.value),
        }, h('span', { class: 'capa-foto', style: { backgroundImage: `url(${o.foto})` } }), h('b', null, o.label)))),
        h('button', { type: 'button', class: 'capa-prefiro', onclick: () => escolhe(K.prefiro.value) }, K.prefiro.label),
        a.gender === K.prefiro.value && h('p', { class: 'capa-nota', 'aria-live': 'polite' }, T.gender.note),
        h('div', { class: 'capa-selo' }, seloNota(TF.TELA1B.selo)))],
      // Fontes das notas 1 a 3 no rodape da pagina (igual ao #pre-capa-fonte do index.html).
      footer: [h('p', { class: 'capa-fonte' }, K.fonte)],
    });
    draw();
  }

  const VIEWS = {
    tribu_oi: TribuOi, pausa_medidas: PausaMedidas, pausa_nivel: PausaNivel, pausa_exercicios: PausaExercicios, pausa_alimentos: PausaAlimentos,
    welcome: Welcome, name: Name, consents: Consents, goal: Goal, tried_before: TriedBefore, motivation: Motivation, gender: Gender, birth_date: BirthDate,
    height: Height, weight: Weight, target_weight: TargetWeight, pace: Pace, yo_yo: YoYo, projection: Projection, score: Score, reviews: Reviews, acquisition: Acquisition,
    before_after: BeforeAfter, activity: Activity, sleep: Sleep, level: Level, experience: Experience, equipment: Equipment, bodyweight: Bodyweight, days: Days, duration: Duration,
    did_you_know_training: DidYouKnowTraining, cardio: Cardio, pain: Pain, health: Health, focus: Focus, plan_setup: PlanSetup, training_summary: TrainingSummary,
    meals: MealCount, diet: DietType, allergies: Allergies, dislikes: Dislikes, meal_places: MealLocations, cooking: CookingTime, did_you_know_food: DidYouKnowMuscle, kitchen: Kitchen,
    household: Household, budget: Budget, nutritionist: Nutritionist, supplements: Supplements, energy: Energy, energy_reveal: EnergyReveal, food_summary: FoodSummary,
    how_it_works: HowItWorks, obstacle: Obstacle, notifications: Notifications, commitment: Commitment, building: Building, plan_summary: PlanSummary,
    value: Value, price_reveal: PriceReveal, lead_form: LeadForm, download: Download,
    capa: Capa,
    // As telas do v3 entram aqui quando o v3.js chega (carregaV3).
  };
  const ui = {
    a: () => a, h, svg, icon, paint, header, opts, optionCard, autoNext, primary, pausa, caption, legend, yoYoChart, seloNota, stars,
    beforeAfterPerson, metaFim, later, next, update, limpa: (f) => cleanups.push(f), REDUCED, C, T, singleChoice, lineChart,
    emojiBubble, modoFim, nomeObjetivo, TELA1, firstNameFrom, confetti, medirErro, avancaEm,
    ruler, reactionCard, URL_PARAMS, imgMascote, // V4 (caneta.js)
  };

  // Com ?retomar= valido, abre direto na revelacao do preco; senao, o quiz do comeco.
  // A tela de carregamento (retomar.js) sai no mesmo quadro em que o preco ou a tela inicial aparece.
  const fimCarregando = () => { document.documentElement.classList.remove('retomando'); const c = document.getElementById('carregando'); if (c) c.remove(); };
  // Quiz v3: com retomar ou progresso guardado do v3, o v3.js chega antes da tela.
  const comV3 = (fn) => (VARIANTE === 'v3' && !V3() ? carregaV3().then(() => aplicaVariante('v3'), () => aplicaVariante('control')).then(fn) : fn());
  if (URL_PARAMS.has('retomar') && TF.PAGAMENTO_ATIVO) {
    const pre = document.getElementById('pre-btn'); if (pre) pre.disabled = true;
    retomar().then((ok) => comV3(() => { fimCarregando(); show(ok ? 'price_reveal' : 'welcome', false); }));
  } else {
    const temProgresso = (() => { try { return !!sessionStorage.getItem(CHAVE_PROGRESSO); } catch (e) { return false; } })();
    // V4, anuncio de caneta: a 1a tela vem do caneta.js, entao ele chega antes (com o "Carregando" na tela).
    if ((temProgresso && VARIANTE === 'v3') || V4_CANETA) comV3(comeca); else { iniciaVariante(); comeca(); }
  }
  function comeca() {
    fimCarregando();
    const salvo = progressoGuardado();
    if (!salvo) show(PRIMEIRA, false);
    else {
      // Respostas guardadas por cima das vazias (so as chaves conhecidas). O nome nao foi guardado: se a tela ja passou
      // da do nome, ela aparece antes e devolve a pessoa para a tela guardada.
      const base = TF.emptyAnswers();
      for (const k of Object.keys(base)) if (!SEM_CONTATO.includes(k) && salvo.a[k] !== undefined) base[k] = salvo.a[k];
      a = base;
      if (V3()) { TF.STEPS = passosV(); ajustaBlocos(); }
      const passo = TF.stepById(salvo.tela);
      const tela = TF.applies(passo, a) ? salvo.tela : (TF.nextStep(salvo.tela, a) || { id: PRIMEIRA }).id;
      comecou = true;
      medir('web_quiz_restored', telaInfo(tela));
      // A barra fica no bloco da tela guardada, tambem na tela do nome que aparece antes.
      pintaBarra(tela, false);
      if (indice('name') >= 0 && indice(tela) > indice('name')) { nomeAposRecarregar = true; goTo('name', { returnTo: tela }); nomeAposRecarregar = false; }
      else show(tela, false);
    }
  }
})();
