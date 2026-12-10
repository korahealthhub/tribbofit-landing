// Roda o robo de teste do /quiz2/ e diz se pode fazer o push.
//   node rodar.mjs             -> os 64 percursos ponta a ponta (quiz.mjs): os 48 de v3 e control e os 16 do V4
//   node rodar.mjs --building  -> as 48 checagens da tela "montando o plano" (building.mjs)
//   node rodar.mjs --tudo      -> os dois (o que rodar antes de todo push no quiz)
// Sobe a previa local sozinho (servidor.mjs). Sai com codigo 1 se qualquer percurso falhar.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sobeServidor } from './servidor.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const PORTA = Number(process.env.PORTA || 8799);
const PARALELO = Number(process.env.PARALELO || 6);
const arg = process.argv[2] || '';
const fazQuiz = arg !== '--building', fazBuilding = arg === '--building' || arg === '--tudo';

// ---- Os 48 percursos ----
function percursos() {
  const UAS = ['ios_safari', 'ios_ig', 'ios_fb', 'and_chrome', 'and_ig', 'and_fb'];
  const eng = (ua) => (ua.startsWith('ios') ? 'webkit' : 'chromium');
  const W = [320, 360, 390, 414], NETS = ['normal', '3g', 'img6'];
  const PF = Array.from({ length: 12 }, (_, i) => `P${String(i + 1).padStart(2, '0')}`);
  const C = [];
  // Base: 12 perfis x v3 e control, girando navegador, largura e rede.
  PF.forEach((perfil, i) => ['v3', 'control'].forEach((variant, vi) => { const k = i * 2 + vi; const ua = UAS[k % 6]; C.push({ grupo: 'base', variant, perfil, ua, engine: eng(ua), w: W[(i + vi) % 4], net: NETS[(i + vi) % 3] }); }));
  let k = 0;
  // Falhas: quadro de animacao 4 ms antes, erro no 1o temporizador de cada tela, imagens que nao carregam.
  for (const fault of ['skew', 'timerthrow', 'noimg']) for (const variant of ['v3', 'control']) for (const ua of ['ios_ig', 'and_chrome']) { C.push({ grupo: 'falha', fault, variant, ua, engine: eng(ua), perfil: PF[k % 12], w: W[k % 4], net: 'normal' }); k++; }
  // Navegacao: voltar e trocar resposta; recarregar no meio.
  for (const nav of ['voltar', 'recarregar']) for (const variant of ['v3', 'control']) for (const ua of ['ios_fb', 'and_ig']) { C.push({ grupo: 'navegacao', nav, variant, ua, engine: eng(ua), perfil: PF[k % 12], w: W[k % 4], net: 'normal' }); k++; }
  // Retomada: link ?retomar= direto no preco.
  const lead = (v) => JSON.parse(fs.readFileSync(path.join(AQUI, 'fixtures', `retomada_${v}.json`), 'utf8'));
  for (const variant of ['v3', 'control']) for (const ua of ['ios_safari', 'and_chrome']) { C.push({ grupo: 'retomada', variant, ua, engine: eng(ua), perfil: 'P02', w: W[k % 4], net: 'normal', resumeAnswers: lead(variant) }); k++; }
  // 02/12/2026: chave do V4 desligada (v4Caneta: false) com campanha de caneta: o funil de hoje, sem o caneta.js.
  for (const variant of ['v3', 'control']) for (const ua of ['ios_ig', 'and_fb']) { C.push({ grupo: 'v4_desligado', variant, ua, engine: eng(ua), perfil: PF[k % 12], w: W[k % 4], net: 'normal', campanha: 'teste_caneta_qa', v4Desligado: true }); k++; }
  // V4 (?quiz_v4=1): o v3 com o ramo da caneta. Sem caneta, caneta descoberta na 40A (ja aplica e ainda nao comecou),
  // anuncio de caneta, chave da entrada desligada, codigo de indicacao, telas do app ligadas, voltar e recarregar.
  const V4 = [
    // Fora do anuncio de caneta: o V4 e o v3 de hoje.
    { caneta: 'nao', perfil: 'P01', ua: 'ios_ig', w: 390 }, { caneta: 'nao', perfil: 'P05', ua: 'and_chrome', w: 360, net: '3g' },
    { caneta: 'nao', perfil: 'P08', ua: 'ios_safari', w: 320, fault: 'skew' }, { caneta: 'nao', perfil: 'P11', ua: 'and_fb', w: 414, fault: 'noimg' },
    // Anuncio de caneta: as 4 dificuldades do tratamento, as 3 respostas do "alem da caneta", ja aplica e ainda nao comecou.
    { caneta: 'ja', entrada: 'anuncio', perfil: 'P01', ua: 'ios_ig', w: 390, desafio: 'alimenta', alem: 'treinar', evento: 'casamento', abandono: 'motiva' },
    { caneta: 'ja', entrada: 'anuncio', perfil: 'P04', ua: 'and_ig', w: 360, remedio: 'ozempic', dose: 'pers', desafio: 'doses', alem: 'me alimentar', abandono: 'esque' },
    { caneta: 'ja', entrada: 'anuncio', perfil: 'P06', ua: 'ios_fb', w: 320, remedio: 'rybelsus', freqOutro: true, desafio: 'progresso', alem: 'os dois', evento: 'viagem', abandono: 'resultado' },
    { caneta: 'vai', entrada: 'anuncio', perfil: 'P07', ua: 'and_chrome', w: 414, remedio: 'wegovy', dose: 'naosei', desafio: 'efeitos', alem: 'me alimentar', abandono: 'rotina' },
    { caneta: 'vai', entrada: 'anuncio', perfil: 'P09', ua: 'ios_safari', w: 360, remedio: 'manipulado', alem: 'treinar' },
    { caneta: 'ja', entrada: 'anuncio', perfil: 'P10', ua: 'and_fb', w: 360, remedio: 'saxenda', desafio: 'efeitos', preoc: ['efeitos', 'esquecer', 'gastar'] },
    { caneta: 'vai', entrada: 'anuncio', perfil: 'P12', ua: 'ios_fb', w: 414, remedio: 'olire', semApp: true, preoc: ['efeitos', 'massa magra'] },
    { caneta: 'ja', entrada: 'anuncio', perfil: 'P03', ua: 'and_ig', w: 390, alem: 'os dois', evento: 'ver[aã]o', semData: true },
    { caneta: 'ja', entrada: 'anuncio', perfil: 'P02', ua: 'and_chrome', w: 390, ref: 'AFIL10' },
    { caneta: 'ja', entrada: 'anuncio', perfil: 'P11', ua: 'and_chrome', w: 320, preoc: ['efeitos', 'esquecer', 'gastar'] },
    { caneta: 'ja', entrada: 'anuncio', perfil: 'P06', ua: 'and_ig', w: 390, nav: 'recarregar' },
    { caneta: 'ja', entrada: 'anuncio', perfil: 'P04', ua: 'ios_ig', w: 360, nav: 'voltar' },
    // 02/12/2026: nenhuma surpresa no ar. Navegador do Instagram e do Facebook, Safari e Chrome, internet lenta, botao
    // voltar do celular, recarregar e reabrir o link, video e imagem que falham, cadastro com erro e pendurado.
    { caneta: 'ja', entrada: 'anuncio', perfil: 'P01', ua: 'ios_ig', w: 390, net: '3g', alem: 'me alimentar' },
    { caneta: 'ja', entrada: 'anuncio', perfil: 'P04', ua: 'and_fb', w: 360, net: '3greal', desafio: 'doses', alem: 'treinar' },
    { caneta: 'ja', entrada: 'anuncio', perfil: 'P08', ua: 'and_ig', w: 360, net: '3greal', desafio: 'alimenta', alem: 'me alimentar' },
    { caneta: 'ja', entrada: 'anuncio', perfil: 'P02', ua: 'ios_safari', w: 390, fault: 'novideo', desafio: 'progresso', alem: 'treinar' },
    { caneta: 'ja', entrada: 'anuncio', perfil: 'P05', ua: 'and_ig', w: 360, fault: 'novideo', desafio: 'efeitos', alem: 'me alimentar' },
    { caneta: 'ja', entrada: 'anuncio', perfil: 'P03', ua: 'and_chrome', w: 360, fault: 'noimg', desafio: 'efeitos' },
    { caneta: 'ja', entrada: 'anuncio', perfil: 'P07', ua: 'ios_fb', w: 390, fault: 'leaderr' },
    { caneta: 'ja', entrada: 'anuncio', perfil: 'P06', ua: 'and_ig', w: 360, fault: 'leadslow' },
    { caneta: 'ja', entrada: 'anuncio', perfil: 'P09', ua: 'and_chrome', w: 390, nav: 'voltarCelular' },
    { caneta: 'ja', entrada: 'anuncio', perfil: 'P10', ua: 'ios_safari', w: 390, nav: 'voltarCelular' },
    { caneta: 'ja', entrada: 'anuncio', perfil: 'P11', ua: 'and_fb', w: 360, nav: 'recarregarCaneta', alem: 'me alimentar' },
    { caneta: 'ja', entrada: 'anuncio', perfil: 'P12', ua: 'ios_fb', w: 320, nav: 'recarregarCaneta', alem: 'treinar' },
    { caneta: 'ja', entrada: 'anuncio', perfil: 'P01', ua: 'ios_ig', w: 390, nav: 'reabrir' },
    { caneta: 'ja', entrada: 'anuncio', perfil: 'P02', ua: 'and_ig', w: 360, nav: 'reabrir' },
    // Link de retomada do e-mail: com o lead completo (preco da caneta) e com o lead sem a caneta (o web-lead de hoje).
    { caneta: 'ja', entrada: 'anuncio', perfil: 'P01', ua: 'ios_ig', w: 390, resumeAnswers: lead('v4') },
    { caneta: 'ja', entrada: 'anuncio', perfil: 'P01', ua: 'and_fb', w: 360, resumeAnswers: lead('v4_sem_caneta') },
  ];
  // Links curtos do organico (10/12/2026): da pagina /reels/ e /tiktok/ ate a Cakto, com as utm do link e fora do teste A/B.
  // O /reels/ entra como a bio do Instagram (que acrescenta utm proprias) e com lp e site, que tem de sair.
  V4.push({ caneta: 'ja', entrada: 'anuncio', perfil: 'P01', ua: 'ios_ig', w: 390, curto: { url: '/reels/?utm_source=ig&utm_medium=social&utm_content=link_in_bio&fbclid=IwTESTE&lp=pagina&site=1', utm: { utm_source: 'instagram', utm_medium: 'organic', utm_campaign: 'tribbofitreels', utm_content: 'link_in_bio', fbclid: 'IwTESTE' } } },
    { caneta: 'ja', entrada: 'anuncio', perfil: 'P04', ua: 'and_chrome', w: 360, curto: { url: '/tiktok/', utm: { utm_source: 'tiktok', utm_medium: 'organic', utm_campaign: 'tiktok_caneta' } } });
  for (const c of V4) C.push({ grupo: 'v4', variant: 'v4', engine: eng(c.ua), net: 'normal', ...c });
  return C.map((c) => ({ rotulo: `${c.grupo} ${c.variant} ${c.perfil} ${c.ua} ${c.w} ${c.net}${c.fault ? ' ' + c.fault : ''}${c.nav ? ' ' + c.nav : ''}${c.grupo === 'v4' ? ` caneta=${c.caneta}${c.entrada ? ' ' + c.entrada : ''}${c.remedio ? ' ' + c.remedio : ''}${c.dose ? ' dose=' + c.dose : ''}${c.freqOutro ? ' freq=outro' : ''}${c.ref ? ' ref' : ''}${c.curto ? ' ' + c.curto.url.split('?')[0] : ''}${c.semApp ? ' sem-telas-app' : ''}${c.desafio ? ' desafio=' + c.desafio : ''}${c.alem ? ' alem=' + c.alem : ''}${c.evento ? ' evento=' + c.evento : ''}` : ''}`, args: ['quiz.mjs', JSON.stringify(c)], env: {}, avalia: (j) => (j.ok ? null : j.falhas.join(' | ')) }));
}

