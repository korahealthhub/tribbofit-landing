/*
 * tribbofit.com.br/caneta/ (02/12/2026): endereco do anuncio de caneta, com a previa de link propria (index.html).
 * Leva ao quiz da caneta (/quiz2/, ramo do V4) com TODA a query e o hash do link (utm_*, demo=1, ref, fbclid...) e
 * publico=caneta. location.replace: esta pagina nao fica no historico (o Voltar do quiz nao cai aqui de novo).
 * Nada de medicao nem pixel aqui: o quiz mede (e com ?demo=1, nada).
 */
(function () {
  'use strict';
  var q;
  try { q = new URLSearchParams(location.search); } catch (e) { q = null; }
  if (!q) { location.replace('/quiz2/?publico=caneta'); return; }
  q.set('publico', 'caneta');
  location.replace('/quiz2/?' + q.toString() + location.hash);
})();
