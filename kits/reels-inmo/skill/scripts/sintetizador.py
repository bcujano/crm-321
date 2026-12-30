"""Sonido del estudio de reels: música original por código, efectos con causa y voz de Gemini con TU llave de Google.
Todo lo que suena se genera aquí (sin muestras de terceros). Necesita numpy (pip install numpy) y ffmpeg.
La llave de Google (gratis en aistudio.google.com/apikey) se lee de la variable GEMINI_API_KEY o GOOGLE_API_KEY."""
from __future__ import annotations

import base64
import io
import json
import os
import re
import shutil
import subprocess
import tempfile
import time
import urllib.error
import urllib.request
import wave
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np

SR = 24000
MUSICA_VOL = 0.34
ESTILOS_MUSICA = {   # bpm, raíz (Hz), progresión (semitonos), modo, energía
    "alegre": dict(bpm=112, raiz=261.63, prog=[0, 7, 9, 5], modo="mayor", energia=1.0),
    "suspenso": dict(bpm=96, raiz=220.0, prog=[0, 5, 3, 7], modo="menor", energia=0.6),
    "epico": dict(bpm=104, raiz=196.0, prog=[0, 8, 3, 10], modo="menor", energia=1.2),
    "chill": dict(bpm=84, raiz=246.94, prog=[0, 5, 9, 7], modo="mayor", energia=0.5),
    "energico": dict(bpm=124, raiz=220.0, prog=[0, 8, 3, 7], modo="menor", energia=1.3),
}
VOCES_GEMINI = {"mujer": ["Kore", "Leda", "Aoede", "Zephyr", "Sulafat", "Achernar", "Callirrhoe", "Vindemiatrix"],
                "hombre": ["Puck", "Charon", "Fenrir", "Orus", "Gacrux", "Algenib", "Umbriel", "Enceladus"]}
TODAS_GEMINI = {v for lista in VOCES_GEMINI.values() for v in lista}
MODELOS_VOZ = [m.strip() for m in os.getenv("ESTUDIO_MODELOS_VOZ", "gemini-2.5-flash-preview-tts,gemini-2.5-pro-preview-tts").split(",") if m.strip()]
INSTRUCCION_VOZ = ("Habla en español latinoamericano con una voz humana y natural, como una persona real contando algo, no un locutor ni un anuncio. "
                   "Respira, deja las pausas donde caen solas y varía la entonación.")


def _env(n: int, a: float, d: float) -> np.ndarray:
    t = np.arange(n) / SR
    return np.minimum(1, t / max(1e-4, a)) * np.exp(-t / d)


def _pegar(dst: np.ndarray, src: np.ndarray, ini: float, g: float = 1.0) -> None:
    i = int(ini * SR)
    if i < 0 or i >= len(dst):
        return
    n = min(len(src), len(dst) - i)
    dst[i:i + n] += src[:n] * g


def _golpe() -> np.ndarray:
    n = int(0.45 * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * (48 + 90 * np.exp(-t * 28)) * t) * np.exp(-t * 9)).astype(np.float32)


def _whoosh() -> np.ndarray:
    n = int(0.5 * SR); t = np.arange(n) / SR
    r = np.random.RandomState(3).randn(n).astype(np.float32)
    ventana = np.convolve(r, np.ones(24) / 24, mode="same")
    return (ventana * np.sin(np.pi * np.clip(t / 0.5, 0, 1)) ** 2 * 0.9).astype(np.float32)


