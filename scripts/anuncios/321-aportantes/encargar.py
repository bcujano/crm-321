"""Encarga a las fábricas del CRM las dos piezas de la tanda v2 de aportantes que no son cartel (Byron, 2026-11-12: «usa todo lo que
tengas, la fábrica de reels, carruseles»): el REEL «PROYECTO» (Estudio de reels, estilo «Planta con personitas») y el CARRUSEL «POTENCIAL»
(Fábrica de carruseles, estilo «Infografía de papel»). Cada una es un pedido normal en `publicaciones_programadas`, igual que los que crea
la pantalla (misma marca, cuenta, entregables y reglas: se copian de la última pieza de 321 hecha por la fábrica, no se inventan). El
estudio local de la PC las produce en su turno y quedan «por aprobar» en Marketing → Carruseles y en Animaciones y reels.
NO llevan `publicar_al_terminar`: nada se publica sin el clic de Byron. No duplica: busca `parametros.pieza_anuncio`.
Uso: python scripts/anuncios/321-aportantes/encargar.py [--ver]"""
from __future__ import annotations

import datetime as dt
import json
import sys
from pathlib import Path

import httpx

AQUI = Path(__file__).resolve().parent
ENV = Path(r"C:\dev\crm-321\.env.local")
TABLA = "publicaciones_programadas"
FILTRO = "Desde 600 m² · Quito y valles · Escrituras al día"
COMUN = f"""
PÚBLICO: dueños de un terreno en Quito o los valles (Cumbayá, Tumbaco, Puembo, Los Chillos), casi siempre heredado o guardado hace años, que no saben qué hacer con él.
QUIÉN HABLA: 321, desarrolladora inmobiliaria de Quito. Voz de Byron Cujano: directa, con carácter, sin relleno ni frases de folleto.
LO QUE 321 OFRECE (palabras de Byron, no cambiar ni adornar): el dueño aporta el terreno a un proyecto; 321 pone diseño, permisos, obra y ventas (gestiona todo). El dueño tiene tres salidas: unidades terminadas, un porcentaje de las ventas, o mixto. Siempre dentro de un fideicomiso: el terreno no pasa a nombre de 321, entra a un fideicomiso que administra una fiduciaria.
PROHIBIDO: cualquier cifra de lo que recibe el dueño (ni porcentajes, ni número de departamentos, ni «cada hermano recibe X», ni dólares, ni plazos). No contar unidades. No prometer que el terreno será aceptado. Nunca «ejemplo», «ilustrativo» ni «hipotético». Nada inventado sobre normativa: no escribir pisos, alturas ni coeficientes; se dice que 321 revisa qué permite la normativa en ESE terreno.
FILTRO, visible y legible en la pieza (tal cual): «{FILTRO}».
FORMA: nada de «3 pasos», «3 errores» ni listas numeradas con «la última es la más importante». Nada de títulos de explicador («cómo…», «qué es…»). «321» se dice «tres dos uno».
LLAMADA: escribir la palabra por WhatsApp a 321 (+593 96 397 0078) y contar dónde está el terreno y de qué tamaño es.
"""

REEL = f"""REEL PARA DUEÑOS DE TERRENO (pieza de venta, no explicador). Historia con personajes vistos desde arriba, una sola toma fluida.
GANCHO EN EL FOTOGRAMA 0, gigante: «TRES HERMANOS. UN TERRENO. NADIE SE PONE DE ACUERDO.»
HISTORIA: un terreno heredado visto desde arriba (lote vacío con maleza y cerramiento, entre casas). Tres hermanos sobre el lote. Uno quiere vender ya; otra quiere guardarlo «por si acaso»; el tercero quiere partirlo en tres. Tiran cada uno para su lado: aparecen las líneas punteadas que lo parten en tres franjas flacas donde no cabe nada. ✗ roja. Pausa.
REMATE (frase en pantalla, quieta, grande): «Un terreno no se parte en tres. Un edificio sí.»
GIRO: el mismo lote, entero, se convierte en un proyecto: se dibuja el edificio sobre el terreno y los tres hermanos quedan cada uno con su parte dentro del edificio (tres colores, uno por hermano, SIN contar departamentos ni escribir números). ✓. Se ve la palabra «FIDEICOMISO» como el candado que guarda el terreno mientras se construye.
CIERRE: «Tú pones el terreno. 321 pone diseño, permisos, obra y ventas. Siempre con fideicomiso.» + el filtro + «Escribe PROYECTO por WhatsApp».
PALABRA CLAVE OBLIGATORIA: PROYECTO.
DURACIÓN: 20 a 30 s. Texto de pantalla en mayúsculas gruesas, legible en un celular chico. Sin voz: música y efectos.
{COMUN}"""

