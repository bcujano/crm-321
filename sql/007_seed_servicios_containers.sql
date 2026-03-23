-- ============================================================
-- 007_seed_servicios_containers.sql
-- Seed: Servicios 321 y Soluciones Modulares / Containers
-- Fecha: 2026-03-23
-- Nota: NO incluye rubros ya cubiertos por CAE/CAMICON
--       (diseño arquitectónico, dirección de obra, etc.)
-- ============================================================

INSERT INTO catalogo_rubros (codigo, referencia, categoria, subcategoria, descripcion, unidad, costo_materiales, costo_directo, fuente, periodo)
VALUES

-- ============================================================
-- CATEGORIA: Soluciones Modulares / Containers
-- Subcategoría: Cabinas Comerciales
-- ============================================================
('SM-001', 'SM-001', 'Soluciones Modulares / Containers', 'Cabinas Comerciales', 'Cabina Bar - Módulo 15m2 para bar, heladería, fast food con puerta elevable hidráulica', 'Unidad', 18000.00, 13000.00, '321 Containers', '2025-2026'),
('SM-002', 'SM-002', 'Soluciones Modulares / Containers', 'Cabinas Comerciales', 'Cabina Cafetería 15m2 + terraza - Módulo 15m2 cafetería, aforo 20 personas sin baño', 'Unidad', 22000.00, 15000.00, '321 Containers', '2025-2026'),
('SM-003', 'SM-003', 'Soluciones Modulares / Containers', 'Cabinas Comerciales', 'Cabina Cafetería 15m2 - Módulo 15m2 cafetería con mesón 4 personas', 'Unidad', 16000.00, 10000.00, '321 Containers', '2025-2026'),
('SM-004', 'SM-004', 'Soluciones Modulares / Containers', 'Cabinas Comerciales', 'Cabina Cafetería 30m2 - Módulo 30m2 cafetería aforo 20 personas sin baño', 'Unidad', 28000.00, 18000.00, '321 Containers', '2025-2026'),
('SM-005', 'SM-005', 'Soluciones Modulares / Containers', 'Cabinas Comerciales', 'Cabina Cafetería 30m2 + terraza - Módulo 30m2 cafetería aforo 40 personas con 1 baño', 'Unidad', 32000.00, 22000.00, '321 Containers', '2025-2026'),
('SM-012', 'SM-012', 'Soluciones Modulares / Containers', 'Cabinas Comerciales', 'Módulo Comercial / Showroom (15m2 - 30m2) - Espacio comercial prefabricado de alto impacto visual', 'Unidad', 24000.00, 12000.00, '321 Containers', '2025-2026'),

-- Subcategoría: Cabinas Habitacionales
('SM-006', 'SM-006', 'Soluciones Modulares / Containers', 'Cabinas Habitacionales', 'Cabina Departamento 30m2 - Módulo 30m2 para hospedaje o vivienda', 'Unidad', 30000.00, 20000.00, '321 Containers', '2025-2026'),
('SM-007', 'SM-007', 'Soluciones Modulares / Containers', 'Cabinas Habitacionales', 'Cabina Departamento 60m2 - Módulo 60m2 para hospedaje o vivienda', 'Unidad', 55000.00, 35000.00, '321 Containers', '2025-2026'),
('SM-008', 'SM-008', 'Soluciones Modulares / Containers', 'Cabinas Habitacionales', 'Cabina Estudio - Módulo 15m2 ideal para home office o estudio', 'Unidad', 14000.00, 9000.00, '321 Containers', '2025-2026'),
('SM-009', 'SM-009', 'Soluciones Modulares / Containers', 'Cabinas Habitacionales', 'Cabina Suite 15m2 - Módulo 15m2 para hospedaje o vivienda', 'Unidad', 18000.00, 12000.00, '321 Containers', '2025-2026'),
('SM-010', 'SM-010', 'Soluciones Modulares / Containers', 'Cabinas Habitacionales', 'Cabina Suite 30m2 - Módulo 30m2 para hospedaje o vivienda', 'Unidad', 28000.00, 20000.00, '321 Containers', '2025-2026'),

-- Subcategoría: Módulos de Inversión
('SM-011', 'SM-011', 'Soluciones Modulares / Containers', 'Módulos de Inversión', 'Módulo de Inversión Inteligente (Suite 30m2) - Unidad estandarizada premium, optimizada para renta corta con domótica básica', 'Unidad', 28000.00, 22000.00, '321 Containers', '2025-2026'),

