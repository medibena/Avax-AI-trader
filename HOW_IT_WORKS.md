# How the AI Trading Bot Works

## Table of Contents
- [Overview](#overview)
- [System Architecture](#system-architecture)
- [Smart Contract Deep Dive](#smart-contract-deep-dive)
- [Trading Bot Logic](#trading-bot-logic)
- [Frontend Architecture](#frontend-architecture)
- [Complete System Flow](#complete-system-flow)
- [Configuration and Deployment](#configuration-and-deployment)
- [Key Technical Decisions](#key-technical-decisions)

---

## Overview

This project is an **AI-powered trading bot** that records all trading decisions on the Avalanche C-Chain blockchain. It consists of three main components:

1. **Smart Contract** (Solidity) - Immutable on-chain record keeper
2. **Trading Bot** (Node.js) - Automated trading decision engine
3. **Frontend Dashboard** (React) - Real-time monitoring interface

### Technology Stack

- **Blockchain**: Avalanche C-Chain (Fuji Testnet)
- **Smart Contract**: Solidity 0.8.20
- **Price Oracle**: Chainlink AVAX/USD Price Feed
- **Bot**: Node.js + ethers.js v6
- **Frontend**: React + TypeScript + Tailwind CSS
- **Build Tools**: Hardhat, Vite

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    AVALANCHE C-CHAIN (FUJI)                     │
│                                                                 │
│  ┌──────────────────────┐        ┌─────────────────────────┐  │
│  │  AITradingRecorder   │        │  Chainlink AVAX/USD     │  │
│  │  Smart Contract      │        │  Price Feed             │  │
│  │                      │        │  0x5498BB...D06aD       │  │
│  │  - Stores trades     │        └────────┬────────────────┘  │
│  │  - Calculates P&L    │                 │                    │
│  │  - Emits events      │                 │                    │
│  └─────┬───────▲────────┘                 │                    │
│        │       │                          │                    │
└────────┼───────┼──────────────────────────┼────────────────────┘
         │       │                          │
         │       │                          │
    Write│  Read │                     Read │
         │       │                          │
    ┌────▼───────┴─────┐              ┌────▼────────┐
    │   Trading Bot    │              │             │
    │   (bot/index.js) │              │             │
    │                  │              │             │
    │  - Fetch prices ─┼──────────────┘             │
    │  - Analyze market│                            │
    │  - Execute trades│                            │
    │  - 30s loop      │                            │
    └──────────────────┘                            │
                                                    │
         ┌──────────────────────────────────────────┘
         │
         │ Events
         │
    ┌────▼──────────────┐
    │  React Frontend   │
    │  (localhost:5173) │
    │                   │
    │  - Wallet connect │
    │  - Display trades │
    │  - Show stats     │
    │  - Event listener │
    └───────────────────┘
```

---

## Smart Contract Deep Dive

### Location
[`contracts/AITradingRecorder.sol`](contracts/AITradingRecorder.sol)

### Purpose
The smart contract serves as an **immutable, transparent record keeper** for all AI trading decisions. Every trade entry, exit, reasoning, and P&L calculation is permanently stored on-chain.

### State Variables

```solidity
address public botAddress;      // Authorized bot that can write trades
address public owner;           // Contract owner (can update bot address)
Trade[] public trades;          // Array of all trades (never deleted)
uint256 public totalProfit;     // Cumulative profit from winning trades
uint256 public totalLoss;       // Cumulative loss from losing trades
uint256 public winCount;        // Number of profitable trades
uint256 public lossCount;       // Number of losing trades
```

### Trade Data Structure

```solidity
struct Trade {
    uint256 id;                 // Sequential trade ID
    uint256 entryPrice;         // Entry price in USD (scaled by 1e8)
    uint256 exitPrice;          // Exit price in USD (scaled by 1e8)
    uint256 positionSize;       // Position size in AVAX (scaled by 1e18)
    uint256 entryTimestamp;     // Block timestamp when opened
    uint256 exitTimestamp;      // Block timestamp when closed
    int256 profitLoss;          // P&L in USD (scaled by 1e8)
    TradeType tradeType;        // LONG (0) or SHORT (1)
    string aiReasoning;         // AI's explanation for the trade
    bool isOpen;                // true = open, false = closed
}

enum TradeType { LONG, SHORT }
```

**Price Scaling**: Prices use 1e8 scale (e.g., `1210000000` = $12.10) to match Chainlink's format.

### Access Control

The contract implements two-tier access control:

```solidity
modifier onlyBot() {
    require(msg.sender == botAddress, "Only bot can call this");
    _;
}

modifier onlyOwner() {
    require(msg.sender == owner, "Only owner can call this");
    _;
}
```

- **Write Operations** (`openTrade`, `closeTrade`): Only bot
- **Admin Operations** (`updateBotAddress`): Only owner
- **Read Operations**: Anyone (public transparency)

### Core Functions

#### 1. openTrade() - Record Trade Entry

```solidity
function openTrade(
    uint256 _entryPrice,
    uint256 _positionSize,
    uint8 _tradeType,
    string memory _aiReasoning
) external onlyBot returns (uint256)
```

**What it does**:
1. Creates a new `Trade` struct with `isOpen = true`
2. Assigns sequential trade ID (based on array length)
3. Records entry timestamp
4. Stores AI reasoning permanently
5. Emits `TradeOpened` event
6. Returns trade ID

**Example**:
```javascript
// Bot calls this when opening a LONG position at $12.10
await contract.openTrade(
    1210000000,                 // $12.10 (1e8 scaled)
    ethers.parseEther("1.0"),   // 1 AVAX
    0,                          // LONG
    "Bullish momentum detected with +2.5% price increase..."
);
```

#### 2. closeTrade() - Record Trade Exit and Calculate P&L

```solidity
function closeTrade(
    uint256 _tradeId,
    uint256 _exitPrice
) external onlyBot
```

**What it does**:
1. Validates trade exists and is open
2. Records exit price and timestamp
3. Sets `isOpen = false`
4. **Calculates P&L** using directional formula
5. Updates global statistics (`totalProfit`, `totalLoss`, `winCount`, `lossCount`)
6. Emits `TradeClosed` event

**P&L Calculation Formula**:

```solidity
// For LONG positions
priceDiff = exitPrice - entryPrice
profitLoss = (priceDiff × positionSize) / entryPrice

// For SHORT positions
priceDiff = entryPrice - exitPrice
profitLoss = (priceDiff × positionSize) / entryPrice
```

**Example**:
```javascript
// Close LONG trade opened at $12.10, now at $12.47 (+3.06%)
// Entry: $12.10, Exit: $12.47, Size: 1 AVAX
// priceDiff = 12.47 - 12.10 = 0.37
// P&L = (0.37 × 1 AVAX) / 12.10 = 0.0306 AVAX = ~$0.37
```

#### 3. getOpenTrades() - Query Open Positions

```solidity
function getOpenTrades() external view returns (Trade[] memory)
```

**Algorithm**:
1. First pass: Count trades with `isOpen == true`
2. Allocate memory array of exact size
3. Second pass: Populate array with open trades
4. Return filtered array

#### 4. getRecentTrades() - Fetch Trade History

```solidity
function getRecentTrades(uint256 _count) external view returns (Trade[] memory)
```

**Logic**:
- Returns last N trades from the array
- If `_count` > total trades, returns all trades
- Used by frontend to display recent activity

#### 5. getStats() - Performance Metrics

```solidity
function getStats() external view returns (
    uint256 total,
    uint256 wins,
    uint256 losses,
    uint256 profit,
    uint256 loss,
    uint256 openPositions
)
```

**Returns**:
- Total trades executed
- Win/loss counts
- Cumulative profit/loss
- Current open positions count

### Events

```solidity
event TradeOpened(
    uint256 indexed tradeId,
    uint256 entryPrice,
    uint256 positionSize,
    TradeType tradeType,
    string aiReasoning,
    uint256 timestamp
);

event TradeClosed(
    uint256 indexed tradeId,
    uint256 exitPrice,
    int256 profitLoss,
    uint256 timestamp
);

event BotAddressUpdated(
    address indexed oldBot,
    address indexed newBot
);
```

**Purpose**:
- Enable real-time monitoring by frontend
- Allow blockchain indexers to track trades
- Provide audit trail for bot changes

### Security Considerations

✅ **Strengths**:
- Immutable trade records (cannot be modified after creation)
- Access control prevents unauthorized trading
- Public auditability (anyone can verify)
- No self-destruct mechanism
- Events logged for transparency

⚠️ **Considerations**:
- No emergency pause mechanism
- No trade reversal/cancellation
- Gas costs increase with more trades (array iteration)
- Bot address can be changed by owner

---

## Trading Bot Logic

### Location
[`bot/index.js`](bot/index.js)

### Initialization

```javascript
class TradingBot {
  constructor() {
    // Connect to Avalanche Fuji RPC
    this.provider = new ethers.JsonRpcProvider(RPC_URL);

    // Create wallet from mnemonic or private key
    if (MNEMONIC) {
      this.wallet = ethers.Wallet.fromPhrase(MNEMONIC).connect(this.provider);
    } else if (PRIVATE_KEY) {
      this.wallet = new ethers.Wallet(PRIVATE_KEY, this.provider);
    }

    // Connect to smart contract
    this.contract = new ethers.Contract(
      CONTRACT_ADDRESS,
      AI_TRADING_RECORDER_ABI,
      this.wallet
    );

    // Connect to Chainlink price feed
    this.priceFeed = new ethers.Contract(
      AVAX_USD_PRICE_FEED,
      CHAINLINK_PRICE_FEED_ABI,
      this.provider
    );

    // Initialize state
    this.lastPrice = null;
    this.priceHistory = [];  // Rolling window of 20 prices
    this.openTrades = [];     // Current open positions
  }
}
```

### Price Fetching (Chainlink Integration)

```javascript
async getCurrentPrice() {
  const [, answer] = await this.priceFeed.latestRoundData();
  return BigInt(answer);  // Returns price with 1e8 scaling
}
```

**Chainlink Feed Details**:
- Contract: `0x5498BB86BC934c8D34FDA08E81D444153d0D06aD` (Fuji testnet)
- Pair: AVAX/USD
- Decimals: 8
- Update Frequency: ~1 minute on Fuji

### Market Analysis Algorithms

#### 1. Price History Tracking

```javascript
analyzeMarket(currentPrice) {
  // Add to rolling window
  this.priceHistory.push(Number(currentPrice));

  // Keep only last 20 prices
  if (this.priceHistory.length > 20) {
    this.priceHistory.shift();
  }

  // Need minimum 3 data points
  if (this.priceHistory.length < 3) {
    return null;
  }

  // ... analysis continues
}
```

**Why 20 periods?**
- At 30-second intervals, this is 10 minutes of price history
- Enough to detect short-term trends
- Not too long to miss quick opportunities

#### 2. Momentum Calculation

```javascript
const momentum = this.priceHistory[this.priceHistory.length - 1] -
                 this.priceHistory[this.priceHistory.length - 3];
```

**Interpretation**:
- Positive momentum = Recent price > price 90 seconds ago (uptrend)
- Negative momentum = Recent price < price 90 seconds ago (downtrend)
- Magnitude indicates strength of move

#### 3. Volatility Measurement (Standard Deviation)

```javascript
calculateVolatility(prices) {
  // Calculate mean
  const avg = prices.reduce((a, b) => a + b, 0) / prices.length;

  // Calculate variance
  const variance = prices.reduce((sum, price) =>
    sum + Math.pow(price - avg, 2), 0) / prices.length;

  // Return standard deviation
  return Math.sqrt(variance);
}
```

**Why volatility matters**:
- High volatility = Large price swings (more opportunities)
- Low volatility = Ranging market (avoid false signals)
- Threshold of >1 filters out noise

#### 4. Price Change from Moving Average

```javascript
// Last 5 prices (2.5 minutes)
const recentPrices = this.priceHistory.slice(-5);

// Simple moving average
const avgPrice = recentPrices.reduce((a, b) => a + b, 0) / recentPrices.length;

// Percentage deviation
const priceChange = ((Number(currentPrice) - avgPrice) / avgPrice) * 100;
```

**Interpretation**:
- `priceChange > +1.5%`: Price significantly above MA (potential long)
- `priceChange < -1.5%`: Price significantly below MA (potential short)

#### 5. Trend Determination

```javascript
trend: momentum > 0 ? 'bullish' : 'bearish'
```

### Trading Strategy

#### Entry Conditions (ALL must be true)

```javascript
// 1. Position limit
if (this.openTrades.length >= 2) {
  return;  // Max 2 concurrent positions
}

// 2. Price deviation + volatility
if (Math.abs(analysis.priceChange) > 1.5 && analysis.volatility > 1) {

  // 3. Determine direction
  const tradeType = analysis.trend === 'bullish' ? 0 : 1;  // LONG : SHORT

  // 4. Fixed position size
  const positionSize = ethers.parseEther('1.0');  // Always 1 AVAX

  // Open the trade
  await this.openTrade(currentPrice, positionSize, tradeType, reasoning);
}
```

**Entry Logic Summary**:
- **Requirement 1**: Less than 2 open trades
- **Requirement 2**: Price moved >1.5% from 5-period MA
- **Requirement 3**: Volatility >1 (active market)
- **Requirement 4**: Trend direction determines LONG or SHORT

#### Exit Conditions

```javascript
async checkExitConditions(currentPrice) {
  for (const trade of this.openTrades) {
    const entryPrice = Number(trade.entryPrice);
    const currentPriceNum = Number(currentPrice);
    const priceChangePercent = ((currentPriceNum - entryPrice) / entryPrice) * 100;

    let shouldClose = false;

    if (trade.tradeType === 0) {  // LONG
      // Take profit at +3% or stop loss at -2%
      if (priceChangePercent > 3 || priceChangePercent < -2) {
        shouldClose = true;
      }
    } else {  // SHORT
      // Take profit at -3% (price fell) or stop loss at +2% (price rose)
      if (priceChangePercent < -3 || priceChangePercent > 2) {
        shouldClose = true;
      }
    }

    if (shouldClose) {
      await this.closeTrade(trade.id, currentPrice);
    }
  }
}
```

**Exit Rules**:

| Position | Take Profit | Stop Loss |
|----------|-------------|-----------|
| LONG     | +3%         | -2%       |
| SHORT    | +3% (inverse) | -2% (inverse) |

**Risk-Reward Ratio**: 1.5:1 (3% gain vs 2% loss)

#### AI Reasoning Generation

```javascript
if (tradeType === 0) {  // LONG
  reasoning = `Opening LONG position. Market shows bullish momentum (${analysis.momentum.toFixed(2)}) with ${analysis.priceChange.toFixed(2)}% price increase. Volatility at ${analysis.volatility.toFixed(2)}, suggesting strong upward movement. Current price $${(Number(currentPrice) / 1e8).toFixed(2)} above 5-period MA of $${(analysis.avgPrice / 1e8).toFixed(2)}.`;
} else {  // SHORT
  reasoning = `Opening SHORT position. Bearish signals detected with negative momentum (${analysis.momentum.toFixed(2)}) and ${analysis.priceChange.toFixed(2)}% price decline. High volatility (${analysis.volatility.toFixed(2)}) indicates continued downward pressure. Current price $${(Number(currentPrice) / 1e8).toFixed(2)} below MA.`;
}
```

This reasoning is permanently stored on-chain for full transparency.

### Trade Execution Flow

#### Opening a Trade

```javascript
async openTrade(price, positionSize, tradeType, reasoning) {
  // Send transaction to smart contract
  const tx = await this.contract.openTrade(
    price,           // Current price (1e8 scaled)
    positionSize,    // Always 1 AVAX (1e18 wei)
    tradeType,       // 0 = LONG, 1 = SHORT
    reasoning        // AI explanation string
  );

  console.log('Transaction sent:', tx.hash);

  // Wait for confirmation
  const receipt = await tx.wait();
  console.log('Trade opened! Gas used:', receipt.gasUsed.toString());

  // Refresh open trades list
  await this.updateOpenTrades();
}
```

#### Closing a Trade

```javascript
async closeTrade(tradeId, exitPrice) {
  // Send close transaction
  const tx = await this.contract.closeTrade(tradeId, exitPrice);
  console.log('Transaction sent:', tx.hash);

  // Wait for confirmation
  const receipt = await tx.wait();
  console.log('Trade closed! Gas used:', receipt.gasUsed.toString());

  // Refresh open trades list
  await this.updateOpenTrades();
}
```

### Main Monitoring Loop

```javascript
async run() {
  console.log('=== AI Trading Bot Started ===');
  console.log('Monitoring AVAX/USD price on Avalanche Fuji testnet...');

  // Initial load of open trades
  await this.updateOpenTrades();

  // Run every 30 seconds
  setInterval(async () => {
    // 1. Fetch current price from Chainlink
    const currentPrice = await this.getCurrentPrice();
    if (!currentPrice) return;

    const priceUsd = (Number(currentPrice) / 1e8).toFixed(2);
    console.log(`[${new Date().toLocaleTimeString()}] AVAX/USD: $${priceUsd}`);

    // 2. Analyze market
    const analysis = this.analyzeMarket(currentPrice);
    if (analysis) {
      console.log(`Trend: ${analysis.trend}, Momentum: ${analysis.momentum.toFixed(2)}, Change: ${analysis.priceChange.toFixed(2)}%`);
    }

    // 3. Make trading decision
    await this.makeDecision(currentPrice, analysis);

    // 4. Update price history
    this.lastPrice = currentPrice;

  }, 30000);  // 30 seconds
}
```

**Loop Sequence**:
1. Fetch AVAX/USD price from Chainlink
2. Update price history and calculate indicators
3. Check entry conditions (if <2 open trades)
4. Check exit conditions (for all open trades)
5. Execute trades if conditions met
6. Wait 30 seconds, repeat

---

## Frontend Architecture

### Location
[`src/`](src/)

### Component Hierarchy

```
App.tsx
├── Web3Provider (Context)
│   ├── Header
│   │   └── WalletConnect
│   ├── Dashboard
│   │   ├── Stats
│   │   └── TradesSection
│   │       └── TradeCard (multiple)
│   └── Footer
```

### Web3Context - Wallet Management

**Location**: [`src/contexts/Web3Context.tsx`](src/contexts/Web3Context.tsx)

**State**:
```typescript
const [provider, setProvider] = useState<ethers.BrowserProvider | null>(null);
const [signer, setSigner] = useState<ethers.Signer | null>(null);
const [account, setAccount] = useState<string>('');
const [chainId, setChainId] = useState<number>(0);

// Computed values
const isConnected = !!account;
const isCorrectNetwork = chainId === 43113;  // Fuji testnet
```

**Key Functions**:

```typescript
// Connect wallet
const connect = async () => {
  const accounts = await window.ethereum.request({
    method: 'eth_requestAccounts'
  });
  // ... set provider, signer, account
};

// Switch to Avalanche Fuji
const switchToAvalanche = async () => {
  try {
    await window.ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: '0xa869' }],  // 43113 in hex
    });
  } catch (error) {
    // If network not added, add it
    if (error.code === 4902) {
      await window.ethereum.request({
        method: 'wallet_addEthereumChain',
        params: [{
          chainId: '0xa869',
          chainName: 'Avalanche Fuji Testnet',
          rpcUrls: ['https://api.avax-test.network/ext/bc/C/rpc'],
          nativeCurrency: { name: 'AVAX', symbol: 'AVAX', decimals: 18 },
          blockExplorerUrls: ['https://testnet.snowtrace.io/']
        }]
      });
    }
  }
};
```

**Event Listeners**:
```typescript
// Listen for account changes
window.ethereum.on('accountsChanged', handleAccountsChanged);

// Listen for network changes
window.ethereum.on('chainChanged', handleChainChanged);
```

### useContract Hook - Contract Interactions

**Location**: [`src/hooks/useContract.ts`](src/hooks/useContract.ts)

**State**:
```typescript
const [trades, setTrades] = useState<Trade[]>([]);
const [openTrades, setOpenTrades] = useState<Trade[]>([]);
const [stats, setStats] = useState<Stats | null>(null);
const [loading, setLoading] = useState(false);
```

**Contract Initialization**:
```typescript
const contract = useMemo(() => {
  if (!provider || !contractAddress) return null;

  return new ethers.Contract(
    contractAddress,
    AI_TRADING_RECORDER_ABI,
    signer || provider  // Use signer if available, else provider
  );
}, [provider, signer, contractAddress]);
```

**Data Fetching**:
```typescript
const fetchTrades = async () => {
  const trades = await contract.getRecentTrades(50);
  setTrades(trades.reverse());  // Newest first
};

const fetchOpenTrades = async () => {
  const openTrades = await contract.getOpenTrades();
  setOpenTrades(openTrades);
};

const fetchStats = async () => {
  const [total, wins, losses, profit, loss, openPositions] =
    await contract.getStats();
  setStats({ total, wins, losses, profit, loss, openPositions });
};

const refreshData = async () => {
  await Promise.all([
    fetchTrades(),
    fetchOpenTrades(),
    fetchStats()
  ]);
};
```

**Real-Time Event Listening**:
```typescript
useEffect(() => {
  if (!contract) return;

  // Listen for new trades
  const handleTradeOpened = () => refreshData();
  const handleTradeClosed = () => refreshData();

  contract.on('TradeOpened', handleTradeOpened);
  contract.on('TradeClosed', handleTradeClosed);

  // Cleanup on unmount
  return () => {
    contract.off('TradeOpened', handleTradeOpened);
    contract.off('TradeClosed', handleTradeClosed);
  };
}, [contract]);
```

### Components Breakdown

#### WalletConnect Component

**Location**: [`src/components/WalletConnect.tsx`](src/components/WalletConnect.tsx)

**Conditional UI States**:
```typescript
// 1. Not connected
if (!isConnected) {
  return <button onClick={connect}>Connect Wallet</button>;
}

// 2. Wrong network
if (!isCorrectNetwork) {
  return (
    <>
      <span className="bg-red-500">Wrong Network</span>
      <button onClick={switchToAvalanche}>Switch to Fuji</button>
      <button onClick={disconnect}>Disconnect</button>
    </>
  );
}

// 3. Connected correctly
return (
  <>
    <span className="bg-green-500">{shortenAddress(account)}</span>
    <button onClick={disconnect}>Disconnect</button>
  </>
);
```

#### Stats Component

**Location**: [`src/components/Stats.tsx`](src/components/Stats.tsx)

**Displays**:
- Total P&L (profit - loss)
- Win rate percentage
- Total trades count
- Open positions count

**Example**:
```typescript
const totalPnL = Number(stats.profit) - Number(stats.loss);
const winRate = calculateWinRate(stats.wins, stats.losses);

return (
  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
    <StatCard
      label="Total P&L"
      value={formatPnL(totalPnL)}
      trend={totalPnL >= 0 ? 'up' : 'down'}
    />
    <StatCard label="Win Rate" value={`${winRate}%`} />
    <StatCard label="Total Trades" value={stats.total} />
    <StatCard label="Open Positions" value={stats.openPositions} />
  </div>
);
```

#### TradeCard Component

**Location**: [`src/components/TradeCard.tsx`](src/components/TradeCard.tsx)

**Displays Single Trade**:
```typescript
<Card>
  <Header>
    <Badge type={trade.tradeType}>{formatTradeType(trade.tradeType)}</Badge>
    <TradeId>#{trade.id}</TradeId>
    {trade.isOpen && <Badge>OPEN</Badge>}
  </Header>

  <Details>
    <Row label="Entry Price" value={formatPrice(trade.entryPrice)} />
    <Row label="Exit Price" value={trade.isOpen ? '-' : formatPrice(trade.exitPrice)} />
    <Row label="Position Size" value={formatAvax(trade.positionSize)} />
    <Row label="Entry Time" value={formatTimestamp(trade.entryTimestamp)} />
    {!trade.isOpen && (
      <Row label="P&L" value={formatPnL(trade.profitLoss)} />
    )}
  </Details>

  <AIReasoning>{trade.aiReasoning}</AIReasoning>
</Card>
```

#### TradesSection Component

**Location**: [`src/components/TradesSection.tsx`](src/components/TradesSection.tsx)

**Organizes Trades**:
```typescript
<Section title="Open Positions">
  {openTrades.map(trade => <TradeCard key={trade.id} trade={trade} />)}
</Section>

<Section title="Recent Trades">
  {trades.map(trade => <TradeCard key={trade.id} trade={trade} />)}
</Section>
```

### Data Flow

```
User Connects Wallet
         ↓
    Web3Context
         ↓
   useContract Hook
         ↓
  Initialize Contract Instance
         ↓
    refreshData()
         ↓
┌────────┴────────┐
│                 │
fetchTrades()  fetchStats()
fetchOpenTrades()
         │
         ↓
   Update State
         ↓
   Components Re-render
         ↓
  Display Formatted Data


[Parallel Path: Real-Time Updates]

Bot Opens/Closes Trade
         ↓
  Smart Contract Emits Event
         ↓
  Frontend Event Listener Triggered
         ↓
    refreshData()
         ↓
    [Same flow as above]
```

### Formatting Utilities

**Location**: [`src/utils/format.ts`](src/utils/format.ts)

```typescript
// Price: 1210000000 → "$12.10"
export const formatPrice = (price: bigint): string => {
  return `$${(Number(price) / 1e8).toFixed(2)}`;
};

// Amount: 1000000000000000000n → "1.00 AVAX"
export const formatAvax = (amount: bigint): string => {
  return `${ethers.formatEther(amount)} AVAX`;
};

// P&L: 30000000 → "+$0.30", -20000000 → "-$0.20"
export const formatPnL = (pnl: bigint): string => {
  const value = Number(pnl) / 1e8;
  return value >= 0 ? `+$${value.toFixed(2)}` : `-$${Math.abs(value).toFixed(2)}`;
};

// Timestamp: 1706543210 → "Jan 29, 2024, 11:53:30 PM"
export const formatTimestamp = (timestamp: bigint): string => {
  return new Date(Number(timestamp) * 1000).toLocaleString();
};

// Address: 0x1234...5678ABCD → "0x1234...ABCD"
export const shortenAddress = (address: string): string => {
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
};

// Win rate: (5, 3) → "62.5"
export const calculateWinRate = (wins: number, losses: number): string => {
  if (wins + losses === 0) return '0.0';
  return ((wins / (wins + losses)) * 100).toFixed(1);
};
```

---

## Complete System Flow

### End-to-End Trading Cycle

```
┌─────────────────────────────────────────────────────────────────┐
│ STEP 1: PRICE MONITORING                                        │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
            Bot queries Chainlink oracle
            every 30 seconds for AVAX/USD
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ STEP 2: MARKET ANALYSIS                                         │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
        Update 20-period price history
        Calculate momentum (3-period diff)
        Calculate volatility (5-period stddev)
        Calculate price change from MA
        Determine trend (bullish/bearish)
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ STEP 3: DECISION LOGIC                                          │
└────────────────────────┬────────────────────────────────────────┘
                         │
        ┌────────────────┴────────────────┐
        │                                 │
        ▼                                 ▼
   ENTRY SIGNALS?                   EXIT SIGNALS?
   - <2 open trades                 - For each open trade:
   - |change| >1.5%                   * LONG: ±3%/±2%
   - volatility >1                    * SHORT: ±2%/±3%
        │                                 │
        │ YES                             │ YES
        ▼                                 ▼
┌──────────────────┐           ┌──────────────────┐
│ Generate AI      │           │ Close Trade      │
│ Reasoning        │           │                  │
└────────┬─────────┘           └────────┬─────────┘
         │                              │
         ▼                              ▼
┌─────────────────────────────────────────────────────────────────┐
│ STEP 4: BLOCKCHAIN TRANSACTION                                  │
└────────────────────────┬────────────────────────────────────────┘
                         │
        ┌────────────────┴────────────────┐
        │                                 │
        ▼                                 ▼
   openTrade(                       closeTrade(
     entryPrice,                      tradeId,
     positionSize,                    exitPrice
     tradeType,                     )
     aiReasoning
   )
        │                                 │
        └────────────────┬────────────────┘
                         │
                         ▼
            Transaction sent to Avalanche
            Wait for block confirmation
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ STEP 5: SMART CONTRACT EXECUTION                                │
└────────────────────────┬────────────────────────────────────────┘
                         │
        ┌────────────────┴────────────────┐
        │                                 │
        ▼                                 ▼
   Store trade entry               Update trade record
   Emit TradeOpened               Calculate P&L
   event                          Update statistics
                                  Emit TradeClosed event
        │                                 │
        └────────────────┬────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ STEP 6: REAL-TIME FRONTEND UPDATE                               │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
         Event listener catches TradeOpened/TradeClosed
                         │
                         ▼
              refreshData() triggered
                         │
         ┌───────────────┼───────────────┐
         │               │               │
         ▼               ▼               ▼
   fetchTrades()  fetchOpenTrades()  fetchStats()
         │               │               │
         └───────────────┼───────────────┘
                         │
                         ▼
              Update component state
                         │
                         ▼
         UI displays new trade/stats in real-time
                         │
                         ▼
         ┌───────────────────────────┐
         │  [CYCLE REPEATS IN 30s]   │
         └───────────────────────────┘
```

---

## Configuration and Deployment

### Environment Variables

Create a `.env` file:

```env
# Wallet Authentication (choose one)
MNEMONIC=word1 word2 word3 ... word12        # Recommended
# PRIVATE_KEY=0x...                          # Alternative

# Bot Configuration
BOT_ADDRESS=0x...                            # Bot wallet address

# Smart Contract
CONTRACT_ADDRESS=0x...                       # Deployed contract
VITE_CONTRACT_ADDRESS=0x...                  # For frontend

# Network (optional)
AVALANCHE_RPC=https://api.avax-test.network/ext/bc/C/rpc

# Supabase (optional)
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

### Network Configuration

**Avalanche Fuji Testnet**:
- Chain ID: `43113`
- RPC: `https://api.avax-test.network/ext/bc/C/rpc`
- Explorer: `https://testnet.snowtrace.io/`
- Faucet: `https://faucet.avax.network/`

**Hardhat Config** ([`hardhat.config.cjs`](hardhat.config.cjs)):
```javascript
module.exports = {
  networks: {
    fuji: {
      url: "https://api.avax-test.network/ext/bc/C/rpc",
      chainId: 43113,
      accounts: { mnemonic: process.env.MNEMONIC }
    }
  }
};
```

### Deployment Process

```bash
# 1. Install dependencies
npm install

# 2. Compile smart contract
npm run compile

# 3. Deploy to Fuji testnet
npm run deploy:fuji
# Output: Contract deployed to: 0x...

# 4. Update .env with contract address
CONTRACT_ADDRESS=0x...
VITE_CONTRACT_ADDRESS=0x...

# 5. Start frontend
npm run dev

# 6. Start trading bot (separate terminal)
npm run bot
```

---

## Key Technical Decisions

### Why ethers.js v6?

- **BigInt Native Support**: Matches Solidity's uint256 without precision loss
- **Modern API**: Async/await throughout, cleaner than v5
- **Type Safety**: Better TypeScript support
- **Contract Events**: Built-in event filtering and listening

### Event-Driven vs Polling

**Chosen**: Event-driven

**Rationale**:
- ✅ Real-time updates (no delay)
- ✅ Efficient (only updates when needed)
- ✅ No server required
- ✅ Reduced RPC calls

**Alternative** (polling every 5 seconds):
- ❌ Wasteful RPC calls
- ❌ Delayed updates
- ❌ Higher infrastructure costs

### Fixed Position Sizing

**Current**: Always 1 AVAX per trade

**Rationale**:
- Simple to understand and audit
- Predictable P&L calculations
- Easier testing on testnet
- Reduces risk of large losses

**Future Enhancement**: Dynamic sizing based on:
- Account balance percentage
- Volatility (lower volatility = larger size)
- Recent win rate

### Immutable Trade Records

**Design**: Trades are never deleted, only marked as closed

**Benefits**:
- ✅ Complete audit trail
- ✅ Historical analysis possible
- ✅ Transparent to anyone
- ✅ Compliance-friendly

**Tradeoff**:
- ❌ Growing array increases gas costs over time
- **Mitigation**: Could move to mapping-based storage for scale

### Price Scaling

**Standard**:
- USD prices: 1e8 (Chainlink format)
- AVAX amounts: 1e18 (wei, native Ethereum format)

**Why?**:
- Matches oracle data format (no conversion)
- Prevents floating-point precision errors
- Compatible with Solidity's integer-only math

**Example**:
```
$12.10 stored as: 1210000000 (1e8)
1 AVAX stored as: 1000000000000000000 (1e18)
```

---

## Summary

This AI Trading Bot demonstrates:

1. **Blockchain Integration**: Smart contracts as immutable record keepers
2. **Oracle Usage**: Chainlink for reliable price data
3. **Algorithmic Trading**: Momentum-based strategy with clear entry/exit rules
4. **Event-Driven Architecture**: Real-time updates without polling
5. **Full Transparency**: Every decision permanently recorded on-chain

The system runs autonomously, making trading decisions based on market analysis and recording every action on the Avalanche blockchain for complete transparency and auditability.

---

## Next Steps

To extend this project, consider:

- **Advanced Strategies**: Add RSI, MACD, Bollinger Bands
- **Dynamic Position Sizing**: Risk-based position management
- **Multi-Asset Support**: Trade multiple token pairs
- **Backtesting Framework**: Test strategies on historical data
- **Performance Analytics**: Advanced stats and charting
- **Notification System**: Alerts on trades via Telegram/Discord
- **Gas Optimization**: Batch operations, storage optimizations
- **Mainnet Deployment**: Move to production with real funds

For questions or contributions, see the main [README.md](README.md).
