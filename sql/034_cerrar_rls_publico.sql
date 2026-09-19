-- 034 · Seguridad: cerrar las políticas RLS que dejaban leer/escribir con la llave anónima pública.
-- Contexto (auditoría 2026-09-19): con la llave pública se podían leer obras, reservas (datos de huéspedes),
-- propiedades administradas (códigos de acceso), agentes y citas.
-- Es seguro: el CRM, el motor y el cotizador usan la llave de servicio (que ignora RLS); n8n entra por la API del CRM.
-- Quitar estas políticas deja las tablas cerradas para "anon" y "authenticated" y abiertas solo para el servidor.
-- Idempotente. Revertir: volver a crear la política con CREATE POLICY ... USING (true).

DROP POLICY IF EXISTS "allow_all_propiedades_admin" ON propiedades_admin;
DROP POLICY IF EXISTS "allow_all_reservas" ON reservas;
DROP POLICY IF EXISTS "allow_all_gastos_propiedad" ON gastos_propiedad;
DROP POLICY IF EXISTS "allow_all_tareas_propiedad" ON tareas_propiedad;
DROP POLICY IF EXISTS "allow_all_obras" ON obras;
DROP POLICY IF EXISTS "allow_all_obra_fases" ON obra_fases;
DROP POLICY IF EXISTS "allow_all_obra_registros" ON obra_registros;
DROP POLICY IF EXISTS "Authenticated users can manage publications" ON publicaciones_postpro;
DROP POLICY IF EXISTS "allow_all_citas" ON citas;
DROP POLICY IF EXISTS "allow_all" ON inventario_propiedad;
DROP POLICY IF EXISTS "allow_all" ON unidades_vivienda;
DROP POLICY IF EXISTS "allow_all" ON documentos_admin;
DROP POLICY IF EXISTS "allow_all" ON pagos_servicios;
DROP POLICY IF EXISTS "allow_all" ON mantenimientos;
DROP POLICY IF EXISTS "allow_all" ON personal_admin;
DROP POLICY IF EXISTS "allow_all" ON novedades_admin;
DROP POLICY IF EXISTS "auth_manage_scheduled" ON publicaciones_programadas;
DROP POLICY IF EXISTS "auth_manage_campaigns" ON campanas_meta;
DROP POLICY IF EXISTS "auth_manage_catalogo321" ON catalogo_321;
DROP POLICY IF EXISTS "Service role full access on agents" ON agents;
