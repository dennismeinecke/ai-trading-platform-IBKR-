@echo off
echo =========================================
echo   AI Trading Platform - Quick Start
echo =========================================
echo.

docker info >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Docker is not running. Please start Docker Desktop first.
    pause
    exit /b 1
)

echo ✅ Docker is running
echo.

if not exist backend\.env (
    echo 📝 Creating .env file...
    copy backend\.env.example backend\.env
    echo ⚠️  Please edit backend\.env and add your Anthropic API key
    echo    (Optional - system works without AI)
    echo.
)

echo 🔨 Building Docker containers...
docker-compose build

echo 🚀 Starting services...
docker-compose up -d

echo ⏳ Waiting for services to start...
timeout /t 10 /nobreak >nul

echo.
echo 📊 Service Status:
docker-compose ps

echo.
echo =========================================
echo   ✅ Setup Complete!
echo =========================================
echo.
echo Dashboard URLs:
echo   S^&P 500:      http://localhost:3004
echo   Nasdaq-100:   http://localhost:3006
echo   Russell 2000: http://localhost:3002
echo   Nikkei 225:   http://localhost:3003
echo   Ethereum:     http://localhost:3000
echo   Oracle:       http://localhost:3005
echo.
echo 💡 Next Steps:
echo   1. Start IBKR TWS/Gateway (port 7497 for paper trading)
echo   2. Open any dashboard URL above
echo   3. Click 'Connect to IBKR'
echo   4. Click 'Execute Analysis' to generate signals
echo.
echo 📚 Documentation: See README.md and docs\ folder
echo.
pause
