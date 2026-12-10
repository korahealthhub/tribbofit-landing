/*
 * Links curtos do organico para o quiz da caneta (10/12/2026): /reels/ e /tiktok/. Mesmo esquema do /c/ir.js.
 * utm_source, utm_medium e utm_campaign sao os da pagina (data-*) e vencem os da URL (o Instagram acrescenta
 * utm_source=ig&utm_medium=social na bio). O resto da query segue (utm_content, utm_term, fbclid, ttclid, demo...).
 * Vai direto ao /quiz2/, sem passar pelo /caneta/ir.js: fora do teste A/B da entrada. lp e site saem da query.
 */
(function () {
  'use strict';
  var s = document.currentScript;
  var fixos = { publico: 'caneta', utm_source: s.getAttribute('data-source'), utm_medium: s.getAttribute('data-medium'), utm_campaign: s.getAttribute('data-campaign') };
  var partes = [];
  for (var k in fixos) partes.push(k + '=' + encodeURIComponent(fixos[k]));
  try {
    var q = new URLSearchParams(location.search);
    for (var f in fixos) q.delete(f);
    q.delete('lp'); q.delete('site');
    if (q.toString()) partes.push(q.toString());
  } catch (e) { /* sem URLSearchParams: so os fixos */ }
  location.replace('/quiz2/?' + partes.join('&') + location.hash);
})();
