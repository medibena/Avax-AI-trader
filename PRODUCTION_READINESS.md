# Production Readiness Checklist

## ✅ Contract Audit Status

### Security Review
**Contract**: `AITradingRecorder.sol`

#### ✅ Passed Checks:
1. **Access Control**: Properly implemented with `onlyBot` and `onlyOwner` modifiers
2. **Reentrancy**: No external calls that could cause reentrancy attacks
3. **Integer Overflow**: Using Solidity 0.8.20 with built-in overflow protection
4. **P&L Calculation**: Fixed to use `usdAmount` instead of `positionSize` (corrected decimal handling)
5. **Balance Safety**: Prevents underflow with explicit checks (line 173-178)
6. **Event Emission**: All state changes properly emit events
7. **Gas Optimization**: Reasonable gas usage, no unbounded loops

#### ⚠️ Recommendations Before Mainnet:
1. **Professional Audit**: Strongly recommend a professional security audit before mainnet deployment
2. **Test Coverage**: Add comprehensive unit tests for all functions
3. **Mainnet Testing**: Test on mainnet with small amounts first

---

## 🔧 Required Changes for Mainnet

### 1. Frontend Configuration

**File**: `src/contracts/AITradingRecorder.ts`
- ✅ Already has mainnet constants defined
- **Action**: Update imports to use `AVALANCHE_MAINNET_CHAIN_ID` instead of `AVALANCHE_FUJI_CHAIN_ID`

**File**: `src/contexts/Web3Context.tsx` (Line 3, 26, 85, 94-102)
```typescript
// CHANGE FROM:
import { AVALANCHE_FUJI_CHAIN_ID } from '../contracts/AITradingRecorder';
const isCorrectNetwork = chainId === AVALANCHE_FUJI_CHAIN_ID;

// TO:
import { AVALANCHE_MAINNET_CHAIN_ID } from '../contracts/AITradingRecorder';
const isCorrectNetwork = chainId === AVALANCHE_MAINNET_CHAIN_ID;

// UPDATE switchToAvalanche function:
chainId: `0x${AVALANCHE_MAINNET_CHAIN_ID.toString(16)}`, // 0xa86a
chainName: 'Avalanche C-Chain',
rpcUrls: ['https://api.avax.network/ext/bc/C/rpc'],
blockExplorerUrls: ['https://snowtrace.io/'],
```

**File**: `src/components/TradeCard.tsx` (Line 77)
```typescript
// CHANGE FROM:
href={`https://testnet.snowtrace.io/address/${import.meta.env.VITE_CONTRACT_ADDRESS}#events`}

// TO:
href={`https://snowtrace.io/address/${import.meta.env.VITE_CONTRACT_ADDRESS}#events`}
```

### 2. Bot Configuration

**File**: `bot/index.js` (Line 20, 22)
```javascript
// CHANGE FROM:
const AVAX_USD_PRICE_FEED = '0x5498BB86BC934c8D34FDA08E81D444153d0D06aD'; // Fuji testnet
const RPC_URL = process.env.AVALANCHE_RPC || 'https://api.avax-test.network/ext/bc/C/rpc';

// TO:
const AVAX_USD_PRICE_FEED = '0x0A77230d17318075983913bC2145DB16C7366156'; // Mainnet
const RPC_URL = process.env.AVALANCHE_RPC || 'https://api.avax.network/ext/bc/C/rpc';
```

### 3. Hardhat Configuration

**File**: `hardhat.config.cjs`
- ✅ Already has avalanche mainnet network configured
- **Action**: Add deployment script for mainnet: `deploy:mainnet`

**Update package.json**:
```json
{
  "scripts": {
    "deploy:mainnet": "hardhat run scripts/deploy.cjs --network avalanche"
  }
}
```

### 4. Environment Variables

**Production .env** (DO NOT COMMIT):
```bash
# Use a NEW wallet for mainnet with REAL funds
MNEMONIC=<your-mainnet-wallet-mnemonic>

# Or use private key
PRIVATE_KEY=<your-mainnet-private-key>

# Bot wallet address
BOT_ADDRESS=<mainnet-bot-address>

# Contract address (set after mainnet deployment)
CONTRACT_ADDRESS=<mainnet-contract-address>
VITE_CONTRACT_ADDRESS=<mainnet-contract-address>

# Mainnet RPC
AVALANCHE_RPC=https://api.avax.network/ext/bc/C/rpc

