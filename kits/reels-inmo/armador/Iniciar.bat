@echo off
cd /d "%~dp0"
echo Iniciando el armador de reels...
where python >nul 2>nul && (python servidor.py) || (where py >nul 2>nul && (py -3 servidor.py) || (echo Falta Python 3.10 o mas nuevo. Instalalo desde python.org y vuelve a abrir este archivo. & pause))
