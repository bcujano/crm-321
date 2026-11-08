# Black Friday de cargotectura · el creativo es la segmentación

Pedido de Byron (vía COMERCIAL 321, 2026-11-03): «segmentar desde el creativo».

## Lo que dicen las fuentes

**Fuente primaria (Meta):**
- [Engineering at Meta, 2024-12-02: *Meta Andromeda: Supercharging Advantage+ automation with the next-gen personalized ads retrieval engine*](https://engineering.fb.com/2024/12/02/production-engineering/meta-andromeda-advantage-automation-next-gen-personalized-ads-retrieval-engine/).
  Andromeda es la primera etapa del sistema de anuncios: la **recuperación**. De todos los anuncios activos a los que una persona puede
  ser expuesta, elige unos pocos candidatos para el ranking y la subasta. Esa etapa procesa unas mil veces más anuncios que las
  siguientes. Se hizo para la automatización de Advantage+, que trabaja con públicos amplios y muchos creativos.
- [Engineering at Meta, 2026-10-28: la nueva generación de Andromeda](https://engineering.fb.com/2026/10/28/ml-applications/meta-andromeda-next-gen-ads-retrieval-gpu-co-design/).
  Según Meta, recupera más de mil millones de anuncios por segundo y busca con calidad de ranking desde la primera etapa.
- [Meta for Business: innovación de IA en el ranking de anuncios](https://www.facebook.com/business/news/ai-innovation-in-metas-ads-ranking-driving-advertiser-performance).
  Meta reporta que Andromeda subió un 8 % la calidad de los anuncios.

**Fuentes de terceros (agencias y analistas; tomarlas como práctica, no como regla de Meta):**
- [Jon Loomer, *Meta Andromeda*](https://www.jonloomer.com/meta-andromeda/) y su episodio [*Creative diversification is the new targeting*](https://pubcast.jonloomer.com/creative-diversification-is-the-new-targeting/):
  con público amplio, lo que hace que el sistema muestre un anuncio a una persona es el propio anuncio. Un cambio de fondo o de texto
  sobre la misma idea no cuenta como otro creativo.
- [B&T / AdNews: «Creative is the new targeting», consejos de Meta](https://www.bandt.com.au/creative-is-the-new-targeting-5-tips-from-meta-to-maximise-ad-performance/):
  Meta recomienda diversificar formatos y conceptos para llegar a públicos nuevos y evitar el desgaste.
- [Billo: «Creative is the new targeting», pero solo con estructura](https://billo.app/blog/creative-is-the-new-targeting/):
  cada creativo debe llevar una sola señal coherente (una persona, un tema).
- Varios artículos (por ejemplo, [Chatterbuzz](https://www.chatterbuzzmedia.com/blog/meta-andromeda-creative-targeting/)) dicen que los
  anuncios casi iguales se agrupan y compiten como uno solo. Meta no publica el umbral, así que aquí no se usa ningún número.

## Qué cambia en la campaña

1. **Un segmento por creativo, sin mezclar.** Cada pieza y cada anuncio le hablan a una sola persona. Lo dicen la imagen, el precio
   (región y tamaño de ese segmento, del catálogo) y la palabra:

   | Segmento | Palabra | Imagen | Precio que filtra |
   |---|---|---|---|
   | Inversionista de Airbnb en la Costa | AIRBNB | playa, Ayangue y Olón | Suite o casa de 60 m², Costa, + flete; renta de AirROI por playa |
   | Dueño de un terreno en la Sierra | TERRENO | páramo, Cabina Ayangue | Casa de 60, 90 o 120 m², Quito y valles; comparable de lujo $1.100/m² |
   | Migrante que quiere su casa en Ecuador | ECUADOR | interior cálido, Byron por videollamada | Casa de 90 m², Sierra o Costa; reserva con enlace de pago |
   | Glamping en la Amazonía | GLAMPING | cabañas entre árboles, glamping apilado | 4 suites de 15 m² o suite de 30 m², Amazonía, + flete |
   | Oficina o local | OFICINA | oficina de la gasolinera, Gas Plaza, restaurante (Riobamba) | Oficina 30/60, 2 locales de 30, Quito y valles |
   | Quien quiere hablar con quien decide | CEO | Byron Cujano | sin precio: 20 minutos gratis con el CEO |

2. **Diversidad real, no variantes.** El orgánico rota segmentos día a día (4 por segmento, 3 del CEO y 3 de cierre general).
   Los anuncios son 6 conceptos distintos (5 segmentos más el reel general) en **un solo conjunto con público amplio** (Ecuador,
   25–65, Advantage+), a $5 al día: Meta le muestra a cada persona el creativo que más le corresponde.
3. **La palabra marca el segmento.** El botón de WhatsApp manda la palabra del anuncio y el comentario lleva la de la pieza.
   El agente sabe de qué segmento viene cada persona y la registra así (`src/data/black-friday-palabras.json`). Se puede medir qué
   segmento trae leads.
4. **Con $5 al día no hay presupuesto para separar conjuntos por segmento:** se dividiría la poca señal. Si un segmento destaca, se le
   suben creativos nuevos en el mismo conjunto, no un público aparte.
