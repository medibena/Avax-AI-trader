import { ethers } from 'ethers';
import 'dotenv/config';

const AI_TRADING_RECORDER_ABI = [
  "function getOpenTrades() external view returns (tuple(uint256 id, uint256 entryPrice, uint256 exitPrice, uint256 positionSize, uint256 usdAmount, uint256 entryTimestamp, uint256 exitTimestamp, int256 profitLoss, uint8 tradeType, string aiReasoning, bool isOpen)[])",
  "function closeTrade(uint256 _tradeId, uint256 _exitPrice) external"
];

const CHAINLINK_PRICE_FEED_ABI = [
  "function latestRoundData() external view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)"
];

const AVAX_USD_PRICE_FEED = '0x5498BB86BC934c8D34FDA08E81D444153d0D06aD';
const RPC_URL = process.env.AVALANCHE_RPC || 'https://api.avax-test.network/ext/bc/C/rpc';
const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS;

async function main() {
  const provider = new ethers.JsonRpcProvider(RPC_URL);

  let wallet;
  if (process.env.MNEMONIC) {
    wallet = ethers.Wallet.fromPhrase(process.env.MNEMONIC).connect(provider);
  } else if (process.env.PRIVATE_KEY) {
    wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);
  } else {
    throw new Error('Either MNEMONIC or PRIVATE_KEY must be set');
  }

  const contract = new ethers.Contract(CONTRACT_ADDRESS, AI_TRADING_RECORDER_ABI, wallet);
  const priceFeed = new ethers.Contract(AVAX_USD_PRICE_FEED, CHAINLINK_PRICE_FEED_ABI, provider);

  console.log('Fetching open trades...');
  const openTrades = await contract.getOpenTrades();
  console.log(`Found ${openTrades.length} open trades\n`);

  if (openTrades.length <= 1) {
    console.log('Only 1 or fewer trades open, nothing to close.');
    return;
  }

  // Get current price
  const [, answer] = await priceFeed.latestRoundData();
  const currentPrice = BigInt(answer);
  console.log(`Current AVAX/USD: $${(Number(currentPrice) / 1e8).toFixed(2)}\n`);

  // Close all but the most recent trade (highest ID)
  const sortedTrades = [...openTrades].sort((a, b) => Number(b.id) - Number(a.id));
  const tradesToClose = sortedTrades.slice(1); // Keep the first one (most recent), close the rest

  console.log(`Keeping trade #${sortedTrades[0].id} (most recent)`);
  console.log(`Closing ${tradesToClose.length} older trades...\n`);

  for (const trade of tradesToClose) {
    const entryPrice = Number(trade.entryPrice) / 1e8;
    const exitPrice = Number(currentPrice) / 1e8;
    const change = ((exitPrice - entryPrice) / entryPrice * 100).toFixed(2);

    console.log(`Closing Trade #${trade.id}:`);
    console.log(`  Entry: $${entryPrice.toFixed(2)}`);
    console.log(`  Exit: $${exitPrice.toFixed(2)}`);
    console.log(`  Change: ${change}%`);

    const tx = await contract.closeTrade(trade.id, currentPrice);
    console.log(`  Transaction: ${tx.hash}`);

    await tx.wait();
    console.log(`  ✓ Trade closed!\n`);
  }

  console.log('Done! Remaining open trades: 1');
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
