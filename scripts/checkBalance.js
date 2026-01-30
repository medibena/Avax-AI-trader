import { ethers } from 'ethers';
import 'dotenv/config';

const AI_TRADING_RECORDER_ABI = [
  "function getBalance() external view returns (uint256)",
  "function getStats() external view returns (uint256, uint256, uint256, uint256, uint256, uint256, uint256)",
  "function getOpenTrades() external view returns (tuple(uint256 id, uint256 entryPrice, uint256 exitPrice, uint256 positionSize, uint256 usdAmount, uint256 entryTimestamp, uint256 exitTimestamp, int256 profitLoss, uint8 tradeType, string aiReasoning, bool isOpen)[])",
  "function getRecentTrades(uint256 _count) external view returns (tuple(uint256 id, uint256 entryPrice, uint256 exitPrice, uint256 positionSize, uint256 usdAmount, uint256 entryTimestamp, uint256 exitTimestamp, int256 profitLoss, uint8 tradeType, string aiReasoning, bool isOpen)[])"
];

const RPC_URL = process.env.AVALANCHE_RPC || 'https://api.avax-test.network/ext/bc/C/rpc';
const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS;

async function main() {
  const provider = new ethers.JsonRpcProvider(RPC_URL);
  const contract = new ethers.Contract(CONTRACT_ADDRESS, AI_TRADING_RECORDER_ABI, provider);

  console.log('=== Contract Status ===\n');

  const balance = await contract.getBalance();
  console.log(`Balance: $${(Number(balance) / 1e8).toFixed(2)}`);

  const [total, wins, losses, profit, loss, openPositions] = await contract.getStats();
  console.log(`\nStats:`);
  console.log(`  Total Trades: ${total}`);
  console.log(`  Wins: ${wins}`);
  console.log(`  Losses: ${losses}`);
  console.log(`  Total Profit: $${(Number(profit) / 1e8).toFixed(2)}`);
  console.log(`  Total Loss: $${(Number(loss) / 1e8).toFixed(2)}`);
  console.log(`  Net P&L: $${((Number(profit) - Number(loss)) / 1e8).toFixed(2)}`);
  console.log(`  Open Positions: ${openPositions}`);

  const openTrades = await contract.getOpenTrades();
  console.log(`\n=== Open Trades: ${openTrades.length} ===`);
  for (const trade of openTrades) {
    console.log(`\nTrade #${trade.id}:`);
    console.log(`  Type: ${trade.tradeType === 0n ? 'LONG' : 'SHORT'}`);
    console.log(`  Entry: $${(Number(trade.entryPrice) / 1e8).toFixed(2)}`);
    console.log(`  USD Amount: $${(Number(trade.usdAmount) / 1e8).toFixed(2)}`);
  }

  const recentTrades = await contract.getRecentTrades(5);
  console.log(`\n=== Recent Trades (Last 5) ===`);
  for (const trade of recentTrades.slice().reverse()) {
    const pnl = Number(trade.profitLoss) / 1e8;
    console.log(`\nTrade #${trade.id} (${trade.isOpen ? 'OPEN' : 'CLOSED'}):`);
    console.log(`  Type: ${trade.tradeType === 0n ? 'LONG' : 'SHORT'}`);
    console.log(`  Entry: $${(Number(trade.entryPrice) / 1e8).toFixed(2)}`);
    if (!trade.isOpen) {
      console.log(`  Exit: $${(Number(trade.exitPrice) / 1e8).toFixed(2)}`);
      console.log(`  P&L: $${pnl.toFixed(2)}`);
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
