-- ============================================================================
-- 008_fix_servicios_321.sql
-- Agrega columnas precio_desde / precio_hasta a catalogo_rubros
-- y reinserta los 38 rubros de 321 Servicios + 321 Containers (2025-2026)
-- ============================================================================

BEGIN;

-- -----------------------------------------------------------------------
-- 1. Nuevas columnas de rango de precio
-- -----------------------------------------------------------------------
ALTER TABLE catalogo_rubros ADD COLUMN IF NOT EXISTS precio_desde NUMERIC(12,2) DEFAULT 0;
ALTER TABLE catalogo_rubros ADD COLUMN IF NOT EXISTS precio_hasta NUMERIC(12,2) DEFAULT 0;

-- -----------------------------------------------------------------------
-- 2. Limpiar semilla anterior (si existe)
-- -----------------------------------------------------------------------
DELETE FROM catalogo_rubros WHERE fuente IN ('321 Servicios', '321 Containers');

-- -----------------------------------------------------------------------
-- 3. Insertar 38 rubros
-- -----------------------------------------------------------------------

-- === 3a. Servicios 321  (20 registros) ===================================
INSERT INTO catalogo_rubros
    (codigo, categoria, subcategoria, descripcion, unidad,
     precio_desde, precio_hasta,
     costo_materiales, costo_mano_obra, costo_equipo, costo_directo,
     fuente, periodo)
VALUES
    -- Construcción y Dirección de Obras
    ('SV-001', 'Servicios 321', 'Construcción y Dirección de Obras',
     'Construcción con Contenedores Marítimos - Adaptación de contenedores en viviendas, oficinas o comercios',
     'USD/m2', 300, 900, 0, 0, 0, 0, '321 Servicios', '2025-2026'),

    ('SV-002', 'Servicios 321', 'Construcción y Dirección de Obras',
     'Construcción de Locales Comerciales - Diseño y ejecución de espacios comerciales',
     'USD/m2', 700, 1500, 0, 0, 0, 0, '321 Servicios', '2025-2026'),

    ('SV-003', 'Servicios 321', 'Construcción y Dirección de Obras',
     'Construcción de Viviendas Tradicionales - Edificación con materiales convencionales',
     'USD/m2', 500, 1200, 0, 0, 0, 0, '321 Servicios', '2025-2026'),

    ('SV-004', 'Servicios 321', 'Construcción y Dirección de Obras',
     'Proyectos Llave en Mano - Diseño, construcción y entrega lista para habitar',
     '% sobre Costo Directo', 20, 30, 0, 0, 0, 0, '321 Servicios', '2025-2026'),

    ('SV-005', 'Servicios 321', 'Construcción y Dirección de Obras',
     'Construcción Premium Llave en Mano - Ejecución total, gestión de proveedores, control de calidad',
     '% sobre Costo Directo', 20, 30, 0, 0, 0, 0, '321 Servicios', '2025-2026'),

    -- Consultoría Técnica
    ('SV-006', 'Servicios 321', 'Consultoría Técnica',
     'Análisis de Suelos y Geotecnia - Estudios geotécnicos para cimentación segura',
     'Proyecto', 800, 2500, 0, 0, 0, 0, '321 Servicios', '2025-2026'),

    ('SV-007', 'Servicios 321', 'Consultoría Técnica',
     'Asesoría en Inversiones Inmobiliarias - Análisis de rentabilidad y oportunidades',
     'Proyecto', 500, 2000, 0, 0, 0, 0, '321 Servicios', '2025-2026'),

    -- Desarrollo y Gestión Inmobiliaria
    ('SV-008', 'Servicios 321', 'Desarrollo y Gestión Inmobiliaria',
     'Desarrollo de Proyectos Inmobiliarios - Estudios de mercado y planificación',
     '% del costo de obra', 5, 8, 0, 0, 0, 0, '321 Servicios', '2025-2026'),

    ('SV-009', 'Servicios 321', 'Desarrollo y Gestión Inmobiliaria',
     'Gestión de Construcción para Inversionistas - Optimización de costos y tiempos',
     '% del costo de obra', 10, 15, 0, 0, 0, 0, '321 Servicios', '2025-2026'),

    ('SV-010', 'Servicios 321', 'Desarrollo y Gestión Inmobiliaria',
     'Venta y Alquiler de Propiedades - Servicios de corretaje y administración',
     '% del valor venta', 4, 8, 0, 0, 0, 0, '321 Servicios', '2025-2026'),

    ('SV-011', 'Servicios 321', 'Desarrollo y Gestión Inmobiliaria',
     'Desarrollo Integral de Proyectos - Estructuración del modelo de negocio, viabilidad financiera',
     '% del costo de obra', 6, 10, 0, 0, 0, 0, '321 Servicios', '2025-2026'),

    ('SV-012', 'Servicios 321', 'Desarrollo y Gestión Inmobiliaria',
     'Auditoría y Optimización de Proyectos - Revisión técnica de proyectos de terceros',
     'Proyecto', 2500, 8000, 0, 0, 0, 0, '321 Servicios', '2025-2026'),

    -- Diseño y Arquitectura
    ('SV-013', 'Servicios 321', 'Diseño y Arquitectura',
     'Diseño de Espacios Comerciales - Optimización de distribución y ambientación',
     '% del costo de obra', 5, 10, 0, 0, 0, 0, '321 Servicios', '2025-2026'),

    ('SV-014', 'Servicios 321', 'Diseño y Arquitectura',
     'Diseño de Interiores - Optimización estética y funcional',
     '% del costo de obra', 5, 10, 0, 0, 0, 0, '321 Servicios', '2025-2026'),

    -- Innovación y Tecnología
    ('SV-015', 'Servicios 321', 'Innovación y Tecnología',
     'Escaneo 3D y Digitalización de Espacios - Registro digital de edificaciones',
     'Proyecto', 2000, 5000, 0, 0, 0, 0, '321 Servicios', '2025-2026'),

    ('SV-016', 'Servicios 321', 'Innovación y Tecnología',
     'Implementación de BIM en Proyectos - Digitalización y gestión con BIM',
     'Proyecto', 5000, 15000, 0, 0, 0, 0, '321 Servicios', '2025-2026'),

    ('SV-017', 'Servicios 321', 'Innovación y Tecnología',
     'Aceleración Comercial Inmobiliaria con IA - Agentes automatizados 24/7',
     'Setup + 5% Comisión', 2000, 5000, 0, 0, 0, 0, '321 Servicios', '2025-2026'),

    -- Inspección y Evaluación Técnica
    ('SV-018', 'Servicios 321', 'Inspección y Evaluación Técnica',
     'Auditoría de Calidad en Construcción - Evaluación técnica de cumplimiento',
     'Proyecto', 1500, 4000, 0, 0, 0, 0, '321 Servicios', '2025-2026'),

    ('SV-019', 'Servicios 321', 'Inspección y Evaluación Técnica',
     'Avalúo Inmobiliario - Tasación certificada de propiedades',
     '% del valor avaluado', 2, 4, 0, 0, 0, 0, '321 Servicios', '2025-2026'),

    ('SV-020', 'Servicios 321', 'Inspección y Evaluación Técnica',
     'Inspección Técnica Preentrega - Revisión de acabados e instalaciones',
     'Proyecto', 200, 1500, 0, 0, 0, 0, '321 Servicios', '2025-2026');

