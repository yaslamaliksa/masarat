@echo off
cd /d "%~dp0"
start "" http://localhost:4322/website/
node scripts\serve.mjs
