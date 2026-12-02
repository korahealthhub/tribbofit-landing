/*
 * Faixa de cookies + GA4 + Pixel do TikTok + Meta Pixel (Pixel Tribbofit).
 * Os três só carregam depois que a pessoa toca em "Aceitar".
 * A escolha fica no localStorage ('tribbo_consent': 'accepted' | 'declined').
 *
 * As páginas só definem as filas (gtag() / ttq.track()) sem carregar nada:
 * os eventos ficam guardados no navegador e só são enviados se houver aceite.
 *
 * Eventos enviados à Meta (pixel 1434300995485582, conta nova):
 *   - PageView em cada página
 *   - ClicouLoja { store: 'ios' | 'android' } (personalizado) no clique em App Store / Google Play.
 *     O "Lead" fica só para o cadastro do quiz, enviado pelo servidor.
 *   - ClicouCriarPlano (trackCustom) no clique em "Criar meu plano grátis"
 * Nada de saúde, e-mail ou telefone: sem advanced matching e sem autoConfig
 * (que leria textos de botões e campos de formulário).
 *
 * A contagem de cliques sem cookie (origem dos downloads) fica em /js/origem.js.
 *
 * Uso: <script src="/consent.js" defer></script>
 * Em /download/: data-banner="inapp-only" (fora do in-app a página só redireciona).
 * Nos links curtos (/ig, /tt...): data-banner="off".
 * Na /plano/: data-trackers="meta" (só a Meta; GA4 e TikTok não carregam) e
 * data-estilo="plano" (faixa clara no visual da /plano/, acima da barra do botão).
 * Sem <noscript> com a imagem do pixel: ela dispararia sem aceite.
 */
