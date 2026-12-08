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
 * Volta do quiz (logo e "Voltar ao site" do quiz da caneta: site=1 junto de publico=caneta, que o quiz sempre traz):
 * sempre a pagina, fora do sorteio; o lp vem na query e segue nos botoes.
 * 04/12/2026: os anuncios apontam para /caneta/?site=1 (sem publico=caneta). Antes, todo site=1 pulava o sorteio, e
 * ninguem do anuncio entrava no teste (todos viam a pagina, sem lp). Agora site=1 sem publico=caneta e sorteado como /caneta/.
 * Para desligar o teste: SORTEIO = false (todo mundo vai direto, como antes, sem lp).
 *
 * 07/12/2026: TESTE ENCERRADO (pedido do Roberto; desde 04/12 19:33, direto 8 vendas, R$ 548, x pagina 3, R$ 120): 100% direto.
 * CANETA_DIRETO_PCT = porcentagem que vai direto ao quiz. 100 (ou 0) = teste encerrado: ninguem e sorteado, o lado guardado no
 * aparelho e ignorado (quem caiu na pagina antes tambem vai direto) e o evento caneta_lp_assigned sai com ab_status='encerrado'.
 * Entre 1 e 99 o teste volta a valer como antes (sorteio com essa proporcao, lado guardado, ab_status='ativo').
 * O link dos anuncios (/caneta/?site=1&utm...&fbclid) vai direto ao quiz com toda a query. A pagina so aparece com ?lp=pagina
 * (uso organico e testes; ?site=1 sozinho NAO mostra a pagina) e na volta do quiz (site=1 com publico=caneta).
 * ?lp=direto ou ?lp=pagina na URL forca o lado (teste), sem mexer no sorteio guardado.
 */
(function () {
  'use strict';
  var SORTEIO = true;
  var CANETA_DIRETO_PCT = 100;
  var ENCERRADO = CANETA_DIRETO_PCT >= 100 || CANETA_DIRETO_PCT <= 0;
  var CHAVE = 'tf_caneta_lp';
  var LADOS = ['direto', 'pagina'];
  var q;
  try { q = new URLSearchParams(location.search); } catch (e) { q = null; }
  // Volta do quiz: fora do sorteio (a pagina, com o lp da query).
  if (q && q.get('site') === '1' && q.get('publico') === 'caneta') return;
  // Embaixadores (07/12/2026): quem chega com emb ou affiliate no proprio link fica fora do teste A/B: vai direto ao quiz da
  // caneta, sem sorteio, sem lp e sem o evento caneta_lp_assigned (o quiz guarda o embaixador).
  if (q && (q.get('emb') || q.get('affiliate'))) {
    window.TF_REDIRECIONANDO = true;
    document.documentElement.style.visibility = 'hidden';
    q.delete('site'); q.delete('lp');
    q.set('publico', 'caneta');
    location.replace('/quiz2/?' + q.toString() + location.hash);
    return;
  }

  var lp = null;
  if (SORTEIO) {
    var forcado = q && q.get('lp');
    if (LADOS.indexOf(forcado) >= 0) lp = forcado;
    else if (ENCERRADO) lp = CANETA_DIRETO_PCT >= 100 ? 'direto' : 'pagina'; // sem sorteio; o guardado nao vale
    else {
      try { lp = localStorage.getItem(CHAVE); } catch (e) { lp = null; }
      if (LADOS.indexOf(lp) < 0) {
        lp = Math.random() * 100 < CANETA_DIRETO_PCT ? 'direto' : 'pagina';
        try { localStorage.setItem(CHAVE, lp); } catch (e) { /* sem armazenamento: sorteia a cada visita */ }
      }
    }
    if (window.tribboMedida) window.tribboMedida('caneta_lp_assigned', { lp: lp, page: 'caneta', ab_status: ENCERRADO ? 'encerrado' : 'ativo' });
  }

  if (lp === 'pagina') { window.TF_CANETA_LP = 'pagina'; return; }

  window.TF_REDIRECIONANDO = true;
  document.documentElement.style.visibility = 'hidden';
  if (!q) { location.replace('/quiz2/?publico=caneta' + (lp ? '&lp=' + lp : '')); return; }
  q.delete('site');
  q.set('publico', 'caneta');
  if (lp) q.set('lp', lp);
  location.replace('/quiz2/?' + q.toString() + location.hash);
})();
