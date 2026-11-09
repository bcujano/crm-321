// Demostración REAL para la ola 3 de AiUDA: la IA define un departamento, lo exporta a DXF (lo abre AutoCAD)
// y de esos mismos datos dibuja planta, axonometría, corte y sombras. Todo sale de PLANO; ninguna cifra se escribe a mano.
// Uso: node plano.mjs   → plano.dxf, planta.svg, axonometria.svg, corte.svg, sombras.svg, cuadro.json
import fs from 'fs';
const dir = new URL('.', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
const H = 2.5;          // altura de muros (m)
const E = 0.15;         // espesor de muro (m)
// Muros: [x1,y1,x2,y2] en metros (eje). Puertas: [x,y,ancho,'h'|'v'] abren hueco en el muro.
const PLANO = {
  nombre: 'Departamento de ejemplo · 2 dormitorios',
  muros: [
    [0, 0, 10, 0], [10, 0, 10, 7], [10, 7, 0, 7], [0, 7, 0, 0],   // perímetro 10 × 7
    [0, 4, 6, 4], [6, 0, 6, 7], [3, 4, 3, 7],                       // sala | dormitorios
    [6, 3, 10, 3], [6, 4.5, 10, 4.5], [8.5, 3, 8.5, 4.5],           // cocina | baño | lavandería | principal
  ],
  puertas: [[1.0, 4, 0.9, 'h'], [4.0, 4, 0.9, 'h'], [6, 1.2, 0.9, 'v'], [6.6, 3, 0.8, 'h'], [6.6, 4.5, 0.9, 'h'], [8.8, 3, 0.7, 'h'], [4.2, 0, 1.0, 'h']],
  ambientes: [
    { n: 'Sala y comedor', x: 0, y: 0, w: 6, h: 4 },
    { n: 'Cocina', x: 6, y: 0, w: 4, h: 3 },
    { n: 'Dormitorio 2', x: 0, y: 4, w: 3, h: 3 },
    { n: 'Dormitorio 3', x: 3, y: 4, w: 3, h: 3 },
    { n: 'Baño', x: 6, y: 3, w: 2.5, h: 1.5 },
    { n: 'Lavandería', x: 8.5, y: 3, w: 1.5, h: 1.5 },
    { n: 'Dormitorio principal', x: 6, y: 4.5, w: 4, h: 2.5 },
  ],
};
PLANO.ambientes[2].n = 'Dormitorio 1'; PLANO.ambientes[3].n = 'Dormitorio 2';

// ── muros con huecos de puerta ──
function tramos() {
  const out = [];
  for (const [x1, y1, x2, y2] of PLANO.muros) {
    const h = y1 === y2, a = h ? Math.min(x1, x2) : Math.min(y1, y2), b = h ? Math.max(x1, x2) : Math.max(y1, y2), c = h ? y1 : x1;
    const cortes = PLANO.puertas.filter(([px, py, w, o]) => (h ? o === 'h' && py === c && px >= a && px + w <= b : o === 'v' && px === c && py >= a && py + w <= b))
      .map(([px, py, w]) => [h ? px : py, (h ? px : py) + w]).sort((p, q) => p[0] - q[0]);
    let ini = a;
    for (const [s, e] of cortes) { if (s > ini) out.push(h ? [ini, c, s, c] : [c, ini, c, s]); ini = e; }
    if (b > ini) out.push(h ? [ini, c, b, c] : [c, ini, c, b]);
  }
  return out;
}
const T = tramos();

// ── DXF R12 (ASCII): capas MUROS, PUERTAS, TEXTO ──
const dxf = ['0', 'SECTION', '2', 'ENTITIES'];
const linea = (capa, x1, y1, x2, y2) => dxf.push('0', 'LINE', '8', capa, '10', x1, '20', y1, '30', 0, '11', x2, '21', y2, '31', 0);
for (const [x1, y1, x2, y2] of T) {   // muro con su espesor: dos líneas paralelas
  const h = y1 === y2, d = E / 2;
  if (h) { linea('MUROS', x1, y1 - d, x2, y2 - d); linea('MUROS', x1, y1 + d, x2, y2 + d); }
  else { linea('MUROS', x1 - d, y1, x2 - d, y2); linea('MUROS', x1 + d, y1, x2 + d, y2); }
}
for (const [px, py, w, o] of PLANO.puertas) {
  dxf.push('0', 'ARC', '8', 'PUERTAS', '10', px, '20', py, '30', 0, '40', w, '50', o === 'h' ? 0 : 0, '51', 90);
  if (o === 'h') linea('PUERTAS', px, py, px, py + w); else linea('PUERTAS', px, py, px + w, py);
}
for (const a of PLANO.ambientes) dxf.push('0', 'TEXT', '8', 'TEXTO', '10', a.x + 0.3, '20', a.y + a.h / 2, '30', 0, '40', 0.22, '1', `${a.n} ${(a.w * a.h).toFixed(2)} m2`);
dxf.push('0', 'ENDSEC', '0', 'EOF');
fs.writeFileSync(dir + 'plano.dxf', dxf.join('\n') + '\n');

// ── cuadro de áreas (sale de los ambientes, no se escribe a mano) ──
const cuadro = { ambientes: PLANO.ambientes.map((a) => ({ ambiente: a.n, m2: +(a.w * a.h).toFixed(2) })), lineas_dxf: dxf.filter((x) => x === 'LINE').length };
cuadro.total_m2 = +cuadro.ambientes.reduce((s, a) => s + a.m2, 0).toFixed(2);
cuadro.muros_ml = +T.reduce((s, [x1, y1, x2, y2]) => s + Math.hypot(x2 - x1, y2 - y1), 0).toFixed(2);
fs.writeFileSync(dir + 'cuadro.json', JSON.stringify(cuadro, null, 1));

// ── planta (SVG) ──
const S = 80, M = 60, tinta = '#14161a';
const svg = (w, h, cuerpo, fondo = '#ffffff') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="${fondo}"/>${cuerpo}</svg>`;
const P = (x, y) => [M + x * S, M + (7 - y) * S];
let pl = '';
for (const a of PLANO.ambientes) { const [x, y] = P(a.x, a.y + a.h); pl += `<text x="${x + a.w * S / 2}" y="${y + a.h * S / 2}" font-family="Inter,Arial" font-size="15" text-anchor="middle" fill="#55524a">${a.n}</text><text x="${x + a.w * S / 2}" y="${y + a.h * S / 2 + 20}" font-family="Inter,Arial" font-size="14" text-anchor="middle" fill="#8a867c">${(a.w * a.h).toFixed(2)} m²</text>`; }
for (const [x1, y1, x2, y2] of T) { const [a, b] = P(x1, y1), [c, d] = P(x2, y2); pl += `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${tinta}" stroke-width="${E * S}" stroke-linecap="square"/>`; }
for (const [px, py, w, o] of PLANO.puertas) { const [a, b] = P(px, py); const r = w * S; pl += o === 'h' ? `<path d="M${a} ${b} L${a} ${b - r} A${r} ${r} 0 0 1 ${a + r} ${b}" fill="none" stroke="#c2410c" stroke-width="2"/>` : `<path d="M${a} ${b} L${a + r} ${b} A${r} ${r} 0 0 0 ${a} ${b - r}" fill="none" stroke="#c2410c" stroke-width="2"/>`; }
fs.writeFileSync(dir + 'planta.svg', svg(10 * S + 2 * M, 7 * S + 2 * M, pl));

// ── axonometría isométrica: muros extruidos H, pintados de atrás hacia adelante ──
const ISO = (x, y, z) => [520 + (x - y) * 52 * Math.cos(Math.PI / 6), 560 - (x + y) * 52 * Math.sin(Math.PI / 6) - z * 52];
let ax = `<polygon points="${[[0, 0], [10, 0], [10, 7], [0, 7]].map(([x, y]) => ISO(x, y, 0).join(',')).join(' ')}" fill="#e9e4d8" stroke="#bdb6a6"/>`;
const caras = T.map(([x1, y1, x2, y2]) => ({ p: [[x1, y1, 0], [x2, y2, 0], [x2, y2, H], [x1, y1, H]], d: (x1 + x2 + y1 + y2) / 2, h: y1 === y2 }));
caras.sort((a, b) => b.d - a.d);
for (const c of caras) ax += `<polygon points="${c.p.map((q) => ISO(...q).join(',')).join(' ')}" fill="${c.h ? '#f7f3ea' : '#d9d2c3'}" stroke="${tinta}" stroke-width="1.6" stroke-linejoin="round"/>`;
fs.writeFileSync(dir + 'axonometria.svg', svg(1040, 760, ax, '#f2f0ea'));

// ── corte A-A por y = 2 (sala y cocina), mirando hacia +y ──
const yc = 2, CX = (x) => 60 + x * 80, CZ = (z) => 520 - z * 140;
let co = `<rect x="${CX(-0.2)}" y="${CZ(0)}" width="${10.4 * 80}" height="22" fill="${tinta}"/><rect x="${CX(-0.2)}" y="${CZ(H) - 22}" width="${10.4 * 80}" height="22" fill="${tinta}"/>`;
for (const [x1, y1, x2, y2] of T) if (x1 === x2 && Math.min(y1, y2) <= yc && Math.max(y1, y2) >= yc) co += `<rect x="${CX(x1) - E * 40}" y="${CZ(H)}" width="${E * 80}" height="${H * 140}" fill="${tinta}"/>`;
// lo que se ve más allá del corte: los muros horizontales con y > yc, del más lejano al más cercano (el cercano tapa al lejano);
// las puertas de esos muros se ven como vanos de 2,10 m
const lejos = PLANO.muros.filter(([, y1, , y2]) => y1 === y2 && y1 > yc && y1 < 7).sort((a, b) => b[1] - a[1]);
let fondo = '';
for (const [x1, y1, x2] of lejos) {
  const a = Math.min(x1, x2), b = Math.max(x1, x2);
  fondo += `<rect x="${CX(a)}" y="${CZ(H)}" width="${(b - a) * 80}" height="${H * 140}" fill="${y1 === lejos[lejos.length - 1][1] ? '#ece7dc' : '#e2dccf'}" stroke="#a9a397" stroke-width="1.5"/>`;
  for (const [px, py, w, o] of PLANO.puertas) if (o === 'h' && py === y1 && px >= a && px + w <= b) fondo += `<rect x="${CX(px)}" y="${CZ(2.1)}" width="${w * 80}" height="${2.1 * 140}" fill="#ffffff" stroke="#a9a397" stroke-width="1.5"/>`;
}
co = `<rect x="${CX(0)}" y="${CZ(H)}" width="${10 * 80}" height="${H * 140}" fill="#f4f1ea"/>` + fondo + co;
co += `<text x="${CX(10) + 26}" y="${CZ(H / 2)}" font-family="Inter,Arial" font-size="18" fill="#55524a">${H.toFixed(2)} m</text><text x="${CX(0)}" y="${CZ(0) + 60}" font-family="Inter,Arial" font-size="18" fill="#55524a">Corte A-A · y = ${yc} m</text>`;
fs.writeFileSync(dir + 'corte.svg', svg(1000, 640, co, '#ffffff'));

// ── sombras: sol desde el noroeste a 40° de altura; cada muro proyecta su sombra sobre el piso ──
const elev = 55 * Math.PI / 180, azi = 315 * Math.PI / 180, L = H / Math.tan(elev), dx = -Math.sin(azi) * L, dy = -Math.cos(azi) * L;
const piso = [[0, 0], [10, 0], [10, 7], [0, 7]].map(([x, y]) => P(x, y).join(',')).join(' ');
let so = `<defs><clipPath id="piso"><polygon points="${piso}"/></clipPath></defs><polygon points="${piso}" fill="#f4efe4"/><g clip-path="url(#piso)" fill="#14161a" opacity=".16">`;
for (const [x1, y1, x2, y2] of T) so += `<polygon points="${[[x1, y1], [x2, y2], [x2 + dx, y2 + dy], [x1 + dx, y1 + dy]].map(([x, y]) => P(x, y).join(',')).join(' ')}"/>`;
so += `</g><text x="${M}" y="${M - 22}" font-family="Inter,Arial" font-size="18" fill="#55524a">Sol desde el noroeste, ${Math.round(elev * 180 / Math.PI)}° de altura</text>`;
for (const [x1, y1, x2, y2] of T) { const [a, b] = P(x1, y1), [c, d] = P(x2, y2); so += `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${tinta}" stroke-width="${E * S}" stroke-linecap="square"/>`; }
fs.writeFileSync(dir + 'sombras.svg', svg(10 * S + 2 * M, 7 * S + 2 * M, so));
console.log(JSON.stringify(cuadro));
