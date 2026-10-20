-- 055 · Recursos de los botones del seguimiento (2026-10-20). Pegar en el SQL Editor de Supabase (proyecto crm-321). Seguro de correr más de una vez.
-- Qué es: cuando alguien toca un botón de una plantilla («Escuchar audio», «Envíamela», «Quiero verlo»…) se abre la ventana de 24 h de WhatsApp y el sistema
-- responde solo con el recurso que guardes aquí para esa plantilla (audio, video, PDF, imagen o un texto).
create table if not exists recursos_seguimiento (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  plantilla text not null unique,                 -- nombre de la plantilla de Meta (crm321_…)
  tipo text not null default 'texto',             -- audio | video | documento | imagen | texto
  titulo text,
  url text,                                       -- archivo en Storage (si no es texto)
  texto text,                                     -- mensaje que acompaña (o el único, si tipo = texto)
  activo boolean not null default true,
  created_by uuid
);
alter table recursos_seguimiento enable row level security;   -- solo el servidor (clave de servicio) lee y escribe