-- === 3b. Containers  (18 registros) ======================================
INSERT INTO catalogo_rubros
    (codigo, categoria, subcategoria, descripcion, unidad,
     precio_desde, precio_hasta,
     costo_materiales, costo_mano_obra, costo_equipo, costo_directo,
     fuente, periodo)
VALUES
    -- Cabinas Comerciales
    ('SM-001', 'Containers', 'Cabinas Comerciales',
     'Cabina Bar - Módulo 15m2 para bar, heladería, fast food con puerta elevable hidráulica',
     'Unidad', 13000, 18000, 0, 0, 0, 0, '321 Containers', '2025-2026'),

    ('SM-002', 'Containers', 'Cabinas Comerciales',
     'Cabina Cafetería 15m2 + terraza - Módulo 15m2, aforo 20 personas sin baño',
     'Unidad', 15000, 22000, 0, 0, 0, 0, '321 Containers', '2025-2026'),

    ('SM-003', 'Containers', 'Cabinas Comerciales',
     'Cabina Cafetería 15m2 - Módulo 15m2 con mesón 4 personas',
     'Unidad', 10000, 16000, 0, 0, 0, 0, '321 Containers', '2025-2026'),

    ('SM-004', 'Containers', 'Cabinas Comerciales',
     'Cabina Cafetería 30m2 - Módulo 30m2, aforo 20 personas sin baño',
     'Unidad', 18000, 28000, 0, 0, 0, 0, '321 Containers', '2025-2026'),

    ('SM-005', 'Containers', 'Cabinas Comerciales',
     'Cabina Cafetería 30m2 + terraza - Módulo 30m2, aforo 40 personas con 1 baño',
     'Unidad', 22000, 32000, 0, 0, 0, 0, '321 Containers', '2025-2026'),

    -- Cabinas Habitacionales
    ('SM-006', 'Containers', 'Cabinas Habitacionales',
     'Cabina Departamento 30m2 - Módulo 30m2 para hospedaje o vivienda',
     'Unidad', 20000, 30000, 0, 0, 0, 0, '321 Containers', '2025-2026'),

    ('SM-007', 'Containers', 'Cabinas Habitacionales',
     'Cabina Departamento 60m2 - Módulo 60m2 para hospedaje o vivienda',
     'Unidad', 35000, 55000, 0, 0, 0, 0, '321 Containers', '2025-2026'),

    ('SM-008', 'Containers', 'Cabinas Habitacionales',
     'Cabina Estudio - Módulo 15m2 para home office o estudio',
     'Unidad', 9000, 14000, 0, 0, 0, 0, '321 Containers', '2025-2026'),

    ('SM-009', 'Containers', 'Cabinas Habitacionales',
     'Cabina Suite 15m2 - Módulo 15m2 para hospedaje o vivienda',
     'Unidad', 12000, 18000, 0, 0, 0, 0, '321 Containers', '2025-2026'),

    ('SM-010', 'Containers', 'Cabinas Habitacionales',
     'Cabina Suite 30m2 - Módulo 30m2 para hospedaje o vivienda',
     'Unidad', 20000, 28000, 0, 0, 0, 0, '321 Containers', '2025-2026'),

    -- Módulos de Inversión
    ('SM-011', 'Containers', 'Módulos de Inversión',
     'Módulo de Inversión Inteligente (Suite 30m2) - Unidad premium, renta corta con domótica básica',
     'Unidad', 22000, 28000, 0, 0, 0, 0, '321 Containers', '2025-2026'),

    -- Cabinas Comerciales (showroom)
    ('SM-012', 'Containers', 'Cabinas Comerciales',
     'Módulo Comercial / Showroom (15m2-30m2) - Espacio comercial prefabricado',
     'Unidad', 12000, 24000, 0, 0, 0, 0, '321 Containers', '2025-2026'),

    -- Materia Prima
    ('CT-001', 'Containers', 'Materia Prima',
     'Contenedor Marítimo 20ft (crudo)',
     'Unidad', 2500, 3500, 0, 0, 0, 0, '321 Containers', '2025-2026'),

    ('CT-002', 'Containers', 'Materia Prima',
     'Contenedor Marítimo 40ft (crudo)',
     'Unidad', 2500, 3500, 0, 0, 0, 0, '321 Containers', '2025-2026'),

    ('CT-003', 'Containers', 'Materia Prima',
     'Contenedor High Cube 40ft (crudo)',
     'Unidad', 3000, 3500, 0, 0, 0, 0, '321 Containers', '2025-2026'),

    -- Logística
    ('CT-004', 'Containers', 'Logística',
     'Transporte de Contenedor - Quito y Valles (incluido en proyectos)',
     'Incluido', 0, 0, 0, 0, 0, 0, '321 Containers', '2025-2026'),

    ('CT-005', 'Containers', 'Logística',
     'Transporte de Contenedor - Fuera de Quito',
     'Viaje', 700, 700, 0, 0, 0, 0, '321 Containers', '2025-2026'),

    ('CT-006', 'Containers', 'Logística',
     'Izaje con Grúa - Fuera de Quito',
     'Servicio', 450, 450, 0, 0, 0, 0, '321 Containers', '2025-2026');

