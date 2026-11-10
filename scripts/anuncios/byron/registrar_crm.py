# Registra las piezas de anuncios de Byron (ola 1 y ola 2) en el CRM por la vía normal: cola de publicaciones (publicaciones_programadas)
# de @soybyroncujano y Biblioteca (estudio_biblioteca, tipo «archivo», etiqueta «anuncio»). Orden de Byron, 2026-11-10: «todo lo que
# creamos para anuncios quiero que se vea en mi sistema y se programe para publicar».
#
# - Quedan en «por_aprobar»: nada se publica solo (el publicador solo toma «pendiente» con fecha cumplida).
# - FECHA POR CONFIRMAR: la columna no admite vacío, así que llevan 2099-12-31 y parametros.fecha_por_confirmar = true. Si alguien las
#   aprueba antes de tiempo, quedan para 2099: no salen. La fecha real se pone con --fechas cuando ADS/Byron la confirmen.
# - Cierre orgánico: «Comenta PALABRA y te lo mando por mensaje directo». La palabra va en parametros.palabra_clave y el mensaje directo
#   lleva el enlace del regalo de su página (lo manda /api/meta/palabra-clave, igual que las demás piezas de @soybyroncujano).
# - Repetible: cada pieza tiene su clave (parametros.anuncio_clave); si existe, se actualiza solo si sigue «por_aprobar».
#
# Uso (desde C:\dev\postpro-321, con su .venv):  python registrar_crm.py [--probar]
import io, json, re, subprocess, shutil, sys, uuid, random, tempfile
from pathlib import Path
import httpx

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parents[2]
EMPRESA = "00000000-0000-0000-0000-000000000321"
CAMPANA = "anuncios-byron"
FECHA_POR_CONFIRMAR = "2099-12-31T17:00:00+00:00"
REGALOS = "https://crm.321archlab.com/byroncujano/regalo-"
NOMBRE_REGALO = {
    "llamada": "el guion de llamada de preventa", "arranque-obra": "la lista de arranque de obra",
    "inversionistas": "el guion para inversionistas", "mercado": "los 20 prompts de estudio de mercado",
    "anteproyecto": "la lista de control del anteproyecto", "lanzamiento": "el plan de lanzamiento en 30 días",
    "entrega": "la lista de entrega y cierre", "credito-puente": "los requisitos del crédito puente",
}
HASHTAGS = "#desarrolloinmobiliario #inmobiliaria #preventa #ecuador"
PROBAR = "--probar" in sys.argv

# Ola 1: los 7 creativos que ya están en la campaña en borrador (texto = el de Meta). F pasa de PREVENTA a VENDO: PREVENTA ya es la palabra
# de un carrusel publicado de @soybyroncujano (2026-11-06).
OLA1 = [
    ("A", "a-inversionistas", "INVERSIONISTA", "inversionistas", "Un inversionista decide en los primeros 5 minutos. Te regalo el guion que uso para presentar un proyecto inmobiliario: el problema, el terreno, el retorno y el riesgo, en ese orden."),
    ("B", "b-mercado", "MERCADO", "mercado", "Antes de dibujar un solo plano, pregúntale al mercado. Te regalo los 20 prompts con los que armo un estudio de mercado inmobiliario con IA."),
    ("C", "c-credito-puente", "PUENTE", "credito-puente", "El banco no presta por el render. Te regalo la lista de lo que pide para el crédito puente de tu proyecto, para que la tengas antes de que te la pida."),
    ("F", "f-retrato-preventa", "VENDO", "llamada", "Primero vendo, después construyo. Te regalo el guion de llamada con el que vendo en planos, antes de mover una máquina."),
    ("G", "g-lanzamiento", "LANZAMIENTO", "lanzamiento", "Un proyecto se lanza antes de construirse. Te regalo el plan día por día y 30 ideas de contenido para tu preventa."),
    ("H", "h-anteproyecto", "ANTEPROYECTO", "anteproyecto", "El error que más cuesta no aparece en la obra: se dibuja en el anteproyecto. Te regalo la lista de control que reviso antes de pasar a planos definitivos."),
    ("I", "i-entrega", "ENTREGA", "entrega", "El próximo proyecto se vende en la entrega del anterior. Te regalo mi lista de entrega y cierre, con los mensajes para que tus compradores te recomienden."),
]


def env() -> dict:
    v = {}
    for l in (RAIZ.parent.parent.parent / ".env.local" if not (RAIZ / ".env.local").exists() else RAIZ / ".env.local").read_text(encoding="utf-8").splitlines():
        if "=" in l and not l.startswith("#"):
            k, x = l.split("=", 1)
            v[k] = x.strip().strip('"')
    return v


def cierre(palabra: str) -> str:
    return f"Comenta {palabra} y te lo mando por mensaje directo."


