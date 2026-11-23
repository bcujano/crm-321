"""Aportantes · lectura del orgánico (solo lectura: no publica ni cambia nada).

Para cada pieza de aportantes publicada en 321 lee de Instagram (Graph v22.0, token de la página, igual que `scripts/copiloto-ganchos.mjs`)
alcance, reproducciones, guardados, compartidos y comentarios, y lo compara con la mediana de alcance de la cuenta por formato (las últimas
60 publicaciones, la misma lista del copiloto). Las historias solo tienen cifras mientras están vivas: se toman de `metricas_piezas`, donde
el CRM guarda la foto que alcanzó a medir; si no hay, «sin dato». Cuenta comentarios con la palabra de cada pieza, mensajes del CRM con la
palabra y leads de aportantes desde el 16-nov. Ningún número se estima.

Uso: C:\\dev\\postpro-321\\.venv\\Scripts\\python.exe scripts/anuncios/321-aportantes/medir.py   → escribe medicion.json e imprime la tabla
"""
from __future__ import annotations

import datetime as dt
import json
import re
import statistics
from pathlib import Path

import httpx

AQUI = Path(__file__).resolve().parent
ENV = Path(r"C:\dev\crm-321\.env.local")
G = "https://graph.facebook.com/v22.0"
IG = "17841445688986577"
EC = dt.timezone(dt.timedelta(hours=-5))
DESDE = "2026-11-16T05:00:00Z"   # lunes 16-nov, 00:00 de Ecuador
# Misma regla que src/lib/clasificacion.ts (familia aporte_terreno)
APORTE = re.compile(r"permut|aport(ar|e|o|ante|antes)\b.{0,30}(terreno|lote|predio)|(terreno|lote|predio).{0,40}(aport|permut|socio|asociar|desarrollo inmobiliario|desarrollar (un )?(edificio|proyecto))"
                    r"|asociar(me|nos)? .{0,40}(terreno|lote)|(terreno|lote|predio).{0,80}(desarrollador|aportarl[oa]\b)|co-?desarroll|desarrollador(es)? .{0,30}(terreno|lote)", re.I)
PALABRAS = ["PROYECTO", "SOCIO", "PARADO", "OBRA", "APORTE", "POTENCIAL", "CALIFICA", "OPCIONES"]


