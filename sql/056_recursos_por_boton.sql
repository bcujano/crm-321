-- 056 · Recursos por botón (2026-10-20). Pegar en el SQL Editor de Supabase (proyecto crm-321). Seguro de correr más de una vez.
-- Cada botón de una plantilla tiene SUS recursos (varios, en orden: ej. dos fotos y un video, o un audio y una foto).
alter table recursos_seguimiento drop constraint if exists recursos_seguimiento_plantilla_key;
alter table recursos_seguimiento add column if not exists boton text;               -- botón al que responde; null = cualquier botón sin recursos propios (lo anterior)
alter table recursos_seguimiento add column if not exists orden int not null default 0;
alter table recursos_seguimiento add column if not exists descripcion text;        -- qué dice o muestra el recurso: lo lee el agente para no dejar huecos en la conversación
create unique index if not exists recursos_seg_unico on recursos_seguimiento (plantilla, coalesce(boton, ''), orden);