// ---- As 48 checagens da building ----
function buildings() {
  const C = [];
  for (const e of ['webkit', 'chromium']) for (const w of ['360', '390']) for (const s of ['fast', 'slow']) for (const pf of ['f_lose_gym', 'f_lose_home_pain', 'm_gain_gym', 'f_def_body']) C.push({ MODE: 'normal', VAR: '1', a: [e, w, s, pf] });
  for (const e of ['webkit', 'chromium']) {
    C.push({ MODE: 'skew', VAR: '1', a: [e, '360', 'fast', 'f_lose_gym'] }, { MODE: 'stop', VAR: '1', a: [e, '390', 'fast', 'f_lose_gym'] }, { MODE: 'montar', VAR: '1', a: [e, '360', 'fast', 'f_lose_home_pain'] },
      { MODE: 'normal', VAR: '0', a: [e, '360', 'fast', 'f_lose_gym'] }, { MODE: 'skew', VAR: '0', a: [e, '360', 'fast', 'f_lose_gym'] });
  }
  for (const u of ['ios_ig', 'ios_fb', 'ios_safari']) C.push({ MODE: 'nan', VAR: '1', UA: u, a: ['webkit', '390', 'fast', 'f_lose_gym'] });
  for (const u of ['and_chrome', 'and_ig', 'and_fb']) C.push({ MODE: 'nan', VAR: '1', UA: u, a: ['chromium', '360', 'fast', 'f_lose_gym'] });
  // V4, anuncio de caneta (com o passo da caneta no "montando"): imagens lentas e as falhas da animacao.
  for (const [e, u, w] of [['webkit', 'ios_ig', '390'], ['chromium', 'and_fb', '360']]) for (const m of ['normal', 'skew', 'stop', 'nan', 'montar']) C.push({ MODE: m, VAR: '1', V4: '1', UA: u, a: [e, w, 'slow', 'f_lose_gym'] });
  return C.map((c) => ({
    rotulo: `building ${c.MODE} ${c.V4 ? 'v4-caneta' : c.VAR === '1' ? 'v3' : 'control'} ${c.UA || ''} ${c.a.join(' ')}`,
    args: ['building.mjs', ...c.a], env: { MODE: c.MODE, VAR: c.VAR, UA: c.UA || '', V4: c.V4 || '' },
    avalia: (j) => {
      const espera = { nan: 'tick', stop: 'limite', montar: 'montar' }[c.MODE];
      const max = c.MODE === 'stop' ? 13.5 : c.MODE === 'nan' ? 4 : 11;
      const erros = j.erros || [];
      const p = [];
      if (j.lead_form_vezes !== 1) p.push(`formulario aberto ${j.lead_form_vezes} vez(es)`);
      if (!(+j.ate_form_s <= max)) p.push(`${j.ate_form_s} s ate o formulario (max ${max})`);
      if (espera ? !(erros.length === 1 && erros[0].erro === espera) : erros.length) p.push(`evento de erro: ${JSON.stringify(erros)}`);
      if ((j.log || []).length) p.push(j.log.join(' ; '));
      return p.length ? p.join(' | ') : null;
    },
  }));
}

