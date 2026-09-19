-- 031 · Contenido IA: generación automática de publicaciones con Higgsfield
-- Aplicar en Supabase → SQL Editor. Es idempotente: se puede correr más de una vez.

-- 1) publicaciones_programadas pasa a ser la cola única (manual + IA).
--    Estados nuevos del flujo IA:
--      por_generar → generando → por_aprobar → pendiente → publicando → publicado
--      error_generacion (el motor falló 3 veces) · cancelado
ALTER TABLE publicaciones_programadas
  ADD COLUMN IF NOT EXISTS origen TEXT NOT NULL DEFAULT 'manual',
  ADD COLUMN IF NOT EXISTS linea TEXT,
  ADD COLUMN IF NOT EXISTS parametros JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS generacion JSONB,
  ADD COLUMN IF NOT EXISTS requiere_aprobacion BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS aprobado_por UUID REFERENCES agents(id),
  ADD COLUMN IF NOT EXISTS aprobado_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS regla_id UUID,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_sched_origen_estado ON publicaciones_programadas(origen, estado);

-- 2) Reglas recurrentes: "todos los martes 19:00, reel de cargotectura".
CREATE TABLE IF NOT EXISTS contenido_reglas (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  nombre TEXT NOT NULL,
  activa BOOLEAN NOT NULL DEFAULT true,
  linea TEXT NOT NULL,                       -- inmobiliario | cargotectura | marca_personal
  tipo TEXT NOT NULL,                        -- post | carrusel | reel | historia
  fuente_source TEXT,                        -- properties | admin_airbnb | catalogo_321 | NULL = el motor elige
  fuente_id TEXT,
  fuente_nombre TEXT,
  dias_semana INTEGER[] NOT NULL,            -- 0 = domingo … 6 = sábado
  hora TIME NOT NULL,                        -- hora de Ecuador
  plataformas JSONB NOT NULL DEFAULT '["instagram","facebook"]'::jsonb,
  instrucciones TEXT,
  parametros JSONB NOT NULL DEFAULT '{}'::jsonb,  -- origen, visual, duracion
  requiere_aprobacion BOOLEAN NOT NULL DEFAULT true,
  fecha_inicio DATE NOT NULL DEFAULT CURRENT_DATE,
  fecha_fin DATE,
  created_by UUID REFERENCES agents(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE contenido_reglas ENABLE ROW LEVEL SECURITY;
-- Sin políticas: solo el service role (API del CRM y motor) puede leer o escribir.

DO $$ BEGIN
  ALTER TABLE publicaciones_programadas
    ADD CONSTRAINT fk_sched_regla FOREIGN KEY (regla_id) REFERENCES contenido_reglas(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Una regla no puede generar dos piezas para el mismo horario.
-- Índice completo (no parcial) para que el upsert del motor lo use; las filas manuales
-- tienen regla_id NULL y nunca chocan entre sí.
CREATE UNIQUE INDEX IF NOT EXISTS uq_sched_regla_fecha
  ON publicaciones_programadas(regla_id, fecha_programada);
