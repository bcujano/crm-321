-- ============================================================================
-- 009_fix_category_uppercase.sql
-- Renombra categorías de 321 a mayúsculas para consistencia con CAMICON
-- ============================================================================

UPDATE catalogo_rubros SET categoria = 'SERVICIOS 321' WHERE categoria = 'Servicios 321';
UPDATE catalogo_rubros SET categoria = 'CONTAINERS' WHERE categoria = 'Containers';