CARRUSEL = f"""CARRUSEL PARA DUEÑOS DE TERRENO (pieza de venta: tiene que frenar el dedo y filtrar; no es una clase).
PORTADA (título gigante, que ocupe media lámina): «ANTES DE VENDERLO BARATO, MIRA LO QUE CABE AHÍ»
LÁMINA 2 YA ENTREGA (no repite la portada): el terreno vacío visto como lo ve quien lo compra barato (maleza, cerramiento, «se vende») contra lo que ve un desarrollador en el mismo lote (el proyecto que cabe). La misma parcela, dos miradas.
ADENTRO, un solo dibujo del MISMO terreno que cambia lámina a lámina:
· Lo que vale un terreno depende de lo que se puede construir en él: usos, alturas y edificabilidad según la normativa. 321 lo revisa sin costo con la ubicación o la clave catastral (Quito y valles). No escribir cifras de normativa.
· «Te ofrecieron menos de lo que vale. No firmes todavía.»
· Las tres salidas del dueño al aportarlo a un proyecto de 321: unidades terminadas · un porcentaje de las ventas · mixto. Cuál y cuánto se define con el avalúo y con el precio que el dueño espera.
· La objeción que todos tienen: «¿Y si aporto mi terreno y no me pagan?» → por eso el terreno no pasa a nombre de 321: entra a un fideicomiso que administra una fiduciaria.
· El filtro, grande, como requisito: «{FILTRO}». «Si mide menos, este carrusel no es para ti.» Un terreno con construcción también se analiza.
ÚLTIMA LÁMINA: «Escribe POTENCIAL por WhatsApp y manda la ubicación.»
PALABRA CLAVE OBLIGATORIA: POTENCIAL.
LÁMINAS: 6 a 8. Titulares cortos y gruesos; cada lámina una sola idea.
{COMUN}"""

# Tanda de reels 2 (Byron, 2026-11-12: «me faltan reels»). El primer reel dejó el filtro chico y solo al final: aquí va grande y dos veces.
FILTRO_REEL = f"""FILTRO EN PANTALLA, OBLIGATORIO Y GRANDE: la franja «{FILTRO}» aparece DOS veces, a todo el ancho, en letra gruesa que se lea en un celular chico: una antes del segundo 6 (apenas termina el gancho) y otra en el cierre, quieta al menos 2 segundos. No va en letra chica ni solo al final.
ES UN ANUNCIO, no un explicador: gancho gigante en el fotograma 0, una sola idea, 20 a 35 s."""

REEL_SOCIO = f"""REEL PARA DUEÑOS DE TERRENO. Diálogo de dos: el dueño del terreno (el que duda, con sus palabras reales) y Byron Cujano, de 321.
GANCHO EN EL FOTOGRAMA 0, gigante: «NO COMPRO TU TERRENO. TE HAGO SOCIO.»
DIÁLOGO (corto, con carácter; el dueño habla como habla la gente):
— Dueño: «Tengo un terreno en Tumbaco. ¿Cuánto me das?»
— Byron: «Nada. No te lo compro.»
— Dueño: «¿Entonces para qué me llamas?»
— Byron: «Porque quien te lo compra hace el proyecto y se queda con todo lo que ese terreno deja. Yo te propongo otra cosa: entras como socio.»
— Dueño: «¿Y yo qué pongo?»
— Byron: «El terreno. Yo pongo diseño, permisos, obra y ventas.»
— Dueño: «¿Y mi terreno queda a tu nombre?»
— Byron: «No. Entra a un fideicomiso que administra una fiduciaria.»
EN LA PIZARRA se dibuja: a la izquierda «VENDER» (el dueño sale del dibujo y el proyecto se queda del otro lado); a la derecha «SOCIO» (el dueño queda dentro del proyecto). Sin números.
CIERRE: «Tú pones el terreno. 321 pone todo lo demás.» + filtro + «Escribe SOCIO por WhatsApp».
PALABRA CLAVE OBLIGATORIA: SOCIO.
{FILTRO_REEL}
{COMUN}"""

