-- 072 · Medición completa de la página personal (doc 35 §14). Pegar en el SQL Editor de Supabase.
-- Byron, 2026-10-28: «quiero medir todo… quién ve, de dónde, cuándo, cómo se llama… de mi página no se va sin dejarme dinero».
--
-- Una fila por VISITA (no por clic: el disco de Supabase es limitado, regla H). El navegador manda un latido cada ~20 s solo si
-- algo cambió, y uno al cerrar; cada latido suma los eventos nuevos a la misma fila con pagina_latido().
-- Quién es: el navegador guarda un identificador al azar (anonimo). Cuando esa persona se registra, todas sus visitas anteriores
-- y futuras quedan con su nombre (visitante_id). Antes de registrarse es «Anónimo» con ciudad, red y dispositivo.

create table if not exists public.pagina_sesiones (
  id uuid primary key default gen_random_uuid(),
  pagina_slug text not null,
  anonimo text not null,                          -- identificador al azar guardado en el navegador
  visitante_id uuid references public.pagina_visitantes(id) on delete set null,
  visita_n int not null default 1,                -- 1 = primera visita de ese navegador
  inicio timestamptz not null default now(),
  ultimo timestamptz not null default now(),
  segundos int not null default 0,                -- tiempo con la página a la vista
  pagina text not null default '',                -- '' portada · 'links' · ruta del producto (crm-operativo…)
  red text not null default 'directo',
  utm jsonb not null default '{}'::jsonb,
  referer text,
  pais text, region text, ciudad text,
  dispositivo text, navegador text, sistema text, idioma text, pantalla text,
  ip_hash text,                                   -- huella de la IP (no se guarda la IP)
  profundidad int not null default 0,             -- % máximo de la página que vio
  secciones text[] not null default '{}',         -- secciones que tuvo en pantalla, en orden
  eventos jsonb not null default '[]'::jsonb,     -- [{s: segundo, e: evento, d: detalle}] (máximo 200)
  convirtio text[] not null default '{}'          -- registro · whatsapp · compra · pedido
);
create index if not exists pagina_sesiones_fecha on public.pagina_sesiones (pagina_slug, inicio desc);
create index if not exists pagina_sesiones_anonimo on public.pagina_sesiones (anonimo);
create index if not exists pagina_sesiones_visitante on public.pagina_sesiones (visitante_id);

alter table public.pagina_visitantes add column if not exists anonimo text;
create index if not exists pagina_visitantes_anonimo on public.pagina_visitantes (anonimo);

-- Un latido: suma tiempo, profundidad, secciones nuevas y eventos nuevos en una sola escritura.
create or replace function public.pagina_latido(p_id uuid, p_segundos int, p_profundidad int, p_secciones text[], p_eventos jsonb, p_convirtio text[])
returns void language sql set search_path = public as $$
  update public.pagina_sesiones s set
    ultimo = now(),
    segundos = greatest(s.segundos, least(coalesce(p_segundos, 0), 86400)),
    profundidad = greatest(s.profundidad, least(coalesce(p_profundidad, 0), 100)),
    secciones = s.secciones || array(select x from unnest(coalesce(p_secciones, '{}')) x where not x = any(s.secciones)),
    eventos = case when jsonb_array_length(s.eventos) >= 200 then s.eventos
                   else s.eventos || coalesce((select jsonb_agg(e) from (select e from jsonb_array_elements(coalesce(p_eventos, '[]'::jsonb)) e limit 200 - jsonb_array_length(s.eventos)) q), '[]'::jsonb) end,
    convirtio = s.convirtio || array(select x from unnest(coalesce(p_convirtio, '{}')) x where not x = any(s.convirtio))
  where s.id = p_id and s.inicio > now() - interval '12 hours';
$$;

-- Cuando alguien se registra o vuelve con su pase: todas las visitas de ese navegador quedan con su nombre.
create or replace function public.pagina_identificar(p_anonimo text, p_visitante uuid)
returns void language sql set search_path = public as $$
  update public.pagina_sesiones set visitante_id = p_visitante where anonimo = p_anonimo and visitante_id is distinct from p_visitante;
  update public.pagina_visitantes set anonimo = p_anonimo where id = p_visitante and anonimo is distinct from p_anonimo;
$$;

select public.asegurar_empresa_id();
select public.cerrar_rls();
