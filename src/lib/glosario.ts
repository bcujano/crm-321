// Glosario del módulo de avalúos: cada término que aparece en pantalla se explica aquí,
// en palabras simples, con de dónde sale el dato y cómo afecta al resultado.
export type Termino = { titulo: string; que_es: string; de_donde: string; efecto?: string; ejemplo?: string }

export const GLOSARIO: Record<string, Termino> = {
  peso: {
    titulo: 'Peso del método',
    que_es: 'Cuánto influye cada método en el valor final. Si el comparativo tiene peso 55 y el de costo 30, el valor final se parece más al comparativo.',
    de_donde: 'Lo decides tú según la calidad de la información que tengas.',
    efecto: 'Poner 0 apaga ese método. Los pesos se normalizan solos: no hace falta que sumen 100.',
    ejemplo: 'Con muchos comparables buenos: comparativo 70, costo 30. En un inmueble raro sin comparables: costo 100.',
  },
  comparativo: {
    titulo: 'Método comparativo de mercado',
    que_es: 'Compara el inmueble con otros parecidos que se están vendiendo o se vendieron, y ajusta las diferencias.',
    de_donde: 'De los comparables que cargas (portales, tu cartera o el MLS).',
    efecto: 'Es el método más fuerte cuando hay mercado activo; necesita mínimo 3 comparables.',
  },
  costo: {
    titulo: 'Método de costo o reposición',
    que_es: 'Calcula cuánto costaría construir hoy lo mismo, le resta el desgaste por edad y estado, y le suma el valor del terreno.',
    de_donde: 'Costo de construcción por m² (tu base CAMICON) y precio del terreno por m² de la zona.',
    efecto: 'Es el método que manda cuando no hay comparables: inmuebles nuevos, atípicos o industriales.',
  },
  renta: {
    titulo: 'Método de renta o capitalización',
    que_es: 'Dice cuánto vale el inmueble según la plata que genera arrendado.',
    de_donde: 'Renta mensual real o de mercado y la tasa de capitalización de la zona.',
    efecto: 'Clave para inversionistas, locales, oficinas y Airbnb.',
  },
  residual: {
    titulo: 'Método residual',
    que_es: 'Para terrenos con potencial: del valor de lo que se puede construir y vender, se restan costos y utilidad, y lo que queda es el valor del suelo.',
    de_donde: 'Ventas proyectadas del proyecto y costo de construcción.',
    efecto: 'Es el que usa un promotor para saber cuánto puede pagar por un terreno.',
  },
  factor_negociacion: {
    titulo: 'Factor de negociación',
    que_es: 'Los anuncios están sobrevalorados: casi nadie vende al precio publicado. Este factor baja el precio de lista al precio real de cierre.',
    de_donde: 'Tu experiencia de mercado. En Quito suele estar entre 0,90 y 0,97.',
    efecto: '0,95 significa que el cierre se da un 5% por debajo del precio publicado.',
    ejemplo: 'Anuncio de $100.000 con factor 0,95 → se toma como $95.000.',
  },
  alpha_area: {
    titulo: 'Elasticidad por área',
    que_es: 'Mientras más grande es un inmueble, menos cuesta cada m². Este número mide qué tan fuerte es ese efecto.',
    de_donde: 'Práctica valuatoria. Lo normal es 0,08 a 0,12.',
    efecto: 'Con 0,10, un comparable 20% más grande se ajusta cerca de un 2%.',
  },
  tope_factor: {
    titulo: 'Tope por factor',
    que_es: 'Límite de cuánto puede mover cada ajuste, para que ningún factor distorsione el avalúo.',
    de_donde: 'Control de calidad del propio sistema.',
    efecto: '0,25 significa que ningún factor sube o baja más del 25%.',
  },
  usar_mediana: {
    titulo: 'Mediana en vez de promedio',
    que_es: 'La mediana es el valor del medio. A diferencia del promedio, no se desvía por un comparable carísimo o baratísimo.',
    de_donde: 'Estadística básica aplicada a valuación.',
    efecto: 'Recomendado cuando tienes pocos comparables o alguno fuera de rango.',
  },
  factor_ubicacion: {
    titulo: 'Factor de ubicación',
    que_es: 'Qué tanto mejor o peor está ubicado el comparable frente al inmueble que valoras.',
    de_donde: 'Tu criterio comparando calle, seguridad, servicios, vista y accesos.',
    efecto: '1,10 = el comparable está en mejor sitio, así que su precio se ajusta hacia abajo.',
  },
  factor_otros: {
    titulo: 'Otros factores',
    que_es: 'Diferencias que no entran en área, edad ni ubicación: piso alto, vista, esquina, parqueaderos, bodega, remodelación.',
    de_donde: 'Tu inspección del comparable.',
    efecto: 'Úsalo con moderación y anota en la memoria por qué lo aplicaste.',
  },
  factor_frente: {
    titulo: 'Factor de frente',
    que_es: 'Un lote con poco frente a la calle vale menos por m² que uno con buen frente, aunque tengan la misma superficie.',
    de_donde: 'Relación entre el frente del lote y el frente típico de la zona.',
    efecto: 'Menor a 1 castiga el terreno; mayor a 1 lo premia.',
    ejemplo: 'Lote de 6 m de frente en una zona donde lo normal son 12 m → factor cercano a 0,90.',
  },
  factor_topografia: {
    titulo: 'Factor de topografía',
    que_es: 'Castiga el terreno en pendiente, quebrada o relleno, porque construir ahí cuesta más.',
    de_donde: 'Inspección del terreno.',
    efecto: 'Plano = 1,00. Pendiente fuerte puede llegar a 0,80 o menos.',
  },
  factor_forma: {
    titulo: 'Factor de forma',
    que_es: 'Un lote regular (rectangular) aprovecha mejor que uno irregular o en triángulo.',
    de_donde: 'Plano del lote o el catastro.',
    efecto: 'Irregular suele estar entre 0,90 y 0,97.',
  },
  vrn_m2: {
    titulo: 'Valor de reposición a nuevo (VRN) por m²',
    que_es: 'Cuánto cuesta hoy construir un m² igual al del inmueble, incluyendo materiales, mano de obra e indirectos.',
    de_donde: 'Tu base de precios CAMICON o los costos reales de tus obras.',
    efecto: 'Es la base del método de costo, antes de descontar la depreciación.',
  },
  metodo_depreciacion: {
    titulo: 'Método de depreciación',
    que_es: 'La fórmula con la que se descuenta el desgaste de lo construido.',
    de_donde: 'Práctica valuatoria estándar.',
    efecto: 'Lineal: reparte el desgaste parejo por año. Ross: reconoce que los primeros años pierden menos. Ross-Heidecke: además castiga según el estado de conservación real.',
  },
  ross_heidecke: {
    titulo: 'Ross-Heidecke',
    que_es: 'El método de depreciación más usado en avalúos: combina la edad (Ross) con el estado de conservación (Heidecke).',
    de_donde: 'Norma valuatoria clásica; es el que esperan los bancos.',
    efecto: 'Dos casas de 20 años valen distinto: la bien mantenida se deprecia mucho menos que la descuidada.',
    ejemplo: 'A 12 años, vida útil 60 y estado bueno, la depreciación sale alrededor del 28%.',
  },
  vida_util: {
    titulo: 'Vida útil',
    que_es: 'Cuántos años se espera que dure la construcción antes de agotar su valor.',
    de_donde: 'Según el sistema constructivo: hormigón 60-70 años, mixto 50, prefabricado o madera 30-40.',
    efecto: 'Mientras más larga la vida útil, menos deprecia por año.',
  },
  valor_residual_pct: {
    titulo: 'Valor residual',
    que_es: 'El piso: por vieja que esté, una construcción en uso nunca vale cero.',
    de_donde: 'Práctica valuatoria; suele ser 10% a 20%.',
    efecto: 'Con 20%, la depreciación nunca pasa del 80%.',
  },
  estado_conservacion: {
    titulo: 'Estado de conservación (escala Heidecke)',
    que_es: '1 nuevo · 2 muy bueno, sin reparaciones · 3 bueno, reparaciones simples · 4 regular, reparaciones importantes · 5 malo, reparaciones muy importantes.',
    de_donde: 'Tu inspección del inmueble; se respalda con fotos.',
    efecto: 'Pasar de 3 a 4 puede bajar el valor de la construcción más del 30%.',
  },
  tasa_capitalizacion_pct: {
    titulo: 'Tasa de capitalización',
    que_es: 'La rentabilidad anual que exige el mercado por ese tipo de inmueble. Valor = ingreso neto anual ÷ tasa.',
    de_donde: 'Comparar rentas y precios de la zona. En Quito, vivienda suele ir de 5% a 8%; comercial, más alta.',
    efecto: 'Tasa más alta = valor más bajo. Mueve mucho el resultado: revísala siempre.',
  },
  vacancia_pct: {
    titulo: 'Vacancia',
    que_es: 'Los meses al año en que el inmueble está vacío y no genera renta.',
    de_donde: 'Tu experiencia de la zona; 8% es un mes al año, aproximadamente.',
  },
  coef_variacion: {
    titulo: 'Coeficiente de variación',
    que_es: 'Qué tan parecidos son los comparables entre sí, ya homologados.',
    de_donde: 'Lo calcula el sistema.',
    efecto: 'Bajo 10% es excelente; sobre 20% significa que los comparables no son comparables de verdad y hay que revisarlos.',
  },
  homologacion: {
    titulo: 'Homologación',
    que_es: 'Ajustar cada comparable para dejarlo "en las mismas condiciones" que el inmueble valorado, antes de compararlos.',
    de_donde: 'Se multiplican los factores de negociación, área, edad y estado, ubicación y otros.',
    efecto: 'Es el corazón del método comparativo y lo que un perito debe poder justificar uno por uno.',
  },
  confianza: {
    titulo: 'Nivel de confianza',
    que_es: 'Qué tan sólido es el resultado según cuántos métodos se usaron, cuántos comparables hay y qué tan dispersos están.',
    de_donde: 'Lo calcula el sistema.',
    efecto: 'Bajo 70 conviene sumar comparables o datos antes de entregar el informe.',
  },
  valor_realizacion: {
    titulo: 'Valor de realización',
    que_es: 'Lo que se obtendría en una venta rápida o forzada, por debajo del valor de mercado.',
    de_donde: 'Se aplica un castigo de liquidez (normalmente 5% a 15%).',
    efecto: 'Es el número que mira un banco al pensar en rematar la garantía.',
  },
  cos: {
    titulo: 'COS (Coeficiente de Ocupación del Suelo)',
    que_es: 'Qué porcentaje del lote puedes ocupar en planta baja.',
    de_donde: 'Normativa municipal (IRM) del predio.',
    efecto: 'Define el área máxima de la huella de construcción.',
  },
  cus: {
    titulo: 'CUS (Coeficiente de Uso del Suelo)',
    que_es: 'Cuántos m² totales puedes construir en el lote, sumando todos los pisos.',
    de_donde: 'Normativa municipal (IRM) del predio.',
    efecto: 'Es el techo del proyecto: manda en el método residual.',
  },
}

export const claves = Object.keys(GLOSARIO)
