-- 125 · Catálogo de AiUDA: instalación del CRM IA Básico a $2.500
-- Byron, 2026-12-11: «sí, alinéalo a 2500». El plan «Empresas» (sistema propio) dice desde $2.500 de instalación + desde $150 al mes; el catálogo decía $3.500.
-- Un solo lugar de precios: de la fila CRM_BASICO leen la página de AiUDA, Cobrar, /api/publico/precios y el agente (caché de 5 minutos).
-- El cambio queda en el historial del catálogo (disparador de la 069). Se puede correr más de una vez.
update public.catalogo_aiuda set precio_setup = 2500 where codigo = 'CRM_BASICO' and precio_setup <> 2500;
