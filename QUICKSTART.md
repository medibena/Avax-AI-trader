# Quick Start Guide

Get your AI Trading Bot running in 5 minutes!

## Prerequisites

- MetaMask installed
- Node.js v18+

## Step-by-Step

### 1. Get Test AVAX (2 minutes)

Visit https://faucet.avax.network/ and get free test AVAX for Fuji C-Chain

### 2. Add Fuji Network to MetaMask (1 minute)

```
Network Name: Avalanche Fuji Testnet
RPC URL: https://api.avax-test.network/ext/bc/C/rpc
Chain ID: 43113
Symbol: AVAX
```

### 3. Setup Project (1 minute)

```bash
npm install
cp .env.example .env
```

Edit `.env` with your secret phrase:
```env
MNEMONIC=word1 word2 word3 word4 word5 word6 word7 word8 word9 word10 word11 word12
BOT_ADDRESS=your_wallet_address
```

**How to get your secret phrase:**
- MetaMask → Settings → Security & Privacy → Reveal Secret Recovery Phrase

### 4. Deploy Contract (30 seconds)

```bash
npm run compile
npm run deploy:fuji
```

Copy the contract address output and add to `.env`:
```env
CONTRACT_ADDRESS=0x...
VITE_CONTRACT_ADDRESS=0x...
```

### 5. Run Everything (30 seconds)

Terminal 1 - Frontend:
```bash
npm run dev
```

Terminal 2 - Bot:
```bash
npm run bot
```

### 6. Connect & Watch

1. Open http://localhost:5173
2. Connect MetaMask
3. Watch trades happen live!

## What It Does

- Bot monitors AVAX/USD price every 30 seconds
- Makes LONG/SHORT trades based on momentum
- Records everything on Avalanche blockchain
- Dashboard shows live trades, P&L, and AI reasoning

## Troubleshooting

**Bot Error**: Check `BOT_ADDRESS` matches your wallet
**No Trades**: Wait 2-3 minutes, bot needs price history
**Wrong Network**: Switch MetaMask to Fuji (Chain ID 43113)
**Need More AVAX**: Visit faucet again

## Next Steps

- Read [README.md](README.md) for full documentation
- See [DEPLOYMENT.md](DEPLOYMENT.md) for detailed setup
- Customize bot logic in `bot/index.js`
- Add more sophisticated AI reasoning

Enjoy your transparent AI trading bot!
