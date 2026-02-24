#!/bin/bash

echo "========================================="
echo "  AI Trading Platform - Quick Start"
echo "========================================="
echo ""

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker Desktop first."
    exit 1
fi

echo "✅ Docker is running"
echo ""

# Check if .env exists
if [ ! -f backend/.env ]; then
    echo "📝 Creating .env file..."
    cp backend/.env.example backend/.env
    echo "⚠️  Please edit backend/.env and add your Anthropic API key"
    echo "   (Optional - system works without AI)"
    echo ""
fi

# Build containers
echo "🔨 Building Docker containers..."
docker-compose build

# Start services
echo "🚀 Starting services..."
docker-compose up -d

# Wait for services
echo "⏳ Waiting for services to start..."
sleep 10

# Check status
echo ""
echo "📊 Service Status:"
docker-compose ps

echo ""
echo "========================================="
echo "  ✅ Setup Complete!"
echo "========================================="
echo ""
echo "Dashboard URLs:"
echo "  S&P 500:      http://localhost:3004"
echo "  Nasdaq-100:   http://localhost:3006"
echo "  Russell 2000: http://localhost:3002"
echo "  Nikkei 225:   http://localhost:3003"
echo "  Ethereum:     http://localhost:3000"
echo "  Oracle:       http://localhost:3005"
echo ""
echo "💡 Next Steps:"
echo "  1. Start IBKR TWS/Gateway (port 7497 for paper trading)"
echo "  2. Open any dashboard URL above"
echo "  3. Click 'Connect to IBKR'"
echo "  4. Click 'Execute Analysis' to generate signals"
echo ""
echo "📚 Documentation: See README.md and docs/ folder"
echo ""