# ───────────── Efectos ─────────────
def sfx(nombre: str) -> np.ndarray:
    r = np.random.RandomState(sum(map(ord, nombre)))
    if nombre == "pop":
        n = int(0.14 * SR); t = np.arange(n) / SR
        return (np.sin(2 * np.pi * (520 + 700 * np.exp(-t * 40)) * t) * _env(n, 0.002, 0.05)).astype(np.float32) * 0.9
    if nombre == "ding":
        n = int(0.9 * SR); t = np.arange(n) / SR
        y = sum(np.sin(2 * np.pi * f * t) * a for f, a in ((988, 1.0), (1976, 0.45), (2960, 0.2)))
        return (y * _env(n, 0.002, 0.28)).astype(np.float32) * 0.5
    if nombre == "tick":
        n = int(0.05 * SR)
        return (r.randn(n) * _env(n, 0.001, 0.008)).astype(np.float32) * 0.5
    if nombre == "click":
        n = int(0.03 * SR); t = np.arange(n) / SR
        return (np.sin(2 * np.pi * 1800 * t) * _env(n, 0.001, 0.006)).astype(np.float32) * 0.6
    if nombre == "thud":
        return _golpe() * 0.9
    if nombre == "whoosh":
        return _whoosh()
    if nombre == "sizzle":
        n = int(1.4 * SR)
        ruido = r.randn(n).astype(np.float32)
        crep = (r.rand(n) > 0.9985).astype(np.float32) * r.randn(n)
        alto = ruido - np.convolve(ruido, np.ones(8) / 8, mode="same")
        return ((alto * 0.35 + crep * 0.9) * np.minimum(1, np.arange(n) / (0.1 * SR)) * np.exp(-np.arange(n) / (0.9 * SR))).astype(np.float32) * 0.5
    if nombre == "coin":
        n = int(0.5 * SR); t = np.arange(n) / SR
        y = np.sin(2 * np.pi * 1318 * t) * (t < 0.08) + np.sin(2 * np.pi * 1760 * t) * (t >= 0.08)
        return (y * _env(n, 0.002, 0.18)).astype(np.float32) * 0.45
    if nombre == "magic":
        n = int(0.8 * SR); y = np.zeros(n, dtype=np.float32)
        for k, f in enumerate((784, 988, 1175, 1568, 1976)):
            ini = int(k * 0.07 * SR); m = n - ini; t = np.arange(m) / SR
            y[ini:] += (np.sin(2 * np.pi * f * t) * _env(m, 0.002, 0.2)).astype(np.float32) * 0.25
        return y
    if nombre == "buzz":
        n = int(0.35 * SR); t = np.arange(n) / SR
        return (np.sign(np.sin(2 * np.pi * 110 * t)) * _env(n, 0.005, 0.2)).astype(np.float32) * 0.35
    if nombre == "puerta":
        n = int(0.9 * SR); y = np.zeros(n, dtype=np.float32)
        for ini in (0.0, 0.28):
            k = np.arange(int(0.18 * SR)) / SR
            g = (np.sin(2 * np.pi * (140 * np.exp(-k * 20) + 70) * k) * np.exp(-k * 22)).astype(np.float32) + r.randn(len(k)).astype(np.float32) * np.exp(-k * 60) * 0.3
            i = int(ini * SR); y[i:i + len(g)] += g * 0.8
        return y
    if nombre == "pasos":
        n = int(1.4 * SR); y = np.zeros(n, dtype=np.float32)
        for q in range(5):
            k = np.arange(int(0.09 * SR)) / SR
            g = (r.randn(len(k)) * np.exp(-k * 45)).astype(np.float32) * 0.35 + (np.sin(2 * np.pi * 90 * k) * np.exp(-k * 35)).astype(np.float32) * 0.5
            i = int(q * 0.27 * SR); y[i:i + len(g)] += g
        return y
    if nombre == "celular":
        n = int(1.0 * SR); y = np.zeros(n, dtype=np.float32)
        for ini in (0.0, 0.3):
            k = np.arange(int(0.2 * SR)) / SR
            i = int(ini * SR); y[i:i + len(k)] += (np.sin(2 * np.pi * 180 * k) * np.minimum(1, k / 0.01) * np.exp(-k * 8)).astype(np.float32) * 0.5
        return y
    if nombre == "notificacion":
        n = int(0.6 * SR); t = np.arange(n) / SR
        y = np.sin(2 * np.pi * 880 * t) * (t < 0.12) + np.sin(2 * np.pi * 1320 * t) * (t >= 0.12)
        return (y * _env(n, 0.003, 0.15)).astype(np.float32) * 0.4
    if nombre == "corazon":
        n = int(1.6 * SR); y = np.zeros(n, dtype=np.float32)
        for ini in (0.0, 0.22, 0.8, 1.02):
            k = np.arange(int(0.2 * SR)) / SR
            i = int(ini * SR); y[i:i + len(k)] += (np.sin(2 * np.pi * 58 * k) * np.exp(-k * 16)).astype(np.float32) * (0.9 if ini in (0.0, 0.8) else 0.6)
        return y
    if nombre == "riser":
        n = int(1.8 * SR); t = np.arange(n) / SR
        ruido = r.randn(n).astype(np.float32)
        y = ruido * (t / 1.8) ** 2.2 * 0.5 + np.sin(2 * np.pi * (200 + 900 * (t / 1.8) ** 2) * t).astype(np.float32) * (t / 1.8) ** 2 * 0.25
        return (y * np.minimum(1, (1.8 - t) / 0.05)).astype(np.float32)
    if nombre == "impacto":
        g = _golpe(); n = len(g)
        return (g + (r.randn(n) * _env(n, 0.001, 0.12) * 0.5).astype(np.float32)).astype(np.float32)
    return np.zeros(10, dtype=np.float32)