-- -----------------------------------------------------------------------
-- 4. Actualizar función de búsqueda para incluir nuevas columnas
-- -----------------------------------------------------------------------
CREATE OR REPLACE FUNCTION search_catalogo(search_query TEXT, cat_filter TEXT DEFAULT NULL, lim INTEGER DEFAULT 30)
RETURNS TABLE (
  id INTEGER,
  codigo TEXT,
  categoria TEXT,
  subcategoria TEXT,
  descripcion TEXT,
  unidad TEXT,
  costo_materiales NUMERIC,
  costo_mano_obra NUMERIC,
  costo_equipo NUMERIC,
  costo_directo NUMERIC,
  precio_desde NUMERIC,
  precio_hasta NUMERIC,
  rank REAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    r.id, r.codigo, r.categoria, r.subcategoria, r.descripcion,
    r.unidad, r.costo_materiales, r.costo_mano_obra, r.costo_equipo,
    r.costo_directo, r.precio_desde, r.precio_hasta,
    ts_rank(
      to_tsvector('spanish', coalesce(r.descripcion,'') || ' ' || coalesce(r.categoria,'') || ' ' || coalesce(r.subcategoria,'')),
      plainto_tsquery('spanish', search_query)
    ) AS rank
  FROM catalogo_rubros r
  WHERE
    (search_query = '' OR
     to_tsvector('spanish', coalesce(r.descripcion,'') || ' ' || coalesce(r.categoria,'') || ' ' || coalesce(r.subcategoria,''))
     @@ plainto_tsquery('spanish', search_query)
     OR r.descripcion ILIKE '%' || search_query || '%'
     OR r.codigo ILIKE search_query || '%')
    AND (cat_filter IS NULL OR r.categoria = cat_filter)
  ORDER BY rank DESC
  LIMIT lim;
END;
$$ LANGUAGE plpgsql;

COMMIT;
