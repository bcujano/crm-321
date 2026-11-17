// Dibuja láminas HTML a PNG con el Chromium sin ventana de Playwright (sin dependencias).
// Uso: node dibujar.mjs <archivo.html> <salida.png> [ancho] [alto]   ·   o varios: node dibujar.mjs --lote a.html:a.png b.html:b.png
import { execFileSync } from 'child_process';
import os from 'os';
import path from 'path';
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
// «archivo.html#3» dibuja la lámina 3 de un carrusel (la página lee location.hash).
function dibujar(html, png, w = 1080, h = 1350) {
  const [archivo, ancla] = html.split('#');
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    '--allow-file-access-from-files', '--virtual-time-budget=8000', `--window-size=${w},${h}`,
    `--screenshot=${path.resolve(png)}`, 'file:///' + path.resolve(archivo).replaceAll('\\', '/') + (ancla ? '#' + ancla : '')], { stdio: 'ignore' });
  console.log(png);
}
const a = process.argv.slice(2);
// node dibujar.mjs --carrusel carruseles/c1.html 5 png/c1 c1  →  png/c1/c1-01.png … c1-05.png
if (a[0] === '--carrusel') for (let i = 1; i <= +a[2]; i++) dibujar(`${a[1]}#${i}`, `${a[3]}/${a[4]}-${String(i).padStart(2, '0')}.png`);
else if (a[0] === '--lote') for (const p of a.slice(1)) { const [h, o, w, al] = p.split(':'); dibujar(h, o, +w || 1080, +al || 1350); }
else dibujar(a[0], a[1], +a[2] || 1080, +a[3] || 1350);
