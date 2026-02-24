// server.js - Complete IBKR Trading Backend Server
// This server connects to Interactive Brokers TWS/Gateway and provides
// real-time market data via WebSocket and REST API

require('dotenv').config();
const express = require('express');
const WebSocket = require('ws');
const cors = require('cors');
const { IBApi, EventName, ErrorCode, Contract } = require('@stoqey/ib');

const app = express();
app.use(cors());
app.use(express.json());

// Initialize IB API
const ib = new IBApi({
  clientId: parseInt(process.env.IBKR_CLIENT_ID) || 1,
  host: process.env.IBKR_HOST || '127.0.0.1',
  port: parseInt(process.env.IBKR_PORT) || 7497
});

// WebSocket server for frontend
const WS_PORT = parseInt(process.env.WS_PORT) || 8080;
const wss = new WebSocket.Server({ port: WS_PORT });

let isConnected = false;
let clients = [];
let activeSubscriptions = new Map(); // Track active market data subscriptions

// WebSocket connection handler
wss.on('connection', (ws) => {
  console.log('✅ Frontend client connected');
  clients.push(ws);
  
  // Send current connection status
  ws.send(JSON.stringify({
    type: 'connection',
    connected: isConnected,
    timestamp: new Date()
  }));
  
  ws.on('close', () => {
    console.log('❌ Frontend client disconnected');
    clients = clients.filter(client => client !== ws);
  });
  
  ws.on('error', (error) => {
    console.error('WebSocket client error:', error);
  });
});

// Broadcast to all connected clients
const broadcast = (data) => {
  const message = JSON.stringify(data);
  clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      try {
        client.send(message);
      } catch (error) {
        console.error('Error broadcasting to client:', error);
      }
    }
  });
};

// Connect to IBKR
async function connectToIBKR() {
  try {
    console.log('🔌 Connecting to IBKR TWS/Gateway...');
    console.log(`   Host: ${process.env.IBKR_HOST || '127.0.0.1'}`);
    console.log(`   Port: ${process.env.IBKR_PORT || 7497}`);
    console.log(`   Client ID: ${process.env.IBKR_CLIENT_ID || 1}`);
    
    await ib.connect();
    
    // Connection successful event
    ib.on(EventName.connected, () => {
      console.log('✅ Connected to IBKR TWS/Gateway');
      isConnected = true;
      broadcast({ 
        type: 'connection', 
        connected: true,
        timestamp: new Date()
      });
    });
    
    // Disconnection event
    ib.on(EventName.disconnected, () => {
      console.log('❌ Disconnected from IBKR');
      isConnected = false;
      activeSubscriptions.clear();
      broadcast({ 
        type: 'connection', 
        connected: false,
        timestamp: new Date()
      });
    });
    
    // Error handling
    ib.on(EventName.error, (err, code, reqId) => {
      if (code === ErrorCode.CONNECT_FAIL) {
        console.error('❌ Connection failed. Make sure TWS/Gateway is running and API is enabled.');
      } else if (code === ErrorCode.NOT_CONNECTED) {
        console.error('❌ Not connected to IBKR');
      } else if (code === ErrorCode.NO_VALID_ID) {
        console.error('❌ Invalid request ID');
      } else {
        console.error(`⚠️  IBKR Error [${code}]:`, err);
      }
      
      broadcast({
        type: 'error',
        error: err,
        code: code,
        reqId: reqId,
        timestamp: new Date()
      });
    });
    
  } catch (error) {
    console.error('❌ Connection error:', error.message);
    isConnected = false;
    throw error;
  }
}

// Subscribe to market data
function subscribeMarketData(symbol, secType, exchange, currency, lastTradeDateOrContractMonth = null) {
  const contract = {
    symbol: symbol,
    secType: secType,      // 'STK', 'FUT', 'CRYPTO', etc.
    exchange: exchange,    // 'SMART', 'CME', 'PAXOS', etc.
    currency: currency     // 'USD'
  };
  
  // Add expiration for futures
  if (lastTradeDateOrContractMonth) {
    contract.lastTradeDateOrContractMonth = lastTradeDateOrContractMonth;
  }
  
  const reqId = Math.floor(Math.random() * 1000000);
  
  console.log(`📊 Subscribing to market data for ${symbol} (ID: ${reqId})`);
  
  // Store subscription
  activeSubscriptions.set(reqId, { symbol, secType, exchange, currency });
  
  // Request market data
  ib.reqMktData(reqId, contract, '', false, false);
  
  // Handle tick price updates
  ib.on(EventName.tickPrice, (tickerId, field, price) => {
    if (tickerId === reqId) {
      const tickTypeMap = {
        1: 'bid',
        2: 'ask',
        4: 'last',
        6: 'high',
        7: 'low',
        9: 'close',
        14: 'open'
      };
      
      const tickType = tickTypeMap[field];
      
      if (tickType) {
        broadcast({
          type: 'price',
          symbol,
          tickType,
          price,
          timestamp: new Date()
        });
      }
    }
  });
  
  // Handle tick size updates (volume, bid/ask sizes)
  ib.on(EventName.tickSize, (tickerId, field, size) => {
    if (tickerId === reqId) {
      const sizeTypeMap = {
        0: 'bidSize',
        3: 'askSize',
        5: 'lastSize',
        8: 'volume'
      };
      
      const sizeType = sizeTypeMap[field];
      
      if (sizeType) {
        broadcast({
          type: 'size',
          symbol,
          sizeType,
          size,
          timestamp: new Date()
        });
      }
    }
  });
  
  return reqId;
}

