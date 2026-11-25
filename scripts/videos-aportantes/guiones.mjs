// Guiones de los videos explicativos de /aportantes. Cada video es UN mundo isométrico que crece mientras la voz explica (una toma, la
// cámara se mueve; nada de tarjetas). Cada escena: titular grande, lo que dice la voz y lo que aparece cuando lo nombra.
// Reglas: ninguna cifra de lo que recibe el dueño ni promesa de ganancia (regla C); lo legal siempre remite al contrato y al abogado.
// La voz dice «tres dos uno» donde la pantalla dice «321».
import { C, P, BBOX, marco, union, caja, g, losa, maleza, cerca, arbol, edificio, persona, moneda, columnas, boveda, etiqueta, flecha, documento, altoEdificio } from './kit.mjs'

const PASTO = [[-3, -2.5], [-2, 2.8], [2.6, -1.4], [2.8, 2.9], [-3.3, 0.2], [0.4, -3.2], [1.9, 1.9], [-1.6, -3.3], [-0.6, 1.2]]
const ARBOLES = [[-3.5, -3.5], [-3.5, 3.5], [3.5, -3.5], [3.5, 3.5], [-3.5, 0], [0, 3.6], [3.6, 0], [0, -3.6]]
const arboles = (pref) => ARBOLES.map(([x, y], i) => arbol(`${pref}${i}`, x, y)).join('')
const idsArboles = (pref) => ARBOLES.map((_, i) => `${pref}${i}`)
/** Monedas dibujadas en un punto, para hacerlas viajar con «flujo». */
const monedas = (pref, n, [x, y]) => Array.from({ length: n }, (_, i) => moneda(`${pref}${i}`, x, y, 20)).join('')
const ids = (pref, n) => Array.from({ length: n }, (_, i) => `${pref}${i}`)
const pisos = (id, n) => [`${id}-base`, ...ids(`${id}-p`, n)]
const ventanas = (id, n) => { const r = []; for (let i = 0; i < n; i++) for (let w = 0; w < 4; w++) r.push(`${id}-v${i}-${w}a`, `${id}-v${i}-${w}b`); return r }
/** Volumen de alambre (proyecto en planos). */
function alambre(id, b, color = C.lima) {
  const { x0, x1, y0, y1, z0, z1 } = b
  const E = [P(x0, y0, z0), P(x1, y0, z0), P(x1, y1, z0), P(x0, y1, z0), P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)]
  BBOX.set(id, [Math.min(...E.map((p) => p[0])), Math.min(...E.map((p) => p[1])), Math.max(...E.map((p) => p[0])), Math.max(...E.map((p) => p[1]))])
  const L = [[x0, y0, z1, x1, y0, z1], [x1, y0, z1, x1, y1, z1], [x1, y1, z1, x0, y1, z1], [x0, y1, z1, x0, y0, z1], [x0, y1, z0, x1, y1, z0], [x1, y1, z0, x1, y0, z0], [x0, y1, z0, x0, y1, z1], [x1, y1, z0, x1, y1, z1], [x1, y0, z0, x1, y0, z1], [x0, y0, z0, x0, y0, z1]]
  return `<g id="${id}">` + L.map(([a, b2, c, d, e, f], i) => { const A = P(a, b2, c), B = P(d, e, f); return `<line id="${id}-a${i}" x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${B[0].toFixed(1)}" y2="${B[1].toFixed(1)}" stroke="${color}" stroke-width="4" stroke-dasharray="1" stroke-dashoffset="1" pathLength="1" stroke-linecap="round"/>` }).join('') + '</g>'
}
const H7 = altoEdificio({ pisos: 7 })

const HITOS = [[-9, 3], [-4.5, 1.5], [0, 0], [4.5, -1.5], [9, -3]]
const paso = (i) => [P(...HITOS[i])[0] - P(...HITOS[0])[0], P(...HITOS[i])[1] - P(...HITOS[0])[1]]

