"""Audio de los 6 reels de la ola 2 (Byron, 2026-11-09, vía la madre ADS: «está sin audio»). La imagen no se toca: se le pone voz, música,
efectos y ambiente real a cada MP4 de salida/. Si la voz no cabe, se congela el último cuadro (nunca se acelera la voz).

- Voz: OpenAI (`estudio_audio._openai_wav`, voz masculina cálida «ash»). Gemini está sin cuota y la voz local (Chatterbox) es solo de la
  sesión de Byron. Una toma por reel, saneada (`sanear`) y con `pronunciar` (321 = «tres dos uno»). Cifras escritas en letras, las mismas
  del reel o del catálogo.
- Música y efectos: `musica` / `mezclar` del estudio (la música baja cuando habla). Ambiente real del banco de sonidos (Sonniss GDC,
  royalty-free, sin atribución): bosque, obra y olas.
Llave: C:\\dev\\postpro-321\\.env.local (se carga al entorno, nunca se imprime).

Uso: C:\\dev\\postpro-321\\.venv\\Scripts\\python.exe scripts/anuncios/321/ola2/audio.py [--solo o2-horno]
"""
from __future__ import annotations

import argparse
import io
import os
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

POSTPRO = Path(r"C:\dev\postpro-321")
for k, _, v in (l.partition("=") for l in (POSTPRO / ".env.local").read_text(encoding="utf-8").splitlines()):
    if k and v and not k.startswith("#") and k not in os.environ:
        os.environ[k.strip()] = v.strip().strip('"')
sys.path.insert(0, str(POSTPRO))
from motor import banco_sonidos, estudio_audio as ea  # noqa: E402
from motor.reel_factory import SR, _leer_wav  # noqa: E402

AQUI = Path(__file__).resolve().parent
SALIDA = AQUI / "salida"
TMP = Path(r"C:\Users\Byron David\hf-ola2-321\audio")
BANCO = Path(r"C:\Users\Byron David\estudio-sonidos\sonniss-gdc2026")
AMB = {
    "bosque": BANCO / "344 Audio - East Coast America Vol. 1" / "AMBSubn_Ambience, Forest Crickets, Birds, Connecticut 02_344 Audio_East Coast America.wav",
    "obra": BANCO / "Epic Stock Media - Public Spaces - Urban Life Exteriors" / "AMBCnst_Baltimore Construction Streetside Heavy Machinery And Jakchammers 01_ESM_CPS.wav",
    "olas": BANCO / "Just Sound Effects - Rocky Coast of Norway" / "WATRWave_Medium Waves at Pebble Beach_JSE_RCoN_Stereo.wav",
}
TONO = ("Voz masculina cálida y cercana, de alguien que construye y sabe de lo que habla, contándoselo a un amigo. Ritmo natural y ágil de conversación, "
        "sin pausas largas, nada de locutor de radio ni de anuncio.")

# id → (duración del video, inicio de la voz, guion hablado, estilo de música, ambiente, ganancia del ambiente, efectos [(s, nombre, vol)])
REELS = {
    "o2-semanas": (16, 0.3, "¿Una suite de lujo en cinco semanas? Sí. Cuatro en fábrica y una de instalación, con tu terreno listo. "
                   "En Quito y los valles, con Black Friday, queda en treinta y cuatro mil cuatrocientos noventa y nueve dólares, más el IVA. "
                   "Escríbenos SEMANAS y te mandamos tu cronograma.",
                   "chill", "bosque", 0.22, [(2.2 + i * 1.4, "tick", 0.5) for i in range(5)] + [(10.2, "ding", 0.35)]),
    "o2-valle": (18, 0.4, "Imagínate despertar con esta vista. Todos los días. Una casa de lujo de sesenta metros, con dos dormitorios y "
                 "dos baños, para tu terreno en Quito o los valles: cuarenta mil ochocientos nueve dólares, más el IVA. "
                 "Escríbenos VALLE y te mandamos el precio para tu terreno.",
                 "chill", "bosque", 0.28, [(8.0, "whoosh", 0.35)]),
    "o2-llave": (18, 0.3, "Este es Byron Cujano, el CEO de 321, en la obra. Con el maestro, con los planos, revisando cada avance. "
                 "Así se construyó Le Paysage. Tu casa, llave en mano, con el mismo equipo: construcción de lujo desde mil cien dólares "
                 "el metro cuadrado, más el IVA. Escríbenos la palabra llave por WhatsApp y te mandamos el cotizador.",
                 "epico", "obra", 0.16, [(3.4 * i, "whoosh", 0.25) for i in range(1, 5)]),
    "o2-horno": (27, 0.2, "Ese techo encima del techo no está de adorno. Mira: un contenedor solo, al sol de la Costa, es un horno. "
                 "Primero, pintura de techo frío, que devuelve el sol. Después, una segunda cubierta que le da sombra, y el aire corre por debajo. "
                 "Adentro, espuma pegada a la chapa, para que no se condense nada. La casa va elevada sesenta centímetros, lejos de la humedad. "
                 "Y con ventanas altas, el aire caliente se va solo. Si tu casa contenedor es un horno, le falta esto. "
                 "¿Has entrado a una así? Escríbenos la palabra horno por WhatsApp y te contamos cómo la hacemos.",
                 "suspenso", "olas", 0.18, [(t, "pop", 0.45) for t in (3.2, 6.2, 9.2, 12.2, 15.2, 18.2)] + [(21.2, "ding", 0.35)]),
    "o2-valor": (27, 0.2, "Tu casa tiene un precio emocional y un valor de mercado. Y solo uno la vende. ¿Cómo se calcula el valor? "
                 "Primero, no todos los metros valen igual: la sala no pesa lo mismo que el balcón. Después, se compara con casas parecidas "
                 "que se vendieron, no con las que siguen publicadas. Se mira cuánto costaría hacerla hoy, menos el desgaste. Y se ajusta por "
                 "demanda, crédito y tiempo de venta. Con el precio emocional, la casa pasa meses publicada… y se termina bajando igual. Escríbenos la palabra valor por WhatsApp y te ayudamos con el tuyo. "
                 "",
                 "chill", None, 0.0, [(t, "click", 0.4) for t in (4.4, 8.6, 12.8, 17.0)]),
    "o2-sol": (16, 12.3, "Constructor, CEO… y en el sol. Escríbenos SOL.",
               "chill", "obra", 0.45, []),
}