# ───────────── Música ─────────────
def musica(segundos: float, estilo: str = "chill") -> np.ndarray:
    cfg = ESTILOS_MUSICA.get(estilo, ESTILOS_MUSICA["chill"])
    n = int(segundos * SR); out = np.zeros(n, dtype=np.float32)
    paso = 60.0 / cfg["bpm"]; comp = paso * 4
    tercera = 4 if cfg["modo"] == "mayor" else 3
    r = np.random.RandomState(5)
    kn = int(0.25 * SR)
    kick = (np.sin(2 * np.pi * (55 * np.exp(-np.arange(kn) / SR * 14) + 42) * np.arange(kn) / SR) * _env(kn, 0.001, 0.09)).astype(np.float32)
    clap = (r.randn(int(0.12 * SR)) * _env(int(0.12 * SR), 0.001, 0.035)).astype(np.float32)
    hat = (r.randn(int(0.04 * SR)) * _env(int(0.04 * SR), 0.0005, 0.008)).astype(np.float32)
    for b in range(int(segundos / comp) + 1):
        t0 = b * comp
        raiz = cfg["raiz"] * 2 ** (cfg["prog"][b % 4] / 12) / (2 if cfg["prog"][b % 4] > 6 else 1)
        m = int(comp * SR); tt = np.arange(m) / SR
        acorde = sum(np.sin(2 * np.pi * raiz * 2 ** (iv / 12) * tt) for iv in (0, tercera, 7)) / 3
        _pegar(out, (acorde * np.minimum(1, tt / 0.05) * np.minimum(1, (comp - tt) / 0.15)).astype(np.float32), t0, 0.22)
        for q in range(4):
            seg = int(paso * SR); tb = np.arange(seg) / SR
            _pegar(out, (np.sin(2 * np.pi * raiz / 2 * tb) * _env(seg, 0.005, paso * 0.7)).astype(np.float32), t0 + q * paso, 0.45 * (0.8 if q % 2 else 1))
        for q in range(4):
            if cfg["energia"] >= 0.6 or q % 2 == 0:
                _pegar(out, kick, t0 + q * paso, 0.7 * min(1.0, cfg["energia"]))
            if q % 2 == 1:
                _pegar(out, clap, t0 + q * paso, 0.28 * cfg["energia"])
        if cfg["energia"] >= 0.5:
            for q in range(8):
                _pegar(out, hat, t0 + q * paso / 2, 0.12 * cfg["energia"])
        if cfg["energia"] >= 1.0:
            for q in range(8):
                f = raiz * 2 * 2 ** ((0, tercera, 7, 12)[q % 4] / 12)
                seg = int(paso / 2 * SR); tb = np.arange(seg) / SR
                _pegar(out, (np.sin(2 * np.pi * f * tb) * _env(seg, 0.003, 0.12)).astype(np.float32), t0 + q * paso / 2, 0.11)
    ataque = np.minimum(1, np.arange(n) / (0.5 * SR)) * np.minimum(1, (n - np.arange(n)) / (1.0 * SR))
    return (out * ataque).astype(np.float32)


def mezclar(total_s: float, voces: list[tuple[float, np.ndarray]], efectos: list[tuple[float, str, float]], estilo: str) -> np.ndarray:
    """voces=[(inicio, audio)], efectos=[(inicio, nombre, volumen)]. La música baja cuando habla la voz (ducking)."""
    n = int(total_s * SR)
    voz = np.zeros(n, dtype=np.float32)
    for ini, a in voces:
        _pegar(voz, a, ini, 1.0)
    mus = musica(total_s, estilo)[:n]
    k = int(0.12 * SR)
    env = np.convolve(np.abs(voz), np.ones(k) / k, mode="same")
    duck = 1 - 0.62 * np.clip(env * 16, 0, 1)
    fx = np.zeros(n, dtype=np.float32)
    for ini, nombre, g in efectos:
        _pegar(fx, sfx(nombre), ini, g)
    y = voz + mus * MUSICA_VOL * duck + fx
    pico = float(np.abs(y).max()) or 1.0
    return np.clip(y / max(1.0, pico / 0.92), -1, 1).astype(np.float32)


