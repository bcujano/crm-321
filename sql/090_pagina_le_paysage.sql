-- 090 · Página personal: Le Paysage en el salón de obras, como proyecto terminado y entregado (doc 35 §41). Pegar en el SQL Editor.
-- Byron, 2026-10-30: «usa fotos de Le Paysage para mostrar proyecto terminado y entregado; ya no agregues nada, solo optimicemos
-- tema fotos». Va primero, con su foto a color; las otras obras se quedan como estaban. Editable en Mi página → Textos → Salón de obras.
update public.pagina_personal set contenido = jsonb_set(contenido, '{es,obras}', $json$[
  { "titulo": "Le Paysage", "texto": "Proyecto terminado y entregado.", "foto": "https://crm.321archlab.com/pagina/byroncujano/paysage-acceso.webp" },
  { "titulo": "Residencial Tumbaco", "lugar": "Valle de Tumbaco", "texto": "22 casas en conjunto privado, en propiedad horizontal." },
  { "titulo": "Viviendas modulares", "lugar": "Los Ilinizas", "texto": "Contenedores habitables reforzados con perfiles UPN y tubo estructural, sobre dados en pendiente." },
  { "titulo": "Talleres presenciales de IA", "lugar": "Quito", "texto": "Empresarios y equipos aprenden a trabajar con inteligencia artificial." }
]$json$::jsonb) where slug = 'byroncujano' and contenido ? 'es';
update public.pagina_personal set contenido = jsonb_set(contenido, '{en,obras}', $json$[
  { "titulo": "Le Paysage", "texto": "Finished and delivered.", "foto": "https://crm.321archlab.com/pagina/byroncujano/paysage-acceso.webp" },
  { "titulo": "Tumbaco Residential", "lugar": "Tumbaco Valley", "texto": "22 houses in a private gated community." },
  { "titulo": "Modular homes", "lugar": "Los Ilinizas", "texto": "Livable containers reinforced with UPN channels and structural tube, on footings over the slope." },
  { "titulo": "In-person AI workshops", "lugar": "Quito", "texto": "Business owners and teams learn to work with artificial intelligence." }
]$json$::jsonb) where slug = 'byroncujano' and contenido ? 'en';
