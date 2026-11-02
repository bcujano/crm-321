# HANDOFF · Cargotectura (landing /cargotectura, calculadora y cotización)

Última sesión: 2026-11-01. Producción: https://crm.321archlab.com/cargotectura (antes /proyectos, redirección permanente) y `/cargotectura/costos`.

## 2026-11-02 · Mezclar tipos y carrusel de proyectos
- Calculadora: lo elegido se conserva al cambiar de tipo (oficina + hotel + casa). `mirando` solo decide qué lista se ve; el uso de cálculo sale de `usoEfectivo(sel, mirando)` (lib/calculadora-proyecto.ts). La renta cuenta solo las suites de renta y su retorno se mide contra la parte de la obra que son esas suites; los extras aplican si sirven a cualquiera de los tipos elegidos. Prueba: `calculadora-mezcla.test.ts`.
- «Proyectos que ya funcionan»: la foto es un carrusel en la misma pantalla (`CarruselProyecto` en page.tsx) con texto sobre la imagen; se quitó el botón «N fotos y videos». El visor a pantalla completa sigue en «Modelos listos» y «Ver uno parecido».

## 2026-11-02 · Pago, garantía y dirección propia
- Pago (Byron): efectivo y transferencia sin recargo; tarjeta de crédito/débito +6 %; desembolsos 50-30-10-10. Datos en `src/data/calculadora-proyecto.json` → `pago`. Los hitos (firma/inicio, avance ×2, entrega) son genéricos: Byron debe confirmarlos.
- Garantía: texto protector y limitado (`garantia`), sin años; el plazo va en el contrato. Aparece en la FAQ y en el PDF de cotización.
- PDF: secciones «Forma de pago» (montos por desembolso + total con tarjeta) y «Garantía».
- Dirección: canonical, sitemap y JSON-LD salen de `proyectosUrl()`. Para usar el dominio propio: variable `PROYECTOS_URL` en Vercel (p. ej. https://dominio/cargotectura) + reescritura/dominio.

## Cómo está hecho
- **Precio de 321:** m² de la construcción tradicional del mismo nivel (catastro: Quito D $650 / E $844; Guayaquil ER7 $768 / ER8 $896) menos 25 %.
  Si eso no deja 20 % sobre el costo, se cobra costo + 20 %. Flete $1.200 por contenedor fuera de Quito y valles. Contenedor a $3.000.
  Todo sale de `scripts/presupuesto/cargotectura.py` (`PRODUCTOS`, `precio_321`, `margenes`) → `src/data/cargotectura-productos.json`.
  Para cambiar un precio o un módulo: editar el script, correr `python3 scripts/presupuesto/cargotectura.py`, subir los JSON. Márgenes internos: `docs/46-margenes-linea.md` (no se publica).
- **Módulos por uso** (`usos` en cada producto): renta (Airbnb/glamping/hotel), casa, oficina, local. Hasta 4 suites = Airbnb, 5–7 glamping, desde 8 hotel (`suites_por_uso` en `calculadora-proyecto.json`).
- **Meta de retorno 5–8 años:** `escenarioRetorno()` en `src/lib/calculadora-proyecto.ts` con los percentiles de AirROI por ciudad (`src/data/mercado-percentiles.json`). Sube primero la ocupación (tope: el 25 % que más se llena) y luego el precio por noche (tope: el 10 % más caro). Si la ciudad no llega a 8 años, la página lo dice.
- **Extras:** costo sin IVA × indirectos 12 % × utilidad 30 %; los marcados `precio_cliente` (chimenea $500) van tal cual.
- **Honorarios de administración:** 30 % de la ganancia (`gestion_321.pct`).
- **Cotización en PDF:** `src/lib/cotizacion-cargotectura-pdf.ts` (la del CRM sigue siendo `cotizacion-pdf.ts`). La calculadora deja el cálculo y `Embudo.tsx` ofrece la descarga después del formulario.

## Planos de los módulos
Cada tarjeta del paso 4 muestra su plano (toca para ampliar). Geometría en metros, a escala real del contenedor (40' HC interior 12,03 × 2,35 m; 20' 5,90 × 2,35 m), en `src/data/planos-modulos.ts`; se dibuja con `components/proyectos/PlanoModulo.tsx`. Áreas y cotas salen de la geometría (no hay números escritos a mano).
Criterio: módulos de varias unidades de 60 m² van apilados en dos plantas (escalera exterior); suites, casas y oficinas de una sola unidad de 60 m² van con 2 contenedores unidos lado a lado; casas de 90 y 120 m² van en dos plantas.
Son planos de distribución de referencia: el dimensionamiento estructural y de la escalera es del estructural de cada obra.

## Confianza y legal
- Preguntas frecuentes (`components/proyectos/Preguntas.tsx`, con datos estructurados FAQPage): permisos, tiempos (calculados de `calculadora-proyecto.json`), por qué es más barato, qué incluye el precio, humedad/óxido/calor por región, administración (honorarios %), qué tan segura es la rentabilidad, pago y garantía. **Garantía y formas de pago no se prometen: «quedan por escrito en la cotización y el contrato»; Byron debe confirmar o sustituir ese texto.**
- Pie con enlaces a `/privacidad` y `/terminos`; el formulario enlaza la política en la casilla de consentimiento.
- Aviso «Proyección con datos del mercado, no una garantía» junto a los números de renta del bento y en la cotización.

## Rendimiento (medido 02/11/2026, celular con 4G lento y CPU 4× más lenta)
Antes: contenido visible a los 2,9 s, 1,27 MB en 32 recursos. El video de «321» (353 KB) y la foto final (216 KB) ya no se piden al inicio (video al acercarse, foto a los 3,5 s). Script de medición en el historial de la sesión; volver a medir tras cambios grandes.

## Embudo y medición
- `components/proyectos/Embudo.tsx`: cualquier enlace a wa.me pide nombre y WhatsApp una vez → `POST /api/publico/cargotectura` → lead en el CRM (service_type cargotectura, fuente por UTM, Notas «Campo: valor», Actividad con lo que armó). Pixel de Meta + API de Conversiones con el mismo event_id.
- Medición por visita en `pagina_sesiones` con `pagina_slug='cargotectura'`: Marketing → Mi página → Resultados → «Cargotectura».
- Eventos medidos: secciones, scroll, clics, `clic_registro`, `registro`, `clic_whatsapp`, `descarga_cotizacion`.
- Contacto único: WhatsApp de 321 (`whatsappRedes()`, +593 96 397 0078). No se publica que sea un agente de IA.

## Créditos de fotos
Se muestran solo dentro del visor de cada proyecto: «Fuente: Airbnb / Instagram. Derechos reservados.» Campos `credito` y `credito_url` en `src/data/galeria-proyectos.json`.
Con crédito: Hawkay Glamping, Stellar Suite, La Aldea y Gas Plaza. Sin crédito: Cabina Ayangue, hamburguesería, oficina de gasolinera y los modelos listos.

## Enlaces para anuncios (cada contacto llega al CRM con su campaña)
- Meta: `https://crm.321archlab.com/cargotectura?utm_source=facebook&utm_medium=paid&utm_campaign=<campaña>&utm_content=<anuncio>`
- Instagram: `…?utm_source=instagram&utm_medium=paid&utm_campaign=<campaña>&utm_content=<anuncio>`
- Orgánico: `…?utm_source=instagram&utm_medium=organico&utm_campaign=bio`
- Google (cuando haya): `…?utm_source=google&utm_medium=cpc&utm_campaign=<campaña>`

## Pendientes (dependen de Byron)
- Enviar `https://crm.321archlab.com/sitemap.xml` en Google Search Console.
- Borrar del CRM el contacto de prueba «Prueba Claude Embudo» (0990000001).
- Costos reales que sustituyen supuestos: porcentaje de indirectos de 321 (hoy 12 %), cotización de contenedores y flete desde el puerto.
- Ciudades sin llegar a la meta de 8 años en la configuración de inicio: Otavalo y Tena.
- Vercel (plan gratis) limita las publicaciones por día: si dice «rate limited», se libera a las 24 h.
