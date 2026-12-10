// QA ponta a ponta do /quiz2/ (control e v3), na previa local. PostHog, Supabase e Cakto presos no teste (nada sai).
// Uso: node quiz.mjs '<json do cenario>'  -> imprime uma linha JSON com o resultado.
import { chromium, webkit } from 'playwright';
import fs from 'node:fs';

const C = JSON.parse(process.argv[2] || '{}');
const cen = {
  engine: 'webkit', ua: 'ios_ig', w: 390, net: 'normal', variant: 'v3', perfil: 'P01', fault: 'none', nav: 'none', explore: false, ...C,
};
const UAS = {
  ios_ig: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22B83 Instagram 360.0.0.0 (iPhone14,5; iOS 18_1; pt_BR)',
  ios_fb: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22B83 [FBAN/FBIOS;FBAV/480.0.0;FBBV/1;FBDV/iPhone14,5;FBMD/iPhone;FBSN/iOS;FBSV/18.1;FBLC/pt_BR]',
  ios_safari: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  and_chrome: 'Mozilla/5.0 (Linux; Android 14; SM-A145M) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  and_ig: 'Mozilla/5.0 (Linux; Android 14; SM-A145M Build/UP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 Instagram 360.0.0.0 Android (34/14; 450dpi; 1080x2340; samsung; SM-A145M; a14; mt6769; pt_BR)',
  and_fb: 'Mozilla/5.0 (Linux; Android 14; SM-A145M Build/UP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/480.0.0.0;]',
};
const ALTURA = { 320: 568, 360: 740, 390: 844, 414: 896 };

// Perfis: sexo (f, m, x), objetivo, local, dor/condicao, cardapio, foco, alergia/alimento. pick: regex por tela.
const PERFIS = {
  P01: { sexo: 'f', goal: /emagrec|perder/i, equip: /completa/i, dor: false, cond: false, cardapio: /para mim|Monte meu/i, foco: /gl[uú]teo|pernas/i, alergia: null, naoCome: null },
  P02: { sexo: 'm', goal: /massa/i, equip: /pequena|condom/i, dor: true, cond: false, cardapio: /para mim|Monte meu/i, foco: /peito/i, alergia: /lactose/i, naoCome: /f[ií]gado/i },
  P03: { sexo: 'x', goal: /definir|manter/i, equip: /casa/i, dor: false, cond: true, cardapio: /mesmo monto/i, foco: null, alergia: null, naoCome: null },
  P04: { sexo: 'f', goal: /sa[uú]de/i, equip: /sem equipamento/i, dor: true, cond: true, cardapio: /nutricionista/i, foco: /abd/i, alergia: /gl[uú]ten/i, naoCome: /peixe/i },
  P05: { sexo: 'm', goal: /emagrec|perder/i, equip: /casa/i, dor: false, cond: false, cardapio: /nutricionista/i, foco: null, alergia: null, naoCome: /quiabo/i },
  P06: { sexo: 'f', goal: /massa/i, equip: /completa/i, dor: false, cond: false, cardapio: /mesmo monto/i, foco: /costas/i, alergia: /ovo/i, naoCome: null },
  P07: { sexo: 'x', goal: /emagrec|perder/i, equip: /sem equipamento/i, dor: true, cond: false, cardapio: /para mim|Monte meu/i, foco: null, alergia: null, naoCome: null },
  P08: { sexo: 'm', goal: /definir|manter/i, equip: /completa/i, dor: false, cond: true, cardapio: /para mim|Monte meu/i, foco: /ombro/i, alergia: /amendoim/i, naoCome: /berinjela/i },
  P09: { sexo: 'f', goal: /definir|manter/i, equip: /pequena|condom/i, dor: true, cond: false, cardapio: /nutricionista/i, foco: null, alergia: null, naoCome: /coentro/i },
  P10: { sexo: 'm', goal: /sa[uú]de/i, equip: /casa/i, dor: false, cond: false, cardapio: /mesmo monto/i, foco: null, alergia: /frutos/i, naoCome: null },
  P11: { sexo: 'x', goal: /massa/i, equip: /pequena|condom/i, dor: false, cond: false, cardapio: /para mim|Monte meu/i, foco: /pernas|gl[uú]teo/i, alergia: null, naoCome: /porco/i },
  P12: { sexo: 'f', goal: /emagrec|perder/i, equip: /casa/i, dor: false, cond: false, cardapio: /para mim|Monte meu/i, foco: null, alergia: null, naoCome: null, ritmo: /escolher minha data/i },
};
const P = PERFIS[cen.perfil];

const DEMO = !!cen.demo; // ?demo=1: nada sai para PostHog, Supabase, Meta ou Cakto
const res = { ...cen, ok: false, chegou_preco: false, passos: [], falhas: [], avisos: [], ofertas: {}, eventos_tela: 0, tempo_s: 0 };
const falha = (m) => { if (!res.falhas.includes(m)) res.falhas.push(m); };
const t0 = Date.now();

const br = await (cen.engine === 'webkit' ? webkit : chromium).launch();
const ctx = await br.newContext({ viewport: { width: cen.w, height: ALTURA[cen.w] || 780 }, hasTouch: true, deviceScaleFactor: 2, userAgent: UAS[cen.ua], ...(cen.engine === 'chromium' ? { isMobile: true } : {}) });
const p = await ctx.newPage();
const eventos = []; let leadCorpo = null; const ofertas = [];
const consoleErros = [];
p.on('pageerror', (e) => consoleErros.push('PAGEERROR ' + e.message));
p.on('console', (m) => { if (m.type() === 'error') consoleErros.push('CONSOLE ' + m.text()); });

// Rede presa no teste.
// AO_VIVO=1 (teste no ar, so com o OK do Roberto): o site de verdade, o PostHog e o web-lead do PROD de verdade (lead de
// teste com utm_source=teste e e-mail de teste do Resend, que nao chega em caixa nenhuma). A Cakto continua bloqueada e a ida
// ao checkout (web-lead-checkout) nao sai.
const AO_VIVO = process.env.AO_VIVO === '1';
// LEAD_PROD=1 (04/12/2026, so com o OK do Roberto): o site LOCAL, mas o cadastro vai ao web-lead do PROD de verdade (lead de
// teste com utm_source=teste e e-mail de teste do Resend). O PostHog fica preso no teste (os eventos so sao conferidos aqui).
const LEAD_PROD = process.env.LEAD_PROD === '1';
// LEAD_DEV=1 (07/12/2026): o site LOCAL com o funil no Supabase de DEV (AMBIENTE 'dev' no /js/funil.js e a CSP do quiz com o
// DEV): o cadastro vai ao web-lead do DEV de verdade. A Cakto e o web-lead-checkout continuam presos no teste.
const LEAD_DEV = process.env.LEAD_DEV === '1';
const DEV_URL = 'https://wqdxxdwplaoyirdirjif.supabase.co';
if (LEAD_DEV) {
  await p.route(/\/js\/funil\.js/, async (r) => { const resp = await r.fetch(); const t = (await resp.text()).replace("var AMBIENTE = 'prod';", "var AMBIENTE = 'dev';"); r.fulfill({ response: resp, body: t }); });
  await p.route((u) => u.pathname === '/quiz2/' || u.pathname === '/quiz2/index.html', async (r) => { const resp = await r.fetch(); const t = (await resp.text()).replace('connect-src https://us.i.posthog.com https://jllkcglzajmzqywyuswq.supabase.co', `connect-src https://us.i.posthog.com ${DEV_URL}`); r.fulfill({ response: resp, body: t }); });
}
const EMAIL = AO_VIVO || LEAD_PROD || LEAD_DEV ? (process.env.EMAIL_TESTE || 'delivered+val-v4@resend.dev') : 'carla.teste@exemplo.com';
await p.route(/posthog\.com/, (r) => { try { const j = JSON.parse(r.request().postData() || '{}'); if (j.event) eventos.push({ ev: j.event, t: Date.now(), pr: j.properties || {} }); } catch (e) { /* flags */ } if (AO_VIVO) return r.continue(); r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }); });
await p.route(/supabase\.co/, async (r) => {
  const u = r.request().url();
  if (AO_VIVO || LEAD_PROD || LEAD_DEV) {
    if (/web-lead-checkout/.test(u)) return r.fulfill({ status: 204, body: '' });
    if (/web-lead$/.test(u) && r.request().method() === 'POST') { try { leadCorpo = JSON.parse(r.request().postData()); } catch (e) { /* */ } const resp = await r.fetch(); try { res.lead_resposta = await resp.json(); } catch (e) { /* */ } return r.fulfill({ response: resp }); }
    return r.continue();
  }
  if (/web-lead-resume/.test(u) && cen.resumeAnswers) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ name: 'Carla Teste', email: 'carla.teste@exemplo.com', whatsapp: '11987654321', plan: 'anual', answers: cen.resumeAnswers, handoff_token: 'tok123' }) });
  // Cadastro com erro (500 nas duas tentativas) ou pendurado (sem resposta): o quiz precisa seguir para o preco.
  if (/web-lead$/.test(u) && ['leaderr', 'leadslow'].includes(cen.fault)) { try { leadCorpo = JSON.parse(r.request().postData()); } catch (e) { /* */ } }
  if (/web-lead$/.test(u) && cen.fault === 'leaderr') return r.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"server"}' });
  if (/web-lead$/.test(u) && cen.fault === 'leadslow') return new Promise((ok) => setTimeout(ok, 30000)).then(() => r.fulfill({ status: 200, body: '{}' }).catch(() => {}));
  if (/web-lead$/.test(u)) { try { leadCorpo = JSON.parse(r.request().postData()); } catch (e) { /* */ } return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ lead_id: '11111111-2222-3333-4444-555555555555', handoff_token: 'tok123', resume_token: 'x.0123456789abcdef' }) }); }
  return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
});
// 3G de verdade (so no Chromium, pelo DevTools): 750 kb/s de descida, 250 kb/s de subida e 300 ms de latencia.
if (cen.net === '3greal' && cen.engine === 'chromium') { const cdp = await ctx.newCDPSession(p); await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 300, downloadThroughput: 750 * 1024 / 8, uploadThroughput: 250 * 1024 / 8 }); }
// Video que nao carrega: a capa precisa ficar no lugar.
if (cen.fault === 'novideo') await p.route(/\.mp4(\?|$)/, (r) => r.abort());
// Cakto: 204 (o navegador nao sai da pagina) e o endereco fica anotado.
await p.route(/cakto\.com\.br/, (r) => { ofertas.push(r.request().url()); r.fulfill({ status: 204, body: '' }); });
// Rede: 3G (latencia em tudo e imagens mais lentas), imagens com 6 s, ou imagens que nao carregam.
if (cen.net === '3g') await p.route(/127\.0\.0\.1/, async (r) => { const img = /\.(webp|png|jpe?g|gif|svg)(\?|$)/.test(r.request().url()); await new Promise((ok) => setTimeout(ok, img ? 1500 : 400)); r.continue().catch(() => {}); });
if (cen.net === 'img6' || cen.fault === 'img6') await p.route(/\.(webp|png|jpe?g|gif|svg)(\?|$)/, async (r) => { await new Promise((ok) => setTimeout(ok, 6000)); r.continue().catch(() => {}); });
if (cen.fault === 'noimg') await p.route(/\.(webp|png|jpe?g|gif|svg)(\?|$)/, (r) => r.abort());

