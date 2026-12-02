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
    // Escada de precos (24/11/2026): mensal R$ 39,90, trimestral R$ 89,90 e anual R$ 229,90 (conferidos no checkout, com a
    // taxa de R$ 0,99). Durante a Black, o /quiz2/ manda o anual para a oferta 37fuap8, R$ 99,90 (ate 25/11 era a 32m7nk7, R$ 149,90; BLACK em quiz2/app.js).
    // A partir de 01/12/2026 00:00 (Brasilia), o anual do /quiz2/ vai para a oferta 3apmxus, R$ 129,90 (ANUAL_NOVO em quiz2/app.js).
    cakto: {
      mensal: 'https://pay.cakto.com.br/6fxjnt9',
      trimestral: 'https://pay.cakto.com.br/358bsew',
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