const lista = [...(fazQuiz ? percursos() : []), ...(fazBuilding ? buildings() : [])];
const srv = await sobeServidor(PORTA);
fs.mkdirSync(path.join(AQUI, 'saida'), { recursive: true });
const arqSaida = path.join(AQUI, 'saida', `resultados-${new Date().toISOString().replace(/[:.]/g, '-')}.jsonl`);
console.log(`Robo do /quiz2/: ${lista.length} percursos, ${PARALELO} de cada vez, previa em http://127.0.0.1:${PORTA}/quiz2/`);
const t0 = Date.now();
const res = [];
let i = 0;
await new Promise((fim) => {
  let ativos = 0;
  const proximo = () => {
    while (ativos < PARALELO && i < lista.length) {
      const c = lista[i++]; ativos++;
      const pr = spawn(process.execPath, c.args, { cwd: AQUI, env: { ...process.env, ...c.env, PORTA: String(PORTA) } });
      let out = '';
      pr.stdout.on('data', (d) => (out += d)); pr.stderr.on('data', (d) => (out += d));
      pr.on('close', () => {
        let j = null; try { j = JSON.parse(out.trim().split('\n').pop()); } catch (e) { /* */ }
        const falha = j ? c.avalia(j) : `saida invalida: ${out.slice(-300)}`;
        const r = { rotulo: c.rotulo, ok: !falha, falha, tempo_s: j && j.tempo_s };
        res.push(r); fs.appendFileSync(arqSaida, JSON.stringify({ ...r, detalhe: j }) + '\n');
        console.log(`${r.ok ? 'OK   ' : 'FALHA'} ${c.rotulo}${falha ? '  -> ' + falha.slice(0, 300) : ''}`);
        ativos--;
        if (i < lista.length) proximo(); else if (!ativos) fim();
      });
    }
  };
  proximo();
});
srv.close();
const falhas = res.filter((r) => !r.ok);
console.log(`\n${res.length - falhas.length} de ${res.length} passaram em ${Math.round((Date.now() - t0) / 60000)} min. Detalhes: ${path.relative(process.cwd(), arqSaida)}`);
console.log(falhas.length ? 'NAO FACA O PUSH: corrija as falhas acima e rode de novo.' : 'Tudo passou: pode fazer o push.');
process.exit(falhas.length ? 1 : 0);
