# AI Trading Bot on Avalanche C-Chain

A transparent AI-powered trading bot that records every trade decision on the Avalanche C-Chain blockchain. All trading logic, reasoning, and results are permanently stored on-chain for complete transparency.

## Features

- **Smart Contract Trading**: All trades recorded immutably on Avalanche C-Chain
- **AI Decision Making**: Automated trading with documented reasoning for each trade
- **Real-Time Dashboard**: Live updates as trades happen
- **Full Transparency**: Every decision and P&L calculation is on-chain
- **Avalanche Fuji Testnet**: Safe testing environment with test AVAX

## Tech Stack

- **Smart Contract**: Solidity (Avalanche C-Chain)
- **Trading Bot**: Node.js + Ethers.js + Chainlink Price Feeds
- **Frontend**: React + TypeScript + Tailwind CSS
- **Price Data**: Chainlink AVAX/USD Oracle

## Prerequisites

1. **MetaMask Wallet** with Avalanche Fuji testnet configured
2. **Test AVAX** from [Avalanche Faucet](https://faucet.avax.network/)
3. **Node.js** v18 or higher
4. **Secret Phrase** (or Private Key) from your MetaMask wallet

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

Edit `.env` with your MetaMask credentials:

**Option 1: Using Secret Phrase (RECOMMENDED)**
```env
MNEMONIC=word1 word2 word3 word4 word5 word6 word7 word8 word9 word10 word11 word12
BOT_ADDRESS=your_wallet_address
```

**Option 2: Using Private Key**
```env
PRIVATE_KEY=your_wallet_private_key
BOT_ADDRESS=your_wallet_address
```

To get your secret phrase from MetaMask:
1. Open MetaMask → Settings → Security & Privacy
2. Click "Reveal Secret Recovery Phrase"
3. Enter password and copy your phrase

### 3. Compile Smart Contract

```bash
npm run compile
```

### 4. Deploy to Avalanche Fuji

```bash
npm run deploy:fuji
```

After deployment, copy the contract address and add it to your `.env`:

```env
CONTRACT_ADDRESS=0x...
VITE_CONTRACT_ADDRESS=0x...
```

### 5. Start the Frontend

```bash
npm run dev
```

Visit http://localhost:5173 and connect your MetaMask wallet.

### 6. Run the Trading Bot

In a separate terminal:

```bash
npm run bot
```

The bot will start monitoring AVAX/USD prices and making trades automatically!

## Project Structure

```
├── contracts/              # Solidity smart contracts
│   └── AITradingRecorder.sol
├── scripts/               # Deployment scripts
│   └── deploy.cjs
├── bot/                   # Trading bot
│   └── index.js
├── src/
│   ├── components/        # React components
│   │   ├── WalletConnect.tsx
│   │   ├── Stats.tsx
│   │   ├── TradeCard.tsx
│   │   └── TradesSection.tsx
│   ├── contexts/          # React contexts
│   │   └── Web3Context.tsx
│   ├── contracts/         # Contract ABIs
│   │   └── AITradingRecorder.ts
│   ├── hooks/             # Custom React hooks
│   │   └── useContract.ts
│   └── utils/             # Utility functions
│       └── format.ts
└── hardhat.config.cjs     # Hardhat configuration
```

## Smart Contract

The `AITradingRecorder` contract stores:
- Entry/exit prices
- Position sizes
- Trade type (LONG/SHORT)
- AI reasoning for each trade
- Profit & Loss calculations
- Timestamps

### Key Functions

- `openTrade()` - Opens a new position (bot only)
- `closeTrade()` - Closes an existing position (bot only)
- `getOpenTrades()` - Returns all open positions
- `getRecentTrades()` - Returns recent trade history
- `getStats()` - Returns trading statistics

## Trading Bot Logic

The bot uses a simple momentum-based strategy:

1. **Price Monitoring**: Fetches AVAX/USD from Chainlink every 30 seconds
2. **Analysis**: Calculates momentum, volatility, and trend
3. **Entry Logic**:
   - LONG: Bullish momentum with >1.5% price increase
   - SHORT: Bearish momentum with >1.5% price decrease
4. **Exit Logic**:
   - LONG: Close at +3% profit or -2% loss
   - SHORT: Close at +3% profit or -2% loss

All reasoning is recorded on-chain with each trade.

## Network Configuration

### Avalanche Fuji Testnet

- **Chain ID**: 43113
- **RPC URL**: https://api.avax-test.network/ext/bc/C/rpc
- **Block Explorer**: https://testnet.snowtrace.io/
- **Faucet**: https://faucet.avax.network/

### Add Network to MetaMask

1. Open MetaMask
2. Click Network dropdown
3. Select "Add Network"
4. Enter:
   - Network Name: Avalanche Fuji Testnet
   - RPC URL: https://api.avax-test.network/ext/bc/C/rpc
   - Chain ID: 43113
   - Symbol: AVAX
   - Block Explorer: https://testnet.snowtrace.io/

## Security Notes

- Never commit your `MNEMONIC` or `PRIVATE_KEY` to version control
- The `.env` file is in `.gitignore` by default
- Your mnemonic controls ALL accounts - keep it extremely secure
- Only the authorized bot address can write trades to the contract
- Smart contract is immutable once deployed
- Test thoroughly on Fuji before considering mainnet
- Using mnemonic is recommended as it's easier to backup and restore

## Deployment to Mainnet

To deploy to Avalanche C-Chain mainnet:

1. Update `.env` with mainnet RPC (optional):
   ```env
   AVALANCHE_RPC=https://api.avax.network/ext/bc/C/rpc
   ```

2. Update `hardhat.config.cjs` to use mainnet

3. Ensure you have real AVAX for gas fees

4. Deploy:
   ```bash
   hardhat run scripts/deploy.cjs --network avalanche
   ```

**WARNING**: Test extensively on Fuji testnet first!

## Monitoring Trades

### Frontend Dashboard
- Connect wallet to view live trades
- See open positions in real-time
- View trade history and AI reasoning
- Track P&L and win rate

### Block Explorer
Visit [Snowtrace Testnet](https://testnet.snowtrace.io/) and search for your contract address to see all transactions.

## Troubleshooting

### Bot can't open trades
- Ensure `BOT_ADDRESS` in `.env` matches the wallet used in `PRIVATE_KEY`
- Check contract was deployed with correct bot address
- Verify bot wallet has test AVAX for gas

### Frontend shows "Wrong Network"
- Switch MetaMask to Avalanche Fuji Testnet
- Check Chain ID is 43113

### Contract address not set
- Deploy contract first with `npm run deploy:fuji`
- Copy address to `.env` file
- Restart frontend and bot

## Advanced Configuration

### Modify Trading Strategy

Edit `bot/index.js`:
- Change price thresholds in `makeDecision()`
- Adjust position sizes
- Modify exit conditions in `checkExitConditions()`

### Chainlink Price Feed

Currently using AVAX/USD on Fuji:
- Address: `0x5498BB86BC934c8D34FDA08E81D444153d0D06aD`
- Update in `bot/index.js` for different pairs

## License

MIT

## Disclaimer

This is for educational purposes only. Cryptocurrency trading carries risk. Never trade with funds you cannot afford to lose. Test thoroughly before using real funds.
