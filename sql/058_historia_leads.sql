-- 058 · Historia de cada lead para personalizar el seguimiento (2026-10-21). Pegar en el SQL Editor de Supabase (proyecto crm-321). Seguro de correr más de una vez.
-- frase_proyecto: cómo se nombra su proyecto en las plantillas («tu cabaña con contenedores en Mindo»).
-- resumen_historia: lo que se sabe de la conversación (qué pidió, presupuesto, terreno, objeciones, última interacción): lo lee el agente para continuar sin huecos.
alter table leads add column if not exists frase_proyecto text;
alter table leads add column if not exists resumen_historia text;
alter table leads add column if not exists historia_at timestamptz;
