// Promesa de precio de la cargotectura de lujo (Byron, 2026-11-02: «la promesa lujo por menos de 700, es mi precio tope a eso le
// sumo iva… las unidades pequenias cuestan mas explicalo eso en la pagina y por que»). Se arma con los precios de cada producto
// (los del repo o los vivos del catálogo, ya aplicados con aplicarPrecios): dice solo dónde se cumple (regla C).
import linea from '@/data/cargotectura-productos.json'

type Zona = 'sierra' | 'costa' | 'oriente'
const ZONAS: [Zona, string][] = [['sierra', 'la Sierra'], ['costa', 'la Costa'], ['oriente', 'la Amazonía']]
type Prod = { id: string; nombre: string; m2: number; unidades: number; precios: { lujo: Record<Zona, { precio: number }> } }
const productos = () => linea.productos as Prod[]

/** Techo de la promesa: el tope por m² antes de IVA redondeado a la centena de arriba ($699 → $700). */
export const techoPromesa = () => Math.ceil((linea.precio_max_m2 + 1) / 100) * 100
const cumple = (p: Prod, z: Zona) => p.precios.lujo[z].precio / p.m2 <= linea.precio_max_m2 + 0.5
const grande = (p: Prod) => p.m2 >= 60 && p.m2 / p.unidades >= 30

const lista = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}` : xs[0] || '')

/** «en la Sierra y la Costa, todos nuestros módulos de 60 m² o más con unidades de 30 m² o más; en la Amazonía, …». */
export function dondeSeCumple(): string {
  const grupos: { regiones: string[]; texto: string }[] = []
  for (const [z, nombre] of ZONAS) {
    const si = productos().filter((p) => cumple(p, z))
    if (!si.length) continue
    const texto = si.length === productos().filter(grande).length && si.every(grande)
      ? 'todos nuestros módulos de 60 m² o más con unidades de 30 m² o más'
      : si.length === productos().length ? 'todos nuestros módulos'
      : lista(si.map((p) => p.nombre))
    const g = grupos.find((x) => x.texto === texto)
    if (g) g.regiones.push(nombre); else grupos.push({ regiones: [nombre], texto })
  }
  return grupos.map((g) => `en ${lista(g.regiones)}, ${g.texto}`).join('; ')
}

/** Por qué las unidades pequeñas cuestan más por m² (para el cliente, sin márgenes). */
export const POR_QUE_CHICOS = 'Las unidades pequeñas cuestan más por metro cuadrado. El baño, la cocina, las puertas, las ventanas, las instalaciones '
  + 'y la grúa o el transporte cuestan casi lo mismo en una suite de 15 o 30 m² que en una casa de 60 o 120 m²: en una unidad pequeña ese costo se '
  + 'reparte entre menos metros. En la Amazonía se suman el traslado de materiales y la protección contra la humedad y la lluvia.'
