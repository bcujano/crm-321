-- =============================================
-- CRM 321 SOLUCIONES INMOBILIARIAS
-- Esquema de Base de Datos - Supabase
-- =============================================

-- Enum para etapas del pipeline
CREATE TYPE lead_stage AS ENUM (
  'nuevo',
  'contactado',
  'calificado',
  'cotizado',
  'videollamada',
  'negociacion',
  'cerrado_ganado',
  'cerrado_perdido'
);

-- Enum para temperatura del lead
CREATE TYPE lead_temperature AS ENUM ('frio', 'tibio', 'caliente');

-- Enum para origen del lead
CREATE TYPE lead_source AS ENUM (
  'facebook',
  'instagram',
  'whatsapp',
  'plusvalia',
  'portal_inmobiliario',
  'letrero',
  'referido',
  'google_maps',
  'sitio_web',
  'otro'
);

-- Enum para tipo de servicio
CREATE TYPE service_type AS ENUM (
  'construccion_convencional',
  'cargotectura',
  'remodelacion',
  'diseno_arquitectonico',
  'corretaje_venta',
  'corretaje_arriendo',
  'administracion_inmueble',
  'avaluo',
  'inspeccion',
  'consultoria',
  'otro'
);

-- =============================================
-- TABLA PRINCIPAL: LEADS
-- =============================================
CREATE TABLE leads (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),

  -- Datos del contacto
  nombre TEXT NOT NULL,
  telefono TEXT,
  email TEXT,
  cedula_ruc TEXT,

  -- Clasificación
  stage lead_stage DEFAULT 'nuevo',
  temperature lead_temperature DEFAULT 'tibio',
  source lead_source DEFAULT 'facebook',
  service_type service_type DEFAULT 'construccion_convencional',
  servicio_detalle TEXT,

  -- Calificación (NUP: Necesidad, Urgencia, Presupuesto)
  necesidad_score INT DEFAULT 0 CHECK (necesidad_score BETWEEN 0 AND 5),
  urgencia_score INT DEFAULT 0 CHECK (urgencia_score BETWEEN 0 AND 5),
  presupuesto_estimado DECIMAL(12,2),
  tiene_terreno BOOLEAN DEFAULT false,
  tiene_financiamiento BOOLEAN DEFAULT false,

  -- Seguimiento
  agente_asignado TEXT DEFAULT 'Byron',
  ultimo_contacto TIMESTAMPTZ,
  proximo_seguimiento TIMESTAMPTZ,
  seguimientos_enviados INT DEFAULT 0,
  secuencia_activa TEXT,

  -- Proyecto
  ubicacion_proyecto TEXT,
  metros_cuadrados DECIMAL(10,2),
  tipo_proyecto TEXT,

  -- Cotización
  cotizacion_numero TEXT,
  cotizacion_monto DECIMAL(12,2),
  cotizacion_fecha TIMESTAMPTZ,

  -- Cierre
  motivo_perdida TEXT,
  fecha_cierre TIMESTAMPTZ,
  monto_cerrado DECIMAL(12,2),

  -- Metadata
  notas TEXT,
  whatsapp_conversation_id TEXT,
  tags TEXT[]
);

