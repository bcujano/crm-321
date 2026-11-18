"""Sube la venta rápida a Storage (ai-generated-ads/campanas/anuncios-321/venta-rapida/) y escribe `urls` en venta-rapida.json.
Mismo método que ola2/subir.py. Nada de esto toca Meta. Uso: python scripts/anuncios/321/venta-rapida/subir.py"""
from __future__ import annotations

import importlib.util
from pathlib import Path

AQUI = Path(__file__).resolve().parent
_s = importlib.util.spec_from_file_location("subir2", AQUI.parent / "ola2" / "subir.py")
s2 = importlib.util.module_from_spec(_s)
_s.loader.exec_module(s2)  # type: ignore[union-attr]

if __name__ == "__main__":
    s2.main(AQUI, "ai-generated-ads/campanas/anuncios-321/venta-rapida", "venta-rapida.json")
