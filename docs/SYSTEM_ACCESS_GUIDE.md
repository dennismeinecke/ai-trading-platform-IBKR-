# Trading System Quick Launch Scripts

## Windows PowerShell Script
# Save as: launch_trading_dashboards.ps1

```powershell
# Launch All Trading Dashboards
# Save this as: D:\trading-systems\launch_dashboards.ps1

Write-Host "🚀 Launching All Trading Dashboards..." -ForegroundColor Green

# Start Docker containers if not running
Write-Host "Starting Docker containers..." -ForegroundColor Yellow
cd D:\trading-systems
docker-compose up -d

# Wait for containers to be ready
Write-Host "Waiting 10 seconds for containers to start..." -ForegroundColor Yellow
Start-Sleep -Seconds 10

# Open all dashboards in default browser
Write-Host "Opening dashboards..." -ForegroundColor Cyan

Start-Process "http://localhost:3000"  # Ethereum
Start-Sleep -Milliseconds 500

Start-Process "http://localhost:3002"  # Russell 2000
Start-Sleep -Milliseconds 500

Start-Process "http://localhost:3003"  # Nikkei 225
Start-Sleep -Milliseconds 500

Start-Process "http://localhost:3004"  # S&P 500
Start-Sleep -Milliseconds 500

Start-Process "http://localhost:3005"  # Oracle
Start-Sleep -Milliseconds 500

Start-Process "http://localhost:3006"  # Nasdaq-100

Write-Host ""
Write-Host "✅ All dashboards launched!" -ForegroundColor Green
Write-Host ""
Write-Host "Dashboard URLs:" -ForegroundColor White
Write-Host "  Ethereum:     http://localhost:3000" -ForegroundColor Cyan
Write-Host "  Russell 2000: http://localhost:3002" -ForegroundColor Cyan
Write-Host "  Nikkei 225:   http://localhost:3003" -ForegroundColor Cyan
Write-Host "  S&P 500:      http://localhost:3004" -ForegroundColor Cyan
Write-Host "  Oracle:       http://localhost:3005" -ForegroundColor Cyan
Write-Host "  Nasdaq-100:   http://localhost:3006" -ForegroundColor Cyan
Write-Host ""
Write-Host "💡 Tip: Make sure IBKR TWS/Gateway is running on port 7497 (paper trading)" -ForegroundColor Yellow
```

**To Use:**
```powershell
# Run it
cd D:\trading-systems
.\launch_dashboards.ps1
```

---

## Windows Batch Script (Alternative)
# Save as: launch_trading_dashboards.bat

```batch
@echo off
echo ========================================
echo  Trading System Dashboard Launcher
echo ========================================
echo.

echo Starting Docker containers...
cd /d D:\trading-systems
docker-compose up -d

echo Waiting for containers to start...
timeout /t 10 /nobreak

echo Opening dashboards...
start http://localhost:3000
timeout /t 1 /nobreak
start http://localhost:3002
timeout /t 1 /nobreak
start http://localhost:3003
timeout /t 1 /nobreak
start http://localhost:3004
timeout /t 1 /nobreak
start http://localhost:3005
timeout /t 1 /nobreak
start http://localhost:3006

echo.
echo ✓ All dashboards launched!
echo.
echo Dashboard URLs:
echo   Ethereum:     http://localhost:3000
echo   Russell 2000: http://localhost:3002
echo   Nikkei 225:   http://localhost:3003
echo   S&P 500:      http://localhost:3004
echo   Oracle:       http://localhost:3005
echo   Nasdaq-100:   http://localhost:3006
echo.
pause
```

**To Use:**
Double-click `launch_dashboards.bat`

---

