// Previa local do site (a raiz do repositorio) para o robo de teste, em 127.0.0.1 (ou na rede Wi-Fi, se pedir). Sem dependencia.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.mp4': 'video/mp4', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };

// host: '127.0.0.1' (padrao, so este Mac) ou '0.0.0.0' para abrir no celular na mesma rede Wi-Fi (so para conferir a tela).
// Previa no celular (previa = true): nas paginas HTML entra um script que responde no lugar do Supabase e do PostHog,
// como o robo faz. Nada vai para o PROD (nenhum lead, nenhum evento), e o cadastro passa (o PROD so aceita tribbofit.com.br).
const SIMULA = `<script>(function(){var f=window.fetch.bind(window);function ok(b){return Promise.resolve(new Response(JSON.stringify(b),{status:200,headers:{'Content-Type':'application/json'}}));}
window.fetch=function(u,o){u=String(u&&u.url||u);if(/posthog\\.com/.test(u))return ok({});if(/supabase\\.co/.test(u)){if(/web-lead$/.test(u))return ok({lead_id:'11111111-2222-3333-4444-555555555555',handoff_token:'tok-previa',resume_token:'x.0123456789abcdef'});if(/web-lead-resume/.test(u))return ok({});return ok({});}return f(u,o);};
var b=navigator.sendBeacon&&navigator.sendBeacon.bind(navigator);if(b)navigator.sendBeacon=function(u,d){u=String(u);if(/posthog\\.com|supabase\\.co/.test(u))return true;return b(u,d);};
console.info('[previa] Supabase e PostHog simulados: nada vai para o PROD');})();</script>`;

export function sobeServidor(porta, host = '127.0.0.1', previa = false) {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let arq = path.join(RAIZ, p);
    if (!arq.startsWith(RAIZ)) { res.writeHead(403); res.end(); return; }
    if (fs.existsSync(arq) && fs.statSync(arq).isDirectory()) arq = path.join(arq, 'index.html');
    fs.readFile(arq, (err, dados) => {
      if (err) { res.writeHead(404); res.end('nao achei'); return; }
      if (previa && arq.endsWith('.html')) dados = Buffer.from(dados.toString('utf8').replace(/<head>/i, (m) => m + SIMULA), 'utf8');
      const cab = { 'Content-Type': TIPOS[path.extname(arq).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store', 'Accept-Ranges': 'bytes' };
      // Pedacos (Range): o Safari do iPhone e do Mac so toca video se o servidor responder 206 (sem isso, o video fica preto).
      const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
      if (m) {
        const total = dados.length;
        let ini = m[1] === '' ? total - Number(m[2]) : Number(m[1]);
        let fim = m[1] !== '' && m[2] !== '' ? Math.min(Number(m[2]), total - 1) : total - 1;
        if (ini < 0) ini = 0;
        if (ini > fim || ini >= total) { res.writeHead(416, { 'Content-Range': `bytes */${total}` }); res.end(); return; }
        res.writeHead(206, { ...cab, 'Content-Range': `bytes ${ini}-${fim}/${total}`, 'Content-Length': fim - ini + 1 });
        res.end(req.method === 'HEAD' ? undefined : dados.subarray(ini, fim + 1));
        return;
      }
      res.writeHead(200, { ...cab, 'Content-Length': dados.length });
      res.end(req.method === 'HEAD' ? undefined : dados);
    });
  });
  return new Promise((ok, falha) => { srv.on('error', falha); srv.listen(porta, host, () => ok(srv)); });
}
