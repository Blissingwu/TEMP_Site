@echo off
cd /d "%~dp0"
echo Preview: http://127.0.0.1:8790/
echo Press Ctrl+C to stop.
python -m http.server 8790 --bind 127.0.0.1
pause
