-- Scheduled publications for Post Pro
CREATE TABLE IF NOT EXISTS publicaciones_programadas (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  propiedad_source TEXT NOT NULL,
  propiedad_id TEXT NOT NULL,
  propiedad_nombre TEXT NOT NULL,
  tipo TEXT NOT NULL DEFAULT 'post',
  caption TEXT,
  media_urls jsonb DEFAULT '[]'::jsonb,
  plataformas jsonb DEFAULT '["instagram"]'::jsonb,
  fecha_programada TIMESTAMPTZ NOT NULL,
  estado TEXT NOT NULL DEFAULT 'pendiente',
  -- pendiente, publicando, publicado, error, cancelado
  resultado jsonb,
  error_mensaje TEXT,
  intentos INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES agents(id)
);

ALTER TABLE publicaciones_programadas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth_manage_scheduled" ON publicaciones_programadas FOR ALL USING (true);
CREATE INDEX idx_sched_estado_fecha ON publicaciones_programadas(estado, fecha_programada);
CREATE INDEX idx_sched_created ON publicaciones_programadas(created_at DESC);
