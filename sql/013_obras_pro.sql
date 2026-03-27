-- ============================================================================
-- 013_obras_pro.sql
-- Enhanced Obras (Construction Tracking) System
-- Adds: documentos, proveedores, entregas, pagos, personal, asistencia, checklists
-- IMPORTANT: Does NOT modify existing tables (obras, obra_fases, obra_registros)
-- ============================================================================

-- ============================================================================
-- 1. obra_documentos - Plans, sketches, legal documents
-- ============================================================================
CREATE TABLE IF NOT EXISTS obra_documentos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  obra_id UUID NOT NULL REFERENCES obras(id) ON DELETE CASCADE,
  fase_id UUID REFERENCES obra_fases(id) ON DELETE SET NULL,
  nombre TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN (
    'plano_arquitectonico','plano_estructural','plano_electrico','plano_hidrosanitario',
    'boceto','render','sketch_canvas',
    'permiso_municipal','licencia_construccion','escritura','contrato','otro'
  )),
  url TEXT,
  canvas_data TEXT,
  version INT DEFAULT 1,
  notas TEXT,
  autor TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_obra_documentos_obra_id ON obra_documentos(obra_id);

-- ============================================================================
-- 2. obra_proveedores - Suppliers
-- ============================================================================
CREATE TABLE IF NOT EXISTS obra_proveedores (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  obra_id UUID NOT NULL REFERENCES obras(id) ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  ruc TEXT,
  telefono TEXT,
  email TEXT,
  rubro TEXT,
  direccion TEXT,
  notas TEXT,
  estado TEXT DEFAULT 'activo' CHECK (estado IN ('activo','inactivo')),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_obra_proveedores_obra_id ON obra_proveedores(obra_id);

-- ============================================================================
-- 3. obra_entregas - Material deliveries
-- ============================================================================
CREATE TABLE IF NOT EXISTS obra_entregas (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  obra_id UUID NOT NULL REFERENCES obras(id) ON DELETE CASCADE,
  proveedor_id UUID REFERENCES obra_proveedores(id) ON DELETE SET NULL,
  fase_id UUID REFERENCES obra_fases(id) ON DELETE SET NULL,
  material TEXT NOT NULL,
  cantidad TEXT,
  fecha_programada DATE,
  fecha_entrega DATE,
  estado TEXT DEFAULT 'pendiente' CHECK (estado IN ('pendiente','parcial','entregado','cancelado')),
  notas TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_obra_entregas_obra_id ON obra_entregas(obra_id);
CREATE INDEX IF NOT EXISTS idx_obra_entregas_proveedor_id ON obra_entregas(proveedor_id);

-- ============================================================================
-- 4. obra_pagos - Payments & invoices
-- ============================================================================
CREATE TABLE IF NOT EXISTS obra_pagos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  obra_id UUID NOT NULL REFERENCES obras(id) ON DELETE CASCADE,
  proveedor_id UUID REFERENCES obra_proveedores(id) ON DELETE SET NULL,
  concepto TEXT NOT NULL,
  monto NUMERIC(12,2) NOT NULL,
  fecha DATE DEFAULT CURRENT_DATE,
  fecha_vencimiento DATE,
  metodo_pago TEXT CHECK (metodo_pago IN ('efectivo','transferencia','cheque','tarjeta','otro')),
  nro_factura TEXT,
  estado TEXT DEFAULT 'pendiente' CHECK (estado IN ('pendiente','pagado','vencido','anulado')),
  comprobante_url TEXT,
  notas TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_obra_pagos_obra_id ON obra_pagos(obra_id);
CREATE INDEX IF NOT EXISTS idx_obra_pagos_proveedor_id ON obra_pagos(proveedor_id);

-- ============================================================================
-- 5. obra_personal - Workers/crew
-- ============================================================================
CREATE TABLE IF NOT EXISTS obra_personal (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  obra_id UUID NOT NULL REFERENCES obras(id) ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  rol TEXT NOT NULL CHECK (rol IN (
    'maestro_obra','albanil','electricista','plomero','pintor',
    'carpintero','fierrero','ayudante','otro'
  )),
  telefono TEXT,
  cedula TEXT,
  costo_diario NUMERIC(10,2),
  estado TEXT DEFAULT 'activo' CHECK (estado IN ('activo','inactivo')),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_obra_personal_obra_id ON obra_personal(obra_id);

-- ============================================================================
-- 6. obra_asistencia - Daily attendance
-- ============================================================================
CREATE TABLE IF NOT EXISTS obra_asistencia (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  obra_id UUID NOT NULL REFERENCES obras(id) ON DELETE CASCADE,
  personal_id UUID NOT NULL REFERENCES obra_personal(id) ON DELETE CASCADE,
  fecha DATE DEFAULT CURRENT_DATE,
  horas NUMERIC(4,1) DEFAULT 8,
  fase_id UUID REFERENCES obra_fases(id) ON DELETE SET NULL,
  notas TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(personal_id, fecha)
);

CREATE INDEX IF NOT EXISTS idx_obra_asistencia_obra_id ON obra_asistencia(obra_id);

-- ============================================================================
-- 7. obra_checklists - Quality checklists per phase
-- ============================================================================
CREATE TABLE IF NOT EXISTS obra_checklists (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  obra_id UUID NOT NULL REFERENCES obras(id) ON DELETE CASCADE,
  fase_id UUID NOT NULL REFERENCES obra_fases(id) ON DELETE CASCADE,
  item TEXT NOT NULL,
  completado BOOLEAN DEFAULT false,
  fecha_completado DATE,
  verificado_por TEXT,
  notas TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_obra_checklists_obra_id ON obra_checklists(obra_id);

-- ============================================================================
-- RLS Policies
-- Enable Row Level Security and grant full access to authenticated + service_role
-- ============================================================================

-- obra_documentos
ALTER TABLE obra_documentos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "obra_documentos_authenticated_all"
  ON obra_documentos FOR ALL
  TO authenticated
  USING (true) WITH CHECK (true);

CREATE POLICY "obra_documentos_service_role_all"
  ON obra_documentos FOR ALL
  TO service_role
  USING (true) WITH CHECK (true);

-- obra_proveedores
ALTER TABLE obra_proveedores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "obra_proveedores_authenticated_all"
  ON obra_proveedores FOR ALL
  TO authenticated
  USING (true) WITH CHECK (true);

CREATE POLICY "obra_proveedores_service_role_all"
  ON obra_proveedores FOR ALL
  TO service_role
  USING (true) WITH CHECK (true);

-- obra_entregas
ALTER TABLE obra_entregas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "obra_entregas_authenticated_all"
  ON obra_entregas FOR ALL
  TO authenticated
  USING (true) WITH CHECK (true);

CREATE POLICY "obra_entregas_service_role_all"
  ON obra_entregas FOR ALL
  TO service_role
  USING (true) WITH CHECK (true);

-- obra_pagos
ALTER TABLE obra_pagos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "obra_pagos_authenticated_all"
  ON obra_pagos FOR ALL
  TO authenticated
  USING (true) WITH CHECK (true);

CREATE POLICY "obra_pagos_service_role_all"
  ON obra_pagos FOR ALL
  TO service_role
  USING (true) WITH CHECK (true);

-- obra_personal
ALTER TABLE obra_personal ENABLE ROW LEVEL SECURITY;

CREATE POLICY "obra_personal_authenticated_all"
  ON obra_personal FOR ALL
  TO authenticated
  USING (true) WITH CHECK (true);

CREATE POLICY "obra_personal_service_role_all"
  ON obra_personal FOR ALL
  TO service_role
  USING (true) WITH CHECK (true);

-- obra_asistencia
ALTER TABLE obra_asistencia ENABLE ROW LEVEL SECURITY;

CREATE POLICY "obra_asistencia_authenticated_all"
  ON obra_asistencia FOR ALL
  TO authenticated
  USING (true) WITH CHECK (true);

CREATE POLICY "obra_asistencia_service_role_all"
  ON obra_asistencia FOR ALL
  TO service_role
  USING (true) WITH CHECK (true);

-- obra_checklists
ALTER TABLE obra_checklists ENABLE ROW LEVEL SECURITY;

CREATE POLICY "obra_checklists_authenticated_all"
  ON obra_checklists FOR ALL
  TO authenticated
  USING (true) WITH CHECK (true);

CREATE POLICY "obra_checklists_service_role_all"
  ON obra_checklists FOR ALL
  TO service_role
  USING (true) WITH CHECK (true);
