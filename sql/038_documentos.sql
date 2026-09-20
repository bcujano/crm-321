-- 038 · Documentos: banco de plantillas y documentos generados.
CREATE TABLE IF NOT EXISTS documentos_plantillas (
  clave TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,
  categoria TEXT NOT NULL,
  descripcion TEXT,
  campos TEXT[] DEFAULT '{}',
  cuerpo_base TEXT,
  activa BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS documentos_generados (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  titulo TEXT NOT NULL,
  tipo TEXT,
  contenido JSONB NOT NULL DEFAULT '{}',
  datos JSONB DEFAULT '{}',
  archivo_url TEXT,
  creado_por UUID REFERENCES agents(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_documentos_generados_fecha ON documentos_generados(created_at DESC);

ALTER TABLE documentos_plantillas ENABLE ROW LEVEL SECURITY;
ALTER TABLE documentos_generados  ENABLE ROW LEVEL SECURITY;
