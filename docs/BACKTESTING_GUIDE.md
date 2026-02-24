# Backtesting Strategy for AI Trading Platform

## Overview

Backtesting validates your AI trading signals against historical data to measure profitability, risk, and performance before risking real capital.

---

## Option 1: Quick & Simple - Manual Backtesting (Start Here)

### What You Need:
- Historical price data (CSV files)
- Your AI signal generation code
- Basic Python script

### Steps:

**1. Get Historical Data**

```python
# Install required packages
pip install yfinance pandas numpy matplotlib --break-system-packages

# Download historical data
import yfinance as yf
import pandas as pd

# For stocks (Oracle)
orcl = yf.download('ORCL', start='2023-01-01', end='2024-12-31')
orcl.to_csv('ORCL_historical.csv')

# For futures (use continuous contracts or specific months)
es = yf.download('ES=F', start='2023-01-01', end='2024-12-31')
es.to_csv('ES_historical.csv')

# For crypto
eth = yf.download('ETH-USD', start='2023-01-01', end='2024-12-31')
eth.to_csv('ETH_historical.csv')
```

**2. Create Simple Backtest Script**

```python
# backtest_simple.py
import pandas as pd
import numpy as np

def calculate_rsi(prices, period=14):
    """Calculate RSI indicator"""
    delta = prices.diff()
    gain = (delta.where(delta > 0, 0)).rolling(window=period).mean()
    loss = (-delta.where(delta < 0, 0)).rolling(window=period).mean()
    rs = gain / loss
    rsi = 100 - (100 / (1 + rs))
    return rsi

def calculate_macd(prices, fast=12, slow=26, signal=9):
    """Calculate MACD indicator"""
    ema_fast = prices.ewm(span=fast).mean()
    ema_slow = prices.ewm(span=slow).mean()
    macd = ema_fast - ema_slow
    signal_line = macd.ewm(span=signal).mean()
    return macd, signal_line

def generate_signal(row, prev_row):
    """Your signal logic - replicate from your system"""
    rsi = row['RSI']
    macd = row['MACD']
    signal_line = row['Signal']
    
    # Example: Buy signal
    if rsi < 30 and macd > signal_line:
        return 'BUY', 75  # confidence
    # Sell signal
    elif rsi > 70 and macd < signal_line:
        return 'SELL', 75
    else:
        return 'WAIT', 50

def backtest(data, initial_capital=10000):
    """Run backtest"""
    
    # Calculate indicators
    data['RSI'] = calculate_rsi(data['Close'])
    data['MACD'], data['Signal'] = calculate_macd(data['Close'])
    
    # Initialize tracking
    capital = initial_capital
    position = 0  # 0 = no position, 1 = long, -1 = short
    entry_price = 0
    trades = []
    
    for i in range(1, len(data)):
        row = data.iloc[i]
        prev_row = data.iloc[i-1]
        
        signal, confidence = generate_signal(row, prev_row)
        
        # Execute trades
        if signal == 'BUY' and position == 0 and confidence > 70:
            # Enter long position
            position = 1
            entry_price = row['Close']
            print(f"{row.name.date()}: BUY at ${entry_price:.2f}")
            
        elif signal == 'SELL' and position == 1:
            # Exit long position
            exit_price = row['Close']
            profit = (exit_price - entry_price) * (capital / entry_price)
            capital += profit
            
            trades.append({
                'entry_date': data.iloc[i-1].name,
                'exit_date': row.name,
                'entry_price': entry_price,
                'exit_price': exit_price,
                'profit': profit,
                'return_pct': (exit_price - entry_price) / entry_price * 100
            })
            
            print(f"{row.name.date()}: SELL at ${exit_price:.2f}, Profit: ${profit:.2f}")
            position = 0
    
    # Calculate metrics
    trades_df = pd.DataFrame(trades)
    
    if len(trades) > 0:
        total_return = (capital - initial_capital) / initial_capital * 100
        win_rate = len(trades_df[trades_df['profit'] > 0]) / len(trades_df) * 100
        avg_win = trades_df[trades_df['profit'] > 0]['profit'].mean()
        avg_loss = trades_df[trades_df['profit'] < 0]['profit'].mean()
        
        print("\n" + "="*50)
        print("BACKTEST RESULTS")
        print("="*50)
        print(f"Initial Capital: ${initial_capital:,.2f}")
        print(f"Final Capital: ${capital:,.2f}")
        print(f"Total Return: {total_return:.2f}%")
        print(f"Number of Trades: {len(trades)}")
        print(f"Win Rate: {win_rate:.2f}%")
        print(f"Average Win: ${avg_win:.2f}")
        print(f"Average Loss: ${avg_loss:.2f}")
        print(f"Profit Factor: {abs(avg_win/avg_loss):.2f}")
    
    return trades_df, capital

# Run backtest
if __name__ == '__main__':
    # Load data
    data = pd.read_csv('ORCL_historical.csv', index_col='Date', parse_dates=True)
    
    # Run backtest
    trades, final_capital = backtest(data, initial_capital=10000)
    
    # Save results
    trades.to_csv('backtest_results.csv', index=False)
```

