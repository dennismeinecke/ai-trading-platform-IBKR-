# Contributing to AI Trading Platform

Thank you for your interest in contributing! This document provides guidelines for contributing to the project.

## 🎯 Ways to Contribute

- **Bug Reports** - Found a bug? Open an issue
- **Feature Requests** - Have an idea? Share it
- **Code Contributions** - Submit a pull request
- **Documentation** - Improve docs, add examples
- **Testing** - Test on different platforms, report results
- **Trading Strategies** - Share profitable strategies

## 🚀 Getting Started

### 1. Fork the Repository

Click the "Fork" button at the top right of the repository page.

### 2. Clone Your Fork

```bash
git clone https://github.com/YOUR_USERNAME/ai-trading-platform.git
cd ai-trading-platform
```

### 3. Create a Branch

```bash
git checkout -b feature/your-feature-name
```

Branch naming conventions:
- `feature/` - New features
- `fix/` - Bug fixes
- `docs/` - Documentation updates
- `refactor/` - Code refactoring
- `test/` - Testing improvements

### 4. Make Changes

- Follow the existing code style
- Add comments for complex logic
- Update documentation as needed
- Test your changes thoroughly

### 5. Commit Changes

```bash
git add .
git commit -m "Add: brief description of changes"
```

Commit message format:
- `Add:` - New feature
- `Fix:` - Bug fix
- `Update:` - Existing feature improvement
- `Docs:` - Documentation only
- `Refactor:` - Code refactoring
- `Test:` - Testing

### 6. Push to Your Fork

```bash
git push origin feature/your-feature-name
```

### 7. Open Pull Request

Go to the original repository and click "New Pull Request"

## 📋 Pull Request Guidelines

### PR Description Should Include:

- **What:** Describe the changes
- **Why:** Explain the reasoning
- **How:** Detail the implementation
- **Testing:** How did you test it?
- **Screenshots:** If UI changes, add screenshots

### Example PR Description:

```markdown
## What
Added support for crude oil futures (CL) trading

## Why
Multiple users requested oil futures support for energy sector exposure

## How
- Created new dashboard component (crude-oil-futures-system.jsx)
- Added CL contract specifications to backend
- Implemented oil-specific technical indicators
- Added to docker-compose.yml

## Testing
- Tested with IBKR paper trading account
- Verified real-time data streaming
- Generated 10+ test signals
- All signals executed successfully

## Screenshots
![CL Dashboard](link-to-screenshot.png)
```

## 🐛 Bug Reports

Good bug reports include:

1. **Environment:**
   - OS (Windows/Mac/Linux)
   - Docker version
   - Node.js version
   - Browser

2. **Steps to Reproduce:**
   - What you did
   - What you expected
   - What actually happened

3. **Logs:**
   - Backend logs (`docker-compose logs backend`)
   - Frontend console errors (F12 → Console)
   - IBKR TWS logs if relevant

4. **Screenshots:**
   - Show the error
   - Include relevant context

### Example Bug Report:

```markdown
## Bug: Signal display crashes on null price

**Environment:**
- Windows 11
- Docker Desktop 4.25
- Chrome 120

**Steps to Reproduce:**
1. Open S&P 500 dashboard
2. Connect to IBKR
3. Click "Execute Analysis" before market data loads
4. Dashboard crashes with null reference error

**Expected:**
Should show "Waiting for market data..." or handle gracefully

**Actual:**
TypeError: Cannot read properties of null (reading 'toFixed')

**Logs:**
```
App.jsx:865 Uncaught TypeError: Cannot read properties of null
```

**Screenshot:**
[Attach screenshot]

**Suggested Fix:**
Add null check before calling .toFixed()
```

## 💡 Feature Requests

Include:
- **Use case:** Who needs this and why?
- **Proposed solution:** How should it work?
- **Alternatives:** Other options considered?
- **Effort estimate:** How complex is this?

## 🧪 Testing Guidelines

Before submitting:

