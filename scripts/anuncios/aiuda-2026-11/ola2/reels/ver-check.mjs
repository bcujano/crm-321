// Resume la salida de `hyperframes check --json`: errores (y avisos con -a). Uso: node ver-check.mjs check.json [-a]
import fs from 'fs';
const txt = fs.readFileSync(process.argv[2], 'utf8');
const j = JSON.parse(txt.slice(txt.indexOf('{')));
console.log('ok', j.ok);
for (const k of ['lint', 'runtime', 'layout', 'motion', 'contrast', 'craft']) {
  for (const f of (j[k]?.findings || j[k]?.issues || [])) {
    if (f.severity === 'error' || process.argv[3] === '-a') console.log(k, f.severity, f.code, (f.message || '').slice(0, 150), f.selector || '', f.time ?? '');
  }
}