**3. Run It**

```bash
python backtest_simple.py
```

**Expected Output:**
```
2023-03-15: BUY at $85.32
2023-03-28: SELL at $88.45, Profit: $366.78
2023-06-12: BUY at $82.10
...

==================================================
BACKTEST RESULTS
==================================================
Initial Capital: $10,000.00
Final Capital: $12,450.00
Total Return: 24.50%
Number of Trades: 18
Win Rate: 66.67%
Average Win: $425.50
Average Loss: -$185.20
Profit Factor: 2.30
```

---

## Option 2: Professional Backtesting with Backtrader

### Install Backtrader

```bash
pip install backtrader matplotlib --break-system-packages
```

### Create Strategy

```python
# backtest_backtrader.py
import backtrader as bt
import pandas as pd

class AITradingStrategy(bt.Strategy):
    params = (
        ('rsi_period', 14),
        ('rsi_overbought', 70),
        ('rsi_oversold', 30),
    )
    
    def __init__(self):
        # Indicators
        self.rsi = bt.indicators.RSI(self.data.close, period=self.params.rsi_period)
        self.macd = bt.indicators.MACD(self.data.close)
        
    def next(self):
        if not self.position:  # No position
            # BUY signal
            if self.rsi < self.params.rsi_oversold and self.macd.macd > self.macd.signal:
                self.buy(size=100)
                
        else:  # In position
            # SELL signal
            if self.rsi > self.params.rsi_overbought and self.macd.macd < self.macd.signal:
                self.sell(size=100)

# Create Cerebro engine
cerebro = bt.Cerebro()

# Load data
data = bt.feeds.YahooFinanceCSVData(
    dataname='ORCL_historical.csv',
    fromdate=pd.Timestamp('2023-01-01'),
    todate=pd.Timestamp('2024-12-31')
)

# Add data and strategy
cerebro.adddata(data)
cerebro.addstrategy(AITradingStrategy)

# Set initial capital
cerebro.broker.setcash(10000.0)

# Add analyzers
cerebro.addanalyzer(bt.analyzers.SharpeRatio, _name='sharpe')
cerebro.addanalyzer(bt.analyzers.DrawDown, _name='drawdown')
cerebro.addanalyzer(bt.analyzers.TradeAnalyzer, _name='trades')

# Run backtest
print('Starting Portfolio Value: %.2f' % cerebro.broker.getvalue())
results = cerebro.run()
print('Final Portfolio Value: %.2f' % cerebro.broker.getvalue())

# Get results
strat = results[0]
print('Sharpe Ratio:', strat.analyzers.sharpe.get_analysis())
print('Drawdown:', strat.analyzers.drawdown.get_analysis())
print('Trades:', strat.analyzers.trades.get_analysis())

# Plot results
cerebro.plot()
```

---

## Option 3: AI-Powered Backtesting (Use Your Claude Integration)

Since you already have Claude API integrated, use it for backtesting too!

