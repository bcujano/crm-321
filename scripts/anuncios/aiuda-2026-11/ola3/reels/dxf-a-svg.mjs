// Lee el plano.dxf REAL de la demostración y lo pasa a SVG con una línea por entidad (para animarlas en el reel o3-r2).
// Colores por capa como en un programa de CAD con fondo negro: MUROS blanco, PUERTAS rojo, TEXTO amarillo.
import fs from 'fs';
const [, , entrada, salida] = process.argv;
const t = fs.readFileSync(entrada, 'utf8').split(/\r?\n/);
const ents = [];
for (let i = 0; i < t.length - 1; i += 2) {
  if (t[i].trim() !== '0' || !['LINE', 'ARC', 'TEXT'].includes(t[i + 1].trim())) continue;
  const e = { tipo: t[i + 1].trim() };
  for (let j = i + 2; j < t.length - 1 && t[j].trim() !== '0'; j += 2) e[t[j].trim()] = t[j + 1].trim();
  ents.push(e);
}
const S = 92, X = (x) => 70 + x * S, Y = (y) => 60 + (7 - y) * S;
const color = { MUROS: '#f2f2f2', PUERTAS: '#ff4d4d', TEXTO: '#ffd84d' };
let n = 0, cuerpo = '';
for (const e of ents) {
  const c = color[e['8']] || '#ccc';
  if (e.tipo === 'LINE') cuerpo += `<line class="ent" id="e${n++}" x1="${X(+e['10'])}" y1="${Y(+e['20'])}" x2="${X(+e['11'])}" y2="${Y(+e['21'])}" stroke="${c}" stroke-width="3"/>`;
  if (e.tipo === 'ARC') { const r = +e['40'] * S, cx = X(+e['10']), cy = Y(+e['20']); cuerpo += `<path class="ent" id="e${n++}" d="M${cx + r} ${cy} A${r} ${r} 0 0 0 ${cx} ${cy - r}" fill="none" stroke="${c}" stroke-width="2.5"/>`; }
  if (e.tipo === 'TEXT') cuerpo += `<text class="ent" id="e${n++}" x="${X(+e['10'])}" y="${Y(+e['20'])}" fill="${c}" font-family="monospace" font-size="${+e['40'] * S * 0.8}">${e['1']}</text>`;
}
fs.writeFileSync(salida, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1060 780" width="1060" height="780">${cuerpo}</svg>`);
const capas = [...new Set(ents.map((e) => e['8']))];
console.log(JSON.stringify({ entidades: n, lineas: ents.filter((e) => e.tipo === 'LINE').length, arcos: ents.filter((e) => e.tipo === 'ARC').length, textos: ents.filter((e) => e.tipo === 'TEXT').length, capas }));
