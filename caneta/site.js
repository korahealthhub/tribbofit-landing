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
  var listaMenu = document.getElementById('menu-lista');
  if (botaoMenu && listaMenu) {
    var fechar = function () { listaMenu.hidden = true; botaoMenu.setAttribute('aria-expanded', 'false'); botaoMenu.setAttribute('aria-label', 'Abrir menu'); };
    botaoMenu.addEventListener('click', function () {
      var abrir = listaMenu.hidden;
      listaMenu.hidden = !abrir;
      botaoMenu.setAttribute('aria-expanded', abrir ? 'true' : 'false');
      botaoMenu.setAttribute('aria-label', abrir ? 'Fechar menu' : 'Abrir menu');
    });
    listaMenu.addEventListener('click', function (e) { if (e.target.closest('a')) fechar(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !listaMenu.hidden) { fechar(); botaoMenu.focus(); } });
    document.addEventListener('click', function (e) { if (!listaMenu.hidden && !e.target.closest('.menu')) fechar(); });
  }

  var calmo = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!calmo && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('anima');
    var ve = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('visto'); ve.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.revela').forEach(function (el) { ve.observe(el); });
  }

  // Videos do app: sao o conteudo da pagina. Tocam sozinhos, sem som e em loop, quando estao perto da tela,
  // inclusive com "Reduzir movimento" (essa preferencia so desliga as outras animacoes).
  // A capa .jpg (a <img> da tela, tambem usada como poster) fica por cima ate o primeiro quadro de verdade: nunca aparece preto.
  // Se o iPhone bloquear o autoplay (modo de pouca energia), o mesmo .mp4 vai para uma <img> por cima da capa: o Safari
  // anima um .mp4 dentro de <img> como um GIF. Ela so aparece depois de carregar; se o navegador nao souber, fica a capa.
  var temIO = 'IntersectionObserver' in window;
  var MARGEM = '800px 0px';
  var capaDe = function (mp4) { return mp4.replace(/\.mp4$/, '.jpg'); };
  var preCarrega = function (url) { var im = new Image(); im.src = url; };
  var quandoTemQuadro = function (vid, cb) {
    var feito = false;
    var ok = function () { if (feito) return; feito = true; cb(); };
    if (vid.requestVideoFrameCallback) vid.requestVideoFrameCallback(function () { ok(); });
    var t = function () { if (vid.currentTime > 0) { vid.removeEventListener('timeupdate', t); ok(); } };
    vid.addEventListener('timeupdate', t);
  };
  var novoVideo = function (src, loop, capa) {
    var vid = document.createElement('video');
    vid.muted = true; vid.defaultMuted = true; vid.loop = !!loop; vid.playsInline = true; vid.preload = 'auto';
    vid.setAttribute('muted', ''); vid.setAttribute('playsinline', ''); vid.setAttribute('aria-hidden', 'true');
    if (loop) vid.setAttribute('loop', '');
    if (capa) vid.poster = capa;
    vid.src = src;
    vid.addEventListener('playing', function () { quandoTemQuadro(vid, function () { vid.classList.add('on'); }); });
    return vid;
  };
  var acordaCapa = function (tela) { var im = tela.querySelector('img'); if (im && im.loading === 'lazy') im.loading = 'eager'; };
  // Modo sem autoplay: <img class="anim"> com o .mp4 por cima da capa.
  var semAutoplay = false;
  var imgAnimada = function (tela, src) {
    var capa = tela.querySelector('img:not(.anim)');
    var an = tela.querySelector('img.anim');
    if (!an) { an = document.createElement('img'); an.className = 'anim'; an.alt = ''; an.setAttribute('aria-hidden', 'true'); tela.appendChild(an); }
    an.classList.remove('on');
    an.onload = function () { an.classList.add('on'); };
    an.onerror = function () { an.classList.remove('on'); };
    var trocaCapa = function () { if (capa && capa.getAttribute('src') !== capaDe(src)) capa.src = capaDe(src); an.src = src; };
    var im = new Image(); im.onload = im.onerror = trocaCapa; im.src = capaDe(src);
    var v = tela.querySelector('video'); if (v) { v.pause(); v.parentNode.removeChild(v); }
  };
  // Tenta tocar; se o navegador recusar (ou nao comecar em 3 s com a pagina visivel), chama falhou().
  var tenta = function (vid, falhou) {
    var deu = false;
    vid.addEventListener('playing', function () { deu = true; }, { once: true });
    var p; try { p = vid.play(); } catch (err) { falhou(); return; }
    if (p && p.catch) p.catch(function (err) { if (err && err.name === 'NotAllowedError') falhou(); });
    setTimeout(function () { if (!deu && vid.paused && vid.parentNode && document.visibilityState === 'visible') falhou(); }, 3000);
  };

  var acordaTodas = function () { document.querySelectorAll('.tela').forEach(acordaCapa); };
  if (document.readyState === 'complete') acordaTodas(); else window.addEventListener('load', acordaTodas);

  document.querySelectorAll('.tela[data-video]').forEach(function (t) {
    var src = t.getAttribute('data-video'), vid = null, animada = false;
    var capa = (t.querySelector('img') || {}).src || capaDe(src);
    var falhou = function () { if (animada) return; animada = true; semAutoplay = true; imgAnimada(t, src); };
    var cria = function () { if (!vid) { vid = novoVideo(src, true, capa); t.appendChild(vid); } };
    // O celular da capa ja comeca a baixar ao abrir a pagina.
    if (t.closest('.hero')) cria();
    if (!temIO) { falhou(); return; }
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (animada) return;
        if (e.isIntersecting) {
          acordaCapa(t);
          if (semAutoplay) { falhou(); return; }
          cria();
          tenta(vid, falhou);
        } else if (vid) vid.pause();
      });
    }, { rootMargin: MARGEM }).observe(t);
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

  // "Seu peso sob controle": um celular com os videos em sequencia (data-lista: "caminho|item|segundos" separados por
  // espaco). O item da lista ao lado acende com o video que esta passando; tocar num item pula para o video dele.
  // Cada trecho tem a sua capa (o primeiro quadro), que fica por baixo na troca: nunca aparece preto.
  // Sem autoplay, a sequencia continua com a imagem animada, trocando de trecho pelo tempo de cada um.
  var tc = document.getElementById('tela-controle');
  var itens = document.querySelectorAll('.itens-controle li');
  if (tc && itens.length) {
    var lista = tc.getAttribute('data-lista').split(/\s+/).map(function (x) { var p = x.split('|'); return { src: p[0], item: p[1], seg: parseFloat(p[2]) || 6 }; });
    var atual = 0, vc = null, modoImg = false, relogio = null, visivel = false;
    var capaC = tc.querySelector('img');
    var acende = function () {
      itens.forEach(function (li) { li.classList.toggle('on', li.getAttribute('data-item') === lista[atual].item); });
    };
    var proxima = function () { preCarrega(capaDe(lista[(atual + 1) % lista.length].src)); };
    var passaImg = function () {
      clearTimeout(relogio);
      if (!visivel) return;
      imgAnimada(tc, lista[atual].src);
      proxima();
      relogio = setTimeout(function () { troca((atual + 1) % lista.length); }, lista[atual].seg * 1000);
    };
    var falhouC = function () { if (modoImg) return; modoImg = true; semAutoplay = true; vc = null; passaImg(); };
    var troca = function (i) {
      atual = i; acende();
      if (modoImg) { passaImg(); return; }
      if (!vc) return;
      var c = capaDe(lista[atual].src), este = atual;
      var im = new Image();
      im.onload = im.onerror = function () {
        if (este !== atual || !vc) return;
        if (capaC) capaC.src = c;
        vc.classList.remove('on');
        vc.poster = c;
        vc.src = lista[atual].src;
        tenta(vc, falhouC);
        proxima();
      };
      im.src = c;
    };
    itens.forEach(function (li) {
      var b = li.querySelector('button'); if (!b) return;
      b.addEventListener('click', function () {
        for (var i = 0; i < lista.length; i++) if (lista[i].item === li.getAttribute('data-item')) { troca(i); break; }
      });
    });
    if (!temIO) { visivel = true; falhouC(); }
    else new IntersectionObserver(function (es) {
      visivel = es[0].isIntersecting;
      if (visivel) acordaCapa(tc);
      if (modoImg) { if (visivel) passaImg(); else clearTimeout(relogio); return; }
      if (visivel) {
        if (semAutoplay) { falhouC(); return; }
        if (!vc) {
          vc = novoVideo(lista[atual].src, false, capaDe(lista[atual].src));
          vc.addEventListener('ended', function () { troca((atual + 1) % lista.length); });
          tc.appendChild(vc);
          proxima();
        }
        tenta(vc, falhouC);
      } else if (vc) vc.pause();
    }, { rootMargin: MARGEM }).observe(tc);
  }
})();
