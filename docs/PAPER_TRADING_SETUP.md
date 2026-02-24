# Paper Trading Setup Guide

## 🎯 Your System is Now Configured for Paper Trading!

---

## Step 1: Set Up IBKR Paper Trading Account (5 minutes)

### A. Log into IBKR Account Management
1. Go to: https://www.interactivebrokers.com
2. Click "Login" → "Client Portal"
3. Enter your username and password

### B. Enable Paper Trading
1. In Client Portal, click your name (top right)
2. Go to "Settings" → "User Settings"  
3. Look for "Paper Trading Account"
4. Click "Create Paper Trading Account"
5. Accept the terms
6. Your paper trading username will be similar to your live username but with "paper" suffix

### C. Get Your Paper Trading Credentials
- Username: Your live username + "paper" (e.g., if live is "dmeinecke", paper is "dmeinecke-paper")
- Password: Same as your live account
- Account ID: Will be displayed (usually starts with "DU" for demo/paper)

---

## Step 2: Configure TWS for Paper Trading

### Option A: Trader Workstation (TWS)

**If you use TWS desktop app:**

1. **Open TWS**
2. **Login Screen:**
   - Username: YOUR_USERNAME (with -paper suffix if needed)
   - Password: Your IBKR password
   - Trading Mode: **Select "Paper Trading"** (important!)
   
3. **Configure API:**
   - File → Global Configuration → API → Settings
   - ✅ Enable ActiveX and Socket Clients
   - ✅ Read-Only API: OFF
   - Socket Port: **7497** (paper trading port)
   - Trusted IP: 127.0.0.1
   - Master API Client ID: Leave blank or set to 0
   - Click "Apply" and "OK"

4. **Restart TWS**

### Option B: IB Gateway (Lighter Weight - Recommended)

**If you prefer IB Gateway (no GUI):**

1. **Download IB Gateway:**
   - Go to: https://www.interactivebrokers.com/en/trading/ibgateway-stable.php
   - Download for Windows
   - Install

2. **Launch IB Gateway**
3. **Login:**
   - Username: Your paper trading username
   - Trading Mode: **Paper Trading** (dropdown)
   - Password: Your IBKR password

4. **Configure API:**
   - After login, click "Configure" → "Settings"
   - API → Settings
   - ✅ Enable ActiveX and Socket Clients
   - Socket Port: **7497**
   - Trusted IP: 127.0.0.1
   - Click "OK"

---

## Step 3: Deploy Updated Backend

```powershell
cd D:\trading-systems

# Copy updated backend
cd backend
copy server.js server.js -Force

# Restart backend
cd ..
docker-compose restart backend

# Check logs to verify paper trading mode
docker-compose logs backend --tail=20
```

**You should see:**
```
🧪 PAPER TRADING MODE ENABLED - Using port 7497
💰 All trades will use simulated money
```

---

## Step 4: Verify Connection