- [ ] Code builds successfully (`docker-compose build`)
- [ ] No linting errors
- [ ] Tested with paper trading account
- [ ] Tested on target markets (ES, NQ, etc.)
- [ ] Documented new features
- [ ] Updated README if needed

## 📝 Code Style

### JavaScript/React

```javascript
// Use descriptive variable names
const calculateMovingAverage = (prices, period) => {
  // Implementation
};

// Add comments for complex logic
// Calculate exponential moving average with alpha smoothing
const ema = prices.reduce((acc, price, i) => {
  const alpha = 2 / (period + 1);
  return i === 0 ? price : price * alpha + acc * (1 - alpha);
}, 0);

// Use async/await over promises
const fetchData = async () => {
  try {
    const data = await api.getData();
    return data;
  } catch (error) {
    console.error('Error:', error);
  }
};
```

### Error Handling

Always handle errors gracefully:

```javascript
try {
  const signal = await generateAISignal();
  setTradeSignal(signal);
} catch (error) {
  console.error('AI failed:', error);
  // Fallback to technical analysis
  const technicalSignal = generateTechnicalSignal();
  setTradeSignal(technicalSignal);
}
```

## 🏗️ Architecture Guidelines

### Adding New Markets

1. **Copy existing dashboard** as template
2. **Update contract specs:**
   - Symbol (e.g., 'CL' for crude oil)
   - Security type (FUT, STK, etc.)
   - Exchange (NYMEX, NYSE, etc.)
   - Currency (USD, EUR, etc.)

3. **Modify AI prompt** for market-specific context
4. **Add to docker-compose.yml:**
   ```yaml
   crude-oil-trader:
     build:
       context: ./frontend
       args:
         APP_FILE: crude-oil-futures-system.jsx
     ports:
       - "3007:80"
   ```

5. **Update documentation:**
   - README.md (add to markets table)
   - SYSTEM_ACCESS_GUIDE.md (add URL)

### Adding New Indicators

```javascript
// In frontend component
const calculateNewIndicator = () => {
  if (!liveQuote) return null;
  
  // Your calculation logic
  const value = /* calculation */;
  
  return {
    value,
    signal: value > threshold ? 'BUY' : 'SELL',
    description: 'Human-readable description'
  };
};
```

## 🔒 Security

**NEVER commit:**
- API keys
- Passwords
- IBKR credentials
- `.env` files
- Personal trading data

**If accidentally committed:**
1. Immediately rotate the key/password
2. Force push to remove from history
3. Notify maintainers

## 📚 Documentation

When adding features:

- Update README.md
- Add inline code comments
- Create examples in `/examples`
- Update API documentation
- Add to troubleshooting guide if needed

## 🎨 UI/UX Guidelines

- **Consistent styling** - Match existing dashboards
- **Responsive design** - Works on all screen sizes
- **Clear labels** - No abbreviations without explanation
- **Error messages** - User-friendly, actionable
- **Loading states** - Show when data is loading

## 🤝 Code Review Process

All PRs will be reviewed for:

1. **Functionality** - Does it work as intended?
2. **Code quality** - Is it clean and maintainable?
3. **Testing** - Is it properly tested?
4. **Documentation** - Is it well documented?
5. **Security** - Are there any vulnerabilities?

## 📬 Questions?

- **General questions:** Open a Discussion
- **Bug reports:** Open an Issue
- **Feature requests:** Open an Issue with [Feature Request] tag
- **Security issues:** Email dennis.r.meinecke@gmail.com directly

## 🎁 Recognition

Contributors will be:
- Listed in CONTRIBUTORS.md
- Mentioned in release notes
- Given credit in documentation

## 📜 Code of Conduct

Be respectful, professional, and constructive:

✅ **Do:**
- Be helpful and patient
- Welcome newcomers
- Provide constructive feedback
- Focus on the code, not the person

❌ **Don't:**
- Use offensive language
- Harass or discriminate
- Share others' private information
- Spam or troll

---

Thank you for contributing to making this project better! 🚀

**Happy coding!**
