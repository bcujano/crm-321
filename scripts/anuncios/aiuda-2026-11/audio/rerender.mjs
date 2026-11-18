// Vuelve a renderizar reels de AiUDA (HyperFrames 0.8.188) y deja el video mudo en audio/<id>/sin-audio.mp4,
// para que poner_audio.py lo mezcle con la voz ya guardada (no gasta voz). Uso: node rerender.mjs id [id …]
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const BASE = resolve(AQUI, '..');
const DIRS = {
  'r1-visto': 'ola2/reels/r1-visto', 'r2-kit': 'ola2/reels/r2-kit', 'r3-noche': 'ola2/reels/r3-noche',
  'o3-r1-cronometro': 'ola3/reels/o3-r1-cronometro', 'o3-r2-dxf': 'ola3/reels/o3-r2-dxf', 'o3-r3-excel': 'ola3/reels/o3-r3-excel',
};
const res = {};
for (const id of process.argv.slice(2)) {
  const dir = join(BASE, DIRS[id]);
  const check = execSync('npx -y hyperframes@0.8.188 check --json', { cwd: dir, encoding: 'utf8', maxBuffer: 64e6, stdio: ['ignore', 'pipe', 'ignore'] });
  writeFileSync(join(dirname(dir), `check-${id}.json`), check);
  const j = JSON.parse(check.slice(check.indexOf('{')));
  if (!j.ok) { res[id] = 'check en rojo'; continue; }
  const salida = join(AQUI, id, 'sin-audio.mp4');
  execSync(`npx -y hyperframes@0.8.188 render --quality looks --output "${salida}"`, { cwd: dir, stdio: 'ignore', maxBuffer: 64e6 });
  res[id] = 'ok';
  console.log(id, 'ok');
}
console.log(JSON.stringify(res));
