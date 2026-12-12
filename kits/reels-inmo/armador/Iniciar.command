#!/bin/bash
cd "$(dirname "$0")"
echo "Iniciando el armador de reels..."
if command -v python3 >/dev/null 2>&1; then python3 servidor.py; else echo "Falta Python 3.10 o mas nuevo (brew install python)"; read -n 1; fi
