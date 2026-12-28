@echo off
cd /d "%~dp0"
echo Storefront - http://127.0.0.1:4173/
echo Admin - http://127.0.0.1:4173/admin
echo Keep this window open while using the site. Press Ctrl+C to stop.
set "PORT=4173"
node server/local.js
pause
