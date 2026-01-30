export const AI_TRADING_RECORDER_ABI = [
  "event TradeOpened(uint256 indexed tradeId, uint256 entryPrice, uint256 positionSize, uint256 usdAmount, uint8 tradeType, string aiReasoning, uint256 timestamp)",
  "event TradeClosed(uint256 indexed tradeId, uint256 exitPrice, int256 profitLoss, uint256 timestamp)",
  "event BalanceUpdated(uint256 newBalance, int256 change, uint256 timestamp)",
  "event BotAddressUpdated(address indexed oldBot, address indexed newBot)",
  "function openTrade(uint256 _entryPrice, uint256 _usdAmount, uint8 _tradeType, string memory _aiReasoning) external returns (uint256)",
  "function closeTrade(uint256 _tradeId, uint256 _exitPrice) external",
  "function getBalance() external view returns (uint256)",
  "function getTotalTrades() external view returns (uint256)",
  "function getTrade(uint256 _tradeId) external view returns (tuple(uint256 id, uint256 entryPrice, uint256 exitPrice, uint256 positionSize, uint256 usdAmount, uint256 entryTimestamp, uint256 exitTimestamp, int256 profitLoss, uint8 tradeType, string aiReasoning, bool isOpen))",
  "function getOpenTrades() external view returns (tuple(uint256 id, uint256 entryPrice, uint256 exitPrice, uint256 positionSize, uint256 usdAmount, uint256 entryTimestamp, uint256 exitTimestamp, int256 profitLoss, uint8 tradeType, string aiReasoning, bool isOpen)[])",
  "function getRecentTrades(uint256 _count) external view returns (tuple(uint256 id, uint256 entryPrice, uint256 exitPrice, uint256 positionSize, uint256 usdAmount, uint256 entryTimestamp, uint256 exitTimestamp, int256 profitLoss, uint8 tradeType, string aiReasoning, bool isOpen)[])",
  "function getStats() external view returns (uint256 total, uint256 wins, uint256 losses, uint256 profit, uint256 loss, uint256 openPositions, uint256 balance)",
  "function botAddress() external view returns (address)",
  "function owner() external view returns (address)"
] as const;

export const AVALANCHE_FUJI_CHAIN_ID = 43113;
export const AVALANCHE_MAINNET_CHAIN_ID = 43114;

export const AVALANCHE_FUJI_RPC = "https://api.avax-test.network/ext/bc/C/rpc";
export const AVALANCHE_MAINNET_RPC = "https://api.avax.network/ext/bc/C/rpc";
