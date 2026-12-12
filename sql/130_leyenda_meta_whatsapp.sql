-- 130 · Leyenda: conexión propia con Meta, agente de WhatsApp por empresa y textos nuevos de los planes
-- Qué hace:
--   1. empresa_meta: la conexión de cada empresa con SU Meta (token cifrado + cuenta publicitaria, página, Instagram, píxel). Nada usa el Meta de la plataforma.
--   2. empresa_whatsapp: la solicitud de «Agente de WhatsApp» de cada empresa (instalación única de $120): su número y los datos de SU Meta, cifrados.
--   3. Textos de Leyenda y Empresas con lo que de verdad incluye cada uno (fábrica de reels y carruseles = plan Empresas, en tu PC).
-- Es seguro correrla más de una vez.

create table if not exists public.empresa_meta (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null unique references public.empresas (id),
  token_cifrado text not null,                         -- token de acceso de la empresa (cifrado con la misma clave que las APIs de IA)
  cuenta_publicitaria text not null default '',        -- act_… (con o sin el prefijo)
  pagina_id text not null default '',
  instagram_id text not null default '',
  pixel_id text not null default '',
  whatsapp text not null default '',                   -- número que reciben los anuncios «enviar mensaje»
  verificado_at timestamptz,                           -- última vez que Meta confirmó que el token sirve
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.empresa_whatsapp (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null unique references public.empresas (id),
  numero text not null,                                -- el número de WhatsApp Business de la empresa, con código de país
  nombre_negocio text not null default '',
  phone_number_id text not null default '',            -- «Identificador del número de teléfono» de su Meta
  waba_id text not null default '',                    -- «Identificador de la cuenta de WhatsApp Business»
  token_cifrado text,                                  -- token permanente de su Meta (cifrado)
  estado text not null default 'por_pagar' check (estado in ('por_pagar', 'pagada', 'instalando', 'activa')),
  cobro_id uuid,                                       -- el cobro de la instalación ($120, una sola vez)
  notas text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Textos de los planes
update public.planes_saas set caracteristicas = '["Todo lo del Pro","Super Agente: el gerente general IA que ve toda tu empresa","Gerente de publicidad: crea y mide anuncios en Meta con tu propia cuenta","Agente de redes: responde comentarios y mensajes con IA, lo que hoy haces con ManyChat (se instala con tu Meta)","ADN de Marca: cuentas una vez quién eres y el marketing lo usa","Diseño vectorial y landings con IA","Municipio de Quito: predio, lotes, valor del suelo y factibilidad","Agente de WhatsApp con tu número: instalación única de $120","Con tus propias APIs de IA: pagas solo lo que uses","1 semana de ajustes y personalización incluida","Hasta 25 usuarios"]'::jsonb where codigo = 'LEYENDA';
update public.planes_saas set caracteristicas = '["Todo lo de Leyenda, en una instalación solo tuya","Tu marca, tu dominio y tu base de datos aparte","Fábrica de reels y carruseles en tu propia PC, con Higgsfield: costo casi cero","Radar de referentes y medidor de viralidad","Calendario automático de contenido en todas tus cuentas","Academy, fábrica de cursos, ebooks y PDF por nivel","Clipping y yapping","Agente de WhatsApp con tu número y llamadas con IA incluidos","Integraciones y personalización a la medida de tu proceso","Soporte y actualizaciones con contrato · usuarios sin tope"]'::jsonb where codigo = 'EMPRESAS';

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
