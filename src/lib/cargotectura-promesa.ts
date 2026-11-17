// Promesa de precio de la cargotectura de lujo (Byron, 2026-11-02: «la promesa lujo por menos de 700, es mi precio tope a eso le
// sumo iva… las unidades pequenias cuestan mas… explicalo» · «los titulares no van a comunicar nuestras debilidades»). Se arma
// con el tope del cálculo. Titulares sin IVA ni excepciones; la explicación de las unidades pequeñas va solo en la calculadora
// (junto al resultado, cuando el proyecto lleva una que pasa del tope) y en el PDF.
import linea from '@/data/cargotectura-productos.json'

/** Techo de la promesa: el tope por m² antes de IVA redondeado a la centena de arriba ($699 → $700). */
export const techoPromesa = () => Math.ceil((linea.precio_max_m2 + 1) / 100) * 100
/** Por qué las unidades pequeñas cuestan más por m² (para el cliente, sin márgenes). */
export const POR_QUE_CHICOS = 'Las unidades pequeñas cuestan más por metro cuadrado. El baño, la cocina, las puertas, las ventanas, las instalaciones '
  + 'y la grúa o el transporte cuestan casi lo mismo en una suite de 15 o 30 m² que en una casa de 60 o 120 m²: en una unidad pequeña ese costo se '
  + 'reparte entre menos metros. En la Amazonía se suman el traslado de materiales y la protección contra la humedad y la lluvia.'
