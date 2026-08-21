@echo off
REM ============================================
REM MyDesk - Quick Start Script (Windows)
REM ============================================
REM วิธีใช้: ดับเบิลคลิก start.bat

echo 🚀 MyDesk - Quick Start
echo ========================
echo.

REM ตรวจสอบ Node.js
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ❌ ไม่พบ Node.js
    echo กรุณาติดตั้ง Node.js v18+ จาก https://nodejs.org
    pause
    exit /b 1
)

for /f "tokens=1 delims=." %%a in ('node -v') do set NODE_VERSION=%%a
set NODE_VERSION=%NODE_VERSION:v=%

echo ✅ Node.js %node -v%

REM ตรวจสอบ npm
where npm >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ❌ ไม่พบ npm
    pause
    exit /b 1
)

echo ✅ npm
echo.

REM ตรวจสอบ node_modules
if not exist "node_modules" (
    echo 📦 ติดตั้ง dependencies...
    npm install --legacy-peer-deps
    echo.
)

REM คัดลอก .env.local ถ้ายังไม่มี
if not exist ".env.local" (
    echo 📋 คัดลอก .env.example -^> .env.local
    copy .env.example .env.local >nul
    echo.
)

echo 🎯 เริ่ม MyDesk ในโหมด development...
echo    (กด Ctrl+C เพื่อหยุด)
echo.

npm run dev
pause