REEL_PARADO = f"""REEL PARA DUEÑOS DE TERRENO. Sketch mudo visto desde arriba, una sola toma: el MISMO terreno vacío mientras pasan los años.
GANCHO EN EL FOTOGRAMA 0, gigante: «¿CUÁNTOS AÑOS PAGANDO PREDIAL POR UN TERRENO VACÍO?»
HISTORIA: un lote vacío con cerramiento, entre casas. El dueño llega, mira, paga (un papel que dice «PREDIAL» y un sello «PAGADO») y se va. La maleza crece. Vuelve: otro «PREDIAL», otro «PAGADO». A los lados los vecinos construyen, la calle se llena, y el lote sigue igual: maleza, un rótulo torcido, basura que alguien botó. Cada vuelta el dueño está un poco más cansado. NO escribir años, montos ni fechas: el paso del tiempo se ve en lo que cambia alrededor, no en un contador.
REMATE (frase en pantalla, quieta, grande): «Un terreno vacío no te da nada. Te cobra.»
GIRO: el mismo lote, sin venderlo, entra a un proyecto: se dibuja el edificio encima y el dueño queda adentro, como socio. ✓.
CIERRE: «No lo vendas. Apórtalo a un proyecto. 321 pone diseño, permisos, obra y ventas. Siempre con fideicomiso.» + filtro + «Escribe PARADO por WhatsApp».
PALABRA CLAVE OBLIGATORIA: PARADO.
Texto de pantalla en mayúsculas gruesas. Sin voz: música y efectos.
{FILTRO_REEL}
{COMUN}"""

REEL_OBRA = f"""REEL PARA DUEÑOS DE TERRENO, en la voz del maestro de obra: directo, de obra, con cariño y sin vueltas.
GANCHO EN EL FOTOGRAMA 0, gigante: «ESE TERRENO LLEVA AÑOS ESPERANDO LA MÁQUINA.»
LO QUE DICE (con sus palabras, corto): pasa todos los días frente a un terreno vacío. El dueño le dice que «algún día» va a construir. Para construir hacen falta planos, permisos, plata para la obra y alguien que venda lo construido; el dueño tiene solo una de esas cosas: el terreno. Y con eso alcanza para entrar.
REMATE: «Usted ponga el terreno. La obra la ponemos nosotros.»
SE ACLARA, en una línea: 321 pone diseño, permisos, obra y ventas; el terreno no pasa a nombre de 321, entra a un fideicomiso que administra una fiduciaria.
CIERRE: filtro + «Escribe OBRA por WhatsApp».
PALABRA CLAVE OBLIGATORIA: OBRA.
No es una clase de construcción ni de mantenimiento: no explica técnica. Habla del terreno parado y de cómo entra a un proyecto.
{FILTRO_REEL}
{COMUN}"""

REEL_APORTE = f"""REEL PARA DUEÑOS DE TERRENO. Diálogo de dos: la dueña del terreno, desconfiada (dice el miedo con las palabras de la gente), y quien le responde con la pizarra.
GANCHO EN EL FOTOGRAMA 0, gigante: «¿Y SI APORTO MI TERRENO Y NO ME PAGAN?»
DIÁLOGO:
— Dueña: «A mi vecino le dijeron lo mismo: "ponga el terreno y después le damos su parte". Nunca vio nada.»
— Respuesta: «Porque puso el terreno a nombre del constructor. Ese es el error.»
— Dueña: «¿Y con ustedes a nombre de quién queda?»
— Respuesta: «De nadie de nosotros. Entra a un fideicomiso que administra una fiduciaria.»
— Dueña: «¿Y eso qué cambia?»
— Respuesta: «Que el terreno no es de 321 y que lo que te toca queda escrito antes de mover una piedra: unidades terminadas, un porcentaje de las ventas, o las dos cosas.»
EN LA PIZARRA: el terreno pasa a una caja con candado que dice «FIDEICOMISO», en medio del dueño y de 321; ninguno de los dos la abre solo. Sin números. No explicar más derecho que eso ni prometer resultados.
CIERRE: «Tu terreno no pasa a nombre de 321.» + filtro + «Escribe APORTE por WhatsApp».
PALABRA CLAVE OBLIGATORIA: APORTE.
{FILTRO_REEL}
{COMUN}"""

