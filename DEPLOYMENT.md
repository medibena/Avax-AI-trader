# Deployment Guide

This guide walks you through deploying the AI Trading Bot to Avalanche Fuji Testnet.

## Step 1: Get Test AVAX

1. Visit [Avalanche Faucet](https://faucet.avax.network/)
2. Select "Fuji (C-Chain)"
3. Enter your wallet address
4. Complete CAPTCHA and request test AVAX
5. Wait for test AVAX to arrive (usually takes 1-2 minutes)

You'll need AVAX for:
- Deploying the smart contract (~0.05 AVAX)
- Bot transaction fees (~0.001 AVAX per trade)

## Step 2: Setup MetaMask

### Add Avalanche Fuji Testnet

1. Open MetaMask
2. Click the network dropdown at the top
3. Click "Add Network" or "Add Network Manually"
4. Enter the following details:

```
Network Name: Avalanche Fuji Testnet
RPC URL: https://api.avax-test.network/ext/bc/C/rpc
Chain ID: 43113
Currency Symbol: AVAX
Block Explorer URL: https://testnet.snowtrace.io/
```

5. Click "Save"
6. Switch to the Avalanche Fuji Testnet

### Get Your Secret Phrase (Mnemonic)

**RECOMMENDED METHOD** - Easier and safer than exporting private key.

1. Open MetaMask
2. Click the three dots menu (top right)
3. Select "Settings"
4. Click "Security & Privacy"
5. Click "Reveal Secret Recovery Phrase"
6. Enter your password
7. Copy your 12 or 24 word phrase

**IMPORTANT**: This phrase controls ALL your accounts. Keep it extremely secure!

### Alternative: Export Private Key

If you prefer to use a private key instead:

1. Open MetaMask
2. Click the three dots menu
3. Select "Account Details"
4. Click "Export Private Key"
5. Enter your password
6. Copy the private key (starts with 0x)

## Step 3: Configure Environment

1. Copy the example environment file:
```bash
cp .env.example .env
```

2. Open `.env` and set your values:

**Option 1: Using Mnemonic (RECOMMENDED)**

```env
# Your 12 or 24 word seed phrase from MetaMask (NEVER share this!)
MNEMONIC=word1 word2 word3 word4 word5 word6 word7 word8 word9 word10 word11 word12

# Your wallet address (optional, for display)
BOT_ADDRESS=0xYOUR_WALLET_ADDRESS_HERE

# Leave these empty for now (will be set after deployment)
CONTRACT_ADDRESS=
VITE_CONTRACT_ADDRESS=

# Default RPC (can leave as-is)
AVALANCHE_RPC=https://api.avax-test.network/ext/bc/C/rpc
```

**Option 2: Using Private Key (Alternative)**

```env
# Your MetaMask private key (NEVER share this!)
PRIVATE_KEY=0xYOUR_PRIVATE_KEY_HERE

# Your wallet address (same wallet as the private key)
BOT_ADDRESS=0xYOUR_WALLET_ADDRESS_HERE

# Leave these empty for now (will be set after deployment)
CONTRACT_ADDRESS=
VITE_CONTRACT_ADDRESS=

# Default RPC (can leave as-is)
AVALANCHE_RPC=https://api.avax-test.network/ext/bc/C/rpc
```

3. Save the file

## Step 4: Install Dependencies

```bash
npm install
```

## Step 5: Compile Smart Contract

```bash
npm run compile
```

You should see:
```
Compiled 1 Solidity file successfully
```

## Step 6: Deploy Smart Contract

```bash
npm run deploy:fuji
```

You should see output like:
```
Deploying AITradingRecorder to Avalanche Fuji testnet...
Deploying with account: 0xYourAddress...
Account balance: 10.0 AVAX
Bot address: 0xYourAddress...
AITradingRecorder deployed to: 0xContractAddress...

Save this address to your .env file:
VITE_CONTRACT_ADDRESS=0xContractAddress...
CONTRACT_ADDRESS=0xContractAddress...
```

## Step 7: Update Environment with Contract Address

1. Copy the contract address from the deployment output
2. Open `.env` file
3. Update these lines:

```env
CONTRACT_ADDRESS=0xYOUR_CONTRACT_ADDRESS
VITE_CONTRACT_ADDRESS=0xYOUR_CONTRACT_ADDRESS
```

4. Save the file

## Step 8: Verify Contract (Optional)

1. Visit [Snowtrace Testnet](https://testnet.snowtrace.io/)
2. Search for your contract address
3. Click "Contract" tab
4. You should see your contract bytecode

## Step 9: Start the Frontend

```bash
npm run dev
```

The app will start at http://localhost:5173

1. Open your browser to http://localhost:5173
2. Click "Connect Wallet"
3. Approve MetaMask connection
4. Ensure you're on Avalanche Fuji Testnet
5. You should see the dashboard with 0 trades

## Step 10: Start the Trading Bot

Open a **new terminal** (keep the frontend running) and run:

```bash
npm run bot
```

You should see:
```
=== AI Trading Bot Started ===

Monitoring AVAX/USD price on Avalanche Fuji testnet...

Bot initialized with address: 0xYourAddress...
Open trades: 0

[12:00:00 PM] AVAX/USD: $XX.XX
Trend: bullish, Momentum: X.XX, Change: X.XX%
```

The bot will now:
- Monitor prices every 30 seconds
- Make trading decisions based on momentum
- Record trades on-chain
- Update your dashboard in real-time

## Step 11: Watch Trades Happen

1. Keep both terminals running
2. Watch the bot terminal for trade decisions
3. The frontend will automatically update when trades happen
4. Check [Snowtrace](https://testnet.snowtrace.io/) to see transactions

## Troubleshooting

### "Insufficient funds" error
- Get more test AVAX from the faucet
- Each trade costs ~0.001 AVAX in gas

### "Only bot can call this" error
- Ensure `BOT_ADDRESS` matches your wallet address
- If using mnemonic, the wallet address is derived from the first account (index 0)
- Redeploy if needed with correct address

### Frontend shows "Wrong Network"
- Switch MetaMask to Avalanche Fuji Testnet
- Chain ID should be 43113

### Bot can't fetch price
- Check internet connection
- Chainlink oracle might be temporarily down
- Bot will retry on next cycle

### Contract not found
- Ensure `CONTRACT_ADDRESS` is set in `.env`
- Check you're on the correct network
- Verify contract deployed successfully

## Next Steps

### Monitor Performance
- Watch the dashboard for P&L
- Track win rate and total trades
- Analyze AI reasoning for each trade

### Adjust Strategy
- Edit `bot/index.js` to modify trading logic
- Change thresholds, position sizes, or exit conditions
- Restart bot after changes

### Scale Up
- Add more sophisticated AI logic
- Integrate with OpenAI API for advanced reasoning
- Add more trading pairs
- Implement risk management

## Production Deployment

**WARNING**: Only deploy to mainnet after extensive testing!

To deploy to Avalanche C-Chain mainnet:

1. Get real AVAX (not test tokens)
2. Update `hardhat.config.cjs` to use mainnet
3. Run `hardhat run scripts/deploy.cjs --network avalanche`
4. Update bot to use mainnet contract address
5. Start with small position sizes
6. Monitor closely for the first trades

## Support

If you encounter issues:
1. Check this guide again
2. Review error messages carefully
3. Verify all environment variables are set
4. Check you have sufficient test AVAX
5. Ensure you're on the correct network

## Security Checklist

- [ ] Mnemonic or private key is in `.env` (not committed to git)
- [ ] `.env` is in `.gitignore`
- [ ] Secret phrase is stored securely (written down offline)
- [ ] Only bot wallet can write to contract
- [ ] Tested on Fuji testnet first
- [ ] Contract address is correct
- [ ] Sufficient AVAX for gas fees

Happy trading!