-- ============================================================
-- CATEGORIA: Servicios 321 - Consultoría
-- ============================================================
('SV-001', 'SV-001', 'Servicios 321 - Consultoría', 'Estudios Técnicos', 'Análisis de Suelos y Geotecnia - Estudios geotécnicos para cimentación segura', 'Proyecto', 2500.00, 800.00, '321 Servicios', '2025-2026'),
('SV-002', 'SV-002', 'Servicios 321 - Consultoría', 'Asesoría Inversiones', 'Asesoría en Inversiones Inmobiliarias - Análisis de rentabilidad y oportunidades', 'Proyecto', 2000.00, 500.00, '321 Servicios', '2025-2026'),
('SV-003', 'SV-003', 'Servicios 321 - Consultoría', 'Eficiencia y Sostenibilidad', 'Consultoría en Eficiencia Energética - Estrategias para reducción de consumo', 'Proyecto', 3000.00, 1500.00, '321 Servicios', '2025-2026'),
('SV-004', 'SV-004', 'Servicios 321 - Consultoría', 'Eficiencia y Sostenibilidad', 'Consultoría en Sostenibilidad - Estrategias LEED, materiales ecológicos', 'Proyecto', 5000.00, 1500.00, '321 Servicios', '2025-2026'),

-- ============================================================
-- CATEGORIA: Servicios 321 - Desarrollo Inmobiliario
-- ============================================================
('SV-005', 'SV-005', 'Servicios 321 - Desarrollo Inmobiliario', 'Planificación', 'Desarrollo de Proyectos Inmobiliarios - Estudios de mercado y planificación', '% del costo de obra', 8.00, 5.00, '321 Servicios', '2025-2026'),
('SV-006', 'SV-006', 'Servicios 321 - Desarrollo Inmobiliario', 'Gestión', 'Gestión de Construcción para Inversionistas - Optimización de costos y tiempos', '% del costo de obra', 15.00, 10.00, '321 Servicios', '2025-2026'),
('SV-007', 'SV-007', 'Servicios 321 - Desarrollo Inmobiliario', 'Corretaje', 'Venta y Alquiler de Propiedades - Servicios de corretaje y administración', '% del valor venta', 8.00, 4.00, '321 Servicios', '2025-2026'),
('SV-008', 'SV-008', 'Servicios 321 - Desarrollo Inmobiliario', 'Desarrollo Integral', 'Desarrollo Integral de Proyectos - Estructuración del modelo de negocio', '% del costo de obra', 10.00, 6.00, '321 Servicios', '2025-2026'),
('SV-009', 'SV-009', 'Servicios 321 - Desarrollo Inmobiliario', 'Auditoría', 'Auditoría y Optimización de Proyectos - Revisión técnica de proyectos de terceros', 'Proyecto', 8000.00, 2500.00, '321 Servicios', '2025-2026'),

-- ============================================================
-- CATEGORIA: Servicios 321 - Inspección
-- ============================================================
('SV-010', 'SV-010', 'Servicios 321 - Inspección', 'Auditoría de Calidad', 'Auditoría de Calidad en Construcción - Evaluación técnica de cumplimiento', 'Proyecto', 4000.00, 1500.00, '321 Servicios', '2025-2026'),
('SV-011', 'SV-011', 'Servicios 321 - Inspección', 'Avalúos', 'Avalúo Inmobiliario - Tasación certificada de propiedades', '% del valor avaluado', 4.00, 2.00, '321 Servicios', '2025-2026'),
('SV-012', 'SV-012', 'Servicios 321 - Inspección', 'Inspección Preentrega', 'Inspección Técnica Preentrega - Revisión de acabados e instalaciones', 'Proyecto', 1500.00, 200.00, '321 Servicios', '2025-2026'),

