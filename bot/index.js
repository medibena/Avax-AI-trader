import { ethers } from 'ethers';
import 'dotenv/config';
import Anthropic from '@anthropic-ai/sdk';

const AI_TRADING_RECORDER_ABI = [
  "event TradeOpened(uint256 indexed tradeId, uint256 entryPrice, uint256 positionSize, uint256 usdAmount, uint8 tradeType, string aiReasoning, uint256 timestamp)",
  "event TradeClosed(uint256 indexed tradeId, uint256 exitPrice, int256 profitLoss, uint256 timestamp)",
  "event BalanceUpdated(uint256 newBalance, int256 change, uint256 timestamp)",
  "function openTrade(uint256 _entryPrice, uint256 _usdAmount, uint8 _tradeType, string memory _aiReasoning) external returns (uint256)",
  "function closeTrade(uint256 _tradeId, uint256 _exitPrice) external",
  "function getOpenTrades() external view returns (tuple(uint256 id, uint256 entryPrice, uint256 exitPrice, uint256 positionSize, uint256 usdAmount, uint256 entryTimestamp, uint256 exitTimestamp, int256 profitLoss, uint8 tradeType, string aiReasoning, bool isOpen)[])",
  "function getBalance() external view returns (uint256)",
  "function getTotalTrades() external view returns (uint256)"
];

const CHAINLINK_PRICE_FEED_ABI = [
  "function latestRoundData() external view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)"
];

const AVAX_USD_PRICE_FEED = '0x0A77230d17318075983913bC2145DB16C7366156'; // Mainnet

const RPC_URL = process.env.AVALANCHE_RPC || 'https://api.avax.network/ext/bc/C/rpc';
const MNEMONIC = process.env.MNEMONIC;
const PRIVATE_KEY = process.env.PRIVATE_KEY;
const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS;
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;

class TradingBot {
  constructor() {
    this.provider = new ethers.JsonRpcProvider(RPC_URL);

    if (MNEMONIC) {
      this.wallet = ethers.Wallet.fromPhrase(MNEMONIC).connect(this.provider);
    } else if (PRIVATE_KEY) {
      this.wallet = new ethers.Wallet(PRIVATE_KEY, this.provider);
    } else {
      throw new Error('Either MNEMONIC or PRIVATE_KEY must be set in .env file');
    }
    this.contract = new ethers.Contract(CONTRACT_ADDRESS, AI_TRADING_RECORDER_ABI, this.wallet);
    this.priceFeed = new ethers.Contract(AVAX_USD_PRICE_FEED, CHAINLINK_PRICE_FEED_ABI, this.provider);

    if (!ANTHROPIC_API_KEY) {
      throw new Error('ANTHROPIC_API_KEY must be set in .env file');
    }
    this.anthropic = new Anthropic({
      apiKey: ANTHROPIC_API_KEY
    });

    this.lastPrice = null;
    this.priceHistory = [];
    this.openTrades = [];
    this.currentBalance = null;

    // Daily trade limit tracking
    this.tradesToday = 0;
    this.maxTradesPerDay = 3;
    this.lastTradeDate = this.getTodayDateString();

    console.log('Bot initialized with address:', this.wallet.address);
    console.log(`Daily trade limit: ${this.maxTradesPerDay} trades per day`);
  }