(function () {
  if (window.TF_DEMO || /[?&]demo=1(&|$)/.test(location.search)) return; // ?demo=1: sem faixa de cookies e sem pixel
  if (window.TF_REDIRECIONANDO) return; // /plano/ indo para o quiz (/plano/entrada.js): sem pixel e sem faixa
  var PIXEL_ID = '1434300995485582';
  var GA_ID = 'G-9YWGCSWEBJ';
  var TIKTOK_ID = 'D8Q75PRC77U8IPSBJ8TG';
  var KEY = 'tribbo_consent';
  var script = document.currentScript;
  var bannerMode = (script && script.getAttribute('data-banner')) || 'on';
  var onlyMeta = !!script && script.getAttribute('data-trackers') === 'meta';
  var estiloPlano = !!script && script.getAttribute('data-estilo') === 'plano';

  function getChoice() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function setChoice(v) {
    try { localStorage.setItem(KEY, v); } catch (e) {}
  }

  // ─── GA4 e TikTok ────────────────────────────────────────────────
  // As filas normalmente já vêm da página; aqui só garantimos que existam.
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID);
  }
  if (!window.ttq) {
    !function (w, d, t) {
      w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie","holdConsent","revokeConsent","grantConsent"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js",o=n&&n.partner;ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=r,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};n=document.createElement("script");n.type="text/javascript",n.async=!0,n.src=r+"?sdkid="+e+"&lib="+t;e=document.getElementsByTagName("script")[0];e.parentNode.insertBefore(n,e)};
    }(window, document, 'ttq');
  }

  var analyticsLoaded = false;
  function loadAnalytics() {
    if (analyticsLoaded || onlyMeta) return;
    analyticsLoaded = true;
    var ga = document.createElement('script');
    ga.async = true;
    ga.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(ga);
    if (window.ttq && typeof window.ttq.load === 'function') {
      window.ttq.load(TIKTOK_ID);
      window.ttq.page();
    }
  }

  // ─── Meta Pixel ──────────────────────────────────────────────────
  var pixelLoaded = false;
  function loadPixel() {
    if (pixelLoaded) return;
    pixelLoaded = true;
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
    n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
    document,'script','https://connect.facebook.net/en_US/fbevents.js');
    fbq('set', 'autoConfig', false, PIXEL_ID);
    fbq('init', PIXEL_ID);
    fbq('track', 'PageView');
  }

  // Apaga os cookies da Meta, do GA4 e do TikTok ao recusar depois de ter aceitado.
  function clearTrackingCookies() {
    var host = location.hostname.replace(/^www\./, '');
    var names = ['_fbp', '_fbc', '_ga', '_ttp'];
    document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (/^_ga_/.test(n)) names.push(n);
    });
    names.forEach(function (name) {
      [host, '.' + host, ''].forEach(function (d) {
        document.cookie = name + '=; Max-Age=0; path=/' + (d ? '; domain=' + d : '');
      });
    });
  }

  // ─── ClicouLoja nos botões das lojas ─────────────────────────────
  function storeFor(a) {
    var href = a.getAttribute('href') || '';
    if (href.indexOf('apps.apple.com') !== -1) return 'ios';
    if (href.indexOf('play.google.com') !== -1 || /\/android\/?$/.test(href)) return 'android';
    // No in-app browser os links da App Store viram /download/ (ou "#" no
    // botão iOS da própria /download/): continuam sendo o botão da loja.
    if (a.id === 'btn-ios' || /\/download\/?(\?|$)/.test(href)) {
      var ua = navigator.userAgent || '';
      return /Android/i.test(ua) ? 'android' : 'ios';
    }
    return null;
  }

  document.addEventListener('click', function (ev) {
    if (!pixelLoaded || !ev.target.closest) return;
    var a = ev.target.closest('a');
    if (!a) return;
    var store = storeFor(a);
    if (store) { fbq('trackCustom', 'ClicouLoja', { store: store }); return; }
    if (/Criar meu plano gr[aá]tis/i.test(a.textContent || '')) {
      fbq('trackCustom', 'ClicouCriarPlano');
      // A troca de página cortaria o envio: espera 300 ms antes de abrir o quiz.
      // Só no clique normal (sem nova aba) e só com o pixel ativo (após o aceite).
      if (ev.button === 0 && !ev.metaKey && !ev.ctrlKey && !ev.shiftKey && !ev.altKey &&
          (!a.target || a.target === '_self') && a.href) {
        ev.preventDefault();
        var href = a.href;
        setTimeout(function () { location.href = href; }, 300);
      }
    }
  }, true);

  // ─── Faixa de cookies ────────────────────────────────────────────
  var CSS =
    '.tc-banner{position:fixed;left:16px;right:16px;bottom:16px;z-index:2147483000;' +
    'max-width:560px;margin:0 auto;padding:16px 18px;border-radius:18px;' +
    'background:rgba(10,26,24,0.97);border:1px solid rgba(237,251,107,0.22);' +
    'box-shadow:0 12px 40px rgba(0,0,0,0.45);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);' +
    'font-family:Manrope,Inter,system-ui,-apple-system,sans-serif;color:#F5F0E6;' +
    'display:flex;align-items:center;gap:16px;flex-wrap:wrap;' +
    'animation:tcUp .3s ease}' +
    '@keyframes tcUp{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}' +
    '.tc-text{flex:1 1 240px;margin:0;font-size:14px;line-height:1.5;color:rgba(245,240,230,0.8)}' +
    '.tc-text a{color:#EDFB6B;text-decoration:underline;text-underline-offset:3px}' +
    '.tc-actions{display:flex;gap:8px;flex:0 0 auto}' +
    '.tc-btn{font:inherit;font-size:14px;font-weight:700;padding:10px 18px;border-radius:50px;' +
    'cursor:pointer;border:1px solid transparent;transition:transform .18s,background .18s}' +
    '.tc-btn:hover{transform:translateY(-1px)}' +
    '.tc-btn:focus-visible{outline:2px solid #EDFB6B;outline-offset:2px}' +
    '.tc-accept{background:linear-gradient(135deg,#B5C904,#EDFB6B);color:#0A0A0A}' +
    '.tc-decline{background:rgba(255,255,255,0.06);border-color:rgba(255,255,255,0.14);color:#F5F0E6}' +
    '.tc-decline:hover{background:rgba(255,255,255,0.1)}' +
    '@media(max-width:480px){.tc-actions{width:100%}.tc-btn{flex:1}}';

  // Visual da /plano/: card branco, texto escuro, "Aceitar" lima e "Recusar" discreto.
  // Fica no rodapé; quando a barra fixa do botão aparece, sobe para ficar acima dela
  // (a /plano/ define --tc-acima com a altura da barra). Em tela baixa, se o botão do topo
  // ficaria embaixo da faixa, a /plano/ põe a classe tc-alto e a faixa vai para o alto da tela.
  var CSS_PLANO =
    '.tc-banner{position:fixed;left:12px;right:12px;z-index:40;max-width:420px;margin:0 auto;' +
    'bottom:calc(max(var(--tc-acima,0px),env(safe-area-inset-bottom,0px)) + 10px);transition:bottom .25s ease-out;' +
    'padding:12px 14px;border-radius:18px;background:#FFFFFF;border:1px solid #E8E2DD;' +
    'box-shadow:0 10px 30px rgba(14,26,29,.16);font-family:Inter,system-ui,-apple-system,sans-serif;color:#0E1A1D;' +
    'display:flex;align-items:center;gap:10px 14px;flex-wrap:wrap;animation:tcUp .3s ease}' +
    '@keyframes tcUp{from{transform:translateY(16px);opacity:0}to{transform:none;opacity:1}}' +
    '.tc-text{flex:1 1 220px;margin:0;font-size:13px;line-height:1.45;color:#3E4A4C}' +
    '.tc-text a{color:#0E1A1D;font-weight:600;text-decoration:underline;text-underline-offset:2px}' +
    '.tc-actions{display:flex;align-items:center;gap:6px;flex:0 0 auto;margin-left:auto}' +
    '.tc-btn{font:inherit;font-size:14px;font-weight:700;min-height:40px;padding:0 16px;border-radius:100px;cursor:pointer;border:0}' +
    '.tc-btn:focus-visible{outline:2px solid #7B3FF2;outline-offset:2px}' +
    '.tc-accept{background:#E2F408;color:#0E1A1D;padding:0 22px}' +
    '.tc-decline{background:transparent;color:#5F6B69;font-weight:600}' +
    '.tc-decline:hover{color:#0E1A1D}' +
    '.tc-alto .tc-banner{bottom:auto;top:calc(env(safe-area-inset-top,0px) + 78px)}' +
    '@media(min-width:900px){.tc-banner{left:24px;right:auto;bottom:24px}}' +
    '@media(prefers-reduced-motion:reduce){.tc-banner{animation:none;transition:none}}';

  var banner = null;
  function showBanner() {
    if (banner) return;
    var style = document.createElement('style');
    style.textContent = estiloPlano ? CSS_PLANO : CSS;
    document.head.appendChild(style);

    banner = document.createElement('div');
    banner.className = 'tc-banner';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Aviso de cookies');
    banner.innerHTML =
      (estiloPlano
        ? '<p class="tc-text">Usamos cookies para medir nossos anúncios. <a href="/privacidade/#pt-3">Privacidade</a></p>'
        : '<p class="tc-text">Usamos cookies para medir de onde vêm as visitas e melhorar nossos anúncios. ' +
          '<a href="/privacidade/#pt-3">Política de Privacidade</a></p>') +
      '<div class="tc-actions">' +
      '<button type="button" class="tc-btn tc-decline">Recusar</button>' +
      '<button type="button" class="tc-btn tc-accept">Aceitar</button>' +
      '</div>';
    banner.querySelector('.tc-accept').addEventListener('click', function () {
      setChoice('accepted');
      hideBanner();
      loadAnalytics();
      loadPixel();
    });
    banner.querySelector('.tc-decline').addEventListener('click', function () {
      setChoice('declined');
      hideBanner();
    });
    document.body.appendChild(banner);
  }
  function hideBanner() {
    if (banner) { banner.remove(); banner = null; }
  }

  // Usado pelo botão "Mudar minha escolha" da Política de Privacidade.
  window.tribboConsent = {
    reset: function () {
      var wasAccepted = getChoice() === 'accepted';
      try { localStorage.removeItem(KEY); } catch (e) {}
      if (wasAccepted) {
        clearTrackingCookies();
        location.reload(); // descarrega GA4, TikTok e Meta desta página
        return;
      }
      showBanner();
    }
  };

  // ─── Início ──────────────────────────────────────────────────────
  var choice = getChoice();
  if (choice === 'accepted') {
    loadAnalytics();
    loadPixel();
  } else if (choice !== 'declined' && bannerMode !== 'off') {
    var wantBanner = bannerMode === 'on' ||
      (bannerMode === 'inapp-only' && document.body.classList.contains('is-inapp'));
    if (wantBanner) showBanner();
  }
})();