# OBRA corregido (2026-11-16): el primero se publicó el 16-nov con el nombre viejo de la marca y una conversación inventada en el chat del cierre.
# Va en una pieza nueva para no perder la ficha de la publicación (con la que se mide).
REEL_OBRA_B = REEL_OBRA + """
NOMBRE DE LA EMPRESA: «321 Soluciones Inmobiliarias» (nunca «321 Negocios Inmobiliario»). Si en el cierre se dibuja un chat de WhatsApp, el encabezado dice «321 Soluciones Inmobiliarias» o «321 · WhatsApp».
CHAT DEL CIERRE: solo el mensaje «OBRA» que escribe el dueño. PROHIBIDO inventar una conversación: nada de «Está en Puembo, tiene 900 m²», ninguna medida, ninguna respuesta de 321 tipo «Recibido. Revisamos su terreno.»."""

PEDIDOS = [
    {"pieza": "anuncios-321-aportantes-v2/ap2-proyecto", "codigo": "AP2-03", "modelo": "hyperframes", "tipo": "reel", "estilo": "planta-con-personitas", "tema": REEL,
     "estrategia": {"objetivo": "captar", "angulo": "dolor", "llamada": "whatsapp",
                    "publico": "dueños de un terreno heredado o guardado en Quito y los valles, desde 600 m², con escrituras al día",
                    "dolor": "tres hermanos, un terreno heredado y nadie se pone de acuerdo: vender, guardar o partirlo"}},
    {"pieza": "anuncios-321-aportantes-v2/ap2-potencial", "codigo": "AP2-08", "modelo": "carrusel", "tipo": "carrusel", "estilo": "infografia-de-papel-carrusel", "tema": CARRUSEL,
     "estrategia": {"objetivo": "captar", "angulo": "perdida", "llamada": "whatsapp",
                    "publico": "dueños de un terreno en Quito y los valles, desde 600 m², con escrituras al día, a punto de venderlo",
                    "dolor": "le ofrecieron poco por el terreno y no sabe cuánto vale de verdad"}},
    {"pieza": "anuncios-321-aportantes-v2/reel-socio", "codigo": "AP2-09", "modelo": "hyperframes", "tipo": "reel", "estilo": "duo-de-pizarra", "tema": REEL_SOCIO,
     "estrategia": {"objetivo": "captar", "angulo": "contraste", "llamada": "whatsapp",
                    "publico": "dueños de un terreno en Quito y los valles, desde 600 m², con escrituras al día, que piensan venderlo",
                    "dolor": "cree que la única salida es venderlo, y quien lo compra se queda con lo que el terreno deja"}},
    {"pieza": "anuncios-321-aportantes-v2/reel-parado", "codigo": "AP2-10", "modelo": "hyperframes", "tipo": "reel", "estilo": "planta-con-personitas", "tema": REEL_PARADO,
     "estrategia": {"objetivo": "captar", "angulo": "dolor", "llamada": "whatsapp",
                    "publico": "dueños de un terreno vacío en Quito y los valles, desde 600 m², con escrituras al día",
                    "dolor": "lleva años pagando predial por un terreno vacío que no le da nada"}},
    {"pieza": "anuncios-321-aportantes-v2/reel-obra", "codigo": "AP2-11", "modelo": "hyperframes", "tipo": "reel", "estilo": "presentador-maestro-jose", "tema": REEL_OBRA,
     "estrategia": {"objetivo": "captar", "angulo": "dolor", "llamada": "whatsapp",
                    "publico": "dueños de un terreno en Quito y los valles, desde 600 m², con escrituras al día, que «algún día» van a construir",
                    "dolor": "tiene el terreno pero no los planos, los permisos, la plata de la obra ni quién venda"}},
    {"pieza": "anuncios-321-aportantes-v2/reel-obra-b", "codigo": "AP2-11B", "modelo": "hyperframes", "tipo": "reel", "estilo": "presentador-maestro-jose", "tema": REEL_OBRA_B,
     "estrategia": {"objetivo": "captar", "angulo": "dolor", "llamada": "whatsapp",
                    "publico": "dueños de un terreno en Quito y los valles, desde 600 m², con escrituras al día, que «algún día» van a construir",
                    "dolor": "tiene el terreno pero no los planos, los permisos, la plata de la obra ni quién venda"}},
    {"pieza": "anuncios-321-aportantes-v2/reel-aporte", "codigo": "AP2-12", "modelo": "hyperframes", "tipo": "reel", "estilo": "duo-de-pizarra", "tema": REEL_APORTE,
     "estrategia": {"objetivo": "captar", "angulo": "objecion", "llamada": "whatsapp",
                    "publico": "dueños de un terreno en Quito y los valles, desde 600 m², con escrituras al día, que desconfían de aportar",
                    "dolor": "miedo a aportar el terreno y no cobrar"}},
]
# Lo que se copia de la última pieza de 321 hecha por la misma fábrica (marca, cuenta, entregables y reglas: un solo lugar, la ficha de marca).
COPIAR = ["linea", "motor", "nivel", "origen", "imagenes", "marca_id", "cuenta_ig", "pagina_id", "entregables", "marca_agua", "reglas_marca",
          "cuenta_nombre", "formato", "solo_local"]


