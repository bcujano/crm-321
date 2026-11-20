"""Arma un reel vertical 1080x1920 de una propiedad: fotos o clips + voz + subtítulos palabra por palabra.

Uso:
    python armar_reel.py guion.json carpeta_de_fotos salida.mp4 [--voz es-EC-AndreaNeural] [--plantilla clara|elegante|ficha]
                         [--audios carpeta_con_01.mp3_02.mp3...] [--musica pista.mp3] [--sin-precio]

Necesita: Python 3.10+, ffmpeg en el PATH y, para la voz gratis, `pip install edge-tts`.
guion.json: {"gancho": "...", "escenas": ["...", "..."], "cierre": "...", "precio": "...", "lugar": "...", "contacto": "..."}
Licencia de uso personal: ver Licencia.txt. No se revende ni se redistribuye.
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

W, H, FPS, FUNDIDO = 1080, 1920, 30, 0.4
EXT_FOTO = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}
EXT_VIDEO = {".mp4", ".mov", ".m4v", ".webm", ".mkv"}

PLANTILLAS = {
    # fuente, tamaño, color, color de la palabra que suena (ASS = &HBBGGRR&), borde, caja
    "clara": dict(fuente="Arial Black", tam=78, color="&HFFFFFF&", activa="&H3FD2FF&", borde=7, caja=False, mayus=True, y=1330),
    "elegante": dict(fuente="Georgia", tam=74, color="&HE3EFF5&", activa="&H8BC9E9&", borde=3, caja=False, mayus=False, y=1520),
    "ficha": dict(fuente="Segoe UI Black", tam=64, color="&H1B1D1D&", activa="&H4A5F1F&", borde=0, caja=True, mayus=False, y=1330),
}


def ffmpeg(*args: str) -> None:
    r = subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *args], capture_output=True, text=True)
    if r.returncode:
        raise SystemExit(f"ffmpeg falló: {r.stderr.strip()[-800:]}")


def duracion(ruta: Path) -> float:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(ruta)], capture_output=True, text=True)
    return float(r.stdout.strip() or 0)


async def voz_edge(texto: str, voz: str, destino: Path) -> list[tuple[str, float, float]]:
    """Voz gratis (servicio de lectura en voz alta de Microsoft Edge). Devuelve cada palabra con su inicio y fin en segundos."""
    import edge_tts  # noqa: PLC0415

    com = edge_tts.Communicate(texto, voz, rate="+6%", boundary="WordBoundary")
    marcas: list[tuple[str, float, float]] = []
    with destino.open("wb") as f:
        async for trozo in com.stream():
            if trozo["type"] == "audio":
                f.write(trozo["data"])
            elif trozo["type"] == "WordBoundary":
                ini = trozo["offset"] / 1e7
                marcas.append((trozo["text"], ini, ini + trozo["duration"] / 1e7))
    return marcas


def repartir(texto: str, dur: float) -> list[tuple[str, float, float]]:
    """Sin marcas de la voz (audio propio): las palabras se reparten por su largo."""
    ps = texto.split()
    pesos = [len(p) + 2 for p in ps]
    total, acc, out = sum(pesos) or 1, 0, []
    for p, w in zip(ps, pesos):
        out.append((p, dur * acc / total, dur * (acc + w) / total))
        acc += w
    return out


def a_ass_tiempo(s: float) -> str:
    s = max(0.0, s)
    return f"{int(s // 3600)}:{int(s % 3600 // 60):02d}:{s % 60:05.2f}"


def limpiar(t: str) -> str:
    return t.replace("{", "(").replace("}", ")").replace("\n", " ")


def grupos(marcas: list[tuple[str, float, float]]) -> list[list[tuple[str, float, float]]]:
    out, g = [], []
    for m in marcas:
        if g and (len(g) >= 4 or len(" ".join(x[0] for x in g)) + len(m[0]) > 24):
            out.append(g)
            g = []
        g.append(m)
        if re.search(r"[.,;:!?]$", m[0]) and len(g) >= 2:
            out.append(g)
            g = []
    if g:
        out.append(g)
    return out


def subtitulos(escenas: list[dict], datos: dict, pl: dict, total: float, con_precio: bool) -> str:
    # Con caja (BorderStyle 3), libass pinta la caja con el color del borde: blanco y con margen. Sin caja, borde oscuro semitransparente.
    caja = "3" if pl["caja"] else "1"
    borde_color = "&H10FFFFFF&" if pl["caja"] else ("&H00000000&" if pl["mayus"] else "&H60000000&")
    borde = 18 if pl["caja"] else pl["borde"]
    fondo = "&H80000000&"
    estilos = [
        f"Style: Sub,{pl['fuente']},{pl['tam']},{pl['color']},&H000000FF&,{borde_color},{fondo},-1,0,0,0,100,100,0,0,{caja},{borde},0,2,80,80,{H - pl['y']},1",
        f"Style: Gancho,{pl['fuente']},84,&H111111&,&H000000FF&,&H00FFFFFF&,&H00FFFFFF&,-1,0,0,0,100,100,0,0,3,26,0,5,90,90,0,1",
        f"Style: Cierre,{pl['fuente']},64,&HFFFFFF&,&H000000FF&,&H00000000&,&H00000000&,-1,0,0,0,100,100,0,0,1,0,0,5,90,90,0,1",
        f"Style: Precio,{pl['fuente']},140,&HFFFFFF&,&H000000FF&,&H00000000&,&H00000000&,-1,0,0,0,100,100,0,0,1,0,0,5,60,60,0,1",
        "Style: Velo,Arial,10,&H000000&,&H000000FF&,&H00000000&,&H00000000&,0,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1",
    ]
    ev: list[str] = []
    for e in escenas:
        if e["tipo"] == "gancho":
            ev.append(f"Dialogue: 2,{a_ass_tiempo(e['ini'])},{a_ass_tiempo(e['fin'])},Gancho,,0,0,0,,{{\\pos(540,560)\\fad(150,150)}}{limpiar(e['texto'])}")
            continue
        if e["tipo"] == "cierre":
            ini, fin = e["ini"], total
            ev.append(f"Dialogue: 0,{a_ass_tiempo(ini)},{a_ass_tiempo(fin)},Velo,,0,0,0,,{{\\an7\\pos(0,0)\\1a&H40&\\fad(400,0)\\p1}}m 0 0 l {W} 0 {W} {H} 0 {H}{{\\p0}}")
            ev.append(f"Dialogue: 1,{a_ass_tiempo(ini)},{a_ass_tiempo(fin)},Cierre,,0,0,0,,{{\\pos(540,420)\\fad(400,0)}}{limpiar(e['texto'])}")
            y = 760
            if con_precio and datos.get("precio"):
                ev.append(f"Dialogue: 1,{a_ass_tiempo(ini)},{a_ass_tiempo(fin)},Precio,,0,0,0,,{{\\pos(540,{y})\\fad(400,0)}}{limpiar(datos['precio'])}")
                y += 150
            if datos.get("lugar"):
                ev.append(f"Dialogue: 1,{a_ass_tiempo(ini)},{a_ass_tiempo(fin)},Cierre,,0,0,0,,{{\\pos(540,{y})\\fad(400,0)\\fs62}}{limpiar(datos['lugar'])}")
                y += 120
            if datos.get("contacto"):
                ev.append(f"Dialogue: 1,{a_ass_tiempo(ini)},{a_ass_tiempo(fin)},Gancho,,0,0,0,,{{\\pos(540,{y + 40})\\fad(400,0)\\fs54}}{limpiar(datos['contacto'])}")
            continue
        if pl is PLANTILLAS["ficha"] and (datos.get("precio") or datos.get("lugar")):
            etiqueta = " · ".join(x for x in [datos.get("precio"), datos.get("lugar")] if x)
            ev.append(f"Dialogue: 1,{a_ass_tiempo(e['ini'])},{a_ass_tiempo(e['fin'])},Gancho,,0,0,0,,{{\\an7\\pos(70,120)\\fs48\\1c&HFFFFFF&\\3c&H4A5F1F&\\4c&H4A5F1F&}}{limpiar(etiqueta)}")
        gs = grupos(e["marcas"])
        for n_g, g in enumerate(gs):
            # El grupo termina cuando empieza el siguiente: nunca dos líneas a la vez.
            tope = gs[n_g + 1][0][1] if n_g + 1 < len(gs) else None
            for k, (_, a, b) in enumerate(g):
                fin = g[k + 1][1] if k + 1 < len(g) else (min(b + 0.05, tope) if tope is not None else b + 0.05)
                partes = []
                for j, (p, _, _) in enumerate(g):
                    p = limpiar(p.upper() if pl["mayus"] else p)
                    partes.append(f"{{\\1c{pl['activa']}}}{p}{{\\1c{pl['color']}}}" if j == k else p)
                ev.append(f"Dialogue: 1,{a_ass_tiempo(e['ini'] + a)},{a_ass_tiempo(e['ini'] + fin)},Sub,,0,0,0,,{' '.join(partes)}")
    return "\n".join([
        "[Script Info]", "ScriptType: v4.00+", f"PlayResX: {W}", f"PlayResY: {H}", "WrapStyle: 0", "",
        "[V4+ Styles]",
        "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
        *estilos, "", "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text", *ev, "",
    ])


def clip(medio: Path, dur: float, i: int, destino: Path) -> None:
    """Un trozo 1080x1920 de la duración exacta: foto con movimiento lento, o clip recortado."""
    marcos = max(2, round(dur * FPS))
    if medio.suffix.lower() in EXT_VIDEO:
        ffmpeg("-stream_loop", "-1", "-i", str(medio), "-t", f"{dur:.3f}", "-an",
               "-vf", f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},fps={FPS},setsar=1,format=yuv420p",
               "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", str(destino))
        return
    acercar = i % 2 == 0
    z = f"1.04+0.10*on/{marcos}" if acercar else f"1.14-0.10*on/{marcos}"
    x = ["iw/2-(iw/zoom/2)", "iw/2-(iw/zoom/2)+(on/{m}-0.5)*40", "iw/2-(iw/zoom/2)", "iw/2-(iw/zoom/2)-(on/{m}-0.5)*40"][i % 4].format(m=marcos)
    ffmpeg("-loop", "1", "-i", str(medio), "-frames:v", str(marcos),
           "-vf", f"scale={W * 2}:{H * 2}:force_original_aspect_ratio=increase,crop={W * 2}:{H * 2},"
                  f"zoompan=z='{z}':x='{x}':y='ih/2-(ih/zoom/2)':d=1:s={W}x{H}:fps={FPS},setsar=1,format=yuv420p",
           "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", str(destino))


def main() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(description="Arma un reel inmobiliario vertical.")
    ap.add_argument("guion")
    ap.add_argument("fotos")
    ap.add_argument("salida")
    ap.add_argument("--voz", default="es-MX-DaliaNeural")
    ap.add_argument("--plantilla", default="clara", choices=list(PLANTILLAS))
    ap.add_argument("--audios", help="carpeta con tu voz grabada: 01.mp3, 02.mp3… una por escena (gancho, escenas, cierre)")
    ap.add_argument("--musica")
    ap.add_argument("--volumen-musica", type=float, default=0.12)
    ap.add_argument("--sin-precio", action="store_true")
    a = ap.parse_args()
    if not shutil.which("ffmpeg"):
        raise SystemExit("Falta ffmpeg. En Windows: winget install Gyan.FFmpeg · en Mac: brew install ffmpeg")

    datos = json.loads(Path(a.guion).read_text(encoding="utf-8"))
    escenas = ([{"tipo": "gancho", "texto": datos["gancho"]}] if datos.get("gancho") else []) + \
              [{"tipo": "escena", "texto": t} for t in datos.get("escenas", [])] + \
              ([{"tipo": "cierre", "texto": datos["cierre"]}] if datos.get("cierre") else [])
    if len(escenas) < 2 or len(escenas) > 14:
        raise SystemExit("El guion debe tener entre 2 y 14 escenas (gancho, escenas y cierre).")
    medios = sorted(p for p in Path(a.fotos).iterdir() if p.suffix.lower() in EXT_FOTO | EXT_VIDEO)
    if not medios:
        raise SystemExit(f"No hay fotos ni videos en {a.fotos}")
    propios = sorted(Path(a.audios).iterdir()) if a.audios else []
    if a.audios and len(propios) < len(escenas):
        raise SystemExit(f"Hay {len(escenas)} escenas y solo {len(propios)} audios en {a.audios}.")

    pl = PLANTILLAS[a.plantilla]
    with tempfile.TemporaryDirectory() as tmp:
        tmp_p = Path(tmp)
        # 1. Voz de cada escena y su duración
        t = 0.0
        for i, e in enumerate(escenas):
            mp3 = tmp_p / f"voz{i:02d}.mp3"
            if propios:
                shutil.copy(propios[i], mp3)
                d = duracion(mp3)
                e["marcas"] = repartir(e["texto"], d)
            else:
                e["marcas"] = asyncio.run(voz_edge(e["texto"], a.voz, mp3))
                d = duracion(mp3)
                if not e["marcas"]:
                    e["marcas"] = repartir(e["texto"], d)
            e["voz"], e["dur"] = mp3, d + (0.3 if i < len(escenas) - 1 else 1.8)
            e["ini"], e["fin"] = t, t + e["dur"]
            t += e["dur"]
        total = t
        print(f"Voz lista: {len(escenas)} escenas, {total:.1f} s")

        # 2. Video de cada escena (con un poco de margen para el fundido) y unión con fundidos
        partes = []
        for i, e in enumerate(escenas):
            p = tmp_p / f"v{i:02d}.mp4"
            clip(medios[i % len(medios)], e["dur"] + (FUNDIDO if i < len(escenas) - 1 else 0), i, p)
            partes.append(p)
        entradas, filtro, prev, off = [], [], "[0:v]", 0.0
        for p in partes:
            entradas += ["-i", str(p)]
        for i in range(1, len(partes)):
            off += escenas[i - 1]["dur"]
            filtro.append(f"{prev}[{i}:v]xfade=transition=fade:duration={FUNDIDO}:offset={off:.3f}[x{i}]")
            prev = f"[x{i}]"
        ass = tmp_p / "subs.ass"
        ass.write_text(subtitulos(escenas, datos, pl, total, not a.sin_precio), encoding="utf-8")
        filtro.append(f"{prev}subtitles=subs.ass,format=yuv420p[v]")
        mudo = tmp_p / "mudo.mp4"
        r = subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *entradas, "-filter_complex", ";".join(filtro),
                            "-map", "[v]", "-t", f"{total:.3f}", "-c:v", "libx264", "-preset", "medium", "-crf", "19", str(mudo)],
                           cwd=tmp_p, capture_output=True, text=True)
        if r.returncode:
            raise SystemExit(f"ffmpeg falló al unir: {r.stderr.strip()[-800:]}")

        # 3. Audio: cada voz en su momento + música baja
        ent, mezcla = [], []
        for i, e in enumerate(escenas):
            ent += ["-i", str(e["voz"])]
            ms = int(e["ini"] * 1000)
            mezcla.append(f"[{i + 1}:a]aresample=48000,adelay={ms}|{ms}[a{i}]")
        n = len(escenas)
        voces = "".join(f"[a{i}]" for i in range(n))
        if a.musica:
            ent += ["-stream_loop", "-1", "-i", a.musica]
            mezcla.append(f"[{n + 1}:a]aresample=48000,volume={a.volumen_musica},atrim=0:{total:.3f}[m]")
            mezcla.append(f"{voces}[m]amix=inputs={n + 1}:normalize=0:duration=longest,loudnorm=I=-15:TP=-1.5[au]")
        else:
            mezcla.append(f"{voces}amix=inputs={n}:normalize=0:duration=longest,loudnorm=I=-15:TP=-1.5[au]")
        ffmpeg("-i", str(mudo), *ent, "-filter_complex", ";".join(mezcla), "-map", "0:v", "-map", "[au]",
               "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-t", f"{total:.3f}", "-movflags", "+faststart", str(Path(a.salida).resolve()))
    print(f"Listo: {a.salida} ({total:.1f} s, 1080x1920)")


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        sys.exit(1)