# ───────────── Voz (Gemini con TU llave) ─────────────
def clave_google() -> str:
    return os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY") or os.getenv("GOOGLE_AI_API_KEY") or ""


def pronunciar(texto: str, marca: str = "") -> str:
    """Cómo se dicen las marcas y siglas: la ficha trae «pronunciacion» (\"Marca=cómo se dice;Otra=…\") o la variable MARCA_PRONUNCIACION."""
    for par in (marca or os.getenv("MARCA_PRONUNCIACION", "")).split(";"):
        if "=" in par:
            a, b = par.split("=", 1)
            texto = re.sub(rf"(?<![\w.,]){re.escape(a.strip())}(?![\w]|[.,]\d)", b.strip(), texto)
    return texto


def _a_wav(pcm: bytes) -> bytes:
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(pcm)
    return buf.getvalue()


_MODELO_OK: list[str] = []


def voz_gemini(texto: str, voz: str, tono: str = "") -> bytes | None:
    """Una toma de Gemini TTS. Devuelve WAV 24 kHz mono, o None si la cuota se agotó o no hay llave."""
    clave = clave_google()
    if not clave or not texto.strip():
        return None
    voz = voz if voz in TODAS_GEMINI else "Kore"
    conf = {"responseModalities": ["AUDIO"], "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voz}}}}
    for modelo in (_MODELO_OK or MODELOS_VOZ):
        cuerpo = {"contents": [{"parts": [{"text": f"{INSTRUCCION_VOZ} {tono}\n\n{texto}"}]}], "generationConfig": conf}
        for intento in range(4):
            req = urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{modelo}:generateContent",
                                         data=json.dumps(cuerpo).encode(), headers={"x-goog-api-key": clave, "Content-Type": "application/json"})
            try:
                with urllib.request.urlopen(req, timeout=180) as r:
                    datos = json.loads(r.read())
                pcm = base64.b64decode(datos["candidates"][0]["content"]["parts"][0]["inlineData"]["data"])
                if modelo not in _MODELO_OK:
                    _MODELO_OK.insert(0, modelo)
                return pcm if pcm[:4] == b"RIFF" else _a_wav(pcm)
            except urllib.error.HTTPError as e:
                cuerpo_err = e.read().decode("utf-8", "replace")
                if e.code == 429 and "PerDay" not in cuerpo_err and intento < 3:
                    m = re.search(r'"retryDelay":\s*"(\d+(?:\.\d+)?)s"', cuerpo_err)
                    time.sleep(min(60.0, float(m.group(1)) + 1 if m else 15.0 * (intento + 1)))
                    continue
                if e.code == 429 and "PerDay" in cuerpo_err:
                    print(f"  voz {modelo}: se acabó la cuota gratis de hoy de tu llave de Google (vuelve mañana o activa la facturación en aistudio.google.com).", flush=True)
                else:
                    print(f"  voz {modelo}: HTTP {e.code} {cuerpo_err[:140]}", flush=True)
                break
            except (KeyError, IndexError, ValueError, urllib.error.URLError, TimeoutError) as e:
                # A veces Gemini contesta sin audio: se pide de nuevo la misma toma antes de rendirse.
                if intento < 3:
                    time.sleep(3.0 * (intento + 1))
                    continue
                print(f"  voz {modelo}: {type(e).__name__} {str(e)[:100]}", flush=True)
                break
    return None


PAUSAS = "Entre un párrafo y el siguiente haz una pausa clara, de un segundo completo. No anuncies ni numeres los párrafos."