def main() -> None:
    env = {k: v.strip().strip('"') for k, _, v in (l.partition("=") for l in ENV.read_text(encoding="utf-8").splitlines()) if v and not k.startswith("#")}
    url, key = env["NEXT_PUBLIC_SUPABASE_URL"], env["SUPABASE_SERVICE_ROLE_KEY"]
    c = httpx.Client(timeout=60, headers={"apikey": key, "Authorization": f"Bearer {key}", "Content-Type": "application/json", "Prefer": "return=representation"})
    ya = {f["pieza"]: f for f in c.get(f"{url}/rest/v1/{TABLA}", params={"select": "id,estado,pieza:parametros->>pieza_anuncio,caption,media_urls,palabra:parametros->>palabra_clave,error_mensaje",
                                                                     "parametros->>pieza_anuncio": "like.anuncios-321-aportantes-v2/*", "estado": "neq.cancelado"}).json()}
    if "--ver" in sys.argv:
        print(json.dumps(ya, ensure_ascii=False, indent=1))
        return
    nuevas = []
    for i, p in enumerate(PEDIDOS):
        if p["pieza"] in ya:
            print("ya encargado:", p["codigo"], ya[p["pieza"]]["id"], ya[p["pieza"]]["estado"]); continue
        mod = [f for f in c.get(f"{url}/rest/v1/{TABLA}", params={"select": "linea,plataformas,propiedad_source,propiedad_id,propiedad_nombre,empresa_id,parametros",
                                                                 "parametros->>motor_imagen": f"eq.{p['modelo']}", "parametros->>marca_id": "eq.408e9218-163c-4845-9b30-d9fbf337d841",
                                                                 "order": "created_at.desc", "limit": "1"}).json()][0]
        # El nombre de la marca es «321 Soluciones Inmobiliarias» (Byron, 2026-11-13); la pieza modelo puede traer el anterior.
        par = json.loads(json.dumps({k: mod["parametros"][k] for k in COPIAR if k in mod["parametros"]}, ensure_ascii=False).replace("321 Negocios Inmobiliario", "321 Soluciones Inmobiliarias"))
        mod["propiedad_nombre"] = "321 Soluciones Inmobiliarias"
        par.update({"tema": p["tema"].strip()[:4000], "estilo": p["estilo"], "motor_imagen": p["modelo"], "estrategia": p["estrategia"], "herramienta": "publicidad",
                    "pieza_anuncio": p["pieza"], "codigo_anuncio": p["codigo"], "codigo_pieza": p["codigo"], "fuente": "anuncios-321-aportantes", "instrucciones": "",
                    "etiquetas_anuncio": ["anuncio", "anuncios-321", "aportantes", "v2"]})
        if p["modelo"] == "carrusel":
            par.update({"solo_local": True, "formato": "4:5", "laminas": "6 a 8"})
        else:
            par.update({"duracion_s": 30})
        nuevas.append({"origen": "ia", "estado": "por_generar", "linea": mod["linea"], "tipo": p["tipo"],
                       "fecha_programada": (dt.datetime.now(dt.timezone.utc) + dt.timedelta(days=7)).isoformat(), "plataformas": mod["plataformas"],
                       "propiedad_source": mod["propiedad_source"], "propiedad_id": mod["propiedad_id"], "propiedad_nombre": mod["propiedad_nombre"],
                       "empresa_id": mod["empresa_id"], "parametros": par, "requiere_aprobacion": True,
                       "created_at": (dt.datetime.now(dt.timezone.utc) + dt.timedelta(seconds=i)).isoformat()})
    if nuevas:
        r = c.post(f"{url}/rest/v1/{TABLA}", json=nuevas)
        r.raise_for_status()
        for f in r.json():
            print("encargado:", f["parametros"]["codigo_anuncio"], f["tipo"], f["id"], f["estado"], "tema", len(f["parametros"]["tema"]), "caracteres")


if __name__ == "__main__":
    main()
