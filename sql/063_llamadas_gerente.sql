-- 063 · Interruptor «Llamadas del gerente» en Panel de Control → Automatizaciones.
-- Nace APAGADO (2026-10-22: la cuenta de voz tiene el pago vencido; Byron pidió desactivarlas hasta nuevo aviso).
-- Ya está insertada por la API; este archivo deja constancia y es seguro volver a pegarlo.
INSERT INTO automatizaciones (clave, nombre, descripcion, activa, config) VALUES
  ('llamadas_gerente', 'Llamadas del gerente a dirección', 'Cuando algo es crítico, el gerente IA te llama por teléfono. Apagado, el mismo aviso te llega por WhatsApp.', FALSE, '{}')
ON CONFLICT (clave) DO NOTHING;