def partir_toma(audio: np.ndarray, textos: list[str]) -> list[np.ndarray]:
    """Una sola toma con todo el guion (un solo pedido a Gemini) partida en un trozo por plano, cortando en las pausas."""
    n = len(textos)
    if n < 2:
        return [audio]
    paso = int(0.02 * SR)
    env = np.array([np.abs(audio[i:i + paso]).mean() for i in range(0, len(audio), paso)])
    umbral = max(0.004, float(np.percentile(env, 95)) * 0.08)
    suena = env > umbral
    idx = np.flatnonzero(suena)
    ini, fin = (int(idx[0]), int(idx[-1])) if len(idx) else (0, len(env) - 1)
    silencios, i = [], ini
    while i <= fin:
        if not suena[i]:
            j = i
            while j <= fin and not suena[j]:
                j += 1
            if j - i >= 8:
                silencios.append(((i + j) // 2, (j - i) * 0.02))
            i = j
        else:
            i += 1
    # Dónde debería caer cada corte según el largo de cada texto (contando solo lo que suena).
    pesos = [sum(len(p) + 2 for p in t.split()) for t in textos]
    hablado = np.cumsum(suena)
    esperado = [int(np.searchsorted(hablado, hablado[-1] * sum(pesos[:k]) / sum(pesos))) for k in range(1, n)]
    cortes = None
    if len(silencios) >= n - 1:
        # Se eligen n-1 pausas en orden: las más largas y más cercanas a donde se esperan.
        mejor = [{-1: (0.0, [])}]
        for e in esperado:
            nuevo = {}
            for ultimo, (puntos, camino) in mejor[-1].items():
                for s in range(ultimo + 1, len(silencios)):
                    centro, largo = silencios[s]
                    total = puntos + min(largo, 1.2) * 4 - abs(centro - e) * 0.02
                    if s not in nuevo or total > nuevo[s][0]:
                        nuevo[s] = (total, camino + [centro])
            mejor.append(nuevo)
        if mejor[-1]:
            cortes = max(mejor[-1].values())[1]
    if cortes is None:   # no hubo pausas suficientes: se corta en el punto más callado cerca de lo esperado
        cortes, previo = [], 0
        for e in esperado:
            a, b = max(previo + 5, e - 25), min(len(env) - 1, e + 25)
            previo = a + int(np.argmin(env[a:b])) if b > a else e
            cortes.append(previo)
    lim = [0] + [c * paso for c in cortes] + [len(audio)]
    return [audio[lim[k]:lim[k + 1]] for k in range(n)]


def sanear(wav: bytes) -> bytes:
    """Voz limpia: quita ruido y chasquidos, recorta el silencio de los extremos, acorta silencios largos y deja el volumen parejo."""
    ff = shutil.which("ffmpeg")
    if not ff:
        return wav
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as t:
        a, b = Path(t) / "a.wav", Path(t) / "b.wav"
        a.write_bytes(wav)
        f = ("highpass=f=60,adeclick,afftdn=nr=8:nf=-40,silenceremove=start_periods=1:start_duration=0:start_threshold=-50dB:"
             "stop_periods=-1:stop_duration=0.35:stop_threshold=-50dB:stop_silence=0.2,loudnorm=I=-16:TP=-1.5:LRA=11")
        r = subprocess.run([ff, "-y", "-loglevel", "error", "-i", str(a), "-af", f, "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s16le", str(b)], capture_output=True)
        return b.read_bytes() if r.returncode == 0 and b.exists() else wav


def leer_wav(wav: bytes) -> np.ndarray:
    with wave.open(io.BytesIO(wav)) as w:
        datos = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
        if w.getnchannels() > 1:
            datos = datos.reshape(-1, w.getnchannels()).mean(axis=1)
        if w.getframerate() != SR:
            x = np.linspace(0, 1, len(datos)); nuevo = np.linspace(0, 1, int(len(datos) * SR / w.getframerate()))
            datos = np.interp(nuevo, x, datos).astype(np.float32)
        return datos


def guardar_wav(audio: np.ndarray, ruta: Path) -> None:
    with wave.open(str(ruta), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(audio, -1, 1) * 32767).astype(np.int16).tobytes())


def voces_de_escenas(escenas: list[dict], voz: str, tono: str = "", hilos: int = 3, marca: str = "") -> list[np.ndarray | None]:
    """La voz de cada escena (en paralelo, mismo orden). None donde no hay texto o la cuota se agotó."""
    def una(e: dict):
        txt = pronunciar(str(e.get("voz", "")), marca)
        w = voz_gemini(txt, voz, tono) if txt else None
        return leer_wav(sanear(w)) if w else None
    with ThreadPoolExecutor(max_workers=max(1, hilos)) as ex:
        return list(ex.map(una, escenas))