def caption(cuerpo: str, palabra: str) -> str:
    """El cierre «Escríbeme X por WhatsApp y te lo/la/los/las mando» pasa a «Comenta X y te … mando por mensaje directo» (el número de
    WhatsApp de Byron sigue sin decidir). Si el texto no trae cierre (ola 1), se agrega."""
    cuerpo, n = re.subn(r"Escr[ií]beme\s+(\S+)\s+por WhatsApp y te (l[oa]s?) mando\.",
                        lambda m: f"Comenta {m[1]} y te {m[2]} mando por mensaje directo.", cuerpo.strip())
    if not n:
        cuerpo = f"{cuerpo}\n\n{cierre(palabra)}"
    assert "WhatsApp" not in cuerpo, cuerpo
    return f"{cuerpo}\n\n{HASHTAGS}"


def jpg(origen: Path, destino: Path, segundo: float | None = None) -> Path:
    a = ["-ss", str(segundo)] if segundo is not None else []
    subprocess.run([shutil.which("ffmpeg") or "ffmpeg", "-y", "-loglevel", "error", *a, "-i", str(origen), "-frames:v", "1", "-q:v", "2", str(destino)], check=True)
    return destino


class CRM:
    def __init__(self):
        v = env()
        self.url, k = v["NEXT_PUBLIC_SUPABASE_URL"], v["SUPABASE_SERVICE_ROLE_KEY"]
        self.h = {"apikey": k, "Authorization": f"Bearer {k}"}
        self.c = httpx.Client(timeout=120)
        self.marca = next(x for x in self.get("estudio_biblioteca?select=id,nombre,contenido&tipo=eq.marca") if x["contenido"].get("cuenta") == "@soybyroncujano")
        usados = self.get("publicaciones_programadas?select=parametros->>codigo_pieza&parametros->>codigo_pieza=not.is.null&limit=5000")
        self.codigos = {list(x.values())[0] for x in usados}

    def get(self, path):
        r = self.c.get(f"{self.url}/rest/v1/{path}", headers=self.h); r.raise_for_status(); return r.json()

    def codigo(self, letra):
        while True:
            c = f"{letra}-" + "".join(random.choice("23456789ABCDEFGHJKMNPQRSTUVWXYZ") for _ in range(4))
            if c not in self.codigos:
                self.codigos.add(c); return c

    def subir(self, ruta, archivo: Path, tipo):
        if PROBAR:
            return f"(probar) {ruta}"
        r = self.c.post(f"{self.url}/storage/v1/object/ai-generated-ads/{ruta}", headers={**self.h, "Content-Type": tipo, "x-upsert": "true"}, content=archivo.read_bytes())
        r.raise_for_status()
        return f"{self.url}/storage/v1/object/public/ai-generated-ads/{ruta}"

    def previa_cola(self, clave):
        r = self.get(f"publicaciones_programadas?select=id,estado,parametros&parametros->>campana=eq.{CAMPANA}&parametros->>anuncio_clave=eq.{clave}")
        return r[0] if r else None

    def previa_bib(self, clave):
        r = self.get(f"estudio_biblioteca?select=id&tipo=eq.archivo&contenido->>anuncio_clave=eq.{clave}")
        return r[0] if r else None

    def escribir(self, metodo, path, cuerpo):
        if PROBAR:
            return
        r = self.c.request(metodo, f"{self.url}/rest/v1/{path}", headers={**self.h, "Content-Type": "application/json", "Prefer": "return=minimal"}, json=cuerpo)
        r.raise_for_status()


def piezas():
    for letra, base, pal, reg, texto in OLA1:
        yield dict(clave=f"ola1-{letra}", ola=1, tipo="post", nombre=f"Ola 1 · {letra} · {pal}", archivos=[AQUI / "creativos" / "png" / f"{base}.png"],
                   palabra=pal, regalo=reg, texto=texto, formato="4:5")
    d = json.loads((AQUI / "ola2" / "ola2.json").read_text(encoding="utf-8"))
    for p in d["piezas"]:
        tipo = "reel" if p["archivos"][0].endswith(".mp4") else ("carrusel" if len(p["archivos"]) > 1 else "post")
        yield dict(clave=f"ola2-{p['id']}", ola=2, tipo=tipo, nombre=f"Ola 2 · {p['id']} · {p['palabra']}", archivos=[AQUI / "ola2" / a for a in p["archivos"]],
                   palabra=p["palabra"], regalo=p["regalo"].split("regalo-")[-1], texto=p["texto"], formato="9:16" if tipo == "reel" else "4:5")


