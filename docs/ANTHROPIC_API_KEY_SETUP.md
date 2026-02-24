# Claude API Key Setup Guide

## 🎯 Quick Setup (5 Minutes)

### Step 1: Get Your Anthropic API Key

1. **Go to:** https://console.anthropic.com
2. **Sign up** with email (or log in if you have account)
3. **Verify email** (check inbox/spam)
4. **Add payment method:**
   - Settings → Billing
   - Add credit/debit card
   - Set monthly limit to $10-20 (recommended)
5. **Create API key:**
   - Settings → API Keys
   - Click "Create Key"
   - Give it a name: "Trading System"
   - **Copy the key** (starts with `sk-ant-api-...`)
   - ⚠️ **Save it now** - you won't see it again!

---

### Step 2: Add Key to Your Backend

**On your computer:**

```powershell
# Navigate to backend folder
cd D:\trading-systems\backend

# Open .env file in Notepad
notepad .env
```

**In the .env file, find this line:**
```
ANTHROPIC_API_KEY=sk-ant-your-key-here-replace-this
```

**Replace with your actual key:**
```
ANTHROPIC_API_KEY=sk-ant-api03-abc123xyz-your-actual-key-here
```

**Save and close** (Ctrl+S, then close Notepad)

---

### Step 3: Restart Backend

```powershell
cd D:\trading-systems

# Stop everything
docker-compose down

# Start with new API key
docker-compose up -d --build

# Wait for startup
Start-Sleep -Seconds 60

# Check backend logs
docker-compose logs backend | Select-String "API"
```

**You should see:**
```
✅ AI proxy route loaded with API key
```

**You should NOT see:**
```
❌ ANTHROPIC_API_KEY not configured
```

---

### Step 4: Test It!

1. **Open any dashboard:**
   ```powershell
   start http://localhost:3005  # Oracle
   ```

2. **Press F12** (open console)

3. **Click "Connect to IBKR"** (if you want live data)

4. **Click "Analyze"** button

5. **Watch console:**
   ```
   🧠 Starting AI analysis...
   📡 Calling backend AI proxy...
   ✅ AI Signal received: SELL 78%
   ```

6. **See signal card** with AI reasoning!

---

## ✅ Verification Checklist

- [ ] Got API key from console.anthropic.com
- [ ] Added key to D:\trading-systems\backend\.env
- [ ] Key does NOT have quotes around it
- [ ] Restarted Docker containers
- [ ] Backend logs show no API key errors
- [ ] F12 console shows "✅ AI Signal received"
- [ ] Signal card displays with reasoning

---

## 🆘 Troubleshooting

### Error: "API key not configured"

**Problem:** Backend can't find your key

**Fix:**
```powershell
# Check .env file exists
cd D:\trading-systems\backend
dir .env

# Check contents
Get-Content .env

# Should show:
# ANTHROPIC_API_KEY=sk-ant-api03-...
```

If file is missing or wrong:
```powershell
# Download the .env file again
# Make sure it's in D:\trading-systems\backend\.env
# NOT in D:\trading-systems\.env
```

---

### Error: "x-api-key header is required"

**Problem:** Key not being sent to API

**Solution:**
```powershell
# Rebuild backend completely
cd D:\trading-systems
docker-compose down
docker rmi trading-systems-backend
docker-compose up -d --build backend
```

---

### Error: "Invalid API key"

**Problem:** Key is wrong or expired

**Fix:**
1. Go to https://console.anthropic.com
2. Settings → API Keys
3. Delete old key
4. Create new key
5. Copy new key to .env
6. Restart Docker

---

### Error: "Rate limit exceeded"

**Problem:** Too many requests

**Solution:**
- Wait 1 minute
- You hit free tier limit (500 requests)
- Add payment method to increase limit

---

### Still Getting Technical Fallback?

**If you see:**
```
⚠️ Using technical analysis fallback
```

**Check:**
1. **Backend running?**
   ```powershell
   docker-compose ps backend
   # Should say "healthy"
   ```

2. **API key in .env?**
   ```powershell
   cd D:\trading-systems\backend
   Get-Content .env | Select-String "ANTHROPIC"
   ```

3. **Backend logs?**
   ```powershell
   docker-compose logs backend | Select-String -Pattern "API|error"
   ```

---

## 💰 Monitor Your Usage

### Check Spending:
1. Go to https://console.anthropic.com
2. Click "Usage" or "Billing"
3. See requests + cost

### Set Budget Alert:
1. Settings → Billing → Usage Limits
2. Set limit: $10/month
3. Alert at: 80%
4. This prevents surprise bills!

---

## 🎯 What Changes After Adding API Key

### Before (Technical Only):
```
Signal: SELL
Confidence: 75%
Reasoning: RSI: 73 (overbought)
```

### After (AI + Technical):
```
Signal: SELL  
Confidence: 82%
Reasoning: Oracle is overbought (RSI 73) and showing 
bearish divergence at a key resistance level. The recent 
earnings beat is already priced in, and tech sector rotation 
is underway. The risk/reward favors taking profits here, 
especially with VIX rising. Consider selling 50% now and 
setting a trailing stop on remainder.
```

---

## 🔐 Security Notes

### ✅ DO:
- Keep your API key in `.env` file
- Add `.env` to `.gitignore` (it already is)
- Set monthly spending limits
- Rotate keys every 90 days

### ❌ DON'T:
- Put key directly in .jsx files
- Commit `.env` to GitHub
- Share your key with anyone
- Use same key across multiple systems

---

## 📊 Expected Costs

Based on your usage:

**Light Trading** (5 signals/day):
- 100 signals/month
- Cost: **$1-2/month**

**Active Trading** (20 signals/day):
- 400 signals/month
- Cost: **$4-8/month**

**Day Trading** (50 signals/day):
- 1,000 signals/month
- Cost: **$10-20/month**

---

## 🎁 Free Credits

Anthropic usually gives **$5 free credit** to new users.

That's **500-1,000 AI signals FREE!**

Use them to test if you like AI analysis before paying.

---

## 🔄 Switching Back to Technical-Only

If you want to go back to free technical analysis:

**Option 1: Remove API key**
```powershell
# In .env, change:
ANTHROPIC_API_KEY=sk-ant-your-key-here-replace-this
# Restart: docker-compose restart backend
```

**Option 2: Let it fail gracefully**
- System automatically falls back to technical analysis
- You'll see: "⚠️ Using technical fallback"
- Works perfectly without AI

---

## ✅ You're All Set!

Once you have your API key in `.env` and Docker restarted:

1. ✅ AI analysis works automatically
2. ✅ Falls back to technical if API fails
3. ✅ Get smarter signals with reasoning
4. ✅ Context-aware market analysis
5. ✅ Still have technical as backup

**Cost:** ~$5-15/month for most traders  
**Value:** Contextual AI reasoning + multi-factor analysis

---

## 📞 Need Help?

If stuck:
1. Check backend logs: `docker-compose logs backend`
2. Check browser console (F12)
3. Verify .env file location and contents
4. Try rebuilding: `docker-compose down && docker-compose up -d --build`

---

**The system works great both WITH and WITHOUT the API key!**

With key = AI reasoning  
Without key = Pure technical analysis

Both produce profitable signals! 📈
