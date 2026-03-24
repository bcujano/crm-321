-- 012: Tabla de citas/reuniones agendadas
-- Integración con Retell AI + Google Calendar

CREATE TABLE IF NOT EXISTS citas (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  lead_id UUID REFERENCES leads(id) ON DELETE SET NULL,
  agent_id UUID REFERENCES agents(id) ON DELETE SET NULL,

  -- Scheduling details
  fecha_hora TIMESTAMPTZ NOT NULL,
  duracion_minutos INT DEFAULT 30,
  tipo TEXT NOT NULL CHECK (tipo IN ('presencial', 'videollamada', 'telefono')),

  -- Status tracking
  estado TEXT DEFAULT 'programada' CHECK (estado IN ('programada', 'confirmada', 'completada', 'cancelada', 'no_asistio')),

  -- Google Calendar integration
  google_event_id TEXT,
  google_calendar_link TEXT,

  -- Context from the call
  retell_call_id TEXT,
  notas TEXT,
  ubicacion TEXT,

  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS
ALTER TABLE citas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow_all_citas" ON citas FOR ALL USING (true);

-- Indexes
CREATE INDEX idx_citas_lead ON citas(lead_id);
CREATE INDEX idx_citas_agent ON citas(agent_id);
CREATE INDEX idx_citas_fecha ON citas(fecha_hora);
CREATE INDEX idx_citas_estado ON citas(estado);

-- Trigger for updated_at
CREATE TRIGGER citas_updated_at
  BEFORE UPDATE ON citas
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();
