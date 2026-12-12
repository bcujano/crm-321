-- 132 · Agente de redes: incluido en Empresas y disponible para todos como adicional
-- Qué hace: agrega el agente de redes (responde comentarios y mensajes de Instagram y Facebook, reemplaza a ManyChat) al catálogo de herramientas sueltas.
-- Se instala a mano con la Meta de la empresa; al pagarse, Dirección recibe el aviso para instalarlo. Es seguro correrla más de una vez.

insert into public.extras_saas (codigo, nombre, descripcion, modulo, rutas, precio_mensual, publicado, orden)
values ('AGENTE_REDES', 'Agente de redes', 'Responde comentarios y mensajes de Instagram y Facebook con la voz de tu marca y pasa los interesados a tu equipo. Reemplaza a ManyChat. Lo instala nuestro equipo con tu Meta.', 'empresas',
  array['/marketing/respuestas', '/api/marketing/redes'], 35, true, 160)
on conflict (codigo) do update set nombre = excluded.nombre, descripcion = excluded.descripcion, modulo = excluded.modulo, rutas = excluded.rutas, precio_mensual = excluded.precio_mensual, publicado = excluded.publicado, orden = excluded.orden;

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