-- =============================================
-- ACTIVIDADES / TIMELINE DEL LEAD
-- =============================================
CREATE TABLE lead_activities (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  lead_id UUID REFERENCES leads(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now(),
  type TEXT NOT NULL, -- 'mensaje', 'llamada', 'videollamada', 'cotizacion', 'seguimiento_auto', 'nota', 'cambio_etapa'
  description TEXT,
  metadata JSONB DEFAULT '{}'
);

-- =============================================
-- SECUENCIAS DE SEGUIMIENTO
-- =============================================
CREATE TABLE follow_up_sequences (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  trigger_stage lead_stage NOT NULL,
  is_active BOOLEAN DEFAULT true,
  messages JSONB NOT NULL DEFAULT '[]'
  -- messages: [{ day: 0, hour: 10, template: "...", type: "whatsapp" }]
);

-- =============================================
-- SEGUIMIENTOS PROGRAMADOS
-- =============================================
CREATE TABLE scheduled_follow_ups (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  lead_id UUID REFERENCES leads(id) ON DELETE CASCADE,
  sequence_id UUID REFERENCES follow_up_sequences(id),
  scheduled_at TIMESTAMPTZ NOT NULL,
  message_template TEXT NOT NULL,
  message_type TEXT DEFAULT 'whatsapp',
  status TEXT DEFAULT 'pending', -- 'pending', 'sent', 'failed', 'cancelled'
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- =============================================
-- PROPIEDADES / INVENTARIO
-- =============================================
CREATE TABLE properties (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  ref TEXT,
  tipo TEXT,
  ubicacion TEXT,
  direccion TEXT,
  metros_construidos DECIMAL(10,2),
  metros_terreno DECIMAL(10,2),
  dormitorios INT,
  banos INT,
  parqueaderos INT,
  precio_venta DECIMAL(12,2),
  precio_alquiler DECIMAL(10,2),
  estado TEXT DEFAULT 'disponible',
  propietario TEXT,
  link_fotos TEXT,
  link_video TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- =============================================
-- PORTAFOLIO DE PROYECTOS
-- =============================================
CREATE TABLE projects (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  nombre TEXT NOT NULL,
  tipo TEXT,
  ubicacion TEXT,
  metros DECIMAL(10,2),
  precio_m2 DECIMAL(10,2),
  duracion TEXT,
  estado TEXT DEFAULT 'en_progreso',
  descripcion TEXT,
  link_fotos TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- =============================================
-- ÍNDICES
-- =============================================
CREATE INDEX idx_leads_stage ON leads(stage);
CREATE INDEX idx_leads_temperature ON leads(temperature);
CREATE INDEX idx_leads_proximo_seguimiento ON leads(proximo_seguimiento);
CREATE INDEX idx_leads_created_at ON leads(created_at);
CREATE INDEX idx_activities_lead_id ON lead_activities(lead_id);
CREATE INDEX idx_scheduled_status ON scheduled_follow_ups(status, scheduled_at);

-- =============================================
-- TRIGGER: Actualizar updated_at automáticamente
-- =============================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER leads_updated_at
  BEFORE UPDATE ON leads
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- =============================================
-- TRIGGER: Registrar cambio de etapa como actividad
-- =============================================
CREATE OR REPLACE FUNCTION log_stage_change()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.stage IS DISTINCT FROM NEW.stage THEN
    INSERT INTO lead_activities (lead_id, type, description, metadata)
    VALUES (
      NEW.id,
      'cambio_etapa',
      'Cambió de ' || OLD.stage || ' a ' || NEW.stage,
      jsonb_build_object('from', OLD.stage, 'to', NEW.stage)
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER leads_stage_change
  AFTER UPDATE ON leads
  FOR EACH ROW
  EXECUTE FUNCTION log_stage_change();

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE lead_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE scheduled_follow_ups ENABLE ROW LEVEL SECURITY;
ALTER TABLE properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

-- Política: permitir todo para usuarios autenticados (equipo pequeño)
CREATE POLICY "allow_all_authenticated" ON leads FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "allow_all_authenticated" ON lead_activities FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "allow_all_authenticated" ON scheduled_follow_ups FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "allow_all_authenticated" ON properties FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "allow_all_authenticated" ON projects FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Política: permitir todo para service_role (n8n webhooks)
CREATE POLICY "allow_service_role" ON leads FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "allow_service_role" ON lead_activities FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "allow_service_role" ON scheduled_follow_ups FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "allow_service_role" ON properties FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "allow_service_role" ON projects FOR ALL TO service_role USING (true) WITH CHECK (true);