// Chave do V4 desligada (/js/funil.js, v4Caneta: false): o desfazer em 1 minuto.
// Serve o /js/funil.js com v4Caneta: false (o mesmo arquivo que iria ao ar).
if (cen.v4Desligado) await p.route(/\/js\/funil\.js(\?|$)/, async (r) => {
  const resp = await r.fetch(); const txt = await resp.text();
  if (!/v4Caneta: true/.test(txt)) throw new Error('funil.js sem v4Caneta: true');
  await r.fulfill({ response: resp, body: txt.replace('v4Caneta: true', 'v4Caneta: false') });
});
// O caneta.js so pode baixar no V4.
const baixouCaneta = [];
p.on('request', (r) => { if (/\/quiz2\/caneta\.(js|css)/.test(r.url())) baixouCaneta.push(r.url()); });

// ?demo=1: o funil.js troca o fetch por um que responde sozinho. O robo le os eventos antes dele (sem rede) e confere que
// nenhum pedido sai para o PostHog, o Supabase, a Meta ou a Cakto.
const saidas = [];
// Os GIFs publicos dos exercicios (Storage do Supabase, so leitura de imagem) nao contam: nao gravam nada.
p.on('request', (r) => { const u = r.url(); if (/posthog\.com|supabase\.co|facebook\.(com|net)|cakto\.com\.br/.test(u) && !/supabase\.co\/storage\/v1\/object\/public\//.test(u)) saidas.push(u.slice(0, 80)); });
if (DEMO) {
  await p.exposeFunction('__tfEv', (j) => { if (j && j.event) eventos.push({ ev: j.event, t: Date.now(), pr: j.properties || {} }); });
  await p.exposeFunction('__tfLead', (txt) => { try { leadCorpo = JSON.parse(txt); } catch (e) { /* */ } });
  await p.addInitScript(() => {
    const orig = window.fetch.bind(window); let alvo = orig; let dentro = false;
    const wrap = function (u, o) {
      const s = String((u && u.url) || u);
      try { if (/posthog/.test(s) && o && o.body) window.__tfEv(JSON.parse(o.body)); if (/web-lead$/.test(s) && o && o.body) window.__tfLead(o.body); } catch (e) { /* */ }
      if (dentro) return orig(u, o);
      dentro = true; try { return alvo(u, o); } finally { dentro = false; }
    };
    Object.defineProperty(window, 'fetch', { configurable: true, get: () => wrap, set: (v) => { alvo = v; } });
  });
}

// Falhas injetadas no navegador.
await p.addInitScript((fault) => {
  if (fault === 'skew') {
    // Todo quadro de animacao com horario 4 ms antes do pedido (o caso que travava a building).
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => { const pedido = performance.now(); return raf((t) => cb(Math.min(t, pedido - 4))); };
  }
  if (fault === 'timerthrow') {
    // Erro forcado: o 1o disparo de cada temporizador de tela (setTimeout com 200 ms ou mais, criado pelo quiz) da erro
    // em vez de rodar. A tela precisa ter outra saida (botao ou limite de tempo).
    // Em cada tela, o 1o temporizador (200 ms ou mais) que DISPARA da erro em vez de rodar; os outros rodam normal.
    // A tela atual vem do proprio evento de tela vista (lido no fetch para o PostHog, que esta preso no teste).
    const st = window.setTimeout.bind(window);
    const f0 = window.fetch.bind(window);
    window.__tela = null; const falhou = new Set();
    window.fetch = (u, o) => { try { if (/posthog/.test(String(u)) && o && o.body) { const j = JSON.parse(o.body); if (j.event === 'web_quiz_step_viewed') window.__tela = j.properties.step_name + '#' + Math.random(); } } catch (e) { /* */ } return f0(u, o); };
    window.setTimeout = (fn, ms, ...r) => {
      if (typeof fn !== 'function' || !(ms >= 200)) return st(fn, ms, ...r);
      return st(() => {
        const tela = window.__tela;
        if (tela && !falhou.has(tela)) { falhou.add(tela); throw new Error('falha forcada no temporizador ' + ms + 'ms em ' + tela.split('#')[0]); }
        return fn(...r);
      }, ms);
    };
  }
}, cen.fault);

const base = AO_VIVO ? 'https://tribbofit.com.br/plano/' : `http://127.0.0.1:${process.env.PORTA || 8765}/quiz2/`;
// V4 (ramo da caneta): ?quiz_v4=1. cen.entrada 'anuncio': campanha com "caneta". cen.ref: codigo de indicacao no link.
const V4 = cen.variant === 'v4';
const tipoV3 = cen.variant === 'v3' || V4; // telas do v3 (o V4 e o v3 com o ramo da caneta)
// 02/12/2026 (no ar): o anuncio de caneta abre o V4 sozinho, sem ?quiz_v4=1 (o caminho real). O link do e-mail de quem veio
// dele traz publico=caneta. ?quiz_v4=1 so nos casos fora do anuncio (teste do V4 sem caneta).
const resumeCaneta = !!(cen.resumeAnswers && cen.resumeAnswers.entryPath === 'caneta_anuncio');
const viaLink = V4 && (cen.entrada === 'anuncio' && !cen.resumeAnswers || resumeCaneta);
const extraV4 = V4 ? `${viaLink ? (resumeCaneta ? '&publico=caneta' : '') : '&quiz_v4=1'}${cen.ref ? `&ref=${cen.ref}` : ''}${cen.semApp ? '&v4_app=0' : ''}` : '';
// V4: so o anuncio de caneta (campanha com "caneta") muda alguma coisa; o resto e o v3. cen.campanha: forca a campanha
// (a chave v4Caneta desligada com campanha de caneta tem de dar o funil de hoje).
const campanha = cen.campanha || (V4 && cen.entrada === 'anuncio' ? 'teste_caneta_qa' : 'teste_qa');
const urlBase = cen.resumeAnswers ? `${base}?retomar=11111111-2222-3333-4444-555555555555.0123456789abcdef&utm_source=teste&quiz_v3=${tipoV3 ? 1 : 0}${extraV4}`
  : `${base}?quiz_v3=${tipoV3 ? 1 : 0}&utm_source=teste&utm_campaign=${campanha}${extraV4}`;
// Teste A/B da entrada da caneta (04/12/2026, caneta/ir.js): cen.lp 'direto' ou 'pagina' entra por /caneta/ com o lado ja
// guardado no navegador (como se o sorteio tivesse dado esse lado), com utm_* e fbclid; 'pagina' toca no botao do topo.
const FBCLID = cen.lp ? `IwTESTE_${cen.lp}_${Date.now().toString(36)}` : null;
const urlLp = cen.lp ? `http://127.0.0.1:${process.env.PORTA || 8765}/caneta/?utm_source=teste&utm_medium=teste_lp&utm_campaign=teste_caneta_lp&utm_content=lado_${cen.lp}&utm_term=t1&fbclid=${FBCLID}` : null;
if (cen.lp) await ctx.addInitScript((lado) => { try { if (location.pathname.startsWith('/caneta/') && !localStorage.getItem('tf_caneta_lp')) localStorage.setItem('tf_caneta_lp', lado); } catch (e) { /* */ } }, cen.lp);
// Embaixadores (07/12/2026): cen.embUrl = caminho e query de entrada (ex.: '/c/teste/?utm_source=teste'), a partir da previa
// local; cen.embEsperado = apelido que tem de ir para a Cakto (null = nenhum affiliate); cen.embGuardado = apelido ja guardado
// no navegador (visita anterior), com cen.embIdadeDias de idade.
// A lista do site fica de fora: o robo usa a sua (fixtures/embaixadores_teste.json, codigos falsos) no lugar do
// /js/embaixadores.js e uma pagina /c/APELIDO/ montada aqui (a do site so existe para quem esta na lista).
const EMB_TESTE = 'embaixadores' in cen || 'embEsperado' in cen;
const EMB_LISTA = JSON.parse(fs.readFileSync(new URL('./fixtures/embaixadores_teste.json', import.meta.url), 'utf8')).embaixadores;
if (EMB_TESTE) {
  const mapa = Object.fromEntries(EMB_LISTA.map((e) => [e.apelido, { mensal: e.mensal, anual: e.anual }]));
  await ctx.route(/\/js\/embaixadores\.js/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: `window.TF_EMBAIXADORES = ${JSON.stringify(mapa)};` }));
  await ctx.route(/\/c\/[a-z0-9-]+\/?(\?|$)/, (r) => { const ap = new URL(r.request().url()).pathname.split('/')[2]; if (!mapa[ap]) return r.fulfill({ status: 404, body: 'nao achei' }); r.fulfill({ status: 200, contentType: 'text/html', body: `<!DOCTYPE html><html><head><script src="/c/ir.js" data-emb="${ap}"></script></head><body></body></html>` }); });
}
// Links curtos do organico (10/12/2026, /reels/ e /tiktok/): cen.curto = { url, utm }; utm = o que tem de chegar ao lead e a Cakto.
const urlCurto = cen.curto ? `http://127.0.0.1:${process.env.PORTA || 8765}${cen.curto.url}` : null;
const urlEmb = cen.embUrl ? `http://127.0.0.1:${process.env.PORTA || 8765}${cen.embUrl}` : null;
if (cen.embGuardado) await ctx.addInitScript(([ap, dias]) => { try { if (!sessionStorage.getItem('__emb')) { sessionStorage.setItem('__emb', '1'); localStorage.setItem('tf_emb', JSON.stringify({ emb: ap, em: Date.now() - dias * 864e5 })); } } catch (e) { /* */ } }, [cen.embGuardado, cen.embIdadeDias || 0]);
const url = urlCurto ? urlCurto : urlEmb ? urlEmb : urlLp ? urlLp : DEMO ? `${base}?demo=1${cen.demoCaneta ? '&publico=caneta' : ''}${tipoV3 && !cen.demoCaneta ? '&quiz_v3=1' : ''}` : urlBase;

const atual = () => { const v = eventos.filter((e) => e.ev === 'web_quiz_step_viewed'); return v.length ? v[v.length - 1].pr.step_name : null; };
const nViews = () => eventos.filter((e) => e.ev === 'web_quiz_step_viewed').length;
const textoRuim = async () => p.evaluate(() => {
  const t = (document.querySelector('#scroll') || document.body).innerText + '\n' + ((document.querySelector('#foot') || {}).innerText || '') + '\n' + ((document.querySelector('.sheet-wrap') || {}).innerText || '');
  const m = t.match(/\bundefined\b|\bNaN\b|\bnull\b|\{[a-zA-Z_]+\}/);
  return m ? t.slice(Math.max(0, m.index - 50), m.index + 30).replace(/\s+/g, ' ') : null;
});
const clica = async (el) => { try { await el.scrollIntoViewIfNeeded({ timeout: 2000 }); await el.click({ timeout: 3000 }); return true; } catch (e) { return false; } };
const segura = async (sel, ms) => { const el = await p.$(sel); if (!el) return false; await el.scrollIntoViewIfNeeded(); const b = await el.boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.waitForTimeout(ms); await p.mouse.up(); return true; };
const footBtn = async () => { const b = await p.$('#foot .btn:not([disabled])'); return b; };
async function opcoes() {
  return p.$$eval('#scroll .opt, #scroll .compact, #scroll .shape-card, #scroll .capa-card', (els) => els.map((e, i) => ({ i, txt: e.innerText.replace(/\s+/g, ' ').trim(), sel: e.getAttribute('aria-checked') === 'true' || e.classList.contains('sel'), multi: e.getAttribute('role') === 'checkbox' })));
}
async function marca(re) {
  const els = await p.$$('#scroll .opt, #scroll .compact, #scroll .shape-card, #scroll .capa-card');
  for (const el of els) {
    const txt = (await el.innerText()).replace(/\s+/g, ' ').trim();
    if (re.test(txt)) { const s = await el.getAttribute('aria-checked'); if (s !== 'true') await clica(el); return true; }
  }
  return false;
}

// Escolhas por tela (pelo texto da opcao). Sem regra: a primeira opcao.
function escolhas(step) {
  switch (step) {
    case 'goal': return [P.goal];
    case 'gender': return [P.sexo === 'f' ? /feminino|mulher/i : P.sexo === 'm' ? /masculino|homem/i : /prefiro/i];
    case 'equipment': return [P.equip];
    case 'nutritionist': return [P.cardapio];
    case 'focus': return P.foco ? [P.foco] : [/nenhum|equilibr|todo|corpo todo|sem foco|n[aã]o/i];
    case 'allergies': return P.alergia ? [P.alergia] : [/n[aã]o tenho|nenhuma/i];
    case 'dislikes': return P.naoCome ? [P.naoCome] : [/como de tudo|nenhum/i];
    case 'pace': return P.ritmo ? [/moderado/i] : [/moderado/i];
    case 'plan_setup': return [/monte para mim/i];
    case 'health': return P.cond ? [/hipertens|press[aã]o|diabet/i] : [/nenhuma/i];
    case 'pain': {
      const r = [];
      if (tipoV3) { if (P.dor) r.push(/sinto dor/i, /joelho/i); if (P.cond) r.push(/condi[cç][aã]o de sa[uú]de/i, /hipertens|press[aã]o|diabet/i); if (!r.length) r.push(/nenhuma$/i); return r; }
      return P.dor ? [/sim/i, /joelho/i] : [/n[aã]o$|nenhuma$/i];
    }
    case 'diet': return [/como de tudo|onív|omn/i];
    // V4 (anuncio de caneta): a dificuldade do tratamento e o "alem da caneta" pelo cenario.
    case 'caneta_dificuldade': return cen.desafio ? [new RegExp(cen.desafio, 'i')] : [];
    case 'caneta_alem': return cen.alem ? [new RegExp(cen.alem, 'i')] : [];
    case 'caneta_abandono': return cen.abandono ? [new RegExp(cen.abandono, 'i')] : [];
    case 'caneta_evento': return [cen.evento ? new RegExp(cen.evento, 'i') : /n[aã]o tenho/i];
    case 'caneta_momento': return [cen.caneta === 'vai' ? /ainda n[aã]o comecei/i : /j[aá] estou aplicando/i];
    case 'caneta_remedio': return [cen.remedio ? new RegExp(cen.remedio, 'i') : /mounjaro/i];
    // Manipulado e Outro nao tem doses na lista: sem dose da lista, "Ainda nao sei".
    case 'caneta_dose': return cen.dose === 'naosei' ? [/ainda n[aã]o sei/i] : cen.dose === 'pers' ? [/dose personalizada/i] : [/^(5|0,5|7|1,2|1,5) mg$|^ainda n[aã]o sei$/i]; // uma escolha so: a dose da lista (vem antes) ou "Ainda nao sei"
    case 'caneta_frequencia': return cen.freqOutro ? [/^outro$/i] : [];
    case 'main_difficulty': return cen.dificuldade ? [new RegExp(cen.dificuldade, 'i')] : [];
    case 'caneta_preocupacoes': return (cen.preoc || ['massa magra', 'recuperar o peso']).map((x) => new RegExp(x, 'i'));
    default: return [];
  }
}

const SHOT_STEPS = ['caneta_evento', 'caneta_evento_data', 'prova_social', 'caneta_momento', 'caneta_remedio', 'caneta_dose', 'caneta_frequencia', 'caneta_dia', 'caneta_dificuldade', 'caneta_solucao', 'gender', 'weight', 'caneta_inicio', 'caneta_peso_inicio',
  'caneta_projecao', 'caneta_preocupacoes', 'caneta_preocupacoes_info', 'caneta_abandono', 'caneta_abandono_info', 'caneta_antes_depois', 'target_weight', 'building', 'caneta_transicao', 'caneta_alem', 'caneta_resolvido', 'training_summary', 'food_summary',
  'caneta_vitrine', 'building', 'plan_summary', 'price_reveal'];
let ultimoPrint = null;
const vistos = []; let preso = 0; let ultimo = null; let desdeMudou = Date.now(); let voltou = false, recarregou = false;
const feitos = new Set(); // navegacao extra do V4 (uma vez por tela)
const midiaVista = new Set();
// Midia do celular (video do app ou capa): 'video' (tocando ou com dados), 'capa' (imagem carregada), 'carregando' ou 'vazio'.
const midia = () => p.evaluate(() => {
  const cel = document.querySelector('#scroll .k4-cel'); if (!cel) return 'sem-celular';
  const v = cel.querySelector('video'); const i = cel.querySelector('img');
  if (v) return v.readyState >= 2 ? 'video' : v.error ? 'video-erro' : 'carregando';
  if (i) return i.complete && i.naturalWidth > 0 ? 'capa' : 'vazio';
  return 'vazio';
});
const LIMITE_TELA = 15000;
try {
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  if (cen.lp) {
    if (cen.lp === 'pagina') {
      await p.waitForSelector('#cta-topo', { timeout: 15000 });
      res.lp_pagina_visivel = await p.evaluate(() => getComputedStyle(document.documentElement).visibility !== 'hidden' && !!document.querySelector('.hero h1'));
      res.lp_href_botao = await p.$eval('#cta-topo', (a) => a.getAttribute('href'));
      await p.waitForTimeout(600);
      await p.click('#cta-topo');
    }
    await p.waitForURL(/\/quiz2\//, { timeout: 20000 });
    res.lp_url_quiz = p.url().replace(/^https?:\/\/[^/]+/, '');
  }
  for (let volta = 0; volta < 400; volta++) {
    if (Date.now() - t0 > 420000) { falha('tempo total acima de 7 min'); break; }
    await p.waitForTimeout(450);
    const step = atual();
    if (!step) {
      // Tela inicial do HTML (#pre-obj) antes do app.js: espera o app desenhar.
      if (Date.now() - t0 > 30000) { falha('quiz nao abriu em 30 s'); break; }
      continue;
    }
    const n = nViews();
    if (step !== ultimo || n !== preso) { ultimo = step; preso = n; desdeMudou = Date.now(); vistos.push(step); const ruim = await textoRuim(); if (ruim) falha(`texto ruim em ${step}: "${ruim}"`); }
    if (Date.now() - desdeMudou > 45000) { falha(`travou em ${step} (45 s sem mudar)`); break; }
    // Prints (so com SHOTS=<pasta>, para revisao): cada tela nova ou alterada do V4 na 1a vez que aparece.
    if (process.env.SHOTS && step !== ultimoPrint && SHOT_STEPS.includes(step)) {
      ultimoPrint = step; await p.waitForTimeout(step === 'building' ? 350 : 1100);
      const nome = `${process.env.SHOTS}/${cen.w}_${cen.tag || 'v4'}_${String(vistos.filter((x) => x !== step).length).padStart(2, '0')}_${step}`;
      await p.screenshot({ path: `${nome}.png` });
      // Resumo: o card da caneta, abaixo da dobra.
      if (step === 'plan_summary') { const c = await p.$('.k4-resumo-caneta'); if (c) { await c.scrollIntoViewIfNeeded(); await p.waitForTimeout(400); await p.screenshot({ path: `${nome}_caneta.png` }); await p.$eval('#scroll', (x) => { x.scrollTop = 0; }).catch(() => {}); } }
      if (step === 'caneta_remedio' || step === 'caneta_preocupacoes_info') { await p.$eval('#scroll', (x) => { x.scrollTop = x.scrollHeight; }).catch(() => {}); await p.waitForTimeout(400); await p.screenshot({ path: `${nome}_fim.png` }); await p.$eval('#scroll', (x) => { x.scrollTop = 0; }).catch(() => {}); }
    }
    // V4: o video do app (solucao e resolvido) toca ou fica a capa; nunca o celular vazio.
    if (V4 && ['caneta_solucao', 'caneta_resolvido'].includes(step) && !midiaVista.has(step)) {
      midiaVista.add(step);
      let m = await midia();
      for (let k = 0; k < 16 && (m === 'carregando' || m === 'video-erro'); k++) { await p.waitForTimeout(500); m = await midia(); }
      res.midia = { ...(res.midia || {}), [step]: m };
      if (m !== 'sem-celular') {
        if (cen.fault === 'novideo' && m !== 'capa') falha(`${step}: video falhou e a capa nao ficou (${m})`);
        if (cen.fault !== 'novideo' && cen.fault !== 'noimg' && !['video', 'capa'].includes(m)) falha(`${step}: video nao carregou (${m})`);
      }
    }
    // V4: voltar com o botao do celular (historico do navegador), recarregar e abrir o link de novo, no bloco da caneta.
    if (V4 && cen.nav === 'voltarCelular' && step === 'caneta_dose' && !feitos.has('voltar')) {
      feitos.add('voltar'); await p.goBack().catch(() => {}); await p.waitForTimeout(1200);
      if (!/\/quiz2\//.test(p.url())) falha(`botao voltar saiu do quiz (${p.url()})`);
      else if (atual() !== 'caneta_remedio') falha(`botao voltar em caneta_dose foi para ${atual()}`);
      continue;
    }
    if (V4 && cen.nav === 'recarregarCaneta' && ['caneta_dose', 'caneta_preocupacoes_info', 'caneta_resolvido'].includes(step) && !feitos.has(step)) {
      feitos.add(step); await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2500);
      if (atual() !== step) falha(`recarregar em ${step} voltou para ${atual()}`);
      continue;
    }
    if (V4 && cen.nav === 'reabrir' && step === 'caneta_projecao' && !feitos.has('reabrir')) {
      feitos.add('reabrir'); await p.goto(url, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2500);
      res.reabriu_em = atual();
      continue;
    }
    if (step === 'price_reveal') {
      await p.waitForTimeout(1500);
      // Prints do preco: o codigo de indicacao aberto e as fontes abertas.
      if (process.env.SHOTS) {
        const pre = `${process.env.SHOTS}/${cen.w}_${cen.tag || 'v4'}_preco`;
        await p.screenshot({ path: `${pre}_topo.png` });
        await p.$eval('#scroll', (x) => { x.scrollTop = x.scrollHeight; }).catch(() => {}); await p.waitForTimeout(500); await p.screenshot({ path: `${pre}_fim.png` });
        await p.$eval('#scroll', (x) => { x.scrollTop = 0; }).catch(() => {}); await p.waitForTimeout(300);
        const ref = await p.$('.k4-ref-link');
        if (ref) { await ref.scrollIntoViewIfNeeded(); await ref.click(); await p.waitForTimeout(500); await p.screenshot({ path: `${pre}_codigo.png` }); await p.$eval('#scroll', (x) => { x.scrollTop = 0; }).catch(() => {}); }
        // "O que voce recebe no app", com o controle da caneta.
        const rec = await p.$('text=Controle da caneta');
        if (rec) { await rec.scrollIntoViewIfNeeded(); await p.$eval('#scroll', (x) => { x.scrollTop += 120; }).catch(() => {}); await p.waitForTimeout(400); await p.screenshot({ path: `${pre}_recebe.png` }); await p.$eval('#scroll', (x) => { x.scrollTop = 0; }).catch(() => {}); }
        const f = await p.$('.k4-fontes-preco summary');
        if (f) { await f.scrollIntoViewIfNeeded(); await f.click(); await p.waitForTimeout(400); await p.$eval('.k4-fontes-preco', (x) => x.scrollIntoView({ block: 'center' })); await p.waitForTimeout(300); await p.screenshot({ path: `${pre}_fontes.png` }); }
        await p.$eval('#scroll', (x) => { x.scrollTop = Math.round(innerHeight * 0.75); }).catch(() => {}); await p.waitForTimeout(400); await p.screenshot({ path: `${pre}_meio.png` });
        await p.$eval('#scroll', (x) => { x.scrollTop = 0; }).catch(() => {}); await p.waitForTimeout(300);
      }
      break;
    }

    // Navegacao extra: voltar e trocar resposta; recarregar no meio.
    if (cen.nav === 'voltar' && !voltou && step === 'activity') {
      voltou = true;
      for (let k = 0; k < 3; k++) { await p.click('#back').catch(() => {}); await p.waitForTimeout(700); }
      continue;
    }
    if (cen.nav === 'recarregar' && !recarregou && step === 'sleep') { recarregou = true; await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1500); continue; }

    // Folha aberta (confirmacao de valor incomum, aviso de condicao): confirma.
    const folha = await p.$('.sheet-wrap .sheet-actions .btn');
    if (folha) { await clica(folha); continue; }

    const telaParadaMs = Date.now() - desdeMudou;
    if (step === 'name') { if (!(await p.$('#nome'))) continue; await p.fill('#nome', 'Carla Teste'); const b = await footBtn(); if (b) await clica(b); continue; }
    if (step === 'birth_date') { const i = await p.$('input.date'); if (i) { await i.fill(''); await i.type('10051992'); } const b = await footBtn(); if (b) await clica(b); continue; }
    if (step === 'capa') {
      if (P.sexo === 'x') { const b = await p.$('.capa-prefiro'); if (b) await clica(b); }
      else if (telaParadaMs > 2500) { const s = await p.$('#scroll .capa-card[aria-checked="true"]'); if (s) await clica(s); else await marca(P.sexo === 'f' ? /mulher/i : /homem/i); }
      else await marca(P.sexo === 'f' ? /mulher/i : /homem/i);
      await p.waitForTimeout(1800); continue;
    }
    if (step === 'commitment') {
      if (await p.$('.comb-btn:not([disabled])')) { await segura('.comb-btn', 1800); await p.waitForTimeout(1500); continue; }
      if (await p.$('.hold-circle')) { await segura('.hold-circle', 2900); await p.waitForTimeout(2200); continue; }
      continue;
    }
    if (step === 'lead_form') {
      if (!(await p.$('#f-email'))) continue;
      await p.fill('#f-nome', 'Carla Teste'); await p.fill('#f-email', EMAIL); await p.fill('#f-whats', '11987654321');
      const cbs = await p.$$('.lead-cb');
      for (const k of [0, 1]) if (cbs[k] && (await cbs[k].getAttribute('aria-checked')) !== 'true') await clica(cbs[k]);
      const b = await footBtn(); if (b) await clica(b);
      await p.waitForTimeout(2500); continue;
    }
    // V4: campos da dose personalizada, dos dias e da data do inicio.
    if (step === 'caneta_dose' && cen.dose === 'pers') { const c = await p.$('#k4-dose'); if (!c) { await marca(/dose personalizada/i); await p.waitForTimeout(300); continue; } await c.fill('0,75'); if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${cen.w}_${cen.tag || 'v4'}_campo_dose.png` }); const b = await footBtn(); if (b) await clica(b); await p.waitForTimeout(500); continue; }
    if (step === 'caneta_frequencia' && cen.freqOutro) { const c = await p.$('#k4-dias'); if (!c) { await marca(/^outro$/i); await p.waitForTimeout(300); continue; } await c.fill('10'); if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${cen.w}_${cen.tag || 'v4'}_campo_dias.png` }); const b = await footBtn(); if (b) await clica(b); await p.waitForTimeout(500); continue; }
    // V4: data especial daqui a 60 dias.
    if (step === 'caneta_evento_data' && cen.semData) { const l = p.getByRole('button', { name: /ainda n[aã]o sei a data/i }); if (await l.count()) await clica(l.first()); else falha('sem a saida "Ainda nao sei a data"'); await p.waitForTimeout(500); continue; }
    if (step === 'caneta_evento_data') { const d = new Date(Date.now() + 60 * 864e5); const t = `${String(d.getDate()).padStart(2, '0')}${String(d.getMonth() + 1).padStart(2, '0')}${d.getFullYear()}`; const i = await p.$('input.date'); if (i) { await i.fill(''); await i.type(t); } const b = await footBtn(); if (b) await clica(b); await p.waitForTimeout(500); continue; }
    if (step === 'caneta_inicio') { const i = await p.$('input.date'); if (i) { await i.fill(''); await i.type('15032026'); } const b = await footBtn(); if (b) await clica(b); await p.waitForTimeout(500); continue; }
    if (['building', 'plan_summary_wait'].includes(step)) { if (telaParadaMs > LIMITE_TELA) falha(`${step} nao avancou sozinha em 15 s`); continue; }

    // Generico: marca as escolhas do perfil; sem escolha marcada, a primeira opcao; depois o botao.
    const ops = await opcoes();
    if (ops.length) {
      const quer = escolhas(step);
      for (const re of quer) { await marca(re); await p.waitForTimeout(250); if (atual() !== step) break; }
      if (atual() !== step) continue;
      // Cada grupo de opcoes (ex.: nivel e tempo de treino na mesma tela) precisa de uma marcada.
      const grupos = await p.$$('#scroll .opts, #scroll .shape-grade, #scroll .compact-grid');
      for (const g of (step === 'pain' ? [] : grupos)) {
        if (atual() !== step) break;
        const temSel = await g.$('[aria-checked="true"], .sel');
        if (temSel) continue;
        if ((await g.getAttribute('class')).includes('compact-grid')) continue; // regioes so com a dor marcada (ja pelo perfil)
        const prim = await g.$('.opt, .shape-card');
        if (prim) { await clica(prim); await p.waitForTimeout(600); }
      }
      if (atual() !== step) continue;
    }
    const b = await footBtn();
    if (b) { await clica(b); continue; }
    // Opcao ja marcada e a tela parada (o avanco de um toque nao saiu): toca de novo na marcada, como a pessoa faria.
    if (ops.length && telaParadaMs > 2500) { const s = await p.$('#scroll .opt[aria-checked="true"], #scroll .shape-card[aria-checked="true"], #scroll .capa-card[aria-checked="true"]'); if (s) { await clica(s); continue; } }
    // Sem botao e sem opcao: tela que avanca sozinha.
    if (telaParadaMs > LIMITE_TELA) falha(`${step} sem saida: sem botao e nao avancou em 15 s`);
  }
  res.passos = vistos;
  res.passos_todos = [...new Set(vistos)];
  res.telas_ate_preco = eventos.filter((e) => e.ev === 'web_quiz_step_viewed').map((e) => e.pr.step_name).filter((x, i, l) => l.indexOf(x) === i).length;
  res.chegou_preco = atual() === 'price_reveal';
  if (!res.chegou_preco) falha(`nao chegou ao preco (parou em ${atual()})`);

  // Preco: o botao visivel sem rolar e a oferta de cada plano.
  if (res.chegou_preco) {
    const ruim = await textoRuim(); if (ruim) falha(`texto ruim no preco: "${ruim}"`);
    const vis = await p.evaluate(() => {
      const b = [...document.querySelectorAll('#scroll .fx-cta .btn, #foot .btn')].find((x) => x.offsetParent);
      if (!b) return { ok: false, motivo: 'sem botao' };
      const r = b.getBoundingClientRect(); return { ok: r.top >= 0 && r.bottom <= innerHeight, bottom: Math.round(r.bottom), h: innerHeight, scroll: (document.querySelector('#scroll') || {}).scrollTop };
    });
    if (!vis.ok) falha(`botao do preco fora da tela sem rolar (${JSON.stringify(vis)})`);
    if (DEMO) {
      const btn = await p.$('#scroll .fx-cta .btn');
      if (btn) { await clica(btn); await p.waitForTimeout(800); }
      const aviso = await p.$eval('#tf-demo-aviso', (e) => e.innerText).catch(() => null);
      if (!aviso || !/Modo demonstra[cç][aã]o: aqui abriria o pagamento/.test(aviso)) falha('demo: sem o aviso no lugar do pagamento');
      if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${cen.w}_${cen.tag || 'demo'}_aviso.png` });
    }
    // 04/12/2026: so mensal (em cima) e anual (embaixo, marcado); sem trimestral em nenhuma tela de preco.
    if (!DEMO) {
      const ordem = await p.$$eval('#scroll .fx-planos', (gs) => gs.map((g) => [...g.querySelectorAll('.fx-plano[data-plano]')].map((e) => e.dataset.plano + (e.classList.contains('sel') ? '*' : '')).join(',')));
      res.planos_ordem = ordem;
      const esperada = cen.cupom ? 'mensal*,anual' : 'mensal,anual*';
      if (!ordem.length || ordem.some((o) => o !== esperada)) falha(`preco: planos ${JSON.stringify(ordem)} (esperado ${esperada})`);
      if (/trimestral|a cada 3 meses|89,90/i.test(await p.$eval('#scroll', (e) => e.innerText))) falha('preco: ainda aparece o trimestral');
    }
    // 04/12/2026: botao de pagar 'Ativar meu plano agora' (topo e fim), em uma linha.
    if (!DEMO && !cen.cupom) {
      const bts = await p.$$eval('#scroll .fx-cta .btn', (bs) => bs.map((b) => { const cs = getComputedStyle(b); const r = document.createRange(); r.selectNodeContents(b); const linhas = r.getClientRects().length; return { t: b.textContent.trim(), linhas, w: Math.round(b.getBoundingClientRect().width), sw: b.scrollWidth, cw: b.clientWidth }; }));
      res.botoes_pagar = bts;
      if (!bts.length || bts.some((b) => b.t !== 'Ativar meu plano agora' || b.linhas !== 1 || b.sw > b.cw)) falha(`preco: botao de pagar ${JSON.stringify(bts)}`);
    }
    for (const plano of DEMO ? [] : ['anual', 'mensal']) {
      const n0 = ofertas.length;
      const card = await p.evaluateHandle((pl) => {
        const nomes = { anual: /anual/i, mensal: /mensal/i };
        return [...document.querySelectorAll('.fx-planos [role=radio], .fx-planos .fx-plano')].find((e) => nomes[pl].test(e.innerText)) || null;
      }, plano);
      const el = card.asElement();
      if (!el) { falha(`preco sem o plano ${plano}`); continue; }
      await clica(el); await p.waitForTimeout(300);
      const btn = await p.$('#scroll .fx-cta .btn');
      if (!btn) { falha('preco sem botao de compra'); break; }
      await clica(btn); await p.waitForTimeout(1200);
      res.ofertas[plano] = ofertas.length > n0 ? ofertas[ofertas.length - 1].split('?')[0].split('/').pop() : null;
      if (ofertas.length > n0) (res.cakto_urls = res.cakto_urls || {})[plano] = ofertas[ofertas.length - 1];
      if (process.env.URL_CAKTO && plano === 'anual' && ofertas.length > n0) res.url_cakto_anual = ofertas[ofertas.length - 1];
      await p.evaluate(() => window.scrollTo(0, 0)); await p.$eval('#scroll', (s) => { s.scrollTop = 0; }).catch(() => {});
    }
    // 04/12/2026: anual de volta a R$ 99,90 na oferta 4ygww7e (de 01/12 a 04/12, 3apmxus, R$ 129,90).
    const ESPERADO = { anual: '4ygww7e', mensal: '6fxjnt9' };
    // Valores na tela do preco (sem cupom): anual 99,90 com 229,90 riscado, R$ 0,27 por dia e economia de R$ 130; mensal e
    // mensal igual. Nada de 129,90 ou 0,36 sobrando.
    if (!DEMO && !cen.cupom) {
      const t = await p.evaluate(() => { const c = [...document.querySelectorAll('#scroll .fx-plano[data-plano]')]; const tx = (k) => (c.find((e) => e.dataset.plano === k) || {}).innerText || ''; return { anual: tx('anual').replace(/\s+/g, ' '), mensal: tx('mensal').replace(/\s+/g, ' '), trimestral: tx('trimestral').replace(/\s+/g, ' '), tudo: document.querySelector('#scroll').innerText }; });
      res.preco_tela = { anual: t.anual, mensal: t.mensal };
      if (!/99,90/.test(t.anual) || !/229,90/.test(t.anual) || !/0,27/.test(t.anual) || !/130/.test(t.anual)) falha(`preco: cartao do anual sem 99,90/229,90/0,27/130: ${t.anual}`);
      if (!/39,90/.test(t.mensal)) falha(`preco: mensal mudou: ${t.mensal}`);
      if (/129,90|0,36|R\$\s?100\b/.test(t.tudo)) falha('preco: sobrou valor do anual de R$ 129,90 na tela');
    }
    if (!DEMO) for (const [k, v] of Object.entries(ESPERADO)) if (res.ofertas[k] !== v) falha(`oferta ${k}: ${res.ofertas[k]} (esperado ${v})`);
  }
} catch (e) {
  falha('erro do robo: ' + String(e.message).split('\n')[0]);
}

// Eventos: toda tela vista com o quiz_variant certo.
const views = eventos.filter((e) => e.ev === 'web_quiz_step_viewed');
res.eventos_tela = views.length;
const esperadoVar = cen.resumeAnswers ? null : cen.variant;
// V4: todo evento com ramo, e nenhum valor da caneta (remedio, dose, momento) nos eventos.
if (V4) {
  const semRamo = eventos.filter((e) => /^web_quiz/.test(e.ev) && !['sem_caneta', 'caneta_anuncio'].includes(e.pr.ramo));
  if (semRamo.length) falha(`evento V4 sem ramo: ${[...new Set(semRamo.map((e) => e.ev))].join(',')}`);
  const saude = eventos.filter((e) => Object.entries(e.pr).some(([k, v]) => k !== 'step_name' && k !== 'step_number' && /mounjaro|ozempic|wegovy|rybelsus|trulicity|saxenda|victoza|olire|manipulado|glp1|using|planning|dose/i.test(String(v))));
  if (saude.length) falha('evento com dado da caneta: ' + [...new Set(saude.map((e) => e.ev))].join(','));
  const prop = eventos.flatMap((e) => Object.keys(e.pr)).filter((k) => /glp1|caneta_momento|remedio|dose/i.test(k));
  if (prop.length) falha('propriedade da caneta no PostHog: ' + [...new Set(prop)].join(','));
  const fim = eventos.filter((e) => e.ev === 'web_quiz_price_revealed').pop();
  // Preco do anuncio de caneta (02/12/2026): sem campo de codigo; selo so com ?ref=; WhatsApp do fundador so no fim; a linha
  // "Seu acesso vai para" continua.
  if (res.chegou_preco && cen.entrada === 'anuncio' && !cen.resumeAnswers) {
    const q = await p.evaluate(() => ({ campo: !!document.querySelector('.k4-ref-link, .k4-ref-input'), selo: !!document.querySelector('.k4-ref-selo'),
      zap: !!document.querySelector('#scroll .fx-zap'), fim: (document.querySelector('#scroll .k4-fundador a') || {}).href || '',
      acesso: /Seu acesso vai para/.test(document.querySelector('#scroll').innerText) }));
    if (q.campo) falha('preco da caneta: ainda tem o campo do codigo');
    if (q.selo) falha('preco da caneta: selo da indicacao na tela (saiu em 02/12)');
    if (q.zap) falha('preco da caneta: WhatsApp do fundador ainda embaixo do botao');
    if (!/wa\.me\/\d+/.test(q.fim)) falha('preco da caneta: sem o link do fundador no fim');
    if (!q.acesso) falha('preco da caneta: sumiu "Seu acesso vai para"');
  }
  // Retomada: o ramo vem do lead (entryPath); sem ele (web-lead de hoje), o preco comum.
  const ramoEsp = cen.resumeAnswers ? (cen.resumeAnswers.entryPath === 'caneta_anuncio' ? 'caneta_anuncio' : 'sem_caneta') : cen.entrada === 'anuncio' ? 'caneta_anuncio' : 'sem_caneta';
  if (cen.resumeAnswers && res.chegou_preco && (ramoEsp === 'caneta_anuncio') !== !!(await p.$('.k4-tit-preco').catch(() => null))) falha(`retomada: titulo da caneta no preco ${ramoEsp === 'caneta_anuncio' ? 'faltando' : 'sobrando'}`);
  if (fim && fim.pr.ramo !== ramoEsp) falha(`ramo no preco ${fim.pr.ramo} (esperado ${ramoEsp})`);
  if (cen.ref && !ofertas.some((u) => u.includes(`coupon=${cen.ref}`))) falha('codigo de indicacao nao foi para a Cakto');
}
if (!V4 && baixouCaneta.length) falha('fora do V4 baixou o caneta.js (o funil de hoje mudou)');
if (V4 && !baixouCaneta.length) falha('V4 sem o caneta.js');
const errados = views.filter((e) => esperadoVar && e.pr.quiz_variant !== esperadoVar).map((e) => `${e.pr.step_name}:${e.pr.quiz_variant}`);
if (errados.length) falha(`quiz_variant errado: ${[...new Set(errados)].slice(0, 6).join(', ')}`);
res.erros_evento = eventos.filter((e) => e.ev === 'web_quiz_step_error').map((e) => `${e.pr.step_name}:${e.pr.erro}`);

// Lead: os campos de hoje.
if (!cen.resumeAnswers) {
  if (!leadCorpo) falha('lead nao foi montado');
  else {
    const faltam = ['name', 'email', 'whatsapp', 'plan', 'answers', 'utm', 'consents', 'tf_hp_campo'].filter((k) => !(k in leadCorpo));
    const ans = leadCorpo.answers || {};
    const faltamAns = ['goal', 'gender', 'birthDate', 'heightCm', 'weightKg', 'activityLevel', 'fitnessLevel', 'equipment', 'workoutDays', 'workoutDuration', 'hasPain', 'conditions', 'planSetupChoice', 'mealCount', 'dietType', 'foodRestrictions', 'foodDislikes', 'foodBudget', 'mealSetupChoice', 'commitmentSignedAt', 'fullName', 'quizVersion', 'targets'].filter((k) => !(k in ans));
    if (faltam.length) falha('lead sem: ' + faltam.join(','));
    if (faltamAns.length) falha('lead.answers sem: ' + faltamAns.join(','));
    if (ans.quizVersion !== (V4 ? 'v4' : cen.variant === 'v3' ? 'v3' : 'v2')) falha(`quizVersion ${ans.quizVersion}`);
    if (tipoV3 && !ans.mainDifficulty) falha('lead v3 sem mainDifficulty');
    // V4: os campos da caneta, o caminho e o codigo de indicacao.
    if (V4) {
      const usa = cen.entrada === 'anuncio';
      const ramo = usa ? 'caneta_anuncio' : 'sem_caneta';
      for (const k of ['medicationCategories', 'glp1Status', 'entryPath', 'refCode']) if (!(k in ans)) falha(`lead V4 sem ${k}`);
      if (ans.entryPath !== ramo) falha(`entryPath ${ans.entryPath} (esperado ${ramo})`);
      if (usa) {
        if (!(ans.medicationCategories || []).includes('glp1')) falha('lead sem glp1 em medicationCategories');
        const st = cen.caneta === 'vai' ? 'planning' : 'using';
        if (ans.glp1Status !== st) falha(`glp1Status ${ans.glp1Status} (esperado ${st})`);
        if (!ans.glp1Medication) falha('lead sem glp1Medication');
        if (!ans.glp1Frequency) falha('lead sem glp1Frequency');
        if (cen.dose === 'pers' && ans.glp1DoseMg !== 0.75) falha(`dose personalizada ${ans.glp1DoseMg}`);
        if (cen.dose === 'naosei' && (ans.glp1DoseChoice !== 'nao_sei' || ans.glp1DoseMg !== null)) falha(`dose nao sei: ${ans.glp1DoseChoice} ${ans.glp1DoseMg}`);
        if (!cen.dose && !/manipulado|outro/.test(cen.remedio || '') && (ans.glp1DoseChoice !== 'lista' || !(ans.glp1DoseMg > 0))) falha(`dose da lista: ${ans.glp1DoseChoice} ${ans.glp1DoseMg}`);
        if (cen.freqOutro && (ans.glp1Frequency !== 'custom' || ans.glp1FrequencyDays !== 10)) falha(`frequencia outro: ${ans.glp1Frequency} ${ans.glp1FrequencyDays}`);
        if (st === 'using' && ans.glp1StartDate !== '2026-03-15') falha(`glp1StartDate ${ans.glp1StartDate}`);
        if (st === 'planning' && (ans.glp1StartDate || ans.glp1StartWeightKg)) falha('quem nao comecou foi com data ou peso do inicio');
      } else if (ans.glp1Status !== 'none') falha(`glp1Status ${ans.glp1Status} (esperado none)`);
      if ((ans.refCode || null) !== (cen.ref || null)) falha(`refCode ${ans.refCode} (esperado ${cen.ref || null})`);
      // Telas do ramo: so quem usa caneta; no anuncio, logo depois da capa e sem a explicativa da caneta.
      const telasCaneta = (res.passos_todos || []).filter((x) => /^caneta_/.test(x));
      if (!usa && telasCaneta.length) falha(`sem caneta viu ${telasCaneta.join(',')}`);
      if (usa && !telasCaneta.includes('caneta_remedio')) falha('quem usa caneta nao viu o ramo');
      // Anuncio de caneta: abre direto na fase do tratamento, sem capa, como o Monju.
      if (usa && (res.passos_todos || [])[0] !== 'caneta_momento') falha(`anuncio: 1a tela ${(res.passos_todos || [])[0]} (esperado caneta_momento)`);
      if (usa && !telasCaneta.includes('caneta_preocupacoes')) falha('quem usa caneta nao viu as preocupacoes');
      if (usa && !(ans.glp1Concerns || []).length) falha('lead sem glp1Concerns');
      const semanal = ans.glp1Frequency === 'weekly' || ans.glp1Frequency === 'biweekly';
      if (usa && semanal && !(Number.isInteger(ans.glp1Weekday) && ans.glp1Weekday >= 0 && ans.glp1Weekday <= 6)) falha(`glp1Weekday ${ans.glp1Weekday}`);
      if (usa && !semanal && ans.glp1Weekday != null) falha(`glp1Weekday sem frequencia semanal: ${ans.glp1Weekday}`);
      // Anuncio: os blocos na ordem (caneta, transicao, plano, fechamento), o bloco mais dificil primeiro e o que os geradores usam.
      if (usa) {
        const P = res.passos_todos || [], ix = (id) => P.indexOf(id);
        for (const t of ['caneta_dificuldade', 'caneta_solucao', 'gender', 'caneta_projecao', 'caneta_preocupacoes_info', 'caneta_abandono', 'caneta_abandono_info', 'caneta_antes_depois', 'caneta_transicao', 'caneta_alem', 'caneta_resolvido', 'caneta_vitrine'])
          if (ix(t) < 0) falha(`anuncio sem ${t}`);
        if (!(ix('caneta_preocupacoes_info') < ix('caneta_abandono') && ix('caneta_abandono') < ix('caneta_abandono_info') && ix('caneta_abandono_info') < ix('caneta_antes_depois'))) falha('anuncio: telas 24 e 25 do Monjamy fora do lugar');
        if (!(ix('caneta_antes_depois') < ix('caneta_transicao') && ix('caneta_transicao') < ix('caneta_alem') && ix('caneta_alem') < ix('level') && ix('food_summary') < ix('caneta_vitrine'))) falha('anuncio: blocos fora de ordem');
        if (ans.mainDifficulty === 'food' ? !(ix('meals') < ix('level')) : !(ix('level') < ix('meals'))) falha(`anuncio: ordem treino/comida errada para ${ans.mainDifficulty}`);
        for (const t of ['level', 'equipment', 'days', 'duration', 'cardio', 'pain', 'focus', 'meals', 'diet', 'allergies', 'dislikes', 'budget', 'nutritionist', 'sleep']) if (ix(t) < 0) falha(`anuncio sem a pergunta ${t}`);
        for (const t of ['capa', 'goal', 'supplements', 'meal_places', 'cooking', 'kitchen', 'household', 'rota', 'did_you_know_training', 'did_you_know_food']) if (ix(t) >= 0) falha(`anuncio com a tela ${t}`);
        // Data especial antes da projecao; prova social depois da vitrine e antes do montando.
        if (!(ix('caneta_evento') >= 0 && ix('caneta_evento') < ix('caneta_projecao'))) falha('anuncio: data especial fora do lugar');
        if (cen.evento && cen.semData && !(ix('caneta_evento_data') > ix('caneta_evento') && ans.specialEvent && ans.specialEvent !== 'none' && !ans.specialEventDate)) falha(`data especial sem data no lead: ${ans.specialEvent} ${ans.specialEventDate}`);
        if (cen.evento && !cen.semData && !(ix('caneta_evento_data') > ix('caneta_evento') && ans.specialEvent && ans.specialEventDate)) falha(`data especial no lead: ${ans.specialEvent} ${ans.specialEventDate}`);
        if (!cen.evento && (ans.specialEvent !== 'none' || ans.specialEventDate)) falha(`data especial sem evento: ${ans.specialEvent} ${ans.specialEventDate}`);
        if (!(ix('prova_social') > ix('caneta_vitrine') && ix('prova_social') < ix('building'))) falha('anuncio: prova social fora do lugar');
        if (!ans.glp1Challenge) falha('lead sem glp1Challenge');
        res.telas_caneta = ix('caneta_transicao'); res.telas_plano = ix('caneta_vitrine') - ix('caneta_transicao');
      } else if ((res.passos_todos || []).some((x) => /^caneta_/.test(x))) falha('V4 sem anuncio com tela da caneta');
      if (cen.caneta === 'vai' && (telasCaneta.includes('caneta_inicio') || telasCaneta.includes('caneta_peso_inicio'))) falha('quem nao comecou viu data ou peso do inicio');
    }
    if ('metaShape' in ans) falha('lead com metaShape');
    if (!leadCorpo.consents || !leadCorpo.consents.terms_accepted_at || !leadCorpo.consents.health_data_consent_at) falha('lead sem aceites');
    res.lead_chaves = Object.keys(ans).length;
    // 04/12/2026: ph_id no lead = distinct_id dos eventos do quiz no PostHog.
    const ids = [...new Set(eventos.map((e) => e.pr.distinct_id).filter(Boolean))];
    res.ph_id = { lead: ans.ph_id, eventos: ids };
    // Recarregar ou reabrir o quiz cria outro distinct_id (cada pagina tem o seu): o lead leva o da pagina que mandou o
    // cadastro, que e o dos eventos mais recentes. Sem recarregar, um id so.
    const recarrega = /recarreg|reabrir/.test(String(cen.nav || ''));
    const ultimoId = (eventos.filter((e) => e.pr.distinct_id).pop() || { pr: {} }).pr.distinct_id;
    if (!DEMO && (!ans.ph_id || (recarrega ? ans.ph_id !== ultimoId : ids.length !== 1 || ans.ph_id !== ids[0]))) falha(`lead: ph_id ${ans.ph_id} x eventos ${JSON.stringify(ids)}`);
    if (cen.lp) {
      const u = leadCorpo.utm || {};
      res.lp_lead = { answers_lp: ans.lp, utm: u, fbclid: leadCorpo.fbclid };
      if (ans.lp !== cen.lp) falha(`lead: answers.lp ${ans.lp} (esperado ${cen.lp})`);
      if (u.utm_source !== 'teste' || u.utm_campaign !== 'teste_caneta_lp' || u.utm_content !== `lado_${cen.lp}` || u.utm_medium !== 'teste_lp' || u.utm_term !== 't1') falha('lead: utm_* nao chegaram inteiras');
      if (leadCorpo.fbclid !== FBCLID) falha('lead: fbclid nao chegou');
    }
    if (cen.guardaLead) res.lead_answers = ans;
    if ('embEsperado' in cen) {
      res.emb_lead = ans.emb;
      if ((ans.emb || null) !== (cen.embEsperado || null)) falha(`lead: answers.emb ${ans.emb} (esperado ${cen.embEsperado})`);
      if (ans.lp) falha(`lead: embaixador com lp=${ans.lp} (devia ficar fora do teste A/B)`);
      if (leadCorpo.utm && (leadCorpo.utm.emb || leadCorpo.utm.affiliate)) falha('lead: emb/affiliate dentro das utm');
    }
  }
}

// Console: sem erro (menos as imagens barradas de proposito).
const erros = consoleErros.filter((x) => !(['noimg', 'novideo', 'leaderr', 'leadslow'].includes(cen.fault) && /Failed to load resource|ERR_FAILED|cancel|abort|500/i.test(x)) && !/net::ERR_ABORTED/.test(x));
const forcados = erros.filter((x) => /falha forcada/.test(x));
if (erros.length - forcados.length) falha('console: ' + [...new Set(erros.filter((x) => !/falha forcada/.test(x)))].slice(0, 3).join(' | '));
res.falhas_forcadas = forcados.length;
if (cen.lp) {
  const atribuido = eventos.filter((e) => e.ev === 'caneta_lp_assigned');
  if (!atribuido.length || atribuido.some((e) => e.pr.lp !== cen.lp)) falha('PostHog: sem caneta_lp_assigned com o lado');
  const doQuiz = eventos.filter((e) => /^web_quiz_/.test(e.ev));
  const semLp = doQuiz.filter((e) => e.pr.lp !== cen.lp);
  if (!doQuiz.length || semLp.length) falha(`PostHog: ${semLp.length} de ${doQuiz.length} eventos do quiz sem lp=${cen.lp}`);
  const daPagina = eventos.filter((e) => /^web_plano_/.test(e.ev));
  res.lp_eventos = { caneta_lp_assigned: atribuido.length, quiz: doQuiz.length, quiz_com_lp: doQuiz.length - semLp.length, pagina: daPagina.map((e) => `${e.ev}:${e.pr.lp}`) };
  if (cen.lp === 'pagina' && !res.lp_pagina_visivel) falha('pagina nao apareceu no lado pagina');
  if (cen.lp === 'direto' && daPagina.length) falha('lado direto mostrou a pagina');
  if (!/[?&]lp=/.test(res.lp_url_quiz || '') || !(res.lp_url_quiz || '').includes(`lp=${cen.lp}`) || !(res.lp_url_quiz || '').includes(`fbclid=${FBCLID}`) || !(res.lp_url_quiz || '').includes('utm_content=lado_')) falha('URL do quiz sem lp, fbclid ou utm');
}
// Embaixadores: affiliate certo por produto, com callback, utm e fbclid iguais; fora do teste A/B.
if ('embEsperado' in cen) {
  const e = EMB_LISTA.find((x) => x.apelido === cen.embEsperado);
  for (const plano of ['mensal', 'anual']) {
    const u = (res.cakto_urls || {})[plano];
    if (!u) { falha(`embaixador: sem checkout do ${plano}`); continue; }
    const q = new URL(u).searchParams;
    const esp = e ? e[plano] : null;
    if ((q.get('affiliate') || null) !== esp) falha(`embaixador: affiliate do ${plano} = ${q.get('affiliate')} (esperado ${esp})`);
    if (q.getAll('affiliate').length > 1) falha(`embaixador: affiliate repetido no ${plano}`);
    if (!cen.resumeAnswers && !/^[0-9a-f-]{36}(\.[A-Za-z0-9-]+)?$/.test(q.get('callback') || '')) falha(`embaixador: callback do ${plano}: ${q.get('callback')}`);
    if (!cen.resumeAnswers && q.get('utm_source') !== 'teste') falha(`embaixador: utm_source do ${plano}: ${q.get('utm_source')}`);
    if (cen.embFbclid && q.get('fbclid') !== cen.embFbclid) falha(`embaixador: fbclid do ${plano}: ${q.get('fbclid')}`);
    for (const k of ['emb', 'lp', 'publico']) if (q.has(k)) falha(`embaixador: ${k} foi para a Cakto (${plano})`);
  }
  if (eventos.some((x) => x.ev === 'caneta_lp_assigned')) falha('embaixador: entrou no sorteio (caneta_lp_assigned)');
  if (eventos.some((x) => /^web_quiz_/.test(x.ev) && x.pr.lp)) falha('embaixador: eventos do quiz com lp');
  res.emb_guardado = await p.evaluate(() => ({ tf_emb: localStorage.getItem('tf_emb'), tf_affiliate: localStorage.getItem('tf_affiliate') })).catch(() => null);
  if (cen.affiliateCruGuardado && !(res.emb_guardado && (res.emb_guardado.tf_affiliate || '').includes(cen.affiliateCruGuardado))) falha('embaixador: affiliate cru nao ficou guardado');
}
// Links curtos: as utm certas nos eventos, no lead e no checkout do mensal e do anual; fora do teste A/B.
if (cen.curto) {
  const bate = (onde, pega) => { for (const [k, v] of Object.entries(cen.curto.utm)) if (pega(k) !== v) falha(`link curto: ${k} ${onde} = ${pega(k)} (esperado ${v})`); };
  for (const plano of ['mensal', 'anual']) {
    const u = (res.cakto_urls || {})[plano];
    if (!u) { falha(`link curto: sem checkout do ${plano}`); continue; }
    const q = new URL(u).searchParams;
    bate(`no checkout do ${plano}`, (k) => q.get(k));
    for (const k of ['lp', 'publico', 'site']) if (q.has(k)) falha(`link curto: ${k} foi para a Cakto (${plano})`);
  }
  bate('no lead', (k) => (k === 'fbclid' ? (leadCorpo || {}).fbclid : ((leadCorpo || {}).utm || {})[k]) ?? null);
  if (((leadCorpo || {}).answers || {}).lp) falha('link curto: lead com lp');
  const doQuiz = eventos.filter((e) => /^web_quiz_/.test(e.ev));
  if (!doQuiz.length) falha('link curto: sem eventos do quiz');
  for (const e of doQuiz) for (const [k, v] of Object.entries(cen.curto.utm)) if (/^utm_/.test(k) && e.pr[k] !== v) { falha(`link curto: evento ${e.ev} com ${k}=${e.pr[k]}`); break; }
  if (eventos.some((e) => e.ev === 'caneta_lp_assigned' || e.pr.lp)) falha('link curto: entrou no teste A/B');
  if (vistos[0] !== 'caneta_momento') falha(`link curto: abriu em ${vistos[0]}`);
  res.curto_eventos = doQuiz.length;
}
// Funil sem embaixador (07/12/2026): nenhum checkout leva affiliate.
if (!EMB_TESTE && ofertas.some((u) => /[?&]affiliate=/.test(u))) falha('checkout com affiliate sem embaixador');
res.tempo_s = Math.round((Date.now() - t0) / 1000);
res.ok = res.falhas.length === 0;
if (!cen.explore) delete res.passos;
if (DEMO) {
  if (saidas.length) falha(`demo: ${saidas.length} pedidos sairam (${[...new Set(saidas)].slice(0, 3).join(' | ')})`);
  if (!(await p.$('#tf-demo'))) falha('demo: sem a faixa "Demonstracao"');
}
if (process.env.DUMP_LEAD && leadCorpo) fs.writeFileSync(process.env.DUMP_LEAD, JSON.stringify(leadCorpo, null, 1));
console.log(JSON.stringify(res));
await br.close();
