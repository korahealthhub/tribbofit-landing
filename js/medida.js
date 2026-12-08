/*
 * Medição de uso no PostHog (mesmo projeto do app: região US, projeto 523653).
 * Usada na /plano/, na /plano/comunidade/, no /quiz/ e em /tutoriais/.
 *
 * Sem a biblioteca posthog-js: os eventos vão direto para a API pública de captura,
 * com o mesmo efeito da configuração
 *   persistence 'memory', autocapture desligado, sem gravação de sessão,
 *   person_profiles 'identified_only' e capture_pageview false.
 * Ou seja:
 *   - sem cookie, sem localStorage e sem sessionStorage: o identificador anônimo
 *     vive só na memória da página e some ao fechar ou trocar de página;
 *   - nenhum clique ou texto é capturado sozinho: só os eventos chamados no código;
 *   - $process_person_profile: false, sem perfil de pessoa;
 *   - a URL vai sem os parâmetros (só origem e caminho); os utm_* vão como propriedades.
 * Não depende da faixa de cookies.
 *
 * NUNCA mandar por aqui respostas do quiz (objetivo, peso, altura, idade, saúde,
 * treino), nome, e-mail ou WhatsApp. O filtro abaixo só deixa passar as
 * propriedades listadas em PERMITIDAS. Única exceção (29/11/2026): maior_dificuldade,
 * a resposta "o que é mais difícil" do quiz v3, que não é dado de saúde (ver PERMITIDAS).
 *
 * Uso: window.tribboMedida('web_plano_viewed', { page: 'plano' })
 */
(function () {
  'use strict';
  var KEY = 'phc_kUMmnj2VXm86CNuUUAx56gY74qkYoczupVb4frwhdryV';
  var URL_CAPTURA = 'https://us.i.posthog.com/i/v0/e/';
  // Exceção aprovada por Roberto Rosa em 29/11/2026 (teste do quiz v3, flag quiz_v3 no PostHog): quiz_variant
  // ('control' ou 'v3', do sorteio no aparelho) e maior_dificuldade (a resposta da tela "Hoje, o que é mais
  // difícil pra você?": training, food, both ou consistency). Não é dado de saúde; nenhuma outra resposta passa.
  // tela1: nao e mais enviada (a tela 1 nova faz parte do v3); meta_shape: a meta de shape do v3 (ex.: mulher_definida).
  // As duas tambem de 29/11/2026 e sem dado de saude.
  // 01/12/2026: erro, erro_msg, aparelho e navegador, so no web_quiz_step_error do /quiz2/ (tipo do erro, mensagem tecnica
  // sem dado pessoal, e o aparelho e o navegador de forma grosseira: ios/android/outro e instagram/facebook/safari/chrome/outro).
  // 01/12/2026 (aprovado por Roberto Rosa): ramo, so no quiz V4 do /quiz2/ (?quiz_v4=1): sem_caneta, caneta_quiz ou
  // caneta_anuncio. Nada mais da caneta (momento, remedio, dose, frequencia, pesos) passa por aqui: fica so no lead.
  // 04/12/2026 (pedido do Roberto Rosa): lp, lado do teste A/B da entrada da caneta (caneta/ir.js): direto ou pagina.
  // 04/12/2026 (pedido do Roberto Rosa), so no quiz_variant_assigned do /quiz2/: origem_braco (novo, guardado ou forcado),
  // flag_off_guardada e flag_off_valeu (true/false). Nada de resposta do quiz.
  // 07/12/2026: ab_status, so no caneta_lp_assigned (caneta/ir.js): 'encerrado' (teste da entrada encerrado, 100% direto) ou 'ativo'.
  var PERMITIDAS = ['page', 'button', 'step_number', 'step_name', 'guess', 'store', 'plan', 'offer', 'entrada', 'quiz_version', 'price_game', 'video', 'quiz_variant', 'maior_dificuldade', 'tela1', 'meta_shape', 'erro', 'erro_msg', 'aparelho', 'navegador', 'ramo', 'lp', 'origem_braco', 'flag_off_guardada', 'flag_off_valeu', 'ab_status']; // video: numero do video em /tutoriais/; plan: mensal, trimestral ou anual; offer: oferta do link curto (sim ou nao); entrada: 'objetivo' (anuncio direto na 1a pergunta); quiz_version: versao do quiz ('v1')

  function novoId() {
    try { if (crypto.randomUUID) return crypto.randomUUID(); } catch (e) {}
    return 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
  }
  // No /quiz2/, o quiz2/retomar.js ja cria o identificador no <head> (para o pedido da flag quiz_v3): usa o mesmo.
  var distinctId = typeof window.tribboMedidaId === 'string' && window.tribboMedidaId ? window.tribboMedidaId : novoId();
  // O mesmo identificador da página vai no pedido da flag do quiz (/quiz2/, quiz_v3): o sorteio e os eventos batem.
  window.tribboMedidaId = distinctId;
  window.tribboMedidaChave = KEY; // chave pública do projeto (a mesma da captura), para o pedido da flag

  var utm = {};
  try {
    new URLSearchParams(location.search).forEach(function (v, k) {
      if (/^utm_[a-z]+$/.test(k)) utm[k] = String(v).slice(0, 200);
    });
  } catch (e) {}

  window.tribboMedida = function (evento, extra) {
    try {
      var props = {
        distinct_id: distinctId,
        $process_person_profile: false,
        $lib: 'tribbo-web',
        $current_url: location.origin + location.pathname,
        $host: location.host,
        $pathname: location.pathname,
        $screen_width: window.screen ? screen.width : undefined
      };
      for (var k in utm) props[k] = utm[k];
      if (extra) PERMITIDAS.forEach(function (p) { if (extra[p] != null) props[p] = extra[p]; });
      var corpo = JSON.stringify({ api_key: KEY, event: evento, distinct_id: distinctId, properties: props, timestamp: new Date().toISOString() });
      // text/plain evita a checagem prévia (CORS); keepalive deixa o envio terminar mesmo se a página trocar.
      fetch(URL_CAPTURA, { method: 'POST', body: corpo, headers: { 'Content-Type': 'text/plain' }, keepalive: true, credentials: 'omit', mode: 'cors' })
        .catch(function () {});
    } catch (e) {}
  };
})();
