-- ============================================================
-- 015_admin_airbnb_pro.sql
-- Migración: Módulo Administración & Airbnb Pro
-- Fecha: 2026-03-27
-- Descripción:
--   - Añade columnas a propiedades_admin (tipo inmueble, estructura,
--     acceso, agente, token público)
--   - Crea 7 tablas nuevas: inventario_propiedad, unidades_vivienda,
--     documentos_admin, pagos_servicios, mantenimientos,
--     personal_admin, novedades_admin
--   - Índices, RLS y políticas para todas las tablas nuevas
-- ============================================================

BEGIN;

-- ============================================================
-- PART 1: ALTER TABLE propiedades_admin — nuevas columnas
-- ============================================================

-- Tipo de inmueble
ALTER TABLE propiedades_admin
  ADD COLUMN IF NOT EXISTS tipo_inmueble TEXT DEFAULT 'departamento'
    CHECK (tipo_inmueble IN (
      'edificio','casa','departamento','suite','loft','penthouse',
      'local_comercial','oficina','terreno','bodega','parqueadero'
    ));

-- Estructura y acceso
ALTER TABLE propiedades_admin
  ADD COLUMN IF NOT EXISTS tipo_estructura TEXT DEFAULT 'independiente'
    CHECK (tipo_estructura IN (
      'independiente','condominio','edificio','conjunto_residencial'
    ));

ALTER TABLE propiedades_admin
  ADD COLUMN IF NOT EXISTS tiene_guardia BOOLEAN DEFAULT false;

ALTER TABLE propiedades_admin
  ADD COLUMN IF NOT EXISTS tiene_recepcion BOOLEAN DEFAULT false;

ALTER TABLE propiedades_admin
  ADD COLUMN IF NOT EXISTS tiene_portero BOOLEAN DEFAULT false;

ALTER TABLE propiedades_admin
  ADD COLUMN IF NOT EXISTS check_in_autonomo BOOLEAN DEFAULT false;

ALTER TABLE propiedades_admin
  ADD COLUMN IF NOT EXISTS tipo_acceso TEXT
    CHECK (tipo_acceso IN (
      'llave_fisica','codigo_numerico','smart_lock','tarjeta','llave_y_codigo'
    ));

ALTER TABLE propiedades_admin
  ADD COLUMN IF NOT EXISTS instrucciones_acceso TEXT;

ALTER TABLE propiedades_admin
  ADD COLUMN IF NOT EXISTS instrucciones_checkin TEXT;

ALTER TABLE propiedades_admin
  ADD COLUMN IF NOT EXISTS instrucciones_checkout TEXT;

ALTER TABLE propiedades_admin
  ADD COLUMN IF NOT EXISTS reglas_casa TEXT;

ALTER TABLE propiedades_admin
  ADD COLUMN IF NOT EXISTS contacto_emergencia_nombre TEXT;

ALTER TABLE propiedades_admin
  ADD COLUMN IF NOT EXISTS contacto_emergencia_telefono TEXT;

-- Agent assignment
ALTER TABLE propiedades_admin
  ADD COLUMN IF NOT EXISTS agent_id UUID REFERENCES agents(id) ON DELETE SET NULL;

-- Public portal token
ALTER TABLE propiedades_admin
  ADD COLUMN IF NOT EXISTS token_publico UUID DEFAULT gen_random_uuid();

ALTER TABLE propiedades_admin
  ADD COLUMN IF NOT EXISTS token_publico_activo BOOLEAN DEFAULT false;


-- ============================================================
-- PART 2: NEW TABLES
-- ============================================================