// Request market depth (Level II)
// NOTE: Market depth requires special permissions and is not available in all accounts
// Commenting out to avoid errors - price data still works fine
function requestMarketDepth(symbol, secType, exchange, currency, numRows = 10) {
  console.log(`⚠️  Market depth not requested (requires Deep Book permissions)`);
  return null;
  
  // const contract = {
  //   symbol: symbol,
  //   secType: secType,
  //   exchange: exchange,
  //   currency: currency
  // };
  
  // const reqId = Math.floor(Math.random() * 1000000);
  // ib.reqMktDepth(reqId, contract, numRows, false);
}

// Unsubscribe from market data
function unsubscribeMarketData(reqId) {
  if (activeSubscriptions.has(reqId)) {
    const subscription = activeSubscriptions.get(reqId);
    console.log(`🛑 Unsubscribing from ${subscription.symbol} (ID: ${reqId})`);
    ib.cancelMktData(reqId);
    activeSubscriptions.delete(reqId);
  }
}

// REST API endpoints

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    ibkrConnected: isConnected,
    activeSubscriptions: activeSubscriptions.size,
    timestamp: new Date()
  });
});

// Connect to IBKR
app.post('/api/connect', async (req, res) => {
  try {
    if (isConnected) {
      return res.json({ 
        success: true, 
        message: 'Already connected to IBKR' 
      });
    }
    
    await connectToIBKR();
    
    res.json({ 
      success: true, 
      message: 'Connecting to IBKR...' 
    });
  } catch (error) {
    console.error('Connection error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Disconnect from IBKR
app.post('/api/disconnect', (req, res) => {
  try {
    if (!isConnected) {
      return res.json({ 
        success: true, 
        message: 'Already disconnected' 
      });
    }
    
    // Cancel all active subscriptions
    activeSubscriptions.forEach((subscription, reqId) => {
      unsubscribeMarketData(reqId);
    });
    
    ib.disconnect();
    isConnected = false;
    
    res.json({ 
      success: true, 
      message: 'Disconnected from IBKR' 
    });
  } catch (error) {
    console.error('Disconnection error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Subscribe to market data
app.post('/api/subscribe', (req, res) => {
  const { symbol, secType, exchange, currency, lastTradeDateOrContractMonth } = req.body;
  
  if (!symbol || !secType || !exchange || !currency) {
    return res.status(400).json({
      success: false,
      error: 'Missing required fields: symbol, secType, exchange, currency'
    });
  }
  
  if (!isConnected) {
    return res.status(400).json({
      success: false,
      error: 'Not connected to IBKR. Call /api/connect first.'
    });
  }
  
  try {
    // Auto-add futures expiration if not provided
    let expiry = lastTradeDateOrContractMonth;
    
    if (secType === 'FUT' && !expiry) {
      // Get next quarterly expiry (Mar, Jun, Sep, Dec)
      const now = new Date();
      const year = now.getFullYear();
      const month = now.getMonth() + 1; // 1-12
      
      // Find next quarterly month
      const quarters = [3, 6, 9, 12]; // Mar, Jun, Sep, Dec
      let nextQuarter = quarters.find(q => q > month) || quarters[0];
      let expiryYear = nextQuarter > month ? year : year + 1;
      
      expiry = `${expiryYear}${String(nextQuarter).padStart(2, '0')}`;
      console.log(`📅 Auto-selected futures expiry: ${expiry} for ${symbol}`);
    }
    
    const priceReqId = subscribeMarketData(symbol, secType, exchange, currency, expiry);
    const depthReqId = requestMarketDepth(symbol, secType, exchange, currency);
    
    res.json({
      success: true,
      priceReqId,
      depthReqId,
      expiry,
      message: `Subscribed to ${symbol}${expiry ? ' (' + expiry + ')' : ''}`
    });
  } catch (error) {
    console.error('Subscription error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Unsubscribe from market data
app.post('/api/unsubscribe', (req, res) => {
  const { reqId } = req.body;
  
  if (!reqId) {
    return res.status(400).json({
      success: false,
      error: 'Missing required field: reqId'
    });
  }
  
  try {
    unsubscribeMarketData(reqId);
    res.json({
      success: true,
      message: 'Unsubscribed successfully'
    });
  } catch (error) {
    console.error('Unsubscribe error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Get active subscriptions
app.get('/api/subscriptions', (req, res) => {
  const subscriptions = Array.from(activeSubscriptions.entries()).map(([reqId, data]) => ({
    reqId,
    ...data
  }));
  
  res.json({
    success: true,
    subscriptions
  });
});

// Start server
const PORT = process.env.SERVER_PORT || 3001;

// ===========================================
// AI Analysis Proxy - Routes Claude API calls
// through the backend to avoid CORS issues
// ===========================================
const https = require('https');

app.post('/api/analyze', async (req, res) => {
  console.log('🧠 AI analysis request received for:', req.body.symbol || 'unknown');
  
  try {
    const { prompt, symbol } = req.body;
    
    if (!prompt) {
      return res.status(400).json({ success: false, error: 'Missing prompt' });
    }

    const requestBody = JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1000,
      messages: [{ role: 'user', content: prompt }]
    });

    // Get API key from environment
    const apiKey = process.env.ANTHROPIC_API_KEY;
    
    if (!apiKey || apiKey === 'sk-ant-your-key-here-replace-this') {
      console.error('❌ ANTHROPIC_API_KEY not configured in .env file');
      return res.status(500).json({ 
        success: false, 
        error: 'API key not configured. Add ANTHROPIC_API_KEY to backend/.env' 
      });
    }

    const options = {
      hostname: 'api.anthropic.com',
      path: '/v1/messages',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'Content-Length': Buffer.byteLength(requestBody)
      }
    };

    const apiReq = https.request(options, (apiRes) => {
      let data = '';
      
      apiRes.on('data', (chunk) => {
        data += chunk;
      });
      
      apiRes.on('end', () => {
        try {
          console.log('📥 Raw API response length:', data.length, 'bytes');
          const parsed = JSON.parse(data);
          
          if (parsed.error) {
            console.error('Claude API error:', parsed.error);
            return res.status(500).json({ success: false, error: parsed.error.message });
          }
          
          let text = parsed.content[0].text;
          console.log('📝 Claude response (first 300 chars):', text.substring(0, 300));
          
          // Remove markdown code fences
          text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '');
          
          // Try to extract JSON from the response
          // Look for { to } pattern
          const jsonMatch = text.match(/\{[\s\S]*\}/);
          if (!jsonMatch) {
            console.error('❌ No JSON object found in response');
            console.error('Full text:', text);
            throw new Error('No JSON found in Claude response');
          }
          
          const jsonStr = jsonMatch[0];
          console.log('🧹 Extracted JSON:', jsonStr.substring(0, 200) + '...');
          
          const signal = JSON.parse(jsonStr);
          
          console.log('✅ AI signal generated:', signal.signal, 'confidence:', signal.confidence);
          res.json({ success: true, signal });
          
        } catch (parseError) {
          console.error('❌ Parse error:', parseError.message);
          console.error('❌ Data excerpt:', data.substring(0, 800));
          res.status(500).json({ success: false, error: 'Failed to parse AI response: ' + parseError.message });
        }
      });
    });

    apiReq.on('error', (error) => {
      console.error('❌ Claude API request error:', error.message);
      res.status(500).json({ success: false, error: error.message });
    });

    apiReq.write(requestBody);
    apiReq.end();
    
  } catch (error) {
    console.error('❌ AI proxy error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.listen(PORT, () => {
  console.log('\n===========================================');
  console.log('🚀 IBKR Trading Backend Server');
  console.log('===========================================');
  console.log(`📡 API Server running on port ${PORT}`);
  console.log(`🔌 WebSocket server running on port ${WS_PORT}`);
  console.log('===========================================\n');
  console.log('📝 Available endpoints:');
  console.log(`   GET  http://localhost:${PORT}/api/health`);
  console.log(`   POST http://localhost:${PORT}/api/connect`);
  console.log(`   POST http://localhost:${PORT}/api/disconnect`);
  console.log(`   POST http://localhost:${PORT}/api/subscribe`);
  console.log(`   POST http://localhost:${PORT}/api/unsubscribe`);
  console.log(`   POST http://localhost:${PORT}/api/analyze`);
  console.log(`   GET  http://localhost:${PORT}/api/subscriptions`);
  console.log('\n===========================================\n');
  console.log('💡 To connect to IBKR:');
  console.log(`   curl -X POST http://localhost:${PORT}/api/connect\n`);
});

// Handle graceful shutdown
const shutdown = () => {
  console.log('\n⚠️  Shutting down gracefully...');
  
  // Cancel all subscriptions
  activeSubscriptions.forEach((subscription, reqId) => {
    unsubscribeMarketData(reqId);
  });
  
  // Disconnect from IBKR
  if (isConnected) {
    ib.disconnect();
  }
  
  // Close WebSocket server
  wss.close(() => {
    console.log('✅ WebSocket server closed');
  });
  
  // Close all WebSocket client connections
  clients.forEach(client => {
    client.close();
  });
  
  console.log('✅ Shutdown complete');
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  shutdown();
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
  shutdown();
});