import { ethers } from 'ethers';

export function formatPrice(price: bigint): string {
  return `$${(Number(price) / 1e8).toFixed(2)}`;
}

export function formatAvax(amount: bigint): string {
  return `${ethers.formatEther(amount)} AVAX`;
}

export function formatPnL(pnl: bigint): string {
  const value = Number(pnl) / 1e8;
  const sign = value >= 0 ? '+' : '';
  return `${sign}$${value.toFixed(2)}`;
}

export function formatTimestamp(timestamp: bigint): string {
  const date = new Date(Number(timestamp) * 1000);
  return date.toLocaleString();
}

export function formatTradeType(tradeType: bigint | number): string {
  return Number(tradeType) === 0 ? 'LONG' : 'SHORT';
}

export function shortenAddress(address: string): string {
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function calculateWinRate(wins: bigint, losses: bigint): string {
  const total = Number(wins) + Number(losses);
  if (total === 0) return '0%';
  return `${((Number(wins) / total) * 100).toFixed(1)}%`;
}
