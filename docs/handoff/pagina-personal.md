# HANDOFF · Página personal (crm.321archlab.com/byroncujano)

> Lo vigente de esta área, lo más nuevo arriba. Una sesión que trabaja aquí escribe aquí (sección nueva arriba, con fecha y
> «LEER si…»). El detalle completo, sección por sección, está en [`../35-pagina-byron-cujano.md`](../35-pagina-byron-cujano.md) (§26–§46).

## 2026-12-29 — Portada de byroncujano.company: link tree crema (diseño de referencia de Byron; el recorrido oscuro se descartó) (LEER si tocas el dominio, `/hub` o `/byron`)

- **Qué es:** `/hub` (`src/app/hub/page.tsx`, `src/components/hub/Hub.tsx`, datos en `src/lib/hub/lineas.ts`). Scroll journey con Lenis + GSAP:
  una pantalla por línea, el nombre de la línea ES el enlace (luz que lo recorre y trazo, sin flechas). Polvo y luz que responde al toque en
  `<canvas>` 2D (con «reducir movimiento» solo se calma). Sin JavaScript se ve como pantallas apiladas con los enlaces funcionando.
- **Orden (Byron: «la combinación de todo: IA + inmo, con orden y sin repetir»):** portada → Inmobiliario (321 Soluciones, Cargotectura,
  321 Negocios Inmobiliario) → Inteligencia artificial (AiUDA, iAcademy) → Conmigo (Mentoría y consultoría, @soybyroncujano).
  Estudio IA (libros y reels) se funde en iAcademy y AiUDA para no repetir. TIEME y SIP Medical: no entran (falta autorización expresa).
- **Rutas:** `next.config.ts`: en `byroncujano.company` «/» → `/hub`; `/byron` (y `/byron/<sub>`) → página personal en cualquier dominio;
  `www.` redirige al dominio sin www. `/hub` también abre en crm.321archlab.com para vista previa (noindex).
- **SEO:** noindex y robots `Disallow: /` hasta poner `HUB_INDEXAR=1` en Vercel (el «dale» de Byron). Sitemap y robots por host
  (`sitemap.ts`, `robots.ts`). Dominio configurable con `NEXT_PUBLIC_HUB_DOMINIO`. JSON-LD `Person` + `WebSite` + `ItemList`, hreflang es/en.
- **Falta:** Byron confirma líneas y destinos; agregar `byroncujano.company` al proyecto de Vercel (Settings → Domains); canonical de `/byron`
  en el dominio nuevo (hoy la página personal declara `/byroncujano`); leer las líneas desde el panel (hoy son datos base en `lineas.ts`,
  como `lib/pagina/base.ts`); destinos `#sistema` y `#consultoria` de `/byron` (el segundo aún no existe como ancla).

## 2026-11-12 — Paso 4 de las demos: prueba con dos empresas (LEER si tocas multiempresa)

- **`scripts/prueba-dos-empresas.mts`:** crea tres empresas de prueba (A, B y una demo) en la base REAL, prueba con `clienteDe` (el mismo
  cliente de las rutas) que ninguna ve ni toca lo de la otra (leads, reglas del agente, insert falsificado, update y delete cruzados),
  que la demo rechaza teléfonos y correos reales y marca sus leads como prueba y no contactar (SQL 094 y 095), y que el envío a un 999…
  se detiene; borra todo al terminar. Con `--informe` escribe `docs/informes/aislamiento-empresas-<fecha>.md`. Lo corre Byron en su PC
  (necesita las variables de `.env.local`). Aprobado = criterio «prueba con dos empresas» del Nivel 3 (docs/27).
- **Siguiente:** correrla y, si falla algo, corregir; luego crear la demo desde la página (`demosAbiertas` sigue en false).

## 2026-11-12 — Texto «Maestro» y ritmo del celular (LEER si tocas la trayectoria o el scroll del celular)

- «Máster en Construcción Civil» pasa a **«Maestro en Construcción Civil»** (hito de la trayectoria y credencial de «Construcción y
  desarrollo»), en el código y en lo guardado (SQL 110). El inglés se dejó como estaba.
