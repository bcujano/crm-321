"""Programa como publicación orgánica TODAS las piezas de anuncios de las tres cuentas (321, Byron Cujano, AiUDA) entre el 10 y el 11 de
noviembre de 2026, repartidas a lo largo del día. Byron (2026-11-10): «quiero que todos los anuncios de todas las olas se publiquen entre
hoy y el 11 de noviembre máximo. Prográmalo repartidamente».

- Byron y AiUDA: las filas ya estaban en publicaciones_programadas («por_aprobar», fecha 2099); aquí reciben su hora y pasan a «pendiente».
- 321: se insertan (no estaban en la cola), leyendo las piezas de scripts/anuncios/321/registrar.py. Sin duplicar (parametros.codigo_pieza).
- No toca nada de lo que ya estaba programado; si un turno cae a menos de 20 min de otra pieza de la misma cuenta, se corre.
- Cuenta, página de Facebook y WhatsApp salen de la ficha de marca (estudio_biblioteca tipo «marca»), no del código.
- Antes de escribir revisa lo mismo que el publicador: palabras que la cuenta no puede decir y que los archivos existan.
Uso: python scripts/anuncios/madre/programar_organico.py            (simulacro)
     python scripts/anuncios/madre/programar_organico.py --aplicar"""
import re
import sys
import time
import unicodedata
from datetime import datetime, timedelta, timezone
from pathlib import Path

import httpx

RAIZ = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RAIZ / "321"))
import registrar  # noqa: E402

ENV = dict(re.findall(r'^([A-Z0-9_]+)=["\']?(.*?)["\']?\s*$', Path(r"C:\dev\crm-321\.env.local").read_text(encoding="utf-8"), re.M))
URL, K = ENV["NEXT_PUBLIC_SUPABASE_URL"], ENV["SUPABASE_SERVICE_ROLE_KEY"]
C = httpx.Client(timeout=90, headers={"apikey": K, "Authorization": f"Bearer {K}", "Content-Type": "application/json"})
EC = timezone(timedelta(hours=-5))
EMPRESA = "00000000-0000-0000-0000-000000000321"
T = "publicaciones_programadas"
VENTANAS = [(datetime(2026, 11, 10, 7, 30, tzinfo=EC), datetime(2026, 11, 10, 22, 30, tzinfo=EC)),
            (datetime(2026, 11, 11, 6, 30, tzinfo=EC), datetime(2026, 11, 11, 22, 30, tzinfo=EC))]
# Piezas con una frase o un precio que Byron aún no confirma: van al final del 11 para que alcance a verlas.
AL_FINAL = {"o2-lujo", "o2-llave", "o2-valor", "aiu3-r3-excel", "aiu-b2-plano"}


def get(t, **p):
    r = C.get(f"{URL}/rest/v1/{t}", params=p)
    r.raise_for_status()
    return r.json()


def norm(t):
    t = unicodedata.normalize("NFD", str(t or "").lower())
    return " " + re.sub(r"\s+", " ", "".join(c for c in t if unicodedata.category(c) != "Mn").replace("@", " ")) + " "


def prohibidas(texto, no_nombra):
    t = norm(texto)
    return [p for p in (no_nombra or []) if norm(p).strip() and re.search(r"(^|[^a-z0-9])" + re.escape(norm(p).strip()) + r"([^a-z0-9]|$)", t)]


def intercalar(grupos):
    out, gs = [], [list(g) for g in grupos if g]
    while gs:
        for g in list(gs):
            out.append(g.pop(0))
            if not g:
                gs.remove(g)
    return out


def turnos(n, ocupados, desfase):
    """n horas repartidas entre las dos ventanas (mitad y mitad), sin caer a menos de 20 min de algo ya programado en la cuenta."""
    n1 = n // 2
    out = []
    for (ini, fin), k in zip(VENTANAS, (n1, n - n1)):
        ini = max(ini, datetime.now(EC) + timedelta(minutes=30))
        paso = (fin - ini) / max(k, 1)
        for i in range(k):
            t = (ini + paso * i + timedelta(minutes=desfase)).replace(second=0, microsecond=0)
            while any(abs((t - o).total_seconds()) < 1200 for o in ocupados + out):
                t += timedelta(minutes=10)
            out.append(t)
    return out


def ordenar(lst, clave, ola):
    olas = sorted({ola(x) for x in lst}, reverse=True)
    return intercalar([[x for x in lst if ola(x) == o and clave(x) not in AL_FINAL] for o in olas]) + [x for x in lst if clave(x) in AL_FINAL]


