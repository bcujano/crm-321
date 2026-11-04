"""Black Friday de cargotectura: cuántas RESERVAS PAGADAS trajo cada pieza, cada palabra clave y cada anuncio.

Byron (2026-11-03): «solo la reserva o compra es evento exitoso, chat a wtpp no». Por eso aquí manda la reserva pagada; los leads se
muestran solo como contexto. Cuentas:
  reserva pagada = cobro tipo «reserva», catálogo RESERVA_CARGOTECTURA, estado «pagado», pagado desde el 3-nov-2026 (un reembolso no cuenta).
  pieza          = leads.pieza_codigo (primera pieza del lead: código C-…/R-… que lleva el privado o el enlace) → la pieza de la campaña.
  palabra        = parametros.palabra_clave de esa pieza.
  anuncio        = leads.anuncio_id (lo guarda el agente cuando el lead llega desde un anuncio a WhatsApp).
Las historias no llevan código de pieza: lo que llega por ellas aparece como «sin pieza».

  C:\\dev\\postpro-321\\.venv\\Scripts\\python.exe scripts/redes/black-friday-2026/medir.py
El informe también queda en Storage: ai-generated-ads/campanas/black-friday-2026/resultados.md
"""
from __future__ import annotations

import datetime as dt
import os
from collections import defaultdict
from pathlib import Path

import httpx

CAMPANA = "black-friday-2026"
DESDE = "2026-11-03T00:00:00-05:00"
EC = dt.timezone(dt.timedelta(hours=-5))


def env() -> dict:
    ruta = Path(os.environ.get("CRM_ENV", r"C:\dev\crm-321\.env.local"))
    return {k: v.strip().strip('"') for k, _, v in (l.partition("=") for l in ruta.read_text(encoding="utf-8").splitlines()) if v and not k.startswith("#")}


def usd(n: float) -> str:
    return "$" + f"{round(n):,}".replace(",", ".")


def main() -> int:
    v = env()
    url, k = v["NEXT_PUBLIC_SUPABASE_URL"], v["SUPABASE_SERVICE_ROLE_KEY"]
    h = {"apikey": k, "Authorization": f"Bearer {k}"}
    c = httpx.Client(timeout=60)
    get = lambda p: c.get(f"{url}/rest/v1/{p}", headers=h).raise_for_status().json()  # noqa: E731

    piezas = get(f"publicaciones_programadas?select=id,tipo,estado,fecha_programada,propiedad_nombre,parametros&parametros->>campana=eq.{CAMPANA}&tipo=neq.story")
    por_codigo = {p["parametros"].get("codigo_pieza"): p for p in piezas if p["parametros"].get("codigo_pieza")}
    cobros = get("cobros?select=id,lead_id,monto,estado,pagado_at,fuente&tipo=eq.reserva&codigo_catalogo=eq.RESERVA_CARGOTECTURA"
                 f"&estado=eq.pagado&pagado_at=gte.{DESDE}")
    ids = sorted({x["lead_id"] for x in cobros if x["lead_id"]})
    leads = {l["id"]: l for l in (get(f"leads?select=id,pieza_codigo,anuncio_id&id=in.({','.join(ids)})") if ids else [])}
    # Contexto (no éxito): leads que llegaron por cada pieza de la campaña.
    codigos = ",".join(por_codigo)
    leads_pieza = get(f"leads?select=id,pieza_codigo&pieza_codigo=in.({codigos})") if codigos else []

    por_pieza, por_palabra, por_anuncio = defaultdict(lambda: [0, 0.0]), defaultdict(lambda: [0, 0.0]), defaultdict(lambda: [0, 0.0])
    sin_origen = [0, 0.0]
    for x in cobros:
        lead = leads.get(x["lead_id"]) or {}
        pz = por_codigo.get(lead.get("pieza_codigo"))
        destino = []
        if pz:
            destino += [por_pieza[pz["id"]], por_palabra[pz["parametros"].get("palabra_clave", "?")]]
        if lead.get("anuncio_id"):
            destino.append(por_anuncio[lead["anuncio_id"]])
        for d in destino or [sin_origen]:
            d[0] += 1
            d[1] += float(x["monto"] or 0)
    llegaron = defaultdict(int)
    for l in leads_pieza:
        llegaron[l["pieza_codigo"]] += 1

    ahora = dt.datetime.now(EC)
    L = [f"# Black Friday de cargotectura · reservas pagadas · {ahora:%Y-%m-%d %H:%M} (Ecuador)", "",
         f"**Reservas pagadas desde el 3-nov:** {len(cobros)} · {usd(sum(float(x['monto'] or 0) for x in cobros))}. "
         "El éxito es la reserva pagada; los leads son solo contexto.", "", "## Por palabra clave", "| Palabra | Reservas | Monto |", "|---|---|---|"]
    for pal, (n, m) in sorted(por_palabra.items(), key=lambda kv: -kv[1][0]):
        L.append(f"| {pal} | {n} | {usd(m)} |")
    if not por_palabra:
        L.append("| (ninguna todavía) | 0 | $0 |")
    L += ["", "## Por pieza", "| Día | Pieza | Palabra | Código | Estado | Leads | Reservas |", "|---|---|---|---|---|---|---|"]
    for p in sorted(piezas, key=lambda p: p["fecha_programada"]):
        pr = p["parametros"]
        n, _ = por_pieza.get(p["id"], (0, 0))
        dia = dt.datetime.fromisoformat(p["fecha_programada"]).astimezone(EC)
        L.append(f"| {dia:%d/%m} | {p['tipo']} | {pr.get('palabra_clave', '')} | {pr.get('codigo_pieza', '')} | {p['estado']} | "
                 f"{llegaron.get(pr.get('codigo_pieza'), 0)} | {n} |")
    L += ["", "## Por anuncio de Meta (id del anuncio en el lead)", "| Anuncio | Reservas | Monto |", "|---|---|---|"]
    L += [f"| {a} | {n} | {usd(m)} |" for a, (n, m) in por_anuncio.items()] or ["| (ninguno todavía) | 0 | $0 |"]
    L += ["", f"Reservas sin pieza ni anuncio (llegaron por otro camino o por una historia): {sin_origen[0]} · {usd(sin_origen[1])}."]
    texto = "\n".join(L) + "\n"
    print(texto)
    c.post(f"{url}/storage/v1/object/ai-generated-ads/campanas/{CAMPANA}/resultados.md",
           headers={**h, "Content-Type": "text/markdown; charset=utf-8", "x-upsert": "true"}, content=texto.encode("utf-8"))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
