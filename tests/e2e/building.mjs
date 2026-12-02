// Teste da tela "montando o plano" (building) do /quiz2/: abre o quiz ja no combinado (progresso da aba), assina e mede
// o tempo ate o formulario. MODE: normal, skew (quadro 4 ms antes), nan (erro no tick), stop (animacao parada),
// montar (erro ao montar a tela). VAR=1 (v3) ou 0 (control). PostHog e Supabase presos no teste (nada sai).
// Uso: MODE=skew VAR=1 node building.mjs webkit 390 fast f_lose_gym  -> uma linha JSON.
import { chromium, webkit } from 'playwright';
const [engine, width, net, perfil] = [process.argv[2], +process.argv[3], process.argv[4], process.argv[5]];
const MODE = process.env.MODE || 'normal', VAR = process.env.VAR || '1';
// V4=1: o caminho do anuncio de caneta (?quiz_v4=1, campanha com "caneta"), que chega a building depois da prova social.
const V4 = process.env.V4 === '1';
const UAS = {
  ios_ig: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22B83 Instagram 360.0.0.0 (iPhone14,5; iOS 18_1; pt_BR)',
  ios_fb: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22B83 [FBAN/FBIOS;FBAV/480.0.0;FBBV/1;FBDV/iPhone14,5;FBMD/iPhone;FBSN/iOS;FBSV/18.1;FBLC/pt_BR]',
  ios_safari: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  and_chrome: 'Mozilla/5.0 (Linux; Android 14; SM-A145M) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  and_ig: 'Mozilla/5.0 (Linux; Android 14; SM-A145M Build/UP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 Instagram 360.0.0.0 Android (34/14; 450dpi; 1080x2340; samsung; SM-A145M; a14; mt6769; pt_BR)',
  and_fb: 'Mozilla/5.0 (Linux; Android 14; SM-A145M Build/UP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/480.0.0.0;]',
};
const UA = process.env.UA ? UAS[process.env.UA] : (engine === 'webkit' ? UAS.ios_ig : UAS.and_chrome);
const PERFIS = {
  f_lose_gym: { gender: 'female', goal: 'lose_weight', equipment: 'full_gym', muscleFocus: ['glutes_legs'], mealSetupChoice: 'auto', hasPain: false, conditions: ['none'], mainDifficulty: 'food' },
  f_lose_home_pain: { gender: 'female', goal: 'lose_weight', equipment: 'home', muscleFocus: [], mealSetupChoice: 'manual', hasPain: true, injuries: ['knee'], conditions: ['none'], mainDifficulty: 'both' },
  m_gain_gym: { gender: 'male', goal: 'gain_muscle', equipment: 'small_gym', muscleFocus: ['chest_triceps'], mealSetupChoice: 'auto', hasPain: false, conditions: ['none'], mainDifficulty: 'training' },
  f_def_body: { gender: 'female', goal: 'maintain_weight', equipment: 'bodyweight', muscleFocus: [], mealSetupChoice: 'nutritionist', hasPain: false, conditions: ['none'], mainDifficulty: 'consistency' },
};
const br = await (engine === 'webkit' ? webkit : chromium).launch();
const ctx = await br.newContext({ viewport: { width, height: 780 }, hasTouch: true, deviceScaleFactor: 2, userAgent: UA, ...(engine === 'chromium' ? { isMobile: true } : {}) });
const p = await ctx.newPage();
const log = [], eventos = [];
p.on('pageerror', (e) => log.push('PAGEERROR ' + e.message));
await p.route(/supabase/, (r) => r.abort());
// PostHog preso no teste: le o corpo e responde 200 sem mandar nada para fora.
await p.route(/posthog/, (r) => { try { const j = JSON.parse(r.request().postData() || '{}'); if (j.event) eventos.push({ ev: j.event, t: Date.parse(j.timestamp), pr: j.properties }); } catch (e) {} r.fulfill({ status: 200, body: '{}' }); });
if (net === 'slow') await p.route(/\.(webp|png|svg)$/, async (r) => { await new Promise((ok) => setTimeout(ok, 6000)); r.continue().catch(() => {}); });
await p.addInitScript((mode) => {
  const raf = window.requestAnimationFrame.bind(window);
  window.__modo = null;
  window.requestAnimationFrame = (cb) => {
    const pedido = performance.now();
    if (window.__modo === 'stop') return 0;
    return raf((t) => cb(window.__modo === 'nan' ? NaN : mode === 'skew' ? Math.min(t, pedido - 4) : t));
  };
}, MODE);
await p.goto(`http://127.0.0.1:${process.env.PORTA || 8765}/quiz2/?quiz_v3=${VAR}&utm_source=teste${V4 ? '&quiz_v4=1&utm_campaign=teste_caneta_qa' : ''}`);
await p.waitForFunction(() => window.TF && TF.emptyAnswers && TF.PACE_OPTIONS);
await p.evaluate(([pf, tela]) => {
  const a = TF.emptyAnswers();
  Object.assign(a, { triedBefore: 'many', mainMotivation: 'energy', birthDate: '1992-05-10', heightCm: 165, weightKg: 78,
    targetWeightKg: pf.goal === 'lose_weight' ? 68 : pf.goal === 'gain_muscle' ? 84 : null, pace: pf.goal === 'maintain_weight' ? null : TF.PACE_OPTIONS[1].value,
    activityLevel: 'light', fitnessLevel: 'beginner', trainingExperience: 'none', workoutDays: 3, workoutDuration: 45, doesCardio: false,
    planSetupChoice: 'ai', mealCount: 4, dietType: 'omnivore', foodRestrictions: ['none'], foodDislikes: ['none'], foodBudget: 'economic', hasNutritionist: false,
    supplementsUsage: 'none', calorieKnowledge: 'no', mainObstacle: 'time', metaShape: pf.gender === 'female' ? 'mulher_forte' : 'homem_forte', injuries: [] }, pf);
  if (a.targetWeightKg) { const d = new Date(); d.setMonth(d.getMonth() + 5); a.targetDate = d.toISOString().slice(0, 10); }
  if (tela === 'prova_social') Object.assign(a, { medicationCategories: ['glp1'], glp1Status: 'using', glp1Medication: 'mounjaro', glp1DoseMg: 5, glp1DoseChoice: 'lista', glp1Frequency: 'weekly', glp1Weekday: 0, glp1Challenge: 'food', glp1StartDate: '2026-03-15', glp1StartWeightKg: 84, glp1Concerns: ['lean_mass', 'regain'], specialEvent: 'none', mainDifficulty: pf.mainDifficulty === 'consistency' ? 'both' : pf.mainDifficulty, quizVersion: 'v4' });
  sessionStorage.setItem('tf_quiz2_progresso', JSON.stringify({ v: 1, tela, a }));
}, [PERFIS[perfil], V4 ? 'prova_social' : VAR === '1' ? 'commitment' : 'building']);
await p.reload();
if (V4) {
  // Prova social -> building, com a falha injetada (montar: erro no passo da caneta; nan/stop: no relogio da animacao).
  await p.waitForSelector('#foot .btn:not([disabled])', { timeout: 20000 });
  if (MODE === 'montar') await p.evaluate(() => { const o = TF.montandoCanetaV4; let n = 0; TF.montandoCanetaV4 = (...x) => { n += 1; if (n === 1) throw new Error('teste montar caneta'); return o(...x); }; });
  if (MODE === 'nan' || MODE === 'stop') await p.evaluate((m) => { window.__modo = m; }, MODE);
  await p.click('#foot .btn');
} else {
await p.waitForSelector('#nome', { timeout: 15000 });
await p.fill('#nome', 'Carla Souza');
await p.click('#foot .btn');
if (VAR === '1') {
  await p.waitForSelector('.comb-btn', { timeout: 15000 });
  const bb = await (await p.$('.comb-btn')).boundingBox();
  await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.mouse.down(); await p.waitForTimeout(1700); await p.mouse.up();
  if (MODE === 'montar') await p.evaluate(() => { const o = TF.injuryPhrase; let n = 0; TF.injuryPhrase = (x) => { n += 1; if (n === 1) throw new Error('teste montar'); return o(x); }; });
  if (MODE === 'nan' || MODE === 'stop') await p.evaluate((m) => { window.__modo = m; }, MODE);
}
}
await p.waitForTimeout(19000);
const views = eventos.filter((e) => e.ev === 'web_quiz_step_viewed');
const tb = (views.find((e) => e.pr.step_name === 'building') || {}).t;
const leads = views.filter((e) => e.pr.step_name === 'lead_form');
const erros = eventos.filter((e) => e.ev === 'web_quiz_step_error').map((e) => ({ step: e.pr.step_name, num: e.pr.step_number, erro: e.pr.erro, msg: e.pr.erro_msg, aparelho: e.pr.aparelho, navegador: e.pr.navegador, variant: e.pr.quiz_variant }));
const h1 = await p.evaluate(() => (document.querySelector('#scroll h1') || {}).textContent || '');
console.log(JSON.stringify({ engine, width, net, perfil, MODE, VAR, V4, UA: process.env.UA || '', ate_form_s: tb && leads[0] ? ((leads[0].t - tb) / 1000).toFixed(1) : null, lead_form_vezes: leads.length, erros, tela: h1.slice(0, 32), log }));
await br.close();