def main():
    crm = CRM()
    mc = crm.marca["contenido"]["redes"]
    hechos = []
    with tempfile.TemporaryDirectory() as t:
        t = Path(t)
        for pz in piezas():
            assert pz["regalo"] in NOMBRE_REGALO, pz
            previa = crm.previa_cola(pz["clave"])
            if previa and previa["estado"] != "por_aprobar":
                hechos.append((pz["clave"], f"sin tocar ({previa['estado']})")); continue
            fid = previa["id"] if previa else str(uuid.uuid4())
            cod = (previa or {}).get("parametros", {}).get("codigo_pieza") or crm.codigo({"reel": "R", "carrusel": "C", "post": "Q"}[pz["tipo"]])
            # Archivos: imágenes en JPEG (Instagram no acepta PNG por URL); el reel con su portada.
            urls, portada = [], None
            for i, a in enumerate(pz["archivos"], 1):
                assert a.exists(), a
                if a.suffix == ".mp4":
                    urls.append(crm.subir(f"contenido-ia/{fid}/reel.mp4", a, "video/mp4"))
                    portada = crm.subir(f"contenido-ia/{fid}/portada.jpg", jpg(a, t / f"{fid}-p.jpg", 0.6), "image/jpeg")
                else:
                    urls.append(crm.subir(f"contenido-ia/{fid}/lamina-{i:02d}.jpg", jpg(a, t / f"{fid}-{i}.jpg"), "image/jpeg"))
            url_regalo = REGALOS + pz["regalo"]
            cap = caption(pz["texto"], pz["palabra"])
            par = {
                "campana": CAMPANA, "anuncio_clave": pz["clave"], "ola": pz["ola"], "origen": "manual", "motor": "manual", "linea": "inmobiliaria",
                "marca_id": crm.marca["id"], "cuenta_ig": mc["ig_id"], "pagina_id": mc["pagina_id"], "cuenta_nombre": "Byron Cujano",
                "etiquetas": ["organico", "anuncio"], "formato": pz["formato"], "codigo_pieza": cod,
                "marca_agua": {"modo": "texto", "texto": "@soybyroncujano", "marca": "Byron Cujano", "cada": 5, "opacidad": 0.55, "logo_url": ""},
                "palabra_clave": pz["palabra"], "estrategia": {"llamada": "comentar", "objetivo": "captar"},
                "entregable": {"id": f"landing:byroncujano-regalo-{pz['regalo']}", "tipo": "landing", "nombre": f"Regalo: {NOMBRE_REGALO[pz['regalo']]}", "url": url_regalo, "linea": "inmobiliaria"},
                "respuesta_comentario": "¡Listo! Te lo mandé por mensaje directo 📩",
                "mensaje_dm": f"Hola, gracias por comentar {pz['palabra']}. Aquí tienes {NOMBRE_REGALO[pz['regalo']]}, gratis:\n\n👉 {url_regalo}",
                "fecha_por_confirmar": True,
                "nota": "Pieza de anuncios de Byron (sesión Anuncios Byron). Fecha por confirmar: no aprobar hasta que tenga su fecha real.",
            }
            if pz["tipo"] == "reel":
                par["portada_url"] = portada
            if pz["tipo"] == "carrusel":
                par["motor_imagen"] = "carrusel"; par["portada_url"] = urls[0]
            fila = {"id": fid, "propiedad_source": "marca_personal", "propiedad_id": "marca_personal", "propiedad_nombre": "Byron Cujano",
                    "tipo": pz["tipo"], "caption": cap, "media_urls": urls, "plataformas": ["instagram", "facebook"],
                    "fecha_programada": FECHA_POR_CONFIRMAR, "estado": "por_aprobar", "origen": "ia", "linea": "marca_personal",
                    "requiere_aprobacion": True, "empresa_id": EMPRESA, "parametros": par}
            if previa:
                crm.escribir("PATCH", f"publicaciones_programadas?id=eq.{fid}&estado=eq.por_aprobar", {k: v for k, v in fila.items() if k != "id"})
            else:
                crm.escribir("POST", "publicaciones_programadas", fila)
            # Biblioteca: el creativo, para verlo y reusarlo en Meta.
            bib = {"tipo": "archivo", "motor": "ambos", "nombre": f"Anuncio Byron · {pz['nombre']}", "descripcion": pz["texto"][:300],
                   "preview_url": portada or urls[0], "tags": ["anuncio", CAMPANA, "soybyroncujano", "por-aprobar", f"ola-{pz['ola']}"], "favorito": False,
                   "contenido": {"anuncio_clave": pz["clave"], "url": urls[0], "urls": urls, "formato": pz["formato"], "tipo_pieza": pz["tipo"],
                                 "texto": cap, "palabra": pz["palabra"], "regalo": url_regalo, "cuenta_publicidad": "act_439553886834260",
                                 "pagina": mc["pagina_id"], "instagram": "@soybyroncujano", "estado": "por_aprobar", "pieza_id": fid, "codigo_pieza": cod},
                   "empresa_id": EMPRESA}
            pb = crm.previa_bib(pz["clave"])
            if pb:
                crm.escribir("PATCH", f"estudio_biblioteca?id=eq.{pb['id']}", {k: v for k, v in bib.items() if k != "empresa_id"})
            else:
                crm.escribir("POST", "estudio_biblioteca", bib)
            hechos.append((pz["clave"], f"{'actualizada' if previa else 'nueva'} · {pz['tipo']} · {pz['palabra']} · {cod} · {len(urls)} archivo(s)"))
            print(*hechos[-1], flush=True)
    print(f"{'PRUEBA (no escribió nada): ' if PROBAR else ''}{len(hechos)} piezas")


if __name__ == "__main__":
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")
    main()
