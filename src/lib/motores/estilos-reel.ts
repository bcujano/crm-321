// Estilos de reel con su reel de ejemplo aprobado por Byron. Cada uno vive en postpro-321/estudio_base/estilos/<id> (manual + ejemplo);
// aquí solo se listan para el panel. Un estilo se agrega aquí cuando su carpeta existe en el motor y Byron aprobó su ejemplo.
export const ESTILOS_REEL = [
  { id: 'mundo-321', nombre: 'Mundo 321', descripcion: 'Un objeto que se construye mientras la voz explica (casa de bloques, cifras, chat de cierre)', aprobado: '2026-10-26' },
] as const

export type EstiloReel = (typeof ESTILOS_REEL)[number]['id']
