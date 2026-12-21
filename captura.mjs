// Paso 2: saca las fotos del lente. Uso: node captura.mjs   (necesita Node 22 o superior y Google Chrome)
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const N = 300, ANCHO = 900, ALTO = 1600;
const aqui = fileURLToPath(new URL('.', import.meta.url)), salida = join(aqui, 'web', 'cuadros'), perfil = join(tmpdir(), `lente-${process.pid}`);
const CHROME = process.env.CHROME ?? {
  darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  win32: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
}[process.platform] ?? 'google-chrome';
const pagina = `${pathToFileURL(join(aqui, 'render.html'))}?w=${ANCHO}&h=${ALTO}`;
const chrome = spawn(CHROME, ['--headless=new', '--allow-file-access-from-files', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []), '--remote-debugging-port=0', `--user-data-dir=${perfil}`, pagina]);
const puerto = await new Promise(res => chrome.stderr.on('data', d => { const m = String(d).match(/127\.0\.0\.1:(\d+)/); if (m) res(m[1]); }));
let pestana;
while (!pestana) { await new Promise(r => setTimeout(r, 300)); pestana = (await (await fetch(`http://127.0.0.1:${puerto}/json`)).json()).find(t => t.type === 'page'); }
const ws = new WebSocket(pestana.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const espera = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); espera.get(m.id)?.(m); };
const ejecuta = expression => new Promise(res => { espera.set(++id, res); ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, returnByValue: true } })); }).then(m => { if (m.result.exceptionDetails) throw new Error(JSON.stringify(m.result.exceptionDetails)); return m.result.result.value; });
for (let i = 0; i < 60 && await ejecuta('typeof window.captura') !== 'function'; i++) await new Promise(r => setTimeout(r, 500));
mkdirSync(salida, { recursive: true });
for (let i = 0; i < N; i++) {
  const url = await ejecuta(`captura(${i / (N - 1)})`);
  writeFileSync(join(salida, `${String(i).padStart(3, '0')}.webp`), Buffer.from(url.split(',')[1], 'base64'));
  if (i % 50 === 0) console.log(`${i} de ${N}`);
}
ws.close(); chrome.kill(); await new Promise(r => chrome.on('exit', r)); rmSync(perfil, { recursive: true, force: true });
console.log('Listo. Abre web/index.html y desliza.');
