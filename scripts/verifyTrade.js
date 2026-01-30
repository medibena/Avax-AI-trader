import { ethers } from 'ethers';
import 'dotenv/config';

const CONTRACT_ABI = [
  "function getTrade(uint256 _tradeId) external view returns (tuple(uint256 id, uint256 entryPrice, uint256 exitPrice, uint256 positionSize, uint256 usdAmount, uint256 entryTimestamp, uint256 exitTimestamp, int256 profitLoss, uint8 tradeType, string aiReasoning, bool isOpen))"
];

const RPC_URL = process.env.AVALANCHE_RPC || 'https://api.avax-test.network/ext/bc/C/rpc';
const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS;

async function main() {
  console.log('Verifying Trade #0...\n');

  const provider = new ethers.JsonRpcProvider(RPC_URL);
  const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);

  const trade = await contract.getTrade(0);

  console.log('Trade ID:', trade.id.toString());
  console.log('Trade Type (raw):', trade.tradeType, typeof trade.tradeType);
  console.log('Trade Type:', Number(trade.tradeType) === 0 ? 'LONG (0)' : Number(trade.tradeType) === 1 ? 'SHORT (1)' : `UNKNOWN (${trade.tradeType})`);
  console.log('Entry Price:', `$${(Number(trade.entryPrice) / 1e8).toFixed(2)}`);
  console.log('Position Size:', ethers.formatEther(trade.positionSize), 'AVAX');
  console.log('USD Amount:', `$${(Number(trade.usdAmount) / 1e8).toFixed(2)}`);
  console.log('Is Open:', trade.isOpen);
  console.log('\nAI Reasoning:', trade.aiReasoning.substring(0, 200) + '...');
}

main().catch((error) => {
  console.error('Error:', error.message);
  process.exit(1);
});