  getTodayDateString() {
    const now = new Date();
    return `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
  }

  checkAndResetDailyLimit() {
    const today = this.getTodayDateString();
    if (today !== this.lastTradeDate) {
      console.log(`\n=== New day detected - Resetting daily trade counter ===`);
      console.log(`Previous: ${this.lastTradeDate} (${this.tradesToday} trades)`);
      this.tradesToday = 0;
      this.lastTradeDate = today;
      console.log(`Today: ${today} (0/${this.maxTradesPerDay} trades)`);
    }
  }

  canTradeToday() {
    this.checkAndResetDailyLimit();
    return this.tradesToday < this.maxTradesPerDay;
  }

  incrementTradeCount() {
    this.tradesToday++;
    console.log(`Daily trades: ${this.tradesToday}/${this.maxTradesPerDay}`);
  }

  async getCurrentPrice() {
    try {
      const [, answer] = await this.priceFeed.latestRoundData();
      return BigInt(answer);
    } catch (error) {
      console.error('Error fetching price:', error);
      return null;
    }
  }

  async updateBalance() {
    try {
      this.currentBalance = await this.contract.getBalance();
      console.log(`Current balance: $${(Number(this.currentBalance) / 1e8).toFixed(2)}`);
    } catch (error) {
      console.error('Error fetching balance:', error);
    }
  }

  async updateOpenTrades() {
    try {
      this.openTrades = await this.contract.getOpenTrades();
      console.log(`Open trades: ${this.openTrades.length}`);
    } catch (error) {
      console.error('Error fetching open trades:', error);
    }
  }

  analyzeMarket(currentPrice) {
    this.priceHistory.push(Number(currentPrice));
    if (this.priceHistory.length > 20) {
      this.priceHistory.shift();
    }

    if (this.priceHistory.length < 3) {
      return null;
    }

    const recentPrices = this.priceHistory.slice(-5);
    const avgPrice = recentPrices.reduce((a, b) => a + b, 0) / recentPrices.length;
    const priceChange = ((Number(currentPrice) - avgPrice) / avgPrice) * 100;

    const momentum = this.priceHistory[this.priceHistory.length - 1] - this.priceHistory[this.priceHistory.length - 3];
    const volatility = this.calculateVolatility(recentPrices);

    return {
      priceChange,
      momentum,
      volatility,
      avgPrice,
      trend: momentum > 0 ? 'bullish' : 'bearish'
    };
  }

  calculateVolatility(prices) {
    const avg = prices.reduce((a, b) => a + b, 0) / prices.length;
    const variance = prices.reduce((sum, price) => sum + Math.pow(price - avg, 2), 0) / prices.length;
    return Math.sqrt(variance);
  }

  calculateConfidenceScore(analysis) {
    const priceChangeStrength = Math.min(Math.abs(analysis.priceChange) / 5, 1);
    const volatilityStrength = Math.min(analysis.volatility / 5, 1);
    return (priceChangeStrength + volatilityStrength) / 2;
  }

  calculatePositionSize(analysis) {
    // Use 5-20% of balance based on signal strength
    const balanceUsd = Number(this.currentBalance) / 1e8;

    // Calculate confidence score (0-1)
    // If confidence is already provided (from AI), use it; otherwise calculate it
    const confidenceScore = analysis.confidence !== undefined
      ? analysis.confidence
      : this.calculateConfidenceScore(analysis);

    // Scale position from 5% (low confidence) to 20% (high confidence)
    const minPercent = 0.05;
    const maxPercent = 0.20;
    const sizePercent = minPercent + (confidenceScore * (maxPercent - minPercent));

    // Calculate USD amount to spend (1e8 scaled)
    const usdAmount = Math.floor(balanceUsd * sizePercent * 1e8);

    return usdAmount;
  }

  async getAIDecision(currentPrice, analysis) {
    // Prepare market data for Claude
    const marketData = {
      currentPrice: (Number(currentPrice) / 1e8).toFixed(2),
      priceHistory: this.priceHistory.slice(-20).map(p => (p / 1e8).toFixed(2)),
      recentPrices: this.priceHistory.slice(-5).map(p => (p / 1e8).toFixed(2)),
      trend: analysis.trend,
      momentum: analysis.momentum.toFixed(2),
      priceChange: analysis.priceChange.toFixed(2),
      volatility: analysis.volatility.toFixed(2),
      avgPrice: (analysis.avgPrice / 1e8).toFixed(2),
      currentBalance: (Number(this.currentBalance) / 1e8).toFixed(2),
      openTrades: this.openTrades.length
    };

    const prompt = `You are an expert cryptocurrency trading AI analyzing AVAX/USD.

Current Market Data:
- Current Price: $${marketData.currentPrice}
- 5-Period Average: $${marketData.avgPrice}
- Price Change from MA: ${marketData.priceChange}%
- Trend: ${marketData.trend}
- Momentum: ${marketData.momentum}
- Volatility: ${marketData.volatility}
- Recent Prices (last 5): ${marketData.recentPrices.join(', ')}

Portfolio:
- Virtual Balance: $${marketData.currentBalance}
- Open Positions: ${marketData.openTrades}
- Max Positions: 1

Trading Rules:
- You can open LONG (buy) or SHORT (sell) positions
- Maximum 1 position at a time
- When opening a new trade, the previous position will be automatically closed
- Position size: 5-20% of balance based on your confidence
- Stop trading if balance < $500

Based on this data, make a trading decision. Respond in JSON format:
{
  "action": "BUY" | "SELL" | "HOLD",
  "tradeType": "LONG" | "SHORT" | null,
  "confidence": 0-100,
  "reasoning": "detailed explanation of your decision"
}

If action is HOLD, explain why you're waiting. If BUY/SELL, explain the opportunity you see.`;

    try {
      const message = await this.anthropic.messages.create({
        model: 'claude-3-haiku-20240307',
        max_tokens: 1024,
        messages: [{
          role: 'user',
          content: prompt
        }]
      });

      const responseText = message.content[0].text;

      // Extract JSON from response
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        console.error('Failed to parse AI response:', responseText);
        return null;
      }

      const decision = JSON.parse(jsonMatch[0]);
      console.log('\n=== AI Decision ===');
      console.log(`Action: ${decision.action}`);
      console.log(`Confidence: ${decision.confidence}%`);
      console.log(`Reasoning: ${decision.reasoning}`);

      return decision;
    } catch (error) {
      console.error('Error getting AI decision:', error.message);
      return null;
    }
  }

  async makeDecision(currentPrice, analysis) {
    if (!analysis) return;

    // Check balance
    if (Number(this.currentBalance) < 50000000000) {  // Less than $500
      console.log('Insufficient balance to trade (< $500)');
      return;
    }

    // Check daily trade limit
    if (!this.canTradeToday()) {
      console.log(`Daily trade limit reached (${this.tradesToday}/${this.maxTradesPerDay}). Waiting for next day.`);
      // Still check exit conditions for open trades
      if (this.openTrades.length > 0) {
        await this.checkExitConditions(currentPrice);
      }
      return;
    }

    // Get AI decision from Claude
    const aiDecision = await this.getAIDecision(currentPrice, analysis);

    if (!aiDecision || aiDecision.action === 'HOLD') {
      console.log(aiDecision ? `AI Decision: HOLD - ${aiDecision.reasoning}` : 'No AI decision');
      // Still check exit conditions for open trades when holding
      if (this.openTrades.length > 0) {
        await this.checkExitConditions(currentPrice);
      }
      return;
    }

    // If AI wants to open a new trade and we have an open position, close it first
    if (this.openTrades.length > 0) {
      console.log('\n=== Closing existing position before opening new trade ===');
      for (const trade of this.openTrades) {
        await this.closeTrade(trade.id, currentPrice);
      }
    }

    // Execute AI's decision
    if (aiDecision.action === 'BUY' || aiDecision.action === 'SELL') {
      const tradeType = aiDecision.tradeType === 'LONG' ? 0 : 1;

      // Use AI's confidence for position sizing
      const confidenceScore = aiDecision.confidence / 100;
      const balanceUsd = Number(this.currentBalance) / 1e8;
      const minPercent = 0.05;
      const maxPercent = 0.20;
      const sizePercent = minPercent + (confidenceScore * (maxPercent - minPercent));
      const usdAmount = Math.floor(balanceUsd * sizePercent * 1e8);

      // Use AI's reasoning
      await this.openTrade(currentPrice, { confidence: confidenceScore }, tradeType, aiDecision.reasoning);

      // Increment daily trade counter
      this.incrementTradeCount();
    }
  }

  async openTrade(price, analysis, tradeType, reasoning) {
    try {
      // Calculate dynamic position size
      const usdAmount = this.calculatePositionSize(analysis);
      const usdValue = Number(usdAmount) / 1e8;
      const avaxAmount = usdValue / (Number(price) / 1e8);
      const balancePercent = (usdValue / (Number(this.currentBalance) / 1e8) * 100).toFixed(1);

      console.log(`\n=== Opening ${tradeType === 0 ? 'LONG' : 'SHORT'} Trade ===`);
      console.log(`Entry Price: $${(Number(price) / 1e8).toFixed(2)}`);
      console.log(`USD Amount: $${usdValue.toFixed(2)} (${balancePercent}% of balance)`);
      console.log(`AVAX Amount: ${avaxAmount.toFixed(4)} AVAX`);
      console.log(`Reasoning: ${reasoning}`);

      // Send transaction with USD amount
      const tx = await this.contract.openTrade(price, usdAmount, tradeType, reasoning);
      console.log('Transaction sent:', tx.hash);

      const receipt = await tx.wait();
      console.log('Trade opened! Gas used:', receipt.gasUsed.toString());

      await this.updateOpenTrades();
      await this.updateBalance();
    } catch (error) {
      console.error('Error opening trade:', error.message);
    }
  }

  async checkExitConditions(currentPrice) {
    for (const trade of this.openTrades) {
      const entryPrice = Number(trade.entryPrice);
      const currentPriceNum = Number(currentPrice);
      const priceChangePercent = ((currentPriceNum - entryPrice) / entryPrice) * 100;

      let shouldClose = false;

      if (trade.tradeType === 0) {  // LONG
        if (priceChangePercent > 3 || priceChangePercent < -2) {
          shouldClose = true;
        }
      } else {  // SHORT
        if (priceChangePercent < -3 || priceChangePercent > 2) {
          shouldClose = true;
        }
      }

      if (shouldClose) {
        await this.closeTrade(trade.id, currentPrice);
      }
    }
  }

  async closeTrade(tradeId, exitPrice) {
    try {
      console.log(`\n=== Closing Trade #${tradeId} ===`);
      console.log(`Exit Price: $${(Number(exitPrice) / 1e8).toFixed(2)}`);

      const tx = await this.contract.closeTrade(tradeId, exitPrice);
      console.log('Transaction sent:', tx.hash);

      const receipt = await tx.wait();
      console.log('Trade closed! Gas used:', receipt.gasUsed.toString());

      await this.updateOpenTrades();
      await this.updateBalance();
    } catch (error) {
      console.error('Error closing trade:', error.message);
    }
  }

  async makeFirstTrade() {
    try {
      const currentPrice = await this.getCurrentPrice();
      if (!currentPrice) return;

      const priceUsd = (Number(currentPrice) / 1e8).toFixed(2);
      console.log(`Current AVAX/USD: $${priceUsd}`);

      // Ask AI for initial trade decision
      const initialPrompt = `You are starting a new cryptocurrency trading session for AVAX/USD.

Current Price: $${priceUsd}
Starting Balance: $10,000
No trade history yet.

Make your FIRST trading decision to establish an initial position. This is important as it sets the tone for the trading session.

Respond in JSON format:
{
  "action": "BUY" | "SELL",
  "tradeType": "LONG" | "SHORT",
  "confidence": 0-100,
  "reasoning": "detailed explanation of why this is a good first trade"
}`;

      const message = await this.anthropic.messages.create({
        model: 'claude-3-haiku-20240307',
        max_tokens: 1024,
        messages: [{ role: 'user', content: initialPrompt }]
      });

      const responseText = message.content[0].text;
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);

      if (jsonMatch) {
        const decision = JSON.parse(jsonMatch[0]);
        console.log(`\n=== AI First Trade Decision ===`);
        console.log(`Action: ${decision.action}`);
        console.log(`Trade Type: ${decision.tradeType}`);
        console.log(`Confidence: ${decision.confidence}%`);
        console.log(`Reasoning: ${decision.reasoning}`);

        const tradeType = decision.tradeType === 'LONG' ? 0 : 1;
        const confidenceScore = decision.confidence / 100;

        await this.openTrade(currentPrice, { confidence: confidenceScore }, tradeType, decision.reasoning);

        // Increment daily trade counter
        this.incrementTradeCount();
      }
    } catch (error) {
      console.error('Error making first trade:', error.message);
    }
  }

  async run() {
    console.log('\n=== AI Trading Bot Started ===\n');
    console.log('Paper trading with $10,000 virtual balance using Claude AI on Avalanche C-Chain...');
    console.log(`Daily trade limit: ${this.maxTradesPerDay} trades per day\n`);

    await this.updateOpenTrades();
    await this.updateBalance();

    // Check if we need to make a first trade
    const totalTrades = await this.contract.getTotalTrades();
    if (Number(totalTrades) === 0) {
      console.log('\n=== No trades yet - Making first trade ===');
      await this.makeFirstTrade();
    }

    setInterval(async () => {
      try {
        // Check for day reset
        this.checkAndResetDailyLimit();

        const currentPrice = await this.getCurrentPrice();
        if (!currentPrice) return;

        const priceUsd = (Number(currentPrice) / 1e8).toFixed(2);
        const tradesRemaining = this.maxTradesPerDay - this.tradesToday;
        console.log(`\n[${new Date().toLocaleTimeString()}] AVAX/USD: $${priceUsd} | Trades today: ${this.tradesToday}/${this.maxTradesPerDay} (${tradesRemaining} remaining)`);

        const analysis = this.analyzeMarket(currentPrice);
        if (analysis) {
          console.log(`Trend: ${analysis.trend}, Momentum: ${analysis.momentum.toFixed(2)}, Change: ${analysis.priceChange.toFixed(2)}%`);
        }

        await this.makeDecision(currentPrice, analysis);
        this.lastPrice = currentPrice;

      } catch (error) {
        console.error('Error in bot loop:', error);
      }
    }, 30000);
  }
}

if ((!MNEMONIC && !PRIVATE_KEY) || !CONTRACT_ADDRESS) {
  console.error('Error: Either MNEMONIC or PRIVATE_KEY, and CONTRACT_ADDRESS must be set in .env file');
  console.error('       MNEMONIC is recommended (12 or 24 word seed phrase from MetaMask)');
  process.exit(1);
}

const bot = new TradingBot();
bot.run().catch(console.error);
