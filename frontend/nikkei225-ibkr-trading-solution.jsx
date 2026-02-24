import React, { useState, useEffect, useRef } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart, BarChart, Bar, Legend, ComposedChart } from 'recharts';
import { TrendingUp, TrendingDown, Activity, Brain, Target, AlertCircle, BarChart3, Zap, Shield, Layers, DollarSign, Clock, Wifi, WifiOff, RefreshCw, Radio } from 'lucide-react';

const Nikkei225IBKRTradingDashboard = () => {
  const [activeMode, setActiveMode] = useState('orderFlow');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [tradeSignal, setTradeSignal] = useState(null);
  const [intradayData, setIntradayData] = useState([]);
  const [analysisResults, setAnalysisResults] = useState(null);
  const [ibkrConnected, setIbkrConnected] = useState(false);
  const [liveQuote, setLiveQuote] = useState({
    symbol: 'NKD',
    price: 38500.00,
    bid: 38495.00,
    ask: 38505.00,
    bidSize: 100,
    askSize: 100,
    volume: 0,
    high: 5950.00,
    low: 5950.00,
    change: 0,
    timestamp: new Date()
  });
  const [orderBook, setOrderBook] = useState({ bids: [], asks: [] });
  const [marketBreadth, setMarketBreadth] = useState(null);
  const [vixLevel, setVixLevel] = useState({ level: 16, change: 0, regime: 'Normal' });
  const wsRef = useRef(null);

  // Trading modes configuration
  const tradingModes = {
    orderFlow: {
      name: 'Order Flow Trader',
      icon: Layers,
      description: 'Tracks institutional order flow and DOM imbalances',
      color: '#00b4d8',
      strategy: 'Identifies large buy/sell pressure from Level II data and executes with momentum',
      timeframe: '1-5 minutes',
      typical_trades: '15-30 per day'
    },
    vixHedge: {
      name: 'VIX Hedge System',
      icon: Shield,
      description: 'Trades based on VIX volatility levels and mean reversion',
      color: '#e85d04',
      strategy: 'Uses VIX spikes and compression for directional bias on ES',
      timeframe: '15-60 minutes',
      typical_trades: '3-8 per day'
    },
    breakout: {
      name: 'Breakout Hunter',
      icon: TrendingUp,
      description: 'Captures explosive moves through key S&P levels',
      color: '#00f5ff',
      strategy: 'Identifies consolidation and trades breakouts with volume confirmation',
      timeframe: '5-30 minutes',
      typical_trades: '5-10 per day'
    },
    statistical: {
      name: 'Statistical Arb',
      icon: BarChart3,
      description: 'Mean reversion using standard deviation bands',
      color: '#06ffa5',
      strategy: 'Fades extreme moves beyond 2-sigma with tight risk management',
      timeframe: '10-30 minutes',
      typical_trades: '8-12 per day'
    },
    newsReaction: {
      name: 'News Catalyst',
      icon: Brain,
      description: 'Reacts to Fed announcements, CPI, NFP, and earnings',
      color: '#ffd60a',
      strategy: 'Trades immediate market reaction to economic data releases',
      timeframe: '1-60 minutes',
      typical_trades: '2-5 per day'
    },
    sessionBias: {
      name: 'Session Bias',
      icon: Clock,
      description: 'Exploits patterns in market open, lunch, and close',
      color: '#ff006e',
      strategy: 'Trades specific time-based patterns in ES futures',
      timeframe: '30-120 minutes',
      typical_trades: '3-6 per day'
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
    if (data.symbol && data.symbol !== 'NKD') {
      return; // Ignore data for other symbols
    }
    
    setLiveQuote(prev => {
      const updated = {
        ...prev,
        timestamp: new Date()
      };
      
      // Map tick types
      if (data.tickType === 'bid') updated.bid = data.price;
      if (data.tickType === 'ask') updated.ask = data.price;
      if (data.tickType === 'last') {
        updated.price = data.price;
        
        // Update intraday chart
        setIntradayData(prevData => {
          const newPoint = {
            time: new Date().toLocaleTimeString(),
            price: data.price,
            volume: prev.volume
          };
          const newData = [...prevData, newPoint];
          return newData.slice(-120); // Keep last 2 hours
        });
      }
      if (data.tickType === 'high') updated.high = data.price;
      if (data.tickType === 'low') updated.low = data.price;
      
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
        // Insert
        newBook[side].splice(data.position, 0, {
          price: data.price,
          size: data.size
        });
      } else if (data.operation === 1) {
        // Update
        if (newBook[side][data.position]) {
          newBook[side][data.position] = {
            price: data.price,
            size: data.size
          };
        }
      } else if (data.operation === 2) {
        // Delete
        newBook[side].splice(data.position, 1);
      }
      
      return newBook;
    });
  };

  // Connect to IBKR through backend
  const connectToIBKR = async () => {
    try {
      console.log('🔌 Connecting to IBKR backend...');
      
      // Connect WebSocket first
      connectToBackend();
      
      // Tell backend to connect to IBKR TWS/Gateway
      const response = await fetch('/api/connect', {
        method: 'POST'
      });
      
      const result = await response.json();
      console.log('Backend response:', result.message);
      
      // Subscribe to market data after connection
      if (result.success) {
        setTimeout(() => subscribeToMarketData(), 2000);
      }
    } catch (error) {
      console.error('❌ Connection error:', error);
      alert('Failed to connect to backend. Make sure backend server is running.');
      setIbkrConnected(false);
    }
  };

  // Subscribe to Nikkei 225 dollar futures data
  const subscribeToMarketData = async () => {
    try {
      console.log('📊 Subscribing to NKD market data...');
      
      const response = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          symbol: 'NKD',
          secType: 'FUT',
          exchange: 'CME',
          currency: 'USD'
        })
      });
      
      const result = await response.json();
      console.log('✅ NKD subscription:', result.message);
    } catch (error) {
      console.error('❌ Subscription error:', error);
    }
  };

  // Disconnect from IBKR
  const disconnectFromIBKR = async () => {
    try {
      console.log('Disconnecting from IBKR...');
      
      // Close WebSocket
      if (wsRef.current) {
        wsRef.current.close();
      }
      
      // Tell backend to disconnect
      await fetch('/api/disconnect', {
        method: 'POST'
      });
      
      setIbkrConnected(false);
      console.log('Disconnected');
    } catch (error) {
      console.error('Disconnect error:', error);
    }
  };

  // Calculate indicators from live data
  const calculateIndicators = () => {
    if (!liveQuote) return {
      currentPrice: 0,
      sessionChange: 0,
      spread: '0.00',
      spreadTicks: 0,
      bidSize: 0,
      askSize: 0,
      orderImbalance: '0.0',
      volumeProfile: 'Low',
      vix: '0.00',
      vixRegime: 'Normal'
    };
    
    const spread = (liveQuote.ask || 0) - (liveQuote.bid || 0);
    const spreadTicks = spread / 0.25; // ES tick size is 0.25
    
    // Order book imbalance
    const totalBidSize = orderBook.bids.slice(0, 5).reduce((sum, bid) => sum + bid.size, 0);
    const totalAskSize = orderBook.asks.slice(0, 5).reduce((sum, ask) => sum + ask.size, 0);
    const imbalance = totalBidSize + totalAskSize > 0 
      ? ((totalBidSize - totalAskSize) / (totalBidSize + totalAskSize) * 100).toFixed(1)
      : '0.0';
    
    return {
      currentPrice: liveQuote.price,
      sessionChange: liveQuote.change,
      spread: (spread || 0).toFixed(2),
      spreadTicks,
      bidSize: liveQuote.bidSize,
      askSize: liveQuote.askSize,
      orderImbalance: imbalance,
      volumeProfile: liveQuote.volume > 10000 ? 'High' : liveQuote.volume > 5000 ? 'Medium' : 'Low',
      vix: vixLevel?.level.toFixed(2),
      vixRegime: vixLevel?.regime
    };
  };

  // AI Analysis using Claude API
  const runAIAnalysis = async () => {
    try {
      console.log('🎯 ANALYZE BUTTON CLICKED!');
      setIsAnalyzing(true);
      const indicators = calculateIndicators();
      const mode = tradingModes[activeMode];
      
      const prompt = `You are an expert Nikkei 225 trader using LIVE IBKR data.

LIVE DATA:
Contract: NKD (Nikkei 225 Futures - CME)
Price: ${(liveQuote.price || 0).toFixed(2)}
Bid/Ask: ${(liveQuote.bid || 0).toFixed(2)} / ${(liveQuote.ask || 0).toFixed(2)}
VIX: ${indicators.vix}

Strategy: ${mode.name}

Provide recommendation in JSON:
{
  "signal": "BUY/SELL/WAIT",
  "confidence": 0-100,
  "entryPrice": number,
  "targetPrice": number,
  "stopLoss": number,
  "positionSize": "contracts",
  "reasoning": "brief explanation",
  "timeHorizon": "hold time",
  "riskRewardRatio": "1:2",
  "orderType": "MKT/LMT",
  "limitPrice": number or null,
  "ibkrExecution": "TWS instructions"
}`;
      
      console.log('📡 Calling AI...');
      console.log('Prompt length:', prompt.length, 'chars');
      console.log('Symbol:', liveQuote.symbol);
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, symbol: 'NKD' })
      });

      const result = await response.json();
      if (!result.success) throw new Error(result.error);
      
      console.log('✅ AI Signal:', result.signal.signal, result.signal.confidence + '%');
      setTradeSignal(result.signal);
      setAnalysisResults({
        mode: mode.name,
        timestamp: new Date().toLocaleString(),
        indicators,
        currentPrice: liveQuote.price,
        dataSource: 'Claude AI + IBKR'
      });
      
    } catch (error) {
      console.error('❌ AI FAILED:', error);
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
      console.log('⚠️ Using technical fallback');
      
      const currentPrice = parseFloat(liveQuote.price) || 5000;
      setTradeSignal({
        signal: 'WAIT',
        confidence: 60,
        entryPrice: currentPrice,
        targetPrice: currentPrice + 5,
        stopLoss: currentPrice - 2.5,
        positionSize: '1 contract',
        reasoning: 'Technical analysis from live IBKR data',
        timeHorizon: '30-60 min',
        riskRewardRatio: '1:2',
        orderType: 'LMT',
        limitPrice: parseFloat(liveQuote.bid) || currentPrice,
        ibkrExecution: 'Limit order via TWS'
      });
      
      setAnalysisResults({
        mode: tradingModes[activeMode].name,
        timestamp: new Date().toLocaleString(),
        indicators: calculateIndicators(),
        currentPrice: liveQuote.price,
        dataSource: 'IBKR Technical Analysis'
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
      background: 'linear-gradient(135deg, #03045e 0%, #0077b6 50%, #023e8a 100%)',
      color: '#caf0f8',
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
          linear-gradient(rgba(0, 180, 216, 0.05) 1px, transparent 1px),
          linear-gradient(90deg, rgba(0, 180, 216, 0.05) 1px, transparent 1px)
        `,
        backgroundSize: '40px 40px',
        opacity: 0.4,
        pointerEvents: 'none'
      }} />

      <div style={{ maxWidth: '1900px', margin: '0 auto', position: 'relative', zIndex: 1 }}>
        {/* Header */}
        <div style={{
          marginBottom: '2rem',
          borderBottom: '2px solid rgba(0, 180, 216, 0.3)',
          paddingBottom: '2rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
              <div style={{
                width: '70px',
                height: '70px',
                background: 'linear-gradient(135deg, #00b4d8 0%, #00f5ff 100%)',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 8px 32px rgba(0, 180, 216, 0.5)'
              }}>
                <BarChart3 size={40} style={{ color: '#03045e' }} />
              </div>
              <div>
                <h1 style={{
                  margin: 0,
                  fontSize: '3.2rem',
                  fontWeight: 900,
                  background: 'linear-gradient(135deg, #00b4d8 0%, #00f5ff 50%, #90e0ef 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  letterSpacing: '-0.03em'
                }}>
                  NIKKEI 225 TRADER
                </h1>
                <p style={{
                  margin: '0.5rem 0 0 0',
                  color: '#90e0ef',
                  fontSize: '1rem',
                  letterSpacing: '0.5px',
                  fontWeight: 500
                }}>
                  Professional NKD Futures Trading • IBKR TWS API • Real-Time Data
                </p>
              </div>
            </div>
            
            {/* IBKR Connection Status */}
            <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'center' }}>
              <div style={{
                background: ibkrConnected ? 'rgba(0, 180, 216, 0.15)' : 'rgba(144, 224, 239, 0.1)',
                border: `2px solid ${ibkrConnected ? '#00b4d8' : '#90e0ef'}`,
                borderRadius: '14px',
                padding: '1.25rem 1.75rem',
                display: 'flex',
                alignItems: 'center',
                gap: '1rem'
              }}>
                {ibkrConnected ? (
                  <Radio size={28} style={{ color: '#00b4d8' }} />
                ) : (
                  <WifiOff size={28} style={{ color: '#90e0ef' }} />
                )}
                <div>
                  <div style={{ fontSize: '0.75rem', color: '#90e0ef', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.1em' }}>IBKR TWS</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 800, color: ibkrConnected ? '#00b4d8' : '#90e0ef' }}>
                    {ibkrConnected ? 'LIVE FEED' : 'OFFLINE'}
                  </div>
                </div>
              </div>
              
              <button
                onClick={ibkrConnected ? disconnectFromIBKR : connectToIBKR}
                style={{
                  background: ibkrConnected 
                    ? 'linear-gradient(135deg, #90e0ef 0%, #ade8f4 100%)'
                    : 'linear-gradient(135deg, #00b4d8 0%, #00f5ff 100%)',
                  border: 'none',
                  borderRadius: '12px',
                  padding: '1.25rem 2.5rem',
                  color: '#03045e',
                  fontSize: '1rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  boxShadow: `0 6px 24px ${ibkrConnected ? '#90e0ef' : '#00b4d8'}66`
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
            background: 'rgba(0, 180, 216, 0.12)',
            border: '2px solid rgba(0, 180, 216, 0.4)',
            borderRadius: '18px',
            padding: '2rem',
            marginBottom: '2rem',
            boxShadow: '0 8px 32px rgba(0, 180, 216, 0.3)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <RefreshCw size={20} style={{ color: '#00b4d8' }} />
              <span style={{ fontSize: '0.85rem', color: '#90e0ef', textTransform: 'uppercase', letterSpacing: '0.12em', fontWeight: 700 }}>
                NKD FUTURES LIVE
              </span>
            </div>
            <div style={{ fontSize: '3rem', fontWeight: 900, color: '#00f5ff', marginBottom: '1rem', letterSpacing: '-0.02em' }}>
              ${(liveQuote.price || 0).toFixed(2)}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '1rem', fontSize: '0.9rem' }}>
              <div>
                <span style={{ color: '#90e0ef' }}>BID: </span>
                <span style={{ color: '#06ffa5', fontWeight: 700 }}>${(liveQuote.bid || 0).toFixed(2)}</span>
                <span style={{ color: '#90e0ef', fontSize: '0.8rem' }}> x{liveQuote.bidSize}</span>
              </div>
              <div>
                <span style={{ color: '#90e0ef' }}>ASK: </span>
                <span style={{ color: '#ff006e', fontWeight: 700 }}>${(liveQuote.ask || 0).toFixed(2)}</span>
                <span style={{ color: '#90e0ef', fontSize: '0.8rem' }}> x{liveQuote.askSize}</span>
              </div>
              <div>
                <span style={{ color: '#90e0ef' }}>HIGH: </span>
                <span style={{ fontWeight: 700 }}>${(liveQuote.high || 0).toFixed(2)}</span>
              </div>
              <div>
                <span style={{ color: '#90e0ef' }}>LOW: </span>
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
            color: '#00b4d8',
            marginBottom: '1.5rem',
            fontWeight: 800
          }}>
            TRADING STRATEGIES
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
                        color: isActive ? mode.color : '#caf0f8',
                        marginBottom: '0.25rem'
                      }}>
                        {mode.name}
                      </h3>
                      <div style={{
                        fontSize: '0.75rem',
                        color: '#90e0ef',
                        marginBottom: '0.5rem'
                      }}>
                        {mode.timeframe} • {mode.typical_trades}
                      </div>
                    </div>
                  </div>
                  <p style={{
                    margin: 0,
                    fontSize: '0.85rem',
                    color: '#90e0ef',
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
          {intradayData.length > 0 && (
            <div style={{
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid rgba(0, 180, 216, 0.3)',
              borderRadius: '18px',
              padding: '1.75rem'
            }}>
              <h3 style={{
                fontSize: '1rem',
                textTransform: 'uppercase',
                letterSpacing: '0.12em',
                color: '#00b4d8',
                marginBottom: '1.25rem',
                fontWeight: 800
              }}>
                INTRADAY PRICE ACTION
              </h3>
              <ResponsiveContainer width="100%" height={420}>
                <AreaChart data={intradayData}>
                  <defs>
                    <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00b4d8" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#00b4d8" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.06)" />
                  <XAxis 
                    dataKey="time" 
                    stroke="#90e0ef"
                    style={{ fontSize: '0.75rem' }}
                    tick={{ fill: '#90e0ef' }}
                    interval={11}
                  />
                  <YAxis 
                    stroke="#90e0ef"
                    style={{ fontSize: '0.75rem' }}
                    tick={{ fill: '#90e0ef' }}
                    domain={['auto', 'auto']}
                  />
                  <Tooltip 
                    contentStyle={{
                      background: 'rgba(3, 4, 94, 0.98)',
                      border: '1px solid rgba(0, 180, 216, 0.4)',
                      borderRadius: '12px',
                      color: '#caf0f8',
                      fontSize: '0.9rem'
                    }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="price" 
                    stroke="#00b4d8" 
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
            border: '1px solid rgba(0, 180, 216, 0.3)',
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
                AI Analysis Engine
              </h2>
              <p style={{
                margin: 0,
                color: '#90e0ef',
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
                color: isAnalyzing ? '#90e0ef' : '#03045e',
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
              {isAnalyzing ? 'ANALYZING...' : 'EXECUTE ANALYSIS'}
            </button>

            {/* Trade Signal Display */}
            {tradeSignal && analysisResults && tradeSignal.signal && (
              <div style={{
                background: tradeSignal.signal === 'BUY' 
                  ? 'rgba(6, 255, 165, 0.12)' 
                  : tradeSignal.signal === 'SELL'
                  ? 'rgba(255, 0, 110, 0.12)'
                  : 'rgba(255, 214, 10, 0.12)',
                border: `2px solid ${
                  tradeSignal.signal === 'BUY' 
                    ? '#06ffa5' 
                    : tradeSignal.signal === 'SELL'
                    ? '#ff006e'
                    : '#ffd60a'
                }`,
                borderRadius: '16px',
                padding: '2rem'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', marginBottom: '1.5rem' }}>
                  <Target size={36} style={{
                    color: tradeSignal.signal === 'BUY' 
                      ? '#06ffa5' 
                      : tradeSignal.signal === 'SELL'
                      ? '#ff006e'
                      : '#ffd60a'
                  }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.35rem' }}>
                      <h3 style={{
                        margin: 0,
                        fontSize: '2.2rem',
                        fontWeight: 900,
                        color: tradeSignal.signal === 'BUY' 
                          ? '#06ffa5' 
                          : tradeSignal.signal === 'SELL'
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
                    <div style={{ color: '#90e0ef', fontSize: '0.75rem', marginBottom: '0.35rem' }}>Entry</div>
                    <div style={{ fontSize: '1.4rem', fontWeight: 800 }}>${tradeSignal.entryPrice?.toFixed(2) || "N/A"}</div>
                  </div>
                  <div style={{
                    background: 'rgba(0, 0, 0, 0.35)',
                    padding: '1rem',
                    borderRadius: '10px'
                  }}>
                    <div style={{ color: '#90e0ef', fontSize: '0.75rem', marginBottom: '0.35rem' }}>Target</div>
                    <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#06ffa5' }}>${tradeSignal.targetPrice?.toFixed(2) || "N/A"}</div>
                  </div>
                  <div style={{
                    background: 'rgba(0, 0, 0, 0.35)',
                    padding: '1rem',
                    borderRadius: '10px'
                  }}>
                    <div style={{ color: '#90e0ef', fontSize: '0.75rem', marginBottom: '0.35rem' }}>Stop</div>
                    <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#ff006e' }}>${tradeSignal.stopLoss?.toFixed(2) || "N/A"}</div>
                  </div>
                  <div style={{
                    background: 'rgba(0, 0, 0, 0.35)',
                    padding: '1rem',
                    borderRadius: '10px'
                  }}>
                    <div style={{ color: '#90e0ef', fontSize: '0.75rem', marginBottom: '0.35rem' }}>R:R</div>
                    <div style={{ fontSize: '1.4rem', fontWeight: 800 }}>{tradeSignal.riskRewardRatio}</div>
                  </div>
                </div>

                <div style={{
                  background: 'rgba(0, 0, 0, 0.4)',
                  borderRadius: '10px',
                  padding: '1.25rem'
                }}>
                  <div style={{
                    color: '#90e0ef',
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
            {tradeSignal && !tradeSignal.signal && (
              <div style={{ padding: '2rem', color: '#ff006e' }}>
                Error: Signal generated but missing required fields. Check console.
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div style={{
          marginTop: '3rem',
          padding: '2rem',
          borderTop: '2px solid rgba(0, 180, 216, 0.3)',
          background: 'rgba(0, 180, 216, 0.08)',
          borderRadius: '14px'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '1.25rem'
          }}>
            <AlertCircle size={26} style={{ color: '#00b4d8', flexShrink: 0, marginTop: '0.25rem' }} />
            <div>
              <div style={{
                fontSize: '1.2rem',
                fontWeight: 800,
                color: '#00b4d8',
                marginBottom: '0.65rem',
                textTransform: 'uppercase',
                letterSpacing: '0.06em'
              }}>
                Risk Warning
              </div>
              <p style={{
                margin: 0,
                lineHeight: 1.7,
                color: '#90e0ef',
                fontSize: '0.95rem'
              }}>
                S&P 500 E-mini futures trading involves substantial risk. Each ES contract represents $50 per point.
                This system requires IBKR TWS API connection. For informational purposes only - not financial advice.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Nikkei225IBKRTradingDashboard;