```python
# backtest_with_ai.py
import pandas as pd
import requests
import json

def get_ai_signal(row, api_key):
    """Call your backend AI endpoint with historical data"""
    
    prompt = f"""Historical market data point:
    
    Date: {row.name}
    Price: ${row['Close']:.2f}
    RSI: {row['RSI']:.1f}
    MACD: {row['MACD']:.2f}
    
    Provide trading signal in JSON:
    {{
      "signal": "BUY/SELL/WAIT",
      "confidence": 0-100,
      "reasoning": "brief explanation"
    }}
    """
    
    response = requests.post('http://localhost:8080/api/analyze', 
        json={'prompt': prompt, 'symbol': 'ORCL'})
    
    return response.json()['signal']

def backtest_with_ai(data, api_key):
    """Backtest using AI signals"""
    
    # Calculate indicators
    data['RSI'] = calculate_rsi(data['Close'])
    data['MACD'], _ = calculate_macd(data['Close'])
    
    capital = 10000
    position = 0
    trades = []
    
    for i in range(20, len(data)):  # Start after indicators warm up
        row = data.iloc[i]
        
        # Get AI signal
        ai_signal = get_ai_signal(row, api_key)
        
        if ai_signal['signal'] == 'BUY' and position == 0 and ai_signal['confidence'] > 70:
            position = 1
            entry_price = row['Close']
            print(f"{row.name.date()}: AI BUY at ${entry_price:.2f} ({ai_signal['confidence']}% confidence)")
            print(f"  Reasoning: {ai_signal['reasoning']}")
            
        elif ai_signal['signal'] == 'SELL' and position == 1:
            exit_price = row['Close']
            profit = (exit_price - entry_price) * (capital / entry_price)
            capital += profit
            
            trades.append({
                'exit_date': row.name,
                'entry_price': entry_price,
                'exit_price': exit_price,
                'profit': profit,
                'ai_reasoning': ai_signal['reasoning']
            })
            
            print(f"{row.name.date()}: AI SELL at ${exit_price:.2f}, Profit: ${profit:.2f}")
            position = 0
    
    return pd.DataFrame(trades), capital
```

---

## Option 4: Paper Trading with IBKR (Recommended Before Live)

Instead of historical backtesting, use **IBKR Paper Trading Account**:

### Steps:

