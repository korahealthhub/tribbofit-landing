/*
 * Link curto do embaixador (07/12/2026): tribbofit.com.br/c/APELIDO/ leva ao quiz da caneta com o apelido, como
 * /quiz2/?publico=caneta&emb=APELIDO, com o resto da query do link (utm_*, fbclid...). A pagina c/APELIDO/index.html e
 * gerada por ferramentas/embaixadores.mjs (so por causa da previa no WhatsApp); o apelido vem em data-emb.
 */
(function () {
  'use strict';
  var s = document.currentScript;
  var emb = s && s.getAttribute('data-emb');
  var q;
  try { q = new URLSearchParams(location.search); } catch (e) { q = null; }
  if (!q) { location.replace('/quiz2/?publico=caneta' + (emb ? '&emb=' + encodeURIComponent(emb) : '')); return; }
  q.set('publico', 'caneta');
  if (emb) q.set('emb', emb);
  location.replace('/quiz2/?' + q.toString() + location.hash);
})();
