import { useMemo, useEffect, useState } from 'react';
import { ethers } from 'ethers';
import { useWeb3 } from '../contexts/Web3Context';
import { AI_TRADING_RECORDER_ABI, AVALANCHE_MAINNET_RPC } from '../contracts/AITradingRecorder';

export interface Trade {
  id: bigint;
  entryPrice: bigint;
  exitPrice: bigint;
  positionSize: bigint;
  usdAmount: bigint;
  entryTimestamp: bigint;
  exitTimestamp: bigint;
  profitLoss: bigint;
  tradeType: bigint;
  aiReasoning: string;
  isOpen: boolean;
}

export interface Stats {
  total: bigint;
  wins: bigint;
  losses: bigint;
  profit: bigint;
  loss: bigint;
  openPositions: bigint;
  balance: bigint;
}

const CHAINLINK_PRICE_FEED_ABI = [
  "function latestRoundData() external view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)"
];

// Mainnet Chainlink AVAX/USD price feed
const AVAX_USD_PRICE_FEED = '0x0A77230d17318075983913bC2145DB16C7366156';

// Create a default read-only provider for users without wallet
const defaultProvider = new ethers.JsonRpcProvider(AVALANCHE_MAINNET_RPC);

export function useContract() {
  const { provider: walletProvider, signer } = useWeb3();
  const contractAddress = import.meta.env.VITE_CONTRACT_ADDRESS;

  // Use wallet provider if available, otherwise use default read-only provider
  const provider = walletProvider || defaultProvider;

  const contract = useMemo(() => {
    if (!contractAddress) return null;
    return new ethers.Contract(
      contractAddress,
      AI_TRADING_RECORDER_ABI,
      signer || provider
    );
  }, [provider, signer, contractAddress]);

  const priceFeed = useMemo(() => {
    return new ethers.Contract(AVAX_USD_PRICE_FEED, CHAINLINK_PRICE_FEED_ABI, provider);
  }, [provider]);

  const [trades, setTrades] = useState<Trade[]>([]);
  const [openTrades, setOpenTrades] = useState<Trade[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [balance, setBalance] = useState<bigint>(0n);
  const [currentPrice, setCurrentPrice] = useState<bigint>(0n);
  const [loading, setLoading] = useState(true);

  const fetchTrades = async () => {
    if (!contract) return;

    try {
      const recentTrades = await contract.getRecentTrades(50);
      setTrades(recentTrades);
    } catch (error) {
      console.error('Error fetching trades:', error);
    }
  };

  const fetchOpenTrades = async () => {
    if (!contract) return;

    try {
      const open = await contract.getOpenTrades();
      setOpenTrades(open);
    } catch (error) {
      console.error('Error fetching open trades:', error);
    }
  };

  const fetchStats = async () => {
    if (!contract) return;

    try {
      const [total, wins, losses, profit, loss, openPositions, balance] = await contract.getStats();
      setStats({ total, wins, losses, profit, loss, openPositions, balance });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const fetchBalance = async () => {
    if (!contract) return;

    try {
      const bal = await contract.getBalance();
      setBalance(bal);
    } catch (error) {
      console.error('Error fetching balance:', error);
    }
  };

  const fetchCurrentPrice = async () => {
    if (!priceFeed) return;

    try {
      const [, answer] = await priceFeed.latestRoundData();
      setCurrentPrice(BigInt(answer));
    } catch (error) {
      console.error('Error fetching current price:', error);
    }
  };

  const refreshData = async () => {
    setLoading(true);
    await Promise.all([fetchTrades(), fetchOpenTrades(), fetchStats(), fetchBalance(), fetchCurrentPrice()]);
    setLoading(false);
  };

  useEffect(() => {
    refreshData();
  }, [contract]);

  useEffect(() => {
    if (!contract) return;

    const tradeOpenedFilter = contract.filters.TradeOpened();
    const tradeClosedFilter = contract.filters.TradeClosed();
    const balanceUpdatedFilter = contract.filters.BalanceUpdated();

    const handleTradeOpened = () => {
      console.log('New trade opened');
      refreshData();
    };

    const handleTradeClosed = () => {
      console.log('Trade closed');
      refreshData();
    };

    const handleBalanceUpdated = () => {
      console.log('Balance updated');
      refreshData();
    };

    contract.on(tradeOpenedFilter, handleTradeOpened);
    contract.on(tradeClosedFilter, handleTradeClosed);
    contract.on(balanceUpdatedFilter, handleBalanceUpdated);

    return () => {
      contract.off(tradeOpenedFilter, handleTradeOpened);
      contract.off(tradeClosedFilter, handleTradeClosed);
      contract.off(balanceUpdatedFilter, handleBalanceUpdated);
    };
  }, [contract]);

  // Refresh current price every 10 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      fetchCurrentPrice();
    }, 10000);

    return () => clearInterval(interval);
  }, [priceFeed]);

  return {
    contract,
    trades,
    openTrades,
    stats,
    balance,
    currentPrice,
    loading,
    refreshData,
  };
}