export const VIDEOS = [
  {
    id: 'fideicomiso', titulo: 'Qué es el fideicomiso y cómo protege tu aporte',
    mundo: () => [
      columnas('fiduc', -9.2, 1.2),
      losa('lote', { botado: true }), losa('lote-verde', { visible: false }), maleza('maleza', PASTO), cerca('cerca'),
      edificio('ed', { pisos: 7 }), boveda('bov', { x0: -4.4, x1: 4.4, y0: -4.4, y1: 4.4, z0: -0.5, z1: 8.4 }),
      persona('dueno', 7.4, 3.4), persona('dueno-feliz', 7.4, 3.4, C.lima, { brazos: true }),
      monedas('mv', 4, P(1.5, 1.5, 0.3)), monedas('mc', 6, P(0, 0, H7)),
      flecha('f-adm', P(-9.2, 1.2, 4.2), P(-4.4, 0, 6), { curva: -90 }),
      etiqueta('e-lote', P(0, 0), -330, -170, 'LOTE · SIN USO'),
      etiqueta('e-321', P(-1.6, 0, 4), -360, 60, '321: VALIDA · FONDOS · OBRA · VENTAS', C.lima),
      etiqueta('e-parte', P(7.4, 3.4, 3.4), 150, -90, 'TU PARTE', C.lima),
      documento('contrato', 1330, 250, { titulo: 'CONTRATO', giro: 5 }),
    ].join(''),
    escenas: [
      { titular: 'Tu terreno', voz: 'Tienes un terreno que hoy no te deja nada. La pregunta es cómo ponerlo a trabajar, sin perderlo de vista.', camara: { y: 40, s: 1.12 },
        acciones: [['aparece', 'dueno', 0], ['aparece', 'e-lote', 0.25], ['flujo', ids('mv', 4), [260, -260], 0.35]] },
      { titular: 'Fideicomiso', voz: 'Para eso existe el fideicomiso: un patrimonio separado, con reglas escritas. Tu terreno entra ahí, con un solo propósito: el proyecto.', camara: { y: 90, s: 0.9 },
        acciones: [['sale', 'e-lote', 0], ['aristas', 'bov', 9, 0.25], ['aparece', 'bov-caras', 0.4], ['aparece', 'bov-rotulo', 0.55], ['pulso', 'bov-rotulo', 0.8]] },
      { titular: 'Fiduciaria', voz: 'Una fiduciaria, que es una empresa regulada, lo administra y vela porque se cumpla lo que firmaron todos.', camara: { x: 230, y: 90, s: 0.78 },
        acciones: [['aparece', 'fiduc', 0.2], ['dibuja', 'f-adm', 0.55]] },
      { titular: 'El proyecto', voz: 'Dentro del fideicomiso, tres dos uno valida el proyecto, levanta los fondos, diseña, construye y vende.', camara: { y: 150, s: 0.8 },
        acciones: [['sale', 'f-adm', 0], ['cruza', 'lote', 'lote-verde', 0.05], ['sale', 'maleza', 0.05], ['sale', 'cerca', 0.05], ['sube', pisos('ed', 7), 0.15], ['aparece', 'ed-techo', 0.75], ['aparece', 'e-321', 0.55]] },
      { titular: 'Tu parte', voz: 'Cuando el proyecto se vende, el fideicomiso entrega a cada uno lo acordado. A ti, tu parte: unidades, un porcentaje de las ventas, o las dos.', camara: { x: -60, y: 120, s: 0.82 },
        acciones: [['sale', 'e-321', 0], ['luces', ventanas('ed', 7), 0.1], ['flujo', ids('mc', 6), [P(7.4, 3.4, 3)[0] - P(0, 0, H7)[0], P(7.4, 3.4, 3)[1] - P(0, 0, H7)[1]], 0.3], ['cruza', 'dueno', 'dueno-feliz', 0.45], ['aparece', 'e-parte', 0.55]] },
      { titular: 'Por escrito', voz: 'Todo queda en el contrato. Lo revisas con tu abogado, y la reunión es solo para firmar.', camara: { x: -170, y: 100, s: 0.78 },
        acciones: [['sale', 'e-parte', 0], ['aparece', 'contrato', 0.15], ['sello', 'contrato-sello', 0.6]] },
    ],
  },
  {
    id: 'reparto', titulo: 'Cómo recibes tu parte: tres formas',
    mundo: () => [
      marco('torta', [1260, 350, 1620, 590]), marco('acuerdo-zona', [0, 0, 0, 0]),
      g('ed-todo', losa('lote') + arboles('ar') + edificio('ed', { pisos: 7 }) + persona('dueno', -6, 4.6) + persona('dueno-feliz', -6, 4.6, C.lima, { brazos: true }) + monedas('mc', 6, P(0, 0, H7)), true),
      etiqueta('e-uni', P(-1.6, 0, 3.5), -330, -120, 'TUS UNIDADES', C.lima),
      `<g id="torta" opacity="0"><g transform="translate(1440 430)"><ellipse cx="0" cy="40" rx="170" ry="70" fill="#a02f00"/><rect x="-170" y="0" width="340" height="40" fill="#a02f00"/><ellipse cx="0" cy="0" rx="170" ry="70" fill="${C.hielo}" stroke="${C.tinta}" stroke-width="3"/><path id="torta-cuna" d="M0 0 L0 -70 A170 70 0 0 1 150 33 Z" fill="${C.lava}" stroke="${C.tinta}" stroke-width="3"/><text x="0" y="140" text-anchor="middle" font-family="Anton" font-size="38" letter-spacing="2" fill="${C.hielo}">% DE LAS VENTAS</text></g></g>`,
      etiqueta('e-ava', [380, 330], 0, 0, 'AVALÚO DEL TERRENO'), etiqueta('e-nor', [380, 450], 0, 0, 'LO QUE PERMITE CONSTRUIR'), etiqueta('e-pre', [380, 570], 0, 0, 'EL PRECIO QUE ESPERAS'),
      flecha('f1', [720, 330], [1200, 420], { curva: 40 }), flecha('f2', [760, 450], [1200, 450], { curva: 0 }), flecha('f3', [720, 570], [1200, 480], { curva: -40 }),
      documento('acuerdo', 1230, 260, { titulo: 'ACUERDO', giro: 3 }),
    ].join('') + union('ed-todo', ['lote', 'ed-techo', 'dueno']),
    escenas: [
      { titular: 'Tu parte', voz: 'Tu terreno entra al proyecto. A cambio, recibes tu parte, y hay tres formas de recibirla.', camara: { y: 130, s: 0.9 }, acciones: [['aparece', 'dueno', 0], ['sube', pisos('ed', 7), 0], ['aparece', 'ed-techo', 0.3], ['pulso', 'ed-techo', 0.6]] },
      { titular: 'Unidades', voz: 'La primera: unidades terminadas. Departamentos o locales que son tuyos, para vivir, rentar o vender cuando quieras.', camara: { x: 120, y: 130, s: 0.95 },
        acciones: [['luces', ventanas('ed', 7).filter((v) => /-v[25]-/.test(v)), 0.25], ['aparece', 'e-uni', 0.35]] },
      { titular: 'Porcentaje', voz: 'La segunda: un porcentaje de las ventas. No tienes que vender nada; tu parte llega a medida que el proyecto se vende.', camara: { x: -180, y: 120, s: 0.82 },
        acciones: [['sale', 'e-uni', 0], ['aparece', 'torta', 0.2], ['pulso', 'torta-cuna', 0.55], ['flujo', ids('mc', 6), [1440 - P(0, 0, H7)[0], 430 - P(0, 0, H7)[1]], 0.45]] },
      { titular: 'Las dos', voz: 'La tercera mezcla las dos: una parte en unidades y otra en porcentaje.', camara: { x: -40, y: 120, s: 0.8 },
        acciones: [['aparece', 'e-uni', 0.15], ['cruza', 'dueno', 'dueno-feliz', 0.4]] },
      { titular: 'Se negocia', voz: 'Cuál te conviene y cuánto, se define con el avalúo de tu terreno, lo que permite construir la normativa y el precio que esperas. Y queda por escrito.', camara: { x: 0, y: 0, s: 1 },
        acciones: [['sale', 'e-uni', 0], ['sale', 'torta', 0], ['sale', 'ed-todo', 0], ['aparece', 'e-ava', 0.1], ['aparece', 'e-nor', 0.22], ['aparece', 'e-pre', 0.34], ['dibuja', 'f1', 0.5], ['dibuja', 'f2', 0.55], ['dibuja', 'f3', 0.6], ['aparece', 'acuerdo', 0.7], ['sello', 'acuerdo-sello', 0.85]] },
    ],
  },
  {
    id: 'quien', titulo: 'Quién pone qué en la alianza',
    mundo: () => [
      columnas('fiduc', 9.6, -1.2), losa('lote'), arboles('ar'), edificio('ed', { pisos: 7 }), boveda('bov', { x0: -4.4, x1: 4.4, y0: -4.4, y1: 4.4, z0: -0.5, z1: 8.4 }),
      persona('dueno', -6.4, 3.6), persona('v1', 5.6, 5.6, C.lava), persona('v2', 6.6, 4.4, C.lava),
      etiqueta('e-tu', P(-6.4, 3.6, 2.6), -150, -110, 'TÚ: EL TERRENO', C.lima),
      etiqueta('e-a', P(-1.6, -1.6, 0.5), -420, -330, 'VALIDA EL PROYECTO', C.lima), etiqueta('e-b', P(-1.6, -1.6, 0.5), -420, -260, 'LEVANTA LOS FONDOS', C.lima), etiqueta('e-c', P(-1.6, -1.6, 0.5), -420, -190, 'CRÉDITO BANCARIO', C.lima),
      etiqueta('e-d', P(1.6, 0, 4), 360, -260, 'DISEÑO Y PERMISOS', C.lima), etiqueta('e-e', P(1.6, 0, 4), 360, -190, 'CONSTRUCCIÓN', C.lima), etiqueta('e-f', P(6.6, 4.4, 2.6), 200, -60, 'FUERZA DE VENTAS', C.lima),
    ].join(''),
    escenas: [
      { titular: 'Tú', voz: 'Tu aporte es el terreno. No tienes que dirigir una obra ni manejar permisos.', camara: { x: 160, y: 60, s: 1.05 }, acciones: [['aparece', 'dueno', 0.1], ['aparece', 'e-tu', 0.3], ['pulso', 'lote', 0.6]] },
      { titular: '321', voz: 'Tres dos uno se encarga de todo lo demás: valida el proyecto, levanta los fondos y consigue el crédito bancario.', camara: { x: 60, y: 110, s: 0.86 },
        acciones: [['sale', 'e-tu', 0], ['aparece', 'e-a', 0.3], ['aparece', 'e-b', 0.5], ['aparece', 'e-c', 0.7]] },
      { titular: 'Obra y ventas', voz: 'Diseña, tramita los permisos, construye, y pone la fuerza de ventas y la estrategia comercial para vender.', camara: { x: -60, y: 150, s: 0.8 },
        acciones: [['sale', 'e-a', 0], ['sale', 'e-b', 0], ['sale', 'e-c', 0], ['aparece', 'e-d', 0.1], ['sube', pisos('ed', 7), 0.2], ['aparece', 'ed-techo', 0.6], ['aparece', 'e-e', 0.45], ['aparece', 'v1', 0.65], ['aparece', 'v2', 0.7], ['aparece', 'e-f', 0.75]] },
      { titular: 'Fiduciaria', voz: 'Y la fiduciaria administra el fideicomiso, para que cada parte reciba lo que se firmó.', camara: { x: -160, y: 140, s: 0.74 },
        acciones: [['sale', 'e-d', 0], ['sale', 'e-e', 0], ['sale', 'e-f', 0], ['aparece', 'fiduc', 0.15], ['aristas', 'bov', 9, 0.35], ['aparece', 'bov-caras', 0.5], ['aparece', 'bov-rotulo', 0.6]] },
    ],
  },
  {
    id: 'fondos', titulo: 'Cómo financiamos el proyecto: fondos, crédito y ventas',
    mundo: () => [
      columnas('banco', 9.6, -1.4, { rotulo: 'BANCO' }), losa('lote'), arboles('ar'),
      alambre('plano', { x0: -1.6, x1: 1.6, y0: -1.6, y1: 1.6, z0: 0, z1: H7 }),
      edificio('ed', { pisos: 7 }),
      persona('i1', -8.4, -2.4, C.hielo), persona('i2', -9.4, -0.6, C.hielo), persona('i3', -8.2, 1.2, C.hielo),
      persona('v1', 4.8, 6.4, C.lava), persona('v2', 6, 5.6, C.lava), persona('v3', 7, 4.6, C.lava), persona('dueno', -5.8, 5.2),
      monedas('mi', 6, P(-8.6, -0.6, 2)), monedas('mb', 6, P(9.6, -1.4, 3)),
      etiqueta('e-val', P(0, 0, 4), -380, -230, 'NORMATIVA · MERCADO · A QUIÉN SE VENDE', C.lima),
      etiqueta('e-inv', P(-8.6, -0.6, 2.6), 60, -170, 'INVERSIONISTAS', C.lima), etiqueta('e-ban', P(9.6, -1.4, 4), -60, -120, 'CRÉDITO BANCARIO', C.lima),
      etiqueta('e-ven', P(6, 5.6, 2.6), 180, -80, 'FUERZA DE VENTAS · ESTRATEGIA', C.lima), etiqueta('e-tu', P(-5.8, 5.2, 2.6), -160, -80, 'TU APORTE: EL TERRENO', C.lima),
    ].join(''),
    escenas: [
      { titular: 'Validar', voz: 'Antes de construir, validamos el proyecto: qué permite la normativa, qué conviene construir y a quién se le va a vender.', camara: { y: 70, s: 1.02 },
        acciones: [['aristas', 'plano', 10, 0.2], ['aparece', 'e-val', 0.5]] },
      { titular: 'Fondos', voz: 'Después levantamos los fondos: presentamos el proyecto a inversionistas para reunir el capital que la obra necesita.', camara: { x: 220, y: 90, s: 0.8 },
        acciones: [['sale', 'e-val', 0], ['aparece', 'i1', 0.15], ['aparece', 'i2', 0.2], ['aparece', 'i3', 0.25], ['aparece', 'e-inv', 0.35], ['flujo', ids('mi', 6), [P(0, 0, 3)[0] - P(-8.6, -0.6, 2)[0], P(0, 0, 3)[1] - P(-8.6, -0.6, 2)[1]], 0.45]] },
      { titular: 'Crédito', voz: 'Cuando conviene, gestionamos el crédito bancario para la construcción.', camara: { x: -200, y: 90, s: 0.8 },
        acciones: [['sale', 'e-inv', 0], ['aparece', 'banco', 0.15], ['aparece', 'e-ban', 0.35], ['flujo', ids('mb', 6), [P(0, 0, 3)[0] - P(9.6, -1.4, 3)[0], P(0, 0, 3)[1] - P(9.6, -1.4, 3)[1]], 0.4]] },
      { titular: 'Ventas', voz: 'Y armamos la fuerza de ventas y la estrategia comercial para vender las unidades.', camara: { x: -80, y: 140, s: 0.82 },
        acciones: [['sale', 'e-ban', 0], ['sale', 'plano', 0.05], ['sube', pisos('ed', 7), 0.1], ['aparece', 'ed-techo', 0.45], ['aparece', 'v1', 0.5], ['aparece', 'v2', 0.55], ['aparece', 'v3', 0.6], ['aparece', 'e-ven', 0.7]] },
      { titular: 'Tú, el terreno', voz: 'Tú pones el terreno. De conseguir el resto, nos encargamos nosotros. Las condiciones de cada financiamiento quedan por escrito.', camara: { x: 100, y: 130, s: 0.86 },
        acciones: [['sale', 'e-ven', 0], ['aparece', 'dueno', 0.15], ['aparece', 'e-tu', 0.3], ['luces', ventanas('ed', 7), 0.4]] },
    ],
  },
  {
    id: 'normativa', titulo: 'Qué se puede construir en tu terreno',
    mundo: () => [
      losa('lote'),
      `<g id="pin" opacity="0">${(() => { const [x, y] = P(0, 0, 0); return `<path d="M${x} ${y - 20} c-40 -50 -46 -70 -46 -96 a46 46 0 0 1 92 0 c0 26 -6 46 -46 96z" fill="${C.lava}" stroke="${C.tinta}" stroke-width="4"/><circle cx="${x}" cy="${y - 118}" r="16" fill="${C.noche}"/>` })()}</g>`,
      marco('pin', [P(0, 0)[0] - 50, P(0, 0)[1] - 160, P(0, 0)[0] + 50, P(0, 0)[1]]), marco('retiros', [P(-3, 3)[0], P(-3, -3)[1], P(3, -3)[0], P(3, 3)[1]]),
      boveda('lim', { x0: -3, x1: 3, y0: -3, y1: 3, z0: 0, z1: 6.6 }, 'ALTURA MÁXIMA'),
      g('retiros', `<polygon points="${[P(-3, -3), P(3, -3), P(3, 3), P(-3, 3)].map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(' ')}" fill="rgba(212,255,58,.18)" stroke="${C.lima}" stroke-width="4" stroke-dasharray="14 10"/>`),
      edificio('ed', { pisos: 6, h: 1, base: 0.01, ancho: 2.6, conTecho: true }),
      etiqueta('e-zon', P(0, 0, 0), -300, -260, 'ZONIFICACIÓN DEL MUNICIPIO'), etiqueta('e-alt', P(3, 3, 6.6), 220, -40, 'PISOS Y ALTURA', C.lima),
      etiqueta('e-ret', P(3.5, 0, 0), 250, 40, 'RETIROS', C.lima), etiqueta('e-cabe', P(2.6, 0, 3), 300, -120, 'LO QUE CABE', C.lima),
    ].join(''),
    escenas: [
      { titular: 'Zonificación', voz: 'Cada lote de Quito tiene una zonificación: la regla del Municipio que dice qué se puede construir ahí.', camara: { y: 30, s: 1.12 }, acciones: [['aparece', 'pin', 0.15], ['aparece', 'e-zon', 0.4]] },
      { titular: 'Pisos y altura', voz: 'Esa regla fija cuántos pisos y qué altura puede tener un edificio en tu terreno.', camara: { y: 110, s: 0.9 }, acciones: [['sale', 'pin', 0], ['sale', 'e-zon', 0], ['aristas', 'lim', 9, 0.2], ['aparece', 'lim-caras', 0.35], ['aparece', 'lim-rotulo', 0.5], ['aparece', 'e-alt', 0.55]] },
      { titular: 'Retiros', voz: 'También dice cuánto hay que dejar libre hacia la calle y los vecinos: son los retiros.', camara: { y: 70, s: 1.02 }, acciones: [['sale', 'e-alt', 0], ['aparece', 'retiros', 0.25], ['aparece', 'e-ret', 0.45], ['pulso', 'retiros', 0.7]] },
      { titular: 'Lo que cabe', voz: 'Con esos datos sabemos qué proyecto cabe en tu terreno. Es lo primero que revisamos, y es la base para saber cómo te pagamos.', camara: { y: 120, s: 0.88 },
        acciones: [['sale', 'e-ret', 0], ['sube', pisos('ed', 6), 0.15], ['aparece', 'ed-techo', 0.55], ['aparece', 'e-cabe', 0.6], ['luces', ventanas('ed', 6), 0.7]] },
    ],
  },
  {
    id: 'papeles', titulo: 'Qué papeles necesitas',
    mundo: () => [
      documento('d1', 380, 300, { titulo: 'ESCRITURAS', giro: -6 }), documento('d2', 700, 280, { titulo: 'GRAVÁMENES', giro: 3 }),
      documento('d3', 1020, 300, { titulo: 'PREDIAL AL DÍA', giro: -3 }),
      persona('h1', 7.56, -3.47, C.lima, { escala: 1.5 }), persona('h2', 10.3, -4.4, C.lava, { escala: 1.5 }), persona('h3', 11.2, -7.2, C.hielo, { escala: 1.5 }),
      etiqueta('e-reg', [520, 760], 0, 0, 'REGISTRO DE LA PROPIEDAD', C.lima), etiqueta('e-num', [1150, 760], 0, 0, 'AQUÍ ESTÁ TU NÚMERO DE PREDIO', C.lima),
    ].join(''),
    escenas: [
      { titular: 'Escrituras', voz: 'El documento principal son las escrituras de tu terreno, inscritas a nombre de quien aporta.', camara: { x: 300, y: 40, s: 1.15 }, acciones: [['aparece', 'd1', 0.15], ['sello', 'd1-sello', 0.6]] },
      { titular: 'Gravámenes', voz: 'El certificado de gravámenes muestra si el terreno tiene deudas, hipotecas o prohibiciones. Se pide en el Registro de la Propiedad.', camara: { x: 120, y: 30, s: 1.05 }, acciones: [['aparece', 'd2', 0.15], ['aparece', 'e-reg', 0.55], ['sello', 'd2-sello', 0.75]] },
      { titular: 'Predial', voz: 'El impuesto predial al día evita sorpresas. Ahí también está tu número de predio.', camara: { x: -40, y: 20, s: 1 }, acciones: [['sale', 'e-reg', 0], ['aparece', 'd3', 0.15], ['aparece', 'e-num', 0.5], ['sello', 'd3-sello', 0.7]] },
      { titular: 'Todos firman', voz: 'Y si el terreno tiene varios dueños, como hermanos que heredaron, todos participan y todos firman.', camara: { x: -60, y: 0, s: 0.92 }, acciones: [['sale', 'e-num', 0], ['aparece', 'h1', 0.2], ['aparece', 'h2', 0.3], ['aparece', 'h3', 0.4]] },
    ],
  },
  {
    id: 'camino', titulo: 'Cómo llegas a la reunión solo a firmar',
    mundo: () => {
      const hitos = [[-9, 3], [-4.5, 1.5], [0, 0], [4.5, -1.5], [9, -3]]
      const nombres = ['PRECALIFICAS', 'VIDEOLLAMADA', 'PROPUESTA', 'TU ABOGADO', 'FIRMA']
      const suelo = g('suelo', caja({ x0: -12, x1: 12, y0: -6, y1: 6, z0: -0.5, z1: 0 }, { top: C.lote, izq: C.loteLado, der: C.loteLado }), true)
      const camino = `<polyline points="${hitos.map(([x, y]) => P(x, y).map((v) => v.toFixed(1)).join(',')).join(' ')}" stroke="${C.caqui}" stroke-width="26" stroke-linecap="round" stroke-linejoin="round" fill="none"/><polyline id="ruta" points="${hitos.map(([x, y]) => P(x, y).map((v) => v.toFixed(1)).join(',')).join(' ')}" stroke="${C.lava}" stroke-width="8" stroke-linecap="round" fill="none" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>`
      hitos.forEach(([x, y], i) => { const [px, py] = P(x, y, 1.4 + i * 0.25); marco(`h${i}`, [px - 170, py - 100, px + 170, P(x, y)[1] + 30]) })
      const postes = hitos.map(([x, y], i) => g(`h${i}`, caja({ x0: x - 0.5, x1: x + 0.5, y0: y - 0.5, y1: y + 0.5, z0: 0, z1: 1.4 + i * 0.25 }, { top: i === 4 ? C.lava : '#fff', izq: i === 4 ? '#cc3c00' : '#d9d5c6', der: i === 4 ? '#a02f00' : '#bdb8a6' }) + (() => { const [px, py] = P(x, y, 1.4 + i * 0.25); const txt = `0${i + 1} ${nombres[i]}`, w = txt.length * 21 + 40; return `<rect x="${(px - w / 2).toFixed(1)}" y="${(py - 86).toFixed(1)}" width="${w}" height="60" rx="30" fill="${C.noche}" stroke="${i === 4 ? C.lava : 'rgba(232,243,255,.35)'}" stroke-width="2"/><text x="${px.toFixed(1)}" y="${(py - 42).toFixed(1)}" text-anchor="middle" font-family="Anton" font-size="38" letter-spacing="2" fill="${i === 4 ? C.lava2 : C.hielo}">${txt}</text>` })()))
      return suelo + camino + postes.join('') + persona('ficha', -9, 3, C.lima) + documento('contrato', 1440, 170, { titulo: 'CONTRATO', giro: 4, ancho: 220 }) 
    },
    escenas: [
      { titular: 'Precalificas', voz: 'Primero precalificas tu terreno en esta página: pegas la ubicación y el sistema consulta al Municipio.', camara: { x: 330, y: -40, s: 1.05 }, acciones: [['aparece', 'h0', 0.1], ['aparece', 'ficha', 0.3]] },
      { titular: 'Videollamada', voz: 'Si califica, tenemos una videollamada de veinte minutos: qué se puede construir y cómo te pagaríamos.', camara: { x: 170, y: 0, s: 1 }, acciones: [['aparece', 'h1', 0.2], ['trazo', 'ruta', 0.25, 0.3], ['mueve', 'ficha', paso(1), 0.3]] },
      { titular: 'Propuesta', voz: 'Después recibes la propuesta por escrito, para leerla con calma.', camara: { x: 0, y: 20, s: 0.95 }, acciones: [['aparece', 'h2', 0.15], ['trazo', 'ruta', 0.5, 0.3], ['mueve', 'ficha', paso(2), 0.3]] },
      { titular: 'Tu abogado', voz: 'Tu abogado la revisa, resuelves dudas y ajustamos lo que haga falta.', camara: { x: -150, y: 40, s: 0.95 }, acciones: [['aparece', 'h3', 0.15], ['trazo', 'ruta', 0.75, 0.3], ['mueve', 'ficha', paso(3), 0.3]] },
      { titular: 'Firma', voz: 'Y la reunión es solo para firmar: llegas sabiendo todo.', camara: { x: -280, y: 70, s: 0.95 }, acciones: [['aparece', 'h4', 0.1], ['trazo', 'ruta', 1.0, 0.25], ['mueve', 'ficha', paso(4), 0.25], ['aparece', 'contrato', 0.45], ['sello', 'contrato-sello', 0.7]] },
    ],
  },
  {
    id: 'predio', titulo: 'Cómo ubicar tu terreno con Google Maps', zona: [520, 250, 1840, 930],
    mundo: () => {
      // Teléfono en 2D, a la izquierda; a la derecha, la casilla de la landing.
      let calles = ''
      for (let i = 0; i < 9; i++) calles += `<path d="M${-40 + i * 60} 0 L${60 + i * 50} 660" stroke="#c9d3c1" stroke-width="${i % 3 ? 6 : 14}"/>`
      for (let i = 0; i < 8; i++) calles += `<path d="M0 ${40 + i * 85} L400 ${10 + i * 90}" stroke="#d7dccf" stroke-width="${i % 2 ? 6 : 12}"/>`
      const tel = `<g id="tel" transform="translate(470 120)"><rect x="-14" y="-14" width="428" height="868" rx="64" fill="${C.tinta}" stroke="#3a4a60" stroke-width="4"/><clipPath id="pant"><rect width="400" height="840" rx="52"/></clipPath><g clip-path="url(#pant)"><rect width="400" height="840" fill="#eef1e8"/>${calles}<polygon points="140,330 300,300 330,450 170,480" fill="rgba(127,178,74,.55)" stroke="#5f8a3a" stroke-width="3"/>
        <g id="pin" opacity="0"><path d="M235 300 c-34 -42 -40 -60 -40 -82 a40 40 0 0 1 80 0 c0 22 -6 40 -40 82z" fill="#ea4335" stroke="#8a1c13" stroke-width="3"/><circle cx="235" cy="218" r="14" fill="#8a1c13"/></g>
        <g id="hoja" opacity="0"><rect x="0" y="520" width="400" height="340" rx="30" fill="#fff"/><rect x="170" y="536" width="60" height="7" rx="4" fill="#ccc"/><text x="30" y="600" font-family="Inter" font-weight="700" font-size="26" fill="${C.tinta}">Tu terreno</text>
          <g id="btn-compartir"><rect x="30" y="630" width="160" height="60" rx="30" fill="#e8f0fe"/><text x="110" y="668" text-anchor="middle" font-family="Inter" font-weight="700" font-size="22" fill="#1a56c4">Compartir</text></g>
          <g id="btn-copiar" opacity="0"><rect x="30" y="710" width="340" height="70" rx="18" fill="${C.lima}" stroke="${C.tinta}" stroke-width="3"/><text x="200" y="755" text-anchor="middle" font-family="Inter" font-weight="700" font-size="26" fill="${C.tinta}">Copiar enlace</text></g></g></g></g>`
      const casilla = `<g id="casilla" opacity="0"><g transform="translate(1040 330)"><rect width="760" height="300" rx="34" fill="${C.panel}" stroke="${C.lava}" stroke-width="3"/><text x="40" y="66" font-family="JetBrains Mono, monospace" font-weight="700" font-size="22" letter-spacing="3" fill="${C.lava2}">1 · UBICACIÓN DE TU TERRENO</text><rect x="40" y="96" width="680" height="76" rx="18" fill="#141a24" stroke="rgba(255,122,0,.7)" stroke-width="2"/>
        <clipPath id="tipeo"><rect id="tipeo-r" x="60" y="100" width="640" height="70"/></clipPath><text clip-path="url(#tipeo)" id="enlace" x="64" y="145" font-family="JetBrains Mono, monospace" font-size="26" fill="${C.hielo}">https://maps.app.goo.gl/…</text>
        <g id="btn-revisar" opacity="0"><rect x="40" y="200" width="680" height="70" rx="35" fill="${C.lava}"/><text x="380" y="246" text-anchor="middle" font-family="Anton" font-size="32" letter-spacing="2" fill="#140600">REVISAR MI TERRENO</text></g></g></g>
        <g id="ok" opacity="0"><g transform="translate(1040 680)"><rect width="760" height="96" rx="24" fill="${C.lima}"/><text x="380" y="62" text-anchor="middle" font-family="Anton" font-size="44" letter-spacing="2" fill="${C.tinta}">TU TERRENO CALIFICA</text></g></g>`
      const otras = `<g id="otras" opacity="0"><g transform="translate(1040 300)"><rect width="760" height="420" rx="34" fill="${C.panel}" stroke="rgba(232,243,255,.25)" stroke-width="2"/><text x="40" y="80" font-family="Anton" font-size="44" fill="${C.hielo}">TAMBIÉN SIRVE</text>
        <text x="40" y="170" font-family="JetBrains Mono, monospace" font-size="30" fill="${C.lima}">· Número de predio  1234567</text><text x="40" y="250" font-family="JetBrains Mono, monospace" font-size="30" fill="${C.lima}">· Coordenadas  -0.2012, -78.4341</text><text x="40" y="330" font-family="JetBrains Mono, monospace" font-size="30" fill="${C.lima}">· Dirección (menos exacta)</text></g></g>`
      marco('tel', [440, 90, 900, 990]); marco('hoja', [440, 90, 900, 990]); marco('pin-tel', [440, 90, 900, 990]); marco('casilla', [1030, 320, 1810, 640]); marco('ok', [1030, 670, 1810, 790]); marco('otras', [1030, 290, 1810, 730])
      return tel + casilla + otras
    },
    escenas: [
      { titular: 'Google Maps', voz: 'Para precalificar solo necesitamos la ubicación. Abre Google Maps y mantén el dedo sobre tu terreno hasta que aparezca el pin.', camara: { x: 260, y: 0, s: 1.08 }, acciones: [['aparece', 'pin', 0.55], ['pulso', 'pin', 0.75]] },
      { titular: 'Copia el enlace', voz: 'Toca el pin, luego compartir, y copia el enlace.', camara: { x: 260, y: -40, s: 1.1 }, acciones: [['aparece', 'hoja', 0.1], ['pulso', 'btn-compartir', 0.35], ['aparece', 'btn-copiar', 0.5], ['pulso', 'btn-copiar', 0.7]] },
      { titular: 'Pégalo', voz: 'Pega el enlace en la casilla de ubicación. En segundos sabes si tu terreno califica.', camara: { x: -60, y: 0, s: 1 }, acciones: [['aparece', 'casilla', 0.1], ['tipea', 'tipeo-r', 0.25], ['aparece', 'btn-revisar', 0.5], ['pulso', 'btn-revisar', 0.6], ['aparece', 'ok', 0.75]] },
      { titular: 'Otras formas', voz: 'También sirve el número de predio de tu carta del impuesto predial, o las coordenadas.', camara: { x: -60, y: 0, s: 1 }, acciones: [['sale', 'casilla', 0], ['sale', 'ok', 0], ['aparece', 'otras', 0.2]] },
    ],
  },
  {
    id: 'construccion', titulo: 'Si tu terreno ya tiene una casa',
    mundo: () => {
      const casa = caja({ x0: -1.6, x1: 1.6, y0: -1.2, y1: 1.2, z0: 0, z1: 1.6 }, { top: '#d8b98a', izq: '#c49a62', der: '#a87d48' })
      const [a, b, c, d] = [P(-1.6, 1.2, 1.6), P(1.6, 1.2, 1.6), P(1.6, 1.2, 2.6), P(-1.6, 1.2, 2.6)]
      const tejado = `<polygon points="${[P(-1.7, -1.3, 1.6), P(1.7, -1.3, 1.6), P(1.7, 0, 2.6), P(-1.7, 0, 2.6)].map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}" fill="#8a3b22" stroke="${C.tinta}" stroke-width="2"/><polygon points="${[P(-1.7, 1.3, 1.6), P(1.7, 1.3, 1.6), P(1.7, 0, 2.6), P(-1.7, 0, 2.6)].map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}" fill="#a3472a" stroke="${C.tinta}" stroke-width="2"/>`
      void a; void b; void c; void d
      const escaner = `<g id="escaner" opacity="0"><polygon points="${[P(-4, -4, 0), P(4, -4, 0), P(4, -4, 3.2), P(-4, -4, 3.2)].map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}" fill="rgba(212,255,58,.25)" stroke="${C.lima}" stroke-width="3"/></g>`
      marco('casa', [P(-1.7, 1.3, 0)[0], P(1.7, -1.3, 2.6)[1], P(1.7, -1.3, 0)[0], P(1.6, 1.2, 0)[1]]); marco('escaner', [P(-4, 4)[0], P(4, -4, 3.2)[1], P(4, -4)[0], P(4, 4)[1]])
      return losa('lote') + g('casa', casa + tejado, true) + escaner + edificio('ed', { pisos: 7 }) + etiqueta('e-cons', P(1.6, 0, 1.6), 300, -160, 'CONSTRUCCIÓN EXISTENTE') + etiqueta('e-ana', P(0, 0, 2), -340, -200, 'ANÁLISIS: ¿APROVECHAR O DEMOLER?', C.lima) + etiqueta('e-pro', P(1.6, 0, 5), 300, -120, 'TU PROYECTO', C.lima)
    },
    escenas: [
      { titular: '¿Con casa?', voz: '¿Tu terreno ya tiene una casa vieja o una construcción? No importa: también puede entrar a un proyecto.', camara: { y: 40, s: 1.1 }, acciones: [['aparece', 'e-cons', 0.35]] },
      { titular: 'Análisis', voz: 'Revisamos si conviene aprovechar lo que hay o demolerlo para sacarle más al lote.', camara: { y: 60, s: 1.02 }, acciones: [['sale', 'e-cons', 0], ['aparece', 'escaner', 0.1], ['mueve', 'escaner', [P(-4, 4)[0] - P(-4, -4)[0], P(-4, 4)[1] - P(-4, -4)[1]], 0.15], ['aparece', 'e-ana', 0.35], ['demuele', 'casa', 0.7]] },
      { titular: 'Tu proyecto', voz: 'Con eso, el proyecto avanza como en cualquier otro aporte, dentro del fideicomiso.', camara: { y: 150, s: 0.84 }, acciones: [['sale', 'e-ana', 0], ['sale', 'escaner', 0], ['sube', pisos('ed', 7), 0.1], ['aparece', 'ed-techo', 0.55], ['aparece', 'e-pro', 0.6]] },
    ],
  },
]
