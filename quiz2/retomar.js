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
  // Quiz v3 (30/11/2026): sorteio 50/50 no proprio aparelho, na hora de abrir, sem esperar servidor; fica guardado
  // (localStorage, com sessionStorage de reserva) em tf_quiz_sorteio. control = tela 1 de hoje + quiz atual; v3 = tela 1 nova
  // (html.tela1-b, partes .t1b-* do #pre-obj) + quiz v3. ?quiz_v3=1 ou ?quiz_v3=0 forca (testes) e fica guardado.
  // A flag quiz_v3 do PostHog e so o liga/desliga do teste: o pedido sai aqui em segundo plano (nunca segura a tela) e a
  // resposta fica guardada em tf_quiz_v3_ligado para a proxima abertura. Desligada, so pega quem volta em ate 30 minutos
  // (FLAG_VALIDADE_MS, abaixo); sem resposta guardada valendo (1a abertura inclusive), o teste vale como ligado. Para parar
  // o teste de verdade para todo mundo, e preciso mexer no codigo (a flag sozinha nao segura quem abre pela 1a vez).
  // window.TF_VARIANTE: a versao desta abertura, lida pelo app.js.
  // Quiz V4 (01/12/2026, so em teste, nunca no sorteio): ?quiz_v4=1 abre o v3 com o ramo da caneta (quiz2/caneta.js).
  // Nao grava nada no aparelho e nao pede a flag quiz_v3: quem abre sem o parametro segue exatamente como antes.
  // 02/12/2026 (no ar): o V4 abre sozinho para quem vem do anuncio de caneta (utm_campaign com "caneta" ou publico=caneta),
  // sem ?quiz_v4=1. Quem nao vem dele segue no funil de hoje (sorteio v3 x control), sem mudanca nenhuma.
  // O link do e-mail de retomada de quem veio do anuncio de caneta traz publico=caneta (web-lead-reminder); a volta da Cakto
  // traz a campanha. Desligar em 1 minuto: v4Caneta: false em /js/funil.js (so ?quiz_v4=1 continua abrindo, para teste).
  var canetaNaUrl = /caneta/i.test(q.get('utm_campaign') || '') || q.get('publico') === 'caneta';
  var v4 = q.get('quiz_v4') === '1' || (!!F && F.v4Caneta === true && canetaNaUrl);
  // Quem vem do anuncio de caneta abre direto na fase do tratamento: em vez da capa pronta do HTML, o "Carregando" ate o
  // caneta.js chegar.
  var v4Caneta = v4 && !q.has('retomar') && canetaNaUrl;
  if (v4) { window.TF_V4 = true; window.TF_VARIANTE = 'v3'; if (!q.has('retomar') && !v4Caneta) document.documentElement.classList.add('tela1-b'); }
  if (v4Caneta) { document.documentElement.classList.remove('entrada-obj'); document.documentElement.classList.add('retomando'); }
  if (!v4) try {
    var lojas = [];
    try { if (window.localStorage) lojas.push(window.localStorage); } catch (e) { /* sem localStorage */ }
    try { if (window.sessionStorage) lojas.push(window.sessionStorage); } catch (e) { /* sem sessionStorage */ }
    var le = function (k) { for (var i = 0; i < lojas.length; i++) { try { var v = lojas[i].getItem(k); if (v != null) return v; } catch (e) { /* segue */ } } return null; };
    var grava = function (k, v) { for (var i = 0; i < lojas.length; i++) { try { lojas[i].setItem(k, v); return; } catch (e) { /* tenta a proxima */ } } };
    var forca = q.get('quiz_v3');
    // 04/12/2026: a chave do codigo de 29/11 (tf_quiz_variante) NAO vale mais. Naquela versao a flag estava em 0% e o
    // aparelho guardava 'control' para sempre; quem tem so ela e sorteado agora como qualquer pessoa nova. Ela e apagada.
    for (var k = 0; k < lojas.length; k++) { try { lojas[k].removeItem('tf_quiz_variante'); } catch (e) { /* segue */ } }
    var guardado = le('tf_quiz_sorteio');
    var origem = forca === '1' || forca === '0' ? 'forcado' : guardado === 'v3' || guardado === 'control' ? 'guardado' : 'novo';
    var sorteio = forca === '1' ? 'v3' : forca === '0' ? 'control' : guardado;
    if (sorteio !== 'v3' && sorteio !== 'control') sorteio = Math.random() < 0.5 ? 'v3' : 'control';
    grava('tf_quiz_sorteio', sorteio);
    // Flag desligada guardada (04/12/2026): a resposta da flag de uma abertura anterior so vale por FLAG_VALIDADE_MS.
    // Antes, um '0' guardado durante o desligamento de 01/12 mandava a pessoa para o control na volta seguinte, mesmo com
    // a flag ja religada. Agora o '0' vem com a hora ('0:<ms>'); velho, ou no formato antigo sem hora, e ignorado e vale o
    // braco sorteado (como para quem abre pela 1a vez, que nunca teve resposta guardada).
    var FLAG_VALIDADE_MS = 30 * 60 * 1000;
    var flagGuardada = le('tf_quiz_v3_ligado');
    var flagOffGuardada = !!flagGuardada && flagGuardada.charAt(0) === '0';
    var horaOff = flagOffGuardada ? Number(flagGuardada.split(':')[1]) : NaN;
    var flagOffValendo = flagOffGuardada && isFinite(horaOff) && Date.now() - horaOff >= 0 && Date.now() - horaOff < FLAG_VALIDADE_MS;
    var ligado = !flagOffValendo;
    window.TF_VARIANTE = forca === '1' ? 'v3' : forca === '0' ? 'control' : ligado ? sorteio : 'control';
    // Evento quiz_variant_assigned (PostHog, /js/medida.js), uma vez por abertura, quando a medicao ja carregou (os scripts
    // defer rodam antes do DOMContentLoaded): o braco desta abertura, se o sorteio e novo, guardado ou forcado (?quiz_v3=),
    // se havia flag desligada guardada e se ela ainda valeu (control por causa dela).
    var infoSorteio = { quiz_variant: window.TF_VARIANTE, origem_braco: origem, flag_off_guardada: flagOffGuardada, flag_off_valeu: flagOffValendo && !forca };
    var mandaSorteio = function () { if (window.tribboMedida) window.tribboMedida('quiz_variant_assigned', infoSorteio); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mandaSorteio); else setTimeout(mandaSorteio, 0);
    if (window.TF_VARIANTE === 'v3' && !q.has('retomar')) document.documentElement.classList.add('tela1-b');
    // Liga/desliga em segundo plano (mesmo identificador dos eventos, /js/medida.js; chave publica de la).
    if (window.fetch) {
      var id = null;
      try { if (window.crypto && crypto.randomUUID) id = crypto.randomUUID(); } catch (e) { /* fora de https */ }
      if (!id) id = 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
      window.tribboMedidaId = id;
      fetch('https://us.i.posthog.com/flags/?v=2', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, credentials: 'omit',
        body: JSON.stringify({ api_key: 'phc_kUMmnj2VXm86CNuUUAx56gY74qkYoczupVb4frwhdryV', distinct_id: id, flag_keys_to_evaluate: ['quiz_v3'] }) })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          var f = d && !d.errorsWhileComputingFlags && d.flags && d.flags.quiz_v3;
          if (f && typeof f.enabled === 'boolean') grava('tf_quiz_v3_ligado', f.enabled ? '1' : '0:' + Date.now());
        }, function () { /* sem resposta: fica como estava */ });
    }
  } catch (e) { window.TF_VARIANTE = window.TF_VARIANTE || 'control'; }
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
