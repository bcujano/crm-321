-- 077 · «Informe del lote» pasa a «Informe del predio» (Byron, 2026-10-28: «puede ser lote o ya construido, entonces predio»).
-- Pegar en el SQL Editor de Supabase. Solo cambia el nombre que ve la gente; el código sigue siendo INFORME_LOTE.
update public.catalogo_aiuda set nombre_es = 'Informe del predio', nombre_en = 'Property report' where codigo = 'INFORME_LOTE';
