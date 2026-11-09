"""Foto realista con Google (Gemini imagen / Imagen) para la ola 2 de pauta de 321. La llave sale de C:\\dev\\postpro-321\\.env.local
(GOOGLE_AI_API_KEY, _2…): nunca se copia ni se imprime.

Uso: python imagen_google.py <salida.png> "<prompt>" [--ref foto.jpg] [--modelo gemini-2.5-flash-image]
"""
from __future__ import annotations

import argparse
import base64
import json
import sys
from pathlib import Path

import httpx

ENV = Path(r"C:\dev\postpro-321\.env.local")


def llaves() -> list[str]:
    env = {k: v.strip().strip('"') for k, _, v in (l.partition("=") for l in ENV.read_text(encoding="utf-8").splitlines()) if v}
    return [env[k] for k in ["GOOGLE_AI_API_KEY", "GOOGLE_AI_API_KEY_2", "GOOGLE_AI_API_KEY_3"] if env.get(k)]


def gemini(prompt: str, modelo: str, ref: Path | None, aspecto: str) -> bytes:
    partes: list[dict] = [{"text": prompt}]
    if ref:
        tipo = "image/png" if ref.suffix == ".png" else "image/webp" if ref.suffix == ".webp" else "image/jpeg"
        partes.append({"inline_data": {"mime_type": tipo, "data": base64.b64encode(ref.read_bytes()).decode()}})
    cuerpo = {"contents": [{"parts": partes}],
              "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": aspecto}}}
    ultimo = ""
    for i, k in enumerate(llaves()):
        r = httpx.post(f"https://generativelanguage.googleapis.com/v1beta/models/{modelo}:generateContent",
                       headers={"x-goog-api-key": k}, json=cuerpo, timeout=180)
        if r.status_code != 200:
            ultimo = f"llave {i + 1}: {r.status_code} {r.text[:300]}"
            continue
        for c in r.json().get("candidates", []):
            for p in c.get("content", {}).get("parts", []):
                d = p.get("inlineData") or p.get("inline_data")
                if d:
                    return base64.b64decode(d["data"])
        ultimo = f"llave {i + 1}: sin imagen {json.dumps(r.json())[:300]}"
    raise SystemExit(ultimo)


def openai(prompt: str, modelo: str, ref: Path | None, aspecto: str) -> bytes:
    """Respaldo (2026-11-09): las llaves de Google están en plan gratis y la imagen tiene cuota 0 (429); Higgsfield sin créditos."""
    env = {k: v.strip().strip('"') for k, _, v in (l.partition("=") for l in ENV.read_text(encoding="utf-8").splitlines()) if v}
    tam = {"4:5": "1024x1536", "9:16": "1024x1536", "1:1": "1024x1024"}[aspecto]
    h = {"Authorization": f"Bearer {env['OPENAI_API_KEY']}"}
    if ref:
        r = httpx.post("https://api.openai.com/v1/images/edits", headers=h, timeout=300,
                       data={"model": modelo, "prompt": prompt, "size": tam, "quality": "high"},
                       files={"image[]": (ref.name, ref.read_bytes(), "image/png" if ref.suffix == ".png" else "image/jpeg")})
    else:
        r = httpx.post("https://api.openai.com/v1/images/generations", headers=h, timeout=300,
                       json={"model": modelo, "prompt": prompt, "size": tam, "quality": "high"})
    if r.status_code != 200:
        raise SystemExit(f"openai {r.status_code} {r.text[:300]}")
    return base64.b64decode(r.json()["data"][0]["b64_json"])


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("salida")
    a.add_argument("prompt")
    a.add_argument("--ref")
    a.add_argument("--modelo", default="gemini-2.5-flash-image")
    a.add_argument("--aspecto", default="4:5")
    x = a.parse_args()
    Path(x.salida).parent.mkdir(parents=True, exist_ok=True)
    f = openai if x.modelo.startswith("gpt-") else gemini
    Path(x.salida).write_bytes(f(x.prompt, x.modelo, Path(x.ref) if x.ref else None, x.aspecto))
    print("ok", x.salida, file=sys.stderr)