CONGELA = {"o2-sol"}


def a_np(wav: Path) -> np.ndarray:
    return _leer_wav(wav.read_bytes())


def a_wav(y: np.ndarray, ruta: Path) -> None:
    pcm = (np.clip(y, -1, 1) * 32767).astype(np.int16)
    with wave.open(str(ruta), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())


def dur(ruta: Path) -> float:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(ruta)], capture_output=True, text=True)
    return float(r.stdout.strip())


def hacer(pid: str) -> None:
    vdur, ini, guion, estilo, amb, g_amb, fx = REELS[pid]
    TMP.mkdir(parents=True, exist_ok=True)
    cruda, limpia = TMP / f"{pid}-voz-cruda.wav", TMP / f"{pid}-voz.wav"
    if not limpia.exists():
        audio = ea._openai_wav(ea.pronunciar(guion), "ash", TONO)
        if not audio:
            raise SystemExit(f"{pid}: sin voz")
        cruda.write_bytes(audio)
        if not ea.sanear(str(cruda), str(limpia)):
            raise SystemExit(f"{pid}: sanear falló")
    voz = a_np(limpia)
    total = max(float(vdur), ini + len(voz) / SR + 0.9)
    # Si la voz no cabe, el reel se alarga entero (cada paso dura lo que la voz tarda en contarlo), sin acelerar la voz ni cambiar un cuadro.
    # SOL es la excepción: su voz es el remate sobre el cartel final, que se sostiene.
    k = 1.0 if pid in CONGELA else total / vdur
    fx = [(t * k, n, g) for t, n, g in fx]
    y = ea.mezclar(total, [(ini, voz)], fx, estilo)
    if amb:
        cortado = TMP / f"{pid}-amb.wav"
        banco_sonidos.preparar(str(AMB[amb]), str(cortado), total)
        a = a_np(cortado)[: int(total * SR)]
        n = len(y)
        a = np.pad(a, (0, max(0, n - len(a))))[:n]
        a = a / (np.abs(a).max() + 1e-6)
        fade = np.minimum(1, np.arange(n) / (0.6 * SR)) * np.minimum(1, (n - np.arange(n)) / (0.8 * SR))
        y = y + a * g_amb * fade
        y = y / max(1.0, np.abs(y).max() / 0.92)
    mezcla = TMP / f"{pid}-mezcla.wav"
    a_wav(y, mezcla)
    video = SALIDA / f"{pid}.mp4"
    muda = TMP / f"{pid}-muda.mp4"
    if not muda.exists():                     # el video original sin audio queda guardado: rehacer el audio nunca re-codifica dos veces
        muda.write_bytes(video.read_bytes())
    extra = total - dur(muda)
    if extra <= 0.05:
        vf = []
    elif pid in CONGELA:
        vf = ["-vf", f"tpad=stop_mode=clone:stop_duration={extra:.2f}"]
    else:
        vf = ["-vf", f"setpts=PTS*{total / dur(muda):.4f},fps=30"]
    tmp = video.with_suffix(".tmp.mp4")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(muda), "-i", str(mezcla), *vf, "-map", "0:v", "-map", "1:a",
                    "-c:v", "libx264", "-crf", "19", "-preset", "slow", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k",
                    "-movflags", "+faststart", "-t", f"{total:.2f}", str(tmp)], check=True)
    tmp.replace(video)
    print(f"ok {pid}: voz {len(voz) / SR:.1f} s desde {ini} s · video {vdur} s -> {total:.1f} s", flush=True)


def anotar() -> None:
    """Deja en ola2.json la duración final y qué audio lleva cada reel (el formato decía «sin voz»)."""
    import json
    import re
    ruta = AQUI / "ola2.json"
    piezas = json.loads(ruta.read_text(encoding="utf-8"))
    for p in piezas:
        if p["id"] in REELS:
            _, _, guion, estilo, amb, _, _ = REELS[p["id"]]
            s = round(dur(SALIDA / f"{p['id']}.mp4"))
            p["formato"] = re.sub(r"· \d+ s · sin voz", f"· {s} s · con voz", p["formato"])
            p["audio"] = (f"Voz OpenAI «ash» (una toma, saneada; 321 = «tres dos uno»), música «{estilo}» del estudio"
                          + (f", ambiente real «{amb}» (Sonniss GDC, sin atribución)" if amb else "") + f". Dice: {guion.strip()}")
    ruta.write_text(json.dumps(piezas, ensure_ascii=False, indent=2), encoding="utf-8")


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("--solo")
    a.add_argument("--anotar", action="store_true", help="solo actualizar ola2.json")
    x = a.parse_args()
    if not x.anotar:
        for pid in ([x.solo] if x.solo else list(REELS)):
            hacer(pid)
    anotar()
