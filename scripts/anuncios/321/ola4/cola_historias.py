"""Programa como HISTORIAS orgánicas de 321 las 4 piezas con obra aprobadas por Byron (321-46 a 49), una al día a las 11:30 de Ecuador,
sin chocar con las historias de Black Friday (08:30, 13:00 y 20:30). Byron, 2026-11-16 (vía la madre ADS): «ahorita no vamos a mandar
anuncios, los creativos los vamos a usar como orgánico primero y de ahí lanzamos pauta a los ganadores»; los carteles fijos van a historias.
- No duplica: cada fila lleva `parametros.clave` = «anuncios-321/historia-<id>»; si ya existe, no se vuelve a crear.
- Una sola escritura en lote (regla H). Estado `pendiente`, con la aprobación de Byron registrada.
Uso: python scripts/anuncios/321/ola4/cola_historias.py [--escribir]   (sin --escribir solo muestra qué haría)
"""
import json
import sys
from pathlib import Path

import httpx

AQUI = Path(__file__).resolve().parent
ENV = Path(r"C:\dev\crm-321\.env.local")
EMPRESA = "00000000-0000-0000-0000-000000000321"
HORA_UTC = "16:30:00+00:00"          # 11:30 en Ecuador (UTC−5)
PLAN = [("o4-obra-byron", "2026-11-17"), ("o4-obra-sello", "2026-11-18"), ("o4-obra-barra", "2026-11-19"), ("o4-obra-cartel", "2026-11-20")]
CODIGO = {"o4-obra-byron": "321-46", "o4-obra-sello": "321-47", "o4-obra-barra": "321-48", "o4-obra-cartel": "321-49"}


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    env = {k: v.strip().strip('"') for k, _, v in (l.partition("=") for l in ENV.read_text(encoding="utf-8").splitlines()) if v and not k.startswith("#")}
    u, k = env["NEXT_PUBLIC_SUPABASE_URL"], env["SUPABASE_SERVICE_ROLE_KEY"]
    c = httpx.Client(timeout=60, headers={"apikey": k, "Authorization": f"Bearer {k}", "Content-Type": "application/json"})
    piezas = {p["id"]: p for p in json.loads((AQUI / "ola4.json").read_text(encoding="utf-8"))}
    # Datos de la cuenta 321 y de quién aprueba: se copian de una historia BF ya aprobada (un solo lugar, nada escrito a mano).
    ref = c.get(f"{u}/rest/v1/publicaciones_programadas", params={"select": "parametros,aprobado_por,linea", "tipo": "eq.story",
                "parametros->>campana": "eq.black-friday-2026", "aprobado_por": "not.is.null", "limit": "1"}).json()[0]
    rp = ref["parametros"]
    nuevas = []
    for pid, dia in PLAN:
        clave = f"anuncios-321/historia-{pid}"
        if c.get(f"{u}/rest/v1/publicaciones_programadas", params={"select": "id", "parametros->>clave": f"eq.{clave}"}).json():
            print("ya está en la cola:", clave); continue
        fecha = f"{dia}T{HORA_UTC}"
        choque = c.get(f"{u}/rest/v1/publicaciones_programadas", params={"select": "id", "tipo": "eq.story", "fecha_programada": f"eq.{fecha}",
                       "estado": "neq.cancelado"}).json()
        if choque:
            raise SystemExit(f"choque con otra historia el {fecha}")
        p = piezas[pid]
        url = f"{env['R2_PUBLIC_URL']}/ai-generated-ads/campanas/anuncios-321/ola4/historia-{pid}.jpg"
        nuevas.append({
            "propiedad_source": "auto", "propiedad_id": "auto", "propiedad_nombre": f"Anuncios 321 · historia {CODIGO[pid]} · {p['titulo']}"[:140],
            "tipo": "story", "caption": f"Historia: {p['texto']}", "media_urls": [url], "plataformas": ["instagram"],
            "fecha_programada": fecha, "estado": "pendiente", "origen": "ia", "linea": ref["linea"], "empresa_id": EMPRESA,
            "requiere_aprobacion": True, "aprobado_por": ref["aprobado_por"], "aprobado_at": "2026-11-16T12:00:00-05:00",
            "parametros": {"fuente": "anuncios-321", "clave": clave, "codigo": CODIGO[pid], "linea": rp.get("linea"), "motor": "manual",
                           "origen": "anuncios", "campana": "black-friday-2026", "formato": "9:16", "marca_id": rp.get("marca_id"),
                           "cuenta_ig": rp.get("cuenta_ig"), "pagina_id": rp.get("pagina_id"), "cuenta_nombre": rp.get("cuenta_nombre"),
                           "etiquetas": ["organico", "historia", "anuncio-como-organico"], "palabra_clave": p["palabra"],
                           "alt_textos": [p["texto"]], "marca_agua": rp.get("marca_agua"), "entregable": rp.get("entregable"),
                           "nota": "Aprobada por Byron el 16-nov («aprobadas»); orgánico primero, pauta a las ganadoras."}})
    for n in nuevas:
        print(n["fecha_programada"], n["parametros"]["codigo"], n["parametros"]["palabra_clave"], n["media_urls"][0].rsplit("/", 1)[1])
    if "--escribir" in sys.argv and nuevas:
        r = c.post(f"{u}/rest/v1/publicaciones_programadas", json=nuevas, headers={"Prefer": "return=representation"})
        r.raise_for_status()
        print("creadas:", [x["id"] for x in r.json()])


if __name__ == "__main__":
    main()
