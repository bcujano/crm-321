"""Graba la voz de cada plano y mide cuándo suena cada palabra. De aquí salen los tiempos de todo el reel.

Uso:
    python voz.py guion.json [--voz Kore] [--salida .]

guion.json:
    {"voz": "Kore", "tono": "", "pronunciacion": "Marca=cómo se dice;Otra=…",
     "escenas": [{"id": "s0", "texto": "Pagas setecientos cincuenta de arriendo. ¿Y qué es tuyo?", "pausa_antes": 0.0},
                 {"id": "s1", "texto": "", "dur": 1.2}]}          # sin texto = plano sin voz, con su duración

Voz de Gemini con TU llave de Google (variable GEMINI_API_KEY, gratis en aistudio.google.com/apikey).
Sin llave cae a la voz gratis de Microsoft Edge (pip install edge-tts), que suena menos natural.

Escribe assets/voz/<id>.wav y voz.json: para cada plano `ini`/`fin` (segundos del reel), la duración de la voz y cada palabra con su
inicio y fin. El reel se escribe DESPUÉS de esto, con esos tiempos.
"""
from __future__ import annotations

import argparse
import asyncio
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
import sintetizador as A  # noqa: E402


def marcas_por_energia(texto: str, audio: np.ndarray) -> list[dict]:
    """Gemini no entrega marcas por palabra: se mide dónde suena la voz y se reparten las palabras por su largo (con más peso tras una pausa)."""
    palabras = texto.split()
    if not palabras:
        return []
    env = np.convolve(np.abs(audio), np.ones(int(0.02 * A.SR)) / int(0.02 * A.SR), mode="same")
    umbral = max(1e-4, float(np.percentile(env, 95)) * 0.12)
    suena = np.where(env > umbral)[0]
    ini, fin = (suena[0] / A.SR, suena[-1] / A.SR) if len(suena) else (0.0, len(audio) / A.SR)
    pesos = [len(re.sub(r"\W", "", p)) + 2 + (3 if re.search(r"[.,;:?!]$", p) else 0) for p in palabras]
    k, t, out = (fin - ini) / sum(pesos), ini, []
    for p, w in zip(palabras, pesos):
        out.append({"p": p, "ini": round(t, 3), "fin": round(t + w * k, 3)})
        t += w * k
    return out


async def voz_edge(texto: str, voz: str, destino: Path) -> list[dict]:
    import edge_tts  # noqa: PLC0415
    com = edge_tts.Communicate(texto, voz, rate="+6%", boundary="WordBoundary")
    marcas: list[dict] = []
    with destino.open("wb") as f:
        async for trozo in com.stream():
            if trozo["type"] == "audio":
                f.write(trozo["data"])
            elif trozo["type"] == "WordBoundary":
                ini = trozo["offset"] / 1e7
                marcas.append({"p": trozo["text"], "ini": round(ini, 3), "fin": round(ini + trozo["duration"] / 1e7, 3)})
    return marcas


def main() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(description="Voz por plano y tiempos por palabra.")
    ap.add_argument("guion")
    ap.add_argument("--voz", default="")
    ap.add_argument("--voz-edge", default="es-MX-DaliaNeural")
    ap.add_argument("--salida", default="", help="carpeta del proyecto (por defecto, la del guion)")
    a = ap.parse_args()
    g = json.loads(Path(a.guion).read_text(encoding="utf-8"))
    salida = Path(a.salida).resolve() if a.salida else Path(a.guion).resolve().parent
    (salida / "assets" / "voz").mkdir(parents=True, exist_ok=True)
    voz = a.voz or g.get("voz") or "Kore"
    usa_gemini = bool(A.clave_google())
    print(("Voz de Gemini (" + voz + ") con tu llave de Google…") if usa_gemini else "No hay GEMINI_API_KEY: voz gratis de Edge (menos natural). Con tu llave de Google suena mucho mejor.")
    ff = shutil.which("ffmpeg") or "ffmpeg"
    reloj, out, usadas_edge = 0.0, [], 0
    # Todo el guion en UNA sola toma: gasta un pedido de tu llave por reel (no uno por plano) y la voz suena pareja.
    tomas: dict[str, np.ndarray] = {}
    if usa_gemini:
        con_texto = [(e["id"], A.pronunciar(str(e.get("texto", "")), g.get("pronunciacion", ""))) for e in g["escenas"]]
        con_texto = [(i, t) for i, t in con_texto if t.strip()]
        w = A.voz_gemini("\n\n".join(t for _, t in con_texto), voz, f"{g.get('tono', '')} {A.PAUSAS}")
        if w:
            trozos = A.partir_toma(A.leer_wav(w), [t for _, t in con_texto])
            for (i, _), trozo in zip(con_texto, trozos):
                crudo = A._a_wav((np.clip(trozo, -1, 1) * 32767).astype(np.int16).tobytes())
                tomas[i] = A.leer_wav(A.sanear(crudo))
    for e in g["escenas"]:
        reloj += float(e.get("pausa_antes", 0.0))
        texto = A.pronunciar(str(e.get("texto", "")), g.get("pronunciacion", ""))
        wav = salida / "assets" / "voz" / f"{e['id']}.wav"
        if not texto.strip():
            dur = float(e.get("dur", 2.0))
            out.append({"id": e["id"], "texto": "", "ini": round(reloj, 3), "dur": dur, "fin": round(reloj + dur, 3), "palabras": []})
            reloj += dur
            continue
        marcas = None
        audio = tomas.get(e["id"])
        if audio is not None:
            A.guardar_wav(audio, wav)
        if audio is None:
            with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as td:
                mp3 = Path(td) / "v.mp3"
                marcas = asyncio.run(voz_edge(texto, a.voz_edge, mp3))
                subprocess.run([ff, "-y", "-loglevel", "error", "-i", str(mp3), "-ar", str(A.SR), "-ac", "1", "-c:a", "pcm_s16le", str(wav)], check=True)
                audio = A.leer_wav(wav.read_bytes())
            usadas_edge += 1
        if marcas is None:
            marcas = marcas_por_energia(texto, audio)
        if marcas:   # la voz deja medio segundo de silencio al final: se recorta para que el reel no se alargue
            audio = audio[: int((marcas[-1]["fin"] + 0.18) * A.SR)]
            A.guardar_wav(audio, wav)
        dur = len(audio) / A.SR
        # las palabras del guion original (con tildes y signos) en el lugar de las que devolvió la voz
        orig = str(e["texto"]).split()
        pal = [{"p": (orig[k] if len(orig) == len(marcas) else m["p"]), "ini": round(reloj + m["ini"], 3), "fin": round(reloj + m["fin"], 3)} for k, m in enumerate(marcas)]
        out.append({"id": e["id"], "texto": e["texto"], "ini": round(reloj, 3), "dur": round(dur, 3), "fin": round(reloj + dur, 3), "palabras": pal})
        reloj += dur + 0.12
    res = {"voz": voz if usa_gemini and not usadas_edge else a.voz_edge, "motor": "gemini" if usa_gemini and not usadas_edge else "edge", "total_voz": round(reloj, 3), "escenas": out}
    (salida / "voz.json").write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"Listo: voz.json ({len(out)} planos, {reloj:.1f} s de voz, motor {res['motor']}). Escribe el reel con estos tiempos.")
    for o in out:
        print(f"  {o['id']:>4}  {o['ini']:6.2f}–{o['fin']:6.2f}  {o['texto'][:60]}")


if __name__ == "__main__":
    main()
