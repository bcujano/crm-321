-- 084 · Página personal: fotos y logos SOLO para el borrador (?borrador=1) (doc 35 §32). Pegar en el SQL Editor de Supabase.
-- Byron, 2026-10-30: «listo las fotos» → «hazlo borrador=1». La página publicada no cambia: lo de abajo se guarda en
-- contenido.borrador y solo lo lee la versión nueva. Las imágenes están en el repo (public/pagina/byroncujano), optimizadas.
-- Logos: todos con autorización de los representados (Byron, 2026-10-30). Se puede pegar otra vez: reemplaza el borrador entero.
-- Fuera por ahora: fotos de escenario (generadas con IA, no se presentan como eventos reales) y las propiedades del corredor
-- (faltan tipo, sector, vendida/arrendada y año).
update public.pagina_personal set contenido = jsonb_set(contenido, '{borrador}', $json${
  "fotos": {
    "retrato": "https://crm.321archlab.com/pagina/byroncujano/retrato.webp",
    "retrato_movil": "https://crm.321archlab.com/pagina/byroncujano/retrato.webp",
    "compartir": "https://crm.321archlab.com/pagina/byroncujano/compartir.jpg",
    "posicion": "center 25%"
  },
  "galeria": [
    { "url": "https://crm.321archlab.com/pagina/byroncujano/obra-losa-montanas.webp", "pie": "En obra" },
    { "url": "https://crm.321archlab.com/pagina/byroncujano/obra-equipo-planos.webp", "pie": "Con mi equipo" },
    { "url": "https://crm.321archlab.com/pagina/byroncujano/obra-maestro-planos.webp", "pie": "Planos en mano" },
    { "url": "https://crm.321archlab.com/pagina/byroncujano/obra-excavacion.webp", "pie": "Cimentación" },
    { "url": "https://crm.321archlab.com/pagina/byroncujano/obra-encofrado.webp", "pie": "Encofrado de losa" },
    { "url": "https://crm.321archlab.com/pagina/byroncujano/obra-varillas.webp", "pie": "Armado de losa" },
    { "url": "https://crm.321archlab.com/pagina/byroncujano/obra-contrapicado.webp", "pie": "Estructura" },
    { "url": "https://crm.321archlab.com/pagina/byroncujano/obra-muros.webp", "pie": "Mampostería" }
  ],
  "logos": [
    { "nombre": "AiUDA", "imagen": "https://crm.321archlab.com/pagina/byroncujano/logo-aiuda.png" },
    { "nombre": "SaludPlus", "imagen": "https://crm.321archlab.com/pagina/byroncujano/logo-saludplus.png" },
    { "nombre": "ATMI", "imagen": "https://crm.321archlab.com/pagina/byroncujano/logo-atmi.png" },
    { "nombre": "VIP Laundry", "imagen": "https://crm.321archlab.com/pagina/byroncujano/logo-vip-laundry.png" },
    { "nombre": "emprendimientum", "imagen": "https://crm.321archlab.com/pagina/byroncujano/logo-emprendimientum.png" },
    { "nombre": "TIEME", "imagen": "https://crm.321archlab.com/pagina/byroncujano/logo-tieme.png" },
    { "nombre": "SIP Medical", "imagen": "https://crm.321archlab.com/pagina/byroncujano/logo-sip-medical.png" }
  ]
}$json$::jsonb)
where slug = 'byroncujano';
