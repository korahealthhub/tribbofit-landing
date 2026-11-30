/*
 * Link de volta (?retomar=...) e entrada pelo anuncio (?entrada=objetivo): roda no <head>, antes do resto do quiz.
 * 1. Troca a tela inicial pela de carregamento ("Carregando o seu plano…"): a classe "retomando" no <html>
 *    esconde a tela inicial e mostra #carregando (style.css). O app.js tira a classe ao mostrar o preco,
 *    ou a tela inicial se o link nao valer (comportamento de sempre).
 * 2. Ja faz o pedido ao web-lead-resume (endereco em /js/funil.js, carregado antes), em paralelo com o
 *    download do resto do quiz. O app.js usa esta resposta (window.TF_RETOMADA) em vez de pedir de novo.
 * Mesmo pedido e mesmas regras do retomar() do app.js: token curto (12 letras, sem ponto) com o cupom da
 * URL, ou lead_id.assinatura. Nada fica guardado no navegador.
 */
(function () {
  'use strict';
  var F = window.TF_FUNIL;
  var q;
  try { q = new URLSearchParams(location.search); } catch (e) { return; }
  // Entrada pelo anuncio (?entrada=objetivo, sem ?retomar=): ja mostra a pergunta do objetivo pronta no HTML (#pre-obj),
  // no lugar da tela de boas-vindas (style.css, html.entrada-obj). Chave em /js/funil.js (entradaObjetivo).
  // /quiz2/: sempre comeca pelo objetivo (com ou sem ?entrada=objetivo); com ?retomar=, o link de volta.
  if (!q.has('retomar')) document.documentElement.classList.add('entrada-obj');
  // Teste da tela 1 (?tela1=b, 29/11/2026): a versao nova ja pronta no HTML (#pre-obj, .t1b-*), sem esperar servidor.
  if (!q.has('retomar') && q.get('tela1') === 'b') document.documentElement.classList.add('tela1-b');
  // Publico do anuncio (29/11/2026): utm_content comecando com FEM_ ou MASC_ (fotos da tela 1 nova; o app.js le o mesmo).
  var pub = String(q.get('utm_content') || '').toUpperCase();
  if (pub.indexOf('FEM_') === 0) document.documentElement.classList.add('pub-fem');
  else if (pub.indexOf('MASC_') === 0) document.documentElement.classList.add('pub-masc');
  // Quiz v3 (29/11/2026): pedido da flag quiz_v3 ja no <head> (app.js usa window.TF_FLAG), so sem versao guardada nem
  // ?quiz_v3=. Mesmo identificador dos eventos (/js/medida.js) e a chave publica de la.
  try {
    var forca = q.get('quiz_v3'), guardada = null;
    try { guardada = window.localStorage.getItem('tf_quiz_variante'); } catch (e) { /* sem localStorage */ }
    if (!guardada) { try { guardada = window.sessionStorage.getItem('tf_quiz_variante'); } catch (e) { /* sem sessionStorage */ } }
    if (!q.has('retomar') && forca !== '1' && forca !== '0' && !guardada && window.fetch) {
      var id = null;
      try { if (window.crypto && crypto.randomUUID) id = crypto.randomUUID(); } catch (e) { /* fora de https */ }
      if (!id) id = 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
      window.tribboMedidaId = id;
      window.TF_FLAG = fetch('https://us.i.posthog.com/flags/?v=2', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, credentials: 'omit',
        body: JSON.stringify({ api_key: 'phc_kUMmnj2VXm86CNuUUAx56gY74qkYoczupVb4frwhdryV', distinct_id: id, flag_keys_to_evaluate: ['quiz_v3'] }) })
        .then(function (r) { return r.ok ? r.json() : null; }, function () { return null; })
        .then(null, function () { return null; });
    }
  } catch (e) { /* sem o pedido aqui: o app.js pede depois */ }
  if (!q.has('retomar')) return;
  var raiz = document.documentElement;
  raiz.classList.add('retomando');
  // Se o quiz nao carregar (rede caiu), a tela de carregamento nao fica para sempre.
  setTimeout(function () { raiz.classList.remove('retomando'); }, 15000);

  var bruto = (q.get('retomar') || '').trim();
  var curto = bruto.indexOf('.') < 0 && /^[A-Za-z0-9_-]{12}$/.test(bruto) ? bruto : null;
  var m = curto ? null : /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.([0-9a-f]{16,64})$/i.exec(bruto);
  if ((!m && !curto) || !F || !F.leadResume || !window.fetch) return;
  var cupom = curto && F.cupomAtivo ? ((q.get('cupom') || '').trim().slice(0, 40) || null) : null;
  var pedido = curto ? (cupom ? { token: curto, cupom: cupom } : { token: curto }) : { lead_id: m[1].toLowerCase(), token: m[2].toLowerCase() };
  var ctl = window.AbortController ? new AbortController() : null;
  var limite = ctl ? setTimeout(function () { ctl.abort(); }, 8000) : null;
  window.TF_RETOMADA = {
    bruto: bruto,
    // Resolve com a resposta (Response) ou null em erro de rede ou tempo esgotado.
    resposta: fetch(F.leadResume, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(pedido), credentials: 'omit', signal: ctl ? ctl.signal : undefined })
      .then(function (res) { if (limite) clearTimeout(limite); return res; }, function () { if (limite) clearTimeout(limite); return null; }),
  };
})();
