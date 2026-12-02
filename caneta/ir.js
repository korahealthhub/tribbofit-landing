/*
 * tribbofit.com.br/caneta/ (02/12/2026): endereco do anuncio de caneta, com a previa de link propria (index.html).
 *  - Sem site=1: leva ao quiz da caneta (/quiz2/, ramo do V4) com TODA a query e o hash do link (utm_*, demo=1, ref,
 *    fbclid...) e publico=caneta. location.replace: esta pagina nao fica no historico (o Voltar do quiz nao cai aqui de novo).
 *    A pagina nao pisca e nada dela roda (site.js e consent.js olham TF_REDIRECIONANDO).
 *  - Com site=1 (logo e "Voltar ao site" do quiz da caneta, ou link direto): mostra a pagina de vendas da caneta.
 */
(function () {
  'use strict';
  var q;
  try { q = new URLSearchParams(location.search); } catch (e) { q = null; }
  if (q && q.get('site') === '1') return;
  window.TF_REDIRECIONANDO = true;
  document.documentElement.style.visibility = 'hidden';
  if (!q) { location.replace('/quiz2/?publico=caneta'); return; }
  q.set('publico', 'caneta');
  location.replace('/quiz2/?' + q.toString() + location.hash);
})();
