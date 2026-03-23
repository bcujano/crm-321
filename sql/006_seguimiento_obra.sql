-- Seguimiento de Obra (Construction Project Tracking)

CREATE TABLE IF NOT EXISTS obras (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  lead_id UUID REFERENCES leads(id) ON DELETE SET NULL,
  agent_id UUID,
  nombre TEXT NOT NULL,
  descripcion TEXT,
  ubicacion TEXT,
  metros_cuadrados NUMERIC(10,2),
  presupuesto_preliminar NUMERIC(14,2),
  presupuesto_definitivo NUMERIC(14,2),
  cotizacion_id TEXT,
  fecha_inicio DATE,
  fecha_fin_estimada DATE,
  fecha_fin_real DATE,
  estado TEXT DEFAULT 'planificacion' CHECK (estado IN ('planificacion', 'en_curso', 'pausada', 'completada', 'cancelada')),
  avance_global NUMERIC(5,2) DEFAULT 0,
  public_token TEXT UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  notas TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS obra_fases (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  obra_id UUID REFERENCES obras(id) ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  orden INT NOT NULL,
  avance NUMERIC(5,2) DEFAULT 0,
  fecha_inicio DATE,
  fecha_fin_estimada DATE,
  fecha_fin_real DATE,
  estado TEXT DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'en_curso', 'completada', 'bloqueada')),
  notas TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS obra_registros (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  obra_id UUID REFERENCES obras(id) ON DELETE CASCADE,
  fase_id UUID REFERENCES obra_fases(id) ON DELETE SET NULL,
  tipo TEXT DEFAULT 'nota' CHECK (tipo IN ('nota', 'foto', 'avance', 'problema', 'material', 'gasto')),
  descripcion TEXT NOT NULL,
  foto_url TEXT,
  monto NUMERIC(12,2),
  fecha DATE NOT NULL DEFAULT CURRENT_DATE,
  autor TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS
ALTER TABLE obras ENABLE ROW LEVEL SECURITY;
ALTER TABLE obra_fases ENABLE ROW LEVEL SECURITY;
ALTER TABLE obra_registros ENABLE ROW LEVEL SECURITY;

CREATE POLICY "allow_all_obras" ON obras FOR ALL USING (true);
CREATE POLICY "allow_all_obra_fases" ON obra_fases FOR ALL USING (true);
CREATE POLICY "allow_all_obra_registros" ON obra_registros FOR ALL USING (true);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_obras_agent ON obras(agent_id);
CREATE INDEX IF NOT EXISTS idx_obras_estado ON obras(estado);
CREATE INDEX IF NOT EXISTS idx_obra_fases_obra ON obra_fases(obra_id);
CREATE INDEX IF NOT EXISTS idx_obra_registros_obra ON obra_registros(obra_id);
