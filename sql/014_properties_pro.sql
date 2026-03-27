-- ============================================================
-- 014_properties_pro.sql
-- Enhance existing properties table with professional fields
-- Safe: uses ADD COLUMN IF NOT EXISTS (no drops, no modifications)
-- ============================================================

BEGIN;

-- --------------------------------------------------------
-- LOCATION ENHANCED
-- --------------------------------------------------------
ALTER TABLE properties ADD COLUMN IF NOT EXISTS provincia TEXT DEFAULT 'Pichincha';
ALTER TABLE properties ADD COLUMN IF NOT EXISTS ciudad TEXT DEFAULT 'Quito';
ALTER TABLE properties ADD COLUMN IF NOT EXISTS parroquia TEXT;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS sector TEXT;                       -- neighborhood / barrio
ALTER TABLE properties ADD COLUMN IF NOT EXISTS latitud DECIMAL(10,7);
ALTER TABLE properties ADD COLUMN IF NOT EXISTS longitud DECIMAL(10,7);
ALTER TABLE properties ADD COLUMN IF NOT EXISTS nro_predio TEXT;                   -- catastral number

-- --------------------------------------------------------
-- OWNER DETAILS
-- --------------------------------------------------------
ALTER TABLE properties ADD COLUMN IF NOT EXISTS propietario_cedula TEXT;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS propietario_telefono TEXT;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS propietario_email TEXT;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS propietario_tipo TEXT
    CHECK (propietario_tipo IN ('propietario_directo','administrador','heredero','apoderado'));

-- --------------------------------------------------------
-- PROPERTY DETAILS
-- --------------------------------------------------------
ALTER TABLE properties ADD COLUMN IF NOT EXISTS titulo TEXT;                       -- descriptive title for listing
ALTER TABLE properties ADD COLUMN IF NOT EXISTS descripcion TEXT;                  -- full description
ALTER TABLE properties ADD COLUMN IF NOT EXISTS operacion TEXT DEFAULT 'venta'
    CHECK (operacion IN ('venta','arriendo','venta_arriendo'));
ALTER TABLE properties ADD COLUMN IF NOT EXISTS pisos INT DEFAULT 1;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS anio_construccion INT;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS estado_conservacion TEXT
    CHECK (estado_conservacion IN ('excelente','bueno','regular','necesita_reparacion'));
ALTER TABLE properties ADD COLUMN IF NOT EXISTS medios_banos INT DEFAULT 0;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS metros_utiles DECIMAL(10,2);

-- --------------------------------------------------------
-- SPACES (text array)
-- --------------------------------------------------------
-- Possible values: sala, comedor, cocina, estudio, cuarto_servicio,
--   lavanderia, terraza, balcon, patio, jardin, bodega, cuarto_maquinas
ALTER TABLE properties ADD COLUMN IF NOT EXISTS espacios TEXT[] DEFAULT '{}';

-- --------------------------------------------------------
-- SERVICES
-- --------------------------------------------------------
-- Possible values: agua_potable, alcantarillado, luz_electrica, gas,
--   internet, tv_cable, linea_telefonica
ALTER TABLE properties ADD COLUMN IF NOT EXISTS servicios TEXT[] DEFAULT '{}';
ALTER TABLE properties ADD COLUMN IF NOT EXISTS tipo_agua_caliente TEXT;           -- electrico, gas, solar

-- --------------------------------------------------------
-- AMENITIES
-- --------------------------------------------------------
-- Possible values: piscina, gimnasio, area_bbq, salon_comunal,
--   guardianeria_24h, camaras_seguridad, area_juegos, cancha,
--   ascensor, generador
ALTER TABLE properties ADD COLUMN IF NOT EXISTS amenidades TEXT[] DEFAULT '{}';

-- --------------------------------------------------------
-- OPERATION ATTRIBUTES
-- --------------------------------------------------------
ALTER TABLE properties ADD COLUMN IF NOT EXISTS alicuota DECIMAL(10,2);           -- HOA monthly fee
ALTER TABLE properties ADD COLUMN IF NOT EXISTS comision_porcentaje DECIMAL(5,2);
ALTER TABLE properties ADD COLUMN IF NOT EXISTS disponibilidad_inmediata BOOLEAN DEFAULT true;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS fecha_disponible DATE;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS amoblado TEXT DEFAULT 'no'
    CHECK (amoblado IN ('si','no','parcial'));
ALTER TABLE properties ADD COLUMN IF NOT EXISTS mascotas BOOLEAN DEFAULT false;

-- --------------------------------------------------------
-- MEDIA ENHANCED
-- --------------------------------------------------------
ALTER TABLE properties ADD COLUMN IF NOT EXISTS link_tour_virtual TEXT;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS link_drone TEXT;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS link_planos TEXT;

-- --------------------------------------------------------
-- INTERNAL
-- --------------------------------------------------------
ALTER TABLE properties ADD COLUMN IF NOT EXISTS agent_id UUID REFERENCES agents(id) ON DELETE SET NULL;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}';
ALTER TABLE properties ADD COLUMN IF NOT EXISTS notas_internas TEXT;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS destacada BOOLEAN DEFAULT false;   -- featured property
ALTER TABLE properties ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

-- --------------------------------------------------------
-- INDEXES
-- --------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_properties_agent_id  ON properties (agent_id);
CREATE INDEX IF NOT EXISTS idx_properties_operacion ON properties (operacion);
CREATE INDEX IF NOT EXISTS idx_properties_estado    ON properties (estado);
CREATE INDEX IF NOT EXISTS idx_properties_tipo      ON properties (tipo);

COMMIT;
