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
FORMA: nada de «3 pasos», «3 errores» ni listas numeradas con «la última es la más importante». Nada de títulos de explicador («cómo…», «qué es…»). «321» se dice «tres dos uno». Sin locución sintética.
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

PEDIDOS = [
    {"pieza": "anuncios-321-aportantes-v2/ap2-proyecto", "codigo": "AP2-03", "modelo": "hyperframes", "tipo": "reel", "estilo": "planta-con-personitas", "tema": REEL,
     "estrategia": {"objetivo": "captar", "angulo": "dolor", "llamada": "whatsapp",
                    "publico": "dueños de un terreno heredado o guardado en Quito y los valles, desde 600 m², con escrituras al día",
                    "dolor": "tres hermanos, un terreno heredado y nadie se pone de acuerdo: vender, guardar o partirlo"}},
    {"pieza": "anuncios-321-aportantes-v2/ap2-potencial", "codigo": "AP2-08", "modelo": "carrusel", "tipo": "carrusel", "estilo": "infografia-de-papel-carrusel", "tema": CARRUSEL,
     "estrategia": {"objetivo": "captar", "angulo": "perdida", "llamada": "whatsapp",
                    "publico": "dueños de un terreno en Quito y los valles, desde 600 m², con escrituras al día, a punto de venderlo",
                    "dolor": "le ofrecieron poco por el terreno y no sabe cuánto vale de verdad"}},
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
        par = {k: mod["parametros"][k] for k in COPIAR if k in mod["parametros"]}
        par.update({"tema": p["tema"].strip()[:4000], "estilo": p["estilo"], "motor_imagen": p["modelo"], "estrategia": p["estrategia"], "herramienta": "publicidad",
                    "pieza_anuncio": p["pieza"], "codigo_anuncio": p["codigo"], "instrucciones": "",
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
