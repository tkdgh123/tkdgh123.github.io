@echo off
rem deolmi alone test: my window + bots (tests\bots.py)
cd /d "%~dp0"
set PY=python
if exist eye\python.txt set /p PY=<eye\python.txt
"%PY%" tests\bots.py
pause
