/*
 * Pagina de vendas da caneta (tribbofit.com.br/caneta/?site=1, 02/12/2026).
 * - Todos os botoes vao ao quiz da caneta (/quiz2/) com a query da pagina (utm_*, demo, ref, fbclid...), sem o site=1,
 *   e com publico=caneta.
 * - Mede no PostHog com os mesmos eventos da /plano/ (web_plano_viewed e web_plano_cta_clicked), com page=caneta.
 *   Com ?demo=1 nada sai (js/funil.js).
 * - Barra de baixo no celular, menu, aparecer ao rolar e videos em loop (so perto da tela, sem som).
 */
(function () {
  'use strict';
  if (window.TF_REDIRECIONANDO) return;

  var medir = function (ev, extra) { if (window.tribboMedida) window.tribboMedida(ev, extra); };
  medir('web_plano_viewed', { page: 'caneta' });

  // Link do quiz: a query da pagina sem site=1, com publico=caneta.
  var q;
  try { q = new URLSearchParams(location.search); } catch (e) { q = null; }
  var destino = '/quiz2/?publico=caneta';
  if (q) {
    q.delete('site');
    q.set('publico', 'caneta');
    destino = '/quiz2/?' + q.toString();
  }
  document.querySelectorAll('a[data-quiz]').forEach(function (a) { a.setAttribute('href', destino); });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-quiz]');
    if (!a) return;
    var sec = a.closest('section');
    var botao = a.id ? a.id.replace(/^cta-/, '') : a.closest('.barra') ? 'barra' : a.classList.contains('btn-mini') ? 'menu' : sec && sec.id ? sec.id : 'outro';
    medir('web_plano_cta_clicked', { page: 'caneta', button: botao });
  }, true);

  // Barra de baixo: aparece depois do botao do topo e some na chamada final.
  var barra = document.getElementById('barra');
  var topo = document.getElementById('cta-topo');
  var fim = document.getElementById('final');
  if (barra && topo && fim && 'IntersectionObserver' in window) {
    var passouTopo = false, noFim = false;
    var mostrar = function () {
      var on = passouTopo && !noFim;
      barra.classList.toggle('on', on);
      barra.setAttribute('aria-hidden', on ? 'false' : 'true');
      barra.querySelector('a').tabIndex = on ? 0 : -1;
      document.documentElement.style.setProperty('--tc-acima', on && getComputedStyle(barra).display !== 'none' ? barra.offsetHeight + 'px' : '0px');
    };
    new IntersectionObserver(function (e) {
      passouTopo = !e[0].isIntersecting && e[0].boundingClientRect.top < 0; mostrar();
    }).observe(topo);
    new IntersectionObserver(function (e) { noFim = e[0].isIntersecting; mostrar(); }, { rootMargin: '0px 0px -20% 0px' }).observe(fim);
  }

  // Menu do celular
  var botaoMenu = document.getElementById('abre-menu');
  var lista = document.getElementById('menu-lista');
  if (botaoMenu && lista) {
    var fechar = function () { lista.hidden = true; botaoMenu.setAttribute('aria-expanded', 'false'); botaoMenu.setAttribute('aria-label', 'Abrir menu'); };
    botaoMenu.addEventListener('click', function () {
      var abrir = lista.hidden;
      lista.hidden = !abrir;
      botaoMenu.setAttribute('aria-expanded', abrir ? 'true' : 'false');
      botaoMenu.setAttribute('aria-label', abrir ? 'Fechar menu' : 'Abrir menu');
    });
    lista.addEventListener('click', function (e) { if (e.target.closest('a')) fechar(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !lista.hidden) { fechar(); botaoMenu.focus(); } });
    document.addEventListener('click', function (e) { if (!lista.hidden && !e.target.closest('.menu')) fechar(); });
  }

  var calmo = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!calmo && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('anima');
    var ve = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('visto'); ve.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.revela').forEach(function (el) { ve.observe(el); });
  }

  // Videos do app: sao conteudo, nao enfeite.
  // - Sem "Reduzir movimento": tocam sozinhos perto da tela (sem som, em loop). Se o play() falhar
  //   (modo de pouca energia do iPhone), aparece o botao de play na capa.
  // - Com "Reduzir movimento": nao tocam sozinhos; a capa fica com o botao de play. Um toque toca, outro pausa.
  var ICONE_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" fill="currentColor"/></svg>';
  var novoVideo = function (src, loop) {
    var vid = document.createElement('video');
    vid.muted = true; vid.defaultMuted = true; vid.loop = !!loop; vid.playsInline = true; vid.preload = 'auto';
    vid.setAttribute('muted', ''); vid.setAttribute('playsinline', ''); vid.setAttribute('aria-hidden', 'true');
    if (loop) vid.setAttribute('loop', '');
    vid.src = src;
    vid.addEventListener('playing', function () { vid.classList.add('on'); });
    return vid;
  };
  // Liga uma tela de video ao botao de play. obter(): devolve o <video> (cria se preciso).
  var controlaTela = function (tela, obter) {
    var bt = document.createElement('button');
    bt.type = 'button'; bt.className = 'play'; bt.innerHTML = ICONE_PLAY;
    bt.setAttribute('aria-label', 'Tocar o vídeo');
    tela.appendChild(bt);
    var estado = { pediuPausa: false, longe: false };
    var mostra = function (on) { tela.classList.toggle('com-play', on); bt.setAttribute('aria-label', on ? 'Tocar o vídeo' : 'Pausar o vídeo'); };
    var tenta = function (doToque) {
      var vid = obter();
      var p; try { p = vid.play(); } catch (err) { p = null; mostra(true); return; }
      if (p && p.then) p.then(function () { mostra(false); }, function () { if (!estado.longe) mostra(true); });
      else if (!doToque) setTimeout(function () { if (vid.paused && !estado.longe) mostra(true); }, 2500);
    };
    var alterna = function (e) {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      var vid = obter();
      if (vid.paused) { estado.pediuPausa = false; tenta(true); mostra(false); }
      else { estado.pediuPausa = true; vid.pause(); mostra(true); }
    };
    bt.addEventListener('click', alterna);
    tela.addEventListener('click', function (e) { if (e.target === bt || bt.contains(e.target)) return; alterna(e); });
    return { tenta: tenta, mostra: mostra, estado: estado, toca: function () { estado.pediuPausa = false; tenta(true); } };
  };

  var temIO = 'IntersectionObserver' in window;
  document.querySelectorAll('.tela[data-video]').forEach(function (t) {
    var vid = null;
    var obter = function () { if (!vid) { vid = novoVideo(t.getAttribute('data-video'), true); t.insertBefore(vid, t.querySelector('.play')); } return vid; };
    var c = controlaTela(t, obter);
    if (calmo || !temIO) { c.mostra(true); return; }
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        c.estado.longe = !e.isIntersecting;
        if (e.isIntersecting) { if (!c.estado.pediuPausa) c.tenta(false); }
        else if (vid) vid.pause();
      });
    }, { rootMargin: '300px 0px' }).observe(t);
  });

  // Antes e depois: os pontos acompanham o cartao que esta na tela
  var car = document.querySelector('.carrossel');
  var pontos = document.querySelectorAll('.pontos i');
  if (car && pontos.length) {
    car.addEventListener('scroll', function () {
      var c = car.querySelector('.caso'); if (!c) return;
      var i = Math.round(car.scrollLeft / (c.offsetWidth + 12));
      pontos.forEach(function (p, k) { p.classList.toggle('on', k === Math.min(i, pontos.length - 1)); });
    }, { passive: true });
  }

  // "Seu peso sob controle": um celular com os videos em sequencia (data-lista: "caminho|item" separados por espaco).
  // O item da lista ao lado acende com o video que esta passando; tocar num item pula para o video dele (e toca, mesmo com
  // "Reduzir movimento", porque foi um toque da pessoa).
  var tc = document.getElementById('tela-controle');
  var itens = document.querySelectorAll('.itens-controle li');
  if (tc && itens.length) {
    var lista = tc.getAttribute('data-lista').split(/\s+/).map(function (x) { var p = x.split('|'); return { src: p[0], item: p[1] }; });
    var atual = 0, vc = null;
    var acende = function () {
      itens.forEach(function (li) { li.classList.toggle('on', li.getAttribute('data-item') === lista[atual].item); });
    };
    var obterC = function () {
      if (!vc) {
        vc = novoVideo(lista[atual].src, false);
        vc.addEventListener('ended', function () { troca((atual + 1) % lista.length); ctl.tenta(false); });
        tc.insertBefore(vc, tc.querySelector('.play'));
      }
      return vc;
    };
    var troca = function (i) {
      atual = i; acende();
      if (!vc) return;
      vc.classList.remove('on');
      vc.src = lista[atual].src;
      vc.classList.toggle('inteiro', lista[atual].item === 'resumo');
    };
    var ctl = controlaTela(tc, obterC);
    itens.forEach(function (li) {
      var b = li.querySelector('button'); if (!b) return;
      b.addEventListener('click', function () {
        for (var i = 0; i < lista.length; i++) if (lista[i].item === li.getAttribute('data-item')) { obterC(); troca(i); ctl.toca(); break; }
      });
    });
    if (calmo || !temIO) ctl.mostra(true);
    else {
      new IntersectionObserver(function (es) {
        ctl.estado.longe = !es[0].isIntersecting;
        if (es[0].isIntersecting) { if (!ctl.estado.pediuPausa) ctl.tenta(false); }
        else if (vc) vc.pause();
      }, { rootMargin: '300px 0px' }).observe(tc);
    }
  }
})();
