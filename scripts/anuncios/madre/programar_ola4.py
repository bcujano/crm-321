"""Ola 4 de Black Friday 321: las 10 piezas elegidas por Byron salen en orgánico del 12 al 15 de noviembre de 2026 (filtro gratis antes de
pautar: a las 72 h se miden contra la mediana de la cuenta y solo las 3 mejores pasan a pauta). Byron, 2026-11-11: «Dale, filtro orgánico».
Lee las piezas de scripts/anuncios/321/ola4/ola4.json; cuenta, página y WhatsApp salen de la ficha de marca. No duplica (codigo_pieza).
Uso: python scripts/anuncios/madre/programar_ola4.py            (simulacro)
     python scripts/anuncios/madre/programar_ola4.py --aplicar"""
import json
import re
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

import httpx

RAIZ = Path(__file__).resolve().parents[1]
ENV = dict(re.findall(r'^([A-Z0-9_]+)=["\']?(.*?)["\']?\s*$', Path(r"C:\dev\crm-321\.env.local").read_text(encoding="utf-8"), re.M))
URL, K = ENV["NEXT_PUBLIC_SUPABASE_URL"], ENV["SUPABASE_SERVICE_ROLE_KEY"]
C = httpx.Client(timeout=90, headers={"apikey": K, "Authorization": f"Bearer {K}", "Content-Type": "application/json"})
EC = timezone(timedelta(hours=-5))
EMPRESA = "00000000-0000-0000-0000-000000000321"
T = "publicaciones_programadas"
MARCA_321 = "408e9218-163c-4845-9b30-d9fbf337d841"   # la ficha se busca por id: el nombre de la marca puede cambiar (2026-11-15)
# código de galería → (día, hora) Ecuador. Huecos libres de la cola de 321 revisados el 11-nov.
TURNOS = {"321-45": (12, "13:30"), "321-39": (12, "16:30"), "321-41": (12, "18:15"), "321-35": (13, "09:15"), "321-44": (13, "13:15"),
          "321-40": (13, "18:30"), "321-42": (14, "09:30"), "321-38": (14, "16:30"), "321-36": (15, "09:30"), "321-37": (15, "16:30"),
          # opciones adicionales con Byron en obra (Byron, 2026-11-11: «Las cuatro»)
          "321-47": (13, "16:30"), "321-46": (14, "18:30"), "321-49": (15, "13:45"), "321-48": (15, "18:15")}


def main():
    aplicar = "--aplicar" in sys.argv
    piezas = json.loads((RAIZ / "321" / "ola4" / "ola4.json").read_text(encoding="utf-8"))
    f = next(m for m in C.get(f"{URL}/rest/v1/estudio_biblioteca", params={"select": "id,nombre,contenido", "tipo": "eq.marca", "id": f"eq.{MARCA_321}"}).json())
    red, wa = f["contenido"]["redes"], f["contenido"]["identidad"]["whatsapp"]
    ya = {x["c"] for x in C.get(f"{URL}/rest/v1/{T}", params={"select": "c:parametros->>codigo_pieza", "parametros->>fuente": "eq.anuncios-321"}).json()}
    ahora = datetime.now(timezone.utc).isoformat()
    filas = []
    for n, p in enumerate(piezas):
        cod = f"321-{35 + n}"
        if cod not in TURNOS or p["id"] in ya:
            continue
        dia, hora = TURNOS[cod]
        h = datetime(2026, 11, dia, int(hora[:2]), int(hora[3:]), tzinfo=EC)
        falta = [u for u in p["urls"] if C.head(u).status_code != 200]
        print(f"{cod} {p['id']:18} {h:%d-%b %H:%M} {len(p['urls'])} imagen(es) {p['palabra']}" + (f" ✗ faltan {len(falta)}" if falta else ""))
        if falta:
            return
        filas.append({
            "origen": "manual", "linea": "marca_personal", "tipo": "carrusel" if len(p["urls"]) > 1 else "post", "propiedad_source": "marca_personal",
            "propiedad_id": "marca_personal", "propiedad_nombre": f["nombre"], "caption": f"{p['texto'].strip()}\n\nWhatsApp: wa.me/{wa}",
            "media_urls": p["urls"], "plataformas": ["instagram", "facebook"], "requiere_aprobacion": True, "empresa_id": EMPRESA,
            "estado": "pendiente", "fecha_programada": h.astimezone(timezone.utc).isoformat(), "aprobado_at": ahora, "intentos": 0,
            "parametros": {"cuenta_ig": red["ig_id"], "pagina_id": red["pagina_id"], "marca_id": f["id"], "codigo_pieza": p["id"], "codigo_galeria": cod,
                           "fuente": "anuncios-321", "ola": "4", "palabra_clave": p["palabra"],
                           "entregable": {"id": "whatsapp", "tipo": "whatsapp", "nombre": f"Conversación con {f['nombre']} por WhatsApp", "url": f"https://wa.me/{wa}?text={p['palabra']}"},
                           "etiquetas": ["organico", "anuncio", "black-friday-2026", "ola-4"],
                           "nota": "Ola 4 de anuncios: filtro orgánico antes de pautar (orden de Byron, 2026-11-11). A las 72 h se mide contra la mediana de la cuenta."}})
    print(f"total {len(filas)}")
    if aplicar and filas:
        C.post(f"{URL}/rest/v1/{T}", json=filas).raise_for_status()   # una sola escritura en lote (regla H)
        print("hecho")


if __name__ == "__main__":
    main()