- **Celular, versión nueva (`nueva`):** el scroll pasaba muy rápido. Ahora suaviza (`scrub` 0,7), la escena 3D sigue el avance con
  inercia (`seguirAvance`), los fundidos son más largos (F 1,5; H 0,05; Q 0,2) y las secciones fijas son más altas (viaje 650vh, Lo que
  hago 85vh por panel, trayectoria 130vh + 42vh por hito, método 1150vh). Escritorio y la versión anterior no cambian.

## 2026-11-01 — Demos del Sistema Operativo 321: paso 1, candado de envíos (LEER si tocas envíos de WhatsApp o empresas)

- **SQL 094** (`empresas.es_demo`, `demo_vence`, disparador en `leads`): en una empresa demo la base solo acepta teléfonos que
  empiezan con 999 y correos `@demo.invalid`. Ningún envío (del CRM, de n8n o de Retell) puede llegar a una persona real desde una demo.
- **`src/lib/demo.ts`** (`esTelefonoDemo`, `telefonoDemo`, `correoDemo`, `ENVIO_DEMO`) y candado en `enviarNativo`, `enviarWhatsApp` y
  `enviarPlantilla`: a un 999… no se envía ni se gasta nada.
- **SQL 095:** el mismo disparador marca todo lead de una empresa demo como `es_prueba` y `no_contactar` (al crear y en cada cambio).
  Las automatizaciones ya respetan esas marcas (cadencia, renovación, seguimientos de `/api/webhook`, vigilancia, vigía, estados de
  Chatwoot, métricas), así que ninguna trabaja ni gasta IA con datos de demo sin tocar sus archivos.
- **Paso 3 hecho (2026-11-01):** las 15 rutas pendientes quedaron aisladas; `scripts/revisar-clientes.mjs` en 0 y la lista no puede
  crecer. Rutas con sesión → `clienteDe(auth)`; rutas de sistema (cron, n8n, superadmin) → `autorizadoSistema` (`lib/auth-sistema.ts`,
  y saltan los leads de prueba/demo); rutas que sirven a los dos (Academy de 321, calculadora pública, n8n + panel) →
  `clienteDeOServicio(auth)` (`lib/cliente-empresa.ts`).
- **Siguiente:** prueba con dos empresas reales de prueba (informe firmado, Nivel 3 de docs/27); crear la demo desde la página
  (`demosAbiertas` sigue en false).

## 2026-11-01 — Estado (LEER si vas a tocar la página personal o el link tree)

- **En producción** la versión nueva del recorrido (`/byroncujano`); la anterior queda en `?anterior=1` (sin indexar).
  `?borrador=1` y `/byroncujano/borrador` siguen abriendo la nueva. Código: `src/components/pagina/cine/Cinematico.tsx`
  (`ORDEN_NUEVO`, `nueva = k.borrador`, que ahora es siempre `true` salvo `?anterior=1`).
- **Fotos:** todas con Byron y cada una acorde a su lugar, sin repetir. Datos en `contenido.borrador` (`fotos`, `galeria` = un hito
  de la trayectoria cada una con `posicion`, `hago` = un panel cada una, `retratos` = principal + tres detrás + el del final, `logos`).
  Archivos en `public/pagina/byroncujano/`; originales en Drive «Landing Byron Cujano / 07 En la página».
- **Copy y SEO:** titular «Desarrollo inmobiliario con inteligencia artificial propia. Vendo antes de construir.»; reglas del método
  (`Textos.principios`) en Mi método y en dos cintas; metadatos, JSON-LD (`Person` + `ProfilePage`), `app/sitemap.ts`, `app/robots.ts`.
- **Precios de promoción:** `catalogo_aiuda.precio_promo` (ebooks 2,99 / 5,99 / 8,99, reels 9,99): tacha el normal y es lo que se cobra.
- **Link tree** (`/byroncujano/links`): Byron lo quiso **plano, blanco y negro, como al inicio** (§46). No volver a ponerle efectos
  sin que lo pida. Solo se quedaron las correcciones de letras cortadas en el iPhone.
- **SQL aplicadas por Byron:** 084–091.
- **Pendientes de Byron:** registrar el dominio en Google Search Console y enviar `sitemap.xml`; una foto suya para el hito
  «Corredor» (entregando llaves o mostrando una propiedad); datos de las propiedades vendidas (tipo, sector, venta/arriendo, año) si
  quiere la franja «Vendidas por mí»; lugar y año de Le Paysage (Mi página → Textos → Salón de obras).
