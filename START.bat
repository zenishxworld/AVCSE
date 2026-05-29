@echo off
echo ╔══════════════════════════════════════════════════════════╗
echo ║       Akshar Visa Commission Intelligence System         ║
echo ╚══════════════════════════════════════════════════════════╝
echo.

echo [1/3] Starting Backend API (Port 5000)...
start "AVCSE Backend" cmd /k "cd /d %~dp0backend && npm run dev"

timeout /t 3 /nobreak > nul

echo [2/3] Starting Frontend (Port 5173)...
start "AVCSE Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

timeout /t 5 /nobreak > nul

echo [3/3] Opening browser...
start http://localhost:5173

echo.
echo ✅ Akshar Visa is starting up!
echo.
echo    Frontend: http://localhost:5173
echo    Backend:  http://localhost:5000
echo    API Docs: http://localhost:5000/health
echo.
echo    Admin:      admin@aksharvisa.com / Admin@123
echo    Consultant: consultant@aksharvisa.com / Consultant@123
echo.
pause
