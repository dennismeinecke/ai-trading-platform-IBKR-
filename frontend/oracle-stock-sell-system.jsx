import React, { useState, useEffect, useRef } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart, BarChart, Bar, Legend, ComposedChart } from 'recharts';
import { TrendingDown, Activity, Brain, Target, AlertCircle, BarChart3, Zap, Shield, DollarSign, Clock, Wifi, WifiOff, RefreshCw, Radio, TrendingUp } from 'lucide-react';

const OracleStockTradingDashboard = () => {
  const [activeMode, setActiveMode] = useState('technicalSell');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [tradeSignal, setTradeSignal] = useState(null);
  const [dailyData, setDailyData] = useState([]);
  const [analysisResults, setAnalysisResults] = useState(null);
  const [ibkrConnected, setIbkrConnected] = useState(false);
  const [liveQuote, setLiveQuote] = useState({
    symbol: 'ORCL',
    price: 160.14,
    bid: 160.12,
    ask: 160.16,
    bidSize: 500,
    askSize: 500,
    volume: 0,
    high: 162.30,
    low: 155.29,
    change: 0,
    openPrice: 159.25,
    previousClose: 159.25,
    timestamp: new Date()
  });
  const [orderBook, setOrderBook] = useState({ bids: [], asks: [] });
  const [technicals, setTechnicals] = useState({
    rsi: 58,
    macd: 0.45,
    sma20: 165.94,
    sma50: 175.20,
    sma200: 190.50,
    bollingerUpper: 175.00,
    bollingerLower: 145.00
  });
  const wsRef = useRef(null);

  // Trading modes configuration - ALL FOCUSED ON SELLING
  const tradingModes = {
    technicalSell: {
      name: 'Technical Sell Signal',
      icon: BarChart3,
      description: 'Identifies optimal sell points using RSI, MACD, and moving averages',
      color: '#ff006e',
      strategy: 'Sells when RSI overbought (>70), bearish MACD crossover, or price above upper Bollinger',
      timeframe: '1 day',
      typical_trades: '1-3 per week'
    },
    momentumReversal: {
      name: 'Momentum Reversal',
      icon: TrendingDown,
      description: 'Catches the peak of uptrends and sells before reversal',
      color: '#e85d04',
      strategy: 'Monitors volume divergence and momentum indicators to exit at peak',
      timeframe: '1 day',
      typical_trades: '2-4 per week'
    },
    resistanceSell: {
      name: 'Resistance Breakout Fail',
      icon: Shield,
      description: 'Sells when price fails to break key resistance levels',
      color: '#d62828',
      strategy: 'Identifies failed breakouts and resistance rejections for sell signals',
      timeframe: '1 day',
      typical_trades: '1-2 per week'
    },
    profitTarget: {
      name: 'Profit Target Exit',
      icon: Target,
      description: 'Takes profits at predetermined percentage gains',
      color: '#06ffa5',
      strategy: 'Sells when price reaches 3%, 5%, or 8% gains from entry',
      timeframe: '1 day',
      typical_trades: '1-3 per week'
    },
    aiSentiment: {
      name: 'AI Sentiment Sell',
      icon: Brain,
      description: 'Uses AI to analyze news, earnings, and market sentiment',
      color: '#ffd60a',
      strategy: 'AI processes news sentiment, earnings reports, and analyst ratings for sell signals',
      timeframe: '1 day',
      typical_trades: '1-2 per week'
    },
    stopLossProtection: {
      name: 'Stop Loss & Protection',
      icon: Zap,
      description: 'Automatic sell triggers for downside protection',
      color: '#ff4d6d',
      strategy: 'Trailing stops, support breaks, and rapid decline protection',
      timeframe: '1 day',
      typical_trades: '1-2 per month'
    }
  };

  // WebSocket connection to backend
  const connectToBackend = () => {
    const websocket = new WebSocket(`ws://${window.location.hostname}:8080`);
    
    websocket.onopen = () => {
      console.log('✅ WebSocket connected to backend');
    };
    
    websocket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      console.log('Received from backend:', data.type);
      
      switch(data.type) {
        case 'connection':
          setIbkrConnected(data.connected);
          console.log('IBKR connection status:', data.connected);
          break;
          
        case 'price':
          handlePriceUpdate(data);
          break;
          
        case 'size':
          handleSizeUpdate(data);
          break;
          
        case 'depth':
          handleDepthUpdate(data);
          break;
          
        default:
          console.log('Unknown message type:', data.type);
      }
    };
    
    websocket.onerror = (error) => {
      console.error('❌ WebSocket error:', error);
      setIbkrConnected(false);
    };
    
    websocket.onclose = () => {
      console.log('WebSocket disconnected');
      setIbkrConnected(false);
    };
    
    wsRef.current = websocket;
  };

  // Handle price updates from IBKR
  const handlePriceUpdate = (data) => {
    console.log('Price update:', data.tickType, data.price);
    
    // CRITICAL FIX: Filter by symbol to prevent cross-contamination
    if (data.symbol && data.symbol !== 'ORCL') {
      return; // Ignore data for other symbols
    }
    
    setLiveQuote(prev => {
      const updated = {
        ...prev,
        timestamp: new Date()
      };
      
      if (data.tickType === 'bid') updated.bid = data.price;
      if (data.tickType === 'ask') updated.ask = data.price;
      if (data.tickType === 'last') {
        updated.price = data.price;
        updated.change = ((data.price - prev.previousClose) / prev.previousClose * 100).toFixed(2);
        
        // Update daily chart
        setDailyData(prevData => {
          const newPoint = {
            time: new Date().toLocaleDateString(),
            price: data.price,
            volume: prev.volume
          };
          const newData = [...prevData, newPoint];
          return newData.slice(-30); // Keep last 30 days
        });
      }
      if (data.tickType === 'high') updated.high = data.price;
      if (data.tickType === 'low') updated.low = data.price;
      if (data.tickType === 'open') updated.openPrice = data.price;
      
      return updated;
    });
  };

  // Handle size updates from IBKR
  const handleSizeUpdate = (data) => {
    setLiveQuote(prev => {
      const updated = { ...prev };
      
      if (data.sizeType === 'bidSize') updated.bidSize = data.size;
      if (data.sizeType === 'askSize') updated.askSize = data.size;
      if (data.sizeType === 'volume') updated.volume = data.size;
      
      return updated;
    });
  };

  // Handle order book depth updates from IBKR
  const handleDepthUpdate = (data) => {
    setOrderBook(prev => {
      const newBook = { ...prev };
      const side = data.side === 0 ? 'asks' : 'bids';
      
      if (data.operation === 0) {
        newBook[side].splice(data.position, 0, {
          price: data.price,
          size: data.size
        });
      } else if (data.operation === 1) {
        if (newBook[side][data.position]) {
          newBook[side][data.position] = {
            price: data.price,
            size: data.size
          };
        }
      } else if (data.operation === 2) {
        newBook[side].splice(data.position, 1);
      }
      
      return newBook;
    });
  };

  // Connect to IBKR through backend
  const connectToIBKR = async () => {
    try {
      console.log('🔌 Connecting to IBKR backend...');
      
      connectToBackend();
      
      const response = await fetch('/api/connect', {
        method: 'POST'
      });
      
      const result = await response.json();
      console.log('Backend response:', result.message);
      
      if (result.success) {
        setTimeout(() => subscribeToMarketData(), 2000);
      }
    } catch (error) {
      console.error('❌ Connection error:', error);
      alert('Failed to connect to backend. Make sure backend server is running.');
      setIbkrConnected(false);
    }
  };

  // Subscribe to Oracle stock data
  const subscribeToMarketData = async () => {
    try {
      console.log('📊 Subscribing to ORCL market data...');
      
      const response = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          symbol: 'ORCL',
          secType: 'STK',
          exchange: 'SMART',
          currency: 'USD'
        })
      });
      
      const result = await response.json();
      console.log('✅ ORCL subscription:', result.message);
    } catch (error) {
      console.error('❌ Subscription error:', error);
    }
  };

  // Disconnect from IBKR
  const disconnectFromIBKR = async () => {
    try {
      console.log('Disconnecting from IBKR...');
      
      if (wsRef.current) {
        wsRef.current.close();
      }
      
      await fetch('/api/disconnect', {
        method: 'POST'
      });
      
      setIbkrConnected(false);
      console.log('Disconnected');
    } catch (error) {
      console.error('Disconnect error:', error);
    }
  };

  // Calculate sell indicators
  const calculateSellSignals = () => {
    if (!liveQuote) return null;
    
    const price = liveQuote.price;
    const change = parseFloat(liveQuote.change);
    
    // RSI-based sell signal
    const rsiSell = technicals.rsi > 70 ? 'STRONG SELL' : technicals.rsi > 65 ? 'SELL' : 'HOLD';
    
    // MACD sell signal
    const macdSell = technicals.macd < -0.2 ? 'SELL' : 'HOLD';
    
    // Bollinger Bands sell
    const bollingerSell = price > technicals.bollingerUpper ? 'SELL' : 'HOLD';
    
    // Moving average sell
    const maSell = price < technicals.sma20 ? 'SELL' : 'HOLD';
    
    // Price vs previous close
    const gainPercent = change;
    const profitSell = gainPercent > 3 ? 'TAKE PROFIT' : gainPercent > 5 ? 'STRONG PROFIT' : 'HOLD';
    
    return {
      price,
      change,
      rsi: technicals.rsi,
      rsiSignal: rsiSell,
      macd: technicals.macd,
      macdSignal: macdSell,
      bollingerSignal: bollingerSell,
      maSignal: maSell,
      profitSignal: profitSell,
      overallSignal: rsiSell === 'STRONG SELL' || bollingerSell === 'SELL' ? 'SELL NOW' : 
                     rsiSell === 'SELL' || macdSell === 'SELL' ? 'CONSIDER SELLING' : 'HOLD'
    };
  };

  // AI Analysis for SELL signals using Claude API
  const runAIAnalysis = async () => {
    try {
      console.log('🎯 ANALYZE BUTTON CLICKED!');
      setIsAnalyzing(true);
      const signals = calculateSellSignals();
      const mode = tradingModes[activeMode];
      
      const prompt = `You are an Oracle (ORCL) stock trader - SELL SIGNALS ONLY.

LIVE IBKR DATA:
Price: $${(liveQuote.price || 0).toFixed(2)}
Change: ${liveQuote.change}%
RSI: ${signals.rsi} (>70 = overbought)

Strategy: ${mode.name}
IMPORTANT: NEVER recommend BUY - only SELL or HOLD

JSON response:
{
  "signal": "SELL" or "HOLD",
  "confidence": 0-100,
  "sellPrice": number,
  "reasoning": "explanation",
  "timeHorizon": "when to sell",
  "orderType": "MKT/LMT",
  "limitPrice": number,
  "stopLoss": null,
  "targetProfit": "gain %",
  "riskLevel": "LOW/MED/HIGH",
  "ibkrExecution": "TWS instructions"
}`;
      
      console.log('📡 Calling AI...');
      console.log('Prompt length:', prompt.length, 'chars');
      console.log('Symbol:', liveQuote.symbol);
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, symbol: 'ORCL' })
      });

      const result = await response.json();
      if (!result.success) throw new Error(result.error);
      
      console.log('✅ AI SELL Signal:', result.signal.signal, result.signal.confidence + '%');
      setTradeSignal(result.signal);
      setAnalysisResults({
        mode: mode.name,
        timestamp: new Date().toLocaleString(),
        signals,
        currentPrice: liveQuote.price,
        dataSource: 'Claude AI + IBKR'
      });
      
    } catch (error) {
      console.error('❌ AI FAILED:', error);
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
      console.log('⚠️ Using technical fallback');
      
      const currentPrice = parseFloat(liveQuote.price) || 160;
      const bidPrice = parseFloat(liveQuote.bid) || currentPrice;
      const signals = calculateSellSignals();
      
      setTradeSignal({
        signal: signals.overallSignal === 'SELL NOW' ? 'SELL' : 'HOLD',
        confidence: signals.rsi > 70 ? 85 : 60,
        sellPrice: bidPrice,
        reasoning: `RSI: ${signals.rsi}. Technical sell analysis.`,
        timeHorizon: 'End of day',
        orderType: 'LMT',
        limitPrice: bidPrice,
        stopLoss: null,
        targetProfit: 'Lock in gains',
        riskLevel: signals.rsi > 70 ? 'HIGH' : 'MEDIUM',
        ibkrExecution: 'Limit sell via TWS'
      });
      
      setAnalysisResults({
        mode: tradingModes[activeMode].name,
        timestamp: new Date().toLocaleString(),
        signals: calculateSellSignals(),
        currentPrice: liveQuote.price,
        dataSource: 'IBKR Technical'
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #8b0000 0%, #dc143c 50%, #b22222 100%)',
      color: '#ffebee',
      fontFamily: '"Inter", "SF Pro Display", system-ui, sans-serif',
      padding: '2rem',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Background effects */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundImage: `
          linear-gradient(rgba(255, 0, 110, 0.05) 1px, transparent 1px),
          linear-gradient(90deg, rgba(255, 0, 110, 0.05) 1px, transparent 1px)
        `,
        backgroundSize: '40px 40px',
        opacity: 0.4,
        pointerEvents: 'none'
      }} />

      <div style={{ maxWidth: '1900px', margin: '0 auto', position: 'relative', zIndex: 1 }}>
        {/* Header */}
        <div style={{
          marginBottom: '2rem',
          borderBottom: '2px solid rgba(255, 0, 110, 0.3)',
          paddingBottom: '2rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
              <div style={{
                width: '70px',
                height: '70px',
                background: 'linear-gradient(135deg, #ff006e 0%, #ff4d6d 100%)',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 8px 32px rgba(255, 0, 110, 0.5)'
              }}>
                <TrendingDown size={40} style={{ color: '#fff' }} />
              </div>
              <div>
                <h1 style={{
                  margin: 0,
                  fontSize: '3.2rem',
                  fontWeight: 900,
                  background: 'linear-gradient(135deg, #ff006e 0%, #ff4d6d 50%, #ffccd5 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  letterSpacing: '-0.03em'
                }}>
                  ORACLE SELL SYSTEM
                </h1>
                <p style={{
                  margin: '0.5rem 0 0 0',
                  color: '#ffccd5',
                  fontSize: '1rem',
                  letterSpacing: '0.5px',
                  fontWeight: 500
                }}>
                  ORCL Stock • 1-Day Timeframe • SELL Signals Only • IBKR TWS API
                </p>
              </div>
            </div>
            
            {/* IBKR Connection Status */}
            <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'center' }}>
              <div style={{
                background: ibkrConnected ? 'rgba(255, 0, 110, 0.15)' : 'rgba(255, 204, 213, 0.1)',
                border: `2px solid ${ibkrConnected ? '#ff006e' : '#ffccd5'}`,
                borderRadius: '14px',
                padding: '1.25rem 1.75rem',
                display: 'flex',
                alignItems: 'center',
                gap: '1rem'
              }}>
                {ibkrConnected ? (
                  <Radio size={28} style={{ color: '#ff006e' }} />
                ) : (
                  <WifiOff size={28} style={{ color: '#ffccd5' }} />
                )}
                <div>
                  <div style={{ fontSize: '0.75rem', color: '#ffccd5', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.1em' }}>IBKR TWS</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 800, color: ibkrConnected ? '#ff006e' : '#ffccd5' }}>
                    {ibkrConnected ? 'LIVE FEED' : 'OFFLINE'}
                  </div>
                </div>
              </div>
              
              <button
                onClick={ibkrConnected ? disconnectFromIBKR : connectToIBKR}
                style={{
                  background: ibkrConnected 
                    ? 'linear-gradient(135deg, #ffccd5 0%, #ffc0cb 100%)'
                    : 'linear-gradient(135deg, #ff006e 0%, #ff4d6d 100%)',
                  border: 'none',
                  borderRadius: '12px',
                  padding: '1.25rem 2.5rem',
                  color: ibkrConnected ? '#8b0000' : '#fff',
                  fontSize: '1rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  boxShadow: `0 6px 24px ${ibkrConnected ? '#ffccd5' : '#ff006e'}66`
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-3px) scale(1.05)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'none';
                }}
              >
                {ibkrConnected ? 'DISCONNECT' : 'CONNECT TO IBKR'}
              </button>
            </div>
          </div>
        </div>

        {/* Live Quote Display */}
        {ibkrConnected && liveQuote && (
          <div style={{
            background: 'rgba(255, 0, 110, 0.12)',
            border: '2px solid rgba(255, 0, 110, 0.4)',
            borderRadius: '18px',
            padding: '2rem',
            marginBottom: '2rem',
            boxShadow: '0 8px 32px rgba(255, 0, 110, 0.3)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <RefreshCw size={20} style={{ color: '#ff006e' }} />
              <span style={{ fontSize: '0.85rem', color: '#ffccd5', textTransform: 'uppercase', letterSpacing: '0.12em', fontWeight: 700 }}>
                ORCL LIVE STOCK QUOTE
              </span>
            </div>
            <div style={{ fontSize: '3rem', fontWeight: 900, color: '#ff4d6d', marginBottom: '1rem', letterSpacing: '-0.02em' }}>
              ${(liveQuote.price || 0).toFixed(2)}
              <span style={{ 
                fontSize: '1.5rem', 
                marginLeft: '1rem',
                color: parseFloat(liveQuote.change) >= 0 ? '#06ffa5' : '#ff006e'
              }}>
                {parseFloat(liveQuote.change) >= 0 ? '+' : ''}{liveQuote.change}%
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '1rem', fontSize: '0.9rem' }}>
              <div>
                <span style={{ color: '#ffccd5' }}>BID: </span>
                <span style={{ color: '#06ffa5', fontWeight: 700 }}>${(liveQuote.bid || 0).toFixed(2)}</span>
                <span style={{ color: '#ffccd5', fontSize: '0.8rem' }}> x{liveQuote.bidSize}</span>
              </div>
              <div>
                <span style={{ color: '#ffccd5' }}>ASK: </span>
                <span style={{ color: '#ff006e', fontWeight: 700 }}>${(liveQuote.ask || 0).toFixed(2)}</span>
                <span style={{ color: '#ffccd5', fontSize: '0.8rem' }}> x{liveQuote.askSize}</span>
              </div>
              <div>
                <span style={{ color: '#ffccd5' }}>HIGH: </span>
                <span style={{ fontWeight: 700 }}>${(liveQuote.high || 0).toFixed(2)}</span>
              </div>
              <div>
                <span style={{ color: '#ffccd5' }}>LOW: </span>
                <span style={{ fontWeight: 700 }}>${(liveQuote.low || 0).toFixed(2)}</span>
              </div>
            </div>
          </div>
        )}

        {/* Trading Mode Selection */}
        <div style={{ marginBottom: '2rem' }}>
          <h2 style={{
            fontSize: '1.1rem',
            textTransform: 'uppercase',
            letterSpacing: '0.15em',
            color: '#ff006e',
            marginBottom: '1.5rem',
            fontWeight: 800
          }}>
            SELL STRATEGIES (1-DAY TIMEFRAME)
          </h2>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '1rem'
          }}>
            {Object.entries(tradingModes).map(([key, mode]) => {
              const Icon = mode.icon;
              const isActive = activeMode === key;
              return (
                <button
                  key={key}
                  onClick={() => setActiveMode(key)}
                  style={{
                    background: isActive 
                      ? `linear-gradient(135deg, ${mode.color}20 0%, ${mode.color}10 100%)`
                      : 'rgba(255, 255, 255, 0.03)',
                    border: `2px solid ${isActive ? mode.color : 'rgba(255, 255, 255, 0.1)'}`,
                    borderRadius: '16px',
                    padding: '1.5rem',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease',
                    textAlign: 'left',
                    transform: isActive ? 'translateY(-6px)' : 'none',
                    boxShadow: isActive ? `0 10px 40px ${mode.color}40` : '0 4px 12px rgba(0, 0, 0, 0.4)'
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.borderColor = mode.color + '88';
                      e.currentTarget.style.transform = 'translateY(-3px)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)';
                      e.currentTarget.style.transform = 'none';
                    }
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', marginBottom: '1rem' }}>
                    <div style={{
                      background: isActive ? `${mode.color}22` : 'rgba(255, 255, 255, 0.05)',
                      padding: '0.75rem',
                      borderRadius: '10px',
                      border: `1px solid ${isActive ? mode.color : 'rgba(255, 255, 255, 0.1)'}`
                    }}>
                      <Icon size={24} style={{ color: mode.color }} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <h3 style={{
                        margin: 0,
                        fontSize: '1.15rem',
                        fontWeight: 700,
                        color: isActive ? mode.color : '#ffebee',
                        marginBottom: '0.25rem'
                      }}>
                        {mode.name}
                      </h3>
                      <div style={{
                        fontSize: '0.75rem',
                        color: '#ffccd5',
                        marginBottom: '0.5rem'
                      }}>
                        {mode.timeframe} • {mode.typical_trades}
                      </div>
                    </div>
                  </div>
                  <p style={{
                    margin: 0,
                    fontSize: '0.85rem',
                    color: '#ffccd5',
                    lineHeight: 1.5
                  }}>
                    {mode.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Analysis Section */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '2rem'
        }}>
          {/* Chart */}
          {dailyData.length > 0 && (
            <div style={{
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid rgba(255, 0, 110, 0.3)',
              borderRadius: '18px',
              padding: '1.75rem'
            }}>
              <h3 style={{
                fontSize: '1rem',
                textTransform: 'uppercase',
                letterSpacing: '0.12em',
                color: '#ff006e',
                marginBottom: '1.25rem',
                fontWeight: 800
              }}>
                DAILY PRICE CHART
              </h3>
              <ResponsiveContainer width="100%" height={420}>
                <AreaChart data={dailyData}>
                  <defs>
                    <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ff006e" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#ff006e" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.06)" />
                  <XAxis 
                    dataKey="time" 
                    stroke="#ffccd5"
                    style={{ fontSize: '0.75rem' }}
                    tick={{ fill: '#ffccd5' }}
                  />
                  <YAxis 
                    stroke="#ffccd5"
                    style={{ fontSize: '0.75rem' }}
                    tick={{ fill: '#ffccd5' }}
                    domain={['auto', 'auto']}
                  />
                  <Tooltip 
                    contentStyle={{
                      background: 'rgba(139, 0, 0, 0.98)',
                      border: '1px solid rgba(255, 0, 110, 0.4)',
                      borderRadius: '12px',
                      color: '#ffebee',
                      fontSize: '0.9rem'
                    }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="price" 
                    stroke="#ff006e" 
                    strokeWidth={3}
                    fillOpacity={1} 
                    fill="url(#colorPrice)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* AI Analysis Panel */}
          <div style={{
            background: 'rgba(255, 255, 255, 0.03)',
            border: '1px solid rgba(255, 0, 110, 0.3)',
            borderRadius: '18px',
            padding: '2rem'
          }}>
            <div style={{ marginBottom: '2rem' }}>
              <h2 style={{
                margin: 0,
                fontSize: '1.6rem',
                fontWeight: 800,
                marginBottom: '0.75rem'
              }}>
                AI Sell Analysis
              </h2>
              <p style={{
                margin: 0,
                color: '#ffccd5',
                fontSize: '0.9rem',
                lineHeight: 1.6
              }}>
                {tradingModes[activeMode].strategy}
              </p>
            </div>

            <button
              onClick={runAIAnalysis}
              disabled={isAnalyzing}
              style={{
                width: '100%',
                background: isAnalyzing
                  ? 'rgba(255, 255, 255, 0.08)' 
                  : `linear-gradient(135deg, ${tradingModes[activeMode].color} 0%, ${tradingModes[activeMode].color}dd 100%)`,
                border: 'none',
                borderRadius: '14px',
                padding: '1.5rem 2rem',
                color: isAnalyzing ? '#ffccd5' : '#fff',
                fontSize: '1.15rem',
                fontWeight: 900,
                cursor: isAnalyzing ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '1rem',
                transition: 'all 0.3s ease',
                marginBottom: '2rem'
              }}
            >
              <Brain size={26} />
              {isAnalyzing ? 'ANALYZING...' : 'ANALYZE SELL SIGNAL'}
            </button>

            {/* Trade Signal Display */}
            {tradeSignal && analysisResults && (
              <div style={{
                background: tradeSignal.signal === 'SELL' 
                  ? 'rgba(255, 0, 110, 0.12)' 
                  : 'rgba(255, 214, 10, 0.12)',
                border: `2px solid ${
                  tradeSignal.signal === 'SELL' 
                    ? '#ff006e'
                    : '#ffd60a'
                }`,
                borderRadius: '16px',
                padding: '2rem'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', marginBottom: '1.5rem' }}>
                  <Target size={36} style={{
                    color: tradeSignal.signal === 'SELL' 
                      ? '#ff006e'
                      : '#ffd60a'
                  }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.35rem' }}>
                      <h3 style={{
                        margin: 0,
                        fontSize: '2.2rem',
                        fontWeight: 900,
                        color: tradeSignal.signal === 'SELL' 
                          ? '#ff006e'
                          : '#ffd60a'
                      }}>
                        {tradeSignal.signal}
                      </h3>
                      <span style={{
                        background: 'rgba(0, 0, 0, 0.5)',
                        padding: '0.4rem 1rem',
                        borderRadius: '25px',
                        fontSize: '0.9rem',
                        fontWeight: 800
                      }}>
                        {tradeSignal.confidence}% CONF
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '1rem',
                  marginBottom: '1.25rem'
                }}>
                  <div style={{
                    background: 'rgba(0, 0, 0, 0.35)',
                    padding: '1rem',
                    borderRadius: '10px'
                  }}>
                    <div style={{ color: '#ffccd5', fontSize: '0.75rem', marginBottom: '0.35rem' }}>Sell Price</div>
                    <div style={{ fontSize: '1.4rem', fontWeight: 800 }}>${tradeSignal.sellPrice?.toFixed(2) || "N/A"}</div>
                  </div>
                  <div style={{
                    background: 'rgba(0, 0, 0, 0.35)',
                    padding: '1rem',
                    borderRadius: '10px'
                  }}>
                    <div style={{ color: '#ffccd5', fontSize: '0.75rem', marginBottom: '0.35rem' }}>Target Profit</div>
                    <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#06ffa5' }}>{tradeSignal.targetProfit}</div>
                  </div>
                  <div style={{
                    background: 'rgba(0, 0, 0, 0.35)',
                    padding: '1rem',
                    borderRadius: '10px'
                  }}>
                    <div style={{ color: '#ffccd5', fontSize: '0.75rem', marginBottom: '0.35rem' }}>Order Type</div>
                    <div style={{ fontSize: '1.4rem', fontWeight: 800 }}>{tradeSignal.orderType}</div>
                  </div>
                  <div style={{
                    background: 'rgba(0, 0, 0, 0.35)',
                    padding: '1rem',
                    borderRadius: '10px'
                  }}>
                    <div style={{ color: '#ffccd5', fontSize: '0.75rem', marginBottom: '0.35rem' }}>Risk Level</div>
                    <div style={{ fontSize: '1.4rem', fontWeight: 800, color: tradeSignal.riskLevel === 'HIGH' ? '#ff006e' : '#ffd60a' }}>
                      {tradeSignal.riskLevel}
                    </div>
                  </div>
                </div>

                <div style={{
                  background: 'rgba(0, 0, 0, 0.4)',
                  borderRadius: '10px',
                  padding: '1.25rem'
                }}>
                  <div style={{
                    color: '#ffccd5',
                    fontSize: '0.75rem',
                    textTransform: 'uppercase',
                    letterSpacing: '0.12em',
                    marginBottom: '0.65rem',
                    fontWeight: 700
                  }}>
                    Analysis
                  </div>
                  <p style={{
                    margin: 0,
                    lineHeight: 1.6,
                    fontSize: '0.9rem'
                  }}>
                    {tradeSignal.reasoning}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div style={{
          marginTop: '3rem',
          padding: '2rem',
          borderTop: '2px solid rgba(255, 0, 110, 0.3)',
          background: 'rgba(255, 0, 110, 0.08)',
          borderRadius: '14px'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '1.25rem'
          }}>
            <AlertCircle size={26} style={{ color: '#ff006e', flexShrink: 0, marginTop: '0.25rem' }} />
            <div>
              <div style={{
                fontSize: '1.2rem',
                fontWeight: 800,
                color: '#ff006e',
                marginBottom: '0.65rem',
                textTransform: 'uppercase',
                letterSpacing: '0.06em'
              }}>
                Important Notice
              </div>
              <p style={{
                margin: 0,
                lineHeight: 1.7,
                color: '#ffccd5',
                fontSize: '0.95rem'
              }}>
                This system generates SELL signals only for Oracle Corporation (ORCL) stock using 1-day timeframe analysis.
                Requires IBKR TWS API connection and US Equity data subscription. For informational purposes only - not financial advice.
                Always practice proper risk management and never trade with money you cannot afford to lose.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OracleStockTradingDashboard;
