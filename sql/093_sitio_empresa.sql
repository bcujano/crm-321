-- 093 · Sitio web de la empresa (doc 40, fase 0): la tabla que guarda todo lo editable del sitio y de sus landings de negocio.
-- Byron, 2026-10-30: «debo tener panel de control para estas páginas y landings y todo lo que hemos hecho, desde el CRM».
-- Una fila por empresa. `borrador` es lo que se edita en el CRM (Sitio web); `contenido` es lo publicado, y solo cambia con «Publicar».
-- La semilla trae lo que hoy está en la maqueta (docs/maquetas/paysage.html y flipping.html), en borrador y sin publicar.
-- Se pega en el SQL Editor; se puede repetir (no pisa lo que ya se haya editado).

create table if not exists public.sitio_empresa (
  id uuid primary key default gen_random_uuid(),
  publicado boolean not null default false,
  contenido jsonb not null default '{}'::jsonb,
  borrador jsonb not null default '{}'::jsonb,
  publicado_at timestamptz,
  updated_by uuid,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

select public.asegurar_empresa_id();
select public.cerrar_rls();

-- una sola fila por empresa
create unique index if not exists sitio_empresa_una_por_empresa on public.sitio_empresa (empresa_id);

insert into public.sitio_empresa (empresa_id, borrador)
values ('00000000-0000-0000-0000-000000000321', $json${
 "marca": {
  "nombre": "321 Soluciones Inmobiliarias",
  "dominio": "321archlab.com",
  "ciudad": "Quito · Ecuador",
  "whatsapp": "593963970078",
  "mensaje_whatsapp": "Hola 321, me interesa:",
  "boton": "Hablemos"
 },
 "portada": {
  "gigante": "LE PAYSAGE",
  "presenta": "321 presenta · Edificio Le Paysage · Quito",
  "frase": "El hormigón más fotogénico de Quito.",
  "frase_acento": "Y lo sabe.",
  "escenas": [
   {
    "rotulo": "Le Paysage — despiece",
    "titulo": "Piso",
    "acento": "por piso.",
    "texto": "Planta libre, losas en voladizo y una celosía que tamiza el sol de la tarde."
   },
   {
    "rotulo": "Le Paysage — mueve el cursor",
    "titulo": "Dale",
    "acento": "la vuelta.",
    "texto": "Cuatro fachadas y ninguna se repite. Así lo quisimos."
   },
   {
    "rotulo": "Le Paysage — al caer la tarde",
    "titulo": "Y de noche,",
    "acento": "se enciende.",
    "texto": "Cada ventana cuenta su propia historia."
   }
  ]
 },
 "capitulos": {
  "paysage": {
   "visible": true,
   "rotulo": "Le Paysage",
   "titulo": "Le Paysage"
  },
  "plano": {
   "visible": true,
   "rotulo": "Del plano a la obra",
   "titulo": "Lo que dibujamos",
   "acento": "es lo que entregamos."
  },
  "metodo": {
   "visible": true,
   "rotulo": "Desarrollo inteligente",
   "titulo": "Desarrollo inteligente"
  },
  "negocios": {
   "visible": true,
   "rotulo": "Lo que nadie hace",
   "titulo": "Las constructoras construyen.",
   "acento": "Nosotros hacemos que el negocio exista."
  },
  "proyectos": {
   "visible": true,
   "rotulo": "Proyectos",
   "titulo": "Proyectos"
  },
  "obra": {
   "visible": true,
   "rotulo": "Obra real",
   "titulo": "Obra real.",
   "acento": "Cero fotos de stock."
  },
  "equipo": {
   "visible": true,
   "rotulo": "Equipo",
   "titulo": "Un equipo completo.",
   "acento": "Y con IA en cada paso.",
   "texto": "Pasa por cada rol para verlo en acción."
  },
  "entregables": {
   "visible": true,
   "rotulo": "Entregables",
   "titulo": "Lo que te entregamos,",
   "acento": "listo para usar.",
   "texto": "Productos concretos que salen de nuestro propio sistema. Los pides, los recibes y trabajan para ti."
  },
  "elige": {
   "visible": true,
   "rotulo": "¿Qué quieres hacer?",
   "titulo": "Cuéntanos",
   "acento": "qué tienes en mente.",
   "texto": "Elige y te escribimos por WhatsApp con lo que necesitas saber. Sin formularios."
  },
  "todo": {
   "visible": true,
   "rotulo": "Todo 321",
   "titulo": "Todo lo que hacemos,",
   "acento": "a un clic.",
   "texto": "Proyectos, Cargotectura, cada landing, negocios, entregables y la escuela inmobiliaria. Si es de 321, empieza aquí."
  },
  "final": {
   "visible": true,
   "rotulo": "Hablemos",
   "titulo": "Tu proyecto",
   "acento": "empieza aquí."
  }
 },
 "metodo": {
  "explicacion": "Diseñamos y construimos por encargo. Y cuando el proyecto es nuestro, lo desarrollamos con un método propio: primero vendemos, después construimos.",
  "sello": "Primero vendemos · después construimos",
  "frases": [
   {
    "frase": "Construimos para ti.",
    "estilo": "recta"
   },
   {
    "frase": "Y desarrollamos lo nuestro.",
    "estilo": "cursiva"
   },
   {
    "frase": "Leemos la tierra.",
    "estilo": "hueca"
   },
   {
    "frase": "Dibujamos.",
    "estilo": "cursiva"
   },
   {
    "frase": "Primero vendemos.",
    "estilo": "color"
   },
   {
    "frase": "Después construimos.",
    "estilo": "foto",
    "foto": "https://crm.321archlab.com/proyectos/cabina-chimborazo/10.webp"
   },
   {
    "frase": "Y entregamos la llave.",
    "estilo": "cursiva"
   }
  ]
 },
 "negocios": {
  "items": [
   {
    "slug": "flipping",
    "titulo": "Flipping",
    "acento": "llave en mano",
    "texto": "Tú inviertes. Nosotros encontramos la propiedad, la transformamos y la vendemos. Recibes el resultado, sin mover un dedo.",
    "destino": "landing",
    "landing_publicada": false,
    "landing_titular": "Tú inviertes.",
    "landing_acento": "Nosotros hacemos el resto.",
    "landing_bajada": "Encontramos la propiedad, la transformamos y la vendemos. Tú decides cuánto invertir y recibes el resultado. Sin obra, sin trámites, sin perseguir compradores.",
    "incluye": [
     "Búsqueda y negociación de la propiedad",
     "Avalúo y estudio de mercado antes de comprar",
     "Revisión legal y trámites",
     "Diseño y presupuesto de la transformación",
     "Obra con avance en línea, con fotos",
     "Venta en todos los portales, con corretaje exclusivo",
     "Informe final de cuentas"
    ]
   },
   {
    "slug": "split",
    "titulo": "Split",
    "acento": "que multiplica",
    "texto": "Un inmueble o terreno grande vale más en partes. Diseñamos la división, llevamos los permisos y vendemos cada unidad.",
    "landing_publicada": false
   },
   {
    "slug": "terrenos",
    "titulo": "Terrenos",
    "acento": "en aportación",
    "texto": "Tu terreno entra como aporte al proyecto. Nosotros lo desarrollamos; tú participas de lo que produce.",
    "landing_publicada": false
   },
   {
    "slug": "inversionistas",
    "titulo": "Inversionistas",
    "acento": "y fondos",
    "texto": "Estructuramos cada proyecto para que inviertas con información clara, de la primera cifra a la entrega.",
    "landing_publicada": false
   },
   {
    "slug": "corretaje",
    "titulo": "Corretaje",
    "acento": "exclusivo",
    "texto": "Captamos tu propiedad en venta o renta, en exclusiva, y la publicamos en todos los portales del mercado. Plusvalía incluido. Comisión: 5 %.",
    "landing_publicada": false
   },
   {
    "slug": "consultorias",
    "titulo": "Consultorías",
    "acento": "para tu proyecto",
    "texto": "Factibilidad, mercado, avalúo e inversión para tu proyecto, lo desarrollemos juntos o no.",
    "landing_publicada": false
   },
   {
    "slug": "construccion",
    "titulo": "Construcción",
    "acento": "por encargo",
    "texto": "Diseñamos y construimos tu casa o tu proyecto, con el avance de obra en línea para que lo sigas desde donde estés.",
    "landing_publicada": false
   },
   {
    "slug": "cargotectura",
    "titulo": "Cargotectura",
    "acento": "321",
    "texto": "Arquitectura con contenedores: cabinas, locales y proyectos de renta, diseñados como cualquier obra 321.",
    "destino": "https://crm.321archlab.com/proyectos",
    "landing_publicada": false
   }
  ]
 },
 "entregables": {
  "items": [
   {
    "titulo": "Avalúo con informe",
    "texto": "El valor de tu propiedad con comparables y costo de reposición, en un informe que puedes defender.",
    "visible": true
   },
   {
    "titulo": "Estudio de mercado",
    "texto": "Precios, oferta y zonas, leídos con datos oficiales y del propio mercado.",
    "visible": true
   },
   {
    "titulo": "Factibilidad e inversión",
    "texto": "Costos, ingresos, rentabilidad y escenarios, con todos los supuestos a la vista.",
    "visible": true
   },
   {
    "titulo": "Consulta de tu lote",
    "texto": "Lo que dice el municipio de tu predio y lo que realmente cabe en él.",
    "visible": true
   },
   {
    "titulo": "Landing para tu proyecto",
    "texto": "Una página de venta con tus fotos, tus precios y contacto directo por WhatsApp.",
    "visible": true
   },
   {
    "titulo": "Contenido para redes con IA",
    "texto": "Reels y carruseles de tus propiedades, listos para publicar.",
    "visible": true
   },
   {
    "titulo": "Asistente de WhatsApp con IA",
    "texto": "Atiende a tus clientes a cualquier hora, con tu catálogo real, y te pasa a los que están listos.",
    "visible": true
   },
   {
    "titulo": "Documentos con IA",
    "texto": "Contratos, promesas y actas redactados con tus datos, en Word o PDF.",
    "visible": true
   },
   {
    "titulo": "Control de obra",
    "texto": "Fases, presupuesto y avance con fotos. El propietario lo sigue en línea.",
    "visible": true
   },
   {
    "titulo": "Administración de alquileres",
    "texto": "Calendario, mantenimiento y reportes al propietario, para arriendo y Airbnb.",
    "visible": true
   }
  ]
 },
 "proyectos": {
  "todos": "https://crm.321archlab.com/proyectos",
  "items": [
   {
    "nombre": "Edificio Le Paysage",
    "lugar": "Quito",
    "foto": "https://crm.321archlab.com/pagina/byroncujano/propiedad-edificio.webp",
    "enlace": "https://crm.321archlab.com/proyectos"
   },
   {
    "nombre": "Cabina Chimborazo",
    "lugar": "Chimborazo",
    "foto": "https://crm.321archlab.com/proyectos/cabina-chimborazo/09.webp",
    "enlace": "https://crm.321archlab.com/proyectos"
   },
   {
    "nombre": "Glamping Yambo",
    "lugar": "Tungurahua",
    "foto": "https://crm.321archlab.com/proyectos/glamping-yambo/01.webp",
    "enlace": "https://crm.321archlab.com/proyectos"
   },
   {
    "nombre": "Cabaña 30 m²",
    "lugar": "Cargotectura",
    "foto": "https://crm.321archlab.com/proyectos/cabana-30m2/06.webp",
    "enlace": "https://crm.321archlab.com/proyectos"
   },
   {
    "nombre": "Casa de campo 120 m²",
    "lugar": "Diseño",
    "foto": "https://crm.321archlab.com/proyectos/casa-de-campo-120m2/05.webp",
    "enlace": "https://crm.321archlab.com/proyectos"
   },
   {
    "nombre": "Cabina Ayangue",
    "lugar": "Santa Elena",
    "foto": "https://crm.321archlab.com/proyectos/cabina-ayangue/09.webp",
    "enlace": "https://crm.321archlab.com/proyectos"
   },
   {
    "nombre": "La Aldea · Olón",
    "lugar": "Santa Elena",
    "foto": "https://crm.321archlab.com/proyectos/la-aldea-olon/10.webp",
    "enlace": "https://crm.321archlab.com/proyectos"
   },
   {
    "nombre": "Gas Plaza Riobamba",
    "lugar": "Riobamba",
    "foto": "https://crm.321archlab.com/proyectos/gas-plaza-riobamba/02.webp",
    "enlace": "https://crm.321archlab.com/proyectos"
   },
   {
    "nombre": "Hamburguesería Riobamba",
    "lugar": "Riobamba",
    "foto": "https://crm.321archlab.com/proyectos/hamburguseria-riobamba/01.webp",
    "enlace": "https://crm.321archlab.com/proyectos"
   }
  ]
 },
 "equipo": {
  "roles": [
   {
    "grupo": "Cuerpo técnico",
    "nombre": "Arquitectura y diseño"
   },
   {
    "grupo": "Cuerpo técnico",
    "nombre": "Ingeniería"
   },
   {
    "grupo": "Cuerpo técnico",
    "nombre": "Presupuestos"
   },
   {
    "grupo": "Cuerpo técnico",
    "nombre": "Dirección de obra"
   },
   {
    "grupo": "Cuerpo operativo",
    "nombre": "Captación de terrenos y propiedades"
   },
   {
    "grupo": "Cuerpo operativo",
    "nombre": "Corretaje y ventas"
   },
   {
    "grupo": "Cuerpo operativo",
    "nombre": "Relación con inversionistas"
   },
   {
    "grupo": "Cuerpo operativo",
    "nombre": "Administración de propiedades"
   },
   {
    "grupo": "IA en todo el proceso",
    "nombre": "Avalúos y mercado con datos reales"
   },
   {
    "grupo": "IA en todo el proceso",
    "nombre": "Atención por WhatsApp a cualquier hora"
   },
   {
    "grupo": "IA en todo el proceso",
    "nombre": "Seguimiento de cada cliente y cada obra"
   },
   {
    "grupo": "IA en todo el proceso",
    "nombre": "Gerentes de IA que avisan lo importante"
   }
  ]
 },
 "elige": {
  "opciones": [
   {
    "titulo": "Invertir en un proyecto",
    "etiqueta": "Inversionistas",
    "foto": "https://crm.321archlab.com/pagina/byroncujano/propiedad-torres.webp"
   },
   {
    "titulo": "Tengo un terreno",
    "etiqueta": "Aportación o venta",
    "foto": "https://crm.321archlab.com/proyectos/cabina-chimborazo/03.webp"
   },
   {
    "titulo": "Vender o arrendar mi propiedad",
    "etiqueta": "Corretaje 5 %",
    "foto": "https://crm.321archlab.com/pagina/byroncujano/propiedad-escalera.webp"
   },
   {
    "titulo": "Comprar o arrendar",
    "etiqueta": "Catálogo",
    "foto": "https://crm.321archlab.com/pagina/byroncujano/propiedad-edificio.webp"
   },
   {
    "titulo": "Construir con 321",
    "etiqueta": "Diseño y obra",
    "foto": "https://crm.321archlab.com/pagina/byroncujano/obra-encofrado.webp"
   },
   {
    "titulo": "Una cabina o un contenedor",
    "etiqueta": "Cargotectura",
    "foto": "https://crm.321archlab.com/proyectos/glamping-yambo/01.webp"
   }
  ]
 },
 "todo": {
  "academy_cursos": [
   "fichas-y-descripciones-que-venden",
   "responde-en-minutos-tambien-a-las-2-a-m"
  ],
  "enlaces": [
   {
    "grupo": "Proyectos 321",
    "titulo": "Todos los proyectos",
    "url": "https://crm.321archlab.com/proyectos",
    "nota": "crm.321archlab.com/proyectos"
   },
   {
    "grupo": "Proyectos 321",
    "titulo": "Catálogo disponible",
    "url": "https://crm.321archlab.com/catalogo-publico",
    "nota": "Venta y renta"
   },
   {
    "grupo": "321 Cargotectura",
    "titulo": "Proyectos de Cargotectura",
    "url": "https://crm.321archlab.com/proyectos"
   },
   {
    "grupo": "321 Cargotectura",
    "titulo": "Sitio de Cargotectura",
    "url": "https://cargotectura.321archlab.com",
    "nota": "cargotectura.321archlab.com"
   }
  ]
 },
 "cierre": {
  "titulo": "Tu proyecto",
  "acento": "empieza aquí.",
  "boton": "Escríbenos por WhatsApp",
  "foto": "https://crm.321archlab.com/proyectos/glamping-yambo/01.webp"
 }
}$json$::jsonb)
on conflict (empresa_id) do nothing;

-- comprobación: debe devolver 1 fila con borrador lleno y publicado = false
select empresa_id, publicado, jsonb_array_length(borrador->'negocios'->'items') as negocios from public.sitio_empresa;
