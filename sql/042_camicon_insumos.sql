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

-- F2 · Presupuesto referencial de CAMICON (vivienda tipo, acabados medios-económicos, 128 m²).
-- Son los rubros y CANTIDADES con que CAMICON arma su costo directo por m². El CRM les pone el precio
-- vigente de cada rubro (catalogo_rubros) para sacar el costo de construcción que usa Factibilidad.
-- Otra empresa puede cargar aquí su propio presupuesto tipo: el cálculo lee los datos, no el código.
CREATE TABLE IF NOT EXISTS presupuesto_referencial (
  id bigserial PRIMARY KEY,
  modelo text NOT NULL,                 -- p. ej. 'CAMICON vivienda tipo 128 m²'
  area_m2 numeric NOT NULL,
  capitulo text,
  codigo text,
  descripcion text NOT NULL,
  unidad text,
  cantidad numeric NOT NULL,
  precio_fuente numeric,                -- precio unitario con el que lo publicó la fuente
  periodo_fuente text,
  fuente text NOT NULL,
  created_at timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS presupuesto_referencial_modelo_idx ON presupuesto_referencial (modelo);
ALTER TABLE presupuesto_referencial ENABLE ROW LEVEL SECURITY;

-- C2 · Secuencias de seguimiento editables desde el CRM (antes estaban escritas dos veces en el código,
-- y ya no coincidían). La tabla follow_up_sequences existía vacía: se le agrega un código estable (el que
-- guardan scheduled_follow_ups.sequence_id y leads.secuencia_activa) y se cargan las 3 de siempre.
ALTER TABLE follow_up_sequences ADD COLUMN IF NOT EXISTS codigo text;
ALTER TABLE follow_up_sequences ADD COLUMN IF NOT EXISTS descripcion text;
ALTER TABLE follow_up_sequences ADD COLUMN IF NOT EXISTS color text;
ALTER TABLE follow_up_sequences ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();
CREATE UNIQUE INDEX IF NOT EXISTS follow_up_sequences_codigo_idx ON follow_up_sequences (codigo);
ALTER TABLE follow_up_sequences ENABLE ROW LEVEL SECURITY;

INSERT INTO follow_up_sequences (codigo, name, descripcion, color, trigger_stage, is_active, messages) VALUES
('post_contacto', 'Post Primer Contacto', 'Lead que deja de responder después del primer contacto', '#6366f1', 'contactado', true,
 '[{"day":1,"message":"Proyecto similar + foto/render relevante"},{"day":3,"message":"Contenido educativo: \"5 errores al construir\""},{"day":7,"message":"Check-in sin compromiso + resolver dudas"},{"day":14,"message":"Caso de éxito / testimonio"},{"day":30,"message":"Último check-in + oferta de valor"}]'),
('post_cotizacion', 'Post Cotización', 'Cotización enviada, esperando decisión', '#f59e0b', 'cotizado', true,
 '[{"day":1,"message":"¿Pudiste revisar la propuesta?"},{"day":3,"message":"Video/audio de Byron explicando punto clave"},{"day":5,"message":"Comparativa de valor vs competencia"},{"day":10,"message":"Invitación a videollamada de 20min"},{"day":15,"message":"Testimonio o foto de obra similar terminada"}]'),
('post_videollamada', 'Post Videollamada', 'Videollamada hecha, el cliente «lo va a pensar»', '#ef4444', 'videollamada', true,
 '[{"day":0,"message":"Resumen escrito de la videollamada + próximos pasos. No mencionar cuándo fue la videollamada, ni día ni hora."},{"day":2,"message":"Idea de valor personalizada para su proyecto"},{"day":5,"message":"Contenido que ataque objeción específica"},{"day":8,"message":"Fotos de avance de obra actual"},{"day":12,"message":"¿Has avanzado con la decisión?"},{"day":18,"message":"Caso similar: cliente con misma duda"},{"day":25,"message":"Contacto directo Byron (llamada/audio)"},{"day":35,"message":"Seguimos disponibles, proyecto guardado"},{"day":50,"message":"Reactivación con novedad"}]')
ON CONFLICT (codigo) DO NOTHING;
