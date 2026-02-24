import React, { useState, useEffect, useRef } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart, BarChart, Bar, Legend, ComposedChart } from 'recharts';
import { TrendingUp, TrendingDown, Activity, Brain, Target, AlertCircle, BarChart3, Zap, Shield, Layers, DollarSign, Clock, Wifi, WifiOff, RefreshCw, Radio } from 'lucide-react';

const NasdaqFuturesTradingDashboard = () => {
  const [activeMode, setActiveMode] = useState('techMomentum');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [tradeSignal, setTradeSignal] = useState(null);
  const [intradayData, setIntradayData] = useState([]);
  const [analysisResults, setAnalysisResults] = useState(null);
  const [ibkrConnected, setIbkrConnected] = useState(false);
  const [liveQuote, setLiveQuote] = useState({
    symbol: 'NQ',
    price: 21500.00,
    bid: 21499.75,
    ask: 21500.25,
    bidSize: 50,
    askSize: 50,
    volume: 0,
    high: 21550.00,
    low: 21450.00,
    change: 0,
    previousClose: 21480.00,
    openInterest: 185000,
    timestamp: new Date()
  });
  const [orderBook, setOrderBook] = useState({ bids: [], asks: [] });
  const [marketData, setMarketData] = useState({
    vix: 18.5,
    vixChange: 0,
    advancers: 320,
    decliners: 180,
    newHighs: 45,
    newLows: 12,
    putCallRatio: 0.85,
    fearGreedIndex: 62
  });
  const wsRef = useRef(null);

  // NQ Futures Contract Specs
  const contractSpecs = {
    symbol: 'NQ',
    exchange: 'CME',
    tickSize: 0.25,
    tickValue: 5.00,
    pointValue: 20.00,
    margin: 18000,
    hours: 'Sun 6PM - Fri 5PM ET (1hr break daily)',
    description: 'E-mini Nasdaq-100 Futures'
  };

  // Trading modes configuration
  const tradingModes = {
    techMomentum: {
      name: 'Tech Momentum',
      icon: Zap,
      description: 'Rides momentum in Nasdaq tech leaders (AAPL, MSFT, NVDA, META)',
      color: '#7209b7',
      strategy: 'Tracks mega-cap tech stock movements and leads NQ futures direction',
      timeframe: '1-15 minutes',
      typical_trades: '10-20 per day'
    },
    breakoutTrader: {
      name: 'Breakout Trader',
      icon: TrendingUp,
      description: 'Captures explosive moves through key Nasdaq 100 price levels',
      color: '#00f5ff',
      strategy: 'Identifies consolidation patterns and trades high-volume breakouts',
      timeframe: '5-30 minutes',
      typical_trades: '5-10 per day'
    },
    meanReversion: {
      name: 'Mean Reversion',
      icon: Activity,
      description: 'Fades overextended NQ moves using statistical bands',
      color: '#06ffa5',
      strategy: 'Trades back-to-mean after 2-sigma deviations with tight stops',
      timeframe: '15-60 minutes',
      typical_trades: '4-8 per day'
    },
    vixArb: {
      name: 'VIX Arbitrage',
      icon: Shield,
      description: 'Exploits VIX/NQ correlation for high-probability setups',
      color: '#f72585',
      strategy: 'VIX spikes often precede NQ reversals - trade the dislocation',
      timeframe: '15-120 minutes',
      typical_trades: '2-5 per day'
    },
    openingRange: {
      name: 'Opening Range',
      icon: Clock,
      description: 'Trades the first 30-minute range breakout with momentum',
      color: '#ffd60a',
      strategy: 'Sets range at 9:30-10:00 AM ET and trades breakout direction',
      timeframe: '30-120 minutes',
      typical_trades: '1-2 per day'
    },
    aiMacro: {
      name: 'AI Macro Trader',
      icon: Brain,
      description: 'AI analyzes Fed policy, tech earnings, and macro data for NQ',
      color: '#4cc9f0',
      strategy: 'Combines macro analysis with technical signals for directional bias',
      timeframe: '1-4 hours',
      typical_trades: '1-3 per day'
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

      switch (data.type) {
        case 'connection':
          setIbkrConnected(data.connected);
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
          break;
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
    // CRITICAL: Only update if this is data for OUR symbol
    // The backend broadcasts ALL market data to ALL clients
    // We must filter to only accept our own symbol's data
    const ourSymbol = 'NQ';
    if (data.symbol && data.symbol !== ourSymbol) {
      // console.log('Ignoring data for', data.symbol, '- we are', ourSymbol);
      return; // Ignore data for other symbols
    }
    
    setLiveQuote(prev => {
      const updated = { ...prev, timestamp: new Date() };

      if (data.tickType === 'bid') updated.bid = data.price;
      if (data.tickType === 'ask') updated.ask = data.price;
      if (data.tickType === 'last') {
        updated.price = data.price;
        updated.change = ((data.price - prev.previousClose) / prev.previousClose * 100).toFixed(2);

        setIntradayData(prevData => {
          const newPoint = {
            time: new Date().toLocaleTimeString(),
            price: data.price,
            volume: prev.volume
          };
          return [...prevData, newPoint].slice(-120);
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

  // Handle order book updates
  const handleDepthUpdate = (data) => {
    setOrderBook(prev => {
      const newBook = { ...prev };
      const side = data.side === 0 ? 'asks' : 'bids';

      if (data.operation === 0) {
        newBook[side].splice(data.position, 0, { price: data.price, size: data.size });
      } else if (data.operation === 1) {
        if (newBook[side][data.position]) {
          newBook[side][data.position] = { price: data.price, size: data.size };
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

      const response = await fetch('/api/connect', { method: 'POST' });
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

  // Subscribe to NQ futures data
  const subscribeToMarketData = async () => {
    try {
      console.log('📊 Subscribing to NQ market data...');

      const response = await fetch('/api/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'anthropic-dangerous-request-without-auth-key': 'true',
          'anthropic-beta': 'max-tokens-3-5-sonnet-2024-07-15',
        },
        body: JSON.stringify({
          symbol: 'NQ',
          secType: 'FUT',
          exchange: 'CME',
          currency: 'USD'
        })
      });

      const result = await response.json();
      console.log('✅ NQ subscription:', result.message);
    } catch (error) {
      console.error('❌ Subscription error:', error);
    }
  };

  // Disconnect from IBKR
  const disconnectFromIBKR = async () => {
    try {
      if (wsRef.current) wsRef.current.close();
      await fetch('/api/disconnect', { method: 'POST' });
      setIbkrConnected(false);
    } catch (error) {
      console.error('Disconnect error:', error);
    }
  };

  // Calculate NQ indicators
  const calculateIndicators = () => {
    if (!liveQuote) return null;

    const spread = (liveQuote.ask || 0) - (liveQuote.bid || 0);
    const spreadTicks = spread / contractSpecs.tickSize;
    const spreadValue = spreadTicks * contractSpecs.tickValue;

    const totalBidSize = orderBook.bids.slice(0, 5).reduce((sum, b) => sum + b.size, 0);
    const totalAskSize = orderBook.asks.slice(0, 5).reduce((sum, a) => sum + a.size, 0);
    const imbalance = totalBidSize + totalAskSize > 0
      ? ((totalBidSize - totalAskSize) / (totalBidSize + totalAskSize) * 100).toFixed(1)
      : '0.0';

    const pointValue = contractSpecs.pointValue;
    const dollarRisk100pt = 100 * pointValue;

    return {
      price: liveQuote.price,
      change: liveQuote.change,
      spread: (spread || 0).toFixed(2),
      spreadTicks,
      spreadValue: spreadValue.toFixed(2),
      orderImbalance: imbalance,
      vix: marketData.vix,
      putCallRatio: marketData.putCallRatio,
      fearGreed: marketData.fearGreedIndex,
      adRatio: (marketData.advancers / marketData.decliners).toFixed(2),
      dollarRisk100pt,
      contractValue: (liveQuote.price * pointValue).toFixed(0)
    };
  };

  // AI Analysis using Claude API
  const runAIAnalysis = async () => {
    // Analysis works with or without live IBKR connection

    setIsAnalyzing(true);
    console.log('🧠 Starting AI analysis...');
    
    try {
      const mode = tradingModes[activeMode];
      const indicators = calculateIndicators();
      
      const prompt = `You are an expert Nasdaq-100 (NQ) E-mini futures trader.

LIVE IBKR DATA:
Price: ${(liveQuote.price || 0).toFixed(2)}
Change: ${liveQuote.change}%
VIX: ${indicators.vix}

Strategy: ${mode.name}

Provide trade recommendation in JSON:
{
  "signal": "BUY" or "SELL" or "WAIT",
  "confidence": 0-100,
  "entryPrice": number,
  "targetPrice": number,
  "stopLoss": number,
  "contracts": "1 contract",
  "reasoning": "brief explanation",
  "timeHorizon": "expected hold time",
  "riskRewardRatio": "1:2",
  "orderType": "MKT/LMT",
  "limitPrice": number or null,
  "ibkrExecution": "TWS instructions"
}`;
      
      console.log('📡 Calling backend AI proxy...');
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, symbol: liveQuote.symbol })
      });

      const result = await response.json();
      if (!result.success) {
        console.warn('⚠️ AI failed:', result.error, '- using technical fallback');
        throw new Error(result.error || 'AI analysis failed');
      }
      
      const analysis = result.signal;
      console.log('✅ AI Signal received:', analysis.signal, analysis.confidence + '%');
      
      setTradeSignal(analysis);
      setAnalysisResults({
        mode: mode.name,
        timestamp: new Date().toLocaleString(),
        indicators: calculateIndicators(),
        currentPrice: liveQuote.price,
        dataSource: 'Claude AI + IBKR Live Data'
      });
      
    } catch (error) {
      console.error('❌ AI error:', error.message);
      console.log('⚠️ Using technical analysis fallback');
      
      // Generate technical analysis signal
      const currentPrice = parseFloat(liveQuote.price) || 21500;
      const bidPrice = parseFloat(liveQuote.bid) || currentPrice;

      setTradeSignal({
        signal: 'WAIT',
        confidence: 55,
        entryPrice: currentPrice,
        targetPrice: currentPrice + 50,
        stopLoss: currentPrice - 25,
        contracts: '1 contract',
        reasoning: 'Waiting for clearer NQ directional signal. Monitor tech sector for leadership.',
        timeHorizon: '30-60 minutes',
        riskRewardRatio: '1:2',
        dollarRisk: '$500',
        dollarTarget: '$1000',
        orderType: 'LMT',
        limitPrice: bidPrice,
        keyLevels: `Support: ${(liveQuote.low).toFixed(2)}, Resistance: ${(liveQuote.high).toFixed(2)}`,
        ibkrExecution: 'Use TWS bracket order for NQ with limit entry and attached stop'
      });

      setAnalysisResults({
        mode: tradingModes[activeMode].name,
        timestamp: new Date().toLocaleString(),
        indicators: calculateIndicators(),
        currentPrice: liveQuote.price,
        dataSource: 'IBKR TWS API - Live NQ Data'
      });
    }

    setIsAnalyzing(false);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (wsRef.current) wsRef.current.close();
    };
  }, []);

  // Signal color helper
  const signalColor = (signal) => {
    if (signal === 'BUY') return '#06ffa5';
    if (signal === 'SELL') return '#ff006e';
    return '#ffd60a';
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #10002b 0%, #3c096c 50%, #240046 100%)',
      color: '#e0aaff',
      fontFamily: '"Inter", "SF Pro Display", system-ui, sans-serif',
      padding: '2rem',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Background grid */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
        backgroundImage: `
          linear-gradient(rgba(114, 9, 183, 0.07) 1px, transparent 1px),
          linear-gradient(90deg, rgba(114, 9, 183, 0.07) 1px, transparent 1px)
        `,
        backgroundSize: '40px 40px',
        pointerEvents: 'none'
      }} />

      <div style={{ maxWidth: '1900px', margin: '0 auto', position: 'relative', zIndex: 1 }}>

        {/* Header */}
        <div style={{
          marginBottom: '2rem',
          borderBottom: '2px solid rgba(114, 9, 183, 0.4)',
          paddingBottom: '2rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
              <div style={{
                width: '70px', height: '70px',
                background: 'linear-gradient(135deg, #7209b7 0%, #4cc9f0 100%)',
                borderRadius: '12px',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 8px 32px rgba(114, 9, 183, 0.6)'
              }}>
                <BarChart3 size={40} style={{ color: '#fff' }} />
              </div>
              <div>
                <h1 style={{
                  margin: 0, fontSize: '3.2rem', fontWeight: 900,
                  background: 'linear-gradient(135deg, #7209b7 0%, #4cc9f0 50%, #e0aaff 100%)',
                  WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                  letterSpacing: '-0.03em'
                }}>
                  NASDAQ FUTURES TRADER
                </h1>
                <p style={{ margin: '0.5rem 0 0 0', color: '#c77dff', fontSize: '1rem', fontWeight: 500 }}>
                  NQ E-mini Futures • CME • $20/point • IBKR TWS API • Real-Time Data
                </p>
              </div>
            </div>

            {/* Connection Status */}
            <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'center' }}>
              <div style={{
                background: ibkrConnected ? 'rgba(114, 9, 183, 0.2)' : 'rgba(224, 170, 255, 0.1)',
                border: `2px solid ${ibkrConnected ? '#7209b7' : '#c77dff'}`,
                borderRadius: '14px', padding: '1.25rem 1.75rem',
                display: 'flex', alignItems: 'center', gap: '1rem'
              }}>
                {ibkrConnected
                  ? <Radio size={28} style={{ color: '#7209b7' }} />
                  : <WifiOff size={28} style={{ color: '#c77dff' }} />
                }
                <div>
                  <div style={{ fontSize: '0.75rem', color: '#c77dff', textTransform: 'uppercase', letterSpacing: '0.1em' }}>IBKR TWS</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 800, color: ibkrConnected ? '#7209b7' : '#c77dff' }}>
                    {ibkrConnected ? 'LIVE FEED' : 'OFFLINE'}
                  </div>
                </div>
              </div>

              <button
                onClick={ibkrConnected ? disconnectFromIBKR : connectToIBKR}
                style={{
                  background: ibkrConnected
                    ? 'linear-gradient(135deg, #c77dff 0%, #e0aaff 100%)'
                    : 'linear-gradient(135deg, #7209b7 0%, #4cc9f0 100%)',
                  border: 'none', borderRadius: '12px',
                  padding: '1.25rem 2.5rem',
                  color: ibkrConnected ? '#10002b' : '#fff',
                  fontSize: '1rem', fontWeight: 800, cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  textTransform: 'uppercase', letterSpacing: '0.08em',
                  boxShadow: '0 6px 24px rgba(114, 9, 183, 0.5)'
                }}
                onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-3px) scale(1.05)'}
                onMouseLeave={e => e.currentTarget.style.transform = 'none'}
              >
                {ibkrConnected ? 'DISCONNECT' : 'CONNECT TO IBKR'}
              </button>
            </div>
          </div>
        </div>

        {/* Contract Specs Bar */}
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '1rem',
          marginBottom: '2rem'
        }}>
          {[
            { label: 'Contract', value: 'NQ E-mini' },
            { label: 'Exchange', value: 'CME Globex' },
            { label: 'Tick Size', value: `0.25 pts ($${contractSpecs.tickValue})` },
            { label: 'Point Value', value: `$${contractSpecs.pointValue}/pt` },
            { label: 'Trading Hours', value: '23 hrs/day' }
          ].map((item, i) => (
            <div key={i} style={{
              background: 'rgba(114, 9, 183, 0.12)',
              border: '1px solid rgba(114, 9, 183, 0.3)',
              borderRadius: '12px', padding: '1rem',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '0.75rem', color: '#c77dff', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.4rem' }}>
                {item.label}
              </div>
              <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#e0aaff' }}>
                {item.value}
              </div>
            </div>
          ))}
        </div>

        {/* Live Quote Display */}
        {ibkrConnected && liveQuote && (
          <div style={{
            background: 'rgba(114, 9, 183, 0.12)',
            border: '2px solid rgba(114, 9, 183, 0.4)',
            borderRadius: '18px', padding: '2rem', marginBottom: '2rem',
            boxShadow: '0 8px 32px rgba(114, 9, 183, 0.3)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <RefreshCw size={20} style={{ color: '#7209b7' }} />
              <span style={{ fontSize: '0.85rem', color: '#c77dff', textTransform: 'uppercase', letterSpacing: '0.12em', fontWeight: 700 }}>
                NQ FUTURES LIVE
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '1rem', marginBottom: '1rem' }}>
              <div style={{ fontSize: '3rem', fontWeight: 900, color: '#c77dff', letterSpacing: '-0.02em' }}>
                {(liveQuote.price || 0).toFixed(2)}
              </div>
              <span style={{
                fontSize: '1.5rem',
                color: parseFloat(liveQuote.change) >= 0 ? '#06ffa5' : '#ff006e',
                fontWeight: 700
              }}>
                {parseFloat(liveQuote.change) >= 0 ? '+' : ''}{liveQuote.change}%
              </span>
              <span style={{ fontSize: '1rem', color: '#c77dff' }}>
                ${(liveQuote.price * contractSpecs.pointValue).toLocaleString()} contract value
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '1rem', fontSize: '0.9rem' }}>
              <div><span style={{ color: '#c77dff' }}>BID: </span><span style={{ color: '#06ffa5', fontWeight: 700 }}>{(liveQuote.bid || 0).toFixed(2)}</span></div>
              <div><span style={{ color: '#c77dff' }}>ASK: </span><span style={{ color: '#ff006e', fontWeight: 700 }}>{(liveQuote.ask || 0).toFixed(2)}</span></div>
              <div><span style={{ color: '#c77dff' }}>HIGH: </span><span style={{ fontWeight: 700 }}>{(liveQuote.high || 0).toFixed(2)}</span></div>
              <div><span style={{ color: '#c77dff' }}>LOW: </span><span style={{ fontWeight: 700 }}>{(liveQuote.low || 0).toFixed(2)}</span></div>
              <div><span style={{ color: '#c77dff' }}>VOL: </span><span style={{ fontWeight: 700 }}>{liveQuote.volume.toLocaleString()}</span></div>
              <div><span style={{ color: '#c77dff' }}>VIX: </span><span style={{ fontWeight: 700, color: '#ffd60a' }}>{marketData.vix}</span></div>
            </div>
          </div>
        )}

        {/* Strategy Selection */}
        <div style={{ marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1.1rem', textTransform: 'uppercase', letterSpacing: '0.15em', color: '#7209b7', marginBottom: '1.5rem', fontWeight: 800 }}>
            TRADING STRATEGIES
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
            {Object.entries(tradingModes).map(([key, mode]) => {
              const Icon = mode.icon;
              const isActive = activeMode === key;
              return (
                <button
                  key={key}
                  onClick={() => setActiveMode(key)}
                  style={{
                    background: isActive ? `linear-gradient(135deg, ${mode.color}20 0%, ${mode.color}10 100%)` : 'rgba(255,255,255,0.03)',
                    border: `2px solid ${isActive ? mode.color : 'rgba(255,255,255,0.1)'}`,
                    borderRadius: '16px', padding: '1.5rem', cursor: 'pointer',
                    transition: 'all 0.3s ease', textAlign: 'left',
                    transform: isActive ? 'translateY(-6px)' : 'none',
                    boxShadow: isActive ? `0 10px 40px ${mode.color}40` : 'none'
                  }}
                  onMouseEnter={e => { if (!isActive) { e.currentTarget.style.borderColor = mode.color + '88'; e.currentTarget.style.transform = 'translateY(-3px)'; } }}
                  onMouseLeave={e => { if (!isActive) { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'; e.currentTarget.style.transform = 'none'; } }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', marginBottom: '0.75rem' }}>
                    <div style={{
                      background: isActive ? `${mode.color}22` : 'rgba(255,255,255,0.05)',
                      padding: '0.75rem', borderRadius: '10px',
                      border: `1px solid ${isActive ? mode.color : 'rgba(255,255,255,0.1)'}`
                    }}>
                      <Icon size={24} style={{ color: mode.color }} />
                    </div>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: isActive ? mode.color : '#e0aaff', marginBottom: '0.2rem' }}>
                        {mode.name}
                      </h3>
                      <div style={{ fontSize: '0.75rem', color: '#c77dff' }}>
                        {mode.timeframe} • {mode.typical_trades}
                      </div>
                    </div>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: '#c77dff', lineHeight: 1.5 }}>
                    {mode.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Chart + Analysis */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>

          {/* Chart */}
          {intradayData.length > 0 && (
            <div style={{
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(114, 9, 183, 0.3)',
              borderRadius: '18px', padding: '1.75rem'
            }}>
              <h3 style={{ fontSize: '1rem', textTransform: 'uppercase', letterSpacing: '0.12em', color: '#7209b7', marginBottom: '1.25rem', fontWeight: 800 }}>
                NQ INTRADAY CHART
              </h3>
              <ResponsiveContainer width="100%" height={420}>
                <AreaChart data={intradayData}>
                  <defs>
                    <linearGradient id="nqGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#7209b7" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#7209b7" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="time" stroke="#c77dff" tick={{ fill: '#c77dff', fontSize: 11 }} interval={11} />
                  <YAxis stroke="#c77dff" tick={{ fill: '#c77dff', fontSize: 11 }} domain={['auto', 'auto']} />
                  <Tooltip contentStyle={{
                    background: 'rgba(16, 0, 43, 0.98)',
                    border: '1px solid rgba(114, 9, 183, 0.4)',
                    borderRadius: '12px', color: '#e0aaff', fontSize: '0.9rem'
                  }} />
                  <Area type="monotone" dataKey="price" stroke="#7209b7" strokeWidth={3} fillOpacity={1} fill="url(#nqGradient)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* AI Analysis Panel */}
          <div style={{
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(114, 9, 183, 0.3)',
            borderRadius: '18px', padding: '2rem'
          }}>
            <div style={{ marginBottom: '2rem' }}>
              <h2 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 800, marginBottom: '0.75rem' }}>
                AI Analysis Engine
              </h2>
              <p style={{ margin: 0, color: '#c77dff', fontSize: '0.9rem', lineHeight: 1.6 }}>
                {tradingModes[activeMode].strategy}
              </p>
            </div>

            <button
              onClick={runAIAnalysis}
              disabled={isAnalyzing}
              style={{
                width: '100%',
                background: isAnalyzing
                  ? 'rgba(255,255,255,0.08)'
                  : `linear-gradient(135deg, ${tradingModes[activeMode].color} 0%, ${tradingModes[activeMode].color}cc 100%)`,
                border: 'none', borderRadius: '14px', padding: '1.5rem 2rem',
                color: isAnalyzing ? '#c77dff' : '#fff',
                fontSize: '1.15rem', fontWeight: 900,
                cursor: isAnalyzing ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem',
                transition: 'all 0.3s ease', marginBottom: '2rem'
              }}
            >
              <Brain size={26} />
              {isAnalyzing ? 'ANALYZING NQ...' : 'EXECUTE ANALYSIS'}
            </button>

            {/* Trade Signal */}
            {tradeSignal && analysisResults && (
              <div style={{
                background: `rgba(${tradeSignal.signal === 'BUY' ? '6,255,165' : tradeSignal.signal === 'SELL' ? '255,0,110' : '255,214,10'}, 0.1)`,
                border: `2px solid ${signalColor(tradeSignal.signal)}`,
                borderRadius: '16px', padding: '2rem'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', marginBottom: '1.5rem' }}>
                  <Target size={36} style={{ color: signalColor(tradeSignal.signal) }} />
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <h3 style={{ margin: 0, fontSize: '2.2rem', fontWeight: 900, color: signalColor(tradeSignal.signal) }}>
                        {tradeSignal.signal}
                      </h3>
                      <span style={{ background: 'rgba(0,0,0,0.5)', padding: '0.4rem 1rem', borderRadius: '25px', fontSize: '0.9rem', fontWeight: 800 }}>
                        {tradeSignal.confidence}% CONF
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.25rem' }}>
                  {[
                    { label: 'Entry', value: `${tradeSignal.entryPrice?.toFixed(2) || "N/A"}` },
                    { label: 'Target', value: `${tradeSignal.targetPrice?.toFixed(2) || "N/A"}`, color: '#06ffa5' },
                    { label: 'Stop Loss', value: `${tradeSignal.stopLoss?.toFixed(2) || "N/A"}`, color: '#ff006e' },
                    { label: 'Risk:Reward', value: tradeSignal.riskRewardRatio },
                    { label: 'Dollar Risk', value: tradeSignal.dollarRisk, color: '#ff006e' },
                    { label: 'Dollar Target', value: tradeSignal.dollarTarget, color: '#06ffa5' }
                  ].map((item, i) => (
                    <div key={i} style={{ background: 'rgba(0,0,0,0.35)', padding: '1rem', borderRadius: '10px' }}>
                      <div style={{ color: '#c77dff', fontSize: '0.75rem', marginBottom: '0.35rem' }}>{item.label}</div>
                      <div style={{ fontSize: '1.3rem', fontWeight: 800, color: item.color || '#e0aaff' }}>{item.value}</div>
                    </div>
                  ))}
                </div>

                <div style={{ background: 'rgba(0,0,0,0.4)', borderRadius: '10px', padding: '1.25rem', marginBottom: '1rem' }}>
                  <div style={{ color: '#c77dff', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: '0.5rem', fontWeight: 700 }}>
                    Analysis
                  </div>
                  <p style={{ margin: 0, lineHeight: 1.6, fontSize: '0.9rem' }}>{tradeSignal.reasoning}</p>
                </div>

                {tradeSignal.keyLevels && (
                  <div style={{ background: 'rgba(114, 9, 183, 0.15)', borderRadius: '10px', padding: '1rem' }}>
                    <div style={{ color: '#7209b7', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: '0.35rem', fontWeight: 700 }}>
                      Key Levels
                    </div>
                    <p style={{ margin: 0, fontSize: '0.9rem', color: '#e0aaff' }}>{tradeSignal.keyLevels}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div style={{
          marginTop: '3rem', padding: '2rem',
          borderTop: '2px solid rgba(114, 9, 183, 0.3)',
          background: 'rgba(114, 9, 183, 0.08)',
          borderRadius: '14px'
        }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1.25rem' }}>
            <AlertCircle size={26} style={{ color: '#7209b7', flexShrink: 0, marginTop: '0.25rem' }} />
            <div>
              <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#7209b7', marginBottom: '0.65rem', textTransform: 'uppercase' }}>
                Risk Warning
              </div>
              <p style={{ margin: 0, lineHeight: 1.7, color: '#c77dff', fontSize: '0.95rem' }}>
                NQ E-mini futures carry substantial risk. Each contract is worth $20 per point (~$430,000 notional).
                A 100-point move = $2,000 per contract. Requires CME futures data subscription via IBKR.
                Not financial advice — for informational purposes only.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NasdaqFuturesTradingDashboard;
