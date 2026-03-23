-- Admin Airbnb: Property Management Tables

-- Propiedades en administración
CREATE TABLE IF NOT EXISTS propiedades_admin (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  nombre TEXT NOT NULL,
  tipo_admin TEXT NOT NULL CHECK (tipo_admin IN ('airbnb', 'arriendo_largo_plazo', 'mixto')),
  direccion TEXT,
  ciudad TEXT DEFAULT 'Quito',
  propietario_nombre TEXT NOT NULL,
  propietario_telefono TEXT,
  propietario_email TEXT,
  comision_porcentaje NUMERIC(5,2) NOT NULL DEFAULT 25,
  renta_mensual NUMERIC(12,2),
  num_habitaciones INT,
  num_banos INT,
  capacidad_huespedes INT,
  amenities TEXT[],
  link_airbnb TEXT,
  link_fotos TEXT,
  notas TEXT,
  estado TEXT NOT NULL DEFAULT 'activo' CHECK (estado IN ('activo', 'inactivo', 'mantenimiento')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Reservas (bookings)
CREATE TABLE IF NOT EXISTS reservas (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  propiedad_id UUID REFERENCES propiedades_admin(id) ON DELETE CASCADE,
  huesped_nombre TEXT NOT NULL,
  huesped_telefono TEXT,
  huesped_email TEXT,
  plataforma TEXT DEFAULT 'airbnb' CHECK (plataforma IN ('airbnb', 'booking', 'directo', 'otro')),
  check_in DATE NOT NULL,
  check_out DATE NOT NULL,
  noches INT GENERATED ALWAYS AS (check_out - check_in) STORED,
  monto_total NUMERIC(12,2) NOT NULL,
  monto_limpieza NUMERIC(12,2) DEFAULT 0,
  monto_comision_plataforma NUMERIC(12,2) DEFAULT 0,
  monto_comision_321 NUMERIC(12,2),
  estado TEXT DEFAULT 'confirmada' CHECK (estado IN ('pendiente', 'confirmada', 'en_curso', 'completada', 'cancelada')),
  notas TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Gastos de propiedad
CREATE TABLE IF NOT EXISTS gastos_propiedad (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  propiedad_id UUID REFERENCES propiedades_admin(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL CHECK (tipo IN ('limpieza', 'mantenimiento', 'servicios_basicos', 'suministros', 'reparacion', 'otro')),
  descripcion TEXT NOT NULL,
  monto NUMERIC(12,2) NOT NULL,
  fecha DATE NOT NULL DEFAULT CURRENT_DATE,
  pagado_por TEXT DEFAULT '321' CHECK (pagado_por IN ('321', 'propietario', 'huesped')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tareas de propiedad (cleaning, maintenance, check-in/out)
CREATE TABLE IF NOT EXISTS tareas_propiedad (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  propiedad_id UUID REFERENCES propiedades_admin(id) ON DELETE CASCADE,
  reserva_id UUID REFERENCES reservas(id) ON DELETE SET NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('limpieza', 'check_in', 'check_out', 'mantenimiento', 'inspeccion', 'otro')),
  descripcion TEXT NOT NULL,
  asignado_a TEXT,
  fecha_programada TIMESTAMPTZ NOT NULL,
  completada BOOLEAN DEFAULT FALSE,
  notas TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE propiedades_admin ENABLE ROW LEVEL SECURITY;
ALTER TABLE reservas ENABLE ROW LEVEL SECURITY;
ALTER TABLE gastos_propiedad ENABLE ROW LEVEL SECURITY;
ALTER TABLE tareas_propiedad ENABLE ROW LEVEL SECURITY;

-- RLS policies (service role bypasses, but add read policies)
CREATE POLICY "allow_all_propiedades_admin" ON propiedades_admin FOR ALL USING (true);
CREATE POLICY "allow_all_reservas" ON reservas FOR ALL USING (true);
CREATE POLICY "allow_all_gastos_propiedad" ON gastos_propiedad FOR ALL USING (true);
CREATE POLICY "allow_all_tareas_propiedad" ON tareas_propiedad FOR ALL USING (true);
