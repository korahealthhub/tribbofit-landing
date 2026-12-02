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

  // Videos: data-video com o caminho do .mp4 (a capa .jpg ja esta na tela). Pedido so perto da tela; pausa longe.
  var telas = document.querySelectorAll('.tela[data-video]');
  if (telas.length && !calmo && 'IntersectionObserver' in window) {
    var criaVideo = function (t) {
      var vid = document.createElement('video');
      vid.muted = true; vid.defaultMuted = true; vid.loop = true; vid.playsInline = true; vid.preload = 'auto';
      vid.setAttribute('muted', ''); vid.setAttribute('playsinline', ''); vid.setAttribute('aria-hidden', 'true');
      vid.src = t.getAttribute('data-video');
      vid.addEventListener('playing', function () { vid.classList.add('on'); });
      t.appendChild(vid);
      return vid;
    };
    var perto = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var vid = e.target.querySelector('video');
        if (e.isIntersecting) {
          vid = vid || criaVideo(e.target);
          var p = vid.play(); if (p && p.catch) p.catch(function () {});
        } else if (vid) vid.pause();
      });
    }, { rootMargin: '300px 0px' });
    var observa = function () { telas.forEach(function (t) { perto.observe(t); }); };
    if (document.readyState === 'complete') observa(); else window.addEventListener('load', observa);
  }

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

  // "Sua caneta sob controle": um celular com os videos em sequencia (data-lista: "caminho|item" separados por espaco).
  // O item da lista ao lado acende com o video que esta passando; tocar num item pula para o video dele.
  var tc = document.getElementById('tela-controle');
  var itens = document.querySelectorAll('.itens-controle li');
  if (tc && itens.length) {
    var lista = tc.getAttribute('data-lista').split(/\s+/).map(function (x) { var p = x.split('|'); return { src: p[0], item: p[1] }; });
    var atual = 0, vc = null;
    var acende = function () {
      itens.forEach(function (li) { li.classList.toggle('on', li.getAttribute('data-item') === lista[atual].item); });
    };
    var toca = function (i) {
      atual = i; acende();
      if (!vc) return;
      vc.classList.remove('on');
      vc.src = lista[atual].src;
      vc.classList.toggle('inteiro', lista[atual].item === 'resumo');
      var p = vc.play(); if (p && p.catch) p.catch(function () {});
    };
    itens.forEach(function (li) {
      li.querySelector('button').addEventListener('click', function () {
        for (var i = 0; i < lista.length; i++) if (lista[i].item === li.getAttribute('data-item')) { toca(i); break; }
      });
    });
    if (!calmo && 'IntersectionObserver' in window) {
      var cria = function () {
        vc = document.createElement('video');
        vc.muted = true; vc.defaultMuted = true; vc.playsInline = true; vc.preload = 'auto';
        vc.setAttribute('muted', ''); vc.setAttribute('playsinline', ''); vc.setAttribute('aria-hidden', 'true');
        vc.addEventListener('playing', function () { vc.classList.add('on'); });
        vc.addEventListener('ended', function () { toca((atual + 1) % lista.length); });
        vc.src = lista[atual].src;
        tc.appendChild(vc);
      };
      var pertoC = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { if (!vc) cria(); var p = vc.play(); if (p && p.catch) p.catch(function () {}); }
        else if (vc) vc.pause();
      }, { rootMargin: '300px 0px' });
      var observaC = function () { pertoC.observe(tc); };
      if (document.readyState === 'complete') observaC(); else window.addEventListener('load', observaC);
    }
  }
})();
