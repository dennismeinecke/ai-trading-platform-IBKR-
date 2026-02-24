# Complete Setup Guide

## Prerequisites Installation

### 1. Install Docker Desktop

**Windows:**
- Download from: https://www.docker.com/products/docker-desktop
- Run installer
- Restart computer
- Verify: `docker --version` and `docker-compose --version`

**Mac:**
- Download from: https://www.docker.com/products/docker-desktop
- Drag to Applications
- Open Docker Desktop
- Verify: `docker --version`

**Linux:**
```bash
# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/download/v2.20.0/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
```

### 2. Interactive Brokers Account

1. **Sign up:** https://www.interactivebrokers.com/
2. **Complete application** (takes 1-2 days for approval)
3. **Create paper trading account:**
   - Log into Account Management
   - Settings → Paper Trading
   - Click "Create Paper Trading Account"

### 3. Install TWS or IB Gateway

**Download:**
- TWS (full interface): https://www.interactivebrokers.com/en/trading/tws.php
- IB Gateway (lightweight): https://www.interactivebrokers.com/en/trading/ibgateway-stable.php

**Recommendation:** Use IB Gateway for automated trading (lighter weight)

### 4. Get Anthropic API Key (Optional)

1. Go to: https://console.anthropic.com/
2. Sign up for account
3. Add payment method (or use $5 free credit)
4. Create API key
5. Copy key (starts with `sk-ant-`)

## Installation Steps

### Step 1: Clone Repository

```bash
git clone https://github.com/YOUR_USERNAME/ai-trading-platform.git
cd ai-trading-platform
```

### Step 2: Configure Environment

```bash
# Copy environment template
cp backend/.env.example backend/.env

# Edit with your favorite editor
nano backend/.env
# OR
code backend/.env
# OR
notepad backend/.env
```

**Update these values:**
```
IBKR_PORT=7497  # Keep this for paper trading
ANTHROPIC_API_KEY=sk-ant-YOUR-ACTUAL-KEY-HERE
```

### Step 3: Configure IBKR TWS/Gateway

**For Paper Trading (Recommended First):**

1. **Launch TWS/Gateway**
2. **Login with paper trading credentials**
   - Username will be like: your-username-paper
   - Same password as live account
   - Select "Paper Trading" mode

3. **Enable API:**
   - File → Global Configuration → API → Settings
   - ✅ Enable ActiveX and Socket Clients
   - ✅ Read-Only API: **OFF**
   - Socket Port: **7497**
   - Trusted IP Addresses: `127.0.0.1`
   - Master API Client ID: (leave blank)
   - Click "Apply" then "OK"

4. **Restart TWS/Gateway**

### Step 4: Build and Start

```bash
# Build all containers
docker-compose build

# Start all services
docker-compose up -d

# Check status
docker-compose ps
```

**Expected output:**
```
NAME                  STATUS        PORTS
backend               Up            0.0.0.0:8080->8080/tcp
sp500-trader          Up            0.0.0.0:3004->80/tcp
nasdaq-trader         Up            0.0.0.0:3006->80/tcp
russell-trader        Up            0.0.0.0:3002->80/tcp
nikkei-trader         Up            0.0.0.0:3003->80/tcp
eth-trader            Up            0.0.0.0:3000->80/tcp
oracle-trader         Up            0.0.0.0:3005->80/tcp
```

### Step 5: Access Dashboards

Open in your browser:

- S&P 500: http://localhost:3004
- Nasdaq: http://localhost:3006
- Russell 2000: http://localhost:3002
- Nikkei 225: http://localhost:3003
- Ethereum: http://localhost:3000
- Oracle: http://localhost:3005

### Step 6: Connect to IBKR

1. **Make sure TWS/Gateway is running**
2. **Open any dashboard** (e.g., http://localhost:3004)
3. **Click "Connect to IBKR"** button
4. **Accept connection** in TWS popup (click "Accept" or "Always Accept")
5. **Watch for live data** - prices should start updating

### Step 7: Generate First Signal

1. **Wait for live data** to flow (10-30 seconds)
2. **Click "Execute Analysis"** button
3. **Review signal** - AI or technical signal appears
4. **Check reasoning** - Read why the signal was generated

## Troubleshooting

### "Connection Failed"

**Solution:**
- Verify TWS/Gateway is running
- Check port is 7497 in both `.env` and TWS settings
- Verify "Enable API" is checked in TWS
- Check firewall isn't blocking port 7497

### "No Market Data"

**Solution:**
- Verify IBKR paper account is active
- Check market data subscriptions in Account Management
- Ensure market is open (futures trade nearly 24/7, stocks only during market hours)
- Verify symbol is correct

### "API Key Error"

**Solution:**
- Check `.env` file has correct API key
- Verify no spaces or quotes around key
- Restart backend: `docker-compose restart backend`
- Check backend logs: `docker-compose logs backend`

### "Docker Build Fails"

**Solution:**
- Check Docker Desktop is running
- Verify you have disk space (need ~5GB)
- Try: `docker system prune -a` then rebuild
- Check Docker logs for specific errors

### "Signal Shows Null Prices"

**Solution:**
- Wait longer for market data to load
- Check IBKR connection is green
- Verify you have market data permissions
- Try reconnecting to IBKR

## Verification Checklist

After setup, verify:

- [ ] Docker Desktop running
- [ ] All 7 containers up (`docker-compose ps`)
- [ ] TWS/Gateway connected
- [ ] API enabled in TWS (port 7497)
- [ ] Can access all 6 dashboards
- [ ] Live prices streaming
- [ ] Can connect to IBKR from dashboard
- [ ] Can generate AI/technical signals
- [ ] Backend logs show no errors

## Next Steps

1. **Paper trade for 2-4 weeks**
2. **Track all signals in spreadsheet**
3. **Measure win rate and profit factor**
4. **If profitable, consider small live positions**
5. **Never risk more than you can afford to lose**

## Getting Help

- **Documentation:** Check `/docs` folder
- **Issues:** https://github.com/YOUR_USERNAME/ai-trading-platform/issues
- **Discussions:** https://github.com/YOUR_USERNAME/ai-trading-platform/discussions

---

**Ready to trade! Good luck! 📈**
