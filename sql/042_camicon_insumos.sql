-- 042 · Insumos, materiales y maquinaria de la revista CAMICON (G4, 2026-09-28).
-- Los precios de insumos y el alquiler de maquinaria vivían en la hoja «CAMICON OCT-DIC 2025» de Google.
-- Aquí quedan en el CRM, tal cual los publica CAMICON, con el período y el proveedor.
-- CAMICON repite códigos entre proveedores, por eso la clave es un id propio y no el código.
-- Solo agrega una tabla: no toca nada existente.

CREATE TABLE IF NOT EXISTS camicon_insumos (
  id bigserial PRIMARY KEY,
  codigo text NOT NULL,                 -- código de la revista, con prefijo I (insumo) o M (maquinaria)
  tipo text NOT NULL CHECK (tipo IN ('insumo', 'maquinaria')),
  grupo text,
  subgrupo text,
  descripcion text NOT NULL,
  unidad text,
  costo numeric,                        -- USD, sin IVA, tal cual la revista
  proveedor_codigo text,
  proveedor text,
  periodo text NOT NULL,                -- p. ej. 'OCT-DIC 2025'
  fuente text NOT NULL,
  created_at timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS camicon_insumos_tipo_idx ON camicon_insumos (tipo, grupo);
CREATE INDEX IF NOT EXISTS camicon_insumos_codigo_idx ON camicon_insumos (codigo);
ALTER TABLE camicon_insumos ENABLE ROW LEVEL SECURITY;