-- ============================================================
-- CATEGORIA: Servicios 321 - Innovación
-- ============================================================
('SV-013', 'SV-013', 'Servicios 321 - Innovación', 'Digitalización', 'Escaneo 3D y Digitalización de Espacios - Registro digital de edificaciones', 'Proyecto', 5000.00, 2000.00, '321 Servicios', '2025-2026'),
('SV-014', 'SV-014', 'Servicios 321 - Innovación', 'BIM', 'Implementación de BIM en Proyectos - Digitalización y gestión con BIM', 'Proyecto', 15000.00, 5000.00, '321 Servicios', '2025-2026'),
('SV-015', 'SV-015', 'Servicios 321 - Innovación', 'Inteligencia Artificial', 'Aceleración Comercial Inmobiliaria con IA - Agentes automatizados 24/7', 'Setup + 5% Comisión', 5000.00, 2000.00, '321 Servicios', '2025-2026'),
('SV-016', 'SV-016', 'Servicios 321 - Innovación', 'Contenido Visual', 'Suscripción Visual para Desarrolladores - Retainer mensual de foto, renders y contenido', 'Mes', 2500.00, 300.00, '321 Servicios', '2025-2026'),

-- ============================================================
-- CATEGORIA: Servicios 321 - Construcción
-- (Solo servicios NO cubiertos por rubros CAMICON)
-- ============================================================
('SV-017', 'SV-017', 'Servicios 321 - Construcción', 'Construcción Modular', 'Construcción con Contenedores Marítimos', 'USD/m2', 900.00, 300.00, '321 Servicios', '2025-2026'),
('SV-018', 'SV-018', 'Servicios 321 - Construcción', 'Construcción Comercial', 'Construcción de Locales Comerciales', 'USD/m2', 1500.00, 700.00, '321 Servicios', '2025-2026'),
('SV-019', 'SV-019', 'Servicios 321 - Construcción', 'Construcción Residencial', 'Construcción de Viviendas Tradicionales (referencia general)', 'USD/m2', 1200.00, 500.00, '321 Servicios', '2025-2026'),
('SV-020', 'SV-020', 'Servicios 321 - Construcción', 'Llave en Mano', 'Proyectos Llave en Mano', '% sobre Costo Directo', 30.00, 20.00, '321 Servicios', '2025-2026'),
('SV-021', 'SV-021', 'Servicios 321 - Construcción', 'Remodelaciones', 'Remodelaciones y Ampliaciones', '% sobre Costo Directo', 30.00, 20.00, '321 Servicios', '2025-2026'),
('SV-022', 'SV-022', 'Servicios 321 - Construcción', 'Premium', 'Construcción Premium Llave en Mano', '% sobre Costo Directo', 30.00, 20.00, '321 Servicios', '2025-2026'),

-- ============================================================
-- CATEGORIA: Soluciones Modulares / Containers
-- Subcategoría: Materia Prima y Logística
-- ============================================================
('CT-001', 'CT-001', 'Soluciones Modulares / Containers', 'Materia Prima', 'Contenedor Marítimo 20ft (crudo)', 'Unidad', 3500.00, 2500.00, '321 Containers', '2025-2026'),
('CT-002', 'CT-002', 'Soluciones Modulares / Containers', 'Materia Prima', 'Contenedor Marítimo 40ft (crudo)', 'Unidad', 3500.00, 2500.00, '321 Containers', '2025-2026'),
('CT-003', 'CT-003', 'Soluciones Modulares / Containers', 'Materia Prima', 'Contenedor High Cube 40ft (crudo)', 'Unidad', 3500.00, 3000.00, '321 Containers', '2025-2026'),
('CT-004', 'CT-004', 'Soluciones Modulares / Containers', 'Logística', 'Transporte de Contenedor - Quito y Valles (incluido en proyectos)', 'Incluido', 0.00, 0.00, '321 Containers', '2025-2026'),
('CT-005', 'CT-005', 'Soluciones Modulares / Containers', 'Logística', 'Transporte de Contenedor - Fuera de Quito', 'Viaje', 700.00, 700.00, '321 Containers', '2025-2026');

-- ============================================================
-- Resumen de registros insertados:
--   12 Soluciones Modulares / Containers (SM-001 a SM-012)
--    5 Containers - Materia Prima y Logística (CT-001 a CT-005)
--    4 Servicios 321 - Consultoría (SV-001 a SV-004)
--    5 Servicios 321 - Desarrollo Inmobiliario (SV-005 a SV-009)
--    3 Servicios 321 - Inspección (SV-010 a SV-012)
--    4 Servicios 321 - Innovación (SV-013 a SV-016)
--    6 Servicios 321 - Construcción (SV-017 a SV-022)
-- Total: 39 registros
-- ============================================================
