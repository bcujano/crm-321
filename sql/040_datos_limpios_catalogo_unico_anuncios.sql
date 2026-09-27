-- 040 · Datos limpios, catálogo único de precios y catálogo de anuncios (2026-09-27)
--
-- Qué hace, en orden. Todo es aditivo: no borra columnas, tablas ni filas.
--   1. LEADS: guarda la familia de producto, si es de prueba, de dónde salió el presupuesto y de qué
--      anuncio llegó. La familia la calcula el CRM (src/lib/clasificacion.ts); la 041 reclasifica lo viejo.
--   2. CATÁLOGO 321 = la única lista de productos y precios. Recibe las 5 unidades del simulador
--      (roi_unit_types) con sus metros y su tarifa por noche. El simulador, el agente de WhatsApp y los
--      anuncios leen de aquí. roi_unit_types queda como respaldo y deja de usarse.
--   3. ANUNCIOS: cada anuncio de Meta con su texto, el producto del catálogo que promociona y el precio
--      que muestra (y si es promoción). Se llena solo desde la API de Meta.
--   4. RESERVAS: distingue reserva de bloqueo de calendario, y guarda el identificador del evento del
--      calendario de Airbnb para que la sincronización reemplace en vez de acumular.
-- Se pega entera en el SQL Editor de Supabase. Se puede correr dos veces sin romper nada.

-- 1. LEADS ─────────────────────────────────────────────────────────────────────
ALTER TABLE leads ADD COLUMN IF NOT EXISTS familia text;                 -- modular, vivienda, compraventa, arriendo, remodelacion, servicios, servicios_ia, sin_clasificar
ALTER TABLE leads ADD COLUMN IF NOT EXISTS es_prueba boolean NOT NULL DEFAULT false;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS presupuesto_origen text;      -- cliente | cotizacion | simulador | agente
ALTER TABLE leads ADD COLUMN IF NOT EXISTS anuncio_id text;              -- id del anuncio de Meta por el que llegó
ALTER TABLE leads ADD COLUMN IF NOT EXISTS anuncio_at timestamptz;       -- cuándo tocó ese anuncio
ALTER TABLE leads ADD COLUMN IF NOT EXISTS clasificacion jsonb;          -- regla que lo clasificó y valor anterior

-- El lead de prueba conocido sale del pipeline (no es un cliente).
UPDATE leads SET es_prueba = true, stage = 'cerrado_perdido', motivo_perdida = 'Lead de prueba: no es un cliente'
WHERE servicio_detalle = 'casa para hacer la prueba' AND es_prueba = false;

-- 2. CATÁLOGO ÚNICO ────────────────────────────────────────────────────────────
ALTER TABLE catalogo_321 ADD COLUMN IF NOT EXISTS metros_cuadrados numeric;
ALTER TABLE catalogo_321 ADD COLUMN IF NOT EXISTS tarifa_noche_referencia numeric;   -- para el simulador de renta corta
ALTER TABLE catalogo_321 ADD COLUMN IF NOT EXISTS tarifa_fuente text;                -- de dónde sale la tarifa, con enlace
ALTER TABLE catalogo_321 ADD COLUMN IF NOT EXISTS precio_fuente text;                -- de dónde sale el precio de venta
ALTER TABLE catalogo_321 ADD COLUMN IF NOT EXISTS costo_referencia numeric;          -- costo puesto en obra (interno, no se publica)
ALTER TABLE catalogo_321 ADD COLUMN IF NOT EXISTS precio_actualizado_at timestamptz;
ALTER TABLE catalogo_321 ADD COLUMN IF NOT EXISTS roi_unit_id uuid;                  -- trazabilidad de la migración

INSERT INTO catalogo_321 (nombre, categoria, precio, moneda, metros_cuadrados, tarifa_noche_referencia, galeria, activo, orden, roi_unit_id, precio_fuente, precio_actualizado_at)
SELECT r.nombre, 'cargotectura', r.precio, 'USD', r.metros_cuadrados, r.tarifa_noche_sugerida,
       COALESCE(r.imagenes, '[]'::jsonb), r.activo, r.orden, r.id,
       'Lista interna del simulador (marzo 2026), pendiente de validar contra el mercado', now()
FROM roi_unit_types r
WHERE NOT EXISTS (SELECT 1 FROM catalogo_321 c WHERE c.roi_unit_id = r.id);

-- 3. ANUNCIOS ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS anuncios (
  id text PRIMARY KEY,                       -- id del anuncio en Meta
  nombre text,
  campana text,
  estado text,                               -- estado efectivo en Meta
  titulo text,
  texto text,                                -- el copy completo del anuncio
  creado_en timestamptz,
  producto_id uuid REFERENCES catalogo_321(id) ON DELETE SET NULL,
  precio_anuncio numeric,                    -- el precio que muestra el anuncio
  es_promo boolean,                          -- true si el precio del anuncio está por debajo del de catálogo
  promo_hasta date,
  detectado jsonb,                           -- lo que el CRM leyó solo del texto (precios, m²), para revisar
  revisado boolean NOT NULL DEFAULT false,   -- true cuando alguien confirmó el producto y el precio
  sincronizado_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE anuncios ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS anuncios_producto_idx ON anuncios (producto_id);

-- 4. RESERVAS ──────────────────────────────────────────────────────────────────
ALTER TABLE reservas ADD COLUMN IF NOT EXISTS tipo text NOT NULL DEFAULT 'reserva';   -- reserva | bloqueo
ALTER TABLE reservas ADD COLUMN IF NOT EXISTS ical_uid text;
CREATE INDEX IF NOT EXISTS reservas_ical_idx ON reservas (propiedad_id, ical_uid);

-- Las 3 filas importadas del calendario de LP 103 son bloqueos (confirmado por Byron el 2026-09-27).
UPDATE reservas SET tipo = 'bloqueo'
WHERE notas = 'Importado via iCal sync' AND COALESCE(monto_total, 0) = 0 AND tipo = 'reserva';
