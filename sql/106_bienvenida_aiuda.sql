-- 106 · bienvenida aiuda
-- Qué hace y por qué: interruptor «Bienvenida de AiUDA» del Panel de Control (Byron, 2026-11-08: agradecer a cada cliente nuevo de AiUDA
-- su sistema por el número de AiUDA, «debe ajustarse a cada caso automáticamente»). Cuando CREATOR avisa «Propuesta ACEPTADA», el CRM
-- prepara la bienvenida con los componentes del paquete (editables en la ficha del cliente) para las 7:00 de Ecuador del día siguiente.
-- APAGADO: solo sale la que una persona aprueba en la ficha. ENCENDIDO: salen todas solas a su hora.
-- El texto y el nombre de la plantilla (aprobada en Meta) están en academy_config · «aiuda_bienvenida» (variables {nombre} {componentes}).
-- Si la fila ya existía, NO se cambia el encendido.

insert into automatizaciones (clave, nombre, descripcion, activa, config) values
  ('bienvenida_aiuda', 'Bienvenida de AiUDA',
   'Agradece a cada cliente nuevo de AiUDA por el número de AiUDA, con los componentes de su sistema que ya están en desarrollo, a las 7:00 del día siguiente a aceptar la propuesta. Apagado: solo sale la que apruebas en la ficha del cliente.',
   false, '{}'::jsonb)
on conflict (clave) do update set nombre = excluded.nombre, descripcion = excluded.descripcion;

-- Texto de la plantilla (el mismo que se registra en Meta como «aiuda_bienvenida_cliente»). Si ya existe, se respeta.
insert into academy_config (clave, valor) values
  ('aiuda_bienvenida', '{
    "plantilla": "aiuda_bienvenida_cliente",
    "hora": 7,
    "texto": "Hola {nombre}, le escribe AiUDA, soluciones empresariales de alto nivel con inteligencia artificial.\n\nEn nombre de todo nuestro equipo, gracias por elegir nuestro Sistema de Gestión Empresarial Automatizado con IA, una solución sin comparable en el mercado. Su decisión confirma lo que distingue a quienes dirigen con visión: no buscan lo de siempre, buscan lo mejor.\n\nYa estamos desarrollando los componentes de su sistema: {componentes}.\n\nLo construimos con el mismo estándar con el que usted toma sus decisiones. Cuando quiera revisar un detalle o plantear una idea, escríbanos por aquí: estamos a su disposición."
  }'::jsonb)
on conflict (clave) do nothing;

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