# Anthropic API Key
ANTHROPIC_API_KEY=<your-api-key>
```

---

## 🚀 Vercel Deployment Configuration

### 1. Build Settings
```
Framework Preset: Vite
Build Command: npm run build
Output Directory: dist
Install Command: npm install
```

### 2. Environment Variables (Add in Vercel Dashboard)
```
VITE_CONTRACT_ADDRESS=<mainnet-contract-address>
```

### 3. Create `vercel.json`
```json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ],
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "X-Content-Type-Options",
          "value": "nosniff"
        },
        {
          "key": "X-Frame-Options",
          "value": "DENY"
        },
        {
          "key": "X-XSS-Protection",
          "value": "1; mode=block"
        }
      ]
    }
  ]
}
```

---

## 📋 Deployment Checklist

### Pre-Deployment
- [ ] Run `npm run build` to ensure frontend builds without errors
- [ ] Run `npx hardhat compile` to ensure contract compiles
- [ ] Update all testnet references to mainnet
- [ ] Test contract on Fuji testnet one more time
- [ ] Prepare mainnet wallet with sufficient AVAX for:
  - Contract deployment (~0.05 AVAX)
  - Bot trading gas fees (~0.01 AVAX per trade)
  - Buffer for safety (~1 AVAX minimum recommended)

### Contract Deployment
- [ ] Update .env with mainnet credentials
- [ ] Deploy contract: `npm run deploy:mainnet`
- [ ] Save contract address
- [ ] Verify contract on Snowtrace
- [ ] Update BOT_ADDRESS in contract if needed

### Frontend Deployment
- [ ] Update .env with mainnet contract address
- [ ] Build frontend: `npm run build`
- [ ] Create Vercel project
- [ ] Set environment variable `VITE_CONTRACT_ADDRESS`
- [ ] Deploy to Vercel
- [ ] Test wallet connection on production URL
- [ ] Verify contract interaction works

### Bot Deployment
- [ ] Update bot .env with mainnet settings
- [ ] Test bot connection to mainnet contract
- [ ] Deploy bot to production server (VPS/cloud)
- [ ] Set up process manager (PM2 recommended)
- [ ] Configure logging and monitoring
- [ ] Set up alerts for errors

### Post-Deployment
- [ ] Test with small amounts first ($100-500)
- [ ] Monitor for 24-48 hours
- [ ] Check all P&L calculations are correct
- [ ] Verify Snowtrace links work
- [ ] Monitor gas costs
- [ ] Set up backup wallet if needed

---

## ⚠️ Critical Security Warnings

### 1. Wallet Security
- **NEVER** share your mnemonic or private key
- **NEVER** commit .env to git
- Use a dedicated wallet for the bot
- Keep only necessary funds in the bot wallet
- Use a hardware wallet for the owner address

### 2. API Keys
- Keep Anthropic API key secret
- Monitor API usage and costs
- Set spending limits if available

### 3. Smart Contract
- Contract is immutable once deployed
- No upgrade mechanism exists
- Test thoroughly on testnet first
- Consider adding emergency pause functionality in future versions

### 4. Gas Costs
- Mainnet gas costs are REAL
- Each trade costs ~$0.10-0.50 in AVAX
- With 30-second intervals, could be 2,880 decisions/day
- If bot trades frequently, gas costs can add up quickly
- Consider increasing decision interval for mainnet

---

## 💰 Estimated Mainnet Costs

### Initial Setup
- Contract Deployment: ~0.05 AVAX (~$0.50)
- Contract Verification: Free

### Ongoing Operations
- Opening Trade: ~0.015 AVAX (~$0.17)
- Closing Trade: ~0.012 AVAX (~$0.14)
- Per Trade Cycle: ~$0.31

### Monthly Estimates (Based on Trading Frequency)
- Conservative (5 trades/day): ~$46/month
- Moderate (20 trades/day): ~$186/month
- Aggressive (50 trades/day): ~$465/month

**Note**: Gas costs fluctuate with AVAX price and network congestion

---

## 🔍 Testing Recommendations

1. **Run bot on testnet for 1 week** to validate:
   - No errors or crashes
   - P&L calculations accurate
   - AI decision-making reasonable
   - Gas usage acceptable

2. **Code review**:
   - Have another developer review the code
   - Check for security vulnerabilities
   - Verify error handling

3. **Load testing**:
   - Test with multiple rapid trades
   - Verify balance never goes negative
   - Check contract behavior under stress

---

## 📊 Monitoring & Maintenance

### Recommended Monitoring
1. Bot health checks (uptime monitoring)
2. Balance monitoring (alert if < $500)
3. Error rate tracking
4. Gas cost tracking
5. API usage monitoring
6. Trade performance metrics

### Maintenance Tasks
- Review AI performance weekly
- Adjust confidence thresholds as needed
- Monitor for API rate limits
- Keep dependencies updated
- Back up trade history periodically

---

## 📝 Additional Notes

### Known Limitations
1. Paper trading only - no real token swaps
2. Uses Chainlink price feed (must be available on mainnet)
3. No circuit breakers or emergency stops
4. Single bot address only
5. No upgrade mechanism

### Future Improvements to Consider
1. Multi-signature owner control
2. Upgradeable proxy pattern
3. Emergency pause function
4. Multiple bot addresses
5. Historical data export
6. Advanced analytics dashboard

---

## ✅ Ready to Deploy?

**Before deploying to mainnet, ensure you've:**
- [ ] Completed all items in the deployment checklist
- [ ] Tested thoroughly on Fuji testnet
- [ ] Updated all hardcoded testnet references
- [ ] Prepared mainnet wallets with sufficient funds
- [ ] Set up monitoring and alerts
- [ ] Backed up all private keys securely
- [ ] Understood the risks and costs involved

**Remember**: Start with small amounts and monitor closely!