1. **Open any dashboard** (e.g., http://localhost:3004 for S&P 500)

2. **Press F12** to open console

3. **Click "Connect to IBKR"**

4. **You should see:**
   ```
   🔌 Connecting to IBKR...
   ✅ Connected to IBKR TWS/Gateway
   ```

5. **In TWS/Gateway window:**
   - You should see a popup: "Accept incoming connection?"
   - Click "Accept" (or "Always Accept" to avoid future popups)

---

## Step 5: Start Paper Trading!

### How It Works:

1. **Click "Execute Analysis"** on any dashboard
2. System generates AI signal (BUY/SELL/WAIT)
3. **You manually execute the trade in TWS** based on the signal
4. System tracks performance

### Recommended Workflow:

**Daily Routine:**
1. Open TWS/Gateway (paper trading mode)
2. Open all 6 dashboards
3. Check each market's signal
4. Execute recommended trades in TWS
5. Track results in a spreadsheet

**Position Sizes (Start Small):**
- ES (S&P 500): 1 contract = $50/point
- NQ (Nasdaq): 1 contract = $20/point  
- RTY (Russell): 1 contract = $10/point
- NKD (Nikkei): 1 contract = $5/point
- ORCL (Oracle): 100 shares
- ETH (Ethereum): 1 contract

---

## Step 6: Track Performance

### Create a Trading Journal

**Spreadsheet columns:**
- Date
- Symbol
- Signal (BUY/SELL/WAIT)
- AI Confidence %
- Entry Price
- Exit Price
- Profit/Loss
- AI Reasoning
- Notes

**Example:**
```
Date       | Symbol | Signal | Confidence | Entry   | Exit    | P/L    | Reasoning
-----------|--------|--------|------------|---------|---------|--------|----------------------------------
2026-02-24 | ORCL   | SELL   | 85%        | $142.50 | $140.20 | +$230  | RSI overbought, bearish divergence
2026-02-24 | ES     | WAIT   | 45%        | -       | -       | -      | Choppy conditions, wait for clarity
2026-02-25 | NQ     | BUY    | 78%        | 21,450  | 21,520  | +$1400 | Oversold bounce, tech strength
```

### Key Metrics to Track:

**Weekly:**
- Total P/L
- Win rate %
- Average win vs average loss
- Best performing market
- AI confidence vs actual results

**Monthly:**
- Total return %
- Maximum drawdown
- Sharpe ratio (if you're fancy)
- Number of trades
- Cost of AI vs profit generated

---

## Step 7: What to Watch For

### 🟢 Good Signs (Ready for Live):
- ✅ Win rate >55% after 20+ trades
- ✅ Profit factor >1.5
- ✅ Consistent across different market conditions
- ✅ Maximum drawdown <15%
- ✅ You're comfortable with the system

### 🔴 Warning Signs (Keep Paper Trading):
- ❌ Win rate <45%
- ❌ Large consecutive losses (5+ in a row)
- ❌ High confidence signals losing consistently
- ❌ Emotional stress watching trades
- ❌ System not performing as backtests suggested

---

## Step 8: Advanced - Auto-Execute Trades (Optional)

**For hands-free paper trading, add auto-execution:**

```javascript
// In frontend App.jsx, add after signal generation:

const executeTradeInIBKR = async (signal) => {
  if (signal.confidence < 70) return; // Only trade high confidence
  
  const order = {
    action: signal.signal === 'BUY' ? 'BUY' : 'SELL',
    quantity: 1,
    orderType: 'LMT',
    limitPrice: signal.limitPrice || signal.entryPrice
  };
  
  const response = await fetch('/api/place-order', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ symbol: 'ES', order })
  });
  
  console.log('Order placed:', await response.json());
};

// Call after signal generation
if (tradeSignal.signal !== 'WAIT') {
  executeTradeInIBKR(tradeSignal);
}
```

**Backend endpoint (server.js):**

```javascript
app.post('/api/place-order', (req, res) => {
  const { symbol, order } = req.body;
  
  // Create IBKR order
  ib.placeOrder(
    nextOrderId++,
    Contract.Stock(symbol),
    Order.Limit(order.action, order.quantity, order.limitPrice)
  );
  
  res.json({ success: true, message: 'Order placed' });
});
```

---

## Switching to Live Trading (Later)

**When you're ready (after 30+ profitable paper trades):**

```javascript
// In server.js, change one line:
const IBKR_PORT = 7496;  // <-- LIVE TRADING MODE

// And update TWS:
// - Login with live account
// - Trading Mode: "Live Trading"
// - Start with MINIMUM position sizes
```

---

## Paper Trading Checklist

### ✅ Before You Start:
- [ ] IBKR paper trading account created
- [ ] TWS/Gateway configured for port 7497
- [ ] Backend updated with paper trading port
- [ ] All 6 dashboards accessible
- [ ] Trading journal spreadsheet ready

### ✅ During Paper Trading (First Month):
- [ ] Track every signal (even WAITs)
- [ ] Record AI confidence vs results
- [ ] Note market conditions
- [ ] Keep position sizes small
- [ ] Review weekly performance

### ✅ Before Going Live:
- [ ] 30+ paper trades completed
- [ ] Win rate >55%
- [ ] Comfortable with system behavior
- [ ] Understand all signals
- [ ] Risk management plan in place

---

## Troubleshooting

### "Connection Failed"
- Check TWS/Gateway is running
- Verify port is 7497
- Check "Accept connection" popup in TWS
- Verify API settings enabled

### "No Market Data"
- Check IBKR subscriptions (paper accounts need market data subscriptions)
- Verify symbol is correct
- Check IBKR paper trading account is funded

### "Order Rejected"
- Paper account needs simulated funds
- Check position limits
- Verify trading permissions for that instrument

---

## Summary

You're now set up for **zero-risk paper trading**!

**What happens now:**
1. Your system generates real AI signals
2. You execute in TWS paper account  
3. Track performance for 2-4 weeks
4. If profitable → Consider going live
5. If not → Refine strategy

**This is the safest way to validate your system!**

No real money at risk, but real market conditions and real execution.

---

## Resources

**IBKR Paper Trading:**
- Guide: https://www.interactivebrokers.com/en/software/ptgstl/topics/papertrading.htm
- TWS Setup: https://www.interactivebrokers.com/en/trading/tws.php
- API Docs: https://interactivebrokers.github.io/tws-api/

**Questions?**
- IBKR Support: https://www.interactivebrokers.com/en/support/email.php
- TWS API Forum: https://groups.io/g/twsapi

---

**Good luck with your paper trading! 📈**

Remember: Take your time, track everything, and only go live when consistently profitable!