## HTML Dashboard Index (Bookmark Page)
# Save as: trading_dashboard_index.html

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Trading System Dashboard</title>
    <style>
        body {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            margin: 0;
            padding: 20px;
        }
        .container {
            background: white;
            border-radius: 20px;
            padding: 40px;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
            max-width: 800px;
            width: 100%;
        }
        h1 {
            text-align: center;
            color: #333;
            margin-bottom: 10px;
        }
        .subtitle {
            text-align: center;
            color: #666;
            margin-bottom: 30px;
            font-size: 0.9em;
        }
        .status {
            background: #f0f9ff;
            border-left: 4px solid #3b82f6;
            padding: 15px;
            margin-bottom: 30px;
            border-radius: 5px;
        }
        .status.paper {
            background: #fef3c7;
            border-left-color: #f59e0b;
        }
        .grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 15px;
            margin-bottom: 20px;
        }
        .dashboard-link {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            text-decoration: none;
            padding: 20px;
            border-radius: 10px;
            display: flex;
            flex-direction: column;
            align-items: center;
            transition: transform 0.2s, box-shadow 0.2s;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        }
        .dashboard-link:hover {
            transform: translateY(-5px);
            box-shadow: 0 10px 20px rgba(0,0,0,0.2);
        }
        .dashboard-icon {
            font-size: 2em;
            margin-bottom: 10px;
        }
        .dashboard-name {
            font-size: 1.2em;
            font-weight: bold;
            margin-bottom: 5px;
        }
        .dashboard-symbol {
            font-size: 0.9em;
            opacity: 0.9;
        }
        .open-all {
            background: #10b981;
            color: white;
            border: none;
            padding: 15px 30px;
            font-size: 1.1em;
            border-radius: 10px;
            cursor: pointer;
            width: 100%;
            margin-top: 20px;
            transition: background 0.2s;
        }
        .open-all:hover {
            background: #059669;
        }
        .footer {
            text-align: center;
            margin-top: 30px;
            color: #666;
            font-size: 0.85em;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>🚀 AI Trading System Dashboard</h1>
        <p class="subtitle">Your 6-Market Trading Command Center</p>
        
        <div class="status paper">
            🧪 <strong>PAPER TRADING MODE</strong> - All trades use simulated money (Port 7497)
        </div>

        <div class="grid">
            <a href="http://localhost:3004" class="dashboard-link" target="_blank">
                <div class="dashboard-icon">📊</div>
                <div class="dashboard-name">S&P 500</div>
                <div class="dashboard-symbol">ES · Port 3004</div>
            </a>

            <a href="http://localhost:3006" class="dashboard-link" target="_blank">
                <div class="dashboard-icon">💻</div>
                <div class="dashboard-name">Nasdaq-100</div>
                <div class="dashboard-symbol">NQ · Port 3006</div>
            </a>

            <a href="http://localhost:3002" class="dashboard-link" target="_blank">
                <div class="dashboard-icon">📈</div>
                <div class="dashboard-name">Russell 2000</div>
                <div class="dashboard-symbol">RTY · Port 3002</div>
            </a>

            <a href="http://localhost:3003" class="dashboard-link" target="_blank">
                <div class="dashboard-icon">🗾</div>
                <div class="dashboard-name">Nikkei 225</div>
                <div class="dashboard-symbol">NKD · Port 3003</div>
            </a>

            <a href="http://localhost:3000" class="dashboard-link" target="_blank">
                <div class="dashboard-icon">⚡</div>
                <div class="dashboard-name">Ethereum</div>
                <div class="dashboard-symbol">ETH · Port 3000</div>
            </a>

            <a href="http://localhost:3005" class="dashboard-link" target="_blank">
                <div class="dashboard-icon">🔴</div>
                <div class="dashboard-name">Oracle</div>
                <div class="dashboard-symbol">ORCL · Port 3005</div>
            </a>
        </div>

        <button class="open-all" onclick="openAll()">
            🚀 Open All Dashboards
        </button>

        <div class="footer">
            <p><strong>Backend:</strong> http://localhost:8080 · WebSocket: ws://localhost:8080</p>
            <p>💡 Make sure Docker containers are running and IBKR TWS is connected on port 7497</p>
        </div>
    </div>

    <script>
        function openAll() {
            const urls = [
                'http://localhost:3004',  // S&P 500
                'http://localhost:3006',  // Nasdaq
                'http://localhost:3002',  // Russell
                'http://localhost:3003',  // Nikkei
                'http://localhost:3000',  // Ethereum
                'http://localhost:3005'   // Oracle
            ];
            
            urls.forEach((url, index) => {
                setTimeout(() => {
                    window.open(url, '_blank');
                }, index * 500);  // Stagger opening by 500ms
            });
        }
    </script>
</body>
</html>
```

**To Use:**
1. Save as `D:\trading-systems\dashboard_index.html`
2. Double-click to open in browser
3. Bookmark it for easy access
4. Click "Open All Dashboards" to launch everything

---

## Quick Status Check Commands

```powershell
# Check if everything is running
docker-compose ps

# View backend logs
docker-compose logs backend --tail=50

# View specific dashboard logs
docker-compose logs sp500-trader --tail=20

# Restart everything
docker-compose restart

# Stop everything
docker-compose down

# Start everything
docker-compose up -d
```

---

## Mobile Access (Optional)

If you want to access from your phone/tablet on the same network:

1. **Find your computer's IP:**
   ```powershell
   ipconfig
   # Look for "IPv4 Address" (e.g., 192.168.1.100)
   ```

2. **Access from mobile:**
   - Replace `localhost` with your IP
   - Example: `http://192.168.1.100:3004`

---

## Summary - Your Quick Reference Card

**START:**
```powershell
cd D:\trading-systems
docker-compose up -d
.\launch_dashboards.ps1
```

**URLS:**
- S&P 500: http://localhost:3004
- Nasdaq: http://localhost:3006
- Russell: http://localhost:3002
- Nikkei: http://localhost:3003
- Ethereum: http://localhost:3000
- Oracle: http://localhost:3005

**STOP:**
```powershell
docker-compose down
```

---

**Want me to create any of these launch scripts for you?** I can generate the exact files you need! 🚀
