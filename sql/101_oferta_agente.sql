-- 101 · oferta agente
-- Qué hace y por qué: interruptor «Agente: oferta vigente» del Panel de Control (Black Friday de cargotectura, 2026-11-03).
-- Queda APAGADO: con él apagado el agente de WhatsApp no menciona ninguna oferta. Byron lo enciende desde el Panel de Control.
-- Los datos de la oferta (valor de la reserva, fecha de fin, cupos) no viven aquí: se leen en vivo de la reserva del Catálogo 321.

insert into automatizaciones (clave, nombre, descripcion, activa, config) values
  ('oferta_agente', 'Agente: oferta vigente', 'El agente de WhatsApp menciona la oferta vigente de cargotectura (hoy Black Friday) una vez a cada lead de cargotectura, responde al instante a quien escribe «BLACK» y avisa a Byron cuando alguien pide reservar o llega un lead caliente. Los datos salen en vivo de la reserva; si falta un dato, no se menciona.', false, '{}')
on conflict (clave) do nothing;

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
