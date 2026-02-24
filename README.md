# AI-Powered Trading Platform

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Docker](https://img.shields.io/badge/Docker-Ready-blue.svg)](https://www.docker.com/)
[![IBKR](https://img.shields.io/badge/IBKR-Integration-green.svg)](https://www.interactivebrokers.com/)
[![Claude AI](https://img.shields.io/badge/Claude-AI%20Powered-purple.svg)](https://www.anthropic.com/)

A production-grade algorithmic trading platform with AI-powered signal generation, real-time market data streaming from Interactive Brokers, and comprehensive technical analysis across 6 major markets.

![Trading Platform](docs/images/dashboard-preview.png)

## 🚀 Features

- **6 Live Trading Systems** - ES, NQ, RTY, NKD, ETH, ORCL
- **AI-Powered Analysis** - Claude Sonnet 4 integration for intelligent market analysis
- **Real-Time Data** - WebSocket streaming from Interactive Brokers TWS/Gateway
- **Technical Indicators** - RSI, MACD, Bollinger Bands, VIX analysis
- **Docker Deployment** - Full containerization with Docker Compose
- **Paper Trading** - Safe testing with IBKR paper trading accounts
- **Graceful Fallbacks** - Works with or without AI (technical analysis backup)
- **Production-Ready** - Comprehensive error handling and null safety

## 📊 Supported Markets

| Market | Symbol | Contract Type | Port |
|--------|--------|---------------|------|
| S&P 500 E-mini | ES | Futures | 3004 |
| Nasdaq-100 E-mini | NQ | Futures | 3006 |
| Russell 2000 E-mini | RTY | Futures | 3002 |
| Nikkei 225 USD | NKD | Futures | 3003 |
| Ethereum | ETH | Futures | 3000 |
| Oracle Stock | ORCL | Stock (Sell-Only) | 3005 |

## 🎯 Quick Start

### Prerequisites

- **Docker Desktop** (Windows/Mac) or Docker + Docker Compose (Linux)
- **Interactive Brokers Account** ([Sign up here](https://www.interactivebrokers.com/))
  - Paper trading account (free, recommended for testing)
  - TWS or IB Gateway installed
- **Anthropic API Key** (Optional - [$5 free credit](https://console.anthropic.com/))
  - System works perfectly without AI using technical analysis

### Installation

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/ai-trading-platform.git
cd ai-trading-platform

# Configure environment
cp backend/.env.example backend/.env
# Edit backend/.env and add your Anthropic API key (optional)

# Start all services
docker-compose up -d

# Open dashboards
# Visit http://localhost:3004 for S&P 500
# Visit http://localhost:3006 for Nasdaq
# etc. (see table above for all ports)
```

### IBKR Setup

1. **Start TWS or IB Gateway**
2. **Enable API Access:**
   - File → Global Configuration → API → Settings
   - ✅ Enable ActiveX and Socket Clients
   - ✅ Read-Only API: OFF
   - Socket Port: **7497** (paper trading) or **7496** (live)
   - Trusted IP: `127.0.0.1`

3. **Connect from Dashboard:**
   - Click "Connect to IBKR" button
   - Accept connection in TWS popup

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Frontend (React)                      │
│  ┌──────────┬──────────┬──────────┬──────────────────┐  │
│  │   ES     │    NQ    │   RTY    │   NKD│ETH│ORCL   │  │
│  │  :3004   │  :3006   │  :3002   │ :3003│:3000│:3005│  │
│  └──────────┴──────────┴──────────┴──────────────────┘  │
│                         ↓                                │
│              WebSocket Connection (WS)                   │
│                         ↓                                │
├─────────────────────────────────────────────────────────┤
│              Backend (Node.js/Express)                   │
│                     Port 8080                            │
│  ┌─────────────────────────────────────────────────┐    │
│  │ • WebSocket Server                              │    │
│  │ • IBKR TWS API Integration                      │    │
│  │ • Claude AI Proxy                               │    │
│  │ • Market Data Broadcasting                      │    │
│  └─────────────────────────────────────────────────┘    │
│                         ↓                                │
├─────────────────────────────────────────────────────────┤
│          External Services                               │
│  ┌──────────────┐  ┌─────────────┐  ┌──────────────┐   │
│  │  IBKR TWS    │  │ Claude API  │  │ Market Data  │   │
│  │  Port 7497   │  │ (Anthropic) │  │   Streams    │   │
│  └──────────────┘  └─────────────┘  └──────────────┘   │
└─────────────────────────────────────────────────────────┘
```

## 🧠 AI Integration

The platform uses **Claude Sonnet 4** for intelligent market analysis:

### How It Works

1. **Real-time data** flows from IBKR (price, volume, indicators)
2. **Technical analysis** calculated (RSI, MACD, Bollinger Bands)
3. **AI prompt** generated with market context
4. **Claude API** analyzes and returns trading signal with reasoning
5. **Fallback** to pure technical analysis if AI unavailable

### AI vs Technical-Only

**With AI:**
```json
{
  "signal": "SELL",
  "confidence": 78,
  "reasoning": "S&P showing bearish divergence at resistance. VIX rising 
                suggests volatility. Order flow favors sellers. Consider 
                scaling out 50% with trailing stop.",
  "entryPrice": 5950.25,
  "targetPrice": 5945.00,
  "stopLoss": 5952.50
}
```

**Without AI (Technical):**
```json
{
  "signal": "SELL",
  "confidence": 65,
  "reasoning": "RSI: 72 (overbought), MACD bearish crossover",
  "entryPrice": 5950.25,
  "targetPrice": 5945.00,
  "stopLoss": 5952.50
}
```

### Cost

- **Free tier:** $5 credit (500+ signals)
- **Typical usage:** $10-15/month
- **Per signal:** ~$0.01
- **Alternative:** Use technical-only mode (free)

## 📈 Usage

### Dashboard Interface

Each dashboard provides:
- **Real-time price data** - Bid, Ask, Last, Volume
- **Technical indicators** - Live RSI, MACD, Bollinger Bands
- **AI analysis button** - Generate trading signal
- **Signal display** - Entry, Target, Stop Loss with reasoning
- **Market data stream** - Live updates via WebSocket

### Generating Signals

1. **Connect to IBKR** - Click "Connect to IBKR" button
2. **Wait for data** - Live prices will start streaming
3. **Execute analysis** - Click "Execute Analysis" button
4. **Review signal** - AI/Technical signal appears with confidence %
5. **Trade (optional)** - Execute manually in TWS based on signal

### Paper Trading (Recommended)

```javascript
// In backend/server.js
const IBKR_PORT = 7497;  // Paper trading mode
```

- **Zero risk** - All trades use simulated money
- **Real conditions** - Actual market data and execution
- **Perfect for testing** - Validate strategy before going live

See [PAPER_TRADING_SETUP.md](docs/PAPER_TRADING_SETUP.md) for details.

## 🛠️ Configuration

### Environment Variables

```bash
# backend/.env
PORT=8080
ANTHROPIC_API_KEY=sk-ant-your-key-here  # Optional
IBKR_HOST=host.docker.internal
IBKR_PORT=7497  # 7497=paper, 7496=live
```

### Trading Modes

Each market has multiple strategy modes:

**Oracle (ORCL) - Sell-Only System:**
- Swing Sell (1-3 days)
- Day Sell (intraday)
- Momentum Sell (trend exhaustion)

**Futures (ES, NQ, RTY, NKD):**
- Scalping (1-5 min)
- Day Trading (intraday)
- Swing Trading (multi-day)

## 🧪 Backtesting

See [BACKTESTING_GUIDE.md](docs/BACKTESTING_GUIDE.md) for:
- Historical data backtesting
- Paper trading validation
- Performance metrics
- Strategy optimization

## 📁 Project Structure

```
ai-trading-platform/
├── backend/
│   ├── server.js           # Express server + WebSocket
│   ├── package.json        # Node dependencies
│   ├── Dockerfile          # Backend container
│   └── .env.example        # Environment template
├── frontend/
│   ├── sp500-mini-ibkr-trading-solution.jsx
│   ├── nasdaq-futures-trading-system.jsx
│   ├── russell2000-ibkr-trading-solution.jsx
│   ├── nikkei225-ibkr-trading-solution.jsx
│   ├── eth-ibkr-trading-solution.jsx
│   ├── oracle-stock-sell-system.jsx
│   ├── package.json        # React dependencies
│   └── Dockerfile          # Frontend container template
├── docs/
│   ├── SETUP.md            # Detailed setup guide
│   ├── PAPER_TRADING.md    # Paper trading instructions
│   ├── BACKTESTING.md      # Backtesting guide
│   ├── API.md              # API documentation
│   └── TROUBLESHOOTING.md  # Common issues
├── docker-compose.yml      # Orchestration
├── README.md               # This file
├── LICENSE                 # MIT License
└── .gitignore             # Git ignore rules
```

## 🔧 Development

### Running Locally (Without Docker)

**Backend:**
```bash
cd backend
npm install
npm start
```

**Frontend:**
```bash
cd frontend
npm install
npm start
```

### Adding New Markets

1. Copy an existing dashboard (e.g., `sp500-mini-ibkr-trading-solution.jsx`)
2. Update symbol and contract details
3. Modify AI prompt for market-specific context
4. Add to `docker-compose.yml`
5. Build and deploy

## 📊 Performance Metrics

Track these key metrics in your trading journal:

- **Win Rate** - % of profitable trades
- **Profit Factor** - Avg Win / Avg Loss
- **Sharpe Ratio** - Risk-adjusted returns
- **Max Drawdown** - Largest peak-to-trough decline
- **AI Confidence vs Results** - Does high confidence = better accuracy?

## ⚠️ Risk Warning

**IMPORTANT:** This is a trading system that can lose money.

- ✅ Start with **paper trading** (simulated money)
- ✅ Test for **30+ trades** minimum before going live
- ✅ Use **proper position sizing** (1-2% risk per trade)
- ✅ Set **stop losses** on every trade
- ✅ Never trade with money you can't afford to lose
- ⚠️ Past performance does not guarantee future results
- ⚠️ AI signals are not financial advice

## 🤝 Contributing

Contributions welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) first.

### How to Contribute

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📝 License

This project is licensed under the MIT License - see [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Interactive Brokers** - Market data and execution API
- **Anthropic** - Claude AI for intelligent analysis
- **@stoqey/ib** - Node.js IBKR API wrapper
- **React** - Frontend framework
- **Docker** - Containerization platform

## 📧 Contact

**Dennis Meinecke**
- LinkedIn: [linkedin.com/in/aipo](https://www.linkedin.com/in/aipo)
- Email: dennis.r.meinecke@gmail.com

## 🌟 Star History

[![Star History Chart](https://api.star-history.com/svg?repos=YOUR_USERNAME/ai-trading-platform&type=Date)](https://star-history.com/#YOUR_USERNAME/ai-trading-platform&Date)

---

**Built with [Claude AI](https://www.anthropic.com/claude) - Making the impossible, possible.** 🚀

*Disclaimer: This software is for educational purposes. The authors and contributors are not responsible for any financial losses incurred through the use of this software. Always do your own research and consult with a financial advisor before trading.*
