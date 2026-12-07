/*
 * Configuração ÚNICA do funil web (quiz → Cakto → /obrigado/).
 * Para ir para o PROD, troque só AMBIENTE (e confira a URL do PROD abaixo)
 * e acrescente a URL do Supabase do PROD no connect-src da CSP de
 * /quiz/index.html e /obrigado/index.html.
 *
 * O pagamento só aparece no quiz com TF.PAGAMENTO_ATIVO = true (quiz/preco.js).
 */
(function () {
  'use strict';
  // Link com dois "?" (07/12/2026, embaixadores da Cakto): um link como ?publico=caneta?affiliate=X faria o quiz ler o publico
  // como "caneta?affiliate=X" (quiz normal no lugar do da caneta, e o codigo perdido). Este e o 1o script das paginas: troca
  // cada "?" seguinte por "&" (so antes de um nome=) no endereco, antes de qualquer outro script ler a query.
  try {
    var qs = location.search;
    if (qs.indexOf('?', 1) > 0) {
      var arrumada = qs.slice(1).replace(/\?(?=[A-Za-z_][A-Za-z0-9_]*=)/g, '&');
      if (arrumada !== qs.slice(1)) history.replaceState(history.state, '', location.pathname + '?' + arrumada + location.hash);
    }
  } catch (e) { /* segue com o endereco como veio */ }
  // Demonstracao (?demo=1, 02/12/2026, para mostrar o quiz sem sujar dado nenhum): este e o 1o script da /plano/ e do /quiz2/.
  // Responde no lugar do PostHog e do Supabase (nenhum evento, nenhum lead e, sem lead, nada vai para a API de conversoes da
  // Meta), o /consent.js nao carrega o pixel, o quiz troca a ida a Cakto por um aviso, e uma faixa "Demonstracao" fica no topo.
  // O ?demo=1 segue na URL do quiz (a /plano/ leva a query inteira), entao recarregar continua na demonstracao.
  var DEMO = /[?&]demo=1(&|$)/.test(location.search);
  window.TF_DEMO = DEMO;
  if (DEMO) {
    var bloqueia = /posthog\.com|supabase\.co|facebook\.(com|net)|cakto\.com\.br/;
    var ok = function (b) { return Promise.resolve(new Response(JSON.stringify(b), { status: 200, headers: { 'Content-Type': 'application/json' } })); };
    var f0 = window.fetch && window.fetch.bind(window);
    if (f0) window.fetch = function (u, o) {
      var s = String((u && u.url) || u);
      if (!bloqueia.test(s)) return f0(u, o);
      if (/web-lead$/.test(s)) return ok({ lead_id: '00000000-0000-4000-8000-00000000de00', handoff_token: 'demo', resume_token: 'demo.0000000000000000' });
      return ok({});
    };
    if (navigator.sendBeacon) { var b0 = navigator.sendBeacon.bind(navigator); navigator.sendBeacon = function (u, d) { return bloqueia.test(String(u)) ? true : b0(u, d); }; }
    var x0 = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (m, u) { if (bloqueia.test(String(u))) { arguments[1] = 'data:application/json,{}'; } return x0.apply(this, arguments); };
    var faixa = function () {
      // Na /plano/ a pagina troca pelo quiz antes de ter body (location.replace): sem body, nao poe a faixa (o quiz poe).
      if (!document.body || document.getElementById('tf-demo')) return;
      var d = document.createElement('div');
      d.id = 'tf-demo'; d.textContent = 'Demonstração'; d.setAttribute('role', 'status');
      d.style.cssText = 'position:fixed;top:0;left:50%;transform:translateX(-50%);z-index:2147483647;padding:2px 12px;border-radius:0 0 10px 10px;background:#111;color:#D7F205;font:700 11px/16px system-ui,-apple-system,sans-serif;letter-spacing:.4px;pointer-events:none;';
      try { document.body.appendChild(d); } catch (e) { /* pagina saindo */ }
    };
    if (document.body) faixa(); else document.addEventListener('DOMContentLoaded', faixa);
  }
  var AMBIENTE = 'prod'; // 'dev' ou 'prod'
  // /quiz2/ no lugar do /quiz/ (16/11/2026): a /plano/ do anuncio e o proprio /quiz/ levam para o /quiz2/ com toda a query
  // e o hash (retomar e cupom inclusive). ?v=1 fica no /quiz/ antigo. false = tudo como antes (/quiz/).
  var REDIRECIONAR_QUIZ2 = true;

  var SUPABASE = {
    dev: 'https://wqdxxdwplaoyirdirjif.supabase.co',
    prod: 'https://jllkcglzajmzqywyuswq.supabase.co'
  };

  window.TF_FUNIL = {
    ambiente: AMBIENTE,
    supabase: SUPABASE[AMBIENTE],
    webLead: SUPABASE[AMBIENTE] + '/functions/v1/web-lead',
    acessoStatus: SUPABASE[AMBIENTE] + '/functions/v1/web-access-status',
    // Link de volta (?retomar=): lê o lead pelo lead_id e a assinatura.
    leadResume: SUPABASE[AMBIENTE] + '/functions/v1/web-lead-resume',
    // Quiz V4 (ramo da caneta, quiz2/caneta.js): true = quem vem do anuncio de caneta (utm_campaign com "caneta" ou
    // publico=caneta) ve o V4 sozinho. false = ninguem ve (so com ?quiz_v4=1, para teste). Desfazer em 1 minuto: false.
    v4Caneta: true,
    // Ida à Cakto (toque no botão de comprar): registra no lead, sem esperar a resposta.
    leadCheckout: SUPABASE[AMBIENTE] + '/functions/v1/web-lead-checkout',
    // "corrigir" da tela de preço: troca o e-mail do lead ainda não pago (mesmo callback assinado da Cakto).
    leadEmail: SUPABASE[AMBIENTE] + '/functions/v1/web-lead-email',
    // 04/12/2026: o trimestral (358bsew, R$ 89,90) saiu do site; a oferta segue ativa na Cakto para quem ja assina.
    // Escada de precos (24/11/2026): mensal R$ 39,90, trimestral R$ 89,90 e anual R$ 229,90 (conferidos no checkout, com a
    // taxa de R$ 0,99). Durante a Black, o /quiz2/ manda o anual para a oferta 37fuap8, R$ 99,90 (ate 25/11 era a 32m7nk7, R$ 149,90; BLACK em quiz2/app.js).
    // A partir de 01/12/2026 00:00 (Brasilia), o anual do /quiz2/ vai para a oferta 3apmxus, R$ 129,90; desde 04/12/2026, para a
    // 4ygww7e, R$ 99,90 (ANUAL_NOVO em quiz2/app.js).
    cakto: {
      mensal: 'https://pay.cakto.com.br/6fxjnt9',
      anual: 'https://pay.cakto.com.br/cons8xz_1298173'
    },
    // Cupom do link curto do suporte (tribo15, 1o mes a R$ 14,99): so existe na oferta antiga do mensal (vck2kfj).
    // false: o site ignora o &cupom= do link e o cupom da resposta do servidor, e mostra o preco normal.
    cupomAtivo: false,
    // Anúncio do Meta (utm_source=FB, sem diferenciar maiúscula) cai direto na primeira pergunta do quiz:
    // a /plano/ redireciona para /quiz/?entrada=objetivo com todos os parâmetros (/plano/entrada.js).
    // false = todo mundo na /plano/ como antes, e /quiz/?entrada=objetivo vira o quiz de sempre.
    entradaObjetivo: true,
    redirecionarQuiz2: REDIRECIONAR_QUIZ2,
    // Versão dos Termos publicada em /termos/ (gravada junto do aceite).
    termosVersao: '1.3',
    suporte: 'suporte@tribbofit.com.br',
    // WhatsApp do Tribbo Fit (+55 11 94926-8402), só dígitos.
    whatsapp: '5511949268402',
    lojas: {
      apple: 'https://apps.apple.com/br/app/id6769632514',
      google: 'https://play.google.com/store/apps/details?id=com.usekoraapp.health'
    }
  };
})();