def main():
    aplicar = "--aplicar" in sys.argv
    marcas = [m for m in get("estudio_biblioteca", select="id,nombre,contenido", tipo="eq.marca") if (m["contenido"].get("redes") or {}).get("ig_id")]
    por_cuenta = {m["contenido"].get("cuenta"): m for m in marcas}   # por la cuenta de Instagram, no por el nombre (el de 321 cambió el 2026-11-15)
    f321, fby, fai = por_cuenta["@tresdosuno.inmo"], por_cuenta["@soybyroncujano"], por_cuenta["@aiuda.ia"]

    def ig(f): return f["contenido"]["redes"]["ig_id"]
    def pag(f): return f["contenido"]["redes"]["pagina_id"]
    def wa(f): return f["contenido"]["identidad"]["whatsapp"]

    activos = get(T, select="fecha_programada,cuenta:parametros->>cuenta_ig", estado="in.(pendiente,por_aprobar,publicando,publicado)",
                  **{"and": "(fecha_programada.gte.2026-11-10T05:00:00Z,fecha_programada.lte.2026-11-12T06:00:00Z)"})

    def ocup(f): return [datetime.fromisoformat(x["fecha_programada"]).astimezone(EC) for x in activos if x["cuenta"] == ig(f)]

    sel = "id,tipo,caption,plataformas,media_urls,parametros,estado"
    by = get(T, select=sel, estado="eq.por_aprobar", **{"parametros->>campana": "eq.anuncios-byron"})
    ai = get(T, select=sel, estado="eq.por_aprobar", **{"parametros->>fuente": "eq.anuncios-aiuda"})
    ya321 = {x["c"] for x in get(T, select="c:parametros->>codigo_pieza", **{"parametros->>fuente": "eq.anuncios-321"})}

    def entregable_wa(f, palabra):
        return {"id": "whatsapp", "tipo": "whatsapp", "nombre": f"Conversación con {f['nombre']} por WhatsApp", "url": f"https://wa.me/{wa(f)}?text={palabra}"}

    nuevas = []
    for p in registrar.piezas():
        if p["id"] in ya321 or not p["urls"]:
            continue
        tipo = "reel" if p["urls"][0].endswith(".mp4") else "carrusel" if len(p["urls"]) > 1 else "post"
        nuevas.append({"fila": {
            "origen": "manual", "linea": "marca_personal", "tipo": tipo, "propiedad_source": "marca_personal", "propiedad_id": "marca_personal",
            "propiedad_nombre": f321["nombre"], "caption": f"{p['texto'].strip()}\n\nWhatsApp: wa.me/{wa(f321)}", "media_urls": p["urls"],
            "plataformas": ["instagram", "facebook"], "requiere_aprobacion": True, "empresa_id": EMPRESA,
            "parametros": {"cuenta_ig": ig(f321), "pagina_id": pag(f321), "marca_id": f321["id"], "codigo_pieza": p["id"], "fuente": "anuncios-321",
                           "ola": str(p["ola"]), "palabra_clave": p["palabra"], "entregable": entregable_wa(f321, p["palabra"]),
                           "etiquetas": ["organico", "anuncio"] + (["black-friday-2026"] if p["bf"] else [])}}})

    def cod(x): return (x.get("fila") or x)["parametros"].get("codigo_pieza")
    def ola(x): return str((x.get("fila") or x)["parametros"].get("ola"))

    plan, errores = [], 0
    for nombre, f, lst, desfase in (("321", f321, ordenar(nuevas, cod, ola), 0), ("Byron", fby, ordenar(by, cod, ola), 7), ("AiUDA", fai, ordenar(ai, cod, ola), 13)):
        no = (f["contenido"].get("identidad") or {}).get("no_nombra")
        for x, h in zip(lst, turnos(len(lst), ocup(f), desfase)):
            fila = x.get("fila") or x
            par = dict(fila["parametros"])
            cap = fila["caption"]
            if nombre == "AiUDA":
                par.update({"pagina_id": pag(f), "marca_id": f["id"], "entregable": entregable_wa(f, par["palabra_clave"])})
                if "wa.me/" not in cap:
                    cap += f"\n\nWhatsApp: wa.me/{wa(f)}"
            for k in ("sin_fecha", "fecha_por_confirmar"):
                par.pop(k, None)
            par["nota"] = "Pieza de anuncios publicada también en orgánico. Programada por orden de Byron (2026-11-10): todo entre el 10 y el 11 de noviembre."
            malas = prohibidas(" ".join([cap, par.get("respuesta_comentario") or "", par.get("mensaje_dm") or ""]), no)
            ma = (par.get("marca_agua") or {}).get("marca")
            falta = [u for u in fila["media_urls"] if C.head(u).status_code != 200]
            aviso = (f" ✗ dice {malas}" if malas else "") + (f" ✗ marca de agua {ma}" if ma and ma != f["nombre"] else "") + (f" ✗ faltan {len(falta)} archivos" if falta else "")
            errores += bool(aviso)
            plan.append((h, fila, par, cap, x.get("id")))
            print(f"{nombre:6} {h:%d-%b %H:%M} {fila['tipo']:8} {par.get('codigo_pieza') or '':26} {par.get('palabra_clave') or '':13}{aviso}")
    print(f"total {len(plan)} · con problema {errores}")
    if not aplicar or errores:
        return
    ahora = datetime.now(timezone.utc).isoformat()
    insertar = []
    for h, fila, par, cap, fid in plan:
        cambio = {"estado": "pendiente", "fecha_programada": h.astimezone(timezone.utc).isoformat(), "parametros": par, "caption": cap,
                  "aprobado_at": ahora, "intentos": 0, "updated_at": ahora}
        if fid:
            C.patch(f"{URL}/rest/v1/{T}", params={"id": f"eq.{fid}", "estado": "eq.por_aprobar"}, json=cambio).raise_for_status()
            time.sleep(0.25)
        else:
            insertar.append({**fila, **cambio})
    if insertar:
        C.post(f"{URL}/rest/v1/{T}", json=insertar).raise_for_status()   # una sola escritura en lote (regla H)
    print(f"hecho: {len(plan) - len(insertar)} con fecha nueva, {len(insertar)} insertadas")


if __name__ == "__main__":
    main()
