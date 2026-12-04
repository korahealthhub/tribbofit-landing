/*
 * tribbofit.com.br/caneta/ (02/12/2026): endereco do anuncio de caneta, com a previa de link propria (index.html).
 *
 * Teste A/B da entrada (04/12/2026), sem mudar o link dos anuncios: quem abre /caneta/ (sem site=1) e sorteado 50/50 e o
 * lado fica guardado no navegador (localStorage tf_caneta_lp), para a pessoa nao trocar de lado ao voltar.
 *  - "direto": vai na hora ao quiz da caneta (/quiz2/, ramo do V4) com TODA a query e o hash do link (utm_*, demo=1, ref,
 *    fbclid...), publico=caneta e lp=direto. location.replace: esta pagina nao fica no historico. A pagina nao pisca e nada
 *    dela roda (site.js e consent.js olham TF_REDIRECIONANDO). Era o comportamento de todo mundo ate 04/12.
 *  - "pagina": mostra a pagina de vendas da caneta como ela e; os botoes levam ao quiz com a query inteira e lp=pagina
 *    (caneta/site.js, window.TF_CANETA_LP).
 * Nos dois lados sai o evento caneta_lp_assigned (PostHog, /js/medida.js) com lp, inclusive para quem fecha sem fazer nada.
 * O quiz grava lp em todos os eventos e no lead (quiz2/app.js).
 *
 * Com site=1 (logo e "Voltar ao site" do quiz da caneta, ou link direto): sempre a pagina, fora do sorteio. Quem volta
 * do quiz traz o lp na query e segue com ele nos botoes.
 * Para desligar o teste: SORTEIO = false (todo mundo vai direto, como antes, sem lp).
 * ?lp=direto ou ?lp=pagina na URL forca o lado (teste), sem mexer no sorteio guardado.
 */
(function () {
  'use strict';
  var SORTEIO = true;
  var CHAVE = 'tf_caneta_lp';
  var LADOS = ['direto', 'pagina'];
  var q;
  try { q = new URLSearchParams(location.search); } catch (e) { q = null; }
  if (q && q.get('site') === '1') return;

  var lp = null;
  if (SORTEIO) {
    var forcado = q && q.get('lp');
    if (LADOS.indexOf(forcado) >= 0) lp = forcado;
    else {
      try { lp = localStorage.getItem(CHAVE); } catch (e) { lp = null; }
      if (LADOS.indexOf(lp) < 0) {
        lp = Math.random() < 0.5 ? 'direto' : 'pagina';
        try { localStorage.setItem(CHAVE, lp); } catch (e) { /* sem armazenamento: sorteia a cada visita */ }
      }
    }
    if (window.tribboMedida) window.tribboMedida('caneta_lp_assigned', { lp: lp, page: 'caneta' });
  }

  if (lp === 'pagina') { window.TF_CANETA_LP = 'pagina'; return; }

  window.TF_REDIRECIONANDO = true;
  document.documentElement.style.visibility = 'hidden';
  if (!q) { location.replace('/quiz2/?publico=caneta' + (lp ? '&lp=' + lp : '')); return; }
  q.set('publico', 'caneta');
  if (lp) q.set('lp', lp);
  location.replace('/quiz2/?' + q.toString() + location.hash);
})();