-- ------------------------------------------------------------
-- 1. inventario_propiedad
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS inventario_propiedad (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  propiedad_id            UUID NOT NULL REFERENCES propiedades_admin(id) ON DELETE CASCADE,
  categoria               TEXT NOT NULL CHECK (categoria IN (
                            'dormitorio','bano','cocina','sala','comedor',
                            'lavanderia','exterior','tecnologia','seguridad',
                            'limpieza','decoracion','otro'
                          )),
  item                    TEXT NOT NULL,
  cantidad                INT DEFAULT 1,
  estado                  TEXT DEFAULT 'bueno' CHECK (estado IN (
                            'nuevo','bueno','regular','danado','reemplazar'
                          )),
  valor_estimado          DECIMAL(10,2),
  ubicacion_en_propiedad  TEXT,
  foto_url                TEXT,
  fecha_ultima_revision   DATE,
  notas                   TEXT,
  created_at              TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_inventario_propiedad_propiedad_id
  ON inventario_propiedad(propiedad_id);

-- ------------------------------------------------------------
-- 2. unidades_vivienda
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS unidades_vivienda (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  propiedad_id          UUID NOT NULL REFERENCES propiedades_admin(id) ON DELETE CASCADE,
  codigo                TEXT NOT NULL,
  tipo                  TEXT DEFAULT 'departamento' CHECK (tipo IN (
                          'departamento','suite','habitacion',
                          'local_comercial','oficina','bodega','parqueadero'
                        )),
  metros_cuadrados      DECIMAL(10,2),
  ocupante_nombre       TEXT,
  ocupante_telefono     TEXT,
  ocupante_email        TEXT,
  tipo_contrato         TEXT CHECK (tipo_contrato IN (
                          'arriendo_largo','airbnb','vacio','comodato'
                        )),
  fecha_inicio_contrato DATE,
  fecha_fin_contrato    DATE,
  renta_mensual         DECIMAL(10,2),
  alicuota_mensual      DECIMAL(10,2),
  estado                TEXT DEFAULT 'disponible' CHECK (estado IN (
                          'ocupada','disponible','mantenimiento','reservada'
                        )),
  notas                 TEXT,
  created_at            TIMESTAMPTZ DEFAULT now(),
  updated_at            TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_unidades_vivienda_propiedad_id
  ON unidades_vivienda(propiedad_id);

-- ------------------------------------------------------------
-- 3. documentos_admin
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS documentos_admin (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  propiedad_id        UUID NOT NULL REFERENCES propiedades_admin(id) ON DELETE CASCADE,
  unidad_id           UUID REFERENCES unidades_vivienda(id) ON DELETE SET NULL,
  tipo                TEXT NOT NULL CHECK (tipo IN (
                        'contrato_arriendo','contrato_admin','reglamento_interno',
                        'acta_entrega','poliza_seguro','permiso_municipal',
                        'escritura','factura','comprobante_pago','inventario','otro'
                      )),
  nombre              TEXT NOT NULL,
  url                 TEXT,
  fecha_documento     DATE,
  fecha_vencimiento   DATE,
  estado              TEXT DEFAULT 'vigente' CHECK (estado IN (
                        'vigente','vencido','por_vencer','archivado'
                      )),
  visible_propietario BOOLEAN DEFAULT false,
  notas               TEXT,
  created_at          TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_documentos_admin_propiedad_id
  ON documentos_admin(propiedad_id);

-- ------------------------------------------------------------
-- 4. pagos_servicios
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS pagos_servicios (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  propiedad_id      UUID NOT NULL REFERENCES propiedades_admin(id) ON DELETE CASCADE,
  servicio          TEXT NOT NULL CHECK (servicio IN (
                      'agua','luz','internet','tv_cable','gas',
                      'telefono','seguridad','alicuota','otro'
                    )),
  periodo           TEXT NOT NULL,
  monto             DECIMAL(10,2) NOT NULL,
  fecha_pago        DATE,
  fecha_vencimiento DATE,
  estado            TEXT DEFAULT 'pendiente' CHECK (estado IN (
                      'pendiente','pagado','vencido'
                    )),
  metodo_pago       TEXT CHECK (metodo_pago IN (
                      'efectivo','transferencia','debito_automatico','otro'
                    )),
  nro_comprobante   TEXT,
  pagado_por        TEXT DEFAULT '321' CHECK (pagado_por IN (
                      '321','propietario','inquilino'
                    )),
  notas             TEXT,
  created_at        TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pagos_servicios_propiedad_id
  ON pagos_servicios(propiedad_id);

-- ------------------------------------------------------------
-- 5. mantenimientos
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS mantenimientos (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  propiedad_id      UUID NOT NULL REFERENCES propiedades_admin(id) ON DELETE CASCADE,
  unidad_id         UUID REFERENCES unidades_vivienda(id) ON DELETE SET NULL,
  tipo              TEXT DEFAULT 'correctivo' CHECK (tipo IN (
                      'preventivo','correctivo','emergencia'
                    )),
  categoria         TEXT NOT NULL CHECK (categoria IN (
                      'plomeria','electricidad','pintura','fumigacion',
                      'limpieza_profunda','jardineria','piscina',
                      'cerrajeria','electrodomesticos','general'
                    )),
  descripcion       TEXT NOT NULL,
  asignado_a        TEXT,
  telefono_tecnico  TEXT,
  fecha_programada  DATE,
  fecha_completada  DATE,
  costo             DECIMAL(10,2),
  estado            TEXT DEFAULT 'programado' CHECK (estado IN (
                      'programado','en_progreso','completado','cancelado'
                    )),
  recurrente        BOOLEAN DEFAULT false,
  frecuencia        TEXT CHECK (frecuencia IN (
                      'semanal','quincenal','mensual',
                      'trimestral','semestral','anual'
                    )),
  proxima_fecha     DATE,
  notas             TEXT,
  created_at        TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_mantenimientos_propiedad_id
  ON mantenimientos(propiedad_id);

-- ------------------------------------------------------------
-- 6. personal_admin
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS personal_admin (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre                  TEXT NOT NULL,
  rol                     TEXT NOT NULL CHECK (rol IN (
                            'conserje','guardia','limpieza','jardinero',
                            'mantenimiento','administrador','otro'
                          )),
  telefono                TEXT,
  cedula                  TEXT,
  propiedades_asignadas   UUID[] DEFAULT '{}',
  tipo_operacion          TEXT DEFAULT 'ambos' CHECK (tipo_operacion IN (
                            'airbnb','administracion','ambos'
                          )),
  servicios               TEXT[] DEFAULT '{}',
  horario                 TEXT,
  sueldo_mensual          DECIMAL(10,2),
  estado                  TEXT DEFAULT 'activo' CHECK (estado IN (
                            'activo','inactivo'
                          )),
  disponibilidad          TEXT,
  calificacion            INT CHECK (calificacion BETWEEN 1 AND 5),
  fecha_ingreso           DATE,
  notas                   TEXT,
  created_at              TIMESTAMPTZ DEFAULT now()
);

-- ------------------------------------------------------------
-- 7. novedades_admin
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS novedades_admin (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  propiedad_id        UUID REFERENCES propiedades_admin(id) ON DELETE CASCADE,
  tipo                TEXT DEFAULT 'novedad' CHECK (tipo IN (
                        'novedad','reporte_mensual','alerta',
                        'mantenimiento','financiero'
                      )),
  titulo              TEXT NOT NULL,
  contenido           TEXT NOT NULL,
  visible_propietario BOOLEAN DEFAULT true,
  created_at          TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_novedades_admin_propiedad_id
  ON novedades_admin(propiedad_id);


-- ============================================================
-- PART 3: ROW LEVEL SECURITY — enable + allow_all policies
-- ============================================================

-- inventario_propiedad
ALTER TABLE inventario_propiedad ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow_all" ON inventario_propiedad FOR ALL USING (true) WITH CHECK (true);

-- unidades_vivienda
ALTER TABLE unidades_vivienda ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow_all" ON unidades_vivienda FOR ALL USING (true) WITH CHECK (true);

-- documentos_admin
ALTER TABLE documentos_admin ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow_all" ON documentos_admin FOR ALL USING (true) WITH CHECK (true);

-- pagos_servicios
ALTER TABLE pagos_servicios ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow_all" ON pagos_servicios FOR ALL USING (true) WITH CHECK (true);

-- mantenimientos
ALTER TABLE mantenimientos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow_all" ON mantenimientos FOR ALL USING (true) WITH CHECK (true);

-- personal_admin
ALTER TABLE personal_admin ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow_all" ON personal_admin FOR ALL USING (true) WITH CHECK (true);

-- novedades_admin
ALTER TABLE novedades_admin ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow_all" ON novedades_admin FOR ALL USING (true) WITH CHECK (true);


COMMIT;
