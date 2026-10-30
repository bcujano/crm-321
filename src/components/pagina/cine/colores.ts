// Paleta del tema «Del lote al sistema». Va aparte del componente para que la envoltura no cargue three/gsap con los otros temas.
import type { ColoresRegistro } from '../Registro'

export const CINE = {
  noche: '#07090d', grafito: '#0d1117', filete: 'rgba(232,243,255,.12)', hielo: '#e8f3ff', brillo: '#9fd8ff', suave: 'rgba(232,243,255,.62)',
  lima: '#d4ff3a',
  // Regalos en naranja-rojo lava (Byron, 2026-10-30: «no quiero morado, lo quiero naranja rojo fuego lava en todos los regalos»).
  // regalo = fondo de botón con letra blanca (contraste 4,8:1); regaloClaro = acento sobre fondo oscuro; lava = brillo y degradados.
  regalo: '#d92d0a', regaloClaro: '#ff7a33', lava: '255,74,20',
  caqui: '#e9e7df', caquiLinea: '#cfccbf', tinta: '#15170f',
}

// Los diálogos (registro, compras) van claros sobre la página oscura: se leen mejor y destacan.
export const COLORES_CINE: ColoresRegistro = { fondo: '#eef2f5', texto: '#0b0f14', suave: '#5b6670', borde: '#d5dde3', boton: '#0b0f14', botonTexto: CINE.lima, enlace: '#3d6b8f' }