**1. Create IBKR Paper Trading Account**
- Log into IBKR Client Portal
- Go to Account Management → Settings → Paper Trading
- Create paper trading account (it's free)

**2. Update Your System**

```javascript
// In your frontend, add toggle for paper trading
const [isPaperTrading, setIsPaperTrading] = useState(true);

// In backend server.js, connect to paper trading
const ib = new IBClient({
  host: 'localhost',
  port: 7497,  // Paper trading port (live is 7496)
  clientId: 1
});
```

**3. Run Your System Live (But with Fake Money)**

Your existing platform will:
- Generate real AI signals
- Execute trades in paper account
- Track P&L in real-time
- No risk of losing money

**4. Track Performance**

```javascript
// Add to your frontend
const [paperTradingStats, setPaperTradingStats] = useState({
  startingCapital: 10000,
  currentCapital: 10000,
  totalTrades: 0,
  winRate: 0,
  profitFactor: 0
});

// Update after each trade
useEffect(() => {
  // Calculate stats from executed trades
  const wins = trades.filter(t => t.profit > 0).length;
  const winRate = (wins / trades.length) * 100;
  
  setPaperTradingStats({
    currentCapital: startingCapital + totalProfit,
    totalTrades: trades.length,
    winRate: winRate,
    profitFactor: calculateProfitFactor(trades)
  });
}, [trades]);
```

---

## Option 5: Cloud Backtesting with QuantConnect (Advanced)

For institutional-grade backtesting:

**1. Sign up at QuantConnect.com (Free)**

**2. Create Algorithm**

```python
# QuantConnect LEAN Algorithm
from AlgorithmImports import *

class AITradingAlgorithm(QCAlgorithm):
    
    def Initialize(self):
        self.SetStartDate(2023, 1, 1)
        self.SetEndDate(2024, 12, 31)
        self.SetCash(10000)
        
        # Add assets
        self.orcl = self.AddEquity("ORCL", Resolution.Daily).Symbol
        
        # Indicators
        self.rsi = self.RSI(self.orcl, 14)
        self.macd = self.MACD(self.orcl, 12, 26, 9)
        
    def OnData(self, data):
        if not self.rsi.IsReady or not self.macd.IsReady:
            return
            
        # Your signal logic
        if self.rsi.Current.Value < 30 and self.macd.Current.Value > self.macd.Signal.Current.Value:
            if not self.Portfolio.Invested:
                self.SetHoldings(self.orcl, 1.0)
                self.Debug(f"BUY: RSI={self.rsi.Current.Value:.2f}")
                
        elif self.rsi.Current.Value > 70 and self.macd.Current.Value < self.macd.Signal.Current.Value:
            if self.Portfolio.Invested:
                self.Liquidate(self.orcl)
                self.Debug(f"SELL: RSI={self.rsi.Current.Value:.2f}")
```

**3. Run Backtest in Cloud**
- QuantConnect runs it on their servers
- Get detailed analytics
- Free historical data included

---

## Recommended Backtesting Workflow

### Phase 1: Quick Validation (Week 1)
1. ✅ Download 1 year of data (yfinance)
2. ✅ Run simple Python backtest
3. ✅ Check if strategy is profitable at all

### Phase 2: Detailed Analysis (Week 2)
4. ✅ Use Backtrader for proper analytics
5. ✅ Test multiple symbols
6. ✅ Optimize parameters

### Phase 3: Paper Trading (Month 1)
7. ✅ Run live with IBKR paper account
8. ✅ Track performance daily
9. ✅ Validate AI signals in real-time

### Phase 4: Small Live (Month 2)
10. ✅ Start with smallest position sizes
11. ✅ 1 contract per trade maximum
12. ✅ Monitor for 30 days

### Phase 5: Scale (Month 3+)
13. ✅ Increase position sizes gradually
14. ✅ Add more markets
15. ✅ Implement risk management

---

## Key Metrics to Track

### Profitability:
- Total Return %
- Annualized Return
- Risk-Adjusted Return (Sharpe Ratio)

### Risk:
- Maximum Drawdown
- Win Rate %
- Profit Factor (Avg Win / Avg Loss)
- Average Trade Duration

### Reliability:
- Number of Trades
- Consecutive Losses
- Correlation with Market

### AI-Specific:
- Signal Confidence vs Actual Outcome
- AI vs Technical-Only Performance
- Cost of AI vs Value Added

---

## Critical Warnings

⚠️ **Backtesting Pitfalls:**

1. **Overfitting** - Strategy works on historical data but fails live
2. **Look-Ahead Bias** - Using future data in past decisions
3. **Survivorship Bias** - Only testing on symbols that survived
4. **Transaction Costs** - Forgetting commissions and slippage
5. **Market Regime Changes** - 2023 strategy may not work in 2026

⚠️ **Paper Trading Advantages:**

- Tests execution in real market conditions
- Includes slippage and market impact
- Validates order routing
- No look-ahead bias possible
- Free risk practice

---

## Next Steps for You

**This Week:**
1. Download historical data for ORCL
2. Run simple backtest script (Option 1)
3. Check if your AI signals would have been profitable

**Next Week:**
4. Set up IBKR paper trading account
5. Connect your system to paper trading
6. Run for 2-4 weeks

**Month 2:**
7. Analyze paper trading results
8. If profitable, consider small live trades
9. If not, refine strategy

---

## Resources

**Data Sources:**
- yfinance (free, limited)
- Alpha Vantage API (free tier available)
- Polygon.io (paid, institutional quality)
- IBKR Historical Data (free for clients)

**Backtesting Frameworks:**
- Backtrader (Python, free, popular)
- QuantConnect (Cloud, free tier, pro features)
- Zipline (Python, free, advanced)
- MetaTrader 5 (Free, forex/futures focused)

**Paper Trading:**
- IBKR Paper Trading (free, realistic)
- TD Ameritrade paperMoney (free)
- Tradovate Replay (free, futures focused)

---

**Want me to create any of these backtesting scripts specifically for your system?** 🎯

I can generate:
1. Complete backtest script for your Oracle SELL-only system
2. Multi-market backtest across all 6 systems
3. AI vs Technical comparison backtest
4. Paper trading performance tracker

Just let me know which one would be most valuable!
