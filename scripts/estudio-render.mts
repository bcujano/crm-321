import fs from 'node:fs'
import { vistaPrevia } from '../src/lib/ebook/estudio/servicio'
const f = JSON.parse(fs.readFileSync('tmp-ebook/estudio-prueba.json', 'utf8'))
f.brief.nivel = Number(process.argv[2] || 3)
f.hechos = [{ id: 'a', capitulo: 1, dato: 'Costo promedio del metro cuadrado de construcción en Ecuador', valor: '413.469', unidad: 'USD', anio: '2024', fuente: 'INEC', url: 'https://anda.inec.gob.ec/anda5/index.php/catalog/1161/variable/V531', aprobado: true, verificado: true }]
// Bloques de muestra de cifras/gráficos/tabla para ver el maquetado (datos de prueba, solo para esta imagen)
f.capitulos[1].bloques.splice(3, 0,
  { t: 'cifras', items: [{ valor: '37 %', etiqueta: 'dato de ejemplo uno', fuente: 'Fuente A' }, { valor: '4,2 M', etiqueta: 'dato de ejemplo dos', fuente: 'Fuente B' }, { valor: '72 h', etiqueta: 'dato de ejemplo tres' }] },
  { t: 'grafico', tipo: 'barras', titulo: 'Gráfico de ejemplo (barras)', unidad: '%', datos: [{ etiqueta: 'Opción A', valor: 42 }, { etiqueta: 'Opción B', valor: 31 }, { etiqueta: 'Opción C', valor: 18 }], fuente: 'Datos de prueba', origen: 'propio' },
  { t: 'grafico', tipo: 'lineas', titulo: 'Gráfico de ejemplo (líneas)', datos: [{ etiqueta: '2021', valor: 10 }, { etiqueta: '2022', valor: 14 }, { etiqueta: '2023', valor: 13 }, { etiqueta: '2024', valor: 21 }], fuente: 'Datos de prueba', origen: 'propio' },
  { t: 'grafico', tipo: 'dona', titulo: 'Gráfico de ejemplo (dona)', unidad: '%', datos: [{ etiqueta: 'Estructura', valor: 40 }, { etiqueta: 'Aislamiento', valor: 25 }, { etiqueta: 'Acabados', valor: 35 }], fuente: 'Datos de prueba', origen: 'propio' })
const v = await vistaPrevia(f); fs.writeFileSync('tmp-ebook/estudio-render.pdf', v.buffer); console.log('páginas', v.paginas)