def main() -> None:
    env = {k: v.strip().strip('"') for k, _, v in (l.partition("=") for l in ENV.read_text(encoding="utf-8").splitlines()) if v and not k.startswith("#")}
    url, key, tok = env["NEXT_PUBLIC_SUPABASE_URL"], env["SUPABASE_SERVICE_ROLE_KEY"], env["META_PAGE_ACCESS_TOKEN"]
    c = httpx.Client(timeout=60, headers={"apikey": key, "Authorization": f"Bearer {key}"})

    def sb(tabla: str, **p) -> list:
        r = c.get(f"{url}/rest/v1/{tabla}", params=p)
        r.raise_for_status()
        return r.json()

    def graph(ruta: str, **p) -> dict:
        return httpx.get(f"{G}/{ruta}", params={**p, "access_token": tok}, timeout=60).json()

    # Medianas de alcance por formato: las últimas 60 publicaciones de la cuenta (misma lista del copiloto), sin historias.
    lista = graph(f"{IG}/media", fields="timestamp,media_product_type,media_type,comments_count,insights.metric(reach,saved,shares,views)", limit="60")
    if "error" in lista:
        raise SystemExit("Meta: " + lista["error"]["message"])
    por_fmt: dict[str, list[int]] = {"reel": [], "carrusel": []}
    for m in lista["data"]:
        ins = {i["name"]: i["values"][0]["value"] for i in (m.get("insights") or {}).get("data", [])}
        fmt = "reel" if m.get("media_product_type") == "REELS" else "carrusel" if m.get("media_type") == "CAROUSEL_ALBUM" else None
        if fmt and isinstance(ins.get("reach"), int):
            por_fmt[fmt].append(ins["reach"])
    mediana = {k: (int(statistics.median(v)) if v else None) for k, v in por_fmt.items()}
    base = {k: len(v) for k, v in por_fmt.items()}
    primero = min(m["timestamp"] for m in lista["data"])[:10]

    piezas = sb("publicaciones_programadas", select="id,tipo,estado,fecha_programada,resultado,parametros", **{"parametros->>pieza_anuncio": "like.anuncios-321-aportantes-v2/*"}, estado="eq.publicado", order="fecha_programada.asc")
    guardadas = {f["pieza_id"]: f for f in sb("metricas_piezas", select="*", pieza_id=f"in.({','.join(p['id'] for p in piezas)})")}
    filas = []
    for p in piezas:
        par = p["parametros"]
        mid = next((r["media_id"] for r in (p["resultado"] or []) if r.get("platform") == "instagram" and r.get("media_id")), None)
        f = {"codigo": par.get("codigo_pieza") or par.get("codigo_anuncio"), "pieza": par["pieza_anuncio"].split("/")[-1], "formato": {"story": "historia"}.get(p["tipo"], p["tipo"]),
             "palabra": par.get("palabra_clave") or ("OBRA" if "obra" in par["pieza_anuncio"] else None), "media_id": mid,
             "publicado": dt.datetime.fromisoformat(p["fecha_programada"]).astimezone(EC).strftime("%d-nov %H:%M"),
             "alcance": None, "reproducciones": None, "guardados": None, "compartidos": None, "comentarios": None, "respuestas": None, "comentarios_con_palabra": None, "fuente": None, "aviso": None}
        g = guardadas.get(p["id"])
        if p["tipo"] == "story":
            if g and g.get("alcance") is not None:
                f.update(alcance=g["alcance"], reproducciones=g["vistas"], compartidos=g["compartidos"], respuestas=g["respuestas"], fuente=f"CRM (medida el {g['medido_at'][:10]}, mientras estaba viva)")
            else:
                f["aviso"] = (g or {}).get("datos", {}).get("aviso") or ("sin dato: el CRM no alcanzó a medirla mientras estuvo viva" if not g else "sin dato: Meta no dio cifras")
        elif mid:
            d = graph(mid, fields="comments_count,permalink,insights.metric(reach,views,saved,shares)")
            if "error" in d:
                f["aviso"] = "sin dato: " + d["error"]["message"][:100]
            else:
                ins = {i["name"]: i["values"][0]["value"] for i in (d.get("insights") or {}).get("data", [])}
                f.update(alcance=ins.get("reach"), reproducciones=ins.get("views"), guardados=ins.get("saved"), compartidos=ins.get("shares"), comentarios=d.get("comments_count"), fuente="Instagram, hoy", enlace=d.get("permalink"))
                cm = graph(f"{mid}/comments", fields="text,username,timestamp", limit="100")
                if "error" not in cm and f["palabra"]:
                    f["comentarios_con_palabra"] = sum(1 for x in cm.get("data", []) if re.search(rf"\b{f['palabra']}\b", x.get("text") or "", re.I))
                md = mediana.get(p["tipo"])
                f["mediana_formato"] = md
                f["veces_mediana"] = round(f["alcance"] / md, 2) if md and isinstance(f["alcance"], int) else None
        filas.append(f)

    # CRM: leads y mensajes desde el 16-nov
    leads = sb("leads", select="*", created_at=f"gte.{DESDE}", limit="1000")
    de_aporte = [l for l in leads if APORTE.search(json.dumps(l, ensure_ascii=False))]
    acts = sb("lead_activities", select="lead_id,type,description,metadata,created_at", created_at=f"gte.{DESDE}", type="eq.mensaje", limit="5000", order="created_at.asc")
    con_palabra = {w: 0 for w in PALABRAS}
    for a in acts:
        md = a.get("metadata") or {}
        if md.get("rol") in ("agente", "sistema"):
            continue
        txt = str(md.get("texto") or a.get("description") or "")
        limpio = re.sub(r"\(ref:[^)]*\)", "", txt, flags=re.I).strip(" .!¡:\n\"«»").upper()
        for w in PALABRAS:
            if limpio == w or limpio.endswith(": " + w):
                con_palabra[w] += 1
    etiquetas = [l for l in leads if any(str(t).upper().replace("PALABRA:", "") in PALABRAS for t in (l.get("tags") or []))]
    salida = {"leido": dt.datetime.now(EC).strftime("%Y-%m-%d %H:%M"), "mediana_alcance": mediana, "piezas_en_la_mediana": base, "lista_desde": primero, "piezas": filas,
              "crm": {"leads_nuevos_desde_16_nov": len(leads), "leads_aporte_terreno": len(de_aporte), "ids_aporte": [l["id"] for l in de_aporte],
                      "leads_con_etiqueta_de_palabra": len(etiquetas), "mensajes_de_clientes_revisados": len(acts), "mensajes_que_son_la_palabra": con_palabra}}
    (AQUI / "medicion.json").write_text(json.dumps(salida, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(json.dumps({k: v for k, v in salida.items() if k != "piezas"}, ensure_ascii=False, indent=1))
    sd = lambda v: "sin dato" if v is None else v
    print("| Pieza | Formato | Publicada | Alcance | Reprod. | Guard. | Comp. | Coment. | Resp. | Coment. con palabra | × mediana |")
    for f in filas:
        print("|", " | ".join(str(x) for x in (f"{f['codigo']} {f['palabra'] or ''}", f["formato"], f["publicado"], sd(f["alcance"]), sd(f["reproducciones"]),
              "—" if f["formato"] == "historia" else sd(f["guardados"]), sd(f["compartidos"]), "—" if f["formato"] == "historia" else sd(f["comentarios"]),
              sd(f["respuestas"]) if f["formato"] == "historia" else "—", "—" if f["formato"] == "historia" else sd(f["comentarios_con_palabra"]),
              "no hay mediana" if f["formato"] == "historia" else sd(f.get("veces_mediana")))), "|", f["aviso"] or "")


if __name__ == "__main__":
    main()
