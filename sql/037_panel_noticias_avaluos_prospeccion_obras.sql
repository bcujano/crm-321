-- 037 · Habilita: Panel de Control, Noticias, Inteligencia de mercado (avalúos + Index),
-- Prospección con IA y Obras pro. Solo CREA cosas nuevas: no altera ni borra nada existente.
-- Aplicar una sola vez en Supabase → SQL Editor.

-- =========================================================
-- 1. PANEL DE CONTROL: interruptores de automatizaciones
-- =========================================================
CREATE TABLE IF NOT EXISTS automatizaciones (
  clave TEXT PRIMARY KEY,                 -- pipeline_auto | calificacion_ia | supervisor | seguimientos | noticias | publicador | vigia | reactivacion
  nombre TEXT NOT NULL,
  descripcion TEXT,
  activa BOOLEAN NOT NULL DEFAULT TRUE,
  config JSONB NOT NULL DEFAULT '{}',     -- límites: montos, horarios, topes
  ultima_ejecucion TIMESTAMPTZ,
  ultimo_resultado TEXT,
  actualizado_por UUID REFERENCES agents(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
INSERT INTO automatizaciones (clave, nombre, descripcion, config) VALUES
  ('pipeline_auto',   'Pipeline automático',        'Mueve las etapas del lead con señales reales (mensajes, cita, cotización).', '{}'),
  ('calificacion_ia', 'Calificación IA de leads',   'Asigna temperatura, necesidad y urgencia al entrar y en los mensajes 1, 5 y 15.', '{}'),
  ('supervisor',      'Supervisor de mensajes',     'Revisa cada mensaje al cliente antes de enviarlo.', '{}'),
  ('reactivacion',    'Reactivación de leads fríos','Campaña supervisada para leads sin conversación.', '{"max_por_dia": 15}'),
  ('noticias',        'Noticias inmobiliarias',     'Búsqueda diaria de noticias del sector en Ecuador (06:00).', '{"max_por_dia": 8}'),
  ('avaluo_auto',     'Avalúo automático',          'Genera el avalúo al crear una propiedad con datos mínimos.', '{}'),
  ('vigia',           'Vigía diario',               'Revisa el negocio a las 9:00 y escala lo crítico a dirección.', '{}')
ON CONFLICT (clave) DO NOTHING;

-- Auditoría: quién hizo qué (humano o agente), para poder deshacer.
CREATE TABLE IF NOT EXISTS auditoria (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  actor TEXT NOT NULL,                    -- agente_ia | humano | cron | n8n
  actor_id UUID,
  accion TEXT NOT NULL,
  tabla TEXT,
  registro_id UUID,
  antes JSONB,
  despues JSONB,
  reversible BOOLEAN DEFAULT TRUE,
  revertido_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_auditoria_fecha ON auditoria(created_at DESC);

-- =========================================================
-- 2. NOTICIAS INMOBILIARIAS
-- =========================================================
CREATE TABLE IF NOT EXISTS noticias (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  fecha DATE NOT NULL DEFAULT CURRENT_DATE,
  titulo TEXT NOT NULL,
  resumen TEXT,
  categoria TEXT,                          -- mercado | credito_biess | construccion | turismo_airbnb | normativa
  relevancia INTEGER DEFAULT 3,            -- 1 a 5
  fuente TEXT,
  url TEXT,
  usada_en_contenido BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (fecha, titulo)
);
CREATE INDEX IF NOT EXISTS idx_noticias_fecha ON noticias(fecha DESC, relevancia DESC);

-- =========================================================
-- 3. INTELIGENCIA DE MERCADO: avalúos, comparables e Index 321
-- =========================================================
CREATE TABLE IF NOT EXISTS avaluos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  propiedad_admin_id UUID,
  lead_id UUID REFERENCES leads(id) ON DELETE SET NULL,
  tipo TEXT NOT NULL DEFAULT 'opinion_valor',  -- opinion_valor | acm | avaluo_referencial
  metodos TEXT[] NOT NULL DEFAULT '{comparativo}',
  datos JSONB NOT NULL DEFAULT '{}',
  resultados JSONB NOT NULL DEFAULT '{}',      -- valor por método y ponderación
  valor_min NUMERIC(14,2),
  valor_sugerido NUMERIC(14,2),
  valor_max NUMERIC(14,2),
  confianza INTEGER,                            -- 0 a 100
  faltantes JSONB DEFAULT '[]',
  verificacion JSONB DEFAULT '{}',              -- segunda revisión (cálculo y IA)
  informe_md TEXT,
  estado TEXT NOT NULL DEFAULT 'borrador',      -- borrador | emitido | firmado | anulado
  firmado_por UUID REFERENCES agents(id) ON DELETE SET NULL,
  firmado_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_avaluos_property ON avaluos(property_id, created_at DESC);

CREATE TABLE IF NOT EXISTS avaluo_comparables (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  avaluo_id UUID REFERENCES avaluos(id) ON DELETE CASCADE,
  fuente TEXT,                                  -- mercadolibre | plusvalia | crm | web
  url TEXT,
  descripcion TEXT,
  ubicacion TEXT,
  metros NUMERIC(10,2),
  dormitorios INTEGER,
  banos INTEGER,
  precio NUMERIC(14,2),
  precio_m2 NUMERIC(12,2),
  antiguedad INTEGER,
  estado_conservacion TEXT,
  homologacion JSONB DEFAULT '{}',              -- factores aplicados
  precio_m2_homologado NUMERIC(12,2),
  usado BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS index_321 (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  periodo DATE NOT NULL,
  sector TEXT NOT NULL,
  tipo TEXT NOT NULL DEFAULT 'departamento',
  precio_m2 NUMERIC(12,2) NOT NULL,
  muestras INTEGER DEFAULT 0,
  variacion_pct NUMERIC(6,2),
  fuente TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (periodo, sector, tipo)
);

-- =========================================================
-- 4. PROSPECCIÓN CON IA (con trazabilidad LOPDP)
-- =========================================================
CREATE TABLE IF NOT EXISTS prospectos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  nombre TEXT,
  telefono TEXT,
  email TEXT,
  empresa TEXT,
  tipo TEXT,                                    -- comprador | inversionista | propietario | empresa_cargotectura
  origen TEXT NOT NULL,                         -- google_places | web | marketplace | referido | manual
  origen_url TEXT,
  base_legal TEXT DEFAULT 'interes_legitimo',   -- LOPDP: base legal del tratamiento
  datos JSONB DEFAULT '{}',
  puntaje INTEGER DEFAULT 0,
  estado TEXT NOT NULL DEFAULT 'nuevo',         -- nuevo | contactado | respondio | descartado | convertido
  motivo_descarte TEXT,
  baja_solicitada BOOLEAN DEFAULT FALSE,
  lead_id UUID REFERENCES leads(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_prospectos_estado ON prospectos(estado, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_prospectos_telefono ON prospectos(telefono) WHERE telefono IS NOT NULL;

-- =========================================================
-- 5. OBRAS PRO: cronograma, desembolsos, compras y nómina
-- =========================================================
CREATE TABLE IF NOT EXISTS obra_tareas (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  obra_id UUID REFERENCES obras(id) ON DELETE CASCADE,
  fase_id UUID,
  nombre TEXT NOT NULL,
  descripcion TEXT,
  responsable TEXT,
  fecha_inicio DATE,
  fecha_fin DATE,
  duracion_dias INTEGER,
  avance NUMERIC(5,2) DEFAULT 0,
  depende_de UUID[] DEFAULT '{}',
  critica BOOLEAN DEFAULT FALSE,
  estado TEXT DEFAULT 'pendiente',              -- pendiente | en_progreso | completada | atrasada
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_obra_tareas_obra ON obra_tareas(obra_id, fecha_inicio);

CREATE TABLE IF NOT EXISTS obra_hitos_pago (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  obra_id UUID REFERENCES obras(id) ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  avance_requerido NUMERIC(5,2),                -- % de avance que dispara el cobro
  monto NUMERIC(14,2) NOT NULL,
  fecha_estimada DATE,
  fecha_cobro DATE,
  estado TEXT DEFAULT 'pendiente',              -- pendiente | por_cobrar | cobrado | vencido
  comprobante_url TEXT,
  notas TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS obra_compras (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  obra_id UUID REFERENCES obras(id) ON DELETE CASCADE,
  proveedor_id UUID,
  numero TEXT,
  items JSONB NOT NULL DEFAULT '[]',            -- [{material, cantidad, unidad, precio_unitario}]
  subtotal NUMERIC(14,2),
  total NUMERIC(14,2),
  estado TEXT DEFAULT 'requisicion',            -- requisicion | cotizando | ordenada | recibida | conciliada
  cotizaciones JSONB DEFAULT '[]',              -- comparador de proveedores
  factura_url TEXT,
  recibido_por TEXT,
  aprobado_por UUID REFERENCES agents(id) ON DELETE SET NULL,
  segunda_aprobacion_por UUID REFERENCES agents(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS obra_nomina (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  obra_id UUID REFERENCES obras(id) ON DELETE CASCADE,
  personal_id UUID,
  periodo_inicio DATE NOT NULL,
  periodo_fin DATE NOT NULL,
  tipo_contrato TEXT DEFAULT 'jornal',          -- jornal | relacion_dependencia
  dias NUMERIC(6,2) DEFAULT 0,
  horas_extra NUMERIC(6,2) DEFAULT 0,
  valor_jornal NUMERIC(10,2),
  bruto NUMERIC(12,2),
  aporte_iess NUMERIC(12,2) DEFAULT 0,
  descuentos NUMERIC(12,2) DEFAULT 0,
  neto NUMERIC(12,2),
  estado TEXT DEFAULT 'borrador',               -- borrador | aprobada | pagada
  pagado_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_obra_nomina_obra ON obra_nomina(obra_id, periodo_fin DESC);

-- =========================================================
-- 6. Seguridad: nada público. Solo el servidor (service role) entra.
-- =========================================================
ALTER TABLE automatizaciones      ENABLE ROW LEVEL SECURITY;
ALTER TABLE auditoria             ENABLE ROW LEVEL SECURITY;
ALTER TABLE noticias              ENABLE ROW LEVEL SECURITY;
ALTER TABLE avaluos               ENABLE ROW LEVEL SECURITY;
ALTER TABLE avaluo_comparables    ENABLE ROW LEVEL SECURITY;
ALTER TABLE index_321             ENABLE ROW LEVEL SECURITY;
ALTER TABLE prospectos            ENABLE ROW LEVEL SECURITY;
ALTER TABLE obra_tareas           ENABLE ROW LEVEL SECURITY;
ALTER TABLE obra_hitos_pago       ENABLE ROW LEVEL SECURITY;
ALTER TABLE obra_compras          ENABLE ROW LEVEL SECURITY;
ALTER TABLE obra_nomina           ENABLE ROW LEVEL SECURITY;
