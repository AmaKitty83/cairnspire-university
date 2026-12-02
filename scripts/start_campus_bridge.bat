@echo off
title Cairnspire University — Live Department Bridge
cd /d "C:\Users\Amarette\.gemini\antigravity\scratch\cairnspire-university"
set PATH=%LOCALAPPDATA%\Programs\nodejs;%APPDATA%\npm;%PATH%
echo Starting Cairnspire Live Department Bridge...
echo Press Ctrl+C to stop.
node scripts/campus_live_bridge.mjs
pause
